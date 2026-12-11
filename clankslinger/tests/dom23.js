const { JSDOM } = require('jsdom'); const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/<link[^>]*>/g, '').replace(/\}<\/script>\s*<\/body>/, 'window.__T = { ev: s => eval(s) };\n}</script></body>');
const errs = []; const pre = process.argv[3] ? JSON.parse(process.argv[3]) : {};
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
  beforeParse(w) {
    w.matchMedia = () => ({ matches: false }); w.ResizeObserver = class { observe() {} };
    for (const k in pre) w.localStorage.setItem(k, pre[k]);
    const bad = (n, ...a) => { throw new Error('STRICT ' + n + ' ' + JSON.stringify(a)); };
    const dim = (n, a, b) => { const A = Math.trunc(Number(a)) || 0, B = Math.trunc(Number(b)) || 0; if (!A || !B) bad(n, a, b); return [Math.abs(A), Math.abs(B)]; };
    w.HTMLCanvasElement.prototype.getContext = function () { const c = this; c._px = c._px || 0; const base = { imageSmoothingEnabled: true, globalAlpha: 1, fillStyle: '#000', globalCompositeOperation: 'source-over',
      createImageData: (a, b) => { const [A, B] = dim('createImageData', a, b); return { width: A, height: B, data: new Uint8ClampedArray(A * B * 4) }; },
      getImageData: (x, y, a, b) => { const [A, B] = dim('getImageData', a, b); return { width: A, height: B, data: new Uint8ClampedArray(A * B * 4) }; },
      putImageData(id) { if (!id || !id.data) bad('putImageData', id); c._px++; }, clearRect() {}, fillRect() {},
      drawImage(src) { if (!src || !(src.width > 0 && src.height > 0)) bad('drawImage', src && src.tagName, src && src.width, src && src.height); c._px++; } };
      return new Proxy(base, { get(t, k) { if (k in t || typeof k === 'symbol') return t[k]; return bad('missing ctx member', k); }, set(t, k, v) { t[k] = v; return true; } }); };
    w.addEventListener('error', e => errs.push(String(e.error && e.error.stack || e.message)));
  } });
const w = dom.window, d = w.document, q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
const key = (k, t) => (t || d.body).dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
const wait = ms => new Promise(r => setTimeout(r, ms));
setTimeout(async () => {
  const E = s => w.__T.ev(s);
  // the stallion in every gait, with C cycling to it
  E(`setRide('coat', 'palomino')`); key('c'); await wait(60); console.log('C key coat', E('RD.coat'), '| now', q('#now').textContent);
  for (const g of ['walk', 'trot', 'gallop']) { E(`setRide('gait', '${g}')`); let px0 = E('frameCache.size'); await wait(400); console.log('cyborg', g, 'frames drawn', E('frameCache.size') - px0 >= 0); }
  // jump on horseback with J
  E(`setRide('gait', 'gallop')`); E('S.jump = null; S.rear = null'); key('j'); let top = 0, poses = new Set(), x0 = E('S.x');
  for (let i = 0; i < 40; i++) { await wait(30); top = Math.max(top, E('jumpLift()')); const p = E('S.jump ? actPose(basePose(S.v)).jump : null'); if (p !== null) poses.add(p); }
  console.log('horse jump | peak lift', top, '| poses', [...poses].sort().join(','), '| moved', E('S.x') > x0, '| over', E('S.jump === null'));
  key('j'); await wait(60); key('r'); console.log('rear blocked mid-jump', E('S.rear === null'), '| jumping', !!E('S.jump')); await wait(1000);
  E('rearUp()'); await wait(60); E('jump()'); console.log('jump blocked mid-rear', E('S.jump === null')); E('S.rear = null');
  // Jump button
  console.log('bar button', !!q('#jump'), 'hidden', q('#jump').hidden); q('#jump').click(); await wait(60); console.log('bar button jumps', !!E('S.jump')); await wait(1000);
  // rig: no jump, buttons hidden
  E(`setRide('rig', 'buck')`); await wait(60); E('jump()'); console.log('rig: jump', !!E('S.jump'), '| bar hidden', q('#jump').hidden, '| hud hidden', q('#h-jump').hidden); E(`setRide('rig', 'saddle')`); await wait(60);
  // on foot
  E(`setRide('mount', 'foot')`); await wait(60); console.log('on foot', E('onFoot()'), '| hud jump shown', !q('#h-jump').hidden);
  q('#h-jump').click(); top = 0; for (let i = 0; i < 30; i++) { await wait(30); top = Math.max(top, E('jumpLift()')); } console.log('foot jump peak', top, '| over', E('S.jump === null'));
  E(`setRide('mount', 'horse')`); await wait(60);
  // fire while jumping
  key('j'); E('fire()'); await wait(900); console.log('fire mid-jump ok, fire done', E('S.fire === null'));
  // night glow keeps K
  E(`setEnv('tod', 'night')`); key('j'); await wait(500); E(`setEnv('tod', 'day')`);
  // gallery
  E('galOpen()'); await wait(300); const cards = qa('figcaption b').map(b => b.textContent).filter(t => /Cyborg/.test(t)); console.log('gallery cyborg cards', cards.length);
  for (const m of ['walk', 'trot', 'gallop', 'breathe']) { E(`GAL.motion = '${m}'; galFill(false)`); await wait(250); } E('galClose()');
  console.log('keys list has J', /Jump/.test(q('#pane-keys').textContent));
  console.log('errors', JSON.stringify(errs));
  process.exit(0);
}, 400);
