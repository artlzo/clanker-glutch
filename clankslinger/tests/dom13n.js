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
const key = k => d.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
const wait = ms => new Promise(r => setTimeout(r, ms));
setTimeout(async () => {
  console.log('game class', d.body.classList.contains('game'), 'hud hidden', q('#hud').hidden, 'hud buttons', qa('#hud .rb').map(b => b.id + (b.hidden ? '(h)' : '')).join(' '));
  console.log('fire label', q('#h-fire span').textContent, '| notes items', qa('#pane-notes li').length, '| notes tab hidden', q('#t-notes').hidden);
  q('#h-gear').click(); await wait(100);
  console.log('menu open', d.body.classList.contains('menu'), 'paused', q('#play').textContent, 'dialog', q('#rpanel').getAttribute('role'), 'loadout rows', qa('#loadout dt').length, 'focus', d.activeElement && d.activeElement.id);
  q('#t-keys').click(); console.log('keys pane hidden', q('#pane-keys').hidden, 'keys', qa('.keyl dt').length);
  q('#t-notes').click(); console.log('notes pane hidden', q('#pane-notes').hidden);
  key('Escape'); await wait(100); console.log('after Esc menu', d.body.classList.contains('menu'), 'play', q('#play').textContent);
  q('#h-swap').click(); console.log('swap ->', JSON.parse(w.localStorage.getItem('saddle-ride')).wpn, 'toast', q('#toast').textContent);
  q('#h-drones').click(); q('#h-drones').click(); q('#h-drones').click(); q('#h-drones').click(); console.log('drones ->', JSON.parse(w.localStorage.getItem('saddle-env')).drones, q('#h-drones').getAttribute('aria-pressed'));
  q('#h-rig').click(); console.log('rig ->', JSON.parse(w.localStorage.getItem('saddle-ride')).rig, 'gun btn hidden', q('#h-gun').hidden, q('#h-gun span').textContent, 'rear hidden', q('#h-rear').hidden);
  for (let i = 0; i < 4; i++) { q('#h-gun').click(); await wait(900); q('#h-fire').click(); await wait(900); }
  q('#h-zoom').click(); console.log('zoom pressed', q('#h-zoom').getAttribute('aria-pressed'));
  q('#h-build').click(); await wait(200); console.log('build: shuffle shown', !q('#h-shuffle').hidden, 'swap hidden', q('#h-swap').hidden, 'bpanel hidden', q('#bpanel').hidden, 'build label', q('#h-build span').textContent);
  q('#h-shuffle').click(); q('#h-fire').click(); await wait(600);
  q('#h-pause').click(); console.log('menu in build', d.body.classList.contains('menu')); q('#resume').click();
  q('#h-build').click(); await wait(100);
  q('#h-gear').click(); q('#t-keys').click(); change('#ui-lay', 'page'); await wait(100);
  console.log('page layout: game', d.body.classList.contains('game'), 'menu', d.body.classList.contains('menu'), 'hud hidden', q('#hud').hidden, 'm-game hidden', q('#m-game').hidden, 'notes tab hidden', q('#t-notes').hidden, 'saved', w.localStorage.getItem('saddle-ui'));
  key('Escape'); console.log('Esc in page opens menu?', d.body.classList.contains('menu'));
  q('#m-game').click(); console.log('back to game', d.body.classList.contains('game'));
  { const pn=q('#pane-notes'); console.log('notes img', !!pn.querySelector('img.notes-shot'), (pn.querySelector('img')?.src||'').slice(0,30), 'li', pn.querySelectorAll('li').length, 'first', pn.querySelector('li').textContent.slice(0,40)); }
  console.log('screen draws', q('#screen')._px, 'errors', errs); process.exit(0);
}, 400);
