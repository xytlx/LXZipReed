import test from 'node:test';
import assert from 'node:assert/strict';
import { inspect, suggest } from '../src/paths.mjs';

const items = names => names.map(name => ({name, dir: name.endsWith('/')}));
const codes = names => inspect(items(names)).map(row => row.map(f => f.code));
const repair = names => {
  const result = suggest(items(names));
  assert.deepEqual(inspect(items(result)).flat(), []);
  assert.deepEqual(suggest(items(result)), result);
  return result;
};

test('device names include extensions, superscripts and intermediate folders', () => {
  const bad = ['aux/notes.md','COM¹.txt','Lpt9','con.log.zip','a/nul .tmp','prn','CONOUT$'];
  assert.ok(codes(bad).every(r => r.includes('device')));
  assert.deepEqual(codes(['auxiliary/notes.md','compile','COM10','lpt0','x.nul']).flat(), []);
  repair(bad);
});
test('invalid characters and trailing spaces', () => {
  for (const c of '<>:"\\|?*\u0001\u202e') assert.ok(codes(['file' + c])[0].includes('invalid'));
  assert.deepEqual(codes(['a.','b ']), [['trailing'],['trailing']]);
});
test('reject absolute, empty or parent segments before suggesting', () => {
  for (const name of ['/a','../a','a//b','a/./b','a/../z','']) {
    assert.ok(codes([name])[0].includes('unsafe'));
    assert.throws(() => suggest(items([name])), /unsafe/);
  }
});
test('all children of colliding implicit directories are marked', () => {
  const list = ['Img/a','Img/b','img/c','img/','Img/'];
  assert.ok(codes(list).every(row => row.includes('alias')));
  assert.deepEqual(repair(list), ['Img/a','Img/b','img (2)/c','img (2)/','Img/']);
});
test('canonically equivalent names and file/directory conflicts', () => {
  assert.deepEqual(codes(['e\u0301.txt','é.txt','file','FILE/a']), [['alias'],['alias'],['kind'],['kind']]);
  repair(['e\u0301.txt','é.txt','file','FILE/a']);
});
test('duplicates retain separate records and reserve existing valid names', () => {
  assert.deepEqual(repair(['a?.txt','a_.txt','a_ (2).txt','a_.txt']), ['a_ (3).txt','a_.txt','a_ (2).txt','a_ (4).txt']);
  assert.deepEqual(repair(['a/','a/','a/b']), ['a/','a (2)/','a/b']);
});
test('byte budget preserves Unicode and extensions when adding suffixes', () => {
  const name = '岩'.repeat(90) + '😀.dat';
  const names = repair([name, name, name]);
  assert.ok(names.every(s => s.endsWith('.dat') && Buffer.byteLength(s) <= 255 && !s.includes('�')));
});
test('mixed sets keep one unique destination per record', () => {
  const parts = ['abc', 'Abc', 'AUX','aux', 'abc.', 'abc ', 'abc?', 'abc_', '目录', '目录 (2)', 'é', 'e\u0301'];
  const names = parts.flatMap(a => parts.flatMap(b => [a + '/' + b, a + '/' + b, a + '/' + b + '/test']));
  const result = repair(names);
  assert.equal(new Set(result).size, names.length);
});
