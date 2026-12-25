// Piezas para dibujar campus por código sobre una retícula propia: e metros al oriente y n al norte de un origen, girada th grados.
import { K, azar } from '../tiendas/forma.js';
export const G = Math.PI / 180;
export const rec = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const area = p => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
export const orden = p => area(p) < 0 ? [...p].reverse() : p;
export const COL = { concreto: 0xd5cbb8, claro: 0xe6dfcf, crema: 0xefe5c8, blanco: 0xf1efe8, gris: 0xb9b4a8, techo: 0xdcd8cd, vidrio: 0x1b2429, ladrillo: 0xa0705c, block: 0xc4a47c, azulado: 0x7d92a2, verdoso: 0x3e5d64, marfil: 0xefe6cf, amarillo: 0xe8c64a, naranja: 0xe5602a, hoja: 0x5f8f3a, seto: 0x4d7d33, acero: 0x9aa0a1, negro: 0x23282a };
export const enPoli = (p, x, z) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
/** Todas las piezas, atadas a la retícula con origen (OX, OZ) en el marco local */
export function reticula(OX, OZ, TH = 0) {
const S0 = Math.sin(TH * G), C0 = Math.cos(TH * G);
/** De la retícula del campus al marco local */
const W = (e, n) => [OX + e * C0 - n * S0, OZ - e * S0 - n * C0];
const aCampus = (x, z) => { const a = x - OX, b = z - OZ; return [a * C0 - b * S0, -a * S0 - b * C0]; };
const SUR = 180 - TH, NTE = 360 - TH, ORI = 90 - TH, PON = 270 - TH;
const pon = (o, e, n, az, y) => { const [x, z] = W(e, n); return o.marco(x, z, az, y); };
/** Caja de la retícula: oriente e0..e1, norte n0..n1 */
const caja = (o, Y, e0, e1, n0, n1, y0, y1, c, k = K.LISO, menos = 'b', kt = K.LISO, ct = c) => { pon(o, 0, 0, SUR, Y); o.caja(e0, e1, y0, y1, -n1, -n0, c, k, menos, kt, ct); };
/** Muro curvo: centro, radios, de a0 a a1 grados (0 oriente, 90 norte), con normales suaves */
function curvo(o, Y, e, n, a, b, y0, y1, c, k, a0 = 0, a1 = 360, N = 24, tapa = 0, ct = c, kt = K.AZOTEA) {
  const p = (g, y) => { const [x, z] = W(e + a * Math.cos(g), n + b * Math.sin(g)); return [x - o.ox, Y + y, z - o.oz]; }, L = Math.PI * (a + b) * (a1 - a0) / 360;
  for (let i = 0; i < N; i++) { const q = [i, i + 1].map(t => (a0 + (a1 - a0) * t / N) * G), M = o.n; for (const [j, y] of [[0, y0], [1, y0], [1, y1], [0, y1]]) { const g = q[j], u = Math.cos(g) / a, v = Math.sin(g) / b, m = Math.hypot(u, v), [x, z] = [u / m * C0 - v / m * S0, -u / m * S0 - v / m * C0]; o.v(p(g, y), x, 0, z, c, k, (i + j) / N * L, y); } o.idx.push(M, M + 1, M + 2, M, M + 2, M + 3); }
  if (tapa) { const M = o.n, m = W(e, n); o.v([m[0] - o.ox, Y + y1, m[1] - o.oz], 0, 1, 0, ct, kt, m[0], m[1]); for (let i = 0; i <= N; i++) { const q = p((a0 + (a1 - a0) * i / N) * G, y1); o.v(q, 0, 1, 0, ct, kt, q[0] + o.ox, q[2] + o.oz); } for (let i = 1; i <= N; i++) o.idx.push(M, M + i, M + i + 1); }
}
/** Prisma de contorno libre. El techo baja `pretil` metros del borde. */
function prisma(o, Y, p, h, c, k, tri, { y0 = -2, techo = COL.techo, pretil = 0, omite = [] } = {}) { p = orden(p); const w = p.map(q => W(...q)); for (let i = 0; i < w.length; i++) if (!omite.includes(i)) o.muro(w[i], w[(i + 1) % w.length], Y + y0, Y + h, c, k, Y); o.tapa(w, tri(w), Y + h - pretil, techo, K.AZOTEA); }
/** Edificio de caja con pretil */
function bloque(o, Y, [a, b, c, d], h, col, k = K.LISO, fino = true, techo = COL.techo, pr = .7) { if (!fino) { caja(o, Y, a, c, b, d, -2, h, col, k, 'b', K.AZOTEA, techo); return; } caja(o, Y, a, c, b, d, -2, h, col, k, 'bt'); caja(o, Y, a + .2, c - .2, b + .2, d - .2, h - pr - .1, h - pr, techo, K.AZOTEA, 'faidb', K.AZOTEA); for (const [x, y, z, t] of [[a, c, b, b + .22], [a, c, d - .22, d], [a, a + .22, b + .22, d - .22], [c - .22, c, b + .22, d - .22]]) { caja(o, Y, x, y, z, t, h - pr, h + .04, col, K.LISO, 'b'); } }
/** Follaje recortado: tambor con hombros redondos */
function bola(o, Y, e, n, r, y0, y1, s = 1, N = 9, c = COL.hoja) {
  const h = y1 - y0, P = [[.7, 0], [1, .24], [1.02, .66], [.74, .94], [0, 1.02]], [X, Z] = W(e, n), v = (i, j) => { const a = (i % N) / N * 2 * Math.PI + s, [q, t] = P[j], k = q ? r * q * (.93 + .14 * azar((i % N) * 71 + j * 13 + (s * 100 | 0))) : 0; return [X + Math.cos(a) * k - o.ox, Y + y0 + h * t, Z + Math.sin(a) * k - o.oz]; };
  for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const q = [[i + 1, j], [i, j], [i, j + 1], [i + 1, j + 1]], M = o.n; for (const [a, b] of q) { const g = (a % N) / N * 2 * Math.PI + s, up = [-.55, .1, .5, .85, 1][b], m = Math.sqrt(1 - Math.min(.98, up * up)); o.v(v(a, b), Math.cos(g) * m, up, Math.sin(g) * m, c, K.FOLLAJE, a * r * .7, y0 + h * P[b][1]); } o.idx.push(M, M + 1, M + 2); if (j < 3) o.idx.push(M, M + 2, M + 3); }
}
const palo = (o, Y, e, n, r, y1, c = COL.acero, y0 = 0) => caja(o, Y, e - r, e + r, n - r, n + r, y0, y1, c, K.LISO, 'b');
/** Ala de aulas de dos niveles: corredor con barandal al sur, aulas atrás, ventanas al norte y cabeceras ciegas */
function ala(o, Y, [a, b, c, d], h, fino, { oeste = false } = {}) {
  const f = 2.3, m = h / 2 - .25; if (!fino) { caja(o, Y, a, c, b + f, d, -1, h - 1, COL.block, K.NIVELES, 'b'); caja(o, Y, a, c, b, d, h - 1.15, h, COL.claro, K.LISO, '', K.AZOTEA, COL.techo); caja(o, Y, a, c, b, b + f, m - .15, m + .85, COL.claro, K.LISO, ''); return; }
  caja(o, Y, a, c, b + f, d, -1, h - .9, 0xcfc3a9, K.LISO, 'bt'); caja(o, Y, a - .2, c + .35, b - .25, d + .5, h - 1.15, h, COL.claro, K.LISO, '', K.AZOTEA, COL.techo); caja(o, Y, a, c, b, b + f, m - .18, m + .06, COL.claro, K.LISO, ''); caja(o, Y, a, c, b - .05, b + .12, m - .3, m + .32, COL.claro, K.LISO, ''); // losa del corredor con su canto
  for (const y of [m + .62, m + 1.02]) caja(o, Y, a, c, b, b + .06, y, y + .06, COL.acero, K.LISO, ''); caja(o, Y, c - .3, c + .02, b, d + .1, -1, h - .5, COL.crema, K.LISO, 'bt'); if (oeste) caja(o, Y, a, a + .3, b, d + .1, -1, h - .5, COL.crema, K.LISO, 'bt');
  const n = Math.max(2, Math.round((c - a) / 6.4)), w = (c - a) / n; for (let i = 0; i < n; i++) { const u = a + i * w; for (const q of [-.42, .42]) caja(o, Y, u + .5 + q - .13, u + .5 + q + .13, b + .02, b + .4, -1, h - 1, COL.claro, K.LISO, 'bt'); pon(o, 0, 0, SUR, Y); for (const y of [.05, m + .1]) { o.placa(u + 1.2, u + w * .5, y + .95, y + 2.5, -b - f + .03, COL.vidrio, K.CRISTAL); o.placa(u + w * .5, u + w - 1.5, y, y + 2.6, -b - f + .03, COL.block, K.LADRILLO); o.placa(u + w - 1.3, u + w - .3, y, y + 2.2, -b - f + .05, 0x5b4a3a); } }
  pon(o, 0, 0, NTE, Y); for (let i = 0; i < n; i++) { const u = -(a + (i + .5) * w); for (const y of [1.05, m + 1.15]) o.placa(u - w * .4, u + w * .4, y, y + 1.35, d + .03, COL.vidrio, K.CRISTAL); }
}
/** Ventanas en hilera sobre una fachada de la retícula: lado, de u0 a u1, a f metros afuera */
const hilera = (o, Y, lado, f, u0, u1, y0, y1, paso, ancho = .72) => { pon(o, 0, 0, lado, Y); const n = Math.max(1, Math.round((u1 - u0) / paso)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * w; o.placa(u - w * ancho / 2, u + w * ancho / 2, y0, y1, f + .03, COL.vidrio, K.CRISTAL); } };

/** Barda por tramos de 5.6 m: muro, o muro y reja alternados. Yy(e, n): piso */
const barda = (o, Yy, [a, b], h, c, k, reja) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 5.6)), g = Math.atan2(-(b[0] - a[0]), b[1] - a[1]) / G; for (let i = 0; i < n; i++) { const t = (i + .5) / n, e = a[0] + (b[0] - a[0]) * t, m = a[1] + (b[1] - a[1]) * t; pon(o, e, m, 90 - TH - g, Yy(e, m)); const w = L / n / 2; if (reja && i % 2) { o.caja(-w, w, -.5, .45, -.12, .12, c, K.LISO, 'b'); o.placa(-w, w, .45, h, 0, COL.negro, K.REJA); } else o.caja(-w, w, -.5, h, -.12, .12, c, k, 'b'); } };
return { W, aCampus, SUR, NTE, ORI, PON, pon, caja, curvo, prisma, bloque, bola, palo, ala, hilera, barda };
}
