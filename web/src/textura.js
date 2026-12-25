// Una sola textura de ruido, hecha por código al cargar (256 px, se repite). La comparten fachadas, azoteas, calles, suelo y monumentos.
// r: manchas suaves. g: grano fino. b: escurrimientos (estirados en vertical). a: grietas delgadas.
import * as THREE from 'three';
const N = 256;
export function red(px, py, s) { // ruido de valor que cierra en los bordes, con px por py celdas
  const g = new Float32Array(px * py); for (let i = 0; i < g.length; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; let n = s ^ s >>> 12; n = Math.imul(n, 0x297a2d39); g[i] = ((n ^ n >>> 15) >>> 0) / 4294967296; }
  const e = t => t * t * (3 - 2 * t); return (x, y) => { const u = x / N * px, v = y / N * py, i = Math.floor(u), j = Math.floor(v), a = e(u - i), b = e(v - j), i1 = (i + 1) % px, j1 = (j + 1) % py; return (g[j * px + i] * (1 - a) + g[j * px + i1] * a) * (1 - b) + (g[j1 * px + i] * (1 - a) + g[j1 * px + i1] * a) * b; };
}
const suma = l => (x, y) => { let s = 0; for (const [f, k] of l) s += f(x, y) * k; return s; };
function crear() {
  const R = suma([[red(5, 5, 11), .42], [red(11, 11, 23), .28], [red(23, 23, 37), .17], [red(53, 53, 41), .13]]), G = suma([[red(64, 64, 5), .3], [red(128, 128, 7), .35], [red(256, 256, 9), .35]]), B = suma([[red(48, 3, 13), .45], [red(97, 5, 17), .3], [red(9, 6, 19), .25]]), A = suma([[red(6, 6, 29), .55], [red(17, 17, 31), .3], [red(43, 43, 43), .15]]);
  const f = [R, G, B, A].map(c => { const a = new Float32Array(N * N); let m = 0, d = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m += a[y * N + x] = c(x, y); m /= a.length; for (const v of a) d += (v - m) ** 2; d = Math.sqrt(d / a.length); for (let i = 0; i < a.length; i++) a[i] = (a[i] - m) / d; return a; });
  const p = new Uint8Array(N * N * 4), byte = v => Math.min(255, Math.max(0, Math.round(v * 255))); for (let i = 0; i < N * N; i++) { for (let c = 0; c < 3; c++) p[i * 4 + c] = byte(.5 + f[c][i] * .2); p[i * 4 + 3] = byte(Math.max(0, 1 - Math.abs(f[3][i] - .15) * 14) * (f[0][i] > -.3 ? 1 : 0)); }
  const t = new THREE.DataTexture(p, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapNearestFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** Uniformes compartidos. uDetalle (muros, azoteas, monumentos, árboles) y uPiso (suelo y calles): 0 en la calidad ligera y en las capas de datos; el piso también se apaga sobre el satélite. */
export const TEXTURA = { uRuido: { value: crear() }, uDetalle: { value: 1 }, uPiso: { value: 1 } };
