#!/usr/bin/env python3
"""P2-90. Vista previa en PNG de lo que hay en los pmtiles (se decodifican las teselas z14, no los insumos).
uso: p2_90_vista.py oeste sur este norte ancho salida.png [h|u|a|c]"""
import sys, gzip, math, struct
from p2_comun import *
import mapbox_vector_tile as mvt
from pmtiles.reader import Reader, MmapSource
from PIL import Image, ImageDraw
w, s, e, n = map(float, sys.argv[1:5]); W_ = int(sys.argv[5]); modo = sys.argv[7] if len(sys.argv) > 7 else 'h'
mx = lambda lo: (lo+180)/360; my = lambda la: (1-math.asinh(math.tan(math.radians(la)))/math.pi)/2
x0, x1, y0, y1 = mx(w), mx(e), my(n), my(s); k = W_/(x1-x0); H = int((y1-y0)*k)
im = Image.new('RGB', (W_, H), (236, 230, 215)); d = ImageDraw.Draw(im); R = {}
for f in ('base', 'edificios'): R[f] = Reader(MmapSource(open(SAL+f+'.pmtiles', 'rb')))
Z = 14; N = 2**Z
def capa(f, c):
    for tx in range(int(x0*N), int(x1*N)+1):
        for ty in range(int(y0*N), int(y1*N)+1):
            b = R[f].get(Z, tx, ty)
            if not b: continue
            l = mvt.decode(gzip.decompress(b), default_options={'y_coord_down': True}).get(c)
            if not l: continue
            E = l['extent']
            for q in l['features']: yield tx, ty, E, q['geometry'], q['properties']
def pts(l, tx, ty, E): return [((tx+a/E)/N*k-x0*k, (ty+b/E)/N*k-y0*k) for a, b in l]
def polig(g): return g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']] if g['type'] == 'Polygon' else []
def lineas(g): return g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']] if g['type'] == 'LineString' else []
CS = dict(parque='#bcd9a0', industria='#d8cfd8', escuela='#efdcb0', hospital='#f1c9c4', comercio='#ecd2c0', panteon='#c5d2b5', playa='#f4e3b4', humedal='#c6dcc6', manglar='#7fb08a', bosque='#a9cf98', pasto='#d3e2b0', cancha='#a5d8a0', puerto='#c9c3dd', aeropuerto='#dcdce4', plaza='#e8dcc8')
for tx, ty, E, g, p in capa('base', 'suelo'):
    for q in polig(g): d.polygon(pts(q[0], tx, ty, E), fill=CS[p['tipo']])
agua = Image.new('L', im.size, 0); da = ImageDraw.Draw(agua)
for tx, ty, E, g, p in capa('base', 'agua'):
    for q in polig(g):
        t = Image.new('L', (1, 1)); da.polygon(pts(q[0], tx, ty, E), fill=255)
        for h in q[1:]: da.polygon(pts(h, tx, ty, E), fill=0)
im.paste((95, 160, 185), mask=agua); d = ImageDraw.Draw(im)
AN = dict(motorway=14, trunk=14, primary=12, secondary=10, tertiary=8, residential=6, living_street=5, unclassified=6, service=3, pedestrian=4, unknown=4)
mpp = 1/k*40075016*math.cos(math.radians((s+n)/2))
for tx, ty, E, g, p in capa('base', 'calles'):
    for q in lineas(g): d.line(pts(q, tx, ty, E), fill='#d06b4a' if p['puente'] else '#fdfbf5', width=max(1, round(AN.get(p['clase'], 2)/mpp)))
for tx, ty, E, g, p in capa('base', 'vias'):
    for q in lineas(g): d.line(pts(q, tx, ty, E), fill='#555555', width=1)
for tx, ty, E, g, p in capa('base', 'obras'):
    for q in polig(g): d.polygon(pts(q[0], tx, ty, E), fill='#8a7560')
    for q in lineas(g): d.line(pts(q, tx, ty, E), fill={'linea_electrica': '#aa66cc', 'muelle': '#8a7560'}.get(p['tipo'], '#777'), width=1)
if os.path.exists(SAL+'arboles.json'):
    A = json.load(open(SAL+'arboles.json')); A = A.get('teselas', A); B = open(SAL+'arboles.bin', 'rb').read()
    for c, v in A.items():
        if c.count('/') != 2: continue
        _, tx, ty = map(int, c.split('/'))
        if not (int(x0*N) <= tx <= int(x1*N) and int(y0*N) <= ty <= int(y1*N)): continue
        for i in range(v[1]):
            a, b, h, _ = struct.unpack_from('<HHBB', B, v[0]+6*i); X, Y = ((tx+a/65535)/N-x0)*k, ((ty+b/65535)/N-y0)*k; r = max(.7, h/5*.33/mpp); d.ellipse((X-r, Y-r, X+r, Y+r), fill=(70, 125, 70))
ESC = [(3, '#c9b79c'), (4.5, '#b79a76'), (6.5, '#c98f4e'), (9, '#d9702f'), (13, '#c43a2a'), (20, '#8f1d4b'), (35, '#4c1470'), (999, '#12062f')]
CU = {0: '#b9b2a6', 1: '#d9a877', 2: '#d6453d', 3: '#7d6bb0', 4: '#e0b400', 5: '#e6399b', 6: '#ffffff', 7: '#2b7fd0', 8: '#00a39a', 9: '#222222', 10: '#3355aa'}
CA = {0: '#bbbbbb', 2016: '#cfc6b4', 2017: '#fee08b', 2018: '#fdae61', 2019: '#f46d43', 2020: '#d53e4f', 2021: '#9e0142', 2022: '#5e4fa2', 2023: '#3288bd'}
for tx, ty, E, g, p in capa('edificios', 'edificios'):
    c = next(v for u, v in ESC if p['h'] < u) if modo == 'h' else CU[p['u']] if modo == 'u' else CA[p.get('a', 0)] if modo == 'a' else ('#%06x' % p['c'] if 'c' in p else '#b9b2a6')
    for q in polig(g): d.polygon(pts(q[0], tx, ty, E), fill=c, outline='#6b5d4a' if mpp < 1.2 else None)
im.save(sys.argv[6]); print(im.size, round(mpp, 2), 'm/px')
