"""Per-shot quality report and a before/after review movie."""

from __future__ import annotations

import json
import shutil
import subprocess
from fractions import Fraction
from pathlib import Path

import cv2
import numpy as np

REPORT_NAME = "exrlipsync_quality.json"
MOVIE_NAME = "exrlipsync_review.mp4"


def fps_fraction(fps: float) -> Fraction:
    """Exact frame rate: 23.976 means 24000/1001, 29.97 means 30000/1001, and so on."""
    for base in (24, 30, 48, 60, 120):
        if abs(fps - base * 1000 / 1001) < 0.01 and abs(fps - base) > 0.005:
            return Fraction(base * 1000, 1001)
    return Fraction(fps).limit_denominator(1000)


def fps_arg(fps: float) -> str:
    f = fps_fraction(fps)
    return f"{f.numerator}/{f.denominator}"


def _fit(img: np.ndarray, w: int, h: int) -> np.ndarray:
    """Scale to fit inside w x h, centred on black."""
    ih, iw = img.shape[:2]
    k = min(w / iw, h / ih)
    nw, nh = max(int(round(iw * k)), 1), max(int(round(ih * k)), 1)
    small = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR)
    out = np.zeros((h, w, 3), np.uint8)
    y, x = (h - nh) // 2, (w - nw) // 2
    out[y:y + nh, x:x + nw] = small
    return out


def _label(img: np.ndarray, text: str, colour=(255, 255, 255), y: int = 24) -> None:
    cv2.putText(img, text, (10, y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 3, cv2.LINE_AA)
    cv2.putText(img, text, (10, y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, colour, 1, cv2.LINE_AA)


class ReviewMovie:
    """Top row: whole frame before | after. Bottom row: face before | after | what changed.

    Frames are piped to ffmpeg at the shot's exact frame rate, with the dialogue
    audio laid in at the right offset. All pictures are display-referred sRGB at
    the exposure the model saw; this is a review aid, not a colour reference.
    """

    PANEL = 480

    def __init__(self, path: Path, fps: float, aspect: float, audio: str | None = None,
                 audio_offset: float = 0.0):
        self.path = Path(path)
        self.error: str | None = None
        self.proc = None
        p = self.PANEL
        self.w = 3 * p
        self.half = self.w // 2
        self.top_h = int(round(self.half / max(aspect, 0.1) / 2)) * 2
        self.h = self.top_h + p
        if not shutil.which("ffmpeg"):
            self.error = "ffmpeg not found; no review movie written"
            return
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", f"{self.w}x{self.h}", "-r", fps_arg(fps), "-i", "-"]
        if audio:
            if audio_offset >= 0:
                cmd += ["-ss", f"{audio_offset:.6f}", "-i", str(audio)]
            else:
                cmd += ["-itsoffset", f"{-audio_offset:.6f}", "-i", str(audio)]
            # Pad the audio with silence so the picture, not the audio, sets the length.
            cmd += ["-map", "0:v", "-map", "1:a", "-af", "apad", "-c:a", "aac", "-b:a", "192k",
                    "-shortest"]
        cmd += ["-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-r", fps_arg(fps),
                "-movflags", "+faststart", str(self.path)]
        self.proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    def add(self, frame: int, before_full, after_full, before_crop, after_crop, matte_crop,
            flag: str | None = None):
        if self.proc is None:
            return
        p = self.PANEL
        canvas = np.zeros((self.h, self.w, 3), np.uint8)
        canvas[:self.top_h, :self.half] = _fit(before_full, self.half, self.top_h)
        canvas[:self.top_h, self.half:] = _fit(after_full, self.half, self.top_h)
        b, a = _fit(before_crop, p, p), _fit(after_crop, p, p)
        diff = np.abs(a.astype(np.int16) - b.astype(np.int16)).max(axis=2)
        heat = cv2.applyColorMap(np.clip(diff * 6, 0, 255).astype(np.uint8), cv2.COLORMAP_INFERNO)[:, :, ::-1]
        heat = np.ascontiguousarray(heat)
        m = cv2.resize(matte_crop, (p, p), interpolation=cv2.INTER_LINEAR)
        edges = cv2.Canny((m > 0.5).astype(np.uint8) * 255, 50, 150) > 0
        heat[edges] = (0, 255, 0)
        canvas[self.top_h:, :p], canvas[self.top_h:, p:2 * p], canvas[self.top_h:, 2 * p:] = b, a, heat
        _label(canvas[:self.top_h, :self.half], f"BEFORE  frame {frame}")
        _label(canvas[:self.top_h, self.half:], "AFTER")
        _label(canvas[self.top_h:, :p], "before (face crop)")
        _label(canvas[self.top_h:, p:2 * p], "after")
        _label(canvas[self.top_h:, 2 * p:], "change x6, green = matte edge")
        if flag:
            _label(canvas[:self.top_h, :self.half], "CHECK TRACK: " + flag, (255, 80, 80), 50)
        try:
            self.proc.stdin.write(canvas.tobytes())
        except BrokenPipeError:
            self.error = "ffmpeg stopped: " + self.proc.stderr.read().decode(errors="replace")[-400:]
            self.proc = None

    def close(self) -> str | None:
        """Finish the file. Returns its path, or None if it could not be made."""
        if self.proc is not None:
            self.proc.stdin.close()
            err = self.proc.stderr.read().decode(errors="replace")
            if self.proc.wait() != 0:
                self.error = "ffmpeg failed: " + err[-400:]
            self.proc = None
        return str(self.path) if self.error is None and self.path.exists() else None


def write_report(out_dir: Path, per_frame: list[dict], track, engine: str, movie: str | None,
                 movie_error: str | None) -> dict:
    changed = np.array([f["changed_pixels"] for f in per_frame], np.float64)
    pct = np.array([f["changed_pct_of_frame"] for f in per_frame], np.float64)
    med = float(np.median(changed)) if len(changed) else 0.0
    # Frames whose changed area is far from the shot's norm are worth a look too.
    outliers = [f["frame"] for f in per_frame
                if med > 0 and (f["changed_pixels"] > 2.5 * med or f["changed_pixels"] < 0.2 * med)]
    report = {
        "frames_processed": len(per_frame),
        "first": per_frame[0]["frame"] if per_frame else None,
        "last": per_frame[-1]["frame"] if per_frame else None,
        "engine": engine,
        "tracking": track.method,
        "changed_area": {
            "mean_pixels": float(changed.mean()) if len(changed) else 0.0,
            "max_pixels": int(changed.max()) if len(changed) else 0,
            "mean_pct_of_frame": float(pct.mean()) if len(pct) else 0.0,
            "max_pct_of_frame": float(pct.max()) if len(pct) else 0.0,
            "frames_unchanged": [f["frame"] for f in per_frame if f["changed_pixels"] == 0],
            "frames_far_from_median": outliers,
        },
        "low_confidence_frames": [{"frame": n, "reason": why} for n, why in sorted(track.low.items())],
        "review_movie": movie,
        "review_movie_error": movie_error,
        "per_frame": per_frame,
    }
    if track.method != "landmarks":
        report["tracking_note"] = ("Face box was given by hand, so there is no tracking confidence. "
                                   "Use --face-box auto to get one.")
    (Path(out_dir) / REPORT_NAME).write_text(json.dumps(report, indent=2))
    return report
