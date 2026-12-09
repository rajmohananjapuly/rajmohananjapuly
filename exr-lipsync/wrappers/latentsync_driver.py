#!/usr/bin/env python3
"""Runs LatentSync's scripts/inference.py with a MediaPipe face detector in
place of its InsightFace one. Run from the LatentSync checkout, in LatentSync's
Python environment. The checkout is not modified and insightface is never
imported (it does not need to be installed).

LatentSync only uses three points from its detector: the two eyebrow centres
and a "nose centre", averaged from InsightFace 106-point landmarks. The
MediaPipe points chosen below are an UNCALIBRATED approximation of those.
A consistent offset shifts where LatentSync puts its mouth mask. On the first
real run, check the aligned face and adjust NOSE / the eyebrow sets.
"""
import argparse
import os
import sys
import types

import numpy as np

# MediaPipe face-mesh indices. "Left" here means image-left, as in LatentSync's template.
BROW_IMAGE_LEFT = [70, 63, 105, 66, 107, 46, 53, 52, 65, 55]
BROW_IMAGE_RIGHT = [300, 293, 334, 296, 336, 276, 283, 282, 295, 285]
NOSE = [1, 4, 5, 195]


class FaceDetector:
    def __init__(self, device="cuda"):
        import mediapipe as mp
        from mediapipe.tasks import python as mpp
        from mediapipe.tasks.python import vision
        self._mp = mp
        self._lm = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
            base_options=mpp.BaseOptions(model_asset_path=os.environ["EXRLIPSYNC_FACE_LANDMARKER"]),
            num_faces=4, min_face_detection_confidence=0.3))

    def __call__(self, frame, threshold=0.5):
        if hasattr(frame, "cpu"):
            frame = frame.cpu().numpy()
        frame = np.ascontiguousarray(np.asarray(frame, dtype=np.uint8))
        h, w = frame.shape[:2]
        res = self._lm.detect(self._mp.Image(image_format=self._mp.ImageFormat.SRGB, data=frame))
        if not res.face_landmarks:
            return None, None
        faces = [np.array([[p.x * w, p.y * h] for p in f]) for f in res.face_landmarks]
        pts = max(faces, key=lambda f: np.ptp(f[:, 0]) * np.ptp(f[:, 1]))
        lmk = np.zeros((106, 2), np.float64)
        lmk[[43, 48, 49, 50, 51]] = pts[BROW_IMAGE_LEFT].mean(0)
        lmk[101:106] = pts[BROW_IMAGE_RIGHT].mean(0)
        lmk[[74, 77, 83, 86]] = pts[NOSE].mean(0)
        x1, y1 = pts.min(0)
        x2, y2 = pts.max(0)
        return (int(x1), int(y1), int(x2), int(y2)), np.round(lmk).astype(np.int_)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--face-landmarker", required=True)
    own, rest = ap.parse_known_args()
    if rest and rest[0] == "--":
        rest = rest[1:]
    os.environ["EXRLIPSYNC_FACE_LANDMARKER"] = own.face_landmarker

    sys.path.insert(0, os.getcwd())
    stub = types.ModuleType("latentsync.utils.face_detector")
    stub.FaceDetector = FaceDetector
    sys.modules["latentsync.utils.face_detector"] = stub   # registered before LatentSync imports it

    from omegaconf import OmegaConf
    import scripts.inference as inference
    assert "insightface" not in sys.modules, "InsightFace was imported; refusing to continue"

    p = argparse.ArgumentParser()
    p.add_argument("--unet_config_path", type=str, required=True)
    p.add_argument("--inference_ckpt_path", type=str, required=True)
    p.add_argument("--video_path", type=str, required=True)
    p.add_argument("--audio_path", type=str, required=True)
    p.add_argument("--video_out_path", type=str, required=True)
    p.add_argument("--inference_steps", type=int, default=20)
    p.add_argument("--guidance_scale", type=float, default=1.0)
    p.add_argument("--temp_dir", type=str, default="temp")
    p.add_argument("--seed", type=int, default=1247)
    p.add_argument("--enable_deepcache", action="store_true")
    args = p.parse_args(rest)
    inference.main(config=OmegaConf.load(args.unet_config_path), args=args)


if __name__ == "__main__":
    main()
