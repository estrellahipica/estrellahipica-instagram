// Renders trabajo/*.html to PNG with headless Chromium (Playwright).
// Usage: node render.cjs [name ...]   (no names = all). Posts (post-*) are 1080x1440, stories 1080x1920.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const dir = path.join(__dirname, 'trabajo');
  let names = process.argv.slice(2).flatMap(a => a.split(',')).filter(Boolean);
  if (!names.length) names = fs.readdirSync(dir).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  let failed = 0;
  for (const n of names) {
    const isPost = n.startsWith('post');
    const page = await browser.newPage({ viewport: { width: 1080, height: isPost ? 1440 : 1920 }, deviceScaleFactor: 1 });
    try {
      await page.goto('file://' + path.join(dir, n + '.html'), { waitUntil: 'networkidle', timeout: 30000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(600);
      const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family));
      await page.screenshot({ path: path.join(dir, n + '.png') });
      console.log(`${n} -> OK (fuentes cargadas: ${[...new Set(fonts)].join(', ') || 'NINGUNA - revisar acceso a fonts.googleapis.com'})`);
    } catch (e) {
      failed++;
      console.log(`${n} -> FAILED: ${e.message}`);
    }
    await page.close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
