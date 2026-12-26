"""Инструменты: свист, лай, арфа, перкуссия, шумы. Всё синтезируется, без чужих сэмплов."""
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve, iirpeak
SR = 48000
R = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
def bp(x, a, b, o=2): return sosfilt(butter(o, [max(a, 10), min(b, SR * .48)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(d): return R.standard_normal(int(d * SR))
def env(n, a, r):
    e = np.ones(n); a = min(int(a * SR), n // 2); r = min(int(r * SR), n - a)
    if a: e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if r: e[-r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e
def ph(f): return 2 * np.pi * np.cumsum(f) / SR
def norm(x, p=1.): return x * (p / (np.abs(x).max() + 1e-9))
def ir(d, dark=5000, pre=.012, seed=1):
    r = np.random.default_rng(seed); n = int(d * SR); t = np.arange(n) / SR; o = []
    for _ in 'LR':
        x = r.standard_normal(n) * np.exp(-6.9 * t / d); x = lp(x, dark, 1); x = hp(x, 180, 1); x = np.concatenate([np.zeros(int(pre * SR)), x]); o.append(x / np.sqrt((x ** 2).sum()))
    return np.array(o)
ROOM, HALL, NIGHT = ir(.5, 4200, .006, 1), ir(2.2, 5200, .02, 2), ir(3.6, 3000, .05, 3)
def rev(st, h, wet): return st + wet * np.array([fftconvolve(st[i], h[i])[:st.shape[1]] for i in (0, 1)])
# --- голос Сильбона ---
def whistle(f, d=.55, br=.16, seed=0):
    r = np.random.default_rng(seed); t = T(d); n = len(t); gl = 1 - .055 * np.exp(-t / .028) - .02 * np.clip((t - d + .09) / .09, 0, 1)
    vib = 1 + .0065 * np.sin(2 * np.pi * 5.6 * t + r.random() * 6) * np.clip((t - .16) / .2, 0, 1); fr = f * gl * vib * (1 + .0016 * lp(r.standard_normal(n), 30) * 12)
    p = ph(fr); x = np.sin(p) + .055 * np.sin(2 * p + .4) + .018 * np.sin(3 * p); am = 1 + .1 * lp(r.standard_normal(n), 18) * 18
    e = env(n, .035, .1); b = bp(r.standard_normal(n), f * .8, f * 1.35) * 1.1 + bp(r.standard_normal(n), 3500, 9000) * .28; return (x * np.clip(am, .7, 1.3) + br * b * (1 + 1.6 * np.exp(-t / .03))) * e
SCALE = [783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51, 1479.98]
# --- щипок (Карплус–Стронг) ---
_c = {}
def pluck(m, d=1.6, br=.5, dec=.996, seed=0):
    k = (round(m, 2), d, br, dec)
    if k in _c: return _c[k]
    f = 440 * 2 ** ((m - 69) / 12); N = SR / f; n = int(d * SR); r = np.random.default_rng(int(m * 10)); ex = np.zeros(n); L = int(N); q = lp(r.uniform(-1, 1, L), 900 + br * 9000, 1); ex[:L] = q - q.mean()
    M = int(N - .5); fr = N - .5 - M; a = np.zeros(M + 3); a[0] = 1; g = dec; a[M] -= g * .5 * (1 - fr); a[M + 1] -= g * .5; a[M + 2] -= g * .5 * fr
    y = lfilter([1], a, ex); y *= env(n, .001, .15); y = norm(y); _c[k] = y; return y
def strum(ms, d=.35, gap=.007, up=False, mute=False):
    ms = ms[::-1] if up else ms; n = int((d + .1) * SR); o = np.zeros(n)
    for i, m in enumerate(ms): y = pluck(m, d, .8, .97 if mute else .992); a = int(i * gap * SR); o[a:a + len(y)][:n - a] += y[:n - a] * (.9 + .1 * i / 4)
    return o
def maraca(d=.05, g=1): n = noise(d); return hp(n, 5200) * env(len(n), .006, d * .8) * g
def drum(f=70, d=.5, k=2.2, click=.25): t = T(d); return np.sin(ph(f * (1 + k * np.exp(-t / .022)))) * np.exp(-t / (d * .28)) + click * bp(noise(d), 400, 2600) * np.exp(-t / .012)
def res(x, fs, q=30, g=None):
    o = 0
    for i, f in enumerate(fs): b, a = iirpeak(f, q, fs=SR); o = o + lfilter(b, a, x) * (g[i] if g else 1)
    return o
def knock(fs=(420, 910, 1500), d=.25, q=14): n = noise(d) * np.exp(-T(d) / .004); return norm(res(n, fs, q))
def bone(p=1., d=.16): return norm(res(noise(d) * np.exp(-T(d) / .0022), (980 * p, 1730 * p, 2890 * p, 4300 * p), 22, (1, .8, .6, .35)))
def rattle(k=9, sp=.5, seed=0):
    r = np.random.default_rng(seed); o = np.zeros(int((sp + .3) * SR))
    for i in range(k): y = bone(r.uniform(.7, 1.45)) * r.uniform(.3, 1) * (1 - .6 * i / k); a = int(sp * (i / k) ** 1.3 * SR + r.uniform(0, .02) * SR); o[a:a + len(y)] += y
    return norm(o)
def whoosh(d=.4, a=300, b=3500, pk=.55, seed=0):
    n = int(d * SR); r = np.random.default_rng(seed); x = r.standard_normal(n); t = np.linspace(0, 1, n); o = np.zeros(n); K = 14; w = 1 / K
    for i in range(K):
        c = (i + .5) / K; f = a * (b / a) ** (1 - abs(c - pk) / max(pk, 1 - pk)); o += bp(x, f * .6, f * 1.7, 1) * np.clip(1 - np.abs(t - c) / w, 0, 1)
    return norm(o * np.sin(np.pi * np.clip(np.where(t < pk, t / pk * .5, .5 + (t - pk) / (1 - pk) * .5), 0, 1)) ** 1.6)
def thud(f=52, d=.7): t = T(d); return norm(np.sin(ph(f * (1 + 1.6 * np.exp(-t / .03)))) * np.exp(-t / .16) + .5 * lp(noise(d), 320) * np.exp(-t / .05) * 3)
def boom(d=2.4, f=38): t = T(d); return norm(np.tanh(2.2 * np.sin(ph(f * (1 + 2.4 * np.exp(-t / .05)))) * np.exp(-t / .55)) + .9 * lp(noise(d), 180) * np.exp(-t / .2) * 3)
def creak(d=1.4, seed=0):
    r = np.random.default_rng(seed); n = int(d * SR); t = T(d); rate = 34 + 70 * np.sin(np.pi * t / d) ** 2 * (1 + .3 * np.sin(2 * np.pi * 1.3 * t)) + 18 * lp(r.standard_normal(n), 8) * 30; p = np.cumsum(np.clip(rate, 14, 190)) / SR; im = np.diff(np.floor(p), prepend=0) * r.uniform(.5, 1, n)
    return norm(res(im, (520, 830, 1290, 2140, 3100), 16, (1, .9, .8, .5, .25)) * env(n, .12, .3))
def vowel(src, F, q=(7, 9, 11, 12), g=(1, .7, .35, .2)):
    n = len(src); o = np.zeros(n); H = 480; 
    for i, f in enumerate(F):  # f — (начало, конец)
        f = np.linspace(*f, 9) if np.size(f) == 2 else np.full(9, f); c = np.linspace(0, n, 9)
        for j in range(9): b, a = iirpeak(f[j], q[i], fs=SR); w = np.interp(np.arange(n), [c[j] - n / 8, c[j], c[j] + n / 8], [0, 1, 0]); o += lfilter(b, a, src) * w * g[i]
    return o
def saw(fr): p = np.cumsum(fr) / SR; return 2 * (p % 1) - 1
def bark(big=1., d=.3, seed=0):
    r = np.random.default_rng(seed); t = T(d); n = len(t); u = t / d; fr = (150 + 260 * np.sin(np.pi * np.clip(u * 1.25, 0, 1)) ** .8) / big * (1 + .05 * lp(r.standard_normal(n), 90) * 12)
    s = saw(fr) + .6 * saw(fr * .5) * (r.random() + .3) + .9 * r.standard_normal(n) * (.35 + .5 * np.exp(-t / .03)); x = vowel(s, [(420 / big ** .7, 760 / big ** .7), (900 / big ** .6, 1350 / big ** .6), (2300, 2500), (3400, 3300)], q=(4, 5, 7, 8), g=(1, .9, .55, .3)); x = np.tanh(3.2 * norm(x)); e = np.clip(t / .012, 0, 1) * np.exp(-np.clip(u - .35, 0, 1) * 5.2); x = x * e
    return norm(x * .9 + .55 * np.sin(ph(np.full(n, 82 / big) * (1 + np.exp(-t / .03)))) * np.exp(-t / .07))
def boywoof(): t = T(.26); fr = 330 + 70 * np.sin(np.pi * t / .26) - 60 * t / .26; s = saw(fr) * .7 + .25 * noise(.26); return norm(lp(vowel(s, [(380, 520), (820, 900), (2700, 2700), (3600, 3600)], q=(6, 8, 10, 10), g=(1, .5, .12, .06)), 4200) * env(len(t), .03, .12))
def squawk(d=.22, f=1150, seed=0): r = np.random.default_rng(seed); t = T(d); fr = f * (1 + .35 * np.sin(np.pi * t / d)) * (1 + .1 * np.sin(2 * np.pi * 62 * t)); return norm(np.tanh(2 * (vowel(saw(fr) + .5 * r.standard_normal(len(t)), [(1300, 1700), (2500, 2900), (3900, 3900), (5200, 5000)], q=(4, 5, 6, 7), g=(1, .9, .6, .4)))) * env(len(t), .012, .08))
def chirp(f=2400, d=.09, up=1.3): t = T(d); return np.sin(ph(np.linspace(f, f * up, len(t)))) * env(len(t), .01, d * .6)
def snore(d=1.25): t = T(d); n = len(t); f = 30 + 7 * np.sin(np.pi * t / d); g = .5 + .5 * np.sign(np.sin(ph(f))) * (np.sin(ph(f)) ** 2); x = bp(noise(d), 160, 900) * (.25 + g) + .5 * res(noise(d) * g, (260, 520, 1150), 5); return norm(x * env(n, .35, .3))
def puffout(d=.9): t = T(d); return norm(bp(noise(d), 700, 2600, 1) * env(len(t), .12, .6) + .12 * np.sin(ph(np.linspace(1500, 900, len(t)))) * env(len(t), .2, .5))
def boing(d=.8): t = T(d); return norm(np.sin(ph(210 * (1 + .55 * np.exp(-t / .12)) * (1 + .11 * np.sin(2 * np.pi * 21 * t * np.exp(-t * .5))))) * np.exp(-t / .24) + .3 * np.sin(ph(640 * (1 + .1 * np.sin(2 * np.pi * 21 * t)))) * np.exp(-t / .1))
def heart(): t = T(.5); a = np.sin(ph(48 * (1 + .7 * np.exp(-t / .02)))) * np.exp(-t / .07); b = np.roll(a, int(.21 * SR)) * .7; b[:int(.21 * SR)] = 0; return norm(a + b)
def step(soft=1., seed=0): r = np.random.default_rng(seed); t = T(.22); return norm(lp(r.standard_normal(len(t)), 420) * np.exp(-t / .03) * 3 + .4 * bp(r.standard_normal(len(t)), 1200, 4200) * np.exp(-((t - .035) / .03) ** 2) * soft)
def splash(seed=0): r = np.random.default_rng(seed); t = T(.3); return norm(bp(r.standard_normal(len(t)), 700, 6500) * np.exp(-t / .05) + .8 * lp(r.standard_normal(len(t)), 260) * np.exp(-t / .03) * 3)
def scratch(d=.16, seed=0): r = np.random.default_rng(seed); t = T(d); return norm(bp(r.standard_normal(len(t)), 1800, 6800) * (1 + .7 * np.sign(np.sin(2 * np.pi * 95 * t))) * env(len(t), .015, .05))
def flap(seed=0): r = np.random.default_rng(seed); t = T(.34); return norm(bp(r.standard_normal(len(t)), 220, 2600, 1) * np.exp(-((t - .06) / .05) ** 2) + 1.2 * lp(r.standard_normal(len(t)), 300) * np.exp(-np.abs(t - .16) / .035) * 2)
def bell(f, d=1.4): t = T(d); return norm(sum(g * np.sin(2 * np.pi * f * k * t) * np.exp(-t * dd) for k, g, dd in ((1, 1, 3), (2.76, .5, 6), (5.4, .25, 11), (8.9, .1, 18))) * env(len(t), .002, .2))
def pad(ms, d, cut=700, a=1.2, r=1.2, det=.006, seed=0):
    q = np.random.default_rng(seed); n = int(d * SR); t = np.arange(n) / SR; o = np.zeros((2, n))
    for m in ms:
        f = 440 * 2 ** ((m - 69) / 12)
        for k in range(4): dt = 1 + det * (k - 1.5) / 1.5; s = saw(f * dt * (1 + .0015 * np.sin(2 * np.pi * (.11 + .07 * k) * t + k))) ; o[k % 2] += s; o[1 - k % 2] += .35 * s
    return norm(np.array([lp(c, cut, 2) for c in o]) * env(n, a, r))
def riser(d, a=200, b=3600):
    n = int(d * SR); t = np.linspace(0, 1, n); x = noise(d); K = 24; o = np.zeros(n)
    for i in range(K): c = i / (K - 1); f = a * (b / a) ** c; o += bp(x, f * .75, f * 1.35, 1) * np.clip(1 - np.abs(t - c) * (K - 1), 0, 1)
    return norm(o * t ** 2.2)
