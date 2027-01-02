"""Use your own recordings, one file per character (from ElevenLabs or a microphone).
.venv/bin/python cut.py HOST,CREW=host.mp3 DRAC=dracula.mp3 YOU,YOU2=you.mp3 MOM=mom.mp3
Each file has all the lines of those speakers, in the order of script.txt, with a short pause between them.
It finds every line, shortens dead air, writes lines/01.wav and so on. Then run  .venv/bin/python voice.py
Faster or slower:  speed:HOST=1.12     longest silence inside a line:  gap:DRAC=0.32"""
import sys,os,re,subprocess,numpy as np
SR=48000
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'voice.py'),encoding='utf-8').read();ns={'re':re};exec(src[src.index('clean=lambda'):src.index('D=None')],ns);clean,sound=ns['clean'],ns['sound']
L=[]
for s in open('script.txt',encoding='utf-8'):
    m=re.match(r'([A-Z][A-Z0-9_]*):\s*(?:\[[\d.]+\])?\s*(.+)',s)
    if m:L.append((m[1],re.sub(r'\{[^|{}]+\|([^{}]+)\}',r'\1',m[2].strip())))
files,speed,gap={},{},{}
for a in sys.argv[1:]:
    k,_,v=a.partition('=')
    if k.startswith('speed:'):speed[k[6:]]=float(v)
    elif k.startswith('gap:'):gap[k[4:]]=float(v)
    else:files[tuple(k.split(','))]=v
if not files:sys.exit(__doc__)
from pocketsphinx import Decoder
os.makedirs('lines',exist_ok=True);done=0
def write(n,y,sp):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-']+(['-af',f'atempo={sp}'] if sp!=1 else [])+['-c:a','pcm_s16le',f'lines/{n:02d}.wav'],input=y.astype(np.float32).tobytes(),check=True)
for who,f in files.items():
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
    my=[(i,s,t) for i,(s,t) in enumerate(L,1) if s in who]
    if not my:sys.exit(f'No lines for {who} in script.txt')
    D=Decoder(samprate=16000,loglevel='FATAL',beam=1e-100,wbeam=1e-80,pbeam=1e-100);sp=[clean(t) or ['uh'] for _,_,t in my];fl=[w for q in sp for w in q]
    for w in fl:
        if D.lookup_word(w) is None:D.add_word(w,sound(w),True)
    y=np.interp(np.arange(0,len(x),3),np.arange(len(x)),x);D.set_align_text(' '.join(fl));D.start_utt();D.process_raw((y*30000).clip(-32000,32000).astype('<i2').tobytes(),full_utt=True);D.end_utt();s=[(q.start_frame/100,(q.end_frame+1)/100) for q in D.seg() if q.word[0] not in '<[']
    if len(s)!=len(fl):sys.exit(f'{f}: the words do not match the script. Check that it has exactly these lines, in this order:\n'+'\n'.join(t for _,_,t in my))
    e=np.convolve(np.abs(x),np.ones(1440)/1440,'same');T=[];i=0
    for q in sp:T.append((s[i][0],s[i+len(q)-1][1]));i+=len(q)
    cut=[0]
    for (a,b),(c,_) in zip(T,T[1:]):
        i=int(max(0,b-.22)*SR);j=max(i+10,int((c+.12)*SR));cut.append(i+int(np.argmin(e[i:j])))
    cut.append(len(x))
    for (n,k,t),a,b in zip(my,cut,cut[1:]):
        z=x[a:b].copy();r=min(240,len(z)//4);z[:r]*=np.linspace(0,1,r);z[-r:]*=np.linspace(1,0,r);mx=gap.get(k,.15);q=np.convolve(np.abs(z),np.ones(960)/960,'same');q=q<max(.005,q.max()*.025);o=[];i=0
        while i<len(z):
            j=i
            while j<len(z) and q[j]==q[i]:j+=1
            g=z[i:j]
            if q[i] and len(g)>mx*SR and i>0 and j<len(z):h=int(mx*SR/2);g=np.concatenate([g[:h],g[-h:]])
            o.append(g);i=j
        write(n,np.concatenate(o),speed.get(k,1));done+=1
    print(f,len(my),'lines')
print(done,'of',len(L),'lines ready. Next: .venv/bin/python voice.py')
