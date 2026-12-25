#!/usr/bin/env python3
"""Une comercios.json con tiendas.json: el letrero de una tienda se pone sobre su modelo, y cada modelo de cadena sin letrero gana el suyo.
Se corre después de lugares.py y de tiendas.py. Escribe web/public/datos/comercios.json y la cuenta de web/src/acerca.js."""
import json, math, re, os, collections
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web'); D = R + '/public/datos/'
T = json.load(open(D + 'tiendas.json')); C = json.load(open(D + 'comercios.json')); KX, KY, O = 103000, 110750, (-97.8574, 22.2159)
CAD = {'oxxo': ('OXXO', 'tienda', r'^oxxo'), 'similares': ('Farmacia Similares', 'farmacia', r'similares'), 'benavides': ('Farmacia Benavides', 'farmacia', r'benavides'), 'guadalajara': ('Farmacia Guadalajara', 'farmacia', r'farmacias? guadalajara'),
  'ahorro': ('Farmacia del Ahorro', 'farmacia', r'del ahorro'), 'gasolinera': ('Gasolinera', 'gasolina', None), 'coppel': ('Coppel', 'depto', r'^coppel'), 'elektra': ('Elektra', 'depto', r'^elektra'), 'autozone': ('AutoZone', 'comercio', r'autozone'),
  'tresb': ('Tiendas 3B', None, r'3b'), 'walmart': ('Walmart', None, r'^walmart'), 'soriana': ('Soriana', None, r'^soriana'), 'aurrera': ('Bodega Aurrera', None, r'aurrera'), 'chedraui': ('Chedraui', None, r'^chedraui'), 'heb': ('H-E-B', None, r'^h-?e-?b'), 'liverpool': ('Liverpool', None, r'^liverpool'), 'sams': ("Sam's Club", None, r'^sam'), 'depot': ('The Home Depot', None, r'home depot'), 'altama': ('Altama', None, r'altama$')}
tipo = {t[0]: i for i, t in enumerate(C['tipos'])}; L = C['lugares']; mov = []; nuevos = 0; libres = set(range(len(L))); sin = []
fu = 'Overture Maps'; ifu = C['fuentes'].index(fu); pares = []
S = []
for t in T['t']:
    if 'p' in t: x, z = sum(t['p'][::2]) / len(t['p']) * 2 / 10, sum(t['p'][1::2]) / len(t['p']) * 2 / 10
    else: x, z = t['x'] / 10, t['z'] / 10
    S.append((x, z, t))
for i, (x, z, t) in enumerate(S):
    n, tp, pat = CAD[t['c']]
    for j in libres:
        l = L[j]; ok = l[1] == tipo['gasolina'] if t['c'] == 'gasolinera' else re.search(pat, l[0], re.I)
        d = math.hypot((l[3] - O[0]) * KX - x, -(l[4] - O[1]) * KY - z)
        if ok and d < (260 if t['niv'] == 'propio' else 150): pares.append((d, i, j))
pares.sort(); hecho = {}
for d, i, j in pares:
    if i in hecho or j not in libres: continue
    libres.discard(j); hecho[i] = j; x, z, t = S[i]; L[j][3], L[j][4], L[j][5] = round(O[0] + x / KX, 5), round(O[1] - z / KY, 5), round(t['h']); mov.append(d)
for i, (x, z, t) in enumerate(S):
    if i in hecho: continue
    n, tp, _ = CAD[t['c']]
    if not tp: sin.append(t.get('n', n)); L.append([t.get('n', n), tipo['super'], 2, round(O[0] + x / KX, 5), round(O[1] - z / KY, 5), round(t['h']), C['fuentes'].index('Overture Maps (AllThePlaces, sitio oficial de la cadena)') if 'Localizador' in T['fuentes'][t['fu']] else ifu, 202612, t.get('dir') or '']); continue
    # ya hay letrero de la misma cadena muy cerca: no se repite
    if any(l[0] == n and math.hypot((l[3] - O[0]) * KX - x, -(l[4] - O[1]) * KY - z) < 60 for l in L): continue
    m = re.search(r'(20\d\d)-(\d\d)', T['fuentes'][t['fu']])
    if m and int(m[1]) < 2019: continue  # dato muy viejo: queda el modelo, sin letrero
    L.append([n, tipo[tp], 5, round(O[0] + x / KX, 5), round(O[1] - z / KY, 5), round(t['h']), ifu, int(m[1] + m[2]) if m else 202612, t.get('dir') or '']); nuevos += 1
# dos letreros iguales que cayeron juntos: queda el primero
L[:] = [l for i, l in enumerate(L) if not any(k[0] == l[0] and math.hypot((k[3] - l[3]) * KX, (k[4] - l[4]) * KY) < 60 for k in L[:i])]
for l in L:
    if re.fullmatch(r'[\d\s.-]*', l[8] or ''): l[8] = ''  # direcciones que solo traían un cero
json.dump(C, open(D + 'comercios.json', 'w'), ensure_ascii=False, separators=(',', ':'))
a = open(R + '/src/acerca.js').read(); b = re.sub(r'[\d,]+ lugares con su fuente', f'{len(L):,} lugares con su fuente', a); open(R + '/src/acerca.js', 'w').write(b)
print('sobre su modelo', len(mov), 'mediana', round(sorted(mov)[len(mov) // 2], 1), 'm; letreros nuevos', nuevos, 'total', len(L)); print('grandes que no tenían letrero', sin)
print(collections.Counter(C['tipos'][l[1]][2] for l in L), sum(l[0].startswith('OXXO') for l in L))
