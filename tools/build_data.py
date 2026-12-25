"""Turn the raw OpenStreetMap extract + elevation samples into data/campus.json.
World frame: metres from 60.1850 N, 24.8270 E. +x east, +z south, y up (0 = sea level)."""
import json, math, base64, random
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
random.seed(7)
S=900                      # half-size of the world
o=json.load(open('data/osm_raw.json')); dem=json.load(open('data/dem.json'))
def pts(g):
    x=y=0; P=[]
    for i in range(0,len(g),2): x+=g[i]; y+=g[i+1]; P.append((x/10,y/10))
    return P
def poly(p,holes=()):
    if len(p)<4: return None
    q=Polygon(p,holes)
    q=q if q.is_valid else q.buffer(0)
    if q.is_empty: return None
    if q.geom_type!='Polygon': q=max(getattr(q,'geoms',[q]),key=lambda a:a.area)
    return q if q.geom_type=='Polygon' and q.area>1 else None
W=[(i,t,pts(g)) for i,t,g in o['ways']]
def ring_join(m,role):
    segs=[pts(g) for r,g in m if (r or 'outer')==role]; out=[]
    while segs:
        a=segs.pop(0)
        while a[0]!=a[-1]:
            for k,b in enumerate(segs):
                if b[0]==a[-1]: a+=b[1:]
                elif b[-1]==a[-1]: a+=b[::-1][1:]
                elif b[-1]==a[0]: a=b[:-1]+a
                elif b[0]==a[0]: a=b[::-1][:-1]+a
                else: continue
                segs.pop(k); break
            else: break
        if len(a)>3 and a[0]==a[-1]: out.append(a)
    return out
R=[(i,t,ring_join(m,'outer'),ring_join(m,'inner')) for i,t,m in o['rels']]
world=box(-S,-S,S,S)
# --- land and water -------------------------------------------------------
C={i:p for i,t,p in W if t.get('natural')=='coastline'}
a=C[1017419862]+C[212770490][1:]                     # Otaniemi mainland, south to north
land1=Polygon(a+[(-4000,a[-1][1]),(-4000,a[0][1])]).buffer(0)
b=C[1017419864]+C[4711036][1:]
land2=Polygon(b).buffer(0)
land=land1.union(land2).intersection(world)
ponds=[]
for i,t,p in W:
    if t.get('natural')=='water' and poly(p): ponds.append((t.get('name',''),poly(p)))
for i,t,ou,inn in R:
    if t.get('natural')=='water':
        for r in ou: ponds.append((t.get('name',''),poly(r,inn)))
ponds=[(n,p) for n,p in ponds if p and p.intersects(world)]
N=601; step=2*S/(N-1)
def raster(geoms,n=N,val=1):
    im=Image.new('L',(n,n),0); d=ImageDraw.Draw(im); f=lambda q:[((x+S)/(2*S)*(n-1),(z+S)/(2*S)*(n-1)) for x,z in q]
    for g in geoms:
        for q in getattr(g,'geoms',[g]):
            if q.geom_type!='Polygon': continue
            d.polygon(f(q.exterior.coords),fill=val)
            for h in q.interiors: d.polygon(f(h.coords),fill=0)
    return np.array(im)
landm=raster([land])>0; pondm=raster([p for n,p in ponds])>0
# --- ground: the source is a SURFACE model on the ellipsoid, so strip trees/buildings
H=np.array(dem['h'])/10-15.7
e=nd.minimum_filter(nd.median_filter(H,3),5); e=nd.maximum_filter(e,3); e=nd.gaussian_filter(e,1.7)
gx=np.linspace(-S,S,N); q=np.meshgrid((gx+1000)/20,(gx+1000)/20,indexing='ij')
G=nd.map_coordinates(e,q,order=3,mode='nearest')
d=nd.distance_transform_edt(landm)*step
G=np.where(landm,np.minimum(np.maximum(G,0.9),0.35+d*0.11),-np.minimum(2.2,.3+nd.distance_transform_edt(~landm)*step*.12))
G=nd.gaussian_filter(G,1.2)
pondlist=[]
for n,p in ponds:
    m=raster([p])>0
    if m.sum()<3 or not landm[m].any(): continue
    ringm=nd.binary_dilation(m,iterations=3)&~m
    lv=float(np.percentile(G[ringm],15))-.35
    G=np.where(m,lv-1.2,G); G=np.where(ringm&(G<lv+.25),lv+.25,G)
    pondlist.append({'n':n,'y':round(lv,2),'p':[round(v,1) for xy in p.exterior.coords[:-1] for v in xy],'h':[[round(v,1) for xy in h.coords[:-1] for v in xy] for h in p.interiors]})
def gy(x,z):
    i=(z+S)/step; j=(x+S)/step
    i=min(max(i,0),N-1.001); j=min(max(j,0),N-1.001); a,b=int(i),int(j); u,v=i-a,j-b
    return (G[a,b]*(1-u)*(1-v)+G[a+1,b]*u*(1-v)+G[a,b+1]*(1-u)*v+G[a+1,b+1]*u*v)
# --- buildings ------------------------------------------------------------
OV={ # name: (style, colour, height override)
 'Kandidaattikeskus':('ribbon','#b05c43',11.5),'Aalto-yliopisto Harald Herlin -oppimiskeskus':('aalto','#b25d44',10),
 'Väre':('fins','#a05a46',None),'Kauppakorkeakoulu':('fins','#a6604b',None),'A Bloc':('glass','#7d4335',None),
 'Marsio':('marsio','#b76049',None),'Kide':('kide','#c07a58',12.6),'Dipoli':('copper','#4d5a4e',None),
 'Servin mökki':('smokki','#a65a42',4.2),'Rantasauna':('wood','#6b4a36',4.6),'Otaniemen kappeli':('brick','#a34f38',7),
 'Otaniemen vesitorni':('concrete','#b3aea3',None),'Tietotekniikan talo':('ribbon','#b05f48',None),
 'Nanotalo':('ribbon','#b4664e',11),'Aalto VTT Micronova':('glass','#8b9397',None),
 'Radisson Blu Otaniemi':('ribbon','#c9c3b6',None),'Aalto Meritekniikka':('ribbon','#b5654d',9),
 'Otahalli':('punched','#b9b3a7',None),'Aalto Materiaalitekniikka':('ribbon','#b15f47',None),
 'Aalto-yliopisto Kemian tekniikan korkeakoulu':('ribbon','#b5634c',None)}
DEF={'university':('ribbon','#b06047',10.6),'apartments':('punched','#b97058',13),'residential':('punched','#b98a6c',12),'office':('glass','#8d9296',14),
 'commercial':('ribbon','#a7a39b',9),'yes':('punched','#a69a8b',5),'garage':('blank','#96897a',2.9),'garages':('blank','#96897a',2.9),'shed':('wood','#7c3f31',2.8),
 'service':('blank','#8c8a84',3.2),'retail':('glass','#92908a',5),'industrial':('ribbon','#8f6d5c',8),'school':('ribbon','#b97058',9),'terrace':('punched','#cbbfae',7),
 'detached':('punched','#c9b48f',7),'house':('punched','#c9b48f',7),'semidetached_house':('punched','#c4b49b',7),'parking':('blank','#a19c93',9),'chapel':('brick','#a34f38',7),'sauna':('wood','#6b4a36',4)}
PLAST=['#a5573f','#9d4e39','#b0674e','#cfc6b5','#d8d0c0','#b57a58']
def num(t,k):
    try: return float(str(t.get(k,'')).split()[0].replace(',','.'))
    except Exception: return None
def height(t,dflt):
    h=num(t,'height'); lv=num(t,'building:levels')
    return h if h else (lv*3.45+.7 if lv else dflt)
def base(t):
    m=num(t,'min_height'); l=num(t,'building:min_level')
    return m if m is not None else (l*3.45 if l else 0)
def under(t): return t.get('location')=='underground' or (num(t,'layer') or 0)<0 or (num(t,'level') or 0)<0
parts=[(i,t,poly(p)) for i,t,p in W if 'building:part' in t and not under(t)]
parts=[p for p in parts if p[2]]; tree=STRtree([p[2] for p in parts])
B=[]; seen=set()
# Amfi auditorium: a fan (centre 31.5,-64.5) cut out of the main building and modelled by hand in src/landmarks.js
def fan(r0,r1,a0=-49,a1=37):
    A=[math.radians(a0+(a1-a0)*i/16) for i in range(17)]; P=lambda r,a:(31.5+r*math.sin(a),-64.5-r*math.cos(a))
    return Polygon([P(r0,a) for a in A]+[P(r1,a) for a in reversed(A)])
FAN=fan(3,38.6)
src=[(i,t,poly(p)) for i,t,p in W if 'building' in t and not under(t)]
for i,t,ou,inn in R:
    if 'building' in t:
        for r in ou: src.append((i,t,poly(r,inn)))
src=[a for a in src if a[0]!=402618642]                 # parent outline over Vare, School of Business and A Bloc
src.sort(key=lambda a:a[2].area if a[2] else 0)       # smallest building claims its parts first
def flat(q): return [[round(v,1) for xy in r.coords[:-1] for v in xy] for r in [q.exterior,*q.interiors]]
AMFI={1042625817,1573287436,1573287437,1573287438,26390331}
for i,t,q in src:
    if not q or not q.representative_point().within(box(-S+5,-S+5,S-5,S-5)): continue
    k=t['building']; nm=t.get('name')
    if nm=='Kandidaattikeskus':
        q=q.difference(FAN); q=max(getattr(q,'geoms',[q]),key=lambda a:a.area)
    st,col,dh=DEF.get(k,('punched','#a69a8b',5))
    if k in('apartments','residential'): col=PLAST[(i//7)%len(PLAST)]
    ovh=None
    if nm in OV: st,col,ovh=OV[nm]
    elif t.get('building:material')=='brick' and k not in('garage','garages'): col='#b3614a'
    elif t.get('building:colour','').startswith('#'): col=t['building:colour']
    h=ovh or height(t,dh)
    if k=='yes' and q.area>400 and 'building:levels' not in t: h=9
    if k=='yes' and q.area<70: st,col,h='link','#3a3f42',2.9
    roof=k in('roof','canopy','carport')
    sol=[]; cov=[]
    for j in tree.query(q):
        pi,pt,pq=parts[j]
        if pi in seen or pi in AMFI: continue
        if pq.intersection(q).area<.6*pq.area: continue
        seen.add(pi)
        known='height' in pt or 'building:levels' in pt
        if not known and k=='university' and nm=='Kandidaattikeskus': continue
        ph=height(pt,h); pb=base(pt); pr=pt.get('building:part')=='roof'
        if pr and pb==0: pb=max(0,ph-.5)
        m=pt.get('building:material') or ''; ps=st; pc=col
        if m=='glass': ps='glass'
        if m=='copper': ps,pc='copper','#4f6156'
        if m=='brick': pc='#b3614a'
        if m=='wood': ps,pc='wood','#8a6446'
        if m=='concrete': ps,pc='concrete','#a9a59b'
        c=pt.get('building:colour','')
        if c.startswith('#') and nm not in('Dipoli',): pc=c
        if known or pb: 
            sol.append({'r':flat(pq),'h':round(ph,1),'b':round(pb,1),'s':ps,'c':pc}); cov.append(pq if pb==0 else pq.buffer(-.01))
    if nm in('Väre','Kauppakorkeakoulu','A Bloc'):   # brick towers, printed-glass boxes and dark glass links; which is which is partly a guess
        sol=[];cov=[]
        for pi,pt,pq in parts:
            if pq.intersection(q).area<.6*pq.area or pq.area<20: continue
            lv=num(pt,'building:levels'); big=pq.area>700
            if lv==2 or big or pt.get('building:material')=='glass': continue
            elif pi in(815467162,815467141,815467145,815467150,815467156,815467159,815467163): s1,c1,h1='print','#a65a45',13.4
            else: s1,c1,h1='vslit','#a65a45',15.2 if lv==3 else 13.8
            sol.append({'r':flat(pq),'h':h1,'b':0,'s':s1,'c':c1}); cov.append(pq)
        rest=q.difference(unary_union(cov).buffer(.05))
        for g1 in getattr(rest,'geoms',[rest]):
            if g1.geom_type=='Polygon' and g1.area>6: sol.append({'r':flat(g1),'h':8.6,'b':0,'s':'link','c':'#23282b'})
        cov=[q]
    if nm=='Marsio':
        for s1 in sol: s1['h']=15 if s1['h']>10 else 10.4
    if nm=='Kide':
        r1=q.minimum_rotated_rectangle.intersection(q).buffer(-13); r1=max(getattr(r1,'geoms',[r1]),key=lambda a:a.area)
        if not r1.is_empty: sol.append({'r':flat(r1),'h':16,'b':0,'s':'blank','c':'#2a2624'})
    if k in('apartments','residential','yes') and 440<q.centroid.x<620 and -420<q.centroid.y<-190:
        col='#a65a45'                                   # Teekkarikyla: red brick
        for s1 in sol: s1['c']=col
    full=unary_union(cov).intersection(q).area/q.area if cov else 0
    if full<.8 or not sol:
        sh=pt_shape=t.get('roof:shape')
        g=1 if sh=='gabled' and len(q.exterior.coords)==5 else 0
        rr=q.simplify(.15)
        sol.insert(0,{'r':flat(rr if rr.geom_type=='Polygon' else q),'h':round(h,1),'b':round(max(base(t),h-.4 if roof else 0),1),'s':'blank' if roof else st,'c':col,**({'g':1} if g else {})})
    if nm=='Otaniemen vesitorni': sol=[]          # modelled by hand
    zs=[gy(x,z) for x,z in q.exterior.coords]
    e={'id':i,'y':round(min(zs),2),'t':round(float(np.mean(zs)),2),'s':sol}
    if nm: e['n']=nm
    if t.get('name:en'): e['e']=t['name:en']
    if roof: e['o']=1
    e['m']=[round(q.representative_point().x),round(q.representative_point().y)]
    B.append(e)
print('buildings',len(B),'solids',sum(len(b['s']) for b in B))
bunion=unary_union([q for i,t,q in src if q and t['building'] not in('roof','canopy')])
# --- roads, paths, areas ---------------------------------------------------
RW={'motorway':11,'motorway_link':6,'trunk':9,'trunk_link':6,'primary':9,'secondary':8,'tertiary':7.5,'unclassified':6.5,'residential':6,'service':4.4,'track':3,'cycleway':3.2,'footway':2.4,'path':1.5,'pedestrian':4,'steps':2.6,'platform':2.5}
PAVE={'motorway','motorway_link','trunk','trunk_link','primary','secondary','tertiary','unclassified','residential','service'}
roads=[];areas=[]; rails=[]; steps=[]
AR={}
for i,t,p in W:
    if under(t) or t.get('tunnel') in('yes','building_passage') : continue
    if not LineString(p).intersects(world) if len(p)>1 else True: continue
    hw=t.get('highway'); fp=[round(v,1) for xy in p for v in xy]
    if hw in RW:
        closed=p[0]==p[-1] and len(p)>4 and (t.get('area')=='yes' or hw in('pedestrian','platform'))
        su=t.get('surface',''); kind=1 if hw in PAVE or su=='asphalt' and hw!='footway' else 2
        if hw=='path' or su in('gravel','fine_gravel','ground','dirt','unpaved','compacted','wood'): kind=3
        if closed: areas.append([2,fp])
        else: roads.append([kind,num(t,'width') or RW[hw],fp,1 if hw in('footway','cycleway','pedestrian','path') else 0])
        continue
    a=None
    if t.get('amenity')=='parking': a=1
    elif t.get('leisure')=='pitch': a=5
    elif t.get('natural')=='wood' or t.get('landuse')=='forest': a=4
    elif t.get('natural')=='scrub': a=6
    elif t.get('natural')=='wetland': a=7
    elif t.get('natural') in('bare_rock','scree','shingle'): a=8
    elif t.get('man_made')=='pier': a=9
    if a and len(p)>3: areas.append([a,fp])
    if t.get('railway')=='light_rail': rails.append(p)
for i,t,ou,inn in R:
    if t.get('name') in('Korkeakouluaukio','Ekonominaukio','Alvarinaukio') or t.get('highway')=='pedestrian':
        for r in ou: areas.append([2,[round(v,1) for xy in r for v in xy]])
    if t.get('natural')=='wood':
        for r in ou: areas.append([4,[round(v,1) for xy in r for v in xy]])
areas.sort(key=lambda a:{4:0,6:1,7:1,8:2,5:3,1:4,2:5,9:6}[a[0]])
# one tram track: walk connected pieces north-west -> south
def chain(start):
    cur=start; path=[cur]; used=set()
    while True:
        best=None
        for k,r in enumerate(rails):
            if k in used: continue
            if math.dist(r[0],cur)<1: best=(k,r)
        if not best: break
        used.add(best[0]); path+=best[1][1:]; cur=path[-1]
    return path
tram=chain((-804.5,-255.4)); tram2=chain((221.2,904.0))
print('tram',len(tram),tram[0],tram[-1],len(tram2),tram2[-1])
# --- trees -----------------------------------------------------------------
rl=[LineString(list(zip(r[2][::2],r[2][1::2]))).buffer(r[1]/2+(1.6 if r[0]==1 else .9)) for r in roads if len(r[2])>3]
hard=[Polygon(list(zip(a[1][::2],a[1][1::2]))).buffer(0) for a in areas if a[0] in(1,2,5,9)]+[LineString(r).buffer(4) for r in rails]
block=unary_union(rl+hard+[bunion.buffer(2.4)]+[p for n,p in ponds]).union(world.difference(land.buffer(-3)))
from shapely.prepared import prep
pb=prep(block); woods=unary_union([Polygon(list(zip(a[1][::2],a[1][1::2]))).buffer(0) for a in areas if a[0]==4]); pw=prep(woods)
scr=prep(unary_union([Polygon(list(zip(a[1][::2],a[1][1::2]))).buffer(0) for a in areas if a[0]==6]))
T=[]
for n in o['nodes']:
    if n[0].get('natural')=='tree' and abs(n[1]/10)<S and abs(n[2]/10)<S: T.append([2 if random.random()<.75 else 0,n[1]/10,n[2]/10,random.uniform(.8,1.15)])
mapped=len(T)
g=7.2; n=int(2*S/g)
for a in range(n):
    for b in range(n):
        x=-S+(a+random.random())*g; z=-S+(b+random.random())*g; P=Point(x,z)
        inw=pw.contains(P); ins=not inw and scr.contains(P)
        edge=abs(x)>800 or z>835 or z<-835                        # outside the mapped extract
        if not(inw or ins or edge): continue
        if ins and random.random()<.72 or edge and not inw and random.random()<.55: continue
        if pb.contains(P): continue
        r=math.sin(x*.013+2)+math.cos(z*.017)+random.uniform(-1.2,1.2)
        T.append([2 if ins or r>.75 else (0 if r>-.35 else 1),x,z,random.uniform(.7,1.25)*(.55 if ins else 1)])
print('trees',mapped,len(T))
trees=[v for t in T for v in(t[0],round(t[1],1),round(t[2],1),round(t[3],2))]
nodes={k:[] for k in('lamp','flag','stop','bike','bench')}
for n in o['nodes']:
    t=n[0]; p=[n[1]/10,n[2]/10]
    if max(abs(p[0]),abs(p[1]))>S-5: continue
    for k,c in(('lamp',t.get('highway')=='street_lamp'),('flag',t.get('man_made')=='flagpole'),('stop',t.get('highway')=='bus_stop'),('bike',t.get('amenity')=='bicycle_rental'),('bench',t.get('amenity')=='bench')):
        if c: nodes[k]+=p
# parked cars
cars=[]
for a in areas:
    if a[0]!=1: continue
    q=Polygon(list(zip(a[1][::2],a[1][1::2]))).buffer(0)
    if q.area<60 or q.is_empty: continue
    rr=q.minimum_rotated_rectangle; c=list(rr.exterior.coords)
    e1=(c[1][0]-c[0][0],c[1][1]-c[0][1]); e2=(c[2][0]-c[1][0],c[2][1]-c[1][1])
    if math.hypot(*e1)<math.hypot(*e2): e1,e2=e2,(-e1[0],-e1[1])
    L,M=math.hypot(*e1),math.hypot(*e2); u=(e1[0]/L,e1[1]/L); v=(e2[0]/M,e2[1]/M)
    o0=min(((p[0]*u[0]+p[1]*u[1]) for p in c)),min(((p[0]*v[0]+p[1]*v[1]) for p in c))
    row=3
    while row<M-1:
        s=1.6
        while s<L-1:
            x=(o0[0]+s)*u[0]+(o0[1]+row)*v[0]; z=(o0[0]+s)*u[1]+(o0[1]+row)*v[1]
            if random.random()<.33 and q.buffer(-1.6).contains(Point(x,z)): cars+=[round(x,1),round(z,1),round(math.atan2(v[0],v[1]),2)]
            s+=2.7
        row+=8.2 if M>9 else 99
print('cars',len(cars)//3)
clim=json.load(open('data/climate.json'))
out={'S':S,'N':N,'ground':base64.b64encode(np.round(G*100).astype('<i2').tobytes()).decode(),'land':[[round(v,1) for xy in q.exterior.simplify(.4).coords[:-1] for v in xy] for q in getattr(land,'geoms',[land])],
 'ponds':pondlist,'buildings':B,'roads':roads,'areas':areas,'tram':[round(v,1) for p in tram for v in p],'tram2':[round(v,1) for p in tram2 for v in p],'trees':trees,'nodes':nodes,'cars':cars,'climate':clim}
json.dump(out,open('data/campus.json','w'),ensure_ascii=False,separators=(',',':'))
import os; print(os.path.getsize('data/campus.json')//1024,'KB', 'ground',G.min(),G.max())
for n,x,z in(('amfi',30,-65),('dipoli',299,-14),('tower',-394,423),('smokki',524,-381),('vare',-111,-69),('alvarinaukio',242,165),('rantasauna',681,-360),('ossinlampi',286,-360)): print(n,round(gy(x,z),1),end='; ')
im=Image.fromarray(np.uint8(np.clip((G+3)*7,0,255)));im.save('/tmp/g.png')
