"""Where the face is in each frame, and the mouth matte in crop space.

A track gives, per frame, the 2x3 affine that maps plate pixels (display
window coordinates) into a square crop of `size` pixels. The track comes from
face boxes typed in by the user (`track_from_boxes`) or from per-frame face
landmarks (`track_auto`, MediaPipe by default). A landmark track also carries
a mouth matte shaped by the jaw line, a confidence per frame and the frames
that need a look.
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass, field

import cv2
import numpy as np


@dataclass
class FaceTrack:
    size: int
    affines: dict[int, np.ndarray]  # frame -> 2x3 plate->crop
    method: str = "boxes"
    landmarks: dict[int, np.ndarray] = field(default_factory=dict)  # frame -> (N, 2) plate px, smoothed
    confidence: dict[int, float] = field(default_factory=dict)      # frame -> 0..1 (0 = no face found)
    jitter: dict[int, float] = field(default_factory=dict)          # raw vs smoothed centre, in face widths
    face_px: dict[int, float] = field(default_factory=dict)         # face size in plate pixels
    low: dict[int, str] = field(default_factory=dict)               # frame -> why it needs a look

    def affine(self, frame: int) -> np.ndarray:
        return self.affines[frame]

    def matte(self, frame: int) -> np.ndarray | None:
        """Landmark-shaped mouth matte in crop space, or None for a box track."""
        pts = self.landmarks.get(frame)
        if pts is None:
            return None
        a = self.affines[frame]
        return landmark_matte(pts @ a[:, :2].T + a[:, 2], self.size)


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


def load_boxes(arg: str) -> dict[int, list[float]] | None:
    """'auto' (returns None), 'x,y,w,h' for a static box, or a JSON file
    {"1001": [x, y, w, h], ...}."""
    if arg.strip().lower() == "auto":
        return None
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


# --------------------------------------------------------------------------
# Automatic tracking from face landmarks
# --------------------------------------------------------------------------
# Indices into the 478-point MediaPipe face mesh.
FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400,
             377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
EYE_A, EYE_B = (33, 133), (362, 263)   # eye corners; A is on the image-left side of an upright face
# Lower face: along the jaw from cheek to cheek, then back across under the nose.
LOWER_FACE = [132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361,
              425, 2, 205]
CHIN = 152
NOSE_BASE = 2


@dataclass
class Detection:
    points: np.ndarray  # (478, 2) pixel coordinates in the image given to detect()
    score: float        # 0..1 face confidence


class LandmarkDetector:
    """Finds one face in an 8-bit sRGB image. `hint` is (cx, cy, side) of the
    face in the previous frame, or None."""

    def detect(self, rgb_u8: np.ndarray, hint=None) -> Detection | None:
        raise NotImplementedError

    def close(self) -> None:
        pass


def _box_of(points: np.ndarray):
    oval = points[FACE_OVAL]
    lo, hi = oval.min(0), oval.max(0)
    c = (lo + hi) / 2.0
    return float(c[0]), float(c[1]), float(max(hi - lo))


class MediaPipeDetector(LandmarkDetector):
    """MediaPipe FaceLandmarker (Apache-2.0 code and models), CPU.

    Every frame the landmarks are taken from a crop in which the face fills
    about half the picture, so accuracy does not depend on shot size:
      1. look around the previous frame's face;
      2. else look at the whole frame;
      3. else search overlapping tiles, which finds the small faces of wide shots.
    The confidence is the BlazeFace detection score on that final crop.
    """

    REFINE = 384        # refine-crop size in pixels
    REFINE_PAD = 2.2    # refine crop is this many face widths

    def __init__(self, landmark_model: str | None = None, detector_model: str | None = None,
                 pick=None, min_score: float = 0.3):
        import mediapipe as mp
        from mediapipe.tasks import python as mpp
        from mediapipe.tasks.python import vision

        from .models import ensure_model
        self._mp = mp
        self.pick = pick  # (x, y) in image pixels: track the face nearest this point
        self._lm = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
            base_options=mpp.BaseOptions(model_asset_path=landmark_model or ensure_model("face_landmarker")),
            num_faces=6, min_face_detection_confidence=min_score, min_face_presence_confidence=min_score))
        self._fd = vision.FaceDetector.create_from_options(vision.FaceDetectorOptions(
            base_options=mpp.BaseOptions(model_asset_path=detector_model or ensure_model("face_detector")),
            min_detection_confidence=0.05))

    def close(self):
        for t in (self._lm, self._fd):
            try:
                t.close()
            except Exception:
                pass

    def _faces(self, img: np.ndarray) -> list[np.ndarray]:
        h, w = img.shape[:2]
        mpi = self._mp.Image(image_format=self._mp.ImageFormat.SRGB, data=np.ascontiguousarray(img))
        res = self._lm.detect(mpi)
        return [np.array([[p.x * w, p.y * h] for p in f], np.float64) for f in res.face_landmarks]

    def _window(self, img, cx, cy, side):
        """Square window of the image, resized to REFINE. Returns (crop, scale, x0, y0)."""
        s = self.REFINE / side
        m = np.array([[s, 0, self.REFINE / 2 - s * cx], [0, s, self.REFINE / 2 - s * cy]])
        flags = cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR
        return cv2.warpAffine(img, m, (self.REFINE, self.REFINE), flags=flags,
                              borderMode=cv2.BORDER_REPLICATE), s, m[0, 2], m[1, 2]

    def _refine(self, img, box) -> Detection | None:
        cx, cy, side = box
        crop, s, tx, ty = self._window(img, cx, cy, side * self.REFINE_PAD)
        faces = self._faces(crop)
        if not faces:
            return None
        mid = self.REFINE / 2
        pts = min(faces, key=lambda f: np.hypot(*(np.array(_box_of(f)[:2]) - mid)))
        mpi = self._mp.Image(image_format=self._mp.ImageFormat.SRGB, data=np.ascontiguousarray(crop))
        score = 0.0
        bx, by, _ = _box_of(pts)
        for d in self._fd.detect(mpi).detections:
            b = d.bounding_box
            if b.origin_x <= bx <= b.origin_x + b.width and b.origin_y <= by <= b.origin_y + b.height:
                score = max(score, float(d.categories[0].score))
        return Detection((pts - [tx, ty]) / s, score)

    def _search(self, img) -> list[tuple]:
        """Face boxes found in the whole frame, then in tiles."""
        h, w = img.shape[:2]
        k = min(1.0, 1280.0 / max(h, w))
        small = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else img
        boxes = [tuple(v / k for v in _box_of(f)) for f in self._faces(small)]
        if boxes:
            return boxes
        for frac in (0.6, 0.3):
            side = frac * min(h, w)
            step = side / 2
            for y in np.arange(side / 2, h - side / 2 + step, step):
                for x in np.arange(side / 2, w - side / 2 + step, step):
                    cx, cy = min(x, w - side / 2), min(y, h - side / 2)
                    crop, s, tx, ty = self._window(img, cx, cy, side)
                    for f in self._faces(crop):
                        bx, by, bs = _box_of(f)
                        boxes.append(((bx - tx) / s, (by - ty) / s, bs / s))
            if boxes:
                return boxes
        return boxes

    def detect(self, rgb_u8, hint=None):
        if hint is not None:
            det = self._refine(rgb_u8, hint)
            if det is not None:
                c = np.array(_box_of(det.points)[:2])
                if np.hypot(*(c - hint[:2])) < hint[2]:  # still the same face
                    return det
        boxes = self._search(rgb_u8)
        if not boxes:
            return None
        if hint is not None:
            box = min(boxes, key=lambda b: np.hypot(b[0] - hint[0], b[1] - hint[1]))
        elif self.pick is not None:
            box = min(boxes, key=lambda b: np.hypot(b[0] - self.pick[0], b[1] - self.pick[1]))
        else:
            box = max(boxes, key=lambda b: b[2])
        return self._refine(rgb_u8, box)


def _smooth(x: np.ndarray, k: int) -> np.ndarray:
    """Zero-phase smoothing along axis 0 with a triangular window of k frames."""
    if k <= 1 or len(x) < 3:
        return x
    k = min(k, len(x)) | 1
    win = np.bartlett(k + 2)[1:-1]
    win /= win.sum()
    flat = x.reshape(len(x), -1)
    # Continue the motion past both ends, so a moving face is not dragged back there.
    padded = np.pad(flat, ((k // 2, k // 2), (0, 0)), mode="reflect", reflect_type="odd")
    out = np.stack([np.convolve(padded[:, i], win, mode="valid") for i in range(flat.shape[1])], 1)
    return out.reshape(x.shape)


def _pose(points: np.ndarray, align_roll: bool):
    """Centre, size and roll of the face from its landmarks."""
    ea, eb = points[list(EYE_A)].mean(0), points[list(EYE_B)].mean(0)
    roll = math.atan2(eb[1] - ea[1], eb[0] - ea[0]) if align_roll else 0.0
    c, s = math.cos(roll), math.sin(roll)
    rot = np.array([[c, s], [-s, c]])            # plate -> upright
    oval = points[FACE_OVAL] @ rot.T
    lo, hi = oval.min(0), oval.max(0)
    centre = ((lo + hi) / 2.0) @ rot             # back to plate
    return centre[0], centre[1], float(max(hi - lo)), roll


def track_auto(frames: list[int], read_u8, detector: LandmarkDetector, size: int = 512,
               pad: float = 1.5, smooth: int = 5, align_roll: bool = True,
               min_confidence: float = 0.5, max_jitter: float = 0.04, log=None) -> FaceTrack:
    """Track one face through the shot.

    read_u8(frame) returns (8-bit sRGB image, (ox, oy)), where (ox, oy) is added
    to image pixel coordinates to get plate (display window) coordinates.

    Frames where no face is found are filled in from their neighbours and
    reported in `low`, as are frames with a weak detection or a jump.
    """
    raw: list[np.ndarray | None] = []
    score = np.zeros(len(frames))
    hint = None
    for i, n in enumerate(frames):
        img, origin = read_u8(n)
        det = detector.detect(img, hint)
        if det is None:
            raw.append(None)
            continue
        hint = _box_of(det.points)
        raw.append(det.points + np.asarray(origin, np.float64))
        score[i] = det.score
    found = np.array([r is not None for r in raw])
    if not found.any():
        raise RuntimeError("Automatic tracking found no face in any frame. Check --colourspace and "
                           "--exposure, or give --face-box x,y,w,h.")

    # Fill gaps by interpolating landmarks in time (ends hold the nearest found frame).
    idx = np.arange(len(frames), dtype=np.float64)
    known = np.stack([r for r in raw if r is not None])            # (K, N, 2)
    flat = known.reshape(len(known), -1)
    pts = np.stack([np.interp(idx, idx[found], flat[:, j]) for j in range(flat.shape[1])], 1)
    pts = pts.reshape(len(frames), -1, 2)

    pose_raw = np.array([_pose(p, align_roll) for p in pts])       # cx, cy, side, roll
    pose_raw[:, 3] = np.unwrap(pose_raw[:, 3])
    pose = _smooth(pose_raw, smooth)
    # The matte follows the jaw, which moves with speech: smooth it lightly, and
    # relative to the smoothed head so the crop and the matte stay locked.
    pts_s = _smooth(pts, min(smooth, 3))

    track = FaceTrack(size, {}, method="landmarks")
    for i, n in enumerate(frames):
        cx, cy, side, roll = pose[i]
        s = size / (side * pad)
        c, sn = math.cos(roll), math.sin(roll)
        lin = s * np.array([[c, sn], [-sn, c]])
        track.affines[n] = np.concatenate([lin, (size / 2.0 - lin @ [cx, cy])[:, None]], 1)
        track.landmarks[n] = pts_s[i]
        track.confidence[n] = float(score[i])
        track.face_px[n] = float(side)
        jit = float(np.hypot(pose_raw[i, 0] - cx, pose_raw[i, 1] - cy) / side)
        track.jitter[n] = jit
        why = []
        if not found[i]:
            why.append("no face found, position interpolated")
        elif score[i] < min_confidence:
            why.append(f"weak detection ({score[i]:.2f})")
        if jit > max_jitter:
            why.append(f"face jumped {jit * 100:.0f}% of its width against the smoothed path")
        if why:
            track.low[n] = "; ".join(why)
    if log:
        log(f"tracking: face found in {int(found.sum())}/{len(frames)} frames, "
            f"{len(track.low)} flagged, face about {np.median(pose[:, 2]):.0f} px")
    return track


def landmark_matte(points_crop: np.ndarray, size: int, expand: float = 0.05, feather: float = 0.07,
                   chin_drop: float = 0.10) -> np.ndarray:
    """Soft matte over the mouth, chin and jaw, shaped by the face landmarks, 0..1.

    points_crop: (478, 2) landmarks in crop pixels. `expand` grows the shape and
    `feather` softens it, both as a fraction of the face height; `chin_drop`
    extends it below the chin so a mouth that opens wider than in the plate
    still fits.
    """
    oval = points_crop[FACE_OVAL]
    face_h = float(np.ptp(oval[:, 1])) or 1.0
    poly = points_crop[LOWER_FACE].copy()
    down = points_crop[CHIN] - points_crop[NOSE_BASE]
    down = down / max(np.linalg.norm(down), 1e-6)
    # Push the jaw points downwards, most at the chin, none at the cheeks.
    jaw = poly[:17]
    w = 1.0 - np.abs(np.linspace(-1, 1, 17)) ** 2
    poly[:17] = jaw + down * (chin_drop * face_h) * w[:, None]
    m = np.zeros((size, size), np.float32)
    cv2.fillPoly(m, [np.round(poly * 16).astype(np.int32)], 1.0, lineType=cv2.LINE_AA, shift=4)
    e = max(int(round(expand * face_h)), 0)
    if e:
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * e + 1, 2 * e + 1)))
    f = feather * face_h
    if f > 0.5:
        # Erode by the feather first so the soft edge falls inside the shape.
        r = max(int(round(f / 2)), 1)
        m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
        m = cv2.GaussianBlur(m, (0, 0), f / 2)
    return np.clip(m, 0.0, 1.0)
