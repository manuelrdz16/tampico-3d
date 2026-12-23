// Faro de la Barra (Ciudad Madero, 1883, Keystone Bridge Co.). Torre calada hexagonal de hierro, 7 tramos y tubo central con escalera.
// Posición: Cuaderno de Faros de la Dirección General de Capitanías de Puerto (2026), 22°15'49.4038"N 97°47'40.9077"O.
// Alturas y diámetros medidos en fotografía (postal de 1910, silueta antigua y foto de 2023) con H = 40 m. Base hexagonal de 8.2 m por lado, publicada.
import { THREE, arco, vano } from '../kit.mjs';

export const paneles = {
  hierro_blanco: { color: '#EDEEEC', rugosidad: .55, metal: .05 },
  oxido: { color: '#927468', rugosidad: .9 },
  vidrio: { color: '#C9D6DC', rugosidad: .12, metal: .1 },
  hueco: { color: '#3C444B', rugosidad: .4 },
  concreto: { color: '#C9C1B2', rugosidad: .92 },
  encalado: { color: '#E4DFD3', rugosidad: .9 },
  suelo: { color: '#A9A08F', rugosidad: .97 },
};
export const ficha = {
  name: 'Faro de la Barra', center: [-97.7946966, 22.2637233], height_m: 40,
  height_source: 'https://www.gob.mx/cms/uploads/attachment/file/1098037/CF_Golfo_12082026.pdf', author: 'Tampico 3D',
  extra: { altura_tipo: 'publicada', incluye: 'Del suelo a la punta de la ventila de la cúpula, con el zócalo. El plano focal oficial (43 m) se mide sobre el nivel del mar.' },
};
const GIRO = 9.1 * Math.PI / 180; // caras paralelas a la calle Primera del Vigía (orientación supuesta)
const NIV = [.9, 4.8, 9.9, 14.8, 19.3, 23.4, 27.3, 30.7], R0 = 5.85, R1 = 1.95;
const radio = y => R0 + (R1 - R0) * (y - .9) / 29.8, V6 = (r, y, i) => [r * Math.sin(i * Math.PI / 3 + Math.PI / 6), y, r * Math.cos(i * Math.PI / 3 + Math.PI / 6)];

export function construir(m, nivel) { m.en({ ry: GIRO }, () => faro(m, nivel === 1)); }
function faro(m, fino) {
  const hex = r => [...Array(6)].map((_, i) => { const p = V6(r, 0, i); return [p[0], p[2]]; }).reverse(), W = 'hierro_blanco', L = fino ? 28 : 14;
  const polo = (r, i, n) => [r * Math.sin(i / n * 2 * Math.PI), r * Math.cos(i / n * 2 * Math.PI)];
  // Zócalo hexagonal
  m.prisma('concreto', hex(8.2), 0, .75); m.prisma('concreto', hex(7.9), .75, .15);
  if (fino) entorno(m, hex);
  // Patas, anillos y tirantes
  for (let i = 0; i < 6; i++) {
    m.barra(W, V6(R0, .9, i), V6(R1, 30.9, i), .17, fino ? 12 : 6, .14);
    m.cil('concreto', V6(R0, 0, i)[0], .9, V6(R0, 0, i)[2], .5, .42, .3, fino ? 12 : 6);
    for (let k = 0; k < 7; k++) {
      const a = NIV[k] + (k ? 0 : .3), b = NIV[k + 1], ra = radio(a), rb = radio(b);
      if (k < 6) { m.barra(W, V6(rb, b, i), V6(rb, b, i + 1), .1, fino ? 8 : 4); m.barra(W, V6(rb, b, i), V6(1.05, b, i), .055, fino ? 6 : 3); }
      const g = fino ? .024 : .05, n = fino ? 5 : 3; m.barra(W, V6(ra, a + .1, i), V6(rb, b - .1, i + 1), g, n); m.barra(W, V6(ra, a + .1, i + 1), V6(rb, b - .1, i), g, n);
      if (fino) { // nudos con brida y óxido, tensores
        const p = V6(rb, b, i), q = V6(radio(b - .3), b - .3, i), t = V6(radio(b + .28), b + .28, i); m.barra(W, q, t, .22, 12); if ((i + 2 * k) % 5 === 0) m.barra('oxido', V6(radio(b - .36), b - .36, i), q, .235, 12);
        const c = V6(ra, a + .1, i), d = V6(rb, b - .1, i + 1), h = u => c.map((v, j) => v + (d[j] - v) * u); m.barra(W, h(.46), h(.54), .05, 6);
        const o = [1.08 * Math.sin(i * Math.PI / 3 + Math.PI / 6), a + .35, 1.08 * Math.cos(i * Math.PI / 3 + Math.PI / 6)]; m.barra(W, V6(rb, b - .1, i), o, .022, 5); // tirante de la pata al tubo central (foto 01)
        if (k < 6) m.en({ x: 0, y: 0, z: 0 }, () => m.caja(W, p[0], b - .16, p[2], .3, .32, .3, i * Math.PI / 3)); }
    }
  }
  if (fino) for (let i = 0; i < 6; i++) { const q = V6(R0, 1.18, i), g = (i * 60 + 30) * Math.PI / 180; m.caja(W, q[0], q[1], q[2], .72, .07, .72, g); m.caja('oxido', q[0], q[1] - .03, q[2], .78, .04, .78, g); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const d = .27, c = Math.cos(g), s = Math.sin(g); m.cil('oxido', q[0] + d * (a * c + b * s), 1.24, q[2] + d * (b * c - a * s), .04, .04, .09, 5); } } // placa y anclas de cada pata
  // Tubo central con costuras y ventanas de arco
  m.cil(W, 0, .9, 0, 1.12, 1.08, 30.2, fino ? 32 : 14);
  if (fino) for (let y = 3.4; y < 30; y += 2.45) m.cil(y > 13 && y < 16 ? 'oxido' : W, 0, y, 0, 1.17, 1.17, .12, 32);
  if (fino) for (let i = 0; i < 26; i++) { // escurrimientos de óxido bajo las costuras (foto 01); la posición de cada uno es libre
    const z = k => { const v = Math.sin((i + 1) * k) * 43758.5; return v - Math.floor(v); }, y = 3.4 + 2.45 * Math.floor(z(12.9) * 11), al = .3 + z(78.2) * 1.3, an = .035 + z(3.7) * .08, a = z(9.1) * 6.283, q = (w, h) => [1.135 * Math.sin(a + w), y - h, 1.135 * Math.cos(a + w)], P = [q(-an, 0), q(-an * .45, al * .45), q(an, 0), q(an, 0), q(-an * .45, al * .45), q(an * .4, al * .55), q(-an * .45, al * .45), q(0, al), q(an * .4, al * .55)], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); m.add(g, 'oxido', 60); }
  [[6.7, .9], [11.9, 3.6], [16.6, .2], [21.2, 4.4], [28.6, 5.3]].forEach(([y, a]) => m.en({ ry: a, y }, () => { m.en({ z: 1.19 }, () => { m.placa(W, [[-.42, -.2], [.42, -.2], [.42, 1.95], [-.42, 1.95]], .3); m.en({ z: .03 }, () => m.placa('hueco', contorno(.44, 1.5), .06, [], fino ? 8 : 3)); if (fino) { m.caja(W, 0, -.28, .02, .98, .1, .22); m.caja(W, 0, .7, .04, .46, .05, .04); } }); }));
  if (fino) m.en({ ry: Math.PI * .5, y: .9 }, () => m.en({ z: 1.16 }, () => { m.placa(W, [[-.6, 0], [.6, 0], [.6, 2.3], [-.6, 2.3]], .3); m.en({ z: .03 }, () => m.placa('hueco', contorno(.8, 2.05), .06)); }));
  // Cuarto de servicio: tambor hexagonal, una ventana por cara
  m.prisma('oxido', hex(1.95), 30.45, .28); m.prisma(W, hex(2.18), 30.7, .62); m.prisma(W, hex(2.3), 31.28, .14); m.prisma(W, hex(2.05), 31.4, 2.35);
  for (let i = 0; i < 6; i++) m.en({ ry: i * Math.PI / 3 }, () => {
    m.en({ z: 2.05 * Math.cos(Math.PI / 6), y: 31.62 }, () => { m.en({ z: .06 }, () => m.placa(W, [[-.44, 0], [.44, 0], [.44, 1.72], [-.44, 1.72]], .1, fino ? [vano(0, .12, .6, 1.48)] : [])); m.caja('hueco', 0, .12, fino ? .0 : .05, .6, 1.48, .04); if (fino) { m.caja(W, 0, .12, .03, .045, 1.48, .04); for (const y of [.5, .9, 1.26]) m.caja(W, 0, y, .03, .6, .04, .04); m.caja(W, 0, -.06, .09, 1, .08, .16); } });
    // Ménsula curva en la esquina
    m.en({ ry: Math.PI / 6 }, () => m.en({ z: 0, x: .06, ry: -Math.PI / 2 }, () => m.placa(W, mensula(fino ? 10 : 4), .12))); });
  // Balcón principal
  m.torno('oxido', 0, 33.66, 0, [[0, 0], [2.5, 0], [2.82, .06], [2.86, .16], [0, .16]], L); m.torno(W, 0, 33.8, 0, [[0, 0], [2.84, 0], [2.84, .1], [0, .1]], L);
  baranda(m, 2.72, 33.9, 1.02, fino ? 18 : 12, fino, polo);
  // Cuerpo bajo y balcón chico
  m.torno(W, 0, 33.9, 0, [[0, 0], [1.74, 0], [1.74, .12], [1.62, .16], [1.62, 1.45], [1.78, 1.55], [0, 1.55]], L); if (fino) for (let i = 0; i < 12; i++) { const p = polo(1.66, i + .5, 12); m.barra('oxido', [p[0], 35.05, p[1]], [p[0] * 1.17, 35.5, p[1] * 1.17], .05, 5); }
  if (fino) m.en({ ry: 2.1, y: 34 }, () => m.en({ z: 1.68 }, () => { m.placa(W, [[-.42, 0], [.42, 0], [.42, 1.36], [-.42, 1.36]], .2); m.en({ z: .02 }, () => m.placa('hueco', contorno(.6, 1.26), .05)); }));
  m.torno(W, 0, 35.45, 0, [[0, 0], [1.98, 0], [2, .05], [2, .12], [0, .12]], L); baranda(m, 1.93, 35.57, .95, 12, fino, polo);
  // Linterna
  m.cil(W, 0, 35.57, 0, 1.52, 1.52, .4, L); if (!fino) m.cil('vidrio', 0, 35.97, 0, 1.45, 1.45, 2.05, 12);
  else { // linterna abierta entre montantes: se ve el cielo a través (foto 01). Adentro, óptica de segundo orden sobre pedestal: el orden está publicado, la forma es inferida
    m.cil(W, 0, 35.97, 0, .34, .3, .42, 12); m.cil('oxido', 0, 36.36, 0, .52, .52, .08, 16);
    const P = []; for (let k = 0; k < 9; k++) { const y = k / 9 * 1.36, q = .7 * Math.sqrt(1 - ((k + .5 - 4.5) / 6.2) ** 2); P.push([q - .07, y], [q, y + .075], [q - .07, y + .15]); } m.torno('vidrio', 0, 36.46, 0, [[0, 0], ...P, [0, 1.38]], 16, 10);
    for (let i = 0; i < 6; i++) { const q = polo(.66, i, 6); m.barra('oxido', [q[0], 36.4, q[1]], [q[0], 37.86, q[1]], .022, 4); } }
  for (let i = 0; i < 12; i++) { const p = polo(1.47, i, 12); m.barra(W, [p[0], 35.9, p[1]], [p[0], 38.05, p[1]], fino ? .04 : .055, fino ? 6 : 4); }
  for (const y of fino ? [36.65, 37.33] : [36.65]) m.torno(W, 0, y, 0, [[1.44, 0], [1.5, 0], [1.5, .05], [1.44, .05]], 12, 20);
  // Cúpula con ventila
  const cu = []; for (let i = 0; i <= (fino ? 10 : 5); i++) { const a = i / (fino ? 10 : 5) * 1.42; cu.push([1.68 * Math.cos(a), 38.12 + 1.28 * Math.sin(a)]); }
  m.torno(W, 0, 0, 0, [[0, 37.98], [1.72, 37.98], [1.74, 38.05], [1.7, 38.12], ...cu, [.24, 39.42], [.2, 39.62], [.17, 39.9], [.1, 40], [0, 40]], L, 40);
  if (fino) { for (let i = 0; i < 12; i++) { const q = cu.slice(0, 9).map(([r, y]) => { const p = polo(r + .012, i, 12); return [p[0], y + .01, p[1]]; }); for (let k = 0; k + 1 < q.length; k++) m.barra(W, q[k], q[k + 1], .022, 4); } m.torno('oxido', 0, 37.93, 0, [[1.5, 0], [1.73, 0], [1.73, .05], [1.5, .05]], L); }
}
/** Lo que rodea la torre: remate del zócalo, escalones, plancha y la caseta de losa plana. */
function entorno(m, hex) {
  // y=0 es el límite inferior del estándar: la plancha y la caseta arrancan ahí
  m.prisma('suelo', hex(9.7), 0, .22); m.prisma('encalado', hex(8.32), .72, .14, [hex(7.7)]);
  for (let i = 0; i < 6; i++) m.en({ ry: i * Math.PI / 3 }, () => { for (const x of [-2.7, 0, 2.7]) m.caja('suelo', x, .22, 7.115, .05, .5, .05); });
  m.en({ ry: Math.PI / 3 }, () => { for (let k = 0; k < 4; k++) m.caja('concreto', 0, 0, 7.1 + .16 + k * .32, 1.7, .72 - k * .18, .34); for (const x of [-.95, .95]) m.caja('encalado', x, 0, 7.75, .2, .86, 1.35); }); // escalones (inferidos)
  // Caseta entre la torre y la calle Primera del Vigía, como se ve en la foto de 1984: losa delgada y volada, columnas y muro al fondo
  m.en({ x: 11.1, y: .3, z: -1.6, ry: -GIRO + 9.1 * Math.PI / 180 }, () => {
    const L = 10.6, F = 3.9; m.caja('suelo', 0, -.3, 0, F + .3, .46, L + .2); // el terreno sube 30 cm de ese lado
    m.caja('encalado', 0, 2.82, 0, F + .5, .3, L + .5); m.caja('suelo', 0, 3.12, 0, F + .3, .03, L + .3);
    const muro = (x, z, a, f) => m.caja('encalado', x, .16, z, a, 2.66, f); muro(-1.75, .6, .16, 7.6); muro(-.45, -3.1, 2.6, .16); muro(-.45, 4.3, 2.6, .16);
    m.en({ x: .85, y: .16, z: .6, ry: Math.PI / 2 }, () => { const v = []; const h = (x, y, a, b) => v.push(vano(x, y, a, b)); h(-2.5, 0, .95, 2.1); h(-.7, .95, 1.4, 1.1); h(1.7, .95, 1.4, 1.1); m.placa('encalado', [[-3.7, 0], [3.7, 0], [3.7, 2.66], [-3.7, 2.66]], .16, v); m.caja('hueco', -2.5, 0, -.11, .95, 2.1, .05); for (const x of [-.7, 1.7]) { m.caja('hueco', x, .95, -.11, 1.4, 1.1, .05); m.caja('encalado', x, .95, -.06, .05, 1.1, .05); m.caja('encalado', x, 1.45, -.06, 1.4, .05, .05); m.caja('concreto', x, .85, .02, 1.6, .09, .22); } });
    for (const z of [-4.9, -2.45, 0, 2.45, 4.9]) m.caja('encalado', 1.75, .16, z, .16, 2.66, .16);
  });
}
function contorno(w, h) { const r = w / 2, s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return s; }
/** Perfil [distancia al eje, y] de la ménsula, curva hacia afuera bajo el balcón. */
function mensula(n) { const P = [[1.9, 31.35], [1.9, 33.7], [2.72, 33.7], [2.72, 33.5]]; for (let i = 1; i <= n; i++) { const a = i / n * Math.PI / 2; P.push([2.72 - .62 * Math.sin(a), 33.5 - 2.15 * (1 - Math.cos(a)) * 1]); } return P.reverse(); }
function baranda(m, r, y, h, n, fino, polo) { const W = 'hierro_blanco', S = fino ? 36 : 12;
  for (let i = 0; i < n; i++) { const p = polo(r, i, n); m.barra(W, [p[0], y, p[1]], [p[0], y + h + .05, p[1]], fino ? .028 : .04, fino ? 6 : 3); }
  for (const k of fino ? [.36, .68, 1] : [.5, 1]) for (let i = 0; i < S; i++) { const a = polo(r, i, S), b = polo(r, i + 1, S); m.barra(W, [a[0], y + h * k, a[1]], [b[0], y + h * k, b[1]], fino ? .02 : .032, fino ? 5 : 3); } }
