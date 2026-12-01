# transformed por estructura: la regla quimica frente a las 103 filas originales (pieza 11) y lo comun de la app. Solo lee.
import csv,sys,runpy,collections,re
from rdkit import Chem
from rdkit import RDLogger; RDLogger.DisableLog('rdApp.*')
csv.field_size_limit(10**9)
P='/tmp/claude-0/ds/pyrfume-data/'
def ok(c): c=(c or '').strip(); return c if re.fullmatch(r'\d{2,7}-\d\d-\d',c) else None
smi={}
for f,cc,sc in [('goodscents/stimuli.csv','Stimulus',None),('leffingwell/leffingwell_data.csv','cas','smiles'),('arctander_1960/arctander.csv','CAS','SMILES')]:
    if sc:
        for r in csv.DictReader(open(P+f,encoding='utf-8',errors='replace')):
            if ok(r[cc]) and r[sc]: smi.setdefault(ok(r[cc]),r[sc])
opl={r['TGSC OPL ID']:r['SMILES'] for r in csv.DictReader(open(P+'goodscents/opl.csv',encoding='utf-8',errors='replace'))}
for r in csv.DictReader(open(P+'goodscents/data_rw_opl.csv',encoding='utf-8',errors='replace')):
    if ok(r['CAS Number']) and opl.get(r['TGSC OPL ID']): smi.setdefault(ok(r['CAS Number']),opl[r['TGSC OPL ID']])
for r in csv.DictReader(open(P+'ifra_2019/molecules.csv',encoding='utf-8',errors='replace')):
    pass
RULES=[('azufre (tioles, sulfuros, tiazoles, tiofenos)','[#16]'),('pirazina / piridina / pirrol / tiazol (N aromatico)','[n]'),
('acido carboxilico corto (<=C10)','[CX3](=O)[OX2H1]'),('furanona / maltol (caramelo)','[#6]1[#6](=O)[#6]=[#6][#8]1'),('dicetona vecinal (mantequilla)','[CX3](=O)[CX3](=O)')]
RULES=[(n,Chem.MolFromSmarts(s)) for n,s in RULES]
def rule(s):
    m=Chem.MolFromSmiles(s) if s else None
    if not m: return None
    hits=[]
    for n,p in RULES:
        if m.HasSubstructMatch(p):
            if n.startswith('acido'):
                if sum(1 for a in m.GetAtoms() if a.GetSymbol()=='C')>10: continue
            hits.append(n)
    return hits
if __name__!='lib':
    orig=[x for x in csv.DictReader(open('/home/claude/perfumeria-lab/fuentes/investigaciones/2026-09-26-frente-6-piezas/pieza-11-familias-y-color.csv'))]
    tr=[x for x in orig if x['familia']=='Transformado' and x['clase']=='molécula']
    got=[rule(smi.get(ok(x['cas']),'')) for x in tr]
    print('originales (moleculas):',len(tr),'con SMILES',sum(g is not None for g in got),'cumplen la regla',sum(bool(g) for g in got))
    print(' no la cumplen:',[x['nombre'][:30] for x,g in zip(tr,got) if g==[]])
    others=[x for x in orig if x['familia']!='Transformado' and x['clase']=='molécula']
    og=[(x,rule(smi.get(ok(x['cas']),''))) for x in others]
    fp=[(x,g) for x,g in og if g]
    print('otras familias que cumplen la regla:',len(fp),'de',sum(g is not None for _,g in og), collections.Counter(x['familia'] for x,_ in fp).most_common())
    print(collections.Counter(g[0] for _,g in fp).most_common())
    app=list(csv.DictReader(open('materials-main.csv',encoding='utf-8')))
    ap=[(m,rule(smi.get(ok(m['cas']),''))) for m in app if m['kind']=='molecule']
    hit=[(m['name'],m['family'],g[0][:18]) for m,g in ap if g]
    print('app moleculas:',len(ap),'con SMILES',sum(g is not None for _,g in ap),'cumplen',len(hit))
    for h in hit: print('  ',h)
