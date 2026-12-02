# Propuesta de term_map: cada termino de cada fuente -> descriptor primario del FIG (27).
# Deterministico: para cada termino, entre los CAS que lo llevan y estan en el FIG, el descriptor
# primario del FIG mas frecuente y su cuota. Solo lee. Uso: python3 -I term_map.py salida.csv pyrfume-data perfumate.sqlite3 materiales.sqlite materials.csv
import csv,sys,sqlite3,ast,json,re,collections
csv.field_size_limit(10**9)
out,P,PM,LAB,APP=sys.argv[1],sys.argv[2].rstrip('/')+'/',sys.argv[3],sys.argv[4],sys.argv[5]
def rd(f,enc='utf-8'): return list(csv.DictReader(open(P+f,encoding=enc,errors='replace')))
def ok(c): c=(c or '').strip(); return c if re.fullmatch(r'\d{2,7}-\d\d-\d',c) else None
fig={ok(r['CAS number']):r['Primary descriptor'].strip() for r in rd('ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv','latin-1') if ok(r['CAS number'])}
AX=sorted(set(fig.values()))
terms=collections.defaultdict(lambda: collections.defaultdict(set))  # source -> term -> CAS
t2c=collections.defaultdict(set)
for r in rd('goodscents/data_rw_opl.csv'):
    if ok(r['CAS Number']): t2c[r['TGSC ID']].add(ok(r['CAS Number']))
for r in rd('goodscents/data_rw_odor.csv'):
    try: tags=ast.literal_eval(r['Tags'].replace("'s'","s'")) if r['Tags'] else []
    except Exception: tags=[]
    for c in t2c[r['TGSC ID']]:
        for t in tags: terms['tgsc'][t.strip().lower()].add(c)
for r in rd('leffingwell/leffingwell_data.csv'):
    if ok(r['cas']):
        for t in ast.literal_eval(r['odor_labels_filtered']): terms['leffingwell'][t].add(ok(r['cas']))
# OlfactionBase (sharma_2021b) fuera: 'All Rights Reserved' y hasta 68 etiquetas por CAS (13 en el linalol): no discrimina.
sg={r['Stimulus']:ok(r['CAS']) for r in rd('sigma_2014/stimuli.csv')}
for r in rd('sigma_2014/behavior_sparse.csv'):
    c=sg.get(r['Stimulus'])
    if c:
        for t in ast.literal_eval(r['descriptors']): terms['sigma'][t.strip().lower()].add(c)
for r in rd('ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv','latin-1'):
    c=ok(r['CAS number'])
    for k in ('Descriptor 2','Descriptor 3'):
        if c and r[k].strip(): terms['fig_secundario'][r[k].strip().lower()].add(c)
pm=sqlite3.connect(PM)
for cas,fam,sub in pm.execute('select cas,families_json,subcategories_json from materials'):
    for c in re.split(r'[;,/ ]+',cas or ''):
        if not ok(c): continue
        for t in json.loads(fam or '[]'): terms['perfumate_familia'][t['name'].lower()].add(ok(c))
        for t in json.loads(sub or '[]'): terms['perfumate_subfamilia'][t['name'].lower()].add(ok(c))
scope=set()
for (c,) in sqlite3.connect(LAB).execute('select cas from materials'):
    scope|={ok(x) for x in re.split(r'[;,/ ]+',c or '') if ok(x)}
scope|={ok(r['cas']) for r in csv.DictReader(open(APP,encoding='utf-8')) if ok(r['cas'])}

# Propuesta de la sesion, a mano, para terminos frecuentes sin voto claro del FIG. '(no vota)' = calificativo, no familia.
HAND={'sweet':'(no vota)','fresh':'(no vota)','dry':'(no vota)','warm':'(no vota)','clean':'(no vota)','natural':'(no vota)','brown':'(no vota)','cooling':'Minty',
'anise':'Anisic','aquatic':'Marine','watery':'Marine','ozone':'Ozonic','animalic':'Animal like','almond':'Food Like','cherry':'Fruity','berry':'Fruity','grape':'Fruity',
'grapefruit':'Citrus','grapefruit-white':'Citrus','zesty':'Citrus','chocolate':'Gourmand','cocoa':'Gourmand','vanilla':'Gourmand','sugary':'Gourmand','jammy':'Fruity',
'butter':'Food Like','milky':'Food Like','creamy':'Food Like','nutty':'Food Like','savory':'Food Like','vegetable':'Green','vegetal':'Green','leafy':'Green','herbaceous':'Herbal',
'lavender':'Aromatic','lilac':'Floral','balsam':'Balsamic','resinous':'Balsamic','incense':'Balsamic','coumarinic':'Powdery','hay':'Herbal','black-pepper':'Spicy','phenolic':'Smoky',
'medicinal':'Camphoraceous','terpenic':'Aromatic','soil':'Earthy','musty':'Earthy','mineral':'Earthy','metallic':'Aldehydic','fatty':'Aldehydic','waxy':'Aldehydic','soapy':'Aldehydic',
'oily':'Aldehydic','lactonic':'Fruity','seedy':'Spicy','solvent':'(no vota)','leather':'Animal like','leathery':'Animal like','camphor':'Camphoraceous','camphoreous':'Camphoraceous','camphoraceous':'Camphoraceous','honeyed':'Honey','musk':'Musk like','musky':'Musk like','animal':'Animal like','tobacco':'Tobacco like','sulfurous':'Sulfurous','smoke':'Smoky'}
axl={a.lower():a for a in AX}
rows=[]
for src,d in terms.items():
    for t,cs in d.items():
        ins=len(cs&scope)
        if not ins: continue
        votes=collections.Counter(fig[c] for c in cs if c in fig); n=sum(votes.values())
        exact=axl.get(t) or axl.get(t.replace('-like',' like')) or axl.get(t+' like')
        top,k=(votes.most_common(1)[0] if votes else ('',0))
        hand=HAND.get(t,'')
        prop=exact or hand or (top if n>=3 and k/n>=0.4 else '')
        rows.append(dict(fuente=src,termino=t,cas_en_tus_materiales=ins,cas_total=len(cs),cas_con_fig=n,
            propuesta=prop,motivo=('mismo nombre' if exact else ('propuesta de la sesion' if hand else (f'{k}/{n} en el FIG' if prop else 'sin voto claro: no vota hasta decidir'))),
            segundo=(f'{votes.most_common(2)[1][0]} {votes.most_common(2)[1][1]}/{n}' if len(votes)>1 else ''),
            descriptor_fig_elegido=''))
rows.sort(key=lambda r:(r['fuente'],-r['cas_en_tus_materiales'],r['termino']))
w=csv.DictWriter(open(out,'w',newline='',encoding='utf-8'),fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
c=collections.Counter((r['fuente'],bool(r['propuesta'])) for r in rows)
print('eje',len(AX),AX); print('terminos',len(rows)); 
for s in sorted(terms): print(s, c[(s,True)],'con propuesta,',c[(s,False)],'sin')
