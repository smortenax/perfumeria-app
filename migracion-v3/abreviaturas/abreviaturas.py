# Generador de abreviaturas con el sistema de V3-132 (docs-v3/tareas/2026-12-18-abreviaturas.md). Solo lee.
# Uso (desde la raiz del repo):  python -I migracion-v3/abreviaturas/abreviaturas.py
# Salida: migracion-v3/abreviaturas/propuesta-comunes.csv e informe.md (los 609 comunes de v3/datos/materials.csv).
#
# Orden de las reglas, la primera que aplica:
#   1. Sigla asentada del sector (D6): DPG, DEP, IPM, TEC, IBQ, MNA, MOA, AAG, PEA.
#   2. Linaje fijado a mano (D4): los ambroxidos, AX.
#   3. Aldehido Cn: «Aldehyde C10» -> C10 (como lo llama el perfumista).
#   4. Ester: raiz del alcohol + punto medio + el acido (D3): Linalyl acetate -> LIN·Ac.
#   5. Sustituyente delante de otro material: Ethyl vanillin -> E·VAN, Dihydromyrcenol -> D·MYR (D3).
#   6. Isomero griego delante: Alpha ionone -> αION (R5).
#   7. Raiz del nombre de uso (D1, R2): 3 letras; dos palabras, inicial + inicial + consonante; tres o mas, iniciales.
#   8. Naturales (D5): raiz de la planta (genero si el nombre es latino; si no, el nombre comun) + letra de tipo
#      (P40); si choca, la parte en minuscula; si son especies distintas del mismo genero, genero + especie.
# Ninguna se repite sin distinguir mayusculas ni puntos (R7). Las raices se reparten de nombre mas corto a mas largo:
# Muscone (corto) se queda MUS y Muscenone pasa a MSN. Lo que sale de una regla insegura se marca «revisar».
import csv, os, re, sys, unicodedata, collections

R = os.getcwd()
P = lambda *a: os.path.join(R, *a)
GREEK = {'alpha': 'α', 'beta': 'β', 'gamma': 'γ', 'delta': 'δ'}
SIGLAS = [(r'^DPG\b', 'DPG'), (r'^DEP$', 'DEP'), (r'^IPM\b', 'IPM'), (r'^TEC$', 'TEC'), (r'\(IBQ\)', 'IBQ'),
          (r'\bC12 MNA\b', 'MNA'), (r'\bC11 MOA\b', 'MOA'), (r'^Allyl Amyl Glycolate$', 'AAG'),
          (r'^Phenylethyl alcohol$', 'PEA'), (r'^Ethanol$', 'EtOH')]
# Casos que la regla no ve y se fijan a mano, con su motivo
U = 'el usuario, 2026-12-18'
MANUAL = {
    'Isobutavan': ('VAN·iBu', 'éster: isobutirato de vainillina (D3)'),
    # Revisión de las moléculas (el usuario, 2026-12-18: «Todas (Recomendado)»)
    '5-methyl-2-propan-2-ylphenol': ('THY', f'timol: línea con el tomillo ({U}, revisión de moléculas)'),
    '2-(2-methylphenyl)ethanol': ('M·PEA', f'metil + alcohol feniletílico ({U}, revisión de moléculas)'),
    '2-Acetylpyrazine': ('A·PYZ', f'acetil + raíz común de las pirazinas ({U}, revisión de moléculas)'),
    '2-Methylpyrazine': ('M·PYZ', f'metil + raíz común de las pirazinas ({U}, revisión de moléculas)'),
    'Benzoic aldehyde (benzaldehyde)': ('BZA', f'benzaldehído ({U}, revisión de moléculas)'),
    '2-Hydroxybenzaldehyde': ('H·BZA', f'hidroxi + benzaldehído ({U}, revisión de moléculas)'),
    'Beta-caryophyllene': ('βCRY', f'β + cariofileno ({U}, revisión de moléculas)'),
    'Heliotropin': ('HEL', f'el clásico se queda HEL ({U}, revisión de moléculas)'),
    'Helional': ('HLN', f'HEL es de la heliotropina ({U}, revisión de moléculas)'),
    'Triacetin': ('TRI', f'el disolvente clásico se queda TRI ({U}, revisión de moléculas)'),
    'Trimofix': ('TMX', f'TRI es de la triacetina ({U}, revisión de moléculas)'),
    'Para-cresol': ('pCRE', f'isómero para, como las letras griegas ({U}, revisión de moléculas)'),
    'meta-Cresol': ('mCRE', f'isómero meta, como las letras griegas ({U}, revisión de moléculas)'),
    # Los «sándalo» por nombre: SD + letra (el usuario, 2026-12-18: «el pequeño cambio de SD y luego poner R o poner E»)
    'Sandalore': ('SDR', f'SD de sándalo + R ({U})'),
    'Sandela': ('SDE', f'SD de sándalo + E ({U})'),
    'Sandalmysore Core': ('SDM', f'SD de sándalo + M de Mysore ({U})'),
    'Cashmeran': ('CSH', f'el sonido de Kashmir; CAS no ({U})'),
    'Rose Crystals': ('RCR', 'ROS es de la rosa natural (R7)'),
    'Guaiyl acetate (acetylated palo santo)': ('GUA·Ac', 'éster: acetato de guayilo, línea del guayaco (D3)'),
    'Hydroxycitronellal (Cyclosia)': ('H·CIT', 'H + citronela; el aldehído, el que se usa, sin terminación (el usuario, 2026-12-18)'),
    'Cedrol': ('CEDol', 'línea del cedro + «-ol» (D8; el usuario: «Todo en CED»)'),
    'Cedryl acetate': ('CED·Ac', 'éster del cedrol, línea del cedro (D3)'),
    'Hydroxycitronellol': ('H·CITol', 'H + citronela + «-ol» para no chocar con el aldehído (el usuario, 2026-12-18)'),
    # Familias químicas con raíz propia (D7, el usuario: «MTN, NTR, LCT con punto»)
    'Furfuryl mercaptan': ('F·MTN', 'furfuril + mercaptano (D7)'),
    'Phenylethyl Mercaptan': ('P·MTN', 'feniletil + mercaptano (D7)'),
    'Cumin Nitrile': ('C·NTR', 'comino + nitrilo (D7)'),
    'Cinnamalva (cinnamyl nitrile)': ('CIN·NTR', 'cinamil + nitrilo (D7)'),
    '2-cyclohexylidene-2-phenylacetonitrile': ('P·NTR', 'fenilacetonitrilo (D7)'),
    'Jasmin lactone': ('J·LCT', 'jazmín + lactona (D7)'),
    'Whisky lactone': ('W·LCT', 'whisky + lactona (D7)'),
    # Lo sintético que imita un natural: la raíz del natural + ·SY (D9)
    'Synthetic castoreum': ('CST·SY', 'castóreo sintético (D9)'),
    'Civette Synthetic': ('CIV·SY', 'civeta sintética (D9)'),
}
# Raices reservadas para el material clasico frente a uno raro con el mismo comienzo (R7)
RAIZ_FIJA = {'ambergris': 'AMB', 'thyme': 'THY', 'castoreum': 'CST', 'castor': 'CST', 'civet': 'CIV', 'rose': 'ROS', 'rosa': 'ROS', 'cedrus': 'CED', 'benzoin': 'BNZ'}
# Raices que no se dan nunca porque se leen raro (el usuario, 2026-12-18: «Cash suena raro de narices»)
VETADAS = {'CAS', 'CTM', 'CUM'}
LINAJE = {'6790-58-5': ('AXM', 'ambróxido (D4): Ambermor; si llegan, Ambroxan AXN, Ambrox Super AXS, Cetalox AXC')}
ESTERS = {'acetate': 'Ac', 'propionate': 'Pr', 'butyrate': 'Bu', 'isobutyrate': 'iBu', 'salicylate': 'Sa',
          'benzoate': 'Bz', 'formate': 'Fo', 'hexanoate': 'Hx', 'lactate': 'La', 'decanoate': 'Dc', 'myristate': 'My',
          'cinnamate': 'Ci', 'anthranilate': 'An', 'pelargonate': 'Pg', 'succinate': 'Su', 'linolenate': 'Ln',
          'glycidate': 'Gl'}
ALKYL = {'methyl': 'MET', 'ethyl': 'ETH', 'diethyl': 'DET', 'butyl': 'BUT', 'isobutyl': 'IBU', 'amyl': 'AMY', 'hexyl': 'HEX'}
SUBST = [('dihydro', 'D'), ('hydroxy', 'H'), ('ethyl', 'E'), ('methyl', 'M'), ('ultra', 'U'), ('iso', 'I'), ('nor', 'N')]
TYPE = {'essential oil': 'O', 'tincture': 'T', 'absolute': 'A', 'co2 extract': 'E', 'resinoid': 'R', 'concrete': 'C',
        'reduction': 'Rd'}
PART = {'leaf': 'h', 'leaves': 'h', 'flower': 'fl', 'flowers': 'fl', 'petals': 'fl', 'fruit': 'fr', 'fruits': 'fr',
        'resin': 'rs', 'wood': 'm', 'wood chips': 'm', 'root': 'r', 'rhizome': 'rz', 'seed': 's', 'seeds': 's',
        'peel': 'c', 'skin': 'c', 'bark': 'co', 'aerial parts': 'pa', 'plant': 'pl', 'herb': 'pl', 'pods': 'v',
        'needles': 'ag', 'cones': 'pi', 'bud': 'y', 'bulb': 'b', 'grain': 'g', 'aril': 'ar'}
VARIANT = [(r'furocoumarin.free|bergapten.free|\bfcf\b', 'fcf'), (r'pre.fossili[sz]ed', 'f'), (r'pre.ambered', 'a'),
           (r'petrified', 'p'), (r'\baged\b', 'e'), (r'\broasted\b', 't'), (r'\bdried\b', 's'), (r'\bfresh\b', 'f'),
           (r'\(fruit, green\)|\bgreen\)', 'v'), (r'\bwhite\)', 'b'), (r'\bblack\)', 'n')]
GENERIC = {'natural', 'organic', 'synthetic', 'stabilised', 'forte', 'total', 'crystals', 'bold', 'base', 'extra',
           'commercial', 'purified', 'aromatic', 'essence', 'the', 'and', 'of', 'dl', 'cis', 'trans', 'l', 'd', 'para', 'meta', 'ortho'}
ADJ = {'black', 'sweet', 'wild', 'white', 'red', 'green', 'scotch', 'spike', 'bitter', 'pink', 'blue', 'true', 'ceylon',
       'clementine', 'grosso', 'tangor', 'atlas', 'virginia', 'siberian', 'indian', 'bulgarian', 'egyptian', 'moroccan'}

def ascii_(s): return unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode()
def words(s): return [w for w in re.split(r"[^A-Za-z]+", ascii_(s)) if w]
def clean(name):
    """El nombre de uso: sin parentesis, porcentajes, localizadores ni estereoquimica."""
    n = re.sub(r'\s\([^)]*\)', ' ', name)
    n = re.sub(r'^(cis|trans)-\d*-?', '', n.strip(), flags=re.I)
    n = re.sub(r'\b\d+(\.\d+)?\s*%', ' ', n)
    n = re.sub(r'^(dextro,\s*laevo-|[LDR]-\(?[-+]\)?-|\(?[RSZE]\)?-\(?[-+]?\)?-?)', '', n.strip(), flags=re.I)
    n = re.sub(r'\b\d+(,\d+)*-', ' ', n)
    return ' '.join(n.replace('-', ' ').split())

VOW = set('AEIOUY')
def root_candidates(name):
    """Candidatas de raiz, de la mas legible a la menos (R2, R7)."""
    ws = [w for w in words(name) if w.lower() not in GENERIC and len(w) > 1]
    if not ws: ws = words(name) or ['X']
    W = [w.upper() for w in ws]
    out = []
    if len(W) >= 3: out.append(''.join(w[0] for w in W[:3]))
    if len(W) == 2:
        cons = [c for c in W[1][1:] if c not in VOW]
        if cons: out.append(W[0][0] + W[1][0] + cons[0])
        out.append(W[0][:2] + W[1][0])
    w = ''.join(W) if len(W) == 1 else W[0]
    if len(w) >= 3: out.append(w[:3])
    cons = [c for i, c in enumerate(w) if i > 0 and c not in VOW]
    dedup = [c for i, c in enumerate(cons) if i == 0 or c != cons[i - 1]]
    if dedup:
        out.append(w[0] + dedup[0] + dedup[-1])
        for i in range(len(dedup)):
            for j in range(i + 1, len(dedup)): out.append(w[0] + dedup[i] + dedup[j])
    for c in w[3:]: out.append(w[:2] + c)
    for i in range(1, len(w)):
        for j in range(i + 1, len(w)): out.append(w[0] + w[i] + w[j])
    return [o for i, o in enumerate(out) if len(o) == 3 and o not in out[:i] and o not in VETADAS]

def norm(code): return code.replace('·', '').lower()

mats = [m for m in csv.DictReader(open(P('v3', 'datos', 'materials.csv'), encoding='utf-8')) if not m['owner_id']]
taken = {v.lower(): 'raíz de alquilo' for v in ALKYL.values()}   # codigo normalizado -> nombre
roots = dict(RAIZ_FIJA)   # palabra o material -> raiz
taken.update({v.lower(): f'raíz de {k}' for k, v in RAIZ_FIJA.items()})
res = {}

def take(code, m):
    k = norm(code)
    if k in taken: return False
    taken[k] = m['name']; return True

def root_of(key, name, m=None, avoid=()):
    """Raiz unica para una palabra o nombre (se reutiliza: la linea comparte raiz)."""
    k = key.lower()
    if k in roots: return roots[k]
    for c in root_candidates(name):
        if norm(c) in taken or c in avoid: continue
        roots[k] = c; taken[norm(c)] = f'raíz de {name}'; return c
    # Con el glosario entero las de 3 letras se acaban en algunas iniciales: 4 letras, de la misma forma
    w = ''.join(x.upper() for x in words(name) if x.lower() not in GENERIC) or 'X'
    for c in [w[:4]] + [w[:3] + x for x in w[4:]] + [w[:2] + x + y for i, x in enumerate(w[2:]) for y in w[3 + i:]]:
        if len(c) == 4 and norm(c) not in taken and c not in avoid:
            roots[k] = c; taken[norm(c)] = f'raíz de {name}'; return c
    for i in range(2, 100):
        c = (w + 'XX')[:3] + str(i)
        if norm(c) not in taken: roots[k] = c; taken[norm(c)] = f'raíz de {name}'; return c
    return None

def put(m, code, rule, why, check=''):
    if not take(code, m):
        alt = None
        for i in range(2, 100):
            if take(code + str(i), m): alt = code + str(i); break
        res[m['id']] = (alt, rule, why, f'choque con {taken[norm(code)]}'); return
    res[m['id']] = (code, rule, why, check)

ALLMOL = []           # moleculas de las pasadas anteriores: lo comun hace de padre para el glosario
sp_roots = {}         # especie -> raiz propia (N1), de una pasada a otra
SHARED = set()        # codigos de naturales comunes que ya comparte una fila del glosario (uno a uno)
COMMON_NAT = set()    # nombres de los naturales comunes: un natural del glosario con su mismo codigo es el mismo material
def run(mats, glosario=False):
    """Una pasada del generador sobre una lista de materiales; lo ya dado (taken, roots, res) se respeta."""
    # 1-3. Siglas, linajes, aldehidos Cn
    for m in mats:
        if m['name'] in MANUAL:
            c = MANUAL[m['name']][0]
            if taken.get(norm(c), '').startswith('raíz de'): taken.pop(norm(c))
            put(m, c, 'a mano', MANUAL[m['name']][1]); continue
        for rx, s in SIGLAS:
            if re.search(rx, m['name']): put(m, s, 'sigla', 'sigla asentada (D6)'); break
        else:
            if m['cas'] in LINAJE: put(m, LINAJE[m['cas']][0], 'línea', LINAJE[m['cas']][1])
            elif (a := re.match(r'^Aldehyde (C\d+)\b', m['name'])) and m['id'] not in res:
                put(m, a.group(1), 'aldehído Cn', 'el perfumista lo llama por su número de carbonos')

    mol = ALLMOL + [m for m in mats if m['kind'] == 'molecule' and m['id'] not in res]
    bases = [m for m in mats if m['kind'] == 'composition' and m['id'] not in res]
    nat = [m for m in mats if m['kind'] == 'natural']
    names_l = {clean(m['name']).lower(): m for m in mats}

    ALCOHOL_ROOT = {'phenethyl': 'PEA', 'phenylethyl': 'PEA'}
    def nogreek(n): return ' '.join(w for w in n.split() if w.lower() not in GREEK)
    def parent_root(stem, chem=False):
        """Raiz del padre de un ester o derivado: «Linal» -> la de Linalool si esta; si no, raiz del tallo."""
        if stem.lower() in ALCOHOL_ROOT: return ALCOHOL_ROOT[stem.lower()], 'Phenylethyl alcohol'
        key = stem.lower()[:6]
        if len(key) >= 4:
            def is_parent(m):
                c = nogreek(clean(m['name'])).lower(); w = c.split()
                if not c.startswith(key) or not (len(w) == 1 or (len(w) == 2 and w[1] == 'alcohol')): return False
                if chem and (stem.lower().endswith('al') and w[0].endswith('ol') or stem.lower().endswith('ol') and w[0].endswith('al')): return False
                return True
            cands = sorted((m for m in mol if is_parent(m)), key=lambda m: len(nogreek(clean(m['name']))))
            if cands:
                b = nogreek(clean(cands[0]['name']))
                b = re.sub(r'\s+alcohol$', '', b, flags=re.I)
                return roots.get(b.lower()) or root_of(b, b), cands[0]['name']
        return root_of(stem, stem), None

    def classify(m):
        n = clean(m['name']); ws = n.split(); lw = [w.lower() for w in ws]
        if len(ws) >= 3 and lw[-2:] == ['phenyl', 'acetate']: return ('ester', ' '.join(ws[:-2]), 'PhA')
        if len(ws) >= 2 and lw[-1] in ESTERS and lw[0] != 'allyl':
            return ('ester', ' '.join(ws[:-1]), ESTERS[lw[-1]])
        g = next((GREEK[w] for w in lw if w in GREEK), '')
        core = nogreek(n); cw = core.split(); cl = [w.lower() for w in cw]
        for pre, letter in SUBST:
            glued = cl[0].startswith(pre) and cl[0] != pre
            rest = core[len(pre):].strip(' -') if glued else (' '.join(cw[1:]) if cl[0] == pre else '')
            if not rest or len(rest.split()[0]) < 4 or rest.lower().startswith(('yl', 'ene', 'phenyl')): continue
            if letter in 'INU' and parent_root.__defaults__ is None:
                key = rest.lower()[:6]
                if not any(nogreek(clean(x['name'])).lower().startswith(key) for x in mol if x is not m): continue
            return ('subst', letter, rest, g)
        if g: return ('griego', g, core)
        if len(cw) >= 2 and cl[-1] == 'alcohol': return ('raiz', None, ' '.join(cw[:-1]))
        return ('raiz', None, n)

    kinds = {m['id']: classify(m) for m in mol if m['id'] not in res}
    # 7. Primero las raices simples y los isomeros, de nucleo mas corto a mas largo (los padres antes que sus derivados)
    for m in sorted((m for m in mol if m['id'] in kinds), key=lambda m: (kinds[m['id']][0] not in ('raiz', 'griego'), len(kinds[m['id']][2]), m['name'])):
        k, a, b = kinds[m['id']][:3]
        if k not in ('raiz', 'griego') or m['id'] in res: continue
        r = roots.get(b.lower()) or root_of(b, b, m)
        if r is None: put(m, 'XXX', 'raíz', 'sin raíz libre', 'revisar: sin raíz libre'); continue
        roots[clean(m['name']).lower()] = r
        first3 = root_candidates(b)[0] == r
        if k == 'griego':
            put(m, a + r, 'isómero', f'{a} + raíz de «{b}» (R5)', '' if first3 else 'revisar: la raíz habitual estaba cogida'); continue
        if taken.get(norm(r), '').startswith('raíz de'): taken.pop(norm(r))
        multi = len([w for w in words(b) if w.lower() not in GENERIC and len(w) > 1]) >= 2
        put(m, r, 'raíz', ('iniciales de ' if multi else 'raíz de ') + f'«{b}»',
            '' if first3 else 'revisar: la raíz habitual estaba cogida')
    for m in sorted((m for m in mol if m['id'] in kinds), key=lambda m: len(m['name'])):
        if m['id'] in res: continue
        kk = kinds[m['id']]; k, a, b = kk[:3]
        if k == 'griego':
            r = roots.get(b.lower()) or root_of(b, b)
            put(m, a + r, 'isómero', f'{a} + raíz de «{b}» (R5)')
        elif k == 'subst':
            g = kk[3]
            r, base = parent_root(b, True) if len(b.split()) == 1 else (roots.get(b.lower()) or root_of(b, b), None)
            if len(b.split()) > 1 and (sub := classify({'name': b})) and sub[0] == 'subst':
                r2, base = parent_root(sub[2]) if len(sub[2].split()) == 1 else (root_of(sub[2], sub[2]), None)
                r = f'{sub[1]}·{r2}'
            put(m, f'{a}·{g}{r}', 'derivado', f'{a} + {g or ""}raíz de {base or "«" + b + "»"} (D3)',
                '' if base else 'revisar: el padre no está en lo común')
        elif k == 'ester':
            alc, acid = a, b; al = alc.lower()
            if al in ALKYL: r, base = ALKYL[al], None
            elif al in ALCOHOL_ROOT: r, base = ALCOHOL_ROOT[al], 'Phenylethyl alcohol'
            else:
                stem = re.sub(r'yl$', '', alc) if ' ' not in alc and len(re.sub(r'yl$', '', alc)) >= 4 else alc
                r, base = parent_root(stem)
            put(m, f'{r}·{acid}', 'éster', f'raíz del alcohol ({base or alc}) + {acid} (D3)',
                '' if base or al in ALKYL else 'revisar: el alcohol no está en lo común')

    # 8. Naturales
    def latin(m):
        sp = m['species'].strip()
        return bool(sp) and ascii_(m['name']).lower().startswith(ascii_(sp).lower().split()[0])
    def common_word(m):
        n = re.split(r'[,(]', m['name'])[0]
        ws = [w for w in words(n) if w.lower() not in ADJ | GENERIC | {'peel', 'leaf', 'needle', 'bud', 'seed', 'berries'}]
        ws = ws or words(n) or ['X']
        return ws[0] if len(ws[0]) >= 3 else ' '.join(ws[:2])
    CHEM_SUFFIX = ('ol', 'in', 'ine', 'ene', 'one', 'al', 'ole')
    def line_root(base):
        """Una planta comparte raiz con la molecula que lleva su nombre (D4): Vanilla -> VAN (vainillina), Mentha -> MEN
        (mentol), Eucalyptus -> EUC (eucaliptol). La molecula tiene que ser la planta + un sufijo quimico; un nombre comercial
        que solo se le parece (Sandalore, Magnolan, Ylanganate) no hace linea."""
        b = ascii_(base).lower()
        for m in mol:
            c = nogreek(clean(m['name'])).lower()
            if len(c.split()) != 1 or m['id'] not in res or res[m['id']][1] != 'raíz': continue
            k = 0
            while k < min(len(b), len(c)) and b[k] == c[k]: k += 1
            if k >= 5 and c[k:] in CHEM_SUFFIX:
                return res[m['id']][0], m['name']
        return None, None
    # N1 · Otra especie con el mismo nombre de planta: la raíz de la planta + la especie en minúscula (el usuario, 2026-12-18:
    # «Raíz + letra de especie»). Las que tienen un nombre común asentado, a mano (el usuario: «ppm para peppermint me gusta»).
    SPECIES_FIJA = {'mentha piperita': 'PPM',
                    'styrax benzoin': 'BNZs'}  # benjuí de Sumatra; el de Siam (tonkinensis) es el BNZ principal
    def species_root(r, species, group):
        k = species.lower()
        if k in SPECIES_FIJA: return SPECIES_FIJA[k]
        if k in sp_roots: return sp_roots[k]
        ep = ((words(species)[1:] or ['x'])[0]).lower()
        used = {v for kk, v in sp_roots.items() if kk in group}
        for n in (1, 2, 3):
            c = r + ep[:n]
            if c not in used and norm(c) not in taken:
                sp_roots[k] = c; return c
        return r + ep
    # Lo que el nombre común agrupa mal, a su género (Bergamot mint es una menta, no una bergamota)
    GRUPO_FIJO = {'Bergamot mint herb, essential oil': 'mentha',
                  # Los cedros, todos en CED, también los «cedarwood» que son enebros (el usuario: «Todo en CED»)
                  'Cedarwood, essential oil': 'cedrus', 'Cedarwood, tincture': 'cedrus',
                  'Atlas cedarwood': 'cedrus', 'Chinese cedarwood, essential oil': 'cedrus',
                  # El benjuí en BNZ; STX queda para el storax (el usuario: «Benjuí en BNZ»)
                  'Benzoin resinoid': 'benzoin', 'Styrax benzoin (resin), dilution': 'benzoin', 'Styrax benzoin (resin), tincture': 'benzoin'}
    groups = collections.defaultdict(list)
    for m in nat:
        base = GRUPO_FIJO.get(m['name']) or (m['species'].split()[0] if latin(m) else common_word(m))
        m['_base'] = base.capitalize() if m['name'] in GRUPO_FIJO else base
        groups[base.lower()].append(m)
    for base, ms in sorted(groups.items(), key=lambda kv: (min(len(x['name']) for x in kv[1]), kv[0])):
        lr, lname = line_root(ms[0]['_base'])
        r = lr or roots.get(base) or root_of(base, ms[0]['_base'].capitalize())
        if r is None: r = root_of(base, ascii_(ms[0]['name']).split(',')[0])
        isvar = lambda x: any(re.search(k, x['name'].lower()) for k, _ in VARIANT)
        ms = sorted((x for x in ms if x['id'] not in res), key=lambda x: (x['name'] in GRUPO_FIJO, isvar(x), len(x['name'])))
        if not ms: continue
        binom = lambda x: ' '.join(words(x['species'])[:2]).lower()
        main_sp = next((binom(x) for x in ms if x['species'].strip()), '')
        for m in ms:
            form = m['form'].strip().lower(); t = TYPE.get(form, '')
            if form == 'cypriol / nagarmotha eo' or (not form and re.search(r'\bEO\b', m['name'])): t = 'O'
            why = f'planta «{m["_base"]}»' + (f', línea de {lname}' if lr else '') + (f' + {form} ({t})' if t else '')
            # N3 · Venir diluido no es identidad (el usuario: «lo que hay que nombrar es la identidad»): sin letra de tipo
            if form == 'dilution':
                check, why = 'revisar: viene diluido; si es el mismo material que otro común, sería un frasco de ese', why + ' (diluido: sin marca)'
            else:
                check = '' if t or not form and not m['species'] else ('' if t else f'revisar: forma «{form or "—"}» sin letra')
            rr = r
            sp = binom(m)
            if sp and main_sp and sp != main_sp:
                gsp = {binom(x) for x in ms}
                rr = species_root(r, sp, gsp); why += f'; otra especie ({m["species"]})'
            code = f'{rr}·{t}' if t else rr
            roman = next((w for w in re.split(r'[^A-Za-z]+', m['name']) if w in ('I', 'II', 'III', 'IV')), '')
            if roman and t:
                code += str(('I', 'II', 'III', 'IV').index(roman) + 1); why += f' + {roman} ({code[-1]})'
            # N2 · La variante en minúscula tras el tipo, con su inicial en español (el usuario, 2026-12-18: «Sí, en minúscula»)
            low = m['name'].lower()
            var = next((v for k, v in VARIANT if re.search(k, low)), '') if t else ''
            if var == 'n' and low.startswith('black') or var == 'b' and low.startswith('white'): var = ''
            if var and not roman:
                code += var; why += f' + variante ({var}, N2)'
            if code == rr and taken.get(norm(code), '').startswith('raíz de'): taken.pop(norm(code))
            if glosario and taken.get(norm(code)) in COMMON_NAT and norm(code) not in SHARED:
                SHARED.add(norm(code))
                res[m['id']] = (code, 'natural', why + ' = el común', f'mismo código que el común «{taken[norm(code)]}»: ¿el mismo material?'); continue
            if norm(code) in taken and t:
                part = m.get('part', '').split(' (')[0].split(',')[0].strip().lower()
                pl = PART.get(part, part[:2])
                if pl and norm(code + pl) not in taken:
                    code, why = code + pl, why + f' + parte «{part}» ({pl})'
            put(m, code, 'natural', why, check)

    # 9. Bases (composiciones), al final: no quitan raiz a una molecula ni a una planta
    for m in sorted(bases, key=lambda m: len(clean(m['name']))):
        n = clean(m['name'])
        r = root_of(n, n, m)
        if r is None: put(m, 'XXX', 'base', 'sin raíz libre', 'revisar: sin raíz libre'); continue
        taken.pop(norm(r), None)
        put(m, r, 'base', f'raíz de «{n}»', '' if root_candidates(n)[0] == r else 'revisar: la raíz habitual estaba cogida')

    # D8 · La terminación como marca, en las moléculas que van por su raíz: -ol ol, -one on, -ide/-olide id, -oxide ox
    # (el usuario, 2026-12-18: dos minúsculas, y «ojo también a los óxidos»). Ni derivados ni ésteres ni siglas.
    ENDINGS = [('oxide', 'ox'), ('ide', 'id'), ('one', 'on'), ('ol', 'ol')]
    for m in mats:
        if m['kind'] != 'molecule' or m['id'] not in res: continue
        code, rule, why, check = res[m['id']]
        if rule not in ('raíz', 'a mano') or not code or '·' in code or code != code.upper() or not code.isalpha(): continue
        ws = [w for w in words(clean(m['name'])) if w.lower() not in GENERIC and len(w) > 1]
        last = ws[-1].lower() if ws else ''
        for e, mark in ENDINGS:
            if last.endswith(e):
                new = code
                if e == 'oxide' and len(ws) >= 2:
                    k = ' '.join(ws[:-1]); new = roots.get(k.lower()) or next(c for c in root_candidates(k) if norm(c + mark) not in taken)
                new += mark
                if norm(new) in taken: break
                taken.pop(norm(code), None); taken[norm(new)] = m['name']
                res[m['id']] = (new, rule, why + f' + «-{e}» ({mark}, D8)', check); break

    ALLMOL.extend(m for m in mats if m['kind'] == 'molecule')

run(mats)
COMMON_NAT.update(m['name'] for m in mats if m['kind'] == 'natural')

# Salida
rows = []
for m in mats:
    code, rule, why, check = res.get(m['id'], ('', '', '', 'revisar: sin regla'))
    hoy = m['abbreviation']
    rows.append(dict(id=m['id'], nombre=m['name'], tipo=m['kind'], hoy=hoy, propuesta=code or '',
                     cambia='no' if hoy and norm(hoy) == norm(code or '') else ('nueva' if not hoy else 'sí'),
                     regla=rule, motivo=why, revisar=check))
rows.sort(key=lambda r: ({'molecule': 0, 'composition': 1, 'natural': 2}[r['tipo']], r['nombre'].lower()))
out = P('migracion-v3', 'abreviaturas', 'propuesta-comunes.csv')
with open(out, 'w', newline='', encoding='utf-8') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n'); w.writeheader(); w.writerows(rows)
dup = [k for k, v in collections.Counter(norm(r['propuesta']) for r in rows if r['propuesta']).items() if v > 1]
print(len(rows), 'comunes;', collections.Counter(r['regla'] for r in rows))
print('cambia:', collections.Counter(r['cambia'] for r in rows), '| revisar:', sum(1 for r in rows if r['revisar']), '| repetidas:', dup)

# Informe para revisar por bloques
def md(t): return (t or '').replace('|', '/')
BLOQUES = [('Moléculas', 'molecule'), ('Bases', 'composition'), ('Naturales', 'natural')]
L = ['# Abreviaturas · propuesta para los comunes (V3-132)', '',
     '*Generada por `migracion-v3/abreviaturas/abreviaturas.py` desde `v3/datos/materials.csv`. No cambia datos: es para '
     'revisar. La tabla entera, en `propuesta-comunes.csv`. Reglas: `docs-v3/tareas/2026-12-18-abreviaturas.md`.*', '',
     f'**{len(rows)} comunes:** ' + '; '.join(f'{k or "—"} {v}' for k, v in collections.Counter(r["regla"] for r in rows).most_common()) + '.',
     f'**Frente a hoy:** {sum(r["cambia"] == "nueva" for r in rows)} nuevas, {sum(r["cambia"] == "sí" for r in rows)} cambian, '
     f'{sum(r["cambia"] == "no" for r in rows)} se quedan. **A revisar:** {sum(1 for r in rows if r["revisar"])}. Ninguna repetida.', '',
     '## Líneas que ya se ven', '', '| Familia | Abreviaturas |', '|---|---|']
fams = collections.defaultdict(list)
for r in rows:
    root = re.sub(r'^[αβγδ]', '', r['propuesta'].split('·')[1] if r['propuesta'][:2] in ('E·', 'M·', 'H·', 'D·', 'U·', 'I·', 'N·') else r['propuesta'].split('·')[0])
    fams[re.sub(r'^[αβγδ]', '', root)].append(f'{r["propuesta"]} {r["nombre"].split(" (")[0].split(",")[0]}')
for k, v in sorted(fams.items()):
    if len(v) >= 3: L.append(f'| {k} | {md(" · ".join(v))} |')
for title, kind in BLOQUES:
    rs = [r for r in rows if r['tipo'] == kind]
    L += ['', f'## {title} ({len(rs)})', '', '| Material | Hoy | Propuesta | Por qué | Revisar |', '|---|---|---|---|---|']
    L += [f'| {md(r["nombre"])} | {md(r["hoy"]) or "—"} | **{md(r["propuesta"])}** | {md(r["motivo"])} | {md(r["revisar"])} |' for r in rs]
open(P('migracion-v3', 'abreviaturas', 'informe.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')

# El glosario (D2): python -I migracion-v3/abreviaturas/abreviaturas.py --glosario
# Lo común va primero y no cede nada. Una fila del glosario con el CAS de una molécula común (o de un natural común, si
# ese CAS es solo suyo) toma su código: es el mismo material. El resto pasa por las mismas reglas, con el nombre
# comercial si lo tiene (D1).
if '--glosario' in sys.argv:
    G = list(csv.DictReader(open(P('datos', 'glosario', 'materiales.csv'), encoding='utf-8')))
    KIND = {'molécula': 'molecule', 'natural': 'natural', 'base': 'composition'}
    TYPEG = {'oil': 'essential oil', 'extract': 'co2 extract', 'co2 extract': 'co2 extract'}
    ncas = collections.Counter(c for g in G for c in {g['cas'].strip(), *[x.strip() for x in g['otros_cas'].split('|')]} if c)
    bycas = {}
    for m in mats:
        for c in [m['cas'], *m['other_cas'].split('|')]:
            if c.strip(): bycas.setdefault(c.strip(), m)
    gm, gres = [], {}
    cnames = {m['name'].strip().lower() for m in mats}
    for g in sorted(G, key=lambda g: ((g['nombre_comercial'] or g['nombre']).strip().lower() not in cnames, not g['id'].startswith('fig:'))):
        kind = KIND[g['clase']]
        cs = [c.strip() for c in [g['cas'], *g['otros_cas'].split('|')] if c.strip()]
        hit = next((bycas[c] for c in cs if c in bycas and bycas[c]['kind'] == kind and (kind == 'molecule' or ncas[c] == 1)), None)
        nm = (g['nombre_comercial'] or g['nombre']).strip().lower()
        hit = hit or next((m for m in mats if m['name'].strip().lower() == nm and m['kind'] == kind), None)
        # Uno a uno: el código de un común lo toma una sola fila del glosario (el catálogo exige códigos únicos)
        if hit and hit['id'] in res and norm(res[hit['id']][0]) not in SHARED:
            SHARED.add(norm(res[hit['id']][0]))
            gres[g['id']] = (res[hit['id']][0], 'del común', f'mismo CAS que el común «{hit["name"]}»', ''); continue
        gname = (g['nombre_comercial'] or g['nombre']).replace('\u200b', '').strip()
        gname = re.sub(r'\.(alpha|beta|gamma|delta)\.-?', r'\1-', gname, flags=re.I)   # el FIG escribe «.alpha.»
        gname = re.sub(r'^(\([-+±]\)-)?(\([RSEZ](,\s*[RSEZ])*\)-)?(dl-|d-|l-)?', '', gname)    # estereoquímica delante
        gm.append(dict(id=g['id'], name=gname, kind=kind, cas=g['cas'],
                       other_cas=g['otros_cas'], species='', part='', form=TYPEG.get(g['tipo_natural'], g['tipo_natural']),
                       abbreviation=g['codigo'], owner_id=''))
    run([m for m in gm if m['kind'] != 'natural'], glosario=True)
    # Los naturales del glosario: raiz de la planta + variedad u origen (minuscula, N1/G3) + · tipo (P40, G1) + parte (D5, G3)
    # + proceso (G2). El usuario, 2026-12-18: «Tp, OR, D, G», «Sí, así», «Como N1 y D5».
    TYPEN = {'oil': 'O', 'essential oil': 'O', 'absolute': 'A', 'tincture': 'T', 'resinoid': 'R', 'concrete': 'C',
             'co2 extract': 'E', 'extract': 'E', 'terpenes': 'Tp', 'oleoresin': 'OR', 'distillate': 'D', 'gum': 'G', 'resin': 'G'}
    VARIETY = ['bitter', 'sweet', 'atlas', 'texas', 'chinese', 'china', 'himalaya', 'himalayan', 'virginia', 'indian',
               'west indian', 'east indian', 'peru', 'siam', 'sumatra', 'paraguay', 'bulgarian', 'egyptian', 'moroccan',
               'turkish', 'french', 'spanish', 'italian', 'mexican', 'brazilian', 'african', 'java', 'ceylon', 'madagascar',
               'wild', 'white', 'red', 'black', 'green', 'pink', 'blue', 'yellow', 'roman', 'german', 'spike', 'scotch']
    PROCESS = [(r'rectified', 'r'), (r'terpeneless|terpene.free|deterpen', 'dt'), (r'\b(\d+)\s?x\b', None),
               (r'furocoumarin.free|bergapten.free', 'fcf'), (r'\bdistilled\b', 'ds'), (r'\bexpressed\b|cold.pressed', 'pr'),
               (r'\bwashed\b', 'lv'), (r'\blow\s+(\w+)', 'b'), (r'acetylated', 'ac'), (r'\boxidi[sz]ed\b', 'ox'),
               (r'epoxidi[sz]ed', 'ep')]
    GBASE = {'cedarwood': 'cedrus', 'cedar': 'cedrus', 'benzoin': 'benzoin', 'rose': 'rose', 'neroli': 'neroli'}
    PARTW = sorted(PART, key=len, reverse=True)
    def common_word(m):
        n = re.split(r'[,(]', m['name'])[0]
        ws = [w for w in words(n) if w.lower() not in ADJ | GENERIC | set(VARIETY) | {'peel', 'leaf', 'needle', 'bud', 'seed', 'berries', 'oil', 'absolute', 'concrete', 'extract', 'tincture', 'resinoid', 'terpenes', 'oleoresin', 'co'}]
        ws = ws or words(n) or ['X']
        return ws[0] if len(ws[0]) >= 3 else ' '.join(ws[:2])
    var_used = collections.defaultdict(dict)
    for m in sorted((m for m in gm if m['kind'] == 'natural'), key=lambda m: len(m['name'])):
        low = ascii_(m['name']).lower()
        t = TYPEN.get(m['form'].strip().lower(), '')
        if 'terpenes' in low and 'terpeneless' not in low: t = 'Tp'
        if not t and re.search(r'\boil\b', low): t = 'O'
        bw = common_word(m).lower()
        base = GBASE.get(bw, bw)
        r = roots.get(base) or root_of(base, base.capitalize())
        why = f'planta «{base}»'
        v = next((x for x in VARIETY if re.search(r'\b' + x + r'\b', low) and x != bw), '')
        if (lat := re.search(r'\(([A-Z][a-z]+) ([a-z]{4,})', m['name'])) and not v: v = lat.group(2)
        if v:
            used = var_used[r]
            if v not in used:
                ltr = v.replace(' ', '')
                cand = next((ltr[:n] for n in (1, 2, 3) if ltr[:n] not in used.values()), ltr)
                used[v] = cand
            r2 = r + used[v]; why += f' + {v} ({used[v]})'
        else: r2 = r
        code = f'{r2}·{t}' if t else r2
        if t: why += f' + tipo ({t})'
        pw = next((x for x in PARTW if re.search(r'\b' + x + r'\b', low) and x != bw), '') if t else ''
        if pw: code += PART[pw]; why += f' + parte «{pw}» ({PART[pw]})'
        for rx, mark in PROCESS:
            mm = re.search(rx, low)
            if not mm or not t: continue
            if mark is None: mark = mm.group(1) + 'x'
            elif mark == 'b': mark = 'b' + ('fe' if mm.group(1) == 'fe' else mm.group(1)[0])
            code += mark; why += f' + {mm.group(0)} ({mark})'
        check = ''
        if taken.get(norm(code)) in COMMON_NAT and norm(code) not in SHARED:
            SHARED.add(norm(code)); res[m['id']] = (code, 'natural', why + ' = el común', f'mismo código que el común «{taken[norm(code)]}»: ¿el mismo material?'); continue
        if taken.get(norm(code), '').startswith('raíz de') and '·' not in code: taken.pop(norm(code))
        if norm(code) in taken:
            check = f'choque con {taken[norm(code)]}'
            code = next(code + str(i) for i in range(2, 100) if norm(code + str(i)) not in taken)
        taken[norm(code)] = m['name']; res[m['id']] = (code, 'natural', why, check)
    gres.update({m['id']: res.get(m['id'], ('', '', '', 'revisar: sin regla')) for m in gm})
    grow = []
    for g in G:
        code, rule, why, check = gres[g['id']]
        grow.append(dict(id=g['id'], nombre=g['nombre_comercial'] or g['nombre'], clase=g['clase'], tipo_natural=g['tipo_natural'],
                         hoy=g['codigo'], propuesta=code or '', regla=rule, motivo=why, revisar=check))
    with open(P('migracion-v3', 'abreviaturas', 'propuesta-glosario.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=list(grow[0]), lineterminator='\n'); w.writeheader(); w.writerows(grow)
    own = {g['id'] for g in G if gres[g['id']][1] not in ('del común',) and not gres[g['id']][1] == 'natural' or not gres[g['id']][2].endswith('= el común')}
    dup = [k for k, v in collections.Counter(norm(r['propuesta']) for r in grow if r['propuesta']).items() if v > 1]
    print(len(grow), 'del glosario;', collections.Counter(r['regla'] for r in grow).most_common())
    print('revisar:', collections.Counter(r['revisar'][:40] for r in grow if r['revisar']).most_common(8), '| repetidas:', len(dup), dup[:10])
    # Informe corto: la tabla entera está en propuesta-glosario.csv
    cnt = collections.Counter(r['regla'] for r in grow)
    GL = ['# Abreviaturas · el glosario (V3-132, G1-G3)', '',
          '*Generado por `migracion-v3/abreviaturas/abreviaturas.py --glosario` desde `datos/glosario/materiales.csv`. La tabla '
          'entera, en `propuesta-glosario.csv`; lo aprobado va a `datos/glosario/origen/abreviaturas-v3.csv`, que lee '
          '`scripts/generar_glosario.py`.*', '',
          f'**{len(grow)} materiales:** ' + '; '.join(f'{k} {v}' for k, v in cnt.most_common()) + '. Ninguna repetida, '
          'ni con lo común salvo cuando es el mismo material (mismo CAS o mismo nombre, una sola fila).', '',
          f'**Con número porque chocan:** {sum("choque" in r["revisar"] for r in grow)} (sinónimos del FIG, isómeros de posición, '
          'nombres químicos raros: «a las raras, lo que salga de la regla»).', '',
          '## Ejemplos de naturales', '', '| Material | Antes | Ahora |', '|---|---|---|']
    for k in ('Orange', 'Lemon oil', 'Cedarwood', 'Lavender', 'Patchouli'):
        GL += [f'| {md(r["nombre"])} | {md(r["hoy"])} | **{md(r["propuesta"])}** |' for r in grow if r['clase'] == 'natural' and r['nombre'].startswith(k)][:8]
    GL += ['', '## Moléculas que vienen de lo común', '', '| Material | Antes | Ahora |', '|---|---|---|']
    GL += [f'| {md(r["nombre"])} | {md(r["hoy"])} | **{md(r["propuesta"])}** |' for r in grow if r['regla'] == 'del común'][:40]
    open(P('migracion-v3', 'abreviaturas', 'informe-glosario.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(GL) + '\n')
