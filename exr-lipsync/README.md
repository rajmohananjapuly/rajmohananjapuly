# exr-lipsync

AI lip sync for feature-film plates. EXR sequence and dialogue audio in, EXR sequence out, with the grade-safe properties of the source intact.

Status: v0.1, the EXR round trip and compositing core. It runs end to end today with a stand-in engine. A real lip-sync model plugs in through one command (see Engines). No real model has been run through it yet.

## What it guarantees

- Only the plate's RGB inside the mouth matte changes. Every other pixel is written back bit-identical to the source.
- All other channels and layers (alpha, Z, IDs, AOVs), their pixel types, the data and display windows, compression and header metadata (timecode, frame rate, camera attributes) pass through as they came.
- Overbright values survive. The model only ever sees an 8-bit sRGB crop of the face; its *change* is carried back to the scene-linear plate, so the model's clipping does not clip the plate.
- `--aovs` adds a `lipsync.RGBA` layer: the raw model patch and the matte actually applied, so a compositor can redo or soften the blend in Nuke.

These are covered by the tests in `tests/`, on synthetic plates.

## How it works

1. Read each EXR with OpenImageIO. Convert plate RGB to linear Rec.709 (built-in matrices for ACEScg and ACES2065-1, OpenColorIO for anything else, including camera log).
2. Cut a stabilised square crop around the face. Expose it once per shot, sRGB-encode it and hand it to the model as 8-bit.
3. Run the lip-sync engine on the crops with the audio.
4. Per pixel, compare what the model returned with what it was given:
   - small change: multiply the plate by the model's ratio, which keeps the plate's own grain, sharpness and highlights;
   - large change (teeth, an opening mouth): take the model's pixels and add grain measured from the plate.
5. Blend through a feathered mouth matte and write only the touched pixels back into the original file structure.

## Install

```
python -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest
```

## Use

```
exrlipsync /shots/sh010/plate /shots/sh010/lipsync \
    --audio sh010_hindi.wav --fps 24 --audio-start-frame 1001 \
    --colourspace acescg --face-box 1650,420,520,680 \
    --engine-cmd "python run_model.py --video {in_video} --audio {audio} --out {out_video}" \
    --aovs --workdir /shots/sh010/lipsync_work
```

- `--face-box` is `x,y,w,h` in plate pixels, or a JSON file of keyframed boxes (`{"1001": [x, y, w, h], "1040": [...]}`); frames in between are interpolated.
- `--colourspace` takes `acescg`, `aces2065-1`, `lin_rec709`, or any name from the OCIO config (`--ocio`, default the built-in ACES studio config), e.g. `"ARRI LogC4"`.
- `--workdir` keeps the crops sent to and returned by the model, for review.

## Engines

| Engine | What it is |
| --- | --- |
| `--engine identity` | Returns the crops untouched. Output must equal the source bit for bit. |
| `--engine demo` | Not a model. Darkens a mouth-shaped ellipse by audio loudness, to check timing and the comp without a GPU. |
| `--engine-cmd "..."` | Any external model. Placeholders: `{in_video}` `{out_video}` (H.264 at the shot's exact frame rate) or `{in_dir}` `{out_dir}` (PNG frames), plus `{audio}` `{fps}` `{offset}`. |

The engine must return the same number of frames at the same size. Many open models resample to 25 fps internally; the wrapper script for such a model has to undo that.

## Not done yet

- Automatic face and landmark tracking (today the face box is supplied by hand) and a landmark-shaped matte.
- A wrapper for a real model, and super-resolution of the mouth patch for 4K close-ups.
- Proper degrain and regrain. The built-in grain is a simple match; for finals, use the `lipsync` layer with DasGrain in Nuke.
- Multiple faces per shot, a job queue, a Nuke gizmo and review movies.
