"""Shared plumbing for the model wrappers. Standard library and the ffmpeg
command only, so it runs inside any model's own Python environment.

The frame-rate rule, used by every wrapper
------------------------------------------
The models are built for 25 fps: each video frame is paired with 1/25 s of
audio. Film runs at 24 or 24000/1001. The picture is never retimed here.
Instead the N crops are handed to the model *labelled* as 25 fps, and the
dialogue for the shot is time-scaled by 25/fps (about 4%) so that frame i still
meets the audio of plate time i/fps. The model returns N frames, which go back
one for one. The scaled audio is thrown away; the plate's own audio is never
touched.
"""

from __future__ import annotations

import argparse
import atexit
import shlex
import shutil
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path

MODEL_FPS = 25


def die(msg: str, code: int = 2):
    print(f"[exrlipsync wrapper] ERROR: {msg}", file=sys.stderr)
    sys.exit(code)


def say(msg: str):
    print(f"[exrlipsync wrapper] {msg}", file=sys.stderr, flush=True)


def parse_fps(text: str) -> Fraction:
    """'24000/1001', '24', '23.976' -> exact fraction (23.976 means 24000/1001)."""
    if "/" in text:
        a, b = text.split("/")
        return Fraction(int(a), int(b))
    v = float(text)
    for base in (24, 30, 48, 60):
        if abs(v - base * 1000 / 1001) < 0.01 and abs(v - base) > 0.005:
            return Fraction(base * 1000, 1001)
    return Fraction(v).limit_denominator(1000)


def base_parser(desc: str) -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description=desc)
    ap.add_argument("--in-dir", required=True, help="{in_dir}: PNG crops from exrlipsync")
    ap.add_argument("--out-dir", required=True, help="{out_dir}: where the model's PNGs go")
    ap.add_argument("--audio", required=True, help="{audio}: dialogue WAV")
    ap.add_argument("--fps", required=True, help="{fps}: the shot's true frame rate")
    ap.add_argument("--offset", default="0", help="{offset}: seconds into the audio of the first frame")
    ap.add_argument("--repo", required=True, help="path to the model's git checkout")
    ap.add_argument("--python", default=sys.executable,
                    help="Python of the model's own environment (default: the one running this script)")
    ap.add_argument("--audio-fit", choices=["resample", "tempo"], default="resample",
                    help="how the dialogue is scaled to the model's 25 fps clock. 'resample' (default) "
                         "is sample-exact and raises pitch by the same 4%%. 'tempo' keeps the pitch "
                         "but ffmpeg's atempo shifted a test click about 18 ms early")
    ap.add_argument("--keep", action="store_true", help="keep the wrapper's temporary files")
    ap.add_argument("--dry-run", action="store_true", help="print the model command and stop")
    return ap


def frame_files(in_dir: str) -> list[Path]:
    files = sorted(Path(in_dir).glob("*.png"))
    if not files:
        die(f"no PNG frames in {in_dir}")
    return files


def run(cmd: list[str], cwd=None, env=None):
    say("$ " + " ".join(shlex.quote(str(c)) for c in cmd))
    res = subprocess.run([str(c) for c in cmd], cwd=cwd, env=env)
    if res.returncode != 0:
        die(f"command failed with exit code {res.returncode}: {cmd[0]}", res.returncode)


def need_ffmpeg():
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            die(f"{tool} is not on PATH")


def image_size(path: Path) -> tuple[int, int]:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout.strip()
    w, h = out.split(",")[:2]
    return int(w), int(h)


def count_frames(video: Path) -> int:
    out = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
                          "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", str(video)],
                         capture_output=True, text=True, check=True).stdout.strip()
    return int(out.split(",")[0])


def require_cuda(python: str, what: str):
    """Stop unless the model's Python has a CUDA GPU. No output is ever faked."""
    code = "import torch,sys;sys.stdout.write('1' if torch.cuda.is_available() else '0')"
    res = subprocess.run([python, "-c", code], capture_output=True, text=True)
    if res.returncode != 0:
        die(f"{python} cannot import torch, so {what} cannot run here:\n{res.stderr[-600:]}")
    if res.stdout.strip() != "1":
        die(f"{what} needs an NVIDIA GPU with CUDA and this machine's PyTorch reports none. "
            "Nothing was generated.")


def frames_to_video(files: list[Path], dst: Path, pix_fmt: str = "yuv444p", crf: int = 4):
    """Pack the crops, in order, as a 25 fps H.264 file: one crop per model frame."""
    lst = dst.with_suffix(".txt")
    lst.write_text("ffconcat version 1.0\n" + "".join(f"file '{f.resolve()}'\n" for f in files))
    run(["ffmpeg", "-y", "-loglevel", "error", "-r", str(MODEL_FPS), "-f", "concat", "-safe", "0",
         "-i", lst, "-r", str(MODEL_FPS), "-c:v", "libx264", "-crf", str(crf), "-pix_fmt", pix_fmt, dst])
    got = count_frames(dst)
    if got != len(files):
        die(f"packed video has {got} frames, expected {len(files)}")


def fit_audio(src: str, dst: Path, offset: float, n_frames: int, fps: Fraction, mode: str = "resample",
              tail_frames: float = 0.5, rate: int = 16000):
    """Cut the shot's dialogue and scale it onto the model's 25 fps clock.

    Takes src from `offset` for n_frames/fps seconds (silence where the audio
    does not reach), scales time by 25/fps, and adds `tail_frames` model frames
    of silence so a model that sets its length from the audio rounds to at
    least n_frames. Result: mono 16-bit WAV of (n_frames + tail_frames) / 25 s.
    """
    shot = float(n_frames / fps)
    speed = float(MODEL_FPS / fps)
    work = 48000
    chain = [f"aresample={work}", "aformat=channel_layouts=mono"]
    pre = []
    if offset >= 0:
        pre = ["-ss", f"{offset:.6f}"]
    else:
        chain.append(f"adelay={int(round(-offset * 1000))}:all=1")
    chain += ["apad", f"atrim=0:{shot:.6f}", "asetpts=PTS-STARTPTS"]
    if abs(speed - 1.0) > 1e-9:
        if mode == "tempo":
            chain.append(f"atempo={speed:.9f}")
        else:
            chain += [f"asetrate={work * speed:.6f}", f"aresample={work}"]
    total = (n_frames + tail_frames) / MODEL_FPS
    chain += ["apad", f"atrim=0:{total:.6f}", f"aresample={rate}"]
    run(["ffmpeg", "-y", "-loglevel", "error", *pre, "-i", src, "-af", ",".join(chain),
         "-c:a", "pcm_s16le", "-ar", str(rate), "-ac", "1", dst])


def deliver(video: Path, files: list[Path], out_dir: str, tmp: Path):
    """Unpack the model's video and hand back exactly one PNG per input PNG.

    Frames beyond the shot (models pad or loop to fill their last chunk) are
    dropped. Too few frames is an error. The model's frame rate label is
    ignored: frame i of the output is frame i of the shot.
    """
    if not video.exists():
        die(f"the model did not write {video}")
    w, h = image_size(files[0])
    frames = tmp / "model_frames"
    shutil.rmtree(frames, ignore_errors=True)
    frames.mkdir(parents=True)
    vf = []
    if image_size(video) != (w, h):
        say(f"model output is {image_size(video)}, resizing to the crop size {(w, h)}")
        vf = ["-vf", f"scale={w}:{h}:flags=lanczos"]
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", video, "-an", *vf, "-fps_mode", "passthrough",
         "-frames:v", str(len(files)), "-start_number", "0", frames / "%08d.png"])
    got = sorted(frames.glob("*.png"))
    if len(got) < len(files):
        die(f"the model returned {len(got)} frames for {len(files)} sent. Nothing was delivered.")
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for src, ref in zip(got, files):
        shutil.move(str(src), out / ref.name)
    say(f"delivered {len(files)} frames")


def no_spaces(*paths):
    for p in paths:
        if " " in str(p):
            die(f"this model's scripts break on paths with spaces: {p}")


def make_tmp(prefix: str, out_dir: str) -> Path:
    """Working folder beside the output folder; removed on exit if nothing was put in it."""
    parent = Path(out_dir).resolve().parent
    parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix=prefix, dir=parent))

    def tidy():
        try:
            tmp.rmdir()
        except OSError:
            pass
    atexit.register(tidy)
    return tmp
