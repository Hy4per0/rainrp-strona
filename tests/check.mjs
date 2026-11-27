// Consistency checker for the hand-copied parts of the site. No dependencies.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const LANGS = ['pl', 'en', 'fr'];
const langDir = (l) => (l === 'pl' ? '' : l);
const read = (p) => readFileSync(p, 'utf8');
const rel = (root, p) => relative(root, p).split(sep).join('/');

function block(html, name) {
  const m = html.match(new RegExp(String.raw`<!-- shared:${name} -->([\s\S]*?)<!-- /shared:${name} -->`));
  return m ? m[1] : null;
}

// Header compared across pages: current-page marker and per-page switch hrefs are allowed to differ.
const normHeader = (h) => h
  .replace(/\s*aria-current="page"/g, '')
  .replace(/(<a[^>]*data-lang="[a-z]+"[^>]*?)\shref="[^"]*"/g, '$1');

function ids(html) {
  return new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
}

function resolveLink(fromFile, href) {
  const [path, hash] = href.split('#');
  let target = path === '' ? fromFile : resolve(dirname(fromFile), path);
  if (path.endsWith('/') || (existsSync(target) && statSync(target).isDirectory())) target = join(target, 'index.html');
  return { target, hash };
}

export function runChecks(root) {
  const errors = [];
  const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
  const files = [];
  for (const l of LANGS) {
    for (const p of pages) {
      const f = join(root, langDir(l), p);
      if (existsSync(f)) files.push({ lang: l, name: p, file: f });
      else errors.push(`missing translation: ${rel(root, f)}`);
    }
  }

  const cache = new Map();
  const html = (f) => (cache.has(f) ? cache.get(f) : (cache.set(f, existsSync(f) ? read(f) : null), cache.get(f)));

  for (const { lang, name, file } of files) {
    const id = rel(root, file);
    const src = html(file);
    const m = src.match(/<html[^>]*\slang="([^"]*)"/);
    if (!m || m[1] !== lang) errors.push(`${id}: <html lang> should be "${lang}"`);

    for (const l of [...LANGS, 'x-default']) {
      const h = src.match(new RegExp(`<link[^>]*hreflang="${l}"[^>]*href="([^"]*)"`));
      if (!h) { errors.push(`${id}: missing hreflang ${l}`); continue; }
      if (!existsSync(resolveLink(file, h[1]).target)) errors.push(`${id}: hreflang ${l} target missing: ${h[1]}`);
    }

    for (const a of src.matchAll(/<a[^>]*data-lang="([a-z]+)"[^>]*href="([^"]*)"/g)) {
      const want = join(root, langDir(a[1]), name);
      if (resolveLink(file, a[2]).target !== want) errors.push(`${id}: data-lang="${a[1]}" must point to ${rel(root, want)}, got ${a[2]}`);
    }

    for (const a of src.replace(/<link[^>]*rel="alternate"[^>]*>/g, "").matchAll(/\shref="([^"]*)"/g)) {
      const href = a[1];
      if (/^(https?:|mailto:|tel:|data:)/.test(href) || href === '') continue;
      const { target, hash } = resolveLink(file, href);
      const t = html(target);
      if (t === null) { errors.push(`${id}: broken link ${href}`); continue; }
      if (hash && !ids(t).has(hash)) errors.push(`${id}: broken anchor ${href}`);
    }

    if (/fonts\.(googleapis|gstatic)\.com/.test(src)) errors.push(`${id}: external font host`);
    // A bare specifier ('js/x.js') is not a relative path: the module never loads and the storm silently never starts.
    for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]/g)) if (!m[1].startsWith('.')) errors.push(`${id}: bare import specifier ${m[1]}`);
    if (!/property="og:title"/.test(src)) errors.push(`${id}: missing og:title`);
  }

  // Every translation keeps the Polish page's ids, so cross-language anchors and switches resolve.
  for (const { lang, name, file } of files) {
    if (lang === 'pl') continue;
    const plFile = join(root, name);
    const a = ids(html(plFile)), b = ids(html(file));
    const diff = [...a].filter((x) => !b.has(x)).map((x) => `-${x}`).concat([...b].filter((x) => !a.has(x)).map((x) => `+${x}`));
    const mods = (h) => new Set([...h.matchAll(/import\(\s*['"][^'"]*?([\w-]+\.js)['"]/g)].map((m) => m[1]));
    const ma = mods(html(plFile)), mb = mods(html(file));
    const md = [...ma].filter((x) => !mb.has(x)).map((x) => `-${x}`).concat([...mb].filter((x) => !ma.has(x)).map((x) => `+${x}`));
    if (md.length) errors.push(`script mismatch ${rel(root, file)} vs ${name}: ${md.join(' ')}`);
    if (diff.length) errors.push(`id mismatch ${rel(root, file)} vs ${name}: ${diff.join(' ')}`);
  }

  // Shared blocks must match within one language.
  for (const l of LANGS) {
    for (const part of ['header', 'footer']) {
      const group = files.filter((f) => f.lang === l);
      const base = group[0];
      if (!base) continue;
      const norm = (f) => { const b = block(html(f.file), part); return b === null ? null : normHeader(b); };
      const ref = norm(base);
      if (ref === null) errors.push(`${rel(root, base.file)}: no shared:${part} block`);
      for (const f of group.slice(1)) {
        const cur = norm(f);
        if (cur === null) errors.push(`${rel(root, f.file)}: no shared:${part} block`);
        else if (ref !== null && cur !== ref) errors.push(`${part} drift: ${rel(root, base.file)} vs ${rel(root, f.file)}`);
      }
    }
  }

  const cssDir = join(root, 'css');
  const cssFiles = existsSync(cssDir) ? readdirSync(cssDir).filter((f) => f.endsWith('.css')) : [];
  for (const f of cssFiles) {
    const id = `css/${f}`;
    const css = read(join(cssDir, f)).replace(/\/\*[\s\S]*?\*\//g, '');
    const bodies = [...css.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).join(';');
    if (/#[0-9a-fA-F]{3,8}\b/.test(bodies) ||/\bhsla?\(/.test(css)) errors.push(`${id}: non-rgb color (use rgb()/rgba())`);
    if (/fonts\.(googleapis|gstatic)\.com/.test(css)) errors.push(`${id}: external font host fonts.googleapis.com`);
    for (const r of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/opacity\s*:\s*0(\.0+)?\s*(!important\s*)?(;|$)/.test(r[2])) continue;
      for (const sel of r[1].split(',')) {
        if (sel.includes('[data-strike]') && !/(^|[\s>+~])(html)?\.js(?![\w-])/.test(sel.trim())) errors.push(`${id}: [data-strike] hidden outside .js scope: ${sel.trim()}`);
      }
    }
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errs = runChecks(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
  for (const e of errs) console.error(e);
  console.log(errs.length ? `${errs.length} error(s)` : 'ok');
  process.exit(errs.length ? 1 : 0);
}
