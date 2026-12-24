// Builds dist/index.html, the single-file page that is published as the artifact.
// Usage: node build.js            -> dist/index.html and dist/notitle.html (title screen skipped, for tests)
// v26.11: the sounds are files next to the page (dist/sounds/<pack>/*.ogg); the page gets a catalog of them, grouped by family.
const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const asset = s => s.replace(/@@ASSET:([\w.-]+)@@/g, (_, n) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'src/assets', n)).toString('base64'));
const SDIR = path.join(__dirname, 'src/sounds'), lib = {};
for (const pack of fs.readdirSync(SDIR).filter(d => fs.statSync(path.join(SDIR, d)).isDirectory()).sort()) {
  lib[pack] = {};
  for (const f of fs.readdirSync(path.join(SDIR, pack)).filter(f => f.endsWith('.ogg')).sort()) { const fam = f.replace(/\.ogg$/, '').replace(/_?\d+$/, ''); (lib[pack][fam] = lib[pack][fam] || []).push(f); } }
const script = '\n{\n' + R('src/sprites.js') + R('src/scene.js') + '\n' + R('src/sound.js').replace('/*@@SOUNDS@@*/{}', JSON.stringify(lib)) + '\n' + R('src/boss-art.js') + R('src/level.js') + '\n' + R('src/app.js') + '\n}';
const page = asset(R('src/page.html')).split('/*@@STYLES@@*/').join(asset(R('src/styles.css'))).split('/*@@SCRIPT@@*/').join(script);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), page);
const nt = page.replace('\ntlOpen();\nldDone();\n', '\nldDone();\n');
if (nt === page) throw new Error('could not find the title-screen call to make dist/notitle.html');
fs.writeFileSync(path.join(__dirname, 'dist/notitle.html'), nt);
fs.cpSync(SDIR, path.join(__dirname, 'dist/sounds'), { recursive: true });
console.log('dist/index.html', Buffer.byteLength(page), 'bytes;', Object.values(lib).reduce((n, p) => n + Object.values(p).flat().length, 0), 'sounds');
