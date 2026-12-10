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
  const look = q('#g-look'); console.log('look options', look && [...look.options].map(o => o.value + ':' + o.textContent).join(' | '), '| value', look && look.value);
  console.log('sliders', ['hue','bri','sat','earth','con','depth','tint','vig'].map(k => !!q('#g-' + k) && !!q('#o-g-' + k)).join(','));
  console.log('labels', qa('#pane-scene label').map(l => l.textContent.trim()).filter(t => /Hue|Bright|Intens|Brown|Contr|Depth|Ash|Dark|Look/.test(t)).join(' | '));
  console.log('default apoc', E('GR.look'), E('gradeOff()'), '| note', q('.grnote') && q('.grnote').textContent);
  const s = q('#g-bri'); s.value = -40; s.dispatchEvent(new w.Event('input', { bubbles: true }));
  console.log('slider bri ->', E('GR.bri'), 'look', E('GR.look'), 'select', look.value, 'output', q('#o-g-bri').textContent, 'aria', s.getAttribute('aria-valuetext'));
  console.log('saved', w.localStorage.getItem('saddle-grade'));
  look.value = 'classic'; look.dispatchEvent(new w.Event('change', { bubbles: true }));
  console.log('classic off', E('gradeOff()'), 'bri', E('GR.bri'), 'slider', q('#g-bri').value);
  for (const k of ['ash','rust','toxic']) { look.value = k; look.dispatchEvent(new w.Event('change', { bubbles: true })); await wait(60); console.log(k, E('GR.sat'), E('GR.tint'), E('gradeOff()')); }
  q('#g-reset').click(); console.log('reset ->', E('GR.look'), look.value, E('GR.bri'));
  console.log('outfit setLook still works', typeof E('setLook'), E('setLook.length'));
  await wait(400); console.log('frames drawn ok');
  console.log('errors', JSON.stringify(errs)); process.exit(0);
}, 50);
