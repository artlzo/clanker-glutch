// v26.14: level 1. Waves come in order, TNT chains, the boss only takes full damage in the open belly, dying and winning end the level, and Art's own settings come back.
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
  const run = (c, n) => ev(`(() => { let i = 0; for (; i < ${n} && !(${c}); i++) step(1 / 60); draw(); return i; })()`), ok = (c, m) => { if (!c) errs.push(m); };
  ev("setEnv('place', 'snow'); setRide('gait', 'walk'); lvStart(); 'ok'");
  ok(J("[LV.phase, E.place, RD.gait, HP.hp]").join() === 'wave,town,gallop,100', 'the level sets the scene');
  ok(JSON.parse(w.localStorage.getItem('saddle-env')).place === 'snow', 'the saved place stays his'); ev("saveEnv(); saveRide(); 'ok'");
  ok(JSON.parse(w.localStorage.getItem('saddle-env')).place === 'snow' && JSON.parse(w.localStorage.getItem('saddle-ride')).gait === 'walk', 'saving mid-level keeps his picks');
  // TNT: one pile sets off the next and takes the clanker beside it
  run('0', 1); ev("CK.list.length = 0; const x0 = riderAt()[0] + 90; LV.tnts = [{ x: x0, fuse: 0 }, { x: x0 + 60, fuse: 0 }]; spawnClank(x0 + 20); CK.list[0].k = 'hound'; CK.list[0].hp = 3; S.bolts.push({ x: x0 - 40, y: GROUND - 20, vx: 640, vy: 0, age: 0, life: 0.75, bullet: true }); 'ok'"); run('!LV.tnts.length', 90);
  console.log('tnt left', J('LV.tnts.length'), 'kills', J('LV.kills')); ok(J('LV.tnts.length') === 0 && J('LV.kills') >= 1, 'TNT should chain and kill');
  ev("LV.left = 0; CK.list.length = 0; 'ok'"); run("LV.wave === 1", 400); ok(J('LV.wave') === 1, 'wave 2 follows wave 1');
  ev("LV.wave = 2; LV.phase = 'clear'; LV.t = 3; 'ok'"); run('BO.on', 5); ok(J('BO.on'), 'the boss follows wave 3'); run("BO.st === 'gun'", 400);
  const shot = () => ev("{ const [x, y] = boBelly(); S.bolts.push({ x: x + S.cam - 60, y, vx: 640, vy: 0, age: 0, life: 0.75, bullet: true }); } 'ok'"), hp = () => J('BO.hp');
  let a = hp(); shot(); run('0', 12); const shut = a - hp(); run("BO.st === 'belly' && BO.t > 0.7", 900); a = hp(); shot(); run('0', 12); const open = a - hp(); console.log('shut', shut, 'open', open); ok(shut > 0 && open > shut * 3, 'the open belly is the weak spot');
  ev("HP.hp = 100; HP.inv = 0; BO.rounds.push({ x: riderAt()[0] - S.cam + 5, y: GROUND - 5, vx: -100, vy: 0, age: 0 }); 'ok'"); run('0', 2); ok(J('HP.hp') < 100, 'a low round hurts him');
  ev("HP.hp = 5; HP.lives = 1; HP.inv = 0; hurtRider(12, riderAt()[0], 100); 'ok'"); run('lvShown()', 200); ok(J('[LV.phase, lvShown()]').join() === 'over,true', 'losing shows the end screen'); console.log('lost:', w.document.getElementById('le-h').textContent, '|', w.document.getElementById('le-again').textContent);
  w.document.getElementById('le-again').click(); ok(J('[BO.on, HP.lives, LV.phase]').join() === 'true,3,boss', 'try again goes back to the boss');
  ev("S.playing = false; 'ok'"); run("BO.st === 'rest'", 400); ev("boHurt(9999, riderAt()[0] + 100, 100, true); 'ok'"); run('lvShown()', 900); console.log('won:', w.document.getElementById('le-h').textContent, w.document.getElementById('le-tally').textContent); ok(w.document.getElementById('lvend').dataset.won === '1', 'beating him wins');
  w.document.getElementById('le-free').click(); ok(J("[LV.on, E.place, RD.gait]").join() === 'false,snow,walk', 'his own place and gait come back');
  console.log('errors', errs); process.exit(0);
}, 1500);
