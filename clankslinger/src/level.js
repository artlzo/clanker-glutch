/* ---- v26.14: level 1, "Gulch town". Play on the title starts it: three waves of clankers and TNT, then Big Boiler, then the tally. Demo mode and Free ride never run any of this.
   LV is the level (phase: wave, clear, boss, won, lost), BO the boss. Everything the level places moves with the screen or stands on the trail; the trail itself never changes.
   The level borrows the ride: it sets place, light and mount for itself and puts Art's own picks back when it ends (LV.save) ---- */
const LV = { on: false, phase: '', t: 0, wave: 0, left: 0, next: 0, tnt: 0, tnts: [], banner: null, kills: 0, streak: 0, streakT: 0, best: 0, bounty: 0, hits: 0, time: 0, save: null, atBoss: false, pop: null, hats: [] };
const LVSET = { E: { place: 'town', tod: 'sundown', wx: 'clear', drones: 'off', clank: 'few', kyber: 'on' }, RD: { mount: 'horse', rig: 'saddle', gait: 'gallop', cam: 'follow' } };
const LVWAVES = [
  { name: 'STRAYS', n: 10, gap: [210, 300], mix: ['hound', 'hound', 'stalker', 'reaper'], tnt: [700, 900] },
  { name: 'POSSE', n: 18, gap: [130, 210], mix: ['hound', 'stalker', 'reaper', 'brute', 'stalker'], tnt: [420, 620] },
  { name: 'STAMPEDE', n: 30, gap: [62, 120], mix: ['hound', 'stalker', 'hound', 'reaper', 'brute', 'golem'], tnt: [260, 400] }];
const LVPAY = { hound: 50, wraith: 50, stalker: 75, reaper: 100, brute: 200, golem: 250 };
const LVCALL = { 3: 'NICE SHOOTIN', 6: 'STAMPEDE', 10: 'SCRAP STORM', 15: 'YEE-HAW' };
/* settings saved to the browser during a level are Art's own, not the level's */
const lvKeep = (o, k) => LV.save ? { ...o, ...LV.save[k], ...(k === 'RD' ? { wpn: o.wpn } : {}) } : o;
function lvStart(boss) {
  if (!LV.save) { const pick = (o, s) => Object.fromEntries(Object.keys(s).map(k => [k, o[k]])); LV.save = { E: pick(E, LVSET.E), RD: pick(RD, LVSET.RD), close: S.close }; }
  Object.assign(E, LVSET.E); Object.assign(RD, LVSET.RD); S.close = false; S.v = rideV(); reset(); S.hstop = 0; S.shake = 0; if ($('lvend')) $('lvend').hidden = true;
  CK.list.length = 0; CK.next = null; KY.list.length = 0; KY.next = null; for (const k of ['orbs', 'swipes', 'scrap', 'sparks']) FIGHT[k].length = 0; for (const k of ['bits', 'rings', 'scorch']) DIE[k].length = 0;
  if (!boss) Object.assign(LV, { kills: 0, best: 0, bounty: 0, hits: 0, time: 0, atBoss: false });
  Object.assign(LV, { on: true, t: 0, streak: 0, streakT: 0, tnts: [], hats: [], pop: null }); Object.assign(HP, { hp: HP.max, shown: HP.max, lives: 3, inv: 1, hurt: 0 }); BO.on = false; seedWeather();
  if (boss) lvBoss(); else lvWave(0); }
function lvQuit() { if (!LV.on && !LV.save) return; LV.on = false; BO.on = false; LV.tnts.length = 0; if ($('lvend')) $('lvend').hidden = true;
  if (LV.save) { Object.assign(E, LV.save.E); Object.assign(RD, LV.save.RD); S.close = LV.save.close; LV.save = null; S.v = rideV(); reset(); CK.next = null; CK.list.length = 0; } }
const lvSay = (a, b, life) => { LV.banner = { a, b, t: 0, life: life || 2.4 }; };
function lvWave(i) { const w = LVWAVES[i]; Object.assign(LV, { phase: 'wave', wave: i, left: w.n, next: camFor(S.x) + W + (i ? 60 : 220), tnt: camFor(S.x) + W + 300 }); lvSay('WAVE ' + (i + 1), w.name); sfx('lv_wave'); }
function lvBoss() { LV.phase = 'boss'; LV.atBoss = true; lvSay('BIG BOILER', 'CATTLE BARON', 3); boStart(); }
/* kills: a streak grows while they come less than 2.4 s apart, and the bounty with it */
function lvKill(c) { if (!LV.on) return; LV.kills++; LV.streak++; LV.streakT = 2.4; LV.best = Math.max(LV.best, LV.streak); LV.bounty += Math.round((LVPAY[c.k] || 50) * (1 + Math.min(LV.streak - 1, 10) * 0.1)); if (LVCALL[LV.streak]) LV.pop = { s: LVCALL[LV.streak], t: 0 }; }
/* he ran out of lives. True when the level takes it from here */
function lvLost() { if (!LV.on) return false; if (LV.phase === 'won') { HP.hp = 1; HP.lives = 1; return true; } if (LV.phase !== 'lost') { LV.phase = 'lost'; LV.t = 0; HP.hp = 0; HP.lives = 0; HP.inv = 9; FIGHT.orbs.length = 0; lvSay('SCRAPPED', '', 3); } return true; }
/* TNT: a pile of kegs by the trail, as tall as his gun. One shot sets it off, and one pile sets off the next */
function lvTntCv() { if (LV.tcv) return LV.tcv; const cv = document.createElement('canvas'); cv.width = 32; cv.height = 40; const c = cv.getContext('2d');
  const keg = (x, y) => { for (let j = 0; j < 13; j++) for (let i = 0; i < 11; i++) { const ed = i === 0 || i === 10 || j === 0 || j === 12, col = ed ? [40, 14, 14] : j === 2 || j === 10 ? [96, 60, 40] : j >= 5 && j <= 7 && i > 1 && i < 9 ? [252, 233, 184] : i < 3 ? [130, 28, 36] : i > 7 ? [242, 88, 80] : [196, 44, 54]; c.fillStyle = rgb(col); c.fillRect(x + i, y + j, 1, 1); }
    c.fillStyle = 'rgb(64,32,26)'; for (const [a, b] of [[3, 5], [2, 5], [4, 5], [3, 6], [3, 7], [6, 5], [7, 5], [8, 5], [7, 6], [7, 7]]) c.fillRect(x + a, y + b, 1, 1); };
  keg(0, 27); keg(10, 27); keg(20, 27); keg(5, 15); keg(15, 15); keg(10, 3); c.fillStyle = 'rgb(214,196,150)'; for (const [a, b] of [[15, 2], [16, 1], [17, 1], [18, 0]]) c.fillRect(a, b, 1, 1); return (LV.tcv = cv); }
function lvTntGo(q) { if (q.dead) return; q.dead = true; const x = q.x, y = GROUND + 1; S.kit.booms.push({ wx: x, y, p: 1, s: 24, age: 0, seed: Math.random() * 99, boom: true }); S.kit.flash = Math.max(S.kit.flash, 0.3); S.shake = Math.max(S.shake, 0.4); S.hstop = Math.max(S.hstop || 0, 0.05); sfx('boom_nade', { x, vol: 1.3 });
  DIE.rings.push({ x, y: y - 14, age: 0, life: 0.45, r: 62 }); DIE.scorch.push({ x, y, w: 26, age: 0, life: 7 }); spawn(18, x);
  for (let i = 0; i < 46; i++) { const a = rnd(-Math.PI, 0), v = rnd(70, 260); FIGHT.sparks.push({ x, y: y - 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rnd(0.4, 1.3), c: i % 3 ? RGB.y : RGB.r }); }
  for (let i = 0; i < 26; i++) S.smoke.push({ x: x + rnd(-14, 14), y: y - rnd(4, 40), vx: rnd(-14, 14), vy: -rnd(14, 50), age: -rnd(0, 0.4), life: rnd(1.4, 2.8), s: i % 3 ? 2 : 1 });
  for (const o of LV.tnts) if (!o.dead && Math.abs(o.x - x) < 95) o.fuse = 0.14; }

/* ---- Big Boiler. He backs along the trail ahead of the rider, facing him, so he lives at a place on the screen (BO.sx) and the world slides under him.
   Turns: the gatling rakes the ground (jump it), the belly opens and spits fire (shoot the fireballs, and shoot the belly: only then does he take full damage), and he leaps and lands (jump the shock). Under half HP he is faster and calls hounds. Every third of his HP he staggers ---- */
const BO = { on: false, sx: 0, y: 0, hp: 0, max: 150, st: '', t: 0, n: 0, seq: 0, hit: 0, ping: 0, shown: 0, rounds: [], waves: [], fr: 'idle', stag: 2 };
const BOX0 = 300;
const BOF = {};
function boIx(k) { if (BOF[k]) return BOF[k]; const A = BOILART, s = A.px[k], out = new Int16Array(A.w * A.h).fill(-1); let q = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '~') q += CKCH.indexOf(s[++i]); else { if (s[i] !== '.') out[q] = CKCH.indexOf(s[i]); q++; } } return (BOF[k] = out); }
const boCache = new Map();
/* a frame in the light of the hour, facing left unless told otherwise; his glow colours never dim */
function boCv(k, T, right) { const key = [k, T.tint.join(), T.rim ? T.rim.side : '', right ? 1 : 0].join('|'); let cv = boCache.get(key); if (cv) return cv; const A = BOILART, w = A.w, h = A.h, ix = boIx(k); A.rgb = A.rgb || A.pal.map(p => [1, 3, 5].map(i => parseInt(p.slice(i, i + 2), 16)));
  cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), id = c.createImageData(w, h), d = id.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = ix[y * w + (right ? x : w - 1 - x)]; if (n < 0) continue; const fl = A.fl[n]; let col = fl === 'g' || fl === 'o' ? A.rgb[n] : A.rgb[n].map((v, q) => v * T.tint[q]);
    if (T.rim && fl === 'k' && y < h * 0.75) { const xx = x + T.rim.side; if (xx < 0 || xx >= w || ix[y * w + (right ? xx : w - 1 - xx)] < 0) col = T.rim.c; }
    const j = (y * w + x) * 4; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255; }
  c.putImageData(id, 0, 0); boCache.set(key, cv); return cv; }
function boStart() { Object.assign(BO, { on: true, sx: W + 110, y: 0, hp: BO.max, shown: 0, st: 'enter', t: 0, n: 0, seq: 0, hit: 0, rounds: [], waves: [], stag: 2, fr: 'walk0' }); sfx('boss_enter'); }
const boOpen = () => BO.st === 'belly' && BO.t > 0.6 || BO.st === 'hurt';
const boTop = () => GROUND + 6 - BOILART.feet + Math.round(BO.y);
const boLeft = () => Math.round(BO.sx - BOILART.w / 2);
/* his belly, in the picture: the middle of the furnace door */
const boBelly = () => [boLeft() + BOILART.w - 1 - 74, boTop() + 94];
const boFast = () => BO.hp < BO.max / 2;
function boGo(st) { BO.st = st; BO.t = 0; BO.n = 0; }
const BOTURN = ['gun', 'belly', 'leap', 'belly'];
function boHurt(dmg, x, y, weak) { if (!BO.on || BO.st === 'enter' || BO.st === 'die') return; const d = dmg * (weak ? 1.5 : 0.35); BO.hp = Math.max(0, BO.hp - d); BO.hit = weak ? 0.12 : 0;
  for (let i = 0; i < (weak ? 9 : 4); i++) { const a = rnd(0, TAU), v = rnd(30, 110); FIGHT.sparks.push({ x, y, vx: Math.cos(a) * v + runVx(), vy: Math.sin(a) * v - 20, age: 0, life: rnd(0.15, 0.45), c: weak ? (i % 2 ? RGB.o : RGB.y) : [214, 204, 190] }); }
  sfx(weak ? 'boss_hurt' : 'boss_ping', { x });
  if (BO.hp <= 0) { boGo('die'); BO.rounds.length = 0; BO.waves.length = 0; FIGHT.orbs.length = 0; LV.phase = 'won'; LV.t = 0; LV.bounty += 5000; S.hstop = 0.2; S.shake = 0.5; sfx('ck_kill', { x, vol: 1.4 }); return; }
  if (BO.hp < BO.max * BO.stag / 3) { BO.stag--; BO.rounds.length = 0; boGo('hurt'); S.hstop = 0.1; S.shake = 0.4; S.kit.flash = 0.25; KY.list.push({ k: 'purple_hex', x: (S.cam || 0) + W + 40, ph: 0 }); dieBlast((S.cam || 0) + boBelly()[0], boBelly()[1], GROUND + 4, 'golem', 1); } }
const boPix = (wx, y) => { const lx = Math.floor(wx - (S.cam || 0) - boLeft()), ly = Math.floor(y - boTop()), A = BOILART; return lx >= 0 && ly >= 0 && lx < A.w && ly < A.h && boIx(BO.fr)[ly * A.w + A.w - 1 - lx] >= 0; };
const boWeak = (wx, y, r) => { const [bx0, by0] = boBelly(); return boOpen() && Math.hypot((wx - (S.cam || 0) - bx0) / (24 + r), (y - by0) / (20 + r)) <= 1; };
/* one weapon should not be ten times another against him: the fast ones count for less */
const BODMG = b => b.blast ? 0.75 : b.pellet ? 0.32 : b.plasma ? 1.2 : b.tracer ? 0.5 : b.vx * b.vx + b.vy * b.vy > 700 * 700 ? 1.6 : 1.1;
/* a shot against the level's own things; the boss's plates stop it, but an open belly lets it in deep */
function lvBolt(b, ox, oy) { if (!LV.on) return false; const n = Math.max(1, Math.ceil(Math.hypot(b.x - ox, b.y - oy) / 2));
  for (let i = 1; i <= n; i++) { const x = ox + (b.x - ox) * i / n, y = oy + (b.y - oy) * i / n;
    for (const q of LV.tnts) if (!q.dead && Math.abs(q.x - x) < 9 && y > GROUND - 40 && y < GROUND + 2) { b.dead = true; lvTntGo(q); return true; }
    if (!BO.on || BO.st === 'die' || !boPix(x, y)) continue; const deep = x - (S.cam || 0), wk = boWeak(x, y, 0); if (boOpen() && !wk && Math.abs(y - boBelly()[1]) < 18 && deep > boBelly()[0]) continue;
    if (boOpen() && !wk && Math.abs(y - boBelly()[1]) < 18 && b.vx > 0) continue;   // flies on to the furnace
    b.dead = true; b.x = x; b.y = y; boHurt(BODMG(b), x, y, wk); return true; } return false; }
/* swung weapons, lightning and blasts, before the clankers' own check marks them as spent */
function lvKit(K) { if (!LV.on) return; const reach = (x, y, r) => { for (const q of LV.tnts) if (!q.dead && Math.abs(q.x - x) < r + 12 && y > GROUND - 44 - r) lvTntGo(q); if (!BO.on || BO.st === 'die') return 0; const L = boLeft() + 10 + (S.cam || 0); return x + r > L + 6 && x - r < L + BOILART.w && y > boTop() - r ? (boOpen() ? 2 : 1) : 0; };
  const hit = (x, y, r, dmg) => { const h = reach(x, y, r); if (h) boHurt(dmg, Math.max(x, boLeft() + 24 + (S.cam || 0)), y, h === 2); };
  for (const p of K.pops) if (!p.hit) hit(p.x, p.y, 16, 4); for (const s of K.slashes) if (!s.hit) hit(s.x + s.r, s.y, s.r + 26, 5);
  for (const z of K.zaps) if (!z.hit) hit(z.ex, z.ey, 8, 1.3); for (const e of K.booms.slice()) if (!e.hit && e.p === 1 && !e.own) hit(e.wx, e.y - 8, e.s * 1.6, 6); }
function stepBoss(dt) { const cam = S.cam || 0, run = runVx(), fast = boFast(), [rx, ry] = riderAt(), hx = rx - cam, up = jumpLift(); BO.t += dt; BO.hit = Math.max(0, BO.hit - dt); BO.shown += ((BO.st === 'enter' ? BO.max * Math.min(1, BO.t / 2) : BO.hp) - BO.shown) * Math.min(1, dt * 6);
  const idle = Math.floor(S.clock * 7) % 4, home = (RD.wpn === 'whip' || RD.wpn === 'blade' ? 258 : BOX0) + Math.sin(S.clock * 0.9) * 5; let fr = 'walk' + idle; const pf = BO.wf; BO.wf = idle;
  if (pf !== idle && !(idle % 2) && BO.y === 0 && BO.st !== 'die') { spawn(4, cam + BO.sx - 14 + (idle ? 24 : 0)); sfx('boss_step', { px: BO.sx }); }
  if (BO.st !== 'die') BO.sx += (home - BO.sx) * Math.min(1, dt * (BO.st === 'enter' ? 1.8 : 4));
  if (Math.random() < dt * 9) for (const px of [38, 28]) S.smoke.push({ x: cam + boLeft() + BOILART.w - px, y: boTop() + 32, vx: run * 0.6 + rnd(-6, 6), vy: -rnd(16, 34), age: 0, life: rnd(0.8, 1.6), s: 2 });
  if (BO.st === 'enter') { if (BO.t > 2.6) boGo('rest'); }
  else if (BO.st === 'rest') { if (BO.t > (fast ? 0.35 : 0.8)) { boGo(BOTURN[BO.seq++ % BOTURN.length]); sfx('ck_tell', { px: BO.sx }); } }
  else if (BO.st === 'gun') { const vol = fast ? 4 : 3, gap = 1.15, t = BO.t - 0.75, k = Math.floor(t / gap), at = t - k * gap; fr = 'gun' + (t > 0 && at < 0.24 ? Math.floor(BO.t * 24) % 2 : 0); if (t < 0) fr = 'gun' + Math.floor(BO.t * 12) % 2;
    if (t >= 0 && k < vol) while (BO.n < k * 5 + Math.min(5, Math.floor(at / 0.045) + 1)) { BO.n++; const mx = boLeft() + 6, my = boTop() + 100; BO.rounds.push({ x: mx, y: my, vx: -265, vy: (GROUND - 5 - my) / 0.32, age: 0 }); BO.flash = 0.05; sfx('boss_gun', { px: mx }); }
    if (t > vol * gap + 0.1) boGo('rest'); }
  else if (BO.st === 'belly') { const n = fast ? 6 : 4, gap = fast ? 0.48 : 0.62; fr = BO.t < 0.3 ? 'idle' : BO.t < 0.6 ? 'open' : Math.floor(BO.t * 8) % 2 ? 'open1' : 'open';
    if (BO.t > 0.8 + BO.n * gap && BO.n < n) { const [x, y] = boBelly(), tx = hx - x, ty = ry - 14 - y, d = Math.hypot(tx, ty) || 1, v = fast ? 100 : 82, a = (BO.n % 3 - 1) * 0.16; BO.n++; FIGHT.orbs.push({ x: cam + x, y, vx: run + (tx * Math.cos(a) - ty * Math.sin(a)) / d * v, vy: (tx * Math.sin(a) + ty * Math.cos(a)) / d * v, age: 0, life: 3.2, tone: 'o', big: 1, dmg: 14 }); sfx('boss_spit', { px: x }); }
    if (BO.t > 0.8 + n * gap + 0.9) boGo('rest'); }
  else if (BO.st === 'leap') { const u = BO.t - 0.55; fr = u < 0 ? 'idle1' : u < 0.7 ? 'walk1' : 'idle1'; BO.y = u > 0 && u < 0.7 ? -Math.sin(u / 0.7 * Math.PI) * 46 : 0;
    if (u >= 0.7 && !BO.n) { BO.n = 1; S.shake = Math.max(S.shake, 0.4); sfx('boss_slam', { px: BO.sx }); spawn(26, cam + BO.sx - 20); spawn(14, cam + BO.sx + 20); BO.waves.push({ x: BO.sx - 40, age: 0 }); if (fast) { BO.n = 2; spawnClank(cam + W + 30); const c = CK.list[CK.list.length - 1]; c.k = 'hound'; c.hp = CKHP.hound; } }
    if (fast && BO.n === 2 && u > 1.5) { BO.n = 3; BO.waves.push({ x: BO.sx - 40, age: 0 }); sfx('boss_slam', { px: BO.sx }); S.shake = Math.max(S.shake, 0.3); }
    if (u > (fast ? 2.2 : 1.7)) { BO.y = 0; boGo('rest'); } }
  else if (BO.st === 'hurt') { fr = 'hurt'; BO.y = 0; if (BO.t > 1.5) boGo('rest'); }
  else if (BO.st === 'die') { fr = 'hurt'; BO.y = 0; BO.sx += Math.sin(BO.t * 50) * 0.8; if (BO.n < 11 && BO.t > BO.n * 0.21) { BO.n++; const x = cam + BO.sx + rnd(-42, 42), y = boTop() + rnd(42, 132); dieBlast(x, y, GROUND + 4, 'golem', rnd(0.5, 0.9)); for (const e of S.kit.booms) { e.own = 1; e.hit = true; } }
    if (BO.t > 2.5) boBlow(); }
  BO.fr = fr; BO.flash = Math.max(0, (BO.flash || 0) - dt);
  for (const r of BO.rounds) { r.age += dt; r.x += r.vx * dt; r.y = Math.min(GROUND - 5, r.y + r.vy * dt); if (!r.dead && r.y >= GROUND - 6 && Math.random() < 0.3) spawn(1, cam + r.x); if (!r.dead && Math.abs(r.x - hx) < 12 && up < 11 && r.y > GROUND - 34) { r.dead = true; hurtRider(12, rx, ry); } } BO.rounds = BO.rounds.filter(r => !r.dead && r.x > -20);
  for (const q of BO.waves) { q.age += dt; q.x -= 190 * dt; if (Math.random() < dt * 50) spawn(1, cam + q.x); if (!q.hit && Math.abs(q.x - hx) < 9 && up < 13) { q.hit = true; hurtRider(18, rx, ry); } } BO.waves = BO.waves.filter(q => q.x > -30); }
/* he goes up: every 4x4 piece of him flies, three blasts, and the hat comes down last */
function boBlow() { const cam = S.cam || 0, T = TOD[E.tod], cv = boCv('hurt', T), ox = cam + boLeft(), oy = boTop(), ix = boIx('hurt'), A = BOILART, cx = cam + BO.sx, cy = oy + 92; BO.on = false; CK.next = null;
  for (let ty = 0; ty < A.h; ty += 4) for (let tx = 0; tx < A.w; tx += 4) { if (ix[(ty + 2) * A.w + A.w - 1 - tx - 2] < 0 || Math.random() < 0.35) continue; const dx = ox + tx - cx, dy = oy + ty - cy, d = Math.hypot(dx, dy) || 1, v = rnd(70, 260); FIGHT.scrap.push({ cv, sx: tx, sy: ty, x: ox + tx, y: oy + ty, vx: dx / d * v + 90, vy: dy / d * v - rnd(120, 260), age: 0, life: rnd(2.4, 4.4), floor: GROUND + rnd(0, 5), rest: 0 }); }
  dieBlast(cx, cy, GROUND + 4, 'golem', 2.6); dieBlast(cx - 34, cy + 20, GROUND + 4, 'golem', 1.7); dieBlast(cx + 34, cy - 10, GROUND + 4, 'golem', 1.7); DIE.rings.push({ x: cx, y: cy, age: -0.12, life: 0.7, r: 190 }); for (const e of S.kit.booms) e.hit = true;
  S.kit.flash = 0.7; S.shake = 0.9; S.hstop = 0.16; sfx('boss_die'); LV.t = 0; LV.hats.push({ x: BO.sx, y: oy + 36, vy: -190, t: 0 }); lvSay('BOILED OVER', '', 3); }

/* the level's clock: who comes next, when a wave is done, when it ends */
function stepLevel(dt) { if (!LV.on) return; const cam = S.cam || 0; LV.t += dt; if (LV.phase !== 'won' && LV.phase !== 'lost') LV.time += dt;
  if (LV.banner && (LV.banner.t += dt) > LV.banner.life) LV.banner = null; if (LV.pop && (LV.pop.t += dt) > 1.3) LV.pop = null; if (LV.streakT > 0 && (LV.streakT -= dt) <= 0) LV.streak = 0;
  if (LV.phase === 'wave') { const w = LVWAVES[LV.wave];
    while (LV.left > 0 && LV.next < cam + W + 80) { spawnClank(LV.next); const c = CK.list[CK.list.length - 1]; let k = w.mix[Math.floor(Math.random() * w.mix.length)]; c.k = k; c.hp = CKHP[k]; c.cd = rnd(0, 0.9 - LV.wave * 0.3); LV.left--; LV.next += rnd(w.gap[0], w.gap[1]); }
    if (LV.left > 0 && LV.tnt < cam + W + 60) { LV.tnts.push({ x: LV.tnt, fuse: 0 }); LV.tnt += rnd(w.tnt[0], w.tnt[1]); }
    if (!LV.left && !CK.list.some(c => !c.dead && c.x > cam)) { LV.phase = 'clear'; LV.t = 0; lvSay('CLEAR', '', 1.6); HP.hp = Math.min(HP.max, HP.hp + 25); HP.flash = 0.8; } }
  else if (LV.phase === 'clear') { if (LV.t > 2.2) { if (LV.wave + 1 < LVWAVES.length) lvWave(LV.wave + 1); else lvBoss(); } }
  else if (LV.phase === 'won') { HP.inv = 1; if (!BO.on && LV.t > 4.2) lvEnd(true); } else if (LV.phase === 'lost' && LV.t > 1.6) lvEnd(false);
  for (const e of S.kit.booms) if (e.p === 1 && !e.lv) { e.lv = 1; for (const q of LV.tnts) if (!q.dead && !q.fuse && Math.abs(q.x - e.wx) < e.s * 1.9) q.fuse = 0.12; }
  for (const q of LV.tnts) if (q.fuse > 0 && (q.fuse -= dt) <= 0) lvTntGo(q); LV.tnts = LV.tnts.filter(q => !q.dead && q.x > cam - 30);
  for (const h of LV.hats) { h.t += dt; h.vy = Math.min(h.vy + 240 * dt, h.vy < 0 ? 999 : 62); h.y += h.vy * dt; if (h.y >= GROUND - 22) { h.y = GROUND - 22; h.x -= runVx() * dt; } }
  if (BO.on) stepBoss(dt); }
function drawLevel(cam, T) { if (!LV.on) return; const cv = LV.tnts.length ? lvTntCv() : null; for (const q of LV.tnts) { const x = Math.round(q.x - cam); bx.drawImage(cv, x - 16, GROUND - 38); if (Math.floor(S.clock * 12) % 2) { bx.fillStyle = rgb(RGB.y); bx.fillRect(x + 2, GROUND - 40, 2, 2); } }
  if (BO.on) { const x = boLeft(), y = boTop(), f = boCv(BO.fr, T), sw = Math.round(40 * (1 + BO.y / 90)); bx.globalAlpha = 0.35; bx.fillStyle = 'rgb(20,10,10)'; bx.fillRect(Math.round(BO.sx) - sw, GROUND + 6, sw * 2, 2); bx.globalAlpha = 1; bx.drawImage(f, x, y); if (BO.hit > 0) { bx.globalAlpha = 0.28; bx.drawImage(whiteOf(f), x, y); bx.globalAlpha = 1; }
    const op = bx.globalCompositeOperation, glow = (gx, gy, r, a, col) => { bx.globalCompositeOperation = 'lighter'; bx.fillStyle = rgb(col); for (const q of [1, 0.65, 0.35]) { bx.globalAlpha = a; const R0 = Math.round(r * q); for (let dy = -R0; dy <= R0; dy++) { const w = Math.round(Math.sqrt(R0 * R0 - dy * dy)); bx.fillRect(Math.round(gx - w), Math.round(gy + dy), w * 2, 1); } } bx.globalAlpha = 1; bx.globalCompositeOperation = op; };
    if (boOpen()) { const [gx, gy] = boBelly(); glow(gx, gy, 26 + Math.round(Math.sin(S.clock * 18) * 3), 0.13, [255, 130, 40]); } if (BO.flash > 0) glow(x + 6, y + 100, 14, 0.25, [255, 200, 90]); }
  for (const r of BO.rounds) { const x = Math.round(r.x), y = Math.round(r.y); bx.fillStyle = rgb(RGB.o); bx.fillRect(x + 4, y, 9, 2); bx.fillStyle = rgb(RGB.y); bx.fillRect(x, y - 1, 6, 3); bx.fillStyle = rgb(RGB.w); bx.fillRect(x, y, 3, 1); }
  for (const q of BO.waves) { const x = Math.round(q.x), n = Math.floor(q.age * 16); for (let i = -7; i <= 7; i++) { const h = Math.round((14 - Math.abs(i) * 1.6) * (0.7 + 0.3 * Math.sin(n * 2.1 + i * 1.7))); if (h < 1) continue; for (const [f, col] of [[1, R.FIRE[6]], [0.7, R.FIRE[8]], [0.35, R.FIRE[10]]]) { const hh = Math.max(1, Math.round(h * f)); bx.fillStyle = rgb(col); bx.fillRect(x + i, GROUND + 3 - hh, 1, hh); } } }
  for (const h of LV.hats) { const f = boCv('hat', T), x = Math.round(h.x + Math.sin(h.t * 2.6) * (h.y < GROUND - 22 ? 14 : 0)); bx.drawImage(f, 32, 12, 76, 34, x - 38, Math.round(h.y) - 12, 76, 34); } }
/* wave and bounty at the top, the boss's bar, banners and streaks, in the game's own pixel letters */
function drawLevelHud(c) { if (!LV.on || B.mode === 'build' || tlShown() || E.hud === 'off') return; const k = meterK, mid = (s, y, col, q) => pxText(c, s, Math.round(W / 2 - pxw(s) * q / 2), y, col, q), Y = k > 1 ? 66 : 6;
  if (BO.on || LV.phase === 'boss') { const w = 150, x = Math.round(W / 2 - w / 2) + 18, y = Y + 9, f = Math.max(0, BO.shown / BO.max); pxText(c, 'BIG BOILER', x, Y, [252, 233, 184], 1); c.fillStyle = 'rgb(13,7,9)'; c.fillRect(x - 2, y - 1, w + 4, 8); c.fillStyle = 'rgb(106,48,24)'; c.fillRect(x - 1, y, w + 2, 6); c.fillStyle = 'rgb(40,24,26)'; c.fillRect(x, y + 1, w, 4);
    c.fillStyle = BO.hit > 0 ? 'rgb(255,250,236)' : boOpen() ? 'rgb(255,150,40)' : 'rgb(242,72,86)'; c.fillRect(x, y + 1, Math.round(w * f), 4); c.fillStyle = 'rgb(13,7,9)'; for (const q of [1, 2]) c.fillRect(x + Math.round(w * q / 3), y + 1, 1, 4); if (boOpen()) pxText(c, 'SHOOT THE BELLY', x + w - pxw('SHOOT THE BELLY'), Y, Math.floor(S.clock * 6) % 2 ? [255, 196, 90] : [255, 150, 40], 1); }
  else if (LV.phase === 'wave' || LV.phase === 'clear') { mid('WAVE ' + (LV.wave + 1) + '/' + LVWAVES.length, Y, [252, 233, 184], 1); }
  const bs = 'BOUNTY ' + LV.bounty; if (k === 1) pxText(c, bs, W - pxw(bs) - (screen.clientWidth && screen.clientWidth < 900 ? 66 : 46), 6, [251, 202, 84], 1);
  if (LV.streak > 1) { const s = 'x' + LV.streak, q = LV.streak > 9 ? 3 : 2; pxText(c, s, W - pxw(s) * q - 10, 26, LV.streakT < 0.6 && Math.floor(LV.streakT * 14) % 2 ? [150, 90, 60] : [255, 150, 40], q); }
  if (LV.pop) mid(LV.pop.s, 84 - Math.round(LV.pop.t * 8), Math.floor(LV.pop.t * 12) % 2 ? [255, 250, 230] : [251, 202, 84], 2);
  if (LV.banner) { const b = LV.banner, out = Math.min(1, (b.life - b.t) / 0.2), u = Math.min(1, b.t / 0.14), q = 4, y = Math.round(44 - (1 - u) * 30); if (out < 1 && Math.floor(b.t * 30) % 2) return; mid(b.a, y, [252, 233, 184], q); if (b.b) mid(b.b, y + 28, [242, 88, 80], 2); } }

/* the end screen: the tally, and where to go next */
const lvShown = () => { const m = document.getElementById('lvend'); return !!m && !m.hidden; };
function lvEnd(won) { let m = $('lvend'); if (!m) { document.body.insertAdjacentHTML('beforeend', `<div id="lvend" role="dialog" aria-modal="true" aria-labelledby="le-h" hidden><div class="pz-card"><h2 id="le-h" class="px"></h2><p id="le-sub"></p><dl id="le-tally"></dl><div class="pz-list"><button type="button" id="le-again" class="pz-main"></button><button type="button" id="le-free"></button><button type="button" id="le-title"></button></div></div></div>`); m = $('lvend');
    const go = fn => () => { m.hidden = true; document.body.classList.remove('paused'); if (document.activeElement) document.activeElement.blur(); PLAY.held.clear(); PLAY.mouse = PLAY.touch = false; fn(); };
    const ride = () => { S.playing = true; syncPlay(); };
    $('le-again').onclick = go(() => { lvStart(m.dataset.won !== '1' && LV.atBoss); ride(); }); $('le-free').onclick = go(() => { lvQuit(); Object.assign(HP, { hp: HP.max, lives: 3 }); ride(); }); $('le-title').onclick = go(() => { lvQuit(); Object.assign(HP, { hp: HP.max, lives: 3 }); tlOpen(); });
    $('le-free').innerHTML = icon('play') + '<span>Free ride</span>'; $('le-title').innerHTML = icon('star') + '<span>Title screen</span>'; }
  const mm = Math.floor(LV.time / 60), ss = String(Math.floor(LV.time % 60)).padStart(2, '0');
  m.dataset.won = won ? '1' : '0'; $('le-h').textContent = won ? 'Gulch town is saved' : 'Scrapped'; $('le-sub').textContent = won ? 'Big Boiler boiled over.' : LV.atBoss ? 'Big Boiler is still puffing.' : 'You reached wave ' + (LV.wave + 1) + ' of ' + LVWAVES.length + '.';
  $('le-tally').innerHTML = [['Bounty', '$' + LV.bounty.toLocaleString('en-US')], ['Clankers busted', LV.kills], ['Best streak', '×' + LV.best], ['Hits taken', LV.hits], ['Time', mm + ':' + ss]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('le-again').innerHTML = icon('restart') + `<span>${won ? 'Play again' : LV.atBoss ? 'Fight him again' : 'Try again'}</span>`;
  LV.phase = 'over'; S.playing = false; syncPlay(); document.body.classList.add('paused'); m.hidden = false; $('le-again').focus({ preventScroll: true }); sfx(won ? 'lv_win' : 'lv_lose'); }
/* while the end screen is up it has the keys: Tab and arrows move, Enter picks */
addEventListener('keydown', e => { if (!lvShown()) return; const f = [...$('lvend').querySelectorAll('button')], i = f.indexOf(document.activeElement), d = e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
  if (d) { e.preventDefault(); f[(i + d + f.length) % f.length].focus(); } else if (e.key === 'Enter' || e.key === ' ') { if (i < 0 || e.repeat) e.preventDefault(); } e.stopImmediatePropagation(); }, true);
