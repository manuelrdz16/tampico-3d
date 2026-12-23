// Quiosco de la Plaza de Armas de Tampico, "El Pulpo". Simetría de orden 8.
// Marco local: +Z mira al azimut 117 (puertita del sótano), -Z al Palacio Municipal (escalera, azimut 297).
// Proporciones por resección de la foto frontal con verticales corregidas; escala: círculo de pilares de 8.2 m de radio.
import { THREE } from '../kit.mjs';
const { PI, sin, cos, min, max, abs } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z), G = PI / 180;

export const paneles = {
  rosa: { color: '#bb8079', rugosidad: .85, metal: 0 },
  rosaclaro: { color: '#cd9b91', rugosidad: .9, metal: 0 },
  rosaoscuro: { color: '#96625a', rugosidad: .92, metal: 0 },
  azul: { color: '#7787a4', rugosidad: .28, metal: 0 },
  dorado: { color: '#b0a270', rugosidad: .32, metal: 0 },
  junta: { color: '#9a9684', rugosidad: .6, metal: 0 },
  hierro: { color: '#23272b', rugosidad: .6, metal: .2 },
  planta: { color: '#5d7c34', rugosidad: 1, metal: 0 },
  talavera: { color: '#d9d4c4', rugosidad: .4, metal: 0 },
  basalto: { color: '#6f6e6a', rugosidad: .95, metal: 0 },
  verdeplaza: { color: '#1f5a4a', rugosidad: .6, metal: .1 },
  pasto: { color: '#6f8c40', rugosidad: 1, metal: 0 },
};
export const ficha = {
  name: 'Quiosco de la Plaza de Armas (El Pulpo)', center: [-97.857743, 22.215770], height_m: 16.8,
  height_source: 'https://foodandpleasure.com/lugares-bonitos-de-tampico', author: 'Tampico 3D',
  extra: { altura_tipo: 'estimada', incluye: 'Del piso de la plaza a la bola de la linternilla. Estimación propia por fotogrametría de una foto (margen de 1.5 m); la página enlazada documenta el quiosco pero no publica la altura.' },
};
const HUNDE = Number(globalThis.process?.env?.FALDON ?? 0); // m que bajan los faldones bajo y = 0. El estándar y construir.mjs piden la base en y = 0; con FALDON=0.6 salen los faldones
/** Inclina lo que dibuja fn con el terreno del atlas (plano ajustado a relieve.pmtiles, en metros respecto al centro). La base no se mueve. */
function conSuelo(m, sube, fn) { const n = {}; for (const k in m.geo) n[k] = m.geo[k].length; fn(); for (const k in m.geo) for (const g of m.geo[k].slice(n[k] || 0)) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > .001) p[i + 1] += Math.max(HUNDE ? .02 - HUNDE : 0, sube(p[i], p[i + 2])); } }
const H0 = .75; // altura de la plataforma sobre la plaza

const polar = (m, n, a0, fn) => { for (let i = 0; i < n; i++) m.en({ ry: a0 + i * 2 * PI / n }, () => fn(i)); };
/** Perfil [radio, y] extruido en sentido tangencial, centrado en el eje. */
function perfil(m, p, shape, esp, x = 0, curvas = 10) { const g = new THREE.ExtrudeGeometry(shape, { depth: esp, bevelEnabled: false, curveSegments: curvas }); g.translate(0, 0, -esp / 2); g.rotateY(-PI / 2); g.translate(x, 0, 0); m.add(g, p, 30); }
/** Sector de anillo macizo. */
function anillo(m, p, r0, r1, y, h, a0, a1, n) { const P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([sin(a) * r1, cos(a) * r1]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; P.push([sin(a) * r0, cos(a) * r0]); } m.prisma(p, P, y, h); }
function remate(m, p, x, y, z, s, L) { m.torno(p, x, y, z, (L ? [[.34, 0], [.34, .1], [.15, .22], [.13, .42], [.33, .68], [.3, .8], [.1, 1.02], [.001, 1.3]] : [[.3, 0], [.13, .3], [.32, .7], [.001, 1.3]]).map(([r, h]) => [r * s, h * s]), L ? 8 : 6, 50); }
const balaustre = (m, x, y, z, h, L) => m.torno('rosa', x, y, z, L ? [[.1, 0], [.05, .1 * h], [.118, .34 * h], [.045, .68 * h], [.05, .8 * h], [.09, .9 * h], [.09, h]] : [[.07, 0], [.11, .35 * h], [.05, .7 * h], [.08, h]], L ? 6 : 4, L ? 80 : 130);

function plataforma(m, L) {
  const n = L ? 56 : 40;
  [[10.6, 0, .27], [10.0, .27, .24], [9.4, .51, .24]].forEach(([r, y, h]) => { m.torno('rosaclaro', 0, 0, 0, [[r, y], [r, y + h - .06]], n, 20); m.torno('rosaclaro', 0, 0, 0, [[r, y + h - .06], [r + .04, y + h - .05], [r + .04, y + h], [6, y + h]], n, 20); });
  for (const e of [0, PI]) for (const s of [-1, 1]) m.en({ ry: e + s * 27 * G }, () => { m.caja('rosa', 0, 0, 9.95, .85, .84, 1.75); m.caja('rosaclaro', 0, .84, 9.95, .98, .1, 1.9); });
}
function tribuna(m, L) {
  const R = 6.35, y0 = H0, yp = H0 + 1.97, n = L ? 56 : 40, w = .78, f = Math.asin(w / R), P = [];
  for (let i = 0; i <= n; i++) { const a = PI + f + (2 * PI - 2 * f) * i / n; P.push([sin(a) * R, cos(a) * R]); } P.push([w, -3.95], [-w, -3.95]); P.reverse();
  m.prisma('rosa', P, y0, yp - y0);
  const A = PI + .125, B = 3 * PI - .125, aro = (p, r1, y, h, r0 = 6.0) => anillo(m, p, r0, r1, y, h, A, B, n);
  aro('rosaclaro', 6.55, yp - .16, .1); aro('rosaclaro', 6.48, yp - .06, .14, 6.12); if (L) aro('rosa', 6.43, yp - .3, .08);
  // banca corrida, cortada por la puerta y la escalera
  for (const [a, b] of [[.2, PI - .24], [PI + .24, 2 * PI - .2]]) { anillo(m, 'rosaoscuro', 6.3, 6.72, y0, .6, a + .01, b - .01, n / 2); anillo(m, 'rosaclaro', 6.3, 7.05, y0 + .6, .15, a, b, n / 2); if (L) anillo(m, 'rosa', 6.3, 6.5, y0 + .75, .22, a, b, n / 2); }
  // respiraderos en flor, uno por cara
  polar(m, 8, 0, i => { if (i === 0 || i === 4) return; m.en({ y: y0 + 1.28, z: R }, () => { const k = L ? 32 : 16, s = new THREE.Shape(); for (let j = 0; j <= k; j++) { const a = j * 2 * PI / k, r = .27 * (1 + .22 * abs(cos(4 * a))); s[j ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }); m.add(g.clone().scale(1.28, 1.28, 1), 'rosaoscuro'); g.translate(0, 0, .035); m.add(g, 'hierro'); if (L) for (let j = 0; j < 8; j++) m.en({ rz: j * PI / 4 }, () => m.caja('rosaoscuro', 0, .06, .1, .035, .24, .04));  }); });
  // barandal de balaustres
  const yb = yp + .08; aro('rosaclaro', 6.42, yb + .74, .13, 6.12); const N = L ? 102 : 64; for (let i = 0; i < N; i++) { const a = PI + .17 + (2 * PI - .34) * (i + .5) / N; if (abs(((a / (PI / 4) - .5) % 1 + 1.5) % 1 - .5) < .035) continue; balaustre(m, sin(a) * 6.27, yb, cos(a) * 6.27, .75, L); }
  polar(m, 8, PI / 8, () => { m.caja('rosa', 0, yb, 6.27, .42, .76, .34); m.caja('rosaclaro', 0, yb + .8, 6.27, .5, .14, .44); remate(m, 'rosa', 0, yb + .94, 6.27, .62, L); });
  // escalera hacia el palacio con portada
  m.en({ ry: PI }, () => {
    for (let i = 0; i < 4; i++) m.caja('rosaoscuro', 0, y0, 6.1 + (1.3 - i * .32) / 2, 2.9 - i * .28, .19 * (i + 1), 1.3 - i * .32);
    for (let i = 0; i < 6; i++) m.caja('rosaoscuro', 0, y0, 3.9 + (2.45 - i * .36) / 2, w * 2 - .02, .76 + .2 * (i + 1), 2.45 - i * .36);
    for (const s of [-1, 1]) { m.caja('rosa', s * .97, y0, 6.32, .36, 2.95, .5); m.caja('rosaclaro', s * .97, y0 + 2.95, 6.32, .48, .13, .62); m.caja('talavera', s * 1.95, y0, 7.35, .55, .6, .55); m.add(new THREE.IcosahedronGeometry(.42, L ? 2 : 1).translate(s * 1.95, y0 + .85, 7.35), 'planta', 50); }
    const s = new THREE.Shape(); s.absarc(0, 0, 1.15, 0, PI, false); s.lineTo(-.79, 0); s.absarc(0, 0, .79, PI, 0, true); const g = new THREE.ExtrudeGeometry(s, { depth: .36, bevelEnabled: false, curveSegments: L ? 16 : 7 }); g.scale(1, .62, 1); g.translate(0, y0 + 3.08, 6.14); m.add(g, 'rosa');
    if (L) { for (let i = 0; i < 9; i++) m.barra('hierro', [-.72 + i * .18, y0 + 1.95, 4.2], [-.72 + i * .18, y0 + 2.85, 4.2], .015, 4); m.barra('hierro', [-.76, y0 + 2.85, 4.2], [.76, y0 + 2.85, 4.2], .025, 4); }
  });
  // puertita del sótano, damero de vidrio, y macetones de azulejo
  m.caja('rosaclaro', 0, y0, R - .02, 1.22, 1.75, .22); m.caja('hierro', 0, y0 + .02, R + .06, .92, 1.6, .16); const q = L ? 7 : 4, r = L ? 12 : 6; for (let i = 0; i < q; i++) for (let j = 0; j < r; j++) if (abs(sin(i * 12.99 + j * 78.23) * 43758.5) % 1 > .42) m.caja((i + j) % 3 ? 'talavera' : 'rosaclaro', -.45 + (i + .5) * .9 / q, y0 + .06 + j * 1.52 / r, R + .15, .8 / q, 1.36 / r, .05);
  for (const s of [-1, 1]) { m.caja('talavera', s * 1.05, y0, 6.98, .78, .76, .62); m.caja('rosaoscuro', s * 1.05, y0 + .7, 6.98, .7, .09, .54); if (L) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) m.caja((i % 2) ? 'azul' : 'dorado', s * 1.05 - .3 + i * .15, y0 + .04 + j * .145, 7.29, .1, .1, .06);
    for (const [dx, dy, dz, e] of L ? [[-.2, .3, 0, .36], [.2, .32, .05, .36], [0, .5, -.05, .38], [0, .26, .15, .33], [.05, .3, -.2, .33]] : [[-.17, .34, 0, .42], [.17, .4, 0, .42]]) m.add(new THREE.IcosahedronGeometry(e, 1).translate(s * 1.05 + dx, y0 + .72 + dy, 6.98 + dz), (L && dx > .1) ? 'dorado' : 'planta', 20); }
}
/** Pilar exterior con placa, voluta redonda, pináculo y tentáculo que sube hasta la columna interior. */
function tentaculo(m, L) {
  const R = 8.2, y = H0;
  m.caja('rosa', 0, y, R, 1.06, .7, 1.06); m.caja('rosaclaro', 0, y + .7, R, .94, .09, .94); m.caja('rosa', 0, y + .79, R, .8, 2.7, .8);
  m.caja('rosa', 0, y + 3.45, R, .9, .1, .9); m.caja('rosaclaro', 0, y + 3.55, R, 1.0, .12, 1.0); m.caja('rosaclaro', 0, y + 3.67, R, 1.14, .16, 1.14);
  if (L) for (let k = 0; k < 4; k++) m.en({ z: R, ry: k * PI / 2 }, () => { m.caja('rosaclaro', 0, y + 2.95, .4, .3, .3, .07); m.torno('rosaclaro', 0, y + 2.78, .42, [[.001, 0], [.09, .12], [.05, .22]], 8); });
  // volutas talladas al pie, a los dos costados
  for (const s of [-1, 1]) { if (L) { m.en({ x: s * .4, y, z: R, ry: s > 0 ? 0 : PI }, () => { const S = new THREE.Shape(); S.moveTo(0, .02); S.lineTo(.62, .02); S.bezierCurveTo(.86, .05, .86, .48, .56, .5); S.bezierCurveTo(.3, .52, .34, .72, .3, .95); S.bezierCurveTo(.4, 1.1, .36, 1.35, .22, 1.45); S.bezierCurveTo(.12, 1.6, .24, 1.8, .2, 1.98); S.bezierCurveTo(.18, 2.16, .06, 2.16, 0, 2.16); S.lineTo(0, .02); const g = new THREE.ExtrudeGeometry(S, { depth: .4, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -.2); m.add(g, 'rosa', 40); for (const [px, py, pr] of [[.56, .27, .16], [.2, 1.22, .1]].concat(L ? [] : [[.12, 1.98, .08]])) for (const f of [-1, 1]) { const c = new THREE.TorusGeometry(pr, .035, 3, 9); c.translate(px, py, f * .24); m.add(c, 'rosaclaro', 80); } for (let i = 0; i < 4; i++) { const c = new THREE.SphereGeometry(.09, 5, 3); c.translate(.23 - i * .02, 1.0 + i * .3, 0); m.add(c, 'rosaclaro', 60); } }); }
    else { m.caja('rosa', s * .52, y, R, .6, .5, .42); m.caja('rosa', s * .44, y + .5, R, .3, 1.6, .38); } }
  // voluta de disco
  const cz = R + .06, cy = y + 4.78, g = new THREE.CylinderGeometry(1, 1, .84, L ? 30 : 20); g.rotateZ(PI / 2); g.scale(1, 1.0, .93); g.translate(0, cy, cz); m.add(g, 'rosa');
  if (L) for (const s of [-1, 1]) { const t = new THREE.TorusGeometry(.9, .035, 3, 20); t.rotateY(PI / 2); t.scale(1, 1, .93); t.translate(s * .42, cy, cz); m.add(t, 'rosaclaro'); }
  m.caja('rosaclaro', 0, cy + .9, cz, .5, .16, .5); remate(m, 'rosa', 0, cy + 1.05, cz, .72, L);
  // tentáculo: S acostada
  const eje = new THREE.CatmullRomCurve3([[8.0, 4.7, 1.55], [7.35, 4.42, 1.12], [6.75, 4.5, .98], [6.15, 4.98, .95], [5.6, 5.75, .95], [5.1, 6.5, .95], [4.55, 7.03, .98], [3.95, 7.2, 1.0], [3.5, 7.2, 1.0]].map(([r, h]) => V3(r, h + y, 0)), false, 'centripetal'), n = L ? 22 : 12, A = [], B = [];
  const an = [1.5, 1.12, .98, .95, .95, .95, .98, 1.0, 1.0]; for (let i = 0; i <= n; i++) { const p = eje.getPoint(i / n), t = eje.getTangent(i / n), u = i / n * 8, j = min(7, Math.floor(u)), w = (an[j] + (an[j + 1] - an[j]) * (u - j)) / 2; A.push([p.x - t.y * w, p.y + t.x * w]); B.push([p.x + t.y * w, p.y - t.x * w]); }
  perfil(m, 'rosa', new THREE.Shape([...A, ...B.reverse()].map(q => new THREE.Vector2(...q))), .7);
}
function templete(m, L) {
  const yf = H0 + 1.97, yc = H0 + 6.45, R = 3.62, ap = R * cos(PI / 8), an = 2 * R * sin(PI / 8), ye = H0 + 8.62;
  polar(m, 8, PI / 8, () => { // columnas, capitel, macizo superior y ménsula
    m.caja('rosa', 0, yf, R, .82, .5, .82); m.caja('rosaclaro', 0, yf + .5, R, .74, .08, .74); m.caja('rosa', 0, yf + .58, R, .64, yc - yf - .58, .64);
    m.caja('rosa', 0, yc - .1, R, .72, .1, .72); m.caja('rosaclaro', 0, yc, R, .84, .14, .84); m.caja('rosaclaro', 0, yc + .14, R, .96, .16, .96); m.caja('rosa', 0, yc + .3, R, .66, ye - yc - .3, .66);
    const S = new THREE.Shape(); const b = H0 + 7.62; S.moveTo(R + .2, b); S.lineTo(R + .5, b + .02); S.bezierCurveTo(R + .72, b + .1, R + .62, b + .4, R + .9, b + .45); S.bezierCurveTo(R + 1.2, b + .5, R + 1.05, b + .78, R + 1.42, b + .82); S.lineTo(R + 1.5, b + 1.26); S.lineTo(R + .2, b + 1.26); S.lineTo(R + .2, b); perfil(m, 'rosa', S, .5, 0, L ? 8 : 3);
    if (L) { m.caja('hierro', 0, yf + 2.75, R + .36, .16, .26, .1); m.cil('hierro', 0, yf + 2.78, R + .5, .05, .1, .24, 6); m.cil('hierro', 0, yf + 3.02, R + .5, .13, .02, .1, 6); }
  });
  polar(m, 8, 0, () => { // arcos lobulados entre columnas
    const y = yc + .02, h = ye - y, w = an / 2, S = new THREE.Shape([[-w, 0], [-w, h], [w, h], [w, 0]].map(([a, b]) => new THREE.Vector2(a, y + b))); const H = new THREE.Path(), c = L ? 6 : 3, lob = [[-.98, -.0], [-.92, .5], [-.72, .58], [-.7, 1.02], [-.46, 1.1], [-.4, 1.42], [0, 1.72]];
    const pts = [[-.98, 0]]; const arco = (x0, y0, x1, y1, bul) => { for (let i = 1; i <= c; i++) { const u = i / c, nx = -(y1 - y0), ny = x1 - x0, k = bul * 4 * u * (1 - u); pts.push([x0 + (x1 - x0) * u + nx * k, y0 + (y1 - y0) * u + ny * k]); } };
    arco(-.98, 0, -.74, .62, .16); pts.push([-.66, .66]); arco(-.66, .66, -.44, 1.16, .2); pts.push([-.36, 1.2]); arco(-.36, 1.2, 0, 1.62, .22); const M = pts.map(([a, b]) => [-a, b]).reverse(); const T = [...pts, ...M.slice(1)];
    // contorno del panel con el arco abierto por abajo
    const C = [[-w, 0], ...T, [w, 0], [w, h], [-w, h]].map(([a, b]) => new THREE.Vector2(a, y + b)); m.en({ z: ap + .14 }, () => m.placa('rosa', new THREE.Shape(C), .34));
    if (L) { const cu = new THREE.CatmullRomCurve3(T.map(([a, b]) => V3(a * 1.05, y + b + .06, ap + .16)), false, 'catmullrom', .1); m.add(new THREE.TubeGeometry(cu, 26, .05, 4), 'rosaclaro', 80); for (const s of [-1, 1]) for (const [px, py, pr] of [[.96, .95, .13], [.72, 1.5, .11]]) { const t = new THREE.TorusGeometry(pr, .035, 3, 8); t.translate(s * px, y + py, ap + .16); m.add(t, 'rosaclaro', 80); m.add(new THREE.SphereGeometry(.05, 5, 3).translate(s * px, y + py, ap + .16), 'rosaclaro', 60); } }
    m.caja('rosaclaro', 0, y + 1.6, ap + .16, .34, .5, .2);
  });
  // alero volado, con intradós cónico y canto moldurado
  const n = L ? 48 : 32, yb = H0 + 8.6; m.torno('rosa', 0, 0, 0, [[.001, yb + .05], [3.4, yb + .05], [3.75, yb], [5.05, yb + .32]], n, 20); m.torno('rosaoscuro', 0, 0, 0, [[5.05, yb + .32], [5.24, yb + .32], [5.31, yb + .42], [5.31, yb + .55], [5.36, yb + .58], [5.36, yb + .66], [5.2, yb + .7], [3.6, yb + .88]], n, 20);
  if (L) for (let i = 0; i < 80; i++) { const a = i * 2 * PI / 80; m.en({ ry: a }, () => { const P = [[-.07, yb + .43, 5.38], [.07, yb + .43, 5.38], [.07, yb + .55, 5.38], [-.07, yb + .55, 5.38]], Q = P.map(([x, y]) => [x, y, 5.28]), A = [], c = (a, b, d, e) => A.push(...a, ...b, ...d, ...a, ...d, ...e); c(...P); c(Q[0], Q[1], P[1], P[0]); c(Q[0], P[0], P[3], Q[3]); c(P[1], Q[1], Q[2], P[2]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); m.add(g, 'rosaclaro', 1); }); }
  // anillo de la cúpula con ressaltos y pináculos
  const ya = H0 + 9.38; m.torno('rosa', 0, 0, 0, [[3.7, ya - .15], [3.7, ya + .1], [3.52, ya + .16], [3.52, ya + .5], [3.64, ya + .56], [3.64, ya + .68], [3.2, ya + .8]], n, 20); m.torno('rosaclaro', 0, 0, 0, [[3.68, ya + .57], [3.72, ya + .6], [3.72, ya + .67], [3.6, ya + .7]], n, 20);
  polar(m, 8, PI / 8, () => { m.caja('rosa', 0, ya - .1, 3.6, .72, .72, .42); m.caja('rosaclaro', 0, ya + .6, 3.6, .84, .12, .54); remate(m, 'rosa', 0, ya + .72, 3.62, .72, L); m.caja('rosaclaro', 0, H0 + 9.2, 4.98, .5, .3, .34); });
  cupula(m, L, ya + .72);
}
function cupula(m, L, y) { // ocho gajos de azulejo, alternando azul plateado y dorado, con nervios rosas
  const R = 3.27, Hc = 3.28, P = (u, a, e = 0) => { const f = u * 1.36; return [sin(a) * cos(f) * (R + e), y + sin(f) * (Hc + e), cos(a) * cos(f) * (R + e)]; };
  const cara = (p, Q, pl) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); m.add(g, p, pl); }, quad = (A, a, b, c, d) => A.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let g = 0; g < 8; g++) { const a0 = (g - .5) * PI / 4, base = [], nu = L ? 12 : 9, na = L ? 6 : 5; for (let i = 0; i < nu; i++) for (let j = 0; j < na; j++) { const q = (di, dj) => P((i + di) / nu, a0 + (j + dj) / na * PI / 4); quad(base, q(0, 0), q(0, 1), q(1, 1), q(1, 0)); }
    const pr = g % 2 ? 'dorado' : 'azul'; cara(L ? 'junta' : pr, base, 50);
    if (L) { const T = { azul: [], dorado: [], junta: [] }; const NU = 21; for (let i = 0; i < NU; i++) { const u0 = i / NU, an = cos((u0 + .5 / NU) * 1.36), NA = max(2, Math.round(13 * an)); for (let j = 0; j < NA; j++) { const e = .07, q = (di, dj) => P(u0 + (di ? 1 - e : e) / NU, a0 + .045 + (PI / 4 - .09) * (j + (dj ? 1 - e : e)) / NA, .032); quad(T[g % 2 && i % 2 && j % 2 ? 'azul' : pr], q(0, 0), q(0, 1), q(1, 1), q(1, 0)); } } for (const k in T) if (T[k].length) cara(k, T[k], 1); } }
  for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4, A = [], n = L ? 16 : 8, w = f => .2 * (1 - f * .45); for (let k = 0; k < n; k++) { const q = (u, s, e) => { const p = P(u, a, e), t = s * w(u); return [p[0] + cos(a) * t, p[1], p[2] - sin(a) * t]; }, u = k / n, v = (k + 1) / n; quad(A, q(u, -1, .12), q(u, 1, .12), q(v, 1, .12), q(v, -1, .12)); quad(A, q(u, 1, .12), q(u, 1, -.1), q(v, 1, -.1), q(v, 1, .12)); quad(A, q(u, -1, -.1), q(u, -1, .12), q(v, -1, .12), q(v, -1, -.1)); } cara('rosa', A, 40); }
  // linternilla
  const t = H0 + 13.2, n = L ? 20 : 14; m.torno('rosa', 0, 0, 0, [[.9, t], [.96, t + .12], [.86, t + .26], [.9, t + .4], [.97, t + .5], [.95, t + .62], [.7, t + .7]], n, 40);
  m.cil('rosaoscuro', 0, t + .6, 0, .3, .26, 1.3, 8); polar(m, 8, PI / 8, () => { m.caja('rosa', 0, t + .66, .56, .17, 1.22, .17); m.en({ y: t + .66, z: .66 }, () => { const S = new THREE.Shape(); S.moveTo(-.02, 0); S.lineTo(.2, 0); S.bezierCurveTo(.26, .22, .1, .3, .1, .55); S.lineTo(.04, .9); S.lineTo(-.02, .9); S.lineTo(-.02, 0); perfil(m, 'rosaclaro', S, .13, 0, L ? 6 : 2); }); });
  m.torno('rosa', 0, 0, 0, [[.3, t + 1.8], [.68, t + 1.82], [.68, t + 1.92], [.8, t + 1.98], [.82, t + 2.1], [.74, t + 2.14], [.68, t + 2.2], [.5, t + 2.38], [.2, t + 2.5], [.1, t + 2.54]], n, 35);
  m.torno('rosaclaro', 0, 0, 0, [[.14, t + 2.5], [.07, t + 2.58], [.17, t + 2.68], [.16, t + 2.74], [.06, t + 2.79], [.001, t + 2.85]], L ? 12 : 6, 60);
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

// ---------- plaza alrededor (solo nivel cercano) ----------
const plano = (m, p, pts, y) => { const s = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))); s.rotateX(-PI / 2); s.translate(0, y, 0); m.add(s, p); };
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Banca de hierro colado verde: listones, respaldo calado con medallón y patas en voluta (foto 03). Frente hacia +Z. */
function banca(m, x, y, z, ry) {
  const V = 'verdeplaza', aro = (X, Y, Z, a, b, t = .022, n = 10) => { const g = new THREE.TorusGeometry(1, t / min(a, b), 3, n); g.scale(a, b, min(a, b)); g.translate(X, Y, Z); m.add(g, V, 80); };
  m.en({ x, y, z, ry }, () => { for (let i = 0; i < 4; i++) m.caja(V, 0, .43, .22 - i * .13, 1.76, .03, .1);
    for (const s of [-1, 1]) { const X = s * .88, B = (a, b, r = .022) => m.barra(V, [X, ...a], [X, ...b], r, 4); B([.44, .28], [.2, .2]); B([.2, .2], [0, .34]); B([.44, -.2], [.18, -.14]); B([.18, -.14], [0, -.36]); B([.44, -.2], [.86, -.34]); B([.44, .28], [.64, .3]); B([.64, .3], [.68, -.26]); B([.22, .18], [.22, -.14], .016); const g = new THREE.TorusGeometry(.1, .02, 3, 9); g.rotateY(PI / 2); g.translate(X, .55, .1); m.add(g, V, 80); }
    m.en({ y: .46, z: -.22, rx: -.3 }, () => { m.barra(V, [-.88, .02, 0], [.88, .02, 0], .018, 4); for (const s of [-1, 1]) { aro(s * .68, .2, 0, .17, .17); aro(s * .36, .22, 0, .15, .19); aro(s * .68, .2, 0, .08, .08, .018, 7); aro(s * .36, .22, 0, .07, .1, .018, 7); m.barra(V, [s * .88, .38, 0], [s * .5, .44, 0], .02, 4); m.barra(V, [s * .5, .44, 0], [s * .24, .56, 0], .02, 4); } const d = new THREE.CylinderGeometry(.2, .2, .03, 12); d.rotateX(PI / 2); d.scale(1, 1.25, 1); d.translate(0, .3, 0); m.add(d, V); aro(0, .3, .02, .21, .26, .024, 12); m.barra(V, [-.24, .56, 0], [.24, .56, 0], .02, 4); aro(0, .6, 0, .1, .07, .018, 7); }); });
}
/** Farol negro de dos linternas sobre dado claro (foto 03). */
function farol(m, x, z, ry) {
  const H = 'hierro'; m.en({ x, z, ry }, () => { m.caja('talavera', 0, -HUNDE, 0, .62, HUNDE + .38, .62); const y = .38; m.torno(H, 0, y, 0, [[.23, 0], [.23, .1], [.15, .22], [.13, .8], [.16, .86], [.075, .96], [.06, 3.5], [.09, 3.58], [.045, 3.7], [.03, 3.95], [.001, 4.05]], 8, 40);
    m.barra(H, [-.52, y + 3.42, 0], [.52, y + 3.42, 0], .03, 5); for (const s of [-1, 1]) { m.barra(H, [s * .08, y + 3.05, 0], [s * .42, y + 3.4, 0], .02, 4); const X = s * .52, Y = y + 3.5; m.torno(H, X, Y, 0, [[.03, -.14], [.08, -.04], [.14, .02]], 6, 40); m.torno('talavera', X, Y + .02, 0, [[.13, 0], [.21, .4]], 6, 20); for (let i = 0; i < 6; i++) { const a = i * PI / 3; m.barra(H, [X + sin(a) * .135, Y + .02, cos(a) * .135], [X + sin(a) * .215, Y + .42, cos(a) * .215], .013, 3); } m.torno(H, X, Y + .41, 0, [[.245, 0], [.21, .07], [.08, .18], [.05, .26], [.001, .34]], 6, 40); } });
}
function plaza(m) {
  const R = 18.4, A = azar(9), rad = (r, a) => [sin(a) * r, cos(a) * r], y = .06, n = 64;
  // piso de piedra oscura con juntas a escuadra y piezas más claras
  m.torno('basalto', 0, 0, 0, [[R, -HUNDE], [R, y], [10.4, y]], n, 20);
  const T = 1.2, tira = (a, b, t, largoX) => { if (b - a < .3) return; const w = .011; plano(m, 'hierro', largoX ? [[a, t - w], [a, t + w], [b, t + w], [b, t - w]] : [[t - w, a], [t - w, b], [t + w, b], [t + w, a]], y + .012); };
  for (let i = -15; i <= 15; i++) for (const X of [true, false]) { const t = (i + .5) * T, o = Math.sqrt(max(0, R * R - t * t)) - .05, q = abs(t) < 10.6 ? Math.sqrt(10.6 * 10.6 - t * t) : 0; if (o < .5) continue; if (q) { tira(-o, -q, t, X); tira(q, o, t, X); } else tira(-o, o, t, X); }
  for (let i = 0; i < 60; i++) { const a = A() * 2 * PI, r = 11.6 + A() * 5.8, gx = Math.round(sin(a) * r / T) * T, gz = Math.round(cos(a) * r / T) * T, h = Math.hypot(gx, gz); if (h < 11.6 || h > R - .9) continue; plano(m, 'junta', [[gx - .56, gz - .56], [gx - .56, gz + .56], [gx + .56, gz + .56], [gx + .56, gz - .56]], y + .008); }
  // jardineras entre los ocho andadores: murete claro con repisa verde, pasto y arbustos
  const C = [0, 45, 90, 139, 180, 231, 272, 309, 360].map(g => g * G), W = [3.9, 1.7, 1.7, 1.7, 3.9, 1.7, 1.7, 1.7, 3.9], ri = 13.9, h = .42;
  for (let k = 0; k < 8; k++) {
    const e = (r, d = 0) => [C[k] + Math.asin((W[k] + d) / r), C[k + 1] - Math.asin((W[k + 1] + d) / r)], [a0, a1] = e(ri), [b0, b1] = e(R + .02), nn = 5, arcoI = Array.from({ length: nn + 1 }, (_, i) => rad(ri, a0 + (a1 - a0) * i / nn)), sube = (Q, p, y0, y1) => { const P = []; for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]], u = [a[0], y0, a[1]], v = [b[0], y0, b[1]], w = [b[0], y1, b[1]], t = [a[0], y1, a[1]]; P.push(...v, ...u, ...t, ...v, ...t, ...w); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.add(g, p, 25); };
    const borde = [rad(R + .02, b0), ...arcoI, rad(R + .02, b1)], [c0, c1] = e(ri + .34, .34), [d0, d1] = e(R + .02, .34), dentro = [rad(R + .02, d0), ...Array.from({ length: nn + 1 }, (_, i) => rad(ri + .34, c0 + (c1 - c0) * i / nn)), rad(R + .02, d1)];
    sube(borde, 'talavera', y, h); const salida = borde.map(([x, z], i) => { const f = i === 0 || i === borde.length - 1 ? 1 : (ri - .05) / ri; return [x * f, z * f]; }); sube(salida, 'verdeplaza', h, h + .09);
    for (let i = 0; i + 1 < borde.length; i++) plano(m, 'verdeplaza', [salida[i], dentro[i], dentro[i + 1], salida[i + 1]].reverse().reverse(), h + .09);
    const fin = Array.from({ length: 5 }, (_, i) => rad(R + .02, d1 + (d0 - d1) * i / 4)); plano(m, 'pasto', [...dentro, ...fin.slice(1, 4)], h + .04); sube([...fin].reverse().map(q => q).reverse(), 'pasto', -HUNDE, h + .04);
    const na = Math.max(3, Math.round((d1 - d0) * 8.4)); for (let i = 0; i < na; i++) { const a = c0 + (c1 - c0) * (i + .5) / na, r = 15.6 + A() * 1.5, s = .45 + A() * .4, [x, z] = rad(r, a); const g = new THREE.IcosahedronGeometry(s, 1); g.scale(1, .8 + A() * .3, 1); g.rotateY(A() * 6); g.translate(x, h + s * .62, z); { const q = g.attributes.position.array, o = []; for (let j = 0; j < q.length; j += 9) if (max(q[j + 1], q[j + 4], q[j + 7]) > h) for (let k = 0; k < 9; k++) o.push(q[j + k]); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); } m.add(g, A() < .2 ? 'dorado' : 'planta', 25); if (A() < .6) { const [X, Z] = rad(r - .7, a + .05); for (let j = 0; j < 6; j++) { const q = j * PI / 3; const c = cos(q), d = sin(q), g = new THREE.BufferGeometry(), B = [[X - d * .06, h, Z + c * .06], [X + d * .06, h, Z - c * .06], [X + c * .38, h + .6, Z + d * .38]]; g.setAttribute('position', new THREE.Float32BufferAttribute([...B[0], ...B[1], ...B[2], ...B[1], ...B[0], ...B[2]], 3)); m.add(g, A() < .3 ? 'rosa' : 'planta', 1); } } }
  }
  // bancas y faroles junto a los andadores anchos
  for (const e of [0, PI]) for (const s of [-1, 1]) { const x = s * 3.35; m.en({ ry: e }, () => { banca(m, x, y, 16.2, s > 0 ? -PI / 2 : PI / 2); }); }
  for (const g of [45, 139, 231, 309]) for (const s of [1]) { const a = g * G + s * Math.asin(2.15 / 14.4), [x, z] = rad(13.45, a); farol(m, x, z, a); }
  // astabandera del lado del palacio
  m.en({ ry: PI }, () => m.en({ z: 14.9 }, () => { for (const [r, a, b] of [[2.7, -HUNDE, .2], [1.75, .2, .36], [1.0, .36, .56]]) m.torno('talavera', 0, 0, 0, [[r, a], [r, b], [.001, b]], 32, 20); for (const s of [-1, 1]) { const a0 = s > 0 ? PI - .95 : PI + .12, a1 = a0 + .83; anillo(m, 'talavera', 2.15, 2.6, .2, .5, a0, a1, 8); for (let i = 0; i < 5; i++) { const a = a0 + (i + .5) * .166, g = new THREE.IcosahedronGeometry(.17, 0); g.translate(sin(a) * 2.38, .78, cos(a) * 2.38); m.add(g, i % 2 ? 'rosa' : 'planta', 20); } } m.torno('talavera', 0, .56, 0, [[.16, 0], [.16, .25], [.075, .32], [.06, 6], [.04, 11.4]], 8, 40); m.add(new THREE.SphereGeometry(.09, 8, 6).translate(0, 12.02, 0), 'dorado', 60); }));
}

export function construir(m, nivel) { const L = nivel; podar(m, () => m.en({ ry: 63 * G }, () => { plataforma(m, L); tribuna(m, L); polar(m, 8, PI / 8, () => tentaculo(m, L)); templete(m, L); if (L) { conSuelo(m, (x, z) => -.02575 * x + .02326 * z + .021, () => plaza(m)); if (HUNDE) m.torno('rosaclaro', 0, 0, 0, [[10.64, -HUNDE], [10.64, .1]], 56, 20); } })); }
