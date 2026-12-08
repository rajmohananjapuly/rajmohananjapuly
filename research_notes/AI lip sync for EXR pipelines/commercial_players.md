# Commercial AI lip-sync / visual dubbing players for feature-film post (state as of 8 December 2026)

> **Method caveat for the report writer (read first).** In this session, direct page fetching was blocked for every host tried (flawlessai.com, sync.so, bollywoodhungama.com, hollywoodreporterindia.com all failed DNS resolution because they are outside the session's allowed network domains). Every finding below therefore rests on **web-search result summaries**, not on a full read of the cited page. The URLs are the pages the search engine attributed the facts to. Wording shown as a quotation is as relayed by the search tool and was **not** verified verbatim against the page. Where a search summary did not say which of several result URLs carried a fact, I cite the set. Anything a studio will spend money on should be re-checked on the live page or with the vendor.

---

## 1. Flawless AI (TrueSync, DeepEditor)

### Takeaway
Flawless is the only vendor found with a publicly described, self-serve, EXR-capable finishing path (16-bit EXR export, OCIO, "VFX turnover package") and a published-looking per-shot token price list, but all of those specifics come from Flawless's own pages and third-party aggregators, not independent tests. TrueSync is visual-only (it takes dubbed audio from any source); confirmed theatrical uses are *Fall* (2022, profanity removal for PG-13) and *Watch the Skies* (first full visually dubbed theatrical release, AMC, 9 May 2025).

### Cited Findings
**Product definition**
- TrueSync is described by Flawless as a visual technology: it does not generate, modify or synthesize audio; it accepts dubbed audio from any source and creates the matching visual performance. — [Flawless TrueSync page](https://flawlessai.com/truesync); [Flawless localization page](https://flawlessai.com/localization-and-dubbing)
- DeepEditor is the editorial/performance-editing product (dialogue changes, performance transfer between takes); a Cinemontage (Editors Guild) piece examines its usefulness in post. — [Cinemontage](https://cinemontage.org/?p=62587)
- Flawless frames one use case as "in-vision ADR" (changing on-camera dialogue in post). — [Flawless blog](https://flawlessai.com/blog/in-vision-adr)

**How it works (publicly known)**
- Reporting on a 2023 presentation by co-founder Scott Mann says the system uses deep learning to build a volumetric 3D representation of each actor's face across the film, which is then altered to match the dubbed dialogue; it runs entirely in post, with no reshoots or special capture equipment. — [New Atlas](https://newatlas.com/ai-humanoids/visually-dubbed-movie-flawless-truesync-ufo-sweden/); [Engadget](https://www.engadget.com/ai/amc-theatres-will-screen-a-swedish-movie-visually-dubbed-with-the-help-of-ai-130022232.html)
- Flawless describes its team background as neural rendering, human face digitization, video segmentation and applied machine learning. — [Decrypt](https://decrypt.co/311114/swedish-film-watch-skies-ai-visual-dubbing) (one of the search-result set carrying this company description; exact page not isolated)
- IEEE Spectrum covered the approach under the headline "AI modifies actor performances for flawless dubbing" (early coverage, c. 2021). — [IEEE Spectrum](https://spectrum.ieee.org/ai-modifies-actor-performances-for-flawless-dubbing)

**Formats, colour, pipeline integration (vendor claims)**
- DeepEditor accepts source shots in formats including EXR; output includes a 16-bit EXR export and a "VFX turnover package"; the company cites native OCIO colour management and 1:1 pixel-aspect handling as finishing-pipeline features. — [Flawless product page](https://flawlessai.com/product?hsLang=en)
- Third-party listings state the Final-token deliverable is up to 8192x8192 at 16-bit with EXR export and VFX turnover package; another listing gives 8192x4608. The two maxima conflict. — [challengingvoice.com](https://www.challengingvoice.com/tools/flawless-ai/); [comparebestai.com](https://comparebestai.com/tools/flawless-ai)
- A Key Code Education training course for DeepEditor covers EXR workflows, layered exports and QC for VFX and delivery pipelines. — [Flawless press release](https://flawlessai.com/press/flawless-key-code-education-partner-deepeditor-training-program)

**Delivery / engagement model**
- Localization partners named: Pixelogic and Deluxe; Flawless claims use "across hundreds of studio productions" (company claim). — [Flawless localization page](https://flawlessai.com/localization-and-dubbing)
- At least one aggregator says pricing is not published and prospects are routed to Enterprise Sales. — [Software Advice](https://www.softwareadvice.com/product/516141-Flawless/); [Capterra](https://www.capterra.com/p/10015823/Flawless/)

**Pricing (third-party aggregators; conflicting; unverified)**
- Token model: one face altered in one shot = one token. Draft tokens $30 (non-commercial offline editorial). Final tokens priced by distribution scope: $350 (advertising or regional), $875 (worldwide streaming and broadcast), $2,000 (worldwide theatrical). — [challengingvoice.com](https://www.challengingvoice.com/tools/flawless-ai/); [comparebestai.com](https://comparebestai.com/tools/flawless-ai)
- A different aggregator lists a flat $875 per Final token. — same result set as above; the search tool flagged one of these pricing pages as roughly three years old.

**Credits**
- *Fall* (2022): TrueSync used to remove swearing for a PG-13 edit. — [New Atlas](https://newatlas.com/ai-humanoids/visually-dubbed-movie-flawless-truesync-ufo-sweden/)
- *Watch the Skies* (Swedish title *UFO Sweden*): first full theatrical release using Flawless visual dubbing; original cast re-recorded in English and TrueSync altered lip movements; AMC Theatres screening from 9 May 2025. — [Engadget](https://www.engadget.com/ai/amc-theatres-will-screen-a-swedish-movie-visually-dubbed-with-the-help-of-ai-130022232.html); [Decrypt](https://decrypt.co/311114/swedish-film-watch-skies-ai-visual-dubbing)
- One article states TrueSync was used on *Venom: The Last Dance*. Single source; purpose not stated. — [The Next Web, 7 Jan 2025](https://thenextweb.com/news/ai-startup-flawless-edits-hollywood-movies-dubbing-actors)

### Inferences
- The "volumetric 3D representation of the actor's face ... then altered" description is consistent with a 3DMM-parameter + neural-renderer design (the family of the Max Planck / Kim-Theobalt "Neural Style-Preserving Visual Dubbing" work), but no source found in this session explicitly ties Flawless's production system to that paper. Treat the lineage as plausible, not sourced here.
- If the $2,000-per-face-per-shot worldwide-theatrical token is real, cost scales with dialogue shot count rather than runtime: a feature with several hundred to a couple of thousand on-camera dialogue face-shots would be priced in the high six to seven figures USD at list. That is my arithmetic on an unverified list price; enterprise deals presumably differ.
- Distribution-scope pricing means the same pixels cost more for theatrical; this is a licensing model, not a compute-cost model, which is relevant to a build-vs-buy case.

### Gaps
- No source confirmed ACES specifically (only OCIO), 32-bit float handling, whether the EXR path round-trips scene-linear data natively or via an internal display-referred/8-10-bit working space, or how grain is handled (degrain/regrain vs learned).
- "Layered exports" are mentioned for the training course, but the actual contents of the VFX turnover package (mattes? face-only patch? diff layer?) were not found.
- The "30 f-bombs" figure for *Fall* was not confirmed by any result. No turnaround figures found.
- No 2026-dated Flawless news surfaced; pricing currency as of December 2026 is unverified.
- The Max Planck lineage (Hyeongwoo Kim / Christian Theobalt as co-founders or advisers) was not confirmed in this session.

---

## 2. NeuralGarage (Bengaluru) — VisualDub, and the DRAMA model

### Takeaway
NeuralGarage is the Indian incumbent: VisualDub is visual-only (you bring the dub audio), sold as a custom-priced enterprise service, with *War 2* (Hindi to Telugu, whole film) and *Kesari Chapter 2* as headline credits. Its format claims are inconsistent across sources ("up to 2K" in one, "EXR-compatible" and "32-bit EXR" in others, no source states 4K), and it raised a $3M Series A reported on 1 December 2026 to expand to the US and productise a second model called DRAMA.

### Cited Findings
**Company**
- Founded 2021; founders Mandar Natekar (CEO), Anjan Banerjee, Subhashish Saha, Subhabrata Debnath. — [Wikipedia](https://en.wikipedia.org/wiki/NeuralGarage); [StartupTalky](https://startuptalky.com/news/neuralgarage-raises-3-million-series-a/)
- $3M Series A led by Navam Capital with Exfinity Ventures; one outlet dates the announcement 1 December 2026. Funds are for India expansion, a US launch, and integrating DRAMA into production workflows. — [Exchange4media](https://www.exchange4media.com/industry-briefing-news/neuralgarage-raises-3-million-in-series-a-led-by-navam-capital-and-exfinity-ventures-160845.html); [Slator](https://slator.com/neuralgarage-visual-dubbing-funding/); [Analytics India Magazine](https://analyticsindiamag.com/ai-news/neuralgarage-raises-3-million-in-series-a-to-scale-ai-models-for-film-production)
- Company-reported: more than 82 enterprise clients across film production and advertising. — [StartupTalky](https://startuptalky.com/news/neuralgarage-raises-3-million-series-a/)
- Company-reported usage figures conflict: "over 2.5 million seconds of video" and 50+ languages in one outlet; "over 1 Bn seconds of content" in another. Neither audited. — [veryfrontier.com](https://www.veryfrontier.com/news/neuralgarage-3m-series-a-ai-video-dubbing); [TradingView/Moody's wire](https://www.tradingview.com/news/moodys:2eb959713b138:0-neuralgarage-raises-3-mn-in-series-a-funding-led-by-navam-capital-exfinity-ventures/)

**Technology (as publicly described)**
- VisualDub synchronises lip movements and facial musculature to dubbed dialogue while preserving identity, expression and original performance; works on already-shot footage "without creating 3D models or avatars" (i.e. described as a 2D generative approach). — [Inc42](https://inc42.com/startups/how-neuralgarage-is-fixing-the-dubbing-conundrum-for-otts-like-netflix-hotstar/); [YourStory, Nov 2023](https://yourstory.com/2023/11/neuralgarage-seeks-to-remove-audio-visual-dissonance-dubbed-content)
- It does not do audio dubbing; the client supplies the dubbed track. — [launchbase.in guide](https://launchbase.in/articles/indian-ai-tools-for-dubbing-subtitles-and-voice-in-indian-languages)

**Resolution / format claims (inconsistent)**
- "Up to 2K resolution." — [Inc42](https://inc42.com/startups/how-neuralgarage-is-fixing-the-dubbing-conundrum-for-otts-like-netflix-hotstar/) (older; the search tool estimated the article at roughly early 2025)
- "High-fidelity, EXR-compatible output for cinematic workflows." — [magica.com](https://magica.com/news/neuralgarage-series-a-visualdub-drama-post-production); [Animation Xpress](https://www.animationxpress.com/latest-news/neuralgarage-raises-3m-to-take-its-ai-models-from-bollywood-to-global-screens/)
- "Supports 32-bit EXR files." — [visualdub.blog, 1 Jun 2025](https://visualdub.blog/2025/06/01/top-video-dubbing-software-for-film-studios/) (this is a vendor-affiliated blog writing a "top software" comparison; treat as marketing)
- 2026 funding coverage says it was used on *War 2* "at theatrical resolution" without a number. — [altbollywood.com](https://www.altbollywood.com/post/neuralgarage-3-million-series-a-visualdub-drama)

**Credits**
- *War 2* (Yash Raj Films; released 14 Aug 2025): full film lip-synced Hindi to Telugu; CTO quoted that it "looks like it has been originally shot in Telugu"; trade report says the Telugu version received a "straight" (non-dubbed) film certificate from the censor board. — [Analytics India Magazine](https://analyticsindiamag.com/ai-news-updates/bengaluru-based-neuralgarage-dubs-war-2-in-telugu-using-ai/); [AIM on X](https://x.com/Analyticsindiam/status/1955926493743473015)
- *Kesari Chapter 2* (Dharma Productions) and Neeraj Pandey's *Special Ops* (to adjust facial movement in censored scenes). — [Analytics India Magazine](https://analyticsindiamag.com/ai-news/neuralgarage-raises-3-million-in-series-a-to-scale-ai-models-for-film-production); [Wikipedia](https://en.wikipedia.org/wiki/NeuralGarage)

**Pricing / engagement**
- INR 2 lakh to 2.5 lakh per minute of content for advertising projects; feature-film pricing "varies." — [Inc42](https://inc42.com/startups/how-neuralgarage-is-fixing-the-dubbing-conundrum-for-otts-like-netflix-hotstar/) (older figure; may be outdated)
- Later sources: custom enterprise pricing only, no self-serve plan or public price list. — [launchbase.in guide](https://launchbase.in/articles/indian-ai-tools-for-dubbing-subtitles-and-voice-in-indian-languages)

**DRAMA (second model)**
- DRAMA is a newer model for editing facial expression and emotional delivery after filming (performance editing, not just lip sync). It is a private hosted model with usage charges and input limits, in early access via NeuralGarage's "SyncMonster" platform and listed on Hugging Face; no published benchmarks; EXR compatibility is claimed for VisualDub, not established for DRAMA. — [magica.com](https://magica.com/news/neuralgarage-series-a-visualdub-drama-post-production); [altbollywood.com](https://www.altbollywood.com/post/neuralgarage-3-million-series-a-visualdub-drama)

### Inferences
- The "straight film certificate" for *War 2* Telugu is the most commercially meaningful data point for an Indian studio: it indicates the CBFC treated a visually dubbed version as an original-language film, which changes the business case for pan-India releases.
- The 2K-vs-EXR discrepancy most likely reflects product evolution (2K working resolution in earlier coverage, EXR container support later). "EXR-compatible output" does not by itself mean the network operates in scene-linear or at full plate resolution; a face-crop generated at lower resolution and composited back into an EXR would also satisfy that phrase.
- The engagement model appears to be a managed service (send plates and dub audio, receive shots), not licensed software; no source mentions on-prem or a Nuke plugin.

### Gaps
- No source states 4K or 8K, ACES, bit depth of the working pipeline, grain handling, or turnaround times.
- No feature-film per-minute price found. No on-prem / plugin availability found.
- Whether DRAMA on Hugging Face is open weights or only a hosted demo was not established (described as private/hosted).
- The neuralgarage.com / visualdub.com vendor site was not read directly.

---

## 3. Which tool was used on Nitesh Tiwari's "Ramayana"

### Takeaway
**Confirmed by the makers:** AI was used for lip-sync only, not for voices; the cast recorded their own English dialogue; the work is attributed in press to DNEG's in-house AI (reported under the name "Brahma AI"). **Not confirmed:** any technical description, any third-party vendor, and the exact language list. **"Drama AI":** no source links a tool of that name to Ramayana; "DRAMA" is NeuralGarage's unrelated performance-editing model, and "Brahma" is the DNEG-group AI company, so "Drama AI" in this context is most likely a mishearing or conflation.

### Cited Findings
**Confirmed / on-record**
- Nitesh Tiwari: "No AI has been used in dubbing"; AI was "only used for lip syncing." — [Outlook India](https://www.outlookindia.com/art-entertainment/ramayana-nitesh-tiwari-clarifies-ai-is-used-only-for-lip-sync-not-dubbing)
- The makers denied AI dubbing around the Los Angeles world premiere. — [The Hollywood Reporter India](https://www.hollywoodreporterindia.com/features/insight/ramayana-makers-deny-ai-dubbing-as-ranbir-kapoor-sai-pallavi-yash-headline-los-angeles-world-premiere)
- Namit Malhotra at WAVES (reported 2 May 2025) described the aim of playing the film in English with lip sync, without relying on conventional dubbing or subtitles. — [Republic World](https://www.republicworld.com/entertainment/bollywood/at-waves-ramayana-makers-talk-about-overcoming-language-barriers-with-ai-not-relying-on-dubbing-or-subtitles)
- A Bollywood Hungama piece is headlined as Namit Malhotra "decod[ing] DNEG's AI-powered lip sync technology" for the English trailer (page not readable in this session). — [Bollywood Hungama](https://www.bollywoodhungama.com/news/bollywood/ramayana-english-trailer-namit-malhotra-decodes-dnegs-ai-powered-lip-sync-technology/)
- Principal cast including Ranbir Kapoor, Yash and Sai Pallavi reportedly recorded their own English dialogue; Ranbir Kapoor voices Rama in the English version. — [Gulf News](https://gulfnews.com/entertainment/ranbir-kapoors-ramayana-english-stuns-fans-with-ai-like-dubs-how-is-this-real-1.500632348); [aiworldtoday.net](https://www.aiworldtoday.net/p/brahma-ai-ramayana-explained)

**Reported (press naming, not a technical disclosure)**
- The English trailer (released 5 or 6 August 2026; sources differ) is reported to use "Brahma AI" lip-sync. — [IBTimes India](https://www.ibtimes.co.in/ramayana-english-trailer-uses-brahma-ai-lip-sync-fans-call-ranbir-kapoors-voice-most-accurate-904508); [Pragativadi](https://pragativadi.com/ramayana-english-trailer-blows-fans-away-with-mind-blowing-brahma-ai-lip-sync-technology/)
- Some outlets credit "DNEG's lip-sync tools" without naming Brahma; one (El Peruano) links the tool to Prime Focus. — [Startup Fortune](https://startupfortune.com/ramayanas-actors-never-spoke-english-on-set-but-ai-makes-it-look-like-they-did/); [El Peruano](https://elperuano.pe/noticia/309099-ramayana-del-doblaje-tradicional-a-la-inteligencia-artificial)
- Languages: one report says AI lip-sync localisation in English, Spanish and Japanese ("reportedly"); a Koimoi headline lists English, Mandarin, Japanese; a fan/news site says there are three theatrical cuts (Hindi, English international, Chinese). — [Koimoi](https://www.koimoi.com/bollywood-news/ramayana-ranbir-kapoor-yashs-big-screen-epic-getting-dubbed-in-english-mandarin-japanese-heres-what-we-know/); [ramayanmovie.com (unofficial-looking news site)](https://www.ramayanmovie.com/news/ramayana-three-theatrical-cuts-hindi-english-international-versions); [Deccan Chronicle](https://www.deccanchronicle.com/amp/tabloid/hyderabad-chronicle/ramayana-gets-different-cuts-for-global-markets-1989636)

**Unverified mechanism claims (low-quality sources)**
- One explainer says a human performer drives the basic lip movement and the AI "stitches" it onto the actor's face; another describes frame-by-frame adjustment. Neither is attributed to a named DNEG source. — [eksukoon.com](https://eksukoon.com/did-ramayana-use-ai-voices-the-lip-sync-tech-explained/); [Startup Fortune](https://startupfortune.com/ramayanas-actors-never-spoke-english-on-set-but-ai-makes-it-look-like-they-did/)

**Brahma / DNEG / Metaphysic corporate facts**
- Brahma (DNEG Group's AI/technology division) announced the acquisition of Metaphysic in February 2025 (press release dated 18 to 20 Feb 2025), structured as a merger with a post-transaction Brahma valuation of US$1.43 billion; price undisclosed; UASG and DNEG Group to invest a further $25M. — [DNEG](https://www.dneg.com/news/brahma-announces-the-acquisition-of-metaphysic); [The Hollywood Reporter](https://www.hollywoodreporter.com/business/business-news/dune-vfx-house-dneg-metaphysic-1236139874/); [AWN](https://awn.com/news/dnegs-brahma-division-acquires-ai-tech-company-metaphysic)
- Brahma's planned product suite combines Ziva (digital humans/character simulation), Metaphysic's AI technology, and the CLEAR AI platform from Prime Focus Technologies. — [IBC](https://ibc.org/artificial-intelligence/news/dneg-group's-brahma-acquires-ai-developer-metaphysic/21676); [Animation Magazine](https://animationmagazine.net/2025/02/dnegs-brahma-acquiring-ai-tech-developer-metaphysic)
- Metaphysic is the company behind the de-aging of Tom Hanks and Robin Wright in *Here*. — [Cartoon Brew](https://cartoonbrew.com/business/dneg-acquires-metaphysic-firm-responsible-for-ai-de-aging-in-here-245908.html)
- A secondary explainer titles Brahma "the $2B company behind Ramayana's AI lip-sync"; that valuation figure differs from the $1.43B in the Feb 2025 announcement and was not corroborated. — [aiworldtoday.net](https://www.aiworldtoday.net/p/brahma-ai-ramayana-explained)
- Controversy coverage of the film's AI use, including a Namit Malhotra interview. — [CinemaBlend](https://www.cinemablend.com/movies/ramayana-under-fire-use-ai-whats-going-on-namit-malhotra-interview); CNN-syndicated feature dated 9 Nov 2026 on the film's roughly $500M budget — [KRDO/CNN](https://krdo.com/entertainment/cnn-style/2026/11/09/the-500-million-gamble-to-make-indias-ramayana-a-global-phenomenon/)

### Inferences
- The Ramayana lip-sync is best read as an in-house DNEG/Brahma pipeline, plausibly built on Metaphysic's neural face-performance technology (the same lineage used for *Here*), executed inside DNEG's normal VFX pipeline. That would imply EXR/ACES-native delivery because it is a VFX-house shot pipeline rather than a SaaS product, but **no source states this**.
- It is not a product an outside Indian studio can currently buy off the shelf: no source found describes Brahma offering lip-sync as a standalone commercial service with pricing.
- "Drama AI" is most likely a conflation of "Brahma AI" (Ramayana) with NeuralGarage's "DRAMA" (see section 2). No evidence NeuralGarage worked on Ramayana.
- A search summary relayed a Malhotra quote "There is no AI whatsoever" about the English work, which would contradict Tiwari; the summary itself flagged it as ambiguous, most likely referring to voices. Do not use it without reading the original.

### Gaps
- No technical disclosure (architecture, per-actor training, resolution, colour pipeline, shot counts, cost) from DNEG, Brahma or Metaphysic about Ramayana was found.
- Malhotra's own explanation in the Bollywood Hungama piece could not be read.
- Final language list and which versions were actually released with visual dubbing are not pinned down.
- No fxguide / befores & afters / VFX Voice technical coverage of the Ramayana lip-sync surfaced in searches.

---

## 4. Other players, and who accepts EXR / scene-linear in and returns EXR

### Takeaway
Among everyone surveyed, only Flawless (self-serve, vendor claim), sync.so "studios" (managed service tier, vendor claim) and NeuralGarage (vendor claim, inconsistent) say they deliver EXR; LipDub AI's own help centre explicitly says EXR image sequences are **not** supported and that face crops pass through an 8-bit stage. No source found for EXR support in any consumer-tier tool, and no source describes a Nuke-plugin lip-sync product.

### Cited Findings
**EXR / colour-pipeline comparison (all vendor-stated)**

| Vendor | EXR in/out | Colour / bit depth stated | Max res stated | Delivery | Source |
|---|---|---|---|---|---|
| Flawless DeepEditor/TrueSync | EXR in; 16-bit EXR out + VFX turnover package | OCIO; 16-bit | 8192x8192 or 8192x4608 (conflict) | Self-serve tokens + enterprise; via Pixelogic/Deluxe for localisation | [Flawless](https://flawlessai.com/product?hsLang=en); [aggregator](https://www.challengingvoice.com/tools/flawless-ai/) |
| sync.so (studios tier) | OpenEXR sequences listed; "raw, uncompressed EXRs" delivery | ACES, HDR10, Rec.709; "up to 4k 16-bit HDR"; ProRes 4444 XQ/4444/422 | UHD and 4K DCI | Managed service on top of API models | [sync.so/studios](https://sync.so/studios); [sync.so/vision](https://sync.so/vision) |
| NeuralGarage VisualDub | "EXR-compatible output"; "32-bit EXR" (vendor blog) | not stated | "up to 2K" (older) / "theatrical resolution" | Enterprise service, custom pricing | [magica.com](https://magica.com/news/neuralgarage-series-a-visualdub-drama-post-production); [Inc42](https://inc42.com/startups/how-neuralgarage-is-fixing-the-dubbing-conundrum-for-otts-like-netflix-hotstar/) |
| LipDub AI | **Not supported** (image sequences such as EXR must be converted) | sRGB / Rec.709 recommended; HDR/Rec.2020/Rec.2100 "may be accepted" without colour-match guarantee; face crops converted to 8-bit and back | SD to 4K | SaaS + API + enterprise | [LipDub help: formats](https://help.lipdub.ai/helpcenter/supported-video-formats-and-file-specifications); [LipDub help: prepare content](https://help.lipdub.ai/en/article/prepare-your-content) |
| DNEG / Brahma | not disclosed | not disclosed | not disclosed | In-house on DNEG shows | see section 3 |

**LipDub AI (MARZ lineage)**
- Built by MARZ (Monsters Aliens Robots Zombies), a Toronto VFX studio that earlier launched Vanity AI (de-aging/cosmetic VFX, Jan 2023); LipDub AI unveiled 15 Aug 2023, beta for professional creators 21 Feb 2024; it had been used in-house for MARZ's VFX clients first. — [BusinessWire, Aug 2023](https://www.businesswire.com/news/home/20230815078350/en/MARZ-Unveils-LipDub-AI-to-Eliminate-Mismatched-Lip-Syncing-of-Dubbed-Content-for-Global-Distribution/); [BusinessWire, Feb 2024](https://businesswire.com/news/home/20240221407347/en/MARZ-Releases-LipDub-AI-Beta-for-Professional-Creators-to-Effortlessly-Dub-and-Lip-Sync-Video-to-Any-Language-in-Minutes-at-Hollywood-Standards); [BusinessWire Vanity AI](https://www.businesswire.com/news/home/20230119005265/en/MARZ-Unveils-Vanity-AI-VFX-Solution-for-Hollywood); [Fast Company](https://www.fastcompany.com/90981017/ai-dubbing-film-television-marz)
- Accepted: MOV/MP4; H.264 and ProRes 422, 422 HQ, 4444, 4444 XQ; SD through 4K. Not supported: image sequences such as EXR, interlaced, anamorphic, variable frame rate. — [LipDub help: formats](https://help.lipdub.ai/helpcenter/supported-video-formats-and-file-specifications)
- Per-speaker training: supplemental training footage should match source specs (frame rate, colour space, grading, resolution, codec). — [LipDub help: prepare content](https://help.lipdub.ai/en/article/prepare-your-content)
- The two help pages disagree on the internal round trip: one says face crops go to 8-bit and back to 10-bit, the other 8-bit and back to 32-bit. Either way an 8-bit stage is documented. — same two help pages
- Pricing (third-party, conflicting, unverified): Creator $249/month for 250 credits, Pro $399/month for 400 credits (about 130 minutes HD), Enterprise quote-based with API and SSO; another site lists Pro at $25/month; G2 says no pricing provided. — [beyond-the-ai.com](https://www.beyond-the-ai.com/tools/lipdub-ai); [stork.ai](https://www.stork.ai/en/lipdub-ai); [G2](https://www.g2.com/products/lipdub-ai/pricing)
- Client logos (Disney, Marvel, Netflix, Lionsgate, Amazon, Paramount, HBO) appear on marketing pages; these are self-reported and may be MARZ VFX clients rather than LipDub dubbing clients. No feature-film dubbing case study found. — [trylipdubai.com (marketing page of uncertain officialness)](https://trylipdubai.com/)

**Sync Labs / sync.so**
- Official API pricing: lipsync-2-pro $0.08325/sec and react-1 $0.16675/sec at 25 fps; billing docs give lipsync-2-pro a range of $0.067 to $0.083/sec. — [sync.so pricing](https://sync.so/pricing); [sync.so billing docs](https://sync.so/docs/product/billing)
- lipsync-2-pro is stated to support 4K; no separate 4K price found. — [sync.so model docs](https://sync.so/docs/models/lipsync)
- Resellers: fal lists lipsync-2-pro at $5/min; Runware $0.0733/sec. react-1 inputs include video, audio, an emotion parameter and a model_mode. — [fal](https://fal.ai/models/fal-ai/sync-lipsync/v2/pro); [Runware](https://runware.ai/models/sync-lipsync-2-pro); [fal react-1](https://fal.ai/models/fal-ai/sync-lipsync/react-1/llms.txt)
- Studios tier: places the work either pre-grade/post-VFX before the DI, or post-DI on a finished master; review in rounds (visual dubbing pass, then near-final proxy render for QC, then "lossless, frame-accurate" final); site FAQ says super-resolution is applied to the generated lip region; for "absolute perfection" clients are told to work directly with the team. — [sync.so/studios](https://sync.so/studios); [ai.sync.so](https://ai.sync.so/high-res-production-optimized)
- Y Combinator company; zero-shot models (no per-actor training) is the positioning. — [YC launch](https://www.ycombinator.com/launches/NBu-sync-we-built-the-most-natural-lipsync-model-in-the-world-again)

**Pinscreen (Hao Li)**
- LA-based technology company and VFX studio with an Abu Dhabi branch; claims to be first to demonstrate AI lip sync for a complete feature film (film not named in results). In 2022 it developed neural rendering for performance-driven lip sync in film localisation, matching English-language footage to German and Polish voice acting. VFX credits (*Slumberland*, *Fallout*) are for facial reenactment/de-aging, not dubbing. Works as a service studio. — [Wikipedia: Hao Li](https://www.wikipedia.org/wiki/Hao_Li); [Crunchbase](https://crunchbase.com/organization/pinscreen)

**Metaphysic** — now part of Brahma (see section 3); known for *Here* de-aging. — [Cartoon Brew](https://cartoonbrew.com/business/dneg-acquires-metaphysic-firm-responsible-for-ai-de-aging-in-here-245908.html)

**Deepdub** — Tel Aviv, founded 2019 by Nir and Ofir Krakowski; primarily audio (voice) dubbing that tries to match the lip movement of the source through script/timing adaptation, plugging into post systems; as of 2022 it had not been publicly used on a mainstream film or series (dated). — [GamesBeat](https://gamesbeat.com/deepdub-uses-ai-to-localize-dubbing-for-foreign-language-films/); [Yahoo/TheWrap 2022](https://www.yahoo.com/entertainment/startup-dubbing-tech-aims-emulate-160033252.html)

**Foundry Nuke / CopyCat and in-house ML at VFX houses**
- CopyCat lets artists train small supervised networks in Nuke from a handful of before/after frames and apply them across shots via the Inference node; this is a generic image-to-image tool, not a lip-sync product. — [Foundry: CopyCat](https://www.foundry.com/insights/film-tv/copycat-machine-learning-nuke); [fxguide](https://www.fxguide.com/?p=281485)
- Foundry's ML overview describes same-face replacement as "a great method for dubbing" and traces it to CannyAI's video dialogue replacement. — [Foundry: ML for artists](https://www.foundry.com/insights/machine-learning/for-artists)
- Rising Sun Pictures' Revize toolset (in-house ML used with Nuke) has been used for face replacement, facial performance modification, de-aging and body replacement. — [fxguide: RSP Revize](https://www.fxguide.com/?p=406289)

**Open-source reference points mentioned in 2026 roundups**
- LatentSync 1.6 (Apache 2.0) is cited as the self-hosted option for replacement-audio lip sync. — [fuser.studio roundup](https://fuser.studio/articles/best-ai-lip-sync-tools)
- A November 2026 arXiv paper, "VidDub: Replacement-Aware Supervision for Two-Step Video Dubbing," surfaced in results (not read). — [arXiv 2611.03404](https://arxiv.org/pdf/2611.03404)

**Runway** — Act-One / Act-Two are performance-transfer tools listed alongside lip-sync features in 2026 roundups; nothing found on EXR. — [flick.art roundup](https://flick.art/blog/best-lip-sync-ai)

### Inferences
- Three delivery archetypes exist: (a) self-serve SaaS with a finishing export (Flawless), (b) API model plus white-glove "studios" service wrapping it for EXR delivery (sync.so), (c) VFX-house-style managed service (NeuralGarage, Pinscreen, DNEG/Brahma, MARZ). None is sold as an on-prem licence or Nuke plugin in any source found.
- LipDub's documented 8-bit face-crop stage, and sync.so's disclosed super-resolution of the lip region, both imply that the generative core of these systems runs at limited resolution and bit depth in a display-referred space, with EXR handled by a wrap-around conversion and composite. This is the key design insight for an in-house build: the vendor "EXR support" is very likely a compositing wrapper (linearise or tone-map in, generate a face patch, invert the transform, composite only the mouth region back over the untouched scene-linear plate) rather than a float-native network.
- The Foundry/RSP material suggests the realistic in-house route at a VFX facility is per-actor/per-show trained models inside the comp pipeline, with open models (for example LatentSync) as the generative starting point.

### Gaps
- **No sources retrieved** for: Deep Voodoo, Respeecher film credits (audio side), HeyGen, Rask, ElevenLabs dubbing, Adobe (Firefly/Premiere lip-sync or translate), Wonder Dynamics / Autodesk Flow Studio, DaVinci Resolve lip-sync features. Searches combining these returned only generic roundups. They are not profiled here rather than filled from memory.
- No source describes a concrete CopyCat lip-sync workflow.
- sync.so and Flawless EXR claims are marketing copy; no independent test (fxguide, befores & afters, VFX Voice) of any vendor's EXR round trip was found.
- Pinscreen's "complete feature film" title was not identified.
- No film credits found for sync.so or LipDub AI on theatrical features.

---

## 5. Grading latitude, grain, HDR; turnaround; per-minute and per-shot pricing

### Takeaway
Public statements on latitude/grain/HDR are thin and entirely vendor-authored; the only concrete, checkable statements are LipDub's admission of an 8-bit crop stage with no HDR colour guarantee, sync.so's pre-DI/post-DI placement and lip-region super-resolution, and Flawless's 16-bit EXR + OCIO claim. Published prices span three orders of magnitude: about $5/min (sync API) to about INR 2 to 2.5 lakh/min (NeuralGarage ads) to $2,000 per face per shot (Flawless theatrical, unverified).

### Cited Findings
- LipDub: HDR / Rec.2020 / Rec.2100 footage "may be accepted" but output colour match is not guaranteed; SDR sRGB or Rec.709 recommended; face crops pass through 8-bit; all footage including training footage should share colour space and grading. — [LipDub help: formats](https://help.lipdub.ai/helpcenter/supported-video-formats-and-file-specifications); [LipDub help: prepare content](https://help.lipdub.ai/en/article/prepare-your-content)
- LipDub marketing says both ungraded and graded footage up to 4K are accepted, while a review lists "only supports sRGB, Rec709 colorspaces" as a con. — [stork.ai](https://www.stork.ai/en/lipdub-ai); [dreamina/CapCut explainer](https://dreamina.capcut.com/resource/lipdub-ai)
- sync.so: supports "professional codecs up to 4k 16-bit HDR", ProRes 4444 XQ or uncompressed EXR delivery, ACES and HDR10 listed; insertion points pre-grade/post-VFX or post-DI; super-resolution applied to generated lip region. — [sync.so/vision](https://sync.so/vision); [sync.so/studios](https://sync.so/studios)
- Flawless: 16-bit EXR export, OCIO, VFX turnover package. — [Flawless product page](https://flawlessai.com/product?hsLang=en)

**Price points gathered (see sections above for caveats)**

| Vendor | Unit | Price | Status | Source |
|---|---|---|---|---|
| sync.so lipsync-2-pro | per second @25 fps | $0.08325 (about $5.00/min by my arithmetic: 60 x 0.08325) | official list | [sync.so pricing](https://sync.so/pricing) |
| sync.so react-1 | per second @25 fps | $0.16675 (about $10.00/min) | official list | [sync.so pricing](https://sync.so/pricing) |
| LipDub AI Pro | subscription | $399/month, 400 credits (about 130 min HD) | third-party, conflicting | [stork.ai](https://www.stork.ai/en/lipdub-ai) |
| NeuralGarage (ads) | per minute | INR 2 to 2.5 lakh | older press figure | [Inc42](https://inc42.com/startups/how-neuralgarage-is-fixing-the-dubbing-conundrum-for-otts-like-netflix-hotstar/) |
| Flawless Final token | per face per shot | $350 regional/ads; $875 worldwide streaming; $2,000 worldwide theatrical | third-party, conflicting | [challengingvoice.com](https://www.challengingvoice.com/tools/flawless-ai/) |
| Flawless Draft token | per face per shot | $30 (non-commercial offline) | third-party | [comparebestai.com](https://comparebestai.com/tools/flawless-ai) |

### Inferences
- The sync.so API figure is raw model inference on compressed video; the studios/EXR service is quote-based and will not be $5/min. The gap between about $5/min API and lakh-per-minute service pricing is the labour of QC, shot fixes, compositing and colour round-tripping, which is where an in-house team's cost will also sit.
- No vendor publicly claims the neural network itself preserves scene-linear highlights or camera grain. The safe engineering reading is that latitude and grain are preserved by restricting the change to a matte around the mouth/jaw and re-applying grain in comp, not by the model.

### Gaps
- No public vendor statement specifically about grain management (degrain/regrain), highlight values above 1.0, or camera-log handling was found for any vendor.
- No turnaround figures (per shot, per reel, per feature) found for any vendor. The *War 2* and *Watch the Skies* schedules were not reported in results.
- No feature-film per-minute rate found for NeuralGarage, sync.so studios, LipDub enterprise, Pinscreen or Brahma.

---

## 6. Legal / union context (SAG-AFTRA; India)

### Takeaway
Under the 2023 SAG-AFTRA TV/Theatrical agreement, digital alteration of a performance needs informed consent, but dubbing and foreign-language lip adjustment were carved out; secondary reporting on the 2026 agreement says that carve-out is being closed (per-language consent for replica-based dubbing, reportedly for pictures starting photography on or after 1 July 2027), which needs checking against the contract text. In India there is no statute; protection comes from a fast-growing line of High Court interim injunctions treating voice, image and likeness as protectable personality rights against AI misuse, which makes written, language-specific consent from performers the practical requirement.

### Cited Findings
**SAG-AFTRA 2023 TV/Theatrical**
- Producers must obtain informed consent before digitally altering a performance, with limited carve-outs; the consent must include a "reasonably specific" description; estates consent for deceased performers; consent is per use and cannot be exceeded. — [SAG-AFTRA Digital Replicas guide (PDF)](https://sagaftra.org/files/sa_documents/DigitalReplicas.pdf); [SAG-AFTRA Contract Bulletin: A.I. Consent (PDF)](https://www.sagaftra.org/files/sa_documents/Contract%20Bulletin%20-%20A.I.%20Consent.pdf)
- If a background actor's lip or facial movements are altered to make it look like they are speaking and dialogue is added, they are upgraded to day performer. — [SAG-AFTRA Digital Replicas guide (PDF)](https://sagaftra.org/files/sa_documents/DigitalReplicas.pdf)
- SAG-AFTRA's own AI FAQ includes the question of why dubbing was excluded from the informed-consent requirement (confirming the exclusion exists; the answer text was not retrieved). — [SAG-AFTRA AI FAQs (PDF)](https://www.sagaftra.org/files/sa_documents/AIFAQs.pdf)
- The Authors Guild summary notes exceptions to consent for post-production alterations, dubbing and foreign-language adjustments. — [Authors Guild](https://authorsguild.org/news/sag-aftra-agreement-establishes-important-ai-safeguards/)
- One secondary guide states the 2023 contract permits adjusting lip and facial movements to match a foreign language as standard dubbing practice without additional consent. — [ohear.ai guide](https://ohear.ai/guides/ai-dubbing-consent)

**SAG-AFTRA 2026 (secondary sources only; verify against ratified text)**
- The 2026 TV/Theatrical deal is reported as ratified, with AI rules rolling out. — [Metapress](https://metapress.com/sag-aftra-2026-contract-ratified-ai-rules-rolling-out-on-sets/)
- Commentary says the 2026 deal ends the dubbing exception: using a replica to render a performance in another language requires separate consent, tracked per language, applying to pictures whose principal photography begins on or after 1 July 2027. — [imagevault.ai guide](https://imagevault.ai/guides/sag-aftra-2026-ai-terms); [ohear.ai guide](https://ohear.ai/guides/ai-dubbing-consent); [Substack commentary](https://nicowan.substack.com/p/the-contract-you-vote-on-but-never)
- The 2026 TV animation contracts (term 1 July 2026 to 30 June 2030) reportedly require specific consent to use a digital replica to dub a performance into another language. — [Slator](https://slator.com/sag-aftra-requires-ai-dubbing-consent/); [Voice Over Herald](https://www.voiceoverherald.com/sag-aftra-ratifies-tv-animation-contracts-ai-replica-dubbing-consent/)

**India: personality rights**
- *Anil Kapoor v. Simply Life India* (Delhi HC, CS(COMM) 652/2023): interim order of 20 September 2023 restraining misuse of his name, image, voice and persona for commercial gain, expressly noting generative AI/ML misuse. — [Delhi High Court order](https://delhihighcourt.nic.in/app/downloadOrderbByDate/CS%28COMM%29/652/2023/20-09-2023); [LiveLaw](https://www.livelaw.in/top-stories/delhi-high-court-anil-kapoor-voice-image-misuse-personality-rights-238217); [SFLC.in](https://sflc.in/?p=10610)
- *Arijit Singh v. Codible Ventures LLP* (Bombay HC, ad-interim order 26 July 2024, Justice R.I. Chagla): AI voice-cloning tools restrained; name, voice, image, likeness, vocal style and mannerisms held protectable; cited the Anil Kapoor order. — [Columbia Global Freedom of Expression](https://globalfreedomofexpression.columbia.edu/cases/singh-v-codible-ventures/); [SpicyIP](https://spicyip.com/2024/08/synthetic-singers-and-voice-theft-bomhc-protects-arijit-singhs-personality-rights-part-i.html); [WIPO Magazine](https://www.wipo.int/en/web/wipo-magazine/articles/ai-voice-cloning-how-a-bollywood-veteran-set-a-legal-precedent-73631)
- 2025 to 2026: a steady run of Delhi HC orders against AI deepfakes, including Ankur Warikoo (26 May 2025), Akira Nandan (reported Feb 2026), Arjun Kapoor (reported May 2026), Jubin Nautiyal, Sonakshi Sinha, Yuvraj Singh; the court has observed personality rights are not restricted to celebrities, and granted a permanent injunction to cardiologist Dr Devi Prasad Shetty (2026 DHC 8897). — [LiveLaw: Arjun Kapoor](https://www.livelaw.in/amp/high-court/delhi-high-court/arjun-kapoors-personality-rights-protected-532729); [SCC Online: Akira Nandan](https://www.scconline.com/blog/post/2026/02/03/del-hc-protects-telugu-actor-akira-nandans-personality-rights/); [Verdictum: Devi Shetty](https://www.verdictum.in/delhi-high-court/dr-devi-prasad-shetty-and-another-v-medicine-me-and-others-2026dhc8897-1623616); [Gujarat Samachar](https://english.gujaratsamachar.com/news/science-technology/delhi-hc-steps-up-protection-of-personality-rights-amid-rise-in-ai-misuse-deepfakes-31096654934.html); [Open Magazine: Yuvraj Singh](https://openthemagazine.com/india/delhi-hc-shields-yuvraj-singh-from-ai-deepfakes-fake-posts-and-unauthorised-merchandise)

### Inferences
- All the Indian orders found concern **unauthorised third-party** misuse; none concerns a producer altering its own contracted actor's lips for an authorised dub. But they establish voice and likeness as enforceable rights, so a studio offering visual dubbing should get explicit contractual consent covering facial alteration, per language, plus the dub-voice artist's consent, and should contract with clients for warranties that such consents exist.
- Work for US studios with SAG-AFTRA performers will, if the 2026 reporting is accurate, need per-language consent records for productions starting photography from 1 July 2027; a consent-tracking field per actor per language in the shot database is a cheap pipeline feature to build now.
- Many of the Anil Kapoor / Arijit Singh rulings are interim orders, not final judgments; the law is developing rather than settled.

### Gaps
- The exact 2023 MOA clause text for the dubbing exception, and the ratified 2026 clause and effective date, were not read from primary documents; the 2026 details come from vendor guides and a Substack.
- No Indian statute, CBFC rule, or Indian trade-body (for example FWICE, voice-artist associations) policy on AI lip-sync was found. No Indian case on authorised visual dubbing was found.
- Aishwarya Rai / Abhishek Bachchan and other 2025 celebrity orders were not retrieved in results and are not cited.
- No information found on consent practice actually used on *War 2* or *Ramayana*.
