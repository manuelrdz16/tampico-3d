// Edificios: teselas z14 con todo el detalle cerca y teselas z13 con los grandes a lo lejos.
import * as THREE from 'three';
import { tesela, hay } from './datos.js';
import { pedir, avisar } from './hilo.js';
import { E, OX, OY, lado, esquinaX, esquinaZ, rango } from './marco.js';
import { CIELO, OJO } from './cielo.js';
import { TEXTURA } from './textura.js';
import { RELIEVE, BRILLO, METROS } from './relieves.js';

export const PALETA = {
  altura: ['#f3ead2', '#f2cf8f', '#eea15f', '#dd6a45', '#a93a45', '#5b2550'],
  alturaCortes: [3, 6, 10, 16, 28, 50],
  uso: ['#d8d3c8', '#f0d9a8', '#e4572e', '#7a6a8a', '#3a86a8', '#d1495b', '#c9a227', '#2f6f73', '#ef8aa0', '#8a8f98', '#5f9ea0'],
  crecimiento: ['#d9d3c5', '#fde0a2', '#fbc66e', '#f7a24c', '#ef7a3b', '#e0502f', '#bd2c3a', '#841d49'],
};
export const MODOS = { ciudad: 0, altura: 1, crecimiento: 2, uso: 3, maqueta: 4 };
const colores = l => l.map(c => new THREE.Color(c));

const VERT_PARS = /* glsl */`
attribute vec4 muro; attribute vec4 tinte; attribute vec4 dato;
uniform vec2 uFoco; uniform float uRadio;
varying vec2 vUV; varying vec3 vPosM; varying vec3 vNorM; flat varying vec4 vInfo; flat varying vec4 vDato; flat varying vec3 vTinte;
`;
const VERT = /* glsl */`
#include <begin_vertex>
vUV = vec2( muro.x, muro.w ) * .1; vInfo = vec4( muro.y * .1, muro.z * .1, tinte.a, normal.y > .5 ? 1. : 0. );
vTinte = pow( tinte.rgb, vec3( 2.2 ) ); vDato = vec4( dato.x, mod( dato.y, 128. ), dato.z, dato.w / 255. );
{ vec4 w = modelMatrix * vec4( transformed, 1. ); float d = distance( w.xz, uFoco ), k = dato.y > 127.5 ? smoothstep( uRadio, uRadio * .8, d ) : 1.; transformed.y -= ( muro.w + 25. ) * ( 1. - k ); }
`;
const VERT_FIN = /* glsl */`
#include <project_vertex>
vPosM = ( modelMatrix * vec4( transformed, 1. ) ).xyz; vNorM = normalize( mat3( modelMatrix ) * vec3( objectNormal.x, objectNormal.y * .1, objectNormal.z ) );
`;
const FRAG_PARS = /* glsl */`
varying vec2 vUV; varying vec3 vPosM; varying vec3 vNorM; flat varying vec4 vInfo; flat varying vec4 vDato; flat varying vec3 vTinte;
uniform float uNoche; uniform highp sampler2D uRuido; uniform float uDetalle; uniform int uModo; uniform vec3 uAltura[6]; uniform float uCortes[6]; uniform vec3 uUso[11]; uniform vec3 uAnios[8]; uniform float uFiltro; uniform vec3 uAlto; uniform vec3 uHor; uniform vec3 uSolDir; uniform vec3 uSolCol; uniform highp sampler2DArray uRelieve; uniform float uFino; uniform float uBrilla; uniform float uCuarto;
float azar( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
// franja a..b dentro de una celda periódica, con filtro de caja del ancho del pixel; de lejos da el promedio
float franja( float x, float a, float b, float w ) { float s = clamp( ( x - a ) / w + .5, 0., 1. ) * clamp( ( b - x ) / w + .5, 0., 1. ); return mix( s, b - a, smoothstep( .45, 1.1, w ) ); }
// lo mismo para algo que no se repite
float tramo( float x, float a, float b, float w ) { return clamp( ( x - a ) / w + .5, 0., 1. ) * clamp( ( b - x ) / w + .5, 0., 1. ); }
float borde( float x, float a, float w ) { return clamp( ( x - a ) / w + .5, 0., 1. ); }
float caja( float x, float a, float b ) { return step( a, x ) * step( x, b ); }
${BRILLO}
#ifndef LEJOS
const vec2 METROS_CAPA[8] = vec2[8]( ${METROS.map(m => `vec2( ${m[0].toFixed(2)}, ${m[1].toFixed(2)} )`).join(', ')} );
/* Un cuarto detrás de cada ventana, trazado con el rayo de la vista. p: punto del vidrio en metros desde la esquina baja del cuarto; D: ancho y alto; d: rayo (a lo ancho, hacia arriba, hacia adentro).
   Contesta el color en rgb y qué tan alumbrado queda ese punto en a. Es dibujo: nadie midió estos interiores. */
vec4 cuarto( vec2 p, vec2 D, vec3 d, float h, float h2, int uso, float foco ) {
  float P = uso == 1 ? 5.5 : uso == 2 ? 6. : 3. + 1.6 * h2; d = vec3( abs( d.x ) < 1e-3 ? 1e-3 : d.x, abs( d.y ) < 1e-3 ? 1e-3 : d.y, max( d.z, .02 ) );
  vec3 k = vec3( ( step( 0., d.x ) * D.x - p.x ) / d.x, ( step( 0., d.y ) * D.y - p.y ) / d.y, P / d.z ); float t = min( k.x, min( k.y, k.z ) ); vec3 q = vec3( p, 0. ) + d * t, c, pared = uso > 0 ? mix( vec3( .66, .65, .6 ), vec3( .5, .57, .6 ), h ) : h < .3 ? vec3( .66, .6, .47 ) : h < .55 ? vec3( .42, .56, .52 ) : h < .8 ? vec3( .68, .66, .62 ) : vec3( .6, .4, .32 ); float som = 1.;
  if ( t == k.z || uso == 1 && t == k.x ) { c = pared; float x = q.x / D.x; if ( uso == 1 ) { vec2 g = vec2( ( t == k.z ? q.x : q.z + 7. ) * 3.2, q.y * 2.3 ); float hp = azar( floor( g ) + h * 57. ), e = step( .12, fract( g.y ) ) * step( .1, fract( g.x ) ) * step( q.y, 2.1 ); c = mix( pared * .5, mix( vec3( .55, .16, .09 ), mix( vec3( .1, .3, .45 ), vec3( .7, .6, .3 ), step( .4, hp ) ), step( .25, hp ) ) * ( .5 + .6 * fract( hp * 7. ) ), e ); }
    else { float x0 = .1 + .5 * h2; c = mix( c, vec3( .27, .17, .1 ), caja( x, x0, x0 + .75 / D.x ) * step( q.y, 2.05 ) ); float y0 = fract( h2 * 5. ) * .5 + .05; c = mix( c, mix( vec3( .12, .22, .3 ), vec3( .6, .45, .2 ), fract( h * 9. ) ), caja( x, y0, y0 + .22 ) * caja( q.y, 1.35, 1.95 ) * step( .4, fract( h * 5. ) ) ); } som = .85; }
  else if ( t == k.y ) { c = d.y < 0. ? ( uso == 0 ? mix( vec3( .5, .42, .32 ), vec3( .34, .2, .13 ), step( .5, h2 ) ) : vec3( .5, .49, .46 ) ) * ( .85 + .15 * mod( floor( q.x * 2.2 ) + floor( q.z * 2.2 ), 2. ) ) : vec3( .74, .73, .7 ); if ( d.y > 0. && uso == 0 ) { vec2 lz = q.xz - vec2( D.x, P ) * .5; float rl = length( lz ), an = atan( lz.y, lz.x ); c *= .8 + .2 * smoothstep( .0, .06, abs( fract( q.z / 1.1 ) - .5 ) ); if ( h2 < .5 ) c = mix( c, vec3( .3, .22, .15 ), caja( rl, .1, .62 ) * step( .55, cos( an * 4. + h * 6. ) ) ); som = rl < .13 ? 1.2 + 4. * foco : 1. - .3 * foco * smoothstep( .3, 1.8, rl ); } if ( d.y > 0. && uso > 0 ) som = 1. + 5. * foco * caja( fract( q.x / 1.6 ), .3, .7 ) * caja( fract( q.z / 1.9 ), .35, .55 ); }
  else c = pared * .84;
  float zm = P * ( uso == 1 ? .4 : .62 ), tm = zm / d.z; if ( tm < t ) { vec2 m = p + d.xy * tm; float x = m.x / D.x, f = fract( h * 23. ), a = uso == 1 ? .95 * caja( x, .08, .7 ) : uso == 2 ? .74 * caja( fract( x * 2. ), .1, .8 ) + .38 * caja( fract( x * 2. ), .32, .56 ) : f < .4 ? .42 * caja( x, .12, .8 ) + .4 * caja( x, .16, .76 ) : f < .7 ? 1.9 * caja( x, .55, .92 ) : .74 * caja( x, .2, .75 );
    if ( m.y < a ) { q = vec3( m, zm ); c = uso == 1 ? vec3( .42, .3, .2 ) * ( 1. + .5 * step( .88, m.y ) ) : uso == 2 ? ( m.y > .72 ? vec3( .05, .06, .07 ) : vec3( .46, .4, .33 ) ) : f < .4 ? mix( vec3( .32, .12, .1 ), vec3( .16, .26, .3 ), step( .5, h2 ) ) : vec3( .3, .2, .13 ); som = .9; } }
  vec3 l = q - vec3( D.x * .5, D.y - .35, P * .5 ); return vec4( c, som * mix( exp( - q.z * .42 ) * ( .45 + .55 * smoothstep( 0., 1.4, q.y ) ), 1.25 / ( 1. + dot( l, l ) * .22 ), foco ) );
}
#endif
vec3 rampaAltura( float h ) { vec3 c = uAltura[0]; for ( int i = 1; i < 6; i++ ) c = mix( c, uAltura[i], smoothstep( uCortes[i-1], uCortes[i], h ) ); return c; }
`;
const FRAG = /* glsl */`
#include <color_fragment>
vec2 mUV = vec2( 0. ), mN = vec2( 0. ); float mAsp = 1., mMet = 0., mFu = 0.; int mCapa = 0; vec3 mT = vec3( 1., 0., 0. ), mB = vec3( 0., 1., 0. ); // material de este punto: capa de relieve, aspereza, metal
{
  float L = vInfo.x, H = vInfo.y, sem = vInfo.z, v = vUV.y, u = vUV.x, rs = vDato.w; int tipo = int( vDato.z ) / 4; vec3 c = vTinte, luzVentana = vec3( 0. ); float vidrio = 0.;
  if ( uModo == 1 ) c = rampaAltura( H ); else if ( uModo == 2 ) c = vDato.y < .5 ? vec3( .56, .57, .57 ) : uAnios[ clamp( int( vDato.y ) - 6, 0, 7 ) ]; else if ( uModo == 3 ) c = uUso[ clamp( int( vDato.x ), 0, 10 ) ]; else if ( uModo == 4 ) c = mix( vec3( .78, .76, .72 ), c, .12 );
  bool datos = uModo > 0; float fuerza = datos ? .4 : 1.;
  // mp: metros por pixel. det: cuánto detalle fino cabe; a unos 400 m ya es cero y no se calcula
  float mp = max( length( dFdx( vPosM ) ), length( dFdy( vPosM ) ) );
#ifdef LEJOS
  const float det = 0.;
#else
  float det = datos ? 0. : uDetalle * ( 1. - smoothstep( .07, .2, mp ) );
#endif
  if ( vInfo.w > .5 ) { // azotea
    float ca = cos( vInfo.x * .01 ), sa = sin( vInfo.x * .01 ); vec2 q = vec2( ca * vPosM.x + sa * vPosM.z, ca * vPosM.z - sa * vPosM.x ), w = max( fwidth( q ), vec2( 1e-4 ) ) * uFiltro; vec4 T = texture( uRuido, q * .043 + sem ), F;
    c *= mix( 1., .82 + .3 * T.r, fuerza );
    mT = vec3( ca, 0., sa ); mB = vec3( - sa, 0., ca ); mUV = q; mCapa = 6; mFu = .8;
    if ( tipo == 2 && ! datos ) { // lámina: canales, traslapes, hojas translúcidas y óxido
      F = textureLod( uRuido, q.yx * vec2( .057, .0123 ) + sem * 3., log2( max( mp * 9., 1. ) ) );      c *= 1. - .13 * franja( fract( q.y / .45 ), 0., .3, w.y / .45 ); c *= 1. - .2 * franja( fract( q.x / 6.1 + sem ), 0., .02, w.x / 6.1 ); mUV = q.yx; { vec3 b = mT; mT = mB; mB = b; } mCapa = 4; mMet = 1.; mFu = .75; mAsp = .5 + .3 * T.r; vec2 hoja = vec2( floor( q.y / .9 ), floor( q.x / 6.1 + sem ) ), hw = w.yx / vec2( .9, 6.1 ); float h = azar( mod( hoja, 733. ) ), lejos = smoothstep( .35, .9, max( hw.x, hw.y ) );
      c *= mix( .95 + .1 * h, 1., lejos ); c = mix( c, vec3( .62, .7, .68 ), step( .955, h ) * ( 1. - lejos ) * .6 ); c = mix( c, vec3( .2, .085, .035 ), smoothstep( .6, 1., F.r * .75 + T.r * .35 + ( sem - .75 ) * .3 ) * .6 ); mMet *= 1. - smoothstep( .6, .9, F.r * .75 + T.r * .35 + ( sem - .75 ) * .3 ) * .85;
    } else if ( det > .01 && tipo != 3 ) { // losa: rollos de impermeabilizante o firme de cemento, parches, charcos secos y grietas
      F = textureLod( uRuido, q * .37, log2( max( mp * 95., 1. ) ) );      bool rollo = c.r > c.b * 1.75 || c.b > .5; mCapa = rollo ? 6 : 3; float jun = rollo ? franja( fract( q.y ), 0., .05, w.y ) * .16 + franja( fract( q.x / 8. + azar( vec2( mod( floor( q.y ), 733. ), sem ) ) ), 0., .008, w.x / 8. ) * .16 : ( franja( fract( q.x / 3.1 ), 0., .012, w.x / 3.1 ) + franja( fract( q.y / 3.1 ), 0., .012, w.y / 3.1 ) ) * .2; c *= 1. - jun * det;
      vec2 k = q / 4.7, i = mod( floor( k ), 733. ), f = fract( k ), wk = w / 4.7; float h = azar( i + sem * 7. ), h2 = azar( i.yx + 5.3 ), p = franja( f.x + ( F.r - .5 ) * .03, .12, .3 + h2 * .5, wk.x ) * franja( f.y + ( F.b - .5 ) * .03, .15, .95 - h2 * .5, wk.y ) * step( h, .2 ); c = mix( c, h < .07 ? vec3( .1, .098, .095 ) : h < .13 ? vec3( .4, .13, .085 ) : vec3( .66, .65, .62 ), p * ( .45 + .3 * h2 ) * det );
      float ch = smoothstep( .6, .66, T.r ); c *= 1. - det * ( .13 * ch + .12 * smoothstep( .58, .62, T.r ) * ( 1. - ch ) + .3 * T.a * step( .4, h2 ) ); c *= 1. + det * .12 * ( F.g - .5 );
    }
  } else {
    float nf = max( 1., floor( H / 3.15 + .3 ) ), fh = H / nf, py = v / fh, fy = fract( py ), iy = floor( py ), wy = max( fwidth( v ) / fh, 1e-4 ) * uFiltro, du = max( fwidth( u ), 1e-4 ) * uFiltro;
    float ancho = tipo == 0 ? 3.4 : tipo == 1 ? 3.1 : tipo == 4 ? 1.7 : tipo == 5 ? 3.0 : 2.9, nb = max( 1., floor( L / ancho ) ), bw = L / nb, px = u / bw, fx = fract( px ), ix = floor( px ), wx = du / bw; float r = azar( vec2( ix + rs * 91., iy + sem * 57. ) ), rp = azar( vec2( iy * 3.7 + sem * 31., rs * 13. ) );
    bool ciego = L < 1.9 || tipo == 3 || ( tipo == 0 && rs < .42 ) || ( tipo == 1 && rs < .22 && iy > 0. );
    vec3 vid = mix( vec3( .035, .05, .06 ), vec3( .09, .12, .14 ), r ), marco; float vent = 0., sombra = 0., puerta = 0., solido = 0., dv = max( fwidth( v ), 1e-4 ) * uFiltro; vec3 cSol = vec3( 0. ); vec4 vr = vec4( 0. );
    vec4 T = texture( uRuido, vec2( u * .083 + rs * 7.3, v * .055 + sem * 3.7 ) ); float obra = azar( vec2( rs * 53., sem * 71. ) ); vec3 cem = vec3( .37, .36, .335 ) * ( .85 + .3 * sem ); bool gris = ciego && tipo < 2 && L > 2.5 && obra < .42;
#ifndef LEJOS
    { vec3 n = normalize( vNorM ); mT = vec3( - n.z, 0., n.x ); mT *= dot( vec2( dFdx( u ), dFdy( u ) ), vec2( dot( dFdx( vPosM ), mT ), dot( dFdy( vPosM ), mT ) ) ) < 0. ? - 1. : 1.; } mUV = vec2( u, v ); mCapa = gris ? 1 : tipo == 2 ? 4 : tipo == 5 || tipo == 3 ? 3 : 0; mFu = tipo == 4 ? 0. : tipo == 2 ? .8 : gris ? .75 : .6;
#endif
    if ( tipo == 2 ) { mMet = .8; mAsp = .5 + .25 * T.r; } vec4 dentro = vec4( 0. ); float cerca = 0., tapa = 0.;
    if ( ! datos ) { // material del muro: colindancia sin pintar o aplanado, con zoclo, salitre y escurrimientos
      if ( gris ) c = mix( c, cem, .82 ); else if ( tipo != 2 && tipo != 4 && fract( obra * 7. + sem ) < .5 ) c = mix( c, sem < .3 ? c * vec3( .62, .5, .46 ) : sem < .6 ? c * .55 : mix( c, cem, .7 ), 1. - borde( v, .55 + .5 * fract( obra * 13. ), dv ) );
      float baja = tipo == 4 ? 0. : 1. - smoothstep( .2, .9, v - .1 - 1.5 * ( T.r - .35 ) ); c = mix( c, c * vec3( .72, .7, .66 ), baja * .55 ); c = mix( c, c * .55, smoothstep( .5, .85, T.b ) * ( 1. - smoothstep( .1, .6 + 4. * T.r * obra, H - v ) ) * ( tipo == 4 ? .05 : tipo == 2 ? .2 : .34 ) );
      if ( det > .01 && tipo != 4 ) {
        c *= 1. - det * .1 * ( 1. - smoothstep( 0., .5, min( u, L - u ) ) );
        if ( gris ) { // block con juntas, castillos y cerramiento
          float y = v / .2, x = u / .4 + .5 * mod( floor( y ), 2. ), wb = dv / .2, cc = L / max( 1., floor( L / 3. ) ), col = max( franja( fract( u / cc + .5 / cc * .16 ), 0., .16 / cc, du / cc ), franja( fy, .93, 1., wy ) ), jun = max( franja( fract( y ), 0., .08, wb ), franja( fract( x ), 0., .04, du / .4 ) );
          c *= 1. - det * ( 1. - col ) * ( .26 * jun - .16 * ( azar( vec2( floor( x ), floor( y ) ) + rs * 40. ) - .5 ) * ( 1. - smoothstep( .3, .9, wb ) ) ); c *= 1. + .1 * col * det;
        } else if ( tipo != 2 ) { // grietas y aplanado caído que deja ver el cemento
          c *= 1. - det * .3 * T.a * step( .35, obra ); float cae = smoothstep( .69, .71, T.r + .16 * ( 1. - v * .35 ) - ( obra < .7 ? .12 : 0. ) ); c = mix( c, cem * ( .8 + .4 * T.g ), cae * det * .75 );
          if ( tipo > 4 ) c *= 1. - .14 * det * franja( fx, 0., .02, wx ); }
      }
    }
    marco = c * 1.08 + .02;
    if ( tipo == 2 ) { // nave: lámina acanalada, zoclo y franja de luz
      float s = fract( u / .9 ); c *= 1. - .1 * franja( s, 0., .45, du / .9 ) * fuerza; if ( ! datos ) { float hv = v / 2.6, hh = azar( vec2( floor( u / .9 ), floor( hv ) + rs * 60. ) ); c *= 1. - .16 * franja( fract( hv ), 0., .03, dv / 2.6 ); c *= mix( .95 + .1 * hh, 1., smoothstep( .3, .9, du / .9 ) ); c = mix( c, vec3( .23, .1, .045 ), smoothstep( .64, .95, T.r * .55 + T.b * .5 + ( sem - .5 ) * .2 - .04 * smoothstep( 0., 2., v ) ) * .5 ); } c = mix( c, c * .72, ( 1. - smoothstep( 1., 1.3, v ) ) * .5 ); float cel = L / max( 1., floor( L / 9. ) ), q = u / cel; vent = ( H > 5. ? franja( ( H - v ) / H, .12, .2, fwidth( v ) / H ) : 0. ) * franja( fract( q ), .06, .94, du / cel ) * .8;
      if ( azar( vec2( floor( q ), rs * 77. ) ) < .28 && L > 9. ) { puerta = franja( fract( q ), .2, .8, du / cel ) * ( 1. - smoothstep( min( 4.2, H * .7 ) - .05, min( 4.2, H * .7 ) + .05 + fwidth( v ), v ) ); }
      c = mix( c, vec3( .3, .33, .35 ), puerta * .7 * fuerza );
    } else if ( ! ciego ) {
      if ( tipo == 4 ) { vent = franja( fx, .05, .95, wx ) * franja( fy, .16, .97, wy ); vid = mix( vec3( .05, .1, .13 ), vec3( .1, .17, .2 ), r ); }
      else if ( tipo == 5 ) { vr = vec4( .07, .93, .36, .82 ); vent = franja( fx, .07, .93, wx ) * franja( fy, .36, .82, wy ); }
      else if ( tipo == 6 ) { bool balcon = azar( vec2( ix * 1.7, rs * 40. + sem ) ) < .45; vent = franja( fx, balcon ? .12 : .24, balcon ? .88 : .76, wx ) * franja( fy, balcon ? .06 : .34, .82, wy ); vr = balcon ? vec4( .12, .88, .06, .82 ) : vec4( .24, .76, .34, .82 ); float bar = balcon ? franja( fx, .06, .94, wx ) * franja( fy, .02, .3, wy ) : 0.; c = mix( c, c * .8, vent * .3 ); vent *= 1. - bar * .75; sombra = bar * .25; }
      else { vr = vec4( .29, .71, .33, .76 ); vent = franja( fx, .29, .71, wx ) * franja( fy, .33, .76, wy ) * step( .16, r ); }
      if ( iy < .5 ) { // planta baja
        if ( tipo == 1 || ( tipo == 6 && rs > .4 ) ) { float tras = franja( fx, .06, .94, wx ), hc = azar( vec2( ix, rs * 19. ) ), yc = v / .115; vr = hc > .5 ? vec4( 0. ) : vec4( .06, .94, .03, .7 ); vent = tras * franja( fy, .03, .7, wy ); // cortinas metálicas, unas abajo y otras arriba
          vec3 met = hc < .62 ? vec3( .34, .35, .35 ) : hc < .72 ? vec3( .1, .2, .3 ) : hc < .82 ? vec3( .42, .39, .3 ) : hc < .9 ? vec3( .11, .25, .17 ) : vec3( .36, .1, .07 ); if ( hc > .5 || datos ) { vid = mix( vid, met, .85 ); if ( ! datos ) { solido = vent; cSol = met * ( .8 + .3 * T.r ) * ( 1. - .34 * franja( fract( yc ), 0., .3, dv / .115 ) * mix( .5, 1., det ) ) * ( 1. - .3 * smoothstep( .62, .72, fy ) ); } }
          vec3 toldo = azar( vec2( ix * 2.3, rs * 7. ) ) < .5 ? vec3( .55, .11, .06 ) : azar( vec2( ix, rs * 3. ) ) < .5 ? vec3( .03, .2, .26 ) : vec3( .7, .5, .2 ); float t = franja( fy, .74, .9, wy ) * tras; if ( ! datos ) { float ht = azar( vec2( ix * 5.1, sem * 23. ) ); // toldo a rayas o rótulo liso con marco, sin letras
            if ( ht < .35 ) toldo = mix( toldo, vec3( .72, .69, .62 ), franja( fract( u / .56 ), 0., .5, du / .56 ) ); else toldo = mix( toldo, mix( toldo, vec3( .8 ), .55 ), max( 1. - franja( fy, .757, .883, wy ), 1. - franja( fx, .075, .925, wx ) ) * det * .7 ); toldo *= .86 + .28 * T.r; c = mix( c, toldo, t * .85 ); mFu *= 1. - .7 * t; c *= 1. - .3 * franja( fy, .69, .74, wy ) * tras; if ( ht > .72 ) totalEmissiveRadiance += uNoche * toldo * t * .55; } }
        else if ( tipo == 0 && nb > 1. && ix == floor( rs * nb ) ) { vent = 0.; vr = vec4( 0. ); puerta = franja( fx, .16, .84, wx ) * franja( fy, .0, .74, wy ); c = mix( c, mix( vec3( .16, .1, .07 ), vec3( .42, .42, .4 ), step( .5, sem ) ) * ( 1. - .35 * det * max( franja( fract( u / .19 ), 0., .16, du / .19 ), franja( fract( fy / .245 ), 0., .05, wy / .245 ) ) ), puerta * .85 * fuerza ); }
      }
      if ( det > .01 && vent > 0. && vr.y > 0. ) { // cancel de aluminio, cortina, reja y clima de ventana
        vec2 D = vec2( ( vr.y - vr.x ) * bw, ( vr.w - vr.z ) * fh ), q = vec2( ( fx - vr.x ) * bw, ( fy - vr.z ) * fh ); float h = azar( vec2( ix * 3.1 + rs * 17., iy * 5.3 + sem * 29. ) ), h3 = fract( h * 13.7 ), hojas = max( 2., floor( D.x / .8 + .3 ) ), ph = q.x / D.x * hojas, alu = max( 1. - tramo( q.x, .045, D.x - .045, du ) * tramo( q.y, .045, D.y - .045, dv ), franja( fract( ph + .5 ), .5 - .025 * hojas / D.x, .5 + .025 * hojas / D.x, du * hojas / D.x ) );
        if ( h3 < .55 && vr.z > .05 ) { float cor = h3 < .3 ? max( 1. - borde( q.x, D.x * ( .1 + h3 ), du ), borde( q.x, D.x * ( .85 - h3 ), du ) ) : borde( q.y, D.y * h3, dv ); tapa = cor * .8 * det * ( .86 + .14 * cos( q.x * 41. ) ); }
        solido = alu * .85; cSol = sem < .55 ? vec3( .5, .5, .49 ) : vec3( .07, .065, .06 ); bool reja = vr.z < .05 ? false : tipo == 0 ? iy < .5 || rs > .7 : tipo == 1 && iy > .5 && rs > .75;
        if ( reja ) { float hie = max( franja( fract( q.x / .125 ), .4, .55, du / .125 ), franja( fract( q.y / .55 + .1 ), 0., .035, dv / .55 ) ); cSol = mix( cSol, sem < .5 ? vec3( .6, .59, .56 ) : vec3( .045, .043, .04 ), step( solido, hie ) ); solido = max( solido, hie * .9 ); }
        if ( tipo != 5 && ( tipo != 0 || iy > .5 || ! reja ) && h < .24 && D.x > .9 && vr.z > .05 ) { float x0 = D.x * .5 - .33, cl = tramo( q.x, x0, x0 + .66, du ) * tramo( q.y, .0, .43, dv ); cSol = mix( cSol, vec3( .56, .55, .51 ) * ( 1. - .4 * franja( fract( q.y / .05 ), 0., .4, dv / .05 ) * tramo( q.x, x0 + .05, x0 + .5, du ) ), cl ); solido = max( solido, cl ); sombra += .5 * tramo( q.y, .43, .5, dv ); }
        solido *= vent * det; if ( tapa > 0. ) vid = mix( vid, vec3( .26, .24, .2 ), tapa );
      }
      if ( det > .01 && vr.y > 0. && tipo != 5 && vr.z > .2 ) { float b = franja( fx, vr.x - .03, vr.y + .03, wx ) * step( .16, tipo == 0 || tipo == 1 ? r : 1. ), y = ( vr.z - fy ) * fh; c = mix( c, marco * 1.12 + .03, b * tramo( y, 0., .09, dv ) * det * .8 ); c *= 1. - det * b * ( .3 * tramo( y, .09, .17, dv ) + .28 * smoothstep( .45, .75, T.b ) * borde( y, .1, dv ) * ( 1. - smoothstep( .3, 1.3, y ) ) ); } // repisón y su escurrimiento
      float jamba = franja( fx, .25, .75, wx ) * franja( fy, .29, .8, wy ) * ( tipo == 0 || tipo == 1 ? 1. : 0. ); c = mix( c, marco, jamba * .5 * step( .5, iy + float( tipo == 0 ) ) * fuerza );
    }
    float losa = nf > 1.5 && tipo != 2 && tipo != 4 ? franja( fy, .955, 1., wy ) + franja( fy, 0., .03, wy ) : 0.; c *= 1. - .16 * losa * fuerza;
    c = mix( c, c * 1.12 + .015, smoothstep( H - .42, H - .36, v ) * fuerza * ( tipo == 3 ? 0. : 1. ) ); c *= 1. - .3 * smoothstep( .2, .0, abs( H - .5 - v ) ) * ( tipo == 3 ? 0. : .5 ) * fuerza;
    c *= mix( 1., .9 + .16 * T.r, fuerza ); // manchas de humedad
    mFu *= 1. - vent; mMet *= 1. - vent; if ( solido > 0. ) { c = mix( c, cSol, solido ); vent *= 1. - solido; }
    if ( vent > 0. ) { vec3 V = normalize( cameraPosition - vPosM ), N = normalize( vNorM ), Rr = reflect( - V, N ); float fr = .06 + .75 * pow( 1. - clamp( dot( V, N ), 0., 1. ), 4. );
      // el vidrio refleja el cielo y, abajo, la acera de enfrente en penumbra con su perfil de azoteas
      vec3 cie = mix( uHor, uAlto, clamp( Rr.y * 2.2, 0., 1. ) ); float perfil = .1 + .34 * azar( floor( ( Rr.xz * 9. + vPosM.xz * .22 ) * 1.3 ) ) * ( tipo == 4 ? .35 : 1. ); cie = mix( mix( uHor, vec3( .5, .45, .4 ), .55 ) * .3, cie, smoothstep( - .05, .08, Rr.y - perfil ) );
      float enc = step( tipo == 5 ? .82 : tipo == 2 ? .75 : .6, r ); vec3 tono = mix( vec3( 1., .66, .3 ), vec3( .85, .92, 1. ), step( .78, rp ) ); bool tienda = iy < .5 && vr.z < .05 && ( tipo == 1 || tipo == 6 );
#ifndef LEJOS
      if ( tienda ) { enc = step( .3, r ); tono = mix( tono, vec3( 1., .93, .8 ), .7 ); }
      cerca = datos || tipo == 2 ? 0. : ( 1. - smoothstep( uCuarto * .6, uCuarto, distance( cameraPosition, vPosM ) ) ) * ( 1. - smoothstep( .045, .1, mp ) );
      if ( cerca > .01 ) { vec2 cu = tipo == 4 ? vec2( bw * 2., fh ) : vec2( bw, fh ), en = tipo == 4 ? vec2( fract( px * .5 ), fy ) : vec2( fx, fy ); float h1 = azar( vec2( ( tipo == 4 ? floor( ix * .5 ) : ix ) * 7.3 + rs * 43., iy * 3.1 + sem * 19. ) );
        dentro = cuarto( en * cu, cu, vec3( - dot( V, mT ), - V.y, dot( V, N ) ), h1, fract( h1 * 31.7 ), tienda ? 1 : tipo == 4 || tipo == 5 ? 2 : 0, enc * uNoche ); vec3 dia = dentro.rgb * dentro.a * mix( uHor, vec3( .5 ), .5 ) * ( tienda ? .62 : .48 ) * ( 1. - uNoche );
        vid = mix( vid, mix( dia, vec3( .26, .24, .2 ), tapa ), cerca ); }
#endif
      sombra += .35 * ( 1. - smoothstep( .0, .12, .8 - fy ) ) * ( tipo == 2 ? 0. : 1. ) * ( 1. - cerca ); c = mix( c, mix( vid * ( 1. - sombra ), vid + c * .3, datos ? 1. : 0. ), vent * ( datos ? .45 : .92 ) ); vidrio = vent * fr * fuerza * ( 1. - .85 * uNoche );
      totalEmissiveRadiance += vidrio * cie * .85 + vidrio * uSolCol * pow( max( 0., dot( Rr, uSolDir ) ), 180. ) * 6.;
      enc *= vent; enc = mix( enc, vent * .4, smoothstep( .4, 1., max( wx, wy ) ) ); luzVentana = tono * enc * ( tienda ? .3 + .16 * fy + .12 * step( .5, fract( px * 3. + r ) ) : .72 + .2 * fy ); if ( cerca > .01 ) luzVentana = mix( luzVentana, tono * enc * mix( dentro.rgb * dentro.a * ( tienda ? 1.35 : 1.15 ), vec3( .5, .42, .3 ), tapa ), cerca ); }
    // farol de banqueta y sombra de contacto
    totalEmissiveRadiance += uNoche * ( luzVentana * .85 + c * vec3( 1., .6, .28 ) * .22 * smoothstep( 7., 0., v ) );
    c *= mix( .66, 1., smoothstep( - .5, 5.5, v ) );
  }
  if ( datos ) totalEmissiveRadiance += c * uNoche * .35;
  mMet *= uFino * fuerza;
#ifndef LEJOS
  { vec4 M = texture( uRelieve, vec3( mUV / METROS_CAPA[ mCapa ], float( mCapa ) ) ); mFu *= uFino * det; mN = ( M.rg * 2. - 1. ) * mFu; c *= 1. + ( M.b - .5 ) * .5 * mFu; mAsp = mMet > 0. ? clamp( mAsp + ( M.a - .5 ) * .5, .22, 1. ) : M.a; }
#endif
  diffuseColor.rgb = c;
}
`;
// Normal con relieve, y después de sumar las luces, el brillo del sol y el del cielo
const FRAG_NORMAL = /* glsl */`
#include <normal_fragment_maps>
#ifndef LEJOS
if ( mFu > .01 ) normal = normalize( mat3( viewMatrix ) * ( normalize( vNorM ) + mT * mN.x + mB * mN.y ) );
#endif
`;
const FRAG_LUZ = /* glsl */`
#include <lights_fragment_end>
if ( uFino > 0. && ( mMet > .02 || uBrilla > .5 && mFu > .02 ) ) { vec3 V = normalize( vViewPosition ), W = normalize( cameraPosition - vPosM ), N = normalize( vNorM + mT * mN.x + mB * mN.y ), R = reflect( - W, N ); float f = fresnel( W, N, mix( .03, .4, mMet ) );
#if NUM_DIR_LIGHTS > 0
  reflectedLight.directDiffuse += directLight.color * destello( V, normal, directLight.direction, mAsp ) * mix( vec3( .035 ), .1 + diffuseColor.rgb * .36, mMet );
#endif
  reflectedLight.directDiffuse *= 1. - .3 * mMet; reflectedLight.indirectDiffuse += mix( uHor, uAlto, clamp( R.y * 1.7, 0., 1. ) ) * smoothstep( - .15, .3, R.y ) * f * ( 1. - mAsp * .75 ) * mix( .5, .55, mMet ); }
`;

export class Edificios {
  constructor(calidad) {
    this.calidad = calidad; this.grupo = new THREE.Group(); this.grupo.name = 'edificios'; this.t = new Map(); this.pidiendo = 0; this.triangulos = 0; this.casas = 0; this.hay = hay('edificios.pmtiles'); this.alCambiar = () => { };
    this.u = { uFoco: { value: new THREE.Vector2() }, uRadio: { value: 3000 }, uNoche: { value: 0 }, uModo: { value: 0 }, uAltura: { value: colores(PALETA.altura) }, uCortes: { value: PALETA.alturaCortes }, uUso: { value: colores(PALETA.uso) }, uAnios: { value: colores(PALETA.crecimiento) }, uFiltro: { value: 1.15 }, uAlto: CIELO.uAlto, uHor: CIELO.uHor, uSolDir: CIELO.uSolDir, uSolCol: CIELO.uSolCol, uRuido: TEXTURA.uRuido, uDetalle: TEXTURA.uDetalle, ...RELIEVE, uCuarto: { value: 40 } };
    const armar = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <begin_vertex>', VERT).replace('#include <project_vertex>', VERT_FIN);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS).replace('#include <color_fragment>', FRAG).replace('#include <normal_fragment_maps>', FRAG_NORMAL).replace('#include <lights_fragment_end>', FRAG_LUZ);
    };
    // Dos versiones del mismo material: las teselas donde el detalle fino no se alcanza a ver llevan la corta
    [this.mat, this.matLejos] = [{}, { LEJOS: '' }].map(d => { const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, shadowSide: THREE.BackSide }); Object.assign(m.defines ??= {}, d); m.onBeforeCompile = armar; return m; });
    // La sombra usa el mismo recorte de altura que el dibujo
    this.prof = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    const [x0, y0, x1, y1] = rango(13); this.r13 = [x0, y0, x1, y1]; this.r14 = rango(14); this.deseadas = [];
  }
  set modo(m) { this.u.uModo.value = m; }
  /** Elige teselas según el punto que se mira. foco: {x,z}; dist: metros de la cámara al foco. */
  actualizar(foco, dist, visible) {
    if (!this.hay) return; const q = this.calidad(), R = Math.min(q.radioDetalle, Math.max(q.radioDetalle * .62, dist * 1.9)), RM = q.radioMedio, l = [], S14 = lado(14), S13 = lado(13);
    const dCaja = (x, z, s) => Math.hypot(Math.max(x - foco.x, 0, foco.x - x - s), Math.max(z - foco.z, 0, foco.z - z - s));
    const c = (z, r, S, radio) => { const k = 2 ** z, cx = Math.floor((foco.x * E + OX) * k), cy = Math.floor((foco.z * E + OY) * k), n = Math.ceil(radio / S); for (let x = Math.max(r[0], cx - n); x <= Math.min(r[2], cx + n); x++) for (let y = Math.max(r[1], cy - n); y <= Math.min(r[3], cy + n); y++) { const X = esquinaX(z, x), Z = esquinaZ(z, y), d = dCaja(X, Z, S); if (d <= radio && visible(X, Z, S)) l.push({ z, x, y, X, Z, S, d: d + (z === 13 ? 1200 : 0), clave: `${z}/${x}/${y}` }); } };
    if (dist < (this.u.uModo.value === 4 ? 3600 : 16000)) c(14, this.r14, S14, R); c(13, this.r13, S13, Math.max(RM, dist * 1.6)); l.sort((a, b) => a.d - b.d);
    // Presupuesto: se corta por distancia cuando se acaban los triángulos
    let tri = 0, radio = R; const q14 = [], q13 = []; for (const t of l) { if (t.z === 13) { q13.push(t); continue; } const e = this.t.get(t.clave), n = e?.triangulos ?? 60000; if (tri + n > q.triangulos && q14.length > 1) { radio = Math.min(radio, Math.max(500, t.d)); break; } tri += n; q14.push(t); }
    this.u.uCuarto.value = q.cuartos * (this.ahorro ? .5 : 1); this.radio = radio; this.u.uFoco.value.set(foco.x, foco.z); this.deseadas = [...q14, ...q13]; const quiero = new Set(this.deseadas.map(t => t.clave)), ahora = performance.now();
    for (const [k, e] of this.t) { if (quiero.has(k)) { e.visto = ahora; continue; } if (e.estado === 'lista' && e.malla) for (const m of e.malla) m.visible = false; }
    this.podar(); this.bombear(); this.mostrar(); return this.deseadas.length;
  }
  podar() { const fuera = [...this.t.values()].filter(e => e.estado === 'lista' && !this.deseadas.some(d => d.clave === e.clave)).sort((a, b) => a.visto - b.visto), tope = this.calidad().triangulos * .6; let s = fuera.reduce((a, e) => a + (e.triangulos ?? 0), 0); while (fuera.length && (s > tope || fuera.length > 40)) { const e = fuera.shift(); s -= e.triangulos ?? 0; this.quitar(e); } }
  quitar(e) { if (e.malla) { for (const m of e.malla) { this.grupo.remove(m); m.geometry.dispose(); } } this.t.delete(e.clave); avisar({ tipo: 'soltar', clave: e.clave }); }
  bombear() {
    while (this.pidiendo < 4) { const t = this.deseadas.find(t => !this.t.has(t.clave)); if (!t) break; const e = { ...t, estado: 'pide', visto: performance.now(), tinacos: null }; this.t.set(t.clave, e); this.pidiendo++;
      tesela('edificios', t.z, t.x, t.y).then(async b => { const l = await this.antes; if (l && !this.avisado) { this.avisado = true; pedir({ tipo: 'fuera', ids: l }); } /* huellas que dibuja tiendas.js */ return b; }).then(b => b ? pedir({ tipo: 'edificios', clave: t.clave, bytes: b, S: t.S, x0: t.X, z0: t.Z, lejos: t.z < 14 }, [b]) : { vacia: true }).then(r => { this.armar(e, r); }).catch(err => { console.warn('edificios', t.clave, err); e.estado = 'lista'; }).finally(() => { this.pidiendo--; this.bombear(); this.mostrar(); this.alCambiar(e); }); }
  }
  armar(e, r) {
    e.estado = 'lista'; e.triangulos = r.triangulos ?? 0; e.casas = r.casas ?? 0; if (r.vacia) return; const at = (a, n, norm) => new THREE.BufferAttribute(a, n, norm), base = { position: at(r.pos, 4), normal: at(r.nor, 4, true), muro: at(r.muro, 4), tinte: at(r.col, 4, true), dato: at(r.dato, 4) }, idx = at(r.idx, 1), N = e.z === 14 ? 7 : 2, K = r.extent / N;
    for (const a of Object.values(base)) a.onUpload(function () { this.array = null; }); idx.onUpload(function () { this.array = null; });
    e.tinacos = r.tinacos; e.malla = []; for (let i = 0; i < N * N; i++) { const [o, n] = [r.partes[i * 2], r.partes[i * 2 + 1]]; if (!n) continue; const g = new THREE.BufferGeometry(); for (const k in base) g.setAttribute(k, base[k]); g.setIndex(idx); g.setDrawRange(o, n); const cx = i % N * K, cz = Math.floor(i / N) * K, caja = g.boundingBox = new THREE.Box3(new THREE.Vector3(cx - 400, r.yMin * 10, cz - 400), new THREE.Vector3(cx + K + 400, r.yMax * 10, cz + K + 400)); g.boundingSphere = caja.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, this.mat); m.position.set(e.X, 0, e.Z); m.scale.set(e.S / r.extent, .1, e.S / r.extent); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.castShadow = e.z === 14; m.receiveShadow = true; m.visible = false; m.userData = { cuad: i, n: n / 3, x: e.X + cx * e.S / r.extent, z: e.Z + cz * e.S / r.extent, s: e.S / N }; m.customDepthMaterial = this.prof; this.grupo.add(m); e.malla.push(m); }
  }
  /** Enciende las teselas listas y apaga los cuartos lejanos que ya tapa el detalle. */
  mostrar() {
    const q = new Set(this.deseadas.map(t => t.clave)); let tri = 0, casas = 0, dMin = Infinity;
    for (const t of this.deseadas) if (t.z === 14 && this.t.get(t.clave)?.estado !== 'lista') dMin = Math.min(dMin, t.d);
    this.u.uRadio.value = Math.max(300, this.radio ?? 3000);
    for (const e of this.t.values()) { if (!e.malla) continue; const si = q.has(e.clave), fin = this.calidad().dpr > 1.8 ? 560 : 320, corta = e.z === 13 || this.u.uDetalle.value === 0; for (const m of e.malla) { const c = m.userData; m.visible = si; m.material = corta || Math.hypot(Math.max(c.x - OJO.x, 0, OJO.x - c.x - c.s), OJO.y, Math.max(c.z - OJO.z, 0, OJO.z - c.z - c.s)) > fin ? this.matLejos : this.mat; if (si && e.z === 13) { const h = this.t.get(`14/${e.x * 2 + (m.userData.cuad & 1)}/${e.y * 2 + (m.userData.cuad >> 1)}`); if (h?.estado === 'lista' && q.has(h.clave)) m.visible = false; } if (m.visible) tri += m.userData.n; } if (si) casas += e.casas; }
    this.triangulos = tri; this.casas = casas; this.completas = !this.pidiendo && this.deseadas.every(t => this.t.get(t.clave)?.estado === 'lista');
  }
  /** En el reflejo del agua basta la ciudad cercana: se apagan las teselas lejanas mientras se dibuja */
  soloCerca(si, radio) { for (const e of this.t.values()) if (e.malla) for (const m of e.malla) { if (si) { m.userData.antes = m.visible; if (m.visible && (e.z === 13 || Math.hypot(Math.max(e.X - this.u.uFoco.value.x, 0, this.u.uFoco.value.x - e.X - e.S), Math.max(e.Z - this.u.uFoco.value.y, 0, this.u.uFoco.value.y - e.Z - e.S)) > radio)) m.visible = false; } else m.visible = m.userData.antes; } }
  get lista() { return !this.hay || !!this.completas; }
  tocar(o, d) { return pedir({ tipo: 'tocar', o, d, claves: this.deseadas.filter(t => t.z === 14).map(t => t.clave) }); }
  *tinacos() { for (const t of this.deseadas) if (t.z === 14) { const e = this.t.get(t.clave); if (e?.tinacos?.length) yield e; } }
}
