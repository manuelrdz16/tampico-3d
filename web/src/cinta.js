// Cinta de la ruta elegida dentro de la escena 3D: se alcanza a ver a través de los edificios que tapan la calle.
import * as THREE from 'three';
import { aLocal } from './marco.js';
const V = `attribute vec3 lado; attribute vec3 tono; attribute float largo; uniform float uPx; varying vec3 vC; varying float vL; varying float vD; void main() { vec2 n = lado.xy; vec3 p = position; p.xz += n * uPx * ( 4.6 + lado.z * 4. ); vC = tono; vD = largo; vL = lado.z; gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1. ); }`;
const F = `uniform float uVe, uPx; varying vec3 vC; varying float vL; varying float vD; void main() { float b = smoothstep( 1., .8, abs( vL ) ), t = mod( vD / uPx + abs( vL ) * 4., 64. ); b *= 1. - .92 * step( t, 2.8 ) * step( abs( vL ), .66 ); gl_FragColor = vec4( mix( vec3( 1., .99, .96 ), vC, b ), uVe ); }`;
export class Cinta {
  constructor({ escena, relieve, mapa, repintar }) {
    this.relieve = relieve; this.repintar = repintar; this.L = []; const m = this.malla = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { uPx: { value: 1 }, uVe: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 55; m.matrixAutoUpdate = false; escena.add(m); this.mapa = mapa; this.zoom = () => { const z = mapa.getZoom(), k = Math.max(0, Math.min(1, (z - 13.2) / 1.2)); m.material.uniforms.uPx.value = 40075016.7 * Math.cos(mapa.getCenter().lat * Math.PI / 180) / (512 * 2 ** z) * (1 + Math.max(0, z - 15.5) * .6); m.material.uniforms.uVe.value = .84 * k; m.visible = k > 0 && this.L.length > 0; }; mapa.on('move', this.zoom); relieve.oyentes.push(() => { if (this.L.length) this.armar(); });
  }
  /** L: [{ c: [[lon, lat], ...], color }] */
  poner(L) { this.L = L; this.armar(); }
  armar() {
    const P = [], S = [], C = [], D = [], I = [], t = new THREE.Color(); for (const { c, color } of this.L) {
      t.set(color).convertLinearToSRGB(); const q = []; for (const [lon, lat] of c) { const p = aLocal(lon, lat), a = q.at(-1); if (a) { const d = Math.hypot(p.x - a[0], p.z - a[1]); if (d < .5) continue; const n = Math.ceil(d / 30); for (let i = 1; i < n; i++) q.push([a[0] + (p.x - a[0]) * i / n, a[1] + (p.z - a[1]) * i / n]); } q.push([p.x, p.z]); }
      const b = P.length / 3; let d = 0; for (let i = 0; i < q.length; i++) {
        const [x, z] = q[i], u = q[Math.max(0, i - 1)], w = q[Math.min(q.length - 1, i + 1)], g = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }, n1 = i ? g(u, q[i]) : g(q[i], w), n2 = i < q.length - 1 ? g(q[i], w) : n1; let nx = n1[0] + n2[0], nz = n1[1] + n2[1]; const l = Math.hypot(nx, nz); if (l < .3) { nx = n2[0]; nz = n2[1]; } else { const k = Math.min(1.8, 2 / l) / l; nx *= k; nz *= k; }
        if (i) d += Math.hypot(x - u[0], z - u[1]); const y = Math.max(.5, this.relieve.altura(x, z)) + .7; for (const s of [-1, 1]) { P.push(x, y, z); S.push(nx, nz, s); C.push(t.r, t.g, t.b); D.push(d); } if (i) { const k = b + i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); }
      }
    }
    const m = this.malla; m.geometry.dispose(); const g = m.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('lado', new THREE.Float32BufferAttribute(S, 3)); g.setAttribute('tono', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('largo', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); this.zoom(); this.repintar();
  }
}
