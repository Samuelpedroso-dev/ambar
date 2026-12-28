// Seis camadas em sincronia, um filtro que afunda tudo na resina e o zumbido do inseto ao vivo.
const CAM=['floresta','queda','tempo','luz','dentro','poeira'],FX=['impacto','subida','mergulho','corte','vidro'];
let c,mestre,filtro,g={},fx={},zum,ligado=false,pronto=null;
const V=(p,v,t=.25)=>p.setTargetAtTime(v,c.currentTime,t);
async function carregar(){
  c=new AudioContext();mestre=c.createGain();mestre.gain.value=0;const comp=c.createDynamicsCompressor();comp.threshold.value=-9;comp.ratio.value=8;comp.attack.value=.004;mestre.connect(comp).connect(c.destination);
  filtro=c.createBiquadFilter();filtro.type='lowpass';filtro.frequency.value=18000;filtro.Q.value=.6;filtro.connect(mestre);
  const ler=async n=>c.decodeAudioData(await (await fetch(`som/${n}.mp3`)).arrayBuffer());
  const t=c.createGain(),lp=c.createBiquadFilter(),pan=c.createStereoPanner(),am=c.createGain(),lf=c.createOscillator(),lg=c.createGain();t.gain.value=0;lp.type='bandpass';lp.frequency.value=900;lp.Q.value=.5;am.gain.value=.75;lf.frequency.value=31;lg.gain.value=.25;lf.connect(lg).connect(am.gain);lf.start();
  const os=[148,149.6,297,445].map((h,i)=>{const o=c.createOscillator(),a=c.createGain();o.type='sawtooth';o.frequency.value=h;a.gain.value=[.5,.5,.25,.12][i];o.connect(a).connect(am);o.start();return[o,h]});am.connect(lp).connect(t).connect(pan).connect(filtro);zum={t,lp,pan,os};
  const bs=await Promise.all(CAM.map(ler));const ini=c.currentTime+.1;
  bs.forEach((b,i)=>{const s=c.createBufferSource(),a=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.12;s.loopEnd=.12+32*60/72;a.gain.value=0;s.connect(a).connect(CAM[i]==='floresta'||CAM[i]==='queda'?filtro:mestre);s.start(ini,.12);g[CAM[i]]=a});
  (await Promise.all(FX.map(ler))).forEach((b,i)=>fx[FX[i]]=b);
}
export async function ligar(v){if(v){pronto??=carregar();c?.resume();ligado=true;await pronto;await c.resume()}ligado=v;if(!c)return;V(mestre.gain,v?1:0,v?.5:.12)}
export const ativo=()=>ligado;
document.addEventListener('visibilitychange',()=>{if(c&&ligado)document.hidden?c.suspend():c.resume()});
export function toca(n,v=.8,q=1){if(!ligado||!fx[n])return;const s=c.createBufferSource(),a=c.createGain();s.buffer=fx[n];s.playbackRate.value=q;a.gain.value=v;s.connect(a).connect(mestre);s.start()}
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),r=(t,a,b,c_,d)=>cl(Math.min((t-a)/(b-a),(d-t)/(d-c_)));
export function mistura(t,s,vel){
  if(!ligado||!g.luz)return;
  V(g.luz.gain,.95*Math.max(r(t,-1,-.5,.7,1.0),r(t,5.72,6.05,20,21)),.5);
  V(g.floresta.gain,1.25*Math.max(r(t,.95,1.15,1.95,2.1),.6*r(t,2,2.1,2.55,2.75)),.4);
  V(g.queda.gain,1.05*r(t,1.7,2.2,2.6,2.93),.4);
  V(g.tempo.gain,1.0*r(t,3.0,3.3,3.93,4.05),.35);
  V(g.dentro.gain,1.25*r(t,4.04,4.2,4.93,5.12),.5);
  V(g.poeira.gain,1.05*r(t,4.95,5.25,5.8,6.05),.5);
  V(filtro.frequency,18000*Math.pow(260/18000,s.abafa||0),.18);
  V(zum.t.gain,(s.buzina||0)*(.03+.10*(s.perto||0)),.06);V(zum.pan.pan,cl(s.panX||0,-1,1),.08);zum.os.forEach(([o,h],i)=>V(o.frequency,h*(1+.10*(s.perto||0)+.03*Math.sin(t*90+i)+cl(Math.abs(vel)/120)*.1),.08));
}
export const nivel=()=>c&&mestre;
