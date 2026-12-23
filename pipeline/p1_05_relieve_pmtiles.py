"""P1.5  relieve.pmtiles: teselas terrarium WebP sin pérdida, 256 px, z8-12.

R*256 + G + B/256 - 32768. Se redondea a 1/16 m (muy por debajo del error del
modelo) para que comprima mejor; el agua queda exactamente en -2 m.
"""
import numpy as np
import rasterio
from rasterio.warp import Resampling, reproject

from p1_comun import BBOX, DEM, SALIDA, escribir_pmtiles, imagen_bytes, ventana_tesela

with rasterio.open(DEM) as s:
    A = s.read(1)
    T, C = s.transform, s.crs
# Fuera del recorte: el mar es -2 m; al oeste, norte y sur se repite el borde en
# dame() para que la malla no caiga al vacío.


def dame(z, x, y):
    t = ventana_tesela(z, x, y)
    d = np.full((256, 256), np.nan, "f4")
    reproject(A, d, src_transform=T, src_crs=C, dst_transform=t, dst_crs=3857, resampling=Resampling.average, dst_nodata=np.nan)
    v = np.isfinite(d)
    if not v.any():
        return None
    if not v.all():
        from scipy.ndimage import distance_transform_edt
        i = distance_transform_edt(~v, return_distances=False, return_indices=True)
        d = d[tuple(i)]
    q = np.round((d + 32768) * 16).astype("i8") * 16  # en 1/256 m
    rgb = np.stack([q >> 16, (q >> 8) & 255, q & 255], -1).astype("u1")
    return imagen_bytes(rgb, "WEBP", lossless=True, quality=100, method=6)


if __name__ == "__main__":
    escribir_pmtiles(SALIDA / "relieve.pmtiles", dame, 8, 12, "WEBP", {
        "name": "Relieve de Tampico", "encoding": "terrarium", "type": "baselayer",
        "attribution": "Copernicus DEM GLO-30 © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, provisto por la Unión Europea y la ESA; agua © colaboradores de OpenStreetMap, Overture Maps",
    }, BBOX)
