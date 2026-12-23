// Pirámide de Las Flores, Tampico (cultura huasteca, 1000 a 1250 d. C.).
// Planta: de la mancha Overture e86372f6 (Microsoft) se leen el lado oriente (32.2 m), el lado sur (25.7 m) y el giro (14.9 grados)
// del techo protector, y el patio triangular hacia Chairel. El montículo va centrado bajo el techo. Posición: +-3 m.
// Ejes locales: -x = frente (OSO, calle Chairel), z = SSE. y=0 es el fondo del foso, al pie del montículo; andador y patio en y=1.2.
import { THREE } from '../kit.mjs';

export const paneles = {
  lamina: { color: '#A4534A', rugosidad: .6, metal: .15 },
  translucida: { color: '#E2D6AE', rugosidad: .35 },
  lamina_interior: { color: '#C3C4C0', rugosidad: .6, metal: .2 },
  armadura: { color: '#2A4E93', rugosidad: .5, metal: .3 },
  muro: { color: '#ECEAE4', rugosidad: .85 },
  tierra: { color: '#9C7D57', rugosidad: 1 },
  cal: { color: '#C4B9A8', rugosidad: .95 },
  adoquin: { color: '#B07E72', rugosidad: .95 },
  reja: { color: '#26282B', rugosidad: .5, metal: .4 },
  planta: { color: '#4F7A35', rugosidad: .9 },
  junta: { color: '#8E6157', rugosidad: 1 },
  verde: { color: '#2F5A33', rugosidad: .5, metal: .2 },
};
const CUMBRE = 11, ALERO = 7.1, MONTE = 6, PISO = 1.2;
export const ficha = {
  name: 'Pirámide de Las Flores', center: [-97.876821, 22.249497], height_m: CUMBRE,
  height_source: 'https://www.inah.gob.mx/zonas/zona-arqueologica-piramide-las-flores', author: 'Tampico 3D',
  extra: { altura_tipo: 'estimada', altura_monumento_m: 6, altura_monumento_tipo: 'publicada', diametro_publicado_m: 36, incluye: 'El montículo mide 6 m de alto (publicado por el INAH, con 36 m de diámetro en la base). El máximo del modelo, 11 m, es la cumbrera de la cubierta metálica que lo protege: estimación propia de Tampico 3D por comparación con el montículo en fotografías, margen de +-1.5 m. Del montículo se modela lo visible dentro del foso, unos 21 x 26 m.' },
};

/** Ruido suave y repetible. */
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, f = t => t * t * (3 - 2 * t), h = (a, b) => rnd(a * 13.37 + b * 71.9); return (h(X, Y) * (1 - f(u)) + h(X + 1, Y) * f(u)) * (1 - f(v)) + (h(X, Y + 1) * (1 - f(u)) + h(X + 1, Y + 1) * f(u)) * f(v) - .5; };
const malla = (m, panel, P, pliegue = 40) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); m.add(g, panel, pliegue); };
/** Hexaedro a partir de 4 puntos de base y 4 de tapa (antihorarios vistos desde arriba en x,-z). */
function hexa(m, panel, b, t, pliegue = 25) { const P = [], q = (a, c, d, e) => P.push(a, c, d, a, d, e); q(t[0], t[1], t[2], t[3]); q(b[3], b[2], b[1], b[0]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(b[i], b[j], t[j], t[i]); }
  let v = 0; for (let j = 0; j < P.length; j += 3) { const [a, c, d] = [P[j], P[j + 1], P[j + 2]]; v += a[0] * (c[1] * d[2] - c[2] * d[1]) - a[1] * (c[0] * d[2] - c[2] * d[0]) + a[2] * (c[0] * d[1] - c[1] * d[0]); } if (v < 0) for (let j = 0; j < P.length; j += 3) [P[j + 1], P[j + 2]] = [P[j + 2], P[j + 1]]; malla(m, panel, P, pliegue); }
/** Piedra irregular apoyada en el suelo. */
function piedra(m, panel, x, z, a, h, f, giro, sem, det) { let g = new THREE.IcosahedronGeometry(1, det); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = 1 + .5 * ruido(v.x * 2 + sem, v.y * 2 + v.z * 1.7 + sem); p.setXYZ(i, v.x * k * a / 2, Math.max(0, v.y * k * h * .62 + h * .38), v.z * k * f / 2); } g.rotateY(giro); g.translate(x, .015, z); m.add(g, panel, 45); }
const varilla = (m, panel, a, b, r, lados = 4) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, lados, 1, true); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); m.add(g, panel, 60); };

/** Rectángulo plano de cara a +Z. */
function cuad(m, panel, x, y, z, w, h, giro = 0) { const g = new THREE.PlaneGeometry(w, h); g.rotateZ(giro); g.translate(x, y, z); m.add(g, panel); }
const LETRAS = { L: [[0, 6, 0, 0], [0, 0, 4, 0]], A: [[0, 0, 2, 6], [2, 6, 4, 0], [.8, 2.2, 3.2, 2.2]], S: [[4, 6, 0, 6], [0, 6, 0, 3], [0, 3, 4, 3], [4, 3, 4, 0], [4, 0, 0, 0]], F: [[0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3]], O: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 0], [4, 0, 0, 0]], R: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 3], [4, 3, 0, 3], [1.6, 3, 4, 0]], E: [[0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3], [0, 0, 4, 0]], Z: [[0, 6, 4, 6], [4, 6, 0, 0], [0, 0, 4, 0]], N: [[0, 0, 0, 6], [0, 6, 4, 0], [4, 0, 4, 6]], Q: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 0], [4, 0, 0, 0], [2.4, 1.8, 4.4, -.6]], U: [[0, 6, 0, 0], [0, 0, 4, 0], [4, 0, 4, 6]], G: [[4, 6, 0, 6], [0, 6, 0, 0], [0, 0, 4, 0], [4, 0, 4, 3], [4, 3, 2.2, 3]], I: [[2, 0, 2, 6]], C: [[4, 6, 0, 6], [0, 6, 0, 0], [0, 0, 4, 0]], P: [[0, 0, 0, 6], [0, 6, 4, 6], [4, 6, 4, 3], [4, 3, 0, 3]], T: [[0, 6, 4, 6], [2, 6, 2, 0]], M: [[0, 0, 0, 6], [0, 6, 2, 2.6], [2, 2.6, 4, 6], [4, 6, 4, 0]], D: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 1], [4, 1, 3, 0], [3, 0, 0, 0]] };
/** Texto de trazos rectos centrado en x, con base en y y altura h. */
function letrero(m, panel, texto, x, y, h, z, w) { const k = h / 6, paso = 5.7 * k, x0 = x - (texto.length * paso - 1.7 * k) / 2; [...texto].forEach((c, i) => (LETRAS[c] ?? []).forEach(([a, b, d, e]) => cuad(m, panel, x0 + i * paso + (a + d) / 2 * k, y + (b + e) / 2 * k, z, Math.hypot(d - a, e - b) * k + h * w, h * w, Math.atan2(e - b, d - a)))); }
/** Mata de hojas largas (crotones y dracenas del andador, fotos 01 y 03). */
function mata(m, x, y, z, alto, sem, panel = 'planta', n = 16) { const V = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + sem, b = .2 + rnd(sem + i) * .62, l = alto * (.6 + .5 * rnd(sem * 3 + i)), w = .05 + alto * .05, h0 = alto * .35 * rnd(sem * 7 + i), c = Math.cos(a), s = Math.sin(a), me = [c * l * Math.sin(b) * .55, h0 + l * Math.cos(b) * .75, s * l * Math.sin(b) * .55], fi = [c * l * Math.sin(b), h0 + l * Math.cos(b) * .85, s * l * Math.sin(b)], A = [me[0] - s * w, me[1], me[2] + c * w], B = [me[0] + s * w, me[1], me[2] - c * w], O = [0, h0, 0]; V.push(O, A, B, B, A, fi, O, B, A, B, fi, A); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V.flat(), 3)); g.translate(x, y, z); m.add(g, panel, 10); }
/** Mobiliario, fotografías, plantas, juntas del adoquín y puerta: solo de cerca. */
function detalles(m, V, foso, X, Z) {
  // juntas del adoquín en el patio: hiladas a lo largo y cortes alternados
  const y = PISO + .046, borde = x => { const t = (x + 24.2) / (24.2 - X); return -11.3 + (Z + 11.3) * t - .25; }, fin = x => x < -14.6 ? borde(x) : Math.min(borde(x), 13), linea = (x, z, a, b) => { const g = new THREE.PlaneGeometry(a, b); g.rotateX(-Math.PI / 2); g.translate(x, y, z); m.add(g, 'junta'); };
  for (let i = 0, x = -22.8; x < -14.75; x += .42, i++) { const z0 = -Z + .2, z1 = fin(x); linea(x, (z0 + z1) / 2, .018, z1 - z0); for (let z = z0 + (i % 2) * .42; z < fin(x + .42) - .1; z += .84) linea(x + .21, z, .42, .018); }
  // fotografías enmarcadas en las bardas (foto 01)
  const foto = (x, z, ry, k) => m.en({ x, y: PISO + .72, z, ry }, () => { m.caja('reja', 0, 0, 0, 2.5, 1.3, .05); cuad(m, 'lamina_interior', 0, .65, .035, 2.38, 1.18); cuad(m, 'muro', -.35 + k * .3, .82, .04, 1.3, .55, .12 - k * .1); cuad(m, 'reja', .3 - k * .35, .5, .045, 1.1, .3, -.18 + k * .14); cuad(m, 'cal', 0, .16, .05, 2.3, .16); });
  for (const [k, x] of [-8.4, -4.2, 3.6].entries()) foto(x, -Z + .24, 0, k % 2); for (const [k, x] of [-5.2, .4, 5.4].entries()) foto(x, Z - .24, Math.PI, k % 2);
  // cédulas inclinadas sobre poste (foto 03; el INAH las da en español e inglés)
  for (const [x, z, g] of [[-9.6, -14.3, 0], [4.5, -14.3, 0], [-9.2, 14.3, Math.PI], [-15.6, 2.5, -Math.PI / 2]]) m.en({ x, y: PISO, z, ry: g }, () => { m.cil('reja', 0, 0, 0, .04, .04, .95, 8); m.en({ y: .93, rx: .62 }, () => { m.caja('verde', 0, 0, 0, .95, .62, .035); cuad(m, 'muro', 0, .31, .022, .87, .54); cuad(m, 'verde', 0, .5, .028, .7, .06); for (const [d, w] of [[.4, .72], [.33, .66], [.26, .72], [.19, .5]]) cuad(m, 'reja', (w - .72) / 2, d, .028, w, .018); cuad(m, 'cal', .2, .12, .03, .3, .1); }); });
  // macetas rojas y plantas al pie de las columnas
  for (const [i, [x, z]] of [[-11.2, Z - 1.05], [-7.3, Z - 1.05], [-10.1, Z - 1.05], [-11.2, -Z + 1.05], [-7.4, -Z + 1.05], [-5, -Z + 1.05], [7.6, -Z + 1.05], [12.2, 9.5], [12.2, -7]].entries()) { m.cil('lamina', x, PISO, z, .2, .3, .42, 10); m.cil('tierra', x, PISO + .4, z, .27, .27, .03, 10); mata(m, x, PISO + .4, z, 1.25 + .5 * rnd(i + 3), i * 1.7 + 1, 'planta', 18); if (i % 2 === 0) mata(m, x + .1, PISO + .7, z, 1, i * 2.3 + 4, 'lamina', 9); }
  // enredadera en la columna suroeste (foto 01)
  for (let k = 0; k < 9; k++) mata(m, -12.3 + .24 * Math.cos(k * 2.1), PISO + .5 + k * .5, Z - .35 - .24 - .05 * (k % 2), .6, k * 3.1 + 2, 'planta', 8);
  // puerta de reja negra, de dos hojas abiertas hacia el patio, entre dos pilares más altos
  const A = V(.1), B = V(.19), g = -Math.atan2(B[1] - A[1], B[0] - A[0]), L = Math.hypot(B[0] - A[0], B[1] - A[1]); m.en({ x: A[0] + .12, y: PISO, z: A[1], ry: g }, () => { for (const x of [0, L]) { m.caja('muro', x, 0, 0, .46, 2.95, .46); m.caja('muro', x, 2.95, 0, .56, .1, .56); }
    for (const [x, s] of [[.25, 1], [L - .25, -1]]) m.en({ x, ry: s * -1.25 * -1 }, () => { const w = L / 2 - .3; for (const yy of [.1, 1.15, 2.2]) m.caja('reja', s * w / 2, yy, 0, w, .05, .05); m.caja('reja', s * w / 2, .15, 0, w - .06, 1, .02); for (let i = 0; i <= 7; i++) m.caja('reja', s * w * i / 7, .1, 0, .03, 2.15, .03); }); });
  // grava suelta frente al bloque y al pie de la cal (foto 01)
  for (let i = 0; i < 46; i++) { const a = rnd(i * 3.3) * 5 - 2.5 + Math.PI, q = i < 18 ? [-14.2 + rnd(i) * .7, 1.6 + rnd(i + 50) * 1.1] : [.8 + Math.cos(a) * 11.2, Math.sin(a) * 13.1]; if (i >= 18 && (q[0] < -13.4 || Math.abs(q[1]) < 4.6 && q[0] < 0)) continue; const d = .09 + rnd(i + 9) * .16; m.en({ y: .16 }, () => piedra(m, 'cal', q[0], q[1], d * 1.3, d, d, i, i * 2.1, 0)); }
  // canalón y bajantes a los lados de la cubierta (inferidos: la foto 03 solo deja ver el borde)
  for (const s of [-1, 1]) for (const x of [-12.3, 12.3]) m.cil('muro', x + (x < 0 ? .32 : -.32), PISO, s * (Z - .35), .055, .055, ALERO - PISO - .35, 8);
}

export function construir(m, nivel) {
  const D = nivel === 1, X = 12.85, Z = 16.1;                    // medio techo: 25.7 x 32.2 m
  m.en({ ry: 14.9 * Math.PI / 180 }, () => {
    /* ---- suelo del foso, andador y patio ---- */
    const foso = [[-14.6, -8.5], [-12.6, -13.6], [11.4, -13.6], [11.4, 13.6], [-11.6, 13.6], [-14.2, 8.5]], patio = [[-X, -Z], [-23, -Z], [-24.2, -11.3], [-X, Z], [X, Z], [X, -Z]];
    m.prisma('tierra', foso.map(([x, z]) => [x * 1.01, z * 1.01]), 0, D ? .18 : .04); // de cerca sube un poco para que no lo tape el relieve
    m.prisma('muro', patio, 0, PISO, [foso]); m.prisma('adoquin', [[-X, -Z + .15], [-22.9, -Z + .15], [-23.9, -11.3], [-X, Z - .4], [X - .15, Z - .4], [X - .15, -Z + .15]], PISO - .02, .06, [foso.map(([x, z]) => [x * 1.015, z * 1.015])]);
    // brocal blanco y reja negra alrededor del foso
    const N = foso.length; for (let i = 0; i < N; i++) { const a = foso[i], b = foso[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      m.en({ x: a[0], y: PISO, z: a[1], ry: g }, () => { m.caja('muro', L / 2, 0, -.14, L + .28, .28, .26); const yb = .28; for (const y of [.12, .72]) m.caja('reja', L / 2, yb + y, -.14, L, .035, .035); const n = Math.round(L / (D ? .2 : 1.6)); for (let k = 0; k <= n; k++) m.caja('reja', L * k / n, yb - .02, -.14, D ? .022 : .04, .86, D ? .022 : .04); }); }

    /* ---- montículo: cono truncado de perfil convexo; faja baja de cal y cuerpo de tierra ---- */
    const cx = .8, rx = 10.5, rz = 12.9, rt = 3.5, NA = D ? 112 : 36, per = t => MONTE * (1 - (1 - t) ** 1.18 * 1), borde = th => { const s = Math.sin(th), c = Math.cos(th); return 2.05 + (s > 0 && c < .3 ? 1.35 * Math.min(1, s * 1.6) * (c < -.25 ? 1 : .5) : 0) + 1.0 * ruido(th * 2.6 + 40, 3) + (D ? .35 * ruido(th * 9, 9) : 0); };
    const punto = (th, t, alto, fuera = 0, am = 1) => { const c = Math.cos(th), s = Math.sin(th), R = 1 / Math.hypot(c / rx, s / rz), r0 = R * (1 - t) + rt * t + fuera, k = am * ruido(c * r0 * .55 + 30, s * r0 * .55 + alto) * .42 * Math.min(1, 6 * t * (1.05 - t) + .15); const hu = c < 0 && Math.abs(s * r0) < 2.5 ? .75 * Math.min(1, (2.5 - Math.abs(s * r0)) / .5) : 0; return [cx + c * (r0 + k - hu), alto + k * .25, s * (r0 + k - hu)]; };
    const tDe = y => 1 - (1 - y / MONTE) ** (1 / 1.18), suelo = (filas, panel) => { const P = []; for (let j = 0; j < filas.length - 1; j++) for (let i = 0; i < NA; i++) { const k = (i + 1) % NA, a = filas[j][i], b = filas[j][k], c = filas[j + 1][k], d = filas[j + 1][i]; P.push(a, c, b, a, d, c); } malla(m, panel, P, 50); };
    const ang = Array.from({ length: NA }, (_, i) => i / NA * 2 * Math.PI), KB = D ? 5 : 2, KA = D ? 9 : 3, F1 = [], F2 = [];
    for (let j = 0; j <= KB; j++) F1.push(ang.map(th => { const y = borde(th) * j / KB; const p = punto(th, tDe(y), y, .16); if (!j) p[1] = .0; return p; })); F1.push(ang.map(th => { const y = borde(th); return punto(th, tDe(y), y + .02, -.22); })); suelo(F1, 'cal');
    for (let j = 0; j <= KA; j++) F2.push(ang.map(th => { const y0 = borde(th) - .12, y = y0 + (MONTE - .12 - y0) * (j / KA); return punto(th, tDe(y), y); }));
    for (const [f, y] of [[.72, MONTE - .05], [.4, MONTE - .012]]) F2.push(ang.map((th, i) => { const p = F2[KA][i]; return [cx + (p[0] - cx) * f, y + .05 * ruido(i, f * 9) * f, p[2] * f]; })); suelo(F2, 'tierra');
    { const P = [], u = F2.at(-1); for (let i = 0; i < NA; i++) P.push([cx, MONTE, 0], u[(i + 1) % NA], u[i]); malla(m, 'tierra', P, 50); }

    /* ---- escalinata poniente en dos tramos, con alfardas ---- */
    const perfE = [[-12.5, .22], [-7.1, 3.35], [-6.5, 3.45], [-2.75, 5.86]], anchoE = x => x < -6.8 ? 3.05 + (x + 12.5) / 5.4 * -.75 : 1.95 - (x + 6.5) / 3.75 * .25, n1 = 11, n2 = 8;
    const paso = (x0, x1, y, w, i, ult) => { const S = D ? 7 : 1, fz = k => -w + 2 * w * k / S; for (let k = 0; k < S; k++) { const j = q => D ? .13 * ruido(q * 1.3 + i * 7, i * 3.1) : 0, h = q => D ? .07 * ruido(q * .9 + i * 5, i * 2.3 + 50) : 0, z0 = fz(k), z1 = fz(k + 1), a = x0 + j(k), b = x0 + j(k + 1), q = x1 + .45; hexa(m, 'cal', [[a - .05, 0, z0], [q, 0, z0], [q, 0, z1], [b - .05, 0, z1]], [[a, y + h(k) - .02, z0], [q, y + h(k), z0], [q, y + h(k + 1), z1], [b, y + h(k + 1) - .02, z1]], 40); } };
    for (let i = 0; i < n1; i++) { const u = i / n1, x = perfE[0][0] + u * 5.4; paso(x, x + 5.4 / n1, perfE[0][1] + (i + .6) / n1 * 3.13, anchoE(x), i); }
    for (let i = 0; i < n2; i++) { const u = i / n2, x = perfE[2][0] + u * 3.75; paso(x, x + 3.75 / n2, perfE[2][1] + (i + .7) / n2 * 2.4, anchoE(x), i + 20); }
    m.caja('cal', -2.55, 4.6, 0, 1.4, MONTE - 4.68, 3.5);
    // alfardas: la del norte es continua y se abre al pie; la del sur se corta a media altura
    const alf = (P) => { for (let i = 0; i < P.length - 1; i++) { const [x0, y0, z0, w0] = P[i], [x1, y1, z1, w1] = P[i + 1], S = D ? 4 : 1; for (let k = 0; k < S; k++) { const f = t => { const e = D && t > 0 && t < 1 ? .1 * ruido(x0 * 3 + t * 9, z0) : 0; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + e, z0 + (z1 - z0) * t + e, w0 + (w1 - w0) * t]; }, a = f(k / S), b = f((k + 1) / S); hexa(m, 'cal', [[a[0], 0, a[2] - a[3] / 2 - .08], [b[0], 0, b[2] - b[3] / 2 - .08], [b[0], 0, b[2] + b[3] / 2 + .08], [a[0], 0, a[2] + a[3] / 2 + .08]], [[a[0], a[1], a[2] - a[3] / 2], [b[0], b[1], b[2] - b[3] / 2], [b[0], b[1], b[2] + b[3] / 2], [a[0], a[1], a[2] + a[3] / 2]], 40); } } };
    alf([[-13.2, .2, -4.3, 1.1], [-11.6, 1.05, -3.75, .95], [-7.2, 3.75, -2.75, .8], [-6.4, 3.95, -2.4, .8], [-2.6, 6 - .02, -2.05, .75]]);
    alf([[-13.1, .22, 3.9, 1.5], [-12.4, .75, 3.7, 1.0], [-7.6, 3.55, 2.75, .85]]); alf([[-6.75, 4.25, 2.3, .95], [-5.9, 4.5, 2.25, .9], [-5.85, 4.75, 2.15, .7], [-2.6, 6 - .02, 2.0, .7]]);
    // bloque alargado al pie, losa a su costado y restos de muretes en curva
    const K = D ? 3 : 1; { let g = new THREE.BoxGeometry(1.35, .62, 4.7, D ? 5 : 2, D ? 3 : 1, D ? 14 : 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 - .28 * Math.abs(z / 2.35) ** 3, a = ruido(x * 2 + 9, z * 1.9 + y * 3); p.setXYZ(i, x * k * (y > 0 ? .78 : 1.08) + a * .16, Math.max(-.31, y * (y > 0 ? 1 - .3 * Math.abs(z / 2.35) ** 2 : 1) + (y > 0 ? a * .2 : 0)), z * (y > 0 ? .94 : 1.03) + a * .1); } g.translate(-13.55, .325, -.5); m.add(g, 'cal', 45); }
    hexa(m, 'cal', [[-14.1, .02, 1.95], [-12.5, .02, 1.95], [-12.5, .02, 4], [-14.2, .02, 3.6]], [[-14.05, .16 + (D ? .1 : 0), 2], [-12.5, .24 + (D ? .08 : 0), 2], [-12.5, .24 + (D ? .08 : 0), 3.95], [-14.1, .13 + (D ? .1 : 0), 3.55]]);
    for (const [i, [x, z, a, h, f, g]] of [[-12.6, -5.2, .9, .8, .7, .3], [-12.3, -6.3, 1.2, .95, .8, .5], [-11.9, -7.4, 1.5, 1.05, 1, .7], [-11.1, -8.7, 1.7, 1.1, 1, .9], [-10.1, -10, 1.4, 1.25, .9, 1.0], [-9, -11, 1.3, 1.35, .9, .9], [-7.8, -11.8, 1.3, 1.2, .8, .6], [-9.6, 9.4, 2.3, 1.15, 1.6, .5], [-7.4, 11.3, 1.5, .9, .9, -.4], [-6, 12, 1.4, .8, .8, -.2], [-12.4, 5, .6, .45, .5, 0]].entries()) piedra(m, 'cal', x, z, a, h, f, g, i * 3.7, K);

    /* ---- cubierta: nave a dos aguas sobre armaduras azules y columnas blancas ---- */
    const pend = (CUMBRE - ALERO) / Z, yR = (z, d = 0) => CUMBRE - Math.abs(z) * pend - d, AL = .5;
    const hoja = (panel, x0, x1, z0, z1, d0, d1) => { const P = z => [[x0, yR(z, d1), z], [x1, yR(z, d1), z], [x1, yR(z, d0), z], [x0, yR(z, d0), z]], A = P(z0), B = P(z1); hexa(m, panel, [A[0], A[1], B[1], B[0]], [A[3], A[2], B[2], B[3]]); };
    const fr = []; for (let i = 0; i < 7; i++) fr.push(-7.6 + i * 2.35); const FA = 1.05, z0 = .9, z1 = 9.6;
    for (const s of [-1, 1]) { const L = Z + AL, h = (p, a, b, c, d, e, f) => hoja(p, a, b, s * c, s * d, e, f);
      for (const [p, e, f] of [['lamina', 0, .06], ['lamina_interior', .06, .1]]) { h(p, -X - AL, X + AL, 0, z0, e, f); h(p, -X - AL, X + AL, z1, L, e, f); let x = -X - AL; for (const q of [...fr, null]) { const fin = q === null ? X + AL : q; h(p, x, fin, z0, z1, e, f); x = q + FA; } }
      for (const q of fr) h('translucida', q, q + FA, z0, z1, .025, .085);
      if (D) for (let x = -X - AL + .2; x < X + AL; x += .6) { const en = fr.some(q => x > q - .1 && x < q + FA + .1); for (const [a, b] of en ? [[.3, z0], [z1, L]] : [[.3, L]]) hexa(m, 'lamina', [[x - .05, yR(a, .01), s * a], [x + .05, yR(a, .01), s * a], [x + .05, yR(b, .01), s * b], [x - .05, yR(b, .01), s * b]], [[x - .03, yR(a, -.04), s * a], [x + .03, yR(a, -.04), s * a], [x + .03, yR(b, -.04), s * b], [x - .03, yR(b, -.04), s * b]]); } }
    // la cumbrera define el punto más alto (los nervios quedan debajo)
    m.caja('lamina', 0, CUMBRE - .16, 0, 2 * (X + AL), .16, .5);
    // armaduras transversales (cordones paralelos a la pendiente, sección triangular de cerca)
    const HA = 1.15, xs = [-12.3, -6.15, 0, 6.15, 12.3], np = D ? 11 : 6, L = Z - .3;
    for (const x of xs) for (const s of [-1, 1]) { const e = D ? [-.38, .38] : [0], T = (t, dx) => [x + dx, yR(L * t, .32), s * L * t], B = t => [x, yR(L * t, .32 + HA * (1 - .55 * t)), s * L * t]; for (const dx of e) varilla(m, 'armadura', T(0, dx), T(1, dx), D ? .06 : .09, D ? 6 : 4); varilla(m, 'armadura', B(0), B(1), D ? .06 : .09, D ? 6 : 4);
      for (let i = 0; i < np; i++) { const a = i / np, b = (i + .5) / np, c = (i + 1) / np; for (const dx of e) { varilla(m, 'armadura', T(a, dx), B(b), .035, D ? 4 : 3); varilla(m, 'armadura', B(b), T(c, dx), .035, D ? 4 : 3); } if (D) varilla(m, 'armadura', T(a, -.38), T(a, .38), .03, 4); } }
    // vigas longitudinales de borde y de cumbrera, largueros
    for (const z of [-L, 0, L]) { const y = yR(z, .34), n = D ? 24 : 12; varilla(m, 'armadura', [-12.5, y, z], [12.5, y, z], .06, 5); varilla(m, 'armadura', [-12.5, y - .7, z], [12.5, y - .7, z], .06, 5); for (let i = 0; i < n; i++) varilla(m, 'armadura', [-12.5 + 25 * i / n, y - (i % 2 ? .7 : 0), z], [-12.5 + 25 * (i + 1) / n, y - (i % 2 ? 0 : .7), z], .03, 3); }
    for (const s of [-1, 1]) for (let i = 1; i < (D ? 11 : 5); i++) { const z = s * L * i / (D ? 11 : 5), y = yR(z, .19); m.caja('reja', 0, y - .06, z, 25.4, .1, .05); if (D && i % 2) for (const x of [-9.2, -3.1, 3.1, 9.2]) { varilla(m, 'reja', [x - 3, y - .05, z], [x, y - .75, z], .018, 3); varilla(m, 'reja', [x, y - .75, z], [x + 3, y - .05, z], .018, 3); } }
    // columnas
    for (const x of xs) for (const z of [-Z + .35, Z - .35]) { m.caja('muro', x, PISO, z, .42, ALERO - PISO - 1.0, .42); m.caja('muro', x, ALERO - 1.0, z, .62, .3, .62); m.caja('armadura', x, ALERO - .7, z, .24, .6, .24); if (D) { m.en({ x, y: ALERO - 1.32, z: z + .21, ry: 0 }, () => m.placa('muro', [[-.21, 0], [.21, 0], [.62, .34], [.62, .42], [-.62, .42], [-.62, .34]], .42)); m.caja('muro', x, PISO, z, .56, .12, .56); } }

    /* ---- bardas, patio y mobiliario ---- */
    const barda = (a, b, h) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); m.caja('muro', (a[0] + b[0]) / 2, PISO, (a[1] + b[1]) / 2, L, h, .18, -Math.atan2(b[1] - a[1], b[0] - a[0])); };
    barda([-23, -Z + .1], [X, -Z + .1], 2.1); barda([X - .1, -Z], [X - .1, Z], 2.3); barda([-X + .3, Z - .1], [X, Z - .1], 1.9);
    const V = t => [-24.2 + (24.2 - X) * t, -11.3 + (Z + 11.3) * t], tr = [[0, .1], [.19, .97]]; for (const [a, b] of tr) { const A = V(a), B = V(b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), g = -Math.atan2(B[1] - A[1], B[0] - A[0]); m.en({ x: A[0] + .12, y: PISO, z: A[1], ry: g }, () => { m.caja('muro', L / 2, 0, 0, L, .9, .18); m.caja('reja', L / 2, 2.05, 0, L, .05, .05); const n = Math.round(L / (D ? .22 : 1.7)); for (let i = 0; i <= n; i++) m.caja('reja', L * i / n, .88, 0, D ? .025 : .045, 1.2, D ? .025 : .045); const k = Math.max(1, Math.round(L / 4)); for (let i = 0; i <= k; i++) m.caja('muro', L * i / k, 0, 0, .35, 2.4, .35); }); }
    barda([-23, -Z], [-24.2, -11.3], 2.2);
    for (let i = 0; i < 3; i++) { const p = V(.145); m.caja('adoquin', p[0] - .3 - i * .28, 0, p[1] + .15 + i * .13, .9, PISO - .3 * (i + 1) + .02, 2.4, .41); }
    if (D) { for (const [x, z, g] of [[-6, -15.2, 0], [3, -15.2, 0], [8, 15.1, 0], [-3, 15.1, 0]]) m.en({ x, y: PISO, z, ry: g }, () => { m.caja('lamina', 0, .42, 0, 1.6, .06, .45); m.caja('lamina', 0, .5, z < 0 ? -.2 : .2, 1.6, .4, .05); for (const q of [-.65, .65]) m.caja('reja', q, 0, 0, .06, .42, .4); });
      m.en({ x: -17.2, y: PISO, z: -6.5, ry: -1.15 }, () => { for (const x of [-1.12, 1.12]) m.cil('verde', x, 0, 0, .055, .055, 2.75, 10); m.caja('muro', 0, 1.25, 0, 2.16, 1.4, .06); // letrero de la zona (foto 03): dos postes verdes y tablero blanco
        letrero(m, 'verde', 'LAS FLORES', 0, 2.28, .2, .05, .17); letrero(m, 'verde', 'ZONA ARQUEOLOGICA', 0, 2.1, .075, .05, .14); letrero(m, 'verde', 'PATRIMONIO CULTURAL', 0, 1.57, .085, .05, .14); letrero(m, 'verde', 'DE LA NACION', 0, 1.42, .085, .05, .14); for (let k = 0; k < 7; k++) { const a = Math.PI * k / 6; cuad(m, 'verde', Math.cos(a) * .13, 1.82 + Math.sin(a) * .1, .05, .05, .07, a); } cuad(m, 'verde', 0, 1.81, .05, .16, .1, 0); });
      detalles(m, V, foso, X, Z); }
  });
}
