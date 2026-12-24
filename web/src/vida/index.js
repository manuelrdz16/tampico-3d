// Lo que le da vida al atlas: escolleras con su malecón, barcos, lanchas y aviones. Se carga cuando la ciudad ya está puesta.
import * as THREE from 'three';
import { Destellos } from './luces.js';
import { Escolleras, NORTE, SUR } from './escolleras.js';
import { Trafico } from './trafico.js';
import { Aviones } from './aviones.js';
export class Vida {
  constructor({ escena, relieve, mar, calidad, estado, alCambiar }) {
    Object.assign(this, { escena, mar, calidad, estado }); this.grupo = new THREE.Group(); this.grupo.name = 'vida'; this.luces = new Destellos(); this.escolleras = new Escolleras({ relieve, calidad }); this.trafico = new Trafico({ mar, calidad, estado }); this.aviones = new Aviones({ relieve, calidad, estado });
    this.grupo.add(this.escolleras.grupo, this.trafico.grupo, this.aviones.grupo); escena.escena.add(this.grupo, this.luces.o, this.trafico.espuma, ...this.aviones.sombras); escena.reflejables.push(this.grupo); this.escolleras.alCambiar = alCambiar; this.t = null; this.mueve = false; if (mar.agua) for (const [k, e, a] of [['norte', NORTE, 75], ['sur', SUR, 25]]) { const p = [[a, -26], [a, 26], [e.L, -26], [e.L, 26]].flatMap(([s, u]) => [e.d[0] * s + e.n[0] * u, 0, e.d[1] * s + e.n[1] * u]); mar.agua.agregarTesela('escollera-' + k, { position: new Float32Array(p), index: new Uint16Array([0, 1, 2, 2, 1, 3]) }, { x: e.a[0], z: e.a[1] }, { lado: 0 }); } // el dato trae la planta recorrida unos metros en la costura de dos teselas: se tapa con agua
  }
  /** Antes de cada cuadro. t: reloj de la animación; quieto: la persona pidió menos movimiento */
  paso(t, quieto, usuario) {
    const e = this.escena, m = e.camara.matrixWorld.elements, ojo = OJO.set(m[12], m[13], m[14]), dt = this.t === null || this.fija ? 0 : Math.min(1.5, Math.max(0, t - this.t)); this.t = t; const L = this.luces; L.iniciar(e.h, 2 * Math.atan(1 / Math.abs(e.camara.projectionMatrix.elements[5])), ojo);
    const a = this.escolleras.actualizar(ojo, t, e.frustum), b = this.trafico.actualizar(ojo, t, quieto ? 0 : dt, e.frustum, L, usuario), c = this.aviones.actualizar(ojo, t, quieto ? 0 : dt, e.frustum, L); this.escolleras.balizas(L, t); L.cerrar(); this.mueve = a || b || c;
  }
  /** En el reflejo basta el cuerpo de la escollera y los barcos: las piedras sueltas y la gente no se dibujan dos veces */
  enReflejo(si) { const E = this.escolleras; if (si) { this.ocultos = [...E.lotes, ...E.lp, E.lm, E.canas].filter(o => o.visible); for (const o of this.ocultos) o.visible = false; } else { for (const o of this.ocultos ?? []) o.visible = true; this.ocultos = []; } }
  /** Lo que puede estorbarle a la lancha de la persona alrededor de (x, z) */
  estorbos(x, z) { return this.trafico.estorbos(x, z); }
  get topes() { return this.escolleras.topes; }
}
const OJO = new THREE.Vector3();
