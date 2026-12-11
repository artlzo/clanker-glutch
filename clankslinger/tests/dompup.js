// v26.7: clanker puppets. Every clanker has all five Feral cycles, whole-pixel frames in its own palette; a hit plays the flinch, a kill plays the death before the scrap; the Gallery plays Attack, Hit and Death.
const { JSDOM } = require('jsdom'); const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/<link[^>]*>/g, '').replace(/\}<\/script>\s*<\/body>/, 'window.__T = { ev: s => eval(s) };\n}</script></body>');
const errs = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
  beforeParse(w) {
    w.matchMedia = () => ({ matches: false }); w.ResizeObserver = class { observe() {} };
    const bad = (n, ...a) => { throw new Error('STRICT ' + n + ' ' + JSON.stringify(a)); };
    const dim = (n, a, b) => { const A = Math.trunc(Number(a)) || 0, B = Math.trunc(Number(b)) || 0; if (!A || !B) bad(n, a, b); return [Math.abs(A), Math.abs(B)]; };
    w.HTMLCanvasElement.prototype.getContext = function () { const c = this; c._px = c._px || 0; const base = { imageSmoothingEnabled: true, globalAlpha: 1, fillStyle: '#000', globalCompositeOperation: 'source-over',
      createImageData: (a, b) => { const [A, B] = dim('createImageData', a, b); return { width: A, height: B, data: new Uint8ClampedArray(A * B * 4) }; },
      getImageData: (x, y, a, b) => { const [A, B] = dim('getImageData', a, b); return { width: A, height: B, data: new Uint8ClampedArray(A * B * 4) }; },
      putImageData(id) { if (!id || !id.data) bad('putImageData', id); c._px++; }, clearRect() { c._px++; }, fillRect() { c._px++; },
      drawImage(src) { if (!src || !(src.width > 0 && src.height > 0)) bad('drawImage', src && src.tagName, src && src.width, src && src.height); c._px++; } };
      return new Proxy(base, { get(t, k) { if (k in t || typeof k === 'symbol') return t[k]; return bad('missing ctx member', k); }, set(t, k, v) { t[k] = v; return true; } }); };
    w.addEventListener('error', e => errs.push(String(e.error && e.error.stack || e.message)));
  } });
const w = dom.window, wait = ms => new Promise(r => setTimeout(r, ms));
setTimeout(async () => {
  const ev = w.__T.ev, J = s => JSON.parse(ev('JSON.stringify(' + s + ')'));
  ev("setEnv('clank', 'few'); S.playing = false; syncPlay(); for (let i = 0; i < 3; i++) step(1 / 60); draw();");
  // every kind, every cycle: frames built, only palette indices of that kind, outline closed round moving parts
  const R = J(`(() => { const out = {}; for (const k in CLANKS) { const A = CLANKART[k]; out[k] = PUPANIMS.map(a => { const F = pupFrames(k, a); let bad = 0, px = 0; for (const f of F) for (const n of f.ix) { if (n >= A.rgb.length) bad++; if (n > 0) px++; } return [a, F.length, F.fps, F.strike, bad, px > 0]; }); } return out; })()`);
  for (const k in R) { console.log(k, R[k].map(r => r[0] + ':' + r[1]).join(' '));
    for (const [a, n, fps, strike, bad, any] of R[k]) { if (!(n >= 4) || !fps || !any) errs.push(k + ' ' + a + ' frames'); if (bad) errs.push(k + ' ' + a + ' colour outside its palette'); if (a === 'attack' && !(strike > 0)) errs.push(k + ' attack has no strike frame'); } }
  // on the trail: hit plays the flinch; three bullets kill a hound, who plays his death and then blows apart
  ev("setEnv('clank', 'few'); S.playing = false; syncPlay(); for (let i = 0; i < 3; i++) step(1 / 60); CK.list.length = 0; CK.next = 1e9; spawnClank(riderAt()[0] + 60); const c = CK.list[0]; c.k = 'hound'; c.hp = 3; c.lane = 0; c.cd = 99; window.__c = c; step(1 / 60); draw(); 'ok'");
  ev("ckDamage(__c, 1, __c.x, GROUND - 20, 1); step(1 / 60); draw(); 'ok'"); const h = J('[__c.anim, __c.hp]'); console.log('after a hit', h); if (h[0] !== 'hit') errs.push('a hit should play the flinch');
  ev("ckDamage(__c, 2, __c.x, GROUND - 20, 1); step(1 / 60); draw(); 'ok'"); const d = J('[!!__c.dead, DIE.bits.filter(b => b.k === "hound").length, PUPANIMS.length, S.hstop > 0]'); console.log('killed', d); if (!d[0] || d[1] !== J("Object.keys(PUP.hound.piv).length") || !d[3]) errs.push('a kill should gib him: hit-stop, then one piece per part');   // v26.8
  ev("for (let i = 0; i < 90; i++) { step(1 / 60); draw(); } 'ok'"); const e = J('[DIE.bits.filter(b => b.rest).length, DIE.scorch.length, CK.list.includes(__c)]'); console.log('after the gib', e); if (!e[0] || !e[1] || e[2]) errs.push('the pieces should land and settle, with a scorch');
  // a melee clanker winds up, and the strike frame is on screen as the blow lands
  ev("CK.list.length = 0; CK.next = 1e9; spawnClank(riderAt()[0] + 30); const s = CK.list[0]; s.k = 'stalker'; s.hp = 9; s.lane = 0; s.cd = 0; window.__s = s; 'ok'");
  const at = J(`(() => { const L = []; for (let i = 0; i < 120; i++) { const was = __s.tel; step(1 / 60); draw(); if (was > 0 && !(__s.tel > 0)) { L.push(__s.anim, __s.fi, pupFrames('stalker', 'attack').strike); break; } } return L; })()`);
  console.log('strike', at); if (at[0] !== 'attack' || Math.abs(at[1] - at[2]) > 1) errs.push('the strike frame should land with the blow');
  ev("for (let i = 0; i < 300; i++) step(1 / 60); 'ok'"); if (J('DIE.bits.length')) errs.push('the pieces should fade out');   // last: a long ride can roll into a new place, which clears the trail
  // the gallery plays the clanker-only moves; riders keep breathing through them
  ev("galOpen(); 'ok'"); await wait(300);
  for (const m of ['attack', 'hit', 'death', 'breathe', 'walk']) { const r = J(`(() => { GAL.motion = '${m}'; galFill(false); galDraw(true); const C = GAL.cards.find(c => GAL.deck[c.i].sec === 'Clankers'); return [GAL.cards.length, C && C.m.n]; })()`); console.log('gallery', m, r); if (!r[0] || !r[1]) errs.push('gallery ' + m); }
  // v26.9: square cards, one size per section; rear + fire for riders; the board follows the Motion pick
  const sq = J(`(() => { GAL.motion = 'breathe'; galFill(false); const by = {}; for (const C of GAL.cards) { if (C.holo) continue; const s = GAL.deck[C.i].sec; (by[s] = by[s] || new Set()).add(C.cv.width + 'x' + C.cv.height); } return Object.entries(by).map(([k, v]) => [k, [...v]]); })()`);
  for (const [sec, sizes] of sq) { const [w0, h0] = sizes[0].split('x'); if (sizes.length !== 1 || w0 !== h0) errs.push('cards in ' + sec + ' should be one square size: ' + sizes.join(' ')); }
  const rf = J(`(() => { GAL.motion = 'rearfire'; galFill(false); galDraw(true); const C = GAL.cards.find(c => GAL.deck[c.i].sec === 'Riders'); return [C.m.n, S.fire === null, S.rear === null]; })()`); console.log('rear + fire', rf); if (!(rf[0] > 20) || !rf[1] || !rf[2]) errs.push('rear + fire motion (and it should leave the ride alone)');
  const bd = J(`(() => { GAL.motion = 'gallop'; galFill(false); const C = GAL.cards.find(c => GAL.deck[c.i].sec === 'Hover board'); return C.m.n; })()`); if (!(bd > 1)) errs.push('the board should move with the Motion pick');
  console.log('errors', errs); process.exit(0);
}, 1500);
