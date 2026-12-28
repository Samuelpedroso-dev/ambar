// Pós-processamento de cinema: profundidade de campo, brilho, raios de luz, traço anamórfico, cor e grão.
import * as T from 'three';
const VS='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const alvo=(o={})=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false,...o});
export function criarPos(g3){
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  const quad=new T.Mesh(geo);quad.frustumCulled=false;const pal=new T.Scene();pal.add(quad);
  const passe=(frag,u)=>new T.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(u).map(([k,x])=>[k,{value:x}])),vertexShader:VS,fragmentShader:'varying vec2 v;'+frag,depthTest:false,depthWrite:false,toneMapped:false});
  const roda=(m,rt)=>{quad.material=m;g3.setRenderTarget(rt);g3.render(pal,cam)};
  const cheio=alvo({depthBuffer:true,samples:4});cheio.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
  const meio=alvo(),bruto=alvo(),b=[0,1,2,3,4].map(()=>alvo()),up=[0,1,2,3].map(()=>alvo()),raA=alvo(),raB=alvo(),trA=alvo(),trB=alvo();
  const V=()=>new T.Vector2();
  const foco=passe(`uniform sampler2D tC,tD;uniform vec2 uPx;uniform float uF,uA,uN,uL,uR;
   float lin(float d){return uN*uL/(uL-d*(uL-uN));}float coc(float z){return clamp(abs(z-uF)/z*uA,0.,1.);}
   void main(){float z0=lin(texture2D(tD,v).r),c0=coc(z0);vec3 s=texture2D(tC,v).rgb;s=min(s,vec3(30.));float w0=1.,pr=c0;s*=1.;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.2832;
   for(int i=0;i<34;i++){float r=sqrt((float(i)+.5)/34.);float an=a+float(i)*2.39996;vec2 u=v+vec2(cos(an),sin(an))*r*uR*uPx;float z=lin(texture2D(tD,u).r),c=coc(z);float q=z>z0+.02?min(c,c0*1.6):c;float w=smoothstep(r-.12,r+.02,q);vec3 k=min(texture2D(tC,u).rgb,vec3(30.));float l=max(k.r,max(k.g,k.b));w*=1.+min(l*.6,5.);s+=k*w;w0+=w;if(z<z0)pr=max(pr,min(c,smoothstep(r-.12,r+.02,c)*c));}
   gl_FragColor=vec4(s/w0,pr);}`,{tC:null,tD:null,uPx:V(),uF:5,uA:.5,uN:.05,uL:100,uR:14});
  const alisa=passe(`uniform sampler2D t;uniform vec2 uPx;void main(){vec4 m=texture2D(t,v);vec4 s=m*2.;float w=2.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 o=vec2(cos(a),sin(a))*(i-(i/2)*2==0?1.2:2.1);vec4 k=texture2D(t,v+o*uPx);float q=smoothstep(.02,.25,min(k.a,m.a));s+=k*q;w+=q;}gl_FragColor=s/w;}`,{t:null,uPx:V()});
  const pre=passe(`uniform sampler2D t,tM;uniform vec2 uPx;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.)*uPx;vec3 k=min(texture2D(t,v+o).rgb,vec3(24.));float l=max(k.r,max(k.g,k.b));c+=k*smoothstep(.35,1.6,l);}gl_FragColor=vec4(c*.25,1.);}`,{t:null,uPx:V()});
  const desce=passe(`uniform sampler2D t;uniform vec2 uPx;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+uPx*vec2(1.,1.)).rgb+texture2D(t,v+uPx*vec2(-1.,1.)).rgb+texture2D(t,v+uPx*vec2(1.,-1.)).rgb+texture2D(t,v-uPx).rgb;gl_FragColor=vec4(c/8.,1.);}`,{t:null,uPx:V()});
  const sobe=passe(`uniform sampler2D t,tB;uniform vec2 uPx;uniform float uK;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);c+=texture2D(t,v+o*uPx).rgb*2.;vec2 d=i==0?vec2(1.,1.):i==1?vec2(-1.,1.):i==2?vec2(1.,-1.):vec2(-1.,-1.);c+=texture2D(t,v+d*uPx).rgb;}gl_FragColor=vec4(texture2D(tB,v).rgb+c/16.*uK,1.);}`,{t:null,tB:null,uPx:V(),uK:1});
  const raio=passe(`uniform sampler2D t;uniform vec2 uS;uniform float uP,uD;void main(){vec2 d=(uS-v)*uP;vec3 c=vec3(0.);float w=1.,s=0.;vec2 u=v;for(int i=0;i<12;i++){c+=texture2D(t,clamp(u,0.,1.)).rgb*w;s+=w;w*=uD;u+=d;}gl_FragColor=vec4(c/s,1.);}`,{t:null,uS:V(),uP:.07,uD:.96});
  const traco=passe(`uniform sampler2D t;uniform float uP;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-8;i<=8;i++){float f=float(i);float w=exp(-f*f/26.);c+=max(texture2D(t,v+vec2(f*uP,0.)).rgb-.25,0.)*w;s+=w;}gl_FragColor=vec4(c/s,1.);}`,{t:null,uP:.01});
  const fim=passe(`uniform sampler2D tC,tM,tB,tR,tT;uniform float uE,uBr,uRa,uTr,uT,uVi,uAs,uSat,uGr,uCa,uGe;uniform vec3 uSo,uLu;
   vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   float h(uvec2 p,uint k){uint n=p.x*1664525u+p.y*1013904223u+k*2654435761u;n=((n>>((n>>28u)+4u))^n)*277803737u;return float((n>>22u)^n)/4294967295.;}
   void main(){vec2 q=v-.5;float r2=dot(q*vec2(uAs,1.),q*vec2(uAs,1.));vec2 ca=q*r2*uCa;
    vec4 m=texture2D(tM,v);vec3 s;s.r=texture2D(tC,v+ca).r;s.g=texture2D(tC,v).g;s.b=texture2D(tC,v-ca).b;vec3 d;d.r=texture2D(tM,v+ca).r;d.g=m.g;d.b=texture2D(tM,v-ca).b;
    vec3 c=mix(s,d,smoothstep(.04,.2,m.a));vec3 b=texture2D(tB,v).rgb;c+=b*uBr;c+=b*vec3(.10,.025,.0)*uBr;c+=texture2D(tR,v).rgb*uRa;c+=texture2D(tT,v).rgb*uTr*vec3(1.,.72,.42);
    c*=uE;c*=mix(1.,mix(.38,1.,smoothstep(1.15,.10,r2)),uVi);c*=uLu;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=mix(c,vec3(l)*vec3(1.06,.98,.84),.72*smoothstep(.8,6.,l));c=aces(max(c,0.));c+=uSo*(1.-c)*(1.-c)*.5*smoothstep(0.,.2,uE);
    c=pow(c,vec3(1./2.2));uint f=uint(uT*24.);uvec2 u=uvec2(gl_FragCoord.xy/uGe);float g=h(u,f)+h(u,f+911u)-1.;float lf=dot(c,vec3(.33));c+=g*uGr*(1.-.7*lf);gl_FragColor=vec4(c,1.);}`,
   {tC:null,tM:null,tB:null,tR:null,tT:null,uE:1,uBr:1,uRa:0,uTr:0,uT:0,uVi:1,uAs:1,uSat:1,uGr:.05,uCa:.012,uGe:1,uSo:new T.Color(0,0,0),uLu:new T.Color(1,1,1)});
  let W=0,H=0;
  function tamanho(w,h,am){W=w;H=h;cheio.samples=am;cheio.dispose();cheio.setSize(w,h);meio.setSize(w>>1,h>>1);bruto.setSize(w>>1,h>>1);b.forEach((t,i)=>t.setSize(Math.max(2,w>>(i+2)),Math.max(2,h>>(i+2))));up.forEach((t,i)=>t.setSize(Math.max(2,w>>(i+2)),Math.max(2,h>>(i+2))));raA.setSize(w>>2,h>>2);raB.setSize(w>>2,h>>2);trA.setSize(w>>3,h>>3);trB.setSize(w>>3,h>>3)}
  function render(cena,c,p,tempo){
    g3.setRenderTarget(cheio);g3.render(cena,c);
    let u=foco.uniforms;u.tC.value=cheio.texture;u.tD.value=cheio.depthTexture;u.uPx.value.set(1/W,1/H);u.uF.value=p.foco;u.uA.value=p.abertura;u.uN.value=c.near;u.uL.value=c.far;u.uR.value=H*.021;roda(foco,bruto);alisa.uniforms.t.value=bruto.texture;alisa.uniforms.uPx.value.set(2/W,2/H);roda(alisa,meio);
    pre.uniforms.t.value=meio.texture;pre.uniforms.uPx.value.set(1/W,1/H);roda(pre,b[0]);
    for(let i=1;i<5;i++){desce.uniforms.t.value=b[i-1].texture;desce.uniforms.uPx.value.set(1/b[i-1].width,1/b[i-1].height);roda(desce,b[i])}
    let ant=b[4];for(let i=3;i>=0;i--){const s=sobe.uniforms;s.t.value=ant.texture;s.tB.value=b[i].texture;s.uPx.value.set(1/ant.width,1/ant.height);s.uK.value=1;roda(sobe,up[i]);ant=up[i]}
    if(p.raios>.01){const r=raio.uniforms;r.uS.value.copy(p.sol);r.t.value=up[1].texture;r.uP.value=.075;r.uD.value=.93;roda(raio,raA);r.t.value=raA.texture;r.uP.value=.0066;r.uD.value=.99;roda(raio,raB)}
    if(p.traco>.01){traco.uniforms.t.value=b[1].texture;traco.uniforms.uP.value=.008;roda(traco,trA);traco.uniforms.t.value=trA.texture;traco.uniforms.uP.value=.034;roda(traco,trB)}
    u=fim.uniforms;u.tC.value=cheio.texture;u.tM.value=meio.texture;u.tB.value=up[0].texture;u.tR.value=raB.texture;u.tT.value=trB.texture;u.uE.value=p.exp;u.uGe.value=Math.max(1,H/760);u.uBr.value=p.brilho*.3;u.uRa.value=p.raios>.01?p.raios:0;u.uTr.value=p.traco>.01?p.traco:0;u.uT.value=tempo;u.uAs.value=W/H;u.uSat.value=p.sat;u.uVi.value=p.vinheta;u.uGr.value=p.grao;u.uSo.value.copy(p.sombra);u.uLu.value.copy(p.luz);u.uCa.value=p.aberracao;
    roda(fim,null);
  }
  return{render,tamanho};
}
