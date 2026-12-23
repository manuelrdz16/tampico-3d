// La Rueda de Tampico (2023), junto a la Laguna del Carpintero.
// Centro: centroide de la huella de Overture b6747420 (Microsoft). Plano de la rueda paralelo al eje del Blvd. Fidel Velázquez en Overture (azimut 347).
// 50 m de alto, 46 m de diámetro, 32 cabinas y disco de 8 m son cifras publicadas; anillos, radios y marcos se midieron en fotografía.
// Marco local: +X sur (a lo largo de la rueda), +Z poniente (lado del bulevar), Y arriba.
import { THREE } from '../kit.mjs';
import { terreno, tris, manto, cortina, guarnicion, barandal, palma, vara, fondo, FONDO } from '../palacio-municipal/entorno.mjs';
import { limpia } from '../edificio-la-luz/modelo.mjs';

export const paneles = {
  acero: { color: '#ECEDEA', rugosidad: .45, metal: .1 },
  disco: { color: '#C9CCCE', rugosidad: .5 },
  vinil_verde: { color: '#B5C93A', rugosidad: .5 },
  vinil_rosa: { color: '#D893AE', rugosidad: .5 },
  vidrio: { color: '#BCCFD6', rugosidad: .15, metal: .1 },
  naranja: { color: '#D66F24', rugosidad: .85 },
  plataforma: { color: '#B9B6AE', rugosidad: .9 },
  piso: { color: '#A97A68', rugosidad: .92 },
  vinil_azul: { color: '#3E9FA8', rugosidad: .5 },
  oscuro: { color: '#2B2D30', rugosidad: .6 },
  luz: { color: '#F4EFDD', rugosidad: .35 },
  follaje: { color: '#6B8A45', rugosidad: .9 },
};
export const ficha = {
  name: 'La Rueda de Tampico', center: [-97.859204, 22.229941], height_m: 50,
  height_source: 'https://www.elmanana.com/tamaulipas/tampico/se-eterniza-construccion-de-la-rueda-de-la-fortuna/5551795', author: 'Tampico 3D',
  extra: { altura_tipo: 'publicada', incluye: 'Del suelo al punto más alto del aro exterior, donde cuelgan las cabinas.', huellas: ['b6747420-76c6-4b1c-92ec-93bb21bb83fa'] },
};
const N = 32, H = 26.9, R = 23, AZ = 167 * Math.PI / 180, B = 1.5, ANI = [4.7, 7.6, 10.6, 13.6, 17.1, 20.25, R];

/** Giro del marco local y desnivel del terreno (m) en ese marco. */
export const GIRO = Math.atan2(Math.cos(AZ), Math.sin(AZ));
export const suelo = terreno(-40, 20, -40, 10, [[-2.67, -2.67, -2.67, -2.67, -2.67], [-2.67, -1.9, -1.7, -1.8, -2.05], [-.37, -.27, -.37, -.27, -.35], [.21, -.19, -.27, -.23, -.18], [.39, .14, 0, .03, .12], [.73, .63, .52, .49, .54], [1.14, 1.05, .96, .92, .98], [1.52, 1.39, 1.32, 1.29, 1.34], [1.83, 1.7, 1.63, 1.61, 1.64]]);
export function construir(m, nivel) { m.en({ ry: GIRO }, () => rueda(m, nivel === 1)); fondo(m, nivel === 1 ? FONDO : 0); limpia(m); }
/** Barra sin tapas, para las piezas finas cuyos extremos quedan dentro de un nudo. */
function tubo(m, panel, a, b, r, lados) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, lados, 1, true); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); m.add(g, panel, lados < 5 ? 1 : 50); }

function rueda(m, fino) {
  const W = 'acero', p = (r, i, z) => { const a = i / N * 2 * Math.PI; return [r * Math.sin(a), H + r * Math.cos(a), z]; }, t = (a, b, r, l = fino ? 4 : 3) => tubo(m, W, a, b, r, l);
  for (let i = 0; i < N; i++) {
    for (const z of [-B, B]) {
      t(p(1.3, i, z), p(R, i, z), fino ? .075 : .1, fino ? 5 : 3);                                        // radio
      ANI.forEach((r, k) => { t(p(r, i, z), p(r, i + 1, z), k === 6 ? (fino ? .06 : .08) : (fino ? .045 : .065)); // anillos poligonales
        if (k && (fino || k > 3)) for (const s of [0, 1]) t(p(ANI[k - 1], i + s, z), p(r, i + 1 - s, z), fino ? .014 : .03, 3); }); // tensores en X
    }
    ANI.forEach((r, k) => { const z = k % 2 ? B : -B; if (k < 6) t(p(r, i, -B), p(r, i, B), fino ? .045 : .06); if (k) t(p(ANI[k - 1], i, z), p(r, i, -z), fino ? .04 : .06); // alma en zigzag de cada radio
      if (fino) for (const s of [-B, B]) m.en({ x: p(r, i, 0)[0], y: p(r, i, 0)[1], z: s }, () => m.add(new THREE.OctahedronGeometry(k === 6 ? .13 : .15, 0), W, 1)); });
    (fino ? cabina : gondola)(m, i, p(R, i, 0), fino);
  }
  // Pistas circulares lisas del aro, dos por cara
  for (const z of fino ? [-B - .22, -B + .22, B - .22, B + .22] : [-B, B]) for (const r of fino ? [20.05, 20.5] : [20.25]) m.en({ y: H, z }, () => m.add(new THREE.TorusGeometry(r, fino ? .065 : .12, 4, 64), W, 50));
  // Eje, masa y disco
  const eje = (panel, z0, z1, r, l) => m.barra(panel, [0, H, z0], [0, H, z1], r, l);
  eje(W, -5.9, 5.9, .75, fino ? 28 : 12); eje(W, -2, 2, 1.25, fino ? 36 : 16); for (const z of [-B, B]) eje(W, z - .12, z + .12, 1.7, fino ? 48 : 20);
  eje('disco', 6.25, 6.6, 4, fino ? 72 : 32); eje(W, -6.1, -5.7, 1.3, fino ? 32 : 14);
  if (fino) { for (let k = -7; k <= 7; k++) { const u = k * .53, s = Math.sqrt(16 - u * u) - .05; m.caja('plataforma', u, H - s, 6.61, .035, 2 * s, .04); m.caja('plataforma', 0, H + u - .017, 6.61, 2 * s, .035, .04); }
    m.en({ y: H, z: 6.42 }, () => m.add(new THREE.TorusGeometry(4.02, .09, 8, 72), W, 50)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; m.barra(W, [.7 * Math.cos(a), H + .7 * Math.sin(a), 5.4], [3.3 * Math.cos(a), H + 3.3 * Math.sin(a), 6.28], .06, 6); } }
  // Marcos en A, uno por cara: dos patas y poste central, con tres niveles de travesaños
  const l1 = fino ? 18 : 8, l2 = fino ? 10 : 5, y0 = H - .5, pata = (g, y, z) => { const u = (y0 - y) / (y0 - .8); return [g * (.9 + 13.1 * u), y, z * (5.1 + 1.4 * u)]; };
  for (const z of [-1, 1]) {
    for (const g of [-1, 1]) { m.barra(W, pata(g, .75, z), pata(g, y0 + .4, z), .48, l1, .42); const f = pata(g, 0, z); m.caja('plataforma', f[0], 0, f[2], 2.4, .55, 2.4); m.caja('plataforma', f[0], .55, f[2], 1.6, .35, 1.6); if (fino) { m.barra(W, pata(g, .95, z), pata(g, 1.12, z), .72, 16); for (const y of [9.6, 17]) m.barra(W, pata(g, y, z), pata(g, y + .3, z), .56, 18); } }
    m.barra(W, [0, .5, 6.5 * z], [0, H - .6, 5.1 * z], .4, l1);
    m.caja(W, 0, H - 1.2, 5.1 * z, 2.9, 2.1, .95);
    for (const [y, d, r] of [[21.2, 3.2, .2], [16.2, 3.6, .24], [8.7, 3.4, .3]]) { const c = [0, y - d, z * (5.1 + 1.4 * (y0 - y + d) / (y0 - .8))];
      m.barra(W, pata(-1, y, z), pata(1, y, z), r, l2);
      for (const g of [-1, 1]) { m.barra(W, pata(g, y, z), c, r * .72, l2); if (fino && y < 20) { const q = pata(g, y, z), h = [q[0], y - d, c[2]]; q[0] -= g * .5; h[0] = q[0]; m.barra(W, q, h, r * .6, 8); m.barra(W, h, c, r * .6, 8); m.barra(W, [q[0], y - d + .1, h[2]], [c[0], y - d - 1.1, c[2]], r * .45, 8); } } }
  }
  base(m, fino);
}

function gondola(m, i, [x, y], fino) { // canasta esférica colgada del aro, con casco blanco, franja de vinil y burbuja clara
  const W = 'acero', n = fino ? 14 : 8, r = 1.15, c = y - 1.3, v = i % 4 === 1 ? 'vinil_rosa' : i % 2 ? W : 'vinil_verde', L = (panel, a0, a1, k, f = 1) => { const P = []; for (let j = 0; j <= k; j++) { const a = a0 + (a1 - a0) * j / k; P.push([Math.max(0, r * f * Math.cos(a)), r * f * Math.sin(a)]); } if (a1 < 1.5) P.push([0, P.at(-1)[1]]); if (a0 > -1.5) P.unshift([0, P[0][1]]); m.torno(panel, x, c, 0, P, n, 45); };
  L(W, -Math.PI / 2, -.72, fino ? 4 : 2); L(v, -.74, -.12, fino ? 3 : 1, 1.01); L('vidrio', -.12, Math.PI / 2, fino ? 6 : 3, .97);
  tubo(m, W, [x, y, -B], [x, y, B], fino ? .07 : .09, fino ? 8 : 3);
  if (fino) { m.torno(W, x, c - .16, 0, [[1.13, 0], [1.2, 0], [1.2, .09], [1.13, .09]], n, 20); m.cil(W, x, c + 1.05, 0, .22, .14, .3, 10);
    for (let k = 0; k < 3; k++) m.en({ x, y: c, ry: k * Math.PI / 3 }, () => m.add(new THREE.TorusGeometry(1.135, .025, 3, 8, Math.PI), W, 50)); }
}

/** Cabina del nivel cercano: casco blanco, burbuja clara con vinilos, dos accesos abiertos y su número (no hay 13). */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function cifra(m, panel, d, x, h) { const w = h * .5, t = h * .16, C = { a: [0, h - t / 2, w, t], g: [0, h / 2, w, t], d: [0, t / 2, w, t], f: [-w / 2, h * .74, t, h * .52], b: [w / 2, h * .74, t, h * .52], e: [-w / 2, h * .26, t, h * .52], c: [w / 2, h * .26, t, h * .52] }; for (const s of SEG[d]) { const [u, v, a, b] = C[s], g = new THREE.PlaneGeometry(a, b); g.translate(x + u, v, 0); m.add(g, panel); } }
function cabina(m, i, [x, y]) {
  const W = 'acero', r = 1.15, n = 12, V = ['vinil_verde', 'vinil_rosa', 'vinil_verde', 'vinil_azul'], v = V[i % 4], v2 = V[(i + 1) % 4], num = i < 12 ? i + 1 : i + 2;
  tubo(m, W, [x, y, -B], [x, y, B], .07, 6);
  m.en({ x, y: y - 1.3 }, () => {
    const parte = (panel, f, a0, a1, e0, e1, ka, ke) => m.add(new THREE.SphereGeometry(r * f, ka, ke, a0, a1 - a0, Math.PI / 2 - e1, e1 - e0), panel, 50), P = Math.PI, H0 = P / 2 - .52, H1 = P / 2 + .52; // phi de three: +X = pi, +Z = pi/2
    parte(W, 1, 0, 2 * P, -P / 2, -.16, n, 4);
    m.torno(W, 0, 0, 0, [[.98, .0], [.98, -.62], [0, -.62]].reverse().map(p => p), n, 20); // piso y pared interior
    m.torno(W, 0, -.2, 0, [[1.13, 0], [1.2, .04], [1.13, .09]], n, 80);
    for (const q of [0, P]) { const a = q + H1 - P, b = q + H0; parte('vidrio', .985, a, b, -.12, .95, 5, 3); parte(v, 1.0, a, b, -.1, .16, 5, 1); parte(v2, 1.0, a + .25, a + 1.15, .2, .62, 2, 1); parte(v, 1.0, b - .8, b - .15, .34, .78, 2, 1); }
    parte('vidrio', .985, 0, 2 * P, .95, P / 2, n, 2); parte(W, 1.0, 0, 2 * P, .9, .99, n, 1);
    for (const a of [H0, H1, H0 + P, H1 + P]) { const f = e => [-r * Math.cos(a) * Math.cos(e), r * Math.sin(e), r * Math.sin(a) * Math.cos(e)]; for (let k = 0; k < 3; k++) vara(m, W, f(-.14 + k * .36), f(-.14 + (k + 1) * .36), .03, 3); }
    for (const q of [-1, 1]) m.caja(v, q * .56, -.62, 0, .36, .42, .84); m.cil(W, 0, -.62, 0, .04, .04, .62, 5); m.cil(W, 0, -.02, 0, .24, .24, .04, 8);
    m.cil(W, 0, 1.08, 0, .24, .12, .26, 8);
    for (const q of [0, P]) m.en({ ry: q }, () => m.en({ y: -.62 * r, z: .8 * r, rx: .66 }, () => { const d = String(num), h = .36; [...d].forEach((c, k) => cifra(m, 'oscuro', c, (k - (d.length - 1) / 2) * h * .82, h)); }));
  });
}

function base(m, fino) {
  const O = 'naranja', G = 'plataforma', W = 'acero', el = [...Array(fino ? 48 : 24)].map((_, i, a) => [19.5 * Math.cos(i / a.length * 2 * Math.PI), 1 + 11.5 * Math.sin(i / a.length * 2 * Math.PI)]);
  if (!fino) m.prisma('piso', el, 0, .12); else entorno(m);
  // Local y andén: dos cuerpos con una ranura por donde pasan las cabinas
  const oeste = [[-10, 1.9], [10.5, 1.9], [10.5, 5.2], [6.4, 8.6], [1.3, 6.6], [-2.6, 5.2], [-10, 4.7]], este = [[-10, -5], [10.5, -5], [10.5, -1.9], [-10, -1.9]];
  for (const h of [oeste, este]) { const cx = h.reduce((s, q) => s + q[0], 0) / h.length, cz = h.reduce((s, q) => s + q[1], 0) / h.length, vuelo = h.map(q => [cx + (q[0] - cx) * 1.025, q[1] + Math.sign(q[1] - cz) * (Math.abs(q[1]) < 2 ? 0 : .25)]);
    m.prisma(O, h, 0, 2.3); m.prisma(fino ? W : G, vuelo, 2.3, .28); if (fino) { cortina(m, O, h, () => .02, () => -.6, 30); m.prisma(G, h, 2.58, .03); }
    const E = vuelo.map((q, i) => [q, vuelo[(i + 1) % vuelo.length]]).filter(([a, b]) => Math.abs(a[1]) > 2 || Math.abs(b[1]) > 2);
    for (const [a, b] of E) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (fino ? 1.3 : 3.5))); for (const y of fino ? [2.95, 3.3, 3.65] : [3.1, 3.65]) tubo(m, W, [a[0], y, a[1]], [b[0], y, b[1]], fino ? .03 : .045, fino ? 5 : 3); for (let i = 0; i < n; i++) { const u = i / n; tubo(m, W, [a[0] + (b[0] - a[0]) * u, 2.55, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * u, 3.67, a[1] + (b[1] - a[1]) * u], fino ? .035 : .05, fino ? 5 : 3); } } }
  m.prisma(G, [[-10.2, -1.9], [10.7, -1.9], [10.7, 1.9], [-10.2, 1.9]], 0, 1);
  // Escalera hacia el bulevar
  const n = fino ? 14 : 5; for (let i = 0; i < n; i++) m.caja(G, -2.9, 0, 5 + (i + .5) * 5 / n, 2.4, 2.58 * (1 - (i + .5) / n) + .1, 5 / n + .01);
  for (const g of [-1, 1]) { tubo(m, W, [-2.9 + g * 1.2, 3.6, 5.1], [-2.9 + g * 1.2, 1.1, 10], .045, fino ? 6 : 3); m.barra(W, [-2.9 + g * 1.2, 0, 10], [-2.9 + g * 1.2, 1.12, 10], .05, fino ? 8 : 4); }
  if (fino) for (const g of [-1, 1]) for (let k = 1; k < 5; k++) { const t = k / 5, z = 5.1 + 4.9 * t, y = 2.68 - 2.58 * t; vara(m, W, [-2.9 + g * 1.2, y, z], [-2.9 + g * 1.2, 3.6 - 2.5 * t, z], .025, 4); }
  // Caseta cilíndrica al norte y su anexo
  m.cil(O, -16.6, 0, -3.2, 3, 3, 6.8, fino ? 40 : 16); m.cil(G, -16.6, 6.6, -3.2, 2.75, 2.75, .24, fino ? 40 : 16); if (!fino) m.caja(O, -13.2, 0, -2.4, 3.6, 4.6, 3.4);
  if (fino) { // anexo de dos pisos: abajo muro naranja, arriba cancel iluminado con losa blanca volada (foto 02)
    m.caja(O, -13.2, 0, -2.4, 3.6, 2.9, 3.4); m.caja('luz', -13.1, 2.9, -2.4, 3.3, 1.45, 3.1); m.caja(W, -12.8, 4.35, -2.4, 4.4, .75, 4.2); m.caja(W, -13.1, 2.86, -2.4, 3.7, .12, 3.5); for (const x of [-14.7, -13.6, -12.5, -11.45]) for (const z of [-.83, -3.97]) m.caja('oscuro', x, 2.95, z, .07, 1.4, .07); for (const z of [-2.9, -1.9]) m.caja('oscuro', -11.43, 2.95, z, .07, 1.4, .07);
    m.torno(W, -16.6, 6.78, -3.2, [[2.8, 0], [3.08, 0], [3.08, .1], [2.8, .1]], 40, 20); m.en({ x: -16.6, z: -3.2, ry: .15 }, () => { m.caja('oscuro', 0, .05, 2.97, 1.7, 2.25, .1); m.caja(O, 0, .1, 3.0, .06, 2.15, .1); m.caja(W, 0, 2.32, 3.0, 1.9, .1, .16); });
    cortina(m, O, Array.from({ length: 24 }, (_, k) => [-16.6 + 3 * Math.cos(k / 12 * Math.PI), -3.2 + 3 * Math.sin(k / 12 * Math.PI)]), () => .02, () => -.7);
    m.en({ z: -2.2 }, () => m.placa(O, [[-23.6, -.4], [-19.3, -.4], [-19.3, 4.4], [-22.4, 3.4]], .35)); // muro en talud junto al cilindro
    m.caja('vidrio', -13.2, .1, -.68, 1.1, 2.2, .08); m.caja('vidrio', 8.4, .2, 6.98, 1.5, 1.9, .1, .69); for (const x of [-7.5, -5]) m.caja('vidrio', x, .8, 5.02, 1.4, 1.1, .1, -.07); m.caja('vidrio', 10.52, .1, 3.5, .1, 2.1, 1.1); }
}

/** Plaza de adoquín rojizo, malecón con barandal, luminarias y palmas: solo en el nivel cercano. */
function entorno(m) {
  const S = suelo, G = 'plataforma', W = 'acero', plaza = []; for (let i = 0; i <= 30; i++) { const a = -.12 + i / 30 * (Math.PI + .24); plaza.push([21.5 * Math.cos(a), 1.5 + 14 * Math.sin(a)]); } plaza.push([-21.5, -8.5], [12.6, -8.5], [12.6, -3.6]);
  manto(m, 'piso', plaza, S, .1, { paso: 5 }); guarnicion(m, G, plaza.slice(0, 31), S, { alto: .16, ancho: .22, paso: 5, lado: -1 });
  for (const g of [-1, 1]) for (const z of [-1, 1]) { const x = g * 14, q = z * 6.5; const y = Math.max(0, S(x, q)); m.caja(G, x, -.7, q, 2.4, 1.25 + y, 2.4); if (z > 0) m.caja('oscuro', x, y + .14, q + 1.2, 1, .36, .05); }
  // malecón: losa a nivel, cordón y muro que baja al agua
  const O = [[-33, -24.6], [-30, -25.3], [-3, -27.7], [34, -28.6]], I = O.map(([x, z]) => [x, z + 7]), y = -.2 - (FONDO === 0 ? -.35 : 0), h = () => y;
  manto(m, G, [...O, ...I.reverse()], h, 0, { hondo: null }); cortina(m, G, [...O, ...I], h, (x, z) => z < -22 ? -1.45 : y - .5);
  guarnicion(m, W, O, h, { alto: .16, ancho: .35, hondo: .1, lado: 1 }); barandal(m, W, O.map(([x, z]) => [x, z + .18]), () => y + .16, { barras: [.95, .62, .3], paso: 2.4, r: .035, rp: .045 });
  const P = []; for (let x = -30; x < 34; x += 4) { const z = x < -3 ? -25.3 - (x + 30) / 27 * 2.4 : -27.7 - (x + 3) / 37 * .9; P.push([x - .03, y + .012, z + .4], [x - .03, y + .012, z + 6.9], [x + .03, y + .012, z + 6.9], [x - .03, y + .012, z + .4], [x + .03, y + .012, z + 6.9], [x + .03, y + .012, z + .4]); } tris(m, 'piso', P);
  for (const [x, z] of [[-25, -19.7], [-7, -21.3], [11, -22], [28, -22.4]]) { m.torno(W, x, y, z, [[.16, -.1], [.16, .35], [.08, .42], [.05, 6.8]], 6, 50); vara(m, W, [x, y + 6.7, z], [x, y + 7.0, z - 1.3], .035, 4); m.caja('luz', x, y + 6.93, z - 1.45, .22, .1, .55); }
  for (const [x, z, a, g] of [[-25, 13, 6.2, 0], [-13.5, 17.6, 5.4, 1], [1.5, 19, 5.8, 2], [9, 20.4, 5.2, .5], [16, 19.4, 5.6, 1.6]]) palma(m, { tronco: G, hoja: 'follaje' }, x, S(x, z), z, a, g);
}
