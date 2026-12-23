"""Rutas y utilidades comunes de P2 (vectores y edificios)."""
import os, json
import numpy as np, shapely, pyarrow.parquet as pq
from pyproj import Transformer
W = os.path.expanduser('~/work/')
RAW, OBT, TMP = W+'raw/', W+'obt/', W+'tmp_p2/'
ATLAS = W+'atlas/'; SAL = ATLAS+'web/public/datos/'
os.makedirs(TMP, exist_ok=True); os.makedirs(SAL, exist_ok=True)
BBOX = (-98.06, 22.10, -97.74, 22.56)
AUTOR = 'Overture 2026-12-16.0'
_a = Transformer.from_crs(4326, 32614, always_xy=True); _b = Transformer.from_crs(32614, 4326, always_xy=True)
def a_utm(g): return shapely.transform(g, lambda c: np.column_stack(_a.transform(c[:, 0], c[:, 1])))
def a_geo(g): return shapely.transform(g, lambda c: np.column_stack(_b.transform(c[:, 0], c[:, 1])))
CAJA = shapely.box(*BBOX); CAJA_U = a_utm(shapely.segmentize(CAJA, .01))
def lee(tema, cols=None): return pq.read_table(RAW+tema+'.parquet', columns=cols)
def geoms(t): return shapely.from_wkb(t['geometry'].to_numpy(zero_copy_only=False))
def nombre(x):
    n = x.get('names') or {}
    return n.get('primary')
def municipios():
    """Municipios (county, land) recortados al área del atlas: {nombre: geometria geo}. Partes unidas."""
    d = {}
    for x in lee('division_area').to_pylist():
        if x['subtype'] == 'county' and x['class'] == 'land':
            g = shapely.make_valid(shapely.from_wkb(x['geometry'])).intersection(CAJA)
            if not g.is_empty: d[nombre(x)] = d[nombre(x)].union(g) if nombre(x) in d else g
    return d
def partes(g):
    """Polígonos simples de una geometría cualquiera."""
    return [p for p in shapely.get_parts(shapely.make_valid(g)) if p.geom_type == 'Polygon'] if g.geom_type != 'GeometryCollection' else \
        [q for p in g.geoms for q in partes(p) if p.area > 0]
def escribe_geojsonl(ruta, filas, dec=7):
    """filas: iterable de (geometria, propiedades)."""
    with open(ruta, 'w') as f:
        for g, p in filas:
            f.write('{"type":"Feature","properties":%s,"geometry":%s}\n' % (json.dumps(p, ensure_ascii=False), shapely.to_geojson(shapely.set_precision(g, 10**-dec, mode='pointwise'))))
def une(salida, entradas, nombre_, atribucion):
    """Une varios pmtiles vectoriales (tile-join 2.72 falla con pmtiles). Si dos traen la misma tesela, junta sus capas."""
    import gzip
    from pmtiles.reader import Reader, MmapSource, all_tiles
    from pmtiles.writer import Writer
    from pmtiles.tile import zxy_to_tileid, TileType, Compression
    d, vl, zs = {}, {}, []
    for e in entradas:
        s = MmapSource(open(e, 'rb')); r = Reader(s); h = r.header(); zs += [h['min_zoom'], h['max_zoom']]
        for l in r.metadata().get('vector_layers', []):
            if l['id'] in vl: o = vl[l['id']]; o['fields'].update(l['fields']); o['minzoom'] = min(o['minzoom'], l['minzoom']); o['maxzoom'] = max(o['maxzoom'], l['maxzoom'])
            else: vl[l['id']] = l
        for zxy, b in all_tiles(s): d.setdefault(zxy_to_tileid(*zxy), []).append(gzip.decompress(b))
    with open(salida, 'wb') as f:
        w = Writer(f)
        for k in sorted(d): w.write_tile(k, gzip.compress(b''.join(d[k]), 9, mtime=0))
        W_, S_, E_, N_ = [int(v*1e7) for v in BBOX]
        w.finalize(dict(tile_type=TileType.MVT, tile_compression=Compression.GZIP, min_zoom=min(zs), max_zoom=max(zs), min_lon_e7=W_, min_lat_e7=S_, max_lon_e7=E_, max_lat_e7=N_,
                        center_zoom=13, center_lon_e7=-978574000, center_lat_e7=222159000),
                   dict(name=nombre_, attribution=atribucion, vector_layers=list(vl.values())))
    print(salida, round(os.path.getsize(salida)/1e6, 2), 'MB', len(d), 'teselas')
