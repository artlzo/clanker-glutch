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
  const T = w.__T, S = T.S; S.playing = true; const ev = T.ev, vis = id => !q('#' + id).hidden;
  key('o'); await wait(400);
  console.log('mount', ev('RD.mount'), 'foot btn', q('#h-foot span').textContent, q('#h-foot').getAttribute('aria-pressed'), 'pace shown', vis('h-pace'), 'rear shown', vis('h-rear'), 'rig shown', vis('h-rig'));
  console.log('gait opts', [...q('#r-gait').options].map(o => o.textContent).join('/'), 'label', q('#r-gait').closest('label').querySelector('span').textContent, 'mount select', q('#r-mount').value);
  for (const k of ['1', '2', '3']) { key(k); await wait(250); console.log('key', k, ev('RD.gait'), q('#h-pace span').textContent, 'x moving', S.x > 0, 'tgt', JSON.stringify(S.tgt)); }
  q('#h-fire').click(); await wait(500); console.log('fired on foot: bolts or smoke', S.bolts.length + S.smoke.length > 0, 'muzzle', JSON.stringify(S.muzzle));
  q('#h-pace').click(); await wait(100); console.log('pace click ->', ev('RD.gait'));
  key('r'); await wait(100); console.log('rear on foot blocked', !S.rear);
  key('m'); await wait(200); console.log('rig while on foot', ev('RD.rig'), 'isRig', ev('isRig()'), 'gun btn shown', vis('h-gun'));
  key('m'); key('m'); key('m'); await wait(100);
  console.log('saved', w.localStorage.getItem('saddle-ride'));
  q('#h-foot').click(); await wait(300); console.log('back on horse', ev('RD.mount'), q('#h-foot span').textContent, 'pace hidden', !vis('h-pace'), 'gait opts', [...q('#r-gait').options].map(o => o.textContent).join('/'));
  const ms = q('#r-mount'); ms.value = 'foot'; ms.dispatchEvent(new w.Event('change')); await wait(200); console.log('select to foot', ev('RD.mount'), 'now', q('#now').textContent);
  // gallery
  q('#h-gal').click(); await wait(400);
  const secs = [...q('#g-sec').options].map(o => o.textContent); console.log('sections', secs.length, secs.join('|'));
  console.log('prop cards', qa('#gallery h3').filter(h => h.textContent.startsWith('Props')).length, 'cards', qa('.gcard').length, 'drawn', qa('.gcard canvas').filter(c => c._px > 0).length);
  const gm = q('#g-mot'); gm.value = 'trot'; gm.dispatchEvent(new w.Event('change')); await wait(300);
  const gs = q('#g-sec'); gs.value = String(secs.length - 1); gs.dispatchEvent(new w.Event('change')); await wait(100);
  console.log('shuffle btn', q('#g-shuf').className, q('#g-shuf').textContent, 'close', q('#g-close').textContent, 'labels', qa('.ghead .gf span').map(s => s.textContent).join('/'));
  key('Escape'); await wait(100);
  console.log('errors', errs); process.exit(0);
}, 1500);
