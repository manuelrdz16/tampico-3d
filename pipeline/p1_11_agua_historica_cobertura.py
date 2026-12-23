"""P1.11  agua_historica.pmtiles (JRC GSW 1984-2021) y cobertura.pmtiles (ESA WorldCover 2021).

Ambas con paleta en RGBA, WebP sin pérdida, z8-13, sin interpolar clases.
"""
import json

import numpy as np
import rasterio
from rasterio.warp import Resampling, reproject

from p1_comun import BBOX, SALIDA, TMP, escribir_pmtiles, imagen_bytes, ventana_tesela

# WorldCover: colores propios, en armonía con el atlas (los nombres son los de la ESA)
CLASES = {10: ("Arbolado", "#2f6b4a"), 20: ("Matorral", "#9a9a5b"), 30: ("Pastizal", "#b9c77a"), 40: ("Cultivo", "#e2b866"),
          50: ("Construido", "#c8553d"), 60: ("Suelo desnudo", "#e8dcc3"), 80: ("Agua permanente", "#2f7f95"),
          90: ("Humedal herbáceo", "#5fae9b"), 95: ("Manglar", "#1f8a70")}
# JRC: % de meses con agua. De arena (rara vez) a azul profundo (siempre)
PALETA = [(1, "#f3dfb8"), (15, "#f0b26b"), (35, "#dd7d6a"), (55, "#9a6fa8"), (75, "#4a78b5"), (95, "#17627f"), (100, "#0b4a5e")]
hexa = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]

lut_c = np.zeros((256, 4), "u1")
for k, (_, h) in CLASES.items():
    lut_c[k] = hexa(h) + [255]
lut_h = np.zeros((256, 4), "u1")
x = np.arange(1, 101)
for i in range(3):
    lut_h[1:101, i] = np.round(np.interp(x, [p for p, _ in PALETA], [hexa(h)[i] for _, h in PALETA]))
lut_h[1:101, 3] = np.round(np.interp(x, [1, 10, 100], [110, 200, 255]))


def capa(src, lut, clases):
    s = rasterio.open(src)
    A = s.read(1)

    def dame(z, x, y):
        t = ventana_tesela(z, x, y)
        d = np.full((256, 256), 255, "u1")  # 255 y no 0: GDAL cambia 0 por 1 si 0 es "sin dato"
        reproject(A, d, src_transform=s.transform, src_crs=s.crs, dst_transform=t, dst_crs=3857, src_nodata=None, dst_nodata=255,
                  resampling=Resampling.mode if clases and z < 13 else Resampling.nearest)
        d[d == 255] = 0
        if not d.any():
            return None
        c = lut[d]
        return imagen_bytes(c, "WEBP", lossless=True, quality=100, method=4)
    return dame


if __name__ == "__main__":
    escribir_pmtiles(SALIDA / "agua_historica.pmtiles", capa(TMP / "gsw_ocurrencia.tif", lut_h, False), 8, 13, "WEBP", {
        "name": "Agua 1984-2021 (porcentaje de meses con agua)", "type": "overlay", "paleta": PALETA,
        "attribution": "EC JRC/Google, Global Surface Water 1984-2021"}, BBOX)
    escribir_pmtiles(SALIDA / "cobertura.pmtiles", capa(TMP / "worldcover.tif", lut_c, True), 8, 13, "WEBP", {
        "name": "Cobertura del suelo 2021", "type": "overlay", "clases": {str(k): v for k, v in CLASES.items()},
        "attribution": "© ESA WorldCover 2021, contiene datos Copernicus Sentinel modificados, CC BY 4.0"}, BBOX)
