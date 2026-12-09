// Kit compartido: marca de Cobalt, íconos, contadores, tipeo, clips de video cuadro a cuadro y control de tiempo.
(function () {
  let uid = 0;

  // Logotipo de la web (header de cobalt-b82.pages.dev). La "O" es un ojo con pupila.
  // variant: "light" (sobre fondo oscuro), "dark" (sobre papel), "white" (sobre cobalto).
  function wordmark(variant) {
    const id = 'eye' + (++uid);
    const letters = variant === 'dark' ? '#05060a' : '#fff';
    const o = variant === 'white' ? '#fff' : variant === 'dark' ? '#2b4eff' : '#4a68ff';
    return `<svg viewBox="0 -16 6274 1032" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="1154" y="-56" width="1152" height="1112"><rect x="1154" y="-56" width="1152" height="1112" fill="#fff"/><circle class="pupil" cx="1893.3" cy="500" r="216.7" fill="#000"/></mask></defs>
<path fill="${o}" d="M2266 500C2266 819.9 2062.3 1016 1730 1016C1397.7 1016 1194 819.9 1194 500C1194 180.1 1397.7 -16 1730 -16C2062.3 -16 2266 180.1 2266 500Z" mask="url(#${id})"/>
<g fill="${letters}">
<path d="M1048.9 326L791.8 326C749.8 226.7 663.9 176.1 536 176.1C347.3 176.1 250.2 286.2 250.2 500C250.2 713.8 347.3 823.9 536 823.9C663.9 823.9 749.8 773.3 791.8 674L1048.9 674C986.8 889.5 802.9 1016 536 1016C203.7 1016 0 819.9 0 500C0 180.1 203.7 -16 536 -16C802.9 -16 986.8 110.5 1048.9 326Z"/>
<path d="M2460 0L3021.1 0C3205.2 0 3318 106.4 3318 280.1C3318 348.1 3300.7 405.8 3268.5 450.9C3333.8 504.5 3370 586.4 3370 689.9C3370 882.2 3245.1 1000 3041.3 1000L2460 1000ZM2696 196L2696 379.8L3001.1 379.8C3045.1 379.8 3067.8 348.6 3067.8 287.9C3067.8 227.3 3045.1 196 3001.1 196ZM2696 560.2L2696 800.1L3016.3 800.1C3081.3 800.1 3114.8 759.3 3114.8 680.1C3114.8 600.9 3081.3 560.2 3016.3 560.2Z"/>
<path d="M3466 1000L3941 0L4071 0L4546 1000L4290 1000L4185.5 780L3795.2 780L3690.7 1000ZM3875.3 611.4L4105.4 611.4L3990.3 369.2Z"/>
<path d="M4700 0L4936 0L4936 804L5390 804L5390 1000L4700 1000Z"/>
<path d="M5384 0L6274 0L6274 196L5947 196L5947 1000L5711 1000L5711 196L5384 196Z"/>
</g></svg>`;
  }

  // Isotipo (favicon): la "O" con la pupila corrida.
  function mark(variant) {
    const id = 'mk' + (++uid);
    const o = variant === 'white' ? '#fff' : variant === 'dark' ? '#2b4eff' : '#4a68ff';
    return `<svg viewBox="-20 -36 1112 1072" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-40" y="-56" width="1152" height="1112"><rect x="-40" y="-56" width="1152" height="1112" fill="#fff"/><circle class="pupil" cx="699.3" cy="500" r="216.7" fill="#000"/></mask></defs>
<path fill="${o}" mask="url(#${id})" d="M1072 500C1072 819.9 868.3 1016 536 1016C203.7 1016 0 819.9 0 500C0 180.1 203.7 -16 536 -16C868.3 -16 1072 180.1 1072 500Z"/></svg>`;
  }

  const I = {
    wa: '<path d="M3.5 20.5 5 16.3A8.5 8.5 0 1 1 8.1 19.2L3.5 20.5Z"/><path d="M9 8.6c.2-.5.6-.6 1-.6.3 0 .5.1.6.4l.7 1.6c.1.3 0 .6-.2.8l-.5.5c.5 1 1.3 1.8 2.3 2.3l.5-.5c.2-.2.5-.3.8-.2l1.6.7c.3.1.4.3.4.6 0 .4-.1.8-.6 1-1.5.8-4.5-.4-6.2-2.6C8.4 11.7 8.4 9.8 9 8.6Z"/>',
    cart: '<path d="M3 4h2.2l2.2 11h10.3l2-8H6.3"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z"/><path d="M9 4v14M15 6v14"/>',
    phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.2 1.2 0 0 1 0 1.7l-6.5 6.5a1.2 1.2 0 0 1-1.7 0L3.5 12.2Z"/><circle cx="8.3" cy="8.3" r="1.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12l1-8Z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19.5 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowup: '<path d="M7 17 17 7M8 7h9v9"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    card: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>',
    users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 5.2a3.4 3.4 0 0 1 0 6.6M18 14.8c2 .7 3.2 2.4 3.6 5.2"/>',
    bank: '<path d="M3 9.5 12 4l9 5.5H3ZM5 9.5v8M9.7 9.5v8M14.3 9.5v8M19 9.5v8M3 20h18"/>',
    tv: '<rect x="2.5" y="4.5" width="19" height="12.5" rx="2"/><path d="M8 20.5h8"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/>',
    car: '<path d="M4 16.5V12l2-5h12l2 5v4.5"/><path d="M4 12h16"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/>',
    burger: '<path d="M4 10a8 6 0 0 1 16 0H4Z"/><path d="M3.5 13.5h17M5 17h14a1 1 0 0 1-1 2.5H6A1 1 0 0 1 5 17Z"/>',
    store: '<path d="M3.5 9.5 5 4h14l1.5 5.5"/><path d="M3.5 9.5a2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.8 0 2.8 2.8 0 0 0 5.6 0"/><path d="M5 12.5V20h14v-7.5"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    google: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12h8.3M12 12v-.1"/>'
  };
  function icon(name, sw) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;
  }

  function mount() {
    document.querySelectorAll('[data-wordmark]').forEach(el => { el.innerHTML = wordmark(el.dataset.wordmark); });
    document.querySelectorAll('[data-mark]').forEach(el => { el.innerHTML = mark(el.dataset.mark); });
    document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon, el.dataset.sw); });
  }

  const clamp = x => Math.max(0, Math.min(1, x));
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const nf = new Intl.NumberFormat('es-AR');

  // Contadores: data-count="desde,hasta,inicio,duración" (+ data-pre / data-suf)
  // Tipeo:      data-type="texto" data-s="inicio" data-d="duración"
  // Clips:      <img data-clip="nombre" data-at="segundo de entrada" data-off="segundo del video" data-speed="1">
  function builtins(t) {
    document.querySelectorAll('[data-count]').forEach(el => {
      const [a, b, s, d] = el.dataset.count.split(',').map(Number);
      el.textContent = (el.dataset.pre || '') + nf.format(Math.round(a + (b - a) * easeOut(clamp((t - s) / d)))) + (el.dataset.suf || '');
    });
    document.querySelectorAll('[data-type]').forEach(el => {
      const txt = el.dataset.type, s = +el.dataset.s, d = +el.dataset.d;
      el.textContent = txt.slice(0, Math.round(txt.length * clamp((t - s) / d)));
    });
    const waits = [];
    const frames = window.__clipFrames || {};
    document.querySelectorAll('img[data-clip]').forEach(el => {
      const name = el.dataset.clip, n = frames[name];
      if (!n) return;
      const at = +(el.dataset.at || 0), off = +(el.dataset.off || 0), sp = +(el.dataset.speed || 1);
      let k = Math.round((Math.max(0, t - at) * sp + off) * 30);
      if (el.hasAttribute('data-loop')) k = ((k % n) + n) % n;
      const i = Math.max(1, Math.min(n, k + 1));
      const src = `../../.cache/frames/${name}/f_${String(i).padStart(5, '0')}.jpg`;
      if (el.getAttribute('src') !== src) { el.setAttribute('src', src); waits.push(el.decode().catch(() => {})); }
    });
    return Promise.all(waits);
  }

  // Lleva TODAS las animaciones CSS al segundo t (determinístico, para renderizar cuadro a cuadro).
  window.__seek = async function (t) {
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
    await builtins(t);
    if (window.onSeek) window.onSeek(t);
  };

  // Vista previa en el navegador: corre en tiempo real y repite.
  function preview() {
    if (window.__rendering) return;
    const dur = parseFloat(document.body.dataset.duration || '0');
    if (!dur) return;
    const t0 = performance.now();
    (function loop() { window.__seek(((performance.now() - t0) / 1000) % dur); requestAnimationFrame(loop); })();
  }

  window.Kit = { wordmark, mark, icon };
  function start() {
    mount();
    const s = document.createElement('script');
    s.src = '../../.cache/frames/manifest.js';
    s.onload = s.onerror = preview;
    document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
