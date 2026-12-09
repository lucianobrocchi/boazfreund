#!/usr/bin/env python3
"""Arma preview/ (vista previa tipo perfil de Instagram) a partir de out/ y CAPTIONS.md.

Uso: python3 build-preview.py   (después de `node render.js`)
Convierte reels a 720p livianos, portadas y fijas a JPEG, y escribe preview/data.js
con los textos de CAPTIONS.md para que la vista previa y el documento no se desfasen.
"""
import json, re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT, PRE = ROOT / 'out', ROOT / 'preview'
MEDIA = PRE / 'media'
MEDIA.mkdir(parents=True, exist_ok=True)

def run(*a):
    subprocess.run(a, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def jpg(src, dst, w):
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        run('ffmpeg', '-y', '-i', str(src), '-vf', f'scale={w}:-2:flags=lanczos', '-q:v', '3', str(dst))

def mp4(src, dst):
    if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
        run('ffmpeg', '-y', '-i', str(src), '-vf', 'scale=720:-2:flags=lanczos', '-c:v', 'libx264',
            '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', str(dst))

# Textos desde CAPTIONS.md: secciones "## NN · Tipo · Título  *(se publica …)*"
md = (ROOT / 'CAPTIONS.md').read_text()
caps = {}
for block in re.split(r'\n(?=## \d\d · )', md)[1:]:
    head, *rest = block.split('\n')
    num = head[3:5]
    body = '\n'.join(rest).split('\n---')[0]
    cap = '\n'.join(l[2:] if l.startswith('> ') else '' for l in body.split('\n') if l.startswith('>'))
    paras = [' '.join(p.split('\n')).strip() for p in body.split('\n\n')]
    notes = [p.strip('*').strip().replace('`', '') for p in paras if p.startswith('*') and p.endswith('*') and not p.startswith('**')]
    order = re.search(r'\((?:se publica )?(\d+)\.º', head)
    title = re.sub(r'\s*\*\(.*$', '', head).split(' · ', 2)[2].strip()
    caps[num] = {'title': title, 'caption': cap.strip(), 'notes': notes,
                 'order': int(order.group(1)) if order else None}

items = []
for f in sorted((OUT / 'reels').glob('*.mp4')):
    n = f.stem[:2]
    mp4(f, MEDIA / f.name)
    jpg(OUT / 'covers' / (f.stem + '.png'), MEDIA / (f.stem + '.jpg'), 720)
    items.append({'n': n, 'kind': 'reel', 'name': f.stem, 'video': 'media/' + f.name,
                  'poster': 'media/' + f.stem + '.jpg'})
posts = {}
for f in sorted((OUT / 'posts').glob('*.png')):
    stem = re.sub(r'-\d\d$', '', f.stem)
    jpg(f, MEDIA / (f.stem + '.jpg'), 900)
    posts.setdefault(stem, []).append('media/' + f.stem + '.jpg')
for stem, imgs in posts.items():
    items.append({'n': stem[:2], 'kind': 'carousel' if len(imgs) > 1 else 'post', 'name': stem, 'images': imgs})

items.sort(key=lambda x: x['n'])
for it in items:
    it.update(caps.get(it['n'], {}))
(PRE / 'data.js').write_text('window.FEED = ' + json.dumps(items, ensure_ascii=False, indent=1) + ';\n')
print(len(items), 'piezas ·', sum(p.stat().st_size for p in MEDIA.iterdir()) // 1024, 'KB de medios')
