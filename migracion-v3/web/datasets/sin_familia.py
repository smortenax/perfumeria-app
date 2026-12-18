# Los comunes sin familia: propuesta desde lo que ya hay en el repo. Solo lee; no escribe en v3/datos/.
# Uso (desde la raiz del repo): python -I migracion-v3/web/datasets/sin_familia.py
# Salida: migracion-v3/web/datasets/sin-familia-propuesta.csv
#
# Fuentes, por orden:
#  1. La hoja maestra (migracion-v3/maestra/maestra.csv), si da familia.
#  2. Los descriptores propios del material (v3/datos/material_descriptors.csv: tiendas, TGSC, casas),
#     pasados por term-map-propuesta.csv (termino -> descriptor del FIG; manda descriptor_fig_elegido si esta)
#     y por FIG2APP (el mismo paso que familias_app.py). Un voto por fuente y familia; Amber no vota (V3-119).
#     Empate: la palabra principal de cada fuente (criterio A de V3-120): el primer termino que vota.
#  3. La especie: si otro comun de la misma especie tiene familia, se apunta como pista. No vota.
import csv, re, collections, os, sys

R = os.getcwd()
P = lambda *a: os.path.join(R, *a)
FIG2APP = {'Citrus':'citrus','Green':'green','Herbal':'green','Aromatic':'green','Camphoraceous':'green','Minty':'green',
'Ozonic':'ozonic','Marine':'ozonic','Aldehydic':'ozonic','Floral':'floral','Honey':'floral','Powdery':'floral','Fruity':'fruity',
'Spicy':'spicy','Anisic':'spicy','Woody':'woody','Earthy':'woody','Smoky':'woody','Tobacco like':'woody',
'Animal like':'animal','Musk like':'animal',
'Acidic':'transformed','Sulfurous':'transformed','Food Like':'transformed',
'Gourmand':'gourmand','Balsamic':'gourmand'}

def rd(*f): return list(csv.DictReader(open(P(*f), encoding='utf-8')))

# termino -> familia de la app; si un termino da familias distintas segun la fuente del mapa, gana la mayoria
votes_t = collections.defaultdict(collections.Counter)
for x in rd('migracion-v3','web','datasets','term-map-propuesta.csv'):
    fig = (x['descriptor_fig_elegido'] or x['propuesta']).strip()
    if fig in FIG2APP: votes_t[x['termino'].strip().lower()][FIG2APP[fig]] += 1
TERM = {}
for t, c in votes_t.items():
    top = c.most_common(2)
    if len(top) == 1 or top[0][1] > top[1][1]: TERM[t] = top[0][0]
# En texto libre, los adjetivos de intensidad o color no dicen familia (propuesta de la sesion, 2026-12-18):
# en los mapas de datasets valen porque son una etiqueta; en una frase de tienda, no («strong» -> animal).
NO_VOTA_TEXTO = {'mild','soft','strong','exotic','white','intense','light','heavy','deep','rich','full','clean',
                 'bright','warm','powerful','characteristic','pleasant','natural','premium','fine','delicate','tenacious'}
for t in NO_VOTA_TEXTO: TERM.pop(t, None)
MAXW = max(len(t.split()) for t in TERM)

def terms_in(text):
    """Terminos del mapa en el texto, en orden de aparicion; prefiere el mas largo."""
    w = re.findall(r"[a-z][a-z']*", text.lower())
    out, i = [], 0
    while i < len(w):
        for n in range(min(MAXW, len(w) - i), 0, -1):
            t = ' '.join(w[i:i+n])
            if t in TERM: out.append((t, TERM[t])); i += n; break
        else: i += 1
    return out

mats = rd('v3','datos','materials.csv')
com = [m for m in mats if not m['owner_id']]
sin = [m for m in com if not m['family']]
mae = {r['id']: r for r in rd('migracion-v3','maestra','maestra.csv')}
desc = collections.defaultdict(list)
for d in rd('v3','datos','material_descriptors.csv'):
    if not d['owner_id']: desc[d['material_id']].append(d)
bysp = collections.defaultdict(set)
for m in com:
    if m['family'] and m['species'].strip(): bysp[m['species'].strip().lower()].add((m['family'], m['name']))

rows = []
for m in sin:
    srcs = collections.defaultdict(list)   # fuente -> [(termino, familia)] en orden
    texts = []
    for d in desc[m['id']]:
        txt = d['text']
        src = txt.split(':', 1)[0].strip() if ':' in txt[:40] else d['source']
        body = txt.split(':', 1)[1] if ':' in txt[:40] else txt
        texts.append(txt.replace('\n', ' '))
        srcs[src] += terms_in(body)
    cnt, princ, used = collections.Counter(), collections.Counter(), []
    for s, ts in srcs.items():
        fams = []
        for t, f in ts:
            if f != 'transformed' and f not in fams: fams.append(f)
        for f in fams: cnt[f] += 1
        if fams: princ[fams[0]] += 1
        if ts: used.append(s + ': ' + ', '.join(f'{t}->{f}' for t, f in ts))
    mf = (mae.get(m['id']) or {}).get('familia', '')
    sp = bysp.get(m['species'].strip().lower(), set()) if m['species'].strip() else set()
    pista = '; '.join(sorted(f'{f} ({n})' for f, n in sp))
    top = cnt.most_common()
    if mf:
        prop, como = mf, 'hoja maestra: ' + (mae[m['id']]['familia_como'] or mae[m['id']]['familia_votos'])
    elif not top:
        prop, como = '', 'sin datos' + (' (solo pista de especie)' if pista else '')
    else:
        tied = [f for f, k in top if k == top[0][1]]
        if len(tied) == 1:
            prop, como = tied[0], ('mayoria' if top[0][1] >= 2 else 'una fuente')
        else:
            best = max(princ[f] for f in tied)
            win = [f for f in tied if princ[f] == best]
            prop, como = (win[0], 'empate, palabra principal (' + '/'.join(sorted(tied)) + ')') if len(win) == 1 and best > 0 \
                else ('', 'empate sin resolver (' + '/'.join(sorted(tied)) + ')')
    rows.append(dict(id=m['id'], nombre=m['name'], tipo=m['kind'], propuesta=prop, como=como,
        votos='; '.join(f'{f} {k}' for f, k in top), fuentes_n=len([u for u in used]),
        terminos=' | '.join(used), pista_especie=pista, textos=' | '.join(texts)))

rows.sort(key=lambda r: (r['propuesta'] == '', r['tipo'], r['nombre']))
out = P('migracion-v3','web','datasets','sin-familia-propuesta.csv')
with open(out, 'w', newline='', encoding='utf-8') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n'); w.writeheader(); w.writerows(rows)
print(len(rows), 'sin familia;', sum(1 for r in rows if r['propuesta']), 'con propuesta')
print(collections.Counter(r['como'].split(' (')[0].split(':')[0] for r in rows))
print(collections.Counter(r['propuesta'] for r in rows if r['propuesta']))
