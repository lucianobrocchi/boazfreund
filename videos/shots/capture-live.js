const { chromium, devices } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 3 });
  const page = await ctx.newPage();
  const out = process.argv[2];
  for (const [name, url] of [['anselmo', 'https://lodeanselmo.com.ar/'], ['mrwhite', 'https://mrwhiteburgers.com.ar/']]) {
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${out}/${name}-0.png` });
      const h = await page.evaluate(() => document.body.scrollHeight);
      console.log(name, 'height', h);
    } catch (e) { console.log(name, 'ERR', e.message); }
  }
  await browser.close();
})();
