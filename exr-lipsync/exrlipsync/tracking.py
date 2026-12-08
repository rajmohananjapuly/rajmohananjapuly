"""Where the face is in each frame, and the mouth matte in crop space.

A track gives, per frame, the 2x3 affine that maps plate pixels (display
window coordinates) into a square crop of `size` pixels. v0 takes face boxes
from the user (one box, or keyframed boxes in a JSON file); an automatic
landmark tracker plugs in behind the same interface.
"""

from __future__ import annotations

import json
from dataclasses import dataclass

import cv2
import numpy as np


@dataclass
class FaceTrack:
    size: int
    affines: dict[int, np.ndarray]  # frame -> 2x3 plate->crop

    def affine(self, frame: int) -> np.ndarray:
        return self.affines[frame]


def _box_to_affine(box, size: int, pad: float) -> np.ndarray:
    x, y, w, h = box
    side = max(w, h) * pad
    s = size / side
    cx, cy = x + w / 2.0, y + h / 2.0
    return np.array([[s, 0, size / 2.0 - s * cx], [0, s, size / 2.0 - s * cy]], np.float64)


def track_from_boxes(frames: list[int], boxes: dict[int, list[float]], size: int = 512,
                     pad: float = 1.5, smooth: int = 5) -> FaceTrack:
    """Build a track from keyframed face boxes (x, y, w, h in plate pixels).

    Missing frames are linearly interpolated, then the path is smoothed with a
    moving average of `smooth` frames so the crop does not jitter.
    """
    keys = sorted(boxes)
    arr = np.array([boxes[k] for k in keys], dtype=np.float64)
    f = np.array(frames, dtype=np.float64)
    interp = np.stack([np.interp(f, keys, arr[:, i]) for i in range(4)], axis=1)
    if smooth > 1 and len(frames) > 2:
        k = min(smooth, len(frames)) | 1
        padded = np.pad(interp, ((k // 2, k // 2), (0, 0)), mode="edge")
        kern = np.ones(k) / k
        interp = np.stack([np.convolve(padded[:, i], kern, mode="valid") for i in range(4)], 1)
    return FaceTrack(size, {n: _box_to_affine(interp[i], size, pad) for i, n in enumerate(frames)})


def load_boxes(arg: str) -> dict[int, list[float]]:
    """'x,y,w,h' for a static box, or a JSON file {"1001": [x, y, w, h], ...}."""
    if arg.lower().endswith(".json"):
        with open(arg) as fh:
            return {int(k): list(map(float, v)) for k, v in json.load(fh).items()}
    vals = [float(v) for v in arg.split(",")]
    if len(vals) != 4:
        raise ValueError("--face-box needs x,y,w,h or a .json file")
    return {0: vals}


def mouth_matte(size: int, centre=(0.5, 0.67), radii=(0.24, 0.19), feather: float = 0.07) -> np.ndarray:
    """Soft elliptical matte over the mouth and chin, in crop space, 0..1.

    Defaults assume a crop of 1.5x the face box centred on the face.
    """
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    d = np.sqrt(((xx / size - centre[0]) / radii[0]) ** 2 + ((yy / size - centre[1]) / radii[1]) ** 2)
    f = max(feather / min(radii), 1e-6)
    t = np.clip((1.0 - d) / f, 0.0, 1.0)
    return (t * t * (3 - 2 * t)).astype(np.float32)


def warp_to_crop(img: np.ndarray, affine: np.ndarray, size: int) -> np.ndarray:
    scale = float(np.hypot(affine[0, 0], affine[1, 0]))
    if scale < 1.0:  # shrinking: prefilter so the crop does not alias
        sigma = 0.5 * (1.0 / scale - 1.0)
        if sigma > 0.3:
            img = cv2.GaussianBlur(img, (0, 0), sigma)
    return cv2.warpAffine(img, affine, (size, size), flags=cv2.INTER_CUBIC,
                          borderMode=cv2.BORDER_REPLICATE)


def warp_to_plate(img: np.ndarray, affine: np.ndarray, width: int, height: int,
                  border=cv2.BORDER_CONSTANT) -> np.ndarray:
    return cv2.warpAffine(img, affine, (width, height), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP,
                          borderMode=border, borderValue=0)
