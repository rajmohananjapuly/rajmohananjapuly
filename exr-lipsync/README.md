# exr-lipsync

AI lip sync for feature-film plates. EXR sequence and dialogue audio in, EXR sequence out, with the grade-safe properties of the source intact.

Status: v0.2. The EXR round trip, compositing core, automatic face tracking and quality report run end to end with a stand-in engine. Wrapper scripts exist for three real models (TBDub, LatentSync 1.6, MuseTalk 1.5) but **no real model has been run through the tool yet**: it has only been developed on machines without an NVIDIA GPU. See `wrappers/README.md` for their status and licences.

## What it guarantees

- Only the plate's RGB inside the mouth matte changes. Every other pixel is written back bit-identical to the source.
- All other channels and layers (alpha, Z, IDs, AOVs), their pixel types, the data and display windows, compression and header metadata (timecode, frame rate, camera attributes) pass through as they came.
- Overbright values survive. The model only ever sees an 8-bit sRGB crop of the face; its *change* is carried back to the scene-linear plate, so the model's clipping does not clip the plate.
- `--aovs` adds a `lipsync.RGBA` layer: the raw model patch and the matte actually applied, so a compositor can redo or soften the blend in Nuke.

These are covered by the tests in `tests/`, on synthetic plates.

## How it works

1. Read each EXR with OpenImageIO. Convert plate RGB to linear Rec.709 (built-in matrices for ACEScg and ACES2065-1, OpenColorIO for anything else, including camera log).
2. Find the face in every frame (MediaPipe landmarks, Apache-2.0) and cut a smoothed, eye-levelled square crop around it. Expose it once per shot, sRGB-encode it and hand it to the model as 8-bit.
3. Run the lip-sync engine on the crops with the audio.
4. Per pixel, compare what the model returned with what it was given:
   - small change: multiply the plate by the model's ratio, which keeps the plate's own grain, sharpness and highlights;
   - large change (teeth, an opening mouth): take the model's pixels and add grain measured from the plate.
5. Blend through a feathered matte shaped by the jaw line and write only the touched pixels back into the original file structure.
6. Write a quality report and a before/after review movie.

## Install

```
python -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest
```

`ffmpeg` must be on the PATH. Automatic tracking needs `mediapipe` (included in `.[dev]`, or `pip install -e ".[track]"`) and, on Linux, the system library `libEGL` (`apt install libegl1`). Its two model files (4 MB, Apache-2.0) download on first use to `~/.cache/exrlipsync`; on a machine without internet, copy them there by hand or set `EXRLIPSYNC_MODELS`.

## Use

```
exrlipsync /shots/sh010/plate /shots/sh010/lipsync \
    --audio sh010_hindi.wav --fps 24 --audio-start-frame 1001 \
    --colourspace acescg \
    --engine-cmd "python run_model.py --video {in_video} --audio {audio} --out {out_video}" \
    --aovs --workdir /shots/sh010/lipsync_work
```

- `--face-box auto` is the default: the face is tracked from landmarks. With several faces it follows the largest; `--face-pick x,y` names a plate pixel near the one to follow. `--track-smooth` sets the smoothing in frames (default 5) and `--no-roll` stops the crop being turned to level the eyes.
- `--face-box x,y,w,h` (plate pixels) or a JSON file of keyframed boxes (`{"1001": [x, y, w, h], "1040": [...]}`) sets the face by hand; frames in between are interpolated and a fixed elliptical matte is used.
- `--fps 23.976` is treated as exactly 24000/1001 everywhere.
- `--colourspace` takes `acescg`, `aces2065-1`, `lin_rec709`, or any name from the OCIO config (`--ocio`, default the built-in ACES studio config), e.g. `"ARRI LogC4"`.
- `--workdir` keeps the crops sent to and returned by the model, for review.

## What comes out

Besides the EXR sequence, the output folder gets:

- `exrlipsync_report.json`: the job settings.
- `exrlipsync_quality.json`: frames processed; changed area per frame (pixels, percent of frame, bounding box); frames with no change and frames whose changed area is far from the shot's median; and `low_confidence_frames`, each with a reason: no face found (position interpolated from neighbours), a weak detection (score under 0.5), or a jump of more than 4% of the face width against the smoothed path.
- `exrlipsync_review.mp4`: whole frame before and after on top; face crop before, after, and the change (×6, with the matte edge in green) below. It plays at the shot's frame rate with the dialogue, and flagged frames are marked. It is display-referred sRGB for review only. `--no-review` skips it.

Tracking confidence is the MediaPipe face-detection score on a close crop of the tracked face. It says how face-like the region is, not how accurate the mouth landmarks are; profiles and occluded mouths can still score well.

## Engines

| Engine | What it is |
| --- | --- |
| `--engine identity` | Returns the crops untouched. Output must equal the source bit for bit. |
| `--engine demo` | Not a model. Darkens a mouth-shaped ellipse by audio loudness, to check timing and the comp without a GPU. |
| `--engine-cmd "..."` | Any external model. Placeholders: `{in_video}` `{out_video}` (H.264 at the shot's exact frame rate) or `{in_dir}` `{out_dir}` (PNG frames), plus `{audio}`, `{fps}` (as a fraction, e.g. `24000/1001`) and `{offset}`. |
| `wrappers/run_tbdub.py`, `run_latentsync.py`, `run_musetalk.py` | Wrapper scripts for real models, used through `--engine-cmd`. Not yet run against the models. See `wrappers/README.md`. |

The engine must return the same number of frames at the same size. The open models work on a 25 fps clock; the wrappers keep the picture frame-for-frame and fit the audio instead (`wrappers/README.md`).

## Not done yet

- Running a real model. The wrappers are untested against TBDub, LatentSync and MuseTalk, and the weight licences on Hugging Face have not been read.
- A dead-band so the H.264 compression noise in a model's output is not treated as a change.
- Tracking is forward-only and single-face per run: a face first found late in the shot is held, not tracked backwards, and profiles or occluded mouths are not detected as such.
- Super-resolution of the mouth patch for 4K close-ups.
- Proper degrain and regrain. The built-in grain is a simple match; for finals, use the `lipsync` layer with DasGrain in Nuke.
- Multiple faces per shot, occluder mattes, a job queue and a Nuke gizmo.
