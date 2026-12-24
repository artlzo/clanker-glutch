/* ==== v26.11: sound. Kenney's three CC0 packs (impacts, RPG foley, sci-fi) sit in sounds/ next to the page; the rest is made here in code
   (gunshots, booms, the whip's crack, a ricochet, wind, fire). Every game event plays a recipe: a few layers, each one sound with its own
   volume, pitch, wobble, delay, tone and crunch. The Sound board (U in demo mode, the Gallery's Sounds button, or #sounds) auditions every
   sound and edits the recipes; edits save in this browser. ==== */
const SNDLIB = /*@@SOUNDS@@*/{};
const SND = { ctx: null, on: true, mix: { m: 0.7, fx: 1, amb: 0.6 }, bus: null, buf: new Map(), wait: new Map(), last: {}, voices: {}, amb: null, ambK: '', rec: {}, curves: {} };
try { const o = JSON.parse(localStorage.getItem('clank-snd') || '{}'); if (o && typeof o === 'object') SND.rec = o; } catch (e) {}
try { const o = JSON.parse(localStorage.getItem('clank-snd-mix') || 'null'); if (o) { Object.assign(SND.mix, o.mix || {}); SND.on = o.on !== false; } } catch (e) {}
const sndSaveMix = () => { try { localStorage.setItem('clank-snd-mix', JSON.stringify({ mix: SND.mix, on: SND.on })); } catch (e) {} };
const sndSaveRec = () => { try { localStorage.setItem('clank-snd', JSON.stringify(SND.rec)); } catch (e) {} };
const SPACK = { made: 'Made here', impact: 'Impacts', rpg: 'Foley', scifi: 'Sci-fi' };

/* ---- the sounds made in code. Each renders a mono buffer from a seed; 4 takes each, so repeats differ ---- */
const S2PI = Math.PI * 2, sE = Math.exp, sLp = (fc, sr) => 1 - Math.exp(-S2PI * fc / sr);
function sSvf() { const s = { lo: 0, bd: 0, hi: 0 }; s.run = (x, fc, q, sr) => { const f = 2 * Math.sin(Math.PI * Math.min(0.22, fc / sr)); s.lo += f * s.bd; s.hi = x - s.lo - q * s.bd; s.bd += f * s.hi; return s; }; return s; }
const SYN = {
  gun: { n: 'Gunshot', d: 'A pistol shot: sharp crack, thump, short tail', len: 0.8, r(o, sr, R) { const a1 = sLp(1800, sr), a2 = sLp(450, sr); let l1 = 0, l2 = 0, ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, n = R() * 2 - 1; l1 += a1 * (n - l1); l2 += a2 * (n - l2); ph += (50 + 120 * sE(-t / 0.03)) / sr;
      o[i] = n * sE(-t / 0.010) * 0.8 + l1 * sE(-t / 0.06) * 2.2 + l2 * sE(-t / 0.28) * 2.4 * Math.min(1, t / 0.01) + Math.sin(S2PI * ph) * sE(-t / 0.08) * 0.9; } } },
  shotgun: { n: 'Shotgun blast', d: 'Wide, heavy boom with a long tail', len: 1.3, r(o, sr, R) { const a1 = sLp(1200, sr), a2 = sLp(300, sr); let l1 = 0, l2 = 0, ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, n = R() * 2 - 1; l1 += a1 * (n - l1); l2 += a2 * (n - l2); ph += (40 + 90 * sE(-t / 0.05)) / sr;
      o[i] = n * sE(-t / 0.02) + l1 * sE(-t / 0.12) * 2.5 + l2 * sE(-t / 0.5) * 3 * Math.min(1, t / 0.01) + Math.sin(S2PI * ph) * sE(-t / 0.15) * 1.1; } } },
  rifle: { n: 'Rifle crack', d: 'Very sharp crack that echoes off the canyon', len: 1.1, r(o, sr, R) { const a1 = sLp(2500, sr), a2 = sLp(600, sr), d = new Float32Array(o.length); let l1 = 0, l2 = 0, ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, n = R() * 2 - 1; l1 += a1 * (n - l1); l2 += a2 * (n - l2); ph += (60 + 140 * sE(-t / 0.02)) / sr;
      d[i] = n * sE(-t / 0.006) + l1 * sE(-t / 0.04) * 2 + l2 * sE(-t / 0.18) * 2 + Math.sin(S2PI * ph) * sE(-t / 0.06) * 0.8; }
    const a3 = sLp(1200, sr); for (const [dl, g] of [[0.12, 0.4], [0.26, 0.22], [0.41, 0.12]]) { const k = Math.round(dl * sr); let l = 0; for (let i = k; i < o.length; i++) { l += a3 * (d[i - k] - l); o[i] += l * g; } }
    for (let i = 0; i < o.length; i++) o[i] += d[i]; } },
  cannon: { n: 'Cannon', d: 'Deep boom that rolls on', len: 2, r(o, sr, R) { const a2 = sLp(250, sr); let l2 = 0, ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, n = R() * 2 - 1; l2 += a2 * (n - l2); ph += (28 + 80 * sE(-t / 0.09)) / sr;
      o[i] = n * sE(-t / 0.02) * 0.6 + l2 * sE(-t / 0.7) * 4 + Math.sin(S2PI * ph) * sE(-t / 0.4) * 1.3; } } },
  boom: { n: 'Explosion', d: 'Big rumbling blast with crackles', len: 2.4, r(o, sr, R) { let b = 0, ph = 0, c = 0; const k = Math.pow(0.993, 44100 / sr);
    for (let i = 0; i < o.length; i++) { const t = i / sr, n = R() * 2 - 1; b = (b + n * 0.04) * 0.995; ph += (35 + 70 * sE(-t / 0.12)) / sr; if (R() < 0.004 * sE(-t / 0.6) * 44100 / sr) c = R(); c *= k;
      o[i] = b * 6 * sE(-t / 0.8) * Math.min(1, t / 0.005) + Math.sin(S2PI * ph) * sE(-t / 0.6) + n * c * 0.8 + n * sE(-t / 0.015) * 0.9; } } },
  thud: { n: 'Thud', d: 'A low body hit', len: 0.35, r(o, sr, R) { const a = sLp(900, sr); let l = 0, ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; l += a * (R() * 2 - 1 - l); ph += (38 + 90 * sE(-t / 0.035)) / sr; o[i] = Math.sin(S2PI * ph) * sE(-t / 0.1) + l * sE(-t / 0.025) * 0.8; } } },
  whip: { n: 'Whip crack', d: 'A swish, then a sharp snap', len: 0.5, r(o, sr, R) { const T0 = 0.14, f = sSvf(), a = sLp(2500, sr); let l = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, n = R() * 2 - 1;
      if (t < T0) { const u = t / T0; o[i] = f.run(n, 600 + 3000 * u * u, 0.5, sr).bd * 0.6 * u * u; continue; }
      const u = t - T0; l += a * (n - l); o[i] = n * sE(-u / 0.004) * 1.2 + (u < 0.0006 ? 1.5 : 0) + Math.sin(S2PI * 3100 * u) * sE(-u / 0.02) * 0.3 + l * sE(-u / 0.05) * 0.4; } } },
  ricochet: { n: 'Ricochet', d: 'The western "pyeeww" of a bullet off a rock', len: 1, r(o, sr, R) { let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; ph += (600 + 2600 * sE(-t * 1.6)) * (1 + 0.03 * Math.sin(S2PI * 30 * t)) / sr;
      o[i] = Math.sin(S2PI * ph) * sE(-t / 0.4) * Math.min(1, t / 0.02) * 0.6 + (R() * 2 - 1) * sE(-t / 0.008) * 0.7; } } },
  zap: { n: 'Electric zap', d: 'Buzzing, jumping electricity', len: 0.5, r(o, sr, R) { let ph = 0, f = 300, nx = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; if (t >= nx) { f = 80 + R() * 700; nx = t + 0.012; } ph += f / sr; const w = (ph % 1) * 2 - 1;
      o[i] = (w * 0.5 + Math.sign(Math.sin(S2PI * ph)) * 0.25 + (R() * 2 - 1) * 0.3) * Math.pow(1 - t / 0.5, 1.5) * (0.6 + 0.4 * Math.sin(S2PI * 35 * t)); } } },
  pew: { n: 'Laser pew', d: 'An 8-bit laser', len: 0.25, r(o, sr) { let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; ph += (1500 * sE(-t * 12) + 150) / sr; o[i] = Math.sign(Math.sin(S2PI * ph)) * sE(-t / 0.09) * 0.5; } } },
  chime: { n: 'Pickup chime', d: 'Four rising notes, bright', len: 0.55, r(o, sr) { const F = [1047, 1319, 1568, 2093]; let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, k = Math.min(3, Math.floor(t / 0.055)); ph += F[k] / sr; o[i] = (Math.sign(Math.sin(S2PI * ph)) * 0.25 + Math.sin(S2PI * ph) * 0.25) * sE(-(t - k * 0.055) / (k === 3 ? 0.25 : 0.05)); } } },
  powerup: { n: 'Power-up', d: 'A climbing arpeggio', len: 0.7, r(o, sr) { let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, s = Math.floor(48 * t), f = 200 * Math.pow(2, s / 12) * [1, 1.25, 1.5][Math.floor(t / 0.03) % 3]; ph += f / sr; o[i] = Math.sign(Math.sin(S2PI * ph)) * 0.4 * (1 - t / 0.7); } } },
  grunt: { n: 'Grunt', d: 'A short "oof"', len: 0.3, r(o, sr, R) { const f = sSvf(); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; ph += (150 - 200 * t) / sr; o[i] = f.run((ph % 1) * 2 - 1 + (R() - 0.5) * 0.1, 800, 0.7, sr).lo * Math.sqrt(Math.sin(Math.PI * t / 0.3)) * sE(-t / 0.2) * 1.6; } } },
  neigh: { n: 'Whinny', d: 'A silly kazoo horse', len: 1.2, r(o, sr) { const f = sSvf(); let ph = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, u = t / 1.2; ph += (950 - 550 * u) * (1 + 0.1 * Math.sin(S2PI * 10 * t) * (0.3 + u)) / sr; const s = f.run((ph % 1) * 2 - 1, 1300, 0.3, sr);
      o[i] = (s.lo + s.bd) * Math.min(1, t / 0.04) * Math.pow(1 - u, 0.7) * (0.75 + 0.25 * Math.sin(S2PI * 13 * t)); } } },
  whoosh: { n: 'Whoosh', d: 'Air moving fast', len: 0.5, r(o, sr, R) { const f = sSvf();
    for (let i = 0; i < o.length; i++) { const t = i / sr, s = Math.sin(Math.PI * t / 0.5); o[i] = f.run(R() * 2 - 1, 300 + 2500 * s, 0.6, sr).bd * s * s; } } },
  click: { n: 'Click', d: 'A tiny UI tick', len: 0.04, r(o, sr, R) { const a = sLp(4000, sr); let l = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; l += a * (R() * 2 - 1 - l); o[i] = l * sE(-t / 0.004) + Math.sin(S2PI * 2000 * t) * sE(-t / 0.006) * 0.5; } } },
  wind: { n: 'Wind (loop)', d: 'Desert wind that rises and falls', len: 4, loop: true, r(o, sr, R) { const f = sSvf(); let b = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr, p = S2PI * t / 4; b = (b + (R() * 2 - 1) * 0.04) * 0.996; o[i] = f.run(b * 8, 350 + 300 * Math.sin(p * 2) + 150 * Math.sin(p * 3), 0.3, sr).lo * (0.6 + 0.4 * Math.sin(p)); } } },
  fire: { n: 'Fire (loop)', d: 'Crackling flames', len: 3, loop: true, r(o, sr, R) { const a = sLp(400, sr), k = Math.pow(0.996, 44100 / sr); let l = 0, p = 0;
    for (let i = 0; i < o.length; i++) { const n = R() * 2 - 1; l += a * (n - l); if (R() < 0.0009 * 44100 / sr) p = 0.5 + R() * 0.5; p *= k; o[i] = l * 0.8 + n * p + n * 0.03; } } },
  rumble: { n: 'Rumble (loop)', d: 'Far-off battle, low and steady', len: 4, loop: true, r(o, sr, R) { const f = sSvf(); let b = 0;
    for (let i = 0; i < o.length; i++) { const t = i / sr; b = (b + (R() * 2 - 1) * 0.04) * 0.997; o[i] = f.run(b * 8, 140, 0.5, sr).lo * (0.8 + 0.2 * Math.sin(S2PI * t / 2)); } } },
  hum: { n: 'Hum (loop)', d: 'Low electric drone', len: 2, loop: true, r(o, sr) {
    for (let i = 0; i < o.length; i++) { const t = i / sr; o[i] = Math.sin(S2PI * 55 * t) + 0.5 * Math.sin(S2PI * 110 * t) + 0.25 * Math.sin(S2PI * 165 * t); } } },
};
function synthRender(kind, seed, sr) { const Y = SYN[kind], F = Y.loop ? Math.round(0.4 * sr) : 0, N = Math.round(Y.len * sr), o = new Float32Array(N + F); let s = seed * 7919 + 13;
  Y.r(o, sr, () => (s = (s * 16807) % 2147483647) / 2147483647);
  let out = o; if (F) { out = o.slice(0, N); for (let i = 0; i < F; i++) { const u = i / F; out[i] = o[i] * u + o[N + i] * (1 - u); } }   // the loop's seam is cross-faded
  let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v)); const g = (Y.loop ? 0.7 : 0.95) / (pk || 1); for (let i = 0; i < out.length; i++) out[i] *= g; return out; }

/* ---- the catalog: one entry per family ('rpg/metalLatch'), its takes, and a line on what it sounds like ---- */
const SDESC = { footstep_carpet: 'Soft step on carpet', footstep_concrete: 'Hard step on stone', footstep_grass: 'Step in grass, a rustle', footstep_snow: 'Crunchy step in snow', footstep_wood: 'Step on wooden boards',
  impactBell_heavy: 'Big bell clang that rings out', impactGeneric_light: 'Small dull tap', impactGlass_heavy: 'Glass smashing', impactGlass_medium: 'Glass breaking', impactGlass_light: 'Glass clink',
  impactMetal_heavy: 'Heavy metal clank', impactMetal_medium: 'Metal hit', impactMetal_light: 'Light metal ping', impactMining: 'Pickaxe on rock', impactPlank_medium: 'Wooden plank knock',
  impactPlate_heavy: 'Metal plate bang, heavy', impactPlate_medium: 'Metal plate bang', impactPlate_light: 'Metal plate tap', impactPunch_heavy: 'Heavy punch, meaty', impactPunch_medium: 'Punch',
  impactSoft_heavy: 'Heavy soft thump, a body falling', impactSoft_medium: 'Soft thump', impactTin_medium: 'Tin can clink', impactWood_heavy: 'Heavy wood knock', impactWood_medium: 'Wood knock', impactWood_light: 'Light wood knock, clip-clop',
  beltHandle: 'Belt buckle jingle', bookClose: 'Book slapped shut', bookFlip: 'Pages flipping', bookOpen: 'Book opening', bookPlace: 'Book set down', chop: 'Axe chop', cloth: 'Cloth rustle, a quick move',
  clothBelt: 'Cloth and belt rustle', creak: 'Wooden creak', doorClose: 'Door shutting', doorOpen: 'Door opening', drawKnife: 'Blade drawn from a sheath', dropLeather: 'Leather bag dropped', footstep: 'Boot step',
  handleCoins: 'Coins jingling', handleSmallLeather: 'Leather creak', knifeSlice: 'Knife slice, a swish', metalClick: 'Metal click, like a gun hammer', metalLatch: 'Metal latch, like a lever action', metalPot: 'Metal pot clatter',
  computerNoise: 'Computer bleeps (long)', engineCircular: 'Whirring engine (long)', explosionCrunch: 'Crunchy explosion', forceField: 'Force field hum, a charge-up', impactMetal: 'Sci-fi metal hit',
  laserLarge: 'Big laser blast', laserRetro: 'Retro laser pew', laserSmall: 'Small laser zap', lowFrequency_explosion: 'Deep, low explosion', slime: 'Slime squelching (long)', spaceEngine: 'Engine drone (long)',
  spaceEngineLarge: 'Big engine roar (long)', spaceEngineLow: 'Low engine rumble (long)', spaceEngineSmall: 'Small engine buzz (long)', thrusterFire: 'Thruster burning (long)' };
const SCAT = (() => { const L = [];
  for (const k in SYN) L.push({ id: 'made/' + k, pack: 'made', name: SYN[k].n, d: SYN[k].d, n: 4 });
  for (const p in SNDLIB) for (const f in SNDLIB[p]) L.push({ id: p + '/' + f, pack: p, name: f.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase()), d: SDESC[f] || '', n: SNDLIB[p][f].length, files: SNDLIB[p][f] });
  return L; })();
const SCATI = Object.fromEntries(SCAT.map(c => [c.id, c]));
const sndN = id => (SCATI[id] || { n: 0 }).n;

/* ---- the engine: master -> a compressor that glues the loud stuff, with buses for effects and ambience ---- */
function sndCtx() { if (SND.ctx) return SND.ctx; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { const c = new AC(), m = c.createGain(), cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; cp.attack.value = 0.003; cp.release.value = 0.15;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;   // a limiter last, so stacked booms never clip
    m.connect(cp); cp.connect(lim); lim.connect(c.destination); const fx = c.createGain(), amb = c.createGain(); fx.connect(m); amb.connect(m);
    SND.ctx = c; SND.bus = { m, fx, amb, out: lim }; sndMixApply(); sndPreload(); return c; } catch (e) { return null; } }
function sndMixApply() { const B = SND.bus; if (!B) return; B.m.gain.value = SND.on ? SND.mix.m : 0; B.fx.gain.value = SND.mix.fx; B.amb.gain.value = SND.mix.amb; }
function sndUnlock() { const c = sndCtx(); if (c && c.state === 'suspended') c.resume(); }
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, sndUnlock, true);
function sndLoad(id, i) { const k = id + '#' + i; if (SND.buf.has(k)) return Promise.resolve(SND.buf.get(k)); if (SND.wait.has(k)) return SND.wait.get(k);
  const c = SND.ctx, C = SCATI[id]; if (!c || !C) return Promise.resolve(null);
  if (C.pack === 'made') { const d = synthRender(id.slice(5), i + 1, c.sampleRate), b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); SND.buf.set(k, b); return Promise.resolve(b); }
  const p = fetch('sounds/' + C.pack + '/' + C.files[i]).then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => c.decodeAudioData(a, ok, no))).then(b => { SND.buf.set(k, b); SND.wait.delete(k); return b; }).catch(() => { SND.wait.delete(k); return null; });
  SND.wait.set(k, p); return p; }
const sndLoadAll = id => Promise.all(Array.from({ length: sndN(id) }, (_, i) => sndLoad(id, i)));
function sndPreload() { for (const e of SEVS) for (const L of sndRec(e.id).L) sndLoadAll(L.s); }
function sndCurve(c) { if (SND.curves[c]) return SND.curves[c]; const k = 1 + c / 100 * 24, a = new Float32Array(1024), d = Math.tanh(k); for (let i = 0; i < 1024; i++) a[i] = Math.tanh(k * (i / 511.5 - 1)) / d; return SND.curves[c] = a; }
/* one layer: pick a take, set its pitch, crunch it, muffle it, set its volume, start it after its delay */
function sndLayer(L, out, t0, loop) { const c = SND.ctx, n = sndN(L.s); if (!n) return null; const i = L.n >= 0 && L.n < n ? L.n : Math.floor(Math.random() * n), b = SND.buf.get(L.s + '#' + i);
  if (!b) { sndLoadAll(L.s); return null; }
  const src = c.createBufferSource(); src.buffer = b; src.loop = !!loop; src.playbackRate.value = Math.pow(2, ((L.p || 0) + (Math.random() * 2 - 1) * (L.w || 0)) / 12);
  let node = src; if (L.c > 0) { const ws = c.createWaveShaper(); ws.curve = sndCurve(Math.round(L.c)); node.connect(ws); node = ws; }
  if (L.t < 100) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 120 * Math.pow(2, L.t / 100 * 7.4); node.connect(f); node = f; }
  const g = c.createGain(); g.gain.value = L.v; node.connect(g); g.connect(out); const at = t0 + (L.d || 0) / 1000; src.start(at);
  return { src, end: loop ? Infinity : at + b.duration / src.playbackRate.value }; }
/* play a game event: sfx('shot_rev'), sfx('ck_hit', { x: worldX }), sfx('doom_boom', { px: screenX, vol: 0.5 }) */
function sfx(id, o) { const c = SND.ctx; if (!c || c.state !== 'running' || !SND.on) return; const R = sndRec(id); if (!R || R.loop) return; o = o || {};
  const now = c.currentTime; if (!o.force && R.g && now - (SND.last[id] || -9) < R.g / 1000) return; SND.last[id] = now;
  const V = (SND.voices[id] || []).filter(v => v.end > now); while (V.length >= 6) { const v = V.shift(); try { v.src.stop(); } catch (e) {} }
  const g = c.createGain(); g.gain.value = (R.v == null ? 1 : R.v) * (o.vol == null ? 1 : Math.max(0, Math.min(2, o.vol))); let out = g;
  const sx = o.px != null ? o.px : o.x != null ? o.x - ((typeof S !== 'undefined' && S.cam) || 0) : null;
  if (sx != null && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, (sx / W) * 2 - 1)) * 0.6; g.connect(p); out = p; }
  out.connect(SND.bus.fx); for (const L of R.L) { const v = sndLayer(L, g, now + 0.005, false); if (v) V.push(v); } SND.voices[id] = V; }
/* ambience: the place's loop fades in while riding, out when paused or in a menu */
function sndAmbSet(k) { const c = SND.ctx, old = SND.amb; if (!c) return; if (old) { old.g.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(() => old.srcs.forEach(s => { try { s.stop(); } catch (e) {} }), 1500); }
  SND.amb = null; SND.ambK = k; if (!k) return; const R = sndRec(k); if (!R) return; const g = c.createGain(); g.gain.value = 0; g.connect(SND.bus.amb); const srcs = []; let miss = false;
  for (const L of R.L) { const v = sndLayer(L, g, c.currentTime + 0.02, true); if (v) srcs.push(v.src); else miss = true; }
  g.gain.setTargetAtTime(R.v == null ? 1 : R.v, c.currentTime, 0.4); SND.amb = { g, srcs }; if (miss) SND.ambK = '';   // a take still loading: try again on the next tick
}
function sndAmbTick() { if (!SND.ctx || SND.ctx.state !== 'running') return; let want = '';
  try { if (SB.open) want = SB.amb; else if (SND.on && S.playing && UI === 'game' && !pzShown() && !tlShown() && !GAL.open && B.mode !== 'build' && !document.body.classList.contains('menu')) want = 'amb_' + E.place;
    else if (SND.on && S.playing && UI !== 'game' && B.mode !== 'build') want = 'amb_' + E.place; } catch (e) { return; }
  if (want !== SND.ambK) sndAmbSet(want); }
setInterval(sndAmbTick, 300);

/* ---- the game's events and their first recipes (Claude's picks; Art changes them on the board) ---- */
const sL = (s, v, o) => ({ s, n: -1, v, p: 0, w: 0, d: 0, t: 100, c: 0, ...o });
const SEVS = [
  ['shot_rev', 'Shots', 'Revolver', 'Each revolver shot', [sL('made/gun', 1, { c: 15, w: 1 }), sL('rpg/metalClick', 0.3, { p: 5 })]],
  ['shot_shot', 'Shots', '12-gauge', 'Each shotgun blast, then the pump', [sL('made/shotgun', 1, { c: 30, w: 1 }), sL('impact/impactPunch_heavy', 0.7, { p: -6 }), sL('rpg/metalLatch', 0.45, { d: 380, p: -3 })]],
  ['shot_lever', 'Shots', 'Lever rifle', 'Each rifle shot, then the lever', [sL('made/rifle', 1, { w: 1 }), sL('rpg/metalLatch', 0.4, { d: 300, p: 2 })]],
  ['shot_blast', 'Shots', 'Alien blaster', 'Each blaster bolt', [sL('scifi/laserLarge', 0.9, { w: 1 }), sL('made/pew', 0.35, { p: -5 })]],
  ['shot_tesla', 'Shots', 'Lightning rod', 'Each lightning arc', [sL('made/zap', 0.9, { w: 2 }), sL('scifi/forceField', 0.35, { p: 7, t: 70 })]],
  ['saber', 'Shots', 'Arc saber', 'Each saber slash', [sL('rpg/knifeSlice', 0.8, { p: -2, w: 1 }), sL('scifi/forceField', 0.5, { p: 5 }), sL('made/whoosh', 0.4, { p: 3 })]],
  ['whip_swing', 'Shots', 'Whip swing', 'The arm swings the bullwhip', [sL('made/whoosh', 0.5, { p: -3, w: 1 })]],
  ['whip_crack', 'Shots', 'Whip crack', 'The tip breaks the air', [sL('made/whip', 1, { c: 20, w: 1 })]],
  ['nade_throw', 'Shots', 'Grenade throw', 'A grenade leaves the hand', [sL('rpg/cloth', 0.6), sL('made/whoosh', 0.4)]],
  ['boom_nade', 'Shots', 'Grenade blows up', 'A grenade goes off', [sL('made/boom', 1, { c: 35, w: 1 }), sL('scifi/explosionCrunch', 0.8, { w: 1 }), sL('impact/impactPlate_heavy', 0.45, { p: -8, d: 40 })]],
  ['rig_buck', 'Rigs', 'Gatling', 'Each gatling round (buckboard)', [sL('made/gun', 0.55, { p: 4, w: 2, c: 10 }), sL('impact/impactTin_medium', 0.15, { p: 5, w: 3, d: 60 })], { g: 30 }],
  ['rig_iron', 'Rigs', 'Cannon', 'Each cannon shot (ironclad)', [sL('made/cannon', 1, { c: 25 }), sL('scifi/lowFrequency_explosion', 0.6)]],
  ['boom_shell', 'Rigs', 'Cannon shell lands', 'The shell bursts on the trail', [sL('made/cannon', 0.8, { p: 2 }), sL('scifi/explosionCrunch', 0.7, { p: -3, w: 1 })]],
  ['rig_rocket', 'Rigs', 'Plasma', 'Each plasma bolt (rust rocket)', [sL('scifi/laserSmall', 0.8, { p: -4, w: 1 }), sL('made/pew', 0.3, { p: -10 })]],
  ['hoof', 'Moves', 'Hoofbeat', 'Each hoof hitting the ground', [sL('impact/impactWood_light', 0.28, { p: -4, w: 2, t: 55 })], { g: 50 }],
  ['step', 'Moves', 'Footstep', 'Each step on foot', [sL('rpg/footstep', 0.3, { w: 1 })], { g: 60 }],
  ['jump', 'Moves', 'Jump', 'Leaving the ground', [sL('rpg/cloth', 0.5, { p: 3 }), sL('made/whoosh', 0.3, { p: 5 })]],
  ['land', 'Moves', 'Landing', 'Back on the ground after a jump or rearing up', [sL('impact/impactSoft_heavy', 0.8), sL('impact/footstep_grass', 0.35, { p: -3 })]],
  ['rear', 'Moves', 'Rear up', 'The horse rears on two legs', [sL('made/neigh', 0.7, { w: 1 }), sL('rpg/clothBelt', 0.3)]],
  ['ck_tell', 'Clankers', 'Winds up', 'A clanker gets ready to attack', [sL('scifi/forceField', 0.45, { p: -6, w: 1 })], { g: 120 }],
  ['ck_swipe', 'Clankers', 'Swipes', 'A clanker swings at you', [sL('rpg/knifeSlice', 0.7, { p: -5 }), sL('made/whoosh', 0.4, { p: -5 })]],
  ['ck_orb', 'Clankers', 'Shoots an orb', 'A clanker fires a glowing orb', [sL('scifi/laserRetro', 0.6, { p: -6, w: 2 })]],
  ['ck_hit', 'Clankers', 'Gets hit', 'Your shot hits a clanker', [sL('impact/impactMetal_medium', 0.7, { w: 2 }), sL('impact/impactPunch_medium', 0.5, { w: 1 })], { g: 35 }],
  ['ck_kill', 'Clankers', 'Killed', 'The killing blow: it bursts into parts', [sL('made/boom', 0.8, { p: 3, c: 40 }), sL('impact/impactMetal_heavy', 0.9, { w: 2 }), sL('rpg/metalPot', 0.5, { d: 140, w: 2 }), sL('made/thud', 0.7)]],
  ['ck_blast', 'Clankers', 'Body blows up', 'The torso lands and explodes', [sL('scifi/explosionCrunch', 0.9, { w: 2 }), sL('made/boom', 0.6, { p: -2 })]],
  ['gib_bounce', 'Clankers', 'Scrap bounces', 'Arms, legs and heads bouncing on the trail', [sL('impact/impactMetal_light', 0.35, { w: 3 })], { g: 50 }],
  ['boss_enter', 'Big Boiler', 'Arrives', 'Big Boiler stomps in', [sL('scifi/lowFrequency_explosion', 0.9, { p: -4 }), sL('impact/impactBell_heavy', 0.7, { p: -10, d: 150 }), sL('made/rumble', 0.4)]],   // v26.14
  ['boss_step', 'Big Boiler', 'Stomps', 'Each of his steps', [sL('impact/impactPlate_heavy', 0.3, { p: -9, w: 1, t: 60 }), sL('made/thud', 0.35)], { g: 90 }],
  ['boss_gun', 'Big Boiler', 'Gatling', 'Each round of his gatling', [sL('made/gun', 0.6, { p: 2, w: 2, c: 20 })], { g: 30 }],
  ['boss_spit', 'Big Boiler', 'Spits fire', 'A fireball leaves the furnace', [sL('made/cannon', 0.6, { p: 5 }), sL('made/whoosh', 0.6, { p: -4 })]],
  ['boss_slam', 'Big Boiler', 'Lands', 'He leaps and comes down', [sL('made/boom', 0.9, { p: -5, c: 30 }), sL('impact/impactPlate_heavy', 0.9, { p: -10 }), sL('impact/impactMining', 0.6, { p: -5 })]],
  ['boss_ping', 'Big Boiler', 'Shot bounces off', 'A shot on his plates', [sL('impact/impactMetal_light', 0.5, { w: 3 })], { g: 40 }],
  ['boss_hurt', 'Big Boiler', 'Belly hit', 'A shot in the open furnace', [sL('impact/impactPunch_heavy', 0.7, { w: 2 }), sL('impact/impactMetal_heavy', 0.6, { p: -4, w: 1 })], { g: 40 }],
  ['boss_die', 'Big Boiler', 'Boils over', 'The last blast', [sL('made/boom', 1, { p: -6, c: 50 }), sL('scifi/explosionCrunch', 1, { p: -4 }), sL('scifi/lowFrequency_explosion', 1, { d: 120 }), sL('rpg/metalPot', 0.7, { d: 700, w: 3 })]],
  ['hurt', 'Cowboy', 'Gets hurt', 'A clanker hits the cowboy', [sL('impact/impactPunch_heavy', 1), sL('made/grunt', 0.6, { w: 2 })]],
  ['ko', 'Cowboy', 'Out of lives', 'Last HP gone', [sL('scifi/lowFrequency_explosion', 0.5), sL('made/grunt', 0.8, { p: -5 }), sL('impact/impactSoft_heavy', 0.9, { d: 200 })]],
  ['kyber', 'Cowboy', 'Kyber gem', 'Picking up a gem', [sL('made/chime', 0.7), sL('scifi/forceField', 0.3, { p: 12 })]],
  ['kyber_life', 'Cowboy', 'Extra life', 'Picking up the life gem', [sL('made/powerup', 0.8), sL('made/chime', 0.6, { p: 5, d: 200 })]],
  ['doom_boom', 'World', 'Armageddon blast', 'Far-off blasts in Armageddon', [sL('scifi/lowFrequency_explosion', 0.5, { w: 3, t: 40 })], { g: 200 }],
  ['drone_by', 'World', 'Drones fly by', 'A pack of drones crosses the sky', [sL('scifi/engineCircular', 0.35, { p: 3, t: 70 })]],
  ['lv_wave', 'World', 'Wave starts', 'A new wave rides in', [sL('impact/impactBell_heavy', 0.6, { p: 2 }), sL('made/thud', 0.6)]],   // v26.14
  ['lv_win', 'World', 'Level won', 'The end screen after a win', [sL('made/powerup', 0.7), sL('rpg/handleCoins', 0.8, { d: 350 })]],
  ['lv_lose', 'World', 'Level lost', 'The end screen after a loss', [sL('impact/impactBell_heavy', 0.7, { p: -12 })]],
  ['ui_click', 'Menus', 'Menu click', 'Buttons in the pause, title and settings menus', [sL('rpg/metalClick', 0.35, { p: 8 })]],
  ['ui_swap', 'Menus', 'Weapon switch', 'Changing weapons', [sL('rpg/metalLatch', 0.5, { p: 2 }), sL('rpg/handleSmallLeather', 0.3)]],
  ['ui_pause', 'Menus', 'Pause', 'The pause menu opens', [sL('rpg/bookClose', 0.5)]],
  ['ui_start', 'Menus', 'Ride starts', 'Ride on the title screen', [sL('made/gun', 0.5), sL('made/ricochet', 0.55, { d: 60 })]],
  ...[['town', [sL('made/wind', 0.35, { t: 60 })]], ['desert', [sL('made/wind', 0.5)]], ['canyon', [sL('made/wind', 0.5, { p: -4 })]], ['rail', [sL('made/wind', 0.4), sL('made/rumble', 0.2)]],
    ['snow', [sL('made/wind', 0.55, { p: 5 })]], ['doom', [sL('made/rumble', 0.6), sL('made/fire', 0.35), sL('scifi/spaceEngineLow', 0.25)]],
    ['bog', [sL('scifi/slime', 0.25, { p: -3 }), sL('made/wind', 0.2, { p: -6 }), sL('made/hum', 0.1)]], ['ruins', [sL('made/fire', 0.5), sL('made/wind', 0.3)]]]
    .map(([k, L]) => ['amb_' + k, 'Ambience', (typeof PLACES !== 'undefined' && PLACES[k] ? PLACES[k].name : k), 'Loops while you ride here', L, { loop: true }]),
].map(([id, grp, label, d, L, o]) => ({ id, grp, label, d, def: { v: 1, g: 0, ...o, L } }));
const SEVI = Object.fromEntries(SEVS.map(e => [e.id, e]));
const sndRec = id => SND.rec[id] || (SEVI[id] && SEVI[id].def);
const sndEdit = id => (SND.rec[id] = SND.rec[id] || JSON.parse(JSON.stringify(SEVI[id].def)));

/* ---- the Sound board: events on the left, the chosen event's recipe in the middle, every sound on the right ---- */
const SB = { open: false, sel: 'shot_rev', q: '', pack: 'all', amb: '', was: false, rs: 0 };
const SBK = [['v', 'Volume', 0, 1.5, 0.05, v => Math.round(v * 100) + '%', 'How loud this layer is'],
  ['p', 'Pitch', -24, 24, 1, v => (v > 0 ? '+' : '') + v, 'Higher or lower, in semitones (12 is an octave). Lower sounds bigger and heavier'],
  ['w', 'Wobble', 0, 12, 0.5, v => '±' + v, 'A random pitch change each time, so a repeat never sounds like the same clip'],
  ['d', 'Delay', 0, 800, 10, v => v + 'ms', 'Wait before this layer plays: the pump after the blast'],
  ['t', 'Tone', 0, 100, 1, v => v >= 100 ? 'open' : v, 'Lower muffles it, like it is far away or behind a wall'],
  ['c', 'Crunch', 0, 100, 1, v => v, 'Distortion: louder, dirtier, angrier']];
const SBE = [['v', 'Volume', 0, 2, 0.05, v => Math.round(v * 100) + '%', 'The whole event, all layers together'],
  ['g', 'Gap', 0, 500, 5, v => v + 'ms', 'Shortest time between two plays, so a gatling or hoofbeats never pile up']];
const sbEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sbSl = (k, i, [key, lab, lo, hi, st, fmt, tip], val) => `<label class="sb-sl" title="${sbEsc(tip)}"><span>${lab}</span><input type="range" min="${lo}" max="${hi}" step="${st}" value="${val}" data-k="${key}" data-i="${i}"><output>${fmt(val)}</output></label>`;
function sbBuild() { let b = document.getElementById('sndb'); if (b) return b;
  const mix = (k, l) => `<label class="gf sb-mix"><span>${l}</span><input type="range" min="0" max="1" step="0.05" value="${SND.mix[k]}" data-mix="${k}"></label>`;
  document.body.insertAdjacentHTML('beforeend', `<div id="sndb" role="dialog" aria-modal="true" aria-label="Sound board" hidden><div class="ghead"><div class="gtop"><b class="px gtitle">${icon('snd')}Sound board</b>
    <button type="button" class="gbtn go" id="sb-fight" title="Three shots, two hits, a kill, a pickup">${icon('play')}<span>Play a fight</span></button><button type="button" class="gbtn" id="sb-mute" aria-pressed="false"></button><button type="button" class="gbtn" id="sb-close" aria-label="Close the sound board">${icon('cross')}<span>Close</span></button></div>
    <div class="gbar"><fieldset class="ggrp"><legend>Mix</legend>${mix('m', 'Master')}${mix('fx', 'Effects')}${mix('amb', 'Ambience')}</fieldset>
    <fieldset class="ggrp"><legend>Recipes</legend><button type="button" class="gbtn" id="sb-copy">Copy my changes</button><button type="button" class="gbtn" id="sb-all">Reset all</button><output id="sb-msg" class="sb-msg"></output></fieldset></div></div>
    <div class="sb-body"><nav class="sb-col sb-ev" id="sb-ev" aria-label="Game events"></nav><section class="sb-col sb-rec" id="sb-rec" aria-label="Recipe"></section>
    <section class="sb-col sb-lib" aria-label="Every sound"><div class="sb-libh"><input type="search" id="sb-q" placeholder="Find a sound (boom, metal, step...)" aria-label="Find a sound"><div class="sb-chips" id="sb-chips">${[['all', 'All'], ...Object.entries(SPACK)].map(([k, l]) => `<button type="button" data-pack="${k}" aria-pressed="${k === SB.pack}">${l}</button>`).join('')}</div></div><div id="sb-lib" class="sb-list"></div></section></div></div>`);
  b = document.getElementById('sndb');
  b.querySelectorAll('[data-mix]').forEach(r => r.oninput = () => { SND.mix[r.dataset.mix] = +r.value; sndMixApply(); sndSaveMix(); });
  $('sb-close').onclick = sndClose; $('sb-fight').onclick = sbFight; $('sb-mute').onclick = () => { sndMute(); sbMuteSync(); };
  $('sb-copy').onclick = sbCopy; $('sb-all').onclick = () => { const a = $('sb-all'); if (a.dataset.sure) { SND.rec = {}; sndSaveRec(); SND.ambK = '~'; sbMsg('Back to the first recipes'); delete a.dataset.sure; a.textContent = 'Reset all'; sbRender(); return; }
    a.dataset.sure = 1; a.textContent = 'Sure? Click again'; setTimeout(() => { delete a.dataset.sure; a.textContent = 'Reset all'; }, 3000); };
  $('sb-q').oninput = e => { SB.q = e.target.value.trim().toLowerCase(); sbLib(); };
  $('sb-chips').onclick = e => { const t = e.target.closest('button'); if (!t) return; SB.pack = t.dataset.pack; $('sb-chips').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === t)); sbLib(); };
  $('sb-ev').onclick = e => { const t = e.target.closest('[data-ev]'); if (!t) return; const id = t.dataset.ev; if (e.target.closest('.sb-play')) { SB.sel = id; sbHear(id); } else { SB.sel = id; sbHear(id); } sbEv(); sbRec(); };
  $('sb-lib').onclick = e => { const t = e.target.closest('button'); if (!t) return; const id = t.closest('[data-src]').dataset.src;
    if (t.dataset.add != null) sbAdd(id); else sbSolo({ ...sL(id, 0.9), n: t.dataset.n != null ? +t.dataset.n : -1 }); };
  const rec = $('sb-rec');
  rec.oninput = e => { const r = e.target; if (r.type !== 'range') return; const R = sndEdit(SB.sel), i = +r.dataset.i, k = r.dataset.k, val = +r.value, def = i < 0 ? SBE.find(x => x[0] === k) : SBK.find(x => x[0] === k);
    (i < 0 ? R : R.L[i])[k] = val; r.nextElementSibling.textContent = def[5](val); sbSaved(); };
  rec.onchange = e => { const r = e.target; if (r.type === 'range' && !R_LOOP()) sbHear(SB.sel); if (r.tagName === 'SELECT') { sndEdit(SB.sel).L[+r.dataset.i].n = +r.value; sbSaved(); sbHear(SB.sel); } };
  rec.onclick = e => { const t = e.target.closest('button'); if (!t) return; const a = t.dataset.act, i = +t.dataset.i;
    if (a === 'play') sbHear(SB.sel); else if (a === 'solo') sbSolo(sndRec(SB.sel).L[i]); else if (a === 'del') { sndEdit(SB.sel).L.splice(i, 1); sbSaved(); sbRec(); }
    else if (a === 'up' && i > 0) { const L = sndEdit(SB.sel).L; [L[i - 1], L[i]] = [L[i], L[i - 1]]; sbSaved(); sbRec(); }
    else if (a === 'reset') { delete SND.rec[SB.sel]; sndSaveRec(); if (SEVI[SB.sel].def.loop) SND.ambK = '~'; sbRec(); sbEv(); sbHear(SB.sel); } };
  return b; }
const R_LOOP = () => !!sndRec(SB.sel).loop;
function sbSaved() { sndSaveRec(); if (R_LOOP() && SB.amb === SB.sel) SND.ambK = '~'; sbEvMark(); }
function sbMsg(s) { const m = $('sb-msg'); if (m) { m.textContent = s; clearTimeout(SB.mt); SB.mt = setTimeout(() => { m.textContent = ''; }, 4000); } }
function sbMuteSync() { const m = $('sb-mute'); if (m) { m.setAttribute('aria-pressed', !SND.on); m.innerHTML = `${icon(SND.on ? 'snd' : 'mute')}<span>${SND.on ? 'Sound on' : 'Muted'}</span>`; } }
function sndMute(on) { SND.on = on == null ? !SND.on : !!on; sndMixApply(); sndSaveMix(); if (!SND.on) sndAmbSet(''); const p = document.getElementById('pz-snd'); if (p) p.querySelector('span').textContent = SND.on ? 'Sound: on' : 'Sound: off'; }
/* hear an event: a one-shot plays once; an ambience loop toggles */
function sbHear(id) { sndUnlock(); const R = sndRec(id); if (!R) return; if (R.loop) { SB.amb = SB.amb === id ? '' : id; sbRec(); return; }
  if (SB.amb) SB.amb = ''; sbLoadThen(R, () => sfx(id, { force: 1 })); }
function sbSolo(L) { sndUnlock(); const c = SND.ctx; if (!c) return; sndLoadAll(L.s).then(() => { const g = c.createGain(); g.connect(SND.bus.fx); sndLayer(L, g, c.currentTime + 0.01, false); sbWaves(); }); }
function sbLoadThen(R, fn) { if (!SND.ctx) return; Promise.all(R.L.map(L => sndLoadAll(L.s))).then(() => { fn(); sbWaves(); }); }
function sbFight() { sndUnlock(); const seq = [[0, 'shot_rev'], [0.12, 'ck_hit'], [0.33, 'shot_rev'], [0.45, 'ck_hit'], [0.66, 'shot_rev'], [0.74, 'ck_kill'], [1.05, 'gib_bounce'], [1.3, 'gib_bounce'], [1.5, 'ck_blast'], [2.3, 'kyber']];
  SB.amb = ''; Promise.all(seq.map(([, id]) => Promise.all(sndRec(id).L.map(L => sndLoadAll(L.s))))).then(() => seq.forEach(([t, id]) => setTimeout(() => sfx(id, { force: 1, px: id === 'ck_hit' || id === 'ck_kill' ? W * 0.75 : null }), t * 1000))); }
function sbCopy() { const txt = JSON.stringify(SND.rec, null, 1), n = Object.keys(SND.rec).length;
  if (!n) { sbMsg('Nothing changed yet'); return; } const ok = () => sbMsg('Copied ' + n + ' recipe' + (n > 1 ? 's' : '') + '. Paste them to Claude');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, () => sbMsg('Could not copy')); else sbMsg('Could not copy'); }
function sbAdd(src) { const R = sndEdit(SB.sel); if (R.L.length >= 6) { sbMsg('Six layers is the most'); return; } R.L.push(sL(src, 0.8)); sbSaved(); sbRec(); sbHear(SB.sel); }
function sbEvMark() { const r = document.querySelector(`#sb-ev [data-ev="${SB.sel}"]`); if (r) { r.classList.toggle('mod', !!SND.rec[SB.sel]); const n = r.querySelector('.sb-n'); if (n) n.textContent = sndRec(SB.sel).L.length; } }
function sbEv() { const el = $('sb-ev'); let h = '', g = '';
  for (const e of SEVS) { if (e.grp !== g) { g = e.grp; h += `<h3>${g}</h3>`; }
    h += `<div class="sb-erow${e.id === SB.sel ? ' on' : ''}${SND.rec[e.id] ? ' mod' : ''}" data-ev="${e.id}"><button type="button" class="sb-play" aria-label="Play ${sbEsc(e.label)}">${icon(sndRec(e.id).loop && SB.amb === e.id ? 'pause' : 'play')}</button><button type="button" class="sb-name">${sbEsc(e.label)}<small class="sb-n">${sndRec(e.id).L.length}</small></button></div>`; }
  el.innerHTML = h; }
function sbRec() { const e = SEVI[SB.sel], R = sndRec(SB.sel), el = $('sb-rec');
  el.innerHTML = `<div class="sb-rh"><button type="button" class="gbtn go sb-big" data-act="play">${icon(R.loop && SB.amb === SB.sel ? 'pause' : 'play')}<span>${R.loop ? (SB.amb === SB.sel ? 'Stop' : 'Loop it') : 'Play'}</span></button><div><h2 class="px">${sbEsc(e.label)}</h2><p>${sbEsc(e.d)}${SND.rec[SB.sel] ? ' · <b>changed</b>' : ''}</p></div>${SND.rec[SB.sel] ? '<button type="button" class="gbtn" data-act="reset">Undo changes</button>' : ''}</div>
    <div class="sb-evs">${SBE.filter(k => !(R.loop && k[0] === 'g')).map(k => sbSl(k[0], -1, k, R[k[0]] == null ? (k[0] === 'v' ? 1 : 0) : R[k[0]])).join('')}</div>
    ${R.L.map((L, i) => { const C = SCATI[L.s] || { name: L.s, pack: '', n: 1 }; return `<div class="sb-layer"><div class="sb-lh"><button type="button" class="sb-play" data-act="solo" data-i="${i}" aria-label="Play this layer alone">${icon('play')}</button>
      <b>${sbEsc(C.name)}</b><small>${SPACK[C.pack] || ''}</small><select data-i="${i}" aria-label="Which take"><option value="-1">Any take</option>${Array.from({ length: C.n }, (_, j) => `<option value="${j}"${L.n === j ? ' selected' : ''}>Take ${j + 1}</option>`).join('')}</select>
      ${i ? `<button type="button" class="sb-x" data-act="up" data-i="${i}" title="Move up" aria-label="Move this layer up">▲</button>` : ''}<button type="button" class="sb-x" data-act="del" data-i="${i}" aria-label="Remove this layer">${icon('cross')}</button></div>
      <canvas class="sb-wave" width="120" height="18" data-src="${L.s}" data-n="${L.n}"></canvas><div class="sb-sls">${SBK.map(k => sbSl(k[0], i, k, L[k[0]] == null ? 0 : L[k[0]])).join('')}</div></div>`; }).join('')}
    <p class="sb-tip">${R.L.length ? 'Layers play together. ' : ''}Add a layer with <b>+</b> next to any sound on the right. Hover a slider's name to see what it does.</p>`;
  sbWaves(); if (SND.ctx) Promise.all(R.L.map(L => sndLoadAll(L.s))).then(sbWaves); }
function sbLib() { const q = SB.q, el = $('sb-lib');
  el.innerHTML = SCAT.filter(c => (SB.pack === 'all' || c.pack === SB.pack) && (!q || (c.name + ' ' + c.d + ' ' + c.id).toLowerCase().includes(q))).map(c => `<div class="sb-lrow" data-src="${c.id}"><button type="button" class="sb-play" aria-label="Play ${sbEsc(c.name)}">${icon('play')}</button>
    <div class="sb-lt"><b>${sbEsc(c.name)}</b><small>${sbEsc(c.d)}</small><span class="sb-takes">${Array.from({ length: c.n }, (_, j) => `<button type="button" data-n="${j}" aria-label="Take ${j + 1}">${j + 1}</button>`).join('')}</span></div>
    <button type="button" class="sb-add" data-add title="Add to ${sbEsc(SEVI[SB.sel].label)}" aria-label="Add to the recipe">+</button></div>`).join('') || '<p class="sb-tip">No sound by that name.</p>'; }
/* each layer's waveform, as pixel columns */
function sbWaves() { document.querySelectorAll('#sb-rec .sb-wave').forEach(cv => { const id = cv.dataset.src, n = +cv.dataset.n, b = SND.buf.get(id + '#' + (n >= 0 ? n : 0)), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  c.fillStyle = '#0d0709'; c.fillRect(0, 0, cv.width, cv.height); if (!b) return; const d = b.getChannelData(0), w = cv.width, h = cv.height, per = Math.max(1, Math.floor(d.length / w)); c.fillStyle = '#fbca54';
  for (let x = 0; x < w; x++) { let pk = 0; for (let j = x * per; j < Math.min(d.length, (x + 1) * per); j += 4) pk = Math.max(pk, Math.abs(d[j])); const y = Math.max(1, Math.round(pk * h / 2)); c.fillRect(x, (h >> 1) - y, 1, y * 2); } }); }
function sbRender() { sbMuteSync(); sbEv(); sbRec(); sbLib(); }
function sndOpen() { const b = sbBuild(); if (!b || SB.open) return; try { if (GAL.open) galClose(); closeMenu(); pzClose(false); tlClose(); } catch (e) {}
  SB.open = true; SB.was = S.playing; S.playing = false; syncPlay(); b.hidden = false; document.body.classList.add('gal'); sndUnlock(); sbRender(); $('sb-close').focus(); }
function sndClose() { const b = $('sndb'); if (!SB.open) return; SB.open = false; SB.amb = ''; b.hidden = true; document.body.classList.remove('gal'); if (SB.was) { S.playing = true; syncPlay(); } }
addEventListener('keydown', e => { const k = e.key, tg = e.target && e.target.closest ? e.target : document.body;
  if (SB.open) { e.stopImmediatePropagation(); if (k === 'Escape') { e.preventDefault(); sndClose(); }
    else if (k === ' ' && !tg.closest('button,input[type=search],select')) { e.preventDefault(); sbHear(SB.sel); }
    else if (k === 'Tab') { const f = [...$('sndb').querySelectorAll('button,input,select')]; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    return; }
  if ((k === 'u' || k === 'U') && !e.metaKey && !e.ctrlKey && !e.altKey && !tg.closest('input,textarea,select')) { try { if (PLAY.on || pzShown()) return; } catch (x) { return; } e.preventDefault(); sndOpen(); } }, true);
/* menu buttons click */
document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#pausem button, #titlem button, #ptabs button, #gallery .gbtn'); if (t && t.id !== 'tl-ride' && t.id !== 'pz-snd') sfx('ui_click'); }, true);
if (location.hash === '#sounds') setTimeout(() => { try { ldDone(); } catch (e) {} sndOpen(); }, 50);
