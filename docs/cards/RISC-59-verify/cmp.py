import json,sys,re
a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2]))
ISO=re.compile(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d+Z')
WS=len(sys.argv)>3
def strip(x):
    if isinstance(x,str): return re.sub(r'\s+','',x) if WS else x
    if isinstance(x,list): return [strip(i) for i in x]
    if isinstance(x,dict): return {k:strip(v) for k,v in x.items()}
    return x
def norm(x): return strip(json.loads(ISO.sub('<ISO>', json.dumps(x, ensure_ascii=False)).replace(' ng-star-inserted','').replace('ng-star-inserted','')))
keys=sorted(set(a)|set(b)); nd=0
def diff(p,x,y,out):
    if isinstance(x,dict) and isinstance(y,dict):
        for k in sorted(set(x)|set(y)): diff(p+'.'+k,x.get(k),y.get(k),out)
    elif isinstance(x,list) and isinstance(y,list) and len(x)==len(y):
        for i,(u,v) in enumerate(zip(x,y)): diff(p+f'[{i}]',u,v,out)
    elif x!=y: out.append((p,x,y))
for k in keys:
    out=[]; diff('',norm(a.get(k)),norm(b.get(k)),out)
    if out:
        nd+=1; print('##',k)
        for p,x,y in out[:8]: print('  ',p,'|',json.dumps(x,ensure_ascii=False)[:230],'=>',json.dumps(y,ensure_ascii=False)[:230])
print('keys',len(keys),'differ',nd)
