/* Port 443: the shared engine. A plain script that needs THREE r149.
   Rendering in HDR, bloom, light shafts, grading, reflections, particles, sound, input and screens. */
'use strict';
{
const T = THREE, K = window.K = { games: [], q: { scale: 1, samples: 4, mirror: .5 } };
const byId = i => document.getElementById(i);
const V3 = K.V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
K.col = c => new T.Color(c).convertSRGBToLinear();
K.clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
K.lerp = (a, b, t) => a + (b - a) * t;
K.damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
K.smooth = (a, b, x) => { x = K.clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
K.rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
K.pick = (r, a) => a[Math.floor(r() * a.length)];
// a smooth curve through [x, y] pairs
K.curve = p => u => {
  if (u <= p[0][0]) return p[0][1];
  const n = p.length - 1; if (u >= p[n][0]) return p[n][1];
  let i = 0; while (u > p[i + 1][0]) i++;
  const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, n)], h = c[0] - b[0], t = (u - b[0]) / h;
  const m0 = i ? (c[1] - a[1]) / (c[0] - a[0]) * h : (c[1] - b[1]), m1 = i < n - 1 ? (d[1] - b[1]) / (d[0] - b[0]) * h : (c[1] - b[1]);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m1;
};

/* ---------- noise texture: r soft clouds, g cells, b fine, a white ---------- */
const noiseTex = () => {
  const n = 256, d = new Uint8Array(n * n * 4), r = K.rng(7), P = new Float32Array(1024), Q = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { P[i] = r() * 6.2832; Q[i] = r(); }
  const h = (x, y, p, s) => (((x % p + p) % p) * 73 + ((y % p + p) % p) * 179 + s * 57) & 1023;
  const per = (x, y, p, s) => {
    const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10);
    const g = (i, j) => { const w = P[h(X + i, Y + j, p, s)]; return Math.cos(w) * (a - i) + Math.sin(w) * (b - j); };
    return K.lerp(K.lerp(g(0, 0), g(1, 0), u), K.lerp(g(0, 1), g(1, 1), u), v);
  };
  const cell = (x, y, p, s) => {
    const X = Math.floor(x), Y = Math.floor(y); let m = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = h(X + i, Y + j, p, s), a = X + i + Q[k] - x, b = Y + j + Q[k * 7 + 3 & 1023] - y; m = Math.min(m, a * a + b * b); }
    return Math.sqrt(m);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, o = (y * n + x) * 4; let f = 0, a = 1, p = 4;
    for (let k = 0; k < 6; k++) { f += per(u * p, v * p, p, k) * a; a *= .52; p *= 2; }
    let b = 0; a = 1; p = 16; for (let k = 0; k < 3; k++) { b += per(u * p, v * p, p, k + 9) * a; a *= .5; p *= 2; }
    d[o] = K.clamp(.5 + f * .62) * 255;
    d[o + 1] = K.clamp(1 - cell(u * 8, v * 8, 8, 3) * .8 - cell(u * 20, v * 20, 20, 5) * .25) * 255;
    d[o + 2] = K.clamp(.5 + b * .7) * 255; d[o + 3] = r() * 255;
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
};

/* ---------- uniforms that every material shares, and the air ---------- */
const U = K.U = {
  uT: { value: 0 }, uSun: { value: V3(0, .2, -1).normalize() }, uSunC: { value: new T.Color(1, .6, .3) },
  uFogA: { value: new T.Color() }, uFogB: { value: new T.Color() }, uFogP: { value: new T.Vector4(0, .01, 0, 1) },
  uN: { value: null }, uMir: { value: null }, uMirM: { value: new T.Matrix4() }, uBe: { value: new T.Vector4() }, uBf: { value: new T.Vector4() }, uFlash: { value: 0 }, uWet: { value: 0 }, uNight: { value: 0 }
};
K.glsl = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
// a road that curves: the world is straight in the data and bent on the way to the screen
const bend = `uniform vec4 uBe,uBf;float kC(float s){return uBe.x*sin(uBe.y*s+uBf.x)+uBe.z*sin(uBe.w*s+uBf.y);}float kD(float s){return uBe.x*uBe.y*cos(uBe.y*s+uBf.x)+uBe.z*uBe.w*cos(uBe.w*s+uBf.y);}
vec4 kB(vec4 w){if(uBf.w>0.){float s=-w.z;w.x+=uBf.w*(kC(s)-kC(uBf.z)-kD(uBf.z)*(s-uBf.z));}return w;}
`;
const air = `uniform vec3 uFogA,uFogB,uSun;uniform vec4 uFogP;
float kFog(vec3 w){vec3 v=w-cameraPosition;float d=length(v),y=v.y/max(d,.001)*uFogP.y,k=abs(y)>1e-5?(1.-exp(-min(d*y,60.)))/y:d;return min(1.-exp(-uFogP.x*exp(-max(cameraPosition.y-uFogP.z,0.)*uFogP.y)*max(k,0.)),uFogP.w);}
vec3 kAir(vec3 c,vec3 w){vec3 v=normalize(w-cameraPosition);float s=max(dot(v,uSun),0.);return mix(c,mix(uFogA,uFogB,s*s*s*.75+pow(s,24.)*.25),kFog(w));}
`;
K.air = air;
const C = T.ShaderChunk;
C.logdepthbuf_pars_vertex = bend + C.logdepthbuf_pars_vertex;
C.fog_pars_vertex = 'varying vec3 vW;';
C.fog_vertex = 'vW=cameraPosition+mvPosition.xyz*mat3(viewMatrix);';
C.fog_pars_fragment = 'varying vec3 vW;' + air;
C.fog_fragment = `
#ifdef K_GLOW
gl_FragColor.rgb*=1.-kFog(vW);
#else
gl_FragColor.rgb=kAir(gl_FragColor.rgb,vW);
#endif`;
{ const t = C.shadowmap_pars_fragment, i = t.indexOf('float getShadow('), j = t.indexOf('vec2 cubeToUV'); C.shadowmap_pars_fragment = t.slice(0, i) + `float getShadow(sampler2D m,vec2 z,float b,float r,vec4 c){c.xyz/=c.w;c.z+=b;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;mat2 q=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=0;i<8;i++){float t=float(i)*2.39996,d=sqrt((float(i)+.5)/8.);s+=step(c.z,unpackRGBAToDepth(texture2D(m,c.xy+q*vec2(cos(t),sin(t))*d*r*1.9/z)));}return s/8.;}
  ` + t.slice(j); }
C.project_vertex = `
vec4 wPos=vec4(transformed,1.);
#ifdef USE_INSTANCING
wPos=instanceMatrix*wPos;
#endif
wPos=kB(modelMatrix*wPos);
vec4 mvPosition=viewMatrix*wPos;
gl_Position=projectionMatrix*mvPosition;`;
// attach the shared uniforms, and optionally change the shader. h: {vp, v, fp, f} are pieces of GLSL
K.attach = (m, key, h = {}, own = {}) => {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own);
    if (h.vp) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + K.glsl + 'uniform float uT;uniform sampler2D uN;\n' + h.vp);
    if (h.v0) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + h.v0);
    if (h.v) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + h.v);
    if (h.fp) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + K.glsl + 'uniform float uT;uniform sampler2D uN;\n' + h.fp);
    if (h.f0) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + h.f0);
    if (h.f) s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + h.f);
    if (h.n) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + h.n);
    if (h.o) s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', '#include <output_fragment>\n' + h.o);
  };
  m.customProgramCacheKey = () => key; m.forceSinglePass = true;
  return m;
};
K.std = (o, key = 'std', h, own) => K.attach(new T.MeshStandardMaterial(o), key, h, own);
K.depth = (key = 'depth', h, own) => K.attach(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), key, h, own);
K.glow = (c, k = 1, o = {}) => { const m = new T.MeshBasicMaterial({ color: K.col(c).multiplyScalar(k), ...o }); if (o.blending) m.defines = { K_GLOW: 1 }; return K.attach(m, 'glow' + !!o.blending); };
K.shader = (vs, fs, own = {}, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: 'uniform float uT;uniform sampler2D uN;' + K.glsl + bend + vs, fragmentShader: 'uniform float uT,uFlash;uniform vec3 uSunC;uniform sampler2D uN;' + K.glsl + air + fs, forceSinglePass: true, ...o });

/* ---------- building shapes from simple parts: one mesh, one material ---------- */
K.rbox = (w, h, d, r = .04) => {
  const g = new T.BoxGeometry(2, 2, 2, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = V3(), q = V3();
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)].map((x, k) => Math.sign(x) * (Math.abs(x) > .9 ? H[k] : H[k] - r)), m = c.map((x, k) => K.clamp(x, -(H[k] - r), H[k] - r));
    v.set(c[0] - m[0], c[1] - m[1], c[2] - m[2]).normalize(); q.set(...m).addScaledVector(v, r); p.setXYZ(i, q.x, q.y, q.z); n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
};
const mt = new T.Matrix4(), eu = new T.Euler(), qt = new T.Quaternion(), sv = V3(), pv = V3();
K.mat = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, out = new T.Matrix4()) => out.compose(pv.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), sv.set(sx, sy, sz));
K.B = class {
  constructor() { this.g = []; }
  // part: geometry, place, colour, [glow, roughness, metal]
  add(g, m, c = '#888', e = 0, ro = .6, me = 0) { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m); this.g.push([g, K.col(c), e, ro, me]); return this; }
  box(w, h, d, x, y, z, c, e, ro, me, rx, ry, rz, r = Math.min(w, h, d) * .12) { return this.add(K.rbox(w, h, d, r), K.mat(x, y, z, rx, ry, rz), c, e, ro, me); }
  cyl(a, b, h, x, y, z, c, e, ro, me, rx, ry, rz, s = 16) { return this.add(new T.CylinderGeometry(a, b, h, s), K.mat(x, y, z, rx, ry, rz), c, e, ro, me); }
  sph(r, x, y, z, c, e, ro, me, sx, sy, sz, s = 18) { return this.add(new T.SphereGeometry(r, s, s * .7 | 0), K.mat(x, y, z, 0, 0, 0, sx || 1, sy || sx || 1, sz || sx || 1), c, e, ro, me); }
  tor(r, t, x, y, z, c, e, ro, me, rx, ry, rz, s = 28) { return this.add(new T.TorusGeometry(r, t, 8, s), K.mat(x, y, z, rx, ry, rz), c, e, ro, me); }
  lathe(p, x, y, z, c, e, ro, me, rx, ry, rz, s = 28) { return this.add(new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), s), K.mat(x, y, z, rx, ry, rz), c, e, ro, me); }
  build() {
    let n = 0; for (const [g] of this.g) n += g.attributes.position.count;
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), m = new Float32Array(n * 3); let o = 0;
    for (const [g, k, e, ro, me] of this.g) {
      p.set(g.attributes.position.array, o * 3); q.set(g.attributes.normal.array, o * 3);
      for (let i = 0; i < g.attributes.position.count; i++, o++) { c.set([k.r, k.g, k.b], o * 3); m.set([e, ro, me], o * 3); }
      g.dispose();
    }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(p, 3)); b.setAttribute('normal', new T.BufferAttribute(q, 3)); b.setAttribute('color', new T.BufferAttribute(c, 3)); b.setAttribute('aM', new T.BufferAttribute(m, 3));
    b.computeBoundingSphere(); return b;
  }
};
const vcH = { vp: 'attribute vec3 aM;varying vec3 vM;', v: 'vM=aM;', fp: 'varying vec3 vM;uniform float uPow;', f: 'roughnessFactor=vM.y;metalnessFactor=vM.z;totalEmissiveRadiance+=diffuseColor.rgb*vM.x*uPow;' };
K.vc = (o = {}, pow = { value: 1 }) => K.std({ vertexColors: true, ...o }, 'vc' + (o.side || 0), vcH, { uPow: pow });
K.inst = (geo, mat, list, colors, shared) => {
  const m = new T.InstancedMesh(geo, mat, Math.max(list.length, 1)); m.count = list.length;
  list.forEach((l, i) => { m.setMatrixAt(i, l); if (colors) m.setColorAt(i, colors[i]); });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  if (shared) { m.frustumCulled = false; return m; }
  // a real bounding sphere, so that far groups are skipped
  const c = V3(), b = new T.Box3(), s = geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere); let k = 0;
  list.forEach(l => { b.expandByPoint(c.setFromMatrixPosition(l)); k = Math.max(k, l.getMaxScaleOnAxis()); });
  if (list.length) { const g = geo.clone(); const sp = b.getBoundingSphere(new T.Sphere()); sp.radius += (s.radius + s.center.length()) * k; g.boundingSphere = sp; g.computeBoundingSphere = () => {}; m.geometry = g; }
  return m;
};

/* ---------- renderer and the picture chain ---------- */
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const post = (fs, u) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;' + fs, depthTest: false, depthWrite: false, toneMapped: false });
const P = K.P = { exp: 1, bloom: .09, rays: 0, rayC: new T.Color(1, .7, .45), vig: .55, grain: .02, ca: .012, blur: 0, sat: 1.08, lift: V3(0, 0, 0), gain: V3(1, 1, 1), gamma: 1, tilt: 0, tiltC: .5, fade: 1, fadeC: new T.Color(0, 0, 0), warp: 0, thr: 1 };
let R, qs, qc, quad, hdr, chain = [], mdown, mup, mray, mfin, rayT, W = 2, H = 2, mirT, mirC = new T.PerspectiveCamera();
const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
const pass = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(qs, qc); };
K.init = cv => {
  R = K.r = new T.WebGLRenderer({ canvas: cv, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; R.debug.checkShaderErrors = location.hash.includes('still'); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.info.autoReset = false;
  U.uN.value = noiseTex();
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  quad = new T.Mesh(g); quad.frustumCulled = false; qs = new T.Scene(); qs.add(quad); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const s = () => ({ value: null }), v = () => ({ value: new T.Vector2() });
  mdown = post(`uniform sampler2D t;uniform vec2 px;uniform float k;
  vec3 g(vec2 o){return min(max(texture2D(t,vUv+o*px).rgb,0.),vec3(60.));}
  void main(){vec3 a=g(vec2(-1,-1)),b=g(vec2(1,-1)),c=g(vec2(-1,1)),d=g(vec2(1,1)),e=g(vec2(-2,-2)),f=g(vec2(0,-2)),h=g(vec2(2,-2)),i=g(vec2(-2,0)),j=g(vec2(0)),l=g(vec2(2,0)),m=g(vec2(-2,2)),n=g(vec2(0,2)),o=g(vec2(2,2));
  vec3 q=(a+b+c+d)*.125+(e+h+m+o)*.03125+(f+i+l+n)*.0625+j*.125;
  if(k>0.){float y=max(q.r,max(q.g,q.b));q*=max(y-k*.6,0.)/max(y,.0001);}gl_FragColor=vec4(q,1.);}`, { t: s(), px: v(), k: { value: 0 } });
  mup = post(`uniform sampler2D t,b;uniform vec2 px;uniform float m;void main(){vec2 p=px;vec3 c=texture2D(t,vUv).rgb*4.;
  c+=(texture2D(t,vUv+vec2(p.x,0)).rgb+texture2D(t,vUv-vec2(p.x,0)).rgb+texture2D(t,vUv+vec2(0,p.y)).rgb+texture2D(t,vUv-vec2(0,p.y)).rgb)*2.;
  c+=texture2D(t,vUv+p).rgb+texture2D(t,vUv-p).rgb+texture2D(t,vUv+vec2(p.x,-p.y)).rgb+texture2D(t,vUv+vec2(-p.x,p.y)).rgb;
  gl_FragColor=vec4(texture2D(b,vUv).rgb+c/16.*m,1.);}`, { t: s(), b: s(), px: v(), m: { value: 1 } });
  mray = post(`uniform sampler2D t;uniform vec2 c;uniform float asp;void main(){vec2 d=(c-vUv)/30.;vec2 p=vUv;vec3 a=vec3(0);float w=1.;
  for(int i=0;i<30;i++){vec2 e=(p-c)*vec2(asp,1.);a+=min(texture2D(t,p).rgb,vec3(12.))*w*smoothstep(.55,.0,length(e));w*=.963;p+=d;}gl_FragColor=vec4(a/30.,1.);}`, { t: s(), c: v(), asp: { value: 1 } });
  mfin = post(`uniform sampler2D t,b,r,d1,d2;uniform float tilt,tiltC,exp_,bloom,rays,vig,grain,ca,blur,sat,gamma,fade,warp,time,asp;uniform vec3 rayC,lift,gain,fadeC;uniform vec2 px;
  float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
  void main(){vec2 uv=vUv,d=uv-.5;float n=hs(gl_FragCoord.xy+fract(time)*61.);
  uv+=warp*vec2(sin(uv.y*31.+time*1.9)+sin(uv.y*13.-time*1.1),cos(uv.x*23.+time*1.6))*.0011;
  vec3 c;float q=ca*dot(d,d);
  if(blur>.002){c=vec3(0);float e=smoothstep(.1,.62,length(d*vec2(asp*.62,1.)))*(1.-.92*smoothstep(.2,.1,abs(d.x*asp*.62))*smoothstep(.02,-.1,d.y));float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<12;i++){float k=(float(i)+g)/12.*blur*e;c+=min(texture2D(t,uv-d*k).rgb,vec3(24.));}c/=12.;}
  else c=vec3(texture2D(t,uv-d*q).r,texture2D(t,uv).g,texture2D(t,uv+d*q).b);
  if(tilt>0.){float f=smoothstep(.13,.52,abs(uv.y-tiltC))*tilt;c=mix(c,mix(texture2D(d1,uv).rgb,texture2D(d2,uv).rgb,smoothstep(.45,1.,f)),smoothstep(0.,.5,f));}
  c=max(c,0.)+texture2D(b,uv).rgb*bloom+texture2D(r,uv).rgb*rayC*rays;
  c*=exp_*mix(1.,1.-smoothstep(.28,.92,length(d*vec2(1.05,.95))),vig);c=aces(c);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=clamp(c*gain+lift*(1.-c),0.,1.);c=pow(c,vec3(gamma));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(n-.5)*grain;gl_FragColor=vec4(mix(c,fadeC,fade),1.);}`,
  { t: s(), b: s(), r: s(), d1: s(), d2: s(), px: v(), asp: { value: 1 }, time: U.uT, rayC: { value: P.rayC }, lift: { value: P.lift }, gain: { value: P.gain }, fadeC: { value: P.fadeC }, ...Object.fromEntries(['exp_', 'bloom', 'rays', 'vig', 'grain', 'ca', 'blur', 'sat', 'gamma', 'fade', 'warp', 'tilt', 'tiltC'].map(k => [k, { value: 0 }])) });
  K.size(); addEventListener('resize', K.size);
};
K.size = () => {
  const d = Math.min(devicePixelRatio || 1, 1.5) * K.q.scale; W = Math.max(2, Math.round(innerWidth * d)); H = Math.max(2, Math.round(innerHeight * d));
  R.setPixelRatio(1); R.setSize(W, H, false);
  [hdr, rayT, mirT, ...chain.flat()].forEach(t => t && t.dispose());
  hdr = rt(W, H, { depthBuffer: true, samples: K.q.samples }); chain = [];
  for (let i = 0, w = W / 2, h = H / 2; i < 6; i++, w /= 2, h /= 2) chain.push([rt(w, h), rt(w, h)]);
  rayT = rt(W / 4, H / 4); mirT = rt(W * K.q.mirror, H * K.q.mirror, { depthBuffer: true, samples: K.q.samples, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); U.uMir.value = mirT.texture;
  K.asp = W / H; if (K.g && K.g.camera) { K.g.camera.aspect = K.asp; K.g.camera.updateProjectionMatrix(); }
};
// the scene as seen from under a flat mirror at height h: wet roads and water use it
const mp = new T.Plane(), mv = V3(), mw = V3(), ml = V3(), mr = new T.Matrix4(), cl = new T.Vector4(), cq = new T.Vector4(), up = V3(0, 1, 0);
const mirror = (sc, cam, h) => {
  const o = V3(0, h, 0), c = V3().setFromMatrixPosition(cam.matrixWorld); mv.subVectors(o, c).reflect(up).negate().add(o);
  mr.extractRotation(cam.matrixWorld); ml.set(0, 0, -1).applyMatrix4(mr).add(c); mw.subVectors(o, ml).reflect(up).negate().add(o);
  mirC.position.copy(mv); mirC.up.set(0, 1, 0).applyMatrix4(mr).reflect(up); mirC.lookAt(mw); mirC.near = cam.near; mirC.far = cam.far; mirC.updateMatrixWorld(); mirC.projectionMatrix.copy(cam.projectionMatrix); mirC.layers.set(0);
  U.uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirC.projectionMatrix).multiply(mirC.matrixWorldInverse);
  mp.setFromNormalAndCoplanarPoint(up, o).applyMatrix4(mirC.matrixWorldInverse); cl.set(mp.normal.x, mp.normal.y, mp.normal.z, mp.constant); const e = mirC.projectionMatrix.elements;
  cq.set((Math.sign(cl.x) + e[8]) / e[0], (Math.sign(cl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cl.multiplyScalar(2 / cl.dot(cq)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1 - .003; e[14] = cl.w;
  const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(mirT); R.clear(); R.render(sc, mirC); R.shadowMap.autoUpdate = sh;
};
const sp = V3(); K.off = { x: 0, y: 0 }; K.offT = { x: 0, y: 0 };
K.draw = () => {
  const g = K.g; if (!g) return; const cam = g.camera, sc = g.scene, o = K.off; R.info.reset(); if (Math.abs(o.x) + Math.abs(o.y) > .0008) cam.setViewOffset(W, H, o.x * W, o.y * H, W, H); else if (cam.view && cam.view.enabled) cam.clearViewOffset(); cam.layers.enable(1); cam.updateMatrixWorld();
  if (g.mirror !== undefined && K.q.mirror) mirror(sc, cam, g.mirror);
  R.setRenderTarget(hdr); R.clear(); R.render(sc, cam);
  mdown.uniforms.k.value = P.thr; let src = hdr, w = W, h = H;
  for (let i = 0; i < 6; i++) { mdown.uniforms.t.value = src.texture; mdown.uniforms.px.value.set(1 / w, 1 / h); pass(mdown, chain[i][0]); mdown.uniforms.k.value = 0; src = chain[i][0]; w = src.width; h = src.height; }
  for (let i = 4, t = chain[5][0]; i >= 0; i--) { mup.uniforms.t.value = t.texture; mup.uniforms.b.value = chain[i][0].texture; mup.uniforms.px.value.set(1 / t.width, 1 / t.height); mup.uniforms.m.value = 1; pass(mup, chain[i][1]); t = chain[i][1]; }
  sp.copy(U.uSun.value).multiplyScalar(1000).add(cam.position).project(cam); const vis = sp.z < 1 ? K.smooth(1.7, .9, Math.max(Math.abs(sp.x), Math.abs(sp.y))) : 0, ry = P.rays * vis;
  if (ry > .001) { mray.uniforms.t.value = chain[2][0].texture; mray.uniforms.c.value.set(sp.x * .5 + .5, sp.y * .5 + .5); mray.uniforms.asp.value = K.asp; pass(mray, rayT); }
  const f = mfin.uniforms; f.t.value = hdr.texture; f.b.value = chain[0][1].texture; f.r.value = rayT.texture; f.d1.value = chain[0][0].texture; f.d2.value = chain[1][0].texture; f.asp.value = K.asp; f.exp_.value = P.exp; f.rays.value = ry > .001 ? ry : 0;
  for (const k of ['bloom', 'vig', 'grain', 'ca', 'blur', 'sat', 'gamma', 'fade', 'warp', 'tilt', 'tiltC']) f[k].value = P[k];
  pass(mfin, null);
};
// Shaders are built side by side in the background, so the page does not freeze.
// The library asks every new program for its inputs and would wait for it. So it first gets the answer "none yet".
// When all programs are ready, the real inputs are filled in.
K.warm = async (sc, cam) => {
  const gl = R.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile') || K.fakeExt; if (!ext) return;
  const gp = gl.getProgramParameter, lk = gl.linkProgram, L = [], mats = new Set(), ck = R.debug.checkShaderErrors, extra = K.warmed ? [] : [mdown, mup, mray, mfin];
  gl.linkProgram = p => { lk.call(gl, p); L.push(p); }; gl.getProgramParameter = (p, k) => k === gl.ACTIVE_UNIFORMS || k === gl.ACTIVE_ATTRIBUTES ? 0 : k === gl.LINK_STATUS ? true : gp.call(gl, p, k); R.debug.checkShaderErrors = false;
  try { cam.layers.enable(1); R.compile(sc, cam); if (extra.length) { const s2 = new T.Scene(); extra.forEach(m => s2.add(new T.Mesh(quad.geometry, m))); R.compile(s2, qc); } } catch (e) {} delete gl.linkProgram; delete gl.getProgramParameter; R.debug.checkShaderErrors = ck;
  for (let i = 0; i < 1500 && L.some(p => gl.isProgram(p) && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)); i++) await new Promise(r => setTimeout(r, 12));
  sc.traverse(o => { if (o.material) [].concat(o.material).forEach(m => mats.add(m)); }); extra.forEach(m => mats.add(m)); const done = new Set();
  for (const m of mats) { const q = R.properties.get(m); if (!q.programs) continue; for (const p of q.programs.values()) if (!done.has(p)) { done.add(p); const u = p.getUniforms(); if (!u.seq.length) { const f = new u.constructor(gl, p.program); u.seq = f.seq; u.map = f.map; } } if (q.currentProgram) q.uniformsList = q.currentProgram.getUniforms().constructor.seqWithValue(q.currentProgram.getUniforms().seq, q.uniforms); }
  K.warmed = 1; if (!(await K.touch(sc, cam))) return L.length;
  return L.length;
};
K.touch = async (sc, cam) => {
  const gl = R.getContext(), t = rt(16, 16, { depthBuffer: true, samples: K.q.samples }), all = [], one = [], seen = new Set(); sc.updateMatrixWorld();
  sc.traverse(o => { if (o.isLight || !o.material) return; all.push([o, o.visible, o.frustumCulled]); const m = o.material, k = m.uuid + (o.isInstancedMesh ? 'i' + !!o.instanceColor : '') + o.receiveShadow + o.castShadow; const k2 = (m.isShaderMaterial ? m.fragmentShader.length + m.vertexShader.length : m.customProgramCacheKey()) + m.type + (o.isInstancedMesh ? 'i' + !!o.instanceColor : '') + o.receiveShadow; if (!seen.has(k2)) { seen.add(k2); one.push(o); } });
  const up = []; sc.traverse(o => { if (!o.material && !o.isLight && !o.visible) { up.push(o); } });
  for (const o of one) { if (K.dropped) break; const v = up.map(u => u.visible); up.forEach(u => { u.visible = true; }); all.forEach(a => { a[1] = a[0].visible; a[0].visible = false; }); o.visible = true; const f = o.frustumCulled, n = o.count, dr = o.geometry.drawRange.count; o.frustumCulled = false; if (o.isInstancedMesh) o.count = Math.max(1, Math.min(n, 4)); o.geometry.setDrawRange(0, 60); const l = cam.layers.mask; cam.layers.enable(1); R.setRenderTarget(t); try { R.render(sc, cam); } catch (e) {} cam.layers.mask = l; o.geometry.setDrawRange(0, dr); if (o.isInstancedMesh) o.count = n; o.frustumCulled = f; all.forEach(a => { a[0].visible = a[1]; }); up.forEach((u, i) => { u.visible = v[i]; }); R.setRenderTarget(null);
    const y = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null; gl.flush(); for (let i = 0; y && i < 200; i++) { await new Promise(r => setTimeout(r, 4)); if (gl.getSyncParameter(y, gl.SYNC_STATUS) === gl.SIGNALED) break; } if (y) gl.deleteSync(y); }
  t.dispose(); return one.length;
};
let pm; K.bake = (sky, sc, extra) => { pm = pm || new T.PMREMGenerator(R); const s = new T.Scene(), m = sky.clone(); m.position.set(0, 0, 0); s.add(m); if (extra) s.add(extra); const z = performance.now(), t = pm.fromScene(s, 0, .1, 9000); K.bk = (K.bk || 0) + performance.now() - z; if (sc.userData.env) sc.userData.env.dispose(); sc.userData.env = t; sc.environment = t.texture; };
K.free = sc => { sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture && !m[k].keep) m[k].dispose(); m.dispose(); }); if (o.isInstancedMesh) o.dispose(); }); if (sc.userData.env) sc.userData.env.dispose(); };

/* ---------- particles: smoke, fire, sparks, rings, glows in one draw ---------- */
K.FX = class {
  constructor(sc, n = 700) {
    this.n = n; this.i = 0; this.p = []; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = ['aP', 'aC', 'aV'].map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    g.instanceCount = 0; g.boundingSphere = new T.Sphere(V3(), 1e6);
    this.m = new T.Mesh(g, K.shader(`attribute vec4 aP,aC,aV;varying vec2 vU;varying vec4 vC;varying float vK,vS;varying vec3 vW;void main(){vU=position.xy;vC=aC;vK=floor(aV.w);vS=fract(aV.w)*9.7;
      vec4 m=viewMatrix*kB(vec4(aP.xyz,1.));vec2 q=position.xy*aP.w;
      if(vK>1.5&&vK<2.5){vec3 v=mat3(viewMatrix)*aV.xyz;vec2 d=v.xy;float l=length(d);d=l>.001?d/l:vec2(1.,0.);q=d*position.y*(aP.w+l*.018)+vec2(-d.y,d.x)*position.x*aP.w;}
      else{float a=aV.x;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;}
      m.xy+=q;vW=cameraPosition+m.xyz*mat3(viewMatrix);gl_Position=projectionMatrix*m;}`,
      `varying vec2 vU;varying vec4 vC;varying float vK,vS;varying vec3 vW;void main(){float r=length(vU),a;
      if(vK<.5){a=smoothstep(1.,.15,r+(.5-texture2D(uN,vU*.16+vS).r)*1.3)*vC.a;gl_FragColor=vec4(kAir(vC.rgb,vW)*a,a);}
      else if(vK<1.5){float n=texture2D(uN,vU*.2+vS+vec2(0.,-uT*.25)).r;a=smoothstep(.95,.1,r+(.5-n)*1.5);gl_FragColor=vec4(vC.rgb*a*(.35+1.9*a*a)*vC.a*(1.-kFog(vW)),a*vC.a*.35);}
      else if(vK<2.5){a=smoothstep(1.,0.,abs(vU.x))*smoothstep(1.,.2,abs(vU.y))*vC.a;gl_FragColor=vec4(vC.rgb*a,0.);}
      else if(vK<3.5){a=(smoothstep(.8,.955,r)*.8+smoothstep(.3,.95,r)*.12)*smoothstep(1.,.965,r)*vC.a;gl_FragColor=vec4(vC.rgb*a,0.);}
      else{a=exp(-r*r*5.)*(1.-smoothstep(.7,1.,r))*vC.a;gl_FragColor=vec4(vC.rgb*a*(1.-kFog(vW)),0.);}}`, {},
      { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation }));
    this.m.frustumCulled = false; this.m.renderOrder = 5; sc.add(this.m);
  }
  // kind: 0 smoke 1 fire 2 spark 3 ring 4 glow
  add(k, x, y, z, o = {}) { const p = { k, x, y, z, vx: 0, vy: 0, vz: 0, s: 1, g: 0, l: 1, t: 0, r: 1, gg: 1, b: 1, a: 1, d: 0, grav: 0, rot: Math.random() * 6, spin: 0, seed: Math.random() * .99, ...o }; if (this.p.length < this.n) this.p.push(p); else { this.p[this.i++ % this.n] = p; } return p; }
  boom(x, y, z, s = 1, c = [1, .5, .18]) {
    const q = Math.random, u = () => q() * 2 - 1;
    this.add(4, x, y, z, { s: s * 5, l: .2, r: c[0] * 4.4, gg: c[1] * 4.4, b: c[2] * 4.4, fade: 1 }); this.add(3, x, y, z, { s: s * .6, g: s * 17, l: .45, r: c[0] * 2, gg: c[1] * 2, b: c[2] * 2 });
    for (let i = 0; i < 9; i++) this.add(1, x + u() * s * .5, y + u() * s * .5, z + u() * s * .5, { vx: u() * s * 5, vy: u() * s * 5 + s * 2, vz: u() * s * 5, s: s * (.7 + q()), g: s * 1.6, l: .4 + q() * .4, r: c[0] * 5, gg: c[1] * 5, b: c[2] * 5, d: 2.5, spin: u() * 2 });
    for (let i = 0; i < 6; i++) this.add(0, x + u() * s * .6, y + u() * s * .6, z + u() * s * .6, { vx: u() * s * 2.4, vy: s * (1.5 + q() * 2), vz: u() * s * 2.4, s: s * .9, g: s * 1.8, l: 1.1 + q(), r: .05, gg: .05, b: .06, a: .55, d: 1.4, spin: u() });
    for (let i = 0; i < 16; i++) { const a = q() * 6.28, b = u(), v = s * (9 + q() * 16); this.add(2, x, y, z, { vx: Math.cos(a) * v, vy: b * v * .7 + s * 5, vz: Math.sin(a) * v, s: .05 * s + .02, l: .5 + q() * .6, r: c[0] * 9, gg: c[1] * 9, b: c[2] * 9, grav: 17, d: .8 }); }
  }
  spark(x, y, z, n = 8, vx = 0, vy = 3, vz = 0, c = [1, .6, .25], v = 6) { const u = () => Math.random() * 2 - 1; for (let i = 0; i < n; i++) this.add(2, x, y, z, { vx: vx + u() * v, vy: vy + Math.random() * v * .8, vz: vz + u() * v, s: .028, l: .25 + Math.random() * .4, r: c[0] * 10, gg: c[1] * 10, b: c[2] * 10, grav: 16, d: .5 }); }
  update(dt) {
    const [A, B, D] = this.a, P = this.p; let n = 0;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.t += dt; if (p.t >= p.l) { P[i] = P[P.length - 1]; P.pop(); continue; }
      const e = Math.exp(-p.d * dt); p.vx *= e; p.vy = p.vy * e - p.grav * dt; p.vz *= e; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt; p.rot += p.spin * dt;
    }
    for (const p of P) {
      const k = p.t / p.l, f = p.k === 0 ? Math.min(k * 6, 1) * (1 - k) : p.k === 4 && !p.fade ? Math.sin(Math.PI * Math.min(k * 1.6, 1) * .5) * (1 - k) : 1 - k * k; const o = n++ * 4;
      A.array[o] = p.x; A.array[o + 1] = p.y; A.array[o + 2] = p.z; A.array[o + 3] = p.s; B.array[o] = p.r; B.array[o + 1] = p.gg; B.array[o + 2] = p.b; B.array[o + 3] = p.a * f;
      if (p.k === 2) { D.array[o] = p.vx; D.array[o + 1] = p.vy; D.array[o + 2] = p.vz; } else D.array[o] = p.rot; D.array[o + 3] = p.k + p.seed;
    }
    this.m.geometry.instanceCount = n; for (const a of this.a) { a.updateRange.count = n * 4; a.needsUpdate = true; }
  }
};
// a soft cone of light
K.beam = (len, r0, r1, c, k = 1, soft = 0) => {
  const g = new T.CylinderGeometry(r1, r0, len, 28, 1, true); g.translate(0, len / 2, 0); g.rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, K.shader('varying vec3 vN,vV,vW;varying float vL;void main(){vec4 w=kB(modelMatrix*vec4(position,1.));vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);vL=uv.y;gl_Position=projectionMatrix*viewMatrix*w;}',
    'varying vec3 vN,vV,vW;varying float vL;uniform vec3 c;uniform float k,so;void main(){float e=pow(abs(dot(normalize(vN),normalize(vV))),2.2);float n=.72+.5*texture2D(uN,vW.xz*.03+uT*.01).r;gl_FragColor=vec4(c*k*e*n*pow(max(1.-vL,0.),1.7)*smoothstep(0.,so+.0001,vL)*(1.-kFog(vW)),0.);}', { c: { value: K.col(c) }, k: { value: k }, so: { value: soft } },
    { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }));
  m.layers.set(1); m.renderOrder = 4; return m;
};
// words drawn on a texture
K.label = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };

/* ---------- sound: everything is made on the spot, no files ---------- */
const A = K.A = { on: true, ctx: null };
A.init = () => {
  if (A.ctx) { A.ctx.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
  try { A.ctx = new X(); } catch (e) { return; } const c = A.ctx; A.out = c.createGain(); A.out.gain.value = A.on ? .8 : 0; const k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; A.out.connect(k); k.connect(c.destination);
  const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; A.nb = b;
  const ir = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate); for (let j = 0; j < 2; j++) { const q = ir.getChannelData(j); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
  A.rev = c.createConvolver(); A.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; A.rev.connect(rg); rg.connect(A.out); A.fx = c.createGain(); A.fx.connect(A.out); A.fx.connect(A.rev); A.mg = c.createGain(); A.mg.gain.value = .5; A.mg.connect(A.out);
};
A.mute = v => { A.on = !v; if (A.ctx) A.out.gain.setTargetAtTime(v ? 0 : .8, A.ctx.currentTime, .05); };
A.tone = (f, len, o = {}) => { const c = A.ctx; if (!c) return; const t = c.currentTime + (o.at || 0), s = c.createOscillator(), g = c.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + (o.att || .005)); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(g); g.connect(o.out || A.fx); s.start(t); s.stop(t + len + .05); };
A.noise = (len, o = {}) => { const c = A.ctx; if (!c) return; const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.nb; s.loop = true; f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len); f.Q.value = o.q || .7; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .3, t + (o.att || .004)); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(f); f.connect(g); g.connect(o.out || A.fx); s.start(t, Math.random()); s.stop(t + len + .05); };
// a sound that keeps going: returns set(volume, pitch)
A.hum = (kind, f = 400) => { const c = A.ctx; if (!c) return Object.assign(() => {}, { stop() {} }); const g = c.createGain(); g.gain.value = 0; g.connect(A.out); const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; q.connect(g); let s = [];
  if (kind === 'engine') s = [1, 1.007, .5].map((m, i) => { const o = c.createOscillator(); o.type = i === 2 ? 'square' : 'sawtooth'; o.frequency.value = 60 * m; o.m = m; o.connect(q); o.start(); return o; });
  else { const o = c.createBufferSource(); o.buffer = A.nb; o.loop = true; o.connect(q); o.start(); s = [o]; }
  const set = (v, p) => { const t = c.currentTime; g.gain.setTargetAtTime(v, t, .06); if (p !== undefined) { if (kind === 'engine') { s.forEach(o => o.frequency.setTargetAtTime(p * o.m, t, .04)); q.frequency.setTargetAtTime(p * 9 + 180, t, .05); } else q.frequency.setTargetAtTime(p, t, .1); } };
  set.stop = () => { g.gain.setTargetAtTime(0, c.currentTime, .1); setTimeout(() => { s.forEach(o => { try { o.stop(); } catch (e) {} }); g.disconnect(); }, 600); }; A.hums = (A.hums || []).concat(set); return set; };
A.quiet = () => { (A.hums || []).forEach(h => h.stop()); A.hums = []; A.stop(); };
const mid = n => 440 * Math.pow(2, (n - 69) / 12);
A.s = {
  pick: n => { const f = mid(76 + [0, 3, 7, 10, 12, 15, 19, 22][Math.min(n, 7)]); A.tone(f, .16, { type: 'triangle', vol: .16 }); A.tone(f * 2, .22, { vol: .07, at: .04 }); },
  boom: (v = 1) => { A.noise(.9, { f: 900, to: 60, vol: .55 * v }); A.tone(95, .55, { to: 28, vol: .6 * v }); A.noise(.12, { f: 5000, type: 'highpass', vol: .14 * v }); },
  hit: (v = 1) => { A.noise(.25, { f: 2600, to: 240, vol: .5 * v }); A.tone(150, .2, { to: 50, type: 'square', vol: .2 * v }); },
  zap: (f = 900) => { A.tone(f, .09, { to: f * .25, type: 'sawtooth', vol: .07 }); A.noise(.05, { f: 6000, type: 'highpass', vol: .05 }); },
  tap: () => A.tone(660, .06, { type: 'triangle', vol: .12 }), good: () => [0, 4, 7, 12].forEach((n, i) => A.tone(mid(72 + n), .3, { type: 'triangle', vol: .14, at: i * .06 })),
  bad: () => [0, -3, -6].forEach((n, i) => A.tone(mid(52 + n), .32, { type: 'sawtooth', vol: .11, at: i * .1 })), woosh: (v = 1) => A.noise(.5, { type: 'bandpass', f: 400, to: 2600, q: 1.2, vol: .3 * v, att: .12 }),
  alarm: () => [0, 1, 2].forEach(i => A.tone(780, .13, { type: 'square', vol: .07, at: i * .2, to: 620 })), ping: () => { A.tone(1180, 1.1, { vol: .2 }); A.tone(1180, 1.4, { vol: .08, at: .35 }); },
  thunder: (v = 1) => { A.noise(2.8, { f: 260, to: 45, vol: .75 * v, att: .03 }); A.noise(.3, { f: 1600, to: 200, vol: .3 * v }); }, door: () => { A.noise(.18, { f: 900, vol: .16 }); A.tone(220, .12, { to: 330, vol: .1 }); },
  ring: () => [0, .09, .18, .27, .8, .89, .98, 1.07].forEach(t => A.tone(1320, .07, { type: 'square', vol: .035, at: t })), step: v => A.noise(.05, { f: 500, vol: .05 * v })
};
// a small step sequencer. d: bpm, root, chords, and patterns of 16 steps
A.play = d => {
  A.stop(); if (!A.ctx) return; const c = A.ctx; A.mus = d; A.heat = 1; let n = 0, t = c.currentTime + .1; const st = 60 / d.bpm / 4;
  const bus = c.createGain(); bus.gain.value = d.vol || .8; bus.connect(A.mg); const dl = c.createDelay(1), fb = c.createGain(); dl.delayTime.value = st * 3; fb.gain.value = .34; dl.connect(fb); fb.connect(dl); dl.connect(bus);
  const note = (f, at, len, type, vol, cut, to, det = 0) => { const o = c.createOscillator(), q = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; q.type = 'lowpass'; q.Q.value = 3; q.frequency.setValueAtTime(cut, at); q.frequency.exponentialRampToValueAtTime(Math.max(to, 60), at + len); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.setTargetAtTime(0, at + len * .6, len * .25); o.connect(q); q.connect(g); o.start(at); o.stop(at + len * 1.8); return g; };
  const hiss = (at, len, f, vol, ty) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.nb; q.type = ty; q.frequency.value = f; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0005, at + len); s.connect(q); q.connect(g); g.connect(bus); s.start(at, Math.random()); s.stop(at + len + .02); return g; };
  const tick = () => { while (t < c.currentTime + .22) {
    const i = n % 16, bar = Math.floor(n / 16), ch = d.chords[bar % d.chords.length], on = p => p && p[i % p.length] !== '.', h = A.heat;
    if (on(d.kick) && h >= 1) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(.75, t); g.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .3); }
    if (on(d.snare) && h >= 1) { hiss(t, .17, 1500, .36, 'bandpass').connect(A.rev); hiss(t, .09, 3800, .16, 'highpass'); }
    if (on(d.hat) && h >= 2) hiss(t, i % 4 === 2 ? .09 : .035, 8500, .1, 'highpass');
    if (on(d.bass)) { const g = note(mid(d.root - 12 + ch[0] + (d.bass[i] === 'o' ? 12 : 0)), t, st * 1.1, 'sawtooth', .3, 260 + h * 260, 120); g.connect(bus); }
    if (d.arp && h >= (d.arpAt || 1) && d.arp[i] !== '.') { const k = +d.arp[i], g = note(mid(d.root + 24 + ch[k % ch.length] + 12 * Math.floor(k / ch.length)), t, st * 1.4, d.wave || 'square', .075, 900 + h * 800, 500); g.connect(bus); g.connect(dl); }
    if (d.pad && i === 0) ch.forEach((m, k) => [-7, 7].forEach(x => { const g = note(mid(d.root + 12 + m), t, st * 15, 'sawtooth', .045, 420, 980, x); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .5); g.gain.setTargetAtTime(0, t + st * 13, .3); g.connect(bus); g.connect(A.rev); }));
    n++; t += st; } };
  tick(); A.tm = setInterval(tick, 60); A.bus = bus;
};
A.stop = () => { clearInterval(A.tm); if (A.bus) { const b = A.bus; b.gain.setTargetAtTime(0, A.ctx.currentTime, .15); setTimeout(() => b.disconnect(), 900); A.bus = null; } };

/* ---------- input: keys, mouse, touch and gamepad ---------- */
const KM = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'a', Enter: 'a', ShiftLeft: 'b', ShiftRight: 'b', KeyE: 'c', KeyQ: 'd' };
K.key = {}; K.hit = {}; K.ptr = { x: 0, y: 0, px: 0, py: 0, down: 0, click: 0, dx: 0, dy: 0 }; K.stick = { x: 0, y: 0 };
addEventListener('keydown', e => { const k = KM[e.code]; if (!k || !K.playing) return; e.preventDefault(); if (!e.repeat) K.hit[k] = 1; K.key[k] = 1; });
addEventListener('keyup', e => { const k = KM[e.code]; if (k) K.key[k] = 0; });
addEventListener('blur', () => { K.key = {}; K.ptr.down = 0; });
K.bindPointer = cv => {
  const at = e => { const p = K.ptr, x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; p.dx += x - p.x; p.dy += y - p.y; p.x = x; p.y = y; p.px = e.clientX; p.py = e.clientY; };
  cv.addEventListener('pointermove', at); cv.addEventListener('pointerdown', e => { const p = K.ptr; p.x = e.clientX / innerWidth * 2 - 1; p.y = 1 - e.clientY / innerHeight * 2; p.px = e.clientX; p.py = e.clientY; p.down = 1; p.click = 1; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  const upf = () => { K.ptr.down = 0; }; cv.addEventListener('pointerup', upf); cv.addEventListener('pointercancel', upf); cv.addEventListener('contextmenu', e => { e.preventDefault(); K.hit.c = 1; });
};
K.axis = () => { const k = K.key; let x = (k.right || 0) - (k.left || 0) + K.stick.x, y = (k.up || 0) - (k.down || 0) + K.stick.y; const p = K.pad; if (p) { if (Math.abs(p.axes[0]) > .14) x += p.axes[0]; if (Math.abs(p.axes[1]) > .14) y -= p.axes[1]; } return { x: K.clamp(x, -1, 1), y: K.clamp(y, -1, 1) }; };
const padB = {}; const pads = () => { try { K.pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean) || null; } catch (e) { K.pad = null; } if (!K.pad) return; [['a', 0], ['c', 1], ['d', 2], ['b', 7], ['b', 5]].forEach(([k, i]) => { const v = K.pad.buttons[i] && K.pad.buttons[i].pressed; if (v && !padB[i]) K.hit[k] = 1; if (v) K.key[k] = 1; else if (padB[i]) K.key[k] = 0; padB[i] = v; }); };

/* ---------- words on the screen ---------- */
const cache = {};
K.txt = (id, v) => { v = String(v); if (cache[id] !== v) { cache[id] = v; const e = byId(id); if (e) e.textContent = v; } };
K.css = (id, k, v) => { const c = id + k; if (cache[c] !== v) { cache[c] = v; const e = byId(id); if (e) e.style.setProperty(k, v); } };
K.hud = h => { for (const k in cache) delete cache[k]; byId('hud').innerHTML = h; };
let sayT; K.say = (t, who = 'Control', ms) => { const e = byId('say'); e.innerHTML = ''; const b = document.createElement('b'); b.textContent = who; e.append(b, ' ' + t); e.className = 'on'; clearTimeout(sayT); sayT = setTimeout(() => { e.className = ''; }, ms || 1700 + t.length * 52); };
K.pop = (t, c = '') => { const e = document.createElement('div'); e.className = 'pop ' + c; e.textContent = t; byId('pops').append(e); setTimeout(() => e.remove(), 1500); while (byId('pops').children.length > 3) byId('pops').firstChild.remove(); };
K.quietText = () => { byId('say').className = ''; byId('pops').innerHTML = ''; };

/* ---------- the loop, with a picture size that follows the speed of the machine ---------- */
// Too slow: a smaller picture. If that did not help, the browser itself is holding back (a battery saver does), so the big picture comes back.
// Fast for a while: try a bigger one again, and wait longer if that did not work
K.shake = 0; let last = 0, fN = 0, fT = 0, good = 0, hold = 4, tried = 99, cap = 0, was = null;
// things that happen a little later, in game time, so that a pause stops them too
K.tm = []; K.later = (s, f) => { K.tm.push([s, f]); };
K.step = dt => { pads(); const g = K.g; if (g) { const d = dt * (K.slow || 1); U.uT.value += d; g.update(d, dt); for (let i = K.tm.length - 1; i >= 0; i--) if ((K.tm[i][0] -= dt) <= 0) { const f = K.tm[i][1]; K.tm.splice(i, 1); f(); } } K.shake = Math.max(0, K.shake - dt * 2.4); K.off.x = K.damp(K.off.x, K.offT.x, 2.6, dt); K.off.y = K.damp(K.off.y, K.offT.y, 2.6, dt); K.hit = {}; const p = K.ptr; p.click = 0; p.dx = p.dy = 0; };
const loop = t => {
  requestAnimationFrame(loop); if (K.hold || K.cover || K.idle || document.hidden) { last = t; return; } const dt = Math.min((t - last) / 1000, .05), raw = t - last; last = t; if (!(raw > 0)) return; K.step(dt); K.draw();
  if (K.skip > 0) K.skip--; else if (raw < 250) { fT += raw; fN++; } if (fN >= 45) { const ms = fT / fN; K.ms = ms; fN = fT = 0; if (K.auto !== false) {
    if (was) { if (ms > was[0] * .88) { cap = ms; K.q.scale = was[1]; K.q.samples = was[2]; K.skip = 12; K.size(); } was = null; }
    else if (cap && ms < cap * .75) cap = 0;
    else if (ms > Math.max(20.5, cap * 1.22) && K.q.scale > .5) { was = [ms, K.q.scale, K.q.samples]; if (K.q.samples > 2 && ms > 32) K.q.samples = 2; K.q.scale = Math.max(.5, K.q.scale - (ms > 30 ? .2 : .1)); if (tried < 5) hold = Math.min(hold * 2, 48); good = 0; tried = 99; K.skip = 12; K.size(); }
    else if (ms < Math.max(17.8, cap * 1.06) && K.q.scale < 1) { tried++; if (++good > hold) { good = 0; tried = 0; K.skip = 12; K.q.scale = Math.min(1, K.q.scale + .1); K.size(); } } else { tried++; good = 0; } } const f = byId('fps'); if (f && !f.hidden) f.textContent = `${Math.round(1000 / ms)} fps, ${W} x ${H}, ${R.info.render.calls} draws, ${Math.round(R.info.render.triangles / 1000)}k triangles, load ${K.took || ''}`; }
};
K.go = () => requestAnimationFrame(t => { last = t; loop(t); });
}
