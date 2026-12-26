'use strict';
const C = require('./core'); const { TAU, clamp, lerp, sm, rng, nz, rgba, mix, sprite, lg, rg, circ, ell, poly, blob, rr, line, ik, glow } = C;
const K = { bone: '#d3c8a6', boneD: '#8f8468', boneDD: '#575039', hat: '#4a2f24', hatD: '#2b1a17', hatL: '#6e4a35', pon: '#5a1f33', ponD: '#33101f', ponL: '#7c2f42', st1: '#d8973c', st2: '#2a7d7c', st3: '#e3d3a4', trou: '#3d3230', trouD: '#241c1e', sack: '#a07c4e', sackD: '#6b4e30', sackL: '#c39c66', rope: '#c9ad74' };
// кость с утолщёнными суставами и тенью
function bone(x, ax, ay, bx, by, w1, w2, c = K.bone, d = K.boneD) {
  const a = Math.atan2(by - ay, bx - ax), nx = -Math.sin(a), ny = Math.cos(a), m = Math.min(w1, w2) * .72, mx = (ax + bx) / 2, my = (ay + by) / 2;
  const sh = (k, col, off) => { x.beginPath(); x.moveTo(ax + nx * w1 * k + nx * off, ay + ny * w1 * k + ny * off); x.quadraticCurveTo(mx + nx * m * k + nx * off, my + ny * m * k + ny * off, bx + nx * w2 * k + nx * off, by + ny * w2 * k + ny * off); x.arc(bx + nx * off, by + ny * off, w2 * k, a + Math.PI / 2, a - Math.PI / 2, true); x.quadraticCurveTo(mx - nx * m * k + nx * off, my - ny * m * k + ny * off, ax - nx * w1 * k + nx * off, ay - ny * w1 * k + ny * off); x.arc(ax + nx * off, ay + ny * off, w1 * k, a - Math.PI / 2, a + Math.PI / 2, true); x.closePath(); x.fillStyle = col; x.fill(); };
  sh(1, d, 0); sh(.66, c, -w1 * .26);
}
/* кисть. pose: relax|point|grab|cup|flat|count */
const HP = { relax: [[.34, .25, .3, .3], [.12, .28, .32, .3], [-.08, .3, .34, .32], [-.28, .32, .36, .3]], point: [[.05, 0, 0, 0], [.1, 1.2, 1.3, .8], [-.05, 1.3, 1.4, .8], [-.2, 1.4, 1.4, .8]], grab: [[.4, .7, .7, .5], [.15, .75, .75, .5], [-.1, .8, .75, .5], [-.35, .8, .75, .5]], cup: [[.32, .16, .26, .3], [.11, .16, .26, .3], [-.1, .16, .26, .3], [-.31, .16, .26, .3]], flat: [[.42, .02, .05, .05], [.14, .02, .05, .05], [-.13, .02, .05, .05], [-.42, .02, .05, .05]], claw: [[.6, .35, .5, .6], [.2, .35, .55, .6], [-.2, .35, .55, .6], [-.6, .35, .5, .6]] };
function hand(x, px, py, ang, s, pose = 'relax', o = {}) {
  const P = HP[pose]; x.save(); x.translate(px, py); x.rotate(ang); x.scale(s, s * (o.flip ? -1 : 1));
  const L = [[34, 28, 22], [38, 32, 24], [35, 30, 22], [28, 24, 18]], c = o.c || K.bone, d = o.d || K.boneD;
  const fing = (bx, by, a0, segs, w) => { let a = a0[0], qx = bx, qy = by; const pts = [[qx, qy]]; segs.forEach((l, i) => { a += a0[i + 1] ?? 0; qx += Math.cos(a) * l; qy += Math.sin(a) * l; pts.push([qx, qy]); }); line(x, pts, d, w + 3); line(x, pts.map(p => [p[0], p[1] - 2]), c, w - 2); pts.slice(1, 3).forEach(p => circ(x, p[0], p[1] - 1, w * .62, c)); const e = pts[pts.length - 1], q = pts[pts.length - 2], aa = Math.atan2(e[1] - q[1], e[0] - q[0]); poly(x, [[e[0] - Math.sin(aa) * w * .4, e[1] + Math.cos(aa) * w * .4], [e[0] + Math.cos(aa) * 15, e[1] + Math.sin(aa) * 15], [e[0] + Math.sin(aa) * w * .4, e[1] - Math.cos(aa) * w * .4]], K.boneDD); };
  const th = o.thumb ?? [-.9, .35, .3];
  fing(46, 18, P[0], L[3].map(v => v), 10); // мизинец
  fing(52, 7, P[1], L[2], 11); fing(53, -6, P[2], L[1], 11);
  blob(x, [[-6, -15], [28, -26], [56, -20], [60, 0], [56, 22], [28, 24], [-6, 14]], d); blob(x, [[-4, -14], [28, -24], [54, -18], [56, -2], [50, 12], [26, 14], [-4, 8]], c);
  for (let i = 0; i < 3; i++) line(x, [[14, -10 + i * 8], [48, -13 + i * 10]], rgba(d, .5), 3);
  fing(50, -17, P[3], L[0], 11); fing(18, -20, th, [26, 24], 12); x.restore();
}
function foot(x, px, py, rot, s = 1, d = K.boneD, c = K.bone) { x.save(); x.translate(px, py); x.rotate(rot); x.scale(s, s); blob(x, [[-26, -20], [-6, -36], [22, -30], [62, -13], [92, -8], [94, 2], [40, 5], [-26, 4]], d); blob(x, [[-20, -18], [-4, -33], [20, -28], [60, -13], [86, -8], [60, -4], [-16, -4]], c); for (let i = 0; i < 4; i++) line(x, [[60 + i * 9, -10 + i * 2], [70 + i * 8, -3]], rgba(K.boneDD, .7), 2.5); x.restore(); }
function sack(x, px, py, k, rot, t, o = {}) {
  x.save(); x.translate(px, py); x.rotate(rot); x.scale(k, k); const w = nz(t * 2, 3) * 4;
  // кости наружу
  const r = rng(7); for (let i = 0; i < 5; i++) { const a = -1.9 + i * .28, L = 60 + r() * 46, bx = 6 + i * 11 - 24, by = -120; bone(x, bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L, 8, 9); circ(x, bx + Math.cos(a) * L - 6, by + Math.sin(a) * L, 9, K.bone); circ(x, bx + Math.cos(a) * L + 7, by + Math.sin(a) * L + 2, 9, K.bone); }
  const P = [[-34, -128], [40, -126], [64, -92], [132, -20], [142 + w, 70], [92, 138], [0, 152], [-98, 136], [-146 - w, 60], [-124, -28], [-58, -94]];
  blob(x, P, K.sackD); x.save(); blob(x, P); x.clip(); blob(x, P.map(p => [p[0] * .88 + 16, p[1] * .9 - 14]), K.sack); ell(x, 40, -10, 74, 82, .3, rgba(K.sackL, .5));
  for (let i = 0; i < 6; i++) line(x, [[-20 + i * 9, -122], [-90 + i * 38, 30 + (i % 2) * 40]], rgba(K.sackD, .35), 4);
  // проступающие кости
  bone(x, -76, 66, 4, 92, 9, 9, rgba(K.sackL, .75), rgba(K.sackD, .4)); ell(x, 66, 78, 30, 26, .2, rgba(K.sackL, .7)); circ(x, 56, 80, 6, rgba(K.sackD, .8)); circ(x, 76, 82, 6, rgba(K.sackD, .8));
  x.restore();
  const patch = (a, b, s, c, q) => { x.save(); x.translate(a, b); x.rotate(q); rr(x, -s / 2, -s / 2, s, s, 4, c); x.setLineDash([7, 6]); x.strokeStyle = K.st3; x.lineWidth = 3; x.strokeRect(-s / 2 + 3, -s / 2 + 3, s - 6, s - 6); x.setLineDash([]); x.restore(); };
  patch(-62, 8, 52, '#7d3b3f', .12); patch(58, 30, 44, '#31696a', -.2);
  line(x, [[-40, -112], [6, -104], [46, -112]], K.rope, 12); line(x, [[-40, -118], [6, -110], [46, -118]], mix(K.rope, '#ffffff', .3), 3); x.restore();
}
function hatSide(x, o = {}) {
  const f = o.flap || 0; blob(x, [[-186, -30 + f], [-110, -62], [0, -70], [120, -58], [192, -22 - f], [130, -30], [0, -34], [-110, -30]], K.hatD);
  x.beginPath(); x.moveTo(-74, -52); x.bezierCurveTo(-76, -120, -62, -158, -30, -160); x.bezierCurveTo(-8, -150, 14, -150, 34, -162); x.bezierCurveTo(66, -156, 78, -110, 80, -50); x.closePath(); x.fillStyle = lg(x, 0, -160, 0, -50, K.hatL, K.hat); x.fill();
  x.beginPath(); x.moveTo(-76, -78); x.quadraticCurveTo(0, -62, 80, -76); x.lineTo(80, -50); x.quadraticCurveTo(0, -40, -74, -52); x.closePath(); x.fillStyle = K.pon; x.fill(); line(x, [[-74, -68], [0, -54], [80, -66]], K.st1, 4);
  blob(x, [[-190, -34 + f], [-120, -58], [0, -62], [120, -54], [196, -26 - f], [120, -40], [0, -44], [-120, -40]], K.hat); line(x, [[-180, -36 + f], [-110, -52], [0, -56], [110, -50], [186, -28 - f]], rgba(K.hatL, .9), 4);
  for (const [a, b] of [[-178, -30], [-150, -34], [168, -26], [140, -32]]) line(x, [[a, b], [a - 5, b + 13]], K.hat, 4);
  for (let i = 0; i < 4; i++) line(x, [[-34 + i * 9, -122], [-31 + i * 9, -104]], rgba(K.st3, .5), 3);
}
function headSide(x, o = {}) {
  const w = o.whistle || 0, t = o.t || 0, r = rng(3);
  for (let i = 0; i < 9; i++) { const a = -46 + i * 7, L = 70 + r() * 84, s = nz(t * 1.5, i) * 10; x.beginPath(); x.moveTo(a - 4, -20); x.quadraticCurveTo(a - 16 - s * .3, L * .5, a - 20 + s, L); x.quadraticCurveTo(a - 4 - s * .3, L * .5, a + 5, -20); x.closePath(); x.fillStyle = i % 2 ? '#1c1418' : '#33262a'; x.fill(); }
  const lip = 6 + w * 12; const face = () => { x.beginPath(); x.moveTo(-48, -54); x.lineTo(42, -56); x.quadraticCurveTo(54, -46, 50, -30); x.lineTo(56, -22); x.quadraticCurveTo(72, -4, 88, 14); x.quadraticCurveTo(82, 24, 60, 22); x.lineTo(56, 30); x.quadraticCurveTo(62 + lip, 28, 66 + lip, 36); x.quadraticCurveTo(66 + lip, 46, 58 + lip * .5, 50); x.lineTo(52, 58); x.quadraticCurveTo(64, 74, 54, 94); x.quadraticCurveTo(36, 102, 22, 88); x.quadraticCurveTo(-8, 70, -22, 44); x.quadraticCurveTo(-52, 20, -48, -54); x.closePath(); };
  face(); x.fillStyle = K.boneD; x.fill(); x.save(); face(); x.clip();
  blob(x, [[-10, -70], [60, -60], [100, 10], [74, 44], [70, 96], [44, 98], [34, 60], [8, 30], [6, -10]], K.bone);
  blob(x, [[2, 24], [36, 34], [44, 62], [24, 72], [4, 50]], rgba(K.boneDD, .75)); // впалая щека
  x.fillStyle = lg(x, 0, -60, 0, 10, 'rgba(20,8,20,.92)', 'rgba(20,8,20,0)'); x.fillRect(-70, -70, 180, 90);
  line(x, [[-10, 6], [20, 14], [50, 8]], rgba(K.boneDD, .5), 4); x.restore();
  ell(x, 34, -14, 19, 15, .25, '#160b16'); const e = o.eye ?? 1; if (e > 0) { glow(x, 38, -13, 44 * e, '#ffb02e', .9); circ(x, 38, -13, 6.5 * e, '#ffd25a'); circ(x, 39, -14, 2.6 * e, '#fff6d8'); }
  circ(x, 63 + lip, 40, 3 + w * 4, '#160b16'); line(x, [[70, 16], [78, 18]], K.boneDD, 4);
  for (let i = 0; i < 7; i++) { const a = 26 + i * 5, L = 26 + (i % 3) * 13; line(x, [[a, 90], [a + 2 + nz(t * 2, i) * 4, 90 + L]], '#2a1f24', 3); }
  hatSide(x, { flap: nz(t * 1.3, 9) * 5 });
}
/* полный рост, смотрит вправо. начало координат — земля между стопами, рост ~1000 */
function silbon(x, o) {
  const t = o.t || 0, S = o.stride ?? 240, ph = o.phase ?? null, lean = o.lean ?? .3, T = 262;
  x.save(); x.translate(o.x, o.y); x.scale(o.s * (o.flip ? -1 : 1), o.s);
  const fp = q => { q = ((q % 1) + 1) % 1; if (q < .6) { const u = q / .6; return [lerp(S * .55, -S * .45, u), 0, u > .8 ? (u - .8) * 2 : 0]; } const u = (q - .6) / .4; return [lerp(-S * .45, S * .55, sm(u)), -Math.sin(u * Math.PI) * 74, lerp(.4, -.3, u)]; };
  const f1 = o.f1 || (ph === null ? [52, 0, 0] : fp(ph)), f2 = o.f2 || (ph === null ? [-58, 0, 0] : fp(ph + .5));
  const bob = ph === null ? Math.sin(t * 1.8) * 4 : Math.cos(ph * TAU * 2) * 11;
  const hx = o.hipX ?? 0, hy = (o.hipY ?? -526) + bob; const nx = hx + Math.sin(lean) * T, ny = hy - Math.cos(lean) * T, sx = lerp(nx, hx, .12), sy = lerp(ny, hy, .12);
  const L1 = 275, L2 = 268, sw = ph === null ? nz(t * 1.2, 2) * 14 : Math.sin(ph * TAU * 2) * 16;
  const leg = (f, back) => { const q = ik(hx + (back ? 8 : -6), hy + 4, f[0] - 6, f[1] - 26, L1, L2, -1), d = back ? K.boneDD : K.boneD, c = back ? mix(K.bone, K.boneDD, .55) : K.bone; bone(x, q.kx, q.ky, q.ex, q.ey, 19, 13, c, d); foot(x, q.ex, q.ey + 26, f[2] || 0, 1, d, c);
    const a = Math.atan2(q.ky - hy, q.kx - hx), n = [-Math.sin(a), Math.cos(a)], tc = back ? K.trouD : K.trou, e = .34, ex = lerp(q.kx, q.ex, e), ey = lerp(q.ky, q.ey, e), a2 = Math.atan2(q.ey - q.ky, q.ex - q.kx), m = [-Math.sin(a2), Math.cos(a2)];
    x.beginPath(); x.moveTo(hx + n[0] * 44, hy + n[1] * 44 - 10); x.lineTo(q.kx + n[0] * 30, q.ky + n[1] * 30); x.lineTo(ex + m[0] * 34, ey + m[1] * 34); for (let i = 1; i < 6; i++) { const u = lerp(34, -34, i / 6); x.lineTo(ex + m[0] * u + Math.cos(a2) * (i % 2 ? 26 : 2), ey + m[1] * u + Math.sin(a2) * (i % 2 ? 26 : 2)); } x.lineTo(ex - m[0] * 34, ey - m[1] * 34); x.lineTo(q.kx - n[0] * 34, q.ky - n[1] * 34); x.lineTo(hx - n[0] * 46, hy - n[1] * 46 - 10); x.closePath(); x.fillStyle = tc; x.fill();
    if (!back) { rr(x, q.kx - 21, q.ky - 24, 40, 42, 4, '#6d3a3e'); x.setLineDash([6, 5]); x.strokeStyle = K.st3; x.lineWidth = 2.5; x.strokeRect(q.kx - 18, q.ky - 21, 34, 36); x.setLineDash([]); line(x, [[lerp(hx, q.kx, .2) - 8, lerp(hy, q.ky, .2)], [lerp(hx, q.kx, .85) - 14, lerp(hy, q.ky, .85)]], 'rgba(255,255,255,.08)', 9); } };
  const arm = (tgt, back, hp, ha) => { const q = ik(sx, sy + 14, tgt[0], tgt[1], 226, 222, o.elbow ?? 1), d = back ? K.boneDD : K.boneD, c = back ? mix(K.bone, K.boneDD, .5) : K.bone; bone(x, sx, sy + 14, q.kx, q.ky, 20, 15, c, d); bone(x, q.kx, q.ky, q.ex, q.ey, 16, 11, c, d); circ(x, q.kx, q.ky, 15, c); hand(x, q.ex, q.ey, ha ?? Math.atan2(q.ey - q.ky, q.ex - q.kx), o.handS ?? 1, hp || 'relax', { c, d, flip: !!(back ? o.flipB : o.flipF) }); };
  const swA = ph === null ? 0 : Math.sin(ph * TAU) * 120;
  const hb = o.handB || [sx + 60 + swA, sy + 418 - Math.abs(swA) * .15], hf = o.handF || [sx + 66, sy + 150];
  if (o.sack !== 0 && o.sackAt !== 'ground') { const k = o.sack ?? 1; x.save(); sack(x, sx - 120 - 52 * k, sy + 96 + 60 * k, k * 1.02, -.18 + sw * .003 + lean * .2, t); line(x, [[sx - 126 - 30 * k, sy + 96 - 46 * k], [sx - 40, sy - 18], [hf[0], hf[1]]], K.sackD, 15); line(x, [[sx - 126 - 30 * k, sy + 92 - 46 * k], [sx - 40, sy - 22], [hf[0], hf[1] - 2]], K.rope, 9); x.restore(); }
  arm(hb, true, o.poseB, o.angB); leg(f2, true); leg(f1, false);
  // торс: рёбра под пончо
  line(x, [[hx, hy], [nx, ny]], K.boneD, 46); line(x, [[hx + 6, hy], [nx + 4, ny]], K.bone, 22);
  // пончо
  const bn = [-Math.cos(lean), -Math.sin(lean)], bh = [lerp(nx, hx, .98) + bn[0] * 58 - sw * .6, lerp(ny, hy, .98) + bn[1] * 58 + 44], fh = [nx + 96 + Math.sin(lean) * 26 + sw, ny + 318 - Math.sin(lean) * 40];
  const nf = [nx + 34, ny - 12], nb = [nx - 30, ny - 14], sb = [sx + bn[0] * 72, sy + bn[1] * 72], sf = [nx + 92, ny + 66];
  const N = 15, hem = []; const rg1 = rng(5); for (let i = 0; i <= N; i++) { const u = i / N; hem.push([lerp(fh[0], bh[0], u) + Math.sin(u * 9 + t * 2) * 5, lerp(fh[1], bh[1], u) + Math.sin(u * Math.PI) * 46 + (i % 2 ? 28 + rg1() * 24 : 0)]); }
  const pon = () => { x.beginPath(); x.moveTo(nb[0], nb[1]); x.lineTo(nf[0], nf[1]); x.quadraticCurveTo(sf[0], sf[1] - 40, sf[0] + 4, sf[1] + 30); x.lineTo(fh[0], fh[1]); hem.forEach(q => x.lineTo(q[0], q[1])); x.lineTo(bh[0], bh[1]); x.quadraticCurveTo(lerp(sb[0], bh[0], .4) - 6, lerp(sb[1], bh[1], .4), sb[0], sb[1]); x.quadraticCurveTo(nb[0] - 34, nb[1] + 6, nb[0], nb[1]); x.closePath(); };
  pon(); x.fillStyle = lg(x, nx + 80, ny, bh[0], bh[1], K.ponL, K.pon, K.ponD); x.fill(); x.save(); pon(); x.clip();
  const strip = (u, c, w) => { const g = q => [lerp(nx, q[0], u), lerp(ny, q[1], u)]; line(x, [g([fh[0] + 30, fh[1]]), g([lerp(fh[0], bh[0], .5), lerp(fh[1], bh[1], .5) + 58]), g([bh[0] - 40, bh[1]])], c, w, 'butt'); };
  strip(.8, K.st1, 15); strip(.86, K.ponD, 7); strip(.72, K.st2, 11); strip(.66, K.st3, 5); strip(.4, K.st1, 6);
  for (let i = 0; i < 9; i++) { const u = (i + .5) / 9, a = lerp(nx, lerp(fh[0], bh[0], u), .765), b = lerp(ny, lerp(fh[1], bh[1], u) + Math.sin(u * Math.PI) * 58, .765); x.save(); x.translate(a, b); x.rotate(.785); x.fillStyle = K.st3; x.fillRect(-6, -6, 12, 12); x.restore(); }
  for (let i = 0; i < 4; i++) line(x, [[nx + 30 - i * 26, ny + 20], [lerp(fh[0], bh[0], .15 + i * .24), lerp(fh[1], bh[1], .15 + i * .24)]], 'rgba(20,4,14,.28)', 9);
  x.restore();
  // шея, голова
  const ha = (o.head ?? 0) + lean * .3, hxx = nx + 26 + Math.sin(lean) * 30, hyy = ny - 62 + Math.sin(lean) * 34; bone(x, nx - 4, ny + 2, hxx - 8, hyy + 34, 24, 18);
  x.save(); x.translate(hxx, hyy); x.rotate(ha); headSide(x, { whistle: o.whistle, t, eye: o.eye }); x.restore();
  arm(hf, false, o.poseF || (o.handF ? 'relax' : 'grab'), o.handF ? o.angF : (o.angF ?? -2.75));
  x.restore();
}
// точка рта в мировых координатах (для колец свиста)
const mouthOf = o => { const l = o.lean ?? .3, T = 262, nx = Math.sin(l) * T, ny = (o.hipY ?? -526) - Math.cos(l) * T; return [o.x + (o.flip ? -1 : 1) * o.s * (nx + 26 + Math.sin(l) * 30 + 80), o.y + o.s * (ny - 62 + Math.sin(l) * 34 + 44)]; };
/* крупный план анфас. высота лица ~420 */
function bust(x, o = {}) {
  const t = o.t || 0, e = o.eye ?? 1, w = o.whistle || 0, sm1 = o.smile || 0; x.save(); x.translate(o.x, o.y); x.scale(o.s, o.s); if (o.tilt) x.rotate(o.tilt);
  const r = rng(13);
  // плечи, пончо
  const sh = () => { x.beginPath(); x.moveTo(-60, 210); x.quadraticCurveTo(-260, 260, -390, 420); x.lineTo(-560, 1900); x.lineTo(560, 1900); x.lineTo(390, 420); x.quadraticCurveTo(260, 260, 60, 210); x.closePath(); }; sh(); x.fillStyle = lg(x, 0, 210, 0, 1100, K.ponL, K.pon, K.ponD); x.fill(); x.save(); sh(); x.clip();
  for (const [y, c, wd] of [[470, K.st1, 26], [505, K.ponD, 12], [540, K.st2, 20], [575, K.st3, 8], [720, K.st1, 14]]) { x.beginPath(); x.moveTo(-480, y - 60); x.quadraticCurveTo(0, y + 130, 480, y - 60); x.strokeStyle = c; x.lineWidth = wd; x.stroke(); } for (let i = 0; i < 9; i++) line(x, [[-40 + i * 10, 230], [-360 + i * 90, 900]], 'rgba(20,4,14,.22)', 14); x.restore();
  bone(x, 0, 180, 0, 290, 54, 60); for (const a of [-22, 0, 22]) line(x, [[a, 190], [a * 1.4, 280]], rgba(K.boneDD, .6), 7);
  for (let i = 0; i < 22; i++) { const sd = i % 2 ? 1 : -1, a = sd * (96 + r() * 60), L = 230 + r() * 230, s = nz(t * 1.2, i) * 12; x.beginPath(); x.moveTo(a - 9, -60); x.quadraticCurveTo(a + sd * 14, L * .5, a + sd * 4 + s, L); x.quadraticCurveTo(a + sd * 2, L * .5, a + 9, -60); x.closePath(); x.fillStyle = i % 3 ? '#1a1216' : '#352730'; x.fill(); }
  const face = () => { x.beginPath(); x.moveTo(-124, -120); x.bezierCurveTo(-140, -30, -146, 20, -128, 60); x.bezierCurveTo(-112, 110, -92, 130, -80, 180); x.quadraticCurveTo(-56, 262, 0, 268); x.quadraticCurveTo(56, 262, 80, 180); x.bezierCurveTo(92, 130, 112, 110, 128, 60); x.bezierCurveTo(146, 20, 140, -30, 124, -120); x.closePath(); };
  face(); x.fillStyle = lg(x, -140, 0, 140, 0, K.boneD, K.bone, [.72, K.bone], K.boneD).constructor ? lg(x, -140, 0, 140, 0, [0, K.boneD], [.3, K.bone], [.7, K.bone], [1, K.boneD]) : K.bone; x.fill(); x.save(); face(); x.clip();
  for (const s of [-1, 1]) { blob(x, [[s * 118, 66], [s * 60, 74], [s * 44, 140], [s * 56, 206], [s * 96, 190]], rgba(K.boneDD, .72)); blob(x, [[s * 128, 20], [s * 78, 46], [s * 44, 48], [s * 70, 66], [s * 124, 62]], rgba('#efe6c8', .55)); }
  x.fillStyle = lg(x, 0, -130, 0, 70, [0, 'rgba(18,6,18,1)'], [.55, 'rgba(18,6,18,.82)'], [1, 'rgba(18,6,18,0)']); x.fillRect(-160, -130, 320, 210);
  line(x, [[-60, 236], [-30, 214], [0, 222], [30, 214], [60, 236]], rgba(K.boneDD, .5), 5); for (const [a, b, c, d] of [[96, -10, 60, 30], [-104, 0, -80, 40], [-70, 160, -52, 190]]) line(x, [[a, b], [(a + c) / 2 + 8, (b + d) / 2], [c, d]], rgba(K.boneDD, .8), 3); x.restore();
  // нос
  blob(x, [[-10, -40], [10, -40], [20, 40], [34, 74], [14, 92], [-14, 92], [-34, 74], [-20, 40]], rgba(K.boneD, .9)); blob(x, [[-6, -30], [10, -30], [14, 40], [14, 80], [-2, 84], [-10, 50]], K.bone); ell(x, -15, 82, 9, 6, .3, '#1d0f18'); ell(x, 15, 82, 9, 6, -.3, '#1d0f18');
  // глаза
  const lx = (o.lookX || 0) * 12, ly = (o.lookY || 0) * 8; for (const s of [-1, 1]) { ell(x, s * 58, 2, 42, 33, s * .18, '#12060f'); if (e > .02) { x.save(); ell(x, s * 58, 2, 38, 30 * clamp(e), s * .18); x.clip(); circ(x, s * 58 + lx, 2 + ly, 17, '#ff9d1e'); circ(x, s * 58 + lx, 2 + ly, 11, '#ffd45c'); circ(x, s * 58 + lx, 2 + ly, 4.5, '#2a0c08'); circ(x, s * 58 + lx - 5, -3 + ly, 3.2, '#fffbe8'); x.restore(); glow(x, s * 58 + lx, 2 + ly, 96, '#ff9d1e', .75 * e); } line(x, [[s * 24, -20], [s * 62, -36], [s * 100, -16]], 'rgba(18,6,18,.9)', 9); }
  // рот
  if (w > .02) { const R = 9 + w * 14; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; line(x, [[Math.cos(a) * (R + 6), 160 + Math.sin(a) * (R + 6)], [Math.cos(a) * (R + 26), 160 + Math.sin(a) * (R + 22)]], rgba(K.boneDD, .8), 4); } ell(x, 0, 160, R + 8, R + 7, 0, K.boneD); ell(x, 0, 160, R, R, 0, '#12060f'); }
  else if (sm1 > .02) { const q = 78 * sm1; x.beginPath(); x.moveTo(-q, 146 - 10 * sm1); x.quadraticCurveTo(0, 160 + 34 * sm1, q, 146 - 10 * sm1); x.quadraticCurveTo(0, 156 + 74 * sm1, -q, 146 - 10 * sm1); x.closePath(); x.fillStyle = '#12060f'; x.fill(); x.save(); x.clip(); for (let i = -6; i <= 6; i++) rr(x, i * 13 - 5.5, 140, 11, 60, 4, i % 3 ? '#d9c98e' : '#b8a669'); x.restore(); }
  else { line(x, [[-40, 158], [-14, 163], [0, 160], [14, 163], [40, 158]], '#2b1a20', 6); for (let i = -2; i <= 2; i++) line(x, [[i * 14, 150], [i * 14, 170]], 'rgba(43,26,32,.6)', 3); }
  for (let i = 0; i < 23; i++) { const a = -55 + i * 5, L = 70 + (i * 37 % 70) - Math.abs(a) * .5, y0 = 246 - Math.abs(a) * .75 + (i * 13 % 9); x.beginPath(); x.moveTo(a - 5, y0); x.quadraticCurveTo(a * .95, y0 + L * .6, a * .7 + nz(t * 1.5, i) * 6, y0 + L); x.quadraticCurveTo(a * .95 + 3, y0 + L * .5, a + 5, y0); x.closePath(); x.fillStyle = i % 3 ? '#1f161b' : '#45373f'; x.fill(); }
  // шляпа
  const fl = nz(t, 4) * 6; blob(x, [[-470, -96 + fl], [-300, -170], [0, -196], [300, -170], [470, -96 - fl], [320, -70], [150, -92], [0, -84], [-150, -92], [-320, -70]], K.hatD);
  x.beginPath(); x.moveTo(-170, -140); x.bezierCurveTo(-176, -300, -150, -390, -80, -398); x.bezierCurveTo(-30, -372, 30, -372, 80, -398); x.bezierCurveTo(150, -390, 176, -300, 170, -140); x.closePath(); x.fillStyle = lg(x, -170, -390, 170, -140, K.hatL, K.hat, K.hatD); x.fill(); for (let i = 0; i < 5; i++) line(x, [[-60 + i * 16, -300], [-54 + i * 16, -262]], rgba(K.st3, .55), 5);
  x.beginPath(); x.moveTo(-174, -210); x.quadraticCurveTo(0, -172, 174, -210); x.lineTo(172, -146); x.quadraticCurveTo(0, -112, -172, -146); x.closePath(); x.fillStyle = K.pon; x.fill(); x.beginPath(); x.moveTo(-174, -186); x.quadraticCurveTo(0, -148, 174, -186); x.strokeStyle = K.st1; x.lineWidth = 8; x.stroke();
  blob(x, [[-476, -104 + fl], [-300, -166], [0, -150], [300, -166], [476, -104 - fl], [300, -124], [0, -98], [-300, -124]], lg(x, 0, -170, 0, -90, K.hatL, K.hat)); for (let i = 0; i < 16; i++) { const u = -440 + i * 58; line(x, [[u, -112 + Math.abs(u) * .03 + (u > 0 ? -fl : fl) * .6], [u + 6, -90 + Math.abs(u) * .02 + (i % 3) * 9]], K.hat, 6); }
  x.restore();
}
module.exports = { K, silbon, bust, hand, bone, sack, foot, mouthOf, headSide };
