# Videos de venta: Lo de Anselmo y Mr. White Burgers

Dos videos verticales (1080×1920, 60 fps, ~65 s) para mostrarle a un prospecto cómo funciona el sistema:
tienda o menú online con todos los productos en un solo lugar, panel para cambiar precios, fotos, stock y promos,
y estadísticas de pedidos y plata que entró.

Los videos terminados están en `final/`.

## Cómo está hecho

- Cada video es una página HTML (`anselmo/index.html`, `mrwhite/index.html` + `mrwhite/script.js`) con una
  línea de tiempo de GSAP en pausa. `lib/engine.js` la mueve cuadro a cuadro: lo que se ve en el instante *t*
  depende solo de *t*, así que los cuadros se pueden sacar en paralelo.
- `render.js` abre la página en Chromium (Playwright), saca cada cuadro y lo pasa a ffmpeg.
- La línea de tiempo deja marcas de sonido (`V.cue`). `audio/synth.py` genera la música y los efectos
  (toques, pops, whooshes, caja registradora…) exactamente en esas marcas.
- `build.sh` hace todo junto y deja el MP4 con audio en `final/`.

## Uso

```bash
npm install                      # gsap
./build.sh anselmo               # ~6 min con 3 procesos
./build.sh mrwhite
./build.sh mrwhite --audio-only  # rehace solo el audio sobre el render que ya está en out/

# revisar cuadros sueltos sin renderizar todo
node render.js mrwhite/index.html --stills 3,12.5,30 --dir out/stills
python3 sheet.py out/hoja.png out/stills/*.png

# vista previa en el navegador: mrwhite/index.html?play  o  ?t=12.5
```

Los números del tablero de estadísticas son datos de ejemplo (el video lo aclara en pantalla).
