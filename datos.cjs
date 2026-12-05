// Downloads the site's data. The web is a Streamlit app: on the page of a jornada (?jornada=<HIP>-DD-MM-AAAA)
// it renders <... id="eh-prog-datos" data-u="./static/prog.<hash>.json"> and <... id="eh-hojas" data-u="./static/hojas.<hash>.json">
// (or the JSON inline in data-p). This opens the jornada page for each hipodromo (HCH, CHS, VSC, CHC), today in
// Chile then tomorrow, reads those attributes and downloads the files to trabajo/prog.json and trabajo/hojas.json.
// Usage: bash datos.sh [AAAA-MM-DD]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const HIPS = ['HCH', 'CHS', 'VSC', 'CHC'];
const p2 = n => String(n).padStart(2, '0');
const WAIT = 45000;

// Looks for both nodes in the page and in its same-origin iframes.
const leer = () => {
  const docs = [document];
  document.querySelectorAll('iframe').forEach(f => { try { if (f.contentDocument) docs.push(f.contentDocument); } catch (e) {} });
  const r = {};
  for (const [k, id] of [['prog', 'eh-prog-datos'], ['hojas', 'eh-hojas']]) {
    for (const d of docs) {
      const n = d.getElementById(id);
      if (n && (n.getAttribute('data-u') || n.getAttribute('data-p'))) { r[k] = { u: n.getAttribute('data-u'), p: n.getAttribute('data-p') }; break; }
    }
  }
  return r;
};

// First choice: the fixed file the site publishes with the names of the current files:
// https://estrellahipica.cl/static/actual.json = {"actualizado": "...", "prog": "prog.<hash>.json", "hojas": "hojas.<hash>.json"}
// It needs no browser. Returns true if both files were downloaded and are valid JSON.
async function desdeActual(out) {
  const BASE = 'https://estrellahipica.cl/static/';
  try {
    const r = await fetch(BASE + 'actual.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) { console.log(`actual.json: HTTP ${r.status} (aun no existe), sigo con el navegador`); return false; }
    const a = JSON.parse(await r.text());
    for (const k of ['prog', 'hojas']) {
      const name = String(a[k] || '').replace(/^\.?\/?(static\/)?/, '');
      if (!/^[\w.-]+\.json$/.test(name)) throw new Error(`actual.json no trae un nombre valido para ${k}: ${a[k]}`);
      const u = BASE + name;
      const f = await fetch(u);
      if (!f.ok) throw new Error(`${k}: HTTP ${f.status} en ${u}`);
      const body = Buffer.from(await f.arrayBuffer());
      JSON.parse(body.toString('utf8'));
      fs.writeFileSync(path.join(out, k + '.json'), body);
      console.log(`${k}: OK ${u} (${body.length} bytes) -> trabajo/${k}.json`);
    }
    console.log(`Fuente: actual.json (actualizado: ${a.actualizado || 'sin fecha'}). prog.json trae todas las jornadas: elegir las de hoy.`);
    return true;
  } catch (e) { console.log('actual.json fallo: ' + e.message + ' -> sigo con el navegador'); return false; }
}

(async () => {
  const out = path.join(__dirname, 'trabajo');
  fs.mkdirSync(out, { recursive: true });
  if (await desdeActual(out)) return;
  const base = process.argv[2] ? new Date(process.argv[2] + 'T12:00:00Z') : new Date(Date.now() - 3 * 3600e3);
  const days = [0, 1].map(k => new Date(base.getTime() + k * 86400e3));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 900 }, locale: "es-CL", timezoneId: "America/Santiago",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });
  let ok = null, last = null;
  for (const d of days) {
    for (const h of HIPS) {
      const j = `${h}-${p2(d.getUTCDate())}-${p2(d.getUTCMonth() + 1)}-${d.getUTCFullYear()}`;
      const page = await ctx.newPage();
      const errs = []; let ws = 0;
      page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 150)); });
      page.on('pageerror', e => errs.push(String(e).slice(0, 150)));
      page.on('websocket', () => ws++);
      const url = 'https://estrellahipica.cl/?jornada=' + j;
      let st = '';
      try { const r = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); st = r ? r.status() : '?'; } catch (e) { st = 'ERROR ' + e.message.slice(0, 80); }
      let got = {};
      const t0 = Date.now();
      while (Date.now() - t0 < WAIT) {
        got = await page.evaluate(leer).catch(() => ({}));
        if (got.prog && got.hojas) break;
        await page.waitForTimeout(1500);
      }
      console.log(`${j}: http ${st}, prog ${got.prog ? 'si' : 'no'}, hojas ${got.hojas ? 'si' : 'no'}`);
      if (got.prog && got.hojas) {
        for (const k of ['prog', 'hojas']) {
          let body;
          if (got[k].u) {
            const u = new URL(got[k].u, 'https://estrellahipica.cl/').href;
            const r = await ctx.request.get(u);
            if (!r.ok()) throw new Error(`${k}: HTTP ${r.status()} en ${u}`);
            body = await r.body(); got[k].url = u;
          } else { body = Buffer.from(got[k].p); got[k].url = '(inline data-p)'; }
          JSON.parse(body.toString('utf8'));   // must be valid JSON
          fs.writeFileSync(path.join(out, k + '.json'), body);
        }
        ok = { j, got };
      } else {
        const txt = await page.evaluate(() => document.body ? document.body.innerText.replace(/\s+/g, ' ').slice(0, 200) : '').catch(() => '');
        last = `  ultimo diagnostico (${j}): websockets ${ws}; texto: "${txt}"; errores consola: ${errs.slice(0, 3).join(' | ') || 'ninguno'}`;
      }
      await page.close();
      if (ok) break;
    }
    if (ok) break;
  }
  // Fallback: open the home page and click today's "Pronóstico" card in the calendar.
  if (!ok) {
    const page = await ctx.newPage();
    await page.goto('https://estrellahipica.cl/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(8000);
    for (const f of [page, ...page.frames()]) {
      try { const b = f.getByText('Pronóstico', { exact: true }).first(); if (await b.count()) { await b.click({ timeout: 5000 }); break; } } catch (e) {}
    }
    let got = {}; const t0 = Date.now();
    while (Date.now() - t0 < WAIT) { got = await page.evaluate(leer).catch(() => ({})); if (got.prog && got.hojas) break; await page.waitForTimeout(1500); }
    console.log(`portada + clic en Pronostico: url ${page.url()}, prog ${got.prog ? 'si' : 'no'}, hojas ${got.hojas ? 'si' : 'no'}`);
    if (got.prog && got.hojas) {
      for (const k of ['prog', 'hojas']) {
        const u = got[k].u ? new URL(got[k].u, 'https://estrellahipica.cl/').href : null;
        const body = u ? await (await ctx.request.get(u)).body() : Buffer.from(got[k].p);
        JSON.parse(body.toString('utf8'));
        fs.writeFileSync(path.join(out, k + '.json'), body); got[k].url = u || '(inline data-p)';
      }
      ok = { j: page.url(), got };
    } else {
      await page.screenshot({ path: path.join(out, 'datos-error.png') }).catch(() => {});
      console.log('  captura de pantalla en trabajo/datos-error.png');
    }
    await page.close();
  }
  await browser.close();
  if (!ok) {
    console.log('prog: NO ENCONTRADO\nhojas: NO ENCONTRADO');
    if (last) console.log(last);
    process.exit(1);
  }
  for (const k of ['prog', 'hojas']) console.log(`${k}: OK ${ok.got[k].url} (${fs.statSync(path.join(out, k + '.json')).size} bytes) -> trabajo/${k}.json`);
  console.log(`Jornada usada: ${ok.j} (prog.json trae todas las jornadas: revisar si hay otras el mismo dia)`);
})().catch(e => { console.error(e); process.exit(1); });
