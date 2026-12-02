# Propuesta final de familia para lo comun (V3-117 a V3-120). Solo lee.
# Votos: cada dataset (filtro: «musk» solo vota si es lo unico que dice la fuente; Amber no vota) + la familia de la app.
# Empate: criterio A (la palabra principal de cada fuente). transformed: por la regla de estructura (V3-118).
# Excepciones del usuario por material (V3-120).
import runpy,io,contextlib,collections,csv,sys
OUT=sys.argv[1]
f=io.StringIO()
with contextlib.redirect_stdout(f):
    F=runpy.run_path('/tmp/claude-0/work/filtro.py')
    T=runpy.run_path('/tmp/claude-0/work/transformado.py',run_name='lib')
votes,ok,first,F2A,lab,fam_votes=F['votes'],F['ok'],F['first'],F['F2A'],F['lab'],F['fam_votes']
EXCL={'120-72-9','65442-31-1','93-19-6'}
EXC={'106-44-5':('animal','el usuario, 2026-12-01: «el pcresol tira mas a animalico»'),
     '120-72-9':('floral','el usuario, 2026-12-01: «en el caso de indol diria que tira mas floral»')}
import csv as _c
MUSK_FLORAL={'Galaxolide','Habanolide','Ethylene Brassylate','Exaltolide Total','Tonalide','Velvione','Edenolide','Musk decenone'}
FRASE='el usuario, 2026-12-01: «estos almizcles de momento a floral luego ya iteraremos»'
rows=[];chg=collections.Counter()
for m in csv.DictReader(open('/tmp/claude-0/work/materials-main.csv',encoding='utf-8')):
    c=ok(m['cas']); app=m['family']; v=votes.get(c,{}) if c else {}
    cnt=fam_votes(v,True); cnt.pop('transformed',None)
    if app and app!='transformed': cnt[app]+=1
    rule=T['rule'](T['smi'].get(c,'')) if (c and m['kind']=='molecule' and c not in EXCL) else None
    if c in EXC: fam,why=EXC[c]
    elif m['name'] in MUSK_FLORAL: fam,why='floral',FRASE
    elif rule: fam,why='transformed','regla de estructura: '+rule[0]
    elif app and len(v)<2: fam,why=app,'una sola fuente: se queda la de la app'
    elif not v: fam,why=app,'sin datos en los datasets: se queda la de la app' if app else 'sin datos'
    else:
        mx=max(cnt.values()); tied=[a for a,k in cnt.items() if k==mx]
        if len(tied)==1: fam,why=tied[0],'mayoria'
        else:
            fv=collections.Counter(first.get(c,{}).values()); fam=max(tied,key=lambda a:(fv[a],a==app)); why='empate, palabra principal ('+'/'.join(sorted(tied))+')'
    rows.append(dict(id=m['id'],nombre=m['name'],tipo=m['kind'],cas=c or '',familia_hoy=app,familia_propuesta=fam or '',
        cambia='si' if (fam or '')!=app else '',motivo=why,votos='; '.join(f'{a} {k}' for a,k in cnt.most_common(4)),es_tuyo='si' if c in lab else ''))
w=csv.DictWriter(open(OUT,'w',newline='',encoding='utf-8'),fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
ch=[r for r in rows if r['cambia']]
print('materiales',len(rows),'cambian',len(ch),'| de vacio a familia',sum(1 for r in ch if not r['familia_hoy']))
print(collections.Counter(f"{r['familia_hoy'] or '(vacia)'}->{r['familia_propuesta']}" for r in ch).most_common(25))
print(collections.Counter(r['familia_propuesta'] for r in rows))
