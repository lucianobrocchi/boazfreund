const { chromium, devices } = require('playwright');
(async () => {
  const [,, name, url, out, clickText] = process.argv;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1200);
  const btn = page.getByText(/SÍ, SOY MAYOR/i);
  if (await btn.count()) { await btn.first().click(); await page.waitForTimeout(1200); }
  if (clickText) { const c = page.getByText(clickText, { exact: false }); console.log('click count', await c.count()); await c.first().click(); await page.waitForTimeout(1500); }
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 500) { await page.evaluate((y) => window.scrollTo(0, y), y); await page.waitForTimeout(150); }
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800);
  const maxH = Math.min(H, 8000);
  await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true, clip: { x: 0, y: 0, width: 390, height: maxH } });
  console.log(name, H);
  await browser.close();
})();
