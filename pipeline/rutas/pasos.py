import json,re
P=json.load(open('po.json'))
VB=re.compile(r'(?i)^(vuelta( a la| en)?|v\.?|a la)?\s*(derecha|izquierda|u|de frente|frente)?\s*')
def limpia(s):
    s0=s; s=s.strip(' .;:()'); giro=None
    m=re.search(r'(?i)\b(derecha|izquierda)\b',s[:32]); 
    if m: giro='D' if m.group(1).lower()=='derecha' else 'I'
    s=re.sub(r'(?i)^(regreso|inici[ao]|regresa|retorno)\b:?','',s).strip()
    ant=None
    while ant!=s:
        ant=s; s=re.sub(r'(?i)^(vuelta|gira|a la|en u|derecha|izquierda|de frente|frente|contin[uú]a(ndo)?|contin[uú]e|sigue|sale|circula|toma|por|la|el|con|de|calle|en|retorno|realizar|realiza|termina|hasta|donde|incorpor\w*|entronca|dando|hacia|cruza\w*|interior|acceso|a|al|sobre|y|desnivel|esquina|nuevamente|recorre|inicia|sentido)\b[ :.]*','',s).strip(' .:')
    s=re.sub(r'(?i)\b(hasta|donde se|a la altura|esquina|termina|hacia|para|frente a|terminal|sentido)\b.*','',s).strip(' .:(')
    s=re.sub(r'\([^)]*\)?','',s).strip()
    return s,giro
def parte(t):
    t=re.sub(r'(\d+) ?(?:[ªº°]|(?:er|ra|ro|da|a|o)\b)\.? ?',r'\1 ',t); t=re.sub(r'(?i)villa ?toro','Villatoro',t); t=re.sub(r'(?i)treinta y (uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)',lambda m:'3'+str(['uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve'].index(m.group(1).lower())+1),t); t=re.sub(r'(?i)\bdiecisiete\b','17',t); t=re.sub(r'(?i)\bcatorce\b','14',t)
    t=re.sub(r'(?i)(av|blvd|gral|lic|ing|prol|fracc?|col|no|dr|profr?|[A-Z])\.',r'\1 ',t)
    r=[]
    for p in re.split(r'[,;.]|(?i:(?<=\w) (?=vuelta (?:a la )?(?:derecha|izquierda)))|(?i: contin[uú]a )',t):
        s,g=limpia(p)
        if re.fullmatch(r'(?i)(avenida|av|carretera|inmediato.*|no se|calle|centro.*|m(uni)?ci?pi?o.*|\d{2,3}|gasolinera|\d \d|frac|sin n[uú]?m?.*|vuela)\.?',s) and not re.fullmatch('(10|11|12|13|14|15|16|18|20|21|22|24|25)',s): continue
        s=re.sub(r'(?i)^vuela (derecha|izquierda) ','',s)
        if (len(s)>1 or re.match('[A-Z]$',s)) and len(s)<70: r.append((s,g))
    return r
def ruta(txt):
    tm=[x for x in re.finditer(r'(?i)termina(?:l)?\s*:?\s*(?=:|[A-Z])',txt)]
    a=re.search(r'(?i)inici[ao]\s*[:.]?',txt); reg=re.search(r'(?i)\b(regres[oa]|retorno)\b\s*[:.]?\s*(?=[:A-Za-z])',txt[a.end():] if a else txt)
    cab=txt[:a.start()] if a else txt[:200]
    term=re.split(r'(?i)terminal\s*:?',cab)[-1]
    c=a.end() if a else 0
    ida=txt[c:c+reg.start()] if reg else txt[c:]; vta=txt[c+reg.end():] if reg else ''
    tfin=re.search(r'(?i)terminal?\s*:\s*(.*)$',ida); fin=''
    if tfin: fin=tfin.group(1); ida=ida[:tfin.start()]
    vta=re.split(r'(?i)terminal?\s*:',vta)[0]
    return dict(term=term.strip(),fin=fin.strip(),ida=parte(ida),vta=parte(vta))
if __name__=='__main__':
    R={k:ruta(t) for k,t in P}; json.dump(R,open('pasos.json','w'),ensure_ascii=False,indent=0)
    for k in list(R): 
        r=R[k]; print(k,'|',r['term'][:60],'|',r['fin'][:60],'|',len(r['ida']),len(r['vta']))
    for k in('1','16','83','97','118'): print(k,R[k]['ida'])
