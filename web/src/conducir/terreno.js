// Lo que el vehículo necesita saber del mundo: calles, orillas, muros, piso y profundidad. Sale de las mismas teselas que dibuja el atlas.
import * as THREE from 'three';
import { tesela } from '../datos.js';
import { pedir } from '../hilo.js';
import { lado, esquinaX, esquinaZ, rango, OX, OY, E } from '../marco.js';
import { eje, sobre, barreras } from './viaducto.js';
const Z = 14, K = 2 ** Z, CEL = 64, MITAD = [6.3, 5.4, 4, 2.7, 2.2], VACIO = new Float32Array(0), clave = (a, b) => a * 73856093 ^ b * 19349663;
const SOLIDOS = { catedral: 1, 'aduana-maritima': 1, 'edificio-la-luz': 1, 'palacio-municipal': 1, 'estacion-ferrocarril': 1, 'espacio-cultural-metropolitano': 1, 'estadio-tamaulipas': 1, 'piramide-las-flores': 1, 'kiosco-plaza-de-armas': 1, 'faro-ciudad-madero': 1, 'rueda-tampico': 1 };

export class Terreno {
  constructor({ relieve, mar, monumentos }) { Object.assign(this, { relieve, mar, monumentos, t: new Map(), muros: VACIO, orillas: VACIO, cm: null, co: null, ventana: null, tableros: new THREE.Group() }); this.matTablero = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); this.r = rango(Z); this.S = lado(Z); }
  /** Baja las teselas de alrededor. Resuelve cuando está la del centro. */
  async cargar(x, z) {
    const cx = Math.floor((x * E + OX) * K), cy = Math.floor((z * E + OY) * K); if (this.cx === cx && this.cy === cy) return this.t.get(`${cx}/${cy}`)?.p; this.cx = cx; this.cy = cy; let centro;
    for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = cx + i, b = cy + j, k = `${a}/${b}`; if (a < this.r[0] || b < this.r[1] || a > this.r[2] || b > this.r[3]) continue; let e = this.t.get(k); if (!e) { e = { a, b, d: null }; e.p = this.traer(e, k); this.t.set(k, e); } if (!i && !j) centro = e.p; }
    for (const [k, e] of this.t) if (Math.abs(e.a - cx) > 2 || Math.abs(e.b - cy) > 2) { this.quitarTablero(e); this.t.delete(k); } return centro;
  }
  async traer(e, k) {
    try {
      const b = await tesela('base', Z, e.a, e.b); if (!b) return; const d = await pedir({ tipo: 'vias', clave: k, bytes: b, S: this.S, x0: esquinaX(Z, e.a), z0: esquinaZ(Z, e.b) }, [b]), g = new Map(), P = d.p;
      for (let i = 0; i < d.c.length; i++) { const ax = P[i * 4], az = P[i * 4 + 1], bx = P[i * 4 + 2], bz = P[i * 4 + 3], x0 = Math.floor(Math.min(ax, bx) / CEL), x1 = Math.floor(Math.max(ax, bx) / CEL), z0 = Math.floor(Math.min(az, bz) / CEL), z1 = Math.floor(Math.max(az, bz) / CEL); for (let a = x0; a <= x1; a++) for (let c = z0; c <= z1; c++) { const q = clave(a, c); let l = g.get(q); if (!l) g.set(q, l = []); l.push(i); } }
      d.rejilla = g; e.d = d; this.co = null; if (this.t.get(k) === e) this.tender(e);
    } catch (x) { console.warn('manejo', k, x); this.t.delete(k); this.cx = null; }
  }
  quitarTablero(e) { if (e.malla) { this.tableros.remove(e.malla); e.malla.geometry.dispose(); e.malla = null; } }
  /** Tablero sencillo para los puentes chicos: el mapa los deja bajo el agua. El Puente Tampico tiene su propio modelo. */
  tender(e) {
    const { p, c, f } = e.d, V = [], K = [], I = [], pon = (x, y, z, k) => { V.push(x, y, z); K.push(...k); return V.length / 3 - 1; }, GRIS = [.33, .34, .36], ORILLA = [.72, .69, .63], LADO = [.55, .53, .49];
    for (let i = 0; i < c.length; i++) {
      if (!f[i] || c[i] > 4) continue; const ax = p[i * 4], az = p[i * 4 + 1], dx = p[i * 4 + 2] - ax, dz = p[i * 4 + 3] - az, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 7)), ux = dx / L, uz = dz / L, w = MITAD[c[i]] + .5; if (sobre(ax + dx / 2, az + dz / 2)) continue; let antes = null;
      for (let k = 0; k <= n; k++) { const s = k === 0 ? -.6 : k === n ? L + .6 : L * k / n, x = ax + ux * s, z = az + uz * s, t = this.relieve.altura(x, z), y = Math.max(t, 1.6) + .06, q = [[-w, y - .75, LADO], [-w, y + .16, ORILLA], [-w + .5, y + .16, ORILLA], [-w + .5, y, GRIS], [w - .5, y, GRIS], [w - .5, y + .16, ORILLA], [w, y + .16, ORILLA], [w, y - .75, LADO]].map(([l, h, g]) => pon(x - uz * l, h, z + ux * l, g)), seco = t > 2.2; if (antes && !(seco && antes.seco)) for (let j = 0; j < 7; j++) I.push(antes.q[j], q[j], q[j + 1], antes.q[j], q[j + 1], antes.q[j + 1]); antes = { q, seco }; }
    }
    if (!I.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const m = e.malla = new THREE.Mesh(g, this.matTablero); m.receiveShadow = true; this.tableros.add(m);
  }
  /** Calle más cercana a (x, z): { d, x, z, dx, dz, c, w, n, puente }. Prefiere las que se puede circular. */
  via(x, z, max = 45, clases = 4, hx = 0, hz = 0) {
    let m = null, md = max * max, mp = Infinity; const A = Math.floor(x / CEL), B = Math.floor(z / CEL), n = Math.ceil(max / CEL);
    for (const { d } of this.t.values()) { if (!d) continue; const P = d.p; for (let a = A - n; a <= A + n; a++) for (let b = B - n; b <= B + n; b++) for (const i of d.rejilla.get(clave(a, b)) ?? []) {
      if (d.c[i] > clases) continue; const ax = P[i * 4], az = P[i * 4 + 1], ex = P[i * 4 + 2] - ax, ez = P[i * 4 + 3] - az, l2 = ex * ex + ez * ez, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l2)), px = ax + ex * t, pz = az + ez * t, q = (x - px) ** 2 + (z - pz) ** 2; if (q > md) continue;
      const L = Math.sqrt(l2), w = MITAD[d.c[i]], cruz = hx || hz ? 1 - Math.abs(ex * hx + ez * hz) / L : 0, p = Math.max(0, Math.sqrt(q) - w * .6) + cruz * 3.5 + d.c[i] * .15; // en los cruces manda la que va con el rumbo
      if (p < mp) { mp = p; m = { d: Math.sqrt(q), x: px, z: pz, dx: ex / L, dz: ez / L, c: d.c[i], w, n: d.nombres[d.n[i]], puente: d.f[i] === 1 }; }
    } }
    return m;
  }
  /** Muros y orillas próximos, en segundo plano, cada 25 m de avance */
  cercar(x, z) {
    if (!this.pidiendo && (!this.cm || Math.hypot(x - this.cm.x, z - this.cm.z) > 25 || performance.now() - this.cm.t > 2500)) { this.pidiendo = true; const c = { x, z, t: performance.now() }; pedir({ tipo: 'muros', x, z, r: 95 }).then(r => { this.muros = this.conMonumentos(r.s, x, z); this.cm = c; }).catch(() => { }).finally(() => { this.pidiendo = false; }); }
    if (!this.co || Math.hypot(x - this.co.x, z - this.co.z) > 40) { this.co = { x, z }; const s = [], R = 130; let m = 1e9; for (const { d } of this.t.values()) if (d) for (const L of [d.orillas, d.muelles]) for (let i = 0; i < L.length; i += 4) { const ax = L[i], az = L[i + 1], bx = L[i + 2], bz = L[i + 3]; if (Math.max(ax, bx) < x - R || Math.min(ax, bx) > x + R || Math.max(az, bz) < z - R || Math.min(az, bz) > z + R) { if (L === d.orillas) m = Math.min(m, Math.hypot(ax - x, az - z)); continue; } s.push(ax, az, bx, bz); m = Math.min(m, 100); } this.orillas = Float32Array.from(s); this.aAgua = m; }
  }
  conMonumentos(s, x, z) { // contorno de cada monumento a la altura de un auto
    const l = []; for (const e of this.monumentos.l) { if (!SOLIDOS[e.id] || Math.hypot(e.x - x, e.z - z) > 260) continue; const g = e.lod[0]; if (!g?.isObject3D) continue; if (!e.casco) { const P = [], f = e.id === 'espacio-cultural-metropolitano' || e.id === 'estadio-tamaulipas'; g.updateWorldMatrix(true, true); g.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, v = new (e.nodo.position.constructor)(); for (let i = 0; i < a.count; i += 1) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); const y = v.y - e.y; if (y > (f ? 1 : .7) && y < 3) P.push([v.x, v.z]); } }); e.casco = envolver(P); } for (let i = 0; i < e.casco.length; i++) { const a = e.casco[i], b = e.casco[(i + 1) % e.casco.length]; l.push(a[0], a[1], b[0], b[1]); } }
    if (!l.length) return s; const r = new Float32Array(s.length + l.length); r.set(s); r.set(l, s.length); return r;
  }
  /** Altura del piso para un auto que va a la altura y: arriba o abajo del puente según de dónde venga */
  piso = (x, z, y) => { const t = this.relieve.altura(x, z), p = sobre(x, z); if (p && (p.y - y < 2.2 || p.y - t < 1.2)) return Math.max(p.y, t); return (t < 1.3 && this.seco ? Math.max(t, this.sobrePuente ? 1.6 : .5) : t) + .1; };
  enPuente(a) { const p = sobre(a.x, a.z); return p && p.y - a.y < 2.5 && p.y - this.relieve.altura(a.x, a.z) > -.5 ? barreras : null; }
  /** Carril del puente por el que se va, con la misma forma que via() */
  carrilPuente(x, z) { const p = sobre(x, z), e = eje(p.s), l = p.u < 0 ? -3.8 : 3.8, s = Math.sin(e.a), c = Math.cos(e.a); return { d: Math.abs(p.u - l), x: e.x - s * l, z: e.z + c * l, dx: c, dz: s, c: 0, w: 2.4, n: 'Puente Tampico', puente: true }; }
  // ---------- agua
  /** Ventana del campo de agua alrededor de un punto: metros a la orilla, exposición y corriente */
  campo(x, z) {
    const N = 128, tx = this.mar.agua?.texturas, im = tx?.campo?.image, fl = tx?.flujo?.image, B = this.mar.agua?.U.uBbox.value; if (!im?.width || !B) return { d: 40, ex: .3, cx: 0, cz: 0 }; const W = im.width, H = im.height, u = (x - B.x) * B.z * W - .5, v = (z - B.y) * B.w * H - .5; let w = this.ventana;
    if (!w || u < w.x + 6 || v < w.y + 6 || u > w.x + N - 8 || v > w.y + N - 8) { const c = this.lienzo ??= Object.assign(document.createElement('canvas'), { width: N, height: N }), g = c.getContext('2d', { willReadFrequently: true }), X = Math.round(u - N / 2), Y = Math.round(v - N / 2), leer = i => { g.globalCompositeOperation = 'copy'; g.drawImage(i, X * i.width / W, Y * i.height / H, N * i.width / W, N * i.height / H, 0, 0, N, N); return g.getImageData(0, 0, N, N).data.slice(); }; w = this.ventana = { x: X, y: Y, a: leer(im), f: fl?.width > 1 ? leer(fl) : null }; }
    const a = u - w.x, b = v - w.y, i = Math.max(0, Math.min(N - 2, a | 0)), j = Math.max(0, Math.min(N - 2, b | 0)), p = a - i, q = b - j, k = (j * N + i) * 4, m = (A, c) => (A[k + c] * (1 - p) + A[k + 4 + c] * p) * (1 - q) + (A[k + N * 4 + c] * (1 - p) + A[k + N * 4 + 4 + c] * p) * q, can = this.mar.estado?.viento === 'norte' ? 2 : 1; const r = { d: m(w.a, 0), ex: m(w.a, can) / 255, cx: 0, cz: 0 };
    if (w.f) { const dx = m(w.f, 0) / 127.5 - 1, dy = m(w.f, 1) / 127.5 - 1, s = m(w.f, 2) / 255; r.cx = dx * s * .9; r.cz = -dy * s * .9; } return r;
  }
  /** Punto de agua navegable más cercano: { x, z } a más de `hondo` metros de la orilla */
  aguaCerca(x, z, hondo = 22, max = 3000) { for (let r = 0; r <= max; r += 40) { const n = Math.max(1, Math.round(r * TAU / 60)); for (let i = 0; i < n; i++) { const a = i / n * TAU, px = x + Math.sin(a) * r, pz = z - Math.cos(a) * r; if (this.campo(px, pz).d >= hondo) return { x: px, z: pz }; } } return null; }
  cuerpo(x, z) { return pedir({ tipo: 'cuerpo', x, z }); }
}
const TAU = Math.PI * 2;
function envolver(p) { // envolvente convexa
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), m = q => { const h = []; for (const v of q) { while (h.length > 1 && c(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; }; return p.length < 3 ? [] : [...m(p), ...m([...p].reverse())];
}
