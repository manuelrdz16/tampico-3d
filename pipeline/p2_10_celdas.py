#!/usr/bin/env python3
"""P2-10. celdas.pmtiles: malla de 150 m (UTM 14N). p hab/ha (Meta HRSL v1.1), e elevación media m, d % construido,
n % de edificios con año conocido que aparecen después de 2016, v % verde (WorldCover 2021: arbolado, matorral, pasto, humedal, manglar), t edificios.
También guarda la población de HRSL por municipio y las coberturas por municipio para el resumen."""
from p2_comun import *
import rasterio, rasterio.features as rf, subprocess
from rasterio.windows import from_bounds
from rasterio.transform import from_origin
os.environ.setdefault('CURL_CA_BUNDLE', os.path.expanduser('~/.ccr/ca-bundle.crt')); os.environ.setdefault('GDAL_HTTP_PROXY', os.environ.get('HTTPS_PROXY', '')); os.environ['GDAL_DISABLE_READDIR_ON_OPEN'] = 'EMPTY_DIR'
C_ = 150; M = json.load(open(OBT+'malla.json')); X0 = M['x0']//C_*C_; Y1 = (M['y1']//C_+1)*C_; NX, NY = (M['x1']-X0)//C_+1, (Y1-M['y0'])//C_+1
F = 10; k = C_//F; xs = X0+F*(np.arange(NX*k)+.5); ys = Y1-F*(np.arange(NY*k)+.5)
red = lambda a, f=np.mean: f(a.reshape(NY, k, NX, k), axis=(1, 3))
# población
loc = TMP+'hrsl.tif'
if not os.path.exists(loc):
    with rasterio.open('/vsicurl/https://s3.amazonaws.com/dataforgood-fb-data/hrsl-cogs/hrsl_general/v1/cog_globallat_20_lon_-100_general-v1.1.tif') as d:
        w = from_bounds(-98.09, 22.07, -97.71, 22.59, d.transform).round_offsets().round_lengths(); a = d.read(1, window=w).astype('float32')
        with rasterio.open(loc, 'w', driver='GTiff', width=a.shape[1], height=a.shape[0], count=1, dtype='float32', crs=d.crs, transform=d.window_transform(w), compress='deflate') as s: s.write(a, 1)
def muestrea(ruta, dtype):
    with rasterio.open(ruta) as d: A = d.read(1); T = ~d.transform
    o = np.zeros((NY*k, NX*k), dtype)
    for i in range(0, NY*k, 1000):
        gx, gy = np.meshgrid(xs, ys[i:i+1000]); lo, la = _b.transform(gx.ravel(), gy.ravel()); c, r = T*(np.asarray(lo), np.asarray(la))
        o[i:i+1000] = A[np.clip(r.astype(int), 0, A.shape[0]-1), np.clip(c.astype(int), 0, A.shape[1]-1)].reshape(gx.shape)
    return o
from p2_comun import _b
H = np.nan_to_num(muestrea(loc, 'float32')); pix = (30.75*28.65)   # m2 por píxel de 1 segundo de arco a 22.3 N
pix = (1/3600*np.pi/180*6378137*np.cos(np.radians(22.33)))*(1/3600*110735); pob = red(H)/pix*1e4
D = muestrea(W+'dem_tampico.tif', 'float32'); agua = D <= -1.5; sec = np.where(agua, np.nan, D)
with np.errstate(all='ignore'):
    import warnings; warnings.simplefilter('ignore'); elev = red(sec, np.nanmean)
WC = muestrea(W+'tmp_p1/worldcover.tif', 'uint8'); verde = red(np.isin(WC, (10, 20, 30, 90, 95)))*100; fag = red(agua.astype('float32'))
# construido
t = pq.read_table(TMP+'edificios.parquet').to_pydict(); g = a_utm(shapely.from_wkb(t['wkb'])); cons = np.zeros((NY, NX), 'float32'); R = 2.5; kk = int(C_/R); tr = shapely.STRtree(g)
for i in range(0, NY, 40):
    n = min(40, NY-i); y1 = Y1-i*C_; j = tr.query(shapely.box(X0, y1-n*C_, X0+NX*C_, y1))
    if len(j): cons[i:i+n] = rf.rasterize(g[j], (n*kk, NX*kk), transform=from_origin(X0, y1, R, R), dtype='uint8').reshape(n, kk, NX, kk).mean((1, 3))*100
c = shapely.get_coordinates(shapely.centroid(g)); ci = ((c[:, 0]-X0)//C_).astype(int); cj = ((Y1-c[:, 1])//C_).astype(int); an = np.array(t['a'])
tot = np.zeros((NY, NX), int); con = tot.copy(); nue = tot.copy(); np.add.at(tot, (cj, ci), 1); np.add.at(con, (cj[an > 0], ci[an > 0]), 1); np.add.at(nue, (cj[an > 2016], ci[an > 2016]), 1)
fil = []
for j in range(NY):
    for i in range(NX):
        if fag[j, i] > .9 and tot[j, i] == 0 and pob[j, i] < 1: continue
        b = shapely.box(X0+i*C_, Y1-(j+1)*C_, X0+(i+1)*C_, Y1-j*C_)
        if not CAJA_U.intersects(b): continue
        p = dict(p=round(float(pob[j, i])), d=round(float(cons[j, i])), v=round(float(verde[j, i])))
        if np.isfinite(elev[j, i]): p['e'] = round(float(elev[j, i]), 1)
        if con[j, i] >= 3: p['n'] = round(100*nue[j, i]/con[j, i])
        if tot[j, i]: p['t'] = int(tot[j, i])
        fil.append((b, p))
q = a_geo(np.array([f[0] for f in fil])); escribe_geojsonl(TMP+'celdas.geojsonl', zip(q, (f[1] for f in fil)), 6)
subprocess.run(['tippecanoe', '-q', '-f', '-P', '-l', 'celdas', '-Z8', '-z14', '-pf', '-pk', '-pt', '-ps', '-D', '11', '-d', '12', '-b', '1', '-o', TMP+'celdas.pmtiles', TMP+'celdas.geojsonl'], check=True)
une(SAL+'celdas.pmtiles', [TMP+'celdas.pmtiles'], 'Malla de 150 m', 'Meta HRSL (CC BY 4.0), Copernicus GLO-30, ESA WorldCover 2021, Overture, Google Open Buildings')
print(len(fil), 'celdas; máx hab/ha', max(f[1]['p'] for f in fil))
# por municipio
mu = municipios(); S = {}
Tr = from_origin(X0, Y1, F, F); da = F*F/1e6
nomcob = {10: 'arbolado', 20: 'matorral', 30: 'pastizal', 40: 'cultivo', 50: 'construido', 60: 'suelo_desnudo', 80: 'agua', 90: 'humedal_herbaceo', 95: 'manglar'}
for n, m in list(mu.items())+[('area_atlas', CAJA)]:
    e = rf.rasterize([a_utm(shapely.segmentize(m, .005))], (NY*k, NX*k), transform=Tr, dtype='uint8') == 1
    S[n] = dict(km2=round(float(e.sum()*da), 1), poblacion_hrsl=int(round(float(H[e].sum())*F*F/pix)), cobertura_km2={v: round(float((WC[e] == c_).sum()*da), 1) for c_, v in nomcob.items()},
                elevacion_m={p: round(float(np.nanpercentile(sec[e], p)), 1) for p in (5, 50, 95)}, tierra_bajo_2m_km2=round(float((sec[e] < 2).sum()*da), 1), tierra_bajo_5m_km2=round(float((sec[e] < 5).sum()*da), 1))
json.dump(S, open(TMP+'municipios_raster.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(S, ensure_ascii=False))
