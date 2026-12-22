"""Composes the collage scenes from cut objects. usage: kolaj.py CUT_DIR SKY_DIR OUT_DIR SCENES.json [mode]"""
import sys,json,os,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageOps
CUT,SKY,OUT,SC=sys.argv[1:5];MOD=sys.argv[5] if len(sys.argv)>5 else None
RENK={'turuncu':(255,111,60),'sari':(255,211,42),'gece':(28,58,84),'gok':(142,180,190),'krem':(240,226,196),'lal':(161,53,31),'murekkep':(28,27,25)}
OLCU={}
KAGIT=(255,253,248)
def gurultu(w,h,adim,rng):
    k=Image.fromarray((rng.random((h//adim+3,w//adim+3))*255).astype('uint8')).resize((w+2*adim,h+2*adim),Image.BICUBIC)
    return np.asarray(k.crop((adim,adim,adim+w,adim+h))).astype(float)/255-.5
def kenar(im,pay,rng):
    """Paper rim, cut by hand: a dilated mask whose width wobbles."""
    b=Image.new('RGBA',(im.width+4*pay,im.height+4*pay));b.paste(im,(2*pay,2*pay))
    a=b.getchannel('A').filter(ImageFilter.GaussianBlur(pay*.75));v=np.asarray(a).astype(float)/255
    n=gurultu(b.width,b.height,max(14,pay*4),rng)
    m=np.clip((v-(.10+.10*n))*14,0,1)
    r=Image.new('RGBA',b.size,KAGIT+(0,));r.putalpha(Image.fromarray((m*255).astype('uint8')));r.alpha_composite(b);return r
def nokta(im,renk,cell=6):
    """Halftone, one ink on paper."""
    g=np.asarray(ImageOps.autocontrast(im.convert('L'),2)).astype(float)/255;h,w=g.shape
    y,x=np.mgrid[0:h,0:w];t=math.radians(45);u=(x*math.cos(t)+y*math.sin(t))/cell*2*math.pi;v=(-x*math.sin(t)+y*math.cos(t))/cell*2*math.pi
    d=(np.cos(u)+np.cos(v))/4+.5;k=np.clip((d-(g*.98-.05))*4+.5,0,1)[...,None]
    o=np.array(renk)*k+np.array(KAGIT)*(1-k)
    r=Image.fromarray(o.astype('uint8')).convert('RGBA');r.putalpha(im.getchannel('A'));return r
def golge(t,im,x,y):
    s=Image.new('RGBA',im.size,(28,27,25,0));s.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.26)));t.alpha_composite(s,(max(0,x+3),max(0,y+7)));t.alpha_composite(im,(x,y))
def sekil(t,ad,renk,cx,cy,b,aci,rng):
    c=RENK.get(renk);L=Image.new('L',t.size)
    if ad=='isin' or ad.startswith('bulut'):
        p=Image.open(f'{SKY}/{ad}.webp').convert('RGBA');p=p.crop(p.getbbox());p=p.resize((int(p.width*b/p.height),b),Image.LANCZOS).rotate(aci,expand=True,resample=Image.BICUBIC);t.alpha_composite(p,(max(0,int(cx-p.width/2)),max(0,int(cy-p.height/2))));return
    d=ImageDraw.Draw(L)
    if ad=='daire': pts=[(cx+b/2*math.cos(a),cy+b/2*math.sin(a)) for a in np.linspace(0,2*math.pi,40)[:-1]]
    if ad=='yarim': pts=[(cx+b/2*math.cos(a),cy+b/2*math.sin(a)) for a in np.linspace(math.pi,2*math.pi,24)]
    if ad=='kagit': pts=[(cx-b*.62,cy-b*.42),(cx+b*.55,cy-b*.5),(cx+b*.62,cy+b*.44),(cx-b*.5,cy+b*.5)]
    if ad=='dag': pts=[(cx-b*.8,cy+b*.5),(cx-b*.2,cy-b*.5),(cx+b*.1,cy-b*.15),(cx+b*.35,cy-b*.38),(cx+b*.85,cy+b*.5)]
    t0=math.radians(aci);pts=[(cx+(x-cx)*math.cos(t0)-(y-cy)*math.sin(t0),cy+(x-cx)*math.sin(t0)+(y-cy)*math.cos(t0)) for x,y in pts]
    d.polygon(pts,fill=255);v=np.asarray(L.filter(ImageFilter.GaussianBlur(5))).astype(float)/255
    m=np.clip((v-.5+.35*gurultu(t.width,t.height,16,rng))*9+.5,0,1)
    gr=1-(rng.random((t.height,t.width))<.05)*.35   # riso grain
    r=Image.new('RGBA',t.size,c+(0,));r.putalpha(Image.fromarray((m*gr*255).astype('uint8')));t.alpha_composite(r)
def sahne(ad,s):
    rng=np.random.default_rng(sum(map(ord,ad)));W,H=s.get('boy',[960,760]);t=Image.new('RGBA',(W,H))
    for k in s['katman']:
        if 'sekil' in k: sekil(t,k['sekil'],k.get('renk','turuncu'),k['x'],k['y'],k['b'],k.get('aci',0),rng);continue
        im=Image.open(f'{CUT}/{k["n"]}.png');o=k['b']/im.height;im=im.resize((max(1,int(im.width*o)),k['b']),Image.LANCZOS)
        mono=k.get('mono') if MOD is None else (MOD=='mono' and 'gece')
        if mono: im=nokta(im,RENK[mono])
        if k.get('ayna'): im=ImageOps.mirror(im)
        im=im.rotate(k.get('aci',0),expand=True,resample=Image.BICUBIC);im=kenar(im,k.get('pay',9),rng);golge(t,im,int(k['x']-im.width/2),int(k['y']-im.height/2))
    t=t.crop(t.getbbox());t.save(f'{OUT}/{ad}.webp',quality=70,alpha_quality=80,method=6);k=t.resize((t.width//2,t.height//2),Image.LANCZOS);k.save(f'{OUT}/{ad}-k.webp',quality=70,alpha_quality=80,method=6);OLCU[ad]=t.size;print(ad,t.size,os.path.getsize(f'{OUT}/{ad}.webp')//1024,'KB')
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for ad,s in json.load(open(SC)).items(): sahne(ad,s)
    json.dump({k:list(v) for k,v in sorted(OLCU.items())},open(f'{OUT}/olcu.json','w'),indent=2)
