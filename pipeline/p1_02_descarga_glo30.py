"""P1.2  Copernicus DEM GLO-30 (DSM, TanDEM-X 2011-2015) recortado con margen."""
import numpy as np
import rasterio
from rasterio.merge import merge

from p1_comun import BBOX, TMP

M = 0.2
urls = [f"https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{la}_00_W{lo:03d}_00_DEM/"
        f"Copernicus_DSM_COG_10_N{la}_00_W{lo:03d}_00_DEM.tif" for la in (21, 22) for lo in (98, 99)]
fs = [rasterio.open("/vsicurl/" + u) for u in urls]
a, t = merge(fs, bounds=(BBOX[0] - M, BBOX[1] - M, BBOX[2] + M, BBOX[3] + M))
p = fs[0].profile
p.update(driver="GTiff", height=a.shape[1], width=a.shape[2], transform=t, compress="deflate", predictor=3, tiled=True,
         blockxsize=256, blockysize=256)
with rasterio.open(TMP / "glo30.tif", "w", **p) as d:
    d.write(a)
print(a.shape, np.nanmin(a), np.nanmax(a))
