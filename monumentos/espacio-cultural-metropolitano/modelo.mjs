// Espacio Cultural Metropolitano (METRO), Tampico. Eduardo Terrazas, 2003.
// Huella: OpenStreetMap vía Overture 94a376d8 (7,427 m2). Los volúmenes interiores y las alturas se midieron
// por resección de las fotos 01 y 02 del expediente contra esa huella (error estimado: +-3 m en planta, +-4 m en la torre).
// y=0 es la calle; la explanada y el piso del vestíbulo quedan en y=4.
import { THREE } from '../kit.mjs';
import { terreno, tris, cortina, barandal, mata, vara, bolardo, fondo, FONDO } from '../palacio-municipal/entorno.mjs';
import { limpia } from '../edificio-la-luz/modelo.mjs';

export const paneles = {
  piedra: { color: '#E1DCD5', rugosidad: .8 },
  franja: { color: '#CBC2BE', rugosidad: .8 },
  franja_oscura: { color: '#8C8A8E', rugosidad: .75 },
  blanco: { color: '#F0EEE9', rugosidad: .7 },
  vidrio: { color: '#2A7D90', rugosidad: .12, metal: .35 },
  azotea: { color: '#C6BFC0', rugosidad: .95 },
  techo_curvo: { color: '#DED6C4', rugosidad: .6 },
  piso: { color: '#A9A6A2', rugosidad: .95 },
  sombra: { color: '#34363A', rugosidad: .9 },
  junta: { color: '#ACA29D', rugosidad: .9 },
  luz: { color: '#F4EFDD', rugosidad: .35 },
  follaje: { color: '#5F7D3E', rugosidad: .95 },
};
const PLAZA = 4, CUERPO = PLAZA + 16, VESTIBULO = PLAZA + 20, SALA = PLAZA + 27.2, TORRE = PLAZA + 34.8;
export const ficha = {
  name: 'Espacio Cultural Metropolitano (METRO)', center: [-97.854058, 22.235119], height_m: TORRE,
  height_source: 'https://sic.cultura.gob.mx/ficha.php?table=centro_cultural&table_id=1365', author: 'Tampico 3D',
  extra: { altura_tipo: 'estimada', incluye: 'De la calle a la arista norte de la torre escénica: 4 m de plataforma más 34.8 m de edificio. No hay altura publicada; la fuente documenta el edificio (28,000 m2), no su altura. Estimación propia de Tampico 3D por resección de dos fotografías sobre la huella de OpenStreetMap, margen de +-4 m.' },
};

/** Giro del marco local y desnivel del terreno (m) en ese marco. */
export const GIRO = 10 * Math.PI / 180;
export const suelo = terreno(-80, 20, -60, 20, [[-.99, -.97, -.62, -.01, .13, .51, .68, .29, -.22], [-.64, .06, .51, 1, 1.01, .91, .82, .41, -.15], [-.96, .23, 1.28, .95, .46, .33, .48, .35, -.14], [-.81, .38, 1.12, .54, 0, -.13, .09, .19, -.16], [-.6, .58, .89, .42, .04, -.1, -.01, .05, -.16], [-.39, .7, .68, .4, .2, .1, .06, .01, -.11], [-.18, .68, .58, .41, .3, .23, .17, .11, .04], [.03, .69, .61, .52, .45, .39, .32, .26, .2]]);

/* ---- utilidades locales ---- */
/** Despiece de placas de piedra: juntas delgadas sobre un muro que sigue el camino, sin cruzar vanos. */
function juntas(m, cam, s0, s1, y0, y1, vanos, losa = 1.1) {
  const P = [], w = .017, f = .03, libre = (s, a, b) => !vanos.some(v => s > v.s0 - .05 && s < v.s1 + .05 && b > v.y0 - .02 && a < v.y1 + .02);
  const cinta2 = (A, B, n) => { const [a, b, c, d] = [A[0], B[0], B[1], A[1]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[0] * v[1] - u[1] * v[0]) * n[1]; if (k > 0) P.push(a, b, c, a, c, d); else P.push(c, b, a, d, c, a); };
  const Y = []; for (let k = 0; y0 + k * 2 < y1; k++) for (const e of [0, .375, .75, 1.375]) if (y0 + k * 2 + e < y1) Y.push(+(y0 + k * 2 + e).toFixed(3)); Y.push(y1);
  for (let i = 0; i < Y.length - 1; i++) { const a = Y[i], b = Y[i + 1]; for (let s = s0 + .3; s < s1 - .2; s += losa) if (libre(s, a, b)) { const p = cam.en(s - w, f), q = cam.en(s + w, f); cinta2([[p.p[0], a, p.p[1]], [p.p[0], b, p.p[1]]], [[q.p[0], a, q.p[1]], [q.p[0], b, q.p[1]]], p.n); }
    if (i % 4 === 1 || i % 4 === 3) { const C = [s0 + .02, s1 - .02, ...cam.s.filter(s => s > s0 + .1 && s < s1 - .1), ...vanos.filter(v => a > v.y0 - .02 && a < v.y1 + .02).flatMap(v => [v.s0, v.s1])].filter(s => s >= s0 && s <= s1).sort((x, y) => x - y); for (let k = 0; k < C.length - 1; k++) { const u = C[k] + .001, v = C[k + 1] - .001; if (v - u < .05 || !libre((u + v) / 2, a, a)) continue; const p = cam.en(u, f), q = cam.en(v, f); cinta2([[p.p[0], a - w, p.p[1]], [p.p[0], a + w, p.p[1]]], [[q.p[0], a - w, q.p[1]], [q.p[0], a + w, q.p[1]]], p.n); } } }
  tris(m, 'junta', P, 1);
}
const tri = (m, panel, P, pliegue) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); m.add(g, panel, pliegue); };
/** Paredes de una huella [u,v] horaria vista desde arriba (o antihoraria, se corrige), con tapas opcionales. */
function anillo(m, panel, hu, y0, y1, abajo = false, arriba = false) {
  let a = 0; for (let i = 0; i < hu.length; i++) { const p = hu[i], q = hu[(i + 1) % hu.length]; a += p[0] * q[1] - q[0] * p[1]; }
  const H = a > 0 ? [...hu].reverse() : hu, P = [];           // orden que deja las normales hacia fuera
  for (let i = 0; i < H.length; i++) { const p = H[i], q = H[(i + 1) % H.length]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-4) continue; P.push([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y0, p[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); }
  tri(m, panel, P); if (abajo) tapa(m, panel, H, y0, -1); if (arriba) tapa(m, panel, H, y1, 1);
}
function tapa(m, panel, hu, y, s) { const V2 = hu.map(p => new THREE.Vector2(p[0], -p[1])), T = THREE.ShapeUtils.triangulateShape(V2, []), P = []; for (const t of T) { let [a, b, c] = t.map(i => hu[i]); const k = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if ((k < 0 ? 1 : -1) !== s) [b, c] = [c, b]; P.push([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]]); } tri(m, panel, P); }
/** Camino con longitud de arco: devuelve punto y normal exterior (izquierda o derecha según signo). */
class Camino {
  constructor(P, lado = 1) { this.P = P; this.lado = lado; this.s = [0]; for (let i = 1; i < P.length; i++) this.s.push(this.s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.L = this.s.at(-1); }
  en(s, fuera = 0) { let i = 1; while (i < this.P.length - 1 && this.s[i] < s) i++; const a = this.P[i - 1], b = this.P[i], L = this.s[i] - this.s[i - 1], t = (s - this.s[i - 1]) / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, n = [-dz * this.lado, dx * this.lado]; return { p: [a[0] + dx * L * t + n[0] * fuera, a[1] + dz * L * t + n[1] * fuera], n, d: [dx, dz] }; }
  tramo(s0, s1, fuera = 0) { const o = [this.en(s0 + 1e-6, fuera).p]; for (let i = 1; i < this.P.length - 1; i++) if (this.s[i] > s0 + .05 && this.s[i] < s1 - .05) { const a = this.en(this.s[i] - 1e-6).n, b = this.en(this.s[i] + 1e-6).n, k = [a[0] + b[0], a[1] + b[1]], q = 2 / (k[0] ** 2 + k[1] ** 2); o.push([this.P[i][0] + k[0] * q * fuera, this.P[i][1] + k[1] * q * fuera]); } o.push(this.en(s1 - 1e-6, fuera).p); return o; }
  /** Contorno con muescas {s0,s1,f} que siguen la curva. */
  muescas(N) { let s = 0; const o = []; for (const n of [...N].sort((a, b) => a.s0 - b.s0)) { o.push(...this.tramo(s, n.s0)); o.push(...this.tramo(n.s0, n.s1, -n.f)); s = n.s1; } o.push(...this.tramo(s, this.L)); return o; }
}
/** Cinta gruesa que sigue el camino entre s0 y s1: caja curva de fuera=f0 a f1. */
const cinta = (m, panel, cam, s0, s1, f0, f1, y0, y1) => anillo(m, panel, [...cam.tramo(s0, s1, f1), ...cam.tramo(s0, s1, f0).reverse()], y0, y1, true, true);

/** Muro con franjas horizontales y vanos rehundidos. cierre: puntos interiores que cierran la huella. */
function cuerpo(m, cam, cierre, y0, y1, vanos, franja, techo, nivel) {
  const Y = new Set([y0, y1]); vanos.forEach(v => { if (v.y0 < y1 && v.y1 > y0) { Y.add(Math.max(y0, v.y0)); Y.add(Math.min(y1, v.y1)); } });
  for (let y = y0; y < y1; y += .01) { const a = franja(y + .005), b = franja(y - .005); if (a !== b && y > y0) Y.add(+y.toFixed(3)); }
  const L = [...Y].sort((a, b) => a - b).filter((y, i, A) => !i || y - A[i - 1] > .02), forma = i => i < 0 || i >= L.length - 1 ? '' : vanos.filter(v => v.y0 <= L[i] + .01 && v.y1 >= L[i + 1] - .01);
  for (let i = 0; i < L.length - 1; i++) { const F = forma(i), k = f => f === '' ? '' : f.map(v => v.s0).join(); const hu = [...cam.muescas(F), ...cierre]; anillo(m, franja((L[i] + L[i + 1]) / 2), hu, L[i], L[i + 1], i > 0 && k(F) !== k(forma(i - 1)), i < L.length - 2 && k(F) !== k(forma(i + 1))); }
  tapa(m, techo, [...cam.muescas([]), ...cierre], y1, 1);
}
/** Vidrio con parteluces dentro de un vano. */
function ventana(m, cam, v, nivel, cols, filas, marco = 'blanco') {
  const f = -v.f; cinta(m, 'vidrio', cam, v.s0 + .02, v.s1 - .02, f, f + .12, v.y0 + .02, v.y1 - .02);
  const g = nivel ? .07 : .12, e = f + .26;
  for (let i = 0; i <= filas; i++) { const y = v.y0 + (v.y1 - v.y0) * i / filas; cinta(m, marco, cam, v.s0 + .02, v.s1 - .02, f + .05, e, Math.max(v.y0 + .01, y - g), Math.min(v.y1 - .01, y + g)); }
  if (cols > 1 || nivel) for (let i = 0; i <= cols; i++) { const s = v.s0 + (v.s1 - v.s0) * i / cols; cinta(m, marco, cam, Math.max(v.s0 + .01, s - g), Math.min(v.s1 - .01, s + g), f + .06, e + .03, v.y0 + .03, v.y1 - .03); }
}

export function construir(m, nivel) {
  const D = nivel === 1;
  m.en({ ry: GIRO }, () => {            // ejes del edificio: u al este-noreste, v al sur-sureste
    /* ---- huella ---- */
    const S1 = [44.7, 35.4], B = [7.1, 40.2], C = [-29.5, 41.3], arc = [], n = D ? 28 : 12, cu = -29.5, cv = 14.2;
    for (let i = 1; i <= n; i++) { const a = i / n * Math.PI / 2; arc.push([cu - 27.9 * Math.sin(a), cv + 27.1 * Math.cos(a)]); }
    const corte = 23, esq = (() => { const L = Math.hypot(37.6, 4.8); return [S1[0] - 37.6 * corte / L, S1[1] + 4.8 * corte / L]; })();
    /* ---- franjas ---- */
    const baja = y => ((y - PLAZA + 200) % 2) < .75 ? 'piedra' : 'franja', alta = y => ((y - PLAZA + 200) % 1.5) < .72 ? 'franja_oscura' : 'piedra';

    /* ---- 1. cuerpo oriente, 16 m ---- */
    const oriente = new Camino([[20, -43.5], [20, -10.6], [46.2, -10.6], S1, esq], -1), so = oriente.s;  // recorre de norte a sur y dobla al frente
    const VO = [], esteS = v => so[2] + (v + 10.6);          // distancia sobre el muro oriente según v
    for (const [v, a] of [[16.6, 1.9], [5.2, 1.9], [-1.8, .9]]) VO.push({ s0: esteS(v) - a / 2, s1: esteS(v) + a / 2, y0: PLAZA + 7.5, y1: PLAZA + 9.7, f: .45, c: 1, r: 1 });
    VO.push({ s0: so[3] + 9.5, s1: so[3] + 22.1, y0: PLAZA + .4, y1: PLAZA + 10.2, f: .7, c: D ? 6 : 3, r: 4 });
    if (D) for (const y of [6.2, 10.6]) for (let i = 0; i < 5; i++) VO.push({ s0: 3 + i * 3.1, s1: 4 + i * 3.1, y0: PLAZA + y, y1: PLAZA + y + 1, f: .3, c: 1, r: 1 });
    cuerpo(m, oriente, [[21.7, 8], [-10, 8], [-10, -13], [-25.2, -14.8], [-24.3, -43.5]], PLAZA, CUERPO, VO, baja, 'azotea', nivel);
    if (D) juntas(m, oriente, .3, oriente.L - .05, PLAZA, CUERPO, VO);
    VO.forEach(v => ventana(m, oriente, v, v.r === 1 ? 0 : nivel, v.c, v.r, 'blanco'));

    /* ---- 2. cuerpo del vestíbulo, 20 m, con la esquina curva ---- */
    const pon = new Camino([esq, B, C, ...arc, [-57.4, -11.5]], -1), s0B = pon.s[1], sC = pon.s[2], dB = d => s0B + d, VP = [];
    const hueco = { s0: dB(-11.6), s1: dB(32.6), y0: PLAZA + .35, y1: PLAZA + 13.3, f: 1.5 };
    VP.push(hueco);
    const alto = { s0: sC + .3, s1: sC + 4.3, y0: PLAZA + .5, y1: PLAZA + 14.4, f: .6, c: 3, r: 7 }; VP.push(alto);
    for (const [a, b] of [[.4, 3.9], [6.5, 10.1], [13.2, 15.3]]) VP.push({ s0: sC + 6.6, s1: sC + 13.6, y0: PLAZA + a, y1: PLAZA + b, f: .6, c: D ? 5 : 2, r: b - a > 3 ? 2 : 1 });
    VP.push({ s0: sC + 19.5, s1: sC + 21.7, y0: PLAZA + 12.6, y1: PLAZA + 15, f: .6, c: 1, r: 1 });
    VP.push({ s0: sC + 29, s1: sC + 30.6, y0: PLAZA + 12.6, y1: PLAZA + 14.6, f: .6, c: 1, r: 1 });
    cuerpo(m, pon, [[-10, -13], [-10, 8], [21.7, 8]], PLAZA, VESTIBULO, VP, baja, 'azotea', nivel);
    if (D) juntas(m, pon, .05, pon.L - .3, PLAZA, VESTIBULO, VP);
    VP.slice(1).forEach(v => ventana(m, pon, v, nivel, v.c, v.r));
    // vestíbulo: fondo blanco, pilastras y dos hileras de vidrio
    const vit = [[-11, 4.6], [7.4, 14.4], [17.2, 31.8]], fn = -1.5;
    cinta(m, 'blanco', pon, hueco.s0 + .03, hueco.s1 - .03, fn, fn + .1, hueco.y0 + .02, hueco.y1 - .02);
    const ll = [hueco.s0 + .03, ...vit.flatMap(([a, b]) => [dB(a), dB(b)]), hueco.s1 - .03];
    for (let i = 0; i < ll.length; i += 2) if (ll[i + 1] - ll[i] > .1) cinta(m, 'blanco', pon, ll[i], ll[i + 1], fn, -.35, hueco.y0 + .03, hueco.y1 - .03);
    cinta(m, 'blanco', pon, hueco.s0 + .03, hueco.s1 - .03, fn, -.42, PLAZA + 4.75, PLAZA + 6.6);
    for (const [a, b] of vit) { ventana(m, pon, { s0: dB(a), s1: dB(b), y0: PLAZA + 6.65, y1: PLAZA + 13.2, f: 1.36 }, nivel, D ? Math.round((b - a) / 1.7) : Math.round((b - a) / 4), 3); ventana(m, pon, { s0: dB(a), s1: dB(b), y0: PLAZA + .4, y1: PLAZA + 4.7, f: 1.36 }, nivel, D ? Math.round((b - a) / 1.5) : Math.round((b - a) / 3.5), D ? 2 : 1); }
    if (D) for (const [a, b] of vit) { const n = Math.max(1, Math.round((b - a) / 4.5)); for (let i = 0; i < n; i++) { const c = dB(a + (b - a) * (i + .5) / n); for (const q of [-1, 1]) { cinta(m, 'blanco', pon, c + q * 1.02 - .06, c + q * 1.02 + .06, -1.12, -.98, PLAZA + .4, PLAZA + 2.95); cinta(m, 'sombra', pon, c + q * .13 - .025, c + q * .13 + .025, -1.0, -.92, PLAZA + 1.0, PLAZA + 1.75); } cinta(m, 'blanco', pon, c - .03, c + .03, -1.12, -1.0, PLAZA + .4, PLAZA + 2.9); cinta(m, 'blanco', pon, c - 1.08, c + 1.08, -1.12, -.98, PLAZA + 2.9, PLAZA + 3.05); } } // puertas de dos hojas
    // marquesina: losa blanca de borde curvo que se afila en las puntas, sobre mástiles que la atraviesan
    const mq = [], a0 = -13.4, a1 = 34.8, k = D ? 24 : 10; for (let i = 0; i <= k; i++) { const t = i / k; mq.push(pon.en(dB(a0 + (a1 - a0) * t), .6 + 3.6 * Math.sin(Math.PI * t) ** .6).p); }
    const mi = pon.tramo(dB(a0), dB(a1), -.3).reverse(); anillo(m, 'blanco', [...mq, ...mi], PLAZA + 5.45, PLAZA + 5.95, true, true);
    const mq2 = []; for (let i = 0; i <= k; i++) { const t = .04 + .92 * i / k; mq2.push(pon.en(dB(a0 + (a1 - a0) * t), .3 + 2.7 * Math.sin(Math.PI * t) ** .6).p); } anillo(m, 'blanco', [...mq2, ...pon.tramo(dB(a0 + 2), dB(a1 - 2), -.25).reverse()], PLAZA + 5.0, PLAZA + 5.42, true, false);
    for (const d of [29, 23.3, 14.4, 5.2, -5]) { const p = pon.en(dB(d), 2.6).p; m.cil('blanco', p[0], PLAZA, p[1], .26, .26, 8.7, D ? 14 : 8); if (D) m.cil('blanco', p[0], PLAZA + 8.7, p[1], .26, .05, .5, 14); }

    /* ---- 3. caja de la sala ---- */
    const sala = [[-20, -5.6], [17, -5.6], [17, 32], [-20, 32]], tramos = (f, a, b) => { const o = [a]; for (let y = Math.ceil(a * 100) / 100 + .01; y < b; y += .01) if (f(y + .005) !== f(y - .005)) o.push(+y.toFixed(3)); o.push(b); return o.filter((y, i) => !i || y - o[i - 1] > .03); };
    const TS = tramos(alta, CUERPO, SALA); for (let i = 0; i < TS.length - 1; i++) { const p = alta((TS[i] + TS[i + 1]) / 2), e = p === 'piedra' ? .06 : 0; anillo(m, p, [[-20 - e, -5.6], [17 + e, -5.6], [17 + e, 32 + e], [-20 - e, 32 + e]], TS[i], TS[i + 1], e > 0, e > 0); }
    tapa(m, 'azotea', sala, SALA - .45, 1); anillo(m, 'piedra', [[-20.1, -5.6], [17.1, -5.6], [17.1, 32.1], [-20.1, 32.1]], SALA - .4, SALA - .001, true, false);
    // pretil con cara interior
    for (const [x, z, a, f] of [[-19.85, 13.2, .4, 37.6], [16.85, 13.2, .4, 37.6], [-1.5, 31.85, 37.2, .4]]) m.caja('piedra', x, SALA - .44, z, a, .45, f);
    m.caja('techo_curvo', -1.5, SALA - .44, 26.4, 36.2, .5, 10.4);     // tramo claro del techo, al sur
    m.caja('sombra', -1.5, CUERPO, -5.55, 36.6, SALA - CUERPO - .5, .5);  // junta remetida entre sala y torre

    /* ---- 4. torre escénica con techo curvo que sube al norte ---- */
    const vS = -6, vN = -25, uO = -21, uE = 16.6, yS = PLAZA + 28, yN = TORRE - .35, ang = 1.2, K = D ? 20 : 8;
    const curva = t => yS + (yN - yS) * Math.sin(ang * t) / Math.sin(ang), inv = y => y <= yS ? 0 : Math.asin(Math.min(1, (y - yS) / (yN - yS) * Math.sin(ang))) / ang, vt = t => vS + (vN - vS) * t;
    const TT = tramos(alta, CUERPO, yN);
    for (let i = 0; i < TT.length - 1; i++) {
      const a = TT[i], b = TT[i + 1], p = alta((a + b) / 2), e = p === 'piedra' ? .06 : 0, ta = inv(a), tb = b >= yN - 1e-6 ? 1 : inv(b), top = [];
      for (let j = 0; j <= K; j++) { const t = j / K; if (t > ta + .01 && t < tb - .01) top.push([vt(t), curva(t)]); }
      const perfil = [[vN - e, a], [vt(ta) + (ta === 0 ? e : 0), a], ...(tb > 0 && ta === 0 && b > yS ? [[vS + e, yS]] : []), ...top, [vt(tb) + (tb === 0 ? e : 0), b], ...(tb < 1 ? [[vN - e, b]] : [])];
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(perfil.map(q => new THREE.Vector2(...q))), { depth: uE - uO + 2 * e, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(uE + e, 0, 0); m.add(g, p, 20);
    }
    { // cubierta: lámina curva de 35 cm con alero
      const al = .45; const pt = []; for (let j = 0; j <= K; j++) { const t = j / K; pt.push([vt(t), curva(t) + .04]); } pt[0] = [vS + al, curva(0) - .12]; pt.push([vN - al, yN + .04]);
      const up = pt.map(([v, y]) => [v, y + .31]); const g = new THREE.ExtrudeGeometry(new THREE.Shape([...pt, ...up.reverse()].map(([v, y]) => new THREE.Vector2(v, y))), { depth: uE - uO + 2 * al, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(uE + al, 0, 0); m.add(g, 'techo_curvo', 25);
      if (D) for (let i = 1; i < 12; i++) { const u = uO + (uE - uO) * i / 12; for (let j = 0; j < K; j++) { const [v0, y0] = [vt(j / K), curva(j / K) + .36], [v1, y1] = [vt((j + 1) / K), curva((j + 1) / K) + .36]; if (y1 < yN + .3) m.barra('azotea', [u, y0, v0], [u, y1, v1], .05, 4); } }
    }

    /* ---- pretiles y equipos ---- */
    const pret = (cam, a, b, y) => cinta(m, 'piedra', cam, a, b, -.4, .05, y - .02, y + .55);
    pret(oriente, .1, oriente.L - .1, CUERPO); pret(pon, .1, pon.L - .1, VESTIBULO);
    m.caja('piedra', 21.48, CUERPO - .02, 23.1, .4, VESTIBULO - CUERPO + .52, 30);
    for (const [u, v, a, h, f, y] of [[30, 5, 4, .9, 1.6, CUERPO], [24, -14, 2.4, 1.3, 2, CUERPO], [2, -34, 5, 1.6, 3, CUERPO], [-14, -36, 3, 1.4, 3, CUERPO], [19, 18, 1.8, .8, 4, VESTIBULO], [-40, 14, 4, 1.2, 3, VESTIBULO], [-34, 24, 3, 1, 3, VESTIBULO], [6, 12, 2, 1.2, 2, SALA - .45]]) if (D || a > 2.9) m.caja('blanco', u, y, v, a, h, f);

    if (D) for (const u of [2.5, 5.6]) { m.cil('sombra', u, SALA - .45, 22, 1, 1, 1.5, 12); m.cil('sombra', u, SALA + 1.05, 22, 1, .25, .3, 12); } // tinacos junto al techo claro (foto 02)

    /* ---- pabellón suroeste con pérgola curva ---- */
    m.en({ x: -53.2, y: PLAZA, z: 27.5, ry: -49 * Math.PI / 180 }, () => {   // eje local -x: hacia el suroeste
      const base = new Camino([[4, 5], [-9, 5], ...Array.from({ length: D ? 9 : 5 }, (_, i, A) => { const a = i / 4 * (D ? .5 : 1) * Math.PI / 2; return [-9 - 2.6 * Math.sin(2 * a), 5 - 10 * (i / (D ? 8 : 4))]; }), [4, -5]], -1);
      const ban = { s0: 1, s1: base.L - 1, y0: 3.2, y1: 4.7, f: .35 };
      cuerpo(m, base, [], 0, 5.4, [ban], y => (y % 1.8) < .8 ? 'piedra' : 'franja', 'azotea', nivel); ventana(m, base, ban, nivel, D ? 16 : 6, 1);
      cinta(m, 'blanco', base, 0, base.L, .02, .28, 5.05, 5.42);
      const per = base; cinta(m, 'blanco', per, 2, per.L - .5, 2.4, 2.65, 5.95, 6.2); if (D) cinta(m, 'blanco', per, 2, per.L - .5, 1.3, 1.42, 5.98, 6.14);
      const N = D ? 14 : 7; for (let i = 0; i < N; i++) { const s = 2.2 + (per.L - 3) * i / (N - 1), a = per.en(s, -.1).p, b = per.en(s, 2.6).p; m.barra('blanco', [a[0], 5.5, a[1]], [b[0], 6.05, b[1]], D ? .07 : .1, D ? 6 : 4); }
      if (D) for (const s of [6.5, 13, 20, 27]) if (s < per.L) { const c = per.en(s, 1.9).p; for (const [d, f] of [[-1.5, 2.5], [1.5, 2.5], [0, .1]]) { const q = per.en(Math.min(per.L - .1, Math.max(.1, s + d)), f).p; m.barra('blanco', [c[0], 5.2, c[1]], [q[0], 6.02, q[1]], .06, 5); } } // cartelas de cada mástil
      for (const s of [6.5, 13, 20, 27]) if (s < per.L) { const p = per.en(s, 1.9).p; m.cil('blanco', p[0], 0, p[1], .2, .2, 8, D ? 12 : 7); m.cil('blanco', p[0], 8, p[1], .2, .02, .6, D ? 12 : 7); }
    });

    /* ---- plataforma y explanada ---- */
    const ped = []; for (let i = 0; i <= (D ? 16 : 8); i++) { const t = i / (D ? 16 : 8), a = t * 1.9; ped.push([45.5 + 12 * Math.sin(a * .83), 33.5 - 25 * t]); }
    const plat = [[-66, 64], [48, 64], [48, 36], [45.5, 33.5], ...ped.slice(1), [57, 8.5], [49.5, 8.5], [49.5, -45.3], [-24.3, -45.3], [-25.2, -14.8], [-59, -12.5], [-66, 0]];
    anillo(m, 'blanco', plat, 0, PLAZA - .12, false, false); tapa(m, 'piso', plat, 0, -1);
    anillo(m, 'piedra', plat, PLAZA - .12, PLAZA, false, true);
    // damero: losetas grises de 5 m sobre fondo claro
    const q = 5, alt = .05; for (let i = 0; i < 22; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) m.caja('piso', -61 + i * q + .0, PLAZA - .01, 46.8 + j * q - .0, q - .5, alt, q - .5);
    // escalinata oriente, tres tramos de 8 peldaños
    const np = 24, hp = PLAZA / np, ancho = 19, vc = 47.5; let u = 48; for (let i = 0; i < np - 1; i++) { const h = PLAZA - hp * (i + 1), f = (i % 8 === 7) ? 1.5 : .32; m.caja(i % 8 < 1 ? 'piedra' : 'piso', u + f / 2, 0, vc, f, h, ancho); u += f; }
    for (const v of [vc - ancho / 2 - .02, vc + ancho / 2 + .52]) m.en({ z: v }, () => m.placa('blanco', [[48, 0], [u + .4, 0], [u + .4, .9], [48, PLAZA + .9]], .5));
    // pretil de la explanada y del patio
    if (D) for (const c of [[[-66, 0], [-66, 64], [48, 64], [48, 57.6]]]) barandal(m, 'blanco', c, () => PLAZA, { barras: [1.05, .86, .67, .48, .29], paso: 2.4, r: .04, rp: .045 });
    if (!D) for (const [a, b] of [[[-66, 64], [48, 64]], [[48, 64], [48, 57.6]], [[-66, 0], [-66, 64]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.round(L / (D ? 2 : 6)); m.barra('blanco', [a[0], PLAZA + 1, a[1]], [b[0], PLAZA + 1, b[1]], .05, D ? 6 : 4); if (D) m.barra('blanco', [a[0], PLAZA + .55, a[1]], [b[0], PLAZA + .55, b[1]], .025, 4); for (let i = 0; i <= N; i++) { const t = i / N; m.caja('blanco', a[0] + (b[0] - a[0]) * t, PLAZA, a[1] + (b[1] - a[1]) * t, .08, 1, .08); } }
    m.caja('blanco', 49.3, PLAZA - .02, -18.4, .4, 1.1, 53.4); m.caja('blanco', 34.6, PLAZA - .02, -45.1, 29.4, 1.1, .4);
    // postes de la explanada
    for (let i = 0; i < 8; i++) m.cil('blanco', -52 + i * 13, PLAZA, 63, .09, .06, 5.2, D ? 8 : 5);
    if (D) entorno(m, u);
    // acceso vehicular bajo el patio
    m.caja('sombra', 49.47, .02, -1.2, .16, 3.2, 15); m.caja('piedra', 49.6, 3.3, -1.2, .6, .5, 16.4); for (const v of [-6.4, -1.2, 4]) m.caja('blanco', 49.65, 0, v, .5, 3.3, .6);

    /* ---- celosía oriente: marcos blancos inclinados sobre el pedestal curvo ---- */
    const cel = new Camino([[45.5, 33.5], ...ped.slice(1)], 1), NP = 8; for (let i = 0; i < NP; i++) { const s = 3.2 + (cel.L - 5) * i / (NP - 1), c = cel.en(s, -1.6), cen = [c.p[0], c.p[1]], ang2 = Math.atan2(c.n[0], c.n[1]);
      m.en({ x: cen[0], y: PLAZA, z: cen[1], ry: ang2 }, () => m.en({ rx: -.16 }, () => { for (const x of [-1.15, 1.15]) m.caja('blanco', x, .02, 0, .3, 6.4, .3); m.caja('blanco', 0, 6.12, 0, 2, .3, .3); m.caja('blanco', 0, .02, 0, 2, .3, .3); m.caja('piedra', 0, .32, 0, 1.1, 5.8, .1); if (D) for (const x of [-.72, .72]) m.caja('vidrio', x, .32, 0, .22, 5.8, .06); })); }
    if (D) { const L = cel.L; cinta(m, 'blanco', cel, .3, L - .2, -.5, -.2, PLAZA, PLAZA + .45); }

    /* ---- patio de servicio: escalones y muros de borde ---- */
    if (D) for (let i = 0; i < 6; i++) m.caja('piso', 34.6, PLAZA, -44.6 + i * .45, 26, .17 * (6 - i), .45);
    m.caja('sombra', 19.95 + .06, PLAZA + .02, -20, .2, 5.2, 3.5); m.caja('blanco', 20.1, PLAZA + 5.25, -20, .7, .3, 4.3); // portón de escenografía, 3.50 x 5.20 m (ficha SIC del teatro)
    if (D) cortina(m, 'blanco', plat, () => .02, () => -1.4, 60);
  });
  fondo(m, D ? FONDO : 0); limpia(m);
}
/** Luminarias, pasamanos, jardineras, bocas del estacionamiento y anexo del patio: solo en el nivel cercano. */
function entorno(m, pie) {
  const lum = (x, z) => { m.cil('luz', x, PLAZA + 5.2, z, .13, .16, .34, 8); m.cil('blanco', x, PLAZA + 5.54, z, .2, .08, .08, 8); m.cil('blanco', x, PLAZA, z, .17, .13, .3, 8); };
  for (let i = 0; i < 8; i++) lum(-52 + i * 13, 63); for (const z of [50, 36, 22]) { m.cil('blanco', -65, PLAZA, z, .09, .06, 5.2, 8); lum(-65, z); }
  for (const [x, z] of [[-27, 44.2], [-12, 45.6], [10.6, 44.6]]) bolardo(m, 'blanco', x, PLAZA, z, .16, .95);
  // pasamanos de la escalinata y jardineras a los lados
  for (const z of [44.3, 50.7]) { vara(m, 'blanco', [48, PLAZA + .9, z], [pie + .3, .95, z], .035, 6); vara(m, 'blanco', [48, PLAZA + .5, z], [pie + .3, .55, z], .02, 4); for (let k = 0; k <= 6; k++) { const t = k / 6, x = 48 + (pie + .3 - 48) * t, y = PLAZA * (1 - t); vara(m, 'blanco', [x, y - .1, z], [x, y + .9 + .05 * t, z], .03, 4); } }
  m.prisma('blanco', [[48.6, 33.4], [54, 33.2], [55, 37.3], [48.6, 37.3]], -1.2, 1.75); m.prisma('blanco', [[48.6, 57.7], [55, 57.7], [55, 61.8], [48.6, 61.8]], -1.2, 1.75);
  for (const [x, z, r, h, g] of [[49.9, 35.4, 1.5, 2.3, 0], [51.6, 35.9, 1.6, 1.9, 1], [53.2, 35.2, 1.3, 1.5, 2], [50.6, 34.3, 1.2, 2.6, 3], [50.4, 59.8, 1.5, 1.6, .5], [52.4, 59.6, 1.7, 1.4, 1.7], [53.9, 60, 1, 1.1, 2.4]]) mata(m, 'follaje', x, .5, z, r, h, g);
  // bocas del estacionamiento en el paramento sur (foto 01)
  for (const [x, w] of [[-57, 5.6], [24, 8]]) { m.caja('sombra', x, .05, 64, w, 2.7, .12); m.caja('blanco', x, 2.75, 64.05, w + .9, .35, .5); for (const q of [-1, 1]) m.caja('blanco', x + q * (w / 2 + .22), -1.2, 64.05, .45, 3.95, .5); }
  // anexo bajo al norte del patio, con dos portones grises (fotos 01 y 02)
  const y1 = PLAZA + 4.6; m.caja('piedra', 36, -1.4, -49.7, 25, y1 + 1.4, 8.6); m.caja('blanco', 36, y1, -49.7, 25.3, .3, 8.9); m.caja('azotea', 36, y1 + .3, -49.7, 24.4, .04, 8); for (const x of [30.5, 41]) { m.caja('sombra', x, PLAZA + .05, -45.36, 4.5, 3.75, .06); m.caja('junta', x, PLAZA + .05, -45.32, 4.3, 3.6, .06); for (let k = 1; k < 6; k++) m.caja('azotea', x, PLAZA + .05 + k * .6, -45.28, 4.3, .035, .04); }
  for (const x of [26, 46]) m.caja('sombra', x, PLAZA + .05, -45.36, 1.1, 2.3, .08);
}
