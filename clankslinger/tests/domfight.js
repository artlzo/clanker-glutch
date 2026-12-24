// v26.6: shots hit. A clanker in front takes hits, flashes, dies into scrap; one fights back and costs HP; 0 HP costs a life. The ground canvases are never drawn on by any of it.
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
  const sc = ev("const q = sceneFor(E.place, E.tod); [q.play, q.glow, q.fore].map(c => (c.getContext('2d'), c._px)).join(',')");
  // a scrap hound right in front, at chest height of the shot
  // v26.7: CK.next far ahead, so no strays spawn and prowl in on him mid-check
  ev("CK.list.length = 0; const rx = riderAt()[0]; CK.next = 1e9; spawnClank(rx + 60); const c = CK.list[0]; c.k = 'hound'; c.hp = CKHP.hound; c.lane = 0; c.cd = 99; window.__c = c; 'ok'");
  const box = J("(() => { const b = ckBox(__c); return [b.x0, b.y0, CLANKS.hound.w, CLANKS.hound.h]; })()");
  const fire = y => ev(`S.bolts.push({ x: __c.x - 50, y: ${y}, vx: 640, vy: 0, age: 0, life: 0.75, bullet: true }); for (let i = 0; i < 12; i++) step(1 / 60); 'ok'`);
  const y = Math.round(box[1] + box[3] * 0.55); fire(y);
  let c = J('{ hp: __c.hp, hit: __c.hit, kx: __c.kx, dead: !!__c.dead, bolts: S.bolts.length }'); console.log('after 1 shot', JSON.stringify(c));
  if (!(c.hp < 3)) errs.push('bullet should hurt the hound'); if (c.bolts) errs.push('bullet should stop on the hound');
  if (!(c.kx > 0)) errs.push('a hit should knock the hound back');   // v26.14
  fire(y); fire(y); ev("for (let i = 0; i < 50; i++) step(1 / 60); 'ok'");   // v26.7: he plays his death cycle before he blows apart
  c = J('{ hp: __c.hp, dead: !!__c.dead, scrap: FIGHT.scrap.length, booms: S.kit.booms.length, left: CK.list.includes(__c) }'); console.log('after 3 shots', JSON.stringify(c));
  if (!c.dead || !c.booms || c.left || !J('DIE.bits.length')) errs.push('three bullets should gib a hound');   // v26.8: he comes apart at the joints
  ev('for (let i = 0; i < 200; i++) step(1 / 60); draw(); "ok"');
  // a shot over its head misses
  ev("spawnClank(riderAt()[0] + 60); const d = CK.list[CK.list.length - 1]; d.k = 'golem'; d.hp = CKHP.golem; d.lane = 0; d.cd = 99; window.__d = d; 'ok'");
  ev(`S.bolts.push({ x: __d.x - 50, y: ${box[1] - 60}, vx: 640, vy: 0, age: 0, life: 0.75, bullet: true }); for (let i = 0; i < 12; i++) step(1 / 60); 'ok'`);
  console.log('miss over the top', J('__d.hp')); if (J('__d.hp') !== 9) errs.push('a shot over the golem should miss');
  // grenade blast next to it
  ev("S.kit.booms.push({ wx: __d.x, y: GROUND + 1, p: 1, s: 15, age: 0, seed: 1, boom: true }); step(1 / 60); 'ok'"); console.log('golem after a blast', J('__d.hp')); if (!(J('__d.hp') < 9)) errs.push('blast should hurt');
  // the golem fights back: an orb comes at him
  ev("HP.hp = 50; HP.inv = 0; __d.cd = 0; __d.x = riderAt()[0] + 120; for (let i = 0; i < 300 && FIGHT.orbs.length === 0; i++) { step(1 / 60); draw(); } 'ok'");
  console.log('orbs', J('FIGHT.orbs.length')); if (!J('FIGHT.orbs.length')) errs.push('golem should throw an orb');
  ev("HP.hp = 50; HP.inv = 0; HP.hurt = 0; for (let i = 0; i < 300 && !(HP.hurt > 0); i++) { step(1 / 60); draw(); } 'ok'"); console.log('hp after orb', J('HP.hp')); if (!(J('HP.hp') < 50)) errs.push('orb should hurt him');   // v26.7: stop at the first hurt, so a gem picked up on the way can't hide it
  // 0 HP costs a life and refills
  ev("HP.inv = 0; HP.hp = 5; HP.lives = 3; hurtRider(12, riderAt()[0], 100); 'ok'"); const L = J('[HP.hp, HP.lives]'); console.log('life lost', L); if (L[0] !== 100 || L[1] !== 2) errs.push('life loss');
  ev("HP.inv = 0; HP.hp = 5; HP.lives = 1; hurtRider(12, riderAt()[0], 100); 'ok'"); const G = J('[HP.hp, HP.lives, S.wait > 0]'); console.log('out of lives', G); if (G[1] !== 3 || !G[2]) errs.push('out of lives should restart');
  ev('for (let i = 0; i < 120; i++) step(1 / 60); draw(); "ok"');
  const sc2 = ev("const q2 = sceneFor(E.place, E.tod); [q2.play, q2.glow, q2.fore].map(c => (c.getContext('2d'), c._px)).join(',')");
  console.log('ground canvases drawn on', sc, '->', sc2); if (sc !== sc2) errs.push('the ground changed');
  console.log('errors', errs); process.exit(0);
}, 1500);
