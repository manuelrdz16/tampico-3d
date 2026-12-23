// Cinta de orilla: a partir de la malla de una tesela saca las aristas de ribera (las que usa un solo triángulo
// y no son corte de tesela) y tiende hacia el agua y hacia tierra una franja con la distancia exacta. MIT.
import * as THREE from 'three';
const DENTRO = 7, FUERA = 4;
export function cintaOrilla(geo, lado) {
  const P = geo.position, I = geo.index, nt = I.length / 3, m = new Map(), llave = (a) => Math.round(P[a * 3] * 20) * 1048576 + Math.round(P[a * 3 + 2] * 20);
  const K = new Map(), id = new Int32Array(P.length / 3); // vértices repetidos entre polígonos -> mismo número
  for (let i = 0; i < id.length; i++) { const k = llave(i); let v = K.get(k); if (v === undefined) { v = K.size; K.set(k, v); } id[i] = v; }
  const N = K.size + 1;
  for (let t = 0; t < nt; t++) for (let e = 0; e < 3; e++) { const a = I[t * 3 + e], b = I[t * 3 + (e + 1) % 3], c = I[t * 3 + (e + 2) % 3], ia = id[a], ib = id[b]; if (ia === ib) continue; const k = ia < ib ? ia * N + ib : ib * N + ia; if (m.has(k)) m.set(k, null); else m.set(k, [a, b, c]); }
  const pos = [], an = [], idx = [], b0 = 0.6, enCorte = (x0, x1) => (Math.abs(x0) < b0 && Math.abs(x1) < b0) || (Math.abs(x0 - lado) < b0 && Math.abs(x1 - lado) < b0) || (x0 < -b0 && x1 < -b0) || (x0 > lado + b0 && x1 > lado + b0);
  for (const v of m.values()) {
    if (!v) continue; const [a, b, c] = v; let ax = P[a * 3], az = P[a * 3 + 2], bx = P[b * 3], bz = P[b * 3 + 2];
    if (lado && (enCorte(ax, bx) || enCorte(az, bz))) continue;
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 0.3) continue;
    let nx = -dz / l, nz = dx / l; if ((P[c * 3] - ax) * nx + (P[c * 3 + 2] - az) * nz < 0) { nx = -nx; nz = -nz; }
    const o = pos.length / 3;
    for (const [x, z] of [[ax, az], [bx, bz]]) for (const w of [-FUERA, 0, DENTRO]) { pos.push(x + nx * w, w < 0 ? 0.03 : 0.02, z + nz * w); an.push(w); }
    const giro = nx * dz - nz * dx; for (const [p, q, r, s] of [[0, 1, 3, 4], [1, 2, 4, 5]]) giro > 0 ? idx.push(o + p, o + q, o + r, o + q, o + s, o + r) : idx.push(o + p, o + r, o + q, o + q, o + r, o + s);
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('ancho', new THREE.Float32BufferAttribute(an, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
