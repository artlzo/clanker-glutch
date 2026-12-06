// Clanker Gulch sound: Web Audio synth effects and two chiptune tracks (from the original game), plus heavier
// explosion sounds for the rework.
const store = {
  get(k, d) { try { const v = localStorage.getItem('cg:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cg:' + k, JSON.stringify(v)); } catch (e) {} },
};
let muted = store.get('muted', false);
let trackName = store.get('track2', 'showdown');
/* ---------- Audio ---------- */
let AC = null, master, musicBus, sfxBus, noiseBuf;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return;
  AC = new Ctor();
  master = AC.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(AC.destination);
  musicBus = AC.createGain(); musicBus.gain.value = 0.3; musicBus.connect(master);
  sfxBus = AC.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  nextTime = AC.currentTime + 0.1;
  setInterval(scheduler, 25);
}
function tone(type, f, t, dur, vol, dest, o = {}) {
  const os = AC.createOscillator(), gn = AC.createGain();
  os.type = type; os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || dur));
  if (o.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = o.vib; lg.gain.value = f * 0.012;
    l.connect(lg); lg.connect(os.frequency); l.start(t + 0.08); l.stop(t + dur + 0.05); }
  const a = o.attack || 0.004;
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + a);
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  os.connect(gn); gn.connect(dest || sfxBus); os.start(t); os.stop(t + dur + 0.02);
  return os;
}
function noise(t, dur, vol, dest, o = {}) {
  const src = AC.createBufferSource(); src.buffer = noiseBuf;
  const fl = AC.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.frequency.setValueAtTime(o.f || 1200, t);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, t + dur); fl.Q.value = o.q || 1;
  const gn = AC.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl); fl.connect(gn); gn.connect(dest || sfxBus); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}
const live = () => AC && !muted;
const now = () => AC.currentTime;
const SFX = {
  shot() { if (!live()) return; const t = now(); noise(t, 0.14, 0.55, sfxBus, { f: 2200, to: 500, q: 0.8 }); tone('square', 880, t, 0.09, 0.12, sfxBus, { to: 110 }); },
  click() { if (!live()) return; noise(now(), 0.03, 0.4, sfxBus, { type: 'highpass', f: 3000 }); },
  reload() { if (!live()) return; const t = now(); for (let i = 0; i < 6; i++) noise(t + i * 0.1, 0.02, 0.22, sfxBus, { type: 'highpass', f: 4000 }); noise(t + 0.7, 0.05, 0.5, sfxBus, { f: 1800, q: 3 }); },
  zap() { if (!live()) return; tone('sawtooth', 760, now(), 0.13, 0.05, sfxBus, { to: 180 }); },
  hit() { if (!live()) return; const t = now(); tone('square', 520, t, 0.14, 0.11, sfxBus, { to: 70 }); noise(t, 0.1, 0.25, sfxBus, { type: 'highpass', f: 1500 }); },
  clang() { if (!live()) return; const t = now(); tone('triangle', 1400, t, 0.12, 0.12); tone('square', 2100, t, 0.06, 0.05); },
  ricochet() { if (!live()) return; tone('sine', 2600 + Math.random() * 600, now(), 0.24, 0.07, sfxBus, { to: 700 }); },
  boom() { if (!live()) return; const t = now(); noise(t, 0.7, 0.8, sfxBus, { type: 'lowpass', f: 1200, to: 80 }); tone('sine', 140, t, 0.6, 0.45, sfxBus, { to: 35 }); },
  power() { if (!live()) return; const t = now(); [72, 76, 79, 84].forEach((m, i) => tone('square', mtof(m), t + i * 0.06, 0.1, 0.08)); },
  life() { if (!live()) return; const t = now(); [67, 72, 76, 79, 84, 88].forEach((m, i) => tone('square', mtof(m), t + i * 0.07, 0.14, 0.08)); },
  coin() { if (!live()) return; const t = now(); tone('square', mtof(83), t, 0.08, 0.08); tone('square', mtof(88), t + 0.08, 0.3, 0.08); },
  bell() { if (!live()) return; const t = now(); tone('triangle', mtof(81), t, 1.4, 0.18); tone('sine', mtof(88), t, 0.9, 0.06); tone('triangle', mtof(57), t, 1.6, 0.12); },
  whip() { if (!live()) return; noise(now(), 0.08, 0.6, sfxBus, { type: 'highpass', f: 2500 }); },
  bonus() { if (!live()) return; const t = now(); for (let i = 0; i < 8; i++) tone('square', mtof(72 + i * 2), t + i * 0.04, 0.06, 0.06); }
};
let saucerOsc = null;
function saucerSound(on) {
  if (on && live() && !saucerOsc) {
    const os = AC.createOscillator(), lfo = AC.createOscillator(), lg = AC.createGain(), gn = AC.createGain();
    os.type = 'square'; os.frequency.value = 330; lfo.frequency.value = 7; lg.gain.value = 90; gn.gain.value = 0.035;
    lfo.connect(lg); lg.connect(os.frequency); os.connect(gn); gn.connect(sfxBus); os.start(); lfo.start();
    saucerOsc = { os, lfo, gn };
  } else if (!on && saucerOsc) {
    const s = saucerOsc; saucerOsc = null; const t = AC.currentTime;
    s.gn.gain.setTargetAtTime(0.0001, t, 0.03); s.os.stop(t + 0.15); s.lfo.stop(t + 0.15);
  }
}
let wind = null;
function windSound(on) {
  if (on && live() && !wind) {
    const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const fl = AC.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 500; fl.Q.value = 2.5;
    const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = 0.25; lg.gain.value = 300;
    lfo.connect(lg); lg.connect(fl.frequency);
    const gn = AC.createGain(); gn.gain.value = 0.0001; gn.gain.setTargetAtTime(0.16, AC.currentTime, 0.4);
    src.connect(fl); fl.connect(gn); gn.connect(sfxBus); src.start(); lfo.start();
    wind = { src, lfo, gn };
  } else if (!on && wind) {
    const w = wind; wind = null; const t = AC.currentTime;
    w.gn.gain.setTargetAtTime(0.0001, t, 0.15); w.src.stop(t + 0.8); w.lfo.stop(t + 0.8);
  }
}

/* ---------- Music ---------- */
function parseNote(s) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(s); if (!m) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return (+m[3] + 1) * 12 + base;
}
function parseMelody(bars) {
  const ev = [];
  bars.forEach((bar, bi) => {
    const tk = bar.trim().split(/\s+/);
    tk.forEach((t, i) => {
      const n = parseNote(t); if (n === null) return;
      let len = 1; while (tk[i + len] === '-') len++;
      ev[bi * 16 + i] = { m: n, len };
    });
  });
  return ev;
}
const TRACKS = {
  saloon: {
    bpm: 132,
    roots: [48, 48, 41, 48, 43, 43, 48, 43],
    chords: [60, 60, 53, 60, 55, 55, 60, 55],
    mel: parseMelody([
      'E5 - G5 - C6 - - - G5 - E5 - C5 - - -',
      'D5 - E5 - F5 - E5 - D5 - C5 - - - . .',
      'A5 - - - F5 - A5 - C6 - - - A5 - - -',
      'G5 - - - E5 - C5 - E5 - G5 - - - . .',
      'D5 - - - G5 - B5 - D6 - - - B5 - G5 -',
      'A5 - G5 - F5 - E5 - D5 - - - . . . .',
      'E5 - G5 - C6 - - - E6 - D6 - C6 - - -',
      'B5 - - - G5 - - - D5 - - - . . . .'])
  },
  showdown: {
    bpm: 112,
    roots: [45, 45, 43, 43, 41, 41, 40, 40],
    mel: parseMelody([
      'A4 - - - E5 - - - A5 - - - - - G5 F5',
      'E5 - - - - - - - . . . . . . . .',
      'G4 - - - D5 - - - G5 - - - - - F5 E5',
      'D5 - - - - - - - . . B4 - C5 - D5 -',
      'C5 - - - A4 - - - F5 - - - E5 - D5 -',
      'C5 - - - - - - - A4 - C5 - D5 - - -',
      'E5 - - - G#5 - - - B5 - - - A5 - G#5 -',
      'E5 - - - - - - - - - - - . . . .'])
  }
};
let step = 0, nextTime = 0, musicMode = 'track', tempoMul = 1;
function kick(t, v = 0.5) { tone('sine', 150, t, 0.16, v, musicBus, { to: 40, slide: 0.12 }); }
function snare(t, v = 0.25) { noise(t, 0.12, v, musicBus, { type: 'highpass', f: 1800 }); tone('triangle', 220, t, 0.06, v * 0.4, musicBus); }
function hat(t, v = 0.08) { noise(t, 0.035, v, musicBus, { type: 'highpass', f: 6500 }); }
function playStep(s, t, spb) {
  const bar = (s / 16) | 0, st = s % 16;
  if (musicMode === 'duel') {
    if (st === 0 || st === 3) kick(t, st === 0 ? 0.45 : 0.3);
    if (st === 0 && bar % 2 === 0) { tone('triangle', mtof(57), t, 1.8, 0.14, musicBus); tone('sine', mtof(69), t, 1.2, 0.05, musicBus); }
    if (st === 8 && bar % 2 === 1) tone('triangle', mtof(52), t, 1.2, 0.1, musicBus, { vib: 4 });
    return;
  }
  if (musicMode === 'off') return;
  const tr = TRACKS[trackName];
  const ev = tr.mel[s];
  if (trackName === 'saloon') {
    if (ev) tone('square', mtof(ev.m), t, Math.max(0.08, ev.len * spb * 0.85), 0.07, musicBus);
    const r = tr.roots[bar];
    if (st === 0) tone('triangle', mtof(r), t, spb * 3.5, 0.32, musicBus);
    if (st === 8) tone('triangle', mtof(r + 7), t, spb * 3.5, 0.3, musicBus);
    if (st === 4 || st === 12 || st === 14) { const c = tr.chords[bar]; [0, 4, 7].forEach(i => tone('square', mtof(c + i), t, 0.07, 0.025, musicBus)); }
    if (st === 0 || st === 8) kick(t, 0.35);
    if (st === 4 || st === 12) snare(t, 0.12);
    if (st % 4 === 2) hat(t);
  } else {
    if (ev) tone('triangle', mtof(ev.m), t, Math.max(0.1, ev.len * spb * 0.95), 0.2, musicBus, { vib: 5.5, attack: 0.03 });
    const r = tr.roots[bar];
    const gp = st % 4;
    if (gp === 0) tone('square', mtof(r), t, spb * 1.6, 0.09, musicBus);
    if (gp === 2) tone('square', mtof(r + 12), t, spb * 0.8, 0.06, musicBus);
    if (gp === 3) tone('square', mtof(r + 7), t, spb * 0.8, 0.06, musicBus);
    if (st === 0 || st === 8) kick(t, 0.4);
    if (st === 4 || st === 12) noise(t, 0.05, 0.18, musicBus, { f: 900, q: 4 });
    if (st % 2 === 0) hat(t, 0.05);
    if (bar === 7 && st === 12) noise(t, 0.08, 0.35, musicBus, { type: 'highpass', f: 2500 });
    if (bar === 0 && st === 0) tone('triangle', mtof(81), t, 1.2, 0.08, musicBus);
  }
}
function scheduler() {
  if (!AC || muted) { if (AC) nextTime = AC.currentTime + 0.05; return; }
  const bpm = musicMode === 'duel' ? 70 : TRACKS[trackName].bpm * tempoMul;
  const spb = 60 / bpm / 4;
  if (nextTime < AC.currentTime - 0.2) nextTime = AC.currentTime + 0.05;
  while (nextTime < AC.currentTime + 0.12) {
    playStep(step, nextTime, spb);
    nextTime += spb; step = (step + 1) % 128;
  }
}
function setMusic(mode) { if (musicMode !== mode) { musicMode = mode; step = 0; } }

// ---- the rework's heavier sounds ----
SFX.blast = function (size = 1) {
  if (!live()) return; const t = now();
  noise(t, 0.9 + size * 0.5, Math.min(1, 0.7 + size * 0.2), sfxBus, { type: 'lowpass', f: 1800, to: 60 });
  noise(t, 0.18, 0.6, sfxBus, { type: 'highpass', f: 2500 });
  tone('sine', 120, t, 0.8 + size * 0.3, 0.6, sfxBus, { to: 28 });
  tone('square', 70, t, 0.25, 0.18, sfxBus, { to: 30 });
  for (let i = 0; i < 3 + size * 2; i++) noise(t + 0.08 + Math.random() * 0.5, 0.05, 0.25, sfxBus, { type: 'highpass', f: 3500 });   // crackle
};
SFX.debris = function () { if (!live()) return; noise(now(), 0.05, 0.18, sfxBus, { f: 900, q: 2 }); };
SFX.dirt = function () { if (!live()) return; noise(now(), 0.12, 0.3, sfxBus, { type: 'lowpass', f: 700, to: 200 }); };

export const audio = {
  init: initAudio, SFX, setMusic, saucerSound, windSound,
  get muted() { return muted; },
  setMuted(v) { muted = v; store.set('muted', v); if (AC) master.gain.setTargetAtTime(v ? 0 : 0.8, AC.currentTime, 0.02); if (v) { saucerSound(false); windSound(false); } },
  get track() { return trackName; },
  setTrack(n) { trackName = n; store.set('track2', n); step = 0; },
  set tempo(v) { tempoMul = v; },
};
export { store };
