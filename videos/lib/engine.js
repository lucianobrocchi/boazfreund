/* Motor de video: una timeline de GSAP en pausa que se mueve cuadro a cuadro.
   Todo lo que se ve en un instante t depende solo de t, así cada cuadro se puede
   renderizar en cualquier orden (y en paralelo). */
(function () {
  const V = (window.V = {
    W: 1080,
    H: 1920,
    duration: 10,
    tl: gsap.timeline({ paused: true }),
    hooks: [],
    cues: [], // marcas de sonido: {t, sfx, gain}
    labels: {},
  });

  gsap.config({ force3D: true });

  V.$ = (s, r = document) => r.querySelector(s);
  V.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  V.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  V.lerp = (a, b, k) => a + (b - a) * k;
  V.ease = (name) => gsap.parseEase(name || 'none');

  V.seek = function (t) {
    V.tl.seek(t, false);
    for (const h of V.hooks) h(t);
  };

  V.hook = (fn) => V.hooks.push(fn);
  V.cue = (t, sfx, gain = 1) => V.cues.push({ t: +t.toFixed(3), sfx, gain });

  /* Números con punto de miles, estilo argentino */
  V.num = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  V.money = (n) => '$' + V.num(n);

  /* Contador que depende solo de t. Varios contadores sobre el mismo elemento se
     encadenan: manda el último que ya arrancó (o el primero, antes de todos). */
  const counters = new Map();
  V.counter = function (el, { from = 0, to, start, dur = 1.2, ease = 'power3.out', fmt = V.num }) {
    if (!counters.has(el)) {
      counters.set(el, []);
      V.hook((t) => {
        const list = counters.get(el);
        let c = list[0];
        for (const x of list) if (t >= x.start) c = x;
        const k = V.clamp((t - c.start) / c.dur);
        el.textContent = c.fmt(V.lerp(c.from, c.to, c.e(k)));
      });
    }
    counters.get(el).push({ from, to, start, dur, e: V.ease(ease), fmt });
    counters.get(el).sort((a, b) => a.start - b.start);
  };

  /* Texto que se escribe solo */
  V.type = function (el, text, start, cps = 18, caret = true) {
    V.hook((t) => {
      const n = Math.floor(V.clamp((t - start) * cps, 0, text.length));
      const blink = caret && t >= start && (n < text.length || Math.floor(t * 2.2) % 2 === 0);
      el.innerHTML = escapeHtml(text.slice(0, n)) + (blink && t > start - 0.4 ? '<i class="caret"></i>' : '');
    });
  };
  function escapeHtml(s) {
    return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }

  /* Separa un texto en palabras/letras dentro de máscaras para revelarlas */
  V.split = function (el, mode = 'words') {
    const text = el.textContent;
    el.textContent = '';
    const parts = mode === 'chars' ? Array.from(text) : text.split(/(\s+)/);
    const out = [];
    parts.forEach((p) => {
      if (/^\s+$/.test(p)) {
        el.appendChild(document.createTextNode(' '));
        return;
      }
      const m = document.createElement('span');
      m.className = 'mask';
      const s = document.createElement('span');
      s.className = 'piece';
      s.textContent = p;
      m.appendChild(s);
      el.appendChild(m);
      out.push(s);
    });
    return out;
  };

  /* Aleatorio con semilla, para partículas repetibles */
  V.rng = function (seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* Toque de dedo: círculo que se aprieta y onda que se expande */
  V.tap = function (layer, x, y, t, opts = {}) {
    const d = document.createElement('div');
    d.className = 'tap';
    d.innerHTML = '<i class="ring"></i><i class="dot"></i>';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    layer.appendChild(d);
    const dot = d.children[1];
    const ring = d.children[0];
    V.tl.fromTo(d, { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, t - 0.25);
    V.tl.to(dot, { scale: 0.78, duration: 0.1, ease: 'power2.in' }, t - 0.03);
    V.tl.to(dot, { scale: 1, duration: 0.25, ease: 'back.out(3)' }, t + 0.08);
    V.tl.fromTo(ring, { scale: 0.4, autoAlpha: 0.9 }, { scale: 2.6, autoAlpha: 0, duration: 0.6, ease: 'expo.out' }, t);
    V.tl.to(d, { autoAlpha: 0, scale: 0.9, duration: 0.25, ease: 'power2.in' }, t + (opts.hold || 0.35));
    V.cue(t, opts.sfx || 'tap', opts.gain || 0.8);
    return d;
  };

  /* La escena se arma recién cuando cargaron fuentes e imágenes, así las medidas son las finales */
  let builder = null;
  V.build = (fn) => { builder = fn; };
  let readyP = null;
  V.ready = function () {
    if (readyP) return readyP;
    readyP = (async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.fonts).filter((f) => f.status !== 'loaded').map((f) => f.load().catch(() => {})));
      const imgs = V.$$('img');
      await Promise.all(imgs.map((i) => (i.complete ? i.decode().catch(() => {}) : new Promise((r) => { i.onload = i.onerror = r; }).then(() => i.decode().catch(() => {})))));
      if (builder) builder();
      V.seek(0);
      return { duration: V.duration, cues: V.cues };
    })();
    return readyP;
  };

  /* Vista previa en el navegador: ?play reproduce en tiempo real, ?t=12.5 congela */
  window.addEventListener('load', async () => {
    const q = new URLSearchParams(location.search);
    if (!q.has('t') && !q.has('play')) return;
    await V.ready();
    if (q.has('t')) V.seek(parseFloat(q.get('t')));
    if (q.has('play')) {
      const t0 = performance.now() - (parseFloat(q.get('play')) || 0) * 1000;
      const loop = () => {
        const t = (performance.now() - t0) / 1000;
        V.seek(t % V.duration);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  });
})();
