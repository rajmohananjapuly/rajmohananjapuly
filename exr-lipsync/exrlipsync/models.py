"""Small model files the tracker needs, fetched once and checked by hash.

Both are Google MediaPipe models, published under Apache-2.0. On a machine
without internet, download them elsewhere and put them in the folder named by
EXRLIPSYNC_MODELS (default ~/.cache/exrlipsync).
"""

from __future__ import annotations

import hashlib
import os
import urllib.request
from pathlib import Path

_BASE = "https://storage.googleapis.com/mediapipe-models/"
MODELS = {
    "face_landmarker": ("face_landmarker.task",
                        _BASE + "face_landmarker/face_landmarker/float16/1/face_landmarker.task",
                        "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"),
    "face_detector": ("blaze_face_short_range.tflite",
                      _BASE + "face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
                      "b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f"),
}


def model_dir() -> Path:
    return Path(os.environ.get("EXRLIPSYNC_MODELS") or Path.home() / ".cache" / "exrlipsync")


def ensure_model(name: str) -> str:
    fname, url, sha = MODELS[name]
    path = model_dir() / fname
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(path.suffix + ".part")
        try:
            urllib.request.urlretrieve(url, tmp)
        except Exception as e:
            raise RuntimeError(f"Could not download {url} ({e}). Download it by hand and put it at "
                               f"{path}.") from e
        tmp.replace(path)
    got = hashlib.sha256(path.read_bytes()).hexdigest()
    if got != sha:
        raise RuntimeError(f"{path} does not match the expected file (sha256 {got}). Delete it and retry.")
    return str(path)
