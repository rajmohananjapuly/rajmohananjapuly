"""Shot pipeline: EXR sequence + audio -> lip-synced EXR sequence."""

from __future__ import annotations

import json
import shutil
import tempfile
from dataclasses import asdict, dataclass, field
from pathlib import Path

import cv2
import numpy as np

from . import colour, exrio, tracking
from .engines import Engine
from .recomposite import CompSettings, composite


@dataclass
class ShotJob:
    source: str                      # directory, pattern or one file of the sequence
    output: str                      # output directory
    boxes: dict[int, list[float]]    # face boxes, plate pixels (display window)
    audio: str | None = None
    fps: float = 24.0
    audio_start_frame: int | None = None  # frame number that lines up with audio t=0
    first: int | None = None
    last: int | None = None
    layer: str = ""
    colourspace: str = "acescg"
    ocio_config: str | None = None
    exposure: float | str = "auto"   # stops, or "auto"
    crop_size: int = 512
    crop_pad: float = 1.5
    aovs: bool = False
    workdir: str | None = None
    comp: CompSettings = field(default_factory=CompSettings)


def _rgb_and_origin(frame: exrio.ExrFrame, layer: str):
    pi, idx = frame.find_rgb(layer)
    part = frame.parts[pi]
    rgb = np.ascontiguousarray(part.pixels[:, :, list(idx)], dtype=np.float32)
    return pi, idx, rgb, (part.spec.x - part.spec.full_x, part.spec.y - part.spec.full_y)


def _to_data_window(affine: np.ndarray, origin) -> np.ndarray:
    """Affine in display-window pixels -> affine in data-window array pixels."""
    a = affine.copy()
    a[:, 2] += affine[:, :2] @ np.array(origin, np.float64)
    return a


def run_shot(job: ShotJob, engine: Engine, log=print) -> dict:
    seq = exrio.find_sequence(job.source, job.first, job.last)
    frames = [n for n, _ in seq]
    out_dir = Path(job.output)
    work = Path(job.workdir) if job.workdir else Path(tempfile.mkdtemp(prefix="exrlipsync_"))
    in_dir, res_dir = work / "model_in", work / "model_out"
    for d in (in_dir, res_dir):
        shutil.rmtree(d, ignore_errors=True)
        d.mkdir(parents=True)

    pc = colour.PlateColour(job.colourspace, job.ocio_config)
    track = tracking.track_from_boxes(frames, job.boxes, job.crop_size, job.crop_pad)
    matte = tracking.mouth_matte(job.crop_size)

    # One exposure for the whole shot, so the model sees no exposure flicker.
    if job.exposure == "auto":
        n_mid, p_mid = seq[len(seq) // 2]
        _, _, rgb, origin = _rgb_and_origin(exrio.read_exr(p_mid), job.layer)
        crop = tracking.warp_to_crop(pc.to_lin709(rgb), _to_data_window(track.affine(n_mid), origin),
                                     job.crop_size)
        med = float(np.median(colour.luminance(crop)))
        gain = float(np.clip(0.18 / max(med, 1e-5), 1 / 64, 64))
    else:
        gain = float(2.0 ** float(job.exposure))
    log(f"{len(seq)} frames {frames[0]}-{frames[-1]}, crop {job.crop_size}px, "
        f"model exposure {np.log2(gain):+.2f} stops")

    for n, path in seq:
        _, _, rgb, origin = _rgb_and_origin(exrio.read_exr(path), job.layer)
        crop = tracking.warp_to_crop(pc.to_lin709(rgb), _to_data_window(track.affine(n), origin),
                                     job.crop_size)
        cv2.imwrite(str(in_dir / f"{n:08d}.png"), colour.to_model_u8(crop, gain)[:, :, ::-1])

    start = job.audio_start_frame if job.audio_start_frame is not None else frames[0]
    offset = (frames[0] - start) / job.fps
    log(f"engine: {engine.name}")
    engine.run(in_dir, res_dir, Path(job.audio) if job.audio else None, job.fps, offset)

    changed_px = 0
    for n, path in seq:
        frame = exrio.read_exr(path)
        pi, idx, rgb, origin = _rgb_and_origin(frame, job.layer)
        a = cv2.imread(str(in_dir / f"{n:08d}.png"), cv2.IMREAD_COLOR)[:, :, ::-1]
        b = cv2.imread(str(res_dir / f"{n:08d}.png"), cv2.IMREAD_COLOR)
        if b is None or b.shape != a.shape:
            raise RuntimeError(f"Frame {n}: engine output missing or wrong size")
        new_rgb, alpha, patch = composite(rgb, a, b[:, :, ::-1], matte,
                                          _to_data_window(track.affine(n), origin), pc, gain,
                                          job.comp, seed=n)
        part = frame.parts[pi]
        mask = alpha > 0
        changed_px += int(mask.sum())
        for c, ci in enumerate(idx):  # write only touched pixels; the rest stay bit-identical
            part.pixels[:, :, ci][mask] = new_rgb[:, :, c][mask]
        if job.aovs:
            exrio.add_channels(part, ["lipsync.R", "lipsync.G", "lipsync.B", "lipsync.A"],
                               np.concatenate([patch, alpha[..., None]], axis=2))
        exrio.write_exr(frame, out_dir / path.name)

    report = {"frames": len(seq), "first": frames[0], "last": frames[-1], "engine": engine.name,
              "model_gain": gain, "audio_offset_s": offset, "changed_pixels": changed_px,
              "workdir": str(work), "job": {k: v for k, v in asdict(job).items() if k != "boxes"}}
    (out_dir / "exrlipsync_report.json").write_text(json.dumps(report, indent=2))
    log(f"wrote {len(seq)} frames to {out_dir}")
    return report
