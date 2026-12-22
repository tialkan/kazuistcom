"""Blue-screen cut, spill removal, paper edge. usage: kes.py SRC OUT names..."""
import sys,glob,os
import numpy as np
from PIL import Image,ImageFilter
S,O=sys.argv[1],sys.argv[2];ad=sys.argv[3:]
os.makedirs(O,exist_ok=True)
DOLU={'baykus','durbun','kamera'}
def kes(f):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255
    r,g,b=a[...,0],a[...,1],a[...,2];m=np.maximum(r,g)
    # blue ratio, damped in near black where noise dominates
    k=(b-m)/(b+.04)
    al=1-np.clip((k-.16)/(.46-.16),0,1);al=al*al*(3-2*al)
    b2=np.minimum(b,m+.02)
    im=Image.fromarray((np.dstack([r,g,b2,al])*255).astype('uint8'))
    return im
def doldur(im):
    # bluish eyes and lenses are part of the object: close inner holes, keep the original brightness
    from PIL import ImageDraw
    A=im.getchannel('A').point(lambda v:255 if v>128 else 0);b=Image.new('L',(A.width+2,A.height+2));b.paste(A,(1,1))
    ImageDraw.floodfill(b,(0,0),128);ic=np.asarray(b.crop((1,1,A.width+1,A.height+1)))!=128
    ic=np.asarray(Image.fromarray((ic*255).astype('uint8')).filter(ImageFilter.MinFilter(5)))>0
    a=np.array(im);a[...,3]=np.where(ic,255,a[...,3]);return Image.fromarray(a)
def temizle(im):
    # keep components of a decent size only (specks)
    from collections import deque
    A=np.asarray(im)[...,3]>90;k=4;s=A[::k,::k];h,w=s.shape;et=np.zeros((h,w),int);n=0;boy=[0]
    for y,x in zip(*np.nonzero(s)):
        if et[y,x]:continue
        n+=1;et[y,x]=n;q=deque([(y,x)]);c=0
        while q:
            i,j=q.popleft();c+=1
            for u,v in((i+1,j),(i-1,j),(i,j+1),(i,j-1)):
                if 0<=u<h and 0<=v<w and s[u,v] and not et[u,v]:et[u,v]=n;q.append((u,v))
        boy.append(c)
    iyi=np.array([c>=max(boy)*.004 for c in boy]);iyi[0]=False
    M=Image.fromarray((iyi[et]*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).resize((s.shape[1]*k,s.shape[0]*k),0)
    M2=Image.new('L',im.size);M2.paste(M);al=np.asarray(im)[...,3]*(np.asarray(M2)>0);im.putalpha(Image.fromarray(al.astype('uint8')))
    return im.crop(im.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox())
for n in ad:
    f=glob.glob(f'{S}/zip[as]/**/{n}.png',recursive=True)[0]
    im=kes(f);im=temizle(doldur(im) if n in DOLU else im);im.save(f'{O}/{n}.png');print(n,im.size,end=' ')
