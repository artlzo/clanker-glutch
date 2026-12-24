/* ---- the ride: gait, coat, camera and gun are separate choices; the opening view is the old D (black horse, gallop, gun drawn) ---- */
const RIDE = {
  mount: { label: 'Hero', opts: [['horse', 'On horseback'], ['foot', 'On foot'], ['board', 'Hover board']] },
  gait: { label: 'Gait', opts: [['walk', 'Walk'], ['trot', 'Trot'], ['gallop', 'Gallop']] },
  coat: { label: 'Coat', opts: [['black', 'Black, blaze'], ['bay', 'Bay'], ['palomino', 'Palomino'], ['cyborg', 'Cyborg stallion']] },
  cam: { label: 'Camera', opts: [['follow', 'Rides along'], ['static', 'Locked']] },
  wpn: { label: 'Weapon', opts: Object.entries(WEAPONS) },
  rig: { label: 'Rig', opts: Object.entries(RIGS) },
};
const RD = { mount: 'horse', gait: 'gallop', coat: 'black', cam: 'follow', wpn: 'rev', rig: 'saddle' };
/* each buggy's own gun: rounds, spacing, resting aim (degrees up), sweep while it fires, muzzle speed */
const GUNS = { buck: { n: 14, gap: 0.075, aim: 0, sweep: 5, spd: 620, label: 'Gatling ×14' }, iron: { n: 3, gap: 0.6, aim: 27, sweep: 0, spd: 250, label: 'Cannon ×3' }, rocket: { n: 6, gap: 0.17, aim: 0, sweep: 3, spd: 460, label: 'Plasma ×6' } };
const onFoot = () => RD.mount === 'foot' || RD.mount === 'board';   // v24: the hover board counts as on foot: he stands, aims and fires the same way
const onBoard = () => RD.mount === 'board';
const isRig = () => RD.rig !== 'saddle' && !onFoot();
/* v18: on foot the three gaits are a walk, a run and a sprint; one stride cycle is 8 frames */
const FOOTG = { walk: { speed: 26, cyc: 0.85, run: 0, puff: 0 }, trot: { speed: 58, cyc: 0.72, run: 1, puff: 2 }, gallop: { speed: 86, cyc: 0.6, run: 2, puff: 3 } };
const FN = 12;   // v19.1: twelve frames a stride, so the walk ticks at 14 fps and the sprint at 20
for (const k in FOOTG) Object.assign(FOOTG[k], { stride: FOOTG[k].speed * FOOTG[k].cyc, duty: 1, N: FN, off: {} });
/* the bandana flutter and coat sway for a phase of the stride */
const footBits = (ph, run) => ({ fl: Math.round(Math.sin(TAU * ph) * 1.4), sw: (0.5 - 0.3 * Math.cos(2 * TAU * ph)) * (0.6 + 0.7 * run) });
/* v24: the hover board glides: no stride, three speeds, each faster than a sprint */
const BOARDG = { walk: { speed: 44, cyc: 0.8, lean: 0.12, tr: 0.35, crouch: 0 }, trot: { speed: 88, cyc: 0.7, lean: 0.3, tr: 0.75, crouch: 0 }, gallop: { speed: 130, cyc: 0.6, lean: 0.46, tr: 1, crouch: 1 } };   // v25: he leans and crouches as it speeds up
for (const k in BOARDG) Object.assign(BOARDG[k], { run: 0, puff: 0, stride: BOARDG[k].speed * BOARDG[k].cyc, duty: 1, N: FN, off: {} });
const gaitOf = g => onBoard() ? BOARDG[g] : onFoot() ? FOOTG[g] : GAITS[g];
const PACE = { walk: 'Walk', trot: 'Run', gallop: 'Sprint' };
const BPACE = { walk: 'Cruise', trot: 'Glide', gallop: 'Boost' };
const gaitName = g => onBoard() ? BPACE[g] : onFoot() ? PACE[g] : RIDE.gait.opts.find(o => o[0] === g)[1];
try { const s = JSON.parse(localStorage.getItem('saddle-ride') || '{}'); for (const k in RD) if (s[k] && RIDE[k].opts.some(o => o[0] === s[k])) RD[k] = s[k]; } catch (e) {}
const saveRide = () => { try { localStorage.setItem('saddle-ride', JSON.stringify(lvKeep(RD, 'RD'))); } catch (e) {} };
const rideV = () => ({ gait: RD.gait, coat: RD.coat, cam: RD.cam, dust: onFoot() ? 0 : { walk: 0, trot: 3, gallop: 5 }[RD.gait], trail: !onFoot() && RD.gait === 'gallop' });
const ENV = {
  place: { label: 'Place', opts: Object.keys(PLACES).map(k => [k, PLACES[k].name]) },
  tod: { label: 'Light', opts: Object.keys(TOD).map(k => [k, TOD[k].name]) },
  wx: { label: 'Weather', opts: [['clear', 'Clear'], ['dust', 'Dust'], ['rain', 'Rain'], ['snow', 'Snow']] },
  drones: { label: 'Drones', opts: [['auto', 'Armageddon only'], ['off', 'Off'], ['patrol', 'Patrol'], ['swarm', 'Swarm'], ['onslaught', 'Onslaught']] },
  clank: { label: 'Clankers', opts: [['auto', 'A few, more in Armageddon'], ['off', 'Off'], ['few', 'Few'], ['pack', 'Pack'], ['horde', 'Horde']] },
  kyber: { label: 'Kyber power-ups', opts: [['on', 'On'], ['lots', 'Lots'], ['off', 'Off']] },
  hud: { label: 'Meters', opts: [['on', 'On'], ['off', 'Off']] },
};
const E = { place: 'town', tod: 'dusk', wx: 'clear', drones: 'auto', clank: 'auto', kyber: 'on', hud: 'on' };
/* fidelity: 4 Rich, 3 Game (as before), 2 sixteen colours, 1 four tones, 0 one-bit */
const FID = ['1-bit', '4 tones', '16 colours', 'Game', 'Rich'];
let fid = 3;
try { const s = JSON.parse(localStorage.getItem('saddle-env') || '{}'); for (const k in E) if (s[k] && ENV[k].opts.some(o => o[0] === s[k])) E[k] = s[k];
  if (Number.isInteger(s.fid) && s.fid >= 0 && s.fid <= 4) fid = s.fid; } catch (e) {}
const saveEnv = () => { try { localStorage.setItem('saddle-env', JSON.stringify({ ...lvKeep(E, 'E'), fid })); } catch (e) {} };
/* the rider's pose */
const POSE = { aim: { label: 'Aim', min: -30, max: 90, step: 5, def: 0, unit: '°' }, handH: { label: 'Hand height', min: -3, max: 3, step: 1, def: 0, up: true },
  lean: { label: 'Lean', min: -2, max: 3, step: 1, def: 0 }, rise: { label: 'Stand in stirrups', min: 0, max: 3, step: 1, def: 0 } };
const PS = { hands: 'gun' }; for (const k in POSE) PS[k] = POSE[k].def;
try { const s = JSON.parse(localStorage.getItem('saddle-pose') || '{}'); if (['one', 'both', 'gun'].includes(s.hands)) PS.hands = s.hands; for (const k in POSE) if (typeof s[k] === 'number' && s[k] >= POSE[k].min && s[k] <= POSE[k].max) PS[k] = s[k]; } catch (e) {}

/* ---- frames: compose, tint to the light, add the rim; cached by everything that shapes them ---- */
function frameCanvas(p, ph, T) {
  const rig = p.rig && p.rig !== 'saddle', { grid, muzzle, gmuzzle, dx } = rig ? composeRig(p, ph) : compose(p, ph), t = T.tint, w = grid[0].length, cv = document.createElement('canvas'); cv.width = w; cv.height = FH;
  const cx = cv.getContext('2d'), id = cx.createImageData(w, FH), o = id.data, hot = p.wpn === 'blast' ? 'lc' : p.wpn === 'tesla' ? '-/' : 'wyor';
  for (let y = 0; y < FH; y++) for (let x = 0; x < w; x++) { const ch = grid[y][x]; if (ch === '.') continue; const i = (y * w + x) * 4;
    let c = (p.flash && hot.includes(ch) && muzzle && Math.abs(x - muzzle[0]) < 7 && Math.abs(y - muzzle[1]) < 7) || (p.gflash && gmuzzle && 'wyo!?>'.includes(ch) && Math.abs(x - gmuzzle[0]) < 10 && Math.abs(y - gmuzzle[1]) < 10) || (ch === '!' && p.rig === 'rocket') || GLOW.includes(ch) ? RGB[ch] : RGB[ch].map((n, k) => n * t[k]);
    if (T.rim && ch === 'k' && y < FH - 3) { const nx = grid[y][x + T.rim.side]; if (nx === undefined || nx === '.') c = T.rim.c; }
    o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; }
  cx.putImageData(id, 0, 0); return { cv, muzzle, gmuzzle, dx: dx || 0 };
}
const frameCache = new Map();
function frameFor(p, ph, N) {
  const k = [E.tod, lkKey, p.gait, p.coat, p.wpn, p.hands, p.both ? 1 : 0, p.aim, p.handH, p.lean, p.rise, p.flash ? 1 : 0, p.empty ? 1 : 0, p.rig || 'saddle', p.bump ? 1 : 0, p.gaim || 0, p.gspin || 0, p.grec || 0, p.gflash ? 1 : 0, p.pulse || 0, p.rear ? p.rear.a.toFixed(2) + ':' + p.rear.paw.toFixed(2) : p.jump != null ? 'j' + p.jump : Math.floor(ph * N) % N].join('|');
  let f = frameCache.get(k); if (f) return f;
  if (frameCache.size > 900) frameCache.clear();
  f = frameCanvas(p, p.rear || p.jump != null ? 0 : (Math.floor(ph * N) % N) / N, TOD[E.tod]); frameCache.set(k, f); return f;
}
const basePose = v => ({ look: LK, gait: v.gait, coat: v.coat, rig: RD.rig, wpn: RD.wpn, hands: PS.hands, aim: PS.aim, handH: PS.handH, lean: PS.lean, rise: PS.rise });
/* a rig's wheels are drawn on their own, turned by the distance travelled */
const wheelCache = new Map();
function wheelCv(kind, R, step, T) { const key = [E.tod, kind, R, step].join('|'); let cv = wheelCache.get(key); if (cv) return cv; if (wheelCache.size > 400) wheelCache.clear();
  const g = wheelRows(R, step / 16 * TAU, kind), s = g.w, t = T.tint; cv = document.createElement('canvas'); cv.width = cv.height = s;
  const cx = cv.getContext('2d'), id = cx.createImageData(s, s), o = id.data;
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const ch = g[y][x]; if (ch === '.') continue; const i = (y * s + x) * 4;
    let c = RGB[ch].map((n, k) => n * t[k]); if (T.rim && ch === 'k' && y < s / 2) { const nx = g[y][x + T.rim.side]; if (nx === undefined || nx === '.') c = T.rim.c; }
    o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; }
  cx.putImageData(id, 0, 0); wheelCache.set(key, cv); return cv; }
function drawWheels(ctx, fx, fy, rig, dist) { for (const [cx, cy, R] of RIGDEF[rig].wheels) { const step = ((Math.floor(dist / R / TAU * 16) % 16) + 16) % 16;
  ctx.drawImage(wheelCv(rig, R, step, TOD[E.tod]), fx + cx - R - 2, fy + cy - R - 2); } }
/* the buggy's state on this frame: a bump now and then, the gun's aim, spin, recoil and flash, the core's pulse */
function rigPose(p) { if (!p.rig || p.rig === 'saddle') return p; const Q = GUNS[p.rig], gf = S.gfire && S.gfire.rig === p.rig ? S.gfire : null;
  p.bump = S.wait > 0 ? 0 : (Math.floor(S.x / 9) % 7 === 0 ? 1 : 0); p.pulse = Math.floor(S.clock * 7) % 3; const base = aimOn() && S.gmuzzle ? gunAim() : Q.aim; p.gaim = base; p.gspin = 0; p.grec = 0; p.gflash = false;
  if (gf) { const t = gf.t; p.gaim = Math.round((base + Q.sweep * Math.sin(t * 7)) / 3) * 3;
    for (let k = 0; k < gf.n; k++) { const d = t - k * Q.gap; if (d >= 0 && d < (p.rig === 'iron' ? 0.06 : 0.035)) p.gflash = true; if (p.rig === 'iron' && d >= 0 && d < 0.22) p.grec = d < 0.1 ? 2 : 1; }
    if (p.rig === 'buck' && t < (Q.n - 1) * Q.gap + 0.15) p.gspin = Math.floor(t * 28) % 3; }
  return p; }
const framesFor = v => { const G = GAITS[v.gait]; return Array.from({ length: G.N }, (_, i) => frameFor(basePose(v), i / G.N, G.N).cv); };

/* ---- moves: fire upward three times, and rear up on two legs; they run on the ride's own clock and combine ---- */
const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const FIRE = { rev: { shots: [0.28, 0.6, 0.92], kick: 18, end: 1.5 }, shot: { shots: [0.32, 0.82], kick: 30, end: 1.55 }, blast: { shots: [0.25, 0.41, 0.57, 0.73, 0.89], kick: 7, end: 1.4 },
  whip: { shots: [0.55, 1.25], kick: 0, end: 1.95 }, nade: { shots: [0.6, 1.45], kick: 0, end: 2.15 },
  lever: { shots: [0.3, 0.74, 1.18], kick: 22, end: 1.75 }, tesla: { shots: [0.26, 0.48, 0.7, 0.92], kick: 6, end: 1.4 }, blade: { shots: [0.5, 1.12], kick: 0, end: 1.75 } };
/* v22: how each swung weapon moves: wind-up angle, strike angle, follow-through, and how long before the strike the arm is fully up */
const SWK = { whip: [92, -6, -3, 0.09], nade: [104, 36, 4, 0.12], blade: [150, -36, -18, 0.12] };
/* the whip and the grenades are swung, not fired: the arm follows keyframes (wind up behind, snap or throw forward, follow through) */
function swingAt(wpn, t, from) {
  const W5 = FIRE[wpn], [up, out, after, lead] = SWK[wpn], k = [[0, from]];
  for (const ts of W5.shots) k.push([ts - 0.4, k[k.length - 1][1]], [ts - lead, up], [ts, out], [ts + 0.22, after]);
  k.push([W5.end - 0.3, after], [W5.end, from]);
  let aim = from; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [t0, a0] = k[i - 1], [t1, a1] = k[i]; aim = a0 + (a1 - a0) * ease((t - t0) / Math.max(0.001, t1 - t0)); break; } else aim = k[i][1];
  let empty = false; if (wpn === 'nade') for (const ts of W5.shots) if (t >= ts && t < ts + 0.3) empty = true;
  return { aim: Math.round(aim / 3) * 3, empty }; }
const REAR_END = 2.1, REAR_UP = 0.5, REAR_DOWN = 1.6, REAR_A = 0.58;
function actPose(p) {
  const f = S.fire, r = S.rear;
  const aimed = aimOn() ? armAim() : null;
  if (f) { const t = f.t, from = aimed !== null ? aimed : PS.hands === 'gun' ? PS.aim : -10, to = aimed !== null ? aimed : PS.hands === 'gun' ? PS.aim : 0, up = ease(t / (f.q ? 0.05 : 0.22)) * (1 - ease((t - (f.q ? f.end - 0.3 : 1.2)) / 0.3));   // v26.10: game mode's quick fire raises the arm at once
    const W5 = FIRE[f.wpn]; let kick = 0, flash = false; for (const ts of (f.shots || W5.shots)) if (t >= ts) { kick += W5.kick * Math.exp(-(t - ts) * 12); if (t - ts < 0.07) flash = true; }
    if (SWING[f.wpn]) { const sw = swingAt(f.wpn, t, from); p.hands = 'gun'; p.both = false; p.wpn = f.wpn; p.aim = sw.aim; p.empty = sw.empty; p.flash = false;
      if (PS.hands !== 'gun' && (t < 0.1 || t > W5.end - 0.08)) p.hands = PS.hands; }
    else { p.both = PS.hands === 'both'; p.hands = 'gun'; p.wpn = f.wpn; p.aim = Math.round((from + (to - from) * up + kick * up) / 3) * 3; p.shot = Math.round((from + (to - from) * up) / 3) * 3; p.flash = flash;
      if (up < 0.05 && PS.hands !== 'gun') { p.hands = PS.hands; p.both = false; } } }
  if (r) { const t = r.t, a = t < REAR_UP ? ease(t / REAR_UP) : t < REAR_DOWN ? 1 : 1 - ease((t - REAR_DOWN) / (REAR_END - REAR_DOWN - 0.15));
    const q = Math.round(a * REAR_A * 25) / 25; if (q > 0) p.rear = { a: q, paw: Math.round(((t * 2.6) % 1) * 6) / 6 }; }
  if (S.jump && !r) p.jump = Math.round(Math.min(1, S.jump.t / S.jump.T) * 10) / 10;   // v23: the jump's pose, in ten steps
  if (!f && aimed !== null && p.hands === 'gun') p.aim = aimed;   // pointing where you point
  return p;
}
function gaitSpeed() { const r = S.rear; if (!r) return 1; const t = r.t;
  return t < 0.25 ? 1 - ease(t / 0.25) : t < REAR_END - 0.15 ? 0 : ease((t - REAR_END + 0.15) / 0.5); }
function fire() { if (!S.fire) S.fire = { t: 0, n: 0, wpn: RD.wpn }; if (!S.playing) { S.playing = true; syncPlay(); } }
/* v23: jump. Horse or hero leaves the ground in an arc, legs tucked, keeps his pace, and lands in a puff of dust */
const JUMP = { horse: [0.82, 30], foot: [0.62, 22] };
const hoverLift = () => onBoard() ? 8 + Math.round(Math.sin(S.clock * 3.1) * 1.2) : 0;   // v24: the board floats a hand's width off the ground and bobs
const jumpLift = () => { const j = S.jump; if (!j) return 0; const u = Math.min(1, j.t / j.T); return Math.round(j.H * 4 * u * (1 - u)); };
function jump() { if (isRig() || B.mode === 'build' || S.rear || S.jump) return; const [T, H] = JUMP[onFoot() ? 'foot' : 'horse']; S.jump = { t: 0, T, H }; sfx('jump'); spawn(onFoot() ? 3 : 5, S.x + (onFoot() ? 26 : HO + 18)); if (!S.playing) { S.playing = true; syncPlay(); } }
function toggleBoard() { if (B.mode === 'build') return; setRide('mount', onBoard() ? 'foot' : 'board'); toast(onBoard() ? 'Hover board' : 'On foot'); }   // v24
function rearUp() { if (isRig() || onFoot() || S.jump) return; if (!S.rear) { S.rear = { t: 0, landed: false }; sfx('rear'); }   // v26.11: sound
  if (!S.playing) { S.playing = true; syncPlay(); } }


/* ---- the whip's lash and the grenades: live physics shared by Ride (world x) and the Builder (buffer x) ---- */
const LASH_N = 15, LASH_SEG = 2.3, SUB = 3;
const kitNew = () => ({ lash: null, pops: [], due: [], nades: [], booms: [], sparks: [], flash: 0, slashes: [], zaps: [] });
function lashStep(K, a, dt, ground) {
  if (!a) { K.lash = null; return; }
  let L = K.lash; const [ax, ay] = a;
  if (!L) { L = K.lash = { x: [], y: [], px: [], py: [], ax, ay }; for (let i = 0; i < LASH_N; i++) { L.x[i] = L.px[i] = ax - i * 0.4; L.y[i] = L.py[i] = Math.min(ground, ay + i * LASH_SEG); } }
  const h = dt / SUB, ox = L.ax, oy = L.ay, C = K.crack;
  if (C) {   // the throw: the lash unrolls along the strike line, a loop running out to the tip, then it flies free
    C.t += dt; const u = Math.min(1, C.t / CRACK_T), tot = LASH_SEG * (LASH_N - 1), l = tot * (0.15 + 0.85 * ease(u)), [dx, dy] = C.dir, nx = dy * C.side, ny = -dx * C.side;
    for (let i = 0; i < LASH_N; i++) { const s0 = i * LASH_SEG, q = s0 - l; let x, y;
      if (q <= 0) { x = ax + dx * s0; y = ay + dy * s0; } else { const back = Math.min(q, l), r = 2.5; x = ax + dx * (l - back) + nx * r * 2; y = ay + dy * (l - back) + ny * r * 2; if (q < 3) { const a = q / 3 * Math.PI; x = ax + dx * (l + Math.sin(a) * r) + nx * r * (1 - Math.cos(a)); y = ay + dy * (l + Math.sin(a) * r) + ny * r * (1 - Math.cos(a)); } }
      const sp = u >= 1 ? 90 : 0; L.px[i] = x - (dx * sp + C.run) * h; L.py[i] = y - dy * sp * h; L.x[i] = x; L.y[i] = Math.min(ground, y); }
    if (u >= 1) K.crack = null; L.ax = ax; L.ay = ay; return; }
  for (let s = 1; s <= SUB; s++) {
    L.x[0] = ox + (ax - ox) * s / SUB; L.y[0] = oy + (ay - oy) * s / SUB;
    for (let i = 1; i < LASH_N; i++) { const vx = (L.x[i] - L.px[i]) * 0.986, vy = (L.y[i] - L.py[i]) * 0.986; L.px[i] = L.x[i]; L.py[i] = L.y[i]; L.x[i] += vx; L.y[i] += vy + 420 * h * h; }
    for (let it = 0; it < 10; it++) {
      for (let i = 1; i < LASH_N; i++) { const dx = L.x[i] - L.x[i - 1], dy = L.y[i] - L.y[i - 1], d = Math.hypot(dx, dy) || 1e-6, e = (d - LASH_SEG) / d;
        if (i === 1) { L.x[i] -= dx * e; L.y[i] -= dy * e; } else { L.x[i - 1] += dx * e * 0.5; L.y[i - 1] += dy * e * 0.5; L.x[i] -= dx * e * 0.5; L.y[i] -= dy * e * 0.5; } }
      for (let i = 1; i < LASH_N; i++) if (L.y[i] > ground) { L.y[i] = ground; L.px[i] = L.x[i] - (L.x[i] - L.px[i]) * 0.6; } }
  }
  L.ax = ax; L.ay = ay; }
/* the crack: the arm has snapped forward; a wave runs down the lash, fastest at the tip, and the popper breaks the air a beat later */
const CRACK_T = 0.14;
function lashCrack(K, dir, run) { if (!K.lash) return; K.crack = { t: 0, dir, run, side: 1 }; K.due.push({ t: CRACK_T, crack: true }); }
function throwNade(K, at, dir, v, run) { if (!at) return; const [dx, dy] = dir; K.nades.push({ x: at[0], y: at[1], vx: dx * v + run, vy: dy * v - 30, t: 0, fuse: 1.05, spin: 0 }); }
/* v22: the arc saber's cut, a crescent of amber light left in the air; and the lightning rod's arc, a jagged bolt that forks and sparks where it lands */
function slashArc(K, tip, aimDeg, run) { if (!tip) return; const a0 = 100, a1 = SWK.blade[1], th = aimDeg * Math.PI / 180, cx = tip[0] - Math.cos(th) * 14, cy = tip[1] + Math.sin(th) * 14;
  K.slashes.push({ x: cx, y: cy, a0, a1, r: 16, age: 0, life: 0.28, vx: run || 0 });
  for (let k = 0; k < 8; k++) { const a = (a1 + rnd(0, 40)) * Math.PI / 180; K.sparks.push({ x: cx + Math.cos(a) * 16, y: cy - Math.sin(a) * 16, vx: Math.cos(a) * rnd(20, 60) + (run || 0), vy: -Math.sin(a) * rnd(20, 60) - 10, age: 0, life: rnd(0.15, 0.35), c: k % 3 ? RGB['_'] : RGB['|'] }); } }
function zapArc(K, at, dir, len, run, ground) { if (!at) return; let [dx, dy] = dir; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  if (dy > 0.01) len = Math.min(len, (ground - at[1]) / dy);
  const ex = at[0] + dx * len, ey = at[1] + dy * len, hit = ey >= ground - 1.5;
  K.zaps.push({ x: at[0], y: at[1], ex, ey, age: 0, life: 0.18, vx: run || 0, fork: Math.random() < 0.7 });
  for (let k = 0; k < (hit ? 10 : 6); k++) { const a = -Math.PI / 2 + rnd(-1.4, 1.4); K.sparks.push({ x: ex, y: Math.min(ey, ground), vx: Math.cos(a) * rnd(20, 70) + (run || 0) * 0.5, vy: Math.sin(a) * rnd(20, 70), age: 0, life: rnd(0.15, 0.4), c: k % 3 ? RGB['-'] : RGB['/'] }); }
  return hit ? ex : null; }
function kitStep(K, dt, anchor, ground, onBoom) {
  lashStep(K, anchor, dt, ground);
  for (const s of K.slashes) { s.age += dt; s.x += s.vx * dt; } K.slashes = K.slashes.filter(s => s.age < s.life);
  for (const z of K.zaps) { z.age += dt; z.x += z.vx * dt; z.ex += z.vx * dt; } K.zaps = K.zaps.filter(z => z.age < z.life);
  for (const d of K.due) { d.t -= dt; if (d.t <= 0 && d.crack && K.lash) { const L = K.lash, x = L.x[LASH_N - 1], y = L.y[LASH_N - 1]; K.pops.push({ x, y, age: 0 }); sfx('whip_crack');   // v26.11
      for (let k = 0; k < 6; k++) K.sparks.push({ x, y, vx: rnd(-50, 50), vy: rnd(-50, 30), age: 0, life: rnd(0.15, 0.3), c: k < 3 ? RGB.w : RGB.y }); } }
  K.due = K.due.filter(d => d.t > 0);
  for (const p of K.pops) p.age += dt; K.pops = K.pops.filter(p => p.age < 0.35);
  for (const n of K.nades) { n.t += dt; n.vy += 380 * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.spin += dt * 14;
    if (n.y > ground - 1 && n.shell) { n.y = ground - 1; n.t = n.fuse; }
    else if (n.y > ground - 1) { n.y = ground - 1; if (n.vy > 50) { n.vy *= -0.38; n.vx *= 0.6; } else { n.vy = 0; n.vx *= Math.pow(0.04, dt); } }
    if (Math.random() < dt * (n.shell ? 70 : 40)) K.sparks.push({ x: n.x - (n.shell ? n.vx * 0.01 : 0), y: n.y - (n.shell ? 0 : 2), vx: rnd(-20, 20), vy: rnd(-30, -5), age: 0, life: rnd(0.1, 0.25), c: Math.random() < 0.5 ? RGB.y : RGB.o });
    if (n.t >= n.fuse) { n.done = true; const e = { wx: n.x, y: ground + 1, p: 1, s: n.shell ? 12 : 15, age: 0, seed: Math.random() * 99, boom: true }; K.booms.push(e); K.flash = 0.3; sfx(n.shell ? 'boom_shell' : 'boom_nade', { x: n.x }); onBoom(e); } }   // v26.11: sound
  K.nades = K.nades.filter(n => !n.done);
  for (const e of K.booms) e.age += dt; K.booms = K.booms.filter(e => e.age < 2.6);
  for (const p of K.sparks) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; } K.sparks = K.sparks.filter(p => p.age < p.life);
  K.flash = Math.max(0, K.flash - dt * 1.6); }
function line1(x0, y0, x1, y1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let s = 0; s <= n; s++) bx.fillRect(Math.round(x0 + (x1 - x0) * s / n), Math.round(y0 + (y1 - y0) * s / n), 1, 1); }
function drawKit(K, cam) {
  for (const e of K.booms) drawBlast(e, cam);
  if (K.slashes.length || K.zaps.length) { const op = bx.globalCompositeOperation; bx.globalCompositeOperation = 'lighter';
    for (const s of K.slashes) { const u = s.age / s.life, n = 34; for (let i = 0; i <= n; i++) { const q = i / n, a = (s.a0 + (s.a1 - s.a0) * q) * Math.PI / 180, tail = 0.2 + 0.8 * q, f = (1 - u * u) * tail;
        if (f < 0.04) continue; for (let r = s.r - 3; r <= s.r + 1; r++) { const core = r >= s.r - 1 && r <= s.r; bx.globalAlpha = Math.min(1, f * (core ? 1 : 0.55)); bx.fillStyle = rgb(core ? RGB['|'] : RGB['_']); bx.fillRect(Math.round(s.x - cam + Math.cos(a) * r), Math.round(s.y - Math.sin(a) * r), 1, 1); } } }
    for (const z of K.zaps) { const f = 1 - z.age / z.life, path = (x0, y0, x1, y1, amp, steps) => { const pts = [[x0, y0]]; for (let i = 1; i < steps; i++) { const t = i / steps, nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1, o = rnd(-amp, amp); pts.push([x0 + (x1 - x0) * t + nx / nl * o, y0 + (y1 - y0) * t + ny / nl * o]); } pts.push([x1, y1]); return pts; };
      const main = path(z.x, z.y, z.ex, z.ey, 4, 8); const draw = (pts, col, a) => { bx.globalAlpha = a * f; bx.fillStyle = rgb(col); for (let i = 1; i < pts.length; i++) line1(pts[i - 1][0] - cam, pts[i - 1][1], pts[i][0] - cam, pts[i][1]); };
      draw(main.map(([x, y]) => [x, y + 1]), RGB['-'], 0.55); draw(main, RGB['/'], 1);
      if (z.fork) { const m = main[4], b = path(m[0], m[1], m[0] + (z.ex - z.x) * 0.3 + rnd(-8, 8), m[1] + (z.ey - z.y) * 0.3 + rnd(-10, 6), 3, 4); draw(b, RGB['-'], 0.9); }
      for (const [x, y, r, a] of [[z.x, z.y, 4, 0.5], [z.ex, z.ey, 5, 0.4]]) { bx.globalAlpha = a * f; bx.fillStyle = rgb(RGB['-']); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(x - cam - w), Math.round(y + dy), w * 2, 1); } } }
    bx.globalAlpha = 1; bx.globalCompositeOperation = op; }
  const L = K.lash;
  if (L) { const dk = rgb(tinted([58, 30, 22])), lt = rgb(tinted([116, 66, 40])), pop = rgb(tinted([232, 214, 170]));
    for (let i = 1; i < LASH_N; i++) { const x0 = L.x[i - 1] - cam, y0 = L.y[i - 1], x1 = L.x[i] - cam, y1 = L.y[i];
      if (i < 6) { bx.fillStyle = dk; line1(x0, y0 + 1, x1, y1 + 1); }
      bx.fillStyle = i === LASH_N - 1 ? pop : i % 3 ? lt : dk; line1(x0, y0, x1, y1); } }
  for (const p of K.pops) { const a = p.age, x = Math.round(p.x - cam), y = Math.round(p.y);
    if (a < 0.08) { bx.fillStyle = rgb(RGB.w); bx.fillRect(x - 1, y - 1, 3, 3); bx.fillStyle = rgb(RGB.y); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 2; k <= 4; k++) bx.fillRect(x + u * k, y + v * k, 1, 1);
      for (const [u, v] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) bx.fillRect(x + u * 2, y + v * 2, 1, 1); }
    const r = 2 + a * 26; bx.globalAlpha = Math.max(0, 0.7 * (1 - a / 0.35)); bx.fillStyle = rgb(RGB.c);
    for (let t = 0; t < 20; t++) { const th = t / 20 * TAU; bx.fillRect(Math.round(x + Math.cos(th) * r), Math.round(y + Math.sin(th) * r * 0.8), 1, 1); } bx.globalAlpha = 1; }
  for (const n of K.nades) { const x = Math.round(n.x - cam), y = Math.round(n.y), s = Math.floor(n.spin) % 4;
    if (n.shell) { bx.fillStyle = rgb(tinted(RGB['@'])); bx.fillRect(x - 1, y - 1, 3, 2); bx.fillStyle = rgb(tinted(RGB['$'])); bx.fillRect(x, y - 1, 2, 1); bx.fillStyle = rgb(RGB.o); bx.fillRect(x - 2, y, 1, 1); continue; }
    bx.fillStyle = rgb(tinted(RGB.g)); bx.fillRect(x - 1, y - 1, 3, 3); bx.fillStyle = rgb(tinted(RGB.h)); bx.fillRect(x - 1, y + 1, 3, 1); bx.fillRect(x + 1, y - 1, 1, 3); bx.fillStyle = rgb(tinted(RGB.u)); bx.fillRect(x - 1, y - 1, 1, 1);
    const fx = x + [0, 2, 0, -2][s], fy = y + [-2, 0, 2, 0][s]; bx.fillStyle = rgb(Math.floor(n.t * 20) % 2 ? RGB.w : RGB.y); bx.fillRect(fx, fy, 1, 1); }
  for (const p of K.sparks) { bx.globalAlpha = 1 - p.age / p.life; bx.fillStyle = rgb(p.c); bx.fillRect(Math.round(p.x - cam), Math.round(p.y), 1, 1); } bx.globalAlpha = 1;
  if (K.flash > 0) { bx.globalAlpha = Math.min(0.22, K.flash); bx.fillStyle = rgb(R.FIRE[10]); bx.fillRect(0, 0, W, H); bx.globalAlpha = 1; } }

/* ---- player ---- */
const screen = document.getElementById('screen'), sx = screen.getContext('2d');
const buf = document.createElement('canvas'); buf.width = W; buf.height = H; const bx = buf.getContext('2d');
sx.imageSmoothingEnabled = false; bx.imageSmoothingEnabled = false;
const S = { v: rideV(), t: 0, x: 0, ph: 0, prevPh: 0, playing: !matchMedia('(prefers-reduced-motion: reduce)').matches, speed: 2, close: false, parts: [], wait: 0, clock: 0, wxp: [], tw: [], flash: 0, bolt: 3, cam: 0, fire: null, rear: null, smoke: [], muzzle: null, glow: 0, bolts: [], shake: 0, gcol: null, kit: kitNew(), anchor: null };
const CAM_STATIC = 200;
function reset() { S.gfire = null; S.kit = kitNew(); S.anchor = null; S.bolts = []; S.fire = null; S.rear = null; S.jump = null; S.smoke = []; S.streaks = []; S.t = 0; S.ph = 0; S.prevPh = 0; S.parts = []; S.tw = []; S.wait = 0; S.x = S.v.cam === 'static' ? CAM_STATIC - CW - 6 : isRig() ? BOX : 0; }
function tile(cv, par, cam, y = 0) { const w = cv.width, off = -((Math.round(cam * par) % w) + w) % w; for (let x = off; x < W; x += w) bx.drawImage(cv, x, y); }
const rnd = (a, b) => a + Math.random() * (b - a);
const rgb = c => `rgb(${c.map(Math.round).join(',')})`;
const tinted = c => c.map((v, k) => v * TOD[E.tod].tint[k]);
function spawn(n, wx) { const Gr = PLACES[E.place].ground; for (let i = 0; i < n; i++) {
  S.parts.push({ x: wx + rnd(-2, 2), y: GROUND - 1, vx: rnd(-34, -6), vy: rnd(-26, -8), life: rnd(0.4, 0.9), age: 0, s: Math.random() < 0.3 ? 2 : 1, c: rgb(tinted(Gr[[8, 9, 10][(Math.random() * 3) | 0]])) }); } }
/* weather particles live in screen space and slide with the camera by their depth */
function seedWeather() { S.wxp = []; const n = { clear: 0, dust: 70, rain: 150, snow: 130 }[E.wx];
  for (let i = 0; i < n; i++) S.wxp.push({ x: rnd(0, W), y: rnd(0, H), d: rnd(0.5, 1.3), k: Math.random() }); }
function stepWeather(dt, dcam) {
  for (const p of S.wxp) {
    if (E.wx === 'rain') { p.x += (-60 * p.d) * dt - dcam * p.d; p.y += 300 * p.d * dt; }
    else if (E.wx === 'snow') { p.x += (-14 + Math.sin(S.clock * 1.3 + p.k * 9) * 10) * p.d * dt - dcam * p.d; p.y += 22 * p.d * dt; }
    else { p.x += -150 * p.d * dt - dcam * p.d; p.y += Math.sin(S.clock * 3 + p.k * 7) * 8 * dt; }
    if (p.y > H) { p.y -= H; p.x = rnd(0, W); } if (p.x < -4) p.x += W + 8; if (p.x > W + 4) p.x -= W + 8;
  }
  if (E.wx === 'dust' || (E.wx === 'clear' && E.place === 'desert')) { if (S.tw.length < (E.wx === 'dust' ? 3 : 1) && Math.random() < dt * 0.8) S.tw.push({ x: S.cam + W + 10, vy: 0, y: 0, a: 0 });
    for (const w of S.tw) { w.x -= 70 * dt; w.a += dt; w.vy += 260 * dt; w.y += w.vy * dt; if (w.y > 0) { w.y = 0; w.vy = -rnd(40, 90); } }
    S.tw = S.tw.filter(w => w.x > S.cam - 20); } else S.tw = [];
  if (E.wx === 'rain') { S.flash = Math.max(0, S.flash - dt); S.bolt -= dt; if (S.bolt < 0) { S.flash = 0.22; S.bolt = rnd(4, 9); } } else S.flash = 0;
}
function puff(w) { if (!S.muzzle) return; const run = gaitOf(S.v.gait).speed * gaitSpeed() * 0.5;
  if (w === 'blast') { const [dx, dy] = aimDir(S.muzzle, S.mdir || [0, -1], 1.22, 230, 0); S.bolts.push({ x: S.muzzle[0], y: S.muzzle[1], vx: dx * 380, vy: dy * 380, age: 0, life: 1.15, blast: true });
    for (let i = 0; i < 5; i++) S.smoke.push({ x: S.muzzle[0], y: S.muzzle[1], vx: rnd(-30, 30) - run, vy: rnd(-30, 10), age: 0, life: rnd(0.2, 0.4), s: 1, c: rgb(RGB.l) }); return; }
  if (w === 'tesla') { const hx = zapArc(S.kit, S.muzzle, S.mdir || [1, 0], rnd(95, 130), runVx(), GROUND + 2); if (hx !== null) spawn(4, hx); for (let i = 0; i < 3; i++) S.smoke.push({ x: S.muzzle[0], y: S.muzzle[1], vx: rnd(-20, 20) - run, vy: rnd(-24, 4), age: 0, life: rnd(0.2, 0.35), s: 1, c: rgb(RGB['-']) }); return; }
  const n = w === 'shot' ? 14 : w === 'lever' ? 8 : 6, sp = w === 'shot' ? 2.5 : 1;
  for (let i = 0; i < n; i++) S.smoke.push({ x: S.muzzle[0] + rnd(-sp, sp), y: S.muzzle[1] + rnd(-sp, sp), vx: rnd(-10, 10) * sp - run, vy: rnd(-22, -8) * (w === 'shot' ? 1.3 : 1), age: 0, life: rnd(0.6, 1.1) * (w === 'shot' ? 1.3 : 1), s: i < 2 * sp ? 2 : 1 });
  if (w === 'rev') { const [dx, dy] = aimDir(S.muzzle, S.mdir || [0, -1], 1.22, 420, 0); S.bolts.push({ x: S.muzzle[0], y: S.muzzle[1], vx: dx * 640, vy: dy * 640, age: 0, life: 0.75, bullet: true }); }
  if (w === 'lever') { const [dx, dy] = aimDir(S.muzzle, S.mdir || [0, -1], 1.22, 520, 0); S.bolts.push({ x: S.muzzle[0], y: S.muzzle[1], vx: dx * 860, vy: dy * 860, age: 0, life: 0.85, bullet: true }); }
  if (w === 'shot') for (let i = 0; i < 9; i++) { const [dx, dy] = aimDir(S.muzzle, S.mdir || [0, -1], 1.22, 520, 0), a = rnd(-0.2, 0.2), c = Math.cos(a), s2 = Math.sin(a), v = rnd(480, 560); S.bolts.push({ x: S.muzzle[0], y: S.muzzle[1], vx: (dx * c - dy * s2) * v, vy: (dx * s2 + dy * c) * v, age: 0, life: rnd(0.4, 0.52), pellet: true }); } }
const runVx = () => gaitOf(S.v.gait).speed * gaitSpeed() * (S.wait > 0 ? 0 : 1);
function swingRide(w) { const p = actPose(basePose(S.v)), th = (p.aim || 0) * Math.PI / 180, dir = [Math.cos(th), -Math.sin(th)];
  if (w === 'whip') lashCrack(S.kit, dir, runVx()); else if (w === 'blade') { slashArc(S.kit, S.muzzle, p.aim || 0, runVx()); S.glow = 0.08; S.gcol = RGB['_']; } else throwNade(S.kit, S.muzzle, aimOn() && S.muzzle ? aimVec(S.muzzle, -0.25) : [Math.cos(0.6), -Math.sin(0.6)], 200, runVx()); }
/* the buggy's gun: gatling tracers and spent brass, cannon shells that burst where they land, plasma bolts */
function gunShot(rig) { const m = S.gmuzzle, Q = GUNS[rig], run = runVx(), [dx, dy] = aimDir(m, S.gdir || [1, 0], rig === 'iron' ? 0.5 : 0.95, Q.spd, run); if (!m) return; sfx('rig_' + rig, { x: m[0] });   // v26.11: sound
  if (rig === 'buck') { S.bolts.push({ x: m[0], y: m[1], vx: dx * Q.spd + run, vy: dy * Q.spd + rnd(-10, 10), age: 0, life: 0.85, tracer: true });
    S.kit.sparks.push({ x: m[0] - dx * 10, y: m[1] - 3, vx: run * 0.85 - rnd(10, 30), vy: -rnd(30, 60), age: 0, life: 0.7, c: RGB[';'] });
    if (Math.random() < 0.6) S.smoke.push({ x: m[0], y: m[1], vx: rnd(-8, 8) + run * 0.8, vy: rnd(-16, -6), age: 0, life: rnd(0.2, 0.4), s: 1, c: rgb(tinted([214, 204, 190])) }); S.gglow = 0.05; S.gcolG = R.FIRE[9]; return; }
  if (rig === 'iron') { S.kit.nades.push({ x: m[0], y: m[1], vx: dx * Q.spd + run, vy: dy * Q.spd, t: 0, fuse: 9, spin: 0, shell: true });
    for (let i = 0; i < 12; i++) S.smoke.push({ x: m[0] + rnd(-2, 2), y: m[1] + rnd(-2, 2), vx: rnd(-16, 30) + run * 0.5, vy: rnd(-24, -4), age: 0, life: rnd(0.7, 1.3), s: i < 5 ? 2 : 1 });
    S.shake = Math.max(S.shake, 0.12); S.gglow = 0.16; S.gcolG = R.FIRE[10]; return; }
  S.bolts.push({ x: m[0], y: m[1], vx: dx * Q.spd + run, vy: dy * Q.spd, age: 0, life: 1.15, plasma: true });
  for (let i = 0; i < 4; i++) S.smoke.push({ x: m[0], y: m[1], vx: rnd(-20, 20) + run * 0.6, vy: rnd(-20, 8), age: 0, life: rnd(0.2, 0.4), s: 1, c: rgb(RGB['?']) }); S.gglow = 0.1; S.gcolG = RGB['!']; }
function gunFire() { if (!isRig() || B.mode === 'build') return; if (!S.gfire) S.gfire = { t: 0, n: 0, rig: RD.rig }; if (!S.playing) { S.playing = true; syncPlay(); } }
function camFor(x) { return S.v.cam === 'static' ? CAM_STATIC : Math.round(x) - (S.close ? 160 : 112); }
function step(dt) {
  if (S.hstop > 0) { S.hstop -= dt; return; }   // v26.8: hit-stop, the game holds still a few frames on a kill
  const v = S.v, G = gaitOf(v.gait), T = G.stride / (G.duty * G.speed), cam0 = camFor(S.x);
  S.clock += dt;
  if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) reset(); }
  else {
    const k = gaitSpeed(); S.t += dt * k; S.x += G.speed * dt * k; S.prevPh = S.ph; S.ph = ((S.t / T) % 1 + 1) % 1;
    if (v.dust && k > 0.5) for (const [leg, off] of Object.entries(G.off)) { const q0 = (S.prevPh + off) % 1, q1 = (S.ph + off) % 1;
      if (q1 < q0) spawn(v.dust, S.x + HO + (leg[1] === 'F' ? 39 : 18) + G.stride / 2); }
    if (k > 0.5 && !isRig() && !onBoard() && !S.jump) { if (onFoot()) { for (const off of [0, 0.5]) if ((S.ph + off) % 1 < (S.prevPh + off) % 1) sfx('step'); }   // v26.11: hoofbeats and footsteps
      else for (const off of Object.values(G.off)) if ((S.ph + off) % 1 < (S.prevPh + off) % 1) sfx('hoof', { vol: S.rear ? 0 : 1 }); }
    if (v.trail && k > 0.5 && Math.random() < dt * 30) spawn(1, S.x + HO + 14);
    { const sp = G.speed * k; S.streaks = S.streaks || []; if (sp > 40 && S.tgt && Math.random() < dt * sp / 9) S.streaks.push({ x: S.tgt[0] - rnd(6, 26), y: S.tgt[1] + rnd(-16, 14), vx: sp * rnd(0.45, 0.65), len: Math.round(3 + sp / rnd(10, 16)), age: 0, life: rnd(0.3, 0.55) }); }   // v25: wind streaks peel off behind him at speed
    if (onBoard() && G.speed > 60 && Math.random() < dt * G.speed / 9) spawn(1, S.x + 13 - SG.px + HB.x + rnd(0, 8));   // v25: the thrusters kick up dust at a glide or a boost
    if (onBoard() && Math.random() < dt * (10 + G.speed * 0.12)) { const pod = HB.pods[Math.random() < 0.5 ? 0 : 1], lit = Math.random() < 0.5 ? 'K' : '0';   // v24: green sparks off the thrusters
      S.smoke.push({ x: S.x + 13 - SG.px + HB.x + pod[0] + rnd(-2, 2), y: GROUND + 2 - hoverLift(), vx: -rnd(10, 30) - G.speed * 0.15, vy: rnd(3, 12), age: 0, life: rnd(0.18, 0.4), s: 1, c: rgb(RGB[lit]) }); }
    if (onFoot() && G.puff && k > 0.5) for (const off of [0, 0.5]) { const q0 = (S.prevPh + off) % 1, q1 = (S.ph + off) % 1; if (q1 < q0) spawn(G.puff, S.x + 33); }   // a puff of dust at each footfall
    if (isRig() && v.gait !== 'walk' && k > 0.5) for (const [cx, , R] of RIGDEF[RD.rig].wheels) if (Math.random() < dt * (v.gait === 'gallop' ? 14 : 6)) spawn(1, S.x - BOX + cx - R * 0.3);
    if (isRig() && RD.rig === 'rocket' && Math.random() < dt * 26) { const ex = S.x - BOX - 3, ey = GROUND + 1 - FH + rnd(63, 69); S.smoke.push({ x: ex, y: ey, vx: -rnd(20, 50), vy: rnd(-12, -2), age: 0, life: rnd(0.3, 0.7), s: Math.random() < 0.3 ? 2 : 1, c: Math.random() < 0.25 ? rgb(RGB.o) : null }); }
    if (v.cam === 'static' && S.x - (isRig() ? BOX : 0) > CAM_STATIC + W + 4) S.wait = 1.2;
  }
  if (S.fire) { const f = S.fire, W5 = f.q ? f : FIRE[f.wpn]; f.t += dt; while (f.n < W5.shots.length && f.t >= W5.shots[f.n]) { f.n++; if (SWING[f.wpn]) { sfx(f.wpn === 'blade' ? 'saber' : f.wpn === 'nade' ? 'nade_throw' : 'whip_swing'); swingRide(f.wpn); continue; } sfx('shot_' + f.wpn); S.glow = f.wpn === 'shot' || f.wpn === 'lever' ? 0.14 : 0.09; S.gcol = f.wpn === 'blast' ? RGB.l : f.wpn === 'tesla' ? RGB['-'] : R.FIRE[9]; puff(f.wpn); if (f.wpn === 'shot') S.shake = 0.14;   /* v26.11: sfx per weapon */ if (f.wpn === 'lever') S.shake = Math.max(S.shake, 0.08); } if (f.t > W5.end) S.fire = null; }
  if (S.gfire) { const gf = S.gfire, Q = GUNS[gf.rig]; gf.t += dt; while (gf.n < Q.n && gf.t >= gf.n * Q.gap) { gf.n++; gunShot(gf.rig); } if (gf.t > (Q.n - 1) * Q.gap + 0.45 || gf.rig !== RD.rig) S.gfire = null; }
  S.gglow = Math.max(0, (S.gglow || 0) - dt);
  S.shake = Math.max(0, (S.shake || 0) - dt);
  kitStep(S.kit, dt, S.anchor, GROUND - 1, e => { S.shake = Math.max(S.shake, 0.22); spawn(12, e.wx); spawn(8, e.wx + 4); });
  stepBolts(dt);
  S.glow = Math.max(0, S.glow - dt);
  if (S.jump) { const j = S.jump; j.t += dt; if (j.t >= j.T || isRig()) { S.jump = null; if (!isRig()) { sfx('land');   // v26.11
 spawn(onFoot() ? 6 : 10, S.x + (onFoot() ? 26 : HO + 40)); spawn(onFoot() ? 3 : 6, S.x + (onFoot() ? 30 : HO + 18)); } } }
  if (S.rear) { const r = S.rear; r.t += dt; if (!r.landed && r.t > REAR_END - 0.35) { r.landed = true; sfx('land'); spawn(10, S.x + HO + 46); spawn(6, S.x + HO + 40); } if (r.t > REAR_END) S.rear = null; }
  if (S.streaks) { for (const p of S.streaks) { p.age += dt; p.x += p.vx * dt; } S.streaks = S.streaks.filter(p => p.age < p.life); }
  for (const p of S.smoke) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; }
  S.smoke = S.smoke.filter(p => p.age < p.life);
  for (const p of S.parts) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.vx *= 1 - dt * 1.5; }
  S.parts = S.parts.filter(p => p.age < p.life);
  S.cam = camFor(S.x); if (E.place === 'doom') stepDoom(dt, S.cam); const dc = S.cam - cam0; stepWeather(dt, dc > 50 || dc < -50 ? 0 : dc); stepDrones(dt); stepClankers(dt); stepLevel(dt); stepSlugs(dt); stepKyber(dt); AIM.idle += dt; if (AIM.idle >= 5 && !S.fire && !S.gfire) AIM.pt = null; AIM.kick = Math.max(0, AIM.kick - dt);
}
/* ---- Armageddon: saucers on his tail, blasts off the trail, fires, falling ash ---- */
const DOOM = { ex: [], next: 0.4 };
const saucerAt = i => [44 + i * 62 + Math.sin(S.clock * 0.5 + i * 2) * 16, 52 + i * 22 + Math.sin(S.clock * 1.7 + i) * 3];
function stepDoom(dt, cam) {
  DOOM.next -= dt;
  if (DOOM.next <= 0) { DOOM.next = rnd(0.45, 1.3);
    const d = Math.random(), y = HOR + 8 + d * (GROUND - 30 - HOR - 8), p = 0.7 + d * 0.22, sx0 = rnd(-10, W + 10), beam = Math.random() < 0.55 ? (Math.random() < 0.5 ? 0 : 1) : -1;
    DOOM.ex.push({ wx: sx0 + cam * p, y, p, s: 8 + d * 18, age: beam >= 0 ? -0.35 : 0, beam, seed: Math.random() * 99, boom: false }); }
  for (const e of DOOM.ex) { e.age += dt; if (!e.boom && e.age >= 0) { e.boom = true; sfx('doom_boom', { px: e.wx - cam * e.p, vol: e.s / 22 }); if (e.s > 18) S.shake = Math.max(S.shake || 0, 0.16); DOOM.flash = Math.max(DOOM.flash || 0, e.s / 160); } }
  DOOM.ex = DOOM.ex.filter(e => e.age < 2.6); DOOM.flash = Math.max(0, (DOOM.flash || 0) - dt * 0.8); }
function disc(cx, cy, r, colAt) { for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy))); for (let dx = -w; dx <= w; dx++) { const c = colAt(dx, dy); if (!c) continue; bx.fillStyle = c; bx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1); } } }
function drawBlast(e, cam) { const x = e.wx - cam * e.p, y = e.y, a = e.age, s = e.s, F = R.FIRE, ash = R.ASH;
  if (x < -40 || x > W + 40) return;
  if (a < 0) return;
  // smoke column rising from the strike
  for (let i = 0; i < 7; i++) { const u = Math.min(1, Math.max(0, (a - 0.15 - i * 0.05) / 2.2)); if (u <= 0) continue; const r = s * (0.25 + u * 0.55) * (1 - i * 0.06), cy = y - s * 0.4 - u * s * 2.6 - i * s * 0.25, cx = x + Math.sin(e.seed + i) * s * 0.3 + u * 6;
    bx.globalAlpha = 0.75 * (1 - u) ** 0.7; disc(cx, cy, r, (dx, dy) => rgb(tinted(ash[dx + dy > r * 0.3 ? 2 : dx + dy < -r * 0.5 ? 4 : 3]))); }
  bx.globalAlpha = 1;
  // fireball
  if (a < 0.8) { const g = Math.min(1, a / 0.22), r = s * (0.35 + 0.65 * g) * (a > 0.5 ? 1 - (a - 0.5) / 0.5 * 0.5 : 1), heat = Math.max(0, 1 - a / 0.8);
    disc(x, y - r * 0.55, r, (dx, dy) => { const q = Math.hypot(dx, dy) / r + (hash2(dx + 40, dy + 40, Math.floor(e.seed + a * 12)) - 0.5) * 0.35; if (q > 1) return null;
      const k = Math.floor(11.5 - (q * 5.5 + (1 - heat) * 4.5)); return rgb(F[Math.max(3, Math.min(11, k))]); });
    if (a > 0.04 && a < 0.4) { const rr = s * (0.6 + a * 3.2); bx.globalAlpha = 0.6 * (1 - a / 0.4); bx.fillStyle = rgb(F[9]); for (let t = 0; t < 48; t++) { const th = t / 48 * TAU; bx.fillRect(Math.round(x + Math.cos(th) * rr), Math.round(y - r * 0.3 + Math.sin(th) * rr * 0.45), 1, 1); } bx.globalAlpha = 1; } }
  if (a < 0.07) { bx.globalAlpha = 0.7; disc(x, y - s * 0.3, s * 0.5, () => rgb(F[10])); bx.globalAlpha = 1; }
  // debris thrown in arcs
  if (a < 1.4) for (let i = 0; i < 8; i++) { const th = 0.35 + (i / 7) * 2.4, v = s * (2.6 + (i % 3)), dx = Math.cos(th) * v * a, dy = -Math.sin(th) * v * a + 40 * a * a; if (dy > 6) continue;
    bx.fillStyle = rgb(i % 3 ? ash[1] : F[6]); bx.fillRect(Math.round(x + dx), Math.round(y - 2 + dy), s > 12 ? 2 : 1, s > 12 ? 2 : 1); }
  // a scorch mark left on the ground
  if (!e.air) { bx.globalAlpha = Math.min(0.8, a * 2); bx.fillStyle = rgb(ash[1]); bx.fillRect(Math.round(x - s * 0.9), Math.round(y), Math.round(s * 1.8), 1); } bx.globalAlpha = 1; }
function drawSaucer(i, T) { const [x, y] = saucerAt(i), blink = Math.floor(S.clock * 6 + i) % 3;
  bx.globalAlpha = 0.25; bx.fillStyle = rgb(RGB.l); for (let j = 1; j < 5; j++) bx.fillRect(Math.round(x - 6 + j), Math.round(y + 3 + j), 12 - j * 2, 1); bx.globalAlpha = 1;
  disc(x, y - 3, 6, (dx, dy) => dy > 0 ? null : rgb(dy < -3 && dx < 0 ? RGB.c : RGB.l));
  for (let dx = -14; dx <= 14; dx++) { const h = dx * dx > 121 ? 1 : 2; for (let dy = 0; dy < h + 1; dy++) { bx.fillStyle = rgb(dy === 0 ? R.STEEL[4] : dy === h ? R.STEEL[1] : R.STEEL[2]); bx.fillRect(Math.round(x + dx), Math.round(y - 1 + dy), 1, 1); } }
  for (let k = -12; k <= 12; k += 6) { bx.fillStyle = rgb(((k / 6 + 2 + blink) % 3) ? RGB.t : RGB.y); bx.fillRect(Math.round(x + k), Math.round(y), 1, 1); } }
function drawDoomBack(T, cam) {
  for (const e of DOOM.ex) if (e.boom || e.age > -0.35) drawBlast(e, cam);
  for (const e of DOOM.ex) if (e.beam >= 0 && e.age > -0.32 && e.age < 0.12) { const [sx0, sy0] = saucerAt(e.beam), tx = e.wx - cam * e.p, ty = e.y, n = Math.ceil(Math.hypot(tx - sx0, ty - sy0)), fl = Math.floor(S.clock * 30) % 2;
    for (let j = 0; j < n; j++) { const t = j / n, px = sx0 + (tx - sx0) * t, py = sy0 + 4 + (ty - sy0 - 4) * t; bx.fillStyle = rgb(RGB.l); bx.globalAlpha = 0.55; bx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); bx.globalAlpha = 1; bx.fillStyle = rgb(fl ? RGB.c : RGB.l); bx.fillRect(Math.round(px), Math.round(py), 1, 1); } }
  for (let i = 0; i < 2; i++) drawSaucer(i, T); }
function drawDoomFires(cam) { const F = R.FIRE;
  for (const [fx, s] of DOOM_FIRES) { const x0 = ((fx - cam) % PW + PW) % PW; if (x0 > W + 20 || x0 < -20) continue;
    for (let i = -s; i <= s; i++) { const u = Math.abs(i) / s, h = Math.round(s * 1.5 * (1 - u * u) * (0.65 + 0.35 * Math.sin(S.clock * 9 + i * 1.7 + fx) * Math.sin(S.clock * 5.3 + i * 0.6)));
      for (let j = 0; j < h; j++) { const v = j / Math.max(1, h); if (v > 0.8 && hash2(i, j, Math.floor(S.clock * 10)) < 0.5) continue; bx.fillStyle = rgb(F[v < 0.25 ? 10 : v < 0.55 ? 8 : v < 0.8 ? 6 : 4]); bx.fillRect(Math.round(x0 + i), GROUND - 1 - j, 1, 1); } }
    puffs(x0 - 2, GROUND - s * 1.6, 7, 0.4, 10, 40, rgb(tinted(R.ASH[2])), fx % 7 + 1); }
  const wx = ((905 - cam) % PW + PW) % PW; if (wx < W + 20) puffs(wx + 8, GROUND - 16, 6, 0.5, 14, 30, rgb(R.STEEL[3]), 4); }
function drawDoomAir() {
  for (let i = 0; i < 60; i++) { const sp = 6 + (i % 5) * 3, x = ((hash2(i, 1, 55) * W + S.clock * sp * 0.6 - (S.cam || 0) * 0.4) % W + W) % W, y = (hash2(i, 2, 55) * H + S.clock * sp) % H;
    bx.globalAlpha = 0.5 + (i % 3) * 0.15; bx.fillStyle = rgb(tinted(R.ASH[7 + (i % 3)])); bx.fillRect(Math.round(x), Math.round(y), i % 7 === 0 ? 2 : 1, 1); }
  for (let i = 0; i < 14; i++) { const x = ((hash2(i, 3, 57) * W - (S.cam || 0) * 0.9 + Math.sin(S.clock + i) * 8) % W + W) % W, y = H - ((hash2(i, 4, 57) * H + S.clock * (14 + i * 2)) % H);
    bx.globalAlpha = 0.8; bx.fillStyle = rgb(R.FIRE[Math.floor(S.clock * 8 + i) % 2 ? 8 : 6]); bx.fillRect(Math.round(x), Math.round(y), 1, 1); }
  bx.globalAlpha = 0.07; bx.fillStyle = 'rgb(120,30,20)'; bx.fillRect(0, 0, W, H);
  if (DOOM.flash > 0) { bx.globalAlpha = Math.min(0.25, DOOM.flash); bx.fillStyle = rgb(R.FIRE[9]); bx.fillRect(0, 0, W, H); }
  bx.globalAlpha = 1; }
/* ---- v20 Ruined town: smoke rolling off the wrecks, fires in the doorways, ash coming down, vultures over the church ---- */
function smokeBlob(cx, cy, r, lt, dk) { for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy))), cut = Math.round(w * 0.35 - dy * 0.25);
  if (w <= 0) continue; const y = Math.round(cy + dy), x0 = Math.round(cx - w), x1 = Math.round(cx + w), xm = Math.max(x0, Math.min(x1, Math.round(cx + cut)));
  bx.fillStyle = lt; bx.fillRect(x0, y, xm - x0, 1); bx.fillStyle = dk; bx.fillRect(xm, y, x1 - xm + 1, 1); } }
function drawRuinBack(T, cam) {
  const lt = rgb(tinted(R.CHAR[4])), mid = rgb(tinted(R.CHAR[3])), dk = rgb(tinted(R.CHAR[2]));
  for (const [wx, sc] of RUIN_SMOKE) { const x0 = ((wx - cam) % PW + PW) % PW; if (x0 > W + 80 && x0 < PW - 60) continue; const xs = x0 > W + 80 ? x0 - PW : x0;
    for (let i = 0; i < 9; i++) { const a = (S.clock * 0.07 + i / 9 + wx * 0.013) % 1, r = Math.round((5 + a * 18) * sc), y = GROUND - 70 * Math.min(1.2, sc) - a * 170, x = xs + a * a * 70 + Math.sin(a * 5 + i + wx) * 4;
      bx.globalAlpha = 0.62 * (1 - a) ** 0.6; smokeBlob(x, y, r, i % 2 ? lt : mid, dk); } }
  bx.globalAlpha = 1;
  if (!T.night && E.wx !== 'rain') { const L = lifeFor(E.tod), cx = ((900 - cam * 0.5) % 1200 + 1200) % 1200 - 300;   // vultures, circling low
    for (let i = 0; i < 4; i++) { const a = S.clock * 0.32 + i * 1.6, x = cx + Math.cos(a) * (26 + i * 7), y = 36 + i * 6 + Math.sin(a) * 8; bx.drawImage(L.bird[Math.sin(a * 2 + i) > 0.6 ? Math.floor(S.clock * 3 + i) % 3 : 1], Math.round(x), Math.round(y)); } } }
function drawRuinFires(cam) { const F = R.FIRE;
  for (const [fx, s, by = GROUND - 1] of RUIN_FIRES) { const x0 = ((fx - cam) % PW + PW) % PW; if (x0 > W + 20 && x0 < PW - 20) continue; const xs = x0 > W + 20 ? x0 - PW : x0;
    for (let i = -s; i <= s; i++) { const u = Math.abs(i) / s, h = Math.round(s * 1.6 * (1 - u * u) * (0.62 + 0.38 * Math.sin(S.clock * 9 + i * 1.7 + fx) * Math.sin(S.clock * 5.3 + i * 0.6)));
      for (let j = 0; j < h; j++) { const v = j / Math.max(1, h); if (v > 0.75 && hash2(i, j, Math.floor(S.clock * 10)) < 0.5) continue; bx.fillStyle = rgb(F[v < 0.25 ? 10 : v < 0.55 ? 8 : v < 0.8 ? 6 : 4]); bx.fillRect(Math.round(xs + i), by - j, 1, 1); } }
    puffs(xs - 2, by - s * 1.7, 8, 0.35, 16, 44, rgb(tinted(R.CHAR[2])), fx % 7 + 1);
    for (let k = 0; k < 3; k++) { const a = (S.clock * 0.6 + k / 3 + fx * 0.01) % 1; bx.globalAlpha = 1 - a; bx.fillStyle = rgb(F[a < 0.5 ? 9 : 7]); bx.fillRect(Math.round(xs + Math.sin(a * 9 + k) * 3 + a * 10), Math.round(by - s - a * 30), 1, 1); } bx.globalAlpha = 1; } }
function drawRuinAir(T) {
  for (let i = 0; i < 64; i++) { const sp = 4 + (i % 5) * 2, x = ((hash2(i, 1, 58) * W + S.clock * sp * 1.2 + Math.sin(S.clock * 0.8 + i) * 4 - (S.cam || 0) * (0.3 + (i % 3) * 0.2)) % W + W) % W, y = (hash2(i, 2, 58) * H + S.clock * sp) % H;
    bx.globalAlpha = 0.45 + (i % 3) * 0.15; bx.fillStyle = rgb(tinted(R.CINDER[8 + (i % 4)])); bx.fillRect(Math.round(x), Math.round(y), i % 9 === 0 ? 2 : 1, 1); }   // ash coming down
  for (let i = 0; i < 12; i++) { const x = ((hash2(i, 3, 59) * W - (S.cam || 0) * 0.9 + Math.sin(S.clock * 1.3 + i) * 10 + S.clock * 8) % W + W) % W, y = H - ((hash2(i, 4, 59) * H + S.clock * (10 + i * 2)) % H);
    bx.globalAlpha = 0.85; bx.fillStyle = rgb(R.FIRE[Math.floor(S.clock * 8 + i) % 2 ? 8 : 6]); bx.fillRect(Math.round(x), Math.round(y), 1, 1); }   // embers going up
  bx.globalAlpha = T.night ? 0.08 : 0.1; bx.fillStyle = T.night ? 'rgb(70,18,8)' : 'rgb(80,58,34)'; bx.fillRect(0, 0, W, H);
  bx.globalAlpha = T.night ? 0.16 : 0.12; bx.fillStyle = rgb(tinted(R.CHAR[3])); for (let y = GROUND - 26; y < GROUND + 6; y++) { if ((y + Math.floor(S.clock * 2)) % 3) continue; bx.fillRect(0, y, W, 1); }   // low smoke along the street
  bx.globalAlpha = 1; }
/* ---- v14: drones as scenery. They warp in or fly in, weave, dart, loop and loom, sweep searchlights, crackle and leave; they never shoot at him ---- */
const DR = { list: [], next: 0.5, fly: 0 };
const DLV = { off: 0, patrol: 2, swarm: 4, onslaught: 6 };
const droneLevel = () => E.drones === 'auto' ? (E.place === 'doom' ? 'swarm' : 'off') : E.drones;
const droneOn = () => false;   // his shots fly where he aims; drones are not targets yet
const droneCache = new Map();
function droneCv(kind, f, o, T, flash, flip) {
  const key = [E.tod, kind, f, o.mines === undefined ? 7 : o.mines, Math.round((o.cock || 0) * 4), (o.charge || 0) > 0.6 ? 1 : 0, flash ? 1 : 0, flip ? 1 : 0].join('|');
  let cv = droneCache.get(key); if (cv) return cv; if (droneCache.size > 600) droneCache.clear();
  const g = droneRows(kind, f, o), w = g.w, h = g.h, t = T.tint; cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), id = cx.createImageData(w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = g[y][x]; if (ch === '.') continue; const i = (y * w + x) * 4;
    let c = GLOWCH.includes(ch) ? RGB[ch] : RGB[ch].map((n, k) => n * t[k]);
    if (T.rim && ch === 'k' && y < h * 0.6) { const nx = g[y][x + T.rim.side]; if (nx === undefined || nx === '.') c = T.rim.c; }
    if (flash && ch !== 'k') c = c.map(n => n + (255 - n) * 0.7);
    const j = flip ? (y * w + (w - 1 - x)) * 4 : i; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; }
  cx.putImageData(id, 0, 0); droneCache.set(key, cv); return cv; }
const riderAt = () => S.tgt || [S.x + 26, GROUND + 1 - FH + 50];
const skyBand = () => S.close ? [94, 110] : [14, 84];   // where they hang, in buffer rows; the close view shows rows 90..198
/* a fresh place to hang: somewhere on screen */
function droneSlot(d) { const [y0, y1] = skyBand(), mom = d.k === 'mother', vw = S.close ? W / 2 : W, v0 = S.close ? (S.view ? S.view[0] : W / 4) : 0;
  d.sx = v0 + rnd(vw * 0.08, vw * 0.92); d.sy = mom ? y0 + rnd(0, 8) : rnd(y0, y1); d.re = d.k === 'skull' ? rnd(0.8, 1.7) : d.k === 'bomber' || mom ? rnd(4, 7) : rnd(2.2, 4); }
function spawnDrone(lv) {
  const hasM = DR.list.some(d => d.k === 'mother' && !d.out);
  let pool = lv === 'patrol' ? ['skull', 'bird', 'skull', 'scorp'] : ['skull', 'scorp', 'bomber', 'bird', 'skull', 'scorp', 'bird'];
  if (lv === 'onslaught' && !hasM) pool = pool.concat(['mother', 'mother', 'mother']);
  const k = pool[Math.floor(Math.random() * pool.length)], D = DRONES[k], cam = S.cam || 0, warp = Math.random() < 0.6, side = Math.random() < 0.7 ? 1 : -1;
  const d = { k, t: 0, ph: rnd(0, TAU), face: -1, vx: 0, vy: 0, warp: warp ? 0 : 1, out: 0, mines: 7, cock: 0, charge: 0, hist: [], ht: 0,
    scan: rnd(1.5, 4), sweep: 0, arc: rnd(0.6, 2.5), arcT: 0, loop: k === 'bird' ? rnd(1.5, 3.5) : 0, la: 0 };
  droneSlot(d); d.x = warp ? cam + d.sx : side > 0 ? cam + W + D.w : cam - D.w; d.y = warp ? d.sy : d.sy - 10;
  DR.list.push(d); }
/* every so often a V of three skulls tears across the sky */
function flyBy() { const cam = S.cam || 0, [y0] = skyBand(), y = y0 + rnd(0, 16), dir = Math.random() < 0.7 ? -1 : 1; sfx('drone_by');   // v26.11
  for (let i = 0; i < 3; i++) DR.list.push({ k: 'skull', by: true, t: 0, ph: rnd(0, TAU), face: dir < 0 ? -1 : 1, vx: dir * 190, vy: 0, warp: 1, out: 0, hist: [], ht: 0, scan: 99, sweep: 0, arc: 99, arcT: 0,
    x: (dir < 0 ? cam + W + 30 : cam - 30) - i * 22 * dir, y: y + (i ? 10 : 0), mines: 7, cock: 0, charge: 0 }); }
function stepDrones(dt) {
  const lv = B.mode === 'build' ? 'off' : droneLevel(), cam = S.cam || 0, run = runVx(), [fx, fy] = riderAt();
  const alive = DR.list.filter(d => !d.out && !d.by).length;
  DR.next -= dt; if (alive < DLV[lv] && DR.next <= 0) { spawnDrone(lv); DR.next = rnd(0.4, 1.3); }
  if (alive > DLV[lv]) { const d = DR.list.find(d => !d.out && !d.by); if (d) d.out = Math.random() < 0.5 ? 1 : 2; }   // 1: warp out, 2: fly off
  if (lv === 'off') DR.list.forEach(d => { if (d.by) d.gone = true; });
  if (DLV[lv] >= 4) { DR.fly -= dt; if (DR.fly <= 0) { flyBy(); DR.fly = rnd(7, 13); } } else DR.fly = rnd(2, 5);
  for (const d of DR.list) { const D = DRONES[d.k]; d.t += dt; d.x += run * dt;   // they keep pace with the ride
    d.ht -= dt; if (d.ht <= 0) { d.ht = 0.035; d.hist.unshift([d.x, d.y]); d.hist.length = Math.min(d.hist.length, 4); }
    if (d.by) { d.x += (d.vx - run) * dt; d.y += Math.sin(d.t * 5 + d.ph) * 10 * dt; if (d.x < cam - 80 || d.x > cam + W + 80) d.gone = true; continue; }
    if (d.out === 1) { d.warp = Math.max(0, Math.min(d.warp, 0.999) - dt / 0.4); if (d.warp <= 0) d.gone = true; continue; }
    if (d.warp < 1) d.warp = Math.min(1, d.warp + dt / 0.45);
    d.re -= dt; if (d.re <= 0) droneSlot(d);
    let tx = cam + d.sx, ty = d.sy, k = 2.6, dmp = 2.2;
    if (d.k === 'skull') { k = 7; dmp = 4.2; tx += Math.sin(d.t * 9 + d.ph) * 2; ty += Math.sin(d.t * 11 + d.ph) * 1.5; }   // snaps between spots, buzzing
    else if (d.k === 'scorp') { tx += Math.sin(d.t * 1.3 + d.ph) * 34; ty += Math.sin(d.t * 2.6 + d.ph) * 9; d.cock = 0.5 + 0.5 * Math.sin(d.t * 2.2 + d.ph); }   // slinks, tail swaying
    else if (d.k === 'bomber') { k = 1.1; dmp = 1.6; ty += Math.sin(d.t * 1.4 + d.ph) * 4; }   // heavy, bobbing
    else if (d.k === 'mother') { k = 0.7; dmp = 1.3; tx += Math.sin(d.t * 0.35 + d.ph) * 40; ty += Math.sin(d.t * 0.9) * 3; d.charge = 0.5 + 0.5 * Math.sin(d.t * 1.6); }   // looms, the gem breathing
    else if (d.k === 'bird') { d.loop -= dt; if (d.loop <= 0 && !d.la) { d.la = 0.001; d.lc = [d.x - cam, d.y + 20]; }
      if (d.la) { d.la += dt * 2.6; const a = -Math.PI / 2 + d.la * (d.face < 0 ? -1 : 1); tx = cam + d.lc[0] + Math.cos(a) * 26; ty = d.lc[1] + Math.sin(a) * 20; k = 14; dmp = 6;   // a full loop
        if (d.la > TAU) { d.la = 0; d.loop = rnd(3, 6); } }
      else { tx += Math.sin(d.t * 0.8 + d.ph) * 26; ty += Math.sin(d.t * 1.7 + d.ph) * 7; } }
    if (d.out === 2) { tx = cam + (d.x - cam > W / 2 ? W + 90 : -90); ty = skyBand()[0] - 60; k = 3; if (d.x < cam - 70 || d.x > cam + W + 70 || d.y < -40) d.gone = true; }
    // keep clear of him: anything near his column stays above his hat
    const clr = D.w * 0.5 + 34; if (S.close) { const off = tx - fx; if (Math.abs(off) < clr + 6) tx = fx + (off < 0 || (off === 0 && d.ph < 3) ? -1 : 1) * (clr + 6); }   // close up there's no sky above him: stay to his side
    else { const roof = fy - 48; if (Math.abs(tx - fx) < clr && ty + D.h - D.cy > roof) ty = roof - (D.h - D.cy); }
    d.vx += ((tx - d.x) * k - (d.vx - run) * dmp) * dt; d.vy += ((ty - d.y) * k - d.vy * dmp) * dt;
    d.x += (d.vx - run) * dt; d.y += d.vy * dt;
    if (d.k !== 'mother') { const rv = d.vx - run; d.face = rv < -6 ? -1 : rv > 6 ? 1 : d.face; }
    // searchlights from the skulls and the mothership; crackling arcs on everyone
    if (d.k === 'skull' || d.k === 'mother') { d.scan -= dt; if (d.scan <= 0 && !d.sweep && d.warp >= 1) { d.sweep = 0.001; d.s0 = rnd(20, 70) * (Math.random() < 0.5 ? 1 : -1); d.s1 = -d.s0 + rnd(-15, 15); }
      if (d.sweep) { d.sweep += dt / 2.4; if (d.sweep >= 1) { d.sweep = 0; d.scan = rnd(3, 7); } } }
    d.arc -= dt; if (d.arc <= 0) { d.arcT = 0.18; d.arc = rnd(1.2, 3.5); } d.arcT = Math.max(0, d.arcT - dt);
    if (d.warp >= 1 && Math.random() < dt * (d.k === 'mother' ? 10 : 4)) for (const [ex, ey] of D.eng) { const X = d.x + (d.face < 0 || d.k === 'mother' ? ex - D.cx : D.cx - ex), Y = d.y + ey - D.cy + 5;   // exhaust
      S.smoke.push({ x: X, y: Y, vx: rnd(-6, 6) - (d.vx - run) * 0.2, vy: rnd(4, 14), age: 0, life: rnd(0.4, 0.8), s: d.k === 'mother' ? 2 : 1 }); } }
  DR.list = DR.list.filter(d => !d.gone); }
/* drones are not targets, so his shots go where he points */
function aimDir(m, dir) { return dir; }
const DEYE = { skull: [12, 12, 0], scorp: [11, 18, 1], bomber: [20, 10, 0], bird: [11, 14, 1], mother: [33, 19, 0] };   // x, y, red?
const DBEACON = { skull: [[24, 0]], bomber: [[19, 0], [20, 0]], mother: [[20, 27], [46, 27], [33, 1]], scorp: [], bird: [] };
function drawDrones(cam, T) {
  const lit = T.night || E.place === 'doom' || E.place === 'ruins', GRN = [60, 240, 130], RED = [255, 70, 50];
  const dglow = (x, y, r, col, a) => { bx.globalAlpha = a; bx.fillStyle = rgb(col); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(x - w), Math.round(y + dy), w * 2, 1); } bx.globalAlpha = 1; };
  const order = DR.list.slice().sort((a, b) => (b.k === 'mother') - (a.k === 'mother'));
  const offX = (d, px) => { const D = DRONES[d.k]; return d.face < 0 || d.k === 'mother' ? px - D.cx : D.cx - px; };
  for (const d of order) { const D = DRONES[d.k], x = d.x - cam, alt = (GROUND - d.y) / GROUND;   // a shadow on the ground under each
    if (x < -D.w || x > W + D.w || d.warp < 0.3) continue; bx.globalAlpha = 0.25 * (1 - alt * 0.8); bx.fillStyle = 'rgb(20,10,10)'; const sw = Math.round(D.w * 0.35 * (1 - alt * 0.5)); bx.fillRect(Math.round(x - sw), GROUND, sw * 2, 1); bx.globalAlpha = 1; }
  const fx = riderAt()[0] - cam;
  for (const d of order) if (d.sweep) {   // searchlight cone to the ground, faded out before it reaches him
    const D = DRONES[d.k], [ex, ey] = DEYE[d.k], x0 = d.x - cam + offX(d, ex), y0 = d.y + ey - D.cy, u = 0.5 - 0.5 * Math.cos(d.sweep * Math.PI), gx = x0 + d.s0 + (d.s1 - d.s0) * u;
    const far = Math.min(1, Math.max(0, (Math.abs(gx - fx) - 26) / 18)), fade = Math.sin(d.sweep * Math.PI) * far; if (fade <= 0.02) continue;
    for (let y = Math.round(y0); y <= GROUND; y++) { const t = (y - y0) / (GROUND - y0), cx = x0 + (gx - x0) * t, w = 1 + t * 13;
      bx.globalAlpha = (lit ? 0.16 : 0.09) * fade; bx.fillStyle = rgb(d.k === 'mother' ? GRN : [180, 255, 200]); bx.fillRect(Math.round(cx - w), y, Math.round(w * 2), 1); }
    bx.globalAlpha = 1; dglow(gx, GROUND - 1, 10, GRN, (lit ? 0.22 : 0.12) * fade); dglow(gx, GROUND - 1, 4, [200, 255, 210], 0.3 * fade); }
  for (const d of order) { const D = DRONES[d.k], x = Math.round(d.x - cam), y = Math.round(d.y); if (x < -D.w - 40 || x > W + D.w + 40) continue;
    const f = d.k === 'bird' ? Math.floor(S.clock * (d.la ? 11 : 7) + d.ph) % 3 : Math.floor(S.clock * 14 + d.ph) % 3, flip = d.face > 0 && d.k !== 'mother';
    const cv = droneCv(d.k, f, { mines: d.mines, cock: d.cock, charge: d.charge }, T, false, flip), dx0 = flip ? x - (D.w - D.cx) : x - D.cx, dy0 = y - D.cy;
    // afterimages when they move fast
    const sp = Math.hypot(d.vx - runVx(), d.vy); if (sp > 70 && d.warp >= 1) d.hist.slice(1, 4).forEach(([hx, hy], i) => { bx.globalAlpha = 0.22 - i * 0.06; bx.drawImage(cv, Math.round(hx - cam) - (x - dx0), Math.round(hy) - (y - dy0)); });
    bx.globalAlpha = 1;
    // thruster plumes that flicker and stretch
    if (d.warp >= 1) for (const [ex, ey] of D.eng) { const px = x + offX(d, ex), py = y + ey - D.cy + 2, big = d.k === 'mother', L = Math.round((big ? 6 : 4) + Math.random() * (big ? 6 : 4) + Math.max(0, d.vy) * 0.03);
      dglow(px, py + 2, big ? 8 : 5, GRN, lit ? 0.22 : 0.12);
      for (let j = 0; j < L; j++) { const t = j / L, w = Math.max(0, Math.round((big ? 2 : 1) * (1 - t))); bx.globalAlpha = 1 - t * 0.6; bx.fillStyle = rgb(j < 2 ? RGB.c : t < 0.45 ? RGB['!'] : RGB['?']);
        bx.fillRect(px - w + (Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) : 0), py + 3 + j, w * 2 + 1, 1); } bx.globalAlpha = 1; }
    // the sprite, materialising row by row when it warps in or out
    if (d.warp >= 1) bx.drawImage(cv, dx0, dy0);
    else { const rh = Math.max(0, Math.round(D.h * d.warp)); if (rh > 0) bx.drawImage(cv, 0, 0, D.w, rh, dx0, dy0, D.w, rh);
      bx.globalAlpha = 0.9; bx.fillStyle = rgb(RGB.c); bx.fillRect(dx0 - 3, dy0 + rh, D.w + 6, 1); bx.fillStyle = rgb(RGB['!']); bx.fillRect(dx0 - 6, dy0 + rh - 1, D.w + 12, 1); bx.fillRect(dx0 - 6, dy0 + rh + 1, D.w + 12, 1);
      const r = Math.round(D.w * 0.6 * (1 - d.warp) + 4); bx.globalAlpha = 0.6 * (1 - d.warp); bx.fillStyle = rgb(RGB['?']);
      for (let i = 0; i < 28; i++) { const th = i / 28 * TAU; bx.fillRect(Math.round(x + Math.cos(th) * r), Math.round(y + Math.sin(th) * r * 0.55), 1, 1); }
      bx.globalAlpha = 1; dglow(x, y, Math.round(D.w * 0.4), GRN, 0.15 * (1 - d.warp)); continue; }
    // eyes that burn, beacons that blink
    const [ex, ey, red] = DEYE[d.k], pulse = 0.5 + 0.5 * Math.sin(S.clock * 6 + d.ph);
    dglow(x + offX(d, ex), y + ey - D.cy, d.k === 'mother' ? 9 + Math.round(d.charge * 5) : 5, red ? RED : GRN, (lit ? 0.22 : 0.13) + pulse * 0.08);
    DBEACON[d.k].forEach(([bx2, by], i) => { if ((Math.floor(S.clock * 3 + d.ph) + i) % 3) return; dglow(x + offX(d, bx2), y + by - D.cy, 4, RED, lit ? 0.35 : 0.2); });
    // electric arcs crackling over the hull
    if (d.arcT > 0) for (let n = 0; n < 2; n++) { let ax = x + rnd(-D.r, D.r), ay = y + rnd(-D.r * 0.6, D.r * 0.6); const bx2 = ax + rnd(-14, 14), by2 = ay + rnd(-10, 10);
      for (let i = 0; i < 7; i++) { const nx = ax + (bx2 - ax) / (7 - i) + rnd(-2, 2), ny = ay + (by2 - ay) / (7 - i) + rnd(-2, 2), m = Math.max(Math.abs(nx - ax), Math.abs(ny - ay)) || 1;
        for (let s = 0; s <= m; s++) { bx.fillStyle = rgb(i % 3 ? RGB['!'] : RGB.c); bx.fillRect(Math.round(ax + (nx - ax) * s / m), Math.round(ay + (ny - ay) * s / m), 1, 1); } ax = nx; ay = ny; }
      dglow(bx2, by2, 3, GRN, 0.3); } } }
/* ---- v14: aim anywhere. Point at the picture to aim (mouse, finger or arrow keys); click or tap fires there. The arm swings as far as it can, the shot goes exactly where you point ---- */
const AIM = { pt: null, idle: 99, over: false, kick: 0 };
function aimOn() { return !!AIM.pt && B.mode !== 'build' && (AIM.idle < 5 || !!S.fire || !!S.gfire); }
const aimWorld = () => [AIM.pt[0] + (S.cam || 0), AIM.pt[1]];
const fwdAng = (a, lo) => Math.max(lo, Math.min(90, a > 90 ? 180 - a : a < -90 ? -180 - a : a));   // v20.2: never behind him; a click behind fires forward at the same height
function aimVec(m, lift, lo = -60) { const [tx, ty] = aimWorld(); const a = fwdAng(Math.atan2(m[1] - ty, tx - m[0]) * 180 / Math.PI, lo) * Math.PI / 180; let vx = Math.cos(a), vy = -Math.sin(a);
  if (lift) { const a = Math.atan2(vy, vx) + lift * (vx >= 0 ? 1 : -1); return [Math.cos(a), Math.sin(a)]; } return [vx, vy]; }
const angTo = m => { const [tx, ty] = aimWorld(); return Math.atan2(m[1] - ty, tx - m[0]) * 180 / Math.PI; };
function armAim() { const m = S.muzzle || [S.x + 30, GROUND - 64]; const a = fwdAng(angTo(m), -60);   // straight down or down behind: as far as his arm goes
  return Math.round(a / 3) * 3; }
function gunAim() { const a = fwdAng(angTo(S.gmuzzle), -40); return Math.round(a / 3) * 3; }
function aimFromEvent(e) { const cv = $('screen'), r = cv.getBoundingClientRect(); if (!r.width) return; const v = S.view || [0, 0, 1];
  const px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H; AIM.pt = [v[0] + px / v[2], v[1] + py / v[2]]; AIM.idle = 0; }
function nudgeAim(dx, dy) { if (!AIM.pt) { const m = S.muzzle || [S.x + 30, GROUND - 64]; AIM.pt = [m[0] - (S.cam || 0) + 60, m[1] - 30]; }
  const v = S.view || [0, 0, 1]; AIM.pt = [Math.max(v[0] + 2, Math.min(v[0] + W / v[2] - 2, AIM.pt[0] + dx / v[2])), Math.max(v[1] + 2, Math.min(v[1] + H / v[2] - 2, AIM.pt[1] + dy / v[2]))]; AIM.idle = 0; AIM.over = true; }
{ const cv = document.getElementById('screen');
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !(aimOn() || e.buttons)) return; const keep = AIM.idle; aimFromEvent(e); AIM.idle = e.buttons ? 0 : keep; AIM.over = true; });   // v20.1: hovering no longer steers his shots; a click or the arrows do, for five seconds
  cv.addEventListener('pointerleave', () => { AIM.over = false; });
  cv.addEventListener('pointerdown', e => { if (B.mode === 'build') return; aimFromEvent(e); AIM.over = true; AIM.kick = 0.2; if (PLAY.on) { PLAY.mouse = true; playFire(); } else fire(); }); }   // v26.10: in game mode a held click keeps firing
/* the crosshair, drawn on top at screen resolution */
function drawAim(c) { if (!aimOn() || (!AIM.over && AIM.idle > 1.5)) return;
  const v = S.view || [0, 0, 1], x = Math.round((AIM.pt[0] - v[0]) * v[2]), y = Math.round((AIM.pt[1] - v[1]) * v[2]), r = 5 + Math.round(AIM.kick * 15), fade = AIM.over ? 1 : Math.max(0, 1 - (AIM.idle - 0.5));
  c.globalAlpha = 0.85 * fade;
  const px = (X, Y, col) => { c.fillStyle = col; c.fillRect(X, Y, 1, 1); };
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = r - 2; i <= r + 2; i++) { const X = x + dx * i, Y = y + dy * i;
    px(X + (dy ? 1 : 0), Y + (dx ? 1 : 0), '#170c12'); px(X - (dy ? 1 : 0), Y - (dx ? 1 : 0), '#170c12'); px(X, Y, i === r + 2 ? '#f24856' : '#fce9b8'); }
  px(x, y, '#f24856'); px(x + 1, y, '#170c12'); px(x - 1, y, '#170c12'); px(x, y + 1, '#170c12'); px(x, y - 1, '#170c12'); c.globalAlpha = 1; }
/* ---- v15: clankers. Demon alien walkers along the far edge of the trail. He rides past; they turn to watch him, prowl, float and glower. Nobody shoots. ---- */
const CK = { list: [], next: null, cam: null };
const clankLevel = () => B.mode === 'build' ? 'off' : LV.on ? 'few' : E.clank === 'auto' ? (E.place === 'doom' ? 'pack' : 'few') : E.clank;
const CKGAP = { few: [260, 440], pack: [140, 240], horde: [84, 150] };
const CKMIX = { bog: ['wraith', 'golem', 'hound', 'stalker', 'reaper', 'brute'], doom: ['golem', 'brute', 'wraith', 'stalker', 'hound', 'reaper'], other: ['hound', 'reaper', 'stalker', 'wraith', 'brute', 'golem'] };
const clankCache = new Map();
function clankCv(kind, T, flip) {
  const key = [E.tod, E.place, kind, flip ? 1 : 0].join('|');
  let cv = clankCache.get(key); if (cv) return cv; if (clankCache.size > 120) clankCache.clear();
  const A = CLANKART[kind], w = A.w, h = A.h, t = T.tint; cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), id = cx.createImageData(w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = A.ix[y * w + x]; if (n < 0) continue;
    const fl = A.fl[n]; let c = fl === 'g' || fl === 'p' || fl === 'o' ? A.rgb[n] : A.rgb[n].map((v, k) => v * t[k]);
    if (T.rim && fl === 'k' && y < h * 0.7) { const xx = x + T.rim.side; if (xx < 0 || xx >= w || A.ix[y * w + xx] < 0) c = T.rim.c; }
    const j = flip ? (y * w + (w - 1 - x)) * 4 : (y * w + x) * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; }
  cx.putImageData(id, 0, 0); clankCache.set(key, cv); return cv; }
function spawnClank(x) {
  const mix = CKMIX[E.place] || CKMIX.other, prev = CK.list.length ? CK.list[CK.list.length - 1].k : '';
  let k = mix[Math.floor(Math.pow(Math.random(), 1.3) * mix.length)]; if (k === prev) k = mix[(mix.indexOf(k) + 1) % mix.length];
  const c = { k, x, lane: [0, 3, 6][Math.floor(Math.random() * 3)], t: Math.random() * 9, ph: Math.random() * TAU, face: Math.random() < 0.5 ? -1 : 1, vx: 0, walk: 0, rest: rnd(1, 4), hp: CKHP[k], cd: rnd(1.2, 3), hit: 0, kx: 0, anim: 'idle', at: 0, fi: 0, hurtA: 0, atk: 0, mv: 0 };   // v26.6: hit points and an attack clock
  CK.list.push(c); }
function stepClankers(dt) {
  const lv = clankLevel(), cam = S.cam || 0;
  if (lv === 'off') { CK.list.length = 0; CK.next = null; return; }
  const gap = CKGAP[lv] || CKGAP.few;
  const key = E.place + lv; if (CK.next === null || CK.cam === null || CK.key !== key || Math.abs(cam - CK.cam) > 50) { CK.list.length = 0; CK.next = cam + rnd(30, 90); CK.key = key; }   // a fresh stretch of trail
  CK.cam = cam;
  while (!LV.on && CK.next < cam + W + 80) { spawnClank(CK.next); CK.next += rnd(gap[0], gap[1]); }
  const rx = riderAt()[0];
  for (const c of CK.list) { c.t += dt;
    const near = Math.abs(rx - c.x); c.near = near < 70 ? 1 - near / 70 : 0;
    if (c.k === 'wraith') c.x += Math.sin(c.t * 0.5 + c.ph) * 4 * dt;
    const want = c.vx ? Math.sign(c.vx) : Math.sign(rx - c.x) || c.face;   // standing still, they turn to watch him go by
    if (want !== c.face) { c.turn = (c.turn || 0) + dt; if (c.turn > (c.vx ? 0 : 0.35)) { c.face = want; c.turn = 0; } } else c.turn = 0; }
  ckFight(dt);   // v26.6
  for (const c of CK.list) { if (c.dead) continue; const Q = CKATK[c.k], dx = rx - c.x, on = c.x > cam - 20 && c.x < cam + W + 20;   // v26.7: melee clankers prowl in on him; then the cycle and frame
    c.mv = !c.dying && !(c.tel > 0) && !(c.atk > 0) && !(c.hurtA > 0) && S.wait <= 0 && on && Q && Q.m && Math.abs(dx) > Q.reach * 0.8 && Math.abs(dx) < 150 ? 1 : 0;
    if (c.mv) c.x += Math.sign(dx) * PUP[c.k].speed * dt;
    ckAnim(c, dt); if (c.dying && !c.dead && c.at >= pupFrames(c.k, 'melt').dur) dieBoom(c); }   // v26.8: a meltdown blows when his overload cycle ends
  stepDie(dt);
  CK.list = CK.list.filter(c => !c.dead && c.x > cam - 90 && c.x < cam + W + 400); }
function clankFrame(c) { return Math.floor(c.t * (c.k === 'golem' ? 0.9 : 1.3) + c.ph) % 2; }   // slow breath: the chest lifts a pixel
/* ---- v26.7: clanker puppets, Feral style (Art's pick). Each clanker's own pixel art is cut into parts (torso, head, arms, legs, cape, tail, chain)
   that turn, squash and shift about pivots; children ride their parents (the head on the torso, the jaw on the head, the chain links on each other).
   A frame is built by looking up the nearest art pixel for every screen pixel (no smoothing, no new colours); edges a moving part opens get the outline back.
   Cycles: idle, walk, attack (wind-up, a strike with a smear, follow-through), hit (squash and knock-back) and death (rears, collapses, then the scrap burst) ---- */
const PUP = {
  hound: { body: 'quad', order: ['legHF', 'legFF', 'tail', 'torso', 'head', 'jaw', 'legHN', 'legFN'], parent: { head: 'torso', jaw: 'head', tail: 'torso' },
    seeds: { torso: [[24, 16], [34, 18], [30, 22], [18, 20], [40, 16], [36, 8], [30, 9], [42, 12]], head: [[56, 14], [59, 19], [49, 5], [62, 18], [52, 10]], jaw: [[57, 25], [60, 26], [55, 24]], tail: [[8, 5], [4, 12], [6, 18], [14, 2], [10, 15]],
      legHF: [[5, 37], [6, 31], [3, 34]], legHN: [[24, 36], [19, 31], [21, 33]], legFF: [[38, 37], [35, 31], [36, 34]], legFN: [[55, 37], [50, 31], [52, 34]] },
    piv: { torso: [32, 28], head: [46, 17], jaw: [52, 21], tail: [16, 19], legHF: [8, 26], legHN: [20, 25], legFF: [32, 27], legFN: [45, 27] },
    pairs: [['legHF', 0], ['legFN', 0], ['legHN', 0.5], ['legFF', 0.5]], speed: 30 },
  stalker: { body: 'biped', order: ['legB', 'armB', 'torso', 'head', 'legF', 'armF'], parent: { head: 'torso', armB: 'torso', armF: 'torso' }, weapon: 'armF',
    seeds: { torso: [[20, 15], [30, 20], [25, 30], [15, 25], [35, 12], [28, 34]], head: [[50, 15], [46, 6], [38, 3], [50, 24], [54, 22]], armB: [[5, 30], [3, 40], [8, 25], [2, 44]], armF: [[48, 35], [54, 42], [44, 31], [56, 46]],
      legB: [[8, 50], [12, 45], [16, 41], [3, 53]], legF: [[42, 50], [38, 44], [48, 52]] },
    piv: { torso: [27, 40], head: [42, 12], armB: [10, 22], armF: [40, 30], legB: [18, 38], legF: [36, 38] }, speed: 24 },
  reaper: { body: 'biped', order: ['legB', 'cape', 'torso', 'legF', 'head', 'armF'], parent: { head: 'torso', cape: 'torso', armF: 'torso' }, weapon: 'armF', ranged: 1,
    seeds: { torso: [[25, 30], [20, 40], [28, 38], [22, 22], [30, 45]], head: [[38, 12], [30, 6], [45, 10], [42, 15], [33, 1], [46, 2]], cape: [[5, 45], [10, 40], [3, 48], [14, 33], [8, 53]], armF: [[42, 38], [44, 44], [38, 33], [46, 42]],
      legB: [[16, 58], [14, 52], [18, 61]], legF: [[38, 57], [36, 52], [40, 60]] },
    piv: { torso: [26, 50], head: [34, 18], cape: [18, 28], armF: [36, 30], legB: [18, 50], legF: [34, 50] }, speed: 16 },
  golem: { body: 'biped', heavy: 1, order: ['legB', 'armB', 'torso', 'head', 'legF', 'armF'], parent: { head: 'torso', armB: 'torso', armF: 'torso' }, weapon: 'armF', ranged: 1,
    seeds: { torso: [[30, 25], [25, 15], [35, 35], [30, 45], [20, 10]], head: [[48, 17], [55, 12], [64, 6], [50, 20], [66, 3]], armB: [[8, 35], [10, 45], [5, 28], [8, 40]], armF: [[58, 40], [55, 32], [60, 47]],
      legB: [[20, 57], [18, 52], [16, 60]], legF: [[48, 56], [42, 53], [50, 59]] },
    piv: { torso: [32, 50], head: [44, 15], armB: [14, 24], armF: [50, 30], legB: [20, 49], legF: [44, 50] }, speed: 12 },
  brute: { body: 'biped', heavy: 1, order: ['legB', 'legF', 'torso', 'head', 'armF', 'armB'], parent: { head: 'torso', armB: 'torso', armF: 'torso' }, weapon: 'armB',
    seeds: { torso: [[30, 20], [25, 30], [30, 40], [22, 15], [36, 32]], head: [[40, 6], [50, 8], [35, 4], [45, 12]], armB: [[8, 40], [6, 50], [12, 30], [5, 25], [3, 53]], armF: [[52, 38], [56, 44], [48, 30], [58, 46]],
      legB: [[20, 58], [22, 52], [18, 62]], legF: [[48, 58], [44, 52], [50, 61]] },
    piv: { torso: [32, 48], head: [36, 12], armB: [16, 22], armF: [44, 28], legB: [24, 47], legF: [40, 48] }, speed: 18 },
  wraith: { body: 'float', order: ['chain2', 'chain1', 'armB', 'torso', 'head', 'armF'], parent: { head: 'torso', armB: 'torso', armF: 'torso', chain1: 'torso', chain2: 'chain1' }, weapon: 'armF',
    seeds: { torso: [[16, 30], [20, 35], [12, 40], [22, 25], [16, 46]], head: [[18, 12], [8, 8], [30, 8], [18, 18], [12, 2], [26, 2]], armB: [[3, 30], [6, 38], [2, 26]], armF: [[28, 40], [27, 36], [29, 42]],
      chain1: [[19, 51], [18, 49], [20, 52]], chain2: [[21, 56], [19, 58], [21, 55]] },
    piv: { torso: [18, 47], head: [18, 22], armB: [10, 24], armF: [26, 36], chain1: [19, 48], chain2: [20, 54] }, speed: 10 } };
const PPAD = 18;
function pupParts(kind) { const R = PUP[kind]; if (R.lab) return R; const A = CLANKART[kind], w = A.w, h = A.h, names = Object.keys(R.seeds), lab = new Int8Array(w * h).fill(-1), q = [];
  names.forEach((n, i) => R.seeds[n].forEach(([x, y]) => { const j = y * w + x; if (A.ix[j] >= 0 && lab[j] < 0) { lab[j] = i; q.push(j); } }));
  for (let qi = 0; qi < q.length; qi++) { const j = q[qi], x = j % w, y = (j / w) | 0;   // every seed grows at once, so each pixel joins the part it is closest to inside the art
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const k = yy * w + xx; if (A.ix[k] >= 0 && lab[k] < 0) { lab[k] = lab[j]; q.push(k); } } }
  for (let j = 0; j < lab.length; j++) if (A.ix[j] >= 0 && lab[j] < 0) lab[j] = 0;   // stray islands ride with the torso
  const cnt = {}; for (let j = 0; j < A.ix.length; j++) { const n = A.ix[j]; if (n > 0 && A.fl[n] === '-' && A.rgb[n][0] * 0.3 + A.rgb[n][1] * 0.59 + A.rgb[n][2] * 0.11 > 95) cnt[n] = (cnt[n] || 0) + 1; }   // the smear takes the body's commonest light tone
  R.len = {}; R.reach = {}; for (let j = 0; j < lab.length; j++) if (lab[j] >= 0) { const n = names[lab[j]], y = (j / w) | 0; R.len[n] = Math.max(R.len[n] || 1, y - R.piv[n][1]); R.reach[n] = Math.max(R.reach[n] || 1, Math.hypot(j % w - R.piv[n][0], y - R.piv[n][1])); }
  R.names = names; R.lab = lab; R.smear = +(Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || 1); return R; }
/* each part's final turn and shift: a child is carried by its parent's motion at its own pivot, and adds its own turn on top */
function pupEff(R, pose) { const E = {}, get = n => { if (E[n]) return E[n]; const t = pose[n] || {}, p = R.parent && R.parent[n]; let a = t.a || 0, dx = t.dx || 0, dy = t.dy || 0;
    if (p && R.piv[p]) { const q = get(p), [qx, qy] = R.piv[p], [px, py] = R.piv[n], ar = q.a * Math.PI / 180, c = Math.cos(ar), s = Math.sin(ar), ux = (px - qx) * q.sx, uy = (py - qy) * q.sy;
      dx += qx + c * ux - s * uy + q.dx - px; dy += qy + s * ux + c * uy + q.dy - py; a += q.a; }
    return (E[n] = { a, sx: t.sx || 1, sy: t.sy || 1, dx, dy }); };
  for (const n of R.names) get(n);
  if (pose.all) { const g = pose.all, [cx, cy] = g.c, ar = g.a * Math.PI / 180, c = Math.cos(ar), s = Math.sin(ar);   // v26.8: the whole body turns as one (a clanker blown off his feet)
    for (const n of R.names) { const t = E[n], [px, py] = R.piv[n], qx = px + t.dx - cx, qy = py + t.dy - cy; t.dx = cx + c * qx - s * qy + (g.dx || 0) - px; t.dy = cy + s * qx + c * qy + (g.dy || 0) - py; t.a += g.a; } }
  return E; }
function pupPoint(kind, E, x, y) { const R = pupParts(kind), A = CLANKART[kind], n = R.names[R.lab[y * A.w + x]] || 'torso', t = E[n], [px, py] = R.piv[n], ar = t.a * Math.PI / 180, c = Math.cos(ar), s = Math.sin(ar), ux = (x - px) * t.sx, uy = (y - py) * t.sy;
  return [Math.round(px + c * ux - s * uy + t.dx) + PPAD, Math.round(py + s * ux + c * uy + t.dy) + PPAD]; }
/* one posed frame as palette indices, PPAD of room on every side; pose.smear = [{ part, from, n }] leaves streaks behind a fast part */
function pupPose(kind, pose) { const R = pupParts(kind), A = CLANKART[kind], w = A.w, h = A.h, P = PPAD, W2 = w + P * 2, H2 = h + P * 2, out = new Int16Array(W2 * H2).fill(-1), E = pupEff(R, pose);
  const put = (name, t, col, rmin) => { const pi = R.names.indexOf(name); if (pi < 0) return; const [px, py] = R.piv[name], a = t.a * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = Math.round(t.dx), dy = Math.round(t.dy);
    for (let Y = 0; Y < H2; Y++) for (let X = 0; X < W2; X++) { const ux = X - P - px - dx, uy = Y - P - py - dy, x = Math.round((c * ux + s * uy) / t.sx + px), y = Math.round((-s * ux + c * uy) / t.sy + py);
      if (x < 0 || y < 0 || x >= w || y >= h) continue; const j = y * w + x; if (R.lab[j] !== pi) continue; if (rmin && Math.hypot(x - px, y - py) < rmin) continue; const o = Y * W2 + X; if (col !== undefined) { if (out[o] < 0) out[o] = col; } else out[o] = A.ix[j]; } };
  for (const sm of pose.smear || []) { const from = pupEff(R, { ...pose, [sm.part]: sm.from }), to = E[sm.part], fr = from[sm.part];
    for (let k = 1; k <= sm.n; k++) { const f = k / (sm.n + 1), mix = {}; for (const q of ['a', 'sx', 'sy', 'dx', 'dy']) mix[q] = fr[q] + (to[q] - fr[q]) * f; put(sm.part, mix, R.smear, R.reach[sm.part] * 0.55); } }
  for (const name of R.order) if (!pose.only || name === pose.only) put(name, E[name]);   // v26.8: pose.only draws one part alone (a piece that came off)
  for (let Y = 0; Y < H2; Y++) for (let X = 0; X < W2; X++) { const o = Y * W2 + X; if (out[o] >= 0) continue;   // close the edges a moving part opened
    for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = X + ex, yy = Y + ey; if (xx < 0 || yy < 0 || xx >= W2 || yy >= H2) continue; const n = out[yy * W2 + xx]; if (n > 0 && A.fl[n] !== 'g' && A.fl[n] !== 'p' && A.fl[n] !== 'o') { out[o] = 0; break; } } }
  const C = CLANKS[kind]; return { ix: out, w: W2, h: H2, eyes: C.eyes.map(([x, y, tone]) => [...pupPoint(kind, E, x, y), tone]), core: [...pupPoint(kind, E, C.core[0], C.core[1]), C.core[2]] }; }
/* the Feral cycles. Angles in degrees, clockwise on screen; a leg or arm hanging down swings forward with a negative angle */
let PUPWALK = 'stomp';   // v26.9.1: Art's pick from walk-3-styles: stomp (4 frames, slow and heavy, whole-pixel shifts, no turning, the body thuds on each step). creep, march, lurch and turn are kept as alternates
function pupTimeline(kind, anim) { const R = pupParts(kind), B = R.body, hv = R.heavy ? 1 : 0, F = [], W8 = R.weapon, hold = (p, n) => { for (let i = 0; i < n; i++) F.push(p); };
  const plant = (leg, a, lift, bob) => { const L = R.len[leg] || 10; return { a, sy: (1 - lift) * (L + bob) / L, dy: -bob }; };
  const legAng = (u, sw) => u < 0.5 ? -sw + 2 * sw * (u / 0.5) : sw - 2 * sw * ((u - 0.5) / 0.5), legLift = (u, l) => u >= 0.5 ? l * Math.sin(Math.PI * (u - 0.5) / 0.5) : 0;
  let fps = 12, strike = -1;
  /* v26.9.1: a heavy, grounded walk. A planted foot stays put (the leg stretches by 1/cos of its angle, so it neither sinks nor lifts as it sweeps back); feet spend most of the cycle on the ground; the hound steps in walk order (left hind, left fore, right hind, right fore); bipeds swing the opposite arm; the body dips and squashes a little on each plant */
  const duty = (u, d, sw) => u < d ? -sw + 2 * sw * (u / d) : sw - 2 * sw * ((u - d) / (1 - d)), dlift = (u, d, l) => u < d ? 0 : l * Math.sin(Math.PI * (u - d) / (1 - d));
  const step = (leg, a, lift, bob) => { const L = R.len[leg] || 10; return { a, sy: (1 - lift) * (L + bob) / (L * Math.cos(a * Math.PI / 180)) }; };
  /* v26.9.1: walk styles that move parts whole, without turning them, so the pixels stay crisp. PUPWALK picks one: stomp, march or lurch ('turn' is the leg-swing walk) */
  if (anim === 'walk' && PUPWALK === 'creep' && B !== 'float') anim = 'idle';   // v26.9.1: the creep is the idle breath; the ride slides them along
  if (anim === 'walk' && PUPWALK !== 'turn' && B !== 'float') { const st = PUPWALK, legs = B === 'quad' ? ['legHF', 'legFF', 'legHN', 'legFN'] : ['legB', 'legF'];
    const N = st === 'stomp' ? 4 : st === 'march' ? 6 : 8; fps = st === 'stomp' ? 5 : st === 'march' ? 9 : 7;
    const phase = B === 'quad' ? [0, 0.25, 0.5, 0.75] : [0, 0.5], up = st === 'stomp' ? (B === 'quad' ? 2 : 3) : st === 'march' ? (B === 'quad' ? 3 : 4) : 3, fw = st === 'march' ? 3 : 2;
    for (let i = 0; i < N; i++) { const f = i / N, p = {}; let air = 0;
      legs.forEach((leg, k) => { const u = (f + phase[k]) % 1, sw = B === 'quad' ? 0.25 : 0.5, lifted = u < sw, q = lifted ? Math.sin(Math.PI * u / sw) : 0;
        let dx = lifted ? Math.round(-fw + 2 * fw * (u / sw)) : Math.round(fw - 2 * fw * ((u - sw) / (1 - sw))), dy = -Math.round(up * q);
        if (st === 'lurch' && k === 0 && B !== 'quad') { dy = 0; dx = Math.round(-fw * 1.5 * Math.sin(Math.PI * u)); }   // the bad leg drags, never lifts
        if (lifted && q > 0.6) air++; p[leg] = { dx, dy }; });
      const bob = st === 'stomp' ? (air ? 1 : 0) : st === 'march' ? (air ? 2 : 0) : (i % 4 === 1 ? 2 : i % 4 === 2 ? 1 : 0), land = !air;
      p.torso = { dy: -bob, dx: st === 'lurch' ? Math.round(Math.sin(TAU * f)) : 0, sy: land && st !== 'lurch' ? 0.97 : 1, sx: land && st !== 'lurch' ? 1.02 : 1 };
      p.head = { dy: land ? 1 : 0 }; p.jaw = { a: i % 2 ? 4 : 0 }; p.tail = { dy: bob ? 0 : 1, dx: i % 2 ? 1 : 0 };
      const arm = Math.round((st === 'march' ? 2 : 1) * Math.sin(TAU * f)); p.armB = { dx: -arm, dy: Math.abs(arm) > 1 ? -1 : 0 }; p.armF = { dx: arm, dy: Math.abs(arm) > 1 ? -1 : 0 };
      p.cape = { dx: bob ? 0 : -1 }; F.push(p); } }
  else if (anim === 'walk') {
    if (B === 'quad') { const N = 8, sw = 14, d = 0.72, ph = { legHF: 0, legFF: 0.25, legHN: 0.5, legFN: 0.75 }; fps = 10;
      for (let i = 0; i < N; i++) { const f = i / N, bob = i % 2 ? 1 : 0, p = {};
        for (const leg in ph) { const u = (f + ph[leg]) % 1; p[leg] = step(leg, duty(u, d, sw), dlift(u, d, 0.16), bob); }
        F.push({ ...p, torso: { dy: -bob, sy: bob ? 1 : 0.97, sx: bob ? 1 : 1.02 }, head: { dy: bob ? 0 : 1, a: 3 * Math.sin(TAU * f * 2) }, jaw: { a: i % 4 ? 2 : 6 }, tail: { a: 8 * Math.sin(TAU * f - 1) } }); } }
    if (B === 'biped') { const N = 8, sw = hv ? 11 : 15, d = 0.62, amp = hv ? 2 : 1; fps = hv ? 8 : 10;
      for (let i = 0; i < N; i++) { const f = i / N, bob = Math.round(amp * (0.5 - 0.5 * Math.cos(4 * Math.PI * f))), uB = f, uF = (f + 0.5) % 1, plantF = bob === 0;
        const aB = duty(uB, d, sw), aF = duty(uF, d, sw);
        F.push({ legB: step('legB', aB, dlift(uB, d, 0.16), bob), legF: step('legF', aF, dlift(uF, d, 0.16), bob),
          torso: { dy: -bob, a: hv ? 3 : 4, sy: plantF ? 0.96 : 1, sx: plantF ? 1.03 : 1 },
          head: { dy: plantF ? 1 : 0, a: -(hv ? 2 : 3) + 2 * Math.sin(4 * Math.PI * (f - 1 / N)) },
          armB: { a: aF * (W8 === 'armB' ? 0.3 : 0.6) }, armF: { a: aB * (W8 === 'armF' && R.ranged ? 0.4 : 0.6) },
          cape: { a: 10 + 6 * Math.sin(4 * Math.PI * f - 1), sx: 1 + 0.04 * Math.sin(4 * Math.PI * f) } }); } }
    if (B === 'float') { const N = 8; fps = 9; for (let i = 0; i < N; i++) { const f = i / N; F.push({ torso: { dy: Math.round(3 * Math.sin(TAU * f)), a: 4 * Math.sin(TAU * f - 0.5) }, head: { a: 5 * Math.sin(TAU * f - 1.2) }, armB: { a: 8 + 14 * Math.sin(TAU * f - 1.4) }, armF: { a: -14 * Math.sin(TAU * f - 1.6) }, chain1: { a: 18 * Math.sin(TAU * f - 1.9) }, chain2: { a: 16 * Math.sin(TAU * f - 2.8) } }); } } }
  if (anim === 'idle') { const N = hv ? 8 : 6; fps = hv ? 7 : 9;
    for (let i = 0; i < N; i++) { const f = i / N, br = Math.sin(TAU * f) > 0 ? 1 : 0, p = {};
      if (B === 'float') { F.push({ torso: { dy: Math.round(2 * Math.sin(TAU * f)), a: 2 * Math.sin(TAU * f - 0.5) }, head: { a: 4 * Math.sin(TAU * f - 1) }, armB: { a: 6 + 8 * Math.sin(TAU * f - 1.2) }, armF: { a: -8 * Math.sin(TAU * f - 1.5) }, chain1: { a: 12 * Math.sin(TAU * f - 1.8) }, chain2: { a: 12 * Math.sin(TAU * f - 2.7) } }); continue; }
      p.torso = { dy: -br, dx: kind === 'brute' ? Math.round(Math.sin(TAU * f)) : 0, a: kind === 'brute' ? 2 * Math.sin(TAU * f) : 0, sy: kind === 'golem' ? 1 + 0.03 * Math.sin(TAU * f) : 1, sx: kind === 'golem' ? 1 - 0.02 * Math.sin(TAU * f) : 1 };
      p.head = { a: Math.round(4 * Math.sin(TAU * f + 1)) }; p.jaw = { a: i % 2 ? 12 : 2 }; p.tail = { a: 20 * Math.sin(TAU * f * 2) };
      p.armF = { a: kind === 'stalker' ? (i % 2 ? -8 : 0) : kind === 'golem' ? 4 * Math.sin(TAU * f) : -3 * Math.sin(TAU * f) }; p.armB = { a: kind === 'stalker' ? (i % 3 === 0 ? 8 : 0) : kind === 'brute' ? 4 * Math.sin(TAU * f) : 4 * Math.sin(TAU * f + 2) };
      p.cape = { a: 8 + 10 * Math.sin(TAU * f * 2), sx: 1 + 0.05 * Math.sin(TAU * f * 2 + 1) };
      if (B === 'biped') { p.legB = plant('legB', 0, 0, br); p.legF = plant('legF', 0, 0, br); }
      F.push(p); } }
  if (anim === 'attack') { fps = 12;
    if (B === 'quad') { const wind = { torso: { dx: -5, sy: 0.94 }, head: { dy: -3, a: -16 }, jaw: { a: -4 }, tail: { a: 28 }, legHF: { a: 18, sy: 0.88 }, legHN: { a: 18, sy: 0.88 }, legFF: { a: -8 }, legFN: { a: -8 } };
      const hit = { torso: { dx: 11, sx: 1.08 }, head: { dx: 6, dy: 3, a: 10 }, jaw: { a: 34 }, tail: { a: -16 }, legHF: { a: 24, dx: 4 }, legHN: { a: 24, dx: 4 }, legFF: { a: -34, dx: 11 }, legFN: { a: -34, dx: 11 } };
      hold(wind, 4); strike = F.length; F.push({ ...hit, smear: [{ part: 'head', from: { dx: -11, dy: -3, a: -16 }, n: 4 }] }); hold({ ...hit, jaw: { a: 0 } }, 2);
      hold({ torso: { dx: 7 }, head: { dx: 2, a: 4 }, tail: { a: -6 }, legFF: { a: -16, dx: 6 }, legFN: { a: -16, dx: 6 } }, 2); hold({ torso: { dx: 1 } }, 2); }
    else { const melee = !R.ranged && B !== 'float', up = W8 === 'armB' ? 165 : melee ? 130 : 35, down = W8 === 'armB' ? 300 : melee ? -75 : -95, other = W8 === 'armB' ? 'armF' : 'armB';
      const wind = { torso: { dx: -4, a: -9, sy: 0.95 }, head: { a: -12 }, [W8]: { a: up }, [other]: { a: -20 }, cape: { a: 30, sx: 1.1 }, legB: { a: 12 }, legF: { a: -10 }, chain1: { a: -20 }, chain2: { a: -16 } };
      const hit = { torso: { dx: 8, a: 11, sx: 1.06, sy: 0.97 }, head: { a: 8 }, [W8]: { a: down }, [other]: { a: 25 }, cape: { a: -6 }, legB: { a: 22 }, legF: { a: -26 }, chain1: { a: 24 }, chain2: { a: 20 } };
      hold(wind, hv ? 5 : 4); strike = F.length; F.push({ ...hit, smear: [{ part: W8, from: { a: up }, n: 3 }] }); hold({ ...hit, [W8]: { a: down + (W8 === 'armB' ? 15 : -12) } }, 2);
      hold({ torso: { dx: 4, a: 5 }, [W8]: { a: W8 === 'armB' ? 330 : down * 0.5 }, cape: { a: 6 }, legF: { a: -12 }, legB: { a: 10 }, chain1: { a: -10 }, chain2: { a: -14 } }, 2); hold({ torso: { dx: 1 }, chain2: { a: 6 } }, 2); } }
  if (anim === 'hit') { fps = 12;
    F.push({ torso: { dx: -5, a: -7, sx: 1.12, sy: 0.85 }, head: { a: -16 }, jaw: { a: 12 }, tail: { a: 20 }, armB: { a: 28 }, armF: { a: 28 }, cape: { a: 28 }, chain1: { a: 26 }, chain2: { a: 20 }, legFF: { a: 10 }, legFN: { a: 10 } });
    F.push({ torso: { dx: -3, a: -3, sy: 0.93 }, head: { a: -8 }, jaw: { a: 6 }, tail: { a: 10 }, armB: { a: 12 }, armF: { a: 14 }, cape: { a: 14 }, chain1: { a: 14 }, chain2: { a: 16 } });
    F.push({ torso: { dx: 1, a: 2 }, head: { a: 4 }, tail: { a: -6 }, armF: { a: -6 }, cape: { a: -4 }, chain1: { a: -8 }, chain2: { a: -10 } }); F.push({}); }
  if (anim === 'death') { fps = 9; const sp = B === 'float' ? 0 : 1, L = (leg, a, s) => (R.len[leg] ? { a, sy: s } : undefined);
    F.push({ torso: { dx: -5, a: -9, sx: 1.1, sy: 0.88 }, head: { a: -22 }, jaw: { a: 24 }, tail: { a: 26 }, armB: { a: 40 }, armF: { a: 36 }, cape: { a: 34 }, chain1: { a: 30 }, chain2: { a: 24 } });
    F.push({ torso: { dx: -3, dy: -2, a: -14 }, head: { a: -34 }, jaw: { a: 34 }, tail: { a: 34 }, armB: { a: 60 }, armF: { a: -70 }, cape: { a: 40, sx: 1.12 }, chain1: { a: -24 }, chain2: { a: -30 }, legFF: { a: -14 }, legFN: { a: -18 } });
    const fall = (k) => ({ torso: { dx: -1, dy: (B === 'float' ? 8 : 5) * k, a: 8 * k, sy: 1 - 0.1 * k }, head: { a: 26 * k }, jaw: { a: 30 }, tail: { a: -22 * k }, armB: { a: -30 * k }, armF: { a: 40 * k }, cape: { a: -10 * k },
      chain1: { a: 40 * k }, chain2: { a: 50 * k }, legB: L('legB', 34 * k * sp, 1 - 0.18 * k), legF: L('legF', -34 * k * sp, 1 - 0.18 * k), legHF: L('legHF', 40 * k, 1 - 0.2 * k), legHN: L('legHN', 34 * k, 1 - 0.2 * k), legFF: L('legFF', -36 * k, 1 - 0.2 * k), legFN: L('legFN', -40 * k, 1 - 0.2 * k) });
    F.push(fall(1)); F.push(fall(1.6)); F.push(fall(1.6)); }
  if (anim === 'melt') { fps = 14; const n = 10, out = {};   // v26.8: overload. He shakes, swells and his seams split before he goes up
    for (const nm of R.names) { if (nm === 'torso') continue; const [px, py] = R.piv[nm], [tx, ty] = R.piv.torso, d = Math.hypot(px - tx, py - ty + 12) || 1; out[nm] = [(px - tx) / d, (py - ty + 12) / d]; }
    for (let i = 0; i < n; i++) { const f = i / (n - 1), j = (q) => ((i * 7 + q * 3) % 5) - 2, p = { torso: { dx: j(1) * (0.4 + f), dy: -Math.round(3 * f), sx: 1 + 0.16 * f, sy: 1 + 0.12 * f } };
      for (const nm in out) p[nm] = { dx: out[nm][0] * 5 * f * f + j(nm.length) * 0.6, dy: out[nm][1] * 5 * f * f, a: j(nm.length + 2) * 6 * f };
      F.push(p); } }
  F.fps = fps; F.strike = strike; return F; }
const PUPANIMS = ['idle', 'walk', 'attack', 'hit', 'death'];
const PUPF = {};   // per kind and cycle: the posed frames, built once
function pupFrames(kind, anim) { const k = kind + '|' + anim; let r = PUPF[k]; if (r) return r; const T = pupTimeline(kind, anim); r = T.map(p => pupPose(kind, p)); r.fps = T.fps; r.strike = T.strike; r.dur = T.length / T.fps; return (PUPF[k] = r); }
/* the box every frame of every cycle fits in, so a kind keeps one size (gallery cards) and draws stay small */
const PUPBOX = {};
function pupBox(kind) { if (PUPBOX[kind]) return PUPBOX[kind]; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, fw = 0;
  for (const a of [...PUPANIMS, 'melt']) for (const F of pupFrames(kind, a)) { fw = F.w; for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) if (F.ix[y * F.w + x] >= 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  return (PUPBOX[kind] = { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, fw }); }
/* where the cropped frame's top-left sits on screen, given where the still sprite's top-left would be */
function pupOrg(kind, x0, y0, flip) { const B = pupBox(kind), C = CLANKS[kind]; return [x0 + (flip ? C.w - B.w + PPAD - B.x0 : B.x0 - PPAD), y0 + B.y0 - PPAD]; }
const pupCvCache = new Map();
function pupCv(kind, anim, i, T, flip) { const key = [T.tint.join(), T.rim ? T.rim.side + T.rim.c.join() : '', kind, anim, i, flip ? 1 : 0].join('|'); let cv = pupCvCache.get(key); if (cv) return cv; if (pupCvCache.size > 1200) pupCvCache.clear();
  const F = pupFrames(kind, anim)[i], A = CLANKART[kind], B = pupBox(kind), w = F.w, t = T.tint; cv = document.createElement('canvas'); cv.width = B.w; cv.height = B.h;
  const cx = cv.getContext('2d'), id = cx.createImageData(B.w, B.h), d = id.data;
  for (let y = B.y0; y < B.y0 + B.h; y++) for (let x = B.x0; x < B.x0 + B.w; x++) { const n = F.ix[y * w + x]; if (n < 0) continue; const fl = A.fl[n]; let c = fl === 'g' || fl === 'p' || fl === 'o' ? A.rgb[n] : A.rgb[n].map((v, k) => v * t[k]);
    if (T.rim && fl === 'k' && y < B.y0 + B.h * 0.7) { const xx = x + T.rim.side; if (xx < 0 || xx >= w || F.ix[y * w + xx] < 0) c = T.rim.c; }   // rim light on the side facing the sun or moon
    const ox = flip ? B.w - 1 - (x - B.x0) : x - B.x0, j = ((y - B.y0) * B.w + ox) * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; }
  cx.putImageData(id, 0, 0); pupCvCache.set(key, cv); return cv; }
/* the glow points (eyes, core) of a frame, in the cropped canvas */
function pupGlow(kind, F, flip) { const B = pupBox(kind), m = ([x, y, tone]) => [flip ? B.w - 1 - (x - B.x0) : x - B.x0, y - B.y0, tone]; return { eyes: F.eyes.map(m), core: m(F.core) }; }
/* which cycle a clanker on the trail is in: dying, attacking (the wind-up is timed so the strike frame lands as the blow does), flinching, prowling or idle */
function ckAnim(c, dt) { const was = c.anim; let a = c.dying ? 'melt' : c.tel > 0 || c.atk > 0 ? 'attack' : c.hurtA > 0 ? 'hit' : c.mv ? 'walk' : 'idle';
  if (a !== was) { c.anim = a; c.at = 0; } else c.at += dt;
  const F = pupFrames(c.k, a);
  if (a === 'attack') { const sT = Math.max(0, F.strike) / F.fps; c.at = c.tel > 0 ? (TELL - c.tel) / TELL * sT : F.dur - c.atk; c.atk = Math.max(0, (c.atk || 0) - (c.tel > 0 ? 0 : dt)); }
  if (c.hurtA > 0) c.hurtA = Math.max(0, c.hurtA - dt);
  const loop = a === 'idle' || a === 'walk'; c.fi = loop ? Math.floor(c.at * F.fps + c.ph * 3) % F.length : Math.min(F.length - 1, Math.floor(c.at * F.fps)); }

const CKGLOW = { g: [60, 240, 130], o: [255, 150, 40], p: [210, 110, 255] };
function drawClankers(cam, T) {
  drawScorch(cam); if (!CK.list.length) { drawScrap(cam); drawDie(cam, T); return; }   // v26.8: scorch under them; pieces and scrap still fly when the last one is gone
  const lit = T.night || E.place === 'doom' || E.place === 'ruins';
  const cglow = (x, y, r, col, a) => { bx.globalAlpha = a; bx.fillStyle = rgb(col); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(x - w), Math.round(y + dy), w * 2, 1); } bx.globalAlpha = 1; };
  for (const c of CK.list.slice().sort((a, b) => a.lane - b.lane)) {
    const C = CLANKS[c.k], flip = c.face < 0, sx = Math.round(c.x - cam - C.w / 2 + c.kx) + (c.tel > 0 && Math.floor(c.tel * 30) % 2 ? 1 : 0);   // v26.6: flinch back when hit, shake while winding up
    if (sx > W + 30 || sx + C.w < -30) continue;
    const bob = C.fly ? Math.round(Math.sin(c.t * 2 + c.ph) * 2) - 8 : 0;
    const fy = GROUND - 3 - c.lane, sy = fy - C.feet + bob;
    bx.globalAlpha = C.fly ? 0.18 : 0.28; bx.fillStyle = 'rgb(20,10,10)'; const sw = Math.round(C.w * 0.32); bx.fillRect(sx + Math.round(C.w / 2) - sw, fy, sw * 2, 1); bx.globalAlpha = 1;   // shadow
    const F = pupFrames(c.k, c.anim || 'idle')[c.fi || 0], [ox, oy] = pupOrg(c.k, sx, sy, flip), G = pupGlow(c.k, F, flip), body = pupCv(c.k, c.anim || 'idle', c.fi || 0, T, flip);   // v26.7: the posed frame of his cycle
    bx.drawImage(c.hit > 0 && Math.floor(c.hit * 40) % 2 === 0 ? whiteOf(body) : body, ox, oy);   // v26.6: flashes white when hit
    const px = x => ox + x, lift = y => y - sy + oy, pulse = 0.55 + 0.45 * Math.sin(S.clock * 4 + c.ph), flare = 1 + c.near * 0.8 + (c.tel > 0 ? 2.2 : 0);   // eyes flare as he comes close, and blaze before an attack (v26.6)
    for (const [ex, ey, tone] of G.eyes) { cglow(px(ex), sy + lift(ey), 2, CKGLOW[tone], (lit ? 0.45 : 0.25) * pulse * flare); cglow(px(ex), sy + lift(ey), 1, [255, 255, 235], 0.35 * pulse * flare); }
    const [cx2, cy2, tone] = G.core; if (c.anim !== 'death' || c.fi < 3) cglow(px(cx2), sy + lift(cy2), lit ? 6 : 4, CKGLOW[tone], (lit ? 0.22 : 0.1) * (0.7 + 0.3 * pulse));
    if (c.tel > 0) for (const [ex, ey] of G.eyes) { bx.fillStyle = Math.floor(c.tel * 16) % 2 ? 'rgb(255,255,235)' : rgb(CKGLOW[tone === 'p' ? 'p' : 'o']); bx.fillRect(px(ex) - 1, sy + lift(ey) - 1, 3, 3); }   // v26.6: the tell
  }
  drawScrap(cam); drawDie(cam, T); }

/* ---- v26.6: shots hit. Every weapon hurts clankers: a hit flinches them and flashes them white; at 0 HP they blow apart into their own scrap, with sparks, smoke and a fireball.
   Most of them fight back: a tell (eyes blaze, the body shakes), then a claw swipe up close or a slow glowing orb. He can jump a swipe, shoot an orb down, or ride on.
   Nothing here touches the ground: scrap and sparks land on it and fade ---- */
const CKHP = { hound: 3, wraith: 3, stalker: 4, reaper: 4, brute: 7, golem: 9 };
const CKATK = { hound: { m: 1, reach: 24, dmg: 8 }, stalker: { m: 1, reach: 28, dmg: 10 }, brute: { m: 1, reach: 30, dmg: 14 }, reaper: { orb: 'g', dmg: 7, sp: 80 }, golem: { orb: 'o', dmg: 12, sp: 64, big: 1 }, wraith: null };   // the Chain wraith only floats
const FIGHT = { orbs: [], swipes: [], scrap: [], sparks: [] };
const TELL = 0.55;
const whiteCache = new WeakMap();
function whiteOf(cv) { let w = whiteCache.get(cv); if (w) return w; w = document.createElement('canvas'); w.width = cv.width; w.height = cv.height; const c = w.getContext('2d');
  c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgb(255,250,236)'; c.fillRect(0, 0, w.width, w.height); c.globalCompositeOperation = 'source-over'; whiteCache.set(cv, w); return w; }
const clankWhites = new Map();
function clankWhite(kind, flip) { const key = kind + (flip ? 1 : 0); let cv = clankWhites.get(key); if (cv) return cv; const A = CLANKART[kind], w = A.w, h = A.h;
  cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), id = cx.createImageData(w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (A.ix[y * w + x] < 0) continue; const j = (y * w + (flip ? w - 1 - x : x)) * 4; d[j] = 255; d[j + 1] = 250; d[j + 2] = 236; d[j + 3] = 255; }
  cx.putImageData(id, 0, 0); clankWhites.set(key, cv); return cv; }
/* where a clanker stands, the same sums drawClankers uses */
function ckBox(c) { const C = CLANKS[c.k], bob = C.fly ? Math.round(Math.sin(c.t * 2 + c.ph) * 2) - 8 : 0, fy = GROUND - 3 - c.lane; return { C, x0: c.x - C.w / 2 + c.kx, y0: fy - C.feet + bob, fy }; }
function ckSolid(c, wx, y) { const { C, x0, y0 } = ckBox(c), lx = Math.floor(wx - x0), ly = Math.floor(y - y0); if (lx < 0 || ly < 0 || lx >= C.w || ly >= C.h) return false;
  return CLANKART[c.k].ix[ly * C.w + (c.face < 0 ? C.w - 1 - lx : lx)] >= 0; }
function ckNear(wx, y, r) { const out = []; for (const c of CK.list) { if (c.dead) continue; const { C, x0, y0 } = ckBox(c), dx = Math.max(x0 + 6 - wx, 0, wx - (x0 + C.w - 6)), dy = Math.max(y0 + 4 - y, 0, y - (y0 + C.h)); if (dx * dx + dy * dy <= r * r) out.push(c); } return out; }
function ckDamage(c, dmg, hx, hy, dir) { if (c.dead || c.dying) return; c.hp -= dmg; if (c.hp > 0) sfx('ck_hit', { x: hx });   // v26.11
  c.hit = 0.16; if (!(c.tel > 0) && !(c.atk > 0)) c.hurtA = pupFrames(c.k, 'hit').dur;   // v26.7: the flinch cycle, unless he is mid-swing
  c.kx = Math.max(-4, Math.min(4, c.kx + (dir || 1) * Math.min(3, 1 + dmg))); c.cd = Math.min(c.cd, 0.5);
  for (let i = 0; i < 4 + Math.min(8, dmg * 2); i++) { const a = rnd(-Math.PI, 0) - (dir < 0 ? 0 : 0); FIGHT.sparks.push({ x: hx, y: hy, vx: Math.cos(a) * rnd(30, 90) + (dir || 1) * 30, vy: Math.sin(a) * rnd(30, 90), age: 0, life: rnd(0.15, 0.4), c: i % 3 ? RGB.y : RGB.w }); }
  if (c.hp <= 0) ckKill(c, dir || 1); }   // v26.8: the kill (deaths section)
/* blown apart: the sprite is cut into 4x4 pieces that fly off, bounce on the trail and fade; a fireball, smoke and a shake */
function ckDie(c, dir) { c.dead = true; const { C, x0, y0, fy } = ckBox(c), T = TOD[E.tod], flip = c.face < 0, an = c.anim || 'idle', fi = c.fi || 0, cv = pupCv(c.k, an, fi, T, flip), B = pupBox(c.k), F = pupFrames(c.k, an)[fi], [ox, oy] = pupOrg(c.k, x0, y0, flip), cx = x0 + C.w / 2, cy = y0 + C.h * 0.55;   // v26.7: the pieces come off the pose he died in
  for (let ty = 0; ty < B.h; ty += 4) for (let tx = 0; tx < B.w; tx += 4) { let n = 0; for (let y = ty; y < Math.min(B.h, ty + 4); y++) for (let x = tx; x < Math.min(B.w, tx + 4); x++) if (F.ix[(B.y0 + y) * F.w + B.x0 + (flip ? B.w - 1 - x : x)] >= 0) n++;
    if (n < 5 || Math.random() < 0.35) continue; const px = ox + tx + 2, py = oy + ty + 2, ax = px - cx, ay = py - cy, d = Math.hypot(ax, ay) || 1, sp = rnd(50, 150);
    FIGHT.scrap.push({ cv, sx: tx, sy: ty, x: px - 2, y: py - 2, vx: ax / d * sp * 0.8 + dir * rnd(10, 60), vy: ay / d * sp * 0.6 - rnd(60, 150), age: 0, life: rnd(1.4, 2.4), floor: fy - rnd(0, 4), rest: 0 }); }
  const [, , tone] = C.core, glow = CKGLOW[tone];
  for (let i = 0; i < 24; i++) { const a = rnd(0, TAU), sp = rnd(40, 160); FIGHT.sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, age: 0, life: rnd(0.3, 0.8), c: i % 4 === 0 ? glow : i % 2 ? RGB.y : RGB.o }); }
  for (let i = 0; i < 14; i++) S.smoke.push({ x: cx + rnd(-C.w * 0.3, C.w * 0.3), y: cy + rnd(-C.h * 0.3, C.h * 0.2), vx: rnd(-20, 20), vy: rnd(-30, -6), age: 0, life: rnd(0.8, 1.6), s: i < 6 ? 2 : 1 });
  S.kit.booms.push({ wx: cx, y: fy, p: 1, s: c.k === 'golem' || c.k === 'brute' ? 16 : 12, age: 0, seed: Math.random() * 99, boom: true }); S.kit.flash = Math.max(S.kit.flash, 0.2);
  S.shake = Math.max(S.shake || 0, c.k === 'golem' || c.k === 'brute' ? 0.35 : 0.25); }
/* a shot: walk the segment it moved this frame, 2 px at a time, and stop on the first solid clanker pixel or orb */
const BOLTDMG = b => b.plasma ? 3 : b.blast ? 2 : b.pellet ? 0.6 : b.tracer ? 1 : b.vx * b.vx + b.vy * b.vy > 700 * 700 ? 1.5 : 1;
function ckBolt(b, ox, oy) { if (lvBolt(b, ox, oy)) return true;   // v26.14: the level's TNT and boss
  if (!CK.list.length && !FIGHT.orbs.length) return false; const n = Math.max(1, Math.ceil(Math.hypot(b.x - ox, b.y - oy) / 2));
  for (let i = 1; i <= n; i++) { const x = ox + (b.x - ox) * i / n, y = oy + (b.y - oy) * i / n;
    for (const o of FIGHT.orbs) if (!o.dead && Math.abs(o.x - x) < (o.big ? 5 : 4) && Math.abs(o.y - y) < (o.big ? 5 : 4)) { o.dead = true; orbPop(o); b.dead = true; return true; }
    for (const c of CK.list) if (!c.dead && ckSolid(c, x, y)) { b.dead = true; b.x = x; b.y = y; ckDamage(c, BOLTDMG(b), x, y, Math.sign(b.vx) || 1);
      boltBurst(b, b.plasma ? 10 : 4, b.plasma ? [RGB['!'], RGB['?'], RGB.c] : b.blast ? [RGB.l, RGB.c] : [RGB.y, RGB.o, RGB.w], 60, false); return true; } }
  return false; }
/* the whip's crack, the saber's cut, the lightning and every blast, once each */
function ckKit(K) { lvKit(K);   // v26.14
  for (const p of K.pops) if (!p.hit) { p.hit = true; for (const c of ckNear(p.x, p.y, 10)) ckDamage(c, 2.5, p.x, p.y, Math.sign(c.x - riderAt()[0]) || 1); }
  for (const s of K.slashes) if (!s.hit) { s.hit = true; for (const c of ckNear(s.x, s.y, s.r + 6)) ckDamage(c, 3, s.x + s.r, s.y, 1); }
  for (const z of K.zaps) if (!z.hit) { z.hit = true; const got = new Set(), n = Math.ceil(Math.hypot(z.ex - z.x, z.ey - z.y) / 3);
    for (let i = 0; i <= n; i++) { const x = z.x + (z.ex - z.x) * i / n, y = z.y + (z.ey - z.y) * i / n; for (const c of ckNear(x, y, 3)) if (!got.has(c)) { got.add(c); ckDamage(c, 2.5, x, y, Math.sign(z.ex - z.x) || 1); } } }
  for (const e of K.booms) if (!e.hit) { e.hit = true; if (e.p !== 1) continue; const r = e.s * 1.9; for (const c of ckNear(e.wx, e.y - e.s * 0.6, r)) ckDamage(c, e.s >= 15 ? 7 : 6, c.x, e.y - e.s, Math.sign(c.x - e.wx) || 1); } }
/* he gets hurt: a flash, a shake, the bar drains. At 0 HP he loses a life and comes back full; with no lives left the ride starts over */
function hurtRider(dmg, x, y) { if (HP.inv > 0 || B.mode === 'build') return; HP.hp = Math.max(0, HP.hp - dmg); HP.inv = 0.9; HP.hurt = 0.6; S.shake = Math.max(S.shake || 0, 0.2); sfx(HP.hp > 0 ? 'hurt' : 'ko');   // v26.11
 
  for (let i = 0; i < 8; i++) { const a = rnd(0, TAU); FIGHT.sparks.push({ x, y, vx: Math.cos(a) * rnd(30, 80), vy: Math.sin(a) * rnd(30, 80) - 20, age: 0, life: rnd(0.2, 0.45), c: i % 2 ? [242, 72, 86] : [255, 250, 236] }); }
  const ry = riderAt()[1] - 22; KY.pops.push({ msg: '-' + dmg + ' HP', dx: 0, y: ry, t: 0, col: [242, 72, 86] });
  if (LV.on) LV.hits++;   // v26.14
  if (HP.hp > 0) return;
  if (HP.lives <= 1 && lvLost()) return;
  HP.lives -= 1; HP.lifeFlash = 0.9;
  if (HP.lives > 0) { HP.hp = HP.max; HP.inv = 2; KY.pops.push({ msg: '-1 LIFE', dx: 0, y: ry - 10, t: 0, col: [255, 110, 110] }); return; }
  KY.pops.push({ msg: 'OUT OF LIVES', dx: 0, y: ry - 10, t: 0, col: [255, 110, 110] }); HP.lives = 3; HP.hp = 40; HP.inv = 2.5; FIGHT.orbs.length = 0; S.wait = 1.2; }
function orbPop(o) { const col = CKGLOW[o.tone]; for (let i = 0; i < (o.big ? 14 : 9); i++) { const a = rnd(0, TAU), sp = rnd(20, 70); FIGHT.sparks.push({ x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: rnd(0.2, 0.5), c: i % 3 ? col : [255, 255, 235] }); } }
function ckFight(dt) {
  ckKit(S.kit);
  HP.inv = Math.max(0, (HP.inv || 0) - dt); HP.hurt = Math.max(0, (HP.hurt || 0) - dt);
  const [rx, ry] = riderAt(), hx = rx, hy = ry - 14, rv = gaitOf(S.v.gait).speed * gaitSpeed(), cam = S.cam || 0, jumping = jumpLift() > 10;
  for (const c of CK.list) { if (c.dead) continue; c.hit = Math.max(0, c.hit - dt); if (c.dying) continue; c.kx *= Math.pow(0.002, dt); if (Math.abs(c.kx) < 0.3) c.kx = 0;
    const Q = CKATK[c.k]; if (!Q || S.wait > 0) continue; const { C, x0, y0 } = ckBox(c), on = x0 + C.w > cam && x0 < cam + W, dx = rx - c.x;
    if (c.tel > 0) { c.tel -= dt; c.face = Math.sign(dx) || c.face; if (c.tel > 0) continue; c.tel = 0; c.cd = rnd(1.6, 3.2); { const P = pupFrames(c.k, 'attack'); c.atk = P.dur - Math.max(0, P.strike) / P.fps; }   // v26.7: the follow-through plays on
      if (Q.m) { const ex = c.x + c.face * C.w * 0.35, ey = y0 + C.h * 0.4; FIGHT.swipes.push({ x: ex, y: ey, face: c.face, age: 0, life: 0.22, col: CKGLOW[CLANKS[c.k].eyes[0][2]] }); sfx('ck_swipe', { x: ex });
        if (Math.abs(dx) < Q.reach + C.w * 0.35 && !jumping) hurtRider(Q.dmg, hx, hy); }
      else { const [ex, ey] = CLANKS[c.k].eyes[0], ox = c.face < 0 ? x0 + C.w - 1 - ex : x0 + ex, oy = y0 + ey, lead = rv * Math.abs(dx) / Q.sp * 0.6, tx = rx + lead - ox, ty = hy - oy, d = Math.hypot(tx, ty) || 1;
        FIGHT.orbs.push({ x: ox, y: oy, vx: tx / d * Q.sp, vy: ty / d * Q.sp, age: 0, life: 3.2, tone: Q.orb, big: Q.big, dmg: Q.dmg }); sfx('ck_orb', { x: ox }); }
      continue; }
    c.cd -= dt; if (c.cd > 0 || !on) continue;
    if (Q.m ? (dx > -Q.reach - C.w * 0.3 && dx < Q.reach + C.w * 0.3 + rv * TELL) : (Math.abs(dx) > 40 && Math.abs(dx) < 190)) { c.tel = TELL; sfx('ck_tell', { x: c.x }); } }   // v26.11: sound
  for (const o of FIGHT.orbs) { o.age += dt; o.x += o.vx * dt; o.y += o.vy * dt;
    if (!o.dead && Math.abs(o.x - hx) < 10 && Math.abs(o.y - hy) < 16) { o.dead = true; orbPop(o); hurtRider(o.dmg, o.x, o.y); }
    else if (!o.dead && (o.y > GROUND + 2 || o.age > o.life)) { o.dead = true; orbPop(o); } }
  FIGHT.orbs = FIGHT.orbs.filter(o => !o.dead);
  for (const s of FIGHT.swipes) s.age += dt; FIGHT.swipes = FIGHT.swipes.filter(s => s.age < s.life);
  for (const p of FIGHT.scrap) { p.age += dt; if (p.rest) continue; p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y > p.floor) { p.y = p.floor; if (p.vy > 60) { p.vy *= -0.35; p.vx *= 0.5; } else { p.vy = 0; p.vx = 0; p.rest = 1; } } }
  FIGHT.scrap = FIGHT.scrap.filter(p => p.age < p.life && p.x > cam - 40);
  for (const p of FIGHT.sparks) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; } FIGHT.sparks = FIGHT.sparks.filter(p => p.age < p.life);
  if (clankLevel() === 'off') { FIGHT.orbs.length = 0; FIGHT.swipes.length = 0; } }
function drawScrap(cam) { for (const p of FIGHT.scrap) { bx.globalAlpha = Math.min(1, (p.life - p.age) / 0.5); bx.drawImage(p.cv, p.sx, p.sy, 4, 4, Math.round(p.x - cam), Math.round(p.y), 4, 4); } bx.globalAlpha = 1; }
function drawFight(cam) {
  const op = bx.globalCompositeOperation, ring = (x, y, r, col, a) => { bx.globalAlpha = a; bx.fillStyle = rgb(col); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(x - w), Math.round(y + dy), w * 2, 1); } };
  for (const o of FIGHT.orbs) { const x = o.x - cam, y = o.y, col = CKGLOW[o.tone], r = o.big ? 3 : 2, pul = Math.floor(o.age * 12) % 2;
    bx.globalCompositeOperation = 'lighter'; ring(x, y, r + 5, col, 0.14); ring(x, y, r + 2, col, 0.28); bx.globalCompositeOperation = op;
    for (let i = 1; i <= 4; i++) { bx.globalAlpha = 0.5 - i * 0.1; bx.fillStyle = rgb(col); bx.fillRect(Math.round(x - o.vx * 0.02 * i), Math.round(y - o.vy * 0.02 * i), 1, 1); }
    ring(x, y, r, col, 1); ring(x, y, r - 1 + pul, [255, 255, 235], 1); }
  for (const s of FIGHT.swipes) { const u = s.age / s.life, x = s.x - cam; bx.fillStyle = rgb(u < 0.3 ? [255, 255, 235] : s.col);
    for (let k = 0; k < 3; k++) { const r = 9 + k * 3; for (let t = 0; t <= 12; t++) { const th = -Math.PI / 2 + (t / 12) * Math.PI * Math.min(1, u * 3); bx.globalAlpha = 1 - u; bx.fillRect(Math.round(x + s.face * Math.cos(th) * r * 0.7), Math.round(s.y + Math.sin(th) * r + k * 2), 1, 1); } } }
  for (const p of FIGHT.sparks) { bx.globalAlpha = Math.max(0, 1 - p.age / p.life); bx.fillStyle = rgb(p.c); bx.fillRect(Math.round(p.x - cam), Math.round(p.y), 1, 1); }
  bx.globalAlpha = 1; }

/* ---- v26.8: deaths. A kill freezes the game a few frames (hit-stop), flashes and kicks the screen, then one of three styles:
   gib: he comes apart at the joints; head, jaw, limbs, tail and chain fly off spinning, bounce and settle, oil and slime spurt, the trunk blows.
   launch: the blow throws the whole body back end over end; it slams the trail, bounces once and goes up in a big blast.
   melt: overload. He shakes, swells and splits at the seams, then a huge blast throws every piece out.
   Blasts get a ring, a fireball, embers, a smoke column and a scorch mark drawn on top of the trail (the trail itself never changes) ---- */
const DEATHS = [['gib', 'Gib'], ['launch', 'Launch'], ['melt', 'Meltdown']];
let PUPDEATH = 'gib';   // Art's pick (Dec 11). launch and melt stay as alternates
const DIE = { bits: [], rings: [], scorch: [] };
const pupPaintCache = new Map();
/* a whole padded frame in the clanker's colours (for pieces and the thrown body; no crop, so they can turn freely) */
function pupPaint(kind, key, mk, T, flip) { const k = [T.tint.join(), T.rim ? T.rim.side : '', kind, key, flip ? 1 : 0].join('|'); let cv = pupPaintCache.get(k); if (cv) return cv; if (pupPaintCache.size > 1500) pupPaintCache.clear();
  const F = mk(), A = CLANKART[kind], w = F.w, h = F.h, t = T.tint; cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), id = cx.createImageData(w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = F.ix[y * w + x]; if (n < 0) continue; const fl = A.fl[n]; let c = fl === 'g' || fl === 'p' || fl === 'o' ? A.rgb[n] : A.rgb[n].map((v, q) => v * t[q]);
    if (T.rim && fl === 'k') { const xx = x + T.rim.side; if (xx < 0 || xx >= w || F.ix[y * w + xx] < 0) c = T.rim.c; }
    const j = (y * w + (flip ? w - 1 - x : x)) * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; }
  cx.putImageData(id, 0, 0); pupPaintCache.set(k, cv); return cv; }
/* how far a piece reaches below its joint at a turn, so it lands on the trail and not through it */
const PDROP = {};
function pieceDrop(kind, part, st) { const k = kind + part + st; if (k in PDROP) return PDROP[k]; const F = pupPose(kind, { only: part, [part]: { a: st * 45 } }), py = PPAD + pupParts(kind).piv[part][1]; let m = 0;
  for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) if (F.ix[y * F.w + x] >= 0) m = Math.max(m, y - py); return (PDROP[k] = m); }
const pieceCv = (kind, part, st, T, flip) => pupPaint(kind, 'part|' + part + '|' + st, () => pupPose(kind, { only: part, [part]: { a: st * 45 } }), T, flip);
const bodyCv = (kind, st, T, flip) => { const A = CLANKART[kind]; return pupPaint(kind, 'all|' + st, () => pupPose(kind, { all: { a: st * 45, c: [A.w / 2, A.h / 2] } }), T, flip); };
/* the kill: hit-stop, flash, kick, then the style */
function ckKill(c, dir) { lvKill(c); c.dying = 1; c.ddir = dir || 1; c.tel = 0; c.atk = 0; c.hurtA = 0; const big = c.k === 'golem' || c.k === 'brute'; sfx('ck_kill', { x: c.x, vol: big ? 1.3 : 1 });   // v26.11
  S.hstop = big ? 0.09 : 0.07; S.kit.flash = Math.max(S.kit.flash, 0.12); S.shake = Math.max(S.shake || 0, big ? 0.3 : 0.2);
  if (PUPDEATH === 'gib') dieGib(c, 1); else if (PUPDEATH === 'launch') dieLaunch(c); }   // melt plays its overload cycle first (stepClankers), then dieBoom
function dieOrigin(c) { const { x0, y0, fy } = ckBox(c); return { ox: x0 - PPAD, oy: y0 - PPAD, fy }; }
/* every part flies off its joint, spinning; force 1 for a gib, 1.8 for a meltdown */
function dieGib(c, force) { c.dead = true; const R = pupParts(c.k), A = CLANKART[c.k], flip = c.face < 0, { ox, oy, fy } = dieOrigin(c), W2 = A.w + PPAD * 2, [tx, ty] = R.piv.torso, dir = c.ddir || 1;
  for (const nm of R.names) { const [px, py] = R.piv[nm], ux = (flip ? -1 : 1) * (px - tx), uy = py - ty - 10, d = Math.hypot(ux, uy) || 1, head = nm === 'head', tor = nm === 'torso';
    const sp = tor ? 30 : rnd(70, 130) * force, vx = tor ? dir * 20 : ux / d * sp + dir * rnd(20, 70) * force, vy = tor ? -60 : head ? -rnd(230, 290) * force : uy / d * sp - rnd(110, 190) * force;
    DIE.bits.push({ k: c.k, part: nm, flip, x: ox, y: oy, vx, vy, ang: 0, spin: tor ? dir * 2 : (Math.random() < 0.5 ? -1 : 1) * rnd(6, 14) * (head ? 1.4 : 1), pvx: flip ? W2 - 1 - (PPAD + px) : PPAD + px, pvy: PPAD + py,
      floor: fy, gy: fy, age: 0, life: rnd(2.4, 3.2) + (head ? 1 : 0), rest: 0, roll: head ? 1 : 0, twitch: !tor && !head && Math.random() < 0.5 ? rnd(0.5, 1.4) : 0, oil: tor ? 0.5 : 0.25 }); }
  const cx = ox + PPAD + A.w / 2, cy = oy + PPAD + A.h * 0.5;
  dieBlast(cx, cy, fy, c.k, force > 1 ? 1.6 : 0.8); }
/* the body thrown back end over end; it blows when it lands the second time */
function dieLaunch(c) { c.dead = true; const A = CLANKART[c.k], flip = c.face < 0, { ox, oy, fy } = dieOrigin(c), dir = c.ddir || 1, W2 = A.w + PPAD * 2;
  DIE.bits.push({ k: c.k, body: 1, flip, x: ox, y: oy, vx: dir * rnd(150, 190), vy: -rnd(170, 210), ang: 0, spin: dir * rnd(8, 11), pvx: W2 / 2, pvy: PPAD + A.h / 2, floor: fy - Math.round(A.h * 0.45), age: 0, life: 9, rest: 0, hits: 0, oil: 0.9 }); }
/* the blast: ring, fireball, embers, sparks in his glow colour, a smoke column, a scorch on the trail */
function dieBlast(x, y, fy, kind, size) { const glow = CKGLOW[CLANKS[kind].core[2]]; sfx('ck_blast', { x, vol: size / 1.5 });   // v26.11
  DIE.rings.push({ x, y, age: 0, life: 0.35, r: 28 * size }); if (size > 1.2) DIE.rings.push({ x, y, age: -0.08, life: 0.45, r: 44 * size });
  S.kit.booms.push({ wx: x, y: fy, p: 1, s: Math.round(12 * size + 4), age: 0, seed: Math.random() * 99, boom: true }); S.kit.flash = Math.max(S.kit.flash, 0.18 * size);
  for (let i = 0; i < 26 * size; i++) { const a = rnd(0, TAU), sp = rnd(50, 190) * size; FIGHT.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, age: 0, life: rnd(0.4, 1.2), c: i % 4 === 0 ? glow : i % 2 ? RGB.y : RGB.o }); }
  for (let i = 0; i < 10 * size; i++) FIGHT.sparks.push({ x: x + rnd(-6, 6), y, vx: rnd(-30, 30), vy: -rnd(120, 220), age: 0, life: rnd(1, 1.8), c: [255, 196, 90] });   // embers
  for (let i = 0; i < 22 * size; i++) S.smoke.push({ x: x + rnd(-8, 8) * size, y: y - rnd(0, 30) * size, vx: rnd(-8, 8), vy: -rnd(14, 46), age: -rnd(0, 0.5), life: rnd(1.6, 3), s: i % 3 ? 2 : 1 });   // the column
  DIE.scorch.push({ x, y: fy, w: Math.round(16 * size + 6), age: 0, life: 7 });
  S.shake = Math.max(S.shake || 0, 0.18 + 0.12 * size); }
function dieBoom(c) { dieGib(c, 1.8); S.hstop = 0.06; }   // melt: the overload goes up and throws everything
function stepDie(dt) {
  for (const b of DIE.bits) { b.age += dt; if (b.age > b.life) continue;
    if (!b.rest) { b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.ang += b.spin * dt;
      if (b.oil > 0 && Math.random() < 0.7) { b.oil -= dt; const g = CKGLOW[CLANKS[b.k].core[2]], pv = [b.x + b.pvx, b.y + b.pvy]; FIGHT.sparks.push({ x: pv[0], y: pv[1], vx: -b.vx * 0.2 + rnd(-30, 30), vy: rnd(-60, 10), age: 0, life: rnd(0.3, 0.7), c: Math.random() < 0.6 ? [34, 22, 20] : g }); }   // oil and slime spurt from the joint
      if (Math.random() < dt * 22) S.smoke.push({ x: b.x + b.pvx, y: b.y + b.pvy, vx: rnd(-6, 6), vy: rnd(-12, -2), age: 0, life: rnd(0.4, 0.8), s: 1 });   // smoke trail
      if (b.gy !== undefined) b.floor = b.gy - pieceDrop(b.k, b.part, ((Math.round(b.ang / (Math.PI / 4)) % 8) + 8) % 8);
      if (b.y + b.pvy > b.floor) { b.y = b.floor - b.pvy; S.smoke.push({ x: b.x + b.pvx, y: b.floor + 2, vx: rnd(-20, 20), vy: -rnd(4, 14), age: 0, life: 0.5, s: 2 });
        if (b.body) { b.hits++; if (b.hits >= 2 || Math.abs(b.vy) < 90) { b.age = b.life; dieBlast(b.x + b.pvx, b.y + b.pvy, b.floor + Math.round(CLANKART[b.k].h * 0.45), b.k, 1.5);
            dieScrap(b.k, b.x + b.pvx, b.y + b.pvy, b.flip, Math.sign(b.vx), b.floor + Math.round(CLANKART[b.k].h * 0.45)); continue; } }
        if (Math.abs(b.vy) > 70) { sfx('gib_bounce', { x: b.x + b.pvx, vol: Math.min(1.2, Math.abs(b.vy) / 200) }); b.vy *= -0.4; b.vx *= 0.6; b.spin *= 0.6; } else { b.vy = 0; if (b.roll && Math.abs(b.vx) > 8) { b.vx *= Math.pow(0.25, dt); b.spin = b.vx / 5; } else { b.rest = 1; b.vx = 0; b.ang = Math.round(b.ang / (Math.PI / 4)) * Math.PI / 4; } } } }
    else if (b.twitch && b.age > b.twitch) { b.twitch = Math.random() < 0.5 ? b.age + rnd(0.15, 0.5) : 0; b.ang += (Math.random() < 0.5 ? -1 : 1) * Math.PI / 4; b.tw = 0.08; }   // a limb twitches
    if (b.tw) b.tw = Math.max(0, b.tw - dt);
    if (b.age > b.life - 0.05 && !b.spark) { b.spark = 1; for (let i = 0; i < 4; i++) FIGHT.sparks.push({ x: b.x + b.pvx, y: b.y + b.pvy, vx: rnd(-40, 40), vy: -rnd(40, 90), age: 0, life: 0.3, c: RGB.y }); } }   // one last spark
  DIE.bits = DIE.bits.filter(b => b.age < b.life);
  for (const r of DIE.rings) r.age += dt; DIE.rings = DIE.rings.filter(r => r.age < r.life);
  for (const q of DIE.scorch) q.age += dt; DIE.scorch = DIE.scorch.filter(q => q.age < q.life); }
/* the scorch sits on the trail under everything that stands on it */
function drawScorch(cam) { for (const q of DIE.scorch) { const fade = Math.min(1, (q.life - q.age) / 2), x0 = Math.round(q.x - cam); bx.fillStyle = 'rgb(30,20,18)';
    for (let dy = -2; dy <= 2; dy++) { const hw = Math.round(q.w * Math.sqrt(1 - (dy / 3) * (dy / 3))); for (let dx = -hw; dx <= hw; dx++) { const dens = (1 - Math.abs(dx) / (hw + 1)) * 0.9 * fade, b = BAYER[((q.y + dy) & 3) * 4 + ((x0 + dx) & 3)] + 0.5; if (b < dens) bx.fillRect(x0 + dx, q.y + dy, 1, 1); } } } }
function drawDie(cam, T) {
  for (const b of DIE.bits) { const st = ((Math.round(b.ang / (Math.PI / 4)) % 8) + 8) % 8, cv = b.body ? bodyCv(b.k, st, T, b.flip) : pieceCv(b.k, b.part, st, T, b.flip), fade = b.life - b.age;
    if (fade < 0.6 && Math.floor(fade * 14) % 2) continue;   // blink out
    bx.drawImage(b.tw ? whiteOf(cv) : cv, Math.round(b.x - cam), Math.round(b.y)); }
  for (const r of DIE.rings) { if (r.age < 0) continue; const u = r.age / r.life, rad = Math.round(r.r * (1 - Math.pow(1 - u, 2.5))), x = r.x - cam; bx.fillStyle = rgb(u < 0.3 ? [255, 250, 230] : u < 0.6 ? [255, 196, 90] : [214, 96, 40]);
    const n = Math.max(12, rad * 5); for (let i = 0; i < n; i++) { const a = i / n * TAU; bx.fillRect(Math.round(x + Math.cos(a) * rad), Math.round(r.y + Math.sin(a) * rad * 0.55), u < 0.5 ? 2 : 1, 1); } } }
/* the thrown body bursts into 4x4 scrap off his own pixels */
function dieScrap(kind, cx, cy, flip, dir, fy) { const F = pupFrames(kind, 'idle')[0], T = TOD[E.tod], cv = pupPaint(kind, 'idle0', () => F, T, flip), ox = cx - F.w / 2, oy = cy - F.h / 2;
  for (let ty = 0; ty < F.h; ty += 4) for (let tx = 0; tx < F.w; tx += 4) { let n = 0; for (let y = ty; y < Math.min(F.h, ty + 4); y++) for (let x = tx; x < Math.min(F.w, tx + 4); x++) if (F.ix[y * F.w + (flip ? F.w - 1 - x : x)] >= 0) n++;
    if (n < 5 || Math.random() < 0.3) continue; const px = ox + tx + 2, py = oy + ty + 2, ax = px - cx, ay = py - cy, d = Math.hypot(ax, ay) || 1, sp = rnd(70, 190);
    FIGHT.scrap.push({ cv, sx: tx, sy: ty, x: px - 2, y: py - 2, vx: ax / d * sp + dir * rnd(10, 60), vy: ay / d * sp * 0.7 - rnd(90, 190), age: 0, life: rnd(1.6, 2.6), floor: fy - rnd(0, 4), rest: 0 }); } }

function draw() {
  const v = S.v, sc = sceneFor(E.place, E.tod), T = sc.T, G = GAITS[v.gait], foot = onFoot(), P0 = foot ? actPose(basePose(v)) : rigPose(actPose(basePose(v))), F = foot ? footFrame(P0, T) : frameFor(P0, S.ph, G.N), fr = F.cv, rig = isRig();
  const cam = camFor(S.x), wet = E.wx === 'rain';
  bx.drawImage(sc.sky, 0, 0); if (fid === 4) halo(T);
  if (wet) tile(cloudsFor(E.tod), 0.08, cam + S.clock * 30);
  tile(sc.far, 0.2, cam); tile(sc.mesas, 0.42, cam); depthHaze(T); if (fid === 4) haze(T, cam); tile(sc.flats, 0.7, cam); if (E.place === 'doom') drawDoomBack(T, cam); else if (E.place === 'bog') drawBogBack(T, cam); else if (E.place === 'ruins') drawRuinBack(T, cam); else drawLife(T, cam);
  if (E.place === 'rail') { const tc = trainFor(E.tod), tx = (((S.clock * 34 - cam * 0.7) % TW) + TW) % TW - 140; bx.drawImage(tc, Math.round(tx), HOR - 3); puffs(tx + 20, HOR - 4, 9, 0.9, -34, 16, rgb(tinted(R.STEEL[5])), 3); }
  tile(sc.play, 1, cam); tile(sc.glow, 1, cam);
  if (E.place === 'doom') drawDoomFires(cam); else if (E.place === 'ruins') drawRuinFires(cam);
  if (fid === 4) { const op = bx.globalCompositeOperation; bx.globalCompositeOperation = 'lighter'; bx.globalAlpha = T.night ? 0.55 : 0.3; tile(bloomFor(E.place + '|' + E.tod, sc.glow), 1, cam); bx.globalAlpha = 1; bx.globalCompositeOperation = op; }
  if (E.place === 'snow') { const cxw = ((303 - cam) % PW + PW) % PW; if (cxw < W + 20) puffs(cxw, 110, 8, 0.35, -16, 34, rgb(tinted(R.SNOW[9])), 5); }
  const twf = tumbleFor(E.tod); for (const w of S.tw) bx.drawImage(twf[Math.floor(w.a * 8) % 2], Math.round(w.x - cam), Math.round(GROUND - 8 + w.y));
  gradeBack();   // v26: the colour grade, scenery only
  drawSlugs(cam, T); drawClankers(cam, T); drawLevel(cam, T);   // v26.14
  const jy = jumpLift() + hoverLift(), hx = Math.round(S.x) - cam, hy = GROUND + 1 - FH - jy, fx = hx + F.dx;
  if (jy) { const w = Math.max(2, Math.round((onBoard() ? 15 : foot ? 7 : 20) * (1 - jy / 70))); bx.globalAlpha = 0.32 * (1 - jy / 60); bx.fillStyle = 'rgb(20,10,10)'; bx.fillRect((foot ? hx + 26 : hx + HO + 30) - w, GROUND, w * 2, 1); bx.globalAlpha = 1; }   // v23: his shadow stays on the ground
  S.tgt = rig ? [S.x + F.dx + RIGDEF[RD.rig].seat[0], hy + RIGDEF[RD.rig].seat[1] - 14] : foot ? [S.x + 26, hy + 73] : [S.x + 26, hy + 50];
  const glowAt = (gx, gy, col) => { bx.globalAlpha = T.night ? 0.22 : 0.12; bx.fillStyle = rgb(col);
    for (const r of [11, 7, 4]) for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(gx - w), Math.round(gy + dy), w * 2, 1); } bx.globalAlpha = 1; };
  if (S.glow > 0 && F.muzzle) glowAt(fx + F.muzzle[0], hy + F.muzzle[1], S.gcol || R.FIRE[9]);
  if (S.gglow > 0 && F.gmuzzle) glowAt(fx + F.gmuzzle[0], hy + F.gmuzzle[1], S.gcolG || R.FIRE[9]);
  if (rig && RD.rig === 'rocket') glowAt(fx + 40, hy + 82, [40, 200, 110]);
  if (fid === 4 && !jy) { if (rig) contactShadow(fx + 38, T, 62); else if (foot) contactShadow(hx + 26, T, 8); else contactShadow(hx, T); }
  if (S.streaks && S.streaks.length) { bx.fillStyle = rgb(T.night ? [190, 205, 230] : tinted([252, 236, 196])); for (const p of S.streaks) { const u = p.age / p.life; bx.globalAlpha = (T.night ? 0.22 : 0.34) * Math.sin(Math.PI * Math.min(1, u * 1.2)); bx.fillRect(Math.round(p.x - cam - p.len), Math.round(p.y), p.len, 1); } bx.globalAlpha = 1; }
  if (F.board) boardGlow(bx, fx + HB.x, hy + F.oy + F.board, GROUND - 1, T.night);
  bx.drawImage(fr, fx, hy + (F.oy || 0)); if (rig) drawWheels(bx, fx, hy, RD.rig, S.x);
  if (HP.hurt > 0 && Math.floor(HP.hurt * 20) % 2 === 0) bx.drawImage(whiteOf(fr), fx, hy + (F.oy || 0));   // v26.6: he flashes when hit
  if (VFX.aura) auraOutline(fr, fx, hy + (F.oy || 0), T);   // v26.3: the power-up runs up his outline
  S.muzzle = F.muzzle ? [S.x + F.dx + F.muzzle[0], hy + F.muzzle[1]] : null;
  if (F.gmuzzle) { S.gmuzzle = [S.x + F.dx + F.gmuzzle[0], hy + F.gmuzzle[1]]; const th = (P0.gaim || 0) * Math.PI / 180; S.gdir = aimOn() ? aimVec(S.gmuzzle, 0, -40) : [Math.cos(th), -Math.sin(th)]; } else S.gmuzzle = null;
  { const p = P0, th = (p.shot ?? p.aim ?? 0) * Math.PI / 180; S.mdir = aimOn() && S.muzzle && p.hands === 'gun' ? aimVec(S.muzzle) : [Math.cos(th), -Math.sin(th)]; S.anchor = F.muzzle && p.hands === 'gun' && p.wpn === 'whip' ? S.muzzle : null; }
  drawDrones(cam, T);
  drawKit(S.kit, cam); drawFight(cam); drawKyber(cam, T);   // v26.6: orbs and claw swipes
  const sm = rgb(tinted(R.STEEL[5])); bx.fillStyle = sm;
  for (const p of S.smoke) { bx.globalAlpha = 0.7 * (1 - p.age / p.life); bx.fillStyle = p.c || sm; const s = p.s + (p.age > 0.4 && !p.c ? 1 : 0); bx.fillRect(Math.round(p.x - cam), Math.round(p.y), s, s); }
  drawBolts(cam);
  bx.globalAlpha = 1;
  for (const p of S.parts) { bx.globalAlpha = Math.max(0, 1 - p.age / p.life); bx.fillStyle = p.c; bx.fillRect(Math.round(p.x - cam), Math.round(p.y), p.s, p.s); }
  tile(graded(sc.fore), 1.35, cam);
  if (E.place === 'doom') drawDoomAir(); else if (E.place === 'bog') drawBogAir(cam); else if (E.place === 'ruins') drawRuinAir(T);
  drawWeather(T);
  bx.globalAlpha = 1;
  if (fid === 4) vignette();
  gradeVignette();
  sx.clearRect(0, 0, W, H);
  const sh = S.shake > 0 ? Math.round(rnd(-1, 1) * (S.close ? 2 : 1)) : 0;
  const vcx = Math.max(0, Math.min(W - W / 2, hx + (rig ? 4 : 36) - W / 4)); S.view = S.close ? [vcx, H / 2 - 18, 2] : [0, 0, 1];
  if (S.close) sx.drawImage(buf, vcx, H / 2 - 18 + sh / 2, W / 2, H / 2, 0, 0, W, H);
  else sx.drawImage(buf, 0, sh);
  postFx(sx, W, H, true);
  drawAim(sx); drawMeters(sx); drawLevelHud(sx);
}
function drawWeather(T) {
  const veil = (c, a) => { bx.globalAlpha = a; bx.fillStyle = rgb(c); bx.fillRect(0, 0, W, H); };
  if (E.wx === 'rain') { veil(T.night ? [4, 6, 18] : [24, 32, 46], T.night ? 0.25 : 0.3);
    bx.fillStyle = rgb(T.night ? R.NITE[4] : R.STEEL[5]);
    for (const p of S.wxp) { bx.globalAlpha = 0.35 + p.d * 0.35; const l = Math.round(3 + p.d * 3); for (let i = 0; i < l; i++) bx.fillRect(Math.round(p.x - i * 0.25), Math.round(p.y - i), 1, 1); }
    if (S.flash > 0) veil([255, 250, 236], S.flash > 0.14 || S.flash < 0.06 ? 0.45 : 0.1); }
  else if (E.wx === 'snow') { veil(R.SNOW[9], 0.12); bx.fillStyle = rgb(R.SNOW[11]);
    for (const p of S.wxp) { bx.globalAlpha = 0.5 + p.d * 0.4; const s = p.d > 1.05 ? 2 : 1; bx.fillRect(Math.round(p.x), Math.round(p.y), s, s); } }
  else if (E.wx === 'dust') { const c = tinted(PLACES[E.place].ground[9]); veil(c, 0.2); bx.fillStyle = rgb(tinted(PLACES[E.place].ground[10]));
    for (const p of S.wxp) { bx.globalAlpha = 0.25 + p.d * 0.35; bx.fillRect(Math.round(p.x), Math.round(p.y), p.d > 1 ? 3 : 2, 1); } }
}

/* ---- fidelity post-process: runs on the 384×216 buffer, so the close-up scales the dither with it ---- */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);
const P16 = ['#1A2424', '#40201A', '#C07A44', '#682D28', '#89482C', '#B02C3E', '#F24856', '#F58856', '#D9955A', '#FBCA54', '#FCE9B8', '#1B7C83', '#1DAFBA', '#43C8CF', '#426866', '#958277']
  .map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const SEPIA = ['#40201A', '#89482C', '#D9955A', '#FCE9B8'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
let q16 = null;   // 32k lookup: 5 bits a channel -> nearest of the 16, by weighted distance
function near16(r, g, b) { let best = 0, bd = 1e9; P16.forEach((c, i) => { const dr = r - c[0], dg = g - c[1], db = b - c[2], d = 3 * dr * dr + 4 * dg * dg + 2 * db * db; if (d < bd) { bd = d; best = i; } }); return best; }
const lv = { lo: 0, hi: 255 };   // tone range, eased frame to frame so night scenes still read
function postFx(ctx, w, h, stepLevels) { if (fid >= 3) return;
  const id = ctx.getImageData(0, 0, w, h), d = id.data;
  if (fid === 2) { if (!q16) { q16 = new Uint8Array(32768); for (let i = 0; i < 32768; i++) q16[i] = near16(((i >> 10) & 31) * 8.2, ((i >> 5) & 31) * 8.2, (i & 31) * 8.2); }
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) { const t = BAYER[(y & 3) * 4 + (x & 3)] * 18, cl = v => Math.max(0, Math.min(255, v + t)) >> 3;
      const c = P16[q16[(cl(d[k]) << 10) | (cl(d[k + 1]) << 5) | cl(d[k + 2])]]; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; }
  } else { const hist = new Uint32Array(256), L = new Uint8Array(w * h);
    for (let i = 0, k = 0; i < w * h; i++, k += 4) { const l = (d[k] * 54 + d[k + 1] * 183 + d[k + 2] * 19) >> 8; L[i] = l; hist[l]++; }
    let lo = 0, hi = 255, acc = 0; const n = w * h; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc < n * 0.02) lo = i; if (acc < n * 0.985) hi = i; }
    if (stepLevels) { lv.lo += (lo - lv.lo) * 0.15; lv.hi += (Math.max(hi, lo + 40) - lv.hi) * 0.15; } const a = lv.lo, sp = Math.max(40, lv.hi - a);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const k = i * 4, t = Math.max(0, Math.min(1, 0.5 + ((L[i] - a) / sp - 0.5) * (fid ? 1.2 : 1.35))), b = BAYER[(y & 3) * 4 + (x & 3)];
      if (fid === 0) { const v = t + b > 0.5 ? 255 : 0; d[k] = d[k + 1] = d[k + 2] = v; }
      else { const c = SEPIA[Math.max(0, Math.min(3, Math.round(t * 3 + b)))]; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; } } }
  ctx.putImageData(id, 0, 0); }
/* Rich: soft bloom from the lit layer, a smooth haze at the horizon, a shadow under the horse, a light vignette */
const bloomCache = {};
function bloomFor(key, glow) { if (bloomCache[key]) return bloomCache[key]; const w = glow.width, h = glow.height, src = glow.getContext('2d').getImageData(0, 0, w, h).data,
    cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), out = c.createImageData(w, h), o = out.data, R5 = 5;
  const tmp = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, g = 0, b = 0, a = 0; for (let q = -R5; q <= R5; q++) { const k = (y * w + ((x + q + w) % w)) * 4, al = src[k + 3] / 255; r += src[k] * al; g += src[k + 1] * al; b += src[k + 2] * al; a += al; }
    const k = (y * w + x) * 4; tmp[k] = r; tmp[k + 1] = g; tmp[k + 2] = b; tmp[k + 3] = a; }
  const N = (2 * R5 + 1) ** 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, g = 0, b = 0, a = 0; for (let q = -R5; q <= R5; q++) { const yy = y + q; if (yy < 0 || yy >= h) continue; const k = (yy * w + x) * 4; r += tmp[k]; g += tmp[k + 1]; b += tmp[k + 2]; a += tmp[k + 3]; }
    const k = (y * w + x) * 4; if (a > 0.01) { o[k] = r / a; o[k + 1] = g / a; o[k + 2] = b / a; o[k + 3] = Math.min(255, a / N * 255 * 2.2); } }
  c.putImageData(out, 0, 0); return bloomCache[key] = cv; }
function haze(T, cam) { const c = T.fog || T.bands[7]; bx.fillStyle = rgb(c);
  for (let y = HOR - 46; y < HOR + 22; y++) { const u = 1 - Math.abs(y - HOR + 4) / 34; if (u <= 0) continue; bx.globalAlpha = u * u * (T.night ? 0.12 : 0.2); bx.fillRect(0, y, W, 1); } bx.globalAlpha = 1; }
function halo(T) { const s = T.sun || T.moon; if (!s) return; const [x, y, r] = s, op = bx.globalCompositeOperation; bx.globalCompositeOperation = 'lighter'; bx.fillStyle = rgb(T.sun ? [255, 214, 150] : [150, 170, 220]);
  for (const [rr, a] of [[r + 16, 0.04], [r + 10, 0.05], [r + 5, 0.06]]) { bx.globalAlpha = a; for (let dy = -rr; dy <= rr; dy++) { const w = Math.round(Math.sqrt(rr * rr - dy * dy)); bx.fillRect(x - w, y + dy, w * 2, 1); } }
  bx.globalAlpha = 1; bx.globalCompositeOperation = op; }
function contactShadow(hx, T, rw = 26) { bx.fillStyle = rgb(T.night ? [4, 6, 14] : [40, 22, 18]); const cx = hx + (rw === 26 ? 34 : 0);
  for (let dy = -2; dy <= 2; dy++) { const w = Math.round(rw * Math.sqrt(1 - (dy / 3) ** 2)); bx.globalAlpha = (T.night ? 0.25 : 0.3) * (1 - Math.abs(dy) / 3); bx.fillRect(cx - w, GROUND + 1 + dy, w * 2, 1); } bx.globalAlpha = 1; }
function vignette() { bx.fillStyle = 'rgb(20,10,12)'; for (let i = 0; i < 14; i++) { bx.globalAlpha = 0.11 * (1 - i / 14) ** 2; bx.fillRect(0, i, W, 1); bx.fillRect(0, H - 1 - i, W, 1); bx.fillRect(i, 0, 1, H); bx.fillRect(W - 1 - i, 0, 1, H); } bx.globalAlpha = 1; }
/* ---- v26: colour grade for the scenery. Sky, land, buildings and fires go through it; the hero, clankers, drones, kyber and shots keep their own colours so they pop ---- */
const GRK = ['hue', 'bri', 'sat', 'earth', 'con', 'depth', 'tint', 'vig'];
const GRS = { hue: { label: 'Hue', min: -180, max: 180, step: 1 }, bri: { label: 'Brightness', min: -60, max: 40, step: 1 }, sat: { label: 'Intensity', min: 0, max: 200, step: 5 },
  earth: { label: 'Browns', min: 0, max: 150, step: 5 }, con: { label: 'Contrast', min: -40, max: 60, step: 1 }, depth: { label: 'Depth haze', min: 0, max: 100, step: 5 },
  tint: { label: 'Ash to rust', min: -100, max: 100, step: 5 }, vig: { label: 'Dark edges', min: 0, max: 100, step: 5 } };
const LOOKS = {
  apoc: { name: 'Apocalypse', hue: 0, bri: -18, sat: 75, earth: 55, con: 22, depth: 45, tint: -25, vig: 55 },
  ash: { name: 'Ash fall', hue: 0, bri: -12, sat: 45, earth: 40, con: 14, depth: 70, tint: -55, vig: 45 },
  rust: { name: 'Rust storm', hue: -6, bri: -10, sat: 90, earth: 80, con: 20, depth: 40, tint: 45, vig: 50 },
  toxic: { name: 'Toxic dusk', hue: 28, bri: -22, sat: 85, earth: 60, con: 26, depth: 35, tint: -10, vig: 60 },
  classic: { name: 'Classic (no grade)', hue: 0, bri: 0, sat: 100, earth: 100, con: 0, depth: 0, tint: 0, vig: 0 } };
const GR = { look: 'apoc', ...LOOKS.apoc };
try { const s = JSON.parse(localStorage.getItem('saddle-grade') || '{}'); if (s.look === 'custom' || LOOKS[s.look]) GR.look = s.look; for (const k of GRK) if (typeof s[k] === 'number' && s[k] >= GRS[k].min && s[k] <= GRS[k].max) GR[k] = s[k]; } catch (e) {}
const saveGrade = () => { try { localStorage.setItem('saddle-grade', JSON.stringify(GR)); } catch (e) {} };
const gradeOff = () => GR.hue === 0 && GR.bri === 0 && GR.sat === 100 && GR.earth === 100 && GR.con === 0 && GR.tint === 0;
let gLut = null, gKey = '';
const grKey = () => GRK.slice(0, 7).filter(k => k !== 'depth').map(k => GR[k]).join(',');
function gradePx(r, g, b) {   // 0..255 in, 0..255 out
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let l = (mx + mn) / 2, s = 0, h = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  const brown = Math.max(0, 1 - Math.abs(h - 30) / 28) * (l < 0.78 ? 1 : 0);   // oranges, tans and browns
  s *= GR.sat / 100; s *= 1 + (GR.earth / 100 - 1) * brown; s = Math.max(0, Math.min(1, s)); h = ((h + GR.hue) % 360 + 360) % 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, hk = h / 360;
  const ch = t => { t = (t % 1 + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  let o = s === 0 ? [l, l, l] : [ch(hk + 1 / 3), ch(hk), ch(hk - 1 / 3)];
  const lum = o[0] * 0.3 + o[1] * 0.59 + o[2] * 0.11, tc = GR.tint < 0 ? [0.78, 0.86, 0.84] : [1.25, 0.72, 0.45], tk = Math.abs(GR.tint) / 100 * 0.45;
  o = o.map((v, i) => v + (lum * tc[i] - v) * tk);
  const bm = 1 + GR.bri / 100, cm = 1 + GR.con / 100;
  return o.map(v => Math.max(0, Math.min(255, Math.round(((v * bm - 0.5) * cm + 0.5) * 255)))); }
let gT = -1e9;
function gradeLut() { const k = grKey(); if (gLut && (gKey === k || performance.now() - gT < 160)) return gLut; gKey = k; gLut = new Uint8Array(64 * 64 * 64 * 3);   // while a slider drags, rebuild at most a few times a second
  for (let r = 0, n = 0; r < 64; r++) for (let g = 0; g < 64; g++) for (let b = 0; b < 64; b++, n += 3) { const o = gradePx(r * 4.05, g * 4.05, b * 4.05); gLut[n] = o[0]; gLut[n + 1] = o[1]; gLut[n + 2] = o[2]; }
  gradeCache = new WeakMap(); gT = performance.now(); return gLut; }
function gradeData(d) { const L = gradeLut(); for (let k = 0; k < d.length; k += 4) { if (!d[k + 3]) continue; const n = (((d[k] >> 2) << 12) | ((d[k + 1] >> 2) << 6) | (d[k + 2] >> 2)) * 3; d[k] = L[n]; d[k + 1] = L[n + 1]; d[k + 2] = L[n + 2]; } }
function gradeBack() { if (gradeOff()) return; const id = bx.getImageData(0, 0, W, H); gradeData(id.data); bx.putImageData(id, 0, 0); }
let gradeCache = new WeakMap();
function graded(cv) { if (gradeOff()) return cv; gradeLut(); let g = gradeCache.get(cv); if (g) return g; g = document.createElement('canvas'); g.width = cv.width; g.height = cv.height;
  const c = g.getContext('2d'); c.drawImage(cv, 0, 0); const id = c.getImageData(0, 0, g.width, g.height); gradeData(id.data); c.putImageData(id, 0, 0); gradeCache.set(cv, g); return g; }
function depthHaze(T) { if (!GR.depth) return; const c = T.night ? [18, 20, 30] : GR.tint > 0 ? [96, 62, 44] : [70, 70, 68]; bx.fillStyle = rgb(c);
  for (let y = 0; y < HOR + 14; y++) { const u = y < HOR - 30 ? 0.55 : 1 - Math.abs(y - HOR + 8) / 40; if (u <= 0) continue; bx.globalAlpha = Math.min(1, u) * GR.depth / 100 * 0.42; bx.fillRect(0, y, W, 1); } bx.globalAlpha = 1; }
function gradeVignette() { if (!GR.vig) return; bx.fillStyle = 'rgb(8,5,7)'; const n = 30, a = GR.vig / 100 * 0.17;
  for (let i = 0; i < n; i++) { bx.globalAlpha = a * (1 - i / n) ** 2; bx.fillRect(0, i, W, 1); bx.fillRect(0, H - 1 - i, W, 1); bx.fillRect(i, 0, 1, H); bx.fillRect(W - 1 - i, 0, 1, H); } bx.globalAlpha = 1; }
/* small life that moves on its own clock: birds, a rider far off, chimney and engine smoke */
function puffs(x0, y0, n, rate, drift, rise, col, seed) { bx.fillStyle = col;
  for (let i = 0; i < n; i++) { const a = ((S.clock * rate + i / n) % 1), x = x0 + a * drift + Math.sin(a * 6 + i * seed) * 2, y = y0 - a * rise, s = 2 + Math.floor(a * 3);
    bx.globalAlpha = 0.7 * (1 - a); bx.fillRect(Math.round(x), Math.round(y), s, s); } bx.globalAlpha = 1; }
function drawLife(T, cam) { const L = lifeFor(E.tod), rain = E.wx === 'rain';
  if (E.tod !== 'night' && !rain) { const flap = Math.floor(S.clock * (E.place === 'snow' ? 8 : 4)) % 3;
    if (E.place === 'snow') for (let i = 0; i < 4; i++) { const x = ((S.clock * 22 + i * 37 - cam * 0.3) % (W + 160) + W + 160) % (W + 160) - 60, y = 40 + i * 6 + Math.sin(S.clock * 2 + i) * 3; bx.drawImage(L.bird[(flap + i) % 3], Math.round(x), Math.round(y)); }
    else for (let i = 0; i < 3; i++) { const ox = ((520 - cam * 0.3) % 900 + 900) % 900 - 260, a = S.clock * 0.45 + i * 2.1, x = ox + Math.cos(a) * (22 + i * 6), y = 44 + i * 5 + Math.sin(a) * 9;
      bx.drawImage(L.bird[Math.sin(a * 3 + i) > 0.5 ? flap : 1], Math.round(x), Math.round(y)); } }
  if (E.place !== 'snow' || !rain) { const rx = ((S.clock * 9 - cam * 0.7 + 300) % TW + TW) % TW - 40; if (rx < W + 10) bx.drawImage(L.rider[Math.floor(S.clock * 6) % 2], Math.round(rx), HOR + 7); } }
const trainCache = {};
const trainFor = tod => trainCache[tod] || (trainCache[tod] = trainCanvas(TOD[tod]));
let last = performance.now();
/* the browser's first frame time can come out a hair earlier than 'last', so dt is kept between 0 and 0.05; one bad frame never stops the loop */
let loopErr = 0;
function loop(now) { requestAnimationFrame(loop); const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = Math.max(last, now);
  try { if (B.mode === 'build') { if (S.playing) stepBuild(dt); drawBuild(); drawMini(); } else { if (S.playing) step(dt * S.speed); draw(); } }
  catch (e) { if (loopErr++ < 3) console.error(e); } }


/* ---- Builder: the hero on foot, centred in a 3x close-up of the current place, in the look being built ---- */
const LK = { ...LOOK0 };
try { const s = JSON.parse(localStorage.getItem('saddle-look') || '{}');
  for (const q of SLOTS) { if (q.kinds && q.kinds.some(o => o[0] === s[q.k])) LK[q.k] = s[q.k]; if (q.cols && q.cols.includes(s[q.k + 'C'])) LK[q.k + 'C'] = s[q.k + 'C']; } } catch (e) {}
LK.gun = RD.wpn;
let lkKey = lookKey(LK); applyLook(LK);
const saveLook = () => { try { localStorage.setItem('saddle-look', JSON.stringify(LK)); } catch (e) {} };
const STANCES = [['relaxed', 'Hand by the holster'], ['drawn', 'Weapon drawn'], ['raised', 'Weapon raised']];
const B = { mode: 'ride', stance: 'relaxed', t: 0, fire: null, smoke: [], bolts: [], glow: 0, shake: 0, kit: kitNew(), anchor: null };
try { if (localStorage.getItem('saddle-mode') === 'build') B.mode = 'build'; const st = localStorage.getItem('saddle-stance'); if (STANCES.some(o => o[0] === st)) B.stance = st; } catch (e) {}
const BW = 128, BH = 72, BX = 196, BCX = BX - 58, BCY = GROUND + 8 - BH;
const BCAM = { town: 40, desert: 300, canyon: 700, rail: 110, snow: 60, doom: 860, bog: 380, ruins: 40 };
const HXB = BX - 13 - SG.px, HYB = GROUND - 1 - (SG.foot + RT);
const standCache = new Map();
function standFor(o, T) {
  const k = [E.tod, lkKey, o.aim === null ? 'n' : o.aim, o.wpn, o.flash ? 1 : 0, o.empty ? 1 : 0, o.fl, o.sw, o.wind ? 1 : 0, o.step ? o.step.ph + ':' + o.step.run : '', o.jump ? 'j' : '', o.board ? 'b' : '', o.lean != null ? o.lean : '', o.tr != null ? o.tr : '', o.crouch || ''].join('|'); let f = standCache.get(k); if (f) return f;
  if (standCache.size > 400) standCache.clear();
  const { rows, muzzle } = (o.board ? boarder : stander)({ ...o, look: LK }), SH = rows.length, cv = document.createElement('canvas'); cv.width = SG.w; cv.height = SH;
  const cx = cv.getContext('2d'), id = cx.createImageData(SG.w, SH), d = id.data, t = T.tint, hot = o.wpn === 'blast' ? 'lc' : o.wpn === 'tesla' ? '-/' : 'wyor';
  for (let y = 0; y < SH; y++) for (let x = 0; x < SG.w; x++) { const ch = rows[y][x]; if (ch === '.') continue; const i = (y * SG.w + x) * 4;
    let c = (o.flash && hot.includes(ch) && muzzle && Math.abs(x - muzzle[0]) < 7 && Math.abs(y - muzzle[1]) < 7) || GLOW.includes(ch) ? RGB[ch] : RGB[ch].map((n, j) => n * t[j]);
    if (T.rim && ch === 'k' && y < SG.h - 3) { const nx = rows[y][x + T.rim.side]; if (nx === undefined || nx === '.') c = T.rim.c; }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  cx.putImageData(id, 0, 0); f = { cv, muzzle }; standCache.set(k, f); return f;
}
/* v24: the thrusters' wash under the board: two green columns down to the ground, flickering */
function boardGlow(c, bx0, by0, gy, night) { const f = 0.75 + 0.25 * Math.sin(S.clock * 31) * Math.sin(S.clock * 17);
  for (const [px, py] of HB.pods) { const x = Math.round(bx0 + px), y0 = by0 + py + 1, n = Math.max(1, gy - y0);
    for (let j = 0; j < n; j++) { const a = (1 - j / (n + 1)) * f * (night ? 0.5 : 0.3), w = 2 + Math.floor(j / 2); c.globalAlpha = a; c.fillStyle = rgb(j < 2 ? RGB['0'] : RGB.K); c.fillRect(x - w, y0 + j, w * 2, 1); } }
  c.globalAlpha = 1; }
const HBT = RT + SG.foot + 1 - HB.top;   // where the board's grid starts in the hero's
/* v18: the hero on foot. One frame of the stride: the gun comes out to fire or while you aim, and is holstered otherwise so both arms swing */
function footFrame(p, T) {
  if (onBoard()) { const fg = gaitOf(S.v.gait), i = Math.floor(S.ph * FN) % FN, gun = p.hands === 'gun' && (!!S.fire || aimOn());   // v24: on the board he holds his stance; only the coat and bandana move
    const f = standFor({ wpn: p.wpn || RD.wpn, aim: gun ? p.aim : null, flash: gun && !!p.flash, empty: !!p.empty, ...footBits(i / FN, 1.2), wind: true, board: true, lean: fg.lean, tr: fg.tr, crouch: fg.crouch }, T), oy = FH - 50;
    return { cv: f.cv, dx: 13 - SG.px, oy, board: HBT, muzzle: f.muzzle ? [f.muzzle[0], f.muzzle[1] + oy] : null }; }
  const fg = gaitOf(S.v.gait), i = Math.floor(S.ph * FN) % FN, gun = p.hands === 'gun' && (!!S.fire || aimOn()), wx = E.wx !== 'clear' || E.place === 'doom' || E.place === 'ruins';
  const J = !!S.jump, o = { wpn: p.wpn || RD.wpn, aim: gun ? p.aim : null, flash: gun && !!p.flash, empty: !!p.empty, ...footBits(J ? 0.3 : i / FN, J ? 2 : fg.run), wind: wx || J, step: J ? { ph: 0.3, run: 2 } : { ph: i / FN, run: fg.run }, jump: J };
  const f = standFor(o, T), oy = FH - 50;   // v19: the stride's own hips and flight do the bob
  return { cv: f.cv, dx: 13 - SG.px, oy, muzzle: f.muzzle ? [f.muzzle[0], f.muzzle[1] + oy] : null };
}
/* the idle: coat sways, the bandana flutters; the stance or a volley sets the gun arm */
function standPose() {
  const i = Math.floor(B.t * 5) % 8, fl = [0, 0, 1, 1, 0, 0, -1, -1][i], sw = [0, 0.3, 0.6, 0.8, 0.6, 0.3, 0, 0][i];
  let aim = B.stance === 'relaxed' ? null : B.stance === 'raised' ? 70 : 0, flash = false, empty = false;
  const f = B.fire;
  if (f && SWING[f.wpn]) { const sw = swingAt(f.wpn, f.t, aim === null ? 0 : aim); empty = sw.empty; aim = aim === null && (f.t < 0.1 || f.t > FIRE[f.wpn].end - 0.08) ? null : sw.aim; }
  else if (f) { const W5 = FIRE[f.wpn]; let kick = 0; for (const ts of W5.shots) if (f.t >= ts) { kick += W5.kick * Math.exp(-(f.t - ts) * 12); if (f.t - ts < 0.07) flash = true; }
    if (aim === null) aim = f.t < 0.12 ? null : 0; if (aim !== null) aim = Math.round((aim + kick * 0.6) / 3) * 3; }
  return { wpn: LK.gun, aim, flash, empty, fl, sw, wind: E.wx !== 'clear' || E.place === 'doom' || E.place === 'ruins' };
}
function bFire() { if (!B.fire) B.fire = { t: 0, n: 0, wpn: LK.gun }; if (!S.playing) { S.playing = true; syncPlay(); } }
function stepBuild(dt) {
  S.clock += dt; B.t += dt; S.cam = BCAM[E.place] || 0;
  if (E.place === 'doom') stepDoom(dt, S.cam); stepWeather(dt, 0);
  const f = B.fire;
  if (f) { const W5 = FIRE[f.wpn]; f.t += dt;
    while (f.n < W5.shots.length && f.t >= W5.shots[f.n]) { f.n++;
      if (SWING[f.wpn]) { const p = standPose(), th = (p.aim || 0) * Math.PI / 180; if (f.wpn === 'whip') lashCrack(B.kit, [Math.cos(th), -Math.sin(th)], 0); else if (f.wpn === 'blade') { slashArc(B.kit, B.muzzle, p.aim || 0, 0); B.glow = 0.08; } else throwNade(B.kit, B.muzzle, [Math.cos(0.65), -Math.sin(0.65)], 62, 0); continue; }
      B.glow = f.wpn === 'shot' ? 0.14 : 0.09;
      const p = standPose(), F = standFor(p, TOD[E.tod]); if (F.muzzle) { const mx = HXB + F.muzzle[0], my = HYB + F.muzzle[1], th = (p.aim || 0) * Math.PI / 180, dx = Math.cos(th), dy = -Math.sin(th);
        if (f.wpn === 'tesla') { zapArc(B.kit, [mx, my], [dx, dy], rnd(45, 62), 0, GROUND + 2); continue; }
        if (f.wpn === 'blast') B.bolts.push({ x: mx, y: my, vx: dx * 160, vy: dy * 160, age: 0 });
        else if (f.wpn === 'shot') { B.shake = 0.14; for (let k = 0; k < 6; k++) { const a = rnd(-0.25, 0.25); B.bolts.push({ x: mx, y: my, vx: (dx * Math.cos(a) - dy * Math.sin(a)) * 260, vy: (dx * Math.sin(a) + dy * Math.cos(a)) * 260, age: 0.5, pellet: true }); } }
        const n = f.wpn === 'shot' ? 12 : f.wpn === 'blast' ? 4 : 6; for (let k = 0; k < n; k++) B.smoke.push({ x: mx + rnd(-1, 1), y: my + rnd(-1, 1), vx: rnd(-6, 12), vy: rnd(-16, -5), age: 0, life: rnd(0.6, 1.2), s: k < 2 ? 2 : 1, c: f.wpn === 'blast' ? rgb(RGB.l) : null }); } }
    if (f.t > W5.end) B.fire = null; }
  B.glow = Math.max(0, B.glow - dt); B.shake = Math.max(0, B.shake - dt);
  kitStep(B.kit, dt, B.anchor, GROUND - 1, () => { B.shake = Math.max(B.shake, 0.22); });
  for (const p of B.smoke) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; } B.smoke = B.smoke.filter(p => p.age < p.life);
  for (const b of B.bolts) { b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; } B.bolts = B.bolts.filter(b => b.age < 0.9 && b.x < BCX + BW + 20 && b.y > BCY - 20);
}
function drawBuild() {
  const sc = sceneFor(E.place, E.tod), T = sc.T, cam = BCAM[E.place] || 0;
  bx.drawImage(sc.sky, 0, 0); if (fid === 4) halo(T);
  if (E.wx === 'rain') tile(cloudsFor(E.tod), 0.08, cam + S.clock * 30);
  tile(sc.far, 0.2, cam); tile(sc.mesas, 0.42, cam); depthHaze(T); if (fid === 4) haze(T, cam); tile(sc.flats, 0.7, cam);
  if (E.place === 'doom') drawDoomBack(T, cam); else if (E.place === 'bog') drawBogBack(T, cam); else if (E.place === 'ruins') drawRuinBack(T, cam);
  tile(sc.play, 1, cam); tile(sc.glow, 1, cam); if (E.place === 'doom') drawDoomFires(cam); else if (E.place === 'ruins') drawRuinFires(cam);
  gradeBack();   // v26: the same colour grade in the wardrobe
  /* a light veil and a pool of shade so the hero stands out from the set behind him */
  bx.fillStyle = rgb(T.fog || T.bands[7]); bx.globalAlpha = T.night ? 0.3 : 0.26; bx.fillRect(BCX, BCY, BW, GROUND - BCY - 2); bx.globalAlpha = 1;
  bx.fillStyle = rgb(T.night ? [4, 6, 14] : [40, 22, 18]);
  for (let dy = -2; dy <= 2; dy++) { const w = Math.round(13 * Math.sqrt(1 - (dy / 3) ** 2)); bx.globalAlpha = 0.32 * (1 - Math.abs(dy) / 3); bx.fillRect(HXB + 13 - w, GROUND + dy, w * 2, 1); } bx.globalAlpha = 1;
  const p = standPose(), F = standFor(p, T);
  if (B.glow > 0 && F.muzzle) { bx.globalAlpha = T.night ? 0.22 : 0.12; bx.fillStyle = rgb(LK.gun === 'blast' ? RGB.l : LK.gun === 'tesla' ? RGB['-'] : LK.gun === 'blade' ? RGB['_'] : R.FIRE[9]); const gx = HXB + F.muzzle[0], gy = HYB + F.muzzle[1];
    for (const r of [11, 7, 4]) for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(gx - w), Math.round(gy + dy), w * 2, 1); } bx.globalAlpha = 1; }
  bx.drawImage(F.cv, HXB, HYB);
  B.muzzle = F.muzzle ? [HXB + F.muzzle[0], HYB + F.muzzle[1]] : null; B.anchor = p.wpn === 'whip' && p.aim !== null ? B.muzzle : null;
  drawKit(B.kit, 0);
  const sm = rgb(tinted(R.STEEL[5]));
  for (const q of B.smoke) { bx.globalAlpha = 0.7 * (1 - q.age / q.life); bx.fillStyle = q.c || sm; bx.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); }
  for (const b of B.bolts) { bx.globalAlpha = 1 - b.age / 0.9; if (b.pellet) { bx.fillStyle = rgb(RGB.w); bx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); continue; }
    const sp = Math.hypot(b.vx, b.vy), ux = b.vx / sp, uy = b.vy / sp; for (let i = 0; i < 7; i++) { bx.fillStyle = rgb(i < 2 ? RGB.c : i < 4 ? RGB.l : RGB.t); bx.fillRect(Math.round(b.x - ux * i), Math.round(b.y - uy * i), 1, 1); } }
  bx.globalAlpha = 1;
  if (E.place === 'doom') drawDoomAir(); else if (E.place === 'bog') drawBogAir(cam); else if (E.place === 'ruins') drawRuinAir(T);
  drawWeather(T);
  if (fid === 4) { bx.fillStyle = 'rgb(20,10,12)'; for (let i = 0; i < 6; i++) { bx.globalAlpha = 0.12 * (1 - i / 6) ** 2; bx.fillRect(BCX, BCY + i, BW, 1); bx.fillRect(BCX, BCY + BH - 1 - i, BW, 1); bx.fillRect(BCX + i, BCY, 1, BH); bx.fillRect(BCX + BW - 1 - i, BCY, 1, BH); } bx.globalAlpha = 1; }
  sx.clearRect(0, 0, W, H);
  const sh = B.shake > 0 ? Math.round(rnd(-1, 1)) : 0;
  sx.drawImage(buf, BCX + sh, BCY, BW, BH, 0, 0, W, H);
  postFx(sx, W, H, true);
}

/* ---- UI: the picture stays docked at the top; controls sit in tabs under it, choices as dropdowns ---- */
const $ = id => document.getElementById(id);
const sel = (id, label, opts, val) => `<label class="f"><span>${label}</span><select id="${id}">${opts.map(([v, n]) => `<option value="${v}"${v === val ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
const rng = (id, o) => `<label class="f sl"><span>${o.label}</span><input type="range" id="${id}" min="${o.min}" max="${o.max}" step="${o.step}"><output id="o-${id}"></output></label>`;
const HANDS = [['one', 'One on reins'], ['both', 'Both on reins'], ['gun', 'Weapon out']];
const SPEEDS = [['0.25', '¼×'], ['0.5', '½×'], ['1', '1×'], ['2', '2×']];
$('pane-ride').innerHTML = sel('r-mount', 'Hero', RIDE.mount.opts, RD.mount) + sel('r-gait', 'Gait', RIDE.gait.opts, RD.gait) + sel('r-cam', 'Camera', RIDE.cam.opts, RD.cam) + sel('r-frame', 'Framing', [['0', 'Wide'], ['1', 'Close 2×']], '0') + sel('r-speed', 'Speed', SPEEDS, '2');
$('pane-horse').innerHTML = sel('r-rig', 'Rig', RIDE.rig.opts, RD.rig) + sel('r-coat', 'Coat', RIDE.coat.opts, RD.coat) + `<button type="button" class="go wide" id="rear2">Rear up</button><button type="button" class="go wide" id="gfire2" hidden>Gatling ×14</button>`;
$('pane-rider').innerHTML = sel('p-hands', 'Hands', HANDS, PS.hands) + rng('p-handH', POSE.handH) + rng('p-lean', POSE.lean) + rng('p-rise', POSE.rise) + `<button type="button" class="wide" id="preset">Reset pose</button>`;
$('pane-gun').innerHTML = sel('r-wpn', 'Weapon', RIDE.wpn.opts, RD.wpn) + rng('p-aim', POSE.aim) + `<button type="button" class="go wide" id="fire2">Fire</button>`;
$('pane-scene').innerHTML = Object.entries(ENV).map(([k, g]) => sel('e-' + k, g.label, g.opts, E[k])).join('') + rng('fid', { label: 'Fidelity', min: 0, max: 4, step: 1 })
  + `<h3 class="px grh" id="g-h">Colour</h3><p class="grnote">The scenery only. The hero, clankers, drones and kyber keep their own colours.</p>` + sel('g-look', 'Look', [...Object.entries(LOOKS).map(([k, L]) => [k, L.name]), ['custom', 'Custom']], GR.look)
  + GRK.map(k => rng('g-' + k, GRS[k])).join('') + `<button type="button" class="wide" id="g-reset">Back to Apocalypse</button>`;
/* tabs: arrow keys move between them, as tabs should */
const tabs = [...document.querySelectorAll('#ptabs [role=tab]')];
function showTab(t, focus) { for (const b of tabs) { const on = b === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = !on; }
  if (focus) t.focus(); try { localStorage.setItem('saddle-tab', t.id); } catch (e) {} }
$('ptabs').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) showTab(b); });
$('ptabs').addEventListener('keydown', e => { const i = tabs.indexOf(document.activeElement); if (i < 0) return;
  const nx = e.key === 'ArrowRight' || e.key === 'ArrowDown', pv = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
  const j = nx ? (i + 1) % tabs.length : pv ? (i + tabs.length - 1) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
  if (j >= 0) { e.preventDefault(); e.stopPropagation(); showTab(tabs[j], true); } });
showTab(tabs.find(b => { try { return b.id === localStorage.getItem('saddle-tab'); } catch (e) { return false; } }) || tabs[0]);

function setRide(k, val) { if (k === 'wpn' && RD.wpn !== val) sfx('ui_swap');   // v26.11
  RD[k] = val; saveRide(); if (k === 'wpn' && LK.gun !== val) { LK.gun = val; saveLook(); standCache.clear(); if (B.mode === 'build') renderBuilder(); } const keep = S.x; S.v = rideV(); if (k === 'rig' || k === 'mount') { S.gfire = null; S.rear = null; } if (k === 'cam' || k === 'gait' || ((k === 'rig' || k === 'mount') && RD.cam === 'static')) reset(); else S.x = keep; syncAll(); drawStrip(); }
for (const k in RIDE) $('r-' + k).addEventListener('change', e => setRide(k, e.target.value));
$('r-frame').addEventListener('change', e => { S.close = e.target.value === '1'; syncAll(); });
$('r-speed').addEventListener('change', e => { S.speed = +e.target.value; });
function setEnv(k, val) { E[k] = val; saveEnv(); $('e-' + k).value = val;
  if (k === 'wx') { seedWeather(); S.flash = 0; S.bolt = 1.5; } if (k !== 'wx') S.tw = []; drawStrip(); }
for (const k in ENV) $('e-' + k).addEventListener('change', e => setEnv(k, e.target.value));
/* v26: the colour controls */
const grFmt = (k, v) => k === 'hue' ? (v > 0 ? '+' : '') + v + '°' : k === 'sat' || k === 'earth' ? v + '%' : k === 'tint' ? (v < 0 ? 'ash ' + -v : v > 0 ? 'rust ' + v : 'none') : k === 'bri' || k === 'con' ? (v > 0 ? '+' : '') + v : String(v);
function syncGrade() { $('g-look').value = GR.look; for (const k of GRK) { const el = $('g-' + k); el.value = GR[k]; $('o-g-' + k).textContent = grFmt(k, GR[k]); el.setAttribute('aria-valuetext', grFmt(k, GR[k])); } }
function setGradeLook(k) { gT = -1e9; if (!LOOKS[k]) { GR.look = 'custom'; } else { Object.assign(GR, LOOKS[k]); delete GR.name; GR.look = k; } saveGrade(); syncGrade(); }
$('g-look').addEventListener('change', e => setGradeLook(e.target.value));
for (const k of GRK) $('g-' + k).addEventListener('input', e => { GR[k] = +e.target.value; GR.look = 'custom'; saveGrade(); syncGrade(); });
$('g-reset').onclick = () => { setGradeLook('apoc'); toast('Look: Apocalypse'); };
delete GR.name; syncGrade();
const fidEl = $('fid'), fidOut = $('o-fid');
function setFid(v, quiet) { fid = Math.max(0, Math.min(4, v)); fidEl.value = fid; fidOut.textContent = FID[fid]; fidEl.setAttribute('aria-valuetext', FID[fid]); if (!quiet) { saveEnv(); drawStrip(); } }
fidEl.addEventListener('input', e => setFid(+e.target.value));
const fmt = (k, v) => k === 'aim' ? `${v}°` + (v >= 60 ? ' up' : v <= -10 ? ' down' : '') : k === 'lean' ? (v > 0 ? `${v} fwd` : v < 0 ? `${-v} back` : 'upright') : k === 'rise' ? (v ? `${v}px` : 'seated') : (v > 0 ? `${v} lower` : v < 0 ? `${-v} higher` : 'middle');
function savePose() { const o = { hands: PS.hands }; for (const k in POSE) o[k] = PS[k]; try { localStorage.setItem('saddle-pose', JSON.stringify(o)); } catch (e) {} drawStrip(); }
$('p-hands').addEventListener('change', e => { PS.hands = e.target.value; syncAll(); savePose(); });
for (const k in POSE) $('p-' + k).addEventListener('input', e => { PS[k] = +e.target.value; syncAll(); savePose(); });
$('preset').onclick = () => { for (const k in POSE) PS[k] = POSE[k].def; PS.hands = 'gun'; syncAll(); savePose(); };
for (const id of ['fire', 'fire2']) $(id).onclick = fire;
for (const id of ['rear', 'rear2']) $(id).onclick = rearUp; if ($('jump')) $('jump').onclick = jump; if ($('board')) $('board').onclick = toggleBoard;
for (const id of ['gfire', 'gfire2']) $(id).onclick = gunFire;
/* what's showing, in one line over the controls */
function syncAll() { for (const k in RIDE) $('r-' + k).value = RD[k]; $('r-frame').value = S.close ? '1' : '0'; $('p-hands').value = PS.hands;
  for (const k in POSE) { $('p-' + k).value = PS[k]; $('o-p-' + k).textContent = fmt(k, PS[k]); }
  $('p-aim').disabled = PS.hands !== 'gun';
  { const gs = $('r-gait'), lb = gs.closest && gs.closest('label'); for (const o of Array.from(gs.options || [])) o.textContent = gaitName(o.value); if (lb) lb.querySelector('span').textContent = onFoot() ? 'Pace' : 'Gait'; }
  { const rg = isRig(), bm = B.mode === 'build'; $('rear').hidden = bm || rg || onFoot(); if ($('jump')) $('jump').hidden = bm || rg; if ($('board')) { $('board').hidden = bm; $('board').setAttribute('aria-pressed', onBoard()); } $('rear2').hidden = rg || onFoot(); $('gfire').hidden = bm || !rg; $('gfire2').hidden = !rg; if (rg) $('gfire').textContent = $('gfire2').textContent = GUNS[RD.rig].label; }
  $('fire').textContent = { shot: 'Fire ×2', blast: 'Fire ×5', whip: 'Crack ×2', nade: 'Throw ×2', tesla: 'Zap ×4', blade: 'Slash ×2' }[RD.wpn] || 'Fire ×3'; $('fire2').textContent = $('fire').textContent;
  if (B.mode === 'build') { const o = OUTFITS.find(([, , l]) => lookKey(l) === lkKey && l.gun === LK.gun); $('now').textContent = `${o ? o[1] : 'Your own outfit'} · ${kindName('hat', LK.hat).toLowerCase()} · ${WEAPONS[LK.gun].toLowerCase()}`; return; }
  $('now').textContent = `${onBoard() ? 'Hover board · ' : onFoot() ? 'On foot · ' : isRig() ? RIGS[RD.rig] + ' · ' : ''}${gaitName(RD.gait)}${onFoot() ? '' : ' · ' + RIDE.coat.opts.find(o => o[0] === RD.coat)[1].toLowerCase()} · ${onFoot() ? WEAPONS[RD.wpn].toLowerCase() + ' holstered till you aim' : PS.hands === 'gun' ? WEAPONS[RD.wpn].toLowerCase() + ' out' : HANDS.find(h => h[0] === PS.hands)[1].toLowerCase()}`; }
const playBtn = $('play');
const syncPlay = () => { playBtn.textContent = S.playing ? 'Pause' : 'Play'; playBtn.setAttribute('aria-pressed', !S.playing); };
playBtn.onclick = () => { S.playing = !S.playing; syncPlay(); };
const strip = $('strip'), stripWrap = $('stripwrap'), frBtn = $('frames');
frBtn.onclick = () => { const on = stripWrap.hidden; stripWrap.hidden = !on; frBtn.setAttribute('aria-pressed', on); drawStrip(); };
function drawStrip() { if (stripWrap.hidden) return; const sc = sceneFor(E.place, E.tod);
  if (onFoot()) { const fw = 30, fg = gaitOf(RD.gait); strip.width = 8 * fw; strip.height = CH; const c = strip.getContext('2d'); c.imageSmoothingEnabled = false;   // v18: the stride, eight frames
    c.fillStyle = `rgb(${sc.T.bands[6].join(',')})`; c.fillRect(0, 0, strip.width, CH);
    for (let i = 0; i < 8; i++) { const bd = onBoard(), f = standFor(bd ? { wpn: RD.wpn, aim: null, ...footBits(i / 8, 1.2), wind: true, board: true } : { wpn: RD.wpn, aim: null, fl: 0, sw: 0.5, step: { ph: i / 8, run: fg.run } }, sc.T).cv; c.drawImage(f, i * fw - 6 - SG.px, CH - 50 - (bd ? 8 + (f.height - 50) : 0)); }
    postFx(c, strip.width, CH, false); strip.style.width = strip.width * 2 + 'px'; return; }
  const fs = framesFor(S.v);
  const fw = fs[0].width - 4; strip.width = fs.length * fw; strip.height = CH; const c = strip.getContext('2d'); c.imageSmoothingEnabled = false;
  c.fillStyle = `rgb(${sc.T.bands[6].join(',')})`; c.fillRect(0, 0, strip.width, CH);
  fs.forEach((f, i) => { c.drawImage(f, i * fw - 2, CH - FH); if (isRig()) drawWheels(c, i * fw - 2, CH - FH, RD.rig, i * 5); }); postFx(c, strip.width, CH, false); strip.style.width = strip.width * 2 + 'px'; }
const cycle = (o, cur) => o[(o.findIndex(x => x[0] === cur) + 1) % o.length][0];
document.addEventListener('keydown', e => {
  const tg = e.target && e.target.closest ? e.target : document.body;
  if (tg.closest('input,textarea,select,[role=tab]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (pzShown() || (UI === 'game' && document.body.classList.contains('menu'))) return;   // v19.1: paused means paused: no shortcut starts the game behind a menu
  if (e.key === ' ' && UI === 'game' && !tg.closest('button')) { e.preventDefault(); pzOpen(); return; }
  const key = e.key.toLowerCase(), g = '123'.indexOf(e.key);
  if (g >= 0) setRide('gait', RIDE.gait.opts[g][0]);
  else if (key === 'h') toggleBoard();
  else if (key === 'o') { setRide('mount', onFoot() ? 'horse' : 'foot'); toast(onFoot() ? 'On foot' : 'On horseback'); }
  else if (key === 'c') setRide('coat', cycle(RIDE.coat.opts, RD.coat)); else if (key === 'g') setRide('wpn', cycle(RIDE.wpn.opts, RD.wpn));
  else if (key === 'p') setEnv('place', cycle(ENV.place.opts, E.place)); else if (key === 'l') setEnv('tod', cycle(ENV.tod.opts, E.tod)); else if (key === 'w') setEnv('wx', cycle(ENV.wx.opts, E.wx));
  else if (e.key === '-' || e.key === '_') setFid(fid - 1); else if (e.key === '=' || e.key === '+') setFid(fid + 1);
  else if (key === 'z') { S.close = !S.close; syncAll(); }
  else if (key === 'f') (B.mode === 'build' ? bFire() : fire()); else if (key === 'r') rearUp(); else if (key === 'j') jump(); else if (key === 'v') gunFire(); else if (key === 'n') setEnv('drones', cycle(ENV.drones.opts, E.drones)); else if (key === 'k') setEnv('clank', cycle(ENV.clank.opts, E.clank)); else if (key === 'm' && B.mode !== 'build') setRide('rig', cycle(RIDE.rig.opts, RD.rig));
  else if (e.key === ' ' && !tg.closest('button')) { e.preventDefault(); S.playing = !S.playing; syncPlay(); }
  else if (e.key.startsWith('Arrow') && B.mode !== 'build' && !tg.closest('button,[role=tab]')) { e.preventDefault(); const st = e.shiftKey ? 24 : 8; nudgeAim(e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0); }
});
const stage = $('stage');
/* the picture's size is set by fitScreen, with the game view */
setFid(fid, true); seedWeather(); reset(); syncAll(); syncPlay(); requestAnimationFrame(loop);

/* ---- Builder UI: two layouts to compare (slot tabs with picture tiles, or one carousel row per slot), outfits, shuffle ---- */
const CROP = { hat: [0, -3, 27, 13], eyes: [8, 3, 13, 9], mask: [2, 4, 20, 13], coat: [2, 12, 22, 27], shirt: [5, 12, 16, 15], belt: [4, 16, 18, 15], badge: [8, 12, 12, 10], armor: [4, 9, 20, 25],
  pants: [4, 22, 18, 17], boots: [3, 29, 20, 11], spurs: [3, 32, 16, 8], gloves: [5, 15, 16, 13], gun: [8, 7, 32, 20] };
let curSlot = 'hat', blay = 'tiles';
try { const s = localStorage.getItem('saddle-slot'); if (SLOT[s]) curSlot = s; if (localStorage.getItem('saddle-blay') === 'car') blay = 'car'; } catch (e) {}
function kindName(k, v) { return (SLOT[k].kinds.find(o => o[0] === v) || [, v])[1]; }
const usesColour = (k, lk) => !!SLOT[k].cols && !(SLOT[k].plain || []).includes(lk[k]);
/* a picture of one part of the hero in a given look, at a whole-number scale */
function thumb(lk, k, maxW, maxH) {
  applyLook(lk);
  const coil = k === 'gun' && lk.gun === 'whip', { rows } = stander({ look: lk, wpn: lk.gun, aim: k === 'gun' && !coil ? 0 : null, fl: 1, sw: 0.3, wind: true }), [x0, y0, w, h] = coil ? [7, 17, 20, 15] : CROP[k], s = Math.max(1, Math.floor(Math.min(maxW / w, maxH / h)));
  const cv = document.createElement('canvas'); cv.width = w * s; cv.height = h * s; const c = cv.getContext('2d'), id = c.createImageData(w * s, h * s), d = id.data;
  for (let y = 0; y < h * s; y++) for (let x = 0; x < w * s; x++) { const r = rows[y0 + RT + Math.floor(y / s)], ch = r && r[x0 + SG.px + Math.floor(x / s)]; if (!ch || ch === '.') continue;
    const i = (y * w * s + x) * 4, col = RGB[ch]; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; }
  c.putImageData(id, 0, 0); applyLook(LK); return cv;
}
const swatchHTML = (k, cls) => `<div class="sws${cls || ''}" role="group" aria-label="${SLOT[k].label} colour">${SLOT[k].cols.map(c => `<button type="button" class="sw" data-k="${k}" data-c="${c}" aria-pressed="${LK[k + 'C'] === c}" aria-label="${SWN[c]}" title="${SWN[c]}" style="--c:${SW[c][1]};--d:${SW[c][0]}"></button>`).join('')}</div>`;
function renderTiles() {
  $('b-chips').innerHTML = SLOTS.map(q => `<button type="button" role="tab" data-k="${q.k}" aria-selected="${q.k === curSlot}" tabindex="${q.k === curSlot ? 0 : -1}">${q.label}</button>`).join('');
  const q = SLOT[curSlot], opts = q.kinds ? q.kinds.map(([v, n]) => [{ ...LK, [q.k]: v }, n, LK[q.k] === v, 'kind', v]) : q.cols.map(c => [{ ...LK, [q.k + 'C']: c }, SWN[c], LK[q.k + 'C'] === c, 'col', c]);
  const box = $('b-opts'); box.innerHTML = opts.map(([, n, on, t, v], i) => `<button type="button" class="tile" data-t="${t}" data-v="${v}" aria-pressed="${on}"><span class="tc" data-i="${i}"></span><span>${n}</span></button>`).join('');
  box.querySelectorAll('.tc').forEach(sp => { const cv = thumb(opts[+sp.dataset.i][0], q.k, 96, 72); cv.setAttribute('aria-hidden', 'true'); sp.appendChild(cv); });
  $('b-sw').innerHTML = q.kinds && usesColour(q.k, LK) ? `<p class="swl">Colour: ${SWN[LK[q.k + 'C']]}</p>` + swatchHTML(q.k) : '';
}
function renderCar() {
  const box = $('b-car'); box.innerHTML = SLOTS.map(q => { const val = q.kinds ? kindName(q.k, LK[q.k]) : SWN[LK[q.k + 'C']];
    return `<div class="crow"><span class="ct" data-k="${q.k}"></span><div class="cmid"><span class="cl">${q.label}</span><div class="cnav"><button type="button" data-k="${q.k}" data-d="-1" aria-label="Previous ${q.label.toLowerCase()}">◀</button><output aria-live="polite">${val}</output><button type="button" data-k="${q.k}" data-d="1" aria-label="Next ${q.label.toLowerCase()}">▶</button></div>${q.kinds && usesColour(q.k, LK) ? swatchHTML(q.k, ' sm') : ''}</div></div>`; }).join('');
  box.querySelectorAll('.ct').forEach(sp => { const cv = thumb(LK, sp.dataset.k, 56, 44); cv.setAttribute('aria-hidden', 'true'); sp.appendChild(cv); });
}
function renderBuilder() {
  $('lay-tiles').setAttribute('aria-pressed', blay === 'tiles'); $('lay-car').setAttribute('aria-pressed', blay === 'car');
  $('b-tiles').hidden = blay !== 'tiles'; $('b-car').hidden = blay !== 'car';
  if (blay === 'tiles') renderTiles(); else renderCar();
  const o = OUTFITS.find(([, , l]) => lookKey(l) === lkKey && l.gun === LK.gun); $('b-outfit').value = o ? o[0] : 'custom';
  $('b-stance').value = B.stance;
}
function lookChanged() { applyLook(LK); lkKey = lookKey(LK); frameCache.clear(); standCache.clear(); saveLook(); renderBuilder(); syncAll(); drawStrip(); }
function setLook(k, v) { LK[k] = v; if (k === 'gun') { RD.wpn = v; saveRide(); } lookChanged(); }
function stepSlot(k, d) { const q = SLOT[k];
  if (q.kinds) { const i = q.kinds.findIndex(o => o[0] === LK[k]); setLook(k, q.kinds[(i + d + q.kinds.length) % q.kinds.length][0]); }
  else { const i = q.cols.indexOf(LK[k + 'C']); setLook(k + 'C', q.cols[(i + d + q.cols.length) % q.cols.length]); } }
$('b-outfit').innerHTML = OUTFITS.map(([id, n]) => `<option value="${id}">${n}</option>`).join('') + '<option value="custom" disabled>Your own</option>';
$('b-stance').innerHTML = STANCES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('');
$('b-outfit').addEventListener('change', e => { const o = OUTFITS.find(x => x[0] === e.target.value); if (!o) return; Object.assign(LK, o[2]); RD.wpn = LK.gun; saveRide(); lookChanged(); });
$('b-stance').addEventListener('change', e => { B.stance = e.target.value; try { localStorage.setItem('saddle-stance', B.stance); } catch (er) {} });
const pick = a => a[Math.floor(Math.random() * a.length)];
function shuffleLook() { for (const q of SLOTS) { if (q.kinds) LK[q.k] = pick(q.kinds)[0]; if (q.cols) LK[q.k + 'C'] = pick(q.cols); } RD.wpn = LK.gun; saveRide(); lookChanged(); }
$('b-shuffle').onclick = shuffleLook;
$('b-reset').onclick = () => { Object.assign(LK, LOOK0); RD.wpn = LK.gun; saveRide(); lookChanged(); };
for (const [id, v] of [['lay-tiles', 'tiles'], ['lay-car', 'car']]) $(id).onclick = () => { blay = v; try { localStorage.setItem('saddle-blay', v); } catch (e) {} renderBuilder(); };
$('bpanel').addEventListener('click', e => {
  const sw = e.target.closest('.sw'); if (sw) return setLook(sw.dataset.k + 'C', sw.dataset.c);
  const tl = e.target.closest('.tile'); if (tl) return setLook(tl.dataset.t === 'kind' ? curSlot : curSlot + 'C', tl.dataset.v);
  const ch = e.target.closest('#b-chips [role=tab]'); if (ch) { curSlot = ch.dataset.k; try { localStorage.setItem('saddle-slot', curSlot); } catch (er) {} renderTiles(); $('b-chips').querySelector(`[data-k="${curSlot}"]`).focus(); return; }
  const nv = e.target.closest('.cnav button'); if (nv) { const k = nv.dataset.k, d = +nv.dataset.d; stepSlot(k, d); const b = $('b-car').querySelector(`.cnav button[data-k="${k}"][data-d="${d}"]`); if (b) b.focus(); } });
$('b-chips').addEventListener('keydown', e => { const i = SLOTS.findIndex(q => q.k === curSlot), n = SLOTS.length;
  const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
  if (j < 0) return; e.preventDefault(); e.stopPropagation(); curSlot = SLOTS[j].k; try { localStorage.setItem('saddle-slot', curSlot); } catch (er) {} renderTiles(); $('b-chips').querySelector(`[data-k="${curSlot}"]`).focus(); });
/* the mounted preview: the same look on horseback, at a walk, in the current light */
const mini = $('mini'), mc = mini.getContext('2d'); mc.imageSmoothingEnabled = false;
function drawMini() { if (B.mode !== 'build') return; const G = GAITS.walk, sc = sceneFor(E.place, E.tod), ph = (B.t / (G.stride / (G.duty * G.speed))) % 1;
  const F = frameFor({ ...basePose({ gait: 'walk', coat: RD.coat }), rig: 'saddle', hands: PS.hands === 'gun' ? 'gun' : PS.hands }, ph, G.N);
  mc.fillStyle = `rgb(${sc.T.bands[5].join(',')})`; mc.fillRect(0, 0, mini.width, mini.height);
  mc.fillStyle = rgb(PLACES[E.place].ground[5]); mc.fillRect(0, mini.height - 4, mini.width, 4);
  mc.drawImage(F.cv, 0, mini.height - FH + 1); }
/* switching modes: the picture, the panel and the buttons under the picture follow */
function setMode(m) { B.mode = m; try { localStorage.setItem('saddle-mode', m); } catch (e) {}
  const b = m === 'build'; $('m-ride').setAttribute('aria-pressed', !b); $('m-build').setAttribute('aria-pressed', b);
  $('rpanel').hidden = b; $('bpanel').hidden = !b; $('rear').hidden = b || isRig() || onFoot(); if ($('jump')) $('jump').hidden = b || isRig(); if ($('board')) $('board').hidden = b; $('gfire').hidden = b || !isRig(); $('frames').hidden = b; if (b) { stripWrap.hidden = true; frBtn.setAttribute('aria-pressed', false); renderBuilder(); }
  screen.setAttribute('aria-label', b ? 'Your cowboy standing in the outfit you are building' : 'Animated cowboy riding a horse through the western scene'); syncAll(); }
$('m-ride').onclick = () => setMode('ride'); $('m-build').onclick = () => setMode('build');
$('fire').onclick = () => B.mode === 'build' ? bFire() : fire();
document.addEventListener('keydown', e => { const tg = e.target && e.target.closest ? e.target : document.body;
  if (tg.closest('input,textarea,select,[role=tab]') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (pzShown()) return;
  const key = e.key.toLowerCase(); if (key === 'b') setMode(B.mode === 'build' ? 'ride' : 'build'); else if (key === 's' && B.mode === 'build') shuffleLook(); }, true);
setMode(B.mode);


/* ---- v13: the game view. The picture fills the window; round buttons sit on it; the gear or pause opens a menu that holds every setting, the keys and the patch notes ---- */
const ICON = {
  snd: ['............', '.....#......', '....##...#..', '...###....#.', '######.#..#.', '######..#.#.', '######..#.#.', '######.#..#.', '...###....#.', '....##...#..', '.....#......', '............'],   // v26.11
  mute: ['............', '.....#......', '....##......', '...###......', '######.#...#', '######..#.#.', '######...#..', '######..#.#.', '...###.#...#', '....##......', '.....#......', '............'],
  board: ['............', '.....##.....', '.....##.....', '...######...', '.....##.....', '.....##.....', '....#..#....', '...#....#..#', '.##########.', '..##....##..', '............', '..#.#..#.#..'],
  jump: ['............', '...##.......', '...##.......', '..####......', '.#.##.#.....', '...###......', '..#..#......', '.#....#.....', '............', '......#.#.#.', '.....#.....#', '##########..'],
  star: ['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '...######...', '..########..', '..###..###..', '.###....###.', '.##......##.', '............'],
  cross: ['............', '.##......##.', '.###....###.', '..###..###..', '...######...', '....####....', '....####....', '...######...', '..###..###..', '.###....###.', '.##......##.', '............'],
  boot: ['...#####....', '...#####....', '....###.....', '....###.....', '....###.....', '....###.....', '....####....', '....######..', '....#######.', '...########.', '...##....##.', '............'],
  pace: ['............', '............', '#...#...#...', '##..##..##..', '.##..##..##.', '..##..##..##', '..##..##..##', '.##..##..##.', '##..##..##..', '#...#...#...', '............', '............'],
  fire: ['....####....', '..##....##..', '.#...##...#.', '.#...##...#.', '#....##....#', '#.###..###.#', '#.###..###.#', '#....##....#', '.#...##...#.', '.#...##...#.', '..##....##..', '....####....'],
  gear: ['.....##.....', '..#.####.#..', '.##########.', '..###..###..', '.###....###.', '####....####', '####....####', '.###....###.', '..###..###..', '.##########.', '..#.####.#..', '.....##.....'],
  pause: ['............', '..###..###..', '..###..###..', '..###..###..', '..###..###..', '..###..###..', '..###..###..', '..###..###..', '..###..###..', '..###..###..', '..###..###..', '............'],
  play: ['............', '..##........', '..####......', '..######....', '..########..', '..#########.', '..#########.', '..########..', '..######....', '..####......', '..##........', '............'],
  full: ['####....####', '#..........#', '#..........#', '#..........#', '............', '............', '............', '............', '#..........#', '#..........#', '#..........#', '####....####'],
  hat: ['............', '............', '....####....', '...######...', '...##..##...', '...######...', '.##########.', '############', '.##......##.', '............', '............', '............'],
  zoom: ['...####.....', '..#....#....', '.#..##..#...', '.#.####.#...', '.#..##..#...', '..#....#....', '...####.#...', '........#...', '.........#..', '..........#.', '...........#', '............'],
  horns: ['#..........#', '##........##', '.#.######.#.', '..########..', '.###.##.###.', '.##..##..##.', '.##########.', '..###..###..', '..########..', '...#.##.#...', '...######...', '............'],
  drone: ['#..........#', '##........##', '.##.####.##.', '..########..', '..##.##.##..', '..########..', '...######...', '....#..#....', '...##..##...', '.....##.....', '.....##.....', '............'],
  swap: ['............', '...#........', '..##........', '.##########.', '..##......#.', '...#......#.', '.#......#...', '.#......##..', '.##########.', '........##..', '........#...', '............'],
  rig: ['....####....', '..##.##.##..', '.#...##...#.', '.##..##..##.', '#..#.##.#..#', '#####..#####', '#####..#####', '#..#.##.#..#', '.##..##..##.', '.#...##...#.', '..##.##.##..', '....####....'],
  rear: ['............', '.......##...', '......####..', '.....######.', '....###.####', '...####..##.', '..#####.....', '.######.....', '.#####......', '..###.......', '..##........', '..#.........'],
  gun: ['............', '............', '.##.........', '.##########.', '.##.........', '.##########.', '.##.........', '.##########.', '.##.........', '.###........', '..#.........', '............'],
  grid: ['............', '.####..####.', '.#..#..#..#.', '.#..#..#..#.', '.####..####.', '............', '............', '.####..####.', '.#..#..#..#.', '.#..#..#..#.', '.####..####.', '............'],
  dice: ['############', '#..........#', '#.##....##.#', '#.##....##.#', '#..........#', '#....##....#', '#....##....#', '#..........#', '#.##....##.#', '#.##....##.#', '#..........#', '############'],
};
const icon = k => `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${ICON[k].flatMap((r, y) => [...r].map((c, x) => c === '#' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')).join('')}</svg>`;
const HUD = {
  tr: [['h-gal', 'grid', 'Gallery', 'sm'], ['h-full', 'full', 'Full screen', 'sm'], ['h-pause', 'pause', 'Pause', 'sm'], ['h-gear', 'gear', 'Settings', 'sm']],
  bl: [['h-build', 'hat', 'Wardrobe'], ['h-zoom', 'zoom', 'Zoom'], ['h-drones', 'drone', 'Drones'], ['h-clank', 'horns', 'Clankers']],
  br: [['h-swap', 'swap', 'Swap'], ['h-rig', 'rig', 'Rig'], ['h-foot', 'boot', 'Dismount'], ['h-board', 'board', 'Hover board'], ['h-jump', 'jump', 'Jump', 'mid'], ['h-rear', 'rear', 'Rear up', 'mid'], ['h-pace', 'pace', 'Run', 'mid'], ['h-gun', 'gun', 'Gatling', 'mid'], ['h-shuffle', 'dice', 'Shuffle', 'mid'], ['h-fire', 'fire', 'Fire', 'big']],
};
const rb = ([id, ic, label, cls]) => `<button type="button" class="rb ${cls || ''}" id="${id}" aria-label="${label}">${icon(ic)}<span>${label}</span></button>`;
$('hud').innerHTML = `<div class="hud-tl px">Clankslinger</div><div class="hud-tr">${HUD.tr.map(rb).join('')}</div><div class="hud-bl">${HUD.bl.map(rb).join('')}</div><div class="hud-br">${HUD.br.map(rb).join('')}</div><div id="toast" class="px" role="status"></div>`;
$('resume').innerHTML = icon('play') + '<span>Resume</span>';
/* the menu's own panes: what's selected right now, every key, and the patch notes */
const KEYS = [['Space', 'Pause or resume'], ['Esc', 'Pause menu, or back out of settings'], ['Click', 'Aim and fire at that spot'], ['← ↑ → ↓', 'Move the crosshair (Shift: faster)'], ['F', 'Fire straight ahead, crack or throw'], ['V', 'Buggy gun'], ['J', 'Jump'], ['R', 'Rear up'], ['G', 'Next weapon'], ['M', 'Next rig'], ['1 2 3', 'Walk, trot, gallop (on foot: walk, run, sprint)'], ['O', 'On foot or on horseback'], ['H', 'Hover board on or off'],
  ['C', 'Next coat'], ['N', 'Drones'], ['K', 'Clankers'], ['A', 'Gallery of every asset'], ['U', 'Sound board'], ['P', 'Next place'], ['L', 'Next light'], ['W', 'Next weather'], ['− =', 'Fidelity down, up'], ['Z', 'Zoom'], ['B', 'Ride or wardrobe'], ['S', 'Shuffle (wardrobe)']];
$('pane-keys').innerHTML = `<h3 class="px">Loadout</h3><dl class="load" id="loadout"></dl><h3 class="px">Screen</h3><div class="pane-row">${sel('ui-lay', 'Layout', [['game', 'Full-screen game'], ['page', 'Classic page']], 'game')}</div><h3 class="px">Keys</h3><dl class="keyl">${KEYS.map(([k, d]) => `<dt><kbd>${k}</kbd></dt><dd>${d}</dd>`).join('')}</dl>`;
{ const log = document.querySelector('.log ul'), shot = document.querySelector('.cols .shots img');
  if (log) $('pane-notes').innerHTML = (shot ? `<h3 class="px">What changed</h3><img class="notes-shot" src="${shot.getAttribute('src')}" alt="${shot.getAttribute('alt') || ''}">` : '') + `<h3 class="px">Patch notes</h3><ul class="notes">${log.innerHTML}</ul>`; }
/* v14: the menu's category list gets icons, and each settings pane gets a title */
Object.assign(ICON, {
  shoe: ['..########..', '.##......##.', '##.#....#.##', '##........##', '#.#......#.#', '##........##', '##.#....#.##', '.##......##.', '.##......##.', '..##....##..', '..##....##..', '..###..###..'],
  pistol: ['............', '............', '.##########.', '.##########.', '.#####......', '.####.#.....', '.###..#.....', '.###.##.....', '.###........', '.###........', '..##........', '............'],
  cactus: ['.....##.....', '....####....', '.#..####....', '.##.####..#.', '.##.####.##.', '.##.####.##.', '..######.##.', '....######..', '....####....', '....####....', '....####....', '..########..'],
  key: ['..####......', '.##..##.....', '.#....#.....', '.#....#.....', '.##..##.....', '..######....', '.....###....', '.....####...', '.....###....', '.....####...', '.....###....', '............'],
  scroll: ['.##########.', '#.#.......#.', '#.#.......#.', '.##.#####.#.', '..#.......#.', '..#.#####.#.', '..#.......#.', '..#.#####.#.', '..#.......##', '..#.......#.', '..#########.', '............']
});
{ const T = { 't-ride': ['shoe', 'How he moves, and how you see it.'], 't-horse': ['rear', 'Coat, rig and tricks.'], 't-rider': ['hat', 'Hands and posture.'],
    't-gun': ['pistol', 'What he carries. He fires straight ahead; click anywhere on the picture to aim there instead.'], 't-scene': ['cactus', 'Place, light, weather, drones, clankers, kyber power-ups and meters.'], 't-keys': ['key'], 't-notes': ['scroll'] };
  for (const [id, [ic, sub]] of Object.entries(T)) { const b = $(id); if (!b) continue; const name = b.textContent.trim();
    b.innerHTML = icon(ic) + `<span>${name}</span>`;
    if (sub) $(b.getAttribute('aria-controls')).insertAdjacentHTML('afterbegin', `<h3 class="ptitle px">${name}</h3><p>${sub}</p>`); } }
$('t-keys').lastChild.textContent = 'Keys & info';
function loadout() { const v = (o, k) => (o.find(x => x[0] === k) || [, k])[1];
  const rows = [['Mode', B.mode === 'build' ? 'Wardrobe' : 'Ride'], ['Hero', v(RIDE.mount.opts, RD.mount)], [onFoot() ? 'Pace' : 'Gait', gaitName(RD.gait)], ['Coat', v(RIDE.coat.opts, RD.coat)], ['Rig', RIGS[RD.rig]], ['Weapon', WEAPONS[RD.wpn]],
    ['Buggy gun', isRig() ? GUNS[RD.rig].label : onFoot() ? 'None on foot' : 'None in the saddle'], ['Place', PLACES[E.place].name], ['Light', TOD[E.tod].name], ['Weather', v(ENV.wx.opts, E.wx)], ['Clankers', v(ENV.clank.opts, E.clank) + (E.clank === 'auto' ? ` (${clankLevel()} here)` : '')], ['Drones', v(ENV.drones.opts, E.drones) + (E.drones === 'auto' ? ` (${droneLevel()} here)` : '')],
    ['Fidelity', FID[fid]], ['Camera', v(RIDE.cam.opts, RD.cam)], ['Zoom', S.close ? 'Close 2×' : 'Wide'], ['Hands', (HANDS.find(h => h[0] === PS.hands) || [, ''])[1]], ['Aim', PS.aim + '°']];
  $('loadout').innerHTML = rows.map(([k, x]) => `<dt>${k}</dt><dd>${x}</dd>`).join(''); }
/* layout: the game view or the classic page; saved */
let UI = 'game'; try { if (localStorage.getItem('saddle-ui') === 'page') UI = 'page'; } catch (e) {}
const gameTabs = ['t-notes'];
function fitScreen() { if (UI === 'game') { screen.style.width = '100%'; return; } const k = Math.floor(stage.clientWidth / W); screen.style.width = k >= 2 ? k * W + 'px' : '100%'; }
function setUI(u) { UI = u; try { localStorage.setItem('saddle-ui', u); } catch (e) {} const g = u === 'game';
  document.body.classList.toggle('game', g); $('hud').hidden = !g; $('ui-lay').value = u; $('t-notes').hidden = !g; $('m-game').hidden = g;
  if (!g) closeMenu(); fitScreen(); syncHud(); }
new ResizeObserver(fitScreen).observe(stage);
$('ui-lay').addEventListener('change', e => setUI(e.target.value));
$('m-game').onclick = () => setUI('game');
/* the menu pauses the ride; closing it picks up where it was */
let wasPlaying = false;
function openMenu(tabId) { if (UI !== 'game') return; if (!document.body.classList.contains('menu')) { wasPlaying = S.playing; S.playing = false; syncPlay(); }
  document.body.classList.add('menu'); $('rpanel').setAttribute('role', 'dialog'); $('rpanel').setAttribute('aria-modal', 'true'); $('rpanel').setAttribute('aria-label', 'Paused: settings');
  loadout(); const t = tabId && $(tabId); if (t) showTab(t); (document.querySelector('#ptabs [aria-selected=true]') || $('resume')).focus(); }
function closeMenu() { if (!document.body.classList.contains('menu')) return; document.body.classList.remove('menu'); $('rpanel').removeAttribute('role'); $('rpanel').removeAttribute('aria-modal');
  if (wasPlaying) { S.playing = true; syncPlay(); } $('h-gear').focus(); }
$('resume').onclick = closeMenu; $('scrim').onclick = closeMenu;
$('h-gear').onclick = () => openMenu(); $('h-pause').onclick = () => openMenu();
$('h-full').onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => toast('Full screen is not allowed here')); };
if (!document.fullscreenEnabled) $('h-full').hidden = true;
/* the round buttons do what the old buttons did */
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1300); }
$('h-fire').onclick = () => B.mode === 'build' ? bFire() : fire();
$('h-board').onclick = toggleBoard;
$('h-foot').onclick = () => { setRide('mount', onFoot() ? 'horse' : 'foot'); toast(onFoot() ? 'On foot' : 'On horseback'); };
$('h-pace').onclick = () => { setRide('gait', cycle(RIDE.gait.opts, RD.gait)); toast(gaitName(RD.gait)); };
$('h-gun').onclick = gunFire; $('h-rear').onclick = rearUp; $('h-jump').onclick = jump; $('h-shuffle').onclick = () => shuffleLook();
$('h-swap').onclick = () => { setRide('wpn', cycle(RIDE.wpn.opts, RD.wpn)); toast(WEAPONS[RD.wpn]); };
$('h-rig').onclick = () => { setRide('rig', cycle(RIDE.rig.opts, RD.rig)); toast(RIGS[RD.rig]); };
$('h-zoom').onclick = () => { S.close = !S.close; syncAll(); toast(S.close ? 'Close 2×' : 'Wide'); };
$('h-clank').onclick = () => { setEnv('clank', cycle(ENV.clank.opts, E.clank)); syncHud(); toast('Clankers: ' + ENV.clank.opts.find(o => o[0] === E.clank)[1]); };
$('h-drones').onclick = () => { setEnv('drones', cycle(ENV.drones.opts, E.drones)); toast('Drones: ' + ENV.drones.opts.find(o => o[0] === E.drones)[1]); };
$('h-build').onclick = () => setMode(B.mode === 'build' ? 'ride' : 'build');
function syncHud() { if (UI !== 'game') return; const bm = B.mode === 'build', rg = isRig();
  $('h-rear').hidden = bm || rg; $('h-gun').hidden = bm || !rg; $('h-swap').hidden = $('h-rig').hidden = $('h-zoom').hidden = $('h-drones').hidden = $('h-clank').hidden = bm; $('h-shuffle').hidden = !bm;
  { const ft = onFoot(); $('h-rear').hidden = bm || rg || ft; $('h-jump').hidden = bm || rg; $('h-pace').hidden = bm || !ft; $('h-rig').hidden = bm || ft; $('h-foot').hidden = bm; $('h-foot').setAttribute('aria-pressed', ft); $('h-board').hidden = bm; $('h-board').setAttribute('aria-pressed', onBoard());
    $('h-foot').querySelector('span').textContent = ft ? 'Mount up' : 'Dismount'; $('h-foot').setAttribute('aria-label', ft ? 'Mount up' : 'Dismount'); if (ft) $('h-pace').querySelector('span').textContent = PACE[RD.gait]; }
  if (rg) $('h-gun').querySelector('span').textContent = GUNS[RD.rig].label;
  $('h-fire').querySelector('span').textContent = $('fire').textContent; $('h-build').setAttribute('aria-pressed', bm); $('h-zoom').setAttribute('aria-pressed', S.close);
  $('h-drones').setAttribute('aria-pressed', droneLevel() !== 'off'); $('h-clank').setAttribute('aria-pressed', E.clank !== 'off'); $('h-build').querySelector('span').textContent = bm ? 'Ride' : 'Wardrobe';
  if (document.body.classList.contains('menu')) loadout(); }
{ const s0 = syncAll; syncAll = function () { s0(); syncHud(); }; }
{ const m0 = setMode; setMode = function (m) { m0(m); syncHud(); }; }
{ const e0 = setEnv; setEnv = function (k, v) { e0(k, v); syncHud(); }; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && UI === 'game') { e.preventDefault(); document.body.classList.contains('menu') ? closeMenu() : pzShown() ? pzClose(true) : pzOpen(); }
  else if (e.key === 'Tab' && pzShown()) { const f = [...$('pausem').querySelectorAll('button')]; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  else if (e.key === 'Tab' && document.body.classList.contains('menu')) {   // keep focus inside the menu while it's open
    const f = [...$('rpanel').querySelectorAll('button,select,input')].filter(x => !x.hidden && !x.disabled && x.offsetParent !== null); if (!f.length) return;
    const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } }, true);
setUI(UI);

/* ==== v17 ==== */
/* ---- slugs: big, glossy, disgusting. Drawn from a heightfield each frame of a slow peristaltic wave, toon shaded in the clankers' greens ---- */
const SLUGS = { big: { L: 112, H0: 30, stalk: 22, seed: 3, name: 'Bog slug', plates: true, pus: 7 }, mid: { L: 62, H0: 17, stalk: 13, seed: 7, name: 'Slug', pus: 4 }, small: { L: 32, H0: 9, stalk: 7, seed: 11, name: 'Sluglet', pus: 2 } };
const SLUG_N = 8, SLUG_INK = [6, 16, 9];
function slugShape(u) { const head = u < 0.16 ? 0.5 + 0.5 * Math.sin(u / 0.16 * Math.PI / 2) : 1, hump = 1 + 0.14 * Math.sin(Math.min(1, Math.max(0, (u - 0.12) / 0.5)) * Math.PI), tail = u > 0.55 ? 1 - Math.pow((u - 0.55) / 0.45, 1.4) * 0.9 : 1; return head * hump * tail; }
function slugGrid(kind, ph) {
  const P = SLUGS[kind], L = P.L, H0 = P.H0, sk = P.stalk, ox = 3 + Math.ceil(sk * 0.6), w = L + ox + 3, h = Math.ceil(H0 * 1.16) + sk + 7, base = h - 4, SL = R.SLIME;
  const C = new Array(w * h).fill(null), Gf = new Uint8Array(w * h);
  const set = (x, y, c, g) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return; C[y * w + x] = c; Gf[y * w + x] = g ? 1 : 0; };
  const top = i => { const u = Math.max(0, Math.min(1, i / L)), wave = u > 0.1 ? 0.07 * Math.sin(TAU * (u * 2.2 - ph)) * (1 - u * 0.5) : 0; return base - H0 * slugShape(u) * (1 + wave); };
  const yt = []; for (let i = -1; i <= L; i++) yt[i + 1] = top(i);
  for (let i = 0; i < L; i++) { const u = i / L, t0 = yt[i + 1], slope = yt[i + 2] - yt[i], snout = u < 0.07 ? Math.round((1 - u / 0.07) ** 2 * H0 * 0.2) : 0;
    for (let y = Math.ceil(t0); y <= base - snout; y++) { const v = (y - t0) / Math.max(1, base - t0);
      let lum = 1.02 - v * 0.95 - slope * 0.09 + (fbm(i / 5 + P.seed, y / 3.5, 77) - 0.5) * 0.25;
      const md = Math.hypot((u - 0.26) / 0.16, (v - 0.32) / 0.5);
      if (u > 0.1 && u < 0.42 && md < 1) { if (md > 0.22 && Math.floor(md * 5 + fbm(i / 4, y / 3, 9) * 0.6) % 2 === 0) lum -= 0.13; }   // fingerprint grooves on the mantle
      else if (v < 0.55 && (i + Math.floor(y * 0.7)) % 6 === 0) lum -= 0.1;   // keel wrinkles
      let idx = 2 + Math.floor(Math.max(0, Math.min(0.999, lum)) * 8);
      if (fbm(i / 6 + P.seed * 3, y / 4, 81) > 0.64) idx = Math.max(1, idx - 3);   // leopard blotches
      if (v > 0.86) idx = Math.min(idx, 3);
      set(ox + i, y, SL[idx]); }
    const rip = Math.sin(TAU * (u * 6 - ph * 2)) > 0.3; set(ox + i, base + 1, rip ? SL[6] : SL[4]); if (rip && i % 2 && u > 0.04) set(ox + i, base + 2, SL[3]);   // the foot's skirt ripples
    const sy = t0 + 1 + Math.max(1, (base - t0) * 0.1); if (u > 0.05 && u < 0.92 && fbm(i / 4 - ph * 2, 3, P.seed) > 0.48) set(ox + i, sy, SL[10]);   // wet shine along the back
    if (u < 0.86 && hash2(i, Math.floor(ph * SLUG_N), P.seed) < 0.05) set(ox + i, sy + 1 + (i % 3), SL[11]); }
  const at = (u, v) => { const i = Math.round(u * L), t0 = yt[i + 1]; return [ox + i, t0 + v * (base - t0)]; };
  if (P.plates) for (const [u0, u1] of [[0.5, 0.62], [0.66, 0.75]]) for (let i = Math.round(u0 * L); i <= Math.round(u1 * L); i++) { const t0 = yt[i + 1], edge = i === Math.round(u0 * L) || i === Math.round(u1 * L);   // rusted plates grown into its back
    for (let j = 0; j < 5; j++) { const y = Math.round(t0) + j - 1, slimed = hash2(i, j, 4) < 0.12; set(ox + i, y, slimed ? SL[6] : edge || j === 0 || j === 4 ? R.RUST[1] : (i % 4 === 0 && j === 2) ? R.RUST[8] : R.RUST[j === 1 ? 7 : i % 7 < 2 ? 3 : 5]); } }
  if (P.plates) { const [cx, cy] = at(0.45, 0); for (let k = 0; k < 12; k++) { const hw = k < 4 ? k / 2 : (11 - k) / 3.2; for (let x = -Math.round(hw); x <= Math.round(hw); x++) set(cx + x - Math.round(k * 0.35), cy - 11 + k, x === -Math.round(hw) || x === Math.round(hw) ? SL[8] : x < 0 ? SL[11] : SL[9], true); } }   // a kyber shard stuck in it
  { const [px, py] = at(0.36, 0.58), r = 0.6 + (0.5 + 0.5 * Math.sin(TAU * ph)) * Math.max(1, H0 / 12);   // its breathing hole opens and shuts
    for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y * 1.4); if (d <= r) set(px + x, py + y, SL[0]); else if (d <= r + 1) set(px + x, py + y, SL[7]); } }
  for (let k = 0; k < P.pus; k++) { const u = 0.46 + (k / Math.max(1, P.pus - 1)) * 0.4 + (hash2(k, 1, P.seed) - 0.5) * 0.04, [px, py] = at(u, 0.12 + hash2(k, 2, P.seed) * 0.18), r = kind === 'big' ? 2 : 1, hot = Math.sin(TAU * (ph + k / P.pus)) > 0.2;   // pustules, pulsing
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) set(px + x, py + y, x === 0 && y === 0 ? (hot ? [230, 255, 170] : SL[8]) : SL[x < 0 && y < 0 ? 9 : 6], x === 0 && y === 0 && hot); }
  const eyes = [];
  for (const [far, off] of [[1, 0.9], [0, 0]]) { const [bx0, by0] = at(0.05 + far * 0.015, 0.05), len = sk - far * 2, sway = Math.sin(TAU * ph + off) * 0.18, a0 = -0.5 + sway;   // eye stalks, swaying
    let x = bx0, y = by0; for (let s = 0; s < len; s++) { const a = a0 - s / len * 0.25, wdt = kind === 'big' && s < len * 0.7 ? 2 : 1; x += Math.sin(a) * 1; y -= Math.cos(a) * 1; for (let q = 0; q < wdt; q++) set(x + q, y, far ? SL[3] : SL[s < 2 ? 4 : 5]); }
    const r = kind === 'big' ? 2 : 1; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r + 1) set(x + xx, y + yy, far ? SL[5] : SL[7]);
    set(x - (kind === 'big' ? 1 : 0), y, [200, 255, 130], true); if (kind === 'big') set(x - 1, y + 1, SLUG_INK); eyes.push([Math.round(x), Math.round(y), far]); }
  { const [mx, my] = at(0.02, 0.72); for (const d of [0, 1]) { let x = mx - 1, y = my + d * 2; for (let s = 0; s < Math.max(2, sk * 0.22); s++) { x -= 0.8; y += 0.5; set(x, y, SL[5]); } } set(mx, my + 1, SL[0]); set(mx + 1, my + 1, SL[0]); }   // feelers, a wet mouth
  const O = C.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (C[y * w + x]) continue; if ((x > 0 && C[y * w + x - 1]) || (x < w - 1 && C[y * w + x + 1]) || (y > 0 && C[(y - 1) * w + x]) || (y < h - 1 && C[(y + 1) * w + x])) O[y * w + x] = SLUG_INK; }
  return { w, h, c: O, g: Gf, base, eyes, mouth: at(0.02, 0.85), shard: P.plates ? at(0.45, 0) : null, L, ox }; }
const slugCache = new Map();
function slugCv(kind, f, T, flip, tod) {
  const key = [tod || E.tod, kind, f, flip ? 1 : 0].join('|'); let o = slugCache.get(key); if (o) return o; if (slugCache.size > 200) slugCache.clear();
  const g = slugGrid(kind, f / SLUG_N), { w, h } = g, t = T.tint, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d'), id = cx.createImageData(w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, src = g.c[i]; if (!src) continue;
    let c = g.g[i] ? src : src.map((v, k) => v * t[k]);
    if (T.rim && src === SLUG_INK && y < h * 0.7) { const xx = x + (flip ? -T.rim.side : T.rim.side); if (xx >= 0 && xx < w && !g.c[y * w + xx]) c = T.rim.c; }
    const j = (y * w + (flip ? w - 1 - x : x)) * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; }
  cx.putImageData(id, 0, 0); const mx = p => flip ? w - 1 - p : p;
  o = { cv, w, h, base: g.base, eyes: g.eyes.map(([x, y, far]) => [mx(x), y, far]), mouth: [mx(g.mouth[0]), g.mouth[1]], shard: g.shard ? [mx(g.shard[0]), g.shard[1] - 6] : null, tail: mx(g.ox + g.L - 1) };
  slugCache.set(key, o); return o; }
const SLG = { list: [], next: null, cam: null, key: '' };
const slugOn = () => E.place === 'bog' && B.mode !== 'build';
function spawnSlug(x) { const r = Math.random(), prevBig = SLG.list.some(s => s.k === 'big' && Math.abs(s.x - x) < 420), k = r < 0.34 && !prevBig ? 'big' : r < 0.66 ? 'mid' : 'small';
  const face = Math.random() < 0.6 ? -1 : 1, spd = { big: 2.5, mid: 4, small: 6 }[k];
  SLG.list.push({ k, x, lane: k === 'big' ? 8 + Math.floor(Math.random() * 4) : k === 'mid' ? 3 + Math.floor(Math.random() * 5) : Math.floor(Math.random() * 6), face, vx: face * spd * rnd(0.7, 1.2), t: Math.random() * 9, ph: Math.random(), drip: Math.random() * 2 }); }
function stepSlugs(dt) {
  if (!slugOn()) { SLG.list.length = 0; SLG.next = null; return; }
  const cam = S.cam || 0;
  if (SLG.next === null || SLG.cam === null || Math.abs(cam - SLG.cam) > 50) { SLG.list.length = 0; SLG.next = cam + rnd(10, 60); }
  SLG.cam = cam;
  while (SLG.next < cam + W + 140) { spawnSlug(SLG.next); SLG.next += rnd(150, 300); }
  for (const s of SLG.list) { s.t += dt; s.x += s.vx * dt * (0.6 + 0.4 * Math.max(0, Math.sin(TAU * (s.t * 0.5 + s.ph)))); s.drip += dt; }   // they surge with each wave
  SLG.list = SLG.list.filter(s => s.x > cam - 160 && s.x < cam + W + 400); }
function drawSlugs(cam, T) {
  if (!SLG.list.length) return; const lit = T.night, tr = rgb(tinted(R.SLIME[7])), tr2 = rgb(tinted(R.SLIME[10]));
  for (const s of SLG.list.slice().sort((a, b) => b.lane - a.lane)) {
    const f = Math.floor((s.t * 0.5 + s.ph) * SLUG_N) % SLUG_N, flip = s.face > 0, o = slugCv(s.k, f, T, flip), sx = Math.round(s.x - cam - o.w / 2), fy = GROUND - 2 - s.lane, sy = fy - o.base - 1;
    if (sx > W + 80 || sx + o.w < -80) continue;
    const tx = sx + o.tail, dir = flip ? -1 : 1, len = { big: 70, mid: 44, small: 24 }[s.k];   // its slime trail, glinting
    for (let i = 0; i < len; i++) { bx.globalAlpha = 0.55 * (1 - i / len); bx.fillStyle = (i + Math.floor(S.clock * 8)) % 9 === 0 ? tr2 : tr; bx.fillRect(tx + dir * i, fy + 1, 1, 1); if (s.k === 'big' && i < len * 0.6) bx.fillRect(tx + dir * i, fy + 2, 1, 1); }
    bx.globalAlpha = 0.3; bx.fillStyle = 'rgb(10,20,10)'; bx.fillRect(sx + 4, fy + 1, o.w - 8, 1); bx.globalAlpha = 1;
    bx.drawImage(o.cv, sx, sy);
    const g = (x, y, r, col, a) => { bx.globalAlpha = a; bx.fillStyle = rgb(col); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(x - w), Math.round(y + dy), w * 2, 1); } bx.globalAlpha = 1; };
    const pulse = 0.6 + 0.4 * Math.sin(S.clock * 3 + s.ph * 6), near = Math.max(0, 1 - Math.abs(riderAt()[0] - s.x) / 90);
    for (const [ex, ey] of o.eyes) g(sx + ex, sy + ey, s.k === 'big' ? 3 : 2, [140, 255, 110], (lit ? 0.4 : 0.2) * pulse * (1 + near));
    if (o.shard) g(sx + o.shard[0], sy + o.shard[1], lit ? 7 : 5, [80, 255, 120], (lit ? 0.24 : 0.12) * pulse);
    const per = s.k === 'big' ? 1.8 : 2.6, u = (s.drip % per) / per, [mx, my] = o.mouth, dl = Math.round(u * (fy - (sy + my)));   // drool stretches down and lets go
    bx.fillStyle = tr; if (u < 0.75) bx.fillRect(sx + mx, sy + my, 1, Math.max(1, dl)); else { bx.fillRect(sx + mx, sy + my + dl - 1, 1, 2); bx.fillStyle = tr2; bx.fillRect(sx + mx - 1, fy, 3, 1); }
  } }
function drawBogBack(T, cam) {
  const c1 = rgb(tinted(R.SLIME[7])), c0 = rgb(tinted(R.SLIME[4]));
  for (let k = 0; k < 70; k++) { const per = 2 + hash2(k, 1, 5) * 2.6, u = ((S.clock + hash2(k, 2, 5) * per) % per) / per, x = Math.round(((hash2(k, 3, 5) * TW - cam * 0.7) % TW + TW) % TW), y = Math.round(HOR + 8 + hash2(k, 4, 5) * (GROUND - HOR - 16));   // swamp gas: bubbles swell, wobble and pop
    if (x > W + 3) continue; const dep = (y - HOR) / (GROUND - HOR), rmax = 1 + Math.round(dep * 2.4);
    if (u < 0.82) { const r = Math.max(0, Math.round(u / 0.82 * rmax)); bx.fillStyle = c0; if (!r) { bx.fillRect(x, y, 1, 1); continue; } for (let a = 0; a < 8 + r * 4; a++) { const t = a / (8 + r * 4) * TAU; bx.fillRect(Math.round(x + Math.cos(t) * r), Math.round(y - r + Math.sin(t) * r), 1, 1); } bx.fillStyle = c1; bx.fillRect(x - Math.max(0, r - 1), y - r - Math.max(0, r - 1), 1, 1); }
    else if (u < 0.92) { bx.fillStyle = c1; const r = rmax + 1; for (const [dx, dy] of [[-r, 0], [r, 0], [0, -1], [-r + 1, -1], [r - 1, -1]]) bx.fillRect(x + dx, y - 1 + dy, 1, 1); } }
  if (fid >= 3) { bx.fillStyle = rgb(tinted([120, 210, 130])); for (let b = 0; b < 4; b++) { const y = HOR + 6 + b * 10; bx.globalAlpha = 0.07 + b * 0.012; for (let x = 0; x < W; x += 2) { const n = vn((x + cam * (0.5 + b * 0.1) + S.clock * 5 * (b + 1)) / 38, b + 3, 9999); if (n > 0.5) bx.fillRect(x, y + Math.round((n - 0.5) * 6), 2, 2 + Math.round((n - 0.5) * 8)); } } bx.globalAlpha = 1; } }
function drawBogAir(cam) {   // spores drifting up past him
  for (let k = 0; k < 30; k++) { const sp = 3 + (k % 5) * 2, par = 0.85 + (k % 3) * 0.25, x = Math.round((((hash2(k, 1, 7) * (W + 40) + S.clock * sp - cam * par) % (W + 40)) + W + 40) % (W + 40) - 20),
      y = Math.round((((hash2(k, 2, 7) * 190 - S.clock * (2 + k % 3) + Math.sin(S.clock * 0.8 + k) * 4) % 190) + 190) % 190 + 14), big = k % 4 === 0;
    bx.globalAlpha = 0.22; bx.fillStyle = 'rgb(110,255,140)'; if (big) bx.fillRect(x - 1, y - 1, 3, 3); bx.globalAlpha = 0.9; bx.fillStyle = k % 3 ? 'rgb(170,255,150)' : 'rgb(230,255,190)'; bx.fillRect(x, y, 1, 1); }
  bx.globalAlpha = 1; }

/* ---- kyber power-ups: they float along the trail at chest height; ride through one to take it ---- */
const HP = { hp: 40, max: 100, lives: 3, shown: 40, flash: 0, gain: 0, lifeFlash: 0 };
const KYW = { green_cell: 1, ice_shard: 1, red_reactor: 1.3, purple_hex: 1, amber_charm: 1, blue_tube: 1, pink_twin: 1, toxic_canister: 1, prism_relic: 0.6, green_cluster: 1, magma_slab: 1, teal_pylon: 1 };
const KYGAP = { on: [1200, 2000], lots: [300, 520] };   // v26.11.1: gems about a quarter as often (Art: too many); Lots is the old On
const KY = { list: [], next: null, cam: null, key: '', pops: [], sparks: [], rings: [] };
const kyCache = new Map();
function kyCv(kind, T, tod) { const key = (tod || E.tod) + '|' + kind; let cv = kyCache.get(key); if (cv) return cv;
  const A = KYART[kind], t = T.tint; cv = document.createElement('canvas'); cv.width = A.w; cv.height = A.h; const cx = cv.getContext('2d'), id = cx.createImageData(A.w, A.h), d = id.data;
  for (let i = 0; i < A.w * A.h; i++) { const n = A.ix[i]; if (n < 0) continue; const c = A.fl[n] === 'g' ? A.rgb[n] : A.rgb[n].map((v, k) => v * Math.max(t[k], 0.55)); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
  cx.putImageData(id, 0, 0); kyCache.set(key, cv); return cv; }
function pickKyber() { let tot = 0; for (const k in KYW) tot += KYW[k]; let r = Math.random() * tot; for (const k in KYW) { r -= KYW[k]; if (r <= 0) return k; } return 'green_cell'; }
/* v26.3: pickup feedback and magic. Our own pixel effects, inspired by the Feedback and Magic groups on Sprite Fusion's pixel-art VFX page:
   gems get pulled in, sparkles home into him, heal crosses rise, a power-up aura runs up his outline, a golden pillar for full HP and a hex shield for +1 life */
const VFX = { homers: [], crosses: [], aura: null, pillar: null, shield: null, tint: 0 };
const SHRX = 48, SHRY = 44;
const SHC = (() => { const out = []; for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const x = i * 4, y = j * 4 + (i & 1 ? 2 : 0), e = Math.hypot(x / SHRX, y / SHRY); if (e <= 1 && e > 0.66) out.push({ x, y, e, vx: (Math.random() - 0.5) * 16 }); } return out; })();
const heroMid = () => { const [x, y] = riderAt(); return [x + 12, y + 8]; };   // world x and screen y of the middle of horse and rider
const vfxBoost = T => (T && T.night ? 1.3 : 1);
function glint(x, y, s, col, a = 1) { x = Math.round(x); y = Math.round(y); const g = bx.globalAlpha; bx.fillStyle = rgb(col);
  for (let i = 1; i <= s + 1; i++) { bx.globalAlpha = g * a * Math.max(0.15, 1 - (i - 1) / (s + 1)); if (i <= s) { bx.fillRect(x - i, y, 1, 1); bx.fillRect(x + i, y, 1, 1); } bx.fillRect(x, y - i, 1, 1); bx.fillRect(x, y + i, 1, 1); }
  bx.globalAlpha = g * a; bx.fillStyle = 'rgb(255,255,240)'; bx.fillRect(x, y, 1, 1); if (s >= 3) { bx.fillRect(x - 1, y, 3, 1); bx.fillRect(x, y - 1, 1, 3); } bx.globalAlpha = g; }
function hexCell(x, y) { bx.fillRect(x - 1, y - 1, 3, 1); bx.fillRect(x - 1, y + 2, 3, 1); bx.fillRect(x - 2, y, 1, 2); bx.fillRect(x + 2, y, 1, 2); }
function pxRing(cx, cy, rx, ry, n) { for (let a = 0; a < n; a++) { const t = a / n * TAU; bx.fillRect(Math.round(cx + Math.cos(t) * rx), Math.round(cy + Math.sin(t) * ry), 1, 1); } }
const outlines = new WeakMap();
function outlineOf(cv) { let o = outlines.get(cv); if (o) return o; o = [];
  try { const w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 40;
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) o.push(x, y); } catch (e) { o = []; }
  outlines.set(cv, o); return o; }
function auraOutline(cv, x, y, T) { const A = VFX.aura; if (!A) return; const u = A.t / A.life, o = outlineOf(cv); if (!o.length) return;
  const op = bx.globalCompositeOperation; bx.globalCompositeOperation = 'lighter'; bx.fillStyle = rgb(A.col);
  const k = Math.sin(Math.PI * Math.min(1, u * 1.15)) * vfxBoost(T), band = cv.height * (1 - (A.t * 1.8 % 1));   // a bright band sweeps up his outline
  for (let i = 0; i < o.length; i += 2) { const near = Math.abs(o[i + 1] - band) < 6; bx.globalAlpha = Math.min(1, (near ? 0.95 : 0.45) * k); bx.fillRect(x + o[i], y + o[i + 1], 1, 1); }
  bx.globalAlpha = 1; bx.globalCompositeOperation = op; }
function stepVfx(dt) {
  VFX.tint = Math.max(0, VFX.tint - dt);
  for (const A of ['aura', 'pillar', 'shield']) if (VFX[A]) { VFX[A].t += dt; if (VFX[A].t >= VFX[A].life) VFX[A] = null; }
  for (const c of VFX.crosses) c.t += dt; VFX.crosses = VFX.crosses.filter(c => c.t < c.life);
  const [tx, ty] = riderAt();
  for (const h of VFX.homers) { h.t += dt; if (h.t < h.d) continue; h.px = h.x; h.py = h.y;
    const dx = tx + 2 - h.x, dy = ty + 2 - h.y, dd = Math.hypot(dx, dy) || 1, sp = 90 + (h.t - h.d) * 420, k = Math.min(1, dt * 7);
    h.vx += (dx / dd * sp - h.vx) * k; h.vy += (dy / dd * sp - h.vy) * k; h.x += h.vx * dt; h.y += h.vy * dt; if (dd < 5) h.done = true; }
  VFX.homers = VFX.homers.filter(h => !h.done && h.t < 1.4); }
function stepKyber(dt) {
  stepVfx(dt);
  for (const p of KY.pops) p.t += dt; KY.pops = KY.pops.filter(p => p.t < 1.4);
  for (const p of KY.sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 3; p.vy *= 1 - dt * 3; } KY.sparks = KY.sparks.filter(p => p.t < p.life);
  for (const r of KY.rings) r.t += dt; KY.rings = KY.rings.filter(r => r.t < 0.35);
  HP.flash = Math.max(0, HP.flash - dt); HP.lifeFlash = Math.max(0, HP.lifeFlash - dt); HP.shown += (HP.hp - HP.shown) * Math.min(1, dt * 4); if (Math.abs(HP.hp - HP.shown) < 0.3) HP.shown = HP.hp;
  const lv = B.mode === 'build' ? 'off' : E.kyber, cam = S.cam || 0;
  if (lv === 'off') { KY.list.length = 0; KY.next = null; return; }
  const key = lv; if (KY.next === null || KY.cam === null || KY.key !== key || Math.abs(cam - KY.cam) > 50) { KY.list.length = 0; KY.next = cam + rnd(lv === 'lots' ? 150 : 500, lv === 'lots' ? 260 : 900); KY.key = key; }   // v26.11.1: the first gem is further off too
  KY.cam = cam; const gap = KYGAP[lv] || KYGAP.on;
  while (KY.next < cam + W + 60) { KY.list.push({ k: pickKyber(), x: KY.next, ph: Math.random() * TAU }); KY.next += rnd(gap[0], gap[1]); }
  const [rx, ry0] = riderAt(), ry = ry0 + jumpLift();   // v25.2: the gems keep their own height on the trail; a jump doesn't lift them
  for (const q of KY.list) { if (q.got) continue; const d = q.x - rx; if (d < 42 && d > -6) {   // v26.3: gems close ahead get pulled into him
      const p = Math.min(1, Math.max(0, (42 - d) / 34)); q.pull = Math.max(q.pull || 0, p * p); q.x += (rx - q.x) * Math.min(1, dt * 9 * q.pull); q.dy = (ry0 - ry) * q.pull * q.pull;
      (q.tr || (q.tr = [])).unshift([q.x, q.dy]); if (q.tr.length > 5) q.tr.length = 5; } }
  for (const q of KY.list) if (!q.got && rx >= q.x - 4) { q.got = true; takeKyber(q, ry + (q.dy || 0)); }
  KY.list = KY.list.filter(q => !q.got && q.x > cam - 40); }
function takeKyber(q, ry) {
  const K = KYBER[q.k], col = K.glow, y = ry - 12; let msg; sfx(K.fx === 'life' ? 'kyber_life' : 'kyber');   // v26.11
  if (K.fx === 'life') { HP.lives = Math.min(9, HP.lives + 1); HP.lifeFlash = 0.9; msg = '+1 LIFE'; }
  else { const before = HP.hp; HP.hp = K.fx === 'full' ? HP.max : Math.min(HP.max, HP.hp + K.amt); HP.gain = HP.hp - before; HP.flash = 0.8; msg = K.fx === 'full' ? 'FULL HP' : HP.gain ? '+' + HP.gain + ' HP' : 'HP FULL'; }
  KY.pops.push({ msg, dx: q.x - riderAt()[0], y: y - 10, t: 0, col: K.fx === 'life' ? [255, 110, 110] : col });
  KY.rings.push({ x: q.x, y, t: 0, col });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.random() * 0.3, sp = rnd(30, 80); KY.sparks.push({ x: q.x, y, vx: Math.cos(a) * sp + 20, vy: Math.sin(a) * sp, t: 0, life: rnd(0.3, 0.55), col: i % 3 ? col : [255, 255, 230] }); }
  vfxPickup(q, K, y); }
function vfxPickup(q, K, y) {   // v26.3
  const col = K.fx === 'life' ? [255, 110, 110] : K.fx === 'full' ? [255, 214, 120] : K.glow, hot = col.map(v => Math.min(255, v * 0.5 + 140));
  for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, r = rnd(8, 18), s = rnd(40, 90); VFX.homers.push({ x: q.x + Math.cos(a) * r, y: y + Math.sin(a) * r, px: q.x, py: y, vx: Math.cos(a) * s + 30, vy: Math.sin(a) * s, t: 0, d: 0.06 + i * 0.035, col: i % 2 ? hot : col, s: i % 3 ? 1 : 2 }); }
  VFX.aura = { t: 0, life: K.fx === 'full' ? 1.6 : 1.2, col, seed: Math.random() * 100 };
  if (K.fx !== 'life') { const n = K.fx === 'full' ? 9 : K.amt >= 20 ? 6 : 4; for (let i = 0; i < n; i++) VFX.crosses.push({ dx: rnd(-22, 40), dy: rnd(-6, 34), t: -i * 0.08, life: 0.95, rise: rnd(16, 28), big: i % 3 === 0, col }); }
  if (K.fx === 'full') { VFX.pillar = { t: 0, life: 1.0, hit: false }; }
  if (K.fx === 'life') VFX.shield = { t: 0, life: 1.55, col: [255, 120, 120] }; }
function drawKyber(cam, T) {
  const ry = riderAt()[1] + jumpLift() - 12, op = bx.globalCompositeOperation;   // v25.2: chest height on the ground, not in the air
  for (const q of KY.list) { const A = KYART[q.k], x = Math.round(q.x - cam), bob = Math.round(Math.sin(S.clock * 2.4 + q.ph) * 2 * (1 - (q.pull || 0))), y = Math.round(ry + bob + (q.dy || 0)); if (x < -20 || x > W + 20) continue;
    const col = KYBER[q.k].glow, pulse = 0.75 + 0.25 * Math.sin(S.clock * 5 + q.ph);
    if (q.tr && q.tr.length > 1) { bx.globalCompositeOperation = 'lighter'; bx.fillStyle = rgb(col); q.tr.forEach(([tx, tdy], n) => { if (!n) return; bx.globalAlpha = 0.5 * (1 - n / q.tr.length) * vfxBoost(T); bx.fillRect(Math.round(tx - cam) + 2, Math.round(ry + tdy) - 1, 3, 3); }); bx.globalAlpha = 1; bx.globalCompositeOperation = op; }
    bx.globalCompositeOperation = 'lighter'; bx.fillStyle = rgb(col); for (const [r, a] of [[13, 0.07], [9, 0.1], [5, 0.14]]) { bx.globalAlpha = a * pulse * (T.night ? 1.5 : 1); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(x - w, y + dy, w * 2, 1); } }
    bx.globalAlpha = 1; bx.globalCompositeOperation = op;
    bx.drawImage(kyCv(q.k, T), x - (A.w >> 1), y - (A.h >> 1));
    const gp = (S.clock * 7 + q.ph * 3) % 16, gs = [1, 2, 3, 2, 1][Math.floor(gp)] || 0; if (gs) glint(x + (A.w >> 1) - 2, y - (A.h >> 1) + 2, gs, col);   // v26.3: a 4-point glint that grows and shrinks
  }
  drawVfx(cam, T);
  for (const r of KY.rings) { const rr = 4 + r.t / 0.35 * 16, x = r.x - cam; bx.globalAlpha = 1 - r.t / 0.35; bx.fillStyle = rgb(r.col); for (let a = 0; a < 40; a++) { const t = a / 40 * TAU; bx.fillRect(Math.round(x + Math.cos(t) * rr), Math.round(r.y + Math.sin(t) * rr * 0.8), 1, 1); } }
  for (const p of KY.sparks) { bx.globalAlpha = 1 - p.t / p.life; bx.fillStyle = rgb(p.col); bx.fillRect(Math.round(p.x - cam), Math.round(p.y), p.t < 0.15 ? 2 : 1, 1); }
  bx.globalAlpha = 1;
  const rx0 = riderAt()[0]; for (const p of KY.pops) { const a = p.t < 1 ? 1 : 1 - (p.t - 1) / 0.4, y = Math.round(p.y - Math.min(1, p.t * 2) * 10), w = pxw(p.msg); bx.globalAlpha = a; pxText(bx, p.msg, Math.max(2, Math.min(W - w - 2, Math.round(rx0 + p.dx - cam - w / 2))), y, p.col, 1); } bx.globalAlpha = 1; }

function drawVfx(cam, T) {   // v26.3
  const op = bx.globalCompositeOperation, bo = vfxBoost(T), [mx, my] = heroMid(), X = Math.round(mx - cam), Y = Math.round(my), [rxw, ryc] = riderAt();
  bx.globalCompositeOperation = 'lighter';
  const Sh = VFX.shield; if (Sh) { const t = Sh.t, hot = Sh.col.map(v => Math.min(255, v * 0.45 + 150));   // hex dome: forms from the ground up, holds, then shatters
    const breakAt = 1.05, sweep = ((t * 1.5) % 1) * 2 * SHRY - SHRY;
    if (t < breakAt) { const f = Math.min(1, t / 0.4); bx.fillStyle = rgb(Sh.col);
      for (let dy = -SHRY; dy <= SHRY; dy++) { const yy = Y + dy; if (yy > GROUND) break; if ((dy + SHRY) / (2 * SHRY) < 1 - f) continue; const w = Math.round(SHRX * Math.sqrt(1 - dy * dy / (SHRY * SHRY))); bx.globalAlpha = 0.07 * bo; bx.fillRect(X - w, yy, w * 2, 1); bx.globalAlpha = 0.7 * bo; bx.fillRect(X - w, yy, 1, 1); bx.fillRect(X + w - 1, yy, 1, 1); } }
    for (const c of SHC) { let x = X + c.x, y = Y + c.y, a;
      if (t < breakAt) { const k = (t - (1 - (c.y + SHRY) / (2 * SHRY)) * 0.4) / 0.08; if (k <= 0) continue; a = Math.min(1, k) * (0.25 + 0.6 * (c.e - 0.66) / 0.34); if (Math.abs(c.y - sweep) < 5) a += 0.45; }
      else { const u = (t - breakAt) / (Sh.life - breakAt); a = (1 - u) * 0.9; x += c.x * u * 0.8 + c.vx * u; y += c.y * u * 0.5 + 26 * u * u; }
      if (y > GROUND) continue; bx.globalAlpha = Math.min(1, a * bo); bx.fillStyle = rgb(a > 0.6 ? hot : Sh.col); hexCell(Math.round(x), Math.round(y)); }
    if (t >= breakAt && t < breakAt + 0.16) { const u = (t - breakAt) / 0.16; bx.globalAlpha = (1 - u) * bo; bx.fillStyle = 'rgb(255,240,240)'; pxRing(X, Y, SHRX + u * 10, SHRY + u * 9, 120); } }
  const Au = VFX.aura; if (Au) { const u = Au.t / Au.life, k = Math.sin(Math.PI * Math.min(1, u * 1.1)) * bo;   // power-up: streaks run up around him and a ring opens on the ground
    bx.fillStyle = rgb(Au.col); for (let i = 0; i < 16; i++) { const sx = X + Math.round(Math.sin(i * 7.3 + Au.seed) * 40), top = Y - 40, ph = ((Au.t * (1.3 + (i % 4) * 0.25) + i * 0.37) % 1), sy = Math.round(GROUND - ph * (GROUND - top)), len = 3 + (i % 3) * 2; bx.globalAlpha = 0.55 * k * (1 - ph * 0.6); bx.fillRect(sx, sy, 1, len); }
    const rr = 10 + Math.min(1, u * 1.6) * 40; bx.globalAlpha = 0.6 * k * (1 - u * 0.7); pxRing(X, GROUND, rr, rr * 0.13, 90); bx.globalAlpha = 0.35 * k * (1 - u); pxRing(X, GROUND, rr * 0.7, rr * 0.09, 70); }
  const Pi = VFX.pillar; if (Pi) { const t = Pi.t, gold = [255, 206, 110], hit = 0.12;   // holy light: a golden pillar slams down on him, then fades
    if (t < hit) { const yb = Math.round(t / hit * GROUND); bx.globalAlpha = 0.9 * bo; bx.fillStyle = 'rgb(255,248,220)'; bx.fillRect(X - 1, 0, 2, yb); bx.globalAlpha = 0.4 * bo; bx.fillStyle = rgb(gold); bx.fillRect(X - 3, 0, 6, yb); }
    else { if (!Pi.hit) { Pi.hit = true; VFX.tint = 0.14; for (let i = 0; i < 18; i++) { const s = rnd(50, 120) * (i % 2 ? 1 : -1); KY.sparks.push({ x: mx + rnd(-4, 4), y: GROUND - 1, vx: s, vy: rnd(-45, -8), t: 0, life: rnd(0.4, 0.8), col: i % 3 ? gold : [255, 250, 230] }); } }
      const u = (t - hit) / (Pi.life - hit), w = Math.round(u < 0.15 ? 6 + u / 0.15 * 14 : 20 * Math.max(0, 1 - (u - 0.15) / 0.85) ** 0.7), fl = 0.85 + 0.15 * Math.sin(t * 60);
      bx.fillStyle = rgb(gold); for (let dx = -w; dx <= w; dx++) { bx.globalAlpha = 0.45 * (1 - Math.abs(dx) / (w + 1)) ** 1.6 * fl * bo * (1 - u * 0.5); bx.fillRect(X + dx, 0, 1, GROUND + 1); }
      bx.fillStyle = 'rgb(255,250,232)'; bx.globalAlpha = 0.8 * fl * bo * (1 - u); bx.fillRect(X - Math.max(1, w >> 3), 0, Math.max(2, w >> 2), GROUND + 1);
      const sr = 6 + Math.min(1, u * 2.2) * 70; bx.fillStyle = rgb(gold); bx.globalAlpha = 0.8 * (1 - Math.min(1, u * 1.8)) * bo; pxRing(X, GROUND, sr, sr * 0.12, 140);
      for (let i = 0; i < 8; i++) { const ph = (t * 0.9 + i / 8) % 1; glint(X + Math.round(Math.sin(i * 5.1) * w * 0.7), Math.round(GROUND - ph * 120), i % 3 ? 1 : 2, gold, 0.8 * (1 - u)); } } }
  bx.globalCompositeOperation = op;
  for (const c of VFX.crosses) { if (c.t < 0) continue; const u = c.t / c.life, a = Math.min(1, u * 8) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1), x = Math.round(rxw + c.dx - cam), y = Math.round(ryc + c.dy - c.rise * (1 - (1 - u) * (1 - u)));   // heal crosses rise around him
    const n = c.big ? 2 : 1; bx.globalAlpha = a * 0.9; bx.fillStyle = 'rgb(13,7,9)'; bx.fillRect(x - n - 1, y - 1, 2 * n + 3, 3); bx.fillRect(x - 1, y - n - 1, 3, 2 * n + 3);
    bx.fillStyle = rgb(c.col); bx.fillRect(x - n, y, 2 * n + 1, 1); bx.fillRect(x, y - n, 1, 2 * n + 1); if (c.big) { bx.fillStyle = 'rgb(255,255,240)'; bx.fillRect(x, y, 1, 1); } }
  bx.globalAlpha = 1; bx.globalCompositeOperation = 'lighter';
  for (const h of VFX.homers) { if (h.t < h.d) continue; const x = h.x - cam, px = h.px - cam; bx.globalAlpha = 0.45 * bo; bx.fillStyle = rgb(h.col); bx.fillRect(Math.round((x + px) / 2), Math.round((h.y + h.py) / 2), 1, 1); bx.globalAlpha = 1; glint(x, h.y, h.s, h.col, Math.min(1, bo)); }   // sparkles home into him
  if (VFX.tint) { bx.globalAlpha = VFX.tint / 0.14 * 0.12; bx.fillStyle = 'rgb(255,214,140)'; bx.fillRect(0, 0, W, H); }
  bx.globalAlpha = 1; bx.globalCompositeOperation = op; }

/* ---- a little pixel font and icons for the meters ---- */
const F35 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100110101010', 7: '111001010010010', 8: '010101010101010', 9: '010101011001110', '+': '000010111010000', '-': '000000111000000', '/': '001001010100100', ':': '000010000010000', x: '000101010101000', ' ': '000000000000000' };
const pxw = s => s.length * 4 - 1;
function pxText(c, s, x, y, col, k, shadow = true) { k = k || 1; const draw = (ox, oy, fill) => { c.fillStyle = fill; [...s].forEach((ch, n) => { const g = F35[ch] || F35[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(x + (n * 4 + i % 3) * k + ox, y + Math.floor(i / 3) * k + oy, k, k); }); };
  if (shadow) draw(k, k, 'rgb(13,7,9)'); draw(0, 0, rgb(col)); }
const MICON = {
  rev: ['.#######', '########', '###.....', '##......', '##......'], shot: ['..........', '##########', '#####.....', '###.......', '##........'], blast: ['.#####...', '#######.#', '####.####', '##..#.#..', '##.......'],
  whip: ['..###...', '.#...#..', '#.....#.', '#......#', '##......'], nade: ['..#..', '.###.', '#####', '#####', '.###.'],
  lever: ['.............', '#############', '####.........', '##.#.........', '##...........'], tesla: ['..#.#.#..#.', '##########.', '##.#.#.#..#', '##.........', '##.........'], blade: ['.........##', '.......###.', '.#..###....', '.###.......', '##.........'],
  buck: ['###########', '###########', '.####......', '.#..#......', '#....#.....'], iron: ['..........', '.########.', '##########', '.##..##...', '#..##..#..'], rocket: ['.##########', '###.#.#.###', '.##########', '..#........', '.###.......'] };
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
const MNAME = { rev: 'REVOLVER', shot: '12-GAUGE', lever: 'LEVER RIFLE', blast: 'BLASTER', tesla: 'LIGHTNING ROD', blade: 'ARC SABER', whip: 'BULLWHIP', nade: 'GRENADES' }, GNAME = { buck: 'GATLING x14', iron: 'CANNON x3', rocket: 'PLASMA x6' };
function pxIcon(c, rows, x, y, col, k) { c.fillStyle = 'rgb(13,7,9)'; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') c.fillRect(x + (i + 1) * k, y + (j + 1) * k, k, k); })); c.fillStyle = rgb(col); rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') c.fillRect(x + i * k, y + j * k, k, k); })); }
let meterK = 1;
function meterScale() { const w = screen.clientWidth || 0; meterK = w && w < 560 ? 2 : 1; }
new ResizeObserver(meterScale).observe(screen);
/* lives, HP and what he's carrying, top left, over the picture */
let hudm = null;
function drawMeters(c) { const on = E.hud !== 'off' && B.mode !== 'build'; if (on !== hudm) { hudm = on; document.body.classList.toggle('hudm', on); }
  if (E.hud === 'off' || B.mode === 'build' || (typeof tlShown === 'function' && tlShown())) return; const k = meterK, x0 = 4 * k, y0 = 4 * k;
  const gun = isRig() ? RD.rig : null, wl = 11 * k + pxw(MNAME[RD.wpn]) * k, gl = gun ? 13 * k + pxw(GNAME[gun]) * k : 0, pw = Math.max(8 * k + 66 * k + 4 * k + pxw('100') * k, 8 * k + wl, 8 * k + gl) + 6 * k, ph = (gun ? 37 : 29) * k;
  c.globalAlpha = 0.62; c.fillStyle = 'rgb(13,7,9)'; c.fillRect(x0, y0, pw, ph); c.globalAlpha = 1;
  c.fillStyle = 'rgb(106,48,24)'; c.fillRect(x0, y0, pw, k); c.fillRect(x0, y0 + ph - k, pw, k); c.fillRect(x0, y0, k, ph); c.fillRect(x0 + pw - k, y0, k, ph);
  c.fillStyle = 'rgb(192,106,50)'; for (const [rx, ry] of [[x0 + k, y0 + k], [x0 + pw - 2 * k, y0 + k], [x0 + k, y0 + ph - 2 * k], [x0 + pw - 2 * k, y0 + ph - 2 * k]]) c.fillRect(rx, ry, k, k);
  let x = x0 + 4 * k, y = y0 + 4 * k;
  const lf = HP.lifeFlash > 0 && Math.floor(HP.lifeFlash * 10) % 2 === 0, nH = Math.min(HP.lives, 5);
  for (let i = 0; i < nH; i++) { const hx = x + i * 9 * k, last = i === nH - 1 && lf; c.fillStyle = 'rgb(13,7,9)'; HEART.forEach((r, j) => [...r].forEach((ch, q) => { if (ch === '#') c.fillRect(hx + (q + 1) * k, y + (j + 1) * k, k, k); }));
    HEART.forEach((r, j) => [...r].forEach((ch, q) => { if (ch !== '#') return; c.fillStyle = last ? 'rgb(255,240,240)' : (q === 1 && j === 1) ? 'rgb(255,190,200)' : j > 2 ? 'rgb(176,32,48)' : 'rgb(242,72,86)'; c.fillRect(hx + q * k, y + j * k, k, k); })); }
  pxText(c, 'x' + HP.lives, x + nH * 9 * k + k, y + k, lf ? [255, 240, 240] : [252, 233, 184], k);
  y += 9 * k;
  pxText(c, 'HP', x, y, [252, 233, 184], k); const bx0 = x + 10 * k, bw = 56 * k, bh = 5 * k, f = HP.shown / HP.max, ff = HP.hp / HP.max;
  c.fillStyle = 'rgb(13,7,9)'; c.fillRect(bx0 - k, y - k, bw + 2 * k, bh + 2 * k); c.fillStyle = 'rgb(40,24,26)'; c.fillRect(bx0, y, bw, bh);
  const hc = ff > 0.5 ? [[60, 240, 130], [22, 120, 66]] : ff > 0.25 ? [[251, 202, 84], [176, 110, 30]] : [[242, 72, 86], [130, 24, 36]];
  if (ff > f) { c.fillStyle = HP.flash > 0 && Math.floor(HP.flash * 12) % 2 ? 'rgb(255,255,240)' : rgb(hc[0].map(v => v * 0.6 + 100)); c.fillRect(bx0, y, Math.round(bw * ff / k) * k, bh); }
  if (f > ff) { c.fillStyle = HP.hurt > 0 && Math.floor(HP.hurt * 12) % 2 ? 'rgb(255,255,240)' : 'rgb(242,72,86)'; c.fillRect(bx0, y, Math.round(bw * f / k) * k, bh); }   // v26.6: what he just lost
  const fw = Math.round(bw * Math.min(f, ff) / k) * k; c.fillStyle = rgb(hc[0]); c.fillRect(bx0, y, fw, bh); c.fillStyle = rgb(hc[1]); c.fillRect(bx0, y + bh - k, fw, k); c.fillStyle = 'rgb(255,255,240)'; if (fw > 2 * k) c.fillRect(bx0 + k, y + k, Math.max(0, fw - 3 * k), k);
  c.fillStyle = 'rgb(13,7,9)'; for (let s = 1; s < 10; s++) c.fillRect(bx0 + Math.round(bw * s / 10 / k) * k, y, k, bh);
  pxText(c, String(Math.round(HP.hp)), bx0 + bw + 4 * k, y, HP.flash > 0 ? [255, 255, 240] : [252, 233, 184], k);
  y += 9 * k;
  const hot = !!S.fire && Math.floor(S.clock * 14) % 2 === 0;
  pxIcon(c, MICON[RD.wpn], x, y, hot ? [255, 222, 128] : [252, 233, 184], k); pxText(c, MNAME[RD.wpn], x + (MICON[RD.wpn][0].length + 3) * k, y, hot ? [255, 222, 128] : [252, 202, 84], k);
  if (gun) { y += 8 * k; const gh = !!S.gfire && Math.floor(S.clock * 14) % 2 === 0; pxIcon(c, MICON[gun], x, y, gh ? [255, 222, 128] : [252, 233, 184], k); pxText(c, GNAME[gun], x + (MICON[gun][0].length + 2) * k, y, gh ? [255, 222, 128] : [67, 200, 207], k); } }

/* ---- v17 shots: faster, further, brighter. Bullets leave a hot streak, plasma and blaster bolts glow and splash where they land ---- */
const BFX = { sparks: [] };
function boltBurst(b, n, cols, sp, up) { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + rnd(-1.3, 1.3) * (up ? 1 : 2.4); BFX.sparks.push({ x: b.x, y: Math.min(b.y, GROUND + 6), vx: Math.cos(a) * rnd(0.3, 1) * sp + b.vx * 0.05, vy: Math.sin(a) * rnd(0.3, 1) * sp, age: 0, life: rnd(0.25, 0.6), c: cols[i % cols.length] }); } }
function stepBolts(dt) {
  for (const b of S.bolts) { b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt; const life = b.life || 0.9, floor = GROUND + 4 + ((b.x | 0) & 7);
    if (ckBolt(b, b.x - b.vx * dt, b.y - b.vy * dt)) continue;   // v26.6: shots hit clankers and their orbs
    if (b.y >= floor && b.vy > 0) { b.dead = true; b.y = floor;
      if (b.plasma) { boltBurst(b, 14, [RGB['!'], RGB['?'], RGB.c, [255, 255, 230]], 90, true); spawn(5, b.x); S.gglow = Math.max(S.gglow || 0, 0.04); }
      else if (b.blast) boltBurst(b, 10, [RGB.l, RGB.c, RGB.t], 70, true);
      else { boltBurst(b, b.pellet ? 2 : 5, [RGB.y, RGB.o, RGB.w], 60, true); spawn(b.pellet ? 1 : 3, b.x); } }
    else if (b.age >= life) { b.dead = true; if (b.plasma) boltBurst(b, 8, [RGB['!'], RGB['?']], 40); else if (b.blast) boltBurst(b, 6, [RGB.l, RGB.c], 34); } }
  S.bolts = S.bolts.filter(b => !b.dead && b.y > -40);
  for (const p of BFX.sparks) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; } BFX.sparks = BFX.sparks.filter(p => p.age < p.life); }
function drawBolts(cam) {
  const op = bx.globalCompositeOperation, halo = (x, y, r, col, a) => { bx.globalCompositeOperation = 'lighter'; bx.globalAlpha = a; bx.fillStyle = rgb(col); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); bx.fillRect(Math.round(x - w), Math.round(y + dy), w * 2, 1); } bx.globalCompositeOperation = op; };
  const night = TOD[E.tod].night;
  for (const b of S.bolts) { const sp = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / sp, uy = b.vy / sp, x = b.x - cam, y = b.y, fade = Math.min(1, 1.25 - b.age / (b.life || 0.9) * 0.5), seg = (i, w, h, col, a) => { bx.globalAlpha = a * fade; bx.fillStyle = rgb(col); bx.fillRect(Math.round(x - ux * i), Math.round(y - uy * i), w, h); };
    if (b.bullet) { for (let i = 18; i >= 0; i--) seg(i, i < 3 ? 2 : 1, i < 3 ? 2 : 1, i < 3 ? RGB.w : i < 7 ? RGB.y : i < 11 ? RGB.o : R.FIRE[4], i < 11 ? 1 : 0.5 - (i - 11) * 0.06); halo(x, y, 3, R.FIRE[9], night ? 0.35 : 0.2); continue; }
    if (b.pellet) { for (let i = 5; i >= 0; i--) seg(i, 1, 1, i < 1 ? RGB.w : i < 3 ? RGB.y : RGB.o, i < 4 ? 1 : 0.6); continue; }
    if (b.tracer) { for (let i = 14; i >= 0; i--) seg(i, i < 6 ? 2 : 1, i < 3 ? 2 : 1, i < 2 ? RGB.w : i < 6 ? RGB.y : RGB.o, i < 10 ? 1 : 0.55); halo(x, y, 3, R.FIRE[9], night ? 0.3 : 0.16); continue; }
    if (b.plasma) { for (let i = 22; i >= 3; i--) { const wob = Math.round(Math.sin(b.age * 40 + i * 0.7) * (i > 6 ? 1 : 0)); bx.globalAlpha = fade * (i < 12 ? 1 : 0.75 - (i - 12) * 0.06); bx.fillStyle = rgb(i < 8 ? RGB['!'] : RGB['?']); bx.fillRect(Math.round(x - ux * i), Math.round(y - uy * i) + wob - (i < 10 ? 1 : 0), 1, i < 10 ? 3 : i < 16 ? 2 : 1); }
      halo(x, y, 8, RGB['?'], (night ? 0.3 : 0.18) * fade); halo(x, y, 4, RGB['!'], 0.35 * fade);
      bx.globalAlpha = fade; bx.fillStyle = rgb(RGB['!']); bx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); bx.fillStyle = rgb(RGB.c); bx.fillRect(Math.round(x) - 1, Math.round(y) - 2, 3, 5); bx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 5, 3); bx.fillStyle = 'rgb(255,255,235)'; bx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
      if (Math.random() < 0.5) BFX.sparks.push({ x: b.x - ux * rnd(4, 14), y: b.y + rnd(-2, 2), vx: rnd(-10, 10), vy: rnd(-14, 4), age: 0, life: rnd(0.15, 0.35), c: RGB['?'] }); continue; }
    if (b.blast) { for (let i = 18; i >= 2; i--) seg(i, 1, i < 8 ? 3 : i < 13 ? 2 : 1, i < 7 ? RGB.l : RGB.t, i < 10 ? 1 : 0.7 - (i - 10) * 0.07);
      halo(x, y, 6, RGB.t, (night ? 0.28 : 0.16) * fade); halo(x, y, 3, RGB.l, 0.3 * fade);
      bx.globalAlpha = fade; bx.fillStyle = rgb(RGB.l); bx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 4, 3); bx.fillStyle = rgb(RGB.c); bx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 3); bx.fillRect(Math.round(x) - 2, Math.round(y), 4, 1); continue; } }
  for (const p of BFX.sparks) { bx.globalAlpha = Math.max(0, 1 - p.age / p.life); bx.fillStyle = rgb(p.c); bx.fillRect(Math.round(p.x - cam), Math.round(p.y), 1, 1); }
  bx.globalAlpha = 1; }

/* ---- v26.4: holo item cards ---- */
/* Cosmos holo item cards, pixel art. One card = base art + a foil mask + seeded shapes in 3 layers.
   Each frame: light the shapes whole (grating equation), stamp them into the card, then solve the
   perspective backward so each screen pixel takes exactly one card pixel. */
const HOLO = (() => {
  const CFG = { maxLean: 20, degPerPx: 1, grow: 1.07, layers: [0, 1.2, 2.4], orders: 8, groove: 1400, hues: 12, steps: 4, eye: 260, lamp: [-130, -150, 230] };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  // a fitted visible spectrum (piecewise fit of the CIE colour-matching look), 12 hues, 4 steps each
  function wl2rgb(l) { let r = 0, g = 0, b = 0;
    if (l < 440) { r = -(l - 440) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = -(l - 510) / 20; }
    else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = -(l - 645) / 65; } else r = 1;
    const f = l < 420 ? 0.4 + 0.6 * (l - 380) / 40 : l > 660 ? 0.4 + 0.6 * (700 - l) / 40 : 1;
    return [r, g, b].map(c => Math.pow(c * f, 0.8)); }
  const LMIN = 400, LMAX = 680;
  const HUE = []; for (let i = 0; i < CFG.hues; i++) { const base = wl2rgb(LMIN + i * (LMAX - LMIN) / (CFG.hues - 1));
    HUE.push([0.34, 0.56, 0.8, 1].map((k, s) => base.map(c => Math.round(255 * Math.min(1, c * k + (s === 3 ? 0.28 : s === 2 ? 0.08 : 0)))))); }
  const NEU = [[46, 50, 66], [104, 110, 132], [176, 182, 202], [248, 248, 255]];
  const hueOf = l => Math.max(0, Math.min(CFG.hues - 1, Math.round((l - LMIN) / (LMAX - LMIN) * (CFG.hues - 1))));
  // grating: d(sin thL - sin thV) = n lambda, angles on opposite sides of the normal, so sin thL - sin thV = L.g + V.g
  function grate(L, V, phi) { const gx = Math.cos(phi), gy = Math.sin(phi), sg = Math.abs(L[0] * gx + L[1] * gy + V[0] * gx + V[1] * gy), st = -L[0] * gy + L[1] * gx - V[0] * gy + V[1] * gx;
    const along = Math.exp(-((st / 0.9) ** 2));
    for (let n = 1; n <= CFG.orders; n++) { const l = CFG.groove * sg / n; if (l >= LMIN && l <= LMAX) return { hue: hueOf(l), I: along / Math.sqrt(n), n, l }; if (l < LMIN) break; }
    return null; }
  function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) | 0; s = (s >>> 0) % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  function shapeCells(kind, r) { const c = [];
    if (kind === 'speck') c.push([0, 0]);
    else if (kind === 'disc') { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) c.push([x, y]); }
    else if (kind === 'ring') { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (Math.abs(d - r) < 0.55) c.push([x, y]); } }
    else if (kind === 'diamond') { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r) c.push([x, y]); }
    else if (kind === 'star4') { c.push([0, 0]); for (let i = 1; i <= r; i++) c.push([i, 0], [-i, 0], [0, i], [0, -i]); }
    else if (kind === 'star8') { c.push([0, 0]); for (let i = 1; i <= r; i++) c.push([i, 0], [-i, 0], [0, i], [0, -i]); for (let i = 1; i < r; i++) c.push([i, i], [-i, i], [i, -i], [-i, -i]); }
    else if (kind === 'swirl') { const n = 6 + r * 2; for (let i = 0; i < n; i++) { const a = i * 0.75, rr = 0.5 + i * 0.5; c.push([Math.round(Math.cos(a) * rr), Math.round(Math.sin(a) * rr)]); } }
    return c; }
  // card: { w, h, base: Uint8ClampedArray rgba (w*h*4), mask: Uint8Array (1 = foil), id }
  function scatter(card) { const R = rng(card.id), out = [], n = Math.round(card.w * card.h / (card.density || 40));
    const kinds = [['speck', 34], ['disc', 15], ['ring', 12], ['diamond', 11], ['star4', 11], ['star8', 8], ['swirl', 9]], tot = kinds.reduce((a, k) => a + k[1], 0);
    for (let i = 0; i < n; i++) { let q = R() * tot, kind = 'speck'; for (const [k, w] of kinds) { q -= w; if (q <= 0) { kind = k; break; } }
      const r = kind === 'speck' ? 0 : kind === 'disc' ? 1 + Math.floor(R() * 2) : kind === 'ring' ? 2 + Math.floor(R() * 2) : kind === 'diamond' ? 1 + Math.floor(R() * 2) : kind === 'swirl' ? 1 + Math.floor(R() * 2) : 2 + Math.floor(R() * 2);
      out.push({ kind, r, x: Math.floor(R() * card.w), y: Math.floor(R() * card.h), phi: R() * Math.PI, layer: Math.floor(R() * 3), cells: shapeCells(kind, r) }); }
    out.sort((a, b) => b.layer - a.layer); return out; }
  // lean from the pointer's offset to the card's middle, in pixels; the corner under the pointer dips away
  const leanFrom = (dx, dy) => [Math.max(-CFG.maxLean, Math.min(CFG.maxLean, dx * CFG.degPerPx)), Math.max(-CFG.maxLean, Math.min(CFG.maxLean, dy * CFG.degPerPx))];
  function rot(ay, ax) { const a = ay * Math.PI / 180, b = -ax * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    // R = Ry(a) * Rx(b), as rows
    return [[ca, sa * sb, sa * cb], [0, cb, -sb], [-sa, ca * sb, ca * cb]]; }
  const mul = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2], M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2], M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]];
  const mulT = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  function make(card) { card.shapes = card.shapes || scatter(card); card.tex = new Uint8ClampedArray(card.w * card.h * 4);
    card.ow = Math.ceil(card.w * CFG.grow) + 14; card.oh = Math.ceil(card.h * CFG.grow) + 14; return card; }
  // build the lit card texture for one lean (degrees about y and x)
  function light(card, ay, ax) { const { w, h, base, mask, tex } = card, M = rot(ay, ax), E = mulT(M, [0, 0, CFG.eye]), Lp = mulT(M, CFG.lamp), cx = w / 2, cy = h / 2;
    const LV = (u, v) => [norm([Lp[0] - u, Lp[1] - v, Lp[2]]), norm([E[0] - u, E[1] - v, E[2]])];
    const put = (i, c) => { tex[i * 4] = c[0]; tex[i * 4 + 1] = c[1]; tex[i * 4 + 2] = c[2]; tex[i * 4 + 3] = 255; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x;
      if (!mask[i]) { tex[i * 4] = base[i * 4]; tex[i * 4 + 1] = base[i * 4 + 1]; tex[i * 4 + 2] = base[i * 4 + 2]; tex[i * 4 + 3] = base[i * 4 + 3]; continue; }
      const [L, V] = LV(x + 0.5 - cx, y + 0.5 - cy), t = BAYER[(y & 3) * 4 + (x & 3)];
      const hx = L[0] + V[0], hy = L[1] + V[1], glare = Math.exp(-(hx * hx + hy * hy) / (0.075 * 0.075));   // the lamp's mirror spot
      const gs = Math.floor(glare * 4 + t);
      if (gs >= 1) { put(i, NEU[Math.min(3, gs)]); continue; }
      const f = grate(L, V, 0), s = f ? Math.floor(f.I * 0.75 + t) : 0;   // plain film: one horizontal grating, kept dim so the shapes lead
      const ink = [base[i * 4], base[i * 4 + 1], base[i * 4 + 2]], lum = ink[0] * 0.3 + ink[1] * 0.55 + ink[2] * 0.15;   // the ink printed on the foil shows where the film is dark
      put(i, s >= 1 ? HUE[f.hue][lum > 70 ? 1 : 0] : ink); }
    const Vc = norm([E[0], E[1], E[2]]), flares = [];
    for (const S of card.shapes) { const d = CFG.layers[S.layer], ox = Math.round(d * Vc[0] / Vc[2]), oy = Math.round(d * Vc[1] / Vc[2]), sx = S.x + ox, sy = S.y + oy;
      const [L, V] = LV(sx + 0.5 - cx, sy + 0.5 - cy), f = grate(L, V, S.phi);   // lit whole, once; no visible order leaves it dull silver
      const flare = !!f && (S.kind === 'star4' || S.kind === 'star8') && f.I > 0.86;
      const cells = flare ? shapeCells(S.kind, S.r + 2) : S.cells;
      for (const [dx, dy] of cells) { const X = sx + dx, Y = sy + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const i = Y * w + X; if (!mask[i]) continue;
        const t = BAYER[(Y & 3) * 4 + (X & 3)]; if (!f) { put(i, NEU[1]); continue; } const s = flare ? 4 : Math.max(1, Math.floor(f.I * 4 + t)); put(i, flare && dx === 0 && dy === 0 ? NEU[3] : HUE[f.hue][Math.min(3, s - 1)]); }
      if (flare) flares.push(S); }
    return { M, flares: flares.length }; }
  // backward perspective: every screen pixel takes one card pixel, nearest, no blending
  function project(card, M, out, ow, oh) { const { w, h, tex } = card, s = CFG.grow, D = CFG.eye, n = mul(M, [0, 0, 1]), ux = mul(M, [1, 0, 0]), vy = mul(M, [0, 1, 0]);
    for (let Y = 0; Y < oh; Y++) for (let X = 0; X < ow; X++) { const o = (Y * ow + X) * 4, px = (X + 0.5 - ow / 2) / s, py = (Y + 0.5 - oh / 2) / s;
      const dir = [px, py, -D], den = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2]; out[o + 3] = 0; if (Math.abs(den) < 1e-6) continue;
      const t = -(n[2] * D) / den, P = [dir[0] * t, dir[1] * t, D + dir[2] * t], u = P[0] * ux[0] + P[1] * ux[1] + P[2] * ux[2] + w / 2, v = P[0] * vy[0] + P[1] * vy[1] + P[2] * vy[2] + h / 2;
      const cxp = Math.floor(u), cyp = Math.floor(v); if (cxp < 0 || cyp < 0 || cxp >= w || cyp >= h) continue; const i = (cyp * w + cxp) * 4; if (!tex[i + 3]) continue;
      out[o] = tex[i]; out[o + 1] = tex[i + 1]; out[o + 2] = tex[i + 2]; out[o + 3] = 255; } }
  function render(card, dx, dy, out) { const [ay, ax] = leanFrom(dx, dy), L = light(card, ay, ax); project(card, L.M, out, card.ow, card.oh); return { ay, ax, flares: L.flares }; }
  return { CFG, make, render, leanFrom, HUE, NEU, scatter };
})();
/* v26.4: holo item cards. The card art: a steel foil frame with brass trim, a painted kyber scene, a parchment text box.
   The prism relic is drawn by hand as a crystal cluster; the other gems are their own sprite drawn at 2x with Scale2x, a rim light and an outline */
const HOLO_ART = { green_cell: { flav: ['PULLED FROM A', 'RAIL SIGNAL BOX'] }, ice_shard: { flav: ['CUT FROM THE', 'NORTH PASS ICE'] },
  red_reactor: { flav: ['A SECOND HEART', 'FOR A HARD RIDE'] }, purple_hex: { flav: ['SIX SIDES AND', 'NO SHADOW'] },
  amber_charm: { flav: ['SAP OF A TREE', 'LONG GONE'] }, blue_tube: { flav: ['DRINK IT SLOW,', 'RIDE IT FAST'] },
  pink_twin: { flav: ['TWO STONES', 'ON ONE STEM'] }, toxic_canister: { flav: ['BOG BREW.', 'DO NOT SHAKE'] },
  prism_relic: { flav: ['OLD WORLD GLASS', 'HUMS AT NIGHT'] }, green_cluster: { flav: ['GROWS WHERE', 'THE SLIME SLEEPS'] },
  magma_slab: { flav: ['STILL COOLING', 'AFTER 100 YEARS'] }, teal_pylon: { flav: ['TUNED TO THE', 'GULCH WIRES'] } };
const HBAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
function holoGlowOf(A) { let best = null, bl = -1; A.rgb.forEach((c, q) => { if (A.fl[q] !== 'g') return; const s = Math.max(...c) - Math.min(...c); if (s > bl) { bl = s; best = c; } }); return (best || [120, 255, 160]).slice(); }
/* the sprite at 2x by Scale2x on palette indices, so edges stay crisp and diagonals smooth */
function holoBig(A) { const w = A.w * 2, h = A.h * 2, ix = new Int16Array(w * h), at = (x, y) => x < 0 || y < 0 || x >= A.w || y >= A.h ? -1 : A.ix[y * A.w + x];
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const P = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
    let e0 = P, e1 = P, e2 = P, e3 = P; if (c === a && c !== d && a !== b) e0 = a; if (a === b && a !== c && b !== d) e1 = b; if (d === c && d !== b && c !== a) e2 = c; if (b === d && b !== a && d !== c) e3 = d;
    ix[(y * 2) * w + x * 2] = e0; ix[(y * 2) * w + x * 2 + 1] = e1; ix[(y * 2 + 1) * w + x * 2] = e2; ix[(y * 2 + 1) * w + x * 2 + 1] = e3; }
  return { w, h, ix, rgb: A.rgb, fl: A.fl }; }
/* stamp it: an outline, then each pixel with a warm rim where the lamp (up and left) catches an edge and a cool shade on the far edges */
function holoPutArt(B, ox, oy, set, own, cw, OUT, CR) { const at = (x, y) => x < 0 || y < 0 || x >= B.w || y >= B.h ? -1 : B.ix[y * B.w + x];
  const mix = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
  for (let y = -1; y <= B.h; y++) for (let x = -1; x <= B.w; x++) if (at(x, y) < 0 && (at(x + 1, y) >= 0 || at(x - 1, y) >= 0 || at(x, y + 1) >= 0 || at(x, y - 1) >= 0)) { set(ox + x, oy + y, OUT); own.add((oy + y) * cw + ox + x); }
  for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const q = at(x, y); if (q < 0) continue; let c = B.rgb[q].slice(); const lum = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
    if (lum > 40) { if (at(x - 1, y) < 0 || at(x, y - 1) < 0 || at(x - 1, y - 1) < 0) c = mix(c, [255, 250, 232], 0.42); else if (at(x + 1, y) < 0 || at(x, y + 1) < 0 || at(x + 2, y) < 0) c = mix(c, [28, 14, 52], 0.38); }
    if (B.fl[q] === 'g' && lum > 120 && ((x * 7 + y * 3) % 17 === 0)) c = CR[6];
    set(ox + x, oy + y, c); own.add((oy + y) * cw + ox + x); } }
function holoCardArt(kind, no, D) { const { KYART, KYBER, F35 } = D, bay = (x, y) => HBAY[(y & 3) * 4 + (x & 3)];
  const w = 96, h = 138, base = new Uint8ClampedArray(w * h * 4), mask = new Uint8Array(w * h);
  const set = (x, y, c, m = 0) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = y * w + x; base[i * 4] = c[0]; base[i * 4 + 1] = c[1]; base[i * 4 + 2] = c[2]; base[i * 4 + 3] = 255; mask[i] = m; };
  const get = (x, y) => { const i = y * w + x; return [base[i * 4], base[i * 4 + 1], base[i * 4 + 2], base[i * 4 + 3], mask[i]]; };
  const rect = (x, y, ww, hh, c, m) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) set(i, j, c, m); };
  const text = (s, x, y, c, sh) => { const d = (ox, oy, col) => [...s.toUpperCase()].forEach((ch, n) => { const g = F35[ch] || F35[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') set(x + n * 4 + i % 3 + ox, y + Math.floor(i / 3) + oy, col); }); if (sh) d(1, 1, sh); d(0, 0, c); };
  const tw = s => s.length * 4 - 1;
  const INK = [16, 10, 14], BR = [[58, 34, 20], [118, 74, 38], [186, 128, 66], [240, 198, 126]], ST = [[34, 36, 48], [58, 62, 80], [92, 98, 120]];
  const G = holoGlowOf(KYART[kind]), C = [0.16, 0.32, 0.52, 0.76, 1].map(f => G.map(v => Math.round(v * f))); C.push(G.map(v => Math.round(v * 0.35 + 255 * 0.65)));
  const K = KYBER[kind];
  // card edge, steel foil frame, brass bevels
  rect(0, 0, w, h, INK, 0);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) set(x, y, ST[(x + y) % 7 === 0 ? 2 : 1], 1);
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [w - 1, 0], [w - 2, 0], [w - 1, 1], [0, h - 1], [1, h - 1], [0, h - 2], [w - 1, h - 1], [w - 2, h - 1], [w - 1, h - 2]]) { const i = y * w + x; base[i * 4 + 3] = 0; mask[i] = 0; }
  const bevel = (x, y, ww, hh) => { for (let i = x; i < x + ww; i++) { set(i, y, BR[3]); set(i, y + hh - 1, BR[1]); } for (let j = y; j < y + hh; j++) { set(x, j, BR[2]); set(x + ww - 1, j, BR[1]); } };
  bevel(3, 3, w - 6, h - 6);
  const rivet = (x, y) => { set(x, y, BR[3]); set(x + 1, y, BR[2]); set(x, y + 1, BR[2]); set(x + 1, y + 1, BR[0]); };
  for (const [x, y] of [[5, 5], [w - 7, 5], [5, h - 7], [w - 7, h - 7]]) rivet(x, y);
  // name plate
  rect(8, 7, w - 16, 11, INK, 0); bevel(8, 7, w - 16, 11); rect(9, 8, w - 18, 9, [30, 20, 26], 0);
  text(K.name, 12, 10, [252, 233, 184], [8, 4, 6]);
  // rarity star and kyber mark at the right of the plate
  const star = [[2, 0], [2, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [1, 4], [3, 4]]; star.forEach(([a, b]) => set(w - 17 + a, 10 + b, K.fx === 'full' || K.fx === 'life' ? [255, 214, 110] : K.amt >= 20 ? [214, 222, 236] : [196, 138, 92]));
  // picture window: bezel, then the foil sky, mesas on the horizon
  const PX = 8, PY = 20, PW = w - 16, PH = 64;
  rect(PX - 1, PY - 1, PW + 2, PH + 2, INK, 0); bevel(PX - 1, PY - 1, PW + 2, PH + 2);
  const SKY = [[22, 16, 40], [36, 24, 60], [58, 36, 78], [92, 52, 88]];
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const u = y / (PH - 1), lv = Math.min(3, Math.floor(u * 3.2 + bay(x, y))); set(PX + x, PY + y, SKY[lv], 1); }
  const mesa = x => { const t = x / PW; return PH - 9 - Math.round(4 * Math.max(0, 1 - Math.abs(t - 0.18) * 7) + 7 * (t > 0.62 && t < 0.86 ? 1 : 0) + 2 * Math.sin(x * 0.9) * 0.5); };
  for (let x = 0; x < PW; x++) for (let y = mesa(x); y < PH; y++) set(PX + x, PY + y, y < mesa(x) + 1 ? [54, 30, 44] : [28, 16, 26], 1);
  // the kyber: halo and rays behind, side crystals, main crystal, brass setting, orbit ring, shards
  const ART = HOLO_ART[kind], art = kind === 'prism_relic' ? null : holoBig(KYART[kind]), cx = PX + PW / 2, cy = art ? PY + PH - 6 - (art.h >> 1) : PY + 32;
  for (let y = PY; y < PY + PH; y++) for (let x = PX; x < PX + PW; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - (art ? cy : cy - 4), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ray = Math.pow(Math.max(0, Math.cos(a * 4)), 24) * Math.max(0, 1 - r / 34), halo = Math.pow(Math.max(0, 1 - r / 30), 1.4) * 0.8;
    if (halo > bay(x, y)) set(x, y, C[halo > 0.6 ? 3 : halo > 0.32 ? 2 : 1]); else if (ray * 0.9 > bay(x, y)) set(x, y, C[1]); }
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const fill = (P, col) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) if (inPoly(P, x + 0.5, y + 0.5)) set(x, y, typeof col === 'function' ? col(x, y) : col); };
  const own = new Set(); const mark = (P) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) if (inPoly(P, x + 0.5, y + 0.5)) own.add(y * w + x); };
  // crystal ramp, hue-shifted: violet shadows, the gem's own colour in the middle, warm white light
  const mixc = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
  const CR = [mixc([26, 12, 52], G, 0.18), mixc([44, 22, 88], G, 0.42), mixc([40, 30, 110], G, 0.7), G, mixc(G, [255, 255, 236], 0.35), mixc(G, [255, 255, 236], 0.65), [255, 255, 240]];
  const OUT = [10, 8, 26];
  function crystal(ox, oy, s, sh, wide, core) { const X = (x, y) => [ox + (x + sh * y) * s, oy + y * s], ww = 9.5 * wide, m = ww * 0.34, top = -22, sh1 = -11, sh2 = 8, bot = 14;
    // faces lit by a lamp up and to the left: left faces bright, right faces in violet shadow
    const F = [[[0, top], [-ww, sh1], [-m, sh1], 6], [[0, top], [-m, sh1], [m, sh1], 5], [[0, top], [m, sh1], [ww, sh1], 3],
      [[-ww, sh1], [-m, sh1], [-m, sh2], [-ww, sh2], 4], [[-m, sh1], [m, sh1], [m, sh2], [-m, sh2], 3], [[m, sh1], [ww, sh1], [ww, sh2], [m, sh2], 1],
      [[-ww, sh2], [-m, sh2], [0, bot], 2], [[-m, sh2], [m, sh2], [0, bot], 1], [[m, sh2], [ww, sh2], [0, bot], 0]];
    const sil = [[0, top], [-ww, sh1], [-ww, sh2], [0, bot], [ww, sh2], [ww, sh1]].map(([x, y]) => X(x, y));
    const xs = sil.map(p => p[0]), ys = sil.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)) - 1; y <= Math.ceil(Math.max(...ys)) + 1; y++) for (let x = Math.floor(Math.min(...xs)) - 1; x <= Math.ceil(Math.max(...xs)) + 1; x++)
      if (!inPoly(sil, x + 0.5, y + 0.5) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inPoly(sil, x + a + 0.5, y + b + 0.5))) set(x, y, OUT);
    for (const f of F) { const pts = f.slice(0, -1).map(([x, y]) => X(x, y)); const sh0 = f[f.length - 1];
      // each face fades one step toward its lower edge, dithered, so faces read as glass, not flat paint
      const fy = pts.map(p => p[1]), y0 = Math.min(...fy), y1 = Math.max(...fy);
      fill(pts, (x, y) => CR[Math.max(0, sh0 - ((y - y0) / Math.max(1, y1 - y0) * 0.9 > bay(x, y) ? 1 : 0))]); }
    // ridges: lit edges on the left, dark seams on the right
    const edge = (a, b, col) => { const [x0, y0] = X(...a), [x1, y1] = X(...b), n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let k = 0; k <= n; k++) set(Math.round(x0 + (x1 - x0) * k / n - 0.5), Math.round(y0 + (y1 - y0) * k / n - 0.5), col); };
    edge([0, top + 1], [-m, sh1], CR[6]); edge([-m, sh1 + 1], [-m, sh2 - 1], CR[5]); edge([-ww + 0.6, sh1 + 1], [-ww + 0.6, sh2 - 1], CR[5]);
    edge([m, sh1 + 1], [m, sh2], CR[2]); edge([m, sh2], [0, bot - 1], CR[0]);
    mark(sil);
    if (core) { // a glow deep inside, inclusions, a hairline fracture, a hot spark at the tip
      for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) { if (!inPoly(sil, x + 0.5, y + 0.5)) continue;
        const px = (x + 0.5 - ox) / s - sh * ((y + 0.5 - oy) / s), py = (y + 0.5 - oy) / s, d = Math.hypot(px / 3, (py + 1) / 7);
        if (d < 1 && (1 - d) * 0.9 > bay(x, y)) set(x, y, d < 0.4 ? CR[6] : CR[5]); }
      for (const [a, b] of [[-5, -4], [3, 2], [-2, 5], [5, -6], [-6, 3]]) { const [x, y] = X(a, b); set(Math.round(x), Math.round(y), CR[6]); }
      for (let k = 0; k < 7; k++) { const [x, y] = X(2 + k * 0.9, -8 + k * 2.2); set(Math.round(x), Math.round(y), k % 3 === 2 ? CR[1] : CR[6]); }
      const [tx, ty] = X(0, top); for (let k = -3; k <= 3; k++) { if (k) { set(Math.round(tx) + k, Math.round(ty) - 1, Math.abs(k) > 1 ? CR[5] : CR[6]); set(Math.round(tx), Math.round(ty) - 1 + k, Math.abs(k) > 1 ? CR[5] : CR[6]); } } set(Math.round(tx), Math.round(ty) - 1, [255, 255, 255]); } }
  // orbit ring, back half
  const RR = art ? Math.max(24, (art.w >> 1) + 9) : 30, ring = (front) => { for (let a = 0; a < 160; a++) { const t = a / 160 * Math.PI * 2, x = cx + Math.cos(t) * RR, y = (art ? cy + 4 : cy - 1) + Math.sin(t) * 6 - Math.cos(t) * 2; if ((Math.sin(t) > 0) !== front) continue; if (a % 8 > 5) continue; set(Math.round(x), Math.round(y), front ? CR[5] : CR[2]); } };
  ring(false);
  if (!art) {
  // the cluster: back crystals, the two flankers leaning out, the heart crystal, small ones at the foot
  crystal(cx + 8, cy - 2, 0.55, -0.22, 0.9, false); crystal(cx - 7, cy + 1, 0.5, 0.25, 0.9, false);
  crystal(cx - 15, cy + 7, 0.7, 0.62, 0.95, false); crystal(cx + 15, cy + 8, 0.62, -0.58, 0.95, false);
  crystal(cx, cy + 2, 1, -0.04, 1.08, true);
  crystal(cx - 7, cy + 15, 0.32, 0.4, 1, false); crystal(cx + 21, cy + 16, 0.3, -0.5, 1, false); crystal(cx - 23, cy + 15, 0.26, 0.6, 1, false);
  }
  // a rock mound holds the roots, with a brass band hammered round it
  const FY = art ? PY + PH - 5 : cy + 24, mound = []; for (let k = 0; k <= 30; k++) { const t = k / 30, x = cx - 28 + t * 56; mound.push([x, FY - Math.sin(t * Math.PI) * (art ? 5 : 8) - Math.sin(t * 17) * 1.2]); } mound.push([cx + 28, FY + 3], [cx - 28, FY + 3]);
  const mxs = mound.map(p => p[0]), mys = mound.map(p => p[1]);
  for (let y = Math.floor(Math.min(...mys)) - 1; y <= FY + 4; y++) for (let x = Math.floor(Math.min(...mxs)) - 1; x <= Math.ceil(Math.max(...mxs)) + 1; x++) if (!inPoly(mound, x + 0.5, y + 0.5) && [[1, 0], [-1, 0], [0, -1]].some(([a, b]) => inPoly(mound, x + a + 0.5, y + b + 0.5))) set(x, y, INK);
  const RK = [[34, 24, 40], [58, 44, 62], [92, 74, 90], [132, 112, 124]];
  fill(mound, (x, y) => { const lv = (x < cx - 4 ? 0.7 : 0) + (FY + 2 - y) / (art ? 5 : 8) * 1.6 + bay(x, y) * 1.1 - ((x * 5 + y * 3) % 13 === 0 ? 1 : 0); return RK[Math.max(0, Math.min(3, Math.floor(lv)))]; }); mark(mound);
  for (let x = cx - 26; x <= cx + 26; x++) { const y = FY - 2; if (!inPoly(mound, x + 0.5, y + 0.5)) continue; set(x, y - 1, INK); set(x, y, x % 9 === 0 ? BR[3] : BR[2]); set(x, y + 1, BR[1]); set(x, y + 2, INK); }
  for (const rx of [-18, -6, 6, 18]) { set(cx + rx, FY - 2, BR[3]); set(cx + rx + 1, FY - 1, BR[0]); }
  for (const [x, y] of (art ? [[cx - 22, FY - 4], [cx + 23, FY - 3], [cx - 13, FY + 1], [cx + 16, FY + 1]] : [[cx - 19, cy + 18], [cx + 11, cy + 19], [cx - 1, cy + 25], [cx + 20, cy + 25], [cx - 12, cy + 25]])) { set(x, y, CR[3]); set(x + 1, y, CR[1]); set(x, y - 1, CR[6]); own.add(y * w + x); }
  if (art) holoPutArt(art, cx - (art.w >> 1), FY + 1 - art.h, set, own, w, OUT, CR);
  ring(true);
  // floating shards and twinkles
  for (const [x, y, c] of (art ? [[cx - 31, cy - 16, 4], [cx + 30, cy - 12, 3], [cx - 34, cy + 6, 3], [cx + 34, cy + 4, 4]] : [[cx - 22, cy - 18, 4], [cx + 21, cy - 14, 3], [cx - 25, cy + 2, 3], [cx + 26, cy + 3, 4], [cx + 6, cy - 31, 5]])) { [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([a, b]) => set(x + a, y + b, [8, 14, 22])); set(x, y, C[c]); set(x, y - 1, C[5]); }
  for (const [x, y] of (art ? [[cx - 24, cy - 24], [cx + 25, cy - 26]] : [[cx - 5, cy - 22], [cx + 18, cy - 24]])) { for (let k = -2; k <= 2; k++) { set(x + k, y, k ? C[4] : [255, 255, 240]); set(x, y + k, k ? C[4] : [255, 255, 240]); } }
  // text box
  const TY = PY + PH + 3, TH = h - TY - 9; rect(7, TY - 1, w - 14, TH + 2, INK, 0); bevel(7, TY - 1, w - 14, TH + 2);
  for (let y = TY; y < TY + TH; y++) for (let x = 8; x < w - 8; x++) set(x, y, (x * 7 + y * 13) % 23 === 0 ? [222, 200, 160] : [236, 220, 184], 0);
  const fx = K.fx === 'full' ? 'FULL HP' : K.fx === 'life' ? '+1 LIFE' : '+' + K.amt + ' HP', fxl = K.fx === 'full' ? 'RESTORES ALL HP' : K.fx === 'life' ? 'ONE MORE TRY' : 'HEALS ON PICKUP';
  // effect icon: a small gem
  [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]].forEach(([a, b]) => set(12 + a, TY + 4 + b, C[3])); set(13, TY + 4, C[5]);
  text(fx, 18, TY + 4, [140, 34, 30]); text(fxl, 12, TY + 11, [70, 50, 40]);
  for (let x = 12; x < w - 12; x++) if (x % 2) set(x, TY + 18, [176, 150, 116]);
  const flav = ART.flav; flav.forEach((l, n) => text(l, 12, TY + 21 + n * 7, [118, 94, 76]));
  text('KYBER', 12, h - 16, [70, 50, 40]); const nn = String(no).padStart(2, '0') + '/12'; text(nn, w - 12 - tw(nn), h - 16, [70, 50, 40]);
  // the character is never foil
  for (const i of own) mask[i] = 0;
  return { w, h, base, mask, id: kind, density: 48 }; }

/* v26.4: the holo cards in the gallery. Each card leans toward the pointer, 1 degree per card pixel from its middle, 20 at most, and eases back when it leaves */
const HOLOC = new Map();
function holoCard(kind, no) { let c = HOLOC.get(kind); if (!c) { c = HOLO.make(holoCardArt(kind, no, { KYART, KYBER, F35 })); HOLOC.set(kind, c); } return c; }
function galHoloHook(C) { const cv = C.cv; if (!cv.addEventListener) return;
  const at = e => { const r = cv.getBoundingClientRect(); if (!r.width) return; C.tx = (e.clientX - r.left) * cv.width / r.width - cv.width / 2; C.ty = (e.clientY - r.top) * cv.height / r.height - cv.height / 2; };
  cv.addEventListener('pointermove', at); cv.addEventListener('pointerdown', at);
  const off = () => { C.tx = 0; C.ty = 0; }; cv.addEventListener('pointerleave', off); cv.addEventListener('pointercancel', off); }
function galHoloDraw(C) { const dt = Math.max(0, Math.min(0.05, GAL.t - (C.lt || GAL.t))); C.lt = GAL.t; const e = C.drawn ? Math.min(1, dt * 14) : 1;
  if (C.drawn && C.dx === C.tx && C.dy === C.ty) return; const nx = C.dx + (C.tx - C.dx) * e, ny = C.dy + (C.ty - C.dy) * e;
  C.dx = Math.abs(nx - C.tx) < 0.1 ? C.tx : nx; C.dy = Math.abs(ny - C.ty) < 0.1 ? C.ty : ny;
  HOLO.render(C.holo, C.dx, C.dy, C.img.data); C.c.putImageData(C.img, 0, 0); C.drawn = true; }
/* ---- v17: the gallery. Every asset on its own card, breathing in place; riders, rigs, on foot, clankers, drones, kyber, slugs ---- */
const GAL = { open: false, tod: 'day', motion: 'breathe', t: 0, last: 0, cards: [], seed: 1, raf: 0, was: false, vis: new Set() };
const GMOT = [['breathe', 'Breathe'], ['walk', 'Walk in place'], ['trot', 'Trot or run in place'], ['gallop', 'Gallop or sprint in place'], ['rearfire', 'Rear up + fire ×3 (riders)'], ['attack', 'Attack (clankers)'], ['hit', 'Hit (clankers)'], ['death', 'Death (clankers)']];   // v26.7: three clanker-only moves
const GCKMOT = new Set(['attack', 'hit', 'death']), galMot = () => GCKMOT.has(GAL.motion) || GAL.motion === 'rearfire' ? 'breathe' : GAL.motion;   // v26.9: rear + fire is the riders' own   // v26.7: riders and rigs breathe through the clanker-only moves
const DNAME = { skull: 'Skull drone', scorp: 'Scorpion drone', bomber: 'Bomber', bird: 'Iron hawk', mother: 'Mothership' };
const COATN = { black: 'black', bay: 'bay', palomino: 'palomino', cyborg: 'cyborg' };
function galRand() { GAL.seed = (GAL.seed * 16807) % 2147483647; return GAL.seed / 2147483647; }
/* paint a grid of palette letters, lit for the light it stands in */
function galGrid(rows, w, h, T, hot) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), id = cx.createImageData(w, h), d = id.data, t = T.tint;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = rows[y][x]; if (ch === '.' || ch === undefined) continue; const i = (y * w + x) * 4;
    let c = (hot && hot(ch, x, y)) || ch === 'K' || ch === '0' ? RGB[ch] : RGB[ch].map((n, j) => n * t[j]);
    if (T.rim && ch === 'k' && y < h - 3) { const nx = rows[y][x + T.rim.side]; if (nx === undefined || nx === '.') c = T.rim.c; }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  cx.putImageData(id, 0, 0); return cv; }
/* everything is drawn in the gallery's own light and look, then the game's are put back */
function galWith(look, fn) { const tod = E.tod, pl = E.place; E.tod = GAL.tod; if (look) applyLook(look);
  try { return fn(TOD[GAL.tod]); } finally { E.tod = tod; E.place = pl; if (look) applyLook(LK); } }
const galLook = (i, gun) => ({ ...OUTFITS[i % OUTFITS.length][2], gun });
const WKEYS = Object.keys(WEAPONS), RKEYS = Object.keys(RIGS).filter(k => k !== 'saddle'), CKEYS = Object.keys(COATS);
/* v26.9: rear up and fire three times. The horse rears, he fires three shots at the top of it; guns that fire bullets only. Swung weapons and the lightning rod rear and strike with their own move */
const GBULLET = new Set(['rev', 'lever', 'shot', 'blast']), GRF = { n: 36, fps: 15, at: 0.3, aim: 84 };   // v26.12: he fires up into the sky while the horse rears
function galRearFire(look, coat, wpn) { const p0 = { ...basePose({ gait: 'walk', coat }), look, wpn, rig: 'saddle', hands: 'gun' };
  return { n: GRF.n, fps: GRF.fps, breath: 0, frame: i => galWith(look, T => { const t = i / GRF.fps, sv = [S.fire, S.rear, PS.hands, FIRE[wpn] && FIRE[wpn].shots, PS.aim]; let F;
    try { PS.hands = 'gun'; PS.aim = GRF.aim; S.rear = t < REAR_END ? { t, landed: false } : null; const ft = t - GRF.at; S.fire = ft >= 0 && ft < FIRE[wpn].end ? { t: ft, n: 0, wpn } : null;
      if (GBULLET.has(wpn)) FIRE[wpn].shots = [0.28, 0.6, 0.92];   // three shots, whatever the gun's own count
      const P = actPose({ ...p0 }); if (P.aim > 90) P.aim = 90; F = frameCanvas(P, 0, T); } finally { S.fire = sv[0]; S.rear = sv[1]; PS.hands = sv[2]; PS.aim = sv[4]; if (FIRE[wpn]) FIRE[wpn].shots = sv[3]; }   // v26.12: the kick never tips him past straight up
    return F.cv; }), rf: galRfCues(wpn), gun: GBULLET.has(wpn) }; }
/* v26.12: the rear + fire card's sounds: the whinny, three shots, the landing. They follow the card you point at, or else the first gun on screen */
function galRfCues(wpn) { const sh = GBULLET.has(wpn) ? [0.28, 0.6, 0.92] : FIRE[wpn] ? FIRE[wpn].shots : [], id = wpn === 'blade' ? 'saber' : wpn === 'nade' ? 'nade_throw' : wpn === 'whip' ? 'whip_crack' : 'shot_' + wpn;
  return [[0.02, 'rear'], ...sh.map(x => [GRF.at + x, id]), [REAR_END - 0.35, 'land']]; }
function galRfSound(C, fi) { const lf = C.lf; C.lf = fi; if (lf == null || lf === fi || GREC.rec) return; const H = GAL.hot != null && GAL.cards.find(D => D.i === GAL.hot && D.m && D.m.rf), hot = H ? H.i : (L => Math.min(...(L.some(D => D.m.gun) ? L.filter(D => D.m.gun) : L).map(D => D.i)))(GAL.cards.filter(D => D.m && D.m.rf && GAL.vis.has(D.i)));
  if (C.i !== hot) return; galRfPlay(C.m.rf, lf, fi); }
function galRfPlay(rf, lf, fi) { const a = lf / GRF.fps, b = fi / GRF.fps; for (const [t, id] of rf) if (b >= a ? t > a && t <= b : t > a || t <= b) sfx(id); }   // v26.13.1: the cues between two frames
function galRider(look, coat, wpn, rig) {
  if (GAL.motion === 'rearfire' && (!rig || rig === 'saddle')) return galRearFire(look, coat, wpn);
  const gait = galMot() === 'breathe' ? 'walk' : galMot(), G = GAITS[gait], n = galMot() === 'breathe' ? 1 : G.N;
  const p = { ...basePose({ gait, coat }), look, wpn, rig: rig || 'saddle', hands: 'gun' };
  return { n, fps: galMot() === 'breathe' ? 1 : G.N * (gait === 'gallop' ? 1.6 : gait === 'trot' ? 1.4 : 0.9), breath: 0.42, frame: i => galWith(look, T => {
    const F = frameCanvas(p, i / n, T); if (!rig || rig === 'saddle') return F.cv;
    const cv = document.createElement('canvas'); cv.width = F.cv.width; cv.height = F.cv.height; const c = cv.getContext('2d'); c.drawImage(F.cv, 0, 0);
    for (const [wx, wy, R] of RIGDEF[rig].wheels) c.drawImage(wheelCv(rig, R, (i * 2) % 16, T), wx - R - 2, wy - R - 2); return cv; }) }; }
const GSTANCE = [null, 0, 70];
function galFoot(look, wpn, k) {
  if (galMot() !== 'breathe') { const fg = FOOTG[galMot()];   // v18: walking, running or sprinting in place, gun holstered
    return { n: FN, fps: FN / fg.cyc, breath: 0, frame: i => galWith(look, T => { const { rows } = stander({ look, wpn, aim: null, ...footBits(i / FN, fg.run), step: { ph: i / FN, run: fg.run } });
      return galGrid(rows, SG.w, SG.h, T); }) }; }
  return { n: 24, fps: 5, breath: 0.4, frame: i => galWith(look, T => { const j = i % 8, st = Math.floor(i / 8), fl = [0, 0, 1, 1, 0, 0, -1, -1][j], sw = [0, 0.3, 0.6, 0.8, 0.6, 0.3, 0, 0][j];
    const aim = wpn === 'whip' || wpn === 'nade' ? null : GSTANCE[(st + k) % 3], { rows } = stander({ look, wpn, aim, fl, sw });
    return galGrid(rows, SG.w, SG.h, T); }) }; }
/* v24: the hover board in the gallery: he holds his stance, the board bobs, the thrusters glow */
function galBoard(look, wpn, k) { const g = BOARDG[galMot()], fg = g || { lean: 0, tr: 0, crouch: 0, cyc: 1.1 };   // v26.9: gun held low, not up; Walk, Trot and Gallop are cruise, glide and boost (he leans and crouches as in the ride)
  return { n: FN, fps: FN / (fg.cyc * 1.4), breath: 0, bob: 2, frame: i => galWith(look, T => { const { rows } = boarder({ look, wpn, aim: null, ...footBits(i / FN, 1.2), wind: !!g, lean: fg.lean, tr: fg.tr, crouch: fg.crouch }); return galGrid(rows, SG.w, rows.length, T); }),
  over: (c, x, y) => boardGlow(c, x + HB.x, y + HBT, y + HBT + HB.h + 4, GAL.tod === 'night' || GAL.tod === 'dusk') }; }
/* v26.7: clankers play their Feral cycles: Breathe is the idle, the gaits are the prowl, and Attack, Hit and Death play once and hold a beat */
function galClank(kind) { const C = CLANKS[kind], an = GCKMOT.has(GAL.motion) ? GAL.motion : GAL.motion === 'breathe' ? 'idle' : 'walk', F = pupFrames(kind, an), hold = an === 'idle' || an === 'walk' ? 0 : Math.round(F.fps * 0.7), n = F.length + hold, at = i => Math.min(F.length - 1, i);
  if (an === 'death') return { n: GIBN, fps: 14, breath: 0, bob: 0, fixed: true, frame: i => galWith(null, T => { E.place = 'other'; return galGib(kind, i, T); }) };   // v26.8: the gib, played inside the card
  return { n, fps: F.fps, breath: 0, bob: C.fly ? 2 : 0, frame: i => galWith(null, T => { E.place = 'other'; return pupCv(kind, an, at(i), T, false); }),
    glow: (c, x, y, k) => { const fi = at(Math.floor(GAL.t * F.fps + k * 3) % n), G = pupGlow(kind, F[fi], false), pulse = 0.55 + 0.45 * Math.sin(GAL.t * 4 + k), lit = GAL.tod === 'night' || GAL.tod === 'dusk';
      for (const [ex, ey, tone] of G.eyes) { galGlow(c, x + ex, y + ey, 2, CKGLOW[tone], (lit ? 0.5 : 0.3) * pulse); galGlow(c, x + ex, y + ey, 1, [255, 255, 235], 0.35 * pulse); }
      const [cx2, cy2, tone] = G.core; if (an !== 'death' || fi < 3) galGlow(c, x + cx2, y + cy2, lit ? 6 : 4, CKGLOW[tone], (lit ? 0.24 : 0.12) * (0.7 + 0.3 * pulse)); } }; }
/* v26.8: a gib that stays inside the card: a white flash, then the parts fly, spin, bounce off the card edges and settle; the same every loop */
const GIBN = 34;
function galGib(kind, i, T) { const B0 = pupBox(kind), GX = 14, GT = 30, B = { ...B0, x0: B0.x0 - GX, y0: B0.y0 - GT, w: B0.w + GX * 2, h: B0.h + GT }, R = pupParts(kind), C = CLANKS[kind], cv = document.createElement('canvas'); cv.width = B.w; cv.height = B.h; const c = cv.getContext('2d');   // room above and to the sides for the pieces
  if (i < 2) { c.drawImage(whiteOf(pupCv(kind, 'idle', 0, T, false)), GX, GT); return cv; }
  const gy = PPAD + C.feet - B.y0, [tx, ty] = R.piv.torso; let seed = 7; const rn = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
  for (const nm of R.names) { const [px, py] = R.piv[nm], tor = nm === 'torso', ux = px - tx, uy = py - ty - 10, d = Math.hypot(ux, uy) || 1, sp = tor ? 0 : rn(40, 70);
    let x = PPAD + px - B.x0, y = PPAD + py - B.y0, vx = tor ? 0 : ux / d * sp + rn(-20, 20), vy = tor ? -30 : nm === 'head' ? -rn(150, 180) : uy / d * sp - rn(70, 110), ang = 0, spin = tor ? 1 : (rn(0, 1) < 0.5 ? -1 : 1) * rn(5, 10), rest = 0;
    const stOf = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
    for (let t = 0; t < (i - 2) / 14; t += 1 / 60) { if (rest) break; vy += 420 / 60; x += vx / 60; y += vy / 60; ang += spin / 60; const floor = gy - pieceDrop(kind, nm, stOf(ang));
      if (x < 6 || x > B.w - 6) { vx = -vx * 0.6; x = Math.max(6, Math.min(B.w - 6, x)); }
      if (y > floor) { y = floor; if (Math.abs(vy) > 60) { vy *= -0.4; vx *= 0.6; spin *= 0.6; } else { rest = 1; ang = Math.round(ang / (Math.PI / 4)) * Math.PI / 4; } } }
    const st = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8; c.drawImage(pieceCv(kind, nm, st, T, false), Math.round(x - PPAD - px), Math.round(y - PPAD - py)); }
  return cv; }
/* v26.14: the villain. Breathe stands, the gaits stomp, Attack opens the furnace, Hit and Death stagger, Rear + fire works the gatling */
function galBoiler() { const m = GAL.motion, F = m === 'breathe' ? ['idle', 'idle1'] : m === 'attack' ? ['idle', 'open', 'open1', 'open', 'open1', 'open', 'open1'] : m === 'hit' || m === 'death' ? ['idle', 'hurt', 'hurt', 'hurt'] : m === 'rearfire' ? ['gun0', 'gun1'] : ['walk0', 'walk1', 'walk2', 'walk3'];
  return { n: F.length, fps: m === 'breathe' ? 1.6 : m === 'rearfire' ? 14 : m === 'hit' || m === 'death' ? 3 : 6, breath: 0, fixed: true, frame: i => galWith(null, T => boCv(F[i], T, true)) }; }
function galDrone(kind) { return { n: 3, fps: 9, bob: 2, breath: 0, frame: i => galWith(null, T => droneCv(kind, i, {}, T, false, false)) }; }
function galSlug(kind) { return { n: SLUG_N, fps: 5, breath: 0, frame: i => galWith(null, T => slugCv(kind, i, T, false, GAL.tod).cv) }; }
function galKyber(kind) { const A = KYART[kind]; return { n: 1, fps: 1, bob: 2, breath: 0, pad: 10, frame: () => galWith(null, T => kyCv(kind, T, GAL.tod)),
  glow: (c, x, y, k) => { const col = KYBER[kind].glow, pulse = 0.75 + 0.25 * Math.sin(GAL.t * 5 + k), cx = x + (A.w >> 1), cy = y + (A.h >> 1);
    c.globalCompositeOperation = 'lighter'; for (const [r, a] of [[14, 0.08], [10, 0.11], [6, 0.15]]) galGlow(c, cx, cy, r, col, a * pulse * (GAL.tod === 'night' ? 1.5 : 1)); c.globalCompositeOperation = 'source-over'; },
  over: (c, x, y, k) => { if (Math.floor(GAL.t * 3 + k) % 4) return; const sx0 = x + A.w - 3, sy0 = y + 2; c.fillStyle = 'rgb(255,255,240)'; c.fillRect(sx0, sy0 - 1, 1, 3); c.fillRect(sx0 - 1, sy0, 3, 1); } }; }
function galGlow(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = rgb(col); for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); c.fillRect(Math.round(x - w), Math.round(y + dy), w * 2, 1); } c.globalAlpha = 1; }
/* v18: props stand still; anything that glows (lamps, eyes, ooze) pulses */
function galProp(i) { return { n: 1, fps: 1, breath: 0, pad: 4, auto: true, frame: () => galWith(null, () => propArt(i, GAL.tod).cv),
  over: (c, x, y, k) => { const A = propArt(i, GAL.tod); if (!A.glow) return; c.globalAlpha = 0.7 + 0.3 * Math.sin(GAL.t * 3 + k); c.drawImage(A.glow, x, y); c.globalAlpha = 1; } }; }
const PROPSEC = i => i <= 10 ? 'Props: town and railroad' : i <= 17 ? 'Props: desert and canyon' : i <= 20 ? 'Props: snow' : i <= 25 ? 'Props: Armageddon' : i <= 32 ? 'Props: slime bog' : 'Props: ruined town';
const kyLine = k => { const K = KYBER[k]; return K.fx === 'life' ? '+1 life' : K.fx === 'full' ? 'Full HP' : '+' + K.amt + ' HP'; };
/* the cards: a shuffle deals new pairings of outfit, coat, weapon and rig */
function galDeal() {
  const S0 = [], sh = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(galRand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const ws = sh(WKEYS), cs = sh(CKEYS), off = Math.floor(galRand() * 6);
  OUTFITS.forEach(([, name, lk], i) => { const coat = cs[i % 3], w = ws[(i + off) % WKEYS.length];
    S0.push({ sec: 'Riders', k: 2, title: name, sub: COATN[coat] + ' horse · ' + WEAPONS[w], mk: () => galRider({ ...lk, gun: w }, coat, w) }); });
  ['rev', 'blade'].forEach((w, j) => S0.push({ sec: 'Riders', k: 2, title: 'Cyborg stallion', sub: OUTFITS[j][1] + ' · ' + WEAPONS[w], mk: () => galRider({ ...OUTFITS[j][2], gun: w }, 'cyborg', w) }));   // v23
  RKEYS.forEach((rig, i) => [0, 1].forEach(j => { const o = (i * 2 + j + off) % OUTFITS.length, coat = cs[(i + j) % 3], w = ws[(i + j * 2) % WKEYS.length];
    S0.push({ sec: 'Rigs', k: 2, title: RIGS[rig], sub: OUTFITS[o][1] + ' · ' + COATN[coat] + ' horse', mk: () => galRider(galLook(o, w), coat, w, rig) }); }));
  [0, 1].forEach(j => { const o = (j + off) % OUTFITS.length, w = j ? 'blast' : 'rev'; S0.push({ sec: 'Hover board', k: 3, title: 'Hover board', sub: OUTFITS[o][1] + ' · ' + WEAPONS[w], mk: () => galBoard(galLook(o, w), w, j) }); });   // v24
  OUTFITS.forEach(([, name, lk], i) => [0, 1].forEach(j => { const w = ws[(i * 2 + j + off) % WKEYS.length];
    S0.push({ sec: 'On foot', k: 3, title: name, sub: WEAPONS[w], mk: () => galFoot({ ...lk, gun: w }, w, i + j) }); }));
  S0.push({ sec: 'Villain', k: 1, title: 'Big Boiler', sub: 'Cattle baron', mk: () => galBoiler() });   // v26.14
  for (const k in CLANKS) S0.push({ sec: 'Clankers', k: 2, title: CLANKS[k].name, sub: 'Rust and slime', mk: () => galClank(k) });
  for (const k in DRONES) S0.push({ sec: 'Drones', k: 2, title: DNAME[k] || k, sub: 'Hovers in place', mk: () => galDrone(k) });
  for (const k in SLUGS) S0.push({ sec: 'Bog slugs', k: 2, title: SLUGS[k].name || k, sub: 'Slime bog', mk: () => galSlug(k) });
  for (const k in KYBER) S0.push({ sec: 'Kyber power-ups', k: 3, title: KYBER[k].name, sub: kyLine(k), mk: () => galKyber(k) });
  Object.keys(KYBER).forEach((k, n) => S0.push({ sec: 'Kyber cards', k: 2, title: KYBER[k].name, sub: 'Holo foil · point to tilt', holo: k, no: n + 1 }));   // v26.4
  PROPS.forEach((p, i) => S0.push({ sec: PROPSEC(i), k: 2, title: p.name, sub: p.where, mk: () => galProp(i) }));
  return S0; }
/* the overlay: a header with the light, the motion, a shuffle and a close; sections of cards below */
function galBuild() {
  let g = $('gallery'); if (!g) { document.body.insertAdjacentHTML('beforeend', `<div id="gallery" role="dialog" aria-modal="true" aria-label="Gallery of every asset" hidden><div class="ghead"><div class="gtop"><b class="px gtitle">${icon('grid')}Gallery</b><button type="button" class="gbtn" id="g-snd">${icon('snd')}<span>Sounds</span></button><button type="button" class="gbtn" id="g-close" aria-label="Close the gallery">${icon('cross')}<span>Close</span></button></div><div class="gbar">
    <fieldset class="ggrp"><legend>View</legend><label class="gf"><span>Light</span><select id="g-tod">${Object.keys(TOD).map(k => `<option value="${k}">${TOD[k].name}</option>`).join('')}</select></label>
    <label class="gf"><span>Motion</span><select id="g-mot">${GMOT.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
</fieldset>
    <fieldset class="ggrp"><legend>Find</legend><label class="gf"><span>Jump to</span><select id="g-sec"></select></label><button type="button" class="gbtn go" id="g-shuf">${icon('dice')}<span>Shuffle</span></button></fieldset>
    <fieldset class="ggrp"><legend>Save</legend><label class="gf"><span>Save size</span><select id="g-scale">${[4, 8, 12, 16].map(n => `<option value="${n}"${n === GREC.scale ? ' selected' : ''}>${n}×</option>`).join('')}</select></label>
    <label class="gf"><span>Backdrop</span><select id="g-bg">${GBG.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
    <label class="gf gcol"><span>Colour</span><input type="color" id="g-col" value="${GREC.col}" aria-label="Backdrop colour for saved pictures and videos"></label>
</fieldset></div></div><div id="g-body" class="gbody"></div>${recMenuHtml()}</div>`);
    g = $('gallery'); if (!g) return null;
    $('g-tod').onchange = e => { GAL.tod = e.target.value; g.dataset.tod = GAL.tod; galFill(false); }; $('g-mot').onchange = e => { GAL.motion = e.target.value; galFill(false); };
    $('g-shuf').onclick = () => galFill(true); $('g-close').onclick = galClose; $('g-snd').onclick = () => { galClose(); sndOpen(); };   // v26.11
    recWire();   // v26.5
    $('g-sec').onchange = e => { const h = $('gs' + e.target.value); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'start', behavior: 'smooth' }); }; }
  return g; }
let galIO = null;
function galFill(deal) {
  const body = $('g-body'); if (!body) return; if (deal || !GAL.deck) GAL.deck = galDeal();
  recShut(); const narrow = (window.innerWidth || 1000) < 560; GAL.cards = []; GAL.vis.clear(); if (galIO) galIO.disconnect();
  let html = '', sec = '', ns = 0; const secs = [], count = {}; for (const d of GAL.deck) count[d.sec] = (count[d.sec] || 0) + 1;
  GAL.deck.forEach((d, i) => { if (d.sec !== sec) { if (sec) html += '</div></section>'; sec = d.sec; secs.push(sec); html += `<section><h3 class="px" id="gs${ns++}">${sec}<small>${count[sec]}</small></h3><div class="ggrid">`; }
    html += `<figure class="gcard${d.holo ? ' holo' : ''}"><canvas id="gc${i}" width="1" height="1"></canvas><figcaption><b>${d.title}</b><span>${d.sub}</span></figcaption><button type="button" class="gsave" data-i="${i}" aria-haspopup="menu" aria-label="Save ${d.title}" title="Save">${icon('save')}</button></figure>`; });   // v26.5: Save button; v26.9: square tile, Save in its corner
  body.innerHTML = html + '</div></section>'; if ($('g-sec')) $('g-sec').innerHTML = secs.map((n, j) => `<option value="${j}">${n}</option>`).join('');
  GAL.deck.forEach((d, i) => { if (d.holo) { const cv = $('gc' + i); if (!cv) return; const H = holoCard(d.holo, d.no); cv.width = H.ow; cv.height = H.oh; if (cv.style) cv.style.width = H.ow * 2 + 'px';   // v26.4
      const c = cv.getContext('2d'), C = { i, cv, c, holo: H, img: c.createImageData(H.ow, H.oh), dx: 0, dy: 0, tx: 0, ty: 0, drawn: false }; galHoloHook(C); GAL.cards.push(C); return; }
    const m = d.mk(), f0 = m.frame(0), cv = $('gc' + i); if (!cv) return;
    GAL.cards.push({ i, m, cv, c: cv.getContext('2d'), f: [f0], ph: i * 1.7, sec: d.sec, bb: galBB(f0) }); });
  galSquare(narrow);
  if (typeof IntersectionObserver !== 'undefined') { galIO = new IntersectionObserver(es => { for (const e of es) { const n = +e.target.id.slice(2); if (e.isIntersecting) GAL.vis.add(n); else GAL.vis.delete(n); } }, { root: body });
    for (const C of GAL.cards) galIO.observe(C.cv); } else for (const C of GAL.cards) GAL.vis.add(C.i);
  galDraw(true); }
/* v26.9: square cards. Every card in a section shares one square size and one zoom, so things keep their scale; the art is centred on its own pixels and stands on a line low in the square, with the title under it */
function galBB(cv) { let x0 = cv.width, x1 = -1, y0 = cv.height, y1 = -1;
  try { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } catch (e) {}
  return x1 < 0 ? { x0: 0, w: cv.width, y0: 0, foot: cv.height } : { x0, w: x1 - x0 + 1, y0, foot: y1 + 1 }; }
const GFLOOR = 0.7;   // the line they stand on, as a share of the square; the title sits below it
function galSquare(narrow) { const by = {}; for (const C of GAL.cards) if (!C.holo) (by[C.sec] = by[C.sec] || []).push(C);
  for (const sec in by) { const L = by[sec]; let S = 0;
    const head = GAL.motion === 'rearfire' && sec === 'Riders' ? 1.45 : 1.12;   // room above for a rear, a lunge or flying pieces
    for (const C of L) { const b = C.bb, bob = C.m.bob || 0; S = Math.max(S, b.w + 12, Math.ceil(((b.foot - b.y0) * head + bob * 2 + 4) / GFLOOR)); }
    S += S & 1; let k = Math.max(1, Math.round((narrow ? 170 : 230) / S)); if (k > 1 && S * k > (narrow ? 300 : 330)) k--; const gy = Math.round(S * GFLOOR);
    for (const C of L) { C.cv.width = S; C.cv.height = S; C.gy = gy; C.ox = Math.round((S - C.bb.w) / 2) - C.bb.x0; if (C.cv.style) C.cv.style.width = S * k + 'px';
      const fig = C.cv.parentNode; if (fig && fig.style) fig.style.width = S * k + 'px'; }
    const grid = L[0].cv.parentNode && L[0].cv.parentNode.parentNode; if (grid && grid.style) grid.style.setProperty('--tile', S * k + 'px'); } }
function galCard(C) { if (C.holo) return galHoloDraw(C); const { m, c, cv } = C, k = C.ph, n = m.n, fi = n > 1 ? Math.floor(GAL.t * m.fps + k * 3) % n : 0;
  let F = C.f[fi]; if (!F) F = C.f[fi] = m.frame(fi);
  if (m.rf) { galRfSound(C, fi); if (!C.hk && cv.addEventListener) { C.hk = 1; cv.addEventListener('pointerenter', () => { GAL.hot = C.i; }); cv.addEventListener('pointerleave', () => { if (GAL.hot === C.i) GAL.hot = null; }); } }   // v26.12
  c.clearRect(0, 0, cv.width, cv.height);
  /* v26.9.1: plant every frame. A walk or gallop frame whose lowest pixel sits higher than frame 0's used to hang above the line; now each frame's own lowest pixel stands on it. Things that fly (bob) keep their hover */
  const ft = C.ft || (C.ft = []), foot = m.bob || m.fixed ? C.bb.foot : ft[fi] != null ? ft[fi] : (ft[fi] = galBB(F).foot);
  const bob = m.bob ? Math.round(Math.sin(GAL.t * 2.2 + k) * m.bob) : 0, x = C.ox, y = C.gy - foot - (m.bob || 0) + bob;   // v26.9: centred on the art, feet on the line
  c.globalAlpha = 0.3; c.fillStyle = 'rgb(6,3,4)'; const sw = Math.round(C.bb.w * 0.3); c.fillRect(Math.round(cv.width / 2) - sw, C.gy, sw * 2, 1); c.globalAlpha = 1;   // shadow
  const by = m.breath ? Math.round(F.height * m.breath) : 0, up = by && Math.sin(GAL.t * 2.4 + k) > 0.15 ? 1 : 0;   // breath: everything above the line lifts a pixel
  if (m.glow) m.glow(c, x, y, k, up);   // v22.1: eyes lift with the body
  if (up) { c.drawImage(F, 0, 0, F.width, by, x, y - 1, F.width, by); c.drawImage(F, 0, by, F.width, 1, x, y + by - 1, F.width, 1); c.drawImage(F, 0, by, F.width, F.height - by, x, y + by, F.width, F.height - by); }   // v22.1: the waist row stretches to fill the gap, so no line cuts across
  else c.drawImage(F, x, y);
  if (m.over) m.over(c, x, y, k); }
function galDraw(all) { for (const C of GAL.cards) if (all || GAL.vis.has(C.i)) galCard(C); }
function galLoop(now) { if (!GAL.open) return; GAL.raf = requestAnimationFrame(galLoop); const dt = Math.max(0, Math.min(0.05, (now - (GAL.last || now)) / 1000)); GAL.last = now; GAL.t += dt;
  try { galDraw(false); } catch (e) { if (loopErr++ < 3) console.error(e); } }
function galOpen() { const g = galBuild(); if (!g || GAL.open) return; closeMenu(); GAL.open = true; GAL.was = S.playing; S.playing = false; syncPlay();
  GAL.tod = E.tod in TOD ? E.tod : 'day'; if ($('g-tod')) $('g-tod').value = GAL.tod; if ($('g-mot')) $('g-mot').value = GAL.motion;
  g.hidden = false; g.dataset.tod = GAL.tod; document.body.classList.add('gal'); galFill(false); GAL.last = 0; GAL.raf = requestAnimationFrame(galLoop); if ($('g-close')) $('g-close').focus(); }
function galClose() { const g = $('gallery'); if (!GAL.open) return; recShut(); GAL.open = false; cancelAnimationFrame(GAL.raf); if (g) g.hidden = true; document.body.classList.remove('gal');
  if (galIO) galIO.disconnect(); GAL.cards = []; if (GAL.was) { S.playing = true; syncPlay(); } const b = $('h-gal') || $('m-gal'); if (b && b.focus) b.focus(); }
$('h-gal').onclick = galOpen; if ($('m-gal')) $('m-gal').onclick = galOpen;
window.addEventListener('keydown', e => { if (GAL.open) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!recShut(true)) galClose(); }   // v26.5: Esc closes the Save menu first
    else if (e.key === 'Tab') { const f = [...$('gallery').querySelectorAll('button,select')].filter(b => !b.closest('[hidden]')); const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    else e.stopImmediatePropagation(); return; }
  const tg = e.target && e.target.closest ? e.target : null; if (tg && tg.closest('input,textarea,select,[role=tab]')) return;
  if (PLAY.on) return;   // v26.10: game mode keeps its keys to itself
  if (!e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); galOpen(); } }, true);
/* one sheet of every card, for the patch notes */
function galSheet(cols, k) { const was = GAL.open; GAL.t = 0.4; const deck = galDeal(), cells = deck.map((d, i) => { const m = d.mk(); return { d, m, F: m.frame(0) }; });
  const cw = Math.max(...cells.map(c => c.F.width)) + 8, ch = Math.max(...cells.map(c => c.F.height)) + 8, rows = Math.ceil(cells.length / cols), out = document.createElement('canvas'); out.width = cw * cols; out.height = ch * rows;
  const c = out.getContext('2d'); c.fillStyle = 'rgb(26,14,17)'; c.fillRect(0, 0, out.width, out.height);
  cells.forEach((q, i) => { const x0 = (i % cols) * cw, y0 = Math.floor(i / cols) * ch, x = x0 + Math.round((cw - q.F.width) / 2), y = y0 + ch - 4 - q.F.height; if (q.m.glow) q.m.glow(c, x, y, i); c.drawImage(q.F, x, y); });
  GAL.open = was; return out; }

/* ---- v26.5: Save from the gallery. Every card saves a crisp PNG of this frame, a sprite sheet of one motion cycle with a JSON, or a video clip.
   Each art pixel becomes a whole block of screen pixels (Save size), nearest neighbour, never smoothed. Light and Motion come from the gallery's own picks ---- */
ICON.save = ['.....##.....', '.....##.....', '.....##.....', '.....##.....', '.##..##..##.', '..##.##.##..', '...######...', '....####....', '.....##.....', '#..........#', '#..........#', '############'];
const GREC = { scale: 8, bg: 'auto', rec: null, at: null, col: '#1dafba' };   // v26.13: col, the picked backdrop colour
try { const c = localStorage.getItem('gal-bgcol'); if (/^#[0-9a-f]{6}$/i.test(c || '')) GREC.col = c; } catch (e) {}
const GBG = [['auto', 'Clear, video on card'], ['clear', 'Clear'], ['card', 'Card colour'], ['green', 'Green screen'], ['pick', 'Your colour']];   // v26.13: a colour picker
const GCARDBG = { day: 'rgb(62,107,128)', sundown: 'rgb(122,74,58)', dusk: 'rgb(58,44,74)', night: 'rgb(18,22,38)' };   // the same colours as .gcard in styles.css
const GMOTSEC = new Set(['Villain', 'Riders', 'Rigs', 'Hover board', 'On foot', 'Clankers']);   // v26.9: the board too   // v26.7: clankers too   // the cards that follow the Motion pick; the rest keep their own idle
const recSlug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const recMot = d => d.holo ? 'tilt' : GMOTSEC.has(d.sec) ? GAL.motion : 'idle';
const recName = (d, tag, ext) => ['clankslinger', recSlug(d.title), recMot(d), GAL.tod, tag].filter(Boolean).join('-') + '.' + ext;
function recBg(video, mp4) { const b = GREC.bg === 'auto' ? (video ? 'card' : 'clear') : GREC.bg;
  return b === 'pick' ? GREC.col : b === 'green' ? 'rgb(0,255,0)' : b === 'card' || (b === 'clear' && mp4) ? GCARDBG[GAL.tod] || GCARDBG.day : null; }   // MP4 has no alpha, so clear falls back to the card
function recMime(mp4, au) { if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported || !HTMLCanvasElement.prototype.captureStream) return '';
  const A = au ? (mp4 ? ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2'] : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus']) : [];   // v26.13.1: with a sound track
  return [...A, ...(mp4 ? ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1', 'video/mp4'] : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'])].find(t => MediaRecorder.isTypeSupported(t)) || ''; }
/* v26.13.1: tap the sound out into the recording. Cards with sound cues (rear + fire) record them; the rest stay silent */
function recAudio() { const x = sndCtx(); if (!x || !SND.bus || !x.createMediaStreamDestination) return null; if (x.state !== 'running' && x.resume) x.resume();
  const d = x.createMediaStreamDestination(); SND.bus.out.connect(d); return d; }
function recCanvas(w, h, bg) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } return cv; }
function recBlit(out, src, x, y, s) { const c = out.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(src, 0, 0, src.width, src.height, x, y, src.width * s, src.height * s); }
/* one frame of a card at gallery time t, drawn by the card's own code into a fresh canvas of the card's size; holo cards take a tilt instead */
const recTilt = f => [Math.round(14 * Math.cos(f * 2 * Math.PI)), Math.round(9 * Math.sin(f * 2 * Math.PI))];
function recArt(C, t, tilt) { const cv = document.createElement('canvas'); cv.width = C.cv.width; cv.height = C.cv.height; const c = cv.getContext('2d');
  if (C.holo) { const img = c.createImageData(cv.width, cv.height), [dx, dy] = tilt || [C.dx, C.dy]; HOLO.render(C.holo, dx, dy, img.data); c.putImageData(img, 0, 0); return cv; }
  const sv = [C.c, C.cv, GAL.t]; C.c = c; C.cv = cv; GAL.t = t; try { galCard(C); } finally { C.c = sv[0]; C.cv = sv[1]; GAL.t = sv[2]; } return cv; }
/* one full cycle: the gait's own frames; breathe and hover get 8 steps of one breath or bob; holo cards 16 steps round a tilt */
function recPlan(C) { const m = C.m;
  if (C.holo) { const n = 16; return { n, fps: 4, art: i => recArt(C, 0, recTilt(i / n)) }; }
  if (m.n > 1) return { n: m.n, fps: m.fps, art: i => recArt(C, (i + 0.5 - C.ph * 3) / m.fps) };
  const P = 2 * Math.PI / (m.bob && !m.breath ? 2.2 : 2.4), n = 8; return { n, fps: n / P, art: i => recArt(C, i / n * P) }; }
function recDl(blob, name) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; a.hidden = true; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
function recPng(cv, name, then) { cv.toBlob(b => { if (b) recDl(b, name); if (then) then(); }, 'image/png'); }
function recFrame(C, d) { const s = GREC.scale, src = recArt(C, GAL.t), out = recCanvas(src.width * s, src.height * s, recBg(false)); recBlit(out, src, 0, 0, s); recPng(out, recName(d, '', 'png')); return out; }
function recSheet(C, d) { const P = recPlan(C), s = GREC.scale, fw = C.cv.width * s, fh = C.cv.height * s, bg = recBg(false);
  const cols = Math.max(1, Math.min(P.n, Math.floor(16384 / fw))), rows = Math.ceil(P.n / cols), out = recCanvas(fw * cols, fh * rows, bg);   // one row, unless that is wider than a browser canvas allows
  for (let i = 0; i < P.n; i++) recBlit(out, P.art(i), (i % cols) * fw, Math.floor(i / cols) * fh, s);
  const meta = { name: d.title, detail: d.sub, motion: recMot(d), light: GAL.tod, layout: rows > 1 ? 'rows, left to right then down' : 'one row, left to right', frames: P.n, columns: cols, rows, frameWidth: fw, frameHeight: fh,
    artWidth: C.cv.width, artHeight: C.cv.height, scale: s, fps: Math.round(P.fps * 100) / 100, loop: true, backdrop: bg || 'clear' };
  recPng(out, recName(d, 'sheet', 'png'), () => recDl(new Blob([JSON.stringify(meta, null, 2)], { type: 'application/json' }), recName(d, 'sheet', 'json'))); return { out, meta }; }
/* video: the card plays at its real speed on a scaled-up canvas that MediaRecorder captures. About 4 seconds, cut to whole gait cycles so it loops */
function recVideo(C, d, mp4, btn) { const au = !C.holo && C.m.rf && SND.on ? recAudio() : null, mime = recMime(mp4, !!au); if (!mime || GREC.rec) { if (au) SND.bus.out.disconnect(au); return null; }
  const s = GREC.scale, bg = recBg(true, mp4), m = C.m, out = recCanvas(C.cv.width * s, C.cv.height * s, bg), c = out.getContext('2d'), t0 = GAL.t;
  const cyc = !C.holo && m.n > 1 ? m.n / m.fps : 4, dur = cyc * Math.max(1, Math.round(4 / cyc));
  const draw = sec => { c.clearRect(0, 0, out.width, out.height); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, out.width, out.height); }
    recBlit(out, C.holo ? recArt(C, 0, recTilt(sec / dur)) : recArt(C, t0 + sec), 0, 0, s); };
  draw(0); const vs = out.captureStream(30), st = au ? new MediaStream([...vs.getVideoTracks(), ...au.stream.getAudioTracks()]) : vs, R = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: 24e6 }), parts = [], lab = btn && btn.querySelector('span');
  GREC.rec = { R, dur }; if (btn) btn.classList.add('rec');
  R.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
  R.onstop = () => { st.getTracks().forEach(t => t.stop()); vs.getTracks().forEach(t => t.stop()); if (au) try { SND.bus.out.disconnect(au); } catch (e) {} GREC.rec = null; if (btn) btn.classList.remove('rec'); if (lab) lab.textContent = 'Save';
    recDl(new Blob(parts, { type: mime.split(';')[0] }), recName(d, '', mp4 ? 'mp4' : 'webm')); };
  R.start(250); const w0 = performance.now(), fiAt = sec => Math.floor((t0 + sec) * m.fps + C.ph * 3) % m.n; let lf = au ? fiAt(0) : 0;
  if (au) for (const [t, id] of m.rf) if (Math.abs(t - lf / m.fps) < 1e-6) sfx(id);   // v26.13.1: a cue on the very first frame
  const tick = () => { const sec = (performance.now() - w0) / 1000; if (sec >= dur) { draw(dur); setTimeout(() => R.stop(), 60); return; }
    draw(sec); if (au) { const fi = fiAt(sec); if (fi !== lf) galRfPlay(m.rf, lf, fi); lf = fi; } if (lab) lab.textContent = 'Rec ' + Math.ceil(dur - sec) + 's'; setTimeout(tick, 1000 / 30); };
  tick(); return GREC.rec; }
/* the Save menu: one shared popover, opened under the card's Save button */
function recMenuHtml() { return `<div id="g-rec" class="grec" role="menu" aria-label="Save this card" hidden><small id="g-rec-h"></small>
  <button type="button" role="menuitem" data-k="png">Frame PNG</button><button type="button" role="menuitem" data-k="sheet">Sprite sheet + JSON</button>
  <button type="button" role="menuitem" data-k="webm">Video WebM</button><button type="button" role="menuitem" data-k="mp4">Video MP4</button></div>`; }
function recShut(focus) { const p = $('g-rec'); if (!p || p.hidden) return false; p.hidden = true; if (focus && GREC.at && GREC.at.focus) GREC.at.focus(); return true; }
function recOpen(btn) { const p = $('g-rec'); if (!p) return; if (!p.hidden && GREC.at === btn) { recShut(true); return; } GREC.at = btn;
  const d = GAL.deck[+btn.dataset.i]; $('g-rec-h').textContent = `${d.title} · ${recMot(d)} · ${TOD[GAL.tod].name} · ${GREC.scale}×`;
  for (const b of p.querySelectorAll('button')) { const k = b.dataset.k, vid = k === 'webm' || k === 'mp4', ok = !vid || !!recMime(k === 'mp4');
    b.disabled = !ok || (vid && !!GREC.rec); b.textContent = (k === 'mp4' ? 'Video MP4' : k === 'webm' ? 'Video WebM' : b.textContent) + (ok ? '' : ' (not in this browser)'); }
  p.hidden = false; const r = btn.getBoundingClientRect(), pw = p.offsetWidth || 220, ph = p.offsetHeight || 170, W = innerWidth, H = innerHeight;
  p.style.left = Math.max(8, Math.min(W - pw - 8, r.left + r.width / 2 - pw / 2)) + 'px'; p.style.top = (r.bottom + ph + 8 > H ? Math.max(8, r.top - ph - 6) : r.bottom + 6) + 'px';
  const f = p.querySelector('button:not(:disabled)'); if (f) f.focus(); }
function recWire() { const p = $('g-rec'), body = $('g-body');
  $('g-scale').onchange = e => { GREC.scale = +e.target.value || 8; }; $('g-bg').onchange = e => { GREC.bg = e.target.value; if (GREC.bg === 'pick' && $('g-col').showPicker) try { $('g-col').showPicker(); } catch (x) {} };
  $('g-col').oninput = e => { GREC.col = e.target.value; GREC.bg = 'pick'; $('g-bg').value = 'pick'; try { localStorage.setItem('gal-bgcol', GREC.col); } catch (x) {} };   // v26.13: picking a colour switches the backdrop to it
  body.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.gsave'); if (b) { e.stopPropagation(); recOpen(b); } });
  body.addEventListener('scroll', () => recShut(false), { passive: true });
  $('gallery').addEventListener('pointerdown', e => { if (!p.hidden && !e.target.closest('.grec,.gsave')) recShut(false); });
  p.addEventListener('keydown', e => { const f = [...p.querySelectorAll('button:not(:disabled)')], i = f.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); f[(i + (e.key === 'ArrowDown' ? 1 : -1) + f.length) % f.length].focus(); } });
  p.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled || !GREC.at) return; const btn = GREC.at, i = +btn.dataset.i, C = GAL.cards.find(q => q.i === i), d = GAL.deck[i]; recShut(true); if (!C) return;
    const k = b.dataset.k; if (k === 'png') recFrame(C, d); else if (k === 'sheet') recSheet(C, d); else recVideo(C, d, k === 'mp4', btn); }); }

/* ==== v19.1: pause freezes the whole game and opens a pause menu. Settings is one of its options, and backing out of settings returns here ==== */
ICON.restart = ['............', '....#####...', '...#.....#..', '..#.......#.', '.#.........#', '.#.........#', '.#.........#', '###........#', '.#........#.', '.........#..', '....#####...', '............'];
ICON.keys = ['............', '............', '############', '#.#.#.#.#.##', '############', '#.#.#.#.#.##', '############', '##.######.##', '############', '............', '............', '............'];
ICON.notes = ['..########..', '..#......##.', '..#.####.#.#', '..#......###', '..#.#####..#', '..#........#', '..#.#####..#', '..#........#', '..#.####...#', '..#........#', '..##########', '............'];
const PZ = [['pz-resume', 'play', 'Resume', 'Esc'], ['pz-restart', 'restart', 'Restart the ride'], ['pz-settings', 'gear', 'Settings'], ['pz-ward', 'hat', 'Wardrobe'], ['pz-gal', 'grid', 'Gallery'], ['pz-snd', 'snd', 'Sound: on'], ['pz-keys', 'keys', 'Controls'], ['pz-notes', 'notes', 'Patch notes'], ['pz-title', 'star', 'Title screen']];
document.body.insertAdjacentHTML('beforeend', `<div id="pausem" role="dialog" aria-modal="true" aria-labelledby="pz-h" hidden><div class="pz-card"><h2 id="pz-h" class="px">Paused</h2><p id="pz-sub"></p><div class="pz-list">${PZ.map(([id, ic, l, k]) => `<button type="button" id="${id}"${id === 'pz-resume' ? ' class="pz-main"' : ''}>${icon(ic)}<span>${l}</span>${k ? `<kbd>${k}</kbd>` : ''}</button>`).join('')}</div></div></div>`);
let pzBack = false;   // settings were opened from the pause menu, so closing them comes back to it
function pzShown() { const m = document.getElementById('pausem'); return !!m && !m.hidden; }
function pzOpen() { if (UI !== 'game' || pzShown() || lvShown() || GAL.open) return; if (document.body.classList.contains('menu')) return;
  S.playing = false; syncPlay(); document.body.classList.add('paused'); $('pausem').hidden = false; sfx('ui_pause');
  const pl = ENV.place.opts.find(o => o[0] === E.place);
  $('pz-sub').textContent = (B.mode === 'build' ? ['Wardrobe', WEAPONS[LK.gun]] : [pl ? pl[1] : '', onBoard() ? 'Hover board, ' + gaitName(RD.gait).toLowerCase() : onFoot() ? 'On foot, ' + gaitName(RD.gait).toLowerCase() : gaitName(RD.gait) + ' on horseback', WEAPONS[RD.wpn]]).filter(Boolean).join(' · ');
  $('pz-ward').querySelector('span').textContent = B.mode === 'build' ? 'Back to the ride' : 'Wardrobe'; $('pz-resume').focus(); }
function pzClose(play) { if (!pzShown()) return; $('pausem').hidden = true; document.body.classList.remove('paused'); if (play) { S.playing = true; syncPlay(); $('h-pause').focus(); } }
const pzTo = fn => () => { pzClose(false); fn(); };
$('pz-resume').onclick = () => pzClose(true);
$('pz-restart').onclick = () => { if (B.mode === 'build') { B.t = 0; B.fire = null; } else if (LV.on) lvStart(); else reset(); pzClose(true); };   // v26.14
const pzMenu = tab => () => { pzClose(false); pzBack = true; openMenu(tab); $('resume').lastChild.textContent = 'Back'; };
$('pz-settings').onclick = pzMenu(); $('pz-keys').onclick = pzMenu('t-keys'); $('pz-notes').onclick = pzMenu('t-notes');
$('pz-ward').onclick = pzTo(() => { $('h-build').click(); S.playing = true; syncPlay(); });
$('pz-gal').onclick = pzTo(galOpen);
$('pz-snd').onclick = () => { sndMute(); sfx('ui_click'); };   // v26.11: sound on or off
sndMute(SND.on);
{ const c0 = closeMenu; closeMenu = function () { const back = pzBack; pzBack = false; $('resume').lastChild.textContent = 'Resume';
    if (back && document.body.classList.contains('menu')) { document.body.classList.remove('menu'); $('rpanel').removeAttribute('role'); $('rpanel').removeAttribute('aria-modal'); pzOpen(); } else c0(); };
  $('resume').onclick = () => closeMenu(); $('scrim').onclick = () => closeMenu(); }
$('h-pause').onclick = () => pzOpen();

/* v25: the loading screen: a saddled horse walking in place. It stays up at least 3.5 seconds so you get to see it, then fades */
function ldDone() { const l = document.getElementById('loader'); if (!l) return; const wait = Math.max(0, 3500 - performance.now());   // v25.1: at least three and a half seconds
  setTimeout(() => { l.classList.add('out'); l.setAttribute('aria-busy', 'false'); setTimeout(() => l.remove(), 450); }, wait); }
/* v21: the title screen. The game opens on the Clankslinger logo with the ride going on behind it */
const TL_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAM4AAACMCAYAAAA0j5ajAABML0lEQVR4nO19e3wV1bn2s2ZmJzuBBBKhFnsUxUBALKUfHsUbco56rFql2Is3vNQ7WqmXc+o51opYb73gJVrFilpvVasV8VKPx9qPogha+Q6lXAxEEFpRS0gggWQne2bW98ead82aNWv2noQkBMvz+wX2nj2zZs2a9a73/i5gD/ZgD/ZgD/ZgD/ZgD/ZgD/ZgD/ZgD/6hwXZ1Bz6PqKmu5Lu6Dyoamlr2vOcexp4B7WHUVFfy+imtgA/wIuTD7OB/w3m+Hz+Xe8Fn5a3RPRiL34/ar51fsYd4ehjWru7APzK4ByOB6URjWVHiovNVotFh2T3WzT0wYM8qlBJdEb/qp7TKia4SAU1wzsPPxClMk18eZ5BLHHejhGYpSx/di9kAsyCI0hdtjHqpomi/93Cl9NgzUClQU13J15zaGuMEKhgzT35ATGjLShCrFG7CiZj0BjS5gPuCW+nEJ9uj872QmIjATERK19a+vEekSwtnV3dgd0ExfSVpQjIWTlp1gstzdb2EPqjE4sMoVLsuYNvBbyaOxQDPC78T8SYR+B6kxx7CMcAklpnEI1XXkJPRhhCREMxlEs9gUO4V4uEs+GrgLm4nsKbdwWEvixu6CjU4QWOuRtkDMw625V20nSmIy7IE9zHdG8p9k0TSPZwoij2DoaGmupLXn9IaWZVVEc1SV3cuiEZykUC34AaRzu0MuAO1Q59pmip6DBGe2xlto+oZBptZaPM9FIINwAPg+xzud0VnuSe4j20DVia4tS/uBRTmQvk8MPa1PWKcij1WtQA11ZWcVlvd3EscxjKMltQzAkL4v9vKQx0DgpBWbXOwpt2RYhNjCFgQnYQo0QQ6zAV/rkT2KS7/OjiHC46ZU74MACixLJiMZ0Q0ALCgtRyrtjlYvd1BxdMh0cBXLHXEQVmgZyn/A0AmEx2j/uan2hX4XK0g+gtNu0LWVFfyD77eWlDBJ3HMZOnK54Dyp4FSxtDBOUqDRpyA0nIBxbx2WjkmV7SJ9oiIDDOfuMMFf67Ec6takPfDx5o1dRyqRhyR5rFw1V0PSsJyAmVr+7leyBE13YnomT7r+hcQiHv2Ht/Q54bj1FRX8pUntkL968rKyFQl2+BgVMFVbgFg2PNCVWz3fPh+wBmUC/M+R97n+JdBbWCWEME8TdpilvJnAxNfL8O8+h3yd8sSnUpLNAAwc8qXYVsWnEDJ4Zxj4K+Uh7O0x+XRz/qz7zEshPjcDAMRjopicjkR1gdfF9fF9BcGIdIYWvB94AvPOnADbuACmFRThWl7VwIAShTKOn3BOlgWQ7llwwWHFyhNjtawHch4dNixGGZ978LiD58Cjzz2OJY1tsGyGDrPC8zZdpRQwIL/uIHDRjoq/hs1T/iG/hE5z+fGqtbQ1MLGvpZeVCPxDAiVZvK3EBhHlCeTqYyLa3KuYBs2s+Aw4IK9K6Dp8+gEw7OTR+D2FZ/iw22dYD6PEQzBIxmKWXAASZQ9BeJazqPCaCCdpBDPxRSOo/qIEPwOIMJp10wV4zdqnhj3fyQC+od5UBUq0ZigGwEipmIfABeWppuXVeKuD1phMwsPH7VfrJ3OYHhV7nPRoo1wNU8qZwye78ODWMxJH3EA3Drjou48YgzN696Rn2fOW45MQETt50VpQjpjuYFogEThnvtmvSeNuLw7EtxuzXG6a91paGpho1+JXmskJFp1idP44XGnBLh3zQ4pXuno7MKaxDiXljAfACzA5hxuLygUVSOOQNZZCc/3kfc5uMcAO6baRS2LdMz0qOSzMvxWbIEiUXD0K5V8dyOe3ZZwTDpNxE9C+gqPx4vVvhx/UaNfCS1rEkooDCOdB6F+8MCEL+DK/93cpX4fOKgEDVs74YLDAUPGZtiedzGuugzXHjwMAHDOgg8RUunOYeZ9D2N4RQZTj66RhgXGGBzG8O2DKwG0BA+lXBSMW2IIkAor+nvSYkYWS9XvVSwaoz9jtyWcVDC8mO4s4pHI5MBUDMUqNrwiEzn/9hWfAgCmjMrioJLBAEIOdO3BwyKiW1ScE8efnTwC0xau73pHDdiWd7G8ycUFijXO9TzYgTzK7KgxQIIp5mkZBlEY9VNaBedRxkYPMYqlPuxWfCbEbks4JmOAijWnCm6kB2bS96SVMVG25wEB2cDza4Zh2pJNADbhyYn7gGfLpFGgBBwbWvMAgLqlecw5fHDRZykxULjDGHgPzKq7r7403YkWQg6LUDylSIgEiTQOHxHrXJrI7N1NTAN2Y8IBkgeciCJJFIiYnxHGcKlRAjHY4QSavvTvyFhM6AjZsm73vxPMSDQELyEc+7q6uWAZhutOGNMlv46OVZ/mZSiQdMSSIYQ4hN81CxIHZI6R631+Q3V2a8IphkJ5K2qYv35ueDD43/DaQx2hOHRDQVrDgW2g4uFV5chaDB1Frh1eVY5lS3+PO15ZBQD4iWKdEw5ZD8sa2wAweB7g2OZAU5YQmQ2EfpxC+DwSDfA5JBwpgjED9wjCZKwgClJ18EkZXHnNUrfhYuVdtc3BMa8CjgU4lo0pQ/YCURcRw+kL1iFjCeU764hlvEQ7Jy1YAsss5hQdXlUuP6v6DKHu2stw1V0Pwvc5yp8WJvDcd6NtEKeRris/TlTA55cwiuFzRTg11ZV8zdTWUDkl8YrevvrSyXKkKcWm/H8eyPrHvCq+D6/I4L8O/qL8vRMMs1d8gpVN7VKEGzuErGRhg7NXfIJrDx4m/+8qHnnscVxw3rlFz9vQLOLhZs5bDgDwDBa6UttGu+/C9zlKbaHgqLoMOUdV3YYDqFW4THd8NqbrdkfsNoRTLICTiIYHyikA+eJVkYK83TSfk7IhGQvN0ASTJ5+4yMqmdgBChMuDxwjjokUbAQAXLFyHsdVCLyqk3wCIGAdm3vcwtuddzJg9B3XXXmY8f3hVOWbePQcfbBWCHEUK2MFvRFBAKLr94J6HwEosiKAhDZZZxzFNfHIPkEtAjcVzSqJBrbXzdz+/jY7dIsiTXsoHXxd/9adEAzglpwkWVu6FL4qiWOhF5XOQ58kcfdVUainhJlxpz0fM40+45K3QdFxblcUTkw+MnZPzPLi+L8NtkoiGCJGiCVQUzsIRuP/H3xPn+j5shLk5QFSEI1glYgpMmF8mntON5xOpEQVANL2A/tac2grHCcVexxHpCE6JuKZQ5PnuiN2G46jOTaPo74XONVOoPhGaUwLJbSgrkqxpMk9Gge+L1fP5NcMAfGrsW9axkXM9tHt+jNPoeo2j6Rvq70RMt6/4FJ5CZEBxvQYAhu6V/Dpn3j0Hs666LMZ5VBCXoMkOhOkFPNDzVp4oCMQ1MCiqn6A6jGU4j7ZE11Tv3lxnt+A4gCAGmnOqGEB1zIgAdKJhEI65+imtWHNqa0yHsax4KjSBiIbgcg7XF8ShE0RtVRbPTh6R2H8iAs4hrzcRTQk4/uvgLyJr29K4kBabt4jZ3BmE05Cf1vc5ljW24fSb7sGypb+PXHPH9AvB8xz12zpR9QzDzcs0S6EVEEDQVSegTdsWn50SIJOFDNuRZmwtvo1SJgB0K+2jv2G34DgNTS2sdn5cx1EHPlLcTzUE+IrYRucaxIakMJCbl1Xid5/lsaxxEyyLIe+Fcow68clYUAJutJ7ZzAJjwNwj94tFUBfTdbqCy390n/zsazpZp+9j1vy/oMRaiZ9+/2J5/CczLsKrv/st/lDfiJ+tbsHNh0bbJENBJHKcKRyFTNZkWEAo7ulBB7ojdWeIZ1dyrN2CcACzMaB+Sqss6scchOFdHJHsRhLJALOcnZR7woLRqW/OAQAemxRyFHWyzzl831ibOjGo0dNJxKX3Ked6Ui9JEq9UbGhuw6yrLsOUG+6MHFeNBLZl4ZiR1bFrX18dxtwN/XUGjdNMspjSP+IsMEcVqCkLqrXunHcrsepTEVnxYZOIkyvLOIDvR5L/dH1OXQToeYjodgUB9SsZs6urT/2UMMgzklsC7cEMgZ56XQEWhJyoljTOgBvfq8QDDW1wfY77jxwurzH5ZtJyDp1oTLFrl7y1Hh2cw/c55t9yjfw9DQERsZ3/43uxLe+ixLLAGAPnHIwxtOddo2Wued07mDX/L9KgMCjjYPNZbujP0fQXQqFwHCXFCIAgnGdWtcD3uSQAQObGpTKA6DhgcN9HJ+wyjmMiko1bW+EBGBeYa5c3tcvPG1rzOHTEYCxcswVXj67Ajye2xNosNG1jOTYmLkNyemBooPnt+hyOxSKcoivOzELnJhFbeyASWhbD1BvvwvG1Q3D52eekvicA5HyO0sCqkrUYfvWjGfI3EwFWjTgCd199BH5wz0PIlFhw86Jv0g+shOOYiMUU08Ys4OmVw3Dm2E8AAC/X76AKWph389WxNu5/6onId/WZ1d8uP/scnDGrDjzgUn1tbNglhFNTXck/bGqBZbFIlRZabUQoiJg0K5vakQ1e/jsNzXA5x43jWyIvSV3VuCquKVaymBjGlP8Vvw+JFnpNAIJJzEqa/Lev+DS1o1NvM2MxmdhG0Cd7khi3obkNw6vK8ZMZF+EH9zwkzNpW+lfNgsE5cFAJgPbwOCXypeAwAHDIy2VY2dQOD5/gkuXi/nnPhW1ZsBPaKLQ4nHzSN43H129the/zPiWePrWq6aWFfJ9jYEYM6MCMIxK5FFl2UMbBwIwDF0Cec/HnczglIdHkhfoRW+l8H/C90NxsQiRWTTlOxTImvl6Ge9eEBTN0S5h6XMdli/+KDa15PPlZnDMCgtiKiXayQo1tY9HaZnl8eFV5xCdj8s8QymwLeZ9HzNlpxL1czsWyxjZ80u5E67sVmDFyIQsWnQ2teeR9jhLLQj7notQTcXJWiSWJsyug56T/J9VUgTGG42uHABA6U19Z6vqM49RUV/KmHe3IuR5cziW3qTt8v9SxXDMWb0Sn76PicVGYz+M+OjiPTDBAxGe1nhn6fvQ8k1jUgMKN6OV/uC1q+6L6Akkw6To5n2NhQzMu2Lui4PMVem47qE5zpEGhV40ApAcRUdD/v/rRlZFr0hDNT2ZchOZ172DmvOXY95k8xg8px9Ip7ZFzVM7CLCD7aLT4yNQxFWju2AYAePam7xvvM3QvB5u3uLJP+gKwbOnvMXPecpwwZiiOGC04txoNfvJJ38TJwec/1D8YKaPV2+hTUa25Iy9z3W0AjwRWqrT6gno9Y0L3oHTjMlvk6Oc8Dw5j2OzZ2CcrLEMyXg2IsBZTjTQdxJVsZhXkEOozdIJJHaUsSSYxQG/fYQwcwoxMYorR+28xKZ4lIQ3BJF4b5BeZQNzIAwAuCpE4loV59TuQdWyMHlyaeC35nZJw+8srYVkMb9Q34o9rm5BhDF5mNZ6+/srY8/Ql0QB9QDg663xk0gg0dDajpqQqpi8UM9NSKIvJCjVjsYgF8zwg7/nY9xkff/uWhZHzgOYzeDTnBIFDLii8YQKF13DGRJSyZeH2FZ9GgjtV6H166Kj9lV+LE1xDpxDF6pa2wvU5srYNzoGMzaTPZXhVOYbu5eCI6T+NWKRU8VaPDOguwVCAKABsz8cnOLNCMbmxg8H3fcBimH3VJeL6+x4GwBKDUpP0Nfrth3VzwRhDiWXB830wxkQ0XZ4bn8myxLlA35ipe5Vwaqor+cctQkdQ465qSqoAxKvAXLb4rwAEJ3EBwPfR7vmx2C9TAljd4cJPcsHCdYDFUMoYal5k8LiPqmcYaquy+NNJQtzwPCWGikw8BqWXiIYH5jddfOsqkqxyFyxcBwDI2jYci8GxGPIeh8d9bO8Ix23oXg5m1T0quS4sJonm2rsexPMGK1V3MX5IOVY2tcOx7cByFY/Tu3lZJW4c34J/ej78jQhAFxELwcQpXQSTkzEwxlA7qEQG0lJKhGpSJ6LZ1NoGzjk6fb9XjQW9bhzwfF8EHFpWYkiKOokoAtnmACwrnCSIhqWYUAKOJycdgEGBwYEqubR7PlY2tcPKCEJxSoBPW1loULAET6AVFBAxZRnGZBUbz/dx4KCSROOA+qf3Sf9+yVvr0dDZjHMWfCiJRs+Z8bgf24Fg8xZXWp1I48pYDFZggetpUBS35/vIPgr5N/BxGwMft3HXmh2iHnXQh1I1oDAlTEQzY/YcOIBcRH5w2GBMGZXFf4ypRF4zIBEYYxg9uBScc+Rcz3hOT6LXWFlNdSXfuLUVeZ9j/JDyRBGHuMe0hetRatmxog4eE8r+k5MOMF5nql1mmtyXvLUeLo8WA8w6tvSQE9GUPy2seWoKgQuAcy7Fr2KRzYAQvX76pxZkrXhfyECS97lcGIjbnDiyHPNWt8pgULWuGk2yM2+7F21t+Yg5f/bVlxYM4CyG6+rmGh2j19XNhet5ER0i69gos60ucRUVah9Vwjn9pnsi9eUePVQYBNZaucj1ty1phgdR4teUOk4c6cDqyl4T13pFVKupruSbtm2Xg01+GR2XLf4rcq4HHpQr0sGY6KBj2zKfBRD6x6+O3h9AfBKbVvxOMLl6k9KesViEOBo7GJp8G6XMQ871IvXSbABthbZjU+5FfbhtidBZcr7gWhk7SrCAMHZQEKYHD8+ecwwA4JZ/24oJv1gpzln3TmxytLUJZd33OWyL4Y+/+I+iinYxdHgeThgzNHY8azHkYCPvh+13xeBBWLb09/j5K6vQGuhLajQEwSqxgE4g73ooCcZIJxogNAQIi9snif6d3kSPUyMRDWe6giyg6zMky8OyYGtOShNUR+bcI4Veo+o8ScaF1xobscUTis0Fe1fgkc9a8U5DMxyLIed60qwtCThY8W0Dc+nwPSn751wPFRkHru8j69hwfY5csEJnLIZSy5albR3LghNwmF+efWTB57zkqUUAhOiqV/McXlWOKTfcifFDyjHrKsEhhu7l4P0Gs88IAP7zgYfB8xyu52F2gco3M+97GM0dgpupnPfJmTMSr1Fh4njN697BHa+sQocXilAmwjn/x/cCAKbXlCMzqLjYd+efWuBYDFedFBYteeSxx7E80IV6MxSnV3Scdk/oNWQp0kFEA0QJxWPJzkog/hvVLyuk8xBOHDIE0/aulEXRL9i7AnOP3C/UqaCE/jMWryuloNQShaYZ5yJAEYIoZFuKvvLouUfh8fMmoYNzPHLOUQCKEw0gxLmcz3FETZXx91lTx2HvoQPk90JEo+KGYG+dJJAFzfc5mjvyqYsGbmhuMxLNdXVzcccrq8C5cIRaFkvMYHV9Lscwv62w1kYGJtfn+Mnrq9G87h00r3sHU4+uSdfhnUSvWdVMj02KMNn6ZScsK1ZxhhmISD/WsLUTF769MVLdf8aECqOpW4V6/MBBJdJPsS2YNCVB7WaVA3IuCJuOOYEop8a0yecJDvz6/GPksWeDz2mIhuAmxf0AGD/hOFSNME9WE44ePhhA17YJAYCawYJLk7MyDdRQIIolo8S8Uts2GgS+deNdIkqkC0q9E4jb+dzOiandQa8Rju9zuSqYOAIRh6Moz2SGJvFIJRQTIaltAcJTT0jrVCWjhXr+jMUb4fo8DG4MiAaB4uowC6fUitV+3upWTB1dgVv+7QCMvWc5po4Rn5duHZzq/knQLWoqSKRRw2iuq5uLSTVVifJ+IT3gurq5AMS425aF2Vdf3GPO1E6Vc3MOW3uuZUt/j9tfXinjER2LpRLTGjqbMWNChTQU6Oi6fa9r6FHCIceTZbAkAYjI+x6nHAAh91NOy5kL16Pcso2bGgGIWd3oGOdmfQRIdqyaCLoEXEZDA0qBDj+qpxBxTA2SvpZuBR4/b5L8vLOwLQuMc+OEn/W9CwMHYwgKk+kqZsyeA0AYS2DbeHamOTymK8aHDc1tOKSmEhuaxQSWyvzUcXjng08i593+sjCCCL+dGPe6pa2YMaF4zTaCSiTz3mrodaIBepBwyPxcatkYYNuRmimdYJixWIhUNqyIj+KhCV+Q5+VzOTx+6DBcvPTviUSQtEMaEdRP/9QCzrcJ30Ng4p1z+L6pkscIc4/cL6KHmZT7neUoAPDtRxZg/JByLGtsw3MXTDae84N7HopkaxJMNQhIDLuubq40XFiKk1T1rgNAJqj9lnM9YQIuwOW6auYmnStr23Bs4JnAuDB+QngOETpjTLxvFi5UdUtbceLIcoysDMngtiXNGJhxukRUvYUeMw582CT2qqwZXIK5R+6HXx0Z3S+GlM6MHToVyU6vQyeaNIG0VKhD6CAMTkA0hDSpAHpWJ0UjcMYwdUxFpL2eAKVNrLtmfOw3J6ioaMrWVEFKsQqWEd72rGNHHIG+L4ipM3BKq4ub73NjMGaS0p8WBw4qkUSj445XVskoaY8JrkN/qtg90s9ibYuHrG1Hwn9G+lk4to1HJo3AiGYRoTL16JpecQbr6LGZwJSALFN5pHMWfIiKjCMn3/CKDP69ZjAA4OI/fSpWPl+YSylOK9V9FdFN14mAUIfanneR9zmemHxgqkzNQoR2/qKNaA9eIPlkMkx4uQ8dMRgXHT42XecL4JKnFiHnc6PeQhwFEDqEzlGo5NMd0y+UUc6AqOBZSHfRkZZgZt73cGIVHtP9zphVBwfRd0XkQFmqnIstH6+fWIWRfha/274D81a3ylpznu/LIGEVs1d8svuao4HoRJu94hNkHUEMrs9x71eHRoiGTLk2D0y9BZBUM0D9Xz2HTJxJ2weaUEik6wTDL48cjqxji2SzwCxNBPpOg9kE3xVMGLwVgJCj/7i2KfLbjNlz0KFY28jECwiu0en74HmOO6aLiVw14gjUXXtZogm4ENISWaHSVSaOxTmPWVFtRVoABMeld7bWykkfHONclgY2uTvI2d7bek6vcpwScKkr5HwOB8CVowbgoAphkfp5w1bUN+diu5rpKc3d2YBIrylAx8iESVANE4Q0ulAJOE5fIMzr148dhAcawslB4gQl6VHNNQCJugxhwmARNeD6XFrz9JAXADI2zObAbd8vvt0hiXOkB5mIwmRyLsZ1qCyvHt2sQzVRX3/PXGNbZO7XjxF3ZZzLuZKxmRSlCZcs2iBN+Pv1ch2CHmvYtkTGi7qz2OrNjXJC5T3x8DNqB+ArQ/cCAJz/1kfi2tSbrxQ2S9PvaaCbw4l4kopvmI7rcXLkkF3Z1A5HCRAFIJPufJ/jrIMH4ZZ/i8beAcAN/7Mev16xTRZtp5JSLiBFQ4JlsdR73xxSU4ljZ9wpOdW46jIZcUBQixkS8dz/1BNSTHz1d7+VAaZEGKpFTg/7SSK4mfc9LBcFwEwsSfC4D84YMoxFCqewXDsuXvp3wPexz6CBAHq/8k2PNV4SEM5YhXBea2zESx/skJPdY8AvjxwOlhMy6PSlf++SLpOGC5nqpRWqD02gGCpTzg+QvppNJxgufvsjOGDhLtIaVOscBXySWNLBw0gG8m38+9cPAiBis2ZNHYdb5v8FNyQEOCZh5n0PS67n+b4xBYGIRyUyALJKjoMw4JXSRGwrTIMm/QQIrWiUYKcS0g/r5nZJilDnD6UXqPrNa42NcsHpbU5D6DFztF5YQh7nPpxg5XQAXL5oQ8Q6VYyDEJIKBurtmAjF1I6OgY4Dj/u4+O2P8NhRw80nFQER12NHDcdli/8Kzw0dmSoHAcLKOapRBAjHkEzpqv5Qd60glNlXd28zKcYY3qwLY8R0sYy+21zsZqBGLnAuNvMlsUlPg+DKwKoR4Wn0JC84vRDnoXG79uBhaOhslsmQKvoyC7RHRTUbcY7zcv2OiF6hhq50Fyr3MUUWmCxtOoGadCBA9I1WEyJwXZY2caNiXCht2jWBMlrT1IwG4pmf6nGCqbY0EQvVYBuUcaQpmKdY0VRuQyALo5p2sKG5DTPvexi5wAiUBH1u6O/p1NEDIr4dAJj1TpP0V/VmKoGKHo0cUO3nJeDYn8eV8a4gadKr3EcnEvV39bhJPIv0PXhhjnIdhQCp+9l0lWhM15h+14lHjV5IwvCqctz/1BP4Q30jABHAOX7CcYnFLzZvcRMLs1OcnlrAMMMY8oFYZtodzlSphlKcjxgxOHKcwnoINN46oRRyfDMGnDRwAOALS9usd6IWx6SIld5AjxIOFfcmjBk6BHVDhQ+nzBbVzW0kOziTwmyKxauZCEk/P4lgZDGOBMIEExVvZizeiOk15dLYMefwfbu8w1pXkPM8OD7DdXf/Ej+56pJYDTWVKGjBmjlvOeZPOC7GZZLCZY679i7woOigKpp1+r6IMGBhvYNr73ow3KnawGXU4wCwsKEZRwQF3u94aUUskNc2jLsJ6jU5RXTMb4tGRRwwWEQT9FVdtR4jHNVDra+wT0w+EJe8tV5GFicRSBLSWNLSElnStUnES6EgACTRuD7Hqs6tMgp7Z0Acy2TBoyxRQGR9AsDT1wvxhwjiiNHDjKWT0iCfcyPKvR0UxvB9jmNqq7FQ8UmpOiwZAdSyugTiIgDk/qM2s8JAWQVpxXWK0CbHJgB8xIL+WOzzVwJXFUFUxRhIZx1L4iSm39U2Ted5LFRaVdExrWFCv+an727Fr44eXPziBOjlpC59byNKgwXVJNqOKs9gTZD5qYpb4yccZ2xfPcckns2qe1RwqkAMI0KwLQsDM1akZhnBJLJJogvGWCcOFbaBeEzQ3+NJe2cC399gABA7fW8XITZ9EdBpQo8RTkXGkax0fuMWAMCUIXvJlTRJT0lCGutYkihGv9GxjM0w56tD5dbqqzc3oq4+rNCZFLZD8LgPGyHhUz7OZYv/CtfnwdYd0SzUtJyIzhtVnpFVdFTBijz+upMRiBOESSTbvMXF1BvvQjbr4PezhQn6/YYW/HFtU7hbm0I8x4ysjoT4UC0CXX8gMU0NQFXTE4Co/qJ+NnGaQgshOczlubloccRdgR4LuflCRTn2G1yBUsvGvNWtmLe6NVL55cpRA7DddeEqhKRzIP2YCjI168foWvW3aw+txNwj9wPnIlJhek05Mtls5FrTvVTC8Bhkf2ursjhyZJWsukL3znvCkadGUqctym4iLJnK4HmxQEUimkK7rpl+m3LDnSK4M0j22rxF7CNKEdF+sAEVYwwsw2JxcR2eJ4uCqDqOAxYJQFUDTXXOoxsAPMN7N30GgAeU6HlARJvwbBl+vWJbnwRzJqHHOA7JmFRzQE/EGjN0CJ6YPMS42uv+l0IiV5LuogZ1HlQyGJ1geCDwx9AknbF4I4ZXZCKVKZMIdVJNlUyzpjbeW7cVgNmkPmPxxkjoThqOQ6Is7cKmYtrC9bGJUYhoks4hTlFiWTHHJhBytB/c8xCYQuxk3laNBlJU830wg5VNRxodRl38VOVfj5xfa+Xw4yXNsBFmEve1QUBFrwV5OkxsYW4qLq6GutB3lYCSoBNWIVFOvW+kbNPWTqMOQfclrkL1nlUMr8jg0BGDsd11xeTRuNaFb2+MXUP3L1Ss3fSbw6I7OZiI5oQZd+KoK36GY2fcGfuNUBJYMj3fB+ccpUqH7w5KSgHCkkbVcwjDq8rBMiyi13i+CHtxLBYxHlSNOAIOzJxF1X8omNNT3iF16dFDh+HRQ4fh+olVsroNidc1JVWR8SB/za7ala3HjQPqFoMbWttx3tsbItVuxgwdgrlD98Jli/+a6OPpivdf5URztRwgghr6Q5mnatiL6px1fR5sbxFFJ5j05RAnIiclteFxH9Pf3iBLQemOUxOSOBNVzAFErJkK2q7QhSAMnYsAwBv/89/4yeurpfJOukypZeOEMXvFRDK9Mmb5pOCetyHaBgTxlNmW3PJdRzH/jP4b56JyECAIpQZlaOhsxlorh/krtgIA6ps/hcNYn8WiFUOvcBz1oRjnmL1CpMuqSt2cw/eVgZ8qChGMeo563pxDvpC4lXoJOJ5b1SKyToPt8to9H6fUCt1nek05rhw1ADNqB8jtBk2b45raPXFkOVxf/A+EwappHb7FasKZHKDvN7RgeVM7PtjaEYa/ADj5qrsi593xyirpowEEYeR9jv845SBcfvY5sa1C1HJNY6aEYqPfKTiVbVlyG5ZBGccY0ZDnPKLf0Gf1D4jWlABENMD1E6sibdWUVOHHS5qxsqldbiVJ2NVEA/SiOZo4z6Zt21HfnMN5C9eJLEOlDO4DRw3H5Ys2yO9pRDAVKsf65dEHANpEXNW5FXf+qUXWOnAsS8rrU4bsZWzzwEElmL3ik4jOkVQ1dMqQvWQ7r61tk5EGnHO4ro/zFq5DeZBfpHJEU/VR+k6/5Vwvtus0FVv3fY5O+DIN2rYs5HyOk6+6C6/eLSxnZAmTljMAJ4wZiqoRR2BDc5skjnFDxgIvLAYQJRgC9YMySvU07ld/91sAwB/qG+WWJKqJGkiORaOFgUJo1lo5jMwBV/7vZri+ECtVXXmfQQP7BdEAvezHUYmHapsTaILcf2SUeNLiylEDkBlkY6QvrGX6JMzncqj731bJiYgb6KV0ddw6YSCmLWjG+Ys2hi8+IDrHCnNAdO5Qd/h+YLl2XPT+Z0FimxUrf3vZ4r9GDAiFzNYu57FdAkjRJ+L56dUX46q7HhQ14WwRLHrUFT+LnPv8zVfjjFl16NBMDeOGxLNU6djyRlFA4/hJN4l++j4G2LZxRXtrw1b4nVH/ju4UBZKjRWg8KSltrZXD9ryLUsuGY1nYfq4HHiyOtfNjt99l6PWi6w1NLWyfQQPhMIYy28L5b30Um3TX/HMlXAhiSBK5dHzEIIkGEIQCABct2ojLFv9VrlpAMAldF9f8c6WxLRXTFogXGJHPA8+363NMf1sQubHkVbYMoweXorYqiyNqqnCoFq/l+hwXLdqI1xobcc6CD7F6cyP+vHlLxJyttpv3Oa6660Fs3uLi2O/9XCr6JZYV0Uc8hH6VEkWkmhkUH3zpzRswrroM//7gFTj9wmNx+oXHxvp+5m33Yv+vnAkA+M7xt+KUf/1x5Pc8NxdHtDo5HDCZlclYsMODKrYF75REbBccru/j3q9GS+6ubfFk/JlYrMQ8YRZQO7/vowMKoc86QlVwAMjcf4JpnxxyLuqgwTxxZLkI+INg7XWH74fZKz7BssY2lNmWjFTgXLyopFSBfC4n07dVYwHniJXmJSMEnZf3OFzwiPHDRFD0LDlNiVdTDQ4cVCLFw9MXrIv4ThwwmQnp+X4kF4cKjGcdG1aJBZ7naM+7eGPhTWhb2BIq+TBzGQA44JCz4HcGm/WWWPA7fbnTA8GUen1d3VzhPFUS9oiTqItUfpuHuz5olaKnWqVmpJ8Fz5ZhxuKNkUzZ3NmioUwW4H7/I5w+3QM0DfSJxzkijkfCqk+F6fSJbXnkXA/T396A+uZcpCC4YzFkbHMNa0CIStOX/l1ylLzHI8RqM7HLm24+z3tcGjYY59KvIPvWuTWyEAyvyOD+I4cjHyjojm0H+TaWLPtb35zD+Ys24ry3NyATFN0gb75KNB7MMWk//f7FGFWegQOgvDwDABGiKQaqfpPLudJfk3VslJdnkkvWBgsBObUzNpPvSs+VAcJ6EyrWWjlpPHIsC1WlGUk0tg3wvi/SmQp9SsFkpm7a0R6R3x3bhoO4OXl+4xapfF+2+K9yspK5V6/8SROMctOfPbYa2zsGxvqhbmAFJOfpAPFKo5HcHSXDU9+RQN/blCyKPFsmOapqVXTBw02sFOixYB2eF0mZJo5DVjETh1neuNLIbQ445Cz5OZdz4fs8wukomoAKfwCieDudH4km4Bwu58aSX8YdB7Z5+NnqsN511rax9VwlcY6GNtjwq79xnD7dA1T18UTg+3AUCxKt1qrla3velRsdqZ5/sWtX2JTn+/iPMZX4ytC9sL0j3oeBpdtjx9RYNdoJThoTJocr5+lvRvM/aANfICRm2n3hyc9aZKSByZ8z5/B9ZY0CAMK8bFC+w0hkgGUY7p4hnJblkyqxev6nkXOJaHQi0b8PO/g7yGajr179nssJB28mOKaarUs98S70EBwOsYXkWisX0T2BoC6aRjw/W90iRcEy28LqKQV023Rqb5+iTwkHCImnGsCmbeEkdn2O89/6CL86en+jnqDmmKvVc1TYHOgAZDEQIEooT33cgZeVcB89mJAFjjmXMXT4XnDPVnm+Gu5DhNJygCCKvdZ/LI97LrBobXOEA5EHXH02KpEFhPUXPEnEPKJnzL/lmpjoddVdD2JcdRl+9sIPEvUXgspdVCK5+A8HYvJhYrvzBe824qF//RBAkEbQ6csabSqyto28YgwAwkLzQMhhiGBqSqpQA/H8JJap2t728zm4L7gMqUty63dgD+EQ1Li2NVNbwX2g6knx2+kL1skqL1nHjpVuIpgMB4xBbmOoY9qCZskNiJvoqQ0ympox/Pb4oVCJBoDcSweWBXgcGZvh/27N4V8GZ7HlgC/J8/5P49+D/SoFF1V3gyMjhP5cV44agLr6HYo1jyFjCy8MFdbQlf1s1sHPXviB8XmLQSWYJORcD3C9yD07bMCO1FEPrGoMOOvgQZHr11o55Ld5uOSD9TKRjTh0KWN4/oShOHbIZvh5RDY2VsEs3TvXP7BLCMcE8uoDYjUaGIhuuq8jtLgFMVPBSyOLl05QZF4mqBYgU7Q1GQIW/a0DR/6T2Gp8e8dADCzdjrrD95PWH1oSv9W8BVsGfynSzv8b8gVgCHCD3YyfrW5B1rZjuUB/3ixSL8YMFYGvd9Zvj/g+aA/M3705E20LhS4w8bTDY+NWiNOoXIbw1I7DEs9XUWgPTX3cXHBkwDBvdSse+mdhGSSuc9vKbQAQ8BvIBaT1XA5mbRbt0ebFgKASjYi6UD2sz7BLla2a6kr+wddb5S7Qr28SKxAArGl3cMyrkGZcD2KVciwL+cAAoJuKgZBrkOnXMUxaQpJRwLEYll4xFqtXbgKAiIFhYOl2nP5mU0QMA4Dnq/bCvwyOyvYqSJQjA4Mg8nCxoP1PaVUmY0PO5/joz09H2iKCWP/+r2P3Wd64EidMnhXTYdJwmLMHvCs/k7EAEKZoiir4zvG3IufzxLRpumuec1meN2MxtJ8XcA+FW6kEETkOxOy9o+Z1vdD6brtde1fAPeBr/7RZDuDYrNiw27EY4EUXIXK2wffhBcQDRM3GWdjIeR5cz8O9E4bhsvf/HjsHQMSypQaXPrZkI86bGCr1REQAYkQDCM7zPJKJZ8sBX8Kmgzdi9IuWTIyzmQXOxCJA/RL78jBhZTPI9idMOg9+p4/Rg0uN95nytVsTdZhCUInG7/RlWjIA6TBd3rjSSDSAUn8gGMAME6Jmq++i9cyQaLgXOEJVwvABxgHOxP+m5XzN1NbI+YnymzJRRs3rve3a+wXHAYLB1MiY+8CN71XiI6WXL9fvwCm1A/DSB0LJJ880ORLVou6ACNhkuXZZtDuyVccVY1F7958j+/bYTPhW2vMu3Ae/Le/7+gt/jPRNFwEBQYQZm+H5qngc3Leat8hz1J3dyEHLOJcOwnv/dW989/WPpUnYAeBlmExG832Oz1Y9F2l/74O+Lf03QHqCAeKcBhD6E89zdHgePlnxGxmGc+qxt8QIh4oT5oMqpfsHP3/EgCcOi26xqIpljCE6A4lo0ohmXrjbZCQ1SLl+1LzeM2Hvco6TmPEZDPCsCWLgSXnk/wfwvBa8+aWhOOMPTXL0KF2AcyHikBc+r0Rk0/aJrs9x5SgRdVB/1VeweuUmfOv3jZF2dJxw2jER4nlyclWEeIhzuT6XRELHVW4S2Q6RjgXe8qVXhPqK8z+bwBEEjDIG5MUemp3BJr0qho87I/J9Z4iGohBGlWfw+sLHYuezDAPvDGLRtPAo4bhsQVCAFJYVtZRJKBazCIdR5kIx0WzN1FYzfXEIJbmXWcIuJZyGphZW+7Lw66w5tVU6uxAQjcr9GX22ACsDQTQaRLiGj2ePim//sOrTfEREe6ChDRedEP6u+mSScMJpxwAIuQ9Zxk5fsA7jh5RH/EtAmKMDZgGBvmDKiqy/6iuxY0TkepjOuOoyrGnLY++DBDekzXspqDMt0Sx4tzHxtw3Lnyl4LUUWZII+hrtJR2er7wdcFZqZWV2b9AmuUEMSt5C+QBvw8xrHCdDblrhdznEiTlEOSTyMx2sKBPYAcB+YN6UUp8wLucm7U2yMKgt8Hh+H7WeyWZz39gYp8qjEs1/tSPnZfXOLfIc2szBr6sGJfVa5z8DS7Xj1BJEX/8Ol26POWYvBCdIKqMAgGQcoaDSp6KA87okFVM3W3NDcJiMGOjxPOCOD6x761w/xED7ExX+I71Gkgvw1KkptG+1+PMaFxLSkfnZOA7jH4HmQ3EYFA8JFEeL/yLEu+mkamlrYqHkGR7rhvK61nB67nHBU+H6weqgWFs3XQtLBiS+0yULlwoHmwhVFYqQJe2Dpdkxb0Cycc8GCmDRZaVdksmbd8dIK/PBrtYl9Je4DhBzo1gnx8B7Cya//HVWlmUix9eePHYIxY/cBECViAbHVBzlA9Qo3d199KWbMniNW+iBMRtVPTISRhFzORTbrxKx3QJxoeJ7L+msZ28b0mnIALcJ5HBBNTPzWmFEaC1mxSb+rw2/6jHCMoTYKiCBUhY/C0PVMA88Dln5DmKsbp4nJosrRJeCY37gFr60VBQSLJcZN+MVKuZdNd8v1AmZiAoBvvLFZfl56xVhpsVu9chPWbVyLycefFGtL3crvjYU3ARAO0A3NbfjPBx7GHdMvxPxbrsHUG++KXOf7HG1t+Ug5p2zWkcQBhISSy7l4fcFMAMn+oHFDxsaIhyIa8sSd/HhWLiCsZECg5wTnEdfZ1RN/Z9Enna+pruQrT2yNKI0qklJw6DzdeiK/Z6Ln53PAZs/BiN8EK69JbgjQqlnN5r0rJvclTy2KnLe57huJbRTCqtdfxMD9x2LCL1Yi53qorcri55MZRuwXcpbVKzehtGKHkXCcS5+Tk/+TFb+J/HbAIWfh6OGDI/vVkOgGRGsoq8dKg/FgGfH7/P/+oTxPJxyTeLZ6/qe4rm6ujIpuPVNwGcsKiMQ3L1JSkgAABoya3zWfTH8ksj4jHDI7W5Zy12BR5Ryofdk8mPMmt+OgCjd8IYHUxT1haSNO88k2hi+/bKO5Ix/ZmImgOkkpinr7L06L3W/ojBcj38kB2/7At7r0zE8//f9wyVvrg20afaz8/jgAoUi2sX4tACRynEKEQzj3m5dL4gEQ4T6UVt3p+8hmnQiRqCgUeaASz5Sv3QpAiGqg2g3nIWpaTkCEcCCIjMTqYshkQ9GuPxHQrtNxLABe1OmoD0xNdSWvtjwprtHgMyAWlvHll8WBikDkKlS80ObAdtdczm7pFYJLECgj1bn0uQiHKoZzFggdw73/mwXPUzmQjmzWwdHDB8vvenqAXqnm7qsvxVV3PSi/WyUWsrBk2adigaCF0NaWR1nGEdHalgXH98EDU3sxxKxevuBUphoTkQpHwTteM6UVsHrXodlV9Dnh+D5gUQECBuF7CYYiUQ+yhZVNXhuAVq1hz8f1E5XD0HdCxmao0L2tAfarHYlDR3yM99ZtFRv6Mgsu95DpwhYSZdOfx7prxhsU/vQoyziw8xwLG5rx7MNvyjwYCrNZ3rgSY6Z8UcaxAaLYxutThM4y5Wu3oq0tL/WjYtBFs59f+gucfNI38Z8PPCx1JtfzZEFCCbKQFVEN9YKTutFH/KCIQMEH1ZDQX4gG6OPU6WLnrDm1NTrZ9UgCNzzOfUE4E18vkyZgUywaFdqgJLnbV3waMRn/8uwjMfWwaFYiAFR8bx7g+6itEiE0uo9m6RVjEwlj6IwXU+tGG+vXGtup+t48+dnLMPA8B8sw5HMu/qaIbssbV0riKZ9UmZqrLHlhsdwyRE1OAxAp/6RyMFqznKD6jBp/xgxvVxJLsEAmwvR7EAHQm97/nUG/6VBNdSVfc6oSj6Q5zgBIxxkdG/gr0X19JwSpywQOTT094aJFG8NAS4h9Jd+/NVqbv2z688j7HOuuGQ8AmP7axzIxjVCIeHYWh/zwVXywNZqJR6nTesiNyi3SEA7VGKB9cChAM3RkivyfM2bVQd3vk+5N6ekiwjloNIgfixWT1PRZIxTJQyfAUS/1T8LphwHbEEub6iRToBoDCB73jWIZGQfUHaWpADwQ1DOA4CZkVQOAk+9eAMe2UVUamu0eODGaOuD6HGPvWd7tRyyGlU3tcsISSCuzLIZzv3m5PE7EkkQ0yxtXSuLa/ytnykKFNoTxgGLPSm0bJ4wZiozFcPpN9wAQUc+U6UmRzmu+baP5DAMlsLiIDB6nGRLNEXAj+l11evd39CsHKIAoD1TCb+j7kCfDLrvclU5Q2qRXd24+O3mITKGmajo/W90iw/gBQQTnPvE28ER4HaUi7Fc7UlrAqAILZTtyxlDxvXnIWqzbZusk3DDly7hl/l/k/TI2Q6dCSH9c24TRXz0LH/yv0HlMRKPrLcMO/g4G2DZchNwLwedM1sGo8gxOPumbeKP+QXh+WPAQCOpCMD8gGFco9wBMWwbElP3Ij+YIaOI2aYtR7mr0P8Lh8cBAWoRcrebDwIyDnOvh3SmhxaDa8qSFzYQScFw/sQqz32uJ/xiY7vRBIeL57bEi6vn0N5vAGFCWomL/zoBWehcct33vIgyvKsfpN90jOVHO4KxNCo85ftJNsCyxpydjTIpdgFiXZisFOaj6Z6cv0gscxpC1LTSey+HnhQMaAHwv6p8xiWNqkmF4EGHCWoJ+VFQv2sXoN6JaQ1MLG/VSBUa9JKwolIMOSxARs0Sym4rpNeVoOZtjVJmLasvDqDIXQ0q5jCag1AId+W1BgW+KGUNQRZ9ZiVtTqLoMlUEiJN3HBN1PVAike3T6fkRJd2xbVqBRsbxxJaZ87Vasnv8pxg0Zi3FDxuL4STfhhMmzAAhC6fT9iC4DxDedtYPCh1Rv2uUcjWe6MldK9SvrVrHIn3wO7cHoGg8x4pDtqf6+foh+xXFkwCc51QoEAAriaJGWtiGlYsQbOxiGQBRW/6+DvxipdEOxa7r1zbQ9eJpdnwm6YSEJA694AYyxCPG0e77REXv371YjazHkgucnJ+iG0w7HAYecFSmoDkQ5jVoD+rNVz2H4uDPQCV9W+KQ6aVfd9SBKbVvudkDxcFaJBS8XDnzrmYofzWRGVqEuxZ6izwTQuYu+5xGNf390eqroNxxHhdwnR119AjROc7H5rDCClzHACch/2PMOvr4gi+xTXNQF0PDUx4KKZGlV/aUWeUX7DmjGvgOa5XfX5/jl2UemeqaN9WuxasaXY/WkPd/H0BkvYt67mzHv3c1wLn0uYqjIWkzGkxFGlWfgep6svqli/fu/juk7jDHdXwwAMgQnm3Uk0ZRPqpQO07KMI4sDel6YJsCYICKKJzSB+1GiIanB98M/0TflfSNKkP2VaIB+xnGMoMQkiMXOzwcvS1EwGROhGYCwkJ118CDjbgQU9JmmEKF6HuGgE76BjfVrsfSK4HvdX1I9wjMvLsYRY4Zgv9qR2FwXDbmpvfvPyLkeLnjibeS5sFqd8/hbyLBQHNQJ4fWFjxkLcQDx6IL9v3JmJGPTVJVTJcC2hS0oL88gl3Mx0GJY0+5gzMBwoVKJR2ZbKsYbArOAHy0xVxK9cXxLLP3AxHX6M/olxwESkpP0VSlBXCACIXSC4fy3PjJyoUIoZhotsy1c8MTbBc/ZWL8WVX5nor9nbHUZOrgoQs44D6qaMpmv85s3zDFm69//tbFYByCIZ/RXz8LorwriUi1oOlSiojJQtPt1zvUwZqALKyMCamUWbhDFob4GjmjBjWKQ+XkB8RExmqLh+yP6HcdpaGpho18JowzqTxFOUT2pTWX1phWKChF+443NyAf+ByDkIsaQD0Rl7jRbixfSg4irqOkGBLLUvXDuKKxeuUlWCWXBP2S0OPXYW4x5MsVw1UljxOZSPPTZ6PORdJsSy5JEE6mhxjmsTNTK6XnAzcvMnKQrcEoQLtuBWFf7Uv8MrzGhX3IcdW9HmXJbYKJzHl/tpi1oxrQFzRiYcSJxZjs8z7iViElM2JlV5cePvYn9akemiizYd0AzagaXGBeAl968oej1SZEDrufJNGeR6hy9ARkLAERi3oBw79DMo+kjmdPizcahEXcD6T9A9N33Z/RLwiE0NLWwUfMrZMqBqpQmwfV5TDehJLXWM4G2M5OvVZVU3eSsoqfCbJ5YLwh44P5jg8qfYT8AQbjfOf7W2HXPPvxm5Pvq+Z9KEzQQEo+HsHh6hjE4hvwky4o6VgkUMWADqHga2LTDAbNCXXJnsOhvHfjRksrY3+6Efieq6SATtb4aq0G6VIsAEKKTaW/R3HfDz1QlRiUwtVCHk1A68uS7F+CzzTvwwrniu1qVRsXG+rWRmmwqKNKA7n+LUjgx5ig04IBDzorsHgAAM2bPEWEyyoZRM+eJcCBmi1oLLmDc7Fbd6UAvsUvwAIz4jSuDOn88UXCnHy2pxI3jxeedFd8OqhgAfBIviN9f0SeEo0dGm/JuUjemeZRNBSIyNpNOUB3cB547pQRT54cOHo+LxKxHJo1ACXgsgprw2eYd+OGphwLYmqqrFPk8dMaLsoabHcnkU/rFOTzO4SgbYuU5R2tH/Dmuq5sb21XNpPxbFpPlpVSiuf6eubjt+xdFNswltC1skcmAFLlAkQRup9BNaF25+dAWcE9R9HsQXZoT6HudqNcJh7I/iSPk88DY18KEpFh2qALOERbdJvOzMpyjX9GzRtsj30zlVt1O4JT5HfLBGQNsxaZK27Jf8tb6yLYbpMgT0agxbEkQCXFC//jKvStkkYtfnns0LnlqER455ygAwLcfWQBA5PE/d94kmb7NfABaDbW2tnysrlpVaSYWflNVmkG758csaq/+7rfwmEglePr6KxP7Ttu7E2xEiQYIAgR6WNgnglHnjAqZk0VRH65YOEe/0rdJbn0mqkm5vcAd9RRb8tcwFgQBKlmjBJUAh1dksOSEkHgiZVeDdiueBmxLlJlVE6u4tpUiAFlqVycQlYskYew9yyNVQx2LAT6wPUjBnnrYN+S57mHRzNKph30DQ2e8GJSTirZr0kk6bMDRzhtekUH9tk5JNOTgvPzsc/DHm+4B7+TC2akZBc687V752QNkrBoAMEtl9dH7zZrQgv/5TOQ1HTtkM95sjOc4JeFr/7QZQAvOpOEMCgpyQw0Dy4IkGiCUNj74emufEk+f6jjF/CIm+T4SNUsmaKXXKkt//5R2KU7INgOCoajqrC18JurN1H4R0dC2FJSXM35IecBx4oSkg1KvhfVOdKD5vqkFr9Fx1UljcPfvVqd+QS5EDYLHf3s/AGBNW95Y4xkQsW+vL5gZIRoimLxSZlePYaNqNRwIo5wR6pv/tncY8UCfqZAH1YggyP1vEnw2HAmBoeo5uzAItNcJR/fL0DH1O7PFwJJViwWp0lQ5hWveabp4zdTWSF4Os4AMEY1aAE9BJMmNh0lwzOexDa08TqZc4MNtUZtsIW4DCAMExbt1N+Wg3fOhb3teoskvww7+jtRBXl8tJiuZp70gulnF/U89gbuvvjTGae6YfiF+WDcXliVay5Op2hIKlyP9AYprgIU5NJYVdVCr/jUWiNym2tAyHpEqfFJkgnpukCRHMDlIe0PPKoQ+4TiF2GdDUwurnd81RXDNlCBTlAN7l4tLLfUFaGAW0NyRR0XGQcZmqKkIbar1zblgI9voFKP9dzIsFLUeW7IRP313K1Z+f5ws7dTROiDRPP3IOUcZ07JV6NHSRJC3zP+LlIaGHfwdGVdGO1DT1upUT5o4xPBxZ4AxFnFuMsawobkNY6Z8ETP3+i42bxFcZeheDjZvcWV5qRLLQoYxDAxSp5vXvYNZ8/8iiiLq48rDBUwvuqE6qYkbyd+Ca9RaAmtObQ3DqmSjCO/JIaPmC+FzqeMUQlceuKa6kke2vFNXvwLXVWTEliHDKzLYe+gAfLZ5R3Cd+SqVaAh1S1tlTWcA+PRvg1A1KG712pZ3MSjj4JKnFkV0GRP0KOyD6v4SOi2DY16QpckYE9muoCBV8b+6JYfn+3BsGyWBIYK+qxHTgCCaHWPL8a3JsySBdgYz/dbvCQuc2N3aEI+nLHOR6Gc/SjzFgmjV8sfGnQeCNtXz453ZNSjakTRmQVVBT3PTrg6Aqd01U1ojKbdASDyFCt4dto+4NW33Xt+cwz6DkkvXpkX97Seg9r9eT3UeIc35H7fsAGMM+1SUFz0XADa1hnF6PNjc6YDBXd+UScX6rYLDt50JZDJAmqKCVD+CxLekunn9EWnmZyLHUSfr2k3LEhsYuc/41OfS+d2B2u7IfcZj1PwK1JPIxuLxnqZ+jNxnPN7dxHHYPizCdQr1e+Q+47v0TMXGikBEU+z8L1UOSNU2nV87qAT1gT7GGJM6UZprk8bsgMEVaNrRDsCN6BeFxgwIdVZyG6Qdm2Ltp0Ga95Z0XU11ceuckXCIEOjG+a3rEhugc+jBC527M6B233vhSazdtExMEmXVq5/SGsllN/WDrnt3E0fTjrBuGgA8cMhRuOj3jxe8t4r3XngSh542TX4nS5vajnrO3OPOleeqRNPTY0t72pAOROKcOn5qv1UUGrPqAWUAWiNKeKEx06uzpn1WoOfmkn59oWdX+5GGeBI5julB1ZcPABf9/nF5Dt2QztEHVL82LXQx7dDTpsl7mkREMm/q/aBBo37SdhuEj7Z3Yu5x58rz1f6anunQ06YZn+mj7Z3Gc+i4iWhM7ahjW6gfSdcTKL06zbWmc/Jb18kxq3qG4erRFTLMptCY0diaFt+k59XRnedVz9WvNy1i+jXq8xZCzAZFk9D00j7a3hn5UztA59NvOtTjXQ2nSGK5NdWVnNrSSwvp/aBBo35+oaJchNoEQt6mTj9yvnp9mmc6/lei3Z988J78XR2zTUqymE40+rjqY5v0TKbjRxwl4tjIh0M1o9Ncm3QO9XWfQQPFLtpPFR8zEs/yW9fFiKanntf0l3T9ey88mXi9fu80nM4YMKFPVHrYTZ1+5M90U/pNBx2fmE1vyEsiYrWP9VNapXlajW5O6od67T6DBsqKMUtybuR8tb9pn8lEEOq1dJ76PKZx1Sekfr9i/QBEEpoan5bmWv0cdbLRmO03uEKmJxQaM/UaQtI86u7zmv4I+vMceto0+Txp7l0MEcJJmqj6iqk+gH7TJTlzcGVPg/rIKP0QURNooX4seuRm+VK/fVAlbhtXeOu/NM+URDTFoHIoFZs6fcw97lzMPe5cORG7MrbqFutpr9XPUfUBdczyPsffW6NZtiaknUdA+LwAuvW8BBqzrlyf1KdCklGM45jEokITwPSCexLUnyS5dtRLFaGlxxLhOBVWdMDUlROI6knvbhJFCoGdI/o0RGNqv5BYkCSqFMPyxpUYXlUuowO+/91ofQJ9PNJAHbMDqytx/5HDASSPWVfnEYBEkQ0o3ucn1r0v2+jOmOkoNpdjvxaT7/SBmph1UnOd7kxMVXfSQUqcp4S2Z7KiYEf1AEfej5R0Xcmk629avhm3jRuC65dHN5RV+1vomYjbJBFNseemlw5EzbITDbabtGNLAZynHnsLOjwPBwyuiIxH0rXq52Jjtmnb9pgPjK7v6jwCgudNmEuF+kz3W5JzY2Omnqe2sbOSUZeCwulmanoryblpxBL92kJQ2eTc486NsHKC/nImvl6GCfPLkPM5Nm2LJkUlKb20MnYm+II/bGrBxy2hv0dd+Z5Y935ERCtENG+cPwJvnD/C2A4p0NQf+tNf7jtvP2zsI2HOi9dgzothUhogjAQ2gI1bWwtcKbiSzpmKjdkvjz6gYJtJ0OeRPpcISfOExl3909vuCrrj70lNOOrD0jH1gU3ojkiggh5ItfqY2h77WgWyT3GsbGpHfXPOWI1TJTx90gLATcs3xy8CYnn66qqlW4x0fUUlGhVzjzs3toJSn3Qi6i42NLfJwundhWmxAoqPmQp9DujzSLWMpoU6Rvo7SAOd8HSrXxrXSZeUEtMKENluXYPJ2dSVQaIHolVIXY2obRIdZBUbztHBPRkUqUL3O+i+HRNsy5JF1tP094l17+OcEYfICbJxaysm/GJlJJpa74f6PKb20kZbqPvkXKuUzE2DGbPnoCzjxEJ7TH0FUHDMVJieS/e/JUUs6HOF3leSH2ZiVojnxbjOokduNvaLRO006DFtPi2LXK+IDOrUdmxbVGUBIrFV6iAVUq4fPXQYeLYs8pu+Im7q9CMytOrbSZoIeqCnCtOEIlkbADZt2w7bsrA976L27j+j1LKxd2W57IfpeiDq4U7rkAOim+jG6kEXuZZ2XNOhj5n6nGn7pUMP0UriGOu3tkbmAo2JPrn1cVQXeNNCnaTzTn//bZwz4pBUz9Ajia+qrFpMf6GSRL7P4QHyr8NTckAQF9OKYeaa4oUeSIYuJH7o4JpjVUWSFUj1EwHhrgNUEIT6Qderf0B8lU4rivznAw9HiqmrUEkiSYQ2pbQkjdl7LzzZ7ZCYD5ta8GGT4I4PHHJURIRW+5b0LDvrhyHOYtKZVUNNIcQ4TlPDki51IqkQR1I7n616DsMO/g4A4PjaIXj8t/fL7+oq+VlQpVLXGz4zVK9UVz7atBYQZlNTP2jQTptzeeT42k3LYu13+OF0orYaljegZlxNhHNQW/Qb9elLlQMSFXPTak4vU+8bEJaF0vtB4HnBaUwTjo41NSxBzbia2LhQMpzavgp9zKgN05hRG3r/TKBJT/1S739gdWVif1QkLYZqX/R7mt6dQLr5HyOcFy673/jSTNBlVBPb1gfvCwd9OzQufNbBjzjqQsmOdX3phcvuB3B/rE11kgqIFzdtwYc6t4vNIGmyNKxSpgnQ6cuME9mW+jz65K8ZVxP069eSeKiNzqDsCI3XOSMOiVsjC6ye9zwa7Z8+Kdvyrnz+AwZXmBa0RP3S9JyEQmO26JGbjcRRaB4pOXA8yRpL+orsfxEiVLkOzaGIIUu5PqIzG54pjV4ZE9W6yvZoxTFNOiD+ck3X68qhKqaZ/gRBibbV9tMaHkj8oHZ2Fnpb1CcaE71fNF4mnY3ED71v3XEum8a2u0gas6T3m3YepdWN9fuQEYD+9FjAtDARLr23QmpHjHBMg0NynzoB6DPdpLuT0ER09D0pHinJGZoG6mCoRNhd0ItPaov6ZSJqk6+GMP39wsXc06DQgtYVdGfM0syjnc3o1H1AgFncBswETtckPU+XQm6W5NzYxPzs/V9HJoDJjJg28pmuN50XF9PMKLRKFGpfhaqgp+lv2rb0futjZ+qzvnrSbySKpiXutGNb6NpC56QdMzo37Tzqrhff1GeVaAo9D93T1E8Axn6qiBAOUa9ptaCHVv9UbkNRsUnigcnbaxLR6Nj0999OtHAkHVev19tXVzvdU11sYqpt0WRuWN4gn0lty/QS1LFLalv9e2Ld+1Imf+Gy+2WbPTW2pmtN53R3zPR5ROc2LG+QwaKF+krnd/V59XlBx0NdOP7Maj9VFHpnQIIfZ0nOxT7K6klKns4C6Xd1siSJBsVEholZJ3KOuhqnbct0vfpdtb6phgjiFEnKbGQVC1h+zbgaYz/oJehtqeeqL+m0OcZbRoiGOGxPjW3StT05ZkA4j4CoscDUF3VMaD5193mB6DPrYhodp2dT+5n2PkYZs6a6kk/MOtinRDCk/QeWmE6TD6iKTkdUd6+c/TtNOeO1d27aHnNoXbNP4eIad27ajqRz1PZoEtCzqs/5TlNOEm2a+xFMbennnlYZ/pZ0HhCPfevpsdX71VNjpp5LRo1CYwJEF1965u4+L/UlzfX07iZmncTz9TkIFIgciESaJsi0poBGE+WmRZLsrOd/p5Gx05xDK2ghc2vatgjF2gK0cUt7Xhf7oaOvx4ywJOfKpLKuPGva/hRCV99bobmrz8FEq4a6WnTl5r2Rk5O0inW3LSAelmFqk85Ncz/qo7oiFzq3v4xt2nsD6ccszXn9BaoqUOydqc9VMOSmK9YO1UrRXaS9tjvZjISkwSnUZleeqTeK5vXV2PbkmOnndbXv3bnG1EYxqM/WlfslEo5qRSk2qUwrUm+hN+5RKD2iu/cr9hJ083OxdvpTFUugeEqJel7ac9OOSW+gq+Ob6uRi9v1i0ag9gZ6+h2mgTO0WSpso1GbaMeuNSqm9ha6Mmen6rjxr2vN7Cmnec39bvPZgD/ZgD/bgHwH/H/Jk3L6lITkcAAAAAElFTkSuQmCC', TL_W = 206, TL_H = 140;
const TL = [['tl-ride', 'play', 'Ride', 'Enter'], ['tl-ward', 'hat', 'Wardrobe'], ['tl-gal', 'grid', 'Gallery'], ['tl-set', 'gear', 'Settings']];
document.body.insertAdjacentHTML('beforeend', `<div id="titlem" role="dialog" aria-modal="true" aria-labelledby="tl-h" hidden><h1 id="tl-h" class="vh">Clankslinger</h1><div class="tl-wrap"><img id="tl-logo" src="${TL_LOGO}" alt="Clankslinger: a cowboy's face, half man and half clanker skull, under his hat" width="${TL_W}" height="${TL_H}" draggable="false"><p id="tl-tap" aria-hidden="true">Press Enter or tap to ride</p><div class="tl-list">${TL.map(([id, ic, l, k]) => `<button type="button" id="${id}"${id === 'tl-ride' ? ' class="tl-main"' : ''}>${icon(ic)}<span>${l}</span>${k ? `<kbd>${k}</kbd>` : ''}</button>`).join('')}</div></div></div>`);
function tlShown() { const m = document.getElementById('titlem'); return !!m && !m.hidden; }
function tlFit() { const lg = $('tl-logo'); if (!lg) return; const vw = innerWidth - 32, vh = innerHeight - (innerWidth < 560 ? 210 : 150);   // the logo grows in whole screen pixels so it stays crisp
  const r = devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min(vw / TL_W, vh / TL_H) * r)) / r; lg.style.width = TL_W * k + 'px'; lg.style.height = TL_H * k + 'px'; }
function tlOpen() { if (UI !== 'game') return; lvQuit(); pzClose(false); if (GAL.open) galClose(); if (document.body.classList.contains('menu')) { pzBack = false; closeMenu(); }
  const m = $('titlem'), lg = $('tl-logo'); tlFit(); m.hidden = false; document.body.classList.add('title'); lg.classList.remove('in'); void lg.offsetWidth; lg.classList.add('in');
  if (B.mode !== 'build') { S.playing = true; syncPlay(); } $('tl-ride').focus({ preventScroll: true }); }
function tlClose() { if (!tlShown()) return; $('titlem').hidden = true; document.body.classList.remove('title'); }
function tlRide() { tlClose(); sfx('ui_start'); if (B.mode === 'build') setMode('ride'); reset(); S.playing = true; syncPlay(); $('h-pause').focus({ preventScroll: true }); }
$('tl-ride').onclick = e => { e.stopPropagation(); tlRide(); };
$('tl-ward').onclick = e => { e.stopPropagation(); tlClose(); if (B.mode !== 'build') setMode('build'); S.playing = true; syncPlay(); $('h-build').focus({ preventScroll: true }); };
$('tl-gal').onclick = e => { e.stopPropagation(); tlClose(); galOpen(); };
$('tl-set').onclick = e => { e.stopPropagation(); tlClose(); openMenu(); };
$('titlem').addEventListener('click', e => { if (!e.target.closest('button')) tlRide(); });   // a tap anywhere else rides
$('pz-title').onclick = () => { pzClose(false); tlOpen(); };
addEventListener('resize', () => { if (tlShown()) tlFit(); });
addEventListener('keydown', e => { if (!tlShown()) return;   // while the title is up, the game's own keys wait
  const f = [...$('titlem').querySelectorAll('button')], i = f.indexOf(document.activeElement), onBtn = i >= 0;
  if (e.key === 'Tab') { e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); f[(i + 1 + f.length) % f.length].focus(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); f[(Math.max(i, 0) - 1 + f.length) % f.length].focus(); }
  else if ((e.key === 'Enter' || e.key === ' ') && !onBtn) { e.preventDefault(); tlRide(); }
  else if ((e.key === 'Enter' || e.key === ' ') && onBtn) return;
  else if (e.key === 'Escape') e.preventDefault();
  e.stopPropagation(); }, true);
/* ==== v26.10: two modes. Demo mode is the playground (every button, the Wardrobe, the Gallery, every shortcut). Game mode is just playing:
   the HP box, a weapon bar and a pause button; Space jumps, Z J Enter or F fire (tap for one shot, hold to keep firing), arrows or WASD aim, Q and E switch weapons ==== */
const PLAY = { on: false, held: new Set(), mouse: false, touch: false, buf: 0, dirAim: false, hintT: 0, popT: 0 };
const PGAP = { rev: 0.3, shot: 0.6, lever: 0.44, blast: 0.16, tesla: 0.24 };   // seconds of ride time between shots when the trigger is held
const PKEY = { fire: ['z', 'j', 'enter', 'f', 'x'], up: ['arrowup', 'w'], down: ['arrowdown', 's'], fwd: ['arrowright', 'd'] };
const pHeld = k => PKEY[k].some(x => PLAY.held.has(x));
function playFire() { if (B.mode === 'build' || tlShown()) return; const w = RD.wpn;
  if (SWING[w]) { if (!S.fire) fire(); return; }   // the whip, saber and grenades keep their wind-up
  const f = S.fire;
  if (!f || !f.q) { if (f) return; S.fire = { t: 0, n: 0, wpn: w, q: true, shots: [0.03], end: 0.93 }; if (!S.playing) { S.playing = true; syncPlay(); } return; }
  f.wpn = w; const last = f.shots[f.shots.length - 1];
  if (f.n === f.shots.length && f.t >= last + PGAP[w]) { f.shots.push(f.t); f.end = f.t + 0.9; } }
function playAim() { const up = pHeld('up') || PLAY.held.has('x'), dn = pHeld('down'), fw = pHeld('fwd');
  const a = PLAY.held.has('x') ? 45 : up && fw ? 45 : up ? 90 : dn && fw ? -20 : dn ? -40 : null;
  if (a === null) { if (PLAY.dirAim) { AIM.pt = null; PLAY.dirAim = false; } return; }
  const m = S.muzzle || [S.x + 30, GROUND - 64], r = a * Math.PI / 180; AIM.pt = [m[0] - (S.cam || 0) + Math.cos(r) * 64, m[1] - Math.sin(r) * 64]; AIM.idle = 0; AIM.over = true; PLAY.dirAim = true; }
{ const s0 = step; step = function (dt) {
    if (PLAY.on) { playAim(); if (PLAY.held.size && PKEY.fire.some(x => PLAY.held.has(x)) || PLAY.mouse || PLAY.touch) playFire();
      if (PLAY.buf > 0) { PLAY.buf -= dt; if (!S.jump && !S.rear) { jump(); if (S.jump) PLAY.buf = 0; } } }
    s0(dt); }; }
function playWpn(d) { const o = RIDE.wpn.opts.map(x => x[0]), i = o.indexOf(RD.wpn); setRide('wpn', o[(i + d + o.length) % o.length]); }
/* the weapons, drawn big from the same pixel art he carries */
const wpnArtCache = {};
function wpnArt(kind) { if (wpnArtCache[kind]) return wpnArtCache[kind];
  const g = PX(32, 13); g.ox = 9; g.oy = 6; drawGun(g, 0, 0, 1, 0, kind); const o = outline(g);
  let x0 = 99, y0 = 99, x1 = -1, y1 = -1; o.forEach((r, y) => r.forEach((c, x) => { if (c !== '.') { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }));
  const cv = document.createElement('canvas'); cv.width = x1 - x0 + 1; cv.height = y1 - y0 + 1; const c = cv.getContext('2d');
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const ch = o[y][x]; if (ch === '.') continue; c.fillStyle = PAL[ch] || PAL.k; c.fillRect(x - x0, y - y0, 1, 1); }
  return wpnArtCache[kind] = cv; }
function wpnCanvas(kind, k) { const a = wpnArt(kind), cv = document.createElement('canvas'); cv.width = a.width; cv.height = a.height; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(a, 0, 0);
  cv.style.width = a.width * k + 'px'; cv.style.height = a.height * k + 'px'; cv.className = 'wart'; return cv; }
$('hud').insertAdjacentHTML('beforeend', `<div id="wbar" class="px" role="group" aria-label="Weapons"><kbd>Q</kbd><div class="wslots"></div><kbd>E</kbd><b id="wname"></b></div><div id="wpop" class="px" aria-hidden="true"><div class="wp-art"></div><b></b></div>
  <p id="ghint" class="px" role="note"><span><kbd>Space</kbd> Jump</span><span><kbd>Z</kbd> Fire, hold for more</span><span><kbd>↑</kbd> Aim up</span><span><kbd>X</kbd> Diagonal</span><span><kbd>Q</kbd><kbd>E</kbd> Weapon</span><span><kbd>Esc</kbd> Pause</span></p>`);
for (const [w, name] of RIDE.wpn.opts) { const b = document.createElement('button'); b.type = 'button'; b.className = 'wslot'; b.dataset.w = w; b.setAttribute('aria-label', name); b.appendChild(wpnCanvas(w, innerWidth < 760 || matchMedia('(pointer:coarse)').matches ? 2 : 3));
  b.onclick = () => setRide('wpn', w); $('wbar').querySelector('.wslots').appendChild(b); }
let wbarW = null;
function syncWbar() { const w = RD.wpn; for (const b of document.querySelectorAll('#wbar .wslot')) b.setAttribute('aria-pressed', b.dataset.w === w); $('wname').textContent = WEAPONS[w];
  if (wbarW !== null && wbarW !== w && PLAY.on) { const p = $('wpop'), a = p.querySelector('.wp-art'); a.replaceChildren(wpnCanvas(w, innerWidth < 560 ? 4 : 6)); p.querySelector('b').textContent = WEAPONS[w];
    p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); clearTimeout(PLAY.popT); PLAY.popT = setTimeout(() => p.classList.remove('on'), 1100); }
  wbarW = w; }
{ const r0 = setRide; setRide = function (k, v) { r0(k, v); if (k === 'wpn') syncWbar(); }; }
/* switching modes: saved, shown on the title, in the pause menu and as a button in demo mode */
ICON.joy = ['............', '.....##.....', '....####....', '....####....', '.....##.....', '.....##.....', '.....##.....', '.##########.', '#..........#', '#.##....##.#', '#..........#', '.##########.'];
$('hud').querySelector('.hud-tr').insertAdjacentHTML('afterbegin', rb(['h-mode', 'joy', 'Game mode', 'sm']));
$('tl-ride').insertAdjacentHTML('afterend', `<button type="button" id="tl-demo">${icon('grid')}<span>Demo</span></button>`);
$('tl-ride').querySelector('span').textContent = 'Play';
$('pz-keys').insertAdjacentHTML('afterend', `<button type="button" id="pz-mode">${icon('grid')}<span>Demo mode</span></button>`);
function setPlay(on, quiet) { if (!on) lvQuit();   // v26.14: the level is for game mode
  PLAY.on = !!on && UI === 'game'; document.body.classList.toggle('play', PLAY.on); try { localStorage.setItem('saddle-play', PLAY.on ? '1' : '0'); } catch (e) {}
  PLAY.held.clear(); PLAY.mouse = PLAY.touch = false; if (PLAY.dirAim) { AIM.pt = null; PLAY.dirAim = false; }
  $('pz-mode').innerHTML = icon(PLAY.on ? 'grid' : 'joy') + `<span>${PLAY.on ? 'Demo mode' : 'Game mode'}</span>`;
  for (const id of ['pz-ward', 'pz-gal', 'pz-notes']) $(id).hidden = PLAY.on;
  if (PLAY.on) { if (B.mode === 'build') setMode('ride'); if (S.fire && !S.fire.q) S.fire = null; wbarW = RD.wpn; syncWbar(); playHint(); }
  syncHud(); if (!quiet) toast(PLAY.on ? 'Game mode' : 'Demo mode'); }
function playHint() { const h = $('ghint'); h.classList.add('on'); clearTimeout(PLAY.hintT); PLAY.hintT = setTimeout(() => h.classList.remove('on'), 7000); }
$('h-mode').onclick = () => { setPlay(true); if (document.activeElement) document.activeElement.blur(); };
$('pz-mode').onclick = () => { const on = !PLAY.on; pzClose(true); setPlay(on); if (document.activeElement) document.activeElement.blur(); };
$('tl-demo').onclick = e => { e.stopPropagation(); tlClose(); if (B.mode === 'build') setMode('ride'); reset(); setPlay(false); S.playing = true; syncPlay(); $('h-mode').focus({ preventScroll: true }); };
{ const r0 = tlRide; tlRide = function () { r0(); setPlay(true, true); lvStart(); if (document.activeElement) document.activeElement.blur(); PLAY.fresh = true; setTimeout(() => { PLAY.fresh = false; }, 0); }; }   // the Enter that started the ride doesn't also fire
$('tl-ride').onclick = e => { e.stopPropagation(); tlRide(); };
{ const s0 = syncHud; syncHud = function () { s0(); if (UI !== 'game') return; const p = PLAY.on;
    if (p) { $('h-fire').querySelector('span').textContent = 'Fire'; $('h-swap').hidden = false; } } }
{ const z = $('h-fire'), on = v => e => { if (!PLAY.on) return; PLAY.touch = v; if (v) { e.preventDefault(); playFire(); } };
  z.addEventListener('pointerdown', on(true)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) z.addEventListener(ev, on(false));
  const f0 = z.onclick; z.onclick = e => { if (!PLAY.on) f0(e); }; }
addEventListener('pointerup', () => { PLAY.mouse = false; }); addEventListener('blur', () => { PLAY.held.clear(); PLAY.mouse = PLAY.touch = false; });
/* the game mode keys. They wait while the title, pause menu, settings or gallery are up */
addEventListener('keydown', e => { if (!PLAY.on || PLAY.fresh || UI !== 'game' || tlShown() || pzShown() || GAL.open || document.body.classList.contains('menu')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'tab' || k.startsWith('f') && k.length > 1) return;   // Esc pauses as before; Tab and F-keys stay the browser's
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
  PLAY.held.add(k === ' ' ? 'space' : k);
  if (k === ' ') { if (S.jump || S.rear) PLAY.buf = 0.3; else jump(); }
  else if (PKEY.fire.includes(k)) { playAim(); playFire(); }
  else if (k === 'q') playWpn(-1); else if (k === 'e') playWpn(1);
  else if (k === 'r') rearUp(); else if (k === 'v') gunFire(); else if (k === 'p') pzOpen(); else if (k === '?' || k === 'h') playHint(); }, true);
addEventListener('keyup', e => { const k = e.key.toLowerCase(); PLAY.held.delete(k === ' ' ? 'space' : k); if (PLAY.on && !e.metaKey) e.stopImmediatePropagation(); }, true);
/* the keys pane lists the game mode keys first */
$('pane-keys').querySelector('.keyl').insertAdjacentHTML('beforebegin', `<h3 class="px">Game mode keys</h3><dl class="keyl">${[['Space', 'Jump (press just before landing to jump again)'], ['Z J Enter F', 'Fire: tap for one shot, hold to keep firing'], ['↑ or W', 'Aim straight up'], ['↑ → or X', 'Aim diagonally up'], ['↓ or S', 'Aim low'], ['Click', 'Aim and fire there; hold to keep firing'], ['Q E', 'Previous, next weapon'], ['R', 'Rear up'], ['Esc or P', 'Pause']].map(([k, d]) => `<dt><kbd>${k}</kbd></dt><dd>${d}</dd>`).join('')}</dl><h3 class="px">Demo mode keys</h3>`);
setPlay(false, true); wbarW = RD.wpn; syncWbar();
tlOpen();
ldDone();
