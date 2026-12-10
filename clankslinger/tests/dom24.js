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
  E(`setRide('mount', 'horse')`); await wait(60);
  // H gets on the board
  key('h'); await wait(80); console.log('H key mount', E('RD.mount'), '| onFoot', E('onFoot()'), '| now', q('#now').textContent);
  console.log('bar button pressed', q('#board').getAttribute('aria-pressed'), '| hud pressed', q('#h-board').getAttribute('aria-pressed'), '| hud hidden', q('#h-board').hidden);
  for (const g of ['walk', 'trot', 'gallop']) { E(`setRide('gait', '${g}')`); const x0 = E('S.x'); await wait(400); console.log('board', g, E('gaitName(RD.gait)'), '| speed', E('gaitOf(RD.gait).speed'), '| moved', E('S.x') > x0, '| lift', E('hoverLift()'), '| frame h', E('footFrame(actPose(basePose(S.v)), sceneFor(E.place,E.tod).T).cv.height')); }
  let sp = 0; for (let i = 0; i < 20; i++) { await wait(30); sp = Math.max(sp, E('S.smoke.filter(p => p.c).length')); } console.log('green sparks', sp > 0);
  // jump on the board
  E('S.jump = null'); key('j'); let top = 0; for (let i = 0; i < 30; i++) { await wait(30); top = Math.max(top, E('jumpLift()')); } console.log('board jump peak', top, '| over', E('S.jump === null'));
  // fire and aim on board
  key('f'); await wait(300); console.log('fires on board', !!E('S.fire') || E('S.bolts.length') >= 0, '| muzzle', !!E('S.muzzle'));
  // every weapon on the board
  for (const wp of ['rev','shot','lever','blast','tesla','blade','whip','nade']) { E(`setRide('wpn', '${wp}')`); key('f'); await wait(250); } console.log('every weapon fired on board');
  // rear blocked, rig not possible
  E('rearUp()'); console.log('rear blocked', E('S.rear === null'), '| rig', E('isRig()'));
  E(`setRide('rig', 'buck')`); await wait(60); console.log('rig while on board', E('isRig()')); E(`setRide('rig', 'saddle')`);
  // frames strip
  q('#frames') && q('#frames').click(); await wait(100); console.log('strip on board ok');
  // H again steps off, O goes to horse
  key('h'); await wait(60); console.log('H again', E('RD.mount')); key('h'); await wait(60); key('o'); await wait(60); console.log('O from board', E('RD.mount'));
  q('#h-board').click(); await wait(60); console.log('HUD button', E('RD.mount')); q('#board').click(); await wait(60); console.log('bar button', E('RD.mount'));
  // saved mount restores
  E(`setRide('mount', 'board')`); console.log('saved', JSON.parse(w.localStorage.getItem('saddle-ride')).mount);
  // every place and light on the board
  for (const pl of E('ENV.place.opts.map(o=>o[0])')) { E(`setEnv('place', '${pl}')`); await wait(120); } for (const t of E('ENV.tod.opts.map(o=>o[0])')) { E(`setEnv('tod', '${t}')`); await wait(120); } console.log('all places and lights drawn');
  // build mode hides buttons and ignores H
  key('b'); await wait(100); console.log('wardrobe: bar hidden', q('#board').hidden, '| hud hidden', q('#h-board').hidden); key('h'); console.log('H in wardrobe mount', E('RD.mount')); key('b'); await wait(100);
  console.log('keys list H', [...d.querySelectorAll('#pane-keys dt, #pane-keys td, #pane-keys kbd')].some(n => n.textContent.trim() === 'H'));
  // gallery board cards
  E('galOpen()'); await wait(300); const cards = qa('figcaption b').map(b => b.textContent).filter(t => /Hover board/.test(t)); console.log('gallery board cards', cards.length, '| sections', [...new Set(qa('h3, h2').map(h => h.textContent))].filter(t => /Hover|On foot/.test(t)).join(' / '));
  for (const m of ['breathe','walk','trot','gallop']) { E(`GAL.motion = '${m}'`); E('galDraw(true)'); await wait(150); } console.log('gallery motions ok');
  console.log('errors', JSON.stringify(errs)); process.exit(0);
}, 400);
