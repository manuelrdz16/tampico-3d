"""P1.8  agua_flujo.png: dirección y rapidez relativa de la corriente.

Se resuelve en 2D el gasto por unidad de ancho q = K grad(eta), div q = 0, con
K = h^(5/3) (Manning linealizado) sobre el agua conectada del Pánuco, el Tamesí y
las lagunas. div q = 0 conserva el gasto: donde el río se estrecha va más rápido.
La velocidad es u = q / h.

DATO: la geometría del agua (OSM vía Overture).
SUPUESTO: profundidades por tipo de cuerpo y perfil suave desde la orilla, y la
proporción de gastos Pánuco : Tamesí = 10 : 1. No hay batimetría abierta usada.
En el mar el río sale como chorro plano turbulento (Albertson et al., 1950) desde
la punta de las escolleras, con frenado por fondo; lejos de él la corriente es 0.
"""
import json

import numpy as np
import pyamg
import scipy.sparse as sp
from PIL import Image
from rasterio.features import rasterize
from scipy import ndimage as nd

from p1_comun import ESCALA, MUNDO, SALIDA, TMP, a_3857, leer_overture, merc, merc_inv
from p1_07_agua_campo import COB, H, H0, MARG, T, W, W0, PR, partes, polis

Q_PANUCO, Q_TAMESI = 10.0, 1.0
HMAX = {"river": 9.0, "ocean": 10.0, "canal": 2.5}
H_LAGUNA = 1.5

# --- dominio: cobertura del agua más los tramos que el mapa trae sólo como línea ---
lin = a_3857(np.array([g for g, *_ in leer_overture("water", lambda c, s, n: c == "river") if g.geom_type == "LineString"], dtype=object))
CL = rasterize([(g.buffer(16 / ESCALA), 1) for g in lin], (H * 4, W * 4), transform=T * T.scale(.25), dtype="uint8").reshape(H, 4, W, 4).mean((1, 3))
C = np.maximum(COB, CL).astype("f4")
C[C < 0.12] = 0
orden = sorted(polis, key=lambda p: {"ocean": 0, "river": 2, "canal": 2}.get(p[1], 1))
cod = {"ocean": 1, "river": 2, "canal": 3}
TIPO = rasterize([(p, cod.get(c, 4)) for p, c, _ in orden], (H, W), transform=T, dtype="uint8", all_touched=True)
TIPO[(TIPO == 0) & (CL > 0)] = 2
# Sin fugas: una laguna o el mar junto a la escollera no se comunican por pixeles a medias
C[(TIPO == 4) & (C < 0.6)] = 0
C[(TIPO == 1) & (C < 0.85)] = 0
hm = np.select([TIPO == 1, TIPO == 2, TIPO == 3], [HMAX["ocean"], HMAX["river"], HMAX["canal"]], H_LAGUNA)
d = nd.distance_transform_edt(C > 0.5) * PR
ancho_local = nd.maximum_filter(d, 9)  # los cauces angostos son menos hondos
hm = np.where(TIPO == 2, np.clip(hm * (ancho_local / 120) ** .5, 1.5, HMAX["river"]), hm)
hm = nd.gaussian_filter(hm, 3)
h = 0.5 + hm * (1 - np.exp(-d / 35))

# --- puntas de las escolleras, leídas de la máscara ---


def cel(lon, lat):
    x, y = merc(lon, lat)
    return int(((.5 - y) * MUNDO - T.f) / T.e), int(((x - .5) * MUNDO - T.c) / T.a)
f0, c0 = cel(-97.785, 22.272)
f1, c1 = cel(-97.765, 22.258)
tierra = COB[f0:f1, c0:c1] < 0.85
et, n = nd.label(tierra, np.ones((3, 3)))
puntas = []
for k in range(1, n + 1):
    j, i = np.nonzero(et == k)
    if np.ptp(i) * PR > 400:
        q = i.argmax()
        puntas.append((f0 + j[q], c0 + i[q]))
puntas.sort()
assert len(puntas) >= 2, puntas
pN, pS = np.array(puntas[0], float), np.array(puntas[-1], float)
boca = (pN + pS) / 2
print("puntas (fila, col):", pN, pS, "separación m", np.hypot(*(pN - pS)) * PR)

jj, ii = np.mgrid[0:H, 0:W].astype("f4")
rb = np.hypot(jj - boca[0], ii - boca[1]) * PR
dominio = (C > 0) & ~((TIPO == 1) & (rb > 4000))
fijo = dominio & (TIPO == 1) & (rb > 3500)

# --- componente conectada con la salida ---
et, _ = nd.label(dominio)
dominio = et == np.bincount(et[fijo]).argmax()
idx = -np.ones((H, W), "i8")
idx[dominio] = np.arange(dominio.sum())
N = int(dominio.sum())
K = h ** (5 / 3) * C


filas, cols, vals = [], [], []
Kx = np.where(dominio[:, 1:] & dominio[:, :-1], 2 * K[:, 1:] * K[:, :-1] / np.maximum(K[:, 1:] + K[:, :-1], 1e-9), 0)
Ky = np.where(dominio[1:] & dominio[:-1], 2 * K[1:] * K[:-1] / np.maximum(K[1:] + K[:-1], 1e-9), 0)
for kk, a, b in ((Kx, idx[:, 1:], idx[:, :-1]), (Ky, idx[1:], idx[:-1])):
    m = kk > 0
    filas += [a[m], b[m]]
    cols += [b[m], a[m]]
    vals += [-kk[m], -kk[m]]
A = sp.csr_matrix((np.concatenate(vals), (np.concatenate(filas), np.concatenate(cols))), shape=(N, N))
diag = -np.asarray(A.sum(1)).ravel()
fj = fijo[dominio]
rhs = np.zeros(N)
# entradas: celdas de río en el borde oeste del dominio
borde = np.zeros((H, W), bool)
borde[:, :2] = True
et, n = nd.label(borde & dominio & (TIPO == 2))
ent = [(k, np.nonzero(et == k)) for k in range(1, n + 1)]
lat_f = lambda f: float(merc_inv(.5, .5 - (T.f + T.e * f) / MUNDO)[1])
print("entradas:", [(round(lat_f(e[0].mean()), 3), len(e[0])) for _, e in ent])
for nombre, Q, lat in (("panuco", Q_PANUCO, 22.13), ("tamesi", Q_TAMESI, 22.36)):
    _, e = min(ent, key=lambda t: abs(lat_f(t[1][0].mean()) - lat) - len(t[1][0]) * 1e-3)
    pes = K[e] / K[e].sum()
    np.add.at(rhs, idx[e], Q * pes)
    print(nombre, "entra en lat", round(lat_f(e[0].mean()), 3), "celdas", len(e[0]))
A = (A + sp.diags(diag)).tocsr()
lib = np.nonzero(~fj)[0]  # el mar lejano (eta = 0) se elimina del sistema
Al, bl = A[lib][:, lib], rhs[lib]
esc = 1 / np.sqrt(Al.diagonal())  # escalado de Jacobi: el contraste de K es grande
Al = sp.diags(esc) @ Al @ sp.diags(esc)
ml = pyamg.smoothed_aggregation_solver(Al.tocsr(), B=(1 / esc)[:, None], max_coarse=500, strength=("symmetric", {"theta": 0.02}))
res = []
sol = ml.solve(bl * esc, tol=1e-9, maxiter=300, accel="cg", residuals=res) * esc
eta_v = np.zeros(N)
eta_v[lib] = sol
print("incógnitas", N, "iteraciones", len(res), "residuo", res[-1] / res[0], flush=True)
eta = np.zeros((H, W))
eta[dominio] = eta_v

# gastos por cara -> velocidad en centros
qx, qy = np.zeros((H, W)), np.zeros((H, W))
fx = -Kx * (eta[:, 1:] - eta[:, :-1])  # hacia el este
fy = -Ky * (eta[1:] - eta[:-1])  # hacia el sur
abx, aby = np.zeros((H, W)), np.zeros((H, W))
for arr, ab, f, s in ((qx, abx, fx, 1), (qy, aby, fy, 0)):
    if s:
        arr[:, 1:] += f; arr[:, :-1] += f
    else:
        arr[1:] += f; arr[:-1] += f
    arr /= 2
area = np.maximum(h * np.maximum(C, .3), .3)
ux, uy = qx / area, -qy / area  # uy positivo hacia el norte

# --- revisión de conservación del gasto en secciones este-oeste/norte-sur ---
def gasto_col(lon, la0, la1):
    f_a, c = cel(lon, la1); f_b, _ = cel(lon, la0)
    return float(fx[f_a:f_b, c].sum())
rev = {"panuco_-98.00": gasto_col(-98.00, 22.12, 22.22), "panuco_-97.91": gasto_col(-97.91, 22.21, 22.228), "tamesi_-97.96": gasto_col(-97.96, 22.31, 22.34),
       "panuco_centro_-97.857": gasto_col(-97.857, 22.203, 22.216), "boca_-97.79": gasto_col(-97.79, 22.255, 22.27)}
print("gasto por sección:", {k: round(v, 3) for k, v in rev.items()})

# --- chorro en el mar ---
canal = (rb < 700) & (rb > 150) & (ii < boca[1]) & dominio
canal &= np.hypot(ux, uy) > .5 * np.percentile(np.hypot(ux, uy)[canal], 98)  # sólo entre escolleras
sx, sy = ux[canal].mean(), uy[canal].mean()
eje = np.array([sx, sy]) / np.hypot(sx, sy)
u0 = float(np.percentile(np.hypot(ux, uy)[canal], 60))
b0 = np.hypot(*(pN - pS)) * PR / 2
X = ((ii - boca[1]) * eje[0] - (jj - boca[0]) * eje[1]) * PR
Y = (-(ii - boca[1]) * eje[1] - (jj - boca[0]) * eje[0]) * PR
xp = np.maximum(X, 1)
uc = u0 * np.minimum(1, 2.28 * np.sqrt(2 * b0 / xp)) * np.exp(-xp / 5000)
nucleo = np.maximum(b0 * (1 - xp / (10.4 * b0)), 0)
sg = 0.109 * xp + 25
perf = np.exp(-.5 * (np.maximum(abs(Y) - nucleo, 0) / sg) ** 2)
jet = np.where((X > -160) & (COB > 0), uc * perf, 0)
mezcla = np.clip((X + 160) / 80, 0, 1)  # relevo dentro del canal, antes de que el río se abra
mar = (TIPO == 1) & (C > 0)
fuera = mar & ((X > -160) | (abs(Y) > b0 * 1.6))
# fuera del canal de las escolleras manda el chorro
ux = np.where(fuera, ux * (1 - mezcla) * (abs(Y) < b0 * 1.6) + jet * eje[0] * mezcla, ux)
uy = np.where(fuera, uy * (1 - mezcla) * (abs(Y) < b0 * 1.6) + jet * eje[1] * mezcla, uy)
rap = np.hypot(ux, uy)

rec = (slice(MARG, MARG + H0), slice(MARG, MARG + W0))
ux, uy, rap, agua = ux[rec], uy[rec], rap[rec], COB[rec] > 0
# dirección suave y prolongada a tierra; donde no hay corriente se difunde la vecina
w = np.maximum(rap, 1e-9)
uxn, uyn = ux / w, uy / w
peso = np.where(agua & (rap > 0), np.minimum(rap / np.percentile(rap[rap > 0], 60), 1) + 1e-6, 0)
dx = dy = pw = 0
for s, k in ((1.2, 1), (4, 1e-2), (15, 1e-4), (60, 1e-6)):
    dx = dx + k * nd.gaussian_filter(uxn * peso, s); dy = dy + k * nd.gaussian_filter(uyn * peso, s)
lejos = np.hypot(dx, dy) < 1e-20  # más allá de ~4 km de toda corriente: rumbo de la boca
dx, dy = np.where(lejos, eje[0], dx), np.where(lejos, eje[1], dy)
n = np.maximum(np.hypot(dx, dy), 1e-30)
dx, dy = dx / n, dy / n
# referencia = la parte rápida del centro del cauce del Pánuco y el Tamesí
cauce = (TIPO[rec] == 2) & (d[rec] > 45)
V = float(np.percentile(rap[cauce], 98))
print('rapidez cauce p10 p50 p98', np.percentile(rap[cauce], [10, 50, 98]) / V)
B = np.where(agua, np.clip(rap / V, 0, 1), 0)
img = np.stack([np.round((dx * .5 + .5) * 255), np.round((dy * .5 + .5) * 255), np.round(B * 255)], -1).astype("u1")
Image.fromarray(img).save(SALIDA / "agua_flujo.png", optimize=True)
np.savez_compressed(TMP / "flujo.npz", ux=(ux / V).astype("f4"), uy=(uy / V).astype("f4"))
(TMP / "flujo.json").write_text(json.dumps({"gasto_relativo_por_seccion": {k: round(v, 3) for k, v in rev.items()},
    "proporcion_supuesta": [Q_PANUCO, Q_TAMESI], "boca_ancho_m": round(2 * b0), "rapidez_boca_rel": round(u0 / V, 3), "eje_boca": [round(float(e), 3) for e in eje]}))
print("V ref", V, "u0/V", u0 / V, "eje", eje, "MB", (SALIDA / "agua_flujo.png").stat().st_size / 1e6)
