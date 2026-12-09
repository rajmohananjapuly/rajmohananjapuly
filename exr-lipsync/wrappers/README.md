# Model wrappers

One script per lip-sync model. `exrlipsync` calls it through `--engine-cmd`; the script runs the model in the model's own Python environment and hands back one PNG for every PNG it was given.

**Status: none of these has been run against its real model.** They were written by reading each model's source at the commit named below, on a machine with no GPU. What has been tested is the plumbing (frame count, frame order, audio timing, refusal without weights or GPU), against a stand-in script in `tests/test_wrappers.py`. Expect to fix things on the first real run.

## Use

```
exrlipsync /shots/sh010/plate /shots/sh010/lipsync --audio sh010_hindi.wav --fps 23.976 \
  --audio-start-frame 1001 --colourspace acescg --workdir /shots/sh010/work \
  --engine-cmd "python wrappers/run_tbdub.py --repo /opt/TBDub --python /opt/TBDub/.venv/bin/python \
                --in-dir {in_dir} --out-dir {out_dir} --audio {audio} --fps {fps} --offset {offset}"
```

Swap in `run_latentsync.py` or `run_musetalk.py` with that model's `--repo` and `--python`. Each script has `--help`, and `--dry-run` prints the model command without running it. The scripts need only the standard library and `ffmpeg`.

A wrapper stops with an error, and writes no frames, if the checkout or weights are missing, if PyTorch reports no CUDA GPU, if the model fails, or if the model returns fewer frames than it was sent.

## Frame rate

The models pair each video frame with 1/25 s of audio. Film is 24 or 24000/1001 fps. The picture is never retimed. The N crops are given to the model labelled as 25 fps, and the shot's dialogue is time-scaled by 25/fps (4.17% for 24, 4.27% for 23.976) so frame *i* still meets the audio of plate time *i*/fps. The scaled audio is used only to drive the model.

- `--audio-fit resample` (default) is sample-exact and raises pitch by the same 4%, about 0.7 of a semitone.
- `--audio-fit tempo` keeps pitch, but ffmpeg's `atempo` moved a test click about 18 ms early.

Whether a 4% pitch or tempo change affects any model's lip shapes has not been tested. Compare both settings on the first real shots.

| Model | What its own code does with frame rate (read from source) | What the wrapper does |
| --- | --- | --- |
| TBDub | No fps option. Treats input frames as 25 fps, makes `floor(audio seconds × 25)` frames, loops the video if the audio is longer. Writes 25 fps H.264. | Audio fitted to N + ½ frames, so it makes N. |
| LatentSync 1.6 | Re-times any input with `ffmpeg -r 25`, which repeats frames of a 24 fps clip. Makes about two frames more than the audio covers, filled by playing the clip backwards. | Input is already 25 fps, so nothing is repeated. Extra frames fall after frame N and are dropped. |
| MuseTalk 1.5 | Reads the file's rate but truncates it to a whole number, so 23.976 becomes 23 and drifts 4%. Makes `floor(audio seconds × rate)` frames. | Input is 25 fps. Audio fitted to N + ½ frames. |

## Licences

Three layers need sign-off: the code, the weights, and the data the weights were trained on. **The weight cards on Hugging Face could not be read** (huggingface.co was unreachable from the build machine on 9 December 2026), so the weights column is not verified. No weights were downloaded. Open each card in a browser and read its licence before downloading anything.

| Model | Code licence (read from the repository) | Weights licence | Card to read |
| --- | --- | --- | --- |
| TBDub, commit 19e18e4 | Apache-2.0. README: "The code and released model weights are available under the Apache License 2.0". | **Not verified.** Second-hand search summary says the card shows Apache-2.0. | huggingface.co/TaoLiveAIGC/TBDub |
| LatentSync 1.6, commit a229c39 | Apache-2.0. | **Not verified, possible conflict.** Second-hand summaries say the cards are tagged `openrail++`, which is not Apache-2.0 and carries use restrictions. | huggingface.co/ByteDance/LatentSync-1.6 |
| MuseTalk 1.5, commit c7513c2 | MIT. README: "The trained model are available for any purpose, even commercially." | **Not verified, possible conflict.** A second-hand summary says the card is tagged `creativeml-openrail-m`. | huggingface.co/TMElyralab/MuseTalk |

Other weights each model pulls in:

| Model | Component | Licence, and how it is known |
| --- | --- | --- |
| TBDub | Wan 2.2 VAE, from the `KlingTeam/X-Dub` card | Card not read. The X-Dub code repository is Apache-2.0. |
| TBDub | HuBERT large (`facebook/hubert-large-ll60k`) | Card not read. |
| TBDub | MediaPipe face landmarker | Apache-2.0. Not used with `--cropped-input`, which this wrapper sets. |
| LatentSync | InsightFace detector (default) | Non-commercial research only. **Not used:** `latentsync_driver.py` replaces it with MediaPipe and refuses to continue if InsightFace gets imported. |
| LatentSync | Whisper tiny; `stabilityai/sd-vae-ft-mse` (fetched from Hugging Face at run time) | Believed MIT; cards not read. |
| MuseTalk | DWPose | Apache-2.0 per MuseTalk's NOTICE and the DWPose repository. |
| MuseTalk | S3FD face detector weights (downloaded from adrianbulat.com at import) | **Not stated anywhere read.** Code is BSD-3-Clause. |
| MuseTalk | Face-parsing BiSeNet weights, ResNet-18 | Code MIT; weight and training-data terms not checked. |
| MuseTalk | Whisper tiny, `sd-vae-ft-mse` | MIT per MuseTalk's NOTICE; cards not read. |

Training data is unresolved for all three. MuseTalk's NOTICE says: "Model weight available trained on the HDTF and private dataset. Please, communicate with the HDTF owner about commercialization issues." LatentSync's SyncNet was trained on VoxCeleb2 and HDTF. TBDub does not say what it was trained on.

## Hardware

| Model | Needs (authors' figures) | Without an NVIDIA GPU |
| --- | --- | --- |
| TBDub | 28 GiB VRAM, or 15 to 19 GiB with `--cpu-offload` | Does not run. Its code calls CUDA-only memory functions and uses 64-bit floats and complex numbers that Apple's MPS backend lacks. |
| LatentSync 1.6 | 18 GB VRAM | Does not run. `"cuda"` is hard-coded in its inference script, and the `decord` dependency has no Apple Silicon build. |
| MuseTalk 1.5 | 4 GB VRAM | Its code falls back to CPU. `--allow-cpu` permits this; untested, and its old pinned dependencies (mmcv 2.0.1, TensorFlow 2.12, PyTorch 2.0.1) may not install on Apple Silicon. |

## Known gaps to close on the first real run

- **LatentSync alignment.** LatentSync aligns the face from two eyebrow centres and a nose centre taken from InsightFace's 106 landmarks. The driver supplies MediaPipe points that approximate them. The mapping is uncalibrated; a consistent offset moves LatentSync's mouth mask. Check the aligned face on the first run and adjust `NOSE` and the eyebrow lists in `latentsync_driver.py`.
- **Codec noise.** All three models return lossy H.264, so every returned pixel differs slightly from what was sent. `exrlipsync` treats any difference inside the matte as a change. A small dead-band in `recomposite.py` is probably needed so compression noise is not carried onto the plate; it can only be tuned on real model output.
- **MuseTalk face box.** MuseTalk finds its own face box inside the crop and drops frames where it finds none, which the wrapper reports as an error.
- **Long shots.** TBDub decodes the whole shot in one pass; memory grows with length.
