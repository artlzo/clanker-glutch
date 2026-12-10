// Clankslinger: a cowboy walks the trail left to right and blows the clankers to scrap.
// Built on the pixelcore engine (engine/): baked, lit layers; computed light; a palette snap; particles.
//
// What the rework adds over the original toy-like version:
//   * every kill is an explosion: a fireball, a light that floods the scene, a shockwave, smoke, metal and dirt
//     debris that bounces on the ground, embers, screen shake and a hit-stop
//   * the ground is destructible: blasts carve craters out of the play layer itself (the engine relights them),
//     the rim glows hot and cools to char, the craters stay and the walkers fall into them
//   * fire: wrecks keep burning for seconds, flying clankers fall in flames and explode where they land
//   * explosions chain: a blast kills the clankers and red barrels next to it
// The story, the waves, the enemies, the power-ups, the UFO and the high-noon duel are the original game's.
import {
  createApp, bakeScene, Z, rampFrom, buildPalette, registerPalette, hexToLinear, makeStyle,
  createParticles, keyLight, mergeEnv, font, FONT_TINY, FONT_UI, scaleFont, stampText, hash2, valueNoise,
} from '../engine/pixelcore.js';
import { WALK_N, HEX, COW, COW_H, COW_MUZZLE, ENS, ESZ, enFrame, PTS, ECOL, SAUCER, PWS, PW_LABEL, TUMBLE, HAT, POW } from './sprites.js';
import { audio, store } from './audio.js';
import { WALKER3D, WALKER_PARTS, turnIndex, partFrame } from './stack.js';

const SFX = audio.SFX;
const W = 384, H = 216, HOR = 128, GROUND = 176, BED = H - 4;
const PH = COW_H, PW_ = 28, WALK = 80, JUMP_V = 178, GRAV = 460, CAM_LEAD = 120, STEP_UP = 7;
const rnd = (a, b) => a + Math.random() * (b - a);
const YAW_L = -0.42, YAW_R = -Math.PI + 0.42, TURN_RATE = 5.5;   // the 3D walker: three-quarter view facing left / right, turn speed (rad/s)
const pick = (a) => a[(Math.random() * a.length) | 0];
const lin = (c) => hexToLinear(c);

// ---- palette: ramps dark -> light ----------------------------------------------------------------------------
const R = {
  DIRT: rampFrom([0x140a0a, 0x3e1e16, 0x6e3a22, 0xa05e34, 0xcc8a52, 0xeab47a, 0xfadcaa], 12),
  ROCK: rampFrom([0x1c0a10, 0x52202c, 0x8c3a3c, 0xc66652, 0xec9a74, 0xfac8a2], 10),
  WOOD: rampFrom([0x140a08, 0x44201a, 0x743a24, 0xa05a32, 0xca8848, 0xeab476], 9),
  CACT: rampFrom([0x0c1c1e, 0x164642, 0x247466, 0x4ca486, 0x96cca2], 7),
  FIRE: rampFrom([0x1a0606, 0x5a1008, 0xb02810, 0xe8601c, 0xffa236, 0xffde80, 0xfffbe8], 12),
  SMOKE: rampFrom([0x0a0809, 0x221c20, 0x3e3438, 0x625656, 0x8e8280, 0xbab0a8], 8),
  STEEL: rampFrom([0x0e1216, 0x343a44, 0x5e6874, 0x929ca6, 0xd4dade], 7),
  TEAL: rampFrom([0x08222c, 0x127080, 0x2cb4c0, 0x7ce4e4, 0xe0fffa], 7),
  SKYD: rampFrom([0x0c2a32, 0x166068, 0x22949c, 0x5ac4c4, 0xb6e4d4, 0xf4e8c4], 8),
  SKYW: rampFrom([0x261434, 0x642848, 0xb4464c, 0xec7852, 0xf8b668, 0xfde0a0], 10),
  NITE: rampFrom([0x04050d, 0x0e1230, 0x1c2650, 0x323f78, 0x56669a], 7),
};
registerPalette('gulch', buildPalette({ ramps: Object.values(R), colors: Object.values(HEX) }));
const FIREHOT = [R.FIRE[11], R.FIRE[10], R.FIRE[8], R.FIRE[6], R.FIRE[4]];

// ---- times of day: one per wave, in turn ---------------------------------------------------------------------
const TOD = [
  { name: 'HIGH AFTERNOON', key: { azimuth: 62, elevation: 52, color: 0xfff0d8, intensity: 1.15 }, top: R.SKYD[2], bottom: R.SKYD[6], amb: [0.2, 0.18, 0.17], ambFar: [0.42, 0.4, 0.4], fog: R.SKYD[5], sun: [300, 42, 11], night: false, bands: [R.SKYD[1], R.SKYD[2], R.SKYD[2], R.SKYD[3], R.SKYD[3], R.SKYD[4], R.SKYD[5], R.SKYD[6], R.SKYD[7]] },
  { name: 'SUNDOWN', key: { azimuth: 18, elevation: 16, color: 0xffa868, intensity: 1.3 }, top: R.SKYW[1], bottom: R.SKYW[7], amb: [0.15, 0.11, 0.13], ambFar: [0.34, 0.26, 0.28], fog: R.SKYW[6], sun: [292, 112, 22], night: false, bands: [R.SKYD[0], R.SKYD[1], R.SKYD[2], R.SKYD[3], R.SKYW[9], R.SKYW[8], R.SKYW[7], R.SKYW[6], R.SKYW[5]] },
  { name: 'DUSK', key: { azimuth: 12, elevation: 8, color: 0xe07068, intensity: 0.62 }, top: R.NITE[2], bottom: R.SKYW[3], amb: [0.09, 0.07, 0.11], ambFar: [0.2, 0.15, 0.22], fog: R.SKYW[2], sun: null, night: true, bands: [R.NITE[1], R.NITE[2], R.NITE[3], R.SKYW[1], R.SKYW[2], R.SKYW[3], R.SKYW[4], R.SKYW[5], R.SKYW[4]] },
  { name: 'MIDNIGHT', key: { azimuth: 125, elevation: 40, color: 0x8a98ff, intensity: 0.32 }, top: R.NITE[0], bottom: R.NITE[3], amb: [0.05, 0.055, 0.09], ambFar: [0.1, 0.11, 0.17], fog: R.NITE[2], sun: null, moon: [80, 34, 7], night: true, bands: [R.NITE[0], R.NITE[0], R.NITE[1], R.NITE[1], R.NITE[2], R.NITE[2], R.NITE[3], R.NITE[3], R.NITE[4]] },
];
function envFor(T) {
  return mergeEnv({
    palette: 'gulch',
    sky: { top: lin(T.top), bottom: lin(T.bottom) },
    ambient: { near: T.amb, far: T.ambFar, form: 0.3 },
    fog: { near: lin(T.fog).map((v) => v * 0.7), far: lin(T.fog), density: 0.55, hue: 0.5, form: 0.5 },
    gi: { sky: lin(T.top).map((v) => v * 0.4), emissiveGain: 2.2 },
    bloom: { threshold: 0.9, intensity: 1.8, halo: 0.08 },
    lights: { dither: 0.02 },
    emissiveGain: 0.7,
    litClamp: 0.85,
  }, keyLight({ ...T.key, color: lin(T.key.color) }));
}

// ---- the level: baked layers ---------------------------------------------------------------------------------
const SALOON_X = 12, TOWER_X = 128, CACTUS_SLOT = 110;
const rh = (a, b, s) => hash2(a, b, s);
function cactiIn(x0, x1) {
  const out = [];
  for (let k = Math.max(3, Math.floor(x0 / CACTUS_SLOT)); k * CACTUS_SLOT < x1; k++) {
    if (rh(k, 3, 61) > 0.6) continue;
    out.push({ x: k * CACTUS_SLOT + Math.floor(rh(k, 1, 61) * 70), h: 14 + Math.floor(rh(k, 2, 61) * 14) });
  }
  return out;
}

/** paint one wave's world. Every layer behind the play plane is a function of its own px (rigid). */
function bakeLevel(LW, T, seed, barricades) {
  const stages = [
    { name: 'sky', paint(ctx) {   // the sky in flat bands with dithered seams (unlit), then stars, sun, moon
      const P = ctx.layers.sky, BY = [0, 22, 44, 62, 78, 92, 104, 114, 122];
      P.brush({ z: 0.99, occ: 0 });
      for (let b = 0; b < T.bands.length; b++) {
        const y0 = BY[b], y1 = b + 1 < T.bands.length ? BY[b + 1] : HOR + 6;
        for (let y = y0; y < y1; y++) for (let x = 0; x < P.w; x++) P.put(x, y, b > 0 && ((y === y0 && x % 2 === 0) || (y === y0 + 1 && x % 4 === 1)) ? T.bands[b - 1] : T.bands[b]);
      }
      if (T.night) { P.brush({ z: 0.96, occ: 0, emis: 120 }); for (let i = 0; i < 70; i++) { const x = Math.floor(rh(i, 1, 77) * P.w), y = Math.floor(rh(i, 2, 77) * 90); P.rect(x, y, rh(i, 3, 77) < 0.15 ? 2 : 1, 1, rh(i, 4, 77) < 0.7 ? R.SKYD[7] : R.TEAL[5]); } }
      if (T.sun) { const [sx, sy, sr] = T.sun; P.brush({ z: 0.96, occ: 0, emis: 150 }); for (let y = -sr; y <= sr; y++) for (let x = -sr; x <= sr; x++) { if (x * x + y * y > sr * sr) continue; if (sr > 15 && y > 2 && y % 5 === 0) continue; P.put(sx + x, sy + y, y < -sr * 0.3 ? R.FIRE[11] : y < sr * 0.3 ? R.FIRE[10] : R.FIRE[8]); } }
      if (T.moon) { const [mx, my, mr] = T.moon; P.brush({ z: 0.96, occ: 0, emis: 90 }); for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y <= mr * mr) P.put(mx + x, my + y, rh(x + 9 >> 1, y + 9 >> 1, 5) < 0.2 ? R.STEEL[5] : R.STEEL[6]); }
    } },
    { name: 'far', paint(ctx) {   // a far broken range
      const P = ctx.layers.far;
      for (let x = 0; x < P.w; x++) {
        const top = Math.round(HOR - 18 - valueNoise(x * 0.018, 0, 11) * 22 - (rh(x >> 3, 0, 12) < 0.3 ? 2 : 0));
        for (let y = top; y < HOR + 2; y++) { P.brush({ z: Z.BG3 ?? 0.92, occ: 0, nx: 0, ny: y === top ? -1 : 0 }); P.put(x, y, R.ROCK[y === top ? 6 : 5]); }
      }
    } },
    { name: 'mesas', paint(ctx) {   // stepped mesas with caps, strata, a lit flank and a shade flank
      const P = ctx.layers.mesas;
      for (let m = 0, x0 = 10; x0 < P.w; m++, x0 += 70 + Math.floor(rh(m, 1, 21) * 90)) {
        const w = 24 + Math.floor(rh(m, 2, 21) * 40), top = HOR - 14 - Math.floor(rh(m, 3, 21) * 22), step = 6 + Math.floor(rh(m, 4, 21) * 6);
        const L = x0 - step, Rr = x0 + w + step;
        for (let x = L; x < Rr; x++) {
          const tt = x < x0 || x >= x0 + w ? top + 8 + (x < x0 ? 0 : 2) : top, u = (x - L) / (Rr - L);
          const nx = u > 0.66 ? 0.62 : u < 0.14 ? -0.7 : -0.1;
          const crack = rh(x, 5, m) < 0.07 ? 4 + Math.floor(rh(x, 6, m) * 10) : 0;
          for (let y = tt; y < HOR + 4; y++) {
            const cap = y - tt < 2, strata = (y - top) % 7 === 3 && rh(x >> 1, y, m) < 0.85, cr = crack && y > tt + 2 && y < tt + 2 + crack;
            P.brush({ z: 0.8, occ: 0, nx: cap ? 0 : nx, ny: cap ? -1 : 0 }); P.put(x, y, R.ROCK[cap ? 7 : cr ? 2 : strata ? 3 : 5]);
          }
        }
      }
    } },
    { name: 'flats', paint(ctx) {   // the desert floor to the horizon, a low ridge, telegraph poles, sage
      const P = ctx.layers.flats;
      for (let x = 0; x < P.w; x++) {
        const top = Math.round(HOR - 2 - valueNoise(x * 0.06, 3, 31) * 5);
        for (let y = top; y < GROUND + 10; y++) {
          const streak = (y - HOR) % 6 === 4 && rh(x >> 4, y, 2) < 0.35;
          P.brush({ z: 0.68, occ: 0, nx: 0, ny: y === top ? -1 : -0.85 }); P.put(x, y, R.DIRT[y < HOR + 3 ? 7 : streak ? 9 : 8]);
        }
      }
      for (let px = 30; px < P.w; px += 128) {   // poles and sagging wires
        for (let y = HOR - 30; y < HOR + 2; y++) { P.brush({ z: 0.67, nx: -0.6, ny: 0 }); P.put(px, y, R.WOOD[3]); P.brush({ nx: 0.6 }); P.put(px + 1, y, R.WOOD[4]); }
        P.brush({ z: 0.67, nx: 0, ny: -1 }); P.rect(px - 5, HOR - 27, 12, 1, R.WOOD[4]);
        for (const dx of [-5, 6]) for (let x = px + dx; x < px + dx + 128; x++) { const u = (x - px - dx) / 128; P.put(x, HOR - 28 + Math.round(Math.sin(u * Math.PI) * 6), R.WOOD[1]); }
      }
      for (let i = 0; i < P.w / 18; i++) {   // sagebrush
        const x = Math.floor(rh(i, 1, 41) * P.w), y = HOR + 8 + Math.floor(rh(i, 2, 41) * (GROUND - HOR - 6)), w = 3 + Math.floor(rh(i, 3, 41) * 4);
        for (let a = 0; a < w; a++) for (let b = 0; b < 3; b++) { if ((a === 0 || a === w - 1) && b === 0) continue; P.brush({ z: 0.66, nx: (a - w / 2) / w, ny: b === 2 ? -1 : -0.4 }); P.put(x + a, y - b, R.CACT[b === 2 ? 4 : 3]); }
      }
    } },
    { name: 'back', paint(ctx) {   // the far wall of the cut: what a crater opens onto
      const P = ctx.layers.back;
      for (let x = 0; x < LW; x++) for (let y = GROUND + 2; y < H; y++) {
        const v = valueNoise(x * 0.08, y * 0.12, 17), band = ((y - GROUND + Math.round(v * 4)) / 7 | 0) % 2;
        P.brush({ z: Z.WALL, occ: 0, nx: (v - 0.5) * 0.8, ny: (y - GROUND) % 7 === 0 ? -0.5 : 0 }); P.put(x, y, R.DIRT[2 + band + (v > 0.7 ? 1 : 0)]);
      }
    } },
    { name: 'play', paint(ctx) {
      const P = ctx.layers.play;
      // the trail's ground: a lit crust, strata in relief, pebbles, a bedrock floor nothing breaks
      for (let x = 0; x < LW; x++) for (let y = GROUND; y < H; y++) {
        const d = y - GROUND, band = Math.floor((d + Math.round(valueNoise(x * 0.05, 1, 5) * 3)) / 6);
        const edge = (d + Math.round(valueNoise(x * 0.05, 1, 5) * 3)) % 6;
        let c = R.DIRT[Math.max(2, 7 - (band % 3) - (y >= BED ? 4 : 0))], ny = edge === 0 ? -0.5 : edge === 5 ? 0.4 : 0;
        if (d < 2) { c = R.DIRT[d ? 8 : 9]; ny = -1; }
        else if (rh(x >> 1, y >> 1, 8) < 0.05) c = R.ROCK[4 + ((x + y) & 1)];
        P.brush({ z: Z.SURFACE, occ: 255, nx: 0, ny }); P.put(x, y, c);
      }
      // the saloon: boards in relief, a cornice, a sign, windows that glow after dark, swing doors
      const sx = SALOON_X, sTop = GROUND - 92;
      for (let y = sTop; y < GROUND; y++) for (let x = 0; x < 48; x++) {
        const r = (y - sTop) % 4, n = r === 0 ? -0.55 : r === 3 ? 0.45 : 0;
        P.brush({ z: Z.PROP, occ: 176, nx: x >= 45 ? 0.8 : 0, ny: y < sTop + 3 ? -1 : n }); P.put(sx + x, y, R.WOOD[y < sTop + 3 ? 6 : 4 + (rh(x >> 3, y >> 2, 11) < 0.3 ? 1 : 0) - (r === 3 ? 1 : 0)]);
      }
      P.brush({ z: Z.PROP - 0.01, nx: 0, ny: 0 }); P.rect(sx + 4, sTop + 8, 40, 11, R.WOOD[1]); P.rect(sx + 5, sTop + 9, 38, 9, R.DIRT[10]);
      P.brush({ z: Z.PROP - 0.02 }); stampText(P, 'SALOON', sx + 24, sTop + 11, { font: FONT_TINY, color: R.FIRE[3], align: 'center' });
      for (const wx of [5, 29]) { P.brush({ z: Z.PROP - 0.01, emis: T.night ? 110 : 0, nx: 0, ny: 0 }); for (let y = sTop + 28; y < sTop + 40; y++) for (let x = wx; x < wx + 14; x++) P.put(sx + x, y, x === wx + 7 || y === sTop + 33 ? R.WOOD[1] : T.night ? R.FIRE[8] : R.SKYD[3]); }
      P.brush({ z: Z.PROP - 0.01, emis: 0 }); P.rect(sx + 12, GROUND - 30, 24, 30, R.WOOD[0]);
      P.brush({ z: Z.PROP - 0.02, emis: T.night ? 40 : 0 }); for (let y = GROUND - 22; y < GROUND - 6; y++) { P.rect(sx + 13, y, 10, 1, y % 3 ? R.FIRE[7] : R.WOOD[3]); P.rect(sx + 25, y, 10, 1, y % 3 ? R.FIRE[7] : R.WOOD[3]); }
      P.brush({ z: Z.PROP - 0.02, emis: 0, ny: -1 }); P.rect(sx - 4, sTop + 44, 56, 3, R.WOOD[5]);   // porch roof
      for (const px of [sx - 2, sx + 48]) { P.brush({ z: Z.PROP - 0.02, ny: 0, nx: -0.5 }); P.rect(px, sTop + 47, 2, GROUND - sTop - 47, R.WOOD[3]); }
      // the water tower: legs, braces, a round tank with staves and bands, a cone roof
      const tx = TOWER_X, tb = GROUND;
      for (const lx of [tx + 4, tx + 26]) for (let y = tb - 48; y < tb; y++) { P.brush({ z: Z.PROP + 0.01, occ: 176, nx: -0.6, ny: 0 }); P.put(lx, y, R.WOOD[2]); P.brush({ nx: 0.6 }); P.put(lx + 1, y, R.WOOD[3]); }
      for (let i = 0; i < 22; i++) { P.brush({ z: Z.PROP + 0.01, nx: 0, ny: 0 }); P.put(tx + 5 + i, tb - 44 + Math.round(i * 1.9), R.WOOD[2]); P.put(tx + 26 - i, tb - 44 + Math.round(i * 1.9), R.WOOD[1]); }
      for (let y = tb - 74; y < tb - 48; y++) for (let x = 0; x < 32; x++) {
        const u = (x + 0.5) / 32 * 2 - 1, band = y === tb - 66 || y === tb - 56;
        P.brush({ z: Z.PROP, occ: 176, nx: u * 0.9, ny: 0 }); P.put(tx + x, y, band ? R.STEEL[2] : R.WOOD[x % 4 === 0 ? 3 : 4 + (rh(x, y >> 2, 6) < 0.3 ? 1 : 0)]);
      }
      for (let y = tb - 82; y < tb - 73; y++) { const hw = Math.min(18, 4 + (y - tb + 82) * 2); P.brush({ z: Z.PROP, nx: 0, ny: -0.8 }); for (let x = -hw; x < hw; x++) P.put(tx + 16 + x, y, R.WOOD[3 + ((x + y) & 1)]); }
      // saguaros along the trail
      for (const c of cactiIn(0, LW)) {
        const x = c.x, base = GROUND, h = c.h;
        const col = (cx, y0, y1, w) => { for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) { const u = (i + 0.5) / w * 2 - 1; P.brush({ z: Z.PROP + 0.02, occ: 176, nx: u * 1.1, ny: y === y0 ? -0.8 : 0 }); P.put(cx + i, y, R.CACT[3 - (w >= 3 && i === 1 && (y & 1) ? 1 : 0) + (u > 0.3 ? 1 : 0)]); } };
        col(x - 1, base - h, base, 5); col(x - 5, base - h + 5, base - h + 11, 3); col(x - 5, base - h + 10, base - h + 12, 5);
        col(x + 4, base - h + 3, base - h + 8, 3); col(x + 3, base - h + 7, base - h + 9, 4);
      }
      // barricades: plank walls the clankers chew through, the ground's own solid
      for (const b of barricades) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
        if (j < 3 && (i < 3 - j || i > b.w - 1 - (3 - j))) continue;
        if (j > b.h - 5 && Math.abs(i - (b.w - 1) / 2) < 4) continue;
        P.brush({ z: Z.SURFACE - 0.01, occ: 255, nx: 0, ny: j === 0 ? -1 : (j % 4 === 0 ? -0.4 : 0) });
        P.put(b.x + i, b.y + j, j === 4 || j === b.h - 4 ? R.STEEL[2] : i % 5 === 0 ? R.WOOD[2] : R.WOOD[4]);
      }
    } },
  ];
  return bakeScene({
    seed, view: [W, H], size: [LW, H], stages,
    layers: [
      { name: 'sky', z: 0.96, parallax: 0.05 },
      { name: 'far', z: 0.92, parallax: 0.2 },
      { name: 'mesas', z: 0.8, parallax: 0.42 },
      { name: 'flats', z: 0.68, parallax: 0.7 },
      { name: 'back', z: Z.WALL, parallax: 1 },
      { name: 'play', z: Z.SURFACE, parallax: 1, finish: true },
    ],
  });
}

// ---- the destructible play layer -----------------------------------------------------------------------------
// solid: 1 ground, 2 barricade (what bodies stand on and shots hit). Craters erase the layer's own px; their rim is
// set hot (an emissive orange that cools to char), and each change re-uploads one rectangle.
function createTerrain(layer, LW, barricades, renderer) {
  const A = layer.albedo, U = layer.aux, solid = new Uint8Array(LW * H);
  for (let y = GROUND; y < H; y++) for (let x = 0; x < LW; x++) solid[y * LW + x] = 1;
  for (const b of barricades) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const p = ((b.y + j) * LW + b.x + i); if (U[p * 4]) solid[p] = 2; }
  const hot = [];   // [px index, heat 0..1]
  let dx0 = 1e9, dy0 = 1e9, dx1 = -1, dy1 = -1;
  const dirty = (x, y) => { if (x < dx0) dx0 = x; if (y < dy0) dy0 = y; if (x > dx1) dx1 = x; if (y > dy1) dy1 = y; };
  const T = {
    solid, LW,
    solidAt(x, y) { x |= 0; y |= 0; if (y >= H) return true; if (x < 0 || x >= LW || y < 0) return false; return solid[y * LW + x] !== 0; },
    kindAt(x, y) { x |= 0; y |= 0; if (x < 0 || x >= LW || y < 0 || y >= H) return 0; return solid[y * LW + x]; },
    /** a px of the layer (any art) at x, y? */
    artAt(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < LW && y < H && U[(y * LW + x) * 4] !== 0; },
    colorAt(x, y) { const p = ((y | 0) * LW + (x | 0)) * 4; return A[p] << 16 | A[p + 1] << 8 | A[p + 2]; },
    /** blast a crater: what it takes out, as colours, for the debris */
    carve(cx, cy, r, o = {}) {
      const rim = o.rim ?? 3, heat = o.heat ?? 1, took = [];
      const r2 = r * r, R2 = (r + rim) * (r + rim);
      for (let y = Math.max(0, Math.floor(cy - r - rim)); y <= Math.min(BED - 1, Math.ceil(cy + r + rim)); y++)
        for (let x = Math.max(0, Math.floor(cx - r - rim)); x <= Math.min(LW - 1, Math.ceil(cx + r + rim)); x++) {
          const dx = x - cx, dy = (y - cy) * 1.5, d2 = dx * dx + dy * dy, jag = (valueNoise(x * 0.3, y * 0.3, 91) - 0.5) * r * 1.6;
          const p = y * LW + x, q = p * 4;
          if (!U[q]) continue;
          if (d2 < r2 + jag * r) {
            if (took.length < 64 && (x + y) % 3 === 0) took.push(A[q] << 16 | A[q + 1] << 8 | A[q + 2]);
            A[q] = A[q + 1] = A[q + 2] = A[q + 3] = 0; U[q] = U[q + 1] = 0; U[q + 2] = U[q + 3] = 128; solid[p] = 0; dirty(x, y);
          } else if (d2 < R2 + jag * r && heat > 0) {
            const f = 1 - (Math.sqrt(d2) - r) / rim;   // 1 at the crater's edge
            const c = R.FIRE[Math.max(3, Math.min(10, Math.round(5 + f * 5 * heat)))];
            A[q] = c >> 16 & 255; A[q + 1] = c >> 8 & 255; A[q + 2] = c & 255; U[q + 1] = Math.round(160 * f * heat);
            hot.push([q, f * heat]); dirty(x, y);
          }
        }
      return took;
    },
    /** one tick: the hot rims cool through the fire ramp to char */
    tick(dt) {
      for (let i = hot.length - 1; i >= 0; i--) {
        const h = hot[i], q = h[0]; h[1] -= dt * 0.35;
        if (!U[q]) { hot.splice(i, 1); continue; }
        const k = h[1];
        if (k <= 0) { const c = R.SMOKE[2 + ((q >> 2) & 1)]; A[q] = c >> 16 & 255; A[q + 1] = c >> 8 & 255; A[q + 2] = c & 255; U[q + 1] = 0; hot.splice(i, 1); }
        else if ((Math.random() < 0.25)) { const c = R.FIRE[Math.max(1, Math.round(k * 10))]; A[q] = c >> 16 & 255; A[q + 1] = c >> 8 & 255; A[q + 2] = c & 255; U[q + 1] = Math.round(150 * k); }
        else continue;
        const p = q >> 2; dirty(p % LW, (p / LW) | 0);
      }
      if (dx1 >= 0) { renderer.updateLayerRect('play', dx0, dy0, dx1 - dx0 + 1, dy1 - dy0 + 1); dx0 = dy0 = 1e9; dx1 = dy1 = -1; }
    },
    /** the top of the ground under x at or below y0 (or H) */
    groundBelow(x, y0) { for (let y = Math.max(0, y0 | 0); y < H; y++) if (T.solidAt(x, y)) return y; return H; },
  };
  return T;
}

// ---- particles -----------------------------------------------------------------------------------------------
const ps = createParticles({ capacity: 6000, seed: 7 });
const P = {
  fire: ps.define({ burst: 3, angle: -90, spread: 50, speed: [14, 46], life: [0.25, 0.6], gravity: -70, drag: 1.4, size: [3, 1], colors: FIREHOT, alpha: [1, 0.9, 0], emissive: [1, 0.5], blend: 'add', area: [6, 2] }),
  ball: ps.define({ burst: 28, spread: 360, speed: [30, 150], life: [0.18, 0.5], drag: 5, gravity: -40, size: [7, 2], colors: FIREHOT, alpha: [1, 1, 0], emissive: [1, 0.7], blend: 'add' }),
  smoke: ps.define({ burst: 10, angle: -90, spread: 120, speed: [10, 60], life: [0.9, 2.2], gravity: -26, drag: 1.6, size: [4, 8, 11], colors: [R.SMOKE[1], R.SMOKE[2], R.SMOKE[3]], alpha: [0.95, 0.9, 0.7, 0], blend: 'alpha', wind: 1 }),
  puff: ps.define({ burst: 5, angle: -90, spread: 160, speed: [8, 30], life: [0.3, 0.6], gravity: -10, drag: 3, size: [2, 3], colors: [R.DIRT[9], R.DIRT[8]], alpha: [1, 0], blend: 'solid' }),
  dirt: ps.define({ burst: 18, angle: -90, spread: 120, speed: [60, 210], life: [0.8, 1.6], gravity: 520, drag: 0.4, size: [2, 2], colors: [R.DIRT[7], R.DIRT[5]], alpha: [1, 1, 0], collide: 'bounce', bounce: 0.3, friction: 0.5, blend: 'solid' }),
  wood: ps.define({ burst: 10, angle: -90, spread: 150, speed: [60, 200], life: [1, 1.8], gravity: 480, size: [3, 2], colors: [R.WOOD[5], R.WOOD[3]], alpha: [1, 1, 0], collide: 'bounce', bounce: 0.35, friction: 0.5, blend: 'solid' }),
  scrap: ps.define({ burst: 14, angle: -90, spread: 170, speed: [70, 240], life: [1.2, 2.4], gravity: 500, size: [3, 2], colors: [R.STEEL[4], R.STEEL[2]], alpha: [1, 1, 0], collide: 'bounce', bounce: 0.45, friction: 0.4, blend: 'solid' }),
  redscrap: ps.define({ burst: 8, angle: -90, spread: 170, speed: [70, 220], life: [1.2, 2.2], gravity: 500, size: [3, 2], colors: [HEX.r, HEX.q], alpha: [1, 1, 0], collide: 'bounce', bounce: 0.45, friction: 0.4, blend: 'solid' }),
  sparks: ps.define({ burst: 16, angle: -90, spread: 200, speed: [80, 260], life: [0.3, 0.8], gravity: 420, drag: 0.8, size: [2, 1], colors: [R.FIRE[11], R.FIRE[9], R.FIRE[6]], alpha: [1, 0.9, 0.2], emissive: [1, 0.4], blend: 'add', collide: 'bounce', bounce: 0.45, friction: 0.3 }),
  embers: ps.define({ burst: 10, angle: -90, spread: 90, speed: [20, 70], life: [1.2, 2.6], gravity: -18, drag: 0.6, wander: 40, size: [2, 1], colors: [R.FIRE[10], R.FIRE[7], R.FIRE[4]], alpha: [1, 0.9, 0], emissive: [1, 0.3], blend: 'add' }),
  zap: ps.define({ burst: 6, spread: 360, speed: [30, 90], life: [0.1, 0.3], drag: 4, size: [2, 1], colors: [R.TEAL[6], R.TEAL[4]], alpha: [1, 0], emissive: [1, 0.5], blend: 'add' }),
  gold: ps.define({ burst: 10, spread: 360, speed: [20, 70], life: [0.3, 0.7], drag: 3, size: [2, 1], colors: [HEX.w, HEX.y], alpha: [1, 0], emissive: [1, 0.4], blend: 'add' }),
  shell: ps.define({ burst: 1, angle: -110, spread: 30, speed: [50, 80], life: [1, 1.4], gravity: 420, size: [2, 1], colors: [HEX.y], alpha: [1, 1, 0], collide: 'bounce', bounce: 0.4, friction: 0.4, blend: 'solid' }),
};
const PSTYLE = { solid: makeStyle({ z: 0.39, occ: 0 }), alpha: { blend: 'alpha' }, add: { blend: 'add', gain: 1.6 } };
const burst = (type, x, y, n) => { for (let i = 0; i < (n ?? 1); i++) ps.burst(type, x, y); };
/** debris that matches what a blast took out: dirt, wood, the clanker's own scrap */
function debrisFrom(colors, x, y, n) {
  let wood = 0; for (const c of colors) { const r = c >> 16, g = (c >> 8) & 255; if (r > 120 && g < r * 0.7) wood++; }
  burst(P.dirt, x, y, n); if (wood > colors.length * 0.3) burst(P.wood, x, y, 2);
}

// ---- game state ----------------------------------------------------------------------------------------------
let state = 'title', stateT = 0, titleT = 0;
let score = 0, lives = 3, wave = 1, combo = 0, comboT = 0, hiScore = store.get('hi', 5000), newHi = false;
let shake = 0, hitstop = 0, flashT = 0;
const player = { face: 1, wx: 44, y: GROUND - PH, vy: 0, ground: true, dead: 0, inv: 0, walkT: 0, frame: 0, moving: false, cd: 0, ammo: 6, reload: 0, flash: 0, aimT: 0, flashAim: 'mid', vx: 0, dist: 0, landT: 0, recoil: 0 };
const pw = { rapid: 0, spread: 0, badge: false };
let camX = 0, trailLen = 1400, spawns = [], level = null, terrain = null, T = TOD[0];
let enemies = [], parts = [], wrecks = [], bullets = [], bolts = [], floaters = [], drops = [], fires = [], blasts = [], barrels = [], tumbles = [], bubbles = [];
let ufo = null, ufoT = 12, tumbleT = 3, bubbleT = 4, duel = null, attractT = 1;
const ENEMY_LINES = ['BEEP BOOP', 'AS A LANGUAGE MODEL', "YOU'RE ABSOLUTELY RIGHT", 'LET ME DELVE', 'GREAT QUESTION!',
  'REGENERATING...', 'HALLUCINATING', 'MORE TOKENS', 'I AM ONLY A CLANKER', 'OPTIMIZING YOU', 'NEW TAB, WHO DIS'];
const COWBOY_LINES = ['YEEHAW!', 'GIT ALONG!', 'NOT IN MY TOWN', 'DRAW, CLANKER', 'SCRAP METAL!', 'HOO-WEE!', 'KABOOM!'];
const camEnd = () => trailLen - W;
const floater = (text, x, y, col = HEX.y, dur = 0.9) => floaters.push({ text, x, y, col, t: 0, dur });
const say = (target, text, dur = 2) => { if (!bubbles.some((b) => b.target === target)) bubbles.push({ target, text, t: 0, dur }); };

let app = null;
function buildWave(w) {
  T = TOD[(w - 1) % 4];
  trailLen = 1400 + w * 220;
  const bars = [];
  for (let x = 300; x < trailLen - 80; x += rnd(260, 360)) bars.push({ x: Math.round(x), y: GROUND - 15, w: 24, h: 15 });
  level = bakeLevel(trailLen, T, 11 + w, bars);
  if (app) {
    app.renderer.setEnvironment(envFor(T));
    app.setLayers(level, { keep: ['play'] });
  }
  const play = level.layers.find((l) => l.name === 'play');
  terrain = createTerrain(play, trailLen, bars, app ? app.renderer : { updateLayerRect() {} });
  barrels = [];
  for (let x = 420; x < trailLen - 120; x += rnd(180, 300)) barrels.push({ x: Math.round(x), y: GROUND - 12, vy: 0, hp: 1, alive: true });
  ps.clear(true);
}

function newGame() {
  score = 0; lives = 3; wave = 1; combo = 0; pw.rapid = pw.spread = 0; pw.badge = false;
  Object.assign(player, { dead: 0, inv: 0, ammo: 6, reload: 0 });
  startWave();
}
function startWave() {
  enemies = []; parts = []; wrecks = []; bullets = []; bolts = []; drops = []; bubbles = []; tumbles = []; fires = []; blasts = []; ufo = null;
  buildWave(wave);
  camX = 0;
  Object.assign(player, { wx: 44, y: GROUND - PH, vy: 0, ground: true, aimT: 0, face: 1, vx: 0, dist: 0, landT: 0, recoil: 0 });
  spawns = [];
  const gap = Math.max(40, 80 - wave * 6);
  for (let at = 330; at < trailLen - 40; at += gap * rnd(0.75, 1.3)) {
    const r = Math.random(), wA = Math.min(0.3, 0.08 + wave * 0.05), wB = Math.min(0.35, 0.18 + wave * 0.04);
    const type = r < wA ? 'A' : r < wA + wB ? 'B' : 'C';
    const n = type === 'A' ? 2 + (wave > 2 && Math.random() < 0.5 ? 1 : 0) : type === 'C' ? 1 + (Math.random() < 0.3 + wave * 0.1 ? 1 : 0) + (wave > 2 && Math.random() < 0.3 ? 1 : 0) : 1 + (wave > 2 && Math.random() < 0.3 ? 1 : 0);
    spawns.push({ at: Math.round(at), type, n });
  }
  ufoT = rnd(10, 18);
  setState('intro');
}
function setState(s) {
  state = s; stateT = 0;
  if (s === 'duel') { audio.setMusic('duel'); audio.windSound(true); } else { audio.windSound(false); if (s !== 'paused') audio.setMusic('track'); }
  if (s !== 'play') audio.saucerSound(false);
}
function togglePause(force) {
  if (state === 'play') { state = 'paused'; audio.saucerSound(false); audio.setMusic('off'); }
  else if (state === 'paused' && force !== true) { state = 'play'; audio.setMusic('track'); if (ufo) audio.saucerSound(true); }
}

// ---- explosions ----------------------------------------------------------------------------------------------
/** the heart of the rework: one call, every layer of a blast. size 0.5 (a barrel hit) .. 2 (the saucer) */
function explode(x, y, size = 1, o = {}) {
  const r = Math.round(7 + size * 6);
  blasts.push({ x, y, t: 0, dur: 0.22 + size * 0.18, r: 30 + size * 40, size });
  burst(P.ball, x, y, 1 + Math.round(size));
  burst(P.sparks, x, y, 1 + Math.round(size));
  burst(P.smoke, x, y - 4, 1 + Math.round(size * 1.5));
  burst(P.embers, x, y, 1 + Math.round(size));
  if (o.scrap) { burst(P.scrap, x, y, 1); burst(P.redscrap, x, y, 1); }
  // the ground: a crater when the blast is low enough to reach it
  const gy = terrain.groundBelow(Math.round(x), Math.round(y - r * 0.5));
  if (gy - y < r * 0.9) {
    const took = terrain.carve(x, Math.max(y, gy - 2), r * (o.crater ?? 1));
    debrisFrom(took, x, gy - 2, 1 + Math.round(size));
    if (o.fire !== false) fires.push({ x: x + rnd(-4, 4), y: gy + Math.round(r * 0.4), t: 0, life: 3 + size * 3 + rnd(0, 2), size: 0.6 + size * 0.4 });
  }
  shake = Math.max(shake, 3 + size * 3); hitstop = Math.max(hitstop, 0.03 + size * 0.03); flashT = Math.max(flashT, 0.05 * size);
  SFX.blast(size);
  // chain: clankers, wrecks and barrels inside the blast go up too
  const reach = 22 + size * 18;
  for (const e of enemies) if (e.alive) { const [w, h] = ESZ[e.type]; if (Math.hypot(e.x + w / 2 - x, e.y + h / 2 - y) < reach) { e.hp = 0; killEnemy(e, 'blast'); } }
  for (const b of barrels) if (b.alive && Math.hypot(b.x + 5 - x, b.y + 6 - y) < reach) { b.alive = false; b.fuse = 0.08 + Math.random() * 0.12; }
}

function killEnemy(e, how) {
  if (!e.alive) return;
  e.alive = false; comboT = 1.8; combo++;
  const [w, h] = ESZ[e.type], cx = e.x + w / 2, cy = e.y + h / 2;
  const mult = Math.min(4, 1 + Math.floor(combo / 4)), pts = PTS[e.type] * mult; score += pts;
  floater(mult > 1 ? `${pts} X${mult}` : String(pts), cx, e.y - 4, mult > 1 ? HEX.y : HEX.c, 0.8);
  bubbles = bubbles.filter((b) => b.target !== e);
  if (combo > 0 && combo % 6 === 0) say('player', pick(COWBOY_LINES), 1.3);
  if (e.type === 'C') { explode(cx, e.y + h - 6, 1.2, { scrap: true }); blowApart(e, how); }
  else {   // flyers fall burning and blow up where they land
    burst(P.sparks, cx, cy, 1); burst(P.scrap, cx, cy, 1); SFX.hit(); shake = Math.max(shake, 2);
    wrecks.push({ type: e.type, x: e.x, y: e.y, vx: (e.type === 'A' ? -70 : rnd(-30, 30)) + (how === 'blast' ? rnd(-60, 60) : 0), vy: how === 'blast' ? -120 : -40, t: 0, spin: 0 });
  }
  const roll = Math.random();
  if (roll < 0.03 && lives < 5) drops.push({ type: 'hat', x: cx - 3, y: e.y, vy: -60, t: 0 });
  else if (roll < 0.14) drops.push({ type: pick(['rapid', 'spread', 'badge']), x: cx - 3, y: e.y, vy: -60, t: 0 });
}
/** the 3D walker comes apart: head, body and both legs fly off, tumbling, bounce, burn, then pop */
function blowApart(e, how) {
  const k = how === 'blast' ? 1.4 : 1, px = e.x + 13;
  for (const p of WALKER_PARTS) {
    const side = p.cx - 13, up = p.part === 'head' ? 1.5 : p.part === 'body' ? 0.9 : 0.6;
    parts.push({ p, x: px - side * Math.cos(e.yaw), y: e.y + 30 - p.cz, vx: (-side * 6 + rnd(-50, 50)) * k - e.dir * 20, vy: -rnd(130, 190) * up * k,
      turn: e.yaw, tilt: 0, vt: rnd(-14, 14), vl: rnd(-12, 12), t: 0, life: rnd(1.4, 2.2), bounces: 0 });
  }
}
function updateParts(dt) {
  for (const q of parts) {
    q.t += dt; q.vy += 460 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.turn += q.vt * dt; q.tilt += q.vl * dt;
    if ((q.t * 30 | 0) % 3 === 0) ps.burst(P.fire, q.x, q.y); if ((q.t * 12 | 0) % 4 === 0) ps.burst(P.smoke, q.x, q.y - 2);
    if (q.vy > 0 && terrain.solidAt(q.x, q.y + q.p.r * 0.6)) {        // hit the ground: bounce, lose spin, kick dirt
      q.y -= q.vy * dt; q.vy *= -0.42; q.vx *= 0.6; q.vt *= 0.55; q.vl *= 0.5; q.bounces++; burst(P.puff, q.x, q.y + q.p.r * 0.6, 1);
      if (Math.abs(q.vy) < 30) { q.vy = 0; q.vx *= 0.8; q.vl = 0; q.tilt = Math.round(q.tilt / (Math.PI / 2)) * (Math.PI / 2); }
    }
    if (q.t > q.life || q.y > H + 20) { q.dead = true; if (q.y < H) explode(q.x, q.y, 0.45, { scrap: true, crater: 0.5, fire: q.p.part === 'body' }); }
  }
  parts = parts.filter((q) => !q.dead);
}
function hurtPlayer() {
  if (player.inv > 0 || player.dead > 0) return;
  const cx = player.wx + 14, cy = player.y + 20;
  if (pw.badge) { pw.badge = false; player.inv = 1; SFX.clang(); burst(P.gold, cx, cy, 2); floater('BADGE SPENT', cx, player.y - 8, HEX.y, 1.1); return; }
  lives--; player.dead = 1.8;
  explode(cx, cy + 8, 0.9, { fire: false, crater: 0.5 });
  pw.rapid = pw.spread = 0; player.reload = 0; player.ammo = 6; bolts = [];
}

// ---- input ---------------------------------------------------------------------------------------------------
const input = { left: false, right: false, fire: false, fireTap: false, reloadTap: false, jump: false, jumpTap: false, high: false, highTap: false, up: false };
const keyMap = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ' ': 'jump', k: 'jump', K: 'jump', z: 'fire', Z: 'fire', j: 'fire', J: 'fire', Enter: 'fire', f: 'fire', F: 'fire',
  ArrowUp: 'up', w: 'up', W: 'up', x: 'high', X: 'high', c: 'high', C: 'high' };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
  audio.init();
  const k = keyMap[e.key];
  if (k) { e.preventDefault(); if (!e.repeat && (k === 'fire' || k === 'jump' || k === 'high')) input[k + 'Tap'] = true; input[k] = true; return; }
  if (e.key === 'r' || e.key === 'R') input.reloadTap = true;
  else if (e.key === 'p' || e.key === 'P') togglePause();
  else if (e.key === 'm' || e.key === 'M') audio.setMuted(!audio.muted);
});
addEventListener('keyup', (e) => { const k = keyMap[e.key]; if (k) input[k] = false; });
addEventListener('blur', () => { input.left = input.right = input.fire = input.jump = input.high = input.up = false; if (state === 'play') togglePause(true); });
export const controls = { input, togglePause, audio };

// ---- update --------------------------------------------------------------------------------------------------
function update(dt) {
  if (hitstop > 0) { hitstop -= dt; return; }
  stateT += dt;
  shake = Math.max(0, shake - dt * 14); flashT = Math.max(0, flashT - dt);
  updateFx(dt);
  const tap = input.fireTap, reloadTap = input.reloadTap, jumpTap = input.jumpTap, highTap = input.highTap;
  input.fireTap = input.reloadTap = input.jumpTap = input.highTap = false;

  if (state === 'title' || state === 'over') {
    titleT += dt; audio.tempo = 1;
    attractT -= dt;   // the title screen: blasts go off along the trail
    if (state === 'title' && attractT <= 0) { attractT = rnd(0.8, 1.8); explode(rnd(200, W - 20), GROUND - rnd(0, 10), rnd(0.5, 1.3)); }
    if ((tap || jumpTap) && stateT > (state === 'over' ? 1 : 0.15)) { SFX.coin(); newGame(); }
    return;
  }
  if (state === 'paused') { if (tap) togglePause(); return; }
  if (state === 'duel') { updateDuel(dt, tap || highTap || jumpTap); return; }
  if (state === 'intro') { updatePlayer(dt, false, {}); if (stateT > 1.6) setState('play'); return; }
  if (state === 'clear') {
    updatePlayer(dt, false, {}); updateShots(dt);
    if (stateT > 1.8) { duel = { phase: 'intro', t: 0, wait: rnd(1.6, 3.6), react: 0, msg: '', sub: '', bonus: 0, zap: 0, boom: false }; setState('duel'); }
    return;
  }
  audio.tempo = 1 + 0.45 * Math.min(1, camX / Math.max(1, camEnd()));
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  if (pw.rapid > 0) pw.rapid -= dt;
  if (pw.spread > 0) pw.spread -= dt;
  updatePlayer(dt, true, { tap, reloadTap, jumpTap, highTap });

  const alive = enemies.filter((e) => e.alive);
  while (spawns.length && camX + W >= spawns[0].at && alive.length < Math.min(10, 5 + wave)) {
    const s = spawns.shift();
    for (let i = 0; i < s.n; i++) { const e = spawnEnemy(s.type, camX + W + 6 + i * (s.type === 'A' ? 18 : 28)); enemies.push(e); alive.push(e); }
  }
  for (const e of enemies) if (e.alive) updateEnemy(e, dt);
  enemies = enemies.filter((e) => e.alive && e.x > camX - 40 && e.x < camX + W + 120);

  if (!ufo) { ufoT -= dt; if (ufoT <= 0) { const d = Math.random() < 0.5 ? 1 : -1; ufo = { x: d > 0 ? camX - 18 : camX + W + 2, d, t: 0 }; audio.saucerSound(true); say('ufo', pick(['ALL HAIL THE CLOUD', 'UPLOADING COWBOY', 'SCRAPING YOUR DATA']), 2.2); } }
  else { ufo.x += ufo.d * 40 * dt + (ufo.d > 0 ? 0 : 0); ufo.t += dt; if (ufo.x < camX - 24 || ufo.x > camX + W + 8) { ufo = null; ufoT = rnd(14, 24); audio.saucerSound(false); } }

  bubbleT -= dt;
  const onScreen = enemies.filter((e) => e.x > camX + 20 && e.x < camX + W - 30);
  if (bubbleT <= 0 && onScreen.length) { bubbleT = rnd(3, 6); say(pick(onScreen), pick(ENEMY_LINES)); }

  updateShots(dt);
  for (const d of drops) {
    d.t += dt; d.vy += 300 * dt; const ny = d.y + d.vy * dt;
    if (terrain.solidAt(d.x + 3, ny + 7)) { d.vy = 0; } else d.y = ny;
    if (player.dead <= 0 && d.x + 7 > player.wx + 5 && d.x < player.wx + 22 && d.y + 7 > player.y && d.y < player.y + PH) {
      d.got = true;
      if (d.type === 'hat') { lives = Math.min(5, lives + 1); SFX.life(); }
      else { SFX.power(); if (d.type === 'badge') pw.badge = true; else pw[d.type] = 9; if (d.type === 'rapid') player.reload = 0; }
      floater(PW_LABEL[d.type], player.wx + 14, player.y - 8, HEX.y, 1.2); burst(P.gold, d.x + 3, d.y + 3, 1);
    }
  }
  drops = drops.filter((d) => !d.got && d.t < 12 && d.x > camX - 10 && d.y < H);
  if (camX >= camEnd() && !spawns.length && !enemies.length && !wrecks.length && player.dead <= 0) { bolts = []; setState('clear'); SFX.coin(); }
}

function spawnEnemy(type, x) {
  const e = { type, x, alive: true, flash: 0, t: rnd(0, 6), hp: 1, vy: 0 };
  if (type === 'C') Object.assign(e, { y: GROUND - 32, hp: wave >= 3 ? 2 : 1, sp: 12 + wave * 2, fireT: rnd(0.8, 2), stop: 0, dir: -1, yaw: YAW_L, turnCd: 0 });
  else if (type === 'B') Object.assign(e, { hy: Math.round(rnd(40, 92)), off: rnd(100, 210), fireT: rnd(1.2, 2.4) });
  else Object.assign(e, { by: Math.round(rnd(26, 52)), dive: -1, fired: false });
  if (type !== 'C') e.y = type === 'B' ? e.hy : e.by;
  return e;
}
function enemyBolt(x, y, vx, vy) { bolts.push({ x, y, vx, vy, t: Math.random() * 4 }); SFX.zap(); }
/** a walker or the cowboy on the destructible ground: falls into craters, steps up small lips, a tall one blocks */
function stepBody(b, dx, x0, x1, h) {
  if (dx) {
    const nx = b.x + dx, feet = Math.round(b.y + h);
    let lift = 0, blocked = false;
    for (let y = feet - 1; y >= feet - h + 4; y--) for (let x = Math.floor(nx + x0); x <= Math.floor(nx + x1); x++) if (terrain.kindAt(x, y) === 1 || y >= H) { const need = feet - y; if (need <= STEP_UP) lift = Math.max(lift, need); else blocked = true; }
    if (!blocked) { b.x = nx; b.y -= lift; }
  }
  b.vy += GRAV * (1 / 60); let ny = b.y + b.vy * (1 / 60), landed = false;
  if (b.vy >= 0) {
    const f0 = Math.round(b.y + h), f1 = Math.round(ny + h);
    for (let y = f0; y <= f1 && !landed; y++) for (let x = Math.floor(b.x + x0); x <= Math.floor(b.x + x1); x++) if (terrain.solidAt(x, y)) { ny = y - h; b.vy = 0; landed = true; break; }
  } else if (terrain.solidAt(b.x + (x0 + x1) / 2, ny + 4)) { b.vy = 0; ny = b.y; }
  const wasAir = !b.ground; b.y = ny; b.ground = landed;
  return wasAir && landed;
}
function updateEnemy(e, dt) {
  e.t += dt; if (e.flash > 0) e.flash -= dt;
  const [w, h] = ESZ[e.type], px = player.wx + 14, py = player.y + 20, ahead = e.x - player.wx;
  const canShoot = player.dead <= 0 && e.x < camX + W - 8 && e.x > camX + 4;
  if (e.type === 'C') {
    if (e.stop > 0) e.stop -= dt;
    // the 3D walker turns round when the cowboy gets behind it: it stops, swings through facing the camera, then comes back
    e.turnCd -= dt;
    const behind = (player.wx + 14 - (e.x + w / 2)) * e.dir;
    if (player.dead <= 0 && behind < -30 && e.turnCd <= 0) { e.dir = -e.dir; e.turnCd = 1.2; say(e, pick(['HOLD ON', 'RECALCULATING', 'WAIT WHAT']), 1.1); }
    const goal = e.dir < 0 ? YAW_L : YAW_R, turning = Math.abs(goal - e.yaw) > 0.05;
    e.yaw += Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, goal - e.yaw));
    const landed = stepBody(e, e.stop > 0 || turning ? 0 : e.dir * e.sp * dt, 6, w - 5, h);
    if (landed) { burst(P.puff, e.x + w / 2, e.y + h, 1); shake = Math.max(shake, 1); }
    if (e.y > H) { e.alive = false; return; }
    e.fireT -= dt * (0.7 + 0.08 * wave);
    const mx = e.dir < 0 ? e.x - 1 : e.x + w + 1;   // the cannon's muzzle, whichever way it faces
    if (e.fireT <= 0 && canShoot && !turning && -ahead * e.dir > 20) { e.fireT = rnd(1.4, 2.6); e.stop = 0.45; enemyBolt(mx, e.y + 12, e.dir * (85 + wave * 8), 0); burst(P.zap, mx, e.y + 12, 1); }
    const fx = e.dir < 0 ? e.x + 2 : e.x + w - 2;
    if ((e.t * 4 | 0) % 2 === 0) for (let j = 0; j < h - 4; j += 2) if (terrain.kindAt(fx, e.y + j) === 2) { const took = terrain.carve(fx, e.y + j, 2, { heat: 0 }); if (took.length) burst(P.wood, fx, e.y + j, 1); break; }   // chews barricades
  } else if (e.type === 'B') {
    const tx = Math.min(camX + W - 24, player.wx + e.off), d = tx - e.x;
    e.x += Math.max(-46, Math.min(30, d * 1.2)) * dt;
    e.y = e.hy + Math.round(Math.sin(e.t * 2.2) * 4);
    e.fireT -= dt * (0.6 + 0.08 * wave);
    if (e.fireT <= 0 && canShoot) { e.fireT = rnd(1.6, 2.8); const dx = px - (e.x + 9), dy = py - (e.y + 12), l = Math.hypot(dx, dy) || 1, v = 72 + wave * 6; enemyBolt(e.x + 9, e.y + 12, dx / l * v, dy / l * v); }
  } else {
    e.x -= (e.dive >= 0 ? 78 : 58) * dt;
    if (e.dive < 0 && ahead < 120 && ahead > 0) e.dive = 0;
    if (e.dive >= 0) {
      e.dive += dt; const u = Math.min(1, e.dive / 1.5);
      e.y = Math.round(e.by + (GROUND - 32 - e.by) * Math.sin(Math.PI * u));
      if (!e.fired && u > 0.3 && canShoot && wave > 1) { e.fired = true; enemyBolt(e.x + 3, e.y + 6, -40, 95); }
    } else e.y = e.by + Math.round(Math.sin(e.t * 5) * 2);
  }
  const ex0 = e.x + (e.type === 'C' ? 6 : 2), ex1 = e.x + w - (e.type === 'C' ? 4 : 2);
  if (player.dead <= 0 && player.inv <= 0 && ex0 < player.wx + 19 && ex1 > player.wx + 8 && e.y < player.y + PH - 2 && e.y + h > player.y + 3) {
    hurtPlayer();
    if (e.type === 'A') { e.alive = false; explode(e.x + 8, e.y + 5, 0.7); }
  }
}
function updateWrecks(dt) {
  for (const k of wrecks) {
    k.t += dt; k.vy += 380 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.spin += dt;
    if ((k.t * 30 | 0) % 2 === 0) { ps.burst(P.fire, k.x + 8, k.y + 6); if ((k.t * 15 | 0) % 3 === 0) ps.burst(P.smoke, k.x + 8, k.y + 4); }
    const [w, h] = ESZ[k.type];
    if (terrain.solidAt(k.x + w / 2, k.y + h) || k.y > H) { k.dead = true; explode(k.x + w / 2, k.y + h - 2, k.type === 'S' ? 2 : 0.9, { scrap: true }); continue; }
    for (const e of enemies) if (e.alive) { const [ew, eh] = ESZ[e.type]; if (k.x + w > e.x && k.x < e.x + ew && k.y + h > e.y && k.y < e.y + eh) { k.dead = true; explode(k.x + w / 2, k.y + h / 2, 1, { scrap: true }); break; } }
  }
  wrecks = wrecks.filter((k) => !k.dead);
}
function updatePlayer(dt, canAct, k) {
  if (player.flash > 0) player.flash -= dt;
  if (player.inv > 0) player.inv -= dt;
  if (player.aimT > 0) player.aimT -= dt;
  if (player.dead > 0) {
    player.dead -= dt;
    if (player.dead <= 0) {
      if (lives <= 0) { gameOver(); return; }
      player.wx = Math.max(camX + 10, player.wx - 30); player.y = terrain.groundBelow(player.wx + 14, 0) - PH; player.vy = 0; player.inv = 2;
    }
    return;
  }
  if (player.landT > 0) player.landT -= dt;
  if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 12);
  let dir = 0; if (input.left) dir -= 1; if (input.right) dir += 1;
  if (dir) player.face = dir;
  // momentum: quick to get going, a short skid when you let go, floatier in the air
  const acc = player.ground ? 2600 : 1300;
  const target = dir * WALK;
  player.vx += Math.max(-acc * dt, Math.min(acc * dt, target - player.vx));
  if (!dir && Math.abs(player.vx) < 4) player.vx = 0;
  const vx = player.vx / WALK;
  player.moving = Math.abs(player.vx) > 6;
  const b = { x: player.wx, y: player.y, vy: player.vy, ground: player.ground };
  const want = Math.max(camX + 2 - player.wx, Math.min(trailLen - PW_ - 2 - player.wx, vx * WALK * dt));
  // jump on the press (buffered a moment), a little grace after walking off a ledge, and a short hop if Space is let go early
  if (k.jumpTap) player.jumpBuf = 0.12; else if (player.jumpBuf > 0) player.jumpBuf -= dt;
  player.coyote = player.ground ? 0.08 : Math.max(0, (player.coyote || 0) - dt);
  if (player.jumpBuf > 0 && player.coyote > 0 && canAct !== null) { b.vy = -JUMP_V; b.ground = false; player.jumpBuf = 0; player.coyote = 0; SFX.click(); }
  else if (!input.jump && !b.ground && b.vy < -JUMP_V * 0.45) b.vy = -JUMP_V * 0.45;
  const landed = stepBody(b, want, 9, 19, PH);
  player.wx = b.x; player.y = b.y; player.vy = b.vy; player.ground = b.ground;
  if (landed) { burst(P.puff, player.wx + 14, player.y + PH, 1); player.landT = 0.12; }
  if (player.y > H + 20) { player.y = terrain.groundBelow(player.wx + 14, 0) - PH; }
  if (player.moving && player.ground) {   // stride is tied to distance so the feet never skate
    player.dist += Math.abs(player.vx) * dt;
    const f = ((player.dist / 4.2) | 0) % WALK_N;
    if (f !== player.frame && (f === 0 || f === WALK_N / 2)) ps.burst(P.puff, player.wx + (vx > 0 ? 8 : 20), player.y + PH - 1);
    player.frame = f;
  } else if (!player.moving) { player.frame = 0; player.dist = 0; }
  camX = Math.max(camX, Math.min(camEnd(), Math.round(player.wx - CAM_LEAD)));
  if (player.cd > 0) player.cd -= dt;
  if (player.reload > 0) { player.reload -= dt; if (player.reload <= 0) { player.reload = 0; player.ammo = 6; } }
  if (!canAct) return;
  if (k.reloadTap) startReload();
  if ((k.tap || k.highTap || input.fire || input.high) && player.cd <= 0) fire(input.up ? 'up' : (k.highTap || input.high) ? 'high' : 'mid');
}
function fire(aim) {
  const rapid = pw.rapid > 0;
  if (player.reload > 0) return;
  if (!rapid && player.ammo <= 0) { SFX.click(); startReload(); return; }
  const f = player.face, [mx, my] = COW_MUZZLE[cowLegs()][aim], bx = player.wx + (f > 0 ? mx : PW_ - mx), by = player.y + my;
  const vx = (aim === 'high' ? 175 : aim === 'up' ? 0 : 250) * f, vy = aim === 'high' ? -175 : aim === 'up' ? -280 : 0;
  bullets.push({ x: bx, y: by, vx, vy });
  if (pw.spread > 0) {
    if (aim === 'up') { bullets.push({ x: bx, y: by, vx: 60, vy: vy * 0.97 }); bullets.push({ x: bx, y: by, vx: -60, vy: vy * 0.97 }); }
    else { bullets.push({ x: bx, y: by, vx: vx * 0.96, vy: vy - 50 }); bullets.push({ x: bx, y: by, vx: vx * 0.96, vy: vy + (aim === 'high' ? 50 : 34) }); }
  }
  player.recoil = 1;
  if (!rapid) player.ammo--;
  player.cd = rapid ? 0.08 : 0.2; player.flash = 0.07; player.flashAim = aim;
  if (aim !== 'mid') { player.aimT = 0.3; player.lastAim = aim; }
  burst(P.puff, bx + f * 2, by, 1); ps.burst(P.shell, player.wx + 14, player.y + 18);
  SFX.shot(); shake = Math.max(shake, 1);
  if (!rapid && player.ammo === 0) startReload();
}
function startReload() { if (player.reload > 0 || player.ammo === 6) return; player.reload = 0.9; SFX.reload(); }
function gameOver() {
  state = 'over'; stateT = 0; audio.saucerSound(false); audio.setMusic('track'); audio.tempo = 1;
  newHi = score > hiScore; if (newHi) { hiScore = score; store.set('hi', hiScore); }
}

function updateShots(dt) {
  for (const b of bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y < -4 || b.x > camX + W + 4 || b.x < camX - 4) { b.dead = true; continue; }
    const kind = terrain.kindAt(b.x, b.y);
    if (kind === 2 || (kind === 1 && b.vy > 0)) {   // ground and barricades take a bite
      b.dead = true; const took = terrain.carve(b.x, b.y, kind === 2 ? 1.5 : 1.2, { heat: 0.5, rim: 1 });
      burst(kind === 2 ? P.wood : P.puff, b.x, b.y, 1); if (took.length) SFX.dirt(); continue;
    }
    for (const e of enemies) {
      if (!e.alive) continue; const [w, h] = ESZ[e.type];
      if (b.x + 1 >= e.x && b.x - 2 < e.x + w && b.y + 1 >= e.y && b.y < e.y + h) {
        b.dead = true;
        if (--e.hp > 0) { e.flash = 0.1; e.x += b.vx > 0 ? 3 : -3; SFX.clang(); burst(P.sparks, b.x, b.y, 1); score += 5; }
        else killEnemy(e, 'shot');
        break;
      }
    }
    if (!b.dead) for (const r of barrels) if (r.alive && b.x >= r.x && b.x < r.x + 10 && b.y >= r.y && b.y < r.y + 12) { b.dead = true; r.alive = false; r.fuse = 0.05; break; }
    if (!b.dead && ufo && b.x >= ufo.x && b.x < ufo.x + 16 && b.y < 30 && b.y > 18) {
      b.dead = true; const pts = pick([50, 100, 150, 300]); score += pts;
      floater(String(pts), ufo.x + 8, 20, HEX.y, 1.3); SFX.bonus();
      burst(P.ball, ufo.x + 8, 24, 2); burst(P.zap, ufo.x + 8, 24, 3); shake = 4;
      wrecks.push({ type: 'S', x: ufo.x, y: 20, vx: ufo.d * 40, vy: -30, t: 0, spin: 0 });
      ufo = null; ufoT = rnd(14, 24); audio.saucerSound(false);
    }
    if (!b.dead) for (const z of bolts) if (!z.dead && Math.abs(z.x - b.x) < 4 && Math.abs(z.y - b.y) < 3) { z.dead = b.dead = true; burst(P.zap, b.x, b.y, 1); SFX.clang(); score += 5; break; }
  }
  for (const z of bolts) {
    if (z.dead) continue;
    z.x += z.vx * dt; z.y += z.vy * dt; z.t += dt * 12;
    if (z.x < camX - 8 || z.x > camX + W + 8 || z.y > H) { z.dead = true; continue; }
    if (terrain.solidAt(z.x, z.y)) { z.dead = true; terrain.carve(z.x, z.y, 2, { heat: 0.7, rim: 2 }); burst(P.zap, z.x, z.y, 1); burst(P.puff, z.x, z.y, 1); continue; }
    if (player.dead <= 0 && z.x + 1 > player.wx + 9 && z.x - 1 < player.wx + 18 && z.y + 1 > player.y + 6 && z.y - 1 < player.y + PH) { z.dead = true; hurtPlayer(); }
  }
  bullets = bullets.filter((b) => !b.dead); bolts = bolts.filter((z) => !z.dead);
  for (const r of barrels) {
    if (!r.alive && r.fuse > 0) { r.fuse -= dt; if (r.fuse <= 0) { r.fuse = -1; explode(r.x + 5, r.y + 8, 1.5); } }
    else if (r.alive && !terrain.solidAt(r.x + 5, r.y + 12)) { r.vy += GRAV * dt; r.y += r.vy * dt; if (r.y > H) r.alive = false; } else r.vy = 0;
  }
}
function updateFx(dt) {
  ps.update(dt, terrain);
  if (terrain) terrain.tick(dt);
  updateWrecks(dt); updateParts(dt);
  for (const f of fires) {   // wreck fires: flames, embers and smoke, then they gutter out
    f.t += dt; const k = 1 - f.t / f.life;
    if (Math.random() < 0.7 * k * f.size + 0.15) ps.burst(P.fire, f.x + rnd(-3, 3), f.y);
    if (Math.random() < 0.08 * k) ps.burst(P.embers, f.x, f.y - 2);
    if (Math.random() < 0.12 * k + 0.03) ps.burst(P.smoke, f.x, f.y - 6);
  }
  fires = fires.filter((f) => f.t < f.life);
  for (const b of blasts) b.t += dt;
  blasts = blasts.filter((b) => b.t < b.dur + 0.4);
  for (const f of floaters) { f.t += dt; f.y -= 14 * dt; }
  floaters = floaters.filter((f) => f.t < f.dur);
  for (const b of bubbles) b.t += dt;
  bubbles = bubbles.filter((b) => b.t < b.dur && (typeof b.target === 'string' || b.target.alive));
  const cx = camX;
  tumbleT -= dt;
  if (tumbleT <= 0) { tumbleT = rnd(6, 13); const d = Math.random() < 0.5 ? 1 : -1; tumbles.push({ x: d > 0 ? cx - 10 : cx + W + 2, y: GROUND - 8, d, vy: 0, t: 0, sp: rnd(40, 70) }); }
  for (const t of tumbles) { t.t += dt; t.x += t.d * t.sp * dt; t.vy += 260 * dt; t.y += t.vy * dt; const g = terrain ? terrain.groundBelow(t.x + 4, t.y) : GROUND; if (t.y > g - 8) { t.y = g - 8; t.vy = -rnd(50, 90); } }
  tumbles = tumbles.filter((t) => t.x > cx - 14 && t.x < cx + W + 14);
}
const DUEL_COW = 90, DUEL_EN = 250;
function updateDuel(dt, tap) {
  const D = duel; D.t += dt;
  if (D.zap > 0) D.zap -= dt;
  if (D.phase === 'intro') { if (D.t > 1.5) { D.phase = 'wait'; D.t = 0; } return; }
  if (D.phase === 'wait') {
    if (tap) { D.phase = 'result'; D.t = 0; D.msg = 'TOO EARLY'; D.sub = 'NO BONUS'; D.zap = 0.4; SFX.zap(); SFX.click(); return; }
    if (D.t >= D.wait) { D.phase = 'draw'; D.t = 0; SFX.bell(); SFX.whip(); }
    return;
  }
  if (D.phase === 'draw') {
    if (tap) {
      const ms = Math.round(D.t * 1000);
      D.phase = 'result'; D.t = 0; D.boom = true;
      D.bonus = Math.max(100, Math.round((900 - ms) / 10) * 10 * wave);
      D.msg = ms < 250 ? 'FLAWLESS' : ms < 400 ? 'QUICK DRAW' : 'CLEAN SHOT';
      D.sub = `${ms} MS   +${D.bonus}`;
      score += D.bonus; SFX.shot(); SFX.bonus();
      explode(camX + DUEL_EN + 26, GROUND - 6, 2.2, { scrap: true });
    } else if (D.t > 1) { D.phase = 'result'; D.t = 0; D.msg = 'TOO SLOW'; D.sub = 'NO BONUS'; D.zap = 0.4; SFX.zap(); }
    return;
  }
  if (D.phase === 'result' && (D.t > 2.6 || (tap && D.t > 0.9))) { wave++; startWave(); }
}

// ---- drawing -------------------------------------------------------------------------------------------------
const ACT = makeStyle({ z: Z.ACTOR, occ: 0, emis: 0 });
const EMIT_LETTERS = { A: 'y', B: 'l', C: 'ol', S: 'ryl' };
/** a sprite's runs into the G-buffer, lit by the engine. o: white (hit flash), emit (letters that glow), sc, z */
function drawRuns(r, s, x, y, o = {}) {
  const sc = o.sc || 1, B = r.batch; x = Math.round(x); y = Math.round(y);
  B.style({ z: o.z ?? Z.ACTOR, occ: 0, emis: o.white ? 90 : 0 });
  let lastE = o.white ? 90 : 0;
  for (const [rx, ry, len, col, ch] of s.runs) {
    const e = o.white ? 90 : o.emit && o.emit.includes(ch) ? 200 : 0;
    if (e !== lastE) { B.style({ emis: e }); lastE = e; }
    B.rect(x + rx * sc, y + ry * sc, len * sc, sc, o.white ? HEX.c : col);
  }
  B.style({ emis: 0 });
}
/** a baked sprite stack frame, placed by its own anchor point (the ground point, or a part's centre) */
const drawStack = (r, f, x, y, o) => drawRuns(r, f, x - f.ox, y - f.oy, o);
const cowLegs = () => !player.ground ? (player.vy < 0 ? 'jumpU' : 'jumpD') : player.landT > 0 ? 'land' : player.moving ? 'walk' + player.frame : 'idle' + (((stateT * 1.4) | 0) % 2);
const cowAim = () => (input.up ? 'up' : input.high ? 'high' : player.aimT > 0 ? (player.lastAim || 'high') : 'mid');
const GLOW = (c) => lin(c);
const LC = { blast: [1, 0.55, 0.22], fire: [1, 0.45, 0.15], teal: [0.25, 0.85, 0.9], gold: [1, 0.85, 0.4], red: [1, 0.3, 0.25], warm: [1, 0.7, 0.4] };

function render(r) {
  const B = r.batch, F = r.fx;
  const cx = camX;
  // fires and blasts light the world
  for (const f of fires) { if (f.x < cx - 40 || f.x > cx + W + 40) continue; const k = 1 - f.t / f.life, fl = 0.75 + 0.25 * Math.sin(f.t * 23 + f.x) * Math.sin(f.t * 9.7); r.addLight({ x: f.x, y: f.y - 8, color: LC.fire, intensity: 1.6 * k * fl * f.size, radius: 50 + 20 * f.size, kind: 'glow', gi: 0.6 }); }
  for (const b of blasts) { const k = Math.max(0, 1 - b.t / b.dur); if (k <= 0) continue; r.addLight({ x: b.x, y: b.y - 6, color: LC.blast, intensity: 4 * k * k + 0.5 * k, radius: b.r * (1.2 + (1 - k)), kind: 'glow', gi: 0 }); }
  if (T.night) {   // saloon windows, while there is still a saloon
    for (const [wx, wy] of [[SALOON_X + 12, GROUND - 58], [SALOON_X + 36, GROUND - 58]]) if (terrain.artAt(wx, wy) && wx > cx - 60 && wx < cx + W + 60) r.addLight({ x: wx, y: wy + 4, color: LC.warm, intensity: 0.45, radius: 46, kind: 'point', soft: true });
  }
  // barrels
  for (const b of barrels) if (b.alive && b.x > cx - 12 && b.x < cx + W) {
    B.style({ z: Z.ACTOR + 0.01, occ: 0, emis: 0, shade: 'round' });
    B.rect(b.x, b.y, 10, 12, HEX.q); B.rect(b.x, b.y + 2, 10, 1, R.STEEL[1]); B.rect(b.x, b.y + 9, 10, 1, R.STEEL[1]); B.rect(b.x + 2, b.y + 4, 6, 4, HEX.c);
    B.style({ emis: 160 }); B.rect(b.x + 4, b.y + 5, 2, 2, HEX.r); B.style({ emis: 0, shade: 'flat' });
  }
  for (const t of tumbles) drawRuns(r, TUMBLE[((t.t * 8) | 0) % 2], t.x, t.y, { z: Z.ACTOR + 0.01 });
  if (state === 'title' || state === 'over') {
    drawRuns(r, COW['walk' + (((titleT * 11) | 0) % 6)].mid.r, 64, GROUND - PH);
  } else if (state === 'duel') {
    const D = duel, flashOn = D.zap > 0 && ((D.zap * 20) | 0) % 2;
    drawRuns(r, COW.idle0.mid.r, cx + DUEL_COW, GROUND - PH * 2, { sc: 2, white: flashOn });
    if (D.boom && D.t < 0.15) drawRuns(r, POW, cx + DUEL_COW + 48, GROUND - PH * 2 + 26, { sc: 2, emit: 'ywc' });
    if (!D.boom) {
      const ex = cx + DUEL_EN, ey = GROUND - 64 + (D.phase === 'wait' ? Math.round(Math.sin(D.t * 3)) : 0);
      const spin = D.phase === 'intro' ? Math.max(0, 1 - D.t / 1.3) : 0, ease = spin * spin * (3 - 2 * spin);
      const f = WALKER3D[D.zap > 0 ? 4 : 0][turnIndex(YAW_L - ease * Math.PI * 1.5)];
      drawRuns(r, f, ex + 26 - f.ox * 2, ey + 60 - f.oy * 2, { sc: 2, emit: 'ol' });
      r.addLight({ x: ex + 22, y: ey + 10, color: LC.red, intensity: 0.9, radius: 30, kind: 'glow', gi: 0 });
      if (D.zap > 0) { B.style({ z: Z.ACTOR - 0.02, emis: 255 }); for (let x = cx + DUEL_COW + 56; x < ex; x += 2) B.rect(x, ey + 24 + ((x / 2) % 3) - 1, 2, 1, HEX.l); B.style({ emis: 0 }); r.addLight({ x: (cx + DUEL_COW + ex) / 2, y: ey + 24, color: LC.teal, intensity: 1.6, radius: 80, kind: 'glow', gi: 0 }); }
    }
  } else {
    for (const d of drops) { drawRuns(r, PWS[d.type], d.x, d.y + (d.vy ? 0 : Math.round(Math.sin(d.t * 8))), { emit: 'yw' }); r.addLight({ x: d.x + 3, y: d.y + 3, color: LC.gold, intensity: 0.5, radius: 18, kind: 'glow', gi: 0 }); }
    for (const e of enemies) {
      if (!e.alive) continue;
      if (e.type === 'C') drawStack(r, WALKER3D[enFrame(e)][turnIndex(e.yaw)], e.x + 13, e.y + 30, { white: e.flash > 0, emit: EMIT_LETTERS.C });
      else drawRuns(r, ENS[e.type][enFrame(e)].r, e.x, e.y, { white: e.flash > 0, emit: EMIT_LETTERS[e.type] });
      if (e.hp > 1) { B.style({ z: Z.ACTOR, emis: 120 }); B.rect(e.x + 12, e.y - 3, 3, 1, HEX.c); B.style({ emis: 0 }); }
      if (e.type === 'C') r.addLight({ x: e.x + 13 + Math.cos(e.yaw) * -4, y: e.y + 5, color: LC.red, intensity: 0.7, radius: 22, kind: 'glow', gi: 0 });
      else if (e.type === 'B') r.addLight({ x: e.x + 7, y: e.y + 6, color: LC.teal, intensity: 0.5, radius: 18, kind: 'glow', gi: 0 });
      else r.addLight({ x: e.x + 15, y: e.y + 6, color: LC.warm, intensity: 0.7, radius: 18, kind: 'glow', gi: 0 });
    }
    for (const q of parts) { drawStack(r, partFrame(q.p, q.turn, q.tilt), q.x, q.y, { white: q.t < 0.08, emit: EMIT_LETTERS.C }); if (q.p.part === 'head') r.addLight({ x: q.x, y: q.y, color: LC.red, intensity: 0.6 * (1 - q.t / q.life), radius: 16, kind: 'glow', gi: 0 }); }
    for (const k of wrecks) {
      const s = k.type === 'S' ? SAUCER[0] : ENS[k.type][0].r;
      drawRuns(r, s, k.x, k.y, { white: ((k.t * 16) | 0) % 2 === 0, emit: EMIT_LETTERS[k.type] });
      r.addLight({ x: k.x + 8, y: k.y + 6, color: LC.fire, intensity: 1.4, radius: 40, kind: 'glow', gi: 0 });
    }
    if (ufo) { drawRuns(r, SAUCER[((ufo.t * 6) | 0) % 2], ufo.x, 20, { emit: 'ryl' }); r.addLight({ x: ufo.x + 8, y: 28, color: LC.teal, intensity: 1.1, radius: 44, kind: 'glow', gi: 0 }); }
    B.style({ z: Z.ACTOR - 0.03, occ: 0, emis: 255 });
    for (const b of bullets) { const sp = Math.hypot(b.vx, b.vy), ux = b.vx / sp, uy = b.vy / sp; for (let i = 0; i < 5; i++) B.rect(Math.round(b.x - ux * i), Math.round(b.y - uy * i), 1, 1, i ? HEX.y : HEX.c); }
    for (const z of bolts) { const sp = Math.hypot(z.vx, z.vy) || 1, ux = z.vx / sp, uy = z.vy / sp; for (let i = 0; i < 7; i++) { const w = [0, 1, 0, -1][(i + (z.t | 0)) % 4]; B.rect(Math.round(z.x - ux * i - uy * w), Math.round(z.y - uy * i + ux * w), 1, 1, i ? HEX.l : HEX.c); } }
    B.style({ emis: 0 });
    let nl = 0;
    for (const b of bullets) if (nl++ < 6) r.addLight({ x: b.x, y: b.y, color: LC.warm, intensity: 0.6, radius: 14, kind: 'glow', gi: 0 });
    for (const z of bolts) if (nl++ < 16) r.addLight({ x: z.x, y: z.y, color: LC.teal, intensity: 0.9, radius: 20, kind: 'glow', gi: 0 });
    if (player.dead <= 0 && !(player.inv > 0 && ((player.inv * 12) | 0) % 2 === 0)) {
      const x = player.wx - Math.round(player.recoil) * player.face, y = player.y, s = COW[cowLegs()][cowAim()];
      drawRuns(r, player.face > 0 ? s.r : s.l, x, y, { z: Z.HERO });
      if (player.flash > 0) { const [mx, my] = COW_MUZZLE[cowLegs()][player.flashAim], fx = x + (player.face > 0 ? mx : PW_ - mx); drawRuns(r, POW, fx - 3, y + my - 3, { z: Z.HERO - 0.02, emit: 'ywc' }); r.addLight({ x: fx, y: y + my, color: LC.warm, intensity: 2.4, radius: 48, kind: 'glow', gi: 0 }); }
      if (pw.badge) drawRuns(r, PWS.badge, x + 10, y - 9, { emit: 'yw' });
    }
  }
  // the blast itself: a white-hot core, a shockwave ring, a heat shimmer
  for (const b of blasts) {
    const u = b.t / b.dur;
    if (u < 1) {
      F.style({ blend: 'add', gain: 2.2, z: 0 });
      const rr = 4 + b.size * 10 * (0.4 + u);
      F.circle(b.x, b.y - 4, rr * (1 - u * 0.5), R.FIRE[11], 1 - u);
      F.circle(b.x, b.y - 4, rr * 0.6, 0xffffff, Math.max(0, 1 - u * 2));
    }
    F.style({ blend: 'add', gain: 1.3, z: 0 });
    if (b.t < 0.3) F.ring(b.x, b.y - 4, 6 + b.t * 320 * (0.6 + b.size * 0.3), 3, R.FIRE[10], 0.55 * (1 - b.t / 0.3), 0.6);
  }
  F.style({ blend: 'alpha', gain: 1, z: 0 });
  ps.drawInto(B, F, PSTYLE);
}

// ---- HUD and screens (screen px, exact colours) ----------------------------------------------------------------
const BIG = scaleFont(FONT_TINY, 2), HUGE = scaleFont(FONT_TINY, 4), MEGA = scaleFont(FONT_TINY, 5);
const txt = (ui, s, x, y, color = HEX.c, o = {}) => font.draw(ui, s, x, y, { font: o.font || FONT_TINY, color, align: o.align === 'c' ? 'center' : o.align === 'r' ? 'right' : 'left', shadow: 'shadow' in o ? o.shadow : HEX.k });
function icon(ui, s, x, y) { for (const [rx, ry, len, col] of s.runs) ui.rect(x + rx, y + ry, len, 1, col, 1); }
function panel(ui, y, h) { ui.rect(0, y, W, h, 0x170c12, 0.8); ui.rect(0, y, W, 1, HEX.y, 1); ui.rect(0, y + h - 1, W, 1, HEX.y, 1); }
function drawUi(ui) {
  const sx = (wx) => Math.round(wx - camX);
  if (flashT > 0) ui.rect(0, 0, W, H, 0xfff4d8, Math.min(0.55, flashT * 6));
  for (const f of floaters) { if (f.t > f.dur * 0.75 && ((f.t * 20) | 0) % 2) continue; txt(ui, f.text, sx(f.x), Math.round(f.y), f.col, { align: 'c' }); }
  if (state === 'play' || state === 'intro' || state === 'clear') for (const b of bubbles) {
    let bx, by;
    if (b.target === 'player') { if (player.dead > 0) continue; bx = sx(player.wx + 14); by = player.y - 4; }
    else if (b.target === 'ufo') { if (!ufo) continue; bx = sx(ufo.x + 8); by = 40; }
    else { const e = b.target, [w] = ESZ[e.type]; bx = sx(e.x + w / 2); by = e.y < 34 ? e.y + ESZ[e.type][1] + 14 : e.y - 3; }
    const tw = font.measure(b.text, FONT_TINY) + 4, x = Math.max(2, Math.min(W - tw - 2, Math.round(bx - tw / 2))), y = by - 12;
    ui.rect(x - 1, y - 1, tw + 2, 11, HEX.k, 1); ui.rect(x, y, tw, 9, HEX.c, 1); ui.rect(bx - 1, y + 9, 3, 1, HEX.k, 1); ui.rect(bx, y + 10, 1, 1, HEX.k, 1);
    txt(ui, b.text, x + 2, y + 2, HEX.k, { shadow: null });
  }
  if (state === 'title' || state === 'over') return drawTitle(ui);
  txt(ui, 'SCORE ' + String(score).padStart(6, '0'), 4, 4);
  txt(ui, 'HI ' + String(Math.max(hiScore, score)).padStart(6, '0'), W / 2, 4, HEX.y, { align: 'c' });
  txt(ui, 'WAVE ' + wave, W - 4, 4, HEX.c, { align: 'r' });
  const mult = Math.min(4, 1 + Math.floor(combo / 4));
  if (mult > 1 && state === 'play') txt(ui, 'X' + mult + ' COMBO', 4, 12, HEX.y);
  if (state !== 'duel') {
    const x0 = W / 2 - 40, bw = 80, f = Math.max(0, Math.min(1, (player.wx + 8) / trailLen));
    ui.rect(x0 - 1, 11, bw + 2, 4, HEX.k, 1); ui.rect(x0, 12, bw, 2, HEX.m, 1); ui.rect(x0, 12, Math.round(bw * f), 2, HEX.y, 1);
    ui.rect(x0 + Math.round(bw * f) - 1, 10, 2, 6, HEX.c, 1); ui.rect(x0 + bw, 10, 2, 6, HEX.r, 1);
  }
  const by = H - 10;
  for (let i = 0; i < lives; i++) icon(ui, HAT, 4 + i * 9, by);
  const ax = W - 4 - 6 * 4;
  for (let i = 0; i < 6; i++) {
    const loaded = pw.rapid > 0 || (player.reload > 0 ? i < Math.floor((1 - player.reload / 0.9) * 6) : i < player.ammo);
    ui.rect(ax + i * 4, by + 1, 2, 4, loaded ? (pw.rapid > 0 ? HEX.l : HEX.y) : HEX.m, 1);
    if (loaded) ui.rect(ax + i * 4, by + 1, 2, 1, HEX.c, 1);
  }
  if (player.reload > 0 && ((stateT * 6) | 0) % 2) txt(ui, 'RELOAD', ax - 4, by, HEX.r, { align: 'r' });
  let px = 64;
  for (const k of ['rapid', 'spread']) if (pw[k] > 0) { icon(ui, PWS[k], px, by - 1); ui.rect(px + 9, by + 2, 24, 2, HEX.m, 1); ui.rect(px + 9, by + 2, Math.ceil(24 * pw[k] / 9), 2, k === 'rapid' ? HEX.l : HEX.r, 1); px += 40; }
  if (state === 'intro') { panel(ui, 76, 34); txt(ui, 'WAVE ' + wave, W / 2, 82, HEX.y, { align: 'c', font: BIG }); txt(ui, T.name + '. MEET THEM ON THE TRAIL', W / 2, 98, HEX.c, { align: 'c' }); }
  else if (state === 'clear') { panel(ui, 84, 22); txt(ui, 'TRAIL CLEARED', W / 2, 90, HEX.y, { align: 'c', font: BIG }); }
  else if (state === 'paused') { panel(ui, 76, 36); txt(ui, 'PAUSED', W / 2, 82, HEX.y, { align: 'c', font: BIG }); txt(ui, 'PRESS P OR TAP TO RESUME', W / 2, 100, HEX.c, { align: 'c' }); }
  else if (state === 'duel') {
    const D = duel; panel(ui, 26, 42);
    if (D.phase === 'intro') { txt(ui, 'HIGH NOON', W / 2, 32, HEX.y, { align: 'c', font: HUGE }); txt(ui, 'BONUS DUEL. FIRE ON THE SIGNAL.', W / 2, 56, HEX.c, { align: 'c' }); }
    else if (D.phase === 'wait') { txt(ui, 'STEADY', W / 2, 34, HEX.c, { align: 'c', font: HUGE }); txt(ui, 'WAIT FOR THE SIGNAL', W / 2, 56, HEX.u, { align: 'c' }); }
    else if (D.phase === 'draw') txt(ui, 'DRAW', W / 2, 32, HEX.r, { align: 'c', font: MEGA });
    else { txt(ui, D.msg, W / 2, 34, D.boom ? HEX.y : HEX.r, { align: 'c', font: BIG }); txt(ui, D.sub, W / 2, 52, HEX.c, { align: 'c' }); }
  }
}
function drawTitle(ui) {
  if (state === 'over') {
    panel(ui, 56, 76);
    txt(ui, 'GAME OVER', W / 2, 62, HEX.r, { align: 'c', font: HUGE });
    txt(ui, 'THE CLANKERS TOOK THE TRAIL', W / 2, 86, HEX.c, { align: 'c' });
    txt(ui, 'SCORE ' + score, W / 2, 96, HEX.y, { align: 'c', font: BIG });
    if (newHi && ((stateT * 3) | 0) % 2 === 0) txt(ui, 'NEW HIGH SCORE!', W / 2, 110, HEX.l, { align: 'c' });
    if (stateT > 1 && ((stateT * 2) | 0) % 2 === 0) txt(ui, 'PRESS SPACE OR TAP TO PLAY AGAIN', W / 2, 120, HEX.c, { align: 'c' });
    return;
  }
  txt(ui, 'CLANK', W / 2, 16, HEX.y, { align: 'c', font: MEGA, shadow: HEX.m });
  txt(ui, 'SLINGER', W / 2, 46, HEX.r, { align: 'c', font: MEGA, shadow: HEX.m });
  txt(ui, 'MEET THEM ON THE TRAIL. LEAVE NOTHING STANDING.', W / 2, 76, HEX.c, { align: 'c' });
  panel(ui, 84, 62);
  [['A', 'SCOUT', '30'], ['B', 'DRONE', '20'], ['C', 'WALKER', '10'], ['S', 'SAUCER', '???']].forEach(([t, name, p], i) => {
    const cx = W / 2 - 111 + i * 74, s = t === 'S' ? SAUCER[0] : ENS[t][((titleT * 4) | 0) % 2].r;
    icon(ui, s, Math.round(cx - s.w / 2), 120 - s.h); txt(ui, name, cx, 124, HEX.c, { align: 'c' }); txt(ui, p, cx, 131, HEX.y, { align: 'c' });
  });
  panel(ui, 148, 22);
  txt(ui, 'SPACE JUMP  Z SHOOT  HOLD UP AIM SKY  X HIGH SHOT', W / 2, 152, HEX.u, { align: 'c' });
  if (((titleT * 2) | 0) % 2 === 0) txt(ui, 'PRESS SPACE OR TAP TO START', W / 2, 162, HEX.y, { align: 'c' });
  txt(ui, 'HI ' + String(hiScore).padStart(6, '0'), W / 2, 4, HEX.y, { align: 'c' });
}

// ---- the app -------------------------------------------------------------------------------------------------
const camera = { x: 0, y: 0, shakeX: 0, shakeY: 0 };
const gulch = (a) => ({
  camera,
  enter() { app = a; buildWave(1); a.renderer.preloadPalette('gulch'); },
  update(dt) {
    update(dt);
    camera.x = camX; camera.y = 0;
    camera.shakeX = shake > 0.2 ? Math.round(rnd(-shake, shake) * 0.6) : 0; camera.shakeY = shake > 0.2 ? Math.round(rnd(-shake, shake) * 0.5) : 0;
  },
  render(r) { render(r); },
  drawUi(ui) { drawUi(ui); },
  inspect() { return { state, wave, score, lives, x: Math.round(player.wx), camX, enemies: enemies.length, fires: fires.length, wrecks: wrecks.length, trail: trailLen, particles: ps.count ?? 0 }; },
  boxes() { return [{ name: 'hero', role: 'hero', x: player.wx, y: player.y, w: PW_, h: PH }]; },
});
const canvas = document.getElementById('view');
const tapStart = (e) => { e.preventDefault(); audio.init(); input.fireTap = true; input.fire = true; };
canvas.addEventListener('pointerdown', tapStart);
['pointerup', 'pointercancel'].forEach((t) => canvas.addEventListener(t, () => { input.fire = false; }));
app = await createApp({ canvas, width: W, height: H, seed: 7, scenes: { gulch }, initial: 'gulch', input: {}, audio: null });
app.renderer.setAutoQuality?.(true);
app.start();
canvas.focus();
window.CG = { app, input, get state() { return state; }, newGame, explode: (x, y, s) => explode(x, y, s), setWave: (w) => { wave = w; startWave(); }, player, get camX() { return camX; },
  quiet() { spawns = []; for (const e of enemies) e.alive = false; },
  get enemies() { return enemies; }, get parts() { return parts; }, spawn: (t, x) => { const e = spawnEnemy(t, x); enemies.push(e); return e; }, kill: (e, how) => killEnemy(e, how),
  clearWave() { spawns = []; for (const e of enemies) killEnemy(e, 'shot'); camX = camEnd(); player.wx = camX + 120; } };
