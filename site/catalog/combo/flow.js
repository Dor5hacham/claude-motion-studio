/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards on fluid, math and color: a fluid that writes a wordmark, Fourier epicycles that write with smoke, and a complex function shown as color and flow.
(function () {
  const G = EX.G, C = EX.C, W = 640, H = 360, TAU = Math.PI * 2;
  const ease = EX.ease, seg = EX.seg, lerp = EX.lerp;
  const FONT = 'Bahnschrift, "Segoe UI", sans-serif';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  const noGL = cv => {
    const g = cv.getContext('2d'); g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = C.cream; g.font = '500 15px ' + FONT; g.textAlign = 'center';
    g.fillText('This card needs WebGL2 with float render targets.', W / 2, H / 2);
    return () => {};
  };

  const pointer = cv => {
    const p = { x: W / 2, y: H / 2, lx: W / 2, ly: H / 2, down: false, inside: false, onDown: null, onMove: null, onUp: null };
    const at = e => { const r = cv.getBoundingClientRect(); p.x = (e.clientX - r.left) * cv.width / r.width; p.y = (e.clientY - r.top) * cv.height / r.height; };
    cv.style.touchAction = 'none';
    cv.onpointerdown = e => { at(e); p.lx = p.x; p.ly = p.y; p.down = true; p.inside = true; cv.setPointerCapture(e.pointerId); if (p.onDown) p.onDown(); };
    cv.onpointermove = e => { at(e); p.inside = true; if (p.onMove) p.onMove(); };
    cv.onpointerup = cv.onpointercancel = () => { if (p.down && p.onUp) p.onUp(); p.down = false; };
    cv.onpointerleave = () => { if (!p.down) p.inside = false; };
    return p;
  };

  const LOGO = [['FLOW', C.coral, C.amber, 1], ['CURL', C.cyan, C.violet, -1], ['INK', C.amber, C.cream, 1]];
  const SW = 192, SH = 108, FORM = 3.2, FREE = 3.8;

  const logoMask = word => {
    const gl = G.gl, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    let size = 176; x.font = `700 ${size}px ${FONT}`;
    const tw = x.measureText(word).width; if (tw > 500) size = Math.floor(size * 500 / tw);
    x.font = `700 ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.globalCompositeOperation = 'lighter';
    for (const [col, f] of [['#ff0000', 'none'], ['#00ff00', 'blur(11px)'], ['#0000ff', 'blur(3px)']]) { x.filter = f; x.fillStyle = col; x.fillText(word, W / 2, H / 2 + 10); }
    x.filter = 'none';
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  };

  let LP = null;
  const logoProgs = () => {
    if (LP) return LP;
    const T = 'uniform vec2 uTx;', s4 = (s, ch) => `float L=texture(${s},vUv-vec2(uTx.x,0)).${ch[0]},R=texture(${s},vUv+vec2(uTx.x,0)).${ch[0]},B=texture(${s},vUv-vec2(0,uTx.y)).${ch[1]},T=texture(${s},vUv+vec2(0,uTx.y)).${ch[1]};`;
    LP = {
      clear: G.prog('void main(){o=vec4(0,0,0,1);}'),
      advect: G.prog(`uniform sampler2D uV,uSrc; ${T} uniform float uDt,uDiss; void main(){vec2 c=vUv-uDt*texture(uV,vUv).xy*uTx; o=vec4(texture(uSrc,c).xyz*uDiss,1);}`),
      div: G.prog(`uniform sampler2D uV; ${T} void main(){${s4('uV', 'xy')} o=vec4(.5*(R-L+T-B),0,0,1);}`),
      curl: G.prog(`uniform sampler2D uV; ${T} void main(){${s4('uV', 'yx')} o=vec4(.5*(R-L-T+B),0,0,1);}`),
      vort: G.prog(`uniform sampler2D uV,uC; ${T} uniform float uDt,uCurl; void main(){${s4('uC', 'xx')} float c=texture(uC,vUv).x;
        vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L)); f/=length(f)+1e-4; f*=uCurl*c; f.y*=-1.; o=vec4(clamp(texture(uV,vUv).xy+f*uDt,-900.,900.),0,1);}`),
      jac: G.prog(`uniform sampler2D uP,uD; ${T} void main(){${s4('uP', 'xx')} o=vec4((L+R+B+T-texture(uD,vUv).x)*.25,0,0,1);}`),
      grad: G.prog(`uniform sampler2D uP,uV; ${T} void main(){${s4('uP', 'xx')} o=vec4(texture(uV,vUv).xy-vec2(R-L,T-B)*.5,0,1);}`),
      scale: G.prog('uniform sampler2D uP; void main(){o=vec4(texture(uP,vUv).x*.8,0,0,1);}'),
      force: G.prog(`uniform sampler2D uV,uM,uD; uniform float uForm,uRel,uKick,uSpin,uDt; uniform vec4 uPtr;
        vec2 curlN(vec2 q){float e=.03; return vec2(fbm(q+vec2(0,e))-fbm(q-vec2(0,e)),fbm(q-vec2(e,0))-fbm(q+vec2(e,0)))/(2.*e);}
        void main(){vec2 v=texture(uV,vUv).xy, d=vec2(2./640.,2./360.); vec3 m=texture(uM,vUv).rgb;
          vec2 gr=vec2(texture(uM,vUv+vec2(d.x,0)).g-texture(uM,vUv-vec2(d.x,0)).g,texture(uM,vUv+vec2(0,d.y)).g-texture(uM,vUv-vec2(0,d.y)).g);
          vec2 n=gr/(length(gr)+1e-3)*smoothstep(.0,.04,length(gr)); float band=smoothstep(.08,.32,m.g)*smoothstep(.9,.55,m.g);
          float dl=dot(texture(uD,vUv).rgb,vec3(.33));
          v+=vec2(-n.y,n.x)*uSpin*band*uForm*uDt*.6;
          v*=1.-clamp(uForm*m.b*uDt*9.,0.,.5);
          vec2 cn=curlN(vUv*vec2(4.6,2.6)+vec2(uT*.05,-uT*.22));
          v+=(-n*band*500.*uKick+(vec2(0.,55.)*min(dl,1.5)+cn*38.)*uRel+cn*6.)*uDt;
          vec2 pd=(vUv-uPtr.xy)*vec2(16./9.,1.); v+=uPtr.zw*exp(-dot(pd,pd)/.0016);
          o=vec4(v,0,1);}`),
      inject: G.prog(`uniform sampler2D uD,uM; uniform vec3 uC1,uC2,uPc; uniform float uForm,uFill,uDt; uniform vec4 uPtr;
        void main(){vec3 d=texture(uD,vUv).rgb; vec3 m=texture(uM,vUv).rgb;
          vec3 col=mix(uC1,uC2,smoothstep(.18,.82,vUv.x+(vUv.y-.5)*.35));
          float band=smoothstep(.1,.38,m.g)*smoothstep(.82,.5,m.g), fl=vnoise(vUv*vec2(34.,19.)+vec2(uT*1.7,-uT*1.3));
          d+=col*band*(.3+.9*fl)*uForm*uDt*1.4;
          float thr=mix(.4,1.06,uFill)+(vnoise(vUv*vec2(26.,15.))-.5)*.16, f=smoothstep(.45,.62,m.b)*smoothstep(thr+.03,thr-.05,m.g);
          d=mix(d,col*1.1,f*clamp(uDt*10.,0.,1.)*step(.001,uFill));
          vec2 pd=(vUv-uPtr.xy)*vec2(16./9.,1.); d+=uPc*exp(-dot(pd,pd)/.0009)*uDt*4.;
          o=vec4(d,1);}`),
      show: G.prog(`uniform sampler2D uD;
        void main(){vec2 px=1.5/uRes; vec3 c=texture(uD,vUv).rgb;
          float hx=dot(texture(uD,vUv+vec2(px.x,0)).rgb-texture(uD,vUv-vec2(px.x,0)).rgb,vec3(.33)), hy=dot(texture(uD,vUv+vec2(0,px.y)).rgb-texture(uD,vUv-vec2(0,px.y)).rgb,vec3(.33));
          vec3 n=normalize(vec3(-hx*2.4,-hy*2.4,1.)); float sp=pow(max(dot(n,normalize(vec3(-.35,.55,1.))),0.),40.);
          vec3 ink=1.-exp(-c*1.5); float a=clamp(dot(ink,vec3(.33))*1.7,0.,1.);
          vec2 q=vUv-.5; vec3 bg=mix(vec3(.03,.03,.06),vec3(.07,.065,.13),vUv.y)*(1.-.9*dot(q,q));
          vec3 col=mix(bg,ink,a*.85)+ink*.22+sp*.55*a;
          col+=(hash21(vUv*uRes+floor(uT*24.))-.5)*.018; o=vec4(col,1);}`),
    };
    LP.masks = LOGO.map(w => logoMask(w[0]));
    LP.cols = LOGO.map(w => [rgb(w[1]), rgb(w[2])]);
    return LP;
  };

  const logoSolve = (P, S, h, u) => {
    const tx = [1 / SW, 1 / SH], v = S.vel, pr = S.pres;
    G.draw(P.force, v.write, Object.assign({ uV: v.read, uM: u.mask, uD: S.dye.read, uDt: h }, u)); v.swap();
    G.draw(P.curl, S.curl, { uV: v.read, uTx: tx });
    G.draw(P.vort, v.write, { uV: v.read, uC: S.curl, uTx: tx, uDt: h, uCurl: u.uCurl }); v.swap();
    G.draw(P.div, S.div, { uV: v.read, uTx: tx });
    G.draw(P.scale, pr.write, { uP: pr.read }); pr.swap();
    for (let i = 0; i < 20; i++) { G.draw(P.jac, pr.write, { uP: pr.read, uD: S.div, uTx: tx }); pr.swap(); }
    G.draw(P.grad, v.write, { uP: pr.read, uV: v.read, uTx: tx }); v.swap();
    G.draw(P.advect, v.write, { uV: v.read, uSrc: v.read, uTx: tx, uDt: h, uDiss: 0.988 }); v.swap();
    G.draw(P.advect, S.dye.write, { uV: v.read, uSrc: S.dye.read, uTx: tx, uDt: h, uDiss: u.diss }); S.dye.swap();
    G.draw(P.inject, S.dye.write, Object.assign({ uD: S.dye.read, uM: u.mask, uDt: h }, u)); S.dye.swap();
    G.draw(P.show, null, { uD: S.dye.read, uT: u.uT }, W, H);
  };

  const logoHud = (g, lt, hold, word) => {
    const names = ['FORM', 'HOLD', 'RELEASE'], marks = [0, FORM, FORM + hold, FORM + hold + FREE];
    g.font = '600 10px ' + FONT; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    let x = 22;
    for (let i = 0; i < 3; i++) {
      const on = lt >= marks[i] && lt < marks[i + 1], w = g.measureText(names[i]).width;
      g.fillStyle = on ? C.cream : 'rgba(244,239,230,0.32)'; g.fillText(names[i], x, 30);
      g.fillStyle = 'rgba(244,239,230,0.14)'; g.fillRect(x, 36, w, 1);
      if (on) { g.fillStyle = C.amber; g.fillRect(x, 36, w * seg(lt, marks[i], marks[i + 1]), 1); }
      x += w + 16;
    }
    g.fillStyle = 'rgba(244,239,230,0.4)'; g.textAlign = 'right'; g.fillText('STABLE FLUIDS  192 x 108  /  ' + word, W - 22, 30); g.textAlign = 'left';
  };

  const logoSetup = (cv, L) => {
    if (!G.gl || !G.floatOK) return noGL(cv);
    const g = cv.getContext('2d'), P = logoProgs(), p = pointer(cv);
    const S = { vel: G.pingpong(SW, SH, true), pres: G.pingpong(SW, SH, true), dye: G.pingpong(W, H, true), div: G.target(SW, SH, true), curl: G.target(SW, SH, true) };
    for (const t of [S.vel.read, S.vel.write, S.pres.read, S.pres.write, S.dye.read, S.dye.write]) G.draw(P.clear, t);
    const ptr = [0, 0, 0, 0], pc = [0, 0, 0];
    return (t, dt) => {
      const h = Math.min(Math.max(dt, 1e-3), 1 / 30), hold = L.p.hold, per = FORM + hold + FREE;
      const k = Math.floor(t / per), lt = t - k * per, w = k % LOGO.length, rs = FORM + hold;
      const form = ease.out(seg(lt, 0, 0.8)) * (1 - seg(lt, rs, rs + 0.3)), rel = seg(lt, rs, rs + 0.8);
      ptr[2] = ptr[3] = 0; pc[0] = pc[1] = pc[2] = 0;
      if (p.inside) {
        const vx = (p.x - p.lx) / h, vy = (p.y - p.ly) / h, sp = Math.hypot(vx, vy), cl = Math.min(1, 1400 / (sp + 1e-6)) * L.p.force / 160 * SW / W;
        ptr[0] = p.x / W; ptr[1] = 1 - p.y / H; ptr[2] = vx * cl; ptr[3] = -vy * cl;
        const a = Math.min(1, sp / 900), c = P.cols[w][1]; pc[0] = c[0] * a; pc[1] = c[1] * a; pc[2] = c[2] * a;
        p.lx = p.x; p.ly = p.y;
      }
      const c = P.cols[w];
      logoSolve(P, S, h, {
        mask: P.masks[w], uForm: form, uFill: lt < rs ? ease.inOut(seg(lt, 0.7, 2.9)) : 0, uRel: rel, uKick: Math.sin(Math.PI * seg(lt, rs, rs + 0.5)),
        uSpin: L.p.spin * LOGO[w][3], uT: t, uPtr: ptr, uPc: pc, uC1: c[0], uC2: c[1],
        uCurl: L.p.curl * (0.55 + 0.9 * rel), diss: L.p.diss - 0.007 * seg(lt, rs + 2.2, per),
      });
      G.copy(g, W, H);
      logoHud(g, lt, hold, LOGO[w][0]);
    };
  };

  EX.add({
    cat: 'combo', id: 'combo-flow-logo', title: 'Fluid wordmark', aka: 'ink logo reveal, smoke logo, fluid type, liquid wordmark', tool: 'WebGL2 fragment shaders (stable fluids) + Canvas 2D word mask', runs: 'GPU',
    notice: 'A bold word is drawn off screen and blurred into a soft mask. Its slope steers a real fluid: a current runs along every letter edge and carries dye around the outlines, then ink fills each letter from the edge inward and holds. On release the mask kicks the ink outward, the dye rises and curl noise and vorticity tear it into smoke, which is still drifting when the next word forms. Drag across it to stir.',
    use: 'logo stings and brand openers, title cards for science or beverage brands, interactive hero sections',
    mix: ['fluid', 'particletext', 'flowfield'],
    params: [
      { key: 'spin', label: 'Outline current', min: 0, max: 300, step: 5, value: 140 },
      { key: 'curl', label: 'Vorticity (swirl)', min: 0, max: 60, step: 1, value: 24 },
      { key: 'diss', label: 'Dye persistence', min: 0.96, max: 0.999, step: 0.001, value: 0.991, dec: 3 },
      { key: 'hold', label: 'Hold time', min: 0.5, max: 5, step: 0.1, value: 2.2, unit: ' s' },
      { key: 'force', label: 'Stir force', min: 20, max: 400, step: 10, value: 160 },
    ],
    prompt: 'Fluid wordmark reveal on a dark navy ground: a GPU stable-fluids solver (192 x 108 velocity grid, 20 pressure iterations, vorticity {curl}, dye persistence {diss} per frame) driven by a blurred mask of a bold Bahnschrift word. A current of strength {spin} runs along the letter edges and carries dye around the outlines, then ink fills the letters from the edges inward in 2 s and holds for {hold}. On release the mask pushes the ink outward, the dye rises by buoyancy and curl noise tears it into smoke while the next word forms. Words FLOW, CURL, INK in coral to amber, cyan to violet, amber to cream, glossy highlights from the dye slope, small FORM, HOLD, RELEASE labels, the pointer stirs with force {force}.',
    setup: logoSetup,
  });

  const NF = 512, KS = 6, RN = 8192, SMN = 9000, SMW = 320, SMH = 180, CGW = 42, CGH = 25, CGS = 16, NB = 8, NA = 6;
  const FSH = [
    ['Butterfly curve', u => { const s = 12 * u, e = Math.exp(Math.cos(s)) - 2 * Math.cos(4 * s) - Math.pow(Math.sin(s / 12), 5); return [Math.sin(s) * e, -Math.cos(s) * e]; }],
    ['Trefoil knot', u => [Math.sin(u) + 2 * Math.sin(2 * u), Math.cos(u) - 2 * Math.cos(2 * u)]],
    ['Heart curve', u => [16 * Math.pow(Math.sin(u), 3), -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u))]],
    ['Fish curve', u => [Math.cos(u) - Math.sin(u) * Math.sin(u) / Math.SQRT2, Math.cos(u) * Math.sin(u)]],
  ];
  const COS = new Float64Array(NF), SIN = new Float64Array(NF);
  for (let i = 0; i < NF; i++) { COS[i] = Math.cos(TAU * i / NF); SIN[i] = Math.sin(TAU * i / NF); }

  const dft = (xs, ys) => {
    const re = new Float64Array(NF), im = new Float64Array(NF), amp = new Float64Array(NF);
    for (let j = 0; j < NF; j++) {
      let a = 0, b = 0;
      for (let n = 0; n < NF; n++) { const q = (j * n) % NF; a += xs[n] * COS[q] + ys[n] * SIN[q]; b += ys[n] * COS[q] - xs[n] * SIN[q]; }
      re[j] = a / NF; im[j] = b / NF; amp[j] = Math.hypot(re[j], im[j]);
    }
    const order = Int16Array.from({ length: NF }, (_, j) => j).sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : amp[b] - amp[a]));
    return { re, im, order };
  };

  const fitShape = f => {
    const xs = new Float64Array(NF), ys = new Float64Array(NF);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let n = 0; n < NF; n++) { const q = f(TAU * n / NF); xs[n] = q[0]; ys[n] = q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const s = Math.min(420 / (x1 - x0), 250 / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    for (let n = 0; n < NF; n++) { xs[n] = (xs[n] - cx) * s; ys[n] = (ys[n] - cy) * s; }
    return dft(xs, ys);
  };

  const resample = (raw, cnt, ox, oy) => {
    const cum = new Float64Array(cnt + 1);
    for (let i = 1; i <= cnt; i++) { const a = (i - 1) * 2, b = (i % cnt) * 2; cum[i] = cum[i - 1] + Math.hypot(raw[b] - raw[a], raw[b + 1] - raw[a + 1]); }
    const xs = new Float64Array(NF), ys = new Float64Array(NF), tot = cum[cnt];
    let j = 0;
    for (let n = 0; n < NF; n++) {
      const d = n / NF * tot; while (j < cnt - 1 && cum[j + 1] < d) j++;
      const f = (d - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]), a = j * 2, b = ((j + 1) % cnt) * 2;
      xs[n] = lerp(raw[a], raw[b], f) - ox; ys[n] = lerp(raw[a + 1], raw[b + 1], f) - oy;
    }
    return { dft: dft(xs, ys), len: tot };
  };

  let FSD = null;
  const smokeBand = EX.PAL.slice(0, 4).map(rgb);
  const bandColor = (b, a) => { const u = b / NB * 4, i = Math.floor(u) % 4, f = u - Math.floor(u), c0 = smokeBand[i], c1 = smokeBand[(i + 1) % 4]; return `rgba(${[0, 1, 2].map(k => Math.round(255 * lerp(c0[k], c1[k], f))).join(',')},${a})`; };

  const makeSmoke = seed => {
    const r = EX.rng(seed), sm = document.createElement('canvas'); sm.width = SMW; sm.height = SMH;
    const s = { r, sm, g: sm.getContext('2d'), x: new Float32Array(SMN), y: new Float32Array(SMN), vx: new Float32Array(SMN), vy: new Float32Array(SMN), age: new Float32Array(SMN), life: new Float32Array(SMN), band: new Uint8Array(SMN), key: new Uint8Array(SMN), cnt: new Int32Array(NB * NA + 1), pos: new Int32Array(NB * NA), idx: new Uint16Array(SMN), head: 0,
      fill: Array.from({ length: NB * NA }, (_, k) => bandColor(k % NB, (0.012 + 0.075 * ((k / NB | 0) + 1) / NA).toFixed(3))),
      psi: new Float32Array((CGW + 1) * (CGH + 1)), fu: new Float32Array(CGW * CGH), fv: new Float32Array(CGW * CGH) };
    return s;
  };

  const smokeField = (s, t, drift) => {
    for (let j = 0; j <= CGH; j++) for (let i = 0; i <= CGW; i++) { const x = i * CGS, y = j * CGS; s.psi[j * (CGW + 1) + i] = EX.noise(x / 170, y / 170, t * 0.11) + 0.45 * EX.noise(x / 62, y / 62, 4 + t * 0.2); }
    const A = drift * 2600 / (2 * CGS);
    for (let j = 0; j < CGH; j++) for (let i = 0; i < CGW; i++) {
      const at = (a, b) => s.psi[Math.min(CGH, Math.max(0, b)) * (CGW + 1) + Math.min(CGW, Math.max(0, a))];
      s.fu[j * CGW + i] = (at(i, j + 1) - at(i, j - 1)) * A; s.fv[j * CGW + i] = -(at(i + 1, j) - at(i - 1, j)) * A;
    }
  };

  const smokeEmit = (s, x, y, vx, vy, band, n) => {
    for (let k = 0; k < n; k++) {
      const i = s.head; s.head = (s.head + 1) % SMN; const a = s.r() * TAU, m = 4 + s.r() * 16;
      s.x[i] = x + (s.r() - 0.5) * 3; s.y[i] = y + (s.r() - 0.5) * 3; s.vx[i] = vx * 0.22 + Math.cos(a) * m; s.vy[i] = vy * 0.22 + Math.sin(a) * m;
      s.age[i] = 0; s.life[i] = 3 + s.r() * 2.6; s.band[i] = band;
    }
  };

  const smokeStep = (s, dt, p) => {
    const k = 1 - Math.exp(-dt * 1.4), sw = p.inside && !p.down;
    s.cnt.fill(0);
    for (let i = 0; i < SMN; i++) {
      if (s.age[i] >= s.life[i]) { s.key[i] = 255; continue; }
      s.age[i] += dt; const x = s.x[i], y = s.y[i];
      const gx = Math.min(CGW - 1, Math.max(0, x / CGS | 0)), gy = Math.min(CGH - 1, Math.max(0, y / CGS | 0)), c = gy * CGW + gx;
      let tx = s.fu[c], ty = s.fv[c] - 16;
      if (sw) { const dx = x - p.x, dy = y - p.y, q = 2600 / (dx * dx + dy * dy + 900); tx += -dy * q; ty += dx * q; }
      s.vx[i] += (tx - s.vx[i]) * k; s.vy[i] += (ty - s.vy[i]) * k; s.x[i] = x + s.vx[i] * dt; s.y[i] = y + s.vy[i] * dt;
      const u = s.age[i] / s.life[i], al = Math.min(NA - 1, Math.floor(Math.sin(Math.PI * Math.min(1, u * 1.4)) * NA * (1 - u * 0.5)));
      s.key[i] = al * NB + s.band[i]; s.cnt[s.key[i] + 1]++;
    }
    for (let b = 1; b <= NB * NA; b++) s.cnt[b] += s.cnt[b - 1];
    s.pos.set(s.cnt.subarray(0, NB * NA));
    for (let i = 0; i < SMN; i++) if (s.key[i] !== 255) s.idx[s.pos[s.key[i]]++] = i;
  };

  const smokeDraw = (s, dt) => {
    const g = s.g, sc = SMW / W;
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${(1 - Math.pow(0.92, dt * 60)).toFixed(3)})`; g.fillRect(0, 0, SMW, SMH);
    g.globalCompositeOperation = 'lighter';
    for (let b = 0; b < NB * NA; b++) {
      const a = s.cnt[b], e = s.cnt[b + 1]; if (e <= a) continue;
      g.fillStyle = s.fill[b]; g.beginPath();
      for (let q = a; q < e; q++) { const i = s.idx[q]; g.rect(s.x[i] * sc, s.y[i] * sc, 1, 1); }
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
  };

  const fsPen = (st, phi, K, out) => {
    let x = 0, y = 0;
    for (let q = 0; q < K; q++) { const j = st.order[q], k = j < NF / 2 ? j : j - NF, c = Math.cos(k * phi), sn = Math.sin(k * phi); x += st.mr[j] * c - st.mi[j] * sn; y += st.mr[j] * sn + st.mi[j] * c; }
    out[0] = x + W / 2; out[1] = y + H / 2 - 6;
  };

  const fsChain = (g, st, phi, K) => {
    let x = W / 2, y = H / 2 - 6; g.lineWidth = 1;
    for (let q = 0; q < Math.min(K, 64); q++) {
      const j = st.order[q], k = j < NF / 2 ? j : j - NF, c = Math.cos(k * phi), sn = Math.sin(k * phi), rr = Math.hypot(st.mr[j], st.mi[j]);
      if (q > 0 && rr > 1.5) { g.strokeStyle = `rgba(244,239,230,${Math.min(0.26, 0.05 + rr / 260).toFixed(3)})`; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke(); }
      x += st.mr[j] * c - st.mi[j] * sn; y += st.mr[j] * sn + st.mi[j] * c;
    }
    x = W / 2; y = H / 2 - 6; g.strokeStyle = 'rgba(244,239,230,0.62)'; g.beginPath(); g.moveTo(x, y);
    for (let q = 0; q < K; q++) { const j = st.order[q], k = j < NF / 2 ? j : j - NF, c = Math.cos(k * phi), sn = Math.sin(k * phi); x += st.mr[j] * c - st.mi[j] * sn; y += st.mr[j] * sn + st.mi[j] * c; if (q < 64 || q === K - 1) g.lineTo(x, y); }
    g.stroke();
  };

  const fsInk = (g, st) => {
    let n = 0; while (n < st.rc && st.phi - st.rp[(st.rh - 1 - n + RN) % RN] < TAU) n++;
    if (n < 2) return;
    g.lineWidth = 1.6; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let b = 0; b < 16; b++) {
      const a0 = Math.floor(b * n / 16), a1 = Math.min(n - 1, Math.floor((b + 1) * n / 16) + 1), age = 1 - (b + 0.5) / 16;
      g.strokeStyle = `rgba(244,239,230,${(0.85 * Math.pow(1 - age, 0.6)).toFixed(3)})`; g.beginPath();
      for (let q = a0; q <= a1; q++) { const i = (st.rh - n + q + RN) % RN; if (q === a0) g.moveTo(st.rx[i], st.ry[i]); else g.lineTo(st.rx[i], st.ry[i]); }
      g.stroke();
    }
  };

  const fsTarget = (st, d, name) => {
    st.ar.set(st.mr); st.ai.set(st.mi); st.to = d; st.order = d.order; st.mt = st.time; st.name = name; st.laps = 0;
  };

  const fsInput = (st, p) => {
    p.onDown = () => { st.drawing = true; st.dn = 0; };
    p.onMove = () => { if (!st.drawing || st.dn >= 1200) return; const i = st.dn * 2; if (st.dn && Math.hypot(p.x - st.raw[i - 2], p.y - st.raw[i - 1]) < 2) return; st.raw[i] = p.x; st.raw[i + 1] = p.y; st.dn++; };
    p.onUp = () => {
      st.drawing = false; if (st.dn < 16) return;
      const r = resample(st.raw, st.dn, W / 2, H / 2 - 6); if (r.len < 120) return;
      fsTarget(st, r.dft, 'Your loop'); st.user = true;
    };
  };

  const fsFrame = (g, st, L, p, t, dt) => {
    const K = Math.min(NF, L.p.terms | 0), dphi = dt * TAU / L.p.lap, e = ease.inOut(seg(t - st.mt, 0, 1.4));
    for (let j = 0; j < NF; j++) { st.mr[j] = lerp(st.ar[j], st.to.re[j], e); st.mi[j] = lerp(st.ai[j], st.to.im[j], e); }
    smokeField(st.sm, t, L.p.drift);
    const pen = st.pen;
    for (let s = 0; s < KS; s++) {
      const lx = pen[0], ly = pen[1]; st.phi += dphi / KS; fsPen(st, st.phi, K, pen);
      const sdt = Math.max(1e-3, dt / KS), band = Math.floor(((st.phi / TAU) % 1) * NB);
      const dist = Math.hypot(pen[0] - lx, pen[1] - ly);
      if (st.started) { st.acc = Math.min(40, st.acc + dist * L.p.smoke); const n = Math.floor(st.acc); st.acc -= n; smokeEmit(st.sm, pen[0], pen[1], (pen[0] - lx) / sdt, (pen[1] - ly) / sdt, band, n); }
      const last = (st.rh - 1 + RN) % RN;
      if (!st.rc || Math.hypot(pen[0] - st.rx[last], pen[1] - st.ry[last]) > 1.5) { st.rx[st.rh] = pen[0]; st.ry[st.rh] = pen[1]; st.rp[st.rh] = st.phi; st.rh = (st.rh + 1) % RN; st.rc = Math.min(RN, st.rc + 1); }
    }
    st.started = true;
    if (st.phi - st.lapAt >= TAU) { st.lapAt += TAU * Math.floor((st.phi - st.lapAt) / TAU); st.laps++; }
    if (st.laps >= 2) { st.k = (st.k + 1) % FSH.length; fsTarget(st, FSD[st.k], FSH[st.k][0]); }
    smokeStep(st.sm, dt, p); smokeDraw(st.sm, dt);
    g.drawImage(st.bg, 0, 0);
    g.globalCompositeOperation = 'lighter'; g.filter = 'blur(3px)'; g.drawImage(st.sm.sm, 0, 0, W, H); g.filter = 'none'; g.globalAlpha = 0.7; g.drawImage(st.sm.sm, 0, 0, W, H); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    fsInk(g, st);
    fsChain(g, st, st.phi, K);
    g.drawImage(st.glow, pen[0] - 16, pen[1] - 16);
    fsOverlay(g, st, K, L);
  };

  const fsOverlay = (g, st, K, L) => {
    if (st.drawing && st.dn > 1) {
      g.strokeStyle = C.amber; g.lineWidth = 2; g.beginPath(); g.moveTo(st.raw[0], st.raw[1]);
      for (let i = 1; i < st.dn; i++) g.lineTo(st.raw[i * 2], st.raw[i * 2 + 1]);
      g.stroke(); g.setLineDash([4, 5]); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(st.raw[st.dn * 2 - 2], st.raw[st.dn * 2 - 1]); g.lineTo(st.raw[0], st.raw[1]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    }
    g.textAlign = 'left'; g.fillStyle = C.cream; g.font = '600 18px ' + FONT; g.fillText(st.name, 22, 326);
    g.fillStyle = 'rgba(244,239,230,0.5)'; g.font = '500 11px ' + FONT; g.fillText(`${K} circles   ${NF} samples   lap ${L.p.lap} s`, 22, 344);
    if (!st.user) { g.textAlign = 'right'; g.fillStyle = 'rgba(244,239,230,0.55)'; g.fillText('Drag to draw a loop', W - 22, 344); g.textAlign = 'left'; }
  };

  const fsSprites = st => {
    st.bg = document.createElement('canvas'); st.bg.width = W; st.bg.height = H; const b = st.bg.getContext('2d');
    const rg = b.createRadialGradient(W / 2, H / 2 - 20, 20, W / 2, H / 2, 420); rg.addColorStop(0, '#16142b'); rg.addColorStop(1, C.bg); b.fillStyle = rg; b.fillRect(0, 0, W, H);
    st.glow = document.createElement('canvas'); st.glow.width = st.glow.height = 32; const q = st.glow.getContext('2d');
    const gg = q.createRadialGradient(16, 16, 0, 16, 16, 16); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.25, 'rgba(255,176,32,0.9)'); gg.addColorStop(1, 'rgba(255,90,54,0)'); q.fillStyle = gg; q.fillRect(0, 0, 32, 32);
  };

  const fsSetup = (cv, L) => {
    const g = cv.getContext('2d'), p = pointer(cv);
    if (!FSD) FSD = FSH.map(s => fitShape(s[1]));
    const st = {
      k: 0, to: FSD[0], order: FSD[0].order, name: FSH[0][0], mt: -9, time: 0, phi: 0, lapAt: 0, laps: 0, started: false, user: false, drawing: false, dn: 0,
      mr: new Float64Array(NF), mi: new Float64Array(NF), ar: Float64Array.from(FSD[0].re), ai: Float64Array.from(FSD[0].im),
      raw: new Float32Array(2400), rx: new Float32Array(RN), ry: new Float32Array(RN), rp: new Float64Array(RN), rh: 0, acc: 0, rc: 0, pen: [0, 0], sm: makeSmoke(11), bg: null, glow: null,
    };
    fsSprites(st); fsInput(st, p);
    return (t, dt) => { st.time = t; fsFrame(g, st, L, p, t, Math.min(dt, 1 / 20)); };
  };

  EX.add({
    cat: 'combo', id: 'combo-flow-epismoke', title: 'Fourier smoke writer', aka: 'epicycles with smoke, incense drawing, Fourier pen in a curl-noise field', tool: 'Canvas 2D (discrete Fourier transform + particles on a curl-noise grid)', runs: 'CPU',
    notice: 'A closed path is resampled to 512 points and a Fourier transform turns it into spinning circles chained tip to tail. The pen at the end of the chain does not leave a clean line: it releases smoke that the curl-noise field of the flow-field card picks up, so every stroke drifts and curls away while the shape is still being drawn. When the shape changes, the circles blend by frequency, so the drawing morphs under a pen that never stops. Draw your own loop with the pointer; hover to swirl the smoke.',
    use: 'math explainers with mood, signature and logo draw-ons, ambient title loops, interactive installations',
    mix: ['a2-epicycles', 'flowfield'],
    params: [
      { key: 'terms', label: 'Circles', min: 4, max: 512, step: 1, value: 200 },
      { key: 'lap', label: 'Lap time', min: 4, max: 20, step: 0.5, value: 10, unit: ' s' },
      { key: 'smoke', label: 'Smoke per pixel', min: 0.5, max: 8, step: 0.5, value: 2 },
      { key: 'drift', label: 'Curl drift', min: 0, max: 2.5, step: 0.1, value: 1, unit: 'x' },
    ],
    prompt: 'Fourier epicycles that write with smoke on near-black: a closed path (butterfly curve, trefoil knot, heart curve, fish curve, or a loop the viewer draws with the pointer) is resampled to 512 points and turned by a discrete Fourier transform into {terms} circles chained tip to tail, largest first, thin cream circles and arms, a hot amber pen tip. One lap takes {lap}. The pen releases {smoke} smoke particles per pixel it travels (sampled in 6 sub-steps per frame), each living 3 to 5.6 s, that drift through a two-octave curl-noise field at {drift} strength and rise slowly, painted additively in coral, amber, cyan and violet on a fading half-resolution layer with a 3 px blur, plus a cream ink line that fades over one lap. Every 2 laps the circles cross-fade by frequency to the next shape in 1.4 s while the pen keeps drawing.',
    setup: fsSetup,
  });

  let CP = null;
  const cfProg = () => {
    if (CP) return CP;
    CP = G.prog(`uniform vec4 uA,uB; uniform vec2 uP,uR; uniform float uLen,uSpd,uBand;
      const vec3 PC[6]=vec3[](vec3(1.,.353,.212),vec3(1.,.69,.125),vec3(.373,.827,.553),vec3(.169,.769,.902),vec3(.478,.361,1.),vec3(1.,.353,.212));
      vec3 cyc(float h){h=fract(h)*5.; int i=int(h); return mix(PC[i],PC[i+1],smoothstep(0.,1.,h-float(i)));}
      vec2 cm(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
      vec2 fz(vec2 z){vec2 a=z-uA.xy,b=z-uA.zw,c=z-uB.xy,p=z-uB.zw,q=z-uP; p.y=-p.y; q.y=-q.y; return cm(cm(cm(a,b),cm(c,c)),cm(p,q));}
      vec2 dirAt(vec2 z){vec2 f=cm(fz(z),uR); return f/(length(f)+1e-20);}
      float lic(vec2 z){float s=0.,w=0.; for(int d=0;d<2;d++){vec2 p=z; float sg=d==0?1.:-1.;
        for(int i=0;i<22;i++){p+=sg*dirAt(p)*uLen; float x=float(i+1)/22., k=1.-x; s+=smoothstep(.52,.86,vnoise(p*92.))*k*(.5+.5*cos(6.2832*(sg*x*1.6+uT*uSpd))); w+=k;}}
        float c=smoothstep(.52,.86,vnoise(z*92.)); return (s+c)/(w+1.);}
      void main(){vec2 z=(vUv-.5)*vec2(uRes.x/uRes.y,1.)*2.4; vec2 f=fz(z); float ang=atan(f.y,f.x);
        float lm=log(length(z-uA.xy))+log(length(z-uA.zw))+2.*log(length(z-uB.xy))-log(length(z-uB.zw))-log(length(z-uP));
        float l=clamp(lic(z)*3.4,0.,1.4), saw=fract(lm*uBand/.6931), bands=1.-uBand*.12*(1.-smoothstep(0.,1.,saw));
        vec3 col=cyc(ang/6.2832+.5)*(.09+1.2*l)*bands;
        col*=mix(.3,1.,smoothstep(-4.,-.4,lm)); col+=vec3(1.,.94,.86)*smoothstep(1.,4.5,lm)*.4;
        vec2 q=vUv-.5; col*=1.-.9*dot(q,q); col=col/(1.+col*.3); col+=(hash21(vUv*uRes+floor(uT*24.))-.5)*.015; o=vec4(col,1);}`);
    return CP;
  };

  const CF_NAMES = ['a', 'b', 'c', 'p', 'q'], CF_ORD = [1, 1, 2, -1, -1], CU = 2.4 / H;
  const toZ = (x, y) => [(x - W / 2) * CU, (H / 2 - y) * CU];
  const toS = (zx, zy) => [W / 2 + zx / CU, H / 2 - zy / CU];

  const cfBase = (t, out) => {
    const d = 0.78 * Math.pow(Math.abs(Math.sin(Math.PI * t / 12)), 1.3), al = 0.35 * t + 0.6, cx = 0.6 * Math.sin(0.13 * t) - 0.15, cy = 0.3 + 0.14 * Math.sin(0.19 * t);
    out[0] = -1.25 + 0.28 * Math.sin(0.31 * t); out[1] = 0.42 * Math.sin(0.23 * t + 1);
    out[2] = cx + d * Math.cos(al); out[3] = cy + d * Math.sin(al) * 0.5;
    out[4] = 0.2 * Math.sin(0.17 * t); out[5] = -0.42 + 0.22 * Math.sin(0.27 * t);
    out[6] = 1.3 + 0.22 * Math.sin(0.29 * t); out[7] = 0.38 * Math.cos(0.21 * t);
    out[8] = cx - d * Math.cos(al); out[9] = cy - d * Math.sin(al) * 0.5;
  };

  const cfEval = (pz, zx, zy) => {
    let lm = 0, ang = 0;
    for (let i = 0; i < 5; i++) { const dx = zx - pz[i * 2], dy = zy - pz[i * 2 + 1]; lm += CF_ORD[i] * 0.5 * Math.log(dx * dx + dy * dy + 1e-12); ang += CF_ORD[i] * Math.atan2(dy, dx); }
    return [Math.exp(lm), ((ang % TAU) + TAU) % TAU];
  };

  const cfInput = (st, p) => {
    p.onDown = () => {
      let best = -1, bd = 26 * 26;
      for (let i = 0; i < 5; i++) { const s = toS(st.pz[i * 2], st.pz[i * 2 + 1]), d = (s[0] - p.x) ** 2 + (s[1] - p.y) ** 2; if (d < bd) { bd = d; best = i; } }
      st.drag = best;
    };
    p.onUp = () => { st.drag = -1; st.rel = st.time; };
  };

  const cfMarks = (g, st, p) => {
    g.font = '600 12px ' + FONT; g.textAlign = 'left'; g.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const s = toS(st.pz[i * 2], st.pz[i * 2 + 1]), z = i < 3, hot = st.drag === i;
      const r = hot ? 10 : 7;
      g.fillStyle = 'rgba(11,11,16,0.6)'; g.beginPath(); g.arc(s[0], s[1], r + 2, 0, TAU); g.fill();
      g.strokeStyle = C.cream; g.beginPath(); g.arc(s[0], s[1], r, 0, TAU); g.stroke();
      if (!z) { g.fillStyle = C.coral; g.beginPath(); g.arc(s[0], s[1], r - 3, 0, TAU); g.fill(); }
      g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 4;
      g.fillStyle = C.cream; g.fillText((z ? 'zero ' : 'pole ') + CF_NAMES[i] + (i === 2 ? ' x2' : ''), s[0] + 12, s[1] - 9);
      g.shadowBlur = 0;
    }
    if (p.inside && st.drag < 0) {
      const z = toZ(p.x, p.y), v = cfEval(st.pz, z[0], z[1]);
      g.strokeStyle = 'rgba(244,239,230,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x - 7, p.y); g.lineTo(p.x + 7, p.y); g.moveTo(p.x, p.y - 7); g.lineTo(p.x, p.y + 7); g.stroke();
      g.fillStyle = C.cream; g.font = '500 11px ' + FONT; g.fillText(`|f| ${v[0] < 1000 ? v[0].toFixed(2) : v[0].toExponential(1)}   arg ${Math.round(v[1] * 180 / Math.PI)} deg`, p.x + 12, p.y + 18);
    }
  };

  const cfLegend = (g, th) => {
    g.textAlign = 'left'; g.fillStyle = 'rgba(11,11,16,0.55)'; g.fillRect(14, 306, 330, 46);
    g.fillStyle = C.cream; g.font = '600 15px ' + FONT; g.fillText('f(z) = (z - a)(z - b)(z - c)² / (z - p)(z - q)', 22, 326);
    g.fillStyle = 'rgba(244,239,230,0.6)'; g.font = '500 11px ' + FONT; g.fillText(`hue = arg f   bands = log |f|   streaks follow e^(iθ) f,  θ = ${Math.round(th * 180 / Math.PI)} deg`, 22, 343);
  };

  const cfSetup = (cv, L) => {
    if (!G.gl) return noGL(cv);
    const g = cv.getContext('2d'), prog = cfProg(), p = pointer(cv);
    const st = { pz: new Float64Array(10), base: new Float64Array(10), off: new Float64Array(10), drag: -1, rel: -9, time: 0 };
    cfInput(st, p);
    const uA = [0, 0, 0, 0], uB = [0, 0, 0, 0], uP = [0, 0], uR = [1, 0];
    return (t, dt) => {
      st.time = t; cfBase(t, st.base);
      if (st.drag >= 0) { const z = toZ(p.x, p.y); st.off[st.drag * 2] = z[0] - st.base[st.drag * 2]; st.off[st.drag * 2 + 1] = z[1] - st.base[st.drag * 2 + 1]; }
      const dec = t - st.rel > 2.5 ? Math.exp(-dt * 0.9) : 1;
      for (let i = 0; i < 10; i++) { if (st.drag !== (i >> 1)) st.off[i] *= dec; st.pz[i] = st.base[i] + st.off[i]; }
      for (let i = 0; i < 4; i++) { uA[i] = st.pz[i]; uB[i] = st.pz[4 + i]; }
      uP[0] = st.pz[8]; uP[1] = st.pz[9];
      const th = (L.p.swirl + 22 * Math.sin(0.23 * t)) * Math.PI / 180; uR[0] = Math.cos(th); uR[1] = Math.sin(th);
      G.draw(prog, null, { uA, uB, uP, uR, uT: t, uLen: L.p.len / 22 * CU, uSpd: L.p.speed, uBand: L.p.bands }, W, H);
      G.copy(g, W, H);
      cfMarks(g, st, p); cfLegend(g, th);
    };
  };

  EX.add({
    cat: 'combo', id: 'combo-flow-complex', title: 'Complex flow', aka: 'domain coloring, line integral convolution, LIC, zeros and poles, Polya field', tool: 'GLSL fragment shader (complex arithmetic per pixel + line integral convolution)', runs: 'GPU',
    notice: 'Each pixel evaluates f(z), a complex function with three zeros (one double) and two poles. Its angle picks the hue and its size shades soft contour bands, the per-pixel complex math of the fractal-zoom card. The same function, turned by an angle, is also a vector field: like the flow-field card, noise is carried along it, here by a line integral convolution, so streaks travel through the color. Drag a zero or a pole; when the zero b meets the pole q they cancel and the flow heals.',
    use: 'math and physics explainers, data and science brands, generative posters, calm backgrounds that still reward a closer look',
    mix: ['mandelbrot', 'flowfield'],
    params: [
      { key: 'swirl', label: 'Field turn', min: 0, max: 90, step: 1, value: 32, unit: '°' },
      { key: 'len', label: 'Streak length', min: 8, max: 60, step: 1, value: 30, unit: ' px' },
      { key: 'speed', label: 'Flow speed', min: 0, max: 2, step: 0.05, value: 0.6, unit: 'x' },
      { key: 'bands', label: 'Contour bands', min: 0, max: 3, step: 0.1, value: 1.2 },
    ],
    prompt: 'Complex flow poster, one GLSL fragment shader: domain coloring of f(z) = (z - a)(z - b)(z - c)^2 / ((z - p)(z - q)), hue from arg f around a coral, amber, green, cyan, violet wheel, {bands} soft contour bands per doubling of |f|, zeros sink into dark wells and poles glow cream. Over it a line integral convolution of sparse value noise along the field e^(i theta) f(z), theta {swirl} plus a slow 22 degree sway, 44 samples per pixel, streaks {len} long that travel along the flow at {speed} speed. The zeros and poles drift on slow Lissajous paths and the zero b meets the pole q every 12 s so they cancel; drag any of them, and the pointer reads out |f| and arg f.',
    setup: cfSetup,
  });
})();
