// Sprite stacking (fake 3D) for the walker clanker.
// The technique is the one in github.com/danielwh2/sprite-stacking: a small voxel model, drawn layer by layer
// at a turn angle and a camera pitch. Here the model is built in code from the same palette letters as the flat
// sprites, and every angle is baked once at load into the engine's run format, so the game draws it like any
// other sprite (lit, palette-snapped, one outline traced around the finished image, never per layer).
import { runsOf } from './sprites.js';

const PITCH = 0.36;                                  // camera elevation (rad): a side-on camera, a little from above
const CP = Math.cos(PITCH), SP = Math.sin(PITCH);
export const TURNS = 32;                             // baked turn angles for the walking walker
export const PART_TURNS = 16, PART_TILTS = 8;        // baked turn x tumble angles for the flying wreck parts

// light / dark letters for each palette letter: faces toward the light take the first, faces away the second
const RAMP = { r: 'pq', q: 'rv', p: 'pr', c: 'wu', w: 'wc', u: 'cz', z: 'uh', h: 'zh', g: 'uh', y: 'wo', o: 'yx', l: 'ct', t: 'ld', k: 'kk' };
const LIGHT = (() => { const v = [-0.45, 0.55, 0.7], l = Math.hypot(...v); return v.map((a) => a / l); })();   // screen-left, toward camera, up

/* ---------- the model: voxels keyed by position, each a palette letter and a part ---------- */
function vol() {
  const m = new Map();
  const key = (x, y, z) => x + ',' + y + ',' + z;
  return {
    m,
    set(x, y, z, c, part) { m.set(key(Math.round(x), Math.round(y), Math.round(z)), { x: Math.round(x), y: Math.round(y), z: Math.round(z), c, part }); },
    box(x, y, z, w, d, h, c, part) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) this.set(x + i, y + j, z + k, typeof c === 'function' ? c(i, j, k) : c, part); },
    paint(x, y, z, w, d, h, c) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++) { const v = m.get(key(x + i, y + j, z + k)); if (v) v.c = typeof c === 'function' ? c(i, j, k) : c; } },
    has: (x, y, z) => m.has(key(x, y, z)),
  };
}
function ik(hx, hy, ax, ay, L1, L2, fwd = 1) {
  let dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy); const mx = L1 + L2 - 0.01;
  if (d > mx) { ax = hx + dx / d * mx; ay = hy + dy / d * mx; dx = ax - hx; dy = ay - hy; d = mx; }
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), base = Math.atan2(dy, dx), th = base - a * fwd;
  return { kx: hx + Math.cos(th) * L1, ky: hy + Math.sin(th) * L1, ax, ay };
}

// The walker, in the flat sprite's own coordinates: x = sprite column (front to the left), z = 30 - sprite row
// (z 0 is the ground), y = depth (+ toward the camera). Same stomp cycle and proportions as the flat walker.
export function walkerModel(ph, firing) {
  const V = vol(), Z = (row) => 30 - row;
  const GY = 30, bob = Math.round(Math.abs(Math.sin(ph * Math.PI * 2)) * -1 + 1), hx = 13, hy = 19 + bob;
  const foot = (p) => { const q = (ph + (p ? 0.5 : 0)) % 1; if (q < 0.5) { const u = q / 0.5; return [hx - 5 + u * 10, GY]; } const u = (q - 0.5) / 0.5; return [hx + 5 - u * 10, GY - Math.sin(u * Math.PI) * 3]; };
  // legs: the far one in the shadow side (y -4..-2), the near one in the light (y 2..4)
  const leg = (p) => {
    const [ax, ay] = foot(p), k = ik(hx, hy, ax, ay, 6, 6, -1), y0 = p ? 2 : -4, part = p ? 'legN' : 'legF';
    const limb = (x0, r0, x1, r1, w, c) => { const n = Math.ceil(Math.hypot(x1 - x0, r1 - r0) * 2) || 1;
      for (let s = 0; s <= n; s++) { const t = s / n, x = x0 + (x1 - x0) * t, r = r0 + (r1 - r0) * t; for (let a = 0; a < w; a++) for (let j = 0; j < 3; j++) V.set(x - (w - 1) / 2 + a, y0 + j, Z(r), c, part); } };
    limb(hx, hy, k.kx, k.ky, 3, 'u'); limb(k.kx, k.ky, k.ax, k.ay - 1, 2, 'c');
    V.box(Math.round(k.kx) - 1, y0 - 1 + (p ? 1 : 0), Z(Math.round(k.ky) + 1), 3, 4, 3, 'y', part);                 // knee joint
    const X = Math.round(k.ax), Y = Math.round(k.ay);
    V.box(X - 3, y0 - 1, Z(Y), 6, 5, 2, (i, j, kk) => kk === 1 && i === 0 ? 'u' : 'g', part);                   // foot
  };
  leg(0); leg(1);
  // hips and body: the rust-red box, darker underside and back, a lit top edge, rivets on both flanks
  V.box(8, -3, Z(19 + bob), 11, 7, 4, 'q', 'body');
  V.box(6, -5, Z(16 + bob), 15, 11, 8, (i, j, k) => k <= 1 ? 'q' : i >= 13 ? 'q' : k === 7 ? 'p' : 'r', 'body');
  for (const x of [8, 17]) for (const y of [-5, 5]) V.paint(x, y, Z(11 + bob), 1, 1, 1, 'y');
  V.paint(11, 5, Z(13 + bob), 5, 1, 2, (i) => i === 1 || i === 3 ? (firing && i === 3 ? 'c' : 'l') : 'z');      // chest vent, near flank
  V.paint(6, -2, Z(13 + bob), 1, 5, 2, (i, j) => j === 1 || j === 3 ? 'l' : 'z');                               // and a grille on the front
  // head: the crt box, with its one big eye wrapped round the front corner, and a 2 px antenna (1 px ones blink as it turns)
  V.box(8, -4, Z(8 + bob), 11, 9, 7, (i, j, k) => k <= 1 ? 'u' : i >= 9 ? 'u' : k === 6 ? 'w' : 'c', 'head');
  V.paint(8, -3, Z(6 + bob), 1, 7, 4, (i, j, k) => (j >= 2 && j <= 4 && (k === 1 || k === 2)) ? (j === 3 && k === 2 ? 'y' : 'o') : 'z');   // the eye, on the face
  for (const y of [-4, 4]) V.paint(8, y, Z(6 + bob), 4, 1, 4, (i, j, k) => i <= 1 && (k === 1 || k === 2) ? 'o' : 'z');                  // ... wrapping onto the sides
  V.box(14, 0, Z(1 + bob), 2, 2, 2, (i, j, k) => k === 1 ? (ph < 0.5 ? 'y' : 'o') : 'u', 'head');
  // arm cannon, forward under the chest, a shoulder block on top
  V.box(2, -1, Z(13 + bob), 7, 3, 3, (i, j, k) => k === 0 ? 'z' : 'u', 'body');
  V.box(1, -1, Z(13 + bob), 1, 3, 3, firing ? (i, j, k) => k === 1 && j === 1 ? 'c' : 'z' : 'z', 'body');
  V.box(8, -2, Z(14 + bob), 3, 5, 5, (i, j, k) => k === 4 && i === 1 ? 'u' : 'z', 'body');
  if (firing) V.box(0, 0, Z(12 + bob), 1, 1, 1, 'l', 'body');
  return V;
}

/* ---------- the renderer: every voxel, at a turn and a tumble, into a 1x art-pixel buffer with depth ---------- */
// turn: yaw about the vertical axis. tilt: roll about the model's long axis first (for tumbling wreck parts).
function bake(voxels, cx, cy, cz, turn, tilt, w, h, ox, oy) {
  const ct = Math.cos(turn), st = Math.sin(turn), cl = Math.cos(tilt), sl = Math.sin(tilt);
  const g = Array.from({ length: h }, () => Array(w).fill('.')), zb = new Float32Array(w * h).fill(-1e9);
  const rot = (x, y, z) => { const y1 = y * cl - z * sl, z1 = y * sl + z * cl; return [x * ct - y1 * st, x * st + y1 * ct, z1]; };
  for (const v of voxels) {
    // which faces of this voxel are open: those drive the shading, and a voxel with none is never seen
    const open = [];
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!v.has(dx, dy, dz)) open.push([dx, dy, dz]);
    if (!open.length) continue;
    let n = [0, 0, 0]; for (const o of open) { n[0] += o[0]; n[1] += o[1]; n[2] += o[2]; }
    const nl = Math.hypot(...n) || 1; n = rot(n[0] / nl, n[1] / nl, n[2] / nl);
    const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    const ramp = RAMP[v.c] || v.c + v.c, c = lit > 0.55 ? ramp[0] : lit < -0.05 ? ramp[1] : v.c;
    for (const sx of [-0.25, 0.25]) for (const sy of [-0.25, 0.25]) for (const sz of [-0.25, 0.25]) {
      const [X, Y, Zc] = rot(v.x + sx - cx, v.y + sy - cy, v.z + sz - cz);
      const px = Math.floor(ox + X + 0.5), py = Math.floor(oy - Zc * CP + Y * SP + 0.5);
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      const d = Y * CP + Zc * SP;
      if (d > zb[py * w + px]) { zb[py * w + px] = d; g[py][px] = c; }
    }
  }
  // one outline around the finished image
  const o = g.map((r) => r.slice());
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== '.')) o[y][x] = 'k';
  return o.map((r) => r.join(''));
}
// a part only hides behind its own voxels, so a part flying off on its own has no holes where it touched the rest
const listOf = (V, filter) => {
  const keep = [...V.m.values()].filter((v) => !filter || filter(v)), at = new Set(keep.map((v) => v.x + ',' + v.y + ',' + v.z));
  return keep.map((v) => ({ ...v, has: (dx, dy, dz) => at.has((v.x + dx) + ',' + (v.y + dy) + ',' + (v.z + dz)) }));
};

// The walker stands on the ground at (13, 0, 0). Each baked frame: { w, h, runs, ox, oy }, ox/oy = the ground point.
const WW = 38, WH = 42, WOX = 19, WOY = 37;
const WALK_PH = [0, 0.25, 0.5, 0.75];
export const WALKER3D = [...WALK_PH.map((p) => walkerModel(p, false)), walkerModel(0, true)].map((V) => {
  const list = listOf(V);
  return Array.from({ length: TURNS }, (_, i) => ({ ...runsOf(bake(list, 13, 0, 0, (i / TURNS) * Math.PI * 2, 0, WW, WH, WOX, WOY)), ox: WOX, oy: WOY }));
});
export const turnIndex = (a) => (((Math.round((a / (Math.PI * 2)) * TURNS)) % TURNS) + TURNS) % TURNS;

// Wreck parts, each around its own centre: { frames[turn][tilt], r (radius), cx/cz (centre in walker coords) }
export const WALKER_PARTS = ['head', 'body', 'legN', 'legF'].map((part) => {
  const list = listOf(walkerModel(0, false), (v) => v.part === part);
  const n = list.length, cx = list.reduce((a, v) => a + v.x, 0) / n, cy = list.reduce((a, v) => a + v.y, 0) / n, cz = list.reduce((a, v) => a + v.z, 0) / n;
  const r = Math.ceil(Math.max(...list.map((v) => Math.hypot(v.x - cx, v.y - cy, v.z - cz)))) + 2, S = r * 2 + 1;
  const frames = Array.from({ length: PART_TURNS }, (_, i) => Array.from({ length: PART_TILTS }, (_, j) =>
    ({ ...runsOf(bake(list, cx, cy, cz, (i / PART_TURNS) * Math.PI * 2, (j / PART_TILTS) * Math.PI * 2, S, S, r, r)), ox: r, oy: r })));
  return { part, frames, r, cx, cz };
});
export const partFrame = (p, turn, tilt) => {
  const w = (a, n) => (((Math.round((a / (Math.PI * 2)) * n)) % n) + n) % n;
  return p.frames[w(turn, PART_TURNS)][w(tilt, PART_TILTS)];
};
