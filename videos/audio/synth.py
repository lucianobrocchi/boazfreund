"""Música y efectos de sonido del video, generados por código y sincronizados con
las marcas (cues) que exporta la línea de tiempo.

    python3 audio/synth.py out/anselmo-cues.json out/anselmo.wav --style anselmo
    python3 audio/synth.py out/mrwhite-cues.json out/mrwhite.wav --style mrwhite

Todo es determinístico: mismo archivo de marcas → mismo audio.
"""
import json
import sys
import wave

import numpy as np
from scipy import signal

SR = 48000
RNG = np.random.default_rng(7)


# ---------------------------------------------------------------- utilidades
def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def sos(kind, f, order=2):
    nyq = SR / 2
    if kind == 'band':
        return signal.butter(order, [f[0] / nyq, min(f[1] / nyq, 0.99)], btype='band', output='sos')
    return signal.butter(order, min(f / nyq, 0.99), btype=kind, output='sos')


def filt(x, kind, f, order=2):
    return signal.sosfilt(sos(kind, f, order), x)


def sweep_filter(x, kind, f0, f1, order=2, block=256, curve=1.0):
    """Filtro cuyo corte va de f0 a f1 a lo largo del sonido (exponencial)."""
    out = np.zeros_like(x)
    n = len(x)
    zi = None
    for i in range(0, n, block):
        k = (i / max(1, n - 1)) ** curve
        if kind == 'band':
            fc = f0 * (f1 / f0) ** k
            s = sos('band', (fc * 0.7, fc * 1.4), order)
        else:
            s = sos(kind, f0 * (f1 / f0) ** k, order)
        if zi is None:
            zi = np.zeros((s.shape[0], 2))
        y, zi = signal.sosfilt(s, x[i:i + block], zi=zi)
        out[i:i + block] = y
    return out


def env(n, a=0.005, d=0.1, s=0.0, r=0.05, hold=None):
    """Envolvente ADSR (en segundos) de largo n muestras."""
    e = np.zeros(n)
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    H = n - A - D - R if hold is None else int(hold * SR)
    H = max(0, H)
    i = 0
    seg = min(A, n); e[:seg] = np.linspace(0, 1, A)[:seg]; i += seg
    seg = min(D, n - i)
    if seg > 0: e[i:i + seg] = np.linspace(1, s, D)[:seg]; i += seg
    seg = min(H, n - i)
    if seg > 0: e[i:i + seg] = s; i += seg
    seg = min(R, n - i)
    if seg > 0: e[i:i + seg] = np.linspace(s, 0, R)[:seg]
    return e


def expdec(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def saw(freq, n, phase=0.0):
    ph = (phase + np.cumsum(np.full(n, freq) if np.isscalar(freq) else freq) / SR) % 1.0
    return 2 * ph - 1


def sine_sweep(f0, f1, n, curve='exp'):
    if curve == 'exp':
        f = f0 * (f1 / f0) ** np.linspace(0, 1, n)
    else:
        f = np.linspace(f0, f1, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def noise(n):
    return RNG.standard_normal(n)


def pan(x, p):
    """p en -1..1 → estéreo con ley de potencia constante."""
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1)


def add(buf, x, t):
    i = int(round(t * SR))
    if i >= len(buf):
        return
    if x.ndim == 1:
        x = pan(x, 0)
    if i < 0:
        x = x[-i:]; i = 0
    j = min(len(buf), i + len(x))
    buf[i:j] += x[:j - i]


# ---------------------------------------------------------------- efectos
def sfx_pop(rng):
    n = int(0.09 * SR)
    f0 = 900 * (1 + 0.15 * rng.standard_normal())
    x = sine_sweep(f0, f0 * 0.45, n) * expdec(n, 0.025)
    return pan(x * 0.8, rng.uniform(-0.3, 0.3))


def sfx_bubble(rng):
    n = int(0.12 * SR)
    x = sine_sweep(380, 1100, n) * env(n, 0.003, 0.11)
    return pan(x * 0.6, rng.uniform(-0.2, 0.2))


def whoosh(dur, f0, f1, gain=1.0, pan0=-0.5, pan1=0.5):
    n = int(dur * SR)
    x = sweep_filter(noise(n), 'band', f0, f1, order=2)
    e = np.sin(np.linspace(0, np.pi, n)) ** 1.6
    x = x * e
    x /= np.max(np.abs(x)) + 1e-9
    p = np.linspace(pan0, pan1, n)
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1) * gain


def sfx_whoosh(rng):
    return whoosh(0.45, 400, 3500, 0.55, -0.4, 0.4)


def sfx_swoosh(rng):
    w = whoosh(0.8, 250, 5000, 0.75, -0.8, 0.8)
    n = len(w)
    sub = sine_sweep(110, 45, n) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.35
    return w + pan(sub, 0)


def sfx_swish(rng):
    return whoosh(0.25, 1500, 7000, 0.4, -0.2, 0.3)


def sfx_zoom(rng):
    w = whoosh(0.5, 200, 1200, 0.35, 0, 0)
    return w


def sfx_impact(rng):
    n = int(1.3 * SR)
    boom = sine_sweep(120, 38, n) * expdec(n, 0.32)
    crack = filt(noise(n), 'high', 1500) * expdec(n, 0.03) * 0.5
    body = filt(noise(n), 'low', 400) * expdec(n, 0.12) * 0.6
    x = boom + crack + body
    return pan(np.tanh(x * 1.4) * 0.9, 0)


def sfx_tick(rng):
    n = int(0.03 * SR)
    x = np.sin(2 * np.pi * 2400 * np.arange(n) / SR) * expdec(n, 0.006)
    return pan(x * 0.5, rng.uniform(-0.3, 0.3))


def bell(freq, dur=1.2, gain=0.5):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * freq * r * tt) * np.exp(-tt / (dur * d)) for r, a, d in [(1, 1, 0.35), (2.0, 0.45, 0.2), (2.76, 0.3, 0.12), (5.4, 0.15, 0.06)])
    return x * gain * env(n, 0.002, 0.01, 1, 0.05)


def sfx_ding(rng):
    return pan(bell(midi(88), 1.3, 0.45), 0.1)


def sfx_tap(rng):
    n = int(0.06 * SR)
    click = filt(noise(n), 'band', (1800, 5000)) * expdec(n, 0.004)
    thump = np.sin(2 * np.pi * 180 * np.arange(n) / SR) * expdec(n, 0.012)
    return pan((click * 0.5 + thump * 0.6), rng.uniform(-0.15, 0.15))


def sfx_blip(rng):
    n1, n2 = int(0.06 * SR), int(0.09 * SR)
    a = np.sin(2 * np.pi * midi(84) * np.arange(n1) / SR) * env(n1, 0.002, 0.05, 0.3, 0.01)
    b = np.sin(2 * np.pi * midi(91) * np.arange(n2) / SR) * env(n2, 0.002, 0.08, 0.0, 0.01)
    return pan(np.concatenate([a, b]) * 0.5, 0.2)


def sfx_send(rng):
    n = int(0.16 * SR)
    x = sine_sweep(420, 1200, n) * env(n, 0.004, 0.15)
    return pan(x * 0.55, 0.25)


def sfx_receive(rng):
    a = bell(midi(84), 0.5, 0.35)
    b = bell(midi(79), 0.7, 0.35)
    out = np.zeros(len(a) + int(0.09 * SR) + len(b))
    out[:len(a)] += a
    out[int(0.09 * SR):int(0.09 * SR) + len(b)] += b
    return pan(out, -0.2)


def sfx_shutter(rng):
    n = int(0.16 * SR)
    x = np.zeros(n)
    for off, g in [(0, 1.0), (0.07, 0.7)]:
        m = int(0.03 * SR)
        i = int(off * SR)
        x[i:i + m] += filt(noise(m), 'band', (1500, 6000)) * expdec(m, 0.006) * g
    return pan(x * 0.7, 0)


def sfx_key(rng):
    n = int(0.035 * SR)
    f = rng.uniform(2500, 4500)
    x = filt(noise(n), 'band', (f * 0.6, f * 1.3)) * expdec(n, 0.005)
    return pan(x * 0.45, rng.uniform(-0.25, 0.25))


def sfx_success(rng):
    out = np.zeros(int(1.0 * SR))
    for i, m in enumerate([76, 79, 84]):
        b = bell(midi(m), 0.8, 0.28)
        j = int(i * 0.07 * SR)
        out[j:j + len(b)] += b[:len(out) - j]
    return pan(out, 0)


def sfx_riser(rng):
    n = int(1.4 * SR)
    nz = sweep_filter(noise(n), 'band', 300, 7000, order=2) * np.linspace(0, 1, n) ** 2
    nz /= np.max(np.abs(nz)) + 1e-9
    tone = sine_sweep(200, 900, n) * np.linspace(0, 1, n) ** 2 * 0.25
    return pan(nz * 0.35 + tone, 0)


def sfx_zap(rng):
    n = int(0.45 * SR)
    tt = np.arange(n) / SR
    car = np.sin(2 * np.pi * np.cumsum(1400 * (0.25 ** (tt / 0.45))) / SR + 3 * np.sin(2 * np.pi * 90 * tt))
    nz = filt(noise(n), 'high', 3000) * 0.3
    x = (car + nz) * expdec(n, 0.12)
    return pan(np.tanh(x * 1.2) * 0.5, 0.15)


def sfx_cash(rng):
    n = int(1.0 * SR)
    metal = filt(noise(n), 'band', (3000, 9000)) * expdec(n, 0.05) * 0.35
    out = np.zeros(n)
    out += metal
    b1, b2 = bell(midi(91), 0.6, 0.3), bell(midi(96), 0.9, 0.3)
    out[int(0.06 * SR):int(0.06 * SR) + len(b1)] += b1[:n - int(0.06 * SR)]
    out[int(0.16 * SR):int(0.16 * SR) + len(b2)] += b2[:n - int(0.16 * SR)]
    return pan(out, 0)


SFX = {k[4:]: v for k, v in globals().items() if k.startswith('sfx_')}


# ---------------------------------------------------------------- música
STYLES = {
    # tibio, con onda de tienda de barrio
    'anselmo': dict(bpm=116, chords=[[57, 60, 64, 69], [53, 57, 60, 64], [55, 60, 64, 67], [55, 59, 62, 67]], bass=[45, 41, 48, 43], bright=2600),
    # más empuje, calle y parrilla
    'mrwhite': dict(bpm=124, chords=[[55, 59, 64, 67], [55, 60, 64, 67], [55, 59, 62, 67], [54, 57, 62, 66]], bass=[40, 36, 43, 38], bright=3200),
}


def kick():
    n = int(0.42 * SR)
    tt = np.arange(n) / SR
    f = 48 + 110 * np.exp(-tt / 0.035)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * expdec(n, 0.16)
    click = filt(noise(n), 'high', 2500) * expdec(n, 0.003) * 0.3
    return np.tanh((x + click) * 1.6) * 0.9


def clap():
    n = int(0.3 * SR)
    x = np.zeros(n)
    for off in (0, 0.011, 0.023):
        i = int(off * SR)
        m = n - i
        x[i:] += filt(noise(m), 'band', (900, 3500)) * expdec(m, 0.06 if off == 0.023 else 0.008)
    return x * 0.55


def hat(open_=False):
    n = int((0.25 if open_ else 0.05) * SR)
    return filt(noise(n), 'band', (7000, 15000)) * expdec(n, 0.07 if open_ else 0.012) * 0.4


def crash():
    n = int(2.2 * SR)
    x = filt(noise(n), 'band', (4000, 14000)) * expdec(n, 0.6)
    return x * 0.22


def synth_note(m, dur, cutoff, voices=3, det=0.12, a=0.01, d=0.25, s=0.5, r=0.12):
    n = int((dur + r) * SR)
    x = np.zeros(n)
    for v in range(voices):
        cents = (v - (voices - 1) / 2) * det * 100 / max(1, voices - 1) * 2
        x += saw(midi(m) * 2 ** (cents / 1200), n, phase=RNG.random())
    x /= voices
    x = filt(x, 'low', cutoff, order=2)
    return x * env(n, a, d, s, r, hold=max(0.0, dur - a - d))


def music(D, S2, S8, marks, style):
    st = STYLES[style]
    beat = 60 / st['bpm']
    bar = 4 * beat
    L = np.zeros((int((D + 3) * SR), 2))
    duck = np.ones(len(L))
    K, C, H, HO = kick(), clap(), hat(), hat(True)
    # rejilla anclada al "drop" (aparición de la marca)
    k0 = -int(np.ceil(S2 / beat))
    kend = int((D - S2) / beat) + 2
    out_beat = int(round((S8 - S2) / beat))  # primer tiempo del cierre
    for k in range(k0, kend):
        t = S2 + k * beat
        if t < -0.1 or t > D:
            continue
        b = k % 4
        chord_i = (k // 4) % 4
        chord, root = st['chords'][chord_i], st['bass'][chord_i]
        intro = k < 0
        outro = k >= out_beat
        if intro:
            # tensión: pulso suave y hats en 16avos que crecen
            g = 0.25 + 0.75 * (1 - (-k) / max(1, -k0))
            for s in range(4):
                add(L, pan(H * 0.5 * g, 0.3 if s % 2 else -0.3), t + s * beat / 4)
            if b == 0:
                n = synth_note(st['chords'][0][0] - 12, bar * 0.98, 500 + 900 * g, voices=2, a=0.3, d=0.5, s=0.7, r=0.4)
                add(L, pan(n * 0.16, 0), t)
            add(L, pan(np.sin(2 * np.pi * midi(st['bass'][0]) * np.arange(int(0.2 * SR)) / SR) * expdec(int(0.2 * SR), 0.08) * 0.25, 0), t)
            continue
        if outro:
            if k == out_beat:
                add(L, pan(K, 0), t)
                add(L, pan(crash(), 0), t)
                for m in chord + [chord[0] + 12]:
                    add(L, pan(synth_note(m, 3.6, st['bright'], a=0.005, d=1.2, s=0.35, r=1.5) * 0.11, RNG.uniform(-0.5, 0.5)), t)
                add(L, pan(synth_note(root - 12, 3.0, 300, voices=1, a=0.005, d=1.5, s=0.3, r=1.0) * 0.35, 0), t)
            if (k - out_beat) % 2 == 1 and t < D - 1.0:
                add(L, pan(H * 0.4, 0.2), t)
            continue
        # groove
        add(L, pan(K, 0), t)
        i = int(t * SR)
        dl = int(0.22 * SR)
        if i < len(duck):
            seg = min(dl, len(duck) - i)
            duck[i:i + seg] = np.minimum(duck[i:i + seg], 0.35 + 0.65 * np.linspace(0, 1, dl)[:seg] ** 0.7)
        if b in (1, 3):
            add(L, pan(C, 0.05), t)
        for s in range(4):
            g = 0.9 if s == 2 else 0.45
            add(L, pan((HO if s == 2 and b == 3 else H) * g, 0.35 if s % 2 else -0.25), t + s * beat / 4)
        # bajo en corcheas con octava
        for e in range(2):
            m = root + (12 if (e == 1 and b in (1, 3)) else 0)
            nb = synth_note(m, beat / 2 * 0.8, 650, voices=1, a=0.004, d=0.12, s=0.6, r=0.04)
            sub = np.sin(2 * np.pi * midi(m - 12) * np.arange(len(nb)) / SR) * env(len(nb), 0.004, 0.1, 0.7, 0.04)
            add(L, pan(nb * 0.33 + sub * 0.28, 0), t + e * beat / 2)
        # acordes a contratiempo
        for m in chord:
            add(L, pan(synth_note(m, beat * 0.32, st['bright'], a=0.003, d=0.12, s=0.25, r=0.08) * 0.075, RNG.uniform(-0.6, 0.6)), t + beat / 2)
        # arpegio brillante desde el segundo tercio
        if t > marks[2]:
            arp = chord + [chord[1] + 12]
            for s in range(4):
                m = arp[(k * 4 + s) % len(arp)] + 12
                nn = int(0.12 * SR)
                x = np.sin(2 * np.pi * midi(m) * np.arange(nn) / SR) * expdec(nn, 0.04)
                add(L, pan(x * 0.07, 0.5 if s % 2 else -0.5), t + s * beat / 4)
    # golpes de platillo en cada cortina
    for m in marks:
        if S2 - 0.1 < m < S8 - 0.1:
            add(L, pan(crash(), 0), m)
    # riser al drop
    r = sfx_riser(RNG)
    add(L, r * 0.6, S2 - len(r) / SR)
    L[:, 0] *= duck
    L[:, 1] *= duck
    L = L[:int(D * SR)]
    # cierre suave
    fo = int(1.6 * SR)
    L[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
    return L


# ---------------------------------------------------------------- mezcla
def main():
    cues_path, out_path = sys.argv[1], sys.argv[2]
    style = sys.argv[sys.argv.index('--style') + 1] if '--style' in sys.argv else 'anselmo'
    data = json.load(open(cues_path))
    D, cues = data['duration'], data['cues']
    wipes = [c['t'] + 0.61 for c in cues if c['sfx'] == 'swoosh' and c['gain'] >= 0.85]
    # cortinas de cambio de escena (descarta los "swoosh" internos que no tapan pantalla)
    S2, S8 = wipes[0], wipes[-1]
    mus = music(D, S2, S8, wipes, style)
    fx = np.zeros_like(mus)
    rng = np.random.default_rng(11)
    for c in cues:
        f = SFX.get(c['sfx'])
        if f is None:
            print('sin sonido para', c['sfx'])
            continue
        add(fx, f(rng) * c['gain'], c['t'])
    mix = mus * 0.42 + fx * 0.9
    # limitador suave
    peak = np.max(np.abs(mix))
    mix = mix / max(peak, 1e-9) * 0.98
    mix = np.tanh(mix * 1.25) / np.tanh(1.25)
    mix *= 0.89
    pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
    with wave.open(out_path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'{out_path}: {D:.1f}s · {len(cues)} efectos · estilo {style}')


if __name__ == '__main__':
    main()
