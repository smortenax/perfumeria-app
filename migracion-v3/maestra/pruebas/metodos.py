# Banco de métodos sobre la hoja maestra (tarea B): cómo computar fuerza, horas en tira y uso de cada material
# cuando sus fuentes discrepan. Solo lee; determinista. Se vuelve a correr cada vez que se regenera la hoja.
#
#   python3 -I migracion-v3/maestra/pruebas/metodos.py [--bierling <intensidad-por-molecula.csv>]
#
# Lee migracion-v3/maestra/afirmaciones.csv (cada afirmación con su origen: una copia vota una vez) y escribe
# migracion-v3/maestra/pruebas/resultados.md y metodos-por-material.csv.
# Continúa el banco de métodos de migracion-v3/web/fuerza/metodos.py (PR #127), que trabaja sobre todo Pyrfume;
# aquí, sobre tus 609 materiales y con las fuentes nuevas de la hoja (fabricantes, tiendas, umbrales, RIFM).
import argparse, collections, csv, math, os, random, re, statistics as st

HERE = os.path.dirname(os.path.abspath(__file__))
M = os.path.dirname(HERE)
ap = argparse.ArgumentParser()
ap.add_argument('--bierling', default=os.path.join(M, '..', 'web', 'fuerza', 'externas', 'bierling-2025', 'intensidad-por-molecula.csv'))
A = ap.parse_args()
csv.field_size_limit(10**9)
CL = list(csv.DictReader(open(os.path.join(M, 'afirmaciones.csv'), encoding='utf-8')))
# Desde el 2026-12-10 cada casa es su propia fuente (givaudan, dsm-firmenich…); aquí siguen votando juntas como «casas»
CASAS = {'givaudan', 'dsm-firmenich', 'symrise', 'kao', 'bedoukian'}
for c in CL:
    if c['origen'] in CASAS: c['origen'] = 'casas'
    if c['fuente'] in CASAS: c['fuente'] = 'casas'
MAT = {r['id']: r for r in csv.DictReader(open(os.path.join(M, 'maestra.csv'), encoding='utf-8'))}
CAP = 400.0
rep = []
def num(x):
    try: return float(str(x).replace(',', '.').replace('−', '-'))
    except Exception: return None
def spearman(a, b):
    def rk(x):
        o = sorted(range(len(x)), key=lambda i: x[i]); r = [0.0] * len(x); i = 0
        while i < len(o):
            j = i
            while j + 1 < len(o) and x[o[j + 1]] == x[o[i]]: j += 1
            for k in range(i, j + 1): r[o[k]] = (i + j) / 2
            i = j + 1
        return r
    ra, rb = rk(a), rk(b)
    return st.correlation(ra, rb) if len(a) > 2 else float('nan')
def boot(errs_a, errs_b, n=2000):
    """% de remuestreos de los materiales en que a falla menos que b (semilla fija)."""
    rnd = random.Random(0); keys = sorted(errs_a); w = 0
    for _ in range(n):
        idx = [rnd.choice(keys) for _ in keys]
        w += sum(errs_a[i] for i in idx) < sum(errs_b[i] for i in idx)
    return 100 * w / n
def table(errs, title_unit):
    """errs: método -> {material: error}. Devuelve las filas de la tabla ordenadas."""
    rk = sorted(errs, key=lambda m: (st.mean(errs[m].values()), m))
    out = ['| puesto | método | error medio (%s) | error mediano | gana el 1.º en |' % title_unit, '|---|---|---|---|---|']
    for i, m in enumerate(rk, 1):
        out.append('| %d | %s | %.2f | %.2f | %s |' % (i, m, st.mean(errs[m].values()), st.median(errs[m].values()), '—' if i == 1 else '%.0f %%' % boot(errs[rk[0]], errs[m])))
    return out, rk

# ======================================================================== HORAS EN TIRA
def hours(v):
    """(horas, relación) desde el texto de la fuente; relación '=', '>' o '<'. None si no se puede leer."""
    s = (v or '').strip().lower().replace('hrs', 'hours')
    x = num(s)
    if x is not None: return min(x, CAP), '='
    m = re.fullmatch(r'([<>]?)\s*(\d+)\s+([<>]?)\s*(\d+)\s+([<>]?)\s*(\d+)', s)  # Takasago: horas días semanas
    if m:
        for rel, n, f in ((m.group(5), m.group(6), 168), (m.group(3), m.group(4), 24), (m.group(1), m.group(2), 1)):
            if int(n): return min(int(n) * f, CAP), rel or '='
        return None
    m = re.search(r'([<>])?\s*(\d+(?:\.\d+)?)\s*(hour|day|week|month)', s)
    if m:
        f = {'hour': 1, 'day': 24, 'week': 168, 'month': 720}[m.group(3)]
        return min(float(m.group(2)) * f, CAP), m.group(1) or '='
    return None
FAB = {'casas', 'takasago', 'app:givaudan', 'app:iff'}
H = collections.defaultdict(dict)       # material -> origen -> horas ('=')
HB = collections.defaultdict(list)      # material -> [(horas, rel, origen)] de fabricante
for c in CL:
    if c['campo'] != 'horas_tira': continue
    h = hours(c['valor'])
    if not h: continue
    o = c['origen']
    if o in FAB: HB[c['material_id']].append((h[0], h[1], o)); continue
    if h[1] == '=': H[c['material_id']].setdefault(o, h[0])
# PerfuMate copia las horas de TGSC: donde coinciden, no vota (V3-82 y la PR #127: 213 de 362 idénticas)
copias = 0
for k, d in H.items():
    if 'perfumate' in d and 'tgsc' in d and abs(d['perfumate'] - d['tgsc']) < 1e-9: d.pop('perfumate'); copias += 1
L2 = lambda h: math.log2(max(h, 0.5))
PREF_H = ['tgsc', 'app:fraterworks', 'app:premiere peau', 'app:scentspiracy', 'app:perfumersworld', 'perfumate']
def pref(d, order):
    for o in order:
        if o in d: return d[o]
    return d[sorted(d)[0]]
HM = {
    'TGSC primero (tal cual)': lambda d: L2(pref(d, PREF_H)),
    'Tienda primero (Fraterworks…)': lambda d: L2(pref(d, PREF_H[1:] + ['tgsc'])),
    'Media de los log2 (geométrica)': lambda d: st.mean(L2(v) for v in d.values()),
    'Mediana': lambda d: L2(st.median(d.values())),
    'Media aritmética en horas': lambda d: L2(st.mean(d.values())),
    'Máximo': lambda d: L2(max(d.values())),
    'Mínimo': lambda d: L2(min(d.values())),
}
rep += ['# Banco de métodos sobre la hoja maestra', '',
        '*Generado por `migracion-v3/maestra/pruebas/metodos.py` a partir de `afirmaciones.csv`. Solo prueba: no decide nada ni toca la app.*', '',
        'Cada afirmación vota con su **origen**: lo que la app o tu laboratorio copian de TGSC vota como TGSC, y las horas de PerfuMate '
        'que son idénticas a las de TGSC no votan (%d materiales). Se prueban todos los métodos y se guardan todos (pedido del 2026-12-03).' % copias, '',
        '## Horas en tira', '']
srcs = collections.Counter(o for d in H.values() for o in d)
rep += ['Fuentes con cifra (una por material): ' + '; '.join('%s %d' % x for x in sorted(srcs.items(), key=lambda x: (-x[1], x[0]))) + '.',
        'Fabricantes (examen, no votan): %d materiales (%s).' % (len(HB), ', '.join('%s %d' % x for x in sorted(collections.Counter(o for v in HB.values() for _, _, o in v).items()))), '']
# Examen 1: el fabricante de la molécula como verdad. Cifra exacta: error en log2; cota («más de N h»): acierto.
errs = collections.defaultdict(dict); hits = collections.defaultdict(list); nb = 0
for k, fb in sorted(HB.items()):
    d = H.get(k)
    if not d: continue
    for mname, f in HM.items():
        p = f(d)
        for h, rel, o in fb:
            if rel == '=': errs[mname][k + o] = abs(p - L2(h))
            else: hits[mname].append((p >= L2(h)) if rel == '>' else (p <= L2(h)))
neq = len(next(iter(errs.values()))) if errs else 0
nbo = len(next(iter(hits.values()))) if hits else 0
rep += ['### Examen 1: contra la ficha del fabricante', '',
        'Para cada material con ficha de su fabricante (Givaudan, Kao, Takasago, Bedoukian…), cada método predice con las demás fuentes. '
        'Cifras exactas: %d; cotas («más de N h»): %d.' % (neq, nbo), '']
if neq >= 5:
    t, rkh = table(errs, 'escalones de log2: 1 = el doble o la mitad')
    rep += t + ['']
if nbo:
    rep += ['Cotas del fabricante que cumple cada método: ' + '; '.join('%s %.0f %%' % (m, 100 * sum(v) / len(v)) for m, v in sorted(hits.items(), key=lambda x: (-sum(x[1]) / len(x[1]), x[0]))) + '.', '']
# Examen 2: dejar una fuente fuera, en los materiales con 3 o más fuentes independientes
loo = collections.defaultdict(dict)
tri = [k for k, d in H.items() if len(d) >= 3]
for k in sorted(tri):
    d = H[k]
    for hid in sorted(d):
        rest = {o: v for o, v in d.items() if o != hid}
        for mname, f in HM.items(): loo[mname][k + hid] = abs(f(rest) - L2(d[hid]))
rep += ['### Examen 2: dejar una fuente fuera', '', 'Materiales con 3 o más fuentes independientes: **%d**.' % len(tri), '']
if len(tri) >= 5:
    t, _ = table(loo, 'log2'); rep += t + ['']
else:
    rep += ['Muy pocos para comparar.', '']
pairs = []
for a in sorted(srcs):
    for b in sorted(srcs):
        if a < b:
            o = [k for k, d in H.items() if a in d and b in d]
            if len(o) >= 8: pairs.append('%s–%s: %d en común, a %.2f escalones de log2 de media' % (a, b, len(o), st.mean(abs(L2(H[k][a]) - L2(H[k][b])) for k in o)))
if pairs: rep += ['Acuerdo de dos en dos: ' + '; '.join(pairs) + '.', '']

# ======================================================================== FUERZA
WORDS = ['low', 'medium', 'high', 'very high', 'very_high', 'extremely high', 'extremely_high']
WI = {'low': 1, 'medium': 2, 'high': 3, 'very high': 4, 'very_high': 4, 'extremely high': 5, 'extremely_high': 5}
F = collections.defaultdict(dict)
for c in CL:
    k = c['material_id']; v = c['valor'].strip().lower()
    if c['campo'] == 'impacto' and num(v) is not None and c['origen'] == 'perfumate': F[k].setdefault('PerfuMate', num(v))
    elif c['campo'] in ('fuerza_palabra', 'fuerza_palabra_lab') and v in WI:
        F[k].setdefault('TGSC' if c['origen'] == 'tgsc' else 'Tiendas (palabra)', WI[v])
    elif c['campo'] == 'umbral' and num(v):
        F[k].setdefault('Umbral (odt-ml)', -math.log10(num(v)))
pm = {k: d['PerfuMate'] for k, d in F.items() if 'PerfuMate' in d}
def calib(name):
    o = [k for k, d in F.items() if name in d and 'PerfuMate' in d]
    if name in ('TGSC', 'Tiendas (palabra)'):
        mp = {w: st.median([F[k]['PerfuMate'] for k in o if F[k][name] == w]) for w in sorted({F[k][name] for k in o})}
        return (lambda x: mp.get(x, None)), mp, len(o)
    if len(o) < 8: return None, None, len(o)
    lr = st.linear_regression([F[k][name] for k in o], [F[k]['PerfuMate'] for k in o])
    return (lambda x: min(10, max(1, lr.slope * x + lr.intercept))), lr, len(o)
CAL = {'PerfuMate': (lambda x: x)}
rep += ['## Fuerza', '']
info = []
for n in ('TGSC', 'Tiendas (palabra)', 'Umbral (odt-ml)'):
    f, par, no = calib(n)
    if f:
        CAL[n] = f
        info.append('%s (%d en común con PerfuMate): %s' % (n, no, ', '.join('%s → %.1f' % ({1: 'low', 2: 'medium', 3: 'high', 4: 'very high', 5: 'extremely high'}[w], v) for w, v in par.items()) if isinstance(par, dict) else 'recta, pendiente %.2f por cada orden de magnitud del umbral' % par.slope))
rep += ['Escala común: el impacto de PerfuMate (1-10). Calibración de cada fuente contra él: ' + '; '.join(info) + '.', '']
FC = {k: {n: CAL[n](v) for n, v in d.items() if n in CAL and CAL[n](v) is not None} for k, d in F.items()}
FRAC = {'PerfuMate': lambda x: x, 'TGSC': lambda x: 10 * x / 4, 'Tiendas (palabra)': lambda x: 10 * x / 4}
ASSUMED = {'PerfuMate': 1.0, 'TGSC': 1.4, 'Tiendas (palabra)': 1.6, 'Umbral (odt-ml)': 1.8}
PREF_F = ['PerfuMate', 'TGSC', 'Tiendas (palabra)', 'Umbral (odt-ml)']
FM = {
    'Fracción (sin calibrar), media': lambda k, ns: st.mean(FRAC[n](F[k][n]) for n in ns if n in FRAC) if any(n in FRAC for n in ns) else None,
    'Calibrada, media': lambda k, ns: st.mean(FC[k][n] for n in ns),
    'Calibrada, mediana': lambda k, ns: st.median(FC[k][n] for n in ns),
    'PerfuMate primero; las demás rellenan': lambda k, ns: FC[k][next(n for n in PREF_F if n in ns)],
    'Ponderada por margen supuesto': lambda k, ns: sum(FC[k][n] / ASSUMED[n] ** 2 for n in ns) / sum(1 / ASSUMED[n] ** 2 for n in ns),
}
B = {}
if os.path.exists(A.bierling):
    cas2k = collections.defaultdict(set)
    for k, m in MAT.items():
        for c in [m['cas']] + m['otros_cas'].split():
            if c: cas2k[c].add(k)
    for r in csv.DictReader(open(A.bierling, encoding='utf-8')):
        for k in cas2k.get(r['cas'].strip(), ()): B[k] = num(r['intensidad_mediana_1_100'])
    rep += ['### Examen: el panel de Bierling 2025 (intensidad 1-100, no vota)', '']
    rows = []
    for mname, f in FM.items():
        ks = sorted(k for k in B if k in FC and FC[k])
        pr = [(f(k, sorted(FC[k])), B[k]) for k in ks]
        pr = [(p, b) for p, b in pr if p is not None]
        if len(pr) >= 5: rows.append((spearman([p for p, _ in pr], [b for _, b in pr]), mname, len(pr)))
    for n in PREF_F:
        ks = sorted(k for k in B if n in FC.get(k, {}))
        if len(ks) >= 5: rows.append((spearman([FC[k][n] for k in ks], [B[k] for k in ks]), 'Solo ' + n, len(ks)))
    rep += ['| método o fuente | materiales tuyos con dato y panel | Spearman con el panel |', '|---|---|---|']
    rep += ['| %s | %d | %.2f |' % (m, n, s) for s, m, n in sorted(rows, key=lambda x: (-x[0], x[1]))]
    rep += ['', 'Spearman: 1 = ordena las moléculas como el panel; 0 = nada que ver. Muestras pequeñas: orientativo.', '']
else:
    rep += ['Sin el panel de Bierling 2025 (`--bierling`): está en la PR #127, `migracion-v3/web/fuerza/externas/`.', '']
loo = collections.defaultdict(dict)
tri = sorted(k for k, d in FC.items() if len(d) >= 3)
for k in tri:
    for hid in sorted(FC[k]):
        ns = sorted(n for n in FC[k] if n != hid)
        for mname, f in FM.items():
            if mname.startswith('Fracción'):
                if hid in FRAC and any(n in FRAC for n in ns): loo[mname][k + hid] = abs(f(k, ns) - FRAC[hid](F[k][hid]))
            else: loo[mname][k + hid] = abs(f(k, ns) - FC[k][hid])
rep += ['### Dejar una fuente fuera', '', 'Materiales tuyos con 3 o más fuentes de fuerza: **%d**.' % len(tri), '']
if len(tri) >= 5:
    common = set.intersection(*[set(v) for v in loo.values()])
    t, _ = table({m: {k: v for k, v in e.items() if k in common} for m, e in loo.items()}, 'puntos sobre 10'); rep += t + ['']
rep += ['Fuentes de fuerza: ' + '; '.join('%s %d' % (n, sum(1 for d in FC.values() if n in d)) for n in PREF_F) + '; materiales con alguna: %d de %d.' % (sum(1 for d in FC.values() if d), len(MAT)), '']

# ======================================================================== USO
def top_pct(v):
    """El tope (máximo) de un uso tal como lo escribe la fuente: «0.1% - 5%» → 5; «máx 8» → 8; «Up to 10%» → 10."""
    s = (v or '').replace(',', '.')
    m = re.search(r'máx\s+([\d.]+)', s)
    if m: return num(m.group(1))
    if re.search(r'máx\s+—', s): return None
    xs = [num(x) for x in re.findall(r'(\d+(?:\.\d+)?)\s*%?', s)]
    xs = [x for x in xs if x is not None and 0 < x <= 100]
    return max(xs) if xs else None
U = collections.defaultdict(dict); UF = collections.defaultdict(dict); P95 = {}
for c in CL:
    k = c['material_id']
    if c['campo'] == 'uso_p95':
        x = top_pct(c['valor'])
        if x and 'perfume fino' in c['unidad_base']: P95[k] = x
        continue
    if c['campo'] != 'uso' or 'concentrado' not in c['unidad_base']: continue
    x = top_pct(c['valor'])
    if not x: continue
    o = c['origen']
    if o in ('casas', 'takasago'): UF[k].setdefault(o, x)
    else: U[k].setdefault(o, x)
UM = {
    'TGSC primero': lambda d: L2(pref(d, ['tgsc'] + sorted(d))),
    'Laboratorio primero': lambda d: L2(pref(d, ['laboratorio'] + sorted(d))),
    'Mediana de los topes': lambda d: L2(st.median(d.values())),
    'Media geométrica de los topes': lambda d: st.mean(L2(v) for v in d.values()),
    'El tope más alto': lambda d: L2(max(d.values())),
    'El tope más bajo': lambda d: L2(min(d.values())),
}
rep += ['## Uso habitual (tope, % en concentrado)', '',
        'Se compara el **tope** de cada fuente (el máximo de su rango) solo entre fuentes que hablan de %% en concentrado; las de producto terminado o sin base declarada no entran. Fuentes: %s.' % '; '.join('%s %d' % x for x in sorted(collections.Counter(o for d in U.values() for o in d).items(), key=lambda x: (-x[1], x[0]))[:8]), '']
errs = collections.defaultdict(dict)
for k, fb in sorted(UF.items()):
    if k not in U: continue
    for mname, f in UM.items():
        for o, x in fb.items(): errs[mname][k + o] = abs(f(U[k]) - L2(x))
rep += ['### Examen: contra el uso que da el fabricante (Givaudan, Symrise, Kao, Takasago…)', '', 'Materiales: %d.' % len({k[:36] for k in next(iter(errs.values()), {})}), '']
if errs and len(next(iter(errs.values()))) >= 5:
    t, _ = table(errs, 'log2: 1 = el doble o la mitad'); rep += t + ['']
pp = sorted(k for k in P95 if k in U)
if len(pp) >= 5:
    med = [st.median(U[k].values()) for k in pp]
    rep += ['RIFM, percentil 95 en perfume fino frente a la mediana de los topes en concentrado (%d materiales): Spearman %.2f. '
            'No se convierte una base en otra; solo se mira si ordenan igual.' % (len(pp), spearman([P95[k] for k in pp], med)), '']

# ======================================================================== resumen por material (todas las cifras de todos los métodos)
OUT = []
for k, m in sorted(MAT.items(), key=lambda x: x[1]['nombre']):
    r = {'id': k, 'nombre': m['nombre'], 'tipo': m['tipo']}
    d = H.get(k, {})
    r['horas_fuentes'] = '; '.join('%s %g' % (o, v) for o, v in sorted(d.items()))
    for mname, f in HM.items(): r['horas · ' + mname] = '%.0f' % (2 ** f(d)) if d else ''
    fc = FC.get(k, {})
    r['fuerza_fuentes'] = '; '.join('%s %.1f' % (n, v) for n, v in sorted(fc.items()))
    for mname, f in FM.items():
        v = f(k, sorted(fc)) if fc else None
        r['fuerza · ' + mname] = '%.1f' % v if v is not None else ''
    u = U.get(k, {})
    r['uso_fuentes'] = '; '.join('%s %g' % (o, v) for o, v in sorted(u.items()))
    for mname, f in UM.items(): r['uso · ' + mname] = '%.3g' % (2 ** f(u)) if u else ''
    OUT.append(r)
with open(os.path.join(HERE, 'metodos-por-material.csv'), 'w', newline='', encoding='utf-8') as fh:
    w = csv.DictWriter(fh, fieldnames=list(OUT[0]), lineterminator='\n'); w.writeheader(); w.writerows(OUT)
open(os.path.join(HERE, 'resultados.md'), 'w', encoding='utf-8').write('\n'.join(rep) + '\n')
print('\n'.join(rep))
