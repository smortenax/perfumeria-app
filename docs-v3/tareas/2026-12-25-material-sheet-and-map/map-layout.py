"""Lays out the material map in cells and measures it (research 9, 2026-12-25).
Reads v3/datos, migracion-v3/maestra and migracion-v3/perfumate; writes nothing. Needs numpy and scipy.
Run: python3 map-layout.py"""
import csv,json,sqlite3,collections as C,re,math
csv.field_size_limit(10**9)
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../')
F2A={'Citrus':'citrus','Green':'green','Herbal':'green','Aromatic':'green','Camphoraceous':'green','Minty':'green','Ozonic':'ozonic','Marine':'ozonic','Aldehydic':'ozonic','Floral':'floral','Honey':'floral','Powdery':'floral','Fruity':'fruity','Spicy':'spicy','Anisic':'spicy','Woody':'woody','Earthy':'woody','Smoky':'woody','Tobacco like':'woody','Animal like':'animal','Musk like':'animal','Gourmand':'gourmand','Balsamic':'gourmand','Food Like':'transformed','Acidic':'transformed','Sulfurous':'transformed'}
TM={}
for r in csv.DictReader(open(R+'migracion-v3/web/datasets/term-map-propuesta.csv')):
  if r['fuente']=='perfumate_familia': TM[r['termino'].lower()]=r['descriptor_fig_elegido'] or r['propuesta']
FAM=['citrus','green','ozonic','floral','fruity','spicy','woody','animal','transformed','gourmand']
M=list(csv.DictReader(open(R+'v3/datos/materials.csv')))
con=sqlite3.connect('file:'+R+'migracion-v3/perfumate/perfumate.sqlite3?mode=ro',uri=True)
P=C.defaultdict(list)
for name,cas,f in con.execute('select name,cas,families_json from materials'):
  f=json.loads(f)
  if cas and f: P[cas.strip()].append((name,f))
def conv(f):
  s=C.Counter()
  for x in f:
    a=F2A.get(TM.get(x['name'].lower(),''))
    if x['name']=='Amber': a='animal'   # V3-76: amber goes to Animal
    if a: s[a]+=x['percentage']
  t=sum(s.values()); return {k:v/t for k,v in s.items()} if t else None
tok=lambda s:set(re.findall(r'[a-z0-9]+',s.lower()))
V={r['id']:r for r in csv.DictReader(open(R+'migracion-v3/maestra/maestra.csv'))}
out=[]
for m in M:
  o=dict(id=m['id'],n=m['name'],ab=m['abbreviation'],k=m['kind'],fam=m['family'],h=float(m['tenacity_hours'] or 0) or None,i=int(m['impact'] or 0) or None,t=m['tier'],solv=m['solvent']=='true')
  c=[x for k in [m['cas'],*json.loads(m['other_cas'] or '[]')] for x in P.get(k,[])]; o['np']=len(c)
  if c:
    nm=tok(m['name']+' '+' '.join(json.loads(m['aliases'] or '[]')))
    c=max(c,key=lambda x:len(tok(x[0])&nm)/len(tok(x[0])|tok(m['name'])))
    o['p']=conv(c[1])
  else:o['p']=None
  v=V.get(m['id'],{}).get('familia_votos','')
  d={}
  for x in v.split(';'):
    x=x.strip().rsplit(' ',1)
    if len(x)==2:d[x[0]]=int(x[1])
  o['v']=d; o['ns']=int(V.get(m['id'],{}).get('familia_fuentes') or 0)
  out.append(o)
import numpy as np, random
from scipy.optimize import linear_sum_assignment as LSA
rng=np.random.default_rng(4); random.seed(4)
A=[o for o in out if o['fam'] and not o['solv']]
F=[f for f in FAM]
for o in A:
  o['s']=None;o['secs']=[];o['sec']=None;o['lean']=None
  if o['ns']>=2:
    o['s']=dict(o['v']); h=max(o['v'].get(o['fam'],0),1); t={k:x for k,x in o['v'].items() if k!=o['fam']}
    mx=max(t.values(),default=0); o['lean']=min(1,mx/h) if mx else 0
    o['secs']=[k for k,x in t.items() if x==mx] if mx else []
    if len(o['secs'])>1 and o['p']:
      q=sorted((k for k in o['secs'] if k in o['p']),key=lambda k:-o['p'][k])
      if q:o['secs']=q[:1]+[k for k in q[1:] if o['p'][k]==o['p'][q[0]]]
    o['sec']=o['secs'][0] if o['secs'] else None
W=np.zeros((10,10))
for o in A:
  if o['s']:
    for k,v in [(k,x/max(o['ns'],1)) for k,x in o['s'].items()]:
      if k!=o['fam']: i,j=F.index(o['fam']),F.index(k); W[i,j]+=v; W[j,i]+=v
W*=900/W.sum()
n=np.array([sum(o['fam']==f for o in A) for f in F]); r=np.sqrt(n/np.pi)
ASP=880/800
def cost(p):
  c=0
  d=np.hypot(*(p[:,None]-p[None]).transpose(2,0,1)); g=d-r[:,None]-r[None]
  iu=np.triu_indices(10,1); g=g[iu];w=W[iu]
  c=(w*np.maximum(g,0)).sum()/3+ (np.maximum(-g,0)**2).sum()*6
  q=np.abs(p/np.array([ASP**.5,ASP**-.5]))+r[:,None]*.95; H=np.sqrt(n.sum())/2
  return c+(np.maximum(q-H,0)**2).sum()*8
best=None
for t in range(16):
  p=rng.normal(size=(10,2))*7;c=cost(p);T=40
  for k in range(16000):
    q=p.copy();i=rng.integers(10)
    if rng.random()<.15: j=rng.integers(10);q[[i,j]]=q[[j,i]]
    else:q[i]+=rng.normal(size=2)*(.3+T/12)
    e=cost(q)
    if e<c or rng.random()<math.exp((c-e)/T):p,c=q,e
    T*=.9995
  if best is None or c<best[0]:best=(c,p)
P0=best[1]
# hex cells in a compact land: take N cells nearest to region centres weighted
N=len(A); pts=[]
dx=1.0746;dy=dx*math.sqrt(3)/2
for a in range(-24,25):
  for b in range(-24,25): pts.append((a*dx+(b%2)*dx/2,b*dy))
pts=np.array(pts)
P1=P0-np.average(P0,axis=0,weights=n)
D=((pts[:,None]-P1[None])**2).sum(2)-r[None]**2
keep=np.argsort((np.maximum(np.abs(pts[:,0])/ASP**.5,np.abs(pts[:,1])*ASP**.5)*.55+np.hypot(pts[:,0]/ASP**.5,pts[:,1]*ASP**.5)*.45))[:N]
C_=pts[keep]
slots=np.repeat(np.arange(10),n)
cen=P1.copy()
for it in range(4):
  c=((C_[:,None]-cen[slots][None])**2).sum(2); a,b=LSA(c); lab=slots[b][np.argsort(a)]
cc=np.array([C_[lab==i].mean(0) for i in range(10)])
# adjacency
adj=np.zeros((10,10),bool)
for i in range(N):
  d=np.hypot(*(C_-C_[i]).T)
  for j in np.where((d<dx*1.05)&(d>0))[0]: adj[lab[i],lab[j]]=1
for o in A:o['cell']=None
for i,f in enumerate(F):
  ms=[o for o in A if o['fam']==f]; ce=np.where(lab==i)[0]; X=C_[ce]
  rad=np.hypot(*(X-cc[i]).T); K=len(ms)
  rk=np.argsort(np.argsort(rad))/max(1,K-1)          # 0 centre ..1 edge
  # distance is a rank: no split goes last
  key=[o['lean'] if o['lean'] is not None else 9 for o in ms]
  has=[o for o in ms if o['sec']]
  order=np.argsort(np.argsort(key,kind='stable'),kind='stable')/max(1,K-1)
  cost_=np.zeros((K,K))
  for a_,o in enumerate(ms):
    cost_[a_]=((rk-order[a_])*2.2)**2
    if o['sec'] or o['lean'] is None:
      u=sum((lambda z:z/np.hypot(*z))(cc[F.index(k)]-cc[i]) for k in o['secs']) if o['sec'] else cc[i]-C_.mean(0)
      u=u/max(np.hypot(*u),1e-6)
      v=(X-cc[i])/np.maximum(rad,.01)[:,None]
      cost_[a_]+=(1-v@u)*np.minimum(1,rk*1.6)
  a_,b_=LSA(cost_)
  for x,y in zip(a_,b_): ms[x]['cell']=int(ce[y])
if __name__=='__main__':
  print('N',N,dict(zip(F,n.tolist())))
  for i in range(10): print(F[i],'adj',[F[j] for j in range(10) if adj[i,j] and i!=j],'top co',[F[j] for j in np.argsort(-W[i])[:3]])
  lean=[o for o in A if o['sec']]
  print('lean',len(lean),'2nd adjacent',sum(any(adj[F.index(o['fam']),F.index(k)] for k in o['secs']) for o in lean),'tied 2nd',sum(len(o['secs'])>1 for o in lean),'core',sum(o['lean']==0 for o in A),'disputed',sum(o['lean']==1 for o in A),'unknown',sum(o['lean'] is None for o in A))
  ang=[]
  for o in lean:
    i=F.index(o['fam']);v=C_[o['cell']]-cc[i]
    ang.append(min(np.degrees(np.arccos(np.clip(u@v/np.hypot(*u)/max(1e-9,np.hypot(*v)),-1,1))) for u in [cc[F.index(k)]-cc[i] for k in o['secs']]))
  ang=np.array(ang);print('within 45',(ang<=45).mean(),(ang<=45).sum(),'within 90',(ang<=90).mean(),'median',np.median(ang))
  from scipy.stats import spearmanr
  for i,f in enumerate(F):
    m=[o for o in A if o['fam']==f and o['lean'] is not None]
    print(f,len(m),round(spearmanr([o['lean'] for o in m],[np.hypot(*(C_[o['cell']]-cc[i])) for o in m])[0],2),end='; ')
