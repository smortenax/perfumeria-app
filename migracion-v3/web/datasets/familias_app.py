# Familias de la app (las 10 de V3-76) frente al consenso de los datasets. Solo lee.
# Uso: python3 -I familias_app.py salida.csv materials.csv term-map.csv pyrfume-data perfumate.sqlite3
# El paso de los 27 descriptores del FIG a las 10 familias sale de la columna `covers` de family_palette.csv;
# Food Like -> transformed y Balsamic -> gourmand son propuesta de la sesion.
import csv,sys,re,collections,runpy
csv.field_size_limit(10**9)
out,MAT,TM,P,PM=sys.argv[1:6]
FIG2APP={'Citrus':'citrus','Green':'green','Herbal':'green','Aromatic':'green','Camphoraceous':'green','Minty':'green',
'Ozonic':'ozonic','Marine':'ozonic','Aldehydic':'ozonic','Floral':'floral','Honey':'floral','Powdery':'floral','Fruity':'fruity',
'Spicy':'spicy','Anisic':'spicy','Woody':'woody','Earthy':'woody','Smoky':'woody','Tobacco like':'woody',
'Animal like':'animal','Musk like':'animal',  # Amber no vota (V3-119)
'Acidic':'transformed','Sulfurous':'transformed','Food Like':'transformed',
'Gourmand':'gourmand','Balsamic':'gourmand'}
# reutiliza la recogida de votos de consenso.py
sys.argv=['consenso.py','/dev/null',TM,P,PM,'/home/claude/perfumeria-lab/biblioteca/materiales.sqlite']
g=runpy.run_path('/tmp/claude-0/work/consenso.py')
votes=g['votes']; ok=g['ok']
# transformed por estructura (V3-118): la regla de transformado.py; el consenso de olor decide entre las otras nueve
T=runpy.run_path('/tmp/claude-0/work/transformado.py',run_name='lib')
EXCL={'120-72-9':'indol','65442-31-1':'IBQ (cuero)','93-19-6':'IBQ'}  # N aromatico que no es de transformacion (propuesta de la sesion)
rows=[]
for m in csv.DictReader(open(MAT,encoding='utf-8')):
    c=ok(m['cas'])
    v=votes.get(c,{}) if c else {}
    cnt=collections.Counter(a for s in v.values() for a in {FIG2APP[x] for x in s if x in FIG2APP} if a!='transformed')
    rule=T['rule'](T['smi'].get(c,'')) if (c and m['kind']=='molecule' and c not in EXCL) else None
    ds_top=cnt.most_common(1)
    _t=cnt.most_common(2); ds_tie=bool(len(_t)==2 and _t[0][1]==_t[1][1] and _t[0][1]>=2)
    if m['family']: cnt[m['family']]+=1   # la app en uso vota como una fuente mas (el usuario, 2026-12-01)
    top=cnt.most_common(3); n=len(v)+(1 if m['family'] else 0)
    if not top: est='sin datos'
    elif top[0][1]>=2 and (len(top)==1 or top[0][1]>top[1][1]): est='★'
    elif top[0][1]>=2: est='en disputa'
    else: est='una fuente'
    cons=top[0][0] if top else ''
    if rule: cons,est='transformed','regla (confirmar)'
    tied=[a for a,k in top if top and k==top[0][1]]
    cmp_=('sin familia' if not m['family'] else '') 
    if m['family'] and top:
        if est=='★': cmp_='coincide con la ★' if m['family']==cons else ('la ★ es otra; la suya sale detras' if m['family'] in [a for a,_ in top] else 'la ★ es otra; la suya no sale')
        elif est=='en disputa': cmp_='en disputa; la suya esta en el empate' if m['family'] in tied else 'en disputa; la suya no esta en el empate'
        else: cmp_='una fuente; coincide' if m['family'] in tied else 'una fuente; no coincide'
    rows.append(dict(id=m['id'],nombre=m['name'],tipo=m['kind'],cas=c or '',familia_app=m['family'],familia_fuente=m['family_detail'][:80] if 'family_detail' in m else '',
        consenso_solo_datasets=ds_top[0][0] if ds_top else '',empate_sin_la_app='si' if ds_tie else '',consenso=cons,estado=est,votos='; '.join(f'{a} {k}/{n}' for a,k in top),fuentes=';'.join(sorted(v)),regla_transformed='; '.join(rule or []),comparacion=(('regla; coincide' if m['family']=='transformed' else 'regla; la app dice '+(m['family'] or 'nada')) if rule else None) or (cmp_ if (top and len(v)) else ('sin familia' if not m['family'] else 'sin datos'))))
w=csv.DictWriter(open(out,'w',newline='',encoding='utf-8'),fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
print(collections.Counter(r['estado'] for r in rows))
print(collections.Counter(r['comparacion'] for r in rows))
print('sin familia pero con ★:',sum(1 for r in rows if not r['familia_app'] and r['estado']=='★'))
fam=collections.Counter(r['familia_app'] for r in rows); con=collections.Counter(r['consenso'] for r in rows if r['estado']=='★')
for f in ['citrus','green','ozonic','floral','fruity','spicy','woody','animal','transformed','gourmand']: print(f, fam[f], con[f])
