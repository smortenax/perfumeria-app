# Prueba del método de fuerza única (tarea B de docs-v3/tareas/2026-12-03-mejoras-pendientes.md).
# Solo lee; no escribe en v3/datos/. Determinista.
# Uso: python3 -I prueba.py <pyrfume-data> <perfumate.sqlite3> <materials.csv> <carpeta-salida>
# pyrfume-data: checkout de github.com/pyrfume/pyrfume-data (goodscents, keller_2016).
import csv, sqlite3, statistics as st, sys, collections, math, os

P, SQL, MAT, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3], sys.argv[4]
WORDS = ['low', 'medium', 'high', 'very high']

def norm_cas(c):
    c = (c or '').strip()
    return c if c and c[0].isdigit() and c.count('-') == 2 else ''

def rank(v):
    s = sorted(range(len(v)), key=lambda i: v[i]); r = [0.0] * len(v); i = 0
    while i < len(s):
        j = i
        while j + 1 < len(s) and v[s[j + 1]] == v[s[i]]: j += 1
        for k in range(i, j + 1): r[s[k]] = (i + j) / 2 + 1
        i = j + 1
    return r

def spearman(a, b):
    if len(a) < 3: return float('nan')
    return st.correlation(rank(a), rank(b))

# --- Fuente 1: PerfuMate, impacto 1-10, por CAS (mediana si hay varias fichas con el mismo CAS)
pm = collections.defaultdict(list); pm_hours = {}
for cas, imp, hrs in sqlite3.connect(SQL).execute('select cas, impact, substantivity_hours from materials where impact is not null'):
    for c in (cas or '').replace(';', ',').split(','):
        c = norm_cas(c)
        if c:
            pm[c].append(imp)
            if hrs is not None: pm_hours.setdefault(c, hrs)
pm = {c: st.median(v) for c, v in pm.items()}

# --- Fuente 2: TGSC, palabra de 4 niveles, por CAS (Pyrfume goodscents)
tg_id2cas = {}
for r in csv.DictReader(open(P + 'goodscents/stimuli.csv')):
    c = norm_cas(r['Stimulus'])
    if c: tg_id2cas.setdefault(r['TGSC ID'], c)
tg, tg_hours = {}, {}
for r in csv.DictReader(open(P + 'goodscents/data_rw_odor.csv')):
    c = tg_id2cas.get(r['TGSC ID'])
    if not c: continue
    if r['Strength'] in WORDS: tg.setdefault(c, r['Strength'])
    if r['Substantivity (Hours)']: tg_hours.setdefault(c, float(r['Substantivity (Hours)']))

# --- Fuente 3: Keller 2016, panel de 55 personas, «HOW STRONG IS THE SMELL?» 0-100,
# a la concentración más alta probada de cada molécula (mediana de los sujetos).
kcas = {r['CID']: norm_cas(r['CAS']) for r in csv.DictReader(open(P + 'keller_2016/molecules.csv'))}
kstim = {}
for r in csv.DictReader(open(P + 'keller_2016/stimuli.csv')):
    kstim[r['Stimulus']] = (kcas.get(r['CIDs'], ''), float(r['Concentration']))
best = {}
for s, (c, conc) in kstim.items():
    if c and (c not in best or conc > kstim[best[c]][1]): best[c] = s
want = {s: c for c, s in best.items()}
kv = collections.defaultdict(list)
for r in csv.DictReader(open(P + 'keller_2016/behavior.csv')):
    if r['MeasurementValue'] == 'HOW STRONG IS THE SMELL?' and r['Stimulus'] in want and r['Value'] not in ('', 'NA'):
        kv[want[r['Stimulus']]].append(float(r['Value']))
kl = {c: st.median(v) for c, v in kv.items() if len(v) >= 10}

rep = []
def say(s=''): rep.append(s)
say('# Prueba del método de fuerza · resultados')
say()
say(f'Fuentes leídas: PerfuMate {len(pm)} CAS con impacto; TGSC {len(tg)} CAS con palabra; Keller 2016 {len(kl)} CAS con intensidad de panel.')

# --- 1. ¿Copia PerfuMate a TGSC? Mismas horas exactas en el mismo CAS
both_h = [c for c in pm_hours if c in tg_hours]
same_h = sum(1 for c in both_h if abs(pm_hours[c] - tg_hours[c]) < 1e-9)
say()
say('## 1. ¿Son independientes PerfuMate y TGSC?')
say(f'Horas de tira: {len(both_h)} CAS con dato en las dos; **{same_h} idénticas** ({100*same_h/max(1,len(both_h)):.0f} %).')

# --- 2. Calibración: impacto de PerfuMate por palabra de TGSC
ov = [c for c in pm if c in tg]
say()
say('## 2. Calibración palabra → 1-10 (CAS con las dos)')
say(f'{len(ov)} CAS en común. Spearman impacto–palabra: **{spearman([pm[c] for c in ov], [WORDS.index(tg[c]) for c in ov]):.2f}**.')
say()
say('| Palabra TGSC | n | mediana impacto | media | desviación | 1-10 que da la fracción |')
say('|---|---|---|---|---|---|')
cal = {}
for i, w in enumerate(WORDS):
    v = [pm[c] for c in ov if tg[c] == w]
    if v:
        sd = st.pstdev(v) if len(v) > 1 else float('nan')
        cal[w] = (st.median(v), sd, len(v))
        say(f'| {w} | {len(v)} | {st.median(v):g} | {st.mean(v):.1f} | {sd:.1f} | {10*(i+1)/4:g} |')
    else:
        say(f'| {w} | 0 | — | — | — | {10*(i+1)/4:g} |')
say()
say('Distribución completa (impacto → nº de CAS por palabra):')
say()
say('| impacto | ' + ' | '.join(WORDS) + ' |')
say('|---|' + '---|' * len(WORDS))
for k in range(1, 11):
    say(f'| {k} | ' + ' | '.join(str(sum(1 for c in ov if tg[c] == w and round(pm[c]) == k)) for w in WORDS) + ' |')

# --- 3. Keller frente a las otras dos
say()
say('## 3. El panel de Keller frente a las otras dos')
for name, src, f in (('PerfuMate', pm, lambda x: x), ('TGSC', tg, WORDS.index)):
    o = [c for c in kl if c in src]
    say(f'- Keller–{name}: {len(o)} CAS en común, Spearman **{spearman([kl[c] for c in o], [f(src[c]) for c in o]):.2f}**.')
tri = [c for c in kl if c in pm and c in tg]
say(f'- Las tres a la vez: {len(tri)} CAS.')

# --- 4. Margen de cada fuente (en puntos de 1-10)
# Palabra: la desviación medida en la calibración (media de los grupos con n>=5).
# PerfuMate: medio punto por redondeo + margen de fuente sin método publicado (1 punto, a decidir).
# Keller: se pasa a 1-10 por regresión de rangos contra PerfuMate; margen = error de esa regresión.
# Desviación conjunta (ponderada por n) de los grupos con datos.
_g = [(s, n) for (m, s, n) in cal.values() if n > 1]
word_sd = math.sqrt(sum(s * s * n for s, n in _g) / sum(n for s, n in _g)) if _g else 2.0
# «low» no aparece en el cruce: se extrapola un escalón por debajo de «medium» (supuesto, marcado).
if 'low' not in cal and 'medium' in cal and 'high' in cal:
    cal['low'] = (cal['medium'][0] - (cal['high'][0] - cal['medium'][0]), float('nan'), 0)
    say(); say(f"«low» no sale en el cruce: se toma **{cal['low'][0]:g}** (un escalón por debajo de «medium»; supuesto).")
PM_SD = 1.0
say()
say('## 4. Márgenes que usa la prueba (puntos sobre 10)')
say(f'- PerfuMate: **±{PM_SD:g}** (supuesto: escala fina, fuente sin método publicado). *Lo decide el usuario.*')
say(f'- Palabra de TGSC: **±{word_sd:.1f}** (medido: dispersión del impacto dentro de cada palabra).')
ko = sorted(c for c in kl if c in pm)
if len(ko) >= 20:
    xs = [kl[c] for c in ko]; ys = [pm[c] for c in ko]
    lr = st.linear_regression(xs, ys)
    resid = st.pstdev([ys[i] - (lr.slope * xs[i] + lr.intercept) for i in range(len(xs))])
    k_sd = math.sqrt(max(resid**2 - PM_SD**2, 0.25))
    say(f'- Keller: impacto ≈ {lr.slope:.3f} × intensidad + {lr.intercept:.2f}; **±{k_sd:.1f}** (residuo de la recta, menos el margen de PerfuMate).')
else:
    lr = None; k_sd = None

# --- 4b. Fiabilidad medida de cada fuente (sombrero de tres esquinas):
# con tres fuentes sobre los mismos CAS, var(a-b) = σa² + σb², y se despeja cada σ.
if lr and len(tri) >= 30:
    a = {c: pm[c] for c in tri}; b = {c: cal[tg[c]][0] for c in tri}; k = {c: lr.slope * kl[c] + lr.intercept for c in tri}
    v = lambda x, y: st.pvariance([x[c] - y[c] for c in tri])
    ab, ak, bk = v(a, b), v(a, k), v(b, k)
    sig = {'PerfuMate': (ab + ak - bk) / 2, 'TGSC (palabra)': (ab + bk - ak) / 2, 'Keller 2016': (ak + bk - ab) / 2}
    say()
    say(f'## 4b. Fiabilidad medida (sombrero de tres esquinas, {len(tri)} CAS con las tres)')
    say('Error propio de cada fuente, en puntos sobre 10 (un valor negativo o casi cero quiere decir que esa fuente comparte error con otra, no que sea perfecta):')
    say()
    for n_, x in sig.items():
        say(f'- {n_}: ' + (f'±{math.sqrt(x):.1f}' if x > 0 else f'varianza {x:.2f} (no se puede despejar)'))

# --- 5. Combinar para los materiales comunes de la app
def combine(vals):
    w = [1 / s**2 for v, s, _ in vals]
    m = sum(v * wi for (v, s, _), wi in zip(vals, w)) / sum(w)
    return m, math.sqrt(1 / sum(w))

rows = []
for r in csv.DictReader(open(MAT)):
    if r['owner_id']: continue
    c = norm_cas(r['cas'])
    vals = []
    imp = r['impact'] or (pm.get(c) if c else None)
    if imp not in (None, ''): vals.append((float(imp), PM_SD, 'PerfuMate'))
    word = (r['strength'] or '').replace('_', ' ') or (tg.get(c) if c else '')
    pm_copy = c and c in pm_hours and c in tg_hours and abs(pm_hours[c] - tg_hours[c]) < 1e-9
    if word in cal:
        vals.append((cal[word][0], word_sd, 'TGSC' + (' (dudosa: PerfuMate copia sus horas)' if pm_copy and imp else '')))
    if lr and c in kl:
        vals.append((min(10, max(1, lr.slope * kl[c] + lr.intercept)), k_sd, 'Keller 2016'))
    indep = [v for v in vals if 'dudosa' not in v[2]]
    if indep:
        m, sd = combine(indep)
        spread = max(v for v, _, _ in indep) - min(v for v, _, _ in indep)
        est = len(indep) == 1 or spread > 3
        rows.append([r['id'], r['name'], c, r['impact'], word, f'{m:.1f}', f'{sd:.1f}', len(indep),
                     'sí' if est else 'no', ' | '.join(f'{n}: {v:.1f} ±{s:.1f}' for v, s, n in vals)])
    else:
        rows.append([r['id'], r['name'], c, r['impact'], word, '', '', 0, '', ''])

os.makedirs(OUT, exist_ok=True)
with open(OUT + '/fuerza-prueba.csv', 'w', newline='') as f:
    wr = csv.writer(f); wr.writerow(['id', 'name', 'cas', 'impact_app', 'word', 'fuerza', 'margen', 'fuentes', 'estimada', 'detalle']); wr.writerows(rows)

con = [r for r in rows if r[5]]
say()
say('## 5. Resultado en los materiales comunes de la app')
say(f'- {len(rows)} comunes; **{len(con)} con fuerza** tras la prueba (hoy, con impacto: {sum(1 for r in rows if r[3])}).')
say(f'- Por nº de fuentes independientes: ' + ', '.join(f'{k}: {v}' for k, v in sorted(collections.Counter(r[7] for r in rows).items())) + '.')
say(f'- Marcadas «estimada» (una sola fuente o fuentes a más de 3 puntos): {sum(1 for r in con if r[8] == "sí")}.')
say(f'- Sin ningún dato: {len(rows) - len(con)}.')
open(OUT + '/resultados.md', 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep))
