# Reads bitmaps, icons and strings out of Windows program files.
import io,struct
import pefile
from PIL import Image
def load(path):
    pe=pefile.PE(path,fast_load=True); pe.parse_data_directories([2]); r={}
    for t in pe.DIRECTORY_ENTRY_RESOURCE.entries:
        for n in t.directory.entries:
            for l in n.directory.entries:
                d=l.data.struct; r[(str(t.name) if t.name else t.id,str(n.name) if n.name else n.id,l.id)]=pe.get_data(d.OffsetToData,d.Size)
    return r
def bmp(d):
    h,=struct.unpack_from('<I',d); bpp,=struct.unpack_from('<H',d,14); comp,=struct.unpack_from('<I',d,16); n,=struct.unpack_from('<I',d,32)
    if bpp<=8: n=n or 1<<bpp
    masks=12 if comp==3 and h==40 else 0
    if bpp==32:
        w,H=struct.unpack_from('<ii',d,4); im=Image.frombytes('RGBA',(w,abs(H)),d[h+masks:][:w*abs(H)*4],'raw','BGRA')
        im=im.transpose(1) if H>0 else im
        if im.getchannel('A').getextrema()[1]==0: im.putalpha(255)
        return im
    return Image.open(io.BytesIO(b'BM'+struct.pack('<IHHI',14+len(d),0,0,14+h+n*4+masks)+d))
def groups(r):
    icons={n:d for (t,n,l),d in r.items() if t==3}; g={}
    for (t,n,l),d in r.items():
        if t==14: g[n]=[struct.unpack_from('<BBBBHHIH',d,6+14*i) for i in range(struct.unpack_from('<H',d,4)[0])]
    return g,icons
def ico(entries,icons):
    o=struct.pack('<HHH',0,1,len(entries)); off=6+16*len(entries); b=b''
    for w,h,c,z,p,bp,sz,i in entries: d=icons[i]; o+=struct.pack('<BBBBHHII',w,h,c,z,p,bp,len(d),off+len(b)); b+=d
    return o+b
