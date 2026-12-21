// Both tools use the same conservative portability rules. This is not an
// implementation of any particular filesystem's collation tables.
const badChar = /[<>:"\\|?*\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu;
const device = /^(?:aux|con|prn|nul|conin\$|conout\$|(?:com|lpt)[1-9¹²³]) *(?:\.|$)/i;
const bytes = new TextEncoder();
const tooLong = s => s.length > 255 || bytes.encode(s).length > 255;
const keyOf = s => s.normalize('NFC').replace(/[. ]+$/u, '').toUpperCase().normalize('NFC');

export const reasons = {
  unsafe: ['路径含空段、绝对位置或上下级跳转', 'Absolute, empty or traversal component'],
  invalid: ['含禁用字符或方向控制符', 'Forbidden or control character'],
  device: ['Windows 保留名', 'Windows device name'],
  trailing: ['以空格或点结尾', 'Trailing space or dot'],
  long: ['单个名称超过 255 字节或码元', 'Component exceeds 255 bytes or UTF-16 units'],
  alias: ['目录或名称在部分系统上重合', 'Case, normalization or trimmed-name collision'],
  kind: ['同名文件和目录冲突', 'File versus directory conflict'],
  duplicate: ['名称完全重复', 'Duplicate entry'],
  encoding: ['无法按 UTF-8 读取', 'Non-UTF-8 Git path'],
  pending: ['请先确认读法或手动命名', 'Select a decoding or type a name']
};

function segments(name, dir) {
  if (dir && name.endsWith('/')) name = name.slice(0, -1);
  return name.split('/');
}

function componentIssues(s) {
  const problems = [];
  if (!s || s === '.' || s === '..' || /\p{Surrogate}/u.test(s)) problems.push('unsafe');
  if (s.match(badChar)) problems.push('invalid');
  if (device.test(s)) problems.push('device');
  if (/[. ]$/u.test(s)) problems.push('trailing');
  if (tooLong(s)) problems.push('long');
  return problems;
}

// Group complete subtrees by each sibling name. Mark *all* associated paths,
// including earlier entries and directories that only exist implicitly.
export function inspect(items) {
  const issues = items.map(() => new Map());
  const root = new Map();
  const flagged = new Set();
  items.forEach(({name, dir = false}, i) => {
    const parts = segments(name, dir);
    let siblings = root;
    for (const [j, part] of parts.entries()) {
      for (const code of componentIssues(part)) issues[i].set(code, part);
      const isDir = dir || j < parts.length - 1;
      const key = keyOf(part);
      if (!siblings.has(key)) siblings.set(key, new Map());
      const group = siblings.get(key);
      const variant = (isDir ? 'd' : 'f') + part;
      if (!group.has(variant)) group.set(variant, {ids: [], children: new Map(), explicit: []});
      const branch = group.get(variant);
      branch.ids.push(i);
      if (j === parts.length - 1) {
        branch.explicit.push(i);
        if (branch.explicit.length > 1) {
          issues[branch.explicit[0]].set('duplicate', part);
          issues[i].set('duplicate', part);
        }
      }
      if (group.size > 1) flagged.add(group);
      siblings = branch.children;
    }
  });
  for (const group of flagged) {
    const branches = [...group.entries()];
    const firstKind = branches[0][0].charAt(0);
    const code = branches.some(([k]) => k[0] !== firstKind) ? 'kind' : 'alias';
    for (const [variant, branch] of branches) {
      const peer = branches[0][0] === variant ? branches[1] : branches[0];
      for (const i of branch.ids) issues[i].set(code, items[peer[1].ids[0]].name);
    }
  }
  return issues.map(row => [...row].map(([code, detail]) => ({code, detail})));
}

function fitName(name, n) {
  const suffix = n === 1 ? '' : ' (' + n + ')';
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 && name.length - dot <= 24 ? name.slice(dot) : '';
  const stem = ext ? name.slice(0, -ext.length) : name;
  if (!tooLong(stem + suffix + ext)) return stem + suffix + ext;
  const chars = Array.from(stem.slice(0, 256).replace(/\p{Surrogate}/gu, ''));
  while (tooLong(chars.join('') + suffix + ext)) chars.pop();
  return chars.join('').replace(/[. ]+$/u, '') + suffix + ext;
}

function clean(part) {
  const result = part.normalize('NFC').replace(badChar, '_').replace(/[. ]+$/u, '') || '_';
  return device.test(result) ? '_' + result : result;
}

// Allocate once per original directory, independent of explicit ZIP folder
// records. Occupied good names take precedence over generated replacements.
export function suggest(items) {
  const root = {children: new Map()};
  const groups = [root];
  const refs = items.map(({name, dir = false}) => {
    const parts = segments(name, dir);
    let parent = root;
    return parts.map((part, j) => {
      if (!part || part === '.' || part === '..' || /\p{Surrogate}/u.test(part)) throw new Error('unsafe');
      const isDir = dir || j < parts.length - 1;
      let key = (isDir ? 'd' : 'f') + part;
      if (parent.children.has(key) && j === parts.length - 1 && parent.children.get(key).explicit) {
        key = Symbol(); // An exact repeated record must still have a unique output.
      }
      if (!parent.children.has(key)) {
        const child = {part, children: new Map()};
        parent.children.set(key, child);
        if (isDir) groups.push(child);
      }
      parent = parent.children.get(key);
      if (j === parts.length - 1) parent.explicit = true;
      return parent;
    });
  });
  for (const parent of groups) {
    const used = new Set();
    const next = new Map();
    const children = [...parent.children.values()];
    for (const child of children) {
      const k = keyOf(child.part);
      if (!componentIssues(child.part).length && !used.has(k)) {
        child.result = child.part;
        used.add(k);
      }
    }
    for (const child of children) {
      if (child.result) continue;
      const base = clean(child.part);
      let n = next.get(base) || 1;
      let name;
      do { name = fitName(base, n++); } while (used.has(keyOf(name)));
      next.set(base, n);
      child.result = name;
      used.add(keyOf(name));
    }
  }
  return refs.map((path, i) => path.map(x => x.result).join('/') + (items[i].dir ? '/' : ''));
}
