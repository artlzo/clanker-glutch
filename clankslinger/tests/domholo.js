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
  const T = w.__T; q('#h-gal').click(); await wait(400);
  const C = T.ev('GAL.cards.filter(c => c.holo)'); console.log('holo cards', C.length, 'size', C[0] && C[0].cv.width + 'x' + C[0].cv.height, 'style', C[0] && C[0].cv.style.width);
  const c0 = C[0]; const p0 = c0.cv._px; c0.cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: c0.cv.width * 2, height: c0.cv.height * 2 });
  T.ev('GAL.vis.add(' + c0.i + ')');
  c0.cv.dispatchEvent(new w.MouseEvent('pointermove', { clientX: 20, clientY: 30, bubbles: true })); console.log('target', c0.tx.toFixed(1), c0.ty.toFixed(1));
  await wait(800); console.log('eased to', c0.dx.toFixed(1), c0.dy.toFixed(1), 'redraws', c0.cv._px - p0);
  const p1 = c0.cv._px; await wait(400); console.log('idle redraws', c0.cv._px - p1);
  c0.cv.dispatchEvent(new w.MouseEvent('pointerleave', {})); await wait(800); console.log('back', c0.dx.toFixed(2), c0.dy.toFixed(2));
  console.log('drawn all', C.every(c => c.drawn), 'kinds', T.ev('[...HOLOC.keys()].length'));
  key('Escape'); await wait(100); console.log('closed', q('#gallery').hidden);
  console.log('errors', JSON.stringify(errs)); process.exit(0); }, 1500);
