# Examen con fuentes que no entran en la media (horas de tira). Saca de v3/datos/materials.csv las cifras
# de horas de tiendas citadas en notas y fuentes (Fraterworks, Première Peau, Scentspiracy, PerfumersWorld,
# Perfumer's Apprentice, Pell Wall, Hermitage, Timberlove), separa las que repiten la cifra de TGSC
# (probable copia) de las propias, y mide con las propias cuánto falla cada fuente y cada método.
# Solo lee; determinista. Uso: python3 -I examen_externo.py <pyrfume-data> <perfumate.sqlite3> <materials.csv> <salida>
import csv, re, sys, math, sqlite3, statistics as st, collections, os
P, SQL, MAT, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3], sys.argv[4]
CAP = 400.0
SRC = r"(Premi[eè]re Peau|Scentspiracy|Fraterworks|PerfumersWorld|Perfumer.?s Apprentice|Pell Wall|Hermitage(?: Oils)?|Timberlove)"
STOP = re.compile(SRC + r"|TGSC|The Good Scents|PerfuMate|IFF\b|Givaudan|Symrise|Firmenich|·", re.I)
NUM = re.compile(r"(>|more than|over|más de|at least|up to|<|less than)?\s*«?\s*>?\s*(\d+(?:[.,]\d+)?)\s*»?\s*(?:hours?|h\b|horas)", re.I)
def ncas(c):
    c = (c or '').strip(); return c if re.fullmatch(r'\d{2,7}-\d\d-\d', c) else ''
def canon(s):
    s = s.lower()
    return 'Première Peau' if 'peau' in s else 'Perfumer\'s Apprentice' if 'apprentice' in s else 'Hermitage' if 'hermitage' in s else s.title().replace('Perfumersworld', 'PerfumersWorld')

# fuentes de referencia
pm, tg = {}, {}
for cas, h in sqlite3.connect(SQL).execute('select cas, substantivity_hours from materials where substantivity_hours is not null'):
    for c in re.split(r'[;,]', cas or ''):
        if ncas(c): pm.setdefault(ncas(c), min(float(h), CAP))
id2cas = {r['TGSC ID']: ncas(r['Stimulus']) for r in csv.DictReader(open(P + 'goodscents/stimuli.csv')) if ncas(r['Stimulus'])}
for r in csv.DictReader(open(P + 'goodscents/data_rw_odor.csv')):
    c = id2cas.get(r['TGSC ID'])
    if c and r['Substantivity (Hours)']: tg.setdefault(c, min(float(r['Substantivity (Hours)']), CAP))

# extraer cifras de tienda: la primera cifra en horas entre el nombre de la tienda y la siguiente fuente
vals = collections.defaultdict(dict)  # cas -> fuente -> (horas, cota)
rows = []
for x in csv.DictReader(open(MAT)):
    c = ncas(x['cas'])
    if not c: continue
    text = ' '.join(x[k] for k in ('tenacity_source', 'notes', 'sources', 'physical_sources'))
    for m in re.finditer(SRC, text, re.I):
        rest = text[m.end():m.end() + 260]
        stop = STOP.search(rest)
        seg = rest[:stop.start()] if stop else rest
        if re.search(r'dose|dosis|use up|%\s*$', seg[:40], re.I) and not re.search(r'hour|hora', seg, re.I): continue
        n = NUM.search(seg)
        if not n: continue
        h = min(float(n.group(2).replace(',', '.')), CAP)
        q = (n.group(1) or '').lower()
        bound = 'min' if q in ('>', 'more than', 'over', 'más de', 'at least') or '>' in seg[max(0, n.start() - 3):n.end()] else 'max' if q in ('<', 'less than', 'up to') else 'exact'
        s = canon(m.group(1))
        if s not in vals[c] and h > 0:
            vals[c][s] = (h, bound)
            rows.append([x['id'], x['name'], c, s, h, bound, seg.strip()[:160]])

# ¿copia de TGSC? misma cifra exacta que TGSC en ese CAS
indep, copied = [], []
for c, d in vals.items():
    for s, (h, b) in d.items():
        (copied if c in tg and abs(tg[c] - h) < 1e-9 else indep).append((c, s, h, b))

L = lambda v: math.log2(max(v, 0.5))
def err(pred, h, b):
    if b == 'min': return max(0.0, L(h) - pred)   # solo falla si predice menos que la cota
    if b == 'max': return max(0.0, pred - L(h))
    return abs(pred - L(h))
pred = {
    'Solo TGSC': lambda c: L(tg[c]) if c in tg else None,
    'Solo PerfuMate': lambda c: L(pm[c]) if c in pm else None,
    'Media en log (TGSC+PerfuMate)': lambda c: st.mean([L(tg[c]), L(pm[c])]) if c in tg and c in pm else None,
    'Media aritmética en horas (TGSC+PerfuMate)': lambda c: L((tg[c] + pm[c]) / 2) if c in tg and c in pm else None,
    'Media en log, lo copiado vota una vez': lambda c: (L(tg[c]) if abs(tg[c] - pm[c]) < 1e-9 else st.mean([L(tg[c]), L(pm[c])])) if c in tg and c in pm else None,
}
both = [(c, s, h, b) for c, s, h, b in indep if c in tg and c in pm]
rep = ['# Examen externo · horas de tira', '',
       f'Cifras de tienda sacadas de las notas de la app: **{len(rows)}** en {len(vals)} materiales con CAS.',
       f'Repiten exactamente la cifra de TGSC (probable copia, no valen de examen): **{len(copied)}**. Propias: **{len(indep)}**.', '',
       'Por tienda (propias / copiadas):', '']
cnt = collections.Counter((s, 'p') for _, s, _, _ in indep) + collections.Counter((s, 'c') for _, s, _, _ in copied)
for s in sorted({s for s, _ in cnt}):
    rep.append(f'- {s}: {cnt[(s, "p")]} / {cnt[(s, "c")]}')
rep += ['', f'Examen sobre las **{len(both)}** cifras propias de materiales que tienen TGSC y PerfuMate (mismos casos para todos).',
        'Error en escalones de log2 (1 = se equivoca al doble o a la mitad). Una cota «> N h» solo cuenta como fallo si se predice menos.', '',
        '| método | error medio | aciertos (error < 1) |', '|---|---|---|']
res = []
for name, f in pred.items():
    e = [err(f(c), h, b) for c, s, h, b in both]
    if e: res.append((st.mean(e), name, sum(x < 1 for x in e) / len(e)))
for m, name, ok in sorted(res):
    rep.append(f'| {name} | {m:.2f} | {100*ok:.0f} % |')
rep += ['', 'Lectura de la sesión: muestra pequeña y de tiendas; sirve para ver la tendencia, no para cerrar el método.']
os.makedirs(OUT, exist_ok=True)
with open(OUT + '/examen-externo.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['id', 'name', 'cas', 'fuente', 'horas', 'cota', 'texto']); w.writerows(rows)
open(OUT + '/examen-externo.md', 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep))
