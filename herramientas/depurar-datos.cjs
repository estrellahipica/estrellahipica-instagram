// Debug: why the jornada page does not show the program in a clean headless browser.
// Usage: node herramientas/depurar-datos.cjs HCH-05-12-2026
const { chromium } = require('playwright');
const J = process.argv[2] || 'HCH-05-12-2026';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-CL', timezoneId: 'America/Santiago' });
  const page = await ctx.newPage();
  const ws = [];
  page.on('websocket', w => { w.on('framesent', f => ws.push('> ' + String(f.payload).slice(0, 120).replace(/[^\x20-\x7e]/g, '.'))); });
  const estado = async tag => {
    const r = await page.evaluate(() => ({
      url: location.href,
      prog: !!document.getElementById('eh-prog-datos'),
      hojas: !!document.getElementById('eh-hojas'),
      ls: Object.keys(localStorage),
      texto: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160),
    })).catch(e => ({ error: e.message }));
    const ck = (await ctx.cookies()).map(c => c.name);
    console.log(tag, JSON.stringify({ ...r, cookies: ck }));
  };
  for (const [tag, url, wait] of [['1 jornada directa', `https://estrellahipica.cl/?jornada=${J}`, 30000], ['2 portada', 'https://estrellahipica.cl/', 20000], ['3 jornada otra vez', `https://estrellahipica.cl/?jornada=${J}`, 40000]]) {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => console.log(tag, 'goto error', e.message));
    await page.waitForTimeout(wait);
    await estado(tag);
  }
  console.log('frames enviados por websocket (primeros 6):\n' + ws.slice(0, 6).join('\n'));
  await page.screenshot({ path: 'trabajo/depurar.png' });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
