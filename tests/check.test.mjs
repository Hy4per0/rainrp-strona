import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runChecks } from './check.mjs';

const LANGS = ['pl', 'en', 'fr'];
const dirOf = (l) => (l === 'pl' ? '' : l + '/');

function page(lang, name, { header = '', body = '', langAttr = lang, extraHead = '' } = {}) {
  const up = lang === 'pl' ? '' : '../';
  const alts = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${up}${dirOf(l)}${name}">`).join('')
    + `<link rel="alternate" hreflang="x-default" href="${up}${name}">`;
  const sw = LANGS.map((l) => `<a data-lang="${l}" href="${up}${dirOf(l)}${name}">${l}</a>`).join('');
  return `<!doctype html><html lang="${langAttr}"><head>${alts}<meta property="og:title" content="t">${extraHead}</head><body>`
    + `<!-- shared:header --><header>${header}${sw}</header><!-- /shared:header -->`
    + `<main>${body}</main><!-- shared:footer --><footer>f</footer><!-- /shared:footer --></body></html>`;
}

function fixture(files = {}, names = ['a.html']) {
  const root = mkdtempSync(join(tmpdir(), 'strona-'));
  mkdirSync(join(root, 'css'));
  mkdirSync(join(root, 'en'));
  mkdirSync(join(root, 'fr'));
  writeFileSync(join(root, 'css', 'site.css'), 'body { color: rgb(1,2,3); }');
  for (const n of names) for (const l of LANGS) writeFileSync(join(root, dirOf(l), n), page(l, n));
  for (const [p, c] of Object.entries(files)) writeFileSync(join(root, p), c);
  return root;
}

const has = (errs, s) => errs.some((e) => e.includes(s));

test('clean fixture passes', () => assert.deepEqual(runChecks(fixture()), []));

test('missing translation names the file', () => {
  const root = fixture({}, ['a.html']);
  writeFileSync(join(root, 'b.html'), page('pl', 'b.html'));
  assert.ok(has(runChecks(root), 'en/b.html'));
});

test('header drift names both files', () => {
  const root = fixture({}, ['a.html', 'b.html']);
  writeFileSync(join(root, 'b.html'), page('pl', 'b.html', { header: '<a href="a.html">zmiana</a>' }));
  const errs = runChecks(root);
  assert.ok(errs.some((e) => e.includes('a.html') && e.includes('b.html')));
});

test('aria-current alone is not header drift', () => {
  const root = fixture({}, ['a.html', 'b.html']);
  writeFileSync(join(root, 'b.html'), page('pl', 'b.html', { header: '<a href="a.html" aria-current="page">x</a>' }));
  writeFileSync(join(root, 'a.html'), page('pl', 'a.html', { header: '<a href="a.html">x</a>' }));
  assert.deepEqual(runChecks(root), []);
});

test('broken internal link and dangling anchor', () => {
  const root = fixture({ 'a.html': page('pl', 'a.html', { body: '<a href="nope.html">x</a>' }) });
  assert.ok(has(runChecks(root), 'nope.html'));
  const root2 = fixture({ 'a.html': page('pl', 'a.html', { body: '<a href="#x">x</a>' }) });
  assert.ok(has(runChecks(root2), '#x'));
});

test('anchor present passes', () => {
  const body = '<a href="#x">x</a><p id="x"></p>';
  const root = fixture({ 'a.html': page('pl', 'a.html', { body }), 'en/a.html': page('en', 'a.html', { body }), 'fr/a.html': page('fr', 'a.html', { body }) });
  assert.deepEqual(runChecks(root), []);
});

test('hreflang target missing', () => {
  const bad = page('pl', 'a.html').replace('hreflang="fr" href="fr/a.html"', 'hreflang="fr" href="fr/zz.html"');
  assert.ok(has(runChecks(fixture({ 'a.html': bad })), 'hreflang fr target missing'));
});

test('language switch must keep the same page', () => {
  const bad = page('pl', 'a.html').replace('<a data-lang="en" href="en/a.html">', '<a data-lang="en" href="en/index.html">');
  assert.ok(has(runChecks(fixture({ 'a.html': bad })), 'data-lang'));
});

test('wrong lang attribute', () => {
  const root = fixture({ 'en/a.html': page('en', 'a.html', { langAttr: 'pl' }) });
  assert.ok(has(runChecks(root), 'en/a.html'));
});

test('non-rgb colors in css', () => {
  for (const bad of ['a { color: #fff; }', 'a { background: hsl(1,2%,3%); }']) {
    assert.ok(has(runChecks(fixture({ 'css/site.css': bad })), 'css/site.css'), bad);
  }
  assert.deepEqual(runChecks(fixture({ 'css/site.css': '#main { color: rgb(1,2,3); } a:hover #add { top: 0; }' })), []);
});

test('external font host', () => {
  const root = fixture({ 'css/site.css': '@import url(https://fonts.googleapis.com/css);' });
  assert.ok(has(runChecks(root), 'fonts.googleapis.com'));
});

test('reveal hiding must be scoped to .js', () => {
  assert.ok(has(runChecks(fixture({ 'css/site.css': '[data-strike]:not(.is-lit) { opacity: 0; }' })), 'data-strike'));
  assert.deepEqual(runChecks(fixture({ 'css/site.css': 'html.js [data-strike]:not(.is-lit) { opacity: 0; }' })), []);
});

test('reveal guard catches !important, 0.0 and look-alike .js-* scopes', () => {
  for (const css of ['[data-strike] { opacity: 0 !important; }', '[data-strike] { opacity: 0.0; }', '.js-foo [data-strike] { opacity: 0; }']) {
    assert.ok(has(runChecks(fixture({ 'css/site.css': css })), 'data-strike'), css);
  }
});

test('external font host in html', () => {
  const bad = page('pl', 'a.html', { extraHead: '<link href="https://fonts.gstatic.com/x.woff2">' });
  assert.ok(has(runChecks(fixture({ 'a.html': bad })), 'external font host'));
});

test('bare module specifier in import() is reported', () => {
  const root = fixture({ 'a.html': page('pl', 'a.html', { extraHead: '<script type="module">import(\'js/storm.js\')</script>' }) });
  assert.ok(has(runChecks(root), 'bare import'));
});

test('relative import() passes', () => {
  const sc = (up) => `<script type="module">import('${up}js/storm.js')</script>`;
  const root = fixture({ 'a.html': page('pl', 'a.html', { extraHead: sc('./') }), 'en/a.html': page('en', 'a.html', { extraHead: sc('../') }), 'fr/a.html': page('fr', 'a.html', { extraHead: sc('../') }) });
  assert.deepEqual(runChecks(root), []);
});

test('page without og:title is reported', () => {
  const root = fixture({ 'a.html': page('pl', 'a.html').replace('<meta property="og:title" content="t">', '') });
  assert.ok(has(runChecks(root), 'og:title'));
});

test('id set differing across languages is reported', () => {
  const root = fixture();
  writeFileSync(join(root, 'en', 'a.html'), page('en', 'a.html', { body: '<section id="extra"></section>' }));
  const errs = runChecks(root);
  assert.ok(has(errs, 'id mismatch') && has(errs, 'en/a.html') && has(errs, 'extra'));
});

test('identical id sets across languages pass', () => {
  const root = fixture();
  for (const l of LANGS) writeFileSync(join(root, dirOf(l), 'a.html'), page(l, 'a.html', { body: '<section id="x"></section>' }));
  assert.deepEqual(runChecks(root), []);
});

test('translation must load the same scripts as the Polish page', () => {
  const root = fixture();
  const withJs = (l, up, list) => page(l, 'a.html', { extraHead: '', body: `<script type="module">${list.map((x) => `import('${up}js/${x}.js')`).join(';')}</script>` });
  writeFileSync(join(root, 'a.html'), withJs('pl', './', ['storm', 'frakcje']));
  writeFileSync(join(root, 'en', 'a.html'), withJs('en', '../', ['storm']));
  writeFileSync(join(root, 'fr', 'a.html'), withJs('fr', '../', ['storm', 'frakcje']));
  const errs = runChecks(root);
  assert.ok(has(errs, 'script mismatch') && has(errs, 'en/a.html') && has(errs, 'frakcje') && !has(errs, 'fr/a.html: script'));
});
