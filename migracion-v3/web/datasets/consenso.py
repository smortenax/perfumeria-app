# Piloto de consenso de familia: cada fuente vota una vez por cada descriptor del FIG al que llevan sus terminos
# (term_map). FIG primario+secundarios = una fuente. Solo lee. Uso: python3 -I consenso.py salida.csv term-map.csv pyrfume-data perfumate.sqlite3 materiales.sqlite
import csv,sys,sqlite3,ast,json,re,collections
csv.field_size_limit(10**9)
out,TM,P,PM,LAB=sys.argv[1],sys.argv[2],sys.argv[3].rstrip('/')+'/',sys.argv[4],sys.argv[5]
def rd(f,enc='utf-8'): return list(csv.DictReader(open(P+f,encoding=enc,errors='replace')))
def ok(c): c=(c or '').strip(); return c if re.fullmatch(r'\d{2,7}-\d\d-\d',c) else None
tm={(r['fuente'],r['termino']):(r['descriptor_fig_elegido'] or r['propuesta']) for r in csv.DictReader(open(TM))}
def ax(src,t):
    a=tm.get((src,t.strip().lower()),'')
    return a if a and not a.startswith('(') else None
votes=collections.defaultdict(lambda: collections.defaultdict(set))  # cas -> source -> axes
for r in rd('ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv','latin-1'):
    c=ok(r['CAS number'])
    if not c: continue
    votes[c]['fig'].add(r['Primary descriptor'].strip())
    for k in ('Descriptor 2','Descriptor 3'):
        a=ax('fig_secundario',r[k]) if r[k].strip() else None
        if a: votes[c]['fig'].add(a)
t2c=collections.defaultdict(set)
for r in rd('goodscents/data_rw_opl.csv'):
    if ok(r['CAS Number']): t2c[r['TGSC ID']].add(ok(r['CAS Number']))
for r in rd('goodscents/data_rw_odor.csv'):
    try: tags=ast.literal_eval(r['Tags'].replace("'s'","s'")) if r['Tags'] else []
    except Exception: tags=[]
    for c in t2c[r['TGSC ID']]:
        for t in tags:
            a=ax('tgsc',t)
            if a: votes[c]['tgsc'].add(a)
for r in rd('leffingwell/leffingwell_data.csv'):
    c=ok(r['cas'])
    if c:
        for t in ast.literal_eval(r['odor_labels_filtered']):
            a=ax('leffingwell',t)
            if a: votes[c]['leffingwell'].add(a)
sg={r['Stimulus']:ok(r['CAS']) for r in rd('sigma_2014/stimuli.csv')}
for r in rd('sigma_2014/behavior_sparse.csv'):
    c=sg.get(r['Stimulus'])
    if c:
        for t in ast.literal_eval(r['descriptors']):
            a=ax('sigma',t)
            if a: votes[c]['sigma'].add(a)
for cas,fam in sqlite3.connect(PM).execute('select cas,families_json from materials'):
    for c in re.split(r'[;,/ ]+',cas or ''):
        if ok(c):
            for t in json.loads(fam or '[]'):
                a=ax('perfumate_familia',t['name'])
                if a: votes[ok(c)]['perfumate'].add(a)
rows=[]
for i,n,k,cas,fam in sqlite3.connect(LAB).execute('select id,name,kind,cas,family from materials order by id'):
    c=ok(re.split(r'[;,/ ]+',(cas or '').strip())[0])
    v=votes.get(c,{})
    cnt=collections.Counter(a for s in v.values() for a in s)
    top=cnt.most_common(3)
    star=''
    if top and top[0][1]>=2 and (len(top)==1 or top[0][1]>top[1][1]): star='★'
    elif top and top[0][1]>=2: star='en disputa'
    elif top: star='una fuente'
    rows.append(dict(lab_id=i,nombre=n,tipo=k,cas=c or '',familia_lab=fam or '',fuentes=';'.join(sorted(v)),
        consenso=top[0][0] if top else '',estado=star or 'sin datos',
        votos='; '.join(f'{a} {m}/{len(v)}' for a,m in top)))
w=csv.DictWriter(open(out,'w',newline='',encoding='utf-8'),fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
print(collections.Counter(r['estado'] for r in rows))
for r in rows[:200:9]: print(r['nombre'][:30],'|',r['familia_lab'][:25],'|',r['estado'],'|',r['votos'])
