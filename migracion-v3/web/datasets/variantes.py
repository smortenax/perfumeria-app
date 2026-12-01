import sys,runpy,collections,csv,re
TM,P,PM,MAT=sys.argv[1:5]
sys.argv=['consenso.py','/dev/null',TM,P,PM,'/home/claude/perfumeria-lab/biblioteca/materiales.sqlite']
g=runpy.run_path('/tmp/claude-0/work/consenso.py'); votes=g['votes']; ok=g['ok']
csv.field_size_limit(10**9)
mats=[m for m in csv.DictReader(open(MAT,encoding='utf-8')) if ok(m['cas']) and ok(m['cas']) in votes]
allc=[c for c,v in votes.items() if len(v)>=2]
BASE={'Citrus':'citrus','Green':'green','Herbal':'green','Aromatic':'green','Camphoraceous':'green','Minty':'green','Ozonic':'ozonic','Marine':'ozonic','Aldehydic':'ozonic','Floral':'floral','Honey':'floral','Powdery':'floral','Fruity':'fruity','Spicy':'spicy','Anisic':'spicy','Woody':'woody','Earthy':'woody','Smoky':'woody','Tobacco like':'woody','Animal like':'animal','Musk like':'animal','Amber':'animal','Acidic':'transformed','Sulfurous':'transformed','Food Like':'transformed','Gourmand':'gourmand','Balsamic':'gourmand'}
def var(**ch): d=dict(BASE); d.update(ch); return d
V={'hoy (paleta)':BASE,
 'A: Powdery->animal':var(Powdery='animal'),
 'B: Food Like->gourmand':var(**{'Food Like':'gourmand'}),
 'C: Aldehydic->citrus':var(Aldehydic='citrus'),
 'A+B':var(Powdery='animal',**{'Food Like':'gourmand'}),
 'A+B+C':var(Powdery='animal',Aldehydic='citrus',**{'Food Like':'gourmand'}),
 'A+B, Amber->woody':var(Powdery='animal',Amber='woody',**{'Food Like':'gourmand'}),
 'Amber->woody solo':var(Amber='woody'),
 '9: sin transformed (todo a gourmand)':var(Acidic='gourmand',Sulfurous='gourmand',**{'Food Like':'gourmand'}),
 '9: fruity+citrus':var(Fruity='citrus'),
 '9: fruity+floral':var(Fruity='floral'),
 '11: green partido (Aromatic/Camph/Minty aparte)':var(Aromatic='aromatic',Camphoraceous='aromatic',Minty='aromatic'),
}
def score(m,cases):
    star=dis=0
    for v in cases:
        cnt=collections.Counter(a for s in v.values() for a in {m[x] for x in s if x in m})
        t=cnt.most_common(2)
        if not t: continue
        if t[0][1]>=2 and (len(t)==1 or t[0][1]>t[1][1]): star+=1
        elif t[0][1]>=2: dis+=1
    return star,dis
cases=[votes[c] for c in allc]
print('CAS con 2+ fuentes:',len(cases),'| materiales de la app con datos:',len(mats))
for k,m in V.items():
    s,d=score(m,cases)
    agree=0;n=0
    for x in mats:
        if not x['family']: continue
        cnt=collections.Counter(a for s_ in votes[ok(x['cas'])].values() for a in {m[y] for y in s_ if y in m})
        if cnt: n+=1; agree+= cnt.most_common(1)[0][0]==x['family']
    print(f'{k:22} ★ {s/len(cases):.0%}  disputa {d/len(cases):.0%}  | coincide con la familia de la app {agree}/{n}')
