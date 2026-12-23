// Antigua Aduana Marítima de Tampico, 1902. Marco local: +Z sale de la fachada poniente, x a la derecha del que la mira (sur).
// Largo por huella (70.4 m), ancho publicado (46 m más aleros), alturas por fotogrametría con una persona de escala.
import { THREE, arco } from '../kit.mjs';
const { PI, sin, cos, min, max, abs } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z), V2 = (x, y) => new THREE.Vector2(x, y);

export const paneles = {
  ladrillo: { color: '#a85845', rugosidad: .92, metal: 0 },
  lamina: { color: '#2f5f3d', rugosidad: .8, metal: 0 },
  hierro: { color: '#4f8784', rugosidad: .55, metal: .15 },
  canalon: { color: '#a9b0ae', rugosidad: .6, metal: .1 },
  piedra: { color: '#8f7c6e', rugosidad: .92, metal: 0 },
  madera: { color: '#a8804f', rugosidad: .8, metal: 0 },
  vidrio: { color: '#1c2326', rugosidad: .3, metal: 0 },
  crema: { color: '#d8cbb8', rugosidad: .9, metal: 0 },
  piso: { color: '#8b8579', rugosidad: .95, metal: 0 },
};
export const ficha = {
  name: 'Antigua Aduana Marítima', center: [-97.857619, 22.211086], height_m: 22.9,
  height_source: 'https://dialnet.unirioja.es/descarga/articulo/7433664.pdf', author: 'Tampico 3D',
  extra: { altura_tipo: 'estimada', incluye: 'De la explanada a la punta de los pararrayos de los frontones; a la cumbrera son 18.4 m, con el andén de 1.1 m. Estimación propia por fotogrametría (margen de 1.5 m); la página enlazada publica planta y niveles, no la altura.' },
};
const AN = 46, LA = 70.4, A = AN / 2, F = LA / 2, S3 = AN / 3, S5 = LA / 5, PB = 1.1, FL = 6.87, YE = 12.75, YC = 17.3; // ancho, largo, medios, secciones, andén, piso alto, alero, cumbrera

function rosca(m, p, x, y, r0, r1, z, esp, n = 10) {
  const P = [], q = (r, a, k) => [x + cos(a) * r, y + sin(a) * r, z + k], c = (a, b, d, e) => P.push(...a, ...b, ...d, ...a, ...d, ...e);
  for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n; c(q(r0, a, esp), q(r1, a, esp), q(r1, b, esp), q(r0, b, esp)); c(q(r1, a, 0), q(r1, b, 0), q(r1, b, esp), q(r1, a, esp)); if (r0 > .01) c(q(r0, a, esp), q(r0, b, esp), q(r0, b, 0), q(r0, a, 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.add(g, p, 45);
}
const hoja = (m, p, x, y, z, w, h) => m.add(new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, z), p);
/** Faldón de techo: polígono (antihorario visto desde arriba) con espesor hacia abajo. */
function faldon(m, p, Q, t = .16) {
  const P = [], n = Q.length, B = Q.map(([x, y, z]) => [x, y - t, z]); for (let i = 1; i < n - 1; i++) { P.push(...Q[0], ...Q[i], ...Q[i + 1]); P.push(...B[0], ...B[i + 1], ...B[i]); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; P.push(...B[i], ...B[j], ...Q[j], ...B[i], ...Q[j], ...Q[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.add(g, p, 1);
}
/** Barra ligera sin tapas, con normales suaves. */
function tubo(m, p, a, b, r, n = 4) { const A = V3(...a), d = V3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n, 1, true); g.rotateY(PI / n); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize())); g.translate(...a); m.add(g, p, 130); }
/** Columna de hierro colado con capitel y placa de apoyo. */
function columna(m, L, x, y, z, h) {
  if (L) { m.torno('hierro', x, y, z, [[.19, 0], [.19, .12], [.15, .22], [.115, .34], [.1, h - .42], [.135, h - .38], [.1, h - .32], [.19, h - .1]], 9, 50); m.caja('hierro', x, y + h - .12, z, .42, .12, .46); for (const a of [0, PI / 2, PI, -PI / 2]) m.en({ x, y: y + h - .3, z, ry: a }, () => tubo(m, 'hierro', [0, 0, .1], [0, .17, .2], .035, 4)); }
  else { m.torno('hierro', x, y, z, [[.17, 0], [.11, .3], [.1, h - .35], [.2, h]], 6, 130); }
}
/** Barandal de hierro con paños en aspa. */
function barandal(m, L, x0, x1, y, z) {
  const w = x1 - x0; for (const [h, t] of L ? [[.1, .03], [.8, .026], [1.0, .042]] : [[.1, .04], [1.0, .055]]) tubo(m, 'hierro', [x0, y + h, z], [x1, y + h, z], t);
  const n = L ? 4 : 3, p = w / n; for (let i = 0; i < n; i++) { const X = x0 + (i + .5) * p; if (i) tubo(m, 'hierro', [x0 + i * p, y, z], [x0 + i * p, y + 1, z], .032);
    if (L) { for (const s of [-1, 1]) { tubo(m, 'hierro', [X - s * p * .44, y + .12, z], [X + s * p * .44, y + .78, z], .017, 3); tubo(m, 'hierro', [X + s * p * .25, y + .1, z], [X + s * p * .25, y + .8, z], .015, 3); } const g = new THREE.TorusGeometry(.13, .02, 3, 9); g.translate(X, y + .45, z); m.add(g, 'hierro', 130); for (let k = 0; k < 4; k++) { const q = x0 + (i + (k + .5) / 4) * p; tubo(m, 'hierro', [q, y + .8, z], [q, y + 1, z], .014, 3); } }
    else for (let k = 1; k < 4; k++) { const q = x0 + (i + k / 4) * p; tubo(m, 'hierro', [q, y + .1, z], [q, y + 1, z], .03, 3); } }
}
/** Media rosca plana por delante del muro, para el nivel ligero. */
function aroPlano(m, x, y, r0, r1, z, n) { const P = [], q = (r, i) => [x + cos(PI * i / n) * r, y + sin(PI * i / n) * r, z]; for (let i = 0; i < n; i++) P.push(...q(r0, i), ...q(r1, i), ...q(r1, i + 1), ...q(r0, i), ...q(r1, i + 1), ...q(r0, i + 1)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.add(g, 'piedra'); }
/** Tramo alto: cinco arcos sobre columnas. cx centro del tramo, w ancho, p paso, dx corrimiento de la arquería. */
function arqueria(m, L, cx, w, p, dx) {
  const R = p / 2 - .15, ys = 10.02, x0 = cx + dx - 2.5 * p, n = L ? 12 : 5, C = [[cx - w / 2, FL]], c = [];
  for (let i = 0; i < 5; i++) { const X = x0 + (i + .5) * p; c.push(X); C.push([X - R, i ? ys + .12 : FL]); if (!i) C.push([X - R, ys + .12]); for (let k = 1; k < n; k++) { const a = PI - PI * k / n; C.push([X + cos(a) * R, ys + .12 + sin(a) * R]); } C.push([X + R, ys + .12]); if (i === 4) C.push([X + R, FL]); }
  C.push([cx + w / 2, FL], [cx + w / 2, YE], [cx - w / 2, YE]); m.placa('ladrillo', new THREE.Shape(C.map(q => V2(...q))), .42);
  c.forEach((X, i) => { if (L) rosca(m, 'piedra', X, ys + .12, R - .03, R + .15, -.02, .1, n); else aroPlano(m, X, ys + .12, R, R + .15, .06, n); if (L) m.caja('piedra', X, ys + .02 + R, .02, .24, .42, .2); else hoja(m, 'piedra', X, ys + .02 + R, .1, .24, .42); if (i < 4) { columna(m, L, X + p / 2, FL, -.21, ys - FL + .02); if (L) m.caja('piedra', X + p / 2, ys, -.2, .4, .14, .5); } barandal(m, L, X - R - (i ? .05 : 0), X + R + (i < 4 ? .05 : 0), FL + .02, -.21); });
  for (const s of [-1, 1]) m.caja('piedra', cx + dx + s * (2.5 * p - .02), ys, -.05, .34, .14, .28);
}
/** Frontón con óculo de persiana, aro de piedra con cuatro claves y cuarterones triangulares. */
function fronton(m, L, cx, w, rod) {
  const h = YC - YE, a = w / 2, yo = YE + h * .42, n = L ? 32 : 14, e = Math.atan2(h, a), l = Math.hypot(h, a) + .55;
  const H = new THREE.Path(); H.absarc(cx, yo, .72, 0, 2 * PI, true); m.placa('ladrillo', [[cx - a, YE], [cx + a, YE], [cx, YC - .05]], .42, [H], n / 2);
  m.en({ x: cx, y: yo }, () => { const g = new THREE.CylinderGeometry(.8, .8, .06, n); g.rotateX(PI / 2); g.translate(0, 0, -.3); m.add(g, 'vidrio'); const k = L ? 9 : 5; for (let i = 0; i < k; i++) { const y = -.62 + (i + .5) * 1.24 / k, q = Math.sqrt(.7 * .7 - y * y); m.en({ y, z: -.2, rx: .5 }, () => m.caja('piso', 0, -.04, 0, q * 2, .035, .16)); }
    const s = new THREE.Shape(); s.absarc(0, 0, 1.12, 0, 2 * PI, false); const b = new THREE.Path(); b.absarc(0, 0, .7, 0, 2 * PI, true); s.holes.push(b); const r = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false, curveSegments: n / 2 }); r.translate(0, 0, -.02); m.add(r, 'piedra'); if (L) { const t = new THREE.TorusGeometry(.8, .035, 5, 36); t.translate(0, 0, .13); m.add(t, 'piedra'); }
    for (let i = 0; i < 4; i++) m.en({ rz: i * PI / 2 }, () => m.caja('piedra', 0, .66, .08, .34, .6, .26)); });
  for (const s of [-1, 1]) { const T = [[cx + s * 1.5, yo - .72], [cx + s * a * .52, yo - .72], [cx + s * 1.62, yo + .42]]; if (s < 0) T.reverse(); m.en({ z: .07 }, () => m.placa('piedra', T, .12)); if (L) { const o = [cx + s * (1.5 + a * .52 + 1.62) / 3, yo - .34], I = T.map(([x, y]) => [o[0] + (x - o[0]) * .62, o[1] + (y - o[1]) * .62]); m.en({ z: .12 }, () => m.placa('piedra', I, .12)); } }
  // cornisa blanca con dentículos bajo el frontón y canalón inclinado
  m.caja('canalon', cx, YE - .3, .06, w - .9, .16, .3); m.caja('canalon', cx, YE - .14, .12, w - .9, .22, .44); if (L) for (let i = 0, q = Math.round((w - 1) / .3); i < q; i++) m.caja('canalon', cx - (w - 1) / 2 + (i + .5) * (w - 1) / q, YE - .4, .06, .13, .1, .16);
  for (const s of [-1, 1]) m.en({ x: cx, y: YC + .06, ry: s > 0 ? 0 : PI }, () => m.en({ rz: -e }, () => { m.caja('canalon', l / 2, -.52, s * .42, l, .5, .5); m.caja('canalon', l / 2, -.06, s * .48, l, .12, .66); if (L) for (let i = 1; i < 9; i++) m.caja('canalon', i * l / 9, -.5, s * .44, .05, .46, .54); }));
  m.torno('canalon', cx, YC, .3, [[.24, 0], [.24, .2], [.12, .4], [.16, .52], [.06, .75]], L ? 10 : 6); if (rod) m.barra('canalon', [cx, YC + .7, .3], [cx, YC + 4.5, .3], .05, 5, .015); else m.cil('canalon', cx, YC + .7, .3, .09, .07, .5, 8);
}
/** Reja de ventana en arco. */
function reja(m, L, x, y, w, h, z) { const R = w / 2, n = L ? 7 : 4; for (let i = 1; i < n; i++) { const X = -R + i * w / n, t = h - R + Math.sqrt(R * R - X * X) - .03; if (L) m.caja('hierro', x + X, y, z, .032, t, .032); else hoja(m, 'hierro', x + X, y, z, .05, t); } for (const k of L ? [.05, .3, .62, .78] : [.35, .72]) L ? m.caja('hierro', x, y + h * k, z, w - .04, .035, .035) : hoja(m, 'hierro', x, y + h * k, z + .01, w, .05);
  if (L) { for (const [q, r] of [[.46, .3], [.46, .15]]) { const g = new THREE.TorusGeometry(w * r, .02, 4, 18); g.scale(1, 1.5, 1); g.translate(x, y + h * q, z + .03); m.add(g, 'hierro'); } rosca(m, 'hierro', x, y + h - R, R * .5, R * .5 + .04, z, .03, 10); for (const s of [-1, 1]) { const g = new THREE.TorusGeometry(w * .11, .018, 4, 12); g.translate(x + s * w * .26, y + h * .7, z + .03); m.add(g, 'hierro'); } } }
function vidrioArco(m, L, x, y, w, h, z) { m.add(new THREE.ShapeGeometry(new THREE.Shape(arco(x, y, w, h).getPoints(L ? 12 : 6))).translate(0, 0, z), 'vidrio'); }
function clave(m, x, y, z, a, h, p = 'piedra') { m.en({ z }, () => m.placa(p, [[x - a * .38, y], [x + a * .38, y], [x + a * .55, y + h], [x - a * .55, y + h]], z + .02)); }
/** Planta baja de la fachada: ventana, puerta, ventana. */
function bajos(m, L, cx, w, centro) {
  const dv = centro ? 4.62 : 4.9, wv = 1.42, hv = 3.35, sv = 1.1, wp = centro ? 3.0 : 2.96, hp = 5.05, n = L ? 14 : 6;
  m.placa('ladrillo', [[cx - w / 2, 0], [cx + w / 2, 0], [cx + w / 2, FL - .5], [cx - w / 2, FL - .5]], .5, [arco(cx, .02, wp, hp), arco(cx - dv, sv, wv, hv), arco(cx + dv, sv, wv, hv)], n);
  for (const s of [-1, 1]) { const x = cx + s * dv, yi = sv + hv - wv / 2; vidrioArco(m, L, x, sv, wv + .04, hv, -.4); reja(m, L, x, sv, wv, hv, -.22);
    if (centro) { rosca(m, 'piedra', x, yi, wv / 2, wv / 2 + .34, -.05, .2, n); if (L) rosca(m, 'piedra', x, yi, wv / 2 + .2, wv / 2 + .3, .1, .12, n); for (const q of [-1, 1]) { m.caja('piedra', x + q * (wv / 2 + .17), sv, .03, .34, yi - sv, .22); m.caja('piedra', x + q * (wv / 2 + .17), yi - .1, .06, .42, .18, .3); } m.caja('piedra', x, sv - .3, .07, wv + .9, .3, .36); clave(m, x, sv + hv - .02, .2, .4, .52); }
    else { rosca(m, 'ladrillo', x, yi, wv / 2, wv / 2 + .36, -.03, .08, n); for (const q of [-1, 1]) m.caja('piedra', x + q * (wv / 2 + .24), yi - .08, .03, .46, .2, .22); m.caja('piedra', x, sv - .18, .06, wv + .4, .18, .32); clave(m, x, sv + hv, .12, .3, .5); } }
  const yi = .02 + hp - wp / 2, zP = -.42; vidrioArco(m, L, cx, .02, wp + .04, hp, zP - .06); // puerta con abanico
  m.caja(centro ? 'piedra' : 'madera', cx, yi - .12, zP + .04, wp, .2, .16); for (let i = 1; i < (L ? 8 : 5); i++) { const a = i * PI / (L ? 8 : 5), r = wp / 2; m.barra(centro ? 'hierro' : 'crema', [cx + cos(a) * .4, yi + sin(a) * .4 + .05, zP + .06], [cx + cos(a) * r, yi + sin(a) * r, zP + .06], .022, 4); } rosca(m, centro ? 'hierro' : 'crema', cx, yi + .05, .38, .44, zP + .04, .05, L ? 12 : 5); if (L) rosca(m, centro ? 'hierro' : 'crema', cx, yi + .05, wp * .33, wp * .33 + .05, zP + .04, .05, 14);
  if (centro) { if (L) { const g = new THREE.CylinderGeometry(.3, .3, .06, 20); g.rotateX(PI / 2); g.translate(cx, yi + .32, zP + .12); m.add(g, 'canalon'); }
    m.caja('madera', cx + wp / 2 - .06, .02, -.75, .1, yi - .2, .9); m.caja('madera', cx - wp / 2 + .06, .02, -.75, .1, yi - .2, .9); rosca(m, 'piedra', cx, yi, wp / 2, wp / 2 + .58, -.05, .26, n + 2); if (L) { rosca(m, 'piedra', cx, yi, wp / 2 + .08, wp / 2 + .2, .15, .12, n); rosca(m, 'piedra', cx, yi, wp / 2 + .42, wp / 2 + .56, .15, .12, n); }
    for (const q of [-1, 1]) { m.caja('piedra', cx + q * (wp / 2 + .29), 0, .06, .58, yi, .3); m.caja('piedra', cx + q * (wp / 2 + .29), 0, .1, .68, .8, .38); m.caja('piedra', cx + q * (wp / 2 + .29), yi - .1, .1, .7, .2, .4); } clave(m, cx, hp - .04, .3, .55, .86); m.caja('piedra', cx, -.04, .2, wp + 1.4, .1, .9); }
  else { for (const q of [-1, 1]) { const x = cx + q * wp * .25; m.caja('madera', x, .02, zP + .02, wp / 2 - .05, yi - .14, .1); if (L) for (const [y, h] of [[.15, .75], [1.02, 1.0], [2.14, .95]]) for (const t of [-1, 1]) { m.caja('madera', x + t * .34, y, zP + .1, .56, h, .05); m.caja('madera', x + t * .34, y + .1, zP + .13, .36, h - .2, .06); } else m.caja('madera', x, .5, zP + .08, wp * .34, yi - 1.1, .07); m.caja('piedra', cx + q * (wp / 2 + .32), yi - .08, .04, .6, .24, .26); }
    rosca(m, 'ladrillo', cx, yi, wp / 2, wp / 2 + .5, -.03, .08, n); clave(m, cx, hp + .02, .14, .4, .72); }
  // zócalo de piedra entre vanos
  for (const [a, b] of [[-w / 2, -wp / 2 - (centro ? .6 : 0)], [wp / 2 + (centro ? .6 : 0), w / 2]]) m.caja('piedra', cx + (a + b) / 2, 0, .06, b - a, .62, .3);
}
const friso = (m, L, x, w, s = 0) => { m.caja('piedra', x, FL - .52, -.05, w + s, .1, .5); m.caja('piedra', x, FL - .42, -.02, w + s, .3, .5); m.caja('piedra', x, FL - .14, .04, w + s, .16, .66); };
/** Ventana alta del muro del corredor. */
function ventanaAlta(m, L, x, y, w, h, puerta) { hoja(m, 'vidrio', x, y, .05, w, h); m.caja('piedra', x, y - .14, .08, w + .4, .14, .22); if (L) { for (const s of [-1, 1]) m.caja(puerta ? 'madera' : 'piso', x + s * (w / 2 + .04), y, .05, .1, h, .14); m.caja(puerta ? 'madera' : 'piso', x, y + h, .05, w + .18, .12, .16); m.caja('piso', x, y + h * .52, .08, w, .06, .06); if (puerta) m.caja('madera', x, y, .07, w * .92, h * .74, .08); else for (let i = 1; i < 6; i++) hoja(m, 'crema', x - w / 2 + i * w / 6, y + .05, .1, .03, h * .5); } else if (puerta) hoja(m, 'madera', x, y, .09, w, h * .74); else hoja(m, 'crema', x, y + h * .5, .09, w, .07); }

function cuerpo(m, L) {
  // núcleos: planta baja maciza tras los muros y piso alto remetido 3 m
  m.caja('ladrillo', 0, 0, 0, AN - .98, FL - .3, LA - 2.3); m.caja('ladrillo', 0, 0, F - 1.05, AN - 1.2, FL - .3, .4); m.caja('vidrio', 0, .03, F - .82, 3.2, 3.7, .1);
  m.caja('piso', 0, FL - .3, 0, AN - .2, .3, LA - .2);
  for (const s of [-1, 1]) m.caja('ladrillo', s * (A - 3 - 6.1), FL, -.9, 12.2, YE - FL - .25, LA - 7.8 + 1.8 - .3); m.caja('ladrillo', 0, FL, F - 3 - 5, 18, YE - FL - .25, 10); m.caja('crema', 0, YE - .3, F - 7.7, AN - .9, .12, 14.6); for (const s of [-1, 1]) m.caja('crema', s * (A - 7.7), YE - .32, 0, 14.4, .12, LA - .9);
  // fachada poniente
  m.en({ z: F }, () => {
    for (const i of [-1, 0, 1]) { bajos(m, L, i * S3, S3, i === 0); arqueria(m, L, i * S3, S3, 2.8, -i * .14); }
    friso(m, L, 0, AN, .16); for (const i of [-1, 1]) { fronton(m, L, i * S3, S3, i > 0); m.caja('ladrillo', i * S3 / 2, 0, .02, .6, FL - .52, .26); m.caja('ladrillo', i * S3 / 2, FL, .02, .62, YE - FL - .2, .26); m.caja('ladrillo', i * (A - .36), FL, .02, .74, YE - FL + .05, .2); m.caja('ladrillo', i * (A - .36), .1, .02, .74, FL - .6, .2); }
    m.caja('canalon', 0, YE - .52, .3, S3 + .9, .16, .5); m.caja('canalon', 0, YE - .36, .42, S3 + 1.1, .3, .78); m.caja('canalon', 0, YE - .06, .5, S3 + 1.2, .1, .94); if (L) for (let i = 0; i < 18; i++) m.caja('canalon', -S3 / 2 + i * S3 / 17, YE - .36, .46, .05, .3, .76);
    m.barra('ladrillo', [-S3 / 2 - .45, .1, .2], [-S3 / 2 - .45, YE - .4, .2], .07, 6); m.barra('ladrillo', [S3 / 2 + .45, .1, .2], [S3 / 2 + .45, YE - .4, .2], .07, 6);
    for (const s of [-1, 1]) for (const x of [-4.3, -1.5, 1.4, 4.4]) m.en({ z: -3.02 }, () => ventanaAlta(m, L, s * S3 + x, FL + .75, 1.1, 2.5, x === 1.4)); m.en({ z: -3.02 }, () => { for (const [x, p] of [[-4.6, 0], [-1.6, 1], [1.2, 0], [4.8, 0]]) ventanaAlta(m, L, x, p ? FL + .1 : FL + .75, 1.1, p ? 3.0 : 2.5, p); });
  });
  // costados norte y sur: cinco tramos de cinco arcos, frontón en el tercero
  for (const s of [-1, 1]) m.en({ x: s * A, ry: s * PI / 2 }, () => {
    m.placa('ladrillo', [[-F + .02, 0], [F - .02, 0], [F - .02, FL - .5], [-F + .02, FL - .5]], .5); friso(m, L, 0, LA - .04, .1);
    for (let i = -2; i <= 2; i++) { const x = i * S5; arqueria(m, L, x, S5 - (abs(i) === 2 ? .02 : 0), 2.55, 0); if (i) { m.caja('canalon', x, YE - .4, .34, S5 + .1, .3, .7); m.caja('canalon', x, YE - .1, .42, S5 + .1, .12, .86); if (L) for (let k = 0; k < 12; k++) m.caja('canalon', x + (k - 5.5) * S5 / 12, YE - .4, .37, .05, .3, .7); } else fronton(m, L, 0, S5, true);
      for (const k of [-4.2, -1.4, 1.4, 4.2]) m.en({ z: -3.02 }, () => ventanaAlta(m, L, x + k, FL + (k === 1.4 ? .1 : .75), 1.05, k === 1.4 ? 3.1 : 2.5, k === 1.4));
      for (const t of [-1, 1]) { const X = x + t * S5 / 4; if (i === 0 && t * s < 0) { m.caja('vidrio', X, .02, .0, 2.9, 3.7, .12); m.caja('piedra', X, 3.72, .06, 3.5, .5, .3); for (const q of [-1, 1]) m.caja('madera', X + q * .95, .02, .05, .95, 3.6, .14); continue; } for (const q of [-1, 1]) { const xx = X + q * .85; hoja(m, 'vidrio', xx, .85, .05, 1.0, 3.5); m.caja('piedra', xx, .7, .05, 1.25, .15, .22); if (L) { m.caja('piedra', xx, 4.35, .03, 1.2, .24, .16); for (const u of [-.25, 0, .25]) m.caja('hierro', xx + u, .85, .08, .04, 3.5, .04); for (const u of [.25, .5, .75]) m.caja('hierro', xx, .85 + 3.5 * u, .08, 1.0, .04, .04); } else hoja(m, 'hierro', xx, .85, .09, .06, 3.5); } }
      m.caja('ladrillo', x, 0, .02, .5, FL - .52, .24); }
    for (let i = -2; i <= 3; i++) { const x = (i - .5) * S5 + (i === -2 ? .3 : i === 3 ? -.3 : 0); m.caja('ladrillo', x, 0, .04, .6, FL - .52, .28); m.caja('ladrillo', x, FL, .02, .6, YE - FL - .3, .22); tubo(m, 'crema', [x + .12, FL + .05, .24], [x + .12, YE - .3, .24], .08, 5); }
    m.barra('crema', [-F + .4, FL - .18, .42], [F - .4, FL - .18, .42], .07, 6);
    // marquesina corrida sobre ménsulas de celosía
    const V = s < 0 ? 4.2 : 2.8, y1 = FL - .62, y2 = y1 - V * .3; faldon(m, 'lamina', [[-F - .05, y1, .1], [-F - .05, y2, V], [F - .6, y2, V], [F - .6, y1, .1]], .14); m.caja('canalon', -.3, y2 - .22, V + .03, LA - .5, .2, .14);
    const nb = L ? 11 : 6; for (let i = 0; i < nb; i++) { const x = -F + .3 + i * (LA - 1.4) / (nb - 1), e = .05, k = L ? 6 : 3, yb = q => y1 - .2 - (y1 - y2) * q, yi = q => y1 - 1.75 + (y2 - .3 - y1 + 1.75) * q; tubo(m, 'hierro', [x, yb(0), .2], [x, yb(1), V - .1], e); tubo(m, 'hierro', [x, yi(0), .2], [x, yi(1), V - .1], e); for (let j = 0; j < k; j++) { const a = j / k, b = (j + 1) / k, z = q => .2 + q * (V - .3); tubo(m, 'hierro', [x, yi(a), z(a)], [x, yb(b), z(b)], e * .7); if (L) tubo(m, 'hierro', [x, yb(a), z(a)], [x, yi(a), z(a)], e * .6); } }
    if (L) for (let i = 0; i < 4; i++) m.caja('hierro', -.3, y1 - .24 - (y1 - y2) * (i + .5) / 4, .1 + (V - .1) * (i + .5) / 4, LA - .8, .1, .07);
  });
  // testero oriente
  m.en({ z: -F, ry: PI }, () => { m.placa('ladrillo', [[-A, 0], [A, 0], [A, FL - .3], [-A, FL - .3]], .5); for (const s of [-1, 1]) { m.placa('ladrillo', [[s * A - (s > 0 ? S3 : 0), FL - .3], [s * A + (s < 0 ? S3 : 0), FL - .3], [s * A + (s < 0 ? S3 : 0), YE], [s * A - (s > 0 ? S3 : 0), YE]], .5); m.caja('canalon', s * S3, YE - .4, .34, S3 + .7, .3, .7); m.caja('canalon', s * S3, YE - .1, .42, S3 + .9, .12, .86); for (const x of [-4.5, 0, 4.5]) ventanaAlta(m, L, s * S3 + x, FL + 1.6, 1.1, 2.4, false); } });
}
function techos(m, L) {
  const o = .72, k = (YC - YE) / (S3 / 2), yo = YE - o * k + .22, yc = YC + .22, ze = -F - o, zi = -F + S3 / 2;
  for (const s of [-1, 1]) { const f = Q => faldon(m, 'lamina', s > 0 ? Q : Q.map(([x, y, z]) => [-x, y, z]).reverse()), xe = A + o, xi = S3 / 2 - o, c = S3; // alas norte y sur con faldón al oriente
    const h5 = S5 / 2, xm = A - .15, ym = YE + .15 * k + .22; f([[xe, yo, F + .55], [xe, yo, h5], [c, yc, h5], [c, yc, F + .55]]); f([[xm, ym, h5], [xm, ym, -h5], [c, yc, -h5], [c, yc, h5]]); f([[xe, yo, -h5], [xe, yo, ze], [c, yc, zi], [c, yc, -h5]]); f([[xi, yo, ze], [xi, yo, F + .55], [c, yc, F + .55], [c, yc, zi]]); f([[xe, yo, ze], [xi, yo, ze], [c, yc, zi]]);
    // frontón transversal del costado
    const kk = S5 / 2 + .5, yk = YE - .5 * (YC - YE) / (S5 / 2) + .24, x1 = A + .55; f([[x1, yk, kk], [x1, yc + .02, 0], [c, yc + .02, 0]]); f([[x1, yc + .02, 0], [x1, yk, -kk], [c, yc + .02, 0]]);
    m.caja('lamina', s * c, yc - .06, (F + zi) / 2, .3, .14, F - zi + .9);
    for (const z of [-20, 16]) m.caja('piso', s * c, yc, z, .5, .3, .5); }
  const f = (a, b) => faldon(m, 'lamina', [[-S3 / 2 - .3, yo, a], [S3 / 2 + .3, yo, a], [S3, yc - .02, b], [-S3, yc - .02, b]]); f(F + o, F - S3 / 2);
  faldon(m, 'lamina', [[S3 / 2 + .3, yo, F - S3 - o], [-S3 / 2 - .3, yo, F - S3 - o], [-S3, yc - .02, F - S3 / 2], [S3, yc - .02, F - S3 / 2]]); m.caja('lamina', 0, yc - .08, F - S3 / 2, 2 * S3, .14, .3); if (L) for (let i = 0; i < 90; i++) m.caja('lamina', -S3 + .2 + i * (2 * S3 - .4) / 89, yc + .05, F - S3 / 2, .06, .16, .06);
  // patio central: cubierta baja (supuesta, no se ve en las fotos)
  m.caja('ladrillo', 0, FL, F - S3 + .4, S3 + 6, YE - FL - .3, .5); faldon(m, 'canalon', [[-S3 / 2 - .3, 7.3, F - S3], [-S3 / 2 - .3, 7.3, -F + .1], [0, 9.2, -F + .1], [0, 9.2, F - S3]]); faldon(m, 'canalon', [[0, 9.2, F - S3], [0, 9.2, -F + .1], [S3 / 2 + .3, 7.3, -F + .1], [S3 / 2 + .3, 7.3, F - S3]]); m.en({ z: -F + .3, ry: PI }, () => m.placa('ladrillo', [[-S3 / 2, FL - .3], [S3 / 2, FL - .3], [S3 / 2, 7.2], [0, 9.1], [-S3 / 2, 7.2]], .4));
}
function anden(m, L) {
  const d = 6.8, zf = F + d, w = 2.4; // andén frontal con escalinata, murete crema y faroles
  m.caja('piso', -.9, 0, 0, 53.4, PB, LA + .1); for (const s of [-1, 1]) { const e = s < 0 ? 25.2 : 23.4; m.caja('piso', s * (w + e / 2), 0, F + d / 2, e, PB, d); } m.caja('piso', 0, 0, F + (d - 2) / 2, 2 * w + .02, PB, d - 2);
  for (let i = 0; i < 5; i++) m.caja('piedra', 0, 0, zf - 2 + (1.95 - i * .37) / 2, 2 * w - .02, PB * (i + 1) / 6, 1.95 - i * .37);
  for (const s of [-1, 1]) { const e = s < 0 ? 24.6 : 22.8, c = s * (w + .6 + e / 2); m.caja('crema', c, 0, zf + .06, e, PB + .12, .3); m.caja('crema', c, PB + .12, zf + .06, e + .1, .12, .44); if (L) m.caja('crema', c, PB - .12, zf + .1, e + .05, .08, .36); m.caja('crema', s * (w + .35), 0, zf + .1, .8, 1.5, .8); m.caja('crema', s * (w + .35), 1.5, zf + .1, .9, .1, .9);
    const x = s * (w + .35), z = zf + .1; m.torno('vidrio', x, 1.6, z, L ? [[.2, 0], [.2, .15], [.12, .3], [.14, .8], [.07, .95], [.06, 3.0], [.11, 3.1], [.05, 3.2]] : [[.18, 0], [.06, .9], [.06, 3.2]], L ? 10 : 6, 40); m.add(new THREE.SphereGeometry(.19, L ? 12 : 8, L ? 8 : 6).translate(x, 4.95, z), 'crema', 60);
    if (L) { for (const q of [0, 1]) m.barra('hierro', [s * 1.5, PB, F + 4.6 - q * 2.6], [s * 1.5, PB + 1, F + 4.6 - q * 2.6], .03, 6); m.barra('hierro', [s * 1.5, PB + 1, F + 4.6], [s * 1.5, PB + 1, F + 2], .03, 6);
      for (const [mx, mz] of [[4.2, F + 5.4], [18.4, F + 1.3]]) { m.torno('crema', s * mx, PB, mz, [[.24, 0], [.3, .1], [.42, .5], [.46, .62], [.36, .64], [.001, .6]], 12); for (let i = 0; i < 11; i++) { const a = i * 2 * PI / 11, r = .75 + (i % 3) * .12; m.barra('lamina', [s * mx, PB + .6, mz], [s * mx + cos(a) * r * .6, PB + 1.35 + (i % 2) * .2, mz + sin(a) * r * .6], .035, 3, .06); m.barra('lamina', [s * mx + cos(a) * r * .6, PB + 1.35 + (i % 2) * .2, mz + sin(a) * r * .6], [s * mx + cos(a) * r, PB + 1.2, mz + sin(a) * r], .06, 3, .01); } } } }
}
/** Quita los triángulos que quedan dentro de alguna caja maciza o pegados a ella: no se ven y pesan. */
function podar(m, fn) {
  const C = [], caja = m.caja; m.caja = (p, x, y, z, a, h, f, ry = 0) => { if (min(a, f) > .3 && a * h * f > .12) { const M = m.pila.at(-1).clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + h / 2, z)); if (M.determinant() > 0) C.push({ i: M.clone().invert().elements, h: [a / 2 + 1e-4, h / 2 + 1e-4, f / 2 + 1e-4], b: new THREE.Box3(V3(-a / 2, -h / 2, -f / 2), V3(a / 2, h / 2, f / 2)).applyMatrix4(M) }); } return caja.call(m, p, x, y, z, a, h, f, ry); };
  fn(); m.caja = caja;
  for (const k in m.geo) m.geo[k] = m.geo[k].map(g => {
    const P = g.attributes.position.array, N = g.attributes.normal.array; g.computeBoundingBox(); const cerca = C.filter(c => c.b.intersectsBox(g.boundingBox)), A = [], B = [], a = V3(), b = V3(), n = V3();
    for (let t = 0; t < P.length; t += 9) { a.set(P[t + 3] - P[t], P[t + 4] - P[t + 1], P[t + 5] - P[t + 2]); b.set(P[t + 6] - P[t], P[t + 7] - P[t + 1], P[t + 8] - P[t + 2]); n.crossVectors(a, b); const l = n.length(); if (l < 1e-9) continue; n.multiplyScalar(.003 / l);
      const oculto = cerca.some(({ i, h }) => { for (let q = 0; q < 9; q += 3) { const x = P[t + q] + n.x, y = P[t + q + 1] + n.y, z = P[t + q + 2] + n.z; if (abs(i[0] * x + i[4] * y + i[8] * z + i[12]) > h[0] || abs(i[1] * x + i[5] * y + i[9] * z + i[13]) > h[1] || abs(i[2] * x + i[6] * y + i[10] * z + i[14]) > h[2]) return false; } return true; });
      if (!oculto) for (let q = 0; q < 9; q++) { A.push(P[t + q]); B.push(N[t + q]); } }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(B, 3)); return r; }).filter(g => g.attributes.position.count);
}

export function construir(m, nivel) { const L = nivel; podar(m, () => m.en({ ry: (180 - 289.4) * PI / 180 }, () => { anden(m, L); m.en({ y: PB }, () => { cuerpo(m, L); techos(m, L); }); })); }
