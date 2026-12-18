# Lo que la nube no puede bajar (403): se corre en tu PC, con Python 3 y sin instalar nada.
#
#   python migracion-v3/maestra/bajar_pc.py <carpeta>
#
# Lee migracion-v3/maestra/maestra.csv (los CID y los SMILES ya están en afirmaciones; aquí basta el CAS) y escribe en <carpeta>:
#   pubchem.csv          propiedades de PubChem por CID (fórmula, peso, XLogP, InChIKey), una fila por CAS
#   classyfire/<inchikey>.json   la clase química de ClassyFire (CC BY 4.0) de cada molécula
#   pdf/…                los documentos de la lista de informe.md (Takasago, RIFM), si la web los da sin sesión
# Si se corta, vuelve a lanzarlo igual: retoma donde se quedó (no repite lo ya bajado).
# Después, en la nube o en el PC: maestra.py … --pc <carpeta>. Solo lee la web; no escribe en el repo.
import csv, json, os, sys, time, urllib.parse, urllib.request

OUT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(OUT, 'classyfire'), exist_ok=True)
os.makedirs(os.path.join(OUT, 'pdf'), exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (maestra de materiales; uso personal)'}

def get(url, binary=False):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                b = r.read()
                return b if binary else b.decode('utf-8', 'replace')
        except Exception as e:
            err = e
            time.sleep(2 * (i + 1))
    print('  falló', url, err)
    return None

rows = list(csv.DictReader(open(os.path.join(HERE, 'maestra.csv'), encoding='utf-8')))
mols = [r for r in rows if r['tipo'] == 'molecule' and r['cas']]

# 1. PubChem: CAS -> CID -> propiedades (5 peticiones por segundo como mucho, lo que pide PubChem)
P = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/'
F = ['cas', 'cid', 'formula', 'peso', 'xlogp', 'inchikey', 'smiles']
PC = os.path.join(OUT, 'pubchem.csv')
# Retoma donde se quedó: lo que ya está en pubchem.csv no se vuelve a pedir
out = list(csv.DictReader(open(PC, encoding='utf-8'))) if os.path.exists(PC) else []
done = {r['cas'] for r in out}
if not os.path.exists(PC):
    with open(PC, 'w', newline='', encoding='utf-8') as f: csv.DictWriter(f, fieldnames=F, lineterminator='\n').writeheader()
for r in mols:
    if r['cas'] in done: continue
    t = get(P + 'name/%s/property/MolecularFormula,MolecularWeight,XLogP,InChIKey,IsomericSMILES/JSON' % urllib.parse.quote(r['cas']))
    time.sleep(0.25)
    if not t: continue
    try: p = json.loads(t)['PropertyTable']['Properties'][0]
    except Exception: continue
    row = dict(cas=r['cas'], cid=p.get('CID', ''), formula=p.get('MolecularFormula', ''), peso=p.get('MolecularWeight', ''),
               xlogp=p.get('XLogP', ''), inchikey=p.get('InChIKey', ''), smiles=p.get('IsomericSMILES', ''))
    out.append(row)
    with open(PC, 'a', newline='', encoding='utf-8') as f: csv.DictWriter(f, fieldnames=F, lineterminator='\n').writerow(row)
print('PubChem:', len(out), 'de', len(mols))

# 2. ClassyFire, por InChIKey
for r in out:
    k = r['inchikey']
    dst = os.path.join(OUT, 'classyfire', k + '.json')
    if not k or os.path.exists(dst): continue
    t = get('http://classyfire.wishartlab.com/entities/%s.json' % k)
    time.sleep(1)
    if t and t.strip().startswith('{'): open(dst, 'w', encoding='utf-8').write(t)
print('ClassyFire:', len(os.listdir(os.path.join(OUT, 'classyfire'))))

# 3. Documentos (los que la web dé sin sesión; los demás, a mano: ver informe.md)
DOCS = {
    'takasago-compendium-2022.pdf': 'https://www.takasago.com/themes/custom/takasago/pdf/Compendium%202022.pdf',
    'zarzo-2013-sensors.pdf': 'https://www.mdpi.com/1424-8220/13/1/463/pdf',
}
for cas in ['78-70-6', '97-53-0', '6790-58-5']:
    DOCS['rifm-%s.pdf' % cas] = 'https://fragrancematerialsafetyresource.elsevier.com/sites/default/files/%s.pdf' % cas
for name, url in DOCS.items():
    dst = os.path.join(OUT, 'pdf', name)
    if os.path.exists(dst): continue
    b = get(url, binary=True)
    if b and b[:4] == b'%PDF': open(dst, 'wb').write(b); print('  bajado', name)
    else: print('  no se pudo (bájalo a mano):', name, url)
