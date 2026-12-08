# Rajmohan Anjapuly portfolio: design rules

Read this before changing or adding anything on the site. It records the choices already made, so new work stays in one style.

## The idea

A dark screening room. Near-black ground, warm paper-white type, tungsten amber for action. One strip of film runs through the page: the title card is a frame of it, and the lead film is the next frame.

The genre is **atmosphere**: dark palette, large imagery, slow motion, little text. The site is not a dashboard and not a brochure.

## Positioning

AI Director first. The name carries one role, "AI Director", in the header, on the title card, in the page title and on the share image. Producing and post production are the craft behind it, never an equal billing.

The page runs in that order: lead film (an AI film), AI films, case studies with the AI film first, the numbers, then the film and campaign work, credits, experience, services and contact.

## The one material

The amber film negative with perforations belongs to this site. Use it for anything that stands for the site as a whole:

- the title card
- the share image (`og.jpg`)
- the reel mark in the header, favicon and app icons

Do not invent a second motif (clapperboards, lens flares, gradients in new colours).

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#0a0a0b` | page ground |
| `--bg-2` | `#0f0f11` | raised ground |
| `--card` | `#151517` | cards |
| `--card-2` | `#1c1c1f` | controls inside cards |
| `--fg` | `#f4f2ee` | main text |
| `--fg-2` | `#b8b4ad` | secondary text |
| `--fg-3` | `#7d7a74` | captions and metadata |
| `--accent` | `#f2a93b` | action: buttons, links, the current item |
| `--signal` | `#62c7d9` | the AI thread only |
| negative ink | `#1c0d04` on amber | title card type |
| negative accent | `#12358f` | title card eyebrow |

Rules:

- Colour carries meaning. Amber means "you can act on this". Cyan means "this is AI work". Everything else stays neutral.
- No purple, indigo or violet anywhere.
- The call sheet is the only light surface (paper `#f6f0e2`, pen ink, a red date stamp).

## Type

Three families, no more.

| Role | Family | Notes |
| --- | --- | --- |
| Everything | Inter | body 400 to 600 |
| Headings | Inter Tight | Inter's display cut, 700, tracking -0.035em to -0.05em |
| The name | Limelight | only "Rajmohan Anjapuly" on the title card and share image |
| Technical labels | system monospace | timecodes, slates, edge print |

- Small caps labels: Inter 600 to 700, uppercase, tracking 0.12em to 0.34em.
- Nothing readable under 11px.
- Do not add serif, script or handwriting faces.

## Shape and space

- Corner radius: 24px for cards and panels (`--r`), 14px for small surfaces (`--r-sm`), full pill for buttons and chips.
- Page gutter: 16px minimum on phones.
- Tap targets: 44px minimum on touch screens, 24px for mouse-only controls.
- One job per section. If a section needs a second heading, it is two sections.

## Motion

- One easing curve everywhere: `cubic-bezier(.22,1,.36,1)`. Things arrive and settle; nothing bounces or loops for decoration.
- Typical durations: 0.4s to 0.6s for controls, up to 1.4s for images.
- Honour `prefers-reduced-motion`: the opening does not play and the page starts on the title card.
- Phones keep stills. Silent in-place players run on hover only.

The loud moments are the opening and "Print it". Keep everything else calm so they stay special.

## Sound

- Off until the visitor presses Sound in the opening. Browsers allow no sound before a tap, and nobody should be surprised by one. The choice is remembered.
- Only the opening has sound: a projector tied to the speed of the film, dust crackle, and a slow chord with a few music-box notes on a slightly unsteady pitch. It fades out as the opening leaves the screen and stops while a film on the page plays.
- It is made in the browser, with no audio files. Three one-off sounds: the lamp striking, the frame settling, and "Print it".

## Voice

First person, plain, specific. Written the way Rajmohan would say it across a table.

- Say what the job was and what he did: "I was the cinematographer."
- Numbers come with a sentence saying what they meant.
- No superlatives, no agency filler ("passionate", "storyteller", "seamless").
- Film words are welcome where they are literal: reel, print, call sheet, wrap.

## Facts

- Every claim comes from the résumé, IMDb, the client's own material or public release coverage. If it cannot be sourced, leave it out.
- AI-generated images never stand in as stills from real client work.
- Years: use the release year for a title and the date range for a job.

## States to design every time

- **Empty:** a filter with nothing in it says so and offers "Show everything".
- **Unavailable:** a film that has gone private shows "Not public right now" and sends the visitor to the contact section.
- **Done:** after the call sheet is sent, the note reads "That's a wrap" and says what to do if the email app did not open.
- **Loading or blocked:** an image always has a source and alt text; a missing thumbnail falls back to the title plate.

## Technical notes

- The site is one file: `site/index.html`. Images live in `site/media`.
- Thumbnails: 1280×720 WebP in `site/media/thumbs`, listed in `LOCAL_THUMBS`.
- The share image, canonical link and sitemap carry the site address. Change all three when the domain changes.
- Bump the cache name in `site/sw.js` whenever a file in `media` or `icons` is replaced under the same name.
