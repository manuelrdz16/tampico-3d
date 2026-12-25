// Pavimento de cerca: asfalto con parches y grietas, guarnición, banqueta con juntas, rayas y cruces. Se dibuja sobre las calles del mapa y bajo sus nombres.
// El trazo y la clase de cada calle son dato (OpenStreetMap). El material, las rayas, los cruces y las banquetas son dibujo.
import * as THREE from 'three';
import { tesela } from './datos.js';
import { pedir } from './hilo.js';
import { lado, esquinaX, esquinaZ, rango, OX, OY, E } from './marco.js';
import { CIELO } from './cielo.js';
import { TEXTURA } from './textura.js';
import { RELIEVE, BRILLO } from './relieves.js';
import { Suelo } from './suelo.js';
const Z = 14, K = 2 ** Z, LEJOS = 1500;

const VERT = /* glsl */`
attribute vec4 aVia; attribute vec4 aTipo; uniform vec2 uEsquina; varying vec4 vVia; varying vec2 vM; varying float vY; flat varying vec3 vTipo;
void main() { vVia = aVia; vY = position.y; vTipo = vec3( aTipo.xy, aTipo.z / 255. ); vM = position.xz + uEsquina; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }`;
const FRAG = /* glsl */`
uniform highp sampler2D uRuido; uniform highp sampler2DArray uRelieve; uniform float uNoche; uniform float uBrilla; uniform vec3 uSolDir; uniform vec3 uSolCol; uniform vec3 uAlto; uniform vec3 uHor; varying vec4 vVia; varying vec2 vM; varying float vY; flat varying vec3 vTipo;
float azar( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float franja( float x, float a, float b, float w ) { float s = clamp( ( x - a ) / w + .5, 0., 1. ) * clamp( ( b - x ) / w + .5, 0., 1. ); return mix( s, b - a, smoothstep( .45, 1.1, w ) ); }
float borde( float x, float a, float w ) { return clamp( ( x - a ) / w + .5, 0., 1. ); }
${BRILLO}void main() {
  float mp = min( length( dFdx( vM ) ), length( dFdy( vM ) ) ), alfa = 1. - smoothstep( .16, .5, mp ), s = vVia.x, t = vVia.y, hw = vVia.z, D = vVia.w, sem = vTipo.z, at = abs( t ), ws = max( fwidth( vVia.x ), 1e-4 ) * 1.1, wt = max( fwidth( vVia.y ), 1e-4 ) * 1.1; int clase = int( vTipo.y + .5 );
  if ( alfa < .01 ) discard; vec4 T = texture( uRuido, vM * .031 ), F = texture( uRuido, vM * .15 ); vec3 c; float capa = vTipo.x < .5 || vTipo.x > 1.5 && vTipo.x < 2.5 ? ( clase == 3 && sem < .3 ? 3. : 5. ) : 6., liso = 1.; vec4 R = texture( uRelieve, vec3( vM / ( capa == 5. ? 1.3 : 2.2 ), capa ) );
  if ( vTipo.x > 2.5 ) { // patio o cochera pegada a la casa: firme de cemento, loseta de barro o adoquín. s corre por el muro, t se aleja de él y D es su ancho
    float loza = clase == 1 ? .33 : clase == 2 ? .2 : 2.4; vec2 q = vec2( s, t ) / loza, w = vec2( ws, wt ) / loza; c = clase == 1 ? vec3( .72, .5, .4 ) : clase == 2 ? vec3( .7, .66, .6 ) : mix( vec3( .74, .73, .7 ), vec3( .81, .79, .74 ), sem ); c *= .96 + .1 * azar( mod( floor( q ), 733. ) + sem * 31. ) * ( 1. - smoothstep( .3, .9, max( w.x, w.y ) ) );
    c *= 1. - .22 * max( franja( fract( q.x ), 0., clase == 0 ? .008 : .06, w.x ), franja( fract( q.y ), 0., clase == 0 ? .008 : .06, w.y ) ); c *= .9 + .2 * T.r; c *= 1. - .25 * F.a * step( .4, sem ); c = mix( c, vec3( .6, .54, .43 ), smoothstep( .58, .74, T.r + .25 * smoothstep( D - 1., D, t ) - .1 ) * .55 ); c *= 1. - .22 * ( 1. - smoothstep( 0., .35, t ) );
    alfa *= 1. - borde( t + ( F.r - .5 ) * .3, D - .2, wt + .03 ); if ( alfa < .35 ) discard;
  } else if ( vTipo.x > .5 && vTipo.x < 1.5 ) { // banqueta
    float e = at - hw, q = s / 1.7, losa = azar( vec2( mod( floor( q ), 977. ), sem * 91. + step( 0., t ) * 7. ) ); c = vec3( .775, .755, .71 ) * ( .93 + .1 * losa * ( 1. - smoothstep( .3, .9, ws / 1.7 ) ) );
    c *= 1. - .2 * max( franja( fract( q ), 0., .022, ws / 1.7 ), franja( e, .2, .235, wt ) ); c *= .95 + .1 * T.r; c *= .96 + .08 * F.g; c *= 1. - .22 * F.a * step( .72, losa );
    c = mix( c, vec3( .62, .6, .5 ), smoothstep( .62, .75, T.r ) * .5 ); // tierra
    float g = 1. - borde( e, .2, wt ); vec3 guar = vec3( .84, .825, .79 ); guar = mix( guar, vec3( .87, .7, .24 ), step( D, 7. ) * step( .45, sem ) * smoothstep( .28, .55, F.r ) * .85 ); c = mix( c, guar * ( .93 + .1 * T.g ), g ); c *= 1. - .3 * franja( e, - .12, .02, wt );
    alfa *= 1. - borde( at, hw + ( clase == 3 ? 1.5 : 2.1 ), wt + .03 ); if ( alfa < .35 ) discard;
  } else { // arroyo
    bool losa = clase == 3 && sem < .3; vec2 celda = vec2( mod( floor( s / 6.5 ), 977. ), sem * 83. );
    if ( losa ) { c = vec3( .705, .69, .655 ); c *= 1. - .16 * max( franja( fract( s / 3.4 ), 0., .018, ws / 3.4 ), franja( t, - .035, .035, wt ) ); c *= .97 + .06 * azar( vec2( mod( floor( s / 3.4 ), 977. ), sem * 31. + step( 0., t ) ) ); }
    else { c = mix( vec3( .575, .565, .55 ), vec3( .645, .63, .605 ), clamp( sem * .8 + ( T.r - .5 ) * .9, 0., 1. ) );
      float h = azar( celda ), h2 = azar( celda + 3.7 ); if ( h < .3 ) { float x = fract( s / 6.5 ) * 6.5, a = .5 + h2 * 2., l = 1.2 + h * 9., b = ( h2 * 1.5 - .95 ) * hw, w = .7 + h2 * 1.3, p = borde( x, a, ws ) * ( 1. - borde( x, a + l, ws ) ) * borde( t, b, wt ) * ( 1. - borde( t, b + w, wt ) ) * step( abs( b ) + w, hw * 1.6 ); c = mix( c, c * ( h2 < .5 ? .84 : 1.08 ), p ); } }
    liso = losa ? .5 : .75 + .5 * T.b; c *= .955 + .09 * F.g; c *= 1. - .24 * F.a * smoothstep( .45, .6, T.r ) * ( 1. - smoothstep( .04, .15, mp ) ); c *= 1. - .055 * smoothstep( .3, 1., cos( ( at / hw - .5 ) * 9.4 ) ) * smoothstep( .3, .6, T.b ); // grietas y huella de las llantas
    if ( vTipo.x < .5 ) {
      c = mix( c, vec3( .72, .68, .6 ), smoothstep( hw - .9, hw, at + ( T.r - .5 ) * .7 ) * .5 * smoothstep( - .5, 1.5, D ) ); // tierra junto a la guarnición
      float libre = smoothstep( 3.6, 4., D ), usada = .5 + .5 * smoothstep( .3, .55, F.r ), raya = 0., dis = franja( fract( s / 7.5 ), .0, .4, ws / 7.5 );
      if ( clase == 2 ) raya = franja( t, - .07, .07, wt ) * dis; else if ( clase < 2 ) raya = max( ( franja( t, hw * .33 - .07, hw * .33 + .07, wt ) + franja( t, - hw * .33 - .07, - hw * .33 + .07, wt ) ) * dis, franja( at, hw - .5, hw - .38, wt ) ); raya *= libre;
      if ( clase > 0 && clase < 4 ) { float cruce = azar( vec2( sem * 211., 5. ) ) < ( clase < 3 ? 1. : .22 ) ? 1. : 0.; raya = max( raya, cruce * borde( D, .7, ws ) * ( 1. - borde( D, 2.9, ws ) ) * franja( fract( t / .95 ), .24, .72, wt / .95 ) * ( 1. - borde( at, hw - .35, wt ) ) ); if ( clase < 3 ) raya = max( raya, borde( D, 3.5, ws ) * ( 1. - borde( D, 3.85, ws ) ) * ( 1. - borde( at, hw - .4, wt ) ) ); }
      c = mix( c, vec3( .92, .91, .87 ), raya * usada * .8 ); }
  }
  // Relieve y brillo: el grano toma el sol y, al ras, el pavimento gastado por las llantas espejea el cielo
  { vec2 q = R.rg * 2. - 1.; vec3 V = normalize( cameraPosition - vec3( vM.x, vY, vM.y ) ); c *= 1. + ( R.b - .5 ) * .3 + clamp( dot( q, uSolDir.xz ) / max( uSolDir.y, .4 ), - .5, .5 ) * .4 * ( 1. - uNoche );
    float asp = mix( 1., R.a, liso ); if ( capa == 5. ) asp -= .11 * smoothstep( .3, 1., cos( ( at / hw - .5 ) * 9.4 ) ); asp = clamp( asp, .3, 1. );
    if ( uBrilla > .5 ) { vec3 N = normalize( vec3( q.x * .5, 1., q.y * .5 ) ), Rf = reflect( - V, N ); c = mix( c, sqrt( mix( uHor, uAlto, clamp( Rf.y * 2., 0., 1. ) ) ), min( fresnel( V, N, .02 ) * ( 1. - asp ) * .85, .4 ) ); c += sqrt( uSolCol ) * min( destello( V, N, uSolDir, asp ) * .09, .3 ) * ( 1. - uNoche ); }
    else { float k = 1. - clamp( V.y + q.x * .1, 0., 1. ); k *= k; c = mix( c, uHor, min( k * k * ( 1. - asp ) * .75, .35 ) ); } } // en el teléfono, solo el cielo al ras
  // De noche: charcos de luz de los arbotantes, uno cada 28 m
  float foco = cos( s / 28. * 6.2832 ) * .5 + .5; c = mix( c, c * mix( vec3( 1.04, .8, .5 ), vec3( .95, .86, .72 ), vTipo.x == 1. ? .6 : 0. ) * ( .9 + .42 * foco * foco ), uNoche );
  gl_FragColor = vec4( c, alfa ); }`;

export class Calles {
  constructor({ relieve, edificios, receptor }) {
    Object.assign(this, { relieve, edificios, id: 'pavimento3d', type: 'custom', renderingMode: '3d', t: new Map(), S: lado(Z), r: rango(Z), alCambiar: () => { }, visible: true }); this.escena = new THREE.Scene(); this.escena.matrixWorldAutoUpdate = false;
    this.suelo = new Suelo(receptor); this.escena.add(this.suelo.malla); this.base = { uRuido: TEXTURA.uRuido, uRelieve: RELIEVE.uRelieve, uBrilla: RELIEVE.uBrilla, uNoche: CIELO.uNoche, uSolDir: CIELO.uSolDir, uSolCol: CIELO.uSolCol, uAlto: CIELO.uAlto, uHor: CIELO.uHor }; relieve.oyentes.push(() => { for (const e of this.t.values()) if (e.m) this.asentar(e); });
  }
  material(X, Zz) { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...this.base, uEsquina: { value: new THREE.Vector2(X, Zz) } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, stencilWrite: true, stencilFunc: THREE.NotEqualStencilFunc, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }); return m; }
  /** Teselas a la vista de cerca. Espera a que estén los edificios: solo hay banqueta donde hay casas. */
  actualizar(foco, dist, visible) {
    const si = this.activa = this.visible && TEXTURA.uPiso.value > 0 && dist < LEJOS; this.suelo.malla.visible = si && dist < 950; if (!si) return; this.suelo.alCambiar = this.alCambiar; if (this.suelo.malla.visible) this.suelo.actualizar(foco); const cx = Math.floor((foco.x * E + OX) * K), cy = Math.floor((foco.z * E + OY) * K);
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
      if (x < this.r[0] || y < this.r[1] || x > this.r[2] || y > this.r[3]) continue; const k = `14/${x}/${y}`, X = esquinaX(Z, x), Zz = esquinaZ(Z, y), S = this.S, d = Math.hypot(Math.max(X - foco.x, 0, foco.x - X - S), Math.max(Zz - foco.z, 0, foco.z - Zz - S)); let e = this.t.get(k); const ve = d < 900 && visible(X, Zz, S); if (e) { if (e.m) e.m.visible = ve; if (ve) e.visto = performance.now(); continue; } if (!ve || this.pide || (this.edificios.t.has(k) && this.edificios.t.get(k).estado !== 'lista')) continue;
      e = { x, y, X, Z: Zz, visto: performance.now() }; this.t.set(k, e); this.pide = true; tesela('base', Z, x, y).then(b => b ? pedir({ tipo: 'pavimento', clave: k, bytes: b, S, x0: X, z0: Zz }, [b]) : null).then(r => { if (r?.idx?.length) this.armar(e, r); }).catch(err => console.warn('pavimento', k, err)).finally(() => { this.pide = false; this.alCambiar(); });
    }
    for (const [k, e] of this.t) if (Math.abs(e.x - cx) > 1 || Math.abs(e.y - cy) > 1) { if (e.m) e.m.visible = false; if (this.t.size > 12 && performance.now() - e.visto > 8000) { if (e.m) { this.escena.remove(e.m); e.m.geometry.dispose(); e.m.material.dispose(); } this.t.delete(k); } }
  }
  armar(e, r) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('aVia', new THREE.BufferAttribute(r.via, 4)); g.setAttribute('aTipo', new THREE.BufferAttribute(r.tipo, 4)); g.setIndex(new THREE.BufferAttribute(r.idx, 1));
    const m = e.m = new THREE.Mesh(g, this.material(e.X, e.Z)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrix.setPosition(e.X, 0, e.Z); m.matrixWorld.copy(m.matrix); this.asentar(e); this.escena.add(m);
  }
  asentar(e) { const p = e.m.geometry.attributes.position, a = p.array; for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.max(0, this.relieve.altura(a[i] + e.X, a[i + 2] + e.Z)) + .1; p.needsUpdate = true; }
  /** Compila de antemano, sin trabar la página, los sombreadores que solo se usan de cerca: el primer acercamiento ya no se atora. */
  async precompilar(escena, edificios) {
    const r = escena.renderer; if (!r) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); const c = new THREE.Group(), p = new THREE.Scene();
    for (const m of [edificios.mat, edificios.matLejos]) { const o = new THREE.Mesh(g, m); o.receiveShadow = true; c.add(o); } const m = this.material(0, 0); p.add(new THREE.Mesh(g, m), new THREE.Mesh(g, this.suelo.malla.material)); await Promise.all([r.compileAsync(c, escena.camara, escena.escena), r.compileAsync(p, escena.camara)]); r.resetState(); g.dispose();
  }
  /** Va como capa propia, justo debajo de los nombres de las calles, con la cámara y el dibujante de la escena */
  capa(escena) { return { id: this.id, type: 'custom', renderingMode: '3d', render: (gl, o) => { const r = escena.renderer; if (!r || !this.activa) return; this.suelo.malla.matrixWorld.copy(this.suelo.receptor.matrix); r.resetState(); r.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); escena.camaraDesde(o); r.clearStencil(); r.render(this.escena, escena.camara); r.resetState(); } }; }
}
