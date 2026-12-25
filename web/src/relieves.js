// Relieve y brillo de los materiales, hecho por código al cargar: ocho capas de 256 px que se repiten.
// r,g: inclinación de la superficie (normal). b: hondura, para oscurecer juntas y poros. a: aspereza (0 espejo, 1 mate).
// Con mipmaps las normales se promedian y se aplanan solas a lo lejos: por eso el detalle se apaga sin titilar.
import * as THREE from 'three';
import { red } from './textura.js';
import { CIELO } from './cielo.js';
const N = 256, lim = (x, a, b) => Math.min(b, Math.max(a, x)), sua = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, pulso = (x, a, b, w) => sua(a - w, a + w, x) * (1 - sua(b - w, b + w, x));
/** Capa y metros que mide el cuadro que se repite [ancho, alto] */
export const CAPA = { aplanado: 0, block: 1, ladrillo: 2, concreto: 3, lamina: 4, asfalto: 5, losa: 6, tierra: 7 };
export const METROS = [[1.6, 1.6], [1.6, 1.6], [1.04, 1.02], [2.4, 2.4], [.9, 3.6], [1.3, 1.3], [2, 2], [3.2, 3.2]];
function crear() {
  const g = (a, b, s) => { const f = red(a, b, s), t = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t[y * N + x] = f(x, y) - .5; return t; }, r6 = g(6, 6, 3), r13 = g(13, 13, 5), r30 = g(30, 30, 7), r64 = g(64, 64, 11), r120 = g(128, 128, 13), r256 = g(256, 256, 17), e90 = g(5, 90, 19), v40 = g(40, 4, 23);
  // Cada capa: [altura en milímetros de dibujo, aspereza] por texel. x: a lo ancho 0..1, y: a lo alto 0..1
  const azar = (i, j) => { let n = Math.imul(i * 374761 + j * 668265 + 9, 0x2c1b3c6d); n ^= n >>> 15; return (n >>> 0) / 4294967296; };
  const C = [
    (x, y, i) => [r13[i] * 3 + r30[i] * 3.4 + r64[i] * 3.2 + r120[i] * 2.6, .86 + r30[i] * .14], // aplanado a llana
    (x, y, i) => { const fy = y * 8, f = Math.floor(fy), fx = x * 4 + .5 * (f % 2), j = Math.max(1 - sua(.0, .1, Math.min(fy % 1, 1 - fy % 1) - .012), 1 - sua(0, .05, Math.min(fx % 1, 1 - fx % 1) - .006)), b = azar(Math.floor(fx) % 4, f) - .5; return [-9 * j + (1 - j) * (b * 2.4 + r120[i] * 4.4 + r256[i] * 4.2 + r30[i] * 2), .93]; }, // block de cemento
    (x, y, i) => { const fy = y * 12, f = Math.floor(fy), fx = x * 4 + .5 * (f % 2), u = fx % 1, v = fy % 1, j = 1 - pulso(u, .02, .93, .025) * pulso(v, .05, .79, .07), b = azar(Math.floor(fx) % 4, f + 31) - .5; return [-9 * j + (1 - j) * (b * 4 + r64[i] * 3 + r120[i] * 3.4), .82 + j * .12 + b * .1]; }, // ladrillo
    (x, y, i) => { const p = r120[i] > .27 ? (r120[i] - .27) * 26 : 0, j = (y * 4) % 1, c = 1 - sua(0, .02, Math.min(j, 1 - j)); return [r6[i] * 4 + r30[i] * 1.8 + r256[i] * 1.6 - p - c * 2.4, .74 + r13[i] * .2 + p * .02]; }, // concreto colado, con poros y la huella de la cimbra
    (x, y, i) => { const u = (x * 4) % 1, o = sua(.08, .22, u) * (1 - sua(.5, .64, u)), q = Math.max(0, 1 - Math.hypot((u - .82) * .225, ((y * 4) % 1 - .5) * .9) / .014); return [o * 17 + r6[i] * 3.5 + v40[i] * 1.2 + q * 6, .4 + r13[i] * .22 + v40[i] * .14]; }, // lámina acanalada con su tornillería
    (x, y, i) => { const p = Math.max(r120[i], r256[i] * .9), h = lim(p * 2.4 + .15, -.5, .6); return [h * 9 + r30[i] * 2, .8 - lim(h, 0, .6) * .5 + r13[i] * .16]; }, // asfalto: la piedra sale pulida y la mezcla queda mate
    (x, y, i) => [r30[i] * 1.6 + e90[i] * .8 + r256[i] * 2.4 + r120[i] * 1.8, .8 + r13[i] * .16], // firme escobillado y membrana con grano
    (x, y, i) => { const m = Math.max(0, r30[i] + r64[i] * .8 + r13[i] * .4); return [m * 13 + r120[i] * 7 + r256[i] * 5 + r6[i] * 5, .97]; }, // tierra suelta y matas
  ];
  const d = new Uint8Array(N * N * 4 * C.length), h = new Float32Array(N * N), a = new Float32Array(N * N);
  for (const [k, f] of C.entries()) {
    let m = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, q = f((x + .5) / N, (y + .5) / N, i); h[i] = q[0]; a[i] = q[1]; m += q[0]; } m /= N * N; let s = 0; for (let i = 0; i < h.length; i++) s += (h[i] - m) ** 2; s = Math.sqrt(s / h.length) || 1;
    const px = METROS[k][0] * 1000 / N * 2, py = METROS[k][1] * 1000 / N * 2; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) / px, dy = (h[(y + 1) % N * N + x] - h[(y + N - 1) % N * N + x]) / py, o = (k * N * N + i) * 4; d[o] = 128 + lim(-dx * 1.6, -1, 1) * 127; d[o + 1] = 128 + lim(-dy * 1.6, -1, 1) * 127; d[o + 2] = lim(128 + (h[i] - m) / s * 42, 0, 255); d[o + 3] = lim(a[i], 0, 1) * 255; }
  }
  const t = new THREE.DataArrayTexture(d, N, N, C.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/** Uniformes compartidos. uFino: 1 con relieve y brillo, 0 en la calidad ligera y en las capas de datos. uBrilla: 1 solo en alta, para el brillo de lo que no es metal ni vidrio. */
export const RELIEVE = { uRelieve: { value: crear() }, uFino: { value: 1 }, uBrilla: { value: 1 } };

/** Brillo del sol y reflejo del cielo, para pegar en el fragment shader. V, N y L unitarios y en el mismo marco; R es el reflejo en coordenadas del mundo. */
export const BRILLO = /* glsl */`
float destello( vec3 V, vec3 N, vec3 L, float asp ) { vec3 H = normalize( V + L ); float a = max( asp * asp, .02 ), a2 = a * a, nh = clamp( dot( N, H ), 0., 1. ), vh = clamp( dot( V, H ), 0., 1. ), d = nh * nh * ( a2 - 1. ) + 1.; return min( a2 / ( 12.57 * d * d * max( vh * vh, .12 ) ), 6. ) * clamp( dot( N, L ), 0., 1. ); }
float fresnel( vec3 V, vec3 N, float f0 ) { float k = 1. - clamp( dot( V, N ), 0., 1. ); k *= k; return f0 + ( 1. - f0 ) * k * k; }
`;

/**
 * Para otros módulos (por ejemplo las tiendas): le da relieve y brillo a un MeshLambertMaterial ya hecho y lo devuelve.
 *   conRelieve(new THREE.MeshLambertMaterial({ color: '#e8e2d4' }), { tipo: 'aplanado' })
 * tipo: aplanado | block | ladrillo | concreto | lamina | asfalto | losa | tierra | metal | vidrio.
 *   lamina y metal reflejan más; vidrio es liso y refleja el cielo (dale un color oscuro). fuerza: cuánto se nota el relieve (1).
 * Proyecta por la cara que domina, en metros del mundo: no pide UV. Respeta el onBeforeCompile que el material ya traiga, si se
 * asigna antes de llamar a esta función. Sirve con InstancedMesh. Se apaga solo en la calidad ligera.
 */
export function conRelieve(m, { tipo = 'aplanado', fuerza = 1 } = {}) {
  const vid = tipo === 'vidrio', met = tipo === 'metal' || tipo === 'lamina', capa = CAPA[tipo] ?? (met ? CAPA.lamina : 0), [a, b] = METROS[capa], antes = m.onBeforeCompile, clave = m.customProgramCacheKey?.() ?? '', F = vid || tipo === 'metal' ? 0 : fuerza;
  m.onBeforeCompile = function (s, r) {
    antes?.call(this, s, r); Object.assign(s.uniforms, RELIEVE, { uHor: CIELO.uHor, uAlto: CIELO.uAlto });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp; varying vec3 vRn;').replace('#include <project_vertex>', `#include <project_vertex>
{ mat4 q = modelMatrix;
#ifdef USE_INSTANCING
q = modelMatrix * instanceMatrix;
#endif
vRp = ( q * vec4( transformed, 1. ) ).xyz; vRn = mat3( q ) * objectNormal; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRp; varying vec3 vRn; uniform highp sampler2DArray uRelieve; uniform float uFino; uniform vec3 uHor; uniform vec3 uAlto;` + BRILLO)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 rN = normalize( vRn ) * faceDirection, rA = abs( rN ), rT, rB; vec2 rq; if ( rA.y > .7 ) { rq = vRp.xz; rT = vec3( 1., 0., 0. ); rB = vec3( 0., 0., 1. ); } else if ( rA.x > rA.z ) { rq = vRp.zy; rT = vec3( 0., 0., 1. ); rB = vec3( 0., 1., 0. ); } else { rq = vRp.xy; rT = vec3( 1., 0., 0. ); rB = vec3( 0., 1., 0. ); }
vec4 rM = texture( uRelieve, vec3( rq / vec2( ${a.toFixed(3)}, ${b.toFixed(3)} ), ${capa.toFixed(1)} ) ); float rAsp = ${vid ? '.12' : tipo === 'metal' ? '.38' : 'rM.a'}; ${F ? `rN = normalize( rN + ( rT * ( rM.r * 2. - 1. ) + rB * ( rM.g * 2. - 1. ) ) * ${(F * .9).toFixed(3)} * uFino ); normal = normalize( mat3( viewMatrix ) * rN ); diffuseColor.rgb *= 1. + ( rM.b - .5 ) * .34 * uFino;` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if ( uFino > 0. ) { vec3 V = normalize( vViewPosition ), W = normalize( cameraPosition - vRp ); float f = fresnel( W, rN, ${vid ? '.06' : met ? '.42' : '.03'} );
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse += directLight.color * destello( V, normal, directLight.direction, rAsp ) * ${vid ? '.09' : met ? '.4' : '.04'};
#endif
vec3 R = reflect( - W, rN ); reflectedLight.indirectDiffuse += mix( uHor, uAlto, clamp( R.y * 1.8, 0., 1. ) ) * smoothstep( - .1, .3, R.y ) * f * ${vid ? '.9' : met ? '.5' : '( 1. - rAsp ) * .6'}; }`);
  };
  m.customProgramCacheKey = () => clave + 'relieve' + tipo + fuerza; return m;
}
