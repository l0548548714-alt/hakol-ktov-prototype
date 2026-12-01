/* Lightweight static checks: CSS brace balance, import/export resolution. */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
let fails = 0;

for (const f of ['css/tokens.css', 'css/base.css', 'css/screens.css', 'css/v2.css', 'css/public.css']) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const open = (src.match(/{/g) || []).length;
  const close = (src.match(/}/g) || []).length;
  if (open !== close) { fails++; console.log(`CSS imbalance ${f}: ${open} { vs ${close} }`); }
  if (/[\uFFFD]/.test(src)) { fails++; console.log(`Replacement char in ${f}`); }
}

const files = [];
const walk = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.js')) files.push(p);
  }
};
walk(path.join(root, 'js'));

const exported = new Map();
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z0-9_$]+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*{([^}]+)}/g)) m[1].split(',').forEach(s => names.add(s.trim().split(/\s+as\s+/).pop()));
  exported.set(f, names);
  if (/[\uFFFD]/.test(src)) { fails++; console.log(`Replacement char in ${path.relative(root, f)}`); }
}

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/import\s*{([^}]+)}\s*from\s*['"](\.[^'"]+)['"]/g)) {
    const target = path.resolve(path.dirname(f), m[2]);
    if (!fs.existsSync(target)) { fails++; console.log(`Missing module ${m[2]} from ${path.relative(root, f)}`); continue; }
    const have = exported.get(target);
    for (const raw of m[1].split(',')) {
      const name = raw.trim().split(/\s+as\s+/)[0];
      if (name && !have.has(name)) { fails++; console.log(`Missing export "${name}" in ${path.relative(root, target)} (imported by ${path.relative(root, f)})`); }
    }
  }
}

console.log(fails ? `FAILED with ${fails} issue(s)` : 'Static checks passed');
process.exit(fails ? 1 : 0);
