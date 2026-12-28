import json,sys
rec=json.load(open(sys.argv[1])); mine=json.load(open(sys.argv[2]))
same=diff=0
for size in ('desktop','mobile'):
    for sid,lines in rec[size].items():
        parts=sid.split(' ')
        if len(parts)!=2 or parts[0] not in ('officer','admin','analyst'): continue
        k=f"{size} {parts[0]} {parts[1]}"
        if k not in mine: continue
        a='\n'.join(lines).replace('[framework line, RISC-62]','[FW]')
        b=mine[k]
        if a==b: same+=1
        else:
            diff+=1
            al=a.split('\n'); bl=b.split('\n')
            for i in range(max(len(al),len(bl))):
                x=al[i] if i<len(al) else None; y=bl[i] if i<len(bl) else None
                if x!=y: print(k,'line',i+1,repr(x),'|mine',repr(y)); break
print('same',same,'diff',diff)
