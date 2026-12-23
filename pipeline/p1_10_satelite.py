"""P1.10  satelite.pmtiles: Sentinel-2 L2A color natural, z8-14, WebP.

Mediana por pixel de cinco fechas claras (nov 2025 a dic 2026) sin nubes ni
sombras (SCL). Curva fija para toda la escena: ganancia, hombro suave en los
blancos y un poco de nitidez; sin retoques locales.
"""
import numpy as np
import rasterio
from PIL import Image
from scipy import ndimage as nd

from p1_comun import BBOX, SALIDA, TMP, escribir_pmtiles, imagen_bytes
from p1_06_descarga_sentinel import D, FECHAS_SAT, malla_z14

T, W, H, (TX0, TY0) = malla_z14()
SCENE = TMP / "sat_z14.npy"


def curva(r):
    """Reflectancia -> sRGB. Igual para las tres bandas (conserva el tono)."""
    x = np.clip(r - .004, 0, None) * 3.0
    x = np.where(x > .6, .6 + .4 * (1 - np.exp(-(x - .6) / .4)), x)  # hombro
    return np.where(x <= .0031308, 12.92 * x, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - .055)


def compuesto():
    fs = {(f, b): rasterio.open(D / f"sat_{f}_{b}.tif") for f in FECHAS_SAT for b in ("B04", "B03", "B02", "SCL")}
    sal = np.lib.format.open_memmap(SCENE, "w+", "f4", (H, W, 3))
    paso, m = 512, 16
    for y in range(0, H, paso):
        a, b = max(0, y - m), min(H, y + paso + m)
        w = rasterio.windows.Window(0, a, W, b - a)
        bandas, buenos = [], []
        for f in FECHAS_SAT:
            scl = fs[f, "SCL"].read(1, window=w)
            nub = nd.binary_dilation(nd.binary_opening(np.isin(scl, (8, 9, 10)), iterations=5), iterations=10)
            ok = ~nub & (scl > 0)
            c = np.stack([fs[f, q].read(1, window=w) for q in ("B04", "B03", "B02")], -1).astype("f4") / 1e4
            c[~ok] = np.nan
            bandas.append(c)
        import warnings
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            med = np.nanmedian(np.stack(bandas), 0)
        falta = ~np.isfinite(med[..., 0])
        if falta.any():
            i = nd.distance_transform_edt(falta, return_distances=False, return_indices=True); med = med[tuple(i)]
        sal[y:min(H, y + paso)] = med[y - a:y - a + min(paso, H - y)]
    return sal


if __name__ == "__main__":
    R = compuesto()
    img = np.zeros((H, W, 3), "u1")
    for y in range(0, H, 512):
        a, b = max(0, y - 8), min(H, y + 520)
        r = curva(np.array(R[a:b]))
        r = r + .45 * (r - nd.gaussian_filter(r, (1.1, 1.1, 0)))  # nitidez
        g = r.mean(-1, keepdims=True)
        r = g + (r - g) * 1.12
        img[y:min(H, y + 512)] = np.round(np.clip(r, 0, 1) * 255).astype("u1")[y - a:y - a + min(512, H - y)]
    Image.fromarray(img).save(TMP / "satelite_z14.png")
    pir = {14: Image.fromarray(img)}
    for z in range(13, 7, -1):
        # se rellena a múltiplos de la tesela del nivel 8 sólo al recortar
        k = 2 ** (14 - z)
        ox, oy = TX0 // k * k, TY0 // k * k
        w, h = -(-(TX0 - ox + W // 256) // k) * k * 256, -(-(TY0 - oy + H // 256) // k) * k * 256
        lienzo = Image.new("RGB", (w, h), (21, 46, 58))
        lienzo.paste(pir[14], ((TX0 - ox) * 256, (TY0 - oy) * 256))
        pir[z] = (lienzo.resize((w // k, h // k), Image.BOX), ox // k, oy // k)
        del lienzo

    def dame(z, x, y):
        if z == 14:
            c = pir[14].crop(((x - TX0) * 256, (y - TY0) * 256, (x - TX0 + 1) * 256, (y - TY0 + 1) * 256))
        else:
            im, x0, y0 = pir[z]
            c = im.crop(((x - x0) * 256, (y - y0) * 256, (x - x0 + 1) * 256, (y - y0 + 1) * 256))
        return imagen_bytes(np.array(c), "WEBP", quality=90, method=6)

    escribir_pmtiles(SALIDA / "satelite.pmtiles", dame, 8, 14, "WEBP", {
        "name": "Sentinel-2 color natural", "type": "baselayer", "fechas": FECHAS_SAT,
        "attribution": "Contiene datos Copernicus Sentinel-2 modificados, 2025-2026"}, BBOX)
