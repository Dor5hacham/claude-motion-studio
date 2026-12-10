/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Built from scratch, part 2: a finite element soft body, a bytecode machine that drives a turtle, and Catmull-Clark subdivision, each in plain JavaScript.
(function () {
  const { C } = EX;
  const W = 640, H = 360, FONT = 'Bahnschrift, "Segoe UI", sans-serif', MONO = 'Consolas, "Cascadia Mono", monospace';
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mixRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  function ramp(stops, n) {
    const out = [], S = stops.map(hex);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * (S.length - 1), k = Math.min(S.length - 2, Math.floor(x)); out.push(css(mixRGB(S[k], S[k + 1], x - k))); }
    return out;
  }
  function label(g, txt, x, y, a) { g.font = `600 10px ${FONT}`; g.letterSpacing = '2px'; g.fillStyle = `rgba(244,239,230,${a})`; g.fillText(txt, x, y); g.letterSpacing = '0px'; }
  function softEllipse(g, x, y, rx, ry, a) {
    g.fillStyle = '#000';
    for (let i = 0; i < 3; i++) { g.globalAlpha = a / 3; g.beginPath(); g.ellipse(x, y, rx * (1 - i * 0.25), ry * (1 - i * 0.2), 0, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
  }

  const FEM = { SLO: 0.002, SHI: 0.5, FLOOR: 318, G: 9810, MAXSUB: 240, NB: 40, WORD: 'JELLY', KEY: 1e5 };
  const femKey = (a, b) => Math.min(a, b) * FEM.KEY + Math.max(a, b);
  const femAt = (a, x, y) => {
    const xi = Math.max(0, Math.min(W - 2, Math.floor(x))), yi = Math.max(0, Math.min(H - 2, Math.floor(y)));
    const fx = EX.clamp01(x - xi), fy = EX.clamp01(y - yi), k = yi * W + xi;
    return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + W] * (1 - fx) + a[k + W + 1] * fx) * fy;
  };
  function femField() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.font = `700 150px ${FONT}`; g.letterSpacing = '18px';
    const s = Math.min(1.2, 500 / g.measureText(FEM.WORD).width);
    g.font = `700 ${Math.round(150 * s)}px ${FONT}`;
    g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(FEM.WORD, W / 2 + 9, FEM.FLOOR - 1);
    const d = g.getImageData(0, 0, W, H).data, a = new Float32Array(W * H);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
    return a;
  }
  function femGrid(a, h) {
    const nx = Math.floor(W / h), ny = Math.floor((FEM.FLOOR - 1) / h), ox = (W - nx * h) / 2, oy = FEM.FLOOR - 1 - ny * h, on = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) on[j * nx + i] = femAt(a, ox + (i + 0.5) * h, oy + (j + 0.5) * h) > 0.5 ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < nx * ny; k++) {
      const i = k % nx, j = Math.floor(k / nx);
      if (on[k] && (i > 0 ? on[k - 1] : 0) + (i < nx - 1 ? on[k + 1] : 0) + (j > 0 ? on[k - nx] : 0) + (j < ny - 1 ? on[k + nx] : 0) < 2) on[k] = 0;
    }
    const vid = new Int32Array((nx + 1) * (ny + 1)).fill(-1), px = [], py = [], tri = [];
    const vert = (i, j) => { const k = j * (nx + 1) + i; if (vid[k] < 0) { vid[k] = px.length; px.push(ox + i * h); py.push(oy + j * h); } return vid[k]; };
    const cells = new Uint8Array((nx + 1) * (ny + 1));
    for (let k = 0; k < nx * ny; k++) if (on[k]) { const c = Math.floor(k / nx) * (nx + 1) + k % nx; cells[c]++; cells[c + 1]++; cells[c + nx + 1]++; cells[c + nx + 2]++; }
    const cut = (i, j) => cells[j * (nx + 1) + i] === 1 && femAt(a, ox + i * h, oy + j * h) < 0.3;
    for (let k = 0; k < nx * ny; k++) {
      if (!on[k]) continue;
      const i = k % nx, j = Math.floor(k / nx), c00 = vert(i, j), c10 = vert(i + 1, j), c01 = vert(i, j + 1), c11 = vert(i + 1, j + 1);
      const s = [cut(i, j), cut(i + 1, j), cut(i, j + 1), cut(i + 1, j + 1)], odd = s.filter(Boolean).length === 1 ? s.indexOf(true) : -1;
      if (odd === 1 || odd === 2 || (odd < 0 && (i + j) & 1)) { if (odd !== 1) tri.push(c00, c10, c11); if (odd !== 2) tri.push(c00, c11, c01); }
      else { if (odd !== 0) tri.push(c00, c10, c01); if (odd !== 3) tri.push(c10, c11, c01); }
    }
    return { px, py, tri, h };
  }
  function femEdges(tri) {
    const m = new Map();
    for (let k = 0; k < tri.length; k += 3) for (let e = 0; e < 3; e++) { const key = femKey(tri[k + e], tri[k + (e + 1) % 3]); m.set(key, (m.get(key) || 0) + 1); }
    return m;
  }
  function femSnap(px, py, v, a, h) {
    const x0 = px[v], y0 = py[v], r = Math.ceil(0.6 * h), flat = y0 > FEM.FLOOR - 2, xi = Math.round(x0), yi = Math.round(y0) - (flat ? 3 : 0);
    let bd = 1e9;
    for (let dy = flat ? 0 : -r; dy <= (flat ? 0 : r); dy++) for (let dx = -r; dx <= r; dx++) {
      const x = xi + dx, y = yi + dy;
      if (x < 1 || x > W - 2 || y < 1 || y > H - 2) continue;
      const f0 = a[y * W + x] - 0.5, fx = a[y * W + x + 1] - 0.5, fy = a[(y + 1) * W + x] - 0.5;
      if (f0 * fx < 0) { const cx = x + f0 / (f0 - fx), d = (cx - x0) ** 2 + (flat ? 0 : (y - y0) ** 2); if (d < bd) { bd = d; px[v] = cx; py[v] = flat ? y0 : y; } }
      if (!flat && f0 * fy < 0) { const cy = y + f0 / (f0 - fy), d = (x - x0) ** 2 + (cy - y0) ** 2; if (d < bd) { bd = d; px[v] = x; py[v] = cy; } }
    }
  }
  function femRelax(px, py, qx, qy, tri, h) {
    const lim = 0.5 * h * Math.SQRT1_2;
    for (let round = 0; round < 8; round++) {
      let bad = 0;
      for (let k = 0; k < tri.length; k += 3) {
        const a = tri[k], b = tri[k + 1], c = tri[k + 2];
        const s0 = (qx[b] - qx[a]) * (qy[c] - qy[a]) - (qx[c] - qx[a]) * (qy[b] - qy[a]), s1 = (px[b] - px[a]) * (py[c] - py[a]) - (px[c] - px[a]) * (py[b] - py[a]);
        const lmax = Math.max(Math.hypot(px[b] - px[a], py[b] - py[a]), Math.hypot(px[c] - px[b], py[c] - py[b]), Math.hypot(px[a] - px[c], py[a] - py[c]));
        if (s0 * s1 > 0 && Math.abs(s1) / lmax >= lim) continue;
        bad++;
        for (let q = 0; q < 3; q++) { const v = tri[k + q], u = round < 7 ? 0.5 : 0; px[v] = qx[v] + (px[v] - qx[v]) * u; py[v] = qy[v] + (py[v] - qy[v]) * u; }
      }
      if (!bad) return;
    }
  }
  function femSmooth(px, py, m, bnd) {
    const n = px.length, sx = new Float64Array(n), sy = new Float64Array(n), c = new Float64Array(n);
    for (let it = 0; it < 4; it++) {
      sx.fill(0); sy.fill(0); c.fill(0);
      m.forEach((cnt, key) => { const a = Math.floor(key / FEM.KEY), b = key % FEM.KEY; sx[a] += px[b]; sy[a] += py[b]; c[a]++; sx[b] += px[a]; sy[b] += py[a]; c[b]++; });
      for (let v = 0; v < n; v++) if (!bnd[v] && c[v]) { px[v] += (sx[v] / c[v] - px[v]) * 0.5; py[v] += (sy[v] / c[v] - py[v]) * 0.5; }
    }
  }
  function femMesh(h) {
    const a = femField(), G = femGrid(a, h), m = femEdges(G.tri), bnd = new Uint8Array(G.px.length), qx = G.px.slice(), qy = G.py.slice();
    m.forEach((n, key) => { if (n === 1) { bnd[Math.floor(key / FEM.KEY)] = 1; bnd[key % FEM.KEY] = 1; } });
    for (let v = 0; v < G.px.length; v++) if (bnd[v]) femSnap(G.px, G.py, v, a, h);
    femSmooth(G.px, G.py, m, bnd);
    femRelax(G.px, G.py, qx, qy, G.tri, h);
    const map = new Int32Array(G.px.length).fill(-1), x = [], y = [];
    const tri = Int32Array.from(G.tri, v => { if (map[v] < 0) { map[v] = x.length; x.push(G.px[v]); y.push(G.py[v]); } return map[v]; });
    return { x: Float64Array.from(x), y: Float64Array.from(y), tri, h };
  }
  function femRest(S, k, mass) {
    const a = S.tri[k * 3], b = S.tri[k * 3 + 1], c = S.tri[k * 3 + 2];
    const e1x = S.RX[b] - S.RX[a], e1y = S.RY[b] - S.RY[a], e2x = S.RX[c] - S.RX[a], e2y = S.RY[c] - S.RY[a];
    const det = e1x * e2y - e2x * e1y, A = Math.abs(det) / 2;
    S.DM[k * 4] = e2y / det; S.DM[k * 4 + 1] = -e2x / det; S.DM[k * 4 + 2] = -e1y / det; S.DM[k * 4 + 3] = e1x / det;
    S.AR[k] = A; mass[a] += A / 3; mass[b] += A / 3; mass[c] += A / 3;
    S.hmin = Math.min(S.hmin, 2 * A / Math.max(Math.hypot(e1x, e1y), Math.hypot(e2x, e2y), Math.hypot(e2x - e1x, e2y - e1y)));
  }
  function femComponents(S) {
    const par = new Int32Array(S.nv);
    for (let i = 0; i < S.nv; i++) par[i] = i;
    const find = i => { for (let n = 0; n < S.nv && par[i] !== i; n++) { par[i] = par[par[i]]; i = par[i]; } return i; };
    for (let k = 0; k < S.nt; k++) { const r = find(S.tri[k * 3]); par[find(S.tri[k * 3 + 1])] = r; par[find(S.tri[k * 3 + 2])] = r; }
    const roots = [], minx = [];
    for (let v = 0; v < S.nv; v++) {
      const r = find(v); let c = roots.indexOf(r);
      if (c < 0) { c = roots.length; roots.push(r); minx.push(1e9); }
      S.comp[v] = c; minx[c] = Math.min(minx[c], S.RX[v]);
    }
    const order = roots.map((r, i) => i).sort((a, b) => minx[a] - minx[b]), rank = new Int32Array(roots.length);
    order.forEach((c, i) => { rank[c] = i; });
    for (let v = 0; v < S.nv; v++) { S.comp[v] = rank[S.comp[v]]; S.Y[v] -= 70; }
    S.nc = roots.length; S.rel = new Float64Array(S.nc); S.BB = new Float64Array(S.nc * 3); S.anch = new Uint8Array(S.nc);
    for (let c = 0; c < S.nc; c++) S.rel[c] = 0.12 + 0.1 * c;
  }
  function femInit(M) {
    const nv = M.x.length, nt = M.tri.length / 3, f64 = n => new Float64Array(n);
    const S = /** @type {any} */ ({ nv, nt, tri: M.tri, RX: M.x, RY: M.y, X: Float64Array.from(M.x), Y: Float64Array.from(M.y), VX: f64(nv), VY: f64(nv), FX: f64(nv), FY: f64(nv), IM: f64(nv), DM: f64(nt * 4), AR: f64(nt),
      SV: new Float32Array(nt), SJ: new Float32Array(nt).fill(1), BK: new Uint8Array(nt), BV: new Uint8Array(nt), pin: new Uint8Array(nv), gf: new Uint8Array(nv), NVAL: f64(nv), NWT: f64(nv), ORD: new Int32Array(nt), CNT: new Int32Array(FEM.NB + 1), CUR: new Int32Array(FEM.NB + 1), comp: new Int32Array(nv),
      hmin: 1e9, sub: 1, gn: 0, gi: new Int32Array(48), gox: f64(48), goy: f64(48), gtx: 0, gty: 0, userDown: false, userAt: -99, gNext: 1.45, gStart: 0, gax: 0, gay: 0, gDir: 1, pokes: 2, ghost: false });
    const mass = f64(nv);
    for (let k = 0; k < nt; k++) femRest(S, k, mass);
    for (let v = 0; v < nv; v++) S.IM[v] = mass[v] > 0 ? 1 / mass[v] : 0;
    femComponents(S);
    const all = [], bnd = [];
    femEdges(S.tri).forEach((n, key) => { const a = Math.floor(key / FEM.KEY), b = key % FEM.KEY; all.push(a, b); if (n === 1) bnd.push(a, b); });
    S.ED = Int32Array.from(all); S.BD = Int32Array.from(bnd);
    femBevel(S);
    return S;
  }
  function femBevel(S) {
    const m = femEdges(S.tri), owner = new Map(), depth = new Int32Array(S.nt).fill(99);
    for (let k = 0; k < S.nt; k++) for (let e = 0; e < 3; e++) {
      const key = femKey(S.tri[k * 3 + e], S.tri[k * 3 + (e + 1) % 3]);
      if (m.get(key) === 1) depth[k] = 0; else if (owner.has(key)) owner.set(key, [owner.get(key)[0], k]); else owner.set(key, [k]);
    }
    for (let d = 0; d < 4; d++) owner.forEach(p => { if (p.length === 2 && depth[p[0]] === d && depth[p[1]] > d + 1) depth[p[1]] = d + 1; if (p.length === 2 && depth[p[1]] === d && depth[p[0]] > d + 1) depth[p[0]] = d + 1; });
    for (let k = 0; k < S.nt; k++) S.BV[k] = Math.min(depth[k], 4);
  }
  function femForces(S, lam, mu, store) {
    const { X, Y, FX, FY, DM, AR, tri } = S;
    FX.fill(0); FY.fill(0);
    for (let k = 0; k < S.nt; k++) {
      const a = tri[k * 3], b = tri[k * 3 + 1], c = tri[k * 3 + 2], m00 = DM[k * 4], m01 = DM[k * 4 + 1], m10 = DM[k * 4 + 2], m11 = DM[k * 4 + 3];
      const e1x = X[b] - X[a], e1y = Y[b] - Y[a], e2x = X[c] - X[a], e2y = Y[c] - Y[a];
      const F00 = e1x * m00 + e2x * m10, F01 = e1x * m01 + e2x * m11, F10 = e1y * m00 + e2y * m10, F11 = e1y * m01 + e2y * m11;
      let rc = F00 + F11, rs = F10 - F01; const rn = Math.hypot(rc, rs) || 1; rc /= rn; rs /= rn;
      const e00 = rc * F00 + rs * F10 - 1, e11 = -rs * F01 + rc * F11 - 1, e01 = 0.5 * (rc * F01 + rs * F11 - rs * F00 + rc * F10), tr = lam * (e00 + e11);
      const s00 = 2 * mu * e00 + tr, s11 = 2 * mu * e11 + tr, s01 = 2 * mu * e01;
      const P00 = rc * s00 - rs * s01, P01 = rc * s01 - rs * s11, P10 = rs * s00 + rc * s01, P11 = rs * s01 + rc * s11;
      const A = AR[k], H00 = -A * (P00 * m00 + P01 * m01), H01 = -A * (P00 * m10 + P01 * m11), H10 = -A * (P10 * m00 + P11 * m01), H11 = -A * (P10 * m10 + P11 * m11);
      FX[b] += H00; FY[b] += H10; FX[c] += H01; FY[c] += H11; FX[a] -= H00 + H01; FY[a] -= H10 + H11;
      if (store) { S.SV[k] = Math.sqrt(s00 * s00 - s00 * s11 + s11 * s11 + 3 * s01 * s01) / (2 * mu); S.SJ[k] = F00 * F11 - F01 * F10; }
    }
  }
  function femIntegrate(S, h, t) {
    const { X, Y, VX, VY, FX, FY, IM } = S, c = 1 - Math.exp(-h * 30);
    for (let i = 0; i < S.gn; i++) {
      const v = S.gi[i], dx = (S.gtx + S.gox[i] - X[v]) * c, dy = (S.gty + S.goy[i] - Y[v]) * c;
      X[v] += dx; Y[v] += dy; VX[v] = dx / h; VY[v] = dy / h;
    }
    for (let v = 0; v < S.nv; v++) {
      if (S.gf[v]) continue;
      if (S.pin[v] || t < S.rel[S.comp[v]]) { VX[v] = VY[v] = 0; continue; }
      VX[v] += h * FX[v] * IM[v]; VY[v] += h * (FY[v] * IM[v] + FEM.G);
      X[v] += h * VX[v]; Y[v] += h * VY[v];
      if (Y[v] > FEM.FLOOR) { Y[v] = FEM.FLOOR; VY[v] = Math.min(0, VY[v]); VX[v] *= 0.8; if (S.RY[v] > FEM.FLOOR - 2.5) { VX[v] = 0; S.pin[v] = 1; S.anch[S.comp[v]] = 1; } }
      if (X[v] < 3) { X[v] = 3; VX[v] = Math.abs(VX[v]) * 0.3; } else if (X[v] > W - 3) { X[v] = W - 3; VX[v] = -Math.abs(VX[v]) * 0.3; }
    }
  }
  function femSimulate(S, dt, t, p) {
    const E = p.E * 1e6, mu = E / (2 * (1 + p.nu)), lam = E * p.nu / ((1 + p.nu) * (1 - 2 * p.nu));
    const step = Math.min(0.8 * S.hmin / Math.sqrt(lam + 2 * mu), 0.004);
    const n = Math.max(1, Math.min(FEM.MAXSUB, Math.ceil(dt / step))), h = Math.min(dt / n, step);
    S.sub = n;
    for (let s = 0; s < n; s++) { femForces(S, lam, mu, s === n - 1); femIntegrate(S, h, t); }
    femDamp(S, 1 - Math.exp(-p.damp * dt));
  }
  function femDamp(S, k) {
    for (let v = 0; v < S.nv; v++) if (S.anch[S.comp[v]]) { S.VX[v] *= 1 - k; S.VY[v] *= 1 - k; }
  }
  function femGrabAt(S, x, y, t) {
    let best = -1, bd = 44 * 44;
    for (let v = 0; v < S.nv; v++) { const d = (S.X[v] - x) ** 2 + (S.Y[v] - y) ** 2; if (d < bd && t >= S.rel[S.comp[v]]) { bd = d; best = v; } }
    if (best < 0) return false;
    const cx = S.X[best], cy = S.Y[best];
    femDrop(S);
    for (let v = 0; v < S.nv && S.gn < 48; v++) {
      if (S.comp[v] !== S.comp[best] || (S.X[v] - cx) ** 2 + (S.Y[v] - cy) ** 2 > 225) continue;
      S.gi[S.gn] = v; S.gox[S.gn] = S.X[v] - x; S.goy[S.gn] = S.Y[v] - y; S.gf[v] = 1; S.pin[v] = 0; S.gn++;
    }
    S.gtx = x; S.gty = y;
    return true;
  }
  function femDrop(S) {
    for (let i = 0; i < S.gn; i++) S.gf[S.gi[i]] = 0;
    S.gn = 0;
  }
  function femGhost(S, t) {
    if (S.userDown || t - S.userAt < 3.5) { S.ghost = false; return; }
    if (!S.ghost && t >= S.gNext) {
      const c = S.pokes++ % S.nc; let top = -1;
      for (let v = 0; v < S.nv; v++) if (S.comp[v] === c && (top < 0 || S.Y[v] < S.Y[top])) top = v;
      if (top < 0 || !femGrabAt(S, S.X[top], S.Y[top] + 4, t)) { S.gNext = t + 1; return; }
      S.ghost = true; S.gStart = t; S.gax = S.X[top]; S.gay = S.Y[top] + 4; S.gDir = c % 2 ? -1 : 1;
    }
    if (!S.ghost) return;
    const u = t - S.gStart, k = EX.ease.inOut(Math.min(1, u / 0.5));
    S.gtx = S.gax + S.gDir * 26 * k; S.gty = S.gay - 40 * k;
    if (u > 0.62) { S.ghost = false; femDrop(S); S.gNext = t + 1.6; }
  }
  function femShadows(g, S) {
    const B = S.BB;
    for (let c = 0; c < S.nc; c++) { B[c * 3] = 1e9; B[c * 3 + 1] = -1e9; B[c * 3 + 2] = -1e9; }
    for (let v = 0; v < S.nv; v++) { const c = S.comp[v] * 3; B[c] = Math.min(B[c], S.X[v]); B[c + 1] = Math.max(B[c + 1], S.X[v]); B[c + 2] = Math.max(B[c + 2], S.Y[v]); }
    for (let c = 0; c < S.nc; c++) {
      const k = EX.clamp01(1 - (FEM.FLOOR - B[c * 3 + 2]) / 170);
      if (k > 0) softEllipse(g, (B[c * 3] + B[c * 3 + 1]) / 2, FEM.FLOOR + 3, (B[c * 3 + 1] - B[c * 3]) * (0.5 + 0.2 * k), 4 + 3 * k, 0.75 * k);
    }
  }
  function femPaint(g, S, view, R) {
    const T = S.tri, X = S.X, Y = S.Y, cnt = S.CNT, cur = S.CUR;
    const NV = S.NVAL, NW = S.NWT;
    NV.fill(0); NW.fill(0); cnt.fill(0);
    for (let k = 0; k < S.nt; k++) {
      const r = view ? 1.2 + S.BV[k] * 1.3 + (S.SJ[k] - 1) * 18 : 32 * Math.log(S.SV[k] / FEM.SLO + 1e-9) / Math.log(FEM.SHI / FEM.SLO);
      for (let q = 0; q < 3; q++) { NV[T[k * 3 + q]] += r * S.AR[k]; NW[T[k * 3 + q]] += S.AR[k]; }
    }
    for (let k = 0; k < S.nt; k++) {
      const a = T[k * 3], c = T[k * 3 + 1], d = T[k * 3 + 2], r = (NV[a] / NW[a] + NV[c] / NW[c] + NV[d] / NW[d]) / 3;
      const b = view ? (S.comp[a] % 5) * 8 + Math.max(0, Math.min(7, Math.round(r))) : Math.max(0, Math.min(31, Math.floor(r)));
      S.BK[k] = b; cnt[b + 1]++;
    }
    for (let b = 0; b < FEM.NB; b++) { cnt[b + 1] += cnt[b]; cur[b] = cnt[b]; }
    for (let k = 0; k < S.nt; k++) S.ORD[cur[S.BK[k]]++] = k;
    const pal = view ? R.jel : R.ramp;
    g.lineWidth = 0.9; g.lineJoin = 'round';
    for (let b = 0; b < FEM.NB; b++) {
      if (cnt[b + 1] === cnt[b]) continue;
      g.beginPath();
      for (let i = cnt[b]; i < cnt[b + 1]; i++) { const k = S.ORD[i] * 3, a = T[k], c = T[k + 1], d = T[k + 2]; g.moveTo(X[a], Y[a]); g.lineTo(X[c], Y[c]); g.lineTo(X[d], Y[d]); g.closePath(); }
      g.fillStyle = g.strokeStyle = pal[b]; g.fill(); g.stroke();
    }
    femLines(g, S, S.ED, view ? 'rgba(255,255,255,0.07)' : 'rgba(11,11,16,0.34)', 0.7);
    femLines(g, S, S.BD, view ? 'rgba(255,255,255,0.55)' : 'rgba(248,241,228,0.92)', 1.4);
  }
  function femLines(g, S, E, col, w) {
    g.beginPath();
    for (let i = 0; i < E.length; i += 2) { g.moveTo(S.X[E[i]], S.Y[E[i]]); g.lineTo(S.X[E[i + 1]], S.Y[E[i + 1]]); }
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  }
  function femHud(g, S, view, R, p, t) {
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    label(g, 'FINITE ELEMENT METHOD', 22, 30, 0.5);
    g.fillStyle = C.cream; g.font = `600 17px ${FONT}`; g.fillText(view ? 'Jelly view, shaded by area change' : 'Corotated linear elasticity', 22, 51);
    g.fillStyle = 'rgba(244,239,230,0.55)'; g.font = `12px ${FONT}`;
    g.fillText(`${S.nt} triangles, ${S.sub} substeps per frame, E ${p.E} kPa, ν ${p.nu.toFixed(2)}`, 22, 69);
    g.textAlign = 'right'; label(g, view ? 'AREA CHANGE' : 'VON MISES STRESS', 620, 30, 0.5);
    g.fillStyle = view ? R.legJ : R.leg; g.fillRect(476, 38, 144, 6);
    const kpa = x => (x * p.E / (1 + p.nu)).toFixed(x < 0.01 ? 1 : 0) + ' kPa';
    g.fillStyle = 'rgba(244,239,230,0.45)'; g.font = `10px ${FONT}`; g.fillText(view ? 'stretched' : kpa(FEM.SHI), 620, 57);
    g.textAlign = 'left'; g.fillText(view ? 'squashed' : kpa(FEM.SLO) + ', log scale', 476, 57);
    g.textAlign = 'right'; g.fillStyle = 'rgba(244,239,230,0.38)'; g.font = `11px ${FONT}`; g.fillText('drag a letter', 620, 344);
    if (S.gn > 0) {
      const a = S.ghost ? EX.clamp01(Math.min(t - S.gStart, 0.7 - (t - S.gStart)) * 8) : 1;
      g.globalAlpha = a; g.strokeStyle = C.cream; g.lineWidth = 1.5; g.fillStyle = 'rgba(244,239,230,0.18)';
      g.beginPath(); g.arc(S.gtx, S.gty, 9, 0, Math.PI * 2); g.fill(); g.stroke(); g.globalAlpha = 1;
    }
  }
  function femResources(g) {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#17152f'); bg.addColorStop(0.88, '#0d0c18');
    const floor = g.createLinearGradient(0, FEM.FLOOR, 0, H); floor.addColorStop(0, '#1f1c3d'); floor.addColorStop(1, '#0b0b10');
    const stops = ['#2b2470', '#7a5cff', '#ff5a36', '#ffb020', '#f8f1e4'], base = [C.coral, C.amber, C.green, C.cyan, C.violet], jel = [];
    base.forEach(c => { for (let i = 0; i < 8; i++) { const x = i / 7; jel.push(css(x < 0.5 ? mixRGB(mixRGB(hex(c), hex(C.navy), 0.55), hex(c), x * 2) : mixRGB(hex(c), hex(C.cream), (x - 0.5) * 0.9))); } });
    const leg = g.createLinearGradient(476, 0, 620, 0), legJ = g.createLinearGradient(476, 0, 620, 0);
    stops.forEach((s, i) => leg.addColorStop(i / 4, s));
    legJ.addColorStop(0, jel[0]); legJ.addColorStop(0.5, jel[4]); legJ.addColorStop(1, jel[7]);
    return { bg, floor, ramp: ramp(stops, 32), jel, leg, legJ };
  }

  EX.add({
    cat: 'scratch', id: 'x2-fem', title: 'Finite element jelly', aka: 'FEM, finite element method, corotated linear elasticity, constant strain triangles, von Mises stress plot, soft body', tool: 'Plain JavaScript FEM (constant strain triangles, corotated linear elasticity, symplectic Euler) + Canvas 2D', runs: 'CPU',
    notice: 'The word is cut into about 500 triangles, and every substep each one works out its own stress: the deformation gradient, its rotation removed by a 2D polar decomposition, then Hooke\'s law with Young\'s modulus and Poisson\'s ratio. The color is the von Mises stress averaged at the nodes, the plot an engineer reads, and Jelly view shades the same simulation. Set Young\'s modulus below about 70 kPa and the thin letters buckle under their own weight. Drag any letter.',
    use: 'jelly type that squashes by real material values, stress-plot visuals, soft props that stay stable when pulled hard',
    params: [{ key: 'E', label: 'Young\'s modulus', min: 40, max: 200, step: 5, value: 150, unit: ' kPa' }, { key: 'nu', label: 'Poisson\'s ratio', min: 0, max: 0.42, step: 0.01, value: 0.35 }, { key: 'damp', label: 'Wobble damping', min: 0, max: 8, step: 0.1, value: 2.2, unit: ' /s' }, { key: 'h', label: 'Element size', min: 6, max: 11, step: 1, value: 8, unit: ' px', restart: true }],
    prompt: 'Write a 2D finite element soft body from scratch in plain JavaScript and Canvas 2D. Draw the word JELLY in bold Bahnschrift into an offscreen mask, keep the cells of a grid with {h} spacing whose center is inside, split each into 2 triangles (cut off the outer corner of each staircase step), snap the boundary vertices to the exact anti-aliased edge and pull back any triangle that would flip or get too thin. Every substep, for each constant strain triangle, build the deformation gradient F from the inverse rest shape, remove its rotation with a 2D polar decomposition (corotated linear elasticity), apply Hooke\'s law with Young\'s modulus {E} and Poisson\'s ratio {nu} (gummy candy: 1 px = 1 mm, density 1000 kg/m3, gravity 9.81 m/s2), integrate with symplectic Euler with the substep count set by the wave speed, glue the feet (the vertices that rest on the floor) when they land, give every other floor contact friction, and damp the velocities of landed letters at {damp}. Drop the letters one by one onto a floor, let the pointer drag the vertices under it (they follow it with a 33 ms lag), and color each triangle by its von Mises stress (averaged at the nodes, log scale) on an indigo, violet, coral, amber, cream ramp with a legend; add a Jelly view that shades each letter by its area change.',
    controls: [{ label: 'Stress plot', on: true, fn: L => { L.state.view = 0; } }, { label: 'Jelly view', fn: L => { L.state.view = 1; } }],
    setup(cv, L) {
      const g = cv.getContext('2d'), st = (L.state = L.state || { view: 0 }), S = femInit(femMesh(L.p.h)), R = femResources(g);
      const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      cv.style.cursor = 'grab'; cv.style.touchAction = 'none';
      cv.onpointerdown = e => { const q = at(e); S.ghost = false; S.userAt = L.t; if (femGrabAt(S, q[0], q[1], L.t)) { S.userDown = true; cv.setPointerCapture(e.pointerId); } };
      cv.onpointermove = e => { if (!S.userDown) return; const q = at(e); S.gtx = q[0]; S.gty = q[1]; S.userAt = L.t; };
      cv.onpointerup = cv.onpointercancel = () => { S.userDown = false; femDrop(S); S.userAt = L.t; };
      return (t, dt) => {
        femGhost(S, t); femSimulate(S, Math.min(dt, 1 / 40), t, L.p);
        g.fillStyle = R.bg; g.fillRect(0, 0, W, H); g.fillStyle = R.floor; g.fillRect(0, FEM.FLOOR, W, H - FEM.FLOOR);
        g.fillStyle = 'rgba(244,239,230,0.12)'; g.fillRect(0, FEM.FLOOR, W, 1);
        femShadows(g, S); femPaint(g, S, st.view, R); femHud(g, S, st.view, R, L.p, t);
      };
    },
  });

  const VM_OP = { push: 0, dup: 1, drop: 2, add: 3, sub: 4, mul: 5, less: 6, jnz: 7, call: 8, ret: 9, fd: 10, back: 11, left: 12, right: 13, hue: 14, halt: 15 };
  const VM_PROGS = [
    { name: 'rosette', k: [4, 30, 10, 0], o: [0.5, 0.5], sc: 1, src: [['', 'push', 36], ['ring', 'push', 4], ['side', 'fd', 82], ['', 'right', 90], ['', 'sub', 1], ['', 'dup'], ['', 'jnz', 'side'],
      ['', 'drop'], ['', 'right', 'k'], ['', 'hue', 1], ['', 'sub', 1], ['', 'dup'], ['', 'jnz', 'ring'], ['', 'halt']] },
    { name: 'squiral', k: [86, 128, 91, 2.5], o: [0.5, 0.5], sc: 1, src: [['', 'push', 4], ['loop', 'dup'], ['', 'fd'], ['', 'right', 'k'], ['', 'hue', 0.4], ['', 'add', 3], ['', 'dup'], ['', 'less', 220], ['', 'jnz', 'loop'], ['', 'halt']] },
    { name: 'tree', k: [10, 42, 24, 6], o: [0.5, 0.97], sc: 1.4, src: [['', 'push', 62], ['', 'call', 'tree'], ['', 'halt'], ['tree', 'dup'], ['', 'less', 7], ['', 'jnz', 'leaf'], ['', 'dup'], ['', 'fd'], ['', 'left', 'k'],
      ['', 'dup'], ['', 'mul', 0.68], ['', 'call', 'tree'], ['', 'right', 'k'], ['', 'right', 'k'], ['', 'dup'], ['', 'mul', 0.68], ['', 'call', 'tree'], ['', 'left', 'k'], ['', 'dup'], ['', 'back'], ['leaf', 'drop'], ['', 'ret']] },
  ];
  const VM = { LP: [12, 12, 206, 336], SP: [226, 12, 70, 336], DP: [304, 12, 324, 336], RAMP: ramp([C.coral, C.amber, C.cream, C.cyan, C.violet, C.coral], 64) };
  function vmParse(P) {
    const n = P.src.length, at = {}, c = { name: P.name, k: P.k, o: P.o, sc: P.sc, n, op: new Uint8Array(n), arg: new Float64Array(n), kind: new Uint8Array(n), lab: [], ops: [], txt: [] };
    P.src.forEach((s, i) => { if (s[0]) at[s[0]] = i; });
    P.src.forEach((s, i) => {
      const a = s[2]; c.op[i] = VM_OP[s[1]]; c.lab.push(s[0] ? s[0] + ':' : ''); c.ops.push(s[1]); c.txt.push(a === undefined ? '' : String(a));
      if (a === undefined) return;
      if (a === 'k') c.kind[i] = 2; else if (typeof a === 'string') { c.kind[i] = 3; c.arg[i] = at[a]; } else { c.kind[i] = 1; c.arg[i] = a; }
    });
    return c;
  }
  function vmNew(prog, t) {
    const [w, h] = [VM.DP[2], VM.DP[3]];
    return { prog, pc: 0, sp: 0, S: new Float64Array(40), csp: 0, R: new Int32Array(24), x: prog.o[0] * w, y: prog.o[1] * h, hd: 0, hue: 0, halted: false, err: '', steps: 0,
      heat: new Float32Array(prog.n), flash: new Float32Array(40), t0: t, acc: 0, bar: 50, fx: 0, fy: 0, fh: 0, lastOp: -1, live: new Float64Array(6), hasLive: false, phase: 0, tp: 0, fade: 1 };
  }
  function vmLine(g, L, u, p) {
    const x = L[0] + (L[2] - L[0]) * u, y = L[1] + (L[3] - L[1]) * u;
    g.strokeStyle = VM.RAMP[((Math.floor(L[4] * 64) % 64) + 64) % 64]; g.lineCap = 'round';
    g.globalAlpha = 0.16; g.lineWidth = p.width * L[5] * 3.4; g.beginPath(); g.moveTo(L[0], L[1]); g.lineTo(x, y); g.stroke();
    g.globalAlpha = 1; g.lineWidth = p.width * L[5]; g.stroke();
  }
  function vmCommit(vm, og, p) { if (vm.hasLive) vmLine(og, vm.live, 1, p); vm.hasLive = false; }
  function vmMove(vm, d, draw, og, p) {
    const s = d * vm.prog.sc * p.scale, r = vm.hd * Math.PI / 180, x1 = vm.x + s * Math.sin(r), y1 = vm.y - s * Math.cos(r);
    if (draw) {
      vmCommit(vm, og, p);
      const L = vm.live; L[0] = vm.x; L[1] = vm.y; L[2] = x1; L[3] = y1; L[4] = vm.hue * p.drift / 360 + vm.csp * 0.085; L[5] = Math.max(0.4, 1.25 - 0.13 * vm.csp);
      vm.hasLive = true;
    }
    vm.x = x1; vm.y = y1;
  }
  function vmStep(vm, k, og, p) {
    const P = vm.prog, i = vm.pc, op = P.op[i], kd = P.kind[i], S = vm.S, imm = kd === 1 || kd === 2, arg = kd === 2 ? k : P.arg[i];
    vm.heat[i] = 1; vm.steps++; vm.pc = i + 1; vm.fx = vm.x; vm.fy = vm.y; vm.fh = vm.hd; vm.lastOp = op;
    if (op === 0) S[vm.sp++] = arg;
    else if (op === 1) { S[vm.sp] = S[vm.sp - 1]; vm.sp++; }
    else if (op === 2) vm.sp--;
    else if (op <= 6) { const b = imm ? arg : S[--vm.sp], a = S[vm.sp - 1]; S[vm.sp - 1] = op === 3 ? a + b : op === 4 ? a - b : op === 5 ? a * b : (a < b ? 1 : 0); }
    else if (op === 7) { if (S[--vm.sp] !== 0) vm.pc = P.arg[i]; }
    else if (op === 8) { vm.R[vm.csp++] = vm.pc; vm.pc = P.arg[i]; }
    else if (op === 9) { if (vm.csp > 0) vm.pc = vm.R[--vm.csp]; else vm.halted = true; }
    else if (op <= 11) vmMove(vm, (op === 10 ? 1 : -1) * (imm ? arg : S[--vm.sp]), op === 10, og, p);
    else if (op <= 13) vm.hd += (op === 13 ? 1 : -1) * (imm ? arg : S[--vm.sp]);
    else if (op === 14) vm.hue += imm ? arg : S[--vm.sp];
    else { vm.halted = true; vm.pc = i; }
    if (vm.sp < 0 || vm.sp > 36 || vm.csp > 22) { vm.halted = true; vm.err = 'stack overflow'; vm.sp = Math.max(0, Math.min(36, vm.sp)); vm.csp = Math.min(22, vm.csp); }
    if (vm.sp > 0) vm.flash[vm.sp - 1] = 1;
  }
  function vmLoad(R, idx, t) {
    const P = R.progs[idx];
    R.cur = idx; R.vm = vmNew(P, t); R.og.clearRect(0, 0, VM.DP[2], VM.DP[3]); R.runs++;
    R.kDef = P.k[2] + P.k[3] * Math.sin(R.runs * 2.4);
    if (t - R.kAt >= 2.5) R.k = R.kDef;
  }
  function vmTick(R, st, t, dt, p) {
    if (st.jump) { st.jump = false; vmLoad(R, Math.max(0, st.mode), t); }
    const vm = R.vm, P = vm.prog, user = t - R.kAt < 2.5;
    const kt = user ? P.k[0] + (P.k[1] - P.k[0]) * R.kx : R.kDef;
    R.k += (kt - R.k) * (1 - Math.exp(-dt * 10));
    if (vm.phase === 0) {
      vm.acc += dt * Math.pow(2, p.speed);
      const n = Math.min(4096, Math.floor(vm.acc));
      vm.acc -= n;
      for (let i = 0; i < n && !vm.halted; i++) vmStep(vm, R.k, R.og, p);
      if (vm.halted) { vmCommit(vm, R.og, p); vm.phase = 1; vm.tp = t; }
    } else if (vm.phase === 1 && t - vm.tp > 2.2) { vm.phase = 2; vm.tp = t; }
    else if (vm.phase === 2) { vm.fade = 1 - (t - vm.tp) / 0.5; if (vm.fade <= 0) vmLoad(R, st.mode < 0 ? (R.cur + 1) % R.progs.length : st.mode, t); }
  }
  function vmListing(g, vm, t, dt) {
    const P = vm.prog, n = P.n, lh = Math.min(16, 292 / n), y0 = 54, x0 = VM.LP[0];
    vm.bar += (y0 + vm.pc * lh - vm.bar) * (1 - Math.exp(-dt * 28));
    g.fillStyle = 'rgba(122,92,255,0.36)'; g.beginPath(); g.roundRect(x0 + 6, vm.bar - lh * 0.76, VM.LP[2] - 12, lh, 3); g.fill();
    g.font = `11px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (let i = 0; i < n; i++) {
      const a = EX.clamp01((t - vm.t0 - i * 0.03) / 0.35), e = EX.ease.out(a), y = y0 + i * lh, x = x0 + (1 - e) * 16;
      if (a <= 0) continue;
      g.globalAlpha = e * vm.heat[i]; g.fillStyle = C.coral; g.fillRect(x0 + 6, y - lh * 0.72, 3, lh - 2);
      g.globalAlpha = e; g.fillStyle = '#5f5b85'; g.fillText(String(i).padStart(2, '0'), x + 12, y);
      g.fillStyle = C.amber; g.fillText(P.lab[i], x + 34, y);
      g.fillStyle = i === vm.pc ? C.cream : C.cyan; g.fillText(P.ops[i], x + 78, y);
      g.fillStyle = P.kind[i] === 2 ? C.coral : P.kind[i] === 3 ? C.amber : 'rgba(244,239,230,0.85)'; g.fillText(P.txt[i], x + 124, y);
      vm.heat[i] *= Math.exp(-dt * 2.4);
    }
    g.globalAlpha = 1;
  }
  function vmStack(g, vm, dt) {
    const x = VM.SP[0] + 7, w = VM.SP[2] - 14, base = 198, sh = 18, top = Math.max(0, vm.sp - 8);
    g.font = `11px ${MONO}`; g.textAlign = 'center';
    for (let i = top; i < vm.sp; i++) {
      const y = base - (i - top + 1) * sh, f = vm.flash[i], v = vm.S[i];
      g.fillStyle = css(mixRGB(hex('#2a2652'), hex(C.violet), f)); g.beginPath(); g.roundRect(x, y, w, sh - 3, 3); g.fill();
      g.fillStyle = f > 0.5 ? '#fff' : C.cream; g.fillText(Number.isInteger(v) ? String(v) : v.toFixed(1), x + w / 2, y + 11);
    }
    for (let i = 0; i < 40; i++) vm.flash[i] *= Math.exp(-dt * 6);
    if (top > 0) { g.fillStyle = 'rgba(244,239,230,0.4)'; g.fillText(`+${top}`, x + w / 2, base - 8 * sh - 6); }
    const ctop = Math.max(0, vm.csp - 7);
    for (let i = ctop; i < vm.csp; i++) {
      const y = 338 - (i - ctop + 1) * 14;
      g.fillStyle = 'rgba(255,176,32,0.22)'; g.beginPath(); g.roundRect(x, y, w, 11, 2); g.fill();
      g.fillStyle = C.amber; g.font = `9px ${MONO}`; g.fillText(`ret ${String(vm.R[i]).padStart(2, '0')}`, x + w / 2, y + 9); g.font = `11px ${MONO}`;
    }
    g.textAlign = 'right'; g.fillStyle = C.amber; g.font = `600 11px ${MONO}`; g.fillText(String(vm.csp), x + w, 232);
  }
  function vmTurtle(g, R, p) {
    const vm = R.vm, [px, py, pw, ph] = VM.DP, rate = Math.pow(2, p.speed), u = rate > 40 ? 1 : EX.ease.inOut(EX.clamp01(vm.acc)), moved = vm.lastOp >= 10 && vm.lastOp <= 13 && vm.phase === 0;
    g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, 10); g.clip();
    g.globalAlpha = Math.max(0, vm.fade); g.drawImage(R.oc, px, py); g.globalAlpha = 1;
    g.translate(px, py);
    if (vm.hasLive) vmLine(g, vm.live, moved && vm.lastOp === 10 ? u : 1, p);
    const k = moved ? u : 1, x = vm.fx + (vm.x - vm.fx) * k, y = vm.fy + (vm.y - vm.fy) * k, hd = (vm.fh + (vm.hd - vm.fh) * k) * Math.PI / 180;
    g.globalAlpha = Math.max(0, vm.fade); g.fillStyle = 'rgba(244,239,230,0.14)'; g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill();
    g.translate(x, y); g.rotate(hd); g.fillStyle = C.cream; g.beginPath(); g.moveTo(0, -8); g.lineTo(5.5, 5); g.lineTo(0, 2.5); g.lineTo(-5.5, 5); g.closePath(); g.fill();
    g.restore();
  }
  function vmHud(g, R, t) {
    const vm = R.vm, P = vm.prog, [px, py, pw] = VM.DP, f = EX.clamp01((R.k - P.k[0]) / (P.k[1] - P.k[0]));
    g.fillStyle = R.band; g.beginPath(); g.roundRect(px, py + 290, pw, 46, [0, 0, 10, 10]); g.fill();
    g.textAlign = 'right'; g.font = `600 13px ${FONT}`; g.fillStyle = C.cream; g.fillText(P.name, px + pw - 14, py + 21);
    const run = vm.phase === 0, a = run ? 0.55 + 0.45 * Math.sin(t * 9) : 1;
    g.fillStyle = run ? C.coral : C.green; g.globalAlpha = a; g.beginPath(); g.arc(px + pw - 22 - g.measureText(P.name).width, py + 16.5, 3.5, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    g.textAlign = 'left'; g.font = `11px ${MONO}`; g.fillStyle = C.coral; g.fillText(`k ${R.k.toFixed(1)}`, px + 14, py + 322);
    g.fillStyle = 'rgba(244,239,230,0.12)'; g.fillRect(px + 70, py + 318, 90, 3); g.fillStyle = C.coral; g.fillRect(px + 70 + f * 86, py + 316, 4, 7);
    g.textAlign = 'right'; g.fillStyle = 'rgba(244,239,230,0.55)'; g.fillText(vm.err || (run ? `pc ${String(vm.pc).padStart(2, '0')}  steps ${vm.steps}` : `halt  steps ${vm.steps}`), px + pw - 14, py + 322);
  }
  function vmBackground() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    [VM.LP, VM.SP].forEach(r => { g.fillStyle = '#13122a'; g.beginPath(); g.roundRect(r[0], r[1], r[2], r[3], 10); g.fill(); });
    const [px, py, pw, ph] = VM.DP;
    g.fillStyle = '#100f24'; g.beginPath(); g.roundRect(px, py, pw, ph, 10); g.fill();
    g.fillStyle = 'rgba(244,239,230,0.08)';
    for (let y = py + 14; y < py + ph; y += 16) for (let x = px + 10; x < px + pw; x += 16) g.fillRect(x, y, 1.2, 1.2);
    label(g, 'PROGRAM', VM.LP[0] + 12, 32, 0.5); label(g, 'STACK', VM.SP[0] + 10, 32, 0.5); label(g, 'CALLS', VM.SP[0] + 8, 232, 0.5); label(g, 'TURTLE', px + 14, 32, 0.5);
    g.fillStyle = 'rgba(244,239,230,0.1)'; g.fillRect(VM.SP[0] + 8, 214, VM.SP[2] - 16, 1);
    return c;
  }

  EX.add({
    cat: 'scratch', id: 'x2-vm', title: 'Stack machine that draws', aka: 'bytecode interpreter, virtual machine, fetch-decode-execute loop, turtle graphics, LOGO', tool: 'Plain JavaScript bytecode interpreter (operand stack, call stack, 16 opcodes) + Canvas 2D turtle', runs: 'CPU',
    notice: 'A 16-opcode virtual machine runs the listing on the left one instruction at a time: fetch the opcode at the program counter, pop its operands from the stack, execute, push the result. Loops are a counter on the stack and a jump, the tree is real recursion on the call stack, and fd, left and right steer a turtle. The pointer sets register k, which the programs read while they run; click to run again.',
    use: 'showing how code executes, generative drawings driven by a tiny language, live-coded visuals and title patterns',
    params: [{ key: 'speed', label: 'Speed (2^n steps per second)', min: 1, max: 12, step: 0.5, value: 8.5 }, { key: 'width', label: 'Pen width', min: 0.5, max: 4, step: 0.1, value: 1.6, unit: ' px' }, { key: 'scale', label: 'Turtle scale', min: 0.6, max: 1.3, step: 0.05, value: 1 }, { key: 'drift', label: 'Hue step', min: 0, max: 40, step: 1, value: 10, unit: ' deg' }],
    prompt: 'Write a tiny stack machine in plain JavaScript that draws with a turtle on Canvas 2D: 16 opcodes (push, dup, drop, add, sub, mul, less, jnz, call, ret, fd, back, left, right, hue, halt), an operand stack, a call stack and a register k set by the pointer x. Run three programs written in its assembly (a rosette of 36 squares, a squiral, a recursive tree) at 2^{speed} instructions per second. Show the listing with an eased program counter bar and a heat strip per line, the stack and the call stack as boxes that flash on write, and the turtle drawing with a {width} pen at scale {scale}, stepping {drift} around a coral, amber, cream, cyan, violet palette per hue instruction; at slow speeds, animate each fd and turn.',
    controls: [{ label: 'Tour', on: true, fn: L => { L.state.mode = -1; } }, { label: 'Rosette', fn: L => { L.state.mode = 0; L.state.jump = true; } }, { label: 'Squiral', fn: L => { L.state.mode = 1; L.state.jump = true; } }, { label: 'Tree', fn: L => { L.state.mode = 2; L.state.jump = true; } }],
    setup(cv, L) {
      const g = cv.getContext('2d'), st = (L.state = L.state || { mode: -1, jump: false }), oc = document.createElement('canvas');
      oc.width = VM.DP[2]; oc.height = VM.DP[3];
      const R = /** @type {any} */ ({ bg: vmBackground(), oc, og: oc.getContext('2d'), progs: VM_PROGS.map(vmParse), cur: 0, vm: null, k: 0, kDef: 0, runs: -1, kx: 0.5, kAt: -99 });
      R.band = g.createLinearGradient(0, VM.DP[1] + 290, 0, VM.DP[1] + 330); R.band.addColorStop(0, 'rgba(16,15,36,0)'); R.band.addColorStop(1, 'rgba(16,15,36,0.92)');
      vmLoad(R, Math.max(0, st.mode), 0);
      const sx = e => { const r = cv.getBoundingClientRect(); return EX.clamp01((e.clientX - r.left) * W / r.width / W); };
      cv.style.cursor = 'crosshair'; cv.style.touchAction = 'none';
      cv.onpointermove = e => { R.kx = sx(e); R.kAt = L.t; };
      cv.onpointerdown = e => { R.kx = sx(e); R.kAt = L.t; vmLoad(R, R.cur, L.t); };
      return (t, dt) => {
        vmTick(R, st, t, dt, L.p);
        g.drawImage(R.bg, 0, 0); vmListing(g, R.vm, t, dt); vmStack(g, R.vm, dt); vmTurtle(g, R, L.p); vmHud(g, R, t);
      };
    },
  });

  const SD = { D: 6, F: 480, CX: 380, CY: 178, A: 0.5, KEYS: [[0, 1], [0.35, 1], [0.85, 2], [1.05, 2], [1.55, 3], [5.8, 3], [6.7, 0], [7.9, 0], [8.8, 1], [9.4, 1]], LIGHT: [-0.45, 0.68, 0.58], HALF: [-0.26, 0.4, 0.88] };
  const SD_BASIS = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 0, 0, 1, 1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, 0, 1, 0, 1, 0, 0]];
  function sdCage() {
    const su = [-1, 1, 1, -1], sv = [-1, -1, 1, 1], ids = new Map(), signs = [], F = [], pairs = [];
    const cid = (x, y, z) => { const key = x + ',' + y + ',' + z; if (!ids.has(key)) { ids.set(key, ids.size); signs.push(x, y, z); } return ids.get(key); };
    const corners = SD_BASIS.map(b => su.map((s, j) => cid(b[0] + s * b[3] + sv[j] * b[6], b[1] + s * b[4] + sv[j] * b[7], b[2] + s * b[5] + sv[j] * b[8])));
    SD_BASIS.forEach((b, f) => {
      const c = corners[f], T = [0, 1, 2, 3].map(j => 8 + f * 4 + j);
      F.push(T[0], T[1], T[2], T[3]);
      for (let j = 0; j < 4; j++) { const q = (j + 1) % 4; F.push(c[j], c[q], T[q], T[j]); pairs.push(T[j], T[q]); }
    });
    return { nv: 32, F: Int32Array.from(F), pairs, signs, su, sv };
  }
  function sdPose(cage, t, p, out) {
    const a = SD.A;
    for (let i = 0; i < 24; i++) out[i] = cage.signs[i] * a;
    for (let f = 0; f < 6; f++) {
      const b = SD_BASIS[f], len = a + p.arm * (0.82 + 0.18 * Math.sin(1.3 * t + f * 1.1)), tw = (p.twist + 9 * Math.sin(0.9 * t + f * 2.1)) * Math.PI / 180, ct = Math.cos(tw), stw = Math.sin(tw);
      for (let j = 0; j < 4; j++) {
        const u = (cage.su[j] * ct - cage.sv[j] * stw) * p.taper * a, v = (cage.su[j] * stw + cage.sv[j] * ct) * p.taper * a, o = (8 + f * 4 + j) * 3;
        for (let q = 0; q < 3; q++) out[o + q] = b[q] * len + b[3 + q] * u + b[6 + q] * v;
      }
    }
  }
  function sdTopo(F, nv, sharp) {
    const nf = F.length / 4, key = new Map(), E = [], fe = new Int32Array(nf * 4), ve = [], vf = [];
    for (let v = 0; v < nv; v++) { ve.push([]); vf.push([]); }
    for (let f = 0; f < nf; f++) for (let j = 0; j < 4; j++) {
      const a = F[f * 4 + j], b = F[f * 4 + (j + 1) % 4], k = Math.min(a, b) * 65536 + Math.max(a, b);
      let e = key.get(k);
      if (e === undefined) { e = E.length / 4; key.set(k, e); E.push(a, b, f, -1); ve[a].push(e); ve[b].push(e); } else E[e * 4 + 3] = f;
      fe[f * 4 + j] = e; vf[a].push(f);
    }
    const sh = new Float32Array(E.length / 4);
    for (let i = 0; i < sharp.length; i += 3) { const e = key.get(Math.min(sharp[i], sharp[i + 1]) * 65536 + Math.max(sharp[i], sharp[i + 1])); if (e !== undefined) sh[e] = sharp[i + 2]; }
    return { nf, ne: E.length / 4, E, fe, ve, vf, sh };
  }
  function sdVertexRow(v, F, T, put) {
    const es = T.ve[v], fs = T.vf[v], n = es.length, oth = [];
    let ssum = 0;
    for (const e of es) if (T.sh[e] > 0) { ssum += T.sh[e]; oth.push(T.E[e * 4] === v ? T.E[e * 4 + 1] : T.E[e * 4]); }
    const cnt = oth.length, s = cnt >= 2 ? Math.min(1, ssum / cnt) : 0, k = 1 - s;
    for (const f of fs) for (let j = 0; j < 4; j++) put(F[f * 4 + j], k / (n * n * 4), 0);
    for (const e of es) { put(T.E[e * 4], k / (n * n), 0); put(T.E[e * 4 + 1], k / (n * n), 0); }
    put(v, k * (n - 3) / n, 1);
    if (cnt === 2) { put(v, s * 0.75, 0); put(oth[0], s / 8, 0); put(oth[1], s / 8, 0); } else if (cnt > 2) put(v, s, 0);
  }
  function sdEdgeRow(e, F, T, put) {
    const a = T.E[e * 4], b = T.E[e * 4 + 1], s = Math.min(1, T.sh[e]), k = 1 - s;
    put(a, k / 4 + s / 2, 0.5); put(b, k / 4 + s / 2, 0.5);
    for (let q = 2; q < 4; q++) { const f = T.E[e * 4 + q]; for (let j = 0; j < 4; j++) put(F[f * 4 + j], k / 16, 0); }
  }
  function sdChildren(F, nv, T) {
    const nf = T.nf, NF = new Int32Array(nf * 16), sharp = [];
    for (let f = 0; f < nf; f++) for (let j = 0; j < 4; j++) {
      const o = (f * 4 + j) * 4;
      NF[o] = F[f * 4 + j]; NF[o + 1] = nv + nf + T.fe[f * 4 + j]; NF[o + 2] = nv + f; NF[o + 3] = nv + nf + T.fe[f * 4 + (j + 3) % 4];
    }
    for (let e = 0; e < T.ne; e++) if (T.sh[e] > 1) { const m = nv + nf + e; sharp.push(T.E[e * 4], m, T.sh[e] - 1, m, T.E[e * 4 + 1], T.sh[e] - 1); }
    return { F: NF, nv: nv + nf + T.ne, sharp };
  }
  function sdStencil(F, nv, T) {
    const start = [0], idx = [], ws = [], wl = [], row = new Map();
    const put = (i, s, l) => { const o = row.get(i); if (o) { o[0] += s; o[1] += l; } else row.set(i, [s, l]); };
    const flush = () => { row.forEach((w, i) => { idx.push(i); ws.push(w[0]); wl.push(w[1]); }); start.push(idx.length); row.clear(); };
    for (let v = 0; v < nv; v++) { sdVertexRow(v, F, T, put); flush(); }
    for (let f = 0; f < T.nf; f++) { for (let j = 0; j < 4; j++) put(F[f * 4 + j], 0.25, 0.25); flush(); }
    for (let e = 0; e < T.ne; e++) { sdEdgeRow(e, F, T, put); flush(); }
    return { n: start.length - 1, start: Int32Array.from(start), idx: Int32Array.from(idx), ws: Float32Array.from(ws), wl: Float32Array.from(wl) };
  }
  function sdBuild(cage, crease) {
    const lv = [];
    let F = cage.F, nv = cage.nv, sharp = [];
    for (let i = 0; i < cage.pairs.length; i += 2) sharp.push(cage.pairs[i], cage.pairs[i + 1], crease);
    for (let l = 0; l < 3; l++) {
      const T = sdTopo(F, nv, sharp), st = sdStencil(F, nv, T), ch = sdChildren(F, nv, T);
      lv.push({ F, nv, T, st }); F = ch.F; nv = ch.nv; sharp = ch.sharp;
    }
    lv.push({ F, nv, T: null, st: null });
    return lv;
  }
  function sdApply(S, src, dst, f) {
    for (let i = 0; i < S.n; i++) {
      let x = 0, y = 0, z = 0, lx = 0, ly = 0, lz = 0;
      for (let k = S.start[i]; k < S.start[i + 1]; k++) {
        const j = S.idx[k] * 3, a = S.ws[k], b = S.wl[k];
        x += a * src[j]; y += a * src[j + 1]; z += a * src[j + 2]; lx += b * src[j]; ly += b * src[j + 1]; lz += b * src[j + 2];
      }
      dst[i * 3] = lx + (x - lx) * f; dst[i * 3 + 1] = ly + (y - ly) * f; dst[i * 3 + 2] = lz + (z - lz) * f;
    }
  }
  function sdProject(R, P, nv) {
    const cy = Math.cos(R.yaw), sy = Math.sin(R.yaw), cp = Math.cos(R.pitch), sp = Math.sin(R.pitch);
    for (let i = 0; i < nv; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], x1 = cy * x + sy * z, z1 = -sy * x + cy * z, y2 = cp * y - sp * z1, z2 = sp * y + cp * z1, w = SD.F / (SD.D - z2);
      R.CX[i] = x1; R.CY[i] = y2; R.CZ[i] = z2; R.SX[i] = SD.CX + x1 * w; R.SY[i] = SD.CY - y2 * w;
    }
  }
  function sdFaces(R, F) {
    const { CX, CY, CZ } = R, nf = F.length / 4, Lx = SD.LIGHT[0], Ly = SD.LIGHT[1], Lz = SD.LIGHT[2];
    let m = 0;
    R.cnt.fill(0);
    for (let k = 0; k < nf; k++) {
      const a = F[k * 4], b = F[k * 4 + 1], c = F[k * 4 + 2], d = F[k * 4 + 3];
      const ux = CX[c] - CX[a], uy = CY[c] - CY[a], uz = CZ[c] - CZ[a], vx = CX[d] - CX[b], vy = CY[d] - CY[b], vz = CZ[d] - CZ[b];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (CX[a] + CX[b] + CX[c] + CX[d]) / 4, my = (CY[a] + CY[b] + CY[c] + CY[d]) / 4, mz = (CZ[a] + CZ[b] + CZ[c] + CZ[d]) / 4;
      const ez = SD.D - mz, dot = -nx * mx - ny * my + nz * ez;
      if (dot <= 0) continue;
      const nl = Math.hypot(nx, ny, nz) || 1, rim = 1 - dot / (nl * Math.hypot(mx, my, ez)), hv = Math.max(0, (nx * SD.HALF[0] + ny * SD.HALF[1] + nz * SD.HALF[2]) / nl);
      const dif = Math.min(1, EX.clamp01(((nx * Lx + ny * Ly + nz * Lz) / nl + 0.3) / 1.3) * 0.9 + 0.45 * Math.pow(hv, 28));
      R.vis[m] = k; R.col[m] = Math.min(63, Math.floor(dif * 64)) * 8 + Math.min(7, Math.floor(rim * rim * rim * 11));
      const key = Math.max(0, Math.min(1023, Math.floor((mz + 2.6) / 5.2 * 1024)));
      R.key[m] = key; R.cnt[key + 1]++; m++;
    }
    for (let i = 0; i < 1024; i++) R.cnt[i + 1] += R.cnt[i];
    for (let i = 0; i < m; i++) R.ord[R.cnt[R.key[i]]++] = i;
    return m;
  }
  function sdPaint(g, R, F, m, lineA) {
    const SX = R.SX, SY = R.SY;
    g.strokeStyle = `rgba(16,14,34,${0.55 * lineA})`; g.lineWidth = 0.7; g.lineJoin = 'round';
    for (let i = 0; i < m; i++) {
      const s = R.ord[i], k = R.vis[s] * 4;
      const cx = (SX[F[k]] + SX[F[k + 1]] + SX[F[k + 2]] + SX[F[k + 3]]) / 4, cy = (SY[F[k]] + SY[F[k + 1]] + SY[F[k + 2]] + SY[F[k + 3]]) / 4;
      g.beginPath();
      for (let j = 0; j < 4; j++) { const v = F[k + j], dx = SX[v] - cx, dy = SY[v] - cy, l = 0.6 / (Math.hypot(dx, dy) || 1); g.lineTo(SX[v] + dx * l, SY[v] + dy * l); }
      g.closePath(); g.fillStyle = R.shade[R.col[s]]; g.fill();
      if (lineA > 0.03) g.stroke();
    }
  }
  function sdCageDraw(g, R, a) {
    if (a < 0.02) return;
    sdProject(R, R.P[0], 32);
    const T = R.lv[0].T;
    [0, 1].forEach(pass => {
      g.beginPath();
      for (let e = 0; e < T.ne; e++) if ((T.sh[e] > 0 ? 1 : 0) === pass) { const p = T.E[e * 4], q = T.E[e * 4 + 1]; g.moveTo(R.SX[p], R.SY[p]); g.lineTo(R.SX[q], R.SY[q]); }
      g.globalAlpha = a * (pass ? 0.95 : 0.75); g.strokeStyle = pass && R.crease > 0 ? C.amber : C.cyan; g.lineWidth = pass ? 1.6 : 1.1; g.stroke();
    });
    g.fillStyle = C.cream; g.globalAlpha = a;
    for (let i = 0; i < 32; i++) g.fillRect(R.SX[i] - 1.75, R.SY[i] - 1.75, 3.5, 3.5);
    g.globalAlpha = 1;
  }
  function sdHud(g, R, lv) {
    const nf = R.lv[Math.round(lv)].F.length / 4;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    label(g, 'CATMULL-CLARK SUBDIVISION', 24, 34, 0.5);
    g.fillStyle = C.cream; g.font = `300 46px ${FONT}`; g.fillText(lv.toFixed(1), 22, 84);
    g.font = `12px ${FONT}`; g.fillStyle = 'rgba(244,239,230,0.6)'; g.fillText(`level, ${nf.toLocaleString('en-US')} quads`, 24, 104);
    g.strokeStyle = 'rgba(244,239,230,0.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(28, 124); g.lineTo(130, 124); g.stroke();
    g.strokeStyle = C.coral; g.beginPath(); g.moveTo(28, 124); g.lineTo(28 + lv * 34, 124); g.stroke();
    for (let i = 0; i < 4; i++) { g.fillStyle = lv >= i - 0.02 ? C.coral : '#2a2652'; g.beginPath(); g.arc(28 + i * 34, 124, 4.5, 0, Math.PI * 2); g.fill(); }
    g.font = `11px ${FONT}`; g.fillStyle = 'rgba(244,239,230,0.5)';
    ['face point = average of its 4 corners', 'edge point = (2 ends + 2 face points) / 4', 'vertex point = (F + 2R + (n - 3) P) / n', 'crease = midpoint rule, sharpness - 1 per level'].forEach((s, i) => g.fillText(s, 24, 290 + i * 16));
    g.textAlign = 'right'; g.fillStyle = 'rgba(244,239,230,0.38)'; g.fillText('drag to orbit', 620, 344);
  }
  function sdLevel(R, st, t, dt) {
    if (st.target >= 0) { R.lv0 += (st.target - R.lv0) * (1 - Math.exp(-dt * 4)); if (Math.abs(st.target - R.lv0) < 0.004) R.lv0 = st.target; return R.lv0; }
    const K = SD.KEYS, u = t % K[K.length - 1][0];
    let i = 0;
    for (let j = 0; j < K.length - 1; j++) if (u >= K[j][0]) i = j;
    R.lv0 = K[i][1] + (K[i + 1][1] - K[i][1]) * EX.ease.inOut(EX.clamp01((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
    return R.lv0;
  }
  function sdResources(g) {
    const D = ['#16142e', '#3d3270', '#9b7a9e', '#f1cfb6', '#fff7ec'].map(hex), rim = hex(C.coral), shade = [];
    for (let i = 0; i < 64; i++) { const x = i / 63 * 4, k = Math.min(3, Math.floor(x)), base = mixRGB(D[k], D[k + 1], x - k); for (let r = 0; r < 8; r++) shade.push(css(mixRGB(base, rim, r / 7 * 0.8))); }
    const bg = g.createRadialGradient(SD.CX, SD.CY - 20, 10, SD.CX, SD.CY, 420); bg.addColorStop(0, '#24214a'); bg.addColorStop(1, '#0b0b10');
    const N = 1922, f32 = n => new Float32Array(n);
    return /** @type {any} */ ({ shade, bg, P: [f32(96), f32(122 * 3), f32(482 * 3), f32(N * 3)], CX: f32(N), CY: f32(N), CZ: f32(N), SX: f32(N), SY: f32(N), vis: new Int32Array(1920), col: new Uint16Array(1920), key: new Int32Array(1920), ord: new Int32Array(1920), cnt: new Int32Array(1025),
      yaw: 0.6, pitch: 0.42, wy: 0, wp: 0, drag: false, lx: 0, ly: 0, lv0: 1, crease: -1, lv: null });
  }

  EX.add({
    cat: 'scratch', id: 'x2-subd', title: 'Subdivision surface (Catmull-Clark)', aka: 'SubD, subdivision modeling, smooth mesh from a cage, HyperNURBS, semi-sharp creases, OpenSubdiv', tool: 'Plain JavaScript Catmull-Clark subdivision (precomputed stencils, semi-sharp creases) + Canvas 2D flat shading with a painter sort', runs: 'CPU',
    notice: 'A cage of 30 quads becomes 120, 480, then 1,920: every level adds a point at each face center and on each edge, and pulls each old vertex toward the average of its neighbors. The weights are worked out once as stencils, so the animated cage is smoothed again every frame. The amber tip edges are semi-sharp creases that lose one level of sharpness per step, and between whole levels the new points slide from their flat positions to their smooth ones.',
    use: 'understanding the Subdivision Surface object in Cinema 4D and the Subdivision modifier in Blender, low-poly cages that animate smoothly, rounded product shapes with controlled edges',
    params: [{ key: 'crease', label: 'Crease sharpness', min: 0, max: 3, step: 0.1, value: 2 }, { key: 'arm', label: 'Extrude length', min: 0.3, max: 1.2, step: 0.05, value: 0.9 }, { key: 'twist', label: 'Tip twist', min: -90, max: 90, step: 1, value: 25, unit: ' deg' }, { key: 'taper', label: 'Tip size', min: 0.2, max: 1, step: 0.05, value: 0.65 }],
    prompt: 'Write Catmull-Clark subdivision from scratch in plain JavaScript and draw it with Canvas 2D. Cage: a cube with every face extruded by {arm}, the tips scaled to {taper} and twisted {twist}, with semi-sharp creases of sharpness {crease} on the tip edges (each level, crease edges use the midpoint rule and lose 1 of sharpness, crease vertices use (a + 6v + b) / 8). Build the face, edge and vertex point rules once as sparse stencils for levels 1 to 3, evaluate them every frame on the animated cage, and between whole levels blend each new point from its flat position to its smooth one. Render with back-face culling, a painter sort and flat clay shading with a coral rim light, overlay the cage in cyan with the creases in amber, orbit on drag, and loop a tour from the cage to level 3 and back.',
    controls: [{ label: 'Tour', on: true, fn: L => { L.state.target = -1; } }, { label: 'Cage', fn: L => { L.state.target = 0; } }, { label: 'Level 1', fn: L => { L.state.target = 1; } }, { label: 'Level 2', fn: L => { L.state.target = 2; } }, { label: 'Level 3', fn: L => { L.state.target = 3; } }],
    setup(cv, L) {
      const g = cv.getContext('2d'), st = (L.state = L.state || { target: -1 }), cage = sdCage(), R = sdResources(g);
      cv.style.cursor = 'grab'; cv.style.touchAction = 'none';
      cv.onpointerdown = e => { R.drag = true; R.lx = e.clientX; R.ly = e.clientY; R.wy = R.wp = 0; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = e => {
        if (!R.drag) return;
        const r = cv.getBoundingClientRect(), k = W / r.width * 0.0105, dx = (e.clientX - R.lx) * k, dy = (e.clientY - R.ly) * k;
        R.lx = e.clientX; R.ly = e.clientY; R.yaw += dx; R.pitch = Math.max(-1.2, Math.min(1.2, R.pitch + dy)); R.wy = dx * 60; R.wp = dy * 60;
      };
      cv.onpointerup = cv.onpointercancel = () => { R.drag = false; };
      return (t, dt) => {
        if (R.crease !== L.p.crease) { R.crease = L.p.crease; R.lv = sdBuild(cage, R.crease); }
        if (!R.drag) { R.yaw += (0.32 + R.wy) * dt; R.pitch = Math.max(-1.2, Math.min(1.2, R.pitch + R.wp * dt)); R.wy *= Math.exp(-dt * 2.5); R.wp *= Math.exp(-dt * 2.5); R.pitch += (0.42 - R.pitch) * (1 - Math.exp(-dt * 0.6)); }
        const lv = sdLevel(R, st, t, dt), d = Math.min(3, Math.ceil(lv - 1e-4)), f = d === 0 ? 1 : lv - (d - 1), M = R.lv[d];
        sdPose(cage, t, L.p, R.P[0]);
        for (let l = 0; l < d; l++) sdApply(R.lv[l].st, R.P[l], R.P[l + 1], l === d - 1 ? f : 1);
        g.fillStyle = R.bg; g.fillRect(0, 0, W, H); softEllipse(g, SD.CX, 334, 170, 12, 0.6);
        sdProject(R, R.P[d], M.nv);
        sdPaint(g, R, M.F, sdFaces(R, M.F), d < 3 ? 1 : 1 - f);
        sdCageDraw(g, R, 0.9 - 0.75 * Math.min(1, lv / 2.4)); sdHud(g, R, lv);
      };
    },
  });
})();
