/* Port 443: the city. Sky, sea, towers with rooms behind the windows, signs, palms, cars and rain. All of it is made from code. */
'use strict';
{
const T = THREE, U = K.U, V3 = K.V3;
Object.assign(U, { uSkyH: { value: new T.Color() }, uSkyM: { value: new T.Color() }, uSkyZ: { value: new T.Color() } });

/* ---------- sky ---------- */
K.sky = o => {
  const u = { gnd: { value: new T.Color() }, cA: { value: new T.Color() }, cB: { value: new T.Color() }, p: { value: new T.Vector4(.9996, .5, 0, 1) }, fd: { value: V3(0, .3, -1) }, moon: { value: new T.Vector4(0, 1, 0, 0) }, sd: { value: V3(0, 0, -1) }, rot: { value: 0 } };
  const m = new T.Mesh(new T.SphereGeometry(1, 24, 16), K.shader('varying vec3 vD;uniform float rot;void main(){vD=position;float a=cos(rot),b=sin(rot);vec3 q=vec3(a*position.x+b*position.z,position.y,a*position.z-b*position.x);vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*q*100.,1.);gl_Position=p.xyww;}', `
  varying vec3 vD;uniform vec3 uSkyH,uSkyM,uSkyZ,gnd,cA,cB,fd;uniform vec4 p,moon;uniform vec3 sd;
  void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uSkyH,uSkyM,smoothstep(-.02,.2,y));c=mix(c,uSkyZ,smoothstep(.08,.55,y));c=mix(c,gnd,smoothstep(0.,-.12,y));
  float s=max(dot(d,sd),0.);float up=smoothstep(-.06,.02,y);
  if(p.z>0.){vec2 g=vec2(atan(d.z,d.x)*60.,asin(clamp(y,-1.,1.))*90.);vec2 i=floor(g),f=fract(g)-.5;float h=h21(i);vec2 o=vec2(h21(i+7.),h21(i+13.))-.5;c+=p.z*step(.93,h)*smoothstep(.13,.0,length(f-o*.6))*(1.2+.8*sin(uT*2.+h*90.))*smoothstep(.04,.4,y)*(h-.9)*14.;}
  if(moon.w>0.){float q=dot(d,normalize(moon.xyz));c+=vec3(.8,.9,1.)*(smoothstep(.9994,.99965,q)*(3.+2.*texture2D(uN,d.xy*3.).r)+pow(max(q,0.),260.)*.5+pow(max(q,0.),14.)*.05)*moon.w;}
  vec3 cl=c;if(y>.004){vec2 q=d.xz/(y+.11);float t=uT*.0011*p.w;float a=texture2D(uN,q*.043+t).r,b=texture2D(uN,q*.13-t*.6).g,e=texture2D(uN,q*.37+t).b;float n=a*.72+b*.24+e*.12;float den=smoothstep(1.-p.y*.62,1.06-p.y*.32,n);
    float a2=texture2D(uN,(q-normalize(sd.xz+1e-4)*.55)*.043+t).r;float lit=clamp((a-a2)*3.2+.52-den*.25,0.,1.);vec3 k=mix(cB,cA,lit);k+=uSunC*pow(s,5.)*(1.-den)*1.6;
    float fl=uFlash*pow(max(dot(d,normalize(fd)),0.),5.);k+=vec3(.5,.66,1.)*fl*(.5+3.6*b*b+2.*a*a);den*=smoothstep(.004,.16,y);cl=mix(c,k,den);}
  c=cl+uFlash*vec3(.05,.06,.1);
  c+=uSunC*(pow(s,3.)*.07+pow(s,24.)*.24+pow(s,420.)*1.3)*up;c+=uSunC*smoothstep(p.x,p.x+.00016,s)*26.*smoothstep(-.012,.004,y);
  gl_FragColor=vec4(c,1.);}`, u, { side: T.BackSide, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = -10;
  // looks: colours of one time of day. set(a, b, t) goes from one to another
  const L = new T.Color(), v4 = new T.Vector4();
  m.set = (a, b = a, t = 0) => {
    const g = (k, out, w = 1) => { const x = a[k] || ['#000', 0], y = b[k] || ['#000', 0]; out.copy(K.col(x[0])).multiplyScalar(x[1]); L.copy(K.col(y[0])).multiplyScalar(y[1]); out.lerp(L, t); };
    g('hor', U.uSkyH.value); g('mid', U.uSkyM.value); g('zen', U.uSkyZ.value); g('gnd', u.gnd.value); g('cA', u.cA.value); g('cB', u.cB.value); g('sun', U.uSunC.value); g('fogA', U.uFogA.value); g('fogB', U.uFogB.value);
    u.p.value.fromArray(a.p).lerp(v4.fromArray(b.p), t); U.uFogP.value.fromArray(a.fog).lerp(v4.fromArray(b.fog), t); u.moon.value.fromArray(a.moon || [0, 1, 0, 0]).lerp(v4.fromArray(b.moon || [0, 1, 0, 0]), t);
    u.sd.value.fromArray(a.dir).lerp(V3().fromArray(b.dir), t).normalize(); m.turn(u.rot.value); U.uNight.value = K.lerp(a.night || 0, b.night || 0, t); return m;
  };
  m.turn = r => { u.rot.value = r; const d = u.sd.value, x = Math.cos(r), y = Math.sin(r); U.uSun.value.set(x * d.x + y * d.z, d.y, x * d.z - y * d.x); };
  m.u = u; if (o) m.set(o); return m;
};

/* ---------- sea: waves, glitter, foam and a mirror of the scene ---------- */
K.sea = (o = {}) => {
  const u = { deep: { value: K.col(o.deep || '#0b3a4a') }, sss: { value: K.col(o.sss || '#2aa7a0') }, amp: { value: o.amp || 0 }, mir: { value: o.mir || 0 }, shore: { value: o.shore || new T.Vector4(0, 0, 0, 0) }, chop: { value: o.chop || 1 }, lp: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -999, 0, 0)) }, lc: { value: [0, 1, 2, 3].map(() => new T.Color(0, 0, 0)) } };
  const G = `uniform float amp;vec3 gw(vec2 p,vec2 d,float L,float a,float s,float t,inout vec3 n,inout float j){float k=6.2832/L,w=k*dot(d,p)-sqrt(9.8*k)*t,c=cos(w),z=sin(w);n-=vec3(d.x*k*a*c,s*k*a*z,d.y*k*a*c);j+=s*k*a*z;return vec3(d.x*s*a*c,a*z,d.y*s*a*c);}
  vec3 sea(vec2 p,float t,out vec3 n,out float j){n=vec3(0,1,0);j=0.;vec3 o=vec3(0);if(amp<=0.)return o;
  o+=gw(p,normalize(vec2(.25,1.)),92.,2.1*amp,.75,t,n,j);o+=gw(p,normalize(vec2(-.5,1.)),57.,1.25*amp,.8,t,n,j);o+=gw(p,normalize(vec2(.75,.8)),31.,.62*amp,.9,t,n,j);o+=gw(p,normalize(vec2(-.2,1.)),19.,.36*amp,.9,t,n,j);o+=gw(p,normalize(vec2(.9,.3)),11.,.17*amp,.9,t,n,j);return o;}`;
  const m = new T.Mesh(o.geo, K.shader(G + 'varying vec3 vW,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec3 n;float j;w.xyz+=sea(w.xz,uT,n,j);w=kB(w);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', G + `
  varying vec3 vW,vP;uniform vec3 deep,sss,uSkyH,uSkyM,uSkyZ;uniform vec4 shore;uniform float mir,chop,uNight;uniform sampler2D uMir;uniform mat4 uMirM;uniform vec4 lp[4];uniform vec3 lc[4];
  void main(){vec3 n;float j;sea(vP.xz,uT,n,j);vec3 V=cameraPosition-vW;float D=length(V);V/=D;vec2 p=vP.xz;
  vec4 a=texture2D(uN,p*.021+uT*vec2(.007,.011)),b=texture2D(uN,p*.067-uT*vec2(.013,.006)),e=texture2D(uN,p*.23+uT*vec2(-.02,.03));float fd=1./(1.+D*.004);
  n.xz+=((a.rb-.5)*.5+(b.br-.5)*.42*fd+(e.rb-.5)*.34*fd*fd)*chop;n=normalize(n);
  float f=.02+.98*pow(1.-max(dot(n,V),0.),5.);vec3 r=reflect(-V,n);r.y=abs(r.y);vec3 sk=mix(uSkyH,uSkyM,smoothstep(-.02,.2,r.y));sk=mix(sk,uSkyZ,smoothstep(.1,.72,r.y));sk+=uFlash*vec3(.35,.42,.6);
  if(mir>0.){vec4 q=uMirM*vec4(vW.x,vP.y,vW.z,1.);vec2 s=q.xy/q.w+n.xz*vec2(.055,.16)*min(1.,24./D+.35);vec3 z=vec3(0);for(int i=0;i<3;i++)z+=textureLod(uMir,s+vec2(0.,(float(i)-1.)*.012),1.4).rgb;sk=mix(sk,z/3.,mir);f=max(f,.16);}
  float cr=max(vW.y-vP.y,0.);vec3 c=deep*(.35+.65*max(n.y,0.))+sss*(.05*cr*cr/max(amp,.3)+pow(max(dot(-V,uSun),0.),4.)*.25*cr)*(1.-uNight*.8);
  c=mix(c,sk,f);float s=max(dot(r,uSun),0.);c+=uSunC*(pow(s,900.)*9.+pow(s,150.)*1.6+pow(s,18.)*.07)*smoothstep(-.02,.05,uSun.y);
  for(int i=0;i<4;i++){vec3 L=lp[i].xyz-vW;float q=dot(L,L);L=normalize(L);c+=lc[i]*(pow(max(dot(r,L),0.),70.)*22.+.35*max(dot(n,L),0.))*lp[i].w/(q*.0016+1.);}
  float fo=smoothstep(.34,.75,j+e.g*.35)*smoothstep(.3,.75,b.g+.1);
  if(shore.w>0.){float q=dot(vP.xz,shore.xy)-shore.z;float k=q/shore.w;float w=sin(k*9.-uT*.55+a.r*5.);fo+=(1.-smoothstep(0.,1.,k))*smoothstep(.55,.95,w*.5+.5)*smoothstep(.35,.7,b.g)*.9;fo+=(1.-smoothstep(.0,.10,k+(b.r-.5)*.1))*.85;c=mix(c,sss*.75+uSkyM*.25,(1.-smoothstep(0.,1.4,k))*.5);}
  c=mix(c,(uSkyM*.75+uSkyZ*.5+uSunC*.35*max(uSun.y+.25,0.)+uFlash*vec3(.6,.7,.9))*.85,clamp(fo,0.,1.)*.8);
  gl_FragColor=vec4(kAir(c,vW),1.);}`, u, {}));
  m.u = u; m.layers.set(1); m.frustumCulled = false;
  // the same height on the CPU, for boats and cameras
  m.h = (x, z, t = U.uT.value) => { const w = (dx, dz, L, a) => { const n = Math.hypot(dx, dz), k = 6.2832 / L; return a * u.amp.value * Math.sin(k * (dx * x + dz * z) / n - Math.sqrt(9.8 * k) * t); }; return w(.25, 1, 92, 2.1) + w(-.5, 1, 57, 1.25) + w(.75, .8, 31, .62) + w(-.2, 1, 19, .36); };
  return m;
};

/* ---------- towers: one box each. The windows, rooms, frames and roofs come from the shader ---------- */
const TV = `attribute vec4 aB;flat varying vec4 vB;varying vec3 vL,vVd;flat varying vec3 vNo;`;
const TF = `flat varying vec4 vB;varying vec3 vL,vVd;flat varying vec3 vNo;uniform float uNight,uST[16];
vec3 room(vec2 f,vec3 r,vec2 cl,float h,float h2){vec3 z=vec3(cl,4.6),p=vec3(f*cl,0.);r+=vec3(1e-4);vec3 t=(step(0.,r)*z-p)/r;float k=min(t.x,min(t.y,t.z));vec3 q=(p+r*k)/z;vec3 c;
if(k==t.z){c=mix(vec3(.62,.56,.48),vec3(.5,.55,.6),step(.5,h2));float s=step(.12,q.x)*step(q.x,.12+.5*h)*step(q.y,.18+.32*h2);c*=1.-s*.72;float w=step(.62,q.x)*step(q.x,.9)*step(.42,q.y)*step(q.y,.74);c=mix(c,vec3(.9,.45+.4*h,.3+.5*h2)*.7,w);}
else if(k==t.y)c=r.y>0.?vec3(.8)+step(abs(fract(q.x*2.)-.5),.16)*step(abs(q.z-.45),.3)*3.2:vec3(.26,.2,.16);else c=vec3(.52,.48,.44)*(.8+.2*step(.5,fract(q.z*3.)));
vec3 l=q-vec3(.5,.93,.42);return c*(.28+.95/(1.+dot(l,l)*3.2));}`;
const TB = `{vec3 an=abs(vNo);vec3 rd=normalize(vVd);float st=vB.x,sd=vB.z;int isl=int(vB.w+.5);float state=isl>0?uST[isl]:0.;
if(an.y<.5&&st<8.5){vec3 tg=vec3(vNo.z,0.,-vNo.x);vec2 uv=vec2(dot(vL,tg),vL.y);vec3 r=vec3(dot(rd,tg),rd.y,max(-dot(rd,vNo),.03));
vec2 cl=st<.5?vec2(3.,3.5):st<1.5?vec2(1.7,3.7):st<2.5?vec2(4.4,3.5):vec2(2.5,3.3);vec2 g=uv/cl;g.x+=.5;vec2 id=floor(g),f=fract(g),fw=fwidth(g);float fr=smoothstep(.4,1.2,max(fw.x,fw.y));
vec2 lo=st<.5?vec2(.16,.24):st<1.5?vec2(.035,.13):st<2.5?vec2(.0,.34):vec2(.22,.2),hi=vec2(1.-lo.x,st<.5?.86:st<1.5?.985:st<2.5?.86:.84);
vec2 a=smoothstep(lo-fw*.6,lo+fw*.6,f)*(1.-smoothstep(hi-fw*.6,hi+fw*.6,f));if(st>1.5&&st<2.5)a.x=1.;float win=mix(a.x*a.y,(hi.x-lo.x)*(hi.y-lo.y),fr);
float n2=st<1.5&&st>.5?3.:2.;vec2 ri=vec2(floor(id.x/n2),id.y);float h=h21(ri+sd*17.3),h2=h21(ri*1.7+sd*31.+4.),hf=h21(vec2(id.y,sd*7.));float on=step(1.-vB.y*(.45+1.1*hf),h);
float fl=step(.985,h2)*step(.4,sin(uT*9.+h*60.));vec3 lc=mix(vec3(1.,.56,.24),vec3(1.,.8,.56),h2);lc=mix(lc,vec3(.5,.74,1.),step(.86,h2));lc=mix(lc,vec3(1.,.3,.62),step(.975,fract(h2*7.)));
vec3 rm=fr<.96?room(vec2((mod(id.x,n2)+f.x)/n2,(f.y-.02)),r,vec2(cl.x*n2,cl.y),h,h2):vec3(.42);rm=mix(rm,vec3(.42),fr);float cu=step(.55,fract(h*13.))*step(f.y,1.)*step(fract(h2*5.)*.7+.25,f.y)*step(st,.9);rm=mix(rm,vec3(.5,.42,.36),cu*(1.-fr));
float dm=.32+.95*fract(h*37.);vec3 em=rm*lc*on*dm*(1.-fl*.6);
float base=step(st,3.5)*step(.02,vB.y)*smoothstep(4.62,4.58,vL.y);vec3 sc=vec3(0.);float aw=0.,ns=0.,so=0.;vec2 q=vec2(uv.x/5.2,vL.y/4.6),qf=fract(q);if(base>0.){float sh=h11(floor(q.x)+sd*91.);so=step(.16,sh);float t5=floor(sh*6.);sc=t5<1.?vec3(.85,.16,.3):t5<2.?vec3(.05,.42,.45):t5<3.?vec3(.9,.45,.12):t5<4.?vec3(.12,.2,.5):t5<5.?vec3(.62,.12,.42):vec3(.08,.36,.22);
aw=step(.7,qf.y)*step(qf.y,.9)*step(.03,qf.x)*step(qf.x,.97);ns=step(.7,qf.y)*step(qf.y,.722)*step(.03,qf.x)*step(qf.x,.97);float gl=step(.05,qf.x)*step(qf.x,.95)*step(.09,qf.y)*step(qf.y,.68)*step(.03,abs(qf.x-.5));win=mix(win,gl,base);rm=mix(rm,room(vec2(qf.x,qf.y),r,vec2(5.2,4.6),sh,fract(sh*9.)),base);em=mix(em,rm*rm*mix(vec3(1.,.8,.55),sc*2.,.3)*mix(1.15,3.4,uNight)*so,base);cu*=1.-base;}
if(state>0.){float w=fract(state),k=floor(state);float fa=smoothstep(0.,.12,w*1.12-length(vL.xz)*.002-vL.y*.004-h*.1);if(k<1.5)em=mix(em,(rm+.25)*vec3(1.,.05,.03)*(.45+.75*step(.35,h))*(.65+.35*sin(uT*5.+h*20.)),fa);else if(k<2.5)em*=1.-fa*.97;else em=mix(em,rm*vec3(.35,1.,.75)*on*dm*1.3,fa*.75);}
vec3 wall=diffuseColor.rgb;float ng=texture2D(uN,uv*.03+sd).r;wall*=.78+.42*ng;float led=smoothstep(.0,.03,f.y)*(1.-smoothstep(.05,.09,f.y));wall*=1.-.35*led*(1.-fr);if(st<.5)wall*=.86+.14*step(.08,f.x);
diffuseColor.rgb=mix(wall,vec3(.055,.065,.08),win);float strp=step(.5,fract(uv.x*1.15));diffuseColor.rgb=mix(diffuseColor.rgb,mix(sc*.55,vec3(.62,.58,.52),strp),aw*base);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.095,.09)*(.7+.6*ng),base*(1.-aw)*(1.-win));roughnessFactor=mix(.82,.09,win);metalnessFactor=mix(0.,.9,win*step(.5,st)*step(st,1.5)+win*.35);
float nw=1.-win;totalEmissiveRadiance+=em*win*mix(.55,2.1,uNight);
totalEmissiveRadiance+=(sc*1.6+.1)*ns*base*so*mix(.6,5.,uNight)*(state>1.99&&state<3.?.03:1.);
if(uNight>0.){vec3 g=mix(vec3(1.,.42,.62),vec3(.35,.6,1.),smoothstep(.35,.65,texture2D(uN,vW.xz*.0021+sd*.0).r));g=mix(g,vec3(1.,.62,.3),exp(-vL.y*.12));totalEmissiveRadiance+=mix(wall,diffuseColor.rgb,base)*g*uNight*nw*(.34*exp(-vL.y*.055)+.028)*(state>1.99&&state<3.?.25:1.);}
}else if(st<8.5){float n=texture2D(uN,vL.xz*.08).r;diffuseColor.rgb=vec3(.07,.07,.075)*(.6+.8*n);roughnessFactor=.9;metalnessFactor=0.;}
else{totalEmissiveRadiance+=diffuseColor.rgb*vB.y*(st>9.5?step(.5,fract(uT*.7+sd)):1.);}}`;
K.towerMat = (own = {}) => K.std({ color: '#fff' }, 'tower', { vp: TV, v: `vec3 iS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vL=position*iS;vNo=normal;vB=aB;vVd=(wPos.xyz-cameraPosition)*mat3(instanceMatrix[0].xyz/iS.x,instanceMatrix[1].xyz/iS.y,instanceMatrix[2].xyz/iS.z);`, fp: TF, f: TB }, { uST: { value: new Array(16).fill(0) }, ...own });
// list: {x,y,z,w,h,d,ry,c,st,lit,isl}. st 0 concrete, 1 glass, 2 ribbon windows, 3 small flats, 9 plain, 10 blinking lamp
K.towers = (list, mat) => {
  const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); const m = K.inst(g, mat, list.map(b => K.mat(b.x, b.y || 0, b.z, 0, b.ry || 0, 0, b.w, b.h, b.d)), list.map(b => K.col(b.c || '#8a8f98')));
  const a = new Float32Array(list.length * 4); list.forEach((b, i) => a.set([b.st || 0, b.lit === undefined ? .45 : b.lit, b.seed === undefined ? (i * .6180339 % 1) : b.seed, b.isl || 0], i * 4));
  m.geometry.setAttribute('aB', new T.InstancedBufferAttribute(a, 4)); return m;
};
// one tower as several boxes: a base, steps, a roof with machines, a mast
K.tower = (r, x, z, w, d, h, o = {}) => {
  const L = [], c = o.c || K.pick(r, ['#9aa3ad', '#7d8794', '#b7ab9c', '#6e7480', '#a89a94', '#8d97a8']), st = o.st === undefined ? K.pick(r, [0, 1, 1, 2, 3]) : o.st, lit = o.lit === undefined ? .25 + r() * .5 : o.lit, ry = o.ry || 0, isl = o.isl, seed = r(), y0 = o.y || 0;
  const put = (dx, y, dz, a, b, e, s = st, cc = c, l = lit) => L.push({ x: x + dx * Math.cos(ry) + dz * Math.sin(ry), y: y0 + y, z: z - dx * Math.sin(ry) + dz * Math.cos(ry), w: a, h: b, d: e, ry, c: cc, st: s, lit: l, isl, seed });
  let W = w, D = d, y = 0, n = h > 70 ? 2 + (r() * 2 | 0) : h > 34 ? 1 + (r() * 2 | 0) : 1;
  for (let i = 0; i < n; i++) { const q = i === n - 1 ? h - y : (h - y) * (.45 + r() * .25); put(0, y, 0, W, q, D); y += q; put(0, y, 0, W + .5, .7, D + .5, 9, '#4b4f57', 0); if (i < n - 1) { W *= .72 + r() * .14; D *= .72 + r() * .14; } }
  for (let i = 0; i < 2 + r() * 3; i++) put((r() - .5) * W * .6, y, (r() - .5) * D * .6, 1.5 + r() * 3, 1.2 + r() * 2.4, 1.5 + r() * 3, 9, '#3d4148', 0);
  if (h > 60 && r() < .7) { const a = 8 + r() * 22; put(0, y, 0, .5, a, .5, 9, '#555b66', 0); put(0, y + a, 0, .9, .9, .9, 10, '#ff2a1a', 14); }
  if (o.trim) for (const s of [-1, 1]) { put(s * w / 2, 0, d / 2 + .05, .28, h, .28, 9, o.trim, 5); }
  return L;
};

/* ---------- signs: neon names and boards ---------- */
const NEON = [['HOTEL PACKET', '#ff5fa2'], ['CAFE 8080', '#ffd34d'], ['HASH HOUSE', '#58f0ff'], ['MOTEL 404', '#ff6a3d'], ['CLOUD 9 DINER', '#8fd0ff'], ['NULL & VOID', '#c58bff'], ['LATENCY LOUNGE', '#ff4f7b'], ['ROOT CELLAR', '#7dff9a'], ['COOKIE JAR', '#ffb14d'], ['THE SANDBOX', '#ffe27a'], ['KEY LIME PIE', '#b8ff5e'], ['SALT & HASH', '#6affe0']];
const ADS = [['RANSOM WEAR', 'Clothes you will pay to get back', '#1c1030', '#ff5b8a'], ['PHISH & CHIPS', 'Do not take the bait', '#06363f', '#ffd75e'], ['PASSWORD123', 'The perfume everyone has', '#3a0f2f', '#ffb3d1'], ['VPN TRAVEL', 'Be somewhere else', '#0b2f57', '#8fe3ff'], ['TWIN FACTOR LAW', 'We always ask twice', '#2b2417', '#f6d9a0'], ['BACKUP PARKING', 'You will want it one day', '#173319', '#b7ff8a'], ['FREE USB STICKS', 'Found in this car park', '#40130a', '#ffb36b'], ['PATCH TUESDAY', 'Half price tacos', '#3b1457', '#ffe14d']];
let atlas; const getAtlas = () => atlas || (atlas = K.label(2048, 1280, (g, W, H) => {
  g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  NEON.forEach(([t, c], i) => { const x = (i % 4) * 512, y = (i >> 2) * 256; g.save(); g.beginPath(); g.rect(x, y, 512, 256); g.clip(); g.font = `${i % 3 === 1 ? 'italic ' : ''}700 ${Math.min(92, 860 / t.length)}px "Arial Narrow", Arial, sans-serif`; g.lineJoin = 'round'; g.strokeStyle = c; g.lineWidth = 7; if (i % 2) { g.strokeRect(x + 26, y + 46, 460, 164); } else { g.beginPath(); g.moveTo(x + 40, y + 196); g.lineTo(x + 472, y + 196); g.stroke(); } g.lineWidth = 5; g.strokeText(t, x + 256, y + 128); g.fillStyle = '#ffffff'; g.globalAlpha = .55; g.fillText(t, x + 256, y + 128); g.restore(); });
  ADS.forEach(([t, s, b, c], i) => { const x = (i % 4) * 512, y = 768 + (i >> 2) * 256; g.fillStyle = b; g.fillRect(x, y, 512, 256); g.fillStyle = c; g.globalAlpha = .16; g.beginPath(); g.arc(x + 400, y + 70, 150, 0, 7); g.fill(); g.beginPath(); g.moveTo(x, y + 256); g.lineTo(x + 230, y + 256); g.lineTo(x, y + 60); g.fill(); g.globalAlpha = 1; g.font = `900 ${Math.min(74, 800 / t.length)}px "Arial Black", Arial, sans-serif`; g.fillText(t, x + 256, y + 106); g.font = '600 30px Arial, sans-serif'; g.fillStyle = '#fff'; g.fillText(s, x + 256, y + 178); });
}));
// list: {m: matrix, i: picture 0-19}. 0-11 neon, 12-19 boards
K.signs = list => {
  const g = new T.PlaneGeometry(2, 1), t = getAtlas(); t.keep = true;
  const m = K.inst(g, K.shader('attribute vec4 aS;varying vec2 vU;varying vec3 vW;flat varying vec4 vS;void main(){vU=uv;vS=aS;vec4 w=kB(modelMatrix*instanceMatrix*vec4(position,1.));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    'varying vec2 vU;varying vec3 vW;flat varying vec4 vS;uniform sampler2D t;uniform float uNight;void main(){vec2 u=vec2((vS.x+vU.x)*.25,1.-(vS.y+1.-vU.y)*.2);vec4 c=texture2D(t,u);float b=step(2.5,vS.y);float fl=1.-.55*step(.94,vS.z)*step(.5,fract(sin(floor(uT*11.)*12.9+vS.z*70.)*43.7));if(b<.5&&c.a<.03)discard;vec3 k=c.rgb*(b>.5?mix(.8,1.5,uNight):mix(2.2,5.5,uNight)*fl);gl_FragColor=vec4(kAir(k,vW),b>.5?1.:c.a);}', { t: { value: t } }, { transparent: true, side: T.DoubleSide }), list.map(l => l.m));
  const a = new Float32Array(list.length * 4); list.forEach((l, i) => a.set([l.i % 4, l.i >> 2, (i * .377) % 1, 0], i * 4)); m.geometry.setAttribute('aS', new T.InstancedBufferAttribute(a, 4)); m.renderOrder = 2; return m;
};

/* ---------- palms ---------- */
const palmG = {}; const palmGeo = (far = 0) => {
  if (palmG[far]) return palmG[far].clone(); const p = [], n = [], q = [], ix = [], H = 9; const v = (x, y, z, a, b, c, u, w, k) => { p.push(x, y, z); n.push(a, b, c); q.push(u, w, k, 0); return p.length / 3 - 1; };
  const bx = t => 1.1 * t * t; const S = far ? 4 : 9, M = far ? 4 : 7, FR = far ? 11 : 19;
  for (let i = 0; i <= S; i++) for (let j = 0; j <= M; j++) { const t = i / S, a = j / M * 6.2832, r = .21 - .09 * t + .1 * Math.pow(1 - t, 8); v(bx(t) + Math.cos(a) * r, t * H, Math.sin(a) * r, Math.cos(a), .1, Math.sin(a), 0, t, 0); }
  for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const r = K.rng(5);
  for (let f = 0; f < FR; f++) { const q = f * 19 / FR, a = f * 2.399 + r() * .3, e = q < 5 ? 1.15 - q * .06 : .75 - (q - 5) * .075, L = 3.3 + r() * .9, N = far ? 4 : 9, ca = Math.cos(a), sa = Math.sin(a); let st;
    for (let i = 0; i <= N; i++) { const t = i / N, rr = L * (Math.cos(e) * t * (1 - .12 * t) + .1 * t), y = L * (Math.sin(e) * t - (.62 + .3 * Math.cos(e)) * t * t), w = (far ? 1.35 : 1) * (.62 * Math.pow(Math.sin(Math.PI * Math.min(.06 + t * .93, 1)), .55)) * (1 - .25 * t); const cx = bx(1) + ca * rr, cz = sa * rr, cy = H + .05 + y;
      const k = [-1, 0, 1].map(s => v(cx - sa * w * s, cy - Math.abs(s) * w * .42, cz + ca * w * s, -sa * s * .5 + ca * .1, .85, ca * s * .5 + sa * .1, s, t, 1)); if (i === 0) st = k[0]; }
    for (let i = 0; i < N; i++) for (let s = 0; s < 2; s++) { const A = st + i * 3 + s, B = A + 3; ix.push(A, A + 1, B, A + 1, B + 1, B); } }
  const g = palmG[far] = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(q, 4)); g.setIndex(ix); g.computeBoundingSphere(); return g.clone();
};
K.palmMat = () => K.std({ color: '#fff', roughness: .75, side: T.DoubleSide, alphaToCoverage: true }, 'palm', {
  vp: 'attribute vec4 aQ;varying vec4 vQ;', v0: 'vQ=aQ;{float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.31;float s=position.y/9.;float w=sin(uT*1.1+ph)*.16*s*s;transformed.x+=w;if(aQ.z>.5){float k=aQ.y*aQ.y;transformed.y+=sin(uT*2.3+ph+aQ.y*3.+position.x*2.)*.16*k;transformed.z+=cos(uT*1.7+ph+position.z)*.12*k;}}',
  fp: 'varying vec4 vQ;', f: 'if(vQ.z>.5){float a=abs(vQ.x);float k=fract(vQ.y*23.-a*1.9);float r=step(a,.07);if(r<.5&&(k>.70-.34*a||a>.985-.25*pow(vQ.y,6.)))discard;vec3 g=mix(vec3(.05,.12,.025),vec3(.13,.2,.045),vQ.y);diffuseColor.rgb=mix(g,vec3(.2,.17,.07),r);vec3 V=normalize(vW-cameraPosition);totalEmissiveRadiance+=uSunC*vec3(.42,.62,.12)*pow(max(dot(V,uSun),0.),3.)*.34*(1.-uNight);}else{float b=.5+.5*sin(vQ.y*150.);diffuseColor.rgb=mix(vec3(.13,.095,.07),vec3(.24,.18,.13),b);}',
  }, {});
{ const o = K.palmMat; K.palmMat = () => { const m = o(), b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.fragmentShader = s.fragmentShader.replace('varying vec4 vQ;', 'varying vec4 vQ;uniform vec3 uSunC;uniform float uNight;'); }; return m; }; }
K.palms = (list, mat, far, shared) => K.inst(palmGeo(far ? 1 : 0), mat, list, null, shared);

/* ---------- cars: a body pulled through cross-sections. Glass, lamps, doors and arches come from the shader ---------- */
const CAR = {
  gt: { L: 4.6, W: [[0, .6], [.02, .8], [.06, .89], [.14, .955], [.24, .965], [.36, .925], [.5, .92], [.62, .95], [.74, .99], [.86, .985], [.95, .93], [.99, .84], [1, .78]], B: [[0, .25], [.05, .18], [.15, .15], [.85, .16], [.95, .24], [1, .36]], S: [[0, .5], [.03, .56], [.1, .63], [.22, .69], [.34, .72], [.5, .75], [.66, .8], [.8, .84], [.92, .86], [1, .84]],
    T: [[0, .52], [.03, .6], [.1, .675], [.2, .735], [.285, .785], [.36, .94], [.44, 1.105], [.52, 1.175], [.58, 1.18], [.66, 1.14], [.76, 1.045], [.86, .955], [.93, .925], [.98, .95], [1, .9]], R: [[0, .35], [.1, .62], [.2, .72], [.29, .74], [.36, .67], [.44, .59], [.52, .55], [.6, .545], [.7, .56], [.8, .6], [.88, .68], [1, .66]],
    g1: [.292, .45, .655, .875], g2: [.36, .735, .588, .765], g3: [-1.36, 1.38, .345, .425], g4: [.385, .6, .555, 0], g5: [.545, .74, .33, 0], wr: .345 },
  sedan: { L: 4.75, W: [[0, .62], [.03, .82], [.08, .89], [.2, .92], [.5, .92], [.8, .92], [.93, .88], [.985, .8], [1, .74]], B: [[0, .3], [.06, .22], [.15, .19], [.85, .2], [.95, .27], [1, .4]], S: [[0, .6], [.05, .7], [.2, .82], [.35, .87], [.6, .9], [.85, .94], [1, .9]],
    T: [[0, .63], [.04, .73], [.14, .85], [.25, .93], [.33, 1.14], [.42, 1.36], [.52, 1.44], [.64, 1.42], [.73, 1.3], [.82, 1.09], [.9, 1.05], [.97, 1.04], [1, .97]], R: [[0, .4], [.1, .68], [.25, .74], [.35, .68], [.45, .61], [.6, .6], [.75, .64], [.85, .72], [1, .66]],
    g1: [.262, .41, .665, .81], g2: [.325, .74, .588, .765], g3: [-1.42, 1.4, .335, .41], g4: [.37, .7, .535, 0], g5: [.66, .82, .36, 0], wr: .335 },
  suv: { L: 4.8, W: [[0, .7], [.03, .87], [.09, .94], [.3, .97], [.7, .97], [.93, .95], [.985, .88], [1, .84]], B: [[0, .4], [.07, .32], [.9, .32], [1, .46]], S: [[0, .8], [.05, .92], [.2, 1.02], [.5, 1.07], [.9, 1.1], [1, 1.06]],
    T: [[0, .82], [.04, .96], [.14, 1.07], [.23, 1.13], [.31, 1.4], [.38, 1.62], [.48, 1.72], [.7, 1.73], [.86, 1.68], [.93, 1.5], [.98, 1.2], [1, 1.1]], R: [[0, .5], [.1, .78], [.25, .82], [.35, .75], [.45, .7], [.8, .7], [.92, .73], [1, .76]],
    g1: [.24, .375, .875, .965], g2: [.31, .885, .588, .77], g3: [-1.45, 1.43, .4, .48], g4: [.35, .63, .5, 0], g5: [.88, .98, .5, 0], wr: .4 },
  van: { L: 5.5, W: [[0, .72], [.02, .88], [.07, .97], [.3, 1], [.97, 1], [1, .97]], B: [[0, .38], [.06, .3], [.94, .3], [1, .42]], S: [[0, .86], [.05, 1.0], [.14, 1.12], [.3, 1.24], [1, 1.26]],
    T: [[0, .9], [.03, 1.04], [.1, 1.2], [.16, 1.32], [.24, 1.78], [.31, 2.1], [.4, 2.2], [.6, 2.22], [.97, 2.2], [1, 2.14]], R: [[0, .5], [.1, .82], [.2, .84], [.3, .82], [.5, .84], [.95, .86], [1, .84]],
    g1: [.165, .3, 2, 3], g2: [.225, .385, .588, .765], g3: [-1.72, 1.6, .37, .45], g4: [.4, .62, 2, 0], g5: [.86, 1.02, .5, 0], wr: .37 }
};
const CP = { vp: 'attribute vec2 aQ;varying vec2 vQ;varying vec3 vL;', v: 'vQ=aQ;vL=position;', fp: 'varying vec2 vQ;varying vec3 vL;uniform vec4 g1,g2,g3,g4,g5,uL;\n#define SS(a,x,w) smoothstep((a)-(w),(a)+(w),x)\n',
  f0: '{vec2 a=vL.zy-vec2(g3.x,g3.z),b=vL.zy-vec2(g3.y,g3.z);if(min(length(a),length(b))<g3.w&&vQ.y>.05&&vQ.y<.56&&abs(vL.x)>.5)discard;}',
  f: `{float u=vQ.x,v=vQ.y,ax=abs(vL.x),y=vL.y,e=fwidth(u)*.8+.0004,k=fwidth(v)*.8+.001;
  float ws=SS(g1.x,u,e)*(1.-SS(g1.y,u,e))*SS(.625,v,k),rw=SS(g1.z,u,e)*(1.-SS(g1.w,u,e))*SS(.655,v,k),sl=(v-g2.z)*.46,sw=SS(g2.x+sl,u,e)*(1.-SS(g2.y-sl*1.25,u,e))*SS(g2.z,v,k)*(1.-SS(g2.w,v,k));sw*=1.-SS(g4.z-.006,u,e)*(1.-SS(g4.z+.006,u,e));float gl=max(max(ws,rw),sw);
  float bl=1.-SS(.155,v,k);float ln=(1.-smoothstep(0.,e+.0012,abs(u-g4.x)))+(1.-smoothstep(0.,e+.0012,abs(u-g4.y)));ln*=step(.17,v)*step(v,.578);ln+=(1.-smoothstep(0.,min(k,.004)+.003,abs(v-.70)))*step(.07,u)*step(u,g1.x-.01)*.7;ln+=(1.-smoothstep(0.,e+.001,abs(u-g1.w-.012)))*step(.6,v)*.6;
  float rf=step(g1.y,u)*step(u,g1.z)*SS(.8,v,k)*step(g5.w,.5)*step(g1.w,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.014),max(rf*.9,bl));
  float hy=y-g5.x-(ax-.6)*.10,hd=step(u,.085)*step(.34,ax)*step(ax,.9),hh=hd*(1.-smoothstep(.055,.062,abs(hy))),hl=hd*(1.-smoothstep(.014,.02,abs(hy-.018)))+hd*(1.-smoothstep(.026,.034,length(vec2(hy+.02,mod(ax,.13)-.065))))*step(.45,ax);
  float ty=y-g5.y,td=step(.95,u)*step(ax,.86),th=td*(1.-smoothstep(.05,.056,abs(ty))),tl=td*(1.-smoothstep(.016,.022,abs(ty)));
  float gr=step(u,.05)*step(y,g5.x-.085)*step(ax,.66)*step(g3.z-.1,y),rd=step(.965,u)*step(y,g5.z+.06);
  float dk=max(max(hh,th),max(gr,rd));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006),max(dk,clamp(ln,0.,1.)*.85));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.1,.115),gl);
  roughnessFactor=mix(roughnessFactor,.03,gl);metalnessFactor=mix(metalnessFactor,1.,gl);roughnessFactor=mix(roughnessFactor,.55,max(bl,gr));metalnessFactor*=1.-max(bl,dk);
  float ms=step(.5,fract(vL.x*13.+floor(y*22.)*.5))*step(.3,fract(y*22.))*gr;diffuseColor.rgb+=ms*.02;
  totalEmissiveRadiance+=vec3(.82,.92,1.)*hl*uL.x*11.+vec3(1.,.035,.02)*(tl*uL.y*7.+th*uL.y*.35);}` };
CP.fp += 'uniform vec4 uRf;';
CP.n = `if(uRf.x>0.){vec3 V=normalize(vViewPosition);float ndv=max(dot(V,normal),0.);vec3 rw=(vec4(reflect(-V,normal),0.)*viewMatrix).xyz;float F=.05+.95*pow(1.-ndv,5.);vec3 ad=vec3(0.);
  if(rw.y>.03){vec3 q=vW+rw*(uRf.w-vW.y)/rw.y;float lx=min(abs(q.x-uRf.z),abs(q.x+uRf.z)),lz=abs(mod(q.z,uRf.y)-uRf.y*.5);ad+=vec3(1.,.74,.46)*smoothstep(1.5,.2,lx)*smoothstep(2.4,.3,lz)*16.;}
  if(abs(rw.x)>.05){float d=(13.5-abs(vW.x)*sign(rw.x*vW.x))/abs(rw.x);vec3 q=vW+rw*d;float n=texture2D(uN,vec2(q.z*.0063+sign(rw.x)*.3,.37)).b,m=texture2D(uN,vec2(q.z*.021,.71)).b;float on=smoothstep(.5,.56,m)*smoothstep(2.,3.,q.y)*smoothstep(9.,7.,q.y)*step(d,90.);vec3 c1=.5+.5*cos(6.283*(n*3.+vec3(0.,.33,.67)));ad+=c1*c1*on*7.;ad+=vec3(1.,.8,.55)*smoothstep(.5,.51,fract(q.z*.19))*smoothstep(.5,.9,q.y)*smoothstep(3.2,2.8,q.y)*step(d,90.)*.9;}
  totalEmissiveRadiance+=ad*F*uRf.x*(1.-roughnessFactor*.8);}`;
const loft = (d, N, M) => {
  const f = Object.fromEntries(['W', 'B', 'S', 'T', 'R'].map(k => [k, K.curve(d[k])])), p = [], q = [], ix = [];
  for (let i = 0; i <= N; i++) { const t = i / N, u = K.lerp(t, (1 - Math.cos(Math.PI * t)) / 2, .55), W = f.W(u), B = f.B(u), S = f.S(u), H = f.T(u), R = f.R(u), z = (u - .5) * d.L;
    const h = [[0, B], [W * .5, B], [W * .95, B], [W * 1.02, B + (S - B) * .3], [W * 1.03, B + (S - B) * .74], [W * .99, S + .01], [K.lerp(W * .96, R, .42), K.lerp(S, H, .4)], [R * 1.02, H - (H - S) * .07], [R * .55, H + .012], [0, H + .016]], c = [...h, ...h.slice(1, 9).reverse().map(a => [-a[0], a[1]])], n = 18;
    for (let j = 0; j < M; j++) { const s = j * n / M, k = Math.floor(s), a = s - k, w = [(1 - a) ** 3 / 6, (3 * a ** 3 - 6 * a * a + 4) / 6, (-3 * a ** 3 + 3 * a * a + 3 * a + 1) / 6, a ** 3 / 6]; let x = 0, y = 0; for (let m = 0; m < 4; m++) { const g = c[(k + m - 1 + n) % n]; x += g[0] * w[m]; y += g[1] * w[m]; } p.push(x, y, z); q.push(u, s <= 9 ? s / 9 : (18 - s) / 9); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, e = b + M; ix.push(a, b, c, b, e, c); }
  for (const [i, u] of [[0, 0], [N, 1]]) { const o = p.length / 3; p.push(0, (f.B(u) + f.T(u)) / 2, (u - .5) * d.L); q.push(u, .5); for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; i ? ix.push(o, a, b) : ix.push(o, b, a); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(q, 2)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
};
// one wheel, lying on its axle along x
K.wheel = (r = .345, w = .25, c = '#c9ccd2') => { const b = new K.B(), h = w / 2, Z = Math.PI / 2;
  b.lathe([[r * .72, -h], [r * .93, -h], [r, -h * .72], [r, h * .72], [r * .93, h], [r * .72, h], [r * .7, h * .6]], 0, 0, 0, '#0b0b0c', 0, .85, 0, 0, 0, Z, 30); b.tor(r * .7, .018, h * .86, 0, 0, c, 0, .22, 1, 0, Z); b.cyl(r * .68, r * .68, .05, -h * .2, 0, 0, '#0c0c0e', 0, .6, .5, 0, 0, Z, 24); b.cyl(r * .5, r * .5, .03, h * .05, 0, 0, '#6d7078', 0, .35, 1, 0, 0, Z, 24);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + (i % 2 ? .09 : -.09); b.add(K.rbox(.03, r * .62, .035, .01), K.mat(h * .72, Math.cos(a) * r * .38, Math.sin(a) * r * .38, a, 0, 0), c, 0, .22, 1); } b.cyl(.045, .05, .05, h * .8, 0, 0, '#1a1a1d', 0, .3, .8, 0, 0, Z, 14); return b.build(); };
const geoC = {};
K.carParts = (type, hi) => { const d = CAR[type], k = type + hi; if (!geoC[k]) { const w = new K.B(); for (const [i, z] of [d.g3[0], d.g3[1]].entries()) for (const s of [-1, 1]) { const g = K.wheel(d.wr, .24, '#8d9098'); w.g.push([g.toNonIndexed ? strip(g, s, z, d) : g, K.col('#fff'), 0, .5, .3]); }
    geoC[k] = { body: loft(d, hi ? 64 : 34, hi ? 56 : 32), wheels: mergeW(d) }; } return { d, body: geoC[k].body.clone(), wheels: geoC[k].wheels.clone() }; };
const strip = g => g;
const mergeW = d => { const b = new K.B(), Z = Math.PI / 2, r = d.wr; for (const z of [d.g3[0], d.g3[1]]) for (const s of [-1, 1]) { const x = s * .8, y = d.g3[2]; b.cyl(r, r, .22, x, y, z, '#0b0b0c', 0, .85, 0, 0, 0, Z, 18); b.cyl(r * .7, r * .7, .235, x, y, z, '#777b84', 0, .3, 1, 0, 0, Z, 14); b.cyl(r * .5, r * .5, .245, x, y, z, '#17181b', 0, .4, .6, 0, 0, Z, 10); }
  b.box(1.46, .28, d.L * .78, 0, d.g5[2] + .1, 0, '#050506', 0, 1, 0); return b.build(); };
K.street = { value: new T.Vector4(0, 30, 7.4, 7.5) };
K.carMat = (type, o = {}, lights = new T.Vector4(1, 1, 0, 0), hero) => { const d = CAR[type], u = Object.fromEntries(['g1', 'g2', 'g3', 'g4', 'g5'].map(k => [k, { value: new T.Vector4(...d[k]) }])); u.uL = { value: lights }; u.uRf = K.street; const M = hero ? new T.MeshPhysicalMaterial({ metalness: .55, roughness: .34, clearcoat: 1, clearcoatRoughness: .03, ...o }) : new T.MeshStandardMaterial({ metalness: .5, roughness: .32, ...o }); return K.attach(M, 'car' + !!hero, CP, u); };
// a car you look at closely: turning wheels, plate, pipes
K.car = (type, color, hero = true) => {
  const g = new T.Group(), { d, body } = K.carParts(type, true), L = new T.Vector4(1, 1, 0, 0), m = K.carMat(type, { color: K.col(color) }, L, hero); g.add(new T.Mesh(body, m)); g.L = L; g.paint = m; g.d = d; g.w = [];
  const vc = K.vc(), b = new K.B(); b.box(1.46, .28, d.L * .78, 0, d.g5[2] + .1, 0, '#050506', 0, 1, 0); for (const s of [-1, 1]) { b.cyl(.05, .05, .16, s * .42, d.g5[2] - .02, d.L / 2 - .02, '#5b5d63', 0, .2, 1, Math.PI / 2, 0, 0, 16); b.cyl(.038, .038, .165, s * .42, d.g5[2] - .02, d.L / 2 - .018, '#050505', 0, 1, 0, Math.PI / 2, 0, 0, 12); if (type === 'gt') b.box(.2, .07, .09, s * .93, .86, -.36, '#101114', 0, .2, .3, 0, 0, s * .12); }
  if (type === 'gt') { for (let i = -2; i < 3; i++) b.box(.02, .07, .26, i * .2, .27, d.L / 2 - .2, '#0a0a0b', 0, .5, 0); }
  g.add(new T.Mesh(b.build(), vc)); const wg = K.wheel(d.wr, .25);
  for (const [z, f] of [[d.g3[0], 1], [d.g3[1], 0]]) for (const s of [-1, 1]) { const p = new T.Group(), w = new T.Mesh(wg, vc); p.position.set(s * (d.g3[2] > .36 ? .83 : .82), d.g3[2], z); if (s < 0) p.scale.x = -1; p.add(w); p.f = f; p.r = w; g.w.push(p); g.add(p); }
  const pl = new T.Mesh(new T.PlaneGeometry(.46, .12), K.glow('#fff', .55, { map: K.label(256, 66, (c, w, h) => { c.fillStyle = '#f2f4f7'; c.fillRect(0, 0, w, h); c.fillStyle = '#16203a'; c.font = '900 52px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(type === 'van' ? 'N0T-ME' : 'PORT 443', w / 2, h / 2 + 3); }) })); pl.position.set(0, d.g5[1] - .22, d.L / 2 + .015); g.add(pl);
  g.spin = (v, steer, dt) => { for (const p of g.w) { p.r.rotation.x -= v * dt / d.wr; if (p.f) p.rotation.y = -steer; } }; return g;
};
// many cars in two draws
K.traffic = (type, n) => { const { body, wheels, d } = K.carParts(type, false), L = new T.Vector4(.8, .55, 0, 0), a = new T.InstancedMesh(body, K.carMat(type, { color: '#fff' }, L), n), b = new T.InstancedMesh(wheels, K.vc(), n); a.frustumCulled = b.frustumCulled = false; for (let i = 0; i < n; i++) a.setColorAt(i, K.col('#888')); a.count = b.count = 0; return { a, b, L, len: d.L, add(sc) { sc.add(a, b); return this; }, set(i, m) { a.setMatrixAt(i, m); b.setMatrixAt(i, m); }, done(c) { a.count = b.count = c; a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; a.instanceColor.needsUpdate = true; } }; };

/* ---------- glows around lamps, and marks on the ground: shadows and pools of light ---------- */
const quadI = (n, at) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k of at) { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute(k, a); } g.instanceCount = n; g.boundingSphere = new T.Sphere(V3(), 1e6); return g; };
const ONE = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation };
K.glows = (list, n = list.length) => {
  const g = quadI(n, ['aP', 'aC']), m = new T.Mesh(g, K.shader('attribute vec4 aP,aC;varying vec2 vU;varying vec3 vC,vW;void main(){vU=position.xy;vec4 w=kB(modelMatrix*vec4(aP.xyz,1.));vec4 v=viewMatrix*w;float k=aC.w>.5?.55+.45*sin(uT*5.+aP.x+aP.z):1.;vC=aC.rgb*k;v.xyz*=1.-min(.5/max(-v.z,.6),.6);v.xy+=position.xy*aP.w;vW=cameraPosition+v.xyz*mat3(viewMatrix);gl_Position=projectionMatrix*v;}',
    'varying vec2 vU;varying vec3 vC,vW;void main(){float r=length(vU);float a=exp(-r*r*7.)*.35+exp(-r*r*70.)*1.6;a*=1.-smoothstep(.75,1.,r);gl_FragColor=vec4(vC*a*(1.-kFog(vW)),0.);}', {}, ONE));
  m.frustumCulled = false; m.renderOrder = 4; m.set = (i, x, y, z, s, r, q, b, f = 0) => { g.attributes.aP.array.set([x, y, z, s], i * 4); g.attributes.aC.array.set([r, q, b, f], i * 4); }; m.done = c => { g.instanceCount = c; g.attributes.aP.needsUpdate = g.attributes.aC.needsUpdate = true; };
  list.forEach((l, i) => { const c = K.col(l.c).multiplyScalar(l.k || 1); m.set(i, l.x, l.y, l.z, l.s, c.r, c.g, c.b, l.f || 0); }); return m;
};
// kinds: 0 shadow of a box, 1 light of head lamps, 2 round pool
K.marks = n => {
  const g = quadI(n, ['aP', 'aC', 'aS']); ['aP', 'aC', 'aS'].forEach(k => g.attributes[k].setUsage(T.DynamicDrawUsage)); g.instanceCount = 0;
  const m = new T.Mesh(g, K.shader('attribute vec4 aP,aC,aS;varying vec2 vU;varying vec4 vC;varying float vK;varying vec3 vW;void main(){vU=position.xy;vC=aC;vK=aS.z;float c=cos(aP.w),s=sin(aP.w);vec2 q=position.xy*aS.xy;vec4 w=kB(vec4(aP.x+q.x*c-q.y*s,aP.y,aP.z+q.x*s+q.y*c,1.));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    'varying vec2 vU;varying vec4 vC;varying float vK;varying vec3 vW;void main(){float f=1.-kFog(vW);if(vK<.5){vec2 a=1.-smoothstep(.35,1.,abs(vU));gl_FragColor=vec4(0.,0.,0.,a.x*a.y*vC.a*f);}else if(vK<1.5){float y=vU.y*.5+.5;float w=mix(.95,.32,y);float a=exp(-pow(abs(vU.x)/w,2.)*2.5)*smoothstep(0.,.3,y)*smoothstep(1.,.82,y)*(1.-smoothstep(.7,1.,abs(vU.x)));gl_FragColor=vec4(vC.rgb*a*f,0.);}else{float r=length(vU);gl_FragColor=vec4(vC.rgb*pow(max(1.-r,0.),2.)*f,0.);}}', {}, { ...ONE, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.frustumCulled = false; m.renderOrder = 1; m.n = 0; const A = g.attributes;
  m.add = (k, x, y, z, rot, sx, sz, r = 0, q = 0, b = 0, a = .7) => { if (m.n >= n) return; const o = m.n++ * 4; A.aP.array.set([x, y, z, rot], o); A.aC.array.set([r, q, b, a], o); A.aS.array.set([sx, sz, k, 0], o); };
  m.done = () => { g.instanceCount = m.n; for (const k of ['aP', 'aC', 'aS']) { A[k].updateRange.count = m.n * 4; A[k].needsUpdate = true; } m.n = 0; }; return m;
};
// lamps and signs for the reflections at night: only seen by the environment map
K.lampRoom = (o = 1) => { const g = new T.Group(), r = K.rng(11), C = ['#ff4f93', '#4cc9ff', '#ffb14d', '#ffdf4a', '#8a6bff', '#ff6a3d']; for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 16 + r() * 26, m = new T.Mesh(new T.BoxGeometry(1.4 + r() * 5, .5 + r() * 3.4, .4), new T.MeshBasicMaterial({ color: K.col(K.pick(r, C)).multiplyScalar((1.2 + r() * 3.4) * o) })); m.position.set(Math.cos(a) * d, 1.5 + Math.pow(r(), 1.7) * 26, Math.sin(a) * d); m.lookAt(0, m.position.y, 0); g.add(m); } return g; };

let crowdG; const crowd = () => { if (crowdG) return crowdG; const parts = []; const add = (f, sw, py) => { const b = new K.B(); f(b); parts.push([b.build(), sw, py]); };
  add(b => { b.add(new T.CapsuleGeometry(.15, .34, 2, 7), K.mat(0, 1.2, 0, 0, 0, 0, 1.15, 1, .8), '#ffffff', 0, .8, 0).sph(.115, 0, 1.66, 0, '#a9745a', 0, .7, 0, .9, 1.1, 1, 8).sph(.122, 0, 1.7, .02, '#2a1a14', 0, .9, 0, .95, .95, 1, 7).box(.32, .16, .2, 0, .94, 0, '#39415a', 0, .9, 0); }, 0, 0);
  for (const s of [-1, 1]) { add(b => { b.add(new T.CylinderGeometry(.075, .055, .84, 6), K.mat(s * .09, .5, 0), '#39415a', 0, .9, 0).box(.09, .07, .24, s * .09, .05, -.04, '#e9e4dc', 0, .7, 0); }, s, .9); add(b => { b.add(new T.CylinderGeometry(.045, .035, .56, 5), K.mat(s * .215, 1.14, 0), '#a9745a', 0, .8, 0).add(new T.CylinderGeometry(.055, .055, .22, 5), K.mat(s * .213, 1.33, 0), '#ffffff', 0, .8, 0); }, -s * .8, 1.42); }
  let n = 0; parts.forEach(p => { n += p[0].attributes.position.count; }); const G = new T.BufferGeometry(), at = { position: 3, normal: 3, color: 3, aM: 3 }; for (const a in at) { const q = new Float32Array(n * 3); let o = 0; for (const p of parts) { q.set(p[0].attributes[a].array, o); o += p[0].attributes[a].array.length; } G.setAttribute(a, new T.BufferAttribute(q, 3)); } const j = new Float32Array(n * 2); let o = 0; for (const p of parts) for (let i = 0; i < p[0].attributes.position.count; i++) { j[o++] = p[1]; j[o++] = p[2]; } G.setAttribute('aJ', new T.BufferAttribute(j, 2)); G.computeBoundingSphere(); return crowdG = G; };
K.crowd = (list, colors) => { const m = K.inst(crowd().clone(), K.std({ vertexColors: true }, 'crowd', { vp: 'attribute vec3 aM;attribute vec2 aJ;varying vec3 vM;', v0: `{float ph=fract(instanceMatrix[3].x*3.7+instanceMatrix[3].z*1.31);float a=sin(uT*5.6+ph*30.)*.55*aJ.x;float c=cos(a),s=sin(a);if(aJ.x!=0.){float y=transformed.y-aJ.y;transformed.y=aJ.y+y*c-transformed.z*s;transformed.z=y*s+transformed.z*c;}transformed.y+=abs(cos(uT*5.6+ph*30.))*.03;transformed.z-=mod(uT*(1.+ph*.5)+ph*61.,30.)-15.;}`, v: 'vM=aM;', fp: 'varying vec3 vM;', f: 'roughnessFactor=vM.y;metalnessFactor=0.;' }), list, colors, 1); return m; };
// gulls: two wings that beat
K.gulls = n => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.25, 0, 0, .3, -1.1, 0, .12, 0, 0, -.25, 1.1, 0, .12, 0, 0, .3], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const m = new T.InstancedMesh(g, K.std({ color: '#f4efe8', side: T.DoubleSide, roughness: .9 }, 'gull', { vp: ' ', v0: 'transformed.y+=abs(position.x)*sin(uT*7.+instanceMatrix[3].x)*.5;' }), n); m.frustumCulled = false; return m; };
K.heli = vc => { const heli = new T.Group(), b = new K.B().sph(1.1, 0, 0, 0, '#10131c', 0, .3, .6, 1, 1, 1.7).cyl(.28, .12, 4.4, 0, .3, 3.2, '#10131c', 0, .4, .6, Math.PI / 2).box(.12, 1.5, .8, 0, .9, 5.2, '#10131c', 0, .4, .6).cyl(.12, .12, .8, 0, 1.4, 0, '#222', 0, .4, .8).box(.1, .1, 2.4, -.8, -1.4, 0, '#222', 0, .4, .8).box(.1, .1, 2.4, .8, -1.4, 0, '#222', 0, .4, .8).sph(.13, 0, -1.1, 1.4, '#ff2a1a', 10); heli.add(new T.Mesh(b.build(), vc)); heli.rot = new T.Mesh(new K.B().box(9.4, .05, .3, 0, 1.8, 0, '#1a1d26', 0, .5, .5).box(.3, .05, 9.4, 0, 1.8, 0, '#1a1d26', 0, .5, .5).build(), vc); heli.add(heli.rot); return heli; };

/* ---------- rain that travels with the camera ---------- */
K.rain = (n = 1800, box = [44, 26, 44]) => {
  const g = new T.InstancedBufferGeometry(), r = K.rng(3), a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = r(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new T.InstancedBufferAttribute(a, 3)); g.instanceCount = n; g.boundingSphere = new T.Sphere(V3(), 1e6);
  const u = { bx: { value: V3(...box) }, wind: { value: V3(3, -24, 2) }, cv: { value: V3() }, amt: { value: 1 }, len: { value: .032 }, cut: { value: new T.Vector4(0, 0, 0, 0) } };
  const m = new T.Mesh(g, K.shader('attribute vec3 aR;uniform vec3 bx,wind,cv;uniform vec4 cut;uniform float len;varying vec2 vU;varying float vF;void main(){vec3 p=cameraPosition+(fract(aR+(wind*uT-cameraPosition)/bx)-.5)*bx;vec3 v=wind-cv;vec3 e=p+v*len*position.y;vec3 s=normalize(cross(v,e-cameraPosition));float d=distance(p,cameraPosition);e+=s*position.x*(.004+d*.0007);vU=vec2(position.x,position.y);vF=smoothstep(.6,3.,d)*(1.-smoothstep(bx.x*.35,bx.x*.5,d));if(cut.z>0.&&p.x>cut.x&&p.x<cut.z&&p.z>cut.y&&p.z<cut.w&&p.y>-1.)vF=0.;gl_Position=projectionMatrix*viewMatrix*vec4(e,1.);}',
    'varying vec2 vU;varying float vF;uniform float amt;uniform vec3 uSkyM;void main(){float a=(1.-vU.x*vU.x)*vU.y*(1.-vU.y)*4.*vF*amt;gl_FragColor=vec4((vec3(.42,.5,.62)*.5+uSkyM*.5+uFlash*1.5)*a*.6,0.);}', u, { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }));
  m.frustumCulled = false; m.renderOrder = 6; m.layers.set(1); m.u = u; return m;
};
// a person from round parts. Joints are groups, so it can walk
K.person = (o = {}) => {
  const g = new T.Group(), vc = o.mat || K.vc(), J = g.J = {}; const c = { skin: '#8a5a3c', top: '#1b1f2b', leg: '#14161d', shoe: '#0a0a0c', trim: '#ff6aa3', ...o };
  const part = (n, p, y, z = 0, x = 0) => { const j = new T.Group(); j.position.set(x, y, z); p.add(j); J[n] = j; return j; }, put = (j, b) => { const m = new T.Mesh(b.build(), vc); m.castShadow = true; j.add(m); };
  const hip = part('hip', g, .92); let b = new K.B(); b.sph(.155, 0, .02, 0, c.leg, 0, .8, 0, 1, .75, .8); b.box(.3, .05, .22, 0, .1, 0, '#2a2d38', 0, .4, .5); put(hip, b);
  const ch = part('chest', hip, .1); b = new K.B(); b.lathe([[.001, 0], [.14, .0], [.155, .1], [.185, .28], [.2, .4], [.17, .5], [.08, .56], [.001, .57]], 0, 0, 0, c.top, 0, .75, 0, 0, 0, 0, 18); if (o.pack) { b.box(.27, .36, .14, 0, .3, .2, '#10131c', 0, .7, 0, 0, 0, 0, .05); b.box(.1, .015, .012, 0, .34, .275, c.trim, 4, .5, 0); } if (o.guard) { b.box(.3, .3, .05, 0, .3, -.15, '#22314e', 0, .6, 0, 0, 0, 0, .02); b.box(.07, .08, .02, .08, .38, -.18, '#ffd34d', .5, .3, .8); } put(ch, b); ch.children[0].scale.z = .82;
  const hd = part('head', ch, .62); b = new K.B(); b.sph(.105, 0, .08, 0, c.skin, 0, .6, 0, .9, 1.12, .98); if (o.hood) { b.sph(.135, 0, .085, .022, c.top, 0, .85, 0, .95, 1.12, 1); b.sph(.098, 0, .075, -.05, '#07080c', 0, 1, 0, .85, 1, .9); b.box(.07, .012, .01, 0, .095, -.138, c.trim, 5, .4, 0); } else if (o.guard) { b.cyl(.115, .12, .07, 0, .17, 0, '#18233c', 0, .7, 0); b.box(.2, .015, .1, 0, .145, -.12, '#0b0f1a', 0, .3, .2); } else b.sph(.112, 0, .11, .018, '#1a1210', 0, .9, 0, .95, 1, 1); put(hd, b);
  for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R'; const a = part('arm' + n, ch, .46, 0, s * .215); b = new K.B(); b.add(new T.CapsuleGeometry(.052, .22, 4, 10), K.mat(0, -.13, 0), c.top, 0, .75, 0); b.sph(.07, 0, 0, 0, c.top, 0, .75, 0); put(a, b); const f = part('fore' + n, a, -.28); b = new K.B(); b.add(new T.CapsuleGeometry(.043, .2, 4, 10), K.mat(0, -.12, 0), c.top, 0, .75, 0); b.sph(.047, 0, -.27, 0, o.hood ? '#0a0b10' : c.skin, 0, .7, 0); put(f, b);
    const l = part('leg' + n, hip, -.02, 0, s * .092); b = new K.B(); b.add(new T.CapsuleGeometry(.075, .3, 4, 10), K.mat(0, -.2, 0), c.leg, 0, .8, 0); put(l, b); const k = part('knee' + n, l, -.42); b = new K.B(); b.add(new T.CapsuleGeometry(.058, .3, 4, 10), K.mat(0, -.19, 0), c.leg, 0, .8, 0); b.box(.105, .08, .25, 0, -.42, -.045, c.shoe, 0, .5, 0, 0, 0, 0, .035); b.box(.108, .018, .255, 0, -.458, -.045, o.hood ? c.trim : '#333', o.hood ? 1.2 : 0, .5, 0); put(k, b); }
  let ph = 0; g.walk = (v, dt, low = 0) => { const a = K.clamp(v / 4), r = K.clamp((v - 3) / 3); ph += dt * (v * 2.1 + (v > .1 ? 2 : 0)); const s = Math.sin(ph), c2 = Math.cos(ph), A = K.lerp(.55, .95, r) * a, br = Math.sin(U.uT.value * 1.8) * .02;
    J.legL.rotation.x = s * A + low * .75; J.legR.rotation.x = -s * A + low * .75; J.kneeL.rotation.x = -Math.max(0, -c2) * 1.35 * A - .06 - low * 1.35; J.kneeR.rotation.x = -Math.max(0, c2) * 1.35 * A - .06 - low * 1.35; J.armL.rotation.x = -s * A * .85 + low * .5; J.armR.rotation.x = s * A * .85 + low * .5; J.foreL.rotation.x = .25 + r * 1.1 * a + low * .6; J.foreR.rotation.x = J.foreL.rotation.x; J.armL.rotation.z = -.1; J.armR.rotation.z = .1;
    J.hip.position.y = .92 + Math.abs(c2) * .035 * a - low * .3 - .02 * a; J.hip.rotation.y = s * .12 * a; J.chest.rotation.y = -s * .2 * a; J.chest.rotation.x = -(.05 + r * .22 * a + low * .55) + br; J.head.rotation.x = r * .15 * a + low * .45; g.ph = ph; };
  g.walk(0, 0); return g;
};
}
