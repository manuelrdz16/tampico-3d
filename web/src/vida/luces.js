// Puntos de luz con destello: balizas, luces de navegación y de avión. Un solo dibujo para todos.
import * as THREE from 'three';
export class Destellos {
  constructor(max = 200) {
    this.max = max; this.n = 0; const g = new THREE.BufferGeometry(); this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 4); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); this.u = { uP: { value: 900 }, uMin: { value: 2.4 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'attribute vec4 aC; varying vec3 vC; uniform float uP, uMin; void main(){ vec4 m = viewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * m; float d = - m.z; vC = aC.rgb; gl_PointSize = aC.w <= 0. ? 0. : clamp( uP * aC.w / max( d, 1. ), uMin * min( 1., aC.w * .5 + .4 ) * 2., 90. ); }',
      fragmentShader: 'varying vec3 vC; void main(){ float r = length( gl_PointCoord - .5 ) * 2.; float a = exp( - r * r * 5. ) * 1.1 + smoothstep( .32, .1, r ); a *= step( r, 1. ); if( a < .01 ) discard; gl_FragColor = vec4( vC * a, 1. ); }' }));
    this.o.frustumCulled = false; this.o.renderOrder = 31; this.o.name = 'destellos';
  }
  iniciar(alto, fov, ojo) { this.ojoX = ojo.x; this.ojoZ = ojo.z; this.n = 0; this.u.uP.value = alto / (2 * Math.tan(fov / 2)); this.u.uMin.value = alto / 520; }
  /** tam: metros que mide el halo. k: brillo 0..1 */
  poner(x, y, z, color, tam, k = 1) { if (k <= .01 || this.n >= this.max) return; const i = this.n++, c = C[color] ??= new THREE.Color(color); this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.c[i * 4] = c.r * k; this.c[i * 4 + 1] = c.g * k; this.c[i * 4 + 2] = c.b * k; this.c[i * 4 + 3] = tam; }
  cerrar() { const g = this.o.geometry; g.setDrawRange(0, this.n); this.o.visible = this.n > 0; g.attributes.position.needsUpdate = g.attributes.aC.needsUpdate = true; }
}
const C = {};
