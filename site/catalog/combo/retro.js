/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */

// Combo cards, retro renders driven by modern techniques: an ASCII ray marcher on a phosphor CRT, words that burn into dithered smoke on a Game Boy screen, and a vector arcade rail shooter.
(function () {
  const G = EX.G, C = EX.C, W = 640, H = 360;
  const noGL = cv => {
    const g = cv.getContext('2d'); g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = C.cream; g.font = '16px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillText('This card needs WebGL2.', W / 2, H / 2);
    return () => {};
  };
  const toStage = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const canvasTex = (gl, c, mip) => {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };

  const ATL = ' .:-=+*#%@|/\\_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789>()[]x█';
  const GI = {}; for (let i = 0; i < ATL.length; i++) GI[ATL[i]] = i;
  const MAXC = 128, MAXR = 48, GW = 24, GH = 40;
  const SHAPES = ['TORUS', 'FRAME', 'GYROID', 'SWARM'];
  const PHOSPHOR = { P1: [0.25, 1, 0.42], P3: [1, 0.6, 0.12], P4: [0.78, 0.88, 1] };

  const SCENE_FS = `uniform vec2 uScr,uCell; uniform float uRows,uA,uB,uK,uYaw,uPitch,uAge;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float frameSd(vec3 p){p=abs(p)-vec3(.8);vec3 q=abs(p+.12)-.12;
 return min(min(length(max(vec3(p.x,q.y,q.z),0.))+min(max(p.x,max(q.y,q.z)),0.),length(max(vec3(q.x,p.y,q.z),0.))+min(max(q.x,max(p.y,q.z)),0.)),length(max(vec3(q.x,q.y,p.z),0.))+min(max(q.x,max(q.y,p.z)),0.));}
float shape(float i,vec3 p){
 if(i<.5){vec2 q=vec2(length(p.xz)-.9,p.y);return length(q)-.36-.05*sin(atan(p.z,p.x)*6.+uT*2.);}
 if(i<1.5)return frameSd(p);
 if(i<2.5){float s=length(p)-1.08;float g=abs(dot(sin(p*3.4),cos(p.zxy*3.4)))/3.4-.08;return max(s,g)*.8;}
 float d=length(p)-.4;for(int j=0;j<5;j++){float a=float(j)*1.2566+uT*.9;vec3 c=vec3(cos(a)*.82,sin(a*2.+uT)*.38,sin(a)*.82);d=smin(d,length(p-c)-.26,.34);}return d;}
float obj(vec3 p){p.y-=.05*sin(uT*1.7);p.xz*=rot(uT*.45);p.xy*=rot(uT*.23);float s=1.+.12*sin(uK*PI);p/=s;
 float d=shape(uA,p);if(uK>0.)d=mix(d,shape(uB,p),uK);float r=length(p);d+=.07*sin(r*10.-uAge*10.)*exp(-uAge*2.);return d*s;}
vec2 map(vec3 p){float o=obj(p),f=p.y+1.3;return o<f?vec2(o,1.):vec2(f,2.);}
vec3 nrm(vec3 p){vec2 e=vec2(.002,-.002);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float shadow(vec3 ro,vec3 rd){float r=1.,t=.04;for(int i=0;i<22;i++){float h=obj(ro+rd*t);r=min(r,9.*h/t);t+=clamp(h,.03,.4);if(r<.01||t>6.)break;}return clamp(r,0.,1.);}
void main(){
 float row=uRows-1.-floor(gl_FragCoord.y);vec2 sp=vec2((floor(gl_FragCoord.x)+.5)*uCell.x,(row+.5)*uCell.y);
 vec2 uv=(vec2(sp.x,uScr.y-sp.y)-.5*uScr)/uScr.y;
 vec3 ro=vec3(sin(uYaw)*cos(uPitch),sin(uPitch),cos(uYaw)*cos(uPitch))*6.4,ta=vec3(0,-.3,0);
 vec3 ww=normalize(ta-ro),uu=normalize(cross(ww,vec3(0,1,0))),vv=cross(uu,ww),rd=normalize(uv.x*uu+uv.y*vv+1.6*ww);
 float t=0.,m=0.;for(int i=0;i<80;i++){vec2 h=map(ro+rd*t);if(h.x<.002*t){m=h.y;break;}t+=h.x;if(t>30.)break;}
 if(m<.5){o=vec4(0,1,0,0);return;}
 vec3 p=ro+rd*t,n=nrm(p),ld=normalize(vec3(cos(uT*.3)*.8,1.1,sin(uT*.3)*.8));
 float dif=max(dot(n,ld),0.)*shadow(p+n*.01,ld),lum;
 if(m<1.5){float sp2=pow(max(dot(reflect(rd,n),ld),0.),24.),fr=pow(1.-abs(dot(n,rd)),3.);lum=.13+.72*dif+.55*sp2+.35*fr;}
 else{float ck=mod(floor(p.x*.9)+floor(p.z*.9),2.);lum=(.14+.62*dif)*(.4+.6*ck)*exp(-.006*t*t);}
 o=vec4(clamp(lum,0.,1.),clamp(t/16.,0.,1.),m*.4,1);}`;

  const GLYPH_FS = `uniform sampler2D uScene,uHud,uAtlas,uPrev; uniform vec2 uCell; uniform float uRows,uCols,uN,uPersist,uLod;
vec4 cellAt(ivec2 c){c=clamp(c,ivec2(0),ivec2(int(uCols)-1,int(uRows)-1));return texelFetch(uScene,ivec2(c.x,int(uRows)-1-c.y),0);}
void main(){
 vec2 sp=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);ivec2 c=ivec2(floor(sp/uCell));vec2 lu=fract(sp/uCell);lu.y=1.-lu.y;
 vec4 s=cellAt(c),hd=texelFetch(uHud,ivec2(c.x,int(uRows)-1-c.y),0);float idx=0.,I=0.,inv=0.;
 if(hd.r>0.){idx=floor(hd.r*255.+.5)-1.;I=hd.b;inv=hd.g;}
 else if(s.a>.5){
  vec4 l=cellAt(c+ivec2(-1,0)),r=cellAt(c+ivec2(1,0)),u=cellAt(c+ivec2(0,-1)),d=cellAt(c+ivec2(0,1));
  vec2 gr=vec2(r.g-l.g,d.g-u.g);float mat=abs(r.b-s.b)+abs(l.b-s.b)+abs(u.b-s.b)+abs(d.b-s.b);
  if(s.b<.5&&(mat>.01||length(gr)>.05)){float a=atan(gr.y,gr.x);int k=int(mod(a+PI/8.,PI)/(PI/4.));idx=k==0?10.:(k==1?11.:(k==2?3.:12.));I=.55+.6*s.r;}
  else if(s.b>.5&&u.a<.5){idx=3.;I=.45;}
  else{idx=floor(clamp(s.r,0.,1.)*9.99);I=(.4+.8*s.r)*(s.b>.5?.6:1.);}}
 float g=textureLod(uAtlas,vec2((idx+clamp(lu.x,.03,.97))/uN,lu.y),uLod).r;if(inv>.5)g=1.-g;
 float v=g*I,pv=texture(uPrev,vUv).r;o=vec4(max(v,pv*uPersist),0,0,1);}`;

  const DOWN_FS = `uniform sampler2D uSrc;
void main(){vec2 px=1./vec2(640.,360.);float s=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++)s+=texture(uSrc,vUv+vec2(x,y)*px*2.).r;o=vec4(s/25.,0,0,1);}`;

  const CRT_FS = `uniform sampler2D uPhos,uBloom; uniform vec3 uTint; uniform float uCurve,uBloomK;
void main(){
 vec2 q=vUv*2.-1.;q+=q*(q.yx*q.yx)*uCurve;vec2 e=(abs(q)-1.)*vec2(320.,180.);float dd=length(max(e+16.,0.))-16.;float mask=clamp(.5-dd,0.,1.);
 vec2 uv=q*.5+.5,px=vec2(1./640.,0.);
 float s=texture(uPhos,uv).r*.7+.15*(texture(uPhos,uv+px).r+texture(uPhos,uv-px).r);
 float b=texture(uBloom,uv).r*.4;for(int i=0;i<8;i++){float a=float(i)*.785;b+=texture(uBloom,uv+vec2(cos(a),sin(a))*vec2(2./160.,2./90.)).r*.075;}
 float sl=.6+.4*abs(sin(uv.y*PI*120.));sl=mix(sl,1.,clamp(s*.45,0.,.45));
 int k=int(mod(gl_FragCoord.x,3.));vec3 m=k==0?vec3(1.,.84,.84):(k==1?vec3(.84,1.,.84):vec3(.84,.84,1.));
 float rb=exp(-pow((fract(uT*.09)*1.4-.2-(1.-uv.y))*7.,2.));
 vec3 col=uTint*(s*sl*1.2)+uTint*b*uBloomK*1.3+vec3(1.)*smoothstep(.9,1.8,s)*.35;
 col+=uTint*(.022*(1.-length(q)*.45)+.02*rb);col*=m*(1.+.05*rb)*(1.-.12*dot(q,q))*(1.+.012*sin(uT*113.));
 col=1.-exp(-col*1.3);
 vec3 bez=vec3(.03,.032,.036)+uTint*texture(uBloom,clamp(uv,0.,1.)).r*.07;o=vec4(mix(bez,col,mask),1);}`;

  let AR = null;
  function asciiRes(gl) {
    if (AR) return AR;
    const c = document.createElement('canvas'); c.width = GW * ATL.length; c.height = GH;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff';
    g.font = 'bold 38px Consolas, "Cascadia Mono", "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < ATL.length; i++) { if (ATL[i] === '█') g.fillRect(i * GW + 2, 3, GW - 4, GH - 6); else g.fillText(ATL[i], i * GW + GW / 2, GH / 2 + 1); }
    const hudData = new Uint8Array(MAXC * MAXR * 4), hud = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, hud); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, MAXC, MAXR, 0, gl.RGBA, gl.UNSIGNED_BYTE, hudData);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    AR = {
      atlas: canvasTex(gl, c, true), hud, hudData, scene: G.target(MAXC, MAXR, false, false), phos: G.pingpong(W, H, true, true), bloom: G.target(160, 90, true, true),
      pScene: G.prog(SCENE_FS), pGlyph: G.prog(GLYPH_FS), pDown: G.prog(DOWN_FS), pCrt: G.prog(CRT_FS),
    };
    return AR;
  }

  function hudPut(H2, row, col, str, bright, inv) {
    if (row < 0 || row >= H2.rows) return;
    for (let i = 0; i < str.length && col + i < H2.cols; i++) {
      if (col + i < 0) continue;
      const o = ((H2.rows - 1 - row) * MAXC + col + i) * 4;
      H2.d[o] = (GI[str[i]] ?? 0) + 1; H2.d[o + 1] = inv ? 255 : 0; H2.d[o + 2] = bright;
    }
  }

  function asciiHud(H2, t, A, B, k, hold) {
    H2.d.fill(0);
    const mid = SHAPES[A] + (k > 0.02 ? ' > ' + SHAPES[B] : ''), right = 'T+' + t.toFixed(1).padStart(6, '0') + ' ';
    hudPut(H2, 0, 0, ' '.repeat(H2.cols), 210, 1);
    hudPut(H2, 0, 0, ' PHOSPHOR.SDF', 210, 1);
    hudPut(H2, 0, Math.floor((H2.cols - mid.length) / 2), mid, 210, 1);
    hudPut(H2, 0, H2.cols - right.length, right, 210, 1);
    const cyc = Math.floor(t / hold), line = '> MARCH ' + SHAPES[A] + '  ' + H2.cols + 'X' + H2.rows + ' CELLS  80 STEPS  OK';
    const prev = '> MARCH ' + SHAPES[(A + 3) % 4] + '  SHADOW 22  OK';
    if (cyc > 0) hudPut(H2, H2.rows - 2, 1, prev, 95, 0);
    const n = Math.min(line.length, Math.floor((t - cyc * hold) * 26));
    hudPut(H2, H2.rows - 1, 1, line.slice(0, n), 200, 0);
    if (Math.floor(t * 2.5) % 2 === 0) hudPut(H2, H2.rows - 1, 1 + n, '█', 220, 0);
  }

  function steerCam(cam, ptr, t, dt) {
    const w = EX.clamp01(1 - (t - ptr.last - 2.5) / 1.5);
    const yaw = t * 0.32 + Math.sin(t * 0.21) * 0.5 + w * (ptr.x / W - 0.5) * 3.2;
    const pitch = EX.lerp(0.34 + 0.14 * Math.sin(t * 0.27), 0.04 + (1 - ptr.y / H) * 0.8, w);
    const a = Math.min(1, dt * 5); cam.yaw += (yaw - cam.yaw) * a; cam.pitch += (pitch - cam.pitch) * a;
  }

  function asciiSetup(cv, L) {
    if (!G.gl) return noGL(cv);
    const gl = G.gl, ctx = cv.getContext('2d'), R = asciiRes(gl);
    const st = (L.state = L.state || {}); st.tint = st.tint || PHOSPHOR.P1;
    const ptr = { x: W / 2, y: H / 2, last: -99, down: -99 }, cam = { yaw: 0, pitch: 0.34 };
    const view = { tex: R.scene.tex, fb: R.scene.fb, w: 1, h: 1 }, HUD = { d: R.hudData, rows: 1, cols: 1 };
    cv.addEventListener('pointermove', e => { const p = toStage(cv, e); ptr.x = p[0]; ptr.y = p[1]; ptr.last = L.t; });
    cv.addEventListener('pointerdown', e => { const p = toStage(cv, e); ptr.x = p[0]; ptr.y = p[1]; ptr.last = L.t; ptr.down = L.t; });
    return (t, dt) => {
      const cw = L.p.cell, ch = Math.round(cw * 1.7), hold = L.p.hold;
      const cols = Math.min(MAXC, Math.ceil(W / cw)), rows = Math.min(MAXR, Math.ceil(H / ch));
      const cyc = t / hold, A = Math.floor(cyc) % 4, B = (A + 1) % 4, k = EX.ease.inOut(EX.seg(cyc - Math.floor(cyc), 0.62, 1));
      steerCam(cam, ptr, t, dt);
      view.w = HUD.cols = cols; view.h = HUD.rows = rows;
      asciiHud(HUD, t, A, B, k, hold);
      gl.bindTexture(gl.TEXTURE_2D, R.hud); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAXC, MAXR, gl.RGBA, gl.UNSIGNED_BYTE, R.hudData);
      const cell = [cw, ch];
      G.draw(R.pScene, view, { uT: t, uScr: [W, H], uCell: cell, uRows: rows, uA: A, uB: B, uK: k, uYaw: cam.yaw, uPitch: cam.pitch, uAge: t - ptr.down });
      G.draw(R.pGlyph, R.phos.write, { uScene: R.scene, uHud: R.hud, uAtlas: R.atlas, uPrev: R.phos.read, uCell: cell, uRows: rows, uCols: cols, uN: ATL.length, uPersist: L.p.persist, uLod: Math.max(0, Math.log2(GW / cw) - 0.5) });
      R.phos.swap();
      G.draw(R.pDown, R.bloom, { uSrc: R.phos.read });
      G.draw(R.pCrt, null, { uT: t, uPhos: R.phos.read, uBloom: R.bloom, uTint: st.tint, uCurve: L.p.curve, uBloomK: L.p.bloom }, W, H);
      G.copy(ctx, W, H);
    };
  }

  const setTint = key => L => { (L.state = L.state || {}).tint = PHOSPHOR[key]; };
  EX.add({
    cat: 'combo', id: 'combo-retro-ascii', title: 'ASCII ray marcher on a phosphor CRT',
    aka: 'text-mode 3D, ASCII shader, terminal render, green screen monitor, demoscene text mode',
    tool: 'WebGL2 fragment shaders (one ray per character cell, glyph atlas lookup, depth-edge glyphs, phosphor persistence, CRT pass)', runs: 'GPU',
    mix: ['t2-ascii', 'sdfmorph', 'fxlab'],
    notice: 'Four signed distance shapes (a torus, a box frame, a gyroid ball and a smooth-min swarm) morph into each other over a checker floor, but the ray marcher shoots only one ray per character cell. That cell prints a glyph: the lighting picks one from a density ramp, and a jump in depth to a neighbor cell prints an edge stroke (| / - \\) that follows the outline, while a status bar and a typed log live in the same character grid. The glyph image feeds a phosphor buffer that fades slowly, and a CRT pass bends it and adds scanlines, an aperture grille and bloom; move the pointer to orbit and click to send a ripple through the shape.',
    use: 'developer tool launches, terminal and hacker brands, retro tech title cards, loading screens with depth',
    params: [
      { key: 'cell', label: 'Cell width', min: 5, max: 12, step: 1, value: 7, unit: ' px' },
      { key: 'hold', label: 'Seconds per shape', min: 3, max: 10, step: 0.5, value: 5.5, unit: ' s' },
      { key: 'persist', label: 'Phosphor persistence', min: 0, max: 0.92, step: 0.01, value: 0.62 },
      { key: 'curve', label: 'Screen curvature', min: 0, max: 0.3, step: 0.01, value: 0.12 },
      { key: 'bloom', label: 'Bloom', min: 0, max: 2, step: 0.05, value: 0.9 },
    ],
    controls: [{ label: 'P1 green', on: true, fn: setTint('P1') }, { label: 'P3 amber', fn: setTint('P3') }, { label: 'P4 white', fn: setTint('P4') }],
    prompt: 'Combine an ASCII renderer, an SDF morph and a CRT post pass in one GPU shot: ray march four signed distance shapes (torus, box frame, gyroid ball, smooth-min swarm of 5 spheres) that morph into the next every {hold} over a checker floor with soft shadows, but march only one ray per character cell {cell} wide and 1.7 times as tall; the lighting picks a glyph from " .:-=+*#%@", a depth jump to a neighbor cell prints an edge stroke | / - \\ along the outline, an inverse-video status bar and a typed log line share the same grid; feed the glyph image into a phosphor buffer that keeps {persist} of the last frame, then a CRT pass with barrel curvature {curve}, scanlines, an RGB aperture grille, a rolling refresh band and bloom {bloom}; P1 green phosphor; pointer orbits the camera, a click sends a ripple through the shape.',
    setup: asciiSetup,
  });

  const SIM_HEAD = `float dn(vec2 u){return fbm(u*vec2(9.,5.)+vec2(3.1,7.7));}
float front(float w,float n,float th){return w*smoothstep(.06,0.,abs(n-th))*step(.01,th)*step(th,1.);}
`;
  const EMIT_V = SIM_HEAD + `uniform sampler2D uV,uD,uW; uniform float uTh,uB,uDt,uPuff; uniform vec4 uP;
void main(){vec2 v=texture(uV,vUv).xy;float w=step(.5,texture(uW,vUv).r),n=dn(vUv),fr=front(w,n,uTh);
 v+=vec2((hash21(vUv*91.+uT)-.5)*220.,70.)*fr*uDt*5.;
 v.y+=texture(uD,vUv).r*uB*uDt*16.;v.x+=(vnoise(vec2(vUv.y*3.,uT*.25))-.5)*uDt*30.;
 vec2 q=vUv-uP.xy;q.x*=1.7778;float g=exp(-dot(q,q)/.0025);v+=uP.zw*g+normalize(q+1e-5)*g*uPuff*90.;o=vec4(v,0,1);}`;
  const EMIT_D = SIM_HEAD + `uniform sampler2D uD,uW; uniform float uTh,uHold,uPuff,uDt; uniform vec4 uP;
void main(){float d=texture(uD,vUv).r,w=step(.5,texture(uW,vUv).r),n=dn(vUv);
 d+=front(w,n,uTh)*.55+w*step(.86,vnoise(vUv*vec2(60.,34.)+vec2(0.,uT*3.)))*uHold*uDt*1.6;
 vec2 q=vUv-uP.xy;q.x*=1.7778;d+=exp(-dot(q,q)/.0012)*(length(uP.zw)*.004+uPuff*1.2);o=vec4(min(d,3.),0,0,1);}`;
  const GHOST_FS = SIM_HEAD + `uniform sampler2D uD,uW,uPrev; uniform vec2 uScr; uniform float uPs,uTh,uWa,uGhost,uSub;
float bayer4(vec2 p){ivec2 i=ivec2(mod(p,4.));int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i.y*4+i.x])+.5)/16.;}
void main(){vec2 b=floor(gl_FragCoord.xy),uv=(b+.5)*uPs/uScr;
 float d=texture(uD,uv).r;vec2 w=step(vec2(.5),texture(uW,uv).rg);float n=dn(uv),th=bayer4(b);
 float lv=floor(clamp(d*1.7,0.,.999)*3.+th);
 float fr=front(w.x,n,uTh);if(fr>.3)lv=max(lv,2.+step(.5,hash21(b+floor(uT*18.))));
 if(w.x*step(uTh,n)*step(th,uWa)>.5)lv=3.;if(w.y*uSub>.5)lv=max(lv,2.);
 float pv=texelFetch(uPrev,ivec2(b),0).r;o=vec4(mix(lv/3.,pv,uGhost),0,0,1);}`;
  const LCD_FS = `uniform sampler2D uG; uniform float uPs; uniform vec2 uGs; uniform vec3 uC0,uC1,uC2,uC3;
vec3 pal(float v){v=clamp(v,0.,1.)*3.;return v<1.?mix(uC0,uC1,v):(v<2.?mix(uC1,uC2,v-1.):mix(uC2,uC3,v-2.));}
void main(){vec2 f=gl_FragCoord.xy/uPs;ivec2 b=ivec2(f),mx=ivec2(uGs)-1;vec2 l=fract(f);
 float v=texelFetch(uG,b,0).r,sh=texelFetch(uG,clamp(b+ivec2(-1,1),ivec2(0),mx),0).r;
 vec3 c=pal(v);c=mix(c,pal(.34)*.92,sh*(1.-v)*.32);
 float gp=max(step(l.x,.99/uPs),step(1.-.99/uPs,l.y))*(uPs>2.5?.3:.14);c=mix(c,uC0,gp*v);
 vec2 q=vUv-.5;c*=1.-.25*dot(q,q);c+=vec3(.035)*smoothstep(.22,0.,abs(vUv.x*.7+vUv.y-1.05));o=vec4(c,1);}`;

  const FL = {
    curl: `uniform sampler2D uV; uniform vec2 uTx; void main(){float L=texture(uV,vUv-vec2(uTx.x,0)).y,R=texture(uV,vUv+vec2(uTx.x,0)).y,B=texture(uV,vUv-vec2(0,uTx.y)).x,T=texture(uV,vUv+vec2(0,uTx.y)).x;o=vec4(.5*(R-L-T+B),0,0,1);}`,
    vort: `uniform sampler2D uV,uC; uniform vec2 uTx; uniform float uDt,uCurl; void main(){float L=texture(uC,vUv-vec2(uTx.x,0)).x,R=texture(uC,vUv+vec2(uTx.x,0)).x,B=texture(uC,vUv-vec2(0,uTx.y)).x,T=texture(uC,vUv+vec2(0,uTx.y)).x,C=texture(uC,vUv).x;
 vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=uCurl*C;f.y*=-1.;o=vec4(clamp(texture(uV,vUv).xy+f*uDt,-900.,900.),0,1);}`,
    div: `uniform sampler2D uV; uniform vec2 uTx; void main(){float L=texture(uV,vUv-vec2(uTx.x,0)).x,R=texture(uV,vUv+vec2(uTx.x,0)).x,B=texture(uV,vUv-vec2(0,uTx.y)).y,T=texture(uV,vUv+vec2(0,uTx.y)).y;o=vec4(.5*(R-L+T-B),0,0,1);}`,
    jac: `uniform sampler2D uP,uD; uniform vec2 uTx; void main(){float L=texture(uP,vUv-vec2(uTx.x,0)).x,R=texture(uP,vUv+vec2(uTx.x,0)).x,B=texture(uP,vUv-vec2(0,uTx.y)).x,T=texture(uP,vUv+vec2(0,uTx.y)).x;o=vec4((L+R+B+T-texture(uD,vUv).x)*.25,0,0,1);}`,
    grad: `uniform sampler2D uP,uV; uniform vec2 uTx; void main(){float L=texture(uP,vUv-vec2(uTx.x,0)).x,R=texture(uP,vUv+vec2(uTx.x,0)).x,B=texture(uP,vUv-vec2(0,uTx.y)).x,T=texture(uP,vUv+vec2(0,uTx.y)).x;o=vec4(texture(uV,vUv).xy-vec2(R-L,T-B)*.5,0,1);}`,
    adv: `uniform sampler2D uV,uSrc; uniform vec2 uTx; uniform float uDt,uDiss; void main(){vec2 c=vUv-uDt*texture(uV,vUv).xy*uTx;o=vec4(texture(uSrc,c).xyz*uDiss,1);}`,
    keep: `uniform sampler2D uP; void main(){o=vec4(texture(uP,vUv).x*.8,0,0,1);}`,
  };
  const WORDS = ['SMOKE', 'DRIFT', 'HAZE', 'EXHALE', 'VAPOR', 'PLUME'];
  const PALS = [
    ['#9bbc0f', '#8bac0f', '#306230', '#0f380f'], ['#c4cfa1', '#8b956d', '#4d533c', '#1f1f1f'],
    ['#050000', '#5a0000', '#b00a0a', '#ff2a1a'], [C.bg, C.navy, C.coral, C.cream],
  ].map(p => p.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)));
  const SW = 160, SH = 90, DW = 320, DH = 180;

  let DR = null;
  function smokeRes() {
    if (DR) return DR;
    const P = {}; for (const k in FL) P[k] = G.prog(FL[k]);
    const wc = document.createElement('canvas'); wc.width = DW; wc.height = DH;
    DR = {
      P, wc, wtex: null, vel: G.pingpong(SW, SH, true), pres: G.pingpong(SW, SH, true), dye: G.pingpong(DW, DH, true),
      div: G.target(SW, SH, true), curl: G.target(SW, SH, true), ghost: G.pingpong(DW, DH, true, false),
      eV: G.prog(EMIT_V), eD: G.prog(EMIT_D), pGhost: G.prog(GHOST_FS), pLcd: G.prog(LCD_FS),
    };
    return DR;
  }

  function drawWord(gl, R, word) {
    const g = R.wc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, DW, DH); g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 84; g.font = `bold ${fs}px Bahnschrift, "Segoe UI", sans-serif`;
    const w = g.measureText(word).width; if (w > 280) { fs = Math.floor(fs * 280 / w); g.font = `bold ${fs}px Bahnschrift, "Segoe UI", sans-serif`; }
    g.fillStyle = '#f00'; g.fillText(word, DW / 2, 82);
    g.fillStyle = '#0f0'; g.font = 'bold 12px Bahnschrift, "Segoe UI", sans-serif'; g.fillText('P U S H    S T A R T', DW / 2, 148);
    if (R.wtex) gl.deleteTexture(R.wtex);
    R.wtex = canvasTex(gl, R.wc, false);
  }

  function smokeStep(R, L, t, h, ph, ptr) {
    const P = R.P, tx = [1 / SW, 1 / SH], uP = [ptr.x, ptr.y, ptr.vx, ptr.vy];
    G.draw(R.eV, R.vel.write, { uT: t, uV: R.vel.read, uD: R.dye.read, uW: R.wtex, uTh: ph.th, uB: L.p.buoy, uDt: h, uPuff: ptr.puff, uP }); R.vel.swap();
    G.draw(R.eD, R.dye.write, { uT: t, uD: R.dye.read, uW: R.wtex, uTh: ph.th, uHold: ph.hold, uPuff: ptr.puff, uDt: h, uP }); R.dye.swap();
    G.draw(P.curl, R.curl, { uV: R.vel.read, uTx: tx });
    G.draw(P.vort, R.vel.write, { uV: R.vel.read, uC: R.curl, uTx: tx, uDt: h, uCurl: L.p.swirl }); R.vel.swap();
    G.draw(P.div, R.div, { uV: R.vel.read, uTx: tx });
    G.draw(P.keep, R.pres.write, { uP: R.pres.read }); R.pres.swap();
    for (let i = 0; i < 20; i++) { G.draw(P.jac, R.pres.write, { uP: R.pres.read, uD: R.div, uTx: tx }); R.pres.swap(); }
    G.draw(P.grad, R.vel.write, { uP: R.pres.read, uV: R.vel.read, uTx: tx }); R.vel.swap();
    G.draw(P.adv, R.vel.write, { uV: R.vel.read, uSrc: R.vel.read, uTx: tx, uDt: h, uDiss: 0.993 }); R.vel.swap();
    G.draw(P.adv, R.dye.write, { uV: R.vel.read, uSrc: R.dye.read, uTx: tx, uDt: h, uDiss: Math.pow(0.994, h * 60) }); R.dye.swap();
  }

  function smokePhase(t, cyc) {
    const f = (t % cyc) / cyc;
    return {
      wi: Math.floor(t / cyc), wa: EX.ease.out(EX.seg(f, 0, 0.14)), th: f < 0.45 ? 0 : 1.04 * EX.ease.inOut(EX.seg(f, 0.45, 0.84)),
      hold: f > 0.1 && f < 0.5 ? 1 : 0, sub: f > 0.14 && f < 0.45 && Math.floor(t * 2.5) % 2 === 0 ? 1 : 0,
    };
  }

  function smokeSetup(cv, L) {
    if (!G.gl) return noGL(cv);
    const gl = G.gl, ctx = cv.getContext('2d'), R = smokeRes(); let word = -1;
    const st = (L.state = L.state || {}); if (st.pal === undefined) st.pal = -1;
    const ptr = { x: 0.5, y: 0.5, vx: 0, vy: 0, has: false, puff: 0, mv: false, down: false };
    cv.addEventListener('pointermove', e => {
      const p = toStage(cv, e), x = p[0] / W, y = 1 - p[1] / H;
      if (ptr.has) { ptr.vx += (x - ptr.x) * 6000; ptr.vy += (y - ptr.y) * 6000; ptr.mv = true; }
      ptr.x = x; ptr.y = y; ptr.has = true;
    });
    cv.addEventListener('pointerdown', e => { const p = toStage(cv, e); ptr.x = p[0] / W; ptr.y = 1 - p[1] / H; ptr.has = true; ptr.down = true; });
    cv.addEventListener('pointerleave', () => { ptr.has = false; });
    return (t, dt) => {
      const h = Math.min(dt, 1 / 30), ph = smokePhase(t, L.p.cycle), ps = L.p.ps;
      if (ph.wi !== word) { word = ph.wi; drawWord(gl, R, WORDS[word % WORDS.length]); }
      ptr.puff = ptr.down ? 1 : 0; ptr.down = false;
      if (!ptr.mv) { ptr.vx = 0; ptr.vy = 0; }
      smokeStep(R, L, t, h, ph, ptr);
      ptr.vx = 0; ptr.vy = 0; ptr.mv = false;
      const gw = Math.ceil(W / ps), gh = Math.ceil(H / ps), view = { tex: R.ghost.write.tex, fb: R.ghost.write.fb, w: gw, h: gh };
      G.draw(R.pGhost, view, { uT: t, uD: R.dye.read, uW: R.wtex, uPrev: R.ghost.read, uScr: [W, H], uPs: ps, uTh: ph.th, uWa: ph.wa, uGhost: L.p.ghost, uSub: ph.sub }); R.ghost.swap();
      const pal = PALS[st.pal >= 0 ? st.pal : word % PALS.length];
      G.draw(R.pLcd, null, { uG: R.ghost.read, uPs: ps, uGs: [gw, gh], uC0: pal[0], uC1: pal[1], uC2: pal[2], uC3: pal[3] }, W, H);
      G.copy(ctx, W, H);
    };
  }

  const setPal = i => L => { (L.state = L.state || {}).pal = i; };
  EX.add({
    cat: 'combo', id: 'combo-retro-smoke', title: 'Words that burn into dithered smoke',
    aka: 'Game Boy look, 2-bit dither, ordered dithering, LCD ghosting, smoke type, dissolve title',
    tool: 'WebGL2 fragment shaders (stable fluids with buoyancy, noise-threshold dissolve, 4x4 Bayer dither to a 4-shade palette, LCD ghosting)', runs: 'GPU',
    mix: ['fluid', 'h2-burn', 'mg2-halftone'],
    notice: 'Each word dithers onto the screen, holds, then burns away along a rising noise threshold, and the burning edge pours smoke and an upward push into a real fluid solver with buoyancy and vorticity. The smoke density is never drawn smoothly: a 4x4 Bayer threshold matrix (the same screen idea as a halftone) turns it into exactly four shades, and each screen pixel follows its new value with a lag like a slow Game Boy LCD, which leaves soft ghost trails. Stir with the pointer, click for a puff; the palette changes with each word, or pick one.',
    use: 'retro game title screens, pixel-art brands, chiptune music visuals, playful loading and transition moments',
    params: [
      { key: 'ps', label: 'Pixel size', min: 2, max: 5, step: 1, value: 3, unit: ' px' },
      { key: 'buoy', label: 'Buoyancy', min: 0, max: 3, step: 0.1, value: 1.2 },
      { key: 'swirl', label: 'Vorticity (swirl)', min: 0, max: 45, step: 1, value: 20 },
      { key: 'ghost', label: 'LCD ghosting', min: 0, max: 0.9, step: 0.01, value: 0.55 },
      { key: 'cycle', label: 'Seconds per word', min: 4, max: 12, step: 0.5, value: 7, unit: ' s' },
    ],
    controls: [{ label: 'Auto', on: true, fn: setPal(-1) }, { label: 'DMG green', fn: setPal(0) }, { label: 'Pocket grey', fn: setPal(1) }, { label: 'Red visor', fn: setPal(2) }, { label: 'Studio', fn: setPal(3) }],
    prompt: 'Combine a stable-fluids smoke solver, a noise-threshold burn transition and ordered dithering: a bold word fades on through the dither, holds, then burns away along a rising fbm threshold; the burning edge injects smoke and an upward push into the fluid (buoyancy {buoy}, vorticity {swirl}, 20 pressure iterations); render the smoke density through a 4x4 Bayer matrix into exactly 4 shades of the Game Boy palette #9bbc0f #8bac0f #306230 #0f380f on {ps} screen pixels, with LCD ghosting {ghost} (each pixel lags toward its new shade), a faint pixel grid and the drop shadow the pixels cast on the LCD back plate; a new word every {cycle}, blinking PUSH START, pointer stirs the smoke and a click puffs it.',
    setup: smokeSetup,
  });

  const STROKES = {
    0: [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0]], 1: [[0, 1, 1, 0, 1, 4], [0, 4, 2, 4]], 2: [[0, 0, 2, 0, 2, 2, 0, 2, 0, 4, 2, 4]], 3: [[0, 0, 2, 0, 2, 4, 0, 4], [0, 2, 2, 2]],
    4: [[0, 0, 0, 2, 2, 2], [2, 0, 2, 4]], 5: [[2, 0, 0, 0, 0, 2, 2, 2, 2, 4, 0, 4]], 6: [[2, 0, 0, 0, 0, 4, 2, 4, 2, 2, 0, 2]], 7: [[0, 0, 2, 0, 2, 4]],
    8: [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0], [0, 2, 2, 2]], 9: [[2, 2, 0, 2, 0, 0, 2, 0, 2, 4, 0, 4]],
    S: [[2, 0, 0, 0, 0, 2, 2, 2, 2, 4, 0, 4]], C: [[2, 0, 0, 0, 0, 4, 2, 4]], O: [[0, 0, 2, 0, 2, 4, 0, 4, 0, 0]], R: [[0, 4, 0, 0, 2, 0, 2, 2, 0, 2, 2, 4]],
    E: [[2, 0, 0, 0, 0, 4, 2, 4], [0, 2, 1.5, 2]], H: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 2, 2, 2]], I: [[1, 0, 1, 4], [0, 0, 2, 0], [0, 4, 2, 4]],
    V: [[0, 0, 1, 4, 2, 0]], T: [[0, 0, 2, 0], [1, 0, 1, 4]], U: [[0, 0, 0, 4, 2, 4, 2, 0]], N: [[0, 4, 0, 0, 2, 4, 2, 0]], W: [[0, 0, 0, 4, 1, 3, 2, 4, 2, 0]],
    A: [[0, 4, 0, 1, 1, 0, 2, 1, 2, 4], [0, 2.5, 2, 2.5]], L: [[0, 0, 0, 4, 2, 4]], K: [[0, 0, 0, 4], [2, 0, 0, 2, 2, 4]], G: [[2, 0, 0, 0, 0, 4, 2, 4, 2, 2, 1, 2]],
    D: [[0, 0, 1.4, 0, 2, 0.8, 2, 3.2, 1.4, 4, 0, 4, 0, 0]], P: [[0, 4, 0, 0, 2, 0, 2, 2, 0, 2]], X: [[0, 0, 2, 4], [2, 0, 0, 4]], M: [[0, 4, 0, 0, 1, 1.5, 2, 0, 2, 4]],
    Y: [[0, 0, 1, 2, 2, 0], [1, 2, 1, 4]], '-': [[0, 2, 2, 2]],
  };
  function vText(path, str, x, y, s, align, reveal) {
    const adv = 3 * s, x0 = x - (align === 'c' ? str.length * adv / 2 : align === 'r' ? str.length * adv : 0);
    const n = Math.floor(str.length * (reveal === undefined ? 1 : reveal));
    for (let i = 0; i < n; i++) {
      const gl = STROKES[str[i]]; if (!gl) continue;
      for (const st of gl) { path.moveTo(x0 + i * adv + st[0] * s, y + st[1] * s); for (let j = 2; j < st.length; j += 2) path.lineTo(x0 + i * adv + st[j] * s, y + st[j + 1] * s); }
    }
  }

  const MESH = (() => {
    const p = (1 + Math.sqrt(5)) / 2, k = 1 / 1.902;
    const iv = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]].map(a => a.map(x => x * k));
    const ie = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (Math.abs(Math.hypot(iv[i][0] - iv[j][0], iv[i][1] - iv[j][1], iv[i][2] - iv[j][2]) - 2 * k) < 1e-3) ie.push(i, j);
    const dv = [[0.55, 0, 0], [-0.55, 0, 0], [0, 0.9, 0], [0, -0.9, 0], [0, 0, 0.55], [0, 0, -0.55]];
    for (let i = 0; i < 8; i++) dv.push([Math.cos(i * Math.PI / 4) * 1.35, 0, Math.sin(i * Math.PI / 4) * 1.35]);
    const de = [0, 2, 0, 3, 1, 2, 1, 3, 4, 2, 4, 3, 5, 2, 5, 3, 0, 4, 4, 1, 1, 5, 5, 0];
    for (let i = 0; i < 8; i++) de.push(6 + i, 6 + (i + 1) % 8);
    de.push(6, 0, 8, 4, 10, 1, 12, 5);
    const S = 2.6, gv = [[-S, -S, 0], [S, -S, 0], [S, S, 0], [-S, S, 0], [-S * 0.82, -S * 0.82, 0], [S * 0.82, -S * 0.82, 0], [S * 0.82, S * 0.82, 0], [-S * 0.82, S * 0.82, 0], [0, S * 1.12, 0], [0, -S * 1.12, 0]];
    const ge = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7, 8, 2, 8, 3, 9, 0, 9, 1];
    return [{ v: gv, e: ge }, { v: iv, e: ie }, { v: dv, e: de }];
  })();
  const pathX = z => 3.4 * Math.sin(z * 0.019) + 1.6 * Math.sin(z * 0.043 + 1);
  const pathY = z => 1.0 * Math.sin(z * 0.027) + 0.4 * Math.sin(z * 0.061);
  const SEG = 11, AHEAD = 13, F = 330, NEAR = 0.45;

  function camBasis(B, z) {
    const x = pathX(z), y = pathY(z), fx = pathX(z + 9) - x, fy = pathY(z + 9) - y, fl = Math.hypot(fx, fy, 9);
    B.x = x; B.y = y; B.z = z; B.fx = fx / fl; B.fy = fy / fl; B.fz = 9 / fl;
    const rl = Math.hypot(B.fz, B.fx), rx = B.fz / rl, rz = -B.fx / rl;
    const ux = B.fy * rz, uy = B.fz * rx - B.fx * rz, uz = -B.fy * rx;
    const roll = Math.max(-0.5, Math.min(0.5, (pathX(z + 14) - 2 * pathX(z + 7) + x) * 0.9)), c = Math.cos(roll), s = Math.sin(roll);
    B.rx = rx * c + ux * s; B.ry = uy * s; B.rz = rz * c + uz * s; B.ux = ux * c - rx * s; B.uy = uy * c; B.uz = uz * c - rz * s; B.roll = roll;
  }
  function spawn(k, o, density) {
    const r = EX.rng(k * 7919 + 13), a = r(), b = r(), c = r(), d = r(), e = r();
    o.k = k; o.z = k * SEG; o.on = r() < density || k % 6 === 0;
    o.type = k % 6 === 0 ? 0 : a < 0.55 ? 1 : 2;
    o.ox = o.type === 0 ? 0 : (b - 0.5) * 9; o.oy = o.type === 0 ? 0 : (c - 0.5) * 4.5;
    o.s = o.type === 1 ? 0.9 + d * 1.3 : 1; o.ph = e * 6.283; o.jit = k;
    return o;
  }
  function objPos(o, t, out) {
    const bob = o.type === 2 ? Math.sin(t * 1.4 + o.ph) * 1.4 : 0;
    out[0] = pathX(o.z) + o.ox + bob; out[1] = pathY(o.z) + o.oy + (o.type === 2 ? Math.cos(t * 1.1 + o.ph) * 0.6 : 0); out[2] = o.z;
    return out;
  }

  function project(B, x, y, z, out) {
    const dx = x - B.x, dy = y - B.y, dz = z - B.z;
    const Z = dx * B.fx + dy * B.fy + dz * B.fz; out[2] = Z;
    if (Z < NEAR) return false;
    out[0] = W / 2 + F * (dx * B.rx + dy * B.ry + dz * B.rz) / Z; out[1] = H / 2 - F * (dx * B.ux + dy * B.uy + dz * B.uz) / Z;
    return true;
  }
  function projectDir(B, x, y, z, out) {
    const Z = x * B.fx + y * B.fy + z * B.fz; if (Z < 0.05) return false;
    out[0] = W / 2 + F * (x * B.rx + y * B.ry + z * B.rz) / Z; out[1] = H / 2 - F * (x * B.ux + y * B.uy + z * B.uz) / Z;
    return true;
  }

  const hash1 = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  function meshVerts(V, o, t) {
    const m = MESH[o.type], ry = o.type === 0 ? 0 : t * (o.type === 2 ? 2.2 : 0.7) + o.ph, rx = o.type === 1 ? t * 0.5 + o.ph : 0.25 * Math.sin(t + o.ph);
    const rz = o.type === 0 ? t * 0.4 + o.ph : 0, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    for (let i = 0; i < m.v.length; i++) {
      const q = m.v[i], j = o.type === 1 ? 0.78 + 0.44 * hash1(o.jit * 31 + i) : 1;
      let x = q[0] * j * o.s, y = q[1] * j * o.s, z = q[2] * j * o.s;
      let x2 = x * cy + z * sy; z = -x * sy + z * cy; x = x2;
      const y2 = y * cx - z * sx; z = y * sx + z * cx; y = y2;
      x2 = x * cz - y * sz; y = x * sz + y * cz; x = x2;
      V[i * 3] = x; V[i * 3 + 1] = y; V[i * 3 + 2] = z;
    }
  }

  function drawObject(S, o, t, age) {
    const m = MESH[o.type], V = S.V, c = objPos(o, t, S.c), A = S.pa, Bp = S.pb, br = EX.clamp01((AHEAD * SEG - (o.z - S.cam.z)) / 40);
    const fade = age > 0 ? 1 - age / 1.4 : 1; if (fade <= 0) return;
    const path = S.lines[Math.min(3, Math.floor(br * fade * 4))];
    meshVerts(V, o, t);
    for (let e = 0; e < m.e.length; e += 2) {
      const i = m.e[e] * 3, j = m.e[e + 1] * 3;
      let ax = V[i], ay = V[i + 1], az = V[i + 2], bx = V[j], by = V[j + 1], bz = V[j + 2];
      if (age > 0) {
        const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2, ml = Math.hypot(mx, my, mz) || 1, hx = (bx - ax) / 2, hy = (by - ay) / 2, hz = (bz - az) / 2;
        const th = age * (5 + (e % 5)), cs = Math.cos(th) * fade, sn = Math.sin(th) * fade / ml, go = age * 8 / ml;
        const qx = (my * hz - mz * hy) * sn + hx * cs, qy = (mz * hx - mx * hz) * sn + hy * cs, qz = (mx * hy - my * hx) * sn + hz * cs;
        const ox = mx * (1 + go), oy = my * (1 + go) - age * age * 2, oz = mz * (1 + go);
        ax = ox - qx; ay = oy - qy; az = oz - qz; bx = ox + qx; by = oy + qy; bz = oz + qz;
      }
      if (!project(S.cam, c[0] + ax, c[1] + ay, c[2] + az, A) || !project(S.cam, c[0] + bx, c[1] + by, c[2] + bz, Bp)) continue;
      path.moveTo(A[0], A[1]); path.lineTo(Bp[0], Bp[1]);
      if (age <= 0) { S.dots[Math.min(3, Math.floor(br * 4))].rect(A[0] - 1, A[1] - 1, 2.2, 2.2); }
    }
    if (age > 0 && age < 0.35 && project(S.cam, c[0], c[1], c[2], A)) { const r = 8 + age * 420 / Math.max(2, A[2]) * 6; S.lines[3].moveTo(A[0] + r, A[1]); S.lines[3].arc(A[0], A[1], r, 0, 6.283); }
  }

  function vecWorld() {
    const r = EX.rng(42), stars = new Float32Array(150 * 4), ridge = new Float32Array(97 * 3);
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.283, e = 0.1 + r() * 0.75;
      stars[i * 4] = Math.sin(a) * Math.cos(e); stars[i * 4 + 1] = Math.sin(e); stars[i * 4 + 2] = Math.cos(a) * Math.cos(e); stars[i * 4 + 3] = r();
    }
    for (let i = 0; i <= 96; i++) {
      const a = i / 96 * 6.283, e = 0.012 + 0.085 * Math.pow(EX.noise(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2), 2.2) * 2.4 + 0.012 * EX.noise(i * 0.9, 3);
      ridge[i * 3] = Math.sin(a) * Math.cos(e); ridge[i * 3 + 1] = Math.sin(e); ridge[i * 3 + 2] = Math.cos(a) * Math.cos(e);
    }
    const dust = new Float32Array(70 * 3); for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = 2.5 + r() * 9; dust[i * 3] = Math.cos(a) * d; dust[i * 3 + 1] = Math.sin(a) * d * 0.6; dust[i * 3 + 2] = r(); }
    return { stars, ridge, dust };
  }

  function drawPlanet(S, t) {
    const A = S.pa; if (!projectDir(S.cam, 0.42, 0.2, 0.88, A)) return;
    const R = 62, p = S.lines[1], tilt = 0.38, ct = Math.cos(tilt), st = Math.sin(tilt), rl = -S.cam.roll, cr = Math.cos(rl), sr = Math.sin(rl);
    const pt = (x, y, z) => { const yy = y * ct - z * st, zz = y * st + z * ct, sx = x * cr - yy * sr, sy = x * sr + yy * cr; S.pb[0] = A[0] + sx * R; S.pb[1] = A[1] - sy * R; return zz > 0; };
    for (let k = 0; k < 9; k++) {
      let pen = false;
      for (let i = 0; i <= 24; i++) {
        const u = i / 24 * Math.PI, lat = k < 4 ? (k - 1.5) * 0.48 : 0, lon = k < 4 ? u * 2 : (k - 4) * Math.PI / 5 + t * 0.15;
        const vis = k < 4 ? pt(Math.cos(lat) * Math.cos(u * 2), Math.sin(lat), Math.cos(lat) * Math.sin(u * 2)) : pt(Math.sin(u) * Math.cos(lon), Math.cos(u), Math.sin(u) * Math.sin(lon));
        if (vis && pen) p.lineTo(S.pb[0], S.pb[1]); else if (vis) p.moveTo(S.pb[0], S.pb[1]); pen = vis;
      }
    }
    let pen = false;
    for (let i = 0; i <= 48; i++) {
      const u = i / 48 * 6.283, x = Math.cos(u) * 1.9, z = Math.sin(u) * 1.9, front = pt(x, 0, z), inside = Math.hypot(S.pb[0] - A[0], S.pb[1] - A[1]) < R;
      const vis = front || !inside; if (vis && pen) p.lineTo(S.pb[0], S.pb[1]); else if (vis) p.moveTo(S.pb[0], S.pb[1]); pen = vis;
    }
  }

  function drawBackdrop(S, t, speed) {
    const Wd = S.world, A = S.pa;
    for (let i = 0; i < 150; i++) if (projectDir(S.cam, Wd.stars[i * 4], Wd.stars[i * 4 + 1], Wd.stars[i * 4 + 2], A)) S.dots[Wd.stars[i * 4 + 3] > 0.7 ? 2 : 0].rect(A[0], A[1], 1.4, 1.4);
    let pen = false;
    for (let i = 0; i <= 96; i++) { const ok = projectDir(S.cam, Wd.ridge[i * 3], Wd.ridge[i * 3 + 1], Wd.ridge[i * 3 + 2], A) && Math.abs(A[0] - W / 2) < W; if (ok && pen) S.lines[1].lineTo(A[0], A[1]); else if (ok) S.lines[1].moveTo(A[0], A[1]); pen = ok; }
    drawPlanet(S, t);
    const B = S.cam;
    for (let i = 0; i < 70; i++) {
      const zr = ((Wd.dust[i * 3 + 2] * 60 - B.z) % 60 + 60) % 60 + 1, cr = Math.cos(B.roll), sr = Math.sin(B.roll);
      const x = Wd.dust[i * 3] * cr + Wd.dust[i * 3 + 1] * sr, y = Wd.dust[i * 3 + 1] * cr - Wd.dust[i * 3] * sr;
      const x1 = W / 2 + F * x / zr, y1 = H / 2 - F * y / zr, z2 = zr + 0.9 * speed, x2 = W / 2 + F * x / z2, y2 = H / 2 - F * y / z2;
      S.lines[zr < 20 ? 2 : 0].moveTo(x1, y1); S.lines[zr < 20 ? 2 : 0].lineTo(x2, y2);
    }
  }

  function vecAudio() {
    let ac = null, noise = null;
    const A = {
      live: false,
      on() { if (!ac) { ac = new AudioContext(); noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.6), ac.sampleRate); const d = noise.getChannelData(0), r = EX.rng(5); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; } ac.resume(); A.live = true; },
      off() { A.live = false; if (ac) ac.suspend(); },
      pew() {
        if (!A.live) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'square';
        o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.16); g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2);
      },
      boom() {
        if (!A.live) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise;
        f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(90, t + 0.55); g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
        s.connect(f).connect(g).connect(ac.destination); s.start(t);
      },
    };
    return A;
  }

  function overlayCanvas(s) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H);
    const mixc = (hx) => { const v = [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16)); return `rgb(${v.map(x => Math.round(255 + (x - 255) * s)).join(',')})`; };
    const top = mixc('#3fd6ff'), mid = mixc('#fff1dc'), bot = mixc('#ff6a40');
    gr.addColorStop(0, top); gr.addColorStop(0.17, top); gr.addColorStop(0.185, mid); gr.addColorStop(0.8, mid); gr.addColorStop(0.815, bot); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    return c;
  }

  function fireShots(S, t) {
    for (let i = 0; i < S.shots.length; i++) {
      const sh = S.shots[i], age = t - sh.t; if (age < 0 || age > 0.2) continue;
      let tx = sh.x, ty = sh.y;
      if (sh.key >= 0) { const o = spawn(sh.key, S.tmp, 1); { const c = objPos(o, t, S.c); if (project(S.cam, c[0], c[1], c[2], S.pb)) { tx = S.pb[0]; ty = S.pb[1]; } } }
      if (age >= 0.12 && sh.key >= 0 && !S.hits.has(sh.key)) { S.hits.set(sh.key, sh.t + 0.12); S.score += 150; S.audio.boom(); }
      const s1 = Math.min(1, age / 0.12), s0 = Math.max(0, s1 - 0.5);
      for (let side = -1; side <= 1; side += 2) {
        const sx = W / 2 + side * 300, sy = H + 10;
        S.lines[3].moveTo(EX.lerp(sx, tx, s0), EX.lerp(sy, ty, s0)); S.lines[3].lineTo(EX.lerp(sx, tx, s1), EX.lerp(sy, ty, s1));
      }
    }
  }

  function pushShot(S, t, key, x, y) {
    const sh = S.shots[S.shotI]; S.shotI = (S.shotI + 1) % S.shots.length;
    sh.t = t; sh.key = key; sh.x = x; sh.y = y; S.audio.pew();
  }

  function drawWorld(S, t, L) {
    const k0 = Math.floor(S.cam.z / SEG) + 1; S.nT = 0; S.best = null; let bestZ = 1e9;
    for (let k = k0; k < k0 + AHEAD; k++) {
      const o = spawn(k, S.obj, L.p.density); if (!o.on) continue;
      const hit = S.hits.get(k), age = hit === undefined ? 0 : t - hit; if (age > 1.4) continue;
      drawObject(S, o, t, hit === undefined ? 0 : Math.max(1e-3, age));
      const c = objPos(o, t, S.c);
      if (o.type === 0 || hit !== undefined || !project(S.cam, c[0], c[1], c[2], S.pa)) continue;
      const zr = o.z - S.cam.z, rad = F * 1.3 * o.s / S.pa[2];
      if (S.nT < 32) { const q = S.targets[S.nT++]; q.k = k; q.x = S.pa[0]; q.y = S.pa[1]; q.r = rad; }
      const pending = S.shots.some(s => s.key === k && t - s.t < 0.2);
      if (!pending && zr > 16 && zr < 80 && zr < bestZ && Math.abs(S.pa[0] - W / 2) < 270 && Math.abs(S.pa[1] - H / 2) < 150) { bestZ = zr; S.best = S.targets[S.nT - 1]; }
    }
  }

  function aimAndFire(S, t, ptr) {
    const idle = t - ptr.last > 2.5, beat = 60 / 128, bi = Math.floor(t / beat);
    let gx = W / 2 + Math.sin(t * 0.7) * 30, gy = H / 2 - 10, lock = 0;
    if (!idle) { gx = ptr.x; gy = ptr.y; }
    else if (S.best) { gx = S.best.x; gy = S.best.y; lock = S.best.r; }
    if (idle && bi !== S.beat && S.best && bi % 2 === 0) pushShot(S, t, S.best.k, S.best.x, S.best.y);
    S.beat = bi;
    if (ptr.fire) {
      ptr.fire = false; let pick = null;
      for (let i = 0; i < S.nT; i++) { const q = S.targets[i]; if (Math.hypot(q.x - ptr.x, q.y - ptr.y) < q.r + 16) pick = q; }
      pushShot(S, t, pick ? pick.k : -1, ptr.x, ptr.y);
    }
    if (!idle) for (let i = 0; i < S.nT; i++) { const q = S.targets[i]; if (Math.hypot(q.x - ptr.x, q.y - ptr.y) < q.r + 16) lock = q.r; }
    S.rx += (gx - S.rx) * 0.2; S.ry += (gy - S.ry) * 0.2; S.rs += ((lock ? Math.max(9, lock + 6) : 22) - S.rs) * 0.2;
  }

  function drawHud(S, t) {
    const p = S.lines[3], r = S.rs, x = S.rx, y = S.ry, c = r * 0.45;
    for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1; p.moveTo(x + sx * r, y + sy * (r - c)); p.lineTo(x + sx * r, y + sy * r); p.lineTo(x + sx * (r - c), y + sy * r); }
    S.dots[3].rect(x - 1, y - 1, 2.4, 2.4);
    vText(p, 'SCORE', 22, 18, 3.2, 'l'); vText(p, String(S.score).padStart(6, '0'), 22, 36, 3.2, 'l');
    vText(p, 'WAVE', W - 22, 18, 3.2, 'r'); vText(p, String(1 + Math.floor(S.cam.z / 400)).padStart(2, '0'), W - 22, 36, 3.2, 'r');
    if (t < 4.5) vText(p, 'VECTOR RUN', W / 2, H * 0.62, 7, 'c', EX.ease.out(EX.seg(t, 0.2, 1.6)) * (t < 3.6 ? 1 : 1 - EX.seg(t, 3.6, 4.5)));
    const sp = S.lines[2]; sp.moveTo(W / 2 - 60, H - 18); sp.lineTo(W / 2 + 60, H - 18);
    const m = W / 2 - 60 + ((t * 40) % 120); sp.moveTo(m, H - 22); sp.lineTo(m, H - 14);
  }

  function vecSetup(cv, L) {
    const g = cv.getContext('2d'), acc = document.createElement('canvas'); acc.width = W; acc.height = H;
    const a = acc.getContext('2d'); a.fillStyle = '#05070b'; a.fillRect(0, 0, W, H);
    const st = (L.state = L.state || {}); st.audio = st.audio || vecAudio();
    const S = {
      world: vecWorld(), cam: {}, V: new Float32Array(64), c: [0, 0, 0], pa: [0, 0, 0], pb: [0, 0, 0], obj: {}, tmp: {}, hits: new Map(), score: 0, audio: st.audio,
      shots: Array.from({ length: 8 }, () => ({ t: -9, key: -1, x: 0, y: 0 })), shotI: 0, targets: Array.from({ length: 32 }, () => ({ k: 0, x: 0, y: 0, r: 0 })), nT: 0, best: null,
      beat: -1, rx: W / 2, ry: H / 2, rs: 22, lines: [], dots: [], ovl: null, ovlS: -1,
    };
    const ptr = { x: W / 2, y: H / 2, last: -99, fire: false };
    cv.style.cursor = 'none';
    cv.addEventListener('pointermove', e => { const p = toStage(cv, e); ptr.x = p[0]; ptr.y = p[1]; ptr.last = L.t; });
    cv.addEventListener('pointerdown', e => { const p = toStage(cv, e); ptr.x = p[0]; ptr.y = p[1]; ptr.last = L.t; ptr.fire = true; });
    return (t, dt) => {
      camBasis(S.cam, t * 9 * L.p.speed);
      for (let i = 0; i < 4; i++) { S.lines[i] = new Path2D(); S.dots[i] = new Path2D(); }
      drawBackdrop(S, t, L.p.speed); drawWorld(S, t, L); aimAndFire(S, t, ptr); fireShots(S, t); drawHud(S, t);
      a.globalCompositeOperation = 'source-over'; a.fillStyle = `rgba(5,7,11,${(1 - L.p.persist) * Math.min(1, dt * 60)})`; a.fillRect(0, 0, W, H);
      a.globalCompositeOperation = 'lighter'; a.lineCap = 'round'; a.lineJoin = 'round';
      const AL = [0.28, 0.5, 0.75, 1];
      for (let i = 0; i < 4; i++) {
        a.strokeStyle = `rgba(170,200,255,${AL[i] * 0.16 * L.p.glow})`; a.lineWidth = 5; a.stroke(S.lines[i]);
        a.strokeStyle = `rgba(225,235,255,${AL[i] * 0.9})`; a.lineWidth = 1.25; a.stroke(S.lines[i]);
        a.fillStyle = `rgba(255,255,255,${AL[i]})`; a.fill(S.dots[i]);
      }
      if (S.ovlS !== L.p.overlay) { S.ovl = overlayCanvas(L.p.overlay); S.ovlS = L.p.overlay; }
      g.globalCompositeOperation = 'source-over'; g.drawImage(acc, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.drawImage(S.ovl, 0, 0); g.globalCompositeOperation = 'source-over';
    };
  }

  EX.add({
    cat: 'combo', id: 'combo-retro-vector', title: 'Vector arcade rail shooter',
    aka: 'Vectrex look, vector graphics, wireframe shooter, XY monitor, 1983 arcade cabinet',
    tool: 'Canvas 2D (wireframe projection, additive beam strokes, persistence buffer, multiply color overlay) + Web Audio', runs: 'CPU',
    mix: ['oscilloscope', 'warp', 'x-raster'],
    notice: 'A camera flies a banking rail through wireframe asteroids, drones and gates under a ringed planet; every edge goes through a model, view and projection step like a software rasterizer, but is drawn as a glowing beam stroke with a brighter dot where the beam rests on a vertex. The frame is never cleared, only dimmed, so the persistence smears motion into streaks like an XY scope, and a printed color overlay tints the white beam in bands, the way Vectrex games did. Left alone, the autopilot fires on a 128 BPM beat; move the pointer to aim, click to fire, and hit wireframes come apart edge by edge.',
    use: 'game and esports intros, synth and chiptune music videos, retro tech launches, title cards with a cabinet feel',
    params: [
      { key: 'speed', label: 'Flight speed', min: 0.4, max: 2, step: 0.1, value: 1, unit: 'x' },
      { key: 'persist', label: 'Phosphor persistence', min: 0, max: 0.95, step: 0.01, value: 0.74 },
      { key: 'glow', label: 'Beam glow', min: 0, max: 1.5, step: 0.05, value: 0.8 },
      { key: 'overlay', label: 'Color overlay', min: 0, max: 1, step: 0.05, value: 0.85 },
      { key: 'density', label: 'Object density', min: 0.3, max: 1, step: 0.05, value: 0.8 },
    ],
    controls: [{ label: 'Sound off', on: true, fn: L => { if (L.state && L.state.audio) L.state.audio.off(); } }, { label: 'Sound on', fn: L => { if (L.state && L.state.audio) L.state.audio.on(); } }],
    prompt: 'Vector arcade rail shooter that combines XY-scope beam drawing, a 3D starfield fly-through and a wireframe projection pipeline: the camera flies a banking spline rail at {speed} speed through wireframe asteroids (jittered icosahedra), spinning drones and square gates (object density {density}); every edge is an additive beam stroke with glow {glow} and a bright dot on each vertex; the frame is dimmed, not cleared, with persistence {persist}; a ringed wireframe planet with hidden back lines, a vector mountain horizon and speed streaks behind; a Vectrex-style printed overlay tints the white beam (cyan top band, cream middle, coral bottom, strength {overlay}); an autopilot fires twin lasers on a 128 BPM beat, hit objects explode edge by edge, stroke-font score and wave HUD, pointer aims and clicks fire, square-wave laser and noise explosion sounds.',
    setup: vecSetup,
  });
})();
