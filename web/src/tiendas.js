// Tiendas reconocibles: plazas y supermercados con la planta de su huella, y cadenas con un modelo que se repite. Los puntos salen de datos/tiendas.json (pipeline/tiendas).
// Cada huella que un modelo sustituye se quita de los edificios genéricos en el obrero. Las cadenas se arman por celdas: una sola malla por celda, sin importar cuántas tiendas o de cuál cadena sean.
import * as THREE from 'three';
import { json, hay } from './datos.js';
import { aLocal } from './marco.js';
import { OJO, FRENTE, CIELO } from './cielo.js';
import { Obra, chica, grande, patio, cajones, carritos, pares, dentro, esquinas, azar, alturas, lados, pisoAzotea, CADENAS } from './tiendas/forma.js';
import { material, rotulos, suelo } from './tiendas/material.js';
const CEL = 400, G = Math.PI / 180, triangula = p => THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []);
/** Distancias en metros: cerca (detalle de cadenas), grande (detalle de plazas), lejos (cadenas simples), autos y su tope */
const NIVEL = { alta: { cerca: 420, grande: 1000, lejos: 6000, autos: 700, tope: 900 }, media: { cerca: 230, grande: 620, lejos: 3800, autos: 460, tope: 500 }, ligera: { cerca: 130, grande: 300, lejos: 2200, autos: 150, tope: 90 } };
const bola = new THREE.Sphere(), v3 = new THREE.Vector3();
const PINTURAS = [0xf2f2ef, 0xf2f2ef, 0xd9dbdc, 0xb4b8bb, 0x8c9296, 0x33373b, 0x1d2023, 0x8e1f22, 0x24477a, 0x6b2a24, 0xc9bfa8];

export class Tiendas {
  constructor({ relieve, edificios, calidad }) {
    Object.assign(this, { relieve, edificios, calidad, l: [], fuentes: [], celdas: new Map(), visible: true, alCambiar: () => { } }); this.grupo = new THREE.Group(); this.grupo.name = 'tiendas'; this.piso = new THREE.Group(); this.y = (x, z) => Math.max(0, relieve.altura(x, z));
    this.listo = hay('tiendas.json') ? this.cargar() : Promise.resolve(); edificios.antes = this.listo.then(() => this.fuera ?? []); relieve.oyentes.push(() => this.rehacer());
  }
  async cargar() {
    const d = await json('tiendas.json'); if (!d) return; this.fuentes = d.fuentes; const fuera = []; const R = rotulos(); this.rotulos = R.R; this.mat = material(this.edificios.u, R.t); this.matPiso = suelo();
    for (const [i, t] of d.t.entries()) {
      const e = { ...t, i, nombre: t.n ?? CADENAS[t.c].n, fuente: d.fuentes[t.fu], version: d.version }; fuera.push(...t.q, ...(t.est?.q ?? []));
      if (t.p) { e.p = pares(t.p); if (t.p2) e.p2 = pares(t.p2); e.por = t.por.map(([c, x, z]) => [c, x * .1, z * .1]); if (t.partes) this.partir(e, t.partes); const xs = e.p.map(q => q[0]), zs = e.p.map(q => q[1]); e.x = (Math.min(...xs) + Math.max(...xs)) / 2; e.z = (Math.min(...zs) + Math.max(...zs)) / 2; e.r = Math.max(...[...e.p, ...(e.p2 ?? [])].map(q => Math.hypot(q[0] - e.x, q[1] - e.z))); e.cont = e.p; if (t.est) e.lote = t.est.p.map(q => q.map(r => pares(r))); e.g = this.nodo(e.x, e.z); }
      else { for (const k of ['x', 'z', 'w', 'd']) e[k] = t[k] * .1; e.r = Math.hypot(e.w, e.d); e.cont = esquinas(e.x, e.z, e.w, e.d, e.a); const k = `${Math.floor(e.x / CEL)},${Math.floor(e.z / CEL)}`; let c = this.celdas.get(k); if (!c) { const [a, b] = k.split(',').map(Number); this.celdas.set(k, c = { x: a * CEL, z: b * CEL, l: [], g: this.nodo((a + .5) * CEL, (b + .5) * CEL) }); } c.l.push(e); }
      this.l.push(e);
    }
    this.fuera = fuera; this.grandes = this.l.filter(e => e.p); this.autos = this.crearAutos(); this.grupo.add(this.autos); this.cont = 0; this.alCambiar();
  }
  /** Altama va en volúmenes: el centro comercial, Liverpool en la esquina de Berlín y el extremo oriente */
  partir(e, l) {
    const V = [['altama', 0, []], ['liverpool', 2.2, []], ['sears', -1, []]], F = [Math.sin(e.a * G), -Math.cos(e.a * G)]; e.partes = l.map(([i, p]) => { const q = { p: pares(p), c: V[i][0], h: e.h + V[i][1], por: [] }, A = q.p.reduce((s, r, k) => { const t = q.p[(k + 1) % q.p.length]; return s + r[0] * t[1] - t[0] * r[1]; }, 0); q.area = Math.abs(A / 2); if (q.area < 900) return q;
      const L = lados(q.p, e.a), f = L.filter(s => (i === 2 ? s.nx > .8 : s.nx * F[0] + s.nz * F[1] > .8)).sort((a, b) => (i === 2 ? b.a[0] - a.a[0] + (b.L - a.L) : (b.a[0] + b.b[0]) * .5 * F[0] + (b.a[1] + b.b[1]) * .5 * F[1] - (a.a[0] + a.b[0]) * .5 * F[0] - (a.a[1] + a.b[1]) * .5 * F[1]))[0]; if (f && i === 2) q.por.push([q.c, (f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2, i ? 1.1 : 1.5]); if (i === 2) q.a = f?.az ?? e.a; if (i === 1) { const w = L.filter(s => s.nx < -.8).sort((a, b) => b.L - a.L)[0]; if (w) q.lado = w; } return q; });
  }
  nodo(x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); g.updateMatrixWorld(true); g.matrixAutoUpdate = false; this.grupo.add(g); return { g, x, z, n: [null, null], piso: null }; }
  malla(o, g, n) { const f = o.fin(), b = new THREE.BufferGeometry(), at = (a, k, s) => new THREE.BufferAttribute(a, k, s); b.setAttribute('position', at(f.pos, 3)); b.setAttribute('normal', at(f.nor, 4, true)); b.setAttribute('tono', at(f.col, 4)); b.setAttribute('medida', at(f.uv, 2)); b.setAttribute('alto', at(f.alto, 1)); b.setIndex(at(f.idx, 1)); b.computeBoundingSphere(); b.computeBoundingBox(); const m = new THREE.Mesh(b, this.mat); m.castShadow = m.receiveShadow = true; m.matrixWorld.copy(g.g.matrixWorld); m.matrixAutoUpdate = false; m.visible = false; m.userData.tri = f.tri; g.g.add(m); g.n[n] = m; return m; }
  frente(e) { const [a, b] = e.cont, y = this.y; return (y(a[0], a[1]) + y(b[0], b[1]) + y(e.x, e.z)) / 3 + .07; }
  armar(q, n) { // n: 1 detalle, 0 simple
    const g = q.g, o = new Obra(g.x, g.z, this.rotulos); if (q.p) { grande(o, q, this.y, triangula, n === 1); if (n && q.est) patio(o, q, this.y); } else for (const e of q.l) chica(o, e, e.y0 = this.frente(e), n === 1); const m = this.malla(o, g, n); if (n === 1 && !g.piso) this.pavimentar(q); return m;
  }
  /** Asfalto y cajones: se dibujan junto con las calles, antes que ellas en los estacionamientos grandes */
  pavimentar(q) {
    const g = q.g, P = [], S = [], I = [], v = (x, z, a, b, k) => { P.push(x - g.x, this.y(x, z) + .1, z - g.z); S.push(a, b, k); return P.length / 3 - 1; }, tira = (x, z, az, n, fondo, k) => { const c = Math.cos(az * G), s = Math.sin(az * G), w = k === 2 ? 1.1 : n * 2.6, m = Math.max(1, Math.ceil(n / 4)); for (let i = 0; i < m; i++) { const f = [i / m, (i + 1) / m].flatMap(t => [0, 1].map(h => { const u = (t - .5) * w, d = (.5 - h) * fondo; return v(x + c * u + s * d, z + s * u - c * d, t * (k === 2 ? 1.1 : n), h * 5, k); })); I.push(f[0], f[1], f[2], f[2], f[1], f[3]); } };
    if (q.p) { if (!q.est) return; for (const f of q.est.f) { tira(f[0] * .1, f[1] * .1, f[2] * .1, f[3], 5, 1); } for (const [x, z, a] of this.islas(q)) tira(x, z, a, 1, 5, 2);
      for (const r of q.lote) { const [ext, ...hu] = r.map(c => c.map(([x, z]) => new THREE.Vector2(x, z))), T = THREE.ShapeUtils.triangulateShape(ext, hu), V = [ext, ...hu].flat().map(p => [p.x, p.y]), ind = new Map(), id = p => { const k = p[0].toFixed(2) + ',' + p[1].toFixed(2); let i = ind.get(k); if (i === undefined) ind.set(k, i = v(p[0], p[1], 0, 0, 0)); return i; }, cola = T.map(t => t.map(i => V[i])); // se parte cada lado de más de 18 m para que siga al relieve
        while (cola.length) { const [a, b, c] = cola.pop(), L = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])), m = L.indexOf(Math.max(...L)); if (L[m] > 18 && ind.size < 9000) { const t = [a, b, c], p = t[m], q = t[(m + 1) % 3], r = t[(m + 2) % 3], h = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; cola.push([p, h, r], [h, q, r]); } else I.push(id(a), id(b), id(c)); } } }
    else for (const e of q.l) { const s = Math.sin(e.a * G), c = Math.cos(e.a * G); if (e.caj) tira(e.x + s * 3.6, e.z - c * 3.6, e.a, e.caj, 4.6, 1); if (e.c === 'gasolinera') { const w = e.w / 2 + 4, d = e.d + 4, p = [[-w, 4], [w, 4], [w, -d], [-w, -d]].map(([u, f]) => v(e.x - c * u + s * f, e.z - s * u - c * f, 0, 0, 0)); I.push(p[0], p[1], p[2], p[0], p[2], p[3]); } }
    if (!I.length) { g.piso = true; return; } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('piso', new THREE.Float32BufferAttribute(S, 3)); b.setIndex(P.length < 196600 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); const m = g.piso = new THREE.Mesh(b, this.matPiso); m.renderOrder = q.p ? -1 : 1; m.matrixWorld.copy(g.g.matrixWorld); m.matrixAutoUpdate = false; m.visible = false; this.piso.add(m);
  }
  islas(q) { if (q.cam) return q.cam; const l = []; for (const f of q.est.f) { if (f[3] < 5) continue; const c = Math.cos(f[2] * .1 * G), s = Math.sin(f[2] * .1 * G); for (const k of [-1, 1]) l.push([f[0] * .1 + c * k * (f[3] * 1.3 + .55), f[1] * .1 + s * k * (f[3] * 1.3 + .55), f[2] * .1]); } return q.cam = l; }
  soltar(g) { for (const [i, m] of g.n.entries()) if (m) { g.g.remove(m); m.geometry.dispose(); g.n[i] = null; } if (g.piso?.isMesh) { this.piso.remove(g.piso); g.piso.geometry.dispose(); } g.piso = null; }
  rehacer() { for (const q of [...(this.grandes ?? []), ...this.celdas.values()]) this.soltar(q.g); this.clave = null; this.alCambiar(); }
  /** Antes de cada cuadro. Arma lo que falta con un presupuesto de tiempo y enciende el nivel que toca. */
  actualizar(nivel, vista) {
    if (!this.grandes) return false; const N = NIVEL[nivel] ?? NIVEL.media, si = this.grupo.visible = this.piso.visible = this.visible; if (!si) return false; const t0 = performance.now(); let cambio = false, falta = false; const ox = OJO.x, oz = OJO.z, oy = OJO.y;
    const pon = (q, d, cerca, lejos) => { const g = q.g; let n = d < cerca ? 1 : d < lejos ? 0 : -1; if (n >= 0 && !g.n[n]) { if (performance.now() - t0 < 7) this.armar(q, n); else { falta = true; if (g.n[1 - n]) n = 1 - n; else n = -1; } } for (const i of [0, 1]) { const m = g.n[i]; if (m && m.visible !== (i === n)) { m.visible = i === n; cambio = true; } } if (g.piso?.isMesh) g.piso.visible = d < cerca * 1.6; };
    for (const e of this.grandes) pon(e, Math.max(0, Math.hypot(e.x - ox, e.z - oz, oy) - e.r), N.grande, 15000); for (const c of this.celdas.values()) pon(c, Math.hypot(Math.max(c.x - ox, 0, ox - c.x - CEL), Math.max(c.z - oz, 0, oz - c.z - CEL), oy), N.cerca, N.lejos);
    const k = `${nivel}/${Math.round(ox / 25)}/${Math.round(oz / 25)}/${Math.round(oy / 40)}/${Math.round(Math.atan2(FRENTE.x, FRENTE.z) * 6)}`; if (k !== this.clave) { this.clave = k; this.estacionar(N, vista); cambio = true; } if (falta) this.alCambiar(); return cambio;
  }
  // ---------- autos estacionados: cuáles cajones están ocupados y de qué color es dibujo
  ocupados(q) {
    if (q.car) return q.car; const l = []; if (q.p) { if (q.est) { const no = carritos(q); for (const [i, f] of q.est.f.entries()) for (const [x, z, a, k] of cajones(f)) { const h = azar(i * 1009 + k * 31 + (q.i + 1) * 7919); if (h > .52 || no.has(i * 1000 + k)) continue; l.push(x, z, a + (h < .12 ? 180 : 0), h, NaN); } } if (q.azo) { const y = pisoAzotea(q, this.y); for (const [i, f] of q.azo.entries()) for (const [x, z, a, k] of cajones(f)) { const h = azar(i * 701 + k * 37 + 5); if (h < .3) l.push(x, z, a, h, y); } } }
    else if (q.caj) for (let k = 0; k < q.caj; k++) { const h = azar(k * 331 + q.i * 7919); if (h > .42) continue; const u = (k - (q.caj - 1) / 2) * 2.6, s = Math.sin(q.a * G), c = Math.cos(q.a * G); l.push(q.x + c * u + s * 3.62, q.z + s * u - c * 3.62, q.a + 180, h, NaN); } return q.car = l;
  }
  estacionar(N, vista) { // solo los que caben en la vista, con holgura; si pasan del tope se ralean los de lejos
    const M = this.autos, m = new THREE.Matrix4(), c = new THREE.Color(), cand = []; if (OJO.y < N.autos) for (const q of this.l) { if (Math.hypot(q.x - OJO.x, q.z - OJO.z) > N.autos + q.r + 160) continue; const l = this.ocupados(q); for (let i = 0; i < l.length; i += 5) { const d = Math.hypot(l[i] - OJO.x, l[i + 1] - OJO.z, OJO.y); if (d < N.autos && (!vista || d < 60 || vista.intersectsSphere(bola.set(v3.set(l[i], this.y(l[i], l[i + 1]), l[i + 1]), 40)))) cand.push([d, l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4]]); } }
    if (cand.length > N.tope) { const c0 = q => q[0] < 80 ? q[0] : 80 + azar(q[4] * 7e6 | 0) * 300 + q[0] * .2; cand.sort((a, b) => c0(a) - c0(b)); cand.length = N.tope; } let n = 0; for (const [, x, z, a, h, y] of cand) { const s = Math.sin(a * G), k = Math.cos(a * G), dx = (azar(h * 1e6 | 0) - .5) * .3, y0 = Number.isNaN(y) ? this.y(x, z) + .1 : y, y1 = Number.isNaN(y) ? (this.y(x + s * 2, z - k * 2) - this.y(x - s * 2, z + k * 2)) / 4 : 0; m.set(-k, s * -y1, s, x + k * dx, 0, 1, y1, y0, -s, -k * -y1, -k, z + s * dx, 0, 0, 0, 1); M.setMatrixAt(n, m); M.setColorAt(n, c.set(PINTURAS[azar(h * 9e6 | 0) * PINTURAS.length | 0])); n++; }
    M.count = n; M.visible = n > 0; M.instanceMatrix.clearUpdateRanges(); M.instanceMatrix.addUpdateRange(0, n * 16); M.instanceMatrix.needsUpdate = true; if (M.instanceColor) { M.instanceColor.clearUpdateRanges(); M.instanceColor.addUpdateRange(0, n * 3); M.instanceColor.needsUpdate = true; }
  }
  crearAutos() { // auto sencillo: carrocería, cabina con vidrios oscuros y llantas
    const P = [], C = [], I = [], q = (a, b, c, d, k) => { const n = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) C.push(...k); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }, prisma = (x0, x1, y0, y1, z0, z1, x2, z2, z3, lado, techo, sin = '') => { const A = [[-x0, y0, z1], [x0, y0, z1], [x0, y0, z0], [-x0, y0, z0]], B = [[-x2, y1, z3], [x2, y1, z3], [x2, y1, z2], [-x2, y1, z2]]; void x1; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(A[i], A[j], B[j], B[i], lado); } if (!sin) q(B[0], B[1], B[2], B[3], techo); }, W = [1, 1, 1], N = [.028, .034, .04], L = [.015, .015, .016];
    prisma(.8, 0, .16, .42, -2, 2, .8, -2, 2, L, L, 'x'); prisma(.88, 0, .38, .74, -2.18, 2.18, .88, -2.16, 2.16, W, W, 'x'); prisma(.88, 0, .74, .95, -2.16, 2.16, .82, -2.08, 2.05, W, W); prisma(.79, 0, .95, 1.42, -1.75, .95, .62, -1.25, .3, N, W); for (const s of [-1, 1]) for (const z of [-1.35, 1.35]) { const x = s * .895; const v = [[x, .02, z + .3 * s], [x, .02, z - .3 * s], [x, .6, z - .3 * s], [x, .6, z + .3 * s]]; q(...v, L); } for (const [z, k] of [[2.19, [.95, .93, .8]], [-2.19, [.5, .03, .03]]]) for (const s of [-1, 1]) { const a = s * .62 - .16, b = s * .62 + .16; z > 0 ? q([a, .56, z], [b, .56, z], [b, .7, z], [a, .7, z], k) : q([b, .56, z], [a, .56, z], [a, .7, z], [b, .7, z], k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const h = g.toNonIndexed(); h.computeVertexNormals(); const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uNoche = CIELO.uNoche; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uNoche; void main() {').replace('#include <color_fragment>', '#include <color_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3( 1., .8, .55 ) * .1 * uNoche;'); }; m.customProgramCacheKey = () => 'autos-tienda';
    const M = new THREE.InstancedMesh(h, m, 900); M.count = 0; M.frustumCulled = false; M.castShadow = M.receiveShadow = true; M.matrixAutoUpdate = false; M.setColorAt(0, new THREE.Color()); return M;
  }
  // ---------- consultas
  /** Tienda que ocupa el punto local (x, z), o null */
  en(x, z) { for (const e of this.l) if (Math.hypot(e.x - x, e.z - z) < e.r + 1 && (dentro(e.cont, x, z) || (e.p2 && dentro(e.p2, x, z)))) return e; return null; }
  /** Tienda más cercana a un punto geográfico, a menos de max metros. Para rótulos y búsqueda. */
  cerca(lon, lat, max = 60) { const p = aLocal(lon, lat); let m = this.en(p.x, p.z), d = max; if (m) return m; for (const e of this.l) { const q = Math.hypot(e.x - p.x, e.z - p.z) - (e.p ? e.r * .7 : 0); if (q < d) { d = q; m = e; } } return m; }
  /** Qué hacer con un árbol del mapa satelital: null si estorba, o el punto donde queda */
  arbol(x, z) {
    if (!this.grandes) return [x, z]; for (const e of this.l) { const d = Math.hypot(e.x - x, e.z - z); if (d > e.r + (e.est ? 260 : 7)) continue; if (dentro(e.cont, x, z) || (e.p2 && dentro(e.p2, x, z))) return null; if (!e.p) { const s = Math.sin(e.a * G), c = Math.cos(e.a * G), u = -(x - e.x) * c - (z - e.z) * s, f = (x - e.x) * s - (z - e.z) * c; if (Math.abs(u) < e.w / 2 + .8 && f > -e.d - .8 && f < (e.caj ? 6.4 : 3)) return null; continue; }
      if (e.lote?.some(r => dentro(r[0], x, z) && !r.slice(1).some(h => dentro(h, x, z)))) { let m = null, md = 26; for (const c of this.islas(e)) { const q = Math.hypot(c[0] - x, c[1] - z); if (q < md && !c.u) { md = q; m = c; } } if (!m) return null; m.u = true; return [m[0], m[1]]; } }
    return [x, z];
  }
  /** Muros para el auto alrededor de (x, z): [ax, az, bx, bz, ...] */
  muros(x, z, r) {
    const s = [], pon = p => { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (Math.max(a[0], b[0]) < x - r || Math.min(a[0], b[0]) > x + r || Math.max(a[1], b[1]) < z - r || Math.min(a[1], b[1]) > z + r) continue; s.push(a[0], a[1], b[0], b[1]); } };
    for (const e of this.l) { if (Math.hypot(e.x - x, e.z - z) > e.r + r + (e.est ? 260 : 10)) continue; if (e.c === 'gasolinera') { const L = Math.max(e.w, e.d), n = Math.max(2, Math.min(4, Math.round(L / 7.5))), S = Math.sin(e.a * G), C = Math.cos(e.a * G); for (let i = 0; i < n; i++) { const t = (i + .5) / n * L - L / 2, u = e.w >= e.d ? t : 0, f = e.w >= e.d ? -e.d / 2 : -e.d / 2 + t, a = e.w >= e.d ? [0, 1.8] : [1.6, 0]; const P = (du, df) => [e.x - C * (u + du) + S * (f + df), e.z - S * (u + du) - C * (f + df)]; pon([P(-a[0], -a[1]), P(a[0], a[1])]); } } else { pon(e.cont); if (e.p2) pon(e.p2); }
      const l = this.ocupados(e); for (let i = 0; i < l.length; i += 5) if (Number.isNaN(l[i + 4]) && Math.abs(l[i] - x) < 45 && Math.abs(l[i + 1] - z) < 45) pon(esquinas(l[i], l[i + 1], 1.6, 2, l[i + 2], 2)); }
    return Float32Array.from(s);
  }
  /** Primera tienda que toca un rayo: { t, e, contorno, tapa, base, altura } */
  tocar(o, d) {
    let m = null; for (const e of this.l) { if (!this.visible) break; const vx = e.x - o.x, vz = e.z - o.z, L = Math.hypot(d.x, d.z) || 1e-6, a = (vx * d.x + vz * d.z) / L; if (Math.abs(vx * d.z - vz * d.x) / L > e.r + 3 || a < -e.r) continue;
      const [y0, y1] = this.altos(e); for (const p of e.partes?.map(q => q.p) ?? [e.cont]) { let t = Infinity; const k = d.y < 0 ? (y1 - o.y) / d.y : -1; if (k > 0 && dentro(p, o.x + d.x * k, o.z + d.z * k)) t = k; for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], ex = B[0] - A[0], ez = B[1] - A[1], den = d.x * ez - d.z * ex; if (Math.abs(den) < 1e-9) continue; const q = ((A[0] - o.x) * ez - (A[1] - o.z) * ex) / den, w = ((A[0] - o.x) * d.z - (A[1] - o.z) * d.x) / den, y = o.y + d.y * q; if (q > 0 && q < t && w >= 0 && w <= 1 && y > y0 - .5 && y < y1) t = q; } if (t < (m?.t ?? Infinity)) m = { t, e, y0, y1 }; } }
    if (!m) return null; const p = m.e.cont; return { t: m.t, e: m.e, contorno: p.flat(), tapa: triangula(p).flat(), base: m.y0, altura: m.y1 - m.y0 };
  }
  altos(e) { if (e.p) { const A = alturas(e, this.y); return [A.piso, A.top]; } const y = this.frente(e); return [y, y + CADENAS[e.c].alto]; }
}
