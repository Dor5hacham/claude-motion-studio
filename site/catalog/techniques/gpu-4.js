/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// GPU shaders, fourth set: back-lit jade (fake subsurface scattering), a sunburst watch dial (anisotropic GGX) and a cel-shaded pond (G-buffer edge detection).
(function () {
  const G = EX.G; if (!G.gl) return;
  const W = 640, H = 360;
  const follow = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-k * dt));
  const pointer = cv => {
    const m = { x: W / 2, y: H / 2, on: false };
    cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); m.x = (e.clientX - r.left) * cv.width / r.width; m.y = (e.clientY - r.top) * cv.height / r.height; m.on = true; });
    cv.addEventListener('pointerleave', () => { m.on = false; });
    return m;
  };

  const JADE_FS = `
uniform vec3 uL; uniform float uDen,uG,uRel,uPol,uYaw;
const vec3 LAMP=vec3(1.,.8,.56);
vec3 SIG;
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 loc(vec3 p){p.y-=.02;p.xz=r2(uYaw)*p.xz;return p;}
float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdDisc(vec3 p){float bb=length(p)-1.12;if(bb>.1)return bb;
  float r=length(p.xy),h=mix(.08,.05,smoothstep(.36,1.,r))+.022*exp(-pow((r-.39)/.024,2.))+.022*exp(-pow((r-.945)/.024,2.));
  float k=clamp(floor((r-.48)/.12+.5),0.,3.),rk=.48+k*.12,n=floor(6.2832*rk/.125),o=.5*mod(k,2.);
  float a=(floor(atan(p.y,p.x)/6.2832*n+o)+.5-o)*6.2832/n,d=length(p.xy-rk*vec2(cos(a),sin(a)));
  float dome=uRel*.04*(.5+.5*cos(3.1416*min(d/.056,1.)))*smoothstep(.42,.45,r)*smoothstep(.93,.9,r);
  vec2 e=vec2(max(r-1.,.34-r),abs(p.z)-h-dome)+.03;return (length(max(e,0.))+min(max(e.x,e.y),0.)-.03)*.7;}
float sdStand(vec3 p){return sdBox(p-vec3(0,-1.02,0),vec3(.64,.09,.22),.035);}
vec2 map(vec3 p){vec3 q=loc(p);vec2 r=vec2(sdDisc(q),1.);float s=sdStand(q);if(s<r.x)r=vec2(s,2.);float f=p.y+1.11;if(f<r.x)r=vec2(f,3.);return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
vec3 env(vec3 r){vec3 c=vec3(.01,.012,.022)*(1.2+r.y);
  c+=vec3(.8,.88,1.)*1.3*smoothstep(.45,.6,r.y)*smoothstep(.8,.5,abs(r.x));
  c+=vec3(.6,.72,.9)*.8*smoothstep(.94,.98,dot(r,normalize(vec3(-.85,.25,-.45))));return c;}
float thick(vec3 p,vec3 n,vec3 rd,out vec3 q){q=p-n*.012;float th=.012;for(int i=0;i<36;i++){float d=-sdDisc(loc(q));if(d<.0015)break;float s=max(d,.008);q+=rd*s;th+=s;}return th;}
vec3 lightT(vec3 o,vec3 l,float mt){float t=.03,th=0.,r=1.;
  for(int i=0;i<72;i++){vec3 q=loc(o+l*t);float dj=sdDisc(q),ds=sdStand(q);r=min(r,10.*ds/t);if(r<.003)return vec3(0);
    float s=clamp(min(abs(dj),ds),.012,.3);if(dj<0.)th+=s;t+=s;if(t>mt)break;}
  return clamp(r,0.,1.)*exp(-SIG*th);}
vec3 jade(vec3 p,vec3 n,vec3 rd){vec3 v=-rd,ql=loc(p);
  float cl=fbm(ql.xy*1.6+vec2(3.1,1.7)+ql.z),vn=smoothstep(.12,0.,abs(fbm(ql.xy*1.2+7.)-.5)),yl=fbm(ql.xy*.9-4.);
  vec3 sig=SIG*(.35+1.3*cl)*(1.-.55*vn)*vec3(.55+.9*yl,1.,1.),q;float th=thick(p,n,rd,q);vec3 nb=nor(q),lq=uL-q;float dq=length(lq);lq/=dq;
  float back=max(dot(nb,lq)*.7+.3,0.),c=dot(rd,lq),g=uG,hg=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);
  vec3 ab=exp(-sig*th),tr=LAMP*ab*back*(hg*.45+.35)*.95/(1.+dq*dq*.3)+ab*vec3(.25,.3,.42)*.2;
  vec3 l=uL-p;float dl=length(l);l/=dl;vec3 body=vec3(.08,.34,.2)*(.6+.6*cl);
  vec3 dif=body*(LAMP*max(dot(n,l)+.35,0.)/1.35*1.5/(1.+dl*dl*.3)+vec3(.35,.45,.6)*.4*(.6+.4*n.y));
  float fr=.04+.96*pow(1.-max(dot(n,v),0.),5.);vec3 R=reflect(rd,n);
  vec3 sp=(env(R)*.4+LAMP*6.*pow(max(dot(R,l),0.),220.))*fr*(.1+.9*uPol);
  return tr+dif*(1.-fr)+sp;}
vec3 wood(vec3 p,vec3 n,vec3 rd){vec3 q=loc(p);float gr=.5+.5*sin(q.x*38.+fbm(q.xz*vec2(1.5,9.)+q.y*3.)*9.);
  vec3 alb=vec3(.2,.075,.04)*(.65+.45*gr),l=uL-p;float dl=length(l);l/=dl;vec3 T=lightT(p+n*.01,l,dl);
  float fr=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
  return alb*(LAMP*T*max(dot(n,l),0.)*1.6/(1.+dl*dl*.3)+vec3(.35,.45,.6)*.2*(.6+.4*n.y))+env(reflect(rd,n))*fr*.6;}
vec3 floorC(vec3 p,vec3 rd){vec3 l=uL-p;float dl=length(l);l/=dl;vec3 T=lightT(p+vec3(0,.005,0),l,dl);
  vec3 alb=vec3(.08,.082,.095)*(.8+.4*fbm(p.xz*3.)),R=reflect(rd,vec3(0,1,0));
  return alb*(LAMP*T*max(l.y,0.)*1.6/(1.+dl*dl*.9)+vec3(.35,.45,.6)*.12)+LAMP*T*pow(max(dot(R,l),0.),40.)*.25/(1.+dl*dl*.9);}
void main(){vec2 uv=(vUv-.5)*vec2(uRes.x/uRes.y,1.);
  vec3 ro=vec3(0,.45,-4.1),ta=vec3(0,-.22,0),ww=normalize(ta-ro),uu=normalize(cross(vec3(0,1,0),ww)),vv=cross(ww,uu);
  vec3 rd=normalize(uv.x*uu+uv.y*vv+1.22*ww);SIG=uDen*vec3(9.,1.7,5.);
  float t=0.;vec2 h=vec2(1,0);for(int i=0;i<120;i++){h=map(ro+rd*t);if(abs(h.x)<.0007*t||t>16.)break;t+=h.x;}
  vec3 lv=uL-ro;float tl=dot(lv,rd),dl=length(lv-rd*max(tl,0.));
  vec3 bg=vec3(.006,.007,.014)+vec3(.02,.021,.038)*vUv.y+LAMP*.07*exp(-dl*1.6),col=bg;
  if(t<16.){vec3 p=ro+rd*t,n=nor(p);col=h.y<1.5?jade(p,n,rd):h.y<2.5?wood(p,n,rd):floorC(p,rd);col=mix(col,bg,smoothstep(5.,12.,t));}
  col+=LAMP*(.0025/(dl*dl+.0006)+.03*exp(-dl*4.))*(t<tl?.2:1.);
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(.4545));
  vec2 q=vUv-.5;col*=1.-.6*dot(q,q);o=vec4(col,1);}`;

  let jadeProg = null;
  EX.add({
    cat: 'gpu', id: 'gpu4-jade', title: 'Back-lit jade carving', aka: 'subsurface scattering, translucency, fake SSS, thickness-based transmission, jade, wax, marble, skin', tool: 'GLSL fragment shader (ray marching, thickness marched through the stone, per-channel Beer-Lambert absorption, Henyey-Greenstein phase)', runs: 'GPU',
    notice: 'A carved jade disc stands in front of a warm lamp. Where the view ray enters the stone, a second march measures how far it travels inside before it leaves. Over that distance the lamp light loses red and blue faster than green (Beer-Lambert), so thin rims glow pale and the carved grains stay deep green. A Henyey-Greenstein phase makes the glow strongest when the lamp is right behind, and the light that gets through tints the floor. Move the pointer to move the lamp.',
    use: 'jade, wax, soap, marble, skin and leaf materials, back-lit product shots, candles and lampshades',
    params: [
      { key: 'den', label: 'Absorption', min: 0.4, max: 4, step: 0.1, value: 1.6 },
      { key: 'g', label: 'Forward scatter g', min: 0, max: 0.9, step: 0.05, value: 0.6 },
      { key: 'rel', label: 'Carved relief', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'pol', label: 'Polish', min: 0, max: 1, step: 0.05, value: 0.5 },
    ],
    prompt: 'Ray-march a carved jade bi disc (grain-pattern relief {rel}) on a rosewood stand, back-lit by a warm lamp that drifts behind it. Fake subsurface scattering: march the view ray through the stone to measure its thickness, absorb the lamp light per channel with Beer-Lambert at density {den} (red and blue die first, so thin rims glow pale and thick grains stay deep green), Henyey-Greenstein forward scatter g = {g}, cloudy inclusions, polished Fresnel coat {pol}, the green light that passes through falls on the floor, dark navy studio, 60 fps.',
    setup(cv, L) {
      const ctx = cv.getContext('2d'); const m = pointer(cv); const lp = [1.2, 0.4, 1.3];
      jadeProg = jadeProg || G.prog(JADE_FS);
      return (t, dt) => {
        const tx = m.on ? (m.x / W - 0.5) * 4.2 : 1.05 * Math.sin(t * 0.37);
        const ty = m.on ? Math.max(-0.75, (0.5 - m.y / H) * 3 - 0.1) : 0.15 + 0.45 * Math.sin(t * 0.53 + 0.8);
        const tz = m.on ? 1.25 : 1.35 + 0.25 * Math.cos(t * 0.37);
        lp[0] = follow(lp[0], tx, dt, 6); lp[1] = follow(lp[1], ty, dt, 6); lp[2] = follow(lp[2], tz, dt, 6);
        G.draw(jadeProg, null, { uL: lp, uDen: L.p.den, uG: L.p.g, uRel: L.p.rel, uPol: L.p.pol, uYaw: 0.5 * Math.sin(t * 0.19) }, W, H); G.copy(ctx, W, H);
      };
    },
  });

  const DIAL_FS = `
uniform sampler2D uP; uniform vec3 uLp,uCam,uDial; uniform float uHa,uMa,uSa,uAnis,uRough,uMode;
vec2 rp(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
float ggxA(vec3 h,vec3 t,vec3 b,vec3 n,float at,float ab){float x=dot(h,t)/at,y=dot(h,b)/ab,z=dot(h,n),d=x*x+y*y+z*z;return 1./(PI*at*ab*d*d);}
vec3 studio(vec3 r,vec3 l){vec3 c=vec3(.02,.021,.026)+vec3(.05,.05,.06)*max(r.y,0.);
  c+=vec3(1.,.96,.9)*(2.2*smoothstep(.9,.975,dot(r,l))+.45*smoothstep(-.1,.9,dot(r,l)));
  c+=vec3(.55,.6,.7)*.7*smoothstep(.55,.62,r.y)*smoothstep(.5,.3,abs(r.x));return c;}
vec3 metal(vec3 P,vec3 n,float a,vec3 tint){vec3 v=normalize(uCam-P),l=normalize(uLp-P),h=normalize(v+l);float nl=max(dot(n,l),0.);
  vec3 F=mix(tint,vec3(1),pow(1.-max(dot(n,v),0.),5.));return F*(studio(reflect(-v,n),l)*.8+ggx(max(dot(n,h),0.),a)*nl*.35);}
vec3 brushed(vec3 P,vec3 n,vec3 t,float at,float ab){vec3 v=normalize(uCam-P),l=normalize(uLp-P),h=normalize(v+l),b=normalize(cross(n,t));t=cross(b,n);
  return vec3(.8,.81,.84)*(studio(reflect(-v,n),l)*.25+.05+ggxA(h,t,b,n,at,ab)*max(dot(n,l),0.)*.3);}
vec3 dial(vec2 p,vec3 P){float r=length(p);vec2 rd2=r>1e-4?p/r:vec2(1,0),tg=uMode<.5?rd2:uMode<1.5?vec2(-rd2.y,rd2.x):vec2(1,0);
  float ix=uMode<.5?floor(atan(p.y,p.x)*120.):uMode<1.5?floor(r*480.):floor(p.y*480.+3.*vnoise(p*4.)),hs=hash21(vec2(ix,3.7));
  vec3 n=vec3(0,0,1),T=vec3(tg,0),B=vec3(-tg.y,tg.x,0),v=normalize(uCam-P),l=normalize(uLp-P),h=normalize(v+l);
  float ab=uRough,at=uRough*(1.-.94*uAnis),nl=max(l.z,0.);vec3 base=uDial*mix(1.,.3,smoothstep(.3,1.,r));
  vec3 F=mix(base*2.5+.06,vec3(1),pow(1.-max(dot(h,v),0.),5.));
  return base*(.16+.45*nl)+F*ggxA(h,T,B,n,at,ab)*(.7+.6*hs)*nl*.45+studio(reflect(-v,n),l)*base*.4;}
float idxD(vec2 p){float a=atan(p.x,p.y),k=floor(a/.5236+.5);vec2 q=rp(p,k*.5236);
  if(abs(k)<.5)return sdRB(vec2(abs(q.x)-.042,q.y-.74),vec2(.022,.1),.008);if(abs(k-3.)<.5)return 1.;return sdRB(q-vec2(0,.745),vec2(.027,.09),.008);}
float dauph(vec2 q,float len,float w){q.x=abs(q.x);vec2 A=vec2(0,-.13),B=vec2(w,.1);vec2 n1=normalize(vec2(B.y-A.y,-B.x)),n2=normalize(vec2(len-B.y,B.x));return max(dot(q-A,n1),dot(q-B,n2));}
float secD(vec2 q){return min(min(sdRB(q-vec2(0,.36),vec2(.0055,.56),.005),length(q-vec2(0,-.17))-.034),abs(length(q-vec2(0,.66))-.03)-.008);}
vec3 handC(vec2 q,float ang,vec3 P,float aa){vec3 n1=normalize(vec3(rp(vec2(.6,.1),-ang),1.)),n2=normalize(vec3(rp(vec2(-.6,.1),-ang),1.));
  return mix(metal(P,n2,.05,vec3(.93)),metal(P,n1,.05,vec3(.93)),smoothstep(-aa,aa,q.x));}
vec3 caseC(vec2 p,vec3 P,vec3 col,float aa){float r=length(p);vec2 rad=r>1e-4?p/r:vec2(1,0);
  float sl=sdRB(vec2(abs(p.x)-.57,abs(p.y)-1.1),vec2(.085,.22),.06);
  if(sl<aa){float e=.003;vec2 g=vec2(sdRB(vec2(abs(p.x+e)-.57,abs(p.y)-1.1),vec2(.085,.22),.06)-sl,sdRB(vec2(abs(p.x)-.57,abs(p.y+e)-1.1),vec2(.085,.22),.06)-sl)/e;
    float bev=smoothstep(-.03,0.,sl);vec3 n=normalize(vec3(g*bev*1.2,1.));
    col=mix(col,mix(brushed(P,n,vec3(0,1,0),.03,.35),metal(P,n,.05,vec3(.9)),bev),smoothstep(aa,-aa,sl));}
  float sc=sdRB(p-vec2(1.24,0.),vec2(.075,.1),.03);
  if(sc<aa){vec3 n=normalize(vec3(0.,(fract(p.y*27.)-.5)*1.4,1.));col=mix(col,brushed(P,n,vec3(1,0,0),.04,.3)*(.6+.4*smoothstep(-.03,-.01,-abs(p.y))),smoothstep(aa,-aa,sc));}
  if(r<1.17+aa){vec3 cc;if(r>1.1)cc=brushed(P,normalize(vec3(rad*.85,1.)),vec3(-rad.y,rad.x,0),.04,.4);
    else{float s=clamp((r-1.0375)/.0625,-1.,1.);cc=metal(P,normalize(vec3(rad*s*1.1,sqrt(1.-s*s)+.15)),.06,vec3(.9,.91,.93));}
    cc*=1.-.75*smoothstep(.008,0.,abs(r-1.1));col=mix(col,cc,smoothstep(aa,-aa,r-1.17));}
  return col;}
vec3 bgC(vec2 p,vec3 Ld,float aa){vec2 sp=p+Ld.xy/max(Ld.z,.2)*.12;float sd=min(length(sp)-1.18,sdRB(sp,vec2(.48,3.),.05));
  vec3 col=mix(vec3(.022,.02,.024),vec3(.065,.058,.062),vUv.y)*(.5+.5*smoothstep(-.05,.3,sd));
  float ss=sdRB(p,vec2(.47,3.),.03);
  if(ss<aa){float gr=vnoise(p*90.)*.5+vnoise(p*31.)*.5;vec3 ln=normalize(vec3(vnoise(p*90.+.5)-.5,vnoise(p*90.+1.7)-.5,1.6));
    vec3 lc=vec3(.12,.05,.022)*(.75+.35*gr)*(.35+.75*max(dot(ln,Ld),0.))*(1.-.6*smoothstep(-.05,0.,ss));
    float st=step(fract(p.y*13.),.62)*smoothstep(.013,.005,abs(abs(p.x)-.4));lc=mix(lc,vec3(.85,.78,.62)*(.5+.5*max(Ld.z,0.)),st);
    col=mix(col,lc,smoothstep(aa,-aa,ss));}
  return col;}
vec3 dialFace(vec2 p,vec3 P,vec3 Ld,float aa){vec3 dc=dial(p,P);float nl=max(Ld.z,0.);
  vec4 pr=texture(uP,vec2(.5+.5*p.x,.5-.5*p.y));dc=dc*(1.-pr.a)+pr.rgb*(.35+.75*nl);
  float dw=sdRB(p-vec2(.74,0.),vec2(.085,.06),.01),fw=abs(dw)-.012;
  if(fw<aa)dc=mix(dc,metal(P,normalize(vec3(normalize(p-vec2(.74,0.))*sign(dw)*.5,1.)),.05,vec3(.9)),smoothstep(aa,-aa,fw));
  if(dw<-.012)dc*=.55+.45*smoothstep(-.012,-.03,dw);
  vec2 pl=Ld.xy/max(Ld.z,.15);float di=idxD(p),ds=idxD(p+pl*.02);dc*=.55+.45*smoothstep(-.01,.01,ds);
  if(di<aa){float e=.002;vec2 g=vec2(idxD(p+vec2(e,0))-idxD(p-vec2(e,0)),idxD(p+vec2(0,e))-idxD(p-vec2(0,e)))/(2.*e);
    float bev=smoothstep(-.018,-.014,di);vec3 ic=metal(P+vec3(0,0,.02),normalize(vec3(g*bev*.9,1.)),.04,vec3(.92));
    ic=mix(ic,vec3(.9,.93,.8)*(.3+.6*nl),smoothstep(-.02,-.024,di));dc=mix(dc,ic,smoothstep(aa,-aa,di));}
  float sh=smoothstep(-.012,.012,dauph(rp(p+pl*.02,uHa),.5,.05));sh=min(sh,smoothstep(-.016,.016,dauph(rp(p+pl*.035,uMa),.8,.04)));
  sh=min(sh,smoothstep(-.02,.02,secD(rp(p+pl*.05,uSa))));return dc*mix(.4,1.,sh);}
vec3 hands(vec2 p,vec3 P,vec3 V,vec3 Ld,vec3 col,float aa){vec2 pv=V.xy/V.z;float nl=max(Ld.z,0.);
  vec2 q=rp(p+pv*.02,uHa);float d=dauph(q,.5,.05);if(d<aa)col=mix(col,handC(q,uHa,P+vec3(0,0,.02),aa),smoothstep(aa,-aa,d));
  q=rp(p+pv*.035,uMa);d=dauph(q,.8,.04);if(d<aa)col=mix(col,handC(q,uMa,P+vec3(0,0,.035),aa),smoothstep(aa,-aa,d));
  q=rp(p+pv*.05,uSa);d=secD(q);vec3 h=normalize(normalize(uCam-P)+normalize(uLp-P));
  if(d<aa)col=mix(col,vec3(1.,.33,.2)*.85*(.3+.6*nl)+ggx(h.z,.15)*nl*.08,smoothstep(aa,-aa,d));
  vec2 c=p+pv*.055;d=length(c)-.04;if(d<aa)col=mix(col,metal(P,normalize(vec3(c/.04*.8,1.)),.05,vec3(.92)),smoothstep(aa,-aa,d));
  d=length(c)-.016;if(d<aa)col=mix(col,vec3(1.,.33,.2)*.8*(.4+.6*nl),smoothstep(aa,-aa,d));return col;}
void main(){vec2 p=(vUv*uRes-uRes*.5)/130.;float aa=1./130.,r=length(p);vec3 P=vec3(p,0.),V=normalize(uCam-P),Ld=normalize(uLp-P);
  vec3 col=caseC(p,P,bgC(p,Ld,aa),aa);
  if(r<.975+aa){col=mix(col,dialFace(p,P,Ld,aa),smoothstep(.975+aa,.975-aa,r));col=hands(p,P,V,Ld,col,aa);
    vec2 gp=Ld.xy*.55;col+=vec3(1.,.97,.92)*(.04*exp(-dot(p-gp,p-gp)*6.)+.5*smoothstep(.012,0.,abs(r-.962))*max(dot(p/max(r,1e-4),normalize(Ld.xy+1e-4)),0.));
    col*=1.-.35*smoothstep(.93,.975,r);}
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.,1.),vec3(.4545));
  vec2 q=vUv-.5;col*=1.-.5*dot(q,q);o=vec4(col,1);}`;

  function dialPrint() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const U = 256;
    g.translate(U, U); g.fillStyle = '#f4efe6';
    for (let i = 0; i < 60; i++) { const five = i % 5 === 0; g.save(); g.rotate(i * Math.PI / 30); g.fillRect(five ? -2.4 : -1.1, -0.935 * U, five ? 4.8 : 2.2, five ? 18 : 11); g.restore(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const text = (s, font, sp, x, y) => { g.font = font; g.letterSpacing = sp + 'px'; g.fillText(s, x + sp / 2, y); };
    text('MOTION', '700 26px Bahnschrift, Segoe UI', 7, 0, -0.4 * U);
    text('STUDIO', '300 12px Bahnschrift, Segoe UI', 5, 0, -0.29 * U);
    text('AUTOMATIC', '600 11px Bahnschrift, Segoe UI', 4, 0, 0.33 * U);
    g.fillStyle = EX.C.coral; text('60 FPS', '600 10px Bahnschrift, Segoe UI', 3, 0, 0.42 * U);
    g.fillStyle = '#f4efe6'; g.fillRect(0.655 * U, -0.06 * U, 0.17 * U, 0.12 * U);
    g.fillStyle = '#1d1b3a'; text('10', '700 22px Bahnschrift, Segoe UI', 0, 0.74 * U, 1);
    return c;
  }
  function printTex() {
    const gl = G.gl, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dialPrint()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }
  const hsv = (h, s, v) => [5, 3, 1].map(n => { const k = (n + h / 60) % 6; const c = v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); return c * c; });
  const START = 10 * 3600 + 8 * 60 + 32;
  let dialProg = null, dialTex = null;
  EX.add({
    cat: 'gpu', id: 'gpu4-dial', title: 'Sunburst watch dial', aka: 'anisotropic specular, brushed metal, GGX anisotropic BRDF, sunburst dial, watch product shot', tool: 'GLSL fragment shader (anisotropic GGX on a tangent field, analytic bevels, hand parallax and soft shadows) + canvas-drawn print layer', runs: 'GPU',
    notice: 'Every pixel of the dial is a tiny brushed groove. Anisotropic GGX gives the highlight a direction: the dial only shines where the half vector between lamp and eye is at right angles to the grooves, so radial (sunburst) brushing paints a bowtie of light through the center that turns with the lamp. Switch to concentric or linear brushing and the same lamp draws a different shape. The faceted hands flip from bright to dark across their ridge, cast soft shadows and shift with parallax; the seconds hand ticks with a spring recoil. Move the pointer to move the lamp.',
    use: 'watch and jewelry spots, brushed aluminium devices, cookware, metallic logos, product hero shots',
    params: [
      { key: 'hue', label: 'Dial hue', min: 0, max: 360, step: 1, value: 222, unit: '°' },
      { key: 'anis', label: 'Anisotropy', min: 0, max: 1, step: 0.05, value: 0.9 },
      { key: 'rough', label: 'Roughness across', min: 0.1, max: 0.7, step: 0.05, value: 0.4 },
      { key: 'recoil', label: 'Tick recoil', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    controls: [{ label: 'Sunburst', on: true, fn: L => { L.state.mode = 0; } }, { label: 'Concentric', fn: L => { L.state.mode = 1; } }, { label: 'Linear', fn: L => { L.state.mode = 2; } }],
    prompt: 'Close-up product shot of a steel watch reading 10:10 with a sunburst dial, lacquer hue {hue}. Shade the dial with anisotropic GGX: tangent along the radius, roughness {rough} across the brushing and {rough} x (1 - 0.94 x {anis}) along it, so a bright bowtie of light swings through the center as the lamp moves; compare concentric and linear brushing. Faceted dauphine hands and beveled applied indices reflect a studio softbox, the hands cast soft shadows and shift with parallax, the seconds hand ticks with a spring recoil of {recoil}, cognac leather strap, 60 fps.',
    setup(cv, L) {
      const ctx = cv.getContext('2d'); const m = pointer(cv); const st = (L.state = { mode: 0 });
      dialProg = dialProg || G.prog(DIAL_FS); dialTex = dialTex || printTex();
      const lp = [2.4, 0, 1.6], cam = [0, 0, 6], col = [0, 0, 0];
      return (t, dt) => {
        const az = t * 0.45;
        const tx = m.on ? (m.x - W / 2) / 130 * 1.6 : Math.cos(az) * 2.4, ty = m.on ? (H / 2 - m.y) / 130 * 1.6 : Math.sin(az) * 1.8;
        lp[0] = follow(lp[0], tx, dt, 5); lp[1] = follow(lp[1], ty, dt, 5); lp[2] = follow(lp[2], m.on ? 1.4 : 1.5 + 0.4 * Math.sin(t * 0.37), dt, 5);
        cam[0] = follow(cam[0], m.on ? tx * 0.1 : 0, dt, 3); cam[1] = follow(cam[1], m.on ? ty * 0.1 : 0, dt, 3);
        const c = hsv(L.p.hue, 0.85, 0.5); col[0] = c[0]; col[1] = c[1]; col[2] = c[2];
        const s = START + t, si = Math.floor(s), u = s - si, k = L.p.recoil;
        const sec = (si % 60) + 1 - Math.exp(-u * 30) * Math.cos(u * (10 + 60 * k));
        const ang = { uSa: sec / 60 * 2 * Math.PI, uMa: (s / 60 % 60) / 60 * 2 * Math.PI, uHa: (s / 3600 % 12) / 12 * 2 * Math.PI };
        G.draw(dialProg, null, Object.assign(ang, { uP: dialTex, uLp: lp, uCam: cam, uDial: col, uAnis: L.p.anis, uRough: L.p.rough, uMode: st.mode }), W, H); G.copy(ctx, W, H);
      };
    },
  });

  const TOON_COM = `
uniform vec3 uSun;
vec3 gDP,gKP;mat3 gDR,gKR;
float wave(vec2 x){return .045*sin(1.5*x.x+1.2*uT)+.03*sin(2.1*x.y-1.4*uT+.6*x.x)+.015*sin(3.3*(x.x+x.y)+2.1*uT);}
void frame(float ph,float bob,out vec3 pos,out mat3 R){vec2 c=vec2(1.*cos(ph),.25+.6*sin(ph)),dv=vec2(-sin(ph),.6*cos(ph)),e=vec2(.3,0);
  vec3 up=normalize(vec3(-(wave(c+e)-wave(c-e))*2.6,1.,-(wave(c+e.yx)-wave(c-e.yx))*2.6)),f=normalize(vec3(dv.x,0.,dv.y)),sd=normalize(cross(f,up));f=cross(up,sd);
  pos=vec3(c.x,wave(c)-.03+.02*sin(uT*2.3+bob),c.y);R=mat3(f,up,sd);}
void frames(){frame(uT*.18,0.,gDP,gDR);frame(uT*.18-1.9,1.4,gKP,gKR);}
void cam(vec2 uv,out vec3 ro,out vec3 rd){float a=.22*sin(uT*.07);ro=vec3(sin(a)*4.5,1.25,-cos(a)*4.5);
  vec3 ta=vec3(0,.3,.3),ww=normalize(ta-ro),uu=normalize(cross(vec3(0,1,0),ww)),vv=cross(ww,uu);rd=normalize(uv.x*uu+uv.y*vv+1.55*ww);}
`;
  const TOON_GB = TOON_COM + `
float sdE(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 duck(vec3 p){vec3 q=vec3(p.xy,abs(p.z));
  float b=sdE(p-vec3(0,.17,0),vec3(.52,.3,.4));b=smin(b,sdE(p-vec3(-.43,.34,0),vec3(.2,.12,.15)),.14);
  b=smin(b,length(p-vec3(.3,.62,0))-.23,.1);b=smin(b,sdE(q-vec3(-.07,.27,.33),vec3(.3,.14,.09)),.025);
  vec2 r=vec2(b,1.);float k=sdE(p-vec3(.55,.56,0),vec3(.16,.05,.12));if(k<r.x)r=vec2(k,2.);
  float e=length(q-vec3(.47,.69,.12))-.04;if(e<r.x)r=vec2(e,3.);return r;}
vec2 ducks(vec3 p){vec3 q=p-gDP;vec2 r;float bd=length(q-gDR[1]*.36)-1.;
  if(bd<.3){r=duck(transpose(gDR)*q/1.2);r.x*=1.2;}else r=vec2(bd,1.);
  q=p-gKP;bd=length(q-gKR[1]*.18)-.5;if(bd<.15){vec2 d=duck(transpose(gKR)*q/.6);d.x*=.6;if(d.x<r.x)r=d;}else if(bd<r.x)r=vec2(bd,1.);return r;}
vec2 map(vec3 p){vec2 r=ducks(p);float w=(p.y-wave(p.xz))*.8;if(w<r.x)r=vec2(w,4.);return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float shad(vec3 o,vec3 l){float r=1.,t=.03;for(int i=0;i<28;i++){float h=ducks(o+l*t).x;r=min(r,12.*h/t);t+=clamp(h,.02,.25);if(r<.01||t>5.)break;}return clamp(r,0.,1.);}
vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);}
void main(){frames();vec3 ro,rd;cam((vUv-.5)*vec2(uRes.x/uRes.y,1.),ro,rd);
  float t=0.;vec2 h=vec2(1,0);for(int i=0;i<120;i++){h=map(ro+rd*t);if(h.x<.0006*t||t>40.)break;t+=h.x;}
  if(t>40.||(h.x>.02&&rd.y>-.01)){o=vec4(0,0,100.,0.);return;}
  vec3 p=ro+rd*t,n=nor(p);float id=h.y,sh=shad(p+n*.02,uSun);
  if(id>3.5){float dd=ducks(p).x;if(dd<.045+.02*sin(atan(p.z-gDP.z,p.x-gDP.x)*9.+uT*3.))id=5.;}
  o=vec4(oct(n),t,id+sh*.9);}`;
  const TOON_FS = TOON_COM + `
uniform sampler2D uG;uniform float uBands,uLine,uDots,uRim,uView;
vec3 unoct(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}
float grp(float id){return id>3.5||id<.5?0.:id;}
float edgeAt(vec2 px,float r,float id,float dep,vec3 n){float e=0.,g0=grp(id);
  for(int i=0;i<8;i++){float a=float(i)*.7854;vec4 s=texture(uG,(px+vec2(cos(a),sin(a))*r)/uRes);float g1=grp(floor(s.a+.02)),ee=abs(g0-g1)>.5?1.:0.;
    if(g0>.5&&g1>.5){ee=max(ee,smoothstep(.02,.05,abs(s.z-dep)/min(s.z,dep)));ee=max(ee,smoothstep(.3,.5,1.-dot(n,unoct(s.xy))));}
    e=max(e,ee);}return e;}
vec3 ramp(float x,vec3 a,vec3 b,vec3 c){return x<.5?mix(a,b,x*2.):mix(b,c,x*2.-1.);}
float cel(float x,float n){float y=min(x,.999)*n,w=min(fwidth(y)*.8+1e-3,.5);return clamp((floor(y)+smoothstep(1.-w,1.,fract(y)))/(n-1.),0.,1.);}
float vor(vec2 x){vec2 i=floor(x),f=fract(x);float m1=8.,m2=8.;
  for(int y=-1;y<=1;y++)for(int k=-1;k<=1;k++){vec2 g=vec2(k,y),o=hash22(i+g);o=.5+.4*sin(uT*.6+6.2832*o);float d=length(g+o-f);if(d<m1){m2=m1;m1=d;}else if(d<m2)m2=d;}
  return m2-m1;}
vec3 skyC(vec3 rd){float y=max(rd.y,0.);vec3 c=mix(vec3(1.,.72,.52),vec3(.47,.4,.92),smoothstep(0.,.2,y));
  float cl=fbm((rd.xz/(rd.y+.12))*.55+vec2(uT*.02,0.)),fw=fwidth(cl)+1e-4,th=.5;
  vec3 cc=mix(vec3(.99,.8,.72),vec3(1.,.96,.9),smoothstep(th+.06,th+.06+fw,cl));
  c=mix(c,cc,smoothstep(th-fw,th+fw,cl)*smoothstep(.02,.12,y));
  c=mix(c,vec3(.55,.35,.62),(1.-smoothstep(0.,fw*uLine*1.5,abs(cl-th)))*smoothstep(.02,.12,y)*.8);return c;}
vec3 waterC(vec3 p,float tone,float dep){float wh=wave(p.xz);
  vec2 wp=p.xz*vec2(3.2,4.2)+vec2(uT*.08,uT*.05)+.35*vec2(vnoise(p.xz*2.+uT*.2),vnoise(p.xz*2.-uT*.2));float vl=vor(wp),lw=fwidth(vl)*1.2,brk=smoothstep(.5,.6,vnoise(wp*1.3+3.));
  vec3 col=ramp(tone,vec3(.16,.22,.52),vec3(.13,.5,.72),vec3(.32,.8,.88));col+=vec3(.05,.05,.03)*smoothstep(.05,.06,wh);
  col=mix(col,vec3(.93,.97,.96),(1.-smoothstep(.05-lw,.05+lw,vl))*brk*smoothstep(16.,5.,dep)*.9);
  for(int k=0;k<2;k++){vec3 c=k==0?gDP:gKP;float s=k==0?1.:.5,dd=length(p.xz-c.xz),ph=dd*3./s-uT*1.1,fw=fwidth(ph)*1.5;
    col=mix(col,vec3(.93,.97,.96),(1.-smoothstep(.05,.05+fw,abs(fract(ph)-.5)))*smoothstep(.7*s,.9*s,dd)*exp(-(dd-.8*s)*1.8/s)*.8);}
  return mix(col,vec3(1.,.72,.52),smoothstep(8.,24.,dep));}
void main(){frames();vec2 px=vUv*uRes;vec4 g=texture(uG,vUv);float id=floor(g.a+.02),sh=clamp((fract(g.a+.02)-.02)/.9,0.,1.),dep=g.z;
  vec3 ro,rd;cam((vUv-.5)*vec2(uRes.x/uRes.y,1.),ro,rd);vec3 n=unoct(g.xy),p=ro+rd*dep,v=-rd,L=uSun;
  if(uView>1.5){vec3 c=id<.5?vec3(.06,.06,.09):(n*.5+.5)*mix(1.,.45,smoothstep(2.,14.,dep));float e=.5*(edgeAt(px,uLine*.5,id,dep,n)+edgeAt(px,uLine,id,dep,n));o=vec4(mix(c,vec3(1),e),1);return;}
  vec3 col;float lam=id>3.5?sh*clamp(.6+(dot(n,L)-L.y)*2.5,.34,1.):max(dot(n,L),0.)*sh,tone=uView>.5?lam:cel(lam,uBands);
  if(id<.5)col=skyC(rd);
  else{if(id<1.5)col=ramp(tone,vec3(.42,.24,.52),vec3(.97,.45,.24),vec3(1.,.8,.27));
    else if(id<2.5)col=ramp(tone,vec3(.4,.13,.3),vec3(.85,.24,.2),vec3(1.,.47,.28));
    else if(id<3.5)col=vec3(.1,.09,.2);
    else if(id<4.5)col=waterC(p,tone,dep);
    else col=ramp(tone,vec3(.62,.6,.85),vec3(.85,.84,.95),vec3(1.,.97,.9));
    if(id<3.5){float bl=max(dot(n,normalize(L+v)),0.);col=mix(col,vec3(1.,.98,.92),(uView>.5?pow(bl,60.)*.8:smoothstep(.955,.965,bl))*sh);
      col=mix(col,vec3(1.,.9,.72),(uView>.5?0.:smoothstep(.6,.66,1.-max(dot(n,v),0.))*uRim*.8));}
    if(uView<.5){vec2 hp=mat2(.7071,-.7071,.7071,.7071)*px/5.;float rad=.5*sqrt((1.-tone)*uDots),dd=length(fract(hp)-.5);
      col=mix(col,col*vec3(.62,.6,.82),smoothstep(rad+.07,rad-.07,dd)*step(.6,1.-tone)*smoothstep(18.,8.,dep));}}
  if(uView<.5){float e=.5*(edgeAt(px,uLine*.5,id,dep,n)+edgeAt(px,uLine,id,dep,n));col=mix(col,vec3(.11,.09,.2),e);}
  vec2 q=vUv-.5;col*=(1.-.4*dot(q,q))*(.975+.05*hash21(px));o=vec4(col,1);}`;

  let toonGb = null, toonFs = null, toonTex = null;
  EX.add({
    cat: 'gpu', id: 'gpu4-toon', title: 'Cel-shaded duck pond', aka: 'toon shading, cel shading, ink outlines, edge detection, G-buffer, NPR, anime look, Wind Waker water', tool: 'GLSL two passes: ray-marched G-buffer (octahedral normal, depth, material, shadow) in a float texture, then cel ramp, halftone and depth, normal and material edge detection', runs: 'GPU',
    notice: 'The first pass ray-marches the pond once and stores, for every pixel, the surface normal, depth, material and shadow in a float texture (a G-buffer). The second pass reads it back: light is cut into a few flat bands with hue-shifted shadow colors, halftone dots fill the shadows, and an ink line is drawn wherever neighbor pixels jump in depth, turn sharply in normal or change material. Smooth and G-buffer show the steps in between. Move the pointer to move the sun.',
    use: 'anime and comic looks, explainers and kids content, stylized product and character shots, game trailers',
    params: [
      { key: 'bands', label: 'Light bands', min: 2, max: 5, step: 1, value: 3 },
      { key: 'line', label: 'Line width', min: 0.5, max: 3, step: 0.25, value: 1.5, unit: ' px' },
      { key: 'dots', label: 'Halftone in shadow', min: 0, max: 1, step: 0.05, value: 0.6 },
      { key: 'rim', label: 'Rim light', min: 0, max: 1, step: 0.05, value: 0.6 },
    ],
    controls: [{ label: 'Toon', on: true, fn: L => { L.state.view = 0; } }, { label: 'Smooth', fn: L => { L.state.view = 1; } }, { label: 'G-buffer', fn: L => { L.state.view = 2; } }],
    prompt: 'A rubber duck and her duckling paddle in circles on a toon pond at sunset, rendered in two passes: ray-march a G-buffer (normal, depth, material, shadow) into a float texture, then cel-shade it with {bands} light bands and hue-shifted shadows (amber to coral to violet), halftone dots in the shadows at {dots}, rim light {rim}, ink outlines {line} wide where depth, normal or material jump. Wind Waker style water lines, foam and wake rings where the ducks touch the water, flat clouds with ink edges; the pointer moves the sun, 60 fps.',
    setup(cv, L) {
      const ctx = cv.getContext('2d'); const m = pointer(cv); const st = (L.state = { view: 0 });
      toonGb = toonGb || G.prog(TOON_GB); toonFs = toonFs || G.prog(TOON_FS); toonTex = toonTex || G.target(W, H, true, false);
      const sun = [0, 0, 0]; let az = -0.75, el = 0.55;
      return (t, dt) => {
        az = follow(az, m.on ? (m.x / W - 0.5) * 2.8 - 0.2 : -0.75 + 0.55 * Math.sin(t * 0.23), dt, 5);
        el = follow(el, m.on ? 0.12 + 1.0 * (1 - m.y / H) : 0.55 + 0.12 * Math.sin(t * 0.17), dt, 5);
        sun[0] = Math.sin(az) * Math.cos(el); sun[1] = Math.sin(el); sun[2] = -Math.cos(az) * Math.cos(el);
        G.draw(toonGb, toonTex, { uT: t, uSun: sun });
        G.draw(toonFs, null, { uT: t, uSun: sun, uG: toonTex, uBands: L.p.bands, uLine: L.p.line, uDots: L.p.dots, uRim: L.p.rim, uView: st.view }, W, H); G.copy(ctx, W, H);
      };
    },
  });
})();
