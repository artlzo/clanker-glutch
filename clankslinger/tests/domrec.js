// v26.5: the gallery's Save menu. Every card has a Save button; the menu saves a frame PNG, a sprite sheet with its JSON, and a video where the browser can record one.
const { JSDOM } = require('jsdom'); const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/<link[^>]*>/g, '').replace(/\}<\/script>\s*<\/body>/, 'window.__T = { S, GAL, GREC, ev: s => eval(s) };\n}</script></body>');
const errs = [], dl = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
  beforeParse(w) {
    w.matchMedia = () => ({ matches: false }); w.ResizeObserver = class { observe() {} };
    const bad = (n, ...a) => { throw new Error('STRICT ' + n + ' ' + JSON.stringify(a)); };
    const dim = (n, a, b) => { const A = Math.trunc(Number(a)) || 0, B = Math.trunc(Number(b)) || 0; if (!A || !B) bad(n, a, b); return [Math.abs(A), Math.abs(B)]; };
    w.HTMLCanvasElement.prototype.getContext = function () { const c = this; c._px = c._px || 0; c._big = c._big || []; const base = { imageSmoothingEnabled: true, globalAlpha: 1, fillStyle: '#000', globalCompositeOperation: 'source-over',
      createImageData: (a, b) => { const [A, B] = dim('createImageData', a, b); return { width: A, height: B, data: new Uint8ClampedArray(A * B * 4) }; },
      getImageData: (x, y, a, b) => { const [A, B] = dim('getImageData', a, b); return { width: A, height: B, data: new Uint8ClampedArray(A * B * 4) }; },
      putImageData(id) { if (!id || !id.data) bad('putImageData', id); c._px++; }, clearRect() {}, fillRect() {},
      drawImage(src, ...a) { if (!src || !(src.width > 0 && src.height > 0)) bad('drawImage', src && src.tagName, src && src.width, src && src.height);
        if (a.length === 8 && a[6] !== a[2]) { if (this.imageSmoothingEnabled !== false) bad('smoothing on while scaling'); c._big.push(a[6] / a[2]); } c._px++; } };
      return new Proxy(base, { get(t, k) { if (k in t || typeof k === 'symbol') return t[k]; return bad('missing ctx member', k); }, set(t, k, v) { t[k] = v; return true; } }); };
    w.HTMLCanvasElement.prototype.toBlob = function (cb, type) { const cv = this; setTimeout(() => cb(Object.assign(new w.Blob(['x'], { type }), { _w: cv.width, _h: cv.height })), 0); };
    w.URL.createObjectURL = b => { w.__last = b; return 'blob:x'; }; w.URL.revokeObjectURL = () => {};
    w.HTMLAnchorElement.prototype.click = function () { dl.push({ name: this.download, w: w.__last && w.__last._w, h: w.__last && w.__last._h, type: w.__last && w.__last.type, blob: w.__last }); };
    w.addEventListener('error', e => errs.push(String(e.error && e.error.stack || e.message)));
  } });
const w = dom.window, d = w.document, q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms)), key = (k, t) => (t || d.body).dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
const txt = b => new Promise(r => { const f = new w.FileReader(); f.onload = () => r(f.result); f.readAsText(b); });
const pick = (btn, k) => { btn.click(); const b = q(`#g-rec button[data-k="${k}"]`); b.click(); };
setTimeout(async () => {
  const T = w.__T;
  q('#h-gal').click(); await wait(300);
  const cards = qa('.gcard'), saves = qa('.gcard .gsave'); console.log('cards', cards.length, 'save buttons', saves.length);
  if (!cards.length || saves.length !== cards.length) errs.push('every card needs a Save button');
  const mot = q('#g-mot'); mot.value = 'gallop'; mot.dispatchEvent(new w.Event('change')); await wait(100);
  const L = T.GAL.tod, rider = qa('.gcard .gsave')[0]; rider.click(); const menu = q('#g-rec');
  console.log('menu open', !menu.hidden, 'head', q('#g-rec-h').textContent, 'focus in menu', menu.contains(d.activeElement));
  if (menu.hidden) errs.push('menu did not open');
  key('Escape', d.activeElement); console.log('esc closes menu only', menu.hidden, 'gallery still open', !q('#gallery').hidden, 'focus back', d.activeElement === rider);
  if (!menu.hidden || q('#gallery').hidden) errs.push('Esc should close the menu and keep the gallery');
  pick(rider, 'png'); await wait(50);
  pick(rider, 'sheet'); await wait(50);
  console.log('downloads', JSON.stringify(dl.map(x => [x.name, x.w, x.h])));
  const png = dl.find(x => x.name.endsWith('-gallop-' + L + '.png')), sh = dl.find(x => /-sheet\.png$/.test(x.name)), js = dl.find(x => /-sheet\.json$/.test(x.name));
  if (!png || !/^clankslinger-[a-z0-9-]+-gallop-[a-z]+\.png$/.test(png.name)) errs.push('frame png name'); if (!sh || !js) errs.push('sheet png + json');
  const C = T.GAL.cards.find(c => c.i === 0);
  if (png && (png.w !== C.cv.width * 8 || png.h !== C.cv.height * 8)) errs.push('png not 8x the card');
  if (js) { const meta = JSON.parse(await txt(js.blob)); console.log('json', JSON.stringify(meta)); if (sh.w !== meta.frameWidth * meta.columns || sh.h !== meta.frameHeight * meta.rows || meta.columns * meta.rows < meta.frames ||   /* v26.9: square cards are bigger, so a long sheet wraps into rows */ meta.frames !== C.m.n || meta.frameWidth !== C.cv.width * 8) errs.push('sheet size vs json'); }
  // clanker card at 4x, breathe sheet = 8 frames
  const sc = q('#g-scale'); sc.value = '4'; sc.dispatchEvent(new w.Event('change'));
  const ci = T.GAL.deck.findIndex(x => x.sec === 'Clankers'), cb = q(`.gsave[data-i="${ci}"]`); dl.length = 0; pick(cb, 'sheet'); await wait(50);
  const cj = dl.find(x => /json$/.test(x.name)); const cm = cj && JSON.parse(await txt(cj.blob)); console.log('clanker', dl.map(x => x.name).join(' '), cm && cm.frames, cm && cm.scale);
  const cf = cm && T.ev(`(() => { const d = GAL.deck[${ci}], k = Object.keys(CLANKS).find(k => CLANKS[k].name === d.title); return pupFrames(k, GCKMOT.has(GAL.motion) ? GAL.motion : GAL.motion === 'breathe' ? 'idle' : 'walk').length; })()`);   // v26.7: clankers follow the Motion pick
  if (!cm || cm.frames !== cf || cm.scale !== 4 || !cj.name.endsWith('-' + T.GAL.motion + '-' + L + '-sheet.json')) errs.push('clanker sheet');
  // holo card: png + tilt sheet
  const hi = T.GAL.deck.findIndex(x => x.holo), hb = q(`.gsave[data-i="${hi}"]`); dl.length = 0; pick(hb, 'png'); pick(hb, 'sheet'); await wait(50);
  console.log('holo', dl.map(x => x.name).join(' ')); if (dl.length !== 3 || !dl.every(x => /-tilt-/.test(x.name))) errs.push('holo saves');
  // video: jsdom has no MediaRecorder, so both video items are off
  hb.click(); const v = [...qa('#g-rec button')].filter(b => /Video/.test(b.textContent)); console.log('video items', v.map(b => b.textContent + (b.disabled ? ' [off]' : '')).join(' | '));
  if (!v.every(b => b.disabled)) errs.push('video should be off without MediaRecorder'); key('Escape', d.activeElement);
  // with a fake MediaRecorder, a webm records and downloads
  let stopped = 0; w.HTMLCanvasElement.prototype.captureStream = () => ({ getTracks: () => [{ stop() { stopped++; } }] });
  w.MediaRecorder = class { static isTypeSupported(t) { return /webm/.test(t); } constructor(st, o) { this.o = o; } start() {} stop() { this.ondataavailable({ data: new w.Blob(['v']) }); this.onstop(); } };
  dl.length = 0; pick(rider, 'webm'); console.log('rec on', !!T.GREC.rec, rider.textContent.trim()); await wait(4600);
  console.log('video', dl.map(x => x.name + ' ' + x.type).join(' '), 'track stopped', stopped, 'rec off', !T.GREC.rec);
  if (!dl.some(x => x.name.endsWith('-gallop-' + L + '.webm')) || T.GREC.rec) errs.push('webm');
  // gameplay untouched: game still paused while the gallery is up, and the art scale never smoothed
  console.log('paused', !T.S.playing); q('#g-close').click();
  console.log('errors', errs); process.exit(0);
}, 1500);
