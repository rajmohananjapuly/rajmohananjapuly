#!/usr/bin/env python3
"""exrlipsync engine wrapper for MuseTalk 1.5 (github.com/TMElyralab/MuseTalk). Preview quality.

    exrlipsync PLATE OUT --audio line.wav --fps 24 \
      --engine-cmd "python wrappers/run_musetalk.py --repo /opt/MuseTalk --python /opt/MuseTalk/.venv/bin/python \
                    --in-dir {in_dir} --out-dir {out_dir} --audio {audio} --fps {fps} --offset {offset}"

Runs MuseTalk's stock scripts/inference.py, including its own face detection
(DWPose, S3FD) and face-parsing blend. MuseTalk works at 256 px and returns a
twice-compressed H.264 file, so use it for previews, not finals.

Written from MuseTalk's source at commit c7513c2; NOT yet run against the real
model. It can run on CPU (slowly); pass --allow-cpu to permit that.
"""
import shutil
from pathlib import Path

import _common as c


def main():
    ap = c.base_parser(__doc__.split("\n")[0])
    ap.add_argument("--unet-model", default="./models/musetalkV15/unet.pth")
    ap.add_argument("--unet-config", default="./models/musetalkV15/musetalk.json")
    ap.add_argument("--batch-size", type=int, default=8)
    ap.add_argument("--float16", action="store_true")
    ap.add_argument("--parsing-mode", default="jaw")
    ap.add_argument("--allow-cpu", action="store_true", help="run without a CUDA GPU (slow)")
    a = ap.parse_args()

    c.need_ffmpeg()
    repo = Path(a.repo).resolve()
    if not (repo / "scripts" / "inference.py").exists():
        c.die(f"{repo} is not a MuseTalk checkout (no scripts/inference.py)")
    files = c.frame_files(a.in_dir)
    fps = c.parse_fps(a.fps)
    tmp = c.make_tmp("musetalk_", a.out_dir)
    c.no_spaces(tmp, repo)

    # MuseTalk cuts names at the first dot and builds shell commands without quoting.
    video, audio, cfg, res = tmp / "shotin.mp4", tmp / "shotaudio.wav", tmp / "task.yaml", tmp / "results"
    cmd = [a.python, "-m", "scripts.inference", "--inference_config", cfg, "--result_dir", res,
           "--unet_model_path", a.unet_model, "--unet_config", a.unet_config, "--version", "v15",
           "--batch_size", a.batch_size, "--parsing_mode", a.parsing_mode,
           "--output_vid_name", "shotout.mp4"]
    if a.float16:
        cmd.append("--use_float16")
    if shutil.which("ffmpeg"):
        cmd += ["--ffmpeg_path", Path(shutil.which("ffmpeg")).parent]
    if a.dry_run:
        c.say("dry run: " + " ".join(str(x) for x in cmd))
        return

    for need in (repo / a.unet_model, repo / a.unet_config):
        if not need.exists():
            c.die(f"weights not found: {need}. Read wrappers/README.md (licences) before downloading.")
    if not a.allow_cpu:
        c.require_cuda(a.python, "MuseTalk (pass --allow-cpu to run it on the CPU)")

    c.frames_to_video(files, video, pix_fmt="yuv420p", crf=2)
    # MuseTalk reads the video's own rate (25 here) and makes floor(audio seconds * 25) frames.
    c.fit_audio(a.audio, audio, float(a.offset), len(files), fps, a.audio_fit, tail_frames=0.5)
    cfg.write_text(f'task_0:\n  video_path: "{video}"\n  audio_path: "{audio}"\n')
    c.run(cmd, cwd=repo)
    # MuseTalk swallows its own errors and exits 0, so the output file is the only proof it ran.
    out = res / "v15" / "shotout.mp4"
    if not out.exists():
        found = sorted((res / "v15").glob("*.mp4")) if (res / "v15").exists() else []
        if len(found) != 1:
            c.die("MuseTalk wrote no output video; see its log above. Nothing was delivered.")
        out = found[0]
    n = c.count_frames(out)
    if n < len(files):
        c.die(f"MuseTalk returned {n} frames for {len(files)}: it drops frames where it finds no face. "
              "Nothing was delivered.")
    c.deliver(out, files, a.out_dir, tmp)
    if not a.keep:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
