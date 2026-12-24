// Pone el agua 3D: elige teselas de la capa `agua`, las triangula en el obrero y las entrega a la clase Agua.
import * as THREE from 'three';
import { hay, tesela, urlDato, json } from './datos.js';
import { COSTA } from './costa.js';
import { pedir } from './hilo.js';
import { lado, esquinaX, esquinaZ, rango, aLocal, LIMITES } from './marco.js';
const modulos = import.meta.glob('./agua.js');
// Eje del Puente Tampico (expediente del monumento): un farol cada 40 m a la altura aproximada de la calzada
const EJE = [[-97.842681, 22.231824], [-97.840648, 22.230788], [-97.838760, 22.229526], [-97.837149, 22.228412], [-97.835745, 22.227447], [-97.834076, 22.226324], [-97.832178, 22.225074]].map(([a, b]) => aLocal(a, b)), CENTRO = EJE[3];
import { FAROLES } from './artes.js';
const PUENTE = EJE.slice(1).flatMap((b, i) => { const a = EJE[i], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.round(L / 40); return Array.from({ length: n }, (_, k) => { const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; return { x, z, y: Math.max(8, 63 - Math.max(0, Math.hypot(x - CENTRO.x, z - CENTRO.z) - 60) * .047), color: '#ffd9a0', intensidad: 60 }; }); }).concat(FAROLES.map(([x, y, z]) => ({ x, y, z, color: '#ffd49a', intensidad: 34 })));
const SIN_BARCO = { x: 0, z: 0, rumbo: 0, rapidez: 1, eslora: 1, manga: 1, fuerza: 0 };
export class Mar {
  constructor({ calidad, niveles }) { this.calidad = calidad; this.niveles = niveles; this.t = new Map(); this.visible = false; this.listo = false; this.grupo = new THREE.Group(); this.grupo.name = 'mar'; this.alCambiar = () => { }; this.pidiendo = 0; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, 'rgba(255,240,210,1)'); d.addColorStop(.25, 'rgba(255,196,110,.9)'); d.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); this.faroles = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 14, fog: false, color: '#ffd9a6', sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.faroles.frustumCulled = false; this.faroles.visible = false; this.faroles.renderOrder = 30; }
  async iniciar(renderer, estado) {
    if (!modulos['./agua.js'] || !hay('base.pmtiles')) { this.listo = true; return; }
    const { Agua } = await modulos['./agua.js'](), tx = {}, img = async n => { if (!hay(n)) return; try { const b = await createImageBitmap(await (await fetch(urlDato(n))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b); t.flipY = false; t.premultiplyAlpha = false; t.needsUpdate = true; return t; } catch (e) { console.warn(n, e); } };
    [tx.campo, tx.flujo, tx.color, tx.meta, tx.colorLluvias] = await Promise.all([img('agua_campo.png'), img('agua_flujo.png'), img('agua_color.webp'), json('agua.json', {}), img('agua_color_lluvias.webp')]); for (const k in tx) if (!tx[k]) delete tx[k];
    this.agua = new Agua({ renderer, calidad: this.calidad(), texturas: tx }); this.grupo.add(this.agua.grupo); this.asomar(); this.marLejano(); if (estado) this.agua.fijar(estado); this.visible = !this.apagada; this.alCambiar();
  }
  marLejano() { // al este de los datos sigue el Golfo; al norte y al sur, solo mar adentro
    const a = aLocal(LIMITES[2], LIMITES[3]), b = aLocal(LIMITES[2], LIMITES[1]), G = 90000, poner = (k, x0, z0, x1, z1) => this.agua.agregarTesela(k, { position: new Float32Array([0, 0, 0, x1 - x0, 0, 0, 0, 0, z1 - z0, x1 - x0, 0, z1 - z0]), index: new Uint16Array([0, 2, 1, 1, 2, 3]) }, { x: x0, z: z0 }, { lado: 0 }); poner('mar-este', a.x, a.z, a.x + G, b.z); poner('mar-norte', COSTA[0][0] - 200, a.z - G, a.x + G, a.z); poner('mar-sur', COSTA.at(-1)[0] + 150, b.z, a.x + G, b.z + G);
  }
  /** El relieve abierto mide 30 m y cerca de la orilla asoma sobre el agua. Se acerca el agua a la cámara un 0.7 % de su distancia, solo en profundidad, para que la orilla sea la del dato vectorial. */
  asomar() { const a = this.agua; for (const m of [a.mat, a.matOrilla, a.matMalla]) if (m && !m.userData.asoma) { m.userData.asoma = true; m.onBeforeCompile = s => { const i = s.vertexShader.lastIndexOf('}'); s.vertexShader = s.vertexShader.slice(0, i) + 'gl_Position.z += projectionMatrix[3][2] * .007;\n}'; }; m.customProgramCacheKey = () => 'asoma'; m.needsUpdate = true; } }
  fijarCalidad(n) { this.agua?.fijarCalidad(n); if (this.agua) this.asomar(); }
  /** Faroles de noche a lo largo de las orillas construidas y del Puente Tampico: puntos de luz y su estela en el agua */
  async alumbrar(noche, foco) {
    const f = this.faroles; f.visible = noche > .3; f.material.opacity = Math.min(1, noche * 1.3); if (!f.visible || !this.agua || this.alumbrando) return; const cl = (this.deseadas ?? []).filter(t => t.z === 14 && t.ve && this.t.get(t.clave)?.puesta).map(t => t.clave), k = cl.join(); if (k === this.claveFaroles) return; this.claveFaroles = k; this.alumbrando = true;
    try { const r = await pedir({ tipo: 'faroles', claves: cl }), l = [...PUENTE]; for (let i = 0; i < r.p.length; i += 2) l.push({ x: r.p[i], y: 7, z: r.p[i + 1], color: '#ffb45e', intensidad: 60 }); l.sort((a, b) => Math.hypot(a.x - foco.x, a.z - foco.z) - Math.hypot(b.x - foco.x, b.z - foco.z)); this.agua.fijarLuces(l.slice(0, 160)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(q => [q.x, q.y, q.z]), 3)); f.geometry.dispose(); f.geometry = g; this.alCambiar(); } catch (e) { console.warn('faroles', e); } this.alumbrando = false;
  }
  /** Estelas con olas: la de la lancha que se maneja y la del barco simulado más cercano. null la quita. Una vez usadas, el sombreador se queda listo para no trabarse al cambiar. */
  barco(b) { this.suya = b; this.estelas(); }
  barcoCercano(b) { this.ajena = b; this.estelas(); }
  estelas() { const a = this.agua; if (!a || !(this.suya || this.ajena || this.conEstela)) return; this.conEstela = true; const m = a.mat; a.fijarBarcos([this.suya ?? SIN_BARCO, this.ajena ?? SIN_BARCO]); if (a.mat !== m) this.asomar(); }
  fijar(o) { this.estado = { ...this.estado, ...o }; this.agua?.fijar(o); }
  oculta(si) { this.apagada = si; if (this.agua) { this.visible = !si; this.grupo.visible = !si; } }
  actualizar(foco, dist, visible) {
    if (!hay('base.pmtiles')) return; const S12 = lado(12), S14 = lado(14), R = Math.min(this.niveles().radioDetalle * 1.3, dist * 1.5 + 500), l = [], d = (X, Z, S) => Math.hypot(Math.max(X - foco.x, 0, foco.x - X - S), Math.max(Z - foco.z, 0, foco.z - Z - S)), [x0, y0, x1, y1] = this.r ??= rango(12), [a0, b0, a1, b1] = this.r14 ??= rango(14);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const X = esquinaX(12, x), Z = esquinaZ(12, y), q = d(X, Z, S12), ve = visible(X, Z, S12); l.push({ z: 12, x, y, X, Z, S: S12, d: q - 1500, ve }); if (q < R && ve) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = x * 4 + i, cy = y * 4 + j; if (cx < a0 || cx > a1 || cy < b0 || cy > b1) continue; const A = esquinaX(14, cx), B = esquinaZ(14, cy); l.push({ z: 14, x: cx, y: cy, X: A, Z: B, S: S14, d: d(A, B, S14) + (visible(A, B, S14) ? 0 : 3000), ve: true }); } }
    l.sort((a, b) => a.d - b.d); this.deseadas = l.map(t => ({ ...t, clave: `${t.z}/${t.x}/${t.y}` })); this.bombear(); this.mostrar();
  }
  bombear() { while (this.pidiendo < 3) { const t = this.deseadas?.find(t => t.ve && !this.t.has(t.clave)); if (!t) break; this.t.set(t.clave, { ...t, estado: 'pide' }); this.pidiendo++; tesela('base', t.z, t.x, t.y).then(b => b ? pedir({ tipo: 'agua', bytes: b, S: t.S, clave: t.z === 14 ? t.clave : null, x0: t.X, z0: t.Z }, [b]) : { vacia: true }).then(r => { const e = this.t.get(t.clave); e.estado = 'lista'; e.geo = r.vacia ? null : r; }).catch(e => { console.warn('agua', t.clave, e); this.t.get(t.clave).estado = 'lista'; }).finally(() => { this.pidiendo--; this.bombear(); this.mostrar(); this.alCambiar(); }); } }
  mostrar() {
    if (!this.agua || !this.deseadas) return; const hijos = new Map(); for (const t of this.deseadas) if (t.z === 14) { const p = `12/${t.x >> 2}/${t.y >> 2}`; hijos.set(p, (hijos.get(p) ?? true) && this.t.get(t.clave)?.estado === 'lista'); }
    const on = new Set(); for (const t of this.deseadas) { const p = t.z === 12 ? t.clave : `12/${t.x >> 2}/${t.y >> 2}`; if (t.z === 12 ? !hijos.get(p) : hijos.get(p)) on.add(t.clave); }
    for (const [k, e] of this.t) { const si = on.has(k); if (si && e.geo && !e.puesta) { this.agua.agregarTesela(k, { position: e.geo.position.slice(), index: e.geo.index.slice() }, { x: e.X, z: e.Z }, { lado: e.S }); e.puesta = true; } else if (!si && e.puesta) { this.agua.quitarTesela(k); e.puesta = false; } }
    this.listo = !this.pidiendo && this.deseadas.every(t => !t.ve || this.t.has(t.clave));
  }
  /** ¿Se ve agua en pantalla? */
  enPantalla() { if (!this.visible || !this.deseadas) return false; return this.deseadas.some(t => t.ve && this.t.get(t.clave)?.puesta); }
  quieto(camara) { this.agua.actualizar(this.reloj, camara); }
  reflejo(r, escena, camara, objetos) { this.agua.actualizar(this.reloj, camara); this.agua.prepararReflejo(r, escena, camara, objetos); }
  actualizarCuadro() { }
  siguiente() { return this.agua && this.visible ? this.agua.siguienteCuadro() : Infinity; }
}
