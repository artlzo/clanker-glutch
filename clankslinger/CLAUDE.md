# Clankslinger: saddle up

A pixel-art western ride game in one HTML page. A cowboy rides through towns, desert, canyon, snow, Armageddon, a slime bog and a ruined town, shooting at clankers and drones and picking up kyber gems. The page also has a Builder (wardrobe), a Gallery of every asset and in-page release notes.

## Layout
- `src/page.html`: the page shell. Holds the head, the notes and changelog HTML, and two markers: `/*@@STYLES@@*/` and `/*@@SCRIPT@@*/`.
- `src/styles.css`: all CSS.
- `src/sprites.js`: palette, the pixel-puppet method (palette letters, posed parts, outline), hero, horse, rigs, drones, kyber art (`KYART`, `KYBER`).
- `src/scene.js`: the places and props.
- `src/sound.js` (v26.11): sound. `SNDLIB` (catalog injected by build.js), `SYN` (sounds made in code), `SEVS` (game events and their first recipes), `sfx(id, {x, px, vol})` plays an event, `sndAmbTick` runs the place's ambience loop, and the Sound board (`sndOpen`, `SB`, `sbRec`, `sbLib`). Edits live in localStorage `clank-snd`.
- `src/sounds/<pack>/*.ogg`: Kenney CC0 clips (impact, rpg, scifi), copied to `dist/sounds/` at build. The page fetches them, so open it through a server (`npm run serve`), not as a file.
- `src/boss-art.js` (v26.14): Big Boiler's frames, written by `tools/boiler.py` (stand-in art; replace the frames, keep the names).
- `src/level.js` (v26.14): level 1 and its boss. `LV` (phase, waves in `LVWAVES`, TNT, streak, bounty), `BO` (the boss; lives at a screen x), `lvStart`, `lvQuit` (puts Art's own place and mount back), `stepLevel`, `drawLevel`, `drawLevelHud`, `lvEnd`. Runs before app.js, like sound.js.
- `src/app.js`: everything else: ride loop, physics, clankers, kyber pickups and VFX, fidelity and colour grade, Builder, game UI, gallery, holo cards, title screen.
- `src/assets/*.png`: pictures inlined at build time with `@@ASSET:name.png@@`.
- `build.js`: joins the parts into `dist/index.html` (the published single file) and `dist/notitle.html` (title screen skipped, for tests).
- `tests/`: jsdom checks. `tests/run.js` runs them all.

The scripts share one block scope, in this order: sprites, scene, sound, boss-art, level, app. sound.js runs before app.js, so it only touches app names inside functions. Names are global within it, so check for clashes before adding a top-level name.

## Commands
- `npm install` once (jsdom, for tests).
- `npm run build`: writes `dist/`.
- `npm test`: builds, then runs every check. Each check ends with `errors [...]` and passes when the list is empty. `node tests/run.js holo` runs only matching checks.
- `npm run serve`: builds and serves `dist/` at http://localhost:8080.

## How Art likes the work
- Short bullets, sharp and to the point. Say what something is.
- Every version gets a number (v26.4, v26.5...), a line at the top of the changelog in `src/page.html` and `CHANGELOG.md`, and a "What changed in vX" section with a before and after picture. Keep the newest two "What changed" sections; drop the older one.
- When trying a look, show several versions side by side to pick from.
- Never .docx. Don't call him "big dog".
- Mark new code with a version comment, like `// v26.4` or `/* v26.4: ... */`, as the existing code does.

## Pixel rules
- No blending or smoothing: every screen pixel is one art pixel. Canvas draws keep `imageSmoothingEnabled = false`.
- Colours come from palette ramps; gradients are done with the 4x4 Bayer dither.
- Characters get a rim light on the side facing the sun or moon. The holo cards' lamp sits up and to the left.

## Where things live in app.js
Search for these section comments:
- `/* ---- player ---- */`: ride state and controls.
- `/* ---- v15: clankers.`: enemies on the trail.
- `/* ---- v26.7: clanker puppets`: Feral cycles cut from each clanker's art. `PUP` (parts: seeds, pivots, parents), `pupParts`, `pupPose`, `pupTimeline` (idle, walk, attack, hit, death), `pupFrames`, `pupBox`, `pupCv`, `pupGlow`, `ckAnim` (which cycle a clanker on the trail is in).
- `/* ---- v26.8: deaths`: `ckKill` (hit-stop, then the style in `PUPDEATH`: gib, Art's pick; launch and melt kept), `dieGib`, `dieBlast`, `stepDie`, `drawDie`, `drawScorch`, `galGib` (gallery Death).
- `/* ---- v26.6: shots hit.`: clanker HP (`CKHP`), attacks (`CKATK`), hits (`ckBolt`, `ckKit`, `ckDamage`), deaths into scrap (`ckDie`), orbs and swipes (`FIGHT`, `ckFight`, `drawFight`), the cowboy getting hurt (`hurtRider`).
- `/* ---- kyber power-ups`: gems on the trail, pickup, `takeKyber`; v26.3 pickup effects (`VFX`, `vfxPickup`, `drawVfx`) follow it.
- `/* ---- v26: colour grade`: scenery grade.
- `/* ---- v26.4: holo item cards`: `HOLO` (foil renderer: grating equation, 3 parallax layers, backward perspective), `HOLO_ART` (flavour text), `holoCardArt` (card art), gallery hookup.
- `/* ---- v17: the gallery.`: gallery sections (`galDeal`), cards and loop. v26.9: square cards (`galBB`, `galSquare`, `GFLOOR`), `galRearFire` (Rear up + fire ×3), board motions in `galBoard`.
- `/* ---- v26.5: Save from the gallery`: per-card Save menu (`GREC`, `recArt` renders a card at any time, `recFrame`, `recSheet`, `recVideo`). Sample exports in `exports/v26.5-samples/`.

## State at hand-over (Dec 10, 2026)
- Built: v26.9.1 (clankers walk with Stomp, Art's pick; walk frames planted on the ground) in `dist/`, on main (Dec 11). v26.9: Gallery cleanup (square cards, grouped controls, rear + fire). v26.8 (gib deaths, Art's pick); v26.7 added Feral clanker animation. v26.6 to v26.8 are on main (commit 6cccade, Dec 11) along with v26.5 in artlzo/clanker-glutch (public), live at https://artlzo.github.io/clanker-glutch/. Last published: v26.4, as the claude.ai artifact "Clankslinger: saddle up". The v26.4 build had sha256 ba3cc145343f859df40be8e54b34468de73531a1a7865f15bc143c923d561f54.
- v26.11 (Dec 13): sound and the Sound board, live on main (PR 4, merged Dec 13). Recipes are Claude's first picks; Art tunes them on the board and pastes Copy my changes back to bake them in as defaults.
- Settled: clanker hits cost the cowboy HP (v26.6). Open question for Art: what is "Pixelcore" (he mentioned it; nothing by that name was found)?
- Checks run in jsdom with a stub canvas, so they catch errors and wiring, not looks. Look at the page in a real browser before calling a visual change done.
