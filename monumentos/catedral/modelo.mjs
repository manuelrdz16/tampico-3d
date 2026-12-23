// Catedral de la Inmaculada Concepción, Tampico. Marco local: +Z sale de la fachada, x a la derecha del que la mira.
// Medidas por resección de la foto elevada (huella de 42.4 m, batalla de un VW sedán de 2.40 m como control).
import { THREE, arco, vano } from '../kit.mjs';
const HUNDE = Number(globalThis.process?.env?.FALDON ?? 0); // m que bajan los faldones bajo y = 0. El estándar y construir.mjs piden la base en y = 0; con FALDON=0.6 salen los faldones
/** Inclina lo que dibuja fn con el terreno del atlas (plano ajustado a relieve.pmtiles, en metros respecto al centro). La base no se mueve. */
function conSuelo(m, sube, fn) { const n = {}; for (const k in m.geo) n[k] = m.geo[k].length; fn(); for (const k in m.geo) for (const g of m.geo[k].slice(n[k] || 0)) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > .001) p[i + 1] += Math.max(HUNDE ? .02 - HUNDE : 0, sube(p[i], p[i + 2])); } }
const { PI, sin, cos, sqrt, max, min, abs } = Math, V2 = (x, y) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export const paneles = {
  cantera: { color: '#b0948c', rugosidad: .88, metal: 0 },
  sillar: { color: '#b5aa9e', rugosidad: .92, metal: 0 },
  cornisa: { color: '#7b6c65', rugosidad: .95, metal: 0 },
  cupula: { color: '#75695c', rugosidad: .95, metal: 0 },
  encalado: { color: '#dcdad3', rugosidad: .9, metal: 0 },
  vidrio: { color: '#1b242c', rugosidad: .25, metal: 0 },
  mosaico: { color: '#a89c70', rugosidad: .55, metal: 0 },
  esmalte: { color: '#5f8fb5', rugosidad: .5, metal: 0 },
  mandorla: { color: '#e6c659', rugosidad: .5, metal: 0 },
  madera: { color: '#54392a', rugosidad: .8, metal: 0 },
  sillar2: { color: '#a99f94', rugosidad: .94, metal: 0 },
  hierro: { color: '#1f2224', rugosidad: .6, metal: .3 },
};
export const ficha = {
  name: 'Catedral de la Inmaculada Concepción', center: [-97.857410, 22.216414], height_m: 44.5,
  height_source: 'https://es.wikipedia.org/wiki/Catedral_de_Tampico', author: 'Tampico 3D',
  extra: { altura_tipo: 'estimada', incluye: 'De la calle a la punta de la cruz de las torres, sin pararrayos. Estimación propia por fotogrametría de una foto (margen de 2 m); la página enlazada documenta el edificio pero no publica la altura.' },
};

// ---------- herramientas ----------
/** Fuste con o sin estrías, solo costado. */
function fuste(m, p, x, y, z, r, alto, n, estrias) {
  const N = estrias ? n * 2 : n, P = [], rr = i => estrias && i % 2 ? r * .87 : r, q = (i, a, k) => [x + sin(2 * PI * i / N) * rr(i) * k, y + a, z + cos(2 * PI * i / N) * rr(i) * k];
  for (let i = 0; i < N; i++) { const a = q(i, 0, 1), b = q(i + 1, 0, 1), c = q(i + 1, alto, .88), d = q(i, alto, .88); P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return m.add(g, p, estrias ? 15 : 130);
}
/** Columna corintia: basa, fuste estriado, campana con hojas y ábaco. */
function columna(m, L, x, y, z, r, alto, { panel = 'cantera', lados = 10 } = {}) {
  const hb = r * .8, hc = r * 2.3;
  if (!L) { const g = new THREE.CylinderGeometry(r * 1.85, r * 1.2, hc, 4, 1, true); g.rotateY(PI / 4); g.translate(x, y + alto - hc / 2, z); m.add(g, panel); return fuste(m, panel, x, y, z, r * 1.05, alto - hc, r > .3 ? 7 : 4); }
  m.caja(panel, x, y, z, r * 2.7, hb * .45, r * 2.7);
  if (y > 10) m.caja(panel, x, y + hb * .45, z, r * 2.3, hb * .5, r * 2.3); else if (r < .3) m.torno(panel, x, y + hb * .45, z, [[r * 1.3, 0], [r * 1.3, hb * .2], [r, hb * .56]], 6); else m.torno(panel, x, y + hb * .45, z, [[r * 1.3, 0], [r * 1.36, hb * .15], [r * 1.12, hb * .3], [r * 1.18, hb * .45], [r, hb * .56]], lados);
  fuste(m, panel, x, y + (L ? hb : hb * .45), z, r, alto - hc - (L ? hb : hb * .45), r > .3 ? 12 : 8, L);
  const yc = y + alto - hc;
  if (r > .3) m.torno(panel, x, yc, z, L ? [[r * 1.02, -.06 * r], [r * 1.08, 0], [r * .92, .12 * hc], [r * .98, .5 * hc], [r * 1.28, .86 * hc]] : [[r * .9, 0], [r * 1.25, .86 * hc]], L ? lados : 7);
  m.caja(panel, x, yc + hc * .84, z, r * 2.75, hc * .16, r * 2.75);
  if (r < .3) { const P = [], q = (i, k, t) => { const a = i * PI / 7, R = r * (k * (i % 2 ? 1.0 : 1.28) + (t ? .1 : 0)); return [x + sin(a) * R, yc + t, z + cos(a) * R]; };
    for (let i = 0; i < 14; i++) for (const [t0, t1, k0, k1] of y > 10 ? [[-.06, .86, .95, 1.2]] : [[0, .45, 1, 1.05], [.4, .86, .98, 1.22]]) { const a = q(i, k0, t0 * hc), b = q(i + 1, k0, t0 * hc), c = q(i + 1, k1, t1 * hc), d = q(i, k1, t1 * hc); if (cos((i + .5) * PI / 7) < -.3) continue; P.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.add(g, panel, 60); }
  else for (let f = 0; f < 2; f++) for (let i = 0; i < 6; i++) { const a = (i + f * .5) * PI / 3; if (cos(a) < -.6) continue; m.en({ x: x + sin(a) * r * .98, y: yc + hc * (.1 + f * .3), z: z + cos(a) * r * .98, ry: a }, () => m.en({ rx: .22 }, () => m.caja(panel, 0, 0, 0, r * .55, hc * .34, r * .16).caja(panel, 0, hc * .3, r * .12, r * .45, hc * .09, r * .26))); }
  if (r > .3) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(r * .3, r * .3, r * .3, 8); g.rotateX(PI / 2); g.rotateY(s * PI / 4); g.translate(x + s * r * 1.12, yc + hc * .72, z + r * 1.12); m.add(g, panel); }
}
/** Moldura en anillo rectangular: bandas [salida, alto] apiladas desde y sobre una planta an x fo. */
function molduras(m, x, y, z, an, fo, bandas) { for (const [p, s, h] of bandas) { m.caja(p, x, y, z, an + 2 * s, h, fo + 2 * s); y += h; } return y; }
function denticulos(m, x, y, z, largo, paso, t, panel = 'cantera') { // solo frente, costados y panza: lo demás queda dentro de la cornisa
  const n = Math.round(largo / paso), P = [], c = (a, b, d, e) => P.push(...a, ...b, ...d, ...a, ...d, ...e), h = t * 1.1, f = z + t / 2, g = z - t / 2;
  for (let i = 0; i < n; i++) { const X = x - largo / 2 + (i + .5) * largo / n, a = X - t / 2, b = X + t / 2; c([a, y, f], [b, y, f], [b, y + h, f], [a, y + h, f]); c([a, y, g], [b, y, g], [b, y, f], [a, y, f]); c([a, y, g], [a, y, f], [a, y + h, f], [a, y + h, g]); c([b, y, f], [b, y, g], [b, y + h, g], [b, y + h, f]); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.add(q, panel, 1);
}
/** Media rosca de arco en el plano XY con espesor hacia +Z (sin cara trasera, que queda dentro del muro). */
function rosca(m, p, x, y, r0, r1, z, esp, n = 12) {
  const P = [], q = (r, a, k) => [x + cos(a) * r, y + sin(a) * r, z + k], c = (a, b, d, e) => P.push(...a, ...b, ...d, ...a, ...d, ...e);
  for (let i = 0; i < n; i++) { const a = PI * i / n, b = PI * (i + 1) / n; c(q(r0, a, esp), q(r1, a, esp), q(r1, b, esp), q(r0, b, esp)); c(q(r1, a, 0), q(r1, b, 0), q(r1, b, esp), q(r1, a, esp)); if (r0 > .01) c(q(r0, a, esp), q(r0, b, esp), q(r0, b, 0), q(r0, a, 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.add(g, p, 50);
}
function disco(m, p, x, y, z, r, esp, n = 24) { const g = new THREE.CylinderGeometry(r, r, esp, n); g.rotateX(PI / 2); g.translate(x, y, z + esp / 2); m.add(g, p); }
function aro(m, p, x, y, z, r, t, n = 24, k = 6) { const g = new THREE.TorusGeometry(r, t, k, n); g.translate(x, y, z); m.add(g, p); }
/** Rectángulo plano mirando a +Z, base en y: para vidrios y detalles sin canto en el nivel ligero. */
function hoja(m, p, x, y, z, w, h) { m.add(new THREE.PlaneGeometry(w, h).translate(x, y + h / 2, z), p); }
/** Polígono plano mirando a +Z (mosaico, relieves). */
function poli(m, p, pts, z) { m.add(new THREE.ShapeGeometry(new THREE.Shape(pts.map(q => V2(...q)))).translate(0, 0, z), p); }
/** Óvalo plano mirando a +Z. */
function ovalo(m, p, x, y, rx, ry, z, n = 16, giro = 0) { const g = new THREE.CircleGeometry(1, n); g.scale(rx, ry, 1); g.rotateZ(giro); g.translate(x, y, z); m.add(g, p); }
/** Trazo quebrado de ancho t. */
function trazo(m, p, pts, t, z) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * t / 2, ny = (b[0] - a[0]) / l * t / 2; poli(m, p, [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], z); } }
/** Azar repetible. */
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Sillares de otro tono sobre un muro: dos triángulos por piedra. libre(x, y, w, h) dice si cabe. */
function sillares(m, x0, x1, y0, y1, z, aw, ah, prob, libre = () => true, s = 7) {
  const A = azar(s); for (let y = y0, f = 0; y + ah <= y1 + .01; y += ah, f++) for (let x = x0 - (f % 2) * aw * .5; x < x1; ) { const w = aw * (.7 + A() * .7), a = max(x0, x), b = min(x1, x + w); x += w; if (A() > prob || b - a < .3 || !libre(a, y, b - a, ah)) continue; hoja(m, 'sillar2', (a + b) / 2, y + .02, z, b - a - .04, ah - .04); } }
/** Balaustrada recta centrada en x, frente hacia +Z. */
function balaustrada(m, L, x, y, z, largo, alto, paso, g = .22, panel = 'cantera') {
  m.caja(panel, x, y, z, largo, alto * .14, g); m.caja(panel, x, y + alto * .84, z, largo, alto * .16, g * 1.15);
  const n = max(2, Math.round(largo / paso / (L ? 1 : 1.35))), h = alto * .72, r = g * .36;
  for (let i = 0; i < n; i++) { const X = x - largo / 2 + (i + .5) * largo / n;
    if (L > 1) m.torno(panel, X, y + alto * .13, z, [[r * .9, 0], [r * 1.08, h * .34], [r * .45, h * .74], [r * .9, h]], 5, 80); else fuste(m, panel, X, y + alto * .13, z, r * .95, h, 4); }
}
function costilla(m, p, perfil, a, t, x, y, z, n = 14, k = n < 8 ? 3 : 4) { const c = new THREE.CatmullRomCurve3(perfil.map(([r, h]) => V3(x + sin(a) * r, y + h, z + cos(a) * r))); m.add(new THREE.TubeGeometry(c, n, t, k), p, k < 4 ? 130 : 80); }
const elipse = (r, h, r1 = 0, n = 10) => { const f = Math.acos(r1 / r), o = []; for (let i = 0; i <= n; i++) o.push([max(.001, r * cos(f * i / n)), h * sin(f * i / n)]); return o; };
function cruz(m, p, x, y, z, alto, t) { m.caja(p, x, y, z, t, alto, t); m.caja(p, x, y + alto * .62, z, alto * .5, t, t); for (const s of [-1, 1]) m.caja(p, x + s * alto * .25, y + alto * .62 - t * .4, z, t * .8, t * 1.8, t * 1.6); m.caja(p, x, y + alto - t * .5, z, t * 1.8, t * .5, t * 1.6); }
const cuatro = (m, x, z, fn) => { for (let k = 0; k < 4; k++) m.en({ x, z, ry: k * PI / 2 }, () => fn(k)); };

// ---------- torres ----------
function cuerpo(m, L, { W, y0, y1, r, ancho, alto, bal, reloj }) { // piso con cuatro pares de columnas por esquina y vanos
  const c = W * .27, e = W / 2, h = y1 - y0;
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.caja('sillar', a * (e - c / 2), y0, b * (e - c / 2), c, h, c);
  cuatro(m, 0, 0, k => {
    const claro = W - 2 * c, ciego = reloj && k === 0, zc = e - .14;
    m.en({ z: zc }, () => m.placa('sillar', [[-claro / 2, 0], [claro / 2, 0], [claro / 2, h], [-claro / 2, h]].map(([a, b]) => [a, b + y0]), .42, ciego ? [] : [arco(0, y0 + .001, ancho, alto)], L ? 10 : 3));
    if (ciego) { const y = 26.5; disco(m, 'cantera', 0, y, zc - .02, 1.12, .16, L ? 28 : 18); disco(m, 'vidrio', 0, y, zc + .1, .97, .08, L ? 28 : 18);
      if (L) aro(m, 'cantera', 0, y, zc + .16, 1.04, .08, 28, 5);
      for (let i = 0; i < 12; i++) m.en({ x: sin(i * PI / 6) * .78, y: y + cos(i * PI / 6) * .78, z: zc + .2, rz: -i * PI / 6 }, () => L ? m.caja('encalado', 0, -.12, 0, i % 3 ? .05 : .09, .24, .03) : hoja(m, 'encalado', 0, -.12, 0, .09, .24));
      if (L) aro(m, 'encalado', 0, y, zc + .18, .58, .018, 32, 4);
      m.en({ y, z: zc + .22, rz: -PI / 3 }, () => m.caja('encalado', 0, -.1, 0, .06, .72, .03)); m.en({ y, z: zc + .22, rz: PI / 3 }, () => m.caja('encalado', 0, -.1, 0, .08, .55, .03)); }
    else { const R = ancho / 2, yi = y0 + alto - R; rosca(m, 'cantera', 0, yi, R, R + .24, zc - .02, .14, L ? 9 : 5);
      for (const s of [-1, 1]) { m.caja('cantera', s * (R + .13), y0, zc + .04, .22, yi - y0, .12); if (L) m.caja('cantera', s * (R + .13), yi - .12, zc + .05, .36, .16, .2); }
      if (bal) balaustrada(m, L, 0, y0, zc - .12, ancho, bal, .26, .2); }
    for (const s of [-1, 1]) for (const q of [e - r * 1.05, e - c + r * .75]) columna(m, L, s * q, y0, e + r * .45, r, h);
  });
}
function torre(m, L, s) { // s: -1 poniente, +1 oriente (reloj)
  m.en({ x: s * 18.2, z: 25.5 - 3.02 }, () => {
    let y = 13.4; m.caja('sillar', 0, y, 0, 5.8, 2.2, 5.8); molduras(m, 0, 15.45, 0, 5.8, 5.8, [['cantera', .08, .14], ['cornisa', .3, .16], ['cornisa', .14, .12]]);
    if (L) for (let i = 1; i < 4; i++) m.caja('sillar', 0, 13.4 + i * .5, 0, 5.87, .42, 5.87); if (L) cuatro(m, 0, 0, () => sillares(m, -2.9, 2.9, 13.4, 15.45, 2.95, 1.05, .5, .4, undefined, 40 + s));
    m.caja('sillar', 0, 15.8, 0, 5.2, .6, 5.2);
    cuerpo(m, L, { W: 4.85, y0: 16.35, y1: 20.9, r: .21, ancho: 1.65, alto: 3.35, bal: .95 });
    const ent = (y, W, H) => { molduras(m, 0, y, 0, W, W, [['cantera', .22, H * .2], ['cantera', .15, H * .3], ['sillar', .19, H * .2], ['cornisa', .42, H * .16], ['cornisa', .52, H * .14]]); if (L) cuatro(m, 0, 0, () => denticulos(m, 0, y + H * .6, W / 2 + .26, W + .4, .38, .17)); };
    ent(20.9, 4.85, 1.45);
    // pedestal del segundo cuerpo con antepecho de balaustres
    m.caja('sillar', 0, 22.3, 0, 4.0, 1.6, 4.0); cuatro(m, 0, 0, () => { for (const a of [-1, 1]) m.caja('sillar', a * 1.7, 22.3, 2.2, 1.5, 1.3, .62); balaustrada(m, L, 0, 22.42, 2.3, 1.95, 1.18, .28, .22); m.caja('sillar', 0, 22.3, 2.3, 1.95, .16, .4); });
    molduras(m, 0, 23.58, 0, 4.6, 4.6, [['cantera', .22, .12], ['cantera', .1, .18]]);
    m.en({}, () => cuerpo(m, L, { W: 4.5, y0: 23.85, y1: 28.45, r: .2, ancho: 1.5, alto: 3.5, reloj: s > 0 }));
    ent(28.45, 4.5, 1.4);
    // balaustrada corrida
    cuatro(m, 0, 0, () => { balaustrada(m, L, 0, 29.8, 2.42, 4.5, 1.2, L ? .33 : .36, .24); m.caja('cantera', 2.42, 29.8, 2.42, .42, 1.28, .42); });
    m.caja('sillar', 0, 29.8, 0, 3.75, 2.05, 3.75); molduras(m, 0, 31.75, 0, 3.6, 3.6, [['cantera', .2, .14], ['cantera', .08, .4]]);
    cuerpo(m, L, { W: 3.4, y0: 32.2, y1: 36.15, r: .165, ancho: .82, alto: 2.0 });
    molduras(m, 0, 36.15, 0, 3.4, 3.4, [['cantera', .2, .14], ['cornisa', .42, .16], ['cantera', .17, 1.05], ['cornisa', .45, .18], ['cornisa', .58, .16]]);
    if (L) cuatro(m, 0, 0, () => { for (const a of [-1.1, 0, 1.1]) for (const [dx, dy, w, h] of [[0, 0, .86, .06], [0, .64, .86, .06], [-.4, 0, .06, .7], [.4, 0, .06, .7]]) m.caja('cornisa', a + dx, 36.63 + dy, 1.86, w, h, .1); });
    for (const a of [-1, 1]) for (const b of [-1, 1]) m.torno('encalado', a * 2.1, 37.84, b * 2.1, [[.14, 0], [.07, .1], [.13, .3], [.001, .5]], 6);
    m.cil('cantera', 0, 37.84, 0, 2.02, 1.98, .5, L ? 32 : 16);
    const P = elipse(1.88, 2.9, .3, L ? 10 : 6); m.torno('cupula', 0, 38.32, 0, P, L ? 32 : 16, 40);
    for (let i = 0; i < 8; i++) costilla(m, 'cantera', P, i * PI / 4 + PI / 8, .075, 0, 38.32, 0, L ? 7 : 5);
    m.torno('encalado', 0, 41.1, 0, [[.42, 0], [.3, .18], [.18, .34], [.2, .42]], 10); m.add(new THREE.SphereGeometry(.36, L ? 14 : 8, L ? 10 : 6).translate(0, 41.78, 0), 'encalado', 60);
    cruz(m, 'cornisa', 0, 42.05, 0, 2.45, .11);
    // campanas
    for (const [yb, k] of s < 0 ? [[25.4, 1], [18.2, .8]] : [[25.4, .8], [18.2, 1]]) { m.torno('cupula', 0, yb, 0, [[.62 * k, 0], [.5 * k, .18 * k], [.36 * k, .6 * k], [.3 * k, .85 * k], [.001, 1 * k]], L ? 14 : 8, 50); m.caja('madera', 0, yb + .95 * k, 0, 3.4, .16, .16); }
  });
}

// ---------- fachada ----------
function puerta(m, L, x, ancho, alto, z0, yd, R, med) { // hueco, jambas con capitel, dintel y tímpano de medio punto
  const w = ancho / 2, z = z0; m.caja('vidrio', x, .3, z - .75, ancho + .3, alto - .2, .1);
  for (const s of [-1, 1]) { m.caja('cantera', x + s * (w + .5), .15, z + .1, .72, alto + .05, .36); m.caja('cantera', x + s * (w + .5), .15, z + .15, .9, .65, .46); m.caja('cantera', x + s * (w + .5), alto - .35, z + .14, .9, .5, .5); if (L) for (let i = -1; i < 2; i++) m.caja('cantera', x + s * (w + .5) + i * .2, .8, z + .3, .1, alto - 1.2, .06);
    if (!L) m.caja('madera', x + s * w * .52, .3, z - .6, w * .92, alto * .74, .1); }
  if (!L) m.caja('madera', x, .3 + alto * .75, z - .6, ancho, .14, .16);
  else { // montante de madera entablerado; hojas con tableros y clavos. La central está abierta y deja ver el cancel
    const hh = alto * .74, tab = (cx, y, a, h, zz) => { m.caja('madera', cx, y, zz, a, h, .05); hoja(m, 'cornisa', cx, y + h * .12, zz + .03, a * .72, h * .76); m.caja('madera', cx, y + h * .2, zz + .03, a * .5, h * .6, .05); };
    m.caja('madera', x, .3 + hh, z - .6, ancho, alto - hh - .3, .1); m.caja('madera', x, .3 + hh, z - .54, ancho, .16, .2); const k = med ? 6 : 4; for (let i = 0; i < k; i++) for (const j of [0, 1]) tab(x - w + (i + .5) * ancho / k, .5 + hh + j * (alto - hh - .4) / 2, ancho / k * .86, (alto - hh - .4) / 2 * .84, z - .53);
    const hoj = (cx, ry, a) => m.en({ x: x + cx, z: z - .58, ry }, () => { const n = 5; m.caja('madera', a / 2, .3, 0, abs(a), hh, .1); for (let i = 0; i < n; i++) for (const t of [.27, .73]) tab(a * t, .42 + i * (hh - .16) / n, abs(a) * .4, (hh - .16) / n * .86, .07); });
    if (med) { // cancel: dos hojas bajas de remate curvo, con el portón abierto hacia adentro
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) tab(x + s * (w - .13), .42 + i * (hh - .16) / 5, .2, (hh - .16) / 5 * .86, z - .62);
      for (const s of [-1, 1]) { const c = x + s * .82; m.caja('madera', c, .3, z - .66, 1.5, 2.3, .08); m.add(new THREE.CircleGeometry(.75, 12, 0, PI).translate(c, 2.6, z - .61), 'madera'); for (let i = 0; i < 5; i++) hoja(m, 'cornisa', c - .5 + i * .25, 1.5, z - .6, .05, 1.3); hoja(m, 'cornisa', c, .5, z - .6, 1.1, .7); } }
    else { hoj(-w, 0, w * .985); hoj(w, 0, -w * .985); m.caja('madera', x, .3, z - .5, .14, hh, .1); for (const s of [-1, 1]) aro(m, 'cornisa', x + s * .22, 1.6, z - .42, .09, .018, 8, 3); }
    // capitel corintio de las jambas
    for (const s of [-1, 1]) for (const [f, n] of [[0, 4], [1, 3]]) for (let i = 0; i < n; i++) { const X = x + s * (w + .5) + (i - (n - 1) / 2) * .22, y = alto - .33 + f * .2; poli(m, 'sillar', [[X - .09, y], [X + .09, y], [X + .07, y + .17], [X, y + .22], [X - .07, y + .17]], z + .41); m.caja('sillar', X, y + .15, z + .42, .12, .07, .07); } }
  m.caja('cantera', x, alto + .1, z + .14, ancho + 2.1, yd - alto - .42, .42); m.caja('cornisa', x, yd - .34, z + .24, ancho + 2.5, .16, .72); m.caja('cantera', x, yd - .18, z + .2, ancho + 2.3, .18, .56);
  const n = L ? 20 : 8; rosca(m, 'cantera', x, yd, R - .28, R, z - .05, .3, n); if (L) rosca(m, 'cantera', x, yd, R - .62, R - .3, z - .05, .2, n); rosca(m, 'cantera', x, yd, .001, L ? R - .62 : R - .3, z - .05, .1, n);
  if (med) { disco(m, 'encalado', x, yd + R * .42, z + .04, R * .24, .12, L ? 24 : 12); aro(m, 'cantera', x, yd + R * .42, z + .12, R * .25, .07, L ? 24 : 12, 5); if (L) { const Y = yd + R * .42, q = R * .24; m.caja('sillar', x, Y - q * 1.1, z + .1, .07, q * 2.2, .1); ovalo(m, 'sillar', x, Y - .08, q * .42, q * .36, z + .19, 10); m.caja('encalado', x, Y - q * .5, z + .13, q * .5, q * .8, .1); for (const s of [-1, 1]) { poli(m, 'sillar', s < 0 ? [[x, Y + .05], [x - q * .75, Y + .24], [x - q * .8, Y - .02], [x - .06, Y - .2]] : [[x + .06, Y - .2], [x + q * .8, Y - .02], [x + q * .75, Y + .24], [x, Y + .05]], z + .2); } aro(m, 'encalado', x, Y, z + .13, q * .93, .035, 20, 3); } }
}
function nicho(m, L, x, z) {
  const R = .72, yi = 5.95, base = 3.0, n = L ? 12 : 6, g = new THREE.CylinderGeometry(R, R, yi - base, n, 1, true, -PI / 2, PI); // concavidad
  const c = g.toNonIndexed(), q = c.attributes.position; for (let i = 0; i < q.count; i += 3) { const v = [0, 1, 2].map(k => [q.getX(i + k), q.getY(i + k), -q.getZ(i + k)]);[v[0], v[1], v[2]].forEach((p, k) => q.setXYZ(i + k, ...p)); } c.translate(x, (yi + base) / 2, z); m.add(c, 'cantera', 40);
  const e = new THREE.SphereGeometry(R, n * 2, n, 0, 2 * PI, 0, PI / 2).toNonIndexed(), u = e.attributes.position, out = []; for (let i = 0; i < u.count; i += 3) { const v = [0, 1, 2].map(k => [u.getX(i + k), u.getY(i + k), u.getZ(i + k)]); if (v[0][2] + v[1][2] + v[2][2] < -1e-3) out.push(...v[0], ...v[2], ...v[1]); }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); h.translate(x, yi, z); m.add(h, 'cantera', 40);
  m.caja('cantera', x, base - .2, z - .2, 1.5, .2, 1.1); rosca(m, 'cantera', x, yi, R, R + .16, z - .05, .16, n); for (const s of [-1, 1]) m.caja('cantera', x + s * (R + .08), base, z + .03, .16, yi - base, .16);
  // columnitas y arco exterior sobre un basamento
  m.caja('cantera', x, .2, z + .16, 3.7, 2.2, .5); m.caja('cantera', x, 2.4, z + .2, 3.95, .22, .62);
  for (const s of [-1, 1]) columna(m, L, x + s * 1.42, 2.6, z + .2, .19, 3.75); rosca(m, 'cantera', x, 6.3, 1.3, 1.68, z - .05, .26, n + 4); if (L) rosca(m, 'cantera', x, 6.3, 1.4, 1.58, z + .1, .18, n + 4);
  // santo con mitra
  m.caja('sillar', x, base, z - .08, .8, .3, .7); m.torno('encalado', x, base + .3, z - .08, [[.36, 0], [.33, .5], [.3, 1.1], [.37, 1.5], [.3, 1.72], [.12, 1.84], [.13, 1.95], [.15, 2.08], [.13, 2.18]].concat(L ? [[.001, 2.24]] : [[.17, 2.3], [.001, 2.56]]), L ? 12 : 7, 50);
  if (L) { // mitra de dos picos, casulla en punta, brazos, báculo y dovelas del nicho
    const zs = z - .08, yb = base + .3; for (const q of [-1, 1]) m.en({ x, y: yb + 2.16, z: zs + q * .07, rx: q * -.12 }, () => m.placa('encalado', [[-.17, 0], [.17, 0], [.2, .24], [0, .5], [-.2, .24]], .05)); m.caja('encalado', x, yb + 2.13, zs, .34, .1, .3);
    poli(m, 'sillar', [[x - .19, yb + 1.62], [x - .14, yb + .75], [x, yb + .52], [x + .14, yb + .75], [x + .19, yb + 1.62]], zs + .4); m.barra('encalado', [x - .3, yb + 1.5, zs + .05], [x - .3, yb + 1.05, zs + .38], .1, 6, .07); m.barra('encalado', [x + .3, yb + 1.5, zs + .05], [x + .2, yb + 1.12, zs + .38], .1, 6, .07);
    m.barra('cornisa', [x - .3, yb, zs + .42], [x - .3, yb + 2.3, zs + .42], .025, 5); m.cil('cornisa', x - .3, yb + 2.18, zs + .42, .05, .05, .12, 6); for (const [y, r] of [[0, .4], [.35, .37]]) m.torno('sillar', x, yb + y, zs, [[r - .02, 0], [r, .03], [r - .03, .07]], 12);
    for (let i = 0; i <= 8; i++) { const a = PI * i / 8, c = cos(a), d = sin(a); trazo(m, 'encalado', [[x + c * .9, yi + d * .9], [x + c * 1.36, 6.3 + d * 1.28 - (i === 0 || i === 8 ? .3 : 0)]], .025, z + .02); } }
}
function fachada(m, L) {
  const Z = 25.5, zc = Z - .5, zt = Z - .22; // plano del muro central y de las torres
  m.caja('sillar', 0, 0, Z - 3, 42.4, .2, 6.6 + .1); m.caja('sillar', 0, .2, Z - .35, 9.5, .12, 1.0);
  m.caja('sillar', 0, 0, 21.55, 30.2, 13.36, 5.1);
  // muro central con tres puertas
  const D = [[-9.5, 2.75, 5.0], [0, 3.8, 6.6], [9.5, 2.75, 5.0]];
  m.en({ z: zc }, () => m.placa('sillar', [[-14.7, .2], [14.7, .2], [14.7, 11.3], [-14.7, 11.3]], .9, D.map(([x, w, h]) => vano(x, .3, w, h))));
  puerta(m, L, 0, 3.8, 6.6, zc, 7.65, 2.75, true); for (const s of [-1, 1]) { puerta(m, L, s * 9.5, 2.75, 5.0, zc, 5.75, 2.02, false);
    disco(m, 'cantera', s * 9.5, 9.55, zc - .02, .62, .14, L ? 24 : 12); aro(m, 'cantera', s * 9.5, 9.55, zc + .12, .5, .09, L ? 18 : 10, 5); if (L) { for (let i = 0; i < 8; i++) m.en({ x: s * 9.5, y: 9.55, z: zc + .13, rz: i * PI / 4 }, () => ovalo(m, 'sillar', 0, .24, .1, .15, .02, 6)); ovalo(m, 'cantera', s * 9.5, 9.55, .13, .13, zc + .18, 8); } }
  // sillería: piedras de otro tono, como en las fotos de cerca
  if (L) { const fuera = (a, w, y, h, x0, x1, y0, y1) => a + w < x0 || a > x1 || y + h < y0 || y > y1, V = [[-3.8, 3.8, 0, 7.8], [-3, 3, 7.6, 10.5]]; for (const q of [-1, 1]) V.push([q * 9.5 - 2.75, q * 9.5 + 2.75, 0, 5.9], [q * 9.5 - 2.1, q * 9.5 + 2.1, 5.6, 7.9], [q * 9.5 - .75, q * 9.5 + .75, 8.8, 10.3], [q * 5.97 - 1.1, q * 5.97 + 1.1, 0, 12], [q * 13.1 - 1.1, q * 13.1 + 1.1, 0, 12]);
    sillares(m, -14.4, 14.4, .45, 11.2, zc + .015, .72, .52, .55, (a, y, w, h) => V.every(v => fuera(a, w, y, h, ...v)), 11);
    for (const q of [-1, 1]) { const x = q * 18.2; sillares(m, x - 2.0, x + 2.0, 2.65, 11.2, zt + .015, .72, .52, .5, (a, y, w, h) => fuera(a, w, y, h, x - 1.72, x + 1.72, 0, 6.4) && fuera(a, w, y, h, x - 1.5, x + 1.5, 6.2, 8.1), 23 + q); } }
  // pares de columnas gigantes sobre pedestal
  const col = (x, z) => { columna(m, L, x, 1.95, z, .4, 9.35, { lados: 14 }); };
  for (const s of [-1, 1]) for (const [a, b] of [[5.4, 6.55], [12.55, 13.65]]) { const x = s * (a + b) / 2; m.caja('cantera', x, .2, zc + .32, 2.5, .3, 1.15); m.caja('cantera', x, .5, zc + .3, 2.3, 1.2, 1.0); m.caja('cantera', x, 1.7, zc + .32, 2.5, .25, 1.15); m.caja('cantera', x, 1.95, zc + .02, 2.1, 9.35, .12); col(s * a, zc + .34); col(s * b, zc + .34); }
  // torres, planta baja
  for (const s of [-1, 1]) { const x = s * 18.2; m.en({ z: zt }, () => m.placa('sillar', [[x - 2.95, .2], [x + 2.95, .2], [x + 2.95, 11.3], [x - 2.95, 11.3]], .3, [arco(x, 3.0, 1.44, 3.67)], 12));
    m.caja('sillar', x, .2, zt - .3 - .62 - 2.3, 5.9, 11.1, 4.6); for (const t of [-1, 1]) m.caja('sillar', x + t * 1.95, .2, zt - .72, 2.0, 11.1, .9); m.caja('sillar', x, 6.8, zt - .72, 5.9, 4.5, .9); m.caja('sillar', x, .2, zt - .72, 5.9, 2.8, .9);
    nicho(m, L, x, zt); for (const t of [-1, 1]) { const X = x + t * 2.55; m.caja('cantera', X, .2, zt + .14, 1.05, .3, .82); m.caja('cantera', X, .5, zt + .1, .96, 1.2, .74); m.caja('cantera', X, 1.7, zt + .14, 1.05, .25, .82); m.caja('cantera', X, 1.95, zt - .02, .9, 9.35, .12); col(X, zt + .1); }
    if (L) { const X = x + s * 2.95; for (let f = 0; f < 21; f++) m.caja('sillar', X - s * .03, .5 + f * .51, zt - 3 + (f % 2 ? .3 : 0), .13, .47, 5.0); } }
  // entablamento corrido (arquitrabe, friso, cornisa) quebrado en las torres
  const ent = (x, w, z, f) => { let y = 11.3; for (const [p, s, h] of [['cantera', .0, .32], ['cantera', .06, .3], ['cantera', .14, .12], ['cantera', .0, .72], ['cantera', .12, .14], ['cornisa', .34, .26], ['cornisa', .5, .2]]) { m.caja(p, x, y, z - f / 2 + s / 2, w + (w > 10 ? 0 : 2 * min(s, .2)), h, f + s); y += h; } if (L) denticulos(m, x, 12.86, z + .2, w - .2, .38, .19); };
  ent(0, 29.2, zc + .66, 1.4); for (const s of [-1, 1]) { ent(s * 18.2, 5.95, zt + .48, 6.1); m.caja('cupula', s * 14.9, .2, zc - .1, .5, 13.0, .6); }
}
function fronton(m, L) {
  const zc = 25, a = 14.7, y = 13.36, H = 5.5; m.en({ z: zc + .1 }, () => m.placa('mosaico', [[-a + 1.6, y], [a - 1.6, y], [0, y + H - .55]], .5)); // campo de mosaico
  m.en({ z: zc - .3 }, () => m.placa('cantera', [[-a + .3, y], [a - .3, y], [0, y + H - .1]], 5.2));
  const ang = Math.atan2(H, a), l = Math.hypot(H, a);
  for (const s of [-1, 1]) m.en({ x: s * a, y, ry: s > 0 ? PI : 0 }, () => m.en({ rz: ang }, () => { const f = s > 0 ? -1 : 1, z = zc; m.caja('cantera', l / 2, -.02, f * (z + .3), l, .22, .9); m.caja('cornisa', l / 2 + .05, .2, f * (z - 1.95), l + .1, .2, 6.0); m.caja('sillar', l / 2 + .08, .4, f * (z - 1.9), l + .16, .14, 6.3); if (L) denticulos(m, l / 2, .02, f * (z + .82), l - 1.2, .4, .19); }));
  if (L) mosaico(m, y, zc + .1); else {
  // Pantocrátor: mandorla, manto y figuras
  const z = zc + .1, elip = (p, x, y, rx, ry, z0, e, n = 20) => { const g = new THREE.CylinderGeometry(1, 1, e, n); g.rotateX(PI / 2); g.scale(rx, ry, 1); g.translate(x, y, z0 + e / 2); m.add(g, p); };
  elip('mandorla', 0, y + 2.38, 1.12, 2.05, z, .06, L ? 32 : 14); m.en({ z: z + .11 }, () => m.placa('esmalte', [[-.62, y + .55], [.62, y + .55], [.86, y + 1.5], [.6, y + 3.0], [.3, y + 3.25], [-.3, y + 3.25], [-.6, y + 3.0], [-.86, y + 1.5]], .09)); elip('encalado', 0, y + 3.68, .42, .44, z + .04, .06, 14); elip('madera', 0, y + 3.6, .25, .34, z + .08, .06, 12); m.caja('encalado', .55, y + 2.0, z + .13, .4, .55, .06); m.caja('madera', 0, y + 1.0, z + .13, 1.1, .35, .05);
  m.en({ z: z + .02 }, () => m.placa('madera', [[-12.4, y + .05], [12.4, y + .05], [9, y + .5], [6.6, y + .35], [4.6, y + .62], [1.4, y + .4], [-1.4, y + .4], [-3.4, y + .66], [-5.6, y + .36], [-8.6, y + .52]], .06));
  const fig = (x, h, p, q) => { m.caja(p, x, y + .35, z + .03, .42, h * .72, .07); m.caja(q, x + .1, y + .4, z + .07, .2, h * .55, .06); elip('madera', x, y + .4 + h * .82, .17, .2, z, .08, 8); };
  for (const [x, h, p, q] of [[-2.1, 2.2, 'madera', 'mosaico'], [-3.2, 1.9, 'encalado', 'madera'], [-4.2, 1.6, 'esmalte', 'encalado'], [2.1, 2.2, 'madera', 'encalado'], [3.1, 1.9, 'madera', 'mandorla'], [4.2, 1.7, 'encalado', 'esmalte'], [6.3, 1.2, 'esmalte', 'encalado'], [8.2, .9, 'esmalte', 'mandorla']]) fig(x, h, p, q);
  m.en({ z: z + .08 }, () => { m.placa('esmalte', [[-7.9, y + .5], [-5.2, y + .5], [-5.0, y + 1.0], [-7.3, y + .9]], .07); m.placa('encalado', [[-7.0, y + 1.0], [-5.4, y + 1.1], [-5.7, y + 2.0]], .07); m.placa('esmalte', [[-11.2, y + .35], [-8.6, y + .35], [-8.8, y + 1.2]], .07); m.placa('encalado', [[9.2, y + .35], [11.6, y + .35], [9.5, y + 1.05]], .07); });
  }
  // remate con varilla
  m.caja('cupula', 0, y + H + .1, zc + .2, .7, .5, .7); m.torno('cupula', 0, y + H + .6, zc + .2, [[.3, 0], [.16, .25], [.06, .6]], 8); m.barra('cornisa', [0, y + H + 1, zc + .2], [0, y + H + 3.9, zc + .2], .045, 5, .02);
}
/** Mosaico del frontón, de izquierda a derecha como en la foto 03: monte y costa, carabelas, fraile con un indígena arrodillado, Cristo en su mandorla, bautizo, vela azul y caserío. */
function mosaico(m, y0, z0) {
  const z = i => z0 + .03 + i * .012, Y = v => v.map(([x, y]) => [x, y0 + y]), p = (c, v, i) => poli(m, c, Y(v), z(i)), o = (c, x, y, a, b, i, n = 12, g = 0) => ovalo(m, c, x, y0 + y, a, b, z(i), n, g), t = (c, v, w, i) => trazo(m, c, Y(v), w, z(i)), A = azar(5);
  for (let i = 0; i < 230; i++) { const x = (A() * 2 - 1) * 12.6, h = 5.0 * (1 - abs(x) / 13.4) - .35, yy = A() * h; if (h > .3 && abs(x) > 1.6) hoja(m, A() < .55 ? 'sillar' : A() < .6 ? 'mandorla' : 'sillar2', x, y0 + yy, z(0), .3 + A() * .5, .1 + A() * .08); }
  // costa y monte
  p('encalado', [[-10.6, .75], [-6.0, .55], [-4.6, .7], [-5.6, 2.7], [-9.6, 1.35]], 1); p('madera', [[-10.9, .5], [-8.6, .5], [-9.6, 1.35]], 2); p('cornisa', [[-10.2, .5], [-8.0, .5], [-8.8, 1.05]], 3); t('cornisa', [[-12.4, .28], [-11, .5], [-9.4, .3], [-7.6, .5], [-5.2, .34], [-3.4, .5]], .09, 4); t('esmalte', [[-9, .55], [-7.4, .4], [-5.6, .6], [-4.6, .5]], .12, 3);
  // carabelas de velas azules
  for (const [x, k] of [[-7.3, .8], [-5.7, 1]]) { p('madera', [[x - .9 * k, .55], [x + .7 * k, .55], [x + 1.0 * k, 1.05], [x - 1.1 * k, .9]], 5); t('madera', [[x - .3 * k, .9], [x + .1 * k, .9 + 1.7 * k]], .07, 5); t('madera', [[x + .4 * k, .9], [x + .75 * k, .9 + 1.5 * k]], .06, 5); p('esmalte', [[x - 1.25 * k, 1.15], [x - .1 * k, 1.35], [x + .2 * k, .9 + 1.55 * k], [x - .5 * k, 1.9 * k + .3]], 6); p('encalado', [[x - .9 * k, 1.25], [x - .5 * k, 1.32], [x - .2 * k, 2.0 * k + .3], [x - .45 * k, 1.9 * k + .25]], 7); p('esmalte', [[x + .1 * k, 1.3], [x + .7 * k, 1.35], [x + .85 * k, .9 + 1.4 * k], [x + .3 * k, .9 + 1.3 * k]], 6); }
  // fraile de pie e indígena arrodillado
  p('madera', [[-2.4, .4], [-1.55, .4], [-1.6, 2.5], [-1.95, 3.05], [-2.35, 2.7], [-2.75, 1.9]], 5); o('sillar', -2.05, 3.2, .2, .25, 7); o('madera', -2.0, 3.33, .25, .18, 6); t('madera', [[-2.4, 2.4], [-3.1, 1.95]], .26, 6); o('sillar', -3.15, 1.93, .1, .08, 8, 8); t('sillar', [[-1.75, 2.4], [-1.8, .5]], .05, 7);
  p('encalado', [[-3.95, .45], [-3.0, .45], [-3.15, 1.0], [-3.45, 1.25], [-3.4, 2.1], [-3.9, 2.2], [-4.2, 1.4]], 5); p('esmalte', [[-4.15, 1.3], [-3.7, 1.0], [-3.55, 2.1], [-3.9, 2.2]], 6); o('madera', -3.65, 2.42, .21, .24, 6); t('sillar2', [[-3.5, 1.8], [-3.1, 1.75]], .12, 7); t('cornisa', [[-4.6, .5], [-4.5, 2.4]], .06, 5);
  // Cristo Pantocrátor
  o('esmalte', 0, 2.45, 1.34, 2.3, 5, 32); o('sillar2', 0, 2.45, 1.24, 2.2, 6, 32); o('mandorla', 0, 2.45, 1.08, 2.04, 7, 32); p('encalado', [[-.55, .5], [.55, .5], [.8, 1.3], [.62, 2.9], [.36, 3.35], [-.36, 3.35], [-.62, 2.9], [-.8, 1.3]], 8); p('esmalte', [[-.5, .5], [.5, .5], [.62, 1.2], [-.62, 1.2]], 9); p('madera', [[-.82, 1.35], [-.3, 1.0], [.4, 1.05], [.85, 1.5], [.8, 2.2], [.1, 1.85], [-.55, 2.2]], 9); p('esmalte', [[-.6, 2.25], [-.12, 1.95], [.05, 3.3], [-.4, 3.32]], 10); for (const x of [-.3, .02, .34]) t('esmalte', [[x, 2.2], [x * .7, 3.2]], .05, 10); for (const k of [-.45, 0, .45]) t('encalado', [[k, .55], [k * 1.2, 1.15]], .05, 10);
  p('encalado', [[.42, 2.25], [.98, 2.35], [.95, 2.95], [.4, 2.85]], 11); t('cornisa', [[.69, 2.3], [.68, 2.9]], .03, 12); t('sillar', [[-.7, 2.5], [-.42, 2.75], [-.42, 3.05]], .13, 12); o('encalado', 0, 3.86, .5, .5, 9, 20); o('mandorla', 0, 3.86, .41, .41, 10, 20); o('madera', 0, 3.74, .28, .38, 11, 14); o('sillar', 0, 3.8, .17, .25, 12, 12); p('madera', [[-.15, 3.7], [.15, 3.7], [.08, 3.42], [-.08, 3.42]], 13); for (const s of [-1, 1]) o('sillar', s * .3, .42, .16, .09, 11, 8);
  // bautizo: fraile, pila, catecúmeno y obispo; cruz arriba
  p('madera', [[1.6, .4], [2.3, .4], [2.35, 2.3], [2.0, 2.65], [1.6, 2.3]], 5); p('esmalte', [[1.62, .4], [1.95, .4], [1.9, 1.4], [1.7, 1.5]], 6); o('sillar', 2.0, 2.85, .19, .24, 6); t('madera', [[2.2, 2.2], [2.75, 1.95]], .2, 6);
  p('cornisa', [[2.4, .4], [3.6, .4], [3.4, .8], [3.95, 1.5], [2.3, 1.5], [2.65, .8]], 5); o('sillar2', 3.1, 1.5, .85, .17, 7, 14); p('cantera', [[2.85, 1.5], [3.4, 1.5], [3.35, 2.0], [2.95, 2.05]], 8); o('madera', 3.1, 2.22, .19, .22, 8);
  p('sillar2', [[3.8, .4], [4.75, .4], [4.6, 2.0], [4.25, 2.35], [3.85, 2.0]], 5); p('encalado', [[4.2, .9], [4.75, .7], [4.65, 1.7], [4.3, 1.9]], 6); o('sillar', 4.2, 2.5, .18, .22, 7); p('encalado', [[4.0, 2.6], [4.4, 2.6], [4.36, 2.85], [4.2, 3.05], [4.03, 2.85]], 7); t('mandorla', [[4.85, .45], [4.8, 2.6]], .05, 6); t('cornisa', [[2.5, 2.6], [2.95, 3.5]], .08, 5); t('cornisa', [[2.35, 3.3], [3.05, 2.95]], .08, 6);
  // vela azul y caserío del puerto
  p('cornisa', [[6.2, .45], [8.3, .45], [8.0, .75], [6.0, .75]], 4); p('esmalte', [[6.6, .8], [7.6, .8], [7.1, 2.3]], 5); p('encalado', [[7.6, .8], [8.1, .8], [7.3, 2.0]], 5); t('madera', [[5.4, .5], [6.5, 1.5]], .08, 5); for (const [x, w, h, c] of [[9.2, .5, .7, 'encalado'], [9.8, .4, .9, 'cantera'], [10.3, .5, .55, 'esmalte'], [10.9, .45, .42, 'encalado']]) { p(c, [[x, .3], [x + w, .3], [x + w, .3 + h], [x, .3 + h]], 5); p('madera', [[x + w * .3, .3], [x + w * .7, .3], [x + w * .7, .3 + h * .5], [x + w * .3, .3 + h * .5]], 6); }
}
/** Farol negro de cuatro linternas con roleos (fotos 02 y 03). */
function farol(m, x, y, z) {
  const H = 'hierro'; m.torno(H, x, y, z, [[.27, -.1], [.27, .12], [.17, .32], [.13, .95], [.17, 1.02], [.08, 1.12], [.06, 3.55], [.12, 3.65], [.05, 3.78], [.05, 4.1]], 8, 40);
  const lin = (X, Y, Z) => { m.torno(H, X, Y, Z, [[.03, -.22], [.07, -.06], [.13, .02]], 6, 40); m.torno('encalado', X, Y + .02, Z, [[.12, 0], [.2, .42]], 6, 20); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + .5; m.barra(H, [X + sin(a) * .125, Y + .02, Z + cos(a) * .125], [X + sin(a) * .205, Y + .44, Z + cos(a) * .205], .014, 3); } m.torno(H, X, Y + .43, Z, [[.235, 0], [.2, .07], [.07, .17], [.05, .25], [.001, .33]], 6, 40); };
  lin(x, y + 4.3, z); for (let i = 0; i < 3; i++) m.en({ x, y: y + 3.6, z, ry: i * 2 * PI / 3 }, () => { const P = [[.05, .05], [.25, -.12], [.48, -.08], [.55, .1], [.55, .22]]; for (let k = 0; k < 4; k++) m.barra(H, [0, P[k][1], P[k][0]], [0, P[k + 1][1], P[k + 1][0]], .025, 4); const g = new THREE.TorusGeometry(.12, .02, 3, 9); g.rotateY(PI / 2); g.translate(0, .06, .25); m.add(g, H, 90); lin(0, .42, .55); });
}
/** Banqueta de la calle Carranza: losa, guarnición, piezas de otro tono, bolardos negros y dos faroles. */
function banqueta(m) {
  const a = 21.2, z0 = 24.6, z1 = 27.5, y = .12; m.caja('sillar2', 0, -HUNDE, (z0 + z1) / 2, 2 * a, HUNDE + y, z1 - z0); m.caja('encalado', 0, -HUNDE, z1 + .06, 2 * a, HUNDE + y + .005, .16);
  const A = azar(3), n = 36; for (let i = 0; i < n; i++) for (const k of [0, 1]) if (A() < .5) { const g = new THREE.PlaneGeometry(2 * a / n - .05, .78); g.rotateX(-PI / 2); g.translate(-a + (i + .5) * 2 * a / n, y + .018, 26.3 + k * .82); m.add(g, 'sillar'); }
  for (let i = 0; i < 14; i++) { const x = -19.5 + i * 3; if (abs(x) < 2 || abs(abs(x) - 7.6) < .5) continue; m.torno('hierro', x, y - .05, 27.2, [[.11, 0], [.11, .1], [.07, .16], [.065, .72], [.1, .76], [.1, .83], [.001, .95]], 6, 40); }
  for (const s of [-1, 1]) farol(m, s * 7.6, y, 27.0);
}
// ---------- naves, crucero y cúpula ----------
/** Ventana de arco con celosía blanca sobre un muro cuyo paño exterior está en z. */
function celosia(m, L, x, y, z, w, h) { const R = w / 2; m.add(new THREE.ShapeGeometry(new THREE.Shape(arco(x, y, w, h).getPoints(L ? 8 : 4))).translate(0, 0, z + .05), 'vidrio'); if (L) { m.caja('encalado', x, y - .14, z + .06, w + .24, .14, .2); rosca(m, 'encalado', x, y + h - R, R, R + .1, z - .02, .14, 6); for (const s of [-1, 1]) m.caja('encalado', x + s * (R + .05), y, z + .05, .1, h - R, .14); }
  if (!L) { hoja(m, 'encalado', x, y, z + .1, .09, h - .02); for (const k of [.3, .62]) hoja(m, 'encalado', x, y + h * k, z + .09, w * .96, .08); return; }
  const f = Math.round(h / .55); for (let i = 1; i < f; i++) hoja(m, 'encalado', x, y + i * h / f - .03, z + .1, i === f - 1 ? w * .8 : w, .06); hoja(m, 'encalado', x, y, z + .105, .06, h - .02); for (const s of [-1, 1]) hoja(m, 'encalado', x + s * w * .27, y, z + .1, .04, h - R * .35); }
function naves(m, L) {
  const T = 'encalado', zf = 19.4, boveda = (x0, x1, y, f, z0, z1) => { const n = L ? 14 : 8, P = [[x0, y - .5]]; for (let i = 0; i <= n; i++) { const u = i / n; P.push([x0 + (x1 - x0) * u, y + f * (1 - (2 * u - 1) ** 2)]); } P.push([x1, y - .5]); P.reverse(); const s = new THREE.Shape(P.map(p => V2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); m.add(g, 'encalado', 30); };
  // nave central y presbiterio
  m.caja(T, 0, 0, -2.9, 18, 17.45, 45.2); boveda(-9.1, 9.1, 17.5, 1.05, -25.5, 19.6); for (const s of [-1, 1]) m.caja('cornisa', s * 9.05, 17.3, -3, .4, .2, 45.1);
  // crucero
  m.caja(T, 0, 0, -9, 34, 17.45, 15.4); m.en({ ry: PI / 2 }, () => { const g = m; const z0 = -17.1, n = L ? 14 : 8, P = [[9 - 7.8, 17]]; for (let i = 0; i <= n; i++) { const u = i / n; P.push([1.2 + 15.6 * u, 17.5 + 1.05 * (1 - (2 * u - 1) ** 2)]); } P.push([16.8, 17]); P.reverse(); const e = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => V2(...p))), { depth: 34.2, bevelEnabled: false }); e.translate(0, 0, z0); g.add(e, T, 30); });
  for (const s of [-1, 1]) m.en({ x: s * 17, z: -9, ry: s * PI / 2 }, () => { for (const [dx, h] of [[-.95, 2.7], [0, 3.4], [.95, 2.7]]) celosia(m, L, dx, 12.75, 0, .66, h); if (L) { m.caja(T, 0, 16.4, .08, 1.2, .16, .2); m.caja(T, 0, 12.35, .1, 3.2, .16, .26); } for (const q of [-7.2, 7.2]) m.caja(T, q, 11, .06, .8, 6.3, .2); m.caja('cornisa', 0, 17.3, .1, 15.7, .2, .36); });
  // ventanas altas de la nave
  for (const s of [-1, 1]) m.en({ x: s * 9, ry: s * PI / 2 }, () => { for (const z of [15.4, 10.6, 5.8]) celosia(m, L, -s * z, 12.6, 0, 1.0, 3.0); });
  // naves laterales y anexos
  for (const s of [-1, 1]) { m.caja(T, s * 14.5, 0, 9.0, 11.2, 9.0, 20.6); m.caja(T, s * 13.8, 0, -17.2, 13.6, 11.1, 16.4 - .4); m.caja(T, s * 14.9, 0, -5, 11.9, 11.1, 8.4 + .2); m.caja(T, s * 14.9, 11.1, -13.2, 12.2, .22, 24.8);
    for (const [z, an] of [[16.6, 5.0], [10.1, 5.0], [3.4, 5.4]]) { m.caja(T, s * 18.6, 0, z, 4.8, 10.1, an); m.caja(T, s * 18.6, 10.1, z, 5.0, .18, an + .2); m.en({ x: s * 21.0, z, ry: s * PI / 2 }, () => { ventana(m, L, 0, 6.6, 1.3, 1.5); ventana(m, L, 0, 2.2, 1.3, 1.7); }); }
    m.en({ x: s * 20.1, ry: s * PI / 2 }, () => { for (const z of [13.35, 6.85]) { ventana(m, L, -s * z, 5.6, 1.2, 2.3); } });
    m.en({ x: s * 20.85, ry: s * PI / 2 }, () => { for (const z of [-4, -11, -18]) ventana(m, L, -s * z, 6.4, 1.6, 2.0); for (const z of [-8, -15, -22]) ventana(m, L, -s * z, 2.0, 1.4, 1.8); });
  }
  m.caja(T, 0, 0, -25.3, 41.7, 8.5, .5); m.en({ z: -25.55, ry: PI }, () => { for (const x of [-13, -4.5, 4.5, 13]) celosia(m, L, x, 3.6, 0, 1.2, 3.2); }); m.caja(T, 0, 0, -24.8, 16, 14, 1.4);
}
function ventana(m, L, x, y, w, h) { if (L) { hoja(m, 'encalado', x, y - .02, .08, w + .3, h + .14); m.caja('encalado', x, y - .14, .08, w + .34, .12, .22); hoja(m, 'vidrio', x, y, .12, w, h); hoja(m, 'encalado', x, y, .15, .07, h); return hoja(m, 'encalado', x, y + h * .5, .15, w, .06); } if (!L) { hoja(m, 'encalado', x, y - .12, .09, w + .26, h + .24); hoja(m, 'vidrio', x, y, .13, w, h); return hoja(m, 'encalado', x, y, .17, .09, h); } m.caja('vidrio', x, y, 0, w, h, .1); for (const [a, b, c, d] of [[0, -.12, w + .3, .12], [0, h, w + .24, .12], [-w / 2 - .06, 0, .12, h], [w / 2 + .06, 0, .12, h], [0, 0, .06, h]]) m.caja('encalado', x + a, y + b, .06, c, d, .18); if (L) m.caja('encalado', x, y + h * .5, .06, w, .05, .1); }
function cupula(m, L) {
  m.en({ z: -9 }, () => {
    const oct = (p, r0, r1, y, h) => { const g = new THREE.CylinderGeometry(r1, r0, h, 8, 1); g.rotateY(PI / 8); g.translate(0, y + h / 2, 0); m.add(g, p, 10); }, C = cos(PI / 8);
    oct('cantera', 6.7, 6.7, 17, 1.9); oct('sillar', 6.35, 6.35, 18.8, 5.2); oct('cantera', 6.6, 6.6, 23.95, .5); oct('cantera', 6.55, 6.55, 24.4, .55); oct('cornisa', 6.85, 7.1, 24.9, .3); oct('cornisa', 7.25, 7.3, 25.2, .28);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4;
      m.en({ ry: a }, () => { const f = 6.35 * C; for (const s of [-1, 1]) { celosia(m, L, s * .66, 19.9, f, .82, 3.4); m.caja('cantera', s * 1.98, 18.8, f + .02, .72, 5.3, .22); if (L) m.caja('cantera', s * 1.98, 23.7, f + .05, .86, .3, .34); } if (L) m.caja('cantera', 0, 19.4, f + .04, 3.0, .25, .2);
        balaustrada(m, L, 0, 25.48, 6.6 * C, 3.6, 1.75, L ? .42 : .5, .28); for (const s of [-1, 1]) { m.caja('cantera', s * 2.12, 25.48, 6.6 * C, .55, 2.25, .5); if (L) m.caja('cornisa', s * 2.12, 27.73, 6.6 * C, .68, .16, .62); } }); }
    m.cil('cupula', 0, 25.4, 0, 6.0, 6.0, 1.2, L ? 40 : 24); const P = elipse(5.92, 7.95, 1.75, L ? 14 : 8); m.torno('cupula', 0, 26.5, 0, P, L ? 40 : 24, 40); for (let i = 0; i < 8; i++) costilla(m, 'cantera', P, i * PI / 4 + PI / 8, .13, 0, 26.5, 0, L ? 11 : 7);
    // linternilla
    m.cil('cantera', 0, 33.7, 0, 2.0, 1.85, .45, 16); oct('cantera', 1.55, 1.5, 34.1, 2.6); for (let i = 0; i < 8; i++) { m.en({ ry: i * PI / 4 }, () => celosia(m, 0, 0, 34.4, 1.52 * C, .55, 1.95)); m.en({ ry: i * PI / 4 + PI / 8 }, () => m.caja('cantera', 0, 34.1, 1.52, .26, 2.6, .26)); }
    m.cil('cantera', 0, 36.65, 0, 1.65, 1.8, .22, 16); m.cil('cornisa', 0, 36.87, 0, 1.98, 2.02, .2, 16); const Q = elipse(1.55, 1.75, .2, L ? 8 : 5); m.torno('cupula', 0, 37.05, 0, Q, L ? 24 : 12, 40); for (let i = 0; i < 8; i++) costilla(m, 'cantera', Q, i * PI / 4 + PI / 8, .06, 0, 37.05, 0, L ? 6 : 4);
    m.cil('cantera', 0, 38.7, 0, .26, .18, .3, 8); m.add(new THREE.SphereGeometry(.34, 10, 8).translate(0, 39.2, 0), 'cantera', 60); cruz(m, 'cornisa', 0, 39.45, 0, 2.6, .12);
  });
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
export function construir(m, nivel) {
  const L = nivel ? 2 : 0;
  podar(m, () => m.en({ ry: -27.1 * PI / 180 }, () => { fachada(m, L); fronton(m, L); torre(m, L, -1); torre(m, L, 1); naves(m, L); cupula(m, L); if (L) { conSuelo(m, (x, z) => -.0124 * x - .00565 * z - .095, () => banqueta(m)); if (HUNDE) m.caja('sillar', 0, -HUNDE, 0, 42.3, HUNDE, 51); } }));
}
