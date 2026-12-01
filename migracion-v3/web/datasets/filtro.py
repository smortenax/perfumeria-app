# Filtro «lo que es» frente a «lo que huele»: en cada fuente, Musk like solo vota si es lo unico que dice; Amber no vota.
# En empate, criterio A (la palabra principal de cada fuente). Solo lee.
import runpy,io,contextlib,collections,csv,sys
f=io.StringIO()
with contextlib.redirect_stdout(f):
    sys.argv=['c','/dev/null','/mnt/project-files/datasets-materiales/term-map-propuesta.csv','/tmp/claude-0/ds/pyrfume-data','/home/claude/perfumeria-app/migracion-v3/perfumate/perfumate.sqlite3','/home/claude/perfumeria-lab/biblioteca/materiales.sqlite']
    g=runpy.run_path('consenso.py'); C=runpy.run_path('criterios.py')
votes=g['votes']; ok=g['ok']; first=C['first']; F2A=C['F2A']; lab=C['lab']
CLASS={'Musk like','Amber'}
def fam_votes(v,filt):
    cnt=collections.Counter()
    for s in v.values():
        ss=set(s)-{'Amber'}
        if filt and 'Musk like' in ss and len(ss)>1: ss.discard('Musk like')
        cnt.update({F2A[x] for x in ss if x in F2A})
    return cnt
def decide(cnt,c,app):
    if not cnt: return app,'sin datos'
    mx=max(cnt.values()); tied=[a for a,k in cnt.items() if k==mx]
    if len(tied)==1: return tied[0],'mayoria'
    fv=collections.Counter(first.get(c,{}).values())
    return max(tied,key=lambda a:(fv[a],a==app)),'empate→A'
out=[];chg=collections.Counter()
for m in csv.DictReader(open('materials-main.csv',encoding='utf-8')):
    c=ok(m['cas'])
    if not c or c not in votes: continue
    a0,_=decide(fam_votes(votes[c],False),c,m['family'])
    a1,how=decide(fam_votes(votes[c],True),c,m['family'])
    if m['family']=='animal' or a1=='animal' or a0!=a1:
        out.append((m['name'],m['family'],a0,a1,how,c in lab,dict(fam_votes(votes[c],True))))
for n,app,a0,a1,how,mine,v in sorted(out,key=lambda x:(x[1]!='animal',x[0])):
    print(('★ ' if mine else '  ')+f"{n[:30]:30} app={app or '-':8} sin filtro={a0:8} con filtro={a1:8} ({how}) {v}")
