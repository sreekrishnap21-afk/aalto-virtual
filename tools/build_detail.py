"""Street-level detail -> data/detail.json (decimetres, world frame of build_data.py).
Input: data/campus.json and data/detail_raw.json (OpenStreetMap, ODbL). Kerbs are the outline of the asphalt."""
import json, math, random
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union, linemerge
from shapely.strtree import STRtree
random.seed(3)
c=json.load(open('data/campus.json')); D=json.load(open('data/detail_raw.json'))
pr=lambda a:list(zip(a[::2],a[1::2])); W=box(-880,-880,880,880)
line=lambda r:LineString(pr(r[2]))
R=[r for r in c['roads'] if len(r[2])>3]
cars=[r for r in R if r[0]==1 and r[1]>=4]
asph=unary_union([line(r).buffer(r[1]/2) for r in cars]+[Polygon(pr(a[1])).buffer(0) for a in c['areas'] if a[0]==1])
cross=unary_union([line(r).buffer(r[1]/2+.3) for r in R if r not in cars])
bl=unary_union([Polygon(pr(s['r'][0])).buffer(0) for b in c['buildings'] for s in b['s'] if s['b']<2.3])
tram=unary_union([LineString(pr(c[k])).buffer(4) for k in('tram','tram2')])
def lines(g,mn=3,tol=.12):
    g=linemerge(g) if g.geom_type=='MultiLineString' else g; o=[]
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='LineString' and q.length>mn: o.append([round(v*10) for xy in q.simplify(tol).coords for v in xy])
    return o
kerb=lines(asph.boundary.intersection(W).difference(cross).difference(bl.buffer(.4)).difference(tram))
pav=unary_union([Polygon(pr(a[1])).buffer(0) for a in c['areas'] if a[0]==2])
edge=lines(pav.boundary.intersection(W).difference(asph.buffer(.4)).difference(cross).difference(bl.buffer(.6)).difference(tram))
out={'kerb':kerb,'edge':edge,'hedge':[],'wall':[],'fence':[],'rack':[],'bin':[],'table':[],'zebra':[],'dash':[],'shrub':[],'solar':[]}
walls=[]
for b in c['buildings']:
    for s in b['s']:
        q=pr(s['r'][0]); walls+=[LineString([q[i],q[(i+1)%len(q)]]) for i in range(len(q)) if math.dist(q[i],q[(i+1)%len(q)])>4]
wt=STRtree(walls); rl=[line(r) for r in cars]; rt=STRtree(rl)
def ang(l,p):
    s=l.project(p); a=l.interpolate(max(0,s-1.5)); b=l.interpolate(min(l.length,s+1.5)); return math.atan2(b.y-a.y,b.x-a.x)
num=lambda v:float(str(v).split()[0].replace(',','.')) if v and str(v)[0].isdigit() else 0
for k,n,cap,t,g in D:
    p=[(g[i]/10,g[i+1]/10) for i in range(0,len(g),2)]; P=Polygon(p).centroid if len(p)>3 else Point(p[0]) if len(p)==1 else LineString(p).centroid
    if not W.contains(P): continue
    x,z=round(P.x*10),round(P.y*10)
    if k=='hedge' and len(p)>1: out['hedge'].append(g)
    elif k in('wall','retaining_wall') and len(p)>1: out['wall'].append([round(min(2.2,num(cap) or (1. if k=='wall' else .7))*10)]+g)
    elif k=='fence' and len(p)>1: out['fence'].append(g)
    elif k=='bicycle_parking' and not bl.contains(P):
        if len(p)>3:
            r=list(Polygon(p).minimum_rotated_rectangle.exterior.coords); a,b=(r[0],r[1]) if math.dist(r[0],r[1])>math.dist(r[1],r[2]) else (r[1],r[2]); L=math.dist(a,b); an=math.atan2(b[1]-a[1],b[0]-a[0])
        else: an=ang(walls[wt.nearest(P)],P); L=max(2.4,min(12,(num(cap) or 10)*.45))
        out['rack'].append([x,z,round(an*100),round(min(L,26)*10),1 if t=='yes' else 0])
    elif k in('waste_basket','recycling'): out['bin'].append([x,z,1 if k=='recycling' else 0])
    elif k=='picnic_table': out['table'].append([x,z])
    elif k=='solar': out['solar'].append([round(v) for v in g])
    elif k=='crossing' and t not in('no','unmarked','traffic_signals',''):
        i=rt.nearest(P)
        if rl[i].distance(P)<4: out['zebra'].append([x,z,round(ang(rl[i],P)*100),round(cars[i][1]*10)])
for r in cars:                                   # centre-line dashes on the wider streets
    if r[1]>=7.5: out['dash'].append([round(v*10) for v in r[2]])
bad=unary_union([asph,cross,bl.buffer(1),pav])
A=[Polygon(pr(a[1])).buffer(0) for a in c['areas'] if a[0]==6]+[Polygon([(g[i]/10,g[i+1]/10) for i in range(0,len(g),2)]).buffer(0) for k,n,cp,t,g in D if k in('flowerbed',) and len(g)>6]
for q in A:
    q=q.intersection(W).difference(bad)
    if q.is_empty: continue
    a,b,e,f=q.bounds; n=int(q.area/5)
    for _ in range(min(n*3,1500)):
        p=Point(random.uniform(a,e),random.uniform(b,f))
        if q.contains(p) and random.random()<(e-a)*(f-b)/max(q.area,1)*n/max(1,min(n*3,1500)): out['shrub']+=[round(p.x*10),round(p.y*10)]
json.dump(out,open('data/detail.json','w'),separators=(',',':'))
import os
km=lambda L,o=0:round(sum(LineString([(l[i],l[i+1]) for i in range(o,len(l),2)]).length for l in L)/1e4,1)
print({k:len(v) for k,v in out.items()},'km',km(kerb),km(edge),km(out['hedge']),km(out['wall'],1),km(out['fence']),os.path.getsize('data/detail.json')//1024,'KB')
