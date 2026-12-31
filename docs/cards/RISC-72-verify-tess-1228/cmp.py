import json,sys
a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2]))
same=diff=0; missing=[]
for p in ('desktop','mobile'):
    for k,v in b[p].items():
        if k not in a[p]: missing.append((p,k)); continue
        if json.dumps(a[p][k],ensure_ascii=False)==json.dumps(v,ensure_ascii=False): same+=1
        else:
            diff+=1
            x,y=a[p][k],v
            i=next((i for i in range(max(len(x),len(y))) if (x[i] if i<len(x) else None)!=(y[i] if i<len(y) else None)),None)
            print('DIFF',p,k,'line',i+1, repr(x[i] if i<len(x) else None), repr(y[i] if i<len(y) else None))
print('compared',same+diff,'same',same,'differ',diff,'committed-only',len(missing) if False else '', 'regenerated states not in committed:',len(missing))
print('meta committed',a['meta']); print('meta mine',b['meta'])
