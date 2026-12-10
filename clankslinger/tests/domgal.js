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
  const T = w.__T, S = T.S; S.playing = true;
  q('#h-gal').click(); await wait(300);
  const g = q('#gallery'); console.log('open', !!g && !g.hidden, 'cards', qa('.gcard').length, 'sections', qa('#gallery h3').map(h => h.textContent).join('|'), 'paused', !S.playing, 'focus', d.activeElement && d.activeElement.id);
  const ctx0 = qa('.gcard canvas').filter(c => c._px > 0).length; console.log('cards drawn', ctx0, 'of', qa('.gcard canvas').length, 'w', qa('.gcard canvas')[0].style.width);
  const sel = q('#g-mot'); sel.value = 'gallop'; sel.dispatchEvent(new w.Event('change')); const st = q('#g-tod'); st.value = 'night'; st.dispatchEvent(new w.Event('change')); await wait(300);
  console.log('tod attr', g.dataset.tod, 'cards', qa('.gcard').length);
  q('#g-shuf').click(); await wait(100);
  key(' '); console.log('space while open leaves ride paused', !S.playing);
  key('Escape'); await wait(50); console.log('esc closes', g.hidden, 'menu', d.body.classList.contains('menu'), 'resumed', S.playing);
  key('a'); await wait(100); console.log('a opens', !g.hidden); q('#g-close').click(); await wait(50); console.log('close', g.hidden);
  q('#m-gal').click(); await wait(50); console.log('m-gal opens', !g.hidden); key('Escape');
  console.log('hudm', d.body.classList.contains('hudm'));
  console.log('errors', errs); process.exit(0);
}, 1500);
