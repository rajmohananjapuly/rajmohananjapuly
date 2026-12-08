# Creativeland Studios Entertainment LLP

An interactive 3D website for the studio, built from its motion logo. The logo
film plays as the opening, then hands over to the same place in 3D: a sunlit
valley with a temple hill carrying the gold wordmark. Each division is a
pavilion on the ring road around the hill.

| Place | Division |
| --- | --- |
| The Stage | Film Production |
| The Globe | Film Distribution |
| The Banner Walk | Film Marketing |
| The Amphitheatre | Preview Theatre (the Krishnavataram trailer plays on its screen, with a sound button in the panel) |
| The Temple | The Vision: a note on the founder, Sajan Raj Kurup (a draft from public press coverage, to be approved) |
| The Spire | Syndication |
| The Workshops | Studio Services |
| The Gate | Contact |

## Run it

It is a static site with no build step. Serve the folder with any web server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Edit

- Copy and contact details: `index.html` (each division is an `<article>`)
- Brand colours: `js/theme.js` and the variables at the top of `css/style.css`
- The 3D places: `js/world.js`
- Music: `js/music.js` makes the ambient score in the browser (a slow alaap in raga Bhoopali with no beat: tanpura drone, low strings, a sliding bansuri, a sarod that answers, swarmandal ripples and a distant deep drum, all original); there is no audio file. It starts when the visitor enters and has an on/off button in the top bar
- Marketing posters: `media/poster-1.jpg` to `poster-3.jpg`, listed in `js/theme.js` (currently made from trailer stills and the title card)
- Lamp brightness after dark: `GLOW` and `LIGHT` at the top of `js/sky.js`
- Sky and time of day: `js/sky.js`. Each stop has an hour between 0 (dawn) and 1 (night), set in the `HOURS` table in `js/world.js`; lamps, stars, constellations and the comet follow it
- Rollingstone Recording Studio: the `#recording` article in `index.html` and the "recording studio" block in `js/world.js` (copy is a draft)
- Camera, travel and controls: `js/main.js`
- Logo film: `media/logo.mp4` (1920 wide, letterbox cropped from the 4K master) and `media/logo-poster.jpg`
- Theatre film: `media/trailer.mp4` (1280 wide, about 16 MB) and `media/trailer-poster.jpg`; paths and title are in `js/theme.js`
- People, mist, clouds, light shafts, grass and flags are all built in `js/world.js`; the walkers are in the "people exploring the valley" block

`vendor/three.bundle.js` is three.js 0.187 with its bloom passes and text
geometry, bundled with esbuild. `fonts/anton.typeface.json` is the Anton
typeface (OFL) converted for the 3D lettering.

## Materials

`js/finish.js` runs once after the valley is built and sets the finish of every surface: carved stone, worn paving that catches the sky, metal gold, matte leaves and cloth.

## Light

The sun's shadow map follows what the camera looks at, so shadows stay sharp close up. A contact-shadow pass (ambient occlusion) darkens corners and the ground under things; it is skipped on touch devices and switches itself off if the first frames are slow. Add `?noao` to the address to turn it off.

## Version 2 and the content editor

This folder is version 2. Version 1 is `../creativeland-studios` and is not changed any more.

Every word on the site lives in `content.json`. `js/content.js` fills the page from it at start-up. When the page is open inside Claude it also reads the saved copy from the page's shared store, and an "Edit content" button opens the editor (`js/admin.js`): type, see it on the site at once, Save. Only the page's owner and editors can save. Outside Claude, add `?edit` to the address to use the editor with its Download button, then replace `content.json` with the downloaded file.
