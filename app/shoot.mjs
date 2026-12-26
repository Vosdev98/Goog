// Foreground-browser screenshot tool for the OLD single-file game.
// rAF runs (page is visible to chromium), so we get real frames — unlike the
// hidden Claude preview tab. Can drive game state via --eval.
//
// Usage:
//   node app/shoot.mjs --url http://127.0.0.1:8137/ --out shot.png [--eval "Game.start()"] [--wait 1500] [--w 1280] [--h 720]
import { chromium } from '@playwright/test';

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : def;
};

const url = opt('--url', 'http://127.0.0.1:8137/');
const out = opt('--out', 'shot.png');
const wait = Number(opt('--wait', '1600'));
const evalStr = opt('--eval', null);
const w = Number(opt('--w', '1280'));
const h = Number(opt('--h', '720'));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});

await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
// a gesture so AudioContext etc. can init
await page.mouse.move(w / 2, h / 2);
let evalErr = null;
if (evalStr) {
  try {
    await page.evaluate(evalStr);
  } catch (e) {
    evalErr = String(e);
  }
}
await page.waitForTimeout(wait);
await page.screenshot({ path: out });
console.log(JSON.stringify({ url, out, evalErr, errors }, null, 2));
await browser.close();
