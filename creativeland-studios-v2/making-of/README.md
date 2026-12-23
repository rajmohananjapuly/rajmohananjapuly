# Making of the Creativeland valley: notes for the YouTube video

You asked (11 December): "Simultaneously I want to make a YouTube video how I build this website keep a note and collect material as you go."

This folder is the video's research desk. It keeps growing as the site is built.

| What | Where |
|---|---|
| This log: the story, the numbers, the turning points, a suggested cut, a shot list, and a dated log of every piece | `making-of/README.md` |
| Every message you sent, word for word, in order | `making-of/prompts.md` |
| Stills and clips, numbered by chapter (index at the end of this file) | `making-of/material/` |
| The review sheet sent to you after each piece (before/after, phone views) | `master-plan/review/` |
| The full decision record: every approval, method, cost and fix | `master-plan/NOTES.md` |
| Every change, with its date and a plain description | the git history of `creativeland-studios-v2/` |

## The story in one line

A film studio's website as a walkable 3D valley of Indian temples. It was built in conversation: you gave direction in plain words ("too poly", "too glassy", "the stairs look odd", "the ground is too flat") and Claude wrote all the code, checked every change in rendered pictures, and showed you a sheet before moving on.

## The numbers (as of 11 December)

- **Six days** from the first message (5 December, 09:17 UTC) to people walking the valley (11 December).
- **About 107 messages** from you. Many are a single word: "next", "ok", "go", "Approved".
- **Two versions.** Version 1 was built in one day (5 December). It went low-poly, then glass, then realistic, and is now frozen. Version 2 started on 8 December.
- **About 80 commits**: 12 for version 1, and 67 so far for version 2.
- **About 2,200 lines** in the valley's main code file, `js/valley.js`, all written by Claude.
- **The monuments**: nine stops and the temple hill. Each was an AI-generated still you approved, then a cut-out, then a 3D model (image-to-3D), compressed to about 1 MB each.
- **Free CC0 assets**: Poly Haven (ground textures, scanned trees and grass, a granite boulder, the evening sky) and Quaternius (the people and their movements).
- **Generation credits** were logged step by step in `master-plan/NOTES.md`. The six pieces of the last night (ground, water, mountains, stairs, air, people) used none: code and free assets only.
- **24 review sheets** sent to you, one or more per piece.

## Chapters (the story beats)

Each chapter lists the prompt that started it and the material that shows it.

### 1. Day one: a studio lot from a motion logo (5 December)

- The brief: "an immersive, interactive, 3D world based on the motion logo". You uploaded the logo video.
- The first world was a low-poly studio lot (`1-01`, `1-04`, `1-05`), built from the logo's frames (`1-02`, `1-03`).
- "This is too poly". Then came skies that turn from dawn to night with comets and constellations (`1-06`, `1-07`), an ambient score in the spirit of the Krishnavataram album, and a page for the Rollingstone Recording Studio.
- "Can we make a glass world with cinematic lighting" (`1-08`). Twenty-six minutes later: "Now it has become too much glassy i want realistic" (`1-09`).
- Story point: you were finding the look by reacting to it. Each reaction cost minutes, not days.

### 2. "It has to be refreshing": version 2 begins (8 December)

- "Keep this version intact, lets work on the next version… more realistic and not poly cos i dont want it to look generic… more indian thoughts".
- Content moved into one file with a built-in editor (`2-01`).
- "Show me each thing before proceeding to next". This became the working rule for the rest of the build.
- "Show me reference from Internet first". The reference board of real temples followed, five options per page, each with its reasoning (`2-02`).
- The first generated stills (`2-03` was rejected; `2-04`, the Hoysala hall, was liked for texture and structure) and a first 3D test (`2-05`, `2-06`).

### 3. One temple per page: the master plan (9 December)

- You chose the temples: Konark for Film Production, Thanjavur for Distribution, Mahabalipuram for Marketing, Rani ki Vav as the amphitheatre for the Preview Theatre, Khajuraho for Syndication, Hoysala for Studio Services, the Hampi chariot for the recording studio, a Kerala koothambalam for the Founder's Vision, and the Warangal gateway for Contact.
- The map went through five versions (`3-01` to `3-04`): "proportions are off", then "too perfect as a layout, need some natural realistic feel… ponds with lotus".
- "We dont have to use the full structure, we can use parts of it, the main symbol of it". Each stop became its one iconic piece (`3-05` to `3-08`).
- The logo: "should be a Structure and not on wall" (`3-09` rejected, `3-10` approved: standing grey stone letters).
- Stills became 3D models (`3-11` to `3-13`), then the first playable draft with stand-in blocks (`3-14`).

### 4. Building the valley, and learning to see it (10 December)

- The models went in (`4-01`). Then came a review loop: "Review and analysis", "Fix all", "the layout looks very forced". That last note led to the river-bend rebuild (`4-03`).
- "The texture feels very blocky". The fix was free scanned assets (`4-04`, `4-05`, `4-06`).
- "The camera flyover movement can be fluid… camera angles can be cinematic". This brought composed shots and real camera flights (`4-07`).
- "The stairs in the centre hill looks odd" (`4-08`).
- The long voice note in the evening: the ground too flat, edges showing, the camera too slow, the world just ends when you zoom out (`4-09`, `4-10`).

### 5. "Do all the changes recommended" (night of 10 to 11 December)

Six pieces, each with a sheet:

- Ground (`5-01` → `5-02`).
- Water and lotus (`5-03` → review sheet `c-water.jpg`).
- Snow mountains (`5-04` → `5-05`).
- Hill stairs (`5-06` → `5-07`).
- Evening air with sun shafts and mist (`5-08` → `5-09`).
- People (`5-14` and review sheet `f-people.jpg`).

The bloopers along the way (`5-10` to `5-13`) are the best "honest" moments.

### 6. Where it stands (11 December)

`6-01` to `6-06`: the valley as it is now. Still to come: sound, your real content, and going live.

## Turning points and bloopers (good for the "it wasn't magic" part)

- **Poly, glass, realistic in one afternoon** (5 December). Three looks tried and two thrown away in about four hours.
- **"No I dont like this"** (8 December). The first generated still in the new direction was rejected at first sight. That led to "show me references first", and to the reference board.
- **The perfect-circle map** (9 December). It was symmetrical and tidy, and you rejected it as "too perfect". The valley became a temple town on a river bend instead.
- **The logo on a wall** (9 December). Rejected; it became a structure of stone letters.
- **The end of the world** (10 December). Zoom out and the ground just stopped (`4-09`).
- **The camera in the river bed** (`5-10`). On a phone, one stop's camera backed so far away it stood under the river.
- **Sarees worn as capes** (`5-12`, `5-13`). In the first render of the people, every saree and dhoti sat on the shoulders. The model file stored its bodies compressed, and the clothes were measured in the wrong space. One fix later they hung from the waist (`5-14`). The two blooper stills were recreated from that faulty version of the code for this folder; the figures show in their plain base bodies.
- **The invisible carver**. In a test shot from above, the carver at the stone chariot had vanished. He was kneeling under a tree. A real bug turned up on the way: after a camera cut, people were drawn as if the camera were still in its old place for one frame.
- **A test camera inside the chariot** (`5-11`).

## A suggested cut (about 10 to 12 minutes)

1. **Cold open (0:00–0:30).** The finished valley: the gateway, the crane up to the whole valley, a flight to the tower against the sun. Line: "I built this film studio's website without writing a line of code. Here is how it went, mistakes included."
2. **The brief and day one (0:30–2:00).** The motion logo, the poly lot, "too poly", the glass world, "too glassy". Fast cuts between `1-04`, `1-08` and `1-09`.
3. **Starting again (2:00–3:30).** "I don't want it to look generic." The reference board, picking a temple per page, the rejected still.
4. **The map (3:30–5:00).** Five maps in a row (`3-01` to `3-04`), with your notes as on-screen text.
5. **Stills to 3D (5:00–6:30).** One stop followed from still to cut-out to 3D model to its place in the valley. The wheel is the clearest (`3-05`, `3-11`, `6-02`).
6. **Directing in plain words (6:30–9:00).** Your one-line notes and their before/after pairs: ground, mountains, stairs, air. Show the note, then the "before" for two seconds, then cut to the "after".
7. **Bloopers (9:00–10:00).** Capes, the river-bed camera, the end of the world.
8. **The people (10:00–11:00).** The close-ups from `f-people.jpg`.
9. **Close (11:00–12:00).** What is next (sound, content, launch) and the live link. (The preview link is private to you until you share it.)

## What to record yourself

Claude checks the site here with a slow software renderer, frame by frame, so smooth footage is best recorded on your own machine.

- **A screen recording of the live preview on your computer** (smooth, at full frame rate): the title screen, "Enter the valley", the crane up, then each stop in order with its flight. Record at 1080p or 4K, with the browser in full screen.
- **The same on your phone**, upright, using the phone's own screen recorder.
- **Your Claude conversation scrolling slowly**, from the first message down. This is the "how" of the video.
- **Face to camera**: why a film studio's site should feel like a place, why Indian temples, and what directing an AI felt like.
- **Version 1 beside version 2**: open both and record the same moment in each.
- **Voice-over lines** worth reading straight from `prompts.md`: "This is too poly", "Now it has become too much glassy i want realistic", "this is too perfect as a layout", "The stairs in the centre hill looks odd", "Do all the changes recommended".

## How this folder is kept from now on

After every piece of work on the site, Claude adds:

- a dated entry to the log below: what you asked, what was done, what went wrong, and what it cost;
- the before and after stills to `material/`, numbered by chapter;
- any blooper worth keeping (rendered on purpose if it was fixed before it could be captured);
- any new prompts to `prompts.md`.

Material that only exists on this session's temporary machine is copied here before the session ends.

## Log

- **11 December, 03:00 UTC.** You asked for the making-of. This folder was set up: 59 pieces of material collected from the build so far (the scratch renders would otherwise be lost when this session's machine is recycled), your prompts gathered, and the two "sarees as capes" bloopers recreated from the faulty version of the code. Next piece: sound (waiting for your go-ahead).
- **11 December, 05:25 to 06:00 UTC.** You asked for a second analysis ("Let's get some Pixar quality") and said to start on sound. Eight views were rendered from the live code and put on one sheet with what is wrong and what would fix it (`7-01` to `7-09`); the plan waits for your approval. A good blooper turned up: a falling leaf near the lens drawn as a big flat yellow diamond (`7-07`). Sound was built: an evening soundscape made entirely in code (river, breeze, crickets, birds, a koel, the hill temple's bell, a hand bell at the lamp, water at the steps) that follows the camera, with the version 1 score under it. A 60-second preview was rendered offline along a scripted flight and measured; the first mix had the meadow 30 dB under the bells, so it was rebalanced three times (`7-10`, `7-11`). No credits used.
- **11 December, 05:50 to 06:35 UTC.** You said "Yes" to the plan, in its order. Piece 1, the coconut palms, were made in code: trunk, ringed bark, 22 arching fronds of leaflets, dry fronds and coconut bunches, planted in clumps and leaning to the water. The first render was a good blooper: black trunks, hairline fronds and coconuts glowing like bulbs (`7-13`). Fixed in two rounds (`7-12` to `7-16`). Piece 2, the shore temple, is now shot from a crane over the river, with a true mirror on that stretch of water only; the first try, low on the water, lost the river behind the bank (`7-17` to `7-19`). No credits used.
- **11 December, 06:35 to 07:15 UTC.** Piece 3, the centre hill. The smooth green dome became a granite hill, as at Hampi: a lobed outline with rock shelves, two crags behind, bare rock where it is steep, dark scrub behind the letters, and piles of rounded boulders on the crest. Four rounds of renders. Two good bloopers: the first rock came out lilac (`7-21`), and the scanned boulder model, set up on the slope, turned out to be an open shell, so the stones looked like broken crates (`7-22`); the boulders were then made in code instead. Two tall lamp pillars now stand either side of the temple. The single central stair proposed in the analysis was not possible without moving the logo, so the arms stay and now climb through rock (`7-20` to `7-26`). No credits used.

- **11 December, 07:15 to 07:40 UTC.** Piece 4, the ground. The meadow was one even lawn. It now has fields of deep green and straw-gold a few dozen metres across, worn earth along the path's edges, damp dark green round the water, darker ground with fallen leaves under every tree, long grass in drifts, about 6,000 wildflowers in drifts of one kind each (yellow, marigold orange, white, pink), and small piles of the hill's granite out in the open. The falling leaves, which had been the size of a sheet of paper, are now leaf-sized and never cross the lens (`7-33`). Blooper: the first try was too faint to see and had left the meadow barer than before (`7-29`). Four rounds of renders (`7-27` to `7-34`). No credits used.

- **11 December, 07:40 to 08:30 UTC.** Piece 5, the empty places. The meadow east of the shore-temple road was bare grass under a few trees (`7-35`). It now has eight rice plots on levelled ground, green rice and freshly flooded water, and a hamlet: three mud-and-thatch huts round a trodden yard, a well, drying saris, haystacks and a banana grove (`7-36`, `7-37`, `7-38`). West of stop 5, a great old tree on a stone platform ringed with oil lamps, with a threshing floor and a bullock cart (`7-39`). Painted boats on the river, upstream of the shore temple (`7-40`), and marigold garlands with hanging tassels along the gateway avenue (`7-41`). Bloopers: the first huts were orange and cartoonish (`7-42`); the first garlands were strings of beads as thick as a wrist, then smooth orange cables (`7-43`); the bananas took four tries, coming out first as little palm trees on sticks (`7-44`); and the great tree's platform stood beside the tree, not round it (`7-45`). That last one taught us something: the tree pictures were photographed with the foot of the trunk off-centre, by about 8 m at that size, so we measured the offset in all twelve pictures and moved the tree to match. Before and after were rendered from the same camera, the before from the last commit. Ten rounds of renders. No credits used. No cattle: the free models were too crude for this look (see the notes).

- **11 December, 08:30 to 08:50 UTC.** Piece 6, the whole valley and the light. The view of the whole valley was high and steep and read as a map (`7-47`). Four cameras were tried (`7-55`); the winner is lower and from the south-east, so the monuments stand up, the logo faces the camera and the river leads in (`7-48`). The slopes now show woods and clearings instead of an even scatter, and the river holds the evening sky from afar. On phones the old view had been looking off the edge of the land all along; the new one looks down more steeply and shows all nine stops (`7-49`, `7-50`). Light: stone catches a warm rim when the camera looks toward the sun (`7-51`, `7-52`), and shade is a touch cooler. Bloopers: a river so bright it looked like ice (`7-53`), and a phone view off the edge of the world (`7-54`). No credits used.

- **11 December, 08:52 to 09:55 UTC.** You said "Fix stop 7 next", then sent a list of seven changes (panels, more people, water, pond, lamp posts, sky, stones). Stop 7 first. Before (`7-57`): a rock and a "log" filled the front of the shot, with two road lamps standing in it. Hiding things one at a time showed that the rock and the log were one stone: a single boulder of the pile round the pavilion, seen from close to. The lamps were two of the road lamps, set every few metres down both sides of the road (the "runway" look you pointed out). Now nothing stands between the camera and the chariot and hall, and the grass in front is left open for the musicians that are coming (`7-58`). No credits used.

- **11 December, 09:20 to 10:05 UTC.** You said the sound was too loud, the water and wind especially, and to take out the "dongs and bangs". The temple bell, the hand bell, the drops in the water and the drum in the score are gone. The river is darker and slower, and its bright glints are gone; the wind is softer and lower; the laps at the water's edge are slow swells; the koel calls about once every minute or two. Measured on the same 60-second flight before and after (`7-59`, `7-60`): the riverbank went from about −20 dB to −28 dB, its loudest moments from −5 dB to −15 dB, and the hilltop from −21 dB to −33 dB. Blooper of the day: the softer mix first measured no quieter than the old one, because the new safety limiter, set low to catch peaks, was pulling the quiet sounds back up. It now only touches real peaks. No credits used.

- **11 December, 10:04 to 10:25 UTC.** You sent an 8-second AI video of a Kerala hall at blue hour and asked if the valley could reach that quality: the render, not the building. A side-by-side test (`7-61`): the same stop 8 in the live site, relit in about twenty minutes with nothing else changed. A deep blue night, warm lamps that light the hall, and the brass lamp's long reflection across the pond took it most of the way in mood. Still missing: sky in the frame, a wet stone floor, sharper materials, night versions of the tree pictures (they glowed yellow-green in the dark, a small blooper) and mist. No credits used.

- **11 December, 10:35 to 11:10 UTC.** Your list of nine, first piece: people at work. At Rollingstone Recording Studio four musicians sit on cane stools on a red durrie before the hall: a tanpura, a singer at his microphone, a veena across a lap and a mridangam, with their hands moving on the strings and drum heads (`7-64`). At Studio Services a film unit shoots a scene with the temple as its set: two actors in costume, a director in a canvas chair at a monitor, a camera on a tripod with its operator, a boom over the actors, a soft light and a gold reflector (`7-63`). The valley now has 24 people. Everything is made in code; the instruments, the chair, the camera and the lights are built from simple shapes, and the people are the free figures already in the valley. Blooper: in the first close-up the crew's white dhotis looked speckled, because long grass stood in front of them; the ground is now trodden flat where they work. Review sheet `7-62`. No credits used.

- **11 December, 11:10 to 11:30 UTC.** Second piece: the panels and the numbers (items 2, 8 and 9 of your list). The card with a picture, "Stop 1" and an Open button is gone. Now, when the camera lands at a stop, its words open by themselves: the service, what it does and its parts, with no picture and no number. Closing them leaves a small card with the name, its first line and "Read more". The numbered badges over the whole valley are gone; pointing at a monument shows the name of its service and a click flies there, and the bar has dots in place of numbers (`7-65`). Blooper: in the first test the words opened and closed again in the same instant, because the code that leaves a stop ran after the code that arrives at the next. No credits used.

- **11 December, 11:30 to 11:50 UTC.** Third piece, water, part one: the flicker. Rather than guess, the page was driven one frame at a time at 60 frames a second, and the pixels that pop on and off between frames were painted red (`7-66`: the stepped tank before and after). Two culprits, both the same mistake: the tank's water lay exactly level with the top of its lowest stone tier, and the theatre's aisle steps were exactly level with the seats, so the screen could not decide which to draw and flickered along the joins. The water now lies 12 cm lower and the steps stand 2 cm proud. The palms and grass also light up in the test, but only because they sway. Aqua water and the bigger pond come next. No credits used.

- **11 December, 11:52 to 12:40 UTC.** Third piece, water, part two (item 3 of your list). The water is aqua now: deep teal in the middle, paler toward the edges, with light coming back up out of it; seen low across, it still mirrors the hall and the temples. The stop 8 pond is half as big again (36 by 22 m) and the meadow pond grew too. The ponds hold twice as much lotus, and there are water lilies for the first time: star-shaped flowers that open flat on the water, most white, some pink, a few pale blue (`7-68`). The pads were nearly white with the sky; they are a true green with veins now. Phones have no live reflection, so their water is a deeper aqua and the sky in it is tinted, otherwise the meadow pond looked like a swimming pool. Blooper: the first try drew no water at all, because a note written into the water's code ran on to the end of the line and hid the bracket that closed it. Review sheet `7-67`. No credits used.

- **12 December, 19:10 to 20:30 UTC.** You said "Yeah add and make the world even better… Should win awards". Piece one, 3D sound: every sound with a place in the valley now comes from that place, through the browser's headphone 3D audio, and the listener is the camera. The river is heard from three points along it, crickets from dry ground round you, birds from real trees, the lapping from the nearest water's edge. New: the musicians at Rollingstone play, a veena and a tanpura made in code from plucked-string physics, and the score steps back near them. Every view was measured before and after (within about 2 dB of the approved level). A good blooper for the "it wasn't magic" part: the score's sarod had been silent for a day, because a code comment had swallowed the line that plays it. Same-journey headphone comparison in `7-70` (before) and `7-71` (after); the sheet is `7-69`.

- **12 December, 20:30 to 20:45 UTC.** Piece two, the sky (item 5 of your list). The sky was a flat photograph that blew out to white over the ridges. Now its light and its clouds are pulled apart: the glow round the sun stays put while the clouds drift on a slow wind 2.5 km up, sliding overhead and barely creeping at the horizon, and two copies take turns so it never visibly loops. Graded gold low down and blue overhead, with warm cloud faces and slate undersides (`7-72` is the sheet, `7-73` the same patch of sky over five minutes). Two bloopers: clouds drawn in code came out as grey smudges, and the first drifting sky was so bright it clipped to cream. No credits used.

- **12 December, 20:45 to 21:55 UTC.** Pieces three and four: the stones (item 6 of your list) and the lamps (item 4). Stones: a monument now stands clear in its own shot. No stone may stand behind it, inside its outline as the camera sees it, unless it is far enough back to read as distance, and a pile on the hill goes whole or not at all, so no half-pile hangs on the slope. Blooper: the two great stones behind the stop 7 hall, the ones you pointed at, would not go, because they were not the valley's stones at all but part of the stop 7 model itself, a ridge of nine boulders built with the hall. Lamps: the post every 15 m down both sides of the path, the runway, is gone. There are now eight lamps, each with a reason: where the way in from the gateway meets the path, on the outside of the six sharp bends, and at the hamlet's yard. Blooper: the first lamp tried was a carved timber post with a hanging brass lamp, and from a few metres off it read as a street lamp, so the path lamps are now the valley's own stone lantern, a little smaller. Sheets `7-74` (stones) and `7-75` (lamps). No credits used.

- **12 December, 21:55 to 23:45 UTC.** The third look over the whole valley, after your words "Do a through analysis, change things if needed, this needs to be the best without any flaws. Should win awards". Every stop, wide and on a phone, the whole valley, the hill, the sky looking up and the far edges were rendered and looked over, and each flaw was fixed in code. The land: the foothills had climbed into sheer walls up to 750 m high, and now level off into an upland; the river's gorge stood in the corner of the whole-valley view, and now bends away out of every view. The sky: it stood round the middle of the valley, so a black hole opened over the mountains on phones, and now it is drawn round the camera, endlessly far off; looking up, the sun's glow broke into rings and squares and a grey smear came and went, and now the sky is smooth and the clouds turn slowly about the zenith. The far water: the flooded rice fields read as slate-blue panels from above and as white sheets from stop 4, and now they read as young rice from every distance. At the stops: stop 9 now looks through the middle of the gateway at the studio's name, centred, on wide screens and phones; the theatre's projector, a plain dark box, is now a film projector with two reels; the theatre's bare outer wall is dressed in its warm stone. Blooper: keeping trees out of the view through the gateway quietly moved boulders into four other shots (one cut off in the corner of stop 1), because every bush, stone and tree drew from the same run of random numbers. Now only trees are taken out, after everything else is placed, and the hill's scrub and the meadow's granite piles are pinned to where they stood. Sheets `7-76` (the land, the sky and the far water) and `7-77` (the stops). No credits used.

- **12 to 13 December, 23:45 to 00:45 UTC.** Item 7 of your list finished, and the studio's own name made whole. The fields: stop 2 now looks from low beside the flooded rice fields, the tower standing over them and again in their still water, on phones too (sheet `7-78`). Sharper material: each monument's stone also comes at twice the detail, 2048 px, made from the original model files at no credit cost. A computer fetches it for a monument as the camera sets off toward it and puts it on as the camera lands, when a moment's pause cannot show; phones keep the lighter stone (sheet `7-79`). Found on the way, at the hill stop: two lanterns and the torch-bearer stood in front of STUDIOS, the stair's side walls cut across its foot, and on phones the C of CREATIVELAND was cut off by the screen's edge. The lanterns at the head of the stairs are gone, the torch-bearer waits on the upper landing, the walls sweep down to the terrace, the letters stand on a taller plinth, and on phones the lens is a little wider. Blooper: lifting the letters 40 cm, a note written into the code swallowed the line that puts them in the scene, and the studio's name vanished from its own hill. The next render caught it. Last, the picture a shared link shows (`media/share.jpg`), named in the page but never made, is now drawn from the hill shot, the name centred. No credits used.

- **13 December, 00:45 to 01:30 UTC.** While refreshing your browser preview link I watched stop 2 the way a visitor gets it, with the panel open and the bar of stops along the foot of the screen, and found the shot losing its point. The tower's reflection lay in the near rice field right behind the bar, and while the camera rested it drifted 5 m sideways, as at every stop, so the flooded field slid out from under the tower and a planted one took its place. Now at stop 2 the camera only pushes in, 2 m over half a minute, and on computers the lens is a little wider and the picture a little higher, so the reflection stands clear above the bar the whole time (sheet `7-80`). Only the lens and the resting move changed, not where the camera stands, so nothing planted round the valley moved. No credits used.

- **13 December, 01:30 to 02:00 UTC.** Still going stop by stop as a visitor gets it, this time on a phone. There the panel takes the lower half of the screen, and the picture slid up to keep each monument's foot clear of it, so the bar across the top cut off the crowns of the stop 2 and stop 5 towers and the finials on the stop 8 hall's roof. Now each monument's real height, measured from its model, sets the picture so its top stands just under the bar, and at stop 2 the lens widens a little while the panel is open. Closing the panel brings back the shot as composed. On computers every stop already stood clear of the panel and the bar, at landing and through the rest. Blooper: the first try went by the heights written in the code, not measured, and at stop 8, where the written height stood above the real roof, it slid the picture down until the lamp in the pond hid behind the panel. Sheet `7-81`. No credits used.

- **13 December, 02:00 to 04:15 UTC.** The same visitor's check on every kind of screen: phones upright and sideways, tablets upright, small laptops and big screens, the panel open and closed. Still cut: on a phone with the panel closed, the stop 2 and 5 towers; on a phone held sideways, the tops at stops 2, 3 and 5; on an upright tablet, the panel stood down the right over half the picture, mostly empty; on a 1024 x 768 laptop (an iPad held sideways) the stop 2 and 5 tops; at 1280 x 720 the rim of the stop 1 wheel; and the stop 9 lintel on a phone. Now one rule holds everywhere: where the top bar would cut a monument's top, the picture slides down just enough to clear it, measured from the top of every part of the model, and the lens widens only if it must. An upright tablet gets the panel along the foot of the screen, like a phone. On big screens every stop stays exactly as composed. Blooper: the first try at stop 5 slid the far western hills' skyline to the top of the screen, and the evening sky through a dip in them showed as a pale half disc over the bar, like a cut-off moon. I first took it for the sky photo's own sun drifting with the clouds, until tracing rays through that pixel showed nothing but sky behind it. Fix: the stop 5 crane went up 3 m, with a slightly wider lens on big screens so the tank's lotus water stays exactly where it was. Sheet `7-82`. No credits used.

- **13 December, 04:15 to 10:04 UTC.** The last part of the third look over the valley: what a visitor can do that the set-ups never show. First, when things go wrong. A graphics-card reset (a phone switching apps, a laptop waking) brought the valley back a quarter darker; now it comes back as it was. With JavaScript off the page waited for ever on "Building the valley…" and now says why. Visitors who ask for less motion now get fades instead of slides everywhere, and the picture's slide as a panel opens runs at the same pace on a 120 Hz phone as on a laptop (sheet `7-83`). Then the camera's own moves, measured rather than looked at: a lens check flew all 110 flights between the stops frame by frame, on a phone and a laptop, and turned the view by hand at every stop every 2 degrees at four zooms, counting how much of the picture came within 1.3, 2 and 3 m of the lens. Before: 5 of the 110 flights on a phone and at least 3 on a laptop brought something within 3 m of the lens, the marigold garland at stop 9 and palms on the river bank; and turning by hand put the lens inside the stop 2 and stop 5 towers, under the stop 7 hall's roof among its pillars, against the hill temple's paving and, at stop 3, on the river and under it. Now: all 110 flights keep everything at least 3 m off on both, and in 6,124 turns by hand on each nothing comes within 1.3 m of the lens (sheets `7-84` and `7-85`). Turning round at the hill also showed the back of the studio's name as a flat grey cut-out; it is now the terrace's own dressed stone, the face untouched (sheet `7-86`). And a long visit, every stop three times over with each panel opened and closed, leaves nothing piling up on the graphics card. Bloopers for the "it wasn't magic" part: the first way of keeping the zoom off the hill temple measured the temple by a box round each part, and the box round its staircase filled the air over the steps, so the zoom stopped 76 m out; the first rise over low things lifted the camera clean over a lamp pillar and into the crown of the palm behind it; the path made to go round a palm was then thinned out for smooth flying and cut back through the same palm between its points; and the camera kept off the hill's letters by always stepping out past them, so a small turn beside the temple threw it 30 m back behind the letters in one frame; and on the river bank two palms stand so close that their crowns all but meet, so the path pushed round one went into the other and back again, round after round, until it was told to fly over what it could not get round; and the very last check, the view turned by hand on a laptop, found that at stop 3, tilted low and turned towards the river, the camera stood on the water and then a metre under it, because it was kept 2.5 m above the river's bed, not its face; a check of the ground itself then found the camera 1.2 m from the hill's flank, 2.5 m above the ground straight below it but not beside it. No credits used.

- **13 December, 10:05 to 11:25 UTC.** One more pass, this time with the checks award juries and agencies run on a site, and it turned up a real flaw. The folder's front address still opened the old map page this folder began with, not the valley, so the presentation link would have shown the wrong page. The valley is now the front page. The old map page is kept at `lot.html` with its content editor, and `valley.html` forwards to the front. Then Lighthouse, the score juries quote: the valley on a phone has 100 for accessibility, and the plain version scores 99 to 100 across the board. Axe, the accessibility checker inside Lighthouse, also looked at the six screens a visitor meets, on a laptop and a phone: nothing found on any of them once the page's regions were named. Every piece of text was also measured against the 3D picture behind it, and all 176 are easy to read. The site now has a robots file for search engines, and the working folders (the notes, and this material) are kept off the public site (sheet `7-87`). A blooper for the video: a two-word fix to the plain version dropped one semicolon, and the whole valley stopped loading. The checks sat waiting on a page that never came. It was found and fixed before anything was saved, and every script's syntax is now checked after each edit.

- **14 December, 05:50 to 06:24 UTC.** You asked for the logo film in the opening, the trailer in the theatre, the posters, more details and no plain-version link. The logo film now plays while the valley loads behind it, and the ten monuments start downloading the moment the page opens instead of waiting for the 3D script. The Krishnavataram trailer plays on the theatre screen, with a button for sound and one for full screen. The posters stand on stone plinths by the stage and hang on the slab at Film Marketing. A small story for the video: the first place for the theatre posters, in the bays beside the screen, put them neatly behind the pillars, invisible from every seat. The panels now carry the film's credits and the registered office (sheet `7-88`).

- **17 December, 12:20 to 13:40 UTC.** A design pass over every page, in code only. Captured every screen on a laptop and a phone first, then: a gold line and help text on the title screen, one glass recipe for all the floating surfaces, a faint lens vignette over the picture, panel words that arrive one after another, panels sized to their words, empty contact rows left out, the current stop marked in the menu, a designed plain page and a new page-not-found. Sheet: 7-89.
- **17 December, 11:20 to 12:40 UTC.** The user said the website was laggy. The valley now keeps a pixel budget, watches its own frame times and gives up quality a step at a time when frames come slowly, and draws only one frame in thirty behind the logo film. The lens overlay and the large blurred panels are gone. Real frame rates could not be measured here (no graphics card); in the software browser the governor stepped down as designed.

- **17 December, 21:20 to 22:00 UTC.** "Keep what matters cut the rest." Measured a frame on a computer: 7.7 million triangles, of which only 2.7 million were the valley; the rest were the shadows redrawn every frame and the contact-shadow pass. Both cut. A frame is now about a third of the work.

- **18 December, 11:45 to 12:30 UTC.** "The feel can be closer to the motion logo." Took frames from the logo film and moved the valley to its look: white-gold sun, pale airy haze, pale blue sky, richer greens, and light on the trees. The bar now names the stop you are at, and the theatre shot shows the whole tower. Sheet: 7-90.

- **18 December, 12:35 to 13:20 UTC.** "Go further." The name on the hill is now gold, as in the logo film; the monuments lean to cream gold; the meadow is greener; more haze and stronger sun shafts. Raised the Syndication camera to lose a bright half disc at the top edge. Sheet: 7-91.

- **18 December, 14:10 to 14:40 UTC.** The user's phone showed the gold letters and the flame cores black. The grade's richer colour sent strong gold and orange below zero; it now clamps at zero. Untested on a real graphics card here.

- **19 December, 05:20 to 06:10 UTC.** "Design it better." The interface became a film's own graphics: a title card low on the left, the stops as marks on a timeline, the panel as a credits sheet, no glass boxes. Styles only.

- **21 December, 06:20 to 07:10 UTC.** Each stop got its own air: a faint colour cast over the picture and its own accent in the interface. One mistake on the way (a reserved shader name blacked the picture) was caught in the capture.
- **23 December, 05:30 to 06:40 UTC.** The owner called the design amateurish and asked for a cleaner one. The interface was stripped back: one typeface in ordinary case, one gold accent, plain text buttons, a row of points for the stops, and the panel as a plain column of words. The per-stop accent colours were dropped.
- **23 December, 08:30 to 09:20 UTC.** The owner approved the quiet look. The whole-valley view was then lowered so it has a horizon of mountains and sky, and the haze now stands off when the camera is far back, which cleared the fog on phones.
- **23 December, 13:10 to 14:10 UTC.** The owner approved the whole-valley view and said to finish without waiting. A soft shade went under the title so it reads over bright grass and figures, and the plain version and the not-found page were brought into the quiet look. All nine stops were captured and checked.
- **24 December.** The owner asked to "reduce artifacts". The mist no longer whites out a far hillside behind the dark trees of a nearer one (the ragged tear at Rollingstone), sun shafts now come only from open sky, and tree leaf edges are smoothed.

## Material index

| File | What it shows |
|---|---|
| `1-01-v1-first-look.jpg` | 5 Dec. The first answer to the brief: a dark studio lot built round the motion logo. |
| `1-02-motion-logo-frames.jpg` | 5 Dec. Frames pulled from the uploaded motion logo, which the first world was built from. |
| `1-03-v1-ident.jpg` | 5 Dec. The logo ident rebuilt in 3D for version 1. |
| `1-04-v1-poly-lot.jpg` | 5 Dec. Version 1 as a low-poly studio lot. Owner: "This is too poly." |
| `1-05-v1-poly-production.jpg` | 5 Dec. Version 1 Film Production stage, with crane, track and actors. |
| `1-06-v1-dawn-to-night-a.jpg` | 5 Dec. Skies that change from dawn to night as you move through the pages. |
| `1-07-v1-dawn-to-night-b.jpg` | 5 Dec. Night pages: lamps, comets and constellations. |
| `1-08-v1-glass-world.jpg` | 5 Dec. The glass-world experiment. Owner: "Now it has become too much glassy, I want realistic." |
| `1-09-v1-realistic.jpg` | 5 Dec. Back to solid, realistic materials with the cinematic lighting kept. Version 1 frozen here. |
| `2-01-content-editor.jpg` | 8 Dec. Version 2 starts: all text in one file, with a built-in editor for the content. |
| `2-02-reference-board.jpg` | 8 Dec. The architecture reference board: real Indian temples, five options per page, with the thinking behind each. |
| `2-03-first-generation-kerala-hall.jpg` | 8 Dec. First generated still in the new direction (rejected: "No I dont like this"). |
| `2-04-hoysala-hall.jpg` | 8 Dec. Hoysala hall still. Owner liked it for texture and structure. |
| `2-05-first-3d-model-test.jpg` | 8 Dec. The first image-to-3D model test, seen from four sides. |
| `2-06-first-3d-model-turntable.mp4` | 8 Dec. Turntable clip of that first 3D test model. |
| `3-01-map-first.jpg` | 9 Dec. The first full map of the valley. |
| `3-02-map-symmetric.jpg` | 9 Dec. Map 2: more symmetry and circles, a river and snow mountains (owner asked for this). |
| `3-03-map-too-perfect.jpg` | 9 Dec. Map 3. Owner: "this is too perfect as a layout, need some natural realistic feel". |
| `3-04-map-natural.jpg` | 9 Dec. Map 5: a natural temple-town map with lotus ponds and a hill for the logo. |
| `3-05-still-konark-wheel.jpg` | 9 Dec. Stop still: the Konark wheel for Film Production. |
| `3-06-still-thanjavur-tower.jpg` | 9 Dec. Stop still: the Thanjavur tower for Film Distribution. |
| `3-07-still-amphitheatre.jpg` | 9 Dec. Stop still: the stepwell turned into a semicircular amphitheatre for the Preview Theatre. |
| `3-08-still-stone-chariot.jpg` | 9 Dec. Stop still: the Hampi stone chariot for the Rollingstone Recording Studio. |
| `3-09-logo-on-a-wall-rejected.jpg` | 9 Dec. The logo on a wall. Owner: "should be a Structure and not on wall". |
| `3-10-logo-as-stone-structure.jpg` | 9 Dec. The logo as standing grey stone letters on a terrace (approved). |
| `3-11-3d-wheel.jpg` | 9 Dec. The wheel converted from its still into a 3D model. |
| `3-12-3d-models-a.jpg` | 10 Dec. The other stops converted to 3D models, four views each. |
| `3-13-3d-models-b.jpg` | 10 Dec. More of the converted 3D models. |
| `3-14-first-draft-blockout.jpg` | 9 Dec. The first playable draft: blocks and cones standing in for the models. |
| `4-01-models-in-place.jpg` | 10 Dec. The real models placed in the valley for the first time. |
| `4-02-generated-textures.jpg` | 10 Dec. Photo textures generated for grass, path, rock, bark and foliage (magenta is cut away). |
| `4-03-river-bend-plan.jpg` | 10 Dec. Owner: "the layout looks very forced". The river-bend plan that replaced the ring. |
| `4-04-cc0-textures.jpg` | 10 Dec. "Code pass and CC0": free scanned ground textures from Poly Haven. |
| `4-05-cc0-skies.jpg` | 10 Dec. Free photographed evening skies considered for the sky. |
| `4-06-baked-trees.jpg` | 10 Dec. Free scanned trees and grass, baked into light cards for the web. |
| `4-07-camera-flights.mp4` | 10 Dec. The first fluid camera flights between stops (test render). |
| `4-08-stairs-that-looked-odd.jpg` | 10 Dec. Owner: "The stairs in the centre hill looks odd". The plank ramps before the rebuild. |
| `4-09-end-of-the-world.jpg` | 10 Dec. Zoomed out, the world just ends. One of the owner's notes that evening. |
| `4-10-edges-showing.jpg` | 10 Dec. The edge of the world from another side. |
| `5-01-ground-before.jpg` | Before: the wheel standing on flat ground, its edges showing. |
| `5-02-ground-after.jpg` | After: uneven ground, banked earth, weeds and fallen stones at the foot. |
| `5-03-water-before.jpg` | Before: flat water. (After: see review sheet c-water.jpg.) |
| `5-04-mountains-before.jpg` | Before: a wall of pale needles. |
| `5-05-mountains-after.jpg` | After: snow-capped summits catching the low sun. |
| `5-06-stairs-before.jpg` | Before: the hill stairs as thin ramps. |
| `5-07-stairs-after.jpg` | After: a processional way cut into the hill. |
| `5-08-air-before.jpg` | Before: the tower against the sun. |
| `5-09-air-after.jpg` | After: sun shafts, glowing haze and ground mist. |
| `5-10-blooper-camera-in-river-bed.jpg` | Blooper: on a phone, the stop 3 camera backed into the river bed. |
| `5-11-blooper-camera-inside-chariot.jpg` | Blooper: a test camera that landed inside the stone chariot. |
| `5-12-blooper-skirts-as-capes.jpg` | Blooper: the first people render. Every saree and dhoti sat on the shoulders like a cape. |
| `5-13-blooper-saree-cape.jpg` | Blooper: the same fault from behind. |
| `5-14-people-fixed.jpg` | Fixed: the couple on the pilgrim path in a saree and a dhoti. |
| `6-01-now-overview.jpg` | 11 Dec. The whole valley now. |
| `6-02-now-wheel.jpg` | 11 Dec. Stop 1, the wheel. |
| `6-03-now-tower.jpg` | 11 Dec. Stop 2, the tower against the evening sun. |
| `6-04-now-shore-temple.jpg` | 11 Dec. Stop 3, the shore temple. |
| `6-05-now-theatre.jpg` | 11 Dec. Stop 4, the preview theatre. |
| `6-06-now-logo-hill.jpg` | 11 Dec. The logo hill and its stairs. |
| `7-01-analysis-2-sheet.jpg` | 11 Dec. Analysis 2: eight views, what is wrong (yellow) and the fix (green). |
| `7-02-before-overview.jpg` | Before: the whole valley reads as a map. |
| `7-03-before-hill.jpg` | Before: the centre hill as a smooth green dome. |
| `7-04-before-stairs.jpg` | Before: the stair arms laid on bare grass. |
| `7-05-before-shore-temple.jpg` | Before: the shore temple shot from inland, no water. |
| `7-06-before-palms.jpg` | Before: coconut palms as bare sticks. |
| `7-07-before-empty-west-and-leaf-blooper.jpg` | Before: an empty meadow; blooper, a falling leaf drawn as a flat yellow diamond. |
| `7-08-before-empty-east.jpg` | Before: flowers scattered like litter on an even green. |
| `7-09-before-from-gateway.jpg` | Before: the view from the gateway, the strongest frame. |
| `7-10-sound-preview-60s.m4a` | Sound: 60 s along a flight: meadow and koel, up over the valley, the river bank, the lamp's hand bell, the hill bell. |
| `7-11-sound-spectrogram.jpg` | Sound: the same 60 s as a spectrogram (crickets as dotted lines, the koel's hooks, the bells' bands). |
| `7-12-palms-sheet.jpg` | Piece 1 review sheet: palms before, the first try, and now. |
| `7-13-palms-blooper-black-trunks.jpg` | Blooper: palms with black trunks and hairline fronds. |
| `7-14-now-palm-grove.jpg` | Now: the palm grove by the river. |
| `7-15-now-koothambalam-palms.jpg` | Now: palms behind the koothambalam and in its pond. |
| `7-16-now-palms-against-sky.jpg` | Now: palm crowns against the evening sky. |
| `7-17-shore-temple-sheet.jpg` | Piece 2 review sheet: the shore temple before, first try, now. |
| `7-18-shore-temple-first-try-low.jpg` | First try: camera low on the water, the bank hides the river. |
| `7-19-now-shore-temple-over-water.jpg` | Now: the shore temple from a crane over the river. |
| `7-20-granite-hill-sheet.jpg` | Piece 3 review sheet: the hill before, two bloopers, and now. |
| `7-21-hill-blooper-lilac-rock.jpg` | Blooper: the first granite came out lilac, the stones tiny and dark. |
| `7-22-hill-blooper-hollow-stones.jpg` | Blooper: the scanned boulder is an open shell; stones like broken crates. |
| `7-23-now-hill-from-meadow.jpg` | Now: the granite hill from the meadow, lamp pillars by the temple. |
| `7-24-now-hill-from-west.jpg` | Now: the hill from the west, its shoulder and boulder piles. |
| `7-25-now-boulder-pile.jpg` | Now: balanced granite boulders, close. |
| `7-26-now-hill-stop.jpg` | Now: the hill's own stop, low by the stairs. |
| `7-27-ground-west-after.jpg` | 11 Dec. Piece 4: the west meadow after: fields of green and gold, worn path edges, long grass in drifts. |
| `7-28-ground-overview-after.jpg` | 11 Dec. Piece 4: the valley from the gateway after, with granite piles in the open. Still empty of life: piece 5. |
| `7-29-blooper-ground-too-faint.jpg` | 11 Dec. Blooper: the first ground pass was too faint to see, and the meadow had lost its scattered grass. |
| `7-30-ground-long-grass-and-shade.jpg` | 11 Dec. Piece 4: low in the meadow: long grass, dry and green, and darker ground under the trees. |
| `7-31-ground-wildflowers-by-path.jpg` | 11 Dec. Piece 4: wildflowers by the path, yellow sprays and marigold orange. |
| `7-32-ground-long-grass-close.jpg` | 11 Dec. Piece 4: a drift of long grass close up, by the old trees at the wheel. |
| `7-33-blooper-giant-falling-leaf.jpg` | 11 Dec. Blooper: a falling leaf the size of a sheet of paper, drifting across the lens. |
| `7-34-review-ground.jpg` | 11 Dec. The review sheet for piece 4, before and after. |
| `7-35-hamlet-before.jpg` | 11 Dec. Piece 5 before: the meadow east of the shore-temple road, grass and a few trees. |
| `7-36-hamlet-after.jpg` | 11 Dec. Piece 5 after, same camera: rice fields, three huts round a yard, haystacks, a banana grove. |
| `7-37-hamlet-yard.jpg` | 11 Dec. Piece 5: the hamlet yard, with the well, drying saris and lamps in the doorways. |
| `7-38-banana-grove.jpg` | 11 Dec. Piece 5: the banana grove, broad torn leaves and dead ones hanging down the stems. |
| `7-39-great-tree.jpg` | 11 Dec. Piece 5: the great tree on its lamp-ringed platform, with haystacks and a bullock cart. |
| `7-40-river-boats.jpg` | 11 Dec. Piece 5: painted boats pulled in on the river, upstream of the shore temple. |
| `7-41-marigold-garlands.jpg` | 11 Dec. Piece 5: marigold garlands with hanging tassels along the gateway avenue. |
| `7-42-blooper-orange-huts.jpg` | 11 Dec. Blooper: the first huts, bright orange with white stripes, like toys. |
| `7-43-blooper-bead-garlands.jpg` | 11 Dec. Blooper: the first garlands, strings of beads as thick as a wrist. |
| `7-44-blooper-palm-bananas.jpg` | 11 Dec. Blooper: bananas that came out as little palm trees on sticks. |
| `7-45-blooper-platform-beside-tree.jpg` | 11 Dec. Blooper: the great tree's platform standing beside the tree, not round it (the tree pictures have the trunk off-centre). |
| `7-46-review-hamlet.jpg` | 11 Dec. The review sheet for piece 5, before and after. |
| `7-47-whole-before.jpg` | 11 Dec. Piece 6 before: the whole valley, high and steep, like a map. |
| `7-48-whole-after.jpg` | 11 Dec. Piece 6 after: the whole valley from lower in the south-east, woods and clearings, the river as a pale ribbon. |
| `7-49-whole-phone-before.jpg` | 11 Dec. Piece 6 before, phone: the old view looked past the edge of the land. |
| `7-50-whole-phone-after.jpg` | 11 Dec. Piece 6 after, phone: all nine stops, no edge. |
| `7-51-rim-light-stop-2.jpg` | 11 Dec. Piece 6: stop 2 into the sun, with sun shafts and a warm rim on the tower's edge. |
| `7-52-rim-light-stop-7.jpg` | 11 Dec. Piece 6: stop 7, the pavilion's columns warm at their edges. |
| `7-53-blooper-milky-river.jpg` | 11 Dec. Blooper: the first river sheen, so strong the river looked like ice. |
| `7-54-blooper-edge-of-the-world.jpg` | 11 Dec. Blooper: the first lower phone view, looking off the land into black. |
| `7-55-whole-view-candidates.jpg` | 11 Dec. Piece 6: four cameras tried for the whole valley (the old one top left). |
| `7-56-review-whole-valley.jpg` | 11 Dec. The review sheet for piece 6, before and after. |
| `7-57-stop-7-before-cleanup.jpg` | 11 Dec. Stop 7 before: a boulder (the "rock" and the "log") and road lamps in front of the chariot. |
| `7-58-stop-7-after-cleanup.jpg` | 11 Dec. Stop 7 after: open grass in front, chariot and hall clear. |
| `7-59-sound-before-softening-60s.m4a` | 11 Dec. 60 s of the valley's sound before softening: meadow, flight, river bank, lamp, hill bell. |
| `7-60-sound-after-softening-60s.m4a` | 11 Dec. The same flight after: no bells or drum, the river and wind about 8 dB quieter. |
| `7-61-quality-test-blue-hour.jpg` | 11 Dec. Your AI video against the valley today and a quick blue-hour relight of stop 8 in the live site. |
| `7-62-review-people.jpg` | 11 Dec. The review sheet for people at work: the recording at stop 7 and the film shoot at stop 6, before and after. |
| `7-63-film-shoot-close.jpg` | 11 Dec. Close-up: the film unit at Studio Services, director, camera, boom, light and reflector. |
| `7-64-recording-close.jpg` | 11 Dec. Close-up: the four musicians at Rollingstone, tanpura, singer, veena and mridangam. |
| `7-65-review-panels.jpg` | 11 Dec. The review sheet for the panels: words only, opened on arrival, and no numbers in the valley, before and after, wide and on a phone. |
| `7-66-flicker-map-tank-before-after.jpg` | 11 Dec. The flicker test: pixels that pop between frames in red, at the stepped tank before and after the fix. Good for the "how do you find a bug you can only half see" moment. |
| `7-67-review-water.jpg` | 11 Dec. The review sheet for the water: aqua water, the bigger pond, lotus and water lilies, before and after, wide and on a phone. |
| `7-68-lilies-close.jpg` | 11 Dec. Close-up of the stop 8 pond: aqua water with the sky and hall in it, water lilies, lotus and veined pads. |
| `7-69-review-sound-3d.jpg` | 12 Dec. The review sheet for 3D sound: where each sound comes from at stops 3 and 7, the musicians, and loudness before and after. |
| `7-70-sound-before.m4a` | 12 Dec. 50 seconds of the same journey through the valley with the sound as it was (left-right only). Listen with headphones. |
| `7-71-sound-3d-after.m4a` | 12 Dec. The same 50 seconds in 3D: the river turns as the camera turns, and the musicians at stop 7. Listen with headphones. |
| `7-72-review-sky.jpg` | 12 Dec. The review sheet for the sky: stops 2 and 9 before and after, the clouds drifting, and the hill under the new sky. |
| `7-73-sky-drift.jpg` | 12 Dec. The same patch of sky at 0, 100, 200 and 300 seconds: the clouds drift and change shape. |
| `7-74-review-stones.jpg` | 12 Dec. The review sheet for the stones: stop 7 without the great stones behind the hall, stop 6 with the hill's boulders off the pavilion's roof line, before and after. |
| `7-75-review-lamps.jpg` | 12 Dec. The review sheet for the lamps: the runway of posts at stops 9 and 4 before and after, where the eight new lamps stand seen from above, and two of them close. |
| `7-76-review-fixes-land.jpg` | 12 Dec. The third look over the valley, part 1: the foothills, the river gorge, the black hole and the rings in the sky, and the far rice fields, before and after. |
| `7-77-review-fixes-stops.jpg` | 12 Dec. The third look over the valley, part 2: stop 9 through the middle of the gateway on wide screens and phones, and the theatre's projector, before and after. |
| `7-78-review-fields.jpg` | 12 Dec. The review sheet for the fields: stop 2 before (into the evening sun) and after (over the flooded rice, the tower in the water), on a wide screen and a phone. |
| `7-79-review-stone.jpg` | 13 Dec. The review sheet for the sharper stone: the stop 2 tower, the tower close to, the stop 9 gateway and the hill temple at 1024 and 2048 px, and the studio's name at the hill stop made whole. |
| `7-80-review-reflection.jpg` | 13 Dec. Stop 2 as a visitor sees it, panel open and bar showing: the tower's reflection hidden behind the bar and slid away by the resting drift (before), and kept in view (after), on a laptop and a large screen. |
| `7-81-review-phone-panel.jpg` | 13 Dec. Every stop as a visitor sees it, on a phone with the panel open: the tops of the stop 2, 5 and 8 monuments cut off by the top bar (before) and whole (after), the end of the rest, and computers checked. |
| `7-82-review-every-screen.jpg` | 13 Dec. Every stop on every screen: phones upright and sideways, tablets upright, laptops and computers, panel open and closed, before and now; stop 5's pale half disc (the sky through a dip in the far hills) and the higher crane that removed it. |
| `7-83-review-robustness.jpg` | 13 Dec. The review sheet for when things go wrong, on a phone: stop 3 after a graphics card reset (a quarter darker before, as it was now) and the opening page with JavaScript turned off (waiting for ever before, saying why now). |
| `7-84-review-flights.jpg` | 13 Dec. The review sheet for the camera flights: coming down into stop 9 through the marigold garland (before) and along the gateway's own line (now), palms on the river bank brushed (before) and kept clear (now), and the new way down into stop 9 in four moments. |
| `7-85-review-hand.jpg` | 13 Dec. The review sheet for turning the view by hand: the camera among the stop 7 hall's pillars, inside the stop 2 tower and the stop 5 moulding, a palm trunk at stop 8 and a tree at stop 1 (before), and each kept clear (now). |
| `7-86-review-letters.jpg` | 13 Dec. The review sheet for the hill's name seen from beside and behind: the back of the letters a flat grey cut-out (before) and the terrace's dressed stone (now), and the hill shot with the face unchanged. |
| `7-87-review-front-and-audit.jpg` | 13 Dec. The review sheet for the front door and the jury checks: the bare address opening the old map page (before) and the valley's title screen (now), Lighthouse's scores, axe on six screens on a laptop and a phone, and text contrast against the 3D picture. |
| `7-88-review-opening-theatre.jpg` | 14 Dec. The review sheet for the opening film, the trailer on the theatre screen, the posters on their stands and on the stop 3 slab, and the theatre panel with the film's credits. |
| `7-89-review-design-pass.jpg` | Before and after of the design pass: title screen, a stop, Contact, the Vision, the menu, page not found, the plain page and six phone screens. |
| `7-90-review-logo-film-look.jpg` | 18 Dec. The logo film, and stops 1 and 4 before and after the move to its look. |
| `7-91-review-logo-film-look-2.jpg` | 18 Dec. The logo film beside the hill with gold letters, stop 1 and the whole valley, after going further. |
| `7-92-review-film-title-interface.jpg` | 19 Dec. The film-title interface on a laptop and a phone: title card, timeline, credits sheet. |
| `7-93-review-stop-moods.jpg` | 21 Dec. The nine stops, each with its own colour cast and accent. |
| `7-94-review-quiet-look.jpg` | 23 Dec. Before and after of the quiet look on a laptop, and the new look on a phone. |
| `7-95-review-whole-valley-view.jpg` | 23 Dec. The whole-valley view before and after, on a laptop and a phone. |
| `7-96-review-clean-pass-finished.jpg` | 23 Dec. All nine stops, the whole valley, the plain version and the not-found page in the quiet look. |
| `7-97-review-glitches-reduced.jpg` | 24 Dec. Before and after: the mist tear at Rollingstone and the leaf edges. |
