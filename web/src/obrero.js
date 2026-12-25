// Hilo aparte: lee teselas vectoriales y arma mallas (edificios y agua). También resuelve qué edificio se tocó.
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader as Pbf } from 'pbf';
import earcut from 'earcut';

const guardadas = new Map(); // clave -> huellas para tocar
const fuera = new Set(); // huellas que sustituye el modelo de una tienda
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
// Muros: cremas, blancos, rosas, turquesas y ocres desvaídos por el sol y la brisa
const MUROS = [[0xf2ead9, 16], [0xf6f3ec, 15], [0xe9dcc0, 12], [0xefd9b4, 8], [0xe8bfae, 7], [0xdd9f88, 4], [0xb9d9d2, 6], [0x8fc4bd, 3], [0xe2bd78, 5], [0xf1e2a6, 5], [0xc3d6de, 6], [0xcfcac0, 9], [0xc7dcc2, 3], [0xb9745a, 2], [0xd8cfe0, 1]].flatMap(([c, n]) => Array(n).fill(hex(c)));
const TECHOS = [[0xcfcac0, 14], [0xdedad1, 11], [0xefece5, 9], [0xbdb8ae, 7], [0xc98570, 5], [0xb87460, 2], [0xb9c3c3, 4], [0xabb8aa, 1]].flatMap(([c, n]) => Array(n).fill(hex(c)));
const NAVES = [[0xe4e5e2, 5], [0xd4d8d8, 4], [0xc2ccd2, 3], [0xe9e2d2, 3], [0xb7c6c9, 1]].flatMap(([c, n]) => Array(n).fill(hex(c)));
const LAMINA = [[0xd9dcdb, 5], [0xc6cccd, 4], [0xe6e6e1, 4], [0xb6bfc2, 2], [0xa98f7d, 1]].flatMap(([c, n]) => Array(n).fill(hex(c)));
const azar = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
const area = r => { let s = 0; for (let i = 0, n = r.length, j = n - 1; i < n; j = i++) s += (r[j].x - r[i].x) * (r[i].y + r[j].y); return s / 2; };

class Crece { // arreglo tipado que crece solo
  constructor(T, n) { this.T = T; this.a = new T(n); this.n = 0; }
  cabe(k) { if (this.n + k > this.a.length) { const b = new this.T(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  fin() { return this.a.slice(0, this.n); }
}
function limpiar(r) { // quita puntos repetidos y casi alineados
  const n = r.length - (r.length > 1 && r[0].x === r[r.length - 1].x && r[0].y === r[r.length - 1].y ? 1 : 0), s = [];
  for (let i = 0; i < n; i++) { const p = r[i], a = s.length ? s[s.length - 1] : r[(i + n - 1) % n], b = r[(i + 1) % n], ux = p.x - a.x, uy = p.y - a.y, vx = b.x - p.x, vy = b.y - p.y, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy); if (lu < .5) continue; if (lv > .5 && Math.abs(ux * vy - uy * vx) < .05 * lu * lv && ux * vx + uy * vy > 0) continue; s.push(p); }
  return s;
}
function poligonos(anillos) { // exterior + huecos
  const s = []; let signo = 0;
  for (const r0 of anillos) { const r = limpiar(r0); if (r.length < 3) continue; const a = area(r); if (Math.abs(a) < 1) continue; if (!signo) signo = Math.sign(a); if (Math.sign(a) === signo) s.push([r]); else s[s.length - 1]?.push(r); }
  return s;
}
// Tipos de fachada: 0 casa, 1 local con vivienda, 2 nave, 3 liso o tanque, 4 vidrio, 5 institucional, 6 departamentos
function tipoFachada(u, h, m2, r, centro) {
  if (u === 9) return 3; if (u === 3) return 2; if (u === 4 || u === 5 || u === 7) return 5; if (u === 6) return 3;
  if (u === 10) return h > 14 ? 4 : 5; if (u === 8) return 6; if (u === 2) return h > 22 ? 4 : m2 > 1500 ? 2 : 1;
  if (h > 30) return r < .45 ? 4 : 6; if (h > 11.5) return r < .75 ? 6 : 1; if (m2 > 900) return h < 13 ? 2 : 5; if (centro) return r < .72 ? 1 : 0; return r < .12 ? 1 : 0;
}

function edificios({ clave, bytes, S, x0, z0, lejos }) {
  const capa = new VectorTile(new Pbf(new Uint8Array(bytes))).layers.edificios; if (!capa) return { vacia: true };
  const X = capa.extent, m = S / X, m2u = m * m, P = new Crece(Int16Array, 1 << 17), Nn = new Crece(Int8Array, 1 << 17), M = new Crece(Int16Array, 1 << 17), C = new Crece(Uint8Array, 1 << 17), D = new Crece(Uint8Array, 1 << 17);
  const I = Array.from({ length: lejos ? 4 : 49 }, () => new Crece(Uint32Array, 1 << 12)) /* de lejos, cuartos de tesela; de cerca, 49 celdas para dibujar solo lo que se ve y de adelante hacia atrás */, tin = new Crece(Float32Array, 4096); let nv = 0, yMin = 1e9, yMax = -1e9;
  const pie = { anillos: [], ini: [0], coord: new Crece(Int16Array, 1 << 16), caja: new Crece(Float32Array, 1 << 14), alto: new Crece(Float32Array, 8192), dato: [] };
  const vert = (x, y, z, nx, ny, nz, u, L, h, v, col, cn, d0, d1, d2, d3) => {
    for (const q of [P, Nn, M, C, D]) q.cabe(4); let i = P.n; const p = P.a, n = Nn.a, w = M.a, c = C.a, d = D.a; P.n = Nn.n = M.n = C.n = D.n = i + 4;
    p[i] = x; p[i + 1] = y; p[i + 2] = z; n[i] = nx * 127; n[i + 1] = ny * 127; n[i + 2] = nz * 127; w[i] = u; w[i + 1] = L; w[i + 2] = h; w[i + 3] = v; c[i] = col[0]; c[i + 1] = col[1]; c[i + 2] = col[2]; c[i + 3] = cn; d[i] = d0; d[i + 1] = d1; d[i + 2] = d2; d[i + 3] = d3; return nv++;
  };
  const quad = (I, a, b, c, d) => { I.cabe(6); const i = I.a; let n = I.n; i[n++] = a; i[n++] = b; i[n++] = c; i[n++] = a; i[n++] = c; i[n++] = d; I.n = n; };
  for (let f = 0; f < capa.length; f++) {
    const e = capa.feature(f), p = e.properties; if (e.type !== 3 || +p.i === 150265) continue; /* anexo ya incluido en el modelo del estadio */ const h = Math.max(2.4, +p.h || 3), b = +p.b || 0, id = +(p.i ?? e.id ?? f), us = +p.u || 0, fu = +p.f || 3, an = +p.a || 0; if (fuera.has(id)) continue;
    for (const [k, poli] of poligonos(e.loadGeometry()).entries()) {
      const ext = poli[0], A = Math.abs(area(ext)) * m2u, s = azar(id * 7 + k * 131 + 11), s2 = azar(id * 13 + 5), s3 = azar(id * 29 + 17); let cx = 0, cz = 0, ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9;
      for (const q of ext) { cx += q.x; cz += q.y; if (q.x < ax) ax = q.x; if (q.x > bx) bx = q.x; if (q.y < az) az = q.y; if (q.y > bz) bz = q.y; } cx /= ext.length; cz /= ext.length;
      if (cx < 0 || cz < 0 || cx >= X || cz >= X) continue; // lo dibuja la tesela vecina, que también lo trae completo
      const wx = x0 + cx * m, wz = z0 + cz * m; if (Math.abs(wx - 401) < 8 && (Math.abs(wz + 2134.4) < 4 || Math.abs(wz + 2175.3) < 4)) continue; /* celosía y rampa del METRO: van en su modelo */ { const a = (wx + 1764) * .573 + (wz + 9638) * .8195, u = -(wx + 1764) * .8195 + (wz + 9638) * .573; if (a > 0 && a < 2728 && Math.abs(u) < 45) continue; } /* manchas que el satélite confundió con edificios sobre la pista del aeropuerto */ const centro = Math.hypot(wx, wz - 150) < 850, t = tipoFachada(us, h, A, s2, centro);
      const muro = t === 2 ? NAVES[s * NAVES.length | 0] : us === 9 ? [238, 238, 233] : t === 4 ? hex(s < .5 ? 0xb9c9cf : 0xd6d8d4) : MUROS[s * MUROS.length | 0];
      let techo = t === 2 ? LAMINA[s3 * LAMINA.length | 0] : us === 9 ? [240, 240, 236] : TECHOS[s3 * TECHOS.length | 0];
      if (p.c != null) { const c = hex(+p.c), q = A > 400 ? .8 : .45; techo = techo.map((v, i) => v * (1 - q) + c[i] * q); }
      const menor = h < 9.5 && A < 1100 ? 128 : 0, d1 = (an ? Math.max(0, an - 2010) : 0) | menor, d2 = fu | t << 2, hd = Math.round(h * 10), yb = Math.round(b * 10), pret = us === 9 || lejos ? 0 : Math.round(10 * (h > 14 ? 1.1 : A > 60 ? .7 : .45));
      if (b - 3 < yMin) yMin = b - 3; if (b + h > yMax) yMax = b + h;
      let rumbo = 0; { let L = 0; for (let i = 0; i < ext.length; i++) { const a = ext[i], q = ext[(i + 1) % ext.length], d = Math.hypot(q.x - a.x, q.y - a.y); if (d > L) { L = d; rumbo = Math.atan2(q.y - a.y, q.x - a.x); } } rumbo = Math.round(((rumbo % Math.PI + Math.PI) % Math.PI) * 1000); } // las azoteas llevan el rumbo del muro más largo donde los muros llevan su largo
      const Q = I[lejos ? (cx >= X / 2 ? 1 : 0) + (cz >= X / 2 ? 2 : 0) : (cx * 7 / X | 0) + (cz * 7 / X | 0) * 7];
      for (const [ri, r] of poli.entries()) { // muros
        const sg = Math.sign(area(r)) * (ri ? -1 : 1), n = r.length;
        for (let i = 0; i < n; i++) {
          const a = r[i], q = r[(i + 1) % n], dx = q.x - a.x, dz = q.y - a.y, l = Math.hypot(dx, dz), L = Math.min(32000, Math.round(l * m * 10)); if (L < 2) continue;
          // normal hacia afuera: con y hacia abajo en pantalla el signo del área decide el lado
          const nx = dz / l * sg, nz = -dx / l * sg, rs = azar(id * 3 + i * 977 + ri * 31) * 255 | 0;
          const v0 = vert(a.x, yb - 30, a.y, nx, 0, nz, 0, L, hd, -30, muro, s * 255, us, d1, d2, rs), v1 = vert(q.x, yb - 30, q.y, nx, 0, nz, L, L, hd, -30, muro, s * 255, us, d1, d2, rs), v2 = vert(q.x, yb + hd, q.y, nx, 0, nz, L, L, hd, hd, muro, s * 255, us, d1, d2, rs), v3 = vert(a.x, yb + hd, a.y, nx, 0, nz, 0, L, hd, hd, muro, s * 255, us, d1, d2, rs);
          if (sg > 0) quad(Q, v1, v0, v3, v2); else quad(Q, v0, v1, v2, v3);
        }
      }
      const plano = [], huecos = []; for (const [ri, r] of poli.entries()) { if (ri) huecos.push(plano.length / 2); for (const q of r) plano.push(q.x, q.y); }
      const tri = earcut(plano, huecos.length ? huecos : null), v = nv; for (let i = 0; i < plano.length; i += 2) vert(plano[i], yb + hd - pret, plano[i + 1], 0, 1, 0, 0, rumbo, hd, hd - pret, techo, s * 255, us, d1, d2, 0);
      Q.cabe(tri.length); for (let i = 0; i < tri.length; i += 3) { const a = tri[i], b1 = tri[i + 1], c = tri[i + 2], g = (plano[b1 * 2] - plano[a * 2]) * (plano[c * 2 + 1] - plano[a * 2 + 1]) - (plano[b1 * 2 + 1] - plano[a * 2 + 1]) * (plano[c * 2] - plano[a * 2]) > 0; Q.a[Q.n++] = v + a; Q.a[Q.n++] = v + (g ? c : b1); Q.a[Q.n++] = v + (g ? b1 : c); }
      if (!lejos && us !== 9) { // tinacos sobre las casas y cubos de escalera en los edificios altos
        if (h < 14 && t !== 2 && A > 35 && s2 < .62) { const q = ext[s3 * ext.length | 0], w = .28 + .2 * s; tin.cabe(4); tin.a[tin.n++] = (q.x + (cx - q.x) * w * 1.2) * m; tin.a[tin.n++] = b + h - pret / 10; tin.a[tin.n++] = (q.y + (cz - q.y) * w * 1.2) * m; tin.a[tin.n++] = s; }
        if (A > 260 && t !== 3) { const n = Math.min(7, 1 + (A / 420 | 0)); for (let k = 0; k < n; k++) { const x = ax + (bx - ax) * (.12 + .76 * azar(id * 17 + k * 7)), y = az + (bz - az) * (.12 + .76 * azar(id * 23 + k * 13)); let d = false; for (let i = 0, j = ext.length - 1; i < ext.length; j = i++) if (ext[i].y > y !== ext[j].y > y && x < (ext[j].x - ext[i].x) * (y - ext[i].y) / (ext[j].y - ext[i].y) + ext[i].x) d = !d; if (d && Math.hypot(x - cx, y - cz) * m > 4) { tin.cabe(4); tin.a[tin.n++] = x * m; tin.a[tin.n++] = b + h - pret / 10; tin.a[tin.n++] = y * m; tin.a[tin.n++] = 2 + azar(id + k); } } }
        if (h > 9 && A > 160 && t !== 2 && t !== 3) { const w = Math.min(4, Math.sqrt(A) * .16) / m, g = ext[1], o = ext[0], an2 = Math.atan2(g.y - o.y, g.x - o.x), ca = Math.cos(an2), sa = Math.sin(an2), y0 = yb + hd - pret, y1 = yb + hd + 26, e4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + (i * ca - j * sa) * w, cz + (i * sa + j * ca) * w]);
          for (let i = 0; i < 4; i++) { const a = e4[i], q = e4[(i + 1) % 4], l = Math.hypot(q[0] - a[0], q[1] - a[1]), nx = (q[1] - a[1]) / l, nz = -(q[0] - a[0]) / l; const v0 = vert(a[0], y0, a[1], nx, 0, nz, 0, 1, hd, hd, muro, s * 255, us, d1, 3 << 2 | fu, 0), v1 = vert(q[0], y0, q[1], nx, 0, nz, 1, 1, hd, hd, muro, s * 255, us, d1, 3 << 2 | fu, 0), v2 = vert(q[0], y1, q[1], nx, 0, nz, 1, 1, hd, hd, muro, s * 255, us, d1, 3 << 2 | fu, 0), v3 = vert(a[0], y1, a[1], nx, 0, nz, 0, 1, hd, hd, muro, s * 255, us, d1, 3 << 2 | fu, 0); quad(Q, v1, v0, v3, v2); }
          const t4 = e4.map(q => vert(q[0], y1, q[1], 0, 1, 0, 0, rumbo, hd, hd, techo, s * 255, us, d1, d2, 0)); quad(Q, t4[3], t4[2], t4[1], t4[0]); if (b + h + 2.6 > yMax) yMax = b + h + 2.6; }
      }
      if (!lejos) { pie.coord.cabe(ext.length * 2); for (const q of ext) { pie.coord.a[pie.coord.n++] = q.x; pie.coord.a[pie.coord.n++] = q.y; } pie.ini.push(pie.coord.n / 2); pie.caja.cabe(4); pie.caja.a[pie.caja.n++] = ax * m; pie.caja.a[pie.caja.n++] = az * m; pie.caja.a[pie.caja.n++] = bx * m; pie.caja.a[pie.caja.n++] = bz * m; pie.alto.cabe(2); pie.alto.a[pie.alto.n++] = b; pie.alto.a[pie.alto.n++] = b + h; pie.dato.push(us | fu << 4 | (an ? an - 2010 : 0) << 8, id); if (p.n) (pie.nombres ??= {})[pie.dato.length / 2 - 1] = p.n; }
    }
  }
  if (!nv) return { vacia: true };
  if (!lejos) guardadas.set(clave, { x0, z0, m, ini: Uint32Array.from(pie.ini), coord: pie.coord.fin(), caja: pie.caja.fin(), alto: pie.alto.fin(), dato: Float64Array.from(pie.dato), nombres: pie.nombres });
  const T = nv < 65536 ? Uint16Array : Uint32Array, total = I.reduce((a, q) => a + q.n, 0), idx = new T(total), partes = []; let o = 0; for (const q of I) { idx.set(q.a.subarray(0, q.n), o); partes.push(o, q.n); o += q.n; }
  return { pos: P.fin(), nor: Nn.fin(), muro: M.fin(), col: C.fin(), dato: D.fin(), idx, partes, tinacos: tin.fin(), yMin, yMax, triangulos: total / 3, casas: lejos ? 0 : pie.dato.length / 2, extent: X };
}

const orillas = new Map();
function agua({ bytes, S, clave, x0, z0 }) {
  const O = [];
  const capa = new VectorTile(new Pbf(new Uint8Array(bytes))).layers.agua; if (!capa) return { vacia: true };
  const X = capa.extent, m = S / X, P = [], I = [];
  for (let f = 0; f < capa.length; f++) {
    const e = capa.feature(f); if (e.type !== 3 || e.properties.tipo === 'estanque') continue;
    for (const poli of poligonos(e.loadGeometry())) { const q = [], hu = []; for (const [i, r] of poli.entries()) { if (i) hu.push(q.length / 2); if (clave) O.push(r.map(p => [p.x * m + x0, p.y * m + z0, p.x > 0 && p.y > 0 && p.x < X && p.y < X])); for (const p of r) q.push(Math.min(X, Math.max(0, p.x)), Math.min(X, Math.max(0, p.y))); } const t = earcut(q, hu.length ? hu : null), v = P.length / 3;
      for (let i = 0; i < q.length; i += 2) P.push(q[i] * m, 0, q[i + 1] * m); for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i], t[i + 1], t[i + 2]], s = (q[b * 2] - q[a * 2]) * (q[c * 2 + 1] - q[a * 2 + 1]) - (q[b * 2 + 1] - q[a * 2 + 1]) * (q[c * 2] - q[a * 2]); if (Math.abs(s) < 1e-9) continue; if (s > 0) I.push(v + a, v + c, v + b); else I.push(v + a, v + b, v + c); } }
  }
  if (clave) orillas.set(clave, O); if (!I.length) return { vacia: true };
  return { position: Float32Array.from(P), index: P.length / 3 < 65536 ? Uint16Array.from(I) : Uint32Array.from(I) };
}

/** Puntos cada 55 m sobre las orillas que tienen edificios cerca */
function faroles({ claves }) {
  const p = []; for (const c of claves) { const g = guardadas.get(c), O = orillas.get(c); if (!g || !O) continue; const n = g.dato.length / 2, celda = new Set(); for (let i = 0; i < n; i++) celda.add(Math.floor((g.caja[i * 4] + g.x0) / 70) * 4096 + Math.floor((g.caja[i * 4 + 1] + g.z0) / 70));
    for (const r of O) { let s = 20; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!a[2] || !b[2]) continue; while (s < L) { const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L; s += 55; let v = 0; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) if (celda.has((Math.floor(x / 70) + u) * 4096 + Math.floor(z / 70) + w)) v++; if (v > 1) p.push(x, z); } s -= L; } } }
  return { p: Float32Array.from(p) };
}
// ---------- Datos para manejar: calles, orillas, muelles y muros cercanos
const CLASE = { motorway: 0, trunk: 0, motorway_link: 0, trunk_link: 0, primary: 1, primary_link: 1, secondary: 2, secondary_link: 2, tertiary: 2, tertiary_link: 2, residential: 3, living_street: 3, unclassified: 3, unknown: 3, service: 3, road: 3, pedestrian: 4, track: 4 }, cuerpos = new Map();
function vias({ clave, bytes, S, x0, z0 }) {
  const T = new VectorTile(new Pbf(new Uint8Array(bytes))).layers, P = [], C = [], F = [], N = [], nombres = [], ind = new Map(), O = [], M = [], cu = [];
  if (T.calles) { const m = S / T.calles.extent; for (let f = 0; f < T.calles.length; f++) { const e = T.calles.feature(f), c = CLASE[e.properties.clase]; if (c === undefined || e.type !== 2) continue; const n = e.properties.nombre ?? ''; if (!ind.has(n)) { ind.set(n, nombres.length); nombres.push(n); } for (const l of e.loadGeometry()) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (a.x === b.x && a.y === b.y) continue; P.push(a.x * m + x0, a.y * m + z0, b.x * m + x0, b.y * m + z0); C.push(c); F.push(e.properties.puente ? 1 : 0); N.push(ind.get(n)); } } }
  if (T.agua) { const X = T.agua.extent, m = S / X, fuera = (a, b) => a === b && (a < 0 || a > X); for (let f = 0; f < T.agua.length; f++) { const e = T.agua.feature(f); if (e.type !== 3 || e.properties.tipo === 'estanque') continue; const g = e.loadGeometry(); cu.push({ n: e.properties.nombre ?? '', t: e.properties.tipo, g: g.map(r => r.flatMap(p => [p.x * m + x0, p.y * m + z0])) }); for (const r of g) for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i]; if (fuera(a.x, b.x) || fuera(a.y, b.y)) continue; O.push(a.x * m + x0, a.y * m + z0, b.x * m + x0, b.y * m + z0); } } }
  if (T.obras) { const m = S / T.obras.extent; for (let f = 0; f < T.obras.length; f++) { const e = T.obras.feature(f); if (!/muelle|rompeolas/.test(e.properties.tipo)) continue; for (const l of e.loadGeometry()) for (let i = 1; i < l.length; i++) M.push(l[i - 1].x * m + x0, l[i - 1].y * m + z0, l[i].x * m + x0, l[i].y * m + z0); } }
  cuerpos.set(clave, cu); return { p: Float32Array.from(P), c: Uint8Array.from(C), f: Uint8Array.from(F), n: Uint16Array.from(N), nombres, orillas: Float32Array.from(O), muelles: Float32Array.from(M) };
}
// ---------- Pavimento: tiras de arroyo y banqueta para mirar de cerca (calles.js las pinta)
const MITAD = [6.3, 5.4, 4, 2.7], BANQUETA = [0, 2.1, 2.1, 1.5], CON_BANQUETA = new Set(['primary', 'secondary', 'tertiary', 'residential', 'living_street', 'unclassified']);
function pavimento({ clave, bytes, S }) {
  const capa = new VectorTile(new Pbf(new Uint8Array(bytes))).layers.calles; if (!capa) return { vacia: true }; const X = capa.extent, m = S / X, l = [];
  for (let f = 0; f < capa.length; f++) { const e = capa.feature(f), k = e.properties.clase, c = CLASE[k]; if (e.type !== 2 || c === undefined || c > 3 || e.properties.puente) continue; for (const g of e.loadGeometry()) { const P = []; let s = 0; for (const q of g) { const x = q.x * m, z = q.y * m, u = P.at(-1); if (u) { const d = Math.hypot(x - u[0], z - u[1]); if (d < .3) continue; s += d; } P.push([x, z, s]); } if (P.length < 2) continue; const menor = k === 'service' || k === 'unknown'; l.push({ P, L: s, c, hw: MITAD[c], ban: CON_BANQUETA.has(k) ? BANQUETA[c] : 0, menor, sem: azar(Math.round(P[0][0] * 7) * 7919 + Math.round(P[0][1] * 7) * 31 + (e.properties.nombre?.length ?? 0)) * 255 | 0, nudos: [], orden: menor ? 4 : c }); } }
  // Cruces: dónde se tocan dos calles, y qué tan ancha es la otra. Un simple cambio de tramo no cuenta como cruce.
  const CEL = 60, rej = new Map(), puntas = new Map(), TOL = 1.2; for (const [i, a] of l.entries()) { if (a.menor) continue; for (let j = 1; j < a.P.length; j++) { const [ax, az] = a.P[j - 1], [bx, bz] = a.P[j]; for (let u = Math.floor((Math.min(ax, bx) - TOL) / CEL); u <= Math.floor((Math.max(ax, bx) + TOL) / CEL); u++) for (let v = Math.floor((Math.min(az, bz) - TOL) / CEL); v <= Math.floor((Math.max(az, bz) + TOL) / CEL); v++) { const k = u * 4096 + v; let q = rej.get(k); if (!q) rej.set(k, q = []); q.push([i, j]); } } }
  const poner = (a, s, r) => { const n = a.nudos.find(n => Math.abs(n[0] - s) < 1.5); if (n) n[1] = Math.max(n[1], r); else a.nudos.push([s, r]); };
  for (const q of rej.values()) for (let x = 0; x < q.length; x++) for (let y = x + 1; y < q.length; y++) {
    const [i, j] = q[x], [k, n] = q[y], a = l[i], b = l[k]; if (i === k) continue; const A = a.P[j - 1], B = a.P[j], C = b.P[n - 1], D = b.P[n], ex = B[0] - A[0], ez = B[1] - A[1], gx = D[0] - C[0], gz = D[1] - C[1], La = Math.hypot(ex, ez), Lb = Math.hypot(gx, gz), den = ex * gz - ez * gx, wx = C[0] - A[0], wz = C[1] - A[1]; let sa, sb;
    if (Math.abs(den) < .08 * La * Lb) { let d = 1e9; for (const [p, s] of [[A, 0], [B, La]]) for (const [r, t] of [[C, 0], [D, Lb]]) { const e = Math.hypot(p[0] - r[0], p[1] - r[1]); if (e < d) { d = e; sa = s; sb = t; } } if (d > TOL) continue; } else { sa = (wx * gz - wz * gx) / den * La; sb = (wx * ez - wz * ex) / den * Lb; if (sa < -TOL || sa > La + TOL || sb < -TOL || sb > Lb + TOL) continue; }
    sa = Math.min(La, Math.max(0, sa)) + A[2]; sb = Math.min(Lb, Math.max(0, sb)) + C[2]; const pa = sa < 1.5 || sa > a.L - 1.5, pb = sb < 1.5 || sb > b.L - 1.5;
    if (pa && pb) { const p = sa < 1.5 ? a.P[0] : a.P.at(-1), K = Math.round(p[0] / 3) * 65536 + Math.round(p[1] / 3); let t = puntas.get(K); if (!t) puntas.set(K, t = new Map()); t.set(i + ':' + (sa < 1.5), [a, sa]); t.set(k + ':' + (sb < 1.5), [b, sb]); } else { poner(a, sa, b.hw); poner(b, sb, a.hw); }
  }
  for (const t of puntas.values()) if (t.size > 2) { const e = [...t.values()]; for (const [a, s] of e) poner(a, s, Math.max(...e.filter(o => o[0] !== a).map(o => o[0].hw), 2)); }
  // Banqueta solo donde hay casas a unos pasos
  const g = guardadas.get(clave), casas = g ? new Set() : null; if (g) for (let i = 0; i < g.caja.length; i += 4) for (let u = Math.floor(g.caja[i] / 20); u <= Math.floor(g.caja[i + 2] / 20); u++) for (let v = Math.floor(g.caja[i + 1] / 20); v <= Math.floor(g.caja[i + 3] / 20); v++) casas.add(u * 4096 + v);
  const habitado = (x, z) => { if (!casas) return true; const u = Math.floor(x / 20), v = Math.floor(z / 20); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (casas.has((u + i) * 4096 + v + j)) return true; return false; };
  const pos = new Crece(Float32Array, 1 << 15), via = new Crece(Float32Array, 1 << 15), tipo = new Crece(Uint8Array, 1 << 15), I = [0, 1, 2, 3, 4, 5, 6, 7].map(() => []); let nv = 0;
  const vert = (x, z, s, t, hw, D, k, c, sem) => { pos.cabe(3); via.cabe(4); tipo.cabe(4); pos.a[pos.n++] = x; pos.a[pos.n++] = 0; pos.a[pos.n++] = z; via.a[via.n++] = s; via.a[via.n++] = t; via.a[via.n++] = hw; via.a[via.n++] = D; tipo.a[tipo.n++] = k; tipo.a[tipo.n++] = c; tipo.a[tipo.n++] = sem; tipo.a[tipo.n++] = 0; return nv++; };
  for (const a of l) {
    a.nudos.sort((p, q) => p[0] - q[0]); const D = s => { let d = 60; for (const [k, r] of a.nudos) d = Math.min(d, Math.abs(s - k) - r); return d; }, cortes = [...a.P.map(p => p[2]), ...a.nudos.map(n => n[0])]; for (let i = 1; i < a.nudos.length; i++) { const [p, r] = a.nudos[i - 1], [q, t] = a.nudos[i]; cortes.push((p + r + q - t) / 2); } for (const [k, r] of a.nudos) cortes.push(k - r - 60, k + r + 60); cortes.sort((p, q) => p - q); const s = []; for (const c of cortes) { if (c < 0 || c > a.L) continue; const u = s.at(-1); if (u !== undefined) { if (c - u < .25 && c < a.L) continue; const n = Math.ceil((c - u) / 26); for (let i = 1; i < n; i++) s.push(u + (c - u) * i / n); } s.push(c); }
    let j = 1; const E = s.map(s => { while (j < a.P.length - 1 && s > a.P[j][2] + 1e-6) j++; const A = a.P[j - 1], B = a.P[j], l = B[2] - A[2], t = (s - A[2]) / l; let nx = -(B[1] - A[1]) / l, nz = (B[0] - A[0]) / l; if (Math.abs(s - B[2]) < 1e-3 && j < a.P.length - 1) { const C = a.P[j + 1], k = C[2] - B[2], mx = -(C[1] - B[1]) / k, mz = (C[0] - B[0]) / k, h = 1 + nx * mx + nz * mz; if (h > .5) { nx = (nx + mx) / h; nz = (nz + mz) / h; } else { nx = mx; nz = mz; } } return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, nx, nz, s, D(s)]; });
    const tira = (o, k, t0, t1, si) => { let p0 = -1, p1 = -1; for (const [i, e] of E.entries()) { const v0 = vert(e[0] + e[2] * t0, e[1] + e[3] * t0, e[4], t0, a.hw, e[5], k, a.c, a.sem), v1 = vert(e[0] + e[2] * t1, e[1] + e[3] * t1, e[4], t1, a.hw, e[5], k, a.c, a.sem); if (i && dentro(E[i - 1], e) && (!si || si(E[i - 1], e))) I[o].push(p0, p1, v1, p0, v1, v0); p0 = v0; p1 = v1; } };
    const dentro = (p, q) => { const x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2; return x >= 0 && z >= 0 && x < S && z < S; }; // el tramo lo dibuja una sola tesela
    if (a.ban) for (const l of [-1, 1]) tira(6, 1, l * (a.hw - .12), l * (a.hw + a.ban + .15), (p, q) => habitado((p[0] + q[0]) / 2, (p[1] + q[1]) / 2));
    for (const e of [E[0], E.at(-1)]) { if (!(e[0] >= 0 && e[1] >= 0 && e[0] < S && e[1] < S)) continue; const c = vert(e[0], e[1], e[4], 0, a.hw, 0, 2, a.c, a.sem); let u = -1; for (let i = 0; i <= 10; i++) { const w = i / 10 * Math.PI * 2, v = vert(e[0] + Math.cos(w) * a.hw, e[1] + Math.sin(w) * a.hw, e[4] + Math.sin(w) * a.hw, Math.cos(w) * a.hw, a.hw, 0, 2, a.c, a.sem); if (i) I[5].push(c, u, v); u = v; } }
    tira(a.orden, 0, -a.hw, a.hw); // va primero lo que queda arriba: cada pixel se pinta una sola vez
  }
  // Patios y cocheras de cemento: una franja junto a un muro de casi todas las casas. Las huellas son dato; los patios son dibujo.
  if (g) for (let i = 0; i < g.dato.length / 2; i++) {
    const bw = g.caja[i * 4 + 2] - g.caja[i * 4], bh = g.caja[i * 4 + 3] - g.caja[i * 4 + 1], id = g.dato[i * 2 + 1]; if (bw * bh < 36 || bw * bh > 2600 || azar(id * 41 + 3) < .25) continue; const a = g.ini[i], b = g.ini[i + 1]; let A = 0, L = 0, m = -1; for (let j = a, k = b - 1; j < b; k = j++) { const dx = (g.coord[j * 2] - g.coord[k * 2]) * g.m, dz = (g.coord[j * 2 + 1] - g.coord[k * 2 + 1]) * g.m; A += (g.coord[k * 2] - g.coord[j * 2]) * (g.coord[k * 2 + 1] + g.coord[j * 2 + 1]); const l = Math.hypot(dx, dz), q = l * (.4 + .6 * azar(id * 7 + j * 131)); if (l > 3 && q > L) { L = q; m = j; } } if (m < 0) continue;
    const k = m === a ? b - 1 : m - 1, ax = g.coord[k * 2] * g.m, az = g.coord[k * 2 + 1] * g.m, bx = g.coord[m * 2] * g.m, bz = g.coord[m * 2 + 1] * g.m, l = Math.hypot(bx - ax, bz - az), sg = Math.sign(A), h = azar(id * 53 + 11), cl = h < .72 ? 0 : h < .88 ? 1 : 2, sem = azar(id * 61 + 7) * 255 | 0, w = 2 + 3.6 * azar(id * 11 + m * 17), nx = (bz - az) / l * sg, nz = -(bx - ax) / l * sg, ex = (bx - ax) / l * .5, ez = (bz - az) / l * .5;
    const v = [[ax - ex, az - ez, 0, -.2], [bx + ex, bz + ez, l, -.2], [bx + ex + nx * w, bz + ez + nz * w, l, w], [ax - ex + nx * w, az - ez + nz * w, 0, w]].map(([x, z, s, t]) => vert(x, z, s, t, 4, w, 3, cl, sem)); I[7].push(v[0], v[1], v[2], v[0], v[2], v[3]);
  }
  if (!nv) return { vacia: true }; const n = I.reduce((s, q) => s + q.length, 0), idx = nv < 65536 ? new Uint16Array(n) : new Uint32Array(n); let o = 0; for (const q of I) { idx.set(q, o); o += q.length; } return { pos: pos.fin(), via: via.fin(), tipo: tipo.fin(), idx };
}
/** Muros de edificios a menos de r metros: segmentos [ax, az, bx, bz] */
function muros({ x, z, r }) {
  const s = []; for (const g of guardadas.values()) { const n = g.dato.length / 2, lx = x - g.x0, lz = z - g.z0; if (lx < -r - 60 || lz < -r - 60 || lx > g.m * 8192 + r + 60 || lz > g.m * 8192 + r + 60) continue; for (let i = 0; i < n; i++) { if (g.caja[i * 4] > lx + r || g.caja[i * 4 + 1] > lz + r || g.caja[i * 4 + 2] < lx - r || g.caja[i * 4 + 3] < lz - r) continue; const a = g.ini[i], b = g.ini[i + 1]; for (let j = a, k = b - 1; j < b; k = j++) { const ax = g.coord[k * 2] * g.m, az = g.coord[k * 2 + 1] * g.m, bx = g.coord[j * 2] * g.m, bz = g.coord[j * 2 + 1] * g.m; if (Math.max(ax, bx) < lx - r || Math.min(ax, bx) > lx + r || Math.max(az, bz) < lz - r || Math.min(az, bz) > lz + r) continue; s.push(ax + g.x0, az + g.z0, bx + g.x0, bz + g.z0); } } }
  return { s: Float32Array.from(s) };
}
/** Nombre del cuerpo de agua en un punto */
function cuerpo({ x, z }) { let r = null; for (const cu of cuerpos.values()) for (const c of cu) { let d = false; for (const g of c.g) for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) if (g[i + 1] > z !== g[j + 1] > z && x < (g[j] - g[i]) * (z - g[i + 1]) / (g[j + 1] - g[i + 1]) + g[i]) d = !d; if (d && (!r || c.n)) r = { nombre: c.n, tipo: c.t }; } return r ?? { nombre: '', tipo: null }; }
// Rayo contra prismas: primero la caja, luego la huella
function tocar({ o, d, claves }) {
  let mejor = Infinity, r = null;
  for (const c of claves) {
    const g = guardadas.get(c); if (!g) continue; const ox = o[0] - g.x0, oz = o[2] - g.z0, oy = o[1], n = g.dato.length / 2;
    for (let i = 0; i < n; i++) {
      const y0 = g.alto[i * 2], y1 = g.alto[i * 2 + 1]; let a = d[1] < 0 ? (y1 - oy) / d[1] : 0, b = d[1] < 0 ? (y0 - oy) / d[1] : 1e9; if (a < 0) a = 0; if (a >= mejor) continue;
      const lim = (p, q, e0, e1) => { if (Math.abs(q) < 1e-9) { if (p < e0 || p > e1) b = -1; return; } let t0 = (e0 - p) / q, t1 = (e1 - p) / q; if (t0 > t1) [t0, t1] = [t1, t0]; if (t0 > a) a = t0; if (t1 < b) b = t1; };
      lim(ox, d[0], g.caja[i * 4], g.caja[i * 4 + 2]); lim(oz, d[2], g.caja[i * 4 + 1], g.caja[i * 4 + 3]); if (a > b || a >= mejor) continue;
      const i0 = g.ini[i], i1 = g.ini[i + 1], dentro = t => { const x = (ox + d[0] * t) / g.m, z = (oz + d[2] * t) / g.m; let s = false; for (let j = i0, k = i1 - 1; j < i1; k = j++) { const xi = g.coord[j * 2], zi = g.coord[j * 2 + 1], xk = g.coord[k * 2], zk = g.coord[k * 2 + 1]; if (zi > z !== zk > z && x < (xk - xi) * (z - zi) / (zk - zi) + xi) s = !s; } return s; };
      let t = dentro(a + 1e-3) ? a : Infinity;
      if (t === Infinity) for (let j = i0, k = i1 - 1; j < i1; k = j++) { const xk = g.coord[k * 2] * g.m, zk = g.coord[k * 2 + 1] * g.m, ex = g.coord[j * 2] * g.m - xk, ez = g.coord[j * 2 + 1] * g.m - zk, den = d[0] * ez - d[2] * ex; if (Math.abs(den) < 1e-9) continue; const tt = ((xk - ox) * ez - (zk - oz) * ex) / den, w = ((xk - ox) * d[2] - (zk - oz) * d[0]) / den; if (w >= 0 && w <= 1 && tt >= a && tt <= b && tt < t) t = tt; }
      if (t < mejor) { mejor = t; r = [c, i]; }
    }
  }
  if (!r) return null; const g = guardadas.get(r[0]), i = r[1], k = g.dato[i * 2], co = []; for (let j = g.ini[i]; j < g.ini[i + 1]; j++) co.push(g.coord[j * 2] * g.m + g.x0, g.coord[j * 2 + 1] * g.m + g.z0);
  let A = 0; for (let j = 0, q = co.length - 2; j < co.length; q = j, j += 2) A += (co[q] - co[j]) * (co[q + 1] + co[j + 1]);
  return { t: mejor, nombre: g.nombres?.[i], contorno: co, tapa: earcut(co), base: g.alto[i * 2], altura: g.alto[i * 2 + 1] - g.alto[i * 2], uso: k & 15, fuente: k >> 4 & 15, anio: k >> 8 ? (k >> 8) + 2010 : 0, id: g.dato[i * 2 + 1], area: Math.abs(A / 2) };
}

self.onmessage = ({ data: m }) => {
  let r; try { r = m.tipo === 'edificios' ? edificios(m) : m.tipo === 'agua' ? agua(m) : m.tipo === 'faroles' ? faroles(m) : m.tipo === 'tocar' ? tocar(m) : m.tipo === 'vias' ? vias(m) : m.tipo === 'pavimento' ? pavimento(m) : m.tipo === 'muros' ? muros(m) : m.tipo === 'cuerpo' ? cuerpo(m) : m.tipo === 'soltar' ? void guardadas.delete(m.clave) : m.tipo === 'fuera' ? void m.ids.forEach(i => fuera.add(i)) : null; } catch (e) { r = { error: String(e?.stack ?? e) }; }
  if (m.n == null) return; const t = []; if (r) for (const v of Object.values(r)) if (ArrayBuffer.isView(v)) t.push(v.buffer);
  self.postMessage({ n: m.n, r }, t);
};
