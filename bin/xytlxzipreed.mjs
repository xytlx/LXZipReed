#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { inspect, reasons } from '../src/paths.mjs';

const usage = [
  'XytlxZipReed 0.1.1 | Read-only Git filename check',
  'node bin/xytlxzipreed.mjs [--ref HEAD | --staged | --stdin0] [--base REF] [--json] [--lang zh|en]',
  '  --ref REF   inspect a commit/tree without checking it out (default HEAD)',
  '  --staged    inspect the entire Git index',
  '  --stdin0    read NUL-terminated UTF-8 paths, e.g. from git ls-files -z',
  '  --base REF  report only new (path, rule) pairs versus a Git tree',
  'Exit codes: 0 clean, 1 findings, 2 scan failed.'
].join('\n');

function git(args) {
  return execFileSync('git', args, {
    maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
  });
}

function tree(ref) {
  const oid = git(['rev-parse', '--verify', '--end-of-options', ref + '^{tree}']).toString().trim();
  return git(['ls-tree', '-rz', '--full-tree', '--name-only', oid]);
}

function scan(buffer) {
  const items = [], errors = [];
  const decoder = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true});
  let start = 0;
  while (start < buffer.length) {
    const end = buffer.indexOf(0, start);
    if (end <= start) throw new Error('Expected non-empty paths terminated by NUL.');
    const raw = buffer.subarray(start, end);
    try { items.push({name: decoder.decode(raw)}); }
    catch { errors.push({pathHex: raw.toString('hex'), code: 'encoding'}); }
    start = end + 1;
  }
  const rows = inspect(items);
  const findings = rows.flatMap((issues, i) => issues.map(issue => ({path: items[i].name, ...issue})));
  return {count: items.length + errors.length, findings: findings.concat(errors)};
}

const identity = f => JSON.stringify([f.code, f.path, f.pathHex]);
const quote = s => JSON.stringify(s).replace(/[\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g,
  c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));

function main() {
  const {values: opt} = parseArgs({options: {
    ref: {type: 'string'}, base: {type: 'string'}, lang: {type: 'string', default: 'en'},
    staged: {type: 'boolean'}, stdin0: {type: 'boolean'}, json: {type: 'boolean'}, help: {type: 'boolean', short: 'h'}
  }});
  if (opt.help) { console.log(usage); return 0; }
  if ([opt.ref !== undefined, opt.staged, opt.stdin0].filter(Boolean).length > 1 ||
      !['zh', 'en'].includes(opt.lang) || opt.base === '' || opt.ref === '') throw new Error(usage);
  const raw = opt.stdin0 ? readFileSync(0) : opt.staged ?
    git(['ls-files', '--cached', '-z', '--full-name', '--', ':/']) : tree(opt.ref ?? 'HEAD');
  const {count, findings} = scan(raw);
  const previous = new Set(opt.base ? scan(tree(opt.base)).findings.map(identity) : []);
  const reported = findings.filter(f => !previous.has(identity(f)));
  const suppressed = findings.length - reported.length;
  const zh = opt.lang === 'zh';
  if (opt.json) {
    console.log(JSON.stringify({schema: 1, count, suppressed, findings: reported}, null, 2));
  } else {
    for (const f of reported) {
      const context = f.detail === undefined ? '' : '  (' + quote(f.detail) + ')';
      console.log('[' + f.code + '] ' + (f.pathHex ? 'hex=' + f.pathHex : quote(f.path)) +
        '  ' + reasons[f.code][zh ? 0 : 1] + context);
    }
    console.log(zh ? '共检查 ' + count + ' 条路径，报告 ' + reported.length + ' 项，略过已有问题 ' + suppressed + ' 项。' :
      count + ' paths, ' + reported.length + ' findings, ' + suppressed + ' existing findings suppressed.');
  }
  return reported.length ? 1 : 0;
}

try { process.exitCode = main(); }
catch (error) {
  console.error('XytlxZipReed: ' + quote(error.stderr?.toString().trim() || error.message));
  process.exitCode = 2;
}
