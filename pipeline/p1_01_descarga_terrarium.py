"""P1.1  Descarga teselas de elevación de Tilezen (Terrain Tiles, AWS Open Data) z14.

La cabecera x-amz-meta-x-imagery-sources dice de qué modelo sale cada tesela:
`mx_lidar/*` es el modelo LiDAR de 5 m del INEGI; `srtm/*` es SRTM de 30 m.
Se guarda por tesela para saber dónde hay LiDAR de verdad.
"""
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from p1_comun import BBOX, TMP, teselas

Z = 14
M = 0.03  # margen en grados
B = (BBOX[0] - M, BBOX[1] - M, BBOX[2] + M, BBOX[3] + M)
D = TMP / "terrarium"
D.mkdir(exist_ok=True)


def baja(t):
    x, y = t
    r = D / f"{Z}_{x}_{y}.png"
    j = r.with_suffix(".txt")
    if not (r.exists() and j.exists()):
        for i in range(5):
            try:
                with urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png", timeout=60) as q:
                    r.write_bytes(q.read())
                    j.write_text(q.headers.get("x-amz-meta-x-imagery-sources", ""))
                break
            except Exception as e:
                if i == 4:
                    raise
    return f"{x}/{y}", j.read_text()


with ThreadPoolExecutor(12) as ex:
    f = dict(ex.map(baja, list(teselas(B, Z))))
(TMP / "terrarium_fuentes.json").write_text(json.dumps(f, indent=0))
con = [k for k, v in f.items() if "mx_lidar" in v]
print(len(f), "teselas;", len(con), "con LiDAR de INEGI")

# mosaico en Mercator, metros
import numpy as np
import rasterio
from PIL import Image

from p1_comun import ventana_tesela

xs, ys = sorted({int(k.split("/")[0]) for k in f}), sorted({int(k.split("/")[1]) for k in f})
A = np.zeros((len(ys) * 256, len(xs) * 256), "f4")
for j, y in enumerate(ys):
    for i, x in enumerate(xs):
        a = np.array(Image.open(D / f"{Z}_{x}_{y}.png").convert("RGB")).astype("f4")
        A[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
with rasterio.open(TMP / "terrarium14.tif", "w", driver="GTiff", height=A.shape[0], width=A.shape[1], count=1, dtype="float32",
                   crs="EPSG:3857", transform=ventana_tesela(Z, xs[0], ys[0]), compress="deflate", tiled=True) as d:
    d.write(A, 1)
