// Piezas de entorno para el nivel cercano: suelo que sigue la pendiente real, banquetas, faroles, bolardos y barandales.
// Las usan palacio-municipal, estacion-ferrocarril, espacio-cultural-metropolitano y rueda-tampico.
import { THREE } from '../kit.mjs';

/** Hasta dónde bajan los faldones del nivel cercano, en metros bajo la base. Con 0 todo queda sobre y=0 (lo que hoy exige construir.mjs);
 *  con -1.5 las banquetas y desplantes siguen la pendiente real y nada flota. Lo comparten los cuatro modelos que usan este archivo. */
export const FONDO = Number(process.env.FONDO ?? 0);

/** Suelo local: rejilla de desniveles en metros respecto al centro (Copernicus GLO-30, el mismo relieve del visor). filas[z][x] */
export function terreno(x0, dx, z0, dz, filas) {
  const nx = filas[0].length, nz = filas.length;
  return (x, z) => { const u = Math.min(nx - 1.0001, Math.max(0, (x - x0) / dx)), v = Math.min(nz - 1.0001, Math.max(0, (z - z0) / dz)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return Math.max(FONDO === 0 ? 0 : -9, (filas[j][i] * (1 - a) + filas[j][i + 1] * a) * (1 - b) + (filas[j + 1][i] * (1 - a) + filas[j + 1][i + 1] * a) * b); };
}
export const tris = (m, panel, P, pliegue = 32) => { if (!P.length) return m; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); return m.add(g, panel, pliegue); };
const cuad = (P, a, b, c, d) => P.push(a, b, c, a, c, d);
const area = h => h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const parte = (a, b, paso) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
function recorta(h, eje, v, mayor) { const o = [], d = p => (p[eje] - v) * (mayor ? 1 : -1); h.forEach((p, i) => { const q = h[(i + 1) % h.length], a = d(p), b = d(q); if (a >= 0) o.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; }
/** Pared que cuelga del borde de una huella, de arriba(x,z) a abajo(x,z). */
export function cortina(m, panel, huella, arriba, abajo, paso = 10, cerrada = true) {
  const s = area(huella) > 0 ? 1 : -1, P = [], n = huella.length; for (let i = 0; i < n - (cerrada ? 0 : 1); i++) { const L = parte(huella[i], huella[(i + 1) % n], paso); for (let k = 0; k < L.length - 1; k++) { const [a, b] = s > 0 ? [L[k + 1], L[k]] : [L[k], L[k + 1]]; const ya = arriba(...a), yb = arriba(...b), za = abajo(...a), zb = abajo(...b); if (ya - za < .02 && yb - zb < .02) continue; cuad(P, [a[0], za, a[1]], [b[0], zb, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]]); } } return tris(m, panel, P);
}
/** Pavimento tendido sobre el suelo: sobresale `alto` y su faldón baja `hondo` por debajo del terreno. */
export function manto(m, panel, huella, h, alto = .12, { hondo = .6, paso = 10, canto = panel } = {}) {
  const xs = huella.map(p => p[0]), zs = huella.map(p => p[1]), P = []; const X0 = Math.floor(Math.min(...xs) / paso), X1 = Math.ceil(Math.max(...xs) / paso), Z0 = Math.floor(Math.min(...zs) / paso), Z1 = Math.ceil(Math.max(...zs) / paso);
  for (let i = X0; i < X1; i++) for (let j = Z0; j < Z1; j++) { let c = recorta(huella, 0, i * paso, true); c = recorta(c, 0, (i + 1) * paso, false); c = recorta(c, 1, j * paso, true); c = recorta(c, 1, (j + 1) * paso, false); c = c.filter((p, k) => { const q = c[(k + 1) % c.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; }); if (c.length < 3 || Math.abs(area(c)) < 1e-3) continue; if (area(c) < 0) c.reverse();
    for (const t of THREE.ShapeUtils.triangulateShape(c.map(p => new THREE.Vector2(...p)), [])) { const [a, b, d] = t.map(k => [c[k][0], h(...c[k]) + alto, c[k][1]]); P.push(a, d, b); } }
  tris(m, panel, P, 60); if (hondo !== null) cortina(m, canto, huella, (x, z) => h(x, z) + alto, (x, z) => h(x, z) - hondo, paso);
}
/** Guarnición (cordón) que sigue un camino abierto; `lado` 1 o -1 la pone a la izquierda o derecha. */
export function guarnicion(m, panel, camino, h, { alto = .15, ancho = .18, hondo = .5, paso = 10, lado = 1 } = {}) {
  const L = camino.flatMap((p, i) => i < camino.length - 1 ? parte(p, camino[i + 1], paso).slice(0, -1) : [p]), Q = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * ancho * lado, p[1] + (b[0] - a[0]) / l * ancho * lado]; }), P = [];
  const t = p => [p[0], h(...p) + alto, p[1]], f = p => [p[0], h(...p) - hondo, p[1]]; for (let i = 0; i < L.length - 1; i++) { const [a, b, c, d] = lado > 0 ? [L[i], L[i + 1], Q[i + 1], Q[i]] : [L[i + 1], L[i], Q[i], Q[i + 1]]; cuad(P, t(d), t(c), t(b), t(a)); cuad(P, t(b), f(b), f(a), t(a)); cuad(P, f(d), f(c), t(c), t(d)); }
  for (const [p, q, s] of [[L[0], Q[0], 1], [L.at(-1), Q.at(-1), -1]]) { const [a, b] = s * lado > 0 ? [p, q] : [q, p]; cuad(P, f(a), f(b), t(b), t(a)); } return tris(m, panel, P);
}
/** Esfera de pocas caras. */
export const bola = (m, panel, x, y, z, r, a = 7, b = 5) => { const g = new THREE.SphereGeometry(r, a, b); g.translate(x, y, z); return m.add(g, panel, 60); };
/** Barra sin tapas. */
export function vara(m, panel, a, b, r, lados = 4) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); if (L < 1e-4) return m; const g = new THREE.CylinderGeometry(r, r, L, lados, 1, true); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return m.add(g, panel, lados < 5 ? 1 : 60); }
/** Farol de fierro de tres globos, como los de la banqueta de Colón: 2.85 m. */
export function farolGlobos(m, { hierro, globo, base }, x, y, z, ry = 0) {
  m.en({ x, y, z, ry }, () => {
    m.cil(base, 0, -.6, 0, .24, .24, .66, 8);
    m.torno(hierro, 0, 0, 0, [[.17, .06], [.17, .12], [.11, .2], [.12, .42], [.075, .5], [.085, .56], [.05, .62], [.042, 2.0], [.075, 2.04], [.075, 2.1], [.04, 2.14], [.035, 2.46], [.09, 2.52], [.06, 2.58]], 7, 40);
    for (const q of [-1, 1]) { const S = [[.04, 2.06], [.2, 1.99], [.36, 2.03], [.44, 2.16], [.45, 2.26]]; for (let i = 0; i < S.length - 1; i++) vara(m, hierro, [q * S[i][0], S[i][1], 0], [q * S[i + 1][0], S[i + 1][1], 0], .02, 4);
      const g = new THREE.TorusGeometry(.085, .016, 3, 7); g.translate(q * .16, 2.12, 0); m.add(g, hierro, 60); m.cil(hierro, q * .45, 2.24, 0, .035, .07, .06, 6); bola(m, globo, q * .45, 2.42, 0, .14); }
    bola(m, globo, 0, 2.71, 0, .145);
  });
}
/** Bolardo cilíndrico de concreto. */
export const bolardo = (m, panel, x, y, z, r = .085, h = .5) => m.torno(panel, x, y, z, [[r, -.4], [r, h - .05], [r * .7, h], [0, h]], 8, 40);
/** Barandal de tubo sobre un camino [x,z]; y(x,z) da el piso. barras: alturas de los travesaños. */
export function barandal(m, panel, camino, y, { barras = [1, .75, .5, .25], paso = 2, r = .03, rp = .035, lados = 4 } = {}) {
  for (let i = 0; i < camino.length - 1; i++) { const L = parte(camino[i], camino[i + 1], paso); for (let k = 0; k < L.length - 1; k++) { const a = L[k], b = L[k + 1], ya = y(...a), yb = y(...b); barras.forEach((h, j) => vara(m, panel, [a[0], ya + h, a[1]], [b[0], yb + h, b[1]], j ? r * .65 : r, j ? 3 : lados)); vara(m, panel, [a[0], ya - .1, a[1]], [a[0], ya + barras[0], a[1]], rp, lados); } if (i === camino.length - 2) { const b = L.at(-1); vara(m, panel, [b[0], y(...b) - .1, b[1]], [b[0], y(...b) + barras[0], b[1]], rp, lados); } }
}
/** Palma de tronco liso con penacho colgante. */
export function palma(m, { tronco, hoja }, x, y, z, h = 7, giro = 0, n = 11) {
  m.en({ x, y, z, ry: giro }, () => { m.torno(tronco, 0, 0, 0, [[.3, -.5], [.2, .5], [.16, h * .6], [.13, h]], 6, 60); const P = [];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, e = i % 3, S = [[0, h - .1, .1], [1.0, h + .75 - e * .3, .34], [2.1, h + .55 - e * .65, .3], [2.9, h - .55 - e * .8, .04]], c = Math.cos(a), s = Math.sin(a), q = ([d, y1, w], k) => [c * d - s * w * k, y1 - Math.abs(k) * w * .35, s * d + c * w * k], v = ([d, y1]) => [c * d, y1, s * d]; for (let k = 0; k < 3; k++) for (const u of [-1, 1]) { const A = v(S[k]), B = v(S[k + 1]), C = q(S[k + 1], u), D = q(S[k], u); cuad(P, A, B, C, D); cuad(P, D, C, B, A); } } tris(m, hoja, P, 1); });
}
/** Mata de arbusto: poliedro aplastado. */
export const mata = (m, panel, x, y, z, r, h = r, giro = 0) => { const g = new THREE.IcosahedronGeometry(1, 0); g.scale(r, h, r); g.rotateY(giro); g.translate(x, y + h * .55, z); return m.add(g, panel, 70); };
/** Deja todo por encima de un fondo (el estándar pide base en y=0 mientras no se acepte el faldón). */
export function fondo(m, y) { for (const k in m.geo) for (const g of m.geo[k]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < y) p.setY(i, y); } }

