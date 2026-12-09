from __future__ import annotations

import shlex
import shutil
import subprocess
import wave
from pathlib import Path

import cv2
import numpy as np


class Engine:
    name = "base"

    def run(self, in_dir: Path, out_dir: Path, audio: Path | None, fps: float,
            audio_offset: float = 0.0) -> None:
        """Write one PNG to out_dir for every PNG in in_dir, same name and size.

        audio_offset is the time in seconds, within the audio file, of the
        first frame in in_dir.
        """
        raise NotImplementedError


class IdentityEngine(Engine):
    """Returns the input untouched. Proves the EXR round trip is lossless."""

    name = "identity"

    def run(self, in_dir, out_dir, audio, fps, audio_offset=0.0):
        for f in sorted(in_dir.glob("*.png")):
            shutil.copyfile(f, out_dir / f.name)


class DemoEngine(Engine):
    """Not a lip-sync model. Darkens a 'mouth' ellipse by the audio loudness so
    the whole pipeline can be exercised and timing checked without a GPU."""

    name = "demo"

    def _envelope(self, audio, fps, n, offset):
        if audio is None:
            return 0.5 + 0.5 * np.sin(np.arange(n) * 0.8)
        with wave.open(str(audio), "rb") as w:
            sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
            raw = w.readframes(w.getnframes())
        if sw != 2:
            raise ValueError("demo engine reads 16-bit PCM WAV only")
        x = np.frombuffer(raw, np.int16).astype(np.float32).reshape(-1, ch).mean(1) / 32768.0
        env = np.zeros(n, np.float32)
        for i in range(n):
            s0 = int((offset + i / fps) * sr)
            seg = x[max(s0, 0):max(s0 + int(sr / fps), 0)]
            env[i] = np.sqrt((seg ** 2).mean()) if seg.size else 0.0
        return env / max(env.max(), 1e-6)

    def run(self, in_dir, out_dir, audio, fps, audio_offset=0.0):
        files = sorted(in_dir.glob("*.png"))
        env = self._envelope(audio, fps, len(files), audio_offset)
        for f, e in zip(files, env):
            img = cv2.imread(str(f), cv2.IMREAD_COLOR)
            s = img.shape[0]
            m = np.zeros((s, s), np.float32)
            cv2.ellipse(m, (s // 2, int(s * 0.67)), (int(s * 0.11), max(int(s * 0.09 * e), 1)),
                        0, 0, 360, 1.0, -1)
            m = cv2.GaussianBlur(m, (0, 0), s * 0.006)[..., None]
            out = img.astype(np.float32) * (1 - 0.85 * m * (e > 0.02))
            cv2.imwrite(str(out_dir / f.name), np.round(out).astype(np.uint8))


class CommandEngine(Engine):
    """Runs any external lip-sync model through a command template.

    Placeholders: {in_dir} {out_dir} {audio} {fps} {offset} {in_video} {out_video}.
    If the template uses {in_video}/{out_video}, the crops are packed into a
    visually lossless H.264 file at the shot's exact frame rate (needs ffmpeg)
    and the model's video is unpacked back to PNGs.
    """

    name = "command"

    def __init__(self, template: str):
        self.template = template

    def run(self, in_dir, out_dir, audio, fps, audio_offset=0.0):
        files = sorted(in_dir.glob("*.png"))
        work = out_dir.parent
        from ..quality import fps_arg
        rate = fps_arg(fps)  # exact: 23.976 is sent as 24000/1001
        vals = dict(in_dir=in_dir, out_dir=out_dir, audio=audio or "", fps=rate,
                    offset=f"{audio_offset:.6f}", in_video=work / "model_in.mp4",
                    out_video=work / "model_out.mp4")
        use_video = "{in_video}" in self.template
        if use_video:
            lst = work / "frames.txt"
            lst.write_text("ffconcat version 1.0\n" + "".join(f"file '{f}'\n" for f in files))
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-r", rate, "-f", "concat",
                            "-safe", "0", "-i", str(lst), "-r", rate, "-c:v", "libx264", "-crf", "4",
                            "-pix_fmt", "yuv444p", str(vals["in_video"])], check=True)
        cmd = self.template.format(**{k: shlex.quote(str(v)) for k, v in vals.items()})
        subprocess.run(cmd, shell=True, check=True)
        if "{out_video}" in self.template:
            tmp = work / "model_out_frames"
            tmp.mkdir(exist_ok=True)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(vals["out_video"]),
                            "-fps_mode", "passthrough", str(tmp / "%08d.png")], check=True)
            got = sorted(tmp.glob("*.png"))
            if len(got) != len(files):
                raise RuntimeError(
                    f"Model returned {len(got)} frames for {len(files)} sent. It probably "
                    "resampled the frame rate; the model wrapper must keep the shot's fps.")
            for src, ref in zip(got, files):
                shutil.move(str(src), out_dir / ref.name)
        missing = [f.name for f in files if not (out_dir / f.name).exists()]
        if missing:
            raise RuntimeError(f"Engine did not return {len(missing)} frames, e.g. {missing[:3]}")


def make_engine(name: str, command: str | None = None) -> Engine:
    if command:
        return CommandEngine(command)
    if name == "identity":
        return IdentityEngine()
    if name == "demo":
        return DemoEngine()
    raise ValueError(f"Unknown engine '{name}'. Use identity, demo, or --engine-cmd.")
