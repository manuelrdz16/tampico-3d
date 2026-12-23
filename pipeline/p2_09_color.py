#!/usr/bin/env python3
"""P2-09. Color de techo para huellas grandes (>= 600 m2), muestreado del mosaico Sentinel-2 del atlas (10 m).
Se toma la mediana de los píxeles z14 cuyo centro cae dentro de la huella encogida 4 m (evita calle y sombra);
si hay menos de 3 píxeles no se asigna color. Es el color del mosaico, con su realce, no una medición del techo."""
from p2_comun import *
import io
from pmtiles.reader import Reader, MmapSource
from PIL import Image
from functools import lru_cache
t = pq.read_table(TMP+'edificios.parquet', columns=['wkb', 'area', 'u']); g = shapely.from_wkb(t['wkb'].to_numpy(zero_copy_only=False)); ar = t['area'].to_numpy()
R = Reader(MmapSource(open(SAL+'satelite.pmtiles', 'rb'))); Z = R.header()['max_zoom']; N = 2**Z
@lru_cache(64)
def tes(x, y):
    b = R.get(Z, x, y); return np.asarray(Image.open(io.BytesIO(b)).convert('RGB')) if b else None
T = tes(int((-97.8574+180)/360*N), int((1-np.arcsinh(np.tan(np.radians(22.2159)))/np.pi)/2*N)).shape[0]
col = np.full(len(g), -1); ii = np.flatnonzero(ar >= 600); enc = a_geo(shapely.buffer(a_utm(g[ii]), -4, join_style='mitre')); f = lambda la: (1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*N*T
for i, p in zip(ii, enc):
    if p.is_empty: continue
    w, s, e, n = p.bounds; x0, x1 = int((w+180)/360*N*T), int((e+180)/360*N*T); y0, y1 = int(f(n)), int(f(s))
    xs, ys = np.meshgrid(np.arange(x0, x1+1), np.arange(y0, y1+1)); xs, ys = xs.ravel(), ys.ravel()
    lo = (xs+.5)/(N*T)*360-180; la = np.degrees(np.arctan(np.sinh(np.pi*(1-2*(ys+.5)/(N*T))))); m = shapely.contains_xy(p, lo, la); xs, ys = xs[m], ys[m]
    v = [tes(int(a)//T, int(b)//T) for a, b in zip(xs, ys)]; v = [q[b % T, a % T] for q, a, b in zip(v, xs, ys) if q is not None]
    if len(v) < 3: continue
    r, h, b = np.median(np.array(v), 0).astype(int); col[i] = (r << 16) | (h << 8) | b
np.save(TMP+'color.npy', col); print('con color', (col >= 0).sum(), 'de', len(ii), 'T', T, 'Z', Z)
