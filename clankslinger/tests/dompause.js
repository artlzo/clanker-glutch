const { JSDOM } = require('jsdom'); const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/<link[^>]*>/g, '');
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
setTimeout(async () => {
  console.log('start', playing(), 'pause btn label', q('#h-pause').getAttribute('aria-label'));
  q('#h-pause').click(); await wait(60);
  console.log('pause btn -> pause menu', pz(), 'settings', menu(), 'game', playing(), 'focus', d.activeElement.id, 'sub', q('#pz-sub').textContent, 'options', qa('#pausem button span').map(s => s.textContent).join('|'));
  key('f'); key(' '); await wait(60); console.log('keys while paused do nothing:', playing(), pz());
  q('#pz-settings').click(); await wait(60); console.log('Settings -> settings', menu(), 'pause hidden', !pz(), 'resume label', q('#resume').textContent, 'play', playing());
  key('Escape'); await wait(60); console.log('Esc from settings -> back to pause', pz(), 'settings', menu(), 'play', playing());
  q('#pz-keys').click(); await wait(60); console.log('Controls -> keys pane shown', !q('#pane-keys').hidden, menu());
  q('#resume').click(); await wait(60); console.log('Back -> pause', pz(), menu(), 'resume label', q('#resume').textContent);
  key('Escape'); await wait(60); console.log('Esc on pause -> resumes', !pz(), playing());
  key(' '); await wait(60); console.log('Space -> pause', pz(), playing()); q('#pz-resume').click(); await wait(60); console.log('Resume', !pz(), playing());
  q('#h-gear').click(); await wait(60); console.log('gear -> settings direct', menu(), 'pause', pz()); q('#resume').click(); await wait(60); console.log('resume from gear', !menu(), !pz(), playing());
  q('#h-pause').click(); q('#pz-restart').click(); await wait(60); console.log('restart resumes', !pz(), playing());
  q('#h-pause').click(); q('#pz-ward').click(); await wait(60); console.log('wardrobe -> build', q('#h-build span').textContent, !pz());
  q('#h-pause').click(); await wait(30); console.log('in wardrobe the option reads', q('#pz-ward span').textContent, '| sub', q('#pz-sub').textContent); q('#pz-ward').click(); await wait(30);
  q('#h-pause').click(); q('#pz-gal').click(); await wait(60); console.log('gallery opens', !q('#gallery').hidden, !pz());
  console.log('errors', errs); process.exit(0);
}, 400);
