import json, subprocess, sys, os, numpy as np
from scipy.io import wavfile
from synth import *
HERE = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(HERE + '/../assets/timeline.json')); INS, END, WN, EV = TL['INS'], TL['END'], TL['WN'], TL['EV']; VOICE, OUT = sys.argv[1], sys.argv[2]
V = lambda v: v + sum(d for a, d in INS if v >= a - 1e-6)
N = int(round(END * SR)); TAIL = 5 * SR
bus = {k: np.zeros((2, N + TAIL)) for k in ('voice', 'whi', 'dry', 'room', 'hall', 'night', 'mus', 'musr', 'amb')}
def put(b, x, t, g=1., pan=0.):
    a = int(round(t * SR)); x = np.atleast_2d(x)
    if a < 0: x = x[:, -a:]; a = 0
    m = min(x.shape[1], bus[b].shape[1] - a)
    if m <= 0: return
    if x.shape[0] == 1: th = (pan + 1) * np.pi / 4; bus[b][0, a:a + m] += x[0, :m] * g * np.cos(th) * 1.414; bus[b][1, a:a + m] += x[0, :m] * g * np.sin(th) * 1.414
    else: bus[b][:, a:a + m] += x[:, :m] * g
# ===== голос =====
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); print('голос, с:', len(v) / SR); v = hp(v, 75); v = v + .22 * hp(v, 3200, 1) + .1 * bp(v, 120, 260, 1)
e = np.sqrt(lp(v ** 2, 14).clip(1e-9)); th = .09; v = v * np.where(e > th, (th / e) ** .4, 1); v = norm(v, .8)
cuts = [a for a, _ in INS] + [len(v) / SR]
for i, (a, d) in enumerate(INS):
    s = v[int(a * SR):int(cuts[i + 1] * SR)].copy(); s *= env(len(s), .008, .012); put('voice', s, V(a))
# ===== свист =====
for i, (t0, L) in enumerate(EV['whistles']):
    for k, w in enumerate(WN):
        x = whistle(SCALE[k], .62 if k == 5 else .4 if k < 5 else .5, .16, k + i * 9); x = x if L > .5 else lp(x, 2600, 1)
        put('whi', x, t0 + w, .165 * L, [-.1, -.35, .3, .1][i]); put('night' if i else 'hall', x, t0 + w, (.115 if i else .085) * (L ** .55), [-.1, -.35, .3, .1][i])
for k in range(6): put('hall', whistle(SCALE[k], .3, .22, 70 + k), V(86.9) + .1 + k * .1, .012 * 4, -.3 + k * .12)
x = whistle(SCALE[6], 1.05, .12, 99); put('whi', x, EV['seventh'], .125); put('hall', x, EV['seventh'], .095)
for k in range(6): put('hall', whistle(SCALE[k], .26, .2, 80 + k), 160.5 + k * .13, .055, -.3 + k * .12)
# ===== фон =====
def circ_noise(a, b, seed): r = np.random.default_rng(seed); X = np.fft.rfft(r.standard_normal(N)); f = np.fft.rfftfreq(N, 1 / SR); X *= np.exp(-((np.log2(np.maximum(f, 1)) - np.log2(np.sqrt(a * b))) / (np.log2(b / a) / 2)) ** 2); return norm(np.fft.irfft(X, N))
tt = np.arange(N) / SR; seg = lambda *pts: np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
wind = np.array([circ_noise(120, 520, s) * (.65 + .35 * np.sin(2 * np.pi * tt * 9 / END + s)) for s in (1, 2)])
def crick(f, rate, seed, on=.045):
    r = np.random.default_rng(seed); o = np.zeros(N); k = int(END * rate)
    for i in range(k):
        t0 = i / rate + r.uniform(-.02, .02)
        for j in range(3): y = np.sin(2 * np.pi * f * T(on * .5)) * env(int(on * .5 * SR), .004, .012); a = int((t0 + j * on * .7) * SR) % N; m = min(len(y), N - a); o[a:a + m] += y[:m] * r.uniform(.6, 1)
    return o
c1, c2 = crick(4350, 1.55, 3), crick(3880, 1.2, 4); frog = np.zeros(N); r = np.random.default_rng(5)
for t0 in np.arange(1.7, END - 1, 3.1): y = norm(res(np.diff(np.floor(np.cumsum(np.full(int(.2 * SR), 58.)) / SR), prepend=0), (610, 1220), 9)) * env(int(.2 * SR), .04, .08); a = int((t0 + r.uniform(-.8, .8)) * SR); frog[a:a + len(y)] += y * r.uniform(.4, 1)
out = seg((0, 1), (2.7, .9), (2.95, .45), (17.4, .7), (17.5, .55), (20.6, .3), (34.4, .16), (49, .16), (49.1, 1), (55.7, .8), (55.8, .4), (63.3, .35), (63.4, .5), (65.7, .4), (67.9, .45), (68.25, .0), (74.6, .0), (74.7, .45), (79.2, .2), (81, .55), (84.4, .3), (88.9, .35), (91, .6), (93.1, .15), (96.5, 0), (101.4, 0), (102.6, .3), (104.8, .3), (107, .12), (128, .1), (132.4, .3), (132.5, .8), (133.5, .5), (133.7, 0), (147.6, 0), (147.8, .16), (151.8, .16), (151.95, .8), (153.6, .35), (160.4, .2), (160.5, 0), (166.4, 0), (166.6, 1), (END, 1))
amb = np.zeros((2, N)); amb[0] = .055 * c1 + .02 * c2 + .025 * frog; amb[1] = .02 * c1 + .055 * c2 + .035 * frog; amb = amb * out + wind * .05 * (out * .8 + .12); bus['amb'][:, :N] += amb
rain = np.array([circ_noise(2500, 9000, s) for s in (11, 12)]) * seg((0, 0), (49, 0), (50, .6), (55, .6), (55.8, 0), (74.6, 0), (74.8, .8), (79.2, .8), (79.4, .25), (81, .9), (84.4, .9), (84.6, .3), (90.9, .4), (91, 1), (93.1, .9), (93.3, .25), (101.4, .25), (132.4, .2), (133.5, .3), (133.6, 0), (END, 0)); bus['amb'][:, :N] += rain * .035
for t0 in (134.0, 134.6, 135.9, 136.9, 138.2): 
    for k in range(3): put('room', chirp(2700 + 500 * (k % 2), .08, 1.25), t0 + k * .13, .03, .5)
for t0 in (17.7, 18.6, 19.9, 20.8):
    for k in range(4): put('hall', chirp(1900 + 300 * (k % 3), .09, .8), t0 + k * .15, .022, -.5 + k * .2)
# ===== музыка =====
G = lambda s: {'G': (43, [55, 59, 62, 67, 71, 74]), 'C': (48, [55, 60, 64, 67, 72, 76]), 'D': (50, [54, 57, 62, 66, 69, 74]), 'Em': (40, [52, 55, 59, 64, 67, 71]), 'Am': (45, [52, 57, 60, 64, 69, 72]), 'B': (47, [51, 54, 59, 63, 66, 71])}[s]
def joropo(t0, t1, g=1., prog=('G', 'C', 'D', 'D'), bar=.96, minor=False, drums=False, tipsy=0., seed=0):
    r = np.random.default_rng(seed); e8 = bar / 6; i = 0; mel = [[4, None, 5, 4, 3, 4], [5, None, 4, 5, 3, None], [4, 5, 4, 3, 2, 3], [3, None, 4, None, 5, None]]
    while t0 + i * bar < t1 - .05:
        t, (b, ch) = t0 + i * bar, G(prog[i % 4]); fit = lambda u: u < t1 - .02; dt = lambda: r.uniform(-.006, .006) + tipsy * r.uniform(-.05, .05); det = tipsy * r.uniform(-.35, .35)
        for q, m in ((0, b - 12 if i % 2 == 0 else None), (2, b), (4, b + 7 if b < 46 else b - 5)):
            if m and fit(t + q * e8): put('mus', pluck(m + det, 1.3, .25), t + q * e8 + dt(), .3 * g, -.1)
        for q in range(6):
            if not fit(t + q * e8): break
            s = strum([ch[k] + 0 for k in (1, 2, 3, 4)], .22, .006, q % 2 == 1, q in (2, 5)); put('mus', s, t + q * e8 + dt(), (.075 if q in (2, 5) else .055) * g, -.45); put('mus', maraca(.045, 1), t + q * e8, (.05 if q in (0, 3) else .028) * g, .5)
            k = mel[(i + seed) % 4][q]
            if k is not None: p = pluck(ch[k] + 12 + det, 1.0, .75); put('mus', p, t + q * e8 + dt(), .17 * g, .28); put('musr', p, t + q * e8, .05 * g, .28)
            if drums: put('mus', drum(62 if q in (0, 3) else 120, .3, 2, .5), t + q * e8, (.42 if q in (0, 3) else .16) * g)
        i += 1
joropo(17.45, 27.5, .85); joropo(27.4, 32.2, .75, seed=1); joropo(55.75, 60.55, .95, tipsy=.55, seed=2); joropo(133.55, 139.2, 1.05, seed=1); joropo(129.95, 133.45, .95, ('Em', 'Am', 'B', 'Em'), .78, drums=True)
# стоп-лента, когда меняется голос Пако
p = np.concatenate([pluck(m, .9, .6) * .6 for m in (74, 71, 67)]); k = np.cumsum(np.linspace(1, .12, int(1.5 * SR))); put('musr', np.interp(k, np.arange(len(p)), p) * env(len(k), .01, .4), 139.25, .16)
def legend(t0, t1):
    prog, bar, i = ('Em', 'C', 'Am', 'B'), 2.4, 0
    while t0 + i * bar < t1:
        t, (b, ch) = t0 + i * bar, G(prog[i % 4]); put('mus', pluck(b, 2.4, .2), t, .34); put('mus', drum(58, .7, 1.4, .1), t, .3); put('mus', drum(58, .5, 1.2, .1), t + bar * .5, .16); put('mus', pad([b + 12, ch[1], ch[2]], bar + .8, 520, .5, .8, seed=i), t, .1)
        for q in range(8):
            if t + q * .3 > t1: break
            y = pluck(ch[[2, 3, 4, 3, 5, 4, 3, 2][q]] + 12, 1.5, .45); put('mus', y, t + q * .3, .11, -.3 + .6 * (q % 2)); put('musr', y, t + q * .3, .1, .3 - .6 * (q % 2)); put('mus', maraca(.05), t + q * .3, .018 if q % 2 else .03, .5)
        i += 1
legend(34.4, 48.6)
def drone(t0, t1, ms, g, cut=260, a=1., r=.8, seed=0): put('mus', pad(ms, t1 - t0, cut, a, r, .008, seed), t0, g)
drone(0, 3.1, [28, 40, 47], .2, 240, .02, .3); drone(2.85, 8.5, [28, 40, 46], .26, 300, .3, .3); drone(8.4, 17.5, [28, 40, 47, 52], .26, 420, .1, 1.); drone(32.0, 34.9, [28, 40, 46], .2, 300, .2, .5)
drone(49.0, 55.9, [28, 40, 47], .28, 360, .2, .4); drone(60.4, 63.3, [28, 40], .16, 240, 1.2, .5); drone(63.35, 68.3, [28, 40, 46], .26, 330, .3, .15); drone(69.5, 74.7, [28, 39, 40], .22, 280, .6, .3, 1); drone(74.65, 84.5, [28, 40, 46], .26, 330, .4, .6, 2); drone(84.4, 91.0, [29, 40, 41], .24, 300, .6, .1, 3); drone(90.95, 96.5, [28, 40, 46, 52], .32, 520, .02, .5, 4)
drone(101.4, 108.8, [28, 40, 41], .28, 360, .5, .5, 5); drone(108.7, 119.0, [28, 39, 40], .24, 300, .5, .8, 6); drone(119.0, 125.4, [28, 40], .13, 220, .5, .5, 7); drone(125.4, 129.3, [28, 40, 46, 52], .36, 700, 1.2, .1, 8); drone(139.6, 147.8, [28, 39, 40], .3, 320, 1.6, .2, 9); drone(147.7, 151.9, [28, 40, 41, 46], .34, 420, .1, .3, 10); drone(151.85, 163.7, [28, 40, 47], .24, 300, .5, .1, 11); drone(163.65, 165.3, [28, 40, 46, 52], .4, 700, .01, .3, 12)
# высокие дрожащие струны
def strings(t0, t1, ms, g, seed=0): y = pad(ms, t1 - t0, 3200, (t1 - t0) * .75, .08, .01, seed); n = y.shape[1]; put('musr', y * (.7 + .3 * np.sin(2 * np.pi * 9.5 * np.arange(n) / SR)), t0, g)
strings(65.6, 68.2, [83, 84], .035); strings(88.0, 90.95, [82, 83, 89], .06, 1); strings(95.6, 98.6, [83, 84, 90], .05, 2); strings(103.2, 106.3, [79, 80], .04, 3); strings(110.2, 114.4, [82, 83], .045, 4); strings(125.6, 127.45, [76, 82, 83, 88], .1, 5); strings(141.6, 145.5, [83, 84, 90], .06, 6); strings(149.3, 151.8, [82, 83, 89], .07, 7); strings(161.2, 163.6, [83, 84, 90, 95], .07, 8)
for t0, t1 in ((69.6, 74.4), (86.0, 90.8), (93.2, 98.4), (101.4, 105.8), (107.3, 117.5), (147.8, 151.7), (158.2, 163.4)):
    k = 0
    while t0 + k * (.92 - .0) < t1: put('mus', heart(), t0 + k * .92, .34); k += 1
# ===== удары и эффекты =====
S = lambda x, t, g, b='room', pan=0.: put(b, x, t, g, pan)
def hit(t, g=.5, lo=1): S(boom(), t, g, 'hall')
for t, g in ((2.85, .3), (8.45, .62), (49.05, .3), (81.0, .3), (90.35, .55), (90.95, .45), (103.95, .4), (114.45, .5), (128.6, .55), (144.55, .6), (149.85, .5), (163.65, .7), (54.6, .35)): hit(t, g)
for t, d in ((7.6, .9), (126.0, 1.5), (89.4, 1.0), (162.4, 1.25), (143.2, 1.4)): S(riser(d), t, .13, 'hall')
for i, t in enumerate((6.6, 8.35, 13.85, 17.4, 27.35, 30.5, 34.3, 55.7, 60.45, 73.9, 80.95, 84.35, 133.45, 151.8, 153.6)): S(whoosh(.42, 260, 3200, .5, i), t - .16, .085, 'hall', -.4 + .8 * (i % 2))
# бумажный театр
for i, t in enumerate((34.45, 38.55, 40.7, 42.15, 45.8, 47.3)): S(whoosh(.24, 900, 6500, .35, 30 + i), t, .12, 'room', .3); S(knock((300, 700, 1300), .2, 8), t + .15, .12, 'room')
S(thud(60), V(38.6), .35); S(whoosh(.3, 700, 5000, .7, 44), V(38.5) - .15, .15); 
for t in (V(41.0), V(42.0)): S(whoosh(.2, 1500, 7000, .8, 45), t - .15, .13); S(scratch(.05, 3), t, .16)
for i in range(6): S(bark(.8, .2, i), 46.0 + i * .2 + (i % 2) * .05, .05, 'hall', -.5 + i * .15)
S(bark(1.7, .5, 9), 47.95, .2, 'hall', .3)
# ноты-бусины
for k in range(6): S(bell(SCALE[k] * 1, .8), V(9.3) + k * .13, .05, 'hall', -.4 + k * .15)
S(bell(SCALE[6], 1.6), V(9.3) + .85, .08, 'hall', .5); S(bell(SCALE[6] * .5, 1.8), 4.35, .1, 'hall', .4)
for k in range(6): S(bell(SCALE[k], .7), 13.85 + .35 + k * .09, .035, 'hall', -.4 + k * .15)
# доска правил, крестики
for v0 in (19.48, 21.34, 22.81): S(knock((520, 1100, 1900), .2, 10), V(v0), .2); S(scratch(.2, int(v0)), V(v0) + .04, .06)
for v0 in (55.95, 56.95, 59.3): S(scratch(.13, 5), V(v0), .2, 'room', .2); S(scratch(.15, 6), V(v0) + .18, .22, 'room', .25); S(knock((300, 640), .2, 8), V(v0) + .3, .12)
# Пако
for t, g in ((27.75, .1), (28.6, .07), (V(26.3), .08)): S(squawk(.16, 1250, int(t)), t, g, 'room', .15)
for i, t in enumerate((V(29.98) + .02, V(30.42) + .02, EV['pacoBark'] - .03)): S(bark(.82, .22, 20 + i), t if i < 2 else t + .3, .26, 'room', .1)
# шаги
def walk(t0, t1, dt, g, soft=1, b='room', pan=0): 
    k = 0
    while t0 + k * dt < t1: S(step(soft, k), t0 + k * dt, g * (1 if k % 2 else .85), b, pan + .1 * (-1) ** k); k += 1
walk(.35, 2.6, .55, .16, 1.4, 'night'); walk(49.2, 51.7, .62, .3, 1.2, 'night'); walk(51.8, 54.2, .5, .22, 1, 'night'); walk(74.8, 79.2, .72, .18, 1, 'night', -.3); walk(81.0, 82.0, .5, .1, 1, 'night'); walk(82.0, 83.0, .5, .2, 1, 'night'); walk(83.05, 84.4, .5, .4, 1.3, 'night'); walk(84.7, 87.4, .36, .04, .3); walk(71.9, 73.6, .8, .2, .6, 'room', -.3)
for i in range(7): S(bone(R.uniform(.7, 1.2)), 49.4 + i * .36, .05, 'night', -.2)
for i, t in enumerate((52.3, 53.1, 53.9)): S(rattle(3, .12, i), t, .12, 'hall', -.2 + i * .2)
for i, t in enumerate(np.arange(131.55, 132.45, .14)): S(step(1, i), t, .32, 'room', -.4 + i * .05)
for i, t in enumerate(np.arange(132.5, 133.5, .125)): S(splash(i), t, .15 * (1 - i * .07), 'night', .1 + i * .08)
# дядя
S(knock((190, 420, 800), .35, 9), 55.95, .4); S(creak(.4, 2), 55.8, .12); S(thud(70, .4), V(54.2), .25)
for t, g in ((61.2, .16), (62.3, .14), (94.85, .42), (97.35, .1), (102.2, .13), (108.0, .16), (110.3, .12), (122.4, .13)): S(snore(1.15), t, g, 'room', .25); S(puffout(.8), t + 1.2, g * .4, 'room', .25)
S(bone(.5), 58.95, .1); S(whoosh(.18, 400, 2000), 58.8, .05)
# ночь
S(bell(2093, .5), 65.05, .05, 'hall'); S(whoosh(.2, 400, 2600, .4), 69.75, .1); 
for i in range(4): S(rattle(4, .14, 40 + i), 79.4 + i * .36, .035)
for i in (0, 1, 2): S(drum(80 - i * 12, .4), (80.95, 81.9, 82.95)[i], .3 + .1 * i, 'hall')
S(creak(.5, 7), 88.0, .05, 'room', -.4)
S(bell(1480, 1.2), 98.8, .06, 'hall')
S(creak(1.35, 3), 101.5, .42, 'hall', -.45); S(knock((160, 330, 610), .5, 7), 102.75, .3, 'hall', -.45)
S(creak(.5, 5), 103.3, .1, 'hall', -.3); S(whoosh(.8, 90, 600, .5), 104.8, .22, 'hall', -.2); S(rattle(8, .5, 5), 105.0, .12, 'hall')
S(thud(44, .9), 106.35, .75, 'hall', -.1); S(rattle(14, .6, 8), 106.38, .4, 'hall', -.1); S(creak(1.1, 9), 107.3, .1, 'hall')
t0, t1 = V(98.25), V(99.9)
for i in range(6): S(bone(.62 + i * .07), t0 + (t1 - t0) * (i + .4) / 6, .2, 'hall', -.3 + i * .1)
for i, q in enumerate((100.635, 101.729, 102.849)): S(bone(.8 + i * .12), V(q), .42, 'hall'); S(drum(56 - 4 * i, .9), V(q), .5 + .08 * i, 'hall'); S(bell(SCALE[i] * .5, 1.6), V(q), .06, 'hall')
S(pad([64, 71, 78], 2.6, 2600, .4, 1.2), 114.6, .05, 'hall')
S(boywoof(), EV['boyBark'], .42, 'room', -.2); 
for k in range(3): S(chirp(4300, .03, 1), 121.0 + k * .2, .02, 'hall')
S(bell(1174, .5), 124.2, .06); S(squawk(.12, 1500, 9), 125.0, .06)
for i, t in enumerate(EV['barks']): S(bark(1.55, .42, 50 + i), t, .85, 'hall'); S(bark(1.0, .3, 60 + i), t, .55, 'room'); S(thud(40, .6), t, .5, 'hall')
t0 = V(118.62); S(knock((210, 470, 940, 1700), .4, 7), t0, .95); S(thud(66), t0, .8); S(boing(), t0 + .05, .3, 'room', .2); S(rattle(10, .7, 21), t0 + .12, .22, 'hall')
for k in range(5): S(bell(1568 * 2 ** (k / 12 * 2), .5), t0 + .1 + k * .07, .035, 'hall', -.4 + k * .2)
S(whoosh(.3, 300, 2500), 131.5, .2); S(rattle(12, .5, 22), 131.8, .3, 'room', -.3); S(knock((160, 330, 610), .5, 7), 132.42, .5, 'hall', -.5)
# утро
for i in range(8): S(chirp(520 + 40 * (i % 3), .07, 1.5), 134.55 + i * .13, .06, 'room', -.4)
S(bell(1318, 1), 135.95, .09, 'hall'); S(bell(1760, 1.2), 136.05, .08, 'hall'); S(squawk(.14, 1500, 3), 136.6, .1); S(squawk(.12, 1700, 5), 136.8, .08)
S(thud(50), 145.5, .2)
# вернулся
walk(147.9, 149.7, .6, .26, 1.4, 'hall', .1); S(creak(1.0, 11), 148.0, .16, 'hall', -.4); S(rattle(5, .5, 31), 150.0, .12, 'hall', .4)
x = lp(noise(2.0), 900) * np.sin(np.pi * T(2.0) / 2) ** 2; S(norm(x), 150.0, .06, 'hall', .5)
for i, q in enumerate((141.29, 141.8, 142.3)): S(flap(i), V(q) + .06, .5, 'room')
S(squawk(.1, 800, 6), 155.3, .035); S(knock((900, 2100), .12, 14), 156.3, .1)
for k in range(5): S(drum(70, .3), 164.0 + k * .28, .12, 'hall')
S(whoosh(.5, 200, 1200, .3), 166.35, .08, 'hall')
# ===== сведение =====
v = rev(bus['voice'], ROOM, .035); vm = np.abs(bus['voice'][0]); de = np.sqrt(lp(vm ** 2, 3.2, 1).clip(0)); de = np.clip(de / .13, 0, 1); duck = lambda db: 10 ** (-db * de / 20)
fx = bus['dry'] + rev(bus['room'], ROOM, .22) + rev(bus['hall'], HALL, .42) + rev(bus['night'], NIGHT, .75) + rev(bus['whi'], HALL, .3)
mu = bus['mus'] + rev(bus['musr'], HALL, .9); mu = rev(mu, ROOM, .12)
# после седьмой ноты — тишина
hush = np.interp(np.arange(N + TAIL) / SR, [0, 98.45, 98.62, 101.2, 101.6, 200], [1, 1, .0, .0, 1, 1])
mix = v * 1.8 + fx * .92 * duck(4.0) + mu * .8 * duck(8.5) * hush + bus['amb'] * duck(3)
mix = mix[:, :N]; m = min(int(.02 * SR), N); mix[:, -m:] *= np.linspace(1, .0, m) * .3 + .7
mix = hp(mix, 28)
# таблица: голос против остального (дБ), там где голос звучит
v = v * 1.8; rest = fx * .92 * duck(4.0) + mu * .8 * duck(8.5) * hush + bus['amb'] * duck(3); rest = rest[:, :N]; on = lp(vm[:N] ** 2, 8, 1) > .02 ** 2; db = lambda x: 10 * np.log10((x ** 2).mean() + 1e-12); row = []
for a in range(0, int(END), 8):
    q = slice(a * SR, min((a + 8) * SR, N)); o = on[q]; row.append(f"{a:3d}: г{db(v[0, q][o]):6.1f} ф{db(rest[0, q][o]):6.1f} | без голоса {db(rest[0, q][~o]) if (~o).any() else 0:6.1f} пик {np.abs(mix[:, q]).max():.2f}")
print('\n'.join(row))
from scipy.ndimage import maximum_filter1d, uniform_filter1d
def limit(x, c=.82): L = int(.004 * SR); g = np.minimum(1, c / (maximum_filter1d(np.abs(x).max(0), 2 * L + 1) + 1e-9)); g = np.minimum(uniform_filter1d(g, 2 * L + 1), 1); r = int(.06 * SR); g2 = np.minimum(g, uniform_filter1d(g, r)); return np.clip(x * g2, -c, c)
def lufs(x): wavfile.write(OUT, SR, x.T.astype(np.float32)); e = subprocess.run(['ffmpeg', '-nostats', '-i', OUT, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[1]; g = lambda k: float(e.split(k)[1].split()[0]); return g('I:'), g('Peak:'), g('LRA:')
gain = 1.0; y = limit(mix)
for _ in range(3): I, P, L = lufs(y); print(f'громкость {I} LUFS, пик {P} дБ, размах {L}'); gain *= 10 ** ((-14 - I) / 20); y = limit(mix * gain)
print('итог', lufs(y))
