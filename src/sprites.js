// Clankslinger sprite shapes: pixel puppets built from code (palette letters), drawn as lit runs by the engine.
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
  // f: ph (walk phase 0..1) | air ('up' | 'down') | land (a crouch on landing) | breath; aim: 'mid' | 'high' | 'up'
  const g = PX(28, 40);
  const walk = f.ph != null;
  // the body rides on the step: down as each foot plants, up as it passes; a landing squashes it
  const bob = f.land ? 2 : f.air ? 0 : walk ? Math.round(1 - Math.abs(Math.cos(f.ph * Math.PI * 2))) : 0;
  const lean = walk ? 1 : f.air === 'up' ? 1 : 0;        // he leans into the run
  const hx = 12, hy = 23 + bob, GY = 37;
  const foot = p => {
    if (f.land) return p ? [hx + 4, GY] : [hx - 4, GY];
    if (f.air === 'up') return p ? [hx + 5, GY - 6] : [hx - 4, GY - 1];
    if (f.air === 'down') return p ? [hx + 4, GY - 2] : [hx - 4, GY - 4];
    if (!walk) return p ? [hx + 2, GY] : [hx - 2, GY];
    const q = (f.ph + (p ? 0 : 0.5)) % 1;
    if (q < 0.5) { const u = q / 0.5; return [hx + 6 - u * 12, GY]; }                      // planted, sliding back
    const u = (q - 0.5) / 0.5; return [hx - 6 + u * 12, GY - Math.sin(u * Math.PI) * 5];  // swinging through, lifted
  };
  const leg = (p) => {
    const [ax, ay] = foot(p), k = ik(hx + (p ? 1 : -1) * 0.5, hy, ax, ay, 7.5, 7.5, 1);
    const dark = !p, base = dark ? 'h' : 'g', hi = dark ? 'g' : 'n';
    seg(g, hx + (p ? 1 : -1) * 0.5, hy, k.kx, k.ky, 4, a => a === 3 ? hi : base);
    seg(g, k.kx, k.ky, k.ax, k.ay - 2, 3, a => a === 2 ? hi : base);
    const X = Math.round(k.ax), Y = Math.round(k.ay);
    rect(g, X - 1, Y - 3, 3, 3, dark ? 'a' : 'b'); set(g, X + 1, Y - 3, dark ? 'b' : 'i');
    rect(g, X - 2, Y, 6, 1, 'a'); rect(g, X - 1, Y - 1, 4, 1, dark ? 'a' : 'b'); set(g, X + 3, Y - 1, 'a');
    set(g, X - 3, Y - 1, 'y');
  };
  const L = lean, T0 = 14 + bob;                          // the upper body's offset and top
  // the free arm, behind the body, swinging against the legs
  const swing = walk ? Math.sin(f.ph * Math.PI * 2) : f.air === 'up' ? -1 : f.air === 'down' ? 0.6 : 0;
  { const sx0 = 11 + L, sy0 = T0 + 2, ex = sx0 - 2 * swing, ey = sy0 + 5, hx2 = ex + (swing < 0 ? -1 : 2) * Math.abs(swing) * 2, hy2 = ey + 4 - Math.abs(swing);
    seg(g, sx0, sy0, ex, ey, 3, 'a'); seg(g, ex, ey, hx2, hy2, 2, 'a'); rect(g, Math.round(hx2) - 1, Math.round(hy2), 2, 2, 's'); }
  leg(0);
  // the duster's tail, flapping behind: more on the run and in the air
  const sw = (f.coat || 0) + (walk ? 0.6 : 0) + (f.air ? 1.2 : 0);
  for (let y = 15 + bob; y < 30 + bob; y++) { const t = (y - 15 - bob) / 15, back = Math.round(8 + L - t * 2 - sw * t * 3), front = y > 25 + bob ? 9 + Math.round((y - 25 - bob) * 0.4) : 12; for (let x = back; x < front; x++) set(g, x, y, x === back ? 'i' : x < back + 2 ? 'b' : 'a'); }
  const by = f.breath ? -1 : 0;
  rect(g, 10 + L, T0 + by, 6, 10 - by, 't'); for (let y = T0 + by; y < 24 + bob; y++) set(g, 15 + L, y, 'l'); set(g, 11 + L, T0 + 1, 'd'); set(g, 11 + L, T0 + 2, 'd');
  for (let y = T0 + by; y < 24 + bob; y++) { set(g, 9 + L, y, 'b'); set(g, 10 + L, y, 'b'); set(g, 11 + L, y, 'a'); }
  for (let y = T0 + by; y < 27 + bob; y++) set(g, 16 + L, y, y < T0 + 2 ? 'b' : 'i');
  rect(g, 12, 23 + bob, 4, 1, 'a'); set(g, 14, 23 + bob, 'y');
  leg(1);
  rect(g, 9, 23 + bob, 2, 4, 'a'); set(g, 9, 23 + bob, 'b');
  // head: a bandana pulled up over the nose, dark shades with a glint, the hat
  const H0 = bob + by, hX = L;
  rect(g, 11 + hX, 6 + H0, 6, 6, 'f');                                             // face
  rect(g, 11 + hX, 6 + H0, 1, 4, 'a'); set(g, 12 + hX, 6 + H0, 'a'); set(g, 13 + hX, 8 + H0, 's'); set(g, 13 + hX, 9 + H0, 's');   // hair, ear
  rect(g, 13 + hX, 7 + H0, 5, 2, 'k'); set(g, 18 + hX, 7 + H0, 'k'); set(g, 16 + hX, 7 + H0, 'l'); set(g, 17 + hX, 7 + H0, 'c');   // shades
  set(g, 12 + hX, 7 + H0, 'k');                                                    // the arm of the shades
  rect(g, 12 + hX, 9 + H0, 7, 3, 'r'); set(g, 18 + hX, 9 + H0, 'r'); rect(g, 12 + hX, 11 + H0, 6, 1, 'q'); set(g, 15 + hX, 10 + H0, 'p');   // bandana over nose and mouth
  rect(g, 11 + hX, 12 + H0, 6, 2, 'r'); set(g, 11 + hX, 13 + H0, 'q');            // its neck fold
  const flap = walk || f.air ? (f.ph != null && bob ? 1 : 0) + (f.air ? -1 : 0) : 0;
  set(g, 10 + hX, 10 + H0, 'r'); set(g, 9 + hX, 10 + H0 + flap, 'r'); set(g, 8 + hX, 11 + H0 + flap, 'q'); if (walk || f.air) set(g, 7 + hX, 11 + H0 + flap * 2, 'r');   // the knot's tails
  rect(g, 13 + hX, 6 + H0, 4, 1, 's');
  rect(g, 10 + hX, 2 + H0, 7, 3, 'b'); rect(g, 11 + hX, 1 + H0, 5, 1, 'b'); set(g, 13 + hX, 1 + H0, 'a');
  for (let y = 1; y < 5; y++) set(g, 10 + hX, y + H0, 'a'); set(g, 15 + hX, 2 + H0, 'i'); set(g, 16 + hX, 3 + H0, 'i');
  rect(g, 10 + hX, 4 + H0, 7, 1, 'a');
  rect(g, 6 + hX, 5 + H0, 15, 1, 'b'); set(g, 6 + hX, 4 + H0, 'b'); set(g, 20 + hX, 6 + H0, 'b'); set(g, 21 + hX, 6 + H0, 'b'); rect(g, 7 + hX, 5 + H0, 3, 1, 'a'); set(g, 19 + hX, 5 + H0, 'i');
  // the gun arm
  const sy = 15 + bob + by, sx = 13 + L;
  if (f.aim === 'up') {                                   // straight up, past the brim
    seg(g, sx, sy, sx + 5, sy - 1, 3, a => a === 2 ? 'i' : 'b');
    seg(g, sx + 5, sy - 1, sx + 6, sy - 7, 3, a => a === 0 ? 'b' : 'i');
    rect(g, sx + 5, sy - 9, 3, 2, 'f');
    for (let i = 0; i < 6; i++) { set(g, sx + 6, sy - 10 - i, i < 1 ? 'z' : 'u'); set(g, sx + 7, sy - 10 - i, 'c'); }
  } else if (f.aim === 'high') {
    seg(g, sx, sy, sx + 4, sy + 2, 3, a => a === 2 ? 'i' : 'b');
    seg(g, sx + 4, sy + 2, sx + 7, sy - 1, 3, a => a === 0 ? 'b' : 'i');
    rect(g, sx + 7, sy - 2, 2, 2, 'f');
    for (let i = 0; i < 5; i++) { set(g, sx + 8 + i, sy - 3 - i, 'u'); set(g, sx + 9 + i, sy - 3 - i, i < 1 ? 'z' : 'c'); }
    set(g, sx + 7, sy - 1, 'z');
  } else {
    seg(g, sx, sy, sx + 3, sy + 4, 3, a => a === 2 ? 'i' : 'b');
    seg(g, sx + 3, sy + 4, sx + 7, sy + 4, 3, a => a === 0 ? 'i' : 'b');
    rect(g, sx + 7, sy + 3, 2, 3, 'f');
    rect(g, sx + 8, sy + 2, 6, 1, 'c'); rect(g, sx + 8, sy + 3, 6, 1, 'u'); set(g, sx + 8, sy + 4, 'z'); set(g, sx + 9, sy + 4, 'z'); set(g, sx + 10, sy + 3, 'z');
  }
  return rowsOf(outline(g));
}
// the cowboy: 28 x 40, facing right. idle (breathing), an eight-step run, rising, falling, a landing crouch
const WALK_N = 8;
const COW_KEYS = ['idle0', 'idle1', ...Array.from({ length: WALK_N }, (_, i) => 'walk' + i), 'jumpU', 'jumpD', 'land'];
const COW_LEGS = Object.fromEntries(COW_KEYS.map(k => [k, 1]));
const cowSpec = k => k === 'jumpU' ? { air: 'up', coat: -1 } : k === 'jumpD' ? { air: 'down', coat: 1 } : k === 'land' ? { land: true } : k[0] === 'i' ? { breath: +k[4] } : { ph: +k.slice(4) / WALK_N, coat: Math.sin(+k.slice(4) / WALK_N * Math.PI * 2) };
const AIMS = ['mid', 'high', 'up'];
const COW_ROWS = {}; for (const k of COW_KEYS) for (const a of AIMS) COW_ROWS[k + a] = cowboy({ ...cowSpec(k), aim: a });
const cowRows = (legs, aim) => COW_ROWS[legs + aim];
const COW_H = 40;
/** where the barrel ends, per pose: the run leans and bobs, so the muzzle moves with it */
const muzzleOf = (legs, aim) => { const rows = COW_ROWS[legs + aim]; let best = null;
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) if (rows[y][x] === 'c') { if (!best || (aim === 'up' ? y < best[1] : aim === 'high' ? x - y > best[0] - best[1] : x > best[0])) best = [x, y]; }
  return best || [27, 17]; };
const COW_MUZZLE = {}; for (const k of COW_KEYS) { COW_MUZZLE[k] = {}; for (const a of AIMS) COW_MUZZLE[k][a] = muzzleOf(k, a); }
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
const COW = {}; for (const k of COW_KEYS) { COW[k] = {}; for (const a of AIMS) COW[k][a] = both(cowRows(k, a)); }
const ENS = { A: ENR.A.map(both), B: ENR.B.map(both), C: ENR.C.map(both) };
const SAUCER = SAUCER_R.map((r) => runsOf(r));
const PWS = Object.fromEntries(Object.entries(PWR).map(([k, r]) => [k, runsOf(r)]));
const TUMBLE = TUMBLE_R.map((r) => runsOf(r));
const HAT = runsOf(['..kkk..', '.kbbbk.', '.kyyyk.', 'kbbbbbk', 'kkkkkkk']);
const POW = runsOf(POW_R);
const HEX = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, hexOf(v)]));

export { WALK_N, PAL, HEX, COW, COW_H, COW_MUZZLE, ENS, ESZ, enFrame, PTS, ECOL, SAUCER, PWS, PW_LABEL, TUMBLE, HAT, POW, runsOf };
