// The landing map: NC's 100 counties as blocks. A block's height is the county's savings that year.
class Relief {
  constructor(canvas, shapes, values) {       // shapes: [[id,[ring,...]],...]; values[id][yearIndex] = share of a year's spending, or null
    this.c = canvas; this.x = canvas.getContext('2d'); this.v = values; this.year = 0; this.lift = 1; this.tilt = 1; this.hover = null;
    this.s = shapes.map(([id, rings]) => {
      const R = rings.map(r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]); return p; });
      const all = R.flat(), cx = all.reduce((a, p) => a + p[0], 0) / all.length, cy = all.reduce((a, p) => a + p[1], 0) / all.length;
      return { id, R, cx, cy };
    }).sort((a, b) => a.cy - b.cy);           // far counties first, so near ones cover them
    new ResizeObserver(() => { this.size(); this.draw(); }).observe(canvas); this.size();
  }
  size() { const d = Math.min(devicePixelRatio || 1, 2), W = this.c.clientWidth, H = this.c.clientHeight; this.W = W; this.H = H; this.c.width = W * d; this.c.height = H * d; this.x.setTransform(d, 0, 0, d, 0, 0); }
  value(id) { const a = this.v[id], i = Math.floor(this.year), f = this.year - i, p = a[i], q = a[Math.min(i + 1, a.length - 1)]; return p == null ? (f > .5 ? q : null) : q == null || !f ? p : p + (q - p) * f; }
  view() {                                    // tilt 0 = flat map seen from above, 1 = leaning back
    const t = this.tilt, sq = 1 - .56 * t, wide = Math.min(this.W * .94, 1500, (this.H - 50) / (.383 * sq + .125 * t)), k = wide / 1000;
    return { k, sq, ox: this.W / 2, oy: this.H - 10 - 383 * k * sq, up: k * 118 * t };
  }
  height(s, w) { const v = this.value(s.id), g = Math.min(Math.max(this.lift * 1.7 - s.cx / 1000 * .7, 0), 1); return v == null ? 0 : Math.max(v, 0) * w.up * (1 - Math.pow(1 - g, 3)); }
  at(p, h, w) { const z = 1 + (p[1] - 190) * .00038 * this.tilt; return [w.ox + (p[0] - 500) * w.k * z, w.oy + p[1] * w.k * w.sq - h]; }
  draw() {
    const x = this.x, w = this.view(); x.clearRect(0, 0, this.W, this.H); x.lineJoin = 'round';
    for (const s of this.s) {
      const h = this.height(s, w), v = this.value(s.id), on = this.hover === s.id, c = Relief.ramp(v), css = f => `rgb(${c.map(n => n * f | 0)})`;
      s.top = s.R.map(r => r.map(p => this.at(p, h, w)));
      s.R.forEach((r, n) => {
        const T = s.top[n];
        if (h > .5) for (let i = 0; i < r.length; i++) {   // walls that face the viewer, darker the more they turn from the light
          const j = (i + 1) % r.length, dx = r[j][0] - r[i][0], dy = r[j][1] - r[i][1]; if (dx >= 0) continue;
          const a = this.at(r[i], 0, w), b = this.at(r[j], 0, w), L = Math.hypot(dx, dy); const q = .34 + .3 * (-dy / L * .5 + .5); x.fillStyle = x.strokeStyle = `rgb(${c.map((n, z) => (n * q + [14, 26, 84][z] * (.95 - q)) | 0)})`; x.lineWidth = .6;
          x.beginPath(); x.moveTo(...T[i]); x.lineTo(...T[j]); x.lineTo(...b); x.lineTo(...a); x.closePath(); x.fill(); x.stroke();
        }
        x.beginPath(); T.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath();
        x.fillStyle = on ? '#fff' : css(1); x.fill(); x.strokeStyle = '#080b12a6'; x.lineWidth = .9; x.stroke();
      });
    }
  }
  static ramp(v) {                            // dark blue to near white
    if (v == null) return [70, 74, 86];
    const S = [[0, [24, 40, 104]], [.25, [32, 70, 190]], [.5, [84, 128, 240]], [.85, [170, 196, 255]], [1.4, [238, 243, 255]]];
    for (let i = 1; i < S.length; i++) if (v <= S[i][0] || i === S.length - 1) { const t = Math.min(Math.max((v - S[i - 1][0]) / (S[i][0] - S[i - 1][0]), 0), 1); return S[i - 1][1].map((a, k) => a + (S[i][1][k] - a) * t); }
  }
  pick(px, py) {
    const inside = P => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > py !== P[j][1] > py && px < (P[j][0] - P[i][0]) * (py - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const w = this.view();
    for (let i = this.s.length - 1; i >= 0; i--) {   // nearest county first: its top, then its sides
      const s = this.s[i]; if (!s.top) continue; if (s.top.some(inside)) return s.id;
      if (s.R.some((r, n) => r.some((p, k) => { const j = (k + 1) % r.length; return r[j][0] < p[0] && inside([s.top[n][k], s.top[n][j], this.at(r[j], 0, w), this.at(p, 0, w)]); }))) return s.id;
    }
    return null;
  }
  peak(id) { const s = this.s.find(q => q.id === id), w = this.view(), T = this.at([s.cx, s.cy], this.height(s, w), w); return T; }
}
