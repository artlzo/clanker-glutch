// The robot horse: a sprite-stacked character built entirely in code (Art's reference art is only the model sheet).
// Smoother than the first walker test because:
//   * it is made of rounded shapes (ellipsoids, capsules, tori), not boxes, and every voxel keeps the smooth normal
//     of the shape it came from, so the shading falls in soft hue-shifted bands instead of flat faces
//   * the camera is oblique: full height is kept (no vertical squash), so at the side view every row of the art
//     is there, and depth only slides the near side down a little to show the top
//   * 48 turn angles, an outline traced once around the finished image plus a contour line wherever a near part
//     (a leg, the mane) crosses a far one, like a hand-drawn sprite
//   * it is animated in code: an 8-frame trot with jointed legs, and a prance pose like the reference
// Output frames are in the engine's run format { w, h, runs: [x, y, len, hex, letter], ox, oy } (ox/oy = ground point).

/* ---------- materials: dark -> light hue-shifted ramps ---------- */
const MAT = {
  coat:  ['#3a1a1c', '#6a2c24', '#94442c', '#b85e36', '#d48048'],
  armor: ['#5a2018', '#a03e26', '#d8683a', '#f08e58', '#ffbe88'],
  steel: ['#26242e', '#47444f', '#6f6a74', '#9c959a', '#cfc8c4'],
  dark:  ['#1a1620', '#2c2834', '#423c48', '#5c5460', '#776c74'],
  mane:  ['#1a0c16', '#331824', '#4e2632', '#6a3640', '#83484c'],
  gold:  ['#4a2e10', '#8e5e1a', '#cf9a3a', '#f0c860', '#fff0a8'],
  cream: ['#5e4a40', '#a08876', '#d6bea4', '#f0dcc2', '#fff4e4'],
  glow:  ['#0c5a30', '#20a84c', '#54e874', '#a8ffb8', '#e8fff0'],
  strap: ['#24120e', '#3e2018', '#5a2e20', '#74402a', '#8c5232'],
};
const EMIT = new Set(['glow']);
const OUTLINE = 0x160a0e;
const hex = (s) => parseInt(s.slice(1), 16);
const RAMPS = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, v.map(hex)]));

/* ---------- shapes: inside test + smooth normal ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const ellipsoid = (c, r, mat) => ({ mat, box: [c, Math.max(...r)],
  f: (p) => { const d = sub(p, c); return (d[0] / r[0]) ** 2 + (d[1] / r[1]) ** 2 + (d[2] / r[2]) ** 2 <= 1; },
  n: (p) => { const d = sub(p, c); return norm([d[0] / r[0] ** 2, d[1] / r[1] ** 2, d[2] / r[2] ** 2]); } });
// capsule a->b, radius ra->rb, squashed in depth by ys (manes and tails are flat ribbons)
const capsule = (a, b, ra, rb, mat, ys = 1) => {
  const ab = sub(b, a), L2 = dot(ab, ab) || 1;
  const closest = (p) => { const q = [p[0], a[1] + (p[1] - a[1]) / ys, p[2]]; const t = Math.max(0, Math.min(1, dot(sub(q, a), ab) / L2));
    const c = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]; return { d: sub(q, c), r: ra + (rb - ra) * t }; };
  return { mat, box: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.hypot(...ab) / 2 + Math.max(ra, rb)],
    f: (p) => { const { d, r } = closest(p); return dot(d, d) <= r * r; },
    n: (p) => { const { d } = closest(p); return norm([d[0], d[1] / ys, d[2]]); } };
};
// torus around the depth (y) axis: bridle rings, the crystal's bezel, the hip disc rim
const torus = (c, R, r, mat) => ({ mat, box: [c, R + r],
  f: (p) => { const d = sub(p, c), q = Math.hypot(d[0], d[2]) - R; return q * q + d[1] * d[1] <= r * r; },
  n: (p) => { const d = sub(p, c), l = Math.hypot(d[0], d[2]) || 1; return norm([d[0] - d[0] / l * R, d[1], d[2] - d[2] / l * R]); } });
// a short cylinder on the depth axis (a disc), rounded rim
const disc = (c, R, h, mat) => ({ mat, box: [c, R + h],
  f: (p) => { const d = sub(p, c); return Math.hypot(d[0], d[2]) <= R && Math.abs(d[1]) <= h; },
  n: (p) => { const d = sub(p, c), rr = Math.hypot(d[0], d[2]) / R; return norm([d[0] / R * rr * rr, Math.sign(d[1]) || 1, d[2] / R * rr * rr]); } });
const roundbox = (c, hs, rad, mat) => ({ mat, box: [c, Math.hypot(...hs) + rad],
  f: (p) => { const d = sub(p, c).map((v, i) => Math.max(0, Math.abs(v) - hs[i])); return dot(d, d) <= rad * rad; },
  n: (p) => { const s = sub(p, c), d = s.map((v, i) => Math.sign(v) * Math.max(0, Math.abs(v) - hs[i])); return dot(d, d) > 1e-6 ? norm(d) : norm(s.map((v, i) => v / (hs[i] + rad))); } });

function ik(hx, hz, ax, az, L1, L2, bend) {   // in the side plane; bend +1 knee forward (toward -x), -1 knee back
  let dx = ax - hx, dz = az - hz, d = Math.hypot(dx, dz); const mx = L1 + L2 - 0.01;
  if (d > mx) { ax = hx + dx / d * mx; az = hz + dz / d * mx; dx = ax - hx; dz = az - hz; d = mx; }
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), th = Math.atan2(dz, dx) + a * bend;
  return [hx + Math.cos(th) * L1, hz + Math.sin(th) * L1, ax, az];
}

/* ---------- the horse: x along the body (nose at the left, x ~ 3), y depth (+ toward the camera), z up ---------- */
// pose: { ph } trot phase 0..1, or { prance: true }
export function horseShapes(pose) {
  const S = []; let part = 0; const add = (s) => { s.part = part; S.push(s); };
  const ph = pose.ph ?? 0, bob = pose.prance ? 1.5 : -Math.abs(Math.sin(ph * Math.PI * 2)) * 1.2;   // body dips as each pair lands
  const pitch = pose.prance ? 2.5 : 0;                                                               // prancing: chest up
  const B = (x, z) => [x, z + bob + pitch * (31 - x) / 20];                                          // a point on the body, posed
  const P = (x, y, z) => { const [bx, bz] = B(x, z); return [bx, y, bz]; };

  // legs first (body overlaps their tops). Each: coat thigh, steel joint, steel shin, a cuff with green lights, a hoof
  const legs = [
    { hip: [13, 3.6, 24], foot: 9, bend: -1, front: true, near: true, ph: 0 },
    { hip: [16, -3.6, 24], foot: 12, bend: -1, front: true, near: false, ph: 0.5 },
    { hip: [45, 3.6, 25], foot: 49, bend: 1, front: false, near: true, ph: 0.5 },
    { hip: [42, -3.6, 25], foot: 38, bend: 1, front: false, near: false, ph: 0 },
  ];
  for (const g of legs) {
    part++;
    const [hx, hz] = B(g.hip[0], g.hip[2]), y = g.hip[1];
    let fx, fz;
    if (pose.prance) { [fx, fz] = g.front ? (g.near ? [g.foot - 6, 12] : [g.foot + 1, 1.5]) : [g.foot - (g.near ? 1 : -2), 1.5]; }
    else {
      const q = (ph + g.ph) % 1;
      if (q < 0.5) { const u = q / 0.5; fx = g.foot - 6 + u * 12; fz = 1.5; }                    // planted, sliding back
      else { const u = (q - 0.5) / 0.5; fx = g.foot + 6 - u * 12; fz = 1.5 + Math.sin(u * Math.PI) * 6; }   // swinging forward, lifted
    }
    const [kx, kz, ax, az] = ik(hx, hz, fx, fz + 2, 10, 11.5, pose.prance && g.front && g.near ? -g.bend : g.bend);   // a raised foreleg folds the other way
    add(capsule([hx, y, hz], [kx, y, kz], 3.6, 2.1, 'coat'));
    add(capsule([kx, y, kz], [ax, y, az], 1.4, 1.2, 'steel'));
    add(ellipsoid([kx, y, kz], [2.2, 2.2, 2.2], g.front ? 'armor' : 'steel'));
    const cu = (t) => [kx + (ax - kx) * t, y, kz + (az - kz) * t];
    add(capsule(cu(0.55), cu(0.86), 2.3, 2.3, 'dark'));
    const lx = cu(0.7); add(ellipsoid([lx[0], y + 2.1, lx[2]], [0.6, 0.6, 1.1], 'glow')); add(ellipsoid([lx[0] + 1.3, y + 1.6, lx[2]], [0.6, 0.6, 1.1], 'glow'));
    add(ellipsoid([lx[0], y - 2.1, lx[2]], [0.6, 0.6, 1.1], 'glow'));
    add(roundbox([ax - 0.6, y, az - 1.7], [2.2, 1.7, 0.7], 0.9, 'steel'));                     // hoof
    if (!g.front && g.near) add(capsule(P(45, 6.8, 27), [kx, y + 1.5, kz], 0.9, 0.8, 'steel'));   // the piston from the hip disc
  }

  part++;
  // tail: flowing ribbons, flat in depth
  const tail = [[[50, 0, 33], [56, 0, 30], [60, 0, 22]], [[50, 0, 32], [54, 0, 24], [55, 0, 14]], [[51, 0, 33], [58, 0, 28], [63, 0, 25]]];
  for (const [a, b, c] of tail) { add(capsule(P(...a), P(...b), 3, 2.6, 'mane', 0.45)); add(capsule(P(...b), P(...c), 2.6, 1.2, 'mane', 0.45)); }

  part++;
  // body: barrel, chest, hindquarters, neck
  add(ellipsoid(P(31, 0, 29), [17, 7.2, 8.2], 'coat'));
  add(ellipsoid(P(17, 0, 28), [7.5, 7.4, 8.4], 'coat'));
  add(ellipsoid(P(45, 0, 29), [7.5, 7.4, 8.6], 'coat'));
  add(capsule(P(18, 0, 32), P(13, 0, 45), 6, 4.4, 'coat'));
  // head: skull to muzzle, cream nose, ears
  add(capsule(P(13, 0, 47), P(6, 0, 40), 4.4, 3.4, 'coat'));
  add(ellipsoid(P(4.5, 0, 39), [3.2, 3.2, 3], 'cream'));
  for (const y of [-2.2, 2.2]) add(capsule(P(14, y, 50), P(12, y, 55), 1.6, 0.8, 'coat'));
  part++;
  // mane: ribbons from the poll down the neck, swept back
  const mane = [[[13, 0, 52], [22, 0, 50], [30, 0, 43]], [[15, 0, 50], [24, 0, 46], [33, 0, 39]], [[17, 0, 47], [25, 0, 43], [30, 0, 37]], [[12, 0, 52], [17, 0, 54], [24, 0, 53]]];
  for (const [a, b, c] of mane) { add(capsule(P(...a), P(...b), 2.8, 2.6, 'mane', 0.7)); add(capsule(P(...b), P(...c), 2.6, 1.2, 'mane', 0.7)); }

  part = 99;   // tack and armour sit on the body: no contour between them and it
  // tack: noseband and cheek rings, collar with a ring, belly strap with a buckle
  for (const y of [-1, 1]) {
    add(torus(P(8.5, y * 3.9, 41), 1.4, 0.75, 'gold')); add(torus(P(12.5, y * 4.1, 44.5), 1.4, 0.75, 'gold'));
    add(ellipsoid(P(11.5, y * 3.7, 47), [1, 0.8, 0.9], 'glow'));                                      // the eye
    add(roundbox(P(31, y * 7.4, 28), [1.2, 0.5, 1.4], 0.4, 'gold'));                                 // buckle
    // the chest crystal in its dark bezel
    add(disc(P(16, y * 7.4, 27), 4.3, 0.8, 'dark')); add(torus(P(16, y * 7.9, 27), 4, 0.7, 'steel'));
    add(ellipsoid(P(16, y * 8, 27), [1.9, 1.2, 3.2], 'glow'));
    // the hip disc with its orange inset
    add(disc(P(45, y * 7.6, 28), 5.4, 0.8, 'steel')); add(ellipsoid(P(46.5, y * 8.1, 27), [2.4, 0.8, 2], 'armor'));
  }
  add(capsule(P(9, -3.9, 41.5), P(9, 3.9, 41.5), 0.8, 0.8, 'strap'));
  add(capsule(P(16, 0, 36), P(19, 0, 34), 1, 1, 'strap'));
  add(ellipsoid(P(31, 0, 29), [1, 7.9, 8.9], 'strap'));   // belly band: a thin slice just proud of the barrel
  // armour: shoulder plate, forearm plates, the saddle unit with its green lights
  for (const y of [-1, 1]) add(ellipsoid(P(22, y * 5.2, 30), [6.5, 2.8, 5.5], 'armor'));
  add(roundbox(P(38, 0, 37.2), [6, 5.5, 0.8], 1, 'armor'));
  add(roundbox(P(38, 0, 38.6), [3.5, 2.6, 0.5], 0.5, 'dark'));
  for (const x of [36.5, 39.5]) add(roundbox(P(x, 0, 39.4), [0.6, 1.6, 0.2], 0.3, 'glow'));
  return S;
}

/* ---------- voxelize: later shapes win (details over the body), each voxel keeps its shape's normal ---------- */
function voxelize(S) {
  const vox = new Map();
  for (const s of S) {
    const [c, r] = s.box;
    for (let x = Math.floor(c[0] - r); x <= Math.ceil(c[0] + r); x++) for (let y = Math.floor(c[1] - r); y <= Math.ceil(c[1] + r); y++) for (let z = Math.floor(c[2] - r); z <= Math.ceil(c[2] + r); z++) {
      const p = [x, y, z]; if (!s.f(p)) continue;
      vox.set(x + ',' + y + ',' + z, { x, y, z, mat: s.mat, n: s.n(p), part: s.part ?? 0 });
    }
  }
  // keep only voxels with an open face: the inside is never seen
  const out = [];
  for (const v of vox.values()) if (!(vox.has((v.x + 1) + ',' + v.y + ',' + v.z) && vox.has((v.x - 1) + ',' + v.y + ',' + v.z) && vox.has(v.x + ',' + (v.y + 1) + ',' + v.z) && vox.has(v.x + ',' + (v.y - 1) + ',' + v.z) && vox.has(v.x + ',' + v.y + ',' + (v.z + 1)) && vox.has(v.x + ',' + v.y + ',' + (v.z - 1)))) out.push(v);
  return out;
}

/* ---------- render one angle: oblique camera, depth buffer, banded light, one outline + contour lines ---------- */
const SLANT = 0.3;                                         // how far the near side slides down (shows the top)
const LIGHT = norm([-0.5, 0.7, 0.8]);                      // from the upper left, toward the camera
const W = 84, H = 72, OX = 42, OY = 66;                    // frame size; (OX, OY) is the ground point under the pivot
const PIVOT = [31, 0];
function render(vox, turn) {
  const ct = Math.cos(turn), st = Math.sin(turn);
  const col = new Int32Array(W * H).fill(-1), zb = new Float32Array(W * H).fill(-1e9), emit = new Uint8Array(W * H), mid = new Int16Array(W * H);
  for (const v of vox) {
    const n = [v.n[0] * ct - v.n[1] * st, v.n[0] * st + v.n[1] * ct, v.n[2]];
    const lit = dot(n, LIGHT), ramp = RAMPS[v.mat];
    const tone = Math.max(0, Math.min(4, Math.round(1.6 + lit * 2.2 + (n[1] < -0.2 ? -0.4 : 0))));
    const c = ramp[tone];
    for (const sx of [-0.25, 0.25]) for (const sy of [-0.25, 0.25]) for (const sz of [-0.25, 0.25]) {
      const x = v.x + sx - PIVOT[0], y = v.y + sy - PIVOT[1], z = v.z + sz;
      const X = x * ct - y * st, Y = x * st + y * ct;
      const px = Math.floor(OX + X + 0.5), py = Math.floor(OY - z + Y * SLANT + 0.5);
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const d = Y + z * 0.05, i = py * W + px;
      if (d > zb[i]) { zb[i] = d; col[i] = c; emit[i] = EMIT.has(v.mat) ? 1 : 0; mid[i] = v.part; }
    }
  }
  // contour: a pixel on a far surface next to a much nearer one turns dark, so crossing parts read apart
  const out = col.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (col[i] < 0) { if ((x > 0 && col[i - 1] >= 0) || (x < W - 1 && col[i + 1] >= 0) || (y > 0 && col[i - W] >= 0) || (y < H - 1 && col[i + W] >= 0)) out[i] = OUTLINE; continue; }
    for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && col[j] >= 0 && zb[j] - zb[i] > 3.5 && (mid[j] !== mid[i] || zb[j] - zb[i] > 9) && !emit[i]) { out[i] = OUTLINE; emit[i] = 0; break; }
  }
  const runs = [];
  for (let y = 0; y < H; y++) { let x = 0; while (x < W) { const c = out[y * W + x]; if (c < 0) { x++; continue; } const e = emit[y * W + x] && c !== OUTLINE; let k = x + 1; while (k < W && out[y * W + k] === c) k++; runs.push([x, y, k - x, c, e ? 'G' : 'm']); x = k; } }
  return { w: W, h: H, runs, ox: OX, oy: OY };
}

export const HORSE_TURNS = 48, TROT_N = 8;
const POSES = [...Array.from({ length: TROT_N }, (_, i) => ({ ph: i / TROT_N })), { prance: true }];
let baked = null;
/** frames[pose][turn]: poses 0..7 trot, 8 prance. Baked on first use (about half a second). */
export function horseFrames() {
  if (!baked) baked = POSES.map((p) => { const vox = voxelize(horseShapes(p)); return Array.from({ length: HORSE_TURNS }, (_, i) => render(vox, (i / HORSE_TURNS) * Math.PI * 2)); });
  return baked;
}
export const horseTurn = (a) => (((Math.round((a / (Math.PI * 2)) * HORSE_TURNS)) % HORSE_TURNS) + HORSE_TURNS) % HORSE_TURNS;
