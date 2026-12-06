// Clanker Gulch sprite shapes: pixel puppets built from code (palette letters), drawn as lit runs by the engine.
const PAL = {
  k:'#40201A', c:'#FCE9B8', y:'#FBCA54', r:'#F24856', o:'#F58856', t:'#1DAFBA', d:'#1B7C83',
  l:'#43C8CF', b:'#89482C', m:'#682D28', p:'#F7746C', g:'#426866', u:'#958277', w:'#FCE28F',
  f:'#F5C366', n:'#246D70', e:'#1B8A92',
  a:'#5A2A1E', i:'#C07A44', s:'#D9955A', v:'#4A1C20', x:'#8E4034', q:'#B02C3E', z:'#5B4A4E', h:'#2A3A3A'
};

/* ---------- Sprites (shape data, shared by both looks) ---------- */
/* a pixel puppet: posed parts drawn into a grid of palette letters, then outlined */
// pixel puppet: builds sprite rows (palette letters) from posed parts
const PX = (w, h) => { const g = Array.from({ length: h }, () => Array(w).fill('.')); g.w = w; g.h = h; return g; };
const set = (g, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g[y][x] = c; };
const rect = (g, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(g, x + i, y + j, c); };
function seg(g, x0, y0, x1, y1, w, col, edge) {   // a thick limb: col(i along, side) picks the letter
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= n; s++) { const t = s / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    for (let a = 0; a < w; a++) set(g, x - (w - 1) / 2 + a, y, typeof col === 'function' ? col(a, t) : col); }
}
function ik(hx, hy, ax, ay, L1, L2, fwd = 1) {
  let dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy); const m = L1 + L2 - 0.01;
  if (d > m) { ax = hx + dx / d * m; ay = hy + dy / d * m; dx = ax - hx; dy = ay - hy; d = m; }
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), base = Math.atan2(dy, dx), th = base - a * fwd;
  return { kx: hx + Math.cos(th) * L1, ky: hy + Math.sin(th) * L1, ax, ay };
}
function outline(g) {
  const o = g.map(r => r.slice()); o.w = g.w; o.h = g.h;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== '.' && g[y + b][x + a] !== 'k')) o[y][x] = 'k';
  }
  return o;
}
const rowsOf = g => g.map(r => r.join(''));
function cowboy(f) {
  const g = PX(28, 40);
  const bob = f.air ? 0 : f.ph == null ? 0 : (Math.cos(f.ph * Math.PI * 4) > 0.3 ? 0 : 1);
  const hx = 12, hy = 23 + bob, GY = 37;
  // legs: a foot for each, from the phase
  const foot = p => {
    if (f.air === 'up') return p ? [hx + 4, GY - 5] : [hx - 3, GY - 2];
    if (f.air === 'down') return p ? [hx + 3, GY - 1] : [hx - 4, GY - 3];
    if (f.ph == null) return p ? [hx + 2, GY] : [hx - 2, GY];
    const q = (f.ph + (p ? 0 : 0.5)) % 1;
    if (q < 0.55) { const u = q / 0.55; return [hx + 5 - u * 10, GY]; }          // planted, sliding back under the hip
    const u = (q - 0.55) / 0.45; return [hx - 5 + u * 10, GY - Math.sin(u * Math.PI) * 4];   // swinging through, lifted
  };
  const leg = (p) => {
    const [ax, ay] = foot(p), k = ik(hx + (p ? 1 : -1) * 0.5, hy, ax, ay, 7.5, 7.5, 1);
    const dark = !p, base = dark ? 'h' : 'g', hi = dark ? 'g' : 'n';
    seg(g, hx + (p ? 1 : -1) * 0.5, hy, k.kx, k.ky, 4, a => a === 3 ? hi : base);
    seg(g, k.kx, k.ky, k.ax, k.ay - 2, 3, a => a === 2 ? hi : base);
    const X = Math.round(k.ax), Y = Math.round(k.ay);
    rect(g, X - 1, Y - 3, 3, 3, dark ? 'a' : 'b'); set(g, X + 1, Y - 3, dark ? 'b' : 'i');     // boot shaft
    rect(g, X - 2, Y, 6, 1, 'a'); rect(g, X - 1, Y - 1, 4, 1, dark ? 'a' : 'b'); set(g, X + 3, Y - 1, 'a');   // foot and toe
    set(g, X - 3, Y - 1, 'y');                                                    // spur
  };
  leg(0);
  // the duster's back tail, swaying the other way to the step
  const sw = f.coat || 0;
  for (let y = 15 + bob; y < 30 + bob; y++) { const t = (y - 15 - bob) / 15, back = Math.round(8 - t * 2 - sw * t * 2.5), front = y > 25 + bob ? 9 + Math.round((y - 25 - bob) * 0.4) : 12; for (let x = back; x < front; x++) set(g, x, y, x === back ? 'i' : x < back + 2 ? 'b' : 'a'); }
  // torso: shirt, then the coat's shoulders and front panel
  const by = f.breath ? -1 : 0;
  rect(g, 10, 14 + bob + by, 6, 10 - by, 't'); for (let y = 14 + bob + by; y < 24 + bob; y++) set(g, 15, y, 'l'); set(g, 11, 15 + bob, 'd'); set(g, 11, 16 + bob, 'd');
  for (let y = 14 + bob + by; y < 24 + bob; y++) { set(g, 9, y, 'b'); set(g, 10, y, 'b'); set(g, 11, y, 'a'); }
  for (let y = 14 + bob + by; y < 27 + bob; y++) { set(g, 16, y, y < 16 + bob ? 'b' : 'i'); }
  rect(g, 12, 23 + bob, 4, 1, 'a'); set(g, 14, 23 + bob, 'y');                   // belt and buckle
  leg(1);
  // holster on the hip
  rect(g, 9, 23 + bob, 2, 4, 'a'); set(g, 9, 23 + bob, 'b');
  // head
  const H0 = bob + by;
  rect(g, 11, 12 + H0, 6, 2, 'r'); set(g, 11, 13 + H0, 'q'); set(g, 10, 13 + H0, 'r'); set(g, 9, 14 + H0 + (f.ph != null && bob ? 1 : 0), 'r');   // bandana, tail at the back
  rect(g, 11, 6 + H0, 6, 6, 'f');                                                  // face
  rect(g, 11, 6 + H0, 1, 4, 'a'); set(g, 12, 6 + H0, 'a'); set(g, 11, 10 + H0, 's'); set(g, 12, 10 + H0, 's'); set(g, 13, 8 + H0, 's'); set(g, 13, 9 + H0, 's');   // hair at the back, ear
  set(g, 17, 9 + H0, 'f'); set(g, 17, 8 + H0, 'f');                                // nose
  set(g, 15, 8 + H0, 'k'); set(g, 15, 7 + H0, 'a');                                                         // eye
  rect(g, 14, 10 + H0, 4, 1, 'a'); set(g, 17, 11 + H0, 'a');                       // mustache
  rect(g, 13, 6 + H0, 4, 1, 's');                                                  // brim's shade on the brow
  // hat: crown with a pinch, band, wide brim
  rect(g, 10, 2 + H0, 7, 3, 'b'); rect(g, 11, 1 + H0, 5, 1, 'b'); set(g, 13, 1 + H0, 'a');
  for (let y = 1; y < 5; y++) set(g, 10, y + H0, 'a'); set(g, 15, 2 + H0, 'i'); set(g, 16, 3 + H0, 'i');
  rect(g, 10, 4 + H0, 7, 1, 'a');
  rect(g, 6, 5 + H0, 15, 1, 'b'); set(g, 6, 4 + H0, 'b'); set(g, 20, 6 + H0, 'b'); set(g, 21, 6 + H0, 'b'); rect(g, 7, 5 + H0, 3, 1, 'a'); set(g, 19, 5 + H0, 'i');
  // arm and six-shooter
  const sy = 15 + bob + by, sx = 13;
  if (f.aim === 'high') {
    seg(g, sx, sy, sx + 4, sy + 2, 3, a => a === 2 ? 'i' : 'b');                  // upper arm
    seg(g, sx + 4, sy + 2, sx + 7, sy - 1, 3, a => a === 0 ? 'b' : 'i');           // forearm, angled up
    rect(g, sx + 7, sy - 2, 2, 2, 'f');                                            // hand
    for (let i = 0; i < 5; i++) { set(g, sx + 8 + i, sy - 3 - i, 'u'); set(g, sx + 9 + i, sy - 3 - i, i < 1 ? 'z' : 'c'); }   // barrel
    set(g, sx + 7, sy - 1, 'z');
  } else {
    seg(g, sx, sy, sx + 3, sy + 4, 3, a => a === 2 ? 'i' : 'b');                  // upper arm down
    seg(g, sx + 3, sy + 4, sx + 7, sy + 4, 3, a => a === 0 ? 'i' : 'b');           // forearm out
    rect(g, sx + 7, sy + 3, 2, 3, 'f');
    rect(g, sx + 8, sy + 2, 6, 1, 'c'); rect(g, sx + 8, sy + 3, 6, 1, 'u'); set(g, sx + 8, sy + 4, 'z'); set(g, sx + 9, sy + 4, 'z'); set(g, sx + 10, sy + 3, 'z');
  }
  return rowsOf(outline(g));
}
// the cowboy: 28 x 40, facing right. idle (breathing), a six-step walk, rising and falling
const COW_KEYS = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'jumpU', 'jumpD'];
const COW_LEGS = Object.fromEntries(COW_KEYS.map(k => [k, 1]));
const cowSpec = k => k === 'jumpU' ? { air: 'up', coat: -1 } : k === 'jumpD' ? { air: 'down', coat: 1 } : k[0] === 'i' ? { breath: +k[4] } : { ph: +k[4] / 6, coat: Math.sin(+k[4] / 6 * Math.PI * 2) };
const COW_ROWS = {}; for (const k of COW_KEYS) for (const a of ['mid', 'high']) COW_ROWS[k + a] = cowboy({ ...cowSpec(k), aim: a });
const cowRows = (legs, aim) => COW_ROWS[legs + aim];
const COW_H = 40, COW_MUZZLE = { mid: [27, 17], high: [27, 7] };
// the clankers, drawn by the puppet: walker 26 x 32 (4 stomp frames + firing), drone 19 x 14 (3 rotor frames), scout 17 x 11

// walker: a boxy clanker on piston legs, facing left, arm cannon forward. ph: stomp phase 0..1
function walker(ph, firing) {
  const g = PX(26, 32), GY = 30, bob = Math.round(Math.abs(Math.sin(ph * Math.PI * 2)) * -1 + 1) ;   // drops 1 px as each foot lands
  const hx = 13, hy = 19 + bob;
  const foot = p => { const q = (ph + (p ? 0.5 : 0)) % 1; if (q < 0.5) { const u = q / 0.5; return [hx - 5 + u * 10, GY]; } const u = (q - 0.5) / 0.5; return [hx + 5 - u * 10, GY - Math.sin(u * Math.PI) * 3]; };
  const leg = p => {
    const [ax, ay] = foot(p), k = ik(hx, hy, ax, ay, 6, 6, -1), dk = !p;
    seg(g, hx, hy, k.kx, k.ky, 3, dk ? 'z' : 'u'); seg(g, k.kx, k.ky, k.ax, k.ay - 1, 2, dk ? 'z' : 'c');
    rect(g, Math.round(k.kx) - 1, Math.round(k.ky) - 1, 3, 3, dk ? 'g' : 'y');                               // knee joint
    const X = Math.round(k.ax), Y = Math.round(k.ay); rect(g, X - 3, Y - 1, 6, 2, dk ? 'z' : 'g'); set(g, X - 3, Y - 1, dk ? 'g' : 'u');   // foot
  };
  leg(0);
  // hips and body: rust-red box with a darker underside and rivets
  rect(g, 8, 16 + bob, 11, 4, 'q');
  rect(g, 6, 9 + bob, 15, 8, 'r'); rect(g, 6, 15 + bob, 15, 2, 'q'); rect(g, 19, 9 + bob, 2, 8, 'q'); rect(g, 7, 9 + bob, 12, 1, 'p');
  for (const x of [8, 17]) set(g, x, 11 + bob, 'y');
  rect(g, 11, 12 + bob, 5, 2, 'z'); set(g, 12, 12 + bob, 'l'); set(g, 14, 12 + bob, firing ? 'c' : 'l');   // chest vent
  leg(1);
  // head: a crt box with one big eye, antenna
  rect(g, 8, 2 + bob, 11, 7, 'c'); rect(g, 8, 7 + bob, 11, 2, 'u'); rect(g, 17, 2 + bob, 2, 7, 'u'); rect(g, 9, 2 + bob, 8, 1, 'w');
  rect(g, 9, 4 + bob, 5, 3, 'z'); rect(g, 10, 5 + bob, 2, 1, 'y'); set(g, 10, 4 + bob, 'o'); set(g, 11, 4 + bob, 'o');   // the eye, looking left
  set(g, 15, 1 + bob, 'u'); set(g, 15, 0 + bob, ph < 0.5 ? 'y' : 'o');
  // arm cannon, forward
  rect(g, 2, 11 + bob, 7, 3, 'u'); rect(g, 2, 13 + bob, 7, 1, 'z'); rect(g, 1, 11 + bob, 1, 3, 'z'); rect(g, 8, 10 + bob, 3, 5, 'z'); set(g, 9, 11 + bob, 'u');
  if (firing) { set(g, 0, 12 + bob, 'l'); set(g, 1, 12 + bob, 'c'); }
  return rowsOf(outline(g));
}
// drone: a fat bug with a spinning rotor, a teal lamp eye, a dangling gun pod. fr 0..2
function drone(fr) {
  const g = PX(19, 14);
  const rot = [[2, 17], [5, 14], [8, 11]][fr];
  rect(g, rot[0], 1, rot[1] - rot[0], 1, 'u'); set(g, 9, 2, 'z'); set(g, 9, 1, 'z');
  rect(g, 4, 3, 11, 6, 'y'); rect(g, 4, 7, 11, 2, 'o'); rect(g, 5, 3, 9, 1, 'w'); rect(g, 13, 3, 2, 6, 'o');
  rect(g, 6, 5, 3, 2, 'z'); set(g, 6, 5, 'l'); set(g, 7, 5, 'c');                       // eye, looking left
  rect(g, 3, 4, 1, 4, 'z'); rect(g, 15, 4, 1, 4, 'z');
  rect(g, 8, 9, 3, 2, 'z'); set(g, 9, 11, fr === 1 ? 'l' : 't');                         // gun pod
  set(g, 5, 9, 'z'); set(g, 13, 9, 'z'); set(g, 4, 10, 'z'); set(g, 14, 10, 'z');       // little legs
  return rowsOf(outline(g));
}
// scout: a cream dart with a red canopy and a thruster flame behind. fr 0..1
function scout(fr) {
  const g = PX(17, 11);
  rect(g, 3, 4, 10, 4, 'c'); rect(g, 3, 7, 10, 1, 'u'); rect(g, 1, 5, 2, 2, 'c'); set(g, 0, 6, 'u');   // hull, nose left
  rect(g, 5, 2, 5, 2, 'r'); set(g, 6, 2, 'p'); set(g, 5, 3, 'q');                         // canopy
  rect(g, 8, 8, 4, 1, 'u'); set(g, 11, 9, 'z'); rect(g, 9, 3, 3, 1, 'u');                  // fins
  set(g, 4, 5, 'z'); set(g, 4, 6, 'r');                                                   // nose lamp
  const fl = fr ? 3 : 2; rect(g, 13, 5, fl, 2, 'y'); set(g, 13 + fl, 5 + (fr ? 0 : 1), 'o'); set(g, 13, 5, 'c');
  return rowsOf(outline(g));
}
const ESZ = { A: [17, 11], B: [19, 14], C: [26, 32] };
const ENR = { A: [scout(0), scout(1)], B: [drone(0), drone(1), drone(2)], C: [0, 1, 2, 3].map(k => walker(k / 4, false)).concat([walker(0, true)]) };
const enFrame = e => e.type === 'C' ? (e.stop > 0 ? 4 : ((e.t * 5) | 0) % 4) : e.type === 'B' ? ((e.t * 18) | 0) % 3 : ((e.t * 12) | 0) % 2;
const PTS = { A: 30, B: 20, C: 10 };
const ECOL = { A: [PAL.c, PAL.w, PAL.r], B: [PAL.y, PAL.o, PAL.w], C: [PAL.r, PAL.p, PAL.m] };
const SAUCER_R = [["......kkkk......","....kkllllkk....","..kkttttttttkk..",".kryrkyrkyrkyrk.","kkkkkkkkkkkkkkkk","..kddk....kddk..","...kk......kk..."],
  ["......kkkk......","....kkllllkk....","..kkttttttttkk..",".kyrykryykrykyk.","kkkkkkkkkkkkkkkk","..kddk....kddk..","...kk......kk..."]];
const PWR = {
  rapid: ["..kkk..","..kck..",".kkbkk.","kbbbbbk","kbwwwbk","kbbbbbk",".kkkkk."],
  badge: ["...k...","..kyk..","kkywykk","kyyyyyk",".kyyyk.","kyk.kyk","kk...kk"],
  spread: [".....y.","....k..","..kkkk.",".krrrrk",".kwwwwk",".krrrrk","..kkkk."],
  hat: [".......","..kkk..",".kbbbk.",".kyyyk.","kbbbbbk","kkkkkkk","......."]
};
const PW_LABEL = { rapid: 'RAPID FIRE', badge: 'BADGE', spread: 'SPREAD SHOT', hat: 'EXTRA LIFE' };
const TUMBLE_R = [["..kbk.b.",".b.k.bk.","kb.bbk.b","b.kbbkbk",".bk.b.bk","k.bbk..b",".bk.b.b.","..bkb..."],
  ["...bkb..",".b.b.kb.","b..kbb.k","kbkbbk.b","b.kbbkb.","b.kbb.bk",".kb.k.b.","..b.kb.."]];
const POW_R = ["...y...", ".y.w.y.", "..wcw..", "ywcccwy", "..wcw..", ".y.w.y.", "...y..."];

// ---- for the engine: every sprite as horizontal runs of one colour, facing right and mirrored ----
const hexOf = (c) => parseInt(c.slice(1), 16);
/** rows of palette letters -> { w, h, runs: [x, y, len, colour, letter] } */
function runsOf(rows, flip = false) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)), runs = [];
  for (let j = 0; j < h; j++) {
    const row = flip ? rows[j].padEnd(w, '.').split('').reverse().join('') : rows[j];
    let i = 0;
    while (i < row.length) {
      const ch = row[i];
      if (ch === '.' || !PAL[ch]) { i++; continue; }
      let k = i + 1; while (k < row.length && row[k] === ch) k++;
      runs.push([i, j, k - i, hexOf(PAL[ch]), ch]); i = k;
    }
  }
  return { w, h, runs };
}
const both = (rows) => ({ r: runsOf(rows), l: runsOf(rows, true) });
const COW = {}; for (const k of COW_KEYS) { COW[k] = {}; for (const a of ['mid', 'high']) COW[k][a] = both(cowRows(k, a)); }
const ENS = { A: ENR.A.map(both), B: ENR.B.map(both), C: ENR.C.map(both) };
const SAUCER = SAUCER_R.map((r) => runsOf(r));
const PWS = Object.fromEntries(Object.entries(PWR).map(([k, r]) => [k, runsOf(r)]));
const TUMBLE = TUMBLE_R.map((r) => runsOf(r));
const HAT = runsOf(['..kkk..', '.kbbbk.', '.kyyyk.', 'kbbbbbk', 'kkkkkkk']);
const POW = runsOf(POW_R);
const HEX = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, hexOf(v)]));

export { PAL, HEX, COW, COW_H, COW_MUZZLE, ENS, ESZ, enFrame, PTS, ECOL, SAUCER, PWS, PW_LABEL, TUMBLE, HAT, POW, runsOf };
