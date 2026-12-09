#!/usr/bin/env python3
"""exrlipsync engine wrapper for TBDub (github.com/TaoLiveAIGC/TBDub).

    exrlipsync PLATE OUT --audio line.wav --fps 23.976 \
      --engine-cmd "python wrappers/run_tbdub.py --repo /opt/TBDub --python /opt/TBDub/.venv/bin/python \
                    --in-dir {in_dir} --out-dir {out_dir} --audio {audio} --fps {fps} --offset {offset}"

Uses TBDub's --cropped-input, so TBDub does no face detection, crop or
paste-back of its own. Written from TBDub's source at commit 19e18e4 (V1.1);
NOT yet run against the real model. Needs an NVIDIA GPU (15 GiB with
--cpu-offload, 28 GiB without, by the authors' figures).
"""
import os
import shutil
from pathlib import Path

import _common as c


def main():
    ap = c.base_parser(__doc__.split("\n")[0])
    ap.add_argument("--mode", choices=["student", "teacher"], default="student",
                    help="student: 2 steps, fast (default). teacher: 30 steps, about 8x slower")
    ap.add_argument("--checkpoint-dir", help="default: <repo>/checkpoints")
    ap.add_argument("--device", default="cuda:0")
    ap.add_argument("--cpu-offload", action="store_true", help="fit in about 15-19 GiB of VRAM")
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()

    c.need_ffmpeg()
    repo = Path(a.repo).resolve()
    if not (repo / "inference.py").exists():
        c.die(f"{repo} is not a TBDub checkout (no inference.py)")
    ckpt = Path(a.checkpoint_dir).resolve() if a.checkpoint_dir else repo / "checkpoints"
    files = c.frame_files(a.in_dir)
    fps = c.parse_fps(a.fps)
    tmp = c.make_tmp("tbdub_", a.out_dir)

    video, audio = tmp / "in25.mp4", tmp / f"audio_{os.getpid()}.wav"
    cmd = [a.python, "inference.py", "--video", video, "--audio", audio, "--cropped-input",
           "--output-dir", tmp / "out", "--sample-name", "shot", "--checkpoint-dir", ckpt,
           "--device", a.device, "--seed", a.seed, "--inference-mode", a.mode]
    if a.mode == "student":
        cmd += ["--num-student-steps", 2, "--sigma-shift", 1.0, "--motion-from-latents"]
    else:
        cmd += ["--num-inference-steps", 30, "--ref-cfg-scale", 2.0, "--audio-cfg-scale", 6.0]
    if a.cpu_offload:
        cmd.append("--cpu-offload")
    if a.dry_run:
        c.say("dry run: " + " ".join(str(x) for x in cmd))
        return

    want = ckpt / f"tbdub_{a.mode}.safetensors"
    if not want.exists():
        c.die(f"weights not found: {want}. Read wrappers/README.md (licences) before downloading.")
    c.require_cuda(a.python, "TBDub")

    c.frames_to_video(files, video)
    # TBDub sets its length to floor(audio seconds * 25): half a frame of tail makes that N.
    c.fit_audio(a.audio, audio, float(a.offset), len(files), fps, a.audio_fit, tail_frames=0.5)
    env = dict(os.environ, TBDUB_CACHE_DIR=str(tmp / "cache"))
    c.run(cmd, cwd=repo, env=env)
    c.deliver(tmp / "out" / "shot_tbdub.mp4", files, a.out_dir, tmp)
    if not a.keep:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
