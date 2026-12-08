# Build requirements for an in-house AI lip-sync ("visual dubbing") tool at a small Mumbai post studio (state as of 8 Dec 2026)

Reading notes for the report writer:

- **Source quality.** Items marked **[fetched]** were read from the primary page in this session. Items marked **[search summary]** come from a search-engine summary of the linked page and were not opened; treat them as leads to re-verify, especially prices.
- **Blocked hosts.** arxiv.org, yourstory.com, sagaftra.org and compute.indiaai.gov.in could not be reached from this session (network allow-list). No model paper, SAG-AFTRA document or IndiaAI rate card was read directly. Paper-level facts (training GPU counts, dataset hours) are therefore mostly gaps.
- **Prices.** All prices are asking or list prices on the stated date. No December 2026 snapshot was found for any hardware or cloud price; the latest data points are July to November 2026.
- **Currency.** Where I convert, I use about ₹96 per US$, the rate implied by E2E Networks' own H100 listing (₹362 = $3.77). That is an inference, not a quoted FX rate.

## 1. GPU/VRAM needs and throughput for inference and fine-tuning of current open lip-sync models; what the authors trained on

### Takeaway
Inference for the mouth-region models (MuseTalk 1.5, LatentSync 1.5/1.6, Wav2Lip) fits on one 24-32 GB card, but fine-tuning LatentSync at 512 px needs about 55 GB and MuseTalk's recommended configs need 74-85 GB per GPU. That puts training on 48-96 GB cards, not an RTX 5090. Wan-based InfiniteTalk is far heavier and slower, and its published speed figures are third-party only.

### Cited Findings

**LatentSync (ByteDance)**
- Minimum inference VRAM is 8 GB for LatentSync 1.5 and 18 GB for 1.6. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md)
- U-Net training VRAM by config: `stage1.yaml` 23 GB; `stage2.yaml` 30 GB; `stage2_efficient.yaml` 20 GB (aimed at RTX 3090-class cards, with a possible small loss of visual quality and temporal consistency); `stage1_512.yaml` 30 GB; `stage2_512.yaml` 55 GB. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md)
- LatentSync 1.6 was trained on 512x512 videos; the data pipeline's default face crop is 256x256. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md)
- The README's data pipeline: drop broken files; resample to 25 fps video and 16 kHz audio; scene-detect with PySceneDetect; cut into 5-10 s segments; affine-align faces with InsightFace landmarks; discard clips with sync confidence below 3 and zero the AV offset; discard clips with hyperIQA below 40. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md)
- The released SyncNet is stated to reach 94% accuracy on VoxCeleb2 and HDTF. The README does not state training hardware, GPU count, days or dataset hours. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md)
- A secondary site says 1.6 runs below 18 GB but at speeds described as production-prohibitive. **[search summary]** — [Creeta news](https://news.creeta.com/en/open-source-lip-sync-models-2026/)

**MuseTalk 1.5 (Tencent Music / Lyra Lab)**
- The face region is 256x256. The README says this has not reached the "theoretical resolution bound" and suggests a super-resolution pass such as GFPGAN. **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- Inference speed is "30fps+ on an NVIDIA Tesla V100". The lowest tested hardware is an RTX 3050 Ti laptop GPU with 4 GB, where an 8-second video takes about 5 minutes in fp16. **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- Training memory was tested on a machine with 8 NVIDIA H20 GPUs. Per-GPU memory:
  - Stage 1: about 32 GB at batch 8, about 45 GB at batch 16, about 74 GB at batch 32 (recommended).
  - Stage 2: about 54 GB at batch 1 with 8x gradient accumulation, about 80 GB at batch 2 with 2x, about 85 GB at batch 2 with 8x (recommended).
  **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- Training data is HDTF plus a private dataset; hours are not stated. Training code was released in April 2025 with a two-stage scheme. **[fetched / search summary]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- Stated limitations: some identity detail is not preserved ("mustache, lip shape and color"), and jitter exists because generation is single-frame. **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- A third-party Hugging Face mirror claims about 51 fps on an RTX 5090, and much higher with optimisations. This is unofficial and its conditions are not stated. **[search summary]** — [HF mirror](https://huggingface.co/marcosremar2/MuseTalk1.5)

**InfiniteTalk / MultiTalk (MeiGen-AI, on Wan 2.1 I2V-14B)**
- The base model is Wan2.1-I2V-14B-480P with a chinese-wav2vec2-base audio encoder. The README publishes no VRAM or speed figures. **[fetched]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md)
- Default sampling is 40 steps; the FusionX LoRA needs 8 steps and lightx2v needs 4. TeaCache is supported. **[fetched]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md)
- Low-VRAM options are `--num_persistent_param_in_dit 0` and an fp8-quantised model (single GPU only). Multi-GPU runs use torchrun with FSDP; the example uses 8 GPUs. **[fetched]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md)
- Audio CFG of 3-5 is recommended, and raising it improves sync. **[fetched]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md)
- Video-to-video dubbing caveat: the model "mimics the original camera movement, but not identically". SDEdit improves camera accuracy but adds colour shift and suits only short clips. Colour shift grows beyond about 1 minute, and FusionX reduces identity preservation. **[fetched]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md)
- A hosting vendor's marketing page claims self-hosting needs "28GB+ VRAM" and about 16 minutes to generate 40 seconds of video. It also says its own 720p output is 480p generation plus a 4x FlashVSR upscale. Unverified. **[search summary]** — [Atlas Cloud](https://www.atlascloud.ai/infinitetalk)
- Base Wan 2.1 14B text-to-video benchmark (not InfiniteTalk): on an H100, a 2-second clip at 30 steps took 85 s at 480p and 284 s at 720p. 24 GB cards (A5000, RTX 4090) could not generate 720p. **[search summary]** — [InstaSD benchmark](https://instasd.com/post/wan2-1-performance-testing-across-gpus)

**Wav2Lip-class GANs**
- The newer models generate a 192x288 face. The README notes that 720p input may give better results than 1080p. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)
- Training takes under one day without the visual-quality discriminator and about two days with it. Hardware is not specified in the README. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)
- For other datasets you must first train your own expert sync discriminator; web-sourced data usually needs sync correction; changing fps requires significant code changes. "Training on a few minutes of one speaker" is described as an unsolved problem. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)

### Inferences
- **Hardware split (inference from the figures above).** A 32 GB RTX 5090 covers inference for MuseTalk, LatentSync 1.5/1.6 and (with quantisation or block swapping) Wan-based models, and covers LatentSync 256 px fine-tuning. LatentSync 512 px stage 2 (55 GB) and MuseTalk's recommended configs (74-85 GB) need a 96 GB card (RTX PRO 6000 Blackwell) or cloud H100/H200/B200.
- **Rough cost per minute of footage for InfiniteTalk (estimate; rests on an unverified vendor claim).** 16 minutes per 40 seconds is about 24 GPU-minutes per minute of footage at 480p. At RTX 5090 cloud rates of $0.70-0.99 per hour (section 2) that is about $0.28-0.40 per minute of footage, before retries, upscaling and QC re-renders. Film work typically needs several takes per shot, so a 3-5x multiplier is plausible (my assumption).
- **Rough cost per minute for MuseTalk.** At 30+ fps, one minute of 25 fps footage is under a minute of GPU time excluding preprocessing, so compute cost per finished minute is negligible next to artist time. No sourced seconds-per-frame figure exists for the full pipeline including face detection and parsing.
- **Resolution gap.** None of the open models generates a mouth region natively above 512 px. A 4K close-up, where the face can span more than 1,500 px, needs a super-resolution or restoration stage plus compositing. That stage is the main quality risk and is not solved by the open checkpoints.

### Gaps
- Training hardware, GPU-days and dataset hours for LatentSync, MuseTalk, InfiniteTalk and MultiTalk as reported in their papers: not obtained because arxiv.org was unreachable. The papers to check are arXiv 2412.09262 (LatentSync), 2410.10122 (MuseTalk) and 2508.14033 (InfiniteTalk).
- No reliable seconds-per-frame benchmark for LatentSync 1.6 or InfiniteTalk on RTX 5090, RTX PRO 6000, H100 or B200.
- Nothing found on InfiniteTalk or MultiTalk on Wan 2.2 14B specifically.
- No sourced numbers on fine-tuning Wan-based talking models (LoRA VRAM, time).

## 2. GPU options and prices in late 2026 (India and global, workstation and cloud); data security for unreleased footage

### Takeaway
A 96 GB RTX PRO 6000 Blackwell card is listed in India at roughly ₹10.5-25 lakh and rents at ₹180 per hour from E2E. RTX 5090 Indian street prices have swung between about ₹2.6 lakh and ₹7.5 lakh over the past year. Cloud H100s run about $2-6 per hour globally and ₹362 per hour on demand at E2E. TPN/MPA best practices v5.3 added explicit AI/ML governance controls, which pushes unreleased-footage work toward on-prem or tightly controlled Indian cloud.

### Cited Findings

**Workstation GPUs, India (all [search summary]; listing prices, GST treatment varies)**

| Item | Price | Date of data | Source |
|---|---|---|---|
| RTX PRO 6000 Blackwell 96 GB | ₹10,53,000 | undated listing | [Zortex](https://zortexcomputer.com/products/nvidia_rtx_pro_6000_96gb_graphics_card) |
| RTX PRO 6000 Blackwell 96 GB | ₹15,00,500 (offer price) | undated listing | [MD Computers](https://www.mdcomputers.in/product/nvidia-rtx-pro-6000-workstation-gpu-900-2g153-0000-000) |
| RTX PRO 6000 Blackwell 96 GB | ₹15,85,000 (tracker low) | 2026, few retailers | [GPUPrix India](https://gpuprix.com/india/gpus/rtx-pro-6000-blackwell) |
| RTX PRO 6000 Blackwell 96 GB (PNY) | ₹19,50,000 | undated listing | [PC Studio](https://www.pcstudio.in/product-category/graphics-card/product-brand-pny/memory-size-96gb/) |
| RTX PRO 6000 Blackwell Server Edition | ₹24,99,999 incl. GST (₹21,18,643 + ₹3,81,356) | undated listing | [Moglix](https://www.moglix.com/nvidia-rtx-pro-6000-96gb-gddr7-blackwell-server-edition-gpu/mp/msn19znmvrg893) |
| RTX PRO 6000, typical range | ₹14-19 lakh "common" | 2026 blog | [CloudPe](https://cloudpe.com/blog/rtx-pro-6000-price-india/) |
| RTX 5090, launch price | ₹2,14,000 | Jan 2025 | [Techlusive](https://www.techlusive.in/gaming/planning-to-buy-geforce-rtx-50-series-gpu-heres-how-much-it-will-cost-in-india-1541074/) |
| RTX 5090, tracker lowest | ₹4,79,990 / ₹4,65,789 | 30 Jun / Jul 2026 | [GPUPrix India](https://gpuprix.com/india/gpus/geforce-rtx-5090) |
| RTX 5090, tracker | current low ₹7,48,888; 12-month low ₹2,63,530; 12-month median ₹3,32,300 | Oct 2026 | [GPUPrix India](https://gpuprix.com/india/gpus/geforce-rtx-5090?show=listings) |
| RTX 5090, Gigabyte AORUS Infinity | ₹6,89,000 | 2026 launch | [91mobiles](https://www.91mobiles.com/hub/gigabyte-launches-aorus-rtx-50-infinity-gpus-india/) |

- Globally, the RTX PRO 6000 Blackwell was first listed at over US$11,000. **[search summary]** — [TweakTown](https://www.tweaktown.com/news/105053/nvidias-new-rtx-pro-6000-blackwell-gpu-with-96gb-gddr7-listed-costs-over-11-000/index.html)
- Prebuilt single-card RTX PRO 6000 Blackwell workstations are sold by Indian integrators (for example RDP "CARINA"); the price was not captured. **[search summary]** — [RDP](https://rdp.in/gpu-mart/product/carina-1x-rtx-pro-6000-blackwell-ai-workstation/)

**Cloud GPU, global (all [search summary], US$ per GPU-hour)**

| GPU | Price | Date of data | Source |
|---|---|---|---|
| RTX 5090 | cheapest $0.29, median $0.70 | 30 Jul 2026 | [GetDeploying](https://getdeploying.com/gpus/nvidia-h200-vs-nvidia-rtx-5090) |
| RTX 5090 (RunPod) | $0.99 | Sep 2026 | [ThePricer](https://www.thepricer.org/how-much-does-it-cost-to-rent-an-nvidia-gpu/) |
| H100, median on-demand across providers | $3.92 | 5 Nov 2026 | [AIMultiple GPU index](https://aimultiple.com/gpu-index) |
| H100 (RunPod) | PCIe $2.89 Secure Cloud; SXM $4.79 | undated page | [RunPod pricing](https://www.runpod.io/gpu-cloud/pricing) |
| H100 (Lambda, reserved 16-64 GPU plans) | $5.85-6.16 | undated page | [Lambda pricing](https://lambda.ai/pricing) |
| H200, median | $4.61 (range $2.09 Beam to $13.78 Azure) | 5 Nov 2026 | [AIMultiple GPU index](https://aimultiple.com/gpu-index) |
| H200 (RunPod) | $4.59 (Sep 2026); $6.99 on undated page | Sep 2026 / undated | [ThePricer](https://www.thepricer.org/how-much-does-it-cost-to-rent-an-nvidia-gpu/); [RunPod pricing](https://www.runpod.io/gpu-cloud/pricing) |
| B200 | $6.79-12.36 across providers; RunPod $6.79 (Sep) vs $10.79 (undated page); Lambda HGX B200 $9.86 reserved | Sep 2026 / undated | [ThePricer](https://www.thepricer.org/how-much-does-it-cost-to-rent-an-nvidia-gpu/); [RunPod pricing](https://www.runpod.io/gpu-cloud/pricing); [Lambda pricing](https://lambda.ai/pricing) |

- AIMultiple notes that newest-generation on-demand rates roughly doubled over the past year, and that B200 availability was about 15%. **[search summary]** — [AIMultiple GPU index](https://aimultiple.com/gpu-index)
- The RunPod figures conflict between the September 2026 third-party capture and the undated pricing page. Re-check live before budgeting.

**Cloud GPU, India (all [search summary], ₹ per GPU-hour, excl. 18% GST)**
- E2E Networks H100 on demand: ₹362 per hour ($3.77). Older E2E blog posts cite ₹249 on demand and ₹70 spot; third-party comparisons put E2E spot H100 at ₹120-180. — [E2E H100 pricing](https://www.e2enetworks.com/cloud-terms/gpu/h100-pricing-india); [E2E blog](https://e2enetworks.com/blog/nvidia-h100-price-india); [dev.to comparison](https://dev.to/mr_manushukla/gpu-cloud-pricing-in-india-2026-h100-h200-and-b200-rates-compared-bo7)
- E2E Networks RTX PRO 6000: ₹180 per GPU-hour on demand. — [E2E RTX PRO 6000](https://www.e2enetworks.com/gpus/nvidia-rtx-pro-6000)
- Zenocloud RTX PRO 6000 dedicated host (16 vCPU, 128 GB): ₹1,10,000 per month. — [Zenocloud](https://zenocloud.io/gpu-hosting/rtx-pro-6000/)
- E2E A100: ₹170 per hour (2025 blog). — [E2E A100 blog](https://e2enetworks.com/blog/nvidia-a100-price-india)
- Yotta Shakti Cloud is described as quote-only and sold through enterprise agreements, with no self-serve rate. — [dev.to comparison](https://dev.to/mr_manushukla/gpu-cloud-pricing-in-india-2026-h100-h200-and-b200-rates-compared-bo7)
- Other quoted H100 rates: JarvisLabs ₹217.89 per hour, Cyfuture ₹329 per hour (SEO-style comparison pages; low confidence). — [Techplained](https://www.techplained.com/gpu-cloud-india)
- IndiaAI compute portal:
  - L40S: ₹67.50 on demand, ₹49.50 on 1-month reserve, ₹45.00 on 12-month reserve (calculator read 1 Nov 2026 by a third party). — [dev.to](https://dev.to/rishi_kora/indiaai-34k-gpus-at-150hr-startup-unit-economics-vs-uk-and-cloud-3mii)
  - H100 SXM: ₹153 on demand, ₹117 on 12-month reserve. — [dev.to](https://dev.to/rishi_kora/indiaai-mission-gpus-a-builders-guide-to-sub-100hour-compute-bm2)
  - Empanelled bids: about ₹115.85 for standard GPUs and about ₹150 for high-end units. — [Upstox](https://upstox.com/news/business-news/latest-updates/ai-compute-portal-launched-how-much-will-access-to-cutting-edge-gp-us-cost-in-india/article-150825)
  - The "₹67 per GPU-hour" headline rate is attributed to the IT Minister. — [Analytics India Magazine](https://analyticsindiamag.com/ai-news-updates/india-will-provide-the-cheapest-compute-facilities-in-the-world-at-rs67-per-gpu-hour-it-minister-ashwini-vaishnaw)
  - Subsidy is capped at 40% and subject to approval. Startups need DPIIT recognition and MSMEs need Udyam registration; access is not guaranteed and H100 availability can be limited. — [CareerIndia](https://www.careerindia.com/news/indiaai-compute-gpu-slots-2026-apply-subsidised-access-pricing-guide-011-64797.html); [HF blog](https://huggingface.co/blog/daya-shankar/nvidia-h100-price-india)
  - A widely repeated "about ₹92 per hour H100 after subsidy" figure could not be traced to an official source. — [HF blog](https://huggingface.co/blog/daya-shankar/nvidia-h100-price-india)
- E2E and Yotta are both IndiaAI-empanelled. In the 2025 allocation Yotta offered 9,216 GPUs against E2E's 1,353. — [Inc42](https://inc42.com/?p=530166)

**Content security (TPN / MPA)**
- MPA Content Security Best Practices v5.3 added AI/ML governance controls OR-5.0, TS-7.0 and TS-7.1. AWS describes them as responding to studio concern about content being inadvertently used for model training. OR-5.0 requires a formal AI/ML security policy covering content protection, acceptable use, data handling and security reviews. **[search summary]** — [AWS for Industries](https://aws.amazon.com/blogs/industries/aligning-aws-to-mpa-security-best-practices-for-media-archives-part-3/)
- v5.3 also added zero-trust controls (TS-6.0). A v5.3.1 revision exists, and TPN Gold Shield status requires completing remediation items against v5.3.1 with TPN validation. **[search summary]** — [TV Technology](https://tvtechnology.com/news/tpn-updates-mpa-best-practices-to-improve-content-security); [APEX](https://apex.aero/?p=34093); [SCF mapping](https://content.securecontrolsframework.com/strm/scf-strm-general-mpa-csbp-5-3-1.pdf)
- TPN offers free security policy templates, including one for AI security. **[search summary]** — [APEX](https://apex.aero/?p=34093)

### Inferences
- **Buy-versus-rent break-even for a 96 GB card (estimate).** At ₹15 lakh for the card against ₹180 per hour at E2E, break-even is about 8,300 GPU-hours, or about 11.5 months of continuous use. That is card only, before the host workstation, power, cooling and GST. At a realistic 30-40% duty cycle the payback is 2.5-3 years, so renting wins on cost unless security policy forces on-prem.
- **Break-even for an RTX 5090 (estimate).** At about ₹5 lakh against about ₹67 per hour ($0.70 median at ₹96 per $), break-even is about 7,400 GPU-hours. Given how volatile Indian 5090 prices were in 2026 (₹2.6-7.5 lakh), timing the purchase matters more than the cloud comparison.
- **Sensible split for a studio handling unreleased features (my judgement).** Train or fine-tune generic models on licensed or public data in cloud (IndiaAI L40S at ₹45-67.50, or E2E), and run inference plus actor-specific fine-tunes on an on-prem, network-isolated workstation. That keeps client plates off third-party infrastructure and matches the intent of the MPA AI/ML controls.
- Marketplace clouds such as Vast.ai (third-party hosts) are a poor fit for studio plates under TPN-style controls. This is my reading of the control intent, not a cited TPN statement.

### Gaps
- No December 2026 price snapshot for any item.
- No prices found for L40S or A100 on RunPod or Lambda, or for Vast.ai, CoreWeave, AWS or GCP specifically.
- No prices found for Jio (JioCloud GPU), Neysa, or Yotta self-serve.
- The official IndiaAI rate card (compute.indiaai.gov.in Ready Reckoner) could not be opened; the portal figures above are third-party readings and partly conflict.
- TPN assessment fees and membership cost for a small vendor: not found.
- Whether Indian producers contractually require TPN status from boutique vendors: not found.
- Full workstation build cost in India (chassis, CPU, RAM, storage, UPS): not sourced.

## 3. Datasets for training and fine-tuning lip sync, and their licences

### Takeaway
Almost every standard talking-face dataset is either explicitly non-commercial (LRS2 as used by Wav2Lip, CelebV-HQ) or carries a dataset-level CC BY licence over YouTube or TED videos whose copyright stays with the original owners (VoxCeleb, HDTF, LRS3). None is a clean basis for a commercial film tool. No released Indian-language audio-visual lip-sync corpus was found, so a studio's own consented rushes are the only clearly defensible training data.

### Cited Findings
- **LRS2.** Wav2Lip's weights are non-commercial because they were trained on LRS2: "any form of commercial use is strictly prohibited". **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)
- **LRS3.** Licence statements conflict. The dataset is described as CC BY 4.0 for research with copyright staying with the video owners, but a licence file says use "must respect the TED terms of use and the Creative Commons BY-NC-ND 4.0 license". **[search summary]** — [KAIST licence file](https://mm.kaist.ac.kr/datasets/lip_reading/files/license.txt); [KAIST mirror page](https://mm.kaist.ac.kr/datasets/lip_reading)
- **LRS3 availability.** A Hugging Face mirror maintainer reports that the dataset's authors confirmed by email it is no longer officially available. This is second-hand and unconfirmed. **[search summary]** — [HF mirror](https://huggingface.co/datasets/TheNHz/ellipsis-lrs3-raw)
- **VoxCeleb / VoxCeleb2.** "Available to download for research purposes under a Creative Commons Attribution 4.0 International License. The copyright remains with the original owners of the video." **[search summary of a mirror]** — [KAIST VoxCeleb mirror](https://mm.kaist.ac.kr/datasets/voxceleb/index.html)
- **HDTF.** Released under CC BY 4.0 and distributed as YouTube URLs plus timestamps and crop annotations; users download the videos themselves. Source videos are 720p or 1080p, and crops are resized to 512x512. **[fetched]** — [HDTF README](https://raw.githubusercontent.com/MRzzm/HDTF/main/README.md)
- **HDTF commercial caveat.** MuseTalk's authors tell users to "communicate with the HDTF owner about commercialization issues", even though MuseTalk's own code is MIT and its weights are "available for any purpose, even commercially". **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- **CelebV-HQ.** 35,666 clips, 15,653 identities, at least 512x512. "Available for non-commercial research purposes only"; no redistribution; the videos are not owned by the authors. **[fetched]** — [CelebV-HQ README](https://raw.githubusercontent.com/CelebV-HQ/CelebV-HQ/main/README.md)
- **General guidance.** A secondary blog notes that many talking-face datasets are research-only and advises treating unclear licences as not allowed. **[search summary]** — [PicassoIA blog](https://blog.picassoia.com/lip-sync-training-data-models-free-options-and-audio-needed)
- **Indian-language data.**
  - IIIT Hyderabad CVIT's cross-language lip-sync paper used a Hindi corpus of about 2.5 hours of audio-visual speech (alongside GRID and Andrew Ng lecture videos). No public release or licence was found. **[search summary]** — [CVIT paper PDF](https://cvit.iiit.ac.in/images/ConferencePapers/2019_01/Cross-language_Speech_Dependent_Lip-synchronization.pdf)
  - AI4Bharat's IndicVoices (7,348 hours, 22 languages) and BhasaAnuvaad (44,400 hours, 13 languages) are audio-only. **[search summary]** — [IndicVoices](https://arxiv.org/pdf/2403.01926); [IndiaAI on BhasaAnuvaad](https://indiaai.gov.in/article/ai4bharat-unveils-bhasaanuvaad-speech-translation-dataset-in-13-languages)
  - HAV-DF is a Hindi audio-video deepfake (manipulated) dataset, not a natural talking-face corpus. **[search summary]** — [HAV-DF](https://arxiv.org/pdf/2411.15457)
- **Proprietary HD data.** Wav2Lip's authors say they trained a separate HD model "on a dataset that allows commercial usage" (unnamed) and sell it through a commercial API. This supports the point that commercial vendors assemble their own licensed data. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)

### Inferences
- **Pretrained weights inherit the data problem.** LatentSync (VoxCeleb2 and HDTF named for its SyncNet) and MuseTalk (HDTF plus private data) carry upstream dataset risk even where the code or weight licence is permissive. A studio using those checkpoints commercially takes on residual risk that the weight licence does not remove. This is a legal-risk inference, not a ruling.
- **A CC BY label on a URL list does not license the videos.** For VoxCeleb, HDTF and LRS3 the dataset licence covers metadata and annotations, while the YouTube or TED video copyright stays with the uploaders. Commercial training on the downloaded video is therefore not clearly authorised.
- **Building a proprietary corpus (inference from LatentSync's pipeline).** Take your own rushes or dailies where the producer owns the footage and the actor contracts include AI-training consent. Run the LatentSync-style pipeline: 25 fps and 16 kHz resample, scene cuts, 5-10 s segments, face alignment, SyncNet confidence filter at 3 or above, IQA filter. Tag by language (Hindi, Marathi, Tamil, Telugu and others). Indian-language phoneme and viseme coverage has to come from this data, since no public audio-visual Indian corpus was found.

### Gaps
- Licence terms not verified for TalkingHead-1KH (repo fetch returned 404), CelebV-Text, MEAD, AVSpeech, Hallo3 data or OpenHumanVid.
- The official VGG pages for LRS2, LRS3 and VoxCeleb were not opened; the wording comes from mirrors. LRS3's withdrawal is not confirmed by an official source.
- Dataset hours for HDTF and VoxCeleb2 were not captured from a primary source.
- The "Towards Automatic Face-to-Face Translation" (IIIT-H, 2019) data release status and licence were not found.
- No public documentation found of how NeuralGarage, Flawless or others sourced and licensed their training data.
- Indian copyright law on text-and-data mining for commercial AI training was not researched.

## 4. Per-actor footage and compute for actor-specific fine-tuning / LoRA

### Takeaway
Published research ranges from "a few seconds of actor data on top of a strong prior" to "several minutes to hours" for person-specific models. No production-grade (4K, film-quality) number was found, and Wav2Lip's authors call few-minutes-of-one-speaker training an unsolved problem for that architecture.

### Cited Findings (all [search summary] of papers on arxiv.org, which could not be opened)
- Person-specific talking-head models "require significant training data, often at least 2 minutes"; other work says they typically need several minutes to hours of footage. — [arXiv 2511.07940](https://arxiv.org/pdf/2511.07940v1); [arXiv 2502.20387](https://ar5iv.labs.arxiv.org/html/2502.20387)
- A visual-dubbing paper adapts with just 4 seconds of actor-specific data on top of a general prior, and argues the actor's lips and teeth should look the same after dubbing as in the real footage. — [Eurographics digital library](https://diglib.eg.org/bitstreams/f1e52d92-9d6d-4120-a862-34a3edcf011a/download)
- InsTaG reports working from a 5-second video. — [arXiv 2502.20387](https://ar5iv.labs.arxiv.org/html/2502.20387)
- MimicTalk (LoRA-style adaptation of a 3D talking-face prior, "in minutes") used 1 Nvidia A100 at batch size 1 with about 8 GB of GPU memory. A later critique says it fails to generate personalised lip motions. — [MimicTalk](https://arxiv.org/pdf/2410.06734); [arXiv 2503.06397](https://arxiv.org/pdf/2503.06397)
- One video-diffusion talking-head setup trained LoRA for 42 hours on 8 H100 GPUs at batch 4 per GPU. This was base-model-scale training, not a per-actor adapter. — [EditYourself / related](https://arxiv.org/pdf/2601.22127)
- Wav2Lip: "Training on a few minutes of one speaker" is an unsolved problem. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)
- MuseTalk's generic model loses moustache, lip shape and lip colour detail, which is the motivation for actor-specific adaptation. **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)

### Inferences
- **Working planning assumption (estimate, not sourced).** Budget 5-30 minutes of clean, frontal-to-three-quarter, well-lit dialogue footage per lead actor from the same film's rushes, so that lighting, lens and make-up (moustache, beard) match. For a LatentSync-class U-Net at 512 px that is one 48-96 GB GPU for some hours to a day. Validate empirically on the first actor before committing a schedule.
- A feature film's own rushes usually contain far more than this per lead, so data volume is rarely the constraint. Consent and data handling are.

### Gaps
- No practitioner or vendor numbers found for film-quality per-actor fine-tuning: footage minutes, steps, GPU-hours, or teeth and identity metrics before and after.
- No sourced LoRA recipes for LatentSync, MuseTalk or Wan/InfiniteTalk identity adaptation.
- The arXiv attributions above come from search summaries and may be mis-assigned; verify paper by paper.

## 5. Development timelines, team sizes and funding of comparable efforts; realistic MVP scope

### Takeaway
Every comparable vendor took years and millions of dollars with specialist research teams. NeuralGarage was founded in 2021 and first lip-synced an entire theatrical feature (War 2) in August 2025 with 40-60 staff and about $4.5M raised. Flawless dates from 2018, Sync Labs is the original Wav2Lip team, and LipDub came out of a VFX house's multi-year "AI for VFX" R&D. A 3-4 week effort by a tiny team can realistically deliver a pipeline wrapper around open models, not a new model.

### Cited Findings (all [search summary] unless marked)
- **NeuralGarage (VisualDub), Bengaluru.**
  - Founded 2021 by Mandar Natekar, Subhabrata Debnath, Anjan Banerjee and Subhashish Saha. — [Wikipedia](https://en.wikipedia.org/wiki/NeuralGarage)
  - Funding: seed of $1.45M led by Exfinity Ventures in November 2022; about $1.4M pre-Series A in October 2024 (Exfinity, Raay Family Office); $3M Series A led by Navam Capital with Exfinity co-leading. 60-65% of the Series A is earmarked for research, engineering and product. PitchBook lists the seed as $1.42M and a cumulative $2.88M before the Series A; sources are not fully reconciled. — [Entrepreneur India](https://www.entrepreneur.com/en-in/news-and-trends/deep-tech-startup-neuralgarage-raises-145-million-in-seed/439468); [Inc42](https://inc42.com/buzz/neuralgarage-raises-3-mn-to-take-its-ai-video-models-to-global-studios/); [AIM](https://analyticsindiamag.com/ai-news/neuralgarage-raises-3-million-in-series-a-to-scale-ai-models-for-film-production); [PitchBook](https://pitchbook.com/profiles/company/501852-52)
  - Headcount is listed as 41-60 or "40+". — [Village](https://village.ai/company/neuralgarage)
  - First full-feature use: War 2 (YRF, released August 2025), Hindi to Telugu, theatrical including IMAX, described as the first time an AI model was used for this across an entire feature. Other credits: Kesari Chapter 2, episodes of Special Ops, the "Chikitu" song in Coolie. — [exchange4media](https://www.exchange4media.com/industry-briefing-news/neuralgarages-visualdub-enables-lip-sync-for-multi-language-theatrical-films-157794.html); [Wikipedia](https://en.wikipedia.org/wiki/NeuralGarage)
  - Won the SXSW 2025 Pitch competition. — [The AI World](https://theaiworld.org/news/the-ai-behind-war-2s-telugu-lip-sync-raises-3-million-to-take-its-technology-global)
- **Flawless (TrueSync), London.** Founded 2018 by director Scott Mann and Nick Lynes. TrueSync was on TIME's Best Inventions 2021 list. Funding figures conflict: a directory cites $38.6M in total, Dealroom gives a $10-50M range, and another profile lists only a $1.8M seed in February 2022. — [Variety](https://au.variety.com/2024/film/news/flawless-ai-lip-dubbing-movies-tv-15957/); [TIME](https://time.com/collection/best-inventions-2021/6112554/flawless-ai-truesync); [Dealroom](https://dealroom.co/companies/flawless/); [Welcome to the Jungle](https://app.welcometothejungle.com/companies/Flawless-AI)
- **Sync Labs (sync.so).** Founders are the original team behind Wav2Lip (published 2020), including Rudrabha Mukhopadhyay as co-founder and CTO. YC Winter 2024. $5.5M seed, with GV, Nat Friedman and Daniel Gross named as backers. One aggregator claims $22M in total with a Series A; this is unconfirmed. — [YC profile](https://www.ycombinator.com/companies/sync-labs); [sync.so blog](https://sync.so/blog/sync-announces-5-5m-seed-round-to-make-video-content-creation-less-camera-dependent-using-ai/); [sync.so GV post](https://sync.so/blog/gv-announcement); [StartupHub](https://startuphub.ai/startups/sync)
- **LipDub AI (MARZ, Toronto).**
  - MARZ was founded in August 2018 as a VFX studio. — [Business Wire](https://www.businesswire.com/news/home/20230815078350/en/MARZ-Unveils-LipDub-AI-to-Eliminate-Mismatched-Lip-Syncing-of-Dubbed-Content-for-Global-Distribution/)
  - 2021 Series A of US$5.3M (reported as C$6.5M elsewhere), led by Round13 Capital, to grow VFX services and accelerate "AI for VFX" R&D. — [Unite.AI](https://www.unite.ai/visual-effects-startup-marz-accelerates-ai-for-vfx-with-new-funding/); [Post Magazine](https://postmagazine.com/Press-Center/Daily-News/2021/MARZ-receives-millions-in-funding-to-scale-up-VF.aspx)
  - LipDub AI was unveiled in August 2023 as the company's second AI product after Vanity AI; a beta for professional creators followed in February 2024. — [Business Wire](https://www.businesswire.com/news/home/20230815078350/en/MARZ-Unveils-LipDub-AI-to-Eliminate-Mismatched-Lip-Syncing-of-Dubbed-Content-for-Global-Distribution/); [Business Wire beta](https://businesswire.com/news/home/20240221407347/en/MARZ-Releases-LipDub-AI-Beta-for-Professional-Creators-to-Effortlessly-Dub-and-Lip-Sync-Video-to-Any-Language-in-Minutes-at-Hollywood-Standards)
  - MARZ AI was spun out in April 2024 when MARZ VFX merged with Vitamin VFX. — [PRWeb](https://Www.Prweb.com/releases/marz-vfx-merges-with-vitamin-vfx-for-global-excellence-spins-out-marz-ai-302120506.html)
- **Open-model training effort as a floor.** Wav2Lip trains in 1-2 days once data and the sync expert exist **[fetched]**. MuseTalk's authors used an 8x H20 machine for training tests **[fetched]**. — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md); [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)

### Inferences
- **Time to film-usable quality (derived from the dates above).** NeuralGarage took about 4 years from founding (2021) to a full theatrical feature (August 2025). Flawless took about 3 years from founding (2018) to public TrueSync recognition (2021). MARZ took about 2 years from R&D funding (2021) to the LipDub unveiling (August 2023), and was already a VFX company with an earlier AI product. Sync Labs' founders had worked on the problem since Wav2Lip (2020) before the 2024 company launch. All had dedicated ML research staff.
- **Realistic 3-4 week MVP for 1-3 people (my estimate).**
  - Ingest EXR or DPX plates and convert to a display-referred working space.
  - Detect and track faces; run an existing open model (LatentSync 1.6 or MuseTalk 1.5) on the crop.
  - Invert the colour transform and composite the mouth region back into the scene-linear plate with a soft matte.
  - Write EXR or Nuke-ready outputs; batch and queue across shots; produce SyncNet-based QC numbers.
  - Usable for mid-shots and wide shots where the face is under about 500 px. Not usable for 4K close-ups, profiles or occlusions.
- **Realistic 6-12 month scope (my estimate).** A proprietary consented dataset; a retrained SyncNet and a fine-tuned generator at 512 px or above; a per-actor adaptation workflow; a super-resolution and detail-restoration stage for close-ups; occlusion mattes; an artist-facing Nuke gizmo and review loop; and a hardened, security-audited deployment. Even then, parity with VisualDub, Flawless or LipDub on hero close-ups is unlikely without dedicated research hires.
- **Budget sanity check (inference).** The vendors spent on the order of US$3-40M over 2-5 years. A boutique studio should frame the in-house tool as covering the easier 60-80% of shots and plan to send hero shots to a vendor or to manual VFX. The 60-80% share is an assumption to validate on a test reel.

### Gaps
- No interview or first-hand account found giving VisualDub's actual build time, compute spend, training data volume or shot counts on War 2 (yourstory.com was unreachable).
- Flawless total funding is unresolved across sources. I found no source confirming the commonly repeated link between TrueSync and the film "Fall".
- Sync Labs' Series A is unconfirmed.
- No sourced team-size figures for Flawless, Sync Labs or MARZ AI.
- No documented case of a small post house building such a tool in-house, with timeline, was found.

## 6. Quality control: objective metrics, human review, and shot categories that fail

### Takeaway
SyncNet-based scores (sync confidence, LSE-C, LSE-D) are the de facto automatic metric and ship with LatentSync, but the literature shows they can be gamed by information leakage and "shortcut learning". They can only triage; human review per shot is unavoidable. Documented weak spots are occlusion, profile views, facial-hair and lip-detail preservation, single-frame jitter and low mouth resolution.

### Cited Findings
- LatentSync ships evaluation scripts for sync confidence (`eval/eval_sync_conf.sh`) and SyncNet accuracy (`eval/eval_syncnet_acc.sh`). Test data must go through the same preprocessing pipeline as training. Training-data filters use sync confidence of 3 or above and hyperIQA of 40 or above. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md)
- Wav2Lip training targets: expert discriminator eval loss about 0.25 and eval sync loss about 0.2. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)
- In one comparison LatentSync scored best on LSE-D and LSE-C, attributed to directly optimising a sync loss, yet it still shows residual chin and mouth-shape leakage from the original frame. MuseTalk and JoyGen, with rectangular masks, keep the original chin contour. **[search summary]** — [JOLT3D, arXiv 2507.20452](https://arxiv.org/pdf/2507.20452)
- A 2026 paper (ComplexSync) reports MuseTalk showing significant visual artefacts and poor occlusion recovery, and LatentSync and OmniSync often failing to produce accurate lip shapes due to leakage from the original frames. **[search summary]** — [ComplexSync, arXiv 2609.29225](https://arxiv.org/pdf/2609.29225)
- A 2026 paper (LiveSync) includes side-facing and partially occluded test cases where several methods produced no output at all. **[search summary]** — [LiveSync, arXiv 2610.23558](https://arxiv.org/pdf/2610.23558)
- A 2025 paper argues that standard setups including LSE-C and LSE-D can miss lip leakage, and proposes silent-input tests. **[search summary]** — [arXiv 2511.08613](https://arxiv.org/pdf/2511.08613v2)
- LatentSync's authors describe a "shortcut learning" problem in which the model leans on visual cues instead of audio. **[search summary]** — [LatentSync paper](https://arxiv.org/pdf/2412.09262)
- MuseTalk: moustache, lip shape and lip colour are not well preserved; jitter comes from single-frame generation; the face region is 256x256. **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- InfiniteTalk: colour shift on long clips, imperfect camera-motion reproduction in video-to-video, and reduced identity preservation with step-distillation LoRAs. **[fetched]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md)
- Wav2Lip: 192x288 face output; better results at 720p than 1080p input. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)

### Inferences
- **Suggested metric panel (my recommendation; metric names from the brief and the sources above).**
  - Sync: SyncNet confidence, LSE-C and LSE-D per shot, compared against the original shot's own score as a baseline.
  - Mouth motion: landmark distance (LMD) on mouth landmarks.
  - Identity: ArcFace or InsightFace cosine similarity between original and output face crops.
  - Image and temporal stability: FID or FVD at dataset level only; a temporal-flicker measure (for example warped frame difference) on the composited region; a seam check via difference matte outside the mask (should be zero).
  - A silent-audio test to detect leakage.
- **Human review workflow (my recommendation).** Tier 1 is automatic triage that flags shots outside thresholds. Tier 2 is artist review at 1:1 pixels in the grading colour space, looped, with an A/B wipe against the original. Tier 3 is supervisor or director sign-off in the theatre. Track status per shot in the tracker with notes on the failure category.
- **Expected failure shot classes (partly sourced, partly inferred).**
  - Sourced: profiles and side-facing subjects; partial occlusion; moustaches and beards; flicker or jitter.
  - Inferred from resolution limits and general practice: 4K extreme close-ups (256-512 px generators); hands, mics, hair or props crossing the mouth; fast head turns and motion blur; low-light or grain-heavy plates; singing (sustained vowels, wide mouth shapes).
  - Routing these classes to manual or vendor work is a reasonable policy.
- Film plates add failure modes that academic tests do not cover: scene-linear to display conversion and back, grain mismatch on the generated patch, anamorphic squeeze and lens distortion. These follow from 8-bit sRGB training data and are not source-backed.

### Gaps
- No source found that tests these models on 4K close-ups, teeth fidelity, low light or singing.
- No published studio QC protocol for AI lip sync (thresholds, reject rates per shot class) was found.
- No vendor-reported pass or fail rates by shot category.

## 7. Legal and ethical: actor consent, Indian personality rights, IT Rules on synthetic content, CBFC, model-weight licences

### Takeaway
There is no Indian statute or ruling specifically on AI lip-sync in a consented film dub, but Indian courts have built strong personality-rights protection against unauthorised AI use of a celebrity's face and voice, so written, specific actor consent is the working standard. India's IT Amendment Rules 2026 on synthetically generated information took effect on 20 February 2026 and impose labelling duties mainly on intermediaries. SAG-AFTRA's 2023 agreement requires consent for digital alteration but carves out conforming lips to a foreign-language dub. On weights, Wav2Lip is non-commercial, while MuseTalk (MIT) and InfiniteTalk (Apache 2.0) are permissively licensed.

### Cited Findings

**SAG-AFTRA 2023 TV/Theatrical (relevant if US union talent or US distribution is involved) — all [search summary]; sagaftra.org could not be opened**
- Producers must obtain informed consent before digitally altering a performance, with limited exceptions. — [SAG-AFTRA Digital Replicas 101](https://sagaftra.org/files/sa_documents/DigitalReplicas.pdf)
- Exceptions include dubbing as already permitted under the Codified Basic Agreement, and "adjustments that conform a performer's lip, facial or body movement, or voice to a foreign language", plus certain changes needed for licensing or sale to a particular market. — [SAG-AFTRA Digital Replicas 101](https://sagaftra.org/files/sa_documents/DigitalReplicas.pdf); [SAG-AFTRA AI FAQs](https://www.sagaftra.org/files/sa_documents/AIFAQs.pdf)
- If a background actor's lip or facial movements are altered to make them appear to speak and dialogue is added, they are upgraded to day performer. — [SAG-AFTRA AI resources](https://sagaftra.org/contracts-industry-resources/contracts/2023-tvtheatrical-contracts/artificial-intelligence-resources)
- Secondary legal summary. — [Loeb & Loeb](https://www.loeb.com/zh-hans/insights/passle/2023/11/artificial-intelligence-terms-of-sagaftra-tv-theatrical-contract)

**Indian personality-rights case law — all [search summary]**
- Amitabh Bachchan (Delhi HC, 2022): the court ordered takedowns of content using his name, voice and image without consent. — [SS Rana](https://ssrana.in/articles/personality-rights-and-the-bachchan-cases-a-new-chapter-in-indian-jurisprudence/)
- Anil Kapoor (Delhi HC, 2023): deepfake ads using his image and the "Jhakaas" catchphrase were restrained. — [Mondaq](https://www.mondaq.com/india/licensing-syndication/1799154/identity-under-siege-personality-rights-deepfakes-and-the-future-of-digital-protection)
- Jackie Shroff (Delhi HC, 2024): protection of his name, voice, image and "Bhidu", described as the first such order to address AI chatbots. — [iPleaders](https://blog.ipleaders.in/personality-rights-in-india/)
- 2026 orders:
  - Sonakshi Sinha (Delhi HC, 20 March 2026), against AI chatbot platforms and e-commerce sellers. — [Mondaq](https://www.mondaq.com/india/licensing-syndication/1799154/identity-under-siege-personality-rights-deepfakes-and-the-future-of-digital-protection)
  - Arjun Kapoor (Delhi HC, ad-interim injunction covering AI deepfakes). — [LiveLaw](https://www.livelaw.in/high-court/delhi-high-court/arjun-kapoors-personality-rights-protected-532729)
  - Akira Nandan (Delhi HC, ex parte relief against AI-generated misuse). — [Hogan Lovells tracker](https://digital-client-solutions.hoganlovells.com/resources/ai-litigation-case-law-tracker/case/akira-nandan-v-sambhawaami-studios-llp-ors/decision/44)
  - A Bombay HC order in Shatrughan Prasad Sinha v. John Doe (Q1 2026). — [Mondaq](https://www.mondaq.com/india/licensing-syndication/1799154/identity-under-siege-personality-rights-deepfakes-and-the-future-of-digital-protection)
- No Indian ruling specifically on AI lip-sync or dubbing consent in films was found.

**IT Rules amendments on synthetically generated information (SGI) — all [search summary]**
- MeitY notified the IT (Intermediary Guidelines and Digital Media Ethics Code) Amendment Rules 2026 as G.S.R. 120(E) on 10 February 2026, in force from 20 February 2026. — [Bar & Bench](https://www.barandbench.com/news/law-policy/centre-amends-it-rules-to-regulate-ai-generated-content-takedown-timelines-reduced); [Chambers](https://chambers.com/articles/government-notifies-information-technology-amendment-rules-2026); [DSCI](https://www.dsci.in/resource/content/it-amendment-rules-2026)
- The rules define SGI across audio, visual and audio-visual material, require prominent labelling, and require intermediaries that enable creation of such content to obtain user declarations and apply technical verification. Takedown timelines were shortened. — [Business Today](https://www.businesstoday.in/technology/story/govt-tightens-rules-on-ai-generated-content-mandates-labels-and-faster-takedowns-515505-2026-02-10); [Nishith Desai](https://www.nishithdesai.com/research-and-articles/hotline/technology-law-analysis/deepfakes-disclosure-and-due-diligence-unpacking-indias-sgi-amendments-15532)
- The notified definition is narrower than the October 2025 draft, which covered any AI-modified or generated audiovisual content. — [Khaitan & Co](https://khaitanco.com/sites/default/files/2026-02/ERGO%20-%20IT%20Rules%20Amendment%20-%2016%20February%202026.pdf)
- Analysis of who must label. — [Chambers](https://chambers.com/articles/who-must-label-ai-content-in-india-it-rules-2026)

**Model-weight and code licences**
- Wav2Lip: code, weights and outputs are for personal, research and non-commercial use only; commercial use is "strictly prohibited"; contact the authors or use their commercial API. **[fetched]** — [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)
- MuseTalk: code is MIT; weights are "available for any purpose, even commercially"; third-party components (whisper, sd-vae-ft-mse, DWPose, S3FD, face-parse-bisenet, SyncNet from LatentSync) "must comply with" their own licences; HDTF commercialisation should be cleared with its owner. **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- InfiniteTalk: "The models in this repository are licensed under the Apache 2.0 License." **[fetched]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md)
- LatentSync: the README text read in this session contained no licence statement. Check the repo's LICENSE file and the Hugging Face model card. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md); [HF model card](https://huggingface.co/ByteDance/LatentSync-1.6)

### Inferences
- **Consent paperwork (practical inference, not legal advice).** For every on-screen performer whose mouth is altered, get written consent that names:
  - the film and the target languages;
  - the specific alteration ("AI-assisted modification of lip and lower-face movement to match dubbed dialogue");
  - whether their footage may be used to fine-tune an actor-specific model;
  - retention and deletion of that model and the training data;
  - a prohibition on reuse outside the film.
  The Delhi HC line of cases is about unauthorised use, so documented consent is the defence. Separately clear the dubbing voice artist's rights.
- **IT Rules exposure.** The SGI rules place duties mainly on intermediaries and platforms. A post studio's exposure is indirect: OTT platforms and social intermediaries may ask the producer to declare whether content is synthetically altered, and trailers or clips posted to social platforms may need labels. Whether a consented lip-sync alteration inside a certified feature needs an on-screen label is not settled in the sources I found; get counsel's view.
- **Dependency audit.** MuseTalk's and LatentSync's upstream components each need their own licence check before commercial use: face detectors (S3FD), InsightFace models (commonly non-commercial for the pretrained weights; to be verified), and SyncNet weights trained on VoxCeleb2 and HDTF.

### Gaps
- CBFC: no source found on whether the CBFC requires disclosure of, or has any policy on, AI-altered lip movement in dubbed versions. Not researched in depth.
- The verbatim SAG-AFTRA contract clause was not read. The 2026 SAG-AFTRA TV/Theatrical successor agreement (the 2023 contract's term ended mid-2026) was not researched and may have changed the AI terms.
- India's Digital Personal Data Protection Act and Rules, as applied to facial biometric data used for model training, were not researched.
- No Indian actors' association (for example CINTAA) guidance on AI alteration was found.
- The LatentSync licence and the InsightFace model licence were not confirmed from primary pages.
- Any post-February 2026 revisions or enforcement guidance on the SGI rules were not checked.

## 8. Software stack norms for such an in-house tool

### Takeaway
The model repos fix the ML side (Python, PyTorch, ffmpeg, InsightFace-style face alignment, 25 fps and 16 kHz conventions). No source was found documenting the VFX-pipeline side for this use case, so everything about OpenImageIO/OpenColorIO, Nuke, render-farm and tracker integration below is the author's inference from standard practice.

### Cited Findings
- LatentSync's pipeline depends on ffmpeg resampling (25 fps, 16 kHz), PySceneDetect, InsightFace landmarks with affine alignment, SyncNet and hyperIQA, and exposes shell and Python entry points. **[fetched]** — [LatentSync README](https://raw.githubusercontent.com/bytedance/LatentSync/main/README.md)
- MuseTalk depends on whisper-tiny, sd-vae-ft-mse, DWPose, face-parse-bisenet, S3FD / face-alignment and SyncNet, and has an fp16 inference flag. **[fetched]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md)
- InfiniteTalk runs via Python CLI with torchrun for multi-GPU and has an official ComfyUI workflow. **[fetched / search summary]** — [InfiniteTalk README](https://raw.githubusercontent.com/MeiGen-AI/InfiniteTalk/main/README.md); [ComfyUI docs](https://docs.comfy.org/tutorials/video/wan/wan-infinitetalk.md)
- A community ComfyUI wrapper exists for LatentSync. **[search summary]** — [ComfyUI-LatentSyncWrapper](https://raw.githubusercontent.com/ShmuelRonen/ComfyUI-LatentSyncWrapper/main/README.md)
- The models assume 25 fps. MuseTalk's docs recommend converting other frame rates to 25 fps, and Wav2Lip says changing fps needs significant code changes. **[fetched / search summary]** — [MuseTalk README](https://raw.githubusercontent.com/TMElyralab/MuseTalk/main/README.md); [Wav2Lip README](https://raw.githubusercontent.com/Rudrabha/Wav2Lip/master/README.md)

### Inferences (unsourced; standard-practice judgement)
- **Frame-rate mismatch is a first-order engineering issue.** Features are 24 or 23.976 fps while the models are trained at 25 fps. The tool must either condition audio features at 24 fps (a code change plus fine-tuning) or retime, which is not acceptable for picture. Budget time for this in the MVP.
- **Colour.** Models are trained on 8-bit display-referred sRGB or Rec.709. The EXR workflow needs OpenImageIO for I/O and OpenColorIO (ACES or show config) to go from scene-linear to display, run inference, then invert. Composite only the generated mouth patch (or the delta) back into the original scene-linear plate, so highlights and grain outside the patch are untouched. Float precision and highlight clipping inside the patch need a specific strategy, for example applying the generated change as a ratio or difference on a tone-mapped proxy.
- **Typical stack.**
  - Core: Python 3.10+, PyTorch with CUDA, ffmpeg, OpenImageIO, OpenColorIO.
  - Artist-facing: a Nuke gizmo or Python panel that submits shots and reads results back as EXR with a matte channel.
  - Jobs: a queue such as OpenCue (open source) or the studio's existing farm manager. AWS Thinkbox Deadline's lifecycle status should be checked; I recall an end-of-sale announcement but did not verify it.
  - Review: OpenRV or DJV.
  - Tracking: Kitsu (open source), or Autodesk Flow Production Tracking (formerly ShotGrid) or ftrack if already licensed, to hold per-shot status, QC metrics and notes.
- **Deployment.** One or two on-prem GPU workstations on an isolated VLAN, containerised (Docker with NVIDIA Container Toolkit), with model weights and per-actor checkpoints treated as content-security assets alongside plates.

### Gaps
- No sourced reference architecture for an AI lip-sync tool inside an EXR, Nuke or ACES pipeline was found. Vendor pipeline details (VisualDub, Flawless, LipDub) are not public in the sources reached.
- Licensing costs in India for Nuke, Flow/ShotGrid and ftrack, and the current status of Deadline, were not researched.
- No sourced solution for the 24 vs 25 fps mismatch in LatentSync or MuseTalk (GitHub issues were not searched).
