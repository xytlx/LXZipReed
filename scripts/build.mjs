import addFinder from '../workspace.cjs';
import { readFile, writeFile } from 'node:fs/promises';
import { demoZip, decode, readZip } from '../src/zip.mjs';

const base = new URL('../', import.meta.url);
const read = async path => (await readFile(new URL(path, base), 'utf8')).replaceAll('\r\n', '\n');
const code = [];
for (const path of ['src/paths.mjs', 'src/zip.mjs', 'ui/app.mjs']) {
  const body = (await read(path)).replace(/^import .*;$/gm, '').replace(/^export /gm, '');
  if (/^import |^export |<\/script/i.test(body)) throw new Error('Unsupported module layout: ' + path);
  code.push('// ' + path + '\n' + body);
}
const demo = new Uint8Array(await demoZip().arrayBuffer());
const sample = readZip(demo)[1];
const script = "'use strict';\n/*\n" + await read('LICENSE') + '*/\n' + code.join('\n');
const css = await read('ui/style.css');
const html = (await read('ui/template.html')).replace('/*CODE*/', () => script)
  .replace('/*STYLE*/', () => css).replace('SAMPLE_NAME', () => decode(sample.raw, 'cp437'));
for (const [name, data] of [['LXZipReed.html', Buffer.from(addFinder(html))], ['examples/mixed-names.zip', Buffer.from(demo)]]) {
  const target = new URL(name, base);
  if (process.argv.includes('--check')) {
    if (!data.equals(await readFile(target))) throw new Error('Run node scripts/build.mjs to refresh ' + name);
  } else await writeFile(target, data);
  console.log(name, data.length, 'bytes');
}
