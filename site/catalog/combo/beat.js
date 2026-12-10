/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards on a beat clock: a ray-marched sculpture, kinetic type and a step sequencer that read one 16th-note grid.
(function () {
  const { C } = EX;
  const G = EX.G;
  const W = 640, H = 360, TAU = Math.PI * 2;
  const pos = (e, stage) => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height]; };
  const hexLin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  const shade = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  const env = (S, T, vol, dec) => { const g = S.ac.createGain(); g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(0.0008, T + dec); g.connect(S.out); return g; };
  function kick(S, T, vol) {
    const o = S.ac.createOscillator(), g = env(S, T, vol, 0.42);
    o.frequency.setValueAtTime(160, T); o.frequency.exponentialRampToValueAtTime(43, T + 0.12);
    o.connect(g); o.start(T); o.stop(T + 0.45);
  }
  function noise(S, T, type, f, q, vol, dec) {
    const b = S.ac.createBufferSource(), fl = S.ac.createBiquadFilter(), g = env(S, T, vol, dec);
    b.buffer = S.buf; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    b.connect(fl); fl.connect(g); b.start(T, (T * 7.31) % 0.8); b.stop(T + dec + 0.03);
  }
  function tone(S, T, type, f, vol, dec) {
    const o = S.ac.createOscillator(), g = env(S, T, vol, dec);
    o.type = type; o.frequency.setValueAtTime(f, T); o.connect(g); o.start(T); o.stop(T + dec + 0.03);
  }
  const VOICE = [
    (S, T, v) => kick(S, T, v),
    (S, T, v) => { noise(S, T, 'bandpass', 1900, 0.7, 0.6 * v, 0.17); tone(S, T, 'triangle', 185, 0.3 * v, 0.09); },
    (S, T, v) => noise(S, T, 'highpass', 7600, 0.7, 0.22 * v, 0.045),
    (S, T, v) => { for (let j = 0; j < 3; j++) noise(S, T + j * 0.011, 'bandpass', 1250, 1.1, 0.5 * v, j === 2 ? 0.16 : 0.012); },
  ];

  function startKit(S) {
    if (S.ac) return;
    const ac = (S.ac = new AudioContext()), comp = ac.createDynamicsCompressor();
    S.out = ac.createGain(); S.out.gain.value = 0.7; S.out.connect(comp); comp.connect(ac.destination);
    S.buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = S.buf.getChannelData(0), r = EX.rng(3);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    S.next = -1; S.timer = setInterval(() => tickKit(S), 25);
  }
  function stopKit(S) { if (!S.ac) return; clearInterval(S.timer); S.ac.close(); S.ac = null; }
  function tickKit(S) {
    const ac = S.ac, L = S.L, now = performance.now();
    if (!ac) return;
    if (!L.vis || L.paused || now - S.stamp > 250) { if (ac.state === 'running') ac.suspend(); return; }
    if (ac.state === 'suspended') { ac.resume(); return; }
    const rate = Math.max(0.05, S.rate), b = S.beat + (now - S.stamp) / 1000 * rate, ahead = b + 0.12 * rate;
    if (S.next < 0 || S.timeOf(S.next) < b - 0.1 || S.timeOf(S.next) > b + 1) S.next = Math.max(0, Math.ceil(b * 4));
    for (let i = 0; i < 16 && S.timeOf(S.next) <= ahead; i++, S.next++) S.hit(S, S.next, ac.currentTime + Math.max(0, (S.timeOf(S.next) - b) / rate));
  }
  function kitFor(L, hit, timeOf) {
    if (!L.kit) L.kit = { L, ac: null, out: null, buf: null, timer: 0, next: -1, beat: 0, stamp: 0, rate: 2, hit, timeOf };
    const S = L.kit; S.hit = hit; S.timeOf = timeOf; S.next = -1;
    return S;
  }
  const sync = (S, beat, rate) => { S.beat = beat; S.rate = rate; S.stamp = performance.now(); };
  const soundButtons = () => [{ label: 'Sound off', on: true, fn: L => L.kit && stopKit(L.kit) }, { label: 'Sound on', fn: L => L.kit && startKit(L.kit) }];

  const noGL = ctx => () => {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = C.cream; ctx.textAlign = 'center';
    ctx.font = '16px "Segoe UI", sans-serif'; ctx.fillText('This card needs WebGL2, which this browser does not offer.', W / 2, H / 2);
  };

  const SCULPT_FS = `uniform float uKick,uSat,uTwist,uMorph,uShA,uShB,uFlash,uRing,uRingA,uHat,uYaw,uPitch;
uniform vec3 uColA,uColB,uBg; uniform vec2 uShake; float gMat;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float shape(float i,vec3 p){
  if(i<.5) return length(p)-.8;
  if(i<1.5){vec3 q=abs(p)-vec3(.55);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.15;}
  if(i<2.5){vec2 t=vec2(length(p.xy)-.56,p.z);return length(t)-.27;}
  vec3 q=abs(p);return (q.x+q.y+q.z-1.08)*.57735-.05;}
float map(vec3 p){
  float sy=1.-.42*uKick, sx=inversesqrt(max(sy,.25));
  vec3 q=p-vec3(0.,-1.+.84*sy+max(0.,-uKick)*.5,0.);
  q.xz*=rot(uTwist*q.y*1.7+uT*.35); q/=vec3(sx,sy,sx);
  float d=mix(shape(uShA,q),shape(uShB,q),uMorph)*min(sx,sy);
  d+=uHat*.016*sin(q.x*13.+uT*5.)*sin(q.y*13.)*sin(q.z*13.+uT*3.);
  float s=1e5;
  for(int i=0;i<6;i++){float fi=float(i),a=uT*.55+fi*1.0472+.4*sin(uT*.3+fi);
    vec3 c=vec3(cos(a)*1.3,.1+.42*sin(uT*.9+fi*2.1),sin(a)*1.3)*uSat+vec3(0.,-.25,0.);
    s=min(s,length(p-c)-(.15+.06*fract(fi*.618)));}
  float k=.34,h=clamp(.5+.5*(s-d)/k,0.,1.); gMat=h; return mix(s,d,h)-k*h*(1.-h);}
float shadow(vec3 ro,vec3 rd){float r=1.,t=.04;for(int i=0;i<28;i++){float h=map(ro+rd*t);r=min(r,9.*h/t);t+=clamp(h,.03,.3);if(r<.01||t>5.)break;}return clamp(r,0.,1.);}
vec3 backdrop(vec2 uv){return uBg*(.62+.5*smoothstep(-.5,.55,uv.y))*(1.-.25*abs(uv.x));}
vec3 shadeObj(vec3 p,vec3 rd,vec3 lp,float mt){
  vec2 e=vec2(.0015,-.0015); vec3 n=normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
  vec3 alb=mix(uColB,uColA,mt); float dif=max(dot(n,lp),0.), sh=shadow(p+n*.02,lp);
  float ao=0.; for(int i=1;i<5;i++){float h=.07*float(i);ao+=(h-map(p+n*h))/float(i);} ao=clamp(1.-2.2*ao,0.,1.);
  float fr=pow(1.-max(dot(n,-rd),0.),3.); vec3 hv=normalize(lp-rd);
  vec3 c=alb*(dif*sh*1.25+uBg*.55*(.55+.45*n.y)*ao+.08*ao);
  c+=mix(uBg,vec3(1),.35)*fr*.55*ao+vec3(1.)*pow(max(dot(n,hv),0.),40.)*.45*sh;
  return c;}
void main(){
  vec2 uv=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
  vec3 ta=vec3(uShake.x,-.3+uShake.y,0.);
  vec3 ro=ta+5.5*vec3(sin(uYaw)*cos(uPitch),sin(uPitch),cos(uYaw)*cos(uPitch));
  vec3 ww=normalize(ta-ro),uu=normalize(cross(ww,vec3(0,1,0))),vv=cross(uu,ww);
  vec3 rd=normalize(uv.x*uu+uv.y*vv+1.85*ww), lp=normalize(vec3(-.55,1.,.45));
  vec3 col=backdrop(uv);
  float t=1.5; bool hit=false;
  for(int i=0;i<84;i++){float d=map(ro+rd*t);if(d<.0015){hit=true;break;}t+=d*.8;if(t>10.)break;}
  float mt=gMat, tf=rd.y<0.?(-1.-ro.y)/rd.y:1e9;
  if(hit&&t<tf) col=shadeObj(ro+rd*t,rd,lp,mt);
  else if(tf<1e8){vec3 p=ro+rd*tf; float r=length(p.xz);
    float sh=shadow(p+vec3(0,.01,0),lp), ao=clamp(map(p)*1.6+.25,0.,1.);
    vec3 fc=uBg*.82*(.45+.55*sh)*(.55+.45*ao)+mix(uColA,uColB,.5)*.12*exp(-r*1.4);
    fc+=uColA*.7*exp(-pow((r-uRing)*11.,2.))*uRingA+uColB*.35*exp(-pow((r-uRing*.7)*16.,2.))*uRingA;
    col=mix(fc,col,smoothstep(4.5,9.,tf));}
  col*=1.+uFlash*.3; col+=uColA*uFlash*.05;
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
  col=pow(clamp(col,0.,1.),vec3(.4545))*(1.-.28*dot(uv,uv));
  o=vec4(col+(hash21(vUv*uRes+fract(uT)*91.)-.5)*.014,1.);}`;

  const BARS = [[C.coral, C.amber, '#2a2760'], [C.cyan, C.cream, '#ff7a52'], [C.cream, C.coral, '#1f5560'], [C.violet, C.green, '#ffc24a']].map(b => b.map(hexLin));
  const SHAPES = ['SPHERE', 'CUBE', 'RING', 'OCTA'];
  const BASS = [55, 43.65, 65.41, 49];

  function sculptHit(S, s, T) {
    const q = s % 16;
    if (q % 4 === 0) VOICE[0](S, T, 1);
    if (q === 4 || q === 12) { VOICE[1](S, T, 0.9); VOICE[3](S, T, 0.45); }
    VOICE[2](S, T, q % 4 === 2 ? 0.9 : 0.35);
    if (q % 4 === 2) tone(S, T, 'triangle', BASS[Math.floor(s / 16) % 4], 0.45, 0.2);
    if (s % 64 === 0) noise(S, T, 'highpass', 5200, 0.5, 0.3, 1.3);
  }

  function sculptUniforms(u, beat, t, p, cam) {
    const n = Math.floor(beat), ph = beat - n, bib = n % 4, bar = Math.floor(n / 4), sb = beat - bar * 4;
    const man = beat - cam.hit, since = man >= 0 && man < ph ? man : ph, down = bib === 0 || since !== ph ? 1 : 0.5;
    u.uKick = p.pump * (Math.exp(-since * 5) * Math.cos(since * TAU * 1.4) - 0.3 * EX.ease.inExpo(EX.seg(ph, 0.6, 1)));
    let sat = 0.3 + 0.7 * EX.ease.back(EX.clamp01(sb / 0.7));
    sat = EX.lerp(sat, 0.28, EX.ease.inOut(EX.seg(sb, 3.3, 4))) * (1 - 0.1 * Math.exp(-since * 7));
    u.uSat = sat;
    const sn = bib % 2 === 1 ? ph : ph + 1;
    u.uTwist = p.twist * 1.15 * Math.exp(-sn * 3.2) * Math.cos(sn * TAU * 1.1);
    u.uHat = Math.exp(-((beat * 2) % 1) * 9);
    u.uMorph = EX.ease.inOut(EX.seg(sb, 3.3, 4)); u.uShA = bar % 4; u.uShB = (bar + 1) % 4;
    u.uFlash = Math.exp(-since * 11) * down;
    u.uRing = 0.95 + since * 3.4; u.uRingA = Math.pow(1 - EX.clamp01(since), 2) * down;
    const amp = p.shake * Math.exp(-since * 7) * down;
    u.uShake[0] = (EX.noise(t * 23, 1.3) - 0.5) * 0.4 * amp; u.uShake[1] = (EX.noise(t * 23, 7.1) - 0.5) * 0.4 * amp;
    const f = EX.ease.out(EX.clamp01(sb / 0.18)), a = BARS[(bar + 3) % 4], b = BARS[bar % 4];
    for (let i = 0; i < 3; i++) { u.uColA[i] = EX.lerp(a[0][i], b[0][i], f); u.uColB[i] = EX.lerp(a[1][i], b[1][i], f); u.uBg[i] = EX.lerp(a[2][i], b[2][i], f); }
    u.uYaw = cam.yaw + 0.5 * Math.sin(t * 0.21); u.uPitch = cam.pitch; u.uT = t;
    return bar;
  }

  function sculptHud(ctx, beat, bpm, bar) {
    const n = Math.floor(beat), bib = n % 4, ph = beat - n;
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.font = '600 11px "Segoe UI", sans-serif'; ctx.letterSpacing = '2px';
    ctx.textAlign = 'left'; ctx.fillText(`${bpm} BPM`, 22, 30);
    ctx.textAlign = 'right'; ctx.fillText(`${SHAPES[bar % 4]}  >  ${SHAPES[(bar + 1) % 4]}`, W - 22, 30);
    for (let i = 0; i < 4; i++) {
      const on = i === bib, r = on ? 5 + 3 * Math.exp(-ph * 8) : 3;
      ctx.globalAlpha = on ? 1 : i < bib ? 0.6 : 0.3; ctx.beginPath(); ctx.arc(28 + i * 16, H - 26, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function sculptPointer(stage, cam) {
    stage.style.touchAction = 'pan-y';
    stage.onpointerdown = e => { const [x, y] = pos(e, stage); cam.drag = true; cam.lx = x; cam.ly = y; cam.hit = cam.beat; };
    stage.onpointermove = e => {
      if (!cam.drag) return;
      const [x, y] = pos(e, stage);
      cam.yaw -= (x - cam.lx) * 0.009; cam.pitch = Math.min(0.75, Math.max(0.04, cam.pitch + (y - cam.ly) * 0.006)); cam.lx = x; cam.ly = y;
    };
    stage.onpointerup = stage.onpointerleave = () => { cam.drag = false; };
  }

  EX.add({
    cat: 'combo', id: 'combo-beat-sculpture', title: 'Kick-pumped clay sculpture', aka: 'beat-synced 3D, music visualizer sculpture, VJ loop, kick squash, bass pump', tool: 'GLSL fragment shader (ray-marched smooth-min SDFs) driven by a 120 BPM clock', runs: 'GPU',
    mix: ['g2-lavalamp', 'sdfmorph', 'au2-drummotion'],
    notice: 'A clay sculpture in a seamless studio sweep that plays a four-bar groove: every kick squashes the core flat and springs it back taller, every snare wrings it with a twist, and the hi-hats shiver its surface. The ray-marched smooth-min blobs of the lava lamp are the body, the drum-to-motion vocabulary decides what each hit does, and on the last beat of each bar the six satellites are swallowed while the core morphs (sphere, cube, ring, octahedron) into the next shape and color, then burst out on the downbeat.',
    use: 'music videos and visualizers, VJ loops, album and playlist art, product hero shots that need energy, teaching how sound maps to motion',
    params: [
      { key: 'bpm', label: 'Tempo', min: 80, max: 160, step: 1, value: 120, unit: ' BPM' },
      { key: 'pump', label: 'Kick squash', min: 0, max: 0.8, step: 0.05, value: 0.45 },
      { key: 'twist', label: 'Snare twist', min: 0, max: 1.5, step: 0.05, value: 0.7 },
      { key: 'shake', label: 'Camera shake', min: 0, max: 1, step: 0.05, value: 0.5 },
      { key: 'scale', label: 'Render scale', min: 0.4, max: 1, step: 0.05, value: 1, unit: 'x' },
    ],
    prompt: 'Ray-marched clay sculpture in a seamless studio sweep, locked to a {bpm} drum clock: a core shape joined to six orbiting satellite blobs with a smooth minimum (k 0.34). Every kick squashes the core by {pump} with volume kept and a spring back past rest, a stretch-up anticipation before each hit, a floor shockwave ring, a hit flash and camera shake {shake}. Snares on 2 and 4 twist it by {twist} with a decaying wobble, 8th-note hats add a fine surface ripple. On beat 4 of each bar the satellites are pulled in while the core morphs sphere, cube, ring, octahedron, then they burst out with overshoot on the downbeat as the palette cuts (coral and amber on indigo, cyan on coral, cream on teal, violet on amber). Drag to orbit, click to fire an extra hit, render scale {scale}.',
    controls: soundButtons(),
    setup(stage, L) {
      const ctx = stage.getContext('2d');
      if (!G.gl) return noGL(ctx);
      const prog = G.prog(SCULPT_FS), cam = { yaw: 0.35, pitch: 0.3, drag: false, lx: 0, ly: 0, hit: -9, beat: 0 };
      const u = { uT: 0, uShake: [0, 0], uColA: [0, 0, 0], uColB: [0, 0, 0], uBg: [0, 0, 0] };
      const kit = kitFor(L, sculptHit, s => s / 4);
      sculptPointer(stage, cam);
      ctx.imageSmoothingQuality = 'high';
      return (t, dt) => {
        cam.beat += dt * L.p.bpm / 60; sync(kit, cam.beat, L.p.bpm / 60 * L.speed);
        const s = L.p.scale || 1, w = Math.round(W * s), h = Math.round(H * s), bar = sculptUniforms(u, cam.beat, t, L.p, cam);
        G.draw(prog, null, u, w, h);
        ctx.drawImage(G.canvas, 0, G.canvas.height - h, w, h, 0, 0, W, H);
        sculptHud(ctx, cam.beat, L.p.bpm, bar);
      };
    },
  });

  const ENTR = ['slam', 'split', 'stretch', 'wipe', 'drop', 'flip'];
  const PHRASES = ['FEEL THE KICK LAND CUT ON THE SNARE HOLD FOR THE DROP THREE TWO ONE GO', 'SLAM SPLIT STRETCH WIPE DROP FLIP ON CUE ONE WORD PER BEAT NEVER MISS THE ONE',
    'TYPE THAT KEEPS TIME HARD CUTS SOFT MOVES PUNCH IN ON ONE AND LOOP IT BACK'].map(s => s.split(' '));
  const SCHEMES = [[C.navy, C.cream, C.coral], [C.coral, C.navy, C.cream], [C.cream, C.navy, C.coral], [C.amber, C.navy, C.cream], [C.violet, C.cream, C.navy], [C.cyan, C.navy, C.cream], [C.bg, C.coral, C.cream], [C.green, C.navy, C.cream]]
    .map(s => [s[0], s[1], s[2], shade(s[0], 0.62)]);
  const FINAL = [C.coral, C.cream, C.navy, shade(C.coral, 0.6)];
  const TYPE_FONT = px => `700 ${px.toFixed(1)}px Bahnschrift, "Segoe UI", sans-serif`;
  const DUR = 0.26;

  const pick = n => { const r = EX.rng(n * 7919 + 17); return [Math.floor(r() * ENTR.length), Math.floor(r() * SCHEMES.length)]; };
  function look(K, n) {
    const words = PHRASES[Math.floor(n / 16) % PHRASES.length], w = words[n % 16], named = ENTR.indexOf(w.toLowerCase());
    const [e0, s0] = pick(n), [e1, s1] = pick(n - 1);
    K.word = w; K.entr = named >= 0 ? named : (e0 === e1 ? (e0 + 1) % ENTR.length : e0);
    K.col = n % 16 === 15 ? FINAL : SCHEMES[s0 === s1 ? (s0 + 1) % SCHEMES.length : s0];
    K.n = n;
  }
  function measure(K, g) {
    let m = K.cache.get(K.word);
    if (!m) { g.font = TYPE_FONT(100); const tm = g.measureText(K.word); m = [tm.width, tm.actualBoundingBoxAscent]; K.cache.set(K.word, m); }
    K.px = Math.min(200, 100 * 540 / m[0], 100 * 210 / m[1]); K.w = m[0] * K.px / 100; K.capH = m[1] * K.px / 100;
    g.font = TYPE_FONT(K.px); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  }
  function face(K, g, str, x, y) {
    const by = y + K.capH / 2;
    g.fillStyle = K.col[3];
    for (let i = K.depth; i >= 1; i--) g.fillText(str, x + K.dx * i, by + K.dy * i);
    g.fillStyle = K.col[1]; g.fillText(str, x, by);
  }
  function scaledFace(K, g, sx, sy) { g.save(); g.scale(sx, sy); face(K, g, K.word, 0, 0); g.restore(); }
  function clipHalf(K, g, top, x) { g.save(); g.beginPath(); g.rect(-W, top ? -H : 0, 2 * W, H); g.clip(); face(K, g, K.word, x, 0); g.restore(); }
  function dropLetters(K, g, p) {
    const n = K.word.length; let x = -K.w / 2;
    g.textAlign = 'left';
    for (let i = 0; i < n && i < 16; i++) {
      const ch = K.word[i], cw = g.measureText(ch).width, q = EX.clamp01(p * 1.7 - i * 0.7 / n), sp = 1 - Math.exp(-6 * q) * Math.cos(10 * q);
      if (q > 0) { g.save(); g.translate(x, -(1 - sp) * 260); g.scale(1 + 0.25 * (1 - sp), 1 - 0.2 * (1 - sp)); face(K, g, ch, 0, 0); g.restore(); }
      x += cw;
    }
    g.textAlign = 'center';
  }
  const ENTRANCE = [
    (K, g, p) => {
      const e = EX.ease.expo(p), s = EX.lerp(3.6, 1, e);
      g.globalAlpha = 0.18;
      for (let i = 3; i >= 1 && p < 1; i--) { const sp = EX.lerp(3.6, 1, EX.ease.expo(Math.max(0, p - i * 0.06))); g.save(); g.scale(sp, sp); g.fillStyle = K.col[1]; g.fillText(K.word, 0, K.capH / 2); g.restore(); }
      g.globalAlpha = 1; scaledFace(K, g, s, s);
    },
    (K, g, p) => {
      const e = 1 - EX.ease.back(p);
      clipHalf(K, g, true, -e * W * 0.9); clipHalf(K, g, false, e * W * 0.9);
      g.fillStyle = K.col[2]; const lw = (K.w + 40) * EX.ease.out(EX.seg(p, 0.2, 0.8)) * (1 - EX.seg(p, 0.8, 1)); g.fillRect(-lw / 2, -2, lw, 4);
    },
    (K, g, p) => { const sp = 1 - Math.exp(-7 * p) * Math.cos(13 * p), sx = Math.max(0.05, sp); scaledFace(K, g, sx, Math.min(2.6, 1 / Math.sqrt(sx))); },
    (K, g, p) => {
      const a = EX.ease.inOut(EX.seg(p, 0, 0.45)), b = EX.ease.inOut(EX.seg(p, 0.45, 1)), bw = K.w + 50, x0 = -bw / 2;
      if (p >= 0.45) face(K, g, K.word, 0, 0);
      g.fillStyle = K.col[2]; g.fillRect(x0 + b * bw, -K.capH / 2 - 22, (a - b) * bw, K.capH + 44);
    },
    (K, g, p) => dropLetters(K, g, p),
    (K, g, p) => { const sp = 1 - Math.exp(-6 * p) * Math.cos(11 * p); scaledFace(K, g, 1, Math.abs(sp) < 0.02 ? 0.02 : sp); },
  ];

  function typeGraphic(K, g, sec, bib) {
    g.fillStyle = K.col[2];
    if (bib === 0) {
      const r = 168 * EX.ease.back(EX.clamp01(sec / 0.32));
      g.globalAlpha = 0.9; g.beginPath(); g.arc(70, -18, r, 0, TAU); g.fill(); g.globalAlpha = 1;
      return;
    }
    const lw = (K.w + 30) * EX.ease.expo(EX.clamp01(sec / 0.35)), y = K.capH / 2 + 26;
    g.fillRect(-lw / 2, -y - 4, lw, 4); g.fillRect(-lw / 2, y, lw, 4);
  }
  function typeHud(K, g, beat, bpm) {
    const n = Math.floor(beat), q = n % 16;
    g.fillStyle = K.col[1]; g.font = '600 11px "Segoe UI", sans-serif'; g.letterSpacing = '2px'; g.textBaseline = 'alphabetic';
    g.globalAlpha = 0.75; g.textAlign = 'left'; g.fillText(`BAR ${Math.floor(q / 4) + 1} / 4   BEAT ${q % 4 + 1}`, 22, 30);
    g.textAlign = 'right'; g.fillText(`${bpm} BPM`, W - 22, 30); g.letterSpacing = '0px';
    for (let i = 0; i < 16; i++) {
      g.globalAlpha = i === q ? 1 : i < q ? 0.55 : 0.18; g.fillStyle = i === q ? K.col[2] : K.col[1];
      g.fillRect(22 + i * 36 + (i >> 2) * 6, H - 26, 31, i === q ? 6 : 3);
    }
    g.globalAlpha = 1;
  }
  function typeFrame(K, g, t, beat, p) {
    const bl = 60 / p.bpm, n = Math.floor(beat), st = K.stutter, inSt = beat >= st[0] && beat < st[1];
    const lp = inSt ? (beat - st[0]) % 0.25 : beat - n, sec = lp * bl, bib = n % 4;
    look(K, n); measure(K, g);
    if (inSt && Math.floor((beat - st[0]) * 4) % 2 === 1) K.col = [K.col[1], K.col[0], K.col[2], shade(K.col[1], 0.62)];
    g.fillStyle = K.col[0]; g.fillRect(0, 0, W, H);
    const big = bib === 0 || n % 16 === 15, z = 1 + p.punch * (big ? 0.22 : 0.07) * Math.exp(-sec * 9), sh = p.punch * 9 * Math.exp(-sec * 14) * (big ? 1 : 0.4);
    const pull = K.pull;
    g.save(); g.translate(W / 2 + (EX.noise(t * 30, 2) - 0.5) * sh - pull[0] * 14, H / 2 - 4 + (EX.noise(t * 30, 9) - 0.5) * sh - pull[1] * 10); g.scale(z, z);
    typeGraphic(K, g, sec, bib);
    K.depth = Math.round(p.depth); K.dx = Math.cos(K.ang); K.dy = Math.sin(K.ang);
    const push = 1 + 0.035 * (beat - n);
    g.scale(push, push);
    ENTRANCE[K.entr](K, g, EX.clamp01(sec / DUR));
    g.restore();
    typeHud(K, g, beat, p.bpm);
  }

  function typeHit(S, s, T) {
    const q = s % 16, r = s % 64;
    if (q === 0 || q === 8 || q === 10 || r === 60) VOICE[0](S, T, 1);
    if (q === 4 || q === 12) VOICE[1](S, T, 0.9);
    if (s % 2 === 0) VOICE[2](S, T, q % 4 === 2 ? 0.9 : 0.45);
    if (r >= 56 && r < 60) VOICE[1](S, T, 0.3 + (r - 56) * 0.15);
    if (r === 0) noise(S, T, 'highpass', 5000, 0.5, 0.32, 1.4);
    if (q % 4 === 0) tone(S, T, 'square', [196, 220, 247, 294][(s >> 4) % 4] * (r === 60 ? 2 : 1), 0.06, 0.12);
  }

  EX.add({
    cat: 'combo', id: 'combo-beat-wordcut', title: 'Beat-cut kinetic type', aka: 'kinetic typography, lyric video, word-per-beat edit, type cut to music, hype reel titles', tool: 'Canvas 2D (beat clock, six entrance functions, long-shadow type)', runs: 'CPU',
    mix: ['captions', 'mg2-smear', 'maskreveal'],
    notice: 'One word lands on every beat of a four-bar phrase, and each cut brings a new color field and a new entrance: slam (with smear multiples), split halves that clip through a mask, a spring stretch, a bar wipe, letters that drop one by one, and a flip. The word-by-word caption timing gives the clock, the smear and mask tricks give each entrance its snap, and the downbeat adds a punch-in zoom, a disc and a shake, while the last word of each phrase gets the biggest hit. Words named after a move perform it: SLAM slams, SPLIT splits.',
    use: 'lyric videos, hype reels and trailers, social ads cut to music, event openers, any edit where the words must feel the beat',
    params: [
      { key: 'bpm', label: 'Tempo', min: 80, max: 150, step: 1, value: 120, unit: ' BPM' },
      { key: 'punch', label: 'Downbeat punch', min: 0, max: 1.5, step: 0.05, value: 1 },
      { key: 'depth', label: 'Shadow depth', min: 0, max: 18, step: 1, value: 10, unit: ' px' },
    ],
    prompt: 'Kinetic typography cut to a {bpm} beat: one uppercase Bahnschrift word per beat in a four-bar, 16-word phrase, every beat a hard cut to a new flat color field from coral, amber, cyan, violet, green, navy and cream. Each word gets its own 0.26 s entrance chosen without repeats: slam from 3.6x scale with three smear multiples, two halves that slide in through a mask and meet, a spring stretch, a solid bar wipe, letters that drop one by one with squash, a flip on a spring. Downbeats punch in (zoom {punch}) with a disc behind the word and a short shake, other beats draw two rules; a {depth} long shadow follows the pointer. The last word of the phrase gets the biggest hit on a coral field. Click to stutter the word in 16ths.',
    controls: soundButtons(),
    setup(stage, L) {
      const g = /** @type {CanvasRenderingContext2D} */ (stage.getContext('2d'));
      const K = { cache: new Map(), stutter: [-1, -1], pull: [0, 0], ang: 0.9, aim: [0, 0, -9], beat: 0, word: '', entr: 0, col: SCHEMES[0], n: 0, px: 100, w: 0, capH: 0, depth: 0, dx: 0, dy: 0 };
      const kit = kitFor(L, typeHit, s => s / 4);
      stage.onpointermove = e => { const [x, y] = pos(e, stage); K.aim[0] = x; K.aim[1] = y; K.aim[2] = K.beat; };
      stage.onpointerdown = e => { const [x, y] = pos(e, stage); K.aim[0] = x; K.aim[1] = y; K.stutter[0] = K.beat; K.stutter[1] = Math.floor(K.beat) + 1; };
      return (t, dt) => {
        K.beat += dt * L.p.bpm / 60; sync(kit, K.beat, L.p.bpm / 60 * L.speed);
        const live = K.beat - K.aim[2] < 6, tx = live ? (K.aim[0] - W / 2) / W : -0.3 + 0.25 * Math.sin(t * 0.5), ty = live ? (K.aim[1] - H / 2) / H : -0.35;
        const k = Math.min(1, dt * 6);
        K.pull[0] += (tx - K.pull[0]) * k; K.pull[1] += (ty - K.pull[1]) * k;
        K.ang = Math.atan2(-K.pull[1] + 0.001, -K.pull[0]);
        typeFrame(K, g, t, K.beat, L.p);
      };
    },
  });

  const SQ = { x0: 66, y0: 274, cw: 34, rh: 20, top: 264 };
  const NX = 80, NY = 45, CELL = 8, NP = 640, NR = 32;
  const ROW = [C.coral, C.amber, C.cyan, C.green];
  const ROW_NAME = ['KICK', 'SNARE', 'HAT', 'CLAP'];
  const ROW_Y = [150, 96, 48, 206];
  const IMP = [[4, -1.4], [3, 1], [2, 0.6], [3, -1.1]];
  const BURST = [[26, 3.4, 0.9], [18, 4.6, 0.55], [9, 2.4, 0.45], [16, 3, 0.8]];
  const RING_R = [130, 70, 34, 96];
  const START = [[0, 3, 8, 11], [4, 12], [2, 6, 10, 14, 15], [7, 13]];
  const stepTime = (s, swing) => (s + (s & 1) * swing) / 4;

  function makeField() {
    const F = { h0: new Float32Array(NX * NY), h1: new Float32Array(NX * NY), acc: 0, n: 0, x: new Float32Array(4096), y: new Float32Array(4096), idx: new Int32Array(4096), fx: new Float32Array(4096), fy: new Float32Array(4096), base: new Float32Array(4096), b: new Uint8Array(4096), r: new Float32Array(4096) };
    const a = 0.3, s = 9, ca = Math.cos(a), sa = Math.sin(a);
    for (let iy = -50; iy <= 50; iy++) for (let ix = -50; ix <= 50; ix++) {
      const x = W / 2 + (ix * ca - iy * sa) * s, y = H / 2 + (ix * sa + iy * ca) * s;
      if (x < 5 || x > W - 5 || y < 5 || y > SQ.top || F.n >= 4096) continue;
      const gx = x / CELL - 0.5, gy = y / CELL - 0.5, i0 = Math.floor(gx), j0 = Math.floor(gy), k = F.n++;
      F.x[k] = x; F.y[k] = y; F.idx[k] = j0 * NX + i0; F.fx[k] = gx - i0; F.fy[k] = gy - j0;
      F.base[k] = 0.06 + 0.2 * EX.noise(x * 0.011, y * 0.011, 4) * (1 - 0.6 * Math.hypot(x / W - 0.5, y / H - 0.4));
    }
    return F;
  }
  function impulse(F, x, y, R, A) {
    const cx = x / CELL - 0.5, cy = y / CELL - 0.5, r = Math.ceil(R * 1.6);
    for (let j = -r; j <= r && j <= 8; j++) for (let i = -r; i <= r && i <= 8; i++) {
      const gx = Math.round(cx) + i, gy = Math.round(cy) + j;
      if (gx < 1 || gy < 1 || gx >= NX - 1 || gy >= NY - 1) continue;
      const d2 = (gx - cx) * (gx - cx) + (gy - cy) * (gy - cy);
      F.h1[gy * NX + gx] += A * Math.exp(-d2 / (R * R));
    }
  }
  function stepField(F, dt, damp) {
    F.acc = Math.min(F.acc + dt, 0.1);
    for (let s = 0; s < 4 && F.acc >= 1 / 60; s++) {
      F.acc -= 1 / 60;
      const a = F.h0, b = F.h1;
      for (let y = 1; y < NY - 1; y++) for (let x = 1; x < NX - 1; x++) {
        const i = y * NX + x;
        const lap = b[i - 1] + b[i + 1] + b[i - NX] + b[i + NX] - 4 * b[i], nx = 2 * b[i] - a[i] + 0.3 * lap;
        a[i] = (nx * 0.94 + 0.06 * (b[i] + 0.25 * lap)) * damp;
      }
      F.h0 = b; F.h1 = a;
    }
  }
  function drawField(g, F, size) {
    const h = F.h1, mr = 4.3 * size;
    for (let k = 0; k < F.n; k++) {
      const i = F.idx[k], fx = F.fx[k], fy = F.fy[k];
      const v = (h[i] * (1 - fx) + h[i + 1] * fx) * (1 - fy) + (h[i + NX] * (1 - fx) + h[i + NX + 1] * fx) * fy;
      F.r[k] = mr * Math.sqrt(Math.min(1, F.base[k] + Math.abs(v) * 0.8));
      F.b[k] = v > 0.75 ? 3 : v > 0.2 ? 1 : v < -0.2 ? 2 : 0;
    }
    const FILL = ['rgba(122,92,255,0.42)', C.cream, C.coral, C.amber];
    for (let b = 0; b < 4; b++) {
      g.fillStyle = FILL[b]; g.beginPath();
      for (let k = 0; k < F.n; k++) if (F.b[k] === b) { g.moveTo(F.x[k] + F.r[k], F.y[k]); g.arc(F.x[k], F.y[k], F.r[k], 0, TAU); }
      g.fill();
    }
  }

  function makeParts() {
    return { x: new Float32Array(NP), y: new Float32Array(NP), vx: new Float32Array(NP), vy: new Float32Array(NP), age: new Float32Array(NP), life: new Float32Array(NP), k: new Uint8Array(NP), n: 0,
      rx: new Float32Array(NR), ry: new Float32Array(NR), ra: new Float32Array(NR).fill(9), rk: new Uint8Array(NR), rn: 0 };
  }
  function burst(P, x, y, kind, rnd) {
    const [count, sp, life] = BURST[kind];
    for (let c = 0; c < count; c++) {
      const i = P.n, a = kind === 2 ? -Math.PI / 2 + (rnd() - 0.5) * 1.6 : rnd() * TAU, v = sp * (0.45 + 0.75 * rnd());
      P.x[i] = x; P.y[i] = y; P.vx[i] = Math.cos(a) * v; P.vy[i] = Math.sin(a) * v; P.age[i] = 0; P.life[i] = life * (0.7 + 0.6 * rnd()); P.k[i] = kind;
      P.n = (P.n + 1) % NP;
    }
    const r = P.rn; P.rx[r] = x; P.ry[r] = y; P.ra[r] = 0; P.rk[r] = kind; P.rn = (P.rn + 1) % NR;
  }
  function stepParts(P, dt) {
    const f = dt * 60, drag = Math.pow(0.93, f), grav = [0.02, 0.06, -0.01, 0.04];
    for (let i = 0; i < NP; i++) {
      if (P.age[i] >= P.life[i]) continue;
      P.age[i] += dt; P.x[i] += P.vx[i] * f; P.y[i] += P.vy[i] * f; P.vx[i] *= drag; P.vy[i] = P.vy[i] * drag + grav[P.k[i]] * f;
    }
    for (let r = 0; r < NR; r++) P.ra[r] += dt;
  }
  function drawParts(g, P) {
    g.lineCap = 'round';
    for (let r = 0; r < NR; r++) {
      const a = P.ra[r] / 0.9; if (a >= 1) continue;
      g.globalAlpha = (1 - a) * 0.9; g.strokeStyle = ROW[P.rk[r]]; g.lineWidth = 0.6 + 3 * (1 - a);
      g.beginPath(); g.arc(P.rx[r], P.ry[r], 6 + RING_R[P.rk[r]] * EX.ease.out(a), 0, TAU); g.stroke();
    }
    g.globalAlpha = 1;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      for (let i = 0; i < NP; i++) {
        if (P.k[i] !== k || P.age[i] >= P.life[i]) continue;
        const s = 1 - P.age[i] / P.life[i], x = P.x[i], y = P.y[i];
        if (k === 0) { g.moveTo(x + 3.4 * s, y); g.arc(x, y, 3.4 * s, 0, TAU); }
        else if (k === 1) { g.moveTo(x, y); g.lineTo(x - P.vx[i] * 4 * s, y - P.vy[i] * 4 * s); }
        else if (k === 2) g.rect(x - 1.3, y - 1.3, 2.6 * s + 0.4, 2.6 * s + 0.4);
        else { const d = 3.2 * s; g.moveTo(x, y - d); g.lineTo(x + d, y); g.lineTo(x, y + d); g.lineTo(x - d, y); g.closePath(); }
      }
      if (k === 1) { g.strokeStyle = ROW[1]; g.lineWidth = 2; g.stroke(); } else { g.fillStyle = ROW[k]; g.fill(); }
    }
  }

  function mutate(Q) {
    const r = Math.floor(Q.rng() * 4), c = 1 + Math.floor(Q.rng() * 15);
    let on = 0;
    for (let k = 0; k < 16; k++) on += Q.grid[r * 16 + k];
    const want = on >= 6 ? 1 : on <= 1 ? 0 : -1;
    for (let k = 0; k < 16; k++) {
      const i = r * 16 + 1 + (c - 1 + k) % 15;
      if (want === -1 || Q.grid[i] === want) { Q.grid[i] ^= 1; Q.flash[i] = 1; Q.mut = i; Q.mutAge = 0; return; }
    }
  }
  function fireStep(Q, F, P, s) {
    const c = s % 16, bar = Math.floor(s / 16);
    if (c === 0 && s > 0) mutate(Q);
    for (let r = 0; r < 4; r++) {
      if (!Q.grid[r * 16 + c]) continue;
      const x = SQ.x0 + (c + 0.5) * SQ.cw, j = EX.rng(bar * 64 + c * 4 + r)(), y = ROW_Y[r] + (j - 0.5) * 44;
      impulse(F, x, y, IMP[r][0], IMP[r][1]); burst(P, x, y, r, Q.rng); Q.flash[r * 16 + c] = 1;
    }
  }
  function seqHit(S, Q, s, T) { const c = s % 16; for (let r = 0; r < 4; r++) if (Q.grid[r * 16 + c]) VOICE[r](S, T, r === 2 && s % 4 === 2 ? 1 : 0.85); }

  function drawGrid(g, Q, beat) {
    const cur = Math.floor(beat * 4) % 16;
    g.fillStyle = 'rgba(11,11,16,0.86)'; g.beginPath(); g.roundRect(10, SQ.top, W - 20, H - SQ.top - 6, 10); g.fill();
    g.fillStyle = 'rgba(244,239,230,0.07)'; g.fillRect(SQ.x0 + cur * SQ.cw, SQ.y0 - 4, SQ.cw, 4 * SQ.rh + 2);
    g.font = '700 9px "Segoe UI", sans-serif'; g.letterSpacing = '1.5px'; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (let r = 0; r < 4; r++) {
      g.fillStyle = ROW[r]; g.fillText(ROW_NAME[r], 22, SQ.y0 + r * SQ.rh + 8);
      for (let c = 0; c < 16; c++) {
        const i = r * 16 + c, f = Q.flash[i], x = SQ.x0 + c * SQ.cw + 2, y = SQ.y0 + r * SQ.rh, grow = 2.5 * f;
        g.fillStyle = Q.grid[i] ? ROW[r] : c % 4 === 0 ? 'rgba(244,239,230,0.14)' : 'rgba(244,239,230,0.07)';
        g.globalAlpha = Q.grid[i] ? 0.72 + 0.28 * f : 1;
        g.beginPath(); g.roundRect(x - grow, y - grow, SQ.cw - 4 + 2 * grow, 16 + 2 * grow, 3); g.fill();
      }
    }
    g.globalAlpha = 1;
    if (Q.mutAge < 1) { const i = Q.mut, a = Q.mutAge; g.strokeStyle = C.cream; g.globalAlpha = 1 - a; g.lineWidth = 1.5; g.strokeRect(SQ.x0 + (i % 16) * SQ.cw - 2 * a, SQ.y0 + (i >> 4) * SQ.rh - 2 - 4 * a, SQ.cw + 4 * a, 20 + 8 * a); g.globalAlpha = 1; }
    g.letterSpacing = '0px';
  }
  function seqHud(g, Q, p) {
    const x = SQ.x0 + ((Q.beat * 4) % 16) * SQ.cw;
    if (!Q.gr) { Q.gr = g.createLinearGradient(0, 0, 0, SQ.top); Q.gr.addColorStop(0, 'rgba(244,239,230,0)'); Q.gr.addColorStop(1, 'rgba(244,239,230,0.16)'); }
    g.fillStyle = Q.gr; g.fillRect(x - 1, 0, 2, SQ.top);
    g.fillStyle = 'rgba(244,239,230,0.8)'; g.font = '600 11px "Segoe UI", sans-serif'; g.letterSpacing = '2px'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(`${p.bpm} BPM   SWING ${Math.round(p.swing * 100)}%`, 22, 28);
    g.globalAlpha = 0.5; g.textAlign = 'right'; g.letterSpacing = '0.5px'; g.font = '500 11px "Segoe UI", sans-serif';
    g.fillText('Click a step to toggle it, touch the water to drop a hit', W - 22, 28);
    g.globalAlpha = 1; g.letterSpacing = '0px';
  }
  function seqPointer(stage, Q, F, P) {
    stage.onpointerdown = e => {
      const [x, y] = pos(e, stage), c = Math.floor((x - SQ.x0) / SQ.cw), r = Math.floor((y - SQ.y0 + 2) / SQ.rh);
      if (y >= SQ.top) { if (c >= 0 && c < 16 && r >= 0 && r < 4) { Q.grid[r * 16 + c] ^= 1; Q.flash[r * 16 + c] = 1; } return; }
      impulse(F, x, y, 4, -1.6); burst(P, x, y, 0, Q.rng);
    };
    stage.onpointermove = e => {
      const [x, y] = pos(e, stage), d = Math.hypot(x - Q.lx, y - Q.ly);
      if (y < SQ.top - 6 && d > 2 && d < 80) impulse(F, x, y, 2, Math.min(0.5, d * 0.025));
      Q.lx = x; Q.ly = y;
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-beat-ripples', title: 'Step sequencer on a halftone pond', aka: 'drum machine visualizer, rhythm ripples, interactive beat grid, wave tank music toy', tool: 'Canvas 2D (16-step grid, wave equation on a grid, rotated halftone screen, particle pool) + Web Audio', runs: 'CPU',
    mix: ['tone-sequencer', 'h2-ripple', 'mg2-halftone'],
    notice: 'A four-row, 16-step drum grid plays across a pond printed as a rotated halftone screen. Each step that fires drops a pulse into a wave-equation height field at its column, so the playhead leaves a wake of interfering rings, and the halftone dots grow and change ink with the wave height (cream crests, coral troughs, amber peaks). Kick, snare, hat and clap each have their own ring size, wave sign and particle shape, and when left alone the pattern mutates one step per bar, so the music and the water never repeat.',
    use: 'music toys and installations, drum machine and plugin promos, rhythm teaching, generative backgrounds for live sets',
    params: [
      { key: 'bpm', label: 'Tempo', min: 70, max: 160, step: 1, value: 116, unit: ' BPM' },
      { key: 'swing', label: 'Swing', min: 0, max: 0.6, step: 0.02, value: 0.18 },
      { key: 'damp', label: 'Ripple sustain', min: 0.95, max: 0.998, step: 0.001, value: 0.984 },
      { key: 'dots', label: 'Dot size', min: 0.6, max: 1.6, step: 0.05, value: 1, unit: 'x' },
    ],
    prompt: 'Interactive step sequencer at {bpm} with swing {swing}: four rows (kick, snare, hat, clap) by 16 steps, click a cell to toggle it, and one step mutates per bar when idle. Each fired step drops a Gaussian pulse into an 80 x 45 wave-equation height field (damping {damp}) at its column, so the playhead leaves interfering rings; draw the field as a halftone screen rotated 17 degrees with a dot scale of {dots}, the dot radius from the square root of the wave height and the ink from its sign (cream crests, coral troughs, amber peaks, violet rest). Each drum adds its own particle burst and an expanding ring in its color, kick coral, snare amber, hat cyan, clap green, on a deep navy ground.',
    controls: soundButtons(),
    setup(stage, L) {
      const g = /** @type {CanvasRenderingContext2D} */ (stage.getContext('2d'));
      const F = makeField(), P = makeParts();
      const Q = { grid: new Uint8Array(64), flash: new Float32Array(64), next: 0, beat: 0, rng: EX.rng(41), mut: 0, mutAge: 9, lx: 0, ly: 0, gr: null };
      START.forEach((cols, r) => cols.forEach(c => { Q.grid[r * 16 + c] = 1; }));
      const kit = kitFor(L, (S, s, T) => seqHit(S, Q, s, T), s => stepTime(s, L.p.swing));
      seqPointer(stage, Q, F, P);
      return (t, dt) => {
        Q.beat += dt * L.p.bpm / 60; sync(kit, Q.beat, L.p.bpm / 60 * L.speed);
        for (let i = 0; i < 8 && stepTime(Q.next, L.p.swing) <= Q.beat; i++) fireStep(Q, F, P, Q.next++);
        for (let i = 0; i < 64; i++) Q.flash[i] = Math.max(0, Q.flash[i] - dt * 5);
        Q.mutAge += dt;
        stepField(F, dt, L.p.damp); stepParts(P, dt);
        g.fillStyle = '#15132b'; g.fillRect(0, 0, W, H);
        drawField(g, F, L.p.dots); drawParts(g, P); seqHud(g, Q, L.p); drawGrid(g, Q, Q.beat);
      };
    },
  });
})();
