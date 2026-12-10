# La hoja maestra de materiales (tarea D de docs-v3/tareas/2026-12-03-mejoras-pendientes.md), en la forma que pide
# la auditoría frente a SHRPA (2026-12-10): cuatro tablas que solo recogen (sources, subjects, claims, matches), un
# vocabulario de campos (fields.csv) y unas vistas que se generan (maestra.csv, afirmaciones.csv, informe.md).
# Recoge y no decide: elegir un valor es el paso de exportar a SHRPA, que es trabajo futuro.
# Fuera de la app: no escribe en v3/, ni en el laboratorio, ni en SHRPA; solo lee. Determinista: mismas entradas,
# mismos bytes.
#
#   python3 -I migracion-v3/maestra/maestra.py --crudos <carpeta> --lab <perfumeria-lab> [--shrpa <SHRPA>] [--pc <carpeta del PC>]
#
# <crudos>: checkouts de github.com/pyrfume/pyrfume-data (goodscents, leffingwell, ifra_2019, sigma_2014,
# arctander_1960, dravnieks_1985), github.com/Hvard24/odt-prediction-ml y github.com/yuanhonglun/odor_prediction_models.
# Si faltan, `bajar.sh <crudos>` los baja (los commits, fijados en bajar.sh). No se suben al repo: pesan y TGSC no lo deja.
# <shrpa>: un checkout de SHRPA (solo se lee): data/id-map.csv y data/products/ dan el MAT- de cada material;
# sources/shops/ (las páginas de tienda) y sources/app/ (tus lecturas en tira de la app). Opcional.
# <pc>: lo que hay que bajar desde el PC (403 desde la nube); ver informe.md, «Lo que falta por bajar». Opcional.
#
# Escribe en migracion-v3/maestra/:
#   sources.csv, fields.csv, subjects.csv, matches.csv     las tablas que recogen (se suben al repo)
#   claims.csv                                           las afirmaciones (no se suben: llevan textos que no se redistribuyen)
#   maestra.csv, informe.md                              vistas (se suben); maestra.csv tiene las columnas de siempre: SHRPA la lee
#   afirmaciones.csv, maestra.sqlite                     vistas para pruebas/ y para consultar (no se suben)
import argparse, ast, collections, csv, hashlib, json, math, os, re, sqlite3, statistics, subprocess, sys, uuid

csv.field_size_limit(10**9)
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('--crudos', required=True)
ap.add_argument('--lab', required=True)
ap.add_argument('--shrpa', default='')
ap.add_argument('--pc', default='')
ap.add_argument('--salida', default=HERE)
A = ap.parse_args()
P = os.path.join(A.crudos, 'pyrfume-data') + '/'
OUT = A.salida
SH = A.shrpa if A.shrpa and os.path.isdir(A.shrpa) else ''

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
def commit(path):
    try:
        r = subprocess.run(['git', '-C', path, 'rev-parse', '--short=7', 'HEAD'], capture_output=True, text=True)
        return r.stdout.strip() if r.returncode == 0 else ''
    except Exception:
        return ''
LABC = commit(A.lab); SHC = commit(SH) if SH else ''

# ---------------------------------------------------------------- fuentes (sources.csv)
# kind: dataset · casa · tienda · literatura · tú · cálculo. supplier: el SUP- de SHRPA si es una casa o una tienda.
# uso: producto / personal (V3-116). derivada_de: una copia no suma voto. read_on: cuándo se leyó (o la versión, si es un volcado).
CASA_LIC = {
    'givaudan': 'Givaudan: «© Givaudan 2026» (sin términos en la ficha)',
    'dsm-firmenich': 'dsm-firmenich: «© 2026 dsm-firmenich. All rights reserved.»',
    'symrise': 'Symrise: no lo dice («Symrise makes no warranties … as to the accuracy or appropriateness of this data»)',
    'kao': 'Kao: «Copyright © Kao Corporation. All rights reserved.»',
    'bedoukian': 'Bedoukian: «You may access, copy, download and print the material contained on the Site for your personal and non-commercial use»'}
SF = ['id', 'nombre', 'kind', 'supplier', 'version', 'read_on', 'url', 'licencia', 'uso', 'derivada_de']
SOURCES = [dict(zip(SF, x)) for x in [
 ('app', 'La app: lo común de v3/datos/ (cada cifra con su fuente)', 'dataset', '', 'la rama de este repo', '', 'https://github.com/smortenax/perfumeria-app/tree/main/v3/datos', 'No es un dataset: cada valor cita su fuente en su columna *_source', 'personal', 'según la cita de cada valor (TGSC, PerfuMate, Fraterworks…): vota como su fuente de origen'),
 ('laboratorio', 'Tu laboratorio: perfumeria-lab, biblioteca/materiales.sqlite', 'tú', '', 'perfumeria-lab@' + LABC if LABC else '', '', 'https://github.com/smortenax/perfumeria-lab/tree/master/biblioteca', 'Tuyo', 'personal', 'TGSC (cuando la ficha cita TG en sus fuentes: horas, fuerza, física)'),
 ('tiras', 'Tus lecturas en tira: laboratorio (user_evaluations, user_material_axes y las fichas de cata de diario/) y la app (lab_evaluations, lab_axes, copiadas en SHRPA/sources/app/)', 'tú', '', ' · '.join(x for x in ['perfumeria-lab@' + LABC if LABC else '', 'SHRPA@' + SHC if SHC else ''] if x), '', 'https://github.com/smortenax/perfumeria-lab/tree/master/diario', 'Tuyo', 'personal', ''),
 ('fig', 'IFRA Fragrance Ingredient Glossary (vía Pyrfume, ifra_2019)', 'dataset', '', 'oct. 2019', '', 'https://github.com/pyrfume/pyrfume-data/tree/main/ifra_2019', 'El manifiesto: «Other representatives of IFRA Regular and Supporting Members … may request a copy of the document by visiting ifrafragrance.org/glossary»; sin licencia de reutilización. Pieza 2: © IFRA, cita obligatoria', 'personal', ''),
 ('tgsc', 'The Good Scents Company (vía Pyrfume, goodscents: data_rw_odor, data_rw_opl, opl)', 'dataset', '', 'scrape del 2022-01-17', '2022-01-17', 'https://github.com/pyrfume/pyrfume-data/tree/main/goodscents', 'El manifiesto: «see LICENSE for use restrictions; Pyrfume developers make no claims concerning copyright» (el LICENSE no está en el repo). TGSC: «permission to reproduce is required»', 'personal', ''),
 ('leffingwell', 'Leffingwell (vía Pyrfume, leffingwell)', 'dataset', '', 'Zenodo 4085098', '', 'https://github.com/pyrfume/pyrfume-data/tree/main/leffingwell', 'Pieza 2: CC BY-NC (el manifiesto remite a un LICENSE «according to the terms of John Leffingwell and Google»)', 'personal', ''),
 ('sigma', 'Sigma-Aldrich Flavors & Fragrances 2014 (vía Pyrfume, sigma_2014)', 'dataset', 'SUP-sigma-aldrich', '2014', '', 'https://github.com/pyrfume/pyrfume-data/tree/main/sigma_2014', 'El manifiesto: «[private]» el PDF; no dice licencia', 'personal', ''),
 ('arctander', 'Arctander 1960 (vía Pyrfume, arctander_1960)', 'literatura', '', '1960, digitalizado por el laboratorio Mainland', '', 'https://github.com/pyrfume/pyrfume-data/tree/main/arctander_1960', 'LICENSE: «Creative Commons Attribution-NonCommercial 4.0 International Public License»', 'personal', ''),
 ('dravnieks', 'Dravnieks 1985, Atlas of Odor Character Profiles (vía Pyrfume, dravnieks_1985)', 'literatura', '', '1985', '', 'https://github.com/pyrfume/pyrfume-data/tree/main/dravnieks_1985', 'No lo dice (ASTM DS61)', 'personal', ''),
 ('perfumate', 'PerfuMate (tu scrape, migracion-v3/perfumate/perfumate.sqlite3)', 'dataset', '', 'scrape del 2026-10-20', '2026-10-20', 'https://perfumate.app', 'Scrape de una app comercial; no dice licencia', 'personal', 'TGSC (horas en tira: auditoría v1, P15)'),
 ('pubchem', 'PubChem (CID, peso molecular y SMILES, tal como los guarda Pyrfume en molecules.csv; con --pc, también PUG REST)', 'dataset', '', 'Pyrfume 2025-09', '', 'https://pubchem.ncbi.nlm.nih.gov', 'Dominio público (NCBI)', 'producto', ''),
 ('rdkit', 'Cálculo de la sesión con RDKit sobre el SMILES de PubChem (fórmula y grupos funcionales)', 'cálculo', '', 'RDKit ' + __import__('rdkit').__version__, '', 'https://www.rdkit.org', 'BSD (RDKit); el dato es un cálculo, no una medida', 'producto', 'PubChem (el SMILES)'),
 ('classyfire', 'ClassyFire / ChemOnt (clase química por InChIKey; se baja desde el PC con bajar_pc.py)', 'dataset', '', '', '', 'http://classyfire.wishartlab.com', 'Pieza 2 y tarea del 2026-12-01: CC BY 4.0 (Zenodo 20514155); la web no lo dice en la ficha', 'producto', ''),
 ('opera', 'OPERA / CompTox de la EPA (presión de vapor, ebullición, log Kow), pieza 8 del laboratorio', 'dataset', '', '2026-09-26', '2026-09-26', 'https://comptox.epa.gov/dashboard', 'Dominio público (EPA); OPERA, MIT (pieza 2)', 'producto', ''),
 ('odt_ml', 'odt-prediction-ml (Hvard24): umbrales de olor en agua, Tabla S1 (literatura) y S2 (medidos por los autores)', 'literatura', '', 'commit fd08102, 2026-06-12', '', 'https://github.com/Hvard24/odt-prediction-ml', 'LICENSE: «MIT License … Copyright (c) 2026 Hvard24»', 'producto', ''),
 ('metabolites2025', 'Li et al. 2025, Metabolites 15(11):747: umbrales de olor (threshold_data.csv del repositorio de los autores)', 'literatura', '', 'commit 14aae1a, 2025-11-14', '', 'https://github.com/yuanhonglun/odor_prediction_models', 'El artículo: «open access … Creative Common CC BY license» (MDPI); el repositorio no tiene LICENSE (su README: «Choose a permissive license (MIT/Apache-2.0)»)', 'personal', 'Compilación de la literatura en parte común con odt-prediction-ml (S1): las cifras que coinciden al 5 % cuentan una vez'),
 ('zarzo2013', 'Zarzo 2013, «What is a Fresh Scent in Perfumery? Perceptual Freshness is Correlated with Substantivity», Sensors 13(1):463, tabla 3 (44 naturales: CS de Poucher, SI, SGS, EI de Appell, frescor)', 'literatura', '', '2013', '2026-12-03', 'https://doi.org/10.3390/s130100463', 'El artículo: CC BY (MDPI, open access)', 'producto', 'Poucher (CS), TGSC (SGS) y Appell (EI): el artículo los recopila; SGS vota como TGSC'),
 ('takasago', 'Takasago, Compendium 2022 (fichas de sus moléculas)', 'casa', '', '2022', '2026-12-03', 'https://www.takasago.com/themes/custom/takasago/pdf/Compendium%202022.pdf', '«© 2022 Takasago»; «All contents are under exclusive Takasago copyrights.»; «The typical use level is suggested as an aid to the perfumers and has no regulatory significance.»', 'personal', ''),
 ('givaudan', 'Givaudan: fichas de sus moléculas (lectura web)', 'casa', 'SUP-givaudan', '', '2026-12-03', 'https://www.givaudan.com/fragrance-beauty/fragrance-ingredients-business/fragrance-molecules', CASA_LIC['givaudan'], 'personal', ''),
 ('dsm-firmenich', 'dsm-firmenich: fichas de sus moléculas (lectura web)', 'casa', 'SUP-firmenich', '', '2026-12-03', 'https://studio.dsm-firmenich.com', CASA_LIC['dsm-firmenich'], 'personal', ''),
 ('symrise', 'Symrise: fichas de sus moléculas (lectura web)', 'casa', 'SUP-symrise', '', '2026-12-03', 'https://www.symrise.com', CASA_LIC['symrise'], 'personal', ''),
 ('kao', 'Kao: fichas de sus moléculas (lectura web)', 'casa', 'SUP-kao', '', '2026-12-03', 'https://chemical.kao.com', CASA_LIC['kao'], 'personal', ''),
 ('bedoukian', 'Bedoukian: fichas de sus moléculas (lectura web)', 'casa', 'SUP-bedoukian', '', '2026-12-03', 'https://bedoukian.com', CASA_LIC['bedoukian'], 'personal', ''),
 ('rifm', 'RIFM, evaluaciones de seguridad (Food Chem. Toxicol.): percentil 95 en perfume fino o en hidroalcohólicos', 'literatura', '', 'según cada artículo', '2026-12-03', 'https://fragrancematerialsafetyresource.elsevier.com', '«© 20xx Elsevier Ltd. All rights reserved.»; en los de 2024: «All rights are reserved, including those for text and data mining, AI training, and similar technologies.»', 'personal', ''),
 ('perfumiarz', 'Perfumiarz: páginas de producto (SHRPA/sources/shops/perfumiarz.csv)', 'tienda', 'SUP-perfumiarz', 'SHRPA@' + SHC if SHC else '', '', 'https://perfumiarz.com', 'No lo dice', 'personal', ''),
 ('maese-lab', 'Maese Lab: páginas de producto (SHRPA/sources/shops/maese-lab.csv)', 'tienda', 'SUP-maese-lab', 'SHRPA@' + SHC if SHC else '', '', 'https://maeselab.com', 'No lo dice', 'personal', ''),
 ('olfatorium', 'Olfatorium: páginas de venta suelta (SHRPA/sources/shops/olfatorium-single.csv; la del kit no describe cada material y no se lee)', 'tienda', 'SUP-olfatorium', 'SHRPA@' + SHC if SHC else '', '', 'https://olfatorium.com', 'No lo dice', 'personal', ''),
 ('harrison-joseph', 'Harrison Joseph: páginas de producto (SHRPA/sources/shops/harrison-joseph.csv)', 'tienda', 'SUP-harrison-joseph', 'SHRPA@' + SHC if SHC else '', '', 'https://www.harrisonjoseph.co.uk', 'No lo dice', 'personal', ''),
]]
FUENTE = {f['id']: f for f in SOURCES}
HOST2CASA = {'www.givaudan.com': 'givaudan', 'studio.dsm-firmenich.com': 'dsm-firmenich', 'www.symrise.com': 'symrise', 'chemical.kao.com': 'kao', 'bedoukian.com': 'bedoukian'}

# ---------------------------------------------------------------- vocabulario de campos (fields.csv)
# campo interno (el de la hoja de siempre, o el inglés si es nuevo) -> field en inglés, unidad del `value`, capa de SHRPA, qué es.
# Capas: material (identidad, S-17), product (lo que vende un proveedor, S-18), regulation, perfil (olor y física elegidos:
# dónde vivirán en SHRPA está sin decidir, opciones A, B y C de la auditoría), relations, user (tus lecturas), sheet (solo la hoja).
PERFIL = 'perfil (sin decidir: A, B o C)'
FIELDS = [
 # campo, field, unit, shrpa_layer, nota
 ('nombre', 'name', 'text', 'material', 'nombre del sujeto en la fuente (aliases)'),
 ('sinonimo', 'synonym', 'text', 'material', 'aliases'),
 ('cas', 'cas', 'CAS', 'material', 'CAS como dato, no como clave (S-17)'),
 ('tipo', 'kind', 'molecule · natural · composition', 'material', ''),
 ('casa', 'house', 'text', 'material', 'casa de una molécula o base'),
 ('inci', 'inci', 'text', 'material', ''),
 ('species', 'species', 'text', 'material', 'clave de un natural (S-17)'),
 ('part', 'part', 'text', 'material', 'clave de un natural (S-17)'),
 ('process', 'process', 'text', 'material', 'clave de un natural (S-17)'),
 ('chemotype', 'chemotype', 'text', 'material', 'clave de un natural (S-17)'),
 ('geographic_origin', 'geographic_origin', 'text', 'product', 'país o región'),
 ('form', 'form', 'text', 'material', 'aceite esencial, absoluto, resinoide…'),
 ('code', 'code', 'text', 'material', 'código comercial de una base'),
 ('odor_target', 'odor_target', 'text', 'material', 'qué quiere oler una composición'),
 ('synthesis', 'synthesis', 'synthetic · natural · semisynthetic', 'material', ''),
 ('isomers', 'isomers', 'text', 'material', 'la forma isomérica (Hedione y Hedione HC, V3-70)'),
 ('pubchem_cid', 'pubchem_cid', 'CID', 'material', ''),
 ('smiles', 'smiles', 'SMILES', 'material', ''),
 ('is_solvent', 'is_solvent', 'true · false', 'sheet', 'marca de la app: si es un disolvente'),
 ('abreviatura', 'abbreviation', 'text', 'sheet', 'abreviatura de la app'),
 ('familia', 'family_app', 'familia de la app (10, V3-76)', PERFIL, ''),
 ('familia_texto', 'family_text', 'text', PERFIL, 'familia en texto libre (laboratorio)'),
 ('familia_perfumate', 'family_perfumate', 'familia de PerfuMate', PERFIL, 'con su % en la unidad de la fuente'),
 ('fig_primario', 'fig_primary', 'descriptor primario del FIG (27)', PERFIL, ''),
 ('fig_secundario', 'fig_secondary', 'descriptor del FIG', PERFIL, ''),
 ('fig_detalle', 'fig_detail', 'text', PERFIL, 'family_detail de la app'),
 ('facetas', 'facets', 'text', PERFIL, ''),
 ('descriptor', 'odor_descriptor', 'palabra de la fuente', PERFIL, 'sin traducir (V3-82)'),
 ('descriptor_dravnieks', 'dravnieks_profile', 'aplicabilidad 0-100', PERFIL, 'los 5 primeros'),
 ('descripcion', 'odor_description', 'text', PERFIL, ''),
 ('fuerza_palabra', 'strength_word', 'palabra (escala TGSC)', PERFIL, ''),
 ('fuerza_palabra_lab', 'strength_word_lab', 'bajo · medio · alto · muy alto', PERFIL, ''),
 ('strength_score', 'strength_score', 'puntos sobre 10 (la tienda)', PERFIL, 'SCENT STRENGTH de Perfumiarz'),
 ('impacto', 'impact', 'impacto 1-10 (PerfuMate)', PERFIL, ''),
 ('tier', 'tier', 'top · heart · base…', PERFIL, ''),
 ('evolution', 'evolution', 'intensidad 0-3 en 5 tramos', PERFIL, ''),
 ('diffusion', 'diffusion', 'text', PERFIL, ''),
 ('blend_effect', 'blend_effect', 'text', PERFIL, ''),
 ('role', 'role', 'text', PERFIL, ''),
 ('horas_tira', 'tenacity_blotter', 'h', PERFIL, 'horas en tira; value vacío si la fuente no da una cifra'),
 ('sustantividad_zarzo:CS', 'substantivity_cs_poucher', 'CS 1-100', PERFIL, 'Zarzo 2013, tabla 3'),
 ('sustantividad_zarzo:SI', 'substantivity_si_zarzo', 'SI 0-100', PERFIL, 'Zarzo 2013, tabla 3'),
 ('sustantividad_zarzo:SGS', 'tenacity_blotter_tgsc_via_zarzo', 'h', PERFIL, 'la columna SGS de Zarzo son horas de TGSC'),
 ('sustantividad_zarzo:EI', 'evaporation_index_appell', 'EI', PERFIL, 'Zarzo 2013, tabla 3'),
 ('frescor_zarzo', 'freshness_zarzo', 'Sfresh', PERFIL, ''),
 ('umbral', 'odor_threshold', 'mg/L', PERFIL, 'en agua'),
 ('umbral_medio_no_dicho', 'odor_threshold_medium_unstated', 'mg/L', PERFIL, 'el medio no se dice'),
 ('umbral_texto', 'odor_threshold_text', 'text', PERFIL, 'cada uno con su unidad'),
 ('uso', 'use_level', 'fracción 0-1', PERFIL, 'en value_min, value_typical y value_max'),
 ('uso_p95', 'use_p95', 'fracción 0-1', 'regulation', 'percentil 95 del RIFM'),
 ('dilucion_recomendada', 'recommended_dilution', 'text', PERFIL, ''),
 ('peso_molecular', 'molecular_weight', 'g/mol', PERFIL, ''),
 ('formula', 'formula', 'fórmula', PERFIL, ''),
 ('densidad', 'density', 'g/mL', PERFIL, 'la temperatura, en temperature_c si la fuente la da'),
 ('presion_vapor_texto', 'vapor_pressure_text', 'text', PERFIL, ''),
 ('presion_vapor', 'vapor_pressure', 'mmHg', PERFIL, 'a temperature_c'),
 ('ebullicion', 'boiling_point', '°C', PERFIL, ''),
 ('logp', 'logp', 'log', PERFIL, 'log Kow de OPERA o XlogP3-AA de PubChem (vía TGSC): ver unidad_base'),
 ('xlogp3', 'xlogp3', 'log', PERFIL, ''),
 ('categoria_quimica', 'chemical_class', 'text', PERFIL, ''),
 ('physical_state', 'physical_state', 'text', PERFIL, ''),
 ('appearance', 'appearance', 'text', PERFIL, ''),
 ('stains', 'stains', 'text', PERFIL, ''),
 ('solubility', 'solubility', 'text', PERFIL, ''),
 ('melting_point', 'melting_point', '°C', PERFIL, ''),
 ('stability', 'stability', 'text', PERFIL, ''),
 ('incompatibilities', 'incompatibilities', 'text', PERFIL, ''),
 ('handling', 'handling', 'text', PERFIL, ''),
 ('cost', 'cost', 'text', 'product', ''),
 ('purity_text', 'purity_text', 'text', 'product', 'la pureza tal como la dice la tienda'),
 ('dilution_text', 'dilution_text', 'text', 'product', 'la dilución tal como la dice la tienda'),
 ('maker', 'maker', 'text', 'product', 'el fabricante que nombra la tienda'),
 ('sizes', 'sizes', 'text', 'product', 'tamaños a la venta'),
 ('shop_sheet', 'shop_sheet_other', 'text', 'product', 'otra línea de la ficha de la tienda: «clave: valor»'),
 ('component', 'component', 'fracción 0-1', 'product', 'lo que la fuente dice que lleva; nombre o CAS en value'),
 ('combines', 'combines_with', 'text', 'relations', 'nombre o id del otro material'),
 ('clashes', 'clashes_with', 'text', 'relations', ''),
 ('substitute', 'substitute_for', 'text', 'relations', ''),
 ('reference', 'reference_perfume', 'text', 'relations', 'perfume · casa'),
 ('confidence', 'confidence', 'text', 'sheet', 'confianza de la app o del laboratorio en su ficha'),
 ('disputed_fields', 'disputed_fields', 'lista JSON', 'sheet', 'campos que la app ya tenía en duda'),
 ('user_status', 'user_status', 'text', 'user', 'sin catar, catado…'),
 ('smelling_tip', 'smelling_tip', 'text', 'user', ''),
 ('user_reading', 'user_reading', 'text', 'user', 'tu lectura, tal cual'),
 ('user_axis', 'user_axis', 'text', 'user', ''),
 ('tasting_sheet', 'tasting_sheet', 'markdown', 'user', 'la ficha de cata entera'),
]
FIELD = {f[0]: f for f in FIELDS}
FIELD_EN = {f[1]: f for f in FIELDS}  # un campo nuevo puede ir ya en inglés (odor_description de una tienda: no cuenta en la vista)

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
lab2sheet = {}
for lid, l in sorted(lab.items()):
    if lid in lab2app:
        m = M[lab2app[lid]]
    else:
        m = M.setdefault('lab:' + lid, dict(id='lab:' + lid, nombre=l['name'], tipo=l['kind'], cas=[], casa=l['house'] or '', lab=[], app=None))
    m['lab'].append(lid); lab2sheet[lid] = m['id']
    for c in cas_list(l['cas']):
        if c not in m['cas']: m['cas'].append(c)
by_cas = collections.defaultdict(set)
for k, m in M.items():
    for c in m['cas']: by_cas[c].add(k)
def each_cas(c):
    return sorted(by_cas.get(c, ()))

# SHRPA (si se da): MAT- de cada fila de la hoja, y el material de cada producto
SHRPA_OF = collections.defaultdict(set)   # id de la hoja -> {MAT-/DIL-…}
SHEET_OF = collections.defaultdict(set)   # MAT- -> {id de la hoja}
PRD2MAT = {}
if SH:
    for r in rd(os.path.join(SH, 'data/id-map.csv')):
        for k in ([r['app_id']] if r['app_id'] in M else []) + ([lab2sheet[r['lab_id']]] if r['lab_id'] in lab2sheet else []):
            SHRPA_OF[k].add(r['shrpa_id']); SHEET_OF[r['shrpa_id']].add(k)
    pdir = os.path.join(SH, 'data/products')
    for f in sorted(os.listdir(pdir)):
        mm = re.search(r'^material:\s*"\[\[([^\]]+)\]\]"', open(os.path.join(pdir, f), encoding='utf-8').read(), re.M)
        if mm: PRD2MAT[f[:-3]] = mm.group(1)

# ---------------------------------------------------------------- sujetos, asignaciones y afirmaciones
# Un sujeto es lo que la fuente describe, con sus palabras y su id (TGSC rw1234, la URL de la ficha…). Se asigna a un
# material en matches: por CAS, nombre, SMILES o id. En los naturales (y si el CAS está en más de un material) el CAS
# solo da un candidato, no una asignación. Solo se guardan los sujetos que casan con algún material de la hoja o de SHRPA.
SUBJ = collections.OrderedDict()
MATCH = collections.OrderedDict()   # (subject_key, sheet_id o MAT-) -> dict
VISTA_CUENTA_CANDIDATOS = True      # el usuario, 2026-12-10, en la tarjeta: «Lo cuenta, como hoy»
def subject(src, key, name='', cas='', form='', level='material', fraction='', diluent='', url=''):
    sk = '%s:%s' % (src, key)
    if sk not in SUBJ:
        SUBJ[sk] = collections.OrderedDict(subject_key=sk, source_id=src, subject_id=key, name_in_source=short(name, 200), cas_in_source=cas or '',
                                           form_in_source=short(form, 200), subject_level=level, concentration_fraction=fmt(fraction) if fraction != '' else '',
                                           diluent=diluent, url=url)
    return sk
def match(sk, k, by, status=None, note='', shrpa=''):
    """k: id de la hoja (o '' si el material solo está en SHRPA, con shrpa=MAT-)."""
    if status is None:
        status = 'asignado'
        if by.startswith('CAS'):
            c = by.split()[1]
            if M[k]['tipo'] == 'natural': status, note = 'candidato', 'natural: el CAS cubre aceite, absoluto, tintura… (S-17)'
            elif len(by_cas.get(c, ())) > 1: status, note = 'candidato', 'el CAS está en más de un material de la hoja'
    key = (sk, k or shrpa)
    m = MATCH.get(key)
    if m is None:
        MATCH[key] = m = dict(subject_key=sk, sheet_id=k, shrpa=shrpa, vias=[], status=status, note=note)
    if by not in m['vias']: m['vias'].append(by)
    if status == 'asignado' and m['status'] != 'asignado': m['status'], m['note'] = status, note
    return m
def subj_cas(src, key, cases, **kw):
    """Un sujeto que casa por CAS: None si ningún material de la hoja tiene ese CAS."""
    cases = [c for c in cases if c]
    if not any(each_cas(c) for c in cases): return None
    sk = subject(src, key, cas=' '.join(cases), **kw)
    for c in cases:
        for k in each_cas(c): match(sk, k, 'CAS ' + c)
    return sk
def subj_mat(src, key, k, by, status='asignado', note='', **kw):
    sk = subject(src, key, **kw)
    match(sk, k, by, status, note)
    return sk

CLAIMS = []
def claim(sk, campo, valor, unidad, fuente, cita, url, origen=None, nota='', orig=None, **cond):
    """valor/unidad: lo de la hoja de siempre (la vista). orig: el valor tal como lo da la fuente, si la hoja lo cambió de forma.
    cond: columnas de condición (basis, concentration_fraction, diluent, medium, temperature_c, estimated, value_min…)."""
    if sk is None: return
    if valor is None or (isinstance(valor, str) and not valor.strip()): return  # un vacío no se escribe
    v = fmt(valor) if not isinstance(valor, str) else valor.strip()
    CLAIMS.append(dict(subject_key=sk, campo=campo, valor=v, unidad_base=unidad, fuente=fuente, origen=origen or fuente, cita=short(cita, 400),
                       url=url, nota=nota, orig=orig, cond=cond))

# --- la app (v3/datos): cada valor vota como la fuente que cita
def origin_of(s):
    t = (s or '').lower()
    if 'thegoodscents' in t or re.match(r'\W*(web: )?tgsc', t) or 'tgsc' in t[:40]: return 'tgsc'
    if 'perfumate' in t[:40]: return 'perfumate'
    if t.startswith('lab:') and 'web' not in t[:10]: return '=laboratorio'  # copia de tu laboratorio: vota como lo que vota allí (se resuelve abajo)
    m = re.match(r'\W*(?:web: |lab: |appearance: )?([A-Za-zÀ-ÿ\' .&-]{2,30}?)[,:(]', s or '')
    return 'app:' + (m.group(1).strip().lower() if m else 'sin fuente')
APPURL = 'https://github.com/smortenax/perfumeria-app/blob/main/v3/datos/materials.csv'

# --- de qué tanda sale cada valor de lo común (punto 8 de la auditoría): una copia no vota dos veces.
# Lo común salió por tandas (migracion-v3/tandas/). Para cada valor, la tanda que lo dejó como está; si esa tanda saca
# todo de una sola fuente, el valor vota como esa fuente. Si no (las tandas de altas leen varias páginas), vota como la
# fuente que cita su columna *_source, como hasta ahora.
TANDAS = os.path.join(REPO, 'migracion-v3/tandas')
TANDA_ORIGEN = {
    '7-materiales': '=laboratorio',    # su informe: copia de `materials` del laboratorio, traducida a la v3
    '43-impacto': 'perfumate',          # su informe: «Cada común gana el impacto que le da PerfuMate, tal cual»
    '44-impacto-elegido': 'perfumate',  # su informe: el impacto de PerfuMate de los seis con varias entradas
    '63-tgsc-pyrfume': 'tgsc',          # su informe: los descriptores de TGSC que publica Pyrfume
}
TRADUCCION = {'36-ingles'}  # solo tradujo el texto: el valor viene de la tanda anterior que lo puso
PCOLS = ['tenacity_hours', 'strength', 'impact', 'threshold', 'recommended_dilution', 'molecular_weight', 'formula', 'density', 'vapor_pressure']
def tandas():
    return sorted([d for d in os.listdir(TANDAS) if os.path.isdir(os.path.join(TANDAS, d)) and re.match(r'^\d+-', d)], key=lambda d: int(d.split('-')[0]))
HIST = collections.defaultdict(list)   # (id, columna) -> [(tanda, valor)] cada vez que cambia
ROWT = {}                              # (tabla, id de fila) -> la primera tanda que la trae
for t in tandas():
    pm = os.path.join(TANDAS, t, 'materials.csv')
    if os.path.exists(pm):
        for r in rd(pm):
            if r.get('id') not in app: continue
            for c in PCOLS:
                if c in r:
                    h = HIST[(r['id'], c)]
                    if not h or h[-1][1] != r[c]: h.append((t, r[c]))
    for tb in ('material_doses', 'material_descriptors', 'material_relations', 'material_references', 'material_components'):
        pt = os.path.join(TANDAS, t, tb + '.csv')
        if os.path.exists(pt):
            for r in rd(pt): ROWT.setdefault((tb, r.get('id')), t)
def tanda_of(k, col):
    h = HIST.get((k, col), [])
    if not h or h[-1][1] != app[k][col]: return ''
    i = len(h) - 1
    while i > 0 and h[i][0] in TRADUCCION: i -= 1
    return h[i][0]
def ao(t, text):
    """(origen, tanda): el de la tanda si saca todo de una fuente; si no, el de la cita."""
    return (TANDA_ORIGEN.get(t) or origin_of(text)), t
APP_SK = {}
for k, m in M.items():
    r = m['app']
    if not r: continue
    sk = APP_SK[k] = subj_mat('app', k, k, 'id (es su fila)', name=r['name'], cas=r['cas'], form=r['form'], url=APPURL)
    claim(sk, 'nombre', r['name'], 'nombre', 'app', 'name', APPURL)
    for c in cas_list(r['cas']): claim(sk, 'cas', c, 'CAS', 'app', 'cas', APPURL)
    for c in cas_list(r['other_cas']): claim(sk, 'cas', c, 'CAS (otro)', 'app', 'other_cas', APPURL)
    for a in json.loads(r['aliases'] or '[]'): claim(sk, 'sinonimo', a, 'nombre', 'app', 'aliases', APPURL)
    claim(sk, 'tipo', r['kind'], 'molecule / natural / composition', 'app', 'kind', APPURL)
    claim(sk, 'casa', r['house'], 'casa', 'app', 'house', APPURL)
    claim(sk, 'familia', r['family'], 'familia de la app (10, V3-76)', 'app', 'family (tanda 71 y anteriores)', APPURL)
    claim(sk, 'abreviatura', r['abbreviation'], 'abreviatura', 'app', r['abbreviation_origin'] or 'abbreviation', APPURL)
    claim(sk, 'fig_detalle', r['family_detail'], 'texto', 'app', 'family_detail', APPURL)
    if num(r['tenacity_hours']) is not None:
        o, t = ao(tanda_of(k, 'tenacity_hours'), r['tenacity_source'])
        claim(sk, 'horas_tira', num(r['tenacity_hours']), 'horas en tira (según su fuente)', 'app', r['tenacity_source'], APPURL, origen=o, medium='blotter', batch=t)
    o, t = ao(tanda_of(k, 'strength'), r['strength_source'])
    claim(sk, 'fuerza_palabra', r['strength'], 'palabra (escala TGSC)', 'app', r['strength_source'], APPURL, origen=o, batch=t)
    o, t = ao(tanda_of(k, 'impact'), r['impact_source'])
    claim(sk, 'impacto', r['impact'], 'impacto 1-10 (PerfuMate)', 'app', r['impact_source'], APPURL, origen=o, batch=t)
    o, t = ao(tanda_of(k, 'threshold'), r['threshold'])
    claim(sk, 'umbral_texto', r['threshold'], 'texto (cada uno con su unidad)', 'app', r['threshold'], APPURL, origen=o, batch=t)
    o, t = ao(tanda_of(k, 'recommended_dilution'), r['recommended_dilution'])
    claim(sk, 'dilucion_recomendada', r['recommended_dilution'], 'texto', 'app', r['recommended_dilution'], APPURL, origen=o, batch=t)
    ps = r['physical_sources']
    def po(col):
        t = tanda_of(k, col)
        return (TANDA_ORIGEN.get(t) or (origin_of(ps) if not ps.startswith('repo') else 'app:repo')), t
    o, t = po('molecular_weight'); claim(sk, 'peso_molecular', num(r['molecular_weight']), 'g/mol', 'app', ps, APPURL, origen=o, batch=t)
    o, t = po('formula'); claim(sk, 'formula', re.sub(r'\s+', '', r['formula']), 'fórmula', 'app', ps, APPURL, origen=o, batch=t)
    o, t = po('density'); claim(sk, 'densidad', num(r['density']), 'g/ml (temperatura no dicha)', 'app', ps, APPURL, origen=o, batch=t)
    o, t = po('vapor_pressure'); claim(sk, 'presion_vapor_texto', r['vapor_pressure'], 'texto (cada uno con su unidad)', 'app', ps, APPURL, origen=o, batch=t)
    # lo que la hoja no leía hasta el 2026-12-10 (auditoría: «Datos que ya tienes y la hoja no recoge»)
    for col, campo in [('species', 'species'), ('part', 'part'), ('process', 'process'), ('chemotype', 'chemotype'), ('inci', 'inci'), ('origin', 'geographic_origin'),
                       ('form', 'form'), ('code', 'code'), ('odor_target', 'odor_target'), ('synthesis', 'synthesis'), ('isomers', 'isomers'), ('facets', 'facetas'),
                       ('tier', 'tier'), ('diffusion', 'diffusion'), ('blend_effect', 'blend_effect'), ('role', 'role'), ('cost', 'cost'), ('handling', 'handling'),
                       ('physical_state', 'physical_state'), ('appearance', 'appearance'), ('stains', 'stains'), ('solubility', 'solubility'),
                       ('melting_point_c', 'melting_point'), ('stability', 'stability'), ('incompatibilities', 'incompatibilities'), ('solvent', 'is_solvent'),
                       ('confidence', 'confidence'), ('disputed_fields', 'disputed_fields')]:
        if col in ('disputed_fields',) and r[col].strip() in ('', '[]'): continue
        claim(sk, campo, r[col], col, 'app', col, APPURL, origen=origin_of(r[col]) if campo not in ('is_solvent', 'confidence', 'disputed_fields', 'melting_point') else 'app')
    ev = [r['evolution_to_15m'], r['evolution_to_2h'], r['evolution_to_8h'], r['evolution_to_24h'], r['evolution_beyond_24h']]
    if any(x.strip() for x in ev): claim(sk, 'evolution', '·'.join(x or '—' for x in ev), 'evolution_to_15m … evolution_beyond_24h', 'app', 'evolution_*', APPURL)
for r in rd(os.path.join(REPO, 'v3/datos/material_descriptors.csv')):
    if r['material_id'] in APP_SK and not r['owner_id']:
        o, t = ao(ROWT.get(('material_descriptors', r['id']), ''), r['text'])
        claim(APP_SK[r['material_id']], 'descripcion', r['text'], 'texto', 'app', r['text'], APPURL.replace('materials.csv', 'material_descriptors.csv'), origen=o, batch=t)
BASES = {'concentrate': '% en concentrado', 'finished_product': '% en producto terminado', 'undeclared': '% (base sin declarar)'}
for r in rd(os.path.join(REPO, 'v3/datos/material_doses.csv')):
    if r['material_id'] in APP_SK and not r['owner_id']:
        claim(APP_SK[r['material_id']], 'uso', 'min %s · típico %s · máx %s' % tuple(fmt(num(r[x]) * 100) if num(r[x]) is not None else '—' for x in ('min', 'typical', 'max')),
              BASES.get(r['basis'], r['basis']), 'app', r['notes'] or r['source'], APPURL.replace('materials.csv', 'material_doses.csv'),
              origen=ao(ROWT.get(('material_doses', r['id']), ''), r['source'] or r['notes'])[0], batch=ROWT.get(('material_doses', r['id']), ''),
              orig='min %s · typical %s · max %s (fracción)' % tuple(r[x] or '—' for x in ('min', 'typical', 'max')),
              value_min=num(r['min']), value_typical=num(r['typical']), value_max=num(r['max']))
for r in rd(os.path.join(REPO, 'v3/datos/material_relations.csv')):
    if r['material_id'] in APP_SK and not r['owner_id']:
        other = (app[r['other_id']]['name'] + ' (' + r['other_id'] + ')') if r['other_id'] in app else (r['other_id'] or r['other_text'])
        claim(APP_SK[r['material_id']], r['kind'], other, 'otro material', 'app', '%s; fuentes: %s' % (r['note'], r['sources']), APPURL.replace('materials.csv', 'material_relations.csv'), origen=origin_of(r['note']), batch=ROWT.get(('material_relations', r['id']), ''))
for r in rd(os.path.join(REPO, 'v3/datos/material_references.csv')):
    if r['material_id'] in APP_SK and not r['owner_id']:
        claim(APP_SK[r['material_id']], 'reference', '%s · %s' % (r['perfume'], r['house']) if r['house'] else r['perfume'], 'perfume · casa', 'app', '%s; fuentes: %s' % (r['note'], r['sources']),
              APPURL.replace('materials.csv', 'material_references.csv'), origen=origin_of(r['note']), batch=ROWT.get(('material_references', r['id']), ''))
for r in rd(os.path.join(REPO, 'v3/datos/material_components.csv')):
    if r['material_id'] in APP_SK:
        nm = r['component_name'] or (app[r['component_id']]['name'] if r['component_id'] in app else r['component_id'])
        val = nm + (' (CAS %s)' % r['component_cas'] if r['component_cas'] else '')
        claim(APP_SK[r['material_id']], 'component', val, '%s, autoridad %s' % (r['amount_kind'], r['authority']), 'app', r['source'], APPURL.replace('materials.csv', 'material_components.csv'),
              origen=origin_of(r['source']), orig='%s: value %s, min %s, max %s (fracción)' % (val, r['value'] or '—', r['min'] or '—', r['max'] or '—'),
              value_min=num(r['min']), value_typical=num(r['value']), value_max=num(r['max']), amount_kind=r['amount_kind'], batch=ROWT.get(('material_components', r['id']), ''))

# --- tu laboratorio
LABURL = 'https://github.com/smortenax/perfumeria-lab/blob/master/biblioteca/materiales.sqlite'
LAB_SK = {}
for k, m in M.items():
    for lid in m['lab']:
        l = lab[lid]; tg = 'TG' in (l['sources'] or '').split()
        o = 'tgsc' if tg else 'laboratorio'
        sk = LAB_SK[lid] = subj_mat('laboratorio', lid, k, 'tanda 8 (tu versión → su común)' if lid in lab2app else 'id (fila propia)', name=l['name'], cas=l['cas'] or '', form=l['form'] or '', url=LABURL)
        claim(sk, 'nombre', l['name'], 'nombre', 'laboratorio', lid, LABURL)
        for c in cas_list(l['cas']): claim(sk, 'cas', c, 'CAS', 'laboratorio', lid + ': cas', LABURL)
        for (s,) in LABDB.execute('select name from material_synonyms where material_id=? order by name', (lid,)): claim(sk, 'sinonimo', s, 'nombre', 'laboratorio', lid, LABURL)
        claim(sk, 'tipo', l['kind'], 'molecule / natural / composition', 'laboratorio', lid, LABURL)
        claim(sk, 'casa', l['house'], 'casa', 'laboratorio', lid, LABURL)
        claim(sk, 'familia_texto', l['family'], 'texto libre del laboratorio', 'laboratorio', l['family'], LABURL)
        claim(sk, 'facetas', l['facets'], 'texto', 'laboratorio', l['facets'], LABURL)
        if l['tenacity_h'] is not None: claim(sk, 'horas_tira', float(l['tenacity_h']), 'horas en tira, material puro (escala TGSC)', 'laboratorio', '%s: tenacity_h; fuentes de la ficha: %s' % (lid, l['sources']), LABURL, origen=o, medium='blotter', concentration_fraction=1)
        claim(sk, 'fuerza_palabra_lab', l['strength'], 'palabra del laboratorio (bajo · medio · alto · muy alto, escala TGSC)', 'laboratorio', '%s; fuentes de la ficha: %s' % (l['strength'] or '', l['sources']), LABURL, origen=o)
        claim(sk, 'umbral_texto', l['threshold'], 'texto (cada uno con su unidad)', 'laboratorio', l['threshold'], LABURL)
        claim(sk, 'dilucion_recomendada', l['recommended_dilution'], 'texto', 'laboratorio', l['recommended_dilution'], LABURL)
        for d in LABDB.execute('select * from material_dosages where material_id=? order by kind, typical_pct, max_pct', (lid,)):
            claim(sk, 'uso', 'min %s · típico %s · máx %s' % tuple(fmt(d[x]) if d[x] is not None else '—' for x in ('min_pct', 'typical_pct', 'max_pct')),
                  d['basis'] or '% (base sin declarar)', 'laboratorio', '%s (%s): %s' % (d['kind'], d['sources'], d['text']), LABURL,
                  origen='tgsc' if 'TG' in re.split(r'[\s,;]+', d['sources'] or '') else 'laboratorio',
                  value_min=d['min_pct'] / 100 if d['min_pct'] is not None else None, value_typical=d['typical_pct'] / 100 if d['typical_pct'] is not None else None,
                  value_max=d['max_pct'] / 100 if d['max_pct'] is not None else None)
        for (src, text) in LABDB.execute('select source, text from material_descriptors where material_id=? order by source, text', (lid,)):
            claim(sk, 'descripcion', text, 'texto', 'laboratorio', '%s: %s' % (src, text), LABURL, origen='tgsc' if src == 'TG' else ('fig' if src == 'FIG' else 'laboratorio'))
        ph = LABDB.execute('select * from material_physical where material_id=?', (lid,)).fetchone()
        if ph:
            po = 'tgsc' if (tg or 'mmHg @' in (ph['vapor_pressure'] or '')) else 'laboratorio'
            claim(sk, 'peso_molecular', ph['molecular_weight'], 'g/mol', 'laboratorio', '%s: material_physical (%s)' % (lid, ph['sources']), LABURL, origen=po)
            claim(sk, 'formula', re.sub(r'\s+', '', ph['formula'] or ''), 'fórmula', 'laboratorio', '%s: material_physical (%s)' % (lid, ph['sources']), LABURL, origen=po)
            claim(sk, 'densidad', ph['density'], 'g/ml a 20–25 °C', 'laboratorio', '%s: material_physical (%s)' % (lid, ph['sources']), LABURL, origen=po)
            claim(sk, 'presion_vapor_texto', ph['vapor_pressure'], 'texto (cada uno con su unidad)', 'laboratorio', ph['vapor_pressure'], LABURL, origen=po)
            for col, campo in [('state', 'physical_state'), ('color', 'appearance'), ('stains', 'stains'), ('solubility', 'solubility'), ('melting_point_c', 'melting_point'),
                               ('stability', 'stability'), ('incompatibilities', 'incompatibilities')]:
                claim(sk, campo, ph[col], 'material_physical.' + col, 'laboratorio', '%s: material_physical.%s (%s)' % (lid, col, ph['sources']), LABURL, origen=po)
        # lo que la hoja no leía hasta el 2026-12-10
        for col, campo in [('inci', 'inci'), ('code', 'code'), ('form', 'form'), ('synthesis', 'synthesis'), ('isomers', 'isomers'), ('species', 'species'), ('part', 'part'),
                           ('process', 'process'), ('chemotype', 'chemotype'), ('origin', 'geographic_origin'), ('odor_target', 'odor_target'), ('tier', 'tier'),
                           ('evolution', 'evolution'), ('diffusion', 'diffusion'), ('blend_effect', 'blend_effect'), ('role', 'role'), ('cost', 'cost'),
                           ('handling', 'handling'), ('confidence', 'confidence')]:
            claim(sk, campo, l[col], 'materials.' + col, 'laboratorio', '%s: materials.%s; fuentes de la ficha: %s' % (lid, col, l['sources']), LABURL)
        for d in LABDB.execute('select * from material_relations where material_id=? order by kind, other_id, other_text, note', (lid,)):
            other = (lab[d['other_id']]['name'] + ' (' + d['other_id'] + ')') if d['other_id'] in lab else (d['other_id'] or d['other_text'])
            claim(sk, d['kind'], other, 'otro material', 'laboratorio', '%s: %s; fuentes: %s' % (lid, d['note'] or '', d['sources']), LABURL)
        for d in LABDB.execute('select * from material_references where material_id=? order by perfume, house, note', (lid,)):
            claim(sk, 'reference', '%s · %s' % (d['perfume'], d['house']) if d['house'] else d['perfume'], 'perfume · casa', 'laboratorio', '%s: %s; fuentes: %s' % (lid, d['note'] or '', d['sources']), LABURL)
        for d in LABDB.execute('select * from material_components where material_id=? order by component_id, component_name, amount_min_pct', (lid,)):
            nm = d['component_name'] or (lab[d['component_id']]['name'] if d['component_id'] in lab else d['component_id'])
            claim(sk, 'component', nm, d['amount_kind'], 'laboratorio', '%s: material_components (%s)' % (lid, d['sources']), LABURL,
                  orig='%s: %s – %s %%' % (nm, fmt(d['amount_min_pct']) or '—', fmt(d['amount_max_pct']) or '—'),
                  value_min=d['amount_min_pct'] / 100 if d['amount_min_pct'] is not None else None, value_max=d['amount_max_pct'] / 100 if d['amount_max_pct'] is not None else None,
                  amount_kind=d['amount_kind'])

# --- tus lecturas en tira: laboratorio (user_evaluations, user_material_axes, diario/) y app (copiada en SHRPA/sources/app)
DIARIO = 'https://github.com/smortenax/perfumeria-lab/blob/master/'
for d in LABDB.execute('select * from user_evaluations order by material_id, user_id'):
    if d['material_id'] not in lab2sheet: continue
    sk = subj_mat('tiras', 'lab:' + d['material_id'], lab2sheet[d['material_id']], 'id del laboratorio', name=lab[d['material_id']]['name'], url=DIARIO + (d['sheet'] or ''))
    cita = '%s: user_evaluations (%s)' % (d['material_id'], d['sheet'] or 'sin ficha')
    claim(sk, 'user_status', d['status'], 'texto', 'tiras', cita, LABURL)
    claim(sk, 'smelling_tip', d['smelling_tip'], 'texto', 'tiras', cita, LABURL)
    claim(sk, 'user_reading', d['reading'], 'texto', 'tiras', cita, LABURL)
    f = os.path.join(A.lab, d['sheet']) if d['sheet'] else ''
    if f and os.path.isfile(f):
        claim(sk, 'tasting_sheet', open(f, encoding='utf-8').read(), 'markdown', 'tiras', d['sheet'], DIARIO + d['sheet'])
for d in LABDB.execute('select * from user_material_axes order by material_id, axis'):
    if d['material_id'] in lab2sheet:
        sk = subj_mat('tiras', 'lab:' + d['material_id'], lab2sheet[d['material_id']], 'id del laboratorio', name=lab[d['material_id']]['name'])
        claim(sk, 'user_axis', d['axis'], 'eje del laboratorio', 'tiras', '%s: user_material_axes' % d['material_id'], LABURL)
if SH:
    SA = os.path.join(SH, 'sources/app/')
    mine = {r['id']: r for r in rd(SA + 'materials.csv')}
    def app_target(mid, sheet=''):
        """Tu material de la app -> la fila de la hoja: por su based_on_id (el común) o por el material_id del laboratorio de su ficha."""
        b = mine.get(mid, {}).get('based_on_id', '')
        if b in M: return b, 'based_on_id de tu material en la app'
        mm = re.search(r'^material_id:\s*(MAT-[\w-]+)', sheet or '', re.M)
        if mm and mm.group(1) in lab2sheet: return lab2sheet[mm.group(1)], 'material_id de la ficha de cata (%s)' % mm.group(1)
        return None, ''
    SAURL = 'SHRPA/sources/app/'
    for r in sorted(rd(SA + 'lab_evaluations.csv'), key=lambda r: r['id']):
        k, by = app_target(r['material_id'], r['sheet'])
        if not k: continue
        sk = subj_mat('tiras', 'app:' + r['material_id'], k, by, name=mine.get(r['material_id'], {}).get('name', ''))
        cita = 'lab_evaluations %s (actualizado %s)' % (r['id'], r['updated_at'])
        claim(sk, 'user_status', r['status'], 'texto', 'tiras', cita, SAURL + 'lab_evaluations.csv')
        claim(sk, 'smelling_tip', r['smelling_tip'], 'texto', 'tiras', cita, SAURL + 'lab_evaluations.csv')
        claim(sk, 'user_reading', r['reading'], 'texto', 'tiras', cita, SAURL + 'lab_evaluations.csv')
        claim(sk, 'tasting_sheet', r['sheet'], 'markdown', 'tiras', cita, SAURL + 'lab_evaluations.csv')
    for r in sorted(rd(SA + 'lab_axes.csv'), key=lambda r: (r['material_id'], r['axis'])):
        k, by = app_target(r['material_id'])
        if not k: continue
        sk = subj_mat('tiras', 'app:' + r['material_id'], k, by, name=mine.get(r['material_id'], {}).get('name', ''))
        claim(sk, 'user_axis', r['axis'], 'eje de la app', 'tiras', 'lab_axes %s' % r['id'], SAURL + 'lab_axes.csv')

# --- la presión de vapor escrita como texto: solo se lee la cifra si viene en mmHg a 25 °C (misma unidad que OPERA; no se convierte nada)
VPRE = re.compile(r'([0-9]*\.?[0-9]+(?:e-?[0-9]+)?)\s*mmHg\s*@\s*25(?:\.0+)?\s*°?\s*C\.?\s*(\(est\))?', re.I)
for c in [c for c in CLAIMS if c['campo'] == 'presion_vapor_texto']:
    mm = VPRE.search(c['valor'])
    if mm:
        # «0.000220 mmHg @ 25.00 °C. (est)» es como lo escribe TGSC: vota como TGSC, no como otra fuente
        claim(c['subject_key'], 'presion_vapor', num(mm.group(1)), 'mmHg a 25 °C' + (' (estimada, «est»)' if mm.group(2) else ''), c['fuente'], c['valor'], c['url'],
              origen='tgsc' if '@ 25.00' in c['valor'] else c['origen'], orig=mm.group(0).strip())

# --- IFRA FIG
FIGURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv'
for r in rd(P + 'ifra_2019/ifra-fragrance-ingredient-glossary---oct-2019.csv', 'latin-1'):
    c = ok(r['CAS number'])
    sk = subj_cas('fig', '%s|%s' % (c, r['Principal name']), [c], name=r['Principal name'], url=FIGURL)
    cita = '%s: %s, %s, %s' % (r['Principal name'], r['Primary descriptor'], r['Descriptor 2'], r['Descriptor 3'])
    claim(sk, 'nombre', r['Principal name'], 'nombre', 'fig', cita, FIGURL)
    claim(sk, 'fig_primario', r['Primary descriptor'].strip(), 'descriptor primario del FIG (27)', 'fig', cita, FIGURL)
    for d in ('Descriptor 2', 'Descriptor 3'):
        claim(sk, 'fig_secundario', r[d].strip(), 'descriptor secundario del FIG', 'fig', cita, FIGURL)

# --- TGSC (Pyrfume). El sujeto es la página rw de TGSC, con todos sus CAS.
TGURL = 'https://www.thegoodscentscompany.com/data/rw%s.html'
t2c = collections.defaultdict(list); opl = {r['TGSC OPL ID']: r for r in rd(P + 'goodscents/opl.csv')}
OPL = rd(P + 'goodscents/data_rw_opl.csv')
for r in OPL:
    for c in [ok(r['CAS Number'])] + cas_list(r['Other CAS Number']):
        if c and c not in t2c[r['TGSC ID']]: t2c[r['TGSC ID']].append(c)
def tg_subject(tid, name=''):
    return subj_cas('tgsc', 'rw' + tid, sorted(t2c[tid]), name=name, url=TGURL % tid)
for r in OPL:  # una fila de data_rw_opl por CAS de la página: cada una casa solo por su CAS (la misma página puede listar un isómero)
    u = TGURL % r['TGSC ID']; c = ok(r['CAS Number'])
    sk = subj_cas('tgsc', 'rw%s|%s' % (r['TGSC ID'], c), [c], name=r.get('Name', ''), url=u)
    claim(sk, 'peso_molecular', num(r['Molecular Weight']), 'g/mol', 'tgsc', 'Molecular Weight: %s' % r['Molecular Weight'], u, origen='pubchem')
    claim(sk, 'formula', re.sub(r'\s+', '', r['Formula']), 'fórmula', 'tgsc', 'Formula: %s' % r['Formula'], u, origen='pubchem')
    claim(sk, 'logp', num(r['XlogP3-AA']), 'XlogP3-AA (calculado por PubChem)', 'tgsc', 'XlogP3-AA: %s' % r['XlogP3-AA'], u, origen='pubchem', estimated='true')
    o = opl.get(r['TGSC OPL ID'])
    if o and o['Density']:
        dv = num(o['Density'].split()[0])
        claim(sk, 'densidad', dv, 'g/cm3 estimada (ACD, «est»)', 'tgsc', 'Density: %s' % o['Density'].replace('Â', ''), u, estimated='true', orig=o['Density'].replace('Â', ''))
for r in rd(P + 'goodscents/data_rw_odor.csv'):
    u = TGURL % r['TGSC ID']
    sk = tg_subject(r['TGSC ID'])
    if sk is None: continue
    try: tags = ast.literal_eval(r['Tags'].replace("'s'", "s'")) if r['Tags'] else []
    except Exception: tags = []
    for t in tags: claim(sk, 'descriptor', t, 'etiqueta de olor de TGSC', 'tgsc', 'Tags: %s' % r['Tags'], u)
    dc = dict(concentration_fraction=num(r['Concentration %']) / 100, diluent=r['Solvent']) if num(r['Concentration %']) is not None else {}
    claim(sk, 'descripcion', r['Description'], 'texto' + (' (al %s %% en %s)' % (r['Concentration %'], r['Solvent'] or 'disolvente no dicho') if r['Concentration %'] else ''), 'tgsc', r['Description'], u, **dc)
    claim(sk, 'fuerza_palabra', r['Strength'].strip().lower(), 'palabra (escala TGSC)', 'tgsc', 'Strength: %s' % r['Strength'], u, orig=r['Strength'])
    if num(r['Recommended Max Concentration %']) is not None:
        claim(sk, 'uso', 'máx %s' % fmt(num(r['Recommended Max Concentration %'])), '% en concentrado (uso máximo recomendado)', 'tgsc', 'Recommended Max Concentration %%: %s' % r['Recommended Max Concentration %'], u,
              orig=r['Recommended Max Concentration %'], value_max=num(r['Recommended Max Concentration %']) / 100)
    h = num(r['Substantivity (Hours)'])
    if h is not None:
        base = 'horas en tira' + (' al %s %%' % fmt(num(r['Substantivity Concentration %'])) if num(r['Substantivity Concentration %']) is not None else '') + (' en %s' % r['Substantivity Solvent'] if r['Substantivity Solvent'] else '') + ' (TGSC trunca en 400)'
        sc = num(r['Substantivity Concentration %'])
        claim(sk, 'horas_tira', h, base, 'tgsc', 'Substantivity: %s hour(s)%s' % (r['Substantivity (Hours)'], (' at %s %%' % r['Substantivity Concentration %']) if r['Substantivity Concentration %'] else ''), u,
              orig=r['Substantivity (Hours)'], medium='blotter', concentration_fraction=sc / 100 if sc is not None else None, diluent=r['Substantivity Solvent'])

# --- Leffingwell, Sigma, Arctander, Dravnieks
LFURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/leffingwell/leffingwell_data.csv'
for r in rd(P + 'leffingwell/leffingwell_data.csv'):
    c = ok(r['cas'])
    sk = subj_cas('leffingwell', '%s|%s' % (c, r['chemical_name']), [c], name=r['chemical_name'], url=LFURL)
    for t in ast.literal_eval(r['odor_labels_filtered']): claim(sk, 'descriptor', t, 'etiqueta de Leffingwell', 'leffingwell', r['odor_data'], LFURL)
    claim(sk, 'descripcion', r['odor_data'], 'texto', 'leffingwell', r['odor_data'], LFURL)
SGURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/sigma_2014/behavior_sparse.csv'
sg = {r['Stimulus']: ok(r['CAS']) for r in rd(P + 'sigma_2014/stimuli.csv')}
for r in rd(P + 'sigma_2014/behavior_sparse.csv'):
    c = sg.get(r['Stimulus'])
    sk = subj_cas('sigma', r['Stimulus'], [c], url=SGURL)
    for t in ast.literal_eval(r['descriptors']): claim(sk, 'descriptor', t, 'descriptor del catálogo Sigma', 'sigma', 'descriptors: %s' % r['descriptors'], SGURL)
ARURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/arctander_1960/arctander.csv'
for r in rd(P + 'arctander_1960/arctander.csv'):
    sk = subj_cas('arctander', 'n.º %s|%s' % (r['ArctanderNum'], r['ChemicalName']), cas_list(r['CAS']), name=r['ChemicalName'], url=ARURL)
    claim(sk, 'descripcion', r['Description'], 'texto', 'arctander', r['Description'], ARURL)
    claim(sk, 'nombre', r['ChemicalName'], 'nombre', 'arctander', r['ChemicalName'], ARURL)
DVURL = 'https://github.com/pyrfume/pyrfume-data/blob/main/dravnieks_1985/behavior_1.csv'
dst = {r['Stimulus']: r for r in rd(P + 'dravnieks_1985/stimuli.csv')}
for r in rd(P + 'dravnieks_1985/behavior_1.csv'):
    s = dst.get(r['Stimulus'])
    if not s: continue
    c = ok(s['CAS'])
    top = sorted(((num(v) or 0, d) for d, v in r.items() if d != 'Stimulus'), reverse=True)[:5]
    sk = subj_cas('dravnieks', r['Stimulus'], [c], name=s['Name'], form='concentración «%s»' % s['Conc'], url=DVURL)
    claim(sk, 'descriptor_dravnieks', '; '.join('%s %s' % (d, fmt(v)) for v, d in top if v > 0),
          'los 5 descriptores de más aplicabilidad (0-100, media del panel), concentración «%s»' % s['Conc'], 'dravnieks', 'Stimulus %s' % r['Stimulus'], DVURL)

# --- PerfuMate
PM = sqlite3.connect('file:' + os.path.join(REPO, 'migracion-v3/perfumate/perfumate.sqlite3') + '?mode=ro', uri=True)
for (slug, url, name, cas, cat, desc, impact, subt, subh, wd, tags, syn, fams) in PM.execute(
        'select slug, source_url, name, cas, primary_odor_category, odor_description, impact, substantivity_text, substantivity_hours, working_dilution, tags_json, synonyms_json, families_json from materials order by slug'):
    sk = subj_cas('perfumate', slug, cas_list(cas), name=name, url=url)
    claim(sk, 'nombre', name, 'nombre', 'perfumate', name, url)
    for f in json.loads(fams or '[]'): claim(sk, 'familia_perfumate', f['name'], 'familia de PerfuMate (%% %s)' % fmt(f['percentage']), 'perfumate', 'families: %s' % fams, url)
    for t in json.loads(tags or '[]'): claim(sk, 'descriptor', t, 'etiqueta de PerfuMate', 'perfumate', 'tags: %s' % tags, url)
    claim(sk, 'descripcion', desc, 'texto', 'perfumate', desc, url)
    claim(sk, 'impacto', impact, 'impacto 1-10 (PerfuMate)', 'perfumate', 'impact %s' % impact, url)
    if subh is not None: claim(sk, 'horas_tira', float(subh), 'horas en tira (PerfuMate, sin concentración)', 'perfumate', subt or 'substantivity_hours %s' % subh, url, origen='tgsc', orig=subt, medium='blotter')
    claim(sk, 'dilucion_recomendada', wd, 'dilución de trabajo de PerfuMate', 'perfumate', 'working dilution: %s' % wd, url)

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
    sk = subj_mat('pubchem', 'CID%d' % cid, k, 'CAS %s (vía Pyrfume)' % c, name=r.get('IUPACName', ''), cas=c, url=u)
    claim(sk, 'pubchem_cid', str(cid), 'CID', 'pubchem', 'CID %d (vía Pyrfume, molecules.csv)' % cid, u)
    claim(sk, 'peso_molecular', num(r['MolecularWeight']), 'g/mol', 'pubchem', 'MolecularWeight %s' % r['MolecularWeight'], u)
    claim(sk, 'smiles', r['IsomericSMILES'], 'SMILES isomérico', 'pubchem', r['IsomericSMILES'], u)
    mo = Chem.MolFromSmiles(r['IsomericSMILES'])
    if mo:
        SMI[k] = r['IsomericSMILES']
        rk = subj_mat('rdkit', 'CID%d' % cid, k, 'CAS %s (vía Pyrfume)' % c, cas=c, url=u)
        claim(rk, 'formula', CalcMolFormula(mo), 'fórmula', 'rdkit', 'CalcMolFormula(SMILES de PubChem CID %d)' % cid, u, estimated='true')
        fg = [n for n, p in FG if mo.HasSubstructMatch(p)]
        arom = any(a.GetIsAromatic() for a in mo.GetAtoms())
        macro = any(len(x) >= 12 for x in mo.GetRingInfo().AtomRings())
        hc = all(a.GetSymbol() in ('C', 'H') for a in mo.GetAtoms())
        cat = ', '.join(fg + (['macrociclo'] if macro else []) + (['hidrocarburo'] if hc else []) + (['aromático' if arom else 'alifático']))
        claim(rk, 'categoria_quimica', cat, 'grupos funcionales por SMARTS (propuesta de la sesión, como cruce.py del 2026-12-01)', 'rdkit', 'SMARTS sobre CID %d' % cid, u, estimated='true')

# --- OPERA (pieza 8 del laboratorio, copiada en datos/fuente/)
OPURL = 'https://github.com/smortenax/perfumeria-app/blob/main/datos/fuente/pieza-8-presion-de-vapor-opera.csv'
for r in rd(os.path.join(REPO, 'datos/fuente/pieza-8-presion-de-vapor-opera.csv')):
    c = ok(r['cas'])
    sk = subj_cas('opera', r['dtxsid'] or c or '', [c], name=r['nombre_comptox'], url=OPURL)
    cita = '%s (%s): PV %s mmHg, PE %s °C, log Kow %s' % (r['nombre_comptox'], r['dtxsid'], r['pv_opera_mmhg'], r['pe_opera_c'], r['logkow_opera'])
    claim(sk, 'presion_vapor', num(r['pv_opera_mmhg']), 'mmHg a 25 °C (predicción OPERA)', 'opera', cita, OPURL, orig=r['pv_opera_mmhg'], estimated='true', temperature_c=25)
    claim(sk, 'ebullicion', num(r['pe_opera_c']), '°C (predicción OPERA)', 'opera', cita, OPURL, orig=r['pe_opera_c'], estimated='true')
    claim(sk, 'logp', num(r['logkow_opera']), 'log Kow (predicción OPERA)', 'opera', cita, OPURL, orig=r['logkow_opera'], estimated='true')

# --- umbrales de olor
def can(s):
    mo = Chem.MolFromSmiles(s) if s else None
    return Chem.MolToSmiles(mo) if mo else None
can2k = collections.defaultdict(set)
for k, s in SMI.items():
    cs = can(s)
    if cs: can2k[cs].add(k)
def subj_cas_smiles(src, key, c, smiles, **kw):
    ks = [(k, 'CAS ' + c) for k in each_cas(c)] if c else []
    ks += [(k, 'SMILES') for k in sorted(can2k.get(can(smiles), ()))]
    if not ks: return None
    sk = subject(src, key, cas=c or '', **kw)
    for k, by in ks: match(sk, k, by)
    return sk
OD = os.path.join(A.crudos, 'odt-prediction-ml/data/')
ODURL = 'https://github.com/Hvard24/odt-prediction-ml/blob/main/data/'
s1 = {}
for r in rd(OD + 'Table_S1_dataset.csv', 'utf-8-sig'):
    v = num(r['ODT_geometric_mean_mg_L']); c = ok(r['CAS_number'])
    sk = subj_cas_smiles('odt_ml', 'S1|%s|%s' % (r['Compound_name'], r['CAS_number']), c, r['Canonical_SMILES'], name=r['Compound_name'], url=ODURL + 'Table_S1_dataset.csv')
    if sk is None: continue
    for mm in MATCH.values():
        if mm['subject_key'] == sk: s1[mm['sheet_id']] = v
    claim(sk, 'umbral', v, 'mg/L en agua (media geométrica de %s registros de la literatura)' % r['n_original_records'], 'odt_ml',
          '%s, CAS %s: ODT_geometric_mean_mg_L %s (min %s, max %s)' % (r['Compound_name'], r['CAS_number'], r['ODT_geometric_mean_mg_L'], r['ODT_min_mg_L'], r['ODT_max_mg_L']), ODURL + 'Table_S1_dataset.csv',
          orig=r['ODT_geometric_mean_mg_L'], medium='water')
for r in rd(OD + 'Table_S2_external_validation.csv', 'utf-8-sig'):
    v = num(r['Experimental_ODT_mg_L']); c = ok(r['CAS_number'])
    sk = subj_cas_smiles('odt_ml', 'S2|%s|%s' % (r['Compound_name'], r['CAS_number']), c, r['Canonical_SMILES'], name=r['Compound_name'], url=ODURL + 'Table_S2_external_validation.csv')
    claim(sk, 'umbral', v, 'mg/L en agua (medido por los autores, validación externa)', 'odt_ml',
          '%s, CAS %s: Experimental_ODT_mg_L %s' % (r['Compound_name'], r['CAS_number'], r['Experimental_ODT_mg_L']), ODURL + 'Table_S2_external_validation.csv', origen='odt_ml_s2',
          orig=r['Experimental_ODT_mg_L'], medium='water')
MBURL = 'https://github.com/yuanhonglun/odor_prediction_models/blob/main/data/threshold_data.csv'
for r in rd(os.path.join(A.crudos, 'odor_prediction_models/data/threshold_data.csv')):
    v = num(r['threshold'])
    ks = sorted(can2k.get(can(r['SMILES']), ()))
    if not ks: continue
    # el origen depende del material (coincide o no al 5 % con S1): un sujeto por SMILES, y su afirmación lleva el origen del primero
    for k in ks:
        same = k in s1 and s1[k] and v and abs(v - s1[k]) <= 0.05 * max(v, s1[k])
        sk = subj_mat('metabolites2025', '%s|%s' % (r['SMILES'], k if len(ks) > 1 else ''), k, 'SMILES', url=MBURL) if len(ks) > 1 else subj_mat('metabolites2025', r['SMILES'], k, 'SMILES', url=MBURL)
        claim(sk, 'umbral_medio_no_dicho', v, 'mg/L, medio no dicho (el artículo, 2.6: «All thresholds were harmonized to mg/L»; mediana de la literatura)', 'metabolites2025', 'SMILES %s, threshold %s' % (r['SMILES'], r['threshold']), MBURL,
              origen='odt_ml' if same else 'metabolites2025', orig=r['threshold'])

# --- lo bajado desde el PC (bajar_pc.py): PubChem completo y ClassyFire
if A.pc and os.path.isdir(A.pc):
    pcf = os.path.join(A.pc, 'pubchem.csv')
    for r in (rd(pcf) if os.path.exists(pcf) else []):
        c = ok(r['cas']); u = 'https://pubchem.ncbi.nlm.nih.gov/compound/%s' % r['cid']
        sk = subj_cas('pubchem', 'CID%s' % r['cid'], [c], url=u)
        claim(sk, 'pubchem_cid', r['cid'], 'CID', 'pubchem', 'CID %s (PUG REST, bajado desde el PC)' % r['cid'], u)
        claim(sk, 'peso_molecular', num(r['peso']), 'g/mol', 'pubchem', 'MolecularWeight %s' % r['peso'], u)
        claim(sk, 'formula', r['formula'], 'fórmula', 'pubchem', 'MolecularFormula %s' % r['formula'], u)
        claim(sk, 'xlogp3', num(r['xlogp']), 'XLogP3 (calculado por PubChem)', 'pubchem', 'XLogP %s' % r['xlogp'], u, estimated='true')
        cf = os.path.join(A.pc, 'classyfire', r['inchikey'] + '.json')
        if r['inchikey'] and os.path.exists(cf):
            j = json.load(open(cf, encoding='utf-8'))
            path = ' > '.join(x['name'] for x in [j.get('kingdom'), j.get('superclass'), j.get('class'), j.get('subclass')] if x)
            cu = 'http://classyfire.wishartlab.com/entities/%s' % r['inchikey']
            csk = subj_cas('classyfire', r['inchikey'], [c], url=cu)
            claim(csk, 'categoria_quimica', path, 'clase de ClassyFire (ChemOnt)', 'classyfire', path, cu)

# --- los PDF bajados desde el PC: se leen con script y sustituyen a la lectura web de la misma fuente
VERIF = []  # (fuente, material, campo, lectura web, PDF)
SUSTITUIDAS = set()
def web_rows(name):
    f = os.path.join(HERE, 'lecturas', name)
    return rd(f) if os.path.exists(f) else []
TKPDF = os.path.join(A.pc, 'pdf', 'takasago-compendium-2022.pdf') if A.pc else ''
TKV = {}  # (material, campo) -> valor del PDF, para comparar con la lectura web
if TKPDF and os.path.exists(TKPDF):
    L = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', TKPDF, '-'], capture_output=True, text=True, encoding='utf-8').stdout.split('\n')  # en Windows, sin encoding se lee con la codificación del sistema
    heads = [i for i, l in enumerate(L) if re.match(r'^\s{30,}CAS No\.\s+(\S+)\s*$', l)]
    TKU = FUENTE['takasago']['url']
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
        sk = subj_cas('takasago', '%s|%s' % (c, name), [c], name=name, url=TKU)
        if sk is None: continue
        for mm in MATCH.values():
            if mm['subject_key'] == sk:
                if use: TKV[(mm['sheet_id'], 'uso')] = use
                if ten: TKV[(mm['sheet_id'], 'horas_tira')] = ten
        cita = '%s · CAS No. %s · %s · TENACITY ON BLOTTER (HOURS DAYS WEEKS) %s · TYPICAL USE LEVEL %s' % (name, c, odor, ten, use)
        nota = 'leído del PDF con pdftotext por maestra.py'
        if use: claim(sk, 'uso', use, '% en concentrado (typical use level de Takasago; «has no regulatory significance»)', 'takasago', cita, TKU, nota=nota)
        if ten: claim(sk, 'horas_tira', ten, 'tenacidad en tira (Takasago): horas, días y semanas, tal como la da la ficha', 'takasago', cita, TKU, nota=nota, medium='blotter')
        for w in odor.split(): claim(sk, 'descriptor', w.lower(), 'palabra de olor de Takasago', 'takasago', cita, TKU, nota=nota, orig=w)
        if mw: claim(sk, 'peso_molecular', num(mw.group(1)), 'g/mol', 'takasago', 'Molecular Weight %s' % mw.group(1), TKU, nota=nota)
        if vp: claim(sk, 'presion_vapor_texto', vp.group(1).strip(), 'texto (cada uno con su unidad)', 'takasago', 'Vapor Pressure %s' % vp.group(1).strip(), TKU, nota=nota)
    SUSTITUIDAS.add('takasago.csv')
    for r in web_rows('takasago.csv'):
        if r['campo'] in ('uso', 'horas_tira'):
            VERIF.append(('takasago', r['material'], r['campo'], r['valor'], TKV.get((r['material_id'], r['campo']), '(no está)')))
ZZPDF = os.path.join(A.pc, 'pdf', 'zarzo-2013-sensors.pdf') if A.pc else ''
ZBASE = {'CS': 'coeficiente de sustantividad CS de Poucher (1-100), según Zarzo 2013, tabla 3 (no son horas)',
         'SI': 'índice de sustantividad SI (0-100) deducido por Zarzo de la H&R Fragrance Guide (no es una medida)',
         'SGS': 'horas, «Substantivity (hours) according to www.thegoodscentscompany.com» (Zarzo 2013, tabla 3)',
         'EI': 'índice de evaporación EI de Appell (Zarzo 2013, tabla 3)'}
if ZZPDF and os.path.exists(ZZPDF):
    import pdfplumber
    ZU = 'https://doi.org/10.3390/s130100463'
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
        if not v or mid not in M: continue
        sk = subj_mat('zarzo2013', nm, mid, 'nombre (en la lectura web de la tabla 3)', name=nm, url=ZU)
        cita = '%s | ' % nm + ' | '.join('%s %s' % (k, v[k]) for k in ('CS', 'SI', 'SGS', 'EI', 'Sfresh') if k in v)
        for k in ('CS', 'SI', 'SGS', 'EI'):
            if k in v: claim(sk, 'sustantividad_zarzo', v[k], ZBASE[k], 'zarzo2013', cita, ZU, origen='tgsc' if k == 'SGS' else 'zarzo2013',
                             nota='leído del PDF con pdfplumber por maestra.py; casado por nombre en la lectura web: ' + nota, zcol=k)
        if 'Sfresh' in v: claim(sk, 'frescor_zarzo', v['Sfresh'], 'puntuación de frescor Sfresh (Zarzo 2013, tabla 3)', 'zarzo2013', cita, ZU, nota='leído del PDF con pdfplumber por maestra.py')
        for r in web_rows('zarzo2013.csv'):
            if r['material_id'] == mid:
                u = r['unidad_base']
                col = 'SGS' if 'Good Scents' in u else 'Sfresh' if 'Sfresh' in u else 'EI' if ' EI ' in u else 'CS' if ' CS ' in u else 'SI' if ' SI ' in u else None
                if col: VERIF.append(('zarzo2013', r['material'], col, r['valor'], v.get(col, '(vacío)')))

# --- lecturas de la web y del PC (lecturas/*.csv): cada fila con su cita y su URL. El sujeto es la ficha (su URL);
# las de «casas» van a la casa de su dominio (una fuente por casa). Una ficha de un producto diluido es del producto.
PRODUCTO = {  # url de la ficha -> (fracción, diluyente, de dónde sale)
    'https://www.givaudan.com/fragrance-beauty/fragrance-ingredients-business/fragrance-molecules/ultravanil-80dpg': (0.8, 'DPG', 'la ficha es «Ultravanil 80%/DPG»'),
    'https://www.givaudan.com/fragrance-beauty/fragrance-ingredients-business/fragrance-molecules/levistamel-25tec': (0.25, 'TEC', 'la ficha es «Levistamel 25%/TEC»'),
    'https://www.givaudan.com/fragrance-beauty/fragrance-ingredients-business/fragrance-molecules/sandelatm-85ipm': (0.85, 'IPM', 'la ficha es «Sandela 85%/IPM»'),
    'https://www.symrise.com/fileadmin/symrise/Marketing/Scent_and_care/Aroma_molecules/Ingredient_finder/SYM_PC_Datenblaetter/SYM_PC-Filbertone_1___TEC.pdf': (0.01, 'TEC', 'el PDF de la ficha es «Filbertone 1 % TEC»'),
}
LECT = os.path.join(HERE, 'lecturas')
for f in sorted(os.listdir(LECT)) if os.path.isdir(LECT) else []:
    if not f.endswith('.csv') or f in SUSTITUIDAS: continue
    rows = rd(os.path.join(LECT, f))
    fcas = {}
    for r in rows:
        if r['campo'] == 'cas': fcas.setdefault(r['url'], r['valor'])
    for r in rows:
        if r['material_id'] in M and r['valor'].strip():
            src = HOST2CASA.get(r['url'].split('/')[2], r['fuente']) if r['fuente'] == 'casas' else r['fuente']
            o = r.get('origen') or ('tgsc' if 'Good Scents' in r['unidad_base'] else src)  # la columna SGS de Zarzo es TGSC
            fr, dil, por = PRODUCTO.get(r['url'], ('', '', ''))
            if src == 'zarzo2013':
                nm = r['cita'].split(' | ')[0].strip()
                sk = subj_mat(src, nm, r['material_id'], 'nombre (en la lectura web de la tabla 3)', name=nm, url=r['url'])
            else:
                cs = fcas.get(r['url'], '')
                k = r['material_id']; by = r.get('casado_por', '') or 'lectura web'
                st, note = None, ''
                # «0000106-02-5» es 106-02-5: el CAS se compara sin ceros a la izquierda; el valor queda como lo da la ficha
                if cs and not {c.lstrip('0') for c in cas_list(cs)} & {c.lstrip('0') for c in M[k]['cas']}: st, note = 'candidato', 'el CAS de la ficha (%s) no es el del material' % cs
                elif not by.startswith('CAS'): st = 'asignado'
                sk = subject(src, r['url'], name=r['material'], cas=cs, form=por, level='producto' if fr else 'material', fraction=fr, diluent=dil, url=r['url'])
                match(sk, k, by if not by.startswith('CAS') else 'CAS ' + (cas_list(by)[0] if cas_list(by) else by[4:]), st, note)
            zc = {}
            if r['campo'] == 'sustantividad_zarzo':
                u = r['unidad_base']; zc['zcol'] = 'SGS' if 'Good Scents' in u else 'EI' if ' EI ' in u else 'CS' if ' CS ' in u else 'SI' if ' SI ' in u else ''
            claim(sk, r['campo'], r['valor'], r['unidad_base'], src, r['cita'], r['url'], origen=o,
                  nota=('lectura de la web (%s), sin comprobar contra una copia guardada' % f) + ('; ' + r['nota'] if r.get('nota') else ''), **zc)

# --- páginas de tienda guardadas por SHRPA (sources/shops/): el sujeto es el producto (PRD-), que SHRPA ya asignó a su MAT-
SHOPKEY = {  # clave de la ficha de la tienda (tal cual) -> campo
    'CAS#': 'cas', 'Nº CAS': 'cas', 'CAS No.': 'cas', 'CAS': 'cas', 'INCI': 'inci', 'SCENT STRENGTH': 'strength_score', 'NOTE': 'tier',
    'FORM': 'appearance', 'Aspecto': 'appearance', 'Apariencia': 'appearance', 'MANUFACTURER': 'maker',
    'Ingredient Description': 'odor_description', 'Descripción': 'odor_description', 'Description': 'odor_description', 'Perfil Olfativo': 'odor_description', 'Olor': 'odor_description',
    'Origen': 'geographic_origin', 'Método de Obtención': 'process', 'Método de extracción': 'process', 'Parte Utilizada': 'part', 'Parte usada': 'part',
    'Nombre botánico': 'species', 'Pureza': 'purity_text', 'Dilución': 'dilution_text', 'Componentes / Quimiotipo': 'chemotype', 'Tipo / Nombre': 'nombre', 'Tamaño': 'sizes'}
DILRE = re.compile(r'(\d+(?:[.,]\d+)?)\s*%\s*(?:in\s+|en\s+)?\(?\s*(DPG|IPM|TEC|IPA|DEP|MCT|PG|BB|EtOH|ethanol|alcohol|etanol)?\b', re.I)
SHOPS = [('perfumiarz', 'perfumiarz.csv'), ('maese-lab', 'maese-lab.csv'), ('olfatorium', 'olfatorium-single.csv'), ('harrison-joseph', 'harrison-joseph.csv')]
SHOP_SIN = collections.Counter()
if SH:
    for src, fn in SHOPS:
        p = os.path.join(SH, 'sources/shops', fn)
        if not os.path.exists(p): continue
        for r in sorted(rd(p), key=lambda r: (r['id'], r['url'])):
            mat = PRD2MAT.get(r['id'])
            if not mat: SHOP_SIN[src] += 1; continue
            try: sheet = json.loads(r['sheet'] or '{}')
            except Exception: sheet = {}
            fr = dil = ''
            for t in [sheet.get('Dilución', ''), r['title']]:
                mm = DILRE.search(t or '')
                if mm and num(mm.group(1)) is not None and num(mm.group(1)) < 100:
                    fr, dil = num(mm.group(1)) / 100, (mm.group(2) or ''); break
            sk = subject(src, r['id'], name=r['title'], cas=' '.join(cas_list(sheet.get('CAS#') or sheet.get('Nº CAS') or sheet.get('CAS No.') or sheet.get('CAS') or '')),
                         form=r['title'], level='producto', fraction=fr, diluent=dil, url=r['url'])
            ks = sorted(SHEET_OF.get(mat, ()))
            for k in ks: match(sk, k, 'SHRPA: %s es de %s (data/products)' % (r['id'], mat), 'asignado', shrpa=mat)
            if not ks: match(sk, '', 'SHRPA: %s es de %s (data/products)' % (r['id'], mat), 'asignado', 'el material está en SHRPA y no en la hoja', shrpa=mat)
            cita0 = '%s, leída el %s' % (r['url'], r['read_on'])
            claim(sk, 'nombre', r['title'], 'nombre', src, 'title: ' + r['title'], r['url'])
            claim(sk, 'maker', r['maker'], 'texto', src, 'maker: ' + r['maker'], r['url'])
            for key in sorted(sheet):
                v = sheet[key]
                if isinstance(v, (list, dict)): v = json.dumps(v, ensure_ascii=False, sort_keys=True)
                v = str(v).strip()
                campo = SHOPKEY.get(key, 'shop_sheet')
                if campo == 'cas':
                    for c in cas_list(v): claim(sk, 'cas', c, 'CAS', src, '%s: %s' % (key, v), r['url'])
                    continue
                cond = {}
                if campo == 'strength_score':
                    mm = re.match(r'^\s*(\d+(?:[.,]\d+)?)\s*/\s*10\s*$', v)
                    if mm: cond['value_num'] = num(mm.group(1))
                claim(sk, campo, v if campo != 'shop_sheet' else '%s: %s' % (key, v), key, src, '%s: %s' % (key, short(v, 300)), r['url'], **cond)
            try: var = json.loads(r['variants'] or '[]')
            except Exception: var = []
            if var: claim(sk, 'sizes', ' | '.join(var), 'variantes', src, 'variants', r['url'])

# lo que la app copió de tu laboratorio vota como lo mismo en el laboratorio (casi siempre TGSC)
SK2K = collections.defaultdict(list)
for (sk, _), m in MATCH.items():
    if m['sheet_id']: SK2K[sk].append(m['sheet_id'])
labo = {}; labv = {}
for c in CLAIMS:
    if c['fuente'] == 'laboratorio':
        cp = c['campo'] if c['campo'] != 'fuerza_palabra_lab' else 'fuerza_palabra'
        for k in SK2K[c['subject_key']]:
            labo.setdefault((k, cp), c['origen']); labv.setdefault((k, cp, c['valor']), c['origen'])
for c in CLAIMS:
    if c['origen'] == '=laboratorio':
        ks = SK2K[c['subject_key']]
        # la misma afirmación en el laboratorio (una descripción concreta), y si no, lo que vota ese campo allí
        c['origen'] = (labv.get((ks[0], c['campo'], c['valor'])) or labo.get((ks[0], c['campo']), 'laboratorio')) if ks else 'laboratorio'

# ---------------------------------------------------------------- las columnas nuevas de cada afirmación (claims.csv)
def basis_of(u):
    u = u.lower()
    if 'concentrado' in u: return 'concentrate'
    if 'producto terminado' in u or 'perfume fino' in u or 'hidroalcohólicos' in u or 'finished' in u: return 'finished_product'
    if 'sin declarar' in u: return 'undeclared'
    return ''
NUMERIC = {'horas_tira', 'umbral', 'umbral_medio_no_dicho', 'peso_molecular', 'densidad', 'presion_vapor', 'ebullicion', 'logp', 'xlogp3', 'impacto', 'melting_point', 'sustantividad_zarzo', 'frescor_zarzo'}
def use_range(s):
    """«Traces - 2%», «1% - 25%», «Up to 1%», «0.1–2%»: la cifra solo si el texto la da sin dudas; si no, vacío."""
    t = s.strip().lower().replace(',', '.')
    mm = re.fullmatch(r'(\d*\.?\d+)\s*%?\s*[-–]\s*(\d*\.?\d+)\s*%', t)
    if mm: return num(mm.group(1)) / 100, None, num(mm.group(2)) / 100
    mm = re.fullmatch(r'(?:traces?|trazas)\s*(?:-|–|to)\s*(\d*\.?\d+)\s*%', t) or re.fullmatch(r'up to\s*(\d*\.?\d+)\s*%', t)
    if mm: return None, None, num(mm.group(1)) / 100
    mm = re.fullmatch(r'(\d*\.?\d+)\s*%', t)
    if mm: return None, num(mm.group(1)) / 100, None
    return None, None, None
def finish(c):
    """De la afirmación de la hoja a la fila de claims.csv. No convierte unidades salvo el % a fracción (0-1, como SHRPA, S-21)."""
    s = SUBJ[c['subject_key']]; cd = dict(c['cond'])
    campo = c['campo']
    key = campo + ':' + cd.pop('zcol') if campo == 'sustantividad_zarzo' and cd.get('zcol') else campo
    cd.pop('zcol', None)
    f = FIELD.get(key) or FIELD.get(campo) or FIELD_EN[campo]
    u = c['unidad_base']; v = c['valor']
    value = v
    if campo in NUMERIC or key in FIELD and FIELD[key][2] in ('h', '°C', 'mg/L', 'g/mol', 'g/mL', 'mmHg', 'log'):
        value = fmt(num(v)) if num(v) is not None else ''
    if 'value_num' in cd: value = fmt(cd.pop('value_num'))
    vmin, vtyp, vmax = cd.pop('value_min', None), cd.pop('value_typical', None), cd.pop('value_max', None)
    if campo == 'uso' and vmin is None and vtyp is None and vmax is None:
        vmin, vtyp, vmax = use_range(v)
    if campo in ('uso', 'component'): value = ''
    if campo == 'uso_p95':  # un percentil es una cifra, no un uso típico: va en value
        p = use_range(v)[1]; value = fmt(p) if p is not None else ''
    temp = cd.pop('temperature_c', None)
    if temp is None and campo in ('presion_vapor',) and '25 °C' in u: temp = 25
    est = cd.pop('estimated', '')
    if not est and re.search(r'\best\b|«est»|estimad|predicción|calculado', u): est = 'true'
    medium = cd.pop('medium', '')
    if not medium and campo == 'umbral': medium = 'water'
    fr = cd.pop('concentration_fraction', None); dil = cd.pop('diluent', '') or ''
    if fr is None and s['concentration_fraction']: fr, dil = s['concentration_fraction'], s['diluent']
    row = collections.OrderedDict()
    row['claim_id'] = ''
    row['subject_key'] = c['subject_key']; row['source_id'] = c['fuente']; row['subject_level'] = s['subject_level']
    row['field'] = f[1]
    row['value_original'] = c['orig'] if c['orig'] not in (None, '') else v
    row['value'] = value; row['unit'] = f[2]
    row['value_min'] = fmt(vmin); row['value_typical'] = fmt(vtyp); row['value_max'] = fmt(vmax)
    row['basis'] = basis_of(u) if campo in ('uso', 'uso_p95') else ''
    row['concentration_fraction'] = fmt(num(fr)) if fr not in (None, '') and num(fr) is not None else ''
    row['diluent'] = dil; row['medium'] = medium; row['temperature_c'] = fmt(temp); row['estimated'] = est
    row['amount_kind'] = cd.pop('amount_kind', '') or ''
    row['batch'] = cd.pop('batch', '') or ''
    row['unit_in_source'] = u
    row['origin'] = c['origen']; row['quote'] = c['cita']; row['url'] = c['url']
    row['read_on'] = FUENTE.get(c['fuente'], {}).get('read_on') or FUENTE.get(c['fuente'], {}).get('version', '')
    row['note'] = c['nota']
    assert not cd, cd
    h = hashlib.sha1('\x1f'.join([row['source_id'], row['subject_key'], row['field'], row['value_original'], row['unit_in_source'], row['basis'], row['concentration_fraction'],
                                  row['diluent'], row['medium'], row['temperature_c'], row['quote']]).encode('utf-8')).hexdigest()
    row['claim_id'] = 'C-' + h[:16]
    return row
CROWS = collections.OrderedDict()
for c in CLAIMS:
    r = finish(c); c['claim_id'] = r['claim_id']
    CROWS.setdefault(r['claim_id'], r)

# ---------------------------------------------------------------- la vista: cada afirmación, en cada material al que su sujeto está asignado
# (y, por decisión del usuario, también en sus candidatos: VISTA_CUENTA_CANDIDATOS)
VIEW = []
KS = collections.defaultdict(list)
for (sk, _), m in MATCH.items():
    if m['sheet_id'] and (m['status'] == 'asignado' or (VISTA_CUENTA_CANDIDATOS and m['status'] == 'candidato')):
        KS[sk].append(m)
for c in CLAIMS:
    for m in KS[c['subject_key']]:
        VIEW.append(dict(material_id=m['sheet_id'], material=M[m['sheet_id']]['nombre'], campo=c['campo'], valor=c['valor'], unidad_base=c['unidad_base'], fuente=c['fuente'],
                         origen=c['origen'], cita=c['cita'], url=c['url'], casado_por=' + '.join(m['vias']), nota=c['nota'], claim_id=c['claim_id'], estado=m['status']))

# ---------------------------------------------------------------- consenso, campo a campo (la vista maestra.csv; no decide nada fuera de ella)
CL = collections.defaultdict(lambda: collections.defaultdict(list))
for c in VIEW: CL[c['material_id']][c['campo']].append(c)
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
    # solo las fuentes de siempre (la app, el laboratorio y los datasets); los nombres de las tiendas están en claims
    syn = sorted({c['valor'] for c in CL[k].get('sinonimo', [])} | {c['valor'] for c in CL[k].get('nombre', []) if FUENTE[c['fuente']]['kind'] != 'tienda'} - {m['nombre']})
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
wcsv('sources.csv', SOURCES, SF)
FLD = ['field', 'unit', 'shrpa_layer', 'hoja', 'nota']
seen_f = collections.OrderedDict()
for campo, fld, unit, layer, nota in FIELDS:
    e = seen_f.setdefault(fld, dict(field=fld, unit=unit, shrpa_layer=layer, hoja=[], nota=nota))
    e['hoja'].append(campo)
wcsv('fields.csv', [dict(e, hoja=' · '.join(e['hoja'])) for e in sorted(seen_f.values(), key=lambda e: e['field'])], FLD)
used = {s for s in SUBJ}
SUBF = list(next(iter(SUBJ.values())).keys())
wcsv('subjects.csv', sorted(SUBJ.values(), key=lambda s: s['subject_key']), SUBF)
MF_ = ['subject_key', 'sheet_id', 'shrpa_id', 'material', 'matched_by', 'status', 'note']
MROWS = []
for (sk, _), m in MATCH.items():
    sid = m['shrpa'] or ' '.join(sorted(SHRPA_OF.get(m['sheet_id'], ())))
    MROWS.append(dict(subject_key=sk, sheet_id=m['sheet_id'], shrpa_id=sid, material=sid or m['sheet_id'], matched_by=' + '.join(m['vias']), status=m['status'], note=m['note']))
MROWS.sort(key=lambda r: (r['subject_key'], r['sheet_id'], r['shrpa_id']))
wcsv('matches.csv', MROWS, MF_)
CFN = list(next(iter(CROWS.values())).keys())
wcsv('claims.csv', sorted(CROWS.values(), key=lambda r: (r['subject_key'], r['field'], r['claim_id'])), CFN)
# afirmaciones.csv: la vista por material de siempre (la leen pruebas/metodos.py), con su claim_id
VIEW.sort(key=lambda c: (c['material_id'], c['campo'], c['fuente'], c['valor'], c['unidad_base'], c['cita'], c['claim_id']))
seen = set(); CL2 = []
for c in VIEW:
    key = tuple(c.values())
    if key not in seen: seen.add(key); CL2.append(c)
CF = ['material_id', 'material', 'campo', 'valor', 'unidad_base', 'fuente', 'origen', 'cita', 'url', 'casado_por', 'nota', 'claim_id', 'estado']
wcsv('afirmaciones.csv', CL2, CF)
MF = list(ROWS[0].keys())
wcsv('maestra.csv', ROWS, MF)
db = os.path.join(OUT, 'maestra.sqlite')
if os.path.exists(db): os.remove(db)
con = sqlite3.connect(db)
for name, rows, fields in [('sources', SOURCES, SF), ('fields', [dict(e, hoja=' · '.join(e['hoja'])) for e in seen_f.values()], FLD), ('subjects', list(SUBJ.values()), SUBF),
                           ('matches', MROWS, MF_), ('claims', list(CROWS.values()), CFN), ('afirmaciones', CL2, CF), ('maestra', ROWS, MF)]:
    con.execute('create table %s (%s)' % (name, ', '.join('"%s" text' % f for f in fields)))
    con.executemany('insert into %s values (%s)' % (name, ','.join('?' * len(fields))), [[str(r[f]) for f in fields] for r in rows])
con.commit(); con.execute('vacuum'); con.close()

# ---------------------------------------------------------------- informe
nm = len(ROWS); nmol = sum(1 for r in ROWS if r['tipo'] == 'molecule'); nnat = nm - nmol
src_by_field = collections.defaultdict(collections.Counter)
for c in CL2: src_by_field[c['campo']][c['fuente']] += 1
mat_by_field = collections.defaultdict(set)
for c in CL2: mat_by_field[c['campo']].add(c['material_id'])
L = []
L.append('# Hoja maestra de materiales · informe\n')
L.append('*Generado por `migracion-v3/maestra/maestra.py` (no se edita a mano). Fuera de la app: nada de aquí se carga; eso es la tarea E.*\n')
L.append('**Alcance:** %d materiales: los %d comunes de `v3/datos/materials.csv` y los %d de tu laboratorio (`biblioteca/materiales.sqlite`), de los que %d son versión de un común (se juntan en su fila, por la tanda 8: tu versión y su común) y %d van en fila propia (`lab:…`). %d moléculas, %d naturales y bases. No entra ningún material nuevo de los datasets.\n'
         % (nm, len(app_rows), len(lab), len(lab2app), len(lab) - len(lab2app), nmol, nnat))
st = collections.Counter(m['status'] for m in MROWS)
L.append('**Lo que se recoge** (las tablas, que no deciden nada): %d fuentes (`sources.csv`), %d sujetos (`subjects.csv`: lo que cada fuente describe, con sus palabras; %d de ellos son un producto, no el material), %d asignaciones (`matches.csv`: %d asignadas, %d candidatas%s) y %d afirmaciones (`claims.csv`), con %d campos (`fields.csv`).%s\n'
         % (len(SOURCES), len(SUBJ), sum(1 for s in SUBJ.values() if s['subject_level'] == 'producto'), len(MROWS), st['asignado'], st['candidato'],
            ', %d solo en SHRPA' % sum(1 for m in MROWS if not m['sheet_id']) if any(not m['sheet_id'] for m in MROWS) else '', len(CROWS), len(seen_f),
            ('' if SH else ' **Sin `--shrpa`:** faltan las páginas de tienda, tus lecturas en tira de la app y el `MAT-` de cada material.') +
            ('' if A.pc and os.path.isdir(A.pc) else ' **Sin `--pc`:** faltan PubChem por PUG REST, ClassyFire y los PDF de Takasago y Zarzo (Zarzo sale entonces de su lectura web). Se regenera desde tu PC con el comando de «Cómo se hace».')))
L.append('**La vista por material** (`afirmaciones.csv` y `maestra.csv`): %d afirmaciones en %d materiales, de %d fuentes. Cuenta lo asignado y, %s, los candidatos. Las columnas de `maestra.csv` son las de siempre (SHRPA la lee); lo que la hoja empezó a leer el 2026-12-10 (identidad de los naturales, relaciones, referencias, composición, tus tiras, las tiendas) está en `claims.csv` y no cambia la vista, salvo la columna `fuentes`.\n'
         % (len(CL2), len({c['material_id'] for c in CL2}), len({c['fuente'] for c in CL2}), 'por decisión tuya (2026-12-10: «Lo cuenta, como hoy»)' if VISTA_CUENTA_CANDIDATOS else 'no'))
L.append('## Cobertura por campo\n')
L.append('| Campo de la hoja | Materiales con dato | De ellos, moléculas | Con ★ (2+ fuentes independientes de acuerdo) | En disputa |')
L.append('|---|---|---|---|---|')
for col, stc in [('familia', 'familia_como'), ('descriptores', None), ('fuerza_tgsc', None), ('impacto_perfumate', None), ('umbral_mg_l_agua', 'umbral_estado'), ('umbral_metabolites_mg_l', None), ('horas_tira', 'horas_estado'), ('uso', None), ('uso_p95_rifm', None), ('horas_texto', None), ('sustantividad_zarzo', None), ('dilucion_recomendada', None),
                ('peso_molecular', 'peso_molecular_estado'), ('formula', 'formula_estado'), ('presion_vapor_mmhg_25c', 'presion_vapor_mmhg_25c_estado'), ('ebullicion_c', 'ebullicion_c_estado'), ('logp', 'logp_estado'), ('densidad', 'densidad_estado'), ('categoria_quimica', None)]:
    if stc:
        have = [r for r in ROWS if r[col] or r[stc].startswith('en disputa')]
        star = sum(1 for r in ROWS if r[stc].startswith('★')); dis = sum(1 for r in ROWS if r[stc].startswith('en disputa'))
    else:
        have = [r for r in ROWS if r[col]]; star = dis = '—'
    L.append('| %s | %d | %d | %s | %s |' % (col, len(have), sum(1 for r in have if r['tipo'] == 'molecule'), star, dis))
L.append('\nLa familia siempre tiene valor si la app la tenía; «★» cuenta las que salen por mayoría de 2 o más votos.\n')
L.append('## Qué fuente da cada campo (afirmaciones de la vista)\n')
L.append('| Campo | Materiales | Fuentes (afirmaciones) |')
L.append('|---|---|---|')
for campo in sorted(src_by_field):
    L.append('| %s | %d | %s |' % (campo, len(mat_by_field[campo]), ', '.join('%s %d' % x for x in sorted(src_by_field[campo].items(), key=lambda x: (-x[1], x[0])))))
L.append('\n## Los sujetos y su asignación\n')
L.append('| Fuente | Sujetos | De ellos, productos | Asignaciones | Candidatas | Materiales de la hoja que alcanza |')
L.append('|---|---|---|---|---|---|')
for s in SOURCES:
    ss = [x for x in SUBJ.values() if x['source_id'] == s['id']]
    if not ss: continue
    mm = [m for m in MROWS if m['subject_key'].split(':', 1)[0] == s['id']]
    L.append('| %s | %d | %d | %d | %d | %d |' % (s['id'], len(ss), sum(1 for x in ss if x['subject_level'] == 'producto'), len(mm), sum(1 for m in mm if m['status'] == 'candidato'), len({m['sheet_id'] for m in mm if m['sheet_id']})))
shared = collections.Counter()
for m in MROWS:
    if m['status'] == 'candidato': shared[m['note']] += 1
L.append('\nCandidatas: %s. En la vista cuentan como asignadas; al exportar a SHRPA solo valdrán las asignadas.\n' % '; '.join('%d, porque %s' % (n, w) for w, n in sorted(shared.items())))
prod = [s for s in SUBJ.values() if s['subject_level'] == 'producto' and s['source_id'] in HOST2CASA.values()]
if prod: L.append('Fichas de casa que son de un producto diluido (su uso es del producto, no del material): %s.\n' % '; '.join('%s (%s en %s)' % (s['name_in_source'], fmt(num(s['concentration_fraction'])), s['diluent']) for s in prod))
if SHOP_SIN: L.append('Páginas de tienda sin producto en SHRPA (no se leen): %s.\n' % ', '.join('%s %d' % x for x in sorted(SHOP_SIN.items())))
L.append('\n## Disputas\n')
for col, stc, val in [('umbral', 'umbral_estado', 'umbral_valores'), ('horas en tira', 'horas_estado', 'horas_valores'), ('peso molecular', 'peso_molecular_estado', 'peso_molecular_valores'),
                      ('presión de vapor', 'presion_vapor_mmhg_25c_estado', 'presion_vapor_mmhg_25c_valores'), ('ebullición', 'ebullicion_c_estado', 'ebullicion_c_valores'), ('logP', 'logp_estado', 'logp_valores'), ('densidad', 'densidad_estado', 'densidad_valores')]:
    d = [r for r in ROWS if r[stc] == 'en disputa']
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
    stc = {'umbral_mg_l_agua': 'umbral_estado', 'horas_tira': 'horas_estado'}.get(col, col + '_estado')
    miss = [r for r in ROWS if not r[col] and not (r.get(stc, '') or '').startswith('en disputa')]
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
print('materiales', nm, 'sujetos', len(SUBJ), 'asignaciones', len(MROWS), 'afirmaciones', len(CROWS), 'en la vista', len(CL2))
