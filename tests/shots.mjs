// Browser checks via Playwright (borrowed from the server repo's tools). Not part of `npm test`: needs Brave/Chromium.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire('C:/Users/Hy4per/Documents/FiveM-rp/tools/package.json')('playwright');
const url = pathToFileURL(resolve(root, 'index.html')).href;
const out = resolve(root, '.impeccable/review');
mkdirSync(out, { recursive: true });

// --allow-file-access-from-files: module scripts do not load from file:// otherwise (the real site is served over http).
const browser = await chromium.launch({
  executablePath: process.env.BRAVE_PATH || `${process.env.LOCALAPPDATA}/BraveSoftware/Brave-Browser/Application/brave.exe`,
  args: ['--allow-file-access-from-files'],
});
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) failures.push(msg); };
const hiddenCount = (page) => page.evaluate(() => [...document.querySelectorAll('[data-strike]')].filter((e) => getComputedStyle(e).opacity !== '1').length);
const total = (page) => page.evaluate(() => document.querySelectorAll('[data-strike]').length);

async function run(name, ctxOpts, fn) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...ctxOpts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Count flash animations from page start: a single late opacity read cannot see a 380 ms flash.
  await page.addInitScript(() => { window.__flashes = 0; const a = Element.prototype.animate; Element.prototype.animate = function (...x) { if (this.classList.contains('storm-flash')) window.__flashes++; return a.apply(this, x); }; });
  await page.goto(url);
  await page.waitForTimeout(1500);
  await fn(page);
  check(errors.length === 0, `${name}: no page errors ${errors.join('; ')}`);
  await ctx.close();
}

await run('motion', {}, async (page) => {
  await page.screenshot({ path: resolve(out, 'storm.png') });
  check(await page.evaluate(() => document.documentElement.classList.contains('js') && !!document.querySelector('.storm-flash')), 'motion: storm initialised (js class kept, flash overlay present)');
  check((await total(page)) > 0, 'motion: page has [data-strike] elements');
  // Sections in the first viewport queue behind the 4 s flash limiter, so only the hero (full-screen strike) is due at 1500 ms.
  check(await page.evaluate(() => getComputedStyle(document.querySelector('[data-strike="hero"]')).opacity === '1'), 'motion: hero lit after 1500 ms');
  check((await page.evaluate(() => window.__flashes)) >= 1, 'motion: page-load strike fired a flash');
});

await run('reduced motion', { reducedMotion: 'reduce' }, async (page) => {
  const flash = await page.evaluate(() => [...document.querySelectorAll('.storm-flash')].map((e) => Number(getComputedStyle(e).opacity)));
  check(flash.every((o) => o === 0) && (await page.evaluate(() => window.__flashes)) === 0, `reduced motion: no flash animation ran (${flash.length} overlay(s))`);
  check((await total(page)) > 0 && (await hiddenCount(page)) === 0, 'reduced motion: all [data-strike] visible');
});

await run('no JS', { javaScriptEnabled: false }, async (page) => {
  check((await total(page)) > 0 && (await hiddenCount(page)) === 0, 'no JS: all [data-strike] visible');
});

await browser.close();
process.exit(failures.length ? 1 : 0);
