// контактный лист: node prev.js out.png t1 t2 ... | name...
const C = require('./core'), { frameAt, list, idx } = require('./shots'); const fs = require('fs'); const [out, ...a] = process.argv.slice(2);
const ts = a.flatMap(q => { if (/^[\d.]+$/.test(q)) return [+q]; const [n, ...f] = q.split('@'); const i = list.findIndex(s => s.name === n); if (i < 0) throw new Error(n); const d = (list[i + 1]?.t0 ?? require('./timeline').END) - list[i].t0; return (f.length ? f : ['.3', '.85']).map(u => list[i].t0 + d * u); });
const n = Math.min(8, ts.length), r = Math.ceil(ts.length / n), w = 270, h = 480, sh = C.createCanvas(n * w, r * h), q = sh.getContext('2d'); const c = C.createCanvas(1080, 1920);
ts.forEach((t, i) => { frameAt(c, t); q.drawImage(c, (i % n) * w, Math.floor(i / n) * h, w, h); q.font = '20px Inter'; q.fillStyle = '#0f0'; q.fillText(t.toFixed(2), (i % n) * w + 6, Math.floor(i / n) * h + 20); }); fs.writeFileSync(out, sh.toBuffer('image/jpeg', 88));
