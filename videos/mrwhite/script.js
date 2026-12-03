/* Mr. White Burgers — línea de tiempo del video (60 fps, 1080x1920) */
const { tl, $, $$ } = V;
V.duration = 63;
V.build(() => {
const EXPO = 'expo.out', BACK = 'back.out(1.6)';

/* ---------- utilidades de escena ---------- */
function show(sel, a, b) {
  tl.set(sel, { autoAlpha: 1 }, a);
  if (b != null) tl.set(sel, { autoAlpha: 0 }, b);
}
function lines(sel, t, opts = {}) {
  const ls = $$(sel + ' .ln');
  ls.forEach((l) => { if (!l.querySelector('.mask')) { const m = document.createElement('span'); m.className = 'mask'; const p = document.createElement('span'); p.className = 'piece'; p.innerHTML = l.innerHTML; l.innerHTML = ''; m.appendChild(p); l.appendChild(m); } });
  const ps = $$(sel + ' .ln .piece');
  tl.fromTo(ps, { yPercent: 135, rotate: opts.rot ?? 4 }, { yPercent: 0, rotate: 0, duration: opts.dur || 0.9, ease: EXPO, stagger: opts.stagger ?? 0.09 }, t);
  if (opts.out != null) tl.to(ps, { yPercent: -115, duration: 0.5, ease: 'power3.in', stagger: 0.05 }, opts.out);
  V.cue(t, opts.sfx || 'whoosh', 0.7);
  return ps;
}
/* Cortina diagonal de tres colores. Devuelve el instante en que tapa todo. */
function wipe(t, colors, from, to) {
  ['#wA', '#wB', '#wC'].forEach((id, i) => {
    tl.set(id, { background: colors[i], rotate: -8, autoAlpha: 1 }, t);
    tl.fromTo(id, { y: 3000 }, { y: -3000, duration: 1.0, ease: 'power3.inOut' }, t + i * 0.08);
    tl.set(id, { autoAlpha: 0 }, t + i * 0.08 + 1.0);
  });
  const cover = t + 0.16 + 0.5;
  if (from) tl.set(from, { autoAlpha: 0 }, cover);
  if (to) tl.set(to, { autoAlpha: 1 }, cover);
  V.cue(t + 0.05, 'swoosh', 0.9);
  return cover;
}
/* Cámara: lleva el punto F (px de escena) al punto T con zoom s. */
function cam(sel, t, s, F, T, dur = 0.9, ease = 'power3.inOut') {
  F = F || { x: 540, y: 960 }; T = T || F;
  tl.to(sel, { scale: s, x: T.x - F.x * s, y: T.y - F.y * s, duration: dur, ease }, t);
  V.cue(t, 'zoom', 0.35);
}
/* Posición (px del escenario) de un elemento dentro de la pantalla del teléfono */
function at(el, phoneSel, dx = 0.5, dy = 0.5) {
  const ph = $(phoneSel);
  const z = 1.5487;
  let x = 0, y = 0, n = el;
  while (n && !n.classList.contains('z')) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return { x: ph.offsetLeft + 18 + (x + el.offsetWidth * dx) * z, y: ph.offsetTop + 18 + (y + el.offsetHeight * dy) * z };
}
/* Mide algo con un acordeón abierto (para tocar botones que quedan más abajo) */
function measureOpen(acc, fn) {
  const h = acc.scrollHeight;
  acc.style.height = h + 'px';
  const r = fn(h);
  acc.style.height = '0px';
  return r;
}
function typing(el, from, to, t0, opts = {}) {
  const del = opts.del ?? 16, cps = opts.cps ?? 10, gap = opts.gap ?? 0.3, until = opts.until ?? 99;
  const tDel = from.length / del;
  V.hook((t) => {
    const k = t - t0;
    let s = from;
    if (k > 0) s = from.slice(0, Math.max(0, from.length - Math.floor(k * del)));
    if (k > tDel + gap) s = to.slice(0, Math.min(to.length, Math.floor((k - tDel - gap) * cps)));
    const caret = t > t0 - 0.2 && t < t0 + until ? '<i class="caret" style="height:15px;width:1.5px;vertical-align:-2px"></i>' : '';
    el.innerHTML = s + caret;
  });
  for (let i = 0; i < to.length; i++) V.cue(t0 + tDel + gap + (i + 0.5) / cps, 'key', 0.3);
}
function pop(sel, t, sfx = 'pop', gain = 0.5) {
  tl.fromTo(sel, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'back.out(2)' }, t);
  V.cue(t, sfx, gain);
}

/* =========================================================
   S1 · GANCHO
   ========================================================= */
const MSGS = [
  ['Tomi', '#E36B3C', '¿Qué hamburguesas tienen?', '21:02'],
  ['Belu', '#3D7FC4', '¿Cuánto sale la doble?', '21:02'],
  ['Rami', '#3FA96B', '¿Llegan a Los Hornos?', '21:03'],
  ['Flor', '#B04BD0', '¿Tienen promo hoy? 🍔', '21:03'],
  ['Juan', '#E3A13C', 'Pasame la carta porfa 🙏', '21:04'],
  ['Maca', '#D94B6A', '¿La Oklahoma lleva bacon?', '21:04'],
  ['Lauti', '#2EA8A0', '¿Cuánto es el envío?', '21:05'],
  ['Sol', '#6B6BD9', '¿Hasta qué hora toman?', '21:05'],
  ['Gonza', '#E36B3C', '¿Hay Coca de 1,5?', '21:06'],
];
const chat = $('#chat');
MSGS.forEach(([w, c, txt, h]) => {
  const b = document.createElement('div');
  b.className = 'bub';
  b.innerHTML = `<div class="who" style="color:${c}">${w}</div><div class="txt">${txt}</div><div class="hr">${h}</div>`;
  chat.appendChild(b);
});
show('#s1', 0, null);
gsap.set(['#s1big', '#s1dim', '#s3t2', '#s3ph', '#scrB', '#scrC', '#s5ph2', '#zap', '#veil', '#sheet', '#vHoy', '#vPro', '#prm', '#saved'], { autoAlpha: 0 });
const bubs = $$('#chat .bub');
const times = [0.12, 0.45, 0.75, 1.02, 1.26, 1.47, 1.66, 1.83, 1.98];
bubs.forEach((b, i) => {
  tl.fromTo(b, { scale: 0.5, autoAlpha: 0, y: 40 }, { scale: 1, autoAlpha: 1, y: 0, duration: 0.45, ease: BACK }, times[i]);
  V.cue(times[i], 'pop', 0.55 + 0.03 * i);
});
V.hook((t) => {
  let n = 0; times.forEach((x) => { if (t >= x) n++; });
  const prev = times[Math.max(0, n - 1)] || 0;
  const k = V.ease('power3.out')(V.clamp((t - prev) / 0.4));
  const vis = 7;
  const shift = Math.max(0, n - vis) - (n > vis ? 1 - k : 0);
  chat.style.transform = `translateY(${-Math.max(0, shift) * 186}px)`;
});
V.counter($('#unreadN'), { from: 0, to: 63, start: 0.1, dur: 2.3, ease: 'power1.in' });
tl.fromTo('.unread', { y: -80, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: EXPO }, 0);
tl.fromTo('#s1dim', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 2.25);
tl.to('.chatwrap', { scale: 0.92, filter: 'blur(8px)', duration: 0.8, ease: 'power2.out' }, 2.25);
tl.set('#s1big', { autoAlpha: 1 }, 2.3);
lines('#s1big', 2.32, { stagger: 0.11, sfx: 'impact' });
tl.fromTo('#s1big', { scale: 1.06 }, { scale: 1, duration: 2.6, ease: 'power2.out' }, 2.32);

/* =========================================================
   S2 · MARCA
   ========================================================= */
let c = wipe(4.3, ['#F0C832', '#8E1D12', '#0A0A0A'], '#s1', '#s2');
const S2 = c;
tl.fromTo('#s2rays', { rotate: 0, scale: 0.7 }, { rotate: 50, scale: 1.1, duration: 5, ease: 'none' }, S2);
tl.fromTo('#s2rays', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, S2);
tl.fromTo('#s2chars', { scale: 0, rotate: -14, y: 60 }, { scale: 1, rotate: 0, y: 0, duration: 1.0, ease: 'elastic.out(1, 0.55)' }, S2 + 0.1);
V.cue(S2 + 0.1, 'impact', 0.9);
tl.fromTo('#w1', { yPercent: 120 }, { yPercent: 0, duration: 0.8, ease: EXPO }, S2 + 0.55);
tl.fromTo('#w2', { yPercent: 120 }, { yPercent: 0, duration: 0.8, ease: EXPO }, S2 + 0.75);
V.cue(S2 + 0.55, 'whoosh', 0.7);
tl.fromTo('#s2city', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6 }, S2 + 1.1);
tl.to(['#s2word', '#s2city'], { autoAlpha: 0, y: -60, duration: 0.4, ease: 'power2.in' }, S2 + 2.2);
tl.to('#s2chars', { scale: 0.7, y: -60, duration: 0.8, ease: 'power3.inOut' }, S2 + 2.2);
tl.fromTo('#pillars .pill', { x: 900, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.8, ease: EXPO, stagger: 0.18 }, S2 + 2.5);
[0, 1, 2].forEach((i) => V.cue(S2 + 2.5 + i * 0.18, 'swish', 0.45));
tl.from('#pillars .ic', { scale: 0, rotate: -90, duration: 0.6, ease: 'back.out(2)', stagger: 0.18 }, S2 + 2.75);

/* =========================================================
   S3 · MENÚ: toda la carta en un solo lugar
   ========================================================= */
c = wipe(S2 + 4.5, ['#8E1D12', '#F0C832', '#0A0A0A'], '#s2', '#s3');
const S3 = c;
show('#s3chap', S3, null);
tl.fromTo('#s3chap', { x: -400 }, { x: 0, duration: 0.8, ease: EXPO }, S3 + 0.1);
const S3b = S3 + 4.6;
lines('#s3t1', S3 + 0.15, { out: S3b - 0.4 });
const BURG = [
  ['curri_white_negro', 'Curri White', 13500], ['obrera_negro', 'Obrera', 12500], ['chesse_joa_negro', 'La Cheese Joa', 12000],
  ['big_white_negro', 'Big White', 13500], ['oklahoma_negro', 'Oklahoma White', 13500], ['joa_white_negro', 'La Joa White', 13500],
];
const DRINK = [['bebidas/coca-cola-1-5l', 'Coca-Cola', 2500], ['bebidas/aquarius-15', 'Aquarius', 3500], ['bebidas/sprite-225', 'Sprite', 2500]];
const card = ([img, nm, pr]) => `<div class="bc"><img src="img/${img}.webp" alt="" /><div class="nm">${nm}</div><div class="pr"><small>desde</small>${V.money(pr)}</div></div>`;
$('#rowA').innerHTML = [...BURG, ...BURG].map(card).join('');
const mixB = [BURG[4], DRINK[0], BURG[3], DRINK[1], BURG[5], DRINK[2], BURG[0], BURG[1]];
$('#rowB').innerHTML = [...mixB, ...mixB].map(card).join('');
tl.fromTo('#belt', { y: 900, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: EXPO }, S3 + 0.35);
tl.fromTo('#rowA', { x: 0 }, { x: -900, duration: 6, ease: 'none' }, S3 + 0.35);
tl.fromTo('#rowB', { x: -1400 }, { x: -500, duration: 6, ease: 'none' }, S3 + 0.35);
V.cue(S3 + 0.35, 'whoosh', 0.5);
// contador de precios
tl.fromTo('#count', { scale: 0.6, autoAlpha: 0, y: 80 }, { scale: 1, autoAlpha: 1, y: 0, duration: 0.7, ease: BACK }, S3 + 1.8);
V.counter($('#countN'), { from: 0, to: 27, start: S3 + 1.9, dur: 1.3, ease: 'power2.out' });
V.cue(S3 + 1.9, 'riser', 0.5); V.cue(S3 + 3.2, 'ding', 0.8);
tl.to('#belt', { filter: 'brightness(0.45) blur(2px)', duration: 0.6 }, S3 + 1.8);
const CHIPS = [
  ['Simple', 'k', 70, 830], ['Doble', 'y', 400, 800], ['Triple', 'k', 720, 840],
  ['+ Bacon', 'r', 40, 1540], ['+ Cheddar', 'y', 600, 1560], ['Medallón 110 gr', 'k', 110, 1690],
  ['Con papas 🍟', 'y', 580, 1710], ['Coca-Cola', 'r', 330, 1830],
];
$('#chips').innerHTML = CHIPS.map(([t, k, x, y]) => `<div class="chip ${k}" style="left:${x}px;top:${y}px">${t}</div>`).join('');
const chipEls = $$('#chips .chip');
chipEls.forEach((ch, i) => {
  const t = S3 + 2.5 + i * 0.1;
  tl.fromTo(ch, { scale: 0, autoAlpha: 0, rotate: (i % 2 ? 1 : -1) * 18 }, { scale: 1, autoAlpha: 1, rotate: (i % 2 ? 1 : -1) * 3, duration: 0.55, ease: 'back.out(2.2)' }, t);
  V.cue(t, 'pop', 0.4);
});
V.hook((t) => {
  const k = t - (S3 + 2.5);
  if (k < 0) return;
  chipEls.forEach((ch, i) => { ch.style.translate = `0 ${Math.sin(k * 2.2 + i) * 8}px`; });
});
tl.to(['#belt', '#count', '#chips'], { scale: 0.86, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, S3b - 0.45);
// los clientes ven todo
tl.set('#s3t2', { autoAlpha: 1 }, S3b);
lines('#s3t2', S3b + 0.05);
tl.set('#s3ph', { autoAlpha: 1 }, S3b);
tl.fromTo('#s3ph', { y: 1400, rotate: 6 }, { y: 0, rotate: 0, duration: 1.0, ease: EXPO }, S3b + 0.15);
tl.to('#s3shot', { y: -2030, duration: 1.0, ease: 'power3.inOut' }, S3b + 1.15);
tl.to('#s3shot', { y: -3440, duration: 0.9, ease: 'power3.inOut' }, S3b + 2.45);
tl.to('#s3shot', { y: -9110, duration: 1.0, ease: 'power3.inOut' }, S3b + 3.5);
V.cue(S3b + 1.15, 'swish', 0.3); V.cue(S3b + 2.45, 'swish', 0.3); V.cue(S3b + 3.5, 'swish', 0.3);
['#c1', '#c2', '#c3', '#c4'].forEach((id, i) => {
  const t = S3b + [1.6, 2.2, 2.9, 3.9][i];
  tl.fromTo(id, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.55, ease: 'back.out(2)' }, t);
  V.cue(t, 'pop', 0.5);
});

/* =========================================================
   S4 · PEDIDO
   ========================================================= */
c = wipe(S3b + 5.0, ['#F0C832', '#0A0A0A', '#0A0A0A'], '#s3', '#s4');
const S4 = c;
lines('#s4t', S4 + 0.1);
tl.fromTo('#s4sub', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: EXPO }, S4 + 0.55);
tl.fromTo('#s4ph', { y: 1400, rotate: -6 }, { y: 0, rotate: 0, duration: 1.0, ease: EXPO }, S4 + 0.2);
gsap.set('#kn', { left: 'calc(3px + (100% - 6px) / 3)' });
const L4 = $('#cam4');
const P4 = (el, dx, dy) => at(el, '#s4ph', dx, dy);
cam('#cam4', S4 + 1.0, 1.18, { x: 540, y: 1250 }, { x: 540, y: 1350 });
// 1 · triple
let p = P4($('#sgT')); V.tap(L4, p.x, p.y, S4 + 1.5);
tl.to('#kn', { left: 'calc(3px + 2 * (100% - 6px) / 3)', duration: 0.4, ease: 'back.out(1.4)' }, S4 + 1.55);
tl.set('#sgD', { attr: { class: '' } }, S4 + 1.65);
tl.set('#sgT', { attr: { class: 'on' } }, S4 + 1.65);
V.counter($('#price'), { from: 15000, to: 16500, start: S4 + 1.6, dur: 0.45, fmt: V.money });
V.cue(S4 + 1.6, 'tick', 0.4);
// 2 · extras → bacon
p = P4($('#xtH')); V.tap(L4, p.x, p.y, S4 + 2.25);
const xH = $('#xpand').scrollHeight;
tl.to('#xpand', { height: xH, duration: 0.45, ease: 'power3.out' }, S4 + 2.3);
V.cue(S4 + 2.3, 'swish', 0.35);
const posOpen = measureOpen($('#xpand'), () => ({ plus: P4($('#bPlus')), ag: P4($('#agBtn')) }));
V.tap(L4, posOpen.plus.x, posOpen.plus.y, S4 + 2.95);
tl.set('#bq', { textContent: '1' }, S4 + 3.0);
V.counter($('#price'), { from: 16500, to: 17300, start: S4 + 3.0, dur: 0.4, fmt: V.money });
V.cue(S4 + 3.0, 'tick', 0.4);
// 3 · agregar → vuela al carrito
const TAG = S4 + 3.7;
V.tap(L4, posOpen.ag.x, posOpen.ag.y, TAG);
tl.fromTo('#agBtn', { scale: 1 }, { scale: 0.93, duration: 0.08, yoyo: true, repeat: 1 }, TAG);
{
  const im = $('#pcim'), fab = $('#fab'), f = $('#fly');
  let x0 = 0, y0 = 0, n = im; while (n && n.id !== 'scrA') { x0 += n.offsetLeft; y0 += n.offsetTop; n = n.offsetParent; }
  const sx = x0 + im.offsetWidth / 2 - 35, sy = y0 + im.offsetHeight / 2 - 35;
  const ex = fab.offsetLeft + 29 - 35, ey = fab.offsetTop + 29 - 35;
  tl.set(f, { autoAlpha: 1, left: sx, top: sy, scale: 1.8 }, TAG + 0.05);
  V.hook((tt) => {
    const kk = V.clamp((tt - TAG - 0.05) / 0.6);
    if (kk <= 0 || kk >= 1) return;
    const e = V.ease('power2.inOut')(kk);
    f.style.left = V.lerp(sx, ex, e) + 'px';
    f.style.top = V.lerp(sy, ey, e) - Math.sin(e * Math.PI) * 90 + 'px';
  });
  tl.to(f, { scale: 0.3, rotate: 25, duration: 0.6, ease: 'power2.in' }, TAG + 0.05);
  tl.set(f, { autoAlpha: 0 }, TAG + 0.65);
  tl.set('#badge', { textContent: '3' }, TAG + 0.65);
  tl.fromTo('#fab', { scale: 1.4 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.4)' }, TAG + 0.65);
  V.cue(TAG + 0.65, 'blip', 0.7);
}
// carrito
const T4a = S4 + 4.75;
cam('#cam4', T4a - 0.5, 1, { x: 540, y: 960 }, null, 0.5);
p = P4($('#fab')); V.tap(L4, p.x, p.y, T4a);
tl.set('#scrB', { autoAlpha: 1 }, T4a + 0.15);
tl.fromTo('#scrB', { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: 'power3.out' }, T4a + 0.15);
V.cue(T4a + 0.15, 'swish', 0.4);
p = P4($('#zn1')); V.tap(L4, p.x, p.y, T4a + 1.0);
tl.set('#zn1', { attr: { class: 'zn on' } }, T4a + 1.05);
V.counter($('#tot'), { from: 37300, to: 39300, start: T4a + 1.1, dur: 0.5, fmt: V.money });
V.cue(T4a + 1.1, 'tick', 0.4);
// WhatsApp
const T4b = T4a + 1.85;
p = P4($('#wab')); V.tap(L4, p.x, p.y, T4b);
tl.set('#scrC', { autoAlpha: 1 }, T4b + 0.15);
tl.fromTo('#scrC', { yPercent: 100 }, { yPercent: 0, duration: 0.6, ease: 'power3.out' }, T4b + 0.15);
V.cue(T4b + 0.15, 'swish', 0.4);
const wm = $('#wmsg');
$('#wrep').style.top = (wm.offsetTop + wm.offsetHeight + 12) + 'px';
cam('#cam4', T4b + 0.55, 1.55, P4(wm, 0.5, 0.62), { x: 540, y: 1010 }, 1.0);
tl.fromTo('#wmsg', { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.55, ease: 'back.out(1.4)' }, T4b + 0.75);
V.cue(T4b + 0.75, 'send', 0.9);
tl.to('#ticks', { color: '#34B7F1', duration: 0.2 }, T4b + 1.5);
tl.fromTo('#wrep', { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: BACK }, T4b + 2.2);
V.cue(T4b + 2.2, 'receive', 0.8);
pop('#c5', T4b + 1.0);
pop('#c6', T4b + 1.7);

/* =========================================================
   S5 · PANEL
   ========================================================= */
c = wipe(T4b + 3.2, ['#8E1D12', '#14110A', '#14110A'], '#s4', '#s5');
const S5 = c;
show('#s5chap', S5, null);
tl.fromTo('#s5chap', { x: -400 }, { x: 0, duration: 0.8, ease: EXPO }, S5 + 0.1);
const MENU = [
  ['Curri White', 13500, 15000, 16500], ['Obrera', 12500, 14000, 15500], ['La Cheese Joa', 12000, 13000, 15000],
  ['Big White', 13500, 15000, 16500], ['Oklahoma White', 13500, 15000, 16500, 'ok'], ['La Joa White', 13500, 15000, 16000],
];
$('#mrows').innerHTML = MENU.map(([n, s, d, t, id]) => `<div class="mrow" ${id ? 'id="okRow"' : ''}><div class="n">${n.toUpperCase()}</div><div class="p" ${id ? 'id="okP"' : ''}>Simple ${V.money(s)} · Doble ${V.money(d)} · Triple ${V.money(t)}</div><div class="chev" ${id ? 'id="okChev"' : ''}>⌄</div>${id ? `<div class="mx" id="okMx"><div class="fs"><div class="f"><label>Simple</label><div class="in">13.500</div></div><div class="f"><label>Doble</label><div class="in" id="okD">15.000</div></div><div class="f"><label>Triple</label><div class="in">16.500</div></div></div></div>` : ''}</div>`).join('');
const SWB = ['Curri White', 'Obrera', 'La Cheese Joa', 'Big White', 'Oklahoma White', 'La Joa White'];
$('#swB').innerHTML = SWB.slice(0, 4).map((n) => `<div class="sw"><div class="n">${n.toUpperCase()}</div><div class="st">disponible</div></div>`).join('');
$('#swX').innerHTML = [['Medallón 110 gr', 'Asado'], ['Cheddar', '2 fetas'], ['Bacon', '', 'bac']].map(([n, d, id]) => `<div class="sw" ${id ? 'id="swBac"' : ''}><div class="n">${n.toUpperCase()}${d ? `<small>${d}</small>` : ''}</div><div class="st" ${id ? 'id="swBacSt"' : ''}>disponible</div></div>`).join('');
lines('#s5t', S5 + 0.15);
tl.fromTo('#s5ph', { y: 1500, rotate: 6 }, { y: 0, rotate: 0, duration: 1.1, ease: EXPO }, S5 + 0.35);
tl.from('#mrows .mrow', { x: 120, autoAlpha: 0, duration: 0.6, ease: EXPO, stagger: 0.06 }, S5 + 0.9);
function step(id, t0, t1) {
  tl.fromTo(id, { autoAlpha: 0, y: 80, scale: 0.8 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(1.8)' }, t0);
  tl.to(id, { autoAlpha: 0, y: -40, duration: 0.3, ease: 'power2.in' }, t1);
  V.cue(t0, 'swish', 0.45);
}
function saved(t, dur = 1.1) {
  tl.fromTo('#saved', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: BACK }, t);
  tl.to('#saved', { autoAlpha: 0, duration: 0.3 }, t + dur);
  V.cue(t, 'success', 0.6);
}
function tab(on, off, view, prev, t) {
  tl.set(off, { attr: { class: '' } }, t);
  tl.set(on, { attr: { class: 'on' } }, t);
  tl.to(prev, { autoAlpha: 0, x: -40, duration: 0.25, ease: 'power2.in' }, t);
  tl.fromTo(view, { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power3.out' }, t + 0.15);
  V.cue(t, 'swish', 0.3);
}
const L5 = $('#cam5');
const P5 = (el, dx, dy) => at(el, '#s5ph', dx, dy);
// 1 · precios
const T5a = S5 + 2.2;
step('#st1', T5a - 0.2, T5a + 2.75);
p = P5($('#okRow'), 0.5, 0.5); V.tap(L5, p.x, p.y, T5a + 0.3);
const mxH = $('#okMx').scrollHeight;
tl.to('#okMx', { height: mxH, duration: 0.45, ease: 'power3.out' }, T5a + 0.35);
tl.set('#okRow', { attr: { class: 'mrow op' } }, T5a + 0.35);
tl.to('#okChev', { rotate: 180, duration: 0.3 }, T5a + 0.35);
const okDpos = measureOpen($('#okMx'), () => P5($('#okD')));
cam('#cam5', T5a + 0.45, 1.45, okDpos, { x: 540, y: 1000 }, 0.8);
V.tap(L5, okDpos.x, okDpos.y, T5a + 1.15);
tl.set('#okD', { attr: { class: 'in on' } }, T5a + 1.2);
typing($('#okD'), '15.000', '16.000', T5a + 1.3, { cps: 9, until: 1.4 });
tl.set('#okD', { attr: { class: 'in' } }, T5a + 2.3);
tl.set('#okP', { textContent: 'Simple $13.500 · Doble $16.000 · Triple $16.500' }, T5a + 2.35);
saved(T5a + 2.35);
// 2 · sin stock
const T5b = T5a + 3.0;
step('#st2', T5b, T5b + 2.45);
cam('#cam5', T5b - 0.35, 1, { x: 540, y: 960 }, null, 0.6);
p = P5($('#tbHoy')); V.tap(L5, p.x, p.y, T5b + 0.25);
tab('#tbHoy', '#tbMen', '#vHoy', '#vMen', T5b + 0.3);
tl.from('#vHoy .sw', { x: 80, autoAlpha: 0, duration: 0.5, ease: EXPO, stagger: 0.04 }, T5b + 0.4);
const bacPos = P5($('#swBacSt'));
cam('#cam5', T5b + 0.7, 1.4, bacPos, { x: 700, y: 1020 }, 0.7);
V.tap(L5, bacPos.x, bacPos.y, T5b + 1.35);
tl.set('#swBac', { attr: { class: 'sw no' } }, T5b + 1.4);
tl.set('#swBacSt', { attr: { class: 'st no' }, textContent: 'SIN STOCK' }, T5b + 1.4);
tl.fromTo('#swBacSt', { scale: 1.3 }, { scale: 1, duration: 0.45, ease: 'back.out(2.5)' }, T5b + 1.4);
saved(T5b + 1.7, 0.8);
// 3 · promos
const T5c = T5b + 2.6;
step('#st3', T5c, T5c + 3.75);
cam('#cam5', T5c - 0.15, 1, { x: 540, y: 960 }, null, 0.5);
p = P5($('#tbPro')); V.tap(L5, p.x, p.y, T5c + 0.3);
tab('#tbPro', '#tbHoy', '#vPro', '#vHoy', T5c + 0.35);
// la tarjeta de promo todavía no existe: el botón está donde va a ir la promo
const addY0 = $('#addp').offsetTop, prmH = $('#prm').offsetHeight + 10;
gsap.set('#addp', { y: -prmH });
p = P5($('#addp')); p.y -= prmH * 1.5487; V.tap(L5, p.x, p.y, T5c + 0.95);
tl.to('#veil', { autoAlpha: 1, duration: 0.3 }, T5c + 1.1);
tl.set('#sheet', { autoAlpha: 1 }, T5c + 1.1);
tl.fromTo('#sheet', { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: 'power3.out' }, T5c + 1.1);
V.cue(T5c + 1.1, 'swish', 0.35);
cam('#cam5', T5c + 1.2, 1.32, P5($('#days')), { x: 540, y: 1180 }, 0.8);
V.type($('#pName'), 'Promo Lunes', T5c + 1.45, 14, true);
for (let i = 0; i < 11; i++) V.cue(T5c + 1.48 + i / 14, 'key', 0.28);
p = P5($('#dL')); V.tap(L5, p.x, p.y, T5c + 2.45);
tl.set('#dL', { attr: { class: 'on' } }, T5c + 2.5);
tl.set('#pName', { attr: { class: 'in' } }, T5c + 2.45);
p = P5($('#pSave')); V.tap(L5, p.x, p.y, T5c + 3.0);
tl.to('#sheet', { yPercent: 100, duration: 0.4, ease: 'power3.in' }, T5c + 3.15);
tl.to('#veil', { autoAlpha: 0, duration: 0.3 }, T5c + 3.3);
cam('#cam5', T5c + 3.15, 1, { x: 540, y: 960 }, null, 0.6);
tl.to('#addp', { y: 0, duration: 0.45, ease: 'power3.out' }, T5c + 3.45);
tl.fromTo('#prm', { scale: 0.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.55, ease: 'back.out(1.8)' }, T5c + 3.5);
saved(T5c + 3.55, 0.9);
// 4 · se ve en la web
const T5d = T5c + 4.1;
tl.to('#s5t .piece', { yPercent: -115, duration: 0.45, ease: 'power3.in', stagger: 0.05 }, T5d - 0.2);
tl.to('#s5ph', { x: -245, y: -40, rotate: -5, scale: 0.84, duration: 0.9, ease: 'power3.inOut' }, T5d + 0.1);
tl.set('#s5ph2', { autoAlpha: 1 }, T5d + 0.2);
tl.fromTo('#s5ph2', { x: 900, y: -40, rotate: 14, scale: 0.84 }, { x: 245, y: -40, rotate: 5, scale: 0.84, duration: 1.0, ease: 'expo.out' }, T5d + 0.2);
V.cue(T5d + 0.2, 'swoosh', 0.6);
tl.set('#zap', { autoAlpha: 1 }, T5d + 0.35);
lines('#zap', T5d + 0.35, { sfx: 'whoosh' });
const TL = T5d + 1.4;
const pbH = $('#pb').scrollHeight;
tl.to('#pb', { height: pbH, duration: 0.55, ease: 'back.out(1.3)' }, TL);
tl.from('#pb .bx', { scale: 0, rotate: -20, duration: 0.6, ease: 'back.out(2.2)' }, TL + 0.15);
tl.set('#wPrice', { textContent: '$16.000' }, TL + 0.3);
tl.fromTo('#wPrice', { scale: 1.5, color: '#FFFFFF' }, { scale: 1, color: '#F0C832', duration: 0.6, ease: 'back.out(2)' }, TL + 0.3);
tl.set('#wBacon', { attr: { class: 'xr no' } }, TL + 0.45);
tl.set('#wBaconE', { textContent: 'SIN STOCK' }, TL + 0.45);
V.cue(TL, 'zap', 0.9); V.cue(TL + 0.3, 'pop', 0.5);

/* =========================================================
   S6 · NÚMEROS
   ========================================================= */
c = wipe(T5d + 3.3, ['#F0C832', '#0A0A0A', '#0A0A0A'], '#s5', '#s6');
const S6 = c;
show('#s6chap', S6, null);
tl.fromTo('#s6chap', { x: -400 }, { x: 0, duration: 0.8, ease: EXPO }, S6 + 0.1);
lines('#s6t', S6 + 0.15);
// KPIs
tl.fromTo('#d1', { y: 300, autoAlpha: 0, rotateX: -20 }, { y: 0, autoAlpha: 1, rotateX: 0, duration: 0.9, ease: EXPO }, S6 + 0.8);
V.counter($('#kV'), { from: 0, to: 5263200, start: S6 + 1.0, dur: 2.0, fmt: V.money, ease: 'power3.out' });
V.counter($('#kP'), { from: 0, to: 204, start: S6 + 1.3, dur: 1.6 });
V.counter($('#kT'), { from: 0, to: 25800, start: S6 + 1.5, dur: 1.6, fmt: V.money });
tl.from('#d1 .up', { scale: 0, duration: 0.5, ease: 'back.out(2.5)' }, S6 + 2.4);
V.cue(S6 + 1.0, 'riser', 0.6); V.cue(S6 + 2.95, 'cash', 0.9);
// por día de la semana
const DAYS = [['Lun', 0], ['Mar', 0], ['Mié', 21], ['Jue', 29], ['Vie', 51], ['Sáb', 64], ['Dom', 39]];
$('#bars').innerHTML = DAYS.map(([d, v]) => `<div class="bw">${v ? '' : '<div class="cl">cerrado</div>'}<div class="b ${v === 64 ? 'hi' : ''} ${v ? '' : 'off'}" style="height:${v ? (v / 64) * 100 : 6}%"></div><div class="d">${d}</div></div>`).join('') + '<div class="tip" id="tip">Sábado<b>64 pedidos</b></div>';
{
  const bw = $$('#bars .bw')[5];
  $('#tip').style.left = (bw.offsetLeft + bw.offsetWidth / 2 - 210) + 'px';
  $('#tip').style.top = '-110px';
}
$('#hb').innerHTML = [['19', 12], ['20', 30], ['21', 38], ['22', 20]].map(([h, v]) => `<div class="${v === 38 ? 'hi' : ''}" style="height:${(v / 38) * 100}%"><span>${h}h</span></div>`).join('');
tl.fromTo('#d2', { y: 300, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: EXPO }, S6 + 2.4);
tl.from('#bars .b', { scaleY: 0, duration: 0.8, ease: 'back.out(1.3)', stagger: 0.06 }, S6 + 2.8);
for (let i = 0; i < 7; i++) V.cue(S6 + 2.8 + i * 0.06, 'tick', 0.22);
tl.from('#tip', { scale: 0, y: 30, transformOrigin: '50% 100%', duration: 0.5, ease: 'back.out(2)' }, S6 + 3.6);
tl.from('#hb div', { scaleY: 0, duration: 0.6, ease: 'back.out(1.5)', stagger: 0.06 }, S6 + 3.3);
V.cue(S6 + 3.6, 'pop', 0.5);
// qué se vende
const RANK = [['oklahoma_negro', 'Oklahoma White', 74], ['curri_white_negro', 'Curri White', 57], ['obrera_negro', 'Obrera', 46], ['big_white_negro', 'Big White', 43], ['chesse_joa_negro', 'La Cheese Joa', 37]];
$('#rank').innerHTML = RANK.map((r) => `<div class="rk"><img src="img/${r[0]}.webp"><div class="x"><div class="nm">${r[1]}<span>${r[2]} u.</span></div><div class="tr"><i style="width:${(r[2] / 74) * 100}%"></i></div></div></div>`).join('');
tl.fromTo('#d3', { y: 300, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: EXPO }, S6 + 4.3);
tl.from('#rank .rk', { x: 100, autoAlpha: 0, duration: 0.6, ease: EXPO, stagger: 0.1 }, S6 + 4.6);
tl.from('#rank .tr i', { scaleX: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, S6 + 4.8);
tl.from(['#szS', '#szD', '#szT'], { scaleX: 0, duration: 0.7, ease: 'power3.out', stagger: 0.15 }, S6 + 5.2);
V.cue(S6 + 4.6, 'swish', 0.35);
// de dónde llegan
const CH = [['Instagram', 52, 'linear-gradient(90deg,#F58529,#DD2A7B,#8134AF)'], ['Directo', 24, '#9A9A9A'], ['Facebook', 11, '#1877F2'], ['Google', 7, '#F0C832'], ['WhatsApp', 6, '#25D366']];
$('#chans').innerHTML = CH.map(([n, v, col]) => `<div class="chn"><div class="lb"><i style="background:${col}"></i>${n}</div><div class="br"><i style="width:${(v / 52) * 100}%;background:${col}"></i></div><div class="pc">${v}%</div></div>`).join('');
tl.fromTo('#d4', { y: 300, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: EXPO }, S6 + 6.0);
tl.from('#chans .br i', { scaleX: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }, S6 + 6.3);
tl.from('#d4 .ins', { scale: 0.6, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)' }, S6 + 6.9);
V.cue(S6 + 6.3, 'swish', 0.4); V.cue(S6 + 6.9, 'pop', 0.5);
// cómo lo reciben
const segs = [[0.40, '#F0C832'], [0.34, '#9A9A9A'], [0.14, '#E0622F'], [0.12, '#8E1D12']];
const R = 110, C = 2 * Math.PI * R;
let acc = 0;
$('#donut').innerHTML = segs.map(([f, col], i) => { const s = `<circle cx="140" cy="140" r="${R}" fill="none" stroke="${col}" stroke-width="44" stroke-dasharray="0 ${C}" stroke-dashoffset="${-acc * C}" id="dn${i}"/>`; acc += f; return s; }).join('');
tl.fromTo('#d5', { y: 300, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: EXPO }, S6 + 7.6);
segs.forEach(([f], i) => tl.to('#dn' + i, { attr: { 'stroke-dasharray': `${f * C - 4} ${C}` }, duration: 0.6, ease: 'power2.out' }, S6 + 7.9 + i * 0.2));
tl.from('#d5 .big2', { scale: 0.5, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.25 }, S6 + 8.1);
V.cue(S6 + 7.9, 'swish', 0.4); V.cue(S6 + 8.1, 'pop', 0.5); V.cue(S6 + 8.35, 'cash', 0.6);
// cámara que baja por el tablero (se mide después de cargar el contenido)
const camY = (id) => { const e = $(id); return Math.min(0, -(e.offsetTop + e.offsetHeight + 110 - 1920)); };
tl.to('#s6t', { autoAlpha: 0, y: -60, duration: 0.5, ease: 'power2.in' }, S6 + 4.1);
tl.fromTo('#topfade', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, S6 + 4.2);
tl.to('#cam', { y: camY('#d3'), duration: 1.0, ease: 'power3.inOut' }, S6 + 4.2);
tl.to('#cam', { y: camY('#d4'), duration: 1.0, ease: 'power3.inOut' }, S6 + 5.9);
tl.to('#cam', { y: camY('#d5'), duration: 1.0, ease: 'power3.inOut' }, S6 + 7.5);
V.cue(S6 + 4.2, 'whoosh', 0.3); V.cue(S6 + 5.9, 'whoosh', 0.3); V.cue(S6 + 7.5, 'whoosh', 0.3);

/* =========================================================
   S7 · RESUMEN
   ========================================================= */
c = wipe(S6 + 9.5, ['#8E1D12', '#F0C832', '#F0C832'], '#s6', '#s7');
const S7 = c;
['.r1', '.r2', '.r3'].forEach((r, i) => {
  const t = S7 + 0.1 + i * 0.7;
  tl.fromTo(`#s7 ${r} .ck`, { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(2)' }, t);
  lines(`#s7 ${r}`, t + 0.05, { sfx: 'pop' });
});
tl.to('#s7', { scale: 1.04, duration: 3.2, ease: 'none' }, S7);

/* =========================================================
   S8 · CIERRE
   ========================================================= */
c = wipe(S7 + 2.9, ['#0A0A0A', '#8E1D12', '#0A0A0A'], '#s7', '#s8');
const S8 = c;
tl.fromTo('#s8rays', { rotate: 0, autoAlpha: 0 }, { rotate: 30, autoAlpha: 0.7, duration: 4.4, ease: 'none' }, S8);
lines('#s8t', S8 + 0.05, { sfx: 'impact' });
tl.fromTo('#s8sub', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: EXPO }, S8 + 0.7);
tl.fromTo('#cta', { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.7, ease: 'back.out(1.8)' }, S8 + 1.0);
V.cue(S8 + 1.0, 'success', 0.8);
const ctaEl = $('#cta');
$$('#s8 .rings i').forEach((r, i) => {
  Object.assign(r.style, { left: ctaEl.offsetLeft + 'px', top: ctaEl.offsetTop + 'px', width: ctaEl.offsetWidth + 'px', height: ctaEl.offsetHeight + 'px' });
  [0, 1].forEach((k) => { const t = S8 + 1.5 + i * 0.65 + k * 1.3; tl.set(r, { scale: 1, autoAlpha: 0.9 }, t); tl.to(r, { scale: 1.45, autoAlpha: 0, duration: 1.3, ease: 'power2.out' }, t); });
});
tl.to('#cta', { scale: 1.05, duration: 0.6, yoyo: true, repeat: 3, ease: 'sine.inOut' }, S8 + 1.7);
tl.fromTo('#case', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: EXPO }, S8 + 1.4);
V.duration = Math.ceil((S8 + 4.4) * 10) / 10;
});
