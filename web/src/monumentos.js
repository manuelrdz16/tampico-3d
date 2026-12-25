// Monumentos en GLB con dos niveles, y sus rótulos sobre un tallo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { urlPublica } from './datos.js';
import { aLocal } from './marco.js';
import { CIELO } from './cielo.js';
import { TEXTURA } from './textura.js';
import { conRelieve } from './relieves.js';

export const FICHAS = __FICHAS__.filter(f => Array.isArray(f.centro));
const PRESENTES = new Set(__MONUMENTOS__), PRIORIDAD = ['catedral', 'puente-tampico', 'aduana-maritima', 'faro-ciudad-madero', 'rueda-tampico', 'espacio-cultural-metropolitano', 'puente-de-las-artes', 'estadio-tamaulipas', 'piramide-las-flores', 'edificio-la-luz', 'kiosco-plaza-de-armas', 'palacio-municipal', 'estacion-ferrocarril', 'iest-anahuac', 'uat-centro-sur'];
const CORTOS = { 'catedral': 'Catedral', 'kiosco-plaza-de-armas': 'Quiosco', 'aduana-maritima': 'Aduana Marítima', 'faro-ciudad-madero': 'Faro de la Barra', 'espacio-cultural-metropolitano': 'METRO', 'rueda-tampico': 'La Rueda', 'piramide-las-flores': 'Pirámide de Las Flores', 'edificio-la-luz': 'Edificio de la Luz', 'palacio-municipal': 'Palacio Municipal', 'estacion-ferrocarril': 'Estación' };
const v = new THREE.Vector3(), v4 = new THREE.Vector4();

const GASTO = t => `if ( uDetalle > 0. ) { vec3 N = abs( normalize( vNu ) ); bool piso = N.y > .6; vec2 q = piso ? vMu.xz : vec2( N.x > N.z ? vMu.z : vMu.x, vMu.y ); vec4 T = texture( uRuido, q * vec2( .09, piso ? .09 : .045 ) ), F = texture( uRuido, q * .83 );
float d = ( T.r - .5 ) * .34 + ( F.g - .5 ) * .12 - ( piso ? 0. : .2 * smoothstep( .55, .85, T.b ) ); diffuseColor.rgb *= 1. + d;${t === 'ladrillo' ? ' if ( ! piso ) { vec2 b = q / vec2( .26, .085 ); b.x += .5 * mod( floor( b.y ), 2. ); vec2 w = max( fwidth( q ), vec2( 1e-4 ) ) / vec2( .26, .085 ), f = fract( b ), s = clamp( ( f - .0 ) / w, 0., 1. ) * clamp( ( vec2( .95, .84 ) - f ) / w + .5, 0., 1. ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .5, .44, .37 ), ( 1. - s.x * s.y ) * .45 * ( 1. - smoothstep( .35, .9, w.y ) ) ); }' : ''} }
`;

export class Monumentos {
  constructor({ relieve }) {
    this.relieve = relieve; this.grupo = new THREE.Group(); this.grupo.name = 'monumentos'; this.rotulos = new THREE.Group(); this.rotulos.name = 'rotulos'; this.lector = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); this.alCambiar = () => { }; this.elegido = null; this.muestra = true;
    this.l = FICHAS.map(f => { const p = aLocal(...f.centro), e = { ...f, x: p.x, z: p.z, y: 0, corto: CORTOS[f.id] ?? f.nombre, prio: (PRIORIDAD.indexOf(f.id) + 99) % 99, hay: PRESENTES.has(f.id), nodo: new THREE.Group(), lod: [null, null] }; e.nodo.matrixAutoUpdate = false; this.grupo.add(e.nodo); return e; }).sort((a, b) => a.prio - b.prio);
    this.anclar(); relieve.oyentes.push(() => { this.anclar(); this.alCambiar(); });
  }
  anclar() { for (const e of this.l) { e.y = Math.max(0, this.relieve.altura(e.x, e.z)); if (e.id.startsWith('puente-')) e.y = 0; e.nodo.position.set(e.x, e.y, e.z); e.nodo.updateMatrix(); e.nodo.updateMatrixWorld(true); } }
  async cargar(e, n) {
    if (!e.hay || e.lod[n]) return; e.lod[n] = 'pide';
    try { const b = await (await fetch(urlPublica(`monumentos/${e.id}/lod${n}.glb`))).arrayBuffer(), g = await this.lector.parseAsync(b, ''); g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.geometry.deleteAttribute('_PANEL'); o.geometry.deleteAttribute('_panel'); o.material = this.material(o.material); });
      e.lod[n] = g.scene; e.nodo.add(g.scene); e.nodo.updateMatrixWorld(true); g.scene.visible = false; const c = new THREE.Box3().setFromObject(g.scene); e.caja = c; e.alto = c.max.y - e.y; if (e.rotulo) this.colocar(e); } catch (x) { console.warn('monumento', e.id, x); e.lod[n] = null; e.hay = n === 1 && !!e.lod[0]; }
    this.alCambiar();
  }
  material(m) { // luz de noche: baña la base y enciende los vidrios
    m = new THREE.MeshLambertMaterial({ color: m.color, emissive: m.emissive, side: m.side, name: m.name }); const vid = /vidrio|ventan|cristal|vano|luz|lampar/i.test(m.name) ? 1 : 0;
    // Piedra, aplanado y pisos con manchas, grano y escurrimientos; el ladrillo con su junta. El metal, la madera y los vidrios se quedan lisos.
    const tex = vid ? '' : /^ladrillo/.test(m.name) ? 'ladrillo' : /cantera|sillar|cornisa|encalado|piedra|moldura|muro|cemento|concreto|losa|teja|cal$|azotea|explanada|piso|pavimento|banqueta|tierra|adoquin|balasto|techo|franja|rosa|portico|crema|suelo|blanco$|zocalo|cupula/.test(m.name) && !/hierro/.test(m.name) ? 'piedra' : '';
    m.onBeforeCompile = s => { s.uniforms.uNoche = CIELO.uNoche; Object.assign(s.uniforms, TEXTURA); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY; varying vec3 vMu; varying vec3 vNu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMu = ( modelMatrix * vec4( position, 1. ) ).xyz; vNu = mat3( modelMatrix ) * normal; vY = vMu.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; varying vec3 vMu; varying vec3 vNu; uniform float uNoche; uniform highp sampler2D uRuido; uniform float uDetalle;').replace('#include <color_fragment>', `#include <color_fragment>\n${tex ? GASTO(tex) : ''}totalEmissiveRadiance *= .25 + .9 * uNoche; totalEmissiveRadiance += uNoche * ( ${vid ? 'vec3( 1., .72, .38 ) * .7' : 'diffuseColor.rgb * vec3( 1., .72, .42 ) * ( .28 + .4 * smoothstep( 32., 4., vY ) )'} );`); }; m.customProgramCacheKey = () => 'monumento' + vid + tex; const rel = tex === 'ladrillo' ? tex : tex ? /encalado|muro|crema|blanco|rosa|cal$/.test(m.name) ? 'aplanado' : /tierra/.test(m.name) ? 'tierra' : 'concreto' : /vidrio|ventan|cristal/i.test(m.name) ? 'vidrio' : /hierro|acero|metal|lamina|cobre|bronce|tirante/i.test(m.name) ? 'metal' : ''; return rel ? conRelieve(m, { tipo: rel, fuerza: .7 }) : m;
  }
  rotular(e) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = 2, F = `${15 * k}px "Atlas Texto", sans-serif`; g.font = F; const w = Math.ceil(g.measureText(e.corto).width) + 26 * k, h = 30 * k; c.width = w; c.height = h; g.font = F; g.fillStyle = 'rgba(253,250,243,.96)'; g.strokeStyle = 'rgba(14,42,51,.22)'; g.lineWidth = k; g.beginPath(); g.roundRect(k, k, w - 2 * k, h - 2 * k, 9 * k); g.fill(); g.stroke(); g.fillStyle = '#e4572e'; g.beginPath(); g.arc(12 * k, h / 2, 3.6 * k, 0, 7); g.fill(); g.fillStyle = '#0e2a33'; g.textBaseline = 'middle'; g.fillText(e.corto, 20 * k, h / 2 + k);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const s = e.rotulo = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: false, depthWrite: false, fog: false, transparent: true })); s.renderOrder = 100 - e.prio; s.center.set(.5, 0); s.matrixAutoUpdate = false; e.w = w / k; e.h = h / k;
    const lin = e.tallo = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]), new THREE.LineBasicMaterial({ color: '#fdfaf3', fog: false })); lin.matrixAutoUpdate = false; lin.renderOrder = 60; this.rotulos.add(s, lin); this.colocar(e);
  }
  colocar(e) { e.punta = e.y + (e.alto ?? e.altura_m ?? 15); }
  /** Elige el nivel de detalle y acomoda los rótulos sin que se encimen */
  actualizar(ojo, camara, vp, ancho, alto) {
    const puestos = this.puestos ??= []; puestos.length = 0; const esc = 2 * Math.tan(camFov(camara) / 2) / alto;
    for (const e of this.l) {
      const d = Math.hypot(ojo.x - e.x, ojo.y - e.y, ojo.z - e.z), cerca = d < (e.id === 'puente-de-las-artes' ? 520 : Math.max(420, (e.altura_m ?? 20) * 11)), rango = Math.max(6000, (e.altura_m ?? 20) * 220), ve = d < rango && e.hay; e.d = d;
      if (ve) { this.cargar(e, 0); if (cerca) this.cargar(e, 1); } const [a, b] = e.lod, l1 = cerca && b?.isObject3D; if (a?.isObject3D) a.visible = ve && !l1; if (b?.isObject3D) b.visible = ve && !!l1;
      if (!e.rotulo) this.rotular(e); const s = e.rotulo, tallo = Math.min(40, Math.max(5, d * .018)); v4.set(e.x, e.punta + tallo, e.z, 1).applyMatrix4(vp); const px = (v4.x / v4.w * .5 + .5) * ancho, py = (.5 - v4.y / v4.w * .5) * alto; let si = this.muestra && v4.w > 0 && d < 15000 && px > -60 && px < ancho + 60 && py > 10 && py < alto + 40;
      if (si && e.id !== this.elegido) for (const o of puestos) if (Math.abs(o.x - px) < (o.w + e.w) / 2 + 4 && Math.abs(o.y - py) < e.h + 5) { si = false; break; }
      s.visible = e.tallo.visible = si; e.px = si ? px : -1e4; e.py = py; if (!si) continue; puestos.push({ x: px, y: py, w: e.w }); s.position.set(e.x, e.punta + tallo, e.z); s.scale.set(e.w * esc, e.h * esc, 1); s.updateMatrix(); s.matrixWorld.copy(s.matrix); e.tallo.matrix.makeScale(1, tallo, 1).setPosition(e.x, e.punta, e.z); e.tallo.matrixWorld.copy(e.tallo.matrix);
    }
  }
  /** Monumento bajo un punto de la pantalla: primero el rótulo, luego la caja */
  tocar(px, py, o, d) { for (const e of this.l) if (Math.abs(e.px - px) < e.w / 2 + 6 && py < e.py + 8 && py > e.py - e.h - 8) return { e, t: 0 }; let m = null; const r = new THREE.Ray(o, d); for (const e of this.l) { if (!e.caja) continue; const p = r.intersectBox(e.caja, v); if (p) { const t = p.distanceTo(o); if (!m || t < m.t) m = { e, t }; } } return m; }
  get listos() { return this.l.every(e => !e.lod.includes('pide')); }
}
const camFov = c => 2 * Math.atan(1 / Math.abs(c.projectionMatrix.elements[5]));
