"""P1.6  Sentinel-2 L2A (COG de Element 84 en AWS), sin claves ni cuentas.

Fechas elegidas a ojo en una hoja de contactos de todas las escenas con menos de
9 % de nubes: órbita que cubre completo el recuadro, sin nubes sobre la ciudad y
con poco brillo solar en el mar. Se une 14QPK con 14QNK (misma toma) al oeste.

  sat   : B02 B03 B04 SCL a z14 (8.85 m) para el mosaico de color natural
  color : B02 B03 B04 B11 SCL a la malla de agua_campo (16 m) para el color del agua
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from rasterio.warp import Resampling

from p1_comun import BBOX, MUNDO, TMP, malla_3857, teselas

FECHAS_SAT = ["2025-11-16", "2026-01-05", "2026-01-15", "2026-12-01", "2026-12-11"]
FECHAS_COLOR = ["2025-03-11", "2025-04-05", "2025-10-17", "2025-11-16", "2025-12-26", "2026-01-05", "2026-01-15",
                "2026-03-13", "2026-09-02", "2026-12-01", "2026-12-11"]
# Temporada de lluvias (jul-oct), cuando el Pánuco baja café y con pluma grande
FECHAS_LLUVIAS = ["2024-09-17", "2024-09-22", "2025-09-22", "2025-10-12", "2025-10-14", "2025-10-17", "2025-10-27", "2026-09-29", "2026-10-12"]
B = "/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/"
D = TMP / "s2"
D.mkdir(exist_ok=True)


def malla_z14():
    ts = list(teselas(BBOX, 14))
    x0, x1 = min(t[0] for t in ts), max(t[0] for t in ts) + 1
    y0, y1 = min(t[1] for t in ts), max(t[1] for t in ts) + 1
    l = MUNDO / 2 ** 14
    return from_origin(x0 * l - MUNDO / 2, MUNDO / 2 - y0 * l, l / 256, l / 256), (x1 - x0) * 256, (y1 - y0) * 256, (x0, y0)


def escenas(fecha):
    inv = json.load(open(TMP / "s2_inventario.json"))
    s = [r for r in inv if (r["dt"] or "").startswith(fecha) and r["boa"]]
    pk = min((r for r in s if "QPK" in r["id"]), key=lambda r: r["nod"])
    sat = pk["id"][:3]
    nk = min((r for r in s if "QNK" in r["id"] and r["id"].startswith(sat)), key=lambda r: r["nod"], default=None)
    return [e for e in (pk, nk) if e]


def baja(arg):
    juego, fecha, banda = arg
    r = D / f"{juego}_{fecha}_{banda}.tif"
    if r.exists():
        return
    t, w, h = malla_z14()[:3] if juego == "sat" else malla_3857(2048)[:3]
    sal = np.zeros((h, w), "u2")
    for e in escenas(fecha):
        with rasterio.open(B + e["pre"] + banda + ".tif") as s:
            rs = Resampling.nearest if banda == "SCL" else (Resampling.cubic if juego == "sat" else Resampling.average)
            with WarpedVRT(s, crs="EPSG:3857", transform=t, width=w, height=h, resampling=rs, nodata=0, warp_mem_limit=128) as v:
                a = v.read(1)
        sal = np.where(sal == 0, a, sal)
    with rasterio.open(r, "w", driver="GTiff", height=h, width=w, count=1, dtype="uint16", crs="EPSG:3857", transform=t,
                       compress="deflate", predictor=2, tiled=True) as d:
        d.write(sal, 1)
    print(juego, fecha, banda, f"{(sal > 0).mean():.3f}", flush=True)


if __name__ == "__main__":
    t = [("sat", f, b) for f in FECHAS_SAT for b in ("B02", "B03", "B04", "SCL")]
    t += [("color", f, b) for f in FECHAS_COLOR + [x for x in FECHAS_LLUVIAS if x not in FECHAS_COLOR] for b in ("B02", "B03", "B04", "B11", "SCL")]
    if len(sys.argv) > 1:
        t = [x for x in t if x[0] == sys.argv[1]]
    list(ThreadPoolExecutor(4).map(baja, t))
