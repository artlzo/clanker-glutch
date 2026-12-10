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
const w = dom.window, d = w.document, q = s => d.querySelector(s);
const change = (s, v) => { const e = q(s); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
const key = k => d.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
const wait = ms => new Promise(r => setTimeout(r, ms));
setTimeout(async () => {
  const sel = d.querySelector('select[id*=rig]'); console.log('rig select', sel && sel.id, sel && [...sel.options].map(o => o.value).join(','));
  for (const r of ['buck', 'iron', 'rocket']) {
    change('#' + sel.id, r); await wait(200);
    console.log(r, 'gfire', q('#gfire').hidden, q('#gfire').textContent, 'rear hidden', q('#rear').hidden, 'now', q('#now').textContent);
    q('#gfire').click(); await wait(1500); key('v'); await wait(1500);
  }
  key('m'); await wait(300); console.log('after M', JSON.parse(w.localStorage.getItem('saddle-ride')).rig);
  change('#r-wpn', 'nade'); q('#fire').click(); await wait(1200);
  change('#' + sel.id, 'saddle'); await wait(300); console.log('saddle gfire hidden', q('#gfire').hidden, 'rear hidden', q('#rear').hidden);
  console.log('screen draws', q('#screen')._px, 'errors', errs); process.exit(0);
}, 400);
