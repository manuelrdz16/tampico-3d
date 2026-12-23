#!/usr/bin/env python3
"""P2-08. Árboles de la zona urbana desde el mapa de altura de copas v2 de Meta y WRI (CHMv2, 1 m, CC BY 4.0).
Son máximos locales del dosel, no un censo: cada punto es la cima de una copa detectada por el modelo (error medio
publicado 3.0 m en altura; 80 % de las imágenes son de 2018 a 2020). Ventana de búsqueda según la altura: 2.2 m de radio
para copas de 3 a 6 m, 4.4 m hasta 10 m y 6.6 m arriba de 10 m.
Zona: a menos de unos 250 m de un grupo de 6 edificios o más (la densidad baja entre 140 y 300 m), parques de OSM y orla de la Laguna del
Carpintero (150 m). Nunca dentro de huellas, sobre calles ni en agua.
arboles.bin: registros de 6 bytes little-endian (Uint16 x, Uint16 y, Uint8 altura = m x 5, Uint8 variante)
arboles.json: {"14/x/y": [offset en BYTES, n]}. Dentro de cada tesela van primero los más altos (con algo de azar), así
que dibujar solo los primeros k da un subconjunto razonable.
variante: 0 y 1 frondoso, 6 palma (SUPUESTA: solo cerca del mar y al azar), 4 mangle (dentro de manglar de ESA WorldCover)."""
from p2_comun import *
import rasterio, rasterio.features as rf, gc
from rasterio.windows import from_bounds
from scipy import ndimage as nd
B = 'https://s3.amazonaws.com/dataforgood-fb-data/forests/v2/global/dinov3_global_chm_v2_ml3/chm/'
R = 6378137.0; mx = lambda lo: np.radians(lo)*R; my = lambda la: R*np.arcsinh(np.tan(np.radians(la)))
am = lambda g: shapely.transform(g, lambda c: np.column_stack([mx(c[:, 0]), my(c[:, 1])]))
K = 1/np.cos(np.radians(22.3))   # metros mercator por metro real
edi = shapely.from_wkb(pq.read_table(TMP+'edificios.parquet', columns=['wkb'])['wkb'].to_numpy(zero_copy_only=False)); edi = am(edi)
AN = dict(motorway=8, trunk=8, primary=7, secondary=6, tertiary=4.5, residential=3.2, unclassified=3.2, living_street=2.8, unknown=2.5, service=2, pedestrian=0, footway=0)
ca = [am(shapely.from_wkb(x['geometry'])).buffer(AN.get(x['class'], 1.5)*K) for x in lee('segment').to_pylist() if AN.get(x['class'], 1.5) > 0]
ca += [am(shapely.from_wkb(x['geometry'])).buffer(3*K) for x in lee('segment').to_pylist() if x['subtype'] == 'rail']
ag = pq.read_table(TMP+'agua.parquet').to_pydict(); agua = am(shapely.from_wkb(ag['wkb']))
carp = am(np.array([g for g, n in zip(shapely.from_wkb(ag['wkb']), ag['nombre']) if n == 'Laguna del Carpintero'])); carp = shapely.union_all(carp).buffer(150*K)
par = [am(shapely.make_valid(shapely.from_wkb(x['geometry']))) for x in lee('land_use').to_pylist() if x['class'] in ('park', 'golf_course', 'cemetery', 'garden')]
S = [json.loads(l) for l in open(TMP+'base/suelo.geojsonl')]; mang = [am(shapely.geometry.shape(s['geometry'])) for s in S if s['properties']['tipo'] == 'manglar']
te, tc, ta = shapely.STRtree(edi), shapely.STRtree(ca), shapely.STRtree(agua)
XS, YS, HS = [], [], []
cel = {}; c = shapely.centroid(edi); cx, cy = shapely.get_x(c), shapely.get_y(c)
for t in ('0231323221', '0231323223'):
    if not os.path.exists(TMP+t+'.tif'): import urllib.request; urllib.request.urlretrieve(B+t+'.tif', TMP+t+'.tif')
    with rasterio.open(TMP+t+'.tif') as d:
        P = 4096; bx = (mx(BBOX[0]), my(BBOX[1]), mx(BBOX[2]), my(BBOX[3])); w = from_bounds(*bx, d.transform)
        r0, r1 = max(0, int(w.row_off)), min(d.height, int(w.row_off+w.height)); c0, c1 = max(0, int(w.col_off)), min(d.width, int(w.col_off+w.width))
        for r in range(r0, r1, P):
            for q in range(c0, c1, P):
                m = 12; rr, qq = max(0, r-m), max(0, q-m); hh, ww = min(r1, r+P)-rr+m, min(c1, q+P)-qq+m; hh = min(hh, d.height-rr); ww = min(ww, d.width-qq)
                win = rasterio.windows.Window(qq, rr, ww, hh); T = d.window_transform(win); caja = shapely.box(*d.window_bounds(win))
                # zona: densidad de edificios
                near = (cx > caja.bounds[0]-300) & (cx < caja.bounds[2]+300) & (cy > caja.bounds[1]-300) & (cy < caja.bounds[3]+300)
                f = 32; sh = (hh//f+1, ww//f+1)
                H, _, _ = np.histogram2d((T.f-cy[near])/(-T.e)/f, (cx[near]-T.c)/T.a/f, bins=sh, range=[[0, sh[0]], [0, sh[1]]])
                z = nd.uniform_filter(H, 19)*361 >= 6
                pz = [p for p in par if p.intersects(caja)]+([carp] if carp.intersects(caja) else [])
                if not z.any() and not pz: continue
                zona = np.kron(z, np.ones((f, f), bool))[:hh, :ww]
                if pz: zona |= rf.rasterize(pz, (hh, ww), transform=T).astype(bool)
                a = d.read(1, window=win); a[a > 60] = 0
                no = np.zeros((hh, ww), 'uint8')
                for tr, L, bf in ((te, edi, 0), (tc, ca, 0), (ta, agua, 0)):
                    j = tr.query(caja)
                    if len(j): rf.rasterize([L[i] for i in j], out=no, transform=T, all_touched=True)
                g = nd.gaussian_filter(a.astype('float32'), 1.0); g += np.random.default_rng(r*7+q).random(g.shape, 'float32')*1e-3
                ok = np.zeros_like(zona)
                for lo, hi, v in ((2.5, 6, 5), (6, 10, 9), (10, 99, 13)): ok |= (g >= lo) & (g < hi) & (nd.maximum_filter(g, v) == g)
                ok &= zona & (no == 0) & (a >= 3)
                yy, xx = np.nonzero(ok); s = (yy >= r-rr) & (yy < r-rr+P) & (xx >= q-qq) & (xx < q-qq+P); yy, xx = yy[s], xx[s]
                h = nd.maximum_filter(a, 3)[yy, xx]
                XS.append(T.c+(xx+.5)*T.a); YS.append(T.f+(yy+.5)*T.e); HS.append(h)
                del a, g, no, ok, zona; gc.collect()
    print(t, sum(map(len, XS)), flush=True)
x, y, h = np.concatenate(XS), np.concatenate(YS), np.concatenate(HS).astype(float); rng = np.random.default_rng(1823)
k = (x > mx(BBOX[0])) & (x < mx(BBOX[2])) & (y > my(BBOX[1])) & (y < my(BBOX[3])); x, y, h = x[k], y[k], h[k]
from scipy.spatial import cKDTree
d6 = cKDTree(np.column_stack([cx, cy])).query(np.column_stack([x, y]), k=6)[0][:, 5]/K; k = rng.random(len(x)) < np.clip((300-d6)/160, 0, 1)   # orilla difusa, sin cortes rectos
i, _ = shapely.STRtree(par+[carp]).query(shapely.points(x, y), 'intersects'); k[np.unique(i)] = True; x, y, h = x[k], y[k], h[k]
total = len(x); TOPE = 350000
if total > TOPE:   # aclarado: lejos de los edificios primero
    dist = cKDTree(np.column_stack([cx, cy])).query(np.column_stack([x, y]))[0]/K
    peso = np.exp(-dist/90)+.12+.02*h; o = np.argsort(-(rng.random(total)**(1/peso)))[:TOPE]; x, y, h = x[o], y[o], h[o]
h = np.clip(h+rng.uniform(-.4, .4, len(h)), 3, 50)   # el dato es entero en metros: se reparte dentro del metro
pt = shapely.points(x, y); var = (rng.random(len(x)) < .4).astype('uint8')
mar = shapely.union_all([g for g, t in zip(agua, ag['tipo']) if t == 'mar']); shapely.prepare(mar)
cerca = np.zeros(len(x), bool); est = x > mx(-97.87); cerca[est] = shapely.dwithin(pt[est], mar, 700*K); var[cerca & (rng.random(len(x)) < .6)] = 6
if mang:
    i, _ = shapely.STRtree(mang).query(pt, 'intersects'); var[np.unique(i)] = 4
N = 2**14; u = (x/(np.pi*R)+1)/2*N; v = (1-y/(np.pi*R))/2*N; tx, ty = u.astype(int), v.astype(int)
rec = np.zeros(len(x), dtype=[('x', '<u2'), ('y', '<u2'), ('h', 'u1'), ('v', 'u1')]); rec['x'] = (u-tx)*65535; rec['y'] = (v-ty)*65535; rec['h'] = np.rint(h*5); rec['v'] = var
o = np.lexsort((-(h+rng.random(len(x))*4), ty, tx)); rec, tx, ty = rec[o], tx[o], ty[o]
kk, ini, n = np.unique(tx*100000+ty, return_index=True, return_counts=True)
rec.tofile(SAL+'arboles.bin'); json.dump({f'14/{a//100000}/{a % 100000}': [int(i)*6, int(c)] for a, i, c in zip(kk, ini, n)}, open(SAL+'arboles.json', 'w'), separators=(',', ':'))
q = dict(copas_detectadas=int(total), arboles=len(rec), altura_pct={p: round(float(np.percentile(h, p)), 1) for p in (5, 25, 50, 75, 95, 99)}, variantes={int(a): int(b) for a, b in zip(*np.unique(var, return_counts=True))}, max_por_tesela=int(n.max()), teselas=len(n))
json.dump(q, open(TMP+'arboles_resumen.json', 'w'), indent=1); print(q, os.path.getsize(SAL+'arboles.bin')/1e6, 'MB')
