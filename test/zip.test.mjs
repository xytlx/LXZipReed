import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { crc32, decode, readZip, writeZip, demoZip } from '../src/zip.mjs';
import { suggest } from '../src/paths.mjs';

const binary = async blob => Buffer.from(await blob.arrayBuffer());
const original = Buffer.from('Example data\n'.repeat(100));
const data = deflateRawSync(original);
function fixture({raw = Buffer.from('file.bin'), extra = Buffer.alloc(0), descriptor = 0, attrs = 0} = {}) {
  const head = Buffer.alloc(30);
  head.writeUInt32LE(0x04034b50);
  head.writeUInt16LE(20, 4);
  head.writeUInt16LE(descriptor ? 8 : 0, 6);
  head.writeUInt16LE(8, 8);
  head.writeUInt32LE(crc32(original), 14);
  head.writeUInt32LE(data.length, 18);
  head.writeUInt32LE(original.length, 22);
  head.writeUInt16LE(raw.length, 26);
  head.writeUInt16LE(extra.length, 28);
  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50);
  cd.writeUInt16LE(0x314, 4);
  head.copy(cd, 6, 4);
  cd.writeUInt32LE(attrs, 38);
  const desc = Buffer.alloc(descriptor);
  if (descriptor) {
    if (descriptor === 16) desc.writeUInt32LE(0x08074b50);
    head.copy(desc, descriptor - 12, 14, 26);
    head.fill(0, 14, 26);
  }
  const body = Buffer.concat([head,raw,extra,data,desc]);
  const dir = Buffer.concat([cd,raw,extra]);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1,8);
  end.writeUInt16LE(1,10);
  end.writeUInt32LE(dir.length,12);
  end.writeUInt32LE(body.length,16);
  return Buffer.concat([body, dir, end]);
}

test('Chinese, Japanese, Big5 and legacy decoding; invalid UTF-8 stays undecided', () => {
  for (const [hex, enc, expected] of [['d6d0cec4','gb18030','中文'],['8eca905e','shift_jis','写真'],
    ['a67eaaed','big5','年表'],['82','cp437','é'],['ff','utf-8',null]]) {
    assert.equal(decode(Buffer.from(hex, 'hex'), enc), expected);
  }
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
});
test('mixed archive can be repaired without changing any stored payload', async () => {
  const entries = readZip(await binary(demoZip()));
  assert.deepEqual(entries.slice(0,2).map(e => e.name), [null,null]);
  const names = suggest(entries.map((e, i) => ({name: e.name ?? decode(e.raw,i ? 'shift_jis' : 'gb18030')})));
  assert.deepEqual(names, ['资料/地质报告.txt','旅行記.txt','Photos/2026_12.txt','photos (2)/_aux.txt','说明.txt']);
  const result = readZip(await binary(writeZip(entries,names)));
  assert.deepEqual(result.map(e => e.name), names);
  result.forEach((e, i) => { assert.deepEqual(e.data, entries[i].data); assert.equal(e.crc, crc32(e.data)); });
});
for (const descriptor of [0,12,16]) test('deflate preserved, data descriptor size ' + descriptor, async () => {
  const [e] = readZip(fixture({descriptor}));
  const [out] = readZip(await binary(writeZip([e], ['测量.txt'])));
  assert.equal(out.name, '测量.txt');
  assert.deepEqual(out.data, data);
  assert.deepEqual(inflateRawSync(out.data), original);
  assert.equal(out.crc, crc32(original));
});
test('honors a CRC-bound Info-ZIP Unicode path, ignores one with a stale CRC', () => {
  const raw = Buffer.from('d6d0cec4','hex'), name = Buffer.from('中文');
  const extra = Buffer.alloc(9 + name.length);
  extra.writeUInt16LE(0x7075);
  extra.writeUInt16LE(5 + name.length, 2);
  extra[4] = 1;
  extra.writeUInt32LE(crc32(raw), 5);
  name.copy(extra,9);
  assert.equal(readZip(fixture({raw,extra}))[0].name, '中文');
  extra[5] ^= 1;
  assert.equal(readZip(fixture({raw,extra}))[0].name, null);
});
test('new ZIP cannot contain a traversal, absolute path, unresolved or duplicate name', () => {
  const [entry] = readZip(fixture());
  for (const name of ['../a','/abs','C:/a','a\\b','AUX','x/',null,'','a\0b','..','x'.repeat(256)]) {
    assert.throws(() => writeZip([entry],[name]), /unsafe/);
  }
  assert.throws(() => writeZip([entry,entry], ['a/b','A/B']), /unsafe/);
});
test('reject unsupported archive types and inconsistent records', () => {
  assert.throws(() => readZip(fixture({attrs: 0xa1ff0000})), /special/);
  const normal = fixture();
  const cd = normal.readUInt32LE(normal.length - 6);
  for (const [offset, value, msg] of [[cd + 8,1,'encrypted'], [cd + 10,12,'method'], [cd + 34,1,'split'],
    [30,123,'damaged'], [cd + 42,3,'damaged'], [14,0,'damaged'], [cd + 28,0,'damaged']]) {
    const corrupt = Buffer.from(normal);
    corrupt[offset] = value;
    assert.throws(() => readZip(corrupt), new RegExp(msg));
  }
  const zip64 = Buffer.from(normal);
  zip64.writeUInt32LE(0xffffffff, cd+20);
  assert.throws(() => readZip(zip64), /zip64/);
  for (let i = 0; i < normal.length; i++) assert.throws(() => readZip(normal.subarray(0,i)),/damaged/);
});
test('descriptor CRC must match central directory', () => {
  const bad = fixture({descriptor:16});
  bad[bad.readUInt32LE(bad.length - 6) - 12] ^= 1;
  assert.throws(() => readZip(bad), /damaged/);
});
test('no accidental loss of a second same-name payload', async () => {
  const entries = readZip(await binary(demoZip())).slice(0,2);
  const result = readZip(await binary(writeZip(entries, suggest([{name:'日.txt'},{name:'日.txt'}]))));
  assert.deepEqual(result.map(e => e.name), ['日.txt','日 (2).txt']);
  assert.notDeepEqual(result[0].data, result[1].data);
});
