/* ---- the scene: the game's layers repainted flat, now per place (town, desert, canyon, railroad, snowy pass) ---- */
const W = 384, H = 216, HOR = 128, GROUND = 176, BED = H - 4;
const hash2 = (a, b, s) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const vn = (x, seed, per) => { const i = Math.floor(x), f = x - i, m = k => ((k % per) + per) % per, a = hash2(m(i), 0, seed), b = hash2(m(i + 1), 0, seed), t = f * f * (3 - 2 * f); return a + (b - a) * t; };
function ramp(stops, n) { const out = []; for (let i = 0; i < n; i++) { const t = i / (n - 1) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(t)), f = t - k, A = stops[k], B = stops[k + 1];
  out.push([16, 8, 0].map(s => Math.round(((A >> s) & 255) * (1 - f) + ((B >> s) & 255) * f))); } return out; }
const R = {
  DIRT: ramp([0x140a0a, 0x3e1e16, 0x6e3a22, 0xa05e34, 0xcc8a52, 0xeab47a, 0xfadcaa], 12),
  SAND: ramp([0x24100a, 0x5c3418, 0x9c642e, 0xd09a52, 0xecc27a, 0xf8dca2, 0xfff2d0], 12),
  RED: ramp([0x1c0a10, 0x52202c, 0x8c3a3c, 0xc66652, 0xec9a74, 0xfac8a2], 12),
  SNOW: ramp([0x141a2c, 0x34405e, 0x5e7094, 0x93a8c8, 0xc6d6ea, 0xeef4fc, 0xffffff], 12),
  ROCK: ramp([0x1c0a10, 0x52202c, 0x8c3a3c, 0xc66652, 0xec9a74, 0xfac8a2], 10),
  WOOD: ramp([0x140a08, 0x44201a, 0x743a24, 0xa05a32, 0xca8848, 0xeab476], 9),
  CACT: ramp([0x0c1c1e, 0x164642, 0x247466, 0x4ca486, 0x96cca2], 7),
  FIRE: ramp([0x1a0606, 0x5a1008, 0xb02810, 0xe8601c, 0xffa236, 0xffde80, 0xfffbe8], 12),
  STEEL: ramp([0x0e1216, 0x343a44, 0x5e6874, 0x929ca6, 0xd4dade], 7),
  TEAL: ramp([0x08222c, 0x127080, 0x2cb4c0, 0x7ce4e4, 0xe0fffa], 7),
  SKYD: ramp([0x0c2a32, 0x166068, 0x22949c, 0x5ac4c4, 0xb6e4d4, 0xf4e8c4], 8),
  SKYW: ramp([0x261434, 0x642848, 0xb4464c, 0xec7852, 0xf8b668, 0xfde0a0], 10),
  NITE: ramp([0x04050d, 0x0e1230, 0x1c2650, 0x323f78, 0x56669a], 7),
};
const TOD = {
  day: { name: 'Afternoon', bands: [R.SKYD[1], R.SKYD[2], R.SKYD[2], R.SKYD[3], R.SKYD[3], R.SKYD[4], R.SKYD[5], R.SKYD[6], R.SKYD[7]], sun: [300, 42, 11], fog: R.SKYD[5], tint: [1, 1, 1], night: false, rim: null },
  sundown: { name: 'Sundown', bands: [R.SKYD[0], R.SKYD[1], R.SKYD[2], R.SKYD[3], R.SKYW[9], R.SKYW[8], R.SKYW[7], R.SKYW[6], R.SKYW[5]], sun: [292, 98, 20], fog: R.SKYW[6], tint: [1, 0.8, 0.66], night: false, rim: { c: RGB.o, side: 1 } },
  dusk: { name: 'Dusk', bands: [R.NITE[1], R.NITE[2], R.NITE[3], R.SKYW[1], R.SKYW[2], R.SKYW[3], R.SKYW[4], R.SKYW[5], R.SKYW[4]], fog: R.SKYW[2], tint: [0.6, 0.48, 0.62], night: true, rim: { c: RGB.r, side: 1 } },
  night: { name: 'Midnight', bands: [R.NITE[0], R.NITE[0], R.NITE[1], R.NITE[1], R.NITE[2], R.NITE[2], R.NITE[3], R.NITE[3], R.NITE[4]], moon: [80, 34, 7], fog: R.NITE[2], tint: [0.36, 0.42, 0.66], night: true, rim: { c: RGB.l, side: -1 } },
};
const PLACES = {
  town: { name: 'Gulch town', ground: R.DIRT },
  desert: { name: 'Open desert', ground: R.SAND },
  canyon: { name: 'Red canyon', ground: R.RED },
  rail: { name: 'Railroad', ground: R.DIRT },
  snow: { name: 'Snowy pass', ground: R.SNOW },
};
const img = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
const put = (I, x, y, c) => { x = ((Math.round(x) % I.w) + I.w) % I.w; y = Math.round(y); if (y < 0 || y >= I.h) return; const i = (y * I.w + x) * 4; I.d[i] = c[0]; I.d[i + 1] = c[1]; I.d[i + 2] = c[2]; I.d[i + 3] = 255; };
const box = (I, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(I, x + i, y + j, c); };
function bake(I, fog, amt, tint) {
  const cv = document.createElement('canvas'); cv.width = I.w; cv.height = I.h; const cx = cv.getContext('2d'), id = cx.createImageData(I.w, I.h), o = id.data;
  for (let i = 0; i < I.d.length; i += 4) { if (!I.d[i + 3]) continue; for (let k = 0; k < 3; k++) { let v = I.d[i + k]; if (fog) v += (fog[k] - v) * amt; o[i + k] = v * tint[k]; } o[i + 3] = 255; }
  cx.putImageData(id, 0, 0); return cv;
}
const FONT = { S: ['111', '100', '111', '001', '111'], A: ['010', '101', '111', '101', '101'], L: ['100', '100', '100', '100', '111'], O: ['111', '101', '101', '101', '111'], N: ['101', '111', '111', '111', '101'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], P: ['110', '101', '110', '100', '100'], T: ['111', '010', '010', '010', '010'] };
const text = (I, s, x, y, c) => [...s].forEach((ch, k) => FONT[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') put(I, x + k * 4 + i, y + j, c); })));
function paintSky(T) { const I = img(W, H), BY = [0, 22, 44, 62, 78, 92, 104, 114, 122];
  for (let b = 0; b < T.bands.length; b++) { const y0 = BY[b], y1 = b + 1 < T.bands.length ? BY[b + 1] : HOR + 8;
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) put(I, x, y, b > 0 && ((y === y0 && x % 2 === 0) || (y === y0 + 1 && x % 4 === 1)) ? T.bands[b - 1] : T.bands[b]); }
  if (T.night) for (let i = 0; i < 70; i++) box(I, Math.floor(hash2(i, 1, 77) * W), Math.floor(hash2(i, 2, 77) * 90), hash2(i, 3, 77) < 0.15 ? 2 : 1, 1, hash2(i, 4, 77) < 0.7 ? R.SKYD[7] : R.TEAL[5]);
  if (T.sun) { const [sx, sy, sr] = T.sun; for (let y = -sr; y <= sr; y++) for (let x = -sr; x <= sr; x++) { if (x * x + y * y > sr * sr) continue; if (sr > 15 && y > 2 && y % 5 === 0) continue; put(I, sx + x, sy + y, y < -sr * 0.3 ? R.FIRE[11] : y < sr * 0.3 ? R.FIRE[10] : R.FIRE[8]); } }
  if (T.moon) { const [mx, my, mr] = T.moon; for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y <= mr * mr) put(I, mx + x, my + y, hash2((x + 9) >> 1, (y + 9) >> 1, 5) < 0.2 ? R.STEEL[5] : R.STEEL[6]); }
  return bake(I, null, 0, [1, 1, 1]);
}
const TW = 1152, PW = 1536, SX = 250, TX = 470;

/* far layer: a broken range; canyon gets tall cliff walls; the pass gets snowy peaks */
function paintFar(pl) { const I = img(TW, H);
  for (let x = 0; x < TW; x++) {
    if (pl === 'canyon') { const top = HOR - 34 - Math.round(vn(x / 64, 13, 18) * 46 / 4) * 4;
      for (let y = top; y < HOR + 2; y++) put(I, x, y, R.ROCK[y === top ? 6 : (y - top) % 9 === 4 ? 4 : 5]); continue; }
    if (pl === 'snow') { const p = (x % 144) / 144, tri = 1 - Math.abs(p * 2 - 1), j = vn(x / 12, 4, 96) * 6, top = Math.round(HOR - 12 - tri * (40 + hash2(Math.floor(x / 144), 1, 3) * 24) - j);
      const cap = top + 6 + Math.round(tri * 10);
      for (let y = top; y < HOR + 2; y++) put(I, x, y, y < cap ? R.SNOW[y === top ? 11 : (p < 0.5 ? 10 : 8)] : R.STEEL[p < 0.5 ? 4 : 3]); continue; }
    const amp = pl === 'desert' ? 9 : 22, top = Math.round(HOR - (pl === 'desert' ? 8 : 18) - vn(x / 48, 11, 24) * amp - (hash2(x >> 3, 0, 12) < 0.3 ? 2 : 0));
    for (let y = top; y < HOR + 2; y++) put(I, x, y, R.ROCK[y === top ? 6 : 5]);
  }
  return I; }
/* middle layer: mesas, dunes, buttes or a pine forest */
function paintMid(pl) { const I = img(TW, H);
  if (pl === 'snow') { for (let x = 0; x < TW; x++) for (let y = HOR - 6; y < HOR + 4; y++) put(I, x, y, R.CACT[1]);
    for (let k = 0, x = 0; x < TW - 14; k++, x += 5 + Math.floor(hash2(k, 1, 9) * 7)) { const h = 12 + Math.floor(hash2(k, 2, 9) * 20);
      for (let j = 0; j < h; j++) { const hw = Math.floor(j / 2.2) + 1, y = HOR - 6 - h + j; for (let i = -hw; i <= hw; i++) put(I, x + i, y, i < 0 && (j % 4 < 2) ? R.SNOW[9] : R.CACT[i > hw - 2 ? 2 : 1]); } }
    return I; }
  if (pl === 'desert') { for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 4 - (Math.sin(x / TW * TAU * 6) * 0.5 + 0.5) * 9 - vn(x / 24, 7, 48) * 4);
      for (let y = top; y < HOR + 4; y++) put(I, x, y, R.SAND[y === top ? 9 : y - top < 3 ? 8 : 7]); } }
  for (let m = 0, x0 = 10; ; m++, x0 += 70 + Math.floor(hash2(m, 1, 21) * 90)) {
    const big = pl === 'canyon', w = (big ? 50 : 24) + Math.floor(hash2(m, 2, 21) * 40), top = HOR - (big ? 44 : 14) - Math.floor(hash2(m, 3, 21) * (big ? 30 : 22)), step = 6 + Math.floor(hash2(m, 4, 21) * 6), L = x0 - step, Rr = x0 + w + step;
    if (Rr > TW - 4) break; if (pl === 'desert' && hash2(m, 5, 21) > 0.35) continue;
    for (let x = L; x < Rr; x++) { const tt = x < x0 || x >= x0 + w ? top + 8 + (x < x0 ? 0 : 2) : top, u = (x - L) / (Rr - L), lit = u > 0.66, shade = u < 0.14;
      const crack = hash2(x, 5, m) < 0.07 ? 4 + Math.floor(hash2(x, 6, m) * 10) : 0;
      for (let y = tt; y < HOR + 4; y++) { const cap = y - tt < 2, strata = (y - top) % 7 === 3 && hash2(x >> 1, y, m) < 0.85, cr = crack && y > tt + 2 && y < tt + 2 + crack;
        put(I, x, y, R.ROCK[cap ? 7 : cr ? 2 : strata ? 3 : lit ? 6 : shade ? 4 : 5]); } } }
  return I; }
/* flats: floor to the horizon; poles in town and on the railroad, track on the railroad */
function paintFlats(pl) { const I = img(TW, H), G = PLACES[pl].ground;
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 2 - vn(x / 16, 31, 72) * 5);
    for (let y = top; y < GROUND + 10; y++) { const streak = (y - HOR) % 6 === 4 && hash2(x >> 4, y, 2) < 0.35; put(I, x, y, G[y < HOR + 3 ? 7 : streak ? 9 : 8]); } }
  if (pl === 'town' || pl === 'rail') for (let px = 30; px < TW; px += 128) {
    for (let y = HOR - 30; y < HOR + 2; y++) { put(I, px, y, R.WOOD[3]); put(I, px + 1, y, R.WOOD[4]); }
    box(I, px - 5, HOR - 27, 12, 1, R.WOOD[4]);
    for (const dx of [-5, 6]) for (let x = px + dx; x < px + dx + 128; x++) { const u = (x - px - dx) / 128; put(I, x, HOR - 28 + Math.round(Math.sin(u * Math.PI) * 6), R.WOOD[1]); } }
  if (pl === 'rail') for (let x = 0; x < TW; x++) { if (x % 4 === 0) box(I, x, HOR + 11, 2, 4, R.WOOD[2]); put(I, x, HOR + 11, R.STEEL[4]); put(I, x, HOR + 13, R.STEEL[3]); put(I, x, HOR + 15, R.DIRT[6]); }
  const bush = pl === 'snow' ? [R.CACT[1], R.CACT[2]] : pl === 'canyon' ? [R.ROCK[3], R.ROCK[5]] : [R.CACT[3], R.CACT[4]];
  for (let i = 0; i < TW / 18; i++) { const x = Math.floor(hash2(i, 1, 41) * TW), y = HOR + 18 + Math.floor(hash2(i, 2, 41) * (GROUND - HOR - 16)), w = 3 + Math.floor(hash2(i, 3, 41) * 4);
    for (let a = 0; a < w; a++) for (let b = 0; b < 3; b++) { if ((a === 0 || a === w - 1) && b === 0) continue; put(I, x + a, y - b, b === 2 ? bush[1] : bush[0]); } }
  if (pl === 'town' || pl === 'rail' || pl === 'desert') for (let k = 0; k < (pl === 'desert' ? 4 : 9); k++) { const hx = 180 + k * 9 + Math.floor(hash2(k, 1, 33) * 6) + (k > 4 ? 300 : 0); cow(I, hx, HOR + 6 + Math.floor(hash2(k, 2, 33) * 8), hash2(k, 3, 33) < 0.5, R.WOOD[k % 3 === 0 ? 1 : 2]); }
  if (pl === 'town' || pl === 'desert') { windpump(I, 860, HOR + 10); windpump(I, 120, HOR + 6); }
  if (pl !== 'snow') wagon(I, pl === 'canyon' ? 420 : 640, true);
  if (pl === 'canyon') for (let k = 0; k < 7; k++) hoodoo(I, 60 + k * 160 + Math.floor(hash2(k, 1, 44) * 60), 10 + Math.floor(hash2(k, 2, 44) * 14), R.ROCK, HOR + 8 + Math.floor(hash2(k, 3, 44) * 10));
  if (pl === 'snow') for (let k = 0; k < 4; k++) { const x = 100 + k * 280; box(I, x, HOR + 2, 14, 8, R.WOOD[2]); for (let j = 0; j < 5; j++) box(I, x - 2 + j, HOR - 3 + j, 18 - j * 2, 1, R.SNOW[10]); put(I, x + 3, HOR + 5, R.FIRE[8]); }
  return I; }

/* ---- v5 props: small painted pieces, each in the game's ramps ---- */
function skull(I, X, Y) { ['c...........c', 'cc.........cc', '.cc.ccccc.cc.', '...ccccccc...', '...ckccckc...', '....ccccc....', '....ckcck....', '.....ccc.....'].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') put(I, X + i, Y - 8 + j, ch === 'c' ? R.SAND[11] : R.WOOD[1]); })); }
function hoodoo(I, X, h, c, base) { for (let y = 0; y < h; y++) { const w = 2 + Math.round(Math.abs(Math.sin(y / h * 7)) * 1.5) + (y > h - 4 ? 1 : 0); for (let x = -w; x <= w; x++) put(I, X + x, base - h + y, c[x > w - 2 ? 6 : x < -w + 1 ? 3 : (y % 6 === 3) ? 4 : 5]); }
  for (let x = -4; x <= 4; x++) { put(I, X + x, base - h - 1, c[3]); put(I, X + x, base - h - 2, c[5]); } }
function cow(I, X, Y, f, c) { ['.hhhhhh..', 'hhhhhhhhc', 'hchhhhhhh', '.h.h..h.h'].forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; put(I, f ? X + 8 - i : X + i, Y + j, ch === 'h' ? c : R.SAND[11]); })); }
function windpump(I, X, base) { for (let y = base - 34; y < base; y++) { const sp = Math.round((base - y) * 0.12); put(I, X - sp, y, R.WOOD[2]); put(I, X + 1 + sp, y, R.WOOD[2]); if ((base - y) % 7 === 0) for (let i = -sp; i <= sp + 1; i++) put(I, X + i, y, R.WOOD[1]); }
  for (let a = 0; a < 12; a++) { const t = a / 12 * TAU; for (let q = 2; q < 8; q++) put(I, X + Math.cos(t) * q, base - 37 + Math.sin(t) * q, a % 2 ? R.STEEL[4] : R.STEEL[3]); }
  for (let i = 0; i < 8; i++) put(I, X + 2 + i, base - 37 + (i > 5 ? i - 5 : 0), R.STEEL[2]); box(I, X - 4, base - 2, 10, 2, R.STEEL[2]); }
function rocks(I, X, c) { boulder(I, X, 3, c); boulder(I, X + 6, 2, c); boulder(I, X - 5, 1, c); }
/* the foreground: low tufts and stones that pass in front, faster than the trail */
function paintFore(pl) { const I = img(PW, H), GR = PLACES[pl].ground;
  for (let k = 0; k < 34; k++) { const x = Math.floor(hash2(k, 1, 91) * PW), y = H - 1 - Math.floor(hash2(k, 2, 91) * 8), kind = hash2(k, 3, 91);
    if (pl === 'snow') { for (let i = -5; i <= 5; i++) for (let j = 0; j < 3 - Math.abs(i) / 2.5; j++) put(I, x + i, y - j, R.SNOW[j > 1 ? 11 : 10]); if (kind < 0.4) for (let j = 0; j < 6; j++) put(I, x + (j % 2), y - 3 - j, R.WOOD[1]); continue; }
    if (kind < 0.55) for (let i = 0; i < 7; i++) { const hgt = 3 + ((i * 7 + k) % 4); for (let j = 0; j < hgt; j++) put(I, x + i + Math.round(j * (i - 3) / 6), y - j, pl === 'canyon' ? R.ROCK[j > 2 ? 6 : 4] : R.CACT[j > 2 ? 4 : 2]); }
    else for (let i = -3; i <= 3; i++) for (let j = 0; j < 3 - Math.abs(i) / 1.5; j++) put(I, x + i, y - j, GR[j ? 4 : 2]); }
  return I; }
/* props shared by places */
function boulder(I, X, r, c) { for (let y = -r; y <= 0; y++) for (let x = -r - 2; x <= r + 2; x++) if ((x * x) / ((r + 2) * (r + 2)) + (y * y) / (r * r) <= 1) put(I, X + x, GROUND + y, c[x > r * 0.3 ? 6 : x < -r * 0.4 || y > -2 ? 3 : 5]); }
/* props beside the rider: sized so a mounted rider (about 55 px from hoof to hat) reads at true scale */
function wagon(I, X, small) {   // a covered wagon facing right: bonnet hoops, bed, spoked wheels
  const k = small ? 0.5 : 2, gy = small ? HOR + 9 : GROUND, bedY = gy - Math.round(9 * k), L = Math.round(34 * k);
  for (let x = 0; x < L; x++) { const u = x / (L - 1), hh = Math.round((small ? 6 : 13 * k) * Math.sqrt(1 - (2 * u - 1) ** 2 * 0.85));
    for (let y = bedY - hh; y < bedY; y++) put(I, X + x, y, (x % Math.max(2, Math.round(8 * k)) === 0 && !small) ? R.SAND[8] : y < bedY - hh + 1 ? R.SAND[11] : u > 0.7 ? R.SAND[11] : R.SAND[10]); }
  box(I, X - 1, bedY, L + 2, Math.max(1, Math.round(4 * k)), R.WOOD[3]); box(I, X - 1, bedY, L + 2, 1, R.WOOD[5]);
  if (!small) for (let i = 0; i < 19; i++) { put(I, X + L + i, bedY + 3 + (i > 10 ? 1 : 0), R.WOOD[2]); put(I, X + L + i, bedY + 4 + (i > 10 ? 1 : 0), R.WOOD[1]); }   // the tongue
  for (const [cx, r] of small ? [[X + 3, 2], [X + L - 4, 2]] : [[X + 12, 12], [X + L - 13, 10]]) {
    if (!small) for (let a = 0; a < 8; a++) { const t = a / 8 * TAU; for (let q = 1; q < r; q++) put(I, cx + Math.cos(t) * q, gy - r - 1 + Math.sin(t) * q, R.WOOD[3]); }
    for (let a = 0; a < 128; a++) { const t = a / 128 * TAU; put(I, cx + Math.cos(t) * r, gy - r - 1 + Math.sin(t) * r, R.WOOD[1]); if (!small) put(I, cx + Math.cos(t) * (r - 1), gy - r - 1 + Math.sin(t) * (r - 1), R.WOOD[2]); }
    put(I, cx, gy - r - 1, R.STEEL[3]); if (!small) { put(I, cx + 1, gy - r - 1, R.STEEL[2]); put(I, cx, gy - r, R.STEEL[2]); } } }
function signpost(I, X) { const P = 42; box(I, X, GROUND - P, 3, P, R.WOOD[3]); box(I, X + 2, GROUND - P, 1, P, R.WOOD[2]); put(I, X + 1, GROUND - P, R.WOOD[5]);
  for (const [y, dir, w] of [[GROUND - P + 3, 1, 28], [GROUND - P + 15, -1, 24]]) { const x0 = dir > 0 ? X + 3 : X - w;
    for (let j = 0; j < 8; j++) for (let i = 0; i < w; i++) { const tip = dir > 0 ? i > w - 5 && Math.abs(j - 3.5) > w - 1 - i : i < 4 && Math.abs(j - 3.5) > i; if (tip) continue;
      put(I, x0 + i, y + j, j === 0 ? R.WOOD[6] : j === 7 ? R.WOOD[2] : (j === 3 || j === 4) && i % 4 !== 0 && i > 3 && i < w - 4 ? R.WOOD[1] : R.WOOD[4]); } } }
function fence(I, X, n, snow) { for (let k = 0; k <= n; k++) { const x = X + k * 24; box(I, x, GROUND - 22, 3, 22, R.WOOD[2]); box(I, x + 2, GROUND - 22, 1, 22, R.WOOD[1]); box(I, x, GROUND - 22, 2, 1, R.WOOD[4]); if (snow) box(I, x, GROUND - 23, 3, 1, R.SNOW[10]);
  if (k < n) for (const y of [GROUND - 19, GROUND - 10]) for (let i = 0; i < 24; i++) { put(I, x + 3 + i, y, R.WOOD[5]); put(I, x + 3 + i, y + 1, R.WOOD[4]); put(I, x + 3 + i, y + 2, R.WOOD[2]); if (snow) put(I, x + 3 + i, y - 1, R.SNOW[10]); } } }
function pear(I, X) {   // prickly pear: stacked pads
  for (const [dx, dy, rx, ry] of [[0, -6, 6, 5], [8, -8, 5, 6], [3, -16, 5, 5], [-6, -13, 5, 5]]) for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++)
    if (x * x / (rx * rx) + y * y / (ry * ry) <= 1) put(I, X + dx + x, GROUND + dy + y, R.CACT[x > rx * 0.3 ? 4 : y > ry * 0.4 ? 2 : (x + y) % 4 === 0 ? 2 : 3]);
  for (const [fx, fy, c] of [[3, -22, RGB.r], [8, -15, RGB.o], [-6, -19, RGB.r]]) { put(I, X + fx, GROUND + fy, c); put(I, X + fx + 1, GROUND + fy, c); } }
function barrelCactus(I, X) { for (let y = -13; y <= 0; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y + 6.5) / 7.5) ** 2)) * 6); for (let x = -w; x <= w; x++) put(I, X + x, GROUND + y, R.CACT[x % 3 === 0 ? 2 : x > 0 ? 4 : 3]); }
  put(I, X, GROUND - 14, RGB.y); put(I, X - 1, GROUND - 14, RGB.o); put(I, X + 1, GROUND - 14, RGB.o); }
function bigHoodoo(I, X, h, c, base) { for (let y = 0; y < h; y++) { const w = 3 + Math.round(Math.abs(Math.sin(y / h * 7)) * 2.5) + (y > h - 6 ? 1 : 0); for (let x = -w; x <= w; x++) put(I, X + x, base - h + y, c[x > w - 2 ? 6 : x < -w + 1 ? 3 : (y % 8 === 5) ? 4 : 5]); }
  for (let x = -6; x <= 6; x++) { put(I, X + x, base - h - 1, c[3]); put(I, X + x, base - h - 2, c[5]); put(I, X + x, base - h - 3, c[5]); } }
function saguaro(I, x, h) { const top = GROUND - h, col = (cx, y0, y1, w) => { for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) { const u = (i + 0.5) / w * 2 - 1; put(I, cx + i, y, R.CACT[Math.max(1, 3 - (i % 2 === 1 && (y & 1) ? 1 : 0) + (u > 0.35 ? 1 : 0) - (u < -0.6 ? 1 : 0))]); } };
  col(x - 1, top - 1, top, 5); col(x - 2, top, GROUND, 7);
  col(x - 8, top + 7, top + 8, 3); col(x - 9, top + 8, top + 20, 5); col(x - 9, top + 17, top + 21, 8);
  col(x + 7, top + 4, top + 5, 3); col(x + 6, top + 5, top + 15, 5); col(x + 4, top + 12, top + 16, 7); }
function tower(I, X) { const tb = GROUND;   // the water tower: legs, cross braces, a ladder, banded tank and a cone roof
  for (const lx of [X + 6, X + 41]) for (let y = tb - 78; y < tb; y++) { put(I, lx, y, R.WOOD[2]); put(I, lx + 1, y, R.WOOD[3]); put(I, lx + 2, y, R.WOOD[2]); }
  for (let i = 0; i < 33; i++) for (const y0 of [tb - 74, tb - 38]) { put(I, X + 8 + i, y0 + Math.round(i * 1.05), R.WOOD[2]); put(I, X + 40 - i, y0 + Math.round(i * 1.05), R.WOOD[1]); }
  box(I, X + 8, tb - 40, 33, 2, R.WOOD[3]);
  for (let y = tb - 92; y < tb; y++) { put(I, X + 46, y, R.WOOD[3]); put(I, X + 50, y, R.WOOD[3]); if (y % 4 === 0) box(I, X + 47, y, 3, 1, R.WOOD[4]); }
  box(I, X, tb - 80, 56, 3, R.WOOD[5]); box(I, X, tb - 78, 56, 1, R.WOOD[2]);
  for (let y = tb - 120; y < tb - 80; y++) for (let x = 0; x < 50; x++) { const band = y === tb - 108 || y === tb - 94 || y === tb - 82; put(I, X + 3 + x, y, band ? R.STEEL[2] : R.WOOD[x % 5 === 0 ? 3 : x > 41 ? 6 : 4 + (hash2(x, y >> 2, 6) < 0.3 ? 1 : 0)]); }
  for (let y = tb - 133; y < tb - 119; y++) { const hw = Math.min(28, 3 + (y - tb + 133) * 2); for (let x = -hw; x < hw; x++) put(I, X + 28 + x, y, R.WOOD[3 + ((x + y) & 1)]); } }
function barrels(I, X) { for (const bx of [X, X + 15]) for (let y = GROUND - 18; y < GROUND; y++) for (let x = 0; x < 12; x++) { if ((y === GROUND - 18 || y === GROUND - 1) && (x === 0 || x === 11)) continue;
  put(I, bx + x, y, y === GROUND - 15 || y === GROUND - 4 ? R.STEEL[2] : y === GROUND - 18 ? RGB.q : RGB[x > 8 ? 'p' : x < 3 ? 'q' : 'r']); } }
function pine(I, X, h) { for (let y = GROUND - 6; y < GROUND; y++) { put(I, X - 1, y, R.WOOD[2]); put(I, X, y, R.WOOD[2]); put(I, X + 1, y, R.WOOD[3]); }
  const tier = Math.ceil(h / 3); for (let j = 0; j < h; j++) { const hw = Math.floor((j % tier) * 0.8 + j / 7) + 1, y = GROUND - 6 - h + j;
    for (let i = -hw; i <= hw + 1; i++) put(I, X + i, y, (j % tier) < 3 || i < -hw + 2 && j % 3 === 0 ? R.SNOW[10] : R.CACT[i > hw - 1 ? 2 : 1]); } }
function signboard(I, x, y, s, sc = 1) { const w = s.length * 4 * sc + 5 + 2 * sc, h = 5 * sc + 6; box(I, x, y, w, h, R.WOOD[1]); box(I, x + 1, y + 1, w - 2, h - 2, R.DIRT[10]);
  [...s].forEach((ch, k) => FONT[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') box(I, x + 3 + sc + k * 4 * sc + i * sc, y + 3 + j * sc, sc, sc, R.FIRE[3]); }))); }
function win(I, G, T, X, Y, ww, wh) {   // a window with a frame and sill; lit from inside at night
  for (let y = Y - 2; y < Y + wh + 2; y++) for (let x = X - 2; x < X + ww + 2; x++) put(I, x, y, R.WOOD[y >= Y + wh ? 6 : 2]);
  for (let y = Y; y < Y + wh; y++) for (let x = X; x < X + ww; x++) { const bar = x === X + (ww >> 1) || y === Y + (wh >> 1) - 1; put(bar || !T.night ? I : G, x, y, bar ? R.WOOD[1] : T.night ? R.FIRE[8] : R.SKYD[3 + (x - X + y - Y < 4 ? 1 : 0)]); } }
function building(I, X, top, w, G, T, wins, ww = 14, wh = 12) {
  for (let y = top; y < GROUND; y++) for (let x = 0; x < w; x++) { const r = (y - top) % 5; put(I, X + x, y, R.WOOD[y < top + 4 ? 6 : x >= w - 4 ? 6 : 4 + (hash2(x >> 3, (y / 5) | 0, 11) < 0.3 ? 1 : 0) - (r === 4 ? 1 : 0)]); }
  for (const [wx, wy] of wins) win(I, G, T, X + wx, top + wy, ww, wh); }
function batwings(I, G, T, X) {   // the open saloon doorway with its swinging half doors
  box(I, X, GROUND - 60, 36, 60, R.WOOD[0]); box(I, X - 3, GROUND - 63, 42, 3, R.WOOD[5]); box(I, X - 3, GROUND - 60, 3, 60, R.WOOD[3]); box(I, X + 36, GROUND - 60, 3, 60, R.WOOD[3]);
  for (let y = GROUND - 46; y < GROUND - 16; y++) for (const dx of [1, 19]) for (let x = 0; x < 16; x++) put(y % 3 && T.night ? G : I, X + dx + x, y, x === 0 || x === 15 || y === GROUND - 46 ? R.WOOD[4] : y % 3 ? R.FIRE[7] : R.WOOD[3]); }
function paintPlay(pl, T, G) { const I = img(PW, H), GR = PLACES[pl].ground;
  for (let x = 0; x < PW; x++) for (let y = GROUND; y < H; y++) { const d = y - GROUND, nz = Math.round(vn(x / 16, 5, 96) * 3), band = Math.floor((d + nz) / 6), edge = (d + nz) % 6;
    let c = GR[Math.max(2, 7 - (band % 3) - (y >= BED ? 4 : 0) + (edge === 0 ? 1 : edge === 5 ? -1 : 0))];
    if (d < 2) c = GR[d ? 8 : 9]; else if (hash2(x >> 1, y >> 1, 8) < 0.05) c = (pl === 'snow' ? R.STEEL : R.ROCK)[pl === 'snow' ? 3 : 4 + ((x + y) & 1)];
    put(I, x, y, c); }
  const sag = (gap, skip, seed) => { for (let k = 0; k * gap < PW - 60; k++) { if (hash2(k, 3, seed) > 0.7) continue; const x = k * gap + Math.floor(hash2(k, 1, seed) * gap * 0.6), h = 34 + Math.floor(hash2(k, 2, seed) * 30);
    if (skip.some(([a, b]) => x > a && x < b)) continue; saguaro(I, x, h); } };
  const rocks = (X, c) => { boulder(I, X, 5, c); boulder(I, X + 10, 3, c); boulder(I, X - 8, 2, c); };
  const hitch = X => { for (const px of [X, X + 30]) box(I, px, GROUND - 18, 3, 18, R.WOOD[3]); box(I, X - 2, GROUND - 17, 37, 2, R.WOOD[4]); box(I, X - 2, GROUND - 15, 37, 1, R.WOOD[2]); };
  if (pl === 'town') {   // the saloon: a two-storey false front, taller than a horse and rider
    const sT = GROUND - 140; building(I, SX, sT, 80, G, T, [[8, 36], [52, 36]], 20, 22); signboard(I, SX + 11, sT + 10, 'SALOON', 2);
    box(I, SX - 6, sT + 68, 92, 3, R.WOOD[5]); box(I, SX - 6, sT + 71, 92, 2, R.WOOD[2]); for (const px of [SX - 4, SX + 81]) box(I, px, sT + 73, 3, GROUND - sT - 73, R.WOOD[3]);
    batwings(I, G, T, SX + 22); for (const wx of [SX + 5, SX + 63]) win(I, G, T, wx, GROUND - 46, 12, 18);
    box(I, SX - 6, GROUND - 3, 92, 3, R.WOOD[4]); hitch(SX + 100);
    tower(I, TX); barrels(I, TX + 64);
    sag(110, [[SX - 30, SX + 150], [TX - 20, TX + 105], [690, 790], [930, 1000], [1015, 1125], [1140, 1340]], 61);
    wagon(I, 700); signpost(I, 960); skull(I, 560, GROUND); fence(I, 1150, 8); rocks(1400, R.ROCK); jalopy(I, G, T, 1030, 'teal');
  } else if (pl === 'rail') {   // the depot, with a deep roof over the platform
    const dT = GROUND - 96; building(I, 200, dT, 120, G, T, [[12, 40], [90, 40]], 20, 22); signboard(I, 235, dT + 10, 'DEPOT', 2);
    box(I, 192, dT - 6, 136, 6, R.WOOD[2]); box(I, 192, dT - 6, 136, 1, R.WOOD[5]);
    box(I, 250, GROUND - 54, 20, 54, R.WOOD[0]); box(I, 247, GROUND - 57, 26, 3, R.WOOD[5]); box(I, 247, GROUND - 54, 3, 54, R.WOOD[3]); box(I, 270, GROUND - 54, 3, 54, R.WOOD[3]);
    box(I, 186, GROUND - 8, 148, 8, R.WOOD[5]); box(I, 186, GROUND - 8, 148, 1, R.WOOD[6]); for (let x = 188; x < 334; x += 10) box(I, x, GROUND - 7, 1, 7, R.WOOD[3]);
    tower(I, 350); barrels(I, 414);
    for (const cx of [700, 1250]) { box(I, cx, GROUND - 56, 3, 56, R.WOOD[4]); box(I, cx + 2, GROUND - 56, 1, 56, R.WOOD[2]); box(I, cx - 11, GROUND - 50, 25, 3, R.WOOD[3]);
      for (const ix of [-10, -4, 7, 12]) { box(I, cx + ix, GROUND - 52, 2, 2, RGB.c); for (let i = 1; i < 26; i++) put(I, cx + ix + (ix < 0 ? -i : i), GROUND - 51 + Math.round(i * i / 140), RGB.k); } }
    sag(130, [[170, 450], [670, 740], [1220, 1290], [880, 995], [1000, 1060]], 63);
    wagon(I, 900); signpost(I, 1030); fence(I, 480, 6); rocks(1450, R.ROCK); skull(I, 1120, GROUND);
  } else if (pl === 'desert') {
    sag(95, [[590, 660], [1180, 1290], [130, 175], [500, 545], [840, 885], [1280, 1325], [350, 455]], 64);
    signpost(I, 620); for (const x of [150, 520, 860, 1300]) pear(I, x); for (const x of [260, 720, 1080, 1420]) barrelCactus(I, x); wagon(I, 1190); skull(I, 470, GROUND); jalopy(I, G, T, 362, 'rust');
    for (let k = 0; k < 10; k++) { const x = 40 + k * 150 + Math.floor(hash2(k, 1, 5) * 60); boulder(I, x, 3 + Math.floor(hash2(k, 2, 5) * 6), R.ROCK); }
    for (const sx0 of [340, 980]) { const s = ['.c.c.c.', 'ccccccc', '.ckckc.', '..ccc..', '..c.c..']; s.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') put(I, sx0 + i, GROUND - 5 + j, RGB[ch]); })); }
  } else if (pl === 'canyon') {
    for (let k = 0; k < 12; k++) { const x = 30 + k * 128 + Math.floor(hash2(k, 1, 7) * 70); boulder(I, x, 4 + Math.floor(hash2(k, 2, 7) * 9), R.ROCK); }
    const AX = 585, AS = 1.5;   // a natural arch, wide enough to ride under
    for (let x = 0; x < 136; x++) for (let y = GROUND - 106; y < GROUND; y++) { const xu = x / AS, yu = GROUND - (GROUND - y) / AS;
      const hole = Math.abs(xu - 45) < 30 && yu > GROUND - 46 + Math.round((1 - Math.sqrt(Math.max(0, 1 - ((xu - 45) / 30) ** 2))) * 40);
      const outer = yu > GROUND - 70 + Math.abs(xu - 45) ** 1.5 / 40; if (!outer || hole) continue;
      put(I, AX + x, y, R.ROCK[(GROUND - y) % 10 === 4 ? 3 : xu > 70 ? 6 : xu < 14 ? 4 : 5]); }
    for (const tx0 of [300, 1100]) { for (let y = GROUND - 42; y < GROUND; y++) { put(I, tx0, y, R.WOOD[2]); put(I, tx0 + 1, y, R.WOOD[3]); put(I, tx0 + 2, y, R.WOOD[2]); }   // dead trees
      for (const [dx, dy, l] of [[-1, -32, 14], [1, -26, 12], [-1, -16, 9]]) for (let i = 0; i < l; i++) { const bx0 = tx0 + 1 + dx * (i + 1), by0 = GROUND + dy - Math.floor(i / 2); put(I, bx0, by0, R.WOOD[2]); if (i < l - 4) put(I, bx0, by0 + 1, R.WOOD[1]); } }
    sag(180, [[565, 735], [275, 335], [1075, 1135], [790, 870]], 66);
    for (const x of [180, 900, 1320]) bigHoodoo(I, x, Math.round((26 + (x % 7) * 3) * 1.6), R.ROCK, GROUND); signpost(I, 820); skull(I, 1010, GROUND); for (const x of [420, 1200]) pear(I, x);
  } else if (pl === 'snow') {   // a log cabin with a lit window, a chimney and a snowy roof
    const cX = 250, cT = GROUND - 62;
    box(I, cX + 58, cT - 36, 9, 22, R.STEEL[2]); box(I, cX + 57, cT - 36, 11, 2, R.STEEL[3]); box(I, cX + 57, cT - 37, 11, 1, R.SNOW[10]);
    for (let y = cT; y < GROUND; y++) for (let x = 0; x < 80; x++) put(I, cX + x, y, (y - cT) % 6 === 0 ? R.WOOD[1] : x < 3 || x > 76 ? R.WOOD[5] : R.WOOD[3 + ((x >> 5) & 1)]);
    for (let j = 0; j < 26; j++) { const hw = 8 + Math.floor(j * 1.75); for (let x = -hw; x <= hw; x++) put(I, cX + 40 + x, cT - 26 + j, j < 4 || j % 5 === 0 || Math.abs(x) > hw - 2 && j > 20 ? R.SNOW[10] : R.WOOD[1 + ((x + j) % 6 === 0 ? 1 : 0)]); }
    win(I, G, T, cX + 10, cT + 16, 20, 20);
    box(I, cX + 48, GROUND - 40, 18, 40, R.WOOD[1]); box(I, cX + 46, GROUND - 42, 22, 2, R.WOOD[5]); box(I, cX + 46, GROUND - 40, 2, 40, R.WOOD[4]); box(I, cX + 66, GROUND - 40, 2, 40, R.WOOD[4]); box(I, cX + 62, GROUND - 22, 2, 2, R.STEEL[3]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) box(I, cX + 84 + i * 5 + j * 9, GROUND - 7 - i * 6, 8, 6, R.WOOD[(i + j) % 2 ? 2 : 3]);   // the woodpile
    for (let x = 360; x < 580; x++) { if (x % 30 < 3) box(I, x, GROUND - 20, 3, 20, R.WOOD[3]); put(I, x, GROUND - 17, R.WOOD[4]); put(I, x, GROUND - 16, R.WOOD[2]); put(I, x, GROUND - 9, R.WOOD[4]); put(I, x, GROUND - 8, R.WOOD[2]); put(I, x, GROUND - 18, R.SNOW[10]); }
    for (let k = 0; k * 80 < PW - 40; k++) { const x = k * 80 + Math.floor(hash2(k, 1, 8) * 40); if (x > 215 && x < 600 || x > 660 && x < 740 || x > 980 && x < 1190) continue; if (hash2(k, 3, 8) < 0.75) pine(I, x, 40 + Math.floor(hash2(k, 2, 8) * 36)); }
    signpost(I, 700); fence(I, 1000, 7, true); for (const x of [620, 1300]) { boulder(I, x, 6, R.STEEL); for (let i = -9; i <= 9; i++) put(I, x + i, GROUND - 6 - Math.round(Math.sqrt(Math.max(0, 1 - i * i / 81)) * 3), R.SNOW[11]); }
    for (let x = 0; x < PW; x++) { const dr = Math.round((vn(x / 20, 9, 76) - 0.4) * 5); for (let y = GROUND - dr; y < GROUND; y++) put(I, x, y, R.SNOW[10]); }
  }
  return I; }
/* ---- Armageddon: a burned-out wasteland under an alien sky ---- */
R.ASH = ramp([0x0c080a, 0x221818, 0x3c2a28, 0x5c443e, 0x7c625a, 0x9a8276, 0xb8a494], 12);
PLACES.doom = { name: 'Armageddon', ground: R.ASH };
const DOOM_TINT = [1, 0.9, 0.86];
const vn2 = (x, y, seed, per = 1e9) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, m = k => ((k % per) + per) % per, h = (a, b) => hash2(m(a), b, seed), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h(ix, iy) + (h(ix + 1, iy) - h(ix, iy)) * sx, b = h(ix, iy + 1) + (h(ix + 1, iy + 1) - h(ix, iy + 1)) * sx; return a + (b - a) * sy; };
const fbm = (x, y, seed, per) => vn2(x, y, seed, per) * 0.6 + vn2(x * 2.1, y * 2.1, seed + 7, per ? per * 2 : undefined) * 0.4;
const lnI = (I, x0, y0, x1, y1, w, c) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const t = i / n; box(I, Math.round(x0 + (x1 - x0) * t - (w >> 1)), Math.round(y0 + (y1 - y0) * t), w, 1, c); } };
function paintDoomSky(T) { const I = img(W, H), k = T.night ? (T.moon ? 0.48 : 0.66) : (T.rim ? 0.9 : 1), band = ramp([0x0e0a0e, 0x1e1418, 0x321c20, 0x4e2422, 0x7a3222, 0xae4a24, 0xd8782e], 12).map(c => c.map(v => v * k));
  for (let y = 0; y < HOR + 8; y++) { const u = y / (HOR + 8); for (let x = 0; x < W; x++) { const n = fbm(x / 48, y / 20, 17), sm = fbm(x / 34 + y / 90, y / 14, 23);
    let i = Math.floor(u * u * 11.4 + (n - 0.5) * 2.4); if (sm > 0.62 && u > 0.18) i -= 3; else if (sm > 0.56 && u > 0.18) i -= (x + y) & 1 ? 2 : 1; put(I, x, y, band[Math.max(0, Math.min(11, i))]); } }
  // a dull red sun behind the smoke
  for (let y = -14; y <= 14; y++) for (let x = -14; x <= 14; x++) { if (x * x + y * y > 196 || fbm((300 + x) / 34 + (64 + y) / 90, (64 + y) / 14, 23) > 0.6) continue; put(I, 300 + x, 64 + y, R.FIRE[x * x + y * y > 140 ? 3 : 4].map(v => v * k)); }
  // the mothership: a huge dark disc looming behind him, lights along its rim
  const MX = 92, MY = 30;
  for (let y = -16; y <= 11; y++) for (let x = -100; x <= 100; x++) { const disc = (x * x) / (100 * 100) + (y * y) / (11 * 11) <= 1 && y >= -3, dome = (x * x) / (36 * 36) + ((y + 3) * (y + 3)) / (13 * 13) <= 1 && y < -2; if (!disc && !dome) continue;
    const edge = disc && (x * x) / (100 * 100) + ((y + 1) * (y + 1)) / (11 * 11) > 1;
    put(I, MX + x, MY + y, y >= 8 ? [96, 44, 34].map(v => v * k) : y >= 4 ? [44, 26, 28].map(v => v * k) : edge || y === -3 ? [82, 66, 70].map(v => v * k) : (dome && y < -11) ? [60, 50, 58].map(v => v * k) : (x & 7) === 0 && !dome ? [34, 26, 32].map(v => v * k) : [24, 18, 22].map(v => v * k)); }
  for (let x = -90; x <= 90; x += 6) put(I, MX + x, MY + 5, x % 12 ? RGB.l : RGB.t);
  for (let x = -10; x <= 10; x++) { put(I, MX + x, MY + 11, RGB.c); if (Math.abs(x) < 7) put(I, MX + x, MY + 12, RGB.l); }
  for (let i = 0; i < 40; i++) put(I, Math.floor(hash2(i, 1, 79) * W), 40 + Math.floor(hash2(i, 2, 79) * 80), R.FIRE[6 + (i % 3)].map(v => v * k));
  return bake(I, null, 0, [1, 1, 1]); }
function tripod(I, X, base, h) {   // an alien walker: three jointed legs, a hooded body and one eye
  const by = base - h, c = R.ASH[1], d = R.ASH[0];
  for (const [fx, kx, ky] of [[-22, -16, 0.42], [20, 15, 0.5], [4, 3, 0.6]]) { const kn = [X + kx, by + h * ky]; lnI(I, X, by, kn[0], kn[1], 2, c); lnI(I, kn[0], kn[1], X + fx, base, 2, c); box(I, X + fx - 2, base - 1, 5, 1, d); }
  for (let y = -7; y <= 5; y++) for (let x = -13; x <= 13; x++) if ((x * x) / 169 + (y * y) / (y < 0 ? 49 : 25) <= 1) put(I, X + x, by + y, y < -4 ? R.ASH[2] : c);
  for (let i = 0; i < 10; i++) put(I, X - 4 + Math.round(Math.sin(i / 2) * 2), by + 6 + i, d);
  box(I, X + 5, by - 2, 4, 2, RGB.l); put(I, X + 9, by - 1, RGB.c); }
function paintDoomFar() { const I = img(TW, H);
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 12 - vn(x / 38, 11, 30) * 24 - (hash2(x >> 2, 0, 12) < 0.2 ? 3 : 0));
    for (let y = top; y < HOR + 2; y++) put(I, x, y, y > HOR - 4 ? R.FIRE[2 + (hash2(x >> 1, y, 5) < 0.3 ? 2 : 0)] : R.ASH[y === top ? 3 : 1]); }
  for (let k = 0; k < 5; k++) { const cx = 80 + k * 230 + Math.floor(hash2(k, 1, 51) * 80);   // smoke columns from burning towns
    for (let y = 6; y < HOR - 8; y++) { const u = (HOR - 8 - y) / (HOR - 14), w = 3 + Math.round(u * 15 + vn(y / 9, k + 3, 64) * 6), c0 = cx + Math.round(Math.sin(y / 17 + k) * 4 + u * 22);
      for (let i = -w; i <= w; i++) if (hash2(i + c0, y, k) < 0.94 - u * 0.45) put(I, c0 + i, y, R.ASH[i > w * 0.4 ? 3 : i < -w * 0.5 ? 1 : 2]); }
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 4 - Math.abs(i); j++) put(I, cx + i, HOR - 8 - j, R.FIRE[6]); }
  return I; }
function paintDoomMid() { const I = img(TW, H);
  for (let m = 0, x0 = 20; ; m++, x0 += 90 + Math.floor(hash2(m, 1, 71) * 110)) { const w = 20 + Math.floor(hash2(m, 2, 71) * 46), top = HOR - 10 - Math.floor(hash2(m, 3, 71) * 26); if (x0 + w + 12 > TW - 4) break;
    for (let x = x0 - 8; x < x0 + w + 8; x++) { const tt = x < x0 || x >= x0 + w ? top + 9 : top + (hash2(x >> 2, 1, m) < 0.3 ? 2 : 0); for (let y = tt; y < HOR + 4; y++) put(I, x, y, R.ASH[y - tt < 1 ? 4 : (x - x0) > w * 0.75 ? 3 : 2]); } }
  for (const [tx, h] of [[260, 64], [760, 54], [1030, 74]]) tripod(I, tx, HOR + 3, h);
  return I; }
function paintDoomFlats() { const I = img(TW, H), G = R.ASH;
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 2 - vn(x / 16, 31, 72) * 4);
    for (let y = top; y < GROUND + 10; y++) { const scorch = fbm(x / 26, y / 6, 41, TW / 26) > 0.64, streak = (y - HOR) % 6 === 4 && hash2(x >> 4, y, 2) < 0.35; put(I, x, y, G[y < HOR + 3 ? 6 : scorch ? 4 : streak ? 7 : 6]); } }
  for (let k = 0; k < 14; k++) { const x = Math.floor(hash2(k, 1, 61) * TW), y = HOR + 12 + Math.floor(hash2(k, 2, 61) * (GROUND - HOR - 22)), r = 3 + Math.floor((y - HOR) / 12);   // craters
    for (let j = -r; j <= 0; j++) for (let i = -r * 2; i <= r * 2; i++) if ((i * i) / (4 * r * r) + (j * j) / (r * r) <= 1) put(I, x + i, y + j, j > -2 && Math.abs(i) > r * 1.4 ? G[8] : G[2]);
    if (k % 3 === 0) for (let i = -2; i <= 2; i++) put(I, x + i, y - 1, R.FIRE[5 + (i & 1)]); }
  for (let px = 50; px < TW; px += 150) { const lean = (hash2(px, 1, 3) - 0.5) * 12, h = 16 + Math.floor(hash2(px, 2, 3) * 10); lnI(I, px, HOR + 4, px + lean, HOR + 4 - h, 2, R.ASH[1]); if (hash2(px, 3, 3) < 0.5) lnI(I, px + lean * 0.8 - 5, HOR + 4 - h + 3, px + lean * 0.8 + 6, HOR + 4 - h + 1, 1, R.ASH[1]); }
  for (let i = 0; i < 26; i++) { const x = Math.floor(hash2(i, 1, 63) * TW), y = HOR + 10 + Math.floor(hash2(i, 2, 63) * (GROUND - HOR - 14)); for (let j = 0; j < 5; j++) put(I, x + (j % 2), y - j, R.ASH[1]); }
  return I; }
function charTree(I, X, h, seed) { for (let y = GROUND - h; y < GROUND; y++) { const w = y > GROUND - 6 ? 4 : 3; for (let i = 0; i < w; i++) put(I, X + i - 1, y, i === w - 1 ? R.ASH[3] : R.ASH[1]); }
  for (let b = 0; b < 4; b++) { const by0 = GROUND - h + 4 + b * Math.floor(h / 5), dir = b % 2 ? 1 : -1, l = 8 + Math.floor(hash2(b, seed, 7) * 10);
    for (let i = 0; i < l; i++) { put(I, X + dir * (i + 1), by0 - Math.floor(i * (0.5 + hash2(b, seed, 8) * 0.6)), R.ASH[1]); if (i < l / 2) put(I, X + dir * (i + 1), by0 - Math.floor(i * 0.7) + 1, R.ASH[0]); } } }
function ruin(I, G, X) {   // what is left of the saloon: a broken false front, burnt-out windows, an ember-lit doorway, the sign in the dirt
  for (let x = 0; x < 80; x++) { const broken = Math.round(fbm(x / 6, 1, 3) * 26), h = x < 44 ? 140 - broken - (x < 3 ? 10 : 0) : 62 - Math.round(fbm(x / 4, 2, 5) * 30);
    for (let y = GROUND - h; y < GROUND; y++) { const yy = y - (GROUND - 140), win = (x > 8 && x < 28 || x > 52 && x < 72) && yy > 36 && yy < 58, burnt = fbm(x / 7, y / 7, 9) > 0.7 && yy < 110, door = x > 24 && x < 50 && y > GROUND - 56;
      if (win || burnt || door) { if (door && y > GROUND - 3) put(G, X + x, y, R.FIRE[7]); continue; }
      const charEdge = y < GROUND - h + 2 || fbm(x / 7, y / 7, 9) > 0.62;
      put(I, X + x, y, charEdge ? R.ASH[1] : yy % 5 === 4 ? R.ASH[2] : R.ASH[x > 66 ? 5 : 4 - (hash2(x >> 3, yy / 5 | 0, 4) < 0.3 ? 1 : 0)]); } }
  for (const [px, ph] of [[X - 2, 128], [X + 79, 62]]) box(I, px, GROUND - ph, 3, ph, R.ASH[1]);
  lnI(I, X + 50, GROUND - 60, X + 96, GROUND - 4, 3, R.ASH[1]);
  for (let j = 0; j < 14; j++) for (let i = 0; i < 52; i++) { const y = GROUND - 15 + j + Math.round(i * 0.12); if (y >= GROUND) continue; put(I, X + 100 + i, y, j === 0 || j === 13 || i === 0 || i === 51 ? R.ASH[1] : R.ASH[3]); }
  for (let x = 25; x < 50; x++) for (let y = GROUND - 10; y < GROUND; y++) if (hash2(x, y, 2) < 0.5) put(G, X + x, y, R.FIRE[5 + ((x + y) % 3)]); }
function wreckSaucer(I, G, X) {   // a downed alien ship, nose in the ground
  for (let y = -12; y <= 10; y++) for (let x = -40; x <= 40; x++) { const rx = x * 0.96 + y * 0.28, ry = -x * 0.28 + y * 0.96, disc = (rx * rx) / 1600 + (ry * ry) / 36 <= 1, dome = (rx * rx) / 196 + ((ry + 6) * (ry + 6)) / 49 <= 1 && ry < -3;
    if (!disc && !dome) continue; const yy = GROUND - 8 + y; if (yy >= GROUND + 2) continue;
    put(dome && ry < -6 ? G : I, X + x, yy, dome ? (ry < -6 ? RGB.l : R.STEEL[3]) : Math.abs(ry) < 1 ? R.STEEL[4] : ry > 2 ? R.STEEL[1] : R.STEEL[2]); }
  for (let i = -36; i <= 36; i += 7) { const yy = GROUND - 8 - Math.round(i * 0.28); put(G, X + i, yy, RGB.l); }
  for (let i = 0; i < 18; i++) put(I, X - 44 - i, GROUND - 1 - Math.round(hash2(i, 1, 9) * 2), R.ASH[1]); }
function burntWagon(I, X) { box(I, X, GROUND - 30, 64, 5, R.ASH[2]); box(I, X, GROUND - 30, 64, 1, R.ASH[4]);   // tipped on its side: bed, bare hoops, one wheel up
  for (let k = 0; k < 5; k++) for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI, hx = X + 6 + k * 13; put(I, hx + Math.cos(t) * 6, GROUND - 30 - Math.sin(t) * 16, R.ASH[1]); }
  for (const [cx, cy, r] of [[X + 14, GROUND - 13, 12], [X + 50, GROUND - 13, 10]]) { for (let a = 0; a < 96; a++) { const t = a / 96 * TAU; put(I, cx + Math.cos(t) * r, cy + Math.sin(t) * r, R.ASH[1]); put(I, cx + Math.cos(t) * (r - 1), cy + Math.sin(t) * (r - 1), R.ASH[2]); }
    for (let a = 0; a < 7; a++) { const t = a / 7 * TAU + 0.3; for (let q = 1; q < r; q++) put(I, cx + Math.cos(t) * q, cy + Math.sin(t) * q, R.ASH[2]); } } }
const DOOM_FIRES = [[262, 14], [300, 9], [560, 7], [905, 12], [1180, 8], [1290, 11], [40, 6], [740, 10]];
function paintDoomPlay(T, G) { const I = img(PW, H), GR = R.ASH;
  for (let x = 0; x < PW; x++) for (let y = GROUND; y < H; y++) { const d = y - GROUND, nz = Math.round(vn(x / 16, 5, 96) * 3), band = Math.floor((d + nz) / 6), edge = (d + nz) % 6;
    let c = GR[Math.max(2, 7 - (band % 3) - (y >= BED ? 4 : 0) + (edge === 0 ? 1 : edge === 5 ? -1 : 0))];
    if (d < 2) c = GR[d ? 7 : 8]; else if (hash2(x >> 1, y >> 1, 8) < 0.05) c = R.ASH[2]; else if (hash2(x, y, 81) < 0.012) c = R.FIRE[6];
    put(I, x, y, c); }
  ruin(I, G, SX); wreckSaucer(I, G, 905); burntWagon(I, 1240); jalopy(I, G, T, 1128, 'burnt');
  for (const [x, h, s] of [[120, 58, 1], [470, 70, 2], [640, 46, 3], [1080, 64, 4], [1420, 52, 5]]) charTree(I, x, h, s);
  for (const x of [700, 1000, 1360]) { for (let i = -14; i <= 14; i++) { const rim = Math.round(Math.sqrt(Math.max(0, 1 - i * i / 196)) * 4); for (let j = 0; j < rim; j++) put(I, x + i, GROUND - j, j === rim - 1 ? R.ASH[5] : R.ASH[3]); } }
  for (let k = 0; k < 6; k++) { const x = 380 + k * 22; box(I, x, GROUND - 22 + (k % 3) * 4, 3, 22 - (k % 3) * 4, R.ASH[1]); if (k < 4 && k !== 2) lnI(I, x + 2, GROUND - 17 + (k & 1) * 6, x + 21, GROUND - 13 + (k & 1) * 3, 1, R.ASH[2]); }
  skull(I, 560, GROUND); skull(I, 1120, GROUND);
  for (const [x, s] of DOOM_FIRES) for (let i = -s; i <= s; i++) for (let j = 0; j < 2; j++) if (hash2(x + i, j, 3) < 0.7) put(G, x + i, GROUND - 1 - j, R.FIRE[6 + (hash2(i, j, x) < 0.5 ? 2 : 0)]);
  return I; }
function paintDoomFore() { const I = img(PW, H);
  for (let k = 0; k < 40; k++) { const x = Math.floor(hash2(k, 1, 93) * PW), y = H - 1 - Math.floor(hash2(k, 2, 93) * 8), kind = hash2(k, 3, 93);
    if (kind < 0.45) for (let i = -4; i <= 4; i++) for (let j = 0; j < 4 - Math.abs(i) / 1.4; j++) put(I, x + i, y - j, R.ASH[j > 1 ? 3 : 1]);
    else if (kind < 0.75) for (let i = 0; i < 6; i++) { const hgt = 3 + ((i * 5 + k) % 4); for (let j = 0; j < hgt; j++) put(I, x + i + Math.round(j * (i - 3) / 6), y - j, R.ASH[j > 2 ? 0 : 1]); }
    else { box(I, x, y - 3, 9, 3, R.ASH[2]); box(I, x + 2, y - 4, 5, 1, R.ASH[4]); put(I, x + 4, y - 1, R.FIRE[7]); } }
  return I; }
function doomScene(tod) { const T = TOD[tod], G = img(PW, H), t = T.tint.map((v, k) => v * DOOM_TINT[k]), fog = [110, 46, 34].map(v => v * (T.night ? 0.6 : 1));
  return { sky: paintDoomSky(T), far: bake(paintDoomFar(), fog, 0.45, t), mesas: bake(paintDoomMid(), fog, 0.28, t), flats: bake(paintDoomFlats(), fog, 0.12, t),
    play: bake(paintDoomPlay(T, G), null, 0, t), glow: bake(G, null, 0, [1, 1, 1]), fore: bake(paintDoomFore(), null, 0, t.map(v => v * 0.8)), T: { ...T, fog, sun: [300, 64, 14], moon: null, doom: true } }; }
const sceneCache = {};
/* v18: every trail prop, one card each for the gallery. A painter draws it on its own; a span crops it out of its place's trail, where it is drawn inline */
const PROPS = [
  ['Saloon', 'Town', 'town', [SX - 8, SX + 90]], ['Hitching rail', 'Town', 'town', [SX + 96, SX + 137]], ['Water tower and barrels', 'Town and railroad', null, I => { tower(I, 160); barrels(I, 224); }],
  ['Covered wagon', 'Town, railroad, desert', null, I => wagon(I, 160)], ['Signpost', 'Town, railroad, desert, canyon, snow', null, I => signpost(I, 160)], ['Fence', 'Town and railroad', null, I => fence(I, 160, 3)],
  ['Cattle skull', 'Every trail', null, I => skull(I, 160, GROUND)], ['Jalopy, faded teal', 'Town', null, (I, G, T) => jalopy(I, G, T, 160, 'teal')], ['Jalopy, all rust', 'Desert', null, (I, G, T) => jalopy(I, G, T, 160, 'rust')],
  ['Depot', 'Railroad', 'rail', [184, 336]], ['Telegraph pole', 'Railroad', 'rail', [672, 728]],
  ['Saguaro', 'Desert and town', null, I => saguaro(I, 160, 62)], ['Prickly pear', 'Desert and canyon', null, I => pear(I, 160)], ['Barrel cactus', 'Desert', null, I => barrelCactus(I, 160)],
  ['Boulders', 'Desert, canyon, town', null, I => { boulder(I, 160, 5, R.ROCK); boulder(I, 170, 3, R.ROCK); boulder(I, 152, 2, R.ROCK); }],
  ['Stone arch', 'Canyon', 'canyon', [582, 724]], ['Hoodoo', 'Canyon', null, I => bigHoodoo(I, 160, 54, R.ROCK, GROUND)], ['Dead tree', 'Canyon', 'canyon', [284, 318]],
  ['Log cabin and woodpile', 'Snow', 'snow', [246, 359]], ['Pine', 'Snow', null, I => pine(I, 160, 62)], ['Snowy fence', 'Snow', null, I => fence(I, 160, 3, true)],
  ['Ruined saloon', 'Armageddon', null, (I, G) => ruin(I, G, 160)], ['Downed saucer', 'Armageddon', null, (I, G) => wreckSaucer(I, G, 200)], ['Burnt wagon', 'Armageddon', null, I => burntWagon(I, 160)],
  ['Charred tree', 'Armageddon', null, I => charTree(I, 160, 62, 2)], ['Jalopy, burnt out', 'Armageddon', null, (I, G, T) => jalopy(I, G, T, 160, 'burnt')],
  ['Sunken clanker', 'Slime bog', null, (I, G) => hulk(I, G, 240)], ['Leaking drums', 'Slime bog', null, (I, G) => toxicBarrels(I, G, 160)], ['Ribcage', 'Slime bog', null, (I, G) => ribcage(I, G, 200)],
  ['Slug eggs', 'Slime bog', null, (I, G) => eggSacs(I, G, 160, 1)], ['Bog sign', 'Slime bog', null, I => bogSign(I, 160)], ['Mossy dead tree', 'Slime bog', null, I => deadTree(I, 160, GROUND - 1, 78, 1, R.MUD[2], R.SLIME[3])],
  ['Jalopy, slimed', 'Slime bog', null, (I, G, T) => jalopy(I, G, T, 160, 'slime')],
].map(([name, where, place, how]) => ({ name, where, place, paint: typeof how === 'function' ? how : null, span: Array.isArray(how) ? how : null }));
const propRaw = {}, propCache = {};
function propArt(i, tod) { const key = i + '|' + tod; if (propCache[key]) return propCache[key];
  const p = PROPS[i], T = TOD[tod]; let I, G, x0 = 0, x1, y1;
  if (p.paint) { I = img(480, H); G = img(480, H); p.paint(I, G, T, 160); x1 = 480; y1 = GROUND + 4; }
  else { const k = p.place + '|' + tod; if (!propRaw[k]) { const g = img(PW, H); propRaw[k] = { I: paintPlay(p.place, T, g), G: g }; } ({ I, G } = propRaw[k]); [x0, x1] = p.span; y1 = GROUND; }
  let a = 1e9, b = -1, c = 1e9, d = -1;
  for (let y = 0; y < y1; y++) for (let x = x0; x < x1; x++) { const j = (y * I.w + x) * 4; if (I.d[j + 3] || G.d[j + 3]) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } }
  if (b < 0) return propCache[key] = { cv: bake(img(4, 4), null, 0, [1, 1, 1]), glow: null };
  const w = b - a + 1, h = d - c + 1, A = img(w, h), B = img(w, h); let lit = false;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = ((c + y) * I.w + a + x) * 4, o = (y * w + x) * 4; for (let q = 0; q < 4; q++) { A.d[o + q] = I.d[j + q]; B.d[o + q] = G.d[j + q]; } if (G.d[j + 3]) lit = true; }
  return propCache[key] = { cv: bake(A, null, 0, T.tint), glow: lit ? bake(B, null, 0, [1, 1, 1]) : null }; }
function sceneFor(pl, tod) {
  const key = pl + '|' + tod; if (sceneCache[key]) return sceneCache[key];
  if (pl === 'doom') return sceneCache[key] = doomScene(tod);
  const T = TOD[tod], G = img(PW, H), t = T.tint;
  return sceneCache[key] = { sky: paintSky(T), far: bake(paintFar(pl), T.fog, 0.55, t), mesas: bake(paintMid(pl), T.fog, 0.32, t), flats: bake(paintFlats(pl), T.fog, 0.14, t),
    play: bake(paintPlay(pl, T, G), null, 0, t), glow: bake(G, null, 0, [1, 1, 1]), fore: bake(paintFore(pl), null, 0, t.map(v => v * 0.8)), T };
}
/* a little freight train for the railroad, on the flats */
function trainCanvas(T) { const g = PX(110, 18); g.ox = 0;
  rect(g, 0, 6, 26, 9, 'h'); rect(g, 2, 2, 8, 5, 'h'); rect(g, 2, 2, 8, 1, 'r'); rect(g, 18, 0, 4, 6, 'h'); rect(g, 17, 0, 6, 1, 'z'); rect(g, 0, 8, 26, 1, 'r'); set(g, 25, 9, 'y'); set(g, 4, 4, 'y');
  for (const wx of [3, 9, 15, 21]) { rect(g, wx, 15, 3, 2, 'z'); set(g, wx + 1, 15, 'u'); }
  for (let c = 0; c < 3; c++) { const x0 = 28 + c * 27; rect(g, x0, 5, 25, 10, c === 1 ? 'b' : 'x'); rect(g, x0, 5, 25, 1, c === 1 ? 'i' : 'p'); for (let x = x0 + 3; x < x0 + 24; x += 5) rect(g, x, 7, 1, 6, 'a');
    for (const wx of [x0 + 3, x0 + 19]) { rect(g, wx, 15, 3, 2, 'z'); } }
  const rows = outline(g), cv = document.createElement('canvas'); cv.width = 110; cv.height = 18; const cx = cv.getContext('2d'), id = cx.createImageData(110, 18);
  rows.forEach((r, y) => r.forEach((ch, x) => { if (ch === '.') return; const i = (y * 110 + x) * 4, c = (ch === 'y' && T.night) ? RGB.w : RGB[ch].map((v, k) => v * T.tint[k] * 0.9); id.data.set([c[0], c[1], c[2], 255], i); }));
  cx.putImageData(id, 0, 0); return cv; }
/* the game's own tumbleweed frames */
const TUMBLE_R = [["..kbk.b.", ".b.k.bk.", "kb.bbk.b", "b.kbbkbk", ".bk.b.bk", "k.bbk..b", ".bk.b.b.", "..bkb..."],
  ["...bkb..", ".b.b.kb.", "b..kbb.k", "kbkbbk.b", "b.kbbkb.", "b.kbb.bk", ".kb.k.b.", "..b.kb.."]];
/* storm clouds for rain, one band across the sky */
const cloudCache = {};
function cloudsFor(tod) { if (cloudCache[tod]) return cloudCache[tod]; const T = TOD[tod], I = img(TW, 90), dark = T.night ? R.NITE : R.STEEL;
  for (let x = 0; x < TW; x++) { const base = 26 + Math.round(vn(x / 40, 17, 29) * 30 + vn(x / 11, 18, 105) * 8);
    for (let y = 0; y < base; y++) put(I, x, y, dark[y > base - 3 ? (T.night ? 3 : 3) : y > base - 9 ? 2 : 1]); }
  return cloudCache[tod] = bake(I, null, 0, T.night ? [1, 1, 1] : T.tint); }
const tumbleCache = {};
function tumbleFor(tod) { if (tumbleCache[tod]) return tumbleCache[tod]; const t = TOD[tod].tint;
  return tumbleCache[tod] = TUMBLE_R.map(rows => { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 8; const cx = cv.getContext('2d'), id = cx.createImageData(8, 8);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; id.data.set([...RGB[ch].map((v, k) => v * t[k]), 255], (y * 8 + x) * 4); })); cx.putImageData(id, 0, 0); return cv; }); }

/* small moving life: birds (two wing frames) and a distant rider (two leg frames) */
const lifeCache = {};
function lifeFor(tod) { if (lifeCache[tod]) return lifeCache[tod]; const T = TOD[tod], mk = (rows, cmap) => { const h = rows.length, w = rows[0].length, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), id = cx.createImageData(w, h); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; const c = cmap[ch]; id.data.set([...c.map((v, k) => v * T.tint[k]), 255], (y * w + x) * 4); })); cx.putImageData(id, 0, 0); return cv; };
  const dark = { k: RGB.k, m: RGB.m, r: RGB.r }, far = { k: RGB.z, m: RGB.z, r: RGB.z };
  return lifeCache[tod] = { bird: [mk(['k.......k', '.k.....k.', '..kkmkk..'], dark), mk(['.........', 'kkk...kkk', '...kmk...'], dark), mk(['...kmk...', '.kk...kk.', 'k.......k'], dark)],
    rider: [mk(['...k......', '..kkk.....', '...k......', '..kk....kk', '.kkkkkkkk.', 'k.kkkkkk..', '..k.k.k.k.'], far), mk(['...k......', '..kkk.....', '...k......', '..kk....kk', '.kkkkkkkk.', 'k.kkkkkk..', '...kk..kk.'], far)] }; }
/* ---- v17 Slime bog: a rotten swamp in the clankers' greens, rust and ooze everywhere ---- */
R.SLIME = ramp([0x050f08, 0x0c2412, 0x16401c, 0x22662a, 0x34aa46, 0x60e65c, 0xbaff96, 0xf0ffe0], 12);
R.MUD = ramp([0x0a0a07, 0x1a1a10, 0x2c2c1a, 0x403e24, 0x58532e, 0x726a3c, 0x8e8650], 12);
R.RUST = ramp([0x160a08, 0x3a1a10, 0x6a3018, 0x9a4a22, 0xc06a32, 0xe09a5e], 10);
R.PAINT = ramp([0x0c1618, 0x1a3234, 0x2c4e4c, 0x426e68, 0x62968a, 0x96c2b0], 10);
/* v18: a 1930s jalopy left on the trail, facing right, 84 wide. kind: teal (faded paint, rust coming through), rust, slime (sunk and slimed over), burnt */
function jalopy(I, G, T, X, kind) {
  const P = kind === 'rust' ? R.RUST : kind === 'burnt' ? R.ASH : kind === 'slime' ? R.MUD : R.PAINT, RU = kind === 'burnt' ? R.ASH : R.RUST, sink = kind === 'slime' ? 3 : 0, gy = GROUND + sink, S = R.STEEL;
  const WH = [[16, 8], [66, 8]], top = x => x < 2 ? -1 : x < 12 ? 21 + (x - 2) * 0.9 : x < 15 ? 30 + (x - 12) * 1.7 : x < 17 || x > 44 ? 35 : x < 46 ? 36 : x < 50 ? 36 - (x - 46) * 2.5 : x < 77 ? 27 - (x - 50) * 0.08 : x <= 80 ? 25 : -1;
  const well = (x, h) => WH.some(([cx, r]) => (x - cx) ** 2 + (h - r) ** 2 < (r + 2) ** 2 && h < r + 3);
  const rusty = (x, h) => { const n = fbm((X + x) / 6, h / 5, 91); return kind === 'rust' || kind === 'burnt' ? (n > 0.62 ? 2 : 1) : n > 0.72 ? 2 : n > 0.58 ? 1 : 0; };
  const col = (x, h, c) => { const r = rusty(x, h); return r === 2 ? RU[1] : r === 1 && kind !== 'rust' && kind !== 'burnt' ? RU[h % 7 === 0 ? 3 : 5] : c; };
  /* the spare on the back, then the body */
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const d = a * a + b * b; if (d > 36) continue; put(I, X + 1 + a, gy - 20 + b, d < 5 ? S[kind === 'burnt' ? 1 : 4] : d < 12 ? S[2] : kind === 'burnt' ? R.ASH[1] : [24, 22, 24]); }
  for (let x = 2; x <= 80; x++) { const t = top(x); for (let h = 11; h <= t; h++) { if (well(x, h)) continue;
    let c = t - h < 1 ? P[8] : t - h < 2 ? P[7] : h < 14 ? P[3] : h < 16 && x > 20 && x < 54 ? P[4] : P[5];
    if (x >= 50 && x < 76 && h > 16 && h < 23 && (x - 52) % 4 === 0) c = P[3];   // hood louvres
    if (x === 30 || x === 46) c = P[2];   // door seams
    put(I, X + x, gy - h, col(x, h, c)); } }
  /* windows: dark glass with a glint, a pillar between, the windshield raked back */
  for (let x = 16; x <= 48; x++) for (let h = 27; h <= 34; h++) { if (x === 30 || x === 31) continue; if (x > 44 && h > 36 - (x - 44) * 2.5) continue;
    put(I, X + x, gy - h, (x + h) % 9 === 0 && h > 29 ? S[5] : kind === 'burnt' ? R.ASH[0] : S[1]); }
  put(I, X + 36, gy - 21, S[5]); put(I, X + 37, gy - 21, S[4]);   // door handle
  /* fenders arcing over the wheels, the front one sweeping back to the running board */
  for (const [cx, r] of WH) for (let a = 0; a <= 64; a++) { const th = Math.PI * a / 64; for (const rr of [r + 2, r + 3, r + 4]) { const x = cx + Math.cos(th) * rr, h = r + Math.sin(th) * rr; if (h < 10) continue; put(I, X + x, gy - h, col(Math.round(x), Math.round(h), rr === r + 4 ? P[7] : rr === r + 3 ? P[5] : P[3])); } }
  for (let x = 24; x <= 56; x++) { put(I, X + x, gy - 10, P[6]); put(I, X + x, gy - 9, P[2]); }   // running board
  for (let x = 54; x <= 58; x++) put(I, X + x, gy - 11 - Math.round((58 - x) * 0.5), P[5]);
  /* the grille, the bumper, the headlamp on its bracket */
  for (let h = 12; h <= 26; h++) for (let x = 77; x <= 81; x++) put(I, X + x, gy - h, x === 81 || h === 26 ? S[3] : (x & 1) ? S[kind === 'burnt' ? 1 : 4] : S[1]);
  box(I, X + 79, gy - 12, 5, 2, S[kind === 'burnt' ? 2 : 5]); box(I, X - 2, gy - 12, 5, 2, S[kind === 'burnt' ? 2 : 4]);
  const lit = T.night && kind !== 'burnt';
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= 5) put(I, X + 74 + a, gy - 24 + b, a * a + b * b <= 2 ? (lit ? [255, 236, 170] : S[kind === 'burnt' ? 1 : 5]) : S[2]);
  put(I, X + 74, gy - 21, S[2]);
  if (lit) for (let a = -4; a <= 4; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b * 2 < 18) put(G, X + 74 + a, gy - 24 + b, a * a + b * b < 4 ? [255, 236, 170] : [200, 150, 70]);   // one lamp still works
  /* wheels: flat tyres, spokes, hubcaps */
  for (const [cx, r] of WH) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const d = Math.hypot(a, b); if (d > r + 0.4) continue; const h = r - b; if (h < 0) continue;
    const flat = b > r - 2 ? 1 : 0; put(I, X + cx + a, gy - Math.max(0, h) + flat, d > r - 2.5 ? (kind === 'burnt' ? R.ASH[1] : [24, 22, 24]) : d < 2.2 ? S[kind === 'burnt' ? 2 : 5] : (Math.round(Math.atan2(b, a) / TAU * 12) % 2 ? P[2] : kind === 'burnt' ? R.ASH[2] : S[2])); }
  if (kind === 'slime') { for (let x = 4; x <= 80; x += 3) { const n = Math.floor(fbm(x / 5, 2, 17) * 7); for (let j = 0; j < n; j++) put(I, X + x, gy - top(x) + j, R.SLIME[j < 2 ? 6 : 4]); }   // slime poured over the roof, running down
    for (let x = -6; x <= 90; x++) { const rim = Math.max(0, 4 - Math.abs(x - 42) / 14 + fbm(x / 4, 1, 23) * 3 - 1.5); for (let j = 0; j < rim + 2; j++) put(I, X + x, GROUND - j, j === Math.floor(rim + 1) ? R.SLIME[6] : R.SLIME[4]); if (hash2(x, 4, 9) < 0.3) put(G, X + x, GROUND - 1, R.SLIME[9]); } }
  if (kind === 'burnt') for (let i = 0; i < 18; i++) { const x = 14 + Math.floor(hash2(i, 1, 41) * 60), h = 12 + Math.floor(hash2(i, 2, 41) * 20); if (h <= top(x)) put(I, X + x, gy - h, R.ASH[0]); }
}
PLACES.bog = { name: 'Slime bog', ground: R.MUD };
Object.assign(FONT, { B: ['110', '101', '110', '101', '110'], G: ['111', '100', '101', '101', '111'], M: ['101', '111', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], E: ['111', '100', '110', '100', '111'], ' ': ['000', '000', '000', '000', '000'] });
const BOGSKY = { day: [0x16302a, 0x24483a, 0x3c6a44, 0x6a8e4c, 0xa6ae5e, 0xd4cc84], sundown: [0x1c1c30, 0x34303c, 0x5a4a3c, 0x9a6e3a, 0xd09446, 0xeec478],
  dusk: [0x0e0a1e, 0x1c1430, 0x2c2a3c, 0x3c4c3c, 0x5a7448, 0x7a9a52], night: [0x030605, 0x08120c, 0x0e1e14, 0x14301c, 0x1e4228, 0x2c5632] };
const BOG_TINT = [0.9, 1, 0.84];
const bogFog = tod => ramp(BOGSKY[tod], 12)[8];
function paintBogSky(T, tod) { const I = img(W, H), band = ramp(BOGSKY[tod], 12);
  for (let y = 0; y < HOR + 8; y++) { const u = y / (HOR + 8); for (let x = 0; x < W; x++) { const n = fbm(x / 56, y / 18, 91), sw = fbm(x / 40 + y / 70, y / 12, 97);
    let i = Math.floor(Math.pow(u, 1.25) * 11.4 + (n - 0.5) * 2.2); if (sw > 0.64 && u > 0.15) i += 2; else if (sw > 0.58 && u > 0.15) i += (x + y) & 1; put(I, x, y, band[Math.max(0, Math.min(11, i))]); } }
  const orb = (cx, cy, r, c, dark, hazeCut) => { for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 3; x <= r + 3; x++) { const d = Math.sqrt(x * x + y * y);
      if (hazeCut && fbm((cx + x) / 40 + (cy + y) / 70, (cy + y) / 12, 97) > 0.62) continue;
      if (d <= r) put(I, cx + x, cy + y, dark && fbm(x / 3 + 9, y / 3, 5) > 0.62 ? dark : c); else if (d <= r + 3 && (x + y) & 1) put(I, cx + x, cy + y, c.map((v, k) => (v + band[9][k]) / 2)); } };
  if (tod === 'day') orb(300, 40, 10, [236, 240, 190], null, true);
  else if (tod === 'sundown') orb(290, 100, 18, [250, 190, 90], null, true);
  else orb(80, 34, tod === 'night' ? 8 : 7, [176, 232, 150], [118, 172, 104], false);
  if (T.night) for (let i = 0; i < 46; i++) put(I, Math.floor(hash2(i, 1, 41) * W), Math.floor(hash2(i, 2, 41) * 70), i % 5 ? [70, 110, 80] : [150, 210, 160]);
  for (let i = 0; i < 40; i++) { const x = Math.floor(hash2(i, 3, 43) * W), y = 30 + Math.floor(hash2(i, 4, 43) * 90); put(I, x, y, band[11].map(v => Math.min(255, v + 20))); }   // spores hanging in the haze
  return bake(I, null, 0, [1, 1, 1]); }
function deadTree(I, X, base, h, seed, c, moss) {   // a gnarled dead tree, branches clawing up, moss hanging off them
  for (let y = 0; y < h; y++) { const w = y > h - 5 ? 3 + (h - y < 3 ? 1 : 0) : 2, lean = Math.round(Math.sin(y / h * 3 + seed) * 2); for (let i = 0; i < w; i++) put(I, X + lean + i - 1, base - y, c); }
  for (let b = 0; b < 4; b++) { const by = base - Math.floor(h * (0.45 + b * 0.14)), dir = (b + seed) % 2 ? 1 : -1, l = 6 + Math.floor(hash2(b, seed, 7) * 10), lean = Math.round(Math.sin((base - by) / h * 3 + seed) * 2);
    for (let i = 0; i < l; i++) { const px = X + lean + dir * (i + 1), py = by - Math.floor(i * (0.55 + hash2(b, seed, 8) * 0.5)); put(I, px, py, c);
      if (moss && i > 1 && hash2(i, b, seed) < 0.4) { const len = 2 + Math.floor(hash2(i, b + 3, seed) * 7); for (let j = 1; j <= len; j++) put(I, px, py + j, moss); } } } }
function refinery(I, X, base, k) {   // a rusted works on the skyline, its stacks venting green smoke
  const c = R.MUD[2], d = R.MUD[1];
  for (const [dx, w, h] of [[0, 9, 34 + k * 6], [12, 14, 22], [28, 6, 44], [36, 18, 16], [56, 5, 30]]) { box(I, X + dx, base - h, w, h, c); for (let y = base - h + 3; y < base; y += 5) box(I, X + dx, y, w, 1, d); }
  for (let y = -7; y <= 7; y++) for (let x = -9; x <= 9; x++) if (x * x / 81 + y * y / 49 <= 1) put(I, X + 46 + x, base - 20 + y, y < -4 ? R.MUD[3] : c);   // a round tank
  for (const sx of [X + 30, X + 58]) { put(I, sx, base - 46, R.SLIME[7]); put(I, sx + 1, base - 46, R.SLIME[6]);
    for (let y = 8; y < 70; y++) { const u = y / 70, w = 1 + Math.round(u * 9 + vn(y / 7, sx, 64) * 3), c0 = sx + Math.round(Math.sin(y / 11 + sx) * 3 + u * 16);
      for (let i = -w; i <= w; i++) if (hash2(i + c0, y, sx) < 0.9 - u * 0.5) put(I, c0 + i, base - 46 - y, R.SLIME[i > w * 0.3 ? 3 : 2]); } } }
function paintBogFar() { const I = img(TW, H);
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 8 - vn(x / 46, 13, 25) * 18 - vn(x / 13, 14, 89) * 4); for (let y = top; y < HOR + 2; y++) put(I, x, y, R.MUD[y === top ? 3 : 1]); }
  for (let k = 0; k < 22; k++) { const x = Math.floor(hash2(k, 1, 31) * TW), top = Math.round(HOR - 8 - vn(x / 46, 13, 25) * 18 - vn(x / 13, 14, 89) * 4); deadTree(I, x, top + 2, 9 + Math.floor(hash2(k, 2, 31) * 12), k, R.MUD[1], null); }
  refinery(I, 300, HOR - 6, 0); refinery(I, 860, HOR - 4, 1);
  return I; }
function mushroom(I, X, base, h, cw, seed) {   // a giant toadstool: pale stalk, a slimy cap with glowing spots
  for (let y = 0; y < h; y++) { const w = 2 + Math.round((1 - y / h) * 2); for (let i = -w; i <= w; i++) put(I, X + i, base - y, R.MUD[i > w - 2 ? 6 : i < -w + 1 ? 3 : 5]); }
  const ch = Math.max(5, Math.round(cw * 0.38)); for (let y = -ch; y <= 2; y++) for (let x = -cw; x <= cw; x++) { const e = x * x / (cw * cw) + (y * y) / (ch * ch); if (e > 1 || (y > 0 && e > 0.6)) continue;
    const spot = fbm((x + seed * 40) / 3, y / 2.2, 61) > 0.66 && y < -1, c = y >= 1 ? R.MUD[2] : spot ? R.SLIME[9] : R.SLIME[y < -ch * 0.55 ? 6 : x > cw * 0.45 ? 3 : 4]; put(I, X + x, base - h + y, c); } }
function willow(I, X, base, h, seed) { deadTree(I, X, base, h, seed, R.MUD[2], R.SLIME[3]);
  for (let i = -16; i <= 16; i += 2) { const len = 10 + Math.floor(hash2(i, seed, 9) * 18), top = base - h + 4 + Math.abs(i) / 2; for (let j = 0; j < len; j++) put(I, X + i + Math.round(Math.sin(j / 5 + i) * 0.7), top + j, j > len - 3 ? R.SLIME[2] : R.SLIME[3]); } }
function paintBogMid() { const I = img(TW, H);
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 4 - vn(x / 30, 21, 38) * 12); for (let y = top; y < HOR + 4; y++) put(I, x, y, y - top < 1 ? R.SLIME[4] : y - top < 2 && hash2(x, 1, 3) < 0.6 ? R.SLIME[3] : R.MUD[(x + y) % 7 === 0 ? 4 : 3]); }
  for (const [x, h, cw] of [[140, 34, 14], [158, 22, 9], [520, 44, 18], [905, 30, 12], [925, 18, 7], [1080, 38, 15]]) mushroom(I, x, HOR + 2, h, cw, x);
  for (const [x, h] of [[330, 46], [700, 54], [1010, 40]]) willow(I, x, HOR + 2, h, x % 7);
  return I; }
function paintBogFlats() { const I = img(TW, H);
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 1 - vn(x / 18, 33, 64) * 3);
    for (let y = top; y < GROUND + 10; y++) { const d = y - HOR, pool = fbm(x / 40, d / 6, 51, TW / 40) > 0.55 && d > 2, edge = pool && fbm(x / 40, (d - 1) / 6, 51, TW / 40) <= 0.55;
      let c; if (pool) c = edge ? R.SLIME[6] : (y + Math.floor(x / 9)) % 5 === 0 && hash2(x >> 2, y, 4) < 0.6 ? R.SLIME[5] : R.SLIME[(d >> 3) % 2 ? 3 : 2];
      else c = R.MUD[y < HOR + 2 ? 6 : hash2(x >> 1, y, 7) < 0.06 ? 3 : (y - HOR) % 7 === 3 && hash2(x >> 3, y, 2) < 0.4 ? 7 : 6];
      if (!pool && hash2(x, y, 19) < 0.02) c = R.SLIME[4]; put(I, x, y, c); } }
  for (let k = 0; k < 60; k++) { const x = Math.floor(hash2(k, 1, 71) * TW), y = HOR + 6 + Math.floor(hash2(k, 2, 71) * (GROUND - HOR - 8)), n = 3 + (k % 4);   // reeds and cattails
    for (let i = 0; i < n; i++) { const h = 3 + Math.floor(hash2(k, i, 72) * (4 + (y - HOR) / 10)); for (let j = 0; j < h; j++) put(I, x + i * 2 - n + Math.round(j * (i - n / 2) / 10), y - j, R.SLIME[j > h - 2 ? 4 : 2]); if (i % 2 === 0) { put(I, x + i * 2 - n, y - h, R.MUD[2]); put(I, x + i * 2 - n, y - h - 1, R.MUD[2]); } } }
  return I; }
function hulk(I, G, X) {   // a dead clanker the size of a barn, sunk to the ribs, one arm still reaching up
  const base = GROUND + 2, RU = R.RUST;
  for (let y = -36; y <= 0; y++) for (let x = -46; x <= 46; x++) { if (x * x / 2116 + y * y / 1296 > 1) continue; const yy = base + y; if (yy >= GROUND) continue;
    const rib = (x + 46) % 11 < 2, rv = (y + 36) % 9 === 4 && (x + 46) % 11 === 6, hole = fbm(x / 7, y / 6, 33) > 0.7;
    if (hole) { put(I, X + x, yy, RU[0]); continue; }
    put(I, X + x, yy, rv ? RU[8] : rib ? RU[2] : RU[x > 26 ? 6 : x < -30 ? 3 : y < -28 ? 7 : 5]); }
  for (let y = -16; y <= 0; y++) for (let x = -14; x <= 14; x++) if (x * x / 196 + y * y / 256 <= 1) put(I, X - 50 + x, GROUND - 18 + y, y < -12 ? RU[7] : x > 8 ? RU[6] : RU[4]);   // the head, slumped
  for (let y = -5; y <= 0; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y * 2 < 20) put(G, X - 46 + x, GROUND - 24 + y, x * x + y * y < 5 ? R.SLIME[11] : R.SLIME[7]);   // its eye still burns
  box(I, X - 58, GROUND - 14, 12, 2, RU[1]); for (let i = 0; i < 4; i++) box(I, X - 57 + i * 3, GROUND - 13, 1, 3, RU[8]);   // jaw and teeth
  lnI(I, X + 30, GROUND - 30, X + 44, GROUND - 62, 4, RU[4]); lnI(I, X + 44, GROUND - 62, X + 36, GROUND - 84, 3, RU[5]);   // the reaching arm
  for (const [fx, fy] of [[-5, -4], [0, -6], [5, -3]]) lnI(I, X + 36, GROUND - 84, X + 36 + fx, GROUND - 84 + fy, 1, RU[3]);
  for (let k = 0; k < 18; k++) { const x = X - 44 + Math.floor(hash2(k, 1, 17) * 88), top = base - Math.round(Math.sqrt(Math.max(0, 1 - ((x - X) / 46) ** 2)) * 36), len = 4 + Math.floor(hash2(k, 2, 17) * 14);   // slime oozing down it
    for (let j = 0; j < len && top + j < GROUND; j++) put(I, x, top + j, R.SLIME[j === len - 1 ? 6 : j % 4 === 1 ? 5 : 4]); }
  for (let x = -54; x <= 54; x++) for (let j = 0; j < 3; j++) if (hash2(x, j, 9) < 0.8 - j * 0.2) put(I, X + x, GROUND - 1 - j, R.SLIME[j ? 4 : 3]);
  for (let i = 0; i < 9; i++) put(G, X - 40 + i * 10, GROUND - 2, R.SLIME[9]); }
function toxicBarrels(I, G, X) {   // rusty drums leaking ooze into a glowing pool
  for (let x = -26; x <= 40; x++) { const d = Math.abs(x - 6) / 34; for (let j = 0; j < 3 - Math.round(d * 2); j++) put(j === 0 ? G : I, X + x, GROUND - j, R.SLIME[j === 0 ? 8 : 6]); }
  for (const [bx0, by] of [[X - 18, GROUND - 1], [X - 4, GROUND - 1]]) for (let y = 0; y < 18; y++) for (let x = 0; x < 11; x++) { if ((y === 0 || y === 17) && (x === 0 || x === 10)) continue;
    put(I, bx0 + x, by - y, y === 4 || y === 13 ? R.RUST[1] : R.RUST[x > 7 ? 7 : x < 2 ? 3 : (hash2(x, y, bx0) < 0.15 ? 2 : 5)]); }
  for (let y = -5; y <= 5; y++) for (let x = 0; x < 18; x++) if (y * y < 26) put(I, X + 12 + x, GROUND - 6 + y, x === 0 || x === 17 ? R.RUST[1] : R.RUST[y < -2 ? 7 : y > 2 ? 3 : 5]);   // one on its side, lid off
  for (let y = -4; y <= 4; y++) put(G, X + 30, GROUND - 6 + y, R.SLIME[y * y < 5 ? 8 : 6]);
  for (let x = 30; x < 40; x++) put(G, X + x, GROUND - 2 - Math.round(Math.sin((x - 30) / 3) * 1.5), R.SLIME[7]);
  for (const bx0 of [X - 18, X - 4]) { for (let j = 0; j < 7; j++) put(G, bx0 + 3, GROUND - 18 + j, R.SLIME[j < 2 ? 9 : 7]); box(I, bx0 + 2, GROUND - 19, 4, 1, R.SLIME[6]); }
  for (let i = 0; i < 3; i++) { const sx = X - 15 + i * 6; for (let j = 0; j < 5; j++) put(I, sx, GROUND - 25 - j * 2, R.MUD[3]); } }   // a skull-and-bones stencil is too small at this size; fumes instead
function ribcage(I, G, X) {   // the bones of something huge, slimed over
  const bone = R.SAND[10], bd = R.SAND[7];
  for (let x = -40; x <= 40; x++) { const y = GROUND - 4 - Math.round(Math.sin((x + 40) / 80 * Math.PI) * 4); put(I, X + x, y, bone); put(I, X + x, y + 1, bd); }
  for (let k = 0; k < 7; k++) { const rx = X - 33 + k * 11, h = 22 + Math.round(Math.sin(k / 6 * Math.PI) * 14);
    for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 0.95, px = rx + Math.round(Math.sin(t) * 7), py = GROUND - 4 - Math.round((1 - Math.cos(t)) / 2 * h); put(I, px, py, bone); put(I, px + 1, py, bd);
      if (hash2(a, k, 5) < 0.12) for (let j = 1; j < 4; j++) put(I, px, py + j, R.SLIME[5]); } }
  for (let x = -44; x <= 44; x++) if (hash2(x, 2, 6) < 0.5) put(G, X + x, GROUND - 1, R.SLIME[7]); }
function eggSacs(I, G, X, seed) {   // slug eggs: glossy green bulbs with something curled up in each
  for (let k = 0; k < 7; k++) { const r = 3 + Math.floor(hash2(k, seed, 1) * 4), cx = X + Math.floor((k - 3) * 7 + hash2(k, seed, 2) * 4), cy = GROUND - r - (k % 3 === 1 ? 2 : 0);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (d > r * r) continue;
      const c = d > (r - 1) * (r - 1) ? R.SLIME[3] : x < -r / 3 && y < -r / 3 ? R.SLIME[10] : R.SLIME[d < (r / 2) * (r / 2) ? 7 : 5]; put(d < (r / 2) * (r / 2) || (x < -r / 3 && y < -r / 3) ? G : I, cx + x, cy + y, c); }
    put(I, cx, cy, R.SLIME[1]); put(I, cx + 1, cy, R.SLIME[1]); } }
function bogSign(I, X) { const P = 34; box(I, X, GROUND - P, 3, P, R.WOOD[2]); box(I, X + 2, GROUND - P, 1, P, R.WOOD[1]);
  const w = 'SLIME BOG'.length * 4 + 6; for (let j = 0; j < 9; j++) for (let i = 0; i < w; i++) put(I, X - w / 2 + 1 + i, GROUND - P + 2 + j + Math.round(i * 0.08), j === 0 || j === 8 || i === 0 || i === w - 1 ? R.WOOD[1] : R.WOOD[4]);
  [...'SLIME BOG'].forEach((ch, k) => FONT[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') put(I, X - w / 2 + 4 + k * 4 + i, GROUND - P + 4 + j + Math.round((k * 4 + i) * 0.08), R.SLIME[3]); })));
  for (let j = 0; j < 6; j++) put(I, X - 4, GROUND - P + 11 + j, R.SLIME[j === 5 ? 6 : 4]); }
const BOG_TREES = [[120, 78, 1], [640, 64, 2], [1100, 86, 3], [1420, 58, 4]];
function paintBogPlay(T, G) { const I = img(PW, H), M = R.MUD;
  for (let x = 0; x < PW; x++) for (let y = GROUND; y < H; y++) { const d = y - GROUND, nz = Math.round(vn(x / 14, 6, 110) * 3), band = Math.floor((d + nz) / 6), edge = (d + nz) % 6;
    let c = M[Math.max(2, 7 - (band % 3) - (y >= BED ? 4 : 0) + (edge === 0 ? 1 : edge === 5 ? -1 : 0))];
    const pud = fbm(x / 22, d / 3, 61, PW / 22) > 0.63 && d > 2 && y < BED;
    if (pud) { const top = !(fbm(x / 22, (d - 1) / 3, 61, PW / 22) > 0.63); c = top ? R.SLIME[7] : R.SLIME[(x + d * 3) % 13 === 0 ? 6 : 4]; if (top && hash2(x, y, 3) < 0.3) put(G, x, y, R.SLIME[9]); }
    else if (d < 2) c = d ? M[8] : hash2(x, 0, 12) < 0.35 ? R.SLIME[4] : M[9];
    else if (hash2(x >> 1, y >> 1, 8) < 0.05) c = M[3];
    put(I, x, y, c); }
  for (const [x, h, s] of BOG_TREES) deadTree(I, x, GROUND - 1, h, s, R.MUD[2], R.SLIME[3]);
  for (const [x, h, s] of BOG_TREES) for (let k = 0; k < 4; k++) { const fy = GROUND - 14 - k * Math.floor(h / 6), fx = x + (k % 2 ? 2 : -3); for (let i = 0; i < 5; i++) put(I, fx + (k % 2 ? i : -i), fy - (i > 1 && i < 4 ? 1 : 0), R.SLIME[i === 4 ? 6 : 5]); }   // shelf fungus
  hulk(I, G, SX); toxicBarrels(I, G, 470); bogSign(I, 590); ribcage(I, G, 860); jalopy(I, G, T, 668, 'slime'); eggSacs(I, G, 1240, 1); eggSacs(I, G, 1330, 2);
  for (const x of [380, 760, 1010]) for (let i = -10; i <= 10; i++) { const rim = Math.round(Math.sqrt(Math.max(0, 1 - i * i / 100)) * 5); for (let j = 0; j < rim; j++) put(I, x + i, GROUND - j, j === rim - 1 ? R.SLIME[4] : R.MUD[4]); }   // slime mounds
  return I; }
function paintBogFore() { const I = img(PW, H);
  for (let k = 0; k < 44; k++) { const x = Math.floor(hash2(k, 1, 95) * PW), y = H - 1 - Math.floor(hash2(k, 2, 95) * 6), kind = hash2(k, 3, 95);
    if (kind < 0.5) for (let i = 0; i < 5; i++) { const h = 8 + ((i * 7 + k) % 9); for (let j = 0; j < h; j++) put(I, x + i * 2 + Math.round(j * (i - 2) / 7), y - j, R.SLIME[j > h - 4 && i % 2 === 0 ? 1 : 2]); if (i % 2 === 0) for (let j = 0; j < 3; j++) put(I, x + i * 2 + Math.round(h * (i - 2) / 7), y - h - j, R.MUD[1]); }
    else if (kind < 0.8) for (let i = -5; i <= 5; i++) for (let j = 0; j < 4 - Math.abs(i) / 1.6; j++) put(I, x + i, y - j, j > 1 ? R.SLIME[4] : R.SLIME[2]);
    else for (let i = 0; i < 3; i++) { const r = 1 + (i % 2); for (let a = 0; a < 12; a++) put(I, x + i * 5 + Math.round(Math.cos(a / 12 * TAU) * r), y - 3 - r + Math.round(Math.sin(a / 12 * TAU) * r), R.SLIME[5]); } }
  return I; }
function bogScene(tod) { const T = TOD[tod], G = img(PW, H), t = T.tint.map((v, k) => v * BOG_TINT[k]), fog = bogFog(tod);
  return { sky: paintBogSky(T, tod), far: bake(paintBogFar(), fog, 0.5, t), mesas: bake(paintBogMid(), fog, 0.3, t), flats: bake(paintBogFlats(), fog, 0.12, t),
    play: bake(paintBogPlay(T, G), null, 0, t), glow: bake(G, null, 0, T.night ? [1, 1, 1] : [0.9, 1, 0.9]), fore: bake(paintBogFore(), null, 0, t.map(v => v * 0.75)), T: { ...T, fog, sun: tod === 'day' ? [300, 40, 10] : tod === 'sundown' ? [290, 100, 18] : null, moon: T.night ? [80, 34, 8] : null, bog: true } }; }
{ const sf0 = sceneFor; sceneFor = function (pl, tod) { if (pl !== 'bog') return sf0(pl, tod); const key = pl + '|' + tod; return sceneCache[key] || (sceneCache[key] = bogScene(tod)); }; }

/* ---- v20 Ruined town: a western town burned and shelled flat, smoke over everything ---- */
R.CINDER = ramp([0x080605, 0x171210, 0x2a221d, 0x3e332b, 0x54463a, 0x6a5949, 0x826e5a, 0x9a856e], 12);
R.CHAR = ramp([0x050404, 0x120e0c, 0x231b16, 0x372a22, 0x4d3b2e, 0x65503e, 0x7e6650], 10);
R.BRICK = ramp([0x120706, 0x2c120e, 0x4a2018, 0x682e22, 0x844232, 0x9e5a48], 10);
R.LIME = ramp([0x161412, 0x2e2a26, 0x4a443e, 0x6a625a, 0x8a8278, 0xa49c90], 10);
R.BELL = ramp([0x1a1006, 0x3c2810, 0x664620, 0x8e6a34, 0xb8945a], 8);
PLACES.ruins = { name: 'Ruined town', ground: R.CINDER };
Object.assign(FONT, { B: ['110', '101', '110', '101', '110'], K: ['101', '101', '110', '101', '101'], U: ['101', '101', '101', '101', '111'], R: ['110', '101', '110', '101', '101'], H: ['101', '101', '111', '101', '101'] });
const RUIN_TINT = [0.96, 0.9, 0.84];
const RUIN_SKY = { day: [0x1c1916, 0x2e2823, 0x463b31, 0x62503d, 0x83693f, 0xa48448, 0xbe9c5a], sundown: [0x170e0d, 0x2c1714, 0x4a221a, 0x703020, 0x984424, 0xbc5c2c, 0xd67a3a],
  dusk: [0x07070a, 0x121016, 0x201a1e, 0x342422, 0x4c2c22, 0x6a3622, 0x864422], night: [0x030304, 0x08080a, 0x100e10, 0x1a1414, 0x281a16, 0x3c2016, 0x5a2a16] };
const ruinFog = tod => ({ day: [92, 78, 62], sundown: [104, 56, 38], dusk: [50, 34, 30], night: [30, 20, 16] })[tod];
function paintRuinSky(T, tod) { const I = img(W, H), band = ramp(RUIN_SKY[tod], 12), smoke = (x, y) => fbm(x / 30 + y / 70, y / 11, 37);
  for (let y = 0; y < HOR + 8; y++) { const u = y / (HOR + 8); for (let x = 0; x < W; x++) { const n = fbm(x / 40, y / 16, 31), sm = smoke(x, y);
    let i = Math.floor(u * u * 9.5 + 1 + (n - 0.5) * 2.6); if (sm > 0.6) i -= 3; else if (sm > 0.54) i -= (x + y) & 1 ? 2 : 1;   // rolling black smoke
    put(I, x, y, band[Math.max(0, Math.min(11, i))]); } }
  const sun = tod === 'day' ? [300, 40, 9, [214, 196, 150]] : tod === 'sundown' ? [290, 96, 15, [210, 92, 50]] : null;   // a pale disc through the smoke
  if (sun) { const [sx, sy, r, c] = sun; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y > r * r) continue; const sm = smoke(sx + x, sy + y); put(I, sx + x, sy + y, sm > 0.58 ? c.map(v => v * 0.62) : sm > 0.52 ? c.map(v => v * 0.82) : c); } }
  return bake(I, null, 0, [1, 1, 1]); }
function paintRuinFar() { const I = img(TW, H), C = R.CHAR;
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR - 8 - vn(x / 64, 13, 18) * 18 - vn(x / 16, 14, 72) * 4); for (let y = top; y < HOR + 2; y++) put(I, x, y, C[y === top ? 4 : 3]); }
  for (let k = 0; k < 9; k++) { const x0 = 40 + k * 125 + Math.floor(hash2(k, 1, 83) * 60), w = 8 + Math.floor(hash2(k, 2, 83) * 12), h = 5 + Math.floor(hash2(k, 3, 83) * 8), base = HOR + 1;   // homesteads burning on the hills
    for (let x = 0; x < w; x++) { const gab = Math.min(x, w - 1 - x) >> 1, broken = hash2(x, k, 84) < 0.3 ? 2 : 0; for (let y = base - h - gab + broken; y < base; y++) put(I, x0 + x, y, C[1]); }
    for (let x = 1; x < w - 1; x++) if (hash2(x, k, 85) < 0.6) put(I, x0 + x, base - 1, R.FIRE[5 + (x & 1) * 2]); }
  for (let k = 0; k < 5; k++) { const cx = 60 + k * 230 + Math.floor(hash2(k, 1, 86) * 90);   // smoke columns leaning on the wind
    for (let y = 4; y < HOR - 6; y++) { const u = (HOR - 6 - y) / (HOR - 10), w = 3 + Math.round(u * 18 + vn(y / 8, k + 5, 1e9) * 6), c0 = cx + Math.round(Math.sin(y / 15 + k) * 4 + u * 40);
      for (let i = -w; i <= w; i++) if (hash2(i + c0, y, k + 9) < 0.95 - u * 0.4) put(I, c0 + i, y, C[i > w * 0.4 ? 4 : i < -w * 0.5 ? 2 : 3]); } }
  return I; }
function paintRuinMid() { const I = img(TW, H), C = R.CHAR, base = HOR + 7;
  for (let m = 0, x0 = 12; ; m++) { const w = 18 + Math.floor(hash2(m, 2, 87) * 30), h = 14 + Math.floor(hash2(m, 3, 87) * 26), gable = hash2(m, 4, 87) < 0.4, brk = hash2(m, 5, 87) < 0.65 ? 16 : 3; if (x0 + w > TW - 12) break;
    if (x0 > 470 && x0 < 560) { x0 = 570; continue; }
    for (let x = 0; x < w; x++) { const top = base - h + (gable ? Math.round(Math.abs(x - w / 2) * 0.7) - (w >> 2) : 0) + Math.round(fbm((x0 + x) / 5, m, 88) * brk);
      for (let y = top; y < base; y++) { const yy = y - top, win = yy > 4 && y < base - 5 && x % 9 > 2 && x % 9 < 6 && yy % 10 > 3 && hash2(x >> 3, yy / 10 | 0, m) < 0.55;
        if (win) { if (yy % 10 === 9 && hash2(x, y, m) < 0.5) put(I, x0 + x, y, R.FIRE[4]); continue; }
        put(I, x0 + x, y, C[x === w - 1 ? 3 : y === top ? 4 : 2]); } }
    x0 += w + 6 + Math.floor(hash2(m, 1, 87) * 40); }
  for (let y = base - 54; y < base; y++) for (let x = 0; x < 16; x++) { const broke = y < base - 54 + Math.round(fbm(x / 3, 2, 89) * 10); if (broke) continue; put(I, 500 + x, y, C[x > 12 ? 3 : 2]); }   // the church tower, its spire gone
  for (let j = 0; j < 22; j++) for (let i = -Math.floor(j / 3); i <= Math.floor(j / 3); i++) put(I, 524 + j + i, base - 2 - Math.round(j * 0.35) + Math.abs(i), C[1]);   // the spire, fallen
  lnI(I, 508, base - 50, 508, base - 63, 1, C[1]); lnI(I, 503, base - 58, 513, base - 59, 1, C[1]);
  for (const [x, lean] of [[140, 3], [330, -5], [700, 6], [960, -2]]) { lnI(I, x, base, x + lean, base - 34, 2, C[1]); lnI(I, x + lean * 0.9 - 5, base - 31, x + lean * 0.9 + 6, base - 32, 1, C[1]);   // telegraph poles, wires down
    for (let i = 1; i < 60; i++) put(I, x + lean + i, base - 31 + Math.round(i * i / 90), C[1]); }
  for (let i = 0; i < 70; i++) { const rim = Math.round(Math.sqrt(Math.max(0, 1 - ((i - 35) / 35) ** 2)) * 7); for (let j = 0; j < rim; j++) put(I, 770 + i, base - j, C[2]); }   // boot hill
  for (let k = 0; k < 7; k++) { const x = 776 + k * 9, y = base - Math.round(Math.sqrt(Math.max(0, 1 - ((x - 805) / 35) ** 2)) * 7); box(I, x, y - 8, 1, 8, C[4]); box(I, x - 2, y - 6, 5, 1, C[4]); }
  const TX0 = 880; for (const [lx, h] of [[TX0, 22], [TX0 + 14, 9]]) box(I, lx, base - h, 2, h, C[1]);   // the water tower, down on its side
  for (let y = -6; y <= 6; y++) for (let x = 0; x < 24; x++) if (Math.abs(y) < 6 || x > 1 && x < 22) put(I, TX0 + 18 + x, base - 7 + y, C[x % 5 === 0 ? 1 : 3]);
  return I; }
function paintRuinFlats() { const I = img(TW, H), G = R.CINDER, C = R.CHAR;
  for (let x = 0; x < TW; x++) { const top = Math.round(HOR + 4 - vn(x / 16, 33, 72) * 3);
    for (let y = top; y < GROUND + 10; y++) { const sc = fbm(x / 24, y / 6, 43, 48) > 0.62, rut = (y - HOR) % 7 === 5 && hash2(x >> 4, y, 3) < 0.4; put(I, x, y, G[y < top + 2 ? 7 : sc ? 3 : rut ? 4 : 6]); } }
  for (let k = 0; k < 46; k++) { const x = Math.floor(hash2(k, 1, 91) * TW), y = HOR + 12 + Math.floor(hash2(k, 2, 91) * (GROUND - HOR - 20)), kind = hash2(k, 3, 91), s = 1 + (y - HOR) / 24;
    if (kind < 0.45) lnI(I, x, y, x + Math.round(6 * s), y - Math.round((hash2(k, 4, 91) - 0.5) * 4 * s), 1, C[kind < 0.2 ? 1 : 3]);   // planks
    else if (kind < 0.8) for (let i = -Math.round(3 * s); i <= Math.round(3 * s); i++) for (let j = 0; j < Math.round(2 * s) - Math.abs(i) / 2; j++) put(I, x + i, y - j, (i + j) % 3 ? C[2] : R.BRICK[3]);   // rubble
    else { put(I, x, y - 1, R.FIRE[6]); put(I, x + 1, y - 1, R.FIRE[4]); put(I, x, y - 2, C[3]); } }
  for (let x = 90; x < 420; x += 14) { const h = 6 + Math.floor(hash2(x, 1, 92) * 5), y = HOR + 18; if (hash2(x, 2, 92) < 0.25) continue; box(I, x, y - h, 2, h, C[1]); if (hash2(x, 3, 92) < 0.6) lnI(I, x + 2, y - h + 2, x + 13, y - h + 3 + Math.floor(hash2(x, 4, 92) * 4), 1, C[2]); }
  return I; }
/* the front row, at the saloon's scale: helpers */
function plankWall(I, G, X, w, h, seed, o = {}) {   // a false front of charred boards. o: broken (0-1), slope (extra drop on the right), burn (hole threshold), studs, wins [[x,y,w,h,lit]], door [x,w,h], C (ramp)
  const C = o.C || R.CHAR, br = o.broken ?? 0.3, burn = o.burn ?? 0.66, top = x => GROUND - h + Math.round(fbm((X + x) / 6, 1, seed) * h * br * 0.5 + (o.slope ? Math.max(0, x - o.slope[0]) * o.slope[1] : 0)) + (hash2(x, seed, 2) < 0.15 ? 2 : 0);
  const inWin = (x, y) => (o.wins || []).find(([wx, wy, ww, wh]) => x >= wx && x < wx + ww && y >= GROUND - h + wy && y < GROUND - h + wy + wh);
  const hole = (x, y) => y < GROUND - 10 && y > top(x) + 2 && fbm((X + x) / 8, y / 8, seed + 5) > burn;
  for (let x = 0; x < w; x++) { const t = top(x); for (let y = t; y < GROUND; y++) { const yy = y - (GROUND - h), wn = inWin(x, y), dr = o.door && x >= o.door[0] && x < o.door[0] + o.door[1] && y >= GROUND - o.door[2];
    if (wn && !wn[4] || hole(x, y) && !wn) { if (o.studs !== false && !wn && x % 10 < 2) put(I, X + x, y, C[1]); else if (!hole(x, y + 1) && !inWin(x, y + 1) && hash2(x, y, seed) < 0.45) put(G, X + x, y, R.FIRE[5 + (x % 3)]); continue; }
    if (wn || dr) { put(I, X + x, y, C[0]); const b = wn ? GROUND - h + wn[1] + wn[3] - 1 : GROUND - 1; if (y >= b - 2 && hash2(x, y, seed + 1) < 0.55) put(G, X + x, y, R.FIRE[6 + ((x + y) % 3)]); continue; }
    const edge = y < t + 2 || hole(x, y - 1) || hole(x, y + 2) || fbm((X + x) / 7, y / 7, seed + 9) > 0.64;
    put(I, X + x, y, edge ? C[1] : yy % 5 === 4 ? C[2] : C[x >= w - 3 ? 6 : 4 + (hash2(x >> 3, yy / 5 | 0, seed) < 0.3 ? 1 : 0) - (y > GROUND - 14 ? 1 : 0)]); } } }
function burntSign(I, X, Y, s, sc, tilt) { const T0 = img(s.length * 4 * sc + 5 + 2 * sc, 5 * sc + 6); signboard(T0, 0, 0, s, sc);
  for (let j = 0; j < T0.h; j++) for (let i = 0; i < T0.w; i++) { const o = (j * T0.w + i) * 4; if (!T0.d[o + 3] || fbm(i / 4, j / 4, 77) > 0.7) continue;
    const c = [T0.d[o], T0.d[o + 1], T0.d[o + 2]].map(v => v * (fbm(i / 5, j / 5, 78) > 0.55 ? 0.3 : 0.62)); put(I, X + i, Y + j + Math.round(i * tilt), c); } }
function rubble(I, G, X, w, h, mats, seed) { for (let x = 0; x < w; x++) { const u = x / (w - 1) * 2 - 1, hh = Math.round(h * Math.sqrt(Math.max(0, 1 - u * u)) * (0.75 + fbm(x / 4, 1, seed) * 0.5));
  for (let j = 0; j < hh; j++) { const m = mats[Math.floor(hash2(x >> 2, j >> 1, seed) * mats.length)], c = j === hh - 1 ? m[5] : (x + (j >> 1) * 3) % 7 === 0 || j % 3 === 0 && (x & 3) === 0 ? m[1] : m[(x >> 1) % 2 ? 3 : 4]; put(I, X + x, GROUND - 1 - j, c); }
  if (hash2(x, 1, seed) < 0.03 && hh > 3) put(G, X + x, GROUND - 1 - Math.floor(hh / 2), R.FIRE[7]); }
  for (let k = 0; k < Math.round(w / 30); k++) { const bx0 = X + Math.floor(hash2(k, 1, seed + 3) * w), l = 14 + Math.floor(hash2(k, 2, seed + 3) * 18), dir = hash2(k, 3, seed + 3) < 0.5 ? -1 : 1, rise = 0.5 + hash2(k, 4, seed + 3) * 0.8;   // beams sticking out
    lnI(I, bx0, GROUND - 3, bx0 + dir * l, GROUND - 3 - Math.round(l * rise), 2, R.CHAR[1]); put(I, bx0 + dir * l, GROUND - 3 - Math.round(l * rise), R.CHAR[3]); } }
function boardwalk(I, X, w) { for (let x = 0; x < w; x++) { if (fbm((X + x) / 9, 3, 51) > 0.66) continue; const sag = fbm((X + x) / 14, 4, 52) > 0.6 ? 1 : 0; put(I, X + x, GROUND - 4 + sag, R.CHAR[5]); put(I, X + x, GROUND - 3 + sag, R.CHAR[3]); put(I, X + x, GROUND - 2 + sag, R.CHAR[2]); if (x % 7 === 0) put(I, X + x, GROUND - 3 + sag, R.CHAR[1]); }
  for (let x = 4; x < w; x += 24) box(I, X + x, GROUND - 1, 2, 1, R.CHAR[1]); }
function ruinSaloon(I, G, X) {   // the saloon: two storeys still standing on the left, the right side caved in, the porch roof down across the door
  plankWall(I, G, X, 84, 142, 11, { broken: 0.25, slope: [46, 1.2], burn: 0.67, wins: [[8, 36, 20, 22, false], [56, 36, 20, 22, false], [5, 96, 12, 18, true], [63, 96, 12, 18, true]], door: [24, 34, 60] });
  burntSign(I, X + 9, GROUND - 132, 'SALOON', 2, 0.14);
  box(I, X - 7, GROUND - 76, 3, 76, R.CHAR[2]); box(I, X - 6, GROUND - 76, 1, 76, R.CHAR[4]); box(I, X + 84, GROUND - 40, 3, 40, R.CHAR[2]);   // one porch post standing, one snapped
  for (let i = 0; i < 96; i++) { const y = GROUND - 76 + Math.round(i * 0.72); if (fbm(i / 6, 2, 53) > 0.7) continue; for (let j = 0; j < 4; j++) put(I, X - 6 + i, y + j, j === 0 ? R.CHAR[5] : j === 3 ? R.CHAR[1] : R.CHAR[3]); }   // the porch roof, fallen
  for (let y = GROUND - 44; y < GROUND - 18; y++) for (let x = 0; x < 14; x++) { const xx = X + 26 + x + Math.round((y - GROUND + 44) * 0.3); put(I, xx, y, x === 0 || x === 13 || y === GROUND - 44 ? R.CHAR[5] : y % 3 ? R.CHAR[3] : R.CHAR[2]); }   // one batwing door hanging
  boardwalk(I, X - 8, 104); }
function coffin(I, X, lid) { for (let y = 0; y < 34; y++) { const hw = y < 9 ? 3 + Math.round(y * 0.34) : Math.round(6 - (y - 9) * 0.1); for (let x = -hw; x <= hw; x++) {
  const c = Math.abs(x) === hw || y === 0 || y === 33 ? R.WOOD[1] : lid ? R.CHAR[0] : x === 0 && y > 3 ? R.WOOD[2] : R.WOOD[x > hw - 2 ? 4 : 3 - (y % 9 === 8 ? 1 : 0)]; put(I, X + x, GROUND - 34 + y, c); } } }
function ruinUndertaker(I, G, X) {   // the undertaker's, scorched but standing, with new pine boxes out front
  plankWall(I, G, X, 62, 92, 23, { broken: 0.12, burn: 0.72, wins: [[8, 46, 14, 16, true], [40, 46, 14, 16, true]], door: [24, 14, 38], C: R.CHAR });
  burntSign(I, X + 6, GROUND - 84, 'UNDERTAKER', 1, 0.04);
  for (const [dx, lid] of [[72, false], [87, true], [102, false]]) coffin(I, X + dx, lid);
  for (let y = 0; y < 30; y++) for (let x = 0; x < 9; x++) put(I, X + 112 + x + Math.round(y * 0.25), GROUND - 30 + y, x === 0 || x === 8 ? R.WOOD[1] : R.WOOD[3]);   // a lid leaning
  boardwalk(I, X - 4, 70); }
function ruinBank(I, G, X) {   // the brick bank, shelled: a stepped broken front, barred windows, its vault door blown out into the street
  const w = 96, h = 122, top = x => GROUND - h + (x < 30 ? 0 : Math.round((x - 30) * 0.9) + Math.round(fbm(x / 5, 1, 41) * 10) - (x % 7 < 3 ? 2 : 0)), blast = (x, y) => (x - 70) ** 2 / 600 + (y - GROUND + 30) ** 2 / 900 < 0.72 + fbm(x / 5, y / 5, 45) * 0.6 && y < GROUND - 2;
  for (let x = 0; x < w; x++) for (let y = Math.max(top(x), GROUND - h); y < GROUND; y++) { const yy = y - (GROUND - h);
    if (blast(x, y)) { if (!blast(x, y + 1) && hash2(x, y, 5) < 0.4) put(G, X + x, y, R.FIRE[7]); continue; }
    const win = (x >= 10 && x < 24 || x >= 40 && x < 54) && yy >= 34 && yy < 58, low = x >= 10 && x < 24 && yy >= 82 && yy < 106;
    if (win || low) { put(I, X + x, y, (x - 10) % 4 === 1 ? R.STEEL[1] : R.CHAR[0]); if (low && yy > 102 && hash2(x, y, 6) < 0.6) put(G, X + x, y, R.FIRE[6 + (x % 3)]); continue; }
    const row = yy / 3 | 0, mortar = yy % 3 === 2 || (x + (row % 2) * 4) % 8 === 0, charred = fbm(x / 9, y / 9, 42) > 0.6 || y < top(x) + 2;
    put(I, X + x, y, mortar ? R.BRICK[1] : charred ? R.BRICK[2] : R.BRICK[3 + (hash2(x >> 3, row, 43) < 0.3 ? 1 : 0) + (x > 90 ? 1 : 0)]); }
  box(I, X, GROUND - h + 20, 30, 4, R.LIME[3]); box(I, X, GROUND - h + 20, 30, 1, R.LIME[5]); burntSign(I, X + 4, GROUND - h + 6, 'BANK', 1, 0);
  rubble(I, G, X + 50, 80, 22, [R.BRICK, R.BRICK, R.CHAR], 44);
  for (let y = -5; y <= 5; y++) for (let x = -17; x <= 17; x++) { const q = x * x / 289 + y * y / 25; if (q > 1) continue; put(I, X + 150 + x, GROUND - 6 + y, q > 0.75 ? R.STEEL[1] : q < 0.08 ? R.STEEL[4] : (Math.abs(x) % 6 === 0 || y === 0) ? R.STEEL[2] : R.STEEL[3]); } }
function ruinTower(I, X) {   // the water tower, toppled: two legs snapped, the tank split open on its side
  const C = R.CHAR; box(I, X, GROUND - 46, 3, 46, C[2]); box(I, X + 1, GROUND - 46, 1, 46, C[4]); box(I, X + 34, GROUND - 22, 3, 22, C[2]); lnI(I, X + 3, GROUND - 40, X + 34, GROUND - 14, 1, C[1]);
  lnI(I, X + 8, GROUND - 2, X + 44, GROUND - 30, 3, C[1]);
  for (let y = -17; y <= 17; y++) for (let x = 0; x < 56; x++) { if (Math.abs(y) > 17 - (x < 3 || x > 52 ? 2 : 0)) continue; const split = x > 30 && x < 38 && y < -4 + (x - 30); if (split) continue;
    put(I, X + 48 + x, GROUND - 18 + y, y === -17 || y === 17 ? C[1] : x % 6 === 0 ? C[1] : y % 12 === 0 ? R.STEEL[1] : C[y < -8 ? 5 : y > 8 ? 2 : 4]); }
  for (let y = -15; y <= 15; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - y * y / 225)) * 5); for (let x = -w; x <= w; x++) put(I, X + 48 + x, GROUND - 18 + y, x < 0 ? C[2] : C[3]); } }
function ruinChurch(I, G, X) {   // the church: whitewash gone grey, the steeple snapped and lying in the street, the bell beside it
  const L = R.LIME, w = 70, h = 104, top = x => GROUND - h + Math.round(Math.abs(x - 35) * 0.75) + Math.round(fbm(x / 5, 2, 61) * 8 * (x > 40 ? 2 : 1));
  const arch = (x, y, cx) => Math.abs(x - cx) < 6 && y > GROUND - 74 && y < GROUND - 44 && ((x - cx) ** 2 + (y - GROUND + 68) ** 2 < 36 || y > GROUND - 68);
  for (let x = 0; x < w; x++) for (let y = top(x); y < GROUND; y++) { if (arch(x, y, 16) || arch(x, y, 54)) { if (y > GROUND - 47 && hash2(x, y, 3) < 0.4) put(G, X + x, y, R.FIRE[5]); continue; }
    if (x >= 26 && x < 44 && y >= GROUND - 46) { put(I, X + x, y, R.CHAR[0]); if (y > GROUND - 4 && hash2(x, y, 4) < 0.6) put(G, X + x, y, R.FIRE[7]); continue; }
    const soot = (arch(x, y + 8, 16) || arch(x, y + 8, 54) || arch(x, y + 16, 16) || arch(x, y + 16, 54)) && hash2(x, y >> 1, 67) < 0.7, n = fbm(x / 8, y / 8, 62), edge = y < top(x) + 2;   // soot licked up from the windows
    put(I, X + x, y, edge ? R.CHAR[1] : soot ? L[1 + ((x + y) & 1)] : n > 0.7 ? R.CHAR[3] : n > 0.6 ? L[2] : n > 0.54 ? L[3] : (y - GROUND) % 5 === 0 ? L[2] : L[x > w - 4 ? 5 : 4 - (y > GROUND - 20 ? 1 : 0)]); }
  for (let y = GROUND - 140; y < GROUND - h + 20; y++) for (let x = 0; x < 20; x++) { if (y < GROUND - 140 + Math.round(fbm(x / 3, 3, 64) * 12)) continue; const louver = y > GROUND - 128 && y < GROUND - 112 && x > 5 && x < 15; put(I, X + 25 + x, y, louver ? (y % 3 ? R.CHAR[0] : R.CHAR[2]) : fbm(x / 5, y / 5, 65) > 0.55 ? R.CHAR[1] : L[x > 16 ? 6 : 4]); }
  for (let i = 0; i < 10; i++) { put(I, X + 36 + i, GROUND - 132 - i, R.CHAR[1]); put(I, X + 37 + i, GROUND - 132 - i, R.CHAR[1]); } for (let i = -3; i <= 3; i++) put(I, X + 44 + i, GROUND - 141 + i, R.CHAR[1]);   // the cross, knocked sideways
  for (let j = 0; j < 72; j++) { const hw = Math.max(0, 10 - Math.floor(j / 7)); for (let i = -hw; i <= hw; i++) put(I, X + 82 + j, GROUND - 11 + i - Math.round(j * 0.08), j % 6 === 0 ? R.CHAR[1] : i < 0 ? L[3] : R.CHAR[fbm(j / 6, i / 3, 66) > 0.55 ? 1 : 3]); }
  for (let y = -9; y <= 0; y++) { const hw = 4 + Math.round((y + 9) * 0.55); for (let x = -hw; x <= hw; x++) put(I, X + 170 + x, GROUND - 1 + y, y === -9 ? R.BELL[2] : R.BELL[x > hw - 2 ? 6 : x < -hw + 2 ? 2 : 4]); } box(I, X + 165, GROUND - 1, 11, 1, R.BELL[1]); }
function gallows(I, X) {   // fresh timber, untouched by the fire
  const Wd = R.WOOD; box(I, X, GROUND - 18, 44, 3, Wd[4]); box(I, X, GROUND - 15, 44, 1, Wd[1]); for (const px of [X + 1, X + 40]) box(I, px, GROUND - 15, 3, 15, Wd[2]);
  for (let s = 0; s < 4; s++) box(I, X - 4 - s * 4, GROUND - 15 + s * 4, 6, 2, Wd[3]);
  for (const px of [X + 6, X + 34]) { box(I, px, GROUND - 74, 3, 56, Wd[2]); box(I, px + 2, GROUND - 74, 1, 56, Wd[1]); } box(I, X + 2, GROUND - 76, 40, 3, Wd[3]); box(I, X + 2, GROUND - 76, 40, 1, Wd[5]);
  lnI(I, X + 9, GROUND - 62, X + 20, GROUND - 73, 2, Wd[2]);
  for (let y = GROUND - 73; y < GROUND - 52; y++) put(I, X + 22, y, R.SAND[7]); for (let a = 0; a < 20; a++) { const t = a / 20 * TAU; put(I, X + 22 + Math.round(Math.cos(t) * 3), GROUND - 48 + Math.round(Math.sin(t) * 4), R.SAND[6]); }
  for (let y = GROUND - 18; y < GROUND - 15; y++) for (let x = X + 17; x < X + 28; x++) put(I, x, y, Wd[0]); }
function ruinFrame(I, G, X) {   // what is left of the general store: a burnt frame of studs and fallen joists
  const C = R.CHAR, w = 92;
  for (let x = 0; x < w; x += 10) { const h = 40 + Math.round(fbm(x / 9, 1, 71) * 60) + (x < 30 ? 20 : 0); box(I, X + x, GROUND - h, 3, h, C[1]); box(I, X + x + 2, GROUND - h, 1, h, C[3]); if (hash2(x, 2, 71) < 0.5) put(G, X + x + 1, GROUND - h, R.FIRE[6]); }
  lnI(I, X, GROUND - 100, X + 32, GROUND - 98, 3, C[2]); lnI(I, X + 30, GROUND - 92, X + 88, GROUND - 6, 3, C[1]); lnI(I, X + 50, GROUND - 70, X + 96, GROUND - 40, 2, C[2]); lnI(I, X + 8, GROUND - 58, X + 60, GROUND - 4, 2, C[2]);
  plankWall(I, G, X, 26, 46, 72, { broken: 0.6, burn: 0.62 });
  rubble(I, G, X + 20, 80, 12, [R.CHAR, R.CHAR, R.CINDER], 73);
  for (const bx0 of [X + 104, X + 116]) for (let y = GROUND - 16; y < GROUND; y++) for (let x = 0; x < 10; x++) put(I, bx0 + x, y, y % 5 === 0 ? R.STEEL[1] : R.CHAR[x > 7 ? 4 : 2]); }
function loneChimney(I, G, X) {   // a burned house: only the brick chimney still standing
  for (let y = GROUND - 84; y < GROUND; y++) for (let x = 0; x < 14 + (y > GROUND - 30 ? 6 : 0); x++) { const xx = x - (y > GROUND - 30 ? 3 : 0), row = (GROUND - y) / 3 | 0;
    if (y > GROUND - 14 && xx > 2 && xx < 11) { put(I, X + xx, y, R.CHAR[0]); if (y > GROUND - 4) put(G, X + xx, y, R.FIRE[6 + (xx % 3)]); continue; }
    put(I, X + xx, y, (GROUND - y) % 3 === 0 || (xx + (row % 2) * 3) % 6 === 0 ? R.BRICK[1] : fbm(xx / 4, y / 6, 81) > 0.58 ? R.CHAR[1] : R.BRICK[xx > 10 ? 5 : 3]); }
  box(I, X - 1, GROUND - 86, 16, 2, R.BRICK[2]);
  rubble(I, G, X - 46, 110, 16, [R.CHAR, R.CHAR, R.BRICK], 82); }
const RUIN_FIRES = [[SX + 41, 8], [SX + 11, 4, GROUND - 81], [SX + 69, 4, GROUND - 81], [620, 10], [700, 6], [851, 12], [1092, 14], [1135, 8], [1345, 5], [62, 11], [1300, 7]];
const RUIN_SMOKE = [[SX + 20, 1.4], [612, 1.1], [850, 1.6], [1100, 1.8], [1350, 1]];
function paintRuinPlay(T, G) { const I = img(PW, H), GR = R.CINDER;
  for (let x = 0; x < PW; x++) for (let y = GROUND; y < H; y++) { const d = y - GROUND, nz = Math.round(vn(x / 16, 5, 96) * 3), band = Math.floor((d + nz) / 6), edge = (d + nz) % 6;
    let c = GR[Math.max(2, 7 - (band % 3) - (y >= BED ? 4 : 0) + (edge === 0 ? 1 : edge === 5 ? -1 : 0))];
    if (d < 2) c = GR[d ? 7 : 8]; else if (hash2(x >> 1, y >> 1, 8) < 0.04) c = hash2(x >> 1, y, 9) < 0.5 ? R.CHAR[1] : R.BRICK[3]; else if (hash2(x, y, 81) < 0.0015) put(G, x, y, R.FIRE[6]);
    put(I, x, y, c); }
  rubble(I, G, 10, 120, 28, [R.CHAR, R.CHAR, R.CINDER], 31); box(I, 90, GROUND - 52, 3, 52, R.CHAR[1]); box(I, 112, GROUND - 46, 3, 46, R.CHAR[1]); box(I, 90, GROUND - 54, 25, 3, R.CHAR[2]);   // a house fallen in, its door frame still up
  ruinSaloon(I, G, SX); ruinUndertaker(I, G, 380); ruinBank(I, G, 540); ruinTower(I, 720); ruinChurch(I, G, 816); gallows(I, 1012); ruinFrame(I, G, 1080); burntWagon(I, 1200); loneChimney(I, G, 1340); jalopy(I, G, T, 1424, 'burnt');
  skull(I, 352, GROUND); skull(I, 1170, GROUND); skull(I, 1500, GROUND);
  for (const [x, s] of RUIN_FIRES.filter(f => !f[2])) for (let i = -s; i <= s; i++) for (let j = 0; j < 2; j++) if (hash2(x + i, j, 3) < 0.7) put(G, x + i, GROUND - 1 - j, R.FIRE[6 + (hash2(i, j, x) < 0.5 ? 2 : 0)]);
  return I; }
function paintRuinFore() { const I = img(PW, H), C = R.CHAR;
  for (let k = 0; k < 42; k++) { const x = Math.floor(hash2(k, 1, 97) * PW), y = H - 1 - Math.floor(hash2(k, 2, 97) * 8), kind = hash2(k, 3, 97);
    if (kind < 0.4) for (let i = -5; i <= 5; i++) for (let j = 0; j < 4 - Math.abs(i) / 1.6; j++) put(I, x + i, y - j, (i + j) % 3 ? C[j > 1 ? 3 : 1] : R.BRICK[2]);   // rubble
    else if (kind < 0.75) { const l = 10 + (k % 8), r = (k % 3) - 1; for (let i = 0; i < l; i++) { put(I, x + i, y - 1 - Math.round(i * r * 0.3), C[3]); put(I, x + i, y - Math.round(i * r * 0.3), C[1]); } }   // planks
    else { for (let i = 0; i < 3; i++) put(I, x + i, y, C[1]); put(I, x + 1, y - 1, R.FIRE[7]); put(I, x + 2, y - 1, R.FIRE[5]); } }   // embers
  return I; }
const RUIN_LIGHT = { dusk: [0.7, 0.52, 0.5], night: [0.56, 0.42, 0.4] };   // firelight keeps the wrecks readable after dark
function ruinScene(tod) { const T = TOD[tod], G = img(PW, H), t = (RUIN_LIGHT[tod] || T.tint).map((v, k) => v * RUIN_TINT[k]), fog = ruinFog(tod);
  return { sky: paintRuinSky(T, tod), far: bake(paintRuinFar(), fog, 0.5, t), mesas: bake(paintRuinMid(), fog, 0.3, t), flats: bake(paintRuinFlats(), fog, 0.12, t),
    play: bake(paintRuinPlay(T, G), null, 0, t), glow: bake(G, null, 0, [1, 1, 1]), fore: bake(paintRuinFore(), null, 0, t.map(v => v * 0.75)),
    T: { ...T, fog, sun: tod === 'day' ? [300, 40, 9] : tod === 'sundown' ? [290, 96, 15] : null, moon: null, ruins: true } }; }
{ const sf1 = sceneFor; sceneFor = function (pl, tod) { if (pl !== 'ruins') return sf1(pl, tod); const key = pl + '|' + tod; return sceneCache[key] || (sceneCache[key] = ruinScene(tod)); }; }
PROPS.push(...[
  ['Burnt saloon', 'Ruined town', (I, G) => ruinSaloon(I, G, 160)], ["Undertaker's and coffins", 'Ruined town', (I, G) => ruinUndertaker(I, G, 140)], ['Shelled bank', 'Ruined town', (I, G) => ruinBank(I, G, 120)],
  ['Fallen water tower', 'Ruined town', I => ruinTower(I, 150)], ['Burnt church', 'Ruined town', (I, G) => ruinChurch(I, G, 120)], ['Gallows', 'Ruined town', I => gallows(I, 200)],
  ['Burnt-out store', 'Ruined town', (I, G) => ruinFrame(I, G, 150)], ['Lone chimney', 'Ruined town', (I, G) => loneChimney(I, G, 200)],
].map(([name, where, paint]) => ({ name, where, place: null, paint, span: null })));
