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
const change = (s, v) => { const e = q(s); e.value = v; e.dispatchEvent(new w.Event(e.type === 'range' ? 'input' : 'change', { bubbles: true })); };
const key = k => d.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
setTimeout(() => {
  console.log('mode', q('#m-ride').getAttribute('aria-pressed'), q('#m-build').getAttribute('aria-pressed'), 'rpanel hidden', q('#rpanel').hidden, 'bpanel hidden', q('#bpanel').hidden);
  q('#m-build').click();
  console.log('build: rpanel', q('#rpanel').hidden, 'bpanel', q('#bpanel').hidden, 'rear', q('#rear').hidden, 'now', q('#now').textContent);
  console.log('chips', qa('#b-chips button').map(b => b.textContent + (b.getAttribute('aria-selected') === 'true' ? '*' : '')).join(' '));
  console.log('tiles', qa('#b-opts .tile').map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' | '), 'canv', qa('#b-opts canvas').length);
  console.log('swatches', qa('#b-sw .sw').length);
  qa('#b-opts .tile')[3].click(); console.log('picked', JSON.parse(w.localStorage.getItem('saddle-look')).hat, q('#now').textContent);
  qa('#b-sw .sw')[2].click(); console.log('hatC', JSON.parse(w.localStorage.getItem('saddle-look')).hatC);
  q('#b-chips [data-k=shirt]').click(); console.log('shirt tiles', qa('#b-opts .tile').map(b => b.textContent).join(','), 'sw', qa('#b-sw .sw').length);
  q('#b-chips [data-k=shirt]').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); console.log('arrow ->', d.activeElement.dataset.k);
  q('#b-chips [data-k=gun]').click(); qa('#b-opts .tile')[2].click(); console.log('gun ->', JSON.parse(w.localStorage.getItem('saddle-ride')).wpn, q('#fire').textContent);
  change('#b-outfit', 'vaquero'); console.log('outfit', q('#b-outfit').value, q('#now').textContent, JSON.parse(w.localStorage.getItem('saddle-ride')).wpn);
  q('#lay-car').click(); console.log('carousel rows', qa('.crow').length, 'tiles hidden', q('#b-tiles').hidden, 'car hidden', q('#b-car').hidden);
  q('.cnav button[data-k=hat][data-d="1"]').click(); console.log('hat next', JSON.parse(w.localStorage.getItem('saddle-look')).hat, 'outfit now', q('#b-outfit').value, 'focus', d.activeElement.getAttribute('aria-label'));
  q('.crow .sw[data-k=coat]') && q('.crow .sw[data-k=coat]').click(); console.log('coatC', JSON.parse(w.localStorage.getItem('saddle-look')).coatC);
  change('#b-stance', 'raised'); q('#fire').click(); key('f'); key('s'); console.log('shuffled', q('#now').textContent);
  q('#b-reset').click(); console.log('reset', q('#b-outfit').value, q('#now').textContent);
  change('#e-place', 'doom');
  setTimeout(async () => {
    key('b'); console.log('back to ride', q('#m-ride').getAttribute('aria-pressed'), q('#rpanel').hidden, q('#now').textContent);
    change("#r-wpn","whip"); for(let i=0;i<3;i++){q("#fire").click(); await new Promise(r=>setTimeout(r,700));} change("#r-wpn","nade"); for(let i=0;i<3;i++){q("#fire").click(); await new Promise(r=>setTimeout(r,900));} change("#r-wpn","blast"); console.log('ride gun -> look', JSON.parse(w.localStorage.getItem('saddle-look')).gun);
    q('#frames').click(); key('f');
    setTimeout(() => { console.log('saved', w.localStorage.getItem('saddle-mode'), w.localStorage.getItem('saddle-blay'), w.localStorage.getItem('saddle-stance'));
      console.log('screen draws', q('#screen')._px, 'mini', q('#mini')._px, 'errors', errs); process.exit(0); }, 800);
  }, 1200);
}, 300);
