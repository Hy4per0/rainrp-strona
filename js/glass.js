// Hero backdrop: the city lights seen through a rain-streaked window (WebGL1 fragment shader, no libraries).
// Drops refract the lights sharply, the rest is fogged; the pointer wipes a short trail; lightning brightens the pane.
// Skipped for reduced motion and when WebGL is missing (the CSS glow behind the hero stays). Pauses off-screen and in hidden tabs.
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uT; uniform float uFlash; uniform vec3 uTrail[8];
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 lights(vec2 uv,float blur){
  vec3 col=vec3(0.);
  for(int i=0;i<3;i++){
    float s=5.+float(i)*4.5; vec2 g=uv*s+vec2(float(i)*3.7,0.); vec2 id=floor(g); vec2 f=fract(g)-.5;
    float n=h21(id+float(i)*17.);
    if(n>.28){
      vec2 o=(vec2(h21(id+1.3),h21(id+7.1))-.5)*.5; float r=.1+.16*h21(id+3.3);
      float d=length(f-o); float soft=mix(.06,.95,blur);
      float a=smoothstep(r,r*(1.-soft),d)*mix(1.,.5,blur)*(.55+.45*h21(id+9.9));
      float c=h21(id+5.5); vec3 tint=c<.45?vec3(1.,.27,.75):(c<.8?vec3(.65,.92,1.):vec3(1.,.88,.75));
      col+=tint*a*(1.5-float(i)*.3);
    }
  }
  return col;
}
vec3 dropLayer(vec2 uv,float t,float scale){
  vec2 p=uv*scale*vec2(1.,1.6); vec2 id=floor(p); vec2 f=fract(p)-.5;
  float n=h21(id); float k=fract(t*(.05+.07*n)+n*9.);
  float y=-.34+.68*(k*k*(3.-2.*k)); float xo=(h21(id+4.2)-.5)*.5;
  float env=smoothstep(0.,.15,k)*smoothstep(1.,.8,k); float r=(.11+.09*h21(id+2.2))*env;
  vec2 d=f-vec2(xo,y); float m=smoothstep(r,r*.55,length(d*vec2(1.,.8)))*step(.35,n);
  float trail=smoothstep(.03,.0,abs(f.x-xo))*step(y,f.y)*smoothstep(.5,y,f.y)*.5*step(.35,n)*env;
  return vec3(d/max(r,.001)*m,max(m,trail*.6));
}
void main(){
  float asp=uRes.x/uRes.y; vec2 uv=gl_FragCoord.xy/uRes; vec2 q=uv*vec2(asp,1.);
  vec3 a=dropLayer(q,uT,4.5), b=dropLayer(q+vec2(7.3,2.1),uT*.8,8.);
  vec2 nrm=a.xy*(a.z>.0?1.:0.)+b.xy*.6; float m=max(a.z,b.z);
  float wipe=0.;
  for(int i=0;i<8;i++){ vec3 tr=uTrail[i]; wipe=max(wipe,smoothstep(.2,0.,length(q-vec2(tr.x*asp,tr.y)))*(1.-tr.z)); }
  float fog=clamp(.92-m*.95-wipe,0.,1.);
  vec3 col=lights(q-nrm*.07,fog);
  col+=mix(vec3(.04,.07,.14),vec3(.09,.15,.27),uv.y)*(.7+fog*.5)+vec3(.5,.8,1.)*m*.06+vec3(.45,.65,1.)*uFlash*.4*(.4+fog);
  float vig=smoothstep(0.,.35,uv.x)*smoothstep(1.,.65,uv.x)*smoothstep(0.,.3,uv.y)*smoothstep(1.,.7,uv.y);
  col=clamp(col,0.,1.)*vig; gl_FragColor=vec4(col,vig);
}`;

let current = null;

export function initGlass() {
  if (current) { current(); current = null; }
  const hero = document.querySelector('.hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth < 900) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'glass';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs) return;
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uT = U('uT'), uFlash = U('uFlash'), uTrail = U('uTrail');
  hero.append(canvas);

  const trail = Array.from({ length: 8 }, () => ({ x: 0, y: 0, t0: -1e9 }));
  let head = 0, flash = 0, raf = 0, visible = true, destroyed = false, t0 = performance.now();
  const trailData = new Float32Array(24);

  function resize() {
    const r = canvas.getBoundingClientRect();
    const k = Math.min(0.55, 900 / Math.max(r.width, 1)); // half resolution: soft glass is the point, and it keeps the cost low
    canvas.width = Math.max(2, Math.round(r.width * k)); canvas.height = Math.max(2, Math.round(r.height * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }
  function frame(now) {
    raf = 0;
    if (destroyed || !visible || document.hidden) return;
    flash *= 0.9;
    for (let i = 0; i < 8; i++) {
      const p = trail[i];
      trailData[i * 3] = p.x; trailData[i * 3 + 1] = p.y; trailData[i * 3 + 2] = Math.min(1, (now - p.t0) / 2600);
    }
    gl.uniform1f(uT, (now - t0) / 1000);
    gl.uniform1f(uFlash, flash);
    gl.uniform3fv(uTrail, trailData);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf && !destroyed && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    trail[head] = { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, t0: performance.now() };
    head = (head + 1) % 8;
  };
  const onStrike = () => { flash = 1; };
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); });
  io.observe(canvas);
  addEventListener('resize', resize);
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('rainrp:strike', onStrike);
  document.addEventListener('visibilitychange', run);
  resize();
  canvas.classList.add('on');
  run();

  current = () => {
    destroyed = true; cancelAnimationFrame(raf); io.disconnect();
    removeEventListener('resize', resize); removeEventListener('pointermove', onMove); removeEventListener('rainrp:strike', onStrike);
    document.removeEventListener('visibilitychange', run);
    canvas.remove();
  };
}
