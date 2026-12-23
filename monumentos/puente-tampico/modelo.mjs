// Puente Tampico. Geometría deducida de datos abiertos y medidas publicadas:
//  - Eje: ajuste (recta + arco) a los dos sentidos "Puente Tampico" de Overture/OSM; error rms 1.1 m. El arco libre dio
//    305 m de largo con R=1145.92 m, contra 306 m publicados por la SCT.
//  - Claros: SCT, "Puentes de México": 39+3x56+5x63 | 3x70+360+3x70 | 3x63+52 = 1543 m. 20 claros, 21 apoyos, 44 tirantes, ancho 18.10 m.
//  - Rasante: 55 m al centro, curva vertical R=3023 m, pendientes de 4.85 %.
//  - Pilón: 119 m sobre el zócalo; punta a 124.51 m del agua. Reparto y secciones medidos en fotografía.
// s = distancia sobre el eje desde el centro del claro (negativa hacia Tampico, positiva hacia Veracruz). u = lateral. y = 0 es el agua.
import { THREE } from '../kit.mjs';

export const paneles = {
  concreto: { color: '#C3B8A6', rugosidad: .88 },
  concreto_claro: { color: '#DDD7CB', rugosidad: .85 },
  asfalto: { color: '#4A4B50', rugosidad: .93 },
  barandal: { color: '#C99A3A', rugosidad: .6 },
  tirantes: { color: '#2B2B2E', rugosidad: .55 },
  luminarias: { color: '#C3C6C8', rugosidad: .5, metal: .3 },
  senalamiento: { color: '#E9E8E2', rugosidad: .8 },
  luces: { color: '#C8261F', rugosidad: .4, emisivo: '#5a0c08' },
  concreto_junta: { color: '#AFA493', rugosidad: .92 },
  rojo: { color: '#B5281F', rugosidad: .7 },
  madera: { color: '#8A7460', rugosidad: .95 },
};

const TH = .6279997, R = 1145.92, S1 = -418.5, LC = 306, C = Math.cos(TH), S = Math.sin(TH);
/** Punto y rumbo del eje en s: { x, z, a } */
export function eje(s) {
  if (s >= S1) return { x: s * C, z: s * S, a: TH };
  const d = S1 - s, q = Math.min(d, LC), a = TH - q / R, e = Math.max(0, d - LC);
  return { x: S1 * C - R * (S - Math.sin(a)) - e * Math.cos(a), z: S1 * S - R * (Math.cos(a) - C) - e * Math.sin(a), a };
}
const FV = 146.75, G = .0485, INI = -912, FIN = 631, RN = -957, RS = 800;
/** Altura de la rodadura sobre el agua */
export function rasante(s) {
  const d = Math.abs(s); if (d <= FV) return 55 - s * s / 6046;
  let y = 55 - FV * FV / 6046 - (d - FV) * G;
  if (s < INI) y += (INI - s) ** 2 * G / 2 / 60;      // columpio que recibe a la avenida en Tampico
  if (s > 760) y += (s - 760) ** 2 * G / 2 / 80;      // y a la carretera en Veracruz
  return y;
}
const APOYOS = [-912, -873, -817, -761, -705, -642, -579, -516, -453, -390, -320, -250, 250, 320, 390, 453, 516, 579, 631];
const HP = 119, YP = 124.51 - HP, LUZ = .35;            // zócalo a 5.51 m del agua
const ANCLAS = 11, dRio = i => 45 + 11.7 * i, dTierra = i => 45 + 14.6 * i, hAncla = i => HP - 37.7 + 3.08 * i;

export const ficha = {
  name: 'Puente Tampico', center: [-97.8371445, 22.2284181], height_m: 124.51,
  height_source: 'https://www.edemx.com/site/puente-de-tampico', author: 'Tampico 3D',
  extra: {
    altura_tipo: 'publicada',
    incluye: 'De la superficie del agua (y=0) a la luz de la punta del pilón: 119 m de pila y mástil (ICA 1990) más unos 5.5 m de zócalo. La rodadura pasa a 55 m al centro.',
    pilares: [-180, 180].map(s => { const p = eje(s); return [+p.x.toFixed(1), +p.z.toFixed(1), 10]; }),
    rasante: [-957, -912, -800, -700, -600, -500, -400, -300, -180, 0, 180, 300, 400, 500, 631, 700, 760, 800].map(s => { const p = eje(s); return [+p.x.toFixed(1), +p.z.toFixed(1), +rasante(s).toFixed(1)]; }),
    fuentes: ['https://micrs.sct.gob.mx/images/publicaciones/pesct/puentes-Mexico.pdf', 'https://www.gob.mx/capufe/articulos/conectando-a-mexico-a-traves-de-sus-puentes-puente-tampico', 'Overture Maps 2026-12-16.0 (OpenStreetMap)'],
  },
};

const P = (s, u, v) => { const e = eje(s); return [e.x - Math.sin(e.a) * u, rasante(s) + v, e.z + Math.cos(e.a) * u]; };
/** Barre un perfil cerrado [[u,v],...] (antihorario visto con +u a la derecha y s alejándose) sobre las estaciones. v puede ser función de s. */
function barrer(m, panel, perfil, est, tapas = true) {
  const n = perfil.length, V = [], pt = (s, j) => { const [u, v] = perfil[j]; return typeof v === 'function' ? (() => { const p = P(s, u, 0); p[1] = v(s); return p; })() : P(s, u, v); };
  const L = est.map(s => perfil.map((_, j) => pt(s, j))), q = (a, b, c, d) => V.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; q(L[i][j], L[i + 1][j], L[i + 1][k], L[i][k]); }
  if (tapas) { const T = THREE.ShapeUtils.triangulateShape(perfil.map(p => new THREE.Vector2(p[0], typeof p[1] === 'function' ? -40 : p[1])), []); for (const [a, b, c] of T) { V.push(...L[0][a], ...L[0][b], ...L[0][c]); const F = L.at(-1); V.push(...F[a], ...F[c], ...F[b]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); m.add(g, panel, 20);
}
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const estaciones = (a, b, paso) => { const E = [a]; let s = a; while (s < b - 1e-6) { const curvo = (s >= S1 - LC - 1 && s < S1) || Math.abs(s) < 150 || s < INI || s > 755; let t = s + (curvo ? paso : paso * 4); for (const k of [S1 - LC, S1, -146.75, 146.75, INI, FIN, 760]) if (s < k - 1e-6 && t > k) t = k; E.push(s = Math.min(b, t)); } return E; };

export function construir(m, nivel) {
  const fino = nivel === 1, E = estaciones(INI, FIN, fino ? 12 : 24), T = estaciones(RN, RS, fino ? 12 : 24), RAMPAS = [estaciones(RN, INI, 12), estaciones(FIN, RS, fino ? 12 : 24)];
  // Tablero: cajón trapezoidal único con voladizos
  barrer(m, 'concreto', [[-9.05, -.55], [-4.7, -.85], [-3.3, -3], [3.3, -3], [4.7, -.85], [9.05, -.55], [9.05, 0], [-9.05, 0]], E);
  for (const r of RAMPAS) barrer(m, 'concreto', [[-9.05, () => 0], [9.05, () => 0], [9.05, 0], [-9.05, 0]], r); // terraplén con muros (inferido), se entierra en el relieve
  for (const g of [-1, 1]) { const f = (a, b, c, d) => g > 0 ? rect(a, b, c, d) : rect(-b, -a, c, d);
    barrer(m, 'asfalto', f(1.05, 7.6, -.1, .06), T);
    barrer(m, 'concreto_claro', f(.78, 1.05, 0, .85), T);
    barrer(m, 'concreto_claro', f(7.6, 7.86, 0, .8), T);
    if (!fino) barrer(m, 'barandal', f(8.85, 9.12, -.05, 1.15), T);
    else { barrer(m, 'barandal', f(8.83, 9.12, -.05, .42), T); barrer(m, 'barandal', f(8.92, 9.03, .68, .77), T); barrer(m, 'barandal', f(8.9, 9.05, 1.03, 1.15), T);
      for (let s = RN + 1; s < RS; s += 2.2) tubo(m, 'barandal', P(s, 8.975 * g, .4), .12, .12, .66, -eje(s).a);
      barrer(m, 'concreto_claro', f(9.05, 9.22, -.36, -.05), E); // cornisa clara bajo el barandal
      barrer(m, 'concreto_claro', f(7.86, 8.83, 0, .2), T); }
    // Rayas: orillas continuas y separación de carriles
    for (let s = INI + 4; s < FIN - 6; s += 12) raya(m, s, s + 5, 4.3 * g, .15);
    if (fino) for (const u of [1.35, 7.3]) for (let i = 0; i + 1 < T.length; i++) raya(m, T[i], T[i + 1], u * g, .13);
  }
  barrer(m, 'concreto_claro', rect(-.78, .78, 0, .35), T);
  if (fino) { // juntas de calzada: peine oscuro entre dos cantoneras de acero, sobre cada apoyo
    for (const s of APOYOS) for (const g of [-1, 1]) { tira(m, 'tirantes', s - .17, s + .17, 1.1 * g, 7.55 * g, .12); for (const d of [-.3, .18]) tira(m, 'luminarias', s + d, s + d + .12, 1.1 * g, 7.55 * g, .12); }
    // vibradores: filas de trazos blancos en los carriles que bajan hacia Tampico (fotos 02 y 03), cada vez más juntos
    for (let k = 0, s = -194; k < 30; k++, s += 4.2 + k * .16) for (let q = 0; q < 4; q++) tira(m, 'senalamiento', s, s + .5, -1.7 - q * 1.45, -2.65 - q * 1.45, .115);
    // junta donde el cajón pasa de concreto a acero: 293.5 m centrales (tesis UAEMéx)
    for (const s of [-146.75, 146.75]) barrer(m, 'luminarias', [[-9.12, -.6], [-4.75, -.92], [-3.36, -3.07], [3.36, -3.07], [4.75, -.92], [9.12, -.6], [9.12, -.36], [-9.12, -.36]], [s - .25, s + .25]);
  }

  // Pilas de los viaductos: huecas, 6.40 x 2.40 m
  APOYOS.forEach(s => { const e = eje(s), y = rasante(s) - 3, ry = -e.a, est = s === INI || s === FIN; if (est) return m.caja('concreto', e.x, 0, e.z, 1.6, y + 2.3, 18.1, ry);
    m.caja('concreto', e.x, 0, e.z, 2.4, y - .35, 6.4, ry);
    if (fino) { for (const g of [-1, 1]) m.caja('concreto_claro', e.x - Math.sin(e.a) * 2.3 * g, y - .4, e.z + Math.cos(e.a) * 2.3 * g, 1.3, .42, 1.1, ry); for (let h = y - 4.6; h > 3; h -= 5) tubo(m, 'concreto_junta', [e.x, h, e.z], 2.5, 6.5, .13, ry); m.caja('concreto_junta', e.x, y - .75, e.z, 2.56, .42, 6.56, ry); } else m.caja('concreto', e.x, y - .36, e.z, 1.6, .4, 5.4, ry); });

  for (const s of [-180, 180]) pilon(m, s, fino);

  if (fino) { // luminarias en ambos bordes, por pares cada 29 m: dos separaciones de tirante en la foto 02
    for (let s = -905; s <= 640; s += 29) for (const g of [-1, 1]) { if (Math.abs(Math.abs(s) - 180) < 4) continue; const a = -eje(s).a, b = P(s, 8.6 * g, .2), f = (u, v) => P(s, u * g, v);
      m.caja('concreto_claro', ...b, .5, .3, .5, a); m.barra('luminarias', f(8.6, .5), f(8.6, 9.3), .13, 6, .08); m.caja('luminarias', ...f(8.15, 9.12), .1, .1, .9, a); m.caja('luminarias', ...f(7.4, 9.05), .34, .16, .8, a); m.caja('senalamiento', ...f(7.4, 8.98), .24, .07, .6, a);
      if (s < -420 && s > -880 && g > 0) for (let k = 0; k < 4; k++) m.en({ x: f(8.6, 0)[0], y: f(8.6, .72 + k * .34)[1], z: f(8.6, 0)[2], ry: a }, () => { m.caja('senalamiento', 0, 0, 0, .3, .17, .3); m.caja('tirantes', 0, .17, 0, .3, .17, .3); }); } // franjas al pie en la curva (foto 04)
    // señales redondas en los postes de la curva, de cara a quien sale de Tampico (foto 04): 80 km/h y no parar
    for (const [s, tipo] of [[-731, 80], [-644, 0], [-557, 80]]) { const e = eje(s), c = P(s, 8.52, 3); m.en({ x: c[0], y: c[1], z: c[2], ry: -Math.PI / 2 - e.a }, () => m.en({ z: .2 }, () => senal(m, tipo))); }
    { const c = P(110, 8.62, .5); m.caja('senalamiento', ...c, .75, 1.15, .5, -eje(110).a); } // gabinete blanco junto al pilón sur (foto 03)
    muelle(m, 42.5, 172, 198); muelle(m, 17.5, 172, 186);
  }
}
/** Prisma recto sin tapas: balaustres, aros. */
function tubo(m, panel, [x, y, z], ancho, fondo, alto, ry) { const a = ancho / 2, f = fondo / 2, q = [[-a, f], [a, f], [a, -f], [-a, -f]], V = []; for (let i = 0; i < 4; i++) { const p = q[i], n = q[(i + 1) % 4]; V.push(p[0], 0, p[1], n[0], 0, n[1], n[0], alto, n[1], p[0], 0, p[1], n[0], alto, n[1], p[0], alto, p[1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.rotateY(ry); g.translate(x, y, z); m.add(g, panel); }
/** Rectángulo plano sobre la calzada. */
function tira(m, panel, s0, s1, u0, u1, v) { const [a, b] = u0 < u1 ? [u0, u1] : [u1, u0], A = P(s0, a, v), B = P(s0, b, v), D = P(s1, a, v), F = P(s1, b, v), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...F, ...A, ...F, ...D], 3)); m.add(g, panel); }
/** Trazos de letra sobre una retícula de 4 x 6. */
const LETRAS = { M: [[0, 0, 0, 6], [0, 6, 2, 2.6], [2, 2.6, 4, 6], [4, 6, 4, 0]], X: [[0, 0, 4, 6], [0, 6, 4, 0]], I: [[2, 0, 2, 6]], N: [[0, 0, 0, 6], [0, 6, 4, 0], [4, 0, 4, 6]], O: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 0], [4, 0, 0, 0]], P: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 3], [4, 3, 0, 3]], A: [[0, 0, 2, 6], [2, 6, 4, 0], [.8, 2.2, 3.2, 2.2]], R: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 3], [4, 3, 0, 3], [1.6, 3, 4, 0]], 8: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 0], [4, 0, 0, 0], [0, 3, 4, 3]], 0: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 0], [4, 0, 0, 0]] };
function letrero(m, panel, texto, x, y, h, z, w = .16) { const k = h / 6, paso = 5.6 * k, x0 = x - (texto.length * paso - 1.6 * k) / 2; [...texto].forEach((c, i) => (LETRAS[c] ?? []).forEach(([a, b, d, e]) => { const L = Math.hypot(d - a, e - b) * k, g = new THREE.PlaneGeometry(L + h * w, h * w); g.rotateZ(Math.atan2(e - b, d - a)); g.translate(x0 + i * paso + (a + d) / 2 * k, y + (b + e) / 2 * k, z); m.add(g, panel); })); }
/** Tablero blanco de 1 m con aro rojo. El frente mira a +Z. */
function senal(m, tipo) {
  m.caja('senalamiento', 0, 0, 0, 1.1, 1.1, .06); m.caja('senalamiento', 0, -.42, 0, 1.1, .34, .06); m.caja('luminarias', 0, .2, -.09, .5, .08, .12); m.caja('luminarias', 0, .8, -.09, .5, .08, .12);
  const g = new THREE.RingGeometry(.36, .46, 24); g.translate(0, .55, .09); m.add(g, 'rojo');
  if (tipo) letrero(m, 'tirantes', String(tipo), 0, .37, .36, .09, .17), letrero(m, 'tirantes', 'MAXIMA', 0, -.32, .14, .09, .18);
  else { letrero(m, 'tirantes', 'NO PARAR', 0, -.32, .14, .09, .18); for (const r of [-1, 1]) { const b = new THREE.PlaneGeometry(.8, .09); b.rotateZ(r * Math.PI / 4); b.translate(0, .55, .09); m.add(b, 'rojo'); } }
}
/** Muelle viejo de dos pasarelas con travesaños, en la orilla de Veracruz (fotos 02 y 03; el de 42 m también en la satelital). */
function muelle(m, u, s0, s1) {
  const e = eje(180), L = s1 - s0, c = P((s0 + s1) / 2, u, 0);
  m.en({ x: c[0], z: c[2], ry: -e.a }, () => { for (const z of [-2.3, 2.3]) { m.caja('madera', 0, 1.45, z, L, .3, 1.9); for (let x = -L / 2 + .6; x < L / 2; x += 4.2) for (const d of [-.7, .7]) m.cil('madera', x, 0, z + d, .17, .17, 1.45, 6); }
    m.caja('madera', -L / 2 + .7, 1.2, 0, 1.4, .5, 6.6); for (let x = -L / 2 + 2.6; x < L / 2; x += 1.5) m.caja('madera', x, 1.4, 0, .35, .22, 2.9); });
}
function raya(m, a, b, u, w) { const v = .11, A = P(a, u - w / 2, v), B = P(a, u + w / 2, v), D = P(b, u - w / 2, v), F = P(b, u + w / 2, v), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...B, ...F, ...A, ...F, ...D], 3)); m.add(g, 'senalamiento'); }

function pilon(m, s, fino) {
  const e = eje(s), K = 44, EX = 11.65, IN = 9.15, MA = 1.2, D1 = 3.7, D2 = 3.9;
  const suave = (P, n) => new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y]);
  m.en({ x: e.x, z: e.z, ry: Math.PI / 2 - e.a }, () => { // X local = lateral, Z local = a lo largo del puente
    const placa = (panel, c, d, y) => m.en({ y, z: d / 2 }, () => m.placa(panel, c, d));
    // Zócalo elíptico
    const n = fino ? 48 : 24, el = (a, b) => [...Array(n)].map((_, i) => [a * Math.cos(i / n * 2 * Math.PI), b * Math.sin(i / n * 2 * Math.PI)]);
    m.prisma('concreto', el(10.2, 7), 0, fino ? YP - .6 : YP); if (fino) m.prisma('concreto_claro', el(10.45, 7.25), YP - .6, .6), m.prisma('concreto_junta', el(9.9, 6.7), YP, .06), m.prisma('concreto_claro', el(10.4, 7.2), YP, .95, [el(9.95, 6.75)]); // brocal que rodea la plataforma (foto 02)
    if (fino) m.caja('concreto_claro', 0, YP, 0, 12.36, 4.9, D1 + .12); // franja clara al pie de las piernas (fotos 01 y 02)
    // Piernas bajas: arrancan casi verticales y se abren hasta el codo, a los lados del tablero
    const fuera = suave([[6.1, 0], [6.1, 6], [6.15, 12], [7, 20], [8.35, 26], [9.7, 32], [10.85, 38], [EX, K]], fino ? 22 : 9), dentro = suave([[.12, 0], [.9, 6], [2.1, 12], [3.7, 20], [5.2, 26], [6.7, 32], [8, 38], [IN, K]], fino ? 22 : 9);
    for (const g of [-1, 1]) { const c = [...fuera, ...dentro.slice().reverse()].map(p => [p[0] * g, p[1]]); placa('concreto', g > 0 ? c : c.reverse(), D1, YP); }
    // Fuste central hueco que carga el cajón
    m.caja('concreto', 0, YP, 0, 8.5, rasante(s) - 3 - .5 - YP, 2.7); m.caja('concreto', 0, rasante(s) - 3.52, 0, 5.6, .55, 2.2);
    if (fino) { const yd = rasante(s); for (const g of [-1, 1]) m.caja('concreto', 6.95 * g, yd - 1.95, 0, 5.3, 1.05, 1.7); // ménsulas que atan el tablero a las piernas (fotos 01, 03 y 04)
      for (let y = 10; y < yd - 5 - YP; y += 5) { tubo(m, 'concreto_junta', [0, YP + y, 0], 8.6, 2.8, .14, 0); } }
    // Piernas altas (V invertida) y mástil, una sola pieza
    const f = (y, a, b, ya, yb) => a + (b - a) * (y - ya) / (yb - ya), yR = K + 3.2, xe = y => f(y, EX, MA + .12, K, 83), xi = y => f(y, IN, .35, K, 74.2);
    for (const g of [-1, 1]) { const c = [[xi(K) * g, K], [xe(K) * g, K], [xe(yR) * g, yR], [xi(yR) * g, yR]]; placa('concreto_claro', g > 0 ? c : c.reverse(), D2 + .02, YP); }
    const TOP = HP - LUZ; placa('concreto', [[xi(yR), yR], [xe(yR), yR], [MA + .12, 83], [MA, 83.6], [MA - .05, TOP], [-MA + .05, TOP], [-MA, 83.6], [-MA - .12, 83], [-xe(yR), yR], [-xi(yR), yR], [-.35, 74.2], [-.18, 74.8], [.18, 74.8], [.35, 74.2]], D2, YP);
    for (const [x, z] of [[-.8, -1.5], [.8, 1.5]]) m.cil('luces', x, YP + TOP, z, .22, .18, LUZ, fino ? 10 : 6);
    if (fino) { for (const x of [-1, 1]) m.caja('luminarias', x * 1.08, YP + TOP, 0, .05, .3, 3.7); for (const z of [-1, 1]) m.caja('luminarias', 0, YP + TOP, z * 1.85, 2.2, .3, .05);
      for (const g of [-1, 1]) { m.en({ x: g * xi(50.5), y: YP + 50.5, rz: g * .29 }, () => m.caja('tirantes', 0, 0, 0, .14, 1.9, .8)); m.caja('tirantes', g * (xe(66) + .02), YP + 66, 0, .14, .9, .7); }
      for (let y = 5; y < HP - 4; y += 5) { if (y > 40 && y < 49) continue; const alto = y > 48, u = v => { const L = alto ? null : fuera, D = dentro; if (alto) return y > 82 ? [0, MA + .02] : [y > 73 ? 0 : xi(y), xe(y)]; const w = R => { for (let i = 0; i + 1 < R.length; i++) if (R[i + 1][1] >= y) return R[i][0] + (R[i + 1][0] - R[i][0]) * (y - R[i][1]) / (R[i + 1][1] - R[i][1]); return R.at(-1)[0]; }; return [w(D), w(L)]; }, [a, b] = u(), F = (alto ? D2 : D1) + .1; // líneas de colado
        if (y > 82) tubo(m, 'concreto_junta', [0, YP + y, 0], 2 * b + .06, F, .12, 0); else for (const g of [-1, 1]) tubo(m, 'concreto_junta', [g * (a + b) / 2, YP + y, 0], b - a + .1, F, .12, 0); }
      for (const g of [-1, 1]) { m.barra('luminarias', [g * EX, YP + K - 1, .6], [g * (EX + 1.3), YP + K + .3, .6], .06, 5); m.barra('luminarias', [g * EX, YP + K + .3, .6], [g * (EX + 1.35), YP + K + .3, .6], .06, 5); m.caja('luminarias', g * (EX + 1.35), YP + K + .3, .6, .4, .3, .4); } // soporte metálico en el codo (foto 03)
      m.caja('tirantes', 0, YP + 77, D2 / 2, .5, .9, .1); m.caja('tirantes', 0, YP + 77, -D2 / 2, .5, .9, .1);
      }
  });
  // Tirantes: un solo plano central, 11 por lado y pilón, en medio abanico
  const lado = Math.sign(s);
  for (const rio of [true, false]) for (let i = 0; i < ANCLAS; i++) {
    const sd = rio ? s - lado * dRio(i) : s + lado * dTierra(i), sz = Math.sign(sd - s), q = 1.95 * sz, A = [e.x + C * q, YP + hAncla(i), e.z + S * q], B = P(sd, 0, .35), r = fino ? .13 : .34;
    m.barra('tirantes', A, B, r, fino ? 8 : 4);
    const en = t => A.map((v, k) => v + (B[k] - v) * t), L = Math.hypot(...A.map((v, k) => B[k] - v));
    m.barra('barandal', en(1 - 5 / L), B, fino ? .2 : .26, fino ? 10 : 5);
    if (fino) { m.barra('tirantes', A, en(3.4 / L), .17, 8); m.barra('concreto_claro', en(-.35 / L), en(.45 / L), .42, 8, .3); m.barra('luminarias', en(1 - 5.15 / L), en(1 - 4.95 / L), .23, 10); m.barra('tirantes', en(1 - 5.6 / L), en(1 - 5.15 / L), .2, 8, .15); // vaina ámbar, brida y collarín
      const q0 = P(sd + sz * 1.05, 0, .3), ry = -eje(sd).a; m.caja('concreto_claro', ...q0, 2.7, .62, 1.3, ry); m.caja('luminarias', ...P(sd + sz * 1.05, 0, .9), 2.2, .06, .9, ry); // dado del anclaje en el camellón (foto 02)
      if (!rio) m.caja('concreto_junta', ...P(sd + sz * .9, 0, -3.6), 2.3, .7, 1.9, ry); } // el tirante cruza el cajón y ancla abajo (foto 01)
  }
}
