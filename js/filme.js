import {criarMundo} from './mundo.js';
import * as S from './som.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],raiz=document.documentElement;
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,{gsap,SplitText,Lenis}=window;gsap.registerPlugin(SplitText);history.scrollRestoration='manual';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

/* Sem placa de vídeo: o filme segue com quadros fixos, em fusão e movimento lento */
const QT=[0,.62,1.14,1.46,1.8,2.15,2.5,2.62,2.84,3.18,3.5,3.8,4.06,4.26,4.52,4.76,4.96,5.18,5.62,5.86,6.3];let quadros=null;
function semPlaca(){mundo=null;$('#palco')?.remove();const d=document.createElement('div');d.id='quadros';d.setAttribute('aria-hidden','true');quadros=QT.map((t,i)=>{const m=new Image();m.src=`quadros/${String(i).padStart(2,'0')}.jpg`;m.alt='';d.append(m);return m});document.body.prepend(d);
  const a=document.createElement('p');a.className='semplaca';a.textContent='Seu navegador está sem aceleração gráfica, então o filme aparece em quadros. Ligue a aceleração nas configurações para ver em 3D.';$('#porta .acoes').after(a)}
function projeta(t){let i=0;while(i<QT.length-1&&t>=QT[i+1])i++;const a=QT[i],b=QT[i+1]??7,q=cl((t-a)/(b-a)),corte=Math.floor(a)!==Math.floor(b),f=cl((q-(corte?.8:.55))/(corte?.2:.45));quadros.forEach((m,j)=>{const v=j===i?(corte?1-f:1):j===i+1?(corte?0:f):0;m.style.opacity=v*e.entrada;if(v>0)m.style.transform=`scale(${1.03+.05*(j===i?.35+q*.65:q*.35)})`})}

/* Estreia */
const carga={v:0},prog=v=>gsap.to(carga,{v,duration:1.1,overwrite:true,ease:'power2.out',onUpdate:()=>raiz.style.setProperty('--c',carga.v)});
async function modelo(p){const r=await fetch('modelo/ambar.glb');if(!r.ok)throw Error('modelo '+r.status);const n=+r.headers.get('content-length')||1.8e6,l=r.body.getReader(),ps=[];let k=0;for(;;){const{done,value}=await l.read();if(done)break;ps.push(value);k+=value.length;p(cl(k/n))}return new Blob(ps).arrayBuffer()}
let mundo=null,aberto=false;const e={t:0,dt:.016,tempo:0,mx:0,my:0,cx:9,cy:9,gx:0,gy:0,entrada:0,p6:0,medir:false,calmo};
try{mundo=await criarMundo($('#palco'),prog,modelo)}catch(x){console.warn('3D indisponível, seguindo com quadros do filme',x);semPlaca()}
prog(1);$('#comSom').disabled=$('#semSom').disabled=false;

const lenis=new Lenis({lerp:calmo?1:.075,wheelMultiplier:.85,touchMultiplier:1.3});lenis.stop();gsap.ticker.lagSmoothing(0);
const somUI=async v=>{$('#som').textContent=v?'Desligar o som':'Ligar o som';$('#som').setAttribute('aria-pressed',v);await S.ligar(v)};
async function entrar(som){if(aberto)return;aberto=true;if(som)await Promise.race([somUI(true),new Promise(r=>setTimeout(r,2500))]);scrollTo(0,0);const d=calmo?.01:1;
  S.toca('subida',.5);setTimeout(()=>S.toca('impacto',.75),calmo?0:2700);
  gsap.timeline().to('#porta>*:not(.horizonte)',{opacity:0,filter:'blur(10px)',duration:.9*d,stagger:.08},0).to('#porta',{opacity:0,duration:1.6*d,ease:'power1.inOut'},.7*d).set('#porta',{display:'none'})
   .to(e,{entrada:1,duration:5.2*d,ease:'sine.inOut'},.6*d).add(()=>{lenis.start();e.medir=true},2.2*d).to(['header','#capitulos'],{autoAlpha:1,duration:1.4*d},3.4*d).fromTo(ab,{opacity:0,filter:'blur(14px)',y:12},{opacity:1,filter:'blur(0px)',y:0,duration:1.5*d,stagger:.09*d,ease:'power2.out'},3.1*d).set(ab,{clearProps:'filter'})}
$('#comSom').onclick=()=>entrar(true);$('#semSom').onclick=()=>entrar(false);$('#som').onclick=()=>somUI(!S.ativo());

/* Montagem dos textos, tudo numa linha do tempo em unidades de cena */
gsap.set(['header','#capitulos'],{autoAlpha:0});
const partes=el=>SplitText.create(el,{type:'words',wordsClass:'p'}).words,ab=[...partes('h1'),$('.abertura p')];gsap.set(ab,{opacity:0});
const tl=gsap.timeline({paused:true,defaults:{ease:'none'}});
const surge=(w,a,b,y=16)=>{const n=w.length,d=Math.min(.05,(b-a)*.3);tl.fromTo(w,{opacity:0,filter:'blur(16px)',y},{opacity:1,filter:'blur(0px)',y:0,duration:d,stagger:{amount:d*.9},ease:'power2.out'},a).to(w,{opacity:0,filter:'blur(12px)',y:-y*.6,duration:d*.8,stagger:{amount:d*.4},ease:'power2.in'},b-d*1.2)};
tl.fromTo('.abertura',{opacity:1,y:0},{opacity:0,y:-40,duration:.2,ease:'power1.in'},.22);
$$('.fala').forEach(f=>{const[a,b]=f.dataset.t.split(',').map(Number);surge(partes(f),a,b)});
$$('.nota').forEach(f=>{const[a,b]=f.dataset.t.split(',').map(Number);surge([f.children[0]],a,b,40);surge(partes(f.children[1]),a+.015,b)});
{const f=$('.lado'),[a,b]=f.dataset.t.split(',').map(Number);surge(partes(f.children[0]),a,b,26);surge([f.children[1]],a+.05,b)}
$$('.marcos p').forEach(m=>{const[a,b]=m.dataset.m.split(',').map(Number);tl.fromTo(m,{opacity:0,filter:'blur(8px)'},{opacity:1,filter:'blur(0px)',duration:.025},a).to(m,{opacity:0,filter:'blur(8px)',duration:.02},b-.02)});
tl.fromTo('#conta',{opacity:0,filter:'blur(24px)',scale:1.12},{opacity:1,filter:'blur(0px)',scale:1,duration:.05,ease:'power2.out'},3.06).to('#conta',{opacity:0,filter:'blur(24px)',scale:1.08,duration:.04},3.92);
tl.fromTo(partes('.convite h2'),{opacity:0,filter:'blur(18px)',y:22},{opacity:1,filter:'blur(0px)',y:0,duration:.16,stagger:.04,ease:'power2.out'},6.1).fromTo('#f',{autoAlpha:0,y:24},{autoAlpha:1,y:0,duration:.14,ease:'power2.out'},6.26);
tl.fromTo(raiz,{'--lb':0},{'--lb':1,duration:.12,ease:'sine.inOut'},.86).to(raiz,{'--lb':0,duration:.12,ease:'sine.inOut'},5.94).to({},{duration:.01},6.99);

/* Rolagem vira tempo de cena */
const secs=$$('main>section'),qs=$$('.q'),links=$$('#capitulos a');let tops=[];const medir=()=>{tops=secs.map(s=>s.offsetTop);tops.push(tops.at(-1)+secs.at(-1).offsetHeight-innerHeight*.9)};medir();addEventListener('resize',medir);
const emT=y=>{let i=0;while(i<6&&y>=tops[i+1])i++;return i+cl((y-tops[i])/(tops[i+1]-tops[i]),0,.9999)},emY=t=>{const i=Math.min(6,Math.floor(t));return tops[i]+(tops[i+1]-tops[i])*(t-i)};
const PARADA=[0,1.12,2.09,3.1,4.2,5.12,6.62];
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',x=>{x.preventDefault();passar(false);const i=secs.indexOf($(a.getAttribute('href'))),y=emY(PARADA[i]);
  if(calmo||Math.abs(y-scrollY)<innerHeight)return lenis.scrollTo(y,{immediate:calmo});
  S.toca('corte',.6);gsap.timeline().to(veu,{v:0,duration:.45,ease:'power2.in'}).add(()=>{lenis.scrollTo(y,{immediate:true,force:true});cenaAnt=-1;tAnt=PARADA[i]}).to(veu,{v:1,duration:1.1,ease:'power2.out'},'+=.12')}));
const veu={v:1};

/* Deixar o filme passar */
let passando=false;const RITMO=[13,17,17,19,30,20,6];
function passar(v){passando=v&&!calmo||v;$('#passa').textContent=passando?'Pausar o filme':'Deixar o filme passar';$('#passa').setAttribute('aria-pressed',passando);if(!passando)lenis.scrollTo(scrollY,{immediate:true,force:true})}
$('#passa').onclick=()=>{if(!passando&&e.t>6.5){lenis.scrollTo(0,{immediate:true,force:true})}passar(!passando)};
for(const n of['wheel','touchstart'])addEventListener(n,()=>passando&&passar(false),{passive:true});addEventListener('keydown',x=>{if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(x.key))passando&&passar(false)});

/* Mão do espectador */
let ax=0,ay=0,arr=null,vx=0,vy=0;
addEventListener('pointermove',p=>{const nx=p.clientX/innerWidth*2-1,ny=1-p.clientY/innerHeight*2;if(p.pointerType==='mouse'){ax=nx;ay=ny;e.cx=nx;e.cy=ny}if(arr){vx+=(p.clientX-arr[0])*.0008;vy+=(p.clientY-arr[1])*.0005;arr=[p.clientX,p.clientY]}});
addEventListener('pointerdown',p=>{if(p.pointerType==='mouse'&&!p.target.closest('a,button,select,label,footer')){arr=[p.clientX,p.clientY];getSelection()?.removeAllRanges()}});addEventListener('pointerup',()=>arr=null);
$('#f').addEventListener('submit',x=>{x.preventDefault();$('#aviso').textContent=`Seria ${$('#dia').value.toLowerCase()}, às ${$('#hora').value}. Como a exposição é fictícia, nada foi enviado.`;S.toca('impacto',.5);S.toca('vidro',.5);if(!calmo)gsap.fromTo(giro,{v:0},{v:Math.PI*2,duration:4,ease:'expo.out',onComplete:()=>giro.v=0})});const giro={v:0};

/* Laço */
const br=n=>Math.round(n).toLocaleString('pt-BR'),pts=[[3.18,4e7],[3.40,2.6e6],[3.51,2.6e6],[3.63,3e5],[3.735,3e5],[3.87,1]],anos=t=>{if(t<=pts[0][0])return 4e7;for(let i=0;i<5;i++)if(t<pts[i+1][0]){const q=(t-pts[i][0])/(pts[i+1][0]-pts[i][0]);return pts[i][1]*Math.pow(pts[i+1][1]/pts[i][1],q)}return 0};
const DEIXAS=[[1.0,'corte',.7],[2.0,'corte',.6],[2.5,'mergulho',.9],[3.02,'impacto',.7],[3.80,'subida',.5],[4.05,'mergulho',.7],[4.18,'vidro',.32,1],[4.45,'vidro',.32,1.122],[4.70,'vidro',.32,.891],[5.06,'vidro',.4,.749],[5.36,'subida',.4],[5.58,'impacto',.55],[5.97,'impacto',.8],[6.1,'vidro',.4]];
let yA=0,vel=0,tAnt=0,cenaAnt=-1,relA='',rel=performance.now();const jan=$$('.nota').map(n=>n.dataset.t.split(',').map(Number)),fio=$('#fios path'),bola=$('#fios circle');
gsap.ticker.add(s=>{const ag=performance.now();e.dt=Math.min(.25,(ag-rel)/1000);rel=ag;
  if(passando&&aberto){const i=Math.min(6,Math.floor(e.t)),v=(tops[i+1]-tops[i])/RITMO[i];if(e.t>=6.62)passar(false);else lenis.scrollTo(scrollY+Math.max(1,v*e.dt)+(lenis._r||0),{immediate:true,force:true})}
  lenis.raf(s*1000);if(document.hidden)return;if(!calmo)e.tempo+=Math.min(.05,e.dt);
  const y=lenis.scroll??scrollY,k=1-Math.exp(-e.dt*5);vel+=((y-yA)*Math.min(2,.0167/Math.max(.004,e.dt))-vel)*k;yA=y;e.t=emT(y);e.p6=cl((e.t-6)/.6);
  if(!calmo){e.mx+=(ax-e.mx)*k*.55;e.my+=(ay-e.my)*k*.55}vx*=.94;vy*=.94;e.gx+=vx;e.gy+=vy;e.gy*=.97;if(!arr)e.gx*=1-e.dt*.35;
  const naTela=y<tops[7]+innerHeight*1.05;tl.time(e.t);
  const c=Math.floor(e.t);if(c!==cenaAnt||!naTela){qs.forEach((q,i)=>q.classList.toggle('on',i===c&&naTela));links.forEach((l,i)=>i===c?l.setAttribute('aria-current','true'):l.removeAttribute('aria-current'));cenaAnt=naTela?c:-1}
  raiz.style.setProperty('--pr',cl((c+(e.t-c))/7+.0));
  {const p=$('#palco')||$('#quadros');if(p)p.style.opacity=veu.v}
  if(aberto)for(const[t,n,v,q]of DEIXAS)if(tAnt<t&&e.t>=t&&e.t-tAnt<.3)S.toca(n,v,q);tAnt=e.t;
  if(c===3){const n=anos(e.t),x=n<1?'Agora':br(n);if(x!==relA)$('#conta').textContent=relA=x}
  if(!naTela&&aberto)return S.mistura(6.5,{},0);if(!mundo){quadros&&projeta(e.t);return S.mistura(e.t,{abafa:e.t>2.5&&e.t<3?cl((e.t-2.5)/.16):0},vel)}
  const g0=e.gx;e.gx+=giro.v;const r=mundo.quadro(e);e.gx=g0;if(r.lento){semPlaca();return}S.mistura(e.t,r.som,vel);
  const f=$('#fios'),i=jan.findIndex(([a,b])=>e.t>a+.02&&e.t<b-.035);if(c===4&&i>=0&&innerWidth>innerHeight){const[x0,y0]=r.ancora[i],b=$$('.nota h2')[i].getBoundingClientRect(),x1=i===1?b.left+b.width+18:b.left-22,y1=b.top+b.height*.55,q=cl((e.t-jan[i][0]-.02)/.03)*cl((jan[i][1]-.035-e.t)/.015);fio.setAttribute('d',`M${x0} ${y0}L${x0+(x1-x0)*q} ${y0+(y1-y0)*q}`);bola.setAttribute('cx',x0);bola.setAttribute('cy',y0);f.style.opacity=q*.85}else f.style.opacity=0;
});
window.__filme={e,emY,lenis,tl,get q(){return mundo?.qualidade}};
