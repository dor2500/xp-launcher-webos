# Usage: python build/extract.py <XP disc folder, I386 folder or .iso>
# Unpacks the few files the launcher needs from your own Windows XP disc into build/raw and build/out, then runs assets.py.
import os,sys,shutil,subprocess,tempfile
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from xpfiles import load,bmp
PROGRAMS='calc.exe explorer.exe logon.scr logonui.exe msgina.dll mspaint.exe mydocs.dll netshell.dll notepad.exe ntoskrnl.exe shell32.dll sndvol32.exe taskmgr.exe winmine.exe wmplayer.exe desk.cpl main.cpl timedate.cpl luna.mst'.split()
WALLS='bliss azul autumn ascent tulips friend home redmoon ripple crystal follow moon vortec wind power radiance peace'.split()
SOUNDS='xpstartu xpshutdn xplogoff xplogon xpstart xperror xpding xpballn xpmin xprestor xprecycl xpexcl xphdinst'.split()
FILES=PROGRAMS+[w+'.jpg' for w in WALLS]+[s+'.wav' for s in SOUNDS]+['chess.bmp']
def seven():
    for p in ('7z','7zz',r'C:\Program Files\7-Zip\7z.exe'):
        if shutil.which(p): return shutil.which(p)
    sys.exit('7-Zip is required: https://www.7-zip.org')
def main(src):
    z=seven(); raw=os.path.join(H,'raw'); out=os.path.join(H,'out'); tmp=None
    def run(*a): return subprocess.run([z,*a],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode
    try:
        if os.path.isfile(src):
            tmp=tempfile.mkdtemp(); print('Opening the disc image...')
            if run('x','-y','-o'+tmp,src,*('I386/'+f[:-1]+'_' for f in FILES)): sys.exit('Could not read I386 from this image')
            src=tmp
        base=next((d for d in (src,os.path.join(src,'I386'),os.path.join(src,'i386')) if os.path.isdir(d) and any(f.upper()=='SHELL32.DL_' for f in os.listdir(d))),None)
        if not base: sys.exit('I386/SHELL32.DL_ was not found in '+src)
        have={f.upper():os.path.join(base,f) for f in os.listdir(base)}; os.makedirs(raw,exist_ok=True)
        def one(f):
            p=have.get((f[:-1]+'_').upper())
            if not p or run('x','-y','-o'+raw,p): return f
            for n in os.listdir(raw):
                if n.lower()==f and n!=f: os.replace(os.path.join(raw,n),os.path.join(raw,f))
            return None if os.path.isfile(os.path.join(raw,f)) else f
        with ThreadPoolExecutor(4) as x: bad=[f for f in x.map(one,FILES) if f]
        if bad: sys.exit('Missing on this disc: '+', '.join(bad))
    finally:
        if tmp: shutil.rmtree(tmp,ignore_errors=True)
    for f in 'luna.mst explorer.exe msgina.dll shell32.dll logonui.exe logon.scr ntoskrnl.exe winmine.exe'.split():
        d=os.path.join(out,f.split('.')[0]); os.makedirs(d,exist_ok=True); n=0
        for (t,name,l),data in load(os.path.join(raw,f)).items():
            if t==2:
                try: bmp(data).save(os.path.join(d,f'{name}.png')); n+=1
                except Exception as e: print('skipped',f,name,e)
        print(f,n,'bitmaps')
    subprocess.run([sys.executable,os.path.join(H,'assets.py')],check=True)
if __name__=='__main__':
    if len(sys.argv)!=2: sys.exit(__doc__ or 'Usage: python build/extract.py <XP disc folder, I386 folder or .iso>')
    main(os.path.abspath(sys.argv[1]))
