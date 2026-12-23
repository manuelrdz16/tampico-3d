"""P1.7  agua_campo.png: distancia a la orilla y alcance del viento (fetch).

R  distancia exacta (m reales) del centro del pixel al borde vectorial del agua.
   Se mide contra los segmentos de los polígonos, no contra un ráster, así que
   no hay escalones. Los rompeolas cuentan como orilla; los muelles no.
G  alcance eficaz del viento con viento del este-sureste (viene de 110 grados).
B  lo mismo con "norte" (viene de 5 grados).
   Alcance eficaz de Saville (1954): promedio de los alcances en un abanico de
   +-45 grados, ponderado por cos^2. Cada alcance se marcha contra el viento
   sobre la máscara de agua hasta topar con tierra, rompeolas o muelle. El mar
   abierto se limita a F_TOPE. Se guarda sqrt(F/F_TOPE) porque la altura de ola
   limitada por alcance crece con la raíz de F (JONSWAP).
A  fracción de agua del pixel (antialias con 8x8 submuestras).
"""
import json

import numpy as np
import shapely
from PIL import Image
from rasterio.enums import MergeAlg
from rasterio.features import rasterize
from rasterio import Affine
from scipy import ndimage as nd

from p1_comun import ESCALA, SALIDA, TMP, a_3857, agua_poligonos, leer_overture, malla_3857

ANCHO = 2048
F_TOPE = 100_000.0  # m
VIENTOS = {"brisa": 110.0, "norte": 5.0}
ABANICO = np.arange(-45, 45.1, 2.5)

MARG = int(0.14 / 0.32 * ANCHO)  # el alcance se marcha en un dominio más grande
T0, W0, H0, P = malla_3857(ANCHO)
T, W, H, _ = malla_3857(ANCHO, margen=MARG)
PR = P * ESCALA  # metros reales por pixel

polis = agua_poligonos(margen=0.16)
agua = shapely.union_all([shapely.make_valid(p.buffer(0.6)) for p, _, _ in polis])
inf = leer_overture("infrastructure", lambda c, s, n: c in ("breakwater", "pier"))
rompe = a_3857(np.array([g for g, c, *_ in inf if c == "breakwater" and "Polygon" in g.geom_type], dtype=object))
muelle = a_3857(np.array([g for g, c, *_ in inf if c == "pier" and "Polygon" in g.geom_type], dtype=object))
agua = agua.difference(shapely.union_all(rompe))


def cobertura(geoms, t, w, h, k):
    """Fracción cubierta por pixel, por franjas para no gastar memoria."""
    sal = np.zeros((h, w), "f4")
    paso = 256
    for y in range(0, h, paso):
        n = min(paso, h - y)
        a = rasterize([(g, 1) for g in geoms], (n * k, w * k), transform=t * Affine.translation(0, y) * Affine.scale(1 / k), dtype="uint8")
        sal[y:y + n] = a.reshape(n, k, w, k).mean((1, 3), dtype="f4")
    return sal


partes = [g for g in shapely.get_parts(agua) if g.area > 30]


def distancia():
    """Distancia exacta punto-segmento con un árbol espacial."""
    seg = []
    for g in partes:
        for r in [g.exterior, *g.interiors]:
            c = shapely.get_coordinates(r)
            seg.append(np.stack([c[:-1], c[1:]], 1))
    seg = np.concatenate(seg)
    xa, ya, xb, yb = T0.c, T0.f + T0.e * H0, T0.c + T0.a * W0, T0.f
    m = 400
    ok = (seg[..., 0].max(1) > xa - m) & (seg[..., 0].min(1) < xb + m) & (seg[..., 1].max(1) > ya - m) & (seg[..., 1].min(1) < yb + m)
    arbol = shapely.STRtree(shapely.linestrings(seg[ok]))
    d = np.full((H0, W0), 1e4, "f4")
    m = COB[MARG:MARG + H0, MARG:MARG + W0] > 0
    j, i = np.nonzero(m)
    x, y = T0.c + (i + .5) * T0.a, T0.f + (j + .5) * T0.e
    val = np.full(len(i), 1e4, "f4")
    for a in range(0, len(i), 200_000):
        s = slice(a, a + 200_000)
        q, dd = arbol.query_nearest(shapely.points(x[s], y[s]), max_distance=300 / ESCALA, return_distance=True, all_matches=False)
        val[a + q[0]] = dd * ESCALA
    d[j, i] = val
    # centros que caen en tierra: distancia 0
    dentro = np.zeros(len(i), bool)
    c1 = rasterize([(g, 1) for g in partes], (H0, W0), transform=T0, dtype="uint8")
    dentro = c1[j, i] > 0
    d[j[~dentro], i[~dentro]] = 0
    d[~m] = 0
    return d


COB = cobertura(partes, T, W, H, 8)
ESPIGON = cobertura(list(muelle), T, W, H, 4) > 0.15
LIBRE = (COB > 0.85) & ~ESPIGON  # por aquí pasa el viento sin tope


def alcance(rumbo):
    """Metros de agua contra el viento desde cada pixel; `rumbo` = de dónde viene."""
    r = np.radians(rumbo)
    dx, dy = np.sin(r), -np.cos(r)  # hacia barlovento, en columnas y filas
    F = np.zeros((H, W), "f4")
    vert = abs(dy) >= abs(dx)
    L, G = (LIBRE, F) if vert else (LIBRE.T, F.T)
    a, b = (dy, dx) if vert else (dx, dy)  # eje principal y transversal
    n, m = L.shape
    corr, ds = b / abs(a), PR / abs(a)
    idx = np.arange(m)
    # barlovento está hacia `a`: se recorre desde ese borde
    orden = range(n) if a < 0 else range(n - 1, -1, -1)
    p = idx + corr
    i0 = np.floor(p).astype(int)
    fr = (p - i0).astype("f4")
    fuera0, fuera1 = (i0 < 0) | (i0 >= m), (i0 + 1 < 0) | (i0 + 1 >= m)
    c0, c1 = np.clip(i0, 0, m - 1), np.clip(i0 + 1, 0, m - 1)
    ant = np.full(m, F_TOPE, "f4")
    for q in orden:
        v0 = np.where(fuera0, F_TOPE, ant[c0])
        v1 = np.where(fuera1, F_TOPE, ant[c1])
        ant = np.where(L[q], np.minimum(v0 * (1 - fr) + v1 * fr + ds, F_TOPE), 0)
        G[q] = ant
    return F


def eficaz(rumbo):
    s, pesos = 0, 0
    for a in ABANICO:
        c = np.cos(np.radians(a)) ** 2
        s = s + c * alcance(rumbo + a)
        pesos += c
    F = s / pesos
    # la orilla parcial (cobertura < 0.85) toma el valor del agua vecina
    i = nd.distance_transform_edt(~LIBRE, return_distances=False, return_indices=True)
    F = F[tuple(i)]
    # difracción mínima: suavizado de ~30 m sin mezclar con tierra
    w = LIBRE.astype("f4")
    F = np.where(LIBRE, nd.gaussian_filter(F * w, 2) / np.maximum(nd.gaussian_filter(w, 2), 1e-3), F)
    rec = (slice(MARG, MARG + H0), slice(MARG, MARG + W0))
    return F[rec]


if __name__ == "__main__":
    # Un río o laguna que toca el borde del dominio no es mar abierto: sólo el
    # océano conserva el tope al salir. Se tapa el agua no oceánica del borde.
    oce = cobertura([p for p, c, _ in polis if c == "ocean"], T, W, H, 1) > 0
    borde = np.zeros((H, W), bool)
    borde[:3], borde[-3:], borde[:, :3], borde[:, -3:] = True, True, True, True
    LIBRE &= ~(borde & ~oce)
    D = distancia()
    A = COB[MARG:MARG + H0, MARG:MARG + W0]
    Fe, Fn = eficaz(VIENTOS["brisa"]), eficaz(VIENTOS["norte"])
    np.savez_compressed(TMP / "campo.npz", D=D, A=A, Fe=Fe, Fn=Fn)
    # G y B se prolongan ~100 m tierra adentro para que la interpolación no
    # apague la ola justo en la playa; R y A sí valen 0 en tierra.
    da, ind = nd.distance_transform_edt(A <= 0, return_indices=True)
    e = lambda F: np.round(255 * np.sqrt(np.clip(F[tuple(ind)] / F_TOPE, 0, 1))) * (da <= 6)
    rgba = np.stack([np.clip(np.round(D), 0, 255), e(Fe), e(Fn), np.round(A * 255)], -1).astype("u1")
    Image.fromarray(rgba).save(SALIDA / "agua_campo.png", optimize=True)
    (TMP / "campo.json").write_text(json.dumps({"ancho": W0, "alto": H0, "m_por_pixel": round(PR, 3), "f_tope_m": F_TOPE}))
    print(rgba.shape, PR, (SALIDA / "agua_campo.png").stat().st_size / 1e6, "MB")
