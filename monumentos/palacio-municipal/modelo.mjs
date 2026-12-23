// Palacio Municipal de Tampico (1933), frente a la Plaza de Armas.
// Marco local: +X a la derecha vista de frente (rumbo 25°), +Z hacia la plaza (rumbo 115°).
import { THREE, vano, arco } from '../kit.mjs';
import { muro, conArcos, cara, barrote, riel, moldura, almohadillado, bloque, limpia, modo } from '../edificio-la-luz/modelo.mjs';
import { terreno, tris, manto, cortina, guarnicion, vara, farolGlobos, bolardo, fondo, FONDO } from './entorno.mjs';

export const paneles = {
  piedra: { color: '#B4B2AC', rugosidad: .92 },
  sillar: { color: '#BEBCB6', rugosidad: .9 },
  moldura: { color: '#A09E98', rugosidad: .88 },
  carpinteria: { color: '#6B3530', rugosidad: .6 },
  vidrio: { color: '#4A4644', rugosidad: .2, metal: .1 },
  escalinata: { color: '#A8464A', rugosidad: .8 },
  hierro: { color: '#1F2022', rugosidad: .5, metal: .5 },
  bronce: { color: '#80683C', rugosidad: .45, metal: .6 },
  azotea: { color: '#9F9A92', rugosidad: .95 },
  banqueta: { color: '#8D8A85', rugosidad: .95 },
  amarillo: { color: '#E0A02A', rugosidad: .8 },
  luz: { color: '#F6F3EA', rugosidad: .35 },
  bandera: { color: '#1C7A47', rugosidad: .85 },
};
export const ficha = {
  name: 'Palacio Municipal de Tampico', center: [-97.858328, 22.216012], height_m: 21.2, author: 'Tampico 3D',
  height_source: 'https://libros.uat.edu.mx/index.php/librosuat/catalog/download/23/13/49?inline=1',
  extra: { altura_tipo: 'estimada', incluye: 'De banqueta a la punta del asta. La balaustrada central llega a 16.5 m y el escudo de piedra a 17.3 m; el asta suma unos 4 m. Altura propia medida sobre foto casi ortogonal con el ancho de la huella; la liga documenta el edificio, no la medida.' },
};

const X0 = .13, CX = 9.1, PX = 4.4, WX = 30.8, EX = 40.4, ZP = 8.9, ZW = 7.65, ZL = 7.9, ZB = -10.95, ZC = -2.55; // semiejes de la huella OSM simetrizada
const Z1 = 2.1, IM = 7.1, MU = 14.4; // zócalo, imposta y arranque de cornisa
const COR = [[0, 14.3], [.1, 14.36], [.1, 14.52], [.22, 14.58], [.22, 14.74], [.62, 14.76], [.64, 14.88], [.74, 14.95], [.8, 15.06], [.8, 15.1], [-.1, 15.18]], COR0 = [[0, 14.3], [.2, 14.58], [.22, 14.74], [.62, 14.76], [.8, 15.06], [-.1, 15.18]];
/** Giro del marco local y desnivel del terreno (m) en ese marco. */
export const GIRO = 65 * Math.PI / 180;
export const suelo = terreno(-50, 10, -25, 12.5, [[.92, .66, .44, .26, .12, .02, -.05, -.09, -.12, -.12, -.11], [1.12, .85, .6, .37, .18, .02, -.1, -.21, -.29, -.35, -.38], [1.28, 1, .72, .46, .22, 0, -.19, -.36, -.5, -.6, -.65], [1.39, 1.09, .78, .49, .19, -.08, -.32, -.53, -.71, -.84, -.91], [1.44, 1.12, .78, .44, .11, -.2, -.49, -.74, -.94, -1.09, -1.17]]);
const A = { r: .69, y: 3.1, ys: 5.05 };

/** Ventana de madera color vino en un hueco rectangular o de arco. */
function carpint(m, D, x, y, w, h, arcada = 0) { const antes = modo.ligero; modo.ligero ||= !D;
  const z = -.3, t = .09; cara(m, 'vidrio', x, y, z, w, h);
  barrote(m, 'carpinteria', x, y, z + .05, .11, h, .08); riel(m, 'carpinteria', x, y + (arcada || h * .7), z + .05, w, .11, .09);
  if (!D) { for (const q of [-1, 1]) barrote(m, 'carpinteria', x + q * (w / 2 - t / 2), y, z + .04, t, arcada || h, .07); modo.ligero = antes; return; }
  modo.ligero = true; for (const q of [-1, 1]) { barrote(m, 'carpinteria', x + q * (w / 2 - t / 2), y, z + .05, t, arcada || h, .08); barrote(m, 'carpinteria', x + q * w * .26, y, z + .035, .035, h, .05); }
  riel(m, 'carpinteria', x, y + t / 2, z + .05, w, .12, .08); if (!arcada) riel(m, 'carpinteria', x, y + h - t / 2, z + .05, w, t, .08);
  modo.ligero = true; for (const q of [.2, .38, .55, .85]) riel(m, 'carpinteria', x, y + h * q, z + .035, w, .035, .05); modo.ligero = antes;
}
function marco(m, D, x, y, w, h, { repisa = true, clave = true, abajo = true } = {}) {
  const t = .2, s = .07, F = [[-w / 2 - t, y - .001], [w / 2 + t, y - .001], [w / 2 + t, y + h + t], [-w / 2 - t, y + h + t]], g = new THREE.Shape([[-w / 2 - t, y], [-w / 2, y], [-w / 2, y + h], [w / 2, y + h], [w / 2, y], [w / 2 + t, y], [w / 2 + t, y + h + t], [-w / 2 - t, y + h + t]].reverse().map(p => new THREE.Vector2(...p)));
  m.en({ x, z: s }, () => muro(m, 'sillar', g, s, [], 1, D ? true : 'frente'));
  if (clave && D) bloque(m, 'sillar', x, y + h + .02, .13, .24, .36, .13, true); else if (clave) cara(m, 'sillar', x, y + h + .02, .12, .24, .36);
  if (repisa) { bloque(m, 'moldura', x, y - .2, .3, w + .7, .2, .3, D); if (D) for (const q of [-1, 1]) bloque(m, 'moldura', x + q * (w / 2 + .12), y - .5, .22, .22, .3, .22, D); }
}
/** Balaustre torneado (o barra en modo ligero). */
function balaustre(m, D, x, y, z, h, r = .085) { if (!D) return barrote(m, 'sillar', x, y, z, r * 1.5, h, r * 1.5); const g = new THREE.LatheGeometry([[.55, .02], [1.12, .3], [.5, .78], [.8, .98]].map(p => new THREE.Vector2(p[0] * r, p[1] * h)), 4); g.translate(x, y, z); m.add(g, 'sillar', 95); }
function barandal(m, D, x0, x1, y, z, h, paso = .26) { const n = Math.max(2, Math.round((x1 - x0) / (D ? paso : paso * 1.6))); for (let i = 0; i < n; i++) balaustre(m, D, x0 + (x1 - x0) * (i + .5) / n, y, z, h); }
/** Un eje de fachada de ancho w. */
function eje(m, D, w, { x = 0, s2 = [8.05, 1.85], s3 = [11.5, 1.75], balcon = false, simple = false, bajo = true } = {}) {
  const X = w / 2; m.en({ x }, () => {
    // semisótano y zócalo
    muro(m, 'piedra', [[-X, 0], [X, 0], [X, Z1], [-X, Z1]], .3, bajo ? [vano(0, .4, 1.45, 1.1)] : []);
    if (bajo) { cara(m, 'vidrio', 0, .4, -.28, 1.45, 1.1); if (!D) for (let i = 0; i < 4; i++) barrote(m, 'hierro', -.72 + 1.45 * (i + .5) / 4, .4, -.12, .035, 1.1); else { modo.ligero = true; for (const q of [-.68, -.24, 0, .24, .68]) barrote(m, 'carpinteria', q, .4, -.22, q ? .07 : .12, 1.1, .05); for (const q of [.04, .52, .96]) riel(m, 'carpinteria', 0, .4 + 1.1 * q, -.22, 1.45, .07, .05); modo.ligero = false; for (let i = 0; i < 5; i++) barrote(m, 'hierro', -.58 + .29 * i, .4, -.1, .022, 1.1); for (const q of [.3, .72]) riel(m, 'hierro', 0, .4 + 1.1 * q, -.1, 1.45, .022); } }
    // planta baja almohadillada
    muro(m, 'moldura', [[-X, Z1], [X, Z1], [X, 6.65], [-X, 6.65]], .42, [arco(0, A.y, A.r * 2, A.ys + A.r - A.y)], D && !simple ? 10 : 6);
    if (!simple) almohadillado(m, 'sillar', { w, r: A.r, yb: A.y - .02, y0: Z1 + .03, ys: A.ys, y1: 6.65, alto: D ? .49 : .98, llave: true, K: D ? 3 : 2, j: D ? .05 : .07 });
    carpint(m, D && !simple, 0, A.y, A.r * 2, A.ys + A.r - A.y, A.ys - A.y); bloque(m, 'sillar', 0, A.y - .15, .2, A.r * 2 + .45, .15, .2, true);
    // pisos altos
    const wv = 1.1; muro(m, 'piedra', [[-X, 6.65], [X, 6.65], [X, MU], [-X, MU]], .32, [vano(0, ...[s2[0], wv, s2[1]]), vano(0, s3[0], wv, s3[1])]);
    for (const [i, [y, h]] of [s2, s3].entries()) { carpint(m, D && !simple, 0, y, wv, h); if (!simple) marco(m, D, 0, y, wv, h, { repisa: !(balcon && !i) }); else if (D) bloque(m, 'moldura', 0, y - .15, .12, wv + .3, .15, .12, true); }
    if (D && !simple) tizones(m, X, w);
  });
}
/** Sillares de tono distinto en el paño liso: la cantera de la foto 01 no es pareja. */
let sem = 7; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
function tizones(m, X, w) { for (let i = 0; i < 5; i++) { const y = 7.55 + .43 * Math.floor(azar() * 14), q = azar() < .5 ? -1 : 1, l = Math.min(X - .86, .45 + azar() * .4), x = q * (X - l / 2 - .02 - azar() * Math.max(0, X - .86 - l)); if (l > .2) cara(m, azar() < .5 ? 'sillar' : 'moldura', x, y, .022, l, .41); } }
/** Balcón de piedra con balaustres sobre ménsulas, de ancho w centrado en x. */
function balcon(m, D, x, w, n = 2) {
  const y = 7.3, d = .95; m.en({ x }, () => {
    moldura(m, 'moldura', [[.0, 6.86], [d - .12, 6.86], [d - .1, 6.98], [d, 7.05], [d + .06, 7.2], [d + .06, y], [0, y]], -w / 2 - .06, w / 2 + .06, 1, 0, 0, true);
    for (let i = 0; i < n; i++) { const q = (i / (n - 1) - .5) * (w - .7); bloque(m, 'moldura', q, 6.45, .7, .42, .42, .7, D); bloque(m, 'moldura', q, 6.2, .42, .36, .26, .42, D); }
    for (const q of [-1, 1]) { m.caja('sillar', q * (w / 2 - .17), y, d - .17, .34, 1.02, .34); m.caja('sillar', q * (w / 2 - .17), y + 1.02, d - .17, .42, .1, .42); }
    riel(m, 'sillar', 0, y + .06, d - .17, w - .66, .12, .24); riel(m, 'sillar', 0, y + .92, d - .17, w - .66, .14, .26); barandal(m, D, -w / 2 + .36, w / 2 - .36, y + .12, d - .17, .74, .25);
    for (const q of [-1, 1]) for (const h of [.06, .92]) m.caja('sillar', q * (w / 2 - .17), y + h - .06, (d - .34) / 2, .2, .12, d - .34);
  });
}
/** Molduras corridas de un paño: zócalo, imposta, arquitrabe, cornisa con dentículos y pretil. */
function corridos(m, D, L, t0, t1, { dy = 0, topY = 15.75, paneles: P = null, simple = false } = {}) {
  moldura(m, 'sillar', [[.1, 0], [.1, Z1 - .1], [.04, Z1 + .03], [0, Z1 + .03]].slice(1), 0, L, 1, t0, t1);
  moldura(m, 'moldura', simple || !D ? [[0, 6.6], [.24, 6.9], [.26, 7.06], [0, 7.14]] : [[0, 6.6], [.08, 6.64], [.1, 6.8], [.24, 6.9], [.26, 7.06], [0, 7.14]], 0, L, 1, t0, t1);
  m.en({ y: dy }, () => {
    if (simple) { moldura(m, 'moldura', [[0, 14.35], [.42, 14.85], [.42, 15.02], [-.1, 15.12]], 0, L, 1, t0, t1); return; }
    moldura(m, 'moldura', !D ? [[0, 13.62], [.1, 13.78], [.1, 13.92], [0, 13.96]] : [[0, 13.62], [.05, 13.64], [.05, 13.76], [.09, 13.78], [.1, 13.92], [0, 13.96]], 0, L, 1, t0, t1);
    if (dy) moldura(m, 'piedra', [[0, 14.0], [0, 14.4]], 0, L, 1, t0, t1);
    moldura(m, 'moldura', D ? COR : COR0, 0, L, 1, t0, t1);
    const p = D ? .62 : 1, k = Math.max(1, Math.round(L / p)); for (let i = 0; i < k; i++) bloque(m, 'sillar', (i + .5) * L / k, 14.58, .56, .22, .17, .36, false);
    if (D) { const kd = Math.round(L / .42); for (let i = 0; i < kd; i++) bloque(m, 'sillar', (i + .5) * L / kd, 14.39, .16, .18, .12, .08, false); }
  });
  pretil(m, D, L, t0, t1, 15.14 + dy, topY, P);
}
function pretil(m, D, L, t0, t1, y0, y1, P) {
  const z = -.1, e = .34, b = y0 + .1, a = y1 - .14;
  moldura(m, 'sillar', [[z, y0 - .1], [z, b], [z - e, b], [z - e, y0 - .1]], 0, L, 1, t0, t1);
  if (!P || !D) moldura(m, 'sillar', [[z, a], [z + .05, a], [z + .05, y1], [z - e - .05, y1], [z - e - .05, a], [z, a]], 0, L, 1, t0, t1); else moldura(m, 'sillar', [[z, a], [z + .05, a + .03], [z + .05, y1 - .02], [z, y1], [z - e, y1], [z - e - .05, y1 - .02], [z - e - .05, a + .03], [z - e, a], [z, a]], 0, L, 1, t0, t1);
  if (!P) { moldura(m, 'piedra', [[z, b], [z, a]], 0, L, 1, t0, t1); moldura(m, 'piedra', [[z - e, a], [z - e, b]], 0, L, 1, t0, t1); return; }
  let s = 0; const C = [...P.map(([c, w]) => [c - w / 2, c + w / 2]), [L, L]];
  for (const [p, q] of C) { if (p > s + .02) m.caja('piedra', (s + p) / 2, b, z - e / 2, p - s, a - b, e - .02); if (q > p) barandal(m, D, p, q, b, z - e / 2, a - b); s = q; }
}

export function construir(m, nivel) {
  const D = nivel === 1; modo.ligero = !D;
  m.en({ ry: GIRO }, () => m.en({ x: X0 }, () => {
    const tr = (x, z, g, fn) => m.en({ x, z, ry: g * Math.PI / 180 }, fn);
    // ---- alas intermedias: 7 ejes ----
    const LW = WX - CX, b = LW / 7;
    for (const x of [-WX, CX]) tr(x, ZW, 0, () => { for (let i = 0; i < 7; i++) eje(m, D, b, { x: b * (i + .5) }); corridos(m, D, LW, x < 0 ? -1 : 0, x < 0 ? 0 : -1, { paneles: Array.from({ length: 7 }, (_, i) => [b * (i + .5), 2.05]) }); });
    // ---- pabellones extremos: 3 ejes y balcón corrido ----
    const LE = EX - WX, e = 2.75, me = (LE - 3 * e) / 2;
    for (const x of [-EX, WX]) tr(x, ZP, 0, () => {
      for (let i = 0; i < 3; i++) eje(m, D, e, { x: me + e * (i + .5), s2: [7.36, 2.55], balcon: true });
      for (const c of [me / 2, LE - me / 2]) lisos(m, D, c, me); balcon(m, D, LE / 2, 7.6, 4);
      corridos(m, D, LE, 1, 1, { paneles: [0, 1, 2].map(i => [me + e * (i + .5), 1.9]) });
    });
    // ---- cuerpo central: pabellones ----
    const LC = CX - PX, mc = (LC - 3.1) / 2;
    for (const x of [-CX, PX]) tr(x, ZP, 0, () => { eje(m, D, 3.1, { x: LC / 2, s2: [7.36, 2.7], s3: [11.8, 1.75], balcon: true }); for (const c of [mc / 2, LC - mc / 2]) lisos(m, D, c, mc, 14.8); balcon(m, D, LC / 2, 3.2, 2); corridos(m, D, LC, 1, 1, { dy: .35, topY: 16.5, paneles: [[LC / 2, 2.9]] }); });
    // costados de los salientes
    const canto = (x, z, g, L, dy, topY, alto) => tr(x, z, g, () => { lisos(m, D, L / 2, L, alto); corridos(m, D, L, 1, -1, { dy, topY }); }), canto2 = (x, z, g, L, dy, topY, alto) => tr(x, z, g, () => { lisos(m, D, L / 2, L, alto); corridos(m, D, L, -1, 1, { dy, topY }); });
    canto(-WX, ZP, 90, ZP - ZW, 0, 15.75); canto2(WX, ZW, -90, ZP - ZW, 0, 15.75); tr(CX, ZP, 90, () => { lisos(m, D, .64, 1.28, 14.8); corridos(m, D, 2.4, 1, 0, { dy: .35, topY: 16.5 }); }); tr(-CX, ZP - 2.4, -90, () => { lisos(m, D, 1.76, 1.28, 14.8); corridos(m, D, 2.4, 0, 1, { dy: .35, topY: 16.5 }); });
    canto(-PX, ZP, 90, ZP - ZL, .35, 16.5, 14.8); canto2(PX, ZL, -90, ZP - ZL, .35, 16.5, 14.8);
    portico(m, D); m.en({ z: ZL }, () => asta(m, D));
    // ---- costados norte y sur (Carranza y Díaz Mirón): 6 ejes ----
    const LS = ZP - ZB, bs = 3.05, ms = (LS - 6 * bs) / 2;
    for (const [x, z, g] of [[EX, ZP, 90], [-EX, ZB, -90]]) tr(x, z, g, () => { for (let i = 0; i < 6; i++) eje(m, D, bs, { x: ms + bs * (i + .5) }); for (const c of [ms / 2, LS - ms / 2]) lisos(m, D, c, ms); corridos(m, D, LS, 1, 1, { paneles: Array.from({ length: 6 }, (_, i) => [ms + bs * (i + .5), 2.05]) }); });
    if (D) tr(EX, ZP, 90, () => { for (const i of [0, 3]) { const x = ms + bs * (i + .5), y = Math.max(FONDO, -.55); m.caja('moldura', x, y, .05, 1.75, 2.0 - y, .16); m.caja('carpinteria', x, y, .1, 1.35, 1.85 - y, .14); m.caja('hierro', x, y, .175, .03, 1.8 - y, .01); for (const q of [-.34, .34]) for (const u of [.25, 1.05]) m.caja('moldura', x + q, u, .168, .42, .6, .01); m.caja('sillar', x, 2.0, .12, 2.0, .12, .34); } }); // accesos al sótano por Carranza (libro de la UAT); lugar exacto inferido
    // ---- fondos: alas y patios (sencillos, inferidos) ----
    const F = 28, G = 8.7, liso = (x, z, g, L, n, t0, t1) => tr(x, z, g, () => { const w = L / n; for (let i = 0; i < n; i++) eje(m, D, w, { x: w * (i + .5), simple: true, bajo: false }); corridos(m, D, L, t0, t1, { simple: true }); });
    liso(EX, ZB, 180, EX - F, 4, 1, 1); liso(F, ZB, -90, ZC - ZB, 3, 1, -1); liso(F, ZC, 180, F - G, 6, -1, -1); liso(G, ZC, 90, ZC - ZB, 3, -1, 1); liso(G, ZB, 180, 2 * G, 5, 1, 1);
    liso(-G, ZB, -90, ZC - ZB, 3, 1, -1); liso(-G, ZC, 180, F - G, 6, -1, -1); liso(-F, ZC, 90, ZC - ZB, 3, -1, 1); liso(-F, ZB, 180, EX - F, 4, 1, 1);
    // ---- azotea ----
    const H = [[-EX, ZP], [-WX, ZP], [-WX, ZW], [-CX, ZW], [-CX, ZL], [CX, ZL], [CX, ZW], [WX, ZW], [WX, ZP], [EX, ZP], [EX, ZB], [F, ZB], [F, ZC], [G, ZC], [G, ZB], [-G, ZB], [-G, ZC], [-F, ZC], [-F, ZB], [-EX, ZB]].map(([x, z]) => [x - Math.sign(x) * (Math.abs(x) === G || Math.abs(x) === F ? (Math.abs(x) === G ? .2 : -.2) : .2), z + (z > 0 ? -.2 : .2)]);
    const s = new THREE.ShapeGeometry(new THREE.Shape(H.map(p => new THREE.Vector2(p[0], -p[1])))); s.rotateX(-Math.PI / 2); s.translate(0, 14.95, 0); m.add(s, 'azotea');
    // fondo del cuerpo central elevado y casetas (vista satelital)
    m.caja('piedra', 0, 14.9, 1.6, 7, .75, 4.2); m.caja('azotea', 33, 14.9, -7, 5.5, .7, 5); m.caja('azotea', -34, 14.9, -8, 4.5, .7, 3.4); if (D) for (const x of [-22, -18, 14, 19, 24]) m.caja('hierro', x, 14.95, 1.5, 1.1, .7, .9);
  }));
  if (D) m.en({ ry: GIRO }, () => entorno(m)); fondo(m, D ? FONDO : 0); limpia(m);
}
/** Banqueta, guarniciones, faroles, bolardos y desplante: solo en el nivel cercano. */
function entorno(m) {
  const S = suelo, zc = 11.55, xe = 43.3, zt = -11.2, pie = [[-EX, ZP], [-WX, ZP], [-WX, ZW], [-CX, ZW], [-CX, ZP], [CX, ZP], [CX, ZW], [WX, ZW], [WX, ZP], [EX, ZP], [EX, ZB], [28, ZB], [28, ZC], [8.7, ZC], [8.7, ZB], [-8.7, ZB], [-8.7, ZC], [-28, ZC], [-28, ZB], [-EX, ZB]].map(([x, z]) => [x + X0, z]);
  cortina(m, 'piedra', pie, () => .02, (x, z) => Math.min(0, S(x, z)) - .6);
  const c = 1.1, borde = [[-xe, zt], [-xe, zc - c], [-xe + c * .3, zc - c * .3], [-xe + c, zc], [xe - c, zc], [xe - c * .3, zc - c * .3], [xe, zc - c], [xe, zt]];
  manto(m, 'banqueta', [...borde, [EX - .1, zt], [EX - .1, ZP - 1.4], [-EX + .1, ZP - 1.4], [-EX + .1, zt]].map(([x, z]) => [x + X0, z]), S, .13);
  guarnicion(m, 'moldura', borde.slice(0, 4), S, { alto: .16 }); guarnicion(m, 'moldura', borde.slice(4), S, { alto: .16 });
  guarnicion(m, 'amarillo', [[-xe + c, zc], [-11.8, zc]], S, { alto: .165 }); guarnicion(m, 'moldura', [[-11.8, zc], [11.4, zc]], S, { alto: .14 }); guarnicion(m, 'amarillo', [[11.4, zc], [xe - c, zc]], S, { alto: .165 });
  // juntas de la banqueta
  const P = []; for (let x = -39; x < 40; x += 3) { const z0 = Math.abs(x) < CX ? 11.1 : Math.abs(x) < WX ? ZW + .1 : ZP + .1, a = [x, z0], b = [x, zc - .2], y = p => S(...p) + .137; if (b[1] - a[1] < .3) continue; for (const q of [[a, b]]) { const [u, v] = q; P.push([u[0] - .015, y(u), u[1]], [v[0] - .015, y(v), v[1]], [v[0] + .015, y(v), v[1]], [u[0] - .015, y(u), u[1]], [v[0] + .015, y(v), v[1]], [u[0] + .015, y(u), u[1]]); } } tris(m, 'moldura', P);
  for (const x of [15.2, 22, 28.8, 35.6]) for (const q of [-1, 1]) farolGlobos(m, { hierro: 'hierro', globo: 'luz', base: 'sillar' }, q * x, S(q * x, zc - .55) + .13, zc - .55);
  for (let i = 0; i < 14; i++) { const x = -11 + i * 1.67; bolardo(m, 'sillar', x, S(x, zc - .3) + .1, zc - .3); }
}
/** Asta con bandera sobre el escudo central. */
function asta(m, D) {
  const x = 0, z = -.4, y0 = 16.2, y1 = 21.2; if (!D) return barrote(m, 'sillar', x, y0, z, .12, y1 - y0);
  m.cil('luz', x, y0, z, .075, .045, y1 - y0 - .1, 7); m.torno('bronce', x, 0, z, [[0, y1 - .16], [.09, y1 - .1], [.09, y1 - .06], [0, y1]], 6, 60);
  const L = 2.3, H = 1.32, n = 7, f = (u, v) => [x + .06 + L * u * .96, y1 - .25 - H * v - .16 * u * u, z + .16 * u * Math.sin(u * 7.5 + v * .8)], F = ['bandera', 'luz', 'escalinata']; // tercios verticales: verde junto al asta
  for (let i = 0; i < n * 3; i++) { const a = i / (3 * n), b = (i + 1) / (3 * n), A = f(a, 0), B = f(b, 0), C = f(b, 1), E = f(a, 1); tris(m, F[Math.floor(i / n)], [E, C, B, E, B, A, A, B, C, A, C, E], 60); }
}
/** Paño ciego estrecho con las mismas hiladas. */
function lisos(m, D, c, w, alto = MU) { m.en({ x: c }, () => { const X = w / 2; cara(m, 'piedra', 0, 0, 0, w, Z1); cara(m, 'moldura', 0, Z1, 0, w, 6.65 - Z1); cara(m, 'piedra', 0, 6.65, 0, w, alto - 6.65); const h = D ? .487 : .975; for (let y = Z1 + .05; y < 6.5; y += h) bloque(m, 'sillar', 0, y, .05, w, h - (D ? .05 : .07), .05, D); }); }

function portico(m, D) {
  const z = ZL, L = 2 * PX, p = 3.07, r = .875, ys = 4.75, z3 = -3.1, y0 = 1.1;
  m.en({ z }, () => {
    // planta baja: tres puertas de arco
    muro(m, 'moldura', conArcos(-PX, PX, 0, 6.65, [-p, 0, p].map(x => [x, r, ys])), .8, [], D ? 14 : 8);
    for (const x of [-p, 0, p]) m.en({ x }, () => {
      const w = x ? p : p; almohadillado(m, 'sillar', { w: x ? p - .02 : p, r, y0: Z1 + .03, ys, y1: 6.65, alto: D ? .437 : .87, llave: true, K: D ? 5 : 3, j: D ? .05 : .07 });
      // interior: vestíbulo oscuro con segundo tramo rojo
      cara(m, 'vidrio', 0, 0, -3.2, 2.6, 6); for (const q of [-1, 1]) { const g = new THREE.PlaneGeometry(2.4, 6); g.rotateY(-q * Math.PI / 2); g.translate(q * 1.3, 3, -2); m.add(g, 'piedra'); } { const g = new THREE.PlaneGeometry(2.6, 2.4); g.rotateX(Math.PI / 2); g.translate(0, 5.95, -2); m.add(g, 'piedra'); }
      m.caja('escalinata', 0, 0, -1.6, 2.6, y0, 3.2); for (let i = 0; i < 4; i++) m.caja('escalinata', 0, y0, -2.05 - i * .15, 2.6, .17 * (i + 1), 2.1 - i * .3);
      // reja de hierro: montante fijo arriba en los tres; hojas cerradas solo en la izquierda (foto 01)
      const zr = -.4, yt = 3.9, R = (cx, cy, w, h, g) => { for (const q of [-1, 1]) { barrote(m, 'hierro', cx + q * w / 2, cy - h / 2, zr, g, h, .03); riel(m, 'hierro', cx, cy + q * h / 2, zr, w, g, .03); } }, an = y => y <= ys ? r : Math.sqrt(Math.max(0, r * r - (y - ys) ** 2));
      if (!D) { riel(m, 'hierro', 0, yt, zr, r * 2, .08); riel(m, 'hierro', 0, ys, zr, r * 2, .06); for (let i = 0; i < 4; i++) { const q = (i + .5) / 4 * 2 - 1; barrote(m, 'hierro', q * r, yt, zr, .03, ys - yt + Math.sqrt(1 - q * q) * r * .98); } }
      else { riel(m, 'hierro', 0, yt, zr, r * 2, .1); for (const y of [4.12, 4.46, 4.62, ys]) riel(m, 'hierro', 0, y, zr, r * 2, .025); for (const q of [-.06, .06]) barrote(m, 'hierro', q, yt, zr, .02, ys - yt + .1); for (const q of [-.8, .8]) barrote(m, 'hierro', q, yt, zr, .02, ys - yt + .1);
        for (const q of [-.43, .43]) for (let k = 0; k < 4; k++) { const a0 = k * Math.PI / 2, a1 = a0 + Math.PI / 2, t = .13; vara(m, 'hierro', [q + t * Math.cos(a0), 4.29 + t * Math.sin(a0), zr], [q + t * Math.cos(a1), 4.29 + t * Math.sin(a1), zr], .013, 3); }
        for (const [q, y0b, h] of [[-.6, 0, .55], [-.3, 0, .78], [.3, 0, .78], [.6, 0, .55]]) barrote(m, 'hierro', q, ys, zr, .02, Math.min(h, an(ys) && Math.sqrt(r * r - q * q)) - .02); for (const f of [.3, .55]) riel(m, 'hierro', 0, ys + f * r, zr, 2 * an(ys + f * r), .02); for (let k = 0; k < 5; k++) { const a0 = Math.PI * (k + .5) / 6, a1 = Math.PI * (k + 1.5) / 6, t = .62; vara(m, 'hierro', [t * Math.cos(a0), ys + t * Math.sin(a0), zr], [t * Math.cos(a1), ys + t * Math.sin(a1), zr], .013, 3); } }
      if (x < 0 && !D) { for (let i = 0; i <= 6; i++) barrote(m, 'hierro', -r + .03 + (2 * r - .06) * i / 6, y0, zr, .035, yt - y0); for (let i = 0; i < 4; i++) riel(m, 'hierro', 0, y0 + .1 + i * (yt - y0) / 4, zr, r * 2, .04); }
      if (D && x < 0) { modo.ligero = true; for (const q of [-1, 1]) { const c = q * r / 2; for (const u of [-.42, 0, .42]) barrote(m, 'hierro', c + u * .98, y0, zr, u ? .05 : .022, yt - y0); for (let f = 0; f < 9; f++) for (const u of [-.21, .21]) R(c + u, y0 + .19 + f * .31, f % 2 ? .3 : .16, f % 2 ? .16 : .3, .022); } riel(m, 'hierro', 0, y0 + .03, zr, 2 * r, .06); modo.ligero = false; m.caja('bronce', 0, 2.0, zr, .34, .3, .07); }
      if (D && x) { const q = Math.sign(x); if (x > 0) for (const u of [-1, 1]) m.en({ x: u * (r - .03), z: zr - .45 }, () => { for (let f = 0; f < 9; f++) m.caja('hierro', 0, y0 + .04 + f * .31, 0, .025, .16, f % 2 ? .3 : .7); for (const z of [-.42, 0, .42]) m.caja('hierro', 0, y0, z, .035, yt - y0, .035); }); }
      if (D && !x) { const e = new THREE.Shape(); e.moveTo(-.2, .46); e.lineTo(.2, .46); e.lineTo(.21, .16); e.quadraticCurveTo(.19, .06, 0, 0); e.quadraticCurveTo(-.19, .06, -.21, .16); m.en({ y: 5.02, z: zr + .12 }, () => m.placa('sillar', e, .08, [], 3)); }
    });
    for (const x of [-PX + .16, -p / 2, p / 2, PX - .16]) { const a = Math.abs(x) > 3 ? .5 : p - 2 * r; m.caja('sillar', Math.sign(x) * (Math.abs(x) > 3 ? (PX + p + r) / 2 : p / 2), 0, .02, Math.abs(x) > 3 ? PX - p - r : a, Z1, .24); }
    m.en({ x: -PX }, () => moldura(m, 'moldura', [[0, 6.6], [.08, 6.64], [.1, 6.8], [.26, 6.92], [.3, 7.06], [.3, 7.3], [-3.2, 7.3]], 0, L, 1));
    // escalinata roja de 7 peldaños
    for (let i = 0; i < 7; i++) { const d = .32 * (6 - i) + .35, h = y0 * (i + 1) / 7, ancho = i < 5 ? 2 * (4.55 + (6 - i) * .16) : L - .02; if (i < 4) m.caja('escalinata', 0, 0, .9 + (d - .3) / 2, ancho, h, d - .3 + .4); m.caja('escalinata', 0, 0, d / 2 - .1, L - .04, h, d + .2); }
    if (D) { // pasamanos de la puerta norte, placas del pabellón y ola labrada bajo la loggia
      const xh = PX - .62; vara(m, 'hierro', [xh, 2.0, .1], [xh, .95, 2.45], .022, 5); vara(m, 'hierro', [xh, 1.55, .1], [xh, .5, 2.45], .012, 4); for (const [z2, a] of [[.15, 1.1], [1.25, .62], [2.4, .1]]) vara(m, 'hierro', [xh, a, z2], [xh, a + .92, z2], .02, 5);
      for (let i = 0; i < 40; i++) { const g = new THREE.CircleGeometry(.07, 6); g.translate(-PX + .1 + (i + .5) * (L - .2) / 40, 7.18, .315); m.add(g, i % 2 ? 'moldura' : 'sillar'); }
      m.en({ z: ZP - ZL }, () => { m.caja('hierro', PX + .62, .95, .03, .72, .78, .05); m.caja('hierro', PX + 4.35, 1.05, .03, .5, .46, .05); });
    }
    // loggia de doble altura
    const yl = 7.3, yt = 13.65; m.en({ z: z3 }, () => {
      const V = [-2.85, 0, 2.85], a = [[7.75, 1.7], [11.05, 1.8]]; muro(m, 'piedra', [[-PX, yl], [PX, yl], [PX, yt + .1], [-PX, yt + .1]], .3, V.flatMap(x => a.map(([y, h]) => vano(x, y, 1.05, h))));
      for (const x of V) for (const [i, [y, h]] of a.entries()) { carpint(m, D, x, y, 1.05, h); marco(m, D, x, y, 1.05, h, { repisa: !!i }); }
      moldura(m, 'moldura', [[0, 13.2], [.18, 13.4], [.18, 13.66]], -PX, PX, 1);
    });
    for (const q of [-1, 1]) m.en({ x: q * PX, z: q > 0 ? z3 : 0, ry: -q * Math.PI / 2 }, () => { m.en({ x: -z3 / 2 }, () => { const c = 0; muro(m, 'piedra', [[-1.55, yl], [1.55, yl], [1.55, yt + .1], [-1.55, yt + .1]], .25, [vano(c, 7.75, .95, 1.7), vano(c, 11.05, .95, 1.8)]); for (const [y, h] of [[7.75, 1.7], [11.05, 1.8]]) { carpint(m, D, c, y, .95, h); marco(m, D, c, y, .95, h, { repisa: y > 9 }); } }); });
    { const g = new THREE.PlaneGeometry(L, 3.1); g.rotateX(Math.PI / 2); g.translate(0, yt, z3 / 2); m.add(g, 'moldura'); }
    // entablamento
    m.caja('piedra', 0, yt, -.35, L, 1.2, .7); m.en({ x: -PX }, () => corridosPortico(m, D, L));
    // columnas jónicas y medias pilastras
    const N = D ? 28 : 12; for (const x of [-1.46, 1.46]) m.en({ x, y: yl, z: -.28 }, () => {
      m.caja('sillar', 0, 0, 0, 1.12, .16, 1.12); m.torno('sillar', 0, 0, 0, D ? [[.54, .16], [.58, .22], [.54, .3], [.47, .33], [.5, .39], [.46, .45], [.435, .5], [.43, 2.2], [.37, 5.72], [.41, 5.76], [.41, 5.84]] : [[.56, .16], [.56, .3], [.44, .46], [.43, 2.2], [.37, 5.72], [.41, 5.84]], N, 40);
      m.torno('bronce', 0, 0, 0, [[.44, 3.15], [.46, 3.17], [.46, 3.24], [.44, 3.26]], N); m.torno('bronce', 0, 0, 0, [[.5, .4], [.51, .42], [.51, .46], [.47, .47]], N);
      m.caja('sillar', 0, 5.84, 0, .98, .16, .86); m.caja('sillar', 0, 6.2, 0, 1.06, .15, 1.0);
      for (const q of [-1, 1]) for (const f of [-1, 1]) { const c = new THREE.CylinderGeometry(.2, .2, .3, D ? 16 : 8); c.rotateX(Math.PI / 2); c.translate(q * .4, 6.0, f * .3); m.add(c, 'sillar'); if (D) { const t = new THREE.CylinderGeometry(.09, .09, .06, 10); t.rotateX(Math.PI / 2); t.translate(q * .4, 6.0, f * .47); m.add(t, 'moldura'); } }
      m.caja('sillar', 0, 5.98, 0, .8, .22, .84);
    });
    for (const q of [-1, 1]) { m.caja('sillar', q * (PX - .2), yl, -.3, .4, 5.9, .7); m.caja('sillar', q * (PX - .24), yl, -.3, .5, .35, .8); m.caja('sillar', q * (PX - .26), yl + 5.9, -.3, .54, .42, .84); }
    for (const x of [-2.9, 0, 2.9]) { m.caja('sillar', x, yl, .02, x ? 1.7 : 1.75, .52, .3); m.caja('moldura', x, yl + .52, .02, x ? 1.8 : 1.85, .08, .38); }
    // marco de bronce, águila estilizada y réplica de la campana
    m.en({ z: -1.0 }, () => { const w = 1.78; for (const q of [-1, 1]) m.caja('bronce', q * w / 2, yl, 0, .12, 3.75, .14); m.caja('bronce', 0, 11, 0, w + .12, .14, .14); m.caja('bronce', 0, 9.75, -.04, w, 1.25, .05); m.caja('hierro', 0, 9.72, .05, w * .86, .08, .16);
      const a = new THREE.Shape(); a.moveTo(-.76, 9.78); a.lineTo(.76, 9.78); a.lineTo(.74, 9.95); a.quadraticCurveTo(.5, 10.0, .46, 10.35); a.quadraticCurveTo(.42, 10.72, .2, 10.8); a.lineTo(.12, 10.72); a.lineTo(.08, 10.9); a.lineTo(-.1, 10.9); a.lineTo(-.12, 10.72); a.lineTo(-.2, 10.8); a.quadraticCurveTo(-.42, 10.72, -.46, 10.35); a.quadraticCurveTo(-.5, 10.0, -.74, 9.95); a.lineTo(-.76, 9.78); m.en({ z: .1 }, () => m.placa('hierro', a, .1, [], D ? 6 : 2));
      m.torno('bronce', 0, 8.92, .3, D ? [[.0, .1], [.36, .1], [.45, 0], [.44, .06], [.36, .16], [.28, .36], [.25, .6], [.2, .72], [.08, .78], [.0, .8]] : [[0, .1], [.45, 0], [.3, .3], [.24, .66], [0, .8]], D ? 24 : 10); m.caja('hierro', 0, 9.68, .18, .1, .1, .5); if (D) m.cil('hierro', 0, 8.84, .3, .06, .04, .3, 8); });
  });
}
function corridosPortico(m, D, L) {
  m.en({ y: .35 }, () => { moldura(m, 'moldura', [[0, 13.32], [.05, 13.34], [.05, 13.46], [.1, 13.5], [.1, 13.64], [0, 13.68]], 0, L, 1); moldura(m, 'moldura', D ? COR : COR0, 0, L, 1, -1, -1);
    const k = Math.round(L / (D ? .62 : 1)); for (let i = 0; i < k; i++) bloque(m, 'sillar', (i + .5) * L / k, 14.58, .56, .22, .17, .36, false); if (D) { const kd = Math.round(L / .42); for (let i = 0; i < kd; i++) bloque(m, 'sillar', (i + .5) * L / kd, 14.39, .16, .18, .12, .08, false); } });
  pretil(m, D, L, 0, 0, 15.5, 16.3, [[1.5, 2], [L - 1.5, 2]]);
  // escudo de piedra con roleos
  m.en({ x: L / 2, z: -.05 }, () => { m.caja('sillar', 0, 15.55, 0, 2.7, .75, .24); const e = new THREE.Shape(); e.moveTo(-.42, 17.05); e.quadraticCurveTo(-.2, 17.22, 0, 17.12); e.quadraticCurveTo(.2, 17.22, .42, 17.05); e.lineTo(.44, 16.25); e.quadraticCurveTo(.4, 15.95, 0, 15.72); e.quadraticCurveTo(-.4, 15.95, -.44, 16.25); m.en({ z: .34 }, () => m.placa('sillar', e, .3, [], D ? 8 : 3));
    m.en({ z: .4 }, () => { m.caja('moldura', 0, 16.02, 0, .56, .86, .05); if (D) { m.caja('sillar', 0, 16.42, .03, .56, .05, .04); m.caja('sillar', 0, 16.02, .03, .05, .86, .04); } }); m.caja('sillar', 0, 17.1, .15, .5, .2, .3);
    for (const q of [-1, 1]) { const g = new THREE.Shape(); g.moveTo(q * .42, 16.3); g.lineTo(q * 1.3, 16.3); g.quadraticCurveTo(q * 1.28, 16.5, q * .95, 16.52); g.quadraticCurveTo(q * .8, 16.95, q * .42, 17.0); m.en({ z: .14 }, () => m.placa('moldura', g, .26, [], D ? 8 : 3)); } });
}
