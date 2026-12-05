// Downloads the site's data (the web is a Streamlit app: the JSON names arrive at runtime, not in the HTML).
// Opens https://estrellahipica.cl in headless Chromium, catches /static/prog.<hash>.json and /static/hojas.<hash>.json
// and saves them as trabajo/prog.json and trabajo/hojas.json. Usage: bash datos.sh
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const out = path.join(__dirname, 'trabajo');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const found = {};
  page.on('response', async r => {
    const m = r.url().match(/\/static\/(prog|hojas)\.[A-Za-z0-9_-]+\.json/);
    if (m && r.ok() && !found[m[1]]) {
      found[m[1]] = r.url();
      try { fs.writeFileSync(path.join(out, m[1] + '.json'), await r.body()); } catch (e) { delete found[m[1]]; }
    }
  });
  await page.goto('https://estrellahipica.cl/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const t0 = Date.now();
  while ((!found.prog || !found.hojas) && Date.now() - t0 < 90000) await page.waitForTimeout(1000);
  // hojas may only load when a race is opened: try the jornada view if still missing
  if (!found.hojas) {
    const d = new Date(Date.now() - 3 * 3600e3), p = n => String(n).padStart(2, '0');
    await page.goto(`https://estrellahipica.cl/?jornada=CHS-${p(d.getUTCDate())}-${p(d.getUTCMonth() + 1)}-${d.getUTCFullYear()}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
    const t1 = Date.now();
    while (!found.hojas && Date.now() - t1 < 60000) await page.waitForTimeout(1000);
  }
  await browser.close();
  for (const k of ['prog', 'hojas']) {
    const f = path.join(out, k + '.json');
    console.log(found[k] ? `${k}: OK ${found[k]} (${fs.statSync(f).size} bytes) -> trabajo/${k}.json` : `${k}: NO ENCONTRADO`);
  }
  process.exit(found.prog && found.hojas ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
