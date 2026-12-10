/* ---- sprites: the game's pixel-puppet method (palette letters, posed parts, outline) ---- */
const TAU = Math.PI * 2;
const PAL = {
  k:'#40201A', c:'#FCE9B8', y:'#FBCA54', r:'#F24856', o:'#F58856', t:'#1DAFBA', d:'#1B7C83',
  l:'#43C8CF', b:'#89482C', m:'#682D28', p:'#F7746C', g:'#426866', u:'#958277', w:'#FCE28F',
  f:'#F5C366', n:'#246D70', e:'#1B8A92',
  a:'#5A2A1E', i:'#C07A44', s:'#D9955A', v:'#4A1C20', x:'#8E4034', q:'#B02C3E', z:'#5B4A4E', h:'#2A3A3A',
  H:'#1A2424'
};
const RGB = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16))]));
const PX = (w, h) => { const g = Array.from({ length: h }, () => Array(w).fill('.')); g.w = w; g.h = h; g.ox = 0; g.oy = 0; return g; };
const set = (g, x, y, c) => { y = Math.round(y + g.oy); x = Math.round(x + g.ox + (g.sh && y < g.shP ? (g.shP - y) * g.sh : 0)); if (x >= 0 && y >= 0 && x < g.w && y < g.h) g[y][x] = c; };   // v19: g.sh leans every row above g.shP forward
const rect = (g, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(g, x + i, y + j, c); };
function seg(g, x0, y0, x1, y1, w, col) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= n; s++) { const t = s / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    for (let a = 0; a < w; a++) set(g, x - (w - 1) / 2 + a, y, typeof col === 'function' ? col(a, t) : col); }
}
function segV(g, x0, y0, x1, y1, w, col) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= n; s++) { const t = s / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    for (let a = 0; a < w; a++) set(g, x, y - (w - 1) / 2 + a, typeof col === 'function' ? col(a, t) : col); }
}
function ik(hx, hy, ax, ay, L1, L2, fwd) {
  let dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy); const m = L1 + L2 - 0.01;
  if (d > m) { dx = dx / d * m; dy = dy / d * m; d = m; }
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), th = Math.atan2(dy, dx) - a * fwd;
  return { kx: hx + Math.cos(th) * L1, ky: hy + Math.sin(th) * L1 };
}
function outline(g) {
  const o = g.map(r => r.slice()); o.w = g.w; o.h = g.h;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g[y][x] !== '.') continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== '.' && g[y + b][x + a] !== 'k')) o[y][x] = 'k';
  }
  return o;
}

/* the cowboy, seated: the game's own head, hat, bandana, duster and arms; one leg bent over the saddle */
const RT = 10;   // headroom in the rider grid, so a raised gun has room
function armTo(sx, sy, hx, hy) { const a = ik(sx, sy, hx, hy, 5, 4.6, 1), b = ik(sx, sy, hx, hy, 5, 4.6, -1); return a.ky >= b.ky ? a : b; }

/* the guns, drawn along the barrel: u runs out from the hand toward the muzzle, v across it (positive is the grip side) */
const WEAPONS = { rev: 'Revolver', shot: '12-gauge', lever: 'Lever rifle', blast: 'Alien blaster', tesla: 'Lightning rod', blade: 'Arc saber', whip: 'Bullwhip', nade: 'Grenades' };
const SWING = { whip: 1, nade: 1, blade: 1 };
/* v22: lit colours that glow at night instead of taking the scene's tint: the arc saber's amber edge and white-hot core, the lightning rod's violet arc and its core */
const GLOW = 'K0_|-/';
PAL['_'] = '#FF8A2A'; PAL['|'] = '#FFF1C8'; PAL['-'] = '#B57CFF'; PAL['/'] = '#F2E6FF';
for (const k of '_|-/') RGB[k] = [1, 3, 5].map(i => parseInt(PAL[k].slice(i, i + 2), 16));   // weapons that are swung or thrown, not fired: no muzzle flash, no smoke
function drawGun(g, ox, oy, dx, dy, kind) { const px = -dy, py = dx, at = (u, v, c) => set(g, ox + dx * u + px * v, oy + dy * u + py * v, c);
  if (kind === 'shot') {   // double barrel side by side, walnut fore-end and stock
    for (let u = -4; u <= 0; u++) { at(u, 0.6, u === -4 ? 'a' : 'i'); at(u, 1.6, u > -3 ? 'b' : 'a'); } at(-4, 2.4, 'a'); at(-3, 2.4, 'b');
    for (let u = 1; u <= 13; u++) { at(u, -0.6, u === 13 ? 'u' : 'c'); at(u, 0.6, u === 13 ? 'h' : 'z'); }
    for (let u = 2; u <= 6; u++) at(u, 1.5, u === 2 ? 'a' : 'b'); at(1, 1.5, 'z'); at(0.5, -1.4, 'z');
    return 14.5; }
  if (kind === 'blast') {  // a teal ray gun: bulb body, fins, ringed emitter, a glowing tip
    for (let u = 1; u <= 5; u++) for (const v of [-1.4, -0.5, 0.5, 1.4]) { if ((u === 1 || u === 5) && Math.abs(v) > 1) continue; at(u, v, Math.abs(v) > 1 ? 'd' : v < 0 ? 'l' : 't'); }
    at(2, -2.3, 'n'); at(3, -2.3, 'd'); at(2, 2.3, 'n');
    for (let u = 6; u <= 8; u++) { at(u, -0.6, u === 7 ? 'g' : 'e'); at(u, 0.6, u === 7 ? 'h' : 'n'); }
    at(9, -0.6, 'l'); at(9, 0.6, 'c'); at(1, 2.3, 'z'); at(0, 2.3, 'z');
    return 10; }
  if (kind === 'lever') {  // v22: a lever-action rifle: walnut stock, brass receiver, the lever loop under the grip, a long blued barrel and its magazine tube
    for (let u = -5; u <= 0; u++) { at(u, 0.6, u === -5 ? 'a' : 'i'); at(u, 1.6, u > -3 ? 'b' : 'a'); } at(-5, 2.4, 'a'); at(-4, 2.4, 'b');
    for (let u = 1; u <= 3; u++) { at(u, -0.6, 'y'); at(u, 0.6, u === 2 ? 'w' : 'f'); } at(1, 1.6, 'z'); at(2, 2.4, 'z'); at(0, 2.4, 'z'); at(1, 2.8, 'z');
    for (let u = 4; u <= 16; u++) { at(u, -0.6, u === 16 ? 'u' : 'h'); at(u, 0.6, u < 11 ? (u % 3 ? 'b' : 'a') : u === 16 ? 'h' : 'z'); }
    at(15, -1.4, 'u');
    return 17; }
  if (kind === 'tesla') {  // v22: the lightning rod: a gunmetal body wound with copper coils, two brass prongs, a violet bulb crackling at the tip
    for (let u = 0; u <= 7; u++) { at(u, -0.6, 'h'); at(u, 0.6, 'z'); }
    for (const u of [2, 4, 6]) { at(u, -1.5, 'i'); at(u, -0.6, 'i'); at(u, 0.6, 'x'); at(u, 1.5, 'x'); }
    at(8, -1.2, 'y'); at(9, -1.6, 'y'); at(8, 1.2, 'f'); at(9, 1.6, 'f');
    at(9, 0, '-'); at(10, -0.5, '/'); at(10, 0.5, '-'); at(11, 0, '-');
    at(1, 1.6, 'z'); at(0, 2.4, 'z');
    return 11; }
  if (kind === 'blade') {  // v22: the arc saber: a brass guard and a gunmetal grip, and a blade of amber light with a white-hot core
    at(-1, 0, 'y'); for (let u = 0; u <= 2; u++) { at(u, -0.5, u === 1 ? 'u' : 'z'); at(u, 0.5, 'z'); }
    for (const v of [-1.6, -0.6, 0.6, 1.6]) at(3, v, Math.abs(v) > 1 ? 'f' : 'y');
    for (let u = 4; u <= 15; u++) { at(u, -0.5, '|'); at(u, 0.5, u === 15 ? '|' : '_'); }
    at(16, 0, '_');
    return 16; }
  if (kind === 'whip') {   // the bullwhip's braided handle; the lash itself is drawn live in the scene
    at(-1, 0, 'z'); for (let u = 0; u <= 4; u++) { at(u, -0.5, u % 2 ? 'b' : 'a'); at(u, 0.5, 'a'); } at(5, 0, 'm');
    return 5.5; }
  if (kind === 'nade') {   // a round iron grenade with a short lit fuse
    for (let u = 0; u <= 4; u++) for (let v = -2; v <= 2; v++) { const q = (u - 2) * (u - 2) + v * v; if (q > 5) continue; at(u, v, q < 2 && u < 2 && v < 0 ? 'u' : u + v > 2 ? 'h' : 'g'); }
    at(2, -3, 'z'); at(2.6, -3.8, 'y');
    return 2; }
  for (let u = 1; u <= 6; u++) { at(u, -0.6, 'c'); at(u, 0.6, 'u'); }   // the revolver
  at(2, 1.5, 'z'); at(1, 1.6, 'z');
  return 7.5; }
/* ---- the look: accessory slots for the hero, each with kinds and colour ramps; the rider and the hero on foot both wear it ---- */
const SW = {
  brown: ['#5A2A1E', '#89482C', '#C07A44'], tan: ['#8E6A3E', '#C09A62', '#E8CB94'], black: ['#141016', '#2A2630', '#4C4654'],
  cream: ['#A8977A', '#D8CBAA', '#FCE9B8'], grey: ['#4A4A54', '#767884', '#A6A8B2'], oxblood: ['#4A1C20', '#7A2630', '#A8424A'],
  red: ['#B02C3E', '#F24856', '#F7746C'], rust: ['#8E4034', '#C8603C', '#F58856'], mustard: ['#A8781E', '#E0A93A', '#FBCA54'],
  sage: ['#246D70', '#426866', '#6A8E8A'], teal: ['#1B7C83', '#1DAFBA', '#43C8CF'], denim: ['#22345A', '#3A5688', '#6282BA'],
  purple: ['#3A1E4C', '#62367A', '#9060AC'], white: ['#B8AE9A', '#E8E0CC', '#FFF8E8'],
  gold: ['#A8781E', '#FBCA54', '#FCE28F'], silver: ['#6E7480', '#B4BAC4', '#EEF2F6'], copper: ['#7A3A22', '#C06A3A', '#EAA070'], gunmetal: ['#2A2E34', '#4E5660', '#7E8892'],
};
const SWN = { brown: 'Brown', tan: 'Tan', black: 'Black', cream: 'Cream', grey: 'Grey', oxblood: 'Oxblood', red: 'Red', rust: 'Rust', mustard: 'Mustard', sage: 'Sage', teal: 'Teal', denim: 'Denim', purple: 'Purple', white: 'White', gold: 'Gold', silver: 'Silver', copper: 'Copper', gunmetal: 'Gunmetal' };
/* each slot owns three palette letters: dark, mid, light */
const SLOTS = [
  { k: 'hat', label: 'Hat', L: '123', kinds: [['cattleman', 'Cattleman'], ['gambler', 'Gambler'], ['tengallon', 'Ten-gallon'], ['sombrero', 'Sombrero'], ['bowler', 'Bowler'], ['tin', 'Tin helmet'], ['none', 'No hat']], cols: ['brown', 'tan', 'black', 'cream', 'grey', 'oxblood', 'sage'], plain: ['none'] },
  { k: 'eyes', label: 'Eyes', kinds: [['shade', 'Hat shadow'], ['goggles', 'Goggles'], ['shades', 'Shades'], ['eyes', 'Bare'], ['patch', 'Eye patch'], ['visor', 'Visor']] },
  { k: 'mask', label: 'Face', L: 'ABC', kinds: [['neck', 'Neck bandana'], ['bandana', 'Bandana mask'], ['kerchief', 'Neckerchief'], ['scarf', 'Long scarf'], ['mustache', 'Mustache'], ['beard', 'Beard'], ['none', 'Clean']], cols: ['red', 'rust', 'mustard', 'sage', 'teal', 'denim', 'purple', 'black', 'white'], plain: ['mustache', 'beard', 'none'] },
  { k: 'coat', label: 'Coat', L: '456', kinds: [['duster', 'Duster'], ['poncho', 'Poncho'], ['vest', 'Vest'], ['none', 'Shirt only']], cols: ['brown', 'tan', 'black', 'grey', 'oxblood', 'sage', 'denim', 'cream'], plain: ['none'] },
  { k: 'shirt', label: 'Shirt', L: '789', cols: ['teal', 'white', 'cream', 'red', 'denim', 'black', 'mustard', 'purple', 'brown', 'grey'] },
  { k: 'belt', label: 'Belt', L: 'OPQ', kinds: [['belt', 'Belt'], ['gunbelt', 'Gun belt'], ['bandolier', 'Bandolier'], ['sash', 'Sash']], cols: ['brown', 'tan', 'black', 'oxblood', 'red', 'mustard'] },
  { k: 'badge', label: 'Badge', L: 'UVW', kinds: [['none', 'None'], ['star', 'Star'], ['gear', 'Gear'], ['shield', 'Shield']], cols: ['gold', 'silver', 'copper'], plain: ['none'] },
  { k: 'armor', label: 'Armor', L: 'XYZ', kinds: [['none', 'None'], ['pauldron', 'Pauldron'], ['pads', 'Shoulder pads'], ['clank', 'Clank plate']], cols: ['rust', 'copper', 'gunmetal', 'brown', 'black'], plain: ['none'] },
  { k: 'pants', label: 'Pants', L: 'DEF', cols: ['sage', 'denim', 'brown', 'tan', 'black', 'grey', 'oxblood', 'purple'] },
  { k: 'boots', label: 'Boots', L: 'GIJ', kinds: [['riding', 'Riding'], ['tall', 'Tall'], ['moccasin', 'Moccasins']], cols: ['brown', 'tan', 'black', 'oxblood', 'grey'] },
  { k: 'spurs', label: 'Spurs', L: 'RST', kinds: [['small', 'Spurs'], ['big', 'Big rowels'], ['none', 'None']], cols: ['gold', 'silver', 'copper', 'gunmetal'], plain: ['none'] },
  { k: 'gloves', label: 'Gloves', L: 'LMN', kinds: [['none', 'Bare hands'], ['gloves', 'Gloves'], ['gauntlets', 'Gauntlets']], cols: ['brown', 'tan', 'black', 'cream', 'grey'], plain: ['none'] },
  { k: 'gun', label: 'Weapon', kinds: Object.entries(WEAPONS) },
];
const SLOT = Object.fromEntries(SLOTS.map(s => [s.k, s]));
/* v19: the hero as Art drew him: hat shadow over the eyes, a red neck bandana, a tattered tan duster, dark purple pants */
const LOOK0 = { hat: 'cattleman', hatC: 'brown', eyes: 'shade', mask: 'neck', maskC: 'red', coat: 'duster', coatC: 'tan', shirtC: 'brown', belt: 'belt', beltC: 'brown',
  badge: 'none', badgeC: 'gold', armor: 'none', armorC: 'rust', pantsC: 'purple', boots: 'riding', bootsC: 'brown', spurs: 'none', spursC: 'gold', gloves: 'none', glovesC: 'brown', gun: 'rev' };
/* the look before v19, kept as an outfit */
const LOOKV18 = { eyes: 'goggles', mask: 'bandana', coatC: 'brown', shirtC: 'teal', pantsC: 'sage', spurs: 'small' };
const OUTFITS = [
  ['clank', 'Clankslinger', {}],
  ['nightcoat', 'Night coat', { hat: 'gambler', hatC: 'black', mask: 'neck', maskC: 'teal', coat: 'duster', coatC: 'black', shirtC: 'black', belt: 'gunbelt', beltC: 'brown', armor: 'pads', armorC: 'copper', pantsC: 'grey', boots: 'riding', bootsC: 'brown', gun: 'rev' }],
  ['serape', 'Serape', { hat: 'cattleman', hatC: 'tan', mask: 'neck', maskC: 'rust', coat: 'poncho', coatC: 'tan', shirtC: 'brown', belt: 'bandolier', beltC: 'brown', pantsC: 'sage', gloves: 'gloves', glovesC: 'brown', gun: 'shot' }],
  ['ironclad', 'Clank armor', { hat: 'cattleman', hatC: 'grey', mask: 'neck', maskC: 'red', coat: 'vest', coatC: 'black', shirtC: 'grey', belt: 'gunbelt', beltC: 'brown', armor: 'clank', armorC: 'rust', pantsC: 'purple', gloves: 'none', gun: 'blast' }],
  ['goggles', 'Goggles', LOOKV18],
  ['blackhat', 'Black hat', { hat: 'gambler', hatC: 'black', eyes: 'shades', mask: 'kerchief', maskC: 'black', coat: 'duster', coatC: 'black', shirtC: 'white', belt: 'gunbelt', beltC: 'black', pantsC: 'black', boots: 'tall', bootsC: 'black', spurs: 'big', spursC: 'silver', gloves: 'gloves', glovesC: 'black', gun: 'rev' }],
  ['vaquero', 'Vaquero', { hat: 'sombrero', hatC: 'tan', eyes: 'eyes', mask: 'mustache', coat: 'poncho', coatC: 'rust', shirtC: 'cream', belt: 'sash', beltC: 'red', pantsC: 'brown', boots: 'riding', bootsC: 'tan', spurs: 'big', spursC: 'silver', gloves: 'none', gun: 'shot' }],
  ['lawman', 'Lawman', { hat: 'tengallon', hatC: 'cream', eyes: 'eyes', mask: 'kerchief', maskC: 'denim', coat: 'vest', coatC: 'brown', shirtC: 'white', belt: 'gunbelt', beltC: 'brown', badge: 'star', badgeC: 'gold', pantsC: 'tan', boots: 'riding', bootsC: 'brown', spurs: 'small', spursC: 'gold', gloves: 'gloves', glovesC: 'tan', gun: 'rev' }],
  ['marshal', 'Space marshal', { hat: 'tin', hatC: 'grey', eyes: 'visor', mask: 'scarf', maskC: 'teal', coat: 'duster', coatC: 'grey', shirtC: 'black', belt: 'bandolier', beltC: 'black', badge: 'gear', badgeC: 'silver', pantsC: 'black', boots: 'tall', bootsC: 'black', spurs: 'small', spursC: 'gunmetal', gloves: 'gauntlets', glovesC: 'grey', gun: 'blast' }],
  ['drifter', 'Drifter', { hat: 'bowler', hatC: 'grey', eyes: 'patch', mask: 'beard', coat: 'none', shirtC: 'red', belt: 'belt', beltC: 'tan', pantsC: 'denim', boots: 'moccasin', bootsC: 'tan', spurs: 'none', gloves: 'gauntlets', glovesC: 'tan', gun: 'shot' }],
].map(([id, name, o]) => [id, name, { ...LOOK0, ...o }]);
/* the colours of a look go into the palette under each slot's three letters */
function applyLook(lk) { for (const s of SLOTS) if (s.L) { const r = SW[lk[s.k + 'C']] || SW[SLOT[s.k].cols[0]]; [...s.L].forEach((ch, i) => { PAL[ch] = r[i]; RGB[ch] = [1, 3, 5].map(j => parseInt(r[i].slice(j, j + 2), 16)); }); } }
const lookKey = lk => SLOTS.map(s => (lk[s.k] || '') + (s.L ? ':' + lk[s.k + 'C'] : '')).join(',');
const sl = (k, i) => SLOT[k].L[i];   // a slot's letter: 0 dark, 1 mid, 2 light

/* ---- head parts, drawn on any grid at the head's offset (X, Y); the face block sits at x 11-16, rows 6-11 ---- */
function paintHead(g, X, Y, lk, fl, wind, hang) {
  const p = (x, y, c) => set(g, x + X, y + Y, c), r = (x, y, w, h, c) => rect(g, x + X, y + Y, w, h, c);
  r(11, 6, 6, 6, 'f');
  r(11, 6, 1, 4, 'a'); p(12, 6, 'a'); p(13, 8, 's'); p(13, 9, 's');
  const e = lk.eyes;
  if (e === 'shade') { r(11, 6, 7, 1, 'v'); r(11, 7, 7, 1, 'm'); r(11, 8, 2, 2, 'm'); p(13, 8, 's'); p(17, 8, 'f'); p(18, 8, 's'); p(16, 9, 's'); }   // v19: the brim's shadow hides the eyes
  else if (e === 'goggles') { r(13, 7, 5, 2, 'k'); p(18, 7, 'k'); p(16, 7, 'l'); p(17, 7, 'c'); p(12, 7, 'k'); }
  else if (e === 'shades') { p(17, 7, 'f'); p(17, 8, 'f'); p(18, 8, 's'); r(14, 7, 4, 2, 'k'); p(18, 7, 'k'); p(16, 7, 'z'); r(12, 7, 2, 1, 'k'); }
  else if (e === 'visor') { p(17, 8, 'f'); r(13, 7, 6, 1, 'l'); r(14, 8, 4, 1, 't'); p(18, 7, 'c'); p(12, 7, 'd'); p(19, 7, 'l'); }
  else { p(17, 7, 'f'); p(17, 8, 'f'); p(18, 8, 's'); p(15, 7, 'k'); p(14, 6, 'a'); p(15, 6, 'a');
    if (e === 'patch') { p(16, 7, 'k'); p(15, 8, 'k'); p(13, 6, 'k'); p(12, 7, 'k'); p(14, 6, 'k'); } }
  const m = lk.mask, D = sl('mask', 0), M = sl('mask', 1), Lt = sl('mask', 2);
  const bare = () => { r(12, 9, 6, 3, 'f'); p(17, 9, 'f'); p(17, 10, 'm'); p(16, 11, 's'); p(12, 11, 's'); p(13, 11, 's'); r(12, 12, 5, 2, 'f'); p(12, 13, 's'); p(13, 12, 's'); };
  if (m === 'neck') { bare(); r(11, 12, 7, 2, M); p(16, 12, Lt); p(15, 12, Lt); r(11, 14, 6, 1, M); r(12, 15, 4, 1, M); p(16, 14, D); r(13, 16, 2, 1, D); p(12, 15, D); p(11, 13, D);   // v19: a big triangle on the chest, knot and tails behind
    p(10, 12, M); p(10, 13, D); const n = wind ? 6 : 3;
    for (let i = 0; i < n; i++) { const x = 9 - i, y = 12 + Math.round(wind ? Math.sin(i * 1.1 + fl * 1.4) * 0.8 - i * 0.12 : i * 0.7); p(x, y, i % 2 ? D : M); if (i < n - 2) p(x, y + 1, i % 2 ? M : D); } }
  else if (m === 'bandana') { r(12, 9, 7, 3, M); p(18, 9, M); r(12, 11, 6, 1, D); p(15, 10, Lt); r(11, 12, 6, 2, M); p(11, 13, D);
    p(10, 10, M); p(9, 10 + fl, M); p(8, 11 + fl, D); p(7, 11 + fl * 2, M); if (wind) { p(6, 11 + fl * 2, D); p(5, 10 + fl * 2, M); } }
  else if (m === 'kerchief') { bare(); r(11, 12, 7, 2, M); p(17, 12, Lt); p(18, 13, M); p(18, 14, D); p(17, 14, M); p(10, 12, M); p(9, 12 + Math.max(0, fl), D); if (wind) p(8, 12 + Math.max(0, fl), M); }
  else if (m === 'scarf') { bare(); r(11, 12, 7, 2, M); r(12, 12, 5, 1, Lt); p(11, 13, D);
    for (let i = 0; i < 7; i++) { const x = 10 - i, y = 12 + (hang ? Math.round(i * 0.9) : Math.round(Math.sin(i * 0.9 + fl * 1.4) * 0.8 + i * 0.15)); p(x, y, i % 3 === 2 ? Lt : M); p(x, y + 1, D); } }
  else if (m === 'mustache') { bare(); r(15, 9, 4, 1, 'a'); p(18, 10, 'a'); p(18, 11, 'a'); p(15, 10, 'm'); p(17, 10, 'f'); }
  else if (m === 'beard') { bare(); r(13, 9, 6, 3, 'a'); r(12, 10, 1, 2, 'a'); r(12, 12, 6, 1, 'a'); p(13, 13, 'a'); p(14, 13, 'a'); p(15, 10, 'm'); p(16, 11, 'm'); p(17, 10, 'k'); p(18, 9, 'f'); }
  else bare();
  if (e !== 'shade') r(13, 6, 4, 1, 's'); if (e === 'patch') { p(13, 6, 'k'); p(14, 6, 'k'); }
  if (lk.hat !== 'none') { p(10, 6, 'k'); p(9, 6, 'k'); p(10, 7, 'k'); p(9, 7, 'a'); p(8, 6, 'a'); p(10, 8, 'a'); r(11, 8, 1, 3, 'a'); p(12, 9, 'a'); if (e === 'shade') { p(12, 10, 's'); p(13, 11, 's'); } }   // v19: dark hair under the brim, framing the face   // v19: dark hair sticking out under the brim
  paintHat(g, X, Y, lk.hat);
}
function paintHat(g, X, Y, kind) {
  const p = (x, y, c) => set(g, x + X, y + Y, c), r = (x, y, w, h, c) => rect(g, x + X, y + Y, w, h, c), D = sl('hat', 0), M = sl('hat', 1), Lt = sl('hat', 2);
  if (kind === 'cattleman') { r(10, 2, 7, 3, M); r(11, 1, 5, 1, M); p(13, 1, D); for (let y = 1; y < 5; y++) p(10, y, D); p(15, 2, Lt); p(16, 3, Lt);
    r(10, 4, 7, 1, D); r(6, 5, 15, 1, M); p(6, 4, M); p(20, 6, M); p(21, 6, M); r(7, 5, 3, 1, D); p(19, 5, Lt); }
  else if (kind === 'gambler') { r(10, 2, 7, 3, M); r(11, 2, 6, 1, Lt); for (let y = 2; y < 5; y++) p(10, y, D); r(10, 4, 7, 1, 'k'); r(5, 5, 17, 1, M); r(6, 5, 4, 1, D); p(5, 5, D); p(21, 5, Lt); }
  else if (kind === 'tengallon') { r(10, 0, 7, 5, M); r(11, -1, 5, 1, M); p(13, -1, D); p(12, 0, D); for (let y = -1; y < 5; y++) p(10, y, D); p(15, 0, Lt); p(15, 1, Lt); p(16, 2, Lt);
    r(10, 4, 7, 1, D); p(14, 4, 'y'); r(5, 5, 17, 1, M); p(4, 4, M); p(5, 4, M); p(21, 4, M); p(22, 3, M); r(6, 5, 3, 1, D); p(20, 5, Lt); }
  else if (kind === 'sombrero') { r(12, -1, 3, 1, M); r(11, 0, 5, 1, M); r(10, 1, 7, 4, M); for (let y = 1; y < 5; y++) p(10, y, D); p(11, 0, D); p(15, 1, Lt); p(15, 2, Lt); p(14, 0, Lt);
    r(10, 4, 7, 1, D); p(11, 4, 'y'); p(13, 4, 'y'); p(15, 4, 'y'); r(3, 5, 21, 1, M); r(2, 4, 2, 1, M); p(1, 3, M); r(23, 4, 2, 1, M); p(25, 3, M); r(4, 5, 4, 1, D); p(22, 5, Lt); p(8, 5, 'y'); p(19, 5, 'y'); }
  else if (kind === 'bowler') { r(12, 1, 4, 1, M); r(10, 2, 7, 3, M); for (let y = 2; y < 5; y++) p(10, y, D); p(11, 1, D); p(14, 1, Lt); p(15, 2, Lt); p(16, 3, Lt); r(10, 4, 7, 1, 'k'); r(8, 5, 11, 1, M); p(8, 4, M); p(18, 4, M); r(8, 5, 2, 1, D); }
  else if (kind === 'tin') { r(12, 0, 4, 1, M); r(11, 1, 6, 1, M); r(10, 2, 8, 3, M); r(9, 3, 2, 4, D); r(10, 5, 9, 1, D); p(18, 5, M); p(14, -1, 'u'); p(14, -2, 'r');
    p(15, 1, Lt); p(16, 2, Lt); p(17, 3, Lt); p(14, 0, Lt); p(11, 3, Lt); p(13, 4, Lt); p(15, 4, Lt); p(17, 4, Lt); p(12, 2, D); }
  else { r(11, 4, 6, 2, 'a'); r(10, 5, 2, 3, 'a'); p(12, 3, 'a'); p(13, 3, 'm'); p(15, 3, 'a'); p(17, 5, 'a'); p(13, 4, 'm'); p(16, 4, 'm'); p(17, 6, 'a'); }
}
/* body extras shared by both figures: badge on the chest, a bandolier across it */
function paintBadge(g, x, y, kind) { const D = sl('badge', 0), M = sl('badge', 1), Lt = sl('badge', 2);
  if (kind === 'star') { set(g, x, y, Lt); set(g, x - 1, y, M); set(g, x + 1, y, M); set(g, x, y - 1, M); set(g, x, y + 1, D); }
  else if (kind === 'gear') { for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) set(g, x + a, y + b, (a + b) % 2 ? M : D); set(g, x, y, Lt); set(g, x - 1, y - 1, Lt); }
  else if (kind === 'shield') { set(g, x, y - 1, Lt); set(g, x + 1, y - 1, M); set(g, x, y, M); set(g, x + 1, y, D); set(g, x, y + 1, D); } }
function paintBandolier(g, x0, y0, x1, y1) { const n = Math.round(Math.hypot(x1 - x0, y1 - y0)), D = sl('belt', 0);
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; set(g, x, y, i % 2 ? 'y' : D); set(g, x, y + 1, D); } }
/* the hand: skin, or the glove's colour; gauntlets add a flared cuff */
const handC = (lk, dark) => lk.gloves === 'none' ? (dark ? 's' : 'f') : sl('gloves', dark ? 0 : 1);

/* a coiled bullwhip hanging from the belt: two loops of leather and the handle tucked up */
function coilAt(g, x, y, n) { const r = (n - 1) / 2, cx = x + r, cy = y + r;
  for (let a = 0; a < 24; a++) { const th = a / 24 * Math.PI * 2, px = cx + Math.cos(th) * r, py = cy + Math.sin(th) * r; set(g, px, py, Math.sin(th) < -0.3 ? 'i' : Math.cos(th) > 0.3 ? 'b' : 'm'); }
  for (let a = 0; a < 16; a++) { const th = a / 16 * Math.PI * 2; set(g, cx + 0.4 + Math.cos(th) * (r - 1), cy + 0.3 + Math.sin(th) * (r - 1), Math.sin(th) < 0 ? 'b' : 'm'); }
  set(g, cx + r, cy - r - 1, 'a'); set(g, cx + r, cy - r, 'a'); set(g, cx + r + 1, cy - r - 1, 'z'); }
function rider(f) {
  const lk = f.look || LOOK0;
  const g = PX(40, 40 + RT), L = f.lean, T0 = 14, hx = 12, hy = 23, rise = f.rise || 0; g.oy = RT;
  const sy = 15, sx = 13 + L, hh = f.handH || 0;
  const reinHand = [sx + 7, sy + 7 + hh];
  const coat = lk.coat, cl = i => sl('coat', i), sh = i => sl('shirt', i), bt = i => sl('boots', i), pn = i => sl('pants', i), be = i => sl('belt', i);
  const sleeve = i => coat === 'duster' || coat === 'poncho' ? cl(i) : sh(i);
  let hand2 = null;
  if (f.hands === 'both') { const fx = sx + 5, fy = sy + 8 + hh, sx0 = 11 + L, sy0 = T0 + 2, e = armTo(sx0, sy0, fx, fy);
    seg(g, sx0, sy0, e.kx, e.ky, 3, sleeve(0)); seg(g, e.kx, e.ky, fx, fy, 2, sleeve(0)); rect(g, fx - 1, fy, 2, 2, handC(lk, 1)); hand2 = [fx, fy + 1]; }
  else { const sx0 = 11 + L, sy0 = T0 + 2, ex = sx0 + 1 + f.swing, ey = sy0 + 5, hx2 = ex + 2, hy2 = ey + 3;
    seg(g, sx0, sy0, ex, ey, 3, sleeve(0)); seg(g, ex, ey, hx2, hy2, 2, sleeve(0)); rect(g, Math.round(hx2) - 1, Math.round(hy2), 2, 2, handC(lk, 1)); }
  const sw = f.coat;
  if (coat === 'duster') for (let y = 15; y < 31; y++) { const t = (y - 15) / 15, back = Math.round(8 + L - t * 2 - sw * t * 3), front = y > 25 ? 9 + Math.round((y - 25) * 0.4) : 12;
    for (let x = back; x < front; x++) set(g, x, y, x === back ? cl(2) : x < back + 2 ? cl(1) : cl(0)); }
  if (coat === 'poncho') for (let y = 15; y < 26; y++) { const t = (y - 15) / 10, back = Math.round(8 + L - t * 2 - sw * t * 2);
    for (let x = back; x < 12; x++) set(g, x, y, y === 25 ? (x % 2 ? cl(0) : '.') : x === back ? cl(2) : y === 19 ? 'y' : y === 22 ? 'c' : x < back + 2 ? cl(1) : cl(0)); }
  rect(g, 10 + L, T0, 6, 10, sh(1)); for (let y = T0; y < 24; y++) set(g, 15 + L, y, sh(2)); set(g, 11 + L, T0 + 1, sh(0)); set(g, 11 + L, T0 + 2, sh(0));
  if (coat === 'duster') { for (let y = T0; y < 24; y++) { set(g, 9 + L, y, cl(1)); set(g, 10 + L, y, cl(1)); set(g, 11 + L, y, cl(0)); }
    for (let y = T0; y < 27; y++) set(g, 16 + L, y, y < T0 + 2 ? cl(1) : cl(2)); }
  else if (coat === 'vest') { for (let y = T0; y < 23; y++) { set(g, 9 + L, y, cl(1)); set(g, 10 + L, y, cl(1)); set(g, 11 + L, y, cl(0)); set(g, 16 + L, y, cl(1)); if (y > T0 + 1) set(g, 15 + L, y, cl(2)); } }
  else if (coat === 'none') { for (let y = T0; y < 24; y++) { set(g, 9 + L, y, sh(0)); set(g, 10 + L, y, sh(1)); set(g, 16 + L, y, sh(2)); } }
  if (lk.badge !== 'none' && coat !== 'poncho') paintBadge(g, 14 + L, T0 + 3, lk.badge);
  if (lk.belt === 'bandolier' && coat !== 'poncho') paintBandolier(g, 11 + L, T0, 15 + L, 21);
  if (lk.belt === 'sash') { rect(g, 11, 22, 6, 2, be(1)); set(g, 12, 23, be(0)); set(g, 10, 23, be(1)); set(g, 9, 24, be(0)); }
  else { rect(g, 12, 23, 4, 1, be(0)); set(g, 14, 23, 'y'); if (lk.belt === 'gunbelt') { set(g, 12, 23, 'y'); set(g, 16, 23, be(1)); set(g, 16, 24, be(0)); } }
  const kx = hx + 6, ky = hy + 2, X = hx + 5, Y = hy + 11 + rise;
  segV(g, hx, hy + 1, kx, ky, 4, a => a === 0 ? pn(0) : pn(1));
  seg(g, kx, ky, X, Y - 2, 3, a => a === 2 ? pn(0) : pn(1));
  if (lk.boots === 'moccasin') { rect(g, X - 2, Y - 1, 5, 2, bt(1)); set(g, X + 2, Y - 1, bt(0)); set(g, X - 1, Y - 2, bt(2)); set(g, X + 1, Y - 2, bt(2)); }
  else { if (lk.boots === 'tall') { rect(g, X - 1, Y - 5, 3, 5, bt(1)); set(g, X + 1, Y - 5, bt(2)); set(g, X - 1, Y - 5, bt(0)); }
    rect(g, X - 1, Y - 3, 3, 3, bt(1)); set(g, X + 1, Y - 3, bt(2));
    rect(g, X - 2, Y, 6, 1, bt(0)); rect(g, X - 1, Y - 1, 4, 1, bt(1)); set(g, X + 3, Y - 1, bt(0)); }
  if (lk.spurs !== 'none') { set(g, X - 3, Y - 1, sl('spurs', 1)); if (lk.spurs === 'big') { set(g, X - 4, Y - 2, sl('spurs', 2)); set(g, X - 4, Y, sl('spurs', 2)); set(g, X - 5, Y - 1, sl('spurs', 1)); } }
  rect(g, X - 2, Y + 1, 5, 1, 'z');
  if (coat === 'duster') { rect(g, 9, 23, 2, 4, cl(0)); set(g, 9, 23, cl(1)); }
  if (f.wpn === 'whip' && !f.gun) coilAt(g, 14, 24, 4);
  if (f.wpn === 'nade') for (const x of [12, 15]) { rect(g, x, 24, 2, 2, 'h'); set(g, x, 24, 'g'); set(g, x + 1, 24, 'u'); }
  const H0 = (f.head || 0) + (L >= 3 ? 1 : 0), hX = L;
  if (coat === 'poncho') { for (let y = T0; y < 24; y++) { const a = Math.round(9 + L - (y - T0) * 0.25), b = Math.round(16 + L + (y - T0) * 0.3);
    for (let x = a; x <= b; x++) set(g, x, y, y === 23 ? (x % 2 ? cl(0) : cl(1)) : x === b ? cl(2) : x === a ? cl(0) : y === T0 + 5 ? 'y' : y === T0 + 8 ? 'c' : cl(1)); }
    if (lk.badge !== 'none') paintBadge(g, 14 + L, T0 + 3, lk.badge); }
  paintHead(g, hX, H0, lk, f.flap, f.wind, false);
  const arm = (x0, y0, x1, y1, x2, y2) => { seg(g, x0, y0, x1, y1, 3, a => a === 2 ? sleeve(2) : sleeve(1)); seg(g, x1, y1, x2, y2, 3, a => a === 0 ? sleeve(2) : sleeve(1)); };
  const cuff = (x, y, dx, dy) => { if (lk.gloves === 'gauntlets') { set(g, x - dx * 2, y - dy * 2, sl('gloves', 2)); set(g, x - dx * 2 + 1, y - dy * 2, sl('gloves', 1)); } };
  let muzzle = null;
  if (f.gun && Math.abs(f.aim || 0) >= 3) {
    const th = (f.aim) * Math.PI / 180, ph = th - Math.PI / 6, hx3 = sx + 8 * Math.cos(ph), hy3 = sy - 8 * Math.sin(ph), e = armTo(sx, sy, hx3, hy3);
    const dx = Math.cos(th), dy = -Math.sin(th);
    arm(sx, sy, e.kx, e.ky, hx3, hy3); cuff(hx3, hy3, Math.cos(ph), -Math.sin(ph));
    const mz = f.empty ? 2 : drawGun(g, hx3, hy3, dx, dy, f.wpn);
    rect(g, hx3 - 1, hy3 - 1, 2, 3, handC(lk));
    muzzle = [hx3 + dx * mz, hy3 + dy * mz + RT];
  } else if (f.gun) {
    arm(sx, sy, sx + 3, sy + 4, sx + 7, sy + 4); cuff(sx + 7, sy + 4, 1, 0);
    rect(g, sx + 7, sy + 3, 2, 3, handC(lk));
    const mz = f.empty ? 2 : drawGun(g, sx + 7, sy + 2.5, 1, 0, f.wpn);
    muzzle = [sx + 7 + mz + 0.5, sy + 2.5 + RT];
  } else {
    const [hx3, hy3] = [reinHand[0] - 1, reinHand[1] - 1], e = armTo(sx, sy, hx3, hy3);
    arm(sx, sy, e.kx, e.ky, hx3, hy3); cuff(hx3, hy3, 1, 0.3);
    rect(g, hx3, hy3, 2, 2, handC(lk));
  }
  if (lk.armor && lk.armor !== 'none') paintArmor(g, lk.armor, sx - 0.5, sy, false);   // v19
  const rows = outline(g);
  if (muzzle && f.flash) muzzleFlash(rows, g.w, muzzle, f.aim || 0, f.wpn);
  return { rows, hand: [reinHand[0], reinHand[1] + RT], hand2: hand2 && [hand2[0], hand2[1] + RT], muzzle };
}
function muzzleFlash(rows, w, muzzle, aim, wpn) { if (SWING[wpn]) return; const [mx, my] = muzzle.map(Math.round), th = aim * Math.PI / 180, dx = Math.cos(th), dy = -Math.sin(th);
  const put2 = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (rows[y] && x >= 0 && x < w) rows[y][x] = c; };
  if (wpn === 'tesla') { for (let k = 0; k < 4; k++) put2(mx + dx * k + (k % 2 ? -dy : 0), my + dy * k + (k % 2 ? dx : 0), k < 2 ? '/' : '-'); for (const s of [-1, 1]) { put2(mx + dx * 1 - dy * s * 2, my + dy * 1 + dx * s * 2, '-'); put2(mx + dx * 2.5 - dy * s * 3, my + dy * 2.5 + dx * s * 3, '/'); } return; }
  if (wpn === 'blast') { for (let k = 0; k < 3; k++) put2(mx + dx * k, my + dy * k, k ? 'l' : 'c'); for (const s of [-1, 1]) { put2(mx + dx * 0.5 - dy * s * 1.5, my + dy * 0.5 + dx * s * 1.5, 't'); put2(mx - dx * 0.5 - dy * s * 2.5, my - dy * 0.5 + dx * s * 2.5, 'l'); } }
  else { const big = wpn === 'shot' ? 1.7 : 1;
    for (let k = 0; k < 4 * big; k++) put2(mx + dx * k, my + dy * k, k < 2 * big ? 'w' : 'y');
    for (const s of [-1, 1]) { put2(mx + dx * 1 - dy * s * 1.5 * big, my + dy * 1 + dx * s * 1.5 * big, 'y'); put2(mx + dx * 2.5 * big - dy * s * 2.5 * big, my + dy * 2.5 * big + dx * s * 2.5 * big, 'o'); }
    if (big > 1) for (const s of [-1, 1]) { put2(mx + dx * 1.5 - dy * s * 2.6, my + dy * 1.5 + dx * s * 2.6, 'w'); put2(mx + dx * 4 - dy * s * 4, my + dy * 4 + dx * s * 4, 'r'); put2(mx + dx * 5.5 - dy * s * 2, my + dy * 5.5 + dx * s * 2, 'o'); }
    put2(mx + dx * 5 * big, my + dy * 5 * big, 'o'); put2(mx, my, 'c'); } }

/* ---- the hero on foot, facing right: the same head, coat and kit as the rider, standing on row 38 ---- */
const SG = { w: 52, h: 40 + RT, foot: 38, px: 8 };   // v19: 8 columns of room behind him for a streaming coat
PAL.K = '#2DB062'; PAL['0'] = '#9CF5B4'; RGB.K = [45, 176, 98]; RGB['0'] = [156, 245, 180];   // v19: armor glow, lit at night
/* v19: the stride, after Art's run sheet. Hips drop on the plant and lift in flight, the torso leans into the run,
   each leg kicks its heel up then drives the knee through, arms pump bent at the elbow, and the coat streams back */
const crs = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function keyAt(K, u) { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
  const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], t = Math.max(0, Math.min(1, (u - b[0]) / (c[0] - b[0])));
  return b.map((_, j) => j ? crs(a[j], b[j], c[j], d[j], t) : u); }
/* a swinging foot: [when, x in strides, height in lifts, toe angle in degrees, down is positive] */
const SWINGK = [[[0, -1, 0, 0], [0.35, -0.5, 1, 35], [0.7, 0.5, 0.75, 8], [1, 1, 0, 0]],
  [[0, -1, 0, 0], [0.3, -0.8, 1, 80], [0.6, 0.3, 0.85, 55], [0.85, 1.05, 0.3, 5], [1, 1, 0, 0]]];
/* v19.1: the stride is continuous in its phase, so any number of frames reads smoothly. S1 is half the planted foot's sweep, sized so the boot
   keeps pace with the ground (sweep = speed x duty x cycle: walk 26px/s over 0.85s, run 58 over 0.72, sprint 86 over 0.6) and the feet never skate */
const STRIDE = { S1: [6.6, 7.3, 9], lift: [2.5, 8, 10], duty: [0.6, 0.35, 0.35], lean: [0.1, 0.34, 0.5], trail: [0.15, 0.8, 1],
  bob: [[0, 1, 0], [2, 1.1, 0.35], [2.5, 1.5, 1 / 3]] };   // [mean hip drop, swing, lowest point]: twice a cycle the hips sink onto the planted leg and rise through the flight
function hipAt(R, ph) { const [c, A, u0] = STRIDE.bob[R], u = (2 * ph) % 1; return Math.floor(c + A * Math.cos(TAU * (u - u0)) + 0.5 + 1e-6); }   // one pixel a frame at most at twelve frames a stride
/* an arm by its swing, -1 back to 1 forward: [elbow x, y, fist x, y] from the shoulder. Walking it hangs loose, running it's bent and pumping */
const ARMK = [[[-1, -2.2, 4.6, -3.9, 8.3], [0, 0, 5, 0.8, 9], [1, 2.2, 4.5, 4.9, 7.7]],
  [[-1, -4, 2.6, -5, 6.6], [0, -0.5, 4.8, 2.5, 6.2], [1, 2.6, 4, 5.5, 0.8]]];
function armK(s, run) { const K = ARMK[run ? 1 : 0]; s = Math.max(-1, Math.min(1, s)); const i = s < 0 ? 0 : 1, t = s - K[i][0]; return [1, 2, 3, 4].map(j => K[i][j] + (K[i + 1][j] - K[i][j]) * t); }
/* v19: armor plates, on the hero and the rider. A pauldron is a riveted shoulder plate; clank plate adds green glow marks, a bracer and a knee guard */
function paintArmor(g, kind, x, y, far) { const D = sl('armor', 0), M = sl('armor', 1), Lt = sl('armor', 2), P = (dx, dy, c) => set(g, x + dx, y + dy, c);
  if (kind === 'pads') { for (let i = -2; i <= 1; i++) { P(i, -1, far ? D : M); P(i, 0, D); } if (!far) { P(-1, -2, M); P(0, -2, M); P(-1, -1, Lt); } return; }
  for (const [dy, x0, x1] of [[-2, -1, 1], [-1, -2, 2], [0, -3, 2], [1, -3, 2], [2, -2, 1]]) for (let i = x0; i <= x1; i++) P(i, dy, dy === 2 || i === x0 ? D : M);
  P(-1, -1, Lt); P(0, -2, Lt); P(1, -1, Lt);
  if (kind === 'clank') { P(-1, 0, 'K'); P(0, 0, '0'); P(1, 0, 'K'); P(0, 1, 'K'); } else { P(-2, 1, Lt); P(1, 1, Lt); } }
function stander(o) {
  const lk = o.look || LOOK0, base = PX(SG.w, SG.h), T0 = 14, sw = o.sw || 0; let g = base;
  /* v19: a part drawn in its own layer gets its own dark outline, so an arm or a leg reads against the coat behind it */
  const layer = fn => { const t = PX(SG.w, SG.h); t.ox = g.ox; t.oy = g.oy; t.sh = g.sh; t.shP = g.shP; g = t; try { fn(); } finally { g = base; } const o2 = outline(t); for (let y = 0; y < SG.h; y++) for (let x = 0; x < SG.w; x++) if (o2[y][x] !== '.') base[y][x] = o2[y][x]; };
  const coat = lk.coat, cl = i => sl('coat', i), sh = i => sl('shirt', i), bt = i => sl('boots', i), pn = i => sl('pants', i), be = i => sl('belt', i);
  const sleeve = i => coat === 'duster' || coat === 'poncho' ? cl(i) : sh(i), armSl = i => coat === 'poncho' ? sh(i) : sleeve(i);
  const gunOut = o.aim !== null && o.aim !== undefined;
  const st = o.step, R = st ? st.run : 0, run = !!st && R > 0;
  const k = o.lean != null ? o.lean : st ? STRIDE.lean[R] : 0, hipDy = st ? hipAt(R, st.ph) + (o.board ? 1 + (o.crouch || 0) : 0) : 0, air = 0, tr = o.tr != null ? o.tr : st ? STRIDE.trail[R] : 0, ph = st ? st.ph : 0;
  const B0 = RT - air, hy = 25 + hipDy, lean = y => (25 - y) * k;
  const flat = () => { base.oy = B0; base.sh = 0; base.ox = SG.px; }, mid = () => { base.oy = B0 + hipDy; base.sh = 0; base.ox = SG.px; }, up = () => { base.oy = B0 + hipDy; base.sh = k; base.shP = B0 + 25 + hipDy; base.ox = SG.px; };
  const wind = !!o.wind || run, clank = lk.armor === 'clank';
  const boot = (ax, far, F = 38) => { const d = i => far ? bt(0) : bt(i);
    if (lk.boots === 'moccasin') { rect(g, ax - 1, F - 1, 5, 2, d(1)); set(g, ax + 3, F, d(0)); set(g, ax - 1, F - 2, d(2)); set(g, ax + 1, F - 2, d(2)); set(g, ax, F - 2, d(1)); }
    else { const top = lk.boots === 'tall' ? F - 8 : F - 5; rect(g, ax - 1, top, 3, F - top, d(1)); set(g, ax + 1, top, d(2)); set(g, ax - 1, top, d(0)); if (lk.boots === 'tall') set(g, ax + 1, top + 1, d(0));
      rect(g, ax - 1, F - 1, 5, 1, d(1)); set(g, ax + 3, F - 1, d(0)); rect(g, ax - 2, F, 6, 1, d(0)); set(g, ax - 2, F - 1, d(0)); }
    if (lk.spurs !== 'none') { const S = far ? sl('spurs', 0) : sl('spurs', 1); set(g, ax - 3, F - 1, S); if (lk.spurs === 'big') { set(g, ax - 4, F - 2, far ? S : sl('spurs', 2)); set(g, ax - 4, F, S); set(g, ax - 5, F - 1, S); } } };
  /* a boot off the ground, turned to its toe angle: the shaft runs up the shin, the sole underneath */
  const bootUp = (L, far) => { const d = i => far ? bt(0) : bt(i), n = Math.hypot(L.ax - L.kx, L.ay - L.ky) || 1, ux = (L.kx - L.ax) / n, uy = (L.ky - L.ay) / n, th = L.ta * Math.PI / 180, tx = Math.cos(th), ty = Math.sin(th), nx = -ty, ny = tx;
    if (lk.boots !== 'moccasin') { const s = lk.boots === 'tall' ? 5 : 3; seg(g, L.ax, L.ay, L.ax + ux * s, L.ay + uy * s, 3, a => a === 2 ? d(2) : d(1)); }
    for (let t = -1; t <= 3.5; t += 0.5) { set(g, L.ax + tx * t + nx, L.ay + ty * t + ny, d(1)); set(g, L.ax + tx * t + nx * 2, L.ay + ty * t + ny * 2, d(0)); }
    if (lk.spurs !== 'none') set(g, L.ax - tx * 2.5 + nx * 1.5, L.ay - ty * 2.5 + ny * 1.5, far ? sl('spurs', 0) : sl('spurs', 1)); };
  const legAt = (hipx, p) => { if (!st) return null; const S1 = STRIDE.S1[R], duty = STRIDE.duty[R], LH = STRIDE.lift[R];
    let fx, fy, ta = 0; if (p < duty) { fx = 1 - 2 * p / duty; fy = 0; } else { const q = keyAt(SWINGK[run ? 1 : 0], (p - duty) / (1 - duty)); fx = q[1]; fy = q[2]; ta = q[3]; }
    const ax = hipx + fx * S1, ay = 36 - fy * LH, a = ik(hipx, hy, ax, ay, 6.8, 6.4, 1), b = ik(hipx, hy, ax, ay, 6.8, 6.4, -1), kn = a.kx >= b.kx ? a : b;
    return { ax, ay, kx: kn.kx, ky: kn.ky, fx, ta, air: fy > 0.08 }; };
  const tuck = (hipx, fx, fy, ta) => { const ax = hipx + fx * STRIDE.S1[R], ay = 36 - fy * STRIDE.lift[R], a = ik(hipx, hy, ax, ay, 6.8, 6.4, 1), b = ik(hipx, hy, ax, ay, 6.8, 6.4, -1), kn = a.kx >= b.kx ? a : b; return { ax, ay, kx: kn.kx, ky: kn.ky, fx, ta, air: true }; };   // v23: in a jump both knees come up
  const plant = (hipx, fx) => { const ax = hipx + fx * STRIDE.S1[R], ay = 36, a = ik(hipx, hy, ax, ay, 6.8, 6.4, 1), b = ik(hipx, hy, ax, ay, 6.8, 6.4, -1), kn = a.kx >= b.kx ? a : b; return { ax, ay, kx: kn.kx, ky: kn.ky, fx, ta: 0, air: false }; };   // v24: on the hover board, feet planted wide, knees soft
  const LF = o.board && st ? plant(12.5, -0.9) : o.jump && st ? tuck(12.5, -0.75, 0.7, 60) : legAt(12.5, ph % 1), LN = o.board && st ? plant(13.5, 0.8) : o.jump && st ? tuck(13.5, 0.45, 0.95, 20) : legAt(13.5, (ph + 0.5) % 1), swF = LN ? LN.fx : 0, swN = LF ? LF.fx : 0;
  const fist = (x, y, far) => { x = Math.round(x); y = Math.round(y); rect(g, x - 1, y - 1, 3, 3, handC(lk, far)); if (!far) { set(g, x - 1, y + 1, handC(lk, 1)); set(g, x + 1, y + 1, handC(lk, 1)); } };
  const fan = (x0, x1, y0, len, aB, aF, col, wob, jag) => { const n = Math.max(3, Math.ceil((x1 - x0) * 3));   // a coat skirt: strands from the waist, each at its own angle (0 hangs, positive streams back)
    for (let s = 0; s <= n; s++) { const j = s / n, th = aB + (aF - aB) * j + (wob ? wob(j) : 0), L = len + (jag ? jag(j) : 0), dx = -Math.sin(th), dy = Math.cos(th), rx = x0 + (x1 - x0) * j;
      for (let t = 0; t <= L; t += 0.5) set(g, rx + dx * t, y0 + dy * t, col(j, t, L)); } };
  const flut = j => st ? (0.06 + tr * 0.12) * Math.sin(j * 7 + ph * TAU * 2) + (run ? 0 : 0.14 * Math.sin(ph * TAU * 2 - j)) : 0;   // strands ripple; on a walk the skirt swings with the hips
  const JAG = [0, -1, 1, -2, 0, 1, -1, 1, -2, 0, 1];
  const shX = lean(15), shY = 15 + hipDy;
  /* far arm, then the far leg, a shade darker */
  flat();
  layer(() => { if (!st || (gunOut && !run && coat !== 'poncho')) { seg(g, 11 + shX, shY, 10 + shX, shY + 5, 3, sleeve(0)); seg(g, 10 + shX, shY + 5, 10 + shX, shY + 8, 2, sleeve(0)); fist(10 + shX, shY + 9, true); }
  else { const [ex, ey, hx2, hy2] = armK(swF, run); seg(g, 11 + shX, shY, 11 + shX + ex, shY + ey, 3, armSl(0)); seg(g, 11 + shX + ex, shY + ey, 11 + shX + hx2, shY + hy2, 2, armSl(0)); fist(11 + shX + hx2, shY + hy2, true); } });
  layer(() => { if (LF) { seg(g, 12.5, hy, LF.kx, LF.ky, 3, pn(0)); seg(g, LF.kx, LF.ky, LF.ax, LF.ay, 3, pn(0)); if (LF.air) bootUp(LF, true); else boot(Math.round(LF.ax), true, Math.round(LF.ay) + 2); }
  else { seg(g, 12, 25, 10.5, 31, 3, pn(0)); seg(g, 10.5, 31, 10, 36, 3, pn(0)); boot(10, true); } });
  /* the coat's back: the panel behind the torso leans with it; below the waist the skirt hangs, sways, or streams behind him, hem torn */
  const holes = (j, t, L) => (Math.abs(j - 0.5) < 0.07 && Math.abs(t - (L - 3)) < 0.6) || (Math.abs(j - 0.8) < 0.06 && Math.abs(t - (L - 5.5)) < 0.6);
  if (coat === 'duster') { up(); for (let y = 15; y < 25; y++) { const back = Math.round(9 - (y - 15) * 0.17); for (let x = back; x < 12; x++) set(g, x, y, x === back ? cl(2) : x < back + 2 ? cl(1) : cl(0)); }
    mid(); fan(7.5 + k, 12 + k, 24, 9.5 + tr * 2.5, 0.17 + sw * 0.25 + tr * 1.3, 0.02 + sw * 0.08 + tr * 1.05,
      (j, t, L) => t > L - 0.6 ? cl(0) : holes(j, t, L) ? 'k' : j < 0.1 ? cl(2) : j < 0.3 ? cl(1) : cl(0), flut, j => JAG[Math.floor(j * 10)]); }
  const zig = (x, y, y0) => { const d = y - y0, z = [0, 1, 2, 1][((Math.round(x) % 4) + 4) % 4]; return d === z || d === z + 1; };
  if (coat === 'poncho') { up(); for (let y = 15; y < 28; y++) { const t = (y - 15) / 12, back = Math.round(8 - t * 2.5 - sw * t * 1.5 - tr * t * 6); if (y > 27 - tr * 3 && t > 0.7) continue;
    for (let x = back; x < 12; x++) set(g, x, y, y === 27 ? (x % 2 ? cl(0) : '.') : x === back ? cl(2) : zig(x, y, 19) ? 'q' : y === 23 ? 'c' : x < back + 2 ? cl(1) : cl(0)); } }
  up(); rect(g, 10, T0, 6, 11, sh(1)); for (let y = T0; y < 25; y++) set(g, 15, y, sh(2)); set(g, 11, T0 + 1, sh(0)); set(g, 11, T0 + 2, sh(0));
  /* the near side of the duster's skirt: blown back behind the near leg when running, in front of it otherwise */
  const flap = () => { mid(); fan(14.5 + k, 16.5 + k, 24, 9 + tr, -0.2 - (run ? 0 : 0.3 * (LN ? LN.fx : 0)) + tr * 0.95 + sw * 0.05, -0.2 - (run ? 0 : 0.3 * (LN ? LN.fx : 0)) + tr * 0.9,
    (j, t, L) => t > L - 0.6 ? cl(0) : j > 0.6 ? cl(2) : cl(1), flut, j => j > 0.6 ? 0 : -1); };
  if (coat === 'duster' && run) flap();
  /* near leg */
  flat();
  layer(() => { if (LN) { seg(g, 13.5, hy, LN.kx, LN.ky, 3, a => a === 0 ? pn(0) : a === 2 ? pn(2) : pn(1)); seg(g, LN.kx, LN.ky, LN.ax, LN.ay, 3, a => a === 0 ? pn(0) : pn(1)); if (LN.air) bootUp(LN, false); else boot(Math.round(LN.ax), false, Math.round(LN.ay) + 2);
    if (clank) { rect(g, LN.kx - 1, LN.ky - 1, 3, 3, sl('armor', 1)); set(g, LN.kx - 1, LN.ky - 1, sl('armor', 2)); set(g, LN.kx + 1, LN.ky + 1, sl('armor', 0)); set(g, LN.kx, LN.ky + 1, sl('armor', 0)); } }
  else { seg(g, 14, 25, 15.5, 31, 3, a => a === 0 ? pn(0) : a === 2 ? pn(2) : pn(1)); seg(g, 15.5, 31, 16, 36, 3, a => a === 0 ? pn(0) : pn(1)); boot(16, false);
    if (clank) { rect(g, 14, 30, 3, 3, sl('armor', 1)); set(g, 14, 30, sl('armor', 2)); set(g, 16, 32, sl('armor', 0)); set(g, 15, 32, sl('armor', 0)); } } });
  if (coat === 'duster' && !run) flap();
  /* the coat over the torso, the belt and what hangs from it */
  up();
  if (coat === 'duster') { for (let y = T0; y < 25; y++) { set(g, 9, y, cl(1)); set(g, 10, y, cl(1)); set(g, 11, y, cl(0)); set(g, 16, y, y < T0 + 2 ? cl(1) : cl(2)); } set(g, 15, 24, cl(1)); }
  else if (coat === 'vest') { for (let y = T0; y < 24; y++) { set(g, 9, y, cl(1)); set(g, 10, y, cl(1)); set(g, 11, y, cl(0)); set(g, 16, y, cl(1)); if (y > T0 + 1) set(g, 15, y, cl(2)); } set(g, 16, 24, cl(1)); }
  else if (coat === 'none') { for (let y = T0; y < 25; y++) { set(g, 9, y, sh(0)); set(g, 10, y, sh(1)); set(g, 16, y, sh(2)); } }
  if (lk.badge !== 'none' && coat !== 'poncho') paintBadge(g, 15, T0 + 3, lk.badge);
  if (lk.belt === 'bandolier' && coat !== 'poncho') paintBandolier(g, 11, T0, 15, 22);
  if (lk.belt === 'sash') { rect(g, 10, 23, 7, 2, be(1)); set(g, 12, 24, be(0)); set(g, 15, 23, be(2)); for (let i = 0; i < 4; i++) set(g, 9 - (i > 1 ? 1 : 0) - Math.round(sw * i * 0.4 + tr * i * 1.2), 24 + i - Math.round(tr * i * 0.6), i % 2 ? be(0) : be(1)); }
  else { rect(g, 10, 24, 7, 1, be(0)); set(g, 15, 24, 'y'); if (lk.belt !== 'belt' || coat === 'none') rect(g, 10, 25, 1, 1, be(0)); }
  const holster = !gunOut && !['shot', 'lever', 'whip', 'nade'].includes(o.wpn);
  if (holster || lk.belt === 'gunbelt') { rect(g, 16, 25, 2, 4, be(1)); set(g, 17, 25, be(2)); set(g, 16, 28, be(0)); set(g, 17, 28, be(0)); if (lk.belt === 'gunbelt') { set(g, 11, 24, 'y'); set(g, 13, 24, 'y'); } }
  if (o.wpn === 'whip' && !gunOut) coilAt(g, 16, 25, 5);
  if (o.wpn === 'nade') for (const x of [11, 14]) { rect(g, x, 25, 2, 2, 'h'); set(g, x, 25, 'g'); set(g, x + 1, 25, 'u'); }
  if (holster) { if (o.wpn === 'blade') { set(g, 17, 23, 'y'); set(g, 17, 24, 'z'); set(g, 16, 24, 'y'); } else if (o.wpn === 'tesla') { set(g, 16, 24, 'x'); set(g, 17, 24, 'i'); set(g, 17, 23, '-'); } else if (o.wpn === 'blast') { set(g, 16, 24, 'd'); set(g, 17, 24, 't'); set(g, 17, 23, 'l'); } else { set(g, 16, 24, 'z'); set(g, 17, 24, 'z'); set(g, 17, 23, 'u'); } }
  if (coat === 'poncho') { const yE = 26 - Math.round(tr * 2);   // a striped serape: zigzag band, a cream stripe, a fringe that flutters
    for (let y = T0; y <= yE; y++) { const d = y - T0, a = Math.round(10 - d * 0.3 - tr * d * 0.55 - sw * d * 0.08), b = Math.round(16 + d * 0.32 - tr * d * 0.18);
      for (let x = a; x <= b; x++) set(g, x, y, y === yE ? (x % 2 ? cl(0) : cl(1)) : x === b ? cl(2) : x === a ? cl(0) : zig(x, y, T0 + 4) ? 'q' : y === T0 + 9 ? 'c' : cl(1)); }
    const d = yE + 1 - T0, a = Math.round(10 - d * 0.3 - tr * d * 0.55), b = Math.round(16 + d * 0.32 - tr * d * 0.18);
    for (let x = a; x <= b; x += 2) { set(g, x - (run ? 1 : 0), yE + 1, cl(0)); if ((x + Math.floor(ph * 6)) % 4 < 2) set(g, x - (run ? 2 : 0), yE + 2 - (run ? 1 : 0), cl(0)); }
    if (lk.badge !== 'none') paintBadge(g, 15, T0 + 3, lk.badge);
    if (lk.belt === 'bandolier') paintBandolier(g, 11, T0 + 1, 16, 24); }
  /* far shoulder pad peeks over the back */
  flat(); if (lk.armor === 'pads') paintArmor(g, 'pads', 9.5 + shX, 14 + hipDy, true);
  /* the head rides on the leaning neck */
  layer(() => paintHead(g, Math.round(lean(T0)), hipDy + (o.breath || 0), lk, o.fl || 0, true, !wind));
  /* near arm and what it holds */
  flat();
  let fore = null;
  const arm = (x0, y0, x1, y1, x2, y2) => { seg(g, x0, y0, x1, y1, 3, a => a === 2 ? sleeve(2) : sleeve(1)); seg(g, x1, y1, x2, y2, 3, a => a === 0 ? sleeve(2) : sleeve(1)); fore = [x1, y1, x2, y2]; };
  const armP = (x0, y0, x1, y1, x2, y2) => { seg(g, x0, y0, x1, y1, 3, a => a === 2 ? armSl(2) : armSl(1)); seg(g, x1, y1, x2, y2, 3, a => a === 0 ? armSl(2) : armSl(1)); fore = [x1, y1, x2, y2]; };
  const cuff = (x, y, dx, dy) => { if (lk.gloves === 'gauntlets') { set(g, x - dx * 2, y - dy * 2, sl('gloves', 2)); set(g, x - dx * 2 + 1, y - dy * 2, sl('gloves', 1)); set(g, x - dx * 2, y - dy * 2 + 1, sl('gloves', 0)); } };
  const sx = 13 + shX, sy = shY;
  let muzzle = null, aim = o.aim || 0;
  layer(() => {
  if (gunOut && Math.abs(aim) >= 3) {
    const th = aim * Math.PI / 180, pa = th - Math.PI / 6, hx3 = sx + 8 * Math.cos(pa), hy3 = sy - 8 * Math.sin(pa), e = armTo(sx, sy, hx3, hy3), dx = Math.cos(th), dy = -Math.sin(th);
    arm(sx, sy, e.kx, e.ky, hx3, hy3); cuff(hx3, hy3, Math.cos(pa), -Math.sin(pa));
    const mz = o.empty ? 2 : drawGun(g, hx3, hy3, dx, dy, o.wpn); rect(g, hx3 - 1, hy3 - 1, 2, 3, handC(lk));
    muzzle = [hx3 + dx * mz + SG.px, hy3 + dy * mz + B0];
  } else if (gunOut) {
    arm(sx, sy, sx + 3, sy + 4, sx + 7, sy + 4); cuff(sx + 7, sy + 4, 1, 0);
    rect(g, sx + 7, sy + 3, 2, 3, handC(lk)); const mz = o.empty ? 2 : drawGun(g, sx + 7, sy + 2.5, 1, 0, o.wpn);
    muzzle = [sx + 7 + mz + 0.5 + SG.px, sy + 2.5 + B0];
  } else if (o.wpn === 'shot' || o.wpn === 'lever') {   // the 12-gauge (v22: or the lever rifle) carried low in the near hand, muzzle toward the ground ahead
    (coat === 'poncho' ? armP : arm)(sx, sy, sx + 2, sy + 5, sx + 3, sy + 9); cuff(sx + 3, sy + 9, 0.2, 1);
    drawGun(g, sx + 3.5, sy + 10.5, 0.82, 0.57, o.wpn); fist(sx + 3, sy + 9.5);
  } else if (st && (coat !== 'poncho' || run)) {   // swinging loose on a walk, pumping on a run
    const [ex, ey, hx2, hy2] = armK(swN, run); (coat === 'poncho' ? armP : arm)(sx, sy, sx + ex, sy + ey, sx + hx2, sy + hy2); cuff(sx + hx2, sy + hy2, 0.3, 1); fist(sx + hx2, sy + hy2);
  } else if (coat !== 'poncho') {
    arm(sx - 1, sy, sx - 0.5, sy + 5, sx + 1, sy + 8); cuff(sx + 1, sy + 8, 0.3, 1); fist(sx + 1.5, sy + 9);
  }
  if (coat === 'poncho' && !gunOut && o.wpn !== 'shot' && o.wpn !== 'lever' && !run) fist(16.5, 27.5 + hipDy);
  if (clank && fore) { const [x1, y1, x2, y2] = fore, bx = x1 + (x2 - x1) * 0.55, by = y1 + (y2 - y1) * 0.55; rect(g, Math.round(bx) - 1, Math.round(by) - 1, 3, 2, sl('armor', 1)); set(g, Math.round(bx), Math.round(by) - 1, 'K'); set(g, Math.round(bx) - 1, Math.round(by), sl('armor', 0)); }
  if (lk.armor && lk.armor !== 'none') paintArmor(g, lk.armor, sx - 1.5, sy - 0.5, false); });
  const rows = outline(base);
  if (muzzle && o.flash) muzzleFlash(rows, base.w, muzzle, aim, o.wpn);
  return { rows, muzzle };
}
/* v24: the hover board. Iron deck with a rust stripe and a kicked-up nose, two thruster pods underneath with green lights */
const HB = { w: 36, h: 7, x: 4, top: 1 };   // grid size; where it sits under the hero (x in his grid, deck top on the row under his soles)
function hoverboard() { const g = PX(HB.w, HB.h);
  rect(g, 3, 1, 28, 1, '$'); set(g, 2, 1, '#'); set(g, 31, 1, '*'); set(g, 32, 0, '*'); set(g, 33, 0, '+');   // deck top and the nose kicking up
  rect(g, 1, 2, 31, 1, '*'); rect(g, 4, 2, 24, 1, '+'); set(g, 1, 2, '&'); set(g, 32, 1, '&'); set(g, 30, 2, 'K');   // the rust side with its orange stripe, a running light at the nose
  rect(g, 2, 3, 29, 1, '#'); set(g, 2, 3, '@'); set(g, 30, 3, '@');   // underside
  for (const px of [6, 21]) { rect(g, px, 4, 7, 1, '#'); set(g, px + 3, 4, '$'); rect(g, px, 5, 7, 1, '@'); rect(g, px + 1, 5, 5, 1, 'K'); set(g, px + 3, 5, '0'); }   // thruster pods, lit underneath
  return outline(g); }
HB.pods = [[6 + 3.5, 5], [21 + 3.5, 5]];   // pod centres, in the board's grid
/* the hero riding it: his stance on top, the board under his boots */
function boarder(o) { const s = stander({ ...o, board: true, step: { ph: 0, run: 0 }, jump: false }), b = hoverboard(), top = RT + SG.foot + 1 - HB.top, g = PX(SG.w, top + HB.h);
  for (let y = 0; y < SG.h && y < g.h; y++) for (let x = 0; x < SG.w; x++) g[y][x] = s.rows[y][x];
  for (let y = 0; y < HB.h; y++) for (let x = 0; x < HB.w; x++) { const ch = b[y][x], gx = HB.x + x, gy = top + y; if (ch === '.' || gx >= SG.w) continue; if (ch === 'k' && g[gy][gx] !== '.') continue; g[gy][gx] = ch; }
  return { rows: g, muzzle: s.muzzle, top }; }

/* the horse: same puppet method. coats map body / shade / light / mane / far side / legs */
const COATS = {
  bay:      { b: 'b', s: 'a', h: 'i', m: 'v', mh: 'a', f: 'a', fs: 'v', low: 'v', flow: 'v', sock: 'c', hoof: 'z' },
  palomino: { b: 'f', s: 'i', h: 'w', m: 'c', mh: 'w', f: 'i', fs: 'b', low: 'i', flow: 'b', sock: 'c', hoof: 'z' },
  black:    { b: 'h', s: 'H', h: 'g', m: 'H', mh: 'h', f: 'H', fs: 'H', low: 'H', flow: 'H', sock: 'c', hoof: 'z', blaze: 'c' },
  /* v23: the cyborg stallion, after Art's sketch. A bay under rust armor plates, iron pistons for cannons, a green crystal core in the chest, a power pack on the croup */
  cyborg:   { b: 'b', s: 'a', h: 'i', m: 'v', mh: 'a', f: 'a', fs: 'v', low: '#', flow: '@', sock: '#', hoof: '@', mech: 1, eye: 'K' },
};
const GAITS = {
  walk:   { name: 'walk',   duty: 0.62, stride: 12, lift: 4, off: { LH: 0, LF: 0.75, RH: 0.5, RF: 0.25 }, N: 16, speed: 22 },   // four beats: LH, LF, RH, RF
  trot:   { name: 'trot',   duty: 0.45, stride: 18, lift: 6, off: { LH: 0, RF: 0, RH: 0.5, LF: 0.5 }, N: 12, speed: 52 },
  gallop: { name: 'gallop', duty: 0.3, stride: 26, lift: 9, off: { LH: 0, RH: 0.85, LF: 0.68, RF: 0.55 }, N: 20, speed: 125 },   // four beats, right lead: LH 0, RH .15, LF .32, RF .45, then the hooves leave the ground
};
const HO = 6;   // horse grid left margin (room for the tail)
const HEAD_OLD = ["...BB.......", "..BBB.......", "..BBMM......", ".BBBMBH.....", ".BBBBBBH....", ".BBkkBBBH...",
  ".BBBBBBBBH..", "..SBBBBBBBB.", "...SBBBBBBBB", "....SSBBBBBn", "......SSSSSS"];
const hTop = x => x < 13 ? 18 : x < 14 ? 16 : x < 15 ? 15 : x < 23 ? 14 : x < 37 ? 14 + Math.round(2 * Math.sin(Math.PI * (x - 23) / 14)) : 14;
const hBot = x => x < 13 ? 23 : x < 15 ? 25 : x < 18 ? 26 : x < 40 ? 27 : x < 43 ? 26 : x < 45 ? 25 : 23;
const HIP = { H: [18, 23], F: [39, 24] };
/* the head, in its own frame: an axis from the poll P down to the muzzle, a nearly straight face line in front, a round cheek and jaw behind */
function horseHead(gn, nod, rear) {
  const L = 15, th = (rear ? 40 : gn === 'gallop' ? 46 : gn === 'trot' ? 52 : 55) * Math.PI / 180, d = [Math.cos(th), Math.sin(th)], n = [Math.sin(th), -Math.cos(th)];
  const P = [gn === 'gallop' ? 52 : 50, gn === 'gallop' ? 6 : 4];
  const at = (t, s2, nb) => [P[0] + d[0] * t * L + n[0] * s2, P[1] + nb + d[1] * t * L + n[1] * s2];
  const front = t => 2.3 - 0.5 * t + (t > 0.86 ? 0.5 : 0);                                     // forehead to nose, flat, nostril flare
  const back = t => t < 0.08 ? 3 + t * 20 : t < 0.42 ? 4.6 + Math.sin((t - 0.08) / 0.34 * Math.PI) * 1.1 : t < 0.78 ? 4.6 - (t - 0.42) / 0.36 * 2.7 : 1.9 + (t - 0.78) * 2.2;   // jowl, then a tapering jaw, then the lips
  return {
    P, throat: nb => at(0.2, -back(0.2) + 0.6, nb), mouth: at(0.93, -1.3, 0),
    draw(g, C, nb, bl) {
      const x0 = P[0] - 6, x1 = P[0] + 20, y0 = P[1] + nb - 8, y1 = P[1] + nb + 18;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const rx = x + 0.5 - P[0], ry = y + 0.5 - (P[1] + nb), u = rx * d[0] + ry * d[1], s2 = rx * n[0] + ry * n[1], t = u / L;
        if (t < -0.06 || t > 1.04) continue; const tt = Math.max(0, Math.min(1, t)), f = front(tt), b = back(tt);
        if (s2 > f || s2 < -b) continue;
        if (t > 0.97 && (s2 - (f - b) / 2) ** 2 / ((f + b) / 2) ** 2 + ((t - 0.97) / 0.07) ** 2 > 1) continue;   // round the muzzle
        if (t < 0 && s2 < -1.5) continue;
        let c = C.b;
        if (s2 > f - 1.1) c = C.h;                                                   // the face line catches the light
        else if (s2 < -b + 1.1) c = C.s;                                             // under the jaw
        else if (tt > 0.1 && tt < 0.46 && Math.abs(Math.hypot(u - 0.28 * L, (s2 + b * 0.35) * 1.3) - 3.6) < 0.55 && s2 < 0.6) c = C.s;   // the cheek's round edge
        else if (tt > 0.8) c = (x + y) % 2 && s2 < 0 ? C.s : C.b;                   // soft muzzle
        set(g, x, y, c);
      }
      const px = (t, s2, c) => { const [x, y] = at(t, s2, nb); set(g, x, y, c); };
      if (C.blaze) { for (let t = 0.16; t <= 0.98; t += 0.02) { px(t, 1.1 - t * 0.2, C.blaze); if (t > 0.8) px(t, 0.4, C.blaze); } }
      // ears: upright and pointed, the far one behind
      for (const [s0, col, h] of [[-1.2, C.f, 4], [0.6, C.b, 4.5]]) for (let k = 0; k <= h; k++) { const [x, y] = at(-0.02, s0, nb); const w = k < 2 ? 2 : 1;
        for (let q = 0; q < w; q++) set(g, x + q - 0.4 * k + 0.6 * k * 0.3 - (k > 2 ? 0 : 0), y - k + (q ? 0 : 0), k < h - 1 && q === 1 && col === C.b ? C.s : col); }
      px(0.05, 1.6, C.m); px(0.1, 2.0, C.m); px(0.07, 0.6, C.m);                   // forelock
      if (bl) { for (let t = 0.15; t <= 0.25; t += 0.02) for (let s2 = -0.2; s2 <= 2.2; s2 += 0.4) px(t, s2, t > 0.23 || s2 > 2 ? 'b' : 'a'); px(0.2, 0.9, '$'); }   // blinkers on a harness bridle
      px(0.27, 0.3, C.eye || 'k'); px(0.3, 0.3, C.eye ? '0' : 'k'); px(0.25, 1.1, C.h === 'g' ? 'z' : C.s); px(0.28, 0.25, 'z');   // eye, set high, about a third down, with a brow
      px(0.86, 1.3, 'k'); px(0.89, 1.5, C.s);                                        // nostril
      for (let t = 0.9; t <= 1.0; t += 0.03) px(t, -1.2, C.s);                       // the lips' line
      // bridle: crownpiece behind the ears, cheekpiece to the bit, noseband
      for (let t = 0.36; t <= 0.9; t += 0.04) px(t, -1.4 + t * 0.15, 'x'); for (let s2 = -3.2; s2 <= -0.8; s2 += 0.5) px(0.04, s2, 'x');
      for (let s2 = -2.5; s2 <= 1.9; s2 += 0.5) px(0.66, s2, 'x');
      px(0.93, -1.3, 'u');
      if (C.mech) for (const [t, s2] of [[0.36, -1.4], [0.66, -1.3], [0.66, 1.1], [0.9, -1.3]]) { px(t, s2, ';'); px(t + 0.04, s2, ';'); px(t - 0.04, s2 + 0.5, 'x'); }   // v23: brass rings on the bridle
    } };
}
function horse(G, ph, C, rear, harness, jump) {
  const g = PX(70, 46), GY = 44, gn = G.name; g.ox = HO;
  let B, nod;
  if (gn === 'walk') { B = Math.round(0.5 - 0.5 * Math.cos(2 * TAU * ph)); nod = Math.round(0.5 + 0.5 * Math.sin(2 * TAU * ph + 0.6)); }
  else if (gn === 'trot') { B = Math.round(1 - Math.cos(2 * TAU * ph)); nod = B > 1 ? 1 : 0; }
  else { B = Math.round(1.5 + 1.5 * Math.cos(TAU * (ph - 0.33))); nod = Math.round(1.2 + 1.2 * Math.cos(TAU * (ph - 0.52))); }   // lowest mid-stance, highest in the air; the head drops as the fronts land
  if (rear) { B = 0; nod = rear.a > 0.3 ? -1 : 0; }
  if (jump != null) { B = -1; nod = 0; }
  const foot = (leg, hx) => {
    if (jump != null) { const u = jump, sp = leg[0] === 'L' ? 0 : -1.5;   // v23: a jump. Hinds push off behind, fronts fold up under the chest, then reach down to land
      if (leg[1] === 'F') { const r = u > 0.65 ? (u - 0.65) / 0.35 : 0; return [HIP.F[0] + 3 + r * 6 + sp, GY - 11 + r * 9]; }
      const push = u < 0.3 ? 1 - u / 0.3 : 0; return [HIP.H[0] - 1 - push * 10 + sp, GY - 7 + push * 6]; }
    if (rear) { const a = rear.a, front = leg[1] === 'F', near = leg[0] === 'L';
      if (!front) { const L = 19.6, sp = near ? 1.5 : -1.5; return [HIP.H[0] - Math.sin(a) * L + sp * Math.cos(a), HIP.H[1] - 1 + Math.cos(a) * L + sp * Math.sin(a)]; }
      const k = Math.min(1, a / 0.45), u = TAU * (rear.paw + (near ? 0 : 0.35)), fold = k * (1 + 0.35 * Math.sin(u));
      const fx = HIP.F[0] + 2 + (1 - k) * 0 + fold * 5 + Math.cos(u) * 2 * k, fy = GY - fold * 9 - Math.max(0, Math.sin(u)) * 3 * k;
      return [fx, fy]; }
    const q = ((ph + G.off[leg]) % 1 + 1) % 1;
    if (q < G.duty) { const u = q / G.duty; return [hx + G.stride / 2 - u * G.stride, GY]; }
    const u = (q - G.duty) / (1 - G.duty), e = u * u * (3 - 2 * u);
    if (gn === 'gallop') {   // hinds tuck high and early under the belly; fores fold at the knee, then reach out past the hoof print and settle back to land
      if (leg[1] === 'H') { const lf = Math.sin(Math.pow(u, 0.75) * Math.PI); return [hx - G.stride / 2 + e * G.stride * 1.02, GY - lf * G.lift * 1.05]; }
      const reach = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5), back = u > 0.85 ? (u - 0.85) / 0.15 : 0;
      return [hx - G.stride / 2 + reach * (G.stride + 4) - back * 4, GY - Math.sin(Math.pow(u, 0.65) * Math.PI) * (G.lift + 1)]; }
    return [hx - G.stride / 2 + e * G.stride, GY - Math.sin(u * Math.PI) * G.lift];
  };
  const leg = id => {
    const front = id[1] === 'F', near = id[0] === 'L', [hx, hy0] = HIP[id[1]], hy = hy0 + B;
    const [fx, fy] = foot(id, hx), L1 = front ? 9.5 : 10, L2 = front ? 10.5 : 11;
    const k = ik(hx, hy, fx, fy, L1, L2, front ? 1 : -1);
    const base = near ? C.b : C.f, sh = near ? C.s : C.fs, hi = near ? C.h : C.fs, w = front ? 4 : 5;
    seg(g, hx, hy, k.kx, k.ky, w, a => a === 0 ? sh : a === w - 1 ? hi : base);
    const low = near ? (id === 'LH' ? C.sock : C.low) : C.flow;
    if (C.mech) {   // v23: a rust plate on the upper leg, an iron knee, a piston cannon with a lit cuff, a broad iron hoof
      const P = near ? ['&', '*', '+'] : ['&', '&', '*'];
      seg(g, hx + (k.kx - hx) * 0.2, hy + (k.ky - hy) * 0.2, hx + (k.kx - hx) * 0.75, hy + (k.ky - hy) * 0.75, w, a => a === 0 ? P[0] : a === w - 1 ? P[2] : P[1]);
      seg(g, k.kx, k.ky, fx, fy - 2, 2, a => near ? (a === 0 ? '#' : '$') : (a === 0 ? '@' : '#'));
      const cx = k.kx + (fx - k.kx) * 0.72, cy = k.ky + (fy - 2 - k.ky) * 0.72;
      rect(g, cx - 1.5, cy - 1, 4, 3, near ? '#' : '@'); set(g, cx - 0.5, cy, 'K'); set(g, cx + 0.5, cy, near ? 'K' : '@');
      rect(g, k.kx - 1, k.ky - 1, 2, 2, near ? '$' : '#'); set(g, k.kx, k.ky, '@');
      const X = Math.round(fx), Y = Math.round(fy);
      rect(g, X - 2, Y - 2, 5, 3, '@'); for (let i = -2; i <= 2; i++) set(g, X + i, Y - 2, near ? '#' : '@'); if (near) set(g, X + 2, Y - 2, '$');
      return [fx, fy]; }
    seg(g, k.kx, k.ky, fx, fy - 2, 2, a => a === 0 && !(near && id === 'LH') ? sh : low);
    const X = Math.round(fx), Y = Math.round(fy);
    rect(g, X - 1, Y - 1, 3, 2, C.hoof); set(g, X + 1, Y - 1, near ? 'u' : C.hoof);
    return [fx, fy];
  };
  leg('RH'); leg('RF');
  // tail: hangs at the walk, swings at the trot, streams at the gallop
  const tw = rear ? 0.05 : { walk: 0.15, trot: 0.45, gallop: 0.85 }[gn], tn = gn === 'gallop' ? 12 : 14;
  for (let i = 0; i < tn; i++) { const t = i / 13, sway = Math.sin(TAU * ph * (gn === 'walk' ? 1 : 2) - t * 2.2) * (0.4 + t * 1.6);
    const x = 12 - i * (0.3 + tw * 1.1) + sway * (1 - tw * 0.5), y = 17 + B + i * (1.45 - tw * 0.85) + (gn === 'gallop' ? sway * 0.6 : 0), w = i < 4 ? 3 : i < 10 ? 4 : 3;
    for (let a = 0; a < w; a++) set(g, x - a + 1, y, a === 1 && i % 3 !== 2 ? C.mh : C.m); }
  // body
  for (let x = 12; x <= 45; x++) { const t = hTop(x) + B, b = hBot(x) + B;
    for (let y = t; y <= b; y++) { let c = C.b; if (y === t) c = C.h; else if (y >= b - 1) c = C.s; else if (y === b - 2 && (x + y) % 2) c = C.s; set(g, x, y, c); } }
  for (let x = 14; x < 19; x++) set(g, x, hTop(x) + B + 1, C.h);
  // muscle: a lit arc over the haunch and the shoulder, a shadow line under each, a dappled flank
  for (const [cx, cy, r] of [[18, 20, 4.6], [40, 20, 4]]) for (let k = 0; k <= 16; k++) { const a = Math.PI * (1.05 + 0.75 * k / 16), x = cx + Math.cos(a) * r, y = cy + B + Math.sin(a) * r;
    set(g, x, y, k % 5 === 4 ? C.b : C.h); const b2 = Math.PI * (0.15 + 0.6 * k / 16); if (k % 2 === 0) set(g, cx + Math.cos(b2) * (r + 0.5), cy + B + Math.sin(b2) * (r + 0.5), C.s); }
  for (let x = 22; x <= 34; x++) if ((x * 7) % 5 === 0) set(g, x, hBot(x) + B - 4 - (x % 2), C.s);
  // neck, mane, head: a long tapered head carried at about 50°, set on a neck that is thick at the shoulder
  const nb = B + nod, fr = Math.floor(ph * 12), hd = horseHead(gn, nod, rear);
  const bez = (a, b, c, t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]];
  const crest0 = [35, 14 + B], crest1 = [hd.P[0] - 2.5, hd.P[1] + 1.5 + nb], crestC = [40.5 + (gn === 'gallop' ? 3 : 0), 7 + B + nb * 0.5];
  const thr0 = [44.5, 24.5 + B], thr1 = hd.throat(nb), thrC = [50, 19 + B];
  for (let v = 0; v <= 1.0001; v += 1 / 48) { const a = bez(crest0, crestC, crest1, v), b = bez(thr0, thrC, thr1, v), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) + 1;
    for (let k = 0; k <= n; k++) { const u = k / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, D = u * Math.hypot(b[0] - a[0], b[1] - a[1]), T = (1 - u) * Math.hypot(b[0] - a[0], b[1] - a[1]);
      set(g, x, y, T < 1.2 ? C.s : D < 1.6 && v > 0.04 ? C.m : D < 2.4 && v > 0.3 && v < 0.85 ? C.h : u > 0.66 && v < 0.5 ? C.s : C.b); } }
  // mane: along the crest, longer strands lifting at speed
  for (let v = 0.06; v < 0.98; v += 1 / 22) { const a = bez(crest0, crestC, crest1, v), lift = gn === 'gallop' ? 2 : gn === 'trot' ? 1 : 0, w = ((v * 22 + fr) | 0) % 3;
    set(g, a[0] - 1, a[1] - 1, C.m); if (w === 0) set(g, a[0] - 1 - lift, a[1] - 1 + (lift ? 0 : 1), C.mh); if (lift && w === 1) set(g, a[0] - 2 - lift, a[1] - 1, C.m); }
  hd.draw(g, C, nb, harness);
  if (harness) paintHarness(g, B);
  else {
  // saddle: teal blanket, leather seat, cantle, horn, stirrup leather
  for (let x = 22; x <= 36; x++) { const t = hTop(x) + B; for (let y = t - 1; y <= t + 4; y++) set(g, x, y, y === t + 4 || x === 22 || x === 36 ? 'd' : (x + y) % 5 === 0 && y === t + 2 ? 'l' : 't'); }
  for (let x = 24; x <= 34; x++) { const t = hTop(x) + B; for (let y = t - 3; y <= t - 1; y++) set(g, x, y, y === t - 3 ? 'x' : 'm'); }
  for (let y = -6; y <= -1; y++) { set(g, 23, hTop(23) + B + y, 'm'); set(g, 24, hTop(24) + B + y, y === -6 ? 'x' : 'm'); }
  for (let y = -5; y <= -1; y++) set(g, 35, hTop(35) + B + y, 'm');
  set(g, 35, hTop(35) + B - 6, 'b'); set(g, 36, hTop(35) + B - 6, 'y');
  for (let y = hTop(33) + B + 5; y <= 25 + B; y++) { set(g, 33, y, 'a'); set(g, 34, y, 'm'); }
  }
  if (C.mech) {   // v23: the stallion's armor
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d2 = dx * dx + dy * dy; if (d2 > 19) continue;   // haunch: a round iron plate, a rust inset
      set(g, 17 + dx, 20 + B + dy, d2 > 12 ? (dy < 0 ? '$' : '@') : dx >= -1 && dx <= 2 && dy >= -1 && dy <= 1 ? (dy < 0 ? '+' : '*') : '#'); }
    set(g, 15, 18 + B, '%');
    for (let x = 37; x <= 44; x++) { const t = hTop(x) + B + 1, b2 = 19 + B - Math.max(0, x - 41); for (let y = t; y <= b2; y++) set(g, x, y, y === t ? '+' : y === b2 ? '&' : '*'); }   // shoulder plate
    set(g, 39, 17 + B, '$'); set(g, 42, 17 + B, '$');
    const cx = 42, cy = 22 + B;   // chest core: an iron ring round a green crystal
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 3; dx++) { const d2 = dx * dx + dy * dy; if (d2 > 14) continue;
      const m = Math.abs(dx) + Math.abs(dy) * 0.7; set(g, cx + dx, cy + dy, m <= 2.2 ? (dx <= 0 && dy <= 0 ? '0' : 'K') : d2 > 9 ? (dy < 0 ? '#' : '@') : '@'); }
    for (let y = hTop(29) + B + 5; y <= hBot(29) + B; y++) { set(g, 28, y, 'm'); set(g, 29, y, 'a'); }   // girth strap and its brass buckle
    rect(g, 27, hBot(29) + B - 4, 4, 3, ';'); set(g, 28, hBot(29) + B - 3, 'm'); set(g, 29, hBot(29) + B - 3, 'm');
    set(g, 45, 17 + B, ';'); set(g, 46, 18 + B, ';'); set(g, 45, 18 + B, 'x');   // breastcollar ring
    if (!harness) { const top = 9 + B;   // a power pack on the croup, behind the cantle, its screen lit green
      for (let x = 13; x <= 21; x++) for (let y = top; y <= top + 4; y++) set(g, x, y, y === top ? '+' : y === top + 4 || x === 13 ? '&' : x === 21 ? '@' : '*');
      for (let x = 15; x <= 19; x++) { set(g, x, top + 1, '@'); set(g, x, top + 2, x === 16 ? '0' : 'K'); } set(g, 15, top + 2, '@'); set(g, 19, top + 2, '@'); }
  }
  const lh = leg('LH'), lf = leg('LF');
  const pivot = rear ? foot('LH', HIP.H[0]) : null;
  return { rows: outline(g), B, nb, mouth: [hd.mouth[0] + HO, hd.mouth[1] + nb], horn: [36 + HO, hTop(35) + B - 6], pivot: pivot && [pivot[0] + HO + 0.5, pivot[1]] };
}

/* one frame: horse + rider + reins in one grid, CW x FH, hooves on row FH-2. PT rows of headroom for a raised gun or a rearing horse */
const CW = 72, CH = 58, HY = 12, PT = 40, FH = CH + PT;
function riderPose(gn, ph) {
  if (gn === 'walk') return { lean: 0, coat: 0.25 * Math.sin(2 * TAU * ph), flap: Math.sin(2 * TAU * ph) > 0 ? 1 : 0, swing: Math.round(0.6 * Math.sin(TAU * ph)), post: 0 };
  if (gn === 'trot') { const up = Math.sin(2 * TAU * ph) > 0.2; return { lean: 1, coat: 0.5 + 0.4 * Math.sin(2 * TAU * ph), flap: up ? 0 : 1, swing: 0, post: up ? -1 : 0, wind: true }; }
  return { lean: 3, coat: 1.7 + 0.3 * Math.sin(TAU * ph * 2), flap: -1, swing: 1, post: 0, wind: true };   // v25: and further into the gallop
}
function line(grid, x0, y0, x1, y1, sag, c) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 2;
  for (let s = 0; s <= n; s++) { const t = s / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag;
    const X = Math.round(x), Y = Math.round(y); if (grid[Y] && X >= 0 && X < CW) grid[Y][X] = c; }
}
/* p: { gait, coat, hands: 'one'|'both'|'gun', aim, handH, lean, rise, flash, rear: {a, paw} | null } */
function compose(p, ph) {
  const J = p.jump != null && !p.rear ? p.jump : null, G = GAITS[J !== null ? 'gallop' : p.gait], C = COATS[p.coat] || COATS.bay, rear = p.rear;   // v23: in the air the horse stretches like the gallop
  if (J !== null) ph = 0.4;
  const hz = horse(G, rear ? 0 : ph, C, rear, false, J), P = riderPose(rear ? 'walk' : G.name, rear ? 0 : ph);
  const post = rear ? 0 : G.name === 'gallop' ? -Math.round(hz.B * 0.5) : P.post, gun = p.hands === 'gun';
  const lean = Math.max(-2, Math.min(4, P.lean + (p.lean || 0) + (rear && rear.a > 0.2 ? 3 : 0)));
  const rd = rider({ ...P, lean, gun, hands: p.hands, aim: p.aim, handH: p.handH, rise: p.rise || 0, flash: p.flash, both: p.both, wpn: p.wpn || 'rev', look: p.look, empty: p.empty });
  const Y0 = HY + PT; let grid = Array.from({ length: FH }, () => Array(CW).fill('.'));
  hz.rows.forEach((r, y) => r.forEach((ch, x) => { if (ch !== '.') grid[y + Y0][x] = ch; }));
  let mouth = [hz.mouth[0], hz.mouth[1] + Y0], horn = [hz.horn[0], hz.horn[1] + Y0 + 1];
  let rx = 17 + HO, ry = Y0 + hz.B - 9 + post - (p.rise || 0) - RT;
  if (rear && rear.a > 0.01) {
    // rear: turn the horse about its planted hind hoof, which stays on the ground row; the rider stays upright in the saddle
    const a = rear.a, ca = Math.cos(a), sa = Math.sin(a), px = hz.pivot[0], py = hz.pivot[1] + Y0, qx = px, qy = FH - 2;
    const out = Array.from({ length: FH }, () => Array(CW).fill('.'));
    for (let y = 0; y < FH; y++) for (let x = 0; x < CW; x++) { const dx = x + 0.5 - qx, dy = y + 0.5 - qy, bx = ca * dx - sa * dy + px, by = sa * dx + ca * dy + py;
      const X = Math.floor(bx), Y = Math.floor(by); if (Y >= 0 && Y < FH && X >= 0 && X < CW && grid[Y][X] !== '.') out[y][x] = grid[Y][X]; }
    const rot = ([x, y]) => { const dx = x - px, dy = y - py; return [qx + ca * dx + sa * dy, qy - sa * dx + ca * dy]; };
    grid = outline(out); mouth = rot(mouth); horn = rot(horn);
    const seat = [rx + 12, ry + 23 + RT], ns = rot(seat); rx = Math.round(rx + ns[0] - seat[0]); ry = Math.round(ry + ns[1] - seat[1]);
  }
  if (gun && !p.both) line(grid, horn[0], horn[1], mouth[0], mouth[1], 3, 'a');
  rd.rows.forEach((r, y) => r.forEach((ch, x) => { const Y = y + ry, X = x + rx; if (ch !== '.' && Y >= 0 && Y < FH && X < CW) grid[Y][X] = ch; }));
  if (!gun) line(grid, rd.hand[0] + rx, rd.hand[1] + ry, mouth[0], mouth[1], 2, 'a');
  if (rd.hand2) line(grid, rd.hand2[0] + rx, rd.hand2[1] + ry, mouth[0] - 1, mouth[1] + 1, 3, 'v');
  return { grid, muzzle: rd.muzzle ? [rd.muzzle[0] + rx, rd.muzzle[1] + ry] : null };
}

/* ---- v12: buggies. The horse goes into harness and pulls a buggy; he drives from the bench; each rig carries its own gun on the dash ---- */
const BUGPAL = { '@': '#3B3138', '#': '#675A62', '$': '#9C8C90', '%': '#D4C6C0',   // iron: dark, mid, light, glint
  '&': '#6E2E1E', '*': '#A94A26', '+': '#D7763A',                                   // rust
  '=': '#3E1E14', '~': '#6E3B22', '^': '#9A5C34', '<': '#C2844C',                   // weathered wood
  '>': '#145A36', '?': '#2DB062', '!': '#9CF5B4', ';': '#C89A4A' };                 // green core, rope and brass
for (const k in BUGPAL) { PAL[k] = BUGPAL[k]; RGB[k] = [1, 3, 5].map(i => parseInt(BUGPAL[k].slice(i, i + 2), 16)); }
const RIGS = { saddle: 'Saddle', buck: 'Buckboard', iron: 'Ironclad', rocket: 'Rust rocket' };
const RIGDEF = {
  buck:   { seat: [41, 63], pivot: [64, 57], hitch: [63, 79], wheels: [[22, 85, 11], [53, 88, 8]], gun: 'Gatling' },
  iron:   { seat: [37, 65], pivot: [62, 59], hitch: [66, 80], wheels: [[20, 85, 11], [54, 88, 8]], gun: 'Cannon' },
  rocket: { seat: [39, 67], pivot: [58, 61], hitch: [70, 78], wheels: [[19, 84, 12], [58, 88, 8]], gun: 'Plasma' },
};
const RW = 142, BOX = 62;   // a rig's frame is RW wide; the horse's own grid starts BOX in
const hsh = (x, y) => ((((x | 0) * 73856093) ^ ((y | 0) * 19349663)) >>> 0) % 1000 / 1000;
function rivet(g, x, y) { set(g, x, y, '%'); set(g, x + 1, y + 1, '@'); }
function bandH(g, x0, x1, y, rv) { for (let x = x0; x <= x1; x++) { set(g, x, y, '$'); set(g, x, y + 1, '#'); set(g, x, y + 2, '@'); if (hsh(x, y) < 0.14) set(g, x, y + 1, '*'); if (rv && (x - x0) % rv === 2) set(g, x, y + 1, '%'); } }
function bandV(g, x, y0, y1, rv) { for (let y = y0; y <= y1; y++) { set(g, x, y, '$'); set(g, x + 1, y, '#'); set(g, x + 2, y, '@'); if (hsh(x, y) < 0.14) set(g, x + 1, y, '*'); if (rv && (y - y0) % rv === 1) set(g, x + 1, y, '%'); } }
function rust(g, x, y, r, seed) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const h = hsh(x + i + seed * 13, y + j + seed); if (i * i + j * j <= r * r + 1 && h < 0.6) set(g, x + i, y + j, h < 0.18 ? '&' : h < 0.45 ? '*' : '+'); } }
/* boards three rows high: a lit top edge, grain streaks, a dark seam, and butt joints that don't line up */
function planks(g, x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) { const r = (y - y0) % 3, row = Math.floor((y - y0) / 3), j = 9 + Math.floor(hsh(row, 7) * 14);
  for (let x = x0; x <= x1; x++) { const s = hsh(Math.floor(x / 5) + row * 31, row), e = hsh(x, y);
    let c = r === 0 ? '^' : r === 2 ? '=' : '~';
    if (r === 1 && s < 0.3 && e < 0.7) c = '='; else if (r === 0 && e > 0.86) c = '<'; else if (r === 1 && e > 0.94) c = '^';
    if ((x - x0) % 26 === j % 26) c = '='; set(g, x, y, c); } } }
/* the horse's harness: a padded collar with iron hames, a back pad and girth, traces down the side, breeching round the haunch; buckles are little iron squares */
function paintHarness(g, B) {
  const tp = x => hTop(x) + B, bt = x => hBot(x) + B, buckle = (x, y) => { rect(g, x - 1, y - 1, 3, 3, '$'); set(g, x, y, '@'); set(g, x + 1, y + 1, '#'); };
  for (let k = 0; k <= 14; k++) { const t = k / 14, x = 38 + t * 7, y = 10.5 + B + t * 14.5;
    set(g, x - 1, y, 'a'); set(g, x, y, 'b'); set(g, x + 1, y, 'i'); set(g, x + 2, y, t > 0.08 && t < 0.92 ? (k % 4 === 1 ? '%' : '$') : 'a'); }
  set(g, 38.5, 9 + B, '$'); set(g, 39, 8 + B, '%');
  for (let x = 26; x <= 31; x++) { const t = tp(x); set(g, x, t - 1, 'i'); set(g, x, t, x === 26 || x === 31 ? 'a' : 'b'); set(g, x, t + 1, 'a'); }
  for (const [x, dy] of [[27, -2], [27, -3], [28, -4], [29, -4], [30, -3], [30, -2]]) set(g, x, tp(28) + dy, '$');
  for (let y = tp(29) + 2; y <= bt(29) - 1; y++) { set(g, 28, y, 'a'); set(g, 29, y, 'b'); }
  buckle(28.5, Math.round((tp(29) + bt(29)) / 2));
  for (let x = 12; x <= 43; x++) { const y = 21 + B + Math.round(Math.sin((x - 12) / 31 * Math.PI) * 0.8); set(g, x, y, 'b'); set(g, x, y + 1, 'a'); }
  buckle(36, 22 + B); buckle(20, 22 + B);
  seg(g, 26, tp(26) + 1, 16, 17 + B, 1, 'a');
  for (let k = 0; k <= 10; k++) { const t = k / 10, x = 15 - Math.sin(t * Math.PI) * 1.6, y = 16 + B + t * 9; set(g, x, y, 'a'); set(g, x + 1, y, 'b'); }
}
/* a spoked wheel at any angle: iron tyre, wooden felloe, spokes, a bolted hub; rust spots turn with it */
function wheelRows(R, ang, kind) {
  const n = R >= 10 ? 10 : 8, s = 2 * R + 5, g = PX(s, s), c0 = R + 2.5, tyre = kind === 'rocket' ? ['&', '*', '+'] : ['@', '#', '$'];
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = x + 0.5 - c0, dy = y + 0.5 - c0, d = Math.hypot(dx, dy); if (d > R + 1.45) continue;
    if (d > R + 0.55) { set(g, x, y, 'k'); continue; }
    const lit = -(dx + dy) / (d * 1.414 || 1), th = Math.atan2(dy, dx), rel = ((th - ang) % TAU + TAU) % TAU;
    let c = null;
    if (d > R - 1.3) { c = lit > 0.35 ? tyre[2] : lit < -0.45 ? tyre[0] : tyre[1]; const h = hsh(Math.floor(rel * 8), R);
      if (h < 0.2) c = kind === 'rocket' ? '@' : lit > 0 ? '+' : '*'; else if (h > 0.86 && lit > 0.2) c = '%'; }
    else if (d > R - 2.8) { const h = hsh(Math.floor(rel * 6), R + 5);
      c = kind === 'buck' ? (lit > 0.4 ? '^' : lit < -0.4 ? '=' : '~') : (lit > 0.3 ? '#' : '@'); if (kind !== 'buck' && h < 0.3) c = '*'; else if (kind === 'buck' && h < 0.12) c = '='; }
    else if (d < R - 2.8 && d > R - 3.6) c = null;
    if (d <= 2.7) c = d <= 1 ? '@' : d <= 1.9 ? (lit > 0 ? '%' : '$') : '#';
    else if (!c && d <= R - 2.8) for (let k = 0; k < n; k++) { const a = ang + k * TAU / n, along = dx * Math.cos(a) + dy * Math.sin(a), perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
      if (along > 0 && perp < 0.75) { c = kind === 'buck' ? (lit > 0.1 ? '^' : '~') : kind === 'rocket' ? (lit > 0.1 ? '#' : '@') : (lit > 0.1 ? '$' : '#'); break; } }
    if (c) set(g, x, y, c); }
  for (let k = 0; k < 4; k++) { const a = ang + k * TAU / 4 + 0.4; set(g, c0 - 0.5 + Math.cos(a) * 2.3, c0 - 0.5 + Math.sin(a) * 2.3, '%'); }
  return g;
}
/* the rigs' own guns, posed along their aim like the rider's */
function drawRigGun(g, rig, ox, oy, aim, spin, rec, pulse) {
  const th = aim * Math.PI / 180, dx = Math.cos(th), dy = -Math.sin(th), px = -dy, py = dx, at = (u, v, c) => set(g, ox + dx * u + px * v, oy + dy * u + py * v, c);
  if (rig === 'buck') {
    for (let y = 1; y <= 7; y++) { set(g, ox - 1, oy + y, '$'); set(g, ox, oy + y, '#'); set(g, ox + 1, oy + y, '@'); }
    for (let u = -4; u <= 2; u++) for (let v = -2; v <= 2; v++) at(u, v, u === -4 ? '@' : v === -2 ? '$' : v === 2 ? '@' : u === 0 ? ';' : '#');
    for (let u = -2; u <= 1; u++) for (let v = -5; v <= -3; v++) at(u, v, v === -5 ? '<' : u === -2 ? '~' : ';');
    for (let v = 0; v <= 3; v++) at(-5, v, '@'); at(-6, 3, '<');
    for (let u = 3; u <= 13; u++) for (const v of [-1, 0, 1]) at(u, v, (v + 1) === spin ? '%' : v === -1 ? '$' : v === 0 ? '#' : '@');
    for (const v of [-2, -1, 0, 1, 2]) at(9, v, ';'); for (const v of [-1, 0, 1]) at(13, v, '@');
    return [ox + dx * 14, oy + dy * 14]; }
  if (rig === 'iron') { const r = rec;
    rect(g, ox - 2, oy, 4, 5, '#'); rect(g, ox - 2, oy + 4, 4, 1, '@'); set(g, ox - 2, oy, '$'); set(g, ox - 1, oy, '$');
    for (let u = -5; u <= -1; u++) for (let v = -3; v <= 3; v++) at(u - r, v, v === -3 ? '$' : v === 3 ? '@' : u === -5 ? '@' : '#');
    at(-6 - r, 0, '$');
    for (let u = 0; u <= 12; u++) for (const v of [-1, 0, 1]) at(u - r, v, v === -1 ? '$' : v === 0 ? '#' : '@');
    for (const u of [3, 7]) for (let v = -2; v <= 2; v++) at(u - r, v, v === -2 ? '%' : v === 2 ? '@' : '$');
    for (let u = 11; u <= 13; u++) for (let v = -2; v <= 2; v++) at(u - r, v, v === -2 ? '$' : v === 2 ? '@' : '#'); at(13 - r, 0, 'k');
    for (let u = 2; u <= 3; u++) for (let v = -6; v <= 4; v++) at(u, v, u === 2 ? '$' : (v === -5 || v === 3) ? '%' : hsh(v, 3) < 0.3 ? '*' : '#');
    return [ox + dx * (14 - r), oy + dy * (14 - r)]; }
  for (let y = 1; y <= 5; y++) { set(g, ox, oy + y, '#'); set(g, ox + 1, oy + y, '@'); }
  for (let u = -4; u <= 2; u++) for (let v = -2; v <= 2; v++) at(u, v, v === -2 ? '#' : v === 2 || u === -4 ? '@' : (u >= -3 && u <= 0 && Math.abs(v) <= 1) ? (u === -2 + (pulse % 2) && v === 0 ? '!' : '?') : '@');
  for (let u = 2; u <= 12; u++) for (const v of [-1, 0, 1]) at(u, v, v === -1 ? '$' : v === 0 ? '#' : '@');
  for (const u of [4, 6, 8, 10]) for (let v = -2; v <= 2; v++) at(u, v, (u / 2 - 2 === pulse) && Math.abs(v) < 2 ? '!' : Math.abs(v) === 2 ? '>' : '?');
  at(12, 0, '?'); at(13, 0, '!'); at(12, -1, '!'); at(12, 1, '>');
  seg(g, ox - 3, oy + 2, ox - 6, oy + 7, 1, '>');
  return [ox + dx * 14, oy + dy * 14];
}
function rigFlash(rows, m, aim, rig) { const th = aim * Math.PI / 180, dx = Math.cos(th), dy = -Math.sin(th);
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (rows[y] && rows[y][x] !== undefined) rows[y][x] = c; };
  const [a, b, c] = rig === 'rocket' ? ['!', '?', '>'] : ['w', 'y', 'o'], L = rig === 'iron' ? 8 : rig === 'buck' ? 5 : 6;
  for (let u = 0; u < L; u++) { const sp = (L - u) * (rig === 'iron' ? 0.5 : 0.3); put(m[0] + dx * u, m[1] + dy * u, u < 2 ? a : u < L - 2 ? b : c);
    put(m[0] + dx * u - dy * sp, m[1] + dy * u + dx * sp, b); put(m[0] + dx * u + dy * sp, m[1] + dy * u - dx * sp, c); }
  if (rig === 'iron') for (let k = 0; k < 8; k++) { const a2 = k / 8 * TAU; put(m[0] + Math.cos(a2) * 3, m[1] + Math.sin(a2) * 3, k % 2 ? b : c); } }
/* the bodies: a back layer behind the driver and a front layer in front of his legs */
function paintRig(bk, fr, rig, pulse) {
  if (rig === 'buck') {
    // bench and backrest, raised on iron brackets
    for (let y = 53; y <= 64; y++) for (let x = 32; x <= 35; x++) set(bk, x, y, y === 53 ? '<' : x === 32 ? '^' : x === 33 ? '~' : x === 34 ? '^' : '=');
    for (let x = 31; x <= 36; x++) { set(bk, x, 52, '^'); set(bk, x, 58, x === 32 || x === 35 ? '%' : '$'); }
    for (let x = 34; x <= 48; x++) { set(bk, x, 62, x === 48 ? '^' : '<'); set(bk, x, 63, '^'); set(bk, x, 64, '='); }
    for (const x of [37, 45]) for (let y = 65; y <= 68; y++) { set(bk, x, y, '#'); set(bk, x + 1, y, '@'); }
    // cargo in the bed: a hooped barrel and a crate with a cross brace
    for (let y = 56; y <= 68; y++) { const ins = y === 56 || y === 68 ? 1 : 0; for (let x = 10 + ins; x <= 18 - ins; x++) set(bk, x, y, ['=', '~', '^', '<', '^', '~', '~', '=', '='][x - 10]); }
    for (let x = 12; x <= 16; x++) set(bk, x, 55, x === 14 ? '<' : '^');
    for (const y of [58, 62, 66]) for (let x = 10; x <= 18; x++) set(bk, x, y, x < 13 ? '$' : x > 16 ? '@' : '#');
    rust(bk, 17, 62, 0, 2);
    for (let y = 60; y <= 68; y++) for (let x = 20; x <= 29; x++) set(bk, x, y, x === 20 || x === 29 || y === 60 || y === 68 ? '=' : (y - 60) % 3 === 1 ? '^' : '~');
    seg(bk, 21, 61, 28, 67, 1, '<'); seg(bk, 28, 61, 21, 67, 1, '^');
    for (const [x, y] of [[20, 60], [29, 60], [20, 68], [29, 68]]) set(bk, x, y, '$');
    // the bed: three boards under an oak rail, iron corners and straps, a chassis beam
    planks(fr, 6, 70, 60, 78);
    for (let x = 5; x <= 61; x++) { set(fr, x, 68, '<'); set(fr, x, 69, hsh(x, 69) < 0.2 ? '~' : '='); }
    bandH(fr, 7, 59, 79, 6);
    bandV(fr, 4, 68, 81, 4); bandV(fr, 57, 68, 81, 4); bandV(fr, 22, 69, 78, 3); bandV(fr, 40, 69, 78, 3);
    rust(fr, 6, 80, 1, 1); rust(fr, 58, 70, 1, 2); rust(fr, 24, 77, 0, 3); rust(fr, 41, 72, 0, 4);
    // a pail hung on the side
    for (let k = 0; k <= 8; k++) { const a = Math.PI * (1 + k / 8); set(fr, 48 + Math.cos(a) * 3, 72 + Math.sin(a) * 2.5, '@'); }
    for (let y = 72; y <= 78; y++) { const w = y < 75 ? 3 : 2; for (let x = 48 - w; x <= 48 + w; x++) set(fr, x, y, y === 72 ? '%' : y === 78 ? '@' : x === 48 - w ? '$' : x === 48 + w ? '@' : y === 75 ? '$' : '#'); }
    set(fr, 49, 76, '*'); set(fr, 47, 77, '&');
    // the splash board curls up at the front; a lantern hangs off it
    for (let k = 0; k <= 17; k++) { const y = 78 - k, x0 = 60 + Math.round(Math.pow(k / 17, 1.6) * 6); set(fr, x0, y, '='); set(fr, x0 + 1, y, '~'); set(fr, x0 + 2, y, k % 4 === 0 ? '<' : '^'); }
    for (let x = 64; x <= 68; x++) set(fr, x, 60, '$');
    for (let x = 60; x <= 65; x++) { set(fr, x, 79, '#'); set(fr, x, 80, '@'); } set(fr, 66, 80, '$'); set(fr, 67, 80, '$');
    set(fr, 63, 64, '#'); set(fr, 63, 65, '@'); rect(fr, 62, 66, 3, 4, 'y'); set(fr, 63, 67, 'w'); set(fr, 62, 66, '@'); set(fr, 64, 66, '@'); rect(fr, 62, 70, 3, 1, '@');
    return; }
  if (rig === 'iron') {
    for (let y = 49; y <= 66; y++) for (let x = 27; x <= 30; x++) set(bk, x, y, x === 27 ? '$' : x === 30 ? '@' : y === 49 ? '%' : (y - 49) % 5 === 2 && x === 28 ? '%' : '#');
    rust(bk, 29, 60, 1, 5);
    const left = y => y < 67 ? 5 + (67 - y) : 5, right = y => y <= 77 ? Math.round(62 + (y - 63) * 0.55) : Math.round(70 - (y - 77) * 1.6);
    for (let y = 63; y <= 81; y++) for (let x = left(y); x <= right(y); x++) {
      let c = '#'; const h = hsh(x, y);
      if (y === 63) c = '%'; else if (y === 64) c = '$'; else if (y >= 80) c = '@'; else if (x === left(y)) c = '$'; else if (x >= right(y) - 1 && y <= 77) c = '$';
      else if (x === 24 || x === 46 || y === 72) c = '@'; else if (x === 25 || x === 47 || y === 73) c = '$';
      else if (x >= 49 && x <= 60 && y >= 65 && y <= 70) c = (x + y) % 7 < 3 ? ((x + y) % 7 === 0 ? '+' : '*') : '@';
      else if (h < 0.06) c = '@'; else if (h > 0.95) c = '$';
      set(fr, x, y, c); }
    for (let x = 8; x <= 62; x += 4) rivet(fr, x, 65); for (let y = 66; y <= 79; y += 3) { rivet(fr, 23, y); rivet(fr, 45, y); } for (let x = 8; x <= 64; x += 5) rivet(fr, x, 78);
    rust(fr, 12, 76, 2, 1); rust(fr, 35, 69, 1, 2); rust(fr, 56, 79, 1, 3); rust(fr, 30, 78, 1, 4); rust(fr, 7, 68, 1, 5);
    for (const [x, y0, l] of [[14, 67, 5], [33, 74, 4], [52, 72, 6], [40, 66, 3]]) for (let k = 0; k < l; k++) set(fr, x, y0 + k, k < l - 1 ? '&' : '*');
    for (let x = 30; x <= 44; x++) set(fr, x, 62, x % 3 ? '@' : '#');
    for (let x = 64; x <= 68; x++) { set(fr, x, 80, '#'); set(fr, x, 81, '@'); }
    return; }
  // rust rocket: a low racer, its engine and exhausts at the back, the green core slung between the wheels
  for (let y = 55; y <= 70; y++) for (let x = 29; x <= 33; x++) set(bk, x, y, y === 55 ? '^' : x === 29 ? '=' : x === 33 ? '=' : (y - 55) % 4 === 3 ? '=' : x === 30 ? '^' : '~');
  for (let y = 60; y <= 71; y++) for (let x = 3; x <= 18; x++) set(bk, x, y, y === 60 ? '$' : y === 71 ? '@' : x === 3 ? '$' : (x - 3) % 3 === 0 ? '@' : y < 63 ? '$' : '#');
  for (const y of [63, 67]) for (let x = -2; x <= 4; x++) { set(bk, x, y, x === -2 ? '@' : '$'); set(bk, x, y + 1, '#'); set(bk, x, y + 2, '@'); }
  rust(bk, 10, 66, 1, 6);
  const top = x => x < 18 ? 67 : x < 28 ? 67 + Math.round((x - 18) * 0.4) : x < 46 ? 71 : x < 54 ? 71 - Math.round((x - 46) * 0.75) : x < 63 ? 65 : 65 + Math.round((x - 63) * 1.0);
  const bot = x => x < 8 ? 77 + Math.round((8 - x) * -0.5) : x < 66 ? 79 : 79 - Math.round((x - 66) * 0.6);
  for (let x = 2; x <= 74; x++) { const t = top(x), b = bot(x); if (t > b) continue;
    for (let y = t; y <= b; y++) { let c = '*'; const h = hsh(x, y);
      if (y === t) c = '+'; else if (y === t + 1) c = h < 0.5 ? '+' : '*'; else if (y >= b - 1) c = y === b ? '@' : '&'; else if (y === 74 || y === 75) c = h < 0.15 ? '*' : '+';
      if (h < 0.05 && y > t + 1 && y < b - 1) c = '$'; else if (h > 0.94 && y > t + 1) c = '&';
      if ((x * 2 + y) % 17 === 0 && y > t + 1 && y < b - 1) c = '#';
      set(fr, x, y, c); } }
  rust(fr, 14, 76, 1, 7); rust(fr, 60, 70, 1, 8); rust(fr, 36, 77, 1, 9);
  for (let x = 6; x <= 70; x += 6) rivet(fr, x, 78 - (x > 66 ? 2 : 0));
  for (const [cx, cy, R] of RIGDEF.rocket.wheels) for (let k = 0; k <= 18; k++) { const a = Math.PI * (1.08 + 0.84 * k / 18); set(fr, cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2), k % 5 === 2 ? '+' : '*'); set(fr, cx + Math.cos(a) * (R + 3), cy + Math.sin(a) * (R + 3), '&'); }
  for (let y = 78; y <= 85; y++) for (let x = 31; x <= 48; x++) { let c;
    if (x <= 32 || x >= 47) c = y === 78 || y === 85 ? '@' : x === 32 || x === 47 ? '$' : '#';
    else if (y === 78 || y === 85) c = '@'; else if (y === 79 || y === 84) c = '#';
    else if (x === 36 || x === 40 || x === 44) c = '$';
    else { const band = (x - 33 + pulse * 3) % 9; c = y === 80 || y === 83 ? '>' : band < 2 ? '!' : '?'; }
    set(fr, x, y, c); }
}
/* the frame for a rig: buggy, horse in harness, the driver on the bench, reins, shafts and traces, and the gun on the dash */
function composeRig(p, ph) {
  const G = GAITS[p.gait], C = COATS[p.coat], D = RIGDEF[p.rig], hz = horse(G, ph, C, null, true), P = riderPose(G.name, ph), gun = p.hands === 'gun';
  const Y0 = HY + PT, bump = p.bump || 0, out = Array.from({ length: FH }, () => Array(RW).fill('.'));
  const stamp = (rows, dx, dy) => rows.forEach((r, y) => r.forEach((ch, x) => { const Y = y + dy, X = x + dx; if (ch !== '.' && Y >= 0 && Y < FH && X >= 0 && X < RW) out[Y][X] = ch; }));
  const bk = PX(RW, FH), fr = PX(RW, FH), gn = PX(RW, FH), sh = PX(RW, FH);
  bk.oy = fr.oy = gn.oy = -bump;
  paintRig(bk, fr, p.rig, p.pulse || 0);
  stamp(outline(bk), 0, 0);
  stamp(hz.rows, BOX, Y0);
  // shafts: from the bed's front to the hames, along the horse's near side; traces from the collar to the singletree
  const hame = [BOX + HO + 44, Y0 + 20 + hz.B], [hx, hyy] = D.hitch;
  seg(sh, hx, hyy - bump, hame[0], hame[1], 2, a => a === 0 ? '<' : '~'); set(sh, hame[0], hame[1], '$'); set(sh, hame[0] + 1, hame[1], '%');
  const shR = outline(sh);
  stamp(shR, 0, 0);
  const lineB = (x0, y0, x1, y1, sag, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 2;
    for (let s = 0; s <= n; s++) { const t = s / n, X = Math.round(x0 + (x1 - x0) * t), Y = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag); if (out[Y] && X >= 0 && X < RW) out[Y][X] = c; } };
  lineB(BOX + HO + 12, Y0 + 22 + hz.B, hx + 1, hyy + 1 - bump, 2, 'a');
  // the driver
  const rd = rider({ ...P, lean: Math.max(-2, Math.min(4, (p.lean || 0) + (G.name === 'gallop' ? 3 : G.name === 'trot' ? 1 : 0))), gun, hands: p.hands, aim: p.aim, handH: p.handH, rise: 0, flash: p.flash, both: p.both, wpn: p.wpn || 'rev', look: p.look, empty: p.empty, swing: 0 });
  const rx = D.seat[0] - 12, ry = D.seat[1] - 23 - RT - bump + (G.name === 'trot' && P.post ? -1 : 0);
  stamp(rd.rows, rx, ry);
  stamp(outline(fr), 0, 0);
  // the gun on the dash
  const [gx, gy] = D.pivot, m = drawRigGun(gn, p.rig, gx, gy, p.gaim || 0, p.gspin || 0, p.grec || 0, p.pulse || 0);
  const gR = outline(gn); if (p.gflash) rigFlash(gR, [m[0], m[1] - bump], p.gaim || 0, p.rig); stamp(gR, 0, 0);
  // reins run the long way, from his hands to the bit
  const mouth = [hz.mouth[0] + BOX, hz.mouth[1] + Y0];
  if (!gun) lineB(rd.hand[0] + rx, rd.hand[1] + ry, mouth[0], mouth[1], 5, 'a');
  else lineB(D.pivot[0] - 1, D.pivot[1] + 7 - bump, mouth[0], mouth[1], 4, 'a');
  if (rd.hand2) lineB(rd.hand2[0] + rx, rd.hand2[1] + ry, mouth[0] - 1, mouth[1] + 1, 5, 'v');
  return { grid: out, muzzle: rd.muzzle ? [rd.muzzle[0] + rx, rd.muzzle[1] + ry] : null, gmuzzle: [m[0], m[1] - bump], dx: -BOX };
}

/* ---- v13: drones. Rusted iron, bone and a green core, drawn facing left (toward him when they're ahead); the app flips them ---- */
const DRONEPAL = { '(': '#5E4C46', ')': '#AE9C8A', '[': '#E4D6C0', '{': '#FF3B30', '}': '#FFC9B8' };   // bone: shadow, mid, light; red-hot eye and its core
for (const k in DRONEPAL) { PAL[k] = DRONEPAL[k]; RGB[k] = [1, 3, 5].map(i => parseInt(DRONEPAL[k].slice(i, i + 2), 16)); }
const GLOWCH = '>?!c{}';   // these stay lit at night
function polyFill(g, pts, col) {   // scanline fill; col may be a function of (x, y)
  const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++) { const xs = [], yc = y + 0.5;
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx2, by] = pts[(i + 1) % pts.length]; if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx2 - ax)); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) set(g, x, y, typeof col === 'function' ? col(x, y) : col); } }
function discFill(g, cx, cy, r, col, ry) { ry = ry || r; for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
  const u = (x - cx) / r, v = (y - cy) / ry, d = u * u + v * v; if (d <= 1.02) set(g, x, y, typeof col === 'function' ? col(x, y, u, v, d) : col); } }
const ironAt = (u, v) => u + v < -0.7 ? '$' : u + v > 0.75 ? '@' : '#';   // lit from the upper left
const rustAt = (x, y, s) => { const h = Math.sin(x * 12.9898 + y * 78.233 + (s || 0)) * 43758.5453 % 1; return Math.abs(h) < 0.2 ? '&' : Math.abs(h) < 0.55 ? '*' : '+'; };
function flame(g, x, y, len, w) { for (let j = 0; j < len; j++) { const t = j / Math.max(1, len - 1), ww = Math.max(0, Math.round(w * (1 - t * 0.8)));
  for (let i = -ww; i <= ww; i++) set(g, x + i, y + j, j < 2 && Math.abs(i) < 1 ? 'c' : Math.abs(i) < ww * 0.5 || j < len * 0.35 ? '!' : '?'); }
  if (len > 3) set(g, x, y + len + 1, '?'); }
function rivetRow(g, x0, x1, y, step) { for (let x = x0; x <= x1; x += step) set(g, x, y, '%'); }

const DRONES = {
  skull: { w: 36, h: 32, cx: 19, cy: 13, r: 11, hp: 3, eng: [[19, 27]], gun: [12, 14] },
  scorp: { w: 46, h: 36, cx: 22, cy: 21, r: 13, hp: 4, eng: [[24, 30]], gun: [19, 7] },
  bomber: { w: 40, h: 42, cx: 20, cy: 16, r: 15, hp: 5, eng: [[4, 25], [36, 25]], gun: [20, 30] },
  bird: { w: 48, h: 36, cx: 22, cy: 17, r: 13, hp: 3, eng: [], gun: [8, 16] },
  mother: { w: 66, h: 48, cx: 33, cy: 18, r: 24, hp: 14, eng: [[12, 33], [54, 33], [33, 40]], gun: [33, 19] },
};
/* f: animation frame 0..2 (thrusters, wings); o: { mines: bitmask still hanging, cock: tail raised 0..1, charge: 0..1 for the mothership's gem } */
function droneRows(kind, f, o) {
  o = o || {}; const D = DRONES[kind], g = PX(D.w, D.h), fl = [3, 5, 4][f % 3];
  if (kind === 'skull') {
    polyFill(g, [[9, 11], [0, 3], [2, 9], [4, 16]], (x, y) => y < 8 ? '+' : rustAt(x, y, 1));   // fins, angled up and out
    polyFill(g, [[29, 11], [36, 3], [35, 9], [32, 17]], (x, y) => y < 8 ? '*' : rustAt(x, y, 2));
    seg(g, 9, 11, 1, 4, 1, '@'); seg(g, 29, 11, 35, 4, 1, '@');
    discFill(g, 20, 13, 10, (x, y, u, v) => (v < -0.35 && u > -0.1) || (u > 0.55 && v > 0.1) ? rustAt(x, y, 3) : ironAt(u, v));
    rivetRow(g, 15, 25, 4, 3); segV(g, 26, 8, 26, 18, 1, '@');
    for (let y = 9; y <= 16; y++) for (let x = 27; x <= 29; x++) set(g, x, y, y % 2 ? '?' : '>');   // vents
    discFill(g, 14, 13, 7, (x, y, u, v) => u + v < -0.6 ? '[' : u + v > 0.6 ? '(' : ')', 7.5);      // the skull plate
    discFill(g, 12, 12, 3, (x, y, u, v, d) => d < 0.25 ? '!' : d < 0.6 ? '?' : '@');                 // the eye
    set(g, 11, 11, 'c'); set(g, 17, 12, '@'); set(g, 17, 13, '@'); set(g, 16, 16, '@');
    for (let x = 8; x <= 18; x++) { set(g, x, 19, x % 2 ? '[' : '('); set(g, x, 20, x % 2 ? ')' : '@'); if (x % 3 === 0) { set(g, x, 21, ')'); set(g, x, 22, x % 2 ? '(' : ')'); } }
    rect(g, 16, 22, 7, 3, '#'); rect(g, 17, 25, 5, 2, '@'); set(g, 17, 22, '$'); flame(g, 19, 27, fl, 2);
    segV(g, 24, 1, 24, 4, 1, '@'); set(g, 24, 0, f === 0 ? '}' : '{'); set(g, 23, 1, '$');   // antenna with a red beacon
  }
  if (kind === 'scorp') {
    const ck = o.cock || 0, tail = [[34, 19], [39, 12 - ck * 2], [38, 5 - ck * 3], [32, 1 - ck * 2], [25, 2 - ck], [21, 6 - ck * 2]];
    for (let i = 0; i < tail.length - 1; i++) { const [ax, ay] = tail[i], [bx2, by] = tail[i + 1];
      for (let s = 0; s <= 4; s++) { const t = s / 4; discFill(g, ax + (bx2 - ax) * t, ay + (by - ay) * t, 3.4 - i * 0.35, (x, y, u, v) => v < -0.3 ? (i % 2 ? '+' : '$') : i % 2 ? rustAt(x, y, i) : ironAt(u, v)); }
      const [mx, my] = tail[i]; set(g, mx, my, '@'); set(g, mx + 1, my, '@'); }
    const [sx0, sy0] = tail[tail.length - 1]; polyFill(g, [[sx0 + 1, sy0 - 2], [sx0 - 5, sy0 + 5], [sx0 - 2, sy0 + 1]], (x, y) => (x + y) % 3 ? '{' : '}'); set(g, sx0 - 4, sy0 + 4, f === 1 ? 'c' : '}'); set(g, sx0 - 6, sy0 + 7, '{');
    polyFill(g, [[13, 16], [32, 14], [36, 19], [34, 26], [14, 26]], (x, y) => y < 18 ? (x < 22 ? '+' : rustAt(x, y, 4)) : y > 23 ? '@' : x > 26 ? '#' : rustAt(x, y, 5));   // hull
    for (const sx2 of [17, 22, 27]) polyFill(g, [[sx2 - 2, 16], [sx2 + 1, 9], [sx2 + 2, 16]], (x, y) => y < 12 ? '[' : ')');   // spines
    for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x += 2) set(g, x, y, y === 18 ? '!' : '?');
    rivetRow(g, 15, 33, 24, 3);
    polyFill(g, [[6, 16], [15, 14], [16, 24], [7, 24]], (x, y) => y < 17 ? '+' : rustAt(x, y, 6));   // head
    set(g, 9, 18, '}'); set(g, 10, 18, '{'); set(g, 13, 18, '}'); set(g, 12, 18, '{'); set(g, 9, 19, '{'); set(g, 13, 19, '{'); set(g, 11, 17, '{');
    for (let x = 7; x <= 15; x++) { set(g, x, 22, x % 2 ? '[' : '('); if (x % 2) set(g, x, 23, ')'); }
    const claw = (ox, oy, back) => { seg(g, 16, 22 + oy, ox + 7, oy + 27, 2, back ? '@' : '#'); discFill(g, ox + 7, oy + 27, 2, back ? '@' : '$');
      polyFill(g, [[ox + 7, oy + 25], [ox, oy + 23], [ox + 2, oy + 26], [ox + 5, oy + 27]], back ? '(' : (x, y) => y < oy + 25 ? '[' : ')');
      polyFill(g, [[ox + 7, oy + 29], [ox, oy + 32], [ox + 3, oy + 29], [ox + 5, oy + 28]], back ? '(' : (x, y) => y > oy + 30 ? '(' : ')'); set(g, ox + 3, oy + 27, back ? '@' : '('); };
    claw(4, -4, true); claw(0, 0, false);
    for (const lx of [22, 26, 30]) { seg(g, lx, 25, lx + 1, 29, 1, '@'); set(g, lx + 2, 30, '#'); }
    rect(g, 22, 26, 5, 3, '#'); set(g, 22, 26, '$'); flame(g, 24, 30, fl - 1, 1);
  }
  if (kind === 'bomber') {
    rect(g, 18, 0, 4, 2, '#'); set(g, 18, 0, '$'); set(g, 19, 0, f === 0 ? '}' : '{'); set(g, 20, 0, '{'); rect(g, 13, 2, 14, 3, '#'); for (let x = 13; x < 27; x++) set(g, x, 2, x < 20 ? '$' : '+');
    rect(g, 9, 5, 22, 10, '#'); for (let y = 5; y < 15; y++) { set(g, 9, y, '$'); set(g, 30, y, '@'); }
    for (let y = 7; y <= 12; y++) for (let x = 12; x <= 27; x++) set(g, x, y, (x - y) % 6 === 0 || (x - y) % 6 === 1 ? '!' : x === 19 || x === 20 ? '#' : y === 7 ? '?' : '>');   // the window
    for (let x = 12; x <= 27; x++) { set(g, x, 6, '$'); set(g, x, 13, '@'); } set(g, 11, 6, '%'); set(g, 28, 6, '%');
    polyFill(g, [[5, 15], [35, 15], [33, 25], [7, 25]], (x, y) => y === 15 ? '$' : y > 23 ? '@' : x > 13 && x < 27 && y > 16 && y < 23 ? rustAt(x, y, 7) : '#');
    polyFill(g, [[15, 18], [25, 18], [20, 23]], (x, y) => y < 20 ? '+' : '&'); set(g, 20, 20, '@'); set(g, 19, 19, '@'); set(g, 21, 19, '@');
    for (const [px, rs] of [[0, 8], [33, 9]]) { rect(g, px, 14, 7, 10, '#'); for (let y = 14; y < 24; y++) set(g, px, y, '$'); set(g, px + 1, 14, rs > 8 ? '+' : '%');
      for (let y = 16; y <= 21; y++) { set(g, px + 2, y, '?'); set(g, px + 4, y, '?'); } set(g, px + 2, 16, '!'); set(g, px + 4, 16, '!'); rect(g, px + 2, 24, 3, 1, '@'); flame(g, px + 3, 25, Math.max(2, fl - 2), 1); }
    rivetRow(g, 7, 33, 24, 4); rect(g, 11, 26, 18, 2, '@'); for (let x = 11; x < 29; x++) set(g, x, 26, x % 3 ? '#' : '$');
    const mines = o.mines === undefined ? 7 : o.mines;
    [12, 20, 28].forEach((mx, i) => { segV(g, mx, 28, mx, 30, 1, '#'); if (!(mines >> i & 1)) return;
      discFill(g, mx, 34, 3.2, (x, y, u, v) => u + v < -0.5 ? '+' : u + v > 0.6 ? '&' : '*');
      for (const [a, b] of [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]]) set(g, mx + a, 34 + b, '$');
      set(g, mx, 33, '!'); set(g, mx, 35, '!'); set(g, mx - 1, 34, '!'); set(g, mx + 1, 34, '!'); set(g, mx, 34, f === i ? 'c' : '?'); });
  }
  if (kind === 'bird') {
    const W3 = [[[33, 3], [44, 4]], [[35, 9], [46, 12]], [[34, 18], [41, 27]]][f % 3], WF = [[[18, 3], [10, 1]], [[16, 8], [6, 8]], [[17, 18], [10, 25]]][f % 3], S0 = [26, 13];
    const wing = ([el, tip], back) => { const pts = [S0, el, tip]; for (let i = 0; i < 2; i++) { const [ax, ay] = pts[i], [bx2, by] = pts[i + 1];
        for (let s = 0; s <= 6; s++) { const t = s / 6, x = ax + (bx2 - ax) * t, y = ay + (by - ay) * t, len = 4 + (i ? 6 - s * 0.5 : 2 + s), dx2 = (tip[0] > S0[0] ? 0.35 : -0.35);
          for (let j = 0; j < len; j++) set(g, x + dx2 * j, y + 1 + j, back ? (j > len - 2 ? '&' : '*') : j > len - 3 ? '+' : (s + i * 3) % 4 === 0 && j > 2 ? '@' : rustAt(Math.round(x), j, 9)); } }
      seg(g, S0[0], S0[1], el[0], el[1], 2, back ? '(' : ')'); seg(g, el[0], el[1], tip[0], tip[1], 1, back ? '(' : '['); discFill(g, el[0], el[1], 1.2, back ? '(' : '['); };
    wing(WF, true);
    seg(g, 30, 20, 38, 22, 2, ')'); for (let k = 0; k < 4; k++) seg(g, 33 + k * 2, 21, 37 + k * 2, 26 - k, 1, k % 2 ? '*' : '+');   // tail
    discFill(g, 25, 18, 6.5, (x, y, u, v) => (y + 1) % 2 ? (u + v < -0.4 ? '[' : ')') : Math.abs(u) < 0.75 ? (Math.abs(u) < 0.35 ? '!' : '?') : '(', 5);   // ribcage, lit inside
    segV(g, 19, 14, 31, 16, 1, ')');
    for (const lx of [22, 27]) { seg(g, lx, 23, lx - 1, 29, 1, ')'); for (const [a, b] of [[-3, 31], [-1, 32], [1, 31]]) seg(g, lx - 1, 29, lx + a, b, 1, '['); }
    seg(g, 19, 15, 14, 15, 2, ')');   // neck
    discFill(g, 12, 15, 4.3, (x, y, u, v) => u + v < -0.4 ? '[' : u + v > 0.7 ? '(' : ')');   // skull
    polyFill(g, [[9, 13], [2, 16], [4, 19], [9, 18]], (x, y) => y > 17 ? '(' : '['); set(g, 2, 17, ')'); set(g, 3, 18, '(');
    set(g, 11, 14, '}'); set(g, 12, 14, '{'); set(g, 11, 15, '{'); set(g, 10, 14, '{'); set(g, 14, 17, '(');
    wing(W3, false);
  }
  if (kind === 'mother') {
    const ch = o.charge || 0;
    const horn = (pts, w, mir) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx2, by] = pts[i + 1];
      for (let s = 0; s <= 6; s++) { const t = s / 6, x = ax + (bx2 - ax) * t, y = ay + (by - ay) * t, ww = Math.max(1, w * (1 - (i + t) / pts.length));
        discFill(g, mir ? 66 - x : x, y, ww, (X, Y, u, v) => v < -0.3 ? '[' : (i + s) % 5 === 0 ? rustAt(X, Y, 11) : v > 0.4 ? '@' : '#'); } } };
    for (const m of [false, true]) { horn([[22, 16], [13, 10], [7, 3], [9, 0]], 4, m); horn([[27, 12], [23, 6], [24, 1]], 2.2, m); }
    for (const m of [false, true]) polyFill(g, [[26, 14], [6, 20], [4, 25], [12, 27], [26, 25]].map(([x, y]) => [m ? 66 - x : x, y]), (x, y) => y < 19 ? '$' : y > 25 ? '@' : rustAt(x, y, 12) === '+' ? '+' : (x + y) % 9 === 0 ? '&' : '#');
    for (const m of [false, true]) for (const sx2 of [8, 14, 20]) { const X = m ? 66 - sx2 : sx2; polyFill(g, [[X - 1, 26], [X + 2, 26], [X, 31]], (x, y) => y < 28 ? ')' : '['); set(g, X, 27, (sx2 / 6 + f) % 3 < 1 ? '}' : '{'); }
    polyFill(g, [[33, 0], [45, 12], [42, 27], [33, 38], [24, 27], [21, 12]], (x, y) => { const d = Math.abs(x - 33); return y < 10 ? (x < 33 ? '$' : '#') : d > 8 ? '@' : d > 5 ? rustAt(x, y, 13) : '#'; });
    for (let y = 4; y < 34; y++) set(g, 33, y, y % 3 ? '@' : '%');
    for (const m of [false, true]) { seg(g, m ? 45 : 21, 12, 33, 6, 1, '%'); seg(g, m ? 42 : 24, 27, 33, 35, 1, '@'); }
    for (const m of [false, true]) { const X = m ? 38 : 26; for (let y = 22; y <= 26; y++) set(g, X, y, y % 2 ? '?' : '!'); }
    polyFill(g, [[33, 10], [38, 19], [33, 28], [28, 19]], (x, y) => { const d = Math.abs(x - 33) / 5 + Math.abs(y - 19) / 9; return ch > 0.6 ? (d < 0.5 ? 'c' : '!') : d < 0.3 ? 'c' : d > 0.8 ? '>' : x < 33 && y < 19 ? '!' : '?'; });
    for (const [px, py] of [[12, 27], [54, 27]]) { rect(g, px - 5, py, 11, 6, '#'); for (let x = px - 5; x <= px + 5; x++) { set(g, x, py, '$'); set(g, x, py + 5, '@'); set(g, x, py + 2, x % 2 ? '?' : '!'); } set(g, px - 5, py + 1, rustAt(px, py, 1)); set(g, px + 3, py + 4, '+');
      rect(g, px - 3, py + 6, 7, 1, '@'); flame(g, px, py + 7, fl + 3, 2); }
    polyFill(g, [[30, 34], [36, 34], [33, 40]], '#'); flame(g, 33, 39, fl, 1);
  }
  return outline(g);
}

applyLook(LOOK0);

/* Demon clankers, drawn from Art's reference sheet: indexed pixels, a palette per creature, and a flag per colour (k outline, g/p/o glow that stays lit at night, - plain) */
const CKCH = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-/:;<=>?@[]^_{|}~";
const CLANKART = {"reaper":{"w":55,"h":64,"pal":["#160d0d","#000000","#342626","#3d322c","#b98b85","#503c3c","#896b67","#1d1212","#030101","#c4c191","#3c2827","#0e0a09","#221818","#281f1e","#4d3437","#62494b","#000203","#a63a42","#c37261","#4a2321","#391919","#9e353e","#74262f","#813437","#080303","#96544d","#5d2028","#120406","#000004","#48181d","#34aa46","#60e65c","#1e0b0c","#baff96"],"fl":"k-----------------------------gg-g","px":"...............................00..........0.........................................0120........030.......................................01450........0650......................................06470........089a0....................................07960..00000...05910...................................05960.0bccdb000039d0...................................0e99c0bdff6ffcc1f920...........................0.....0005944115f555f6f769d0..........................0100..011bbf444dgce55f55d34b0..........................0e71001365c1c66chijk27b7g1b0...........................0e652affffffa1b1lhiimhiiin0............................07b3ffe37b3fffecoknhjhfhpq1000..00......................015b8e3811172f6f3br1nnhpqd37o00720......................0o00c1008o111oce6f57ssssc555ed56c0......................0..00..08r1b31112f6ff5e5555fff780........................000008mmto63fb1u8a566fffaf6700.......................001tttrmht11od44eugvu11e5671d10......................00bppkklhqnq111b854f1vv1001ec000.....................001kipiimrhnmh1b2671f4415c0.01b0......................01miiihhiiotlmhtd7e61f646d70..00.......................0niiiihhhij1htnn15eb1bf4fd0............................0k11ciipfiq1t1lqg6f1r1144c0.............................0wmr8ihhirk1thw1w11mq114c0............................01mlm1onn11ltln1fdfbqwo010...........................001mlqqmo11wwhllwb6ff1nqq10..........................00ocnlllllnmtm1qlnub1vvwlmho0......................0000rknhhnmhlklqmnkklwvxvxxkq1lq0.....................0wwrqhhlt1cbqr1cmlnqmngbuvvutt1oq0.....................0khlltt1166f1wowlm1llwvvvxxumokw10....................00thjr11ff461000th11hm1buvvdomwm80....................08jlhrr51c6870..0tq1jhovvvv3gtq7c100...................0qlnqr39f44e0..01ltkhq1uud211qw16f7100................0wnowmkf4444f0.087lnlh11b23b11n15f64f110...............0rr0kq07446c1000rlnlhq11cffc1on8gaf669410...............000wc0c442000otllmll1epkknnq1m1011d4ffd0..................000f461001mhnwnlw1f6flpfh1qw00001cf970..................0366a100wlt1whl1111blnph1kq0.01f9f510.................019444101mn11nhk1f621mihp1om100594f950.................01c2c311qlw1nhh1c642511112gk100441o9970................0744449dtnknlht126f54111ffiw1004100e6270.............0014969f49gqnllh11o1f9611effniw00620019560..........0001tc64248146wlllq11iii4211156aips0020019240.........0wtqhq623f611b6wllhw1g5pip111117e6i5100.0c4140........0klhhlr6629e1q32qllh115d44118wk111f44c0.014c260.......0rhlllq866b92kw78lllq17624411rqqr00o63a3005e16c0......0wlhntrtwf3af5tmwmllhk16344511tqqo0.0b7441000cc0.......0cht101mqb16b48qmlnnlr26d661rrqq71007154410..00........0km100wlnmc11cbmlllln12d111ttjqmo001f616510............0ww001nllnqkkwkllnmll1g441wqqqqk100f44eb10..............00.0klllnlnnnlln1klwdf441tqqqtt001666670.................0wlllnlhjmlll818hr5e461qqqkot0.0e46d0.................0rlhlwthj1nllwok1qwf6e11mwmkbr0.026f10.................0whn8rwh11llw10o58w6f101q1tw00.0b25a110................01l8001l1qhm8007473610.010t10..0d4f1hn0................0cl100rlnhnw0.05666a10..0010..0o7661it0................0qr0.01nhq10.01dnjf10.....0..01hm5bhir0.................00..01hq10.0orhild10........01niciiii10.....................0lo0..0qiiihj10.........01miiq1o80.....................0w0...0lkkkliw0.........081kwbf67100....................0...0174621mh0.........0e6cb6ff651100.....................0of446f5180.........0f6f1dff644f5b0....................0e99946620..........023d10733a35fd0....................07dcc777b0...........0000.00000000......................00000000.................................."},"stalker":{"w":59,"h":57,"pal":["#160d0d","#211a18","#332926","#100807","#120e0d","#060303","#0a0706","#4d3835","#bcb88c","#bb9186","#7d595d","#8e6d6b","#f2c5b7","#5d4744","#020000","#000000","#311f1e","#6b504f","#ba7972","#4e4039","#170f0f","#3e2e2d","#96353e","#a25147","#8b2e38","#261011","#4f2727","#7b2933","#050101","#000601","#34aa46","#60e65c","#baff96","#000001"],"fl":"k-----------------------------ggg-","px":".........................................00................................................0000....012000...........................................003456000.0789a30.........................................02b9c98d3e0.0f79cg00........................................044fh99c8200001icb40........................................000e6j99cbf0.0198840..........................................000kb9ca50.0gi89f0............................................0499cd0.0fh9c9f0..........................00000000..........0l9cc1000f99c20.........................0ffffffff00.00.000.0fbb985kfflic960.......................0emnmmmmmopf0ff05ff0001i8cdj9j6dccf0.......................0gqffrmmmmmrsrm3qnmq30fi9cc1a99d7bf0.....................00frspqgrkrmmmrmrpmmorqffj99c5dbbibmng0..................00fkomommmrkfqoormgqmosftbjfe366ibabbiiig0................03lh9inmroommrrooroqrmqf7jbhfhedd47b99bbnn40.............00fn9irooiioooooooorrormf2a2bbfdhabfffe7bib9be0..........00f3roonm99n8nirrrrrooqrome1alk6ffaaf3lhb4t1b99h0.........0pgqmmmorrorn8orniorrrorqomqf1f3dgf3akfalb88uu49i0........0kmmmoor3ffqormi99i8orrrorgmmqflaakf69ifh84tufvv2d0.......0pmqfqopffkff3rrronn9riorropgmmgflffkf6b1acf146ta10.......0prpffm35fa7lhtpoorrmirn9nroofkomqffgrk6f1i9fu00000........03600fp672kb9iafpoo3roiiriioorsfomormrs004i9uv30............000000gccfb9i7ffmqfqooinrn9noogqorrr6f0.04i9but0............0l10599i71dffffmpfpmrrniooiimrorrrfkf0..0fh9u220..........0hcdf99bd600fpr3gf1kofrrn9oii9imoofkh50...0t79hj0.........0kc9199a600.0frqs4dhfqfqoroinror9iffdb20....0fdcl0........00fl4k9af0...0prfftlgv4upmqoroinmopfglbh0.....00d20.......0fqiiiq1f0....0p3fhtvvwwvtofroqqnimf67jih0.......0f0.......0qinnnshg0....0ffladuwwvw1pfrmqpook00kaaff000.....0.......0ennnip1ii20..04144fdjwwwvt4kgrroqqk005ffbbf7d0............0qndnnfa1ih0.0eb999h3x1vuft04qpqms3f00ld5991bc70..........0pnoonfl89q50.0j9iibiin6fk21ffpf5m400.0gbhhii3ac200........0f5h2fbf1cb0.0fgb1699iiig2alla11frf50.0e1k1hbbf7no300......0f8cb9hekaa0.0la1fkxlibiidgflhhh131d6000000f2jgqnan570.....0dci9af00b60.01ibkba1fh999afff1hh1hb9df0...0fnigonilc20...0gc99bf0.040..042hhiibas1989hfsfphddb99b400.057qigpxdcc10..0dci9f0...0....00fellla2f6l79j7dhhdddhi99jf0.0fdifb999c950.0jccd0...........00001f29bg9jffkk31dhdhb8b40..0gcd4lb99ca0.0jccg0...........00fff1b97i9b600000f4dbbed9j0..05hf0fd88ck00jc9f0..........0fb9babqi7c910.....004kkgi9b0...000.0fa9cl003c90.......0000fh9ihdilqpg10......00flklbia0........048c20.0c90...0000fa61b9a257akff00......0sfdbb5bb50.........0hc20.0lc10.062g599799gf0000000.......01bj1ab1ff0..........0acl0..09d0.01985b2bi400.............06aaa5kf000...........0b90...06d0.0gi9fgfjf0...............04daa1lk0.............09d0....00..0a9d7af00.................0f2b2haf0...........01cf0.......05892ae0....................00f6ail0...........0a50.......0fa8i450.......................005bik0.0.........00........0kc9df0..........................049bf0g0................00fbc940...........................0fdia1cg000............0faalgse0..........................03dsa19961ff0..........059caf9bff0........................0fhbdfbb4aicc20.........01c9fabic8f0.......................01bkf292hbb99cj0........0b9f2ba99ch0.......................041001lf22llljch0......0f92fdhaaabc30.......................00..000000000f10.......0000000004lf0....................................00.................000.............................................."},"golem":{"w":70,"h":63,"pal":["#160d0d","#352829","#000701","#110e0c","#60e65c","#c5c291","#3e3532","#765959","#34aa46","#221819","#000000","#baff96","#4f393e","#0c0707","#3f2b2b","#1d0f0e","#b5837c","#63464c","#372120","#482b28","#91646b","#bc5941","#da6f4a","#d15f41","#5d3532","#a77578","#020101","#946f6e","#9f4937","#070303","#000002","#321a18","#754543","#915b5a","#d25a14","#ffa028","#ffe68c"],"fl":"k---g---g--g----------------------ooo","px":"..............................00.............................................................00....0120..................................00.......................0330..004520................................0670....................0.0849008a48b80000...........................035c0...................0a0244b82488442aaad0000.......................075e0..................0a522bb4b84b2a3fggghijja0.....................0d5510..................04b46bb8bb3916khakkklmnod00..................0a55pq0.................0a2838bbbbb3a5cc7hfrrsosnstt0...............00ap55g0.................03pgg2bbbbb4265617r1kppnnmnhca0....0000000000aag555r0................0drrpk2bbbb49q5561h76aautuuatji00000qjjija667g5555ggt0.............00006kh7c23444211557a1dac166c1add33a999aemmns555555555h0.............0a961d2ajooot29c67555caaudvwoa2r55ggtp55hafmmmo55gpgg5ka0............0d7k1aonmnnnnmjac9h5g555555hmnlcgpgppgapggravshvrgggg57a0............097hawmmnnlllllmja3c5gg555555immfrrrpppptggghdwwjgghhaaa0............097c3pgrrgmnllllnmiaak5mgglgg5vwsd7gggppprcgggdlsaaq00000............0thc3pp7lhrlmmlnsxllaaac555g55xslsa3i1p5pppcgpgaaa000................0thc9ppr7jknllllnocsno3qaaaaauqaaaa1haa8e5ppkkgga00...................0dhakr77pgpnlllnnswlns3cadaaaaat3aekpha48aggp7gda0....................0th97aaaaonnllllllllno3cdhaqaaa6h37prpkaaat5p7ghaa00..................0q1c9aa19atlllssllllvat77c3h9aafkhaehrrpgpa7gpg7aiva0..................0a9aahkxcajns7wllsnfaa97aihkaaafh9aaaxpcfaagppdaosoa0..................0qaqpkkkaaslowllslfadh7a97xkqaaaaa1a1panvfaafafwslf0...............000.009rppffavmnlnnlnfahc79ahkkp7h6aa7e1mdysolvoaiwsssa0.............0aaa00argga3h6aojaaaaaaaka7faaerrkppda7ecmfzyyzywaisssla0............0fnnmsacpg1ig77aaaaa166aq7a7qsoaackxp9aad7gfzzyzysaawlsla0...........0dnksmsrigraprriaaaaahhhaa7g7qslnoahrphaaaapxmsslootaaolf0...........0awmonl1rah31pr7a0q7hcch6ade7ajssxmfcrphaa3auwwooooieadasf0...........0dnnnmjafaaa1kp900a9hhhhfa7xiawlssla7kxk19heaaaaaaa9hfcafd0..........0alllnma755pcfaia0.0aaffda7h76fsswssu7kxkk77cd6eatat7cdha00.00........0al7wmnap5rkpgrdq0..009faagaiejlshlj3rrrpppp9hhca0a7e7aca0.0aa0.......0allllo9ggkkkkrg60...0671ccakao7sslqaaaadaaaipk900akahth1a0ahp30......0alotaa7ggkkkkkrga0..03ct7hcxaaaaaaavsssnjnvq93a00akvxdh73h1tgra0......0au1o7ppgkpgrkrpa0...0aaap6qachhhunszzzzjzssda0.0a1phahqxgp3cgha0.....0awllxkppphav7gka0...0ac7raaa677hvmzyzzAyzzl90..0f3gaaatkgr7apgc0.....0axplxkrgp3ieaica0..0ac7i79aaa9e9vyyyyyzvyzita000ec76ack7kkx9cgr90...0t9sxskkkppfhpkta0..039ravhac7hwww7x7xxxllsww7wwdt7a6e17777prk97k30...09e7h7rrggg9hgp90...01vkchaa777klxkxxkxkpml7skllaa7vka6h77h933a67d0...0967kpgh6aavjaia00..017vvaa3adwxc97rv6rxvwneox9xaahe9dhhkhaommmjdu0...096kk9adwlmmmfh7vq0.0aaafac7hall2alladnsajmv3laxfehaaccc7dwlksnnlt0...09huaonmnlxnsa7pg7a0.0a77arh1dnl6cnx1cnl61ms3ljwoaa0a6hhhaxswnmllnf0..0tcsnnlllw7lsakrpge0.0ikh9k73jnwcwnl6cmlc1ms1ws6la0.037haaffjoolnxnd0..0assxlllllmsaaacpc0.0hgk7x7ammccwnwchmlc6mnccn6si0.0aeadrgca93assst0...0owwnlmmmwv3gkdp60.0fecrphfnl1clmwhcnnc6nnccnwhna0.0avggkhqpgcasmq0...0jnnmooaa39eppdxc00aaaaaduonlchlnwhhmncclms6llcnf0.0argpca1ppraald0...0oniaa91ikrqpp19a0a7gpcaaamnshhlnohwnmccsmscwncwsu00ak7eaapgkh91ft0...0dq9167kdprehppa00iggggiaipnxhhnnchwllh7omnhjnwcmt00qpk9af6rp3hru0.....0tkkappccppfk3d0dpgpp7eanllllslmchslmo7hmnc6nl6sst0a1eaegg3h9rrq0.....0qhp9kpxapgiadqa7pgpr7aaonnmnllnwhsnlchhmnwcxns7nj00achgg77acp7d0......03kc9kkfaat936agkkp77caaadvlnmlnnlllw7hlmsclnlnsaq0ac7kk7dhhhd0........00aaaa0000ah6crkkr779aaa00qdvlnnxllmlhsmlllnnja9300aa16d7kca0...........0000..0tw7dhrkrk7cqcca0.000a9immmlslnmllnn3a9cca0000aa99a0.................0qoswahcchh7i1h7a0....000avommnnmlmsaa6cchd0...00000..................09ssfjowood9ach6a0.......00aavsmmmoa2cccchu00........................0a7wwwnmmmnlothha0..........0daaaowauccc3ooojq0.......................0awhsslllllllohea0..........0u1uaaaaccc3wnmlnf0.......................0fxssaaaaaatoww90...........0dhcdaa9cc6fmnoaaaa0......................0floa1gg55giawsf0...........03ccticcch9awjur5gpa0.....................0tia9krpppk7tqsf0..........03cccqcccc6a9997kppgh0.....................0taa7h7prr77ca3u0..........09hh3fhcch397h7kk7xkrd0...................097697hkppp77hthca0.........0ttqtd11eea67kppppggg30...................0679ckrgggggppfeia0..........0000000003aaaaaaaaaaa0...................0dfa39f9999999q000....................000000000000.....................00000000000000............................................."},"wraith":{"w":37,"h":61,"pal":["#160d0d","#1a2d12","#34aa46","#0c1207","#baff96","#60e65c","#040602","#c6d398","#000400","#201f15","#c9ff9e","#000000","#0d0706","#221412","#c79893","#795759","#2f3221","#3d2c29","#b28084","#433732","#000002","#030101","#461c1d","#a56e6e","#af5247","#1b0909","#435b32","#a0373f","#7c2b30","#778359","#b03b43","#3e482d"],"fl":"k-g-gg--------------------------","px":".............00............00...................00120..........02300................032450..........055260..............0675580..........0854280............0172420............0944a30..........0b5a4560............0b5425b00.......002424580........00...024544510.....08844445b0.0000000bb00.034444420....082444445600cddbdcccef60034444420....034454444g3hiefheeejdeigb24444420....03444444448jffkjiiii9jeeh24444420....0144444554426lmdbfiniefiid2444530.....035444454443oooo6ninnffiic244b0.......03244444442oonochinnifinnb45b0........0b2544445poooobjennnnfnnp510..........0bq2544brooorkieeinnjnnj80............008b66soffomkjfeeeiffiic0.............0bfhcoorrolhbbbheenneef0.............0bnfcrsrrm3i9652bjeetbb0.............0knfjbbbbhnied38bbnf5b0..............0bdiibjfd9ieeeffejgfbnb0..............00bbbfffb3nfcneeeen7nb0.........00000..00cdnifbbbb97jefehb0........00psrsc000kpb63bpbbhbeb797b0.......00csrrrrrmcbmrpsbdfjbfgbb7bnb0......0bmrurrmmsslmrsbsrd9jbifnbbbb0.......0russrursmbrsrmpprudbbienf6ib0.......0rsb0bsspbrrssdmsprumb6neeceb0.......0rc0.0cbbsuupbbdusmsurbbf77ebb0......0d0.0bpmsuusbf3bsurmsuupb9tfbml0......0.0druuuusbbngbbsrrsmuuslbbmob0.......0dursurpb9fi9bbbmuumcsuurrumb0......0lsubducb66ffbdjbbmuuscmsrsmb0.......0muumrrbbfbjbljfjbbsuurmmsrb60......0musrrumpbnfnblffnf9bsurssudbfb0....0dusbsrrb00cid00bfiit5bsurumbbib0....0msbbrum0.0bid0chbjn542buurbjpib0....0pc0luup00bnhf69njb855gbsumbjij0......00.0ssb00bibfcdnnndbbb3lub0bib0.........0ms0.0bidfcchnniffnhlsbchic0.........0crc0.0hejb0bbf22inhll0df9nb0.........0md0.0bnd0bfdb445hb000df8nb0..........00..0jefcbfnjcbbl0..0dfhib0.............0belfh3jnnnnnh0..0cfnh0..............0bebfj03p25en9b0..0000................0edfh0081228fg0......................0jenc00gn55nij0.......................0bb0.09244in90........................00..033113c0..............................001330................................05420...............................005420..............................0222510..............................045000................................00..00..................................0520.................................02v0................................0000................................0520.................................0v10..................................00................"},"hound":{"w":66,"h":42,"pal":["#160d0d","#000000","#2b1f20","#241c1a","#342726","#342e26","#4e3d39","#020101","#735657","#f5ccbd","#0c0807","#c49991","#bf827d","#110d0b","#a07979","#926364","#543d3a","#c75f44","#1f1615","#1b110f","#6f4039","#4b332f","#5a4e42","#35211e","#402d2c","#070404","#433331","#5c403d","#000003","#34aa46","#000800","#60e65c","#baff96","#9ed682","#d25a14"],"fl":"k----------------------------g-gg-o","px":"............0000000000......................................................0012324545670...................................................0011899999998a0..........................0......................001599bcbbb6d000..................0.......010....................07efgbecbb6100...............00...060.....01h10...................0g9fieecej00...........0....0510.07910....01hk0..................0l6emgcbb10............0100..08b70079i0....01hh30................0nhhkj3mmj0.............0b810.069b1019910...01hjh1000............01hhfhk1000..............029ba001b9fj799m0...01h1hk0lo0............01jkhp0.............000.01b991lklni11mb9i00.01c1kcalhp0..........01e8i10..........0..01m1000o88nhhhhckhhd82ip001c41bqnhn0.........018bf670.........010001b9m11re6hhrhhh3hhhjsee6a1cq1fe1hh10........0b9beo0.........059m1001cfm6ce2hhhhk11iffe18febjqe18bonhj0........0i14830.........0jm9bdi4fereemkffhk13tusfeo1gfoi1fd7bc1ia0.........0prrp0....000.0pjdnn18eff2ccqkhhhud9vvu6eepfeej1421befcfa00.......0geem100005e70ahhhhhhirer7jd1jihjuvtww3amm1rfe4bbegd8ccchl10......0geempee31bbe1hf8hhfhk1111f34e13uttwwwv1hhk11d15cccoq15bchk0......0m981fecogceglhhkhhrhn2f78b1beafdwvwwww1hfh1jj1o14o4bedv6bhp0......0118fe22fi11hhhhhhhh18e1b8p9i2euvwvwwt1hkkdfrqe814d2bc513c810......018c818e8a1hfhhllkhd881c8dbnp31twwwwujhhkif83cr1ce1j9e9erec40......00110pip7nhfhks4a1o881emibi399dtwwuuhfhh1i4111cccp151vfbcc920.......00.0000hhhhp8eei1111ecpe2bbbe1tt1lhhhn11001ebbbbtu1dttxee10.............0nlly3cef1111a1gd48bcc4lbc1hhha110..0q116c9ftid15xd0..............0idi6eeej1d310001pbe4pikhk1nn1sq30...0000am9ftd0010..............01eacece81igr410.08ba2c8ilamd122r870......0aobee300.........000000jeg4cbce1a2r66700p8j3bcg112p148qm8q0.......00dbbx10........02bi1ambciebbc70018gra00oe2de87000001i8ofea000......039m0........0d992cebbe399bj000d8r8a01bbb1ia0.....0011mej2jd0......0mi0........0eb86bf6ia122d007a888q101cbbqbbi0.....0r81114bbi0......00.........0eqdcb300000000dqq8gp00.0jfm38bba0....0re88818bc10................0lb2fg10.....078rj310....0118o8bm0....018ofeqqmcfa0...............0fbe100......0p882610.....00af4cb700...001367er4bg10.............0ace60.........01oo8a0.......078im4p70....00007grfc300............0ibf10..........03m6q10.......0d4chhh10.......01q188k70..........01feg0...........0dfo8q000.....01fhhhhn0........01r8efl0.........06ecc400...........0i34i11p0....0oe8hhhk000......01cferq1000.....0d9e111a30..........0a8d8eoei0...0abm111sa7a0......08f18rofmq0....068f79bf9j0.........08f2fff3fp0...041e93b9fb10.....0116eb69oc10...074ber98bf0.........07p1ppm1ga0....0decb496bf0......008eeblege0...01bb91c6pb0..........000000000.....04bb9mffpb10......0111m16160....01111da0d0........................071111327j0........00000000......000000.0..........................000000000....................."},"brute":{"w":64,"h":65,"pal":["#160d0d","#000000","#3a2626","#3f2e2d","#080404","#855259","#bc8985","#a67273","#f0c1b2","#6b504f","#0b0807","#d7a69a","#926a6b","#5d413f","#4e3639","#2a1c1c","#181111","#050102","#201214","#020000","#3a1e23","#000201","#150a0c","#a65152","#85345b","#30131f","#512532","#6a2c42","#963cc8","#000002","#51332b","#cf6f55","#cd78ff","#fadcff","#d25a14","#ffa028"],"fl":"k---------------------------p---ppoo","px":"...................................00000........................................................0001223100.....................................................045675887910......00000........................................0a9b8896b8c8d0....013c310......................................01b8977d5cd688100000256bc20.....................................0d886e6e77257bcf11136bdb6c90...................................016777eg1h2c75d8bd85i7697c56g0............................00000.01bb631000g493cb8i686j75a1k620...........................0a4jhj0018bb3a1laa11c772e578cm1g4dc30.........................001knooop4j35c31j1611119h2bb668ea00fc20........................011qoorrroop17bb2jc7mmrh1ee78b76bg00i720.......................01cb87orrrrorm17cb86lpromg6c1q6b78f00e510......................01355rc6bcqqrorh1gee11roo1168cs1b6610fca0......................01qoo777oo6b5qrrqp1114qook1f1986417600240......................0aooooooo6cor76orqrrpqrooo13c31dbb1c80.00.......................0pq114qooro66rr7c5rqqroook1ic213e861c0...........................0h1ag1korrqr77rq766c655r1dk111l48c11m0...........................0155g1qorjiqobcrrcc768f1ccqqr11b71pk10.........................0iknd1e1rop1rrr5767ki5r1it3rrii1l61qrp10.......................0uvvnh5c3iorqrrrrrkr117ki7rwwwiop114qrrp0....................0002vnjgi6751rrrrrrrq11efhj4pwwwxwiqipqrooq0...................0hf15qg62137g1orrrmor111e7397qwxwxwoqqrrrgoq0..................01nvv12666e114hooom1op1ek12c7c7qxwwrekrmhr1pr0..................0fvvv12c7c91000ror11r12c7eh1lfc6sscdmrr111hlq0.................01ncnnunkt52h0.0roi0hm11f76c1f41cc5k1rrph9dm00..................0ivnvnnvnvp10..0kom0001fmii1hc6d47a11oq135cm0...................0rvu11ainv1210.0poj0111m3diac59351101rp4fccu100................0hvmmg379ihfvu0.0kq019nvd1fg1ituuu100hrg019c7ia10................0hg7f76771i771004ahd7579ivvvkuvnvk100kj001d6eg830...............0497m767dme3d0..001nnvngjn5nrunc5rj00h0.0f141eb610..............016536664dcma0...01hjhf3uvnvruvrnr1000..0d62fb7710..............0263566c1cc10...0tqd5c53muuuf1vvvimij0..02c51d6620.............04c7f6b73i7d0...045gc5c5f1kit1fgjgfkok10.012ei326510............0a7d13j3g9720..01ro355c94krrrpdd1k5mrrq10.001hdfcb510...........0aurvv2c19c10..01nq277691qoqrpuvmnd1qoorg0..00133bb70..........0rvvnnr377f10...01o11ma41mooqok15bv111iooni0...0a9g110..........0n5nnvicd57910..01i1aimmkoorqokhidgm4d41koom0...0138710........0gvvvnrmdddc7ca0..00arrroororoopud1u9a95ml1ro10..0gbbb910.......0in1hdg572dcc7610..0iooor1rooootu91uda572531o10..04c7866f0.......016b7995ccccb90..0moooripooopo1fvuvu1d51c7e1h0.0gb6486520......0138bc5d977dbbm0.0pooorqroooi4o1invnk1ag3577g00.098gjecf60.....0188bbc599721fb100moooqqroooojhm1uu1ira01e965g9f006610d8abe0....038bbc559n6d01g0.0rikqqroooop1kmkdu1ur0.0hif178b106f00g81b30....06bbb5ccn5nc100..011qroooooq11orpun1nd0..0a1ibb610c300g81b30...0a8bb655nn9vn10...01qooooo1oq11ork1nbv10.0i5gc669103g009c2610....0f8b7c9nnnvk0...0gqoooook1oq1korrh1vm0..04eibcci0.000464990....001bbccc5nnvj0..0pooooq1opini1rrrrq4h0..01di175910...0991610...01b886ccnnnvn10.01ooqrq11oroo1horrrrqj0..0366gg7d0...0h5aei0....098bbcccnnnvi0..0kno1119mpooq1kooorop10.017cc71gm0....00000....018bbb5cnnnnvm0.0i5oafa5ce1oo14rorqmo10..01ccc73d10.............0e8b86cc5c7vn10015p1m5765e1knhhqr1qqo10...0acccm610.............07887c76c76210.0jr11dc655i1kr00rimooqj0....02c2d710............0f88b7cb8c7d00...01015779ej0qi00k1qor10.....0j5dd610............0f68b8bbbc78a0....00m76c910010..00qoq0.......095ed110............011d6888b68d0..00001d9d210.0....0iop0...00000951nvn10............0001g9b888a0.0mkgivvvm40.......0ioh0..01yaf1fgvvnn10...............00012cc0.0kyzyrvvvnm0.......0ir0..01yzyiunnvvvn10..................0000.01zzvnvuudvr0.......0ii0..0uyyyyrn9nn1a10........................0fvvy1394pr0........00...01dvy4urru196ca000.....................0ifyae66cih0..............0fyih4f1a95977d110.....................00jmcc99910...............000155e49c9cc76bf0.....................01d56675f0.................0195e14d555557c10....................0h676667610.................011100111111110.....................01ff22fff10..................000..00000000.......................000000000......................................"}};
const CLANKS = {"reaper":{"eyes":[[42,16,"g"]],"core":[32,28,"g"],"breath":37,"name":"Hollow drifter"},"stalker":{"eyes":[[53,18,"g"]],"core":[25,28,"g"],"breath":31,"name":"Horned stalker"},"golem":{"eyes":[[45,17,"g"]],"core":[39,33,"o"],"breath":37,"name":"Furnace golem"},"wraith":{"eyes":[[25,18,"g"],[29,19,"g"]],"core":[20,40,"g"],"fly":1,"breath":0,"name":"Chain wraith"},"hound":{"eyes":[[58,20,"g"]],"core":[37,17,"g"],"breath":24,"name":"Scrap hound"},"brute":{"eyes":[[46,12,"p"]],"core":[42,21,"p"],"breath":37,"name":"Ram brute"}};
for (const k in CLANKS) { const A = CLANKART[k], C = CLANKS[k]; C.w = A.w; C.h = A.h; C.feet = A.h - 1;
  A.rgb = A.pal.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  A.ix = new Int16Array(A.w * A.h); for (let i = 0; i < A.ix.length; i++) A.ix[i] = A.px[i] === '.' ? -1 : CKCH.indexOf(A.px[i]); }
/* v17 kyber power-ups, cut from Art's sheet: indexed like the clankers (same CKCH), k outline, g glow */
const KYART = {"green_cell":{"w":15,"h":25,"pal":["#160d0d","#000000","#6a4252","#cdf0c1","#e29d98","#494442","#3c1b15","#432f2f","#040602","#ab7f89","#705261","#d97462","#9a4837","#e75925","#000a01","#040100","#004f18","#002f09","#5bc66d","#130c0c","#83e798","#2fff7a","#cdf0c1","#83e798","#4d8954","#5bc66d","#004f18","#4d8954","#d97462"],"fl":"k--------------------ggg-gggg","px":"....0000000......00123445100...0656757677780.019aa4bacbbb10.075779957ac66601dbdc2a7a272bd01dcdc9449999aa00ddd6111e11f9a00f11eghh3ihej100121klhimnggof00f913lg3llphpf00191mq3mlmmhpf0.0k1go3nnlghpf0.0k1henllphgp0..091klollhggp0..0983lgnponhif00fj1gngphlr1jj01s491g1e1o114d01dcb74444449aa11ddd1226252j9c00811ja95676j1j0.0695992cdd280..08686jj666680...00882aa2100......0011100...."},"ice_shard":{"w":15,"h":23,"pal":["#160d0d","#ddffff","#71dbe8","#96fdfe","#faffff","#00ffff","#96fdfe","#c6feff","#71dbe8","#65feff","#009bca","#24fefe","#faffff","#009bca","#44fefe","#ddffff","#289e9e","#c6feff","#05b6ce","#00f5fe","#038ba4","#38cbd7","#000000","#00070d","#0a6f82","#07464a","#07464a","#05daf3","#289e9e","#082e31","#0a6f82","#05b6ce","#038ba4"],"fl":"kggggg-g-g-g-gg---gg-g---g-gg-g-g","px":".........00............0120..........03450.........067850.........091a50........03bcd5e0......0efc2d5b0.....0g3ch99b50.....07cfije8e0...00kelj552ak0..07mnjl553aj0...j9dm595b2ai00000bd0bhb9kopgf6k03q07rjkql93hd0.00ms55nec1fir0..0mt5ju9223jk0..0tmbt97di630...0emim7rrbvk0...0emmu9jerw0.....00meb9ro0........03ew00........0eek0...........000......."},"red_reactor":{"w":19,"h":25,"pal":["#160d0d","#362222","#72525a","#4c363e","#1a0f14","#e7bdb4","#cf938c","#937375","#624149","#e17666","#e65822","#785d5f","#3a3037","#702a1e","#490a0a","#9e5c5f","#000000","#e65822","#702a1e","#000408","#170104","#a93623","#000003","#f23635","#cf938c","#cd0e1a","#e7bdb4","#a93623","#e17666"],"fl":"k--------g-------gg----ggggg-","px":".......00000...........0.0123340..00....00506728826009a0..05bc264ddee2feeaf0.02gg3f4hhdibfgg1d0.07gg33jddkec34g8f002bd87276666c6841100ahaa41gggeggcdaal00aaaagdegd9mekdaal00ejcjmjngonep4gc4k00g771e4epqppjej7b100ggbgpnkoqpnj4m310.0gg5geenqnnp4jpbb0.0eg5gmdo9p99enebb0.0kk5gmepnpqppjgb80.0ng6gnkpn9pkneg23e00g474rpinnk1kpg780.0437cgkmnpdpggg72300872e57gegkg15fc7800dgdaa7c55678sldk1001gaaabm3c34cfaakc00akgaej1b8824gaeg800df1dk18b1cb34d4880.0000b147777g81m00......00011110000..."},"purple_hex":{"w":20,"h":22,"pal":["#160d0d","#d6a1ae","#a57d80","#8e646f","#7b5465","#000000","#33212a","#412d36","#120b0e","#cc84a7","#f3c6cc","#632927","#ea5a36","#ea5a36","#644850","#ab6675","#00000c","#090015","#4e393f","#9204a8","#f3c6cc","#9204a8","#cc84a7","#2e0c1c","#c33d5b","#833a5d","#000511"],"fl":"k-----------g-------ggg----","px":".......012210.............03334340...........0156766890.........0a13bccb3990.......0a322bddb92e90.....0e7e268bb562f870....01347ghhi7g7fe90...01285gejhklhg58390.0a16486llmalnh74n21088nb48k77k9jlhe4bnn0odddi8lgkaa9jheedod0bdodinh9ajjlgheiddd0ddddinhlljj69pe7ddd00gqq2nhnmllik7i45qq00i3e76iqllhlj6i7e470.0e38216h65h612n4i0...083e41aaaa1ee360.....03446nnnn64440.......03ibddddbi30........0e8n5558n60..........008444460.............076660......."},"amber_charm":{"w":18,"h":25,"pal":["#160d0d","#f7bd4d","#eda83b","#d08433","#cb742a","#3c2714","#371707","#884921","#a35220","#5f2f0c","#000000","#a67038","#eda83b","#8e5b28","#a67038","#251409","#5b3c23","#e39633","#fee959","#f7bd4d","#000002","#0c0302","#e39633","#d08433","#a35220","#5b3c23","#dc5319","#cb742a","#dc5319","#140d08","#6b4f35","#8e5b28","#000100"],"fl":"kg---------gg-----g---gggggg---g-","px":".......01230............0456780..........039aa640..........077bc970...........05def50.........002g786h000......0i1fgffga11j0....0jk3f6795ajf40...0j327all9ma9hh20..0n48ac9licfadhdh00jdbfli9iimoalng2003e4aaopiiciaae4e003e7aa6icc1maa74edgegdaafmqmm6aa7dddg3eeaiammcrf1aedeg0444amoo1ca1mah44007ss6a6ti9aoagssd005s9uufa9aa5gv9s90.0geueg3jjeeeu3f0..03ge85443duuu4e0..0d87s6f6fl788s80..0wtttauddgaftkl0...05ss6555t9s800.....000fdeeda00..........0fff00......"},"blue_tube":{"w":11,"h":28,"pal":["#160d0d","#cceeef","#c3948e","#9b6c77","#835d65","#332228","#12060b","#211e22","#4a3f4b","#9a8284","#db5924","#db5924","#3c211f","#000010","#000000","#652f25","#000f23","#8ccee2","#125972","#00253a","#8ccee2","#2ee5fe","#125972","#3c89a2","#2c9cd2","#cceeef","#3c89a2","#47545c"],"fl":"k---------g------gg--g--ggg-","px":"...01230.....0456780...042388380.047944487400492345abc0022258dbb3007e688566c00884334535002fggggd38005dhijkgg700kglj1lmm0.0kjjn1lom0.0kgmpllpm0.0kg1pphlm0.0kj1hooom0.0kjoollqm0.0kgmllljm0.0kjmllogm0.0njhilmlmr0097ojljlf40086ddjdgcc00bf91228bb00bf5448dbb00cf83445b6008737574e50.089293350...06cc7e0.....07000..."},"pink_twin":{"w":21,"h":24,"pal":["#160d0d","#e5b9aa","#cc9d9f","#806164","#6f4141","#ca4a43","#1e1517","#382425","#11090a","#4e383b","#a56661","#000003","#000000","#927b73","#ca4a43","#a56661","#eb6054","#ca86a3","#000300","#490727","#980471","#640347","#1b0112","#f107b3","#e5b9aa","#ca86a3","#d63187","#980471","#eb6054"],"fl":"k-------------gg-------gggggg","px":".....000011110000........02134555561220......027689544ab66a0.....004ccc77977ccc980...04d3bc3933d7d8cd470.01a92a54c43ac42ae4f0.0g59haaa48377h2g54550055i8b887i9c988i8c5500j7bkjll8ih6ckljkm7j0086knmonjc9cmnlpnj680.03lkqonlc2ijlqonl30..0dmropnlc2imkopnn30..03loonnjc2cmnoonj30..03lnnnllc2imqnnrm30..0dmnnn4kc2imknnlk30..03qknjplc9cjlnjnr30.0d3lklmrjc16mqjmrm340077i3d3476d9c4d3469605sgjddd36794832dd7g50555j6778d2222i7778g50055j3a82d9944h49d7550.0b778b3d779437b6780...000398933d3c7ac00.......090000000900...."},"toxic_canister":{"w":17,"h":26,"pal":["#160d0d","#fbff70","#e19e4f","#90594e","#e19e4f","#a86d46","#4b312e","#936968","#070b0a","#000000","#060000","#c2874e","#1a0f0c","#412522","#6f463b","#fac031","#735230","#c2874e","#000010","#e3ef00","#735230","#a86d46","#152c0f","#35521b","#618d31","#97bb2e","#fbff70","#618d31","#8e8d55","#97bb2e"],"fl":"k---g----------ggg-g-g---gggg-","px":".....0012200........00342555600.....01789999aa7b0...06777c2b7d7eee0.0777766777de7770.0e9dc9fg9fhidcc0..06f8ffifjikj660..03dkjcljddjgi30..076i8m88n88i6e0..0c9mojmpqnon9c0.0fknoproqjjmod5202k9momn11jjns99305k9mom11tqjns895kbk9monjjjjrms895k3k9monrjjjnps895k559moonjjnjps995k052kopjppmpns6250.0c9nmommmmmn9c0..03d727b22777d60..068jhiffigjd8e0.07cffifj8kj6d56e0.0dee6c999c6eec0..0777787e7c73760...07579ccc977e0.....009d773d900........0000000....."},"prism_relic":{"w":21,"h":28,"pal":["#160d0d","#e7aa76","#a37553","#573e32","#90604f","#d08479","#4d7759","#ba7e5c","#5eebde","#363e30","#1f1e10","#3d2b1f","#77563e","#4d7759","#704841","#b27b56","#7aa26d","#000000","#0a0904","#b15e75","#2f0d27","#ffffc2","#f5d59e","#ffffc2","#e7aa76","#d08479","#f5d59e","#b15e75","#b27b56","#000501","#77563e","#704841"],"fl":"k-----g-g-------------gggg-gg-gg","px":".........0110................02340................056370.............0043894a00.........005432834b710.......01cde37b47bd950.....01f6g2hbcfhbf8350....0a47chhi3bjhaffb0....02ebhekhalmhhibc0....044hknkiolpeqib230..0f3ahkliqonrrsthecf0014214hhgll888ha1427003d834hdlll88nib2d6940ff274hu8lp88rhb572f20taihhrhmmo8phehhaai0.0444hn6son8klphbf440.0i47ha6amnrhnvh2200...0b44ahho8hhdhccc0.....0c713h99tha777a0....012d97c1171cc6310.....0fd423fb4fa7d2e0.....03c3cbiceaecb40.......090ccb7ef3aa0.........0.0cb8afi00............02fa470...............0437b0...............03220.................000........."},"green_cluster":{"w":18,"h":25,"pal":["#160d0d","#cffc67","#cffc67","#f3ffba","#95f425","#95f425","#61f507","#f3ffba","#49a41b","#000000","#001300","#49a41b","#3d451a","#61f507","#3d451a","#221516","#b97553","#12060a","#b97553","#c8a152","#3f1e18","#6d3f40","#392c1d","#8d5146","#8e3419","#a24c3a","#000006","#6e2b13","#3d1410","#a24c3a","#c8a152","#da4f19"],"fl":"k-g-g-gg---gg---g------------gg-","px":"........00...............0120..............03240..........0.053260.0.......030033664070......0760484420240....037694677a2240....0336b4438a23250...0687bc26ba4d80....0b81ae28ef28b0...0ga65hijggk4dag0..0gl8bmklnkll8lg0..0konpnqllhniipk0.0oqllpfnnnnllllho0rsgthkiukerjqftpsrrsporpnsoospsroofrosirfolnrrjifsrnsr0soosonkrk9isroos009rr99mjjjji99rr90.0mqook99999opqm0..0ifvvvhnnlrvvfl0...0fvvvfnnlhshh0.....0vovhmmmfll0.......000mnnl000...........0000......."},"magma_slab":{"w":19,"h":27,"pal":["#160d0d","#d56d37","#b64c20","#c48670","#906670","#b64c20","#e2500f","#735458","#9e6e79","#493537","#000000","#634249","#85575d","#312121","#6e4c4f","#e2500f","#602919","#050507","#190809","#010000","#a22702","#ffec82","#000009","#c48670","#46211a","#a22702","#d56d37","#f0ab4f","#634249","#602919"],"fl":"k-g------------g----gg-g--gggg","px":".....001220000.........03455657830......00079aaaaabc000...034bd9974447e3f10.034ebb498438745e5500cb8be8b744c446g550084bh844984dc8456500dad44b4beaiachiij0089c8884ahklghmccg003daacnii2lfggo8eg0.0ibeapiqllffii890..0h889ofllrffim3ir0.0h44skrllffrod3k20.0h83iqrlffrrqdaag0.0a39itfrfrrfmdhig0073jafofrrrkigrfg0.03ed3aafrrk73hae90.08cb438glfi343a4c0.04bb4cnifhece89ce0.04bb78bab3d84eddd900odd98oe847949344c0p661c9b8cccd93b97e0p6595ic77799b477be00556eidogggod7ecb0.09ggdidgpppdidd90...00e77000000c7b0......000......000...."},"teal_pylon":{"w":18,"h":27,"pal":["#160d0d","#cefff8","#4ffef0","#03ffc9","#cefff8","#03c794","#05fff2","#4cc8aa","#0b7a5c","#03a172","#03c794","#25463b","#05e9a7","#4ffef0","#05e9a7","#000000","#4cc8aa","#03a172","#1a1a19","#d4bda9","#0b7a5c","#3f272a","#a67079","#886d65","#804031","#080606","#000003","#cf4911","#cf4911","#cf7257"],"fl":"k-ggggg-------g-gg--g-------g-","px":".........00...............0120.............011330...........0141560...........04225320.........016172360........01267814220.......01647885770......011179996980......09a289a6690.......0bcd8aea380........0e3c35950.........0532e9eb0..........0636a6fg0.........0e3d3hb20........00f626f5i0.......0jifk2hfffj0.....0jlfff28fffij0....0mffffbfffffmn0...0nff8gggg9ffno0..0mnib8578388lnm0.0olpnjjnnnnmjmqlo00rrssolmmmmmlnmtr0rrrrrtlnlllllmnrro0olqffllmmsrffffr0.00lnoploorrionp0....0ll0000000l00.."}};
const KYBER = {"green_cell":{"name":"Green cell","fx":"hp","amt":10},"ice_shard":{"name":"Ice shard","fx":"hp","amt":10},"red_reactor":{"name":"Red reactor","fx":"life","amt":1},"purple_hex":{"name":"Void hex","fx":"hp","amt":20},"amber_charm":{"name":"Amber charm","fx":"hp","amt":10},"blue_tube":{"name":"Blue vial","fx":"hp","amt":10},"pink_twin":{"name":"Twin rose","fx":"hp","amt":20},"toxic_canister":{"name":"Toxic canister","fx":"hp","amt":20},"prism_relic":{"name":"Prism relic","fx":"full","amt":100},"green_cluster":{"name":"Bog cluster","fx":"hp","amt":20},"magma_slab":{"name":"Magma slab","fx":"hp","amt":20},"teal_pylon":{"name":"Teal pylon","fx":"hp","amt":20}};
for (const k in KYART) { const A = KYART[k];
  A.rgb = A.pal.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  A.ix = new Int16Array(A.w * A.h); for (let i = 0; i < A.ix.length; i++) A.ix[i] = A.px[i] === '.' ? -1 : CKCH.indexOf(A.px[i]);
  let s = [0, 0, 0], n = 0, best = null, bl = -1; A.ix.forEach(q => { if (q >= 0 && A.fl[q] === 'g') { const c = A.rgb[q]; s = s.map((v, j) => v + c[j]); n++; const sat = Math.max(...c) - Math.min(...c); if (sat > bl) { bl = sat; best = c; } } });
  KYBER[k].glow = best || [120, 255, 160]; KYBER[k].avg = n ? s.map(v => v / n) : KYBER[k].glow; }
