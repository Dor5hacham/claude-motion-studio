/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards on data visualization in motion: a unit chart that regroups, a liquid bar chart that pours, a scrubbable year with an odometer.
(function () {
  const C = EX.C, ease = EX.ease, seg = EX.seg, lerp = EX.lerp, W = 640, H = 360, TAU = Math.PI * 2;
  const MUTED = '#8a8794', DIM = '#3a3a4c', SANS = 'Segoe UI, sans-serif', DISP = 'Bahnschrift, Segoe UI, sans-serif';
  const toStage = (stage, e) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const fmt = v => Math.round(v).toLocaleString('en-US');
  const rgb = hex => [1, 3, 5].map(o => parseInt(hex.slice(o, o + 2), 16) / 255);

  const MODES = [['Car', C.coral, 0.32, 28, 11], ['Train', C.cyan, 0.2, 49, 13], ['Bus', C.violet, 0.18, 38, 10], ['Bike', C.amber, 0.16, 21, 7], ['Walk', C.green, 0.14, 13, 5]];
  const VIEWS = ['by how they travel', 'by minutes on the way', 'in 5-minute bins', 'as a share of everyone'];
  const minX = m => 60 + m / 90 * 540;
  const DCX = 320, DCY = 196;

  function unitPeople(n) {
    const r = EX.rng(31), cat = new Uint8Array(n), min = new Float32Array(n), cnt = new Int32Array(MODES.length);
    let i = 0;
    for (let c = 0; c < MODES.length; c++) {
      cnt[c] = c === MODES.length - 1 ? n - i : Math.round(n * MODES[c][2]);
      for (let j = 0; j < cnt[c]; j++, i++) {
        const gs = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
        cat[i] = c; min[i] = Math.min(88, Math.max(2, +MODES[c][3] + gs * +MODES[c][4]));
      }
    }
    return { n, cat, min, cnt };
  }

  function layWaffle(P, rad, out, lab) {
    const rows = Math.round(10 * Math.sqrt(P.n / 500)), sp = rad * 2.6, gap = 26;
    const cols = Array.from(P.cnt, c => Math.ceil(c / rows));
    const total = cols.reduce((s, c) => s + c, 0) * sp + gap * (MODES.length - 1);
    const yb = 186 + rows * sp / 2 - sp / 2, bx = [];
    let x0 = (W - total) / 2;
    for (let c = 0; c < MODES.length; c++) { bx.push(x0); lab.push([x0, yb + sp + 18, c]); x0 += cols[c] * sp + gap; }
    const seen = new Int32Array(MODES.length);
    for (let i = 0; i < P.n; i++) {
      const c = P.cat[i], j = seen[c]++;
      out[i * 2] = bx[c] + Math.floor(j / rows) * sp + sp / 2; out[i * 2 + 1] = yb - (j % rows) * sp;
    }
  }

  function laySwarm(P, rad, out) {
    const idx = Array.from({ length: P.n }, (_, i) => i).sort((a, b) => P.min[a] - P.min[b]);
    const D = rad * 2.3, step = rad * 0.5, xs = new Float32Array(P.n), ys = new Float32Array(P.n);
    for (let k = 0; k < P.n; k++) {
      const i = idx[k], x = minX(P.min[i]);
      let y = 0;
      for (let a = 0; a < 600; a++) {
        y = (a % 2 ? 1 : -1) * Math.ceil(a / 2) * step;
        let hit = false;
        for (let j = k - 1; j >= 0 && x - xs[j] < D; j--) if ((x - xs[j]) ** 2 + (y - ys[j]) ** 2 < D * D) { hit = true; break; }
        if (!hit) break;
      }
      xs[k] = x; ys[k] = y; out[i * 2] = x; out[i * 2 + 1] = 200 + y;
    }
  }

  function layHist(P, rad, out) {
    const sp = rad * 2.5, bins = Array.from({ length: 18 }, () => []);
    for (let i = 0; i < P.n; i++) bins[Math.min(17, Math.floor(P.min[i] / 5))].push(i);
    const most = Math.max(...bins.map(b => b.length)), per = Math.max(2, Math.ceil(most / Math.floor(196 / sp)));
    bins.forEach((b, k) => {
      b.sort((a, c) => P.cat[a] - P.cat[c] || P.min[a] - P.min[c]);
      b.forEach((i, j) => { out[i * 2] = minX(k * 5 + 2.5) + (j % per - (per - 1) / 2) * sp; out[i * 2 + 1] = 312 - rad - Math.floor(j / per) * sp; });
    });
  }

  function layDonut(P, rad, out, lab) {
    const sp = rad * 2.45, i0 = Math.round(P.n * 0.55), m = P.n + i0, R = Math.sqrt(m * sp * sp * 0.86 / Math.PI), GA = Math.PI * (3 - Math.sqrt(5));
    const pts = [];
    for (let k = 0; k < P.n; k++) { const q = k + i0, rr = R * Math.sqrt(q / m), a = q * GA; pts.push([Math.cos(a) * rr, Math.sin(a) * rr, (Math.atan2(Math.sin(a), Math.cos(a)) + TAU) % TAU]); }
    pts.sort((a, b) => a[2] - b[2]);
    const idx = Array.from({ length: P.n }, (_, i) => i).sort((a, b) => P.cat[a] - P.cat[b] || P.min[a] - P.min[b]);
    const mids = [];
    let acc = 0;
    for (let c = 0; c < MODES.length; c++) { const mid = (acc + P.cnt[c] / 2) / P.n * TAU; mids.push(mid); lab.push([mid, R, c]); acc += P.cnt[c]; }
    idx.forEach((i, k) => { const a = mids[P.cat[i]]; out[i * 2] = DCX + pts[k][0] + Math.cos(a) * 7; out[i * 2 + 1] = DCY + pts[k][1] + Math.sin(a) * 7; });
    return R * Math.sqrt(i0 / m);
  }

  function unitsLabels(g, P, view, a, labs, hole) {
    if (a <= 0.01) return;
    g.save(); g.globalAlpha = a; const k = ease.out(a);
    if (view === 0) labs[0].forEach(([x, y, c], j) => {
      const q = ease.out(EX.clamp01(a * 1.6 - j * 0.12));
      g.textAlign = 'left'; g.fillStyle = MODES[c][1]; g.font = `600 20px ${DISP}`; g.fillText(Math.round(P.cnt[c] / P.n * 100 * q) + '%', x, y + 8 * (1 - q));
      g.fillStyle = C.cream; g.font = `600 12px ${SANS}`; g.fillText(String(MODES[c][0]), x, y + 18 + 8 * (1 - q));
    });
    if (view === 1 || view === 2) {
      g.strokeStyle = 'rgba(244,239,230,0.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(52, 318.5); g.lineTo(610, 318.5); g.stroke();
      g.font = `500 11px ${SANS}`; g.fillStyle = MUTED; g.textAlign = 'center';
      for (let m = 0; m <= 90; m += 15) { g.fillRect(minX(m) - 0.5, 318, 1, 5); g.fillText(m + (m === 90 ? ' min' : ''), minX(m), 336); }
      unitsLegend(g, k);
    }
    if (view === 3) {
      labs[3].forEach(([mid, R, c], j) => {
        const q = ease.out(EX.clamp01(a * 1.6 - j * 0.12)), cs = Math.cos(mid), sn = Math.sin(mid), r1 = R + 12, r2 = R + 12 + 22 * q;
        g.strokeStyle = MODES[c][1]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(DCX + cs * r1, DCY + sn * r1); g.lineTo(DCX + cs * r2, DCY + sn * r2); g.lineTo(DCX + cs * r2 + (cs < 0 ? -10 : 10) * q, DCY + sn * r2); g.stroke();
        g.textAlign = cs < 0 ? 'right' : 'left'; const tx = DCX + cs * r2 + (cs < 0 ? -14 : 14), ty = DCY + sn * r2;
        g.fillStyle = C.cream; g.font = `600 15px ${DISP}`; g.fillText(MODES[c][0] + ' ' + Math.round(P.cnt[c] / P.n * 100 * q) + '%', tx, ty + 5);
      });
      g.textAlign = 'center'; g.fillStyle = C.cream; g.font = `700 ${Math.round(hole * 0.5)}px ${DISP}`; g.fillText(fmt(P.n * k), DCX, DCY + hole * 0.12);
      g.fillStyle = MUTED; g.font = `500 12px ${SANS}`; g.fillText('people', DCX, DCY + hole * 0.12 + 18);
    }
    g.restore();
  }

  function unitsLegend(g, a) {
    g.font = `600 12px ${SANS}`; g.textAlign = 'left';
    let x = 612;
    for (let c = MODES.length - 1; c >= 0; c--) {
      const w = g.measureText(String(MODES[c][0])).width; x -= w;
      g.globalAlpha = a; g.fillStyle = C.cream; g.fillText(String(MODES[c][0]), x, 40);
      g.fillStyle = MODES[c][1]; g.beginPath(); g.arc(x - 9, 36, 4, 0, TAU); g.fill(); x -= 26;
    }
  }

  function unitsTitle(g, P, from, to, tr, span) {
    g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `600 22px ${DISP}`; g.fillText(`How ${P.n} people get to work`, 28, 42);
    const q = ease.inOut(EX.clamp01((tr - span * 0.3) / 0.6));
    g.save(); g.beginPath(); g.rect(24, 48, 300, 22); g.clip(); g.font = `500 13px ${SANS}`; g.fillStyle = MUTED;
    if (q < 1) { g.globalAlpha = 1 - q; g.fillText(VIEWS[from] || 'arriving', 28, 63 - 18 * q); }
    if (q > 0) { g.globalAlpha = q; g.fillText(VIEWS[to], 28, 63 + 18 * (1 - q)); }
    g.restore();
    g.fillStyle = DIM; g.font = `500 11px ${SANS}`; g.fillText('1 dot = 1 person', 28, 350);
  }

  function unitsDots(g, S, P, rad, hov) {
    g.lineCap = 'round'; g.lineWidth = rad * 2;
    for (let c = 0; c < MODES.length; c++) {
      g.globalAlpha = hov < 0 || hov === c ? 1 : 0.2; g.strokeStyle = MODES[c][1]; g.beginPath();
      for (let i = 0; i < P.n; i++) {
        if (P.cat[i] !== c) continue;
        const x = S.p[i * 2], y = S.p[i * 2 + 1], vx = S.v[i * 2] * 0.014, vy = S.v[i * 2 + 1] * 0.014;
        g.moveTo(x, y); g.lineTo(x - vx + 0.01, y - vy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function unitsStep(S, P, A, B, tr, L, t, dt, ptr) {
    const dur = L.p.dur, stg = L.p.stg, curl = L.p.curl, om = 15, ze = L.p.damp, h = Math.min(dt, 0.05) / 2;
    for (let i = 0; i < P.n; i++) {
      const ax = A[i * 2], ay = A[i * 2 + 1], bx = B[i * 2], by = B[i * 2 + 1];
      const e = ease.inOut(EX.clamp01((tr - stg * (ax - 40) / 560) / dur)), s = Math.sin(Math.PI * e);
      const dx = bx - ax, dy = by - ay;
      let cx = ax + dx * e - dy * S.bend[i] * s, cy = ay + dy * e + dx * S.bend[i] * s;
      if (s > 0.01) { cx += (EX.noise(cx * 0.008, cy * 0.008, t * 0.5) - 0.5) * 2 * curl * s; cy += (EX.noise(cx * 0.008 + 40, cy * 0.008, t * 0.5) - 0.5) * 2 * curl * s; }
      else { cx += (EX.noise(i * 0.31, t * 0.35) - 0.5) * 1.6; cy += (EX.noise(i * 0.31, t * 0.35, 9) - 0.5) * 1.6; }
      if (ptr.on) { const qx = cx - ptr.x, qy = cy - ptr.y, d = Math.hypot(qx, qy); if (d < 60 && d > 0.01) { const f = (1 - d / 60) ** 2 * 34 / d; cx += qx * f; cy += qy * f; } }
      for (let k = 0; k < 2; k++) {
        const j = i * 2;
        S.v[j] += (om * om * (cx - S.p[j]) - 2 * ze * om * S.v[j]) * h; S.v[j + 1] += (om * om * (cy - S.p[j + 1]) - 2 * ze * om * S.v[j + 1]) * h;
        S.p[j] += S.v[j] * h; S.p[j + 1] += S.v[j + 1] * h;
      }
    }
  }

  function unitsHover(S, P, ptr) {
    if (!ptr.on) return -1;
    let best = -1, bd = 14 * 14;
    for (let i = 0; i < P.n; i++) { const d = (S.p[i * 2] - ptr.x) ** 2 + (S.p[i * 2 + 1] - ptr.y) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  }

  function unitsTip(g, P, i, ptr) {
    const c = P.cat[i], txt = `${MODES[c][0]}, ${Math.round(P.min[i])} min`, x = Math.min(W - 130, ptr.x + 14), y = Math.max(20, ptr.y - 34);
    g.font = `600 12px ${SANS}`; const w = g.measureText(txt).width + 26;
    g.fillStyle = 'rgba(20,20,30,0.92)'; g.beginPath(); g.roundRect(x, y, w, 24, 12); g.fill();
    g.fillStyle = MODES[c][1]; g.beginPath(); g.arc(x + 12, y + 12, 3.5, 0, TAU); g.fill();
    g.fillStyle = C.cream; g.textAlign = 'left'; g.fillText(txt, x + 20, y + 16);
  }

  function setupUnits(stage, L) {
    const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d');
    const P = unitPeople(L.p.count), n = P.n, rad = 3.4 * Math.sqrt(500 / n);
    const lay = [0, 1, 2, 3].map(() => new Float32Array(n * 2)), labs = [[], [], [], []];
    layWaffle(P, rad, lay[0], labs[0]); laySwarm(P, rad, lay[1]); layHist(P, rad, lay[2]);
    const hole = layDonut(P, rad, lay[3], labs[3]);
    const r = EX.rng(5), start = new Float32Array(n * 2), S = { p: new Float32Array(n * 2), v: new Float32Array(n * 2), bend: new Float32Array(n) };
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = 220 + r() * 160; start[i * 2] = DCX + Math.cos(a) * d * 1.4; start[i * 2 + 1] = DCY + Math.sin(a) * d; S.bend[i] = (r() - 0.5) * 0.5; }
    S.p.set(start);
    const ptr = { x: 0, y: 0, on: false };
    stage.onpointermove = e => { [ptr.x, ptr.y] = toStage(stage, e); ptr.on = true; };
    stage.onpointerdown = stage.onpointermove;
    stage.onpointerleave = () => { ptr.on = false; };
    return (t, dt) => {
      const span = L.p.dur + L.p.stg, per = span + 2.8, c = Math.floor(t / per), tr = t - c * per;
      const from = c ? (c - 1) % 4 : -1, to = c % 4, A = c ? lay[from] : start;
      unitsStep(S, P, A, lay[to], tr, L, t, dt, ptr);
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      const outA = 1 - EX.clamp01(tr / 0.3), inA = EX.clamp01((tr - span + 0.1) / 0.6);
      if (from >= 0) unitsLabels(g, P, from, outA, labs, hole);
      unitsLabels(g, P, to, inA, labs, hole);
      const hi = unitsHover(S, P, ptr);
      unitsDots(g, S, P, rad, hi < 0 ? -1 : P.cat[hi]);
      if (hi >= 0) unitsTip(g, P, hi, ptr);
      unitsTitle(g, P, from, to, tr, span);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-datamotion-units', title: 'Every dot is one person', aka: 'unit chart, waffle to beeswarm, dot plot transition, regrouping infographic', tool: 'Canvas 2D (precomputed layouts, noise-bent flight paths, damped springs)', runs: 'CPU',
    notice: 'Five hundred dots, one per commuter, regroup into a waffle chart, a beeswarm by minutes, a stacked histogram and an exploded dot donut. The chart morph supplies the four target layouts and the left-to-right stagger, a noise flow field bends each flight path, and every dot chases its moving target on a damped spring, so it stretches in flight and settles with a small overshoot. Hover a dot to light up its mode; the pointer pushes dots aside.',
    use: 'data stories about people, survey results, annual reports, explainers where every unit matters',
    mix: ['mg2-chartmorph', 'flowfield', 'letters-swarm'],
    params: [
      { key: 'count', label: 'People', min: 200, max: 800, step: 50, value: 500, restart: true },
      { key: 'dur', label: 'Regroup time', min: 0.6, max: 2.4, step: 0.1, value: 1.2, unit: ' s' },
      { key: 'stg', label: 'Stagger spread', min: 0, max: 1.5, step: 0.05, value: 0.6, unit: ' s' },
      { key: 'curl', label: 'Flow bend', min: 0, max: 80, step: 1, value: 36, unit: ' px' },
      { key: 'damp', label: 'Spring damping', min: 0.3, max: 1, step: 0.05, value: 0.55 },
    ],
    prompt: 'Unit chart where each of {count} dots is one commuter, colored by mode (car coral, train cyan, bus violet, bike amber, walk green) on near-black: it loops waffle chart > beeswarm by commute minutes > histogram stacked in 5-minute bins > exploded dot donut. Each regroup takes {dur} with ease-in-out and a left-to-right stagger spread of {stg}; flight paths bow sideways and are bent by a noise flow field of {curl}; each dot follows its moving target on a spring with damping {damp} and stretches along its velocity; percentages count up as labels land; the pointer pushes dots aside and hovering a dot highlights its mode with a tooltip.',
    setup: setupUnits,
  });
  const SECT = [['Farms', C.green, 420], ['Homes', C.cyan, 250], ['Industry', C.violet, 200], ['Energy', C.amber, 150], ['Parks', C.cream, 110], ['Leaks', C.coral, 70]];
  const BASE = 300, PXML = 0.4, HW = 28, VMIN = 40, VMAX = 500, ND = 10;
  const slotX = k => 136 + k * 86;
  const LIQ_FS = `uniform vec4 uB[6]; uniform vec3 uBc[6]; uniform vec4 uD[${ND}]; uniform vec3 uDc[${ND}]; uniform vec2 uDv[${ND}];
uniform float uK, uGloss, uBase, uPx;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void un(inout float d,inout vec3 c,float e,vec3 ce,float k){float h=clamp(.5+.5*(e-d)/k,0.,1.);d=mix(e,d,h)-k*h*(1.-h);c=mix(ce,c,h);}
float scene(vec2 p,out vec3 c){float d=1e5;c=vec3(0);
  for(int i=0;i<6;i++){vec4 b=uB[i];float w=b.w*sin(clamp((p.x-b.x)/b.z,-1.,1.)*1.5708);float hh=(uBase-b.y)*.5+12.;
    un(d,c,sdRB(p-vec2(b.x,b.y+hh-w),vec2(b.z,hh),min(11.,hh)),uBc[i],uK);}
  for(int i=0;i<${ND};i++){vec4 e=uD[i];if(e.z<.5)continue;vec2 q=p-e.xy,v=uDv[i];vec2 a=vec2(dot(q,v),dot(q,vec2(-v.y,v.x)));
    float ra=e.z*e.w,rb=e.z/sqrt(e.w);un(d,c,(length(a/vec2(ra,rb))-1.)*min(ra,rb),uDc[i],uK);}
  return max(d,p.y-uBase);}
vec3 grid(vec2 p){vec3 g=mix(vec3(.05,.048,.075),vec3(.028,.027,.04),smoothstep(0.,360.,p.y));float u=uBase-p.y,s=100.*uPx;
  if(u>0.&&u<520.*uPx&&p.x>84.){float f=abs(fract(u/s+.5)-.5)*s;g+=vec3(.045,.045,.06)*smoothstep(1.2,0.,f);}
  return g+vec3(.12)*smoothstep(1.,0.,abs(p.y-uBase-.5))*step(84.,p.x);}
float dome(float d){float s=clamp(-d/15.,0.,1.);return sqrt(1.-(1.-s)*(1.-s));}
vec3 shade(vec2 p,float d,vec3 c){vec3 cx,cy;float z=dome(d),zx=dome(scene(p+vec2(1,0),cx)),zy=dome(scene(p+vec2(0,1),cy));
  vec3 n=normalize(vec3(-(zx-z)*15.,-(zy-z)*15.,1.)),Ld=normalize(vec3(-.45,-.8,.6));
  float dif=max(dot(n,Ld),0.),sp=pow(max(dot(n,normalize(Ld+vec3(0,0,1))),0.),80.)*uGloss,fr=pow(1.-n.z,2.),dp=clamp((uBase-p.y)/240.,0.,1.);
  vec3 body=c*(.3+.6*dif)*(.62+.5*dp);body=mix(body,grid(p-n.xy*14.)*2.+c*.15,.16);
  body+=mix(c,vec3(1),.55)*fr*.6+sp*vec3(1.,.97,.92);
  body+=c*.16*smoothstep(.55,.85,fbm(p*.03+vec2(uT*.15,uT*.45)))*z;
  vec2 bq=p+vec2(0.,uT*30.);vec2 cl=floor(bq/13.);vec2 f=fract(bq/13.)-.5+(hash22(cl)-.5)*.4;
  body+=mix(c,vec3(1),.7)*.4*smoothstep(.06,0.,abs(length(f)-.13))*step(.9,hash21(cl))*smoothstep(-5.,-14.,d);
  return body;}
void main(){vec2 p=vec2(vUv.x,1.-vUv.y)*uRes;vec3 col=grid(p),c;float d=scene(p,c);
  col+=c*.11*exp(-max(d,0.)/14.);
  if(p.y>uBase){vec3 c2;float d2=scene(vec2(p.x,2.*uBase-p.y),c2);col=mix(col,c2*.5,(1.-smoothstep(0.,64.,p.y-uBase))*.3*smoothstep(1.,-1.,d2));}
  if(d<1.5)col=mix(col,shade(p,d,c),smoothstep(.8,-.8,d));
  vec2 q=vUv-.5;col*=1.-.35*dot(q,q);o=vec4(col,1);}`;

  function liquidPick(S, r) {
    let sum = 0;
    for (const b of S.bars) sum += b.v * b.v;
    let x = r() * sum, s = 0;
    for (; s < 5; s++) { x -= S.bars[s].v * S.bars[s].v; if (x <= 0) break; }
    let wsum = 0;
    for (let i = 0; i < 6; i++) if (i !== s) wsum += 1 / S.bars[i].v;
    let y = r() * wsum, d = s === 0 ? 1 : 0;
    for (let i = 0; i < 6; i++) { if (i === s) continue; d = i; y -= 1 / S.bars[i].v; if (y <= 0) break; }
    return [s, d, S.bars[s].v * (0.12 + 0.16 * r())];
  }

  function liquidPour(S, s, d, amt, t) {
    const a = Math.round(Math.min(amt, S.bars[s].v - VMIN, VMAX - S.bars[d].v) / 5) * 5;
    if (a < 10 || s === d || S.ev.length >= 2) return;
    S.bars[s].v -= a;
    S.ev.push({ s, d, a, t0: t, r: Math.sqrt(a * PXML * HW * 2 / Math.PI), x0: S.bars[s].x, y0: BASE - S.bars[s].h * PXML - 20, done: false });
    S.chip = { s, d, a, t0: t };
  }

  function liquidRank(S) {
    const order = S.bars.map((b, i) => i).sort((a, b) => S.bars[b].v - S.bars[a].v);
    order.forEach((i, k) => { S.bars[i].slot = slotX(k); });
  }

  function liquidDrops(S, t) {
    const D = S.drops; let k = 0;
    D.fill(0);
    for (const b of S.bars) b.lift = 0;
    for (const e of S.ev) {
      const bs = S.bars[e.s], bd = S.bars[e.d], tau = t - e.t0;
      if (tau < 0.42) {
        const q = ease.out(tau / 0.42), top = BASE - bs.h * PXML;
        e.x0 = bs.x; e.y0 = top - e.r * 1.05; bs.lift = Math.max(bs.lift, e.r * 2.2 * q);
        S.setDrop(k++, bs.x, top - e.r * 1.05 * q + e.r * 0.4 * (1 - q), e.r * Math.max(0.05, q), 0, -1, 1 + 0.25 * (1 - q), bs.c);
        continue;
      }
      const yt = BASE - bd.h * PXML - e.r * 0.5, apex = Math.min(e.y0, yt) - 50 - Math.abs(bd.x - e.x0) * 0.12;
      for (let j = 0; j < 3; j++) {
        const u = (tau - 0.42 - j * 0.07) / 0.72;
        if (u < 0 || u > 1) continue;
        const h = (e.y0 + yt) / 2 - apex, x = lerp(e.x0, bd.x, u), y = lerp(e.y0, yt, u) - 4 * h * u * (1 - u);
        const vx = bd.x - e.x0, vy = (yt - e.y0) - 4 * h * (1 - 2 * u), sp = Math.hypot(vx, vy) || 1;
        S.setDrop(k++, x, y, e.r * [1, 0.36, 0.22][j], vx / sp, vy / sp, 1 + 0.45 * EX.clamp01(sp / 500), bs.c);
      }
      if (tau >= 1.14 && !e.done) { e.done = true; bd.v += e.a; bd.hv += 140; bd.sv += Math.sign(bd.x - e.x0) * 70; liquidRank(S); }
      const sq = (tau - 1.14) / 0.5;
      if (sq > 0 && sq < 1) for (let j = -1; j <= 1; j += 2) S.setDrop(k++, bd.x + j * 18 * sq, BASE - bd.h * PXML - 6 - 70 * sq + 90 * sq * sq, 4.5 * (1 - sq), 0, 1, 1, bs.c);
    }
    S.ev = S.ev.filter(e => t - e.t0 < 1.7);
  }

  function liquidPhysics(S, L, dt) {
    const h = Math.min(dt, 0.05) / 2, z = L.p.visc;
    for (let k = 0; k < 2; k++) for (const b of S.bars) {
      b.hv += (100 * (b.v - b.h) - 2 * z * 10 * b.hv) * h; b.h += b.hv * h;
      b.xv += (64 * (b.slot - b.x) - 2 * 0.8 * 8 * b.xv) * h; b.x += b.xv * h;
      b.sv += (196 * -b.s - 2 * z * 0.4 * 14 * b.sv) * h; b.s = Math.max(-9, Math.min(9, b.s + b.sv * h));
    }
  }

  function liquidState(r) {
    const S = {
      bars: SECT.map(([name, col, v], i) => ({ name, col, c: rgb(String(col)), v: +v, h: +v, hv: 0, x: slotX(i), xv: 0, slot: slotX(i), s: 0, sv: 0, lift: 0, ly: 0 })),
      ev: [], chip: null, drops: new Float32Array(ND * 4), dc: new Float32Array(ND * 3), dv: new Float32Array(ND * 2),
      ub: new Float32Array(24), ubc: new Float32Array(18), next: 1.2, r, drag: -1, hover: -1, px: 0, py: 0, lastX: 0, setDrop: null,
    };
    S.setDrop = (k, x, y, rad, vx, vy, st, c) => {
      if (k >= ND) return;
      S.drops.set([x, y, rad, st], k * 4); S.dc.set(c, k * 3); S.dv.set([vx, vy], k * 2);
    };
    return S;
  }

  function liquidHit(S, x, y) {
    for (let i = 0; i < 6; i++) { const b = S.bars[i]; if (Math.abs(x - b.x) < HW + 14 && y > BASE - b.h * PXML - 60 && y < BASE + 30) return i; }
    return -1;
  }

  function liquidInput(stage, S, L) {
    stage.onpointerdown = e => { [S.px, S.py] = toStage(stage, e); S.drag = liquidHit(S, S.px, S.py); };
    stage.onpointermove = e => {
      [S.px, S.py] = toStage(stage, e); const i = liquidHit(S, S.px, S.py); S.hover = i;
      if (i >= 0) S.bars[i].sv += Math.max(-40, Math.min(40, (S.px - S.lastX) * 6)); S.lastX = S.px;
    };
    stage.onpointerup = e => {
      [S.px, S.py] = toStage(stage, e); const j = liquidHit(S, S.px, S.py), i = S.drag; S.drag = -1;
      if (i < 0 || j < 0) return;
      if (i !== j) { liquidPour(S, i, j, S.bars[i].v * 0.3, L.t); return; }
      const top = S.bars.reduce((m, b, k) => (k !== j && b.v > S.bars[m].v ? k : m), j === 0 ? 1 : 0);
      liquidPour(S, top, j, S.bars[top].v * 0.25, L.t);
    };
    stage.onpointerleave = () => { S.drag = -1; S.hover = -1; };
  }

  function liquidText(g, S, t) {
    g.textAlign = 'left'; g.fillStyle = C.cream; g.font = `600 20px ${DISP}`; g.fillText('Where 1,200 ML of water goes', 26, 38);
    g.fillStyle = MUTED; g.font = `500 12px ${SANS}`; g.fillText('The total never changes. Drag one bar onto another to pour.', 26, 58);
    g.textAlign = 'right'; g.font = `500 11px ${SANS}`; g.fillStyle = '#5c5a6a';
    for (let v = 0; v <= 500; v += 100) g.fillText(v + (v === 500 ? ' ML' : ''), 78, BASE - v * PXML + 3);
    g.textAlign = 'center';
    S.bars.forEach((b, i) => {
      const on = S.hover === i || S.drag === i; b.ly = lerp(b.ly, b.lift, 0.2);
      const top = BASE - b.h * PXML - b.ly;
      g.fillStyle = on ? C.cream : 'rgba(244,239,230,0.85)'; g.font = `600 ${on ? 18 : 16}px ${DISP}`; g.fillText(fmt(b.h), b.x, top - 16 - (on ? 3 : 0));
      g.fillStyle = on ? b.col : MUTED; g.font = `600 12px ${SANS}`; g.fillText(b.name, b.x, BASE + 22);
    });
    if (S.chip) {
      const q = ease.back(EX.clamp01((t - S.chip.t0) / 0.45)) * (1 - ease.inExpo(EX.clamp01((t - S.chip.t0 - 1.9) / 0.4)));
      const a = S.bars[S.chip.s], b = S.bars[S.chip.d], txt = `${a.name} → ${b.name}   ${S.chip.a} ML`;
      g.save(); g.globalAlpha = EX.clamp01(q); g.font = `600 12px ${SANS}`; const w = g.measureText(txt).width + 30, x = 614 - w, y = 24 + 10 * (1 - q);
      g.fillStyle = 'rgba(28,27,44,0.95)'; g.beginPath(); g.roundRect(x, y, w, 26, 13); g.fill();
      g.fillStyle = a.col; g.beginPath(); g.arc(x + 13, y + 13, 4, 0, TAU); g.fill();
      g.fillStyle = C.cream; g.textAlign = 'left'; g.fillText(txt, x + 22, y + 17); g.restore();
    }
    if (S.drag >= 0) {
      const b = S.bars[S.drag], y0 = BASE - b.h * PXML - 8;
      g.setLineDash([4, 6]); g.strokeStyle = b.col; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, y0);
      g.quadraticCurveTo((b.x + S.px) / 2, Math.min(y0, S.py) - 60, S.px, S.py); g.stroke(); g.setLineDash([]);
    }
  }

  function setupLiquid(stage, L) {
    const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d'), G = EX.G;
    if (!G.gl) { g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = C.cream; g.font = `500 16px ${SANS}`; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2); return () => {}; }
    const gl = G.gl, prog = G.prog(LIQ_FS), S = liquidState(EX.rng(17));
    liquidInput(stage, S, L);
    return (t, dt) => {
      if (t >= S.next && S.drag < 0) { const [s, d, a] = liquidPick(S, S.r); liquidPour(S, s, d, a, t); S.next = t + L.p.gap; }
      liquidPhysics(S, L, dt); liquidDrops(S, t);
      S.bars.forEach((b, i) => { S.ub.set([b.x, BASE - b.h * PXML, HW, b.s], i * 4); S.ubc.set(b.c, i * 3); });
      gl.useProgram(prog.p);
      gl.uniform4fv(prog.u.uB, S.ub); gl.uniform3fv(prog.u.uBc, S.ubc); gl.uniform4fv(prog.u.uD, S.drops); gl.uniform3fv(prog.u.uDc, S.dc); gl.uniform2fv(prog.u.uDv, S.dv);
      G.draw(prog, null, { uT: t, uK: L.p.goo, uGloss: L.p.gloss, uBase: BASE, uPx: PXML }, W, H); G.copy(g, W, H);
      liquidText(g, S, t);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-datamotion-liquid', title: 'Liquid bar chart that pours', aka: 'gooey bar chart, metaball data, fluid infographic, conserved quantity animation', tool: 'WebGL2 fragment shader (smooth-union signed distance fields, dome normals) + Canvas 2D labels', runs: 'GPU',
    notice: 'Six bars of water trade volume: a drop buds off the top of one bar, flies on a ballistic arc with two smaller drops behind it, and merges into another bar with a splash and a slosh. The bar chart race supplies the data rules (values change, bars re-rank and slide to their new place), and the SDF morph supplies the look: every bar and drop is a signed distance field joined with a smooth minimum, so they melt into each other, and the field is shaded as glossy liquid. Each drop has exactly the area of the volume it carries, so the total stays 1,200 ML.',
    use: 'budget and resource reallocation stories, market share shifts, playful dashboards, data explainers about flows',
    mix: ['barrace', 'sdfmorph'],
    params: [
      { key: 'goo', label: 'Gooeyness', min: 4, max: 30, step: 1, value: 16, unit: ' px' },
      { key: 'gap', label: 'Time between pours', min: 0.8, max: 4, step: 0.1, value: 1.6, unit: ' s' },
      { key: 'visc', label: 'Viscosity', min: 0.15, max: 1, step: 0.05, value: 0.3 },
      { key: 'gloss', label: 'Gloss', min: 0, max: 1.5, step: 0.05, value: 0.9 },
    ],
    prompt: 'Liquid bar chart in a WebGL2 fragment shader: six bars of colored water (farms, homes, industry, energy, parks, leaks; 1,200 ML total) drawn as signed distance fields joined with a smooth minimum of {goo}, shaded as glossy liquid with dome normals, fresnel rim, specular {gloss}, rising bubbles and a floor reflection. Every {gap} one bar pours into another: a drop with the exact area of the moved volume buds off the top, flies on a ballistic arc with two trailing droplets and merges with a splash; bar heights follow springs with damping {visc}, the surfaces slosh, and bars re-rank by value and slide past each other, melting together as they cross. Labels count along. Dragging one bar onto another pours 30% of it.',
    setup: setupLiquid,
  });
  const SPIKES = [[8, 26000], [21, 22000], [38, 48000]];
  const NOTES = /** @type {[number, string, number, number][]} */ ([[8, 'Front page', 162, 1], [21, 'v1.0 ships', 162, 1], [38, 'v2.0, GPU mode', 114, -1], [50, 'Holiday dip', 198, -1]]);
  const X0 = 36, CW = 568, YB = 318, SMP = 8, NS3 = 52 * SMP;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const xOf = u => X0 + u / 52 * CW;

  function yearData() {
    const r = EX.rng(12), v = new Float32Array(52), cum = new Float32Array(53);
    let n = 0;
    for (let w = 0; w < 52; w++) {
      n = n * 0.55 + (r() - 0.5) * 0.45;
      let x = 9000 + 26000 * Math.pow(w / 51, 1.7);
      for (const [w0, a] of SPIKES) if (w >= w0) x += a * Math.exp(-(w - w0) / 1.8);
      v[w] = x * (1 + n * 0.22) * (w >= 50 ? 0.5 : 1);
      cum[w + 1] = cum[w] + v[w];
    }
    const vmax = Math.max(...v) * 1.04, cy = new Float32Array(NS3 + 1);
    const at = i => v[Math.max(0, Math.min(51, i))];
    for (let i = 0; i <= NS3; i++) {
      const q = Math.max(0, Math.min(51, i / SMP - 0.5)), k = Math.floor(q), f = q - k, p0 = at(k - 1), p1 = at(k), p2 = at(k + 1), p3 = at(k + 2);
      const val = p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
      cy[i] = YB - val / vmax * 162;
    }
    return { v, cum, cy, total: cum[52] };
  }

  function yearClock(S, L, t, dt) {
    const h = Math.min(dt, 0.05);
    if (S.ptr.on && t - S.ptr.t < 2) {
      const w = L.p.follow; S.mode = 0;
      S.uv += (w * w * (S.ptr.u - S.u) - 2 * w * S.uv) * h; S.u = Math.max(0, Math.min(52, S.u + S.uv * h));
      return;
    }
    S.uv = 0;
    if (S.mode === 0) { S.u = Math.min(52, S.u + 52 / L.p.dur * h); if (S.u >= 52) { S.mode = 1; S.m0 = t; } }
    else if (S.mode === 1 && t - S.m0 > 2.6) { S.mode = 2; S.m0 = t; S.u0 = S.u; }
    else if (S.mode === 2) { const q = EX.clamp01((t - S.m0) / 1.7); S.u = S.u0 * (1 - ease.inOut(q)); if (q >= 1) S.mode = 0; }
  }

  function yearWheel(g, cx, cy, w, ext, col) {
    const n = ext > 0.03 ? 7 : 1, al = n > 1 ? Math.min(1, 1.8 / (n * (0.4 + ext))) : 1, R = 52 * 10 / TAU;
    g.fillStyle = col;
    for (let s = 0; s < n; s++) {
      const ws = n > 1 ? w - ext * (s / (n - 1) - 0.5) : w, base = Math.floor(ws), f = ws - base;
      for (let m = -1; m <= 2; m++) {
        const a = (m - f) * TAU / 10, cs = Math.cos(a);
        if (cs < 0.15) continue;
        g.globalAlpha = al * cs * cs; g.setTransform(1, 0, 0, cs, cx, cy + R * Math.sin(a));
        g.fillText(String(((base + m) % 10 + 10) % 10), 0, 0);
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  }

  function yearOdometer(g, S, L, x0, y0, t) {
    const val = S.val, hgt = 60, xs = [];
    let x = x0 + 6;
    for (let j = 0; j < 7; j++) { xs.push(x + 16); x += 32; if (j === 0 || j === 3) x += 12; }
    const ww = x - x0 + 6, glow = S.mode === 1 ? ease.out(EX.clamp01((t - S.m0) / 0.5)) : 0;
    g.fillStyle = '#12121b'; g.beginPath(); g.roundRect(x0, y0, ww, hgt, 10); g.fill();
    g.save(); g.clip();
    g.font = `700 46px ${DISP}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    let lower = val;
    for (let k = 0; k < 7; k++) {
      const p10 = 10 ** k, w = k === 0 ? val : Math.floor(val / p10) + Math.max(0, (lower % 10) - 9);
      lower = w;
      yearWheel(g, xs[6 - k], y0 + hgt / 2 + 3, w, Math.min(1.4, Math.abs(S.rate / p10) * L.p.blur / 30), k > 0 && val < p10 ? DIM : C.cream);
    }
    g.fillStyle = val >= 1e6 ? C.cream : DIM; g.fillText(',', xs[0] + 22, y0 + hgt / 2 + 9);
    g.fillStyle = val >= 1e3 ? C.cream : DIM; g.fillText(',', xs[3] + 22, y0 + hgt / 2 + 9);
    g.textBaseline = 'alphabetic';
    const sh = g.createLinearGradient(0, y0, 0, y0 + hgt);
    sh.addColorStop(0, 'rgba(8,8,14,0.95)'); sh.addColorStop(0.3, 'rgba(8,8,14,0)'); sh.addColorStop(0.7, 'rgba(8,8,14,0)'); sh.addColorStop(1, 'rgba(8,8,14,0.95)');
    g.fillStyle = sh; g.fillRect(x0, y0, ww, hgt);
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (let j = 1; j < 7; j++) if (j !== 1 && j !== 4) g.fillRect(xs[j] - 16, y0, 1, hgt);
    g.restore();
    g.strokeStyle = glow > 0 ? `rgba(255,90,54,${0.25 + 0.6 * glow})` : 'rgba(244,239,230,0.1)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x0, y0, ww, hgt, 10); g.stroke();
    g.textAlign = 'left'; g.fillStyle = MUTED; g.font = `600 12px ${SANS}`; g.fillText(S.mode === 1 ? 'Downloads in 2026, final' : 'Downloads in 2026, running total', x0, y0 - 10);
    return ww;
  }

  function yearReadout(g, D, S) {
    const wk = Math.min(51, Math.floor(S.u)), prev = D.v[Math.max(0, wk - 1)], ch = (D.v[wk] - prev) / prev * 100;
    g.textAlign = 'right'; g.fillStyle = C.cream; g.font = `600 20px ${DISP}`; g.fillText('Week ' + (wk + 1), 612, 42);
    g.fillStyle = MUTED; g.font = `500 12px ${SANS}`; g.fillText(fmt(D.v[wk]) + ' that week', 612, 60);
    g.fillStyle = ch >= 0 ? C.green : C.coral; g.font = `600 12px ${SANS}`; g.fillText(wk ? (ch >= 0 ? '+' : '') + ch.toFixed(Math.abs(ch) < 100 ? 1 : 0) + '% on the week before' : 'first week', 612, 77);
    g.textAlign = 'center';
    g.font = `500 11px ${SANS}`;
    MONTHS.forEach((m, i) => { const u = (i + 0.5) * 52 / 12; g.fillStyle = S.u >= u ? 'rgba(244,239,230,0.75)' : DIM; g.fillText(m, xOf(u), 338); });
  }

  function yearChart(g, D, S, grad) {
    const iu = Math.min(NS3, S.u / 52 * NS3), i0 = Math.floor(iu), f = iu - i0, xp = xOf(S.u), yp = i0 < NS3 ? lerp(D.cy[i0], D.cy[i0 + 1], f) : D.cy[NS3];
    g.setLineDash([2, 5]); g.strokeStyle = 'rgba(244,239,230,0.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xp, yp);
    for (let i = i0 + 1; i <= NS3; i++) g.lineTo(xOf(i / SMP), D.cy[i]);
    g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(244,239,230,0.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X0, YB + 0.5); g.lineTo(X0 + CW, YB + 0.5); g.stroke();
    if (S.u <= 0.01) return;
    g.beginPath(); g.moveTo(X0, YB);
    for (let i = 0; i <= i0; i++) g.lineTo(xOf(i / SMP), D.cy[i]);
    g.lineTo(xp, yp); g.lineTo(xp, YB); g.closePath();
    g.fillStyle = grad; g.fill();
    g.save(); g.clip();
    const band = g.createLinearGradient(xp - 90, 0, xp, 0);
    band.addColorStop(0, 'rgba(255,176,32,0)'); band.addColorStop(1, 'rgba(255,176,32,0.38)');
    g.fillStyle = band; g.fillRect(xp - 90, 100, 90, YB - 100); g.restore();
    g.strokeStyle = C.coral; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= i0; i++) i ? g.lineTo(xOf(i / SMP), D.cy[i]) : g.moveTo(X0, D.cy[0]);
    g.lineTo(xp, yp); g.stroke();
    const sc = g.createLinearGradient(0, 116, 0, YB);
    sc.addColorStop(0, 'rgba(244,239,230,0)'); sc.addColorStop(1, 'rgba(244,239,230,0.45)');
    g.fillStyle = sc; g.fillRect(xp - 0.5, 116, 1, YB - 116);
    const gl = g.createRadialGradient(xp, yp, 0, xp, yp, 22);
    gl.addColorStop(0, 'rgba(255,176,32,0.55)'); gl.addColorStop(1, 'rgba(255,176,32,0)');
    g.fillStyle = gl; g.fillRect(xp - 22, yp - 22, 44, 44);
    g.fillStyle = C.cream; g.beginPath(); g.arc(xp, yp, 4, 0, TAU); g.fill();
  }

  function yearCallout(g, D, note, p, t) {
    if (p <= 0.001) return;
    const [w, title, row, side] = note, ax = xOf(w + 0.5), ay = D.cy[(w + 0.5) * SMP | 0];
    const q1 = ease.back(seg(p, 0, 0.3)), q2 = ease.inOut(seg(p, 0.15, 0.6)), q3 = ease.out(seg(p, 0.45, 1));
    const ring = (t * 0.8) % 1;
    g.strokeStyle = `rgba(244,239,230,${0.5 * (1 - ring) * q1})`; g.lineWidth = 1.2; g.beginPath(); g.arc(ax, ay, 5 + 12 * ring, 0, TAU); g.stroke();
    g.fillStyle = C.amber; g.beginPath(); g.arc(ax, ay, 4.5 * q1, 0, TAU); g.fill();
    const up = ay - 9 - row, len = up + 16, d = len * q2;
    g.strokeStyle = 'rgba(244,239,230,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ax, ay - 9); g.lineTo(ax, ay - 9 - Math.min(d, up));
    if (d > up) g.lineTo(ax + side * (d - up), row);
    g.stroke();
    if (q3 <= 0) return;
    const tx = ax + side * 22;
    g.save(); g.beginPath(); g.rect(side > 0 ? tx - 2 : tx - 160, row - 14, 162, 40); g.clip();
    g.textAlign = side > 0 ? 'left' : 'right'; g.globalAlpha = q3;
    g.fillStyle = C.cream; g.font = `600 15px ${DISP}`; g.fillText(title, tx, row + 5 + 26 * (1 - q3));
    g.fillStyle = MUTED; g.font = `500 11px ${SANS}`; g.fillText(fmt(D.v[w] * q3) + ' that week', tx, row + 20 + 30 * (1 - q3));
    g.restore();
  }

  function setupYear(stage, L) {
    const g = /** @type {HTMLCanvasElement} */ (stage).getContext('2d'), D = yearData();
    const S = { u: 0, uv: 0, u0: 0, mode: 0, m0: 0, val: 0, rate: 0, ca: new Float32Array(NOTES.length), ptr: { on: false, u: 0, t: -9 } };
    const grad = g.createLinearGradient(0, 150, 0, YB);
    grad.addColorStop(0, 'rgba(255,90,54,0.42)'); grad.addColorStop(1, 'rgba(255,90,54,0.03)');
    let now = 0;
    stage.onpointermove = e => { const [x] = toStage(stage, e); S.ptr.on = true; S.ptr.u = Math.max(0, Math.min(52, (x - X0) / CW * 52)); S.ptr.t = now; };
    stage.onpointerdown = stage.onpointermove;
    stage.onpointerleave = () => { S.ptr.on = false; };
    return (t, dt) => {
      now = t; yearClock(S, L, t, dt);
      const k = Math.min(51, Math.floor(S.u)), val = S.u >= 52 ? D.total : D.cum[k] + (S.u - k) * D.v[k];
      S.rate = lerp(S.rate, (val - S.val) / Math.max(dt, 1e-3), 0.3); S.val = val;
      NOTES.forEach((nt, i) => { const on = S.u >= nt[0] + 0.5 ? 1 : 0; S.ca[i] += Math.max(-dt / 0.9, Math.min(dt / 0.9, on - S.ca[i])); });
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      yearChart(g, D, S, grad);
      NOTES.forEach((nt, i) => yearCallout(g, D, nt, S.ca[i], t));
      yearOdometer(g, S, L, 30, 44, t);
      yearReadout(g, D, S);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-datamotion-year', title: 'Scrub the year', aka: 'odometer counter, self-drawing area chart, data annotations, scrubbable data story', tool: 'Canvas 2D (trimmed path, odometer wheels with carry, timed callouts)', runs: 'CPU',
    notice: 'A year of weekly downloads draws itself with a scanning highlight, while a mechanical odometer above it rolls through the running total. The trim path sets the playhead, the playhead feeds the odometer, whose wheels sit on a drum and turn only when the wheel to their right passes 9, with motion-blur ghosts at speed; each callout pops, draws its leader and lifts its label out of a mask when the playhead passes its week. Move the pointer over the chart to scrub: the digits roll backward and the callouts retract.',
    use: 'growth stories, launch recaps, year-in-review videos, investor updates, live dashboards',
    mix: ['trimpaths', 't2-drum', 'mg2-callouts'],
    params: [
      { key: 'dur', label: 'Year length', min: 5, max: 20, step: 0.5, value: 11, unit: ' s' },
      { key: 'blur', label: 'Wheel motion blur', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'follow', label: 'Scrub stiffness', min: 3, max: 20, step: 0.5, value: 9 },
    ],
    prompt: 'Year-in-review data story on near-black: a coral area chart of 52 weeks of downloads draws itself left to right over {dur} with trim paths, an amber scanning band and a glowing head dot, the rest of the year shown as a faint dotted line. Above it a 7-digit mechanical odometer shows the running total: digits sit on a drum, each wheel turns only while the wheel to its right passes 9, leading zeros are dim, motion-blur ghosts of strength {blur} smear the fast wheels. Four callouts (front page, v1.0, v2.0, holiday dip) each pop a dot, draw an elbowed leader and raise a label with a counting number out of a mask when the playhead passes their week. The pointer scrubs the playhead through a critically damped spring of stiffness {follow}, so the digits roll backward and callouts retract; then hold the total, rewind with spinning digits, loop.',
    setup: setupYear,
  });
})();
