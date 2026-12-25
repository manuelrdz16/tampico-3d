// Formas de las tiendas: cajas, lonas, marquesinas y letreros hechos por código. Sin Three ni mapa: se prueba solo en Node (pruebas/tiendas.mjs).
// Marco de cada fachada: u a la derecha de quien mira de frente, y arriba, f hacia afuera. Medidas en metros.
/** Clases de acabado que entiende el sombreador (material.js) */
export const K = { LISO: 0, VIDRIO: 1, LAMINA: 2, PANEL: 3, AZOTEA: 4, LUZ: 6, CORTINA: 7, NIVELES: 8, TRAGALUZ: 9, CELOSIA: 10, CONCRETO: 11, FOLLAJE: 12, LADRILLO: 13, REJA: 14, CRISTAL: 15, LETRA: 16, LOSA: 5 };
/** Colores de letra del atlas de rótulos: LETRA + índice */
export const LETRAS = ['#ffffff', '#d6177c', '#c4202c', '#1c3f7a', '#f07a22', '#ffd23c', '#1f7a43', '#26343b'];
const B = K.LETRA, [BLANCA, ROSA, ROJA, AZUL, NARANJA, AMARILLA, VERDE, TINTA] = LETRAS.map((_, i) => B + i);
/** Nombre en letra sencilla, colores generales de la cadena y proporciones. Los colores son una aproximación, no la norma de la marca. */
export const CADENAS = {
  altama: { n: 'Altama', muro: 0xe9e6df, base: 0xb9b3a8, acento: 0x3a4a52, letra: TINTA, lateral: 0xd8d4ca },
  liverpool: { n: 'Liverpool', muro: 0xefede8, base: 0xa9a59d, acento: 0x9a9c9c, letra: TINTA, lateral: 0xe0ddd6 },
  sears: { n: 'Sears', muro: 0xccd1d5, base: 0xa9adb0, acento: 0x8d9397, letra: ROJA, lateral: 0xbcc2c6 },
  suburbia: { n: 'Suburbia', muro: 0xf1efea, base: 0xaaa69e, acento: 0x7a2a6c, panel: 0x7a2a6c, letra: BLANCA, lateral: 0xddd9d0 },
  soriana: { n: 'Soriana', muro: 0xf0eadb, base: 0xb8ac94, acento: 0xb8242c, panel: 0xb8242c, letra: BLANCA, lateral: 0xe2dac7, franja: 0x2f7d46 },
  cityclub: { n: 'City Club', muro: 0xeceae4, base: 0x9fa6ad, acento: 0x1f3f80, panel: 0x1f3f80, letra: BLANCA, lateral: 0xdcd9d1, franja: 0xb8242c },
  walmart: { n: 'Walmart', muro: 0xe7e3da, base: 0xa7a094, acento: 0x1f5fa8, panel: 0x1f5fa8, letra: BLANCA, lateral: 0xd9d3c6, franja: 0xf2b632 },
  sams: { n: "Sam's Club", muro: 0xe3ddd0, base: 0x9d9484, acento: 0x1d4f8c, panel: 0x1d4f8c, letra: BLANCA, lateral: 0xd3cbba, franja: 0x5a9a4a },
  aurrera: { n: 'Bodega Aurrera', muro: 0x3d8f4c, base: 0x2f6e3b, acento: 0xf2c531, panel: 0x2f7d40, letra: BLANCA, lateral: 0xd9d5c8, franja: 0xf2c531 },
  heb: { n: 'H-E-B', muro: 0xe6d9c1, base: 0xa5673f, acento: 0xb9252d, panel: 0xb9252d, letra: BLANCA, lateral: 0xd8cab0, ladrillo: 0xb0714a },
  chedraui: { n: 'Chedraui', muro: 0xf0ede6, base: 0xb0aaa0, acento: 0xe9782a, panel: 0xe9782a, letra: BLANCA, lateral: 0xdedad1, franja: 0x26508c },
  depot: { n: 'The Home Depot', muro: 0xd9d2c4, base: 0xa39a8a, acento: 0xe8701e, panel: 0xe8701e, letra: BLANCA, lateral: 0xcdc6b7 },
  oxxo: { n: 'OXXO', muro: 0xf3ecdc, base: 0xb9ac95, acento: 0xc8202b, letra: BLANCA, franja: 0xf5bf2e, alto: 4.7, tipo: 'chica' },
  tresb: { n: 'Tiendas 3B', muro: 0xf1efe9, base: 0xb0aca3, acento: 0xd23030, letra: BLANCA, franja: 0xf2ca3c, alto: 5.2, tipo: 'chica', sencilla: true },
  guadalajara: { n: 'Farmacia Guadalajara', muro: 0xf2f1ec, base: 0xa8abb0, acento: 0x23448c, letra: BLANCA, franja: 0xc8262f, alto: 6.6, tipo: 'chica' },
  similares: { n: 'Farmacia Similares', muro: 0xf4f4f1, base: 0x2b62ae, acento: 0x2b62ae, letra: BLANCA, franja: 0xffffff, alto: 4.2, tipo: 'chica' },
  benavides: { n: 'Farmacia Benavides', muro: 0xf0efea, base: 0xa7a9ac, acento: 0x1f3d74, letra: BLANCA, franja: 0x67b6d8, alto: 5, tipo: 'chica' },
  ahorro: { n: 'Farmacia del Ahorro', muro: 0xf3f2ed, base: 0xa7a9ac, acento: 0x2566a8, letra: BLANCA, franja: 0xd4352f, alto: 5, tipo: 'chica' },
  coppel: { n: 'Coppel', muro: 0xf3e7b4, base: 0xb5a878, acento: 0xf4cf2f, letra: AZUL, franja: 0x23509c, alto: 8.2, tipo: 'chica' },
  elektra: { n: 'Elektra', muro: 0xefece4, base: 0xaba69b, acento: 0xf0c22e, letra: ROJA, franja: 0xc3262d, alto: 6.4, tipo: 'chica' },
  autozone: { n: 'AutoZone', muro: 0xdedbd3, base: 0x8f8c85, acento: 0xc83a22, letra: BLANCA, franja: 0xf08a24, alto: 6.2, tipo: 'chica' },
  gasolinera: { n: 'Gasolina', muro: 0xf1f0eb, base: 0xb0aca3, acento: 0x2f7d50, letra: BLANCA, franja: 0xffffff, alto: 5.9, tipo: 'gas' },
};
const G = Math.PI / 180;
/** Liverpool de Hidalgo: muro color arena sobre zócalo de piedra y portada blanca, como se ve en fotos */
const ARENA = { muro: 0xdcb87e, lateral: 0xd6b47c, base: 0xb8aa9e, acento: 0xcfa86c }, tono = e => e.c === 'liverpool' && !e.partes ? { ...CADENAS.liverpool, ...ARENA } : CADENAS[e.c];
export const azar = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
export const pares = (l, k = .1) => { const s = []; for (let i = 0; i < l.length; i += 2) s.push([l[i] * k, l[i + 1] * k]); return s; };
export const dentro = (p, x, z) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
/** Esquinas de una tienda de cadena: [frente izq, frente der, fondo der, fondo izq] vistas de frente */
export function esquinas(x, z, w, d, az, sale = 0) { const s = Math.sin(az * G), c = Math.cos(az * G), p = (u, f) => [x - c * u + s * f, z - s * u - c * f]; return [p(-w / 2, sale), p(w / 2, sale), p(w / 2, -d), p(-w / 2, -d)]; }

export class Obra {
  constructor(ox, oz, rotulos) { Object.assign(this, { ox, oz, rotulos, pos: [], nor: [], col: [], uv: [], alto: [], idx: [], H: 8, n: 0, y0: 0 }); this.marco(0, 0, 0, 0); }
  /** Coloca el marco de una fachada: punto del piso, y hacia dónde mira en grados desde el norte */
  marco(x, z, az, y = this.Y) { const a = az * G; Object.assign(this, { X: x - this.ox, Z: z - this.oz, Fx: Math.sin(a), Fz: -Math.cos(a), Ux: -Math.cos(a), Uz: -Math.sin(a), Y: y }); return this; }
  p(u, y, f) { return [this.X + this.Ux * u + this.Fx * f, this.Y + y, this.Z + this.Uz * u + this.Fz * f]; }
  /** Cuatro puntos vistos desde afuera: abajo izq, abajo der, arriba der, arriba izq */
  cara(a, b, c, d, color, k, U = [0, 0, 1, 1]) {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], i = d[0] - a[0], j = d[1] - a[1], l = d[2] - a[2]; let nx = y * l - z * j, ny = z * i - x * l, nz = x * j - y * i; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
    for (const [q, s, t] of [[a, 0, 1], [b, 2, 1], [c, 2, 3], [d, 0, 3]]) this.v(q, nx, ny, nz, color, k, U[s], U[t]); const n = this.n - 4; this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  v(q, nx, ny, nz, color, k, s, t) { this.pos.push(q[0], q[1], q[2]); this.nor.push(nx * 127, ny * 127, nz * 127, 0); this.col.push(color >> 16 & 255, color >> 8 & 255, color & 255, k); this.uv.push(s, t); this.alto.push(Math.min(255, this.H * 4)); this.n++; }
  /** Caja en el marco. menos: caras que no se dibujan (f frente, a atrás, i izq, d der, t techo, b abajo) */
  caja(u0, u1, y0, y1, f0, f1, color, k = 0, menos = 'b', kt = 0, ct = color) {
    const P = (u, y, f) => this.p(u, y, f), w = u1 - u0, d = f1 - f0;
    if (!menos.includes('f')) this.cara(P(u0, y0, f1), P(u1, y0, f1), P(u1, y1, f1), P(u0, y1, f1), color, k, [0, y0, w, y1]); if (!menos.includes('a')) this.cara(P(u1, y0, f0), P(u0, y0, f0), P(u0, y1, f0), P(u1, y1, f0), color, k, [0, y0, w, y1]);
    if (!menos.includes('d')) this.cara(P(u1, y0, f1), P(u1, y0, f0), P(u1, y1, f0), P(u1, y1, f1), color, k, [0, y0, d, y1]); if (!menos.includes('i')) this.cara(P(u0, y0, f0), P(u0, y0, f1), P(u0, y1, f1), P(u0, y1, f0), color, k, [0, y0, d, y1]);
    if (!menos.includes('t')) this.cara(P(u0, y1, f1), P(u1, y1, f1), P(u1, y1, f0), P(u0, y1, f0), ct, kt, [0, 9, w, 9 + d]); if (!menos.includes('b')) this.cara(P(u0, y0, f0), P(u1, y0, f0), P(u1, y0, f1), P(u0, y0, f1), color, k === K.PANEL ? 0 : k, [0, 9, w, 9 + d]);
  }
  /** Lámina plana al frente, apenas despegada */
  placa(u0, u1, y0, y1, f, color, k = 0) { this.cara(this.p(u0, y0, f), this.p(u1, y0, f), this.p(u1, y1, f), this.p(u0, y1, f), color, k, [0, y0, u1 - u0, y1]); }
  /** Nombre en letra sencilla, centrado en u, y. alto: de la letra con su aire. ancho máximo opcional. fondo: color del panel */
  letrero(id, u, y, alto, f, fondo, letra, max = 1e9) { const r = this.rotulos?.[id]; if (!r) return 0; let w = r.a * alto; if (w > max) { alto *= max / w; w = max; } this.cara(this.p(u - w / 2, y - alto / 2, f), this.p(u + w / 2, y - alto / 2, f), this.p(u + w / 2, y + alto / 2, f), this.p(u - w / 2, y + alto / 2, f), fondo, letra, r.uv); return w; }
  /** Muro entre dos puntos del mundo, con el exterior a la derecha de a->b */
  muro(a, b, y0, y1, color, k, piso = y0) { const X = (q, y) => [q[0] - this.ox, y, q[1] - this.oz], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.cara(X(b, y0), X(a, y0), X(a, y1), X(b, y1), color, k, [0, y0 - piso, L, y1 - piso]); }
  /** Tapa horizontal de un polígono ya triangulado */
  tapa(p, tri, y, color, k) { const n = this.n; for (const [x, z] of p) this.v([x - this.ox, y, z - this.oz], 0, 1, 0, color, k, x - this.ox, z - this.oz); for (const [a, b, c] of tri) { const A = p[a], g = (p[b][0] - A[0]) * (p[c][1] - A[1]) - (p[b][1] - A[1]) * (p[c][0] - A[0]) > 0; this.idx.push(n + a, n + (g ? c : b), n + (g ? b : c)); } }
  fin() { return { pos: Float32Array.from(this.pos), nor: Int8Array.from(this.nor), col: Uint8Array.from(this.col), uv: Float32Array.from(this.uv), alto: Uint8Array.from(this.alto), idx: this.n < 65536 ? Uint16Array.from(this.idx) : Uint32Array.from(this.idx), tri: this.idx.length / 3 }; }
}

// ---------- tienda de cadena: local a pie de calle
/** e: { c, x, z, w, d, a, como, caj }, y: piso al frente. fino: con detalle */
export function chica(o, e, y, fino) {
  const C = CADENAS[e.c], H = C.alto, w = e.w, d = e.d, h = w / 2, S = azar(Math.round(e.x * 7 + e.z * 13)), loc = e.como === 'local'; o.H = H; o.marco(e.x, e.z, e.a, y);
  if (C.tipo === 'gas') return gasolinera(o, e, C, fino); const men = loc ? 'ab' : 'b', fa = Math.min(1.25, H * .24), yb = H - fa - .25, vid = Math.min(yb - .35, 3);
  if (!fino) { o.caja(-h, h, -3, H, -d, 0, C.muro, K.LISO, men, K.AZOTEA, 0xcfccc4); o.caja(-h - .12, h + .12, yb, yb + fa, -Math.min(d, 3), .22, C.acento, K.LUZ, 'ab'); o.placa(-h * .8, h * .8, .1, vid, .06, 0x27343a, K.VIDRIO); o.letrero(e.c, 0, yb + fa / 2, fa * .98, .27, C.acento, C.letra, w * .92); return; }
  // cuerpo con pretil: el techo va 60 cm abajo del borde
  o.caja(-h, h, -3, H, -d, 0, C.muro, K.LISO, men + 't'); o.caja(-h + .2, h - .2, H - .7, H - .6, -d + .2, -.2, 0xcfccc4, K.AZOTEA, 'faidb', K.AZOTEA); for (const [a, b, f0, f1] of [[-h, h, -.2, 0], [-h, h, -d, -d + .2], [-h, -h + .2, -d + .2, -.2], [h - .2, h, -d + .2, -.2]]) o.caja(a, b, H - .02, H + .06, f0 - .03, f1 + .03, 0xf5f2ea, K.LISO);
  if (!loc) { o.placa(-h, h, 0, .5, .012, C.base); o.marco(e.x, e.z, e.a, y); }
  // faldón con el nombre: da la vuelta en las esquinas
  const vuelta = loc ? .9 : Math.min(d * .5, 5); o.caja(-h - .14, h + .14, yb, yb + fa, -vuelta, .32, C.acento, K.LUZ, 'a'); if (C.franja != null) o.caja(-h - .16, h + .16, yb - .24, yb, -vuelta - .02, .34, C.franja, K.LUZ, 'a'); o.letrero(e.c, 0, yb + fa / 2, fa * 1.02, .335, C.acento, C.letra, w * .9);
  // frente: cancel con puerta, y una parte ciega con cartel
  const ciega = C.sencilla ? .36 : e.c === 'similares' ? .1 : .2, lado = S < .5 ? 1 : -1, u0 = lado > 0 ? -h + .35 : -h + w * ciega, u1 = lado > 0 ? h - w * ciega : h - .35, pu = u0 + (u1 - u0) * (.35 + .3 * S), marcoC = 0x8d9294;
  o.placa(u0 - .1, u1 + .1, 0, vid + .1, .03, marcoC); o.placa(u0, u1, C.sencilla ? .12 : .45, vid, .06, 0x223038, K.VIDRIO); o.caja(u0, u1, vid + .02, vid + .16, 0, .14, marcoC, K.LISO, 'a'); o.caja(pu - 1.05, pu + 1.05, 0, 2.5, .04, .16, marcoC, K.LISO, 'ab'); o.placa(pu - .97, pu + .97, .06, 2.42, .175, 0x1c282e, K.VIDRIO); o.placa(pu - .03, pu + .03, .06, 2.42, .185, 0xc9cccb);
  const c0 = lado > 0 ? u1 + .35 : -h + .35, c1 = lado > 0 ? h - .35 : u0 - .35; if (c1 - c0 > 1) { const m = Math.min(c1 - c0, 2.4), q = (c0 + c1) / 2; o.caja(q - m / 2, q + m / 2, 1, 2.6, 0, .09, S < .3 ? C.acento : 0xfaf8f2, K.LISO, 'ab'); o.placa(q - m / 2 + .12, q + m / 2 - .12, 1.7, 2.48, .1, S < .3 ? 0xfaf8f2 : e.c === 'oxxo' ? C.franja : C.acento); if (C.sencilla) { o.placa(c0, c1, 0, 2.9, .04, 0xb9bcbb, K.CORTINA); } }
  if (e.c === 'oxxo') { const q = lado > 0 ? h - .95 : -h + .95; o.caja(q - .75, q + .75, .1, 1.05, .12, .85, 0xf4f6f6, K.LISO, 'ab'); o.placa(q - .6, q + .6, .3, .75, .86, 0x3b86bf); } // congelador de hielo
  // banqueta propia, tope de concreto y equipo en la azotea
  if (!loc) o.caja(-h, h, -.6, .13, 0, 1.25, 0xc9c4b8, K.LISO, 'ab'); if (e.caj) for (let i = 0; i < e.caj; i++) { const q = (i - (e.caj - 1) / 2) * 2.6; o.caja(q - .8, q + .8, 0, .14, 1.42, 1.57, 0xe8c33a, K.LISO, 'ab'); }
  const n = loc ? 0 : 1 + (w * d > 170) + (w * d > 320); for (let i = 0; i < n; i++) { const q = -h * .5 + i * h * .5, f = -d * (.45 + .25 * azar(i * 31 + (S * 999 | 0))); equipo(o, q, H - .6, f); }
  if (e.caj >= 3 && !C.sencilla) { const q = lado * (h - .5), f = 1.0; o.caja(q - .13, q + .13, 0, 6.2, f - .13, f + .13, 0x9aa0a1, K.LISO, 'bt'); o.caja(q - 1.5, q + 1.5, 5.6, 7.4, f - .2, f + .2, C.acento, K.LUZ, ''); o.letrero(e.c, q, 6.5, 1.5, f + .215, C.acento, C.letra, 2.7); o.marco(e.x, e.z, e.a + 180, y); o.letrero(e.c, -q, 6.5, 1.5, -f + .215, C.acento, C.letra, 2.7); } // señal alta junto a la calle
}
function equipo(o, u, y, f, s = 1) { o.caja(u - 1 * s, u + 1 * s, y + .2, y + 1.3 * s, f - .7 * s, f + .7 * s, 0xc6c8c4, K.CORTINA, 'b', K.LISO, 0xb0b3b0); o.caja(u - .45 * s, u + .45 * s, y + 1.3 * s, y + 1.42 * s, f - .45 * s, f + .45 * s, 0x5d6362, K.LISO); }
function gasolinera(o, e, C, fino) {
  const w = e.w, d = e.d, h = w / 2, H = 5.0; o.caja(-h, h, H, H + .95, -d, 0, C.acento, K.LUZ, '', K.AZOTEA, 0xd8d8d3); if (!fino) { for (const s of [-1, 1]) o.caja(s * h * .55 - .3, s * h * .55 + .3, -2, H, -d / 2 - .3, -d / 2 + .3, 0xe9e8e3, K.LISO, 'bt'); o.letrero(e.c, 0, H + .47, .95, .03, C.acento, C.letra, w * .8); return; }
  o.caja(-h - .03, h + .03, H + .72, H + .95, -d - .03, .03, C.franja, K.LUZ, 'b', K.AZOTEA, 0xd8d8d3); o.placa(-h, h, H + .02, H + .72, .02, C.acento, K.LUZ); o.letrero(e.c, 0, H + .37, .8, .05, C.acento, C.letra, w * .8); o.cara(o.p(-h, H - .01, -d), o.p(h, H - .01, -d), o.p(h, H - .01, 0), o.p(-h, H - .01, 0), 0xf2f1ec, K.TRAGALUZ, [0, 0, w, d]);
  const largo = w >= d, L = largo ? w : d, n = Math.max(2, Math.min(4, Math.round(L / 7.5))); for (let i = 0; i < n; i++) { const s = (i + .5) / n * L - L / 2, u = largo ? s : 0, f = largo ? -d / 2 : -d / 2 + s; // islas atravesadas al lado largo, con su columna y dos bombas
    const a = largo ? .55 : Math.min(2.6, w * .3), b = largo ? Math.min(2.6, d * .3) : .55; o.caja(u - a, u + a, -.5, .16, f - b, f + b, 0xd3cfc4, K.LISO); o.caja(u - .22, u + .22, .16, H, f - .22, f + .22, 0xeceae4, K.LISO, 'bt');
    for (const q of [-1, 1]) { const x = largo ? u : u + q * a * .62, z = largo ? f + q * b * .62 : f; o.caja(x - .38, x + .38, .16, 1.95, z - .3, z + .3, 0xf4f4f0, K.LISO, 'b'); o.caja(x - .4, x + .4, 1.5, 1.95, z - .32, z + .32, C.acento, K.LUZ, 'b'); o.placa(x - .24, x + .24, 1.05, 1.4, z + .31, 0x1c282e); } }
}

// ---------- tienda grande con la planta de su huella
/** e: tienda con p (polígono en metros, exterior a la derecha), por: [[cadena, x, z]], y(x, z): relieve, tri: triangula(p) */
export function grande(o, e, y, tri, fino) {
  const l = e.partes ?? [{ p: e.p, c: e.c, por: e.por, h: e.h }], s = { topes: [] };
  for (const q of l) s.topes.push(cuerpo(o, { ...e, ...q }, y, tri, fino)); if (e.p2) niveles(o, e, y, tri, fino); return s;
}
export function lados(p, az) { const Fx = Math.sin(az * G), Fz = -Math.cos(az * G); return p.map((a, i) => { const b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1e-6, nx = ez / L, nz = -ex / L; return { a, b, L, nx, nz, az: (Math.atan2(nx, -nz) / G + 360) % 360, co: nx * Fx + nz * Fz, i }; }); }
/** Altura del piso al frente y del remate: el frente manda, y el remate nunca queda bajo el terreno de atrás */
export function alturas(e, y) { const l = lados(e.p, e.a), g = [], f = []; for (const s of l) for (let t = 0; t <= 1; t += .25) { const q = y(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t); g.push(q); if (s.co > .7 && s.L > 8) f.push(q); } if (!f.length) f.push(...g); f.sort((a, b) => a - b); const piso = f[f.length >> 1]; return { piso, min: Math.min(...g), top: Math.max(piso + e.h, Math.max(...g) + 3.6), lados: l }; }
function cuerpo(o, e, y, tri, fino) {
  const C = tono(e), arena = e.c === 'liverpool' && !e.partes, A = alturas(e, y), { piso, top } = A, yb = A.min - 2.5, L = A.lados, tec = top - .9, depto = e.c === 'liverpool' || e.c === 'altama' || e.c === 'sears'; o.H = top - piso;
  for (const s of L) { if (s.L < .3) continue; const fr = s.co > .6 || depto, col = fr ? C.muro : C.lateral; o.muro(s.a, s.b, yb, top, col, depto ? K.PANEL : fr ? K.PANEL : K.LAMINA, piso);
    if (fr && s.L > 6) { const m = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], h = s.L / 2; o.marco(m[0], m[1], s.az, piso); const H = top - piso;
      if (arena) { o.placa(-h, h, -2, H * .16, .06, C.base, K.PANEL); if (fino) o.caja(-h - .06, h + .06, H - .35, H + .06, -.1, .16, C.acento, K.LISO, 'ab'); if (s.L > 34 && s.nz > .5 || s.L > 34 && s.nz < -.5) o.letrero('liverpool', 0, H * .72, 4.4, .1, C.muro, C.letra, s.L * .5); }
      else if (e.partes && s.co > .9 && s.L > 60 && e.c === 'altama') frenteAltama(o, s, H, fino); else if (e.partes && s.co > .9 && s.L > 80 && e.c === 'liverpool') frentePoniente(o, s, H, fino);
      else if (depto) { if (e.c === 'sears' && s.nz < -.9 && s.L > 18) { o.letrero('sears', 0, H * .8, 3.4, .12, C.muro, C.letra, s.L * .8); continue; } if (fino) { o.caja(-h + .05, h - .05, H * .36, H * .36 + .35, 0, .22, C.lateral, K.LISO, 'a'); o.caja(-h - .1, h + .1, H - .5, H + .08, -.1, .28, C.acento, K.LISO, 'ab'); } if (s.L > 16 && s.co > -.2) { const n = Math.max(1, Math.floor(s.L / 22)); for (let i = 0; i < n; i++) { const u = (i + .5) / n * s.L - h, a = s.L / n * .36; if (i % 2 === (e.c === 'liverpool' ? 0 : 1) || n === 1) { o.placa(u - a, u + a, H * .42, H * .82, .1, C.lateral, K.CELOSIA); } else o.placa(u - a, u + a, .2, H * .3, .1, 0x223038, K.VIDRIO); } } }
      else { o.placa(-h, h, H - 1.15, H - .25, .05, C.acento, K.LISO); if (C.franja != null) o.placa(-h, h, H - 1.5, H - 1.2, .055, C.franja); if (C.ladrillo) o.placa(-h, h, 0, 2.6, .05, C.ladrillo, K.PANEL); else o.placa(-h, h, -2, .9, .05, C.base);
        if (fino && s.L > 18) { const y1 = 4.3, sale = 3.4, n = Math.max(2, Math.round(s.L / 9)); o.caja(-h + .4, h - .4, y1, y1 + .55, .05, sale, 0xf6f4ee, K.LISO, 'a', K.AZOTEA, 0xc9c6bd); o.caja(-h + .38, h - .38, y1 + .02, y1 + .2, sale, sale + .05, C.acento, K.LISO, 'ab'); for (let i = 0; i < n; i++) if (azar(i * 71 + s.i * 13) < .6) { const u = -h + .8 + (i + .5) / n * (s.L - 1.6); o.placa(u - 2.7, u + 2.7, .5, 3.3, .08, 0x8d9294); o.placa(u - 2.6, u + 2.6, .6, 3.2, .1, 0x223038, K.VIDRIO); } else { const u = -h + .8 + (i + .5) / n * (s.L - 1.6); o.placa(u - 1.5, u + 1.5, 1, 3, .09, i % 2 ? C.acento : 0xfaf8f2); } for (let i = 0; i <= n; i++) { const u = -h + .8 + i / n * (s.L - 1.6); o.caja(u - .2, u + .2, -2.5, y1, sale - .5, sale - .1, 0xdad5ca, K.LISO, 'bt'); } } } } }
  // azotea, borde del pretil, equipos y tragaluces
  o.tapa(e.p, tri(e.p), tec, e.c === 'heb' ? 0xe6e1d6 : 0xeeede8, K.AZOTEA);
  if (fino) { for (const s of L) { if (s.L < 1) continue; const q = .4, a = [s.a[0] - s.nx * q, s.a[1] - s.nz * q], b = [s.b[0] - s.nx * q, s.b[1] - s.nz * q], X = (p, h) => [p[0] - o.ox, h, p[1] - o.oz]; o.cara(X(s.b, top), X(s.a, top), X(a, top), X(b, top), 0xf3f0e8, K.LISO, [0, 9, s.L, 9 + q]); o.muro(b, a, tec, top, C.lateral, K.LISO, tec - 9); }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; o.marco(0, 0, e.a, 0); const loc = e.p.map(([x, z]) => [(x - o.ox - o.X) * o.Ux + (z - o.oz - o.Z) * o.Uz, (x - o.ox - o.X) * o.Fx + (z - o.oz - o.Z) * o.Fz]); for (const [u, f] of loc) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, f); z1 = Math.max(z1, f); }
    const libre = (u, f, r) => [[-r, -r], [r, -r], [r, r], [-r, r]].every(([a, b]) => dentro(loc, u + a, f + b)); let k = 0; for (let u = x0 + 8; u < x1; u += 17) for (let f = z0 + 9; f < z1; f += 15) { k++; const a = azar(k * 97 + (e.p[0][0] | 0)); if (!libre(u, f, 4)) continue; if (k % 3 === 1) equipo(o, u + a * 3, tec, f + a * 2, 1.7 + a * .5); else if (!depto && k % 3 === 0) o.caja(u - .7, u + .7, tec, tec + .3, f - 3, f + 3, 0xe9f0ef, K.TRAGALUZ); else if (a < .3) equipo(o, u, tec, f, 1.1); } }
  for (const [i, [c, x, z, tam]] of (e.por ?? []).entries()) portal(o, e, L, A, c, x, z, fino, i, tam); if (fino && !depto) anden(o, L, A, C, y); return { p: e.p, top, piso };
}
/** El tramo de frente donde va cada entrada: el más cercano al punto dado, que mire hacia el frente (o casi, según min) */
export function tramo(L, x, z, min = .3) { let m = null; for (const s of L) { if (s.L < 7 || s.co < min) continue; const ex = (s.b[0] - s.a[0]) / s.L, ez = (s.b[1] - s.a[1]) / s.L, t = Math.min(s.L, Math.max(0, (x - s.a[0]) * ex + (z - s.a[1]) * ez)), d = Math.hypot(s.a[0] + ex * t - x, s.a[1] + ez * t - z) + (1 - s.co) * 12 + (s.L < 16 ? 14 : 0); if (!m || d < m.d) m = { s, t, d, ex, ez }; } return m; }
/** Frente de Altama sobre Ejército Mexicano, según fotos: caja oscura con vidrio, paño de madera, vestíbulo de vidrio de tres pisos y una losa volada sobre dos columnas. u crece hacia el poniente */
function frenteAltama(o, s, H, fino) {
  const h = s.L / 2, a = -h, b = -2.5, m = 8.5, L = H - 1.7, V = 0x223038, MAD = 0xa9582c, CAJA = 0x5d504c, tubo = (u, f, r, y1) => { for (let i = 0; i < 8; i++) { const p = i * Math.PI / 4, q = p + Math.PI / 4, P = (t, y) => o.p(u - Math.cos(t) * r, y, f + Math.sin(t) * r); o.cara(P(p, -2), P(q, -2), P(q, y1), P(p, y1), 0xc3c7c8, K.LISO); } };
  o.caja(a, b, -2, 2.8, 0, 3.6, 0x3f5a35, K.LISO, 'ab'); o.caja(a, b, 2.8, 10.6, 0, 6, CAJA, K.PANEL, 'a', K.AZOTEA, 0xb9b6ae); o.placa(a + 2, b - 1.4, 3.9, 9.6, 6.04, 0x14191c); o.placa(a + 2.6, b - 1.7, 6.9, 9.4, 6.08, V, K.VIDRIO); o.placa(a + 2.6, b - 1.7, 4.1, 6.7, 6.08, 0x8fa9ad, K.VIDRIO);
  o.caja(a, b, 10.6, L, 0, 4.2, 0xd8d8d4, K.LISO, 'abt'); o.placa(a + .4, b, 10.9, L - .3, 4.25, 0x3a6462, K.VIDRIO); if (fino) { for (let u = a + .4; u < b; u += 2.4) o.caja(u - .06, u + .06, 10.9, L - .3, 4.25, 4.4, 0x2a3f40, K.LISO, 'ab'); o.caja(a, b, 10.65, 11.7, 5.8, 5.88, 0xa9d0cd, K.TRAGALUZ, ''); }
  o.caja(b, m, -2, L, 0, 5.2, MAD, K.PANEL, 'ab'); o.letrero('suburbia', (b + m) / 2, 11.2, 2, 5.26, MAD, BLANCA, 9.4);
  o.placa(m, h - .4, .05, L - .1, .12, V, K.VIDRIO); if (fino) { for (let k = 0; k <= 8; k++) { const u = m + .2 + k / 8 * (h - m - .8); o.caja(u - .1, u + .1, 0, L, .12, .36, 0x2b3032, K.LISO, 'ab'); } for (const y of [4.6, 9.3, L - .4]) o.caja(m, h - .4, y, y + .22, .12, .4, 0x2b3032, K.LISO, 'ab'); o.caja(m + 6, m + 15, 0, 3.2, .12, 1.4, 0xb9bdbc, K.LISO, 'ab'); o.placa(m + 6.3, m + 14.7, .05, 3, 1.44, 0x1c282e, K.VIDRIO); o.caja(m, h, -1, .12, 0, 9, 0xb5aa9c, K.LISO, 'ab'); }
  tubo(m + 15, 7.6, .62, L); tubo(m + 21.5, 7.6, .62, L); o.caja(a - 1.6, h + 3.2, L, H + .25, -.6, 9.6, 0xd2d3cf, K.PANEL, '', K.AZOTEA, 0xdfded9);
}
/** Volúmenes blancos escalonados de Liverpool junto a la entrada, y la torre de la esquina con su tablero naranja */
function frentePoniente(o, s, H, fino) {
  const h = s.L / 2, B = 0xf0efeb, NAR = 0xd8752e, V = 0x223038; o.caja(-h, -h + 24, -2, H - 2.4, 0, 3, 0xdfdcd5, K.PANEL, 'ab'); o.placa(-h + 5, -h + 13, H * .46, H * .54, 3.06, V, K.VIDRIO); o.letrero('liverpool', -h + 14, H * .28, 3.4, 3.08, 0xdfdcd5, TINTA, 15); o.caja(-h + 5, -h + 16, 0, 3.1, 3, 3.3, 0x8d9294, K.LISO, 'ab'); o.placa(-h + 5.3, -h + 15.7, .05, 2.95, 3.34, V, K.VIDRIO);
  o.caja(-h + 24, -h + 44, -2, H, 0, 1.4, B, K.PANEL, 'ab'); o.caja(-h + 44, -h + 58, -2, H + .7, -1, 3.2, B, K.PANEL, 'b', K.AZOTEA, 0xdfded9); for (const y of [.18, .4]) o.placa(-h + 28, -h + 33, H * y, H * (y + .09), 1.46, V, K.VIDRIO);
  o.caja(-h + 58, h - 6, -2, H + 1.6, -3, 5, B, K.PANEL, 'b', K.AZOTEA, 0xdfded9); const u = h - 21, y0 = 4, y1 = H + .9; o.caja(u - 10.5, u + 10.5, y0, y1, 5, 5.45, NAR, K.PANEL, 'a'); o.letrero('altama', u, y1 - 4, 4.6, 5.5, NAR, BLANCA, 17); if (fino) for (const [i, w] of [[1, 12], [2, 9], [3, 11]]) o.placa(u - w / 2, u + w / 2, y1 - 6.6 - i * 2, y1 - 5.6 - i * 2, 5.5, 0xf1e2d2); // renglones de otras marcas, sin nombre
}
function portal(o, e, L, A, c, x, z, fino, i, tam = 1) {
  const m = tramo(L, x, z, c === 'liverpool' && !e.partes ? -.3 : .3); if (!m) return; const C = c === e.c ? tono(e) : CADENAS[c], { s } = m, depto = c === 'liverpool' || c === 'altama' || c === 'sears', w = Math.min(s.L * .92, (depto ? 20 : c === 'soriana' || c === 'walmart' ? 28 : 22) * tam), t = Math.min(s.L - w / 2 - .2, Math.max(w / 2 + .2, m.t)), H = A.top - A.piso, h = w / 2, X = s.a[0] + m.ex * t, Z = s.a[1] + m.ez * t; o.marco(X, Z, s.az, A.piso);
  if (c === 'liverpool' && !e.partes) { // portada blanca de toda la altura, con hueco, vidrio y marquesina inclinada
    const q = 8.2, W = 0xf0eee8; o.caja(-q, q, -2, H + .5, -1, 2.6, W, K.PANEL, 'ab', K.AZOTEA, 0xdfded9); o.placa(-q * .56, q * .62, .02, H * .84, 2.64, 0x9b9893, K.PANEL); o.placa(-q * .08, q * .56, H * .3, H * .8, 2.68, 0x223038, K.VIDRIO); o.placa(-q * .5, q * .56, .05, H * .2, 2.68, 0x1c282e, K.VIDRIO); if (fino) { o.caja(-q * .62, q * .7, H * .23, H * .23 + .4, 2.6, 7.4, 0xe9e8e3, K.LISO, 'a'); for (const u of [-.55, .62]) o.caja(q * u - .16, q * u + .16, -2, H * .23, 6.6, 6.95, 0xc9cccb, K.LISO, 'bt'); for (let k = 0; k < 4; k++) { const u = q * (-.08 + .16 * (k + .5)); o.caja(u - .06, u + .06, H * .3, H * .8, 2.68, 2.8, 0x3a4246, K.LISO, 'ab'); } } return; }
  if (depto) { // vestíbulo de vidrio a doble altura con marquesina delgada y el nombre arriba
    const hv = H * .56, sa = 2.2; o.caja(-h, h, -2, hv + .5, -1, sa, C.muro, K.PANEL, 'ab', K.AZOTEA, 0xd9d8d3); o.placa(-h + .7, h - .7, .05, hv, sa + .06, 0x223038, K.VIDRIO); if (fino) { for (let k = 0; k <= 4; k++) { const u = -h + .7 + k / 4 * (w - 1.4); o.caja(u - .12, u + .12, 0, hv, sa, sa + .35, 0xc6c9c8, K.LISO, 'ab'); } o.caja(-h * .7, h * .7, 3.5, 3.85, sa, sa + 4.2, C.acento, K.LUZ, 'a'); for (const q of [-1, 1]) o.caja(q * h * .62 - .14, q * h * .62 + .14, -1, 3.5, sa + 3.4, sa + 3.7, 0xb9bdbc, K.LISO, 'bt'); }
    { const y = hv + .5 + (H - hv - .5) * .5, m = Math.min(4.6, (H - hv) * .72) * .55; o.caja(-h * .8, h * .8, y - m, y + m, 0, .27, C.muro, K.LISO, 'ab'); }
    o.letrero(c, 0, hv + .5 + (H - hv - .5) * .5, Math.min(4.6, (H - hv) * .72), .3, C.muro, C.letra, w * .98); return; }
  // cuerpo de entrada más alto que la tienda, con hueco de vidrio, marquesina y panel con el nombre
  const hp = H + 1.7, sa = 4.2, hv = Math.min(4.4, H * .52), co = C.muro; o.caja(-h, h, -2.5, hp, -5, sa, co, K.PANEL, 'b', K.AZOTEA, 0xd9d8d3); const y0 = hv + 1.05, y1 = hp - .45; o.caja(-h + .5, h - .5, y0, y1, sa, sa + .22, C.panel, K.LUZ, 'ab'); o.letrero(c, 0, (y0 + y1) / 2, Math.min(3.6, (y1 - y0) * .86), sa + .24, C.panel, C.letra, w * .8);
  o.placa(-h * .78, h * .78, .02, hv, sa + .05, 0x223038, K.VIDRIO); if (!fino) return;
  if (C.franja != null) o.caja(-h + .5, h - .5, y0 - .3, y0 - .05, sa, sa + .3, C.franja, K.LISO, 'ab'); o.caja(-h, h, hp, hp + .14, -5, sa + .12, 0xf3f0e8, K.LISO, 'b'); for (const q of [-1, 1]) { o.caja(q * h * .89 - .11 * h, q * h * .89 + .11 * h, -2.5, hv + .6, sa, sa + .5, C.base, K.LISO, 'ab'); o.caja(q * h * .3 - 1.5, q * h * .3 + 1.5, 0, 2.7, sa + .05, sa + .35, 0xb9bdbc, K.LISO, 'ab'); o.placa(q * h * .3 - 1.35, q * h * .3 + 1.35, .05, 2.55, sa + .37, 0x1c282e, K.VIDRIO); }
  o.caja(-h, h, hv + .35, hv + .9, sa, sa + 4.6, 0xf1eee7, K.LISO, 'a', K.AZOTEA, 0xc9c6bd); for (let k = 0; k < 4; k++) { const u = -h + .7 + k / 3 * (w - 1.4); o.caja(u - .26, u + .26, -2, hv + .35, sa + 3.8, sa + 4.3, C.acento, K.LISO, 'bt'); }
}
/** Andenes de carga en el muro largo que queda más atrás */
function anden(o, L, A, C, y) {
  let m = null; for (const s of L) if (s.co < -.5 && s.L > 16 && (!m || s.L * -s.co > m.L * -m.co)) m = s; if (!m) return; const t = m.L * .72, ex = (m.b[0] - m.a[0]) / m.L, ez = (m.b[1] - m.a[1]) / m.L, X = m.a[0] + ex * t, Z = m.a[1] + ez * t, g = y(X + m.nx * 3, Z + m.nz * 3); if (A.top - g < 5.5) return; o.marco(X, Z, m.az, g);
  const n = m.L > 45 ? 4 : 2; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 4.4; o.placa(u - 1.4, u + 1.4, 1.1, 4.4, .06, 0xb7bab8, K.CORTINA); o.caja(u - 1.7, u - 1.45, .5, 4.5, 0, .4, 0x2b2f30, K.LISO, 'ab'); o.caja(u + 1.45, u + 1.7, .5, 4.5, 0, .4, 0x2b2f30, K.LISO, 'ab'); } o.caja(-n * 2.2, n * 2.2, -1, 1.05, 0, .5, 0xa9a59b, K.LISO, 'ab'); o.caja(-n * 2.2, n * 2.2, 4.8, 5.05, 0, 3, 0x9da2a2, K.LISO, 'a');
  const u = -(n - 1) / 2 * 4.4; o.caja(u - 1.28, u + 1.28, 1.15, 3.95, .6, 13.2, 0xf1f1ee, K.CORTINA, 'b', K.LISO); o.caja(u - 1.1, u + 1.1, .35, 1.15, 1, 3.6, 0x24282a, K.LISO, 'b'); o.caja(u - .9, u + .9, .2, 1.1, 10.5, 12.6, 0x24282a, K.LISO, 'b'); // caja de tráiler estacionada
}
/** Edificio de estacionamiento: tres niveles abiertos */
export const NIVELES_EST = 3, ALTO_NIVEL = 3.5;
function niveles(o, e, y, tri, fino) {
  const p = e.p2, g = p.map(([x, z]) => y(x, z)), piso = g.reduce((a, b) => a + b, 0) / g.length, tec = pisoAzotea(e, y), top = tec + 1.1; o.H = top - piso; for (const s of lados(p, 0)) { if (s.L < .3) continue; o.muro(s.a, s.b, Math.min(...g) - 2.5, top, 0xd6d3cb, K.NIVELES, tec - NIVELES_EST * ALTO_NIVEL); } o.tapa(p, tri(p), tec, 0xc3c1ba, K.AZOTEA);
  if (fino) for (const s of lados(p, 0)) { if (s.L < 1) continue; const q = .25, a = [s.a[0] - s.nx * q, s.a[1] - s.nz * q], b = [s.b[0] - s.nx * q, s.b[1] - s.nz * q], X = (r, h) => [r[0] - o.ox, h, r[1] - o.oz]; o.cara(X(s.b, top), X(s.a, top), X(a, top), X(b, top), 0xe5e2da, K.LISO, [0, 9, s.L, 9.2]); o.muro(b, a, tec, top, 0xcfccc4, K.LISO, tec - 9); }
}
export function pisoAzotea(e, y) { const g = e.p2.map(([x, z]) => y(x, z)); return Math.max(g.reduce((a, b) => a + b, 0) / g.length + NIVELES_EST * ALTO_NIVEL, Math.max(...g) + 3); }

// ---------- lo que hay sobre el estacionamiento
/** Cajones de una fila [x, z, az, n] en decímetros: centro de cada uno */
export function* cajones([x, z, a, n]) { const t = a * .1 * G, c = Math.cos(t), s = Math.sin(t); for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 2.6; yield [x * .1 + c * k, z * .1 + s * k, a * .1, i]; } }
/** Toldos, arbotantes, resguardos de carritos y la señal de la entrada */
export function patio(o, e, y) {
  const E = e.est; o.H = 6; let k = 0; for (const [x, z, L, A, an] of E.t) { const X = x * .1, Z = z * .1, l = L * .05, a = A * .05, g = y(X, Z); o.marco(X, Z, an * .1, g); o.caja(-l, l, 2.75, 2.93, -a, a, 0xdfe2e0, K.LAMINA, '', K.LAMINA, 0xe6e8e6); for (let u = -l + 1; u <= l; u += Math.max(4, (2 * l - 2) / Math.max(1, Math.round((2 * l - 2) / 5.4)))) o.caja(u - .09, u + .09, -1, 2.75, -.09, .09, 0x9aa0a1, K.LISO, 'bt'); }
  for (const [x, z, a] of postes(E)) { o.marco(x, z, a, y(x, z)); o.caja(-.28, .28, -.5, .7, -.28, .28, 0xe4c23c, K.LISO); o.caja(-.09, .09, .7, 8.6, -.09, .09, 0x8f9596, K.LISO, 'bt'); o.caja(-1.5, 1.5, 8.5, 8.7, -.16, .16, 0xdfe6ea, K.LUZ, ''); }
  for (const f of E.f) { if (f[3] < 9 || azar(k++ * 53 + 7) > .3) continue; const l = [...cajones(f)], q = l[l.length >> 1]; o.marco(q[0], q[1], q[2], y(q[0], q[1])); for (const s of [-1, 1]) { o.caja(s * 1.1 - .04, s * 1.1 + .04, .3, 1.05, -2, 2, 0xa8adad, K.LISO, ''); } o.caja(-1.2, 1.2, 2.2, 2.28, -2.1, 2.1, 0xcfe0e6, K.TRAGALUZ, ''); for (const s of [-1, 1]) for (const f2 of [-1.9, 1.9]) o.caja(s * 1.12 - .04, s * 1.12 + .04, -.3, 2.2, f2 - .04, f2 + .04, 0x8f9596, K.LISO, 'bt'); o.caja(-.35, .35, .45, .95, -1.7, 1.5, 0x9ea4a5, K.CORTINA, 'b'); } // carritos en fila
}
export const carritos = e => { const s = new Set(); let k = 0; for (const [i, f] of e.est.f.entries()) { if (f[3] < 9 || azar(k++ * 53 + 7) > .3) continue; s.add(i * 1000 + (f[3] >> 1)); } return s; };
export function postes(E) { const l = []; for (const f of E.f) { if (f[3] < 6) continue; const t = f[2] * .1 * G, c = Math.cos(t), s = Math.sin(t), k = f[3] * 1.3 + .7; for (const q of f[3] > 24 ? [-1, 0, 1] : [1]) { const x = f[0] * .1 + c * k * q + s * (q ? 0 : -2.7), z = f[1] * .1 + s * k * q - c * (q ? 0 : -2.7); if (!l.some(p => Math.hypot(p[0] - x, p[1] - z) < 24)) l.push([x, z, f[2] * .1]); } } return l; }
