"""EXR sequence I/O that keeps everything we do not deliberately change.

Every subimage (part), every channel, its pixel type, the data and display
windows, compression and all header metadata are read and written back as they
came. Only the RGB channels of the chosen layer are ever modified.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
import OpenImageIO as oiio


@dataclass
class Part:
    spec: "oiio.ImageSpec"
    pixels: np.ndarray  # (H, W, C) over the data window, float32 or float64


@dataclass
class ExrFrame:
    path: Path
    parts: list[Part] = field(default_factory=list)

    def find_rgb(self, layer: str = "") -> tuple[int, tuple[int, int, int]]:
        """Return (part index, channel indices of R, G, B) for a layer."""
        prefix = f"{layer}." if layer else ""
        aliases = [("R", "G", "B"), ("red", "green", "blue"), ("r", "g", "b")]
        for pi, part in enumerate(self.parts):
            names = list(part.spec.channelnames)
            for trio in aliases:
                want = [prefix + c for c in trio]
                if all(w in names for w in want):
                    return pi, tuple(names.index(w) for w in want)
        raise ValueError(
            f"{self.path}: no RGB channels for layer '{layer or '(default)'}'. "
            f"Channels: {[list(p.spec.channelnames) for p in self.parts]}"
        )


def read_exr(path: str | Path) -> ExrFrame:
    path = Path(path)
    inp = oiio.ImageInput.open(str(path))
    if inp is None:
        raise IOError(f"Cannot open {path}: {oiio.geterror()}")
    frame = ExrFrame(path)
    try:
        sub = 0
        while inp.seek_subimage(sub, 0):
            spec = inp.spec()
            if spec.deep:
                raise ValueError(f"{path}: deep EXR parts are not supported")
            formats = spec.channelformats or [spec.format] * spec.nchannels
            # float64 holds uint32 IDs exactly; float32 holds half and float exactly.
            has_uint = any(f.basetype == oiio.UINT32 for f in formats)
            dtype = oiio.DOUBLE if has_uint else oiio.FLOAT
            pixels = inp.read_image(sub, 0, 0, spec.nchannels, dtype)
            if pixels is None:
                raise IOError(f"Cannot read {path}: {inp.geterror()}")
            if pixels.ndim == 2:
                pixels = pixels[:, :, None]
            frame.parts.append(Part(oiio.ImageSpec(spec), pixels))
            sub += 1
    finally:
        inp.close()
    return frame


def write_exr(frame: ExrFrame, path: str | Path) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    out = oiio.ImageOutput.create(str(path))
    if out is None:
        raise IOError(f"Cannot create {path}: {oiio.geterror()}")
    specs = [p.spec for p in frame.parts]
    ok = out.open(str(path), specs) if len(specs) > 1 else out.open(str(path), specs[0])
    if not ok:
        raise IOError(f"Cannot open {path} for writing: {out.geterror()}")
    try:
        for i, part in enumerate(frame.parts):
            if i > 0 and not out.open(str(path), part.spec, "AppendSubimage"):
                raise IOError(f"Cannot append part {i} to {path}: {out.geterror()}")
            if not out.write_image(part.pixels):
                raise IOError(f"Cannot write {path}: {out.geterror()}")
    finally:
        out.close()


def add_channels(part: Part, names: list[str], data: np.ndarray) -> None:
    """Append half-float channels (e.g. a lipsync.* layer) to a part."""
    spec = part.spec
    formats = list(spec.channelformats or [spec.format] * spec.nchannels)
    spec.channelnames = tuple(list(spec.channelnames) + names)
    spec.channelformats = tuple(formats + [oiio.TypeDesc("half")] * len(names))
    spec.nchannels = len(spec.channelnames)
    part.pixels = np.concatenate([part.pixels, data.astype(part.pixels.dtype)], axis=2)


_FRAME_RE = re.compile(r"^(.*?)(\d+)(\.exr)$", re.IGNORECASE)


def find_sequence(pattern: str | Path, first: int | None = None, last: int | None = None):
    """Resolve a sequence to [(frame number, path)].

    Accepts a directory, a printf pattern (shot.%04d.exr), a hash pattern
    (shot.####.exr) or any single file of the sequence.
    """
    p = Path(pattern)
    if p.is_dir():
        files = sorted(f for f in p.iterdir() if f.suffix.lower() == ".exr")
        if not files:
            raise FileNotFoundError(f"No EXR files in {p}")
        p = files[0]
    name = p.name
    if "%" in name:
        rx = re.sub(r"\\?%0?\d*d", r"(\\d+)", re.escape(name))
    elif "#" in name:
        rx = re.sub(r"(\\#)+", r"(\\d+)", re.escape(name))
    else:
        m = _FRAME_RE.match(name)
        if not m:
            raise ValueError(f"Cannot find a frame number in {name}")
        rx = re.escape(m.group(1)) + r"(\d+)" + re.escape(m.group(3))
    rx_c = re.compile("^" + rx + "$", re.IGNORECASE)
    found = []
    for f in p.parent.iterdir():
        m = rx_c.match(f.name)
        if m:
            n = int(m.group(1))
            if (first is None or n >= first) and (last is None or n <= last):
                found.append((n, f))
    if not found:
        raise FileNotFoundError(f"No frames match {pattern}")
    return sorted(found)
