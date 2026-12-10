/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards that move a camera through generated worlds: a dolly zoom down a ray-marched street, a powers-of-ten zoom through seven nested levels, and an orbit with depth of field around a flowing attractor.
(function () {
  const C = EX.C, W = 640, H = 360;
  const FONT = 'Bahnschrift, "Segoe UI", sans-serif';
  const sm = (a, b, x) => { const k = EX.clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const mod = (a, n) => ((a % n) + n) % n;

  function toStage(stage, e) {
    const r = stage.getBoundingClientRect();
    return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height];
  }

  function pointer(stage, cb) {
    const s = { down: false, x: 0, y: 0, x0: 0, y0: 0, dx: 0, dy: 0, moved: 0 };
    stage.style.touchAction = 'none';
    stage.addEventListener('pointerdown', e => {
      const p = toStage(stage, e); s.down = true; s.x = s.x0 = p[0]; s.y = s.y0 = p[1]; s.moved = 0;
      stage.setPointerCapture(e.pointerId); if (cb.down) cb.down(s);
    });
    stage.addEventListener('pointermove', e => {
      const p = toStage(stage, e); s.dx = p[0] - s.x; s.dy = p[1] - s.y; s.x = p[0]; s.y = p[1];
      if (s.down) s.moved += Math.abs(s.dx) + Math.abs(s.dy);
      if (cb.move) cb.move(s);
    });
    const up = () => { if (!s.down) return; s.down = false; if (cb.up) cb.up(s); };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    return s;
  }

  function noGL(g) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); g.fillStyle = C.cream; g.font = `15px ${FONT}`; g.textAlign = 'center';
    g.fillText('This card needs WebGL2, which this browser does not provide.', W / 2, H / 2); g.textAlign = 'left';
  }

  function label(g, txt, x, y, size, col, sp, align) {
    g.font = `${size}px ${FONT}`; g.fillStyle = col; g.letterSpacing = sp + 'px'; g.textAlign = align || 'left';
    g.fillText(txt, x, y); g.letterSpacing = '0px'; g.textAlign = 'left';
  }

  const VERTIGO_FS = `uniform float uD,uTan,uLights,uFog,uSway;
    const float BL=4.;
    float sdBox(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
    float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
    float sdTap(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
    float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
    vec3 bld(float id,float s){float h=hash21(vec2(id,s*7.+1.));return vec3(4.3+.9*hash21(vec2(id,s*3.+5.)),5.+20.*h*h+step(.9,h)*14.,hash21(vec2(id,s+9.)));}
    float figure(vec3 p){float bb=length(p-vec3(0.,1.,0.))-1.15;if(bb>.3)return bb;
      p.x+=uSway*p.y;vec3 q=vec3(abs(p.x),p.y,p.z);
      float d=sdCap(q,vec3(.085,.05,0.),vec3(.095,.8,0.),.06);
      d=min(d,sdTap(p,vec3(0.,.58,0.),vec3(0.,1.36,0.),.25,.17)*.8);
      d=min(d,sdCap(q,vec3(.19,1.33,0.),vec3(.25,.8,.03),.055));
      d=min(d,length(p-vec3(0.,1.58,0.))-.1);
      d=min(d,sdCyl(p-vec3(0.,1.67,0.),.19,.006)-.004);
      return min(d,sdCyl(p-vec3(0.,1.73,0.),.095,.06)-.012);}
    float lampD(vec3 p){return length(vec3(abs(p.x)-2.7,p.y-4.3,mod(p.z-4.,8.)-4.));}
    float map(vec3 p,out float m){float ax=abs(p.x),s=p.x<0.?-1.:1.;m=0.;float d=p.y;
      vec2 g2=abs(vec2(ax-6.5,p.y-.06))-vec2(3.5,.06);float sw=min(max(g2.x,g2.y),0.)+length(max(g2,0.));if(sw<d){d=sw;m=1.;}
      float id=floor(p.z/BL),lz=p.z-(id+.5)*BL;vec3 b=bld(id,s);
      float bd=sdBox(vec3(ax-b.x-4.,p.y-b.y*.5,lz),vec3(4.,b.y*.5,BL*.5-.14));
      bd=min(bd,max(4.3-ax,BL*.5-abs(lz)+.14));if(bd<d){d=bd;m=2.;}
      float lzl=mod(p.z-4.,8.)-4.;float pole=max(length(vec2(ax-3.4,lzl))-.05,p.y-4.35);
      pole=min(pole,sdBox(vec3(ax-3.05,p.y-4.35,lzl),vec3(.36,.035,.04)));
      pole=min(pole,sdBox(vec3(ax-2.7,p.y-4.29,lzl),vec3(.12,.03,.07)));if(pole<d){d=pole;m=3.;}
      float f=figure(p);if(f<d){d=f;m=4.;}
      return d;}
    float map(vec3 p){float m;return map(p,m);}
    float march(vec3 ro,vec3 rd,float tmax,int n,out float m,out float gw){float t=.04;gw=0.;m=-1.;
      for(int i=0;i<200;i++){if(i>=n)break;vec3 p=ro+rd*t;float mm;float d=map(p,mm);float ld=lampD(p);gw+=min(d,1.5)*.02/(ld*ld+.012);
        if(d<.0006*t+.0003){m=mm;return t;}t+=d*.85;if(t>tmax)break;}
      return tmax;}
    vec3 nrm(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
    vec3 sky(vec3 rd){float y=rd.y;vec3 c=mix(vec3(.95,.38,.24),vec3(.3,.11,.28),smoothstep(-.02,.1,y));c=mix(c,vec3(.03,.025,.07),smoothstep(.08,.45,y));
      float s=max(dot(rd,normalize(vec3(0.,.035,1.))),0.);return c+vec3(1.,.62,.32)*(pow(s,60.)*.9+pow(s,8.)*.18);}
    vec3 lamps(vec3 p,vec3 n){vec3 c=vec3(0.);float zb=floor((p.z-4.)/8.)*8.+4.;
      for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec3 lp=vec3(float(i)*5.4-2.7,4.2,zb+float(j)*8.);vec3 l=lp-p;float dd=dot(l,l);float il=inversesqrt(dd);
        c+=vec3(1.,.66,.36)*max(dot(n,l*il),0.)*smoothstep(.25,.85,l.y*il)*9./(1.+dd*.8);}
      return c;}
    vec3 facade(vec3 p,vec3 n){float s=p.x<0.?-1.:1.,id=floor(p.z/BL);vec3 b=bld(id,s);vec3 col=vec3(.035,.03,.05)*(.7+.6*b.z);
      if(abs(n.x)>.5){vec2 w=vec2(p.z,(p.y-.2)/1.3);vec2 wi=floor(w),wf=fract(w);
        float win=step(.2,wf.x)*step(wf.x,.8)*step(.18,wf.y)*step(wf.y,.78)*step(1.,wi.y)*step(p.y,b.y-.4);
        float r=hash21(wi+vec2(id*17.,s*29.)),r2=hash21(wi.yx*1.7+id*3.1+s);
        float on=step(fract(uT*(.012+.03*r2)+r),uLights);
        vec3 wc=mix(vec3(1.,.6,.28),vec3(.5,.72,1.),step(.75,r2))*(.45+.9*fract(r*23.))*(.6+.4*smoothstep(.18,.78,wf.y));
        col=mix(col,vec3(.01,.012,.025),win)+wc*on*win*1.5;
        float shop=step(p.y,1.1)*step(.2,fract(p.z/BL+.1))*step(.45,b.z);col+=mix(vec3(.17,.77,.9),vec3(1.,.35,.21),step(.75,b.z))*shop*.5;}
      return col;}
    vec3 surf(vec3 p,vec3 rd,float m){vec3 n=nrm(p);vec3 c;float alb=.08;
      if(m<.5){c=vec3(.022,.02,.028);float lane=step(abs(p.x),.06)*step(fract(p.z/3.),.55)+step(abs(abs(p.x)-2.8),.05);c+=vec3(.55,.5,.4)*lane*.22;}
      else if(m<1.5)c=vec3(.05,.045,.06);else if(m<2.5){c=facade(p,n);alb=.1;}else if(m<3.5)c=vec3(.02);
      else{c=vec3(.012,.01,.014);alb=.03;c+=vec3(1.,.5,.3)*pow(1.-max(dot(n,-rd),0.),2.5)*smoothstep(-.3,.6,n.z)*.9;}
      return c+lamps(p,n)*alb;}
    vec3 fogit(vec3 c,vec3 rd,float t){float f=1.-exp(-t*uFog);vec3 fc=mix(vec3(.09,.05,.12),vec3(.85,.38,.27),pow(max(rd.z,0.),24.)*.75);return mix(c,fc,f);}
    vec3 cars(vec3 ro,vec3 rd,float th){vec3 c=vec3(0.);for(int i=0;i<6;i++){float fi=float(i);float dir=mod(fi,2.)<.5?-1.:1.;
      float z=mod(hash21(vec2(fi,4.))*260.+uT*dir*9.,260.)+8.;float fd=smoothstep(8.,22.,z)*smoothstep(268.,240.,z);
      for(int k=0;k<2;k++){vec3 lp=vec3(-dir*1.5+(float(k)-.5)*1.3,.65,z);vec3 v=lp-ro;float tc=dot(v,rd);if(tc<0.||tc>th)continue;
        float d=length(v-rd*tc);float a=d/tc/uTan;vec3 lc=dir<0.?vec3(1.,.92,.8):vec3(1.,.15,.1);c+=lc*fd*(exp(-d*d*120.)*3.+.0005/(a*a+.0004));}}
      return c;}
    void main(){vec2 uv=(vUv-.5)*2.;float asp=uRes.x/uRes.y;vec3 ro=vec3(0.,1.25,-uD);vec3 rd=normalize(vec3(uv.x*asp*uTan,uv.y*uTan,1.));
      float m,gw;float t=march(ro,rd,450.,190,m,gw);vec3 col;
      if(m<0.)col=sky(rd);else{vec3 p=ro+rd*t;col=surf(p,rd,m);
        if(m<1.5){float pud=smoothstep(.42,.62,vnoise(p.xz*vec2(.5,.25)));vec3 n=vec3(0.,1.,0.);
          n.xz+=(vec2(vnoise(p.xz*9.+uT),vnoise(p.zx*9.-uT))-.5)*.04*(1.-pud);n=normalize(n);
          vec3 r=reflect(rd,n);float m2,g2;vec3 q=p+n*.02;float t2=march(q,r,200.,90,m2,g2);vec3 rc=m2<0.?sky(r):surf(q+r*t2,r,m2);
          rc=fogit(rc,r,t2)+vec3(1.,.68,.4)*g2*.6;float fr=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
          col+=rc*mix(.25,.9,pud)*(m<.5?1.:.4)*fr*1.2;}
        col=fogit(col,rd,t);}
      col+=vec3(1.,.68,.4)*gw*.6+cars(ro,rd,t);
      col=1.-exp(-col*1.25);col+=(hash21(vUv*uRes+fract(uT)*97.)-.5)*.02;o=vec4(col,1.);}`;

  const VK = 2.2, VBAR = 46;

  function vertigoU(t) {
    const x = mod(t, 11) / 11;
    if (x < 0.12) return 0;
    if (x < 0.5) return EX.ease.inOut((x - 0.12) / 0.38);
    if (x < 0.62) return 1;
    return 1 - EX.ease.inOut((x - 0.62) / 0.38);
  }

  function vertigoFrames(g, t, D, tanH, ppm0) {
    const pm = H / 2 / VK, cx = W / 2, top = H / 2 - (1.84 - 1.25) * pm - 6, bot = H / 2 + 1.25 * pm + 4, hw = 34;
    const br = (x, y, sx, sy, l) => { g.moveTo(x + sx * l, y); g.lineTo(x, y); g.lineTo(x, y + sy * l); };
    g.strokeStyle = C.coral; g.lineWidth = 1.5; g.beginPath();
    br(cx - hw, top, 1, 1, 9); br(cx + hw, top, -1, 1, 9); br(cx - hw, bot, 1, -1, 9); br(cx + hw, bot, -1, -1, 9); g.stroke();
    label(g, 'SUBJECT 1.00x', cx + hw + 6, bot - 2, 9, C.coral, 1.5);
    const ppm = H / 2 / ((60 + D) * tanH), bw = 5 * ppm, bh = 3.2 * ppm, by = H / 2 - 2.8 * ppm, mag = ppm / ppm0;
    g.save(); g.setLineDash([3, 4]); g.lineDashOffset = -t * 12; g.strokeStyle = C.cyan; g.lineWidth = 1;
    g.globalAlpha = sm(4, 12, bw); g.strokeRect(cx - bw, by - bh, bw * 2, bh * 2); g.restore();
    g.globalAlpha = sm(4, 12, bw);
    label(g, `60 M BACK ${mag.toFixed(2)}x`, Math.max(120, cx - Math.max(bw, hw + 6) - 6), Math.max(VBAR + 12, by - bh + 9), 9, C.cyan, 1.5, 'right');
    g.globalAlpha = 1;
  }

  function vertigoBars(g, L, D, tanH, u) {
    g.fillStyle = '#060509'; g.fillRect(0, 0, W, VBAR); g.fillRect(0, H - VBAR, W, VBAR);
    const fmm = 12 / tanH, fov = 2 * Math.atan(tanH) * 180 / Math.PI;
    label(g, 'VERTIGO STREET', 22, 28, 11, C.cream, 3);
    label(g, `FOV ${fov.toFixed(1)}°`, W - 22, 28, 11, 'rgba(244,239,230,.7)', 2, 'right');
    label(g, `${fmm.toFixed(0)} mm`, 22, H - 18, 20, C.amber, 1);
    label(g, `DOLLY ${D.toFixed(1)} M`, W - 22, H - 18, 11, 'rgba(244,239,230,.7)', 2, 'right');
    const x0 = 150, x1 = 470, lg = f => x0 + (x1 - x0) * Math.log(f / 8) / Math.log(400 / 8), y = H - 26;
    g.strokeStyle = 'rgba(244,239,230,.35)'; g.lineWidth = 1; g.beginPath();
    const ticks = [8, 12, 16, 24, 35, 50, 85, 135, 200, 300, 400];
    for (let i = 0; i < ticks.length; i++) { const x = lg(ticks[i]); g.moveTo(x, y); g.lineTo(x, y - (i % 2 ? 4 : 7)); }
    g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
    for (let i = 0; i < ticks.length; i += 2) label(g, String(ticks[i]), lg(ticks[i]), y + 12, 8, 'rgba(244,239,230,.45)', 0, 'center');
    const wa = lg(12 / Math.tan(L.p.wide * Math.PI / 360)), te = lg(12 / Math.tan(L.p.tele * Math.PI / 360));
    g.fillStyle = 'rgba(255,90,54,.25)'; g.fillRect(wa, y - 2, te - wa, 3);
    const mx = lg(fmm); g.fillStyle = C.amber; g.beginPath(); g.moveTo(mx, y - 3); g.lineTo(mx - 4, y - 11); g.lineTo(mx + 4, y - 11); g.fill();
    g.fillStyle = C.cream; g.fillRect(0, H - VBAR, W * u, 1.5);
  }

  EX.add({
    cat: 'combo', id: 'combo-worlds-vertigo', title: 'Dolly zoom down a night street', aka: 'vertigo effect, Hitchcock zoom, contra-zoom, trombone shot, zolly',
    tool: 'GLSL fragment shader (ray-marched street of repeated boxes, wet-road reflection bounce) + Canvas 2D lens HUD', runs: 'GPU',
    notice: 'The camera pulls back down the street while the lens zooms in at exactly the rate that keeps the man in the hat the same size, so only the world behind him stretches and collapses. The street is the ray-marched box city with its reflection bounce, and every window runs its own on and off schedule from the night block, so the facades keep changing while the perspective breathes. Drag sideways to drive the dolly yourself; the frames show the subject locked at 1.00x while a patch 60 m back grows many times over.',
    use: 'thriller and suspense openers, realization moments, title reveals, explaining lenses and perspective',
    mix: ['g2-city', 'w4city-night-block'],
    params: [
      { key: 'wide', label: 'Wide end (field of view)', min: 50, max: 110, step: 1, value: 92, unit: '°' },
      { key: 'tele', label: 'Tele end (field of view)', min: 4, max: 30, step: 0.5, value: 9, unit: '°' },
      { key: 'lights', label: 'Windows lit', min: 0, max: 1, step: 0.01, value: 0.55 },
      { key: 'fog', label: 'Fog density', min: 0.002, max: 0.04, step: 0.001, value: 0.012, dec: 3 },
    ],
    prompt: 'Dolly zoom (vertigo effect) on a ray-marched night street: the camera pulls back from {wide} to {tele} field of view in an 11 s ease-in-out loop while distance = 2.2 / tan(fov / 2), so a figure in a hat and long coat stays exactly the same size and the street behind him stretches. Procedural towers from a hash per 4 m block, windows on per-window on and off schedules ({lights} lit), sodium street lamps every 8 m, wet road that mirrors it all, warm coral haze at the end of the street, fog {fog}. Cinema bars with a lens readout and a log focal-length ruler; drag sideways to scrub the dolly.',
    setup(stage, L) {
      const g = stage.getContext('2d'); const G = EX.G;
      if (!G.gl) { noGL(g); return () => {}; }
      const prog = G.prog(VERTIGO_FS); const st = { man: 0, w: 0 };
      const ptr = pointer(stage, { down: s => { st.man = EX.clamp01(s.x / W); }, move: s => { if (s.down) st.man = EX.clamp01(s.x / W); } });
      return (t, dt) => {
        st.w = EX.clamp01(st.w + (ptr.down ? dt * 5 : -dt * 0.7));
        const u = EX.lerp(vertigoU(t), st.man, EX.ease.inOut(st.w));
        const tw = Math.tan(L.p.wide * Math.PI / 360), tt = Math.tan(Math.min(L.p.tele, L.p.wide - 1) * Math.PI / 360);
        const tanH = tw * Math.pow(tt / tw, u), D = VK / tanH;
        G.draw(prog, null, { uT: t, uD: D, uTan: tanH, uLights: L.p.lights, uFog: L.p.fog, uSway: 0.012 * Math.sin(t * 1.3) }, W, H);
        G.copy(g, W, H);
        vertigoFrames(g, t, D, tanH, H / 2 / ((60 + VK / tw) * tw));
        vertigoBars(g, L, D, tanH, u);
      };
    },
  });

  const P10 = {
    E: [21, 13, 7, 4, -1, -4, -10],
    name: ['Galaxy', 'Star system', 'Planet', 'Coastline', 'Leaf', 'Leaf cells', 'Atom'],
    cap: ['100,000 light years across', '100 AU across', '12,700 km across', '10 km across', '10 cm across', '100 µm across', '0.1 nm across'],
    A: [0.42, -0.18], R0: 170, LV: 7,
  };

  function p10Fixed(F, th) {
    const c = Math.cos(th) / F, s = Math.sin(th) / F, a = 1 - c, det = a * a + s * s, A = P10.A;
    return [(a * A[0] - s * A[1]) / det, (s * A[0] + a * A[1]) / det];
  }

  function p10Xf(F, th, X, e) {
    const S = P10.R0 * Math.pow(F, e), ph = -th * e, a = S * Math.cos(ph), b = S * Math.sin(ph);
    return { a, b, c: -b, d: a, e: W / 2 - (a * X[0] - b * X[1]), f: H / 2 - (b * X[0] + a * X[1]), S, ph };
  }

  function bgDisc(g, o, c0, c1) {
    const R = 3.1, gr = g.createRadialGradient(o.X[0], o.X[1], 0, o.X[0], o.X[1], R);
    gr.addColorStop(0, `rgb(${c0})`); gr.addColorStop(0.8, `rgb(${c1})`); gr.addColorStop(1, `rgba(${c1},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(o.X[0], o.X[1], R, 0, 7); g.fill();
  }

  function ball(g, x, y, r, col, lx, ly) {
    const gr = g.createRadialGradient(x + lx * r * 0.45, y + ly * r * 0.45, r * 0.05, x, y, r);
    gr.addColorStop(0, '#fff8ec'); gr.addColorStop(0.35, col); gr.addColorStop(1, 'rgba(6,5,12,1)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }

  function glowDot(g, x, y, r, rgb) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,250,240,1)`); gr.addColorStop(0.25, `rgba(${rgb},.85)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }

  function lattice(rnd, sp, x0, y0, x1, y1, jit) {
    const nx = Math.ceil((x1 - x0) / sp) + 2, ny = Math.ceil((y1 - y0) / (sp * 0.866)) + 2, cx = new Float32Array(nx * ny), cy = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; cx[k] = x0 + (i + (j % 2) * 0.5) * sp + (rnd() - 0.5) * sp * jit; cy[k] = y0 + j * sp * 0.866 + (rnd() - 0.5) * sp * jit; }
    const NE = [[[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]], [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]]];
    const cells = [];
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i, nb = NE[j % 2], v = new Float32Array(12);
      for (let q = 0; q < 6; q++) {
        const a = (j + nb[q][1]) * nx + i + nb[q][0], b = (j + nb[(q + 1) % 6][1]) * nx + i + nb[(q + 1) % 6][0];
        v[q * 2] = (cx[k] + cx[a] + cx[b]) / 3; v[q * 2 + 1] = (cy[k] + cy[a] + cy[b]) / 3;
      }
      cells.push({ x: cx[k], y: cy[k], v, h: rnd(), a0: rnd() * 6.28, dir: rnd() < 0.5 ? -1 : 1 });
    }
    return cells;
  }

  function polyPath(p, c, k) {
    for (let q = 0; q < 6; q++) { const x = c.x + (c.v[q * 2] - c.x) * k, y = c.y + (c.v[q * 2 + 1] - c.y) * k; if (q) p.lineTo(x, y); else p.moveTo(x, y); }
    p.closePath();
  }

  function fbm3(x, y, z, oct) {
    let s = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { s += a * (EX.noise(x * f + 11.3 * i, y * f, z * f) - 0.5); a *= 0.5; f *= 2.03; }
    return s;
  }

  const sphereH = (x, y) => { const r2 = x * x + y * y, z = Math.sqrt(Math.max(0, 1 - r2)); return fbm3(x * 2.1 + 5, y * 2.1, z * 2.1, 5) + 0.02; };

  function p10Data() {
    const rnd = EX.rng(31), D = { stars: new Float32Array(260 * 3), gal: null, cloud: new Float32Array(1600 * 3), nuc: [], cells: null, areole: null };
    for (let i = 0; i < 260; i++) { D.stars[i * 3] = (rnd() - 0.5) * 6.4; D.stars[i * 3 + 1] = (rnd() - 0.5) * 6.4; D.stars[i * 3 + 2] = 0.2 + rnd() * 0.8; }
    const NG = 3600, gr = new Float32Array(NG), ga = new Float32Array(NG), gj = new Float32Array(NG * 2), gb = [[], [], [], []];
    for (let e = 0, i = 0; e < 90 && i < NG; e++) {
      const r = 0.035 + 1.3 * Math.pow(e / 89, 1.15), n = Math.min(NG - i, Math.round(12 + 52 * r));
      for (let q = 0; q < n; q++, i++) {
        gr[i] = r * (1 + (rnd() - 0.5) * 0.04); ga[i] = (q + rnd() * 0.6) / n * 6.2832; gj[i * 2] = (rnd() - 0.5) * 0.02; gj[i * 2 + 1] = (rnd() - 0.5) * 0.02;
        const u = rnd(); gb[r < 0.24 ? 0 : u < 0.025 ? 3 : u < 0.7 ? 1 : 2].push(i);
      }
    }
    D.gal = { gr, ga, gj, gb: gb.map(a => Uint16Array.from(a)), col: ['rgba(255,226,180,.8)', 'rgba(170,210,255,.6)', 'rgba(150,120,255,.6)', 'rgba(255,120,100,.95)'] };
    for (let i = 0; i < 1600; i++) {
      const k = i % 3, r = -Math.log(1 - rnd() * 0.98) * (k ? 0.22 : 0.16), a = rnd() * 6.283, c = Math.cos(a), s = Math.sin(a);
      let x = r * c, y = r * s * (k ? 0.45 : 1);
      if (k) { const lobe = rnd() < 0.5 ? -1 : 1, ax = k === 1 ? 0.6 : 2.2; x += lobe * 0.34; const ca = Math.cos(ax), sa = Math.sin(ax); const X = x * ca - y * sa; y = x * sa + y * ca; x = X; }
      D.cloud[i * 3] = x; D.cloud[i * 3 + 1] = y; D.cloud[i * 3 + 2] = k;
    }
    for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = 0.075 * Math.sqrt((i + 0.5) / 14); D.nuc.push([Math.cos(a) * rr, Math.sin(a) * rr, i % 2]); }
    D.cells = lattice(EX.rng(5), 0.3, -3.3, -3.3, 3.3, 3.3, 0.55);
    D.areole = new Path2D(); lattice(EX.rng(9), 0.075, -1.1, -0.6, 1.1, 0.6, 0.6).forEach(c => polyPath(D.areole, c, 1));
    return D;
  }

  function leafPaths() {
    const wf = s => 0.47 * Math.pow(Math.sin(Math.PI * Math.min(1, s)), 0.8) * (1 - 0.22 * s);
    const out = new Path2D(), veins = new Path2D(), N = 90;
    for (let i = 0; i <= N; i++) { const s = i / N, w = wf(s) * (1 + 0.025 * Math.sin(s * 70)); if (i) out.lineTo(-1 + 2 * s, -w); else out.moveTo(-1, 0); }
    for (let i = N; i >= 0; i--) { const s = i / N, w = wf(s) * (1 + 0.025 * Math.sin(s * 70 + 1)); out.lineTo(-1 + 2 * s, w); }
    out.closePath();
    for (let k = 0; k < 9; k++) for (let sd = -1; sd <= 1; sd += 2) {
      const s0 = 0.08 + k * 0.095, s1 = Math.min(0.97, s0 + 0.14), x0 = -1 + 2 * s0, x1 = -1 + 2 * s1;
      veins.moveTo(x0, 0); veins.quadraticCurveTo((x0 + x1) / 2 - 0.04, sd * wf(s0 + 0.05) * 0.5, x1, sd * wf(s1) * 0.9);
    }
    return { out, veins };
  }

  function planetTex(th) {
    const N = 320, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')), im = c.createImageData(N, N), d = im.data;
    const A = P10.A, c0 = sphereH(A[0] / 0.9, A[1] / 0.9), la = Math.atan2(-A[1], -A[0]) - th;
    const lx = Math.cos(la) * 0.8, ly = Math.sin(la) * 0.8, lz = 0.6;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const nx = (x + 0.5) / N * 2 - 1, ny = (y + 0.5) / N * 2 - 1, r2 = nx * nx + ny * ny; if (r2 > 1) continue;
      const nz = Math.sqrt(1 - r2), h = sphereH(nx, ny) - c0, lam = Math.max(0, nx * lx + ny * ly + nz * lz), sh = 0.07 + 0.93 * lam, k = (y * N + x) * 4;
      let col = h < 0 ? [EX.lerp(40, 12, EX.clamp01(-h / 0.12)), EX.lerp(120, 34, EX.clamp01(-h / 0.12)), EX.lerp(160, 70, EX.clamp01(-h / 0.12))] : h < 0.06 ? [70, 128, 78] : h < 0.13 ? [150, 150, 92] : [214, 196, 160];
      if (h < 0) { const sp = Math.pow(lam, 30) * 90; col = col.map(v => v + sp); }
      d[k] = col[0] * sh; d[k + 1] = col[1] * sh; d[k + 2] = col[2] * sh; d[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    return { cv, c0, lx, ly };
  }

  function cloudTex() {
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')), im = c.createImageData(N, N), d = im.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const nx = x / N * 2 - 1, ny = y / N * 2 - 1, v = fbm3(nx * 3 + 40, ny * 6, 2, 4), a = sm(0.02, 0.16, v) * 200, k = (y * N + x) * 4;
      d[k] = 245; d[k + 1] = 242; d[k + 2] = 236; d[k + 3] = a;
    }
    c.putImageData(im, 0, 0);
    return cv;
  }

  function drawStars(g, o, al) {
    const s = o.D.stars, sz = Math.max(o.u * 1.4, 0.004);
    g.fillStyle = `rgba(244,239,230,${al})`;
    for (let i = 0; i < 260; i++) { const x = s[i * 3], y = s[i * 3 + 1]; if (Math.abs(x - o.X[0]) > o.vr || Math.abs(y - o.X[1]) > o.vr) continue; const k = sz * s[i * 3 + 2] * 1.6; g.fillRect(x - k / 2, y - k / 2, k, k); }
  }

  function lvGalaxy(g, o) {
    bgDisc(g, o, '16,11,34', '5,4,10'); drawStars(g, o, 0.6);
    const G = o.D.gal, t = o.t; g.globalCompositeOperation = 'lighter';
    const cg = g.createRadialGradient(0, 0, 0, 0, 0, 0.5); cg.addColorStop(0, 'rgba(255,238,205,.95)'); cg.addColorStop(0.18, 'rgba(255,176,32,.4)'); cg.addColorStop(1, 'rgba(122,92,255,0)');
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, 0.5, 0, 7); g.fill();
    g.lineWidth = Math.max(o.u * 1.2, 0.003);
    for (let e = 0; e < 90; e++) {
      const r = 0.035 + 1.3 * Math.pow(e / 89, 1.15); g.strokeStyle = r < 0.3 ? 'rgba(255,200,140,.07)' : 'rgba(140,150,255,.075)';
      g.beginPath(); g.ellipse(0, 0, r, 0.7 * r, r * 2.4 + t * 0.03, 0, 7); g.stroke();
    }
    const sz = Math.max(o.u * 1.1, 0.0035);
    for (let c = 0; c < 4; c++) {
      g.fillStyle = G.col[c]; const ids = G.gb[c], m = c === 3 ? 1.6 : 1;
      for (let n = 0; n < ids.length; n++) {
        const i = ids[n], r = G.gr[i], a = G.ga[i] + t * 0.3 / (0.25 + r), ori = r * 2.4 + t * 0.03;
        const x0 = r * Math.cos(a), y0 = 0.7 * r * Math.sin(a), co = Math.cos(ori), si = Math.sin(ori);
        g.fillRect(x0 * co - y0 * si + G.gj[i * 2] * r, x0 * si + y0 * co + G.gj[i * 2 + 1] * r, sz * m, sz * m);
      }
    }
    glowDot(g, P10.A[0], P10.A[1], 0.32 / o.F, '255,176,32');
    g.globalCompositeOperation = 'source-over';
  }

  function lvSystem(g, o) {
    bgDisc(g, o, '9,8,20', '3,3,8'); drawStars(g, o, 0.45);
    const t = o.t, A = P10.A, ra = Math.hypot(A[0], A[1]), R = [0.2, ra, 0.74, 1.05, 1.5, 2.0], col = ['#b9b2a6', C.cyan, C.coral, C.amber, C.violet, '#9fd8e6'];
    g.strokeStyle = 'rgba(244,239,230,.16)'; g.lineWidth = o.u; g.beginPath();
    for (let i = 0; i < R.length; i++) { g.moveTo(R[i], 0); g.arc(0, 0, R[i], 0, 7); } g.stroke();
    g.fillStyle = 'rgba(200,190,175,.55)'; const bs = Math.max(o.u * 1.2, 0.004);
    for (let i = 0; i < 240; i++) { const a = i * 2.39996 + t * 0.12, r = 0.86 + 0.05 * Math.sin(i * 7.1); g.fillRect(Math.cos(a) * r, Math.sin(a) * r, bs, bs); }
    g.globalCompositeOperation = 'lighter'; glowDot(g, 0, 0, 0.34, '255,176,32'); g.globalCompositeOperation = 'source-over';
    ball(g, 0, 0, 0.07, '#ffd27a', 0, 0);
    for (let i = 0; i < R.length; i++) {
      const a = i === 1 ? Math.atan2(A[1], A[0]) : i * 1.7 + t * 0.35 / Math.pow(R[i], 1.5), x = Math.cos(a) * R[i], y = Math.sin(a) * R[i];
      const pr = i === 1 ? 0.9 / o.F : [0.018, 0, 0.03, 0.065, 0.04, 0.03][i];
      if (i === 3) { g.strokeStyle = 'rgba(255,214,150,.6)'; g.lineWidth = 0.008; g.beginPath(); g.ellipse(x, y, pr * 2, pr * 0.6, 0.4, 0, 7); g.stroke(); }
      ball(g, x, y, pr, col[i], -Math.cos(a), -Math.sin(a));
    }
  }

  function lvPlanet(g, o) {
    bgDisc(g, o, '7,7,16', '2,2,6'); drawStars(g, o, 0.5);
    const T = o.T, R = 0.9;
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip();
    g.drawImage(T.pl.cv, -R, -R, 2 * R, 2 * R);
    g.globalAlpha *= 0.75; g.rotate(o.t * 0.012); g.drawImage(T.cl, -R * 1.05, -R * 1.05, 2.1 * R, 2.1 * R); g.rotate(-o.t * 0.012); g.globalAlpha /= 0.75;
    const sh = g.createRadialGradient(T.pl.lx * 0.55, T.pl.ly * 0.55, 0.2, 0, 0, R * 1.2);
    sh.addColorStop(0, 'rgba(3,3,10,0)'); sh.addColorStop(0.62, 'rgba(3,3,10,0)'); sh.addColorStop(1, 'rgba(3,3,10,.92)');
    g.fillStyle = sh; g.fillRect(-R, -R, 2 * R, 2 * R); g.restore();
    const at = g.createRadialGradient(0, 0, R * 0.92, 0, 0, R * 1.12);
    at.addColorStop(0, 'rgba(43,196,230,0)'); at.addColorStop(0.35, 'rgba(110,210,255,.38)'); at.addColorStop(1, 'rgba(43,196,230,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = at; g.beginPath(); g.arc(0, 0, R * 1.12, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
  }

  function topoField(o, T) {
    const M = o.xf, F = o.F, A = P10.A, ct = Math.cos(o.th), stn = Math.sin(o.th), GW = T.GW, GH = T.GH, h = T.h;
    const det = M.a * M.d - M.b * M.c, ia = M.d / det, ib = -M.b / det, ic = -M.c / det, id = M.a / det;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const sx = i * W / (GW - 1) - M.e, sy = j * H / (GH - 1) - M.f, wx = ia * sx + ic * sy, wy = ib * sx + id * sy;
      const px = A[0] + (ct * wx - stn * wy) / F, py = A[1] + (stn * wx + ct * wy) / F;
      let v = sphereH(px / 0.9, py / 0.9) - o.T.pl.c0 + fbm3(wx * 1.3 + 3, wy * 1.3, 7, 3) * 0.16 + fbm3(wx * 5, wy * 5, 1, 2) * 0.035;
      const dx = wx - A[0], dy = wy - A[1]; v = Math.max(v, 0.045 - 3.5 * (dx * dx + dy * dy));
      h[j * GW + i] = v;
    }
  }

  const TOPO_LAND = [[58, 112, 70], [86, 138, 80], [132, 156, 92], [180, 168, 108], [206, 160, 112], [232, 214, 186], [246, 240, 228]];

  function topoImage(o, T) {
    const GW = T.GW, GH = T.GH, h = T.h, d = T.im.data, sp = (W / (GW - 1)) / o.xf.S;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const k = j * GW + i, v = h[k], hx = h[j * GW + Math.min(GW - 1, i + 1)] - h[j * GW + Math.max(0, i - 1)], hy = h[Math.min(GH - 1, j + 1) * GW + i] - h[Math.max(0, j - 1) * GW + i];
      let r, gg, b;
      if (v < 0) { const q = EX.clamp01(-v / 0.12); r = EX.lerp(52, 10, q); gg = EX.lerp(150, 34, q); b = EX.lerp(178, 66, q); }
      else { const c = TOPO_LAND[Math.min(6, Math.floor(v / 0.03))]; const s = EX.clamp01(0.8 - (hx + hy) / sp * 0.08); r = c[0] * s; gg = c[1] * s; b = c[2] * s; }
      d[k * 4] = r; d[k * 4 + 1] = gg; d[k * 4 + 2] = b; d[k * 4 + 3] = 255;
    }
    T.c.putImageData(T.im, 0, 0);
  }

  function topoLines(T) {
    const GW = T.GW, GH = T.GH, h = T.h, sx = W / (GW - 1), sy = H / (GH - 1), STEP = 0.03, P = [new Path2D(), new Path2D(), new Path2D()];
    const cut = (a, b, lv) => (lv - a) / (b - a);
    for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) {
      const a = h[j * GW + i], b = h[j * GW + i + 1], c = h[(j + 1) * GW + i + 1], d = h[(j + 1) * GW + i];
      const lo = Math.ceil(Math.min(a, b, c, d) / STEP), hi = Math.min(lo + 6, Math.floor(Math.max(a, b, c, d) / STEP));
      for (let n = lo; n <= hi; n++) {
        const lv = n * STEP, pts = [];
        if ((a < lv) !== (b < lv)) pts.push(i + cut(a, b, lv), j);
        if ((b < lv) !== (c < lv)) pts.push(i + 1, j + cut(b, c, lv));
        if ((d < lv) !== (c < lv)) pts.push(i + cut(d, c, lv), j + 1);
        if ((a < lv) !== (d < lv)) pts.push(i, j + cut(a, d, lv));
        const p = P[n === 0 ? 2 : n % 4 === 0 ? 1 : 0];
        for (let q = 0; q + 3 < pts.length; q += 4) { p.moveTo(pts[q] * sx, pts[q + 1] * sy); p.lineTo(pts[q + 2] * sx, pts[q + 3] * sy); }
      }
    }
    return P;
  }

  function lvCoast(g, o) {
    const T = o.T.topo; topoField(o, T); topoImage(o, T); const P = topoLines(T);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (o.next) { g.beginPath(); g.arc(W / 2, H / 2, 2.9 * o.xf.S, 0, 7); g.clip(); }
    g.imageSmoothingEnabled = true; g.drawImage(T.cv, 0, 0, W, H);
    g.lineWidth = 0.9; g.strokeStyle = 'rgba(20,24,30,.36)'; g.stroke(P[0]);
    g.lineWidth = 1.3; g.strokeStyle = 'rgba(20,24,30,.45)'; g.stroke(P[1]);
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(244,239,230,.85)'; g.stroke(P[2]);
    g.restore();
  }

  function lvLeaf(g, o) {
    bgDisc(g, o, '22,38,26', '7,13,9');
    const Lf = o.T.leaf, t = o.t;
    g.save(); g.translate(0.03, 0.05); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(Lf.out); g.restore();
    const lg = g.createLinearGradient(-1, -0.4, 1, 0.4); lg.addColorStop(0, '#2a6a3e'); lg.addColorStop(0.5, '#5cb56a'); lg.addColorStop(1, '#3b8c50');
    g.fillStyle = lg; g.fill(Lf.out);
    g.save(); g.clip(Lf.out);
    g.lineWidth = 0.0045; g.strokeStyle = 'rgba(200,245,180,.22)'; g.stroke(o.D.areole);
    g.lineWidth = 0.014; g.strokeStyle = 'rgba(215,248,195,.5)'; g.stroke(Lf.veins);
    g.lineWidth = 0.03; g.strokeStyle = 'rgba(230,252,210,.62)'; g.beginPath(); g.moveTo(-1.05, 0); g.quadraticCurveTo(0, 0.02, 1, 0); g.stroke();
    const sx = -1.6 + mod(t * 0.18, 3.2), sh = g.createLinearGradient(sx - 0.3, -0.5, sx + 0.3, 0.5);
    sh.addColorStop(0, 'rgba(255,240,200,0)'); sh.addColorStop(0.5, 'rgba(255,240,200,.16)'); sh.addColorStop(1, 'rgba(255,240,200,0)');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = sh; g.fillRect(-1.1, -0.6, 2.2, 1.2); g.restore();
    g.strokeStyle = 'rgba(215,248,195,.55)'; g.lineWidth = Math.max(o.u, 0.004); g.stroke(Lf.out);
    g.lineWidth = 0.035; g.strokeStyle = '#3a7a48'; g.beginPath(); g.moveTo(-1, 0); g.quadraticCurveTo(-1.25, 0.02, -1.5, 0.16); g.stroke();
  }

  function lvCells(g, o) {
    bgDisc(g, o, '120,176,118', '70,116,74');
    const cells = o.D.cells, t = o.t, B = [new Path2D(), new Path2D(), new Path2D()], chl = new Path2D(), nuc = new Path2D(), lim = o.vr + 0.3;
    for (let n = 0; n < cells.length; n++) {
      const c = cells[n]; if (Math.abs(c.x - o.X[0]) > lim || Math.abs(c.y - o.X[1]) > lim) continue;
      polyPath(B[Math.floor(c.h * 3)], c, 0.9);
      for (let q = 0; q < 6; q++) {
        const a = c.a0 + q * 1.047 + t * 0.3 * c.dir, x = c.x + Math.cos(a) * 0.085, y = c.y + Math.sin(a) * 0.085;
        chl.moveTo(x + 0.03, y); chl.ellipse(x, y, 0.03, 0.019, a + 1.57, 0, 7);
      }
      const nx = c.x + Math.cos(c.a0) * 0.03, ny = c.y + Math.sin(c.a0) * 0.03; nuc.moveTo(nx + 0.045, ny); nuc.arc(nx, ny, 0.045, 0, 7);
    }
    const fills = ['#1d4a2e', '#24563a', '#193f29'];
    for (let k = 0; k < 3; k++) { g.fillStyle = fills[k]; g.fill(B[k]); }
    g.fillStyle = '#5fd38d'; g.fill(chl); g.fillStyle = 'rgba(122,92,255,.75)'; g.fill(nuc);
    g.globalCompositeOperation = 'lighter'; glowDot(g, P10.A[0], P10.A[1], 0.25 / o.F, '43,196,230'); g.globalCompositeOperation = 'source-over';
  }

  function lvAtom(g, o) {
    bgDisc(g, o, '14,11,30', '4,3,10');
    const cl = o.D.cloud, t = o.t, sz = Math.max(o.u * 1.5, 0.006);
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) {
      g.fillStyle = k ? 'rgba(122,92,255,.55)' : 'rgba(43,196,230,.5)';
      for (let i = k; i < 1600; i += 2) { const j = (i + Math.floor(t * 9) * 37) % 1600; g.fillRect(cl[j * 3] + Math.sin(t * 3 + i) * 0.01, cl[j * 3 + 1] + Math.cos(t * 2.7 + i * 1.3) * 0.01, sz, sz); }
    }
    g.lineWidth = Math.max(o.u, 0.003); g.strokeStyle = 'rgba(244,239,230,.22)';
    for (let k = 0; k < 3; k++) {
      const ro = k * 1.047 + t * 0.05, a = t * (1.3 + k * 0.4) + k * 2;
      g.beginPath(); g.ellipse(0, 0, 0.95, 0.3, ro, 0, 7); g.stroke();
      const ex = Math.cos(a) * 0.95, ey = Math.sin(a) * 0.3;
      glowDot(g, ex * Math.cos(ro) - ey * Math.sin(ro), ex * Math.sin(ro) + ey * Math.cos(ro), 0.05, '43,196,230');
    }
    glowDot(g, 0, 0, 0.3, '255,90,54');
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 14; i++) { const n = o.D.nuc[i]; ball(g, n[0] + Math.sin(t * 9 + i) * 0.003, n[1] + Math.cos(t * 8 + i * 2) * 0.003, 0.042, n[2] ? '#f0e4cc' : C.coral, -0.5, -0.6); }
    g.globalCompositeOperation = 'lighter'; glowDot(g, P10.A[0], P10.A[1], 0.6 / o.F, '150,190,255'); g.globalCompositeOperation = 'source-over';
  }

  const P10_LV = [lvGalaxy, lvSystem, lvPlanet, lvCoast, lvLeaf, lvCells, lvAtom];

  function p10Ring(g, o, f) {
    const al = sm(0.04, 0.2, f) * (1 - sm(0.42, 0.72, f)); if (al < 0.01) return null;
    const A = P10.A, r = 1.5 / o.F, sw = EX.ease.out(sm(0.04, 0.24, f)) * 6.283, ro = o.t * 0.4;
    g.globalAlpha = al; g.strokeStyle = C.cream; g.lineWidth = 1.2 * o.u; g.beginPath(); g.arc(A[0], A[1], r, ro, ro + sw); g.stroke();
    g.beginPath(); for (let q = 0; q < 4; q++) { const a = ro + q * 1.5708; g.moveTo(A[0] + Math.cos(a) * r, A[1] + Math.sin(a) * r); g.lineTo(A[0] + Math.cos(a) * (r + 6 * o.u), A[1] + Math.sin(a) * (r + 6 * o.u)); } g.stroke();
    g.globalAlpha = 1;
    const M = o.xf; return [M.a * A[0] + M.c * A[1] + M.e + r * M.S * 0.72, M.b * A[0] + M.d * A[1] + M.f - r * M.S * 0.72, al];
  }

  function p10Level(g, st, k, f, j, al) {
    const F = st.F, th = st.th, xf = p10Xf(F, th, st.X, f - j);
    const o = { u: 1 / xf.S, vr: 380 / xf.S, X: st.X, t: st.t, F, th, xf, D: st.D, T: st.T, next: j === 1 };
    g.globalAlpha = al; g.setTransform(xf.a, xf.b, xf.c, xf.d, xf.e, xf.f);
    P10_LV[mod(k, P10.LV)](g, o);
    g.globalAlpha = 1;
    const ring = j === 0 ? p10Ring(g, o, f) : null;
    g.setTransform(1, 0, 0, 1, 0, 0);
    return ring;
  }

  function p10Name(g, Z) {
    const Zl = Z + 0.29, li = mod(Math.floor(Zl), P10.LV), age = Zl - Math.floor(Zl), nm = P10.name[li];
    const out = sm(0.86, 0.98, age), x0 = 28;
    g.globalAlpha = sm(0.02, 0.1, age) * (1 - out);
    label(g, `LEVEL 0${li + 1} / 07`, x0, H - 82, 10, 'rgba(244,239,230,.6)', 3);
    g.fillStyle = C.coral; g.fillRect(x0, H - 73, 150 * EX.ease.out(sm(0.03, 0.2, age)) * (1 - out), 1.5);
    g.font = `600 30px ${FONT}`; let x = x0;
    for (let i = 0; i < nm.length; i++) {
      const p = sm(0.04 + i * 0.012, 0.13 + i * 0.012, age), q = sm(0.86 + i * 0.006, 0.95 + i * 0.006, age);
      g.globalAlpha = p * (1 - q); g.fillStyle = C.cream; g.fillText(nm[i], x, H - 42 + (1 - EX.ease.back(p)) * 16 - q * 14); x += g.measureText(nm[i]).width;
    }
    g.globalAlpha = sm(0.1, 0.2, age) * (1 - out);
    label(g, P10.cap[li], x0, H - 22, 12, 'rgba(244,239,230,.72)', 1);
    g.globalAlpha = 1;
  }

  function p10Ladder(g, Z) {
    const k = Math.floor(Z), f = Z - k, E = EX.lerp(P10.E[mod(k, 7)], P10.E[mod(k + 1, 7)], f), y = e => 52 + (21 - e) / 31 * 250, x = W - 26;
    g.strokeStyle = 'rgba(244,239,230,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y(21)); g.lineTo(x, y(-10));
    for (let e = 21; e >= -10; e--) { g.moveTo(x, y(e)); g.lineTo(x - (e % 5 === 0 ? 7 : 3), y(e)); } g.stroke();
    for (let i = 0; i < 7; i++) { const near = 1 - EX.clamp01(Math.abs(E - P10.E[i]) / 6); label(g, P10.name[i].toUpperCase(), x - 12, y(P10.E[i]) + 3, 8, `rgba(244,239,230,${0.18 + 0.6 * near})`, 1.5, 'right'); }
    g.fillStyle = C.coral; g.beginPath(); g.moveTo(x + 2, y(E)); g.lineTo(x + 9, y(E) - 4); g.lineTo(x + 9, y(E) + 4); g.fill();
    g.font = `600 22px ${FONT}`; g.fillStyle = C.cream; g.fillText('10', 28, 44);
    const sgn = E < 0 ? '−' : '';
    label(g, sgn + Math.abs(E).toFixed(1), 54, 32, 13, C.amber, 0.5);
    label(g, 'm', 28 + 26 + g.measureText(sgn + Math.abs(E).toFixed(1)).width + 6, 44, 14, 'rgba(244,239,230,.7)', 0);
  }

  function p10Warp(x) { return x - (0.55 / 6.2832) * (Math.sin(6.2832 * (x - 0.15)) - Math.sin(-6.2832 * 0.15)); }

  EX.add({
    cat: 'combo', id: 'combo-worlds-powers', title: 'Powers of ten, on a loop', aka: 'cosmic zoom, scale of the universe, nested zoom, Droste zoom through worlds, from galaxy to atom',
    tool: 'Canvas 2D (one fixed-point exponential zoom over seven nested generated levels, turning-ellipse galaxy, marching squares contours, kinetic labels)', runs: 'CPU',
    notice: 'One continuous camera move falls from a galaxy through a star system, a planet, a coastline, a leaf and its cells into an atom, whose electron opens into the galaxy again. Every level is generated in code and each one is nested inside the one before with the Droste fixed-point formula, so the zoom never cuts; the galaxy is built from turning ellipses and the coastline is a live marching squares contour map that continues the planet texture. The labels, the exponent counter and the scale ladder are all driven by the zoom position, so dragging sideways plays them forward and backward.',
    use: 'science and education openers, "zoom in on the detail" brand stories, data scale explainers, endless ambient loops',
    mix: ['mg2-droste', 'w4galaxy-ellipse-spiral', 'a2-topo'],
    params: [
      { key: 'speed', label: 'Zoom speed', min: 0.05, max: 0.6, step: 0.01, value: 0.2, unit: ' levels/s' },
      { key: 'depth', label: 'Zoom per level', min: 5, max: 16, step: 0.5, value: 9, unit: 'x' },
      { key: 'spin', label: 'Turn per level', min: 0, max: 90, step: 1, value: 28, unit: '°' },
    ],
    prompt: 'A seamless powers-of-ten zoom loop, all generated in code: galaxy (3,600 stars on 90 turning ellipses), star system, planet with noise continents and clouds, a coastline as a marching squares contour map with hypsometric tints, a leaf with veins, its cells with drifting chloroplasts, and an atom whose electron opens into the galaxy again. Nest every level inside the previous one with the Droste fixed-point formula, {depth} zoom and {spin} turn per level, {speed}, eased so each level holds a moment. Kinetic labels: level name letters stagger up with a back ease, a 10^n m exponent counter and a scale ladder that track the zoom. Drag sideways to scrub.',
    setup(stage, L) {
      const g = stage.getContext('2d'), D = p10Data();
      const T = { pl: planetTex(28 * Math.PI / 180), cl: cloudTex(), leaf: leafPaths(), topo: null };
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 72; const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
      T.topo = { GW: 128, GH: 72, h: new Float32Array(128 * 72), cv, c, im: c.createImageData(128, 72) };
      const vg = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 380); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
      const st = { p: 0.12, uz: 0, vz: 0, t: 0, F: 9, th: 0, X: [0, 0], D, T };
      const ptr = pointer(stage, { move: s => { if (s.down) { st.uz += s.dx / 170; st.vz = s.dx / 170 * 60; } } });
      return (t, dt) => {
        st.p += dt * L.p.speed; if (!ptr.down) { st.uz += st.vz * dt; st.vz *= Math.exp(-dt * 3); }
        const zr = st.p + st.uz, k0 = Math.floor(zr), Z = k0 + p10Warp(zr - k0), k = Math.floor(Z), f = Z - k;
        st.t = t; st.F = L.p.depth; st.th = L.p.spin * Math.PI / 180; st.X = p10Fixed(st.F, st.th);
        g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050409'; g.fillRect(0, 0, W, H);
        const ring = p10Level(g, st, k, f, 0, 1), a1 = sm(0.5, 0.92, f);
        if (a1 > 0.01) p10Level(g, st, k + 1, f, 1, a1);
        g.fillStyle = vg; g.fillRect(0, 0, W, H);
        if (ring) { g.globalAlpha = ring[2]; g.strokeStyle = 'rgba(244,239,230,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(ring[0], ring[1]); g.lineTo(ring[0] + 16, ring[1] - 16); g.lineTo(ring[0] + 30, ring[1] - 16); g.stroke(); label(g, P10.name[mod(k + 1, 7)].toUpperCase(), ring[0] + 34, ring[1] - 12, 9, C.cream, 2); g.globalAlpha = 1; }
        p10Ladder(g, Z); p10Name(g, Z);
      };
    },
  });

  const ATT = [
    { name: 'Dadras attractor', eq: "x' = y − 3x + 2.7yz    y' = 1.7y − xz + z    z' = 2xy − 9z", h: 0.004, sub: 2, s: [1.1, 2.1, -2], ax: [0, 1, 2],
      f: (x, y, z, o) => { o[0] = y - 3 * x + 2.7 * y * z; o[1] = 1.7 * y - x * z + z; o[2] = 2 * x * y - 9 * z; } },
    { name: 'Sprott attractor', eq: "x' = y + 2.07xy + xz    y' = 1 − 1.79x² + yz    z' = x − x² − y²", h: 0.006, sub: 2, s: [0.63, 0.47, -0.54], ax: [0, 2, 1],
      f: (x, y, z, o) => { o[0] = y + 2.07 * x * y + x * z; o[1] = 1 - 1.79 * x * x + y * z; o[2] = x - x * x - y * y; } },
    { name: 'Chen attractor', eq: "x' = 35(y − x)    y' = −7x − xz + 28y    z' = xy − 3z", h: 0.001, sub: 2, s: [-0.1, 0.5, -0.6], ax: [0, 2, 1],
      f: (x, y, z, o) => { o[0] = 35 * (y - x); o[1] = -7 * x - x * z + 28 * y; o[2] = x * y - 3 * z; } },
  ];
  const TW = 512, TH = 256, M = TW * TH, NP = 60000, HOLD = 13, MORPH = 3;

  function trajectory(a) {
    let x = a.s[0], y = a.s[1], z = a.s[2]; const h = a.h, k1 = [0, 0, 0], k2 = [0, 0, 0], k3 = [0, 0, 0], k4 = [0, 0, 0];
    const step = () => {
      a.f(x, y, z, k1); a.f(x + k1[0] * h / 2, y + k1[1] * h / 2, z + k1[2] * h / 2, k2); a.f(x + k2[0] * h / 2, y + k2[1] * h / 2, z + k2[2] * h / 2, k3); a.f(x + k3[0] * h, y + k3[1] * h, z + k3[2] * h, k4);
      x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); z += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    };
    for (let i = 0; i < 3000; i++) step();
    const d = new Float32Array(M * 4), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < M; i++) {
      for (let s = 0; s < a.sub; s++) step();
      const v = [x, y, z]; for (let c = 0; c < 3; c++) { const q = v[a.ax[c]]; d[i * 4 + c] = q; mn[c] = Math.min(mn[c], q); mx[c] = Math.max(mx[c], q); }
    }
    const ce = [0, 1, 2].map(c => (mn[c] + mx[c]) / 2), sc = 1.05 / Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) * 2;
    let sum = 0;
    for (let i = 0; i < M; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = (d[i * 4 + c] - ce[c]) * sc; if (i) { const j = i * 4, p = j - 4; d[j + 3] = Math.hypot(d[j] - d[p], d[j + 1] - d[p + 1], d[j + 2] - d[p + 2]); sum += d[j + 3]; } }
    const mean = sum / (M - 1);
    for (let i = 0; i < M; i++) d[i * 4 + 3] = EX.clamp01(d[i * 4 + 3] / (2.2 * mean));
    d[3] = d[7];
    return d;
  }

  const PCG = 'uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;} float rnd(uint i){return float(pcg(i))/4294967295.;}';
  function pcg(v) { const s = (Math.imul(v, 747796405) + 2891336453) >>> 0; const w = Math.imul(((s >>> ((s >>> 28) + 4)) ^ s) >>> 0, 277803737) >>> 0; return (((w >>> 22) ^ w) >>> 0) / 4294967295; }

  const BOKEH_VS = `#version 300 es
    precision highp float; precision highp sampler2D;
    uniform sampler2D uA,uB; uniform float uFlow,uMorph,uAp,uFocus,uTanH,uAsp,uMaxS,uSpark,uResY; uniform vec3 uEye,uRt,uUp,uFw;
    out vec3 vC; out float vS;
    ${PCG}
    vec4 tf(sampler2D s,float i){float a=floor(i),f=i-a;int i0=int(mod(a,${M}.)),i1=int(mod(a+1.,${M}.));return mix(texelFetch(s,ivec2(i0&${TW - 1},i0>>9),0),texelFetch(s,ivec2(i1&${TW - 1},i1>>9),0),f);}
    void main(){uint id=uint(gl_VertexID);float r1=rnd(id*3u),r2=rnd(id*3u+1u),r3=rnd(id*3u+2u);
      float idx=float(gl_VertexID)*${(M / NP).toFixed(5)}+r1*2.+uFlow*(.7+.6*r2);
      vec4 a=tf(uA,idx),b=tf(uB,idx);float m=clamp(uMorph*1.5-r3*.5,0.,1.);m=m*m*(3.-2.*m);
      vec3 p=mix(a.xyz,b.xyz,m)+(vec3(r1,r2,r3)-.5)*.01;p.y+=sin(m*3.14159)*(r1-.5)*.6;
      float spd=mix(a.w,b.w,m);vec3 q=p-uEye;float z=dot(q,uFw);
      if(z<.05){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vC=vec3(0.);vS=1.;return;}
      gl_Position=vec4(dot(q,uRt)/(uAsp*uTanH*z),dot(q,uUp)/(uTanH*z),0.,1.);
      float coc=uAp*abs(z-uFocus)/z/(2.*uFocus*uTanH)*uResY;float sz=clamp(1.6+coc,1.6,uMaxS);gl_PointSize=sz;
      float sp=step(1.-uSpark,r2);
      vec3 col=spd<.5?mix(vec3(.48,.36,1.),vec3(1.,.35,.21),spd*2.):mix(vec3(1.,.35,.21),vec3(1.,.72,.2),spd*2.-1.);
      col=mix(col,vec3(1.,.94,.86),sp*.55);
      vC=col*(.075+sp*3.)*(2.56/(sz*sz));vS=sz;}`;

  const BOKEH_FS = `#version 300 es
    precision highp float; in vec3 vC; in float vS; out vec4 o;
    void main(){vec2 p=gl_PointCoord*2.-1.;float a;float hx=0.;
      if(vS<3.){a=exp(-dot(p,p)*2.5);}
      else{vec2 q=abs(mat2(.966,-.259,.259,.966)*p);hx=max(q.x*.866+q.y*.5,q.y);float e=2.5/vS;a=1.-smoothstep(.9-e,.9,hx);a*=1.+.6*smoothstep(.5,.88,hx);}
      if(a<.003)discard;vec3 c=vC*a;c.r*=1.+.3*smoothstep(.6,.9,hx);c.b*=1.+.25*(1.-smoothstep(0.,.55,hx));o=vec4(c,1.);}`;

  const BOKEH_COMP = `uniform sampler2D uA; uniform float uExp;
    void main(){vec3 c=texture(uA,vUv).rgb*uExp;float l=dot(c,vec3(.3,.5,.2));c=min(c*(1.-exp(-l))/max(l,1e-4),vec3(1.));vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
      vec3 bg=mix(vec3(.03,.026,.05),vec3(.09,.055,.12),exp(-dot(p,p)*2.6));bg*=1.-.3*length(p);
      c=bg+c*(1.-bg);c+=(hash21(vUv*uRes+fract(uT)*61.)-.5)*.018;o=vec4(c,1.);}`;

  function progVF(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([ty, src]) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }

  function floatTex(gl, data) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, TH, 0, gl.RGBA, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return tex;
  }

  function camBasis(yaw, pitch, dist) {
    const cp = Math.cos(pitch), eye = [dist * cp * Math.sin(yaw), dist * Math.sin(pitch), dist * cp * Math.cos(yaw)];
    const fw = eye.map(v => -v / dist), rl = Math.hypot(fw[2], fw[0]), rt = [-fw[2] / rl, 0, fw[0] / rl];
    const up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
    return { eye, fw, rt, up };
  }

  function bokehPick(st, x, y) {
    const cam = st.cam, ta = st.data[st.ia], tb = st.data[st.ib], m = st.morph, sx = (x / W) * 2 - 1, sy = 1 - (y / H) * 2;
    let best = 1e9, bz = st.dist;
    for (let i = 0; i < NP; i++) {
      const r1 = pcg(i * 3), r2 = pcg(i * 3 + 1), r3 = pcg(i * 3 + 2), idx = i * (M / NP) + r1 * 2 + st.flow * (0.7 + 0.6 * r2), j = (Math.floor(idx) % M) * 4;
      let mm = EX.clamp01(m * 1.5 - r3 * 0.5); mm = mm * mm * (3 - 2 * mm);
      const p = [EX.lerp(ta[j], tb[j], mm) - cam.eye[0], EX.lerp(ta[j + 1], tb[j + 1], mm) - cam.eye[1], EX.lerp(ta[j + 2], tb[j + 2], mm) - cam.eye[2]];
      const z = p[0] * cam.fw[0] + p[1] * cam.fw[1] + p[2] * cam.fw[2]; if (z < 0.05) continue;
      const px = (p[0] * cam.rt[0] + p[2] * cam.rt[2]) / (W / H * st.tanH * z) - sx, py = (p[0] * cam.up[0] + p[1] * cam.up[1] + p[2] * cam.up[2]) / (st.tanH * z) - sy;
      const dd = px * px * 1.8 + py * py + z * 0.0004; if (dd < best) { best = dd; bz = z; }
    }
    return best < 0.004 ? bz : st.dist;
  }

  function bokehFocus(st, t) {
    const x = mod(t, 9), near = st.dist - 0.62, far = st.dist + 0.5;
    const auto = x < 3.6 ? near : x < 4.6 ? EX.lerp(near, far, EX.ease.inOut(x - 3.6)) : x < 8 ? far : EX.lerp(far, near, EX.ease.inOut(x - 8));
    if (st.tap < 0) return auto;
    const user = EX.lerp(st.f0, st.f1, EX.ease.inOut(sm(st.tap, st.tap + 0.7, t))), w = 1 - sm(st.tap + 7, st.tap + 8.5, t);
    return EX.lerp(auto, user, w);
  }

  function bokehDraw(gl, P, st, L, acc) {
    const cam = st.cam, u = P.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st.tex[st.ia]); gl.uniform1i(u.uA, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, st.tex[st.ib]); gl.uniform1i(u.uB, 1);
    gl.uniform1f(u.uFlow, st.flow); gl.uniform1f(u.uMorph, st.morph); gl.uniform1f(u.uAp, 0.2 / L.p.fstop); gl.uniform1f(u.uFocus, st.focus);
    gl.uniform1f(u.uTanH, st.tanH); gl.uniform1f(u.uAsp, W / H); gl.uniform1f(u.uMaxS, st.pmax); gl.uniform1f(u.uSpark, L.p.spark); gl.uniform1f(u.uResY, H);
    gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uRt, cam.rt); gl.uniform3fv(u.uUp, cam.up); gl.uniform3fv(u.uFw, cam.fw);
    gl.bindVertexArray(EX.G.vao); gl.drawArrays(gl.POINTS, 0, NP);
    gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
  }

  function bokehHud(g, st, L, t) {
    const a = ATT[st.ia], b = ATT[st.ib], mf = sm(0.2, 0.8, st.morph);
    g.globalAlpha = 1 - mf; label(g, a.name.toUpperCase(), 24, 34, 13, C.cream, 3); label(g, a.eq, 24, 52, 10, 'rgba(244,239,230,.5)', 0.5);
    g.globalAlpha = mf; label(g, b.name.toUpperCase(), 24, 34, 13, C.cream, 3); label(g, b.eq, 24, 52, 10, 'rgba(244,239,230,.5)', 0.5);
    g.globalAlpha = 1;
    const y = H - 24, x0 = 24, x1 = 204, fx = x0 + (x1 - x0) * EX.clamp01((st.focus - st.dist + 1.1) / 2.2);
    label(g, `50 mm   f/${L.p.fstop.toFixed(1)}   FOCUS ${st.focus.toFixed(2)} M`, x0, y - 14, 10, 'rgba(244,239,230,.8)', 1.5);
    g.strokeStyle = 'rgba(244,239,230,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y);
    for (let i = 0; i <= 10; i++) { const x = x0 + (x1 - x0) * i / 10; g.moveTo(x, y); g.lineTo(x, y + (i % 5 ? 3 : 6)); } g.stroke();
    g.fillStyle = C.amber; g.fillRect(fx - 1, y - 6, 2, 12);
    label(g, 'DRAG TO ORBIT   TAP TO FOCUS', W - 24, H - 24, 9, 'rgba(244,239,230,.42)', 2, 'right');
    if (st.tap < 0) return;
    const k = t - st.tap, al = 1 - sm(1.6, 2.4, k); if (al <= 0) return;
    const s = 30 - 12 * EX.ease.back(EX.clamp01(k / 0.45)), rx = st.tx, ry = st.ty;
    g.globalAlpha = al; g.strokeStyle = k < 0.7 ? C.cream : C.amber; g.lineWidth = 1.5; g.beginPath();
    for (let q = 0; q < 4; q++) { const sx = q % 2 ? 1 : -1, sy = q < 2 ? -1 : 1; g.moveTo(rx + sx * s, ry + sy * (s - 7)); g.lineTo(rx + sx * s, ry + sy * s); g.lineTo(rx + sx * (s - 7), ry + sy * s); }
    g.stroke(); g.globalAlpha = 1;
  }

  EX.add({
    cat: 'combo', id: 'combo-worlds-bokeh', title: 'Orbit and rack focus around a chaos sculpture', aka: 'particle depth of field, bokeh particles, strange attractor sculpture, tap to focus, focus pull',
    tool: 'WebGL2 (60,000 points built in the vertex shader from float trajectory textures, thin-lens circle of confusion, hexagonal bokeh sprites, additive float buffer) + Canvas 2D camera HUD', runs: 'GPU',
    notice: 'Sixty thousand points stream along a strange attractor that is integrated once in JavaScript and stored as a float texture, so the GPU only looks up where each point is now. Each point is then drawn as a hexagonal aperture whose size comes from the thin-lens circle of confusion, so the focus plane slides through the sculpture like a real rack focus and bright sparks bloom into bokeh. Drag to orbit with inertia and tap any filament to pull focus to it; every 16 s the cloud morphs into the next attractor.',
    use: 'premium tech and science backgrounds, product-launch ambience, title cards with depth, explaining depth of field',
    mix: ['s2-attractors', 't2-rackfocus', 'clip-unreal-focus'],
    params: [
      { key: 'fstop', label: 'Aperture (f-stop)', min: 1, max: 11, step: 0.1, value: 1.4 },
      { key: 'flow', label: 'Flow speed', min: 0, max: 3, step: 0.05, value: 1, unit: 'x' },
      { key: 'orbit', label: 'Auto orbit', min: 0, max: 0.6, step: 0.01, value: 0.14, unit: ' rad/s' },
      { key: 'spark', label: 'Spark share', min: 0, max: 0.15, step: 0.005, value: 0.035, dec: 3 },
    ],
    prompt: 'A strange attractor sculpture (Dadras, Sprott and Chen, morphing every 16 s with a staggered 3 s ease) made of 60,000 points streaming along an RK4 trajectory stored in a float texture (flow {flow}). Render every point as a hexagonal bokeh sprite whose size is the thin-lens circle of confusion at f/{fstop}, additive in a float buffer with exposure tone mapping; {spark} of the points are bright sparks that bloom into bokeh. The camera orbits at {orbit} with inertia when dragged, an automatic focus pull racks between the front and the back every 9 s, and a tap focuses on the filament under the pointer with a camera-style reticle. Colour by speed: violet slow, coral, amber fast. Small camera HUD in Bahnschrift.',
    setup(stage, L) {
      const g = stage.getContext('2d'), G = EX.G, gl = G.gl;
      if (!gl) { noGL(g); return () => {}; }
      const P = progVF(gl, BOKEH_VS, BOKEH_FS), comp = G.prog(BOKEH_COMP), acc = G.target(W, H, true, false);
      const data = ATT.map(trajectory), tex = data.map(d => floatTex(gl, d));
      const st = { data, tex, ia: 0, ib: 1, morph: 0, flow: 0, dist: 2.7, tanH: 0.4, focus: 3, pmax: Math.min(44, gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]), cam: null, uy: 0, vy: 0, up: 0, tap: -1, f0: 0, f1: 0, tx: 0, ty: 0, t: 0 };
      const ptr = pointer(stage, {
        move: s => { if (!s.down) return; st.uy -= s.dx * 0.008; st.vy = -s.dx * 0.008 * 60; st.up = Math.max(-0.9, Math.min(0.9, st.up + s.dy * 0.006)); },
        up: s => { if (s.moved > 6) return; st.f0 = st.focus; st.f1 = bokehPick(st, s.x, s.y); st.tap = st.t; st.tx = s.x; st.ty = s.y; },
      });
      return (t, dt) => {
        st.t = t; if (!ptr.down) { st.uy += st.vy * dt; st.vy *= Math.exp(-dt * 2.2); }
        const cyc = Math.floor(t / (HOLD + MORPH)); st.ia = cyc % 3; st.ib = (cyc + 1) % 3; st.morph = sm(HOLD, HOLD + MORPH, t - cyc * (HOLD + MORPH));
        st.flow = t * 90 * L.p.flow;
        st.cam = camBasis(t * L.p.orbit + st.uy, 0.28 + 0.14 * Math.sin(t * 0.13) + st.up, st.dist);
        st.focus = bokehFocus(st, t);
        bokehDraw(gl, P, st, L, acc);
        G.draw(comp, null, { uA: acc, uExp: 1.15, uT: t }, W, H); G.copy(g, W, H);
        bokehHud(g, st, L, t);
      };
    },
  });
})();
