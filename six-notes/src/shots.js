'use strict';
const C = require('./core'), U = require('./ui'), TL = require('./timeline'); const { list } = require('./shots1'); try { require('./shots2'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
const idx = T => { let i = 0; while (i + 1 < list.length && list[i + 1].t0 <= T + 1e-6) i++; return i; };
function frameAt(c, T) { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#05030a'; x.fillRect(0, 0, C.W, C.H); const i = idx(T), s = list[i], d = (list[i + 1]?.t0 ?? TL.END) - s.t0; x.save(); s.fn(x, T - s.t0, d, T); x.restore(); C.post(x, Math.round(T * 30), s.post); U.captions(x, T); return s; }
module.exports = { frameAt, list, idx };
