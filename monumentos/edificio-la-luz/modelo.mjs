// Edificio de la Luz (Compañía Eléctrica de Luz, Fuerza y Tracción), Plaza de la Libertad, Tampico.
// La fachada se modela "desenrollada" en (s a la derecha, y arriba, d hacia afuera) y luego se curva sobre el arco real.
import { THREE, Modelo, vano } from '../kit.mjs';

export const paneles = {
  piedra: { color: '#D6AE74', rugosidad: .9 },
  sillar: { color: '#DDB981', rugosidad: .88 },
  moldura: { color: '#CBA068', rugosidad: .85 },
  vidrio: { color: '#4F6C67', rugosidad: .18, metal: .15 },
  carpinteria: { color: '#24443A', rugosidad: .6, metal: .2 },
  hierro: { color: '#26292A', rugosidad: .55, metal: .5 },
  portico: { color: '#8A673F', rugosidad: .95 },
  azotea: { color: '#B3A596', rugosidad: .95 },
};
export const ficha = {
  name: 'Edificio de la Luz', center: [-97.857020, 22.212721], height_m: 25, author: 'Tampico 3D',
  height_source: 'https://www.milenio.com/politica/comunidad/edificio-luz-tampico-103-anos-historia',
  extra: { altura_tipo: 'estimada', incluye: 'De banqueta a la coronación del pretil curvo. Sin la antena de la azotea. Altura propia medida sobre foto con el ancho de los ejes de la huella; la liga documenta el edificio, no la medida.' },
};

// ---------- piezas de fachada (también las usan palacio-municipal y estacion-ferrocarril) ----------
/** Modo ligero (lod0): barras planas y sillares sin cantos. */
export const modo = { ligero: false };
const v2 = p => new THREE.Vector2(...p);
/** Placa sin cara trasera ni cantos exteriores: solo frente y mochetas de los huecos. */
export function muro(m, panel, forma, esp, huecos = [], curvas = 8, cantos = false) {
  const s = forma instanceof THREE.Shape ? forma : new THREE.Shape(forma.map(v2)); huecos.forEach(h => s.holes.push(h));
  const b = new THREE.Box2().setFromPoints(s.getPoints(4)); let g = new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false, curveSegments: curvas }); if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position.array, o = [], ig = (a, i, v) => Math.abs(p[i + a] - v) < 1e-4 && Math.abs(p[i + 3 + a] - v) < 1e-4 && Math.abs(p[i + 6 + a] - v) < 1e-4;
  for (let i = 0; i < p.length; i += 9) { if (ig(2, i, 0)) continue; if (cantos === 'frente' && !ig(2, i, esp)) continue; if (!cantos && (ig(0, i, b.min.x) || ig(0, i, b.max.x) || ig(1, i, b.min.y) || ig(1, i, b.max.y))) continue; for (let k = 0; k < 9; k++) o.push(p[i + k]); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); q.translate(0, 0, -esp); return m.add(q, panel);
}
/** Contorno rectangular con arcos abiertos hasta abajo: arcos = [[centro, radio, y de arranque], ...] */
export function conArcos(x0, x1, y0, y1, arcos) { const s = new THREE.Shape(); s.moveTo(x0, y0); for (const [c, r, ys] of arcos) { s.lineTo(c - r, y0); s.lineTo(c - r, ys); s.absarc(c, ys, r, Math.PI, 0, true); s.lineTo(c + r, y0); } s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0); return s; }
/** Cara frontal sencilla. */
export const cara = (m, panel, x, y, z, w, h) => { const g = new THREE.PlaneGeometry(w, h); g.translate(x, y + h / 2, z); return m.add(g, panel); };
/** Barra prismática vertical u horizontal sin tapas (4 caras). */
export function barrote(m, panel, x, y, z, w, h, d = w, horiz = false) { const a = w / 2, b = d / 2, P = [], q = (A, B, C, D) => P.push(...A, ...B, ...C, ...A, ...C, ...D), E = [[-a, b], [a, b], [a, -b], [-a, -b]];
  for (let i = 0; i < 4; i++) { if (modo.ligero && (panel === 'carpinteria' ? i !== 0 : i % 2)) continue; const [p, r] = [E[i], E[(i + 1) % 4]]; if (horiz) q([x - h / 2, y + p[0], z + p[1]], [x - h / 2, y + r[0], z + r[1]], [x + h / 2, y + r[0], z + r[1]], [x + h / 2, y + p[0], z + p[1]].map(v => v)); else q([x + p[0], y, z + p[1]], [x + r[0], y, z + r[1]], [x + r[0], y + h, z + r[1]], [x + p[0], y + h, z + p[1]]); }
  if (horiz) for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) [P[i + 3 + k], P[i + 6 + k]] = [P[i + 6 + k], P[i + 3 + k]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return m.add(g, panel); }
export const riel = (m, panel, x, y, z, largo, alto, fondo = alto) => barrote(m, panel, x, y, z, alto, largo, fondo, true);
/** Moldura corrida: perfil [[d, y], ...] (de abajo hacia arriba por fuera) de s0 a s1 en n tramos; t0, t1 = tangente del inglete en cada punta. */
export function moldura(m, panel, pf, s0, s1, n = 1, t0 = 0, t1 = 0, tapas = false) {
  const P = [], s = (i, d) => i === 0 ? s0 - d * t0 : i === n ? s1 + d * t1 : s0 + (s1 - s0) * i / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < pf.length - 1; k++) { const [a, b] = [pf[k], pf[k + 1]], A = [s(i, a[0]), a[1], a[0]], B = [s(i + 1, a[0]), a[1], a[0]], C = [s(i + 1, b[0]), b[1], b[0]], D = [s(i, b[0]), b[1], b[0]]; P.push(...A, ...B, ...C, ...A, ...C, ...D); }
  if (tapas) { const c = pf.map(v2), T = THREE.ShapeUtils.triangulateShape(THREE.ShapeUtils.isClockWise(c) ? c.slice().reverse() : c, []), cc = THREE.ShapeUtils.isClockWise(c) ? c.slice().reverse() : c; for (const t of T) { for (const j of t) P.push(s(n, cc[j].x), cc[j].y, cc[j].x); for (const j of t.slice().reverse()) P.push(s(0, cc[j].x), cc[j].y, cc[j].x); } 
    const L = T.length * 18; for (let i = P.length - L; i < P.length; i += 9) for (let k = 0; k < 3; k++) [P[i + 3 + k], P[i + 6 + k]] = [P[i + 6 + k], P[i + 3 + k]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return m.add(g, panel);
}
/** Almohadillado: hiladas horizontales y dovelas quebradas alrededor de un arco centrado en x=0. */
export function almohadillado(m, panel, { w, r, yb = 0, y0, ys, y1, alto = .5, K = 5, sal = .05, j = .05, clave = 8, llave = false }) {
  const bor = modo.ligero ? 'frente' : true;
  const X = w / 2, n = Math.max(1, Math.round((ys - y0) / alto)), hh = (ys - y0) / n;
  for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const a = y0 + i * hh + j / 2, b = y0 + (i + 1) * hh - j / 2, lo = b > yb ? r : 0; const x0 = q < 0 ? -X : lo, x1 = q < 0 ? -lo : X; m.en({ z: sal }, () => muro(m, panel, [[x0, a], [x1, a], [x1, b], [x0, b]], sal, [], 1, bor)); }
  const am = (90 - clave) * Math.PI / 180, A = k => am * k / K, H = k => ys + (y1 - ys) * k / K, dj = j / 2 / r, P = (a, h) => [-(h - ys) / Math.tan(a), h];
  if (llave) { const a = am + dj, t = (y1 - j / 2 - ys) / Math.tan(a), q = r * Math.cos(a), h = ys + r * Math.sin(a); m.en({ z: sal }, () => muro(m, panel, [[-q, h], [0, ys + r], [q, h], [t, y1 - j / 2], [-t, y1 - j / 2]], sal, [], 1, bor)); }
  for (let k = 0; k < K; k++) { const a = A(k) + (k ? dj : j / 2 / r), b = A(k + 1) - dj, h0 = H(k) + j / 2, h1 = H(k + 1) - j / 2, f = t => [-r * Math.cos(t), ys + r * Math.sin(t)], L = [];
    if (k) L.push(P(a, h0)); L.push(f(a), f((a + b) / 2), f(b), P(b, h1), [-X, h1], [-X, h0]); if (L.some(p => p[0] < -X - 1e-6)) continue;
    m.en({ z: sal }, () => { muro(m, panel, L.slice().reverse(), sal, [], 1, bor); muro(m, panel, L.map(p => [-p[0], p[1]]), sal, [], 1, bor); }); }
}
/** Pasa la geometría de un sub-modelo plano a su lugar real con (s,y,d) -> { p, t, n } */
export function pega(m, f, mapa) {
  for (const k in f.geo) for (const g of f.geo[k]) { const p = g.attributes.position.array, q = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { const { x, z, tx, tz, nx, nz } = mapa(p[i], p[i + 2]), a = q[i], c = q[i + 2]; p[i] = x; p[i + 2] = z; q[i] = a * tx + c * nx; q[i + 2] = a * tz + c * nz; }
    (m.geo[k] ||= []).push(g); }
  f.geo = {};
}
/** Quita triángulos sin área, que dejarían normales nulas. */
export function limpia(m) { for (const k in m.geo) m.geo[k] = m.geo[k].map(g => { const p = g.attributes.position.array, q = g.attributes.normal.array, P = [], N = []; for (let i = 0; i < p.length; i += 9) { const a = p[i + 3] - p[i], b = p[i + 4] - p[i + 1], c = p[i + 5] - p[i + 2], d = p[i + 6] - p[i], e = p[i + 7] - p[i + 1], f = p[i + 8] - p[i + 2]; if (Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d) < 1e-6) continue; for (let j = i; j < i + 9; j++) { P.push(p[j]); N.push(q[j]); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o; }); }
/** Mapa recto desde P con el exterior en n (rumbo unitario [x,z]). */
export const recto = ([px, pz], [nx, nz]) => (s, d) => ({ x: px + s * nz + d * nx, z: pz - s * nx + d * nz, tx: nz, tz: -nx, nx, nz });

/** Bloque adosado: frente en z, sin cara trasera (y sin tapa en modo ligero). */
export function bloque(m, panel, x, y, z, w, h, d, tapa = !modo.ligero) { const a = w / 2, F = [[x - a, y, z], [x + a, y, z], [x + a, y + h, z], [x - a, y + h, z]], B = F.map(p => [p[0], p[1], z - d]), P = [], q = (A, B, C, D) => P.push(...A, ...B, ...C, ...A, ...C, ...D); q(...F); q(B[0], B[1], F[1], F[0]); q(F[1], B[1], B[2], F[2]); q(B[0], F[0], F[3], B[3]); if (tapa) q(F[3], F[2], B[2], B[3]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return m.add(g, panel); }

// ---------- medidas ----------
const E = [24.0, -8.1], W = [-25.8, 4.8], SE = [9.7, 20.6]; // esquinas de la huella OSM
const uni = ([x, z]) => { const l = Math.hypot(x, z); return [x / l, z / l]; }, resta = (a, b) => [a[0] - b[0], a[1] - b[1]], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Planta de la curva: tramo recto + arco + tramo recto, simétrica respecto a la cuerda E-W. Los extremos rectos y el giro total de 88.5°
// salen de los lados de la huella OSM y de la vista satelital; radio y tramos se despejan con la cuerda (51.4 m) y la flecha (14.5 m).
const cuerda = dist(E, W), flecha = 14.5, h0 = 44.25 * Math.PI / 180, R = (cuerda / 2 * Math.tan(h0) - flecha) / (Math.sin(h0) * Math.tan(h0) - 1 + Math.cos(h0)), LR = (cuerda / 2 - R * Math.sin(h0)) / Math.cos(h0);
const eje0 = Math.atan2(W[1] - E[1], -(W[0] - E[0])) * -1, aE = eje0 + h0, aW = eje0 - h0, LA = 2 * h0 * R, LC = LA + 2 * LR, nv = a => [Math.sin(a), -Math.cos(a)], nE = nv(aE), nW = nv(aW);
const P1 = [E[0] + LR * nE[1], E[1] - LR * nE[0]], C = [P1[0] - R * nE[0], P1[1] - R * nE[1]];
const curva = (s, d) => { const q = Math.min(LA, Math.max(0, s - LR)), [nx, nz] = nv(aE - q / R), tx = nz, tz = -nx, e = s - LR - q; return { x: C[0] + (R + d) * nx + e * tx, z: C[1] + (R + d) * nz + e * tz, tx, tz, nx, nz }; };
const nOr = uni([-(E[1] - SE[1]), E[0] - SE[0]].map(v => v)), nSu = uni([W[1] - SE[1], SE[0] - W[0]]);
const giro = (a, b) => Math.tan(Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1])) / 2);
const Y = { imp: 7, v: [[7.3, 3.4], [11.75, 3.15], [15.9, 2.9]], bal: 19.65, tri: 19.8, triH: 2.05, muro: 22.3, corn: 23.5, azo: 23.3, top: 25 };

function ventana(f, D, x, y, w, h, { baranda = true, repisa = true } = {}) {
  const z = -.34; cara(f, 'vidrio', x, y, z, w, h); const t = .07;
  for (const q of [-1, 1]) barrote(f, 'carpinteria', x + q * (w / 2 - t / 2), y, z + .05, t, h, .08);
  riel(f, 'carpinteria', x, y + h - t / 2, z + .05, w, t, .08); riel(f, 'carpinteria', x, y + h * .8, z + .05, w, .09, .09); barrote(f, 'carpinteria', x, y, z + .05, .08, h * .8, .09);
  if (D) { for (const q of [-.25, .25]) barrote(f, 'carpinteria', x + q * w, y, z + .035, .035, h, .05); for (const q of [.32, .48, .64]) riel(f, 'carpinteria', x, y + h * q, z + .035, w, .035, .05); }
  if (baranda) { const a = .82, n = D ? 10 : 3; riel(f, 'hierro', x, y + a, -.1, w, .05); riel(f, 'hierro', x, y + .1, -.1, w, .04); for (let i = 0; i < n; i++) barrote(f, 'hierro', x + w * ((i + .5) / n - .5), y + .1, -.1, .025, a - .1); }
  if (repisa) bloque(f, 'moldura', x, y - .16, .14, w + .5, .16, .22, true);
}
function balconcito(f, D, x, y) { // balcón de piedra con ménsulas del cuerpo de esquina
  f.caja('moldura', x, y - .28, .45, 2.9, .28, .9); f.caja('moldura', x, y - .4, .38, 2.6, .12, .74);
  for (const q of [-.95, 0, .95]) { f.caja('moldura', x + q, y - .85, .28, .28, .45, .52); f.caja('moldura', x + q, y - 1.15, .15, .24, .3, .28); }
  for (const q of [-1, 1]) f.caja('piedra', x + q * 1.3, y, .72, .24, .85, .3);
  f.caja('piedra', x, y, .8, 2.4, .28, .14); riel(f, 'hierro', x, y + .82, .8, 2.4, .05); const n = D ? 16 : 7; for (let i = 0; i < n; i++) barrote(f, 'hierro', x + 2.3 * ((i + .5) / n - .5), y + .28, .8, .025, .54);
  for (const q of [-1, 1]) f.barra('hierro', [x + q * 1.3, y + .82, .8], [x + q * 1.3, y + .82, 0], .025, 4);
}
/** Un eje de fachada de ancho w centrado en x=0. */
function eje(f, D, w, o = {}) {
  const X = w / 2, r = o.r ?? 1.5, ys = 5.8 - r, cs = D ? 14 : 8;
  if (o.arco !== false) {
    muro(f, 'moldura', conArcos(-X, X, 0, Y.imp, [[0, r, ys]]), .75, [], cs);
    if (D) almohadillado(f, 'sillar', { w, r, y0: .55, ys, y1: Y.imp - .2, alto: .47 }); else almohadillado(f, 'sillar', { w, r, y0: .55, ys, y1: Y.imp - .2, alto: .95, K: 3, j: .07 });
    for (const q of [-1, 1]) { const a = X - r; bloque(f, 'sillar', q * (r + a / 2), 0, .12, a, .55, .12, true); }
    f.caja('moldura', 0, 5.72, .12, .44, 1.05, .3); f.caja('sillar', 0, 6.05, .3, .3, .45, .1); // clave tallada
  } else muro(f, 'piedra', [[-X, 0], [X, 0], [X, Y.imp], [-X, Y.imp]], .75, o.puertas || []);
  if (o.portico) {
    const z = -3.4, a = r * 2 - .3; const rc = o.recorte || 0; cara(f, 'portico', -rc / 2, 0, z, w - rc, 6.6); cara(f, 'vidrio', 0, .15, z + .08, a, 5.1);
    for (const x of [-a / 2, -a / 6, a / 6, a / 2]) barrote(f, 'carpinteria', x, .15, z + .14, .1, 5.1); for (const y of [.3, 2.9, 5.2]) riel(f, 'carpinteria', 0, y, z + .14, a, .12);
    const pl = (y, up) => { const g = new THREE.PlaneGeometry(w - rc, 3.4 - .7); g.rotateX(up ? -Math.PI / 2 : Math.PI / 2); g.translate(-rc / 2, y, -(3.4 + .7) / 2); f.add(g, up ? 'azotea' : 'portico'); }; pl(.12, true); pl(6.55, false);
    f.caja('azotea', 0, 0, -.38, r * 2, .12, .76);
    if (o.puerta) { // portón verde con montante y placa de piedra
      const z2 = -.42; cara(f, 'vidrio', 0, 1.1, z2 - .06, r * 2, 2.9); f.caja('carpinteria', 0, .12, z2, r * 2, 1.05, .1); for (const x of [-r + .06, -.75, 0, .75, r - .06]) barrote(f, 'carpinteria', x, .12, z2, .12, x && Math.abs(x) < 1 ? 5.3 : ys, .12);
      riel(f, 'carpinteria', 0, 3.95, z2, r * 2, .16); riel(f, 'carpinteria', 0, ys, z2, r * 2, .1); if (D) for (let i = 0; i < 17; i++) barrote(f, 'carpinteria', -r + (i + .5) * r * 2 / 17, 1.1, z2, .03, 2.9);
      const e = new THREE.Shape(); e.moveTo(-.36, 5.35); e.lineTo(-.2, 5.5); e.lineTo(0, 5.42); e.lineTo(.2, 5.5); e.lineTo(.36, 5.35); e.quadraticCurveTo(.42, 4.75, 0, 4.3); e.quadraticCurveTo(-.42, 4.75, -.36, 5.35); f.en({ z: z2 + .2 }, () => f.placa('sillar', e, .12, [], D ? 6 : 3));
    } else { const n = D ? 18 : 7; riel(f, 'hierro', 0, 2.75, -.42, r * 2, .05); riel(f, 'hierro', 0, .3, -.42, r * 2, .05); riel(f, 'hierro', 0, 1.5, -.42, r * 2, .04); for (let i = 0; i < n; i++) barrote(f, 'hierro', -r + (i + .5) * r * 2 / n, .12, -.42, D ? .03 : .04, 2.85); }
  } else if (o.arco !== false) { const z = -.6, a = r * 2; cara(f, 'vidrio', 0, 0, z, a, 5.8); for (const x of [-a / 6, a / 6]) barrote(f, 'carpinteria', x, 0, z + .06, .1, 5.7); for (const y of [.9, 3, ys]) riel(f, 'carpinteria', 0, y, z + .06, a, .12); f.caja('carpinteria', 0, 0, z + .05, a, .9, .08); if (D) for (let i = 0; i < 16; i++) barrote(f, 'hierro', -r + (i + .5) * a / 16, .9, z + .22, .03, 2.1); }
  // pisos 2, 3 y 4 y ventanas triples
  const wv = o.wv ?? 1.55, H = Y.v.map(([y, h]) => vano(0, y, wv, h)), T = [-1.17, 0, 1.17].map(x => vano(x, Y.tri, .84, Y.triH));
  muro(f, 'piedra', [[-X, Y.imp], [X, Y.imp], [X, Y.muro], [-X, Y.muro]], .4, [...H, ...T]);
  Y.v.forEach(([y, h], i) => { ventana(f, D, 0, y, wv, h, { baranda: !(o.esquina && i === 1), repisa: !(o.esquina && i === 1) && i > 0 }); });
  for (const x of [-1.17, 0, 1.17]) { cara(f, 'vidrio', x, Y.tri, -.32, .84, Y.triH); for (const q of [-.39, 0, .39]) barrote(f, 'carpinteria', x + q, Y.tri, -.27, q ? .06 : .05, Y.triH); riel(f, 'carpinteria', x, Y.tri + Y.triH - .03, -.27, .84, .06); riel(f, 'carpinteria', x, Y.tri + Y.triH * .74, -.27, .84, .07); if (D) for (const q of [.3, .52]) riel(f, 'carpinteria', x, Y.tri + Y.triH * q, -.28, .84, .03); }
  if (o.esquina) { balconcito(f, D, 0, Y.v[1][0]); f.caja('moldura', 0, 15.1, .06, 1.2, .75, .14); f.caja('sillar', 0, 15.22, .14, .75, .5, .1); for (const q of [-1, 1]) f.caja('moldura', q * (wv / 2 + .16), 15.75, .04, .2, 3.3, .1); f.caja('moldura', 0, 19.0, .05, wv + .6, .2, .16); }
}
/** Cadena de sillares de esquina. */
function cadena(f, D, x, lado, z = .06) { const h = D ? .5 : 1; let i = 0; for (let y = Y.imp + .3; y < Y.bal - .5; y += h, i++) { const w = i % 2 ? .95 : .68; bloque(f, 'sillar', x + lado * w / 2, y, z, w, h - (D ? .05 : .08), .08, D); } for (let y = 20; y < 21.4; y += h, i++) { const w = i % 2 ? .95 : .68; bloque(f, 'sillar', x + lado * w / 2, y, z, w, h - .06, .08, D); } }
/** Elementos corridos: imposta, balcón, cornisa con canecillos y pretil. */
function corridos(f, D, L, n, t0, t1, { balcon = true, bt0 = t0, bt1 = t1, ligera = false } = {}) {
  if (!ligera) moldura(f, 'moldura', D ? [[0, 6.72], [.1, 6.78], [.12, 6.92], [.22, 7.0], [.24, 7.14], [0, 7.2]] : [[0, 6.74], [.22, 6.95], [.24, 7.14], [0, 7.2]], 0, L, n, t0, t1);
  if (balcon) {
    moldura(f, 'moldura', D ? [[0, 19.15], [.12, 19.2], [.16, 19.38], [.5, 19.46], [.95, 19.48], [1, 19.53], [1, 19.64], [.93, 19.68], [-.1, 19.68]] : [[0, 19.2], [.3, 19.44], [1, 19.5], [1, 19.68], [-.1, 19.68]], 0, L, n, bt0, bt1, true);
    const z = .9, a = L * 1, s0 = -z * bt0, s1 = L + z * bt1, q = n * 1; for (const [y, h] of [[20.68, .06], [20.5, .03], [19.82, .04]]) moldura(f, 'hierro', [[z - .03, y - h / 2], [z + .03, y - h / 2], [z + .03, y + h / 2], [z - .03, y + h / 2], [z - .03, y - h / 2]], 0, L, n, bt0, bt1);
    for (const [q, b] of [[s0, bt0], [s1, bt1]]) if (!b) { barrote(f, 'hierro', q, 19.68, .45, .03, .98); f.barra('hierro', [q, 20.68, 0], [q, 20.68, z], .03, 4); if (D) for (let i = 1; i < 6; i++) barrote(f, 'hierro', q, 19.68, z * i / 6, .024, .98); }
    const p = D ? .15 : .62, k = Math.round((s1 - s0) / p); for (let i = 0; i <= k; i++) barrote(f, 'hierro', s0 + (s1 - s0) * i / k, 19.68, z, D ? .024 : .032, .98); const kp = Math.round(L / 2.15); for (let i = 0; i <= kp; i++) barrote(f, 'hierro', s0 + (s1 - s0) * i / kp, 19.68, z, .06, 1.1);
  }
  {
    moldura(f, 'moldura', !D ? [[0, 21.95], [.2, 22.2], [.2, 22.42], [.36, 22.5], [.36, 22.79], [1.2, 22.8], [1.42, 23.3], [1.42, 23.36], [-.1, 23.52]] : [[0, 21.95], [.1, 22], [.12, 22.14], [.2, 22.2], [.2, 22.42], [.34, 22.5], [.36, 22.78], [1.18, 22.8], [1.2, 22.98], [1.32, 23.06], [1.42, 23.3], [1.42, 23.36], [-.1, 23.52]], 0, L, n, t0, t1, ligera);
    if (ligera) return; const p = D ? .72 : .95, k = Math.round(L / p); for (let i = 0; i < k; i++) { const s = (i + .5) * L / k; bloque(f, 'sillar', s, 22.5, 1.09, .27, .26, .72); if (D) f.caja('sillar', s, 22.42, .5, .23, .1, .3); }
    if (D) { const kd = Math.round(L / .26); for (let i = 0; i < kd; i++) f.caja('sillar', (i + .5) * L / kd, 22.22, .235, .14, .17, .07); }
  }
  if (!ligera) moldura(f, 'piedra', [[-.12, 23.4], [-.12, 24.72]], 0, L, n, t0, t1); moldura(f, 'moldura', D ? [[-.12, 24.72], [-.04, 24.76], [-.04, 24.96], [-.1, 25], [-.5, 25], [-.5, 24.8], [-.45, 23.2]] : [[-.12, 24.72], [-.04, 24.76], [-.04, 25], [-.45, 25], [-.45, 23.2]], 0, L, n, t0, t1);
}

export function construir(m, nivel) {
  const D = nivel === 1; modo.ligero = !D; const f = new Modelo(paneles);
  // ---- fachada curva: 12 ejes iguales y uno en cada cuerpo de esquina ----
  const we = 5.35, wb = (LC - 2 * we) / 12, tE = giro(nE, nOr), tW = giro(nW, nSu);
  const cs = [we / 2, ...Array.from({ length: 12 }, (_, i) => we + wb * (i + .5)), LC - we / 2];
  cs.forEach((c, i) => f.en({ x: c }, () => eje(f, D, i % 13 ? wb : we, { portico: true, puerta: i === 5 || i === 7, recorte: i === 13 ? .85 : 0, esquina: !(i % 13), r: i % 13 ? 1.5 : 1.35, wv: i % 13 ? 1.55 : 1.4 })));
  for (const [x, l] of [[.02, 1], [we, -1], [LC - we, 1], [LC - .02, -1]]) cadena(f, D, x, l);
  corridos(f, D, LC, D ? 42 : 21, tE, tW, { bt1: 0 });
  for (const [s, q] of [[.05, 1], [LC - .85, -1]]) { const g = new THREE.PlaneGeometry(2.8, 6.6); g.rotateY(q * Math.PI / 2); g.translate(s, 3.3, -2.05); f.add(g, 'portico'); }
  pega(m, f, curva);
  // ---- calle Aduana (oriente): 7 ejes; planta baja con arcos ciegos (inferida) ----
  const LO = dist(E, SE), wo = 4.32, mo = (LO - 7 * wo) / 2, ts = giro(nOr, nSu);
  for (let i = 0; i < 7; i++) f.en({ x: mo + wo * (i + .5) }, () => eje(f, D, wo, {}));
  for (const [a, b] of [[0, mo], [LO - mo, LO]]) { muro(f, 'piedra', [[a, 0], [b, 0], [b, Y.muro], [a, Y.muro]], .1); f.caja('sillar', (a + b) / 2, 0, .04, mo, .55, .16); }
  cadena(f, D, .02, 1); cadena(f, D, LO - .02, -1); { const h = D ? .47 : .95; for (const c of [mo / 2, LO - mo / 2]) for (let y = .58; y < 6.6; y += h) bloque(f, 'sillar', c, y, .05, mo, h - .06, .06, D); }
  corridos(f, D, LO, 1, ts, tE, { bt0: 0 }); pega(m, f, recto(SE, nOr));
  // ---- fondo (sur): dos alas y patio abierto; vanos sencillos (inferidos de la vista satelital) ----
  const LS = dist(W, SE), p0 = 14.5, p1 = 24, pf = 12;
  const liso = (a, b, k, rep) => { const w = (b - a) / k; for (let i = 0; i < k; i++) f.en({ x: a + w * (i + .5) }, () => { const V = [[1, 2.6], [7.6, 2.4], [11.9, 2.4], [16.0, 2.3], [20, 1.7]]; muro(f, 'piedra', [[-w / 2, 0], [w / 2, 0], [w / 2, Y.corn], [-w / 2, Y.corn]], .3, V.map(([y, h]) => vano(0, y, 1.5, h))); for (const [y, h] of V) { cara(f, 'vidrio', 0, y, -.26, 1.5, h); barrote(f, 'carpinteria', 0, y, -.22, .07, h); if (D) { riel(f, 'carpinteria', 0, y + h * .75, -.22, 1.5, .07); for (const q of [-.72, .72]) barrote(f, 'carpinteria', q, y, -.22, .06, h); riel(f, 'carpinteria', 0, y + h * .38, -.22, 1.5, .05); f.caja('moldura', 0, y - .14, .03, 1.85, .14, .16); } } }); };
  const remate = (a, b, t0, t1) => { moldura(f, 'piedra', [[0, 23.4], [0, 24.85]], a, b, 1, t0, t1); moldura(f, 'moldura', [[0, 24.85], [.05, 24.85], [.05, 25], [-.45, 25], [-.45, 23.2]], a, b, 1, t0, t1); };
  liso(0, p0, 3); remate(0, p0, tW, 1); corridos(f, D, p0, 1, tW, 0, { balcon: false, ligera: true }); f.en({ x: p1 }, () => corridos(f, D, LS - p1, 1, 0, ts, { balcon: false, ligera: true })); liso(p1, LS, 3); remate(p1, LS, 1, ts); pega(m, f, recto(W, nSu));
  const u = uni(resta(SE, W)), at = (a, b) => [W[0] + u[0] * a - nSu[0] * b, W[1] + u[1] * a - nSu[1] * b], neg = a => [-a[0], -a[1]];
  liso(0, pf, 3); remate(0, pf, 1, -1); pega(m, f, recto(at(p0, 0), u));
  liso(0, p1 - p0, 2); remate(0, p1 - p0, -1, -1); pega(m, f, recto(at(p0, pf), nSu));
  liso(0, pf, 3); remate(0, pf, -1, 1); pega(m, f, recto(at(p1, pf), neg(u)));
  // ---- azotea ----
  const N = D ? 40 : 20, H = Array.from({ length: N + 1 }, (_, i) => { const q = curva(LC * i / N, -.3); return [q.x, q.z]; }).concat([at(.4, .3), at(p0 - .3, .3), at(p0 - .3, pf + .3), at(p1 + .3, pf + .3), at(p1 + .3, .3), at(LS - .3, .3)]);
  { const s = new THREE.ShapeGeometry(new THREE.Shape(H.map(p => new THREE.Vector2(p[0], -p[1])))); s.rotateX(-Math.PI / 2); s.translate(0, Y.azo, 0); m.add(s, 'azotea'); }
  const ry = Math.atan2(-u[1], u[0]), cj = (p, a, b, w, d, h) => { const [x, z] = at(a, b); m.caja(p, x, Y.azo, z, w, h, d, ry); };
  cj('piedra', 33.2, 3.6, 8, 5, 1.55); cj('azotea', 21, 19.5, 4.6, 4.6, 1.6); cj('hierro', 14.5, 18.5, 8, 2.2, .9); cj('azotea', 28, 17, 2.2, 1.6, 1.1); cj('azotea', 10, 9, 5, 2.4, 1.3); if (D) for (let i = 0; i < 5; i++) cj('hierro', 27 + i * 1.7, 11.5, 1.1, .9, .85);
  // plancha de banqueta interior para cerrar la base del patio
  { const g = new THREE.ShapeGeometry(new THREE.Shape([at(p0, 0), at(p1, 0), at(p1, pf), at(p0, pf)].map(p => new THREE.Vector2(p[0], -p[1])))); g.rotateX(-Math.PI / 2); g.translate(0, .05, 0); m.add(g, 'azotea'); }
  limpia(m);
}
