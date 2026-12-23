// Edificios: teselas z14 con todo el detalle cerca y teselas z13 con los grandes a lo lejos.
import * as THREE from 'three';
import { tesela, hay } from './datos.js';
import { pedir, avisar } from './hilo.js';
import { E, OX, OY, lado, esquinaX, esquinaZ, rango } from './marco.js';
import { CIELO } from './cielo.js';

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
uniform float uNoche; uniform int uModo; uniform vec3 uAltura[6]; uniform float uCortes[6]; uniform vec3 uUso[11]; uniform vec3 uAnios[8]; uniform float uFiltro; uniform vec3 uAlto; uniform vec3 uHor; uniform vec3 uSolDir; uniform vec3 uSolCol;
float azar( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float ruido( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( azar( i ), azar( i + vec2( 1, 0 ) ), f.x ), mix( azar( i + vec2( 0, 1 ) ), azar( i + vec2( 1, 1 ) ), f.x ), f.y ); }
// franja a..b dentro de una celda periódica, con filtro de caja del ancho del pixel; de lejos da el promedio
float franja( float x, float a, float b, float w ) { float s = clamp( ( x - a ) / w + .5, 0., 1. ) * clamp( ( b - x ) / w + .5, 0., 1. ); return mix( s, b - a, smoothstep( .45, 1.1, w ) ); }
vec3 rampaAltura( float h ) { vec3 c = uAltura[0]; for ( int i = 1; i < 6; i++ ) c = mix( c, uAltura[i], smoothstep( uCortes[i-1], uCortes[i], h ) ); return c; }
`;
const FRAG = /* glsl */`
#include <color_fragment>
{
  float L = vInfo.x, H = vInfo.y, sem = vInfo.z, v = vUV.y, u = vUV.x, rs = vDato.w; int tipo = int( vDato.z ) / 4; vec3 c = vTinte, luzVentana = vec3( 0. ); float vidrio = 0.;
  if ( uModo == 1 ) c = rampaAltura( H ); else if ( uModo == 2 ) c = vDato.y < .5 ? vec3( .56, .57, .57 ) : uAnios[ clamp( int( vDato.y ) - 6, 0, 7 ) ]; else if ( uModo == 3 ) c = uUso[ clamp( int( vDato.x ), 0, 10 ) ]; else if ( uModo == 4 ) c = mix( vec3( .78, .76, .72 ), c, .12 );
  bool datos = uModo > 0; float fuerza = datos ? .4 : 1.;
  if ( vInfo.w > .5 ) { // azotea
    float n = ruido( vPosM.xz * .35 ) * .6 + ruido( vPosM.xz * 1.7 ) * .4; c *= mix( 1., .86 + .24 * n, fuerza ); if ( tipo == 2 && ! datos ) { float s = fract( dot( vPosM.xz, vec2( cos( sem * 3. ), sin( sem * 3. ) ) ) * .7 ); c *= .95 + .07 * step( .5, s ) * ( 1. - smoothstep( .2, .8, fwidth( vPosM.x + vPosM.z ) ) ); }
  } else {
    float nf = max( 1., floor( H / 3.15 + .3 ) ), fh = H / nf, py = v / fh, fy = fract( py ), iy = floor( py ), wy = max( fwidth( v ) / fh, 1e-4 ) * uFiltro, du = max( fwidth( u ), 1e-4 ) * uFiltro;
    float ancho = tipo == 0 ? 3.4 : tipo == 1 ? 3.1 : tipo == 4 ? 1.7 : tipo == 5 ? 3.0 : 2.9, nb = max( 1., floor( L / ancho ) ), bw = L / nb, px = u / bw, fx = fract( px ), ix = floor( px ), wx = du / bw; float r = azar( vec2( ix + rs * 91., iy + sem * 57. ) ), rp = azar( vec2( iy * 3.7 + sem * 31., rs * 13. ) );
    bool ciego = L < 1.9 || tipo == 3 || ( tipo == 0 && rs < .42 ) || ( tipo == 1 && rs < .22 && iy > 0. );
    vec3 vid = mix( vec3( .035, .05, .06 ), vec3( .09, .12, .14 ), r ), marco = c * 1.08 + .02; float vent = 0., sombra = 0., puerta = 0.;
    if ( tipo == 2 ) { // nave: lámina acanalada, zoclo y franja de luz
      float s = fract( u / .9 ); c *= 1. - .1 * franja( s, 0., .45, du / .9 ) * fuerza; c = mix( c, c * .72, ( 1. - smoothstep( 1., 1.3, v ) ) * .5 ); float cel = L / max( 1., floor( L / 9. ) ), q = u / cel; vent = ( H > 5. ? franja( ( H - v ) / H, .12, .2, fwidth( v ) / H ) : 0. ) * franja( fract( q ), .06, .94, du / cel ) * .8;
      if ( azar( vec2( floor( q ), rs * 77. ) ) < .28 && L > 9. ) { puerta = franja( fract( q ), .2, .8, du / cel ) * ( 1. - smoothstep( min( 4.2, H * .7 ) - .05, min( 4.2, H * .7 ) + .05 + fwidth( v ), v ) ); }
      c = mix( c, vec3( .3, .33, .35 ), puerta * .7 * fuerza );
    } else if ( ! ciego ) {
      if ( tipo == 4 ) { vent = franja( fx, .05, .95, wx ) * franja( fy, .16, .97, wy ); vid = mix( vec3( .05, .1, .13 ), vec3( .1, .17, .2 ), r ); }
      else if ( tipo == 5 ) vent = franja( fx, .07, .93, wx ) * franja( fy, .36, .82, wy );
      else if ( tipo == 6 ) { bool balcon = azar( vec2( ix * 1.7, rs * 40. + sem ) ) < .45; vent = franja( fx, balcon ? .12 : .24, balcon ? .88 : .76, wx ) * franja( fy, balcon ? .06 : .34, .82, wy ); float bar = balcon ? franja( fx, .06, .94, wx ) * franja( fy, .02, .3, wy ) : 0.; c = mix( c, c * .8, vent * .3 ); vent *= 1. - bar * .75; sombra = bar * .25; }
      else { vent = franja( fx, .29, .71, wx ) * franja( fy, .33, .76, wy ) * step( .16, r ); }
      if ( iy < .5 ) { // planta baja
        if ( tipo == 1 || ( tipo == 6 && rs > .4 ) ) { float tras = franja( fx, .06, .94, wx ); vent = tras * franja( fy, .03, .7, wy ); float cort = step( .5, azar( vec2( ix, rs * 19. ) ) ); vid = mix( vid, vec3( .32, .33, .33 ) * ( .85 + .15 * step( .5, fract( v * 5. ) ) ), cort * .8 );
          vec3 toldo = azar( vec2( ix * 2.3, rs * 7. ) ) < .5 ? vec3( .55, .11, .06 ) : azar( vec2( ix, rs * 3. ) ) < .5 ? vec3( .03, .2, .26 ) : vec3( .7, .5, .2 ); float t = franja( fy, .74, .9, wy ) * tras; if ( ! datos ) c = mix( c, toldo, t * .85 ); }
        else if ( tipo == 0 && nb > 1. && ix == floor( rs * nb ) ) { vent = 0.; puerta = franja( fx, .16, .84, wx ) * franja( fy, .0, .74, wy ); c = mix( c, mix( vec3( .16, .1, .07 ), vec3( .42, .42, .4 ), step( .5, sem ) ), puerta * .85 * fuerza ); }
      }
      float jamba = franja( fx, .25, .75, wx ) * franja( fy, .29, .8, wy ) * ( tipo == 0 || tipo == 1 ? 1. : 0. ); c = mix( c, marco, jamba * .5 * step( .5, iy + float( tipo == 0 ) ) * fuerza );
    }
    float losa = nf > 1.5 && tipo != 2 && tipo != 4 ? franja( fy, .955, 1., wy ) + franja( fy, 0., .03, wy ) : 0.; c *= 1. - .16 * losa * fuerza;
    c = mix( c, c * 1.12 + .015, smoothstep( H - .42, H - .36, v ) * fuerza * ( tipo == 3 ? 0. : 1. ) ); c *= 1. - .3 * smoothstep( .2, .0, abs( H - .5 - v ) ) * ( tipo == 3 ? 0. : .5 ) * fuerza;
    c *= mix( 1., .9 + .16 * ruido( vec2( u * .5 + rs * 60., v * .22 ) ), fuerza ); // manchas de humedad
    if ( vent > 0. ) { vec3 V = normalize( cameraPosition - vPosM ), N = normalize( vNorM ), Rr = reflect( - V, N ); float fr = .06 + .75 * pow( 1. - clamp( dot( V, N ), 0., 1. ), 4. ); vec3 cie = mix( uHor, uAlto, clamp( Rr.y * 2.2, 0., 1. ) ) * ( 1. - .55 * smoothstep( .0, - .25, Rr.y ) );
      sombra += .35 * ( 1. - smoothstep( .0, .12, .8 - fy ) ) * ( tipo == 2 ? 0. : 1. ); c = mix( c, mix( vid * ( 1. - sombra ), vid + c * .3, datos ? 1. : 0. ), vent * ( datos ? .45 : .92 ) ); vidrio = vent * fr * fuerza * ( 1. - uNoche );
      totalEmissiveRadiance += vidrio * cie * .85 + vidrio * uSolCol * pow( max( 0., dot( Rr, uSolDir ) ), 180. ) * 6.;
      float enc = step( tipo == 5 ? .82 : tipo == 2 ? .75 : .6, r ) * vent, prom = vent * .4; enc = mix( enc, prom, smoothstep( .4, 1., max( wx, wy ) ) ); luzVentana = mix( vec3( 1., .66, .3 ), vec3( .85, .92, 1. ), step( .78, rp ) ) * enc; }
    // farol de banqueta y sombra de contacto
    totalEmissiveRadiance += uNoche * ( luzVentana * .85 + c * vec3( 1., .6, .28 ) * .22 * smoothstep( 7., 0., v ) );
    c *= mix( .66, 1., smoothstep( - .5, 5.5, v ) );
  }
  if ( datos ) totalEmissiveRadiance += c * uNoche * .35;
  diffuseColor.rgb = c;
}
`;

export class Edificios {
  constructor(calidad) {
    this.calidad = calidad; this.grupo = new THREE.Group(); this.grupo.name = 'edificios'; this.t = new Map(); this.pidiendo = 0; this.triangulos = 0; this.casas = 0; this.hay = hay('edificios.pmtiles'); this.alCambiar = () => { };
    this.u = { uFoco: { value: new THREE.Vector2() }, uRadio: { value: 3000 }, uNoche: { value: 0 }, uModo: { value: 0 }, uAltura: { value: colores(PALETA.altura) }, uCortes: { value: PALETA.alturaCortes }, uUso: { value: colores(PALETA.uso) }, uAnios: { value: colores(PALETA.crecimiento) }, uFiltro: { value: 1.15 }, uAlto: CIELO.uAlto, uHor: CIELO.uHor, uSolDir: CIELO.uSolDir, uSolCol: CIELO.uSolCol };
    this.mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, shadowSide: THREE.BackSide }); this.mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <begin_vertex>', VERT).replace('#include <project_vertex>', VERT_FIN);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS).replace('#include <color_fragment>', FRAG);
    };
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
    this.radio = radio; this.u.uFoco.value.set(foco.x, foco.z); this.deseadas = [...q14, ...q13]; const quiero = new Set(this.deseadas.map(t => t.clave)), ahora = performance.now();
    for (const [k, e] of this.t) { if (quiero.has(k)) { e.visto = ahora; continue; } if (e.estado === 'lista' && e.malla) for (const m of e.malla) m.visible = false; }
    this.podar(); this.bombear(); this.mostrar(); return this.deseadas.length;
  }
  podar() { const fuera = [...this.t.values()].filter(e => e.estado === 'lista' && !this.deseadas.some(d => d.clave === e.clave)).sort((a, b) => a.visto - b.visto), tope = this.calidad().triangulos * .6; let s = fuera.reduce((a, e) => a + (e.triangulos ?? 0), 0); while (fuera.length && (s > tope || fuera.length > 40)) { const e = fuera.shift(); s -= e.triangulos ?? 0; this.quitar(e); } }
  quitar(e) { if (e.malla) { for (const m of e.malla) { this.grupo.remove(m); m.geometry.dispose(); } } this.t.delete(e.clave); avisar({ tipo: 'soltar', clave: e.clave }); }
  bombear() {
    while (this.pidiendo < 4) { const t = this.deseadas.find(t => !this.t.has(t.clave)); if (!t) break; const e = { ...t, estado: 'pide', visto: performance.now(), tinacos: null }; this.t.set(t.clave, e); this.pidiendo++;
      tesela('edificios', t.z, t.x, t.y).then(b => b ? pedir({ tipo: 'edificios', clave: t.clave, bytes: b, S: t.S, x0: t.X, z0: t.Z, lejos: t.z < 14 }, [b]) : { vacia: true }).then(r => { this.armar(e, r); }).catch(err => { console.warn('edificios', t.clave, err); e.estado = 'lista'; }).finally(() => { this.pidiendo--; this.bombear(); this.mostrar(); this.alCambiar(e); }); }
  }
  armar(e, r) {
    e.estado = 'lista'; e.triangulos = r.triangulos ?? 0; e.casas = r.casas ?? 0; if (r.vacia) return; const at = (a, n, norm) => new THREE.BufferAttribute(a, n, norm), base = { position: at(r.pos, 4), normal: at(r.nor, 4, true), muro: at(r.muro, 4), tinte: at(r.col, 4, true), dato: at(r.dato, 4) }, idx = at(r.idx, 1), esfera = new THREE.Sphere(), caja = new THREE.Box3(new THREE.Vector3(-300, r.yMin * 10, -300), new THREE.Vector3(r.extent + 300, r.yMax * 10, r.extent + 300)); caja.getBoundingSphere(esfera);
    for (const a of Object.values(base)) a.onUpload(function () { this.array = null; }); idx.onUpload(function () { this.array = null; });
    e.tinacos = r.tinacos; e.malla = []; for (let i = 0; i < 4; i++) { const [o, n] = [r.partes[i * 2], r.partes[i * 2 + 1]]; if (!n) continue; const g = new THREE.BufferGeometry(); for (const k in base) g.setAttribute(k, base[k]); g.setIndex(idx); g.setDrawRange(o, n); g.boundingSphere = esfera; g.boundingBox = caja;
      const m = new THREE.Mesh(g, this.mat); m.position.set(e.X, 0, e.Z); m.scale.set(e.S / r.extent, .1, e.S / r.extent); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.castShadow = e.z === 14; m.receiveShadow = true; m.visible = false; m.userData = { cuad: i, n: n / 3 }; m.customDepthMaterial = this.prof; this.grupo.add(m); e.malla.push(m); }
  }
  /** Enciende las teselas listas y apaga los cuartos lejanos que ya tapa el detalle. */
  mostrar() {
    const q = new Set(this.deseadas.map(t => t.clave)); let tri = 0, casas = 0, dMin = Infinity;
    for (const t of this.deseadas) if (t.z === 14 && this.t.get(t.clave)?.estado !== 'lista') dMin = Math.min(dMin, t.d);
    this.u.uRadio.value = Math.max(300, this.radio ?? 3000);
    for (const e of this.t.values()) { if (!e.malla) continue; const si = q.has(e.clave); for (const m of e.malla) { m.visible = si; if (si && e.z === 13) { const h = this.t.get(`14/${e.x * 2 + (m.userData.cuad & 1)}/${e.y * 2 + (m.userData.cuad >> 1)}`); if (h?.estado === 'lista' && q.has(h.clave)) m.visible = false; } if (m.visible) tri += m.userData.n; } if (si) casas += e.casas; }
    this.triangulos = tri; this.casas = casas; this.completas = !this.pidiendo && this.deseadas.every(t => this.t.get(t.clave)?.estado === 'lista');
  }
  /** En el reflejo del agua basta la ciudad cercana: se apagan las teselas lejanas mientras se dibuja */
  soloCerca(si, radio) { for (const e of this.t.values()) if (e.malla) for (const m of e.malla) { if (si) { m.userData.antes = m.visible; if (m.visible && (e.z === 13 || Math.hypot(Math.max(e.X - this.u.uFoco.value.x, 0, this.u.uFoco.value.x - e.X - e.S), Math.max(e.Z - this.u.uFoco.value.y, 0, this.u.uFoco.value.y - e.Z - e.S)) > radio)) m.visible = false; } else m.visible = m.userData.antes; } }
  get lista() { return !this.hay || !!this.completas; }
  tocar(o, d) { return pedir({ tipo: 'tocar', o, d, claves: this.deseadas.filter(t => t.z === 14).map(t => t.clave) }); }
  *tinacos() { for (const t of this.deseadas) if (t.z === 14) { const e = this.t.get(t.clave); if (e?.tinacos?.length) yield e; } }
}
