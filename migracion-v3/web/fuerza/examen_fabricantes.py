# Examen con dos fuentes que NO entran en la media: Bierling 2025 (panel, intensidad) para la fuerza y
# Takasago Compendium 2022 (fabricante, horas en tira, casi siempre «más de») para las horas.
# Reutiliza las fuentes y los métodos de metodos.py. Solo lee; determinista.
# Uso: python3 -I examen_fabricantes.py <pyrfume-data> <perfumate.sqlite3> <materials.csv> <carpeta-salida>
import csv, math, os, re, statistics as st, sys
HERE = os.path.dirname(os.path.abspath(__file__))
G = {'__name__': 'metodos', '__file__': HERE + '/metodos.py'}
_out = sys.stdout; sys.stdout = open(os.devnull, 'w')
exec(open(HERE + '/metodos.py').read(), G)
sys.stdout = _out
VARS, methods, ncas, spearman_src = G['VARS'], G['methods'], G['ncas'], None

def rank(v):
    s = sorted(range(len(v)), key=lambda i: v[i]); r = [0.0] * len(v); i = 0
    while i < len(s):
        j = i
        while j + 1 < len(s) and v[s[j + 1]] == v[s[i]]: j += 1
        for k in range(i, j + 1): r[s[k]] = (i + j) / 2 + 1
        i = j + 1
    return r
sp = lambda a, b: st.correlation(rank(a), rank(b)) if len(a) > 2 else float('nan')

EXT = HERE + '/externas/'
bier = {ncas(r['cas']): float(r['intensidad_mediana_1_100']) for r in csv.DictReader(open(EXT + 'bierling-2025/intensidad-por-molecula.csv')) if ncas(r['cas']) and r['intensidad_mediana_1_100']}
taka = {}
for r in csv.DictReader(open(EXT + 'takasago-2022.csv')):
    c, h = ncas(r['cas']), r['tenacidad_horas'].strip()
    m = re.fullmatch(r'([<>]?)(\d+(?:\.\d+)?)', h)
    if c and m and c not in taka: taka[c] = ({'>': 'min', '<': 'max'}.get(m.group(1), 'exact'), float(m.group(2)))

rep = ['# Examen con fuentes de fuera de la media', '']
def predict_all(V, var, c):
    names = [n for n in V['cal'] if c in V['cal'][n]]
    xs = [(n, V['cal'][n][c], V['frac'][n][c]) for n in names]
    M, _ = methods(V, var)
    out = {}
    for mn, f in M.items():
        if not xs: continue
        if f is None: out[mn] = math.log2(max(st.mean(V['lin'][n][c] for n in names), 0.5))
        else: out[mn] = f(xs)
    for n, v, fr in xs: out['Solo ' + n] = fr if var == 'horas' else v
    return out, len(names)

# ---------- Fuerza contra Bierling (orden: la escala y la dilución no son las mismas, así que se mide con Spearman)
V = VARS['fuerza']
rows = {}
for c in bier:
    p, n = predict_all(V, 'fuerza', c)
    if n >= 2: rows[c] = p
common = [c for c in rows if all(k in rows[c] for k in rows[next(iter(rows))])] if rows else []
rep += ['## Fuerza contra Bierling et al. 2025 (panel propio, 73 moléculas)', '',
        f'Moléculas de Bierling con al menos dos de nuestras fuentes: **{len(rows)}**; con todas las columnas: {len(common)}.',
        'Medida: correlación de orden (Spearman) entre la predicción y la intensidad del panel. Más es mejor; 1 = mismo orden.', '']
singles = {n: [c for c in bier if c in V['cal'][n]] for n in V['cal']}
rep += ['Cada fuente sola, en todas las moléculas que comparte con Bierling:', '']
for n, cs in singles.items():
    rep.append(f'- {n}: {len(cs)} moléculas, Spearman **{sp([V["cal"][n][c] for c in cs], [bier[c] for c in cs]):.2f}**')
if len(common) >= 8:
    keys = sorted(rows[common[0]])
    res = sorted(((sp([rows[c][k] for c in common], [bier[c] for c in common]), k) for k in keys), reverse=True)
    rep += ['', f'Métodos, sobre las mismas {len(common)} moléculas:', '', '| método | Spearman |', '|---|---|']
    rep += [f'| {k} | {s:.2f} |' for s, k in res]
rep += ['', 'Ojo: Bierling mide cada frasco a una dilución fijada en DPG, no el material puro.', '']

# ---------- Horas contra Takasago (cotas: «> N h» se cumple si la predicción no baja de N)
V = VARS['horas']
rows = {}
for c in taka:
    p, n = predict_all(V, 'horas', c)
    if n >= 1: rows[c] = p
rep += ['## Horas contra Takasago Compendium 2022 (fabricante, 55 moléculas)', '',
        f'Moléculas de Takasago con alguna de nuestras fuentes: **{len(rows)}**.',
        'Takasago da casi siempre «más de N»: una predicción acierta si no baja de N (con medio escalón de margen).', '']
copies = sum(1 for c in taka if c in G['tg_h'] and abs(G['tg_h'][c] - taka[c][1]) < 1e-9)
rep.append(f'TGSC repite exactamente la cifra de Takasago en {copies} moléculas.')
rep.append('')
def ok(pred, b, h):
    L = math.log2(max(h, 0.5))
    return pred >= L - 0.5 if b == 'min' else pred <= L + 0.5 if b == 'max' else abs(pred - L) < 1
keys = sorted({k for p in rows.values() for k in p})
rep += ['| método o fuente | casos | aciertos |', '|---|---|---|']
res = []
for k in keys:
    cs = [c for c in rows if k in rows[c]]
    if cs:
        a = sum(ok(rows[c][k], *taka[c]) for c in cs)
        res.append((a / len(cs), len(cs), k))
for f, n, k in sorted(res, key=lambda t: (-t[0], -t[1])):
    rep.append(f'| {k} | {n} | {100*f:.0f} % |')
rep += ['', 'Lectura de la sesión: casos pocos y casi todos cotas; un «acierto» con «más de 24 h» es fácil para las de fondo.']
open(sys.argv[4] + '/examen-fabricantes.md', 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep))
