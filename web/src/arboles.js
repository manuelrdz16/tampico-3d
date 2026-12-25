// Árboles y tinacos: instancias cerca de la cámara, reunidas en pocos búferes que se rehacen al moverse.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hay, json, urlDato } from './datos.js';
import { COSTA } from './costa.js';
import { FICHAS } from './monumentos.js';
import { EJE } from './artes.js';
import { TEXTURA } from './textura.js';
import { E, OX, OY, aLocal, lado, esquinaX, esquinaZ, rango } from './marco.js';

// Ningún árbol crece dentro de un monumento
const RADIO = { 'estadio-tamaulipas': 86, 'espacio-cultural-metropolitano': 52, 'catedral': 26, 'aduana-maritima': 34, 'palacio-municipal': 22, 'edificio-la-luz': 20, 'estacion-ferrocarril': 18, 'rueda-tampico': 22, 'kiosco-plaza-de-armas': 14, 'puente-tampico': 0, 'puente-de-las-artes': 0, 'iest-anahuac': 0, 'uat-centro-sur': 0 };
const azar = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
function pintar(g, c, y0 = 0, oscuro = .62) { // color por vértice, más oscuro abajo: da volumen sin texturas
  if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, k = new THREE.Color(c), a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = oscuro + (1 - oscuro) * Math.min(1, Math.max(0, (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1))); a.set([k.r * t, k.g * t, k.b * t], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function bola(r, x, y, z, det, sy, semilla, c) { const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = Math.round(p.getX(i) * 50) * 73 + Math.round(p.getY(i) * 50) * 179 + Math.round(p.getZ(i) * 50) * 283 + semilla, k = .84 + .32 * azar(h | 0); p.setXYZ(i, p.getX(i) * k + x, p.getY(i) * k * sy + y, p.getZ(i) * k + z); } g.computeVertexNormals(); return pintar(g, c); }
const tronco = (r0, r1, h, lados, c, x = 0, z = 0, dx = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, lados, 1, true); g.translate(0, h / 2, 0); if (dx) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + dx * (p.getY(i) / h) ** 2); } g.translate(x, 0, z); g.computeVertexNormals(); return pintar(g, c, 0, .8); };
// Alto unitario; la instancia escala
const ESPECIES = {
  frondoso: [() => [tronco(.035, .025, .5, 5, '#6d5743'), bola(.3, 0, .66, 0, 1, .82, 3, '#6d9b4d'), bola(.2, .19, .55, .09, 0, .8, 9, '#62934a'), bola(.19, -.17, .57, -.1, 0, .85, 21, '#7ba95a')], () => [bola(.36, 0, .6, 0, 0, .95, 3, '#6a984b')]],
  extendido: [() => [tronco(.05, .03, .42, 5, '#7a6552'), bola(.3, .12, .66, .05, 1, .5, 5, '#80a657'), bola(.27, -.2, .6, -.07, 0, .5, 13, '#749d52'), bola(.2, .02, .76, -.16, 0, .55, 31, '#8cb162')], () => [bola(.42, 0, .62, 0, 0, .55, 5, '#7aa253')]],
  palma: [() => { const l = [tronco(.022, .014, .84, 5, '#94806a', 0, 0, .05)]; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + (i % 2) * .2, cae = i % 3 === 0 ? .26 : .12, g = new THREE.BufferGeometry(), c = Math.cos(a), s = Math.sin(a), P = []; const pt = (r, y, w) => [.05 + c * r - s * w, .84 + y, s * r + c * w]; const A = pt(0, 0, .015), B = pt(0, 0, -.015), C = pt(.17, .07, .045), D = pt(.17, .07, -.045), F = pt(.36, -cae, 0); P.push(...A, ...C, ...B, ...B, ...C, ...D, ...C, ...F, ...D); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(18), 2)); l.push(pintar(g, i % 2 ? '#82ad58' : '#6b9b4c', 0, .75)); } return l; }, () => { const g = new THREE.ConeGeometry(.3, .16, 6, 1, true); g.translate(.05, .84, 0); return [tronco(.02, .015, .82, 3, '#94806a'), pintar(g, '#76a352')]; }],
};
const TINACO = () => { const g = new THREE.CylinderGeometry(.55, .55, 1.15, 8); g.translate(0, .85, 0); const t = new THREE.ConeGeometry(.55, .25, 8, 1, true); t.translate(0, 1.55, 0); const b = new THREE.BoxGeometry(1.2, .3, 1.2); b.translate(0, .13, 0); return [pintar(g, '#ffffff', 0, .9), pintar(t, '#ffffff', 0, .95), pintar(b, '#bdb6a8', 0, 1)]; };

const EQUIPO = () => { const a = new THREE.BoxGeometry(2.1, 1.15, 1.35); a.translate(0, .75, 0); const b = new THREE.CylinderGeometry(.45, .45, .12, 8); b.translate(-.4, 1.38, 0); const c = new THREE.BoxGeometry(3.4, .35, .5); c.translate(2.4, .5, 0); return [pintar(a, '#c9cac6', 0, .8), pintar(b, '#6f7473', 0, 1), pintar(c, '#aeb2b0', 0, .85)]; };

function material(tipo, reloj, hojas) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: tipo === 'palma' ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => { s.uniforms.uT = reloj; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 inst; attribute vec2 giro; uniform float uT;')
    .replace('#include <beginnormal_vertex>', 'float ca = cos( giro.x ), sa = sin( giro.x ); mat2 gr = mat2( ca, sa, - sa, ca ); vec3 objectNormal = normal; objectNormal.xz = gr * objectNormal.xz;')
    .replace('#include <begin_vertex>', `vec3 transformed = position; transformed.xz = gr * transformed.xz; transformed *= inst.w; ${tipo === 'tinaco' || tipo === 'equipo' ? '' : 'transformed.x += sin( uT * 1.3 + inst.x * .05 + inst.z * .07 ) * .012 * transformed.y * position.y;'} transformed += inst.xyz; `)
    .replace('#include <color_vertex>', `#include <color_vertex>\n${tipo === 'tinaco' ? 'vColor.rgb *= giro.y < .72 ? vec3( .035, .035, .04 ) : giro.y < .88 ? vec3( .62, .56, .42 )   : vec3( .1, .24, .4 );' : tipo === 'equipo' ? '' : 'vColor.rgb *= vec3( .82 + .42 * giro.y, .86 + .24 * giro.y, .82 + .2 * giro.y );'}`);
    if (hojas) { // hojarasca: claros y oscuros sobre cada cara
      Object.assign(s.uniforms, TEXTURA); s.vertexShader = s.vertexShader.replace('uniform float uT;', 'uniform float uT; varying vec2 vHoja;').replace('transformed += inst.xyz;', 'vHoja = vec2( transformed.x + transformed.z * .45, transformed.y - transformed.z * .8 ) + inst.xz; transformed += inst.xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHoja; uniform highp sampler2D uRuido; uniform float uDetalle;').replace('#include <color_fragment>', '#include <color_fragment>\nif ( uDetalle > 0. ) { vec4 h = texture( uRuido, vHoja * .062 ); diffuseColor.rgb *= 1. + ( smoothstep( .3, .7, h.g ) - .5 ) * .5 + ( h.r - .5 ) * .5; }');
    } };
  m.customProgramCacheKey = () => 'arbol' + tipo + (hojas ? 1 : 0); return m;
}
const prof = () => { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 inst; attribute vec2 giro;').replace('#include <begin_vertex>', 'float ca = cos( giro.x ), sa = sin( giro.x ); vec3 transformed = position; transformed.xz = mat2( ca, sa, - sa, ca ) * transformed.xz; transformed = transformed * inst.w + inst.xyz;'); }; return m; };

class Lote { // un búfer de instancias por malla
  constructor(geos, mat, depth, sombra, tope) { const g0 = mergeGeometries(geos), g = this.g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, g0.attributes[k]); this.tri = g0.attributes.position.count / 3; this.a = new THREE.InstancedBufferAttribute(new Float32Array(tope * 4), 4).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedBufferAttribute(new Float32Array(tope * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('inst', this.a); g.setAttribute('giro', this.b); g.instanceCount = 0; this.tope = tope; const m = this.m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = sombra; m.receiveShadow = sombra; m.customDepthMaterial = depth; m.matrixAutoUpdate = false; }
  vaciar() { this.n = 0; }
  poner(x, y, z, s, giro, tono) { if (this.n >= this.tope) return; const i = this.n++, a = this.a.array; a[i * 4] = x; a[i * 4 + 1] = y; a[i * 4 + 2] = z; a[i * 4 + 3] = s; this.b.array[i * 2] = giro; this.b.array[i * 2 + 1] = tono; }
  subir() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; for (const a of [this.a, this.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
}
export class Arboles {
  constructor({ calidad, relieve, edificios, tiendas }) { Object.assign(this, { calidad, relieve, edificios, tiendas }); tiendas?.listo.then(() => { this.t.clear(); this.ultima = null; }); this.grupo = new THREE.Group(); this.grupo.name = 'arboles'; this.reloj = { value: 0 }; this.t = new Map(); this.S = lado(14); this.r = rango(14); this.encendidos = true; this.listo = this.cargar(); this.armar(); }
  armar() {
    const q = this.calidad(), d = prof(); this.grupo.clear(); this.lotes = {}; for (const [k, [cerca, lejos]] of Object.entries(ESPECIES)) { this.lotes[k] = [new Lote(cerca(), material(k, this.reloj, true), d, true, q.arbolesCerca), new Lote(lejos(), material(k, this.reloj), d, false, q.arboles)]; } this.lotes.tinaco = [new Lote(TINACO(), material('tinaco', this.reloj), d, true, 6000)]; this.lotes.equipo = [new Lote(EQUIPO(), material('equipo', this.reloj), d, true, 2500)]; for (const l of Object.values(this.lotes).flat()) this.grupo.add(l.m); this.ultima = null;
  }
  async cargar() {
    if (!hay('arboles.bin') || !hay('arboles.json')) return; this.indice = await json('arboles.json'); const r = await fetch(urlDato('arboles.bin')); if (r.ok) { this.bin = await r.arrayBuffer(); this.vista = new DataView(this.bin); } this.ultima = null; this.alCambiar?.();
  }
  tesela(x, y) {
    const k = `14/${x}/${y}`; if (this.t.has(k)) return this.t.get(k); const e = (this.indice.teselas ?? this.indice)[k]; if (!e) { this.t.set(k, null); return null; }
    const LIBRE = this.libres ??= FICHAS.map(f => ({ ...aLocal(...f.centro), r: RADIO[f.id] ?? 16 })).concat(EJE.map(([x, z, , m]) => ({ x, z, r: m + 1.4 }))); const [o, n] = e, X = esquinaX(14, x), Z = esquinaZ(14, y), mas = this.tiendas?.arbolesDe(X, Z, this.S) ?? [], a = new Float32Array((n + mas.length) * 5), v = this.vista; for (const [i, [x, z, h, c]] of mas.entries()) a.set([x, this.relieve.altura(x, z), z, h, c], (n + i) * 5); for (let i = 0; i < n; i++) { const p = o + i * 6; let wx = X + v.getUint16(p, true) / 65535 * this.S, wz = Z + v.getUint16(p + 2, true) / 65535 * this.S; if (LIBRE.some(l => Math.abs(l.x - wx) < l.r && Math.abs(l.z - wz) < l.r)) { a[i * 5] = 1e7; continue; } if (this.tiendas) { const q = this.tiendas.arbol(wx, wz); if (!q) { a[i * 5] = 1e7; continue; } [wx, wz] = q; } a[i * 5] = wx; a[i * 5 + 1] = this.relieve.altura(wx, wz); a[i * 5 + 2] = wz; a[i * 5 + 3] = v.getUint8(p + 4) * .2; a[i * 5 + 4] = v.getUint8(p + 5); }
    if (this.t.size > 60) this.t.delete(this.t.keys().next().value); this.t.set(k, a); return a;
  }
  /** Rehace los búferes si el foco se movió lo suficiente */
  actualizar(foco, ojo, dist, forzar) {
    const q = this.calidad(), cerca = Math.min(q.radioArboles * .3, 150 + dist * .25), R = Math.min(q.radioArboles, dist * 1.7 + 250), paso = Math.max(25, dist * .06); if (!forzar && this.ultima && Math.hypot(foco.x - this.ultima.x, foco.z - this.ultima.z) < paso && Math.abs(dist / this.ultima.d - 1) < .15) return false; this.ultima = { x: foco.x, z: foco.z, d: dist };
    const L = Object.values(this.lotes).flat(); for (const l of L) l.vaciar(); const fx = foco.x, fz = foco.z;
    if (this.vista && dist < 6500 && this.encendidos) {
      const k = 2 ** 14, cx = Math.floor((fx * E + OX) * k), cy = Math.floor((fz * E + OY) * k), n = Math.ceil(R / this.S); let total = 0; const cand = []; for (let x = cx - n; x <= cx + n; x++) for (let y = cy - n; y <= cy + n; y++) { const a = this.tesela(x, y); if (a) cand.push(a); }
      for (const a of cand) for (let i = 0; i < a.length; i += 5) if (Math.hypot(a[i] - fx, a[i + 2] - fz) < R) total++;
      const sal = Math.max(1, total / q.arboles); let c = 0; for (const a of cand) for (let i = 0; i < a.length; i += 5) { const x = a[i], z = a[i + 2], d = Math.hypot(x - fx, z - fz); if (d > R) continue; c++; const u = azar(Math.round(x * 13 + z * 7919)); if (sal > 1 && d > cerca && u > 1 / sal) continue; const h = Math.max(3, a[i + 3]), v = a[i + 4], es = v & 1 && h > 6 ? 'extendido' : (v % 8 === 6 || (h < 10 && this.playa(x, z))) ? 'palma' : v % 3 === 1 && h > 5 ? 'extendido' : 'frondoso', s = es === 'palma' ? Math.min(13, Math.max(6, h)) : h * 1.12; const lt = this.lotes[es]; (d < cerca && lt[0].n < lt[0].tope ? lt[0] : lt[1]).poner(x, a[i + 1] - .2, z, s * Math.min(1, (R - d) / (R * .12) + .3), u * 6.28, azar(c + (x | 0))); }
    }
    if (q.tinacos && dist < 2600) for (const e of this.edificios.tinacos()) { const t = e.tinacos; for (let i = 0; i < t.length; i += 4) { const x = t[i] + e.X, z = t[i + 2] + e.Z; const k = t[i + 3], r = Math.hypot(x - fx, z - fz); if (k >= 2) { if (r < 1100) this.lotes.equipo[0].poner(x, t[i + 1], z, .9 + (k - 2) * .7, Math.round(k * 40) * 1.5708 + .35, 0); } else if (r < 750) this.lotes.tinaco[0].poner(x, t[i + 1], z, .85 + k * .3, k * 6, azar(i + (x | 0))); } }
    for (const l of L) l.subir(); return true;
  }
  /** A menos de unos 500 m de la línea de playa crecen palmas */
  playa(x, z) { const c = COSTA; let i = 0; while (i < c.length - 1 && c[i + 1][1] < z) i++; const a = c[i], b = c[Math.min(c.length - 1, i + 1)], t = b[1] === a[1] ? 0 : (z - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, t)) - x < 500; }
}
