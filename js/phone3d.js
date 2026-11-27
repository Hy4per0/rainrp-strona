// Hero phone: a real 3D body (rounded slab with bevelled edges, WebGL1, no libraries) whose glass is a texture of the in-game phone
// (screens captured from rainrp_telefon). The loop opens on the apps (first impression = what the phone does), then locks, notifications arrive (buzz), unlock.
// The sides reflect the storm; lightning lights them. Falls back to the plain image stack when WebGL is missing or motion is reduced.
const SCREENS = ['lock0', 'lock1', 'lock2', 'lock3', 'home', 'miasto', 'bank'];
const STORY = [{ i: 4, d: 3.4 }, { i: 5, d: 3.4 }, { i: 6, d: 3.4 }, { i: 0, d: 2.4 }, { i: 1, d: 3, buzz: 1 }, { i: 2, d: 3, buzz: 1 }, { i: 3, d: 3, buzz: 1 }];
const FADE = 0.45;
const W = 0.9375, H = 2, D = 0.11, R = 0.125, B = 0.02; // 810 x 1728 px screen, depth ~ real phone
const FILL = 0.78; // phone height as a share of the canvas height: whole phone in frame, nothing cropped

const VERT = `attribute vec3 aP; attribute vec3 aN; attribute vec2 aUV;
uniform mat4 uM; uniform mat4 uVP; varying vec3 vN; varying vec3 vW; varying vec2 vUV;
void main(){ vec4 w=uM*vec4(aP,1.); vW=w.xyz; vN=(uM*vec4(aN,0.)).xyz; vUV=aUV; gl_Position=uVP*w; }`;
const FRAG = `precision mediump float;
uniform float uMode; uniform float uMix; uniform float uFlash; uniform float uCam; uniform sampler2D uA; uniform sampler2D uB; uniform vec3 uBody;
varying vec3 vN; varying vec3 vW; varying vec2 vUV;
vec3 env(vec3 r){
  float h=r.y*.5+.5; vec3 c=mix(vec3(.02,.04,.09),vec3(.12,.2,.34),h);
  c+=vec3(1.,.27,.75)*smoothstep(.9,.985,dot(r,normalize(vec3(.6,.3,.55))))*1.3;
  c+=vec3(.5,.85,1.)*smoothstep(.88,.98,dot(r,normalize(vec3(-.7,.5,.45))))*1.1;
  c+=vec3(.55,.75,1.)*uFlash*(.4+.6*h);
  return c;
}
void main(){
  vec3 N=normalize(vN); vec3 V=normalize(vec3(0.,0.,uCam)-vW); vec3 Rf=reflect(-V,N);
  if(uMode<.5){ float f=pow(1.-max(dot(N,V),0.),2.2); vec3 c=vec3(.1,.13,.2)*.7+env(Rf)*(.3+.7*f); gl_FragColor=vec4(c,1.); return; }
  if(uMode<1.5){ gl_FragColor=vec4(vec3(.05,.07,.1)+env(Rf)*.25,1.); return; }
  vec2 q=abs((vUV-.5)*uBody.xy)-(uBody.xy*.5-uBody.z); if(length(max(q,0.))>uBody.z) discard; // screenshots have square corners; clip to the body
  vec4 t=mix(texture2D(uA,vUV),texture2D(uB,vUV),uMix);
  if(t.a<.01) discard;
  vec3 c=t.rgb+env(Rf)*.1*t.a;
  gl_FragColor=vec4(c*t.a,t.a);
}`;

// --- tiny column-major mat4 helpers
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const ident = () => Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
const trans = (x, y, z) => { const m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
const scale = (s) => { const m = ident(); m[0] = m[5] = m[10] = s; return m; };
const rotX = (a) => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
const rotY = (a) => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
const rotZ = (a) => { const m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = (2 * f * n) / (n - f); return m; };

function buildMesh() {
  const out = []; // pos(3) normal(3) uv(2)
  const v = (p, n, uv = [0, 0]) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1]);
  const ring = [];
  for (const [cx, cy, a0] of [[W / 2 - R, H / 2 - R, 0], [-(W / 2 - R), H / 2 - R, 90], [-(W / 2 - R), -(H / 2 - R), 180], [W / 2 - R, -(H / 2 - R), 270]]) {
    for (let k = 0; k <= 10; k++) { const a = ((a0 + (k / 10) * 90) * Math.PI) / 180; ring.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, nx: Math.cos(a), ny: Math.sin(a) }); }
  }
  const rows = (p) => [[B, D / 2, [0.6, 0.8]], [0, D / 2 - B, [1, 0]], [0, -D / 2 + B, [1, 0]], [B, -D / 2, [0.6, -0.8]]].map(([o, z, nn]) => [[p.x - p.nx * o, p.y - p.ny * o, z], [p.nx * nn[0], p.ny * nn[0], nn[1]]]);
  for (let i = 0; i < ring.length; i++) {
    const a = rows(ring[i]), b = rows(ring[(i + 1) % ring.length]);
    for (let r = 0; r < 3; r++) { for (const [p, q] of [[a[r], 0], [a[r + 1], 0], [b[r], 0], [b[r], 0], [a[r + 1], 0], [b[r + 1], 0]]) v(p[0], p[1]); }
  }
  const sideCount = out.length / 8;
  for (let i = 0; i < ring.length; i++) { // back plate
    const p = ring[i], q = ring[(i + 1) % ring.length];
    v([0, 0, -D / 2], [0, 0, -1]); v([p.x - p.nx * B, p.y - p.ny * B, -D / 2], [0, 0, -1]); v([q.x - q.nx * B, q.y - q.ny * B, -D / 2], [0, 0, -1]);
  }
  const backCount = out.length / 8 - sideCount;
  const z = D / 2 + 0.002; // front glass: the screen image, drawn just above the body
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) v([x * W / 2, y * H / 2, z], [0, 0, 1], [(x + 1) / 2, (y + 1) / 2]);
  return { data: new Float32Array(out), sideCount, backCount };
}

let current = null;

export function initPhone() {
  if (current) { current(); current = null; }
  const art = document.querySelector('.hero-art');
  const first = art && art.querySelector('img');
  if (!first || matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth < 900) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'phone3d';
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG), prog = gl.createProgram();
  if (!vs || !fs) return;
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const mesh = buildMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  for (const [name, size, off] of [['aP', 3, 0], ['aN', 3, 12], ['aUV', 2, 24]]) { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 32, off); }
  const U = (n) => gl.getUniformLocation(prog, n);
  const uM = U('uM'), uVP = U('uVP'), uMode = U('uMode'), uMix = U('uMix'), uFlash = U('uFlash'), uCam = U('uCam');
  gl.uniform1i(U('uA'), 0); gl.uniform1i(U('uB'), 1); gl.uniform3f(U('uBody'), W, H, R);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  art.append(canvas);

  const base = first.src.replace(/[^/]*$/, '');
  const tex = SCREENS.map(() => null);
  SCREENS.forEach((n, i) => {
    const img = new Image();
    img.onload = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      tex[i] = t;
    };
    img.src = `${base}${n}.webp`;
  });

  const FOV = (26 * Math.PI) / 180;
  const total = STORY.reduce((s, x) => s + x.d, 0);
  let raf = 0, visible = true, destroyed = false, shown = false, flash = 0, lastStep = -1, buzzAt = -9;
  const t0 = performance.now();
  const spring = { x: 0, y: 0, vx: 0, vy: 0 };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect();
    canvas.width = Math.max(2, Math.round(r.width * dpr)); canvas.height = Math.max(2, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function frame(now) {
    raf = 0;
    if (destroyed || !visible || document.hidden) return;
    const t = (now - t0) / 1000, lt0 = t % total;
    let acc = 0, s = 0;
    while (s < STORY.length - 1 && lt0 >= acc + STORY[s].d) acc += STORY[s++].d;
    const lt = lt0 - acc, step = STORY[s], next = STORY[(s + 1) % STORY.length];
    const m = lt > step.d - FADE ? (lt - (step.d - FADE)) / FADE : 0;
    if (s !== lastStep) { lastStep = s; if (step.buzz) buzzAt = t; }
    const a = tex[step.i] || tex[0], b = tex[next.i] || a;
    if (!a) { raf = requestAnimationFrame(frame); return; }

    const tx = parseFloat(art.style.getPropertyValue('--px')) || 0, ty = parseFloat(art.style.getPropertyValue('--py')) || 0;
    spring.vx += (tx - spring.x) * 0.08; spring.vy += (ty - spring.y) * 0.08; spring.vx *= 0.8; spring.vy *= 0.8; spring.x += spring.vx; spring.y += spring.vy;
    flash *= 0.9;
    const buzz = Math.sin((t - buzzAt) * 70) * Math.exp(-(t - buzzAt) * 8) * 0.035;
    const p = Math.min(1, Math.max(0, scrollY / 560)), pe = 1 - (1 - p) * (1 - p);
    const asp = canvas.width / canvas.height, dist = H / 2 / FILL / Math.tan(FOV / 2);
    const model = [
      trans(buzz * 0.6 - pe * 0.08, pe * 0.35, 0),
      rotY(-0.22 + spring.x * 0.4 + Math.sin(t * 0.4) * 0.05 + pe * 0.25),
      rotX(spring.y * 0.14 + Math.sin(t * 0.31) * 0.025),
      rotZ(0.05 + buzz),
      scale(1 + pe * 0.3),
    ].reduce((x, y) => mul(x, y));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uM, false, model);
    gl.uniformMatrix4fv(uVP, false, mul(persp(FOV, asp, 0.1, 20), trans(0, 0, -dist)));
    gl.uniform1f(uCam, dist); gl.uniform1f(uFlash, flash); gl.uniform1f(uMix, m * m * (3 - 2 * m));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b);
    gl.uniform1f(uMode, 0); gl.drawArrays(gl.TRIANGLES, 0, mesh.sideCount);
    gl.uniform1f(uMode, 1); gl.drawArrays(gl.TRIANGLES, mesh.sideCount, mesh.backCount);
    gl.uniform1f(uMode, 2); gl.drawArrays(gl.TRIANGLES, mesh.sideCount + mesh.backCount, 6);
    if (!shown) { shown = true; art.classList.add('gl-on'); }
    raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf && !destroyed && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  const onStrike = () => { flash = 1; };
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); });
  io.observe(canvas);
  addEventListener('resize', resize);
  addEventListener('rainrp:strike', onStrike);
  document.addEventListener('visibilitychange', run);
  resize();
  run();

  current = () => {
    destroyed = true; cancelAnimationFrame(raf); io.disconnect();
    removeEventListener('resize', resize); removeEventListener('rainrp:strike', onStrike);
    document.removeEventListener('visibilitychange', run);
    art.classList.remove('gl-on'); canvas.remove();
  };
}
