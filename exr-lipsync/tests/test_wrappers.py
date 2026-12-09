"""The wrappers' plumbing, tested against stand-in 'model' scripts.

No lip-sync model runs here. The stand-ins copy the behaviours that matter for
frame-exactness, read from each model's source: a 25 fps clock, output length
set by the audio, extra frames at the end.
"""
import subprocess
import sys
import wave
from fractions import Fraction
from pathlib import Path

import cv2
import numpy as np
import pytest

from exrlipsync.engines import CommandEngine

WRAP = Path(__file__).resolve().parents[1] / "wrappers"
sys.path.insert(0, str(WRAP))
import _common as c  # noqa: E402

# Stand-in for TBDub's inference.py: length = floor(audio seconds * 25), 25 fps out, picture negated.
FAKE_TBDUB = r'''
import argparse, subprocess, os, wave
p = argparse.ArgumentParser()
p.add_argument("--video"); p.add_argument("--audio"); p.add_argument("--output-dir"); p.add_argument("--sample-name")
p.add_argument("--cropped-input", action="store_true")
a, _ = p.parse_known_args()
assert a.cropped_input
with wave.open(a.audio) as w:
    n = int(w.getnframes() / w.getframerate() * 25)
os.makedirs(a.output_dir, exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-stream_loop", "3", "-i", a.video, "-vf", "negate,scale=256:256",
                "-frames:v", str(n), "-r", "25", "-c:v", "libx264", "-crf", "6", "-pix_fmt", "yuv420p",
                os.path.join(a.output_dir, a.sample_name + "_tbdub.mp4")], check=True)
'''
FAKE_TORCH = "class cuda:\n    @staticmethod\n    def is_available():\n        return %s\n"


def make_inputs(tmp, n):
    d = tmp / "work" / "model_in"
    d.mkdir(parents=True)
    for i in range(n):
        cv2.imwrite(str(d / f"{1001 + i:08d}.png"), np.full((128, 128, 3), 20 + 7 * i, np.uint8))
    (tmp / "work" / "model_out").mkdir()
    return d, tmp / "work" / "model_out"


def click_wav(path, at, seconds=3.0, sr=48000):
    x = np.zeros(int(seconds * sr), np.int16)
    i = int(at * sr)
    x[i:i + 200] = 20000
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(x.tobytes())


def click_time(path):
    with wave.open(str(path)) as w:
        sr, n = w.getframerate(), w.getnframes()
        x = np.abs(np.frombuffer(w.readframes(n), np.int16).astype(np.float32))
    return int(np.argmax(x > 0.3 * x.max())) / sr, n / sr


@pytest.mark.parametrize("mode", ["tempo", "resample"])
@pytest.mark.parametrize("fps", ["24000/1001", "24", "25"])
def test_audio_lands_on_the_right_model_frame(tmp_path, mode, fps):
    rate = c.parse_fps(fps)
    frame, first, n = 30, 12, 48                      # a click on plate frame 30 of a shot starting at 12
    offset = float(first / rate)
    click_wav(tmp_path / "a.wav", at=float(frame / rate))
    c.fit_audio(str(tmp_path / "a.wav"), tmp_path / "fit.wav", offset, n, rate, mode, tail_frames=0.5)
    t, dur = click_time(tmp_path / "fit.wav")
    # 'resample' is exact. ffmpeg's atempo moves a click about 18 ms early (measured), so it is
    # not the default; this bound only stops it getting worse.
    assert abs(t - (frame - first) / 25) < (0.003 if mode == "resample" else 0.025)
    assert abs(dur - (n + 0.5) / 25) < 0.002


def test_audio_before_its_start_is_silence(tmp_path):
    click_wav(tmp_path / "a.wav", at=0.0)
    c.fit_audio(str(tmp_path / "a.wav"), tmp_path / "fit.wav", -0.5, 24, Fraction(24), "resample")
    t, _ = click_time(tmp_path / "fit.wav")
    assert abs(t - 12 / 25) < 0.006


def test_parse_fps():
    assert c.parse_fps("23.976") == Fraction(24000, 1001) == c.parse_fps("24000/1001")
    assert c.parse_fps("24") == 24 and c.parse_fps("24/1") == 24


def fake_tbdub(tmp, cuda=True):
    repo = tmp / "TBDub"
    (repo / "checkpoints").mkdir(parents=True)
    (repo / "inference.py").write_text(FAKE_TBDUB)
    (repo / "checkpoints" / "tbdub_student.safetensors").write_bytes(b"stand-in")
    (repo / "torch.py").write_text(FAKE_TORCH % cuda)   # stands in for the model env's PyTorch
    return repo


def tbdub_engine(repo):
    return CommandEngine(f"PYTHONPATH={repo} {sys.executable} {WRAP / 'run_tbdub.py'} --repo {repo} "
                         "--in-dir {in_dir} --out-dir {out_dir} --audio {audio} --fps {fps} --offset {offset}")


def test_wrapper_returns_every_frame_in_order_at_23976(tmp_path):
    n = 31
    in_dir, out_dir = make_inputs(tmp_path, n)
    click_wav(tmp_path / "a.wav", at=0.5)
    tbdub_engine(fake_tbdub(tmp_path)).run(in_dir, out_dir, tmp_path / "a.wav", 23.976, 0.25)
    names = sorted(p.name for p in out_dir.glob("*.png"))
    assert names == sorted(p.name for p in in_dir.glob("*.png"))
    for i, name in enumerate(names):
        img = cv2.imread(str(out_dir / name))
        assert img.shape == (128, 128, 3)                       # resized back from the model's size
        assert abs(float(img.mean()) - (255 - (20 + 7 * i))) < 3.5   # frame i came back as frame i
    assert not list((tmp_path / "work").glob("tbdub_*"))        # temporary files removed


def test_wrapper_refuses_without_a_gpu_and_writes_nothing(tmp_path):
    in_dir, out_dir = make_inputs(tmp_path, 8)
    click_wav(tmp_path / "a.wav", at=0.1)
    with pytest.raises(subprocess.CalledProcessError):
        tbdub_engine(fake_tbdub(tmp_path, cuda=False)).run(in_dir, out_dir, tmp_path / "a.wav", 24.0, 0.0)
    assert not list(out_dir.glob("*.png"))


@pytest.mark.parametrize("script", ["run_tbdub.py", "run_latentsync.py", "run_musetalk.py"])
def test_wrappers_stop_when_weights_are_missing(tmp_path, script):
    in_dir, out_dir = make_inputs(tmp_path, 4)
    click_wav(tmp_path / "a.wav", at=0.1)
    repo = tmp_path / "repo"
    (repo / "scripts").mkdir(parents=True)
    for f in ("inference.py", "scripts/inference.py"):
        (repo / f).write_text("raise SystemExit('must not run')")
    res = subprocess.run([sys.executable, str(WRAP / script), "--repo", str(repo), "--in-dir", str(in_dir),
                          "--out-dir", str(out_dir), "--audio", str(tmp_path / "a.wav"), "--fps", "24"],
                         capture_output=True, text=True)
    assert res.returncode != 0 and "weights not found" in res.stderr
    assert not list(out_dir.glob("*.png"))
