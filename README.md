# Clankslinger

A western side-scroller: a cowboy walks the trail left to right and blows the robot "clankers" to scrap.

Built on the [pixelcore](https://github.com/xikhar/pixelcore) engine (vendored in `engine/`, MIT): baked lit layers,
computed 2D light, bloom and a palette snap. Every kill is an explosion; blasts carve craters out of the ground,
wrecks burn, and explosions chain.

## Run it

Any static server from the repo root, then open `index.html`:

```sh
python3 -m http.server 8000   # http://localhost:8000/
```

Arrows or A/D walk · Space jump · Z/J shoot (or tap) · hold Up/W to shoot straight up · X high diagonal shot · R reload · P pause · M mute

## Layout

- `src/main.js`: the game (levels, terrain destruction, explosions, enemies, duel, HUD)
- `src/sprites.js`: the pixel-puppet sprites, built from code
- `src/stack.js`: the walker clanker as a sprite stack (fake 3D voxel model, baked to 32 turn angles at load)
- `src/audio.js`: Web Audio sound effects and the two chiptune tracks
- `engine/`: pixelcore engine, unmodified
