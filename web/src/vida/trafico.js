// Tránsito simulado de barcos y lanchas. El canal es el del río; quién pasa, cuándo y a dónde va es inventado: no son posiciones reales.
import * as THREE from 'three';
import { material, lancha } from '../conducir/modelos.js';
import { CIELO } from '../cielo.js';
import { VIENTOS } from '../agua/espectro.js';
import { CANAL, Ruta } from './rutas.js';
import { granelero, contenedores, tanquero, camaronero, remolcador } from './flota.js';
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), G = Math.PI / 180;
export const RIO = new Ruta(CANAL, { paso: 30 });
const CARRIL = 45, FONDO = 260; // los barcos van a 45 m del centro, cada quien por su derecha
/** Barcos: [modelo, sentido (1 = entra), x del canal donde empiezan] */
const BARCOS = [['granelero', 1, 9500], ['contenedores', -1, 5300], ['tanquero', 1, 14800], ['granelero', -1, 1990], ['contenedores', 1, 3000]];
const FONDEADOS = [['tanquero', 13400, -9700], ['granelero', 15400, -4600], ['contenedores', 12700, -2700]]; // esperan turno mar afuera
/** Vuelta de una lancha: sale por la derecha del canal, da una vuelta por el mar y regresa */
function vuelta(mar, u, dentro = 6150, fuera = 9250) { const a = RIO.cerca(dentro, -4700), b = RIO.cerca(fuera, -5640), P = [], n = 14; for (let i = 0; i <= n; i++) { const q = RIO.en(a + (b - a) * i / n, -u); P.push([q.x, q.z]); } P.push(...mar); for (let i = n; i >= 0; i--) { const q = RIO.en(a + (b - a) * i / n, u); P.push([q.x, q.z]); } return new Ruta(P, { cerrada: true, paso: 18 }); }
const ovalo = (x, z, a, b, g = 0, n = 10) => new Ruta(Array.from({ length: n }, (_, i) => { const t = i / n * 6.28319, c = Math.cos(t) * a, s = Math.sin(t) * b; return [x + c * Math.cos(g) - s * Math.sin(g), z + c * Math.sin(g) + s * Math.cos(g)]; }), { cerrada: true, paso: 12 });
function ribera(x0, x1, u) { const a = RIO.cerca(...x0), b = RIO.cerca(...x1), P = [], n = 12; for (let i = 0; i <= n; i++) { const q = RIO.en(a + (b - a) * i / n, u); P.push([q.x, q.z]); } for (let i = n; i >= 0; i--) { const q = RIO.en(a + (b - a) * i / n, -u); P.push([q.x, q.z]); } return new Ruta(P, { cerrada: true, paso: 15 }); }
/** Lanchas y pesca: [modelo, ruta, rapidez m/s, por dónde va al empezar (0 a 1)] */
export const CHICOS = [
  ['lancha', vuelta([[9900, -5750], [10700, -6300], [11000, -7200], [10600, -8000], [9900, -7900], [9600, -6900], [9680, -6100]], 100), 9.5, .10], ['lancha2', vuelta([[9700, -5450], [10000, -4700], [10700, -3900], [11600, -4100], [11200, -5000], [10300, -5900], [9750, -5920]], 100), 10.5, .86],
  ['lancha3', vuelta([[9800, -5650], [10500, -5800], [10700, -6150], [10300, -6350], [9750, -5950]], 100), 8.5, .55], ['lancha', vuelta([[10300, -5550], [12000, -5500], [12700, -6100], [12000, -6800], [10500, -6400], [9780, -5970]], 100), 11, .34],
  ['camaronero', vuelta([[10000, -5700], [11200, -6600], [12500, -8000], [12500, -9200], [11600, -9500], [10700, -8000], [9900, -6300]], 79), 4.6, .235], ['camaronero', vuelta([[9700, -5400], [9900, -4600], [10300, -3500], [11200, -2500], [11900, -3400], [11200, -5100], [10300, -6000], [9750, -5900]], 79), 4.4, .60], ['remolcador', vuelta([[9700, -5600], [10100, -5720], [10150, -5950], [9750, -5930]], 79), 5.2, .07],
  ['lancha2', ovalo(8250, -6900, 330, 150, .8), 3.2, .1], ['lancha3', ovalo(8900, -7900, 260, 170, .3), 2.6, .5], ['lancha', ovalo(7150, -8700, 380, 130, 1.0), 4.5, .2], ['lancha2', ovalo(9500, -4500, 340, 180, -.4), 2.8, .7], ['lancha3', ovalo(8700, -3700, 300, 150, 1.3), 3.0, .4], ['lancha', ovalo(6500, -10600, 420, 160, 1.0), 6.5, .6], ['camaronero', ovalo(9700, -9900, 900, 380, 1.0), 2.4, .3],
  ['lancha3', ribera([-900, 420], [1500, 910], 92), 6.5, .16], ['lancha', ribera([-1200, 310], [500, 905], 104), 5.2, .55], ['lancha2', ribera([2030, 100], [2160, -1650], 90), 7.5, .3], ['lancha', ribera([2700, -2560], [5300, -4350], 100), 8.5, .4],
];
const circulos = b => { const T = b.T, R = T.B / 2, n = Math.max(1, Math.round(T.L / R / 1.2)), s = Math.sin(b.h), c = -Math.cos(b.h); return Array.from({ length: n }, (_, i) => { const q = n === 1 ? 0 : (i / (n - 1) - .5) * (T.L - T.B); return { x: b.x + s * q, z: b.z + c * q, r: R, m: 1.4 }; }); };
export class Trafico {
  constructor({ mar, calidad, estado }) {
    Object.assign(this, { mar, calidad, estado }); this.grupo = new THREE.Group(); this.grupo.name = 'trafico'; const M = this.mat = material(CIELO.uNoche), chica = o => ({ g: lancha(CIELO.uNoche, o).userData.caj.geometry, L: 7.2, B: 2.26, chica: true, luces: [[0, 2.4, 2.9], null, 1.0, 1.1, -3.3] });
    const T = this.tipos = { granelero: granelero(), contenedores: contenedores(), tanquero: tanquero(), camaronero: camaronero(), remolcador: remolcador(), lancha: chica({ franja: '#1c6fa8', borda: '#f0c04a', camisa: '#e9e2d0' }), lancha2: chica({ franja: '#c9452f', borda: '#2b3942', camisa: '#5b86b0' }), lancha3: chica({ franja: '#2e8a57', borda: '#f7f4ea', camisa: '#e0a13c' }) };
    this.l = []; for (const [t, dir, x] of BARCOS) { let s = 0; for (let i = 0, d = 1e9; i < RIO.M.length; i++) { const q = Math.abs(RIO.M[i][0] - x) + (x < 2100 ? Math.abs(RIO.M[i][1] + 900) : 0); if (q < d) { d = q; s = RIO.S[i]; } } this.l.push({ t, T: T[t], barco: true, dir, s, giro: 0, v: 5 }); }
    for (const [t, x, z] of FONDEADOS) this.l.push({ t, T: T[t], ancla: [x, z], v: 0, f: x }); for (const [t, R, v, p] of CHICOS) this.l.push({ t, T: T[t], R, s: R.L * p, v0: v, v, k: 1, f: p * 40 });
    for (const k in T) { const o = T[k], n = this.l.filter(b => b.t === k).length, m = o.m = new THREE.InstancedMesh(o.g, M, n); m.frustumCulled = false; m.count = 0; m.receiveShadow = false; this.grupo.add(m); }
    this.espuma = this.crearEspuma(this.l.length); for (const b of this.l) this.situar(b, 0, 0);
  }
  /** Estela pintada: espuma revuelta al centro y dos brazos en V */
  crearEspuma(n) {
    const c = document.createElement('canvas'), W = 64, H = 256; c.width = W; c.height = H; const g = c.getContext('2d'), I = g.createImageData(W, H); let k = 1; const r = () => (k = (k * 16807) % 2147483647) / 2147483647, R = Array.from({ length: 24 }, () => Array.from({ length: 68 }, r)), ru = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, e = (a, b) => R[a % 24][b % 68]; return (e(i, j) * (1 - u) + e(i + 1, j) * u) * (1 - v) + (e(i, j + 1) * (1 - u) + e(i + 1, j + 1) * u) * v; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = Math.abs(i + .5 - W / 2) / (W / 2), y = j / H, z = ru(i / 3.4, j / 4.2) * .6 + ru(i / 1.6 + 5, j / 2 + 9) * .4, w = .15 + .10 * Math.sqrt(y), nu = Math.exp(-((x / w) ** 2)) * (1 - y) ** 1.1, br = Math.exp(-(((x - .12 - y * .74) / (.045 + y * .05)) ** 2)) * Math.max(0, 1 - y * 1.25) ** 1.5, a = nu * lim(z * 1.9 - .25 - y * .25, 0, 1) * .95 + br * lim(z * 1.7 - .35, 0, 1) * .8; I.data.set([255, 255, 255, 255 * lim(a * Math.min(1, y * 30 + .2), 0, 1)], (j * W + i) * 4); }
    g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - (q.attributes.position.getZ(i)));
    const m = new THREE.InstancedMesh(q, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -30 }), n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.frustumCulled = false; m.renderOrder = 7; m.count = 0; m.name = 'espuma';
    m.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.a *= vColor.r;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n').replace('uniform float opacity;', 'uniform float opacity; '); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z += projectionMatrix[3][2] * .004;'); }; return m;
  }
  /** Avanza un barco dt segundos y calcula dónde queda */
  situar(b, dt, t) {
    if (b.ancla) { b.x = b.ancla[0]; b.z = b.ancla[1]; const w = VIENTOS[this.estado().viento]?.dir ?? [-.8, -.6]; b.h = Math.atan2(-w[0], w[1]) + Math.sin(t * .01 + b.f) * .08; b.curva = 0; return; }
    if (b.barco) { const L = RIO.L; if (b.giro > 0) { b.giro += dt / 190; if (b.giro >= 1) { b.giro = 0; b.dir = -1; } b.v = .3; }
      if (!b.giro) { const x = b.x ?? 9000, meta = x > 9600 ? 6.4 : x > 7400 ? 5.2 : 4.6, fin = b.dir > 0 ? L - FONDO - b.s : 1e9, vm = Math.min(meta, Math.max(.6, fin / 90)); b.v += lim(vm - b.v, -.05 * dt, .04 * dt); b.s += b.dir * b.v * dt; if (b.dir > 0 && b.s >= L - FONDO - 6) b.giro = 1e-6; else if (b.dir < 0 && b.s <= 0) { b.s = 0; b.dir = 1; } }
      const k = b.giro ? .5 - .5 * Math.cos(b.giro * Math.PI) : b.dir > 0 ? 0 : 1, q = RIO.en(b.s, CARRIL * Math.cos(k * Math.PI), 70); b.x = q.x; b.z = q.z; b.h = q.h + k * Math.PI; b.curva = q.k * b.dir; return; }
    b.k += ((b.paso ?? 1) - b.k) * Math.min(1, dt * 1.2); const c = b.R.en(b.s, 0, b.T.chica ? 9 : 22); b.v = b.v0 * b.k * lim(1.15 - Math.abs(c.k) * b.v0 * 6, .45, 1); b.s = b.R.norma(b.s + b.v * dt); const q = b.R.en(b.s, 0, b.T.chica ? 9 : 22); b.x = q.x; b.z = q.z; b.h = q.h; b.curva = q.k;
  }
  /** Frena a quien tiene algo enfrente: otra lancha o la de la persona */
  cuidar(u) { const L = this.l; for (const b of L) { if (!b.R) continue; const s = Math.sin(b.h), c = -Math.cos(b.h); let p = 1; const ver = (x, z, r) => { const dx = x - b.x, dz = z - b.z, a = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (a > 0 && a < 26 + r + b.v * 3 && l < 5 + r) p = Math.min(p, a < 14 + r ? .12 : .45); }; for (const o of L) if (o !== b && o.R && Math.abs(o.x - b.x) + Math.abs(o.z - b.z) < 120 && Math.cos(o.h - b.h) > .2) ver(o.x, o.z, o.T.B / 2); if (u) ver(u.x, u.z, 2); for (const o of this.l) { if (!(o.barco || b.T.chica && o.R && !o.T.chica) || Math.hypot(o.x - b.x, o.z - b.z) > o.T.L / 2 + 240) continue; const C = circulos(o), ox = Math.sin(o.h) * o.v, oz = -Math.cos(o.h) * o.v; for (const e of [3, 6, 10, 15, 20]) { const q = b.R.punto(b.s + b.v0 * e); if (C.some(k => Math.hypot(k.x + ox * e - q[0], k.z + oz * e - q[1]) < k.r + b.T.L / 2 + 9)) { p = Math.min(p, .05); break; } } } b.paso = p; } }
  actualizar(ojo, t, dt, frustum, luces, usuario) {
    const L = this.l, N = CIELO.uNoche.value, v = this.estado().viento, mec = v === 'norte' ? 1.7 : v === 'calma' ? .3 : 1; this.tc = (this.tc ?? 0) + dt; if (this.tc > .25) { this.tc = 0; this.cuidar(usuario); } let m = false, ne = 0, mejor = null, md = 1e9; for (const k in this.tipos) this.tipos[k].n = 0;
    for (const b of L) {
      this.situar(b, dt, t); const T = b.T, d = b.d = Math.hypot(b.x - ojo.x, ojo.y, b.z - ojo.z); S.center.set(b.x, T.L * .06, b.z); S.radius = T.L * .55 + 3; b.ve = d < (T.chica ? 3600 : T.L < 40 ? 9000 : 30000) && frustum.intersectsSphere(S);
      const mar = lim((b.x - 7300) / 1500, .22, 1) * mec, a = T.chica ? 1 : T.L < 40 ? .5 : .06, f = b.f ?? b.dir * 3; b.y = a * mar * .16 * Math.sin(t * 1.25 + f) + (T.chica ? .1 * lim(b.v / 8, 0, 1) : 0); b.cab = a * mar * .055 * Math.sin(t * 1.05 + f * 1.7) + (T.chica ? .06 * lim(b.v / 9, 0, 1) : 0); b.bal = a * mar * .07 * Math.sin(t * .9 + f * 2.3) - lim((b.curva ?? 0) * b.v * b.v * .05, -.25, .25) * (T.chica ? 1 : .2);
      if (b.ve) { E.set(b.cab, -b.h, b.bal); M.makeRotationFromEuler(E).setPosition(b.x, b.y, b.z); T.m.setMatrixAt(T.n++, M); m = true; }
      if (N > .25 || b.barco) this.farolear(b, luces, N, d);
      const w = lim(b.v / 5, 0, 1); if (w > .1 && d < (T.chica ? 2600 : 7000)) { const l = T.chica ? 26 + b.v * 5 : T.L < 40 ? 80 : T.L * 1.7, an = T.chica ? 5 + b.v * 1.1 : T.L < 40 ? T.B * 3.4 : T.B * 2.6, x = b.x - Math.sin(b.h) * T.L * .40, z = b.z + Math.cos(b.h) * T.L * .40; S.center.set(x, 0, z); S.radius = l; if (frustum.intersectsSphere(S)) { E.set(0, -(b.h - (b.curva ?? 0) * l * .28), 0); M.makeRotationFromEuler(E).scale(V.set(an, 1, l)).setPosition(x, .14, z); this.espuma.setMatrixAt(ne, M); this.espuma.instanceColor.setXYZ(ne++, w * (b === this.guia ? .5 : 1), 1, 1); m = true; } }
      if (b.v > 1 && d < (T.chica ? 900 : 2600)) { const q = d / Math.sqrt(T.L) * (b === this.guia ? .7 : 1); if (b.ve || d < 300) if (q < md) { md = q; mejor = b; } }
    }
    for (const k in this.tipos) { const T = this.tipos[k], o = T.m; o.count = T.n; o.visible = T.n > 0; if (T.n) o.instanceMatrix.needsUpdate = true; } const e = this.espuma; e.count = ne; e.visible = ne > 0; if (ne) { e.instanceMatrix.needsUpdate = e.instanceColor.needsUpdate = true; } e.material.color.setScalar(1 - .86 * N);
    // la estela con olas de verdad va para el barco más cercano; las demás llevan la pintada
    if (this.calidad() === 'ligera') mejor = null; this.guia = mejor; this.mar.barcoCercano(mejor ? { x: mejor.x, z: mejor.z, rumbo: mejor.h / G, rapidez: Math.max(1.5, mejor.v), eslora: mejor.T.L, manga: mejor.T.B, fuerza: lim((mejor.v - .8) / 2.5, 0, 1), curva: mejor.curva ?? 0 } : null); return m;
  }
  farolear(b, luces, N, d) { const [p, q, w, y, z] = b.T.luces, s = Math.sin(b.h), c = Math.cos(b.h), k = Math.max(b.barco ? .10 : 0, N), en = (x, y, z) => [b.x + c * x - s * z, y, b.z + s * x + c * z]; if (d > (b.T.chica ? 2500 : 20000)) return; const e = b.T.chica ? .7 : b.T.L < 40 ? 1.6 : 3.4; luces.poner(...en(...p), '#fff3d6', e, k); if (q) luces.poner(...en(...q), '#fff3d6', e, k); if (N < .25) return; const av = Math.cos(Math.atan2(luces.ojoX - b.x, -(luces.ojoZ - b.z)) - b.h); if (av > -.38) { luces.poner(...en(-w, y, z), '#ff3a2c', e * .8, N); luces.poner(...en(w, y, z), '#2dff74', e * .8, N); } if (!b.T.chica && b.T.L > 40) for (let i = 0; i < 4; i++) luces.poner(...en((i - 1.5) * 5, b.T.luces[3] - 7, z + 6), '#ffd9a0', 2.6, N * .8); }
  /** Círculos que ocupan los barcos cercanos, para que la lancha de la persona no los atraviese */
  estorbos(x, z) { return this.l.flatMap(b => Math.hypot(b.x - x, b.z - z) > b.T.L / 2 + 60 ? [] : circulos(b)); }
}

const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Sphere();
