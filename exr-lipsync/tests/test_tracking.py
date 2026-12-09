import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
import OpenImageIO as oiio
import pytest

from exrlipsync import colour, tracking
from exrlipsync.engines import DemoEngine, IdentityEngine
from exrlipsync.pipeline import ShotJob, run_shot
from exrlipsync.quality import fps_arg

from test_pipeline import attrs, make_seq, make_wav, read


def template(cx, cy, side, roll=0.0):
    """A 478-point face in the MediaPipe layout: oval on an ellipse, eyes, nose base, cheeks."""
    pts = np.tile([0.0, 0.0], (478, 1))
    for i, idx in enumerate(tracking.FACE_OVAL):
        a = np.deg2rad(-90 + i * 10)
        pts[idx] = [0.40 * np.cos(a), 0.5 * np.sin(a)]
    pts[33], pts[133], pts[362], pts[263] = [-0.25, -0.1], [-0.1, -0.1], [0.1, -0.1], [0.25, -0.1]
    pts[2], pts[205], pts[425] = [0, 0.12], [-0.2, 0.15], [0.2, 0.15]
    c, s = np.cos(roll), np.sin(roll)
    return pts @ np.array([[c, s], [-s, c]]) * side + [cx, cy]


class FakeDetector(tracking.LandmarkDetector):
    def __init__(self, path, miss=(), weak=(), noise=0.0):
        self.path, self.miss, self.weak, self.i = path, set(miss), set(weak), 0
        self.rng = np.random.default_rng(0)
        self.noise = noise

    def detect(self, img, hint=None):
        i = self.i
        self.i += 1
        if i in self.miss:
            return None
        cx, cy, side = self.path(i)
        pts = template(cx, cy, side) + self.rng.normal(0, self.noise, (478, 2))
        return tracking.Detection(pts, 0.2 if i in self.weak else 0.95)


def blank(n):
    return np.zeros((320, 480, 3), np.uint8), (0, 0)


def test_track_auto_follows_a_moving_face_and_smooths_noise():
    frames = list(range(1001, 1041))
    path = lambda i: (200 + 3 * i, 150 + 1 * i, 120)
    track = tracking.track_auto(frames, blank, FakeDetector(path, noise=1.5), size=512, pad=1.5)
    assert track.method == "landmarks" and not track.low
    centres = []
    for i, n in enumerate(frames):
        a = track.affine(n)
        cx, cy, _ = path(i)
        centres.append(a[:, :2] @ [cx, cy] + a[:, 2])       # true centre in crop space
        assert abs(np.hypot(a[0, 0], a[1, 0]) - 512 / (120 * 1.5)) < 0.1
    centres = np.array(centres)
    assert np.abs(centres - 256).max() < 6                  # locked to the middle of the crop, ends too
    # Frame-to-frame wobble of the crop is well below the wobble of the raw landmarks.
    assert np.diff(centres, axis=0).std() < 1.5 * (512 / 180) * 0.5


def test_track_auto_fills_gaps_and_flags_them():
    frames = list(range(10, 30))
    path = lambda i: (240 + 2 * i, 160, 100)
    track = tracking.track_auto(frames, blank, FakeDetector(path, miss={0, 7, 8}, weak={12}))
    assert set(track.low) == {10, 17, 18, 22}
    assert "no face" in track.low[17] and "weak" in track.low[22]
    assert track.confidence[17] == 0.0
    a = track.affine(17)
    assert np.abs(a[:, :2] @ [240 + 14, 160] + a[:, 2] - 256).max() < 3   # interpolated position


def test_track_auto_flags_a_jump_and_fails_with_no_face():
    frames = list(range(20))
    path = lambda i: (300 if i == 10 else 200, 160, 100)
    track = tracking.track_auto(frames, blank, FakeDetector(path))
    assert 10 in track.low and "jumped" in track.low[10]
    with pytest.raises(RuntimeError, match="no face"):
        tracking.track_auto(frames, blank, FakeDetector(path, miss=set(range(20))))


def test_roll_is_levelled():
    pts = template(240, 160, 120, roll=np.deg2rad(20))
    track = tracking.track_auto([1], lambda n: blank(n), type("D", (tracking.LandmarkDetector,), {
        "detect": lambda self, img, hint=None: tracking.Detection(pts, 0.9)})())
    a = track.affine(1)
    eyes = pts[[33, 263]] @ a[:, :2].T + a[:, 2]
    assert abs(eyes[0, 1] - eyes[1, 1]) < 0.5 and eyes[0, 0] < eyes[1, 0]


def test_landmark_matte_covers_the_mouth_not_the_eyes():
    pts = template(256, 256, 340)
    m = tracking.landmark_matte(pts, 512)
    assert m.dtype == np.float32 and m.min() == 0.0 and m.max() == 1.0
    assert m[int(256 + 0.30 * 340), 256] == 1.0             # mouth
    assert m[int(256 + 0.47 * 340), 256] > 0.9              # chin
    assert m[int(256 - 0.10 * 340), 256 - 60] == 0.0        # eye
    assert m[:int(256 - 0.08 * 340)].max() == 0.0           # nothing at eye level or above
    assert m[:, :40].max() == 0.0 and m[:, -40:].max() == 0.0
    edge = (m > 0) & (m < 1)
    assert edge.sum() > 2000                                # soft edge, not a hard cut


def test_auto_pipeline_identity_is_bit_exact_and_reports(tmp_path):
    src = make_seq(tmp_path)
    det = FakeDetector(lambda i: (240, 160, 180), miss={2})
    run_shot(ShotJob(source=str(src), output=str(tmp_path / "out"), boxes=None), IdentityEngine(),
             log=lambda *_: None, detector=det)
    for f in sorted(src.glob("*.exr")):
        a, b = read(f), read(tmp_path / "out" / f.name)
        assert np.array_equal(a.pixels, b.pixels) and attrs(a.spec) == attrs(b.spec)
    q = json.loads((tmp_path / "out" / "exrlipsync_quality.json").read_text())
    assert q["frames_processed"] == 6 and q["tracking"] == "landmarks"
    assert [f["frame"] for f in q["low_confidence_frames"]] == [1003]
    assert q["changed_area"]["frames_unchanged"] == [1001, 1002, 1003, 1004, 1005, 1006]


def test_quality_report_and_review_movie(tmp_path):
    src = make_seq(tmp_path, n=8)
    wav = tmp_path / "a.wav"
    make_wav(wav, seconds=0.2)                              # shorter than the shot on purpose
    out = tmp_path / "out"
    run_shot(ShotJob(source=str(src), output=str(out), boxes=None, audio=str(wav), fps=23.976),
             DemoEngine(), log=lambda *_: None, detector=FakeDetector(lambda i: (240, 160, 180)))
    q = json.loads((out / "exrlipsync_quality.json").read_text())
    assert len(q["per_frame"]) == 8
    changed = [f for f in q["per_frame"] if f["changed_pixels"]]
    assert changed and all(0 < f["changed_pct_of_frame"] < 20 for f in changed)
    x, y, w, h = changed[0]["changed_box"]
    assert 150 < x and x + w < 330 and 130 < y and y + h < 300      # change sits on the lower face
    assert all(f["tracking_confidence"] == 0.95 for f in q["per_frame"])
    movie = Path(q["review_movie"])
    assert movie.name == "exrlipsync_review.mp4" and movie.exists()
    probe = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v",
                            "-show_entries", "stream=r_frame_rate,nb_read_frames", "-of", "csv=p=0",
                            str(movie)], capture_output=True, text=True).stdout.strip()
    assert probe == "24000/1001,8"


def test_fps_is_exact():
    assert fps_arg(23.976) == "24000/1001" and fps_arg(23.98) == "24000/1001"
    assert fps_arg(24) == "24/1" and fps_arg(25.0) == "25/1" and fps_arg(29.97) == "30000/1001"


def test_mediapipe_finds_a_small_moving_face(tmp_path):
    pytest.importorskip("mediapipe")
    skdata = pytest.importorskip("skimage.data")
    try:
        det = tracking.MediaPipeDetector()
    except (RuntimeError, OSError) as e:                    # no model files and no network, or no libEGL
        pytest.skip(str(e))
    lin = colour.srgb_decode(skdata.astronaut().astype(np.float32) / 255) * 0.6
    face = cv2.resize(lin, (300, 300), interpolation=cv2.INTER_AREA)   # the face itself is ~60 px
    src = tmp_path / "src"
    src.mkdir()
    for i in range(6):
        plate = np.full((720, 1280, 3), 0.02, np.float32)
        plate[200:500, 400 + 8 * i:700 + 8 * i] = face
        spec = oiio.ImageSpec(1280, 720, 3, oiio.HALF)
        o = oiio.ImageOutput.create(str(src / f"a.{i + 1}.exr"))
        o.open(str(src / f"a.{i + 1}.exr"), spec)
        o.write_image(plate)
        o.close()
    try:
        run_shot(ShotJob(source=str(src), output=str(tmp_path / "out"), boxes=None,
                         colourspace="lin_rec709", review=False), DemoEngine(),
                 log=lambda *_: None, detector=det)
    finally:
        det.close()
    q = json.loads((tmp_path / "out" / "exrlipsync_quality.json").read_text())
    assert not q["low_confidence_frames"]
    for i, f in enumerate(q["per_frame"]):
        assert f["tracking_confidence"] > 0.6 and 45 < f["face_px"] < 80
        x, y, w, h = f["changed_box"]                       # the demo mouth lands on the real mouth
        assert abs(x + w / 2 - (400 + 8 * i + 132)) < 6 and abs(y + h / 2 - (200 + 88)) < 6
