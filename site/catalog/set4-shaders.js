/**
 * Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
 * SPDX-License-Identifier: MIT
 */
// Playground GPU shader toys that follow the pointer, drawn through the shared WebGL2 context EX.G.
(function () {
  const { C } = EX;
  const G = EX.G;
  if (!G || !G.gl) { console.warn('WebGL2 not available: shader toys skipped'); return; }

  // Pointer in stage pixels (640 x 360). idle counts seconds since the last pointer input.
  function track(cv) {
    const m = { x: 320, y: 180, down: false, idle: 99, clicks: 0 };
    cv.style.touchAction = 'none';
    const at = e => { const r = cv.getBoundingClientRect(); m.x = (e.clientX - r.left) * 640 / r.width; m.y = (e.clientY - r.top) * 360 / r.height; m.idle = 0; };
    cv.addEventListener('pointerdown', e => { at(e); m.down = true; m.clicks++; try { cv.setPointerCapture(e.pointerId); } catch { /* capture is optional */ } });
    cv.addEventListener('pointermove', at);
    const up = () => { m.down = false; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    return m;
  }
  const hint = (g, s, x, y) => { g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.globalAlpha = 0.6; g.fillStyle = C.cream; g.fillText(s, x, y); g.globalAlpha = 1; };
  // Critically damped follow, so the shader objects glide after the pointer.
  const follow = (s, tx, ty, k, d) => { const c = 2 * Math.sqrt(k) * 0.8; s.vx += ((tx - s.x) * k - s.vx * c) * d; s.vy += ((ty - s.y) * k - s.vy * c) * d; s.x += s.vx * d; s.y += s.vy * d; };

  // ---------------- plasma globe ----------------
  const PLASMA = `uniform vec2 uF; uniform float uGrab,uCount,uVolt,uHue,uSurge;
  void main(){
    vec2 asp=vec2(uRes.x/uRes.y,1.); vec2 p=vUv*asp; vec2 c=vec2(.5,.53)*asp; float R=.4; vec2 f=uF*asp;
    vec2 d=p-c; float r=length(d);
    vec3 tc=uHue<.5?mix(vec3(.55,.4,1.),vec3(.2,.8,1.),uHue*2.):mix(vec3(.2,.8,1.),vec3(1.,.4,.25),uHue*2.-1.);
    vec3 col=vec3(.03,.025,.05)+vec3(.04,.03,.08)*(1.-vUv.y);
    float inside=smoothstep(R,R-.005,r);
    col+=tc*inside*(.05+.1*(1.-r/R))*(1.+uSurge);
    float lum=0.,core=0.;
    for(int i=0;i<12;i++){ float fi=float(i); if(fi>=uCount) break;
      float h=hash21(vec2(fi,3.7)), h2=hash21(vec2(fi,8.1));
      float a=h*6.2832+.8*sin(uT*.35*uVolt+fi*1.9)+uT*.25*(h2-.5)*uVolt;
      vec2 tgt=c+vec2(cos(a),sin(a))*R*.97;
      float w=uGrab*(fi<1.5?1.:.3);
      tgt=mix(tgt,f,w);
      vec2 ax=tgt-c; float len=max(length(ax),.01); vec2 dir=ax/len; vec2 nr=vec2(-dir.y,dir.x);
      vec2 q=p-c; float sc=clamp(dot(q,dir)/len,0.,1.);
      float off=(vnoise(vec2(sc*5.-uT*2.5*uVolt,fi*7.3))-.5)*.3+(vnoise(vec2(sc*14.-uT*6.*uVolt,fi*3.1))-.5)*.1;
      off*=sin(sc*3.1416)*len;
      float dist=length(q-dir*sc*len-nr*off);
      float th=.0016*(1.+uSurge*2.5+w*2.)*(.8+.4*sin(uT*25.*uVolt+fi*5.));
      lum+=th/(dist+.004)*(.5+.5*sc);
      core+=smoothstep(th*1.6,0.,dist);
      col+=tc*exp(-dot(p-tgt,p-tgt)*1500.)*.5*inside;
    }
    col+=tc*lum*.35*inside+mix(tc,vec3(1.),.6)*min(core,1.)*inside;
    col+=mix(tc,vec3(1.),.5)*smoothstep(.06,.0,r)*1.2+vec3(1.)*smoothstep(.025,.0,r)*.8;
    col+=vec3(1.)*exp(-dot(p-f,p-f)*900.)*uGrab*.6;
    col+=vec3(.8,.85,1.)*.35*exp(-pow((r-R)*110.,2.));
    col+=vec3(1.)*.1*smoothstep(.1,.0,length(d-vec2(-.17,.22)))*inside;
    float by=c.y-R+.02;
    if(p.y<by){float hw=.13+(by-p.y)*.45; float s=smoothstep(hw,hw-.004,abs(p.x-c.x)); vec3 sc2=vec3(.09,.08,.12)*(.7+.6*(1.-abs(p.x-c.x)/hw)); sc2+=vec3(.4,.4,.5)*smoothstep(.006,.0,by-p.y)*.5; col=mix(col,sc2,s);}
    col=col/(1.+col*.3); o=vec4(col,1);}`;

  EX.add({
    cat: 'play', id: 'shade-plasma', title: 'Plasma globe', aka: 'plasma ball, Tesla globe, lightning tendrils, electric arcs', tool: 'WebGL2 fragment shader (noise-bent arcs)', runs: 'GPU',
    notice: 'Glowing arcs crawl from the center electrode to the glass. Each arc is a straight line pushed sideways by two layers of moving noise and pinned at both ends. Touch or drag on the glass and the brightest arcs jump to your finger; click for a power surge.',
    use: 'electric or science themes, loading states, playful cursor toys',
    params: [{ key: 'count', label: 'Arcs', min: 3, max: 12, step: 1, value: 8 }, { key: 'volt', label: 'Voltage', min: 0.3, max: 2.5, step: 0.05, value: 1 }, { key: 'hue', label: 'Gas color', min: 0, max: 1, step: 0.01, value: 0 }],
    prompt: 'A plasma globe toy as a WebGL shader: {count} electric arcs crawl from the center to the glass, voltage {volt} sets how fast they writhe, gas color {hue} from violet to cyan to coral, arcs jump to the cursor when it touches the glass, a click gives a power surge.',
    controls: [{ label: 'Power surge', group: false, fn: L => { L.state.surge = 1; } }],
    setup(stage, L) {
      const g = stage.getContext('2d'); const m = track(stage); const prog = G.prog(PLASMA);
      const CX = 320, CY = 360 * (1 - 0.53), R = 0.4 * 360;
      const st = (L.state = { surge: 0 }); let clicks = 0, grab = 0, ghostT = 3;
      const fp = [0.5, 0.5]; const U = { uT: 0, uF: fp, uGrab: 0, uCount: 8, uVolt: 1, uHue: 0, uSurge: 0 };
      const fx = { x: CX, y: CY, vx: 0, vy: 0 };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); m.idle += d;
        if (m.clicks !== clicks) { clicks = m.clicks; st.surge = 1; }
        st.surge = Math.max(0, st.surge - d * 1.6);
        let tx = m.x, ty = m.y, want = 0;
        if (m.down || m.idle < 1.5) { want = Math.hypot(m.x - CX, m.y - CY) < R * 1.1 ? 1 : 0; }
        else {
          // A ghost finger touches the glass now and then, so the card shows its trick on its own.
          const ph = (t % 7) / 7; if (t > ghostT && ph > 0.55 && ph < 0.9) { want = 1; const a = Math.floor(t / 7) * 2.4 + ph * 2.2; tx = CX + Math.cos(a) * R * 0.85; ty = CY + Math.sin(a) * R * 0.85; }
        }
        const dx = tx - CX, dy = ty - CY, dl = Math.hypot(dx, dy); if (dl > R * 0.97) { tx = CX + dx / dl * R * 0.97; ty = CY + dy / dl * R * 0.97; }
        follow(fx, tx, ty, 120, d);
        grab += (want - grab) * Math.min(1, d * 7);
        fp[0] = fx.x / 640; fp[1] = 1 - fx.y / 360;
        U.uT = t; U.uGrab = grab; U.uCount = L.p.count; U.uVolt = L.p.volt; U.uHue = L.p.hue; U.uSurge = st.surge;
        G.draw(prog, null, U, 640, 360); G.copy(g, 640, 360);
        hint(g, 'touch the glass,', 16, 322); hint(g, 'click for a surge', 16, 346);
      };
    },
  });

  // ---------------- ferrofluid ----------------
  const FERRO = `uniform vec2 uMg,uFc; uniform float uStr,uFreq,uVol,uPulse;
  float base(){return .16+.12*uVol;}
  float H(float x){
    float b=base(); vec2 fc=uFc*vec2(uRes.x/uRes.y,1.);
    float gap=max(fc.y-b,.02);
    float env=uStr*(1.+uPulse*1.2)*.02/((x-fc.x)*(x-fc.x)+gap*gap*.35+.003);
    float xc=floor(x*uFreq+.5)/uFreq;
    float envc=uStr*(1.+uPulse*1.2)*.02/((xc-fc.x)*(xc-fc.x)+gap*gap*.35+.003);
    envc=min(min(envc*.25,.55),gap*.9)*(.92+.08*sin(uT*7.+xc*41.));
    float s=fract(x*uFreq+.5)-.5;
    float spike=pow(max(0.,1.-abs(s)*2.),2.2)*envc;
    float bulge=min(env*.05,.14)+.006*sin(x*9.+uT*1.3);
    vec2 mt=uMg*vec2(uRes.x/uRes.y,1.);
    return min(b+bulge+spike,mt.y-.002+max(0.,abs(x-mt.x)-.04)*2.5);}
  void main(){
    vec2 asp=vec2(uRes.x/uRes.y,1.); vec2 p=vUv*asp; vec2 mg=uMg*asp;
    vec3 col=mix(vec3(.05,.045,.08),vec3(.1,.08,.16),vUv.y); col*=1.-.5*length(vUv-.5);
    float e=.0015; float h=H(p.x), hl=H(p.x-e), hr=H(p.x+e); float dh=(hr-hl)/(2.*e);
    float sd=(h-p.y)/sqrt(1.+dh*dh);
    vec2 n=normalize(vec2(-dh,1.));
    float sf=exp(-max(h-p.y,0.)*75.);
    vec3 fl=vec3(.012,.01,.018)+vec3(.04,.03,.07)*sf;
    fl+=vec3(1.,.97,.92)*pow(max(dot(n,normalize(vec2(-.35,1.))),0.),40.)*.9*sf;
    fl+=vec3(.17,.77,.9)*pow(max(dot(n,normalize(vec2(1.,.25))),0.),4.)*.7*sf;
    fl+=vec3(.48,.36,1.)*pow(max(dot(n,normalize(vec2(-1.,.25))),0.),4.)*.7*sf;
    fl+=vec3(.48,.36,1.)*.08*smoothstep(.0,.25,vUv.y)*(1.-sf);
    fl+=vec3(1.,.36,.21)*.25*exp(-abs(p.x-mg.x)*8.)*smoothstep(.05,.0,abs(sd))*smoothstep(.0,.3,1.-abs(n.y));
    col=mix(col,fl,smoothstep(-.002,.002,sd));
    float mw=.045, inM=step(mg.y,p.y)*smoothstep(mw,mw-.003,abs(p.x-mg.x));
    float cx=(p.x-mg.x)/mw; vec3 steel=mix(vec3(.25,.25,.3),vec3(.8,.8,.85),pow(clamp(1.-cx*cx,0.,1.),.6))*(.6+.4*clamp(1.-abs(cx),0.,1.));
    vec3 cap=mix(vec3(1.,.36,.21),vec3(1.,.69,.13),.5-.5*cx)*(.75+.35*clamp(1.-abs(cx),0.,1.));
    vec3 mcol=p.y<mg.y+.06?cap:steel;
    col=mix(col,mcol,inM);
    col+=vec3(1.,.5,.3)*.12*uPulse*exp(-length(p-mg)*6.);
    o=vec4(col,1);}`;

  EX.add({
    cat: 'play', id: 'shade-ferro', title: 'Ferrofluid magnet', aka: 'magnetic liquid, Rosensweig spikes, ferrofluid spikes', tool: 'WebGL2 fragment shader (height field, gloss shading)', runs: 'GPU',
    notice: 'A pool of black magnetic liquid grows sharp spikes under a magnet, and they get taller as the magnet comes closer. The surface is one height curve: a field that falls off with distance sets the size of a row of cone shapes, and the slope of the curve gives the glossy light. Drag the magnet down to make the liquid leap up to it, and click to pulse it.',
    use: 'science toys, tactile hero sections, product shots with a liquid metal look',
    params: [{ key: 'str', label: 'Magnet strength', min: 0.2, max: 2.5, step: 0.05, value: 1 }, { key: 'freq', label: 'Spike density', min: 6, max: 30, step: 1, value: 15 }, { key: 'vol', label: 'Liquid amount', min: 0, max: 1, step: 0.05, value: 0.5 }],
    prompt: 'A ferrofluid toy as a WebGL shader: a pool of glossy black magnetic liquid (amount {vol}) grows cone spikes ({freq} per screen height) under a draggable magnet of strength {str}, spikes grow as the magnet gets closer and the liquid leaps up to it, slow liquid lag, cyan and violet rim lights.',
    controls: [{ label: 'Pulse magnet', group: false, fn: L => { L.state.pulse = 1; } }],
    setup(stage, L) {
      const g = stage.getContext('2d'); const m = track(stage); const prog = G.prog(FERRO);
      const st = (L.state = { pulse: 0 }); let clicks = 0;
      const mag = { x: 320, y: 150, vx: 0, vy: 0 }, lag = { x: 320, y: 150, vx: 0, vy: 0 };
      const mp = [0.5, 0.5], fp = [0.5, 0.5]; const U = { uT: 0, uMg: mp, uFc: fp, uStr: 1, uFreq: 15, uVol: 0.5, uPulse: 0 };
      return (t, dt) => {
        const d = Math.min(dt, 0.05); m.idle += d;
        if (m.clicks !== clicks) { clicks = m.clicks; st.pulse = 1; }
        st.pulse = Math.max(0, st.pulse - d * 1.5);
        const act = m.down || m.idle < 2.5;
        const floorY = 360 * (1 - (0.16 + 0.12 * L.p.vol)) - 14;
        const tx = act ? m.x : 320 + Math.sin(t * 0.45) * 230, ty = Math.min(floorY, act ? m.y : 200 + Math.sin(t * 0.9) * 60);
        follow(mag, Math.max(20, Math.min(620, tx)), Math.max(10, ty), 90, d);
        follow(lag, mag.x, mag.y, 14, d);
        mp[0] = mag.x / 640; mp[1] = 1 - mag.y / 360; fp[0] = lag.x / 640; fp[1] = 1 - Math.min(lag.y, mag.y + 30) / 360;
        U.uT = t; U.uStr = L.p.str; U.uFreq = L.p.freq; U.uVol = L.p.vol; U.uPulse = st.pulse;
        G.draw(prog, null, U, 640, 360); G.copy(g, 640, 360);
        hint(g, 'drag the magnet, click to pulse it', 16, 346);
      };
    },
  });

  // ---------------- thermal camera ----------------
  const HEAT_STEP = `uniform sampler2D uS; uniform vec2 uP,uQ; uniform vec4 uB0,uB1,uB2,uK; uniform float uHeat,uCool,uSpread;
  float blob(vec2 p,vec4 b){vec2 d=p-b.xy; return b.w*exp(-dot(d,d)/(b.z*b.z));}
  void main(){vec2 px=1./uRes; vec2 uv=vUv-vec2(0.,px.y*.12);
    float c=texture(uS,uv).r;
    float n=texture(uS,uv+vec2(px.x,0)).r+texture(uS,uv-vec2(px.x,0)).r+texture(uS,uv+vec2(0,px.y)).r+texture(uS,uv-vec2(0,px.y)).r;
    c+=uSpread*(n*.25-c); c*=1.-uCool;
    vec2 p=vUv*uRes; vec2 pa=p-uP, ba=uQ-uP; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.); vec2 dd=pa-ba*h;
    c+=uHeat*.5*exp(-dot(dd,dd)/30.);
    c+=(blob(p,uB0)+blob(p,uB1)+blob(p,uB2)+blob(p,uK))*.08;
    o=vec4(min(c,1.5),0,0,1);}`;
  const HEAT_SHOW = `uniform sampler2D uS;
  vec3 iron(float t){t=clamp(t,0.,1.);
    vec3 c=mix(vec3(.02,.01,.06),vec3(.11,.11,.23),smoothstep(0.,.15,t));
    c=mix(c,vec3(.48,.36,1.),smoothstep(.12,.35,t));
    c=mix(c,vec3(1.,.36,.21),smoothstep(.32,.58,t));
    c=mix(c,vec3(1.,.69,.13),smoothstep(.55,.8,t));
    return mix(c,vec3(1.,.97,.88),smoothstep(.78,1.,t));}
  void main(){vec2 asp=vec2(uRes.x/uRes.y,1.); vec2 p=vUv*asp; float h=texture(uS,vUv).r;
    float amb=.08+.08*fbm(p*2.2+3.)+.06*smoothstep(.35,0.,vUv.y);
    float tt=amb+h*.85+(hash21(floor(vUv*uRes*.5)+fract(uT*7.)*91.)-.5)*.03;
    vec3 c=iron(tt); c*=1.-.4*pow(length(vUv-.5)*1.25,2.); o=vec4(c,1);}`;

  EX.add({
    cat: 'play', id: 'shade-thermal', title: 'Thermal camera', aka: 'infrared view, heat vision, ironbow palette, FLIR look', tool: 'WebGL2 fragment shaders (heat diffusion on float textures)', runs: 'GPU',
    notice: 'A fake infrared camera watches a room where two warm mice run around and a hot mug sends up a plume. Heat is a number per pixel that spreads to its neighbors, rises a little, cools each frame, and is shown through a black, violet, coral, amber and white palette. Move or drag your finger to leave warm streaks, and click to press a hot palm onto the scene.',
    use: 'night vision and spy looks, data heat maps, playful cursor trails',
    params: [{ key: 'hand', label: 'Finger heat', min: 0.2, max: 2.5, step: 0.05, value: 1 }, { key: 'cool', label: 'Cooling', min: 0.002, max: 0.04, step: 0.001, value: 0.006, dec: 3 }, { key: 'spread', label: 'Spread', min: 0.05, max: 1, step: 0.05, value: 0.6 }],
    prompt: 'A thermal camera toy as a WebGL shader: heat spreads at {spread} and cools at {cool} per step on a float texture, the cursor leaves warm streaks with heat {hand}, a click presses a hot palm print, two warm mice wander and a coffee mug steams, ironbow palette from black to violet to coral to amber to white, crosshair and temperature scale overlay.',
    controls: [{ label: 'Palm press', group: false, fn: L => { L.state.press(320, 200); } }, { label: 'Cool down', group: false, fn: L => { L.state.clear = true; } }],
    setup(stage, L) {
      const g = stage.getContext('2d'); const m = track(stage);
      const SW = 320, SH = 180; const pp = G.pingpong(SW, SH, true, true);
      const zero = G.prog(`void main(){o=vec4(0,0,0,1);}`), step = G.prog(HEAT_STEP), show = G.prog(HEAT_SHOW);
      G.draw(zero, pp.read); G.draw(zero, pp.write);
      const st = (L.state = { clear: false, kt: 9, kx: 0, ky: 0, press: (x, y) => { st.kt = 0; st.kx = x / 2; st.ky = (360 - y) / 2; } });
      let clicks = 0, lx = -1, ly = -1, acc = 0;
      const P = [0, 0], Q = [0, 0], B0 = [0, 0, 5, 0.6], B1 = [0, 0, 4, 0.5], B2 = [262, 22, 8, 0.5], K = [0, 0, 16, 0];
      const U = { uS: null, uP: P, uQ: Q, uB0: B0, uB1: B1, uB2: B2, uK: K, uHeat: 0, uCool: 0.01, uSpread: 0.6 };
      const V = { uS: null, uT: 0 };
      const scale = g.createLinearGradient(0, 70, 0, 290);
      [[0, '#fff7e0'], [0.22, C.amber], [0.45, C.coral], [0.7, C.violet], [1, '#1c1c3a']].forEach(([o, c]) => scale.addColorStop(/** @type {number} */ (o), /** @type {string} */ (c)));
      return (t, dt) => {
        const d = Math.min(dt, 0.05); m.idle += d; st.kt += d;
        if (st.clear) { st.clear = false; G.draw(zero, pp.read); G.draw(zero, pp.write); }
        if (m.clicks !== clicks) { clicks = m.clicks; st.press(m.x, m.y); }
        const act = m.down || m.idle < 0.2;
        const sx = m.x / 2, sy = (360 - m.y) / 2;
        if (!act || lx < 0) { lx = sx; ly = sy; }
        P[0] = lx; P[1] = ly; Q[0] = sx; Q[1] = sy;
        U.uHeat = act ? (m.down ? 1 : 0.6) * L.p.hand : 0;
        B0[0] = 150 + Math.cos(t * 0.7) * 115 + Math.sin(t * 2.3) * 12; B0[1] = 80 + Math.sin(t * 1.1) * 45;
        B1[0] = 170 + Math.sin(t * 0.5 + 2) * 125; B1[1] = 95 + Math.cos(t * 0.9 + 1) * 55 + Math.sin(t * 3.1) * 6;
        K[0] = st.kx; K[1] = st.ky; K[3] = st.kt < 0.35 ? 1.6 * L.p.hand : 0;
        U.uCool = L.p.cool; U.uSpread = L.p.spread;
        // 180 simulation steps per second whatever the screen refresh rate; the finger stroke goes into the first step.
        acc = Math.min(acc + d * 180, 6); const n = Math.floor(acc); acc -= n;
        for (let i = 0; i < n; i++) { U.uS = pp.read; G.draw(step, pp.write, U); pp.swap(); U.uHeat = 0; }
        if (n > 0) { lx = sx; ly = sy; }
        V.uS = pp.read; V.uT = t;
        G.draw(show, null, V, 640, 360); G.copy(g, 640, 360);
        const cx = act ? m.x : B0[0] * 2, cy = act ? m.y : 360 - B0[1] * 2;
        g.strokeStyle = C.cream; g.globalAlpha = 0.75; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx - 18, cy); g.lineTo(cx - 6, cy); g.moveTo(cx + 6, cy); g.lineTo(cx + 18, cy); g.moveTo(cx, cy - 18); g.lineTo(cx, cy - 6); g.moveTo(cx, cy + 6); g.lineTo(cx, cy + 18); g.stroke();
        g.globalAlpha = 1; g.fillStyle = scale; g.fillRect(604, 70, 14, 220); g.strokeRect(604, 70, 14, 220);
        g.fillStyle = C.cream; g.globalAlpha = 0.8; g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'right';
        g.fillText('41 C', 598, 80); g.fillText('18 C', 598, 290); g.globalAlpha = 1;
        hint(g, 'drag a warm finger, click to press a palm', 16, 30);
      };
    },
  });
})();
