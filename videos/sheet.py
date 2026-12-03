import sys, glob
from PIL import Image, ImageDraw
files = sys.argv[2:]
out = sys.argv[1]
w, h = 360, 640
cols = 4
rows = (len(files) + cols - 1) // cols
s = Image.new('RGB', (cols * (w + 6), rows * (h + 6)), 'white')
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    lab = f.split('-')[-1].replace('.png', '')
    d.rectangle([0, 0, 70, 26], fill='black'); d.text((4, 6), lab, fill='white')
    s.paste(im, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
s.save(out)
