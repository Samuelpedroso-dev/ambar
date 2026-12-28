# Trilha original de Âmbar. Seis camadas de 8 compassos a 72 bpm, em laço perfeito (tudo é circular).
import numpy as np, soundfile as sf, sys, os
SR=44100; BPM=72; BEAT=60/BPM; L=int(round(32*BEAT*SR)); T=L/SR
rng=np.random.default_rng(7); OUT=sys.argv[1]
mid=lambda n:440*2**((n-69)/12)
def add(buf,t0,x):
    i=(int(t0*SR)+np.arange(len(x)))%len(buf); np.add.at(buf,i,x)
def env(d,a,r):
    n=int((d+r)*SR); t=np.arange(n)/SR; e=np.minimum(1,t/a); e=e*e*(3-2*e); k=t>d; e[k]*=np.exp(-(t[k]-d)/(r/4)); 
    f=int(.02*SR); e[-f:]*=np.linspace(1,0,f); return t,e
def tone(f,d,parts,a=.3,r=1.2,vib=0,vr=5,det=0):
    t,e=env(d,a,r); y=np.zeros_like(t); ph=rng.random()*6.28
    v=vib*np.sin(2*np.pi*vr*t+ph)*np.minimum(1,t/1.2) if vib else 0
    for m,g in parts:
        if f*m<9000: y+=g*np.sin(2*np.pi*f*m*(1+det)*t+v*m+rng.random()*6.28)
    return y*e
ORG=[(.5,.35),(1,1),(2,.62),(3,.26),(4,.34),(6,.1),(8,.09)]; FL=[(1,1),(2,.22),(3,.08)]
def saw(cut,p=1): return [(n,(1/n**p)/(1+(n)**2/cut**2)) for n in range(1,22)]
def choir_parts(f): 
    out=[]
    for n in range(1,26):
        h=f*n; g=sum(a*np.exp(-((h-c)/w)**2) for c,w,a in[(620,140,1),(1080,170,.55),(2700,350,.16),(300,200,.6)]); out.append((n,g*(1/n**.35)))
    return out
CH=[[38,50,57,62,65,69,76],[34,46,53,58,62,65,69],[33,45,53,57,60,65,72],[36,48,55,60,64,67,74]]; BAR=4*BEAT
def noise(lo,hi,sl=0,n=L,seed=0):
    r=np.random.default_rng(seed); X=np.fft.rfft(r.standard_normal(n)); f=np.fft.rfftfreq(n,1/SR); w=np.exp(-(np.log2(np.maximum(f,1)/np.sqrt(lo*hi))/np.log2(hi/lo)*2)**2)
    y=np.fft.irfft(X*w,n); return y/np.abs(y).max()
def slow(per,seed,n=L):
    r=np.random.default_rng(seed); X=np.zeros(n//2+1,complex); k=max(2,int(n/SR/per)); X[1:k]=r.standard_normal(k-1)+1j*r.standard_normal(k-1); y=np.fft.irfft(X,n); y-=y.min(); return y/y.max()
def rev(x,dec=4.5,bright=.5,wet=.6,pre=.02,n=None):
    n=len(x); m=min(n,int(dec*1.3*SR)); out=[]
    for ch in range(2):
        r=np.random.default_rng(90+ch); h=np.zeros(n); t=np.arange(m)/SR; h[:m]=r.standard_normal(m)*np.exp(-6.2*t/dec); H=np.fft.rfft(h); f=np.fft.rfftfreq(n,1/SR)
        H*=1/(1+(f/(900+5200*bright))**2)*(f/(f+90)); y=np.fft.irfft(np.fft.rfft(np.roll(x,int((pre+ch*.007)*SR)))*H,n); out.append(y)
    s=np.stack(out,1); s*=np.sqrt((x**2).mean()/((s**2).mean()+1e-12)); return s*wet+np.stack([x,x],1)*(1-wet)
def save(name,s,rms=.13,loop=True):
    s=s-s.mean(0); s*=rms/np.sqrt((s**2).mean()); s=np.tanh(s*1.1)/1.1; pk=np.abs(s).max(); 
    if pk>.92: s*=.92/pk
    if loop: g=int(.12*SR); s=np.concatenate([s[-g:],s,s[:g]])
    sf.write(f'{OUT}/{name}.wav',s,SR); print(name,'rms',round(float(np.sqrt((s**2).mean())),3),'pico',round(float(np.abs(s).max()),3),round(len(s)/SR,2),'s')
Z=lambda:np.zeros(L)
def pad(parts_f,vo,g=1,a=1.6,r=2.2,vib=0,dets=(0,)):
    b=Z()
    for c in range(4):
        for i in vo:
            f=mid(CH[c][i])
            for d in dets: add(b,c*2*BAR,g*tone(f,2*BAR-.2,parts_f(f),a,r,vib,4.6+rng.random(),d))
    return b
# 1. Floresta: vento, cigarras distantes, harpa rara
v=noise(180,900,seed=1)*(.35+.65*slow(5,2)); f2=noise(2500,7000,seed=3)*(.1+.5*slow(7,4)**2)
t=np.arange(L)/SR; cig=Z()
for k,(fr,am) in enumerate([(3950,.05),(4420,.035),(5230,.022)]): cig+=am*np.sin(2*np.pi*round(fr*T)/T*t)*(.5+.5*np.sin(2*np.pi*round((27+k*4)*T)/T*t))**3*slow(4,10+k)**2
harp=Z()
for k,(b,n) in enumerate([(0,74),(3.5,69),(8,77),(11,74),(16,72),(18.5,69),(22,76),(24,67),(29,74)]):
    tt=np.arange(int(3.5*SR))/SR; f=mid(n); add(harp,b*BEAT,.5*sum(np.sin(2*np.pi*f*m*tt)*np.exp(-tt*(1.4+m*.9))/m**1.5 for m in range(1,7)))
base=pad(lambda f:FL,[1,2,4],.25,2.5,3)
save('floresta',rev(v*.55+f2*.12+cig*.8+harp*.32+base*.22,5,.6,.5),.075)
# 2. Queda: coração, tremolo grave, tensão
b=Z()
for k in range(16):
    for off,g in((0,1),(.27,.65)):
        tt=np.arange(int(.5*SR))/SR; add(b,k*2*BEAT+off,g*np.sin(2*np.pi*(46*tt+22*(1-np.exp(-tt*24))/24))*np.exp(-tt*9)*3.2)
st=pad(lambda f:saw(5,1),[0,1,2],.4,1.4,1.5,.02,(-.004,.0035,.001)); trem=.55+.45*np.sin(2*np.pi*round(9.6*T)/T*t); 
hi=Z()
for c in range(4): add(hi,c*2*BAR,.22*tone(mid([86,85,84,86][c]),2*BAR,saw(4,1.2),3,2,.03))
save('queda',rev(b*.9+st*trem*.9+hi*.5+noise(60,200,seed=8)*.8*slow(3,9),4,.35,.5),.12)
# 3. Tempo: ostinato de órgão em semicolcheias, relógio
arp=Z(); pat=[1,3,4,5,4,3,5,6]
for s in range(128):
    c=(s//32)%4; n=CH[c][pat[s%8]]+12; g=.75+.25*(s%4==0); add(arp,s*BEAT/4,g*tone(mid(n),BEAT/4*.9,FL+[(4,.2),(6,.07)],.012,.35))
tk=Z()
for s in range(64):
    tt=np.arange(int(.05*SR))/SR; add(tk,s*BEAT/2,(1 if s%2==0 else .55)*np.sin(2*np.pi*(2500 if s%2==0 else 1900)*tt)*np.exp(-tt*170))
ob=pad(lambda f:ORG,[0,1,2],.55,1.2,1.6); st=pad(lambda f:saw(7),[3,4,5],.3,2.5,2,.03,(-.004,.004))
save('tempo',rev(arp*.8+ob*.75+st*.6+tk*.5,5,.6,.48),.14)
# 4. Luz: órgão pleno, cordas, coro
ob=pad(lambda f:ORG,[0,1,2,3,4,5],.62,.9,2); st=pad(lambda f:saw(9),[2,3,4,5,6],.34,1.8,2.4,.035,(-.005,.0045,.001)); co=pad(choir_parts,[3,4,5,6],.42,1.6,2.4,.045,(-.003,.004))
sub=pad(lambda f:[(1,1),(2,.3)],[0],1.2,.6,1); mel=Z()
for b0,d,n in[(0,3,81),(3,1,79),(4,4,77),(8,3,81),(11,1,82),(12,4,77),(16,3,84),(19,1,81),(20,4,79),(24,3,76),(27,1,79),(28,4,74)]: add(mel,b0*BEAT,.5*tone(mid(n),d*BEAT*.97,saw(8,1.1),.35,1.6,.04,5.3,.001)+.3*tone(mid(n-12),d*BEAT*.97,choir_parts(mid(n-12)),.3,1.6,.05))
save('luz',rev(ob+st*.9+co*.8+sub*.7+mel*.62,6.5,.65,.55),.17)
# 5. Dentro: vidro submerso
g=Z()
for k in range(18):
    n=[74,77,81,69,86,72,79,65,84][k%9]; f=mid(n); tt=np.arange(int(6*SR))/SR; b0=(k*1.777)%32
    add(g,b0*BEAT,.35*sum(a*np.sin(2*np.pi*f*m*tt)*np.exp(-tt*q) for m,a,q in[(1,1,.8),(2.76,.35,1.6),(5.4,.12,3)])*np.minimum(1,tt/.01))
dr=pad(lambda f:[(1,1),(2,.4),(3,.12)],[0,1,2],.6,2.5,3); bo=noise(120,420,seed=20)*(.2+.8*slow(1.3,21)**2)
save('dentro',rev(g*.7+dr*.7+bo*.22,7,.35,.68),.10)
# 6. Poeira: coro alto e brilho
co=pad(lambda f:choir_parts(f*2) ,[3,4,5],.4,2.4,3,.05,(-.003,.003,0)); hc=Z()
for c in range(4):
    for i in(3,5,6): f=mid(CH[c][i]+12); add(hc,c*2*BAR,.3*tone(f,2*BAR-.2,choir_parts(f),2.4,3,.05,4.8,.002))
sp=Z()
for k in range(90): f=mid(rng.choice([86,89,93,98,81,101])); tt=np.arange(int(1.2*SR))/SR; add(sp,rng.random()*T,.09*rng.random()*np.sin(2*np.pi*f*tt)*np.exp(-tt*4.5))
save('poeira',rev(hc*.9+co*.35+sp*1.4+pad(lambda f:ORG,[0,1,2],.4,1.6,2.4)*.7,7,.8,.62),.12)
# Efeitos
def one(n): return np.zeros(int(n*SR))
def fx(name,x,dec,br,wet,rms): 
    s=rev(np.concatenate([x,np.zeros(int(dec*.8*SR))]),dec,br,wet); f=int(.4*SR); s[-f:]*=np.linspace(1,0,f)[:,None]; s*=rms/np.abs(s).max(); sf.write(f'{OUT}/{name}.wav',s,SR); print(name,round(len(s)/SR,2),'s')
tt=np.arange(int(3*SR))/SR; e=np.minimum(1,tt/.03)*np.exp(-tt*1.5); br=sum(np.sin(2*np.pi*f*n*(1+d)*tt+n)*(1/n)/(1+(n/(3+9*np.exp(-tt*2.2)))**4) for f in(36.7,73.4,110.1) for d in(-.004,.005) for n in range(1,18))
fx('impacto',br*e*.25+2.4*np.sin(2*np.pi*(33*tt+70*(1-np.exp(-tt*16))/16))*np.exp(-tt*2.2)+np.random.default_rng(3).standard_normal(len(tt))*np.exp(-tt*38)*.5,5.5,.4,.5,.9)
n=int(3*SR); tt=np.arange(n)/SR; w=noise(300,2600,n=n,seed=30); q=(tt/3)**2.6; fx('subida',w*q*.8+sum(np.sin(2*np.pi*f*(tt+tt**2*.16))*q*.16 for f in(146.8,220,293.7,440)),3,.7,.45,.7)
n=int(2.6*SR); tt=np.arange(n)/SR; w=noise(90,700,n=n,seed=31); bub=np.zeros(n)
for k in range(26):
    t0=int((.5+1.7*rng.random())*SR); m=int(.13*SR); u=np.arange(m)/SR; f0=180+rng.random()*500; bub[t0:t0+m]+=.35*np.sin(2*np.pi*(f0*u+f0*5*u*u))*np.sin(np.pi*u/.13)**2
fx('mergulho',w*np.sin(np.pi*np.minimum(1,tt/1.5))**2*1.3+bub+np.sin(2*np.pi*(70*tt-9*tt*tt))*np.exp(-tt*1.3)*.8,4,.3,.5,.85)
n=int(1.1*SR); tt=np.arange(n)/SR; fx('corte',noise(500,5000,n=n,seed=33)*np.exp(-((tt-.42)/.16)**2),2.4,.7,.5,.45)
tt=np.arange(int(3*SR))/SR; fx('vidro',sum(a*np.sin(2*np.pi*f*tt)*np.exp(-tt*d) for f,a,d in[(1174.7,1,1.6),(1760,.6,2),(3241,.35,3.4),(5120,.2,5)])*np.minimum(1,tt/.003),4,.8,.55,.5)
