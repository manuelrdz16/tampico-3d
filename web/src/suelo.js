// Suelo entre los edificios visto de cerca: tierra, pasto seco o verde y firme de cemento, con relieve que responde al sol.
// Cuánta planta y qué tan clara es la tierra se lee de la imagen Sentinel-2 del atlas (10 m por pixel). Las manchas menores a 10 m son dibujo.
import * as THREE from 'three';
import { tesela } from './datos.js';
import { lado, esquinaX, esquinaZ, rango, OX, OY, E } from './marco.js';
import { CIELO } from './cielo.js';
import { TEXTURA } from './textura.js';
import { RELIEVE } from './relieves.js';
const Z = 14, K = 2 ** Z, L = 256, N = 3;
const VERT = /* glsl */`varying vec2 vL; varying vec2 vS; void main() { vL = position.xz * 2.; vS = ( modelMatrix * vec4( position, 1. ) ).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }`;
const FRAG = /* glsl */`
varying vec2 vL; varying vec2 vS; uniform highp sampler2D uRuido; uniform highp sampler2DArray uRelieve; uniform sampler2D uSat; uniform vec3 uCaja; uniform float uPiso; uniform vec3 uSolDir; uniform float uNoche;
void main() {
  float mp = min( length( dFdx( vS ) ), length( dFdy( vS ) ) ), ve = uPiso * ( 1. - smoothstep( .2, .75, mp ) ) * ( 1. - smoothstep( .62, .95, length( vL ) ) );
  vec3 S = uCaja.z > 0. ? texture( uSat, ( vS - uCaja.xy ) / uCaja.z ).rgb : vec3( .62, .6, .55 ); vec4 T = texture( uRuido, vS * .023 ), F = texture( uRuido, vS.yx * .131 ); float A = texture( uRuido, vS * .0083 + .37 ).r;
  float claro = ( S.r + S.g + S.b ) / 3., verde = smoothstep( - .025, .09, S.g - max( S.r, S.b ) ), n = ( T.r - .5 ) * .75 + ( F.r - .5 ) * .55, pasto = smoothstep( .4, .62, .16 + verde * .72 + n ), firme = ( 1. - pasto ) * smoothstep( .5, .525, .44 + ( claro - .55 ) * .3 - verde * .45 + ( A - .5 ) * .8 + ( T.r - .5 ) * .3 + ( F.r - .5 ) * .05 );
  vec4 M = texture( uRelieve, vec3( vS / 2.7, firme > .5 ? 6. : 7. ) );
  vec3 tierra = mix( vec3( .77, .715, .635 ), vec3( .93, .89, .815 ), smoothstep( .3, .8, claro + ( F.r - .5 ) * .35 ) ), mata = mix( vec3( .73, .69, .43 ), vec3( .5, .6, .32 ), smoothstep( .25, .95, verde + ( T.g - .5 ) * .7 ) );
  vec3 c = mix( tierra, mata * ( .84 + .36 * F.g ), pasto * .92 ); c = mix( c, vec3( .84, .845, .85 ) * ( .93 + .12 * T.g ), firme ); c *= 1. - .2 * firme * F.a;
  c *= 1. + ( M.b - .5 ) * mix( .42, .16, firme ); vec2 q = M.rg * 2. - 1.; c *= 1. + clamp( dot( q, uSolDir.xz ) / max( uSolDir.y, .4 ), - .5, .5 ) * mix( .55, .3, firme ) * ( 1. - uNoche ); c *= mix( vec3( 1. ), vec3( 1., .83, .6 ), uNoche * .85 );
  gl_FragColor = vec4( mix( vec3( 1. ), clamp( c, 0., 1. ), ve ), 1. ); }`;

export class Suelo {
  /** receptor: la malla de sombras de la escena; el suelo usa su misma geometría, que ya sigue al relieve. */
  constructor(receptor) {
    this.receptor = receptor; this.lienzo = null; this.clave = ''; this.r = rango(Z); this.S = lado(Z); this.u = { ...TEXTURA, ...RELIEVE, uSolDir: CIELO.uSolDir, uNoche: CIELO.uNoche, uSat: { value: null }, uCaja: { value: new THREE.Vector3() } };
    // Multiplica lo que pintó el mapa, así parques, vías y pistas conservan su color; donde hay pavimento (esténcil en 1) no entra
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 1 });
    this.malla = new THREE.Mesh(receptor.geometry, m); this.malla.frustumCulled = false; this.malla.matrixAutoUpdate = false; this.malla.renderOrder = 5; this.alCambiar = () => { };
  }
  actualizar(foco) {
    this.malla.matrix.copy(this.receptor.matrix); this.malla.matrixWorld.copy(this.receptor.matrix); const cx = Math.floor((foco.x * E + OX) * K), cy = Math.floor((foco.z * E + OY) * K), k = cx + '/' + cy; if (k === this.clave || this.pide) return; this.clave = k; this.pide = true; this.armar(cx, cy).catch(e => console.warn('suelo', e)).finally(() => { this.pide = false; this.alCambiar(); });
  }
  async armar(cx, cy) {
    const c = document.createElement('canvas'); c.width = c.height = L * N; const g = c.getContext('2d'); g.fillStyle = '#9e998c'; g.fillRect(0, 0, L * N, L * N); let hubo = 0;
    await Promise.all(Array.from({ length: N * N }, async (_, i) => { const x = cx - 1 + i % N, y = cy - 1 + (i / N | 0); if (x < this.r[0] || y < this.r[1] || x > this.r[2] || y > this.r[3]) return; const d = await tesela('satelite', Z, x, y); if (!d) return; const b = await createImageBitmap(new Blob([d])); g.drawImage(b, i % N * L, (i / N | 0) * L, L, L); b.close?.(); hubo++; })); if (!hubo) return;
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; this.u.uSat.value?.dispose(); this.u.uSat.value = t; this.u.uCaja.value.set(esquinaX(Z, cx - 1), esquinaZ(Z, cy - 1), this.S * N);
  }
}
