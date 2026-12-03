// Renderiza un video HTML (lib/engine.js) cuadro a cuadro con Chromium y lo codifica con ffmpeg.
//
//   node render.js anselmo/index.html out/anselmo.mp4 [--fps 60] [--workers 4] [--from 0 --to 10] [--scale 1]
//   node render.js anselmo/index.html --stills 1,5.5,12 --dir out/stills   (cuadros sueltos para revisar)
//   node render.js anselmo/index.html --cues out/anselmo-cues.json        (solo exporta las marcas de sonido)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf('--' + k);
  return i >= 0 ? args[i + 1] : d;
};
const html = path.resolve(args[0]);
const out = args[1] && !args[1].startsWith('--') ? path.resolve(args[1]) : null;
const fps = +opt('fps', 60);
const workers = +opt('workers', 4);
const scale = +opt('scale', 1);
const quality = +opt('q', 93);

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
  await page.goto('file://' + html);
  const info = await page.evaluate(() => V.ready());
  const cdp = await page.context().newCDPSession(page);
  return { page, cdp, info };
}

async function grab(p, t, format = 'jpeg') {
  await p.page.evaluate((t) => new Promise((r) => { V.seek(t); requestAnimationFrame(() => r()); }), t);
  const { data } = await p.cdp.send('Page.captureScreenshot', { format, quality: format === 'jpeg' ? quality : undefined, optimizeForSpeed: true });
  return Buffer.from(data, 'base64');
}

function encoder(file) {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-r', String(fps), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  const write = (buf) => new Promise((r) => (ff.stdin.write(buf) ? r() : ff.stdin.once('drain', r)));
  return { write, end: () => { ff.stdin.end(); return done; } };
}

(async () => {
  const browser = await chromium.launch({ args: ['--disable-web-security', '--allow-file-access-from-files', '--force-color-profile=srgb'] });
  const first = await openPage(browser);
  const D = first.info.duration;

  if (opt('cues')) {
    fs.writeFileSync(path.resolve(opt('cues')), JSON.stringify({ duration: D, cues: first.info.cues }, null, 1));
    console.log('cues:', first.info.cues.length, 'duración', D);
    await browser.close();
    return;
  }

  if (opt('stills')) {
    const dir = path.resolve(opt('dir', 'out/stills'));
    fs.mkdirSync(dir, { recursive: true });
    for (const s of opt('stills').split(',')) {
      const buf = await grab(first, parseFloat(s), 'png');
      fs.writeFileSync(path.join(dir, `${path.basename(path.dirname(html))}-${(+s).toFixed(2)}.png`), buf);
    }
    console.log('stills en', dir);
    await browser.close();
    return;
  }

  const from = +opt('from', 0);
  const to = Math.min(+opt('to', D), D);
  const total = Math.round((to - from) * fps);
  const per = Math.ceil(total / workers);
  const tmp = out + '.parts';
  fs.mkdirSync(tmp, { recursive: true });
  const t0 = Date.now();
  let doneFrames = 0;
  const pages = [first];
  for (let i = 1; i < workers; i++) pages.push(await openPage(browser));

  await Promise.all(pages.map(async (p, w) => {
    const a = w * per;
    const b = Math.min(total, a + per);
    if (a >= b) return;
    const enc = encoder(path.join(tmp, `part${w}.mp4`));
    for (let f = a; f < b; f++) {
      await enc.write(await grab(p, from + f / fps));
      doneFrames++;
      if (doneFrames % 120 === 0) process.stdout.write(`\r${doneFrames}/${total} cuadros · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    await enc.end();
  }));
  await browser.close();

  const list = pages.map((_, w) => path.join(tmp, `part${w}.mp4`)).filter((f) => fs.existsSync(f));
  fs.writeFileSync(path.join(tmp, 'list.txt'), list.map((f) => `file '${f}'`).join('\n'));
  await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', out], { stdio: 'inherit' })
    .on('close', (c) => (c === 0 ? res() : rej(new Error('concat ' + c)))));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\nlisto: ${out} · ${total} cuadros en ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})().catch((e) => { console.error(e); process.exit(1); });
