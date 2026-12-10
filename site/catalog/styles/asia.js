/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for Asia: a Chinese ink wash handscroll, a Japanese woodblock print run and a South Indian kolam drawn at dawn.
(function () {
  const W = 640, H = 360, TAU = Math.PI * 2;
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const pointer = stage => {
    const p = { x: W / 2, y: H / 2, on: false };
    stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * stage.width / r.width; p.y = (e.clientY - r.top) * stage.height / r.height; p.on = true; });
    stage.addEventListener('pointerleave', () => { p.on = false; });
    return p;
  };

  const INK_FS = `
uniform float uScroll,uBuild,uMist,uPass,uMineral; uniform vec3 uPtr;
const vec3 PAPER=vec3(.902,.863,.765),INK=vec3(.102,.098,.09),AZ=vec3(.184,.373,.561),MA=vec3(.243,.502,.408),OCH=vec3(.647,.416,.271);
float ridge(float x,float s){float n=fbm(vec2(x,s)),m=fbm(vec2(x*3.1+7.,s+3.)),k=smoothstep(.3,.8,n);float sp=pow(vnoise(vec2(x*2.7,s+9.)),3.);return k*k*(.7+.5*m)+.1*m+.55*sp+.05*vnoise(vec2(x*13.,s));}
void main(){
  float asp=uRes.x/uRes.y,x=vUv.x*asp,y=vUv.y;vec2 px=vUv*uRes;
  vec2 dp=(vUv-uPtr.xy)*vec2(asp,1.);float clearP=uPtr.z*exp(-dot(dp,dp)/.035);
  float ink=0.,tint=0.,warm=0.,tb=0.;
  for(int i=0;i<4;i++){
    float f=float(i),fq=.8+.28*f,wx=x*fq-uScroll*(.22+.26*f)+f*17.3;
    float h=.55-.135*f+(.4-.06*f)*ridge(wx,f*5.+1.),d=h-y;
    float lt=clamp((uBuild-.1-f*.7)/1.1,0.,1.),sw=1.-pow(1.-lt,3.);
    float lineVis=smoothstep(1.-sw*1.06,1.04-sw*1.06,vUv.x);
    float P=clamp((uBuild-.9-f*.7)/.45,0.,uPass),wash=pow((floor(P)+1.-pow(1.-fract(P),3.))/8.,.8);
    float body=exp(-d/(.1+.04*f));
    float tx=wx*24.+d*30.*(vnoise(vec2(wx*3.,f))-.5);
    float fib=.6*vnoise(vec2(tx,d*9.+f))+.4*vnoise(vec2(tx*2.7,d*24.));
    float dens=wash*(i==0?.2*(.55+.45*body):(.3+.24*f)*body*(.5+.9*fib));
    dens*=.88+.24*vnoise(px*.7+f*31.);
    float lw=(1.+2.2*vnoise(vec2(wx*7.,f*3.)))*(.75+.3*f)/uRes.y;
    float line=(1.-smoothstep(lw*.35,lw,d))*lineVis*(.4+.2*f)*smoothstep(.05,.3,vnoise(vec2(wx*40.,f)));
    float mn=fbm(vec2(wx*.7+uT*.012*(1.+f),y*3.2-uT*.008+f*4.));
    float clr=1.-uMist*(1.-clearP)*smoothstep(.4,.66,mn+.2*(1.-body));
    float shore=smoothstep(.12,.2,y);
    float tot=clamp(max(dens,line)*clr*shore,0.,1.),cov=smoothstep(0.,1.5/uRes.y,d);
    ink=mix(ink,tot,cov);tb=mix(tb,body,cov);
    tint=mix(tint,(i==1||i==2)?uMineral*wash*clr*shore*smoothstep(.0,.5,body):0.,cov);
    warm=mix(warm,i==3?.35*wash*clr*shore*(1.-body):0.,cov);
  }
  float ry=px.y+1.5*sin(x*26.+uScroll*9.),row=floor(ry/7.);
  float rl=1.-smoothstep(.0,.16,abs(fract(ry/7.)-.5));
  float gate=smoothstep(.6,.78,vnoise(vec2(x*4.-uScroll*4.2+row*13.7+uT*.04,row)));
  ink=max(ink,rl*gate*.3*clamp((uBuild-4.)/3.,0.,1.)*smoothstep(.2,.1,y));
  float g=1.-.05*vnoise(px*.9)-.05*fbm(vUv*vec2(asp,1.)*3.+3.)-.012*sin(px.y*3.14159)-.008*sin(px.x*3.14159);
  vec2 e=min(vUv,1.-vUv);float edge=smoothstep(.0,.09,min(e.x*asp,e.y));
  vec3 col=mix(vec3(.78,.7,.55),PAPER,.55+.45*edge)*g;
  col=mix(col,mix(MA,AZ,smoothstep(.4,.85,tb)),tint*.62);
  col=mix(col,OCH,warm*.35);
  col=mix(col,INK,ink*.95*(1.-.45*tint));
  o=vec4(col,1.);}`;

  function inkNeedles(g, r, x, y) {
    g.lineWidth = 0.8; g.beginPath();
    for (let i = 0; i < 13; i++) { const a = -Math.PI * (0.06 + 0.88 * i / 12), l = 6 + r() * 4; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.8); }
    g.stroke();
  }

  function inkPine(g, r, x, y, hgt, lean) {
    const bx = t => x + lean * hgt * (0.5 * t - 0.4 * t * t), by = t => y - hgt * t;
    g.lineCap = 'round'; g.strokeStyle = 'rgba(22,21,19,.93)';
    for (let i = 0; i < 24; i++) { const a = i / 24, b = (i + 1) / 24; g.lineWidth = 5.2 - 3.8 * a; g.beginPath(); g.moveTo(bx(a), by(a)); g.lineTo(bx(b), by(b)); g.stroke(); }
    for (let i = 0; i < 6; i++) {
      const tt = 0.38 + i * 0.11, side = (i % 2 ? 1 : -1) * (i === 5 ? 0.2 : 1), len = (1.15 - tt) * hgt * 0.55 + 8;
      const x1 = bx(tt) + side * len * 0.5, y1 = by(tt) - len * 0.12 + r() * 4, x2 = bx(tt) + side * len, y2 = y1 - len * 0.1 + r() * 6;
      g.lineWidth = 1.7; g.beginPath(); g.moveTo(bx(tt), by(tt)); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      inkNeedles(g, r, x1, y1 - 1); inkNeedles(g, r, x2, y2 - 1); inkNeedles(g, r, (x1 + x2) / 2, (y1 + y2) / 2 - 2);
    }
    inkNeedles(g, r, bx(1), by(1));
  }

  function inkHut(g, x, y) {
    g.fillStyle = 'rgba(22,21,19,.8)'; g.beginPath(); g.moveTo(x - 13, y - 9); g.lineTo(x, y - 19); g.lineTo(x + 13, y - 9); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(22,21,19,.85)'; g.lineWidth = 1.1; g.beginPath();
    g.moveTo(x - 9, y - 9); g.lineTo(x - 9, y); g.moveTo(x + 9, y - 9); g.lineTo(x + 9, y); g.moveTo(x - 11, y); g.lineTo(x + 11, y); g.stroke();
  }

  function inkRock(g, r, cx, w, hgt, FH) {
    const sd = r() * 50, x0 = cx - w / 2;
    const top = x => { const u = EX.clamp01((x - x0) / w); return FH - hgt * Math.pow(Math.sin(Math.PI * u), 0.6) * (0.55 + 0.7 * EX.noise(u * 5 + sd, sd)); };
    const gr = g.createLinearGradient(0, FH - hgt, 0, FH); gr.addColorStop(0, 'rgba(26,25,23,.97)'); gr.addColorStop(0.6, 'rgba(26,25,23,.82)'); gr.addColorStop(1, 'rgba(26,25,23,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0, FH);
    for (let x = x0; x <= x0 + w; x += 3) g.lineTo(x, top(x));
    g.lineTo(x0 + w, FH); g.fill(); g.lineCap = 'round';
    for (let i = 0; i < 44; i++) {
      const x = x0 + (0.08 + r() * 0.84) * w, y = top(x) + 4 + r() * hgt * 0.5, l = 6 + r() * 14, s = x < cx ? -1 : 1;
      g.strokeStyle = `rgba(12,11,10,${(0.1 + r() * 0.22).toFixed(2)})`; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * l * 0.45, y + l); g.stroke();
    }
    g.globalCompositeOperation = 'destination-out'; g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 0.8;
    for (let i = 0; i < 14; i++) { const x = x0 + (0.1 + r() * 0.8) * w, y = top(x) + 3 + r() * 10, l = 8 + r() * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, top(x + l) + (y - top(x))); g.stroke(); }
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(20,19,18,.95)';
    for (let x = x0 + 3; x < x0 + w - 3; x += 3) { g.lineWidth = 0.8 + 2.6 * EX.noise(x * 0.05, sd); g.beginPath(); g.moveTo(x, top(x)); g.lineTo(x + 3.4, top(x + 3.4)); g.stroke(); }
    g.fillStyle = 'rgba(20,19,18,.85)';
    for (let i = 0; i < 46; i++) { const x = x0 + (0.1 + r() * 0.8) * w; g.beginPath(); g.ellipse(x, top(x) - 1 - r() * 3, 1 + r() * 1.6, 0.8 + r(), 0.4, 0, TAU); g.fill(); }
    return top;
  }

  const FG = { w: 1280, h: 180, rate: 330 };

  function inkForeground() {
    const c = canvas2d(FG.w, FG.h), g = ctx2d(c), r = EX.rng(41);
    for (let i = 0; i < 3; i++) {
      const cx = 210 + i * 420 + (r() - 0.5) * 60, w = 230 + r() * 90, hgt = 58 + r() * 34;
      const top = inkRock(g, r, cx, w, hgt, FG.h), xa = cx - w * 0.12, xb = cx + w * 0.17;
      inkPine(g, r, xa, top(xa) + 4, 74 + r() * 26, i % 2 ? 1 : -1);
      if (i === 1) inkHut(g, xb, top(xb) + 3); else inkPine(g, r, xb, top(xb) + 4, 50 + r() * 20, i % 2 ? -1 : 1);
    }
    return c;
  }

  function inkOverlay(g, fg, view, t) {
    const x0 = ((view * FG.rate) % FG.w + FG.w) % FG.w;
    g.globalAlpha = EX.ease.out(EX.seg(t, 3.5, 7)); g.drawImage(fg, x0 - FG.w, H - FG.h); g.drawImage(fg, x0, H - FG.h);
    const bx = ((view * 250 + 380 - t * 2) % 760 + 760) % 760 - 60, by = H - 54 + Math.sin(t * 0.9);
    g.globalAlpha = 0.9 * EX.seg(t, 5.5, 8.5); g.strokeStyle = '#1A1917'; g.fillStyle = '#1A1917'; g.lineCap = 'round';
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(bx - 15, by - 1); g.quadraticCurveTo(bx, by + 5, bx + 18, by - 2); g.stroke();
    g.lineWidth = 1; g.beginPath(); g.arc(bx + 2, by, 6, Math.PI, TAU); g.moveTo(bx - 9, by - 3); g.lineTo(bx - 9, by - 8); g.moveTo(bx - 7, by - 9); g.lineTo(bx - 26, by + 7); g.stroke();
    g.beginPath(); g.arc(bx - 9, by - 9.5, 1.6, 0, TAU); g.fill();
    g.globalAlpha = 0.7 * EX.seg(t, 6, 9); g.lineWidth = 1.1; g.beginPath();
    for (let k = 0; k < 5; k++) {
      const x = ((t * 6 + k * 41 + view * 60) % 760 + 760) % 760 - 60, y = 46 + k * 9 + 5 * Math.sin(t * 0.5 + k), f = 2.5 * Math.sin(t * 3 + k * 1.7);
      g.moveTo(x - 5, y - f); g.lineTo(x, y); g.lineTo(x + 5, y - f);
    }
    g.stroke(); g.globalAlpha = 1;
  }

  function inkScroll(stage, L) {
    const g = ctx2d(stage), G = EX.G;
    if (!G.gl) { g.fillStyle = '#E6DCC3'; g.fillRect(0, 0, W, H); g.fillStyle = '#1A1917'; g.font = '600 16px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2); return () => {}; }
    const prog = G.prog(INK_FS), fg = inkForeground(), ptr = pointer(stage), st = { scroll: 0, pw: 0, px: 0.5, py: 0.5 }, uP = [0.5, 0.5, 0];
    return (t, dt) => {
      st.scroll += dt * L.p.travel / FG.rate * (0.75 + 0.25 * Math.sin(t * 0.21)) * EX.ease.inOut(EX.seg(t, 0.5, 7));
      const k = Math.min(1, dt * 3);
      st.pw += ((ptr.on ? 1 : 0) - st.pw) * k; st.px += (ptr.x / W - st.px) * k; st.py += (1 - ptr.y / H - st.py) * k;
      const view = st.scroll + (st.px - 0.5) * 0.16 * st.pw;
      uP[0] = st.px; uP[1] = st.py; uP[2] = st.pw;
      G.draw(prog, null, { uT: t, uScroll: view, uBuild: t, uMist: L.p.mist, uPass: L.p.passes, uMineral: L.p.mineral, uPtr: uP }, W, H);
      G.copy(g, W, H);
      inkOverlay(g, fg, view, t);
    };
  }

  EX.add({
    cat: 'style', id: 'style-asia-shanshui', title: 'Chinese ink wash landscape: a handscroll that paints itself',
    aka: 'shan shui (mountain-water painting), China, classic period c. 900 to 1400, later across East Asia; blue-green landscape',
    tool: 'GLSL fragment shader (layered noise ridges, wash passes, mist) + Canvas 2D brush strokes', runs: 'GPU',
    notice: 'Shan shui is landscape painting in brush and ink on silk or paper, made in China from the 5th century with its classic period around 900 to 1400: mountains, water and mist are built from layered washes and texture strokes, and mist is blank silk. Here each range gets its outline stroke first, then the washes bloom in passes from pale to dark, and the view travels sideways like a handscroll, with layered parallax and no vanishing point. Move the pointer to part the mist and to look along the scroll.',
    use: 'title sequences, slow backgrounds, chapter cards and calm loading screens that need depth without a 3D camera',
    params: [
      { key: 'travel', label: 'Travel', min: 0, max: 60, step: 1, value: 16 },
      { key: 'mist', label: 'Mist', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'passes', label: 'Wash passes', min: 1, max: 8, step: 1, value: 7 },
      { key: 'mineral', label: 'Mineral color', min: 0, max: 1, step: 0.05, value: 0.25 },
    ],
    prompt: 'Make a Chinese ink wash landscape (shan shui) that paints itself and then travels like a handscroll, 640x360. STYLE RECIPE. Palette: pine-soot ink #1A1917, middle wash #6E6C66, pale wash and mist #B8B3A4, aged silk #E6DCC3, and at strength {mineral} the mineral colors azurite #2F5F8F and malachite #3E8068 on the upper slopes, with a light reddish-brown wash #A56A45 near the water. Shapes: four mountain ranges from noise ridges with steep spires, each dark at the ridge and fading down into blank silk; long hemp-fiber texture strokes run down the slopes; moss dots on the near rocks; pines with needle fans, one small hut and one very small boat with a figure. Texture: silk weave, wash granulation, a brush outline whose width changes with pressure and breaks where the brush is dry. Composition: no vanishing point; far ranges sit higher on the picture and are paler (high, deep and level distance); water and mist are unpainted silk. Motion: draw each range in brush order, first the outline stroke from right to left with a fast attack and an ease-out, then {passes} wash passes that bloom from pale to dark; then travel sideways at {travel} px per second with parallax between the ranges, never at a constant mechanical speed; mist at amount {mist} drifts and is the only transition, so forms fade into blank silk and come back. No zoom, no hard wipes, no saturated flashes, no seals and no invented characters.',
    setup: inkScroll,
  });

  const UKI = {
    fx: 22, fy: 16, fw: 596, fh: 292, hz: 168,
    eds: [
      ['#1B1A19', '#DDAE3F', '#C9435E', '#D9622B', '#5F8552', '#1D4273', '#1D4273'],
      ['#1B1A19', '#DDAE3F', '#D9622B', '#D9622B', '#5F8552', '#C9435E', '#1D4273'],
      ['#1B1A19', '#DDAE3F', '#DDAE3F', '#D9622B', '#5F8552', '#1D4273', '#1B1A19'],
    ],
    alpha: [[1, 1, 1, 1, 1, 0.5, 1], [1, 1, 1, 1, 1, 0.36, 1], [1, 1, 1, 1, 1, 0.55, 0.8]],
  };
  const SAND = [280, 344, 330, 306, 400, 289, 480, 283, 560, 275, 720, 262];
  const sandY = x => {
    for (let i = 0; i < 10; i += 2) if (x <= SAND[i + 2]) return EX.lerp(SAND[i + 1], SAND[i + 3], EX.clamp01((x - SAND[i]) / (SAND[i + 2] - SAND[i])));
    return SAND[11];
  };
  const poly = pts => { const p = new Path2D(); p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.closePath(); return p; };
  const pill = (x, y, w, h) => { const p = new Path2D(), r = h / 2; p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); p.lineTo(x + r, y + h); p.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); p.closePath(); return p; };
  const rectP = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
  const disc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
  const smooth = pts => {
    const p = new Path2D(), n = pts.length / 2; p.moveTo(pts[0], pts[1]);
    for (let i = 1; i < n - 1; i++) p.quadraticCurveTo(pts[2 * i], pts[2 * i + 1], (pts[2 * i] + pts[2 * i + 2]) / 2, (pts[2 * i + 1] + pts[2 * i + 3]) / 2);
    p.lineTo(pts[2 * n - 2], pts[2 * n - 1]); p.closePath(); return p;
  };

  function ukiGeese(sg, e, s) {
    sg.lineWidth = 1.3; sg.beginPath();
    for (let i = 0; i < 7; i++) { const x = i * 15, y = Math.abs(i - 2) * 7, dy = (s.step + i) & 1 ? -4 : 2; sg.moveTo(x - 6, y + dy); sg.lineTo(x, y); sg.lineTo(x + 6, y + dy); }
    sg.stroke();
  }

  function ukiWaves(sg, e, s) {
    sg.lineWidth = 1.4; sg.beginPath(); sg.moveTo(-80, UKI.hz); sg.lineTo(720, UKI.hz); sg.stroke();
    for (let k = 0; k < 6; k++) {
      const y = 182 + k * 17 + k * k * 1.6, step = 26 + k * 7, off = ((s.drift * (3 + k * 2) + s.par * (0.3 + k * 0.16)) % step + step) % step;
      sg.lineWidth = 0.8 + k * 0.14; sg.beginPath();
      for (let i = -1; i < 28; i++) {
        const x = i * step + off + (k % 2) * step / 2;
        sg.moveTo(x, y); sg.quadraticCurveTo(x + step * 0.3, y - 3 - k * 0.8, x + step * 0.55, y); sg.quadraticCurveTo(x + step * 0.62, y + 1.5, x + step * 0.7, y - 1);
      }
      sg.stroke();
    }
  }

  function ukiLegs(sg, e, s) {
    const a = s.step & 1; sg.lineWidth = 1; sg.beginPath();
    sg.moveTo(-2, 0); sg.lineTo(a ? -4 : -1, 6); sg.moveTo(2, 0); sg.lineTo(a ? 4 : 1, 6); sg.moveTo(8, -11); sg.lineTo(9, 6); sg.stroke();
  }

  function ukiPad(cx, cy, w, h) {
    const p = new Path2D(), x0 = cx - w / 2; p.moveTo(x0, cy);
    for (let i = 0; i < 3; i++) { const a = x0 + i * w / 3, b = a + w / 3, top = cy - h * (i === 1 ? 1.9 : 1.4); p.bezierCurveTo(a - 4, top, b + 4, top, b, cy - (i < 2 ? h * 0.25 : 0)); }
    p.quadraticCurveTo(cx, cy + h * 0.35, x0, cy); p.closePath(); return p;
  }

  function ukiNeedles(cx, cy, w, h) {
    const p = new Path2D(), n = Math.floor(w / 7);
    for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, x = cx - w * 0.44 + u * w * 0.88; p.moveTo(x, cy - 2); p.lineTo(x + (u - 0.5) * 10, cy - h * (0.45 + 0.4 * Math.sin(Math.PI * u))); }
    return p;
  }

  function ukiBack(add) {
    add(6, rectP(-80, 0, 800, 120), 0, 0, { over: true, grad: [0, 14, 0, 88] });
    add(2, rectP(-80, 92, 800, 80), 0, 0, { over: true, grad: [0, 170, 0, 96] });
    add(2, disc(452, 114, 27), 0, 0.04, {});
    add(-2, null, 0, 0.3, { x: 520, y: 52, vx: -4, x0: -140, span: 900, extra: ukiGeese });
    add(5, smooth([-80, 172, -30, 150, 30, 126, 84, 112, 128, 120, 170, 104, 214, 98, 252, 112, 292, 138, 350, 154, 430, 158, 520, 154, 600, 160, 720, 166, 720, 176, -80, 176]), 1.1, 0.1, {});
    add(-1, pill(48, 132, 236, 11), 0, 0.22, {}); add(-1, pill(96, 143, 170, 9), 0, 0.22, {});
    add(4, smooth([330, 176, 372, 160, 410, 148, 452, 138, 500, 146, 540, 140, 580, 126, 630, 132, 700, 150, 740, 176]), 1.2, 0.18, {});
    add(-1, pill(440, 158, 220, 10), 0, 0.26, {});
  }

  function ukiWater(add, r) {
    add(5, rectP(-80, UKI.hz, 800, 260), 0, 0, { extra: ukiWaves });
    add(6, rectP(-80, 236, 800, 140), 0, 0, { over: true, grad: [0, 312, 0, 240] });
    for (let k = 0; k < 5; k++) {
      const p = new Path2D(), y = 190 + k * 24 + k * k * 1.5, h = 2.5 + k * 0.9;
      for (let i = 0; i < 4; i++) { const w = 46 + k * 22 + r() * 40, x = -60 + i * 190 + r() * 120; p.moveTo(x - w / 2, y); p.quadraticCurveTo(x, y - h, x + w / 2, y); p.quadraticCurveTo(x, y + h, x - w / 2, y); }
      add(6, p, 0, 0.3 + k * 0.16, {});
    }
    const hull = poly([-21, -4, -14, 4, 15, 4, 25, -6]), sail = poly([-3, -6, -5, -38, 12, -35, 14, -6]), rig = new Path2D();
    rig.moveTo(4.5, -41); rig.lineTo(4.5, -5); rig.moveTo(0, -37); rig.lineTo(0, -6); rig.moveTo(9, -36); rig.lineTo(9, -6);
    const B = [[130, 197, 0.5, 2.2], [330, 228, 0.85, 3.4], [545, 208, 0.62, 2.8]];
    for (let i = 0; i < 3; i++) {
      const o = { x: B[i][0], y: B[i][1], k: B[i][2], vx: B[i][3], x0: -50, span: 740, bob: 1 }, z = 0.3 + B[i][2] * 0.5;
      add(-1, sail, 1.2, z, Object.assign({ detail: rig, dlw: 0.8 }, o)); add(i === 1 ? 1 : 3, hull, 1.2, z, o);
    }
  }

  function ukiFront(add, r) {
    add(4, smooth([520, 310, 548, 276, 590, 252, 640, 242, 720, 236, 720, 320]), 1.3, 0.9, {});
    add(1, smooth(SAND.concat([720, 380, 280, 380])), 1.3, 0.95, {});
    const robe = poly([-4, -13, 4, -13, 6, 0, -6, 0]), hat = poly([-8, -12, 0, -19, 8, -12]);
    for (let i = 0; i < 4; i++) {
      const o = { x: 350 + i * 78, y: 12, vx: -5, x0: 318, span: 330, walk: true };
      add(i % 2 ? 6 : 2, robe, 1, 0.95, Object.assign({ extra: ukiLegs }, o)); add(1, hat, 1, 0.95, o);
    }
    const bark = new Path2D();
    for (let i = 0; i < 26; i++) { const u = r(), y = 330 - u * 330, x = 44 + u * 100 + (r() - 0.5) * 22; bark.moveTo(x - 5, y); bark.quadraticCurveTo(x, y - 6, x + 5, y - 1); }
    add(3, smooth([10, 400, 30, 300, 62, 220, 98, 150, 120, 80, 128, -40, 172, -40, 160, 84, 136, 160, 100, 232, 78, 306, 70, 400]), 2, 1.4, { detail: bark, dlw: 1 });
    add(3, smooth([122, 118, 170, 96, 226, 74, 290, 62, 292, 70, 230, 86, 176, 110, 128, 138]), 1.6, 1.4, {});
    const P = [[236, 62, 128, 26], [300, 92, 84, 18], [176, 36, 96, 22], [44, 74, 110, 24], [70, 30, 90, 20]];
    for (let i = 0; i < P.length; i++) add(4, ukiPad(P[i][0], P[i][1], P[i][2], P[i][3]), 1.6, 1.4, { detail: ukiNeedles(P[i][0], P[i][1], P[i][2], P[i][3]), dlw: 0.9 });
  }

  function ukiScene() {
    const E = [], r = EX.rng(88);
    const add = (b, p, lw, z, o) => { E.push(Object.assign({ b, p, lw, z, x: 0, y: 0, k: 1, ox: 0, oy: 0, vx: 0, x0: 0, span: 0, bob: 0, walk: false, over: false, grad: null, detail: null, dlw: 1, extra: null }, o)); };
    ukiBack(add); ukiWater(add, r); ukiFront(add, r);
    return E;
  }

  function ukiPlace(E, s) {
    for (let i = 0; i < E.length; i++) {
      const e = E[i]; let x = e.x + e.vx * s.drift;
      if (e.span) x = e.x0 + (((x - e.x0) % e.span) + e.span) % e.span;
      e.ox = x + e.z * s.par; e.oy = e.y + (e.bob ? Math.round(Math.sin(s.drift * 0.8 + e.x) * e.bob) : 0) + (e.walk ? sandY(x) : 0);
    }
  }

  function ukiBlock(K, b, col, bokashi, s) {
    const sg = K.sg, E = K.E;
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1; sg.clearRect(0, 0, W, H); sg.lineJoin = 'round'; sg.lineCap = 'round';
    for (let i = 0; i < E.length; i++) {
      const e = E[i]; sg.setTransform(e.k, 0, 0, e.k, e.ox, e.oy);
      if (e.p && e.b === b) {
        sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = e.over ? bokashi : 1; sg.fillStyle = col;
        if (e.grad) { const gr = sg.createLinearGradient(e.grad[0], e.grad[1], e.grad[2], e.grad[3]); gr.addColorStop(0, col + 'ff'); gr.addColorStop(1, col + '00'); sg.fillStyle = gr; }
        sg.fill(e.p); sg.globalAlpha = 1;
      } else if (e.p && !e.over) { sg.globalCompositeOperation = 'destination-out'; sg.fillStyle = '#000'; sg.fill(e.p); }
      if (b !== 0) continue;
      sg.globalCompositeOperation = 'source-over'; sg.strokeStyle = col;
      if (e.p && e.lw) { sg.lineWidth = e.lw / e.k; sg.stroke(e.p); }
      if (e.detail) { sg.lineWidth = e.dlw / e.k; sg.stroke(e.detail); }
      if (e.extra) e.extra(sg, e, s);
    }
    sg.setTransform(1, 0, 0, 1, 0, 0);
    if (b === 0) { sg.lineWidth = 2; sg.strokeRect(UKI.fx, UKI.fy, UKI.fw, UKI.fh); }
    sg.globalCompositeOperation = 'destination-out'; sg.drawImage(K.grain, -(b * 53 % 64), -(b * 29 % 40));
  }

  function ukiMargin(q, cols, alpha, n) {
    q.globalCompositeOperation = 'multiply';
    for (let b = 0; b < 7; b++) {
      const x = UKI.fx + 2 + b * 18, y = 322;
      if (b < n) { q.globalAlpha = alpha[b]; q.fillStyle = cols[b]; q.fillRect(x, y, 12, 12); }
      q.globalAlpha = 0.45; q.strokeStyle = '#1B1A19'; q.lineWidth = 0.8; q.strokeRect(x, y, 12, 12);
    }
    q.globalAlpha = 0.4; q.lineWidth = 1.4; q.beginPath(); q.moveTo(604, 346); q.lineTo(624, 346); q.lineTo(624, 326); q.moveTo(400, 346); q.lineTo(430, 346); q.stroke();
    q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
  }

  function ukiSheet(K, s, n, half, ed, p) {
    const q = K.shg, cols = UKI.eds[ed];
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.drawImage(K.paper, 0, 0);
    ukiPlace(K.E, s);
    for (let b = 0; b < n; b++) {
      ukiBlock(K, b, cols[b], p.bokashi, s);
      q.save(); q.beginPath(); q.rect(UKI.fx - 1, UKI.fy - 1, UKI.fw + 2, UKI.fh + 2); q.clip();
      q.globalCompositeOperation = 'multiply'; q.globalAlpha = UKI.alpha[ed][b] * (b === n - 1 && half ? 0.5 : 1);
      q.drawImage(K.sc, K.reg[b * 2] * p.reg, K.reg[b * 2 + 1] * p.reg); q.restore();
    }
    ukiMargin(q, cols, UKI.alpha[ed], n);
  }

  function ukiPaper() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(3); g.fillStyle = '#ECE0C4'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,250,236,.22)' : 'rgba(120,96,60,.07)'; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
    g.lineWidth = 0.6;
    for (let i = 0; i < 260; i++) {
      const x = r() * W, y = r() * H, a = r() * TAU, l = 6 + r() * 18; g.strokeStyle = r() < 0.6 ? 'rgba(255,252,240,.35)' : 'rgba(110,88,56,.14)';
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    return c;
  }

  function ukiGrain() {
    const c = canvas2d(720, 440), g = ctx2d(c), r = EX.rng(5);
    for (let i = 0; i < 150; i++) {
      const y = r() * 440, ph = r() * 9; g.strokeStyle = `rgba(0,0,0,${(0.03 + r() * 0.13).toFixed(3)})`; g.lineWidth = 0.6 + r() * 2.2; g.beginPath();
      for (let x = 0; x <= 720; x += 24) g.lineTo(x, y + Math.sin(x * 0.011 + ph) * 7 + Math.sin(x * 0.04 + ph * 3) * 1.5);
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,.3)';
    for (let i = 0; i < 3000; i++) g.fillRect(r() * 720, r() * 440, 1, 1);
    return c;
  }

  function ukiBench() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(6); g.fillStyle = '#2e2219'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,66,44' : '12,8,6'},${(0.05 + r() * 0.12).toFixed(2)})`; g.fillRect(0, r() * H, W, 1 + r() * 3); }
    return c;
  }

  function ukiyoe(stage, L) {
    const g = ctx2d(stage), sc = canvas2d(W, H), sh = canvas2d(W, H), ptr = pointer(stage), rr = EX.rng(9);
    const K = { sc, sg: ctx2d(sc), sh, shg: ctx2d(sh), E: ukiScene(), paper: ukiPaper(), grain: ukiGrain(), bench: ukiBench(), reg: new Float32Array(14) };
    const st = { ct: 0, ed: 0, par: 0, key: '' }, s = { par: 0, drift: 0, step: 0 };
    const newReg = () => { for (let i = 2; i < 14; i++) K.reg[i] = rr() * 2 - 1; };
    newReg();
    return (t, dt) => {
      const p = L.p, beat = p.beat, tp = 0.7 + 6 * beat + 0.6, len = tp + 20;
      st.ct += dt; if (st.ct >= len) { st.ct -= len; st.ed = (st.ed + 1) % UKI.eds.length; newReg(); }
      const n = Math.max(0, Math.min(7, Math.floor((st.ct - 0.7) / beat) + 1)), tau = st.ct - 0.7 - (n - 1) * beat, half = n > 0 && tau < 0.07 ? 1 : 0;
      st.par += ((ptr.on ? (ptr.x - W / 2) / 20 : 9 * Math.sin(st.ct * 0.25)) - st.par) * Math.min(1, dt * 4);
      s.step = Math.floor(Math.max(0, st.ct - tp) * p.fps); s.drift = s.step / p.fps; s.par = Math.round(st.par * 2) / 2;
      const key = `${s.step}|${n}|${half}|${s.par}|${st.ed}|${p.bokashi}|${p.reg}|${p.fps}`;
      if (key !== st.key) { st.key = key; ukiSheet(K, s, n, half, st.ed, p); }
      const u = EX.seg(tau, 0, 0.3), press = n > 0 && tau < 0.3 ? 3 * Math.pow(1 - u, 3) - 0.8 * Math.sin(Math.PI * u) * u : 0;
      const slide = st.ct < 0.6 ? -(1 - EX.ease.out(st.ct / 0.6)) * 700 : st.ct > len - 0.7 ? EX.ease.inExpo((st.ct - len + 0.7) / 0.7) * 720 : 0;
      g.drawImage(K.bench, 0, 0); g.drawImage(sh, slide, press);
    };
  }

  EX.add({
    cat: 'style', id: 'style-asia-ukiyoe', title: 'Japanese woodblock print: a seven-block print run',
    aka: 'ukiyo-e ("pictures of the floating world"), nishiki-e full-color prints, Japan (Edo), late 1670s to 1890s',
    tool: 'Canvas 2D (one mask per color block, multiply overprint, wood grain knock-out)', runs: 'CPU',
    notice: 'Ukiyo-e are commercial woodblock prints made in Japan, mainly in Edo, from the late 1670s to the 1890s: a black key-block line, then one flat color from one carved block for each color, printed in register on handmade paper. Here the sheet is printed in that order, one impression on each beat with a short press, and the only gradient is bokashi, the hand-wiped fade at the sky and the water. After the last block the flat layers move in parallax with step-and-hold timing, and then the next edition prints in other inks; move the pointer to slide the layers.',
    use: 'poster reveals, editorial illustration, title cards, packaging animation and any flat-color artwork that should build layer by layer',
    params: [
      { key: 'beat', label: 'Beat', min: 0.3, max: 1.5, step: 0.05, value: 0.8 },
      { key: 'reg', label: 'Register error', min: 0, max: 4, step: 0.1, value: 0.8 },
      { key: 'bokashi', label: 'Bokashi', min: 0, max: 1, step: 0.05, value: 0.75 },
      { key: 'fps', label: 'Step rate', min: 4, max: 24, step: 1, value: 8 },
    ],
    prompt: 'Make a Japanese woodblock print (ukiyo-e) that prints itself block by block, 640x360. STYLE RECIPE. Palette: sumi ink #1B1A19, turmeric yellow #DDAE3F, beni rose #C9435E, tan orange #D9622B, green #5F8552, Prussian blue #1D4273 (also thinned for water), washi paper #ECE0C4. Shapes: every form has a bold, even black key line and one flat color inside it; waves, pine needles and bark are carved linework, not shading. Texture: paper fibres, wood grain that lets the paper show through each color, and a register error of {reg} px between blocks. Composition: an original bay scene seen from high up, asymmetric, with a pine cropped by the frame, flat bands of mist, small boats and travelers in one plane, a ruled frame and a margin with one color patch for each block. Motion: one impression every {beat} s, key block first, then yellow, rose, orange, green, thin blue and deep blue; each impression pops in with a short press and a very small settle, with no fades. The only gradient is bokashi at strength {bokashi}: a one-direction wipe at the top of the sky, at the horizon and at the bottom of the water. After the last block the flat layers move in parallax at {fps} steps per second with step-and-hold timing; then the sheet leaves and the next edition prints in other inks. No soft shadows, no 3D light, no blur, no invented signatures or seals.',
    setup: ukiyoe,
  });

  const KC = { x: W / 2, y: H / 2 + 4, S: 6, max: 22000, DX: [0, 1, 0, -1], DY: [-1, 0, 1, 0] };

  function kolamPattern(seed, n, diamond, crossP) {
    const r = EX.rng(seed), c = (n - 1) / 2, has = new Uint8Array(n * n), flags = new Map();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) has[j * n + i] = !diamond || Math.abs(i - c) + Math.abs(j - c) <= c ? 1 : 0;
    const flag = (X, Y) => { const a = Math.abs(X), b = Math.abs(Y), k = Math.min(a, b) * 64 + Math.max(a, b); if (!flags.has(k)) flags.set(k, r() < crossP); return flags.get(k); };
    const nb = (q, v) => { const i = q % n + KC.DX[v], j = Math.floor(q / n) + KC.DY[v]; return i < 0 || j < 0 || i >= n || j >= n || !has[j * n + i] ? -1 : j * n + i; };
    const cross = (q, v) => nb(q, v) >= 0 && flag(2 * (q % n) - (n - 1) + KC.DX[v], 2 * Math.floor(q / n) - (n - 1) + KC.DY[v]);
    return { n, c, has, nb, cross };
  }

  function kolamUnit(pts, P, u, q, k, q2, k2, dir) {
    const R = u * Math.SQRT2 / 4, S = KC.S, a0 = -Math.PI / 4 + k * Math.PI / 2;
    const cx = KC.x + (q % P.n - P.c) * u, cy = KC.y + (Math.floor(q / P.n) - P.c) * u;
    if (q2 === q) { for (let i = 1; i <= S; i++) { const a = a0 + dir * Math.PI / 2 * i / S; pts.push(cx + R * Math.cos(a), cy + R * Math.sin(a)); } return; }
    const a1 = -Math.PI / 4 + k2 * Math.PI / 2, x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
    const x1 = KC.x + (q2 % P.n - P.c) * u + R * Math.cos(a1), y1 = KC.y + (Math.floor(q2 / P.n) - P.c) * u + R * Math.sin(a1);
    for (let i = 1; i <= S; i++) pts.push(EX.lerp(x0, x1, i / S), EX.lerp(y0, y1, i / S));
  }

  function kolamLoops(P, u) {
    const n = P.n, seen = new Uint8Array(n * n * 4), loops = [], R = u * Math.SQRT2 / 4;
    for (let s0 = 0; s0 < n * n * 4; s0++) {
      if (!P.has[s0 >> 2] || seen[s0]) continue;
      let q = s0 >> 2, k = s0 & 3, dir = 1; const segs = [], a0 = -Math.PI / 4 + k * Math.PI / 2;
      const pts = [KC.x + (q % n - P.c) * u + R * Math.cos(a0), KC.y + (Math.floor(q / n) - P.c) * u + R * Math.sin(a0)];
      for (let guard = 0; guard < n * n * 8; guard++) {
        seen[q * 4 + k] = 1; segs.push(q * 4 + k);
        const v = dir > 0 ? (k + 1) & 3 : k;
        if (P.cross(q, v)) { const q2 = P.nb(q, v), k2 = dir > 0 ? (v + 1) & 3 : (v + 2) & 3; kolamUnit(pts, P, u, q, k, q2, k2, dir); q = q2; k = k2; dir = -dir; }
        else { kolamUnit(pts, P, u, q, k, q, k, dir); k = (k + dir + 4) & 3; }
        if (q * 4 + k === s0) break;
      }
      const cum = new Float32Array(pts.length / 2);
      for (let i = 1; i < cum.length; i++) cum[i] = cum[i - 1] + Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]);
      loops.push({ segs, pts, cum });
    }
    return loops;
  }

  function kolamPlan(P, loops) {
    const n = P.n, covered = new Set(), plan = [];
    const rot = s => { const q = s >> 2, i = q % n, j = (q - i) / n; return ((i * n + (n - 1 - j)) << 2) | ((s + 1) & 3); };
    for (let l = 0; l < loops.length; l++) {
      const lp = loops[l], N = lp.segs.length; let last = -1;
      for (let m = 0; m < N; m++) {
        let a = lp.segs[m], b = lp.segs[(m + 1) % N];
        for (let r = 0; r < 4; r++) { const key = Math.min(a, b) * 4096 + Math.max(a, b); if (!covered.has(key)) { covered.add(key); last = m; } a = rot(a); b = rot(b); }
      }
      if (last >= 0) plan.push({ lp, len: lp.cum[(last + 1) * KC.S] });
    }
    return plan;
  }

  function grainStore(max) {
    const f = () => new Float32Array(max);
    return { n: 0, max, hx: f(), hy: f(), jx: f(), jy: f(), ox: f(), oy: f(), rn: f() };
  }

  function putGrain(S, r, x, y) {
    if (S.n >= S.max) return;
    const i = S.n++; S.hx[i] = x; S.hy[i] = y; S.jx[i] = r() + r() - 1; S.jy[i] = r() + r() - 1; S.ox[i] = 0; S.oy[i] = 0; S.rn[i] = r();
  }

  function kolamLineGrains(S, r, plan, dens) {
    for (let l = 0; l < plan.length; l++) {
      const pts = plan[l].lp.pts, cum = plan[l].lp.cum, n = Math.floor(plan[l].len * dens); let m = 0;
      for (let i = 0; i < n; i++) {
        const d = i / dens;
        for (let guard = 0; guard < cum.length && m < cum.length - 2 && cum[m + 1] < d; guard++) m++;
        const u = (d - cum[m]) / Math.max(1e-6, cum[m + 1] - cum[m]);
        let x = EX.lerp(pts[2 * m], pts[2 * m + 2], u) - KC.x, y = EX.lerp(pts[2 * m + 1], pts[2 * m + 3], u) - KC.y;
        for (let q = 0; q < 4; q++) { putGrain(S, r, KC.x + x, KC.y + y); const tx = x; x = -y; y = tx; }
      }
    }
  }

  function kolamBorderGrains(S, r, B, diamond, dens) {
    const side = diamond ? B * Math.SQRT2 : 2 * B, n = Math.floor(side * dens);
    for (let i = 0; i < n; i++) {
      for (let l = 0; l < 2; l++) {
        const b = B - l * 6, u = i / n; let x = diamond ? u * b : -b + 2 * b * u, y = diamond ? -b + u * b : -b;
        for (let q = 0; q < 4; q++) { putGrain(S, r, KC.x + x, KC.y + y); const tx = x; x = -y; y = tx; }
      }
    }
    return side;
  }

  function kolamBuild(S, st, p) {
    const diamond = st.cyc % 2 === 0, n = diamond ? p.dots : (p.dots + 3) / 2, u = Math.min(46, 288 / (n + 0.4)), c = (n - 1) / 2;
    const P = kolamPattern(101 + st.cyc * 13 + p.dots, n, diamond, p.knots), plan = kolamPlan(P, kolamLoops(P, u)), r = EX.rng(7 + st.cyc), dots = [];
    for (let q = 0; q < n * n; q++) if (P.has[q]) dots.push([(q % n - c) * u, (Math.floor(q / n) - c) * u]);
    dots.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    S.n = 0;
    for (let i = 0; i < dots.length; i++) for (let k = 0; k < 22; k++) putGrain(S, r, KC.x + dots[i][0], KC.y + dots[i][1]);
    st.nDot = S.n; let pen = 0;
    for (let l = 0; l < plan.length; l++) pen += plan[l].len;
    st.dens = Math.min(5, (S.max - st.nDot - 4600) / (pen * 4)); st.lineLen = pen;
    kolamLineGrains(S, r, plan, st.dens); st.nLine = S.n - st.nDot;
    st.borderLen = kolamBorderGrains(S, r, c * u + (diamond ? u * 0.5 : u * 0.36) + 16, diamond, 1.6); st.nBorder = S.n - st.nDot - st.nLine;
    st.phase = 0; st.pt = 0; st.d = 0;
  }

  function kolamGround() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(12); g.fillStyle = '#6A5843'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { const x = r() * W, y = r() * H, rad = 40 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(38,28,18,.2)'); gr.addColorStop(1, 'rgba(38,28,18,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    const wash = g.createRadialGradient(KC.x, KC.y, 90, KC.x, KC.y, 300); wash.addColorStop(0, 'rgba(119,112,79,.85)'); wash.addColorStop(0.55, 'rgba(119,112,79,.5)'); wash.addColorStop(1, 'rgba(119,112,79,0)'); g.fillStyle = wash; g.fillRect(0, 0, W, H);
    g.lineWidth = 1;
    for (let i = 0; i < 150; i++) {
      const x = r() * W, y = r() * H, rad = 60 + r() * 160, a = 0.3 + r() * 0.5; g.strokeStyle = r() < 0.5 ? 'rgba(210,196,160,.06)' : 'rgba(30,22,14,.07)';
      g.beginPath(); g.arc(x - rad * 0.7, y + rad * 0.7, rad, -a - 0.8, -0.8); g.stroke();
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(200,184,150,.09)' : 'rgba(26,18,10,.12)'; g.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r()); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '150,138,112' : '50,40,30'},.5)`; g.beginPath(); g.ellipse(r() * W, r() * H, 1 + r() * 1.8, 0.8 + r() * 1.2, r() * 3, 0, TAU); g.fill(); }
    g.fillStyle = '#8b8472'; g.fillRect(0, 0, W, 13); g.fillStyle = 'rgba(20,14,8,.4)'; g.fillRect(0, 13, W, 3);
    for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,250,235,.08)' : 'rgba(30,24,16,.1)'; g.fillRect(r() * W, r() * 13, 1 + r() * 2, 1); }
    return c;
  }

  function grainDraw(g, S, a, b, col, w, sc) {
    g.fillStyle = col;
    for (let i = a; i < b; i++) {
      const rn = S.rn[i]; let x = S.hx[i] + S.jx[i] * w + S.ox[i], y = S.hy[i] + S.jy[i] * w + S.oy[i];
      if (sc >= 0) {
        const f = (sc - rn * 0.8 - S.hx[i] / W) / 1.8;
        if (f > 0) { if (f > 0.3 + 0.7 * ((rn * 17.3) % 1)) continue; x += f * f * (120 + 200 * rn); y += Math.sin(rn * 50 + sc * 7) * 6 * f - f * (10 + 40 * ((rn * 7.7) % 1)); }
      }
      const s = rn > 0.72 ? 2.1 : 1.4; g.fillRect(x, y, s, s);
    }
  }

  function grainBrush(S, a, b, ptr, dx, dy) {
    const k = Math.min(1, 12 / Math.max(1, Math.hypot(dx, dy)));
    for (let i = a; i < b; i++) {
      const ex = S.hx[i] + S.ox[i] - ptr.x, ey = S.hy[i] + S.oy[i] - ptr.y, d2 = ex * ex + ey * ey;
      if (d2 > 400) continue;
      const f = (1 - d2 / 400) * (0.4 + S.rn[i]); S.ox[i] += dx * k * f + S.jx[i] * f * 1.5; S.oy[i] += dy * k * f + S.jy[i] * f * 1.5;
    }
  }

  function kolamStep(S, st, p, dt) {
    if (st.phase === 0) { st.pt += dt; st.sDot = Math.floor(EX.clamp01(st.pt / 1.3) * st.nDot / 22) * 22; if (st.pt > 1.7) { st.phase = 1; st.d = 0; } }
    else if (st.phase === 1) { st.d += p.speed * dt; st.sLine = Math.min(st.nLine, Math.floor(st.d * st.dens) * 4); if (st.d >= st.lineLen) { st.phase = 2; st.d = 0; st.sLine = st.nLine; } }
    else if (st.phase === 2) { st.d += p.speed * 1.5 * dt; st.sBorder = Math.min(st.nBorder, Math.floor(st.d * 1.6) * 8); if (st.d >= st.borderLen) { st.phase = 3; st.pt = 0; st.sBorder = st.nBorder; } }
    else if (st.phase === 3) { st.pt += dt; if (st.pt > 7) { st.phase = 4; st.pt = 0; } }
    else { st.pt += dt; if (st.pt > 4.2) { st.cyc++; st.sDot = 0; st.sLine = 0; st.sBorder = 0; kolamBuild(S, st, p); } }
  }

  function kolamLight(g, st, warm) {
    const day = st.phase === 0 ? 0.12 * EX.clamp01(st.pt / 1.7) : st.phase === 1 ? 0.12 + 0.88 * st.d / st.lineLen : st.phase === 4 ? 1 - 0.9 * EX.seg(st.pt, 2.2, 4.2) : 1;
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5 * day; g.fillStyle = warm; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.5 * (1 - day); g.fillStyle = '#10162c'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  }

  function kolam(stage, L) {
    const g = ctx2d(stage), ground = kolamGround(), ptr = pointer(stage), S = grainStore(KC.max);
    const st = { cyc: 0, phase: 0, pt: 0, d: 0, dens: 4, nDot: 0, nLine: 0, nBorder: 0, sDot: 0, sLine: 0, sBorder: 0, lineLen: 1, borderLen: 1, lx: 0, ly: 0, had: false };
    const warm = g.createLinearGradient(0, 0, W, H); warm.addColorStop(0, 'rgba(255,196,128,.5)'); warm.addColorStop(1, 'rgba(255,170,110,0)');
    kolamBuild(S, st, L.p);
    return (t, dt) => {
      kolamStep(S, st, L.p, dt);
      const a1 = st.nDot, a2 = st.nDot + st.nLine, sc = st.phase === 4 ? st.pt : -1, w = L.p.weight * 0.5;
      if (ptr.on && st.had && (ptr.x !== st.lx || ptr.y !== st.ly)) {
        const dx = ptr.x - st.lx, dy = ptr.y - st.ly;
        grainBrush(S, 0, st.sDot, ptr, dx, dy); grainBrush(S, a1, a1 + st.sLine, ptr, dx, dy); grainBrush(S, a2, a2 + st.sBorder, ptr, dx, dy);
      }
      st.had = ptr.on; st.lx = ptr.x; st.ly = ptr.y;
      g.drawImage(ground, 0, 0);
      grainDraw(g, S, a2, a2 + st.sBorder, '#9B3A26', 1.5, sc);
      grainDraw(g, S, 0, st.sDot, '#E6E5DF', 1.9, sc);
      grainDraw(g, S, a1, a1 + st.sLine, '#F6F2E7', w, sc);
      const head = st.phase === 1 ? a1 + st.sLine : st.phase === 2 ? a2 + st.sBorder : 0;
      g.fillStyle = '#FFFDF6';
      for (let q = 1; q <= 4 && head >= 4; q++) { const i = head - q; g.beginPath(); g.arc(S.hx[i], S.hy[i], 2.4, 0, TAU); g.fill(); g.fillRect(S.hx[i] + 4 * Math.sin(t * 31 + q), S.hy[i] + 4 * Math.cos(t * 27 + q), 1.5, 1.5); }
      kolamLight(g, st, warm);
    };
  }

  EX.add({
    cat: 'style', id: 'style-asia-kolam', title: 'Kolam: one flour line around a grid of dots',
    aka: 'kolam of Tamil Nadu, South India; sikku or chikku (knot) kolam on a pulli (dot) grid; related to rangoli threshold floor art across India; a daily practice today',
    tool: 'Canvas 2D (knot tracing on a dot grid: cross or turn at each midpoint) + flour grains as particles', runs: 'CPU',
    notice: 'Kolam is a line drawing that women in South India, mainly in Tamil Nadu, make on the threshold each day before dawn, with rice flour that falls from between thumb and forefinger onto swept, wet ground. A knot kolam starts from a grid of dots and obeys three rules: every line is a closed loop, every dot is encircled, and no two lines run along each other. Here the dots come first, then the line is drawn at a steady speed by four mirrored hands and the brick-red border comes last; the design holds, the wind carries the grains away, and the next dawn starts a new one. Brush the flour with the pointer.',
    use: 'logo and pattern builds, loaders that close a loop, symmetric line reveals, generative ornament and festival greetings made with respect for the tradition',
    params: [
      { key: 'dots', label: 'Dots in a row', min: 5, max: 9, step: 2, value: 7, restart: true },
      { key: 'knots', label: 'Crossings', min: 0.4, max: 1, step: 0.05, value: 0.8, restart: true },
      { key: 'speed', label: 'Hand speed', min: 30, max: 160, step: 5, value: 55 },
      { key: 'weight', label: 'Line weight', min: 2, max: 6, step: 0.2, value: 3.4 },
    ],
    prompt: 'Make a kolam, the South Indian threshold drawing in rice flour, drawn live and seen from above, 640x360. STYLE RECIPE. Palette: rice flour #F6F2E7, chalk dots #E6E5DF, kavi brick red #9B3A26, swept damp earth #6A5843, washed ground #77704F. Shapes: a grid of dots (pulli) with {dots} dots on its longest row; the line passes through the midpoints between neighbor dots, and at each midpoint it crosses (share {knots}) or turns around its dot, so every line is a closed loop, every dot is encircled and no two lines run along each other (sikku, the knot kolam). Texture: the line is thousands of flour grains, {weight} px wide, on swept earth with broom marks and damp patches. Composition: the design is symmetric under quarter turns, sits in the center of the washed ground and gets a double kavi border. Motion: the dots appear first as a quick stagger from the center; then four mirrored hands draw the line at a constant {speed} px per second with no stops, and each loop ends where it started; the red border comes last. Hold, then wind carries the grains away and the next dawn starts a new design. No open line ends, no dot left out, no stop-and-start jitter. Generate the design from the rules; do not copy a published or ritual design.',
    setup: kolam,
  });
})();
