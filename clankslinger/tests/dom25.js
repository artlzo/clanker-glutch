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
  console.log('loader up at start', !!q('#loader'), '| role', q('#loader') && q('#loader').getAttribute('role'), '| text', q('#loader') && q('#loader').textContent.trim());
  await wait(2000); console.log("loader still up at ~2s", !!q("#loader") && !q("#loader").classList.contains("out")); await wait(1800); console.log('loader fading', q('#loader') ? q('#loader').className : 'gone'); await wait(600); console.log('loader removed', !q('#loader'));
  const streaks = async (mount, gait, rig) => { E(`setRide('rig', 'saddle')`); E(`setRide('mount', '${mount}')`); if (rig) E(`setRide('rig', '${rig}')`); E(`setRide('gait', '${gait}')`); E('S.streaks = []'); let n = 0; for (let i = 0; i < 25; i++) { await wait(30); n = Math.max(n, E('(S.streaks || []).length')); } return n; };
  for (const [m, g, r] of [['horse','walk'],['horse','trot'],['horse','gallop'],['horse','gallop','buck'],['foot','walk'],['foot','gallop'],['board','walk'],['board','gallop']]) console.log(m, g, r || '', 'streaks', await streaks(m, g, r));
  E(`setRide('rig', 'saddle')`); E(`setRide('mount', 'board')`);
  for (const g of ['walk','trot','gallop']) { E(`setRide('gait', '${g}')`); await wait(100); console.log('board', g, 'lean', E('gaitOf(RD.gait).lean'), '| crouch', E('gaitOf(RD.gait).crouch')); }
  E(`setRide('gait', 'gallop')`); E('S.parts = []'); await wait(500); console.log('board boost dust', E('S.parts.length') > 0);
  E(`setRide('mount', 'horse')`); console.log('rider lean walk/trot/gallop', ['walk','trot','gallop'].map(g => E(`riderPose('${g}', 0).lean`)).join('/'));
  E('reset()'); console.log('reset clears streaks', E('S.streaks.length') === 0);
  console.log('changelog first', q('.log li').textContent.slice(0, 40));
  console.log('errors', JSON.stringify(errs)); process.exit(0);
}, 50);
