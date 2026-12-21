import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/xytlxzipreed.mjs', import.meta.url));
const run = (args, input, cwd) => spawnSync(process.execPath, [cli, ...args], {input, cwd, encoding: 'utf8'});
test('handles NUL paths and invalid UTF-8 explicitly', () => {
  const input = Buffer.concat([Buffer.from('文.txt\0aux/z\0bad\nname\0'),Buffer.from([0xff,0])]);
  const r = run(['--stdin0','--json'], input);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.deepEqual(report.findings.map(x => x.code), ['device','invalid','encoding']);
  assert.equal(report.findings[2].pathHex, 'ff');
  assert.equal(report.count, 4);
});
test('fails closed on invalid options, truncated streams or a missing ref', () => {
  for (const args of [['--ref','--help'],['--ref','HEAD','--staged'],['--stdin0'],['--invalid']])
    assert.equal(run(args, 'abc').status, 2);
});
test('terminal text escapes embedded newlines and direction controls', () => {
  const r = run(['--stdin0','--lang','zh'], 'test\n::warning::msg\u202e.txt\0');
  assert.equal(r.stdout.trim().split('\n').length, 2);
  assert.ok(r.stdout.includes('\\u202e'));
});
test('compares complete trees, checks staged names from a subdirectory and never touches files', t => {
  const dir = mkdtempSync(join(tmpdir(), 'xytlxzipreed-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const git = (...args) => execFileSync('git', args, {cwd:dir, encoding:'utf8'}).trim();
  git('init','-q');
  mkdirSync(join(dir, 'sub'));
  writeFileSync(join(dir, 'one'), 'old');
  git('add','one');
  const base = git('write-tree');
  writeFileSync(join(dir, 'two'), 'new');
  git('add','two');
  const current = git('write-tree');
  const staged = run(['--staged','--json'], '', join(dir,'sub'));
  assert.equal(staged.status, 0, staged.stderr);
  assert.equal(JSON.parse(staged.stdout).count, 2);
  const checked = run(['--ref',current,'--base',base,'--json'], '', dir);
  assert.equal(checked.status, 0);
  assert.equal(JSON.parse(checked.stdout).count, 2);
  const input = run(['--base',base,'--stdin0','--json'], 'one\0One\0aux/help\0',dir);
  assert.deepEqual(JSON.parse(input.stdout).findings.map(f => f.code), ['alias','alias','device']);
  assert.equal(git('write-tree'), current);
});
test('baseline suppresses existing findings while reporting new ones', t => {
  const dir = mkdtempSync(join(tmpdir(), 'xytlxzipreed-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  execFileSync('git',['init','--bare','-q'],{cwd:dir});
  const gitIn = (args,input) => execFileSync('git',args,{cwd:dir,input,encoding:'utf8'}).trim();
  const blob = gitIn(['hash-object','-w','--stdin'],'fixture');
  const row = '100644 blob ' + blob + '\t';
  const base = gitIn(['mktree','-z'], row + 'old?.txt\0');
  const current = gitIn(['mktree','-z'], row + 'old?.txt\0' + row + 'new*.txt\0');
  const result = run(['--ref',current,'--base',base,'--json'], '', dir);
  assert.equal(result.status, 1, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.suppressed, 1);
  assert.deepEqual(report.findings.map(f => f.path), ['new*.txt']);
  assert.equal(run(['--ref',base,'--base',base], '', dir).status, 0);
});
