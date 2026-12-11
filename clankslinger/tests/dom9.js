const { JSDOM } = require('jsdom'); const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8').replace(/<link[^>]*>/g, '');
const errs = [];
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://x.test/',
  beforeParse(w) {
    w.matchMedia = () => ({ matches: false }); w.ResizeObserver = class { observe() {} };
    w.localStorage.setItem('saddle-env', JSON.stringify({place:'doom',tod:'dusk',wx:'rain',fid:4}));
    w.HTMLCanvasElement.prototype.getContext = function () { const c = this; c._px = c._px || 0; return { imageSmoothingEnabled: true, globalAlpha: 1, fillStyle: '#000',
      createImageData: (a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }), getImageData: (x, y, a, b) => ({ width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }),
      putImageData() { c._px++; }, clearRect() {}, fillRect() {}, drawImage() { c._px++; } }; };
    w.addEventListener('error', e => errs.push(String(e.error && e.error.stack || e.message)));
  } });
const w = dom.window, d = w.document, q = s => d.querySelector(s);
const change = (s, v) => { const e = q(s); e.value = v; e.dispatchEvent(new w.Event(e.type === 'range' ? 'input' : 'change', { bubbles: true })); };
const key = k => d.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
setTimeout(() => {
  console.log('tabs', [...d.querySelectorAll('[role=tab]')].map(b => b.textContent + (b.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' '));
  console.log('panes visible', [...d.querySelectorAll('.pane')].filter(p => !p.hidden).map(p => p.id).join(','));
  console.log('selects', [...d.querySelectorAll('select')].map(s => s.id + '=' + s.value).join(' '));
  console.log('now', q('#now').textContent, '|', q('#fire').textContent);
  q('#t-gun').click(); console.log('gun tab ->', [...d.querySelectorAll('.pane')].filter(p => !p.hidden).map(p => p.id).join(','));
  q('#t-gun').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); console.log('arrow ->', d.activeElement.id);
  change('#r-wpn', 'shot'); console.log('shot', q('#now').textContent, q('#fire').textContent);
  q('#fire').click(); change('#r-coat', 'palomino'); change('#r-gait', 'trot'); console.log('trot', q('#now').textContent);
  change('#p-hands', 'both'); console.log('both aim disabled', q('#p-aim').disabled, q('#now').textContent);
  change('#e-place', 'snow'); change('#fid', '1'); change('#r-frame', '1'); change('#r-cam', 'static'); change('#r-speed', '0.5');
  key('3'); key('c'); key('g'); key('f'); key('r'); key('z'); key('='); key('p');
  q('#frames').click(); q('#preset').click();
  setTimeout(() => {
    console.log('after keys', q('#now').textContent, '|', q('#fire').textContent);
    console.log('saved ride', w.localStorage.getItem('saddle-ride'), 'env', w.localStorage.getItem('saddle-env'), 'pose', w.localStorage.getItem('saddle-pose'), 'tab', w.localStorage.getItem('saddle-tab'));
    console.log('screen draws', q('#screen')._px, 'strip', q('#strip')._px, 'errors', errs);
    process.exit(0);
  }, 1500);
}, 300);
