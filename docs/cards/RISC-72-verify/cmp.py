import json,sys
o=json.load(open(sys.argv[1])); n=json.load(open(sys.argv[2]))
same=0; d=[]
for k in o:
    a=o[k]; b=n.get(k)
    if a==b: same+=1; continue
    al=a.split('\n'); bl=(b or '').split('\n')
    for i in range(max(len(al),len(bl))):
        x=al[i] if i<len(al) else None; y=bl[i] if i<len(bl) else None
        if x!=y: d.append((k,i+1,x,y)); break
for r in d: print(r)
print('states',len(o),'same',same,'differ',len(d))
print('errors old',sum(v.startswith(('ERROR','UNSETTLED')) for v in o.values()),'new',sum(v.startswith(('ERROR','UNSETTLED')) for v in n.values()))
