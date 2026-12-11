// Runs every check against the built page in jsdom. Build first: node build.js
// Each check prints a few lines and ends with "errors [...]"; a check passes when that list is empty.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const dist = path.join(__dirname, '..', 'dist'), full = path.join(dist, 'index.html'), nt = path.join(dist, 'notitle.html');
if (!fs.existsSync(nt)) { console.error('dist/ is missing: run node build.js first'); process.exit(2); }
const only = process.argv[2], files = fs.readdirSync(__dirname).filter(f => /^dom.*\.js$/.test(f) && (!only || f.includes(only))).sort();
let bad = 0;
for (const f of files) { const page = f === 'dom25.js' ? full : nt; let out = '';
  try { out = execFileSync('node', [path.join(__dirname, f), page], { encoding: 'utf8', timeout: 300000, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { out = (e.stdout || '') + (e.stderr || '') + '\nerrors ["crashed"]'; }
  const m = out.match(/errors (\[.*\])\s*$/), ok = m && m[1] === '[]'; if (!ok) bad++;
  console.log((ok ? 'pass ' : 'FAIL ') + f.replace('.js', '')); if (!ok) console.log(out.split('\n').slice(-8).join('\n')); }
console.log(bad ? bad + ' failed' : 'all ' + files.length + ' passed'); process.exit(bad ? 1 : 0);
