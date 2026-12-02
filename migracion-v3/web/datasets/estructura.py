# ¿Aguantan las 10 familias de la app con otros datasets? Co-ocurrencia de los 27 del FIG en TGSC, Leffingwell, Sigma y PerfuMate.
import sys,runpy,collections,itertools,math,csv
import numpy as np
from scipy.cluster.hierarchy import linkage,fcluster
from scipy.spatial.distance import squareform
TM,P,PM=sys.argv[1:4]
sys.argv=['consenso.py','/dev/null',TM,P,PM,'/home/claude/perfumeria-lab/biblioteca/materiales.sqlite']
g=runpy.run_path('/tmp/claude-0/work/consenso.py')
votes=g['votes']
FIG2APP=runpy.run_path('/tmp/claude-0/work/familias_app.py',run_name='x') if False else None
FIG2APP={'Citrus':'citrus','Green':'green','Herbal':'green','Aromatic':'green','Camphoraceous':'green','Minty':'green','Ozonic':'ozonic','Marine':'ozonic','Aldehydic':'ozonic','Floral':'floral','Honey':'floral','Powdery':'floral','Fruity':'fruity','Spicy':'spicy','Anisic':'spicy','Woody':'woody','Earthy':'woody','Smoky':'woody','Tobacco like':'woody','Animal like':'animal','Musk like':'animal','Amber':'animal','Acidic':'transformed','Sulfurous':'transformed','Food Like':'transformed','Gourmand':'gourmand','Balsamic':'gourmand'}
AX=sorted(FIG2APP)
sets=[s for c,v in votes.items() for src,s in v.items() if src!='fig' and s]
N=len(sets); cnt=collections.Counter(a for s in sets for a in s)
co=collections.Counter(p for s in sets for p in itertools.combinations(sorted(s),2))
print('conjuntos (fuente, CAS):',N); print({a:cnt[a] for a in AX})
idx={a:i for i,a in enumerate(AX)}; J=np.zeros((27,27))
for (a,b),k in co.items():
    if a in idx and b in idx:
        j=k/(cnt[a]+cnt[b]-k); J[idx[a],idx[b]]=J[idx[b],idx[a]]=j
np.fill_diagonal(J,1)
D=1-J; Z=linkage(squareform(D,checks=False),'average')
for k in (8,10,12):
    lab=fcluster(Z,k,'maxclust'); grp=collections.defaultdict(list)
    for a,l in zip(AX,lab): grp[l].append(a)
    print(f'\n== {k} grupos por los datos'); 
    for l,m in sorted(grp.items()): print('  ',', '.join(f'{a}({FIG2APP[a]})' for a in m))
# cohesion de cada familia de la app: media de Jaccard dentro, y su vecino mas fuerte fuera
print('\n== familias de la app')
fams=collections.defaultdict(list)
for a,f in FIG2APP.items(): fams[f].append(a)
for f,m in fams.items():
    inside=[J[idx[a],idx[b]] for a,b in itertools.combinations(m,2)]
    best={}
    for a in m:
        for b in AX:
            if FIG2APP[b]!=f:
                if J[idx[a],idx[b]]>best.get(a,(0,''))[0]: best[a]=(J[idx[a],idx[b]],b)
    print(f"{f:12} dentro={np.mean(inside) if inside else float('nan'):.2f} | "+'; '.join(f"{a}->{b} {j:.2f}" for a,(j,b) in best.items()))
