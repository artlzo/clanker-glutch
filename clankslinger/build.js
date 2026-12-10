// Builds dist/index.html, the single-file page that is published as the artifact.
// Usage: node build.js            -> dist/index.html and dist/notitle.html (title screen skipped, for tests)
const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const asset = s => s.replace(/@@ASSET:([\w.-]+)@@/g, (_, n) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'src/assets', n)).toString('base64'));
const script = '\n{\n' + R('src/sprites.js') + R('src/scene.js') + '\n' + R('src/app.js') + '\n}';
const page = asset(R('src/page.html')).split('/*@@STYLES@@*/').join(asset(R('src/styles.css'))).split('/*@@SCRIPT@@*/').join(script);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/index.html'), page);
const nt = page.replace('\ntlOpen();\nldDone();\n', '\nldDone();\n');
if (nt === page) throw new Error('could not find the title-screen call to make dist/notitle.html');
fs.writeFileSync(path.join(__dirname, 'dist/notitle.html'), nt);
console.log('dist/index.html', Buffer.byteLength(page), 'bytes');
