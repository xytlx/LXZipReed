import { inspect, reasons, suggest } from '../src/paths.mjs';
import { MAX_BYTES, encodings, readZip, decode, demoZip, writeZip } from '../src/zip.mjs';

const labels = {
  checked: ['名称检查通过', 'Names passing checks'],
  offline: ['离线运行', 'Works offline'], category: ['文件名工具', 'Archive repair'],
  title: ['修复 ZIP 文件名', 'Repair ZIP filenames'],
  intro: ['对照不同语言的读法，逐项选出正确的文件名。导出前检查重名和 Windows 禁用字符，原包保持不变。',
    'Fix unreadable names, resolve conflicts and save a new archive. Your original ZIP stays intact.'],
  open: ['选择 ZIP 文件', 'Choose ZIP'], demo: ['试用示例', 'Try a sample'],
  drop: ['也可拖入一个 ZIP 文件 · 最大 128 MiB', 'Or drop a ZIP here · Up to 128 MiB'],
  ex: ['修复前后', 'Before and after'], exHint: ['示例来自内置压缩包', 'Examples from the sample ZIP'],
  mixed: ['日文乱码', 'Japanese'], chars: ['禁用字符', 'Invalid character'], device: ['保留名称', 'Reserved name'],
  review: ['文件名预览', 'REVIEW FILENAMES'], close: ['返回首页', 'Start over'],
  batch: ['批量处理待确认项', 'Set all undecided names'], pick: ['请选择读法', 'Choose a reading'],
  fix: ['修正冲突与禁用名称', 'Fix naming issues'], undo: ['撤销上一步', 'Undo last change'],
  before: ['原名称或旧式读法', 'Original or legacy reading'], select: ['文件名读法', 'Decode as'],
  after: ['新路径 · 可手动编辑', 'New path · editable'], filter: ['只看待处理项', 'Only unresolved'],
  prev: ['上一页', 'Previous'], next: ['下一页', 'Next'], report: ['导出改名清单', 'Save name map'],
  save: ['保存新 ZIP', 'Save new ZIP'], help: ['使用说明与支持范围', 'How to use and supported files'],
  caveat: ['保存前请核对文件名。新包不保留备注、权限和扩展字段。修改名称可能影响文件间的引用。',
    'Review names before saving. Comments, permissions and extra fields are dropped. Renames may break links.'],
  how: ['先看候选文字，选择能正确显示原文的读法。混合语言可逐条选择，同一语言可批量处理。批量操作只改变尚未确认且能按该编码读取的条目。也可手写完整相对路径，用 / 分隔目录。修改目录行不会自动改动子项，请核对每条路径。',
    'Pick the readable version per entry, or apply one encoding to undecided entries that decode successfully. You can type full relative paths using /. Editing a directory row does not change its children. Review each path.'],
  format: ['支持常规 ZIP，最多 10,000 项，采用存储或 Deflate 压缩。加密包、分卷、ZIP64、符号链接及部分特殊结构不支持。新包统一用 UTF-8 写入名称，复制原压缩数据和 DOS 时间。请保留原件。',
    'Regular ZIP files with up to 10,000 stored or Deflate entries. Encryption, multi-volume, ZIP64, symlinks and special layouts are unsupported. The new ZIP uses UTF-8 names and copies compressed data and DOS timestamps. Keep the original.'],
  scope: ['仅处理文件名，无法恢复已丢失的文字、文件内容或受损数据。程序不解压，也不验证文件内容。对来源不明的包请谨慎，先核对标称展开大小。清单包含原名称信息，请妥善保存。',
    'Only filenames change. Lost characters and damaged data cannot be recovered. Contents are neither inflated nor verified. Review the declared size and use trusted archives. The exported map contains original name data.'],
  privacy: ['本机处理 · 不上传文件', 'Local processing · No uploads'],
  sample: ['示例已选好中文和日文读法。试试“修正冲突与禁用名称”，再保存新包。', 'The sample has Chinese and Japanese readings preselected. Try “Fix naming issues”, then save.'],
  instruction: ['从下拉选项中找出可读的文件名，也可以直接输入。请核对同一目录下的路径是否一致。', 'Pick readable names from the menus or type them directly. Check that folder names match.'],
  total: [' 项 · 标称展开大小 ', ' entries · Declared size '], remaining: [' 项待处理', ' unresolved'],
  ready: ['名称检查通过，请核对后保存', 'Name checks passed. Review before saving.'],
  original: ['原名称', 'Original'], manual: ['已编辑', 'Edited'], adjusted: ['已调整', 'Adjusted'],
  folder: ['文件夹', 'Folder'], current: ['已发起下载，请在浏览器中查看。', 'Download requested. Check your browser.'],
  wait: ['正在读取文件…', 'Reading file…'], empty: ['包内没有条目。', 'This ZIP is empty.'],
  limit: ['超过单包、目录深度或名称长度限制，请分成更小的包。', 'Size, path depth or metadata limit exceeded. Try a smaller archive.'],
  damaged: ['无法读取这个 ZIP，可能存在损坏、记录不一致或特殊结构。原包未改动。', 'Cannot read ZIP. It may be damaged, inconsistent or use an unsupported layout. No changes made.'],
  split: ['暂不支持分卷 ZIP。', 'Multi-volume ZIP is unsupported.'], zip64: ['暂不支持 ZIP64。', 'ZIP64 is unsupported.'],
  method: ['只支持存储和 Deflate 压缩。', 'Only stored and Deflate entries are supported.'],
  encrypted: ['暂不支持加密压缩包。', 'Encrypted ZIP files are unsupported.'],
  special: ['不支持链接、设备或特殊目录条目。', 'Links, devices and special entries are unsupported.'],
  unsafe: ['请先手动改正不完整、绝对或包含上下级跳转的路径。', 'Manually fix incomplete, absolute or traversal paths first.'],
  failure: ['处理失败，请检查文件并重试。', 'Processing failed. Check the file and try again.'],
  onlyOne: ['一次只能打开一个 ZIP。', 'Choose one ZIP at a time.'],
  replace: ['当前改名预览将被清空，继续吗？', 'Discard the current preview?'],
  fresh: ['请输入正确路径', 'Enter the correct path'], wrong: ['目录必须以 / 结尾，文件不能以 / 结尾', 'Only folders must end with /'],
  legacy: ['原包未提供有效读法', 'No valid encoding specified'],
  'utf-8': ['UTF-8', 'UTF-8'], gb18030: ['简中 GBK / GB18030', 'Chinese GBK / GB18030'],
  shift_jis: ['日文 Shift_JIS', 'Japanese Shift_JIS'], big5: ['繁中 Big5', 'Chinese Big5'],
  'euc-kr': ['韩文 EUC-KR', 'Korean EUC-KR'], 'windows-1252': ['西欧 Windows-1252', 'Western Windows-1252'],
  cp437: ['旧式 CP437', 'Legacy CP437']
};
const $ = id => document.getElementById(id);
const lxKey='LXZipReed.language';
function firstLanguage() {
  try { return localStorage.getItem(lxKey)==='zh-CN'?'zh-CN':'en' } catch { return 'en' }
}
function rememberLanguage(code) {
  try { localStorage.setItem(lxKey,code) } catch { /* Storage is optional, including for local files. */ }
}
function updateSwitch(english) {
  document.documentElement.lang=english?'en':'zh-CN';
  document.getElementById('en').setAttribute('aria-pressed',String(english));
  document.getElementById('zh').setAttribute('aria-pressed',String(!english));
  document.querySelector('.lx-languages').setAttribute('aria-label',english?'Language':'语言');
}
let lang = firstLanguage()==='en'?1:0, fileName = '', entries = [], models = [], previous = null, page = 0, issues = [], busy = false;
let demo = false, editIndex = -1, errorCode = '';
const pageSize = 40;
const t = key => labels[key][lang];
const make = (tag, text) => { const el = document.createElement(tag); if (text !== undefined) el.textContent = text; return el; };
const visible = name => name.replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/gu,
  c => '[U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ']');
const original = e => visible(e.name ?? decode(e.raw, 'cp437'));
const inMB = n => n < 1048576 ? n.toLocaleString() + ' B' : (n / 1048576).toFixed(1) + ' MiB';

function alertFor(code = '') {
  errorCode = code;
  $('alert').hidden = !code;
  $('alert').textContent = code ? t(labels[code] ? code : 'failure') : '';
}
function translate() {
  document.documentElement.lang = lang ? 'en' : 'zh-CN';
  document.title = 'LXZipReed · ' + t('title');
  updateSwitch(!!lang);
  $('progress').setAttribute('aria-label',t('checked'));
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  $('batch').replaceChildren(new Option(t('pick'), ''), ...encodings.map(enc => new Option(t(enc), enc)));
  alertFor(errorCode);
  $('result').textContent = '';
  if (entries.length) render();
}
function checkpoint() {
  previous = models.map(m => ({...m}));
  editIndex = -1;
  $('result').textContent = '';
  alertFor();
}
function analyze() {
  const items = models.map((m, i) => ({name: m.name, dir: entries[i].dir}));
  // No fake placeholder names may participate in a collision.
  const known = items.filter(x => x.name);
  const answers = inspect(known);
  let j = 0;
  issues = items.map(({name, dir}) => {
    if (!name) return [reasons.pending[lang]];
    const why = answers[j++].map(x => reasons[x.code][lang]);
    if (dir !== name.endsWith('/')) why.push(t('wrong'));
    return why;
  });
  const bad = issues.filter(list => list.length).length;
  const pending = items.some(x => !x.name);
  $('quality').textContent = (items.length-bad)+' / '+items.length;
  $('progress').max = items.length || 1;
  $('progress').value = items.length-bad;
  $('status').textContent = bad ? bad + t('remaining') : t('ready');
  $('editor').classList.toggle('problem', !!bad);
  $('save').disabled = !!bad;
  $('fix').disabled = pending || !bad || items.some(x => x.dir !== x.name.endsWith('/'));
  $('batch').disabled = !pending;
  $('undo').disabled = !previous;
  $('filter').disabled = !bad && !$('filter').checked;
  return items;
}
function mark(row, index) {
  const problems = issues[index];
  row.toggleAttribute('data-bad', !!problems.length);
  row.querySelector('.reason').textContent = problems.join(' · ');
  row.querySelector('input').setAttribute('aria-invalid', String(!!problems.length));
}
function picker(e, i) {
  const select = make('select');
  select.setAttribute('aria-label', t('select') + ' ' + (i + 1));
  if (e.name !== null) select.add(new Option(t('original') + ' · ' + visible(e.name), 'original'));
  else select.add(new Option(t('pick'), ''));
  for (const enc of encodings) {
    const decoded = decode(e.raw, enc);
    if (decoded !== null && (e.name === null || decoded !== e.name))
      select.add(new Option(t(enc) + ' · ' + visible(decoded), enc));
  }
  const selected = models[i].choice;
  if (['manual', 'adjusted'].includes(selected)) {
    const opt = new Option(t(selected), selected);
    opt.disabled = true;
    select.add(opt);
  }
  select.value = selected;
  select.onchange = () => {
    checkpoint();
    const choice = select.value;
    models[i] = {choice, name: choice === 'original' ? e.name : choice ? decode(e.raw, choice) : ''};
    render(i);
  };
  return select;
}
function rowFor(i) {
  const e = entries[i], model = models[i], row = make('div');
  row.className = 'row';
  row.dataset.index = i;
  const before = make('div', original(e));
  before.className = 'origin';
  const tags = [e.dir ? t('folder') : inMB(e.full)];
  if (e.name === null) tags.push(t('legacy'));
  before.append(make('small', tags.join(' · ')));
  const select = picker(e, i), edit = make('div'), input = make('input');
  input.value = model.name;
  input.placeholder = t('fresh');
  input.maxLength = 2048;
  input.spellcheck = false;
  input.autocomplete = 'off';
  input.setAttribute('aria-label', t('after') + ' ' + (i + 1));
  const note = make('span');
  note.className = 'reason';
  note.id = 'reason-' + i;
  input.setAttribute('aria-describedby', note.id);
  input.oninput = () => {
    if (editIndex !== i) { checkpoint(); editIndex = i; }
    models[i] = {choice: 'manual', name: input.value};
    if (![...select.options].some(o => o.value === 'manual')) {
      const option = new Option(t('manual'), 'manual');
      option.disabled = true;
      select.add(option);
    }
    select.value = 'manual';
    analyze();
    for (const visibleRow of $('rows').children) mark(visibleRow, +visibleRow.dataset.index);
  };
  input.onblur = () => { editIndex = -1; };
  edit.append(input, note);
  row.append(before, select, edit);
  mark(row, i);
  return row;
}
function render(focus = -1) {
  editIndex = -1;
  $('filename').textContent = visible(fileName);
  $('tutorial').textContent = t(demo && !previous ? 'sample' : 'instruction');
  $('stats').textContent = entries.length + t('total') + inMB(entries.reduce((n, e) => n + e.full, 0));
  analyze();
  if (!issues.some(r => r.length)) { $('filter').checked = false; $('filter').disabled = true; }
  const ids = entries.map((_, i) => i).filter(i => !$('filter').checked || issues[i].length);
  const pages = Math.ceil(ids.length / pageSize);
  page = Math.min(page, pages - 1);
  $('rows').replaceChildren(...ids.slice(page * pageSize, (page + 1) * pageSize).map(rowFor));
  $('pages').hidden = pages <= 1;
  $('prev').disabled = page === 0;
  $('next').disabled = page >= pages - 1;
  $('page').textContent = (page + 1) + ' / ' + pages;
  if (focus >= 0) ($('rows').querySelector('[data-index="' + focus + '"] select') ?? $('rows').querySelector('select'))?.focus();
}
async function loadFile(file, isDemo) {
  if (busy || !file) return;
  if (entries.length && !confirm(t('replace'))) return;
  busy = true;
  $('open').disabled = $('demo').disabled = true;
  alertFor('wait');
  try {
    if (file.size > MAX_BYTES) throw new Error('limit');
    const parsed = readZip(new Uint8Array(await file.arrayBuffer()));
    entries = parsed;
    demo = isDemo;
    fileName = demo ? 'LXZipReed-demo.zip' : file.name;
    models = entries.map((e, i) => {
      if (e.name !== null) return {choice: 'original', name: e.name};
      const choice = demo ? (i === 0 ? 'gb18030' : 'shift_jis') : '';
      return {choice, name: choice ? decode(e.raw, choice) : ''};
    });
    previous = null;
    page = 0;
    $('filter').checked = false;
    $('intro').hidden = true;
    $('editor').hidden = false;
    $('result').textContent = '';
    alertFor();
    render();
    $('filename').focus();
  } catch (error) { alertFor(error.message); }
  finally { busy = false; $('open').disabled = $('demo').disabled = false; }
}
function download(blob, suffix) {
  const link = make('a');
  link.download = fileName.replace(/\.zip$/i, '').replace(/[<>:"/\\|?*\u0000-\u001f\u202a-\u202e\u2066-\u2069]/gu, '_') + suffix;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  $('result').textContent = t('current');
}
for(const id of ['en','zh']) $(id).onclick = () => {
  lang = id==='en'?1:0;
  rememberLanguage(lang?'en':'zh-CN');
  translate();
};
$('open').onclick = () => $('file').click();
$('file').onchange = () => { loadFile($('file').files[0], false); $('file').value = ''; };
$('demo').onclick = () => loadFile(demoZip(), true);
$('close').onclick = () => {
  if (previous && !confirm(t('replace'))) return;
  entries = []; models = []; previous = null;
  $('editor').hidden = true;
  $('intro').hidden = false;
  alertFor();
  $('open').focus();
};
$('batch').onchange = () => {
  const choice = $('batch').value;
  if (!choice) return;
  checkpoint();
  models.forEach((m, i) => {
    if (m.name) return;
    const name = decode(entries[i].raw, choice);
    if (name !== null) models[i] = {choice, name};
  });
  $('batch').value = '';
  render();
};
$('undo').onclick = () => {
  models = previous;
  previous = null;
  $('result').textContent = '';
  alertFor();
  render();
};
$('fix').onclick = () => {
  try {
    const names = suggest(analyze());
    checkpoint();
    names.forEach((name, i) => { if (models[i].name !== name) models[i] = {choice: 'adjusted', name}; });
    render();
  } catch (err) { alertFor(err.message); $('alert').scrollIntoView(); }
};
$('prev').onclick = () => { page--; render(); $('rows').querySelector('select')?.focus(); };
$('next').onclick = () => { page++; render(); $('rows').querySelector('select')?.focus(); };
$('filter').onchange = () => { page = 0; render(); };
$('save').onclick = () => {
  try { download(writeZip(entries, models.map(m => m.name)), '-utf8.zip'); }
  catch (err) { alertFor(err.message); $('alert').scrollIntoView(); }
};
$('report').onclick = () => {
  const map = entries.map((e, i) => ({index: i, originalHex: Array.from(e.raw, b => b.toString(16).padStart(2, '0')).join(''),
    declared: e.name, directory: e.dir, ...models[i], issues: issues[i]}));
  download(new Blob([JSON.stringify(map, null, 2)], {type: 'application/json'}), '-names.json');
};
window.ondragover = event => { event.preventDefault(); $('drop').classList.add('drag'); };
window.ondragleave = event => { if (!event.relatedTarget) $('drop').classList.remove('drag'); };
window.ondrop = event => {
  event.preventDefault();
  $('drop').classList.remove('drag');
  if (event.dataTransfer.files.length !== 1) return alertFor('onlyOne');
  loadFile(event.dataTransfer.files[0], false);
};
translate();
