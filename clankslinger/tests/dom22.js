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
  for (const wp of ['lever', 'tesla', 'blade', 'rev', 'whip']) {
    E(`setRide('wpn', '${wp}')`); await wait(60);
    E('S.fire = null; S.kit = kitNew(); S.bolts = []; fire()');
    let mb = 0, ms = 0, mz = 0, sp = 0, glow = 0; for (let i = 0; i < 70; i++) { await wait(30); mb = Math.max(mb, E('S.bolts.length')); ms = Math.max(ms, E('S.kit.slashes.length')); mz = Math.max(mz, E('S.kit.zaps.length')); sp = Math.max(sp, E('S.kit.sparks.length')); glow = Math.max(glow, E('S.glow')); }
    console.log(wp, '| label', q('#fire').textContent, '| hud', E('MNAME[RD.wpn]'), '| bolts', mb, 'slashes', ms, 'zaps', mz, 'sparks', sp, 'glow', glow > 0, '| fire done', E('S.fire === null'));
  }
  // swap button cycles through all eight
  E(`setRide('wpn', 'rev')`); const seen = []; for (let i = 0; i < 8; i++) { q('#h-swap').click(); seen.push(E('RD.wpn')); } console.log('swap cycle', seen.join(' '));
  // on foot
  q('#h-foot') && q('#h-foot').click(); await wait(60); console.log('on foot', E('onFoot()'));
  for (const wp of ['tesla', 'blade', 'lever']) { E(`setRide('wpn', '${wp}')`); E('S.fire = null; S.kit = kitNew(); fire()'); let ms = 0, mz = 0, mb = 0; for (let i = 0; i < 60; i++) { await wait(30); ms = Math.max(ms, E('S.kit.slashes.length')); mz = Math.max(mz, E('S.kit.zaps.length')); mb = Math.max(mb, E('S.bolts.length')); } console.log('foot', wp, 'slashes', ms, 'zaps', mz, 'bolts', mb); }
  // wardrobe
  E("setMode('build')"); await wait(60);
  for (const wp of ['tesla', 'blade', 'lever']) { E(`setLook('gun', '${wp}')`); E('B.fire = null; B.kit = kitNew(); bFire()'); let ms = 0, mz = 0, sm = 0; for (let i = 0; i < 60; i++) { await wait(30); ms = Math.max(ms, E('B.kit.slashes.length')); mz = Math.max(mz, E('B.kit.zaps.length')); sm = Math.max(sm, E('B.smoke.length')); } console.log('wardrobe', wp, 'slashes', ms, 'zaps', mz, 'smoke', sm, '| now', q('#now').textContent); }
  console.log('wardrobe weapon list', [...d.querySelectorAll('#b-gun option, [data-k="gun"] option')].map(o => o.textContent).join(', ') || E("SLOT.gun.kinds.map(k => k[1]).join(', ')"));
  console.log('gallery weapons', E('WKEYS.join(" ")'));
  console.log('errors', JSON.stringify(errs));
  process.exit(0);
}, 400);
