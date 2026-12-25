// Capa personalizada de MapLibre que comparte una sola escena de Three: cámara real, sol, sombras, cielo y agua.
import * as THREE from 'three';
import { OX, OY, E, aLonLat, aLocal, LIMITES } from './marco.js';
import { CIELO, tinte, bruma, boveda, apuntar, ESQUINAS, OJO } from './cielo.js';
import { nuevaLuz, luz } from './sol.js';
import { TEXTURA } from './textura.js';

const MODELO = new THREE.Matrix4().set(E, 0, 0, OX, 0, 0, E, OY, 0, E, 0, 0, 0, 0, 0, 1);
const mM = new THREE.Matrix4(), mInv = new THREE.Matrix4(), v3 = new THREE.Vector3(), caja = new THREE.Box3(), luzM = new THREE.Matrix4(), q = new THREE.Quaternion(), CERO = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0);

export class Escena {
  constructor({ mapa, relieve, calidad }) {
    Object.assign(this, { mapa, relieve, calidad, id: 'ciudad3d', type: 'custom', renderingMode: '3d' });
    this.escena = new THREE.Scene(); this.escena.matrixWorldAutoUpdate = false; this.camara = new THREE.PerspectiveCamera(); this.camara.matrixAutoUpdate = false; this.camara.matrixWorldAutoUpdate = false;
    this.luz = nuevaLuz(); this.sol = new THREE.DirectionalLight('#fff', 3); this.sol.castShadow = true; this.sol.matrixAutoUpdate = false; this.sol.target.matrixAutoUpdate = false; this.hemi = new THREE.HemisphereLight('#fff', '#988', 1.3); this.escena.fog = new THREE.FogExp2('#fff', 5e-5);
    this.fondo = [tinte(), bruma(), boveda()]; this.uMancha = { value: 1 }; this.receptor = this.crearReceptor(); this.escena.add(this.sol, this.sol.target, this.hemi, this.receptor, ...this.fondo);
    this.foco = { x: 0, y: 0, z: 0 }; this.dist = 2000; this.frustum = new THREE.Frustum(); this.antes = []; this.reflejables = []; this.agua = null; this.sombraSucia = true; this.sombraClave = ''; this.t0 = performance.now(); this.cuadros = 0; this.rango = null; this.estadisticas = {};
  }
  onAdd(mapa, gl) {
    this.gl = gl; const r = this.renderer = new THREE.WebGLRenderer({ canvas: mapa.getCanvas(), context: gl, antialias: true }); r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.outputColorSpace = THREE.SRGBColorSpace;
    this.fondo[0].onBeforeRender = () => { if (!this.enReflejo) gl.depthRange(this.rango[0], this.rango[1]); }; this.alIniciar?.(r);
  }
  crearReceptor() { // malla que sigue al relieve y solo recibe la sombra
    const N = 72, g = new THREE.PlaneGeometry(1, 1, N, N); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv'); const m = new THREE.ShadowMaterial({ color: '#0c1a33', opacity: .4, fog: false, depthTest: false, depthWrite: false }); m.transparent = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vL; varying vec2 vS; void main() { vL = position.xz * 2.; vS = ( modelMatrix * vec4( position, 1. ) ).xz;'); Object.assign(s.uniforms, TEXTURA, { uMancha: this.uMancha }); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vL; varying vec2 vS; uniform highp sampler2D uRuido; uniform float uPiso; uniform float uMancha; void main() {').replace('#include <tonemapping_fragment>', `gl_FragColor.a *= 1. - smoothstep( .72, .98, length( vL ) );
if ( uPiso * uMancha > 0. ) { // de lejos, donde no llega suelo.js: manchones, matas y grano que oscurecen o asolean lo que pintó el mapa; se junta con la sombra en una sola pasada
  float mp = min( length( dFdx( vS ) ), length( dFdy( vS ) ) ), n = ( texture( uRuido, vS * .029 ).r - .5 ) * .5, z = log2( max( mp, 1e-4 ) * 256. );
  if ( mp < .22 ) n += ( textureLod( uRuido, vS * .61, max( z - .2, 0. ) ).g - .5 ) * .7 * ( 1. - smoothstep( .05, .22, mp ) ); n *= uPiso * ( 1. - smoothstep( .6, .95, length( vL ) ) );
  float a = n < 0. ? min( - n * .62, .22 ) : min( n * .16, .07 ), s = gl_FragColor.a, k = 1. - ( 1. - a ) * ( 1. - s ); gl_FragColor = vec4( ( ( n < 0. ? vec3( .05, .055, .03 ) : vec3( 1., .95, .82 ) ) * a * ( 1. - s ) + gl_FragColor.rgb * s ) / max( k, 1e-4 ), k ); }`); };
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = -95; o.frustumCulled = false; o.matrixAutoUpdate = false; o.userData.N = N; return o;
  }
  ponerHora(dia, hora) {
    const l = luz(dia, hora, this.luz); this.sol.color.copy(l.sol); this.sol.intensity = l.fuerza; this.hemi.color.copy(l.amb); this.hemi.groundColor.set('#b7a58c').multiply(l.suelo).multiplyScalar(.75); this.hemi.intensity = l.fuerzaAmb;
    CIELO.uAlto.value.copy(l.alto); CIELO.uHor.value.copy(l.hor); CIELO.uSolDir.value.copy(l.dir); CIELO.uSolCol.value.copy(l.sol); CIELO.uNoche.value = l.noche; CIELO.uSuelo.value.copy(l.suelo).convertLinearToSRGB(); this.escena.fog.color.copy(l.hor);
    this.receptor.material.opacity = THREE.MathUtils.lerp(.42, .16, l.noche); this.sombraSucia = true;
  }
  /** Cámara de Three a partir de las matrices de MapLibre */
  camaraDesde(o) {
    const c = this.camara; mM.fromArray(o.defaultProjectionData.mainMatrix).multiply(MODELO); c.projectionMatrix.fromArray(o.projectionMatrix); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixWorldInverse.multiplyMatrices(c.projectionMatrixInverse, mM); c.matrixWorld.copy(c.matrixWorldInverse).invert(); c.matrix.copy(c.matrixWorld);
    mInv.copy(mM).invert(); apuntar(mInv, c); this.frustum.setFromProjectionMatrix(mM); this.vp = mM;
  }
  /** Rayo de la cámara por un punto de la pantalla en píxeles CSS */
  rayo(px, py) { const c = this.mapa.getCanvas(), nx = px / c.clientWidth * 2 - 1, ny = 1 - py / c.clientHeight * 2, a = new THREE.Vector3().lerpVectors(ESQUINAS[0], ESQUINAS[1], (nx + 1) / 2), b = new THREE.Vector3().lerpVectors(ESQUINAS[3], ESQUINAS[2], (nx + 1) / 2); return { o: OJO.clone(), d: a.lerp(b, (ny + 1) / 2).normalize() }; }
  visible = (X, Z, S) => { caja.min.set(X - 30, -5, Z - 30); caja.max.set(X + S + 30, 130, Z + S + 30); return this.frustum.intersectsBox(caja); };
  enfocar() { // punto del suelo que se mira, un poco más cerca de la cámara que el centro
    const c = this.mapa.getCenter(); aLocal(c.lng, c.lat, this.foco); this.foco.y = this.relieve.altura(this.foco.x, this.foco.z); this.dist = Math.hypot(OJO.x - this.foco.x, OJO.y - this.foco.y, OJO.z - this.foco.z); const k = .22; this.cerca = this.cerca ?? { x: 0, z: 0 }; this.cerca.x = this.foco.x + (OJO.x - this.foco.x) * k; this.cerca.z = this.foco.z + (OJO.z - this.foco.z) * k;
    this.escena.fog.density = CIELO.uNiebla.value = 1 / (15000 + 1.9 * this.dist);
  }
  sombras() {
    const n = this.calidad(), s = this.sol.shadow, d = Math.max(this.dist, this.distMin ?? 0), r = THREE.MathUtils.clamp(d * .72, 260, 1900), paso = r > 1200 ? 160 : r > 600 ? 80 : 40, R = Math.ceil(r / paso) * paso, cx = Math.round(this.cerca.x / paso) * paso, cz = Math.round(this.cerca.z / paso) * paso, clave = `${R}/${cx}/${cz}`;
    if (d > 7000) { if (this.sol.castShadow) { this.sol.castShadow = false; this.receptor.visible = false; } return; }
    if (!this.sol.castShadow) { this.sol.castShadow = this.receptor.visible = true; this.sombraSucia = true; }
    if (clave !== this.sombraClave) { this.sombraClave = clave; this.sombraSucia = true; const y0 = this.relieve.altura(cx, cz), p = this.receptor.geometry.attributes.position, N = this.receptor.userData.N, L = R * 2.05; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const k = i * (N + 1) + j; p.array[k * 3 + 1] = Math.max(0, this.relieve.altura(cx + p.array[k * 3] * L, cz + p.array[k * 3 + 2] * L)) + .15; } p.needsUpdate = true; this.receptor.matrix.makeScale(L, 1, L).setPosition(cx, 0, cz); this.receptor.matrixWorld.copy(this.receptor.matrix); this.centroSombra = [cx, y0, cz, R]; }
    if (!this.sombraSucia || this.ahorro && clave === this.claveHecha && performance.now() - this.ultSombra < 450 * this.ahorro) return; this.sombraSucia = false; this.claveHecha = clave; this.ultSombra = performance.now();
    if (s.mapSize.x !== n.sombra) { s.mapSize.set(n.sombra, n.sombra); s.map?.dispose(); s.map = null; }
    const [x, y, z, rr] = this.centroSombra, l = this.luz.dirLuz, c = s.camera, F = 3200; c.left = c.bottom = -rr * 1.05; c.right = c.top = rr * 1.05; c.near = 50; c.far = F * 2; c.updateProjectionMatrix(); s.bias = -.00012 - rr * 6e-8; s.normalBias = rr / n.sombra * .7; s.radius = 1.6;
    // Anclar al texel para que la sombra no tiemble al moverse
    luzM.lookAt(l, CERO, ARRIBA); q.setFromRotationMatrix(luzM); const t = 2.1 * rr / n.sombra; v3.set(x, y, z).applyQuaternion(q.clone().invert()); v3.x = Math.round(v3.x / t) * t; v3.y = Math.round(v3.y / t) * t; v3.applyQuaternion(q);
    this.sol.target.position.copy(v3); this.sol.position.copy(v3).addScaledVector(l, F); this.sol.updateMatrix(); this.sol.matrixWorld.copy(this.sol.matrix); this.sol.target.updateMatrix(); this.sol.target.matrixWorld.copy(this.sol.target.matrix); this.renderer.shadowMap.needsUpdate = true;
  }
  render(gl, o) {
    const r = this.renderer, t = (performance.now() - this.t0) / 1000; if (!this.rango || this.cuadros < 5 || this.cuadros % 120 === 0) this.rango = gl.getParameter(gl.DEPTH_RANGE); this.cuadros++;
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; r.resetState(); if (w !== this.w || h !== this.h) { this.w = w; this.h = h; r.setViewport(0, 0, w, h); }
    this.camaraDesde(o); this.enfocar(); this.sombras(); CIELO.uT.value = t; for (const f of this.antes) f(t, this);
    gl.depthRange(0, 1); r.info.reset();
    if (this.agua?.visible && !this.sinReflejo) { this.enReflejo = true; for (const f of this.fondo) f.visible = false; const v = this.receptor.visible; this.receptor.visible = false; this.antesReflejo?.(true); try { this.agua.reloj = this.tAgua ?? t; this.agua.reflejo(r, this.escena, this.camara, this.reflejables); } catch (e) { if (!this.avisoReflejo) { this.avisoReflejo = true; console.error('reflejo', e); } } for (const f of this.fondo) f.visible = true; this.receptor.visible = v; this.antesReflejo?.(false); this.enReflejo = false; r.setRenderTarget(null); gl.depthRange(0, 1); }
    else if (this.agua?.visible) { this.agua.reloj = this.tAgua ?? t; this.agua.quieto?.(this.camara); r.setRenderTarget(null); }
    r.render(this.escena, this.camara); gl.depthRange(this.rango[0], this.rango[1]); this.estadisticas.triangulos = r.info.render.triangles; this.estadisticas.llamadas = r.info.render.calls; r.resetState();
  }
  /** Segunda capa, encima de los nombres del mapa, solo para los rótulos de monumentos */
  capaRotulos(grupo) { const e = new THREE.Scene(); e.matrixWorldAutoUpdate = false; e.add(grupo); return { id: 'rotulos3d', type: 'custom', renderingMode: '3d', render: () => { const r = this.renderer; r.resetState(); r.setViewport(0, 0, this.w, this.h); r.render(e, this.camara); r.resetState(); } }; }
  onRemove() { this.renderer?.dispose(); }
}
export { aLonLat, LIMITES };
