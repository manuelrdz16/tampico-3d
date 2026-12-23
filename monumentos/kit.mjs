// Herramientas para modelar monumentos según spec/LANDMARK_SPEC.md de México 3D.
// Unidades en metros, +X este, +Y arriba, -Z norte, base en y=0.
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Modelo {
  /** paneles: { nombre: { color:'#rrggbb', rugosidad, metal, emisivo? } } en orden estable entre niveles */
  constructor(paneles) { this.paneles = paneles; this.orden = Object.keys(paneles); this.geo = {}; this.pila = [new THREE.Matrix4()]; }
  /** Ejecuta fn con una transformación aplicada: {x,y,z,ry,rx,rz,s} */
  en(t, fn) {
    const m = new THREE.Matrix4().compose(V(t.x || 0, t.y || 0, t.z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(t.rx || 0, t.ry || 0, t.rz || 0, 'YXZ')),
      Array.isArray(t.s) ? V(...t.s) : V(t.s || 1, t.s || 1, t.s || 1));
    this.pila.push(this.pila.at(-1).clone().multiply(m)); fn(this); this.pila.pop(); return this;
  }
  /** Añade cualquier BufferGeometry de three. pliegue: ángulo en grados para suavizar normales. */
  add(geom, panel, pliegue = 32) {
    if (!this.orden.includes(panel)) throw new Error('Panel desconocido: ' + panel);
    let g = geom.index ? geom.toNonIndexed() : geom.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    const M = this.pila.at(-1); g.applyMatrix4(M);
    if (M.determinant() < 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) for (const c of ['X', 'Y', 'Z']) { const a = p['get' + c](i + 1), b = p['get' + c](i + 2); p['set' + c](i + 1, b); p['set' + c](i + 2, a); } }
    g = toCreasedNormals(g, pliegue * Math.PI / 180);
    (this.geo[panel] ||= []).push(g); return this;
  }
  /** Caja con base en y (no centrada en y). */
  caja(panel, x, y, z, ancho, alto, fondo, ry = 0) { const g = new THREE.BoxGeometry(ancho, alto, fondo); g.translate(0, alto / 2, 0); g.rotateY(ry); g.translate(x, y, z); return this.add(g, panel); }
  /** Cilindro o cono con base en y. */
  cil(panel, x, y, z, rAbajo, rArriba, alto, lados = 16) { const g = new THREE.CylinderGeometry(rArriba, rAbajo, alto, lados); g.translate(x, y + alto / 2, z); return this.add(g, panel); }
  /** Revolución de un perfil [[radio, y], ...] de abajo hacia arriba. */
  torno(panel, x, y, z, perfil, lados = 24, pliegue = 32) { const g = new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(p[0], p[1])), lados); g.translate(x, y, z); return this.add(g, panel, pliegue); }
  /** Prisma vertical desde una huella [[x,z],...] con huecos opcionales. */
  prisma(panel, huella, y, alto, huecos = []) { const f = p => new THREE.Vector2(p[0], -p[1]); const s = new THREE.Shape(huella.map(f)); huecos.forEach(h => s.holes.push(new THREE.Path(h.map(f)))); const g = new THREE.ExtrudeGeometry(s, { depth: alto, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return this.add(g, panel); }
  /** Muro en el plano XY local (base en y=0, espesor hacia -Z) con forma y huecos dados en [x,y]. Combínalo con en(). */
  placa(panel, contorno, espesor, huecos = [], curvas = 8) { const s = contorno instanceof THREE.Shape ? contorno : new THREE.Shape(contorno.map(p => new THREE.Vector2(...p))); huecos.forEach(h => s.holes.push(h instanceof THREE.Path ? h : new THREE.Path(h.map(p => new THREE.Vector2(...p))))); const g = new THREE.ExtrudeGeometry(s, { depth: espesor, bevelEnabled: false, curveSegments: curvas }); g.translate(0, 0, -espesor); return this.add(g, panel); }
  /** Barra redonda entre dos puntos. */
  barra(panel, a, b, r, lados = 6, r2 = r) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); if (L < 1e-6) return this; const g = new THREE.CylinderGeometry(r2, r, L, lados, 1); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(...a); return this.add(g, panel); }
  /** Techo a cuatro aguas (o dos si cumbrera = largo) sobre un rectángulo centrado. */
  techo(panel, x, y, z, ancho, fondo, alto, cumbrera = Math.max(0, ancho - fondo)) { const a = ancho / 2, f = fondo / 2, c = cumbrera / 2, P = [[-a, 0, f], [a, 0, f], [a, 0, -f], [-a, 0, -f], [-c, alto, 0], [c, alto, 0]], T = [[0, 1, 5], [0, 5, 4], [2, 3, 4], [2, 4, 5], [1, 2, 5], [3, 0, 4], [0, 3, 2], [0, 2, 1]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flat().flatMap(i => P[i]), 3)); g.translate(x, y, z); return this.add(g, panel, 1); }
  /** Repite fn(i, u) n veces, u en [0,1]. */
  rep(n, fn) { for (let i = 0; i < n; i++) fn(i, n > 1 ? i / (n - 1) : .5); return this; }
  /** Geometría unida por panel: { panel: BufferGeometry indexada } */
  unir() {
    const out = {};
    for (const p of this.orden) { const L = this.geo[p]; if (!L) continue; const n = L.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
      for (const g of L) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out[p] = mergeVertices(g, 1e-3); }
    return out;
  }
}

/** Arco de medio punto (o rebajado) como hueco para placa(): centro x, base y, ancho, altura total. */
export function arco(x, y, ancho, alto, rebaje = 1) { const r = ancho / 2, h = Math.max(0, alto - r * rebaje), p = new THREE.Path(); p.moveTo(x - r, y); p.lineTo(x - r, y + h); p.absellipse(x, y + h, r, r * rebaje, Math.PI, 0, true); p.lineTo(x + r, y); p.lineTo(x - r, y); return p; }
/** Rectángulo como hueco para placa(). */
export function vano(x, y, ancho, alto) { const p = new THREE.Path(); p.moveTo(x - ancho / 2, y); p.lineTo(x - ancho / 2, y + alto); p.lineTo(x + ancho / 2, y + alto); p.lineTo(x + ancho / 2, y); p.lineTo(x - ancho / 2, y); return p; }
