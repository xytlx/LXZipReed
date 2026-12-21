// Optional, networked. Read only rename headers from two public pull requests.
// Never check out, apply, import or run the contents of either patch.
import { inspect } from '../src/paths.mjs';
import assert from 'node:assert/strict';

for (const [pr, rule, size] of [
  ['QwenLM/Qwen-MM-Plugins/pull/4', 'invalid', 7],
  ['YishenTu/claudian/pull/457', 'device', 9]
]) {
  const response = await fetch('https://github.com/' + pr + '.diff', {signal: AbortSignal.timeout(30000)});
  if (!response.ok) throw new Error('GitHub HTTP ' + response.status);
  const diff = await response.text();
  const pairs = [...diff.matchAll(/^rename from (.+)\r?\nrename to (.+)$/gm)];
  const check = column => inspect(pairs.map(pair => ({name: pair[column]}))).flat();
  const before = check(1), after = check(2);
  assert.equal(pairs.length, size);
  assert.equal(before.filter(f => f.code === rule).length, size);
  assert.equal(after.length, 0);
  console.log(pr, pairs.length, 'renames | findings:', before.length, '->', after.length);
}
