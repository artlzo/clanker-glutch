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
// v26.11: the Sound board opens on U, lists every event and sound, edits a recipe, saves it, and closes; sfx without audio never throws
setTimeout(async () => {
  const T = w.__T, S = T.S; S.playing = true;
  T.ev("for (const e of SEVS) sfx(e.id, { x: 10 })"); T.ev("sndAmbTick()");
  key('u'); await wait(100);
  const b = q('#sndb'); console.log('open', !!b && !b.hidden, 'paused', !S.playing, 'events', qa('#sb-ev .sb-erow').length, 'sounds', qa('#sb-lib .sb-lrow').length, 'layers', qa('#sb-rec .sb-layer').length);
  if (!b || b.hidden) errs.push('board did not open');
  if (qa('#sb-lib .sb-lrow').length < 70) errs.push('library short');
  qa('#sb-ev .sb-name')[1].click(); await wait(20); console.log('selected', q('#sb-rec h2').textContent);
  q('#sb-q').value = 'latch'; q('#sb-q').dispatchEvent(new w.Event('input')); console.log('search latch', qa('#sb-lib .sb-lrow').length);
  const n0 = qa('#sb-rec .sb-layer').length; q('#sb-lib .sb-add').click(); await wait(20); const n1 = qa('#sb-rec .sb-layer').length; console.log('add layer', n0, '->', n1); if (n1 !== n0 + 1) errs.push('add failed');
  const r = q('#sb-rec .sb-layer input[data-k="p"]'); r.value = '-7'; r.dispatchEvent(new w.Event('input', { bubbles: true })); r.dispatchEvent(new w.Event('change', { bubbles: true }));
  const saved = JSON.parse(w.localStorage.getItem('clank-snd') || '{}'); console.log('saved', Object.keys(saved), 'pitch', saved.shot_shot && saved.shot_shot.L[0].p); if (!saved.shot_shot || saved.shot_shot.L[0].p !== -7) errs.push('not saved');
  q('#sb-rec [data-act="del"]').click(); await wait(10); console.log('del', qa('#sb-rec .sb-layer').length);
  q('#sb-rec [data-act="reset"]').click(); await wait(10); console.log('reset', !JSON.parse(w.localStorage.getItem('clank-snd')).shot_shot);
  qa('#sb-ev .sb-name').find(x => x.textContent.startsWith('Gulch')).click(); await wait(10); console.log('amb', q('#sb-rec h2').textContent, q('#sb-rec .sb-big').textContent);
  q('#sb-fight').click(); q('#sb-mute').click(); console.log('muted', q('#sb-mute').textContent); q('#sb-mute').click();
  key('Escape'); await wait(20); console.log('esc closes', b.hidden, 'resumed', S.playing); if (!b.hidden) errs.push('esc');
  q('#h-gal').click(); await wait(200); q('#g-snd').click(); await wait(50); console.log('gallery Sounds opens', !b.hidden, 'gallery shut', q('#gallery').hidden); key('Escape');
  console.log('errors', errs); process.exit(0);
}, 1500);
