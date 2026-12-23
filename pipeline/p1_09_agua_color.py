"""P1.9  agua_color.webp: color real del agua en Sentinel-2.

1) Por fecha se queda el agua según SCL (clase 6) y dentro de los polígonos,
   lejos de nubes (dilatadas ~100 m), barcos y espuma (B11 alto).
2) Brillo solar: se resta la reflectancia SWIR (B11) menos su fondo. El agua,
   hasta la turbia, casi no refleja en 1.6 um, así que lo que sube ahí es
   reflejo del cielo o del sol y es casi plano en el visible.
3) Mediana por pixel y banda entre fechas.
4) A sRGB con una sola curva monótona para las tres bandas, de modo que se
   conservan el orden y las proporciones entre cuerpos de agua (ver agua.json).
5) Se prolonga tierra adentro por difusión para que no haya bordes.
"""
import json
import sys

import numpy as np
import rasterio
from PIL import Image
from scipy import ndimage as nd

from p1_comun import SALIDA, TMP
from p1_06_descarga_sentinel import D, FECHAS_COLOR, FECHAS_LLUVIAS

LLUVIAS = "lluvias" in sys.argv  # variante jul-oct: agua_color_lluvias.webp
FECHAS = FECHAS_LLUVIAS if LLUVIAS else FECHAS_COLOR
NOMBRE = "agua_color_lluvias" if LLUVIAS else "agua_color"

GANANCIA = 4.5  # reflectancia * GANANCIA antes de la curva sRGB
npz = np.load(TMP / "campo.npz")
COB, DIST = npz["A"], npz["D"]
AGUA = (COB > .95) & (DIST > 14)
H, W = COB.shape


def lee(f, b):
    with rasterio.open(D / f"color_{f}_{b}.tif") as s:
        return s.read(1)


pila, usadas = [], []
for f in FECHAS:
    scl = lee(f, "SCL")
    swir = lee(f, "B11") / 1e4
    nube = np.isin(scl, (3, 8, 9, 10)) & ~((scl == 3) & (swir < .03))
    nube = nd.binary_dilation(nd.binary_opening(nube, iterations=1), iterations=7)
    verde = lee(f, "B03") / 1e4
    # agua libre: SCL agua y verde > SWIR (fuera lirio, tule y manglar inundado)
    ok = AGUA & ~nube & (scl == 6) & (verde > swir + .008) & (swir < .06)
    # objetos brillantes en B11 (barcos, espuma) contra su entorno
    med = nd.zoom(nd.median_filter(swir[::2, ::2], 5), 2, order=0)[:H, :W]
    med = np.pad(med, ((0, H - med.shape[0]), (0, W - med.shape[1])), "edge")
    ok &= ~nd.binary_dilation(swir > med + .012, iterations=1)
    # brillo: se mide lejos de la orilla (cerca de ella la tierra contamina B11)
    ref = ok & (DIST > 60)
    if ref.sum() < (.15 if LLUVIAS else .3) * (AGUA & (DIST > 60)).sum():
        print(f, "descartada: poca agua limpia"); continue
    brillo_m = float(np.clip(swir[ref] - .002, 0, None).mean())
    if brillo_m > (.02 if LLUVIAS else .013):
        print(f, f"descartada: brillo solar {brillo_m:.4f}"); continue
    b0 = np.clip(swir - .002, 0, .06) * ref
    brillo = nd.gaussian_filter(b0, 6) / np.maximum(nd.gaussian_filter(ref.astype("f4"), 6), 1e-3)
    rgb = np.stack([lee(f, b) / 1e4 for b in ("B04", "B03", "B02")], -1).astype("f4") - brillo[..., None]
    rgb = np.maximum(rgb, .003)
    rgb[~ok] = np.nan
    pila.append(rgb.astype("f4")); usadas.append(f)
    print(f, f"útil {ok.sum()/AGUA.sum():.2f} brillo medio {brillo_m:.4f}", flush=True)
import warnings; warnings.simplefilter("ignore")
pila = np.stack(pila)
R = np.full((H, W, 3), np.nan, "f4")
for y in range(0, H, 256):
    R[y:y + 256] = np.nanmedian(pila[:, y:y + 256], 0)
n = np.isfinite(pila[..., 0]).sum(0)
R[n < (2 if LLUVIAS else 3)] = np.nan
# cerca de la orilla el pixel mezcla tierra y fondo: ahí manda el agua de adentro
ancho = nd.maximum_filter(DIST, 15)
R[DIST < np.minimum(40, .45 * ancho)] = np.nan


def zona(lo0, la0, lo1, la1, m=DIST > 40):
    from p1_comun import malla_3857, merc, MUNDO
    t = malla_3857(W)[0]
    x, y = merc(np.array([lo0, lo1]), np.array([la1, la0]))
    c = (((x - .5) * MUNDO - t.c) / t.a).astype(int); r = (((.5 - y) * MUNDO - t.f) / t.e).astype(int)
    s = np.s_[max(r[0], 0):r[1], max(c[0], 0):c[1]]
    return [round(float(v), 4) for v in np.nanmedian(R[s][m[s]], 0)]


ZON = {"golfo_abierto": (-97.76, 22.35, -97.74, 22.5), "costa_miramar": (-97.80, 22.28, -97.79, 22.30), "pluma_boca": (-97.77, 22.262, -97.76, 22.272),
       "panuco_centro": (-97.87, 22.205, -97.845, 22.216), "tamesi": (-97.955, 22.28, -97.92, 22.33), "pueblo_viejo": (-97.91, 22.12, -97.86, 22.19),
       "chairel": (-97.888, 22.258, -97.878, 22.27), "carpintero": (-97.858, 22.223, -97.853, 22.237), "champayan": (-98.03, 22.35, -97.95, 22.39)}
refl = {k: zona(*v) for k, v in ZON.items()}
# limpiar ruido y prolongar a tierra: pirámide que promedia y vuelve a llenar huecos
def llenar(a, w):
    """a: (h, w, 3) con peso w. Cada hueco toma el promedio del nivel más fino que tenga dato."""
    h_, w_ = w.shape
    if min(h_, w_) <= 4:
        return np.where(w[..., None] > 0, a, (a * w[..., None]).sum((0, 1)) / max(w.sum(), 1e-9))
    p = np.pad(w, ((0, h_ % 2), (0, w_ % 2)))
    q = np.pad(a * w[..., None], ((0, h_ % 2), (0, w_ % 2), (0, 0)))
    s = lambda t: t[::2, ::2] + t[1::2, ::2] + t[::2, 1::2] + t[1::2, 1::2]
    w2, a2 = s(p), s(q)
    a2 = a2 / np.maximum(w2, 1e-9)[..., None]
    g = llenar(a2, np.minimum(w2, 1))
    up = np.stack([nd.zoom(g[..., i], 2, order=1, mode="nearest", grid_mode=True) for i in range(3)], -1)[:h_, :w_]
    k = np.minimum(w, 1)[..., None]
    return a * k + up * (1 - k)


v = np.isfinite(R[..., 0]).astype("f4")
R0 = np.where(v[..., None] > 0, R, 0)
SUAVE = 4 if LLUVIAS else 1.2  # menos fechas, más parches de nube que difuminar
sv = nd.gaussian_filter(v, SUAVE)
R0 = np.stack([nd.gaussian_filter(R0[..., i], SUAVE) for i in range(3)], -1) / np.maximum(sv, 1e-3)[..., None]
F = llenar(R0 * v[..., None], v)
# en el relleno se suaviza; donde hay dato no
S = np.stack([nd.gaussian_filter(F[..., i], 5) for i in range(3)], -1)
k = nd.gaussian_filter(v, 2)[..., None] * v[..., None]
F = F * k + S * (1 - k)


def a_srgb(r):
    x = np.clip(r * GANANCIA, 0, 1)
    return np.where(x <= .0031308, 12.92 * x, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)


im = Image.fromarray(np.round(a_srgb(F) * 255).astype("u1")).resize((1024, round(H / 2)), Image.LANCZOS)
im.save(SALIDA / f"{NOMBRE}.webp", quality=92, method=6)
(TMP / f"{NOMBRE}.json").write_text(json.dumps({"fechas": usadas, "ganancia": GANANCIA, "reflectancia_RVA_mediana": refl,
    "srgb": {k: [int(round(float(q) * 255)) for q in a_srgb(np.array(r))] for k, r in refl.items()}}, indent=1))
print(json.dumps(refl), im.size, (SALIDA / f"{NOMBRE}.webp").stat().st_size)
