// Agua de Tampico 3D: río, lagunas, canales y Golfo. Escrito desde cero para este atlas. Licencia MIT.
// Modelo, ecuaciones y límites en docs/agua.md. Nivel del agua: y = 0 en el marco local (x este, y arriba, z sur).
import * as THREE from 'three';
import { VIENTOS, BANDAS, olasDe, amplitudes, pendientes } from './agua/espectro.js';
import { vertPantalla, fragOlas, fragRuido, fragCampo, fragFlujo, fragColor } from './agua/pases.glsl.js';
import { vertAgua, fragAgua } from './agua/agua.glsl.js';
import { cintaOrilla } from './agua/orilla.js';
import { Reflejo } from './agua/reflejo.js';
import { Luces } from './agua/luces.js';
import { PILAS, ESCOLLERAS } from './agua/obras.js';

const TAU = Math.PI * 2, RADIO = 6371008.8, ORIGEN = [-97.8574, 22.2159];
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mercator = (lon, lat) => [(lon + 180) / 360, (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2];
export const unidadMercator = (lat) => 1 / (TAU * RADIO * Math.cos(lat * Math.PI / 180)); // unidades Mercator por metro

export const CALIDADES = {
  alta: { def: 'ALTA', olas: [52, 60, 64], tam: 256, fps: 60, picudas: true, reflejo: 720, cadaReflejo: 1, altoReflejo: 1600, alcanceReflejo: 5200, nivelRef: 5, obst: 14, campo: 1536, flujo: 1536, medio: true, aniso: 8, sesgo: -0.6, malla: true, orilla: 2600, luces: 160 },
  media: { def: 'MEDIA', olas: [34, 40, 44], tam: 256, fps: 30, picudas: true, reflejo: 320, cadaReflejo: 2, altoReflejo: 700, alcanceReflejo: 2600, nivelRef: 4, obst: 8, campo: 1536, flujo: 768, medio: false, aniso: 4, sesgo: -0.4, malla: false, orilla: 1300, luces: 80 },
  ligera: { def: 'LIGERA', olas: [0, 24, 28], tam: 128, fps: 20, picudas: false, reflejo: 0, cadaReflejo: 0, altoReflejo: 0, alcanceReflejo: 0, nivelRef: 0, obst: 4, campo: 1024, flujo: 512, medio: false, aniso: 1, sesgo: 0, malla: false, orilla: 0, luces: 0 },
};

const punto = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };

export class Agua {
  /**
   * renderer: WebGLRenderer compartido con MapLibre. calidad: 'alta' | 'media' | 'ligera'.
   * texturas: { campo, flujo, color, meta } (THREE.Texture con flipY=false y la primera fila al norte); todas opcionales.
   */
  constructor({ renderer, calidad = 'media', urlBase = '', texturas = {}, origen = ORIGEN, ladoTesela } = {}) {
    this.renderer = renderer; this.urlBase = urlBase; this.origen = origen; this.ladoTesela = ladoTesela;
    this.grupo = new THREE.Group(); this.grupo.name = 'agua'; this.teselas = new Map(); this.viento = 'brisa'; this.obstaculos = []; this.escolleras = [];
    this.pausada = false; this.opacidad = 1; this._t = 0; this._ultOlas = -1; this._ultCuadro = 0; this._cuadro = 0; this._sucio = true; this._pos = new THREE.Vector3(); this._v2 = new THREE.Vector2(); this._extras = { estelas: false, lluvia: false };
    this._fsq = { esc: new THREE.Scene(), cam: new THREE.Camera(), malla: new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))) }; this._fsq.malla.frustumCulled = false; this._fsq.esc.add(this._fsq.malla);
    const v = (x) => ({ value: x }), giro = (b) => new THREE.Vector3(Math.cos(b.giro), Math.sin(b.giro), 1 / b.L);
    this.U = {
      tA: v(null), tB: v(null), tC: v(null), tRuido: v(null), tCampo: v(null), tFlujo: v(null), tColor: v(null), tReflejo: v(null),
      uBbox: v(new THREE.Vector4(-1, -1, 1, 1)), uHayCampo: v(0), uAmp: v(new Float32Array(27)), uGiroA: v(giro(BANDAS[0])), uGiroB: v(giro(BANDAS[1])), uGiroC: v(giro(BANDAS[2])),
      uViento: v(new THREE.Vector4()), uRomp: v(new THREE.Vector4()), uCorr: v(new THREE.Vector4()), uRacha: v(new THREE.Vector2()), uLuzDir: v(new THREE.Vector3(0.3, 0.8, 0.5).normalize()), uLuzColor: v(new THREE.Color(3, 2.8, 2.5)), uAlto: v(new THREE.Color('#5b93c7')), uHoriz: v(new THREE.Color('#cfe0ea')),
      uResplandor: v(new THREE.Color(0, 0, 0)), uAureola: v(new THREE.Vector4()), uNiebla: v(new THREE.Vector4(1, 1, 1, 0)), uOpacidad: v(1), uNoche: v(0), uSesgo: v(0), uT: v(0), uObst: v([]), uNObst: v(0), uEsc: v(Array.from({ length: 4 }, () => new THREE.Vector4())), uNEsc: v(0), uAnchoEsc: v(10.8), uNubes: v(new THREE.Vector4(1, 0, 0, 0)), uNubeColor: v(new THREE.Color(1, 1, 1)), uSolCielo: v(new THREE.Vector3(0, 1, 0)),
      uMatReflejo: v(new THREE.Matrix4()), uRef: v(new THREE.Vector4()), uMalla: v(new THREE.Vector4()), uSigLuces: v(0.1), uLluvia: v(0), uBarco: v([new THREE.Vector4(), new THREE.Vector4()]), uBarcoB: v([new THREE.Vector4(), new THREE.Vector4()]), uCurva: v(new THREE.Vector2()),
    };
    this.texturas = { campo: texturas.campo ?? null, flujo: texturas.flujo ?? punto(128, 128, 0, 255), color: texturas.color ?? punto(104, 108, 82, 255), lluvias: texturas.colorLluvias ?? null }; this.meta = texturas.meta ?? {};
    this.alcanceMax = this.meta.alcance_max_m ?? this.meta.campo?.f_tope_m ?? this.meta.f_tope_m ?? this.meta.fetch_max_m ?? 100000;
    // agua_color guarda reflectancia·ganancia en sRGB: se deshace la ganancia y se realza 2.7x para que se lea junto a la ciudad
    const gan = this.meta.ganancia ?? this.meta.color?.ganancia ?? 4.5; this.ganColor = this.meta.gananciaVisor ?? (texturas.color ? 2.7 / gan : 1); this.temporada = this.texturas.lluvias ? 0.35 : 0;
    if (origen === ORIGEN) { const [ox, oy] = mercator(...ORIGEN), e = unidadMercator(ORIGEN[1]), m = (lon, lat) => { const [x, y] = mercator(lon, lat); return [(x - ox) / e, (y - oy) / e]; }; this._obras = { pilas: PILAS.map(([a, b, r]) => { const [x, z] = m(a, b); return { x, z, r }; }), escolleras: ESCOLLERAS.map(([a, b, c, d]) => { const [x1, z1] = m(a, b), [x2, z2] = m(c, d); return { x1, z1, x2, z2 }; }) }; this.obstaculos = this._obras.pilas; this.escolleras = this._obras.escolleras; }
    this.fijarCalidad(calidad); this.fijar({ viento: 'brisa', solDir: new THREE.Vector3(0.3, 0.8, 0.5) });
  }

  static async cargar({ urlBase = './datos/', ...resto }) {
    const base = urlBase.endsWith('/') ? urlBase : urlBase + '/', texturas = {};
    const img = async (n) => { try { const r = await fetch(base + n); if (!r.ok) return null; const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const t = new THREE.Texture(b); t.flipY = false; t.premultiplyAlpha = false; t.needsUpdate = true; return t; } catch { return null; } };
    const json = async () => { try { const r = await fetch(base + 'agua.json'); return r.ok ? await r.json() : {}; } catch { return {}; } };
    [texturas.campo, texturas.flujo, texturas.color, texturas.meta] = await Promise.all([img('agua_campo.png'), img('agua_flujo.png'), img('agua_color.webp'), json()]); texturas.colorLluvias = await img('agua_color_lluvias.webp');
    for (const k in texturas) if (!texturas[k]) delete texturas[k];
    return new Agua({ ...resto, urlBase: base, texturas });
  }

  // ---------- calidad y materiales
  fijarCalidad(nombre) {
    const q = CALIDADES[nombre] ?? CALIDADES.media; this.calidad = nombre; this.q = q; this._soltarPases(); const U = this.U;
    const rt = (w, h, half, mip, rep, an = 1) => { const t = new THREE.WebGLRenderTarget(w, h, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: an }); return t; };
    this.rtOlas = q.olas.map((n) => n ? rt(q.tam, q.tam, true, true, true, q.aniso) : null); [U.tA.value, U.tB.value, U.tC.value] = this.rtOlas.map((r) => r?.texture ?? null);
    this.rtRuido = rt(q.def === 'ALTA' ? 512 : 256, q.def === 'ALTA' ? 512 : 256, false, true, true, q.aniso > 1 ? 2 : 1); U.tRuido.value = this.rtRuido.texture;
    const im = this.texturas.campo?.image, W = Math.min(q.campo, im?.width ?? 1), H = im ? Math.round(W * im.height / im.width) : 1, W2 = im ? Math.min(q.flujo, im.width) : 1, H2 = im ? Math.round(W2 * im.height / im.width) : 1;
    this.rtCampo = rt(W, H, q.medio && !!im, !!im, false); this.rtFlujo = rt(W2, H2, false, false, false); U.tCampo.value = this.rtCampo.texture; U.tFlujo.value = this.rtFlujo.texture;
    for (const t of Object.values(this.texturas)) if (t) { t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; }
    const ic = this.texturas.color.image; this.rtColor = rt(Math.min(1024, ic.width), Math.round(Math.min(1024, ic.width) * ic.height / ic.width), false, ic.width > 1, false); U.tColor.value = this.rtColor.texture; U.uSesgo.value = q.sesgo; U.uHayCampo.value = im ? 1 : 0;
    const pase = (fs, un, def = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertPantalla, fragmentShader: fs, uniforms: un, defines: def, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.pOlas = q.olas.map((n, i) => n ? pase(fragOlas, { uOlas: { value: null }, uFase: { value: new Float32Array(n) }, uL: { value: BANDAS[i].L }, uFilo: { value: [0.85, 0.75, 0.6][i] } }, { N_OLAS: n, ...(q.picudas && i < 2 || q.def === 'ALTA' ? { PICUDAS: 1 } : {}) }) : null);
    this.pRuido = pase(fragRuido, {}); this.pCampo = pase(fragCampo, { tCampo: { value: this.texturas.campo }, uPaso: { value: new THREE.Vector2(1 / W, 1 / H) }, uCanal: { value: 0 } });
    this.pFlujo = pase(fragFlujo, { tFlujo: { value: this.texturas.flujo }, tCampo: { value: this.texturas.campo ?? punto(90, 60, 60, 255) }, tRuido: U.tRuido, uPaso: { value: new THREE.Vector2(1 / W2, 1 / H2) }, uLocal: { value: new THREE.Vector4() }, uEsc: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uNEsc: { value: 0 } });
    this.pColor = pase(fragColor, { tSecas: { value: this.texturas.color }, tLluvias: { value: this.texturas.lluvias ?? this.texturas.color }, uMezcla: { value: new THREE.Vector2(this.temporada, this.ganColor) } });
    U.uObst.value = Array.from({ length: q.obst }, () => new THREE.Vector4());
    this.reflejo?.dispose(); this.reflejo = q.reflejo ? new Reflejo(q.reflejo) : null; U.tReflejo.value = null; U.uRef.value.x = 0;
    this.luces?.dispose(); if (this.luces) this.grupo.remove(this.luces.malla); this.luces = q.luces ? new Luces(q.luces, U) : null; if (this.luces) { this.grupo.add(this.luces.malla); if (this._listaLuces) this.luces.fijar(this._listaLuces); }
    if (this.mallaMar) { this.grupo.remove(this.mallaMar); this.mallaMar.geometry.dispose(); this.mallaMar = null; }
    this._ruidoListo = false; this._sucio = true; this._ultOlas = -1; this._bbox(); this._ponerEscolleras(); this._materiales(); this._olas();
    if (q.malla) this._crearMallaMar();
    for (const t of this.teselas.values()) { t.agua.material = this.mat; if (t.orilla) t.orilla.material = this.matOrilla; }
    return this;
  }
  _materiales() {
    const q = this.q, base = { [q.def]: 1, N_OBST: q.obst, ...(q.reflejo ? { REFLEJO: 1 } : {}), ...(this._extras.estelas ? { ESTELAS: 1 } : {}), ...(this._extras.lluvia ? { LLUVIA: 1 } : {}) };
    const mk = (d, op) => new THREE.ShaderMaterial({ vertexShader: vertAgua, fragmentShader: fragAgua, defines: { ...base, ...d }, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), this.U), lights: true, transparent: true, side: THREE.DoubleSide, ...op });
    this.mat?.dispose(); this.matOrilla?.dispose(); this.matMalla?.dispose();
    this.mat = mk(q.malla ? { MALLA_ACTIVA: 1 } : {}, {}); this.matMalla = q.malla ? mk({ MALLA_ACTIVA: 1, MALLA: 1 }, {}) : null;
    this.matOrilla = mk({ ORILLA: 1 }, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    if (this.mallaMar) this.mallaMar.material = this.matMalla; for (const t of this.teselas?.values() ?? []) { t.agua.material = this.mat; if (t.orilla) t.orilla.material = this.matOrilla; }
  }
  _bbox() { // caja Mercator -> metros locales
    const [ox, oy] = mercator(...this.origen), e = unidadMercator(this.origen[1]), b = this.meta.bbox ?? this.meta.bbox_mercator, lb = this.meta.bboxLocal; let x0, z0, x1, z1;
    if (lb) [x0, z0, x1, z1] = lb; else if (b) { x0 = (b[0] - ox) / e; z0 = (b[1] - oy) / e; x1 = (b[2] - ox) / e; z1 = (b[3] - oy) / e; } else { x0 = z0 = -2e4; x1 = z1 = 2e4; }
    this.U.uBbox.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0)); this.pFlujo.uniforms.uLocal.value.set(x0, z0, x1 - x0, z1 - z0);
  }
  _olas() { // espectro del viento vigente
    const v = VIENTOS[this.viento], U = this.U, p = pendientes(this.viento, this.alcanceMax); amplitudes(this.viento, this.alcanceMax, U.uAmp.value);
    this.trenes = this.q.olas.map((n, i) => n ? olasDe(this.viento, i, n, this.alcanceMax) : null); this.trenes.forEach((t, i) => { if (t) this.pOlas[i].uniforms.uOlas.value = t.datos; });
    U.uViento.value.set(v.dir[0], v.dir[1], v.U, p.capilar); U.uRomp.value.x = v.romp.H; U.uRomp.value.y = TAU / v.romp.T; U.uSigLuces.value = Math.sqrt(p.total); this.pCampo.uniforms.uCanal.value = v.canal; this._sucio = true; this._ultOlas = -1;
  }
  _crearMallaMar() {
    const na = 224, nr = 128, pos = [], idx = []; for (let i = 0; i <= nr; i++) { const r = Math.pow(i / nr, 1.9); for (let j = 0; j < na; j++) { const a = (j + (i & 1) * 0.5) / na * TAU; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na; idx.push(a, a + na, b, b, a + na, b + na); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); this.mallaMar = new THREE.Mesh(g, this.matMalla); this.mallaMar.frustumCulled = false; this.mallaMar.receiveShadow = true; this.mallaMar.renderOrder = 6; this.mallaMar.visible = false; this.mallaMar.matrixAutoUpdate = false; this.grupo.add(this.mallaMar);
  }

  // ---------- teselas
  /** geometria: { position: Float32Array xz o xyz relativo a la esquina, index }. origen: esquina noroeste {x, z} en metros locales. */
  agregarTesela(clave, geometria, origen, { lado, orilla = true } = {}) {
    this.quitarTesela(clave); let { position, index } = geometria; if (position?.array) position = position.array; if (index?.array) index = index.array; if (!index?.length) return null;
    let mx = 0; for (let i = 0; i < index.length; i++) if (index[i] > mx) mx = index[i];
    if (position.length < (mx + 1) * 3) { const n = position.length / 2, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = position[i * 2]; p[i * 3 + 2] = position[i * 2 + 1]; } position = p; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setIndex(new THREE.BufferAttribute(index instanceof Uint32Array || index instanceof Uint16Array ? index : new Uint32Array(index), 1)); g.computeBoundingSphere();
    const poner = (m) => { m.position.set(origen.x, 0, origen.z); m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld(true); this.grupo.add(m); return m; };
    const t = { agua: poner(new THREE.Mesh(g, this.mat)), orilla: null, sin: !orilla || lado === 0, pos: position, index, origen, lado: lado ?? this.ladoTesela ?? this._lado(clave) }; t.agua.renderOrder = 5; t.agua.receiveShadow = true; this.teselas.set(clave, t); return t.agua;
  }
  _lado(clave) { const z = parseInt(clave, 10); return /^\d+\/\d+\/\d+$/.test(clave) ? 1 / (2 ** z) / unidadMercator(this.origen[1]) : 0; }
  quitarTesela(clave) { const t = this.teselas.get(clave); if (!t) return; for (const m of [t.agua, t.orilla]) if (m) { this.grupo.remove(m); m.geometry.dispose(); } this.teselas.delete(clave); }
  /** Rectángulo de mar abierto más allá de los datos, para que el horizonte no se corte. */
  agregarMarLejano({ x0, z0, x1, z1 }) { return this.agregarTesela('mar-lejano', { position: new Float32Array([0, 0, 0, x1 - x0, 0, 0, 0, 0, z1 - z0, x1 - x0, 0, z1 - z0]), index: new Uint16Array([0, 2, 1, 1, 2, 3]) }, { x: x0, z: z0 }, { lado: 0, orilla: false }); }

  // ---------- estado
  fijar(o = {}) {
    const U = this.U; if (o.viento && o.viento !== this.viento || (o.viento && !this.trenes)) { this.viento = VIENTOS[o.viento] ? o.viento : 'brisa'; this._olas(); }
    if (o.cieloAlto) U.uAlto.value.copy(o.cieloAlto); if (o.cieloHorizonte) U.uHoriz.value.copy(o.cieloHorizonte); if (o.opacidad !== undefined) U.uOpacidad.value = this.opacidad = o.opacidad;
    if (o.temporada !== undefined) { const k = o.temporada === 'lluvias' ? 1 : o.temporada === 'secas' ? 0 : +o.temporada || 0; if (k !== this.temporada) { this.temporada = k; this._sucio = true; } }
    if (o.nubes !== undefined) U.uNubes.value.x = o.nubes;
    if (o.solDir) (this._sol ??= new THREE.Vector3()).copy(o.solDir).normalize(); if (o.solColor) (this._solC ??= new THREE.Color()).copy(o.solColor); if (o.luna !== undefined) this._luna = o.luna; if (o.resplandor !== undefined) this._resp = o.resplandor;
    const s = this._sol, y = s.y, noche = suave(0.03, -0.12, y), kSol = suave(-0.035, 0.03, y); U.uNoche.value = noche; this._solC ??= new THREE.Color(3.2, 2.95, 2.6);
    if (y > -0.035) { U.uLuzDir.value.copy(s); U.uLuzDir.value.y = Math.max(0.012, y); U.uLuzDir.value.normalize(); U.uLuzColor.value.copy(this._solC).multiplyScalar(kSol); }
    else { const l = this._luna; if (l?.dir) U.uLuzDir.value.copy(l.dir).normalize(); else U.uLuzDir.value.set(-s.x * 0.6, 0.75, -s.z * 0.6).normalize(); if (l?.color) U.uLuzColor.value.copy(l.color); else U.uLuzColor.value.setRGB(0.075, 0.09, 0.125); U.uLuzColor.value.multiplyScalar(suave(-0.035, -0.12, y)); }
    U.uSolCielo.value.copy(s); const c = this._solC, mx = Math.max(c.r, c.g, c.b, 1e-4), b = kSol * (0.25 + 0.75 * (1 - noche)); U.uAureola.value.set(c.r / mx * b, c.g / mx * b, c.b / mx * b, 0); // resplandor alrededor del sol, como en la bóveda
    { const n = U.uNubeColor.value, d = 0.35 + 0.65 * (1 - noche), h = U.uHoriz.value, a = U.uAlto.value, f = (x, hh, aa) => 0.5 * (hh * 0.82 + aa * 0.06) + 0.5 * d * (0.4 + 0.6 * (x / mx * 0.5 + 0.5)); n.setRGB(f(c.r, h.r, a.r), f(c.g, h.g, a.g), f(c.b, h.b, a.b)); }
    const r = (this._resp ?? 1) * noche * 0.025; U.uResplandor.value.setRGB(r, r * 0.62, r * 0.34);
    if (o.niebla) { const k = (this._nie ??= new THREE.Color()).copy(o.niebla.color ?? U.uHoriz.value); if (this.renderer.outputColorSpace === THREE.SRGBColorSpace) k.convertLinearToSRGB(); U.uNiebla.value.set(k.r, k.g, k.b, o.niebla.densidad ?? 0); }
    this._cambio = true; return this;
  }
  /** pilas: [{x, z, r}] en el agua (puentes, duques de alba). escolleras: [{x1, z1, x2, z2}] eje del rompeolas. Metros locales. */
  fijarObstaculos({ pilas, escolleras, anchoEscollera = 21.6 } = {}) {
    this.U.uAnchoEsc.value = anchoEscollera / 2;
    if (pilas) this.obstaculos = pilas; if (escolleras) { this.escolleras = escolleras; this._ponerEscolleras(); } return this;
  }
  _ponerEscolleras() { const e = this.escolleras, f = this.pFlujo.uniforms; f.uNEsc.value = Math.min(8, e.length); this.U.uNEsc.value = Math.min(4, e.length); e.slice(0, 8).forEach((o, i) => { f.uEsc.value[i].set(o.x1, o.z1, o.x2, o.z2); if (i < 4) this.U.uEsc.value[i].set(o.x1, o.z1, o.x2, o.z2); }); this._sucio = true; }
  /** Luces cuyo reflejo se dibuja de noche: [{x, y, z, color, intensidad}] (intensidad en candelas relativas, 60 = farola). */
  fijarLuces(lista = []) { this._listaLuces = lista; this.luces?.fijar(lista); return this; }
  /** Hasta dos barcos con estela de Kelvin: [{x, z, rumbo (grados), rapidez m/s, eslora, manga}]. Lista vacía = apagado. */
  fijarBarcos(lista = []) { const hay = lista.length > 0; for (let i = 0; i < 2; i++) { const b = lista[i]; if (!b) { this.U.uBarcoB.value[i].set(1, 1, 1, 0); continue; } const r = b.rumbo * Math.PI / 180; this.U.uBarco.value[i].set(b.x, b.z, Math.sin(r), -Math.cos(r)); this.U.uBarcoB.value[i].set(Math.max(0.8, b.rapidez), b.eslora ?? 30, b.manga ?? 7, b.fuerza ?? 1); this.U.uCurva.value.setComponent(i, b.curva ?? 0); } if (hay !== this._extras.estelas) { this._extras.estelas = hay; this._materiales(); } return this; }
  fijarLluvia(k = 0) { this.U.uLluvia.value = k; const hay = k > 0; if (hay !== this._extras.lluvia) { this._extras.lluvia = hay; this._materiales(); } return this; }

  // ---------- por cuadro
  _pase(mat, rt) { const r = this.renderer; this._fsq.malla.material = mat; r.setRenderTarget(rt); r.render(this._fsq.esc, this._fsq.cam); }
  /** Avanza el agua. t en segundos (puede crecer sin límite). Llamar antes de dibujar la escena y después de renderer.resetState(). */
  actualizar(t, camara) {
    const U = this.U, q = this.q, r = this.renderer; if (this.pausada) t = this._t; this._t = t; const th = t % 3600;
    const toca = this._ultOlas < 0 || Math.abs(t - this._ultOlas) >= 0.92 / q.fps, m = camara?.matrixWorld.elements, h = m ? m[13] : 1e4; let rt0, ac;
    if (toca || this._sucio) {
      rt0 = r.getRenderTarget(); ac = r.autoClear; r.autoClear = false;
      if (!this._ruidoListo) { this._pase(this.pRuido, this.rtRuido); this._ruidoListo = true; }
      if (this._sucio) { if (this.texturas.campo) this._pase(this.pCampo, this.rtCampo); this._pase(this.pFlujo, this.rtFlujo); this.pColor.uniforms.uMezcla.value.x = this.temporada; this._pase(this.pColor, this.rtColor); this._sucio = false; for (const k in this.texturas) this.texturas[k]?.dispose(); } // los originales salen de la GPU; three los vuelve a subir si cambia el viento
      if (toca) {
        for (let i = 0; i < 3; i++) { const o = this.trenes[i]; if (!o || (i === 2 && h > 9000 && this._ultOlas >= 0)) continue; const f = this.pOlas[i].uniforms.uFase.value; for (let j = 0; j < o.n; j++) f[j] = (o.fase[j] - o.omega[j] * t) % TAU; this._pase(this.pOlas[i], this.rtOlas[i]); }
        const v = VIENTOS[this.viento], T = 7, a = (th / T) % 1, b = (a + 0.5) % 1; U.uT.value = th; U.uNubes.value.y = t * 0.004; U.uNubes.value.z = t * 0.0015; U.uRomp.value.z = (U.uRomp.value.y * t) % (TAU * 1024); U.uRomp.value.w = th; U.uCorr.value.set(a - 0.5, b - 0.5, 1 - Math.abs(1 - 2 * a), T * 0.9); U.uRacha.value.set(-v.dir[0] * v.U * th / 5200, -v.dir[1] * v.U * th / 5200); this._ultOlas = t;
      }
      r.setRenderTarget(rt0); r.autoClear = ac;
    }
    if (!m) return; const x = m[12], z = m[14];
    if (this.luces) this.luces.malla.visible = U.uNoche.value > 0.01 && h < 4000 && (this._listaLuces?.length ?? 0) > 0;
    // obstáculos más cercanos
    const ob = this.obstaculos, n = U.uObst.value.length; if (ob.length <= n) { ob.forEach((o, i) => U.uObst.value[i].set(o.x, o.z, o.r ?? 3, 0)); U.uNObst.value = ob.length; }
    else { let c = 0; for (let pasada = 0; pasada < n; pasada++) { let mejor = -1, dm = 1e18; for (let i = 0; i < ob.length; i++) { const d = (ob[i].x - x) ** 2 + (ob[i].z - z) ** 2; if (d < dm && !(ob[i]._u === this._cuadro)) { dm = d; mejor = i; } } if (mejor < 0) break; ob[mejor]._u = this._cuadro; const o = ob[mejor]; U.uObst.value[c++].set(o.x, o.z, o.r ?? 3, 0); } U.uNObst.value = c; }
    if (this.mallaMar) { const on = h < 260; this.mallaMar.visible = on; if (on) { const R = Math.min(1100, Math.max(260, h * 14)), fx = -m[8], fz = -m[10], fl = Math.hypot(fx, fz) || 1, cx = Math.round((x + fx / fl * R * 0.55) / 4) * 4, cz = Math.round((z + fz / fl * R * 0.55) / 4) * 4; U.uMalla.value.set(cx, cz, R, 18); this.mallaMar.matrix.makeTranslation(cx, 0, cz); this.mallaMar.matrixWorld.copy(this.mallaMar.matrix); } else U.uMalla.value.z = 0; }
    for (const t2 of this.teselas.values()) { // cinta de orilla: se construye la primera vez que la cámara se acerca
      if (!q.orilla) { if (t2.orilla) t2.orilla.visible = false; continue; } const s = t2.agua.geometry.boundingSphere, d = Math.hypot(t2.origen.x + s.center.x - x, t2.origen.z + s.center.z - z, h) - s.radius, cerca = d < q.orilla;
      if (cerca && !t2.orilla && !t2.sin && this._cintas !== this._cuadro) { const g = cintaOrilla({ position: t2.pos, index: t2.index }, t2.lado); this._cintas = this._cuadro; if (g) { const o = t2.orilla = new THREE.Mesh(g, this.matOrilla); o.position.copy(t2.agua.position); o.updateMatrix(); o.matrixAutoUpdate = false; o.updateMatrixWorld(true); o.renderOrder = 7; o.receiveShadow = true; this.grupo.add(o); } else t2.sin = true; }
      if (t2.orilla) t2.orilla.visible = cerca;
    }
    this._cuadro++; this._cambio = false;
  }
  /** Dibuja el reflejo plano si la cámara está lo bastante cerca. Devuelve true si dibujó. Llamar después de actualizar(). */
  prepararReflejo(renderer, escena, camara, objetosReflejables) {
    const q = this.q, R = this.reflejo, U = this.U; if (!R || !this.teselas.size) { U.uRef.value.x = 0; return false; }
    const m = camara.matrixWorld.elements, h = m[13], k = 1 - suave(q.altoReflejo * 0.6, q.altoReflejo, h); if (k <= 0.01 || h < 0.3) { U.uRef.value.x = 0; return false; }
    const moviendo = !this._mv || this._difiere(camara); // con la cámara quieta basta refrescar de vez en cuando
    if (R.activo && this._cuadro % (moviendo ? q.cadaReflejo * (1 + (this.ahorro ?? 0)) : 30)) { U.uRef.value.x = k; return false; }
    R.pintar(renderer, escena, camara, objetosReflejables, this.grupo); U.tReflejo.value = R.rt.texture; U.uMatReflejo.value.copy(R.mat); U.uRef.value.set(k, R.alto * Math.abs(camara.projectionMatrix.elements[5]) * 0.5, q.nivelRef, q.alcanceReflejo); return true;
  }
  _difiere(c) { const a = c.matrixWorldInverse.elements, p = c.projectionMatrix.elements, b = this._mv ??= new Float64Array(20); let d = 0; for (let i = 0; i < 16; i++) { d = Math.max(d, Math.abs(a[i] - b[i])); b[i] = a[i]; } d = Math.max(d, Math.abs(p[0] - b[16]), Math.abs(p[8] - b[17]), Math.abs(p[9] - b[18])); b[16] = p[0]; b[17] = p[8]; b[18] = p[9]; return d > 1e-5; }
  /** Milisegundos hasta que vale la pena otro cuadro sólo por el agua. Infinity = nada se mueve. */
  siguienteCuadro() { if (this.pausada || !this.teselas.size || this.opacidad <= 0) return Infinity; return 1000 / (this.viento === 'calma' ? Math.min(20, this.q.fps) : this.q.fps); }
  get quieta() { return !this._cambio && this.siguienteCuadro() === Infinity; }

  _soltarPases() { for (const r of [...(this.rtOlas ?? []), this.rtRuido, this.rtCampo, this.rtFlujo, this.rtColor]) r?.dispose(); for (const p of [...(this.pOlas ?? []), this.pRuido, this.pCampo, this.pFlujo, this.pColor]) p?.dispose(); }
  dispose() { for (const k of [...this.teselas.keys()]) this.quitarTesela(k); this._soltarPases(); this.reflejo?.dispose(); this.luces?.dispose(); this.mat?.dispose(); this.matOrilla?.dispose(); this.matMalla?.dispose(); this.mallaMar?.geometry.dispose(); this._fsq.malla.geometry.dispose(); for (const t of Object.values(this.texturas)) t?.dispose(); this.grupo.clear(); }
}
