const { JSDOM } = require('jsdom'); const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/<link[^>]*>/g, '').replace(/\}<\/script>\s*<\/body>/, 'window.__T = { get AIM() { return AIM; }, DR, S, aimOn, armAim, ev: s => eval(s) };\n}</script></body>');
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
  const cv = q('#screen'); cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: 768, height: 432, right: 768, bottom: 432 });
  const P = (type, x, y) => { const e = new w.MouseEvent(type, { clientX: x, clientY: y, bubbles: true }); Object.defineProperty(e, 'pointerType', { value: 'mouse' }); cv.dispatchEvent(e); };
  const ev = () => w.__T.ev('[AIM.pt && AIM.pt.map(Math.round), aimOn(), AIM.pt ? Math.round(armAim()) : null, DR.list.length, S.view && S.view.join(",")]');
  P('pointermove', 700, 60); console.log('move up-right', JSON.stringify(ev()));
  P('pointermove', 40, 60); console.log('move up-left (behind)', JSON.stringify(ev()));
  P('pointermove', 384, 420); console.log('move straight down', JSON.stringify(ev()));
  const b0 = w.__T.ev('S.bolts ? S.bolts.length : -1'); P('pointerdown', 700, 200); let mx = 0, dir = ''; for (let i = 0; i < 40; i++) { await wait(30); const bs = w.__T.ev('S.bolts'); if (bs.length > mx) { mx = bs.length; dir = bs.map(b => Math.round(b.vx) + ',' + Math.round(b.vy)).join(' '); } } console.log('bolts seen', mx, 'velocities', dir);
  console.log('click fires: bolts', b0, '->', w.__T.ev('S.bolts ? S.bolts.length : -1'), 'aim', JSON.stringify(ev()));
  for (const [x, y, nm] of [[30, 120, 'behind'], [384, 10, 'overhead'], [560, 400, 'down-forward']]) { await wait(900); P('pointerdown', x, y); let v = ''; for (let i = 0; i < 40 && !v; i++) { await wait(30); const bs = w.__T.ev('S.bolts'); if (bs.length) v = Math.round(bs[0].vx) + ',' + Math.round(bs[0].vy); } console.log('shot', nm, 'arm', w.__T.ev('Math.round(armAim())'), 'bolt v', v); }
  const p0 = w.__T.ev('AIM.pt.slice()'); key('ArrowLeft'); key('ArrowUp'); const e1 = new w.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }); d.body.dispatchEvent(e1);
  console.log('arrows nudge', JSON.stringify(p0.map(Math.round)), '->', JSON.stringify(w.__T.ev('AIM.pt').map(Math.round)));
  // drones on onslaught for a while: none attack, none get shot down
  const sel = q('#e-drones'); sel.value = 'onslaught'; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
  for (let i = 0; i < 30; i++) { q('#h-fire').click(); await wait(150); }
  console.log('drones after 30 shots', w.__T.ev('DR.list.length'), 'dead', w.__T.ev('DR.list.filter(x => x.dead || x.hp <= 0 || x.fall).length'), 'shots/beams at rider', w.__T.ev('typeof DR.shots === "undefined" ? "none" : DR.shots.length'));
  // close view: aim maps through the view
  q('#h-zoom').click(); await wait(100); P('pointermove', 384, 216); console.log('close view centre', JSON.stringify(ev()));
  // menu
  q('#h-gear').click(); await wait(50);
  console.log('tab labels', qa('#ptabs [role=tab]').map(b => (b.querySelector('svg') ? '◆' : '') + b.textContent + (b.hidden ? '(h)' : '')).join(' | '));
  console.log('titles', qa('.ptitle').map(h => h.textContent + ': ' + h.nextElementSibling.textContent).join(' / '));
  q('#t-ride').focus(); key('ArrowDown', q('#t-ride')); console.log('ArrowDown ->', d.activeElement.id, 'visible', qa('[role=tabpanel]').filter(p => !p.hidden).map(p => p.id));
  key('ArrowUp', d.activeElement); console.log('ArrowUp ->', d.activeElement.id);
  console.log('rows per pane', ['ride', 'horse', 'rider', 'gun', 'scene'].map(k => k + ':' + qa('#pane-' + k + ' .f').length).join(' '));
  console.log('errors', errs); process.exit(0);
}, 400);
