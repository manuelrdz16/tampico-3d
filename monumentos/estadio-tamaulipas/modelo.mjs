// Estadio Tamaulipas, Tampico y Ciudad Madero (1966).
// Planta: anillo de la tribuna (OpenStreetMap vía Overture d67cb0fb, con hueco) y cancha (Overture land_use/pitch).
// Alturas y torres: resección de las fotos 01 y 02 del expediente usando las marcas reglamentarias de la cancha (error +-2 m).
// Ejes locales: x = este de la cancha, z = sur de la cancha, girados 19.57 grados respecto al norte. y=0 es la cancha.
import { THREE } from '../kit.mjs';

export const paneles = {
  celeste: { color: '#9CC3E3', rugosidad: .75 },
  celeste_fuerte: { color: '#5F97CF', rugosidad: .7 },
  blanco: { color: '#EDEFF0', rugosidad: .75 },
  butaca: { color: '#2A2D33', rugosidad: .6 },
  concreto: { color: '#B4B3AD', rugosidad: .9 },
  cesped: { color: '#4E8038', rugosidad: 1 },
  torre: { color: '#C9CDCF', rugosidad: .5, metal: .4 },
  sombra: { color: '#3C444C', rugosidad: .85 },
  pavimento: { color: '#BDB4A3', rugosidad: .97 },
};
const ALTO = 34, CORONA = 17.5;
// La cancha del modelo sube SUBE metros: el relieve del atlas (Copernicus) es más bajo al centro que en las orillas y la tapaba. El desplante baja hasta y=0.
const SUBE = 1.7;
// Relieve a 4 m por fuera del muro, cada 10 grados desde el este de la cancha hacia el sur, en metros sobre la cota del centro.
const SUELO = [1.8, 1.7, 1.6, 1.6, 1.6, 1.7, 1.8, 2, 2.2, 2.4, 2.6, 2.7, 2.7, 2.5, 2.2, 1.9, 1.7, 1.5, 1.5, 1.5, 1.6, 1.8, 2, 2.2, 2.3, 2.4, 2.5, 2.7, 2.8, 2.8, 2.8, 2.5, 2.3, 2, 1.9, 1.8];
const suelo = (x, z) => { const f = ((Math.atan2(z, x) / Math.PI * 18) % 36 + 36) % 36, i = Math.floor(f); return SUELO[i] + (SUELO[(i + 1) % 36] - SUELO[i]) * (f - i) - SUBE; };
export const ficha = {
  name: 'Estadio Tamaulipas', center: [-97.850854, 22.279994], height_m: ALTO + SUBE,
  height_source: 'https://es.wikipedia.org/wiki/Estadio_Tamaulipas', author: 'Tampico 3D',
  extra: { altura_tipo: 'estimada', incluye: `De la cancha a la punta de las torres de luz (34 m), más ${SUBE} m de desplante bajo la cancha para librar el relieve del atlas. La tribuna poniente con palcos remata a ${CORONA} m y el resto del anillo a unos 8 m. No hay altura publicada; la fuente documenta el estadio, no su altura. Estimación propia de Tampico 3D por resección de dos fotografías con las marcas de la cancha, margen de +-2 m.` },
};

// anillos [a hacia el norte de la cancha, b hacia el este] respecto al centro de la cancha
const DENTRO = [[-58.6, -15.3], [-55.8, -32.9], [-54.1, -35], [-50.4, -36.4], [-18.9, -41.3], [9.9, -43], [21.3, -43.1], [33.7, -41.8], [42.9, -39.4], [53.1, -37.2], [55.9, -35.6], [57.2, -32.8], [59.9, -16.6], [60.2, -9.6], [60.8, 3.3], [59.7, 14.8], [56.9, 32.1], [56.2, 33.6], [54.7, 34.8], [45.2, 38.6], [23.1, 42.3], [1.9, 43], [-29.1, 40.7], [-49.7, 36.7], [-53, 35.2], [-55.6, 32.5], [-57.8, 22], [-59.8, -1.3]];
const FUERA = [[86, 8.2], [85.6, -12], [83.5, -28], [79.6, -43], [75.5, -52.2], [69.9, -58.8], [62.3, -63.3], [46.6, -67.7], [34.4, -69.9], [1.6, -72.1], [-41.8, -68.8], [-58.2, -64.8], [-65.6, -61.5], [-75.3, -53.9], [-81.5, -38.5], [-86, -13.7], [-85.5, 0], [-81.7, 22.1], [-72, 42.3], [-63.1, 49.1], [-49.5, 54], [-26, 58.6], [8.6, 60.1], [49.8, 54.6], [67.3, 48], [76.7, 35], [84, 20]];
const rayo = (R, th) => { const dx = Math.cos(th), dz = Math.sin(th); let r = 0; for (let i = 0; i < R.length; i++) { const p = [R[i][1], -R[i][0]], q = [R[(i + 1) % R.length][1], -R[(i + 1) % R.length][0]], ex = q[0] - p[0], ez = q[1] - p[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const t = (p[0] * ez - p[1] * ex) / D, s = (p[0] * dz - p[1] * dx) / D; if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9) r = Math.max(r, t); } return r; };

const malla = (m, panel, P, pliegue = 25, cerrado = false) => { if (cerrado) { let v = 0; for (let j = 0; j < P.length; j += 3) { const [a, b, c] = [P[j], P[j + 1], P[j + 2]]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } if (v < 0) for (let j = 0; j < P.length; j += 3) [P[j + 1], P[j + 2]] = [P[j + 2], P[j + 1]]; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); m.add(g, panel, pliegue); };
const quad = (P, a, b, c, d) => P.push(a, b, c, a, c, d);
/** Barrido cerrado: secciones = [[x,y,z]...] iguales en número; tapas en los extremos si no es anillo. */
function barrido(m, panel, S, anillo = false) { const P = [], n = S[0].length; for (let i = 0; i < S.length - (anillo ? 0 : 1); i++) { const A = S[i], B = S[(i + 1) % S.length]; for (let j = 0; j < n; j++) quad(P, A[j], B[j], B[(j + 1) % n], A[(j + 1) % n]); }
  if (!anillo) for (const [s, inv] of [[S[0], 0], [S.at(-1), 1]]) for (let j = 1; j < n - 1; j++) P.push(...(inv ? [s[0], s[j + 1], s[j]] : [s[0], s[j], s[j + 1]])); malla(m, panel, P, 25, true); }
/** Cara plana que mira a +Z local, con base en y. */
const cara = (m, panel, x, y, z, w, h) => { const g = new THREE.PlaneGeometry(w, h); g.translate(x, y + h / 2, z); m.add(g, panel); };
/** Peldaño visible: huella, frente y costados. */
const peldano = (m, panel, y, z, w, h, f) => { const a = w / 2, V = [], q = (...P) => { for (const i of [0, 1, 2, 0, 2, 3]) V.push(...P[i]); }, z0 = z - f / 2, z1 = z + f / 2; q([-a, y + h, z1], [a, y + h, z1], [a, y + h, z0], [-a, y + h, z0]); q([a, y, z0], [-a, y, z0], [-a, y + h, z0], [a, y + h, z0]); q([a, y, z1], [a, y, z0], [a, y + h, z0], [a, y + h, z1]); q([-a, y, z0], [-a, y, z1], [-a, y + h, z1], [-a, y + h, z0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); m.add(g, panel); };
/** Varilla sin tapas para celosías. */
const varilla = (m, panel, a, b, r, lados = 4) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, lados, 1, true); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); m.add(g, panel, 60); };

export function construir(m, nivel) {
  const D = nivel === 1, AZ = 19.57 * Math.PI / 180;
  // el centro de la cancha está 12.4 m al este y 2.1 m al sur del centro de la huella
  m.en({ x: 12.4, y: SUBE, z: 2.1, ry: -AZ }, () => {
    /* ---- estaciones a lo largo del anillo, a paso uniforme ---- */
    const NE = 45, por = D ? 3 : 2, NS = NE * por, F = 1440, re = Array.from({ length: F }, (_, i) => rayo(FUERA, i / F * 2 * Math.PI)), ri = Array.from({ length: F }, (_, i) => rayo(DENTRO, i / F * 2 * Math.PI));
    const suave = (R, w) => R.map((_, i) => { let s = 0, k = 0; for (let j = -w; j <= w; j++) { const g = Math.exp(-3 * (j / w) ** 2); s += g * R[(i + j + F) % F]; k += g; } return s / k; });
    const Re = suave(re, 26), Ri = suave(ri, 6), pt = (R, f) => { const i = Math.floor(f) % F, t = f - Math.floor(f), r = R[i] * (1 - t) + R[(i + 1) % F] * t, a = f / F * 2 * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const largo = [0]; for (let i = 1; i <= F; i++) { const p = pt(Re, i - 1), q = pt(Re, i % F); largo.push(largo[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
    const LT = largo[F], fDe = s => { s = ((s % LT) + LT) % LT; let i = 1; while (largo[i] < s) i++; return i - 1 + (s - largo[i - 1]) / (largo[i] - largo[i - 1]); };
    const est = s => { const f = fDe(s), e = pt(Re, f), i = pt(Ri, f), a = pt(Re, fDe(s - .7)), b = pt(Re, fDe(s + .7)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; return { s, e, i, n, t: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o: (d, y) => [e[0] + n[0] * d, y, e[1] + n[1] * d] }; };
    const E = Array.from({ length: NS }, (_, i) => est(i * LT / NS)), A = p => -p[1];                     // A: coordenada norte de la cancha
    // tribuna poniente: del extremo sur al norte (recorrido con x negativo)
    const esPal = e => e.e[0] < 0 && Math.abs(A(e.e)) < 71.5, sW = []; for (let s = 0; s < LT; s += .5) if (esPal(est(s))) sW.push(s); const w0 = Math.min(...sW), w1 = Math.max(...sW);
    const FP = 9, dist = s => s < w0 ? w0 - s : s > w1 ? s - w1 : 0;
    const lim = s => { const k = Math.min(1, dist(s) / 13); return -(FP * (1 - k) + .6 * k); };           // fondo de la grada medido hacia dentro del borde
    const NF = D ? 22 : 11, Y0 = 1.35, Y1 = 7.35, yf = k => Y0 + (Y1 - Y0) * k / (NF - 1);
    const fila = (e, k) => { const l = e.o(lim(e.s), 0), t = k / NF; return [e.i[0] + (l[0] - e.i[0]) * t, e.i[1] + (l[2] - e.i[1]) * t]; };

    /* ---- gradas ---- */
    const az = {}; const P = p => az[p] ||= [];
    for (let i = 0; i < NS; i++) { const a = E[i], b = E[(i + 1) % NS], c = est(((i + .5) / NS) * LT), an = A(c.e), sect = Math.floor(i / por), oeste = c.e[0] < 0 && Math.abs(an) < 60, este = c.e[0] > 0 && Math.abs(an) < 52;
      for (let k = 0; k < NF; k++) { const y = yf(k), yp = k ? yf(k - 1) : y, a0 = fila(a, k), b0 = fila(b, k), a1 = k === NF - 1 ? [a.o(-.5, 0)[0], a.o(-.5, 0)[2]] : fila(a, k + 1), b1 = k === NF - 1 ? [b.o(-.5, 0)[0], b.o(-.5, 0)[2]] : fila(b, k + 1);
        let tr = 'celeste', cr = 'celeste_fuerte'; const kk = k * 21 / (NF - 1);
        if (oeste) { cr = 'concreto'; if (kk < 9 && Math.abs(an) < 33) tr = 'blanco'; else if (kk > 10 && kk < 20 && Math.abs(an) < 40) cr = 'celeste'; }
        else if (este) { cr = 'concreto'; const h = Math.floor(sect * 7 + kk * 5 + Math.floor(kk / 5) * 3) % 11; if (kk < 18 && kk > 1) tr = h < 6 ? 'butaca' : h < 8 ? 'blanco' : 'celeste'; }
        else tr = k % 7 === 6 ? 'celeste' : 'celeste_fuerte', cr = 'celeste';
        if (D && este && tr !== 'celeste') cr = tr; if (D && (k === 11 || k === 12)) tr = 'pavimento'; // pasillo claro a media grada (satelital)
        if (k === NF - 1) tr = 'concreto';
        quad(P(tr), [a0[0], y, a0[1]], [a1[0], y, a1[1]], [b1[0], y, b1[1]], [b0[0], y, b0[1]]); if (k) quad(P(cr), [a0[0], yp, a0[1]], [a0[0], y, a0[1]], [b0[0], y, b0[1]], [b0[0], yp, b0[1]]); } }
    // orienta: huellas hacia arriba, contrahuellas hacia la cancha
    for (const p in az) { const L = az[p]; for (let j = 0; j < L.length; j += 3) { const [a, b, c] = [L[j], L[j + 1], L[j + 2]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if ((Math.abs(n[1]) > Math.hypot(n[0], n[2]) ? n[1] : -(n[0] * a[0] + n[2] * a[2])) < 0) [L[j + 1], L[j + 2]] = [L[j + 2], L[j + 1]]; } malla(m, p, L, 12); }
    // antepecho a pie de cancha
    barrido(m, 'blanco', E.map(e => { const r = Math.hypot(...e.i), f = d => [e.i[0] * (1 + d / r), e.i[1] * (1 + d / r)], a = f(-.12), b = f(.12); return [[a[0], .02, a[1]], [a[0], 1.95, a[1]], [b[0], 1.95, b[1]], [b[0], .02, b[1]]]; }), true);

    /* ---- escaleras radiales, una cada 11 m ---- */
    for (let q = 0; q < NE; q++) { const e = E[q * por], a = fila(e, 0), b = fila(e, NF - 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], hu = L / (NF - 1), ang = Math.atan2(d[0], d[1]), sub = (Y1 - Y0) / (NF - 1);
      m.en({ x: a[0], y: Y0, z: a[1], ry: ang }, () => {
        if (D) for (let k = 0; k < NF - 1; k++) peldano(m, k % 2 ? 'concreto' : 'blanco', sub * k - .04, hu * (k + .75), 1.15, sub / 2 + .04, hu * .5);
        else { const w = .6, z1 = hu * (NF - 1), h = Y1 - Y0; barrido(m, 'concreto', [[0, 0], [z1, h]].map(([z, y]) => [[-w, y - .3, z], [-w, y + .06, z], [w, y + .06, z], [w, y - .3, z]])); } }); }

    /* ---- vomitorios ---- */
    const sDe = (an, este) => { let s = 0, m0 = 1e9; for (let x = 0; x < LT; x += .5) { const e = est(x); if ((e.e[0] > 0) === este && Math.abs(A(e.e) - an) < m0) { m0 = Math.abs(A(e.e) - an); s = x; } } return s; };
    for (const [an, es, k] of [[-33, false, 12], [33, false, 12], [-20, true, 11], [24, true, 11], [84.6, true, 12], [-85, false, 12]]) { const e = est(sDe(an, es)), q = (NF - 1) / 21, a = fila(e, k * q), b = fila(e, (k + 6) * q), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), y = yf(k * q) - .1, h = 2.3;
      m.en({ x: a[0], y, z: a[1], ry: ang }, () => { for (const x of [-1.6, 1.6]) m.caja('celeste', x, 0, L / 2, .3, h, L); m.caja('celeste', 0, h, L / 2, 3.5, .25, L + .05); m.caja('sombra', 0, .02, .9, 2.88, h - .04, .2); m.caja('concreto', 0, .0, .45, 2.88, .14, .9); }); }

    /* ---- muro perimetral con contrafuertes (todo menos la tribuna poniente) ---- */
    const tramo = (s0, s1, paso) => { const n = Math.max(1, Math.round((s1 - s0) / paso)); return Array.from({ length: n + 1 }, (_, i) => est(s0 + (s1 - s0) * i / n)); }, paso = D ? 3.4 : 7.4, MU = 8.15;
    const banda = (panel, s0, s1, d0, d1, y0, y1, p = paso) => barrido(m, panel, tramo(s0, s1, p).map(e => [e.o(d0, y0), e.o(d0, y1), e.o(d1, y1), e.o(d1, y0)]));
    const m0 = w1 - .3, m1 = w0 + LT + .3, Lm = m1 - m0, NC = Math.round(Lm / 5.45), sc = i => m0 + Lm * i / NC;
    barrido(m, 'concreto', tramo(0, LT, 7.4).slice(0, -1).map(e => [e.o(-1.5, -SUBE), e.o(-1.5, .02), e.o(0, .02), e.o(0, -SUBE)]), true); // desplante
    banda('concreto', m0, m1, -.5, 0, 0, MU);
    for (const [y0, y1, d] of [[0, .45, .14], [3.3, 3.75, .14], [5.35, 5.75, .14], [MU - .3, MU + .06, .2]].filter((_, i) => D || i)) banda('concreto', m0, m1, -.2, d, y0, y1);
    if (!D) { banda('celeste_fuerte', m0, m1, -.1, .06, .45, 3.3); banda('celeste', m0, m1, -.1, .05, 3.75, 7.85); }
    for (let i = 0; i <= NC; i++) { const e = est(sc(i)), p = e.o(.12, 0); m.caja('concreto', p[0], 0, p[2], .5, MU + .12, .62, Math.atan2(e.n[0], e.n[1])); if (i === NC) break;
      const c = est(sc(i + .5)), sur = A(c.e) < -62 && c.e[0] < 45, w = Lm / NC - .56, ang = Math.atan2(c.n[0], c.n[1]), q = c.o(0, 0), h = (i * 7) % 5, sup = sur ? 'sombra' : h === 0 ? 'blanco' : h === 3 ? 'butaca' : 'celeste', baj = 'celeste_fuerte';
      m.en({ x: q[0], z: q[2], ry: ang }, () => { if (!D) { if (sup !== 'celeste') m.caja(sup, 0, 5.77, .02, w, MU - 6.09, .12); return; }
        cara(m, baj, 0, .47, .08, w, 2.81); cara(m, 'celeste', 0, 3.77, .07, w, 1.56); cara(m, sup, 0, 5.77, .08, w, MU - 6.09);
        for (let k = 1; k < 5; k++) cara(m, 'celeste', 0, .45 + k * .56, .1, w, .045); cara(m, 'blanco', 0, 4.5, .09, w, .06); // hiladas del bloque bajo y junta del paño medio (foto 01)
        if (!sur && sup === 'celeste') { for (const x of [-w / 4, 0, w / 4]) cara(m, 'blanco', x, 5.77, .12, .09, MU - 6.09); cara(m, 'blanco', 0, 6.75, .13, w, .09); }
        const g = suelo(q[0], q[2]) + .15; if (!sur && i % 9 === 4) { cara(m, 'sombra', 0, g, .16, 2.6, 2.7); for (const x of [-1.38, 1.38]) m.caja('blanco', x, g - .3, .12, .16, 3.1, .12); m.caja('blanco', 0, g + 2.7, .12, 2.92, .16, .12); for (let k = -4; k < 5; k++) cara(m, 'torre', k * .29, g, .18, .05, 2.7); } }); }
    // anuncios lisos sobre las cabeceras (sin logotipos)
    for (let i = 0; i < NC; i++) { const c = est(sc(i + .5)); if (Math.abs(A(c.e)) < 52 || dist(((sc(i + .5) % LT) + LT) % LT) < 1) continue; const w = Lm / NC - .1, q = c.o(-.25, 0), h = (i * 5 + 1) % 7; m.en({ x: q[0], y: MU, z: q[2], ry: Math.atan2(c.n[0], c.n[1]) }, () => { m.caja(h === 2 ? 'butaca' : h === 5 ? 'celeste_fuerte' : 'blanco', 0, -.9, -.33, w, 2.75, .12); if (D) m.caja('concreto', 0, .0, -.12, w * .96, 1.8, .1); if (D) for (const x of [-w / 3, w / 3]) m.barra('torre', [x, .05, .1], [x, 1.7, -.08], .05, 4); }); }
    if (D) entorno();

    /* ---- alrededor: andador, anexos, cerca y barda (foto 01 y satelital) ---- */
    function entorno() {
      const g = (e, d) => { const p = e.o(d, 0); return suelo(p[0], p[2]); }, cerca = (x, z) => { let s0 = 0, d0 = 1e9; for (let s = 0; s < LT; s += .5) { const e = est(s).e, d = Math.hypot(e[0] - x, e[1] - z); if (d < d0) { d0 = d; s0 = s; } } return s0; };
      const anda = tramo(0, LT, 5.4).slice(0, -1); barrido(m, 'pavimento', anda.map(e => [e.o(.05, -SUBE), e.o(.05, g(e, 0) + .13), e.o(4.4, g(e, 4) + .13), e.o(4.4, -SUBE)]), true); barrido(m, 'concreto', anda.map(e => [e.o(4.4, -SUBE), e.o(4.4, g(e, 4) + .17), e.o(4.62, g(e, 4) + .17), e.o(4.62, -SUBE)]), true);
      // vanos sobre una cara: puertas oscuras, ventanas altas y pretil
      const frente = (L, y0, alto) => { const n = Math.max(2, Math.round(L / 4.2)); for (let i = 0; i < n; i++) { const x = -L / 2 + L * (i + .5) / n; if (i % 3 === 1) { cara(m, 'sombra', x, y0 + .15, .04, 1.9, 2.3); cara(m, 'blanco', x, y0 + 2.45, .05, 2.2, .14); } else { cara(m, 'sombra', x, y0 + alto - 1.35, .04, 1.7, .65); cara(m, 'blanco', x, y0 + alto - 1.42, .06, 1.9, .07); } } cara(m, 'celeste', 0, y0, .03, L, .5); };
      const anexo = (P, Q, d, h) => { let a = cerca(...P), b = cerca(...Q); if (b < a) b += LT; if (b - a > LT / 2) [a, b] = [b, a + LT]; const S = tramo(a, b, 6), y = Math.max(...S.map(e => g(e, d))) + h;
        barrido(m, 'celeste_fuerte', S.map(e => [e.o(.1, -SUBE), e.o(.1, y), e.o(d, y), e.o(d, -SUBE)])); barrido(m, 'blanco', S.map(e => [e.o(.1, y), e.o(.1, y + .24), e.o(d + 1.1, y + .24), e.o(d + 1.1, y)]));
        for (let i = 0; i + 1 < S.length; i++) { const p = S[i].o(d, 0), q = S[i + 1].o(d, 0), L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = S[i].n, u = Math.atan2(n[0] + S[i + 1].n[0], n[1] + S[i + 1].n[1]), y0 = g(S[i], d); m.en({ x: (p[0] + q[0]) / 2, z: (p[2] + q[2]) / 2, ry: u }, () => frente(L - .1, y0, y - y0)); }
        for (const e of [S[0], S.at(-1)]) { const p = e.o(d + .9, y + .24); m.caja('torre', p[0], p[1], p[2], .5, .4, .3, Math.atan2(e.n[0], e.n[1])); } }; // reflectores en el pretil
      anexo([-16, -84], [11.5, -84], 5, 4.1); anexo([54, -54], [59, -25], 5.6, 4.1); anexo([-10, 86], [18, 84], 4.6, 4); anexo([-59, 52], [-29, 83], 7.6, 3.6);
      // anexo suroriente: su planta es la huella Overture 5.5 m de alto, que aquí queda forrada
      { const Q = [[60.35, 23.6], [55.5, 60.25], [61, 60.85], [65.8, 24.2]], y = 5.55; m.prisma('celeste_fuerte', Q, -SUBE, y + SUBE); m.prisma('blanco', [[60, 23], [55, 60.8], [61.9, 61.6], [66.8, 23.7]], y, .26); const a = Q[3], b = Q[2], L = Math.hypot(b[0] - a[0], b[1] - a[1]); m.en({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry: Math.atan2(b[1] - a[1], -(b[0] - a[0])) }, () => frente(L - .2, -.05, y)); for (const u of [.02, .5, .98]) m.caja('torre', a[0] + (b[0] - a[0]) * u + .7, y + .26, a[1] + (b[1] - a[1]) * u, .5, .4, .3, Math.PI / 2); }
      // cerca del estacionamiento junto a Av. Jalisco y barda blanca del norte, con el relieve leído en cada vértice
      const linea = (P, h, tipo) => { for (let i = 0; i + 1 < P.length; i++) { const [x0, z0, y0] = P[i], [x1, z1, y1] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3); m.en({ x: x0, z: z0, ry: -Math.atan2(z1 - z0, x1 - x0) }, () => { const Y = u => y0 + (y1 - y0) * u - SUBE; for (let k = 0; k <= n; k++) m.caja('blanco', L * k / n, Y(k / n) - .8 < -SUBE ? -SUBE : Y(k / n) - .8, 0, .26, h + .95, .26);
        for (let k = 0; k < n; k++) { const x = L * (k + .5) / n, y = Y((k + .5) / n), w = L / n, b = Math.max(-SUBE, y - .8); if (tipo) { m.caja('blanco', x, b, 0, w, y - b + h * .42, .16); m.caja('blanco', x, y + h * .85, 0, w, h * .15, .16); for (const d of [-.36, .36]) m.caja('blanco', x + d * w, y + h * .4, 0, w * .28, h * .48, .16); } else { m.caja('concreto', x, b, 0, w, y - b + .5, .16); for (const f of [.55, .98]) m.caja('torre', x, y + h * f, 0, w, .05, .05); for (let q = 1; q < 6; q++) varilla(m, 'torre', [x - w / 2 + w * q / 6, y + .5, 0], [x - w / 2 + w * q / 6, y + h, 0], .025, 3); } } }); } };
      linea([[91.3, -27, 2.4], [90.8, 15.2, 1.9]], 1.7); linea([[89.6, 47.5, 1.7], [90.8, 63.6, 1.7]], 1.7); linea([[29.1, -91.6, 3.1], [46.9, -86.5, 3.2], [67.7, -72.5, 3.1], [83, -61.9, 2.9]], 2.6, 1);
    }

    /* ---- tribuna poniente: base, tres niveles de palcos y corona inclinada ---- */
    const T = tramo(w0, w1, D ? 3.2 : 7.4), sec = (panel, Q, t = T) => barrido(m, panel, t.map(e => Q.map(([d, y]) => e.o(d, y)))), P0 = 7.15, HP = 2.68, sup = P0 + 3 * HP;
    sec('celeste', [[0, 0], [0, sup], [-4.6, sup], [-4.6, 0]]);                         // cuerpo posterior
    sec('celeste', [[-4.55, 0], [-4.55, P0], [-FP + .1, P0], [-FP + .1, 0]]);
    sec('sombra', [[-4.58, P0 + .02], [-4.58, sup - .02], [-4.75, sup - .02], [-4.75, P0 + .02]]);
    for (let k = 0; k < 3; k++) { const y = P0 + k * HP; sec('celeste', [[-FP - .02, y - .3], [-FP - .16, y + .98], [-FP + .12, y + .98], [-FP + .12, y - .3]]); if (k) sec('blanco', [[-4.7, y - .3], [-4.7, y - .04], [-FP + .1, y - .04], [-FP + .1, y - .3]]); if (D) sec('butaca', [[-FP + 1.2, y + .02], [-FP + 1.2, y + .8], [-FP + 1.9, y + .8], [-FP + 1.9, y + .02]]); }
    sec('blanco', [[.12, sup], [.12, sup + .55], [-FP + .75, CORONA], [-FP + .35, CORONA], [-FP - .25, sup - .12], [-FP + .3, sup - .12]]);  // corona: cara lisa inclinada y techo que baja atrás
    const ND = D ? 34 : 17; for (let i = 0; i <= ND; i++) { const e = est(w0 + .25 + (w1 - w0 - .5) * i / ND), a = e.o(-(4.6 + FP) / 2, 0); m.caja('celeste', a[0], P0, a[2], i === 0 || i === ND ? .5 : .14, sup - P0 - .05, FP - 4.7, Math.atan2(e.n[0], e.n[1])); }
    // costados lisos celestes
    for (const s of [w0 - .16, w1 + .16]) { const e = est(s), a = e.o(-FP / 2, 0); m.caja('celeste', a[0], 0, a[2], .3, CORONA - .35 - .02, FP + .1, Math.atan2(e.n[0], e.n[1])); }
    // ventanas de la corona: cabina de prensa al centro y dos respiraderos
    const wc = sDe(0, false); for (const [d, l] of [[0, 21], [-31, 5], [32, 5]]) { const n = D ? Math.max(3, Math.round(l / 2.1)) : Math.max(1, Math.round(l / 5)); for (let i = 0; i < n; i++) { const e = est(wc + d - l / 2 + l * (i + .5) / n), yy = sup + .95, p = e.o(-FP - .25 + .6 * ((yy - sup + .12) / (CORONA - sup + .12)) + .05, yy); m.en({ x: p[0], y: p[1], z: p[2], ry: Math.atan2(-e.n[0], -e.n[1]) }, () => m.en({ rx: -.22 }, () => m.caja('sombra', 0, 0, .0, l / n - (D ? .18 : .1), .95, .16))); } }
    // cara posterior: contrafuertes y franjas de ventana (inferida, no hay foto)
    for (let i = 0; i <= 26; i += D ? 1 : 2) { const e = est(w0 + .4 + (w1 - w0 - .8) * i / 26), p = e.o(.12, 0); m.caja('concreto', p[0], 0, p[2], .5, sup, .5, Math.atan2(e.n[0], e.n[1])); }
    for (let k = 0; k < 3; k++) sec('sombra', [[-.1, P0 + k * HP + 1.15], [-.1, P0 + k * HP + 1.95], [.05, P0 + k * HP + 1.95], [.05, P0 + k * HP + 1.15]]);
    // cubierta ligera junto al palco norte
    { const e = est(w1 + 5.5), p = e.o(-13, 0), g = Math.atan2(e.n[0], e.n[1]); m.en({ x: p[0], y: 4.2, z: p[2], ry: g }, () => { m.caja('blanco', 0, 4.1, 0, 9, .18, 6); for (const x of [-4.2, 4.2]) for (const z of [-2.7, 2.7]) m.cil('blanco', x, -1.6, z, .11, .11, 5.7, D ? 8 : 5); }); }
    // túnel central y bancas
    m.caja('sombra', -40.6, .06, 0, 3.2, 2.5, 3.4); m.caja('concreto', -40.7, 2.55, 0, 3.4, .22, 3.9); for (const z of [-15, 15]) { m.caja('celeste', -37.6, 2.05, z, 1.8, .12, 9); m.caja('celeste', -38.45, .06, z, .12, 2, 9); m.caja('butaca', -38, .06, z, .5, .45, 8.4); }

    /* ---- cancha ---- */
    malla(m, 'cesped', (() => { const L = []; for (let i = 0; i < NS; i++) { const a = E[i].i, b = E[(i + 1) % NS].i; L.push([0, .06, 0], [b[0], .06, b[1]], [a[0], .06, a[1]]); L.push([0, 0, 0], [a[0], 0, a[1]], [b[0], 0, b[1]]); } return L; })());
    const g = .13, y = .07, li = (x0, z0, x1, z1) => m.caja('blanco', (x0 + x1) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0) + g, .035, Math.abs(z1 - z0) + g), W = 33.25, H = 52.5;
    li(-W, -H, W, -H); li(-W, H, W, H); li(-W, -H, -W, H); li(W, -H, W, H); li(-W, 0, W, 0);
    for (const s of [-1, 1]) { for (const [a, f] of [[20.16, 16.5], [9.16, 5.5]]) { li(-a, s * (H - f), a, s * (H - f)); li(-a, s * H, -a, s * (H - f)); li(a, s * H, a, s * (H - f)); } }
    const aro = (x, z, r, a0, a1, n) => { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, A1 = [x + r * Math.cos(p), z + r * Math.sin(p)], B1 = [x + r * Math.cos(q), z + r * Math.sin(q)]; m.caja('blanco', (A1[0] + B1[0]) / 2, y, (A1[1] + B1[1]) / 2, Math.hypot(A1[0] - B1[0], A1[1] - B1[1]), .035, g, -Math.atan2(B1[1] - A1[1], B1[0] - A1[0])); } };
    aro(0, 0, 9.15, 0, 2 * Math.PI, D ? 48 : 24); for (const s of [-1, 1]) { const c = Math.acos(5.5 / 9.15); aro(0, s * (H - 11), 9.15, -s * Math.PI / 2 - c, -s * Math.PI / 2 + c, D ? 14 : 7); m.cil('blanco', 0, y, s * (H - 11), .14, .14, .035, 8); } m.cil('blanco', 0, y, 0, .16, .16, .035, 8);
    for (const s of [-1, 1]) { const z = s * H, r = D ? .06 : .09, n = D ? 8 : 4, z2 = z + s * 2; for (const x of [-3.66, 3.66]) { m.barra('blanco', [x, .06, z], [x, 2.5, z], r, n); m.barra('blanco', [x, 2.44, z], [x, 2.2, z2], .035, 4); m.barra('blanco', [x, .06, z2], [x, 2.2, z2], .035, 4); } m.barra('blanco', [-3.72, 2.5, z], [3.72, 2.5, z], r, n); m.barra('blanco', [-3.66, 2.2, z2], [3.66, 2.2, z2], .035, 4); if (D) { for (let i = 1; i < 12; i++) varilla(m, 'blanco', [-3.66 + i * .61, .06, z2], [-3.66 + i * .61, 2.2, z2], .012, 3); for (let i = 1; i < 5; i++) varilla(m, 'blanco', [-3.66, i * .44, z2], [3.66, i * .44, z2], .012, 3); } }

    if (D) { for (const x of [-W, W]) for (const s of [-H, H]) { m.barra('blanco', [x, .06, s], [x, 1.6, s], .03, 5); m.en({ x, y: 1.2, z: s, ry: .7 }, () => m.caja('celeste_fuerte', .24, 0, 0, .46, .34, .03)); aro(x, s, 1, x < 0 ? (s < 0 ? 0 : -Math.PI / 2) : (s < 0 ? Math.PI / 2 : Math.PI), x < 0 ? (s < 0 ? Math.PI / 2 : 0) : (s < 0 ? Math.PI : 1.5 * Math.PI), 5); }
      // pantalla sobre la cabecera norte, encendida en la foto 01
      const e = est(sDe(84, true)), p = e.o(-1.3, 0); m.en({ x: p[0], y: MU - 1, z: p[2], ry: Math.atan2(-e.n[0], -e.n[1]) }, () => { m.caja('torre', 0, 2.7, -.2, 9, 5, .3); cara(m, 'butaca', 0, 2.95, 0, 8.5, 4.5); for (const x of [-3.4, 0, 3.4]) { m.caja('torre', x, 0, -.3, .25, 7.4, .25); m.barra('torre', [x, .3, -1.2], [x, 6, -.35], .07, 4); } }); }

    /* ---- ocho torres de luz ---- */
    const torre = (x, z, giro) => m.en({ x, y: 0, z, ry: giro }, () => { const pie = D ? Math.max(-SUBE, suelo(x, z) - .35) : 0; const w = 1.25, H1 = 30.6, n = D ? 14 : 7, C = [[-w, -w], [w, -w], [w, w], [-w, w]];
      for (const [a, b] of C) { m.caja('concreto', a, pie, b, D ? .9 : .7, D ? .8 : .35, D ? .9 : .7); m.caja('torre', a, pie + .3, b, .2, H1 - .3 - pie, .2); }
      for (let i = 0; i <= n; i++) for (let c = 0; c < 4; c++) { const p = C[c], q = C[(c + 1) % 4], y0 = .5 + (H1 - .5) * i / n, y1 = y0 + (H1 - .5) / n; if (i) varilla(m, 'torre', [p[0], y0, p[1]], [q[0], y0, q[1]], .06, 3); if (i === n) continue; if (D) { varilla(m, 'torre', [p[0], y0, p[1]], [q[0], y1, q[1]], .05, 3); varilla(m, 'torre', [q[0], y0, q[1]], [p[0], y1, p[1]], .05, 3); } else varilla(m, 'torre', i % 2 ? [p[0], y0, p[1]] : [q[0], y0, q[1]], i % 2 ? [q[0], y1, q[1]] : [p[0], y1, p[1]], .07, 3); }
      m.caja('torre', 0, H1, 0, 5.2, .18, 3.4); for (const x of [-2.4, 0, 2.4]) m.caja('torre', x, H1 + .18, 1.2, .12, ALTO - H1 - .18, .12);
      for (let f = 0; f < 3; f++) { m.caja('torre', 0, H1 + .55 + f * 1.05, 1.2, 5.4, .1, .16); const k = D ? 7 : 1; for (let i = 0; i < k; i++) m.en({ x: D ? -2.35 + 4.7 * i / (k - 1) : 0, y: H1 + .7 + f * 1.05, z: 1.42 }, () => m.en({ rx: .35 }, () => { m.caja('blanco', 0, 0, .1, D ? .52 : 5.2, .62, .14); if (D) cara(m, 'torre', 0, .06, .18, .4, .5); })); }
      if (D) m.caja('blanco', .2, suelo(x, z) + .9, w + .16, .7, .95, .28); // tablero eléctrico
      if (D) { for (const x of [-2.55, 2.55]) varilla(m, 'torre', [x, H1 + 1.2, -1.6], [x, H1 + 1.2, 1.2], .04); varilla(m, 'torre', [-2.55, H1 + 1.2, -1.6], [2.55, H1 + 1.2, -1.6], .04); for (let i = 1; i < 24; i++) varilla(m, 'torre', [-.35, i * 1.27, -w - .05], [.35, i * 1.27, -w - .05], .025, 3); } });
    for (const a of [-40, -3, 35, 71]) torre(66 - (a > 60 ? 4 : 0), -a, Math.atan2(-66, a * .6)); for (const a of [-47, -16, 14, 46]) torre(-76.5, -a, Math.atan2(76, a * .6));
  });
}
