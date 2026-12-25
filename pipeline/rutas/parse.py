import json,re
T='textos/'
d=json.load(open(T+"mcp-Parallel_Search-web_fetch-rqkudxqbutpf-6d755594.txt"));t=d['results'][0]['full_content'];open('po2026.md','w').write(t)
i=t.find('ZC-P'); print(t[:1500]); print('....'); print(re.sub(r'(ZC-P\d+) .*',r'\1 [nombre]',t[max(0,i-900):i+300]))
heads=[(m.start(),m.group(0)) for m in re.finditer(r'Ruta No[:.]? *\d+[^\n*]*',t)]
print(len(heads)); 
