"""Makes voice.wav, words.json (time of every word and who says it) and env.json (how open the mouths are).
voice.py                  free voices made on this computer (Kokoro), cast.json picks them
Own recordings win: put lines/07.mp3 (or .wav) to replace line 7. Run  voice.py list  to see the numbers.
script.txt:  NAME: words.   [0.5] in front adds a pause.   {24|twenty four} shows 24 and says twenty four"""
import sys,re,json,os,subprocess,glob,hashlib,urllib.request
import shutil
try:import numpy as np
except ImportError:sys.exit('numpy is missing. Run this with the Python that setup.sh made:  .venv/bin/python voice.py')
if not shutil.which('ffmpeg'):sys.exit('ffmpeg is missing. Mac: brew install ffmpeg. Linux: sudo apt install ffmpeg')
if not os.path.exists('script.txt'):sys.exit('There is no script.txt here. Run this inside the folder setup.sh made.')
SR=48000;HOME=os.path.expanduser('~/.cache/kokoro');URL='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
PAUSE=.24   # quiet time before every line
L=[]
for s in open('script.txt',encoding='utf-8'):
    s=s.strip()
    if not s or s[0]=='#':continue
    m=re.match(r'([A-Z][A-Z0-9_]*):\s*(?:\[([\d.]+)\])?\s*(.+)',s)
    if not m:sys.exit('Cannot read this line: '+s)
    toks=re.findall(r'\{([^|{}]+)\|([^{}]+)\}|(\S+)',m[3]);it=[]
    for a,b,c in toks:it.append((a.strip(),b.strip()) if a else (c,c))
    L.append({'s':m[1],'gap':float(m[2] or 0)+PAUSE,'it':it,'say':' '.join(b for _,b in it)})
if sys.argv[1:]==['list']:
    for i,l in enumerate(L,1):print(f"{i:02d} {l['s']}: {l['say']}")
    sys.exit()
CAST=json.load(open('cast.json')) if os.path.exists('cast.json') else {};K=None
def ff(f):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
    return x if len(x) else sys.exit(f'{f} has no sound that can be read.')
def model():
    global K
    if K:return K
    os.makedirs(HOME,exist_ok=True)
    for f,size in(('kokoro-v1.0.onnx',325532387),('voices-v1.0.bin',28214398)):
        p=f'{HOME}/{f}'
        for _ in range(6):
            if os.path.exists(p) and os.path.getsize(p)>=size:break
            print('downloading',f,round(size/1e6),'MB, once',flush=True);subprocess.run(['curl','-fsSL','-C','-','-o',p,URL+f])
        else:sys.exit(f'{f} did not download. Check the connection and run this again: it carries on where it stopped.')
    try:from kokoro_onnx import Kokoro
    except ImportError:sys.exit('The free voice is not installed. Run setup.sh again, or put your own recordings in lines/01.mp3, lines/02.mp3 and so on.')
    K=Kokoro(f'{HOME}/kokoro-v1.0.onnx',f'{HOME}/voices-v1.0.bin');return K
def trim(x):
    e=np.abs(x);k=np.where(np.convolve(e,np.ones(480)/480,'same')>.006)[0]
    return x[max(0,k[0]-600):k[-1]+2400] if len(k) else x
def make(i,l):
    own=sorted(glob.glob(f'lines/{i:02d}.*'))
    if own:return trim(ff(own[0]))
    c=CAST.get(l['s'],{});p=c.get('pitch',1);h=hashlib.sha1(json.dumps([l['say'],c]).encode()).hexdigest()[:12];f=f'cache/{h}.wav'
    if not os.path.exists(f):
        import soundfile as sf
        os.makedirs('cache',exist_ok=True);x,sr=model().create(l['say'],voice=c.get('voice','am_puck'),speed=c.get('speed',1)/p,lang=c.get('lang','en-us'));sf.write('cache/t.wav',x,sr)
        subprocess.run(['ffmpeg','-v','error','-y','-i','cache/t.wav','-af',f'aresample={SR},asetrate={int(SR*p)},aresample={SR}',f],check=True)
    return trim(ff(f))
clean=lambda s:[w for w in(re.sub(r"[^a-z']",'',q).strip("'") for q in re.split(r'[\s\-]+',s.lower().replace('\u2019',"'"))) if w]
G=[('tion','SH AH N'),('ough','AO'),('igh','AY'),('ch','CH'),('sh','SH'),('th','TH'),('ph','F'),('ck','K'),('ng','NG'),('qu','K W'),('ee','IY'),('ea','IY'),('oo','UW'),('ou','AW'),('ow','OW'),('ai','EY'),('ay','EY'),('oi','OY'),('oa','OW'),('au','AO'),('er','ER'),('ar','AA R'),('or','AO R'),('a','AE'),('b','B'),('c','K'),('d','D'),('e','EH'),('f','F'),('g','G'),('h','HH'),('i','IH'),('j','JH'),('k','K'),('l','L'),('m','M'),('n','N'),('o','AA'),('p','P'),('r','R'),('s','S'),('t','T'),('u','AH'),('v','V'),('w','W'),('x','K S'),('y','IY'),('z','Z')]
def sound(w):
    o=[];w=w.replace("'",'')
    while w:
        for g,p in G:
            if w.startswith(g):o.append(p);w=w[len(g):];break
        else:w=w[1:]
    return ' '.join(o) or 'AH'
D=None
def align(x,it):
    """time of every word inside one line, by listening to it. Falls back to word length"""
    global D
    d=len(x)/SR
    try:
        from pocketsphinx import Decoder
        D=D or Decoder(samprate=16000,loglevel='FATAL',beam=1e-100,wbeam=1e-80,pbeam=1e-100)
        sp=[clean(b) or ['uh'] for _,b in it];fl=[w for q in sp for w in q]
        for w in fl:
            if D.lookup_word(w) is None:D.add_word(w,sound(w),True)
        y=np.interp(np.arange(0,len(x),3),np.arange(len(x)),x);pad=np.zeros(3200);r=(np.concatenate([pad,y,pad])*30000).clip(-32000,32000).astype('<i2').tobytes()
        D.set_align_text(' '.join(fl));D.start_utt();D.process_raw(r,full_utt=True);D.end_utt();h=[q for q in D.seg() if q.word[0] not in '<['];s=[(q.start_frame/100-.2,(q.end_frame+1)/100-.2) for q in h]
        if s and [q.word.split('(')[0] for q in h]==fl[:-1]:s.append((s[-1][1],d))   # it sometimes takes a soft last word for silence
        assert len(s)==len(fl);o=[];i=0
        for q in sp:o.append((max(0,s[i][0]),min(d,s[i+len(q)-1][1])));i+=len(q)
        return o,1
    except Exception as e:
        n=[len(b)+2 for _,b in it];t=0;o=[]
        for k in n:o.append((t,t+d*k/sum(n)));t+=d*k/sum(n)
        return o,0
out=[];W=[];t=.1;ok=0
for i,l in enumerate(L,1):
    x=make(i,l);r=np.sqrt(np.mean(x[np.abs(x)>.01]**2)) if len(x) else 1;x=x*min(8,.14/max(r,1e-3));t+=l['gap']-(PAUSE if i==1 else 0);s,k=align(x,l['it']);ok+=k
    for (d,_),(a,b) in zip(l['it'],s):W.append({'w':d,'a':round(t+a,3),'b':round(t+b,3),'l':i,'s':l['s']})
    out.append((t,x));t+=len(x)/SR
N=int((t+.1)*SR);v=np.zeros(N,np.float32)
for a,x in out:
    i=int(a*SR);x=x[:N-i];v[i:i+len(x)]+=x
np.clip(v,-1,1).tofile('v.raw');subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','v.raw','-c:a','pcm_s16le','voice.wav'],check=True);os.remove('v.raw')
h=SR//30;e=np.array([np.sqrt(np.mean(v[k:k+h]**2)) for k in range(0,N,h)]);e=np.clip(e/.17,0,1);json.dump([round(float(q),2) for q in e],open('env.json','w'))
json.dump(W,open('words.json','w',encoding='utf-8'),ensure_ascii=False);print(len(L),'lines,',len(W),'words,',ok,'lines timed by listening, ends at',round(t,2),'s')
