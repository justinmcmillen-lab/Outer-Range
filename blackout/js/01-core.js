/* ============================================================
   1. CORE - shared namespace, maths, and the mesh builder that
   every building, sign, robot and teacup in the city is made with
   ============================================================ */
const VC = window.VC = Object.assign(window.VC || {}, {
  N: 20,          // city is N x N blocks
  P: 100,         // metres from one street centre to the next
  HALF: 1000,     // half the island, in metres
  ROAD: 9,        // half-width of a street
  CURB: 0.15,
  LM: 2200        // metres covered by the ground light map
});
{
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));

  const wrap = x => x - Math.floor(x); // 0 to 1 for any x, below zero too (x % 1 is not)

  // Run one part of a frame. If it fails, say so once and carry on: the rest of the city keeps going.
  VC.broke = {};
  VC.safe = (name, fn) => { try { return fn(); } catch (e) { if (!VC.broke[name]) console.error(`Vesper City, ${name}:`, e); VC.broke[name] = (VC.broke[name] || 0) + 1; } };

  // seeded random numbers, so the city is the same city every night
  function rng(seed) {
    let s = seed >>> 0;
    const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.r = (a, b) => a + (b - a) * f();
    f.i = (a, b) => Math.floor(a + (b - a + 1) * f());
    f.pick = a => a[Math.floor(f() * a.length)];
    f.chance = p => f() < p;
    return f;
  }
  const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  // single-stroke alphabet on a 4 x 6 grid, bent into neon tube
  const STROKES = {
    A: '0,0 2,6 4,0|.75,2.2 3.25,2.2', B: '0,0 0,6 2.6,6 3.6,5.3 3.6,3.9 2.6,3.2 0,3.2|2.6,3.2 4,2.4 4,.9 2.8,0 0,0',
    C: '4,1.2 3,0 1,0 0,1.2 0,4.8 1,6 3,6 4,4.8', D: '0,0 0,6 2.4,6 4,4.6 4,1.4 2.4,0 0,0', E: '4,0 0,0 0,6 4,6|0,3.1 3,3.1',
    F: '0,0 0,6 4,6|0,3.1 3,3.1', G: '4,4.8 3,6 1,6 0,4.8 0,1.2 1,0 3,0 4,1.2 4,2.8 2.4,2.8', H: '0,0 0,6|4,0 4,6|0,3 4,3',
    I: '2,0 2,6', J: '0,1.4 1,0 2.6,0 3.6,1.2 3.6,6', K: '0,0 0,6|4,6 0,2.6|1.4,3.7 4,0', L: '0,6 0,0 4,0', M: '0,0 0,6 2,2.8 4,6 4,0',
    N: '0,0 0,6 4,0 4,6', O: '1,0 0,1.2 0,4.8 1,6 3,6 4,4.8 4,1.2 3,0 1,0', P: '0,0 0,6 2.8,6 4,5 4,3.8 2.8,2.8 0,2.8',
    Q: '1,0 0,1.2 0,4.8 1,6 3,6 4,4.8 4,1.2 3,0 1,0|2.6,1.6 4.3,-.3', R: '0,0 0,6 2.8,6 4,5 4,3.8 2.8,2.8 0,2.8|2,2.8 4,0',
    S: '4,5 3,6 1,6 0,5 0,4 1,3.2 3,2.8 4,2 4,1 3,0 1,0 0,1', T: '0,6 4,6|2,6 2,0', U: '0,6 0,1.2 1,0 3,0 4,1.2 4,6', V: '0,6 2,0 4,6',
    W: '0,6 1,0 2,3.6 3,0 4,6', X: '0,0 4,6|0,6 4,0', Y: '0,6 2,3 4,6|2,3 2,0', Z: '0,6 4,6 0,0 4,0', '&': '4,0 .8,4.4 .8,5.4 1.6,6 2.4,5.4 2.4,4.6 .2,2 .2,1 1,0 2.4,0 4,2.2',
    '8': '1,3.2 .2,4 .2,5.2 1.2,6 2.8,6 3.8,5.2 3.8,4 3,3.2 1,3.2 0,2.2 0,1 1,0 3,0 4,1 4,2.2 3,3.2', '-': '.8,3 3.2,3', "'": '2,6 1.7,4.8'
  };

  /* Geo collects vertices for one mesh. Kinds:
     solid  - painted props; col.a is glow, fx = gloss, flicker, chase phase, tint
     facade - walls with windows; uv in metres, fx = style, seed, lit, accent
     sign   - textured quads; uv 0..1, ex = layer, cell, seed, brightness; fx.x = mode
     actor  - robots and people; fx = bone, colour slot, glow, gloss */
  class Geo {
    constructor(kind = 'solid', cap = 1024) {
      this.kind = kind; this.cap = cap; this.icap = cap * 2; this.nv = 0; this.ni = 0;
      this.pos = new Float32Array(cap * 3); this.nor = new Int8Array(cap * 4); this.col = new Uint8Array(cap * 4); this.fx = new Uint8Array(cap * 4);
      this.idx = new Uint32Array(this.icap);
      this.hasUV = kind === 'facade' || kind === 'sign'; this.exn = kind === 'sign' ? 4 : 2;
      if (this.hasUV) { this.uv = new Float32Array(cap * 2); this.ex = new Float32Array(cap * this.exn); }
      this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.stack = [];
      this.C = [255, 255, 255, 0]; this.X = [0, 0, 0, 0]; this.E = [0, 0, 0, 0];
    }
    grow() {
      const g = (a, n) => { const b = new a.constructor(n); b.set(a); return b; };
      this.cap *= 2; const c = this.cap;
      this.pos = g(this.pos, c * 3); this.nor = g(this.nor, c * 4); this.col = g(this.col, c * 4); this.fx = g(this.fx, c * 4);
      if (this.hasUV) { this.uv = g(this.uv, c * 2); this.ex = g(this.ex, c * this.exn); }
    }
    // --- current paint
    c(hex, glow = 0, gloss = 0, flick = 0, chase = 0, tint = 0) {
      this.C[0] = hex >> 16 & 255; this.C[1] = hex >> 8 & 255; this.C[2] = hex & 255; this.C[3] = clamp(glow) * 255 | 0;
      this.X[0] = clamp(gloss) * 255 | 0; this.X[1] = clamp(flick) * 255 | 0; this.X[2] = clamp(chase) * 255 | 0; this.X[3] = clamp(tint) * 255 | 0; return this;
    }
    f(a, b, c, d) { this.X[0] = a; this.X[1] = b; this.X[2] = c; this.X[3] = d; return this; }
    e(a, b, c = 0, d = 0) { this.E[0] = a; this.E[1] = b; this.E[2] = c; this.E[3] = d; return this; }
    // --- current placement
    push() { this.stack.push(this.m.slice()); return this; }
    pop() { this.m = this.stack.pop(); return this; }
    t(x, y, z) { const m = this.m; for (let i = 0; i < 3; i++) m[9 + i] += m[i] * x + m[3 + i] * y + m[6 + i] * z; return this; }
    mul(a) { const m = this.m, o = m.slice(); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = m[r] * a[c * 3] + m[3 + r] * a[c * 3 + 1] + m[6 + r] * a[c * 3 + 2]; this.m = o; return this; }
    ry(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, 0, -s, 0, 1, 0, s, 0, c]); }
    rx(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([1, 0, 0, 0, c, s, 0, -s, c]); }
    rz(a) { const c = Math.cos(a), s = Math.sin(a); return this.mul([c, s, 0, -s, c, 0, 0, 0, 1]); }
    s(k) { return this.mul([k, 0, 0, 0, k, 0, 0, 0, k]); }
    at(x, y, z, ry, fn) { this.push().t(x, y, z); if (ry) this.ry(ry); fn(this); return this.pop(); }
    // --- raw vertices
    v(x, y, z, nx, ny, nz, u = 0, w = 0) {
      const i = this.nv; if (i >= this.cap) this.grow();
      const m = this.m, p = i * 3, q = i * 4;
      this.pos[p] = m[0] * x + m[3] * y + m[6] * z + m[9]; this.pos[p + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; this.pos[p + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
      const a = m[0] * nx + m[3] * ny + m[6] * nz, b = m[1] * nx + m[4] * ny + m[7] * nz, c = m[2] * nx + m[5] * ny + m[8] * nz, l = 127 / (Math.sqrt(a * a + b * b + c * c) || 1);
      this.nor[q] = a * l; this.nor[q + 1] = b * l; this.nor[q + 2] = c * l;
      const C = this.C, X = this.X; this.col[q] = C[0]; this.col[q + 1] = C[1]; this.col[q + 2] = C[2]; this.col[q + 3] = C[3];
      this.fx[q] = X[0]; this.fx[q + 1] = X[1]; this.fx[q + 2] = X[2]; this.fx[q + 3] = X[3];
      if (this.hasUV) { this.uv[i * 2] = u; this.uv[i * 2 + 1] = w; for (let k = 0; k < this.exn; k++) this.ex[i * this.exn + k] = this.E[k]; }
      return this.nv++;
    }
    tri(a, b, c) { if (this.ni + 3 > this.icap) { this.icap *= 2; const n = new Uint32Array(this.icap); n.set(this.idx); this.idx = n; } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
    q4(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
    // --- shapes
    quad(a, b, c, d) { // counter-clockwise corners as [x,y,z]
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      this.q4(this.v(a[0], a[1], a[2], nx, ny, nz, 0, 0), this.v(b[0], b[1], b[2], nx, ny, nz, 1, 0), this.v(c[0], c[1], c[2], nx, ny, nz, 1, 1), this.v(d[0], d[1], d[2], nx, ny, nz, 0, 1)); return this;
    }
    box(cx, y0, cz, w, h, d, bottom) {
      const a = cx - w / 2, b = cx + w / 2, y1 = y0 + h, e = cz - d / 2, f = cz + d / 2;
      this.quad([a, y0, f], [b, y0, f], [b, y1, f], [a, y1, f]); this.quad([b, y0, f], [b, y0, e], [b, y1, e], [b, y1, f]);
      this.quad([b, y0, e], [a, y0, e], [a, y1, e], [b, y1, e]); this.quad([a, y0, e], [a, y0, f], [a, y1, f], [a, y1, e]);
      this.quad([a, y1, f], [b, y1, f], [b, y1, e], [a, y1, e]); if (bottom) this.quad([a, y0, e], [b, y0, e], [b, y0, f], [a, y0, f]); return this;
    }
    bx(cx, cy, cz, w, h, d) { return this.box(cx, cy - h / 2, cz, w, h, d, true); }
    // profile is [radius, y] from the bottom up the outside
    lathe(cx, y, cz, prof, seg = 16, a0 = 0, a1 = TAU) {
      const n = prof.length - 1, nr = [];
      for (let k = 0; k < n; k++) { const dr = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], l = Math.hypot(dr, dy) || 1; nr.push([dy / l, -dr / l]); }
      const mix = (a, b) => (b && a[0] * b[0] + a[1] * b[1] > .55) ? [a[0] + b[0], a[1] + b[1]] : a;
      for (let k = 0; k < n; k++) {
        const na = mix(nr[k], nr[k - 1]), nb = mix(nr[k], nr[k + 1]), base = this.nv;
        for (let i = 0; i <= seg; i++) {
          const a = a0 + (a1 - a0) * i / seg, c = Math.cos(a), s = Math.sin(a);
          this.v(cx + prof[k][0] * c, y + prof[k][1], cz + prof[k][0] * s, na[0] * c, na[1], na[0] * s, i / seg, 0);
          this.v(cx + prof[k + 1][0] * c, y + prof[k + 1][1], cz + prof[k + 1][0] * s, nb[0] * c, nb[1], nb[0] * s, i / seg, 1);
        }
        for (let i = 0; i < seg; i++) { const b = base + i * 2; if (prof[k][0] > 1e-4) this.tri(b + 2, b, b + 1); if (prof[k + 1][0] > 1e-4) this.tri(b + 2, b + 1, b + 3); }
      }
      return this;
    }
    cyl(cx, y, cz, r0, r1, h, seg = 12, cap = true) { const p = [[r0, 0], [r1, h]]; if (cap) p.push([0, h]); return this.lathe(cx, y, cz, p, seg); }
    drum(cx, y, cz, r, h, seg = 12) { return this.lathe(cx, y, cz, [[0, 0], [r, 0], [r, h], [0, h]], seg); }
    ball(cx, cy, cz, r, seg = 12, rings = 8, sy = 1, sz = 1, t0 = 0, t1 = 1) { // t0..t1 is the part kept, from bottom to top
      const base = this.nv;
      for (let j = 0; j <= rings; j++) { const p = -PI / 2 + PI * lerp(t0, t1, j / rings), y = Math.sin(p), k = Math.cos(p);
        for (let i = 0; i <= seg; i++) { const a = TAU * i / seg, x = Math.cos(a) * k, z = Math.sin(a) * k; this.v(cx + x * r, cy + y * r * sy, cz + z * r * sz, x, y / sy, z / sz, i / seg, j / rings); } }
      for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; this.q4(a + 1, a, b, b + 1); }
      return this;
    }
    torus(cx, cy, cz, R, r, seg = 24, ts = 6, axis = 'y', arc = TAU, a0 = 0) {
      const base = this.nv;
      for (let i = 0; i <= seg; i++) { const a = a0 + arc * i / seg, c = Math.cos(a), s = Math.sin(a);
        for (let j = 0; j <= ts; j++) { const b = TAU * j / ts, k = Math.cos(b), h = Math.sin(b); let p = [(R + r * k) * c, r * h, (R + r * k) * s], n = [k * c, h, k * s];
          if (axis === 'z') { p = [p[0], p[2], -p[1]]; n = [n[0], n[2], -n[1]]; } else if (axis === 'x') { p = [p[1], p[2], p[0]]; n = [n[1], n[2], n[0]]; }
          this.v(cx + p[0], cy + p[1], cz + p[2], n[0], n[1], n[2], i / seg, j / ts); } }
      for (let i = 0; i < seg; i++) for (let j = 0; j < ts; j++) { const a = base + i * (ts + 1) + j, b = a + ts + 1; this.q4(b, a, a + 1, b + 1); }
      return this;
    }
    // round pipe through a list of points
    pipe(pts, r, seg = 6, closed = false) {
      const n = pts.length, base = this.nv; let up = [0, 1, 0];
      const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
      let prevU = null;
      for (let i = 0; i < n; i++) {
        const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], t = nm(sub(b, a));
        if (!prevU) { if (Math.abs(t[1]) > .95) up = [1, 0, 0]; prevU = nm(cr(up, t)); } else { const d = prevU[0] * t[0] + prevU[1] * t[1] + prevU[2] * t[2]; prevU = nm([prevU[0] - t[0] * d, prevU[1] - t[1] * d, prevU[2] - t[2] * d]); }
        const w = cr(t, prevU), R = Array.isArray(r) ? r[i] : r;
        for (let j = 0; j <= seg; j++) { const k = TAU * j / seg, c = Math.cos(k), s = Math.sin(k), nx = prevU[0] * c + w[0] * s, ny = prevU[1] * c + w[1] * s, nz = prevU[2] * c + w[2] * s; this.v(pts[i][0] + nx * R, pts[i][1] + ny * R, pts[i][2] + nz * R, nx, ny, nz, i / (n - 1), j / seg); }
      }
      const m = closed ? n : n - 1;
      for (let i = 0; i < m; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = base + ((i + 1) % n) * (seg + 1) + j; this.q4(a, a + 1, b + 1, b); }
      return this;
    }
    bar(a, b, r, seg = 6) { return this.pipe([a, b], r, seg); }
    // flat outline in x,y pushed out along z
    slab(pts, d, z = 0) {
      let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
      if (area < 0) pts = pts.slice().reverse();
      const V = pts.map(p => new THREE.Vector2(p[0], p[1])), tris = THREE.ShapeUtils.triangulateShape(V, []), z1 = z + d / 2, z0 = z - d / 2;
      const f = pts.map(p => this.v(p[0], p[1], z1, 0, 0, 1)), b = pts.map(p => this.v(p[0], p[1], z0, 0, 0, -1));
      for (const t of tris) { this.tri(f[t[0]], f[t[1]], f[t[2]]); this.tri(b[t[0]], b[t[2]], b[t[1]]); }
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; this.quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]); }
      return this;
    }
    // skin over rounded cross-sections: [z, halfWidth, bottom, top, squareness, xOffset]
    loft(secs, seg = 12, caps = true) {
      const R = secs.length, W = seg + 1, base = this.nv, p = [];
      for (const s of secs) for (let j = 0; j <= seg; j++) { const a = TAU * j / seg, e = 2 / (s[4] || 2), c = Math.cos(a), n = Math.sin(a); p.push([(s[5] || 0) + s[1] * Math.sign(c) * Math.abs(c) ** e, (s[2] + s[3]) / 2 + (s[3] - s[2]) / 2 * Math.sign(n) * Math.abs(n) ** e, s[0]]); }
      const g = (i, j) => p[clamp(i, 0, R - 1) * W + ((j % seg) + seg) % seg];
      for (let i = 0; i < R; i++) for (let j = 0; j <= seg; j++) {
        const a = g(i, j + 1), b = g(i, j - 1), c = g(i + 1, j), d = g(i - 1, j), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], w = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
        let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(n[0], n[1], n[2]) < 1e-7) n = [0, 0, i ? 1 : -1];
        const q = p[i * W + j]; this.v(q[0], q[1], q[2], n[0], n[1], n[2], i / (R - 1), j / seg);
      }
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < seg; j++) { const a = base + i * W + j, b = a + W; this.q4(a, a + 1, b + 1, b); }
      if (caps) for (const e of [0, R - 1]) { const s = secs[e], n = e ? 1 : -1, o = this.v(s[5] || 0, (s[2] + s[3]) / 2, s[0], 0, 0, n), f = this.nv; for (let j = 0; j <= seg; j++) { const q = p[e * W + j]; this.v(q[0], q[1], q[2], 0, 0, n); } for (let j = 0; j < seg; j++) n > 0 ? this.tri(o, f + j, f + j + 1) : this.tri(o, f + j + 1, f + j); }
      return this;
    }
    // neon lettering in the x,y plane; returns its width
    letters(text, h, r, opt = {}) {
      const k = h / 6, gap = opt.gap ?? 1.6, wide = ch => ch === ' ' ? 2.2 : ch === 'I' || ch === "'" ? 1.2 : 4, z = opt.z || 0, vert = opt.vertical;
      let W = 0; for (const ch of text) W += wide(ch) + gap; W = (W - gap) * k;
      let x = opt.left ? 0 : vert ? 0 : -W / 2, y = vert ? (text.length * (6 + gap) * k) / 2 - h : 0;
      for (const ch of text) {
        const st = STROKES[ch]; const ox = ch === 'I' || ch === "'" ? -1.4 : 0;
        if (st) for (const line of st.split('|')) { const pts = line.split(' ').map(p => { const [a, b] = p.split(',').map(Number); return [x + (vert ? -2 * k : 0) + (a + (vert ? 0 : ox)) * k, y + b * k, z]; }); this.pipe(pts, r, opt.seg || 5); }
        if (vert) y -= (6 + gap) * k; else x += (wide(ch) + gap) * k;
      }
      return W;
    }
    // --- facade walls: outward side is to the right of a -> b seen from above with z toward you
    wall(ax, az, bx, bz, y0, y1, vb = y0) {
      const w = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / w, tz = (bz - az) / w, nx = -tz, nz = tx; this.E[0] = y1 - vb; this.E[1] = w;
      this.q4(this.v(ax, y0, az, nx, 0, nz, 0, y0 - vb), this.v(bx, y0, bz, nx, 0, nz, w, y0 - vb), this.v(bx, y1, bz, nx, 0, nz, w, y1 - vb), this.v(ax, y1, az, nx, 0, nz, 0, y1 - vb)); return this;
    }
    walls(cx, cz, w, d, y0, y1, vb = y0) { const a = cx - w / 2, b = cx + w / 2, e = cz - d / 2, f = cz + d / 2; return this.wall(a, f, b, f, y0, y1, vb).wall(b, f, b, e, y0, y1, vb).wall(b, e, a, e, y0, y1, vb).wall(a, e, a, f, y0, y1, vb); }
    // curved wall; r0 at the bottom, r1 at the top
    tower(cx, cz, r0, r1, y0, y1, seg = 24, vb = y0, a0 = 0, a1 = TAU) {
      const base = this.nv, rm = (r0 + r1) / 2, w = rm * (a1 - a0); this.E[0] = y1 - vb; this.E[1] = w; const ny = (r0 - r1) / Math.max(1, y1 - y0);
      for (let i = 0; i <= seg; i++) { const a = a1 - (a1 - a0) * i / seg, c = Math.cos(a), s = Math.sin(a); this.v(cx + r0 * c, y0, cz + r0 * s, c, ny, s, w * i / seg, y0 - vb); this.v(cx + r1 * c, y1, cz + r1 * s, c, ny, s, w * i / seg, y1 - vb); }
      for (let i = 0; i < seg; i++) { const b = base + i * 2; this.q4(b, b + 2, b + 3, b + 1); } return this;
    }
    // wall that follows a rounded rectangle, windows running unbroken round the corners
    rounded(cx, cz, w, d, r, y0, y1, vb = y0, cs = 5) {
      const pts = VC.roundRect(cx, cz, w, d, r, cs); let L = 0; const len = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); len.push(L); }
      this.E[0] = y1 - vb; this.E[1] = L; const base = this.nv;
      for (let i = 0; i <= pts.length; i++) { const p = pts[i % pts.length]; this.v(p[0], y0, p[1], p[2], 0, p[3], len[i], y0 - vb); this.v(p[0], y1, p[1], p[2], 0, p[3], len[i], y1 - vb); }
      for (let i = 0; i < pts.length; i++) { const b = base + i * 2; this.q4(b, b + 2, b + 3, b + 1); } return this;
    }
    // flat cap over any outline of [x,z]
    lid(pts, y, up = 1) { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]), o = this.v(c[0], y, c[1], 0, up, 0), b = this.nv; for (const p of pts) this.v(p[0], y, p[1], 0, up, 0); for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; up > 0 ? this.tri(o, b + i, b + j) : this.tri(o, b + j, b + i); } return this; }
    // --- sign panel centred at cx,cy,cz, facing angle ry
    panel(cx, cy, cz, w, h, ry, layer, cell, mode = 0, bright = 1, seed = Math.random()) {
      this.f(mode, 0, 0, 0); this.e(layer, cell, seed, bright); this.push().t(cx, cy, cz).ry(ry);
      const a = w / 2, b = h / 2; this.q4(this.v(-a, -b, 0, 0, 0, 1, 0, 0), this.v(a, -b, 0, 0, 0, 1, 1, 0), this.v(a, b, 0, 0, 0, 1, 1, 1), this.v(-a, b, 0, 0, 0, 1, 0, 1)); return this.pop();
    }
    build() {
      const g = new THREE.BufferGeometry(), n = this.nv, A = (a, k, norm) => new THREE.BufferAttribute(a.slice(0, n * k), k, norm);
      g.setAttribute('position', A(this.pos, 3)); g.setAttribute('normal', A(this.nor, 4, true)); g.setAttribute('aCol', A(this.col, 4, true)); g.setAttribute('aFx', A(this.fx, 4, this.kind === 'solid'));
      if (this.hasUV) { g.setAttribute('uv', A(this.uv, 2)); g.setAttribute('aEx', A(this.ex, this.exn)); }
      g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1));
      g.computeBoundingSphere(); return g;
    }
  }
  VC.roundRect = (cx, cz, w, d, r, cs = 5) => { // counter-clockwise from above, as [x,z,nx,nz]
    const out = [], a = w / 2 - r, b = d / 2 - r, cn = [[a, b, 0], [a, -b, 1], [-a, -b, 2], [-a, b, 3]];
    for (const [x, z, q] of cn) for (let i = 0; i <= cs; i++) { const t = PI / 2 - (q + i / cs) * PI / 2, c = Math.cos(t), s = Math.sin(t); out.push([cx + x + r * c, cz + z + r * s, c, s]); }
    return out;
  };
  Object.assign(VC, { PI, TAU, clamp, lerp, sstep, damp, angDiff, dampAng, wrap, rng, hash, Geo, STROKES });
}
