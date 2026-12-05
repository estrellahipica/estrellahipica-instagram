// Downloads the site's data (the web is a Streamlit app: the JSON names arrive at runtime, not in the HTML).
// prog/hojas only load on the page of a current jornada (?jornada=<HIP>-DD-MM-AAAA), so this opens the jornada
// page for each hipodromo (HCH, CHS, VSC, CHC) for today in Chile, then tomorrow, until both files are caught.
// Saves trabajo/prog.json and trabajo/hojas.json. Usage: bash datos.sh [AAAA-MM-DD]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const HIPS = ['HCH', 'CHS', 'VSC', 'CHC'];
const p2 = n => String(n).padStart(2, '0');

(async () => {
  const out = path.join(__dirname, 'trabajo');
  fs.mkdirSync(out, { recursive: true });
  const base = process.argv[2] ? new Date(process.argv[2] + 'T12:00:00Z') : new Date(Date.now() - 3 * 3600e3);
  const days = [0, 1].map(k => new Date(base.getTime() + k * 86400e3));
  const browser = await chromium.launch();
  const found = {};
  let jornada = '';
  for (const d of days) {
    for (const h of HIPS) {
      if (found.prog && found.hojas) break;
      const j = `${h}-${p2(d.getUTCDate())}-${p2(d.getUTCMonth() + 1)}-${d.getUTCFullYear()}`;
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const got = {};
      page.on('response', async r => {
        const m = r.url().match(/\/static\/(prog|hojas)\.[A-Za-z0-9_-]+\.json/);
        if (m && r.ok() && !got[m[1]]) {
          try { got[m[1]] = { url: r.url(), body: await r.body() }; } catch (e) {}
        }
      });
      await page.goto('https://estrellahipica.cl/?jornada=' + j, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
      const t0 = Date.now();
      while ((!got.prog || !got.hojas) && Date.now() - t0 < 25000) await page.waitForTimeout(1000);
      await page.close();
      console.log(`${j}: prog ${got.prog ? 'si' : 'no'}, hojas ${got.hojas ? 'si' : 'no'}`);
      if (got.prog && got.hojas) {
        jornada = j;
        for (const k of ['prog', 'hojas']) { fs.writeFileSync(path.join(out, k + '.json'), got[k].body); found[k] = got[k].url; }
      }
    }
    if (found.prog && found.hojas) break;
  }
  await browser.close();
  for (const k of ['prog', 'hojas']) {
    console.log(found[k] ? `${k}: OK ${found[k]} (${fs.statSync(path.join(out, k + '.json')).size} bytes) -> trabajo/${k}.json` : `${k}: NO ENCONTRADO`);
  }
  if (jornada) console.log(`Primera jornada con datos: ${jornada} (puede haber otras el mismo dia: revisar prog.json)`);
  process.exit(found.prog && found.hojas ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
