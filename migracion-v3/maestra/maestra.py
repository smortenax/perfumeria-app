# La hoja maestra de materiales (tarea D de docs-v3/tareas/2026-12-03-mejoras-pendientes.md).
# Fuera de la app: no escribe en v3/ ni en el laboratorio; solo lee. Determinista: mismas entradas, mismos bytes.
#
#   python3 -I migracion-v3/maestra/maestra.py --crudos <carpeta> --lab <perfumeria-lab> [--pc <carpeta del PC>]
#
# <crudos>: checkouts de github.com/pyrfume/pyrfume-data (goodscents, leffingwell, ifra_2019, sigma_2014,
# arctander_1960, dravnieks_1985), github.com/Hvard24/odt-prediction-ml y github.com/yuanhonglun/odor_prediction_models.
# Si faltan, `bajar.sh <crudos>` los baja (los commits, fijados en bajar.sh). No se suben al repo: pesan y TGSC no lo deja.
# <pc>: lo que hay que bajar desde el PC (403 desde la nube); ver informe.md, «Lo que falta por bajar». Opcional.
# Escribe en migracion-v3/maestra/: fuentes.csv, afirmaciones.csv, maestra.csv, maestra.sqlite, informe.md.
import argparse, ast, collections, csv, json, math, os, re, sqlite3, statistics, sys, uuid

csv.field_size_limit(10**9)
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--crudos', required=True)
ap.add_argument('--lab', required=True)
ap.add_argument('--pc', default='')
ap.add_argument('--salida', default=HERE)
A = ap.parse_args()
P = os.path.join(A.crudos, 'pyrfume-data') + '/'
OUT = A.salida

from rdkit import Chem, RDLogger
from rdkit.Chem.rdMolDescriptors import CalcMolFormula
RDLogger.DisableLog('rdApp.*')

def ok(c):
    c = (c or '').strip()
    return c if re.fullmatch(r'\d{2,7}-\d\d-\d', c) else None
def cas_list(s):
    return [x for x in (ok(y) for y in re.split(r'[\s;,/|\[\]"]+', s or '')) if x]
def rd(path, enc='utf-8'):
    with open(path, encoding=enc, errors='replace', newline='') as f:
        return list(csv.DictReader(f))
def num(x):
    try:
        v = float(str(x).replace(',', '.'))
        return v if math.isfinite(v) else None
    except Exception:
        return None
def fmt(v):
    if v is None: return ''
    if isinstance(v, str): return v
    return ('%.6g' % v)
def short(t, n=300):
    t = re.sub(r'\s+', ' ', t or '').strip()
    return t if len(t) <= n else t[:n - 1] + '…'

# ---------------------------------------------------------------- fuentes
# uso: producto / personal (V3-116). derivada_de: una copia no suma voto (formato «fuente (campos)»).
FUENTES = [
 # id, nombre, version, url, licencia (tal como la dice), uso, derivada_de
 ('app', 'La app: lo común de v3/datos/ (cada cifra con su fuente)', 'main', 'https://github.com/smortenax/perfumeria-app/tree/main/v3/datos', 'No es un dataset: cada valor cita su fuente en su columna *_source', 'personal', 'según la cita de cada valor (TGSC, PerfuMate, Fraterworks…): vota como su fuente de origen'),
 ('laboratorio', 'Tu laboratorio: perfumeria-lab, biblioteca/materiales.sqlite', '', 'https://github.com/smortenax/perfumeria-lab/tree/master/biblioteca', 'Tuyo', 'personal', 'TGSC (cuando la ficha cita TG en sus fuentes: horas, fuerza, física)'),
 ('fig', 'IFRA Fragrance Ingredient Glossary (vía Pyrfume, ifra_2019)', 'oct. 2019', 'https://github.com/pyrfume/pyrfume-data/tree/main/ifra_2019', 'El manifiesto: «Other representatives of IFRA Regular and Supporting Members … may request a copy of the document by visiting ifrafragrance.org/glossary»; sin licencia de reutilización. Pieza 2: © IFRA, cita obligatoria', 'personal', ''),
 ('tgsc', 'The Good Scents Company (vía Pyrfume, goodscents: data_rw_odor, data_rw_opl, opl)', 'scrape del 2022-01-17', 'https://github.com/pyrfume/pyrfume-data/tree/main/goodscents', 'El manifiesto: «see LICENSE for use restrictions; Pyrfume developers make no claims concerning copyright» (el LICENSE no está en el repo). TGSC: «permission to reproduce is required»', 'personal', ''),
 ('leffingwell', 'Leffingwell (vía Pyrfume, leffingwell)', 'Zenodo 4085098', 'https://github.com/pyrfume/pyrfume-data/tree/main/leffingwell', 'Pieza 2: CC BY-NC (el manifiesto remite a un LICENSE «according to the terms of John Leffingwell and Google»)', 'personal', ''),
 ('sigma', 'Sigma-Aldrich Flavors & Fragrances 2014 (vía Pyrfume, sigma_2014)', '2014', 'https://github.com/pyrfume/pyrfume-data/tree/main/sigma_2014', 'El manifiesto: «[private]» el PDF; no dice licencia', 'personal', ''),
 ('arctander', 'Arctander 1960 (vía Pyrfume, arctander_1960)', '1960, digitalizado por el laboratorio Mainland', 'https://github.com/pyrfume/pyrfume-data/tree/main/arctander_1960', 'LICENSE: «Creative Commons Attribution-NonCommercial 4.0 International Public License»', 'personal', ''),
 ('dravnieks', 'Dravnieks 1985, Atlas of Odor Character Profiles (vía Pyrfume, dravnieks_1985)', '1985', 'https://github.com/pyrfume/pyrfume-data/tree/main/dravnieks_1985', 'No lo dice (ASTM DS61)', 'personal', ''),
 ('perfumate', 'PerfuMate (tu scrape, migracion-v3/perfumate/perfumate.sqlite3)', 'scrape del 2026-10-20', 'https://perfumate.app', 'Scrape de una app comercial; no dice licencia', 'personal', 'TGSC (horas en tira: auditoría v1, P15)'),
 ('pubchem', 'PubChem (CID, peso molecular y SMILES, tal como los guarda Pyrfume en molecules.csv)', 'Pyrfume 2025-09', 'https://pubchem.ncbi.nlm.nih.gov', 'Dominio público (NCBI)', 'producto', ''),
 ('rdkit', 'Cálculo de la sesión con RDKit sobre el SMILES de PubChem (fórmula y grupos funcionales)', 'RDKit ' + __import__('rdkit').__version__, 'https://www.rdkit.org', 'BSD (RDKit); el dato es un cálculo, no una medida', 'producto', 'PubChem (el SMILES)'),
 ('classyfire', 'ClassyFire / ChemOnt (clase química por InChIKey; se baja desde el PC con bajar_pc.py)', '', 'http://classyfire.wishartlab.com', 'Pieza 2 y tarea del 2026-12-01: CC BY 4.0 (Zenodo 20514155); la web no lo dice en la ficha', 'producto', ''),
 ('opera', 'OPERA / CompTox de la EPA (presión de vapor, ebullición, log Kow), pieza 8 del laboratorio', '2026-09-26', 'https://comptox.epa.gov/dashboard', 'Dominio público (EPA); OPERA, MIT (pieza 2)', 'producto', ''),
 ('odt_ml', 'odt-prediction-ml (Hvard24): umbrales de olor en agua, Tabla S1 (literatura) y S2 (medidos por los autores)', 'commit fd08102, 2026-06-12', 'https://github.com/Hvard24/odt-prediction-ml', 'LICENSE: «MIT License … Copyright (c) 2026 Hvard24»', 'producto', ''),
 ('metabolites2025', 'Li et al. 2025, Metabolites 15(11):747: umbrales de olor (threshold_data.csv del repositorio de los autores)', 'commit 14aae1a, 2025-11-14', 'https://github.com/yuanhonglun/odor_prediction_models', 'El artículo: «open access … Creative Common CC BY license» (MDPI); el repositorio no tiene LICENSE (su README: «Choose a permissive license (MIT/Apache-2.0)»)', 'personal', 'Compilación de la literatura en parte común con odt-prediction-ml (S1): las cifras que coinciden al 5 % cuentan una vez'),
 ('zarzo2013', 'Zarzo 2013, «What is a Fresh Scent in Perfumery? Perceptual Freshness is Correlated with Substantivity», Sensors 13(1):463, tabla 3 (44 naturales: CS de Poucher, SI, SGS, EI de Appell, frescor)', '2013', 'https://doi.org/10.3390/s130100463', 'El artículo: CC BY (MDPI, open access)', 'producto', 'Poucher (CS), TGSC (SGS) y Appell (EI): el artículo los recopila; SGS vota como TGSC'),
 ('takasago', 'Takasago, Compendium 2022 (fichas de sus moléculas)', '2022', 'https://www.takasago.com/themes/custom/takasago/pdf/Compendium%202022.pdf', '«© 2022 Takasago»; «All contents are under exclusive Takasago copyrights.»; «The typical use level is suggested as an aid to the perfumers and has no regulatory significance.»', 'personal', ''),
 ('casas', 'Fichas de las casas para sus moléculas (Givaudan, dsm-firmenich, Symrise, Kao, Bedoukian)', 'leídas el 2026-12-03', 'https://www.givaudan.com/fragrance-beauty/fragrance-ingredients-business/fragrance-molecules', 'Givaudan: «© Givaudan 2026» (sin términos en la ficha). dsm-firmenich: «© 2026 dsm-firmenich. All rights reserved.». Symrise: no lo dice («Symrise makes no warranties … as to the accuracy or appropriateness of this data»). Kao: «Copyright © Kao Corporation. All rights reserved.». Bedoukian: «You may access, copy, download and print the material contained on the Site for your personal and non-commercial use»', 'personal', ''),
 ('rifm', 'RIFM, evaluaciones de seguridad (Food Chem. Toxicol.): percentil 95 en perfume fino o en hidroalcohólicos', 'según cada artículo', 'https://fragrancematerialsafetyresource.elsevier.com', '«© 20xx Elsevier Ltd. All rights reserved.»; en los de 2024: «All rights are reserved, including those for text and data mining, AI training, and similar technologies.»', 'personal', ''),
]
FUENTE = {f[0]: f for f in FUENTES}

# ---------------------------------------------------------------- el universo: lo común de la app + tu laboratorio
NS = uuid.UUID('3e03fbc2-6208-4f77-876b-02c3e9abfbc0')  # migracion-v3/lib/ids.ts
app_rows = [r for r in rd(os.path.join(REPO, 'v3/datos/materials.csv')) if not r['owner_id']]
app = {r['id']: r for r in app_rows}
LABDB = sqlite3.connect('file:' + os.path.join(A.lab, 'biblioteca/materiales.sqlite') + '?mode=ro', uri=True)
LABDB.row_factory = sqlite3.Row
lab = {r['id']: dict(r) for r in LABDB.execute('select * from materials order by id')}
# Tu versión de la tanda 8 (uuid5 de «tuya:<id>», migracion-v3/tanda-8-tu-version.ts) -> su común (based_on_id)
t8 = {r['id']: r for r in rd(os.path.join(REPO, 'migracion-v3/tandas/8-tu-version/materials.csv'))}
lab2app = {}
for lid in lab:
    v = t8.get(str(uuid.uuid5(NS, 'tuya:' + lid)))
    if v and v['based_on_id'] in app: lab2app[lid] = v['based_on_id']

M = collections.OrderedDict()  # id de la hoja -> material
for r in sorted(app_rows, key=lambda r: r['id']):
    cs = cas_list(r['cas']) + [c for c in cas_list(r['other_cas']) if c not in cas_list(r['cas'])]
    M[r['id']] = dict(id=r['id'], nombre=r['name'], tipo=r['kind'], cas=cs, casa=r['house'], lab=[], app=r)
for lid, l in sorted(lab.items()):
    if lid in lab2app:
        m = M[lab2app[lid]]
    else:
        m = M.setdefault('lab:' + lid, dict(id='lab:' + lid, nombre=l['name'], tipo=l['kind'], cas=[], casa=l['house'] or '', lab=[], app=None))
    m['lab'].append(lid)
    for c in cas_list(l['cas']):
        if c not in m['cas']: m['cas'].append(c)
by_cas = collections.defaultdict(set)
for k, m in M.items():
    for c in m['cas']: by_cas[c].add(k)

# ---------------------------------------------------------------- afirmaciones
CLAIMS = []
def claim(mid, campo, valor, unidad, fuente, cita, url, via='', origen=None, nota=''):
    if valor is None or (isinstance(valor, str) and not valor.strip()): return  # un vacío no se escribe
    CLAIMS.append(dict(material_id=mid, material=M[mid]['nombre'], campo=campo, valor=fmt(valor) if not isinstance(valor, str) else valor.strip(),
                       unidad_base=unidad, fuente=fuente, origen=origen or fuente, cita=short(cita, 400), url=url, casado_por=via, nota=nota))
def each_cas(c):
    return sorted(by_cas.get(c, ()))

# --- la app (v3/datos): cada valor vota como la fuente que cita
def origin_of(s):
    t = (s or '').lower()
    if 'thegoodscents' in t or re.match(r'\W*(web: )?tgsc', t) or 'tgsc' in t[:40]: return 'tgsc'
    if 'perfumate' in t[:40]: return 'perfumate'
    if t.startswith('lab:') and 'web' not in t[:10]: return '=laboratorio'  # copia de tu laboratorio: vota como lo que vota allí (se resuelve abajo)
    m = re.match(r'\W*(?:web: |lab: |appearance: )?([A-Za-zÀ-ÿ\' .&-]{2,30}?)[,:(]', s or '')
    return 'app:' + (m.group(1).strip().lower() if m else 'sin fuente')
APPURL = 'https://github.com/smortenax/perfumeria-app/blob/main/v3/datos/materials.csv'
for k, m in M.items():
    r = m['app']
    if not r: continue
    claim(k, 'nombre', r['name'], 'nombre', 'app', 'name', APPURL)
    for c in cas_list(r['cas']): claim(k, 'cas', c, 'CAS', 'app', 'cas', APPURL)
    for c in cas_list(r['other_cas']): claim(k, 'cas', c, 'CAS (otro)', 'app', 'other_cas', APPURL)
    for a in json.loads(r['aliases'] or '[]'): claim(k, 'sinonimo', a, 'nombre', 'app', 'aliases', APPURL)
    claim(k, 'tipo', r['kind'], 'molecule / natural / composition', 'app', 'kind', APPURL)
    claim(k, 'casa', r['house'], 'casa', 'app', 'house', APPURL)
    claim(k, 'familia', r['family'], 'familia de la app (10, V3-76)', 'app', 'family (tanda 71 y anteriores)', APPURL)
    claim(k, 'abreviatura', r['abbreviation'], 'abreviatura', 'app', r['abbreviation_origin'] or 'abbreviation', APPURL)
    claim(k, 'fig_detalle', r['family_detail'], 'texto', 'app', 'family_detail', APPURL)
    if num(r['tenacity_hours']) is not None:
        claim(k, 'horas_tira', num(r['tenacity_hours']), 'horas en tira (según su fuente)', 'app', r['tenacity_source'], APPURL, origen=origin_of(r['tenacity_source']))
    claim(k, 'fuerza_palabra', r['strength'], 'palabra (escala TGSC)', 'app', r['strength_source'], APPURL, origen=origin_of(r['strength_source']))
    claim(k, 'impacto', r['impact'], 'impacto 1-10 (PerfuMate)', 'app', r['impact_source'], APPURL, origen=origin_of(r['impact_source']))
    claim(k, 'umbral_texto', r['threshold'], 'texto (cada uno con su unidad)', 'app', r['threshold'], APPURL, origen=origin_of(r['threshold']))
    claim(k, 'dilucion_recomendada', r['recommended_dilution'], 'texto', 'app', r['recommended_dilution'], APPURL, origen=origin_of(r['recommended_dilution']))
    ps = r['physical_sources']
    po = origin_of(ps) if not ps.startswith('repo') else 'app:repo'
    claim(k, 'peso_molecular', num(r['molecular_weight']), 'g/mol', 'app', ps, APPURL, origen=po)
    claim(k, 'formula', re.sub(r'\s+', '', r['formula']), 'fórmula', 'app', ps, APPURL, origen=po)
    claim(k, 'densidad', num(r['density']), 'g/ml (temperatura no dicha)', 'app', ps, APPURL, origen=po)
    claim(k, 'presion_vapor_texto', r['vapor_pressure'], 'texto (cada uno con su unidad)', 'app', ps, APPURL, origen=po)
for r in rd(os.path.join(REPO, 'v3/datos/material_descriptors.csv')):
    if r['material_id'] in M and not r['owner_id']:
        claim(r['material_id'], 'descripcion', r['text'], 'texto', 'app', r['text'], APPURL.replace('materials.csv', 'material_descriptors.csv'), origen=origin_of(r['text']))
BASES = {'concentrate': '% en concentrado', 'finished_product': '% en producto terminado', 'undeclared': '% (base sin declarar)'}
for r in rd(os.path.join(REPO, 'v3/datos/material_doses.csv')):
    if r['material_id'] in M and not r['owner_id']:
        v = ' – '.join(x for x in [fmt(num(r['min']) * 100) if num(r['min']) is not None else '', fmt(num(r['typical']) * 100) if num(r['typical']) is not None else '', fmt(num(r['max']) * 100) if num(r['max']) is not None else ''] if x)
        claim(r['material_id'], 'uso', 'min %s · típico %s · máx %s' % tuple(fmt(num(r[x]) * 100) if num(r[x]) is not None else '—' for x in ('min', 'typical', 'max')),
              BASES.get(r['basis'], r['basis']), 'app', r['notes'] or r['source'], APPURL.replace('materials.csv', 'material_doses.csv'), origen=origin_of(r['notes']))

# --- tu laboratorio
LABURL = 'https://github.com/smortenax/perfumeria-lab/blob/master/biblioteca/materiales.sqlite'
for k, m in M.items():
    for lid in m['lab']:
        l = lab[lid]; tg = 'TG' in (l['sources'] or '').split()
        o = 'tgsc' if tg else 'laboratorio'
        claim(k, 'nombre', l['name'], 'nombre', 'laboratorio', lid, LABURL)
        for c in cas_list(l['cas']): claim(k, 'cas', c, 'CAS', 'laboratorio', lid + ': cas', LABURL)
        for (s,) in LABDB.execute('select name from material_synonyms where material_id=? order by name', (lid,)): claim(k, 'sinonimo', s, 'nombre', 'laboratorio', lid, LABURL)
        claim(k, 'tipo', l['kind'], 'molecule / natural / composition', 'laboratorio', lid, LABURL)
        claim(k, 'casa', l['house'], 'casa', 'laboratorio', lid, LABURL)
        claim(k, 'familia_texto', l['family'], 'texto libre del laboratorio', 'laboratorio', l['family'], LABURL)
        claim(k, 'facetas', l['facets'], 'texto', 'laboratorio', l['facets'], LABURL)
        if l['tenacity_h'] is not None: claim(k, 'horas_tira', float(l['tenacity_h']), 'horas en tira, material puro (escala TGSC)', 'laboratorio', '%s: tenacity_h; fuentes de la ficha: %s' % (lid, l['sources']), LABURL, origen=o)
        claim(k, 'fuerza_palabra_lab', l['strength'], 'palabra del laboratorio (bajo · medio · alto · muy alto, escala TGSC)', 'laboratorio', '%s; fuentes de la ficha: %s' % (l['strength'] or '', l['sources']), LABURL, origen=o)
        claim(k, 'umbral_texto', l['threshold'], 'texto (cada uno con su unidad)', 'laboratorio', l['threshold'], LABURL)
        claim(k, 'dilucion_recomendada', l['recommended_dilution'], 'texto', 'laboratorio', l['recommended_dilution'], LABURL)
        for d in LABDB.execute('select * from material_dosages where material_id=? order by kind, typical_pct, max_pct', (lid,)):
            claim(k, 'uso', 'min %s · típico %s · máx %s' % tuple(fmt(d[x]) if d[x] is not None else '—' for x in ('min_pct', 'typical_pct', 'max_pct')),
                  d['basis'] or '% (base sin declarar)', 'laboratorio', '%s (%s): %s' % (d['kind'], d['sources'], d['text']), LABURL)
        for (src, text) in LABDB.execute('select source, text from material_descriptors where material_id=? order by source, text', (lid,)):
            claim(k, 'descripcion', text, 'texto', 'laboratorio', '%s: %s' % (src, text), LABURL, origen='tgsc' if src == 'TG' else ('fig' if src == 'FIG' else 'laboratorio'))
        ph = LABDB.execute('select * from material_physical where material_id=?', (lid,)).fetchone()
        if ph:
            po = 'tgsc' if (tg or 'mmHg @' in (ph['vapor_pressure'] or '')) else 'laboratorio'
            claim(k, 'peso_molecular', ph['molecular_weight'], 'g/mol', 'laboratorio', '%s: material_physical (%s)' % (lid, ph['sources']), LABURL, origen=po)
            claim(k, 'formula', re.sub(r'\s+', '', ph['formula'] or ''), 'fórmula', 'laboratorio', '%s: material_physical (%s)' % (lid, ph['sources']), LABURL, origen=po)
            claim(k, 'densidad', ph['density'], 'g/ml a 20–25 °C', 'laboratorio', '%s: material_physical (%s)' % (lid, ph['sources']), LABURL, origen=po)
            claim(k, 'presion_vapor_texto', ph['vapor_pressure'], 'texto (cada uno con su unidad)', 'laboratorio', ph['vapor_pressure'], LABURL, origen=po)

# --- la presión de vapor escrita como texto: solo se lee la cifra si viene en mmHg a 25 °C (misma unidad que OPERA; no se convierte nada)
VPRE = re.compile(r'([0-9]*\.?[0-9]+(?:e-?[0-9]+)?)\s*mmHg\s*@\s*25(?:\.0+)?\s*°?\s*C\.?\s*(\(est\))?', re.I)
for c in [c for c in CLAIMS if c['campo'] == 'presion_vapor_texto']:
    mm = VPRE.search(c['valor'])
    if mm:
        # «0.000220 mmHg @ 25.00 °C. (est)» es como lo escribe TGSC: vota como TGSC, no como otra fuente
        claim(c['material_id'], 'presion_vapor', num(mm.group(1)), 'mmHg a 25 °C' + (' (estimada, «est»)' if mm.group(2) else ''), c['fuente'], c['valor'], c['url'], origen='tgsc' if '@ 25.00' in c['valor'] else c['origen'])

# --- IFRA FIG
FIGURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv'
for r in rd(P + 'ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv', 'latin-1'):
    c = ok(r['CAS number'])
    for k in each_cas(c):
        cita = '%s: %s, %s, %s' % (r['Principal name'], r['Primary descriptor'], r['Descriptor 2'], r['Descriptor 3'])
        claim(k, 'nombre', r['Principal name'], 'nombre', 'fig', cita, FIGURL, c)
        claim(k, 'fig_primario', r['Primary descriptor'].strip(), 'descriptor primario del FIG (27)', 'fig', cita, FIGURL, c)
        for d in ('Descriptor 2', 'Descriptor 3'):
            claim(k, 'fig_secundario', r[d].strip(), 'descriptor secundario del FIG', 'fig', cita, FIGURL, c)

# --- TGSC (Pyrfume)
TGURL = 'https://www.thegoodscentscompany.com/data/rw%s.html'
t2c = collections.defaultdict(set); opl = {r['TGSC OPL ID']: r for r in rd(P + 'goodscents/opl.csv')}
for r in rd(P + 'goodscents/data_rw_opl.csv'):
    for c in [ok(r['CAS Number'])] + cas_list(r['Other CAS Number']):
        if c: t2c[r['TGSC ID']].add(c)
    c = ok(r['CAS Number'])
    for k in each_cas(c):
        u = TGURL % r['TGSC ID']
        claim(k, 'peso_molecular', num(r['Molecular Weight']), 'g/mol', 'tgsc', 'Molecular Weight: %s' % r['Molecular Weight'], u, c, origen='pubchem')
        claim(k, 'formula', re.sub(r'\s+', '', r['Formula']), 'fórmula', 'tgsc', 'Formula: %s' % r['Formula'], u, c, origen='pubchem')
        claim(k, 'logp', num(r['XlogP3-AA']), 'XlogP3-AA (calculado por PubChem)', 'tgsc', 'XlogP3-AA: %s' % r['XlogP3-AA'], u, c, origen='pubchem')
        o = opl.get(r['TGSC OPL ID'])
        if o and o['Density']:
            dv = num(o['Density'].split()[0])
            claim(k, 'densidad', dv, 'g/cm3 estimada (ACD, «est»)', 'tgsc', 'Density: %s' % o['Density'].replace('Â', ''), u, c)
for r in rd(P + 'goodscents/data_rw_odor.csv'):
    u = TGURL % r['TGSC ID']
    for c in sorted(t2c[r['TGSC ID']]):
        for k in each_cas(c):
            try: tags = ast.literal_eval(r['Tags'].replace("'s'", "s'")) if r['Tags'] else []
            except Exception: tags = []
            for t in tags: claim(k, 'descriptor', t, 'etiqueta de olor de TGSC', 'tgsc', 'Tags: %s' % r['Tags'], u, c)
            claim(k, 'descripcion', r['Description'], 'texto' + (' (al %s %% en %s)' % (r['Concentration %'], r['Solvent'] or 'disolvente no dicho') if r['Concentration %'] else ''), 'tgsc', r['Description'], u, c)
            claim(k, 'fuerza_palabra', r['Strength'].strip().lower(), 'palabra (escala TGSC)', 'tgsc', 'Strength: %s' % r['Strength'], u, c)
            if num(r['Recommended Max Concentration %']) is not None:
                claim(k, 'uso', 'máx %s' % fmt(num(r['Recommended Max Concentration %'])), '% en concentrado (uso máximo recomendado)', 'tgsc', 'Recommended Max Concentration %%: %s' % r['Recommended Max Concentration %'], u, c)
            h = num(r['Substantivity (Hours)'])
            if h is not None:
                base = 'horas en tira' + (' al %s %%' % fmt(num(r['Substantivity Concentration %'])) if num(r['Substantivity Concentration %']) is not None else '') + (' en %s' % r['Substantivity Solvent'] if r['Substantivity Solvent'] else '') + ' (TGSC trunca en 400)'
                claim(k, 'horas_tira', h, base, 'tgsc', 'Substantivity: %s hour(s)%s' % (r['Substantivity (Hours)'], (' at %s %%' % r['Substantivity Concentration %']) if r['Substantivity Concentration %'] else ''), u, c)

# --- Leffingwell, Sigma, Arctander, Dravnieks
LFURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/leffingwell/leffingwell_data.csv'
for r in rd(P + 'leffingwell/leffingwell_data.csv'):
    c = ok(r['cas'])
    for k in each_cas(c):
        for t in ast.literal_eval(r['odor_labels_filtered']): claim(k, 'descriptor', t, 'etiqueta de Leffingwell', 'leffingwell', r['odor_data'], LFURL, c)
        claim(k, 'descripcion', r['odor_data'], 'texto', 'leffingwell', r['odor_data'], LFURL, c)
SGURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/sigma_2014/behavior_sparse.csv'
sg = {r['Stimulus']: ok(r['CAS']) for r in rd(P + 'sigma_2014/stimuli.csv')}
for r in rd(P + 'sigma_2014/behavior_sparse.csv'):
    c = sg.get(r['Stimulus'])
    for k in each_cas(c):
        for t in ast.literal_eval(r['descriptors']): claim(k, 'descriptor', t, 'descriptor del catálogo Sigma', 'sigma', 'descriptors: %s' % r['descriptors'], SGURL, c)
ARURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/arctander_1960/arctander.csv'
for r in rd(P + 'arctander_1960/arctander.csv'):
    for c in cas_list(r['CAS']):
        for k in each_cas(c):
            claim(k, 'descripcion', r['Description'], 'texto', 'arctander', r['Description'], ARURL, c)
            claim(k, 'nombre', r['ChemicalName'], 'nombre', 'arctander', r['ChemicalName'], ARURL, c)
DVURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/dravnieks_1985/behavior_1.csv'
dst = {r['Stimulus']: r for r in rd(P + 'dravnieks_1985/stimuli.csv')}
for r in rd(P + 'dravnieks_1985/behavior_1.csv'):
    s = dst.get(r['Stimulus'])
    if not s: continue
    c = ok(s['CAS'])
    top = sorted(((num(v) or 0, d) for d, v in r.items() if d != 'Stimulus'), reverse=True)[:5]
    for k in each_cas(c):
        claim(k, 'descriptor_dravnieks', '; '.join('%s %s' % (d, fmt(v)) for v, d in top if v > 0),
              'los 5 descriptores de más aplicabilidad (0-100, media del panel), concentración «%s»' % s['Conc'], 'dravnieks', 'Stimulus %s' % r['Stimulus'], DVURL, c)

# --- PerfuMate
PM = sqlite3.connect('file:' + os.path.join(REPO, 'migracion-v3/perfumate/perfumate.sqlite3') + '?mode=ro', uri=True)
for (slug, url, name, cas, cat, desc, impact, subt, subh, wd, tags, syn, fams) in PM.execute(
        'select slug, source_url, name, cas, primary_odor_category, odor_description, impact, substantivity_text, substantivity_hours, working_dilution, tags_json, synonyms_json, families_json from materials order by slug'):
    for c in cas_list(cas):
        for k in each_cas(c):
            claim(k, 'nombre', name, 'nombre', 'perfumate', name, url, c)
            for f in json.loads(fams or '[]'): claim(k, 'familia_perfumate', f['name'], 'familia de PerfuMate (%% %s)' % fmt(f['percentage']), 'perfumate', 'families: %s' % fams, url, c)
            for t in json.loads(tags or '[]'): claim(k, 'descriptor', t, 'etiqueta de PerfuMate', 'perfumate', 'tags: %s' % tags, url, c)
            claim(k, 'descripcion', desc, 'texto', 'perfumate', desc, url, c)
            claim(k, 'impacto', impact, 'impacto 1-10 (PerfuMate)', 'perfumate', 'impact %s' % impact, url, c)
            if subh is not None: claim(k, 'horas_tira', float(subh), 'horas en tira (PerfuMate, sin concentración)', 'perfumate', subt or 'substantivity_hours %s' % subh, url, c, origen='tgsc')
            claim(k, 'dilucion_recomendada', wd, 'dilución de trabajo de PerfuMate', 'perfumate', 'working dilution: %s' % wd, url, c)

# --- PubChem (lo que Pyrfume guarda de PubChem: CID, peso molecular, SMILES) y RDKit sobre ese SMILES
cas2cid = {}
for f, cc, ci in [('goodscents/stimuli.csv', 'Stimulus', 'CID'), ('arctander_1960/stimuli.csv', 'CAS', 'new_CID'), ('dravnieks_1985/stimuli.csv', 'CAS', 'CID'), ('leffingwell/stimuli.csv', 'cas', 'CID')]:
    for r in rd(P + f):
        c = ok(r[cc]); n = num(r[ci])
        if c and n and n > 0: cas2cid.setdefault(c, int(n))
lab_cid = os.path.join(A.lab, 'fuentes/investigaciones/2026-09-26-frente-6-piezas/pieza-1-cobertura-por-cas.csv')
for r in rd(lab_cid):
    c = ok(r['cas']); n = num(r['cid_pubchem'])
    if c and n and n > 0: cas2cid.setdefault(c, int(n))
mol = {}
for d in ('goodscents', 'leffingwell', 'ifra_2019', 'sigma_2014', 'arctander_1960', 'dravnieks_1985'):
    for r in rd(P + d + '/molecules.csv'):
        n = num(r['CID'])
        if n and n > 0: mol.setdefault(int(n), r)
FG = [('nitrilo', '[CX2]#N'), ('azufrado', '[#16]'), ('nitro', '[N+](=O)[O-]'), ('lactona', '[#6][CX3R](=O)[OX2R][#6]'), ('éster', '[#6][CX3](=O)[OX2][#6]'),
      ('aldehído', '[CX3H1](=O)[#6]'), ('cetona', '[#6][CX3](=O)[#6]'), ('ácido', '[CX3](=O)[OX2H1]'), ('fenol', 'c[OX2H]'), ('alcohol', '[CX4][OX2H]'),
      ('acetal', '[CX4]([OX2][#6])[OX2][#6]'), ('éter', '[#6][OX2][#6]'), ('nitrogenado', '[#7]')]
FG = [(n, Chem.MolFromSmarts(s)) for n, s in FG]
SMI = {}
for k, m in M.items():
    if m['tipo'] != 'molecule' or not m['cas']: continue
    c = m['cas'][0]; cid = cas2cid.get(c)
    if not cid or cid not in mol: continue
    r = mol[cid]; u = 'https://pubchem.ncbi.nlm.nih.gov/compound/%d' % cid
    claim(k, 'pubchem_cid', str(cid), 'CID', 'pubchem', 'CID %d (vía Pyrfume, molecules.csv)' % cid, u, c)
    claim(k, 'peso_molecular', num(r['MolecularWeight']), 'g/mol', 'pubchem', 'MolecularWeight %s' % r['MolecularWeight'], u, c)
    claim(k, 'smiles', r['IsomericSMILES'], 'SMILES isomérico', 'pubchem', r['IsomericSMILES'], u, c)
    mo = Chem.MolFromSmiles(r['IsomericSMILES'])
    if mo:
        SMI[k] = r['IsomericSMILES']
        claim(k, 'formula', CalcMolFormula(mo), 'fórmula', 'rdkit', 'CalcMolFormula(SMILES de PubChem CID %d)' % cid, u, c)
        fg = [n for n, p in FG if mo.HasSubstructMatch(p)]
        arom = any(a.GetIsAromatic() for a in mo.GetAtoms())
        macro = any(len(x) >= 12 for x in mo.GetRingInfo().AtomRings())
        hc = all(a.GetSymbol() in ('C', 'H') for a in mo.GetAtoms())
        cat = ', '.join(fg + (['macrociclo'] if macro else []) + (['hidrocarburo'] if hc else []) + (['aromático' if arom else 'alifático']))
        claim(k, 'categoria_quimica', cat, 'grupos funcionales por SMARTS (propuesta de la sesión, como cruce.py del 2026-12-01)', 'rdkit', 'SMARTS sobre CID %d' % cid, u, c)

# --- OPERA (pieza 8 del laboratorio, copiada en datos/fuente/)
OPURL = 'https://github.com/smortenax/perfumeria-app/blob/main/datos/fuente/pieza-8-presion-de-vapor-opera.csv'
for r in rd(os.path.join(REPO, 'datos/fuente/pieza-8-presion-de-vapor-opera.csv')):
    c = ok(r['cas'])
    for k in each_cas(c):
        cita = '%s (%s): PV %s mmHg, PE %s °C, log Kow %s' % (r['nombre_comptox'], r['dtxsid'], r['pv_opera_mmhg'], r['pe_opera_c'], r['logkow_opera'])
        claim(k, 'presion_vapor', num(r['pv_opera_mmhg']), 'mmHg a 25 °C (predicción OPERA)', 'opera', cita, OPURL, c)
        claim(k, 'ebullicion', num(r['pe_opera_c']), '°C (predicción OPERA)', 'opera', cita, OPURL, c)
        claim(k, 'logp', num(r['logkow_opera']), 'log Kow (predicción OPERA)', 'opera', cita, OPURL, c)

# --- umbrales de olor
def can(s):
    mo = Chem.MolFromSmiles(s) if s else None
    return Chem.MolToSmiles(mo) if mo else None
can2k = collections.defaultdict(set)
for k, s in SMI.items():
    cs = can(s)
    if cs: can2k[cs].add(k)
OD = os.path.join(A.crudos, 'odt-prediction-ml/data/')
ODURL = 'https://github.com/Hvard24/odt-prediction-ml/blob/main/data/'
s1 = {}
for r in rd(OD + 'Table_S1_dataset.csv', 'utf-8-sig'):
    v = num(r['ODT_geometric_mean_mg_L']); c = ok(r['CAS_number'])
    ks = set(each_cas(c)) | can2k.get(can(r['Canonical_SMILES']), set())
    for k in sorted(ks):
        s1[k] = v
        claim(k, 'umbral', v, 'mg/L en agua (media geométrica de %s registros de la literatura)' % r['n_original_records'], 'odt_ml',
              '%s, CAS %s: ODT_geometric_mean_mg_L %s (min %s, max %s)' % (r['Compound_name'], r['CAS_number'], r['ODT_geometric_mean_mg_L'], r['ODT_min_mg_L'], r['ODT_max_mg_L']), ODURL + 'Table_S1_dataset.csv', c or 'SMILES')
for r in rd(OD + 'Table_S2_external_validation.csv', 'utf-8-sig'):
    v = num(r['Experimental_ODT_mg_L']); c = ok(r['CAS_number'])
    ks = set(each_cas(c)) | can2k.get(can(r['Canonical_SMILES']), set())
    for k in sorted(ks):
        claim(k, 'umbral', v, 'mg/L en agua (medido por los autores, validación externa)', 'odt_ml',
              '%s, CAS %s: Experimental_ODT_mg_L %s' % (r['Compound_name'], r['CAS_number'], r['Experimental_ODT_mg_L']), ODURL + 'Table_S2_external_validation.csv', c or 'SMILES', origen='odt_ml_s2')
MBURL = 'https://github.com/yuanhonglun/odor_prediction_models/blob/main/data/threshold_data.csv'
for r in rd(os.path.join(A.crudos, 'odor_prediction_models/data/threshold_data.csv')):
    v = num(r['threshold'])
    for k in sorted(can2k.get(can(r['SMILES']), ())):
        same = k in s1 and s1[k] and v and abs(v - s1[k]) <= 0.05 * max(v, s1[k])
        claim(k, 'umbral_medio_no_dicho', v, 'mg/L, medio no dicho (el artículo, 2.6: «All thresholds were harmonized to mg/L»; mediana de la literatura)', 'metabolites2025', 'SMILES %s, threshold %s' % (r['SMILES'], r['threshold']), MBURL, 'SMILES', origen='odt_ml' if same else 'metabolites2025')

# --- lo bajado desde el PC (bajar_pc.py): PubChem completo y ClassyFire
if A.pc and os.path.isdir(A.pc):
    pcf = os.path.join(A.pc, 'pubchem.csv')
    for r in (rd(pcf) if os.path.exists(pcf) else []):
        c = ok(r['cas']); u = 'https://pubchem.ncbi.nlm.nih.gov/compound/%s' % r['cid']
        for k in each_cas(c):
            claim(k, 'pubchem_cid', r['cid'], 'CID', 'pubchem', 'CID %s (PUG REST, bajado desde el PC)' % r['cid'], u, c)
            claim(k, 'peso_molecular', num(r['peso']), 'g/mol', 'pubchem', 'MolecularWeight %s' % r['peso'], u, c)
            claim(k, 'formula', r['formula'], 'fórmula', 'pubchem', 'MolecularFormula %s' % r['formula'], u, c)
            claim(k, 'xlogp3', num(r['xlogp']), 'XLogP3 (calculado por PubChem)', 'pubchem', 'XLogP %s' % r['xlogp'], u, c)
            cf = os.path.join(A.pc, 'classyfire', r['inchikey'] + '.json')
            if r['inchikey'] and os.path.exists(cf):
                j = json.load(open(cf, encoding='utf-8'))
                path = ' > '.join(x['name'] for x in [j.get('kingdom'), j.get('superclass'), j.get('class'), j.get('subclass')] if x)
                claim(k, 'categoria_quimica', path, 'clase de ClassyFire (ChemOnt)', 'classyfire', path, 'http://classyfire.wishartlab.com/entities/%s' % r['inchikey'], c)

# --- los PDF bajados desde el PC: se leen con script y sustituyen a la lectura web de la misma fuente
VERIF = []  # (fuente, material, campo, lectura web, PDF)
SUSTITUIDAS = set()
def web_rows(name):
    f = os.path.join(HERE, 'lecturas', name)
    return rd(f) if os.path.exists(f) else []
TKPDF = os.path.join(A.pc, 'pdf', 'takasago-compendium-2022.pdf') if A.pc else ''
if TKPDF and os.path.exists(TKPDF):
    import subprocess
    L = subprocess.run(['pdftotext', '-layout', TKPDF, '-'], capture_output=True, text=True).stdout.split('\n')
    heads = [i for i, l in enumerate(L) if re.match(r'^\s{30,}CAS No\.\s+(\S+)\s*$', l)]
    TKU = FUENTE['takasago'][3]
    tk = {}
    for j, h in enumerate(heads):
        B = L[h:heads[j + 1] if j + 1 < len(heads) else len(L)]
        c = ok(re.search(r'CAS No\.\s+(\S+)', B[0]).group(1))
        txt = [l.strip() for l in B[1:16] if l.strip()]
        name = next((t for t in txt if not re.search(r'Sustainable|High|Impact|Biobased|ngredients|impact|Captive', t)), '')
        odor = next((t for t in txt[txt.index(name) + 1:] if t.isupper() and len(t) > 3), '') if name in txt else ''
        i = [k for k, l in enumerate(B) if 'TENACITY ON BLOTTER' in l]
        ten = use = None
        if i:
            k = i[0]; col = B[k].index('TYPICAL USE LEVEL')
            for l in B[k + 1:k + 5]:
                if ten is None and re.match(r'^\s*[<>]?\s*\d+\s+[<>]?\s*\d+\s+[<>]?\s*\d+', l): ten = re.sub(r'\s+', ' ', l[:col - 15].strip())
                if use is None and len(l) > col - 8 and l[col - 8:].strip(): use = l[col - 8:].strip()
        tech = '\n'.join(B)
        mw = re.search(r'Molecular Weight\s+([\d.]+)', tech); vp = re.search(r'Vapor Pressure\s+(.+?)\s*$', tech, re.M)
        tk.setdefault(c, []).append(name)
        for k2 in each_cas(c):
            cita = '%s · CAS No. %s · %s · TENACITY ON BLOTTER (HOURS DAYS WEEKS) %s · TYPICAL USE LEVEL %s' % (name, c, odor, ten, use)
            nota = 'leído del PDF con pdftotext por maestra.py'
            if use: claim(k2, 'uso', use, '% en concentrado (typical use level de Takasago; «has no regulatory significance»)', 'takasago', cita, TKU, 'CAS ' + c, nota=nota)
            if ten: claim(k2, 'horas_tira', ten, 'tenacidad en tira (Takasago): horas, días y semanas, tal como la da la ficha', 'takasago', cita, TKU, 'CAS ' + c, nota=nota)
            for w in odor.split(): claim(k2, 'descriptor', w.lower(), 'palabra de olor de Takasago', 'takasago', cita, TKU, 'CAS ' + c, nota=nota)
            if mw: claim(k2, 'peso_molecular', num(mw.group(1)), 'g/mol', 'takasago', 'Molecular Weight %s' % mw.group(1), TKU, 'CAS ' + c, nota=nota)
            if vp: claim(k2, 'presion_vapor_texto', vp.group(1).strip(), 'texto (cada uno con su unidad)', 'takasago', 'Vapor Pressure %s' % vp.group(1).strip(), TKU, 'CAS ' + c, nota=nota)
    SUSTITUIDAS.add('takasago.csv')
    pdfv = {(cl['material_id'], cl['campo']): cl['valor'] for cl in CLAIMS if cl['fuente'] == 'takasago' and cl['campo'] in ('uso', 'horas_tira')}
    for r in web_rows('takasago.csv'):
        if r['campo'] in ('uso', 'horas_tira'):
            VERIF.append(('takasago', r['material'], r['campo'], r['valor'], pdfv.get((r['material_id'], r['campo']), '(no está)')))
ZZPDF = os.path.join(A.pc, 'pdf', 'zarzo-2013-sensors.pdf') if A.pc else ''
if ZZPDF and os.path.exists(ZZPDF):
    import pdfplumber
    ZU = 'https://doi.org/10.3390/s130100463'
    BASE = {'CS': 'coeficiente de sustantividad CS de Poucher (1-100), según Zarzo 2013, tabla 3 (no son horas)',
            'SI': 'índice de sustantividad SI (0-100) deducido por Zarzo de la H&R Fragrance Guide (no es una medida)',
            'SGS': 'horas, «Substantivity (hours) according to www.thegoodscentscompany.com» (Zarzo 2013, tabla 3)',
            'EI': 'índice de evaporación EI de Appell (Zarzo 2013, tabla 3)'}
    zz = {}
    with pdfplumber.open(ZZPDF) as pdf:
        for pg in pdf.pages:
            if 'Table 3. Substantivity parameters' not in (pg.extract_text() or ''): continue
            W = pg.extract_words()
            hdr = [w for w in W if w['text'] == 'Material']
            top0 = hdr[0]['top']
            cols = {w['text']: w['x1'] for w in W if abs(w['top'] - top0) < 3 and w['text'] in ('CS', 'SI', 'SGS', 'EI')}
            cols['SGS'] = cols.get('SGS', (cols['SI'] + cols['EI']) / 2)
            sf = [w for w in W if w['text'] in ('fresh', 'Sfresh') and w['x0'] > 400 and abs(w['top'] - top0) < 8]  # la cabecera «Sfresh» sale partida en «S» + «fresh»
            rows = collections.OrderedDict()
            for w in W:
                if w['top'] > top0 + 5: rows.setdefault(round(w['top']), []).append(w)
            for t, ws in rows.items():
                ws.sort(key=lambda w: w['x0'])
                nm = ' '.join(w['text'] for w in ws if w['x1'] < 170)
                if not nm or nm[0].islower() or len(zz) >= 44: continue
                vals = {}
                for w in ws:
                    if w['x1'] < 170 or w['x1'] > 290: continue
                    cname = min(cols, key=lambda k: abs(cols[k] - w['x1']))
                    vals[cname] = w['text']
                fr = [w for w in ws if sf and abs(w['x1'] - sf[0]['x1']) < 12]
                if fr: vals['Sfresh'] = fr[0]['text']
                if vals: zz[nm] = vals
            break
    SUSTITUIDAS.add('zarzo2013.csv')
    names = {}
    for r in web_rows('zarzo2013.csv'): names.setdefault(r['cita'].split(' | ')[0].strip(), (r['material_id'], r['nota']))
    for nm, (mid, nota) in sorted(names.items()):
        v = zz.get(nm)
        if not v: continue
        cita = '%s | ' % nm + ' | '.join('%s %s' % (k, v[k]) for k in ('CS', 'SI', 'SGS', 'EI', 'Sfresh') if k in v)
        for k in ('CS', 'SI', 'SGS', 'EI'):
            if k in v: claim(mid, 'sustantividad_zarzo', v[k], BASE[k], 'zarzo2013', cita, ZU, 'nombre', origen='tgsc' if k == 'SGS' else 'zarzo2013',
                             nota='leído del PDF con pdfplumber por maestra.py; casado por nombre en la lectura web: ' + nota)
        if 'Sfresh' in v: claim(mid, 'frescor_zarzo', v['Sfresh'], 'puntuación de frescor Sfresh (Zarzo 2013, tabla 3)', 'zarzo2013', cita, ZU, 'nombre', nota='leído del PDF con pdfplumber por maestra.py')
        for r in web_rows('zarzo2013.csv'):
            if r['material_id'] == mid:
                u = r['unidad_base']
                col = 'SGS' if 'Good Scents' in u else 'Sfresh' if 'Sfresh' in u else 'EI' if ' EI ' in u else 'CS' if ' CS ' in u else 'SI' if ' SI ' in u else None
                if col: VERIF.append(('zarzo2013', r['material'], col, r['valor'], v.get(col, '(vacío)')))

# --- lecturas de la web y del PC (lecturas/*.csv): cada fila con su cita y su URL
LECT = os.path.join(HERE, 'lecturas')
for f in sorted(os.listdir(LECT)) if os.path.isdir(LECT) else []:
    if not f.endswith('.csv') or f in SUSTITUIDAS: continue
    for r in rd(os.path.join(LECT, f)):
        if r['material_id'] in M and r['valor'].strip():
            o = r.get('origen') or ('tgsc' if 'Good Scents' in r['unidad_base'] else r['fuente'])  # la columna SGS de Zarzo es TGSC
            claim(r['material_id'], r['campo'], r['valor'], r['unidad_base'], r['fuente'], r['cita'], r['url'], r.get('casado_por', ''), origen=o,
                  nota=('lectura de la web (%s), sin comprobar contra una copia guardada' % f) + ('; ' + r['nota'] if r.get('nota') else ''))

# lo que la app copió de tu laboratorio vota como lo mismo en el laboratorio (casi siempre TGSC)
labo = {}
for c in CLAIMS:
    if c['fuente'] == 'laboratorio': labo.setdefault((c['material_id'], c['campo'] if c['campo'] != 'fuerza_palabra_lab' else 'fuerza_palabra'), c['origen'])
for c in CLAIMS:
    if c['origen'] == '=laboratorio': c['origen'] = labo.get((c['material_id'], c['campo']), 'laboratorio')

# ---------------------------------------------------------------- consenso, campo a campo
CL = collections.defaultdict(lambda: collections.defaultdict(list))
for c in CLAIMS: CL[c['material_id']][c['campo']].append(c)
def numeric(k, campo, prefer=()):
    """Cifras: una por origen independiente; si difieren más de un 5 %, «en disputa» (no se elige)."""
    cs = [c for c in CL[k][campo] if num(c['valor']) is not None]
    if not cs: return '', 0, '', ''
    by = collections.OrderedDict()
    for c in sorted(cs, key=lambda c: (c['origen'] not in prefer, c['origen'], c['fuente'])): by.setdefault(c['origen'], c)
    vals = [num(c['valor']) for c in by.values()]
    lo, hi = min(vals), max(vals)
    disp = hi > 0 and (hi - lo) / hi > 0.05 if lo >= 0 else abs(hi - lo) > 0.05 * max(abs(hi), abs(lo))
    det = '; '.join('%s (%s)' % (c['valor'], c['origen']) for c in by.values())
    if disp: return '', len(by), 'en disputa', det
    first = next(iter(by.values()))
    return first['valor'], len(by), ('★' if len(by) >= 2 else 'una fuente'), det
def listing(k, campo, n=6):
    seen = collections.OrderedDict()
    for c in CL[k][campo]: seen.setdefault((c['valor'], c['unidad_base']), set()).add(c['origen'])
    return ' | '.join('%s [%s] (%s)' % (v, u, ', '.join(sorted(o))) for (v, u), o in list(seen.items())[:n]), len({o for s in seen.values() for o in s})

# familias (V3-117 a V3-120): cada fuente vota al FIG por la tabla de términos; el FIG pasa a las 10 por la paleta
TM = {}
for r in rd(os.path.join(REPO, 'migracion-v3/web/datasets/term-map-propuesta.csv')):
    TM[(r['fuente'], r['termino'])] = r['descriptor_fig_elegido'] or r['propuesta']
F2A = {'Citrus': 'citrus', 'Green': 'green', 'Herbal': 'green', 'Aromatic': 'green', 'Camphoraceous': 'green', 'Minty': 'green', 'Ozonic': 'ozonic', 'Marine': 'ozonic', 'Aldehydic': 'ozonic',
       'Floral': 'floral', 'Honey': 'floral', 'Powdery': 'floral', 'Fruity': 'fruity', 'Spicy': 'spicy', 'Anisic': 'spicy', 'Woody': 'woody', 'Earthy': 'woody', 'Smoky': 'woody', 'Tobacco like': 'woody',
       'Animal like': 'animal', 'Musk like': 'animal', 'Gourmand': 'gourmand', 'Balsamic': 'gourmand', 'Food Like': 'transformed', 'Acidic': 'transformed', 'Sulfurous': 'transformed'}
def axis(src, t):
    a = TM.get((src, t.strip().lower()), '')
    return a if a and not a.startswith('(') else None
TRULES = [(n, Chem.MolFromSmarts(s)) for n, s in [('azufre', '[#16]'), ('N aromático', '[n]'), ('ácido carboxílico corto (≤C10)', '[CX3](=O)[OX2H1]'), ('furanona / maltol', '[#6]1[#6](=O)[#6]=[#6][#8]1'), ('dicetona vecinal', '[CX3](=O)[CX3](=O)')]]
def trule(s):
    mo = Chem.MolFromSmiles(s) if s else None
    if not mo: return None
    for n, p in TRULES:
        if mo.HasSubstructMatch(p):
            if n.startswith('ácido') and sum(1 for a in mo.GetAtoms() if a.GetSymbol() == 'C') > 10: continue
            return n
    return None
EXCL = {'120-72-9', '65442-31-1', '93-19-6'}  # indol e IBQ, fuera de la regla (V3-118, propuesta confirmada en la tanda 71)
EXC = {'106-44-5': 'animal', '120-72-9': 'floral'}
MUSK_FLORAL = {'Galaxolide', 'Habanolide', 'Ethylene Brassylate', 'Exaltolide Total', 'Tonalide', 'Velvione', 'Edenolide', 'Musk decenone'}
def family(k):
    m = M[k]; c = m['cas'][0] if m['cas'] else None
    v = collections.defaultdict(set); first = {}
    for cl in CL[k].get('fig_primario', []):
        v['fig'].add(cl['valor']); first['fig'] = F2A.get(cl['valor'])
    for cl in CL[k].get('fig_secundario', []):
        a = axis('fig_secundario', cl['valor'])
        if a: v['fig'].add(a)
    for cl in CL[k].get('descriptor', []):
        src = cl['fuente']
        if src in ('tgsc', 'leffingwell', 'sigma'):
            a = axis(src, cl['valor'])
            if a:
                v[src].add(a)
                if src == 'tgsc' and 'tgsc' not in first and F2A.get(a): first['tgsc'] = F2A[a]
    pf = sorted(CL[k].get('familia_perfumate', []), key=lambda cl: -(num(re.sub(r'[^0-9.]', '', cl['unidad_base'])) or 0))
    for cl in pf:
        a = axis('perfumate_familia', cl['valor'])
        if a:
            v['perfumate'].add(a)
            if 'perfumate' not in first and F2A.get(a): first['perfumate'] = F2A[a]
    cnt = collections.Counter()
    for s in v.values():
        ss = set(s) - {'Amber'}
        if 'Musk like' in ss and len(ss) > 1: ss.discard('Musk like')
        cnt.update({F2A[x] for x in ss if x in F2A})
    cnt.pop('transformed', None)
    appf = m['app']['family'] if m['app'] else ''
    if appf and appf != 'transformed': cnt[appf] += 1
    rule = trule(SMI.get(k, '')) if (c and m['tipo'] == 'molecule' and c not in EXCL) else None
    votos = '; '.join('%s %d' % (a, n) for a, n in sorted(cnt.items(), key=lambda x: (-x[1], x[0]))[:5])
    eje = collections.Counter(x for s in v.values() for x in s)
    eje_s = '; '.join('%s %d' % (a, n) for a, n in sorted(eje.items(), key=lambda x: (-x[1], x[0]))[:6])
    nsrc = len(v) + (1 if appf else 0)
    if c in EXC: return EXC[c], 'excepción del usuario (V3-120)', votos, eje_s, nsrc
    if m['nombre'] in MUSK_FLORAL: return 'floral', 'excepción del usuario (V3-120): almizcle limpio', votos, eje_s, nsrc
    if rule: return 'transformed', 'regla de estructura (V3-118): ' + rule, votos, eje_s, nsrc
    if appf == 'transformed': return 'transformed', 'transformed de la app, por proceso o por tu decisión (V3-118): los datasets no votan esta familia', votos, eje_s, nsrc
    if not v: return appf, ('sin datasets: la de la app' if appf else 'sin datos'), votos, eje_s, nsrc
    if appf and len(v) < 2: return appf, 'una sola fuente: se queda la de la app (V3-120)', votos, eje_s, nsrc
    mx = max(cnt.values()); tied = sorted(a for a, n in cnt.items() if n == mx)
    if len(tied) == 1: return tied[0], '★ mayoría' if mx >= 2 else 'una fuente', votos, eje_s, nsrc
    fv = collections.Counter(x for x in first.values() if x)
    f = max(tied, key=lambda a: (fv[a], a == appf, a))
    return f, 'en disputa: empate %s, desempata la palabra principal (criterio A)' % '/'.join(tied), votos, eje_s, nsrc

ROWS = []
for k, m in M.items():
    r = collections.OrderedDict()
    r['id'] = k; r['nombre'] = m['nombre']; r['tipo'] = m['tipo']; r['cas'] = m['cas'][0] if m['cas'] else ''
    r['otros_cas'] = ' '.join(m['cas'][1:]); r['casa'] = m['casa']; r['en_laboratorio'] = ' '.join(m['lab'])
    syn = sorted({c['valor'] for c in CL[k].get('sinonimo', [])} | {c['valor'] for c in CL[k].get('nombre', [])} - {m['nombre']})
    r['sinonimos'] = ' | '.join(syn[:15]) + (' …(+%d)' % (len(syn) - 15) if len(syn) > 15 else '')
    r['abreviatura'] = m['app']['abbreviation'] if m['app'] else ''
    f, how, votos, eje, n = family(k)
    r['familia'] = f; r['familia_como'] = how; r['familia_votos'] = votos; r['familia_app'] = m['app']['family'] if m['app'] else ''
    r['eje_fig'] = eje; r['familia_fuentes'] = n
    r['familia_lab'] = ' | '.join(sorted({c['valor'] for c in CL[k].get('familia_texto', [])}))
    descs = collections.defaultdict(set)
    for c in CL[k].get('descriptor', []): descs[c['valor'].lower()].add(c['origen'])
    top = sorted(descs.items(), key=lambda x: (-len(x[1]), x[0]))
    r['descriptores'] = '; '.join('%s %d' % (d, len(o)) for d, o in top[:12])
    r['descriptores_fuentes'] = len({o for s in descs.values() for o in s})
    r['descripciones_n'] = len(CL[k].get('descripcion', []))
    r['dravnieks'] = ' | '.join(c['valor'] for c in CL[k].get('descriptor_dravnieks', [])[:2])
    r['fuerza_tgsc'] = ' | '.join(sorted({'%s (%s)' % (c['valor'], c['fuente']) for c in CL[k].get('fuerza_palabra', [])}))
    r['impacto_perfumate'] = ' | '.join(sorted({'%s (%s)' % (c['valor'], c['fuente']) for c in CL[k].get('impacto', [])}))
    r['potencia_lab'] = ' | '.join(sorted({c['valor'] for c in CL[k].get('fuerza_palabra_lab', [])}))
    v, n, st, det = numeric(k, 'umbral'); r['umbral_mg_l_agua'] = v; r['umbral_fuentes'] = n; r['umbral_estado'] = st; r['umbral_valores'] = det
    r['umbral_metabolites_mg_l'] = ' | '.join(sorted({c['valor'] for c in CL[k].get('umbral_medio_no_dicho', [])}))
    r['umbral_texto'], _ = listing(k, 'umbral_texto', 3)
    v, n, st, det = numeric(k, 'horas_tira'); r['horas_tira'] = v; r['horas_fuentes'] = n; r['horas_estado'] = st; r['horas_valores'] = det
    r['horas_bases'] = ' | '.join(sorted({c['unidad_base'] for c in CL[k].get('horas_tira', []) if num(c['valor']) is not None}))
    r['horas_texto'] = ' | '.join(sorted({'%s (%s)' % (c['valor'], c['fuente']) for c in CL[k].get('horas_tira', []) if num(c['valor']) is None}))
    r['sustantividad_zarzo'] = ' | '.join('%s [%s]' % (c['valor'], c['unidad_base'].split(',')[0]) for c in CL[k].get('sustantividad_zarzo', []))
    r['uso'], r['uso_fuentes'] = listing(k, 'uso', 8)
    r['uso_p95_rifm'], _ = listing(k, 'uso_p95', 3)
    r['dilucion_recomendada'], _ = listing(k, 'dilucion_recomendada', 3)
    for campo, col, pref in [('peso_molecular', 'peso_molecular', ('pubchem',)), ('presion_vapor', 'presion_vapor_mmhg_25c', ('opera',)), ('ebullicion', 'ebullicion_c', ('opera',)),
                             ('logp', 'logp', ('opera',)), ('densidad', 'densidad', ())]:
        v, n, st, det = numeric(k, campo, pref)
        r[col] = v; r[col + '_fuentes'] = n; r[col + '_estado'] = st; r[col + '_valores'] = det
    fs = collections.OrderedDict(); shown = {}
    def elems(f):  # «C8H17ON» y «C8H17NO» son la misma fórmula: se comparan los átomos, se enseña la de la fuente
        return tuple(sorted(collections.Counter({e: int(n or 1) for e, n in re.findall(r'([A-Z][a-z]?)(\d*)', f)}).items())) or f
    for c in sorted(CL[k].get('formula', []), key=lambda c: (c['origen'] != 'pubchem', c['fuente'] != 'rdkit', c['origen'])):
        e = elems(c['valor']); shown.setdefault(e, c['valor']); fs.setdefault(e, set()).add(c['origen'])
    fs = collections.OrderedDict((shown[e], o) for e, o in fs.items())
    r['formula'] = next(iter(fs)) if len(fs) == 1 else ''
    r['formula_estado'] = '' if not fs else ('en disputa: ' + ' | '.join('%s (%s)' % (f, ', '.join(sorted(o))) for f, o in fs.items()) if len(fs) > 1 else ('★' if len(next(iter(fs.values()))) >= 2 else 'una fuente'))
    r['presion_vapor_texto'], _ = listing(k, 'presion_vapor_texto', 3)
    r['categoria_quimica'] = ' | '.join(c['valor'] for c in CL[k].get('categoria_quimica', []))
    r['fuentes'] = ' '.join(sorted({c['fuente'] for cs in CL[k].values() for c in cs}))
    ROWS.append(r)

# ---------------------------------------------------------------- escribir
def wcsv(name, rows, fields):
    with open(os.path.join(OUT, name), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=fields, lineterminator='\n'); w.writeheader(); w.writerows(rows)
FF = ['id', 'nombre', 'version', 'url', 'licencia', 'uso', 'derivada_de']
fuentes = [dict(zip(FF, x)) for x in FUENTES]
wcsv('fuentes.csv', fuentes, FF)
CLAIMS.sort(key=lambda c: (c['material_id'], c['campo'], c['fuente'], c['valor'], c['unidad_base'], c['cita']))
seen = set(); CL2 = []
for c in CLAIMS:
    key = tuple(c.values())
    if key not in seen: seen.add(key); CL2.append(c)
CF = ['material_id', 'material', 'campo', 'valor', 'unidad_base', 'fuente', 'origen', 'cita', 'url', 'casado_por', 'nota']
wcsv('afirmaciones.csv', CL2, CF)
MF = list(ROWS[0].keys())
wcsv('maestra.csv', ROWS, MF)
db = os.path.join(OUT, 'maestra.sqlite')
if os.path.exists(db): os.remove(db)
con = sqlite3.connect(db)
for name, rows, fields in [('fuentes', fuentes, FF), ('afirmaciones', CL2, CF), ('maestra', ROWS, MF)]:
    con.execute('create table %s (%s)' % (name, ', '.join('"%s" text' % f for f in fields)))
    con.executemany('insert into %s values (%s)' % (name, ','.join('?' * len(fields))), [[str(r[f]) for f in fields] for r in rows])
con.commit(); con.execute('vacuum'); con.close()

# ---------------------------------------------------------------- informe
nm = len(ROWS); nmol = sum(1 for r in ROWS if r['tipo'] == 'molecule'); nnat = nm - nmol
def cov(col, cond=lambda r, c: bool(str(r[c]))):
    t = [r for r in ROWS if cond(r, col)]
    return len(t), sum(1 for r in t if r['tipo'] == 'molecule')
src_by_field = collections.defaultdict(collections.Counter)
for c in CL2: src_by_field[c['campo']][c['fuente']] += 1
mat_by_field = collections.defaultdict(set)
for c in CL2: mat_by_field[c['campo']].add(c['material_id'])
L = []
L.append('# Hoja maestra de materiales · informe\n')
L.append('*Generado por `migracion-v3/maestra/maestra.py` (no se edita a mano). Fuera de la app: nada de aquí se carga; eso es la tarea E.*\n')
L.append('**Alcance:** %d materiales: los %d comunes de `v3/datos/materials.csv` y los %d de tu laboratorio (`biblioteca/materiales.sqlite`), de los que %d son versión de un común (se juntan en su fila, por la tanda 8: tu versión y su común) y %d van en fila propia (`lab:…`). %d moléculas, %d naturales y bases. No entra ningún material nuevo de los datasets.\n'
         % (nm, len(app_rows), len(lab), len(lab2app), len(lab) - len(lab2app), nmol, nnat))
L.append('**Afirmaciones:** %d, de %d fuentes. Cada una con su valor tal como lo da la fuente, su unidad y base, la cita y la URL. Un vacío no se escribe.\n' % (len(CL2), len({c['fuente'] for c in CL2})))
L.append('## Cobertura por campo\n')
L.append('| Campo de la hoja | Materiales con dato | De ellos, moléculas | Con ★ (2+ fuentes independientes de acuerdo) | En disputa |')
L.append('|---|---|---|---|---|')
for col, st in [('familia', 'familia_como'), ('descriptores', None), ('fuerza_tgsc', None), ('impacto_perfumate', None), ('umbral_mg_l_agua', 'umbral_estado'), ('umbral_metabolites_mg_l', None), ('horas_tira', 'horas_estado'), ('uso', None), ('uso_p95_rifm', None), ('horas_texto', None), ('sustantividad_zarzo', None), ('dilucion_recomendada', None),
                ('peso_molecular', 'peso_molecular_estado'), ('formula', 'formula_estado'), ('presion_vapor_mmhg_25c', 'presion_vapor_mmhg_25c_estado'), ('ebullicion_c', 'ebullicion_c_estado'), ('logp', 'logp_estado'), ('densidad', 'densidad_estado'), ('categoria_quimica', None)]:
    if st:
        have = [r for r in ROWS if r[col] or r[st].startswith('en disputa')]
        star = sum(1 for r in ROWS if r[st].startswith('★')); dis = sum(1 for r in ROWS if r[st].startswith('en disputa'))
    else:
        have = [r for r in ROWS if r[col]]; star = dis = '—'
    L.append('| %s | %d | %d | %s | %s |' % (col, len(have), sum(1 for r in have if r['tipo'] == 'molecule'), star, dis))
L.append('\nLa familia siempre tiene valor si la app la tenía; «★» cuenta las que salen por mayoría de 2 o más votos.\n')
L.append('## Qué fuente da cada campo (afirmaciones)\n')
L.append('| Campo | Materiales | Fuentes (afirmaciones) |')
L.append('|---|---|---|')
for campo in sorted(src_by_field):
    L.append('| %s | %d | %s |' % (campo, len(mat_by_field[campo]), ', '.join('%s %d' % x for x in sorted(src_by_field[campo].items(), key=lambda x: (-x[1], x[0])))))
L.append('\n## Disputas\n')
for col, st, val in [('umbral', 'umbral_estado', 'umbral_valores'), ('horas en tira', 'horas_estado', 'horas_valores'), ('peso molecular', 'peso_molecular_estado', 'peso_molecular_valores'),
                     ('presión de vapor', 'presion_vapor_mmhg_25c_estado', 'presion_vapor_mmhg_25c_valores'), ('ebullición', 'ebullicion_c_estado', 'ebullicion_c_valores'), ('logP', 'logp_estado', 'logp_valores'), ('densidad', 'densidad_estado', 'densidad_valores')]:
    d = [r for r in ROWS if r[st] == 'en disputa']
    L.append('- **%s: %d.** %s' % (col, len(d), '; '.join('%s (%s)' % (r['nombre'], r[val]) for r in d[:6]) + (' …' if len(d) > 6 else '')))
d = [r for r in ROWS if r['formula_estado'].startswith('en disputa')]
L.append('- **fórmula: %d.** %s' % (len(d), '; '.join('%s (%s)' % (r['nombre'], r['formula_estado'][12:]) for r in d[:6]) + (' …' if len(d) > 6 else '')))
d = [r for r in ROWS if r['familia_como'].startswith('en disputa')]
L.append('- **familia: %d** empates que desempata la palabra principal (V3-120); %d en que la familia de la hoja no es la de la app: %s' % (
    len(d), sum(1 for r in ROWS if r['familia_app'] and r['familia'] != r['familia_app']),
    '; '.join('%s (app %s → %s)' % (r['nombre'], r['familia_app'], r['familia']) for r in ROWS if r['familia_app'] and r['familia'] != r['familia_app'])[:900]))
L.append('\nLa lista completa, en `maestra.csv` (columnas `*_estado` y `*_valores`). Las cifras de distinta base no se comparan: la presión de vapor en texto, la dilución y el uso se listan, no se votan.\n')
L.append('## Huecos que quedan\n')
for col, what in [('umbral_mg_l_agua', 'umbral de olor'), ('horas_tira', 'horas en tira'), ('uso', 'uso habitual'), ('peso_molecular', 'peso molecular'), ('presion_vapor_mmhg_25c', 'presión de vapor'), ('categoria_quimica', 'categoría química')]:
    st = {'umbral_mg_l_agua': 'umbral_estado', 'horas_tira': 'horas_estado'}.get(col, col + '_estado')
    miss = [r for r in ROWS if not r[col] and not (r.get(st, '') or '').startswith('en disputa')]
    L.append('- **%s:** faltan en %d (%d moléculas, %d naturales y bases).' % (what, len(miss), sum(1 for r in miss if r['tipo'] == 'molecule'), sum(1 for r in miss if r['tipo'] != 'molecule')))
if VERIF:
    L.append('## Las lecturas web, comprobadas contra el PDF\n')
    L.append('Con los PDF bajados desde el PC (`--pc`), Takasago y Zarzo se leen con script y su lectura web deja de usarse. Lo que dijo la lectura web frente al PDF:\n')
    for fu in sorted({v[0] for v in VERIF}):
        vv = [v for v in VERIF if v[0] == fu]
        bad = [v for v in vv if v[3].replace(' ', '').replace('−', '-') != v[4].replace(' ', '').replace('−', '-')]
        L.append('- **%s:** %d cifras, %d distintas del PDF%s' % (fu, len(vv), len(bad), (': ' + '; '.join('%s, %s: web «%s», PDF «%s»' % (v[1], v[2], v[3], v[4]) for v in bad[:25])) if bad else '.'))
    L.append('')
L.append(open(os.path.join(HERE, 'informe-fijo.md'), encoding='utf-8').read())
open(os.path.join(OUT, 'informe.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('materiales', nm, 'afirmaciones', len(CL2))
