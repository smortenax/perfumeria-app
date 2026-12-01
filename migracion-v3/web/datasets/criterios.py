# Simula criterios de desempate sobre familias-revisar.csv. Solo lee.
import csv,sys,runpy,collections,ast,json,sqlite3,re
csv.field_size_limit(10**9)
P='/tmp/claude-0/ds/pyrfume-data/'
TM='/mnt/project-files/datasets-materiales/term-map-propuesta.csv'
tm={(r['fuente'],r['termino']):r['propuesta'] for r in csv.DictReader(open(TM))}
F2A={'Citrus':'citrus','Green':'green','Herbal':'green','Aromatic':'green','Camphoraceous':'green','Minty':'green','Ozonic':'ozonic','Marine':'ozonic','Aldehydic':'ozonic','Floral':'floral','Honey':'floral','Powdery':'floral','Fruity':'fruity','Spicy':'spicy','Anisic':'spicy','Woody':'woody','Earthy':'woody','Smoky':'woody','Tobacco like':'woody','Animal like':'animal','Musk like':'animal','Gourmand':'gourmand','Balsamic':'gourmand','Food Like':'transformed','Acidic':'transformed','Sulfurous':'transformed'}
def ok(c): c=(c or '').strip(); return c if re.fullmatch(r'\d{2,7}-\d\d-\d',c) else None
def fam(src,t):
    a=tm.get((src,t.strip().lower()),'') if src else t
    return F2A.get(a)
# "primer voto" de cada fuente: su termino principal
first=collections.defaultdict(dict)
for r in csv.DictReader(open(P+'ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv',encoding='latin-1')):
    c=ok(r['CAS number']); f=fam(None,r['Primary descriptor'].strip())
    if c and f: first[c]['fig']=f
t2c=collections.defaultdict(set)
for r in csv.DictReader(open(P+'goodscents/data_rw_opl.csv')):
    if ok(r['CAS Number']): t2c[r['TGSC ID']].add(ok(r['CAS Number']))
for r in csv.DictReader(open(P+'goodscents/data_rw_odor.csv')):
    try: tags=ast.literal_eval(r['Tags'].replace("'s'","s'")) if r['Tags'] else []
    except Exception: tags=[]
    for c in t2c[r['TGSC ID']]:
        if 'tgsc' in first[c]: continue
        for t in tags:
            f=fam('tgsc',t)
            if f: first[c]['tgsc']=f; break
for cas,fj in sqlite3.connect('/home/claude/perfumeria-app/migracion-v3/perfumate/perfumate.sqlite3').execute('select cas,families_json from materials'):
    c=ok(cas)
    if not c: continue
    for t in sorted(json.loads(fj or '[]'),key=lambda x:-(x['percentage'] or 0)):
        f=fam('perfumate_familia',t['name'])
        if f: first[c]['perfumate']=f; break
rows=list(csv.DictReader(open('/mnt/project-files/datasets-materiales/familias-revisar.csv')))
def parse(v): return [(x.rsplit(' ',1)[0],int(x.rsplit(' ',1)[1].split('/')[0])) for x in v.split('; ') if x]
res=collections.defaultdict(list)
for x in rows:
    votes=parse(x['votos']); app=x['familia_app']
    # quitar el voto de la app para ver el empate de los datasets
    ds=collections.Counter({a:k for a,k in votes}); 
    if app: ds[app]-=1
    mx=max(ds.values()) if ds else 0; tied=[a for a,k in ds.items() if k==mx and k>0]
    fv=collections.Counter(first.get(x['cas'],{}).values())
    # A: la palabra principal de cada fuente desempata
    a=max(tied,key=lambda f:(fv[f],f==app)) if tied else app
    # B: el FIG primario desempata
    b=first.get(x['cas'],{}).get('fig') if first.get(x['cas'],{}).get('fig') in tied else (app if app in tied else (tied[0] if tied else app))
    # C: se queda la de la app si esta en el empate
    c_=app if app in tied else max(tied,key=lambda f:fv[f]) if tied else app
    # D: en empate, gana la que no es animal (luego A)
    nt=[t for t in tied if t!='animal'] or tied
    d=max(nt,key=lambda f:(fv[f],f==app)) if nt else app
    for k,v in [('A',a),('B',b),('C',c_),('D',d)]: res[k].append((x,v))
for k,l in res.items():
    ch=sum(1 for x,v in l if v!=x['familia_app']); print(k,'cambian',ch,'de',len(l), collections.Counter(f"{x['familia_app']}->{v}" for x,v in l if v!=x['familia_app']).most_common(6))
for n in ['Galaxolide','Tonalide','Velvione','Trisamber','Musk indenofuran','Ambermor','Cashmeran','Indole','Linalyl acetate','Myrcene','Benzyl salicylate','Guaiacol']:
    for x,_ in res['A']:
        if x['nombre']==n: print(f"{n:18} app={x['familia_app']:8} votos=({x['votos']}) | A={dict((k,v) for k in res for y,v in res[k] if y is x)}")
lab=set()
for (c,) in sqlite3.connect('/home/claude/perfumeria-lab/biblioteca/materiales.sqlite').execute('select cas from materials'):
    lab|={ok(y) for y in re.split(r'[;,/ ]+',c or '') if ok(y)}
print('\n== D: dejan de ser animal')
for x,v in res['D']:
    if x['familia_app']=='animal' and v!='animal':
        print(('[TUYO] ' if x['cas'] in lab else '       ')+f"{x['nombre'][:34]:34} -> {v:8} votos: {x['votos']}  | primeras palabras: {first.get(x['cas'],{})}")
print('\n== animal que siguen en animal (en la lista)')
for x,v in res['D']:
    if x['familia_app']=='animal' and v=='animal': print(('[TUYO] ' if x['cas'] in lab else '       ')+x['nombre'], x['votos'])
