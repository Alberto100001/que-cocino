// Alberto en 3D: modelo propio hecho con fórmulas (campos de distancia) y dibujado con WebGL. Sin bibliotecas ni fotos.
// Las imágenes de avatar/*.webp salen de este mismo modelo.
(() => {
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R; uniform vec4 G; uniform vec4 B; uniform vec4 V; uniform float W; uniform vec3 C1,C2; uniform float AA;
// G: giro x, giro y, mirada x, mirada y | B: boca abierta, ancho de boca, ceja izq., ceja der. | V: párpado, inclinación, tamaño de ojos, cuerpo | W: mandíbula | C1 delantal, C2 camisa
float el(vec3 p, vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sM(float a,float b,float k){return -sm(-a,-b,k);}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}
float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c;vec2 q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.);float s=sign(e0.x*e2.y-e0.y*e2.x);vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x)));return -sqrt(d.x)*sign(d.y);}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
const vec3 PV=vec3(0.,-1.15,-.12);
vec3 aCabeza(vec3 p){p-=PV;p.xy=ro(-V.y)*p.xy;p.yz=ro(-G.y)*p.yz;p.xz=ro(-G.x)*p.xz;return p+PV;}
vec3 OJ(){return vec3(.350,.0,.60);}
float craneo(vec3 q,vec3 a){
  float d=el(q-vec3(0.,.22,-.04),vec3(.79,1.05,.88));
  d=sm(d,el(q-vec3(0.,-.34,.09),vec3(.690*W,.74,.69)),.24);
  d=sm(d,el(q-vec3(0.,-.77,.18),vec3(.47*W,.46,.55)),.30);
  d=sm(d,length(a-vec3(.40*W,-.72,.08))-.15,.30);
  d=sm(d,length(a-vec3(.44,-.24,.47))-.18,.28);
  d=sm(d,el(q-vec3(0.,-1.115,.47),vec3(.23,.155,.19)),.18);
  d=sm(d,el(a-vec3(.32,.24,.68),vec3(.28,.09,.13)),.14);
  return d;}
float boca2(vec3 q){float x=q.x+.02,w=B.y,yt=-.700+.82*x*x-.10*x*x*x,H=(.010+B.x)*(1.-x*x/(w*w));return max(q.y-yt,yt-H-q.y)*.85;}
float lente(vec3 a){vec2 c=a.xy-vec2(.392,-.015);c.x-=.05*c.y;c.x/=1.+.62*c.y;c.y-=.05*c.x;return bx(c,vec2(.315,.190),.075);}
float zG(vec3 a){return 1.0-.22*a.x*a.x;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float torso(vec3 p){
  float d=el(p-vec3(0.,-2.55,-.15),vec3(1.02,1.15,.60));
  vec3 a=vec3(abs(p.x),p.yz);
  d=sm(d,cap(a,vec3(0.,-1.66,-.15),vec3(.80,-1.80,-.15),.27,.29),.30);
  return sm(d,cap(a,vec3(.90,-1.88,-.15),vec3(1.20,-2.9,.02),.26,.22),.16);}
vec2 mapa(vec3 p){
  vec2 r=vec2(9.,0.);
  // ---- cuerpo
  float s=V.w;vec3 b=(p-PV)/s+PV;b.y-=.02;vec3 ab=vec3(abs(b.x),b.yz);
  float to=torso(b);
  float cu=cap(b,vec3(0.,-.95,-.12),vec3(0.,-1.94,-.18),.46,.48)*s;
  float base=sm(to,cap(b,vec3(0.,-1.2,-.13),vec3(0.,-1.6,-.15),.40,.46),.18);
  float camisa=max(to,-(length((b-vec3(0.,-1.50,.42)))-.40));
  r=U(r,vec2(camisa*s,5.));
  r=U(r,vec2(cu,1.));
  float cinta=sM(sM(length(b.xz-vec2(0.,-.13))-.520-.14*(-1.36-b.y),abs(b.y+1.46+.16*b.z)-.15,.05),min((.10+(b.y+1.80)*.75-ab.x)*.80,b.z),.02);
  float sol=max(tri(ab.xy,vec2(.08,-1.90),vec2(.49,-1.36),vec2(.60,-1.84))-.02,sm(to,cap(b,vec3(0.,-1.2,-.13),vec3(0.,-1.6,-.15),.48,.50),.18)-.055);
  sol=max(sol,-b.z);
  r=U(r,vec2(sm(cinta,sol,.06)*s*.7,5.5));
  float bot=9.;
  float pe=max(bx(b.xy-vec2(0.,-2.75),vec2(.50+.06*(-1.9-b.y),.78),.10),to-.045);
  float ti=max(max(abs(ab.x-.43-.05*(b.y+1.9))-.06,b.y+1.5),to-.045);
  float de=max(min(pe,ti),-b.z);
  r=U(r,vec2(de*s*.8,6.));
  // ---- cabeza
  vec3 q=aCabeza(p);vec3 a=vec3(abs(q.x),q.yz);
  float far=length(q-vec3(0.,.2,0.))-1.75;if(far>.6){return U(r,vec2(far,1.));}
  float c=craneo(q,a);
  c=sM(c,-(length(a-vec3(.345,-.01,.98))-.18),.16);
  // ojos y párpados
  vec3 o=OJ();vec3 n=a-o;float ro_=.212;
  float ojo=length(n)-ro_;
  float t1=mix(-.42,.33,V.x)+.10*(n.x);float t2=mix(.36,.50,V.x);
  float pa=max(length(n)-ro_-.026,-(n.y*cos(t1)-n.z*sin(t1)));
  float pb=max(length(n)-ro_-.018,(n.y*cos(t2)+n.z*sin(t2)));
  c=sm(c,sm(pa,pb,.02),.045);
  // nariz
  float na=cap(q,vec3(0.,.10,.77),vec3(0.,-.34,.915),.075,.105);
  na=sm(na,el(q-vec3(0.,-.375,.930),vec3(.135,.102,.108)),.08);
  na=sm(na,length(a-vec3(.128,-.405,.845))-.070,.08);
  na=sM(na,-(length(a-vec3(.062,-.473,.915))-.024),.04);
  c=sm(c,na,.09);
  // orejas
  vec3 e=a-vec3(.815,-.21,-.05);e.xz=ro(.45)*e.xz;
  float or_=el(e,vec3(.070,.265,.150));or_=sM(or_,-el(e-vec3(.05,.02,.02),vec3(.045,.170,.090)),.04);
  c=sm(c,or_,.05);
  // labio inferior y surco de la sonrisa
  c=sm(c,el(q-vec3(-.02,-.758-B.x*.95,.745-B.x*.08),vec3(.15,.036,.066)),.09);c=sm(c,el(q-vec3(-.02,-.668,.750),vec3(.13,.024,.056)),.08);
  c+=.007*exp(-pow(length((a.xy-vec2(B.y+.045,-.625))/vec2(.024,.060)),2.))*step(0.,q.z);
  // boca
  float m2=boca2(q);
  if(q.z>.2){float dentro=c+.055;c=sM(c,-m2,.022);r=U(r,vec2(max(dentro,m2-.05),7.));}
  r=U(r,vec2(c*.9,1.));
  r=U(r,vec2(ojo,3.));
  // cejas
  float sg=q.x>0.?B.w:B.z;float bxs=a.x-.385;float by=q.y-(.262+sg-.42*bxs*bxs-.03*bxs);
  float cj=max(length(vec2(max(abs(bxs)-.170,0.),by))-(.040-.08*max(bxs,0.)),craneo(q,a)-.045);
  if(q.z>.3)r=U(r,vec2(cj*.75,8.));
  // pelo
  float h=el(q-vec3(0.,.31,-.10),vec3(.835,.985,.93));
  h=sM(h,-max(bx(vec2((q.x-.03)/(1.+.24*(.70-q.y)),q.y-.08+.05*q.x),vec2(.61,.785),.26),.12-q.z),.04);
  h=max(h,(-.02+.95*min(q.z+.10,0.))-q.y);
  float zc=sin(q.x*7.+1.)*.02;
  float f=cap(q,vec3(-.58,.78,.36),vec3(-.44,.95,.18),.10,.13);
  f=sm(f,cap(q,vec3(-.40,.93,.45),vec3(-.16,1.07,.22),.095,.14),.06);
  f=sm(f,cap(q,vec3(-.16,.99,.49),vec3(.14,1.11,.26),.095,.145),.06);
  f=sm(f,cap(q,vec3(.12,.99,.48),vec3(.38,1.09,.25),.095,.145),.06);
  f=sm(f,cap(q,vec3(.38,.91,.41),vec3(.57,.95,.16),.095,.13),.06);
  f=sm(f,cap(q,vec3(.24,1.11,.36),vec3(.47,1.235,.42),.075,.018),.08);
  f=sm(f,cap(q,vec3(-.28,1.00,-.1),vec3(.33,1.01,-.15),.22,.22),.2);
  h=sm(h,f,.12);
  if(h<.12){float u=q.x*.86-q.y*.62+.25*q.z;u+=.03*sin(q.y*9.+q.x*5.)+.015*sin(q.x*23.);h+=.0060*sin(u*52.)+.0035*sin(u*117.+q.z*9.);}
  r=U(r,vec2(h*.72,2.));
  // anteojos
  float zg=q.z-zG(a);float l=lente(a);
  float ar=length(max(vec2(abs(l)-.004-.013*smoothstep(-.05,.13,q.y),abs(zg)-.016),0.))-.010;
  ar=min(ar,cap(a,vec3(0.,.075,1.0),vec3(.095,.055,1.0),.022,.024));
  ar=min(ar,cap(a,vec3(.715,.085,.880),vec3(.825,.02,.08),.030,.022));
  r=U(r,vec2(ar*.8,4.));
  return r;}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*mapa(p+e.xyy).x+e.yyx*mapa(p+e.yyx).x+e.yxy*mapa(p+e.yxy).x+e.xxx*mapa(p+e.xxx).x);}
float som(vec3 p,vec3 l){float r=1.,t=.03;for(int i=0;i<26;i++){float h=mapa(p+l*t).x;r=min(r,5.5*h/t);t+=clamp(h,.025,.18);if(r<.01||t>3.)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float oc(vec3 p,vec3 n){float o=0.,s=1.;for(int i=0;i<5;i++){float h=.015+.085*float(i);o+=(h-mapa(p+n*h).x)*s;s*=.80;}return clamp(1.-1.55*o,0.,1.);}
vec4 pinta(vec3 co,vec3 rd){
  float t=4.5,m=0.;vec2 h;bool ok=false;
  for(int i=0;i<110;i++){h=mapa(co+rd*t);if(h.x<.0009*t*.35){ok=true;m=h.y;break;}t+=h.x*.92;if(t>11.)break;}
  if(!ok)return vec4(0.);
  vec3 p=co+rd*t,n=nor(p),q=aCabeza(p),a=vec3(abs(q.x),q.yz);
  vec3 L=normalize(vec3(-.55,.75,.80)),F=normalize(vec3(.9,.15,.55)),K=normalize(vec3(.55,.45,-.9));
  vec3 col=vec3(.5);float sp=.2,gl=24.,sss=0.;
  if(m<1.5){ // piel
    col=vec3(.880,.500,.335);sss=1.;sp=.15;gl=30.;
    if(length(q-vec3(0.,.0,0.))<1.6&&q.y>-1.36){
      col=mix(col,vec3(.90,.33,.24),.26*exp(-pow(length((a.xy-vec2(.46,-.42))/vec2(.20,.17)),2.)));
      col=mix(col,vec3(.90,.36,.26),.28*exp(-pow(length((q-vec3(0.,-.40,1.05))/vec3(.13,.11,.2)),2.)));
      col=mix(col,vec3(.88,.36,.28),.45*smoothstep(.76,.86,a.x)*smoothstep(.42,.0,abs(q.y+.21)));
      col=mix(col,vec3(.70,.44,.34),.22*smoothstep(-.52,-.85,q.y)*smoothstep(.1,.5,q.z));
      float m2=boca2(q);float ly=q.y-(-.700+.82*q.x*q.x);float lb=smoothstep(.034,-.012,max(abs(q.x+.02)-B.y+.02,max(ly-.030,-ly-B.x-.075)))*step(.3,q.z);col=mix(col,vec3(.72,.27,.24),.52*lb);
      vec3 e=a-OJ();float t1=mix(-.42,.33,V.x)+.10*e.x;float ed=e.y*cos(t1)-e.z*sin(t1);
      float re=length(e);if(re<.275&&q.z>.5){col=mix(col,vec3(.10,.045,.03),smoothstep(.030,.012,abs(ed))*step(0.,e.z)*smoothstep(.264,.242,re));col=mix(col,vec3(.72,.38,.28),.35*smoothstep(.03,.12,ed));}
    }
  }else if(m<2.5){float u=q.x*.86-q.y*.62+.25*q.z;float v=.5+.5*sin((u+.03*sin(q.y*9.+q.x*5.)+.015*sin(q.x*23.))*117.+q.z*9.);col=mix(vec3(.020,.011,.009),vec3(.050,.027,.019),v);sp=.13;gl=12.;}
  else if(m<3.5){vec3 e=normalize(a-OJ());vec3 g=normalize(vec3((q.x>0.?1.:-1.)*G.z-.03,G.w,1.));float an=acos(clamp(dot(e,g),-1.,1.))/V.z;
    col=mix(vec3(.93,.91,.90),vec3(.80,.62,.58),smoothstep(.75,1.25,an));float st=.5+.5*sin(atan(e.y-g.y,e.x-g.x)*24.);
    vec3 ir=mix(vec3(.130,.235,.095),vec3(.028,.062,.032),smoothstep(.22,.47,an));ir*=.85+.3*st;ir=mix(ir,vec3(.36,.47,.19),.60*smoothstep(.05,-.35,e.y-g.y)*smoothstep(.2,.3,an));
    col=mix(ir,col,smoothstep(.455,.485,an));col=mix(vec3(.008),col,smoothstep(.215,.24,an));sp=1.1;gl=220.;}
  else if(m<4.5){col=vec3(.012,.011,.015);sp=.9;gl=60.;}
  else if(m<5.7){col=C2;sp=.06;if(m<5.2){float s=V.w;vec3 b=(p-PV)/s+PV;b.y-=.02;col*=1.-.16*smoothstep(.012,.0,abs(b.x))*step(b.y,-1.55);}}
  else if(m<6.5){col=C1;sp=.10;vec3 b=(p-PV)/V.w+PV;b.y-=.02;float pe=bx(b.xy-vec2(0.,-2.75),vec2(.50+.06*(-1.9-b.y),.78),.10);col*=1.-.30*smoothstep(.012,.0,abs(pe+.045))*step(.0,sin((b.x+b.y)*75.)+.3);}
  else if(m<7.5){float x=q.x+.02,yt=-.700+.82*x*x-.10*x*x*x;float k=yt-q.y;float dt=min(.085,.40*B.x+.012);col=k<dt?vec3(.93,.91,.87)*(1.-.10*smoothstep(.10,.0,abs(fract(x*11.)-.5))):mix(vec3(.24,.035,.035),vec3(.80,.26,.25),smoothstep(.55,.85,k/(B.x+.012)));sp=.5;gl=60.;}
  else if(m<8.5){col=mix(vec3(.040,.021,.015),vec3(.070,.038,.026),.5+.5*sin(q.x*95.+q.y*40.));sp=.2;}
  float o=oc(p,n),sh=som(p+n*.012,L);if(m>2.6&&m<3.5){o=mix(1.,o,.35);sh=mix(1.,sh,.30);}if(m>6.6&&m<7.5){o=mix(1.,o,.45);sh=mix(1.,sh,.25);}
  float dl=clamp(dot(n,L),0.,1.),wr=clamp((dot(n,L)+.45)/1.45,0.,1.);
  vec3 lz=vec3(0.);
  lz+=vec3(1.,.93,.83)*2.05*mix(dl*sh,wr*mix(sh,1.,.45),.42*sss);
  lz+=vec3(1.,.36,.20)*.20*sss*smoothstep(.0,.45,wr)*(1.-smoothstep(.45,.95,wr*mix(.6,1.,sh)));
  lz+=vec3(.62,.70,1.)*.62*clamp(.5+.5*n.y,0.,1.)*o;
  lz+=vec3(1.,.78,.66)*.42*clamp(dot(n,F),0.,1.)*o;
  lz+=vec3(.75,.40,.28)*.22*clamp(.5-.5*n.y,0.,1.)*o;
  col*=lz*mix(o,1.,.35);
  float fr=pow(clamp(1.+dot(n,rd),0.,1.),4.);
  vec3 H=normalize(L-rd);col+=sp*pow(clamp(dot(n,H),0.,1.),gl)*sh*vec3(1.,.96,.9);
  vec3 H2=normalize(F-rd);col+=.35*sp*pow(clamp(dot(n,H2),0.,1.),gl)*vec3(.8,.88,1.);
  col+=(m>1.5&&m<2.5?.30:.55)*clamp(dot(n,K)+.25,0.,1.)*fr*vec3(1.,.90,.80)*o*(m>2.6&&m<4.5?.4:1.);
  if(m>2.6&&m<3.5){vec3 e=normalize(a-OJ());e.x*=q.x>0.?1.:-1.;vec3 g=normalize(vec3(G.z-.03,G.w,1.));col+=vec3(1.)*smoothstep(.135,.10,length(e.xy-g.xy-vec2(-.15,.17)))*V.x;col+=.45*smoothstep(.07,.04,length(e.xy-g.xy-vec2(.15,-.15)))*V.x;}
  // cristal: brillo suave donde el rayo cruza el lente
  if(m!=4.){vec3 qo=aCabeza(co),qd=normalize(aCabeza(co+rd)-qo);float tz=(1.0-qo.z)/qd.z;vec3 v=qo+qd*tz;v.x=v.x;vec3 av=vec3(abs(v.x),v.yz);tz=(zG(av)-qo.z)/qd.z;v=qo+qd*tz;av=vec3(abs(v.x),v.yz);
    if(lente(av)<-.01&&tz<t){float w=v.x*.8+v.y*.6-(v.x>0.?.36:-.22);float br=smoothstep(.055,.035,abs(w-.03))+.6*smoothstep(.02,.008,abs(w-.125));col=col*.97+vec3(.75,.85,1.)*(.012+.05*br);}}
  col=col*(2.51*col*.62+.03)/(col*.62*(2.43*col*.62+.59)+.14)*.62;
  col=pow(clamp(col,0.,1.),vec3(1./2.2));
  return vec4(col,1.);}
void main(){
  vec4 s=vec4(0.);int n=int(AA);
  for(int i=0;i<3;i++){if(i>=n)break;for(int j=0;j<3;j++){if(j>=n)break;
    vec2 f=gl_FragCoord.xy+(vec2(float(i),float(j))+.5)/AA-.5;vec2 u=(f-.5*R)/R.y;
    s+=pinta(vec3(0.,-.53,8.),normalize(vec3(u*.545,-1.)));}}
  s/=float(n*n);gl_FragColor=vec4(s.rgb,s.a);}`;
  // gesto: boca abierta, ancho de boca, ceja izquierda, ceja derecha, inclinación, párpado
  const GESTOS = { cocina: [.050, .300, .01, .01, .015, 1], pregunta: [.095, .20, .06, .06, -.09, 1.12], piensa: [.0, .235, -.03, .075, .10, .92], contento: [.15, .345, .035, .035, .03, .86] };
  const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);

  // Compila sin trabar la página; `lista()` dice cuándo ya se puede dibujar.
  function crear(ancho, alto) {
    const cv = document.createElement('canvas'); cv.width = ancho; cv.height = alto;
    const gl = cv.getContext('webgl', { alpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
    const ext = gl.getExtension('KHR_parallel_shader_compile'), pr = gl.createProgram();
    for (const [t, f] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, f); gl.compileShader(o); gl.attachShader(pr, o); }
    gl.linkProgram(pr);
    let N = null;
    return { cv, gl,
      lista() {
        if (N) return true;
        if (ext && !gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR)) return false;
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr) || 'sin WebGL');
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        N = Object.fromEntries(['R', 'G', 'B', 'V', 'W', 'C1', 'C2', 'AA'].map((n) => [n, gl.getUniformLocation(pr, n)]));
        gl.uniform1f(N.W, 1.05); gl.uniform3fv(N.C1, rgb('#c8371c')); gl.uniform3fv(N.C2, rgb('#eceaf0'));
        return true;
      },
      pintar(g, x = 0, y = 0, parpado = 1, aa = 1) {
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(N.R, cv.width, cv.height); gl.uniform4f(N.G, x * .42, y * .20, x * .22, y * .20); gl.uniform4f(N.B, g[0], g[1], g[2], g[3]); gl.uniform4f(N.V, g[5] * parpado, g[4], .97, .92);
        gl.uniform1f(N.AA, aa); gl.drawArrays(gl.TRIANGLES, 0, 3);
      } };
  }

  // En la página va una imagen por gesto. Con mouse y una placa que alcance, encima se dibuja el modelo en vivo.
  const dibujar = (gesto = 'cocina', cosa = '') => `<span class="yo-cara" data-gesto="${gesto}"><img src="${document.body.dataset.ruta || ''}avatar/${gesto}.webp" width="350" height="520" alt="">${cosa}</span>`;
  function animar() {
    let m; try { m = crear(350, 520); } catch { return; } if (!m) return;
    let mx = 0, my = 0, x = 0, y = 0, act = [...GESTOS.cocina], par = 1, antes = 0, guino = 0, quieto = false, medido = false, vivo = true;
    const parar = () => { vivo = false; m.cv.parentNode?.classList.remove('vivo'); m.cv.remove(); };
    m.cv.addEventListener('webglcontextlost', parar);
    document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !m.cv.isConnected) return; const c = m.cv.getBoundingClientRect(), t = (v) => Math.max(-1, Math.min(1, v)); mx = t((e.clientX - c.left - c.width / 2) / 520); my = t((c.top + c.height * .36 - e.clientY) / 420); });
    const cuadro = (t) => {
      if (!vivo) return; requestAnimationFrame(cuadro); if (t - antes < 30) return; antes = t;
      const h = document.querySelector('.yo .yo-cara'); if (!h) return;
      try { if (!m.lista()) return; } catch { return parar(); }
      if (!medido) { const px = new Uint8Array(4), una = () => { const i = performance.now(); m.pintar(act); m.gl.readPixels(0, 0, 1, 1, m.gl.RGBA, m.gl.UNSIGNED_BYTE, px); return performance.now() - i; }; una(); if (Math.min(una(), una(), una()) > 24) return parar(); medido = true; guino = t + 2500; }
      const nuevo = m.cv.parentNode !== h, meta = GESTOS[h.dataset.gesto] || GESTOS.cocina;
      let d = Math.abs(mx - x) + Math.abs(my - y); x += (mx - x) * .16; y += (my - y) * .16; act = act.map((v, i) => { d += Math.abs(meta[i] - v); return v + (meta[i] - v) * .22; });
      const f = t - guino, p = f > 0 && f < 220 ? Math.abs(f - 110) / 110 : 1; if (f > 220) guino = t + 2500 + Math.random() * 3000; if (p !== par) d = 1; par = p;
      const k = Math.min(2, window.devicePixelRatio || 1), an = Math.round(h.clientWidth * k), al = Math.round(h.clientHeight * k); if (!an) return;
      const otro = m.cv.width !== an || m.cv.height !== al; if (otro) { m.cv.width = an; m.cv.height = al; }
      if (d > .004 || nuevo || otro) { m.pintar(act, x, y, par, k > 1.4 ? 1 : 2); quieto = false; } else if (!quieto) { m.pintar(act, x, y, par, 3); quieto = true; }
      if (nuevo) { h.querySelector('img').after(m.cv); h.classList.add('vivo'); }
    };
    requestAnimationFrame(cuadro);
  }
  window.AVATAR = { GESTOS, crear, dibujar };
  if (matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches) (window.requestIdleCallback || setTimeout)(animar);
})();
