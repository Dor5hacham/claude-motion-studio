/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards, app UI x physics: a liquid island that buds glass notifications, a receipt that prints and tears as cloth, and a storage bar made of sideways falling sand.
(function () {
  const { C, G } = EX;
  const W = 640, H = 360;
  const UI = '"Segoe UI", system-ui, sans-serif';
  const BAHN = 'Bahnschrift, "Segoe UI", sans-serif';
  const MONO = 'Consolas, "Cascadia Mono", monospace';
  const pt = (el, e) => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) * el.width / r.width, y: (e.clientY - r.top) * el.height / r.height }; };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const S = x => ({ x, v: 0 });
  const spring = (s, to, k, z, dt) => { const n = Math.min(8, Math.ceil(dt * Math.sqrt(k) * 3)), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((to - s.x) * k - s.v * 2 * Math.sqrt(k) * z) * h; s.x += s.v * h; } };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const WARP = fr => (fr.w = fr.w || 0, (f, sec) => { for (let i = 0; i < sec * 60; i++) f(i / 60, 1 / 60, true); return (t, dt) => f(t + sec, dt); });
  const noGL = g => { g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = C.cream; g.font = '16px ' + UI; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2); return () => {}; };

  const ISY = 26, ISW = 64, ISH = 17, NW = 156, NH = 30;
  const slotY = i => 94 + i * 70;
  const NOTES = [
    ['RENDER QUEUE', 'Shot 12 finished', '240 frames at 4K in 3 min 12 s', C.amber, 'R'],
    ['CALENDAR', 'Dailies in 10 minutes', 'Screening room B, bring the reel', C.coral, '10'],
    ['MESSAGES', 'Mika', 'The new title card is unreal. Ship it?', C.green, 'M'],
    ['MUSIC', 'Now playing', 'Night Drive, side B', C.violet, 'N'],
    ['WEATHER', 'Rain in 15 minutes', 'Take the long way home', C.cyan, 'W'],
    ['FITNESS', 'Move goal reached', '620 of 600 kcal, keep going', C.coral, 'F'],
    ['MAIL', 'Client review', 'Notes on cut 3 are attached', C.cyan, '@'],
  ];
  const ISL_FS = `uniform sampler2D uBg,uBl; uniform vec4 uIs,uN0,uN1,uN2,uN3,uN4,uM0,uM1,uM2,uM3,uM4; uniform vec2 uLight; uniform float uRefr;
float box(vec2 p,vec4 b,float r,float a){p-=b.xy;float c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p;vec2 q=abs(p)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float add(float d,vec2 p,vec4 n,vec4 m){return m.z<.5?d:smin(d,box(p,n,m.x,m.w),m.y);}
float scene(vec2 p){float d=box(p,uIs,uIs.w,0.);d=add(d,p,uN0,uM0);d=add(d,p,uN1,uM1);d=add(d,p,uN2,uM2);d=add(d,p,uN3,uM3);return add(d,p,uN4,uM4);}
vec3 blob(vec2 q,vec2 c,float k,vec3 col){vec2 d=q-c;return col*exp(-k*dot(d,d));}
vec3 grad(vec2 p){vec2 q=p/uRes.y;float t=uT*.12;vec3 c=vec3(.03,.028,.06);
 c+=blob(q,vec2(.38+.14*sin(t),.3+.1*cos(t*1.3)),2.4,vec3(.48,.36,1.)*.5);
 c+=blob(q,vec2(1.42+.12*cos(t*.8),.86+.08*sin(t*1.1)),2.2,vec3(1.,.35,.21)*.55);
 c+=blob(q,vec2(.3+.1*cos(t*1.7),1.08),3.5,vec3(1.,.69,.13)*.32);
 c+=blob(q,vec2(1.5,.12+.06*sin(t*1.5)),4.,vec3(.17,.77,.9)*.3);
 return c;}
vec3 wall(vec2 p,sampler2D s){vec4 x=texture(s,clamp(p/uRes,0.,1.));return mix(grad(p),x.rgb,x.a);}
void main(){vec2 p=vec2(vUv.x,1.-vUv.y)*uRes;
 float d=scene(p);vec2 gr=vec2(scene(p+vec2(1,0))-d,scene(p+vec2(0,1))-d);vec2 n=gr/max(length(gr),1e-4);
 vec3 col=wall(p,uBg);
 float sh=scene(p-vec2(0,10));col*=1.-.55*(1.-smoothstep(-8.,30.,sh))*smoothstep(-1.,1.,d);
 if(d<1.5){
  float e=1.-smoothstep(0.,-18.,d);vec2 off=-n*e*e*uRefr*26.;
  vec3 rf=vec3(wall(p+off,uBl).r,wall(p+off*1.15,uBl).g,wall(p+off*1.3,uBl).b);
  float gm=smoothstep(44.,92.,p.y);
  vec3 frost=rf*.82+vec3(.1,.1,.13);
  vec3 ink=vec3(.006,.006,.012)+rf*.04;
  vec3 m=mix(ink,frost,gm);
  vec3 N=normalize(vec3(n*e*2.,1.));vec3 Ld=normalize(vec3((uLight-p)/260.,.8));
  float sp=pow(max(dot(N,normalize(Ld+vec3(0,0,1))),0.),70.);
  m+=sp*mix(.35,.75,gm)+pow(e,3.)*mix(.06,.26,gm)*vec3(.95,.93,1.);
  col=mix(col,m,smoothstep(1.,-1.,d));
 }
 o=vec4(col,1);}`;

  function islandState() {
    const notes = [0, 1, 2, 3, 4].map(() => ({ x: S(W / 2), y: S(ISY), w: S(ISW), h: S(ISH), a: S(0), ang: 0, k: 40, age: 0, mode: 'off', item: 0, slot: 0, ty: ISY, at: 0, vx: 0 }));
    return { notes, stack: [], iw: S(ISW), ih: S(ISH), next: 1.1, n: 0, cyc: 0, minute: -1, drag: null, light: [W / 2, 60], lt: -10, idle: -10, now: 0, side: 1 };
  }
  function restack(st) { st.stack.forEach((n, i) => { n.slot = i; n.at = st.now + i * 0.07; }); }
  function spawn(st) {
    const n = st.notes.find(m => m.mode === 'off'); if (!n) return;
    Object.assign(n, { mode: 'bud', age: 0, item: st.n++ % NOTES.length, k: 40, ang: 0, x: S(W / 2), y: S(ISY), w: S(st.iw.x), h: S(st.ih.x), a: S(0), ty: ISY });
    st.stack.unshift(n);
    if (st.stack.length > 3) { const o = st.stack.pop(); o.mode = 'swipe'; o.vx = 1150 * st.side; st.side = -st.side; }
    restack(st); st.iw.v += 260;
  }
  function absorb(st, n) { st.stack = st.stack.filter(m => m !== n); n.mode = 'absorb'; n.age = 0; restack(st); }
  function stepNote(st, n, p, h) {
    let tx = W / 2, ty = n.ty, tw = NW, th = NH, k = p.stiff, z = p.bounce;
    n.age += h;
    if (n.mode === 'swipe') {
      n.vx *= 1 + 1.2 * h; n.x.x += n.vx * h; n.x.v = n.vx; n.k = 2; n.ang = clamp(n.vx * 0.0004, -0.5, 0.5);
      if (Math.abs(n.x.x - W / 2) > 560) n.mode = 'off';
      return;
    }
    if (n.mode === 'absorb') {
      ty = ISY; tw = st.iw.x * 0.7; th = ISH * 0.75; n.k = 4 + p.goo * Math.min(1, n.age * 1.6); k *= 0.8;
      if (Math.abs(n.y.x - ISY) < 7 && n.age > 0.2) { n.mode = 'off'; st.iw.v -= 160; st.ih.v += 90; return; }
    } else if (n.mode === 'drag' && st.drag) {
      const d = st.drag, dy = d.py + d.oy - slotY(n.slot);
      tx = d.px + d.ox; ty = slotY(n.slot) + (dy < 0 ? -140 : 60) * (1 - Math.exp(-Math.abs(dy) / (dy < 0 ? 140 : 60))); k = 900; z = 0.9; n.k = 2;
    } else {
      if (st.now >= n.at) n.ty = slotY(n.slot);
      ty = n.ty; n.k = 2 + p.goo * Math.exp(-n.age * 2.2);
      if (n.mode === 'bud' && n.age > 1.6) n.mode = 'stack';
    }
    spring(n.x, tx, k, z, h); spring(n.y, ty, k, z, h); spring(n.w, tw, k * 0.55, z, h); spring(n.h, th, k * 0.7, z, h);
    const show = n.w.x > NW * 0.9 && n.y.x > 72 && n.mode !== 'absorb' ? 1 : 0;
    spring(n.a, show, 160, 1, h);
    n.ang = clamp(n.x.v * 0.0005, -0.4, 0.4);
  }
  function stepIsland(st, p, t, dt) {
    st.now = t;
    if (t >= st.next) {
      if (t - st.idle > 3.5 && !st.drag) { st.cyc++; if (st.cyc % 4 === 0 && st.stack.length) absorb(st, st.stack[0]); else spawn(st); }
      st.next = t + p.every;
    }
    const sub = Math.min(8, Math.max(1, Math.ceil(dt / 0.008))), h = dt / sub;
    const budding = st.notes.some(n => n.mode === 'bud' && n.age < 0.28);
    for (let i = 0; i < sub; i++) {
      st.notes.forEach(n => { if (n.mode !== 'off') stepNote(st, n, p, h); });
      spring(st.iw, ISW + (budding ? 22 : 0), p.stiff * 0.9, 0.3, h); spring(st.ih, ISH + (budding ? 4 : 0), p.stiff * 0.9, 0.3, h);
    }
    if (t - st.lt > 2) { const a = t * 0.45; st.light[0] += (W / 2 + 260 * Math.cos(a) - st.light[0]) * 0.05; st.light[1] += (40 + 50 * (1 + Math.sin(a * 1.3)) - st.light[1]) * 0.05; }
  }
  function bindIsland(stage, st) {
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => {
      const q = pt(stage, e); st.idle = st.now;
      const n = st.stack.find(m => Math.abs(q.x - m.x.x) < m.w.x && Math.abs(q.y - m.y.x) < m.h.x);
      if (n) { stage.setPointerCapture(e.pointerId); n.mode = 'drag'; st.drag = { n, ox: n.x.x - q.x, oy: n.y.x - q.y, px: q.x, py: q.y, vx: 0, lx: q.x, lt: performance.now() }; return; }
      if (Math.abs(q.x - W / 2) < 110 && q.y < 64) spawn(st);
    });
    stage.addEventListener('pointermove', e => {
      const q = pt(stage, e), d = st.drag; st.light[0] = q.x; st.light[1] = q.y; st.lt = st.now;
      if (!d) return;
      const now = performance.now(), dtm = Math.max(1, now - d.lt) / 1000;
      d.vx = d.vx * 0.5 + 0.5 * (q.x - d.lx) / dtm; d.lx = q.x; d.lt = now; d.px = q.x; d.py = q.y; st.idle = st.now;
    });
    const up = () => {
      const d = st.drag; if (!d) return;
      const n = d.n, dx = n.x.x - W / 2; st.drag = null; st.idle = st.now;
      if (Math.abs(d.vx) > 700 || Math.abs(dx) > 120) { st.stack = st.stack.filter(m => m !== n); n.mode = 'swipe'; n.vx = Math.sign(d.vx || dx) * Math.max(Math.abs(d.vx), 1000); restack(st); }
      else if (n.y.x < slotY(n.slot) - 40) absorb(st, n);
      else n.mode = 'stack';
    };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  }
  function paintClock(cv, m) {
    const g = cv.getContext('2d'), mins = 41 + m, hh = 9 + Math.floor(mins / 60), mm = mins % 60;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(244,239,230,.94)'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = '300 150px "Bahnschrift Light", Bahnschrift, "Segoe UI Light", sans-serif'; g.fillText(hh + ':' + String(mm).padStart(2, '0'), W / 2, 338);
    g.textAlign = 'left'; g.font = '600 13px ' + UI; g.fillStyle = 'rgba(244,239,230,.8)'; g.fillText('Thursday 10 December', 26, 32);
    g.textAlign = 'right'; g.fillText('5G', W - 70, 32);
    rr(g, W - 60, 22, 28, 13, 4); g.strokeStyle = 'rgba(244,239,230,.7)'; g.lineWidth = 1.2; g.stroke();
    rr(g, W - 58, 24, 18, 9, 2.5); g.fill(); g.fillRect(W - 31, 26, 2, 5);
  }
  function drawNote(g, n) {
    const a = Math.min(1, n.a.x); if (a < 0.02 || n.mode === 'off') return;
    const it = NOTES[n.item], x0 = -NW + 14;
    g.save(); g.translate(n.x.x, n.y.x); g.rotate(n.ang); g.globalAlpha = a; g.translate(0, (1 - a) * 6);
    const ig = g.createLinearGradient(0, -16, 0, 16); ig.addColorStop(0, it[3]); ig.addColorStop(1, 'rgba(20,16,40,.9)');
    rr(g, x0, -17, 34, 34, 9); g.fillStyle = it[3]; g.fill(); g.globalAlpha = a * 0.35; g.fillStyle = ig; g.fill(); g.globalAlpha = a;
    g.fillStyle = '#fff'; g.font = '700 15px ' + BAHN; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it[4], x0 + 17, 1);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(244,239,230,.6)'; g.font = '600 9.5px ' + UI; g.fillText(it[0], x0 + 46, -8);
    g.textAlign = 'right'; g.fillText(n.slot === 0 ? 'now' : n.slot * 2 + ' min ago', NW - 14, -8); g.textAlign = 'left';
    g.fillStyle = C.cream; g.font = '600 13.5px ' + UI; g.fillText(it[1], x0 + 46, 8);
    g.fillStyle = 'rgba(244,239,230,.78)'; g.font = '12px ' + UI; g.fillText(it[2], x0 + 46, 23);
    g.restore();
  }
  function islandSetup(stage, L) {
    const g = stage.getContext('2d');
    if (!G.gl) return noGL(g);
    const gl = G.gl, prog = G.prog(ISL_FS), st = islandState();
    const mk = () => { const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(q => gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(q => gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE)); return { tex }; };
    const bgT = mk(), blT = mk(), cv = document.createElement('canvas'), bl = document.createElement('canvas');
    cv.width = bl.width = W; cv.height = bl.height = H;
    const blg = bl.getContext('2d');
    const upload = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
    bindIsland(stage, st);
    return (t, dt, warm) => {
      const p = L.p, m = Math.floor(t / 12);
      if (m !== st.minute) { st.minute = m; paintClock(cv, m); blg.clearRect(0, 0, W, H); blg.filter = 'blur(6px)'; blg.drawImage(cv, 0, 0); blg.filter = 'none'; upload(bgT, cv); upload(blT, bl); }
      stepIsland(st, p, t, Math.min(dt, 0.05));
      if (warm) return;
      const u = { uT: t, uBg: bgT, uBl: blT, uIs: [W / 2, ISY, st.iw.x, st.ih.x], uLight: st.light, uRefr: p.refr };
      st.notes.forEach((n, i) => { u['uN' + i] = [n.x.x, n.y.x, n.w.x, n.h.x]; u['uM' + i] = [Math.min(n.h.x, 19), Math.max(0.5, n.k), n.mode === 'off' ? 0 : 1, n.ang]; });
      G.draw(prog, null, u, W, H); G.copy(g, W, H);
      st.notes.forEach(n => drawNote(g, n));
      const lx = W / 2 + st.iw.x - 15;
      if (st.ih.x > 12) { g.fillStyle = '#10121c'; g.beginPath(); g.arc(lx, ISY, 5.5, 0, 7); g.fill(); g.fillStyle = 'rgba(80,120,255,.55)'; g.beginPath(); g.arc(lx - 1.5, ISY - 1.5, 1.6, 0, 7); g.fill(); }
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-uiphys-island', title: 'Liquid island notifications', aka: 'dynamic island alerts, gooey notification stack, liquid glass toasts, metaball UI',
    tool: 'WebGL2 SDF shader (smooth minimum, refraction) + spring physics + Canvas 2D text', runs: 'GPU',
    notice: 'A black liquid island buds each notification like a drop: the card is a rounded box joined to the island by a smooth minimum that shrinks over time, so a neck stretches and pinches off, and the ink clears into frosted glass that bends the wallpaper and the clock behind it. Springs drive the drop into the stack and reflow the older cards with a stagger. Swipe a card sideways to fling it away, flick it up to pour it back into the island, or tap the island for a new alert.',
    use: 'notification and live-activity concepts, OS-style product films, glass UI hero shots',
    mix: ['ui2-island', 'metaballs', 'ui2-glass'],
    params: [
      { key: 'stiff', label: 'Spring stiffness', min: 60, max: 400, step: 10, value: 190 },
      { key: 'bounce', label: 'Damping ratio', min: 0.2, max: 1, step: 0.05, value: 0.5 },
      { key: 'goo', label: 'Goo radius', min: 10, max: 70, step: 1, value: 44, unit: ' px' },
      { key: 'refr', label: 'Refraction', min: 0, max: 2, step: 0.05, value: 1 },
      { key: 'every', label: 'Time between alerts', min: 1, max: 5, step: 0.1, value: 2.4, unit: ' s' }],
    prompt: 'A dynamic island made of black liquid (an SDF capsule) that buds notification cards: each card is a rounded box joined to the island with a smooth minimum of {goo} that decays over time, so the drop stretches a neck and pinches off, then clears from ink into frosted glass that refracts the wallpaper and a big clock (refraction {refr}, chromatic edges, specular rim that follows the cursor). Cards drop into a stack of three on springs (stiffness {stiff}, damping ratio {bounce}), older cards reflow down with a 70 ms stagger, a new alert every {every}; swipe a card sideways with velocity to fling it off, or flick it up to pour it back into the island.',
    setup: (a, b) => WARP({})(islandSetup(a, b), 4.5),
  });

  const RC = 9, RR = 31, SP = 9, PW = 152, QW = PW / (RC - 1), SX = 468, SY = 72, TX = 2, FMAX = (RR - 2) * SP;
  const INK = '#2a2632';
  const MENU = [['Flat white', 4.8], ['Oat cortado', 4.2], ['Cardamom bun', 3.9], ['Render night pass', 18], ['Sparkling water', 2.5], ['Cold brew', 5.1], ['Pistachio croissant', 4.6], ['Keyframe cookie', 2.2]];
  function makeOrder(n) {
    const r = EX.rng(n * 7919 + 3), pool = MENU.slice(), items = [];
    const k = 3 + Math.floor(r() * 2);
    for (let i = 0; i < k; i++) items.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    return { no: 1040 + n, items, total: items.reduce((s, it) => s + it[1], 0) };
  }
  function makeLines(o) {
    const out = [], M = '8.6px ' + MONO; let y = 24;
    const add = (k, h, s, font, al, r) => { out.push({ k, y, h, s, font, al, r, seed: o.no, n: k === 'dash' ? 30 : k === 'bar' ? 44 : s.length + (r ? r.length : 0) }); y += h; };
    add('t', 20, 'MOTION STUDIO', '700 15px ' + BAHN, 'c');
    add('t', 14, 'cafe and render bar', '10px ' + UI, 'c');
    add('t', 13, 'ORDER ' + o.no + '      10 DEC 09:4' + (o.no % 10), M, 'l');
    add('dash', 9, '');
    o.items.forEach(([nm, pr]) => add('t', 12, (nm + ' ').padEnd(22, '.'), M, 'l', pr.toFixed(2)));
    add('dash', 9, '');
    add('t', 18, 'TOTAL', '700 13px ' + BAHN, 'l', '$' + o.total.toFixed(2));
    add('t', 12, 'VISA **** 4242', M, 'l', 'APPROVED');
    add('bar', 26, '');
    add('t', 12, 'thank you, see you tomorrow', M, 'c');
    return out;
  }
  function paintLine(x, ln, n) {
    x.fillStyle = C.cream; x.fillRect(0, ln.y - 1, PW, ln.h + 1); x.fillStyle = INK;
    const c = Math.floor(n);
    if (ln.k === 'dash') { for (let i = 0; i < c; i++) x.fillRect(9 + i * 4.5, ln.y + 4, 2.4, 0.9); return; }
    if (ln.k === 'bar') { const r = EX.rng(ln.seed); let bx = 18; for (let i = 0; i < c && bx < PW - 20; i++) { const w = 0.8 + Math.floor(r() * 3) * 0.8; x.fillRect(bx, ln.y + 2, w, ln.h - 8); bx += w + 0.8 + Math.floor(r() * 2) * 0.8; } return; }
    x.font = ln.font; x.textBaseline = 'top'; x.textAlign = 'left';
    const lx = ln.al === 'c' ? (PW - x.measureText(ln.s).width) / 2 : 10;
    x.fillText(ln.s.slice(0, c), lx, ln.y);
    if (ln.r && c > ln.s.length) { x.fillStyle = ln.r === 'APPROVED' ? '#d4401f' : INK; x.fillText(ln.r.slice(0, c - ln.s.length), PW - 10 - x.measureText(ln.r).width, ln.y); }
  }
  function buildCloth() {
    const n = RC * RR, la = [], lb = [], rest = [], kind = [], vl = new Int16Array(n).fill(-1);
    const add = (a, b, k) => { la.push(a); lb.push(b); rest.push(Math.hypot((b % RC - a % RC) * QW, (((b / RC) | 0) - ((a / RC) | 0)) * SP)); kind.push(k); };
    for (let j = 0; j < RR; j++) for (let i = 0; i < RC; i++) {
      const k = j * RC + i, perf = j === 1 ? 2 : 0;
      if (i < RC - 1) add(k, k + 1, 0);
      if (j < RR - 1) { vl[k] = la.length; add(k, k + RC, perf); if (i < RC - 1) { add(k, k + RC + 1, perf || 1); add(k + 1, k + RC, perf || 1); } }
    }
    return { x: new Float32Array(n), y: new Float32Array(n), ox: new Float32Array(n), oy: new Float32Array(n), pin: new Uint8Array(n), la: Int16Array.from(la), lb: Int16Array.from(lb), rest: Float32Array.from(rest), kind: Uint8Array.from(kind), alive: new Uint8Array(la.length), vl };
  }
  function newOrder(st, t) {
    st.ord++; st.order = makeOrder(st.ord); st.lines = makeLines(st.order); st.li = st.lines.length - 1; st.lc = 0;
    const x = st.tx; x.fillStyle = C.cream; x.fillRect(0, 0, PW, RR * SP);
    x.fillStyle = 'rgba(42,38,50,.5)'; for (let i = 0; i < 25; i++) x.fillRect(4 + i * 6, SP * 1.5 - 0.5, 3, 1);
    st.feed = S(0); st.feedTo = 0; st.torn = false; st.grab = -1; st.auto = false; st.side = -st.side;
    const c = st.c; c.alive.fill(1);
    for (let k = 0; k < RC * RR; k++) { const s = (RR - 1 - ((k / RC) | 0)) * SP; c.x[k] = c.ox[k] = SX - PW / 2 + (k % RC) * QW; c.y[k] = c.oy[k] = SY - s; }
    st.ph = 'ready'; st.pt = t;
  }
  function clothStep(st, p, t, dt) {
    const c = st.c, f = st.feed.x, gv = p.grav * dt * dt, damp = st.torn ? 0.975 : 0.988;
    for (let j = 0; j < RR; j++) {
      const s = (RR - 1 - j) * SP, wind = p.wind * (170 * (EX.noise(t * 0.4, j * 0.07, 3) - 0.5) * (j / RR) + (st.torn ? 260 * Math.sin(t * 6 + j * 0.45) : 0)) * dt * dt;
      for (let i = 0; i < RC; i++) {
        const k = j * RC + i;
        c.pin[k] = s >= f || k === st.grab ? 1 : 0;
        if (s >= f) { c.x[k] = c.ox[k] = SX - PW / 2 + i * QW; c.y[k] = c.oy[k] = SY + f - s; continue; }
        const vx = (c.x[k] - c.ox[k]) * damp, vy = (c.y[k] - c.oy[k]) * damp;
        c.ox[k] = c.x[k]; c.oy[k] = c.y[k]; c.x[k] += vx + wind; c.y[k] += vy + gv;
      }
    }
    if (st.grab >= 0) { c.x[st.grab] = st.gx; c.y[st.grab] = st.gy; }
    const N = c.la.length, KS = [1, 0.45, 0.35];
    for (let it = 0; it < 12; it++) for (let l = 0; l < N; l++) {
      if (!c.alive[l]) continue;
      const a = c.la[l], b = c.lb[l], wa = c.pin[a] ? 0 : 1, wb = c.pin[b] ? 0 : 1; if (!wa && !wb) continue;
      const dx = c.x[b] - c.x[a], dy = c.y[b] - c.y[a], d = Math.hypot(dx, dy) || 1e-6, q = (d - c.rest[l]) / d / (wa + wb) * KS[c.kind[l]];
      c.x[a] += dx * q * wa; c.y[a] += dy * q * wa; c.x[b] -= dx * q * wb; c.y[b] -= dy * q * wb;
    }
    if (st.ph !== 'hang' && st.ph !== 'pull') return;
    let left = 0;
    for (let l = 0; l < N; l++) {
      if (c.kind[l] !== 2 || !c.alive[l]) continue;
      const a = c.la[l], b = c.lb[l];
      if (Math.hypot(c.x[b] - c.x[a], c.y[b] - c.y[a]) > c.rest[l] * p.tear || (st.ph === 'pull' && t - st.pt > 6)) c.alive[l] = 0; else left++;
    }
    if (!left) st.torn = true;
  }
  function printTick(st, p, t, dt) {
    const ln = st.lines[st.li];
    if (!ln) { st.feedTo = FMAX; if (Math.abs(st.feed.x - FMAX) < 0.6) { st.ph = 'hang'; st.pt = t; } return; }
    st.feedTo = Math.min(FMAX, (RR - 1) * SP - ln.y + 2);
    if (Math.abs(st.feed.x - st.feedTo) > 1.2) return;
    const before = Math.floor(st.lc); st.lc += p.cps * dt;
    if (Math.floor(st.lc) !== before) paintLine(st.tx, ln, Math.min(st.lc, ln.n));
    if (st.lc >= ln.n + 4) { st.li--; st.lc = 0; }
  }
  function offscreen(c) {
    for (let k = 2 * RC; k < RC * RR; k++) if (c.y[k] < H + 20 && c.x[k] > -40 && c.x[k] < W + 40) return false;
    return true;
  }
  function stepReceipt(st, p, t, dt) {
    const e = t - st.pt, auto = t - st.user > 4;
    if (st.ph === 'ready' && auto && e > 1.9) { st.ph = 'press'; st.pt = t; }
    else if (st.ph === 'press' && e > 0.2) { st.ph = 'spin'; st.pt = t; }
    else if (st.ph === 'spin' && e > 1.1) { st.ph = 'ok'; st.pt = t; }
    else if (st.ph === 'ok' && e > 0.7) { st.ph = 'print'; st.pt = t; }
    else if (st.ph === 'print') printTick(st, p, t, dt);
    else if (st.ph === 'hang' && auto && e > 1.4 && st.grab < 0) { st.ph = 'pull'; st.pt = t; }
    else if (st.ph === 'fall' && e > 0.6 && (offscreen(st.c) || e > 9) && st.grab < 0) newOrder(st, t);
    if ((st.ph === 'hang' || st.ph === 'pull') && st.torn) { st.ph = 'fall'; st.pt = t; }
    spring(st.feed, st.feedTo, 1400, 1, dt);
    stepHand(st, t, dt);
    for (let i = 0; i < 2; i++) clothStep(st, p, t, dt / 2);
  }
  function stepHand(st, t, dt) {
    const hd = st.hand, e = t - st.pt, c = st.c, auto = t - st.user > 4;
    let tx = W + 40, ty = H + 30, vis = 0;
    if (auto && (st.ph === 'ready' && e > 0.5 || st.ph === 'press' || st.ph === 'spin' && e < 0.35)) { tx = 196; ty = 300; vis = 1; }
    if (st.ph === 'pull' && auto) {
      const k = (RR - 1) * RC + (st.side < 0 ? 0 : RC - 1); vis = 1;
      if (!st.auto) { tx = c.x[k]; ty = c.y[k]; if (Math.hypot(hd.x.x - tx, hd.y.x - ty) < 6 && e > 0.4) { st.auto = true; st.grab = k; st.gt = t; st.g0 = [tx, ty]; } }
      else { const u = EX.ease.inOut(EX.clamp01((t - st.gt) / 1.4)) + Math.max(0, t - st.gt - 1.4) * 0.3; tx = st.g0[0] + st.side * 150 * u; ty = st.g0[1] + 50 * u; }
    }
    if (st.ph === 'fall' && st.auto) { vis = 1; tx = hd.x.x + st.side * 30; ty = hd.y.x + 10; if (e > 0.3) { st.auto = false; st.grab = -1; } }
    spring(hd.x, tx, 55, 0.85, dt); spring(hd.y, ty, 55, 0.85, dt); hd.a += (vis - hd.a) * Math.min(1, dt * 7);
    if (st.auto && st.grab >= 0) { st.gx = hd.x.x; st.gy = hd.y.x; }
  }
  function quad(g, c, tex, i, j) {
    const a = j * RC + i, b = a + 1, d = a + RC, f = d + 1;
    const ax = c.x[a], ay = c.y[a], bx = c.x[b], by = c.y[b], dx = c.x[d], dy = c.y[d], fx = c.x[f], fy = c.y[f];
    const mx = (ax + bx + dx + fx) / 4, my = (ay + by + dy + fy) / 4, E = 1.1;
    g.save(); g.beginPath(); g.moveTo(mx + (ax - mx) * E, my + (ay - my) * E); g.lineTo(mx + (bx - mx) * E, my + (by - my) * E); g.lineTo(mx + (fx - mx) * E, my + (fy - my) * E); g.lineTo(mx + (dx - mx) * E, my + (dy - my) * E); g.clip();
    const ux = (bx - ax) / QW, uy = (by - ay) / QW, vx = (dx - ax) / SP, vy = (dy - ay) / SP, u0 = i * QW, v0 = j * SP;
    g.setTransform(ux, uy, vx, vy, ax - u0 * ux - v0 * vx, ay - u0 * uy - v0 * vy);
    if (ux * vy - uy * vx < 0) { g.fillStyle = '#cfc7b8'; g.fillRect(u0 - 1, v0 - 1, QW + 2, SP + 2); g.restore(); return; }
    g.drawImage(tex, (u0 - 1) * TX, (v0 - 1) * TX, (QW + 2) * TX, (SP + 2) * TX, u0 - 1, v0 - 1, QW + 2, SP + 2);
    const w = Math.hypot(bx - ax, by - ay) / QW, lean = ((dx - ax) + (fx - bx)) / (2 * SP), dark = clamp((1 - w) * 2.6 + Math.max(0, -lean) * 0.35, 0, 0.6);
    if (dark > 0.01) { g.fillStyle = 'rgba(30,22,44,' + dark.toFixed(3) + ')'; g.fillRect(u0 - 1, v0 - 1, QW + 2, SP + 2); }
    if (lean > 0.02) { g.fillStyle = 'rgba(255,250,240,' + Math.min(0.25, lean * 0.3).toFixed(3) + ')'; g.fillRect(u0 - 1, v0 - 1, QW + 2, SP + 2); }
    g.restore();
  }
  function drawPaper(g, st) {
    const c = st.c, f = st.feed.x;
    let j0 = 1; for (let j = 1; j < RR; j++) if ((RR - 1 - j) * SP >= f) j0 = j;
    if (j0 >= RR - 1) return;
    g.save(); g.beginPath(); g.rect(0, SY, W, H - SY); g.clip();
    const s0 = st.torn ? 2 : j0;
    g.beginPath(); g.moveTo(c.x[s0 * RC], c.y[s0 * RC]);
    for (let j = s0 + 1; j < RR; j++) g.lineTo(c.x[j * RC], c.y[j * RC]);
    for (let j = RR - 1; j >= s0; j--) g.lineTo(c.x[j * RC + RC - 1], c.y[j * RC + RC - 1]);
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 18; g.shadowOffsetX = 6; g.shadowOffsetY = 12; g.fillStyle = '#9a9286'; g.fill();
    g.shadowColor = 'transparent';
    for (let j = j0; j < RR - 1; j++) for (let i = 0; i < RC - 1; i++) { const k = j * RC + i; if (c.alive[c.vl[k]] && c.alive[c.vl[k + 1]]) quad(g, c, st.tex, i, j); }
    g.restore();
  }
  function drawPrinter(g, st, t) {
    const pg = g.createLinearGradient(0, 18, 0, 76); pg.addColorStop(0, '#34315e'); pg.addColorStop(1, '#1b1a36');
    rr(g, SX - 116, 16, 232, 60, 16); g.fillStyle = pg; g.fill(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(244,239,230,.4)'; g.font = '600 9px ' + UI; g.textAlign = 'left'; g.fillText('RECEIPT', SX - 98, 40);
    const on = st.ph === 'print', blink = on ? 0.5 + 0.5 * Math.sin(t * 18) : 1;
    g.fillStyle = on ? C.green : st.ph === 'hang' || st.ph === 'pull' ? C.amber : 'rgba(95,211,141,.35)'; g.globalAlpha = blink;
    g.beginPath(); g.arc(SX + 96, 36, 4, 0, 7); g.fill(); g.globalAlpha = 1;
    rr(g, SX - PW / 2 - 8, SY - 4, PW + 16, 7, 3.5); g.fillStyle = '#06050c'; g.fill();
  }
  function drawTerminal(g, st, t) {
    const o = st.order, e = t - st.pt, ph = st.ph, dg = g.createLinearGradient(0, 30, 0, 330);
    dg.addColorStop(0, '#2b2853'); dg.addColorStop(1, '#16152c');
    rr(g, 62, 30, 236, 304, 30); g.fillStyle = dg; g.fill(); g.strokeStyle = 'rgba(255,255,255,.09)'; g.stroke();
    rr(g, 76, 44, 208, 276, 20); g.fillStyle = '#0c0b17'; g.fill();
    const fresh = ph === 'ready' ? e : 9;
    g.textAlign = 'left'; g.fillStyle = 'rgba(244,239,230,.5)'; g.font = '600 10px ' + UI; g.fillText('TABLE 7', 96, 72);
    g.textAlign = 'right'; g.fillText('#' + o.no, 264, 72);
    o.items.forEach(([nm, pr], i) => {
      const u = EX.ease.out(EX.seg(fresh, 0.1 + i * 0.09, 0.45 + i * 0.09)); g.globalAlpha = u;
      g.textAlign = 'left'; g.fillStyle = 'rgba(244,239,230,.82)'; g.font = '13px ' + UI; g.fillText(nm, 96 + (1 - u) * 14, 100 + i * 20);
      g.textAlign = 'right'; g.fillText(pr.toFixed(2), 264 + (1 - u) * 14, 100 + i * 20);
    });
    g.globalAlpha = 1; g.fillStyle = 'rgba(244,239,230,.12)'; g.fillRect(96, 180, 168, 1);
    const paid = ph !== 'ready' && ph !== 'press' && ph !== 'spin';
    g.textAlign = 'left'; g.font = '600 11px ' + UI; g.fillStyle = paid ? C.green : 'rgba(244,239,230,.55)'; g.fillText(paid ? 'APPROVED' : 'TOTAL', 96, 204);
    g.fillStyle = C.cream; g.font = '600 36px ' + BAHN; g.fillText('$' + (o.total * EX.ease.out(EX.seg(fresh, 0.2, 1))).toFixed(2), 94, 244);
    drawPay(g, st, t, e);
  }
  function drawPay(g, st, t, e) {
    const ph = st.ph, cx = 180, cy = 290;
    let w = 172;
    if (ph === 'ready') w = 46 + 126 * EX.ease.back(EX.clamp01(e / 0.5));
    else if (ph === 'press') w = 172 * (1 - 0.05 * Math.sin(Math.PI * e / 0.2));
    else if (ph === 'spin') w = EX.lerp(172, 46, EX.ease.inOut(EX.clamp01(e / 0.35)));
    else w = 46;
    const okU = ph === 'spin' ? 0 : ph === 'ready' || ph === 'press' ? 0 : EX.clamp01((ph === 'ok' ? e : 1) / 0.35);
    rr(g, cx - w / 2, cy - 23, w, 46, 23); g.fillStyle = okU > 0 ? C.green : C.coral; g.fill();
    if (ph === 'ready' || ph === 'press') { g.globalAlpha = EX.clamp01((w - 120) / 50); g.fillStyle = '#fff'; g.font = '600 15px ' + UI; g.textAlign = 'center'; g.fillText('Pay $' + st.order.total.toFixed(2), cx, cy + 5); g.globalAlpha = 1; }
    if (ph === 'spin' && e > 0.3) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, 11, t * 7, t * 7 + 4.2); g.stroke(); }
    if (okU > 0) {
      g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([30, 30]); g.lineDashOffset = 30 - 30 * EX.ease.out(okU);
      g.beginPath(); g.moveTo(cx - 9, cy + 1); g.lineTo(cx - 3, cy + 7); g.lineTo(cx + 10, cy - 7); g.stroke(); g.setLineDash([]);
    }
    if (ph === 'print' || ph === 'hang' || ph === 'pull') { g.fillStyle = 'rgba(244,239,230,.55)'; g.font = '12px ' + UI; g.textAlign = 'left'; g.fillText(ph === 'print' ? 'Printing receipt' + '...'.slice(0, 1 + Math.floor(t * 3) % 3) : 'Tear off your receipt', cx + 34, cy + 5); }
  }
  function drawHand(g, st, t) {
    const hd = st.hand; if (hd.a < 0.02) return;
    const press = st.ph === 'press' ? 0.85 : st.grab >= 0 && st.auto ? 0.9 : 1;
    g.save(); g.globalAlpha = hd.a; g.translate(hd.x.x, hd.y.x);
    if (st.ph === 'press' || st.ph === 'spin' && t - st.pt < 0.3) { const u = EX.clamp01((st.ph === 'press' ? t - st.pt : t - st.pt + 0.2) / 0.5); g.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - u)) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8 + 26 * u, 0, 7); g.stroke(); }
    if (st.grab >= 0 && st.auto) { g.strokeStyle = 'rgba(255,176,32,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.stroke(); }
    g.scale(press, press); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 19); g.lineTo(4.5, 14.5); g.lineTo(8, 22); g.lineTo(11, 20.6); g.lineTo(7.6, 13.4); g.lineTo(13.6, 13.4); g.closePath();
    g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.3; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore();
  }
  function bindReceipt(stage, st) {
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => {
      const q = pt(stage, e), c = st.c; st.user = st.now;
      if (st.auto) { st.auto = false; st.grab = -1; }
      if (st.ph === 'ready' && Math.abs(q.x - 180) < 90 && Math.abs(q.y - 290) < 26) { st.ph = 'press'; st.pt = st.now; return; }
      let best = -1, bd = 40;
      for (let k = 2 * RC; k < RC * RR; k++) { const d = Math.hypot(c.x[k] - q.x, c.y[k] - q.y); if (d < bd && (RR - 1 - ((k / RC) | 0)) * SP < st.feed.x) { bd = d; best = k; } }
      if (best < 0) return;
      stage.setPointerCapture(e.pointerId); st.grab = best; st.gx = q.x; st.gy = q.y;
      if (st.ph === 'pull') { st.ph = 'hang'; st.pt = st.now; }
    });
    stage.addEventListener('pointermove', e => { if (st.grab < 0 || st.auto) return; const q = pt(stage, e); st.gx = q.x; st.gy = q.y; st.user = st.now; });
    const up = () => { if (!st.auto) st.grab = -1; st.user = st.now; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  }
  function receiptSetup(stage, L) {
    const g = stage.getContext('2d'), tex = document.createElement('canvas');
    tex.width = PW * TX; tex.height = RR * SP * TX;
    const tx = tex.getContext('2d'); tx.setTransform(TX, 0, 0, TX, 0, 0);
    const st = { c: buildCloth(), tex, tx, ord: 0, order: null, lines: [], li: 0, lc: 0, feed: S(0), feedTo: 0, torn: false, grab: -1, gx: 0, gy: 0, auto: false, side: 1, gt: 0, g0: [0, 0], ph: 'ready', pt: 0, user: -10, now: 0, hand: { x: S(W + 40), y: S(H + 30), a: 0 } };
    newOrder(st, 0); bindReceipt(stage, st);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1a1833'); bg.addColorStop(1, '#0b0a14');
    const glow = g.createRadialGradient(SX, 40, 10, SX, 40, 300); glow.addColorStop(0, 'rgba(255,176,32,.13)'); glow.addColorStop(1, 'rgba(255,176,32,0)');
    return (t, dt, warm) => {
      st.now = t; stepReceipt(st, L.p, t, Math.min(dt, 1 / 30));
      if (warm) return;
      g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = glow; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, 334, W, 1);
      drawTerminal(g, st, t); drawPrinter(g, st, t); drawPaper(g, st); drawHand(g, st, t);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-uiphys-receipt', title: 'Receipt that prints and tears', aka: 'payment success animation, receipt printer, tear-off paper, cloth receipt',
    tool: 'Canvas 2D: Verlet cloth with a texture mapped per quad + typewriter text + button state morph', runs: 'CPU',
    notice: 'Press Pay and the button squeezes into a spinner, then a check; that success state starts a printer whose receipt types out one character at a time and feeds one line per jerk. The paper is a Verlet cloth with the receipt drawn onto it as a texture, so it sways and folds, and its perforation is a row of weak links that tear across from the side you pull. Grab the strip anywhere and toss it, or wait and a cursor tears it off for you.',
    use: 'checkout and payment success screens, point-of-sale product films, tactile onboarding',
    mix: ['cloth2d', 't2-typewriter', 'ui2-submit'],
    params: [
      { key: 'cps', label: 'Print speed', min: 20, max: 160, step: 5, value: 75, unit: ' chars/s' },
      { key: 'tear', label: 'Tear at stretch', min: 1.05, max: 1.6, step: 0.01, value: 1.2, unit: 'x' },
      { key: 'wind', label: 'Draft', min: 0, max: 2, step: 0.1, value: 0.8 },
      { key: 'grav', label: 'Gravity', min: 300, max: 1400, step: 50, value: 800, unit: ' px/s/s' }],
    prompt: 'A card terminal whose Pay button morphs into a spinner and then a drawn check; the success state starts a receipt printer that types the receipt in a monospace font at {cps} and feeds one line per small jerk. The receipt hangs from the slot as a Verlet cloth (9 x 31 points, 12 constraint passes, gravity {grav}, draft {wind}) with the text mapped onto it per quad, shaded by how much each quad folds, back side shown blank. Its perforation is a row of weak links that break past {tear} stretch, so the tear runs across from the side you pull; then the strip flutters away and the next order starts.',
    setup: (a, b) => WARP({})(receiptSetup(a, b), 6),
  });

  const GW = 180, GH = 30, CELL = 3, BW = GW * CELL, BH = GH * CELL, BX = 50, BY = 140;
  const CATS = [['System', '#8e89ad', true], ['Apps', C.violet], ['Photos', C.coral], ['Video', C.amber], ['Music', C.cyan], ['Mail', C.green]];
  const JOBS = [3, 4, 2, 5, 3, 6, 4, 2, 5, 3];
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const CHIP = { y: 262, w: 90, x0: 50 };
  const outside = (x, y) => { const px = (x + 0.5) * CELL, py = (y + 0.5) * CELL, r = BH / 2, cx = clamp(px, r, BW - r); return Math.hypot(px - cx, py - r) > r - 0.5; };
  function sandState() {
    const n = GW * GH, cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
    const s = { cell: new Uint8Array(n), shade: new Uint8Array(n), stamp: new Uint8Array(n), edge: new Int16Array(GH), cv, cx: cv.getContext('2d'), img: new ImageData(GW, GH), cnt: new Float64Array(CATS.length + 1), usable: 0, par: new Float32Array(n * 4), pc: new Uint8Array(n), np: 0, rng: EX.rng(42), tick: 1, job: null, jobN: 0, warn: -1, rest: 0, blocked: 0, freed: 0, shown: S(0), shownF: S(0), pulse: S(1), tilt: S(0), user: -10, drag: null, hl: 0, now: 0, tiltT: undefined, msg: '', rgb: CATS.map(c => hex(c[1])) };
    for (let y = 0; y < GH; y++) { s.edge[y] = -1; for (let x = 0; x < GW; x++) { if (outside(x, y)) s.cell[y * GW + x] = 255; else { s.usable++; s.edge[y] = x; } } }
    const fill = [[1, 640], [2, 420]];
    let x = 0;
    for (let f = 0; f < fill.length; f++) for (let left = fill[f][1]; left > 0 && x < GW; x++) for (let y = 0; y < GH && left > 0; y++) { const k = y * GW + x; if (!s.cell[k]) { s.cell[k] = fill[f][0]; s.shade[k] = s.rng() * 255; s.cnt[fill[f][0]]++; left--; } }
    return s;
  }
  function sandStep(s, ang) {
    s.tick = s.tick % 250 + 1;
    const o = ((ang / (Math.PI / 4)) % 8 + 8) % 8, i0 = Math.floor(o), fr = o - i0, gx = Math.cos(ang), gy = Math.sin(ang);
    for (let yy = 0; yy < GH; yy++) {
      const y = gy > 0 ? GH - 1 - yy : yy;
      for (let xx = 0; xx < GW; xx++) {
        const x = gx < 0 ? xx : GW - 1 - xx, k = y * GW + x, v = s.cell[k];
        if (!v || v === 255 || s.stamp[k] === s.tick) continue;
        const pd = (s.rng() < fr ? i0 + 1 : i0) % 8, side = s.rng() < 0.5 ? 1 : 7;
        for (let tr = 0; tr < 3; tr++) {
          const d = DIRS[(pd + (tr === 0 ? 0 : tr === 1 ? side : 8 - side)) % 8], nx = x + d[0], ny = y + d[1];
          if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
          const t = ny * GW + nx;
          if (s.cell[t]) continue;
          s.cell[t] = v; s.shade[t] = s.shade[k]; s.cell[k] = 0; s.stamp[t] = s.tick; break;
        }
      }
    }
  }
  function clearCat(s, c, t, p) {
    if (!c || CATS[c - 1][2] || !s.cnt[c]) return;
    const rot = s.tilt.x * 0.05, cs = Math.cos(rot), sn = Math.sin(rot);
    for (let k = 0; k < GW * GH && s.np < GW * GH; k++) {
      if (s.cell[k] !== c) continue;
      const x = k % GW, lx = (x + 0.5) * CELL - BW / 2, ly = (((k / GW) | 0) + 0.5) * CELL - BH / 2, i = s.np++;
      s.par[i * 4] = BX + BW / 2 + lx * cs - ly * sn; s.par[i * 4 + 1] = BY + BH / 2 + lx * sn + ly * cs;
      s.par[i * 4 + 2] = t + (1 - x / GW) * 0.55 + s.rng() * 0.15; s.par[i * 4 + 3] = s.rng(); s.pc[i] = c;
      s.cell[k] = 0;
    }
    s.cnt[c] = 0; s.rest = t + p.fly + 1.2; s.job = null;
  }
  function sandJobs(s, p, t) {
    const unit = 256 / s.usable, used = usedOf(s) * unit / 256 * 100;
    if (s.warn > 0) { s.msg = 'Storage almost full'; if (t - s.warn > 1.5) { let best = 0; for (let c = 2; c <= CATS.length; c++) if (s.cnt[c] > s.cnt[best] || !best) best = c; clearCat(s, best, t, p); s.msg = ''; s.warn = -1; } return; }
    if (t < s.rest) return;
    if (!s.job) { const c = JOBS[s.jobN++ % JOBS.length]; s.job = { c, left: Math.floor(260 + s.rng() * 520) }; }
    const j = s.job; let made = 0;
    for (let i = 0; i < p.rate && j.left > 0; i++) {
      const y = 2 + Math.floor(s.rng() * (GH - 4)), x = s.edge[y], k = y * GW + x;
      if (x < 0 || s.cell[k]) continue;
      s.cell[k] = j.c; s.shade[k] = s.rng() * 255; s.cnt[j.c]++; j.left--; made++;
    }
    s.blocked = made ? 0 : s.blocked + 1;
    s.msg = 'Downloading ' + CATS[j.c - 1][0] + ', ' + (j.left * unit).toFixed(1) + ' GB left';
    if (j.left <= 0) s.job = null;
    if (used >= p.full || s.blocked > 40) { s.warn = t; s.job = null; }
  }
  function usedOf(s) { let u = 0; for (let c = 1; c <= CATS.length; c++) u += s.cnt[c]; return u; }
  function stepParticles(s, p, t) {
    let live = 0;
    for (let i = 0; i < s.np; i++) {
      if (s.pc[i] === 0) continue;
      if (t - s.par[i * 4 + 2] >= p.fly) { s.pc[i] = 0; s.freed += 256 / s.usable; s.pulse.v += 3; continue; }
      live++;
    }
    if (!live) s.np = 0;
  }
  function drawParticles(g, s, p, t) {
    const tx = 548, ty = 58;
    let last = -1;
    for (let i = 0; i < s.np; i++) {
      const c = s.pc[i]; if (!c) continue;
      const u = EX.clamp01((t - s.par[i * 4 + 2]) / p.fly), sx = s.par[i * 4], sy = s.par[i * 4 + 1], wb = s.par[i * 4 + 3];
      if (c !== last) { g.fillStyle = CATS[c - 1][1]; last = c; }
      if (u <= 0) { g.fillRect(sx - 1.5, sy - 1.5 - 4 * Math.sin(t * 20 + wb * 9) * 0.3, 3, 3); continue; }
      const e = u * u * (3 - 2 * u), cx = sx + (tx - sx) * 0.15 + (wb - 0.5) * 120, cy = Math.min(sy, ty) - 70 - wb * 60;
      const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * tx, y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * ty, z = 3 - 1.8 * e;
      g.fillRect(x - z / 2, y - z / 2, z, z);
    }
  }
  function drawBar(g, s) {
    const d = s.img.data;
    for (let k = 0; k < GW * GH; k++) {
      const v = s.cell[k], q = k * 4;
      if (!v || v === 255) { d[q + 3] = 0; continue; }
      const c = s.rgb[v - 1], m = (0.8 + s.shade[k] / 255 * 0.32) * (s.hl === v ? 1.18 : s.hl ? 0.7 : 1);
      d[q] = c[0] * m; d[q + 1] = c[1] * m; d[q + 2] = c[2] * m; d[q + 3] = 255;
    }
    s.cx.putImageData(s.img, 0, 0);
    g.save(); g.translate(BX + BW / 2, BY + BH / 2); g.rotate(s.tilt.x * 0.05); g.translate(-BW / 2, -BH / 2);
    rr(g, -6, -6, BW + 12, BH + 12, BH / 2 + 6); g.fillStyle = '#1c1a33'; g.fill();
    rr(g, 0, 0, BW, BH, BH / 2); g.fillStyle = '#07060e'; g.fill();
    g.save(); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(s.cv, 0, 0, BW, BH);
    const gl = g.createLinearGradient(0, 0, 0, BH); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(0.45, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,.25)');
    g.fillStyle = gl; g.fillRect(0, 0, BW, BH); g.restore();
    rr(g, 0, 0, BW, BH, BH / 2); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(244,239,230,.3)'; g.font = '10px ' + UI; g.textAlign = 'center';
    for (let i = 1; i < 4; i++) { g.fillRect(BW * i / 4, BH + 10, 1, 5); g.fillText(64 * i + ' GB', BW * i / 4, BH + 26); }
    g.restore();
  }
  function drawSandUI(g, s, p, t) {
    const unit = 256 / s.usable;
    g.textAlign = 'left'; g.fillStyle = 'rgba(244,239,230,.55)'; g.font = '600 11px ' + UI; g.fillText('STORAGE', BX, 44);
    g.fillStyle = C.cream; g.font = '600 46px ' + BAHN; g.fillText(s.shown.x.toFixed(1), BX - 2, 92);
    const wN = g.measureText(s.shown.x.toFixed(1)).width; g.font = '16px ' + UI; g.fillStyle = 'rgba(244,239,230,.6)'; g.fillText('GB of 256 GB used', BX + wN + 8, 92);
    const warn = s.warn > 0, ps = s.pulse.x;
    g.save(); g.translate(546, 58); g.scale(ps, ps); rr(g, -62, -20, 124, 40, 20); g.fillStyle = 'rgba(95,211,141,.13)'; g.fill(); g.strokeStyle = 'rgba(95,211,141,.5)'; g.stroke();
    g.fillStyle = C.green; g.font = '600 9px ' + UI; g.textAlign = 'center'; g.fillText('FREED', 0, -4); g.font = '600 15px ' + BAHN; g.fillText(s.shownF.x.toFixed(1) + ' GB', 0, 12); g.restore();
    g.textAlign = 'left'; g.font = '12px ' + UI;
    if (warn) { g.fillStyle = C.amber; g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 12); g.beginPath(); g.arc(BX + 4, 118, 4, 0, 7); g.fill(); g.globalAlpha = 1; g.fillText('Storage almost full. Clearing the biggest category...', BX + 14, 122); }
    else if (s.msg) { g.fillStyle = 'rgba(244,239,230,.6)'; g.fillText(s.msg, BX, 122); }
    CATS.forEach((c, i) => {
      const x = CHIP.x0 + i * CHIP.w, on = s.hl === i + 1;
      rr(g, x, CHIP.y, CHIP.w - 6, 38, 10); g.fillStyle = on ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.04)'; g.fill();
      g.fillStyle = c[1]; g.beginPath(); g.arc(x + 13, CHIP.y + 13, 4.5, 0, 7); g.fill();
      g.fillStyle = 'rgba(244,239,230,.85)'; g.font = '600 11px ' + UI; g.fillText(c[0], x + 23, CHIP.y + 17);
      g.fillStyle = 'rgba(244,239,230,.5)'; g.font = '11px ' + BAHN; g.fillText((s.cnt[i + 1] * unit).toFixed(1) + ' GB', x + 10, CHIP.y + 31);
    });
    g.fillStyle = 'rgba(244,239,230,.38)'; g.font = '12px ' + UI; g.textAlign = 'center'; g.fillText('Tap a color to clear it. Drag up or down to tilt the bar.', W / 2, 336);
  }
  function catAt(s, q) {
    if (q.y > CHIP.y && q.y < CHIP.y + 38 && q.x > CHIP.x0) { const i = Math.floor((q.x - CHIP.x0) / CHIP.w); return i < CATS.length ? i + 1 : 0; }
    const rot = -s.tilt.x * 0.05, lx = q.x - BX - BW / 2, ly = q.y - BY - BH / 2;
    const x = Math.floor((lx * Math.cos(rot) - ly * Math.sin(rot) + BW / 2) / CELL), y = Math.floor((lx * Math.sin(rot) + ly * Math.cos(rot) + BH / 2) / CELL);
    if (x < 0 || y < 0 || x >= GW || y >= GH) return 0;
    const v = s.cell[y * GW + x]; return v === 255 ? 0 : v;
  }
  function bindSand(stage, s, L) {
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => {
      const q = pt(stage, e), c = catAt(s, q); s.user = s.now;
      if (c && !CATS[c - 1][2]) { clearCat(s, c, s.now, L.p); s.warn = -1; return; }
      stage.setPointerCapture(e.pointerId); s.drag = { y: q.y, t0: s.tiltT === undefined ? L.p.tilt : s.tiltT };
    });
    stage.addEventListener('pointermove', e => {
      const q = pt(stage, e); s.hl = catAt(s, q);
      if (!s.drag) return;
      s.tiltT = clamp(s.drag.t0 + (q.y - s.drag.y) / 90, -1.4, 1.4); s.user = s.now;
    });
    const up = () => { s.drag = null; s.user = s.now; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', () => { s.hl = 0; });
  }
  function sandSetup(stage, L) {
    const g = stage.getContext('2d'), s = sandState();
    bindSand(stage, s, L);
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#16142b'); bg.addColorStop(1, '#0b0a13');
    return (t, dt, warm) => {
      const p = L.p; s.now = t;
      if (t - s.user > 5) s.tiltT = undefined;
      const tt = (s.tiltT === undefined ? p.tilt : s.tiltT) + 0.18 * Math.sin(t * 0.6);
      const d = Math.min(dt, 0.05);
      spring(s.tilt, tt, 40, 0.6, d); spring(s.pulse, 1, 300, 0.3, d);
      sandJobs(s, p, t);
      for (let i = 0; i < 3; i++) sandStep(s, Math.PI - s.tilt.x * 0.75);
      stepParticles(s, p, t);
      const unit = 256 / s.usable;
      s.shown.x += (usedOf(s) * unit - s.shown.x) * Math.min(1, d * 6); s.shownF.x += (s.freed - s.shownF.x) * Math.min(1, d * 8);
      if (warm) return;
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      drawBar(g, s); drawSandUI(g, s, p, t); drawParticles(g, s, p, t);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-uiphys-storage', title: 'Storage bar of falling sand', aka: 'disk usage bar, storage settings animation, cleanup animation, sand simulation UI',
    tool: 'Canvas 2D: falling-sand cellular automaton + count-up numbers + particles that fly to a counter', runs: 'CPU',
    notice: 'A storage bar whose segments are sand: gravity in the bar points left, so every download pours in at the right end and piles into colored strata, and the count-up headline and legend read the grain counts. Clearing a category lifts its grains out as particles that fly on curved paths into the Freed counter, which pulses on every hit, while the remaining sand slides left to close the gap. Tap a color, drag up or down to tilt the bar, or let it fill until it warns and cleans itself.',
    use: 'storage and cleanup screens, data-usage explainers, playful settings, file manager onboarding',
    mix: ['sand', 'dashboard', 'juice-coins'],
    params: [
      { key: 'rate', label: 'Download speed', min: 2, max: 30, step: 1, value: 14, unit: ' grains/frame' },
      { key: 'tilt', label: 'Tilt', min: -1, max: 1, step: 0.05, value: 0.3 },
      { key: 'fly', label: 'Flight time', min: 0.3, max: 2, step: 0.05, value: 0.9, unit: ' s' },
      { key: 'full', label: 'Clean up at', min: 60, max: 97, step: 1, value: 90, unit: '%' }],
    prompt: 'A storage settings card whose usage bar is a falling-sand cellular automaton turned on its side (180 x 30 cells of 3 px, inside a capsule): gravity points left, tilted by {tilt}, so each download pours in at the right end at {rate} and piles into colored strata that read as the segments of a storage bar, with a count-up GB headline and legend chips. Tap a color and its grains lift out as particles that fly in {fly} on curved paths, staggered from right to left, into a Freed counter that pulses on each hit, while the remaining sand slides left to close the gap. At {full} full it shows a warning and clears the biggest category.',
    setup: (a, b) => WARP({})(sandSetup(a, b), 9),
  });
})();
