const { JSDOM } = require('jsdom'); const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/<link[^>]*>/g, '').replace(/\}<\/script>\s*<\/body>/, 'window.__T = { get S() { return S; }, get B() { return B; } };\n}</script></body>');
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
const change = (s, v) => { const e = q(s); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const key = k => d.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
const menu = () => d.body.classList.contains('menu'), pz = () => !q('#pausem').hidden, playing = () => q('#play').textContent;

const tl = () => !q('#titlem').hidden, T = () => w.__T;
setTimeout(async () => {
  console.log('on load: title shown', tl(), 'body.title', d.body.classList.contains('title'), 'focus', d.activeElement.id, 'logo', q('#tl-logo').style.width, q('#tl-logo').style.height, 'buttons', qa('#titlem button span').map(s => s.textContent).join('|'), 'playing', playing());
  key('f'); key('o'); key('p'); await wait(60); console.log('game keys wait while the title is up: fire', !!(T() && T().S.fire), 'title', tl());
  d.activeElement.blur && d.activeElement.blur(); key('Tab'); await wait(20); console.log('Tab ->', d.activeElement.id); key('ArrowRight'); await wait(20); console.log('ArrowRight ->', d.activeElement.id); key('ArrowLeft'); key('ArrowLeft'); await wait(20); console.log('ArrowLeft x2 ->', d.activeElement.id);
  d.activeElement.blur(); key('Enter'); await wait(60); console.log('Enter -> title hidden', !tl(), 'body.title', d.body.classList.contains('title'), 'playing', playing(), 'mode', T().B.mode);
  key('f'); await wait(60); console.log('then F fires', !!T().S.fire);
  key('Escape'); await wait(60); console.log('Esc -> pause', pz()); q('#pz-title').click(); await wait(60); console.log('pause Title screen -> title', tl(), 'pause hidden', !pz(), 'focus', d.activeElement.id);
  q('#tl-ward').click(); await wait(60); console.log('Wardrobe -> title hidden', !tl(), 'mode', T().B.mode);
  q('#h-pause').click(); await wait(40); q('#pz-title').click(); await wait(40); console.log('title again', tl(), 'mode still', T().B.mode);
  q('#tl-ride').click(); await wait(60); console.log('Ride -> mode', T().B.mode, 'title', tl(), 'playing', playing());
  q('#h-pause').click(); await wait(40); q('#pz-title').click(); await wait(40); q('#tl-gal').click(); await wait(80); console.log('Gallery -> gallery shown', !q('#gallery').hidden, 'title', tl());
  key('Escape'); await wait(60); q('#h-pause').click(); await wait(40); q('#pz-title').click(); await wait(40); q('#tl-set').click(); await wait(60); console.log('Settings -> menu', menu(), 'title', tl());
  key('Escape'); await wait(60); q('#h-pause').click(); await wait(40); q('#pz-title').click(); await wait(40);
  q('.tl-wrap').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await wait(60); console.log('tap on the backdrop rides', !tl(), playing());
  console.log('errors', errs);
  process.exit(0); }, 600);
