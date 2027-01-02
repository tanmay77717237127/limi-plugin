"""Sound effects made in code, mixed low under voice.wav (and music.mp3 if there is one). Reads cues.json, writes mix.m4a"""
import json,os,subprocess
import numpy as np
SR=48000;J=json.load(open('cues.json'));D=J['end'];N=int(SR*D);bus=np.zeros(N);R=np.random.default_rng(5)
T=lambda d:np.arange(int(SR*d))/SR
def band(x,lo,hi):
    f=np.fft.rfftfreq(len(x),1/SR);X=np.fft.rfft(x);return np.fft.irfft(X*np.exp(-(np.clip(lo-f,0,None)/(lo*.3+1))**2-(np.clip(f-hi,0,None)/(hi*.3+1))**2),len(x))
nz=lambda d:R.standard_normal(int(SR*d));S=np.sin;P=2*np.pi
def tone(f,d,k):t=T(d);return S(P*f*t)*np.exp(-t*k)
def sweep(a,b,d,k=8):t=T(d);return S(P*np.cumsum(np.linspace(a,b,len(t)))/SR)*np.exp(-t*k)
def hann(x):return x*np.hanning(len(x))
def at(d,*p):
    o=np.zeros(int(SR*d))
    for t,x in p:
        i=int(t*SR);x=x[:len(o)-i];o[i:i+len(x)]+=x
    return o
FX={
'whoosh':lambda:hann(band(nz(.38),350,3200))*.55,'pop':lambda:sweep(700,380,.13,30)*.9,'ding':lambda:tone(1760,.9,6)*.4+tone(3520,.9,10)*.15,
'sparkle':lambda:at(1.2,*[(i*.06,tone(f,.8,8)*.22) for i,f in enumerate((1760,2217,2637,3520))]),'thud':lambda:sweep(130,55,.35,13)+band(nz(.35),60,500)*np.exp(-T(.35)*32)*.8,
'slam':lambda:sweep(170,50,.4,11)+band(nz(.4),90,2500)*np.exp(-T(.4)*24),'click':lambda:band(nz(.05),1500,7000)*np.exp(-T(.05)*130)*1.5,'tick':lambda:at(1.05,(0,tone(2100,.05,90)*.5),(.5,tone(1700,.05,90)*.5)),
'step':lambda:at(.8,*[(i*.26,sweep(140,70,.12,34)*.7) for i in range(3)]),'buzz':lambda:np.sign(S(P*150*T(.32)))*.16*np.hanning(int(SR*.32))**.3,'boing':lambda:S(P*np.cumsum(260+150*S(P*9*T(.5))*np.exp(-T(.5)*5))/SR)*np.exp(-T(.5)*7)*.7,
'cash':lambda:at(.9,(0,band(nz(.06),1500,7000)*.6),(.09,tone(2350,.7,7)*.35+tone(3130,.7,8)*.3)),'alarm':lambda:at(1.2,*[(i*.15+(.25 if i>2 else 0),tone(1950,.09,9)*.45) for i in range(6)]),
'door':lambda:at(.6,(0,sweep(300,520,.28,5)*.14),(.30,sweep(120,60,.2,20)*.8)),'crowd':lambda:hann(band(nz(1.8),180,1100))*(1+.6*S(P*3.1*T(1.8)))*.28,'gasp':lambda:hann(band(nz(.5),700,3400))*.35,
'typing':lambda:at(.95,*[(i*.09+R.random()*.03,band(nz(.04),1200,6000)*np.exp(-T(.04)*150)) for i in range(9)]),'drum':lambda:at(1.2,*[(i*.05,band(nz(.06),120,2200)*np.exp(-T(.06)*50)*(.3+i*.03)) for i in range(20)]),
'sad':lambda:at(1.3,(0,sweep(440,415,.4,3)*.3),(.40,sweep(392,349,.8,3)*.3)),'win':lambda:at(1.1,*[(i*.10,tone(f,.6,6)*.26) for i,f in enumerate((523,659,784,1046))]),'rise':lambda:sweep(180,900,.9,.4)*np.linspace(0,1,int(SR*.9))*.22,
'phone':lambda:at(.8,(0,tone(1318,.3,8)*.35),(.14,tone(1760,.5,8)*.35)),'snore':lambda:hann(band(nz(1.1),90,420)*(1+S(P*28*T(1.1))))*.8,'rain':lambda:hann(band(nz(2.4),1500,9000))*.18,'plane':lambda:hann(band(nz(2.2),70,700))*.7}
FX.update({
'engine':lambda:hann(np.sign(S(P*np.cumsum(np.linspace(58,96,int(SR*1.7)))/SR))*.10+band(nz(1.7),60,420)*.35),'horn':lambda:at(.75,(0,(tone(415,.16,2)+tone(523,.16,2))*.32),(.26,(tone(415,.40,3)+tone(523,.40,3))*.32)),
'hiss':lambda:hann(band(nz(.75),2600,9500))*np.linspace(.4,1.2,int(SR*.75))*.5,'sizzle':lambda:band(nz(1.1),3200,11000)*np.exp(-T(1.1)*2.4)*(.6+.4*R.random(int(SR*1.1)))*.40,
'squirt':lambda:hann(band(nz(.45),500,1700)*(1+S(P*34*T(.45))))*.55,'whirl':lambda:sweep(260,980,.6,1.2)*.16+hann(band(nz(.6),500,3800))*.4,'teeth':lambda:at(1.0,*[(i*.068,tone(1500+(i%2)*380,.04,120)*.42) for i in range(14)]),
'poof':lambda:hann(band(nz(.55),150,2200))*1.0+sweep(420,90,.55,9)*.5,'flap':lambda:hann(band(nz(.20),120,900))*1.0,'howl':lambda:(lambda t:S(P*np.cumsum(330+190*np.sin(np.pi*np.clip(t/1.5,0,1))**.7+6*S(P*5*t))/SR)*np.hanning(len(t))*.22)(T(1.7)),
'wind':lambda:hann(band(nz(1.5),220,1300)*(1+.5*S(P*1.8*T(1.5))))*.6,'thunder':lambda:band(nz(2.0),35,900)*np.exp(-T(2.0)*2.0)*(1+.6*S(P*7*T(2.0)))*1.3+at(2.0,(0,band(nz(.12),900,8000)*np.exp(-T(.12)*30)*1.2)),
'sting':lambda:at(1.0,(0,(tone(147,.95,3)+tone(156,.95,3)+tone(220,.95,4))*.30)),'boom':lambda:sweep(110,32,1.3,3.2)*1.1+band(nz(1.3),40,1500)*np.exp(-T(1.3)*4)*1.1,'brake':lambda:hann(sweep(1500,900,.6,.5)*.14+band(nz(.6),1500,5000)*.12),
'stone':lambda:sweep(150,58,.30,16)*.9+band(nz(.30),200,1900)*np.exp(-T(.30)*34)*.9,'steps':lambda:at(1.6,*[(i*.38+R.random()*.04,band(nz(.10),120,900)*np.exp(-T(.10)*42)*.8) for i in range(4)]),'night':lambda:hann(band(nz(6),180,700))*.22+hann(S(P*4300*T(6))*(S(P*17*T(6))>.3)*(S(P*.9*T(6))>.2))*.012,'bell':lambda:tone(392,3,1.6)*.35+tone(784,3,2.2)*.12,'murmur':lambda:hann(band(nz(2.2),160,800)*(1+.7*S(P*4.3*T(2.2))*S(P*1.7*T(2.2))))*.35,'low':lambda:hann(tone(55,3.2,.2)+tone(82.4,3.2,.3)*.6)*.6,'laugh':lambda:at(1.5,*[(i*.17,hann(band(nz(.13),350,1500))*.8) for i in range(8)]),'water':lambda:hann(band(nz(1.4),500,2600)*(1+.8*S(P*7*T(1.4))))*.35,'fire':lambda:band(nz(2),300,5000)*(R.random(int(SR*2))>.9985).astype(float)*4+hann(band(nz(2),90,500))*.25,'wobble':lambda:(lambda t:S(P*np.cumsum(230+34*np.sin(P*11*t)-120*t)/SR)*np.exp(-t*6)*.5)(T(.42)),'snap':lambda:band(nz(.07),1200,7500)*np.exp(-T(.07)*90)*2.2,'slurp':lambda:hann(band(nz(.5),700,2600)*(1+S(P*24*T(.5))))*.45,'kettle':lambda:hann(S(P*np.cumsum(np.linspace(1500,2500,int(SR*1.1)))/SR))*.15})
def beat(D):
    '''a slow, dark bed: low strings and a few piano notes, made here, so there is nothing to license'''
    b=60/66;n0=int(SR*(D+8));x=np.zeros(n0);add=lambda t,y,v:x.__setitem__(slice(int(t*SR),int(t*SR)+len(y)),x[int(t*SR):int(t*SR)+len(y)]+y*v)
    hz=lambda n:440*2**((n-69)/12)
    def pad(ns,d):
        t=T(d);y=np.zeros(len(t))
        for n in ns:
            for det in(-.12,.1):
                f=hz(n+det);y+=sum(S(P*f*h*t+h*n)/h**1.7 for h in(1,2,3,4))
        return y/len(ns)*np.sin(np.pi*np.clip(np.arange(len(t))/len(t),0,1))**.6
    def piano(n,d=3.2):t=T(d);return sum(S(P*hz(n)*h*(1+.0004*h*h)*t)*np.exp(-t*(1.3+.8*h))/h**1.3 for h in range(1,7))*np.minimum(1,t*250)
    ch=[(45,52,57,60),(41,48,57,60),(48,55,60,64),(43,50,59,62)];mel=[(76,72),(72,69),(67,72),(71,74)];t=0;k=0
    while t<D:
        q=ch[k%4];w=min(1,.55+.45*t/D);add(t,pad(q,5.2*b),.17*w);add(t,pad((q[0]-12,),5.2*b),.24*w)
        m=mel[k%4];add(t+.02,piano(m[0]),.13);add(t+2*b,piano(m[1]),.10)
        if k%2:add(t+3*b,piano(m[1]+(-5 if k%4==1 else 3)),.075)
        if t>D*.4:
            for j in range(4):add(t+j*b,sweep(62,44,.35,10),.32*min(1,(t-D*.4)/(D*.3)))
        t+=4*b;k+=1
    y=np.convolve(np.pad(x,(0,0)),np.ones(1),'same');r=y.copy()
    for d,g in((.071,.32),(.113,.26),(.187,.20),(.29,.14)):i=int(SR*d);r[i:]+=y[:-i]*g
    return np.tanh(r[:int(SR*D)]*1.1)*.9
for c in J['cues']:
    if c['s'] not in FX:print('unknown sound',c['s'],'use one of',' '.join(FX));continue
    x=FX[c['s']]();i=max(0,int(c['t']*SR))
    if i<N:x=x[:N-i];bus[i:i+len(x)]+=x*c['v']*.42
bus=np.tanh(bus);(np.clip(bus,-1,1)*32767).astype('<i2').tofile('sfx.raw')
V=os.path.exists('voice.wav');M='music.mp3' if os.path.exists('music.mp3') else None
if not M and J.get('beat',True):
    (beat(D)*32767*.8).astype('<i2').tofile('beat.raw');subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','beat.raw','beat.wav'],check=True);os.remove('beat.raw');M='beat.wav'
inp=['-f','s16le','-ar',str(SR),'-ac','1','-i','sfx.raw'];f='[0:a]aformat=channel_layouts=stereo[s];';mix='[s]';n=1;k=1
if V:inp+=['-i','voice.wav'];f+=f'[{k}:a]aresample={SR},aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-2,aresample={SR},apad[v];';mix+='[v]';n+=1;k+=1
if M:inp+=['-stream_loop','-1','-i',M];f+=f'[{k}:a]aresample={SR},aformat=channel_layouts=stereo,volume=0.26,afade=t=in:d=1.5,afade=t=out:st={max(0,D-2.2)}:d=2.2[m];';mix+='[m]';n+=1
f+=f'{mix}amix=inputs={n}:normalize=0:duration=longest,alimiter=limit=0.86:level=0,atrim=0:{D}[o]'
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',f,'-map','[o]','-c:a','aac','-b:a','192k','mix.m4a'],check=True);os.remove('sfx.raw');print('mix.m4a',len(J['cues']),'sounds', '' if V else '(no voice yet)')
