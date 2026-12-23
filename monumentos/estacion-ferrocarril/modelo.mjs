// Antigua Estación de Ferrocarril de Tampico (1934-35), neocolonial, frente a la Plaza Hijas de Tampico.
// Marco local: +Z hacia la explanada (rumbo 291°), +X a la derecha vista de frente (hacia las vías, al sur).
import { THREE, vano, arco } from '../kit.mjs';
import { muro, conArcos, cara, barrote, riel, bloque, limpia, modo } from '../edificio-la-luz/modelo.mjs';
import { terreno, tris, manto, cortina, guarnicion, vara, fondo, FONDO } from '../palacio-municipal/entorno.mjs';

export const paneles = {
  muro: { color: '#EFE9DB', rugosidad: .92 },
  teja: { color: '#B0563F', rugosidad: .85 },
  zocalo: { color: '#85564A', rugosidad: .95 },
  carpinteria: { color: '#3B2D28', rugosidad: .75 },
  vidrio: { color: '#2C3133', rugosidad: .2, metal: .1 },
  hierro: { color: '#1F2022', rugosidad: .5, metal: .5 },
  azotea: { color: '#8F9290', rugosidad: .95 },
  losa: { color: '#CDC2AC', rugosidad: .95 },
  luz: { color: '#F3EEDF', rugosidad: .35 },
  amarillo: { color: '#E0A02A', rugosidad: .8 },
  adoquin: { color: '#93857A', rugosidad: .95 },
  balasto: { color: '#857E75', rugosidad: 1 },
};
export const ficha = {
  name: 'Antigua Estación de Ferrocarril de Tampico', center: [-97.856803, 22.211821], height_m: 13.8, author: 'Tampico 3D',
  height_source: 'https://sic.cultura.gob.mx/ficha.php?table=fnme&table_id=255',
  extra: { altura_tipo: 'estimada', incluye: 'De banqueta a la punta del remate mixtilíneo del cuerpo alto, sin asta. Altura propia medida sobre foto de 1935, con el cuerpo alto remetido unos 7 m según la vista satelital; la liga documenta el edificio, no la medida.' },
};

/** Giro del marco local y desnivel del terreno (m) en ese marco. */
export const GIRO = -111.25 * Math.PI / 180;
export const suelo = terreno(-40, 20, -40, 20, [[.7, .25, -.2, -.57, -.74], [.8, .36, -.1, -.5, -.71], [.94, .48, 0, -.42, -.66], [1.09, .61, .1, -.35, -.61], [1.21, .71, .18, -.28, -.57]]);
const X = 16.35, ZF = 15.4, ZM = 14.6, TX = 10.3, TZ = 8.4, TB = -1.9, ZE = -5.6, ZA = -15.4, YA = 10.3; // m, huella OSM y vista satelital
const EX = 16.95, EZ = 16.15, YT = 6.8, k1 = .2246, yf = z => YT - (z - TZ) * k1, k2 = (YT - yf(EZ)) / (EX - TX), ys = x => YT - (Math.abs(x) - TX) * k2;

const quad = (m, p, ...Q) => { const P = []; for (const [a, b, c, d] of Q) P.push(...a, ...b, ...c, ...a, ...c, ...d); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return m.add(g, p); };
/** Canal de teja: media caña de A (alero) a B (arriba); u = dirección lateral. */
function cana(m, D, A, B, u, r) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), U = new THREE.Vector3(...u), n = U.clone().cross(b.clone().sub(a)).normalize(); if (n.y < 0) n.negate(); if (b.distanceTo(a) < .3) return;
  const pf = D ? [[-1, 0], [-.6, .75], [.6, .75], [1, 0]] : [[-1, 0], [0, .9], [1, 0]], q = (o, [s, h]) => o.clone().addScaledVector(U, s * r).addScaledVector(n, h * r).toArray(), Q = [], der = U.clone().cross(b.clone().sub(a)).y > 0;
  for (let i = 0; i < pf.length - 1; i++) { const F = [q(a, pf[i]), q(a, pf[i + 1]), q(b, pf[i + 1]), q(b, pf[i])]; Q.push(der ? F : F.reverse()); }
  quad(m, 'teja', ...Q); if (D) { const T = pf.map(p => q(a, p)); quad(m, 'teja', der ? [T[0], T[3], T[2], T[1]] : [T[1], T[2], T[3], T[0]]); }
}
function ventanaArco(m, D, x, y, w, h, z = -.32) { // reja de hierro, marco de madera, repisa rojiza
  const r = w / 2, a = h - r; cara(m, 'vidrio', x, y, z, w, h); barrote(m, 'carpinteria', x, y, z + .06, .09, h, .07); riel(m, 'carpinteria', x, y + a, z + .06, w, .1, .07); for (const q of [-1, 1]) barrote(m, 'carpinteria', x + q * (r - .05), y, z + .06, .1, a, .07);
  if (D) { for (const q of [.33, .66]) riel(m, 'carpinteria', x, y + a * q, z + .05, w, .04, .05); for (const q of [-1, 1]) cara(m, 'losa', x + q * w * .29, y, z + .015, w * .2, a + r * .62); }
  const n = D ? 11 : 5; for (let i = 0; i < n; i++) { const q = (i + .5) / n * 2 - 1; barrote(m, 'hierro', x + q * r, y, -.1, D ? .028 : .035, a + Math.sqrt(1 - q * q) * r); } for (const q of D ? [.12, .5, .95] : [.5]) riel(m, 'hierro', x, y + a * q, -.1, w, .035);
  bloque(m, 'teja', x, y - .2, .17, w + .34, .2, .17, true);
}
/** Farol de pared: linterna de cristal claro que se angosta hacia abajo, con capucha y brazo de fierro (foto 02). */
function farol(m, D, x, y) { m.en({ x, y }, () => { const n = D ? 6 : 4; bloque(m, 'hierro', 0, -.35, .05, .12, .9, .05, true); m.barra('hierro', [0, -.28, .05], [0, .06, .5], .025, 4);
  m.cil('luz', 0, .06, .5, .12, .24, .72, n); m.cil('hierro', 0, .78, .5, .29, .05, .24, n); m.cil('hierro', 0, -.02, .5, .13, .13, .08, n);
  if (D) { m.barra('hierro', [0, .5, .05], [0, .34, .3], .018, 4); m.cil('hierro', 0, 1.02, .5, .03, .02, .14, 5); m.cil('hierro', 0, .74, .5, .27, .29, .04, 6); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; vara(m, 'hierro', [Math.sin(a) * .125, .06, .5 + Math.cos(a) * .125], [Math.sin(a) * .245, .78, .5 + Math.cos(a) * .245], .013, 3); } } }); }
/** Mampostería del zócalo: piedras irregulares en relieve sobre el paño x0..x1. */
let sem = 11; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
function piedras(m, x0, x1, h = 1.1, z = .062) { const P = [], nx = Math.max(1, Math.round((x1 - x0) / .46)), ny = 4, a = (x1 - x0) / nx, b = (h - .04) / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = i + (j % 2 ? .5 : 0); if (u + 1 > nx) continue; const cx = x0 + a * (u + .5), cy = .03 + b * (j + .5), k = 5 + Math.floor(azar() * 2), g = azar() * 6, Q = Array.from({ length: k }, (_, t) => { const w = g + t / k * 2 * Math.PI, f = .8 + azar() * .22; return [cx + Math.cos(w) * a * .5 * f, cy + Math.sin(w) * b * .5 * f, z]; }), c = [cx + (azar() - .5) * a * .4, cy + (azar() - .5) * b * .4, z + .035 + azar() * .03]; Q.forEach((p, t) => P.push(p, Q[(t + 1) % k], c)); } tris(m, 'zocalo', P, 1); }
/** Zócalo de piedra saliente entre x0 y x1. */
const zoc = (m, x0, x1, h = 1.15) => bloque(m, 'zocalo', (x0 + x1) / 2, 0, .06, x1 - x0, h, .06, true);
/** Vano mixtilíneo: esquinas superiores en escalón curvo. */
function mixti(x, y, w, h) { const p = new THREE.Path(), a = w / 2, e = w * .16; p.moveTo(x - a, y); p.lineTo(x - a, y + h - e * 1.6); p.lineTo(x - a + e * .5, y + h - e * 1.6); p.quadraticCurveTo(x - a + e * .5, y + h - e * .6, x - a + e * 1.5, y + h - e * .5); p.lineTo(x - a + e * 1.5, y + h); p.lineTo(x + a - e * 1.5, y + h); p.lineTo(x + a - e * 1.5, y + h - e * .5); p.quadraticCurveTo(x + a - e * .5, y + h - e * .6, x + a - e * .5, y + h - e * 1.6); p.lineTo(x + a, y + h - e * 1.6); p.lineTo(x + a, y); p.lineTo(x - a, y); return p; }
function cuadrifolio(x, y, a, b) { const p = new THREE.Path(), P = [[0, -1], [.45, -.7], [.5, -.45], [1, -.3], [1, .3], [.6, .45], [.5, .8], [.2, .85], [0, 1], [-.2, .85], [-.5, .8], [-.6, .45], [-1, .3], [-1, -.3], [-.5, -.45], [-.45, -.7]]; P.forEach(([u, v], i) => p[i ? 'lineTo' : 'moveTo'](x + u * a, y + v * b)); p.closePath(); return p; }
/** Contorno del remate mixtilíneo del cuerpo alto, de y0 hacia arriba. */
function remate(y0, D, simple) {
  const s = new THREE.Shape(), H = [[TX, 11.85], [9.5, 11.85], [9.45, 11.45], [9.2, 11.12], [9.0, 11.05], [6.55, 11.05], [6.45, 11.5], [6.1, 11.62], [6.1, 12.1], [5.72, 12.15], [5.7, 12.82], [4.6, 13.06], [2.8, 13.28], [.85, 13.36], ...(simple ? [] : [[.8, 13.62], [.62, 13.8]])];
  s.moveTo(-TX, y0); s.lineTo(TX, y0); H.forEach(p => s.lineTo(...p)); H.slice().reverse().forEach(([a, b]) => s.lineTo(-a, b)); s.lineTo(-TX, y0); return s;
}
const pinaculo = (m, x, z, y) => { m.caja('teja', x, y, z, .92, .1, .92); m.caja('teja', x, y + .1, z, .7, .34, .7); };
/** Albardilla de teja sobre pretil, eje local X. */
function albardilla(m, D, x0, x1, y, z, e = .4) { m.caja('teja', (x0 + x1) / 2, y, z, x1 - x0, .07, e + .34); const n = Math.round((x1 - x0) / (D ? .26 : .5)); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .5) / n; cana(m, D, [x, y + .06, z + e / 2 + .2], [x, y + .16, z], [1, 0, 0], D ? .1 : .18); cana(m, D, [x, y + .06, z - e / 2 - .2], [x, y + .16, z], [-1, 0, 0], D ? .1 : .18); } }

export function construir(m, nivel) {
  const D = nivel === 1, cs = D ? 14 : 7; modo.ligero = !D;
  m.en({ ry: GIRO }, () => {
    const tr = (x, z, g, fn) => m.en({ x, z, ry: g * Math.PI / 180 }, fn), W = 1.95, HV = 2.5, SV = 1.35;
    // ---- fachada baja: alas salientes, tramo central y acceso ----
    for (const q of [-1, 1]) {
      m.en({ x: q * 12.85, z: ZF }, () => { const a = 3.5, V = [-1.65, 1.65]; muro(m, 'muro', [[-a, 0], [a, 0], [a, 5.1], [-a, 5.1]], .34, V.map(x => arco(x, SV, W + .15, HV)), cs); V.forEach(x => ventanaArco(m, D, x, SV, W + .15, HV)); zoc(m, -a, a, 1.12); if (D) piedras(m, -a, a); farol(m, D, 0, 3.95); });
      tr(q * 9.35, q > 0 ? ZM : ZF, q > 0 ? -90 : 90, () => { cara(m, 'muro', .4, 0, 0, .8, 5.1); zoc(m, 0, .8, 1.12); });
      m.en({ x: q * 6.17, z: ZM }, () => { const a = 3.18, V = [-1.42, 1.63].map(v => v * q); muro(m, 'muro', [[-a, 0], [a, 0], [a, 5.3], [-a, 5.3]], .34, V.map(x => arco(x, SV, W, HV)), cs); V.forEach(x => ventanaArco(m, D, x, SV, W, HV)); zoc(m, -a, a, 1.12); if (D) piedras(m, -a, a); });
      // machones del acceso
      m.en({ x: q * 2.35 }, () => { m.caja('muro', 0, 0, 15.05, 1.3, 5.95, 2.1); m.caja('muro', 0, 5.95, 15.05, 1.16, .5, 1.9); m.caja('losa', 0, 6.45, 15.05, 1.24, .08, 1.98); m.caja('zocalo', 0, 0, 15.05, 1.36, .3, 2.16); m.en({ z: 16.1 }, () => farol(m, D, 0, 3.75)); });
    }
    m.en({ z: 15.35 }, () => { const r = 1.52; muro(m, 'muro', conArcos(-1.72, 1.72, 0, 5.05, [[0, r, 2.1]]), .5, [], cs); });
    { // zaguán: muros, piso, puerta y cancel de hierro
      const z0 = 14.85, z1 = 11.6; cara(m, 'vidrio', 0, 0, z1, 3.6, 4.2); for (const x of [-.95, 0, .95]) barrote(m, 'carpinteria', x, 0, z1 + .06, .12, 3.6); for (const y of [.5, 2.3, 3.5]) riel(m, 'carpinteria', 0, y, z1 + .06, 3.6, .14);
      quad(m, 'muro', [[-1.7, 0, z0], [-1.7, 0, z1], [-1.7, 4.2, z1], [-1.7, 4.2, z0]], [[1.7, 0, z1], [1.7, 0, z0], [1.7, 4.2, z0], [1.7, 4.2, z1]], [[-1.7, 4.1, z1], [1.7, 4.1, z1], [1.7, 4.1, z0], [-1.7, 4.1, z0]]); m.caja('losa', 0, 0, (z0 + z1) / 2 + .3, 3.04, .12, z0 - z1 + .5);
      const n = D ? 18 : 8; for (let i = 0; i < n; i++) barrote(m, 'hierro', -1.64 + 3.28 * (i + .5) / n, .12, D ? 13.1 : 15, .035, 2.0); for (const y of [.25, 1.2, 2.08]) riel(m, 'hierro', 0, y, D ? 13.1 : 15, D ? 3.36 : 3.04, .05);
      if (D) for (const q of [-1, 1]) { m.caja('muro', q * 1.6, .1, 14.45, .22, .7, .72); for (const z of [14.24, 14.66]) m.torno('muro', q * 1.57, 0, z, [[.12, .8], [.09, .88], [.08, 1.62], [.12, 1.7]], 8, 50); m.caja('muro', q * 1.58, 1.7, 14.45, .3, .16, .78); }
    }
    // ---- costado sur (vías), según foto; norte simétrico en esquema (inferido) ----
    const L = ZF - ZE, lado = (A, R) => { muro(m, 'muro', [[0, 0], [L, 0], [L, 5.1], [0, 5.1]], .34, [...A.map(s => arco(s, SV, 1.7, 2.35)), ...R.map(s => vano(s, 2.55, 1.75, 1.15))], cs); A.forEach(s => ventanaArco(m, D, s, SV, 1.7, 2.35)); zoc(m, 0, L, 1.18);
      for (const s of R) { cara(m, 'vidrio', s, 2.55, -.3, 1.75, 1.15); for (const q of [-.58, 0, .58]) barrote(m, 'carpinteria', s + q, 2.55, -.24, .07, 1.15); bloque(m, 'teja', s, 2.42, .1, 2, .13, .1, true); } if (R.length) bloque(m, 'zocalo', (R[0] + R[1]) / 2, 1.18, .05, R[1] - R[0] + 2.1, 1.24, .05, true); };
    tr(X, ZF, 90, () => { lado([2, 4.6, 7.4, 14.8, 17.3, 19.5], [9.9, 12.5]); farol(m, D, 8.75, 3.9); farol(m, D, 16.05, 3.9); });
    tr(-X, ZE, -90, () => { lado([1.6, 4.1, 6.6, 10.5, 13.6, 16.4, 19], []); if (D) piedras(m, 0, L, 1.15); });
    // ---- faldones de teja ----
    const g = .13, J = 9.12, C = 1.68, al = (z, x0, x1) => [[x0, yf(z), z], [x1, yf(z), z]];
    for (const s of [1, -1]) { // s: pendiente superior e inferior (sofito)
      const o = s > 0 ? 0 : -g, P = (x, y, z) => [x, y + o, z], pl = (...q) => quad(m, s > 0 ? 'teja' : 'muro', ...q.map(f => s > 0 ? f : f.slice().reverse())), F = (x0, x1, z) => [P(x0, yf(z), z), P(x1, yf(z), z), P(Math.min(TX, Math.max(-TX, x1)), YT, TZ), P(Math.min(TX, Math.max(-TX, x0)), YT, TZ)];
      pl(F(-J, J, 15.3)); for (const q of [-1, 1]) { const a = q * J, T = [P(q * J, yf(15.3), 15.3), P(q * J, yf(EZ), EZ), P(q * EX, yf(EZ), EZ), P(q * TX, YT, TZ), P(q * J, YT, TZ)]; const R = q > 0 ? T : T.slice().reverse(); pl([R[0], R[1], R[2], R[3]], [R[0], R[3], R[4], R[4]].slice(0, 4)); const S = [P(q * EX, yf(EZ), EZ), P(q * EX, yf(EZ), ZE), P(q * TX, YT, ZE), P(q * TX, YT, TZ)]; pl(q > 0 ? S : S.slice().reverse()); }
      pl([P(-C, yf(15.3), 15.3), P(-C, yf(16.4), 16.4), P(C, yf(16.4), 16.4), P(C, yf(15.3), 15.3)]);
    }
    const fr = (x0, x1, z) => m.caja('teja', (x0 + x1) / 2, yf(z) - g - .03, z - .02, x1 - x0, g + .03, .06); fr(-J, -3, 15.3); fr(3, J, 15.3); fr(-EX, -J, EZ); fr(J, EX, EZ); fr(-C, C, 16.4);
    for (const q of [-1, 1]) { m.caja('teja', q * EX, yf(EZ) - g - .03, (EZ + ZE) / 2, .06, g + .03, EZ - ZE); m.caja('teja', q * J, yf(EZ) - g, (15.3 + EZ) / 2, .1, .32, EZ - 15.3 + .05); }
    // canales
    const p = D ? .3 : .56, r = D ? .11 : .2, nx = Math.round(2 * EX / p); for (let i = 0; i < nx; i++) { const x = -EX + (i + .5) * 2 * EX / nx, a = Math.abs(x), z0 = a < C ? 16.42 : a < 3 ? 14.0 : a < J ? 15.33 : EZ + .03, z1 = a < TX ? TZ : TZ + (a - TX) * (EZ - TZ) / (EX - TX); cana(m, D, [x, yf(z0) + .01, z0], [x, yf(z1) + .01, z1], [1, 0, 0], r); }
    const nz = Math.round((EZ - ZE) / p); for (let i = 0; i < nz; i++) { const z = ZE + (i + .5) * (EZ - ZE) / nz, xt = z < TZ ? TX : TX + (z - TZ) * (EX - TX) / (EZ - TZ); for (const q of [-1, 1]) cana(m, D, [q * (EX + .03), ys(EX) + .01, z], [q * xt, ys(xt) + .01, z], [0, 0, -q], r); }
    for (const q of [-1, 1]) cana(m, D, [q * EX, yf(EZ) + .05, EZ], [q * TX, YT + .05, TZ], (() => { const v = new THREE.Vector3(TZ - EZ, 0, q * (EX - TX)).normalize(); return [v.x, 0, v.z].map(t => -q * t); })(), .17);
    // canecillos
    const cp = D ? .75 : 1.5; const can = (x, z, y, ry) => m.en({ x, y, z, ry }, () => bloque(m, 'muro', 0, 0, 0, .13, .16, .62, false));
    for (let x = -EX + .4; x < EX; x += cp) { const a = Math.abs(x); if (a > C - .1 && a < 3.1) continue; const z = a < C ? 16.3 : a < J ? 15.22 : EZ - .1; can(x, z, yf(z) - g - .15, 0); }
    for (let z = ZE + .5; z < EZ - .4; z += cp) for (const q of [-1, 1]) can(q * (EX - .1), z, yf(EZ) - g - .15, q * Math.PI / 2);
    // ---- cuerpo alto ----
    const e = .42, vf = [-3.1, 0, 3.1].map(x => mixti(x, 7.75, 2.05, 1.5)), nf = [-7.95, 7.95].map(x => cuadrifolio(x, 8.65, .62, .85));
    m.en({ z: TZ }, () => { m.placa('muro', remate(5.2, D), e, [...vf, ...nf], D ? 6 : 2); for (const x of [-3.1, 0, 3.1]) { cara(m, 'vidrio', x, 7.7, -.3, 2.2, 1.65); for (const q of [-.5, 0, .5]) barrote(m, 'carpinteria', x + q, 7.75, -.24, .06, 1.5); riel(m, 'carpinteria', x, 8.5, -.24, 2.05, .06); bloque(m, 'teja', x, 7.6, .16, 2.35, .15, .16, true); }
      for (const x of [-7.95, 7.95]) { cara(m, 'carpinteria', x, 7.75, -.22, 1.3, 1.8); if (D) for (let i = 0; i < 7; i++) riel(m, 'hierro', x, 7.95 + i * .22, -.16, 1.15, .05); }
      for (const q of [-1, 1]) albardilla(m, D, q > 0 ? 6.6 : -9.0, q > 0 ? 9.0 : -6.6, 11.05, -e / 2); });
    if (D) for (let i = 0; i < 6; i++) m.caja('muro', -5 + i * 2, YA, TZ - .75, .25, 1.6, .7); // contrafuertes del remate
    tr(0, TB, 180, () => { const V = [-6.6, -2.2, 2.2, 6.6]; m.placa('muro', remate(5.2, D, true), e, V.map(x => arco(x, 7.8, 1.3, 1.6)), D ? 6 : 2); V.forEach(x => { cara(m, 'vidrio', x, 7.8, -.3, 1.3, 1.6); barrote(m, 'carpinteria', x, 7.8, -.24, .07, 1.6); riel(m, 'carpinteria', x, 8.7, -.24, 1.3, .07); }); });
    const LT = TZ - TB - 2 * e; for (const q of [-1, 1]) tr(q * TX, q > 0 ? TZ - e : TB + e, q * 90, () => { const c = LT / 2, V = [c - 2.6, c, c + 2.6], pts = [[0, 5.2], [LT, 5.2], [LT, 11.05], [c + 2.1, 11.05], [c + 1.9, 11.4], [c - 1.9, 11.4], [c - 2.1, 11.05], [0, 11.05]]; m.placa('muro', pts, e, V.map(x => mixti(x, 7.85, 1.35, 1.5)));
      V.forEach(x => { cara(m, 'vidrio', x, 7.85, -.3, 1.35, 1.5); for (const u of [-.33, 0, .33]) barrote(m, 'carpinteria', x + u, 7.85, -.24, .05, 1.5); for (const v of [.5, 1]) riel(m, 'carpinteria', x, 7.85 + v, -.24, 1.35, .05); bloque(m, 'teja', x, 7.72, .14, 1.65, .13, .14, true); }); albardilla(m, D, .35, c - 2.2, 11.05, -e / 2); albardilla(m, D, c + 2.2, LT - .35, 11.05, -e / 2); });
    for (const q of [-1, 1]) { pinaculo(m, q * (TX - .4), TZ - .3, 11.85); pinaculo(m, q * (TX - .4), TB + .3, 11.85); }
    const plano = (p, x0, x1, z0, z1, y) => quad(m, p, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]); plano('azotea', -TX + .3, TX - .3, TB + .3, TZ - .3, YA);
    // ---- crujía baja de servicio al oriente con muros escalonados ----
    const LB = TB - ZE; for (const q of [-1, 1]) {
      const pf = [[0, 5.2], [LB, 5.2], [LB, 8.35], [LB - .75, 8.35], [LB - .8, 8.1], [1.7, 8.75], [.9, 9.5], [.35, 9.7], [.3, 10.1], [0, 10.1]];
      tr(q * TX, q > 0 ? TB : ZE, q * 90, () => m.placa('muro', q > 0 ? pf : pf.map(([a, b]) => [LB - a, b]).reverse(), .35)); m.caja('teja', q * (TX - .17), 8.35, ZE + .4, .5, .22, .86);
      const g2 = [[TX - .35, 0], [X + .1, 0], [X + .1, 5.62], [X - .5, 5.62], [X - .6, 5.75], [13.2, 6.75], [11.4, 7.6], [TX - .35, 8.0]]; m.en({ z: ZE + .3, s: [q, 1, 1] }, () => m.placa('muro', g2, .35)); m.caja('teja', q * (X - .18), 5.62, ZE + .13, .66, .2, .5);
    }
    tr(0, ZE, 180, () => { const V = [-8, -4, 0, 4, 8]; muro(m, 'muro', conArcos(-TX, TX, 0, 7.15, V.map(x => [x, 1.05, 2.3])), .35, [], cs); V.forEach(x => { cara(m, 'vidrio', x, 0, -.3, 2.1, 3.35); barrote(m, 'carpinteria', x, 0, -.24, .1, 3.3); riel(m, 'carpinteria', x, 2.3, -.24, 2.1, .12); riel(m, 'carpinteria', x, .9, -.24, 2.1, .1); }); zoc(m, -9.3 - .95, -9.1); zoc(m, 9.1, 10.25); for (const x of [-6, -2, 2, 6]) zoc(m, x - .9, x + .9); m.caja('muro', 0, 7.15, -.17, 2 * TX, .12, .5); });
    plano('azotea', -TX + .2, TX - .2, ZE + .3, TB, 6.4);
    // ---- cobertizo plano hacia los andenes ----
    m.caja('losa', 0, 4.35, (ZE + ZA) / 2, 2 * X, .22, ZE - ZA); for (const [x, z, w, d] of [[0, ZA + .12, 2 * X, .24], [-X + .12, (ZE + ZA) / 2, .24, ZE - ZA], [X - .12, (ZE + ZA) / 2, .24, ZE - ZA]]) m.caja('muro', x, 4.0, z, w, .62, d);
    m.caja('losa', 0, 0, (ZE + ZA) / 2, 2 * X, .22, ZE - ZA); for (let i = 0; i < 6; i++) for (const z of [ZA + .25, (ZE + ZA) / 2]) { const x = -X + .3 + i * (2 * X - .6) / 5; m.caja('muro', x, .22, z, .36, 4.13, .36); if (D) { m.caja('muro', x, .22, z, .48, .4, .48); m.caja('muro', x, 3.75, z, .5, .3, .5); } }
    if (D) for (let i = 0; i < 6; i++) m.caja('losa', -X + .3 + i * (2 * X - .6) / 5, 4.1, (ZE + ZA) / 2, .25, .25, ZE - ZA - .4);
    m.caja('losa', 0, 0, ZF + .15, 6.4, .1, 2.2);
    if (D) entorno(m);
  });
  fondo(m, D ? FONDO : 0); limpia(m);
}
/** Banqueta, jardineras cercadas, vías, andén techado y desplante: solo en el nivel cercano. */
function entorno(m) {
  const S = suelo, bajo = (x, z) => Math.min(0, S(x, z)) - .6;
  cortina(m, 'zocalo', [[-X, ZF], [-9.35, ZF], [-9.35, ZM], [9.35, ZM], [9.35, ZF], [X, ZF], [X, ZE], [-X, ZE]], () => .02, bajo);
  cortina(m, 'losa', [[-X, ZE], [X, ZE], [X, ZA], [-X, ZA]], () => .02, bajo);
  for (const q of [-1, 1]) { vara(m, 'muro', [q * 9.27, .1, ZF - .1], [q * 9.27, 5.0, ZF - .1], .055, 6); m.en({ x: q * 9.27, y: 5.0, z: ZF - .1 }, () => m.caja('muro', 0, -.08, .04, .2, .22, .2)); }
  // banqueta del frente con guarnición amarilla, y la del costado de las vías
  manto(m, 'azotea', [[-18.2, 17.5], [14.35, 17.5], [14.35, 14.5], [-18.2, 14.5]], S, .12); guarnicion(m, 'amarillo', [[-18.2, 17.55], [14.35, 17.55]], S, { alto: .16, ancho: .2 });
  manto(m, 'azotea', [[X - .1, 15.2], [18.5, 15.2], [18.5, ZA], [X - .1, ZA]], S, .1); guarnicion(m, 'losa', [[18.5, 15.2], [18.5, ZA]], S, { alto: .13, ancho: .15, lado: 1 });
  // jardineras de cordón amarillo con cerca de malla y paso al centro
  for (const [x0, x1] of [[-14, -2.4], [.5, 7.2]]) { const c = .7, z0 = 28.6, z1 = 31.8, B = [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c], [x0 + c, z0]]; guarnicion(m, 'amarillo', B, S, { alto: .36, ancho: .2 }); manto(m, 'balasto', B.slice(0, -1).map(([x, z]) => [x + (x < (x0 + x1) / 2 ? .1 : -.1), z + (z < 30 ? .1 : -.1)]), S, .22, { hondo: null });
    const e = .32, F = [[x0 + e + .4, z0 + e], [x1 - e - .4, z0 + e], [x1 - e, z0 + e + .4], [x1 - e, z1 - e - .4], [x1 - e - .4, z1 - e], [x0 + e + .4, z1 - e], [x0 + e, z1 - e - .4], [x0 + e, z0 + e + .4], [x0 + e + .4, z0 + e]];
    for (let i = 0; i < F.length - 1; i++) { const [a, b] = [F[i], F[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.1)), p = (t, h) => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, S(x, z) + h, z]; }; for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, q = p(t0, 0); m.caja('carpinteria', q[0], q[1] + .1, q[2], .1, 1.12, .1); if (L < 1) continue; for (const h of [.42, 1.12]) vara(m, 'hierro', p(t0, h), p(t1, h), .008, 3); const g = Math.round(L / n / .3); for (let j = 0; j < g; j++) { const u = t0 + (t1 - t0) * j / g, v = Math.min(t1, u + .7 / L), w = (v - u) * L / .7; vara(m, 'hierro', p(u, .42), p(v, .42 + .7 * w), .005, 3); vara(m, 'hierro', p(u, 1.12), p(v, 1.12 - .7 * w), .005, 3); } } }
    manto(m, 'adoquin', [[x0, 32], [x1, 32], [x1, 34.4], [x0, 34.4]], S, .2); guarnicion(m, 'losa', [[x0, 34.4], [x1, 34.4]], S, { alto: .23, ancho: .25 }); }
  manto(m, 'adoquin', [[-2.4, 31.6], [.5, 31.6], [.5, 34.6], [-2.4, 34.6]], S, .07);
  // vías: la que roza el edificio y la siguiente (trazo de OpenStreetMap)
  for (const V of [[[20.9, -30], [20.4, -19], [21.8, 1.1], [26, 22]], [[31.95, -30], [31.3, 22]]]) {
    const off = d => V.map((p, i) => { const a = V[Math.max(0, i - 1)], b = V[Math.min(V.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
    manto(m, 'balasto', [...off(-1.65), ...off(1.65).reverse()], S, .08, { hondo: .4 });
    for (let i = 0; i < V.length - 1; i++) { const [a, b] = [V[i], V[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / .72); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; m.en({ x, y: S(x, z), z, ry: Math.atan2(b[0] - a[0], b[1] - a[1]) }, () => bloque(m, 'carpinteria', 0, .0, .11, 2.4, .15, .22)); } }
    for (const d of [-.75, .75]) guarnicion(m, 'zocalo', off(d), S, { alto: .28, ancho: .07, hondo: -.12 });
  }
  // andén techado que sigue hacia el oriente (el real mide unos 150 m; aquí van sus primeros 15)
  const z1 = -31, U = 4.62; manto(m, 'azotea', [[10.2, ZA], [18.1, ZA], [18.1, z1], [10.2, z1]], S, .22); guarnicion(m, 'losa', [[18.1, ZA], [18.1, z1]], S, { alto: .26, ancho: .3, lado: 1 });
  m.caja('muro', 13.8, U, (ZA + z1) / 2, 7.4, .16, ZA - z1); m.caja('azotea', 13.8, U + .16, (ZA + z1) / 2, 7.1, .03, ZA - z1 - .2); for (const x of [10.25, 17.35]) m.caja('muro', x, U - .16, (ZA + z1) / 2, .2, .34, ZA - z1);
  for (let i = 0; i < 4; i++) { const z = ZA - 2.4 - i * 4.1; for (const x of [11.4, 16.3]) { m.caja('muro', x, S(x, z), z, .3, U - S(x, z), .3); m.caja('muro', x, S(x, z), z, .42, .55, .42); } m.caja('muro', 13.8, U - .24, z, 7, .24, .26); }
  // poste de madera con cruceta junto al muro de las vías
  const y = S(17.9, -1); m.cil('carpinteria', 17.9, y - .3, -1, .15, .1, 9.6, 7); for (const h of [8.2, 8.8]) m.caja('carpinteria', 17.9, y + h, -1.12, .1, .12, 2.1); for (const h of [8.32, 8.92]) for (const q of [-.9, -.45, .45, .9]) m.cil('luz', 17.9, y + h, -1.12 + q, .035, .03, .12, 5);
}
