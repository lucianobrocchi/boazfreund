// Renderiza el feed de Cobalt.
//   node render.js            → todo
//   node render.js 03 07      → solo los archivos cuyo nombre contiene "03" o "07"
// Piezas fijas: src/posts/*.html  → out/posts/<nombre>[-NN].png (cada .frame es una imagen)
// Reels:        src/reels/*.html  → out/reels/<nombre>.mp4 (1080x1920, 30 fps) + out/covers/<nombre>.png
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const FPS = 30;
const PREP_ONLY = process.argv.includes('--prep');
const filters = process.argv.slice(2).filter(a => !a.startsWith('--'));
const pick = f => !filters.length || filters.some(k => f.includes(k));

function ffmpeg(outFile, seconds) {
  return spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-f', 'lavfi', '-t', String(seconds), '-i', 'anullsrc=r=44100:cl=stereo',
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-profile:v', 'high', '-level', '4.1',
    '-c:a', 'aac', '-b:a', '128k', '-shortest', '-movflags', '+faststart',
    outFile
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
}

// Pasa a cuadros JPG (30 fps) cada video que usen los reels: data-clip="nombre" → src/media/nombre.mp4
const { execFileSync } = require('child_process');
function prepareClips(htmlFiles) {
  const cache = path.join(ROOT, '.cache', 'frames');
  fs.mkdirSync(cache, { recursive: true });
  const names = new Set();
  for (const f of htmlFiles) for (const m of fs.readFileSync(f, 'utf8').matchAll(/data-clip="([^"]+)"/g)) names.add(m[1]);
  const manifest = {};
  for (const n of names) {
    const dir = path.join(cache, n);
    if (!fs.existsSync(dir) || !fs.readdirSync(dir).length) {
      fs.mkdirSync(dir, { recursive: true });
      execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(ROOT, 'src', 'media', n + '.mp4'), '-vf', 'fps=30', '-q:v', '2', path.join(dir, 'f_%05d.jpg')]);
    }
    manifest[n] = fs.readdirSync(dir).filter(x => x.endsWith('.jpg')).length;
  }
  fs.writeFileSync(path.join(cache, 'manifest.js'), 'window.__clipFrames = ' + JSON.stringify(manifest) + ';\n');
  return manifest;
}

async function ready(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
}

(async () => {
  if (PREP_ONLY) {
    const rd = path.join(ROOT, 'src', 'reels');
    console.log(prepareClips(fs.readdirSync(rd).filter(f => f.endsWith('.html')).map(f => path.join(rd, f))));
    return;
  }
  const browser = await chromium.launch();
  for (const d of ['posts', 'reels', 'covers']) fs.mkdirSync(path.join(ROOT, 'out', d), { recursive: true });

  // Piezas fijas
  const postDir = path.join(ROOT, 'src', 'posts');
  for (const f of fs.readdirSync(postDir).filter(f => f.endsWith('.html') && pick(f)).sort()) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 1600 }, deviceScaleFactor: 1 });
    await page.goto('file://' + path.join(postDir, f));
    await ready(page);
    const frames = await page.$$('.frame');
    const base = f.replace(/\.html$/, '');
    for (let i = 0; i < frames.length; i++) {
      const name = frames.length > 1 ? `${base}-${String(i + 1).padStart(2, '0')}.png` : `${base}.png`;
      await frames[i].screenshot({ path: path.join(ROOT, 'out', 'posts', name) });
      console.log('post', name);
    }
    await page.close();
  }

  // Reels
  const reelDir = path.join(ROOT, 'src', 'reels');
  const reelFiles = fs.readdirSync(reelDir).filter(f => f.endsWith('.html') && pick(f)).sort();
  const manifest = reelFiles.length ? prepareClips(reelFiles.map(f => path.join(reelDir, f))) : {};
  for (const f of reelFiles) {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    await page.addInitScript(m => { window.__rendering = true; window.__clipFrames = m; }, manifest);
    await page.goto('file://' + path.join(reelDir, f));
    await ready(page);
    const { dur, cover } = await page.evaluate(() => ({
      dur: parseFloat(document.body.dataset.duration), cover: parseFloat(document.body.dataset.cover || '1')
    }));
    const base = f.replace(/\.html$/, '');
    const out = path.join(ROOT, 'out', 'reels', base + '.mp4');
    const ff = ffmpeg(out, dur);
    const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
    const total = Math.round(dur * FPS);
    const t0 = Date.now();
    for (let i = 0; i < total; i++) {
      await page.evaluate(t => window.__seek(t), i / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await done;
    await page.evaluate(t => window.__seek(t), cover);
    await page.screenshot({ path: path.join(ROOT, 'out', 'covers', base + '.png') });
    console.log('reel', base, `${total} cuadros en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    await page.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
