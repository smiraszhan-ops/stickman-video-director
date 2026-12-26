'use strict';
const path = require('path');
const { createCanvas, GlobalFonts, Path2D } = require('@napi-rs/canvas');
const F = path.join(__dirname, '../node_modules/@fontsource');
GlobalFonts.registerFromPath(F + '/baloo-2/files/baloo-2-latin-800-normal.woff2', 'Baloo');
GlobalFonts.registerFromPath(F + '/londrina-solid/files/londrina-solid-latin-900-normal.woff2', 'Londrina');
GlobalFonts.registerFromPath(F + '/londrina-solid/files/londrina-solid-latin-400-normal.woff2', 'LondrinaR');
const W = 1080, H = 1920, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const ramp = (t, a, b) => sm((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const outBack = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const outCubic = t => 1 - Math.pow(1 - clamp(t), 3);
const inCubic = t => Math.pow(clamp(t), 3);
const outElastic = t => { t = clamp(t); return t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 9 - .75) * TAU / 3) + 1; };
const pop = (t, a, d = .35) => outBack((t - a) / d);
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const nz = (t, s = 0) => (Math.sin(t * 1.7 + s * 12.9) + Math.sin(t * 2.9 + s * 7.3) * .6 + Math.sin(t * .73 + s * 3.1) * .8) / 2.4;
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const rgba = (c, a = 1) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, '0')).join(''); };
const _sp = new Map();
const sprite = (k, w, h, fn) => { if (!_sp.has(k)) { const c = createCanvas(w, h); fn(c.getContext('2d'), w, h); _sp.set(k, c); } return _sp.get(k); };
const lg = (x, x0, y0, x1, y1, ...st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => Array.isArray(c) ? g.addColorStop(c[0], c[1]) : g.addColorStop(i / (st.length - 1), c)); return g; };
const rg = (x, cx, cy, r, ...st) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); st.forEach((c, i) => Array.isArray(c) ? g.addColorStop(c[0], c[1]) : g.addColorStop(i / (st.length - 1), c)); return g; };
const circ = (x, cx, cy, r, f) => { x.beginPath(); x.arc(cx, cy, Math.max(0, r), 0, TAU); if (f) { x.fillStyle = f; x.fill(); } };
const ell = (x, cx, cy, a, b, r = 0, f) => { x.beginPath(); x.ellipse(cx, cy, Math.max(0, a), Math.max(0, b), r, 0, TAU); if (f) { x.fillStyle = f; x.fill(); } };
const poly = (x, p, f, close = true) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); if (close) x.closePath(); if (f) { x.fillStyle = f; x.fill(); } };
// гладкая замкнутая кривая через точки
const blob = (x, p, f) => { const n = p.length; x.beginPath(); x.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); } x.closePath(); if (f) { x.fillStyle = f; x.fill(); } };
const rr = (x, a, b, w, h, r, f) => { x.beginPath(); x.roundRect(a, b, w, h, r); if (f) { x.fillStyle = f; x.fill(); } };
const line = (x, p, c, w, cap = 'round') => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.strokeStyle = c; x.lineWidth = w; x.lineCap = cap; x.lineJoin = 'round'; x.stroke(); };
const ik = (ax, ay, bx, by, l1, l2, dir) => { const dx = bx - ax, dy = by - ay; const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, l1 + l2 - .5), a = Math.atan2(dy, dx), c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), b = Math.acos(clamp(c, -1, 1)) * dir; return { kx: ax + Math.cos(a + b) * l1, ky: ay + Math.sin(a + b) * l1, ex: ax + Math.cos(a) * d, ey: ay + Math.sin(a) * d }; };
// камера: мировая точка (cx,cy) попадает в (540, fy)
const cam = (x, cx, cy, z = 1, rot = 0, fy = 800) => { x.translate(W / 2, fy); if (rot) x.rotate(rot); x.scale(z, z); x.translate(-cx, -cy); };
const A = createCanvas(W, H), Ax = A.getContext('2d'), B = createCanvas(W, H), Bx = B.getContext('2d');
// рисует фигуру с контровым светом по краю
function withRim(x, draw, o = {}) {
  const { dx = -6, dy = 6, color = '#ffb060', alpha = .9, body = 1, tint } = o;
  Ax.setTransform(1, 0, 0, 1, 0, 0); Ax.globalCompositeOperation = 'source-over'; Ax.clearRect(0, 0, W, H);
  Ax.save(); Ax.setTransform(x.getTransform()); draw(Ax); Ax.restore();
  if (tint) { Ax.setTransform(1, 0, 0, 1, 0, 0); Ax.globalCompositeOperation = 'source-atop'; Ax.fillStyle = tint; Ax.fillRect(0, 0, W, H); Ax.globalCompositeOperation = 'source-over'; }
  Bx.setTransform(1, 0, 0, 1, 0, 0); Bx.globalCompositeOperation = 'source-over'; Bx.clearRect(0, 0, W, H); Bx.drawImage(A, 0, 0);
  Bx.globalCompositeOperation = 'source-in'; Bx.fillStyle = color; Bx.fillRect(0, 0, W, H);
  Bx.globalCompositeOperation = 'destination-out'; Bx.drawImage(A, dx, dy); if (dy > 0) Bx.clearRect(0, 0, W, dy + 1); if (dy < 0) Bx.clearRect(0, H + dy - 1, W, 1 - dy); if (dx > 0) Bx.clearRect(0, 0, dx + 1, H); if (dx < 0) Bx.clearRect(W + dx - 1, 0, 1 - dx, H);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha *= body; x.drawImage(A, 0, 0); x.globalAlpha *= alpha; x.drawImage(B, 0, 0); x.restore();
}
// фигура одним цветом (силуэт), опц. с тенью бумаги
function sil(x, draw, color, o = {}) {
  Ax.setTransform(1, 0, 0, 1, 0, 0); Ax.globalCompositeOperation = 'source-over'; Ax.clearRect(0, 0, W, H); Ax.save(); Ax.setTransform(x.getTransform()); draw(Ax); Ax.restore();
  Ax.setTransform(1, 0, 0, 1, 0, 0); Ax.globalCompositeOperation = 'source-in'; Ax.fillStyle = color; Ax.fillRect(0, 0, W, H); Ax.globalCompositeOperation = 'source-over';
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha *= o.alpha ?? 1; if (o.blur) x.filter = `blur(${o.blur}px)`; if (o.shadow) { x.shadowColor = 'rgba(40,4,18,.55)'; x.shadowBlur = 20; x.shadowOffsetX = 8; x.shadowOffsetY = 14; } x.drawImage(A, 0, 0); x.restore();
}
// карта света: умножается на кадр
const LQ = 4, LM = createCanvas(W / LQ, H / LQ), Lx = LM.getContext('2d');
function light(x, amb, lights = []) {
  Lx.setTransform(1, 0, 0, 1, 0, 0); Lx.globalCompositeOperation = 'source-over';
  if (Array.isArray(amb)) Lx.fillStyle = lg(Lx, 0, 0, 0, H / LQ, ...amb); else Lx.fillStyle = amb;
  Lx.fillRect(0, 0, W / LQ, H / LQ); Lx.globalCompositeOperation = 'lighter'; Lx.scale(1 / LQ, 1 / LQ);
  for (const l of lights) {
    if (l.poly) { Lx.globalAlpha = l.a ?? 1; Lx.filter = `blur(${l.blur ?? 6}px)`; poly(Lx, l.poly, l.c); Lx.filter = 'none'; Lx.globalAlpha = 1; }
    else { Lx.globalAlpha = l.a ?? 1; Lx.fillStyle = rg(Lx, l.x, l.y, l.r, [0, l.c], [.35, rgba(l.c, .55)], [1, rgba(l.c, 0)]); Lx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); Lx.globalAlpha = 1; }
  }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.drawImage(LM, 0, 0, W, H); x.restore();
}
const glow = (x, cx, cy, r, c, a = 1) => { x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha *= a; x.fillStyle = rg(x, cx, cy, r, [0, rgba(c, .9)], [.3, rgba(c, .35)], [1, rgba(c, 0)]); x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); };
// зерно + виньетка
const grain = i => sprite('grain' + i, 540, 960, (g, w, h) => { const d = g.createImageData(w, h), r = rng(77 + i); for (let k = 0; k < d.data.length; k += 4) { const v = 128 + (r() - .5) * 120; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); });
const vign = () => sprite('vig', W, H, g => { const q = g.createRadialGradient(540, 860, 520, 540, 900, 1250); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(4,2,14,.72)'); g.fillStyle = q; g.fillRect(0, 0, W, H); });
function post(x, f, o = {}) {
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = o.vig ?? 1; x.drawImage(vign(), 0, 0);
  x.globalCompositeOperation = 'overlay'; x.globalAlpha = o.grain ?? .13; x.drawImage(grain(Math.floor(f / 2) % 4), 0, 0, W, H); x.restore();
}
const text = (x, s, cx, cy, size, c, o = {}) => { x.save(); x.font = `${size}px ${o.font || 'Londrina'}`; x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; if (o.rot) { x.translate(cx, cy); x.rotate(o.rot); cx = cy = 0; } if (o.sp) x.letterSpacing = o.sp + 'px'; if (o.stroke) { x.lineJoin = 'round'; x.lineWidth = o.sw || size * .16; x.strokeStyle = o.stroke; x.strokeText(s, cx, cy); } x.fillStyle = c; x.fillText(s, cx, cy); x.restore(); };
const shake = (t, a, d, amp) => { const k = t < a ? 0 : Math.exp(-(t - a) / d) * amp; return [nz(t * 38, 1) * k, nz(t * 41, 2) * k]; };
module.exports = { W, H, TAU, clamp, lerp, sm, ramp, lin, outBack, outCubic, inCubic, outElastic, pop, rng, nz, hex, rgba, mix, sprite, lg, rg, circ, ell, poly, blob, rr, line, ik, cam, withRim, sil, light, glow, post, text, shake, createCanvas, Path2D };
