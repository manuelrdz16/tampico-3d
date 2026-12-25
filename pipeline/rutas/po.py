import re,json
t=open('po2011.md').read()
i=t.find('**RUTA 1 MIRADOR'); z=t[i:]
z=re.sub(r'\*\*?(Página)\*\*? *\*\*?\d+\*\*?','',z); z=re.sub(r'\*\*(Periódico Oficial )?Victoria, Tam\.[^\n]*','',z); z=re.sub(r'\*\*Página\*\*[^\n]*|\*\*Página \d+\*\*|Periódico Oficial Victoria[^\n]*','',z)
z=z.replace('*',''); z=re.sub(r'\s+',' ',z)
hs=[m for m in re.finditer(r'RUTA (\d+) ?([A-Z]{0,2}\b)?\.? ?(?=[A-ZÁÉÍÓÚÑ(])',z)]
out=[]
for k,m in enumerate(hs):
    s=z[m.start():hs[k+1].start() if k+1<len(hs) else m.start()+6000]
    if 'ZONA CONURBADA' not in s[:260]: out.append(('??',s[:120])); continue
    out.append((m.group(1)+(m.group(2) or ''),s))
json.dump(out,open('po.json','w'),ensure_ascii=False,indent=0)
print(len(out),[o[0] for o in out])
for o in out:
    if o[0]=='??': print(o[1])
import collections
w=collections.Counter(re.findall(r'(?i)(?:^|[,.:;] )((?:\w+ ){1,3}?)(?=[A-Z0-9])',' '.join(o[1] for o in out))); print(w.most_common(70))
