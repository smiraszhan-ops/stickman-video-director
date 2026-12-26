'use strict';
const C = require('./core'); const { W, H, TAU, clamp, lerp, sm, ramp, rng, nz, rgba, mix, sprite, lg, rg, circ, ell, poly, blob, rr, line, glow } = C;
const PAL = {
  hook: { sky: [[0, '#0d0828'], [.3, '#2c0f4e'], [.58, '#7a1b57'], [.8, '#d9462f'], [1, '#ffb04a']], cloud: ['#3a1257', '#5c1a58', '#8a2650'], far: '#2b0d36', far2: '#4a1540', ground: '#1c0a2a', edge: '#e0683a', grass: '#150820', water: [[0, '#e8733a'], [.12, '#a03352'], [.45, '#471650'], [1, '#120725']], sh: '#ffc27a', stars: .35 },
  night: { sky: [[0, '#040716'], [.4, '#0a1338'], [.75, '#15296a'], [1, '#2f55a6']], cloud: ['#0c1740', '#111f52', '#182b68'], far: '#071030', far2: '#0c1a48', ground: '#1b2348', edge: '#5f78c4', grass: '#0a1030', water: [[0, '#2f55a6'], [.15, '#1b3478'], [.5, '#0d1a48'], [1, '#050a22']], sh: '#a9c4ff', stars: 1 },
  day: { sky: [[0, '#2f8fb8'], [.45, '#7cc8cf'], [.8, '#d9ecc6'], [1, '#ffe9ad']], cloud: ['#a7dcda', '#c9ebe0', '#eef7e4'], far: '#4e8f7c', far2: '#79b39b', ground: '#b98a4e', edge: '#ecc987', grass: '#3f8f4a', water: [[0, '#e8efc8'], [.12, '#9fd6cf'], [.5, '#4da3ac'], [1, '#1f6a80']], sh: '#ffffff', stars: 0 },
  dawn: { sky: [[0, '#3b5a8c'], [.4, '#8f8fb4'], [.72, '#f0ab8d'], [1, '#ffe0a6']], cloud: ['#7a7ba6', '#b08fae', '#e8a596'], far: '#5a5580', far2: '#8b7898', ground: '#8f6a58', edge: '#f5c08f', grass: '#4a5a58', water: [[0, '#ffdcb0'], [.15, '#d9a09c'], [.5, '#7b7ba4'], [1, '#33426e']], sh: '#fff0d0', stars: .1 },
};
function palm(x, px, py, h, seed, col, sway = 0) {
  const r = rng(seed), bend = (r() - .5) * h * .12, tx = px + bend + sway * h * .02, ty = py - h;
  x.beginPath(); x.moveTo(px - h * .018, py); x.quadraticCurveTo(px + bend * .2 - h * .01, py - h * .5, tx - h * .009, ty); x.lineTo(tx + h * .009, ty); x.quadraticCurveTo(px + bend * .2 + h * .012, py - h * .5, px + h * .02, py); x.closePath(); x.fillStyle = col; x.fill();
  const n = 11; for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - .5) * 4.5 + (r() - .5) * .22 + sway * .03, L = h * (.2 + r() * .07), sx = tx + Math.cos(a) * L, sy = ty + Math.sin(a) * L * .9 + Math.abs(Math.cos(a)) * h * .02;
    line(x, [[tx, ty], [sx, sy]], col, h * .008);
    const m = 9, R = h * (.085 + r() * .03); for (let k = 0; k < m; k++) { const b = a + (k / (m - 1) - .5) * 2.5; poly(x, [[sx + Math.cos(b - 1.5) * h * .004, sy + Math.sin(b - 1.5) * h * .004], [sx + Math.cos(b) * R, sy + Math.sin(b) * R], [sx + Math.cos(b + 1.5) * h * .004, sy + Math.sin(b + 1.5) * h * .004]], col); }
    circ(x, sx, sy, h * .012, col);
  }
}
function tuft(x, px, py, h, seed, col, wind = 0, n = 8) { const r = rng(seed); x.fillStyle = col; for (let i = 0; i < n; i++) { const a = (r() - .5) * 1.1, L = h * (.5 + r() * .5), bx = px + (r() - .5) * h * .5, w = h * .035, ex = bx + Math.sin(a) * L + wind * L * .12, ey = py - Math.cos(a) * L; x.beginPath(); x.moveTo(bx - w, py); x.quadraticCurveTo(bx - w + Math.sin(a) * L * .2, py - L * .6, ex, ey); x.quadraticCurveTo(bx + w + Math.sin(a) * L * .25, py - L * .55, bx + w, py); x.closePath(); x.fill(); } }
const cloudSp = (pal, i) => sprite(`cl${pal}${i}`, 900, 300, x => { const r = rng(i * 31 + 5), c = PAL[pal].cloud[i % 3]; x.fillStyle = c; for (let k = 0; k < 13; k++) { const u = k / 12, R = 38 + Math.sin(u * Math.PI) * 78 * (.6 + r() * .6); circ(x, 80 + u * 740, 222 - R * .42, R, c); } x.clearRect(0, 224, 900, 80); x.globalCompositeOperation = 'source-atop'; x.fillStyle = lg(x, 0, 60, 0, 230, 'rgba(255,255,255,.12)', 'rgba(255,255,255,0)', rgba(PAL[pal].sky[3][1], .45)); x.fillRect(0, 0, 900, 300); });
const farSp = pal => sprite('far' + pal, 2700, 520, x => { const p = PAL[pal], r = rng(9); const B = 470; for (let i = 0; i < 16; i++) palm(x, r() * 2700, B, 150 + r() * 90, i * 7 + 3, p.far2); x.fillStyle = p.far2; for (let i = 0; i < 60; i++) circ(x, r() * 2700, B + 4, 14 + r() * 30, p.far2); for (let i = 0; i < 17; i++) palm(x, i * 165 + r() * 110, B, 210 + r() * 190, i * 13 + 90, p.far); for (let i = 0; i < 80; i++) { const u = r() * 2700; ell(x, u, B + 6, 30 + r() * 55, 16 + r() * 26, 0, p.far); } x.fillStyle = p.far; x.fillRect(0, B - 2, 2700, 8); x.clearRect(0, B + 6, 2700, 60); });
const islSp = (pal, i) => sprite(`isl${pal}${i}`, 1100, 240, x => { const p = PAL[pal], r = rng(i * 17 + 3); ell(x, 550, 170, 500, 26, 0, p.ground); ell(x, 550, 163, 494, 20, 0, mix(p.ground, p.edge, .35)); for (let k = 0; k < 26; k++) tuft(x, 80 + r() * 940, 166 + r() * 14, 40 + r() * 60, k + i * 50, k % 3 ? p.grass : mix(p.grass, p.edge, .4)); });
const nearSp = pal => sprite('near' + pal, 2400, 420, x => { const p = PAL[pal], r = rng(21); x.filter = 'blur(3px)'; for (let k = 0; k < 60; k++) tuft(x, r() * 2400, 430, 150 + r() * 210, k, mix(p.grass, '#05030c', .45), 0, 7); x.filter = 'none'; });
const skySp = pal => sprite('sky' + pal, W, 1400, x => { x.fillStyle = lg(x, 0, 0, 0, 1400, ...PAL[pal].sky); x.fillRect(0, 0, W, 1400); });
const groundSp = pal => sprite('gr' + pal, 2600, 260, x => { const p = PAL[pal], r = rng(4); x.beginPath(); x.moveTo(0, 60); for (let i = 0; i <= 52; i++) x.lineTo(i * 50, 52 + Math.sin(i * 1.7) * 7 + r() * 5); for (let i = 52; i >= 0; i--) x.lineTo(i * 50, 214 + Math.sin(i * .9) * 14 + Math.sin(i * 2.3) * 8); x.closePath(); x.fillStyle = lg(x, 0, 40, 0, 210, mix(p.ground, p.edge, .55), p.ground, mix(p.ground, '#05030c', .5)); x.fill(); for (let i = 0; i < 52; i++) line(x, [[i * 50, 216 + Math.sin(i * .9) * 14 + Math.sin(i * 2.3) * 8], [i * 50 + 50, 216 + Math.sin((i + 1) * .9) * 14 + Math.sin((i + 1) * 2.3) * 8]], rgba(p.sh, .28), 4); for (let k = 0; k < 46; k++) tuft(x, r() * 2600, 226 + r() * 10, 40 + r() * 60, k + 300, mix(p.grass, '#05030c', .25), 0, 6); for (let k = 0; k < 60; k++) ell(x, r() * 2600, 80 + r() * 100, 14 + r() * 50, 3 + r() * 5, 0, rgba(k % 2 ? p.edge : '#05030c', .16)); for (let k = 0; k < 80; k++) tuft(x, r() * 2600, 66 + r() * 8, 26 + r() * 46, k + 7, k % 3 ? p.grass : mix(p.grass, p.edge, .35), 0, 6); });
function moon(x, mx, my, R, c = '#ffd9a0', c2 = '#f7a35c') { glow(x, mx, my, R * 2.7, c, .55); circ(x, mx, my, R, lg(x, mx, my - R, mx, my + R, c, c2)); x.save(); circ(x, mx, my, R); x.clip(); const r = rng(12); for (let i = 0; i < 13; i++) ell(x, mx + (r() - .5) * R * 1.7, my + (r() - .5) * R * 1.7, R * (.06 + r() * .15), R * (.05 + r() * .12), r(), rgba(c2, .38)); ell(x, mx - R * .3, my - R * .3, R * 1.05, R * 1.05, 0, 'rgba(255,255,255,.07)'); x.restore(); }
/* равнина: o={t,cx,hy,moon:[x,y,R],gy (линия земли),far,isl,rain,ff,near} */
function plains(x, pal, o = {}) {
  const p = PAL[pal], t = o.t || 0, cx = o.cx || 0, hy = o.hy ?? 1010;
  x.drawImage(skySp(pal), 0, hy - 1400, W, 1400); if (hy > 1400) { x.fillStyle = p.sky[0][1]; x.fillRect(0, 0, W, hy - 1399); }
  if (p.stars) { const r = rng(5); for (let i = 0; i < 90; i++) { const sx = r() * W, sy = r() * (hy - 330), s = 1 + r() * 2.4, a = p.stars * (.35 + .5 * r()) * (.7 + .3 * Math.sin(t * 2 + i)); circ(x, sx, sy, s, `rgba(255,240,220,${a})`); } }
  if (o.moon) moon(x, ...o.moon);
  for (let i = 0; i < (o.clouds ?? 6); i++) { const w = 700 + i * 60, y = hy - 880 + i * 128, xx = ((i * 367 + t * (6 + i * 2) - cx * .08) % (W + 900) + W + 900) % (W + 900) - 850; x.globalAlpha = o.moon ? .8 : .85; x.drawImage(cloudSp(pal, i), xx, y, w, w / 3.2); } x.globalAlpha = 1;
  const f = farSp(pal), fx = -((cx * .25 + 500) % 1500);
  x.drawImage(f, fx, hy - 470);
  x.fillStyle = lg(x, 0, hy, 0, H, ...p.water); x.fillRect(0, hy, W, H - hy);
  x.save(); x.translate(0, hy); x.scale(1, -.62); x.globalAlpha = .36; x.drawImage(f, fx + Math.sin(t * 1.3) * 3, -470); x.restore();
  if (o.moon) { const [mx, my, R] = o.moon; x.save(); x.globalCompositeOperation = 'screen'; for (let i = 0; i < 34; i++) { const u = i / 34, y = hy + 6 + u * u * 760, w = R * (.95 - u * .55) * (.55 + .45 * Math.sin(i * 2.3 + t * 2.2)); x.globalAlpha = .55 * (1 - u); ell(x, mx + Math.sin(i * 1.9 + t * 1.4) * 14, y, Math.max(8, w), 2.5 + u * 5, 0, p.sh); } x.restore(); }
  { const r = rng(8); x.globalAlpha = .22; for (let i = 0; i < 46; i++) { const u = r(), y = hy + 12 + u * u * (H - hy), w = 30 + u * 190 * r(), xx = ((r() * 1500 - cx * (.3 + u * .7) + Math.sin(t * .7 + i) * 18) % 1500 + 1500) % 1500 - 200; rr(x, xx, y, w, 2 + u * 3, 3, p.sh); } x.globalAlpha = 1; }
  if (o.isl !== false) for (let i = 0; i < 3; i++) { const y = hy + 34 + i * 62, k = .45 + i * .16, xx = ((i * 640 - cx * k) % 2000 + 2000) % 2000 - 700; x.drawImage(islSp(pal, i), xx, y - 80 * k, 1100 * k, 240 * k); }
  if (o.gy) x.drawImage(groundSp(pal), -((cx) % 1300 + 1300) % 1300, o.gy - 60);
}
function near(x, pal, o = {}) { const t = o.t || 0, cx = o.cx || 0; x.save(); x.translate(0, 0); x.transform(1, 0, Math.sin(t * 1.1) * .012, 1, 0, 0); x.drawImage(nearSp(pal), -(((cx * 1.5) % 1200) + 1200) % 1200, (o.y ?? H) - 420 + 40); x.restore(); }
function fireflies(x, t, n = 22, seed = 3, c = '#ffe27a', y0 = 700, y1 = 1800) { const r = rng(seed); for (let i = 0; i < n; i++) { const px = r() * W + nz(t * .5, i) * 70, py = lerp(y0, y1, r()) + nz(t * .6, i + 40) * 60, a = clamp(Math.sin(t * 1.6 + i * 1.9) * .8 + .1); if (a > .02) { glow(x, px, py, 26, c, a * .8); circ(x, px, py, 3.2, rgba('#fff6c8', a)); } } }
function rain(x, t, a = .35, n = 130) { const r = rng(2); x.save(); x.strokeStyle = `rgba(190,210,255,${a})`; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < n; i++) { const s = 1400 + r() * 900, L = 34 + r() * 46, y = ((r() * 2400 + t * s) % 2300) - 200, px = r() * 1300 - 60 - y * .1; x.moveTo(px, y); x.lineTo(px - L * .12, y + L); } x.stroke(); x.restore(); }
/* дом снаружи. o={lit 0..1, door 0..1, night} начало координат: центр у земли, ширина ~760 */
const thatch = () => sprite('thatch', 1000, 420, x => { const r = rng(6); const P = [[60, 380], [190, 60], [260, 34], [740, 34], [810, 60], [940, 380], [900, 400], [500, 392], [100, 400]]; x.save(); poly(x, P, '#b98d45'); x.clip(); for (let row = 0; row < 7; row++) { const y = 50 + row * 52; for (let i = 0; i < 70; i++) { const u = i * 15 + r() * 10; line(x, [[u, y], [u + (u - 500) * .07 + (r() - .5) * 8, y + 60 + r() * 14]], ['#c99a4d', '#a87b38', '#e0b768', '#8a6230'][Math.floor(r() * 4)], 7); } x.fillStyle = 'rgba(60,32,12,.28)'; x.fillRect(0, y + 52, 1000, 7); } x.restore(); for (let i = 0; i < 90; i++) { const u = 66 + i * 9.8; line(x, [[u, 382], [u + (r() - .5) * 10, 400 + r() * 16]], r() > .5 ? '#a87b38' : '#c99a4d', 6); } });
function house(x, hx, hy, s, o = {}) {
  x.save(); x.translate(hx, hy); x.scale(s, s); const lit = o.lit ?? 0;
  for (const u of [-330, 330]) { x.fillStyle = '#6d452a'; x.fillRect(u - 13, -330, 26, 330); }
  x.fillStyle = lg(x, 0, -330, 0, 0, '#e39a7a', '#d4836a'); x.fillRect(-310, -330, 620, 330); x.fillStyle = '#2a7d7c'; x.fillRect(-310, -110, 620, 110); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-310, -116, 620, 8);
  const r = rng(3); for (let i = 0; i < 14; i++) ell(x, -290 + r() * 580, -300 + r() * 270, 10 + r() * 34, 6 + r() * 12, r(), 'rgba(90,40,30,.10)');
  const L = lit > 0 ? mix('#1a1430', '#ffcf6b', lit) : '#241a30';
  rr(x, -40, -262, 124, 262, 6, '#5a3520'); x.fillStyle = L; x.fillRect(-28, -250, 100, 250);
  const dw = 100 * (1 - (o.door ?? 0) * .82); x.fillStyle = '#7d4d2b'; x.fillRect(-28, -250, dw, 250); for (let i = 1; i < 4; i++) { x.fillStyle = 'rgba(40,18,8,.45)'; x.fillRect(-28 + dw * i / 4, -250, 3, 250); }
  for (const u of [-240, 150]) { rr(x, u, -258, 124, 112, 5, '#5a3520'); x.fillStyle = L; x.fillRect(u + 11, -247, 102, 90); x.fillStyle = '#5a3520'; x.fillRect(u + 58, -247, 7, 90); x.fillRect(u + 11, -206, 102, 6); }
  x.fillStyle = 'rgba(30,10,20,.35)'; x.fillRect(-310, -330, 620, 38); x.drawImage(thatch(), -500, -690);
  // фонарь и гамак
  line(x, [[-352, -300], [-352, -262]], '#3a2418', 4); rr(x, -366, -262, 28, 40, 6, lit ? '#ffe08a' : '#7b8791'); line(x, [[-366, -262], [-338, -262]], '#3a2418', 6); line(x, [[-366, -222], [-338, -222]], '#3a2418', 6);
  x.restore();
}
module.exports = { PAL, palm, tuft, plains, near, fireflies, rain, house, moon };
