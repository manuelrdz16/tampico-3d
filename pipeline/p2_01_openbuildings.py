#!/usr/bin/env python3
"""P2-01. Recorta Google Open Buildings 2.5D Temporal v1 (CC BY 4.0) al área del atlas.

Lee por ventanas, sin bajar los GeoTIFF completos (700 MB cada uno):
  2023: altura y presencia a 1 m (vista reducida 2x del original de 0.5 m)
  2016 a 2023: presencia a 2 m (vista reducida 4x)
La resolución efectiva del producto es de unos 4 m, así que no se pierde nada útil.
Salida: ~/work/obt/{alt_2023,pre_2023_1m,pre_AAAA}.dat (uint8, memmap) y malla.json
  altura: metros x 2 ; presencia: confianza x 200 ; 255 = sin dato
Se puede volver a correr: las teselas terminadas se anotan en hechas.txt
"""
import os, json, time, sys, threading, urllib.request
from concurrent.futures import ThreadPoolExecutor
os.environ.setdefault('CURL_CA_BUNDLE', os.path.expanduser('~/.ccr/ca-bundle.crt'))
if os.environ.get('HTTPS_PROXY'): os.environ.setdefault('GDAL_HTTP_PROXY', os.environ['HTTPS_PROXY'])
os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'
os.environ['GDAL_CACHEMAX'] = '256'
os.environ['GDAL_HTTP_MAX_RETRY'] = '6'; os.environ['GDAL_HTTP_RETRY_DELAY'] = '2'
os.environ['CPL_VSIL_CURL_CHUNK_SIZE'] = '1048576'
import numpy as np, rasterio
from rasterio.windows import Window
from pyproj import Transformer
D = os.path.expanduser('~/work/obt/'); os.makedirs(D, exist_ok=True)
BBOX = (-98.06, 22.10, -97.74, 22.56)
BASE = 'https://storage.googleapis.com/open-buildings-temporal-data/v1/'
T = Transformer.from_crs(4326, 32614, always_xy=True)
xs, ys = zip(*[T.transform(x, y) for x in BBOX[::2] for y in BBOX[1::2]])
X0, Y0, X1, Y1 = (int(min(xs))//4*4-8, int(min(ys))//4*4-8, int(max(xs))//4*4+8, int(max(ys))//4*4+8)
json.dump(dict(x0=X0, y0=Y0, x1=X1, y1=Y1, crs='EPSG:32614'), open(D+'malla.json', 'w'))

def mm(nombre, res):
    f = D+nombre+'.dat'; sh = ((Y1-Y0)//res, (X1-X0)//res)
    if not os.path.exists(f):
        a = np.memmap(f, 'uint8', 'w+', shape=sh); a[:] = 255; a.flush()
    return np.memmap(f, 'uint8', 'r+', shape=sh)

def fuentes(anio):
    f = D+f'm_{anio}.json'
    if not os.path.exists(f):
        urllib.request.urlretrieve(f'{BASE}manifests/85_EPSG_32614_{anio}_06_30.json', f)
    m = json.load(open(f)); r = []
    for t in m['tilesets']:
        for s in t['sources']:
            a, d = s['affineTransform'], s['dimensions']
            x0, y1 = a['translateX'], a['translateY']; x1 = x0+a['scaleX']*d['width']; y0 = y1+a['scaleY']*d['height']
            if x1 > X0 and x0 < X1 and y1 > Y0 and y0 < Y1: r.append((s['uris'][0], x0, y0, x1, y1))
    pre = m['uriPrefix'].split('/v1/')[1]
    return [(BASE+pre+u, *b) for u, *b in r]

hechas = set(open(D+'hechas.txt').read().split()) if os.path.exists(D+'hechas.txt') else set()
cand = threading.Lock()
def baja(tarea):
    nombre, url, (tx0, ty0, tx1, ty1), res, banda, esc = tarea
    clave = nombre+'|'+url.split('/')[-1]
    if clave in hechas: return
    dst = mm(nombre, res); niv = {1: 13, 2: 12}[res]  # las vistas van de la mas chica a la mas grande
    ax0, ax1 = max(tx0, X0), min(tx1, X1); ay0, ay1 = max(ty0, Y0), min(ty1, Y1)
    with rasterio.open('/vsicurl/'+url, OVERVIEW_LEVEL=niv) as d:
        P = 2048
        c0, c1 = int((ax0-tx0)/res), int((ax1-tx0)/res); r0, r1 = int((ty1-ay1)/res), int((ty1-ay0)/res)
        for r in range(r0, r1, P):
            for c in range(c0, c1, P):
                h, w = min(P, r1-r), min(P, c1-c)
                for k in range(6):
                    try: a = d.read(banda, window=Window(c, r, w, h)); break
                    except Exception as e: err = e; time.sleep(3*(k+1))
                else: raise err
                ok = a > -1; v = np.clip(np.rint(a*esc), 0, 254).astype('uint8')
                yy = int((Y1-ty1)/res)+r; xx = int((tx0-X0)/res)+c
                z = dst[yy:yy+h, xx:xx+w]; z[ok] = v[ok]
    dst.flush()
    with cand: open(D+'hechas.txt', 'a').write(clave+'\n')
    print(round(time.time()-t0), clave, flush=True)

if __name__ == '__main__':
    t0 = time.time(); tareas = []
    for u, *b in fuentes(2023):
        tareas += [('alt_2023', u, b, 1, 2, 2), ('pre_2023_1m', u, b, 1, 3, 200)]
    for an in (2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023):
        tareas += [(f'pre_{an}', u, b, 2, 3, 200) for u, *b in fuentes(an)]
    for n, r in {(t[0], t[3]) for t in tareas}: mm(n, r)
    with ThreadPoolExecutor(6) as ex: list(ex.map(baja, tareas))
    print('LISTO', round(time.time()-t0))
