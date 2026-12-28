import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {MeshSurfaceSampler} from 'three/addons/math/MeshSurfaceSampler.js';
import {criarPos} from './pos.js';
import {RUIDO,rd,fb,ambar} from './materia.js';
const cor=h=>new T.Color(h),V3=(...a)=>new T.Vector3(...a),li=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),su=t=>t*t*(3-2*t),de=(a,b,t)=>su(cl((t-a)/(b-a)));
// Curva por pontos: k(p, 0,v0, .5,v1, 1,v2)
const k=(p,...a)=>{if(p<=a[0])return a[1];for(let i=0;i<a.length-2;i+=2)if(p<a[i+2])return li(a[i+1],a[i+3],su((p-a[i])/(a[i+2]-a[i])));return a.at(-1)};
const N=30000,sorte=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();
const ADD={transparent:false,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false};

export async function criarMundo(canvas,prog,modelo){
  const g3=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});g3.toneMapping=T.NoToneMapping;g3.setClearColor(0,1);
  // A refração trabalha em resolução menor, o olho não percebe e a placa agradece
  const tam=g3.getDrawingBufferSize.bind(g3);let naCena=false,qRef=.6;g3.getDrawingBufferSize=v=>{tam(v);if(naCena)v.multiplyScalar(qRef).floor();return v};
  const pos=criarPos(g3),cena=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.05,90);
  // Estúdio
  const est=new T.Scene();est.background=cor('#0b0806');const painel=(c,i,w,h,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:cor(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);est.add(m)};
  painel('#ffe9c8',14,1.1,6,-6,2.5,1.5);painel('#ffc27a',9,.7,7,6,1,-1);painel('#9fc0d8',3,8,.8,0,6.5,1);painel('#ff9a3a',2,5,2,0,-6,0);
  const pm=new T.PMREMGenerator(g3);cena.environment=pm.fromScene(est,.02).texture;
  const chave=new T.DirectionalLight('#ffe2b8',0),contra=new T.DirectionalLight('#ffb25c',0),mao=new T.PointLight('#ffe6bf',0,7,1.5);cena.add(chave,contra,mao);

  // Sol: disco HDR sempre de frente para a câmera
  const su_={uC:{value:cor('#ffdca6')},uI:{value:1},uR:{value:.2}};
  const sol=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({...ADD,uniforms:su_,vertexShader:'varying vec2 v;void main(){v=position.xy*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform vec3 uC;uniform float uI,uR;void main(){float d=length(v);if(d>1.)discard;float b=smoothstep(uR,uR*.72,d);float h=pow(max(0.,1.-d),3.);gl_FragColor=vec4(uC*uI*(b*22.+h*.55),1.);}`}));sol.renderOrder=-6;cena.add(sol);

  /* Modelo */
  const ld=new GLTFLoader();ld.setMeshoptDecoder(MeshoptDecoder);const gl=await ld.parseAsync(await modelo(v=>prog(v*.55)),'');gl.scene.updateWorldMatrix(true,true);const M={};
  gl.scene.traverse(o=>{if(!o.isMesh)return;const g=new T.BufferGeometry();for(const n of['position','normal','uv']){const a=o.geometry.attributes[n],gt=['getX','getY','getZ'];if(!a)continue;const d=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)d[i*a.itemSize+j]=a[gt[j]](i);g.setAttribute(n,new T.BufferAttribute(d,a.itemSize))}
   g.setIndex(o.geometry.index);g.applyMatrix4(o.matrixWorld);g.scale(20,20,20);g.normalizeNormals();M[/original/.test(o.material.name)?'inseto':/eclats/.test(o.material.name)?'lascas':'pedra']={g,m:o.material}});
  prog(.6);
  const A1=ambar(),pedraM=A1.m,pedraU=A1.u;
  const scan={value:9};const matI=M.inseto.m;matI.side=2;matI.metalness=0;matI.roughness=.62;matI.envMapIntensity=.9;
  matI.onBeforeCompile=s=>{s.uniforms.uScan=scan;s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');s.fragmentShader='varying vec3 vP;uniform float uScan;\n'+RUIDO+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat sc=vP.x+(rd(vP*24.)-.5)*.07-uScan;if(sc>0.)discard;diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.18));').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.42,.08)*9.*smoothstep(-.03,0.,sc);')};
  const lascaM=new T.MeshStandardMaterial({color:'#e8a03a',metalness:.85,roughness:.22,side:2,envMapIntensity:1.6});
  const novoInseto=()=>new T.Mesh(M.inseto.g,matI);
  const peca=new T.Group(),inseto=novoInseto(),lascas=new T.Mesh(M.lascas.g,lascaM),pedra=new T.Mesh(M.pedra.g,pedraM);peca.add(inseto,lascas,pedra);cena.add(peca);
  // Bolhas presas na resina
  const bolhas=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.ShaderMaterial({uniforms:{uI:{value:1}},vertexShader:'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,e;uniform float uI;void main(){float f=1.-max(dot(normalize(n),normalize(e)),0.);if(f<.18)discard;gl_FragColor=vec4(vec3(1.,.62,.22)*(pow(f,3.)*1.5+pow(max(dot(normalize(n),normalize(vec3(.4,.7,.6))),0.),40.)*6.)*uI,1.);}',...ADD}),46);
  {const o=new T.Object3D();for(let i=0;i<46;i++){const a=sorte()*6.28,c=sorte()*2-1,r=.3+sorte()*.45;o.position.set(Math.cos(a)*Math.sqrt(1-c*c)*r,c*r,Math.sin(a)*Math.sqrt(1-c*c)*r);o.scale.setScalar(.006+sorte()**3*.035);o.updateMatrix();bolhas.setMatrixAt(i,o.matrix)}}peca.add(bolhas);

  const nuU={uI:{value:0}},nucleo=new T.Mesh(new T.PlaneGeometry(2.3,2.3),new T.ShaderMaterial({...ADD,uniforms:nuU,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uI;void main(){float r=length(v*vec2(.92,1.1));gl_FragColor=vec4(mix(vec3(1.,.40,.09),vec3(1.,.74,.38),exp(-r*2.4))*exp(-r*r*2.6)*uI,1.);}'}));nucleo.renderOrder=-4;cena.add(nucleo);

  /* Poeira comum, com desfoque de lente */
  const NP=420,pp=new Float32Array(NP*3),ps=new Float32Array(NP);for(let i=0;i<NP;i++){pp.set([sorte(),sorte(),sorte()],i*3);ps[i]=sorte()}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('s',new T.BufferAttribute(ps,1));
  const pu={uT:{value:0},uB:{value:V3(6,4,6)},uO:{value:V3()},uC:{value:cor('#ffc37a')},uI:{value:1},uH:{value:800},uTam:{value:1}};
  const po=new T.Points(pg,new T.ShaderMaterial({uniforms:pu,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`attribute float s;uniform float uT,uH,uTam;uniform vec3 uB,uO;varying float a;void main(){vec3 p=position;p.y=fract(p.y+uT*(.006+s*.012));p.x+=.03*sin(uT*.3+s*40.);p.z+=.03*cos(uT*.23+s*70.);vec3 w=(p-.5)*uB+uO;vec4 m=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*m;float z=-m.z;a=(.35+.65*sin(uT*(.5+s)+s*90.)*.5+.3)*smoothstep(.15,.6,z);gl_PointSize=clamp(uTam*uH*(.004+.010*s*s)/z,1.,46.);}`,fragmentShader:'varying float a;uniform vec3 uC;uniform float uI;void main(){float d=length(gl_PointCoord-.5)*2.;float b=smoothstep(1.,.55,d)*(.55+.45*smoothstep(.4,.95,d));gl_FragColor=vec4(uC*uI*a*b,1.);}'}));po.frustumCulled=false;cena.add(po);

  /* Título em letras de luz */
  await Promise.all([document.fonts.load('250 100px Titulo','ÂMBAR'),document.fonts.load('300 40px Titulo','ã0')]).catch(()=>{});
  const tc=document.createElement('canvas');tc.width=2048;tc.height=640;{const x=tc.getContext('2d');x.fillStyle='#fff';x.font='250 470px Titulo';try{x.letterSpacing='34px'}catch(e){}const m=x.measureText('ÂMBAR'),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,f=Math.min(1980/w,600/h);x.setTransform(f,0,0,f,(2048-w*f)/2,(640-h*f)/2);x.fillText('ÂMBAR',m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)}
  const tt=new T.CanvasTexture(tc);tt.anisotropy=8;const tu={t:{value:tt},uS:{value:new T.Vector2()},uI:{value:1},uA:{value:3.2},uT:{value:0}};
  const titulo=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({...ADD,uniforms:tu,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform sampler2D t;uniform vec2 uS;uniform float uI,uA,uT;void main(){float a=texture2D(t,v).a;if(a<.02)discard;vec2 d=(v-uS)*vec2(uA,1.);float r=length(d);float l=1.6*exp(-r*r*1.5)+.42*exp(-r*.95);l*=.93+.07*sin(uT*.7+v.x*9.);gl_FragColor=vec4(mix(vec3(1.,.52,.17),vec3(1.,.86,.62),exp(-r*1.6))*a*l*uI,1.);}`}));titulo.renderOrder=-5;cena.add(titulo);

  /* Floresta */
  const flo=new T.Group();cena.add(flo);const SOL=V3(2.2,5.2,-30);
  const fu={uT:{value:0},uSol:{value:SOL},uBri:{value:1}};
  const NEVOA=`uniform vec3 uSol;uniform float uT,uBri;vec3 ceu(vec3 d){vec3 s=normalize(uSol-cameraPosition);float a=max(dot(d,s),0.);vec3 c=mix(vec3(.010,.026,.030),vec3(.045,.085,.080),smoothstep(-.25,.45,d.y));c+=vec3(1.,.50,.17)*(pow(a,4.)*.045+pow(a,22.)*.22+pow(a,150.)*.9);return c*uBri;}
   vec3 nevoa(vec3 c,vec3 w){vec3 d=w-cameraPosition;float z=length(d);d/=z;float f=1.-exp(-z*.024-max(0.,z-5.)*.024*exp(-max(w.y,0.)*.55)*(.7+.6*rd(w*.45+vec3(uT*.12,0.,uT*.07))));return mix(c,ceu(d),clamp(f,0.,1.));}`;
  const matF=(vs,fs,o={})=>new T.ShaderMaterial({uniforms:fu,side:o.side||0,vertexShader:RUIDO+'varying vec3 w,n,q;uniform float uT;\n'+vs,fragmentShader:RUIDO+NEVOA+'varying vec3 w,n,q;\n'+fs});
  const ceu=new T.Mesh(new T.SphereGeometry(60,24,16),new T.ShaderMaterial({uniforms:fu,side:1,depthWrite:false,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:RUIDO+NEVOA+'varying vec3 w;void main(){gl_FragColor=vec4(ceu(normalize(w-cameraPosition)),1.);}'}));ceu.renderOrder=-9;flo.add(ceu);
  const tg=new T.CylinderGeometry(.72,1.15,16,26,30,true);{const a=tg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),an=Math.atan2(z,x),ba=Math.exp(-(y+8)*.75),r=1+.10*fb(Math.cos(an)*2.4,y*.22,Math.sin(an)*2.4)+ba*(.55+.55*Math.sin(an*5+1)*.8);a.setXYZ(i,x*r,y,z*r)}tg.computeVertexNormals()}
  const TR=[[1.55,-9.5,1.25]];for(let i=0;i<54;i++){let x,z,n=0;do{x=(sorte()-.5)*30;z=8-sorte()*42}while((Math.abs(x-.15*Math.sin(z))<1.7+(z>2?.5:0)||TR.some(t=>Math.hypot(t[0]-x,t[1]-z)<1.5))&&n++<40);TR.push([x,z,.24+sorte()*.5])}
  const troncos=new T.InstancedMesh(tg,matF('void main(){vec4 p=instanceMatrix*vec4(position,1.);q=vec3(atan(position.z,position.x)*3.,position.y,instanceMatrix[3].x);w=p.xyz;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
   `void main(){vec3 V=normalize(cameraPosition-w),L=normalize(uSol-w);float r=abs(rd(vec3(q.x*2.1,q.y*.75,q.z))*2.-1.);float r2=abs(rd(vec3(q.x*5.5,q.y*2.1,q.z+4.))*2.-1.);float s=smoothstep(.02,.5,r)*.7+smoothstep(0.,.5,r2)*.3;vec3 N=normalize(n+vec3(dFdx(s),dFdy(s),0.)*-.6);vec3 alb=mix(vec3(.018,.012,.009),vec3(.105,.074,.05),s);alb=mix(alb,vec3(.035,.055,.02),smoothstep(.55,.8,rd(w*vec3(1.3,.7,1.3)))*.7*smoothstep(3.5,0.,w.y));float d=max(dot(N,L),0.);float bo=pow(1.-max(dot(N,V),0.),3.)*pow(max(dot(-V,L)*.5+.5,0.),3.);vec3 c=alb*(vec3(.14,.22,.24)*(.5+.5*N.y)+vec3(1.,.62,.3)*d*2.4)+vec3(1.,.55,.2)*bo*.5*s;gl_FragColor=vec4(nevoa(c*uBri,w),1.);}`),TR.length);
  const ob=new T.Object3D();TR.forEach(([x,z,e],i)=>{ob.position.set(x,7.7,z);ob.scale.set(e,1,e);ob.rotation.set((sorte()-.5)*.09,sorte()*6,(sorte()-.5)*.09);ob.updateMatrix();troncos.setMatrixAt(i,ob.matrix)});troncos.frustumCulled=false;flo.add(troncos);
  const cg=new T.PlaneGeometry(70,70,90,90);cg.rotateX(-Math.PI/2);{const a=cg.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,fb(a.getX(i)*.5,0,a.getZ(i)*.5)*.75-.42)}cg.computeVertexNormals();
  const chao=new T.Mesh(cg,matF('void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=w;n=normal;gl_Position=projectionMatrix*viewMatrix*p;}','void main(){vec3 L=normalize(uSol-w);float f=fb(w*vec3(3.,1.,3.));vec3 c=mix(vec3(.012,.014,.008),vec3(.05,.062,.022),f)*(vec3(.5,.7,.7)+vec3(1.4,.8,.35)*max(dot(normalize(n+vec3(0.,0.,f-.5)),L),0.)*2.);gl_FragColor=vec4(nevoa(c*uBri,w),1.);}'));chao.position.z=-10;flo.add(chao);
  // Samambaias feitas de folíolos
  const v=[],vi=[],fronde=(an,co,cu)=>{const nS=15;for(let i=1;i<=nS;i++){const t=i/nS,r=t*co,y=Math.sin(t*2.1)*cu*co-.1*t,s=Math.sin(Math.pow(t,.7)*3.0)*.23*co+.015;for(const l of[-1,1]){const b=v.length/3,c=Math.cos(an),d=Math.sin(an),p=(a,h,q)=>v.push(a*c-q*d,h,a*d+q*c);p(r-.022*co,y,0);p(r+.022*co,y+.002,0);p(r+s*.42,y-s*.32,l*s);vi.push(b,b+1,b+2)}}};
  for(let i=0;i<9;i++)fronde(i/9*6.28+sorte()*.4,.75+sorte()*.45,.42+sorte()*.25);const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(v,3));sg.setIndex(vi);sg.computeVertexNormals();
  const SB=[];for(let i=0;i<110;i++){const z=9-sorte()*26,l=sorte()<.5?-1:1;SB.push([l*(.95+sorte()**1.5*8)+.1,z,.5+sorte()*.75])}
  const samb=new T.InstancedMesh(sg,matF(`void main(){vec4 p=instanceMatrix*vec4(position,1.);float h=length(position.xz);p.x+=sin(uT*.9+p.z*1.3+h*2.)*.035*h;p.y+=sin(uT*1.3+p.x*2.)*.025*h;w=p.xyz;q=position;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,'void main(){vec3 V=normalize(cameraPosition-w),L=normalize(uSol-w);float t=pow(max(dot(-V,L),0.),2.)*(.4+.6*abs(dot(normalize(n),L)));vec3 c=vec3(.012,.026,.012)*(1.+q.y)+vec3(.34,.42,.07)*t*.75+vec3(.05,.07,.05)*abs(n.y)*.3;gl_FragColor=vec4(nevoa(c*uBri,w),1.);}',{side:2}),SB.length);
  SB.forEach(([x,z,e],i)=>{ob.position.set(x,fb(x*.5,0,(z+10)*.5)*.75-.45,z);ob.rotation.set(0,sorte()*6,0);ob.scale.setScalar(e);ob.updateMatrix();samb.setMatrixAt(i,ob.matrix)});samb.frustumCulled=false;flo.add(samb);
  const voo=novoInseto();voo.frustumCulled=false;flo.add(voo);

  /* Casca e resina */
  const cas=new T.Group();cena.add(cas);const bg=new T.PlaneGeometry(6,8,190,250),alt=(x,y)=>{const wx=x+.35*fb(x*1.2,y*.7,3),a=Math.abs(rd(wx*2.3,y*.62,1)*2-1),b=Math.abs(rd(wx*5.2,y*1.7,5)*2-1);return Math.pow(cl(a*1.5),.6)*.23+Math.pow(cl(b*1.6),.7)*.07+fb(x*9,y*9,2)*.045};
  {const a=bg.attributes.position,c=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),h=alt(x,y);a.setZ(i,h);const e=cl(h/.3),g=fb(x*3,y*3,9);c.set([li(.035,.30,e*.75+g*.25),li(.02,.185,e*.7+g*.3),li(.012,.105,e*.7+g*.25)],i*3);if(g>.62){const q=cl((g-.62)*6)*.7;c[i*3]=li(c[i*3],.09,q);c[i*3+1]=li(c[i*3+1],.13,q);c[i*3+2]=li(c[i*3+2],.05,q)}}bg.setAttribute('color',new T.BufferAttribute(c,3));bg.computeVertexNormals()}
  const bm=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,envMapIntensity:.28});bm.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');s.fragmentShader='varying vec3 vP;\n'+RUIDO+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 q=vP*vec3(26.,15.,26.);float e=.35,n0=fb(q);normal=normalize(normal-vec3(fb(q+vec3(e,0.,0.))-n0,fb(q+vec3(0.,e,0.))-n0,0.)*1.7);}')};
  cas.add(new T.Mesh(bg,bm));const vivo=novoInseto();vivo.scale.setScalar(.5);cas.add(vivo);
  const pf=[];for(let i=0;i<=110;i++){const q=i/110,y=-.78+Math.pow(q,1.7)*7.4,r=y<0?.60*Math.sqrt(Math.max(0,1-(y/.78)**2)):.60*(.34+.66*Math.exp(-Math.pow(y/.95,2)))+.03*Math.sin(y*2.3)*cl(y);pf.push(new T.Vector2(Math.max(.0001,r),y))}
  const rg=new T.LatheGeometry(pf,72);{const a=rg.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),n=1+.16*(fb(x*2.2+5,y*1.1,z*2.2)-.5);a.setXYZ(i,x*n+.05*Math.sin(y*1.4),y,z*n*.78)}rg.computeVertexNormals()}
  const A2=ambar({thickness:.5,attenuationDistance:1.25,attenuationColor:cor('#ffb04a'),envMapIntensity:1.0}),resina=new T.Mesh(rg,A2.m);resina.frustumCulled=false;cas.add(resina);

  /* Céu de rastros de estrelas */
  const eu={uL:{value:0},uG:{value:0},uI:{value:1},uAs:{value:1},uC:{value:new T.Vector2(0,.0)}};
  const estre=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:eu,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:`varying vec2 v;uniform float uL,uG,uI,uAs;uniform vec2 uC;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   void main(){vec2 p=(v-uC)*vec2(uAs,1.);float r=length(p),a=atan(p.y,p.x);vec3 c=vec3(.004,.006,.012)*(1.+smoothstep(1.8,.2,r));for(int j=0;j<2;j++){float d=j==0?84.:47.;float an=floor(r*d),f=fract(r*d)-.5;for(int s=0;s<3;s++){float fs=float(s)+float(j)*9.;float q=h(vec2(an,fs)),b=h(vec2(an,fs+20.));if(b<.35)continue;float x=mod(a-q*6.2832-uG*(1.),6.2832);float len=.004/max(r,.05)+uL*(.35+q*.9);float ca=smoothstep(len+.004/max(r,.08),len,x)*(uL>.001?mix(1.,.25+.75*x/max(len,.001),cl(uL)):1.);float li=smoothstep(.34,.0,abs(f-(b-.5)*.4)*(1.3-.35*b));vec3 k=mix(vec3(.55,.72,1.),vec3(1.,.74,.42),step(.55,h(vec2(an,fs+40.))));c+=k*ca*li*pow(b,3.)*.9;}}gl_FragColor=vec4(c*uI,1.);}`.replace('cl(uL)','clamp(uL,0.,1.)')}));estre.frustumCulled=false;estre.renderOrder=-10;cena.add(estre);
  const anelU={uI:{value:0}},anel=new T.Mesh(new T.TorusGeometry(1.9,.011,8,220),new T.ShaderMaterial({...ADD,uniforms:anelU,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float uI;void main(){float a=atan(p.y,p.x);gl_FragColor=vec4(vec3(1.,.66,.3)*uI*(5.+4.*sin(a*2.+1.)),1.);}'}));cena.add(anel);

  /* Interior dourado */
  const iu={uT:{value:0},uI:{value:1},uAs:{value:1},uL:{value:new T.Vector2(.5,.6)}};
  const inter=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:iu,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:RUIDO+`varying vec2 v;uniform float uT,uI,uAs;uniform vec2 uL;void main(){vec2 p=(v-uL)*vec2(uAs,1.);float n=fb(vec3(v*vec2(uAs,1.)*1.1,uT*.03)+fb(vec3(v*2.,uT*.04+9.))*1.2);float r=length(p);float l=exp(-r*1.35)*(.55+.9*n)+.05*n;vec3 c=mix(vec3(.16,.022,.003),mix(vec3(.95,.27,.03),vec3(1.,.70,.28),smoothstep(.3,1.,l)),smoothstep(.02,.55,l))*l*1.25;gl_FragColor=vec4(c*uI,1.);}`}));inter.frustumCulled=false;inter.renderOrder=-10;cena.add(inter);

  /* Poeira de luz: inseto, galáxia, pedra */
  const im=M.inseto.m.map.image,cv=document.createElement('canvas');cv.width=cv.height=512;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0,512,512);const px=cx.getImageData(0,0,512,512).data;
  const am=g=>new MeshSurfaceSampler(new T.Mesh(g)).build(),s1=am(M.inseto.g),s2=am(M.pedra.g),P=new Float32Array(N*3),Q=new Float32Array(N*3),G=new Float32Array(N*3),C=new Float32Array(N*3),K=new Float32Array(N*2),p_=V3(),n_=V3(),c_=cor('#fff'),u_=new T.Vector2();
  for(let i=0;i<N;i++){s1.sample(p_,n_,c_,u_);p_.toArray(P,i*3);const a=((u_.y-Math.floor(u_.y))*511|0)*512+((u_.x-Math.floor(u_.x))*511|0);c_.setRGB(px[a*4]/255,px[a*4+1]/255,px[a*4+2]/255,T.SRGBColorSpace).toArray(C,i*3);s2.sample(p_);p_.toArray(Q,i*3);
   const r=.12+Math.pow(Math.random(),.62)*3.3,b=Math.random()<.5?0:Math.PI,th=b+r*1.75+(Math.random()+Math.random()+Math.random()-1.5)*(.95/(.5+r*.55));G.set([Math.cos(th)*r,(Math.random()+Math.random()-1)*.16*(1.6/(1+r)),Math.sin(th)*r],i*3);K.set([Math.random(),Math.random()],i*2)}
  const ng=new T.BufferGeometry();for(const[n,a,z]of[['position',P,3],['q',Q,3],['g',G,3],['c',C,3],['k',K,2]])ng.setAttribute(n,new T.BufferAttribute(a,z));
  const nu={uScan:scan,uG:{value:0},uR:{value:0},uT:{value:0},uH:{value:800},uM:{value:new T.Vector2(9,9)},uAs:{value:1},uGiro:{value:0},uI:{value:1}};
  const nuv=new T.Points(ng,new T.ShaderMaterial({uniforms:nu,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`attribute vec3 q,g,c;attribute vec2 k;uniform float uScan,uG,uR,uT,uH,uAs,uGiro,uI;uniform vec2 uM;varying vec3 vC;float s(float t){t=clamp(t,0.,1.);return t*t*t*(t*(t*6.-15.)+10.);}
   void main(){float fr=position.x-uScan;float na=smoothstep(0.,.7,fr);vec3 j=vec3(k.x-.5,k.y-.5,fract(k.x*7.3)-.5);vec3 p=position+j*.012*sin(uT+k.y*50.);p+=(j*vec3(.5,.9,.5)+vec3(.25,.18,0.))*sin(na*3.1416)*.55*step(0.,fr);
   float a=s(uG*1.75-k.x*.75);float gi=uGiro*(1.6/(.5+length(g.xz)));vec3 gg=vec3(g.x*cos(gi)-g.z*sin(gi),g.y,g.x*sin(gi)+g.z*cos(gi));p=mix(p,gg,a);p+=normalize(j)*sin(a*3.1416)*.75*k.y;
   float b=s(uR*1.6-k.y*.6);p=mix(p,q*1.004,b);p+=normalize(j)*sin(b*3.1416)*.5*k.x;
   vec4 m=modelViewMatrix*vec4(p,1.);vec4 cl=projectionMatrix*m;vec2 d=(cl.xy/cl.w-uM)*vec2(uAs,1.);float r=exp(-dot(d,d)*26.);m.xy+=normalize(d+.0001)*r*.24;m.z+=r*k.x*.5;gl_Position=projectionMatrix*m;if(fr<0.&&a<.001&&b<.001)gl_Position=vec4(9.);
   float cin=pow(k.y,9.);gl_PointSize=clamp(uH*(.0026+.0034*k.x+cin*.011)/-m.z*2.1,1.,22.);float cen=exp(-length(g.xz)*.9);vec3 br=mix(vec3(1.,.36,.07),vec3(1.,.80,.50),clamp(k.x*.6+cen,0.,1.));vC=mix(min(c*c*2.2,vec3(.62,.5,.36))+vec3(.05,.022,.006),br*(.30+cen*.6),max(a,b*.8));vC+=vec3(1.,.4,.06)*2.2*(1.-smoothstep(0.,.10,fr))*(1.-a)*step(0.,fr);vC*=(.55+cin*7.*(.5+.5*sin(uT*2.+k.x*80.)))*uI*(1.+r*.4);}`,fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.1,d),1.);}'}));nuv.frustumCulled=false;peca.add(nuv);

  /* Sala final: água negra e cone de luz */
  const sala=new T.Group();cena.add(sala);const lu={uI:{value:1},uT:{value:0}};
  const espM=new T.ShaderMaterial({uniforms:lu,vertexShader:RUIDO+'varying vec3 n,e,p;uniform float uT;void main(){vec4 w=modelMatrix*vec4(position,1.);w.x+=(rd(vec3(w.y*9.,uT*.5,w.x*3.))-.5)*.10*clamp(-w.y-1.,0.,1.5);p=position;vec4 m=viewMatrix*w;n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:RUIDO+'varying vec3 n,e,p;uniform float uI;void main(){float b=pow(1.-abs(dot(normalize(n),normalize(e))),1.6);float v=fb(p*vec3(1.6,3.4,1.6)+fb(p*2.)*1.6);gl_FragColor=vec4(vec3(1.,.42,.08)*uI*(.10+.5*b+.35*smoothstep(.35,.8,v))*.95,1.);}',side:2});
  const espelho=new T.Mesh(M.pedra.g,espM);sala.add(espelho);
  const agua=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShaderMaterial({uniforms:lu,transparent:true,depthWrite:false,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:RUIDO+'varying vec3 w;uniform float uT,uI;void main(){vec3 V=normalize(cameraPosition-w);float r=length(w.xz);float o=rd(vec3(w.xz*vec2(5.,16.),uT*.35))*.6+rd(vec3(w.xz*vec2(11.,30.),uT*.5+4.))*.4;float f=pow(1.-max(V.y,0.),4.);vec3 c=vec3(1.,.55,.2)*uI*(exp(-r*r*.55)*.16*(.6+.9*smoothstep(.45,.75,o))+exp(-r*.7)*.018);c+=vec3(.35,.5,.6)*f*.006;gl_FragColor=vec4(c,.30+.25*o);}'}));agua.rotation.x=-Math.PI/2;agua.position.y=-1.18;sala.add(agua);
  const cone=new T.Mesh(new T.CylinderGeometry(.22,2.1,7,64,1,true),new T.ShaderMaterial({uniforms:lu,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:2,vertexShader:'varying vec3 w,n,e;varying float y;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;y=uv.y;vec4 m=viewMatrix*p;n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:RUIDO+'varying vec3 w,n,e;varying float y;uniform float uT,uI;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.2);float s=.55+.75*fb(w*vec3(1.4,.6,1.4)+vec3(uT*.08,-uT*.05,0.));gl_FragColor=vec4(vec3(1.,.72,.42)*uI*f*s*(.03+.20*y*y)*smoothstep(0.,.12,y),1.);}'}));cone.position.y=2.32;sala.add(cone);
  prog(.8);

  /* Diretor: uma função por cena, cada uma decide câmera, luz e lente */
  const lente={foco:5,abertura:.4,exp:1,brilho:1,raios:0,traco:0,sol:new T.Vector2(.5,.5),sat:1.04,vinheta:1,grao:.045,aberracao:.007,sombra:cor('#000'),luz:cor('#fff')},alvo=V3(),olho=V3(),tmp=V3(),som={buzina:0,panX:0,abafa:0,perto:0};
  let as=1,H=1,W=1,tq=0;const nar=()=>as<1;
  const base=()=>{peca.visible=pedra.visible=lascas.visible=inseto.visible=false;bolhas.visible=nuv.visible=nucleo.visible=sol.visible=titulo.visible=flo.visible=cas.visible=estre.visible=anel.visible=inter.visible=sala.visible=false;po.visible=true;scan.value=9;chave.intensity=contra.intensity=mao.intensity=0;chave.color.set('#ffe2b8');contra.color.set('#ffb25c');peca.position.set(0,0,0);peca.scale.setScalar(1);
   Object.assign(lente,{abertura:.4,exp:1,brilho:1,raios:0,traco:0,sat:1.04,vinheta:1,grao:.045,aberracao:.007});lente.sombra.setRGB(0,0,0);lente.luz.setRGB(1,1,1);pu.uTam.value=1;som.buzina=som.panX=som.abafa=som.perto=0;pedraU.uFrente.value=0;nuU.uI.value=0;cam.up.set(0,1,0);cam.fov=30;pedraM.envMapIntensity=.7;lascaM.envMapIntensity=1.2;cena.environmentIntensity=1};
  const poe=(x,y,z,tam,i,r=.2)=>{sol.visible=true;sol.position.set(x,y,z);sol.scale.setScalar(tam);su_.uI.value=i;su_.uR.value=r};
  const pol=(c,i,b,o,t=1)=>{pu.uC.value.set(c);pu.uI.value=i;pu.uB.value.set(...b);pu.uO.value.set(...o);pu.uTam.value=t};
  const F=[];
  // 0. Eclipse
  F[0]=(p,e)=>{const E=e.entrada,sy=li(-2.6,.12,su(E))+e.my*.18-p*.1,sx=.25+e.mx*.55-k(p,0,0,1,.25);peca.visible=pedra.visible=lascas.visible=inseto.visible=bolhas.visible=true;const m=nar()?.62:1;
   peca.scale.setScalar(m*k(p,0,.92,1,1.05));peca.rotation.set(.08+e.gy,-.42+e.gx+Math.sin(e.tempo*.13)*.3+p*.9,.06);peca.position.y=nar()?.12:.12;
   olho.set(e.mx*.12,.02+e.my*.06,k(p,0,6.4,1,3.6));alvo.set(0,k(p,0,.02,1,.1),0);poe(sx*m,sy*m+peca.position.y*.6,-4.2,6.4*m,k(p,0,.62,.7,.5,.95,.08)*(.25+.75*E),.1);
   titulo.visible=p<.92;const h=2*Math.tan(Math.PI/12)*(6.4+2.5),w=Math.min(h*as*.93,h*2.9);titulo.position.set(0,nar()?1.30:.30,-2.5);titulo.scale.set(w,w*640/2048,1);tu.uS.value.set((sol.position.x*.78-titulo.position.x)/w+.5,(sol.position.y*.78-titulo.position.y)/(w*640/2048)+.5);tu.uI.value=k(p,0,1.25,.55,1,.9,0)*E*(nar()?5:1);tu.uT.value=e.tempo;
   pedraU.uF.value=.62*E;nuU.uI.value=k(p,0,1.15,1,1.5)*E;contra.intensity=3;contra.position.set(sx,sy+1,-4);chave.intensity=.55;chave.position.set(-4,3,3);mao.intensity=2.2;mao.position.set(e.mx*2,e.my*1.4+.2,2.2);
   pol('#ffbd74',.5,[7,4,6],[0,0,0]);lente.foco=olho.z-.55;lente.abertura=nar()?.13:.34;lente.raios=k(p,0,.38,.8,.32,1,0);lente.traco=.4;lente.brilho=.7;lente.exp=k(p,0,.86,.82,.86,.97,0);som.solo=1};
  // 1. Floresta
  F[1]=(p,e)=>{flo.visible=true;fu.uBri.value=1;const z=k(p,0,9.5,.55,1.5,1,-5.6);olho.set(k(p,0,-.25,.5,.15,1,.55)+e.mx*.12,k(p,0,.62,.5,1.25,1,2.15)+e.my*.07,z);alvo.set(k(p,0,.7,.6,.6,1,1.5),k(p,0,1.05,.35,1.35,.65,1.9,1,2.5),z-7);tmp.set(1.5,2.55,-8.15);if(p>.55)alvo.lerp(tmp,de(.55,.95,p));
   poe(SOL.x,SOL.y,SOL.z,26,.34,.07);const q=cl((p-.18)/.72);voo.visible=p>.14;const a=q*9+e.tempo*.6;voo.position.set(li(-1.1,1.45,su(q))+Math.sin(a*1.3)*.22*(1-q),li(1.0,2.45,su(q))+Math.sin(a*2.1)*.16*(1-q*.8),li(olho.z-1.5,-8.05,Math.pow(q,1.25)));voo.scale.setScalar(.2);voo.rotation.set(Math.sin(a*3)*.2,li(.4,1.6,q)+Math.sin(a)*.4,Math.cos(a*2)*.2+.25);
   contra.intensity=5;contra.position.set(.4,1,-4);chave.intensity=.35;chave.color.set('#9fc4c8');chave.position.set(-2,3,3);const dz=olho.z-voo.position.z;som.perto=cl(1.4-dz*.22);som.buzina=p>.14&&p<.97?cl(.25+som.perto):0;som.panX=cl(voo.position.x-olho.x,-1,1);
   pol('#ffcf8a',.42,[9,5,16],[olho.x,1.8,olho.z-7],1.25);lente.foco=k(p,0,4.2,.18,3,.3,dz,1,dz);lente.abertura=k(p,0,.42,.4,.34,1,.6);lente.raios=.62;lente.traco=.2;lente.exp=k(p,0,0,.07,1.5,.93,1.4,1,0);lente.sombra.set('#03080a');lente.brilho=.95;lente.sat=1.02};
  // 2. Queda da resina
  F[2]=(p,e)=>{cas.visible=true;const d=de(.30,.66,p),cob=de(.5,.66,p),vi=1-cob,x0=.05,y0=0,zs=alt(x0,y0)+.30;vivo.visible=true;vivo.scale.setScalar(.52);const j=vi*(Math.sin(e.tempo*7.3)*.012+Math.sin(e.tempo*23)*.004*(Math.sin(e.tempo*.9)>.3?1:0));vivo.position.set(x0,y0+j*.4,zs+.02);vivo.rotation.set(0,0,0);vivo.rotation.order='ZYX';vivo.rotation.set(Math.PI/2+j,0,Math.PI*.46+j*1.6);
   resina.position.set(.02,li(3.1,.02,d),zs+.02);resina.scale.set(1,1,1);A2.u.uLuzV.value.set(1.6,2.4,-1.2).applyMatrix4(cam.matrixWorldInverse);A2.u.uF.value=k(p,.3,.75,.75,.85,1,.6);A2.u.uFrente.value=.05;
   olho.set(k(p,0,1.7,.4,1.35,.75,.75,1,.35)+e.mx*.09,k(p,0,-.75,.45,-.35,1,.05)+e.my*.07,k(p,0,2.15,.3,2.5,.62,2.9,1,2.15));alvo.set(k(p,0,.1,1,.03),k(p,0,.05,.35,.22,.62,.12,1,.02),zs);if(nar())olho.sub(alvo).multiplyScalar(1.5).add(alvo);
   chave.intensity=k(p,0,3.4,.7,3.2,1,1.2);chave.position.set(2.4,2.6,1.1);contra.intensity=k(p,0,2.6,1,1.6);contra.position.set(-2.5,1.5,.5);contra.color.set('#6fa0ad');mao.intensity=.9;mao.position.set(e.mx*1.2,e.my,1.8);cena.environmentIntensity=1;
   pol('#ffd79a',.34,[3.4,2.6,2],[.2,0,1.2],.55);lente.foco=olho.distanceTo(vivo.position)-.03;if(p>.28&&p<.56)lente.foco=li(lente.foco,olho.distanceTo(resina.position),Math.sin(de(.36,.56,p)*Math.PI)*.4);lente.abertura=k(p,0,1.0,.6,.8,1,1.1);lente.exp=k(p,0,0,.07,1.25,.86,1.15,.985,0);lente.sombra.set('#02070a');lente.luz.setRGB(1,k(p,.55,1,.9,.86),k(p,.55,1,.9,.62));lente.brilho=.8;lente.traco=.2;
   som.buzina=p<.03?0:vi*(Math.sin(e.tempo*.9)>.3?.8:.28)+(p>.5&&vi>.02?.4:0);som.perto=.8;som.panX=.1;som.abafa=cob};
  // 3. O tempo passa, em rastros de luz
  F[3]=(p,e)=>{peca.visible=pedra.visible=lascas.visible=inseto.visible=estre.visible=true;const g=Math.pow(cl((p-.06)/.86),2.1),a=-1.1+g*34;eu.uG.value=g*4.2+e.tempo*.006;eu.uL.value=k(p,.12,0,.5,.55,.85,2.6);eu.uI.value=k(p,0,.0,.08,1,.86,1,1,.2)*(nar()?1.2:1);eu.uC.value.set(0,nar()?.0:.02);
   const v=de(.45,.75,p);poe(Math.cos(a)*1.9,Math.sin(a)*1.9,-.9+Math.sin(a*.5)*.0,1.5,(1-v)*.75*de(.03,.1,p),.05);anel.visible=true;anel.position.z=-.9;anelU.uI.value=v*k(p,.45,.2,.8,1,.95,.35);const m=nar()?.52:.8;sol.position.multiplyScalar(nar()?.62:1);sol.position.z=-.9;anel.scale.setScalar(nar()?.62:1);
   peca.scale.setScalar(m);peca.rotation.set(.1+e.gy,-.5+p*1.1+e.gx,.05);olho.set(e.mx*.15,e.my*.1,k(p,0,4.6,.5,7.2,1,6.4));alvo.set(0,nar()?-.5:-.36*k(p,0,.7,.5,1.1,1,1),0);olho.y+=alvo.y*.6;nuU.uI.value=k(p,0,.5,.5,.8,1,1.2);chave.intensity=li(1.4,1.0,v);chave.position.set(Math.cos(a)*4,Math.sin(a)*4,1.2);contra.intensity=li(2.6,2.2,v);contra.position.set(Math.cos(a),Math.sin(a),-1.6);contra.color.set('#ffb25c');pedraU.uF.value=li(.6,.5,v);
   pol('#9db7d6',.12,[8,5,6],[0,0,0]);lente.foco=olho.z-.4;lente.abertura=.16;lente.exp=k(p,0,0,.05,1.2,.93,1.25,1,0);lente.traco=.3;lente.brilho=1;lente.raios=.12;lente.sombra.set('#010308')};
  // 4. Dentro da pedra
  F[4]=(p,e)=>{const fo=p<.115;peca.visible=inseto.visible=lascas.visible=bolhas.visible=true;const m=1;
   if(fo){pedra.visible=true;const q=p/.115;poe(.5,.35,-4,7,.9,.11);peca.rotation.set(.05,-.1+q*.12,0);olho.set(li(0,.2,q),.05,li(5.2,1.25,su(q)));alvo.set(li(0,.15,q),.03,0);pedraU.uF.value=.6;nuU.uI.value=1.4;contra.intensity=3;contra.position.set(.5,1,-4);chave.intensity=.6;chave.position.set(-3,3,3);pol('#ffbd74',.4,[7,4,6],[0,0,0]);lente.foco=Math.max(.6,olho.z-.5);lente.abertura=.5;lente.raios=.5;lente.traco=.5;lente.exp=k(q,0,0,.25,1.1,.82,1.3,1,7);return}lascas.visible=false;
   inter.visible=true;const y=(p-.115)/.885;iu.uI.value=k(y,0,1.6,.1,1.1,.9,1.0,1,.5);
   // quatro enquadramentos: olho, asa, pernas, afastamento
   const c=[[.02,[.38,.12,.08],[.1,.02,1.05],[-.24,.0],.05],[.27,[.38,.12,.08],[.42,.05,.78],[-.22,0],.05],[.36,[-.33,.36,-.18],[-.35,.62,1.0],[.24,.02],0],[.56,[-.33,.36,-.18],[-.62,.42,.98],[.24,.02],0],[.65,[.36,-.24,.06],[.55,-.42,1.15],[-.22,0],0],[.84,[.36,-.24,.06],[.16,-.40,1.3],[-.22,0],0],[1,[-.12,.02,0],[-.2,.12,3.3],[-.02,0],0]];
   let i=0;while(i<c.length-2&&y>=c[i+1][0])i++;const A=c[i],B=c[i+1],s=su(cl((y-A[0])/(B[0]-A[0]))),mi=(a,b)=>a.map((v,j)=>li(v,b[j],s)),f=mi(A[1],B[1]),o=mi(A[2],B[2]),d=mi(A[3],B[3]);alvo.set(...f);olho.set(...f).add(tmp.set(...o).multiplyScalar(nar()?1.35:1));tmp.subVectors(alvo,olho).normalize();const dist=olho.distanceTo(alvo);
   const dir=V3().crossVectors(tmp,cam.up).normalize(),alt_=V3().crossVectors(dir,tmp),vh=2*Math.tan(Math.PI/12)*dist;const ox=nar()?0:d[0]*vh*as,oy=nar()?-.17*vh:0;[olho,alvo].forEach(q=>q.addScaledVector(dir,-ox).addScaledVector(alt_,oy));olho.x+=e.mx*.05*dist;olho.y+=e.my*.04*dist;
   lente.foco=dist*(1+Math.sin(cl((y-A[0])/(B[0]-A[0]))*Math.PI)*((B[1][0]!==A[1][0])?.35:0))-.02;lente.abertura=k(y,0,3.2,.06,1.5,.88,1.35,1,.7);iu.uL.value.set(k(y,0,.05,.32,.12,.4,-.12,.58,-.05,.68,.1,1,.1),nar()?.95:.92);
   peca.rotation.set(e.gy*.3,e.gx*.3,0);chave.intensity=1.5;chave.position.set(-2+4*de(.3,.4,y),3,2.6);contra.intensity=6.5;contra.position.set(iu.uL.value.x*4,2.6,-2.6);contra.color.set('#ffc06a');mao.intensity=1.3;mao.position.set(alvo.x+e.mx,alvo.y+e.my,olho.z*.6);
   pol('#ffb45a',.5,[2.4,1.6,2.2],[alvo.x,alvo.y,0],.42);lente.exp=k(y,0,7,.05,1.2,.93,1.15,1,.0);lente.brilho=.75;lente.raios=0;lente.traco=.12;lente.sombra.set('#0a0200');lente.sat=.98;som.perto=1;som.dentro=1};
  // 5. Poeira de luz
  F[5]=(p,e)=>{peca.visible=nuv.visible=true;scan.value=k(p,.06,.75,.34,-1.15);inseto.visible=p<.35;nu.uG.value=k(p,.34,0,.66,1);nu.uR.value=k(p,.80,0,.985,1);nu.uGiro.value=e.tempo*.06+p*2.4;nu.uI.value=k(p,0,1,.5,1,.9,1.15);
   const q=de(.34,.66,p),r=de(.8,.98,p);peca.rotation.set(li(li(.08,.62,q),.1,r)+e.gy*.4,li(p*1.5,p*1.1,q)+e.gx*.6,li(0,-.28,q)*(1-r));olho.set(e.mx*.1,e.my*.08,k(p,0,3.3,.34,3.6,.66,6.8,.8,6.3,1,6.6)*(nar()?1.35:1));alvo.set(0,0,0);const ox=nar()?0:k(p,0,-.18,.3,-.2,.5,0);{const vh=2*Math.tan(Math.PI/12)*olho.z*as;olho.x+=ox*vh;alvo.x+=ox*vh}
   chave.intensity=k(p,0,.7,.35,.5);chave.color.set('#b9d2df');chave.position.set(-2,3,3);contra.intensity=4.5;contra.position.set(2,2,-3);pol('#ffb870',.16,[9,6,7],[0,0,0]);lente.foco=olho.z-k(p,.3,0,.66,.2);lente.abertura=k(p,0,.5,.4,.3,.66,.5,1,.2);lente.exp=k(p,0,0,.05,1.2,.985,1.3,1,1.6);lente.brilho=1.15;lente.traco=.32;lente.sombra.set('#02060a')};
  // 6. Sala
  F[6]=(p,e)=>{peca.visible=pedra.visible=lascas.visible=inseto.visible=sala.visible=true;const q=cl(e.p6);const m=nar()?.56:.66,x=0,fl=Math.sin(e.tempo*.7)*.035;peca.scale.setScalar(m);peca.position.set(x,(nar()?.72:.42)+fl,0);peca.rotation.set(.06+e.gy,-.25+Math.sin(e.tempo*.16)*.55+e.gx,.04);espelho.scale.set(m,-m,m);espelho.position.set(x,-2.36-peca.position.y,0);espelho.rotation.set(-peca.rotation.x,peca.rotation.y,-peca.rotation.z);
   olho.set(e.mx*.35,.05+e.my*.12,k(q,0,6.6,1,6.1)*(nar()?1.25:1));alvo.set(0,nar()?-.2:-.28,0);cone.visible=true;lu.uI.value=k(q,0,.5,.5,1.1);lu.uT.value=e.tempo;pedraU.uF.value=.7;pedraU.uFrente.value=.03;nuU.uI.value=1.25;pedraM.envMapIntensity=.8;chave.intensity=2.4;chave.position.set(.3,6,.8);contra.intensity=3.2;contra.position.set(.4,3,-3.4);mao.intensity=2;mao.position.set(e.mx*2.4,e.my*1.6,2.4);
   poe(.25,2.9,-3.6,4.2,.32,.05);pol('#ffc98c',.45,[4,5,4],[0,.8,0],.8);lente.foco=olho.z-.55;lente.abertura=.42;lente.raios=.28;lente.traco=.3;lente.exp=k(q,0,1.4,.25,1.2);lente.sombra.set('#020508');som.solo=1};

  const DP=[Math.min(devicePixelRatio||1,1.5),1,.85,.7,.58].filter((d,i,a)=>!i||d<a[i-1]);let qi=0,sm=0,ct=0;
  function tamanho(){const w=innerWidth,h=canvas.clientHeight||innerHeight;g3.setPixelRatio(DP[qi]);g3.setSize(w,h,false);tam(u_);W=u_.x;H=u_.y;pos.tamanho(W,H,qi<2?4:qi<3?2:0);qRef=qi<2?.6:.45;cam.aspect=as=w/h;for(const o of[iu,eu,nu])o.uAs.value=as;tu.uA.value=3.2;pu.uH.value=nu.uH.value=H}
  tamanho();addEventListener('resize',tamanho);
  const AN=[V3(.38,.13,.1),V3(-.36,.4,-.2),V3(.43,-.26,.08)],ret={som,ancora:[],cena:0};
  function quadro(e){const i=Math.min(6,Math.floor(e.t)),p=Math.min(1,e.t-i);base();som.solo=som.dentro=0;
   fu.uT.value=pu.uT.value=iu.uT.value=nu.uT.value=e.tempo;nu.uM.value.set(e.cx,e.cy);F[i](p,e);
   const t=e.tempo,b=e.calmo?0:.0035*olho.distanceTo(alvo);olho.x+=b*(Math.sin(t*.83)+.5*Math.sin(t*2.1));olho.y+=b*(Math.cos(t*.71)+.5*Math.sin(t*1.7+1));cam.position.copy(olho);cam.lookAt(alvo);if(cam.fov!==tq){tq=cam.fov}cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
   if(pedra.visible&&nuU.uI.value>0){nucleo.visible=true;tmp.subVectors(alvo,olho).normalize();const sc=peca.scale.x;nucleo.position.copy(peca.position).addScaledVector(tmp,.5*sc);nucleo.scale.setScalar(sc*.80);nucleo.quaternion.copy(cam.quaternion)}if(estre.visible){tmp.set(0,0,-.9).project(cam);eu.uC.value.set(tmp.x,tmp.y)}
   if(sol.visible){sol.quaternion.copy(cam.quaternion);tmp.copy(sol.position).project(cam);lente.sol.set(cl(tmp.x*.5+.5,-.3,1.3),cl(tmp.y*.5+.5,-.3,1.3))}pedraU.uLuzV.value.copy(contra.position).multiplyScalar(1).applyMatrix4(cam.matrixWorldInverse);
   peca.updateMatrixWorld();if(i===4)ret.ancora=AN.map(a=>{tmp.copy(a).applyMatrix4(peca.matrixWorld).project(cam);return[(tmp.x*.5+.5)*innerWidth,(-tmp.y*.5+.5)*(canvas.clientHeight||innerHeight)]});
   lente.foco=Math.max(.12,lente.foco);naCena=true;const antes=g3.autoClear;pos.render(cena,cam,lente,t);naCena=false;ret.cena=i;ret.p=p;
   if(e.medir&&e.dt<.25){sm+=e.dt;if(++ct===50){if(sm/50>.031&&qi<DP.length-1){qi++;tamanho()}else if(sm/50>.13&&qi===DP.length-1)ret.lento=true;sm=ct=0}}return ret}
  // Ensaio: compila cada cena antes da estreia
  const e0={t:0,entrada:1,mx:0,my:0,cx:9,cy:9,gx:0,gy:0,tempo:0,dt:.016,p6:1};let n=0;for(const t of[.3,1.4,2.55,3.5,4.05,4.4,5.3,5.6,6]){quadro({...e0,t});prog(.8+.2*(++n/9));await new Promise(r=>setTimeout(r,0))}
  return{quadro,get qualidade(){return DP[qi]}};
}
