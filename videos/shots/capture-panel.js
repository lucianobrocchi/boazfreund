const { chromium, devices } = require('playwright');
(async () => {
  const out = process.argv[2];
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto('http://127.0.0.1:5173/panel/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${out}/mw-panel-login.png` });
  const pw = page.locator('input[type=password]');
  if (await pw.count()) { await pw.fill('dev'); await pw.press('Enter'); await page.waitForTimeout(2000); }
  await page.screenshot({ path: `${out}/mw-panel-hoy.png`, fullPage: true });
  for (const t of ['Menú', 'Promos', 'Envíos', 'Números']) {
    const tab = page.getByRole('tab', { name: t });
    if (await tab.count()) { await tab.first().click(); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/mw-panel-${t}.png`, fullPage: true }); }
    else console.log('no tab', t);
  }
  const demo = page.getByText(/Ver cómo queda/);
  if (await demo.count()) { await demo.first().click(); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/mw-panel-stats-demo.png`, fullPage: true }); }
  else console.log('no demo button');
  await browser.close();
})();
