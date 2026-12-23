# Version 2 world: decisions and notes

Working notes for the valley. The owner approves one item at a time.

## Decisions (approved by the owner)

- Layout: the valley master plan in `index.html`. Temple hill with the gold logo in the centre (a landmark, not a stop), nine stops on a winding loop road, river on the east side, snow-capped mountains to the north, lotus ponds, a natural feel and not a perfect circle.
- Each stop uses the main symbol of its monument, not the whole building (stop 5, Khajuraho, is the exception: the owner asked for the full long temple).
- Carving is pattern only: no deities, no human figures, no animals, no statues.
- Close views: stills first; video clips only where a stop deserves one.
- The logo is a built structure, not lettering on a wall: giant freestanding letters of weathered grey stone on a terrace of the temple hill (owner's decision). The owner allowed the real logo file to be sent to the image generator for this; every render is checked against the file. Other lettering is still never generated.
- Look: cinematic film still, not painterly. Stills are made at the generator's high quality setting, 2k (2 credits each); the first nine stop stills were made at the low setting and are to be remade.

- Draft block-out (`draft.html`, `js/draft.js`): layout approved by the owner. Positions, sizes and stone colours in it are the base for the real build. The Konark wheel is about 20 m there (enlarged from 12 m so it reads from the overview).

## One look for every still and model (owner's instruction)

Every still, and later every model and close view, must look like the same film shot in the same valley on the same evening.

- Look reference: the approved temple hill plate (generator job `0ed25280-00f1-4ea8-9665-ec75304bd465`, no lettering) is attached to every generation as a reference for light, grade and weathering only.
- Light: low golden-hour sun from the left, long shadows, light raking across carving, thin mist with light rays, soft haze on the distance.
- Camera: film still, 35mm anamorphic, three-quarter view from slightly below eye level, subtle grain, natural grade (not orange, not saturated).
- Texture: real quarried stone with lichen, moss, cracks, rain stains, chipped and worn edges, grass between pale paving stones. Each stop keeps its own stone colour from the stops table; the weathering is the same everywhere.
- Setting: the same deodar and sal trees, pale stone road with small stone lamps, lotus ponds, snow mountains to the north.
- Never: figures, deities, animals, statues, lettering, painterly or illustrated rendering.
- Check each new still side by side with the hill and the stills already approved before showing it.

## Stops and symbols

| # | Stop | From | Symbol | Status |
|---|---|---|---|---|
| 1 | Film Production | Konark Sun Temple, Odisha | The giant stone wheel (sundial) | Approved, cinematic remake |
| 2 | Film Distribution | Brihadisvara, Thanjavur | The tower alone, with its rounded capstone | Approved, cinematic remake |
| 3 | Film Marketing | Shore Temple, Mahabalipuram | Twin towers at the river's edge | Approved, cinematic remake |
| 4 | Preview Theatre | Rani ki Vav, Gujarat | A semicircular amphitheatre of stepped tiers, with a wide screen set in a long carved pavilion | Approved, cinematic remake |
| 5 | Syndication | Khajuraho, Madhya Pradesh | The whole long temple: porch, two halls and the clustered spire | Approved, cinematic remake |
| 6 | Studio Services | Hoysala, Belur and Halebidu | Lathe-turned pillars on a star-shaped platform | Approved, cinematic remake |
| 7 | Rollingstone Recording Studio | Vittala Temple, Hampi | The stone chariot with musical pillars | Approved, cinematic remake |
| 8 | Founder's Vision | Koothambalam, Kerala | The sweeping tiled roof over one brass lamp | Approved, cinematic remake |
| 9 | Contact | Kakatiya Kala Thoranam, Warangal | The gateway | Approved, cinematic remake |

Approved reference stills are in `symbols/`. The centre landmark is `symbols/0-centre-temple-hill-logo.jpg` (approved, grey stone letters).

## Fixes to apply when each 3D model is made

1. Konark wheel
   - Cinematic remake approved: dark grey-brown weathered stone (owner accepted this over true near-black), set in a carved cradle with two piers and steps. Follow the still.
2. Thanjavur tower
   - Keep it the tallest stop (about 50 m in the valley).
   - Capstone slightly larger and stone-coloured, not gold; only the finial is gold.
   - Cinematic remake approved: three-quarter view, stone capstone with a small gold finial, golden sandstone tone in the evening light, by the river. The model needs all four faces.
3. Mahabalipuram towers
   - Cinematic remake approved: pale weather-worn stone (buff in the evening light), softened carving, steps into the river, lotus by the bank. Follow the still.
   - The blank stone-framed wall beside the towers carries the studio's posters in the build.

4. Preview Theatre amphitheatre
   - Semicircular, at ground level (the owner's change from the sunken stepwell); the carved pavilion carries the Rani ki Vav character.
   - Wide panoramic screen; the trailer plays on it.
   - Make the projector's plinth smaller.
   - Cinematic remake approved: semicircular tiers, wide blank screen in the pillared pavilion, small projector plinth. Follow the still.
5. Khajuraho temple
   - The whole long temple, as on the original (the owner's change from the spire alone); one of the larger stops.
   - Cinematic remake approved: whole temple in frame with entrance steps, porch, two halls, full clustered spire and the platform to its far end; golden buff sandstone in the evening light; pattern carving only. Follow the still.
   - The film library sits at the entrance.
6. Hoysala pillars
   - Platform needs many sharper star points; the still reads as a faceted polygon.
   - Pillars darker grey-green polished soapstone; the still came out grey-brown.
   - Each pillar turned to a different design, as on the originals.
   - Camera, lights, dolly and editing desk stand between the pillars.
   - Cinematic remake approved: dark grey-green soapstone, varied turned pillars, open sides, star-outlined roof. The platform reads as a zigzag edge from the still's angle; build the model as a true star.
7. Vittala stone chariot
   - Chariot smaller and plainer, a compact shrine with a simpler roof as on the real one.
   - Stone a paler pinkish-grey Hampi granite; the still is orange from sunset light.
   - Microphones, mixing desk, speakers and piano stand among the musical pillars; Hampi boulders behind.
   - Cinematic remake approved: compact plain chariot shrine with a simple stepped roof, clustered-colonnette musical pillars in the hall behind, Hampi boulders around. The granite reads warm buff in the evening light; keep the model's base colour pale pinkish-grey.
8. Koothambalam
   - Roof steeper and taller with a single ridge; remove the extra small gable on the right.
   - Brass lamp taller so it reads from the road.
   - The writing desk with the open book carries the founder's note.
   - Cinematic remake approved: one steep single-ridge tiled roof with gable vents and brass finials, tall tiered brass lamp in the forecourt, writing desk visible inside. Follow the still.
9. Kakatiya gateway
   - Carving lighter: plainer pillars, carving concentrated on the lintel, as on the real gateway.
   - Outer pillars lean in as angled struts touching the lintel ends.
   - About 11 m tall; the road passes through it; the gatehouse (desk, bell, post box) carries the contact details.
   - The temple on the hill in the still is only a backdrop; the real hill comes from the valley build.
   - Cinematic remake approved: plain dark grey granite, carving kept to the lintel and pendants, leaning outer struts, road through the gate, small gatehouse with a blank plaque for the contact details. Follow the still.
0. Centre temple hill
   - Enlarge the temple so the spire stays the tallest thing on the hill.
   - Letters in grey granite blocks on footings along the carved terrace; keep a little more space between the top line and the STUDIOS line.

## Notes from the map review (apply in the valley build)

- The loop road must be clearly visible from above: pale stone, lamps, never under tree cover.
- The gateway is about 11 m, well below the temples.
- The Preview Theatre keeps its place in the journey order, is enlarged, and its screen faces the opening camera.
- Tell the stops apart by stone colour, outline and setting (table in `index.html`).
- Real building sizes in `index.html` are approximate and must be checked against a source before each model is made.

All nine stop stills and the temple hill are now approved in the cinematic look (the owner approved stops 6 to 9 together: "Approve all and move ahead"). Next: the first image-to-3D model test.

## First 3D model test (Konark wheel)

- Method that worked: from the approved still, generate an isolated cut-out of the object alone (square, plain grey background, even shadowless light, three-quarter view from slightly above, whole object in frame), then convert that with `meshy_v7_image_to_3d` (textured, PBR, 40,000 triangles). Cost: 2 credits for the cut-out, 38 for the model.
- Cut-out job `8a50974b-a345-47ee-80b8-23320c51e6eb`; model job `19b7720d-99fc-41ae-b3ae-2a82716033d5`.
- Result: shape, spokes, hub, rim carving, piers and steps all hold from every side; the back face is invented by the converter and is plausible.
- To fix before it goes into the site: the file is 16 MB because of its textures and must be compressed to about 2 to 3 MB; the test scene had no sky reflection, so the shaded side reads too black.
- The model file is not in the repository yet; it stays out until it is compressed.

## The other eight 3D models (made 10 December, owner: "Okay go")

Same method as the wheel. 8 cut-outs (16 credits) + 8 conversions (304 credits) = 320 credits. No redos. Each cut-out was checked against its approved still before conversion. Model files are about 13 to 17 MB each and are not in the repository until compressed. Result file address: `https://d8j0ntlcm91z4.cloudfront.net/user_2vbTWOotuBlx1YlOScG4nLa3Oy3/hf_<stamp>_<model job>.glb`.

| Stop | What was converted | Cut-out job | Model job (stamp) | Result |
|---|---|---|---|---|
| 2 Tower | whole tower | 6d25b0f7-d889-41e7-a3a3-e6afae9d32e3 | 2efa5bbf-730d-4aca-92bf-5c724b0a0240 (20261210_044542) | Good from all sides |
| 3 Shore towers | two towers on base | 01f7f660-1ce7-4fe6-87a0-58f0373d8af1 | bf33bce8-c37f-4dd0-bf5b-123ebeb7e575 (20261210_044544) | Good from all sides |
| 4 Amphitheatre | screen pavilion, opening empty | 18e53118-c69a-4977-83e8-299dd6c01ca4 | 494ed290-e92a-4935-bedb-7d1bf914ded2 (20261210_044546) | Good; tiers, screen, plinth by hand |
| 5 Khajuraho | whole temple | 7eca8586-4ba3-41f8-a4df-37f55e971aa1 | 0c458bed-558a-4d26-9937-69d0fb7a4f1c (20261210_044548) | Shape and spires good, but too thin front to back (depth about a sixth of length). Widen by scaling depth in the build (free); if that distorts the spire, this is the one redo candidate |
| 6 Hoysala | pavilion on thin slab | 477ff55c-cabc-4f8f-8db0-f7006d84c91b | ec43a5d8-9fa8-479c-81fc-b7ef6291c450 (20261210_044549) | Good: varied pillars, star-outlined roof. Slab edge is ragged; the hand-built star platform covers it |
| 7 Chariot | chariot only | 8d36c5f4-46a9-4c33-8fec-4b32a67d8e6b | 084f572a-6960-49f6-96d1-6b54387084bc (20261210_044553) | Good, pale pinkish-grey granite as noted; a little taller than in the still, adjust by scaling |
| 8 Koothambalam | hall and roof, interior empty | 426d267d-f065-4be8-94b7-ce4c1d863cf0 | 8a323d67-60e9-4f18-ab46-dfed50862a52 (20261210_044555) | Good from all sides; lamp and desk by hand |
| 9 Gateway | gateway only | 3d1c8881-2f51-4f0a-bf56-7e3df029e715 | 937ac481-e4bb-433a-a021-d3bb1fb3c65d (20261210_044557) | Good from all sides; gatehouse and plaque by hand |

Hill temple conversion: approved on 10 December ("Start step 1"), see below. Permission for paid redos: still not given; ask first.

## Models compressed and placed (10 December, owner: "Go")

- All nine models compressed from 13 to 17 MB down to about 0.8 to 1.1 MB each (textures at 1024 px in WebP, geometry meshopt-compressed, still 40,000 triangles). Files: `models/1.glb` to `models/9.glb`, 8.6 MB in total.
- New page `valley.html` with `js/valley.js` and `vendor/three.models.js` (three.js with the GLTF loader and meshopt decoder). The approved block-out (`draft.html`, `js/draft.js`) is unchanged.
- Each model stands at its approved draft position. Sizes: wheel 22 m tall, tower 52 m, shore towers 30 m wide, theatre pavilion 54 m wide, Khajuraho 72 m long with depth stretched 1.45 times, Hoysala pavilion 27 m wide on the hand-built star platform, chariot 7.6 m, koothambalam 30 m long, gateway 13 m.
- Still rough and still to do: one evening light with sky for the whole valley (only the fill light was raised so far), real ground, trees and water, the hand-built parts (theatre tiers, musical-pillar hall, lamp, gatehouse) are still block-out, the Hoysala pavilion sits a little diagonally on its platform, close views per stop, phone test, sharper textures (2048 px) for close views if needed.
- Published as a private page "Creativeland valley: models in place" (slug 62fdba85-9049-4b0b-afb2-5223fb660345). That host cannot serve .glb, so the page there loads each model as base64 text (`data-models="txt"` on `<html>`); the site itself uses the .glb files.

## Evening light, sky and ground (10 December, owner: "Ok")

- One light for the whole valley in `js/valley.js`: low warm sun (15 degrees up, colour 0xffb070, strength 2.6) with long shadows, soft sky fill (hemisphere 0.95), exposure 1.08.
- Sky is a smooth painted gradient (blue above, pale mid, warm haze 0xdcc09a at the horizon, glow and small disc at the sun). Fog uses the same haze colour so hills fade into the sky.
- Reflected light on the models comes from a matching painted dome, not from a physical sky shader: the physical one washed all stone to white. Keep it this way.
- Ground: greener grass with dry patches and a fine mottled detail map; water darker and glossy so it picks up the sky; road warmer; trees darker.
- Checked at desktop size from the whole-valley view, stops 2, 3, 5, 7, 8, 9, the hill and one low view: stone keeps its colour, nothing washed out, nothing black. Not checked on a phone.
- Still rough: trees are cones, mountains are plain, hand-built parts are block-out, Hoysala pavilion slightly diagonal on its platform.
- Owner approved the evening light (10 December: "Approved").

## Trees, mountains and ground detail (10 December, owner approved the evening light: "Approved")

- All made by hand in code, no credits spent. Cone trees are gone.
- Pines (six drooping tiers) mostly on the foothills; leafy trees (soft clumps, two shapes) on the valley floor; they gather in groves with open meadow between. About 1,900 trees, 700 bushes, 420 rocks (more along the river bank and on the slopes).
- Foliage colours are kept dark and saturated; pale greens looked like cartoon clouds in the evening light.
- The valley rim is now broken foothills (dark forest floor, bare rock higher up) instead of a smooth bowl. Two rows of rough peaks with uneven snow lines stand behind.
- Checked at desktop size: whole valley, stops 4, 6, 9, the hill, one low view. Not checked on a phone, and speed on a phone is not measured.
- Still rough: hand-built parts (theatre tiers, pillar hall, lamp, gatehouse), Hoysala pavilion slightly diagonal, leafy trees are stylised rather than photographic.

## More leaves and a breeze (10 December, owner: "More leaves breezy")

- Owner asked for more leaves and a breezy feel. Leafy trees and bushes now carry loose leaves standing off each clump (about 750 per tree), so crowns have a broken leafy edge instead of smooth blobs.
- Breeze: every tree, pine and bush leans with slow gusts that roll across the valley and its leaves flutter (done in the leaf material's shader, time in `wind.value`). About 520 loose leaves drift across the valley floor. Motion stops for visitors who ask for reduced motion.
- Checked as still pictures at desktop size only. Not checked: the motion itself by eye on a real screen, and speed on a phone (the leaves add a lot of triangles; if a phone struggles, cut leaves per tree first).

## Photo textures for realism (10 December, owner: "more realism", chose "Photo textures")

- Owner asked for more realism and chose photo textures (about 20 credits) over generated 3D trees or code only.
- Seven textures generated (gpt_image_2_6, 1:1, 2k, high), 14 credits in total. Job ids: grass fa3e2993-b189-4aa6-97d2-b41824c0dbd7, path 21e8fe58-4fa9-4690-8d3b-c0d01a303f9e, rock 890d5051-6dda-472a-86e4-6e2df2e49717, bark 19d4ba2a-cb9f-4e29-8f26-787ce0c89d5c, leafy branch 8c87fecf-69b0-49ac-b0a8-f43831da781c, pine bough 5185e7d6-5f01-41f9-a97f-d1a2ee08f07e, grass tuft 6c8c2f83-626c-4855-8b56-7cc8bad358b0. All seven were usable first time, no redos.
- Processed into `tex/*.webp` (2.6 MB in total): tiles made seamless; leaf, pine and tuft shot on magenta and cut out to transparency; the path was desaturated and lightened to a sandy stone (the raw one was too red).
- Trees are now many flat cards each carrying the branch photo (about 160 per leafy tree, 110 per pine), with bark on the trunks. Long grass grows in drifts (16,000 tufts). Road is stone flags, rocks and mountains carry the rock photo, the ground carries real grass blades over the painted colours. Water has moving ripples.
- The breeze still applies to trees, bushes and grass; loose leaves still drift.
- Checked as stills at desktop size (whole valley, stops 2, 6, 8, 9, hill, low view). Not checked: motion by eye, phones.
- Owner on the photo-texture look (10 December): "Lets keep this for now lets move on". Kept as is; may be revisited later.

## Step 1: hill temple model and stone on the hand-built parts (10 December, owner: "Start step 1")

- Hill temple converted to a 3D model, 40 credits: cut-out job 0a50cd03-46c6-44f1-8b8d-dd85b1d3c571 (2 credits, from the lettering-free hill plate 0ed25280-00f1-4ea8-9665-ec75304bd465), model job 13a5512a-86e4-4b5a-8449-7615de042c0f (38 credits). Usable first time, no redo. Stored as `models/0.glb` (about 1 MB).
- It stands 40 m tall on a stone plinth on the hilltop, pillared hall and steps to the front (toward the logo terrace), curved tower behind. It replaces the hand-built block-out temple.
- One more texture, 2 credits: dressed stone block wall, job 4ad3ab89-6e9e-4cc8-9c31-ab5e3a6a95d2, stored as `tex/blocks.webp`. It tiles without a visible seam and is laid at one real size (5 m per repeat) on every hand-built face.
- Dressed in that stone, tinted per monument: logo terrace and its pilasters, hilltop plinth, theatre tiers and floor (stop 4), star platform and steps (stop 6), pillar hall, platform and steps (stop 7, boulders use the rock photo), gatehouse (stop 9, now with a stone roof instead of the red one), footings under every stop.
- The three ramps on the hill are now flights of real steps.
- The logo letters are unchanged (grey stone, as approved).
- Credits spent in this step: 42.

- Owner approved step 1 on 10 December ("Approve step 1"). Next: step 2, the phone check.

## Step 2: phone check (10 December)

- Checked in a simulated phone (iPhone 13 size, upright and sideways) on this build machine, not on a real phone.
- Found and fixed: the stop buttons overlapped on a narrow screen (now they keep their size and the bar scrolls to the current stop); upright, the whole-valley view cut off the side stops (camera now pulls back on tall screens); sideways, the info card covered the monument (now a small card at the top right).
- Phones and tablets get a lighter valley automatically: 1,100 trees instead of 1,900, 6,000 grass tufts instead of 16,000, pines cast no shadows, a smaller shadow map, lower pixel density, and shadows are redrawn only now and then instead of every frame. Work per frame fell from about 2 million triangles to 0.6 to 1.0 million. Desktop is unchanged. `?lite=1` or `?lite=0` in the address forces either mode.
- Tap on a stop button, one-finger drag to turn and two-finger pinch to zoom all work in the simulated phone.
- Not checked: real speed on a real phone, older phones, loading time on mobile data (the page is about 13 MB in total).

- Owner approved step 2 on 10 December ("Approve step 2"). Next: step 3, close views per stop.

## Step 3: close views per stop (10 December)

- Tapping a stop (number button or marker) now flies the camera in until the monument fills the screen, seen from just above eye level and a little to one side. The distance is worked out from each monument's height and width and the screen shape, so it also fits an upright phone, where the monument sits above the info card.
- The number marker of the visited stop is hidden while it is visited.
- Model textures were left at their current sharpness (1024 px). They hold up at the close-view distance; zooming in much further by hand shows them soft. Sharper ones are possible at no credit cost from the original files, but would roughly double the download, so not done. (Since 12 December computers get the sharper ones, a stop at a time: see "Sharper stone" below.)
- Checked as stills: all nine stops on desktop and on a simulated upright phone. Not checked: the flight between stops in motion, real phones.

- Owner approved step 3 on 10 December ("Approve step 3"). Next: step 4, content panels (needs the owner's text and contact details).

## Step 4: content panels (10 December, built with draft text)

- Each stop's card now has an "Open" button. It opens a panel with the stop's title, a lead line, its list of services (or the founder's note with signature at stop 8, or the contact rows at stop 9) and one button. On desktop the panel is on the right and the picture slides left so the monument stays visible; on an upright phone it is a sheet over the lower part of the screen.
- The words come from `content.json` (one entry per stop, in stop order), so text can be changed without touching code.
- All text is still the earlier draft, written by Claude, not by the studio; the panel says so in small print. The five contact rows are empty and show "Details to come". The preview theatre panel names "Krishnavataram Part 1: The Heart (Hridayam), the trailer" as now showing: to be confirmed by the owner. The founder's note names Sajan Raj Kurup, Chairman and Founder, founded 2007: to be confirmed by the owner.
- Every panel button leads to the Contact stop for now; Contact's button returns to the whole valley.
- Close with the × button or Escape; moving to another stop closes it.
- Checked: panels at stops 1, 4, 8, 9 on desktop and 1, 8, 9 on a simulated phone; Escape and the button work. Not checked: the other stops' panels by eye (same template), screen readers, real phones.

- Owner approved the panel design on 10 December ("Approve panel design"). The text, contact details and the two facts to confirm are still awaited from the owner. Next: step 5, the journey.

## Step 5: the journey (10 December)

- Opening: the page starts on a title screen (logo, one line, a loading bar) over a low view of the valley from outside the gateway, with no stop numbers showing. When the ten models have loaded (or after 25 seconds at the latest) the button reads "Enter the valley"; pressing it lifts the camera to the whole-valley view in about five seconds. `?intro=0` in the address skips it.
- Travel: going from one stop to another now moves the camera round the ring road instead of cutting straight across the valley.
- Menu: a Menu button beside the logo lists the whole valley, the nine stops by name and the temple hill.
- Plain version: a simple page without 3D, built from the same `content.json` and the reference stills. It appears by itself when a device cannot show 3D, and is linked from the title screen and the menu (`?plain=1`).
- Visitors who have asked their device for reduced motion get instant changes of view instead of flights.
- Checked on desktop and a simulated phone: title screen, Enter flight (camera values sampled moving from the opening to the whole valley), menu opens and leads to a stop, ring travel from stop 1 to 3 (values sampled in motion), plain version shows nine sections, a browser with 3D switched off falls to the plain version. Not checked: smoothness on real hardware (the build machine draws slowly), real phones, screen readers.

## Look pass: one evening for the whole valley (10 December, before step 6)

Owner asked for a review of composition and of how consistent the look is ("Overall composition and environment look and feel consistency"), then said "Fix all". Review sheets: `master-plan/review/look-valley-views.jpg`, `look-stops-vs-stills.jpg`; result: `look-pass-before-after.jpg`. No credits spent; all code.

- Sky: warm evening gradient with long clouds, gold on the sun side and grey-violet away from it; sun lowered to 14 degrees. Haze, sky light and sunlight all warmer, so the valley reads as the same evening as the stills.
- Mountains: the paper-like white cones are gone. Two long ranges with ridged crests now curve round the head of the valley, the near one forested and the far one with snow, both fading into the haze. The valley's own rim slopes got ridges and gullies and more forest, with bare rock only high up.
- Meadow: uneven patches of damp green and sun-dried gold instead of one bright green; gravel along the river bank; the long grass is lighter, so it no longer shows as dark squares.
- River: dark and slow instead of bright blue.
- Ponds: five instead of seven, no longer symmetrical. Each is an uneven oval sunk into a basin, with a worn stone edge, bathing steps on the side facing the hill, and lotus leaves and flowers in drifts.
- Road: wanders slightly off the drawn line, a little wider, with edges that fray into the grass; colour less pink. Lamps follow it.
- Stops: the stop 3 poster board is now a stone slab, as in its still. Stop 4's seating and floor are in the same stone as the theatre. Its screen shows the stop 2 still (a picture with no lettering) until there is a trailer frame. Stop 5 is darkened to match the others. Stop 6's platform is warm stone instead of blue-grey. Stop 7's hall has heavier pillars with bases and capitals, and grey granite boulders instead of brown balls. Stop 8's lamp is old brass instead of bright yellow.
- Composition: up to 16 great old shade trees in the open meadow inside the ring, kept out of the sightlines from the centre to every stop. There are now stone lanterns with small flames: a pair at each stop's approach and a row along the avenue from the gateway.
- Not changed: where the stops stand (stops 2 and 3 are still close together by the river). Also unchanged: leafy trees still show flat leaf cards when the camera is very close, the theatre seating reads as flat from above, the river is still a little pale from a low angle, and the far snow is soft because of the warm haze.
- Checked on desktop as stills: whole valley, hill, three eye-level views, a high side view, and all nine stop close views. Not checked yet: phones, speed on a real device.

## Fixes after the look pass (10 December)

Owner said "fix" to the issues left over from the look pass. Result sheet: `master-plan/review/fixes-before-after.jpg`. No credits spent; all code.

- Leafy trees: each crown now has a solid, shaded mass of leaves inside, so close trees read as full crowns instead of fans of flat cards.
- Theatre seating: each tier is now a separate seat and riser, with darker risers and alternating seat tones, so the rows read even from above. Four aisles of half-height steps run up the seating.
- River: darker and rougher, with less sky reflected, so the pale streaks seen from low angles are gone.
- Snow: the snow line on the far range is lower and sharper, and the haze no longer covers it. In the evening light it reads as warm cream on the peaks rather than bright white.
- Pavilion (stop 6): the model was already square to its platform. The slanted look came from a point of the star platform running straight into the steps. The star is now turned half a point, so the steps sit in a notch.
- Still not changed: where stops 2 and 3 stand (moving them would change the approved layout). Model textures are soft when zoomed in very close, and only paid regeneration would sharpen them. The page is about 13 MB.

## Approvals (10 December)

Owner: "approve and analyse again the layout looks very forced". This approves step 5 (the journey), the look pass and the fixes after it.

## Layout analysis: why it looks forced (10 December)

Sheet: `master-plan/review/layout-now-vs-proposed.jpg`. Nothing changed yet; waiting for the owner's choice.

- Everything is on one geometric figure: an almost perfect oval road with nine stops spaced along it like beads, the hill exactly in the middle and a ruler-straight avenue from the gate. From above it reads as a board game or a theme-park map.
- Every monument faces the centre at the same distance back from the road, so all nine look placed by rule rather than by the land.
- Nothing about the ground explains where anything stands. A shore temple is not on the shore, a hillside theatre is on flat lawn, and Hampi's chariot is not among boulders.
- The ponds are five loose ovals dotted inside the ring, unrelated to anything. Trees and long grass are sprinkled evenly everywhere, so there are no clearings or groves that lead the eye.
- The river runs straight down one side in a trench, and stops 2 and 3 are squeezed against it.
- The valley is very large for its monuments. They read small and far apart, with even empty lawn between them.

Proposed direction ("a temple town on a river bend"):
- The river bends through the valley.
- The temple hill moves to the back, so the logo on its terrace looks down the whole valley to the gateway.
- One winding pilgrim path visits the stops in order. Each stop stands where its real model would:
  - the shore temple on the ghats at the water;
  - the theatre cut into the flank of the hill;
  - the Thanjavur tower on a rise as the landmark;
  - Khajuraho on a terrace by one big stepped tank (in place of the five ponds);
  - the Hoysala pavilion in a grove clearing;
  - the Hampi chariot among boulders;
  - the koothambalam in a palm grove by the river;
  - the Konark wheel as the first thing seen inside the gate.
- Trees in groves, with open ground between them.

## Layout rebuilt: a temple town on a river bend (10 December)

Owner chose "Rebuild river bend", then "make all changes". Sheets: `master-plan/review/river-bend-before-after.jpg` (whole valley, high side view, from the gateway) and `river-bend-stops.jpg` (all nine close views, the hill, the gateway). No credits spent; all code. The ring version is kept in the git history.

- Temple hill: moved from the middle to the head of the valley (x -42, z -117). The logo terrace and its flight of steps face down the valley to the gateway, and the path runs across the foot of the steps.
- River: one slow bend down the east side (the `RIVER` line in `valley.js`), darker and less mirror-like.
- Path: one winding pilgrim path (`ROUTE`) in place of the oval ring. The way in runs north through the gateway to join it. Travel between stops now follows this path the short way round, instead of swinging round a centre.
- Stops stand where their real models would. Each faces the path beside it, not the middle:
  1. Konark wheel: the first thing seen inside the gate.
  2. Thanjavur tower: on a knoll.
  3. Shore temple: beside new ghats, broad steps down the bank into the water.
  4. Theatre: its seats climb a bank toward the hill.
  5. Khajuraho: beside a new six-tier stepped tank with lotus leaves, which replaces the five ponds. A stone lantern stands at each corner.
  6. Hoysala pavilion: at the foot of the hill, by a grove.
  7. Hampi chariot: in a new field of granite boulders on a rise.
  8. Koothambalam: in a new grove of coconut palms, with more palms along the river bank.
  9. Gateway: on the way in, with lanterns lining it.
- Trees: gathered into groves, with open forecourts kept in front of every monument so close views are clear.
- Card label for the hill: "Landmark" instead of "Centre". Descriptions for stops 3, 5, 7 and 8 mention their new settings.
- Checked:
  - desktop stills of every stop, the hill, the gateway, the whole valley, a high view and a top view;
  - simulated iPhone 13 whole valley (pulled back so all stops fit) and a stop with its card;
  - travel 1 to 3 and 7 to 2, with sampled camera positions following the path;
  - no page errors.
- Not checked: real phones, speed on a real device. The palms are simple (card fronds), and the river still lightens a little at very low angles.

## Approval: river-bend layout (10 December)

- The owner approved the river-bend layout ("Approve river bend").
- Next: step 6, optional sound (a soft evening ambience, off by default). It waits for the owner's go-ahead.

## Realism pass: real assets and a film finish (10 December)

The owner said the texture felt blocky and asked how to get closer to cinematic realism, then chose "Code pass and CC0". Poly Haven and ambientCG were added to this project's allowed download hosts for it. Every new asset is CC0 from Poly Haven: free to use, no credit required. They are credited here anyway.

- Sky: a photographed evening sky ("evening road 01", clouds only, stored as `tex/sky.webp`, 130 KB). It is turned so its sun sits where the valley's sun is, and it fades into the warm haze at the horizon. The sun is now 12 degrees up instead of 14, to match the photograph.
- Ground: photographed meadow ("leafy grass"), dry grass ("withered grass"), river pebbles ("ganges river pebbles") and hillside rock ("aerial rocks 02"), each with real surface relief (`tex/g_*`).
  - They are blended by where they belong: pebbles on the river bank, rock on high and steep ground.
  - Each is laid at two sizes so no repeat shows.
  - The approved painted colours still set the hue; the photographs add the detail.
- Far mountains: the same rock photograph with surface relief, on a finer mesh, so the slopes no longer show triangles. Snow is a little lighter.
- Trees: the leaf-card crowns, pine cards and bush cards are gone. Two photo-scanned trees ("island tree 01" and "02") were each photographed from twelve sides under the valley's own sun (`tex/tree1.webp`, `tex/tree2.webp`). Each tree shows the side that faces the camera and blends into the next as you move.
  - A second set of twelve pictures of each tree was taken from 40 degrees above (`tex/tree1hi.webp`, `tex/tree2hi.webp`). Seen from high up (the whole-valley view, the overview), the trees blend to these and the picture leans back to match, so crowns show their sunlit tops instead of thin dark cut-outs.
  - The same trees, taller, now make the forest on the hills.
  - Smaller ones replace the bushes.
  - They sway in the breeze and cast real shadows.
  - The coconut palms are unchanged: there is no free scanned palm.
- Grass: three photographed grass clumps ("grass medium 01") on crossed cards replace the square tufts. There are more of them, and they fade out with distance so far grass is the ground photograph, not specks. Both faces of each card take the light the same way, so clumps seen against the sun glow instead of turning into dark specks.
- Rocks: a photo-scanned granite boulder ("namaqualand boulder 02", simplified to 2,000 triangles, `models/boulder.glb`, 200 KB) is used for the boulder field round the chariot and every scattered rock. The light floating stones on the hills are gone.
- Lanterns: rebuilt as turned stone lamp posts (stepped plinth, ringed shaft, open lamp house of four posts, curved cap) with a glowing flame.
- Every lamp in the valley now burns the same small oil flame. The road lamps were round globes that looked electric; each post now carries a flame. The brass lamp under the koothambalam roof had a glowing ball on top; it now has five wick flames round its top dish and a brass finial, as a real lamp of that kind does.
- Film finish (switched off with `?fx=0`):
  - soft contact shadow where things meet (desktop only);
  - a glow round the lantern flames only (the bright sky is kept out of it; on a tall phone screen its glow spread down over the valley);
  - an evening grade (warm light, cool shade, a little more contrast, a touch less saturation);
  - a soft vignette and fine grain;
  - smoother edges on leaves and grass.

  Exposure is 1.3 instead of 1.14, and the vignette is light.

  The haze needed a fix to go with the film finish. three.js normally lays the distance haze over the finished picture. With the film finish it goes in before the picture is finished, so the same haze colour came out pale beige, and from far away (the phone's whole-valley view above all) it veiled the valley. With the film finish on, the haze is given a colour that comes out as a soft gold (#bc966e), between the approved amber and the sky at the horizon; the exact approved amber turned the far hills orange. It now starts at 500 m and is full at 2,100 m (it was 380 m and 1,750 m).
- River: it read as a pale road from the shore temple, before this pass too. Part of the cause: in this version of three.js a surface that only borrows the scene's sky reflects it at full strength, whatever its own setting says. The other part: seen this low, glossy water mirrored the bright horizon of the sky. The river is now given the sky directly. A true mirror would mean drawing the whole valley twice, which phones cannot afford, so the reflection is worked out instead. Each mirrored ray is followed across to the bank it heads for, and how high it lands there decides what it shows, upside down and broken by the ripples: the pale shore at the water's edge, then the dark line of trees with their uneven tops, then the sunlit hillside, and above that the evening sky. Its own body is a dark green. (The same full-strength rule applies to the grass, ground and mountains; their look was tuned as it is, so they are left alone.)
- Clean-up: the old branch, leaf, tuft and grass pictures (`tex/bark.webp`, `tex/leaf.webp`, `tex/tuft.webp`, `tex/grass.webp`, 1.4 MB) are no longer used and were removed. The pass adds about 3.8 MB of new pictures and the boulder, so with the removals the site is about 2.4 MB heavier, plus 49 KB for the effect passes in the engine file.
- `window.__valley` also carries `scene` and `composer` (the effect chain), for review scripts.
- `vendor/three.models.js` now also carries the effect passes (EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, GTAOPass, OutputPass).
- Not done: depth of field on close views (costly, and it smears the leaf edges); a scanned palm (none free); sharper monument textures (needs a paid redo).

## Owner's direction after the realism pass (10 December)

The owner looked at the realism pass and asked for the next level, in their words: "The stairs, the water, the camera flyover movement can be fluid. And camera angles can be cinematic like composition every things should be thoughtful and cinema. Volumetric feels". The realism pass itself is not yet approved.

Taken as four pieces, each shown for approval before the next:

1. Camera: fluid flights between stops (a smooth crane and drone path, no jerks or swings), and every stop framed like a film shot (a chosen lens, a low level camera so towers stand straight, the monument on a third of the frame away from the card, foreground framing).
2. Volumetric light: sun shafts through the trees and low mist in the valley and over the river.
3. Water: a river that visibly flows, with sun glints and wet banks; better water in the temple tank.
4. Stairs: real stone steps (risers, treads, side walls) instead of the flat ramp look.

Review sheets for the realism pass: `review/realism-pass-stops.jpg`, `review/realism-pass-views.jpg`, `review/realism-pass-phone.jpg` (before on the left, after on the right).

## Cinema 1: the camera (10 December, under review)

The first of the four pieces. Built, checked in renders and a recorded flight, not yet approved.

- **A set-up for every stop**, like a camera position on a film: a bearing round the monument, the camera's height above the ground (2.5 to 4 m, eye level, except a 16 m crane for the long temple), the point it aims at and the lens. The lens is longer than before (34° on a wide screen, 50° on a phone, was 42° and 58°), so backgrounds come forward and the monuments read larger and calmer.
- **Composition by lens shift**: on a wide screen the monument sits on the left third, clear of the card on the right; on a phone it sits in the upper part, above the card. The lens is shifted rather than the camera turned, so towers and pillars stay upright. The gateway stays square and centred (a one-point view through it).
- **The chosen shots**: 1 the wheel low and three-quarter, a lantern in front; 2 the tower from low down, backlit against the evening sun; 3 the twin towers from the river bank against the sky; 4 the theatre from the top row of seats down to the screen; 5 the long temple from a 16 m crane over the trees (the stepped tank shows only as an edge at the lower left; it comes forward in the water piece); 6 the pavilion low and close on its steps; 7 past the boulders to the chariot and the hall; 8 the brass lamp in front of the great roof; 9 square through the gateway, the logo terrace framed inside it; temple hill from the meadow at the foot of its stairs.
- **Clear lines of sight**: no tree stands between any set-up and its monument (on both screen shapes), and no bush right in front of the camera.
- **Flights**: a smooth curve instead of a slide. The camera rises away, follows the pilgrim path at a cruising height where the path is direct (or rises over the middle of the valley where the path wanders round), and comes down into the next set-up from the side it arrives on, never overshooting and turning back. Speed builds, holds and fades smoothly. The view pans steadily from the old set-up's direction to the new one's, leans a little toward the way ahead, and tilts down toward where it is going on a descent; a soft spring on top (like a steadicam) takes out any sudden turn. Checked numerically on fifteen legs: the fastest pan went from over 7,000° a second (a whip) to about 80° (most legs under 55°), with no jolts and no dips toward the ground.
- **At rest** the camera breathes: a slow 5% push in and a slight drift round over half a minute. Dragging or zooming is eased rather than instant.
- **Stop numbers** now show only on the whole-valley view and fade out in close shots, so each stop reads as a clean film still. The menu, the bar and the arrows still move between stops.
- **The opening** waits low on the avenue outside the gateway, looking through it between the lanterns; Enter cranes up and back to the whole valley.

## Temple hill stairs: analysis (10 December, owner said they look odd)

Rendered from eight angles (sheet: `review/hill-stairs-analysis.jpg`) and measured against the ground. Nothing changed yet.

What makes them look odd, most visible first:
- **The main flight floats.** Each step is a block only about 2 m deep, laid on a straight slope from the meadow to the terrace top, while the hill under it stays low until the terrace. The gap between the steps and the ground grows from nothing at the foot to about 12 m at the top, so from any angle but straight on it reads as a thin ribbon or fire escape hanging in the air.
- **The two upper flights lead nowhere.** They start about 4 m beyond the ends of the terrace and 5 to 8 m above the slope, and end 1 to 1.5 m under the grass, 4 m below the temple platform and short of its corners. From the air they look like two loose ladders lying on the hill.
- **Wrong size and rhythm.** The main flight is 32 steps with no landing, each riser 55 cm (knee high, about twice a temple step), at about 30°.
- **No walls.** Bare sides, no parapet or kerb, nothing cut into the slope, so nothing ties the steps to the hill.
- **Different stone.** A paler, cleaner stone than the terrace and the temple platform, with no wear, so it reads as new concrete.
- **Smaller points:** the blocks overlap and share side faces (they can flicker); the hill is a smooth grass dome with no rock or cut, which makes any stair on it look placed rather than built.

Proposed fix (this is Cinema 4, brought forward only if the owner agrees): one connected processional way, meadow to terrace to temple. Each flight built as a solid stone mass cut into the slope with the ground reshaped to meet it, low parapet walls with a carved scroll at the foot (no figures), risers about 30 cm in short flights of 15 to 20 with landings, a pair of lamp pillars at each landing, the upper flights starting from the terrace ends and arriving on the temple platform, and the same grey granite as the terrace with darker worn treads, rounded edges and moss in the joints. Code only, no paid generation.

## Owner feedback and analysis (10 December, evening)

The owner's notes, in short: "we are getting there, but we are still far".
1. The ground is too flat; the models do not sit in it, their edges and borders show. Wants uneven bumps and something at the edges so they look seated.
2. The camera is too slow.
3. No temple names in the panels. Like the first version, the panels speak only of the services; the architecture is for the look only and is never named.
4. The mountains look nice, but should be snow-capped.
5. Zooming far out shows the end of the world: limit the camera or hide it.
6. Add people (non-playing characters) at various places doing activities. This replaces the earlier "no human figures" rule for the valley itself; still no deities or statues.
7. The water should shimmer; lotus in the ponds; block one or two stops with a pond and its shimmer in the foreground, composed.

Analysis (sheet: `review/analysis-ground-world-water.jpg`):
- Ground: a smooth even lawn; every monument meets it along a hard straight line, with no earth, rubble, weeds or darkening at the foot.
- Camera: the tour's flights took 5.0 to 8.2 seconds each, the opening 7.4 seconds.
- Panels: the card showed the temple and a line about it; the panel heading repeated the temple.
- World's edge: the hand could pull back to 900 m at any angle; turned low, the far side of the world dropped out as a black hole in the sky.
- Mountains: the far range does carry snow, but it reads as a pale paper cut-out behind the near range, not as snow caps.
- Water: the river is near black with no shimmer except a lamp's reflection; the tank is flat dark blue; there are no lotus ponds (they were replaced by the one tank).
- People: none. The free character libraries cannot be downloaded from this machine (their hosts are blocked), so the source is the owner's choice.

Done now (Fixes A, under review; sheet `review/fixes-a-panels-zoom.jpg`):
- Panels: service name and the first sentence of its description only, as in the first version; no temple names anywhere on screen (they stay only as code comments for us). The hill is "Creativeland Studios" with the studio's one-line intro, and its card no longer shows a dead Open button.
- Camera: flights now 2.4 to 6 seconds (most 3 to 5), the opening 4.8 seconds. Turns checked numerically: all under 100° a second except the swing between stops 6 and 7, which sit side by side facing opposite ways (120°, a quick swish pan).
- Zoom: the hand can pull back only a little past the whole-valley view, and the further out it is the more it looks down; checked looking north, east, south and west, nothing past the land shows.

Plan, one piece at a time, each shown before the next:
- B Ground: bumps and undulation everywhere; every monument seated with packed earth, fallen stones and weeds along its foot, darker damp stone at the base, the ground rising slightly against it so no straight edge shows.
- C Water: shimmer on the river and the tank (sun glitter, moving ripples); lotus ponds; one or two stops re-blocked with a pond in the foreground (stop 8 with a lotus pond before the hall, stop 5 with the tank before the long temple).
- D Snow-capped mountains: taller far peaks with clear snow caps catching the evening light.
- E Hill stairs (from the earlier analysis).
- F People: waits for the owner's choice of source (free CC0 characters once their download is allowed, figures built in code, or paid 3D generation).
- G Volumetric light and mist.

## The owner's go-ahead: "Do all the changes recommended" (10 December, night)

The plan above (B to G) is approved, with people from free CC0 characters and a free animation library (option 1), dressed in dhotis and sarees, about 12 to 15 people at 8 to 10 places. Each piece is shown with a sheet as it is finished, without stopping to wait in between.

Note on the people: the free character packs chosen (Quaternius "Universal Base Characters" and "Universal Animation Library", CC0) are downloaded through itch.io, which this machine cannot reach yet. The owner will be asked to allow it when the people piece starts. (The owner allowed itch.io and its download host on 11 December; both packs are in.)

## B Ground (done, under review; sheet `review/b-ground.jpg`)

- **Uneven ground everywhere**: long low swells across the valley floor (up to about 1.5 m either way over 100 m or so), and on them hummocks and hollows a few metres across (up to about half a metre). The hummocks flatten along the pilgrim path, which feet have worn level, and round the foot of the temple hill, which the stairs piece will reshape.
- **A finer ground mesh**: points 2.5 m apart over the valley floor instead of 4 m (4 m out on the hills; a little coarser on phones), so the bumps show as shapes, not facets. About 190,000 points instead of 123,000; the start-up costs about a fifth of a second more on a desktop.
- **Every monument on its own level pad, measured from its real base** (each model's outline was measured at ground level, rectangles and circles in its own metres). The earth is banked up against the stone by 20 to 90 cm, unevenly, and eases back into the meadow over 20 m (8 m behind the theatre, so the bank still rises behind its seats). No bank across the path (the gateway's passage stays level).
- **Seated at the foot**: trodden earth and grit in an uneven ring round each monument, darkest where it meets the stone; weeds in the angle between stone and earth (about 3,800 clumps, which stay in view further off than the meadow grass); fallen stones (about 600, from 20 cm to a metre) in drifts along the foot, kept off the front approach; the meadow grass now comes up to the trodden earth instead of stopping at a mown circle round each monument.
- **Damp stone**: every built and modelled stone surface, and every rock, darkens where it meets the earth, with rising damp to an uneven height (about 0.5 to 1.8 m) and moss-green patches, less on flat tops than on walls.
- **Fixed on the way**: the grey footing slabs that showed under the koothambalam and the gateway are buried; the bank no longer pokes up through the theatre's seats; everything that stands on the ground (lamps, lanterns, trees, grass, rocks) now stands on the drawn mesh itself, so nothing floats where the mesh and its formula differ between points.

## C Water (done, under review; sheet `review/c-water.jpg`)

- **The river shimmers**: two sets of ripples cross and drift in the breeze. The low sun no longer makes one white blob on the water: it is broken into a glitter path of sparks that come and go. Away from the sun, passing gusts roughen the water and it catches small sparks of the bright sky.
- **The stepped tank reflects the valley**: a real reflection (the temple, trees and evening sky) broken by the ripples, its brightest sky eased so it never burns out white. About 150 lotus grow in it.
- **Lotus**, built in code: open flowers of three rings of pointed, cupped petals, cream at the base flushing pink at the tips, round a yellow seed head; closed pink buds on taller stalks; flat notched pads; leaves standing above the water as shallow green bowls. They grow in drifts, not evenly, and sway in the breeze.
- **Two new lotus ponds**, with stone rims and steps: one before the koothambalam (stop 8), with its own reflection; one in the open meadow between the gateway and the wheel, darker and deep-looking.
- **Stop 8 re-composed**: across the lotus pond, with the hall and its brass lamp standing in the water.
- **Stop 5 re-composed**: from up on a crane over the stepped tank, whose lotus and dark water lead the eye to the great tower (the whole tower stays in frame through the slow push-in).
- Both re-composed stops were checked on a phone (upright): stop 5 stacks the tank under the tower; stop 8 shows the pond under the hall. Phones get no live reflection (the water takes the sky's light instead), so the pond is kept dark there too.
- **Cost**: a reflection is drawn only within 170 m of the stop 8 pond or 200 m of the tank, at half size, and leaves out the grass and small stones. On the way, the small fallen stones from the ground piece were given a light shape of their own (320 faces instead of 2,000 each). A frame at stops 5 and 8 now draws about 6 million triangles without the reflection (10 to 10.5 million before) and 8 to 9 million with it, so even with the reflection on it is cheaper than before this piece.

## D Snow-capped mountains (done, under review; sheet `review/d-mountains.jpg`)

- **The high range rebuilt**: instead of a wall of pale needles, seven great summits stand out of a lower snowy wall, placed so that from the valley they rise above the near forested hills (the tallest just right of the temple hill, one to its left, others framing the gateway at stop 9). Each is a steepening four-sided pyramid cut into ridges and gullies, with one face turned south-west toward the low sun and one south-east away from it.
- **Snow caps**: snow covers every summit's upper part and lies on the gentler slopes lower down, sliding off the sheerest faces so dark rock streaks through it; below the snow the rock is dark grey-brown, turning to scrub at the foot.
- **Evening light on the snow**: the faces the low sun reaches glow peach and gold; the faces turned from it take the blue of the open sky. The snow smooths over the rock's grain; past a kilometre the rock's fine texture fades out, since it only smeared down the steep faces.
- **Clear air high up**: the haze thins with height, so the summits stand clear above the evening haze while their feet sink into it.
- The near forested range is unchanged.

## E Hill stairs (done, under review; sheet `review/e-stairs.jpg`)

- **A processional way, laid into the hill**: the old pale ramps, which stood off the slope like planks, are replaced by stairs cut into the hill and built up where it falls away. The ground now follows the stairs: it is dug in where a flight climbs into the slope and banked up beside it where the flight is raised, so every flight sits in the hill with no gap under it and no grass coming through it.
- **The layout**: one grand flight, 9 m wide, from the meadow up the middle of the terrace front, in three runs of 19 steps with two landings, to the terrace under the letters; from the two ends of the terrace, two narrower arms (5.6 m) climb the hill side on a slant in three runs each and meet on a high six-sided landing below the temple; from there a last short, wide flight (13 steps) and a bridge reach the temple platform.
- **Real steps**: every step has a riser, a rounded nose and a tread, comfortable in height (about 30 cm) and depth (40 cm on the grand flight). The stone is the same grey block as the terrace. The treads are worn paler in the middle where feet go, mossy at the back and along the walls, and each step differs a little in tone.
- **Side walls with a capping stone** run along every flight, their tops following the slope and their feet buried in the earth; carved stone scrolls finish the walls at the foot of the grand flight. The high landing has a low parapet round its front and sides.
- **Lanterns**: stone lanterns at the foot, on each landing of the grand flight, at its top on the terrace, and on the high landing (14 in all, the same lanterns as at the stops). The road lamp post that crowded the foot of the stairs was taken away.
- **Cost**: the whole way is a few dozen simple pieces (one shape for each run of steps, plus its walls and coping), a small load beside the temple and the trees.

## G Volumetric light and mist (done, under review; sheets `review/g-air.jpg`, `review/g-air-phone.jpg`)

Done before F (the people), since F waits on permission to download the character packs.

- **The air catches the low sun**: the far haze glows gold, brighter toward the sun, and turns a cool grey away from it, so the hills behind a monument melt into light when the camera faces the sun and stand out cooler when it faces away.
- **Ground mist**: a thin mist lies along the valley floor and thins out within about 8 m of height, so it gathers thickest in the hollows and over the river and leaves the hill's upper slopes and the towers clear. It lies in banks with clear lanes between them, which drift slowly (about 40 cm a second). Against the sun it glows pale gold; away from it, it is a soft grey. It works for every surface, the water and the reflections in it.
- **Sun shafts**: when the low sun is in or near the frame (stops 2 and 3, and wherever a flight turns toward it), its light streams out over the ridges and between the trees toward the camera. It fades out as the sun leaves the frame, so shots that face away from the sun are unchanged.
- **Phone, stop 3**: on an upright phone the camera used to back away so far that it stood in the river bed, looking at the bank instead of the twin towers (a fault since before the ground piece). It now stops on the near bank, with the towers in frame.
- **Cost**: the mist is a few sums per pixel added to the haze step every surface already does; the shafts are drawn at a quarter of the screen size and skipped entirely when the sun is out of view. Phones get the same air and shafts.

## F People (done, under review; sheets `review/f-people.jpg`, `review/f-people-phone.jpg`)

- **Fifteen people at their evening business**, at ten places:
  - On the pilgrim path, keeping to its left: a couple (he in a white dhoti and a blue shirt, she in a red silk saree with a green blouse) and, elsewhere on the loop, a priest in a white dhoti with an upper cloth over his shoulder.
  - Round the great tower (stop 2): a woman in a turmeric-yellow saree walking clockwise, keeping the tower on her right, as in a pradakshina.
  - At the stepped tank (stop 5): a woman crouched at the water on a lower tier, and a woman standing ankle-deep on the drowned step.
  - On the river ghats: a woman crouched on a low step, washing; a man standing waist-deep in the river, facing the setting sun with an offering of water.
  - At the koothambalam (stop 8): a woman kneeling to light a ring of small clay lamps round the foot of the great brass lamp (seven lit, two still dark).
  - In the theatre (stop 4): two people sitting on the third tier, waiting for the film.
  - At the stone chariot (stop 7): a carver in an ochre mundu folded to the knee, kneeling at the carved base.
  - By the wheel (stop 1): two friends talking.
  - At the head of the hill stairs, under the letters: a torch-bearer with a lit torch raised in his left fist.
- **Figures and movement**: the bodies and their movements are free CC0 assets by Quaternius ("Universal Base Characters" and "Universal Animation Library", from quaternius.itch.io): a man and a woman, plain hairstyles and a beard, and ten movements (standing, talking, two walks, sitting, sitting and talking, kneeling at work, reaching, holding a torch, crouching). They are in `models/people.glb` (0.8 MB).
- **Clothes made here, in code**: every person's dhoti, mundu or saree is a cloth skirt shaped round that body's own hips and legs and moving with them, with a woven border at the hem (and up the front edge of a dhoti), a rolled waist on a dhoti, and pleats and gold flecks on a saree. Blouses, shirts, a saree's pallu and a man's upper cloth are painted onto the body where they lie, with their own borders. Each person has their own colours and skin tone. Women wear their hair in a bun at the nape with a string of jasmine.
- **Placed to fit the shots**: people stand on what is under them (paving, steps, seats, water), keep out of the monuments, and face what they are doing. In the composed stop shots they read as small figures that give the monuments their scale (the pair by the wheel, the two in the seats, the women in the tank, the torch at the stair head); close up, and on the flights along the path, they can be seen at work.
- **Cost**: a person is drawn only within 220 m of the camera (150 m on a phone), where they are more than a few pixels tall; eyes, brows and jasmine only within 30 m. On phones people cast no shadows (the phone's shadows are not redrawn every frame, so a walker's would lag behind). At a stop this adds at most about 140 to 220 draw calls (on 950 to 1,700) and under a million triangles (measured with a 300 m limit, so a little less now); the overview draws none.
- **Not yet**: the people do not react to the camera, and no one carries anything but the torch. The man in the river offers water with a generic reaching movement; a true offering pose (both hands raised, pouring) would need a movement the free library does not have.

## Making-of video (11 December, owner: "Simultaneously I want to make a YouTube video how I build this website keep a note and collect material as you go")

- **Where**: `making-of/`. `README.md` holds the story, the numbers, the chapters, a suggested 10 to 12 minute cut, a list of what the owner should record on their own machine and phone, a dated log, and the material index. `prompts.md` holds every message from the owner, in order. `material/` holds 59 stills and clips numbered by chapter (19 MB, stills reduced to 1600 px wide).
- **Routine after every piece from now on**: add a dated log entry (what was asked, what was done, what went wrong, what it cost); copy the before and after stills and any review sheet into `material/`; keep bloopers, rendering them again on purpose from the faulty code if they were fixed before they could be captured; add new prompts to `prompts.md`.
- **Privacy**: the owner's email and the Google Drive link are left out of `prompts.md`.

## Sound (11 December, owner: "you can start on sound also"; done, under review; preview `making-of/material/7-10-sound-preview-60s.m4a`)

- **What plays**: an evening soundscape made in the browser with no audio files (`js/sound.js`), with the first version's score (`js/music.js`, a slow alaap in raga Bhoopali) playing softly under it. Both follow one button.
- **It follows the camera**, ten times a second:
  - the river: a deep wash, the babble over stones and bright glints; loud on its bank, faint from the hill, and on whichever side of the picture the water is;
  - the breeze: swells with the same gusts that move the trees, and grows on high; leaves rustle near the ground;
  - air rushing past while the camera flies;
  - crickets and birds settling for the night (sparrow chips, a bulbul's few notes, a myna's whistle), on the meadow, fading as the camera climbs; now and then a koel's rising call;
  - the hill temple's great bell, a few strokes every minute or so, heard across the whole valley, muffled and soft from far away, bright and close at the top;
  - a small hand bell rung for a few seconds at the koothambalam's lamp;
  - water lapping at the tank, the ponds and the ghats, with now and then a drop.
- **When it plays**: clicking "Enter the valley" starts it (a browser only lets a page play sound after a click). A "Sound on / Sound off" button sits beside Menu; turning it off is remembered for the next visit. With `?intro=0` nothing plays until the button is pressed. It pauses when the tab is hidden.
- **Levels** (measured on a 60 s offline render along a scripted path): meadow about −27 dB, in flight −27, on the river bank −20, at the lamp −24, at the hill bell −21; peaks no higher than −5 dB. The score is set to 0.25 of its old level, about −31 dB on its own.
- **To decide**: the earlier plan said sound would be off by default. It now starts with Enter, because the button is a clear click and the valley feels empty without it. If you prefer it off until asked for, that is one line.

## Valley analysis 2 (11 December; sheet `review/analysis-2.jpg`)

Owner: "I still feel the ground and centre hill is not up to the mark, the stairs also the full valley view is not good, the camera angle of shore temple can be with water bodies also some places looks empty and negative the concount tree not looking good … Let's get some Pixar quality".

What "Pixar quality" is taken to mean here: the same cinematic, realistic look, made with Pixar's care. Every frame is composed with one clear focal point; light is designed (a warm key, cool blue-violet shadows, rim light on the monuments, warm bounce); the eye's path is dense with detail and the rest stays calm; every corner holds a small story; silhouettes are bold and readable; and secondary motion (fronds, flags, birds) keeps the frame alive. Not a cartoon restyle (to be confirmed by the owner).

What is wrong now, and the proposed fix (all made in code or from free CC0 assets; no paid generation needed):

1. **Coconut palms**: bare sticks with tiny two-strip crowns, thin even pink trunks, in even rows. → Palms made in code: 18 to 24 arching fronds with leaflets (alpha-cut leaf texture), ringed trunks with a swollen foot and a lean toward the water, coconut clusters and a few hanging dry fronds, planted in groups of 3 to 5 at mixed heights, swaying.
2. **Shore temple (stop 3)**: shot from inland with the river behind the camera. → Camera low on the ghat steps or just over the river, looking across the water at the twin towers, with reflections (a mirror-water patch on the river near the ghats) and the steps as leading lines.
3. **Centre hill**: a smooth green dome, like a golf mound. → A granite boulder hill, like Hampi or Mahabalipuram: rock shelves and big boulders breaking the outline, terraces with retaining walls, trees and shrubs in its folds, lamps.
4. **Stairs**: the main flight is good; the side arms are thin ramps on bare grass with nothing under them, and from the terrace up there is only lawn. → One processional axis up the hill, cut into the rock, with landings, parapets, lamp pillars and a small pavilion halfway; the side arms go.
5. **Ground**: one even green everywhere, flowers scattered like litter, no worn paths. → Golden dry patches, darker damp ground near water, worn earth by the paths and monuments, flowers in drifts, rock clusters, contact shadow at the foot of every monument and tree.
6. **Empty places** (between the long temple and the theatre; east of the wheel): → Life in clusters: paddy fields with bunds near the river, banana and areca groves, a banyan with a stone platform, a well with a pulley, marigold beds, a bullock cart and haystacks, grazing cattle, a few thatched huts, festoons along the path, boats on the river. (No deities or statues.)
7. **Whole valley view**: reads as a map: high and steep, flat light, the road loop is the boldest shape, the river a dark ribbon, the mountainsides one carpet of identical trees. → A lower three-quarter view from the south-east with the sunset beyond the river, so the water shines and leads the eye to the hill; deeper haze with distance; varied forest (rock bands, clearings, lighter and darker trees); the light pass below.
8. **Light pass**: cooler shadows against the golden key, rim light on the monuments, warmer lamps, a gentle vignette; checked on every stop.
9. **Found on the way**: a falling leaf near the lens draws as a large flat yellow diamond (still 7-07); fix with the ground pass.

Proposed order (each shown on a review sheet before the next): palms → shore temple shot → hill, rock and stairs → ground → empty places → whole valley view and light pass.

## Piece 1: coconut palms (11 December; sheet `review/palms.jpg`)

- Made entirely in code, no model download and no paid generation. One palm is built three times with different leans (5, 13 and 24 per cent) and drawn as instances.
- **Trunk**: a curved spine, 30 rings of 10 sides, slimmer toward the crown, a swollen foot, faint growth rings, a grey-brown bark texture drawn on a canvas.
- **Crown**: 22 fronds at golden-angle turns, the young ones upright, the old ones drooping; each frond a midrib with two rows of leaflets folded down in a V (a leaf texture drawn on a canvas: green above, dry brown below). Three dry fronds hang under the crown; two bunches of six coconuts.
- **Distance**: leaflets are thin, so they used to vanish when the picture shrank. The fronds now keep their leaflets at every distance (the cut-out is made a little bolder as the texture gets smaller).
- **Planting**: 76 palms (40 on phones) in clumps of two to five, clumps at least 14 m apart, mixed heights (16 to 24 m, with younger 6 to 10 m palms), leaning out of the clump and toward the water. Along the river's west bank and round the koothambalam (stop 8). They keep out of every set-up's line of sight and every monument's forecourt.
- **Motion**: fronds sway with the same breeze as the trees, with a flutter at the tips; trunks and coconuts sway without the flutter.
- **Bloopers kept for the film**: first render had black trunks (faces wound inside out), hairline fronds at a distance and coconuts glowing like bulbs.

## Piece 2: the shore temple over the water (11 December; sheet `review/shore-temple.jpg`)

- Stop 3's set-up is now a crane out over the river, downstream of the temple: camera 6 m above the water and 92 m from the temple, looking back north-west. The river fills the foreground, the ghat steps run in along the bank, and the towers are side-lit by the low sun.
- **Reflection**: a true mirror (a reflector) is drawn only on a 110 × 240 m stretch of the river by the temple, and fades into the worked-out reflection at its ends, so the rest of the river costs nothing extra. On phones the worked-out reflection alone is used.
- **First try** (camera 1.4 m above the water, closer) was dropped: the grassy bank hid the river.
- **Limit, said plainly**: from this height the bank takes most of the towers' reflection; the trees, the bathers and the foot of the towers show in the water. A higher crane would show more reflection and less of the evening sky; left as it is unless you want it changed.
- Camera set-ups can now give a fixed height above the water (`camY`) instead of a height above the ground.

## Piece 3: the granite hill, its terrace and stairs (11 December; sheet `review/granite-hill.jpg`)

- **Shape**: round its sides and back the hill's outline is lobed, and the slope breaks into uneven shelves where sheets of granite have peeled away. In front, where the terrace and stairs are, the old shape is kept exactly, so they still fit. Two lower crags behind it (24 m to the west, 15 m to the east) make it the top of a rocky ridge rather than a mound alone in the meadow.
- **Surface**: bare granite where the slope steepens, in broad sheets (the rock texture already in the site, tinted a warm pale grey); dry grass and dark scrub on the shelves; the face behind the letters is kept dark green, so the pale letters stand out against it.
- **Boulders**: 65 (fewer on phones) in about 20 piles on the sides, the back and the crown: a big stone with smaller ones round it, some resting on top, like the balanced boulders at Hampi. Made in code as stop 7's are (a ball pushed in and out by smooth noise, closed all round), but rounder and smooth-shaded; warm granite. They keep off the stairs, the terrace, the landing and the temple's plinth, and none stand right behind the letters.
- **Plants**: scrub at the foot of each pile and across the front (only low scrub between the arms and behind the letters, below the letters' tops); 11 trees (6 on phones) in the hollows and behind the temple, none in front of it. No long grass on bare rock.
- **Stairs**: the analysis proposed one straight stair up the middle, with the side arms removed. Not possible without moving the logo: the letters stand in the middle of the terrace, and from the terrace to the high landing the hill rises at 53 degrees. So the two arms stay, but they now climb through granite and scrub instead of lawn. The halfway pavilion was left out because it would hide the temple. If you want a single central stair, the letters would have to move to one side or forward; say if so.
- **Lamp pillars**: two tall stone deepastambhas (9.4 m, the lantern design at 2.6 times the size) on the high landing, either side of the last flight to the temple.
- **Terrace**: a moulded cornice under its top slab, two lines of shadow.
- **Bloopers kept for the film**: the first rock came out lilac; the scanned boulder, set up on the slope, turned out to be an open shell (stones like broken crates with black holes).

## Piece 4: ground with a history (11 December; sheet `review/ground.jpg`)

- **Colour fields**: the meadow is no longer one lawn. It lies in fields a few dozen metres across: deep green where it stays moist, straw-gold where it has dried (the gold also takes the dry-grass texture). The old broad patches stay underneath.
- **Wear and water**: bare, trodden earth along the path's edges, worn unevenly (more in some stretches than others, and most where the path bends). Dark damp green round every pond, the tank and the river bank.
- **Shade**: the ground under every tree and bush is darker and strewn with fallen leaves, so each stands in its own shade.
- **Long grass**: in drifts, thick at their hearts, with a few strays between, coloured by the ground they grow on (greener in the moist fields, gold in the dry). No long grass on the hill's bare rock.
- **Wildflowers**: about 6,000 (3,000 on phones), in drifts of one kind each: yellow sprays, marigold orange, white daisies, pink. They are painted in code on one small sheet, so they add nothing to the download. They show only near the camera; further off, the ground under a drift takes a faint tint of its colour so the drift still reads.
- **Granite in the meadow**: 14 small piles of the hill's granite (8 on phones) out in the open, with scrub at their feet, as landmarks between the stops.
- **Falling leaves**: were the size of a sheet of paper and could drift across the lens. Now leaf-sized, and any within a few metres of the camera shrinks away.
- **Bushes**: a little lighter and more varied in colour, so they read against the grass.
- **Still to do here**: the trunk of a tree seen from very close is a flat picture (piece 6, the light pass, will look at it). The valley is still empty of life from above: that is piece 5.

## Piece 5: the empty places, filled with life (11 December; sheet `review/hamlet.jpg`)

- **Where**: the open meadow east of the shore-temple road (between stops 1, 2 and 3) and the meadow west of stop 5 were the emptiest ground. Everything new keeps out of the camera's line of sight at every stop (each stop has a corridor from camera to subject, and nothing is placed in it).
- **Rice fields**: eight plots on levelled ground east of the road, divided by low earth bunds with grass along them. Five are green rice (about 4,000 plants, shown only near the camera), three are flooded and freshly planted, with water that catches the sky. A small tilled bed of marigolds by the yard.
- **A hamlet**: three round huts of mud and thatch round a trodden earth yard, each with a dark plinth, a doorway lit by an oil lamp, clay pots, a stone well with its pulley and brass pot, a line of drying saris, two haystacks, and a grove of banana plants behind (broad torn leaves standing up from a short stem, dead leaves hanging down it).
- **The great tree**: west of stop 5, one huge old tree on a two-step stone platform with nine small oil lamps round its trunk. Beside it, a threshing floor with three haystacks and a bullock cart resting on its shafts.
- **Found on the way**: in the pictures our trees are drawn from, the foot of the trunk is off-centre (for the great tree, about 8 m). We measured it in all twelve pictures and moved the great tree so its trunk stands in the platform. The other trees need no change, as nothing stands against their trunks; anything placed against a tree later must allow for it.
- **Boats**: four painted wooden boats (blue band, red line, tarred planks) pulled in on the river, upstream of the shore temple so they stay out of its shot.
- **Garlands**: marigold garlands, flower heads strung in bands of orange and yellow with short strands hanging from them, between the lanterns along the gateway avenue.
- **Honest limits**: no cattle. The free models we could find were low-detail and would clash with the realistic look; a good bullock would need to be made, or bought with the owner's approval. The flooded plots read pale from far off, more like slabs than water, though close to they hold the sky. The hut walls are smooth; a closer look would want more texture. The view of the whole valley from the gateway still does not show the hamlet: that is piece 6.
- **Cost**: all made in code; no downloads, no credits.

## Piece 6: the whole valley, and the light (11 December; sheet `review/whole-valley.jpg`)

- **The whole-valley view**: was high and steep and read as a map. Now a lower three-quarter view from the south-east (about 21 degrees down instead of 34): the monuments stand up in the side light, the logo on the hill faces the camera, and the river comes in from the right as a leading line. Four cameras were tried (`making-of/material/7-55`); the view from the east had the best river but put stops 5 and 7 on top of each other and showed the logo edge-on.
- **On a phone**: the old phone view already looked past the edge of the land and out of the sky. The phone now takes the same south-east angle, looking down more steeply, with all nine stops in frame and no edge. Pulling the camera back by hand also looks down more the further out it goes, so the edge stays hidden.
- **Woods and clearings**: on the slopes the trees now stand in masses with open grass between, thinning out high up, and their colour goes in patches (darker woods, lighter yellower stands). The trees are taken away only after all are placed, so every tree near the stops stays exactly where it was.
- **The river from afar**: seen from far and high it now holds the pale evening sky, a cool ribbon through the warm land, instead of a black one. Close shots of the river (the shore temple) are unchanged.
- **Light**: when a shot looks toward the low sun, the edges of all stone (monuments, stairs, platforms, the logo) catch a warm rim of light. Shade is a little cooler against the gold. The lamps and vignette were already warm and soft and are unchanged.
- **Checked**: stops 2, 3, 5, 6 and 7 after the change; nothing near them moved.
- **Still open**: stop 7's foreground (a rock and a log in front of the pavilion) is cluttered and wants its own composition pass. A cliff at the river's gorge shows at the top right of the whole view; it reads as rock, but could be dressed.

## Stop 7 and the owner's list of seven (11 December)

Owner: "Fix stop 7 next", then: panels text only with no numbers or "Stop" label and no picture, open directly; more people (musicians at Rollingstone, a crew shooting at Studio Services); aqua-blue water; a bigger pond with more lotus and lilies, and the flicker fixed; lamp posts placed with purpose, not in runway rows; a cinematic sky with passing clouds; stones pulled back where they crowd a monument. Then, on sound: "too loud especially the water and wind … remove some dongs and bangs, keep it soothing".

Agreed order: sound, people, panel, water and pond, lamp posts, sky, stones. One review per piece.

- **Stop 7 (done)**: the rock and the log in front of the pavilion were one boulder of the stop's Hampi pile, seen from close to; the two lamp posts were road lamps. Any boulder of that pile near stop 7's line of sight and any road lamp standing in it are now left out (the other boulders keep their places). The grass in front is kept open for the musicians.
- **Seen on the way, for the stones piece**: the big boulders behind the hall's right end stand against it; that is the kind of overlap item 7 is about.

## Sound, softened (11 December; owner: "make it smoother … keep it soothing environmental"; preview `making-of/material/7-60-sound-after-softening-60s.m4a`)

- **Taken out**: the hill temple's bell, the hand bell at the lamp, the drops in the water, the river's bright glints, and the drum in the score. Nothing now strikes or clangs.
- **Softer**: the river is a low, slow wash with a gentle babble; the wind is lower in pitch and quieter (it still grows a little on high); leaves only rustle near the ground under trees; the rush of air in flight is a low hush; the laps at the water's edge are slow swells; the koel calls about once every one to two minutes. The sarod's pluck is softer, and the score plays at 0.2 of its old level (was 0.25).
- **Levels** (same 60 s offline flight, all sound together): meadow about −30 dB (was −27), river bank −28 (was −20), at the lamp −29 (was −24), hilltop −33 (was −21); the loudest moment anywhere −15 dB (was −4.5). On its own, the river is now about −31 dB and the score about −32 dB, so neither drowns the other.
- **Limiter**: a gentle one, only for the rare peak. Set low, it had been pulling the quiet sounds back up, which is why the first softer mix measured no quieter.
- **Still to decide** (unchanged): sound starts when "Enter the valley" is clicked; it could instead stay off until the Sound button is pressed.

## Render quality: the owner's AI video (11 December; sheet `making-of/material/7-61-quality-test-blue-hour.jpg`)

Owner, with an 8-second AI video of a Kerala hall at blue hour: "Can we achieve this quality … not the structure, the visual render quality".

- **What makes the video look that way**: a deep blue sky against warm lamps (colour contrast), many small lamps that really light the building, a wet stone floor and a pond full of long reflections, mist that separates near from far, crisp carved materials, and a simple frontal shot with the sky above the roof.
- **Test**: stop 8 relit in the live site (light only): moonlit blue ambient, a dark blue sky and haze, a warm light at the brass lamp, four under the eaves and one inside the hall. It got most of the mood at once.
- **Still missing for a full match**: sky in the shot; wet stone floors before the stops; sharper roof and wood materials; night versions of the tree pictures (they are drawn unlit and glowed yellow-green); low mist; lamps at every stop. The finest carving and fully soft, bounced light are beyond a live 3D page on a phone; an AI video paints every frame offline, a browser must draw 60 a second.
- **To decide**: move the whole valley from golden evening to blue hour (the test's look), or keep the golden evening and only borrow the lamps, reflections and mist. Optional extra, paid and only with approval: a short AI clip at each stop, made from our own render so it matches, played when the camera arrives.

## The owner's list of nine (11 December; replaces the list of seven)

Owner: 1 people (musicians at Rollingstone, a crew shooting at Studio Services); 2 panels text only, no numbers, no "Stop" label, no picture, open directly; 3 water aqua blue, a bigger pond with more lotus and lilies, the flicker fixed; 4 lamp posts placed with purpose; 5 a cinematic sky with passing clouds (part of the blue-hour change if chosen); 6 stones pulled back where they crowd a monument; 7 sharper materials, and the rice fields used in the foreground or background of shots; 8 no numbers on the whole-valley view; 9 the card shows its content directly, no picture and no stop number.

Order: people, then panels and valley numbers together (2, 8, 9), water, lamps, sky, stones, materials and fields. One review sheet per piece.

## People at work (11 December; sheet `making-of/material/7-62-review-people.jpg`)

- **Rollingstone Recording Studio (stop 7)**: four musicians on cane stools on a red durrie on the open grass before the hall: tanpura (green saree), singer at a microphone on a stand (white dhoti), veena across the lap (indigo saree), mridangam (with a second microphone). Hands move on the strings and drum heads.
- **Studio Services (stop 6)**: a film unit shooting with the temple as its set, to the left of the stop's view: two actors in costume (red saree; maroon and cream), the director in a canvas chair at a monitor, the camera on a tripod with its operator, a boom operator with the microphone over the actors, a soft light and a gold reflector.
- **Ground**: the long grass and flowers thin out where the crew works and where the musicians sit, so nothing stands in front of them.
- The valley now has 24 people. All in code with the free figure set already used; no credits.

## Panels and numbers (11 December; sheet `making-of/material/7-65-review-panels.jpg`)

- **At a stop**: the words open by themselves as the camera lands (the service, its line, its parts and its button). No picture, no "Stop" label, no number, no Open button. The view slides aside (up on a phone) so the monument stays clear. Opened this way it does not take the keyboard focus.
- **Closed** with the cross: a small card with the service's name, its first line and "Read more", which opens the words again. It also shows the destination's name during a flight.
- **The hill**: a card with words only (the studio's name and its one-line intro).
- **Whole valley**: no numbered badges. Each monument has an unseen target round it; pointing shows the name of its service by the pointer, a click or tap flies there.
- **Bar and menu**: the bar has dots for the nine stops (their names on hover and for screen readers), with "Whole valley" and "Creativeland" in words; the menu lists the names with no numbers.
- **Phone**: the panel is a little shorter (54% of the screen, was 62%), so more of the monument shows above it; its words scroll.
- **Left as it was**: the plain version without 3D (`?plain=1`) still shows the draft pictures, as a fallback; say if they should go there too.

## Water, part one: the flicker (11 December; `making-of/material/7-66-flicker-map-tank-before-after.jpg`)

- **Found by measuring**: frames rendered one at a time at 60 a second, once with time running and the camera still, once with time frozen and the camera creeping; pixels that pop between frames marked red.
- **Stepped tank**: the water lay exactly level with the top of the lowest dry tier; it now lies 12 cm below it.
- **Theatre**: the upper aisle steps were exactly level with the seats; they now stand 2 cm proud.
- **Not flicker**: palm leaflets, long grass and the lamp flames change between frames because they move. They are left as they are.
- **Rule from now on**: no two surfaces at the same height where they overlap.

## Preview on Vercel (11 December)

Owner: "give me preview link on vercel … browser link is on priority". None of the three Vercel projects on this repo serves the valley (their folders are `site`, `portfolio` and `book-my-friend`), and the Vercel token saved on this environment is rejected as invalid. Ways forward: a fourth Vercel project for the folder `creativeland-studios-v2` (then every push makes a preview), or a fresh token in the environment's settings.


## Water, part two: aqua, a bigger pond, lotus and lilies (11 December; sheet `making-of/material/7-67-review-water.jpg`)

- **Aqua water**: every water now has its own colour, the aqua of clear water seen from above: deep teal in the middle, paler where it shoals toward the edge, with a little light scattered back up out of it. Seen low across, the water still mirrors what stands beyond it; looking down into it, the aqua shows.
  - The stop 8 pond and the stepped tank (both with live reflections): the brighter aqua.
  - The meadow pond, and every pond and the tank on phones (no live reflection): a deeper aqua, and the sky in them takes the same tint, so they never read as a swimming pool.
  - The river: the same aqua, darker, paler over the shallows along its banks.
- **Bigger ponds**: the stop 8 pond is 36 by 22 m (was 22 by 16), its middle moved 3 m toward the hall so its near edge stays where the camera had it; the stone lamp now stands in the water at the far edge. The meadow pond is 30 by 19 m (was 22 by 14). Everything round them (trees, palms, people, damp ground) keeps clear of them by itself.
- **More lotus**: twice as many sown in the ponds, and 230 in the tank (was 150). At stop 8 they are thinner where the hall's reflection lies, so it stays clear.
- **Water lilies** (new): star-shaped flowers of narrow pointed petals that open flat on the water beside the pads: most white, some pink, a few pale blue. About three pads in ten carry one.
- **Pads**: a darker, true green with fine veins and a darker rim; they no longer go white with the sky. A few young ones are bronze. The lotus leaves that stand above the water are a little darker too.
- **Not changed**: the small white sparks of the evening sky on the water are as before; the near rim of the stop 8 pond on phones shows its stone edge (seen before too).

## 3D sound (12 December; sheet `making-of/material/7-69-review-sound-3d.jpg`)

Owner: "Yeah add and make the world even better." (approving surround sound).

- **How it works**: every sound with a place in the valley is now a source at that place, heard through the browser's 3D audio (HRTF, the head-related filtering used for headphones; plain left-right panning on phones). The listener is the camera: where it stands, where it looks and which way is up. On a cut between stops it jumps; during a flight it glides.
- **River**: three sources along the river, upstream, abreast and downstream of the camera, each a deep wash plus a slow brighter swell. It fades with distance (fully gone 340 m from the river).
- **Crickets**: seven, each on dry ground 8 to 30 m round the camera, never in the river, a pond or the tank. When the camera moves more than 45 m, they fade and settle round it again.
- **Birds**: each phrase sings from a real tree or palm 15 to 60 m off; the koel from one 40 to 110 m off.
- **Water lapping**: from the nearest edge of the nearest water (the tank, a pond or the river bank).
- **Wind, leaves, air**: all round, as before (they have no one place).
- **Musicians at stop 7** (new): a veena and a tanpura play from the musicians' mat, a real plucked-string sound made in code (Karplus-Strong, with the buzz of a veena's bridge). Raga Bhoopali, nine short phrases with bends between notes; a tanpura drone underneath, its four strings plucked in turn. Heard from about 75 m, full from 40 m; at stop 7 the film score steps back to 15%.
- **Loudness**: every view stays within about 2 dB of the level approved on 11 December (table on the sheet).
- **Fixed in passing**: the score's sarod had been silent since 11 December (a comment had swallowed the line that plays it).

## Sky with passing clouds (12 December; sheet `making-of/material/7-72-review-sky.jpg`)

Item 5 of the owner's list of nine. Blue hour stays the owner's choice (to be shown as a variant); this is the evening sky.

- **Two layers from one photograph**: the CC0 sky photo (`tex/sky.webp`) is split into its light (a heavy blur of it, 1024 by 273) and its clouds (the photo divided by that light). The light stays fixed, so the glow round the sun never moves; only the clouds travel. The light is worked out in the page as the photo arrives, in half floats: first made as a picture file, it was stored in 8-bit steps squeezed into blocks, and looking up, the glow round the sun showed as rings and squares (found in the third valley analysis).
- **Passing**: the clouds turn slowly about the zenith, once round in 50 minutes (0.12 degrees a second), so they pass across the sky and each takes the light of the part of the sky it moves into; the glow round the sun stays put. With reduced motion turned on in the browser the clouds stand still. (First they were laid on a ceiling 2.5 km up and carried on a wind, two copies taking turns; see the third valley analysis for why that went.)
- **Grade**: gold low down and toward the sun, dusk blue overhead (a little darker high up), lit cloud faces warm (peach away from the sun, gold toward it), cloud undersides a cool slate, colour slightly richer than the photo.
- **Result**: the blown-out white sky and the glare over the ridge at stop 2 are gone; the snow peaks stand against blue and broken cloud.
- **Tried and dropped**: clouds drawn in code (noise on a ceiling 1.5 km up) looked like grey smudges; the first photographic drift was far too bright and clipped to cream white.


## Stones pulled back from the monuments (12 December; sheet `making-of/material/7-74-review-stones.jpg`)

Item 6 of the owner's list of nine ("pulled back where they crowd a monument, for example behind the stop 7 hall").

- **Rule**: a monument stands clear in its own shot. No stone may stand behind it, inside its outline as the camera sees it, unless it is far enough back to read as distance (40 m plus 12 m for every metre of the stone's size). The rule runs on every stop's two shots (wide and phone) and covers the meadow boulders, the scattered rocks and the piles on the temple hill.
- **Hill piles go whole**: when one stone of a pile on the hill breaks the rule, the whole pile is left out, so no half-pile is left hanging on the slope. The other piles keep their exact looks.
- **Stop 7**: the two great stones behind the hall were part of the stop 7 model itself (a ridge of nine boulders), so the rule could not see them. The ridge and the ground pad under it are gone; the hall now stands against the slope and a tree.
- **Stop 6**: the hill's boulders no longer sit on the pavilion's roof line.
- The open meadow keeps its scattered boulders; only the ones in a monument's way went.

## Lamps placed with purpose (12 December; sheet `making-of/material/7-75-review-lamps.jpg`)

Item 4 of the owner's list of nine ("placed with purpose, not in runway rows").

- **Before**: a post every 15 m along both sides of the pilgrim path, which read as a runway.
- **Now 8 lamps, each with a reason**: one where the way in from the gateway meets the path; six on the outside of the sharp bends, each at its sharpest; one at the hamlet, where its yard opens on to the path. A lamp would also go halfway along any stretch left dark for more than about 110 m, but with these in place none is.
- **Kept apart**: none stands in a shot's line of sight, in water, near a monument, within 16 m of a stone lantern that is already there, or within 45 m of another path lamp.
- **One kind of lamp**: the path lamps are the valley's own stone lantern (a lantern on a turned stone column with an eight-sided base), a little smaller. A carved timber post with a hanging brass lamp was tried first; from a few metres off it read as a street lamp.

## Valley analysis 3: every flaw found, and fixed (12 December; sheets `making-of/material/7-76-review-fixes-land.jpg` and `7-77-review-fixes-stops.jpg`)

Owner, 12 December: "Do a through analysis, change things if needed, this needs to be the best without any flaws. Should win awards". Every stop, wide and on a phone, plus the whole valley, the hill, the sky looking up and the far edges, was rendered and looked over. What was found, and what was done:

- **The edge of the land**: the foothills round the valley climbed into walls 500 to 750 m high ending in a sheer cut, seen at the right of the hill view and the top right of the whole-valley view. They now rise ever more steeply, then level off into a broken upland about 300 m up.
- **The river's way out**: it left straight north, and its gorge wall stood in the corner of the whole-valley view. It now bends away north-east, out of every view. Its gorge is cut out of the foothills and its walls carry the same ridges and gullies as the slopes above (24 m up and down), so the sunlit wall is not one smooth slab. Where the gorge began the foothills used to drop 120 m in one step, and its shadowed foot showed as black notches.
- **The sky follows the camera**: it stood round the middle of the valley, so from the whole-valley view on a phone a black hole opened over the mountains, and away from the middle the sun's glow sat off the true sun. It is now drawn round whichever camera looks at it, as if endlessly far off.
- **Rings and a grey smear in the sky**: looking up, the glow round the sun showed as rings and squares, and toward the head of the valley a grey patch ringed with steps came and went. Three causes, all fixed: the sky's light came as an 8-bit picture file (now worked out in the page in half floats); the photograph's own 8-bit steps were drawn out by the colour grade (now smoothed where the sky is even, keeping the cloud edges sharp); and the wind that carried the clouds dragged the photograph's top, stretched thin round its pole, down to 25 degrees above the horizon within minutes, while the two cloud copies that took turns left the whole sky soft and grey for half a minute in every five and a half. The clouds now turn slowly about the zenith instead: they still pass, the photograph's top stays overhead, and no hand-over between copies is needed.
- **Steep ground and rock**: textures laid on from above were dragged down the slopes in streaks. Ground and rock are now laid on from the side as well where the slope is steep, so the grain stays sharp.
- **The meadow**: far off, grass clumps thinned to their dark hearts and dotted the meadow with dark specks; clumps on slopes turned from the sun still caught it and stood out as pale puffs (behind the stop 7 hall); straw clumps dotted the green lawn; far flower heads read as pale specks; bushes seen in the open read as dark specks. Now the blades hold as a clump shrinks and take on the ground's colour with distance, the grass glows gold only where the ground faces the sun, every clump takes its colour from the ground it grows on, flowers fade out between 45 and 95 m, and bushes are a third lighter than the trees.
- **The theatre's projector**: a plain dark box, it read as one. It is now a film projector on a stone plinth, its brass lens on the screen and two reels standing up on top.
- **Trees that stay put**: every tree, bush, stone, grass clump and flower drew from one run of random numbers, so any change anywhere reshuffled the whole valley. Each spot a tree may take now draws from its own place in the list, and each kind of plant and stone has a run of its own. A change in one place moves nothing elsewhere.
- **People and lanterns kept clear**: a young tree could grow in the middle of the film unit at stop 6, in front of the boom operator and a lantern. No tree or bush now stands on the ground where the film unit and the musicians work, or on a stone lantern's spot.
- **Stop 9, through the gateway**: with the trees reshuffled, two stood in the line through the gateway and hid most of the CREATIVELAND letters on the hill. What shows through the gateway, out to the letters 300 m beyond, is now kept clear of trees, as a wedge from the camera widening to the letters' width. The camera also stands on the line from the letters through the middle of the gateway, so the name sits centred in its opening (square on, the C stood behind the left pillar); at rest it only pushes in along that line (its slow drift round slid the letters behind a pillar); and on a phone it stands as close as on a wide screen, 37 m, the gate's feet just out of frame (from 67 m back the opening was too narrow to hold the name). Only trees are taken out of the wedge, and only after everything else has been placed: kept out as things were placed, the change moved bushes and the meadow's granite piles into four other shots (a boulder cut off in the corner of stop 1, a new one in the meadow at stop 5). The scrub and trees on the hill and the meadow's granite piles now take up their random numbers exactly where they stood on 12 December, so a camera moved later moves a few bushes at most; they were checked to stand exactly where they were in the shots on the stones sheet (7-74).
- **The theatre from behind**: its outer wall was the dark stone of the seat risers, bare, and from the hill view it read as a plain red-brown box beside the hill. It is now dressed in the theatre's warm stone: a moulded plinth, a band of moulding and a coping along the top, and pilasters all round.
- **Far water**: a water whose mirror is off (the camera too far to draw it) held the open sky, bright as the sky itself, and from stop 4 the flooded rice fields were white sheets. Low in the water now lie the dark trees and hills, as in the waters that have no mirror at all. And the young rice standing in the flooded fields is only drawn out to 90 to 170 m; beyond that the fields were bare water, slate-blue panels from the whole-valley view. The water now takes the young rice's green where the seedlings fade, more of it the lower the eye, so the flooded fields read as young rice from every distance. Stop 2's mirror, close by, is unchanged.
- **Checked and left as they are**: the pale crag seen through the stop 6 pavilion (natural granite); a haze bank over the river in the whole-valley view (the drifting evening haze); thin bright rims along the foothill crests at stop 7 (the low sun catching the ridge tops).

## Fields in the shots: stop 2 over the flooded rice (12 December; sheet `making-of/material/7-78-review-fields.jpg`)

Item 7 of the owner's list of nine ("The agrculture land is good we can use it in foregorud or background").

- **Stop 2's shot** now looks from low beside the flooded rice fields: the distribution tower stands over them and again in their water, against the snow peaks. (Before, it looked from the meadow to the south-east, into the evening sun.)
- **The fields**: the two flooded fields one behind the other in the middle lie between the shot and the tower, so the tower is held in both (the far one was green, and the tower had no reflection).
- **The water**: still water a hand deep over dark mud, barely ruffled, holding its reflection against the dark, without the glitter of open water. It was a pale grey-green, and seen low across it read as a grey slab strewn with white sparks.
- **On phones too**: phones draw no water mirrors, to keep them fast; the rice fields alone get a narrower one, since holding the tower is what they are in the shot for.
- **Elsewhere**: the fields and the hamlet also open up behind the Preview Theatre (stop 4).
- **The reflection kept in view** (13 December, sheet `making-of/material/7-80-review-reflection.jpg`): checked as a visitor sees it, with the panel open and the bar of stops along the foot of the screen. Two things hid the reflection. On a computer the bar stood right over it. And at rest the camera drifted round, as at every stop, 5 m sideways over half a minute; with the fields a few metres off, the flooded field under the tower slid away and a planted one, which holds no reflection, took its place. Now at rest the camera only pushes in, as at stop 9. On a wide screen the lens is a little wider (45 degrees instead of 40) and the picture sits a little higher, so the tower has room above it and its reflection stands clear above the bar. Only the lens changed, not where the camera stands, so no tree, stone or lamp moved with it. Phones keep their framing.

## Sharper stone on the monuments (12 December; sheet `making-of/material/7-79-review-stone.jpg`)

Item 7 of the owner's list of nine ("Sharper Material"). No credits used: the sharper stone comes from the original model files.

- **The gap**: each monument's colour and relief were reduced to 1024 px for the download. Spread over a 52 m tower, that left carvings, friezes and mouldings soft in the stop shots on a sharp (high-density) screen, and blurred close to.
- **On computers**: each monument also comes at 2048 px (`models/hd`, 25 MB for all ten, made from the original 2048 px files the 1024 px ones were reduced from). They are fetched for a monument when the camera sets off toward it, about 2.6 MB a stop, decoded off the page's own thread, and put on as the camera lands, when it is all but still, so the moment it takes to hand them to the graphics card cannot show as a stutter in flight. The two stops visited last keep them; an earlier one goes back to 1024 px and frees the memory.
- **On phones**: they keep 1024 px. On a phone's screen the difference hardly shows, and the download would cost the visitor.
- **Everywhere**: the monuments' textures, and the boulders', are now read along the slant (8x anisotropic filtering, as the ground's and the hand-built stone's already were), so a wall going away or a step seen from above stays crisp instead of blurring to the coarsest level.
- **Checked**: the ground's textures already hold about 300 pixels to the metre where the camera comes close, so they were left as they are.
- `?hd=0` on the page's address turns the sharper stone off, for comparison.

## The name at the hill stop, whole and clear (13 December; on sheet `making-of/material/7-79-review-stone.jpg`)

Found while checking the sharper stone at the hill stop.

- **STUDIOS was half hidden**: two lanterns at the head of the main flight, and the torch-bearer beside them, stood on the terrace in front of the letters, and from the hill's own shot (and through the gateway at stop 9) they covered the S, the O and the last S of STUDIOS. From the hill camera, below the terrace, anything standing on the terrace in front of the letters covers part of them, so the two lanterns are gone (the flight keeps its lanterns at the foot and on each landing) and the torch-bearer now waits on the upper landing, between its lanterns.
- **On a phone the C was cut off**: from 150 m the frame was 52 m wide at the letters, which are 54 m wide, and a little off-centre, so it read REATIVELAND. On phones the lens is now a little wider (60 degrees instead of 50) and shifted, so the whole name stands in the frame, centred. Only the lens changed, not where the camera stands, so nothing planted round the valley moved with it.
- **The foot of STUDIOS**: the tops of the main flight's side walls showed against the foot of the S, T and O. The walls now sweep down over their last 2.5 m to meet the terrace, and the letters stand on a plinth 0.9 m high instead of 0.5 m. The lanterns on the upper landing are drawn at 0.85 of full size, so their tips stay below the letters on a phone as well.
- **Checked**: the letters' outline was worked out from both hill shots, wide and phone, before and after. Nothing on the terrace now crosses the name. The lamps along the roads were compared one by one with the previous version and none moved.
- **The picture a shared link shows** (`media/share.jpg`, 1200 x 630, which the page's link-preview tags already named but which did not exist): drawn from this hill shot at twice the size and reduced, so the name reads clearly in a message or a post.


## Every stop as a visitor sees it (13 December; sheets `making-of/material/7-81-review-phone-panel.jpg` and `7-82-review-every-screen.jpg`)

Part of the third look over the valley ("Do a through analysis … without any flaws"). Each stop was checked the way a visitor gets it: the panel open, the bar of stops along the foot of the screen, the bar across the top, and the whole half-minute rest, on a laptop (1280 x 720) and a phone (390 x 844).

- **On a phone the tops were cut**: the open panel takes the lower half of a phone's screen, and the picture slid up by half the panel so the foot of a monument stayed clear of it. A tall monument then lost its top under the bar across the top of the screen: the crowns of the stop 2 and stop 5 towers, and the finials on the stop 8 hall's roof. The stop 3 crown and the stop 9 lintel touched it.
- **Now**: where the top would be cut, the picture is set so the monument's real top (measured from its model, finials and all) stands just under the top bar, while the point the shot aims at stays above the panel (at stop 8, the lamp in the pond). Where the room between the two bars is too small for both, the lens widens until it fits, with at most an eighth of the monument, its plinth, tucked behind the panel's edge. Only stop 2 needs that, while its panel is open. It is worked out from where the camera ends its rest, so the slow push-in cannot cut the top again. Stops 1, 4, 6 and 7 already fitted and are as they were; the hill stop shows its small card, not the panel.
- **Closing the panel** brings the picture back to the shot as composed, the lens easing back over about half a second.
- **On computers at 1280 x 720 and up** every monument and its foreground stood clear of the panel and the bar, at landing and at the end of the rest, but for the rim of the stop 1 wheel at 1280 x 720 (part two). At stop 4 the stop 2 tower, 110 m behind the screen, runs out of the top of the frame. It is left that way: the screen and its seats are the subject, and the tower reads as scale behind them.
- Only the lens and the picture's place in the frame change, never where the camera stands, so nothing planted round the valley moves with it.

**Part two: every kind of screen, the panel open and closed (sheet 7-82).** The same check on phones held upright and sideways (390 x 844, 360 x 740, 430 x 932, 844 x 390), tablets held upright (820 x 1180, 768 x 1024), small laptops (1024 x 768, 1180 x 820) and computers (1280 x 720, 1536 x 864, 1920 x 1080).

- **What was still cut.** On a phone with the panel closed, the crowns of the stop 2 and 5 towers sat under the top bar. On a phone held sideways the bar hid the tops at stops 2, 3 and 5, panel or no panel, and the stop 1 wheel and the stop 9 lintel touched it. On a tablet held upright the panel stood down the right, over half the picture and mostly empty, the monuments cut at its edge and the stop 2 and 5 tops under the bar. On a 1024 x 768 laptop the stop 2 and 5 tops touched the bar, and at 1280 x 720 the rim of the stop 1 wheel grazed its corner. With the panel open on a phone, the stop 9 lintel still touched it.
- **Now, one rule for every screen**: wherever the bar across the top (or the card, where it stands up there) would cut a monument's top, the picture slides down just far enough to keep the top 18 px clear of it, and the lens widens only as far as it must to keep the monument's foot out from behind the panel, the card or the bar of stops. It is worked out from the model's real crown: the top of every part of its upper two fifths, so the gateway's lintel counts as much as its tallest tip (part one used the model's top seventh only, which missed the lintel). Where nothing is cut, as at every stop on 1536 x 864 and 1920 x 1080, the shot is exactly as composed.
- **A tablet held upright** takes the panel along the foot of the screen, as a phone does (centred, up to 640 px wide, 40% of the height), and each monument stands whole in the room above it.
- **Stop 5's crane stands 21 m up instead of 18.** Sliding the picture down to keep the tower whole brought the skyline of the far western hills to the very top of the screen, and the evening sky glowing through a dip in them showed there as a pale half disc over the bar, like a sun or a moon cut off (on a phone, and on a 1024 x 768 laptop). From 21 m the hills stand higher behind the tower, out of the frame. Looking down a little more put the tank lower in the frame, so on a wide screen the lens is a little wider (44 degrees, was 42) and the picture a little higher (`syW: 0.067`): measured at 1920 x 1080, 1536 x 864 and 1280 x 720, the tank's water stands exactly where it did above the bar of stops, and the tower's top now has 34, 27 and 22 px under the top of the screen (18, 15 and 12 before).
- **Stop 2 keeps its reflection** on a laptop or tablet with the panel closed: the fit also keeps the reflection of the tower's lower third above the card or the bar of stops (`keep: 0.35`).
- **Left as it is**: on a phone held sideways, at stop 5 a small patch of evening sky shows over the ridge of the far hills in the top left corner. On so short a screen the top edge runs along that ridge; widening the lens there (tried at 8 and 16 degrees) only showed more notches of sky along it.

## When things go wrong, and visitors who need more care (13 December; sheet `making-of/material/7-83-review-robustness.jpg`)

Part of the third look over the valley. Checked in a real browser on a phone (390 x 844) and a laptop (1280 x 720).

- **A graphics card reset**: when a phone switches apps or a laptop wakes from sleep, the browser can take the graphics card from the page and hand it back. The valley came back about a quarter darker, because the light from the sky, worked out once as the page loads, was not worked out again. Now it is, the moment the card comes back, and phones draw their shadows again at once (they otherwise redraw them only now and then). Measured at stop 3 before and after a forced reset: brightness 82 then 62 before the fix, 80 and 81 now.
- **JavaScript turned off**: the page sat on "Building the valley…" for ever and never said why, and its link to the plain version only reloaded the same page, which needs JavaScript too. Now a short note says the valley is drawn by JavaScript and asks the visitor to turn it on and reload; the loading line, the button and that link are hidden.
- **Less motion**: a visitor whose device asks for less motion already got cuts instead of flights, no resting drift and nothing swaying. Now the panel and the menu also fade in instead of rising, the picture moves at once when a panel opens or closes, and the bar of stops jumps to the current stop instead of gliding.
- **The same pace on every screen**: the picture's slide as a panel opens or closes went by frames, so on a 120 Hz phone it ran twice as fast as on a 60 Hz laptop. It now goes by time, about half a second everywhere.
- **For screen readers** the 3D picture is now described as "An evening valley in 3D, where each monument stands for one of the studio's services" (it said "3D valley with models").
- **Checked and left as they were**: a phone loads 17.4 MB in 79 requests, none failing (models 10.6 MB, textures 5.4 MB, the 3D library 0.9 MB); no errors on the page; the keyboard goes through the controls in a sensible order, with a visible ring on each; textures are added only as new stops are visited, never twice; the plain version reads in order. On a phone each stop costs 124 to 687 draw calls and 1.5 to 2.9 million triangles a frame.

## Camera flights keep clear (13 December; sheet `making-of/material/7-84-review-flights.jpg`)

Part of the third look over the valley. A lens check flew all 110 flights (between every pair of stops and the whole-valley view) frame by frame, exactly as the page flies them, on a phone (390 x 844) and a laptop (1280 x 720), and 15 times a second drew what the lens saw close up.

- **What it found**: nothing kept the flights clear of what stands in the open. On a phone 5 of the 110 flights brought something within 3 m of the lens, on a laptop at least 3. Coming down into stop 9 the camera went through the marigold garland and the top of a lamp pillar beside the gateway, the flower heads filling the screen as big faceted balls; on the river bank it brushed palm crowns and trunks, on the way to and from stop 3.
- **Now**: a flight keeps 2.5 m from everything tall in the open: palm trunks and crowns, the photographed trees, the lamp pillars, the garlands on the way in, the well, huts, haystacks, banana clumps and lanterns. Where one stands beside a set-up, in the way of the camera coming down into it or rising out of it, that stretch is flown along the clearest straight line (coming down, the set-up's own line from behind it first). What is still in the way in mid-flight is cleared by moving the path itself, over a low thing or round a tall thin one, eased in and out over 20 m either side, and the finished path is looked over again until nothing is in its way. A flight that was clear is flown exactly as before.
- A palm's crown is kept clear by how far its fronds really reach, measured from each kind of palm's own fronds: 0.30 of the palm's height round the top of the trunk, from 0.69 to 1.19 of its height (the first guess, 0.32 round and 0.76 to 1.15, left out the drooping fronds and the young ones standing up).
- Where two palms stand so close that their crowns all but meet, as on the river bank between stop 9 and stop 3, there is no way round between them: going round one pushed the path into the other, back and forth. So what is still in the way after two goes at going round is flown over instead, the path rising just enough to clear the crowns and easing down past them.
- **Result**: on a phone and on a laptop all 110 flights now keep everything at least 3 m from the lens, against 5 on a phone and at least 3 on a laptop that did not before. Keeping the camera over water 2.5 m above the water's face (next section) moved none of them.
- Stop 9 is now come down into along the gateway's own line, from behind the camera, clear of the garland and the pillars.

## Turning the view by hand keeps clear (13 December; sheet `making-of/material/7-85-review-hand.jpg`)

Part of the third look over the valley. At every stop the view was turned as a drag turns it, every 2 degrees out to 134 either way (all the way round for the whole-valley view), at four settings of the hand: the shot's own distance, about half of it, the nearest zoom, and tilted as low as it may go. At each turn the scene was drawn from the camera with its real shaders and the share of the picture nearer than 1.3, 2 and 3 m counted.

- **What was wrong**: the camera swung round on its circle into whatever stood there, and the zoom came to 18 m from the point the shot aims at, whatever stood there. It went into the theatre behind stop 2, the stop 2 tower behind stop 3, a palm's crown and trunk at stop 8, the little shrine beside the stop 9 gateway, a granite stone on the hill and a photographed tree at stop 1; and at the nearest zoom into the stop's own monument: the stop 2 tower, the theatre's screen house, the stop 5 tower, under the stop 7 hall's roof among its pillars, and against the hill temple's paving.
- **Now**:
  - At a stop the hand turns the view up to 110 degrees either way from where it took hold; past that the drag gives less and less, and on letting go the view eases back to 110. Turned on round, the camera would swing into the next monument. The whole-valley view still turns all the way round.
  - It keeps 4 m from the stop's own monument, measured from the monument's own triangles on a 3 m grid, its tall parts taken as solid down to the ground. What holds the point the shot aims at (the stop 2 tower, the theatre's screen house) it always stands out of: the zoom stops at the first wall on its line, and where a turn would carry the camera into the monument it stands back along its line, coming in again to the zoom asked for as the turn goes on round. A part further out (the hill's letters, seen from beside the temple) it gets round on whichever side it is on, in front or behind, so a turn never throws it through or behind one; only a zoom out takes it past one, at a cut, so the zoom out never sticks. However fast the turn, it is never more than 1.5 m into that room.
  - It rises over what stands low in its way, up to 7 m: lamp pillars, garlands, huts, haystacks, the well, bushes, boulders, the shrine, plinths and steps, the stop's own floors and platforms and the theatre's seats. It eases up as it nears one and down past it, and counts from where the hand took hold, so taking hold never moves the camera.
  - The stop 7 hall is one storey, its roof only 8 m up, so its eaves are taken with its roof as one mass: at the nearest zoom the camera stands back just outside the end of the hall and looks down the colonnade, instead of rising 7 m over the eaves and skimming across the roof.
  - A palm, a big tree or a lamp pillar it would stand in, it comes in short of, on the near side, as a camera on a boom does in a game, judged at the height it will stand once risen, so a rise over something low never carries it into a crown. Another monument a turn would carry it into (the hill's letters, swung round from the theatre at stop 4) it comes in short of too.
  - Over water it keeps 2.5 m above the water's face. Until now it kept 2.5 m above the ground, and under water the ground is the river's bed, the tank's pit or a pond's basin: at stop 3, tilted as low as it goes and turned 76 to 110 degrees, the camera stood on the river's face, and at 90 degrees a metre under it, the whole picture a pale haze. No set-up and none of the 110 flights comes that low over water, so none of them moved.
  - Beside steep ground it also rises to stand 2 m from it every way: over the ground straight below it keeps 2.5 m, but on the hill's flank, tilted low at stop 4 or turned far round at the hill stop, the slope beside it came to 1.2 m. A new check that measures the ground itself (the lens checks leave it out, as it fills the foot of every view) now finds nothing nearer than 1.9 m, and no flight nearer than 2 m.
  - Leaves, fronds and trunks that still come right up to the lens melt away, as foliage does in a game: under 1.4 m none of it is drawn, past 2.4 m all of it, and between the two a fine scatter of it, thinning as it nears; a photographed tree melts as a whole between 3 and 1.8 m. Their shadows stay. The flights and the set-ups keep further off than that, so they never show it.
- **Result**: 6,124 turns on a phone and as many on a laptop: nothing now comes within 1.3 m of the lens, and nothing within 2 m fills more than a hundredth of the picture. Once, on the phone, one turn at stop 8 showed a small patch within 1.3 m; nothing that moves passes there, and it did not come back in five more checks of that view (the same picture three times, the stop run again, and after visiting every stop before it), so it is taken for a slip of the software renderer the checks run on.
- **Left as it is**: the nearest zoom stands 4 m off the outline of the monument's tall parts, not its carvings, so up close a wall can fill the screen; that is what the nearest zoom is for.

## The hill's name, from beside and behind (13 December; sheet `making-of/material/7-86-review-letters.jpg`)

Found while turning the view by hand at the hill stop.

- **What was wrong**: the studio's name on the hill is a face of stone with 21 layers behind it, 2.4 m deep. The face has the light stone colour; the layers behind it were one flat grey, with no grain at all. From the hill shot only a sliver of them shows, as the depth of the letters, but turned round past about 80 degrees (the hand turns 110 at a stop) the back of the name filled part of the picture as a flat grey cut-out.
- **Now**: the layers behind the face are the terrace's own dressed stone, the same photographed blocks at the same size as on the terrace's walls, and on the whole as bright as the grey they replace, so from beside and behind the name reads as carved stone, all one with the terrace it stands on. The face is exactly as it was: from the hill shot the name looks the same.

## A long visit (13 December)

- Every stop visited three times over, as the arrows go, opening and closing each panel, on a laptop: after the first round, which draws each stop's things for the first time, the shapes, pictures and shader programs on the graphics card and the objects in the scene stayed exactly the same through the second and third rounds (646, 167, 87 and 2,527), with no errors. Nothing piles up however long a visitor stays.

## The front door, and the checks juries run (13 December; sheet `making-of/material/7-87-review-front-and-audit.jpg`)

Part of the third look over the valley.

- **What was wrong**: the folder's front address, the page a visitor gets from the bare link, was still the old map page this folder began with (a copy of version 1's), not the valley. Once the folder is put on Vercel, the presentation link would have opened that page, and the valley only with `/valley.html` added by hand.
- **Now**:
  - The valley is the front page (`index.html`).
  - The old map page is kept, unchanged, at `lot.html`, with its content editor (`lot.html?edit`). The editor writes the same `content.json` the valley reads.
  - `valley.html` forwards to the front page with whatever followed it, so an older link such as `valley.html?plain=1` still arrives where it should.
  - Checked in a browser: the bare address opens the valley; `/valley.html?plain=1#contact` arrives at `/?plain=1#contact`, in the plain version, with all nine stops; `lot.html` opens; no errors on any of them.
- **A robots file** (`robots.txt`) lets search engines in, and asks them to leave out the old map page and the block-out (`draft.html`).
- **Working files stay off the public site**: `.vercelignore` tells Vercel to leave out these notes, the making-of material, the reference board, old tests and the README. That is about 84 MB, much of it notes. They stay in the repository. Vercel's guide says the file is read from the project's own folder; one user reports it had to sit at the top of the repository. So on the first deploy, check that `/master-plan/NOTES.md` gives "not found".
- **Lighthouse** is the check juries and agencies run on a site. It scores accessibility, good practice, search listing and speed out of 100, and it was run here in a real browser:
  - **The valley on a phone**: accessibility 100. Good practice: every check passed but one, the character set, which could not run; the page declares it first thing, which is what that check looks for. Search listing: every check passed but the robots file, which could not be fetched. Both came from the software renderer this machine draws with, which keeps the page too busy for Lighthouse's slower requests; the plain version, served the same way, passes both. Speed cannot be measured for the 3D page without a graphics card.
  - **The plain version**: on a phone 99 for speed and 100 for the rest; on a laptop 100 for all four. Two of its unscored suggestions are now done. The first picture, the largest thing in view, loads at once, and the browser fetches the others only a little before the visitor scrolls to them, instead of all nine at the start. The code asked for that before, but after giving each picture its address, too late for it to take. A hint to fetch the first picture ahead of everything else was tried and dropped: with it, Lighthouse's phone score fell from 99 to 88. The logo has its size set, so nothing shifts as it arrives.
  - At laptop size Lighthouse could not finish on the valley, for the same reason. So the checker it uses for accessibility, axe, was run on its own, on a laptop (1280 x 720) and a phone (390 x 844). It looked at every state a visitor meets: the title screen, the whole valley, a stop with its panel open, the stop's card with the panel closed, the menu, and the hill's card. Before the change it found one good-practice point on every screen, on both sizes: the 3D picture and the title screen sat outside the page's named regions, so a screen-reader user moving region by region could pass them by. Nothing against the accessibility standard (WCAG 2.2, levels A and AA), before or now. Now the 3D picture is a named region ("The valley") and the title screen a region headed by the studio's name, and axe finds nothing on any of the six screens, on either size. The title screen looks the same to the pixel as before the change, on both sizes.
- **Text against the 3D picture**: axe cannot judge text laid over a moving 3D picture, so that was measured on its own. Every piece of text on eight screens (the six above, and the panels at stops 3 and 8) was compared with the real pixels behind it, with the text made see-through for the measurement and only its visible part counted. All 176 pass the standard's 4.5 to 1. The lowest is 6.6 to 1 on a phone and 6.8 to 1 on a laptop, both the "Plain version" link on the title screen; the panels' words are 9 to 1 and higher.
- **Left as they are**: how long a browser may keep the files, and squeezing them on the way, are set by the host. Vercel does both; the small test server here does neither, which is all the plain version's speed suggestions were about. The 3D library ships without a source map, which Lighthouse notes but does not score.

## Opening film, the trailer in the theatre, posters, details, and lighter loading (14 December; sheet `making-of/material/7-88-review-opening-theatre.jpg`)

Asked: "Optimise the website. Play the logo in the opening so that website files can load in the background. Add the posters and play Krishnavataram trailer in the theatre. Fill as much details as you can. Remove the link for plain version, without 3D."

- **The opening**: the studio's logo film (`media/logo.mp4`, 20 s) plays full screen, muted as browsers require, with "Sound on" and "Skip" (Escape skips too). Behind it the valley loads. When the film ends the title screen is there, with its loading bar and "Enter the valley". The film plays once a visit; it is left out for visitors who have asked for less motion, and gives way at once if it cannot play or has not started within 8 seconds.
- **Lighter loading**:
  - The ten monuments (most of the download, about 10 MB, already compressed) are now requested as soon as the page opens, so they come in while the film plays. Before, they waited until the 3D script had set the scene up. Checked: each is downloaded once, not twice.
  - The logo film was re-encoded: 6.8 MB on computers (was 7.3), 3.3 MB on phones (1280 wide). Both can start playing before they have finished downloading.
  - The trailer is fetched only on a first visit to the theatre: 16 MB on computers, 8.4 MB on phones (854 wide).
  - `vercel.json` lets browsers keep the models, textures, films, fonts and pictures for a week, so a second visit loads almost nothing again.
- **The theatre (stop 4)**: the screen shows the film's title card, and the trailer plays on it, without sound, while a visitor is at the stop. It stops when they leave. In the panel, under "Now showing", are the film's credits and two buttons. "Play with sound" restarts the trailer with sound, and the valley's own sound falls to a whisper under it. "Watch full screen" gives it the whole screen with the browser's controls. Two of the film's posters stand on stone plinths either side of the stage, turned toward the seats. In the bays beside the screen the pillars hid them, so they were moved.
- **Film Marketing (stop 3)**: the three posters hang on both faces of the stone slab beside the shore temple, as the reference still always meant.
- **Details added** (only what could be confirmed):
  - Production, Distribution, Marketing, Theatre and Vision now name the first feature, *Krishnavataram Part 1: The Heart (Hridayam)*:
    - directed by Hardik Gajjar;
    - produced by Sajan Raj Kurup and Shobha Sant with Athashrikatha Motion Pictures;
    - starring Siddharth Gupta, Sanskruti Jayana, Sushmitha Bhat and Nivaashiyni Krishnan;
    - music by Prasad S, lyrics by Irshad Kamil;
    - released 7 May 2026, distributed worldwide by AA Films;
    - the September 2026 partnership with the World Forum for Art and Culture for a wider international release;
    - a trilogy, told through Satyabhama's eyes.
  - Sources: the "WIKI DRAFT" document and the poster credits in the user's Google Drive, and press coverage.
  - Contact: the registered office (501, 5th Floor, DLH Bestseller, Linking Road, Santacruz West, Mumbai 400054), from the public company record. Please confirm it.
  - No public phone number or email was found, so those rows still say "Details to come".
- **The "Plain version, without 3D" link** is gone from the title screen and the menu. The plain page still opens by itself on a device that cannot show 3D.
- Checked in a browser on a laptop and a phone: the film plays, then the title screen comes with Enter ready and in focus; the trailer plays at stop 4 and stops on leaving; the sound button works; the no-3D page shows the credits; no errors.
- Not checked: on real phones and with a real graphics card. Timings here come from a software renderer and are slower than real.

## Design pass on every page (17 December)

Asked for: "optimise the website and enhance the design world class improve in all pages". Code only, nothing generated.

- **Title screen.** The gold line "A film studio" above the logo (from `site.eyebrow`), the words balanced over their lines, a lighter veil so the valley glows behind, a thinner loading line that fades when the valley is ready, an arrow on Enter, and one line of help under it.
- **Glass surfaces.** Header, menu, card, panel and bar share one recipe: stronger blur, a soft shadow and a lit top edge. Buttons ease between states and press in slightly.
- **Lens.** A faint vignette over the 3D picture (`#lens`, CSS only), so the corners fall away as on a cinema screen.
- **Panels.** A gold rule under the title; the words come in one after another (not for reduced motion); arrows on the buttons; on a wide screen the panel is as tall as its words. The line "Draft text, to be replaced with the studio's own words" is gone from the public page.
- **Rows without words are left out.** Contact showed four rows reading "Details to come"; it now shows only the registered office until the studio gives the email and phone.
- **Menu** marks the current stop in gold.
- **Plain page (the fallback without 3D).** Wider, picture and words side by side and alternating on a computer, gold rules, a footer.
- **Page not found.** New `404.html` in the site's look, leading back in.
- **Loading.** Both fonts and `content.json` are preloaded; the logo has its size in the markup, so nothing shifts.
- **Left alone:** `lot.html`, the old map page from version 1's design. Nothing links to it.
- Still needed from the studio: contact email and phone, confirmation of the office address, the domain name (for share links).

## Smoothness (17 December)

The user reported that the website is laggy. Decisions:

- **Pixel budget.** The picture is never drawn with more than about 3.2 million pixels on a computer (1.7 million on a phone), whatever the screen. A 4K or Retina screen no longer makes the valley draw four times the work.
- **Governor.** The valley watches its own frame times. When frames stay slower than about 40 a second for a second and a half, it gives up one thing at a time, in this order: shadows redrawn every frame, picture scale to 0.82, contact shadows, scale to 0.68, scale to 0.55. It never steps back up in a visit, and the step is remembered for the session. `?adapt=0` turns it off (for sharp captures).
- **Behind the logo film** the valley draws one frame in thirty, so the film plays smoothly while the models load.
- **Page chrome.** The full-screen lens overlay is gone (the film finish already has a vignette). Glass blur is 8 px on the head, bar and card, and the menu and panel are solid, so the browser no longer blurs the 3D picture behind large panels every frame.
- **Not measured.** This machine has no graphics card, so real frame rates were not measured here. The software test browser went from 0.6 to about 1 frame a second with the governor. The device and browser that lagged are still to be named by the user.

## Keep what matters, cut the rest (17 December)

The user's instruction after the lag report: "Keep what matters cut the rest". Measured on a computer, one frame drew 7.7 million triangles in 2,300 draw calls: the valley itself (2.7 million), the sun's shadows redrawn every frame (2.7 million) and the contact-shadow pass (2.3 million). Decisions:

- **Cut: the contact-shadow pass** on computers. Phones never had it.
- **Cut: redrawing the sun's shadows every frame.** They are redrawn now and then, as on phones. The sun does not move; only the sway of leaf shadows is lost.
- **Kept:** the valley, its models, light, glow, sun shafts, mist, water, people, sound, and the 4096 px shadow map on computers.
- A frame on a computer is now 2.7 million triangles and about 700 draw calls, about a third of before. The governor's steps are now picture scale only: 1, 0.82, 0.68, 0.55.

## The logo film's look (18 December)

After my critique of the look and feel, the user said: "Okay do all the changes, the feel can be closer to the motion logo". The logo film is lush deep green, cream-gold stone, a bright airy haze, cool blue-grey mountains and a pale blue sky, lit white-gold. Decisions:

- **Light.** The sun is white gold (amber before); the fill light is a warm white; the reflected sky is blue above and pale at the horizon.
- **Haze and sky.** The haze is pale and airy, not amber, and the sky is pale blue with soft clouds. This replaces the amber evening look approved earlier.
- **Grade.** Greens more saturated, less split between cool shade and warm light, a lighter vignette.
- **Trees.** The tree pictures were unlit and dark. Each now has a brighter crown, a sunlit side, and yellow-green lit leaves; seen from above the whole crown is bright.
- **Bar of stops.** On screens wider than 760 px the stop you are at shows its name beside its dot.
- **Theatre shot.** Pulled back so the tower is whole.
- **Corrections to my critique.** The theatre screen already shows the film's title card when idle; the black screen was a capture of a dark trailer frame. "Whole valley" and "Creativeland" in the bar are the first and last stops, not labels for the arrows.
- **Not done.** Real work in the panels (films, credits, people) needs content from the user. The small figures are unchanged. The ground textures are unchanged.

## Further toward the logo film (18 December)

The user answered "Go further". Decisions:

- **The name on the hill is gold**, as in the logo film. It was stone until now; the face and the body of the letters are both gold metal. **Approved by the user on 18 December ("Keep gold letters").**
- **Stone.** Every monument leans to the film's pale cream gold.
- **Meadow.** Greener and less yellow.
- **Air.** More haze with distance, stronger sun shafts, a faint milky lift in the shade, a paler horizon.
- **Syndication shot.** The crane is 24 m up (21 before): with the paler sky, a bright half disc showed again at the top edge.

## Black letters and flame cores on a real device (18 December)

- The user's screenshot showed the gold hill letters and the lantern flame cores drawn black.
- Cause: the grade's extra colour (saturation 1.14) pushed strong gold and orange below zero, and the power after it turns a negative into an invalid pixel on a real graphics card. The software browser used for testing does not show this.
- Fix: the grade clamps at zero after the saturation step and before the power; the cloud power in the sky is guarded the same way.
- Not verified on a real graphics card here. The user's device is the test.

## The film-title interface (19 December)

- Asked for: "Design it better", after my critique that the interface was a generic set of glass boxes over a distinctive world.
- The header, stop bar and stop card lose their boxes. Words sit straight on the picture over a soft shade at the top and foot of the screen.
- The stop card is now a title card: the service name in large capitals, low on the left, with a short gold rule above it.
- The stop bar is a timeline: thin marks on a hairline, the current stop a taller gold mark with its name. Still no numbers.
- The panel is set like a credits sheet: gold label on the left, words on the right, a gold edge, square corners.
- On a wide screen the title stays on the picture while the sheet is open, and the sheet does not repeat it.
- On the hill the gold letters are the title; the card keeps only its line.
- Styles only: no change to the 3D scene, the content or the script.
- Approved by the user on 21 December ("Approve interface").

## Each stop's own air (21 December)

- Why: nine stone monuments in one evening light read as one place seen nine times.
- Each stop has a faint colour cast over the picture and its own accent colour in the interface (title rule, timeline mark, labels, button). The whole valley and the hill keep the plain evening and the gold.
- Production amber, distribution cool blue, marketing loud orange, theatre dim red, syndication silver, studio services green, recording teal, vision gold, contact rose.
- The cast is deliberately small, so the look, texture and lighting stay consistent. It needs the film finish, so phones on the light setting get the accent only.
- A first version used a shader name the language reserves and drew the picture black; caught in the capture and fixed before review.
- Awaiting the user's approval.

## The quiet look (23 December)

Status: approved by the owner on 23 December ("Yes").

The owner's words on 23 December: "Cleaner design relook everything this is looking very amateurish". This replaces
the film-title look of 19 December and withdraws the per-stop accent colours of 21 December (never approved).

What was judged amateurish: a tall condensed capital title across the monument, boxed capital-letter buttons, a ruled
timeline with labels, a gold-edged panel box, and an accent colour that changed at every stop.

Decisions:
- One typeface for the interface (Instrument Sans), in ordinary case. Anton is no longer used for titles.
- One accent (gold), used only for the current stop's mark and the "Now showing" label.
- Header: logo, then Menu and Sound as plain words. No boxes.
- Title: one medium-weight line low on the left, a short line under it, and a "Read more" outline pill.
- Stops: a row of small points with plain arrows; the current stop is a short gold bar. Names are in the menu and the title.
- Panel: a full-height column on the right on wide screens, a rounded sheet from the foot on phones. Title inside the
  panel, labels in grey, ivory button.
- The faint colour cast per stop in the picture stays; only the changing accent colour went.
- Title screen: darker, calmer backdrop and a smaller logo.

Not touched in this pass: the 3D world itself. The whole-valley view (hazy, map-like, and foggy on phones), the small
figures and the ground are the next candidates.

## The whole-valley view, lowered (23 December)

Status: approved by the owner on 23 December ("Yes, don't wait for me finish the job").

The old view looked down from high up: it read as a toy map, and on a phone it was mostly fog.

- Camera: lower (about 11 degrees above level on wide screens, 20 on tall ones) and closer, aimed a little higher, so
  the mountains and sky make a horizon. Every stop is still in the picture and can be clicked.
- Haze: `scene.fog` near and far now move out with the camera's distance (`view.r` beyond 300), so the far view is
  clear while the close stops keep their evening air exactly as before.
- Wide screens aim slightly right so the house by the river and its pond are in frame.

## Finishing the clean pass (23 December)

The owner's words: "Yes, don't wait for me finish the job". For this clean pass the pieces were finished without
stopping for approval between them; the rule "show each thing before the next" returns for new work.

- A soft dark shade sits under the title card, so the words read over bright grass, flowers and figures (Studio Services).
- The plain version (no 3D) and the not-found page use the same typeface, case and ivory button as the valley.
- Left as they are, on purpose: the nine composed shots, the small figures and the ground. They hold up in the captures
  with the quieter interface, and reworking them needs new models or textures, which is paid generation the owner has
  not approved. Rollingstone (stop 7) is the weakest shot left: its monument is small and grey in the frame.
- `lot.html` and `draft.html` are old working pages, not linked from the site and hidden from search; not restyled.

## Visual glitches reduced (24 December)

The owner's words: "Reduce artifacts". Read as glitches in the 3D picture. Status: built and shown, awaiting the owner's word on what else they see.

- Mist: at its thickest it now covers 0.58 of what is behind it, never all of it, and its banks are 1.5 times the base density (1.9 before).
- Sun shafts are taken only from open sky (the sky writes alpha 0), not from any bright surface.
- Tree and bush leaves use alpha-to-coverage, so their edges are smooth instead of stair-stepped.
- Not checked on a real device. Glitches that show only on a real graphics card (flicker, banding, black pixels) need the owner's screenshot.

