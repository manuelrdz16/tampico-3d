"""P1.4  Relieve acondicionado  ->  ~/work/dem_tampico.tif

Base: Copernicus GLO-30 (DSM). Se eligió sobre Tilezen porque, aunque Tilezen
trae el LiDAR de 5 m del INEGI (terreno sin edificios) al oeste de -97.889,
en el centro de Tampico, Madero y la costa sólo ofrece SRTM (año 2000, ruido de
varios metros), y las hojas LiDAR llegan con desfases verticales de 0 a 5 m entre
sí. El LiDAR se usa aquí para calibrar y medir el error del
filtro, no para sustituir relieve: así todo el atlas tiene un solo modelo sin costuras.

Pasos: 1) fracción construida y arbolada por pixel; 2) sesgo esperado por
edificios y dosel, ajustado contra LiDAR; 3) regresión local lineal asimétrica
(sigue la pendiente de las lomas y se apoya en los puntos bajos); 4) agua a -2 m
y orillas que bajan al nivel del mar.
"""
import json

import numpy as np
import rasterio
import shapely
from rasterio.enums import MergeAlg
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy import ndimage as nd

from p1_comun import BBOX, CRUDO, DEM, TMP, agua_poligonos

AGUA = -2.0
M = 0.03
rng = np.random.default_rng(7)

# --- malla de trabajo: 1" (nativa de GLO-30) ---
with rasterio.open(TMP / "glo30.tif") as s:
    w = rasterio.windows.from_bounds(BBOX[0] - M, BBOX[1] - M, BBOX[2] + M, BBOX[3] + M, s.transform).round_offsets().round_lengths()
    Z = s.read(1, window=w).astype("f4")
    T = s.window_transform(w)
H, W = Z.shape
DX, DY = 28.7, 30.8


def a_malla(ruta, res, arr=None, t0=None, crs=None):
    d = np.full((H, W), np.nan, "f4")
    if arr is None:
        with rasterio.open(ruta) as s:
            reproject(rasterio.band(s, 1), d, dst_transform=T, dst_crs=4326, resampling=res, dst_nodata=np.nan)
    else:
        reproject(arr, d, src_transform=t0, src_crs=crs, dst_transform=T, dst_crs=4326, resampling=res, dst_nodata=np.nan)
    return d


# --- fracciones por pixel ---
def fraccion_construida():
    r = TMP / "frac_edificios.npy"
    if r.exists():
        return np.load(r)
    import pyarrow.parquet as pq
    g = shapely.from_wkb(pq.read_table(CRUDO / "building.parquet", columns=["geometry"])["geometry"].to_pylist())
    k = 6  # submuestras por lado, ~5 m
    t = T * rasterio.Affine.scale(1 / k)
    a = rasterize(((x, 1) for x in g), (H * k, W * k), transform=t, dtype="uint8", merge_alg=MergeAlg.replace)
    f = a.reshape(H, k, W, k).mean((1, 3)).astype("f4")
    np.save(r, f)
    return f


BF = fraccion_construida()
with rasterio.open(TMP / "worldcover.tif") as s:
    wc, twc = s.read(1), s.transform
ARB = np.nan_to_num(a_malla(None, Resampling.average, np.isin(wc, (10,)).astype("f4"), twc, 4326))
MAN = np.nan_to_num(a_malla(None, Resampling.average, (wc == 95).astype("f4"), twc, 4326))
URB = np.nan_to_num(a_malla(None, Resampling.average, (wc == 50).astype("f4"), twc, 4326))

from pyproj import Transformer
tr = Transformer.from_crs(3857, 4326, always_xy=True)
agua = agua_poligonos(margen=0.05)
agua = [shapely.transform(p, lambda c: np.column_stack(tr.transform(c[:, 0], c[:, 1]))) for p, _, _ in agua]
k = 3
ag3 = rasterize(((g, 1) for g in agua), (H * k, W * k), transform=T * rasterio.Affine.scale(1 / k), dtype="uint8")
FA = ag3.reshape(H, k, W, k).mean((1, 3))
TIERRA = FA < 0.5

# --- LiDAR alineado por hoja (3'20" x 2') ---
L = a_malla(TMP / "terrarium14.tif", Resampling.average)
lon = T.c + (np.arange(W) + .5) * T.a
lat = T.f + (np.arange(H) + .5) * T.e
cx = np.floor((lon + 98) / (1 / 18)).astype(int)
cy = np.floor((lat - 22) * 30).astype(int)
CEL = (cy[:, None] * 100 + (cx[None] + 50))
abierto = TIERRA & (BF < .02) & (ARB + MAN < .1) & (FA == 0)
LA = np.full_like(L, np.nan)
celdas = {}
for c in np.unique(CEL):
    i, j = c // 100, c % 100 - 50
    if not (-2 <= j <= 1) or i >= 15:  # oeste de -97.8889, sur de 22.5
        continue
    m = (CEL == c)
    a = m & abierto
    if a.sum() < 300:
        continue
    d = (L - Z)[a]
    md = float(np.median(d))
    dis = float(1.4826 * np.median(abs(d - md)))
    celdas[f"{i},{j}"] = (round(md, 2), round(dis, 2), int(a.sum()))
    if dis < 0.9:
        LA[m] = L[m] - md
CON_L = np.isfinite(LA)


# --- regresión local lineal asimétrica ---
def local_lineal(z, w0, sigma, vueltas=6, tau=0.8, piso=0.03):
    """Plano local por mínimos cuadrados ponderados con núcleo gaussiano.
    Los residuos positivos (techos, copas) pierden peso; los bajos lo conservan."""
    yy, xx = np.mgrid[0:H, 0:W].astype("f8")
    xx, yy = (xx - W / 2) * DX / 1000, (yy - H / 2) * DY / 1000
    sg = (sigma / DY, sigma / DX)
    G = lambda a: nd.gaussian_filter(a, sg, truncate=3)
    w = w0.copy()
    for _ in range(vueltas):
        s0 = G(w) + 1e-6
        mx, my, mz = G(w * xx) / s0, G(w * yy) / s0, G(w * z) / s0
        cxx, cyy, cxy = G(w * xx * xx) / s0 - mx * mx + 1e-6, G(w * yy * yy) / s0 - my * my + 1e-6, G(w * xx * yy) / s0 - mx * my
        cxz, cyz = G(w * xx * z) / s0 - mx * mz, G(w * yy * z) / s0 - my * mz
        det = np.maximum(cxx * cyy - cxy ** 2, 1e-9)
        bx, by = (cxz * cyy - cyz * cxy) / det, (cyz * cxx - cxz * cxy) / det
        f = mz + bx * (xx - mx) + by * (yy - my)
        r = z - f
        w = w0 * np.where(r > 0, np.exp(-np.clip(np.nan_to_num(r), 0, 40) / tau) + piso, 1.0)
    return f.astype("f4")


def acondicionar(p, zona=None):
    b_ed, b_ar, b_ma, sigma, tau = p
    z = Z - b_ed * BF - b_ar * ARB - b_ma * MAN
    w0 = np.where(TIERRA, np.maximum(1 - BF, .15) ** 2 * (1 - .8 * np.minimum(ARB + MAN, 1)), 0).astype("f4")
    fuerte = local_lineal(z, w0, sigma, tau=tau)
    suave = local_lineal(z, np.where(TIERRA, 1, 0).astype("f4"), 22, vueltas=1)
    # Cuánto filtro: según lo construido y arbolado alrededor
    m = nd.gaussian_filter(np.clip(BF * 4 + ARB * .3 + URB * .6, 0, 1), 1.5)
    m = np.clip(m * 1.3, 0, 1)
    return fuerte * m + suave * (1 - m)


ZONAS = {"urbano": TIERRA & (BF > .15), "arbolado": TIERRA & (ARB > .7) & (BF < .02), "manglar": TIERRA & (MAN > .7),
         "abierto": abierto}


def error(f, z):
    m = CON_L & z & np.isfinite(f)
    if m.sum() < 50:
        return None
    d = (f - LA)[m]
    return dict(n=int(m.sum()), sesgo=round(float(np.median(d)), 2), rmse=round(float(np.sqrt(np.mean(d ** 2))), 2),
                p90=round(float(np.percentile(abs(d), 90)), 2))


def suave01(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rellenar(a, malo):
    """Extiende el valor del pixel bueno más cercano sobre `malo`."""
    i = nd.distance_transform_edt(malo, return_distances=False, return_indices=True)
    return a[tuple(i)]


if __name__ == "__main__":
    m = CON_L & TIERRA & (FA == 0)
    A, y = np.column_stack([BF[m], ARB[m], MAN[m]]), (Z - LA)[m]
    c = np.zeros(3)
    for _ in range(20):  # mínimos cuadrados con pérdida absoluta (IRLS)
        ww = 1 / np.maximum(abs(y - A @ c), .3)
        c = np.linalg.lstsq(A * ww[:, None] ** .5, y * ww ** .5, rcond=None)[0]
    par = (float(c[0]), max(float(c[1]), 0), max(float(c[2]), 0), 45, 1.0)
    S = acondicionar(par).astype("f4")
    S = rellenar(S, ~TIERRA)
    calidad = {"sesgo_dsm_m_por_fraccion": dict(edificio=round(c[0], 2), arbolado=round(c[1], 2), manglar=round(c[2], 2)),
               "glo30_crudo_vs_lidar": {k: error(Z, v) for k, v in ZONAS.items()},
               "acondicionado_vs_lidar": {k: error(S, v) for k, v in ZONAS.items()}}
    # ¿Las hojas LiDAR están altas también sobre el agua? (prueba de que el desfase es de la hoja)
    par_ag = []
    for q, (md, dis, n) in celdas.items():
        i, j = map(int, q.split(","))
        a = (CEL == i * 100 + j + 50) & (FA > .99)
        if a.sum() > 500:
            par_ag.append((q, md, round(float(np.median((L - Z)[a])), 2), round(float(np.median(Z[a])), 2)))
    calidad["hojas_lidar_desfase_tierra_agua_y_nivel_glo30"] = par_ag

    # --- salida a 1/3" (~10 m) ---
    k3 = 3
    To = T * rasterio.Affine.scale(1 / k3)
    F = nd.zoom(S, k3, order=3, mode="nearest", grid_mode=True).astype("f4")
    # Agua: cada polígono se clasifica por la altura de su superficie en GLO-30
    baja, alta, elevadas = [], [], []
    for (g, (_, cl, no)) in zip(agua, agua_poligonos(margen=0.05)):
        b = g.bounds
        r0, r1 = int((b[3] - T.f) / T.e) - 1, int((b[1] - T.f) / T.e) + 2
        c0, c1 = int((b[0] - T.c) / T.a) - 1, int((b[2] - T.c) / T.a) + 2
        r0, c0, r1, c1 = max(r0, 0), max(c0, 0), min(r1, H), min(c1, W)
        if r1 <= r0 or c1 <= c0:
            continue
        mm = rasterize([(g, 1)], (r1 - r0, c1 - c0), transform=T * rasterio.Affine.translation(c0, r0), all_touched=True, dtype="uint8") > 0
        if not mm.any():
            continue
        nivel = float(np.percentile(Z[r0:r1, c0:c1][mm], 30))
        if nivel > 2.5 and cl not in ("ocean", "river", "lagoon"):
            alta.append((g, nivel))
            ct = g.representative_point()
            elevadas.append(dict(lon=round(ct.x, 5), lat=round(ct.y, 5), nivel_m=round(nivel, 1), clase=cl, nombre=no,
                                 ha=round(g.area * 111320 * 103100 / 1e4, 2)))
        else:
            baja.append(g)
    forma = (H * k3, W * k3)
    mb = rasterize(((g, 1) for g in baja), forma, transform=To, dtype="uint8") > 0
    # Orilla: el terreno bajo baja hacia el agua, sin flotar; las lomas y cantiles se respetan
    d = nd.distance_transform_edt(~mb, sampling=(DY / k3, DX / k3)).astype("f4")
    F = np.maximum(F, 0.4)
    tope = 0.8 + 0.06 * d
    peso = 1 - suave01(F, 4.5, 7)
    F = np.where((F > tope) & (d < 80), F * (1 - peso) + tope * peso, F)
    for g, nivel in alta:  # jagüeyes y presas sobre terreno alto: lámina plana a su altura real
        mm = rasterize([(g, 1)], forma, transform=To, dtype="uint8") > 0
        F[mm] = nivel
    F[mb] = AGUA
    with rasterio.open(DEM, "w", driver="GTiff", height=forma[0], width=forma[1], count=1, dtype="float32", crs=4326,
                       transform=To, compress="deflate", predictor=3, tiled=True) as s:
        s.write(F.astype("f4"), 1)
        s.update_tags(fuente="Copernicus GLO-30 acondicionado; agua OSM/Overture a -2 m", unidades="m EGM2008")
    calidad["agua_elevada"] = elevadas
    (TMP / "dem_calidad.json").write_text(json.dumps(calidad, indent=1, ensure_ascii=False))
    print(json.dumps({q: v for q, v in calidad.items() if q != "agua_elevada"}, ensure_ascii=False))
    print(len(elevadas), "cuerpos elevados,", sum(e["ha"] for e in elevadas), "ha;", forma, F.min(), F.max())
