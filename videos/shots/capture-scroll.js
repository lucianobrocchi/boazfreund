const { chromium, devices } = require('playwright');
(async () => {
  const [,, name, url, out] = process.argv;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1500);
  const btn = page.getByText(/SÍ, SOY MAYOR/i);
  if (await btn.count()) { await btn.first().click(); await page.waitForTimeout(1500); }
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  const vh = 664; let i = 0;
  for (let y = 0; y < H; y += Math.round(vh * 0.85)) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${name}-s${String(i).padStart(2,'0')}.png` });
    i++;
  }
  console.log(name, H, i);
  await browser.close();
})();
