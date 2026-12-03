# Banco de métodos para juntar fuentes que discrepan (fuerza y horas de tira).
# Prueba «dejar una fuente fuera»: para cada material con 3 fuentes, se esconde una y se predice con las
# otras dos; gana el método que menos falla. Solo lee; determinista. Se vuelve a correr cuando entren
# fuentes nuevas (tarea A) para ver si el ganador sigue siéndolo.
# Uso: python3 -I metodos.py <pyrfume-data> <perfumate.sqlite3> <materials.csv> <carpeta-salida>
import random, csv, sqlite3, statistics as st, sys, collections, math, os, re

P, SQL, MAT, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3], sys.argv[4]
WORDS = ['low', 'medium', 'high', 'very high']
CAP = 400.0  # TGSC y Fraterworks no pasan de 400 h

def ncas(c):
    c = (c or '').strip()
    return c if re.fullmatch(r'\d{2,7}-\d\d-\d', c) else ''

# ---------- lectura de fuentes (valor en su escala original, por CAS)
pm_imp, pm_h = {}, {}
for cas, imp, h in sqlite3.connect(SQL).execute('select cas, impact, substantivity_hours from materials'):
    for c in re.split(r'[;,]', cas or ''):
        c = ncas(c)
        if not c: continue
        if imp is not None: pm_imp.setdefault(c, float(imp))
        if h: pm_h.setdefault(c, min(float(h), CAP))
id2cas = {}
for r in csv.DictReader(open(P + 'goodscents/stimuli.csv')):
    if ncas(r['Stimulus']): id2cas.setdefault(r['TGSC ID'], ncas(r['Stimulus']))
tg_w, tg_h = {}, {}
for r in csv.DictReader(open(P + 'goodscents/data_rw_odor.csv')):
    c = id2cas.get(r['TGSC ID'])
    if not c: continue
    if r['Strength'] in WORDS: tg_w.setdefault(c, r['Strength'])
    if r['Substantivity (Hours)']: tg_h.setdefault(c, min(float(r['Substantivity (Hours)']), CAP))
kcas = {r['CID']: ncas(r['CAS']) for r in csv.DictReader(open(P + 'keller_2016/molecules.csv'))}
stim = {r['Stimulus']: (kcas.get(r['CIDs'], ''), float(r['Concentration'])) for r in csv.DictReader(open(P + 'keller_2016/stimuli.csv'))}
hi = {}
for s, (c, k) in stim.items():
    if c and (c not in hi or k > stim[hi[c]][1]): hi[c] = s
want = {s: c for c, s in hi.items()}
kv = collections.defaultdict(list)
for r in csv.DictReader(open(P + 'keller_2016/behavior.csv')):
    if r['MeasurementValue'] == 'HOW STRONG IS THE SMELL?' and r['Stimulus'] in want and r['Value'] not in ('', 'NA'):
        kv[want[r['Stimulus']]].append(float(r['Value']))
kel = {c: st.median(v) for c, v in kv.items() if len(v) >= 10}
fw_h = {}
for r in csv.DictReader(open(MAT)):
    if r['tenacity_hours'] and r['tenacity_source'].startswith('Fraterworks') and ncas(r['cas']):
        fw_h.setdefault(ncas(r['cas']), min(float(r['tenacity_hours']), CAP))

# ---------- calibración de cada fuente a la escala común
def fit(xs, ys):
    lr = st.linear_regression(xs, ys); return lambda x: lr.slope * x + lr.intercept

def word_map(ref):
    ov = [c for c in tg_w if c in ref]
    m = {w: st.median([ref[c] for c in ov if tg_w[c] == w]) for w in WORDS if any(tg_w[c] == w for c in ov)}
    if 'low' not in m: m['low'] = 2 * m['medium'] - m['high']
    return m

VARS = {}
# Fuerza: escala común = impacto de PerfuMate (1-10).
wm = word_map(pm_imp)
ko = [c for c in kel if c in pm_imp]; kf = fit([kel[c] for c in ko], [pm_imp[c] for c in ko])
VARS['fuerza'] = {
    'unidad': 'puntos sobre 10',
    'raw': {'PerfuMate': pm_imp, 'TGSC': {c: WORDS.index(w) for c, w in tg_w.items()}, 'Keller 2016': kel},
    'cal': {'PerfuMate': dict(pm_imp), 'TGSC': {c: wm[w] for c, w in tg_w.items()},
            'Keller 2016': {c: min(10, max(1, kf(v))) for c, v in kel.items()}},
    # «fracción»: cada escala a 1-10 sin calibrar
    'frac': {'PerfuMate': dict(pm_imp), 'TGSC': {c: 10 * (WORDS.index(w) + 1) / 4 for c, w in tg_w.items()},
             'Keller 2016': {c: max(1, v / 10) for c, v in kel.items()}},
    'trust': ['PerfuMate', 'TGSC', 'Keller 2016'],
}
# Horas: escala común = log2(horas). Todas las fuentes ya están en horas; la calibración corrige sesgo.
L = lambda d: {c: math.log2(max(v, 0.5)) for c, v in d.items()}
hsrc = {'PerfuMate': L(pm_h), 'TGSC': L(tg_h), 'Fraterworks': L(fw_h)}
ref = hsrc['TGSC']
cal_h = {}
for n, d in hsrc.items():
    o = [c for c in d if c in ref]
    cal_h[n] = d if n == 'TGSC' or len(o) < 10 else {c: fit([d[x] for x in o], [ref[x] for x in o])(v) for c, v in d.items()}
VARS['horas'] = {
    'unidad': 'escalones de log2 (1 = el doble o la mitad de horas)',
    'raw': {n: {c: 2 ** v for c, v in d.items()} for n, d in hsrc.items()},
    'cal': cal_h,
    'frac': hsrc,  # «sin calibrar»: horas tal cual, en log2
    'lin': {n: {c: 2 ** v for c, v in d.items()} for n, d in hsrc.items()},  # media aritmética en horas
    'trust': ['TGSC', 'Fraterworks', 'PerfuMate'],
}

# ---------- fiabilidad medida (sombrero de tres esquinas) sobre lo calibrado
def hat(cal, names):
    tri = [c for c in cal[names[0]] if all(c in cal[n] for n in names)]
    if len(tri) < 15: return None, len(tri)
    v = lambda a, b: st.pvariance([cal[a][c] - cal[b][c] for c in tri])
    a, b, k = names
    s = {a: (v(a, b) + v(a, k) - v(b, k)) / 2, b: (v(a, b) + v(b, k) - v(a, k)) / 2, k: (v(a, k) + v(b, k) - v(a, b)) / 2}
    return {n: max(x, 0.05) for n, x in s.items()}, len(tri)

# ---------- métodos: reciben [(fuente, valor_cal, valor_frac)] y devuelven una cifra en la escala común
def methods(V, var):
    names = list(V['cal'])
    sig, _ = hat(V['cal'], names)
    assumed = {'fuerza': {'PerfuMate': 1.0, 'TGSC': 1.4, 'Keller 2016': 1.5},
               'horas': {'TGSC': 1.0, 'Fraterworks': 1.2, 'PerfuMate': 1.2}}[var]
    M = {
        'Fracción / sin calibrar (media)': lambda xs: st.mean(f for _, _, f in xs),
        'Calibrada, media simple': lambda xs: st.mean(v for _, v, _ in xs),
        'Calibrada, mediana': lambda xs: st.median(v for _, v, _ in xs),
        'Calibrada, fuente preferida': lambda xs: min(xs, key=lambda t: V['trust'].index(t[0]))[1],
        'Calibrada, ponderada por margen supuesto': lambda xs: sum(v / assumed[n] ** 2 for n, v, _ in xs) / sum(1 / assumed[n] ** 2 for n, _, _ in xs),
    }
    if sig:
        M['Calibrada, ponderada por fiabilidad medida'] = lambda xs: sum(v / sig[n] for n, v, _ in xs) / sum(1 / sig[n] for n, _, _ in xs)
    if var == 'horas':
        M['Horas tal cual, media aritmética'] = None  # se calcula aparte
    return M, sig

rep = ['# Banco de métodos · fuerza y horas de tira', '',
       'Prueba: para cada material con las tres fuentes, se esconde una y se predice con las otras dos (en la escala',
       'común, ya calibrada). Error = media de |predicción − valor escondido|. Menos es mejor. Todos los métodos se',
       'miden sobre los mismos materiales. La calibración usa todos los datos (lectura de la sesión: favorece un poco',
       'a los métodos calibrados; con más fuentes se separará en dos mitades).', '']
summary = []
for var, V in VARS.items():
    names = list(V['cal'])
    tri = sorted(c for c in V['cal'][names[0]] if all(c in V['cal'][n] for n in names))
    M, sig = methods(V, var)
    rep += [f'## {var.capitalize()} ({V["unidad"]})', '',
            'Fuentes: ' + '; '.join(f'{n} {len(V["cal"][n])}' for n in names) + f'. Con las tres: **{len(tri)}**.', '']
    if sig:
        rep += ['Fiabilidad medida (error propio de cada fuente): ' + '; '.join(f'{n} ±{math.sqrt(s):.1f}' for n, s in sig.items()) + '.', '']
    if len(tri) < 15:
        rep += ['**Muy pocos materiales con las tres fuentes: no se puede comparar todavía.**', '']
        # aun así, el acuerdo de dos en dos
        for i, a in enumerate(names):
            for b in names[i + 1:]:
                o = [c for c in V['cal'][a] if c in V['cal'][b]]
                if len(o) >= 10:
                    rep.append(f'- {a}–{b}: {len(o)} en común, diferencia media {st.mean(abs(V["cal"][a][c] - V["cal"][b][c]) for c in o):.2f}.')
        rep.append(''); continue
    errs = collections.defaultdict(list)
    for c in tri:
        for hid in names:
            rest = [(n, V['cal'][n][c], V['frac'][n][c]) for n in names if n != hid]
            truth = V['cal'][hid][c]
            for mn, f in M.items():
                if f is None:
                    p = math.log2(max(st.mean(V['lin'][n][c] for n, _, _ in rest), 0.5))
                    errs[mn].append(abs(p - V['frac'][hid][c]))
                elif mn.startswith('Fracción'):
                    errs[mn].append(abs(f(rest) - V['frac'][hid][c]))
                else:
                    errs[mn].append(abs(f(rest) - truth))
    rk = sorted(errs, key=lambda m: st.mean(errs[m]))
    # ¿El ganador gana de verdad? Remuestreo por material (2000 veces, semilla fija): % de veces que gana.
    rnd = random.Random(0); k = len(names); nm = len(tri)
    def wins(a, b):
        w = 0
        for _ in range(2000):
            idx = [rnd.randrange(nm) for _ in range(nm)]
            ea = sum(errs[a][i * k + j] for i in idx for j in range(k)); eb = sum(errs[b][i * k + j] for i in idx for j in range(k))
            w += ea < eb
        return 100 * w / 2000
    rep += ['| puesto | método | error medio | error mediano | gana el 1.º en |', '|---|---|---|---|---|']
    for i, m in enumerate(rk, 1):
        rep.append(f'| {i} | {m} | {st.mean(errs[m]):.2f} | {st.median(errs[m]):.2f} | ' + ('—' if i == 1 else f'{wins(rk[0], m):.0f} %') + ' |')
    rep += ['', '«gana el 1.º en»: de 2000 remuestreos de los materiales, en cuántos el primero falla menos que ese método. Por debajo de 95 % no hay ganador claro.']
    rep.append('')
    summary.append((var, rk[0], st.mean(errs[rk[0]])))

# ---------- el sesgo de lo copiado: PerfuMate frente a TGSC cuando las horas coinciden y cuando no
cp = [c for c in pm_h if c in tg_h]
same = {c for c in cp if abs(pm_h[c] - tg_h[c]) < 1e-9}
ov = [c for c in pm_imp if c in tg_w]
rep += ['## Lo copiado', '',
        f'PerfuMate y TGSC comparten horas en {len(cp)} CAS; **{len(same)} idénticas**. Acuerdo de la fuerza en los',
        'dos grupos (diferencia media entre el impacto y la palabra calibrada):', '']
for lab, grp in (('horas idénticas (probable copia)', [c for c in ov if c in same]), ('horas distintas', [c for c in ov if c in cp and c not in same])):
    if grp: rep.append(f'- {lab}: {len(grp)} CAS, diferencia media {st.mean(abs(pm_imp[c] - wm[tg_w[c]]) for c in grp):.2f}.')
rep.append('')
rep += ['## Ganador por variable', ''] + [f'- **{v}:** {m} (error medio {e:.2f}).' for v, m, e in summary]
os.makedirs(OUT, exist_ok=True)
open(OUT + '/metodos-resultados.md', 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep))
