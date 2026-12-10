/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for styles trending on X in 2026: a moody fog fly-through to a lone ship, 2D toon characters in a 3D set as a vertical explainer, and a press-and-hold hidden reveal.
(function () {
  const W = 640, H = 360, TAU = Math.PI * 2, FONT = 'Bahnschrift, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const backEase = (x, c) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);

  function pointer(stage) {
    const p = { x: W / 2, y: H / 2, on: false, held: false, down: 0, last: -1e9 };
    const at = e => { const r = stage.getBoundingClientRect(); p.x = (e.clientX - r.left) * stage.width / r.width; p.y = (e.clientY - r.top) * stage.height / r.height; p.on = true; p.last = performance.now(); };
    const up = () => { p.held = false; };
    stage.addEventListener('pointermove', at);
    stage.addEventListener('pointerdown', e => { at(e); p.held = true; p.down++; });
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', () => { p.on = false; p.held = false; });
    return p;
  }

  const FOG_FS = `
uniform float uZ, uFlash, uBoltX, uBoltSeed, uBoltA, uFog, uGrain; uniform vec2 uC;
const vec3 C0=vec3(.055,.067,.086), C1=vec3(.122,.165,.212), C2=vec3(.235,.353,.431), C3=vec3(.663,.757,.812), C4=vec3(.91,.69,.353), C5=vec3(.957,.89,.757);
float box(vec2 p, vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float ship(vec2 q){
  float hull=box(q-vec2(0.,.004),vec2(.05-clamp(.01-q.y,0.,.01)*1.5,.006));
  float cab=box(q-vec2(-.012,.016),vec2(.017,.007));
  float fun=box(q-vec2(.006,.027),vec2(.004,.008));
  float mast=box(q-vec2(.026,.035),vec2(.0011,.03));
  float boom=box(q-vec2(.026,.05),vec2(.012,.0008));
  return min(min(hull,cab),min(fun,min(mast,boom)));
}
void main(){
  vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
  vec2 q=p/uZ+uC; float px=1.2/(uRes.y*uZ);
  vec2 S=vec2(.18,0.), Lp=S+vec2(-.022,.017);
  vec3 col; float lg=dot(q-Lp,q-Lp);
  if(q.y>0.){
    col=mix(C2*.55,C0,smoothstep(0.,.42,q.y));
    float cl=fbm(vec2(q.x*2.5+uT*.015,q.y*5.5-uT*.01));
    col=mix(col,C1*1.2,cl*.6*smoothstep(.02,.35,q.y));
  } else {
    float d=-q.y, z=.05/(d+.003);
    float wv=fbm(vec2(q.x*z*2.2,z*1.6-uT*.35));
    col=mix(C1*.75,C0*.8,smoothstep(0.,.25,d))+C3*.05*wv;
    float rx=q.x-Lp.x+(wv-.5)*.03*(1.+d*8.);
    col+=C4*exp(-rx*rx*1800./(1.+d*40.))*(.25+wv*1.1)*exp(-d*3.5);
    col+=C3*uFlash*.35*wv*exp(-d*2.);
  }
  float sd=ship(q-S), sr=ship(vec2(q.x,-q.y)-vec2(S.x,0.)+vec2(fbm(vec2(q.y*90.,uT*.8))*.006,0.));
  col=mix(col,C0*.6,smoothstep(px,-px,sd)*step(0.,q.y));
  col=mix(col,C0*.7,.55*smoothstep(px*3.,-px,sr)*step(q.y,0.));
  col+=C5*smoothstep(px,-px,box(q-Lp,vec2(.004,.0022)));
  col+=C4*(.00005/(lg+.00004))*(.85+.15*sin(uT*2.3));
  float f=fbm(vec2(q.x*1.8+uT*.04,q.y*4.5+uT*.01))*.65+fbm(vec2(q.x*4.-uT*.07,q.y*9.))*.35;
  float fog=clamp(uFog*(.25+.9*f)*exp(-abs(q.y)*4.5),0.,.92);
  col=mix(col,C2*.9+C4*.25*exp(-lg*120.)+C3*uFlash*.5,fog);
  float by=q.y*7.+uBoltSeed, bx=uBoltX+(fbm(vec2(by,uBoltSeed))-.5)*.22+(vnoise(vec2(by*6.,uBoltSeed))-.5)*.03;
  float bd=abs(q.x-bx)*uZ;
  col+=mix(C3,vec3(1.),.6)*uBoltA*step(0.,q.y)*(exp(-bd*bd*90000.)*1.6+exp(-bd*40.)*.35);
  col+=C3*uFlash*.22;
  vec2 g=p*vec2(18.,10.)+vec2(uT*.35,-uT*.12); vec2 gi=floor(g), gf=fract(g)-hash22(gi);
  col+=C3*.16*smoothstep(.06,.0,length(gf))*hash21(gi+3.);
  col*=1.-.55*dot(p,p);
  col+=(hash21(vUv*uRes+fract(uT*7.)*91.)-.5)*uGrain;
  o=vec4(pow(max(col,0.),vec3(.95)),1.);
}`;

  function fogState(st, t, dt, L) {
    const c = L.p.cycle, ph = (1 - Math.cos(TAU * t / c)) * 0.5, k = 1 - Math.exp(-dt * 2);
    st.z = 1 + (L.p.push - 1) * ph * ph * (3 - 2 * ph);
    const tx = st.ptr.on ? (st.ptr.x / W - 0.5) * 0.3 : 0, ty = st.ptr.on ? (0.5 - st.ptr.y / H) * 0.12 : 0;
    st.cx += (0.18 * ph + tx / st.z - st.cx) * k; st.cy += (0.03 * ph + 0.02 + ty / st.z - st.cy) * k;
    if (st.ptr.down !== st.seen) { st.seen = st.ptr.down; st.bolt = t; st.n++; }
    if (t - st.bolt > L.p.bolt) { st.bolt = t; st.n++; }
    const tb = t - st.bolt, fl = tb < 0.9 ? Math.exp(-tb * 5) * (0.6 + 0.4 * Math.sin(tb * 70)) : 0;
    const r = EX.rng(st.n * 31 + 5);
    st.bx = st.cx + (r() - 0.5) * 0.9 / st.z; st.seed = r() * 50;
    st.flash = Math.max(0, fl); st.ba = tb < 0.35 ? Math.max(0, 1 - tb / 0.35) * (0.7 + 0.3 * Math.sin(tb * 90)) : 0;
    return st;
  }

  EX.add({
    cat: 'style', id: 'style-x-fogship', title: 'Moody cinematic fly-through: a lone ship in sea fog', aka: 'trending on X, 2026; moody 3D render, cinematic push-in, liminal night scene, volumetric fog, lightning flash', tool: 'WebGL2 fragment shader (fbm fog, sea reflection streak, lightning path)', runs: 'GPU',
    notice: 'On X in late 2026, dark moody 3D shots with one small subject in a huge foggy space and one slow camera move are among the most liked animation posts. People share them because one frame reads like a film still and the long move feels calm and unreal. Here the camera does all the motion: a slow ease in and out push through drifting fog toward a lone ship with one warm light, while lightning flashes the cold scene; move the pointer to steer the camera and press to call a strike.',
    use: 'cinematic intros, ambient backgrounds, album and playlist visuals, mood boards, game title screens',
    params: [
      { key: 'fog', label: 'Fog', min: 0, max: 1.5, step: 0.05, value: 0.9 },
      { key: 'push', label: 'Push-in zoom', min: 1, max: 6, step: 0.1, value: 3.5, unit: 'x' },
      { key: 'cycle', label: 'Move length', min: 10, max: 60, step: 1, value: 30, unit: ' s' },
      { key: 'bolt', label: 'Lightning every', min: 2, max: 20, step: 0.5, value: 7, unit: ' s' },
      { key: 'grain', label: 'Film grain', min: 0, max: 0.15, step: 0.01, value: 0.06 },
    ],
    prompt: 'STYLE RECIPE, moody cinematic fly-through (trending on X, 2026). Palette: near-black #0E1116, night blue #1F2A36, teal fog #3C5A6E, cold haze #A9C1CF, one warm sodium light #E8B05A with a cream core #F4E3C1. Subject: one small lone ship far out on a dark sea at night, its single warm window light the only warm colour; reflections streak and break up on the wet water. Texture: volumetric fog at density {fog} that thickens near the horizon, strong depth haze, drifting spray specks, film grain {grain}, dark vignette. Composition: wide 16:9, low horizon, the subject small and off-centre in a huge empty space. Motion: one continuous camera move with no cuts, a slow ease in and out push-in to {push} zoom over {cycle} and back; fog and specks drift all the time; a lightning bolt every {bolt} flashes the whole scene cold blue for a moment. Calm, slow, no fast motion except the strike.',
    setup(stage, L) {
      const ctx = ctx2d(stage), prog = EX.G.prog(FOG_FS), st = { ptr: pointer(stage), z: 1, cx: 0, cy: 0.02, bolt: -9, n: 0, seen: 0, bx: 0, seed: 0, flash: 0, ba: 0 };
      const u = { uT: 0, uZ: 1, uC: [0, 0], uFlash: 0, uBoltX: 0, uBoltSeed: 0, uBoltA: 0, uFog: 1, uGrain: 0 };
      return (t, dt) => {
        fogState(st, t, dt, L);
        u.uT = t; u.uZ = st.z; u.uC[0] = st.cx; u.uC[1] = st.cy; u.uFlash = st.flash; u.uBoltX = st.bx; u.uBoltSeed = st.seed; u.uBoltA = st.ba; u.uFog = L.p.fog; u.uGrain = L.p.grain;
        EX.G.draw(prog, null, u, W, H); EX.G.copy(ctx, W, H);
      };
    },
  });

  const TOON = { sky: '#8ECAE6', yel: '#FFD166', pink: '#EF476F', mint: '#06D6A0', ink: '#2B2D42', white: '#FFFFFF', VW: 216, VH: 384 };
  const SHOTS = [
    { words: ['THE', 'FLOOR', 'IS'], cam: -0.6, f: 210, kid: [-0.6, 1.4, 4.2], pose: 'jump', cat: null },
    { words: ['LAVA?!'], cam: -0.3, f: 560, kid: [-0.3, 0.95, 4.2], pose: 'shock', cat: null },
    { words: ['3', 'SECONDS', 'LEFT'], cam: 0.8, f: 230, kid: [1.8, 0.9, 5.6], pose: 'stand', cat: null },
    { words: ['THE', 'CAT', 'KNEW'], cam: -1.0, f: 420, kid: null, cat: [-1.0, 0.25, 4.6] },
    { words: ['PLAN', 'B'], cam: 0, f: 240, kid: [-0.7, 0.55, 4.8], pose: 'jump', cat: [-1.3, 0.25, 4.8] },
  ];

  function toonRoom(g, cam, f, t, vy) {
    const { VW, ink } = TOON, vx = VW / 2;
    const P = (x, y, z) => [vx + (x - cam) * f / z, vy - (y - 1.2) * f / z];
    const quad = (a, b, c, d, fill) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); };
    g.lineWidth = 3; g.strokeStyle = ink; g.lineJoin = 'round';
    g.fillStyle = TOON.sky; g.fillRect(0, 0, VW, TOON.VH);
    quad(P(-3, 0, 0.6), P(-3, 3.2, 0.6), P(-3, 3.2, 9), P(-3, 0, 9), '#5FA8C9');
    quad(P(3, 0, 0.6), P(3, 3.2, 0.6), P(3, 3.2, 9), P(3, 0, 9), '#5FA8C9');
    quad(P(-3, 0, 9), P(-3, 3.2, 9), P(3, 3.2, 9), P(3, 0, 9), '#A8D8EA');
    quad(P(-1.2, 1.2, 9), P(-1.2, 2.6, 9), P(0.6, 2.6, 9), P(0.6, 1.2, 9), TOON.yel);
    const lava = g.createLinearGradient(0, P(0, 0, 9)[1], 0, TOON.VH);
    lava.addColorStop(0, '#FF8A3D'); lava.addColorStop(1, TOON.pink);
    quad(P(-3, 0, 0.6), P(-3, 0, 9), P(3, 0, 9), P(3, 0, 0.6), lava);
    g.fillStyle = TOON.yel;
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.7 + i * 0.37) % 1, b = P(-2.6 + i * 0.65, 0, 2.2 + (i * 1.7) % 6), r = 7 * f / 240 * Math.sin(ph * Math.PI) * (3 / (2 + (i * 1.7) % 6));
      if (r > 0.5) { g.beginPath(); g.arc(b[0], b[1], r, 0, TAU); g.fill(); g.stroke(); }
    }
    quad(P(1.2, 0, 6.6), P(1.2, 0.8, 6.6), P(2.9, 0.8, 6.6), P(2.9, 0, 6.6), TOON.mint);
    quad(P(1.2, 0.8, 6.6), P(1.2, 1.5, 7.4), P(2.9, 1.5, 7.4), P(2.9, 0.8, 6.6), '#05B98A');
    return P;
  }

  function toonKid(g, x, y, s, pose, lt, pop) {
    const { ink, pink, yel, white } = TOON, k = Math.min(1.25, backEase(EX.clamp01(lt / 0.35), pop));
    g.save(); g.translate(x, y); g.scale(s * (2 - k), s * k); g.lineWidth = 3 / s; g.strokeStyle = ink; g.lineCap = 'round';
    const arm = pose === 'stand' ? 0.4 : -1.1 + Math.sin(lt * 18) * 0.25;
    g.beginPath();
    g.moveTo(-9, -34); g.lineTo(-9 - 16 * Math.cos(arm), -34 + 16 * Math.sin(arm));
    g.moveTo(9, -34); g.lineTo(9 + 16 * Math.cos(arm), -34 + 16 * Math.sin(arm));
    const leg = pose === 'jump' ? 8 : 0;
    g.moveTo(-6, -14); g.lineTo(-8 - leg, 0 - leg); g.moveTo(6, -14); g.lineTo(8 + leg, 0 - leg); g.stroke();
    g.fillStyle = pink; g.beginPath(); g.roundRect(-11, -40, 22, 28, 8); g.fill(); g.stroke();
    g.fillStyle = yel; g.beginPath(); g.arc(0, -56, 16, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = white; g.beginPath(); g.arc(-6, -58, 5.5, 0, TAU); g.arc(6, -58, 5.5, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.arc(-5, -57, 2.4, 0, TAU); g.arc(7, -57, 2.4, 0, TAU); g.fill();
    g.beginPath();
    if (pose === 'shock') g.ellipse(0, -47, 4, 5 + Math.sin(lt * 20), 0, 0, TAU); else g.arc(0, -50, 5, 0.2, Math.PI - 0.2);
    pose === 'shock' ? g.fill() : g.stroke();
    g.restore();
  }

  function toonCat(g, x, y, s, lt, pop) {
    const { ink, mint, white } = TOON, k = Math.min(1.25, backEase(EX.clamp01(lt / 0.35), pop)), bob = Math.sin(lt * 5) * 3;
    g.save(); g.translate(x, y + bob); g.scale(s * (2 - k), s * k); g.lineWidth = 3 / s; g.strokeStyle = ink;
    g.fillStyle = mint; g.beginPath(); g.ellipse(0, 0, 34, 10, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = ink; g.beginPath(); g.ellipse(0, -22, 18, 15, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-13, -32); g.lineTo(-11, -48); g.lineTo(-3, -36); g.moveTo(13, -32); g.lineTo(11, -48); g.lineTo(3, -36); g.fill();
    g.fillStyle = white; g.beginPath(); g.arc(-6, -26, 4.5, 0, TAU); g.arc(6, -26, 4.5, 0, TAU); g.fill();
    g.fillStyle = ink; g.fillRect(-7, -28 + Math.sin(lt * 3) * 1.5, 3, 4); g.fillRect(5, -28 + Math.sin(lt * 3) * 1.5, 3, 4);
    g.fillStyle = TOON.yel; g.beginPath(); g.moveTo(-6, -58); g.lineTo(0, -66); g.lineTo(6, -58); g.lineTo(0, -61); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  function toonCaption(g, words, lt, cut, size, pop) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const step = cut * 0.8 / (words.length + 0.5), y0 = TOON.VH * 0.7 - (words.length - 1) * size * 0.55;
    for (let i = 0; i < words.length; i++) {
      const a = lt - i * step; if (a < 0) break;
      const k = backEase(EX.clamp01(a / 0.22), pop), last = i === words.length - 1 || lt < (i + 1) * step;
      g.save(); g.translate(TOON.VW / 2, y0 + i * size * 1.1); g.scale(k, k); g.rotate((i % 2 ? 1 : -1) * 0.04);
      g.font = `900 ${size}px ${FONT}`; g.lineWidth = size * 0.28; g.strokeStyle = TOON.ink; g.strokeText(words[i], 0, 0);
      g.fillStyle = last ? TOON.yel : TOON.white; g.fillText(words[i], 0, 0); g.restore();
    }
  }

  function toonShot(g, k, lt, t, st, L) {
    const s = SHOTS[k], cut = L.p.cut, cam = s.cam + st.px * L.p.parallax + Math.sin(t * 0.5) * 0.25 * L.p.parallax;
    const f = s.f * (1 + lt * 0.04), P = toonRoom(g, cam, f, t, 150 + (s.f > 400 ? 40 : 0));
    if (s.cat) { const c = P(s.cat[0], s.cat[1], s.cat[2]); toonCat(g, c[0], c[1], f / s.cat[2] / 52, lt, L.p.pop); }
    if (s.kid) {
      const hop = s.pose === 'jump' ? Math.max(0, Math.sin(EX.clamp01(lt / (cut * 1.3) + 0.35) * Math.PI)) * 0.9 : 0;
      const c = P(s.kid[0] + lt * 0.3 * (k === 4 ? -1 : 0), s.kid[1] + hop, s.kid[2]);
      toonKid(g, c[0], c[1], f / s.kid[2] / 52, s.pose, lt, L.p.pop);
    }
    toonCaption(g, s.words, lt, cut, L.p.caption, L.p.pop);
  }

  EX.add({
    cat: 'style', id: 'style-x-toon', title: '2D characters in 3D toon worlds: a vertical "what if" explainer', aka: 'trending on X, 2026; 2D in 3D, toon explainer, what if short, vertical reel, mid-action hook, word-by-word captions', tool: 'Canvas 2D (perspective room, flat characters, swipe cuts)', runs: 'CPU',
    notice: 'A big format on X in 2026 is the vertical "what if" short: flat 2D cartoon characters act inside a bright 3D toon set, with big captions timed word by word. People share them because the first frame is already in the middle of the action and a cut every one or two seconds leaves no moment to scroll away. Here the set drifts slowly in perspective behind fast overshoot acting, captions pop one word at a time and each cut swipes in; move the pointer for parallax and press to cut to the next shot.',
    use: 'short explainers, educational reels, story hooks, product what-ifs, vertical ads',
    params: [
      { key: 'cut', label: 'Shot length', min: 0.8, max: 3, step: 0.1, value: 1.5, unit: ' s' },
      { key: 'pop', label: 'Overshoot', min: 0, max: 4, step: 0.1, value: 2.2 },
      { key: 'parallax', label: 'Set parallax', min: 0, max: 2, step: 0.1, value: 0.8 },
      { key: 'caption', label: 'Caption size', min: 18, max: 36, step: 1, value: 28, unit: ' px' },
    ],
    prompt: 'STYLE RECIPE, 2D characters in a 3D toon world, vertical "what if" explainer (trending on X, 2026). Palette: sky blue #8ECAE6, sun yellow #FFD166, hot pink #EF476F, mint #06D6A0, ink #2B2D42, white #FFFFFF. Look: a bright saturated toon 3D set (a room, a street or a living X-ray of a body) in real perspective with bold ink outlines; flat-shaded 2D cartoon characters on top, simple readable shapes, big eyes. Format: 9:16, everything inside the safe area. Captions: big, centred, heavy sans serif in white with a thick ink stroke, {caption} high, timed word by word, the newest word in yellow. Motion: the first frame starts in the middle of the action; a hard cut or a fast swipe every {cut}; characters and captions pop in with overshoot {pop}; the 3D set drifts slowly with parallax {parallax} behind fast 2D acting. Narrative, not built to loop. Invent new characters, no existing shows or brands.',
    setup(stage, L) {
      const g = ctx2d(stage), V = canvas2d(TOON.VW, TOON.VH), v = ctx2d(V), B = canvas2d(18, 32), b = ctx2d(B);
      const st = { ptr: pointer(stage), seen: 0, skip: 0, px: 0 }, PX = (W - TOON.VW * H / TOON.VH) / 2, PW = TOON.VW * H / TOON.VH;
      return (t, dt) => {
        if (st.ptr.down !== st.seen) { st.seen = st.ptr.down; st.skip += L.p.cut - (t + st.skip) % L.p.cut; }
        st.px += ((st.ptr.on ? (st.ptr.x - W / 2) / W * 3 : 0) - st.px) * (1 - Math.exp(-dt * 4));
        const tt = t + st.skip, n = Math.floor(tt / L.p.cut), lt = tt - n * L.p.cut, k = n % SHOTS.length, sw = EX.ease.out(EX.clamp01(lt / 0.16));
        v.save(); toonShot(v, k, lt, t, st, L); v.restore();
        if (n > 0 && sw < 1) {
          v.save(); v.beginPath(); v.rect(TOON.VW * sw, 0, TOON.VW, TOON.VH); v.clip();
          v.translate(TOON.VW * sw * 0.5, 0); toonShot(v, (k + SHOTS.length - 1) % SHOTS.length, L.p.cut + lt, t, st, L); v.restore();
          v.fillStyle = TOON.white; v.fillRect(TOON.VW * sw - 3, 0, 6, TOON.VH);
        }
        b.drawImage(V, 0, 0, 18, 32);
        g.imageSmoothingEnabled = true; g.drawImage(B, 0, -H * 0.9, W, W * 32 / 18);
        g.fillStyle = 'rgba(14,16,30,0.55)'; g.fillRect(0, 0, W, H);
        g.drawImage(V, PX, 0, PW, H);
        g.strokeStyle = TOON.ink; g.lineWidth = 3; g.strokeRect(PX, 0, PW, H);
      };
    },
  });

  const HOLD = { cream: '#F4F1EA', sand: '#D9C9A3', blue: '#9FB7D9', rose: '#E8B4C8', ink: '#2A2D3A', white: '#FFFFFF', period: 9 };

  function bezierEase(x) {
    const x1 = 0.16, y1 = 1, x2 = 0.3, y2 = 1, B = (a, b, s) => 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
    let s = x;
    for (let i = 0; i < 8; i++) {
      const d = 3 * x1 * (1 - s) * (1 - s) + 6 * (x2 - x1) * s * (1 - s) + 3 * (1 - x2) * s * s;
      if (Math.abs(d) < 1e-6) break;
      s = EX.clamp01(s - (B(x1, x2, s) - x) / d);
    }
    return B(y1, y2, s);
  }

  function holdLand(g, r) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, HOLD.blue); sky.addColorStop(0.55, HOLD.rose); sky.addColorStop(0.8, HOLD.cream);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const sun = g.createRadialGradient(470, 120, 4, 470, 120, 200);
    sun.addColorStop(0, 'rgba(255,255,255,0.95)'); sun.addColorStop(0.15, 'rgba(244,241,234,0.7)'); sun.addColorStop(1, 'rgba(244,241,234,0)');
    g.fillStyle = sun; g.fillRect(0, 0, W, H);
    const cols = ['#B9B2CC', '#A796B8', '#8C7FA3', '#6A6585', HOLD.ink];
    for (let l = 0; l < 5; l++) {
      g.fillStyle = cols[l]; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) g.lineTo(x, 170 + l * 36 - 70 * Math.pow(EX.noise(x * 0.006 + l * 9, l), 2) * (1.2 - l * 0.15) - 18 * EX.noise(x * 0.03, l * 3));
      g.lineTo(W, H); g.closePath(); g.fill();
      g.fillStyle = 'rgba(244,241,234,0.22)'; g.fillRect(0, 150 + l * 36, W, 40);
    }
    g.strokeStyle = 'rgba(42,45,58,0.55)'; g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) { const x = 60 + r() * 260, y = 40 + r() * 90, s = 3 + r() * 5; g.beginPath(); g.moveTo(x - s, y - s * 0.4); g.quadraticCurveTo(x - s * 0.4, y - s * 0.5, x, y); g.quadraticCurveTo(x + s * 0.4, y - s * 0.5, x + s, y - s * 0.4); g.stroke(); }
  }

  function holdAngel(g, r) {
    const cx = 230, cy = 170;
    g.save(); g.translate(cx, cy);
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 26; i++) {
        const a = -0.2 - i * 0.075, len = 120 - i * 2.8 + r() * 8;
        g.save(); g.scale(side, 1); g.rotate(-a - 1.9);
        const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, HOLD.white); gr.addColorStop(1, i % 3 ? HOLD.cream : HOLD.sand);
        g.fillStyle = gr; g.strokeStyle = 'rgba(42,45,58,0.25)'; g.lineWidth = 0.8;
        g.beginPath(); g.ellipse(len * 0.5 + 10, 0, len * 0.5, 7 + i * 0.15, 0, 0, TAU); g.fill(); g.stroke(); g.restore();
      }
    }
    const robe = g.createLinearGradient(0, -20, 0, 120); robe.addColorStop(0, HOLD.white); robe.addColorStop(1, HOLD.blue);
    g.fillStyle = robe; g.beginPath(); g.moveTo(-14, -14); g.quadraticCurveTo(-40, 70, -30, 125); g.lineTo(30, 125); g.quadraticCurveTo(38, 70, 14, -14); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(42,45,58,0.3)'; g.lineWidth = 1;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-8 + i * 2.6, 0); g.quadraticCurveTo(-22 + i * 7, 70, -24 + i * 8, 124); g.stroke(); }
    g.fillStyle = '#F2D9C4'; g.beginPath(); g.arc(0, -28, 13, 0, TAU); g.fill();
    g.fillStyle = HOLD.sand; g.beginPath(); g.arc(0, -32, 14, Math.PI * 0.95, Math.PI * 2.05); g.quadraticCurveTo(18, 0, 10, 8); g.lineTo(-10, 8); g.quadraticCurveTo(-18, 0, -14, -30); g.fill();
    g.strokeStyle = '#E8B05A'; g.lineWidth = 2.5; g.shadowColor = HOLD.white; g.shadowBlur = 14;
    g.beginPath(); g.ellipse(0, -50, 18, 5, 0, 0, TAU); g.stroke();
    g.restore();
  }

  function holdArt(grid, noise) {
    const art = canvas2d(W, H), g = ctx2d(art), r = EX.rng(2026);
    holdLand(g, r); holdAngel(g, r);
    const blur = canvas2d(40, 23); ctx2d(blur).drawImage(art, 0, 0, 40, 23);
    const mask = canvas2d(W, H), m = ctx2d(mask), img = m.createImageData(W, H), d = img.data, rn = EX.rng(7);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, hole = x % grid === 0 && y % grid === 0, n = rn();
        const c = n < noise * 0.5 ? 120 + rn() * 135 : 244;
        d[i] = c; d[i + 1] = c - (c === 244 ? 3 : 0); d[i + 2] = c - (c === 244 ? 10 : 0); d[i + 3] = hole ? 0 : 255;
      }
    }
    m.putImageData(img, 0, 0);
    return { art, blur, mask };
  }

  function holdCaption(g, p, k, t) {
    const w = 168, x = W / 2 - w / 2, y = H - 50;
    g.fillStyle = 'rgba(42,45,58,0.78)'; g.beginPath(); g.roundRect(x, y, w, 34, 17); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 3; g.beginPath(); g.arc(x + 18, y + 17, 9, 0, TAU); g.stroke();
    g.strokeStyle = HOLD.white; g.beginPath(); g.arc(x + 18, y + 17, 9, -Math.PI / 2, -Math.PI / 2 + TAU * p); g.stroke();
    g.fillStyle = HOLD.white; g.font = `600 15px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.globalAlpha = 1 - k * 0.6 + Math.sin(t * 3) * 0.1 * (1 - k); g.fillText(k > 0.95 ? 'Release to hide' : 'Press and hold', x + 36, y + 18); g.globalAlpha = 1;
  }

  EX.add({
    cat: 'style', id: 'style-x-holdreveal', title: 'Press-and-hold hidden reveal: a winged figure behind the static', aka: 'trending on X, 2026; press and hold trend, hidden image, tap to reveal, dither mask, X native format', tool: 'Canvas 2D (pixel grid mask, eased reveal from the press point)', runs: 'CPU',
    notice: 'In July 2026 a "press and hold" trend spread on X: the preview looks faint and staticky, and a long press shows a sharp hidden picture, first in Japanese illustrator communities. People share it because the reveal is a small game that only works in the app, and the hidden picture rewards the hold. Here a cream grid mask with regular transparent pixels hides a fantasy scene; hold the pointer and the mask dissolves from that point with a slow cubic-bezier(0.16, 1, 0.3, 1) ease-out, and release scrambles it again.',
    use: 'social teasers, reveal posts, launch countdowns, interactive galleries, spoiler covers',
    params: [
      { key: 'reveal', label: 'Reveal time', min: 0.4, max: 2.5, step: 0.1, value: 1.2, unit: ' s' },
      { key: 'grid', label: 'Pixel grid', min: 2, max: 6, step: 1, value: 3, unit: ' px', restart: true },
      { key: 'noise', label: 'Static', min: 0, max: 1, step: 0.05, value: 0.5, restart: true },
      { key: 'blur', label: 'Preview blur', min: 0, max: 1, step: 0.05, value: 0.7 },
    ],
    prompt: 'STYLE RECIPE, press-and-hold hidden reveal (X native format, 2026). Palette: cream #F4F1EA, sand #D9C9A3, dusk blue #9FB7D9, rose #E8B4C8, ink #2A2D3A, white #FFFFFF. Hidden image: a sharp, detailed fantasy picture, a winged figure with a halo over layered misty mountains at sunrise, soft pastel light. Preview: the picture is almost hidden under a cream mask with regularly spaced transparent pixels every {grid}, static noise {noise} and a soft blur {blur}, so it looks faint and staticky. A small pill caption "Press and hold" with a progress ring. Motion: pressing and holding dissolves the mask from the press point over {reveal} with a slow ease-out cubic-bezier(0.16, 1, 0.3, 1), then the image holds; release re-scrambles fast with flickering static. As a loop: hidden, hold, reveal, hold, re-scramble. Invent the image, do not copy an existing artwork.',
    setup(stage, L) {
      const g = ctx2d(stage), A = holdArt(L.p.grid, L.p.noise), st = { ptr: pointer(stage), r: 0, ox: 230, oy: 170 };
      return (t, dt) => {
        const idle = performance.now() - st.ptr.last > 4000, ph = t % HOLD.period, auto = ph > 1.8 && ph < 6.8;
        const want = st.ptr.held || (idle && auto);
        if (st.ptr.held) { st.ox = st.ptr.x; st.oy = st.ptr.y; } else if (idle && ph < 1.8) { st.ox = 230; st.oy = 170; }
        st.r = EX.clamp01(st.r + (want ? dt / L.p.reveal : -dt / 0.35));
        const k = want ? bezierEase(st.r) : st.r * st.r;
        g.globalAlpha = 1; g.drawImage(A.blur, 0, 0, W, H);
        g.globalAlpha = 1 - L.p.blur; g.drawImage(A.art, 0, 0); g.globalAlpha = 1;
        if (k > 0.001) { g.save(); g.beginPath(); g.arc(st.ox, st.oy, k * 760, 0, TAU); g.clip(); g.drawImage(A.art, 0, 0); g.restore(); }
        if (k < 0.999) {
          const j = Math.floor(t * 24) % 4, jx = (j % 2) * L.p.grid * (want ? 0 : 1), jy = (j >> 1) * (want ? 0 : 1);
          g.globalAlpha = 1 - k; g.drawImage(A.mask, -jx, -jy); g.drawImage(A.mask, W - jx, -jy); g.globalAlpha = 1;
        }
        holdCaption(g, st.r, k, t);
      };
    },
  });
})();
