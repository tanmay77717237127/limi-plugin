"""Sounds made in code, so there is nothing to license: effects, a small band and the final mix.
A film's mix.py does `from sound import *`, puts sounds on spoken words with F(fr("word")), then calls finish().
Run it with: node film.mjs mix"""
import json, subprocess, wave
from pathlib import Path
import numpy as np

H = Path.cwd()
hz = 48000
W = json.load(open(H / "src/words.json"))
NF = W["frames"]
T = NF / 30
N = round(T * hz)
rng = np.random.default_rng(7)


def read(path):
    """any sound file as mono samples at 48 kHz"""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(hz), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def write(path, s):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(hz)
        w.writeframes((np.clip(s, -1, 1) * 32767).astype("<i2").tobytes())


voice = np.zeros(N)
if (H / "audio/voice.wav").exists():
    _v = read(H / "audio/voice.wav")[:N]
    voice[: len(_v)] = _v

bed=np.zeros((N,2)); fx=np.zeros((N,2)); x=lambda d:np.arange(int(d*hz))/hz; note=lambda n:440*2**((n-69)/12)
def put(to,at,s,g=1,pan=0,wrap=False):
    i=int(at*hz); idx=np.arange(i,i+len(s)); keep=(idx>=0)&((idx<N)|wrap); idx=idx[keep]%N; s=s[keep]
    np.add.at(to[:,0],idx,s*g*np.cos((pan+1)*np.pi/4)*1.2); np.add.at(to[:,1],idx,s*g*np.sin((pan+1)*np.pi/4)*1.2)
def noise(d,lo,hi):
    n=int(d*hz); f=np.fft.rfft(rng.normal(size=n)); q=np.fft.rfftfreq(n,1/hz); f*=1/(1+(lo/np.maximum(q,1))**4)/(1+(q/hi)**4); s=np.fft.irfft(f,n); return s/np.abs(s).max()
def eq(s,fn): f=np.fft.rfft(s); q=np.fft.rfftfreq(len(s),1/hz); return np.fft.irfft(f*fn(q),len(s))
def lp(s,fc): return eq(s,lambda q:1/(1+(q/fc)**4))
F=lambda f:f/30
def word(t,n=0): return [a["s"] for a in W["words"] if "".join(c for c in a["w"].lower() if c.isalpha() or c=="'")==t][n]
fr=lambda t,n=0:round(word(t,n)*30)
# ---- effects ----
def sweep(at,d,f0,f1,g,vib=0,pan=0,curve=1): y=x(d); u=(y/d)**curve; fq=f0*(f1/f0)**u*(1+vib*np.sin(2*np.pi*7*y)); ph=2*np.pi*np.cumsum(fq)/hz; put(fx,at,(np.sin(ph)+.18*np.sin(2*ph)+.03*noise(d,800,5000))*np.minimum(1,y*60)*np.minimum(1,(d-y)*25),g,pan)
def boing(at,g,f=170): y=x(.75); ph=2*np.pi*np.cumsum(f*(1+.35*np.exp(-y*4)*np.sin(2*np.pi*(15-7*y)*y)))/hz; put(fx,at,(np.sin(ph)+.5*np.sin(2*ph)+.25*np.sin(3.01*ph))*np.exp(-y*5),g)
def thud(at,g,f=80): y=x(.35); put(fx,at,np.tanh(1.6*np.sin(2*np.pi*(f*y+90*(1-np.exp(-y*35))/35)))*np.exp(-y*13),g); put(fx,at,noise(.1,250,4000)*np.exp(-x(.1)*45),g*.5)
def whoosh(at,d,g,lo=300,hi=5000,pan=0): s=noise(d*1.35,lo,hi); u=np.linspace(0,1.35,len(s)); put(fx,at,s*np.where(u<1,u**2.4,np.exp(-(u-1)*13)),g,pan)
def pop(at,g,f=420): y=x(.11); put(fx,at,np.sin(2*np.pi*(f*y+f*5*y*y))*np.exp(-y*32),g,rng.uniform(-.3,.3))
def wood(at,g,f=900,pan=0): y=x(.08); put(fx,at,(np.sin(2*np.pi*f*y)+.5*np.sin(2*np.pi*f*2.6*y))*np.exp(-y*75),g,pan)
def bell(at,n,g=.2): y=x(.9); put(fx,at,sum(a*np.sin(2*np.pi*note(n)*p*y)*np.exp(-y*(4+3*p)) for p,a in((1,1),(2.76,.4),(5.4,.15))),g,rng.uniform(-.3,.3))
def honk(at,g,f=300,d=.2): y=x(d); ph=2*np.pi*np.cumsum(f*(1+.22*np.sin(np.pi*y/d))*(1+.02*np.sin(2*np.pi*38*y)))/hz; s=sum(np.sin(k*ph)/k**.6 for k in range(1,12)); s=eq(s,lambda q:.25+np.exp(-((q-950)/380)**2)+.6*np.exp(-((q-2100)/500)**2)); put(fx,at,s/np.abs(s).max()*np.minimum(1,y*120)*np.minimum(1,(d-y)*40),g)
def flap(at,n,g):
    for i in range(n): put(fx,at+i*.055,noise(.05,300,2600)*np.hanning(int(.05*hz)),g*(1-i/n*.6),rng.uniform(-.4,.4))
def claps(a,b,g,k=70):
    for _ in range(k): t=a+(b-a)*rng.random(); u=(t-a)/(b-a); put(fx,t,noise(.05,900,5200)*np.exp(-x(.05)*80),g*min(1,u*6)*(1-u)**.6*rng.uniform(.4,1),rng.uniform(-.8,.8))
def shing(at,g,pan=0,f=2600):
    """a fork or knife catching the light"""
    y=x(.7); put(fx,at,sum(a*np.sin(2*np.pi*f*p*y) for p,a in((1,1),(1.51,.6),(2.3,.5),(3.13,.25)))*np.exp(-y*8)*np.minimum(1,y*300)+.25*noise(.7,4000,11000)*np.exp(-y*26),g*.5,pan)
def munch(at,g):
    """one big cartoon bite"""
    for i,(lo,hi) in enumerate(((500,5200),(300,3000),(700,6000))): put(fx,at+i*.045,noise(.09,lo,hi)*np.exp(-x(.09)*38),g*(1,.7,.45)[i],(-.2,.2,0)[i])
    thud(at,g*.8,70)
def ding(at,g,n=93): y=x(1.1); put(fx,at,sum(a*np.sin(2*np.pi*note(n)*p*y) for p,a in((1,1),(2.0,.35),(3.01,.3),(5.2,.12)))*np.exp(-y*4.2),g)
def squeak(at,g,f0=700,f1=1100,d=.12): sweep(at,d,f0,f1,g)
# ---- band ----
def pluck(at,n,g,pan=0,d=1.0,br=.5):
    p=max(2,int(round(hz/note(n)))); m=int(d*hz); ex=lp(rng.uniform(-1,1,max(p,64)),5200)[:p]; ex-=ex.mean(); out=np.empty(m); buf=ex.copy(); 
    for i in range(0,m,p): k=min(p,m-i); out[i:i+k]=buf[:k]; buf=.991*(br*buf+(1-br)*np.roll(buf,1))
    put(bed,at,out*np.minimum(1,(d-x(d)[:m])*30),g,pan,True)
def mar(at,n,g,pan=.3): y=x(.5); put(bed,at,(np.sin(2*np.pi*note(n)*y)+.35*np.sin(2*np.pi*3.93*note(n)*y)*np.exp(-y*22))*np.exp(-y*9)*np.minimum(1,y*700),g,pan,True)
def bass(at,n,g=.5,d=.42): y=x(d); put(bed,at,np.tanh(1.5*np.sin(2*np.pi*note(n)*y)+.3*np.sin(4*np.pi*note(n)*y))*np.exp(-y*4)*np.minimum(1,y*200)*np.minimum(1,(d-y)*40),g,0,True)
def shk(at,g): put(bed,at,noise(.06,4500,11000)*np.hanning(int(.06*hz)),g,.45,True)
def reed(at,n,g,d=.3,pan=.1):
    """a small clarinet"""
    y=x(d); ph=2*np.pi*note(n)*y+.05*np.sin(2*np.pi*5.5*y)*np.minimum(1,y*4); put(bed,at,(np.sin(ph)+.42*np.sin(3*ph)+.16*np.sin(5*ph)+.05*np.sin(7*ph))*np.minimum(1,y*45)*np.minimum(1,(d-y)*30),g,pan,True)
def brush(at,g,d=.12): put(bed,at,noise(d,1800,9000)*np.exp(-x(d)*26),g,-.3,True)
def kick(at,g): y=x(.2); put(bed,at,np.sin(2*np.pi*(52*y+60*(1-np.exp(-y*40))/40))*np.exp(-y*18),g,0,True)
# ---- mix ----
def song(path, gain=.3):
    """use a finished music file instead of the small band: song("audio/music.mp3")"""
    m=read(H/path); m=m/max(1e-6,np.sqrt(np.mean(m**2)))*.1; m=np.tile(m,int(np.ceil(N/len(m))))[:N]; bed[:]+=m[:,None]*gain/.3
def finish(music_gain=1.0,fx_gain=1.0):
    """echo, duck under the voice, master to -14 LUFS / about -1.9 dB peak -> out/mix.wav"""
    wet=bed.copy()
    for d,g in((.11,.1),(.23,.07)): wet+=np.roll(bed,int(d*hz),0)[:,::-1]*g
    # ---- the voice leads ----
    vv=eq(voice,lambda q:1/(1+(85/np.maximum(q,1))**4)*(1+.3*np.exp(-np.log2(np.maximum(q,1)/3000)**2))*(1-.22*np.exp(-(np.log2(np.maximum(q,1)/7000)*2)**2)))
    ker=lambda d:np.hanning(int(d*hz))/np.hanning(int(d*hz)).sum()
    rfft,irfft=np.fft.rfft,np.fft.irfft
    def conv(s,k): n=len(s)+len(k)-1; o=irfft(rfft(s,n)*rfft(k,n),n); i=(len(k)-1)//2; return o[i:i+len(s)]
    env=np.sqrt(np.maximum(1e-9,conv(vv**2,ker(.09)))); act=np.abs(voice)>.02; spoken=bool(act.any()); act=act if spoken else np.ones(N,bool); loud=max(1e-6,np.sqrt(np.mean(vv[act]**2))); vv=vv*np.maximum(.35,env/loud)**-.35; vv=vv/max(1e-6,np.sqrt(np.mean(vv[act]**2)))*.19 if spoken else np.zeros(N)
    talk=np.clip(conv((env>max(loud*.12,1e-4)).astype(float),ker(.26))*1.6,0,1)[:,None]
    music=np.stack([eq(lp(wet[:,c],11000),lambda q:1+.5/(1+(300/np.maximum(q,1))**2)) for c in(0,1)],1)*1.05*music_gain*(1-.5*talk)
    hits=np.tanh(np.stack([lp(fx[:,c],10000) for c in(0,1)],1)*1.25*fx_gain)*(1-.4*talk); mix=vv[:,None]+music+hits
    band=lambda s:10*np.log10(np.mean(eq(s,lambda q:(q>250)&(q<6000))[act]**2)+1e-12); spoken and print("voice over the rest %.1f dB, music %.1f, fx %.1f"%(band(vv)-band((music+hits).mean(1)),band(music.mean(1))-band(vv),band(hits.mean(1))-band(vv)))
    (H/"out").mkdir(exist_ok=True); write(H/"out/raw.wav",np.tanh(mix*.9)*.8)
    def meas(p):
        m=subprocess.run(["ffmpeg","-hide_banner","-i",str(p),"-af","loudnorm=I=-14:TP=-1.5:print_format=json","-f","null","-"],capture_output=True,text=True).stderr; j=json.JSONDecoder().raw_decode(m[m.rindex("{"):])[0]; return float(j["input_i"]),float(j["input_tp"])
    g=-14-meas(H/"out/raw.wav")[0]; out=H/"out/mix.wav"
    for _ in range(3): subprocess.run(["ffmpeg","-v","error","-y","-i",str(H/"out/raw.wav"),"-af",f"volume={g}dB,alimiter=limit=0.8:attack=4:release=90:level=false","-ar","48000",str(out)],check=True); i,tp=meas(out); g+=-14-i
    print("loudness",i,"peak",tp,"frames",N/hz*30)
