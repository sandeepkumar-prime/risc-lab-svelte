import json,sys
def walk(s,f,acc):
    for sp in s.get('specs',[]):
        for t in sp['tests']:
            st=t['results'][-1]['status'] if t['results'] else 'none'
            acc[(t['projectName'], f, ' > '.join(x for x in [s.get('title')] if x)+' :: '+sp['title'])]=st
    for c in s.get('suites',[]): walk(c,f,acc)
def load(p):
    d=json.load(open(p)); acc={}
    for s in d['suites']: walk(s,s['file'],acc)
    return acc
runs={n:load(p) for n,p in zip(sys.argv[1::2],sys.argv[2::2])}
names=list(runs); keys=sorted(set().union(*runs.values()))
from collections import Counter
for n in names: print(n, Counter(runs[n].values()))
for k in keys:
    v=[runs[n].get(k,'-') for n in names]
    if len(set(v))>1 or (len(names)==1 and v[0]!='passed'): print(' | '.join(v), '|', k[0], k[1], k[2][:110])
