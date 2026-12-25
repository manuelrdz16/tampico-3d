// Acabados de las tiendas en un solo material, con la misma luz, niebla y desgaste que los edificios. La clase de cada cara va en el alfa del color.
import * as THREE from 'three';
import { CIELO } from '../cielo.js';
import { TEXTURA } from '../textura.js';
import { CADENAS, LETRAS } from './forma.js';

const FRAG = /* glsl */`
#include <color_fragment>
{
  int k = int( vClase + .5 ); vec3 c = vTono; float mp = max( length( dFdx( vPosM ) ), length( dFdy( vPosM ) ) ), v = vUV.y, u = vUV.x, dv = max( fwidth( v ), 1e-4 ), du = max( fwidth( u ), 1e-4 ); bool piso = abs( vNorM.y ) > .6;
  if ( k > 15 ) { // letrero: panel de color con el nombre en la letra del atlas
    float m = texture( uRotulos, vUV ).r; vec3 l = uLetras[ k - 16 ]; c = mix( c, l, m ); totalEmissiveRadiance += uNoche * c * ( .3 + .75 * m );
  } else {
    vec4 T = texture( uRuido, piso ? vPosM.xz * .045 : vec2( ( abs( vNorM.x ) > abs( vNorM.z ) ? vPosM.z : vPosM.x ) * .06, vPosM.y * .05 ) ), F = texture( uRuido, piso ? vPosM.xz * .31 : vec2( u, v ) * .41 ); float det = uDetalle * ( 1. - smoothstep( .1, .35, mp ) );
    if ( k == 1 || k == 10 ) {
      vec3 V = normalize( cameraPosition - vPosM ), N = normalize( vNorM ); if ( dot( V, N ) < 0. ) N = - N; vec3 R = reflect( - V, N ); float fr = .07 + .7 * pow( 1. - clamp( dot( V, N ), 0., 1. ), 4. );
      if ( k == 1 ) { // cancel de tienda: hojas de 1.6 m, travesaño, y adentro anaqueles que apenas se ven
        float a = max( franja( fract( u / 1.6 ), 0., .035, du / 1.6 ), franja( v, 2.42, 2.5, dv ) ), an = franja( fract( v / .42 ), .0, .7, dv / .42 ) * step( .5, v ) * step( v, 2.2 ); vec2 q = vec2( floor( u / .55 ), floor( v / .42 ) ); float h = azar( q + floor( vPosM.xz * .02 ) );
        vec3 prod = mix( vec3( .05, .07, .08 ), mix( vec3( .3, .2, .12 ), vec3( .12, .22, .26 ), step( .5, h ) ) * ( .5 + .6 * h ), an * .75 * det ); c = mix( prod + vec3( .03, .04, .045 ), vec3( .42, .44, .44 ), a );
        vec3 cie = mix( uHor, uAlto, clamp( R.y * 2.2, 0., 1. ) ) * ( 1. - .6 * smoothstep( 0., - .25, R.y ) ); totalEmissiveRadiance += ( 1. - a ) * ( fr * cie * .8 * ( 1. - uNoche ) + uNoche * ( vec3( .92, .93, .86 ) * .62 + prod * 1.5 ) );
      } else { // celosía vertical de fachada
        float a = franja( fract( u / 1.2 ), 0., .38, du / 1.2 ), b = franja( fract( v / 4.2 ), 0., .04, dv / 4.2 ); c = mix( vec3( .11, .14, .16 ), c, max( a, b ) ); totalEmissiveRadiance += uNoche * ( 1. - max( a, b ) ) * vec3( 1., .8, .55 ) * .3 + ( 1. - max( a, b ) ) * fr * uHor * .5 * ( 1. - uNoche ); }
    } else {
      if ( k == 2 ) { c *= 1. - .16 * franja( fract( ( piso ? u : u ) / .5 ), 0., .4, du / .5 ); if ( ! piso ) { c *= 1. - .2 * franja( fract( v / 3.1 ), 0., .02, dv / 3.1 ); c = mix( c, c * vec3( .8, .68, .55 ), smoothstep( .66, .85, T.b ) * .35 ); } }
      else if ( k == 3 ) { vec2 q = vec2( u / 3.05, v / 1.45 ); float j = max( franja( fract( q.x ), 0., .018, du / 3.05 ), franja( fract( q.y ), 0., .035, dv / 1.45 ) ); c *= 1. - .2 * j; c *= .965 + .07 * azar( mod( floor( q ), 377. ) + floor( vTono.xy * 9. ) ) * ( 1. - smoothstep( .3, .9, dv / 1.45 ) ); }
      else if ( k == 4 ) { float r = franja( fract( u / 1.9 ), 0., .03, du / 1.9 ); c *= 1. - .1 * r; c *= .95 + .1 * T.r; c *= 1. - .1 * smoothstep( .6, .66, T.g ); }
      else if ( k == 7 ) c *= 1. - .3 * franja( fract( v / .3 ), 0., .22, dv / .3 );
      else if ( k == 8 ) { // niveles abiertos: antepecho de concreto y hueco en sombra con columnas
        float y = fract( v / 3.5 ), h = step( 0., v ) * step( v, 10.5 ) * franja( y, .33, .9, dv / 3.5 ) * ( 1. - franja( fract( u / 8. ), 0., .075, du / 8. ) ); c = mix( c, vec3( .07, .07, .068 ) * ( .6 + 1.2 * smoothstep( .9, .33, y ) ), h ); c *= 1. - .12 * franja( y, .3, .33, dv / 3.5 ); totalEmissiveRadiance += uNoche * h * vec3( .85, .8, .62 ) * .42 * smoothstep( .2, 1., y ); }
      else if ( k == 9 ) { c = mix( c, vec3( .86, .92, .93 ), .4 ) * ( .92 + .12 * T.r ); totalEmissiveRadiance += uNoche * c * .55; }
      if ( k != 9 ) { float s = ( T.r - .5 ) * ( k == 4 ? .1 : .2 ) + ( F.g - .5 ) * .09 * det - ( piso ? 0. : .16 * smoothstep( .55, .85, T.b ) * step( v, 8.9 ) ); c *= 1. + s * uDetalle; }
      if ( k == 6 ) totalEmissiveRadiance += uNoche * c * .5; else if ( k != 9 && ! piso ) { c *= v > 8.9 ? 1. : mix( .76, 1., smoothstep( - .4, 2.6, v ) ); totalEmissiveRadiance += uNoche * c * vec3( 1., .8, .55 ) * .3 * smoothstep( 9., 0., v ); } else if ( k != 9 ) totalEmissiveRadiance += uNoche * c * .025;
    }
  }
  if ( uModo > 0 ) { vec3 g = uModo == 1 ? rampaAltura( vAlto ) : uModo == 2 ? vec3( .56, .57, .57 ) : uModo == 3 ? uUso[ 2 ] : vec3( .78, .76, .72 ); c = g * ( .86 + .14 * dot( c, vec3( .33 ) ) ); totalEmissiveRadiance = c * uNoche * .35; }
  diffuseColor.rgb = c;
}`;

/** Una hoja con todos los nombres en la letra del atlas. Un canal: qué tanto es letra. */
export function rotulos() {
  const ids = Object.keys(CADENAS), W = 1024, FILA = 64, R = {}; const c = Object.assign(document.createElement('canvas'), { width: W, height: 1024 }), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.font = '700 50px "Atlas Negrita", "Figtree", sans-serif'; g.textBaseline = 'middle'; let x = 0, y = 0;
  for (const id of ids) { const t = CADENAS[id].n, w = Math.ceil(g.measureText(t).width) + 20; if (x + w > W) { x = 0; y += FILA; } g.fillText(t, x + 10, y + FILA / 2 + 2); R[id] = { a: w / FILA, uv: [x / W, 1 - (y + FILA) / 1024, (x + w) / W, 1 - y / 1024] }; x += w; }
  const h = 2 ** Math.ceil(Math.log2(y + FILA)), d = g.getImageData(0, 0, W, h).data, p = new Uint8Array(W * h); for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) p[(h - 1 - j) * W + i] = d[(j * W + i) * 4 + 3]; for (const r of Object.values(R)) { const q = r.uv; q[1] = 1 - (1 - q[1]) * 1024 / h; q[3] = 1 - (1 - q[3]) * 1024 / h; }
  const t = new THREE.DataTexture(p, W, h, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return { R, t };
}

export function material(u, textura) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), U = { uNoche: CIELO.uNoche, uAlto: CIELO.uAlto, uHor: CIELO.uHor, uRuido: TEXTURA.uRuido, uDetalle: TEXTURA.uDetalle, uRotulos: { value: textura }, uLetras: { value: LETRAS.map(c => new THREE.Color(c)) }, uModo: u.uModo, uAltura: u.uAltura, uCortes: u.uCortes, uUso: u.uUso };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tono; attribute vec2 medida; attribute float alto; flat varying float vClase; flat varying vec3 vTono; varying vec2 vUV; varying vec3 vPosM; varying vec3 vNorM; flat varying float vAlto;').replace('#include <project_vertex>', '#include <project_vertex>\nvPosM = ( modelMatrix * vec4( transformed, 1. ) ).xyz; vNorM = normal; vUV = medida; vClase = tono.a; vTono = pow( tono.rgb / 255., vec3( 2.2 ) ); vAlto = alto * .25;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
flat varying float vClase; flat varying vec3 vTono; varying vec2 vUV; varying vec3 vPosM; varying vec3 vNorM; flat varying float vAlto; uniform float uNoche; uniform vec3 uAlto; uniform vec3 uHor; uniform highp sampler2D uRuido; uniform sampler2D uRotulos; uniform float uDetalle; uniform vec3 uLetras[${LETRAS.length}]; uniform int uModo; uniform vec3 uAltura[6]; uniform float uCortes[6]; uniform vec3 uUso[11];
float azar( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float franja( float x, float a, float b, float w ) { float s = clamp( ( x - a ) / w + .5, 0., 1. ) * clamp( ( b - x ) / w + .5, 0., 1. ); return mix( s, b - a, smoothstep( .45, 1.1, w ) ); }
vec3 rampaAltura( float h ) { vec3 c = uAltura[0]; for ( int i = 1; i < 6; i++ ) c = mix( c, uAltura[i], smoothstep( uCortes[i-1], uCortes[i], h ) ); return c; }`).replace('#include <color_fragment>', FRAG); }; m.customProgramCacheKey = () => 'tienda'; return m;
}

// ---------- suelo del estacionamiento: asfalto, cajones pintados y camellones, bajo los nombres de las calles
export function suelo() {
  return new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp, uniforms: { uRuido: TEXTURA.uRuido, uNoche: CIELO.uNoche },
    vertexShader: /* glsl */`attribute vec3 piso; varying vec3 vP; varying vec2 vM; void main() { vP = piso; vec4 w = modelMatrix * vec4( position, 1. ); vM = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform highp sampler2D uRuido; uniform float uNoche; varying vec3 vP; varying vec2 vM;
float franja( float x, float a, float b, float w ) { float s = clamp( ( x - a ) / w + .5, 0., 1. ) * clamp( ( b - x ) / w + .5, 0., 1. ); return mix( s, b - a, smoothstep( .45, 1.1, w ) ); }
void main() { float mp = min( length( dFdx( vM ) ), length( dFdy( vM ) ) ), a = 1. - smoothstep( .55, 1.6, mp ); if ( a < .01 ) discard; vec4 T = texture( uRuido, vM * .021 ), F = texture( uRuido, vM * .17 ); vec3 c = mix( vec3( .56, .55, .535 ), vec3( .64, .625, .6 ), clamp( T.r * 1.6 - .3, 0., 1. ) ); c *= .955 + .09 * F.g; c *= 1. - .2 * F.a * step( .5, T.r ) * ( 1. - smoothstep( .05, .2, mp ) );
  if ( vP.z > .5 && vP.z < 1.5 ) { vec2 w = max( fwidth( vP.xy ), vec2( 1e-4 ) ); float r = max( franja( fract( vP.x + .5 ), .478, .522, w.x ), franja( vP.y, 4.86, 4.98, w.y ) ); c *= 1. - .1 * smoothstep( 1.6, .2, length( vec2( ( fract( vP.x ) - .5 ) * 2.6, ( vP.y - 3.4 ) * .7 ) ) ) * T.g * 1.6; c = mix( c, vec3( .93, .92, .88 ), r * .82 * ( .55 + .45 * smoothstep( .3, .5, F.r ) ) ); }
  else if ( vP.z > 1.5 ) { vec2 w = max( fwidth( vP.xy ), vec2( 1e-4 ) ); float b = min( min( vP.x, 1. - vP.x ) * 1.5, min( vP.y, 5. - vP.y ) ); c = mix( vec3( .82, .8, .74 ), mix( vec3( .4, .5, .28 ), vec3( .52, .55, .36 ), T.g ), smoothstep( .1, .22, b ) ); }
  vec2 q = ( fract( vM / 27. ) - .5 ) * 27.; c = mix( c, c * mix( vec3( .95, .82, .62 ), vec3( 1.75, 1.6, 1.3 ), smoothstep( 13., 0., length( q ) ) ), uNoche ); gl_FragColor = vec4( c, a ); }` });
}
