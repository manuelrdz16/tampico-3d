// Puente de las Artes, sobre la Laguna del Carpintero. Trazo de OpenStreetMap (vía Overture, 1df67d11); forma, apoyos y mobiliario
// según el corte arquitectónico y las fotos del proyecto en la XVII Bienal Nacional de Arquitectura Mexicana (lámina XVII-170).
// s = metros sobre el eje desde la orilla poniente. u = lateral, positivo al sur. y = 0 es el agua. Las alturas se midieron en el corte y las fotos.
import { THREE } from '../kit.mjs';
export const paneles = {
  duela: { color: '#B9745D', rugosidad: .9 }, duela_clara: { color: '#C07F68', rugosidad: .9 }, duela_oscura: { color: '#AD6854', rugosidad: .92 },
  acero: { color: '#6B6249', rugosidad: .6 }, barandal: { color: '#978C69', rugosidad: .55 }, concreto: { color: '#D3DAD8', rugosidad: .88 },
  farol: { color: '#56666A', rugosidad: .5 }, lampara: { color: '#FFF1CF', rugosidad: .4, emisivo: '#5a4520' }, maceta: { color: '#4C352B', rugosidad: .75 },
  banca: { color: '#4A2F29', rugosidad: .8 }, tronco: { color: '#8E7B52', rugosidad: .9 }, hoja: { color: '#6F9A3C', rugosidad: .9 }, planta: { color: '#8C4B5A', rugosidad: .95 },
};
const CX = 164.6, CZ = -2018.4, V3 = THREE.Vector3;
const EJE = [[46.4, -1984.4], [60, -1987.2], [77, -1995.1], [106.6, -2005.7], [133.6, -2013.2], [164.6, -2018.4], [190.7, -2021.1], [213.3, -2022], [236, -2021.6], [254, -2020.9], [272.4, -2023.6], [288.1, -2027.6]].map(([x, z]) => new V3(x - CX, 0, z - CZ));
const curva = new THREE.CatmullRomCurve3(EJE, false, 'centripetal'); curva.arcLengthDivisions = 1200; export const LARGO = curva.getLength();
export const eje = s => { const t = Math.min(1, Math.max(0, s / LARGO)), p = curva.getPointAt(t), d = curva.getTangentAt(t); return { x: p.x, z: p.z, dx: d.x, dz: d.z }; };
const suave = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, FIN = LARGO - 26;
export const altura = s => s < 115 ? 1.15 + 3.05 * Math.sin(Math.PI / 2 * s / 115) : s < FIN ? 4.2 - .9 * suave((s - 115) / (FIN - 115)) : 3.3 + .5 * suave((s - FIN) / 26);
export const ancho = s => { const a = 8 + 1.3 * suave((s - FIN + 26) / 13) * (1 - suave((s - FIN + 9) / 6)); return a - (a - 4.2) * suave((s - FIN + 9) / 10); };
const P = (s, u, v) => { const e = eje(s); return [e.x - e.dz * u, altura(s) + v, e.z + e.dx * u]; }, EST = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
/** Barre un rectángulo a lo largo del puente. u(s) y v pueden variar. */
function tira(m, panel, est, u, v, w, h, tapas = false) {
  const G = [], L = est.map(s => { const c = u(s); return [[c - w / 2, v], [c + w / 2, v], [c + w / 2, v + h], [c - w / 2, v + h]].map(([a, b]) => P(s, a, b)); }), q = (a, b, c, d) => G.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; q(L[i][j], L[i][k], L[i + 1][k], L[i + 1][j]); }
  if (tapas) { q(L[0][3], L[0][2], L[0][1], L[0][0]); const z = L.at(-1); q(z[0], z[1], z[2], z[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); return m.add(g, panel);
}
const FAROLES = [...Array.from({ length: 12 }, (_, i) => [13 + i * (FIN - 22) / 11, -1]), [FIN - 6, 1]], RUMBO = s => { const e = eje(s); return Math.atan2(-e.dz, e.dx); };
const ALTO = Math.max(...FAROLES.map(([s]) => altura(s))) + 4.72;
export const ficha = {
  name: 'Puente de las Artes', center: [-97.855803, 22.234133], height_m: +ALTO.toFixed(2), height_source: 'https://bnamx.org.mx/participante/parque-laguna-del-carpintero/', author: 'Tampico 3D',
  extra: { altura_tipo: 'estimada', incluye: 'Del agua (y=0) a lo alto de los faroles. La duela pasa a unos 4.2 m del agua al centro, medida en el corte del proyecto y en fotografías.',
    pilas: apoyos().flatMap(s => [-1, 1].map(l => { const p = P(s, l * (ancho(s) / 2 - .95), 0); return [+(p[0] + CX).toFixed(1), +(p[2] + CZ).toFixed(1)]; })), faroles: FAROLES.map(([s, l]) => { const p = P(s, l * (ancho(s) / 2 - .95), 4.1); return p.map((v, i) => +(v + [CX, 0, CZ][i]).toFixed(1)); }) },
};
function apoyos() { const n = Math.round((LARGO - 10) / 6.25); return Array.from({ length: n + 1 }, (_, i) => 5 + i * (LARGO - 10) / n); }

export function construir(m, nivel) {
  const fino = nivel === 1, todo = EST(0, LARGO, fino ? 3 : 8), borde = l => s => l * (ancho(s) / 2);
  // tablero: duelas atravesadas, en tres tonos
  const D = fino ? .42 : 6, n = Math.round(LARGO / D), tono = ['duela', 'duela_clara', 'duela', 'duela_oscura', 'duela', 'duela_clara', 'duela_oscura'];
  for (const p of ['duela', 'duela_clara', 'duela_oscura']) { const G = []; for (let i = 0; i < n; i++) { if ((fino ? tono[(i * 5 + (i >> 3)) % 7] : 'duela') !== p) continue; const a = i * LARGO / n, b = (i + 1) * LARGO / n - (fino ? .018 : 0), q = [P(a, -ancho(a) / 2, 0), P(b, -ancho(b) / 2, 0), P(b, ancho(b) / 2, 0), P(a, ancho(a) / 2, 0)]; G.push(...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]); } if (!G.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); m.add(g, p); }
  { const G = []; for (let i = 0; i + 1 < todo.length; i++) { const a = todo[i], b = todo[i + 1], q = [P(a, -ancho(a) / 2, -.06), P(b, -ancho(b) / 2, -.06), P(b, ancho(b) / 2, -.06), P(a, ancho(a) / 2, -.06)]; G.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); if (fino) G.push(...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); m.add(g, 'acero'); }
  for (const l of [-1, 1]) { tira(m, 'acero', todo, borde(l), -.42, .14, .44, true); tira(m, 'acero', todo, s => l * (ancho(s) / 2 - .95), -.40, .2, .34); if (fino) tira(m, 'acero', todo, s => l * (ancho(s) / 2 - 2.6), -.30, .12, .24); }
  // apoyos: pilote blanco de concreto, poste y V de acero a lo largo del puente
  for (const s of apoyos()) for (const l of [-1, 1]) {
    const e = eje(s), u = l * (ancho(s) / 2 - .95), b = P(s, u, 0), y = altura(s) - .4, c = Math.min(1.15, y - .5), r = RUMBO(s), pie = c + Math.max(.12, (y - c) * .16), ab = Math.min(1.75, (y - pie) * .78); m.caja('concreto', b[0], fino ? -1.4 : 0, b[2], .44, c + (fino ? 1.4 : 0), .44, r); void e;
    m.barra('acero', [b[0], c, b[2]], [b[0], pie, b[2]], .13, fino ? 8 : 4); for (const d of [-1, 1]) { const t = P(s + d * ab, u, -.4); m.barra('acero', [b[0], pie - .03, b[2]], t, .105, fino ? 7 : 3, .09); } if (fino) { m.caja('acero', b[0], c - .02, b[2], .5, .05, .5, r); if (l < 0) { const o = P(s, -u, 0); m.barra('acero', [b[0], y + .12, b[2]], [o[0], y + .12, o[2]], .1, 5); } }
  }
  // barandal: postes apenas inclinados hacia adentro y tubos corridos
  const post = EST(.3, LARGO - .3, fino ? 2 : 6.25); for (const l of [-1, 1]) {
    for (const [v, w] of fino ? [[.16, .035], [.32, .035], [.48, .035], [.64, .035], [.80, .035], [1.08, .075]] : [[.35, .05], [.65, .05], [1.06, .08]]) tira(m, 'barandal', todo, s => l * (ancho(s) / 2 - .05 - v * .1), v, w, w, true);
    for (const s of post) { const a = P(s, l * (ancho(s) / 2 - .02), -.1), b = P(s, l * (ancho(s) / 2 - .13), 1.1); m.barra('barandal', a, b, .035, fino ? 5 : 3); }
  }
  // estribo y rampa del malecón
  { const a = eje(0), o = P(0, 0, 0), q = (d, u, y) => [o[0] - a.dx * d - a.dz * u, y, o[2] - a.dz * d + a.dx * u], G = [], h = 4.05, L = 9, T = [q(0, -h, 1.15), q(0, h, 1.15), q(L, h, .3), q(L, -h, .3)], B = [q(0, -h, 0), q(0, h, 0), q(L, h, 0), q(L, -h, 0)], c = (a, b, d, e) => G.push(...a, ...b, ...d, ...a, ...d, ...e, ...a, ...d, ...b, ...a, ...e, ...d); c(T[0], T[1], T[2], T[3]); for (let i = 0; i < 4; i++) c(B[i], B[(i + 1) % 4], T[(i + 1) % 4], T[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); m.add(g, 'concreto'); if (fino) for (const l of [-1, 1]) for (const v of [.4, .75, 1.08]) m.barra('barandal', q(0, l * 3.95, 1.15 + v), q(L, l * 3.95, .3 + v), .035, 5); if (fino) for (const l of [-1, 1]) for (const d of [.2, 3, 6, 8.8]) { const y = 1.15 - d / L * .85; m.barra('barandal', q(d, l * 3.95, y - .05), q(d, l * 3.95, y + 1.1), .035, 5); } }
  // faroles de bastón
  for (const [s, l] of FAROLES) { const b = P(s, l * (ancho(s) / 2 - .6), 0), r = RUMBO(s); m.en({ x: b[0], y: b[1], z: b[2], ry: r }, () => {
    m.cil('farol', 0, 0, 0, .13, .1, .35, fino ? 10 : 5); m.cil('farol', 0, .35, 0, .055, .042, 3.9, fino ? 8 : 4); const N = fino ? 8 : 4; let a = [0, 4.25, 0]; for (let i = 1; i <= N; i++) { const t = Math.PI * i / N, c = [0, 4.25 + Math.sin(t) * .42, -l * (.42 - Math.cos(t) * .42)]; m.barra('farol', a, c, .035, fino ? 6 : 3); a = c; }
    m.cil('farol', 0, 3.98, -l * .84, .3, .07, .2, fino ? 12 : 6); m.cil('lampara', 0, 3.90, -l * .84, .15, .2, .09, fino ? 10 : 5); if (fino) m.barra('farol', [0, 3.3, 0], [0, 3.3, -l * .7], .018, 4); }); }
  if (!fino) for (let i = 0; i < 16; i++) { const s = 14 + i * (FIN - 28) / 15, l = i % 2 ? -1 : 1, b = P(s, l * (ancho(s) / 2 - 1.25), 0); m.cil('maceta', b[0], b[1], b[2], .72, .92, .9, 7); }
  if (!fino) return;
  // macetones con palma joven, bancas y botes
  const palma = (s, l, k) => { const b = P(s, l * (ancho(s) / 2 - 1.3), 0), h = 1.5 + .7 * ((k * 37 % 11) / 11), az = k * 2.4; m.en({ x: b[0], y: b[1], z: b[2], ry: az }, () => { m.torno('maceta', 0, 0, 0, [[.01, 0], [.70, 0], [.92, .92], [.80, .92], [.78, .78], [.01, .78]], 14); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; m.barra('planta', [Math.cos(a) * .3, .78, Math.sin(a) * .3], [Math.cos(a) * .62, 1.08, Math.sin(a) * .62], .12, 3, .01); } m.barra('tronco', [0, .7, 0], [.06, .8 + h, .03], .07, 6, .045);
    const G = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + .3, c = Math.cos(a), z = Math.sin(a), y0 = .8 + h, L = 1.25 + .2 * (i % 3), p = [[0, y0, 0], [c * L * .5 + .06, y0 + .5 - .06 * (i % 3), z * L * .5], [c * L * 1.05, y0 + .12 - .12 * (i % 2), z * L * 1.05]], n = [-z * .13, 0, c * .13], A = p[1].map((v, j) => v + n[j]), B = p[1].map((v, j) => v - n[j]); for (const t of [[p[0], A, B], [A, p[2], B]]) { G.push(...t[0], ...t[1], ...t[2]); G.push(...t[0], ...t[2], ...t[1]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); m.add(g, 'hoja'); }); };
  const banca = (s, l) => { const b = P(s, l * (ancho(s) / 2 - .75), 0); m.en({ x: b[0], y: b[1], z: b[2], ry: RUMBO(s) + (l > 0 ? Math.PI : 0) }, () => { for (const z of [-.12, .06, .24]) m.caja('banca', 0, .42, z, 1.7, .035, .15); for (const [y, z] of [[.56, -.24], [.74, -.30]]) m.caja('banca', 0, y, z, 1.7, .14, .035); for (const x of [-.72, .72]) { m.caja('farol', x, 0, .22, .05, .42, .05); m.caja('farol', x, 0, -.18, .05, .84, .05); m.caja('farol', x, .60, .02, .05, .04, .46); } }); };
  FAROLES.slice(0, 11).forEach(([s], i) => { const d = (FIN - 22) / 11; palma(s + d * .30, -1, i); banca(s + d * .52, -1); if (i % 2) palma(s + d * .74, -1, i + 20); else { const b = P(s + d * .12, -(ancho(s) / 2 - .75), 0); m.caja('farol', b[0], b[1], b[2], .9, .95, .45, RUMBO(s)); } palma(s + d * .45, 1, i + 40); if (i % 3 === 1) banca(s + d * .75, 1); });
}
