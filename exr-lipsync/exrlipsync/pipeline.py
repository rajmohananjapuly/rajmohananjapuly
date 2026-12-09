"""Shot pipeline: EXR sequence + audio -> lip-synced EXR sequence."""

from __future__ import annotations

import json
import shutil
import tempfile
from dataclasses import asdict, dataclass, field
from pathlib import Path

import cv2
import numpy as np

from . import colour, exrio, quality, tracking
from .engines import Engine
from .recomposite import CompSettings, composite


@dataclass
class ShotJob:
    source: str                      # directory, pattern or one file of the sequence
    output: str                      # output directory
    boxes: dict[int, list[float]] | None  # face boxes, plate pixels (display window); None = track automatically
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
    face_pick: tuple[float, float] | None = None  # auto tracking: follow the face nearest this plate pixel
    track_smooth: int = 5            # frames of smoothing on the automatic track
    align_roll: bool = True          # auto tracking: turn the crop so the eyes are level
    review: bool = True              # write the before/after review movie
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


def _auto_track(job: ShotJob, seq, pc, detector, log) -> tracking.FaceTrack:
    """Track the face on a display-referred view of the plate."""
    own = detector is None
    state = {"gain": None if job.exposure == "auto" else float(2.0 ** float(job.exposure))}
    paths = dict(seq)

    def read_u8(n):
        _, _, rgb, origin = _rgb_and_origin(exrio.read_exr(paths[n]), job.layer)
        lin = pc.to_lin709(rgb)
        if state["gain"] is None:  # one exposure for the shot: mid-grey median, highlights kept in range
            lum = colour.luminance(lin[::4, ::4])
            state["gain"] = float(np.clip(min(0.18 / max(float(np.median(lum)), 1e-5),
                                              0.9 / max(float(np.percentile(lum, 99)), 1e-5)),
                                          1 / 64, 64))
        return colour.to_model_u8(lin, state["gain"]), origin

    if own:
        pick = job.face_pick
        if pick is not None:  # plate pixels -> pixels of the array the detector sees
            _, _, _, origin = _rgb_and_origin(exrio.read_exr(seq[0][1]), job.layer)
            pick = (pick[0] - origin[0], pick[1] - origin[1])
        detector = tracking.MediaPipeDetector(pick=pick)
    try:
        return tracking.track_auto([n for n, _ in seq], read_u8, detector, job.crop_size,
                                   job.crop_pad, job.track_smooth, job.align_roll, log=log)
    finally:
        if own:
            detector.close()


def run_shot(job: ShotJob, engine: Engine, log=print, detector=None) -> dict:
    seq = exrio.find_sequence(job.source, job.first, job.last)
    frames = [n for n, _ in seq]
    out_dir = Path(job.output)
    work = Path(job.workdir) if job.workdir else Path(tempfile.mkdtemp(prefix="exrlipsync_"))
    in_dir, res_dir = work / "model_in", work / "model_out"
    for d in (in_dir, res_dir):
        shutil.rmtree(d, ignore_errors=True)
        d.mkdir(parents=True)

    pc = colour.PlateColour(job.colourspace, job.ocio_config)
    if job.boxes is None:
        track = _auto_track(job, seq, pc, detector, log)
    else:
        track = tracking.track_from_boxes(frames, job.boxes, job.crop_size, job.crop_pad)
    ellipse = tracking.mouth_matte(job.crop_size)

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
    per_frame = []
    movie = None
    out_dir.mkdir(parents=True, exist_ok=True)
    for n, path in seq:
        frame = exrio.read_exr(path)
        pi, idx, rgb, origin = _rgb_and_origin(frame, job.layer)
        a = cv2.imread(str(in_dir / f"{n:08d}.png"), cv2.IMREAD_COLOR)[:, :, ::-1]
        b = cv2.imread(str(res_dir / f"{n:08d}.png"), cv2.IMREAD_COLOR)
        if b is None or b.shape != a.shape:
            raise RuntimeError(f"Frame {n}: engine output missing or wrong size")
        matte = track.matte(n)
        if matte is None:
            matte = ellipse
        new_rgb, alpha, patch = composite(rgb, a, b[:, :, ::-1], matte,
                                          _to_data_window(track.affine(n), origin), pc, gain,
                                          job.comp, seed=n)
        part = frame.parts[pi]
        mask = alpha > 0
        n_changed = int(mask.sum())
        changed_px += n_changed
        ys, xs = np.nonzero(mask)
        per_frame.append({
            "frame": n, "changed_pixels": n_changed,
            "changed_pct_of_frame": 100.0 * n_changed / mask.size,
            "changed_box": ([int(xs.min() + origin[0]), int(ys.min() + origin[1]),
                             int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]
                            if n_changed else None),
            "tracking_confidence": track.confidence.get(n),
            "tracking_jitter": track.jitter.get(n),
            "face_px": track.face_px.get(n),
            "low_confidence": track.low.get(n)})
        if job.review:
            after = rgb.copy()
            after[mask] = new_rgb[mask]
            aff = _to_data_window(track.affine(n), origin)
            k = min(1.0, 960.0 / rgb.shape[1])
            view = lambda im: colour.to_model_u8(pc.to_lin709(
                cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else im), gain)
            crop = lambda im: colour.to_model_u8(
                tracking.warp_to_crop(pc.to_lin709(im), aff, job.crop_size), gain)
            if movie is None:
                par = float(frame.parts[pi].spec.get_float_attribute("PixelAspectRatio", 1.0)) or 1.0
                movie = quality.ReviewMovie(out_dir / quality.MOVIE_NAME, job.fps,
                                            rgb.shape[1] * par / rgb.shape[0], job.audio, offset)
            movie.add(n, view(rgb), view(after), crop(rgb), crop(after), matte, track.low.get(n))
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
    movie_path = movie.close() if movie else None
    q = quality.write_report(out_dir, per_frame, track, engine.name, movie_path,
                             movie.error if movie else ("review movie turned off" if not job.review else None))
    report["quality_report"] = str(out_dir / quality.REPORT_NAME)
    report["review_movie"] = movie_path
    if q["low_confidence_frames"]:
        log(f"{len(q['low_confidence_frames'])} frames need a tracking check; see {quality.REPORT_NAME}")
    log(f"wrote {len(seq)} frames to {out_dir}")
    return report
