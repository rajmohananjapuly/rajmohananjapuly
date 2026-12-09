#!/usr/bin/env python3
"""exrlipsync engine wrapper for LatentSync 1.6 (github.com/bytedance/LatentSync).

    exrlipsync PLATE OUT --audio line.wav --fps 24 \
      --engine-cmd "python wrappers/run_latentsync.py --repo /opt/LatentSync --python /opt/LatentSync/.venv/bin/python \
                    --in-dir {in_dir} --out-dir {out_dir} --audio {audio} --fps {fps} --offset {offset}"

LatentSync's own face detector loads InsightFace models, which are licensed
for non-commercial research only. This wrapper never loads them: it starts
LatentSync through latentsync_driver.py, which swaps in a MediaPipe-based
detector (Apache-2.0) without editing the checkout.

Written from LatentSync's source at commit a229c39; NOT yet run against the
real model. The MediaPipe-to-InsightFace landmark mapping in the driver is
uncalibrated and must be checked on the first real run. Needs an NVIDIA GPU
with about 18 GB of VRAM.
"""
import shutil
from pathlib import Path

import _common as c


def main():
    ap = c.base_parser(__doc__.split("\n")[0])
    ap.add_argument("--unet-config", default="configs/unet/stage2_512.yaml")
    ap.add_argument("--checkpoint", default="checkpoints/latentsync_unet.pt")
    ap.add_argument("--steps", type=int, default=20)
    ap.add_argument("--guidance", type=float, default=1.5)
    ap.add_argument("--seed", type=int, default=1247)
    ap.add_argument("--deepcache", action="store_true", help="faster, slightly lower quality")
    ap.add_argument("--face-landmarker", help="MediaPipe face_landmarker.task "
                                              "(default: ~/.cache/exrlipsync/face_landmarker.task)")
    a = ap.parse_args()

    c.need_ffmpeg()
    repo = Path(a.repo).resolve()
    if not (repo / "scripts" / "inference.py").exists():
        c.die(f"{repo} is not a LatentSync checkout (no scripts/inference.py)")
    files = c.frame_files(a.in_dir)
    fps = c.parse_fps(a.fps)
    tmp = c.make_tmp("latentsync_", a.out_dir)
    c.no_spaces(tmp, repo)
    task = Path(a.face_landmarker) if a.face_landmarker else \
        Path.home() / ".cache" / "exrlipsync" / "face_landmarker.task"

    video, audio, out = tmp / "in25.mp4", tmp / "audio.wav", tmp / "out.mp4"
    cmd = [a.python, Path(__file__).resolve().parent / "latentsync_driver.py",
           "--face-landmarker", task, "--",
           "--unet_config_path", a.unet_config, "--inference_ckpt_path", a.checkpoint,
           "--inference_steps", a.steps, "--guidance_scale", a.guidance, "--seed", a.seed,
           "--video_path", video, "--audio_path", audio, "--video_out_path", out,
           "--temp_dir", tmp / "temp"]
    if a.deepcache:
        cmd.append("--enable_deepcache")
    if a.dry_run:
        c.say("dry run: " + " ".join(str(x) for x in cmd))
        return

    for need in (repo / a.checkpoint, repo / "checkpoints" / "whisper" / "tiny.pt"):
        if not need.exists():
            c.die(f"weights not found: {need}. Read wrappers/README.md (licences) before downloading.")
    if not task.exists():
        c.die(f"MediaPipe model not found: {task}. Run exrlipsync once with --face-box auto, or pass "
              "--face-landmarker.")
    c.require_cuda(a.python, "LatentSync")

    # The video is already 25 fps, so LatentSync's own 'ffmpeg -r 25' neither drops nor repeats frames.
    c.frames_to_video(files, video, pix_fmt="yuv420p", crf=2)
    # LatentSync makes about two frames more than the audio covers and fills them by playing the
    # clip backwards; with the audio cut to the shot, those extras fall after frame N and are dropped.
    c.fit_audio(a.audio, audio, float(a.offset), len(files), fps, a.audio_fit, tail_frames=0.0)
    c.run(cmd, cwd=repo)   # LatentSync uses relative paths and deletes ./temp in its working directory
    c.deliver(out, files, a.out_dir, tmp)
    if not a.keep:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
