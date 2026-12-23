"""P1.12  agua.json, estadísticas del relieve por municipio y del agua."""
import json

import numpy as np
import pyarrow.parquet as pq
import rasterio
import shapely
from rasterio.features import rasterize

from p1_comun import BBOX, CENTRO, CRUDO, DEM, SALIDA, TMP, bbox_merc

J = lambda n: json.loads((TMP / f"{n}.json").read_text())
campo, flujo, color, lluv, cal = J("campo"), J("flujo"), J("agua_color"), J("agua_color_lluvias"), J("dem_calidad")
from p1_06_descarga_sentinel import FECHAS_SAT

ft = campo["f_tope_m"]
agua = {
    "version": 1,
    "bbox": list(bbox_merc()), "bbox_nota": "[x0, y0, x1, y1] Mercator normalizado 0..1, y0 = norte. u=(x-x0)/(x1-x0), v=(y-y0)/(y1-y0) con v=0 en la primera fila de la imagen.",
    "bbox_lonlat": list(BBOX), "centro": list(CENTRO),
    "campo": {"archivo": "agua_campo.png", "ancho": campo["ancho"], "alto": campo["alto"], "metros_por_pixel": campo["m_por_pixel"],
              "carga": "Usar premultiplyAlpha 'none' (createImageBitmap) y colorSpace lineal: G y B siguen ~100 m tierra adentro con A = 0. Filtro lineal, sin mipmaps en R.",
              "R": "distancia a la orilla en metros reales (0..255, satura); rompeolas cuentan como orilla",
              "G": "sqrt(F/F_tope), F = alcance eficaz del viento del ESE", "B": "sqrt(F/F_tope), viento del norte", "A": "fracción de agua",
              "f_tope_m": ft, "recuperar": "F = f_tope_m * (valor/255)^2"},
    "viento": {"brisa": {"viene_de_grados": 110, "ms_sugerido": 6, "canal": "G"}, "norte": {"viene_de_grados": 5, "ms_sugerido": 14, "canal": "B"},
               "calma": {"viene_de_grados": 110, "ms_sugerido": 2, "canal": "G"},
               "nota": "Los rumbos definen los canales. Las rapideces son valores de escena sugeridos, no mediciones."},
    "oleaje": {"nota": "Oleaje limitado por alcance (JONSWAP), agua honda; en la orilla la profundidad manda más.",
               "Hs_m": "0.0016 * sqrt(g*F/U^2) * U^2/g", "Tp_s": "0.286 * (g*F/U^2)^(1/3) * U/g", "g": 9.81},
    "flujo": {"archivo": "agua_flujo.png", "ancho": campo["ancho"], "alto": campo["alto"], "R": "este (0..255 -> -1..1)", "G": "norte (0..255 -> -1..1)",
              "B": "rapidez relativa 0..1; 1 = percentil 98 del centro del cauce", "ms_sugerido_en_1": 0.6, "ms_nota": "0.6 m/s es un valor de escena supuesto, no un aforo", **flujo},
    "color": {"archivo": "agua_color.webp", "ancho": 1024, "alto": 1592, "espacio": "sRGB",
              "formula": f"sRGB(reflectancia * {color['ganancia']}); para volver a reflectancia: lineal / {color['ganancia']}", **color},
    "color_lluvias": {"archivo": "agua_color_lluvias.webp", "nota": "Variante opcional: jul-oct, Pánuco café y pluma grande", **lluv},
    "agua_elevada": {"nota": "Cuerpos a más de 2.5 m de altura: el relieve NO baja a -2 ahí; el agua 3D a y=0 quedaría enterrada. Dibujarlos en 2D.", "cuerpos": cal["agua_elevada"]},
    "satelite": {"fechas": FECHAS_SAT},
    "fuentes": ["Overture Maps / © colaboradores de OpenStreetMap (ODbL)", "Contiene datos Copernicus Sentinel-2 modificados 2024-2026",
                "Copernicus DEM GLO-30 © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018"],
}
(SALIDA / "agua.json").write_text(json.dumps(agua, ensure_ascii=False, indent=1))

# ---------- estadísticas ----------
with rasterio.open(DEM) as s:
    Z, T = s.read(1), s.transform
H, W = Z.shape
lat = T.f + (np.arange(H) + .5) * T.e
lon = T.c + (np.arange(W) + .5) * T.a
dentro = ((lon >= BBOX[0]) & (lon <= BBOX[2]))[None] & ((lat >= BBOX[1]) & (lat <= BBOX[3]))[:, None]
ha = (abs(T.a) * 111320 * np.cos(np.radians(lat)) * abs(T.e) * 110700 / 1e4)[:, None] * np.ones((1, W))
from rasterio.warp import Resampling, reproject
from p1_04_dem import BF  # fracción construida a 1"
bf = np.repeat(np.repeat(BF, 3, 0), 3, 1)
with rasterio.open(TMP / "worldcover.tif") as s:
    wc = np.zeros((H, W), "u1")
    reproject(rasterio.band(s, 1), wc, dst_transform=T, dst_crs=4326, resampling=Resampling.nearest)
tierra = Z > -1.9
urb = tierra & (wc == 50)
t = pq.read_table(CRUDO / "division_area.parquet", columns=["geometry", "subtype", "class", "names", "is_land"]).to_pylist()
caja = shapely.box(*BBOX)
out = {}
def fila(m, geo=None):
    r = {}
    for n, k in (("tierra", m & tierra), ("urbano", m & urb), ("edificios", m & tierra & (bf > .1))):
        w = ha[k]; z = Z[k]
        if w.sum() < 5:
            continue
        r[n] = {"ha": round(float(w.sum())), "min": round(float(z.min()), 1), "max": round(float(z.max()), 1), "media": round(float(np.average(z, weights=w)), 1),
                "mediana": round(float(np.median(z)), 1), "pct_bajo_5m": round(100 * float(w[z < 5].sum() / w.sum()), 1), "pct_bajo_10m": round(100 * float(w[z < 10].sum() / w.sum()), 1),
                "pct_bajo_5m_si_modelo_errado_1.1m": [round(100 * float(w[z < 5 - e].sum() / w.sum()), 1) for e in (1.1, -1.1)]}
    return r
out["recuadro completo"] = fila(dentro)
for d in t:
    if d["subtype"] == "county" and d["class"] == "land":
        g = shapely.from_wkb(d["geometry"])
        c = g.intersection(caja)
        if c.is_empty:
            continue
        m = rasterize([(c, 1)], (H, W), transform=T, dtype="uint8") > 0
        r = fila(m)
        r["pct_municipio_en_recuadro"] = round(100 * c.area / g.area, 1)
        out[d["names"]["primary"]] = r
(TMP / "relieve_estadisticas.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
for k, v in out.items():
    print(k, json.dumps(v, ensure_ascii=False))
Zc = Z[int((CENTRO[1] - T.f) / T.e), int((CENTRO[0] - T.c) / T.a)]
print("altura en el centro", Zc, "| agua km2", round(float(ha[dentro & ~tierra].sum() / 100), 1))
