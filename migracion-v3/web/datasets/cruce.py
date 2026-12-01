# Cruce de los materiales del laboratorio con los conjuntos de Pyrfume. Uso: python3 -I cruce.py salida.csv ruta/a/pyrfume-data
# Solo lee. Los grupos funcionales salen de SMARTS propios sobre el SMILES (propuesta de la sesion).
import csv,sqlite3,re,collections,ast,sys
from rdkit import Chem
from rdkit import RDLogger; RDLogger.DisableLog('rdApp.*')
csv.field_size_limit(10**9)
P=(sys.argv[2] if len(sys.argv)>2 else 'pyrfume-data').rstrip('/')+'/'  # checkout de github.com/pyrfume/pyrfume-data
def rd(f,enc='utf-8'): return list(csv.DictReader(open(P+f,encoding=enc,errors='replace')))
lab=sqlite3.connect('/home/claude/perfumeria-lab/biblioteca/materiales.sqlite')
mats=list(lab.execute('select id,name,kind,cas,family from materials order by id'))
# TGSC
t2c=collections.defaultdict(set); c2smi={}
opl={r['TGSC OPL ID']:r['SMILES'] for r in rd('goodscents/opl.csv')}
for r in rd('goodscents/data_rw_opl.csv'):
    c=r['CAS Number'].strip()
    if c: t2c[r['TGSC ID']].add(c); c2smi.setdefault(c,opl.get(r['TGSC OPL ID'],''))
tg=collections.defaultdict(dict)
for r in rd('goodscents/data_rw_odor.csv'):
    for c in t2c[r['TGSC ID']]:
        d=tg[c]
        if r['Description'] and 'desc' not in d: d['desc']=r['Description'][:120]
        for k,f in [('h','Substantivity (Hours)'),('s','Strength'),('m','Recommended Max Concentration %')]:
            if r[f].strip() and k not in d: d[k]=r[f].strip()
lf={}
for r in rd('leffingwell/leffingwell_data.csv'):
    if r['cas']: lf[r['cas'].strip()]=r; c2smi.setdefault(r['cas'].strip(),r['smiles'])
ar={}
for r in rd('arctander_1960/arctander.csv'):
    if r['CAS']: ar[r['CAS'].strip()]=r; c2smi.setdefault(r['CAS'].strip(),r['SMILES'])
fig={r['CAS number'].strip():r for r in rd('ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv','latin-1')}
ob={r['CAS Number'].strip():r for r in rd('sharma_2021b/odors.csv','latin-1')}
sg={r['CAS'].strip():r['Stimulus'] for r in rd('sigma_2014/stimuli.csv')}
sgd={r['Stimulus']:r['descriptors'] for r in rd('sigma_2014/behavior_sparse.csv')}
# chemical class by SMARTS (propuesta propia)
S=[('nitrile','[CX2]#N'),('thiol/sulfide','[SX2]'),('nitro','[N+](=O)[O-]'),('lactone','[#6][CX3R](=O)[OX2R][#6]'),('ester','[#6][CX3](=O)[OX2][#6]'),
('aldehyde','[CX3H1](=O)[#6]'),('ketone','[#6][CX3](=O)[#6]'),('acid','[CX3](=O)[OX2H1]'),('phenol','c[OX2H]'),('alcohol','[CX4][OX2H]'),('acetal','[CX4]([OX2][#6])[OX2][#6]'),('ether','[#6][OX2][#6]'),('amine/N-heterocycle','[#7]'),('alkene','C=C')]
S=[(n,Chem.MolFromSmarts(s)) for n,s in S]
def chem(smi):
    m=Chem.MolFromSmiles(smi) if smi else None
    if not m: return '',''
    fg=[n for n,p in S if m.HasSubstructMatch(p)]
    arom=any(a.GetIsAromatic() for a in m.GetAtoms())
    nC=sum(1 for a in m.GetAtoms() if a.GetSymbol()=='C')
    ring=m.GetRingInfo(); macro=any(len(r)>=12 for r in ring.AtomRings())
    tags=[]
    if macro: tags.append('macrocycle')
    if all(a.GetSymbol() in 'CH' for a in m.GetAtoms()): tags.append('hydrocarbon')
    if nC in (10,15) and not arom and ring.NumRings()<=3: tags.append(f'C{nC} (terpenoid?)')
    tags.append('aromatic' if arom else 'aliphatic')
    return ';'.join(fg),';'.join(tags)
out=[]
for i,n,k,cas,fam in mats:
    c=re.split(r'[;/ ,]+',(cas or '').strip())[0]
    t=tg.get(c,{}); smi=c2smi.get(c,'')
    fg,tags=chem(smi) if k=='molecule' else ('','')
    l=lf.get(c); a=ar.get(c); f=fig.get(c); o=ob.get(c)
    row=dict(lab_id=i,nombre=n,tipo=k,cas=c,familia_lab=fam or '',
      fig_descriptores='; '.join(x for x in [f and f['Primary descriptor'],f and f['Descriptor 2'],f and f['Descriptor 3']] if x) if f else '',
      tgsc_descripcion=t.get('desc',''),tgsc_fuerza=t.get('s',''),tgsc_horas=t.get('h',''),tgsc_uso_max_pct=t.get('m',''),
      leffingwell_etiquetas=', '.join(ast.literal_eval(l['odor_labels_filtered'])) if l else '',
      arctander=(a['Description'][:120] if a else ''),
      olfactionbase=(f"{o['Primary Odor']}/{o['Sub Odor']}" if o else ''),
      sigma=(sgd.get(sg.get(c,''),'') if c in sg else ''),
      smiles=smi,grupos_funcionales=fg,clase_estructura=tags)
    row['n_fuentes']=sum(bool(row[x]) for x in ['fig_descriptores','tgsc_descripcion','leffingwell_etiquetas','arctander','olfactionbase','sigma'])
    out.append(row)
w=csv.DictWriter(open(sys.argv[1],'w',newline='',encoding='utf-8'),fieldnames=list(out[0]));w.writeheader();w.writerows(out)
print(len(out),collections.Counter(r['n_fuentes'] for r in out))
print('mol with smiles',sum(1 for r in out if r['tipo']=='molecule' and r['smiles']), 'of',sum(1 for r in out if r['tipo']=='molecule'))
for x in ['fig_descriptores','tgsc_descripcion','tgsc_horas','tgsc_fuerza','tgsc_uso_max_pct','leffingwell_etiquetas','arctander','olfactionbase','sigma','grupos_funcionales']: print(x,sum(1 for r in out if r[x]))
