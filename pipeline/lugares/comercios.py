#!/usr/bin/env python3
"""Nombres para ubicarse: web/public/datos/comercios.json.
Fuentes: Overture places 2026-12-16 (Meta, Foursquare, Microsoft, AllThePlaces), nombres de OpenStreetMap que trae Overture en
edificios, suelo e infraestructura, y curados.py (revisado a mano con segunda fuente). La mayoría de las filas de Overture
viene de páginas de Meta y tiene mucho ruido, así que aquí se elige poco: cadenas conocidas, servicios y lo que ayuda a orientarse.
Filtro principal: si la dirección nombra una calle de OSM, el punto debe estar cerca de esa calle; si está lejos, se tira.
Uso: python3 pipeline/lugares/comercios.py   (lee ~/work/raw y ~/work/tmp_p2)"""
import os, re, sys, json, unicodedata, collections as K
import numpy as np, shapely, pyarrow.parquet as pq
from scipy.spatial import cKDTree
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from curados import C as CURADOS
W = os.path.expanduser('~/work/'); RAW = W+'raw/'; SAL = os.path.join(AQUI, '../../web/public/datos/')
KX, KY = 102900., 110700.; CAJA = (-98.06, 22.10, -97.74, 22.56)
sin = lambda s: ''.join(c for c in unicodedata.normalize('NFD', (s or '').lower()) if unicodedata.category(c) != 'Mn')
llano = lambda s: re.sub(r'\s+', ' ', re.sub(r'[^a-z0-9 ]+', ' ', sin(s).replace("'", '').replace('-', ''))).strip()
lee = lambda t, **k: pq.read_table(RAW+t+'.parquet', **k).to_pylist()
nom = lambda x: ((x.get('names') or {}).get('primary') or '').strip()
P = lambda g: shapely.transform(g, lambda c: c*[KX, KY])
D = lambda a, b: float(np.hypot((a[0]-b[0])*KX, (a[1]-b[1])*KY))

# ---------------- tipos: clave -> (nombre en la ficha, grupo)
TIPOS = {'plaza': ('Plaza comercial', 'compras'), 'super': ('Supermercado', 'compras'), 'depto': ('Tienda departamental', 'compras'), 'mercado': ('Mercado', 'compras'), 'casa': ('Hogar y ferretería', 'compras'),
  'tienda': ('Tienda de conveniencia', 'compras'), 'comercio': ('Comercio', 'compras'), 'farmacia': ('Farmacia', 'salud'), 'hospital': ('Hospital', 'salud'), 'clinica': ('Clínica o centro de salud', 'salud'),
  'uni': ('Universidad', 'escuelas'), 'escuela': ('Escuela', 'escuelas'), 'gasolina': ('Gasolinera', 'gasolina'), 'banco': ('Banco', 'bancos'), 'gobierno': ('Oficina pública', 'bancos'), 'hotel': ('Hotel', 'hoteles'),
  'comida': ('Restaurante', 'comer'), 'cafe': ('Café', 'comer'), 'parque': ('Parque, plaza o playa', 'mas'), 'cultura': ('Cultura y eventos', 'mas'), 'cine': ('Cine', 'mas'), 'deporte': ('Deporte', 'mas'),
  'templo': ('Templo', 'mas'), 'terminal': ('Terminal de autobuses', 'mas'), 'aero': ('Aeropuerto', 'mas'), 'panteon': ('Panteón', 'mas'), 'industria': ('Puerto e industria', 'mas')}

# ---------------- calles de OSM, para revisar direcciones
TV = r'^(avenida|av|ave|calle|c|calz|calzada|blvd|blvrd|bulevar|boulevard|bouleverd|prol|prolongacion|carretera|carr|privada|priv|andador|callejon|cjon|circuito|cto|camino)\b\.?\s*'
def via(s):
    s = re.sub(r'[^a-z0-9 ]+', ' ', sin(s)); s = re.sub(r'\s+', ' ', s).strip()
    for _ in range(4): s = re.sub(TV, '', s)
    s = re.sub(r'\b(licenciado|lic|doctor|dr|general|gral|capitan|cap|profesor|prof|ingeniero|ing|y costilla|nacional|don)\b', ' ', s); return re.sub(r'\s+', ' ', s).strip()
V = K.defaultdict(list)
for x in lee('segment', columns=['names', 'subtype', 'geometry']):
    if x['subtype'] == 'road' and nom(x): V[via(nom(x))].append(P(shapely.from_wkb(x['geometry'])))
VIA = {k: shapely.union_all(v) for k, v in V.items() if len(k) > 1}
for a, b in (('hidalgo', 'miguel hidalgo'), ('lopez mateos', 'adolfo lopez mateos'), ('a lopez mateos', 'adolfo lopez mateos'), ('madero', 'francisco i madero'), ('1o de mayo', 'primero de mayo'), ('1ro de mayo', 'primero de mayo'), ('obregon', 'alvaro obregon'), ('diaz miron', 'salvador diaz miron'), ('carranza', 'venustiano carranza')):
    if b in VIA: VIA[a] = VIA[b].union(VIA[a]) if a in VIA else VIA[b]
# la misma avenida cambia de nombre por tramos o con los años: la dirección puede traer cualquiera de los dos
def junta(k, *otras):
    g = [VIA[q] for q in (k, *otras) if q in VIA]; VIA[k] = shapely.union_all(g) if g else shapely.Point(0, 0)
junta('tampico mante', 'miguel hidalgo', 'hidalgo', 'de la industria'); junta('hidalgo', 'tampico mante'); junta('miguel hidalgo', 'tampico mante'); junta('alvaro obregon', 'francisco i madero', 'alvaro obregon norte'); junta('obregon', 'alvaro obregon'); junta('i allende', 'ignacio allende', 'allende'); junta('allende', 'i allende')
for k in ('primero de mayo', '1o de mayo', '1 de mayo'): junta(k, *[q for q in VIA if re.fullmatch(r'(primero|1\s?o?|1ro|1ero) de mayo.*', q)])
def calle(d):
    d = re.split(r'(?i)\b(?:esq|entre|col|colonia|fracc|int|local|km|no)\b|#|,', d or '')[0]; k = via(re.sub(r'\s\d.*$', '', d.strip())); return k if k in VIA else None
def lejos(d, lo, la):
    """Metros del punto a la calle que dice la dirección; None si no se reconoce la calle."""
    k = calle(d); return None if not k else float(VIA[k].distance(shapely.Point(lo*KX, la*KY)))
def cruce(a, b, lo, la):   # el cruce de dos calles más cercano a un punto de referencia
    A, B = VIA[via(a)], VIA[via(b)]; p, q = shapely.ops.nearest_points(A, B); I = A.intersection(B); c = [((g.centroid.x/KX), (g.centroid.y/KY)) for g in shapely.get_parts(I)] if not I.is_empty else [((p.x+q.x)/2/KX, (p.y+q.y)/2/KY)]
    r = min(c, key=lambda z: D(z, (lo, la))); assert D(r, (lo, la)) < 2500, (a, b, r); return r
import shapely.ops
# ---------------- agua y edificios
ag = pq.read_table(W+'tmp_p2/agua.parquet'); AGUA = shapely.STRtree(shapely.from_wkb(ag['wkb'].to_numpy(zero_copy_only=False)))
from_agua = lambda lo, la: len(AGUA.query(shapely.Point(lo, la), predicate='within')) > 0
ed = pq.read_table(W+'tmp_p2/edificios.parquet', columns=['wkb', 'h', 'lon', 'lat']); EG = shapely.from_wkb(ed['wkb'].to_numpy(zero_copy_only=False)); EH = ed['h'].to_numpy(); ET = shapely.STRtree(EG)
def alto(lo, la):
    i = ET.query(shapely.Point(lo, la), predicate='within')
    if not len(i): i = ET.query(shapely.Point(lo, la).buffer(9e-5), predicate='intersects')
    return int(round(max(EH[i]))) if len(i) else 0
EC = cKDTree(np.column_stack([ed['lon'].to_numpy()*KX, ed['lat'].to_numpy()*KY]))

R = []; cuenta = K.Counter()   # cada fila: dict n,t,r,lo,la,d (dirección),f (fuente),m (año y mes)
FUENTES = ['Revisado a mano con segunda fuente', 'Overture Maps (páginas de Meta)', 'Overture Maps (Foursquare)', 'Overture Maps (Microsoft)', 'Overture Maps (AllThePlaces, sitio oficial de la cadena)', 'OpenStreetMap', 'Overture Maps', 'Overture Maps, punto elegido a mano']
DS = {'meta': 1, 'Foursquare': 2, 'Microsoft': 3, 'AllThePlaces': 4}
for n, t, r, lo, la, d, s in CURADOS:
    if lo is None: lo, la = cruce(*la)
    R.append(dict(n=n, t=t, r=r, lo=lo, la=la, d=d, f=0 if s else 7, m='2026-12', cur=1, s=s))

# ---------------- cadenas: (expresión sobre el nombre llano, nombre que se muestra, tipo, rango)
CAD = [(re.compile(a), *b) for a, *b in [
 (r'^oxxo gas|gasolineras oxxo', 'OXXO Gas', 'gasolina', 4), (r'^oxxo', 'OXXO', 'tienda', 5), (r'^(tiendas )?six\b', 'Six', 'tienda', 5), (r'^7 ?eleven', '7-Eleven', 'tienda', 5),
 (r'^(super |tienda de descuento |tiendas )?arteli', 'Arteli', 'super', 3), (r'^su ?bodega', 'Subodega', 'super', 4), (r'^waldo', "Waldo's", 'comercio', 5),
 (r'^coppel', 'Coppel', 'depto', 4), (r'^elektra', 'Elektra', 'depto', 4), (r'^sanborns', 'Sanborns', 'depto', 4), (r'^del sol( y woolworth)?$', 'Del Sol', 'depto', 4), (r'^suburbia', 'Suburbia', 'depto', 4), (r'^office depot', 'Office Depot', 'comercio', 4), (r'^(refaccionaria )?autozone', 'AutoZone', 'comercio', 4), (r'^(the )?home depot', 'The Home Depot', 'casa', 3),
 (r'^farmacias? (de )?(del dr )?simi|^farmacias? (de )?similares', 'Farmacias Similares', 'farmacia', 5), (r'^farmacias? guadalajara', 'Farmacia Guadalajara', 'farmacia', 4), (r'^farmacias? benavides|^benavides$', 'Farmacias Benavides', 'farmacia', 5), (r'^farmacias? del ahorro', 'Farmacias del Ahorro', 'farmacia', 5), (r'^farmacias? la vida', 'Farmacias La Vida', 'farmacia', 5),
 (r'^((sucursal )?banamex|citibanamex)', 'Banamex', 'banco', 4), (r'^(banco )?(bbva|bancomer)(?!.*(atm|cajero))', 'BBVA', 'banco', 4), (r'^(grupo financiero )?banorte', 'Banorte', 'banco', 4), (r'^(banco )?santander(?!.*tampico$)', 'Santander', 'banco', 4), (r'^(banco )?scotiabank', 'Scotiabank', 'banco', 4), (r'^hsbc', 'HSBC', 'banco', 4), (r'^banregio', 'Banregio', 'banco', 4), (r'^banco azteca', 'Banco Azteca', 'banco', 5), (r'^bancoppel', 'BanCoppel', 'banco', 5), (r'^banco del bienestar', 'Banco del Bienestar', 'banco', 4), (r'^banbajio', 'BanBajío', 'banco', 4), (r'^banjercito', 'Banjército', 'banco', 4), (r'^(banco )?afirme', 'Afirme', 'banco', 4),
 (r'^mcdonald', "McDonald's", 'comida', 4), (r'^burger king', 'Burger King', 'comida', 4), (r'^kfc|^kentucky', 'KFC', 'comida', 4), (r'^carls jr', "Carl's Jr.", 'comida', 4), (r'^starbucks', 'Starbucks', 'cafe', 4), (r'^little caesars', 'Little Caesars', 'comida', 5), (r'^dominos', "Domino's", 'comida', 5), (r'^pizza hut', 'Pizza Hut', 'comida', 5), (r'^subway', 'Subway', 'comida', 5), (r'^churchs chicken', "Church's Chicken", 'comida', 5), (r'^dairy queen', 'Dairy Queen', 'comida', 5), (r'^el pollo loco', 'El Pollo Loco', 'comida', 5), (r'^super cream', 'Super Cream', 'comida', 5), (r'^degas ?cafe', 'Degas Café', 'cafe', 4), (r'^(chilis|vips|toks|ihop|applebees|wings army|papa johns)', None, 'comida', 4),
 (r'^smart fit', 'Smart Fit', 'deporte', 4)]]
def dato(x):
    q = [s for s in x['sources'] if s['dataset'] in DS]; s = max(q, key=lambda s: s['update_time']) if q else None
    return (DS[s['dataset']], s['update_time'][:7]) if s else (6, '2026-12')
def direccion(x):
    d = ((x['addresses'] or [{}])[0].get('freeform') or '').strip()
    d = re.sub(r'(?i)[,\s]*(tampico|cd\.? madero|ciudad madero|altamira|tamaulipas|tamps?\.?|m[eé]xico|\d{5})(?=,|\s*$).*$', '', re.sub(r'^\d{5},?\s*', '', d)).strip(' ,.#')
    d = re.sub(r'\s*\n.*', '', d); d = re.sub(r'(?i)^(\d{2,5}(?:-[a-z])?) (?!de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|sep|octubre|nov|dic))([A-Za-z].*)$', r'\2 \1', d); d = re.sub(r'(?i) y costilla', '', d); d = re.sub(r'(?i)^avenida (?=\D)', 'Av. ', d); d = re.sub(r'(?i)^(boulevard|blvrd|bulevar)\b\.? ', 'Blvd. ', d); d = re.sub(r'(?i)\b1?10 de mayo', '1o. de Mayo', d); d = ' '.join(w.capitalize() if len(w) > 3 and w.isupper() and not re.search(r'\d', w) else w for w in d.split()); return '' if len(d) < 5 or len(d) > 60 or re.search(r'[^\w\s.,#&°/()\-]', d) or re.search(r'(?i)domicilio|conocido|unnamed|frente|junto|whats|tel', d) else limpia(d)
def limpia(n):
    n = ''.join(c for c in unicodedata.normalize('NFKC', n) if unicodedata.category(c)[0] in 'LNPZ'); n = re.sub(r'\s+', ' ', n).strip(' .,-|"\'“”')
    if n.upper() == n or n.lower() == n: n = ' '.join(w if re.fullmatch(r'(IMSS|ISSSTE|UAT|CBTIS|CETIS|DIF|UMF|[IVX]+|KFC|S/N|SN)', w) else (w.lower() if i and w.lower() in ('de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a') else w.capitalize()) for i, w in enumerate(n.split()))
    return n
ACENTO = dict(p.split(':') for p in 'Jose:José Maria:María Garcia:García Lopez:López Lazaro:Lázaro Cardenas:Cárdenas Juarez:Juárez Leon:León Martinez:Martínez Gonzalez:González Ramirez:Ramírez Gutierrez:Gutiérrez Tecnica:Técnica Jardin:Jardín Niños:Niños Basica:Básica Educacion:Educación Revolucion:Revolución Martires:Mártires Mexico:México Heroes:Héroes Peron:Perón Angel:Ángel Nicolas:Nicolás Bernabe:Bernabé Medica:Médica Clinica:Clínica Jesus:Jesús Senora:Señora Damian:Damián Martin:Martín Tomas:Tomás Concepcion:Concepción Asis:Asís Sanchez:Sánchez Hernandez:Hernández Fernandez:Fernández Rodriguez:Rodríguez Perez:Pérez Mendez:Méndez Obregon:Obregón Alvaro:Álvaro Simon:Simón Bolivar:Bolívar Benemerito:Benemérito Americas:Américas Tecnologico:Tecnológico Constitucion:Constitución Corazon:Corazón Santisima:Santísima Triangulo:Triángulo Resendiz:Reséndiz Asuncion:Asunción Humedos:Húmedos humedos:Húmedos Serdan:Serdán Calderon:Calderón Cordova:Córdova Gomez:Gómez Cuauhtemoc:Cuauhtémoc Felix:Félix Cevicheria:Cevichería Taquerias:Taquerías Panaderia:Panadería Mansion:Mansión Paraiso:Paraíso Moron:Morón Canada:Cañada Angeles:Ángeles Interamerica:Interamérica Villafana:Villafaña Garcia:García Cabrera:Cabrera Guizar:Guízar Petroleos:Petróleos'.split())
acentua = lambda n: ' '.join(ACENTO.get(w, w) for w in n.split())

PL = lee('place'); PL = [x for x in PL if x['operating_status'] in (None, 'open') and nom(x)]
for x in PL: x['p'] = shapely.from_wkb(x['geometry']).coords[0]; x['k'] = llano(nom(x)); x['dir'] = ((x['addresses'] or [{}])[0].get('freeform') or '')
# Coordenadas de relleno: muchas filas con direcciones distintas en el mismo punto exacto son un centroide, no un lugar
_p = K.defaultdict(set)
for x in PL: _p[(round(x['p'][0], 5), round(x['p'][1], 5))].add(llano(x['dir'])[:14])
RELLENO = {p for p, d in _p.items() if len(d - {''}) >= 6 and D(p, (-97.8650, 22.2490)) > 130}; print('puntos de relleno', len(RELLENO))
PL.sort(key=lambda x: (-('AllThePlaces' in [s['dataset'] for s in x['sources']]), -x['confidence']))
def mete(x, n, t, r, minimo, **k):
    lo, la = x['p']; c = x['confidence']; L = lejos(x['dir'], lo, la)
    f, m = dato(x)
    if c < minimo: cuenta['confianza baja'] += 1; return
    if (round(lo, 5), round(la, 5)) in RELLENO: cuenta['punto de relleno'] += 1; return
    # Foursquare y Microsoft ubican por dirección y fallan seguido: de Foursquare no se usan cadenas; de Microsoft, solo si la calle cuadra
    if f == 2 and k.get('cadena') or f in (2, 3) and (L is None or L > 160): cuenta['ubicación dudosa por fuente'] += 1; return
    if L is not None and L > 260 and c < .9: cuenta['lejos de la calle que dice su dirección'] += 1; return
    if L is None and c < minimo+.1 and not k.get('sindir'): cuenta['sin dirección que revisar'] += 1; return
    if m < '2023': cuenta['dato de antes de 2023'] += 1; return
    R.append(dict(n=n, t=t, r=r, lo=lo, la=la, d=direccion(x), f=f, m=m, c=c)); x['usado'] = 1
MAL = {'Chilis': "Chili's", 'Vips': 'VIPS', 'Toks': 'Toks', 'Ihop': 'IHOP', 'Applebees': "Applebee's", 'Wings army': 'Wings Army', 'Papa johns': "Papa John's"}
for x in PL:
    for e, n, t, r in CAD:
        m = e.match(x['k'])
        if m:
            if re.search(r'atm|cajero|western|franquicia|oficinas|corporativ|bolsa|empleo|vacante|asesor|credito|seguros|dental|motos|clinica', x['k']): x['usado'] = 1; break
            nn = n or MAL.get(m[1].capitalize(), m[1].title()); mete(x, nn, t, r, .62 if n == 'OXXO' else .7, sindir=n == 'OXXO' and x['confidence'] >= .75, cadena=1); x['usado'] = 1; break
# BBVA Altamira: el edificio con nombre en OpenStreetMap; la dirección, del directorio del banco
R.append(dict(n='BBVA', t='banco', r=4, lo=-97.93403, la=22.39524, d='Blvd. Ignacio Allende 300', f=0, m='2026-12', cur=1, s='B1')); R.append(dict(n='HSBC', t='banco', r=4, lo=-97.93435, la=22.3953, d='Blvd. Ignacio Allende 112', f=0, m='2026-12', cur=1, s='B4'))
# ---------------- gasolineras: la marca cambia seguido, así que se usa el nombre publicado solo si dice algo
GAS = re.compile(r'(mobil|g500|petroplus|nexum|hidrosina|valero|gulf|bp|shell|repsol|las palmas|virogu|lomas)')
MARCA = {'mobil': 'Mobil', 'g500': 'G500', 'petroplus': 'Petroplus', 'nexum': 'Nexum', 'hidrosina': 'Hidrosina', 'valero': 'Valero', 'gulf': 'Gulf', 'bp': 'BP', 'shell': 'Shell', 'repsol': 'Repsol', 'las palmas': 'Las Palmas', 'virogu': 'Virogu', 'lomas': 'Lomas'}
for x in PL:
    if x.get('usado') or x['basic_category'] not in ('gas_station', 'fueling_station') or re.search(r'cendi|compresion|exelgas|gas y petro|reynosa|walmart|sector|estadio|sanchez|union de credito', x['k']): continue
    m = GAS.search(x['k']); mete(x, 'Gasolinera '+MARCA[m[1]] if m else 'Gasolinera', 'gasolina', 4, .57)
# ---------------- salud, escuelas, templos, cultura, gobierno
NO = re.compile(r'pediatr|ginec|dentist|dental|consultori|\bdra?\b|\blic\b|doctor(?!es)|psicolog|bolsa de trabajo|vacante|empleo|aviso|noticias|oficial$|exalumn|generacion|sindicato|seccion|supervis|inspeccion|laboratorio|farmacia|biblioteca|posgrado|maestria|licenciatura|mantenimiento|alumn|padres|fans|memes|club de|en linea|virtual|ventas|renta|fraccionamiento|^fracc|colonia')
S1 = [(re.compile(r'^(centro de salud .|umf|unidad de medicina familiar|cruz roja|clinica lindavista)'), {'hospital', 'primary_care_or_general_clinic', 'health_care', 'outpatient_care_facility', 'specialized_medical_facility'}, 'clinica', 4, .84),
      (re.compile(r'^(universidad|instituto|icest|unid|colegio|centro de estudios|escuela normal)'), {'college_university'}, 'uni', 4, .93),
      (re.compile(r'^(escuela|esc |colegio|instituto|primaria|secundaria|preparatoria|prepa|cbtis|cetis|cbta|conalep|cobat|telesecundaria|cecati|itace)(?!.*(manejo|natacion|culinari|musica|baile|danza|belleza|futbol|belleza|profeta|idiomas|ingles|preescolar|kinder|supervis|verano|padres))'), {'elementary_school', 'middle_school', 'high_school', 'place_of_learning', 'education', 'specialty_school', 'college_university'}, 'escuela', 5, .86),
      (re.compile(r'^(parroquia|santuario|capilla|iglesia (de )?(san|santa|nuestra|maria|catolica|inmaculada|divina|sagrad)|catedral)'), {'christian_place_of_worship', 'religious_organization', 'place_of_worship'}, 'templo', 5, .93),
      (re.compile(r'^(biblioteca (publica|municipal|central)|museo|teatro|casa de la cultura)'), {'library', 'museum', 'theatre_venue', 'cultural_center'}, 'cultura', 4, .9),
      (re.compile(r'^(estadio|unidad deportiva|gimnasio|campo|alberca|polideportivo|complejo deportivo)'), {'stadium_arena', 'sport_field', 'sport_or_fitness_facility', 'swimming_pool'}, 'deporte', 5, .85),
      (re.compile(r'^(panteon|cementerio)'), {'community_and_government', 'cemetery'}, 'panteon', 5, .82),
      (re.compile(r'^(parque|plaza)'), {'park', 'public_plaza', 'playground'}, 'parque', 5, .88),
      (re.compile(r'^(plaza|centro comercial)'), {'shopping_mall'}, 'plaza', 4, .92),
      (re.compile(r'^(hotel|holiday|bonitto|best western)'), {'hotel', 'lodging'}, 'hotel', 5, .95),
      (re.compile(r'^(registro civil|oficina fiscal|comapa|fiscalia|instituto nacional de migracion|condusef|conagua|tribunal unitario)'), {'government_office', 'courthouse', 'community_and_government', 'public_utility', 'water_utility_provider'}, 'gobierno', 5, .84)]
LARGO = 38
def pule(n, t):
    """Nombre corto y parejo: sin comillas sueltas ni ciudad de sobra, con mayúsculas y acentos."""
    n = re.sub(r'["“”]', '', n); n = re.sub(r'(?i)\s+(de |en )?(cd\.? madero|ciudad madero|tampico|altamira)$', '', n) if t in ('templo', 'comida', 'cafe', 'hotel', 'plaza') and n.lower() not in ('estadio altamira',) else n
    if t in ('escuela', 'uni'):
        for a, b in ((r'^(Escuela|Esc\.?) (Prim\.|Primaria)( Urbana| Federal| Fed\.?)?', 'Primaria'), (r'^(Escuela|Esc\.?) (Sec\.|Secundaria)( Fed\.| Federal)?', 'Secundaria'), (r'^(Escuela|Esc\.?) Preparatoria', 'Preparatoria'), (r'^(Escuela|Esc\.?) Telesecundaria', 'Telesecundaria'), (r' (Gral\.?|General) (?=(Vicente|Lázaro|Luis|Lazaro))', ' '), (r'(?i) (matutin[oa]|vespertin[oa]|A\.C\.?|bilingue)$', ''), (r' Expo\. Petrolera', ' Expropiación Petrolera'), (r'^Cetis', 'CETis'), (r'^Cecati', 'CECATI'), (r'^Cobat', 'COBAT'), (r'^Cobaev', 'COBAEV'), (r'^CBTa ', 'CBTA '), (r'No\. ?', '')): n = re.sub(a, b, n)
    w = n.split(); n = ' '.join(ACENTO.get(q, q) if q[:1].isupper() or q.isdigit() or (i and q.lower() in ('de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a', '&')) else q.capitalize() for i, q in enumerate(w))
    n = re.sub(r'(?<=\s)(De|Del|La|Las|Los|El|Y|En)(?=\s)', lambda m: m[1].lower() if m[1] in ('De', 'Del', 'Y', 'En') else m[1], n); n = re.sub(r'\b(de) (La|Las|Los|El)\b', lambda m: 'de '+m[2].lower(), n); return n.replace('Tamul', 'TAMUL').replace('Ninos', 'Niños').replace('Nino ', 'Niño ').replace('PriMaría', 'Primaria').replace('Dona ', 'Doña ').strip(' .,-')
def corto(n):
    n = limpia(re.split(r'\s[-–|•]\s|\(|\||,| - ', n)[0]); n = re.sub(r'(?i)\s+(cd\.? madero|ciudad madero|tampico|altamira)(,? tamps?\.?| tamaulipas)$', r' \1', n); return acentua(n)
for x in PL:
    if x.get('usado') or NO.search(x['k']): continue
    for e, cs, t, r, mi in S1:
        if x['basic_category'] in cs and e.match(x['k']):
            n = corto(nom(x)); n = re.sub(r'^Esc\.? ', 'Escuela ', n); n = re.sub(r'(?i)\s+(turno )?(matutin[oa]|vespertin[oa]|oficial|tm|tv)\b.*$', '', n)
            if len(n) <= LARGO+8 and len(n) > 5 and not re.fullmatch(r'(?i)(parque|plaza|hotel|escuela|capilla|parroquia|clinica|clínica|motel)s?', n): mete(x, n, t, r, mi)
            x['usado'] = 1; break
# ---------------- restaurantes y cafés: solo locales con página propia, confianza muy alta y dirección que cuadra
NOC = re.compile(r'modelorama|despecho|panaderia y|domicilio|pedidos|eventos|banquete|catering|cocina economica|casa(?! )|casero|postres|reposter|gelatina|cumple|snack|dogos|hot ?dog|ambulante|carrito|food ?truck|comedor|loncher|lonches|cenaduria|antojitos|tamales|fonda|tortiller|empanadas|elotes|desayunos|bar$|cantina|botanero|cervecer|\bdon\b|\bdona\b|\bdona?\b|\blic\b|hospital|venta|torteria express|abarrotes|depa|grill house|\bmi\b|\bmis\b|\btia\b|\babuel|vieja escuela|buffet infantil')
com = []
for x in PL:
    if x.get('usado') or x['basic_category'] not in ('restaurant', 'casual_eatery', 'cafe', 'coffee_shop', 'fast_food_restaurant') or x['confidence'] < .96 or NOC.search(x['k']): continue
    lo, la = x['p']; L = lejos(x['dir'], lo, la)
    if L is None or L > 70 or not x['websites'] or not re.search(r'\d', x['dir']): continue
    k = calle(x['dir']); n = corto(nom(x))
    if not 4 < len(n) <= 26 or not alto(lo, la): continue
    com.append((x, n, k))
for x, n, k in com: R.append(dict(n=n, t='cafe' if x['basic_category'] in ('cafe', 'coffee_shop') else 'comida', r=5, lo=x['p'][0], la=x['p'][1], d=direccion(x), f=dato(x)[0], m=dato(x)[1], c=x['confidence'], ch=1))
# ---------------- nombres de OpenStreetMap: parques, escuelas, puertos y zonas del mapa base; edificios con nombre
et = json.load(open(W+'tmp_p2/etiquetas.json'))
for n, t, r, lo, la in et:
    if t == 'parque': R.append(dict(n=n, t='parque', r={4: 2, 5: 3, 6: 4}.get(r, 4), lo=lo, la=la, d='', f=5, m='2026-12', osm=1))
    elif t == 'lugar':
        q = llano(n); tt = 'escuela' if re.search(r'escuela|colegio|cbtis|cetis|cecati|secundaria|primaria|instituto|preparatoria', q) else 'uni' if re.search('univers|tecnolog|facultad', q) else 'hospital' if 'hospital' in q else 'panteon' if re.search('panteon|cementerio|jardin de paz', q) else 'parque' if 'playa' in q else 'aero' if 'aeropuerto' in q else 'industria' if re.search(r'puerto|terminal|refiner|parque industrial|planta|tanque|astill|industr|cfe|pemex|petro|quimic|central|termo|s\.?a\.?', q) else None
        if tt: R.append(dict(n=n, t=tt, r={3: 1, 4: 1, 5: 3, 6: 4}.get(r, 4), lo=lo, la=la, d='', f=5, m='2026-12', osm=1))
OSMT = {'school': ('escuela', 5), 'kindergarten': ('escuela', 5), 'college': ('escuela', 4), 'cemetery': ('panteon', 4)}
for x in lee('land_use', columns=['names', 'class', 'geometry']):
    n = nom(x)
    if n and x['class'] in OSMT:
        p = shapely.point_on_surface(shapely.from_wkb(x['geometry'])); t, r = OSMT[x['class']]; n = corto(n)
        if 6 < len(n) < 46 and not re.fullmatch(r'(?i)(secundaria|escuela|primaria|supervisi.n escolar|jard.n de ni.os|kinder)', n): R.append(dict(n=n, t=t, r=r, lo=p.x, la=p.y, d='', f=5, m='2026-12', osm=1))
for x in lee('building', columns=['names', 'class', 'geometry']):
    n = nom(x); q = llano(n)
    if x['class'] in ('house', 'apartments') or not n: continue
    t = 'templo' if re.match('parroquia|iglesia (de|santa|san|maria)|capilla', q) else None
    if t: p = shapely.from_wkb(x['geometry']).centroid; R.append(dict(n=corto(n.split(';')[0]), t=t, r=5, lo=p.x, la=p.y, d='', f=5, m='2026-12', osm=1))

MON = [(llano(m['nombre']), m['centro']) for m in json.load(open(os.path.join(AQUI, '../../monumentos/expedientes/indice.json')))]
GEN = re.compile(r'(?i)^(campos?|canchas?|tam[uú]l|zona|avenida|quiosco|plaza 7|parque|plaza|escuela|primaria|secundaria|escuela primaria|jard[ií]n|kinder|preescolar|caic|centro de salud)$|^(campo|canchas?|zona|avenida|quiosco|tam[uú]l|kinder|preescolar|caic|centro de bienestar|jard[ií]n de ni|parque nuevo|parque de barrio|parque fortale|vivero de)(?! de golf)|supervisi|^18 de marzo$|^francia$|^linda vista$|^los mangos$|^siete y medio$|^san gerardo$|catedral|tecnologico de mexico altamira|^universidad autonoma de tamaulipas|esc\. prim\.$')
FUERA_ID = {('El Arenal', 'escuela')}
# Correcciones leídas una por una en la lista final. None quita el renglón.
MANO = {'Plaza ORO': 'Plaza Oro', 'Prepa Alramira': 'Prepa Altamira', 'Prepa Abierta Sep': 'Prepa Abierta SEP', 'Parque Vilas Náutico': 'Parque Villas Náutico', 'Unidad Deportiva Boreguerra': 'Unidad Deportiva Borreguera', 'Parque de los Pies Humedos': 'Parque de los Pies Húmedos', 'Plaza Principal. Anibal Cuellar Martínez': None, 'Plaza Palmas Tampico': None, 'Parque Tutelar': None,
  'Fiscalía General de Justicia de Tamaulipas': 'Fiscalía de Tamaulipas', 'Oficina Fiscal Ciudad Madero': 'Oficina Fiscal', 'Comapa Sur': 'COMAPA Sur', 'Condusef': 'Condusef', 'Complejo Deportivo de Playa de Ciudad Madero': 'Complejo Deportivo de Playa', 'Gimnasio de Box JL Vázquez': None, 'EL Gran Manolo': 'El Gran Manolo', 'El Líndero': 'El Lindero', 'Héroes And Villains': 'Heroes and Villains', 'Tacos de Cochinita B Tacos': None, 'Dominick\'s Fast Food': "Dominick's",
  'Parroquia Ntra Sra del Sagrado Corazón': 'Parroquia del Sagrado Corazón', 'Parroquia Nuestra Señora del Santísimo Rosario': 'Parroquia del Rosario', 'Parroquia Beato Fray Elías del Socorro Nieves': 'Parroquia Fray Elías Nieves', 'FEMSA- Coca Cola S.A': 'Coca-Cola FEMSA', 'Flex Américas SA de CV': 'Flex Américas', 'Central Termoeléctrica Altamira III & IV': 'Central Altamira III y IV', 'Central Termoeléctrica Altamira V': 'Central Altamira V',
  'Instituto Tecnológico de Ciudad Madero Campus II': 'Tec Madero Campus II', 'Primaria Articulo 3 Constitucional': 'Primaria Artículo 3 Constitucional', 'Secundaria General N 1 Benito Juárez García': 'Secundaria General 1 Benito Juárez', 'Secundaria Técnica Numero 63 Fidel Velazquez': 'Secundaria Técnica 63', 'Secundaria Fernando San Pedro I': 'Secundaria Fernando San Pedro', 'Instituto FROEBEL': 'Instituto Froebel', 'Instituto Anglo Mexican Middle And High School': 'Instituto Anglo Mexicano', 'Instituto Tamaulipas Division Primaria': None, 'Instituto Liceo Franco Americano AC de Tampico': 'Liceo Franco Americano', 'Colegio Juárez Lincon': 'Colegio Juárez Lincoln', 'Instituto de Contabilidad Integral': None, 'Instituto de Desarrollo Infantil Lenneberg': None, 'Escuela Preescolar Eva Sámano de López': None, 'Escuela Preescolar Malitzin': None, 'Amalia González Caballero de Castillo Ledon': 'Escuela Amalia González Caballero', 'Preparatoria Tecnologica Municipal Altamira': 'Preparatoria Tecnológica Municipal', 'Preparatoria Licenciado Benito Juárez': 'Preparatoria Benito Juárez', 'Primaria Juan Escutia/Leona Vicario': 'Primaria Juan Escutia', 'Instituto América': 'Instituto América', 'Telesecundaria Profr. Manuel Castellanos Lara': 'Telesecundaria Manuel Castellanos', 'Secundaria Profr. Alfonso Arroyo Flores': 'Secundaria Alfonso Arroyo Flores', 'Telesecundaria Lázaro Cárdenas del Rio': 'Telesecundaria Lázaro Cárdenas', 'Telesecundaria Prof Miguel Carranza Zaleta': 'Telesecundaria Miguel Carranza', 'Primaria Prof. Eliseo Zamudio López': 'Primaria Eliseo Zamudio', 'Primaria Prof. Patrocinio Huerta': 'Primaria Patrocinio Huerta', 'Primaria Profesor Andrés Osuna Hinojosa': 'Primaria Andrés Osuna', 'Primaria Lic. Álvaro G. y Fuentes': 'Primaria Álvaro Gálvez y Fuentes', 'Preparatoria Profesor Tirso Saldivar Acevedo': 'Preparatoria Tirso Saldívar', 'Secundaria 4 Andrés Araujo Araujo': 'Secundaria 4 Andrés Araujo', "Colegio Andre Berge Flipper's": 'Colegio André Berge', 'Hotel Hacienda Cañada Rica II': 'Hotel Hacienda Cañada Rica', 'Clínica Lindavista': None}
q2 = []
for q in R:
    if not q.get('cur'): q['n'] = pule(q['n'], q['t']) if q['n'] not in {n for _, n, *_ in CAD} and q['t'] != 'gasolina' else q['n']
    if not q.get('cur') and q['n'] in MANO:
        if MANO[q['n']] is None: cuenta['quitado a mano'] += 1; continue
        q['n'] = MANO[q['n']]
    k = llano(q['n']); cerca = [m for m, c in MON if D(c, (q['lo'], q['la'])) < 260 and len((set(m.split()) & set(k.split())) - {'de', 'la', 'del', 'el', 'tampico', 'ciudad', 'madero', 'plaza', 'las', 'antigua'}) >= (1 if q['t'] in ('parque', 'cultura', 'deporte', 'templo') else 2)]
    if not q.get('cur') and (GEN.search(q['n']) or GEN.search(sin(q['n'])) or (q['n'], q['t']) in FUERA_ID) or cerca and q['n'] != 'Museo de la Cultura Huasteca': cuenta['genérico o ya es monumento'] += 1; continue
    q2.append(q)
R = q2
# Dirección que se enseña: pareja y corta. Si después de limpiarla sigue rara, mejor no se enseña.
CORR = {'PiÒa': 'Piña', 'DoÒa': 'Doña', 'Jaurez': 'Juárez', 'Chiuahua': 'Chihuahua', 'Fernanco': 'Fernando', 'Bolulevard': 'Blvd.', 'Boulebard': 'Blvd.', 'Escolleas': 'Escolleras', 'Ayuntemiento': 'Ayuntamiento', 'Carrilllo': 'Carrillo', 'Jímenez': 'Jiménez', 'Alvaro': 'Álvaro', 'Obregon': 'Obregón', 'Adolfo Lopez': 'Adolfo López', 'Rosalio': 'Rosalío', 'Heroes': 'Héroes', 'Ejercito': 'Ejército', 'Rio': 'Río', 'Colon': 'Colón', 'Panuco': 'Pánuco', 'Mendez': 'Méndez', 'Haiti': 'Haití', 'Miron': 'Mirón', 'Diaz': 'Díaz', 'Andres': 'Andrés', 'Tamesi': 'Tamesí', 'Velazquez': 'Velázquez', 'Trafico': 'Tráfico', 'Division': 'División', 'Educacion': 'Educación', 'Nicolas': 'Nicolás', 'Japon': 'Japón', 'Peron': 'Perón', 'Ortíz': 'Ortiz', 'Fco.': 'Francisco', 'Cap.': 'Capitán', 'Lic.': '', 'Licenciado': '', 'Calzada': 'Calz.', 'Prolongacion': 'Prol.', 'Prolongación': 'Prol.', 'Carretera': 'Carr.', 'Ave': 'Av.', 'Ave.': 'Av.', 'AVE': 'Av.', 'AV.': 'Av.', 'Av': 'Av.', 'Avenida': 'Av.', 'Cll': 'Calle', 'Cll.': 'Calle', 'C.': 'Calle', 'C': 'Calle', 'OTE': 'Ote.', 'PTE': 'Pte.', 'NTE': 'Nte.', 'Ote': 'Ote.', 'Pte': 'Pte.', 'SUR': 'Sur', 'sur': 'Sur'}
def viste(d):
    if not d: return ''
    d = re.sub(r'(?i)[,\s]*\bC\.?P\b.*$|[,\s]+\d{5}$|\bS\s?/?\s?N\b|\bsn\b|\bsin n[uú]mero\b', '', d); d = re.sub(r'(?i)\s*(#|\bno\b\s*\.*|\bn(?= \d))\s*(?=\d)', ' ', d).replace('#', ' '); d = re.sub(r'(?<=[a-z]\.)(?=[A-Z])|,(?=\S)', lambda m: ', ' if m[0] == ',' else ' ', d)
    w = [(lambda b: ACENTO.get(CORR.get(b, b), CORR.get(b, b))+q[len(b):])(q.rstrip(',')) for q in d.split()]; w = [q.capitalize() if len(q) > 2 and q.isalpha() and q.isupper() else q for q in w]
    d = ' '.join(q for q in w if q); d = re.sub(r'(?<=\s)(DE|De|Del|DEL|LA|La|Las|LAS|Los|LOS|Y|E|Esquina|Esq|Entre)(?=\s)', lambda m: m[1].lower(), d); d = re.sub(r'(?i)^(sur|nte\.|ote\.|pte\.) (?=[a-z])|[\s,]+(esq|esquina|av\.|y|sm y|no)$', '', d)
    d = re.sub(r'(\d)(SUR|Sur)$', r'\1 Sur', re.sub(r'\bTampico[ -]([Mm])ante\b', 'Tampico-Mante', re.sub(r'\s+', ' ', d))); d = re.sub(r'\s+,', ',', d).strip(' .,-&')
    if len(d) > 46 and ',' in d: d = d.split(',')[0].strip()
    if re.search(r'(?i)devlyn|zapateria|papeleria|sin nombre|minisuper|comex$|\bSM\b|colegio|^y |^b-|[^\w\s.,/&-]|ornato|^cd|^limite de f|^fraccionamiento|^terminal$', d) or len(re.findall(r'[A-Za-zÁÉÍÓÚáéíóúñ]{3,}', d)) < 1 or re.fullmatch(r'(?i)(av|calle|avenida|carr)\.?', d) or len(d) > 60: return ''
    return re.sub(r'^DE ', 'De ', d[0].upper()+d[1:]).replace('&', 'y').replace('Av. Monterrey, 201', 'Av. Monterrey 201')
for q in R:
    if not q.get('cur'): q['d'] = viste(q['d'])
# ---------------- limpieza final: área, agua, repetidos, palabras vedadas
VEDADO = re.compile(r'(?i)\b(putos?|pend|verga|cog|sexy?|xxx|escort|amor|narco|muert|fans|memes|humor|busco|vendo|remate|traspaso|infonavit lote|depa|roomie|vacante|empleo|morena|\bpri\b|\bpan\b|\bprd\b|partido|candidat|diputad|regidor|senador|profet|brujo|tarot)\b|\d{7,}|https?|www|@|facebook|whats')
fin = []; orden = sorted(R, key=lambda q: (not q.get('cur'), not q.get('osm'), q['r'], q.get('f') != 4, -q.get('c', 0)))
STOP = {'de', 'del', 'la', 'las', 'los', 'el', 'y', 'tampico', 'madero', 'altamira', 'ciudad', 'cd', 'col', 'escuela', 'esc', 'parque', 'plaza', 'hotel', 'parroquia', 'iglesia', 'primaria', 'secundaria', 'jardin', 'ninos', 'preescolar', 'preparatoria', 'instituto', 'colegio', 'hospital', 'centro', 'gasolinera', 'nuestra', 'senora', 'san', 'santa', 'general', 'no', 'num', 'n', 'plaza', 'clinica', 'salud', 'inn', 'federal', 'publica', 'municipal', 'universidad', 'terminal', 'campus', 'tecnica'}
fam = {'uni': 'e', 'escuela': 'e', 'hospital': 's', 'clinica': 's', 'super': 'c', 'depto': 'c', 'plaza': 'c', 'mercado': 'c', 'casa': 'c', 'comercio': 'c'}
CADENAS = {n for _, n, *_ in CAD if n}
# Revisado contra las listas de cada cadena (LEEME.md): puntos que no son sucursal o están mal puestos
MALOS = [('Primaria Independencia', -97.86141, 22.21367), ('BBVA', -97.87444, 22.25141), ('BBVA', -97.87445, 22.24847), ('BBVA', -97.87447, 22.32873), ('BBVA', -97.87805, 22.31752), ('BBVA', -97.87383, 22.26265), ('BBVA', -97.93337, 22.39374), ('BBVA', -97.93764, 22.39616), ('Scotiabank', -97.8561, 22.21224), ('Coppel', -97.86513, 22.30969), ('BanCoppel', -97.86513, 22.30969), ('Coppel', -97.85637, 22.27401), ('Little Caesars', -97.93759, 22.40114), ('Little Caesars', -97.8451, 22.26754), ('KFC', -97.84987, 22.21284), ('Banamex', -97.86137, 22.21594), ('Banamex', -97.86332, 22.25819), ("Domino's", -97.83788, 22.24589), ('Santander', -97.83632, 22.18336), ('The Home Depot', -97.8731, 22.28083)]
numero = lambda d: (re.search(r'\b(\d{2,5})\b', d or '') or [None, None])[1]
def igual(a, b):
    if a['n'] == b['n'] and a['n'] in CADENAS and numero(a['d']) and numero(a['d']) == numero(b['d']) and D((a['lo'], a['la']), (b['lo'], b['la'])) < 1600: return True
    if a['t'] == b['t'] and a['d'] and a['d'] == b['d'] and llano(a['n']) == llano(b['n']): return True
    d = D((a['lo'], a['la']), (b['lo'], b['la'])); ka, kb = llano(a['n']), llano(b['n'])
    if a['t'] in ('aero', 'parque') and ka == kb and d < 2500: return True
    if d > 900: return False
    if ka == kb: return d < (80 if a['n'] in CADENAS and a['t'] != 'gasolina' else 90 if a['t'] == 'gasolina' else 900 if not a.get('cur') and not b.get('cur') and a['t'] not in ('super',) and 'gasolinera' not in ka else 400)
    if b.get('cur') and ka == kb and a.get('osm'): return True
    if {ka, kb} == {'club campestre tampico'} or 'aeropuerto' in ka and 'aeropuerto' in kb and a['t'] == 'aero': return True
    if a['t'] == b['t'] == 'gasolina': return d < 75
    A, B = set(ka.split())-STOP, set(kb.split())-STOP; f = fam.get(a['t'], a['t']) == fam.get(b['t'], b['t'])
    if f and A and B and (A <= B or B <= A) and d < 450: return True
    if f and len(A & B) >= 2 and d < 300: return True
    if b.get('cur') and f and a['t'] in ('hospital', 'clinica', 'uni', 'plaza', 'mercado', 'aero', 'terminal') and d < 110 and b['t'] == a['t']: return True
    if b.get('cur') and b['t'] == a['t'] == 'hotel' and d < 25: return True
    return False
G = {}
for q in orden:
    lo, la = q['lo'], q['la']
    if not (CAJA[0]+.002 < lo < CAJA[2]-.002 and CAJA[1]+.002 < la < CAJA[3]-.002): cuenta['fuera del área'] += 1; continue
    if from_agua(lo, la) and not q.get('osm') and q['n'] != 'Playa Miramar': cuenta['sobre agua'] += 1; print('AGUA', q['n'], lo, la) if q.get('cur') else 0; continue
    if any(q['n'] == n and D((lo, la), (x, y)) < 40 for n, x, y in MALOS): cuenta['fuera de la lista de la cadena'] += 1; continue
    if VEDADO.search(q['n']) or len(q['n']) < 2: cuenta['nombre vedado'] += 1; continue
    if not q.get('cur') and not q.get('osm') and EC.query([lo*KX, la*KY])[0] > 90: cuenta['sin edificios cerca'] += 1; continue
    c = (int(lo*KX//900), int(la*KY//900)); V_ = [o for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2) for o in G.get((c[0]+i, c[1]+j), [])]
    o = next((o for o in V_ if igual(q, o)), None)
    if o: cuenta['repetido'] += 1; (not o['d'] and q['d'] and D((lo, la), (o['lo'], o['la'])) < 150 and o.update(d=q['d'])); continue
    G.setdefault(c, []).append(q); fin.append(q)
# un mismo sitio no puede tener una docena de negocios encimados: quedan los 4 primeros a menos de 12 m
sobre = []; T = K.defaultdict(int)
for q in fin:
    k = [o for o in sobre if D((q['lo'], q['la']), (o['lo'], o['la'])) < 12]
    if len(k) >= 3 and not q.get('cur'): cuenta['encimado'] += 1; continue
    sobre.append(q)
fin = sobre
TK = list(TIPOS); fuentes_usadas = K.Counter(q['f'] for q in fin)
fin.sort(key=lambda q: (q['r'], TK.index(q['t']), q['n']))
sale = [[q['n'], TK.index(q['t']), q['r'], round(q['lo'], 5), round(q['la'], 5), alto(q['lo'], q['la']), q['f'], int(q['m'].replace('-', '')), q['d'] or 0] for q in fin]
json.dump(dict(version='Overture 2026-12-16', tipos=[[k, *TIPOS[k]] for k in TK], fuentes=FUENTES, lugares=sale), open(SAL+'comercios.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('quedan', len(sale), 'KB', os.path.getsize(SAL+'comercios.json')//1024); print('por tipo', dict(K.Counter(q['t'] for q in fin))); print('por rango', sorted(K.Counter(q['r'] for q in fin).items())); print('por fuente', {FUENTES[k]: v for k, v in fuentes_usadas.items()}); print('descartados', dict(cuenta)); print('OXXO', sum(q['n'] == 'OXXO' for q in fin))
if '--ver' in sys.argv:
    for t in TK: print('==', t, ' ; '.join(f"{q['n']}[{q['r']}]" for q in fin if q['t'] == t))
