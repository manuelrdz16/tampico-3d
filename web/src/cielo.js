// Cielo, bruma y tinte del suelo: tres cuadros de pantalla completa que se dibujan antes que la ciudad.
import * as THREE from 'three';
export const CIELO = { uAlto: { value: new THREE.Color('#3f8ad4') }, uHor: { value: new THREE.Color('#cfe5f1') }, uSolDir: { value: new THREE.Vector3(0, 1, 0) }, uSolCol: { value: new THREE.Color('#fff') }, uNoche: { value: 0 }, uNiebla: { value: 5e-5 }, uSuelo: { value: new THREE.Color('#fff') }, uT: { value: 0 } };
const esq = { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, frente = { value: new THREE.Vector3() }, ojo = { value: new THREE.Vector3() };
const V = /* glsl */`uniform vec3 uEsq[4]; varying vec3 vDir; void main() { int i = int( position.z + .5 ); vDir = uEsq[ i ]; gl_Position = vec4( position.xy, 1., 1. ); }`;
const u = { ...CIELO, uEsq: esq, uFrente: frente, uOjo: ojo };
export const FUNCION_CIELO = /* glsl */`
float hc( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float nc( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( hc( i ), hc( i + vec2( 1, 0 ) ), f.x ), mix( hc( i + vec2( 0, 1 ) ), hc( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fbm( vec2 p ) { float s = 0., a = .5; for ( int i = 0; i < 5; i++ ) { s += a * nc( p ); p = p * 2.03 + 17.; a *= .5; } return s; }
vec3 cielo( vec3 d ) {
  float y = max( d.y, 0. ); vec3 c = mix( uHor, mix( uHor, uAlto, .75 ), 1. - exp( - y * 13. ) ); c = mix( c, uAlto, 1. - exp( - y * 2.6 ) ); float s = max( 0., dot( d, uSolDir ) ), dia = 1. - uNoche;
  c += uSolCol * ( .22 * pow( s, 10. ) + .35 * pow( s, 90. ) ) * ( .25 + .75 * dia ) * step( - .06, uSolDir.y ); 
  if ( y > .012 ) { vec2 p = d.xz / ( y + .09 ) * 1.35 + vec2( uT * .004, uT * .0015 ); float n = fbm( p ), n2 = fbm( p + uSolDir.xz * .22 ), k = smoothstep( .5, .78, n ) * smoothstep( .012, .11, y ); vec3 nube = mix( uHor * .82 + uAlto * .06, vec3( 1. ) * ( .35 + .65 * dia ) * mix( vec3( 1. ), uSolCol * .5 + .5, .6 ), clamp( .55 + ( n - n2 ) * 3.2, 0., 1. ) ); c = mix( c, nube, k * mix( .75, .22, uNoche ) );
    if ( uNoche > .5 ) { vec2 e = d.xz / ( y + .35 ) * 170.; float h = hc( floor( e ) ); c += vec3( .8, .88, 1. ) * step( .9965, h ) * smoothstep( .45, .0, length( fract( e ) - .5 ) ) * ( uNoche - .5 ) * 1.6 * smoothstep( .05, .4, y ) * ( 1. - k ); } }
  c += uSolCol * smoothstep( .99985, .99996, s ) * 4. * step( - .02, uSolDir.y ) * step( .0002, d.y ); return c; }
`;
const SRGB = /* glsl */`vec3 aSRGB( vec3 c ) { return mix( c * 12.92, 1.055 * pow( max( c, vec3( 0. ) ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, c ) ); }`;
const PARS = /* glsl */`uniform vec3 uAlto, uHor, uSolDir, uSolCol, uSuelo, uFrente, uOjo; uniform float uNoche, uNiebla, uT; varying vec3 vDir;` + SRGB;
function cuadro(orden, frag, m) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 1, 1, 1, 2, -1, 1, 3], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: PARS + frag, depthWrite: false, depthTest: false, toneMapped: false, ...m })); o.renderOrder = orden; o.frustumCulled = false; o.matrixAutoUpdate = false; return o;
}
const conservaAlfa = { blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
/** Multiplica el mapa base por la luz del momento */
export const tinte = () => cuadro(-100, /* glsl */`void main() { if ( vDir.y > 0. ) discard; gl_FragColor = vec4( uSuelo, 1. ); }`, { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, ...conservaAlfa });
/** Bruma del suelo, con la misma fórmula que la niebla de los edificios */
export const bruma = () => cuadro(-90, FUNCION_CIELO + /* glsl */`void main() { if ( vDir.y > 0. ) discard; vec3 d = normalize( vDir ); float t = ( uOjo.y - 6. ) / max( - d.y, 1e-5 ), z = t * dot( d, uFrente ), f = 1. - exp( - uNiebla * uNiebla * z * z ); gl_FragColor = vec4( aSRGB( min( cielo( normalize( vec3( d.x, .0001, d.z ) ) ), vec3( 1. ) ) ), f ); }`, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...conservaAlfa });
export const boveda = () => cuadro(-80, FUNCION_CIELO + /* glsl */`void main() { vec3 d = normalize( vDir ); gl_FragColor = vec4( aSRGB( cielo( d.y < 0. ? normalize( vec3( d.x, .0001, d.z ) ) : d ) ), 1. ); }`, { depthTest: true, depthFunc: THREE.LessEqualDepth });
const a4 = new THREE.Vector4();
/** Rayos de las cuatro esquinas de la pantalla a partir de la inversa de proyección por vista */
export function apuntar(inv, camara) {
  const e = camara.matrixWorld.elements; ojo.value.set(e[12], e[13], e[14]); frente.value.set(-e[8], -e[9], -e[10]).normalize();
  for (const [i, x, y] of [[0, -1, -1], [1, 1, -1], [2, 1, 1], [3, -1, 1]]) { a4.set(x, y, 1, 1).applyMatrix4(inv); esq.value[i].set(a4.x / a4.w - ojo.value.x, a4.y / a4.w - ojo.value.y, a4.z / a4.w - ojo.value.z).multiplyScalar(1e-3); }
}
export const OJO = ojo.value, FRENTE = frente.value, ESQUINAS = esq.value;
