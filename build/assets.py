# Cuts the XP bitmaps, icons, wallpapers and sounds that extract.py unpacked from your own disc into app/a
import os,io,sys,glob,subprocess,shutil
from concurrent.futures import ThreadPoolExecutor
import numpy as np
H=os.path.dirname(os.path.abspath(__file__)); os.chdir(H)
sys.path.insert(0,H)
from PIL import Image,ImageOps,ImageDraw
from xpfiles import groups,ico,load
A='../app/a'
if os.path.isdir(A): shutil.rmtree(A)
for d in 'cislw': os.makedirs(f'{A}/{d}')
def key(im,*cols):
    a=np.array(im.convert('RGBA'))
    for c in cols: a[(a[...,0]==c[0])&(a[...,1]==c[1])&(a[...,2]==c[2])]=0
    return Image.fromarray(a)
def up(im,k=2):
    a=np.array(im.convert('RGBA')).astype('float32'); al=a[...,3:]/255; a[...,:3]*=al
    ch=[Image.fromarray(a[...,i]).resize((im.width*k,im.height*k),Image.LANCZOS) for i in range(4)]
    b=np.stack([np.array(c) for c in ch],-1); al=np.clip(b[...,3:],0,255); b[...,:3]=np.where(al>1,b[...,:3]*255/np.maximum(al,1),0); b[...,3:]=al
    return Image.fromarray(np.clip(b,0,255).astype('uint8'))
MG,RED=(255,0,255),(255,0,0)
def cut(src,name,n=1,flip=False,horiz=False,keep=None,keys=(MG,),k=2):
    im=key(Image.open(src),*keys)
    for i in range(n):
        if keep and i not in keep: continue
        w,h=(im.width//n,im.height) if horiz else (im.width,im.height//n)
        t=im.crop((i*w,0,i*w+w,h) if horiz else (0,i*h,w,i*h+h))
        def out(t,d): (up(t,k) if k>1 else t).save(f'{A}/{d}/{name}{i if n>1 else ""}.png')
        if flip: out(t,'l'); t=ImageOps.mirror(t)  # a/l: left to right, for English
        out(t,'c')
L=lambda n:f'out/luna/BLUE_{n}_BMP.png'
for a in [('STARTBUTTON','start',3,True),('TASKBARBACKGROUND','tb',1,True),('TASKBANDBUTTON','task',6,True),
 ('STARTUSERPANEL','user',1,True),('STARTPANELMFUBACKGROUND','mfu',1,True),('STARTPANELPLACESBACKGROUND','places',1,True),('STARTPANELLOGOFFBACKGROUND','logoff',1,True),
 ('STARTPANELMOREPROGARROW','more',1,True),('STARTPANELMOREPROGARROWHOT','moreh',1,True),('STARTPANELMOREPROGBACKGROUND','morebg',1,True),
 ('STARTPROGRAMSSEPARATOR','sep1',1,True),('STARTPLACESSEPARATOR','sep2',1,True),('STARTGROUPBACKGROUND','group',1,True),('USERTILEBACKGROUND','tile',1,False),
 ('FRAMECAPTION','cap',2,True),('FRAMEBOTTOM','fb',2,True),('CAPTIONBUTTON','cb',8,False),('CLOSEBUTTON','xb',8,False),
 ('CLOSEGLYPH','gx',8,False),('MINIMIZEGLYPH','gm',8,False),('MAXIMIZEGLYPH','ga',8,False),('RESTOREGLYPH','gr',8,False),
 ('BUTTON','btn',5,False),('NORMALGROUPHEAD','gh',1,True),('NORMALGROUPCOLLAPSE','gc',3,False),('TOOLBARBACKGROUND','rebar',1,False),
 ('TASKBARGRIPPER','grip',1,False),('CHECKBOX13','chk',12,False),('RADIOBUTTON13','rad',8,False),('TABITEM','tab',5,False),
 ('SCROLLARROWS','sa',16,False),('SCROLLARROWGLYPHS','sg',16,False),('SCROLLSHAFTVERTICAL','sv',4,False),('SCROLLTHUMBVERTICAL','st',4,False),('SCROLLTHUMBGRIPPERVERTICAL','sr',4,False),
 ('BALLOONCLOSE','bc',3,False),('SEPARATOR','tsep',1,False),('PROGRESSCHUNK','pc',1,False),('PROGRESSTRACK','pt',1,False),
 ('TRACKBARLEFT13','tk',5,False),('TRAYCHEVRONHORIZONTAL','chev',3,True)]:
    cut(L(a[0]),a[1],a[2],a[3],keys=(MG,RED) if a[0] in('SEPARATOR',) else (MG,))
cut(L('TASKBARTRAY'),'tray',1,True,keys=(MG,RED)); cut(L('FRAMELEFT'),'fl',2); cut(L('FRAMERIGHT'),'fr',2)
cut(L('STARTPANELLOGOFFBUTTONS'),'lo',3,horiz=True); cut(L('STARTPANELLOGOFFBUTTONSHOT'),'loh',3,horiz=True)
# scrollbar arrows: button face + glyph in one picture
for i,n in ((0,'up'),(1,'uph'),(4,'dn'),(5,'dnh')):
    b=Image.open(f'{A}/c/sa{i}.png'); g=Image.open(f'{A}/c/sg{i}.png'); b.alpha_composite(g,((b.width-g.width)//2,(b.height-g.height)//2)); b.save(f'{A}/c/s{n}.png')
for f in glob.glob(f'{A}/c/s[ag][0-9]*.png'): os.remove(f)
cut('out/explorer/143.png','flag'); cut('out/msgina/20142.png','sd',flip=True); cut('out/msgina/20143.png','sdflag'); cut('out/msgina/20150.png','sdb',10)
cut('out/shell32/14354.png','lg',flip=True); cut('out/shell32/14355.png','lgflag'); cut('out/shell32/14356.png','lgb',6)
cut('out/shell32/131.png','about'); cut('out/shell32/138.png','aboutl'); cut('out/shell32/230.png','go')
for n,i in dict(back=0,fwd=1,stop=2,refresh=3,search=5).items():
    im=Image.open('out/shell32/204.png').convert('RGBA'); s=im.height; up(im.crop((i*s,0,i*s+s,s))).save(f'{A}/c/t_{n}.png')
for n,m in ((100,'lbg'),(112,'luser'),(113,'lt'),(119,'lth'),(123,'llogo'),(124,'lvl'),(125,'ltop'),(126,'lbot'),(107,'loff'),(121,'loffh')): cut(f'out/logonui/{n}.png',m,flip=n in(112,))
cut('out/logon/201.png','logo'); cut('out/ntoskrnl/3.png','safe')
for n,m,c in ((410,'mine',16),(420,'led',12),(430,'face',5)): 
    im=Image.open(f'out/winmine/{n}.png').convert('RGB'); im.resize((im.width*4,im.height*4),0).save(f'{A}/c/{m}.png')
# boot bar chunk like XP's
im=Image.new('RGB',(8,9)); 
for y,c in enumerate([(23,53,190),(70,105,222),(113,146,236),(160,186,248),(130,160,242),(92,125,230),(60,92,214),(35,66,198),(20,48,180)]): ImageDraw.Draw(im).line((0,y,7,y),c)
im.resize((16,18),0).save(f'{A}/c/chunk.png')
# arrow cursor
P='''X...........|XX..........|XoX.........|XooX........|XoooX.......|XooooX......|XoooooX.....|XooooooX....|XoooooooX...|XooooooooX..|XoooooooooX.|XooooooXXXXX|XoooXooX....|XooXXooX....|XoX..XooX...|XX...XooX...|X.....XooX..|......XooX..|.......XX...'''.split('|')
im=Image.new('RGBA',(12,19))
for y,r in enumerate(P):
    for x,c in enumerate(r): 
        if c!='.': im.putpixel((x,y),(0,0,0,255) if c=='X' else (255,255,255,255))
im.resize((24,38),0).save(f'{A}/c/cur.png')
SRC=dict(mycomp=('explorer.exe',100),mydocs=('mydocs.dll',100),net=('shell32.dll',18),ie=('shell32.dll',512),bin=('shell32.dll',32),binfull=('shell32.dll',33),folder=('shell32.dll',4),
 hdd=('shell32.dll',9),cd=('shell32.dll',12),dvd=('shell32.dll',222),control=('shell32.dll',137),help=('shell32.dll',24),search=('shell32.dll',23),run=('shell32.dll',25),group=('shell32.dll',20),
 docs=('shell32.dll',235),pics=('shell32.dll',236),music=('shell32.dll',237),video=('shell32.dll',238),users=('shell32.dll',269),display=('desk.cpl',100),sound=('shell32.dll',277),
 addrem=('shell32.dll',271),date=('timedate.cpl',200),mouse=('main.cpl',100),globe=('shell32.dll',14),app=('shell32.dll',3),pc=('shell32.dll',16),notepad=('notepad.exe',2),txt=('notepad.exe',2),
 calc=('calc.exe','SC'),mine=('winmine.exe',100),wmp=('wmplayer.exe','IDR_MAINFRAME'),task=('taskmgr.exe',107),paint=('mspaint.exe',2),vol=('sndvol32.exe',300),desk=('explorer.exe',103),
 info=('shell32.dll',1001),fav=('shell32.dll',44),pic=('shell32.dll',226),upf=('shell32.dll',264),screen=('shell32.dll',283),shortcut=('shell32.dll',30),netc=('netshell.dll',2),gear=('shell32.dll',274),camera=('shell32.dll',317),restore=('shell32.dll',255),cut_=('shell32.dll',240),props=('shell32.dll',22),key=('shell32.dll',45),lock=('shell32.dll',48),recent=('shell32.dll',21))
C={}
for n,(f,i) in SRC.items():
    if f not in C: C[f]=groups(load('raw/'+f))
    g,ic=C[f]
    for sz in (16,32,48):
        e=sorted((x for x in g[i] if x[0]==sz),key=lambda x:x[5])[-1:]
        if not e: e=sorted(g[i],key=lambda x:(x[5],x[0]))[-1:]
        im=Image.open(io.BytesIO(ico(e,ic))).convert('RGBA')
        im.save(f'{A}/i/{n}-{sz}.png')
W='bliss azul autumn ascent tulips friend home redmoon ripple crystal follow moon vortec wind power radiance peace'.split()
for w in W:
    im=ImageOps.exif_transpose(Image.open(f'raw/{w}.jpg')).convert('RGB')
    ImageOps.fit(im,(1920,1080),Image.LANCZOS,centering=(.5,.6)).save(f'{A}/w/{w}.jpg',quality=88); ImageOps.fit(im,(304,224)).save(f'{A}/w/{w}-t.jpg',quality=85)
def snd(p): subprocess.run(['ffmpeg','-v','error','-y','-i','raw/'+p[1]+'.wav','-b:a','128k',f'{A}/s/{p[0]}.mp3'],check=True)
with ThreadPoolExecutor(4) as x: list(x.map(snd,[('startup','xpstartu'),('shutdown','xpshutdn'),('logoff','xplogoff'),('logon','xplogon'),('click','xpstart'),('error','xperror'),('ding','xpding'),('balloon','xpballn'),('min','xpmin'),('restore','xprestor'),('recycle','xprecycl'),('excl','xpexcl'),('hw','xphdinst')]))
up(Image.open('raw/chess.bmp')).save(f'{A}/c/avatar.png')
for f in 'tahoma tahomabd trebucbd framd framdit'.split(): shutil.copy(os.path.join(os.environ.get('XP_FONTS','C:/Windows/Fonts'),f+'.ttf'),f'{A}/{f}.ttf')
# app icons
b=Image.open('raw/bliss.jpg').convert('RGB'); fl=up(Image.open('out/logon/201.png').convert('RGB').crop((90,0,212,100)),1)
def icon(s):
    im=ImageOps.fit(b,(s,s)); f=key(Image.open('out/shell32/14355.png')); g=Image.open('out/logon/201.png').convert('RGB').crop((92,0,210,99))
    m=g.convert('L').point(lambda v:255 if v>40 else 0); k=s*.72/118; z=(int(118*k),int(99*k)); im.paste(g.resize(z,1),((s-z[0])//2,(s-z[1])//2),m.resize(z,1)); return im
Image.new('RGB',(1920,1080)).save('../app/splash.png'); icon(80).save('../app/icon.png'); icon(130).save('../app/largeIcon.png')
print(sum(os.path.getsize(f) for f in glob.glob(A+'/**/*',recursive=True) if os.path.isfile(f))//1024,'KB')
