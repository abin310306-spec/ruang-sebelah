// Menggabungkan src/ dan three.js jadi satu file HTML, supaya bisa dibuka tanpa server dan tanpa internet.
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false, legalComments: 'inline' });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const [html, css] = await Promise.all([readFile('src/index.html', 'utf8'), readFile('src/style.css', 'utf8')]);
const out = html.replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
await writeFile('web/index.html', out);
console.log('web/index.html', Math.round(out.length / 1024) + ' KB');
