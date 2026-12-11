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
  E(`setRide('mount', 'horse'); setRide('gait', 'trot'); setEnv('kyber', 'lots'); S.playing = true; syncPlay()`); await wait(300);
  E(`window.__ky = []; const _k = kyCv; kyCv = (a, b, c) => { const v = _k(a, b, c); v.__ky = 1; return v; }; const _d = bx.drawImage; bx.drawImage = function (s, x, y) { if (s && s.__ky) window.__ky.push(y); return _d.apply(this, arguments); }`);
  const sample = async () => { E('window.__ky.length = 0'); await wait(60); const a = E('window.__ky.slice()'); return a.length ? Math.min(...a) : null; };
  for (const m of ['horse', 'foot', 'board']) {
    E(`setRide('mount', '${m}'); S.jump = null`); await wait(150);
    const g = await sample(); key('j'); let lo = g, hi = g, top = 0; for (let i = 0; i < 25; i++) { const y = await sample(); top = Math.max(top, E('jumpLift()')); if (y != null) { lo = Math.min(lo, y); hi = Math.max(hi, y); } }
    console.log(m, '| gem y on ground', g, '| gem y range during jump', lo, hi, '| hero jump peak', top);
  }
  E(`HP.hp = 40; KY.list.length = 0; KY.next = null`); await wait(2500); console.log('still collects: hp', E('HP.hp'), '> 40', E('HP.hp') > 40);
  console.log('errors', errs); process.exit(0);
}, 500);
