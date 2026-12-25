"""Shorelines and larger buildings around the mapped square -> data/far.json.
Input: data/far_raw.json, taken from OpenStreetMap (ODbL). Coastlines are delta-coded in 5 m units,
land on the left; buildings are "x/2,z/2,w/2,d/2,angle*20,height" rectangles."""
import json
from shapely.geometry import Polygon, LineString, box, Point
from shapely.ops import unary_union, polygonize
raw=json.load(open('data/far_raw.json')); L=[]
for s in raw['coast'].split('|'):
    x=z=0; p=[]
    for q in s[1:].split(' '):
        a,b=map(int,q.split(',')); x+=a; z+=b; p.append((x*5,z*5))
    if s[0]=='c' and p[0]!=p[-1]: p.append(p[0])
    L.append((s[0],LineString(p)))
W=box(-5000,-4600,5400,4600)
open_=[l.intersection(W) for k,l in L if k=='o']
faces=list(polygonize(unary_union([W.exterior]+open_)))
def side(f):                                   # +1 if the face lies on the land (left, seen from above) side
    v=0
    for l in open_:
        for g in getattr(l,'geoms',[l]):
            c=list(g.coords)
            for (x0,z0),(x1,z1) in zip(c,c[1:]):
                n=((x1-x0)**2+(z1-z0)**2)**.5
                if n<8: continue
                mx,mz=(x0+x1)/2,(z0+z1)/2; nx,nz=(z1-z0)/n,-(x1-x0)/n    # z is south, so left = (dz,-dx)
                if f.contains(Point(mx+nx*2,mz+nz*2)): v+=n
                if f.contains(Point(mx-nx*2,mz-nz*2)): v-=n
    return v
land=[f for f in faces if side(f)>0]
land=unary_union(land+[Polygon(l.coords).buffer(0) for k,l in L if k=='c' and len(l.coords)>3])
hole=box(-899,-899,899,899); land=land.difference(hole)
P=[]
for g in getattr(land,'geoms',[land]):
    g=g.simplify(9)
    if g.geom_type!='Polygon' or g.area<5000: continue
    P.append([[round(v) for xy in r.coords[:-1] for v in xy] for r in [g.exterior,*g.interiors]])
B=[[int(v) for v in b.split(',')] for b in raw['b'].split()]; ok=unary_union(land).buffer(15)
B=[b for b in B if ok.contains(Point(b[0]*2,b[1]*2)) and b[2]>3]
json.dump({'land':P,'b':[v for b in B for v in b]},open('data/far.json','w'),separators=(',',':'))
import os; print('polygons',len(P),'points',sum(len(r)//2 for p in P for r in p),'buildings',len(B),'area km2',round(land.area/1e6,1),os.path.getsize('data/far.json')//1024,'KB')
if __import__('sys').argv[1:]:
    from PIL import Image,ImageDraw
    im=Image.new('RGB',(1040,920),'#9bc4e0'); d=ImageDraw.Draw(im); T=lambda r:[((r[i]+5000)/10,(r[i+1]+4600)/10) for i in range(0,len(r),2)]
    for p in P:
        d.polygon(T(p[0]),fill='#7a9a5a')
        for h in p[1:]: d.polygon(T(h),fill='#9bc4e0')
    for b in B: x,y=(b[0]*2+5000)/10,(b[1]*2+4600)/10; d.ellipse([x-2,y-2,x+2,y+2],fill='#a33' if b[5]>40 else '#333')
    d.rectangle([410,370,590,550],outline='red'); im.save(__import__('sys').argv[1])
