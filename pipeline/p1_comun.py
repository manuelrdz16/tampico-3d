"""Funciones y constantes que comparten los pasos p1_* (ráster y agua).

Todo el trabajo intermedio va a ~/work/tmp_p1 y las salidas a web/public/datos.
"""
import io
import math
import os
from pathlib import Path

import numpy as np

CASA = Path.home() / "work"
CRUDO = CASA / "raw"
TMP = CASA / "tmp_p1"
RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "web" / "public" / "datos"
TMP.mkdir(parents=True, exist_ok=True)
SALIDA.mkdir(parents=True, exist_ok=True)

# Oeste, sur, este, norte del atlas (grados WGS84) y centro de la escena.
BBOX = (-98.06, 22.10, -97.74, 22.56)
CENTRO = (-97.8574, 22.2159)
DEM = CASA / "dem_tampico.tif"
R_TIERRA = 6378137.0
MUNDO = 2 * math.pi * R_TIERRA  # ancho del mundo en EPSG:3857

# Lectura remota de COG por el proxy de la sesión (sólo hace falta si existe).
_ca = Path.home() / ".ccr" / "ca-bundle.crt"
if _ca.exists():
    os.environ.setdefault("CURL_CA_BUNDLE", str(_ca))
if os.environ.get("HTTPS_PROXY"):
    os.environ.setdefault("GDAL_HTTP_PROXY", os.environ["HTTPS_PROXY"])
os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("GDAL_HTTP_MULTIPLEX", "YES")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "4")
os.environ.setdefault("GDAL_HTTP_RETRY_DELAY", "2")
os.environ.setdefault("GDAL_CACHEMAX", "256")


# ---------- Mercator ----------
def merc(lon, lat):
    """lon/lat a Mercator normalizado 0..1 (y crece hacia el sur, como MapLibre)."""
    lon, lat = np.asarray(lon, float), np.asarray(lat, float)
    return (lon + 180) / 360, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2


def merc_inv(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    return x * 360 - 180, np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * y))))


def bbox_merc(b=BBOX):
    """[x0, y0, x1, y1] normalizado; y0 es el borde norte."""
    x0, y1 = merc(b[0], b[1])
    x1, y0 = merc(b[2], b[3])
    return float(x0), float(y0), float(x1), float(y1)


def bbox_3857(b=BBOX):
    x0, y0, x1, y1 = bbox_merc(b)
    return ((x0 - .5) * MUNDO, (.5 - y1) * MUNDO, (x1 - .5) * MUNDO, (.5 - y0) * MUNDO)


def malla_3857(ancho, b=BBOX, margen=0):
    """Transformación afín y tamaño de una malla Mercator con `ancho` pixeles
    sobre el recuadro; `margen` agrega pixeles por cada lado."""
    from rasterio.transform import from_origin
    x0, y0, x1, y1 = bbox_3857(b)
    p = (x1 - x0) / ancho
    alto = int(round((y1 - y0) / p))
    py = (y1 - y0) / alto
    t = from_origin(x0 - margen * p, y1 + margen * py, p, py)
    return t, ancho + 2 * margen, alto + 2 * margen, p


ESCALA = math.cos(math.radians((BBOX[1] + BBOX[3]) / 2))  # metros reales por metro Mercator


# ---------- Vectores de Overture ----------
def leer_overture(tema, filtro=None):
    """Lista de (geometría, clase, subtipo, nombre) de un tema."""
    import pyarrow.parquet as pq
    import shapely
    t = pq.read_table(CRUDO / f"{tema}.parquet", columns=["geometry", "class", "subtype", "names", "level"])
    sal = []
    for g, c, s, n, nivel in zip(*(t[k].to_pylist() for k in ("geometry", "class", "subtype", "names", "level"))):
        n = (n or {}).get("primary")
        if filtro is None or filtro(c, s, n):
            sal.append((shapely.from_wkb(bytes(g)), c, s, n))
    return sal


# Anchos supuestos (m) para cauces que Overture sólo trae como línea.
ANCHO_LINEA = {"canal": 12, "drain": 5, "stream": 6, "river": 25}


def a_3857(geoms):
    import shapely
    from pyproj import Transformer
    tr = Transformer.from_crs(4326, 3857, always_xy=True)
    return shapely.transform(geoms, lambda c: np.column_stack(tr.transform(c[:, 0], c[:, 1])))


def agua_poligonos(margen=0.15, albercas=False, lineas=False):
    """Polígonos de agua en EPSG:3857, recortados a un recuadro con margen.
    Devuelve lista de (polígono, clase, nombre)."""
    import shapely
    caja = shapely.box(BBOX[0] - margen, BBOX[1] - margen, BBOX[2] + margen, BBOX[3] + margen)
    geoms, meta = [], []
    for g, c, s, n in leer_overture("water"):
        if c == "swimming_pool" and not albercas:
            continue
        if g.geom_type.endswith("LineString"):
            if not lineas:
                continue
        elif not g.geom_type.endswith("Polygon"):
            continue
        g = shapely.make_valid(g).intersection(caja)
        if g.is_empty:
            continue
        geoms.append(g)
        meta.append((c, n))
    geoms = a_3857(np.array(geoms, dtype=object))
    sal = []
    for g, (c, n) in zip(geoms, meta):
        if "Line" in g.geom_type:
            g = g.buffer(ANCHO_LINEA.get(c, 6) / 2 / ESCALA, cap_style="flat")
        sal.append((g, c, n))
    return sal


# ---------- PMTiles ----------
def teselas(b, z):
    n = 2 ** z
    x0, y0, x1, y1 = bbox_merc(b)
    for ty in range(int(y0 * n), int(math.ceil(y1 * n))):
        for tx in range(int(x0 * n), int(math.ceil(x1 * n))):
            yield tx, ty


def escribir_pmtiles(ruta, dame, zmin, zmax, tipo, metadatos, b=BBOX):
    """`dame(z,x,y)` devuelve bytes o None. Escribe por id creciente."""
    from pmtiles.tile import Compression, TileType, zxy_to_tileid
    from pmtiles.writer import Writer
    lista = sorted((zxy_to_tileid(z, x, y), z, x, y) for z in range(zmin, zmax + 1) for x, y in teselas(b, z))
    ruta = Path(ruta)
    prov = ruta.with_suffix(".parcial")
    n = 0
    with open(prov, "wb") as f:
        w = Writer(f)
        for i, z, x, y in lista:
            d = dame(z, x, y)
            if d:
                w.write_tile(i, d)
                n += 1
        w.finalize({
            "tile_type": getattr(TileType, tipo), "tile_compression": Compression.NONE,
            "min_zoom": zmin, "max_zoom": zmax,
            "min_lon_e7": int(b[0] * 1e7), "min_lat_e7": int(b[1] * 1e7),
            "max_lon_e7": int(b[2] * 1e7), "max_lat_e7": int(b[3] * 1e7),
            "center_zoom": 12, "center_lon_e7": int(CENTRO[0] * 1e7), "center_lat_e7": int(CENTRO[1] * 1e7),
        }, metadatos)
    prov.replace(ruta)
    print(f"{ruta.name}: {n} teselas, {ruta.stat().st_size/1e6:.2f} MB")


def ventana_tesela(z, x, y, px=256):
    """Transformación EPSG:3857 de una tesela."""
    from rasterio.transform import from_origin
    lado = MUNDO / 2 ** z
    return from_origin(x * lado - MUNDO / 2, MUNDO / 2 - y * lado, lado / px, lado / px)


def imagen_bytes(arr, formato, **kw):
    from PIL import Image
    f = io.BytesIO()
    Image.fromarray(arr).save(f, formato, **kw)
    return f.getvalue()
