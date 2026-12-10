/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Art style cards for the classical era: Baroque tenebrism, divisionism and Art Nouveau, each as one live motion piece.
(function () {
  const W = 640, H = 360, TAU = Math.PI * 2, FONT = 'Bahnschrift, "Segoe UI", sans-serif';
  const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctx2d = c => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const noGL = stage => {
    const g = ctx2d(stage); g.fillStyle = EX.C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = EX.C.cream; g.font = `600 16px ${FONT}`; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2);
    return () => {};
  };
  function pointer(stage) {
    const p = { x: W / 2, y: H / 2, inside: false, on: 0 };
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      p.x = (e.clientX - r.left) * stage.width / r.width; p.y = (e.clientY - r.top) * stage.height / r.height; p.inside = true;
    });
    stage.addEventListener('pointerleave', () => { p.inside = false; });
    return p;
  }
  const settle = (p, dt) => { p.on += ((p.inside ? 1 : 0) - p.on) * Math.min(1, dt * 4); };

  const TEN_FS = `
uniform vec3 uL,uTg; uniform float uAp,uOpen,uEdge,uGround,uI,uRoll;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float sdTor(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
float sdEll(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
vec2 un(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 map(vec3 p){
  vec2 r=vec2(p.z+1.7,1.);
  r=un(r,vec2(sdBox(p-vec3(0.,-.5,0.),vec3(3.4,.5,1.25))-.012,2.));
  float fold=.02*sin(p.x*12.+sin(p.y*4.)*1.4)*smoothstep(1.,1.3,p.z)+.011*sin(p.x*7.+p.z*4.+2.*sin(p.z*3.))*smoothstep(-.1,.1,p.y);
  r=un(r,vec2((sdBox(p-vec3(-.45,-.33,.36),vec3(1.15,.35,.94))-.025+fold)*.8,3.));
  vec3 j=p-vec3(-1.,.03,-.35);
  float jug=smin(sdEll(j-vec3(0.,.45,0.),vec3(.4,.45,.4)),sdCyl(j-vec3(0.,.95,0.),.14,.18),.14);
  jug=min(jug,sdTor(j-vec3(0.,1.13,0.),vec2(.16,.03)));
  jug=smin(jug,sdTor((j-vec3(.42,.74,0.)).xzy,vec2(.19,.035)),.04);
  r=un(r,vec2(jug*.85,4.));
  vec3 b=p-vec3(.3,.52,.12);
  float bowl=max(abs(length(b)-.42)-.016,b.y+.1);
  bowl=min(bowl,sdCyl(b+vec3(0.,.44,0.),.15,.03));
  r=un(r,vec2(bowl,5.));
  r=un(r,vec2(length(p-vec3(.16,.47,.14))-.17,6.));
  r=un(r,vec2(length(p-vec3(.46,.48,.06))-.16,7.));
  r=un(r,vec2(length(p-vec3(.33,.45,.34))-.14,8.));
  r=un(r,vec2(smin(length(p-vec3(1.3,.2,.5))-.19,length(p-vec3(1.27,.45,.5))-.1,.13),8.));
  r=un(r,vec2(length((p-vec3(-.25,.2,.82))*vec3(1.,1.12,1.))-.16,7.));
  r=un(r,vec2(length(p-vec3(-.62,.19,.55))-.15,6.));
  return r;
}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float shadow(vec3 p,vec3 l,float mx,float k){float res=1.,t=.04;for(int i=0;i<40;i++){float h=map(p+l*t).x;res=min(res,k*h/t);t+=clamp(h,.025,.3);if(res<.003||t>mx)break;}return clamp(res,0.,1.);}
float gate(vec3 p){
  vec3 ax=normalize(uTg-uL),lr=normalize(cross(ax,vec3(0.,1.,0.))),lu=cross(lr,ax),v=p-uL;
  float vz=dot(v,ax);
  vec2 w=vec2(dot(v,lr),dot(v,lu))/max(vz,.001);
  float c=cos(uRoll),s=sin(uRoll);w=vec2(c*w.x-s*w.y,s*w.x+c*w.y);
  float e=.05/uEdge,top=uAp*.8,bot=top-1.6*uAp*uOpen;
  return smoothstep(uAp+e,uAp-e,abs(w.x))*smoothstep(top+e,top-e,w.y)*smoothstep(bot-e,bot+e,w.y)*step(0.,vz);
}
vec3 alb(float id,vec3 p){
  if(id<1.5)return vec3(.36,.23,.16)*(.65+.6*fbm(p.xy*2.));
  if(id<2.5)return vec3(.3,.17,.1)*(.65+.6*fbm(vec2(p.x*1.5,p.z*12.+p.y*12.)));
  if(id<3.5)return vec3(.94,.9,.82);
  if(id<4.5)return vec3(.61,.25,.16)*(.85+.3*fbm(p.xy*5.));
  if(id<5.5)return vec3(.18,.36,.44);
  if(id<6.5)return vec3(.78,.6,.24);
  if(id<7.5)return mix(vec3(.61,.2,.14),vec3(.78,.5,.2),.5*fbm(p.xy*7.));
  return mix(vec3(.2,.3,.2),vec3(.78,.6,.24),.3+.5*fbm(p.xy*6.));
}
void main(){
  vec2 uv=(vUv*2.-1.)*vec2(uRes.x/uRes.y,1.);
  vec3 ro=vec3(0.,1.25,4.4),ta=vec3(.05,.5,0.);
  vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f),rd=normalize(f*3.+uv.x*r+uv.y*u);
  float t=0.;vec2 h=vec2(0.);
  for(int i=0;i<80;i++){h=map(ro+rd*t);if(h.x<.002||t>14.)break;t+=h.x*.9;}
  vec3 p=ro+rd*t,n=nrm(p),lv=uL-p;float ld=length(lv);vec3 l=lv/ld;
  float g=gate(p),nl=max(dot(n,l),0.);
  float sh=g*nl>.001?shadow(p+n*.01,l,ld,uEdge*8.):0.;
  float d=nl*sh*g*uI*1.25;
  vec3 a=alb(h.y,p),dark=vec3(.03,.025,.022),gnd=vec3(.353,.204,.145);
  vec3 c=mix(dark,mix(gnd,a,.35)*uGround*.75,smoothstep(0.,.2,d));
  c=mix(c,a*vec3(1.,.94,.82)*(.4+.8*d),smoothstep(.1,.42,d));
  float gl=h.y>3.5&&h.y<5.5?1.:(h.y>5.5?.22:0.);
  c+=vec3(1.,.93,.78)*gl*pow(max(dot(n,normalize(l-rd)),0.),48.)*sh*g*uI;
  float beam=0.,jt=hash21(vUv*uRes);
  for(int i=0;i<10;i++){beam+=gate(ro+rd*t*(float(i)+jt)/10.);}
  c+=vec3(1.,.9,.72)*beam*.004*t*uI;
  c*=1.-.3*dot(uv*.5,uv*.5);
  o=vec4(pow(c,vec3(.9)),1.);
}`;
  const TEN_SHOTS = [
    { l: [-3.6, 3.2, 2.4], tg: [-0.2, 0.5, 0], sweep: [-1.2, 0, 0], roll: -0.45 },
    { l: [3.8, 1.3, 2.6], tg: [0.2, 0.35, 0], sweep: [1, 0.3, 0], roll: 0.3 },
    { l: [-0.6, 3.8, 1.4], tg: [0.3, 0.2, 0.3], sweep: [0, 0.9, 0], roll: 0 },
  ];

  function tenWeave() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(41);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle = `rgba(40,24,14,${(0.04 + 0.07 * r()).toFixed(3)})`; g.fillRect(0, y, W, 1); }
    for (let x = 0; x < W; x += 3) { g.fillStyle = `rgba(40,24,14,${(0.04 + 0.07 * r()).toFixed(3)})`; g.fillRect(x, 0, 1, H); }
    g.strokeStyle = 'rgba(20,12,8,.25)'; g.lineWidth = 0.6;
    for (let k = 0; k < 26; k++) {
      let x = r() * W, y = r() * H, a = r() * TAU;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 30; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); }
      g.stroke();
    }
    return c;
  }

  function tenSheen() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(43);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let y = 1; y < H; y += 3) for (let x = 1; x < W; x += 3) { g.fillStyle = `rgba(170,120,80,${(r() * r() * 0.045).toFixed(3)})`; g.fillRect(x, y, 2, 1); }
    return c;
  }

  function tenLight(t, hold, ptr, out) {
    const period = hold + 3.2, s = TEN_SHOTS[Math.floor(t / period) % TEN_SHOTS.length], ts = t % period, first = TEN_SHOTS[0], on = ptr.on;
    const attack = EX.ease.expo(EX.seg(ts, 0.15, 1.9)), release = 1 - EX.ease.inOut(EX.seg(ts, period - 1.5, period - 0.1));
    const drift = 1 - EX.ease.expo(EX.seg(ts, 0.15, 5.5)), flick = 1 + 0.035 * Math.sin(t * 2.3) * Math.sin(t * 0.83 + 1);
    out.i = Math.max(attack * release, on) * flick; out.open = Math.max(attack, on); out.roll = EX.lerp(s.roll, first.roll, on);
    for (let a = 0; a < 3; a++) { out.l[a] = EX.lerp(s.l[a], first.l[a], on); out.tg[a] = s.tg[a] + s.sweep[a] * drift; }
    out.tg[0] = EX.lerp(out.tg[0], (ptr.x / W - 0.5) * 5.2, on);
    out.tg[1] = EX.lerp(out.tg[1], (0.5 - ptr.y / H) * 3 + 0.6, on);
    out.tg[2] = EX.lerp(out.tg[2], 0.2, on);
  }

  EX.add({
    cat: 'style', id: 'style-classical-tenebrism', title: 'Baroque tenebrism: one light opens on a still life',
    aka: 'about 1595 to 1670, Italy, Spain, the Netherlands, Flanders and France; chiaroscuro, candlelight painting',
    tool: 'WebGL2 fragment shader (raymarched still life, one gated light) + Canvas 2D canvas weave', runs: 'GPU',
    notice: 'Tenebrism is the extreme form of chiaroscuro that painters in Rome, Naples, Spain and Utrecht used in the 17th century: darkness fills most of the frame and one hidden, hard-edged light picks fragments out of it. Here every shot starts in black, a shutter of light opens with a fast attack and a slow settle, the scene holds still, then dips to black before the light comes from a new side. The warm red-brown ground supplies the narrow midtone. Move the pointer to aim the light.',
    use: 'dramatic product reveals, title cards for drama and true crime, moody food and object shots, any reveal where the light is the event',
    params: [
      { key: 'aperture', label: 'Light opening', min: 8, max: 26, step: 1, value: 15, unit: ' deg' },
      { key: 'edge', label: 'Shadow edge', min: 1, max: 8, step: 0.5, value: 5 },
      { key: 'ground', label: 'Ground midtone', min: 0, max: 1, step: 0.05, value: 0.7 },
      { key: 'hold', label: 'Hold', min: 3, max: 14, step: 0.5, value: 7, unit: ' s' },
    ],
    prompt: 'STYLE RECIPE, Baroque tenebrism. Palette: carbon shadow #0E0C0B, red-brown ground #5A3425, lead white #EFE6D0, yellow ochre #C69A3E, red ochre #9C3A27, azurite #2F5C70, dark copper green #2D4734. Shapes: a few plain objects (jug, bowl, fruit, white cloth) near the picture plane, in front of an empty dark wall. Darkness covers most of the frame. One hidden light source only, a window of light {aperture} wide with a hard edge (shadow hardness {edge} of 8), no fill light, no second source. No outlines: edges are lost in shadow. The red-brown ground shows through as the only midtone (strength {ground}). Texture: oil on canvas weave, fine cracks, a faint dusty beam. Motion: start in black; the light opens like a shutter with a fast attack and a slow settle (strong ease-out), holds on a still scene for {hold} with a small slow flicker, then dips to black and comes back from a new side. Never cut through white, never bounce, never light evenly.',
    setup(stage, L) {
      if (!EX.G.gl) return noGL(stage);
      const g = ctx2d(stage), prog = EX.G.prog(TEN_FS), weave = tenWeave(), sheen = tenSheen(), ptr = pointer(stage);
      const lt = { l: [0, 0, 0], tg: [0, 0, 0], i: 0, open: 0, roll: 0 };
      return (t, dt) => {
        settle(ptr, dt); tenLight(t, L.p.hold, ptr, lt);
        EX.G.draw(prog, null, { uL: lt.l, uTg: lt.tg, uAp: Math.tan(L.p.aperture * Math.PI / 180), uOpen: lt.open, uEdge: L.p.edge, uGround: L.p.ground, uI: lt.i, uRoll: lt.roll }, W, H);
        EX.G.copy(g, W, H);
        g.globalCompositeOperation = 'multiply'; g.drawImage(weave, 0, 0);
        g.globalCompositeOperation = 'lighter'; g.drawImage(sheen, 0, 0);
        g.globalCompositeOperation = 'source-over';
      };
    },
  });

  const DIV_FS = `
uniform float uZoom,uDot,uBeat,uWarm,uLens; uniform vec2 uFocus,uPtr;
const vec3 WHITE=vec3(.949,.933,.875),VERM=vec3(.851,.267,.169),CHRO=vec3(.949,.722,.118),ZINC=vec3(.902,.847,.31),EMER=vec3(.184,.635,.416),COBA=vec3(.173,.333,.659),ULTR=vec3(.176,.227,.604);
const vec3 FOL[5]=vec3[](vec3(.1,.14,.17),vec3(.27,.1,.15),vec3(.38,.2,.12),vec3(.02,.3,.13),vec3(.2,.25,.12));
struct S{vec3 a;vec3 b;vec3 c;float wb;float wc;float tint;float dir;};
float ell(vec2 n,vec2 c,vec2 r){return length((n-c)/r);}
S sky(vec2 n,float warm,vec2 sun){
  float ds=length(n-sun);
  S s=S(COBA,ZINC,VERM,clamp(.2+.45*warm-.55*ds+.5*n.y,0.,.8),.14*warm*smoothstep(.3,.5,n.y),.66-.2*(1.-warm),0.);
  if(ds<.07)s=S(CHRO,VERM,ZINC,.3-.2*warm,.3,.2,0.);
  float hill=.44+.028*sin(n.x*5.+1.)+.012*sin(n.x*13.);
  if(n.y>hill)s=S(ULTR,EMER,VERM,.4,.1+.1*warm,.28,0.);
  return s;
}
float poplar(vec2 n){
  float r=-1.;
  for(int i=0;i<5;i++){
    float fi=float(i);vec2 c=vec2(.62+.27*fi+.05*sin(fi*2.4),.335-.03*cos(fi*1.7)),rad=vec2(.044+.006*sin(fi*3.1),.15+.03*cos(fi*2.2));
    if(ell(n,c,rad)<1.)r=clamp(.5+.5*(n.x-c.x)/rad.x*sign(1.28-c.x),0.,1.);
  }
  return r;
}
S river(vec2 n,float warm,vec2 sun){
  float dp=n.y-.5,rip=sin(n.y*74.-uBeat*.7+sin(n.x*3.)*2.);
  S s=S(COBA,ZINC,ULTR,clamp(.04+.17*rip*warm,0.,.5),.24+.3*dp,.4+.1*rip,0.);
  if(poplar(vec2(n.x+.006*rip,1.-n.y))>=0.&&rip<.55)s=S(EMER,ULTR,COBA,.42,.2,.3,0.);
  if(abs(n.x-sun.x)<.035+.25*dp&&rip>.2)s=S(ZINC,VERM,CHRO,.18+.25*(1.-warm),.3,.35,0.);
  return s;
}
S boat(S s,vec2 n){
  vec2 d=n-vec2(.5+mod(uBeat*.011,.75),.6);
  if(abs(d.x)<.06*(1.-d.y/.14)&&d.y>.014&&d.y<.14&&sin(n.y*74.-uBeat*.7)>-.2)s=S(WHITE,ZINC,COBA,.3,.3,.6,0.);
  if(abs(d.x)<.07-.5*d.y&&abs(d.y)<.012)s=S(ULTR,VERM,COBA,.4,.1,.08,0.);
  if(d.x>.004&&d.y<-.014&&d.y>-.15+d.x*1.9)s=S(WHITE,ZINC,VERM,.3,.06,1.5,1.);
  if(d.x<-.004&&d.y<-.014&&d.y>-.11-d.x*2.3)s=S(WHITE,CHRO,VERM,.35,.08,1.3,1.);
  return s;
}
S scene(vec2 q,float warm){
  vec2 n=q/360.,sun=vec2(1.28,.17+.12*(1.-warm));
  S s=sky(n,warm,sun);
  float lit=poplar(n);
  if(lit>=0.)s=S(EMER,ULTR,CHRO,.5-.4*lit,.08+.45*lit*warm,.16,1.);
  if(n.y>.5){s=river(n,warm,sun);s=boat(s,n);}
  float bank=.81+.04*sin(n.x*2.2+.5)-.07*smoothstep(.9,1.78,n.x);
  if(n.y>bank){s=S(EMER,CHRO,VERM,.12+.45*warm,.07,.18,0.);if(ell(n,vec2(.42,.93),vec2(.34,.055))<1.)s=S(ULTR,EMER,VERM,.4,.14,.2,0.);}
  float tx=.2+.045*sin(n.y*3.+.5);
  if(n.y>.22&&abs(n.x-tx)<.02+.03*(n.y-.22))s=S(ULTR,VERM,EMER,.35,.12,.1,1.);
  for(int i=0;i<5;i++){
    vec3 f=FOL[i];vec2 dv=n-f.xy;
    if(length(dv)<f.z){float lt=clamp(.5+.5*dot(dv/f.z,normalize(sun-f.xy)),0.,1.);s=S(EMER,ULTR,CHRO,.5-.42*lt,.06+.5*lt*warm,.14,1.);}
  }
  float bd=min(min(q.x,640.-q.x),min(q.y,360.-q.y));
  if(bd<12.)s=S(ULTR,VERM,CHRO,.38,.1+.1*(1.-n.y),0.,0.);
  return s;
}
float warmAt(vec2 c){float w=uWarm+.3*sin(6.283*(uBeat/40.-c.x*uDot/900.-c.y*uDot/2400.));return clamp(floor(w*8.+.5)/8.,0.,1.);}
void main(){
  vec2 px=vec2(vUv.x,1.-vUv.y)*uRes,dp=px-uPtr;
  float m=1.+1.6*uLens*pow(1.-smoothstep(0.,95.,length(dp)),2.);
  vec2 q=uPtr+dp/m;q=uFocus+(q-uFocus)/uZoom;
  float sc=uZoom*m*uDot,aaw=min(.45,2.4/sc);
  vec2 g=q/uDot;
  vec3 col=WHITE*(.92+.07*vnoise(px*.9)+.03*hash21(px));
  float best=-1.,row0=floor(g.y);
  for(int j=-1;j<=1;j++){
    float row=row0+float(j),off=.5*mod(row,2.),c0=floor(g.x-off);
    for(int i=-1;i<=1;i++){
      vec2 id=vec2(c0+float(i),row),jit=hash22(id),ctr=vec2(id.x+.5+off,row+.5)+(jit-.5)*.5,dv=g-ctr;
      float pri=hash21(id+3.7);
      S s=scene(ctr*uDot,warmAt(ctr));
      float ang=s.dir*1.5708+(jit.y-.5)*1.1;
      vec2 e=vec2(cos(ang)*dv.x+sin(ang)*dv.y,-sin(ang)*dv.x+cos(ang)*dv.y);
      float dist=length(e/vec2(.74,.5)),cov=smoothstep(1.,1.-aaw,dist);
      if(cov>0.&&pri>best){
        best=pri;
        vec2 hh=hash22(id+11.3);
        vec3 pg=hh.x<s.wc?s.c:(hh.x<s.wc+s.wb?s.b:s.a);
        vec3 c=mix(pg,WHITE,clamp(s.tint*.52+(hh.y-.5)*.2,0.,.92));
        c*=1.+.16*clamp((-dv.x-dv.y)*1.4,-1.,1.)*smoothstep(.2,1.,dist);
        col=mix(col,c,cov);
      }
    }
  }
  o=vec4(col,1.);
}`;
  const DIV_FOCUS = [[461, 78], [262, 196], [84, 62]];
  const DIV_BEATS = { pull: 12, hold: 48 };

  function divView(t, beat, z0, out) {
    const total = DIV_BEATS.pull * 2 + DIV_BEATS.hold, b = t / beat, cyc = Math.floor(b / total), u = b - cyc * total;
    const ramp = x => Math.floor(x) + Math.min(1, (x - Math.floor(x)) / 0.4);
    let s = 0, f = cyc;
    if (u < DIV_BEATS.pull) s = 1 - ramp(u) / DIV_BEATS.pull;
    else if (u >= DIV_BEATS.pull + DIV_BEATS.hold) { s = ramp(u - DIV_BEATS.pull - DIV_BEATS.hold) / DIV_BEATS.pull; f = cyc + 1; }
    out.zoom = Math.pow(z0, EX.clamp01(s)); out.focus = DIV_FOCUS[f % DIV_FOCUS.length]; out.beat = Math.floor(b);
  }

  EX.add({
    cat: 'style', id: 'style-classical-divisionism', title: 'Divisionism: dots pull back into a river',
    aka: 'about 1884 to 1906, France, then Italy; Neo-Impressionism, pointillism (the popular name), optical mixture',
    tool: 'WebGL2 fragment shader (fixed dab lattice, pure pigment per dab) on a white ground', runs: 'GPU',
    notice: 'Divisionism is the method of the Neo-Impressionists in Paris from about 1884: small separate dabs of unmixed colour on a white ground, with complementary colours side by side, which the eye mixes at a distance. The dabs here stay on a fixed lattice and never travel. The view starts close on abstract dabs and pulls back in even steps until the river resolves; after that the light, the ripples and the sailboat move only as ordered waves of dab state. Move the pointer to step closer to one spot.',
    use: 'reveals that go from abstract to clear, calm brand loops, data-driven mosaics, title backgrounds with a print or fabric feel',
    params: [
      { key: 'dot', label: 'Dab size', min: 3, max: 8, step: 0.5, value: 5, unit: ' px' },
      { key: 'distance', label: 'Start distance', min: 2, max: 10, step: 0.5, value: 6, unit: 'x' },
      { key: 'warmth', label: 'Warmth', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'beat', label: 'Beat', min: 0.3, max: 1.2, step: 0.05, value: 0.5, unit: ' s' },
    ],
    prompt: 'STYLE RECIPE, divisionism (Neo-Impressionism). Palette, unmixed: lead white ground #F2EEDF, vermilion #D9442B, chrome yellow #F2B81E, zinc yellow #E6D84F, emerald green #2FA26A, cobalt blue #2C55A8, ultramarine #2D3A9A. No black, no line, no blended gradient. Shapes: the dab is the only unit, {dot} wide, near-uniform, on a fixed lattice; forms are simple still masses (poplars, a sailboat, a river bank) made by dab hue and density. Put complementary pairs side by side: orange dabs in blue shadow, red in green, yellow in the light. Composition: calm, horizontal bands, a painted border of dark dabs around the picture. Texture: thick dabs with a little relief, white ground showing between them. Motion: dabs never travel. Start {distance} closer on abstract dabs and pull back in even steps, one step per beat of {beat}, until the eye mixes the image. Then change only dab state in ordered waves: warm to cool light moves across the field (warmth {warmth}), ripples step down the water, the boat moves one lattice step at a time. Linear or stepped timing, no spring, no motion blur, no random shake.',
    setup(stage, L) {
      if (!EX.G.gl) return noGL(stage);
      const g = ctx2d(stage), prog = EX.G.prog(DIV_FS), ptr = pointer(stage), view = { zoom: 1, focus: DIV_FOCUS[0], beat: 0 }, at = [0, 0];
      return (t, dt) => {
        settle(ptr, dt); divView(t, L.p.beat, L.p.distance, view);
        at[0] = ptr.x; at[1] = ptr.y;
        EX.G.draw(prog, null, { uZoom: view.zoom, uDot: L.p.dot, uBeat: view.beat, uWarm: L.p.warmth, uLens: ptr.on, uFocus: view.focus, uPtr: at }, W, H);
        EX.G.copy(g, W, H);
      };
    },
  });

  const AN = { cream: '#F1E3C5', peach: '#E5B8A1', sage: '#9CAA7B', teal: '#6F9A95', gold: '#C69A3C', plum: '#5C3B5F', key: '#3A2A22', petal: '#F4DCC6', cx: 320, cy: 156, root: 351 };
  const NP = 48, AN_POW = 1.8;
  const dirOf = (th, m) => m > 0 ? th : Math.PI - th;

  function anAdd(list, o) {
    const s = Object.assign({ i: list.length, par: -1, at: 1, x: 0, y: 0, th: 0, len: 100, c0: 0, c1: 0, curl: 0, w: 2.4, base: 0.6, fill: '', leaf: 0, dot: 0, t0: 0, lag: 0, late: 0, dur: 2, depth: 0, wv: 0.08, sw: 0.2, flick: 0.6, ph: 0 }, o);
    s.i = list.length; s.ph = (s.i * 2.399) % TAU;
    if (s.par >= 0) { const q = list[s.par]; s.t0 = Math.max(s.late, q.t0 + q.dur * Math.pow(s.at, 1 / AN_POW) + s.lag); } else s.t0 = s.lag;
    list.push(s); return s.i;
  }

  function anBloom(list, par, n, len, w, fill, late, span) {
    for (let i = 0; i < n; i++) {
      const k = i % 2 ? n - 1 - (i >> 1) : i >> 1, a = (k / (n - 1) - 0.5) * span, far = Math.abs(a) / (span / 2);
      anAdd(list, { par, at: 1, th: a, len: len * (1 - 0.2 * far), c0: Math.sign(a) * 0.5, c1: Math.sign(a) * 2.4, w, fill, leaf: 1, late, lag: 0.1 + 0.12 * i, dur: 0.9, depth: 2, wv: 0.04, sw: 0.1, flick: 0.4 });
    }
  }

  function anRibbons(list, r) {
    const xs = [6, 14, 12], ys = [128, 156, 186], ths = [-0.55, 0.05, 0.3], lens = [318, 296, 225], c0s = [2.4, 1.6, 1.2], c1s = [-1.6, -2.6, -3.2], curls = [-26, -24, -24], ws = [12, 9, 7], fills = [AN.peach, AN.gold, AN.teal];
    for (let k = 0; k < 2; k++) {
      for (let j = 0; j < 3; j++) {
        const m = k ? -1 : 1, v = 0.86 + 0.26 * r();
        const o = { x: AN.cx + m * xs[j], y: ys[j], th: dirOf(ths[j], m), len: lens[j] * v, c0: m * c0s[j], c1: m * c1s[j], curl: m * curls[j], w: ws[j], fill: fills[j], base: 0.75, lag: 0.1 + j * 0.35 + k * 0.2, dur: 2.6, wv: 0.1, sw: 0.25, flick: 0.9 };
        const id = anAdd(list, o);
        anAdd(list, Object.assign({}, o, { x: o.x - m * 4, y: o.y + 5, len: o.len * 1.06, c0: o.c0 * 1.12, w: 2.2, fill: '', lag: o.lag + 0.5, depth: 1, wv: 0.13, flick: 1.2 }));
        const tn = anAdd(list, { par: id, at: 0.42 + 0.1 * j, th: -m * 1, len: 64 + 30 * r(), c0: m * 1.5, c1: -m, curl: -m * 16, w: 2.2, late: 10 + j * 3 + k * 1.5, dur: 1.8, depth: 1, wv: 0.12, sw: 0.35, flick: 1.3 });
        anBloom(list, tn, 4, 16, 9, j === 1 ? AN.petal : AN.peach, 19 + j * 2.6 + k * 1.3, 2.6);
      }
    }
  }

  function anStems(list, r) {
    for (let k = 0; k < 2; k++) {
      const m = k ? -1 : 1, v = 0.9 + 0.2 * r();
      const A = anAdd(list, { x: AN.cx + m * 3, y: AN.root, th: dirOf(-0.62, m), len: 268 * v, c0: m * 1.6, c1: -m * 2.6, curl: -m * 24, w: 7, fill: AN.sage, base: 0.8, lag: 0.1 + k * 0.25, dur: 2.8, wv: 0.05, sw: 0.14, flick: 0.7 });
      for (let j = 0; j < 3; j++) {
        const sd = j % 2 ? 1 : -1;
        anAdd(list, { par: A, at: 0.2 + 0.19 * j, th: sd * m * 0.75, len: (54 - 6 * j) * v, c0: -sd * m * 1.3, w: 15 - 2 * j, fill: j % 2 ? AN.teal : AN.sage, leaf: 1, lag: 0.15, dur: 1.1, depth: 1, wv: 0.07, sw: 0.2, flick: 0.4 });
      }
      anAdd(list, { par: A, at: 0.78, th: -m * 0.9, len: 96, c0: m * 1.8, curl: -m * 22, w: 2.4, lag: 0.2, dur: 1.9, depth: 1, wv: 0.12, sw: 0.35, flick: 1.3 });
      const B = anAdd(list, { x: AN.cx + m * 2, y: AN.root, th: dirOf(-1.15, m), len: 172 * v, c0: -m * 1.2, c1: m * 2.4, curl: m * 7, w: 5.5, fill: AN.sage, base: 0.8, lag: 0.5 + k * 0.25, dur: 2.5, wv: 0.05, sw: 0.14, flick: 0.6 });
      anAdd(list, { par: B, at: 0.36, th: m * 0.8, len: 46, c0: -m * 1.3, w: 13, fill: AN.sage, leaf: 1, lag: 0.15, dur: 1.1, depth: 1, wv: 0.07, sw: 0.2, flick: 0.4 });
      anAdd(list, { par: B, at: 0.62, th: -m * 0.7, len: 40, c0: m * 1.3, w: 11, fill: AN.teal, leaf: 1, lag: 0.15, dur: 1.1, depth: 1, wv: 0.07, sw: 0.2, flick: 0.4 });
      anBloom(list, B, 3, 30, 12, AN.peach, 0, 1.1);
    }
  }

  function anLily(list) {
    const C = anAdd(list, { x: AN.cx, y: AN.root, th: -Math.PI / 2, len: 172, c0: 0.45, c1: -0.45, w: 6.5, fill: AN.sage, base: 0.85, lag: 0.05, dur: 2.4, wv: 0.03, sw: 0.1, flick: 0.3 });
    for (let k = 0; k < 2; k++) {
      const m = k ? -1 : 1;
      anAdd(list, { par: C, at: 0.28, th: m * 0.8, len: 84, c0: m * 1.6, w: 17, fill: AN.sage, leaf: 1, lag: 0.2, dur: 1.4, depth: 1, wv: 0.06, sw: 0.2, flick: 0.4 });
    }
    anBloom(list, C, 5, 72, 25, AN.petal, 0, 2.9);
    for (let j = 0; j < 3; j++) anAdd(list, { par: C, at: 1, th: (j - 1) * 0.35, len: 40 + 6 * (j % 2), w: 1.8, dot: 1, lag: 1.1 + 0.15 * j, dur: 0.8, depth: 2, wv: 0.05, sw: 0.25, flick: 0.8 });
  }

  function anRing() {
    const c = canvas2d(250, 250), g = ctx2d(c), r = EX.rng(31), cols = [AN.gold, AN.gold, '#D8B45A', AN.gold, AN.sage, AN.gold, AN.teal, '#B88A30', AN.peach];
    g.translate(125, 125);
    g.fillStyle = AN.key; g.beginPath(); g.arc(0, 0, 122, 0, TAU); g.arc(0, 0, 94, 0, TAU, true); g.fill();
    for (let row = 0; row < 3; row++) {
      const r0 = 96 + row * 8.4, r1 = r0 + 7.2, n = Math.floor(TAU * r0 / 8.5);
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU + 0.012, a1 = (i + 1) / n * TAU - 0.012;
        g.fillStyle = row === 1 && i % 5 === 0 ? AN.plum : cols[Math.floor(r() * cols.length)];
        g.globalAlpha = 0.76 + 0.24 * r();
        g.beginPath(); g.arc(0, 0, r1, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fill();
      }
    }
    return c;
  }

  function anBands(g) {
    const ys = [12, 334];
    for (let k = 0; k < 2; k++) {
      const y = ys[k];
      g.fillStyle = AN.plum; g.fillRect(12, y, 616, 14);
      g.fillStyle = AN.gold; g.beginPath();
      for (let x = 12; x < 628; x += 14) { g.moveTo(x, y + 14); g.lineTo(x + 7, y); g.lineTo(x + 14, y + 14); }
      g.fill();
      g.strokeStyle = AN.key; g.lineWidth = 1.2; g.beginPath();
      for (let x = 12; x < 628; x += 14) { g.moveTo(x, y + 14); g.lineTo(x + 7, y); g.lineTo(x + 14, y + 14); }
      g.rect(12, y, 616, 14); g.stroke();
    }
    g.lineWidth = 2; g.strokeRect(7, 7, 626, 346);
  }

  function anPaper() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(12);
    g.fillStyle = AN.cream; g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(AN.cx, AN.cy, 130, AN.cx, AN.cy, 420); v.addColorStop(0, 'rgba(229,184,161,0)'); v.addColorStop(1, 'rgba(198,154,60,.32)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    const d = g.createRadialGradient(AN.cx, AN.cy - 20, 10, AN.cx, AN.cy, 96); d.addColorStop(0, '#7A557C'); d.addColorStop(1, AN.plum);
    g.fillStyle = d; g.beginPath(); g.arc(AN.cx, AN.cy, 95, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(198,154,60,.55)'; g.lineWidth = 1;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(AN.cx, AN.cy, 86 - k * 5, 0, TAU); g.stroke(); }
    g.fillStyle = AN.gold;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.arc(AN.cx + Math.cos(a) * 66, AN.cy + Math.sin(a) * 66, i % 2 ? 1.4 : 2.6, 0, TAU); g.fill(); }
    anBands(g);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(58,42,34,${(r() * 0.06).toFixed(3)})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
    return c;
  }

  function anGrain() {
    const c = canvas2d(W, H), g = ctx2d(c), r = EX.rng(13);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 16000; i++) { g.fillStyle = `rgba(90,66,48,${(r() * 0.13).toFixed(3)})`; g.fillRect(r() * W, r() * H, 1, 1); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(241,227,197,${(0.2 + r() * 0.3).toFixed(3)})`; g.fillRect(r() * W, r() * H, 1 + r(), 1); }
    return c;
  }

  function anShape(s, P, t, tt, sway, p) {
    const o = s.i * NP, du = 1 / (NP - 1), ds = s.len * du, age = tt - s.t0 - s.dur;
    let x = s.x, y = s.y, h = s.th;
    if (s.par >= 0) { const k = s.par * NP + Math.round(s.at * (NP - 1)); x = P.x[k]; y = P.y[k]; h = P.h[k] + s.th; }
    const flick = age > 0 ? p.whip * s.flick * Math.exp(-2.6 * age) * Math.sin(7 * age) : 0;
    const lag = t - 0.35 * s.depth, bend = (0.3 * Math.sin(lag * 0.31) + 0.18 * Math.sin(lag * 0.53 + 1) + sway[s.depth]) * s.sw;
    for (let i = 0; i < NP; i++) {
      const u = i * du, tip = Math.max(0, (u - 0.55) / 0.45);
      const a = h + p.wave * (s.wv * Math.sin(TAU * (1.1 * u - 0.1 * t) - s.ph) + bend) * u + flick * tip * tip;
      P.x[o + i] = x; P.y[o + i] = y; P.h[o + i] = a;
      x += Math.cos(a) * ds; y += Math.sin(a) * ds;
      h += (s.c0 + (s.c1 - s.c0) * u + s.curl * u * u * u * u * u) * du;
    }
  }

  function anOutline(g, S, m, grow, color) {
    g.beginPath();
    for (let i = 0; i < m; i++) { const w = Math.max(0, S.w[i] + grow), X = S.x[i] + S.nx[i] * w, Y = S.y[i] + S.ny[i] * w; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
    for (let i = m - 1; i >= 0; i--) { const w = Math.max(0, S.w[i] + grow); g.lineTo(S.x[i] - S.nx[i] * w, S.y[i] - S.ny[i] * w); }
    g.closePath(); g.fillStyle = color; g.fill();
  }

  function anDraw(g, s, P, f, p, S) {
    if (f <= 0) return;
    const o = s.i * NP, idx = f * (NP - 1), n = Math.min(NP - 1, Math.floor(idx)), fr = idx - n, m = n + (fr > 0.001 ? 2 : 1), line = 1.25 * p.weight;
    for (let i = 0; i < m; i++) {
      const j = Math.min(i, n), e = i > n ? fr : 0, k = o + j, k2 = Math.min(k + 1, o + NP - 1), u = (j + e) / (NP - 1), a = P.h[k];
      const prof = s.leaf ? Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02)), 0.75) : s.base * Math.pow(1 - u, 0.7) + (1 - s.base) * Math.sin(Math.PI * u);
      S.x[i] = P.x[k] + (P.x[k2] - P.x[k]) * e; S.y[i] = P.y[k] + (P.y[k2] - P.y[k]) * e;
      S.nx[i] = -Math.sin(a); S.ny[i] = Math.cos(a);
      S.w[i] = 0.5 * s.w * (s.fill ? 1 : p.weight) * prof * Math.min(1, (f - u) * 7 + 0.04);
    }
    anOutline(g, S, m, s.fill ? line : 0.25, AN.key);
    if (s.fill) anOutline(g, S, m, 0, s.fill);
    if (s.leaf && m > 3) { g.strokeStyle = AN.key; g.lineWidth = 0.7 * p.weight; g.beginPath(); g.moveTo(S.x[0], S.y[0]); for (let i = 1; i < m - 1; i++) g.lineTo(S.x[i], S.y[i]); g.stroke(); }
    if (s.dot && f >= 1) { g.fillStyle = AN.key; g.beginPath(); g.arc(S.x[m - 1], S.y[m - 1], 3.4, 0, TAU); g.fill(); g.fillStyle = AN.gold; g.beginPath(); g.arc(S.x[m - 1], S.y[m - 1], 2.2, 0, TAU); g.fill(); }
  }

  function anHalo(g, ring, t, tt) {
    const e = EX.ease.inOut(EX.seg(tt, 0.05, 2.8));
    if (e <= 0) return;
    g.save();
    g.beginPath(); g.moveTo(AN.cx, AN.cy); g.arc(AN.cx, AN.cy, 130, -Math.PI / 2, -Math.PI / 2 + TAU * e); g.closePath(); g.clip();
    g.translate(AN.cx, AN.cy); g.rotate(t * 0.04); g.drawImage(ring, -125, -125);
    g.restore();
  }

  EX.add({
    cat: 'style', id: 'style-classical-artnouveau', title: 'Art Nouveau: whiplash lines grow a poster',
    aka: 'about 1890 to 1914, Europe and the United States; Jugendstil, Secession style, Modern Style, the whiplash line',
    tool: 'Canvas 2D (clothoid curves with changing line weight, mosaic halo, lithograph grain)', runs: 'CPU',
    notice: 'Art Nouveau is the decorative style of about 1890 to 1914, from Brussels and Paris to Vienna and Glasgow, built on plant forms and one fluid contour line; its signature is the whiplash, an S-curve that ends in a coil. Each line here grows from its root, slow at first and fastest at the tip, where it flicks past its rest shape and settles. Leaves, tendrils and blossoms open only after their stem arrives and follow it with a delay, behind a mosaic halo that draws on as an arc and turns slowly. Move the pointer left or right to bend the growth.',
    use: 'poster and label reveals, wedding and event titles, cosmetics and tea packaging motion, ornamental frames and borders that grow on',
    params: [
      { key: 'whip', label: 'Whip flick', min: 0, max: 1.6, step: 0.1, value: 0.8 },
      { key: 'wave', label: 'Sway', min: 0, max: 2, step: 0.1, value: 1 },
      { key: 'weight', label: 'Line weight', min: 0.6, max: 1.8, step: 0.1, value: 1 },
      { key: 'grow', label: 'Growth speed', min: 0.5, max: 2, step: 0.1, value: 1, unit: 'x' },
    ],
    prompt: 'STYLE RECIPE, Art Nouveau poster. Palette: cream paper #F1E3C5, pastel peach #E5B8A1, sage green #9CAA7B, muted blue-green #6F9A95, gold ochre #C69A3C, aubergine #5C3B5F, dark brown key line #3A2A22. Shapes: asymmetrical S-curves (whiplash) that end in a coil, at every scale: stems, ribbons, tendrils; long leaves, a lily, small blossoms; a round mosaic halo behind the centre; zigzag gold bands at top and bottom. Line: one continuous dark contour with changing weight (weight {weight}) around flat pastel colour, no shading, no perspective. Composition: one flower on the centre axis in front of the halo, flat space, the border is part of the design. Texture: colour lithograph on cream paper with fine grain. Motion: every line grows from its root, slow at the root, faster through the bend, with a quick flick at the tip that overshoots a little and settles (flick {whip}); growth speed {grow}. A child part starts only when its parent stem reaches it and follows with a delay. At rest a slow sine wave travels along each curve (sway {wave}). The halo draws on as an arc and turns slowly. No straight slides, no hard cuts, no mechanical symmetric timing.',
    setup(stage, L) {
      const g = ctx2d(stage), r = EX.rng(77), list = [], ptr = pointer(stage), sway = [0, 0, 0];
      anRibbons(list, r); anStems(list, r); anLily(list);
      const paper = anPaper(), ring = anRing(), grain = anGrain(), n = list.length * NP;
      const P = { x: new Float32Array(n), y: new Float32Array(n), h: new Float32Array(n) };
      const S = { x: new Float32Array(NP + 2), y: new Float32Array(NP + 2), nx: new Float32Array(NP + 2), ny: new Float32Array(NP + 2), w: new Float32Array(NP + 2) };
      return (t, dt) => {
        settle(ptr, dt);
        const tt = t * L.p.grow, tg = ptr.on * (ptr.x - AN.cx) / AN.cx * 1.3;
        for (let d = 0; d < 3; d++) sway[d] += (tg - sway[d]) * Math.min(1, dt * 5 / (1 + d * 1.6));
        g.drawImage(paper, 0, 0); anHalo(g, ring, t, tt);
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          anShape(s, P, t, tt, sway, L.p);
          anDraw(g, s, P, Math.pow(EX.clamp01((tt - s.t0) / s.dur), AN_POW), L.p, S);
        }
        g.globalCompositeOperation = 'multiply'; g.drawImage(grain, 0, 0); g.globalCompositeOperation = 'source-over';
      };
    },
  });
})();
