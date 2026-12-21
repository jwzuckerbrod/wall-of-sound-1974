# Wall of Sound, 1974: working notes for Claude

A historically sourced 3D reconstruction of the Grateful Dead's Wall of Sound
(summer 1974), as a browser app (a story told over the model, then an explorer) and a Blender scene, with stills built
from Cycles renders. Read `docs/handoff.md` first for where things stand.

## Principles

- **Evidence first.** Every number lives in `src/data/wall.config.ts` with a
  `PROVENANCE` entry (confidence + sources). Change the config, not geometry.
  Anything not dated to summer 1974 is labeled (e.g. `materials.stickers`).
- **Check against photographs.** Pechner's May 17, 1974, photo has a solved
  camera (`build_scene.py --shot pechner`, `blender/compare.py`). The story is
  set at the **Hollywood Bowl, July 21, 1974**.
- **Record findings** in `docs/qa-findings.md` (numbered sections; last is
  §31) and gear in `docs/surviving-gear.md`.
- **Run `npm run check` and `npm run verify` before committing.** 641 drivers.

## 3D / Render quality bar

- Target is photorealism that matches the reference photos. Before showing any render, compare it side by side with the closest reference photo. Check palette (no lime grass, no overly clean surfaces), scale of figures, street/car coherence, and look for artifacts (sheen, scrambled tiles, floating parts). List the gaps you found rather than presenting a render as finished.
- Don't present plain boxes or placeholder geometry as a deliverable.

## Running things

- Browser app: `npm run dev` (port 5174; `.claude/launch.json` "wall-of-sound").
- Phone review: `npm run phone [path]` opens `phone.html`, a dev-only device frame, in
  Safari (right sizes, no touch). `npm run phone -- --sim [path]` opens real Safari on a
  simulated iPhone instead, for touch; it needs Xcode.
  The story's stills via `npm run story:images`.
- After config changes: `npm run export:scene` (writes `blender/scene.json`).
- Blender: `/Applications/Blender.app/Contents/MacOS/Blender -b -P <script> -- <args>`
  - `blender/build_scene.py --shot pechner|gear|rack|cluster [--venue arena|outdoor|hollywood]`
  - `blender/stage_review.py --venue hollywood --shot bowl|bowl-hero|title|garcia-mark|cluster-up|amps-close --sun 30,-50 --exposure 0.3 [--samples N --scale % --name X --no-crowd --tint systems|evidence --meters out.json]`
  - `blender/crowd_mask.py mask|composite|tiles|place|grade ...`
  - `blender/make_people.py --count 144` regenerates the crowd library.
  - `blender/export_instruments.py` bakes the instruments to `public/models/*.glb`
    for the explorer (after `npm run export:scene`; about a minute).
  - `blender/make_roadies.py -- --src <dir>` cleans and places the crew's AI meshes on the
    scaffold, `public/models/crew.glb` (from `structure.crewAloft`; qa-findings §25).
- Shared layout code feeds both renderers: `src/geometry/arrays.ts` (each
  cabinet's finish and build), `roadgear.ts` (every case and label), `bowl.ts`
  (the Hollywood Bowl), `scaffold.ts` (`tieDyePanels`, `vocalMics`). Change
  them, not the Python. The explorer opens at the Bowl; `?venue=indoors` opens indoors.
- The far hills at the Bowl are a World Labs Atlas splat of our own Blender renders (qa-findings §28–29),
  cut by `node scripts/cut-splat.mjs <atlas .spz>` to `public/splats/bowl-hills.spz`; drawn with Spark,
  high and medium tiers only. Atlas costs credits: state the price before every job (draft 500, refined 5,000).
- `blender/scale/vwbus.py` and `b737.py` script the bus and the airliner to
  `public/models/` (after `npm run export:scene`). They appear under the explorer's
  "Compare size" menu, or with `?compare` and `?compare=737` (`&at=behind` or `&at=front`).
- The page opens on **the story**, told in steps over the live model: the steps in
  `src/story/steps.tsx` (camera, what the model shows, words, sources), the card and
  stills in `src/story/StoryLayer.tsx`; `src/App.tsx` applies a step to the explorer's
  state. `#<step id>` opens a step; `#explore` or any `?query` opens the explorer
  (except share tags and `?landing=`).
- The shows and the map: `src/data/shows.ts` (every night, its venue's coordinates, its releases and
  its Spotify and Play Dead links) feeds the Listen players, the list and the map (`src/ui/TourMap.tsx`, projection in
  `src/geometry/tourmap.ts`). The map's outlines are baked from Natural Earth by
  `node scripts/make-map.mjs <folder of its GeoJSON>`; rerun only if the projection changes.
- The story's first screen is an **A/B test** (from November 2026): `src/story/Landing.tsx`
  draws one of three designs per visitor (`src/story/landingTest.ts`: `lights` A, `photo` 1,
  `systems` 5), shown in place of the loading screen; `?landing=…` previews one. The dashboard's
  "Landing test" panel (personal-website project, `worker/analytics.js`) reads its events, so keep
  the ids and event names while it runs. Mockups of all the ideas: `landing-mockups.html` (dev only).
- The explorer's interface: places to stand, the View row's chips and each one's
  line, in `src/scene/views.ts` (`PLACES`; no dots on the model); camera poses and
  their sourced text in `src/scene/tour.ts` (`TOUR`, also used by the story), the
  overview and instrument cards in `src/ui/Cards.tsx`, top and bottom bars in
  `src/ui/Controls.tsx`.
- Analytics: `index.html` loads the counter from jzuckerbrod.com/s.js
  (personal-website project); events via `track()` and the step on screen via `setStep()` in
  `src/analytics.ts` (used in `src/App.tsx`). Dashboard at jzuckerbrod.com/stats; for questions about
  visitors, run `npm run stats:export` then `stats:report` in the personal-website project.
  **Keep step ids stable** (`id` in `src/story/steps.tsx`): analytics history is keyed by them, so renaming
  one splits its history in two. Change the `name` freely; add a new id only for a genuinely new step.
- Published at https://jwzuckerbrod.github.io/wall-of-sound-1974/ by
  `.github/workflows/pages.yml` on every push to master: ask before pushing.
- Renders go to `.shots/` (ignored). Reference photos are in `.shots/reference/`
  (ignored: other people's photos).

## Deploys

- Never say a deploy is 'live' until you have fetched the production URL, confirmed the new commit or changed content is present, and checked it at a phone viewport using the project's browser-based iPhone previewer (not the Xcode Simulator).

## Ignored local assets (not in git; needed for full renders)

- `blender/assets/polyhaven/`: Poly Haven CC0 plants, ground, sky (147 MB).
- `blender/assets/crew-ai/`: the crew's AI pictures, raw meshes and helper scripts.
- `blender/assets/makehuman/zips/`: MPFB add-on + MakeHuman packs (912 MB);
  `people.blend` (144 people, 386 MB). MPFB is installed in Blender's user
  extensions. Hair 02/03 are **CC-BY: credit the MakeHuman community** if
  renders are published.

## How the user works

- Explain plainly; recommend one option, don't survey. Ask before downloads,
  purchases, or anything paid.
- **Kling (AI image edits) costs credits: state the exact price before every
  job.** Kling O1 = 1 credit; Nano Banana Pro = 20. Balance was 19 on 2026-10-07.
  AI edits may only touch masked crowd pixels, never the Wall.
- **Build mobile-first, for every site.** Design and test each change at phone
  size first (thumb-sized targets, nothing that fights scrolling, portrait and
  sideways), then widen. Review it with `npm run phone`.
- **American English everywhere**: spelling (color, center, meter, gray) and dates (July 21, 1974)
  in copy, docs and comments.
  Older code identifiers and the Blender scripts' comments are still British; leave those names.
- Commit in logical pieces with clear messages; push when asked.
