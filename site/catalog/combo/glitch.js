/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards for pixel operations with feedback on the GPU: a live pixel sort, a datamosh cut on the beat, and a slit-scan driven by a ripple tank.
(function () {
  const G = EX.G, C = EX.C, W = 640, H = 360;
  const DISP = 'Bahnschrift, "Segoe UI", sans-serif';
  const PAL = `const vec3 CO=vec3(1.,.353,.212),AM=vec3(1.,.69,.125),CY=vec3(.169,.769,.902),VI=vec3(.478,.361,1.),NV=vec3(.114,.106,.227),CR=vec3(.957,.937,.902),BG=vec3(.043,.043,.063);
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;

  function noGL(stage) {
    const g = stage.getContext('2d');
    g.fillStyle = C.bg; g.fillRect(0, 0, stage.width, stage.height);
    g.fillStyle = C.cream; g.font = `600 18px ${DISP}`; g.textAlign = 'center';
    g.fillText('This combo needs WebGL2, which this browser does not provide.', stage.width / 2, stage.height / 2);
    return () => {};
  }

  function stageXY(stage, e) {
    const r = stage.getBoundingClientRect();
    return [(e.clientX - r.left) * stage.width / r.width, (e.clientY - r.top) * stage.height / r.height];
  }

  function uploadTex(tex, cv) {
    const gl = G.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  function canvasTex(cv, wrap) {
    const gl = G.gl, tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    uploadTex(tex, cv);
    return tex;
  }

  function hudLabel(g, x, y, title, sub, accent) {
    g.font = `700 12px ${DISP}`; const w1 = g.measureText(title).width;
    g.font = `500 11px ${DISP}`; const w2 = g.measureText(sub).width;
    g.fillStyle = 'rgba(11,11,16,0.62)'; g.beginPath(); g.roundRect(x, y, Math.max(w1, w2) + 26, 40, 4); g.fill();
    g.fillStyle = accent; g.fillRect(x, y, 3, 40);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = C.cream; g.font = `700 12px ${DISP}`; g.fillText(title, x + 14, y + 17);
    g.globalAlpha = 0.72; g.font = `500 11px ${DISP}`; g.fillText(sub, x + 14, y + 32); g.globalAlpha = 1;
  }

  // ---------------- live pixel sort ----------------
  const SORT_SCENE = `${PAL}uniform sampler2D uWord;
float sdBox(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sdTri(vec2 p,float r){const float k=1.7320508;p.x=abs(p.x)-r;p.y+=r/k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)*.5;p.x-=clamp(p.x,-2.*r,0.);return -length(p)*sign(p.y);}
float morph(vec2 p,float m,float r){float d0=length(p)-r,d1=sdBox(p,vec2(r*.8))-r*.08,d2=sdTri(p,r*.95);float k=mod(floor(m),3.),f=smoothstep(.15,.85,fract(m));
  float a=k<.5?d0:k<1.5?d1:d2,b=k<.5?d1:k<1.5?d2:d0;return mix(a,b,f);}
vec3 mesh(vec2 p){vec3 cs[5]=vec3[](CO,AM,VI,CY,NV);vec3 s=vec3(0);float ws=0.;
  for(int i=0;i<5;i++){float f=float(i);vec2 c=vec2(sin(uT*.21*(1.+f*.19)+f*1.7)*.85,cos(uT*.17*(1.+f*.13)+f*2.3)*.42);float w=1./(dot(p-c,p-c)+.04);s+=w*cs[i];ws+=w;}
  return s/ws;}
void main(){vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 p=(vUv-.5)*asp;vec3 col=mesh(p);float px=1./uRes.y;
  col=mix(col,NV,smoothstep(.25,.9,vnoise(p*3.+uT*.1))*.35);
  for(int i=0;i<3;i++){float f=float(i);vec2 c=vec2(sin(uT*.31+f*2.09)*.6,cos(uT*.27+f*2.09)*.27);float r=.12+.035*f;
    mat2 R=rot(uT*(.4+.15*f)*(mod(f,2.)<.5?1.:-1.));float m=uT*.32+f;
    float sh=morph(R*(p-c-vec2(.018,-.03)),m,r);col*=1.-.4*smoothstep(.04,-.02,sh);
    vec2 q=R*(p-c);float d=morph(q,m,r);vec3 fill=mix(f<.5?AM:f<1.5?CY:CO,f<.5?CO:f<1.5?VI:AM,clamp(q.y/r*.5+.5,0.,1.));
    col=mix(col,fill,smoothstep(px,-px,d));}
  col*=1.-.5*texture(uWord,vUv+vec2(-.005,.012)).a;
  col=mix(col,CR,texture(uWord,vUv).a);
  o=vec4(col,1);}`;
  const SORT_STEP = `uniform sampler2D uS;uniform vec2 uAx;uniform float uSign,uPar,uLo,uHi;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
void main(){vec2 px=floor(vUv*uRes);float i=dot(px,uAx),n=dot(uRes,uAx);float up=mod(i+uPar,2.)<.5?1.:-1.;
  vec3 a=texelFetch(uS,ivec2(px),0).rgb;vec3 res=a;
  if(i+up>=0.&&i+up<n){vec3 b=texelFetch(uS,ivec2(px+uAx*up),0).rgb;float la=lum(a),lb=lum(b);
    if(la>=uLo&&la<=uHi&&lb>=uLo&&lb<=uHi&&(la-lb)*up*uSign>0.)res=b;}
  o=vec4(res,1);}`;
  const SORT_INJECT = `uniform sampler2D uS,uF;uniform vec2 uAx,uWipe;uniform vec3 uLens;
void main(){float perp=uAx.x>.5?1.-vUv.y:vUv.x;
  bool w=uWipe.x<=uWipe.y?(perp>=uWipe.x&&perp<uWipe.y):(perp>=uWipe.x||perp<uWipe.y);
  bool l=length(vUv*uRes-uLens.xy)<uLens.z;
  o=(w||l)?texture(uF,vUv):texture(uS,vUv);}`;
  const SORT_SHOW = `uniform sampler2D uS;uniform vec2 uAx;uniform float uWp;uniform vec3 uLens;
void main(){vec3 c=texture(uS,vUv).rgb;vec2 px=vUv*uRes;float perp=uAx.x>.5?1.-vUv.y:vUv.x,span=uAx.x>.5?uRes.y:uRes.x;
  float d=(perp-uWp)*span;c+=vec3(1.,.93,.85)*(smoothstep(1.6,0.,abs(d))*.75+exp(min(d,0.)*.08)*step(d,0.)*.06);
  float lr=abs(length(px-uLens.xy)-uLens.z);c=mix(c,vec3(.96,.94,.9),smoothstep(1.4,.2,lr)*.85);
  c+=(hash21(px+fract(uT)*91.)-.5)*.025;vec2 q=vUv-.5;c*=1.-.45*dot(q,q);o=vec4(c,1);}`;
  const SORT_WORDS = ['ORDER', 'DRIFT', 'RANK', 'SIFT'];
  const SORT_DIRS = [[0, 1, -1, '↓'], [1, 0, 1, '→'], [0, 1, 1, '↑'], [1, 0, -1, '←']];
  const SORT_AUTO = [0, 1, 0, 3];
  const SORT_HI = 0.92;
  let sortRes = null;

  function sortResources() {
    if (sortRes) return sortRes;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    sortRes = {
      scene: G.prog(SORT_SCENE), sort: G.prog(SORT_STEP), inject: G.prog(SORT_INJECT), show: G.prog(SORT_SHOW),
      fresh: G.target(W, H, false, false), pp: G.pingpong(W, H, false, false), wordCv: cv, wordTex: canvasTex(cv, G.gl.CLAMP_TO_EDGE),
    };
    return sortRes;
  }

  function drawSortWord(cv, i) {
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = `700 150px ${DISP}`; g.fillText(SORT_WORDS[i], W / 2, H / 2 + 50);
    g.font = `600 13px ${DISP}`; g.fillText(`0${i + 1} / 0${SORT_WORDS.length}      SORTED BY LIGHT, NOT BY HAND`, W / 2, H / 2 + 86);
  }

  function sortPointer(stage) {
    const ptr = { x: 0, y: 0, on: false, down: false, sx: 0, sy: 0, dir: -1 };
    stage.addEventListener('pointermove', e => {
      const [x, y] = stageXY(stage, e); ptr.x = x; ptr.y = y; ptr.on = true;
      if (!ptr.down) return;
      const dx = x - ptr.sx, dy = y - ptr.sy;
      if (Math.hypot(dx, dy) < 24) return;
      ptr.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 0 : 2); ptr.sx = x; ptr.sy = y;
    });
    stage.addEventListener('pointerdown', e => { [ptr.sx, ptr.sy] = stageXY(stage, e); ptr.down = true; });
    stage.addEventListener('pointerup', () => { ptr.down = false; });
    stage.addEventListener('pointerleave', () => { ptr.on = false; ptr.down = false; });
    return ptr;
  }

  function sortHud(g, lo, dir, t, beat) {
    hudLabel(g, 16, 16, `PIXEL SORT  ${dir[3]}`, `LUMA ${lo.toFixed(2)} TO ${SORT_HI.toFixed(2)}`, C.amber);
    const b = Math.floor(t / beat) % 4, f = (t / beat) % 1;
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i === b ? C.amber : 'rgba(244,239,230,0.35)';
      g.beginPath(); g.arc(W - 70 + i * 16, H - 22, i === b ? 3 + 2 * (1 - EX.ease.out(f)) : 3, 0, Math.PI * 2); g.fill();
    }
  }

  function sortSetup(stage, L) {
    if (!G.gl) return noGL(stage);
    const ctx = stage.getContext('2d'), R = sortResources(), ptr = sortPointer(stage);
    const st = { word: -1, wp: 0, acc: 0, par: 0, init: false };
    return (t, dt) => {
      const beat = 60 / L.p.bpm, sweep = beat * 4, cyc = Math.floor(t / sweep), wp = (t / sweep) % 1;
      if (cyc !== st.word) { st.word = cyc; drawSortWord(R.wordCv, cyc % SORT_WORDS.length); uploadTex(R.wordTex, R.wordCv); }
      const dir = SORT_DIRS[ptr.dir >= 0 ? ptr.dir : SORT_AUTO[Math.floor(t / (sweep * 2)) % 4]], ax = [dir[0], dir[1]];
      const lens = ptr.on ? [ptr.x, H - ptr.y, 26] : [W * (0.5 + 0.38 * Math.sin(t * 0.37)), H * (0.5 + 0.3 * Math.sin(t * 0.61 + 1)), 20];
      const lo = EX.clamp01(L.p.lo + L.p.drift * Math.sin(t * Math.PI / sweep));
      G.draw(R.scene, R.fresh, { uT: t, uWord: R.wordTex });
      G.draw(R.inject, R.pp.write, { uS: R.pp.read, uF: R.fresh, uAx: ax, uWipe: st.init ? [st.wp, wp] : [0, 2], uLens: lens }); R.pp.swap();
      st.wp = wp; st.init = true;
      st.acc = Math.min(st.acc + dt * 60, 3);
      for (let s = 0; s < 3 && st.acc >= 1; s++, st.acc--) {
        for (let i = 0; i < 24 && i < L.p.passes; i++) {
          st.par ^= 1;
          G.draw(R.sort, R.pp.write, { uS: R.pp.read, uAx: ax, uSign: dir[2], uPar: st.par, uLo: lo, uHi: SORT_HI }); R.pp.swap();
        }
      }
      G.draw(R.show, null, { uS: R.pp.read, uAx: ax, uWp: wp, uLens: lens, uT: t }, W, H); G.copy(ctx, W, H);
      sortHud(ctx, lo, dir, t, beat);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-glitch-sort', title: 'Pixel sort that melts live',
    aka: 'live pixel sorting, glitch drip, Asendorf sort, odd-even transposition sort on the GPU',
    tool: 'WebGL2 fragment shaders (mesh gradient and SDF morph scene, odd-even transposition sort passes on ping-pong textures)', runs: 'GPU',
    notice: 'A mesh gradient with three morphing SDF shapes and a big word is rendered every frame, but only a scan line writes it into the picture. Behind the line, every span of mid-bright pixels is sorted by brightness with a few swap passes per frame, so the sort itself becomes the motion: you watch the poster drip into streaks. The cream word is brighter than the sorted band, so it stays sharp and dams the streaks; hover to open a lens that keeps feeding fresh pixels into the sort, and swipe to turn the sort direction.',
    use: 'glitch title cards, music releases, transitions that dissolve one design into the next, poster loops',
    mix: ['clip-pixel-sort', 'meshgrad', 'sdfmorph'],
    params: [
      { key: 'lo', label: 'Span threshold', min: 0.05, max: 0.8, step: 0.01, value: 0.3 },
      { key: 'drift', label: 'Threshold drift', min: 0, max: 0.3, step: 0.01, value: 0.14 },
      { key: 'passes', label: 'Swap passes per frame', min: 1, max: 24, step: 1, value: 8 },
      { key: 'bpm', label: 'Tempo', min: 60, max: 160, step: 1, value: 96, unit: ' BPM' },
    ],
    prompt: 'Live GPU pixel sort over a generated poster: a 5-point mesh gradient in coral, amber, violet, cyan and navy, three shapes that morph between circle, square and triangle through their signed distance fields, and a big cream word in Bahnschrift Bold. A scan line rewrites the poster every 4 beats at {bpm}; behind it, spans of pixels with brightness between {lo} and 0.92 are sorted by odd-even transposition, {passes} swap passes per frame, so the sort is visible as a drip. The threshold drifts by {drift} each cycle, the word stays sharp because it is brighter than the band, a lens at the cursor keeps feeding fresh pixels in, and a swipe sets the sort direction.',
    setup: sortSetup,
  });

  // ---------------- datamosh on the beat ----------------
  const MOSH_LIB = `${PAL}uniform sampler2D uWord;
float bandOf(float y){return clamp(floor((y+.5)*6.),0.,5.);}
float bandV(float b){return (mod(b,2.)<.5?1.:-1.)*(.2+.06*b);}
float swirl(float r,float t){return t*.5+1.3*sin(t*.8)*exp(-r*3.);}
vec2 srcOf(float id,vec2 p,float t){if(id<.5)return rot(swirl(length(p),t))*p;if(id<1.5)return p*exp(-mod(t*.5,1.3862944));return p+vec2(bandV(bandOf(p.y))*t,0.);}
vec2 prevOf(float id,vec2 p,float t,float dt){if(id<.5){float r=length(p);return rot(swirl(r,t)-swirl(r,t-dt))*p;}if(id<1.5)return p*exp(-.5*dt);return p+vec2(bandV(bandOf(p.y))*dt,0.);}
vec3 pat0(vec2 q){float r=length(q),a=atan(q.y,q.x);float ring=floor(r*9.),sec=floor((a/6.2832+.5)*14.),k=mod(ring,3.);
  vec3 rc=ring<1.?CR:k<.5?CO:k<1.5?AM:VI;return mix(NV,rc,mod(ring+sec,2.));}
vec3 pat1(vec2 q){float u=log2(max(length(q),1e-6)),v=atan(q.y,q.x)/6.2832;float a=floor(u*3.),b=floor(v*16.+u*2.),k=mod(a,3.);
  vec3 c=k<.5?CY:k<1.5?VI:CR;return mix(BG,c,mod(a+b,2.));}
vec3 pat2(vec2 q,vec2 p){float b=bandOf(p.y),ly=fract((p.y+.5)*6.);
  vec3 bc=b<.5?CO:b<1.5?NV:b<2.5?AM:b<3.5?VI:b<4.5?CR:CY;vec3 tc=(b>1.5&&b<2.5)||b>4.5?NV:b>3.5?CO:CR;
  return mix(bc,tc,texture(uWord,vec2(fract(q.x*.75+b*.37),ly)).a);}
vec3 scene(float id,vec2 p,float t){vec2 q=srcOf(id,p,t);if(id<.5)return pat0(q);if(id<1.5)return pat1(q)*smoothstep(.02,.16,length(p));return pat2(q,p);}
`;
  const MOSH_STEP = `${MOSH_LIB}uniform sampler2D uM,uBr;uniform float uId,uDt,uBlock,uRefresh,uResid,uGain,uSeed;
void main(){vec2 asp=vec2(uRes.x/uRes.y,1.);vec2 pix=vUv*uRes;vec2 bi=floor(pix/uBlock);vec2 bc=(bi+.5)*uBlock;
  vec2 pc=(bc/uRes-.5)*asp;vec2 v=(pc-prevOf(uId,pc,uT,uDt))*uGain;vec4 br=texture(uBr,bc/uRes);v+=br.xy;
  vec2 sp=pix-floor(v/asp*uRes+.5);vec2 p=(vUv-.5)*asp;
  vec3 prev=texelFetch(uM,ivec2(clamp(sp,vec2(0),uRes-1.)),0).rgb;
  vec3 now=scene(uId,p,uT),was=scene(uId,(sp/uRes-.5)*asp,uT-uDt);
  vec3 m=clamp(prev+uResid*(now-was),0.,1.);
  float r=step(hash21(bi+uSeed),uRefresh)*(1.-smoothstep(.05,.4,br.z));
  o=vec4(mix(m,now,r),1);}`;
  const MOSH_BRUSH = `uniform sampler2D uB;uniform vec4 uP;uniform float uOn;
void main(){vec4 b=texture(uB,vUv)*.955;vec2 d=(vUv-uP.xy)*vec2(16./9.,1.);float g=exp(-dot(d,d)/.006)*uOn;
  b.xy=mix(b.xy,uP.zw,g);b.z=max(b.z,g);o=vec4(b.xyz,1);}`;
  const MOSH_SHOW = `uniform sampler2D uM;uniform float uFlash;
void main(){vec3 c=texture(uM,vUv).rgb;c+=vec3(1.,.36,.21)*uFlash*.18;vec2 q=vUv-.5;c*=1.-.5*dot(q,q);
  c+=(hash21(vUv*uRes+fract(uT)*77.)-.5)*.02;o=vec4(c,1);}`;
  const MOSH_CLEAR = `void main(){o=vec4(0,0,0,1);}`;
  const MOSH_SCENES = ['RINGS', 'TUNNEL', 'TYPE BANDS'];
  const MOSH_DT = 1 / 60;
  let moshRes = null;

  function drawMoshWord(cv) {
    const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
    g.font = `700 100px ${DISP}`; const w = g.measureText('DATAMOSH').width + 70;
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.setTransform(512 / w, 0, 0, 1, 0, 0);
    for (let i = 0; i < 2; i++) g.fillText('DATAMOSH', 35 + i * w, 68);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function moshResources() {
    if (moshRes) return moshRes;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; drawMoshWord(cv);
    moshRes = {
      step: G.prog(MOSH_STEP), brush: G.prog(MOSH_BRUSH), show: G.prog(MOSH_SHOW), clear: G.prog(MOSH_CLEAR),
      pp: G.pingpong(W, H, true, false), br: G.pingpong(96, 54, true, true), word: canvasTex(cv, G.gl.REPEAT),
    };
    return moshRes;
  }

  function moshPhase(tk, p) {
    const bt = tk * p.bpm / 60, seg = Math.floor(bt / 8), loc = bt - seg * 8;
    const raw = seg === 0 ? 1 : EX.clamp01((loc - p.bloom) / 1.25);
    const kick = raw < 1 ? 1 + 1.4 * Math.exp(-(bt % 1) * 5) : 1;
    return { id: seg % 3, seg, loc, refresh: EX.ease.inOut(raw), gain: p.gain * kick };
  }

  function moshPointer(stage) {
    const ptr = { x: 0.5, y: 0.5, dx: 0, dy: 0, on: false, last: null };
    stage.addEventListener('pointermove', e => {
      const [x, y] = stageXY(stage, e), u = x / stage.width, v = 1 - y / stage.height;
      if (ptr.last) { ptr.dx += (u - ptr.last[0]) * 16 / 9; ptr.dy += v - ptr.last[1]; }
      ptr.last = [u, v]; ptr.x = u; ptr.y = v; ptr.on = true;
    });
    stage.addEventListener('pointerleave', () => { ptr.on = false; ptr.last = null; });
    return ptr;
  }

  function moshStep(R, L, ptr, k) {
    const tk = k * MOSH_DT, ph = moshPhase(tk, L.p), cl = v => Math.max(-0.06, Math.min(0.06, v));
    G.draw(R.brush, R.br.write, { uB: R.br.read, uP: [ptr.x, ptr.y, cl(ptr.dx), cl(ptr.dy)], uOn: ptr.on && (ptr.dx || ptr.dy) ? 1 : 0 }); R.br.swap();
    ptr.dx = 0; ptr.dy = 0;
    G.draw(R.step, R.pp.write, {
      uM: R.pp.read, uBr: R.br.read, uWord: R.word, uT: tk, uDt: MOSH_DT, uId: ph.id, uBlock: L.p.block,
      uRefresh: ph.refresh, uResid: L.p.residual, uGain: ph.gain, uSeed: (ph.seg * 13.7) % 97,
    }); R.pp.swap();
    return ph;
  }

  function moshHud(g, ph, p) {
    const dropped = ph.seg > 0 && ph.refresh < 1;
    hudLabel(g, 16, 16, dropped ? 'I-FRAME DROPPED' : 'CLEAN PICTURE', `SCENE ${MOSH_SCENES[ph.id]}    ${p.block} PX MACROBLOCKS`, dropped ? C.coral : C.cyan);
    const x0 = 16, y0 = H - 34, cw = 18, gap = 5, step = cw + gap;
    g.fillStyle = 'rgba(11,11,16,0.62)'; g.beginPath(); g.roundRect(x0 - 8, y0 - 8, 8 * step + 11, cw + 16, 4); g.fill();
    for (let i = 0; i < 8; i++) {
      const x = x0 + i * step, past = i <= ph.loc, bloom = ph.seg > 0 && i < p.bloom;
      g.strokeStyle = g.fillStyle = i === 0 ? C.cream : bloom ? C.coral : C.cyan;
      g.globalAlpha = past ? 0.95 : 0.35; g.lineWidth = 1.5;
      if (i === 0 && ph.seg > 0) { g.strokeRect(x + 0.75, y0 + 0.75, cw - 1.5, cw - 1.5); g.beginPath(); g.moveTo(x + 3, y0 + cw - 3); g.lineTo(x + cw - 3, y0 + 3); g.stroke(); }
      else if (past) g.fillRect(x, y0, cw, cw); else g.strokeRect(x + 0.75, y0 + 0.75, cw - 1.5, cw - 1.5);
    }
    g.globalAlpha = 1; g.fillStyle = C.cream; g.fillRect(x0 + ph.loc * step - 1, y0 - 5, 2, cw + 10);
    g.font = `600 11px ${DISP}`; g.textAlign = 'left'; g.fillText('I', x0 + 6, y0 + 13);
  }

  function moshSetup(stage, L) {
    if (!G.gl) return noGL(stage);
    const ctx = stage.getContext('2d'), R = moshResources(), ptr = moshPointer(stage);
    G.draw(R.clear, R.pp.write); R.pp.swap(); G.draw(R.clear, R.br.write); R.br.swap();
    const st = { k: -1, ph: moshPhase(0, L.p) };
    return t => {
      const K = Math.floor(t / MOSH_DT);
      if (K < st.k || K - st.k > 3) st.k = K - 1;
      for (let i = 0; i < 3 && st.k < K; i++) { st.k++; st.ph = moshStep(R, L, ptr, st.k); }
      const flash = st.ph.seg > 0 ? Math.exp(-st.ph.loc * 6) : 0;
      G.draw(R.show, null, { uM: R.pp.read, uFlash: flash, uT: t }, W, H); G.copy(ctx, W, H);
      moshHud(ctx, st.ph, L.p);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-glitch-mosh', title: 'Datamosh on the beat',
    aka: 'live datamosh, I-frame removal, P-frame bloom, motion vector glitch, compression art',
    tool: 'WebGL2 fragment shaders (block motion vectors from analytic scene warps, feedback through half-float ping-pong textures)', runs: 'GPU',
    notice: 'Three generated scenes (swirling rings, a zooming log-polar tunnel, and sliding bands of type) cut every 8 beats. At each cut the keyframe is dropped, as in a hacked video file: the old picture keeps going, but it is moved block by block with the new scene\'s motion vectors, and only the codec residual paints the new edges in, so one scene melts into the next. After the bloom the blocks refresh in random order, and the strip at the bottom shows the frame types; move the pointer to paint your own motion vectors into it.',
    use: 'music videos and drops, glitch transitions between two shots, title sequences with a broken-codec look',
    mix: ['clip-datamosh', 'h2-feedback', 't2-swissbands'],
    params: [
      { key: 'block', label: 'Macroblock size', min: 4, max: 32, step: 4, value: 16, unit: ' px' },
      { key: 'bloom', label: 'Bloom length', min: 1, max: 7, step: 1, value: 5, unit: ' beats' },
      { key: 'gain', label: 'Vector gain', min: 0.5, max: 4, step: 0.1, value: 1.6 },
      { key: 'residual', label: 'Residual', min: 0, max: 1, step: 0.05, value: 0.35 },
      { key: 'bpm', label: 'Tempo', min: 70, max: 160, step: 1, value: 110, unit: ' BPM' },
    ],
    prompt: 'Live datamosh on a beat: three generated scenes (polar checker rings that swirl, a log-polar tunnel that zooms, bands of the word DATAMOSH that slide at different speeds) cut every 8 beats at {bpm}. At each cut the I-frame is dropped: the old picture keeps moving with the new scene\'s motion vectors, one vector per {block} macroblock, multiplied by {gain} with a kick on every beat, plus {residual} of the codec residual so the new edges ghost in. After {bloom} the blocks refresh in random order to a clean frame. A strip of frame-type boxes shows the GOP, and moving the cursor paints extra motion vectors that fade out.',
    setup: moshSetup,
  });

  // ---------------- slit-scan through a ripple tank ----------------
  const RING = 64, SW = 512, SH = 288, RW = 160, RH = 90;
  const SLIT_SCENE = `${PAL}
float sdTorus(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
float sdRBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float map(vec3 p){vec3 a=p;a.yz*=rot(uT*.9);a.xy*=rot(uT*.55);float d=sdTorus(a,vec2(.6,.19));
  d=min(d,length(p-vec3(sin(uT*1.1)*1.7,sin(uT*2.2)*.25,cos(uT*1.1)*.7))-.23);
  vec3 b=p-vec3(-sin(uT*.7+1.)*1.3,cos(uT*1.3)*.55,-.3);b.xz*=rot(uT*1.6);b.xy*=rot(uT*.8);
  return min(d,sdRBox(b,vec3(.16),.05));}
vec3 env(vec3 r){float az=atan(r.x,r.z),el=r.y;vec3 c=mix(NV*.7,BG,smoothstep(-.1,.7,el));c+=vec3(.3,.22,.3)*exp(-abs(el)*7.)*.5;
  c+=CO*2.4*exp(-pow((az-.9)*5.,2.))*smoothstep(-.25,.1,el)*smoothstep(.95,.4,el);
  c+=CY*2.*exp(-pow((az+1.6)*4.,2.))*smoothstep(-.3,.1,el);
  c+=AM*1.8*exp(-pow((abs(az)-2.8)*4.,2.))*smoothstep(0.,.3,el);
  return c+CR*1.6*smoothstep(.88,.97,el);}
vec3 backdrop(vec2 p){vec3 c=mix(BG,NV,smoothstep(-.5,.6,p.y)*.85);float fl=step(p.y,-.36);
  for(int i=0;i<4;i++){float f=float(i);float x=fract(uT*(.06+.025*f)+f*.27)*4.-2.;vec3 bc=f<.5?CO:f<1.5?CY:f<2.5?VI:AM;
    float d=abs(p.x-x);c+=bc*(smoothstep(.03,.0,d)*.9+exp(-d*12.)*.22)*(1.-fl*.75);}
  return mix(c,c*.4,fl)+CR*.05*smoothstep(.006,0.,abs(p.y+.36));}
void main(){vec2 p=(vUv-.5)*vec2(uRes.x/uRes.y,1.);vec3 ro=vec3(0,0,3.4),rd=normalize(vec3(p,-1.7));float t=0.,hit=0.;
  for(int i=0;i<72;i++){float d=map(ro+rd*t);if(d<.0015){hit=1.;break;}t+=d;if(t>7.)break;}
  vec3 col=backdrop(p);
  if(hit>.5){vec3 q=ro+rd*t;vec2 e=vec2(.002,-.002);vec3 n=normalize(e.xyy*map(q+e.xyy)+e.yyx*map(q+e.yyx)+e.yxy*map(q+e.yxy)+e.xxx*map(q+e.xxx));
    float fr=pow(1.-max(dot(n,-rd),0.),4.);col=env(reflect(rd,n))*(.6+.4*fr)*vec3(1.,.97,.93)+.03;}
  o=vec4(col/(1.+col*.22),1);}`;
  const SLIT_WAVE = `uniform sampler2D uS;uniform vec4 uDrop;uniform float uDamp;
void main(){vec2 px=1./uRes;vec2 c=texture(uS,vUv).rg;
  float n=texture(uS,vUv+vec2(px.x,0)).r+texture(uS,vUv-vec2(px.x,0)).r+texture(uS,vUv+vec2(0,px.y)).r+texture(uS,vUv-vec2(0,px.y)).r;
  float h=(n*.5-c.g)*uDamp;vec2 d=(vUv-uDrop.xy)*vec2(16./9.,1.);h+=uDrop.z*exp(-dot(d,d)/(uDrop.w*uDrop.w));
  o=vec4(clamp(h,-4.,4.),c.r,0,1);}`;
  const SLIT_SHOW = `${PAL}precision highp sampler2DArray;uniform sampler2DArray uHist;uniform sampler2D uW;uniform float uHead,uCount,uSpan,uRip,uMode,uMix;
float base(float m,vec2 uv){vec2 p=(uv-.5)*vec2(16./9.,1.);
  if(m<.5)return uv.y;if(m<1.5)return clamp(length(p),0.,1.);if(m<2.5)return abs(fract(atan(p.y,p.x)/6.2832+length(p)*.7)*2.-1.);return abs(uv.x*2.-1.);}
float delay(vec2 uv){return clamp(mix(base(uMode,uv),base(mod(uMode+1.,4.),uv),uMix)+texture(uW,uv).r*uRip*.5,0.,1.);}
vec3 ramp(float d){vec3 c=mix(NV,VI,smoothstep(0.,.35,d));c=mix(c,CO,smoothstep(.35,.7,d));return mix(c,AM,smoothstep(.7,1.,d));}
void main(){vec2 px=1./vec2(${RW}.,${RH}.);
  vec2 g=vec2(texture(uW,vUv+vec2(px.x,0)).r-texture(uW,vUv-vec2(px.x,0)).r,texture(uW,vUv+vec2(0,px.y)).r-texture(uW,vUv-vec2(0,px.y)).r);
  float f=min(delay(vUv)*uSpan,uCount-1.),fi=floor(f),fr=f-fi;int hd=int(uHead+.5),k=int(fi+.5);
  vec2 uv=clamp(vUv+g*uRip*.025,0.,1.);
  vec3 c=mix(texture(uHist,vec3(uv,float((hd-k+128)%64))).rgb,texture(uHist,vec3(uv,float((hd-k+127)%64))).rgb,fr);
  float sh=(g.x+g.y)*uRip*5.;c+=CR*max(sh,0.)*.35;c*=1.-max(-sh,0.)*.25;
  vec2 lo=vec2(1.-144./uRes.x,16./uRes.y),sz=vec2(128./uRes.x,72./uRes.y);vec2 l=(vUv-lo)/sz;
  if(l.x>=0.&&l.y>=0.&&l.x<=1.&&l.y<=1.){c=mix(c,ramp(delay(l)),.94);}
  vec2 e=abs(l-.5)*sz*uRes;float bd=max(e.x-64.,e.y-36.);c=mix(c,CR,smoothstep(1.,0.,abs(bd))*.8);
  vec2 q=vUv-.5;c*=1.-.4*dot(q,q);o=vec4(c,1);}`;
  const SLIT_MODES = ['ROWS', 'RINGS', 'SPIRAL', 'COLUMNS'];
  const SLIT_MODE_SEC = 7;
  let slitRes = null;

  function slitResources() {
    if (slitRes) return slitRes;
    const gl = G.gl, arr = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, SW, SH, RING);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    const show = G.prog(SLIT_SHOW);
    gl.useProgram(show.p); gl.uniform1i(show.u.uHist, 7);
    const r = EX.rng(4242), drops = [];
    for (let i = 0; i < 32; i++) drops.push([0.12 + r() * 0.76, 0.15 + r() * 0.7]);
    slitRes = { arr, fb: gl.createFramebuffer(), scene: G.prog(SLIT_SCENE), wave: G.prog(SLIT_WAVE), show, clear: G.prog(MOSH_CLEAR), pp: G.pingpong(RW, RH, true, true), drops };
    return slitRes;
  }

  function slitRender(R, layer, time) {
    const gl = G.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fb);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, R.arr, 0, layer);
    G.draw(R.scene, { fb: R.fb, w: SW, h: SH }, { uT: time });
  }

  function slitPointer(stage) {
    const ptr = { x: 0, y: 0, amp: 0, last: null };
    const at = (e, a) => { const [x, y] = stageXY(stage, e); ptr.x = x / stage.width; ptr.y = 1 - y / stage.height; ptr.amp = Math.max(ptr.amp, a); return [x, y]; };
    stage.addEventListener('pointermove', e => {
      const prev = ptr.last; ptr.last = at(e, 0);
      if (prev) ptr.amp = Math.min(1.2, ptr.amp + Math.hypot(ptr.last[0] - prev[0], ptr.last[1] - prev[1]) * 0.03);
    });
    stage.addEventListener('pointerdown', e => { at(e, 2.4); });
    stage.addEventListener('pointerleave', () => { ptr.last = null; });
    return ptr;
  }

  function slitWave(R, L, ptr, st, t) {
    const auto = Math.floor(t / 1.15);
    let drop = [0, 0, 0, 0.03];
    if (ptr.amp > 0) { drop = [ptr.x, ptr.y, ptr.amp, 0.028]; ptr.amp = 0; }
    else if (auto !== st.auto) { st.auto = auto; const d = R.drops[auto % R.drops.length]; drop = [d[0], d[1], 1.6, 0.035]; }
    for (let i = 0; i < 4 && st.wacc >= 1; i++, st.wacc--) {
      G.draw(R.wave, R.pp.write, { uS: R.pp.read, uDrop: drop, uDamp: L.p.damp }); R.pp.swap();
      drop = [0, 0, 0, 0.03];
    }
  }

  function slitHud(g, L, st, mode, mix) {
    const name = mix > 0.5 ? SLIT_MODES[(mode + 1) % 4] : SLIT_MODES[mode];
    hudLabel(g, 16, 16, `SLIT-SCAN  ${name}`, `${RING} FRAMES IN A RING   ${L.p.fps} FPS`, C.violet);
    const back = Math.min(L.p.span, st.count - 1) / L.p.fps;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `600 10px ${DISP}`;
    g.fillStyle = 'rgba(11,11,16,0.62)'; g.fillRect(W - 144, H - 108, 128, 18);
    g.fillStyle = C.cream; g.fillText('DELAY MAP', W - 139, H - 95);
    g.textAlign = 'right'; g.globalAlpha = 0.75; g.fillText(`NOW TO -${back.toFixed(2)} S`, W - 21, H - 95); g.globalAlpha = 1;
  }

  function slitSetup(stage, L) {
    if (!G.gl) return noGL(stage);
    const gl = G.gl, ctx = stage.getContext('2d'), R = slitResources(), ptr = slitPointer(stage);
    G.draw(R.clear, R.pp.write); R.pp.swap(); G.draw(R.clear, R.pp.write); R.pp.swap();
    const st = { k: -1, head: 0, count: 0, auto: -1, wacc: 0 };
    return (t, dt) => {
      const fps = L.p.fps, k = Math.floor(t * fps);
      if (k < st.k || k - st.k > 4) st.k = k - 1;
      for (let i = 0; i < 4 && st.k < k; i++) { st.k++; st.head = (st.head + 1) % RING; st.count = Math.min(RING, st.count + 1); slitRender(R, st.head, st.k / fps); }
      st.wacc = Math.min(st.wacc + dt * 120, 4);
      slitWave(R, L, ptr, st, t);
      const mt = t / SLIT_MODE_SEC, mode = Math.floor(mt) % 4, mix = EX.ease.inOut(EX.seg(mt % 1, 0.78, 1));
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, R.arr);
      G.draw(R.show, null, { uW: R.pp.read, uHead: st.head, uCount: st.count, uSpan: L.p.span, uRip: L.p.ripple, uMode: mode, uMix: mix }, W, H);
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.activeTexture(gl.TEXTURE0);
      G.copy(ctx, W, H);
      slitHud(ctx, L, st, mode, mix);
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-glitch-slitscan', title: 'Time ripples (slit-scan)',
    aka: 'slit-scan, time displacement, temporal displacement map, time warp, chronophotography',
    tool: 'WebGL2 fragment shaders (ray-marched chrome scene into a 64-layer texture array, ripple tank on ping-pong float textures)', runs: 'GPU',
    notice: 'A ray-marched chrome scene renders into a ring of the last 64 frames, and every pixel shows its own moment from that ring, chosen by a delay map, so a spinning torus twists into a helix and a passing sphere stretches into a ribbon. The delay map cycles through rows, rings, a spiral and mirrored columns, and a ripple tank adds its wave height to it: drops send waves of time across the picture, and their slope also bends the light. The inset shows the delay map; touch or move the pointer to drop your own ripples.',
    use: 'music videos, dreamlike transitions, fashion and product films, experimental title backgrounds',
    mix: ['clip-slit-scan', 'h2-ripple', 'chrome'],
    params: [
      { key: 'span', label: 'Deepest delay', min: 8, max: 63, step: 1, value: 48, unit: ' frames' },
      { key: 'ripple', label: 'Ripple depth', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'damp', label: 'Ripple damping', min: 0.95, max: 0.999, step: 0.001, value: 0.985, dec: 3 },
      { key: 'fps', label: 'History rate', min: 10, max: 60, step: 1, value: 30, unit: ' fps' },
    ],
    prompt: 'Slit-scan time displacement of a live ray-marched chrome scene (a tumbling torus and two orbiting chrome shapes in front of sliding neon bars): the last 64 frames are kept in a texture array at {fps}, and every pixel reads its own past, up to {span} back, from a delay map that cycles through rows, rings, a spiral and mirrored columns every 7 s. A ripple tank adds its wave height to the delay map at depth {ripple}, damping {damp}, so drops and the cursor send waves of time across the picture, and the wave slope refracts it slightly. Show the delay map as a small inset.',
    setup: slitSetup,
  });
})();
