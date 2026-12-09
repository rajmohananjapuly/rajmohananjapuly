from __future__ import annotations

import argparse

from .engines import make_engine
from .pipeline import ShotJob, run_shot
from .recomposite import CompSettings
from .tracking import load_boxes


def main(argv=None):
    ap = argparse.ArgumentParser(
        prog="exrlipsync",
        description="AI lip sync for scene-linear EXR plates. Only the mouth region changes; "
                    "everything else in the file is returned untouched.")
    ap.add_argument("source", help="EXR sequence: a directory, shot.%%04d.exr, shot.####.exr or one frame")
    ap.add_argument("output", help="output directory (same file names as the source)")
    ap.add_argument("--audio", help="dialogue audio (WAV)")
    ap.add_argument("--face-box", default="auto",
                    help="'auto' (default) tracks the face from landmarks; or a face box 'x,y,w,h' "
                         "in plate pixels, or a JSON file of keyframed boxes")
    ap.add_argument("--face-pick", help="with auto tracking and several faces: 'x,y' plate pixel "
                                        "near the face to follow (default: the largest face)")
    ap.add_argument("--track-smooth", type=int, default=5, help="frames of smoothing on the auto track")
    ap.add_argument("--no-roll", action="store_true", help="auto tracking: do not level the eyes in the crop")
    ap.add_argument("--no-review", action="store_true", help="skip the before/after review movie")
    ap.add_argument("--fps", type=float, default=24.0)
    ap.add_argument("--audio-start-frame", type=int,
                    help="frame number that lines up with the start of the audio (default: first frame)")
    ap.add_argument("--first", type=int)
    ap.add_argument("--last", type=int)
    ap.add_argument("--layer", default="", help="EXR layer holding the plate RGB (default: R,G,B)")
    ap.add_argument("--colourspace", default="acescg",
                    help="plate colourspace: acescg, aces2065-1, lin_rec709, or any OCIO name")
    ap.add_argument("--ocio", help="OCIO config file (default: built-in ACES studio config)")
    ap.add_argument("--exposure", default="auto", help="stops applied for the model only, or 'auto'")
    ap.add_argument("--crop-size", type=int, default=512)
    ap.add_argument("--crop-pad", type=float, default=1.5)
    ap.add_argument("--engine", default="identity", help="identity | demo")
    ap.add_argument("--engine-cmd", help="external model command; see README for placeholders")
    ap.add_argument("--aovs", action="store_true",
                    help="add a lipsync.RGBA layer: the model patch and the matte actually applied")
    ap.add_argument("--regrain", type=float, default=1.0)
    ap.add_argument("--workdir", help="keep model input/output crops here for review")
    a = ap.parse_args(argv)

    exposure = a.exposure if a.exposure == "auto" else float(a.exposure)
    job = ShotJob(source=a.source, output=a.output, boxes=load_boxes(a.face_box), audio=a.audio,
                  fps=a.fps, audio_start_frame=a.audio_start_frame, first=a.first, last=a.last,
                  layer=a.layer, colourspace=a.colourspace, ocio_config=a.ocio, exposure=exposure,
                  crop_size=a.crop_size, crop_pad=a.crop_pad, aovs=a.aovs, workdir=a.workdir,
                  face_pick=tuple(float(v) for v in a.face_pick.split(",")) if a.face_pick else None,
                  track_smooth=a.track_smooth, align_roll=not a.no_roll, review=not a.no_review,
                  comp=CompSettings(regrain=a.regrain))
    run_shot(job, make_engine(a.engine, a.engine_cmd))


if __name__ == "__main__":
    main()
