// Modo manejo: auto por las calles y lancha por el agua. Se carga hasta que alguien lo pide.
import * as THREE from 'three';
import { LngLat } from 'maplibre-gl';
import { aLocal, aLonLat, LIMITES } from '../marco.js';
import { CIELO } from '../cielo.js';
import { BANDAS, VIENTOS } from '../agua/espectro.js';
import { PILAS } from '../agua/obras.js';
import { eje, sobre } from './viaducto.js';
import { Auto, Lancha, Oleaje, giroCorto, desvio } from './fisica.js';
import { Terreno } from './terreno.js';
import { auto as modeloAuto, lancha as modeloLancha, sombra, Rocio } from './modelos.js';
import { Mando } from './mando.js';
const G = Math.PI / 180, lim = (x, a, b) => Math.min(b, Math.max(a, x)), PASO = 1 / 90;
/** Cámaras: distancia atrás, altura, altura de la mira, adelanto de la mira, rapidez con que sigue el rumbo */
const CAMARAS = { auto: [[9.6, 3.2, 1.2, 6, 4.2], [25, 11, 1, 8, 3], [-1.15, 1.46, 1.3, 14, 14]], lancha: [[12.5, 3.9, 1.2, 6, 2.6], [32, 13, .8, 9, 2], [-.4, 2.05, 1.5, 16, 9]] };
const pilas = PILAS.map(([a, b, r]) => ({ ...aLocal(a, b), r })), HORAS = [17.1, 18.6, 20.5, 8, 12.5], VUELTA = ['brisa', 'norte', 'calma'], NV = { brisa: 'Brisa', norte: 'Norte', calma: 'Calma' };

export class Manejo {
  constructor({ mapa, escena, relieve, mar, monumentos, puentes, vida, api, alSalir }) {
    Object.assign(this, { mapa, escena, mar, relieve, puentes, vida, api, alSalir, activo: false, cam: 0, congelado: /[?&]congelado=1/.test(location.search) }); this.suelo = new Terreno({ relieve, mar, monumentos, puentes }); this.suelo.seco = true; this.ola = new Oleaje(BANDAS); this.grupo = new THREE.Group(); this.grupo.name = 'vehiculo'; this.uNoche = CIELO.uNoche; this.rocio = new Rocio(); this.sombra = sombra(); this.frustra = 0;
    this.campo = { d: 40, ex: .3, cx: 0, cz: 0 }; this.E = new THREE.Euler(0, 0, 0, 'YXZ');
  }
  /** desde: [lon, lat, rumbo en grados] o null para empezar donde está la vista */
  async entrar(tipo, desde) {
    const m = this.mapa, c = desde ?? [m.getCenter().lng, m.getCenter().lat, m.getBearing()], p = aLocal(c[0], c[1]), h = (c[2] ?? m.getBearing()) * G; await this.suelo.cargar(p.x, p.z); let q;
    if (tipo === 'auto') { q = this.enCalle(p.x, p.z, h, desde ? 160 : 700); if (!q) return 'No hay una calle cerca. Acércate a la ciudad e inténtalo de nuevo.'; } else { if (!this.mar.agua) return 'El agua todavía se está cargando.'; const a = this.suelo.aguaCerca(p.x, p.z); if (!a) return 'No hay agua navegable cerca.'; q = { ...a, h }; await this.suelo.cargar(a.x, a.z); }
    const nuevo = !this.activo; this.tipo = tipo; this.v = tipo === 'auto' ? new Auto() : new Lancha(); this.v.poner(q.x, q.z, q.h, tipo === 'auto' ? this.relieve.altura(q.x, q.z) + (q.y ?? .1) : 0); if (q.alto) this.v.y = q.alto; this.suelo.cm = this.suelo.co = null; this.suelo.cercar(q.x, q.z);
    for (const o of [...this.grupo.children]) this.grupo.remove(o); this.modelo = tipo === 'auto' ? (this.mA ??= modeloAuto(this.uNoche)) : (this.mL ??= modeloLancha(this.uNoche)); this.grupo.add(this.modelo, tipo === 'auto' ? this.sombra : this.rocio.o); this.hc = this.v.h; this.dCam = null; this.corte = 0; this.nombre = this.detalle = '';
    if (nuevo) { this.antes = { fov: m.getVerticalFieldOfView(), max: m.getMaxZoom(), pitch: m.getMaxPitch(), min: m.getMinZoom() }; this.activo = true; this.mando = new Mando({ accion: a => this.accion(a), lienzo: m.getCanvasContainer() }); for (const k of ['dragPan', 'dragRotate', 'scrollZoom', 'touchZoomRotate', 'touchPitch', 'doubleClickZoom', 'keyboard', 'boxZoom']) m[k]?.disable(); m.stop(); m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); m.setMaxPitch(89); m.setMaxZoom(24); m.setCenterClampedToGround?.(false); this.escena.distMin = 600; this.escena.escena.add(this.grupo); this.escena.reflejables.push(this.grupo); document.body.classList.add('manejando'); this.nombres('none'); this.api.nombres.conducir(true); this.dpr = this.dpr0 = m.getPixelRatio(); this.lentos = this.cuenta = 0; this.med = 0; this.justo = false; }
    this.fv = 0; this.abre = 0; this.fov(); this.mando.tipo(tipo); this.mar.barco(tipo === 'lancha' ? this.barco() : null);
    this.t = null; this.acum = 0; this.colocar(0); this.camara(1); const n = this.vuelta = (this.vuelta ?? 0) + 1, f = t => { if (!this.activo || n !== this.vuelta) return; if (!this.congelado) this.cuadro(t); requestAnimationFrame(f); }; requestAnimationFrame(f); return null;
  }
  enCalle(x, z, h, max) { const v = this.suelo.via(x, z, max, 3, Math.sin(h), -Math.cos(h)); if (!v) return null; const s = sobre(v.x, v.z); if (s && s.y > this.relieve.altura(v.x, v.z) + .5) { const e = eje(s.s), si = Math.sin(e.a), co = Math.cos(e.a), ida = Math.sin(h) * co - Math.cos(h) * si >= 0 ? 1 : -1; return { x: e.x - si * 3.8 * ida, z: e.z + co * 3.8 * ida, h: Math.atan2(co * ida, -si * ida), alto: s.y }; } // en el puente, siempre por su derecha
    let a = Math.atan2(v.dx, -v.dz); if (Math.cos(a - h) < 0) a += Math.PI; const w = v.w > 2.4 ? Math.min(v.w * .42, 2.6) : 0; return { x: v.x + Math.cos(a) * w, z: v.z + Math.sin(a) * w, h: giroCorto(a) }; }
  salir() {
    if (!this.activo) return; this.activo = false; const m = this.mapa, a = this.antes, [lon, lat] = aLonLat(this.v.x, this.v.z), b = this.hc / G; this.mando.quitar(); this.escena.escena.remove(this.grupo); const r = this.escena.reflejables, i = r.indexOf(this.grupo); if (i >= 0) r.splice(i, 1); this.mar.barco(null); this.escena.sinReflejo = false; this.escena.distMin = 0; document.body.classList.remove('manejando'); this.nombres('visible'); this.api.nombres.conducir(false); if (this.dpr !== this.dpr0) m.setPixelRatio(this.dpr0);
    m.setVerticalFieldOfView(a.fov); m.setCenterClampedToGround?.(true); m.jumpTo({ center: [lon, lat], zoom: 17.3, pitch: 62, bearing: b }); m.setMaxPitch(a.pitch); m.setMaxZoom(a.max); for (const k of ['dragPan', 'dragRotate', 'scrollZoom', 'touchZoomRotate', 'touchPitch', 'doubleClickZoom', 'keyboard', 'boxZoom']) m[k]?.enable(); m.touchZoomRotate.enableRotation(); this.alSalir?.();
  }
  nombres(v) { for (const id of ['nombre-calles', 'nombre-servicios']) if (this.mapa.getLayer(id)) this.mapa.setLayoutProperty(id, 'visibility', v); } // acostados en el piso estorban; el nombre de la calle va arriba
  /** Campo de visión: se abre con la velocidad */
  fov(rap = this.abre ?? 0) { const c = this.mapa.getContainer(), v = c.clientHeight > c.clientWidth, f = Math.round((this.cam === 2 ? (v ? 74 : 60) : v ? 64 : 48) + rap * (v ? 14 : 16)); if (f !== this.fv) { this.fv = f; this.mapa.setVerticalFieldOfView(f); } this.vert = v; }
  accion(a) {
    if (a === 'salir') this.salir(); else if (a === 'camara') { this.cam = (this.cam + 1) % 3; this.fov(); this.mando.ayudar(['Cámara cercana', 'Cámara lejana', 'Cámara a bordo'][this.cam]); }
    else if (a === 'hora') { this.ih = ((this.ih ?? 0) + 1) % HORAS.length; this.api.hora(HORAS[this.ih]); const h = HORAS[this.ih]; this.mando.ayudar(`Son las ${String(h | 0).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`); } else if (a === 'viento') { const v = VUELTA[(VUELTA.indexOf(this.api.estado.viento) + 1) % 3]; this.api.viento(v); this.suelo.ventana = null; this.mando.ayudar('Viento: ' + NV[v]); }
    else if (a === 'otro') { const [lon, lat] = aLonLat(this.v.x, this.v.z); this.entrar(this.tipo === 'auto' ? 'lancha' : 'auto', [lon, lat, this.v.h / G]).then(e => { if (e) this.mando.ayudar(e); }); } else if (a === 'volver') this.volver();
  }
  volver() { const v = this.v; if (this.tipo === 'auto') { const q = this.enCalle(v.x, v.z, v.h, 400); if (q) { v.poner(q.x, q.z, q.h, v.y); v.y = q.alto ?? this.suelo.piso(q.x, q.z, v.y); } } else { const q = this.suelo.aguaCerca(v.x, v.z, 30); if (q) v.poner(q.x, q.z, v.h); } }
  /** Orillas, tableros bajos y pilas cerca de la lancha */
  estorbos(v) { const o = this.suelo.orillas, e = this.est; if (e && e.o === o && Math.hypot(v.x - e.x, v.z - e.z) < 25) return e.r; const T = this.puentes.topes, s = []; for (let i = 0; i < T.length; i += 4) if (Math.hypot(T[i] - v.x, T[i + 1] - v.z) < 90) s.push(T[i], T[i + 1], T[i + 2], T[i + 3]); for (const V = this.vida?.()?.topes ?? [], M = s, k = { i: 0 }; k.i < V.length; k.i += 4) if (Math.hypot(V[k.i] - v.x, V[k.i + 1] - v.z) < 130) M.push(V[k.i], V[k.i + 1], V[k.i + 2], V[k.i + 3]); const r = { orillas: s.length ? Float32Array.from([...o, ...s]) : o, pilas: [...pilas, ...this.puentes.pilas.filter(p => Math.hypot(p.x - v.x, p.z - v.z) < 90)] }; this.est = { o, x: v.x, z: v.z, r }; return r; }
  barco() { const v = this.v, k = this.tipo === 'lancha' ? lim((Math.abs(v.u) - .8) / 3, 0, 1) : 0; return { x: v.x, z: v.z, rumbo: v.h / G, rapidez: Math.max(1, Math.abs(v.u ?? 0)), eslora: 7, manga: 2.2, fuerza: k, curva: v.curva ?? 0 }; }
  /** Física de un cuadro. Con pocos cuadros por segundo da más pasos: el vehículo no se vuelve lento aunque el teléfono vaya justo. */
  avanzar(dt, mando) {
    const v = this.v, S = this.suelo; S.cargar(v.x, v.z); S.cercar(v.x, v.z); this.acum = Math.min(.3, this.acum + dt); const tA = this.escena.tAgua ?? 0; let mundo;
    if (this.tipo === 'auto') { mundo = { via: S.via(v.x, v.z, 30, 4, Math.sin(v.h), -Math.cos(v.h)), piso: S.piso, muros: S.muros, orillas: S.orillas, puente: S.enPuente(v) }; if (mundo.puente) mundo.via = S.carrilPuente(v.x, v.z); else if (v.v > 3 && mundo.via) this.anticipar(mundo); }
    else { const c = this.campo = S.campo(v.x, v.z), w = VIENTOS[this.api.estado.viento], q = this.mar.agua; this.ola.preparar(q, c.ex, c.d, tA); const O = this.ola; mundo = { ola: (x, z) => O.altura(x, z) + (O.Hr > .02 ? O.playa(S.campo(x, z).d) : 0), viento: { x: w.dir[0], z: w.dir[1], U: w.U }, corriente: { x: c.cx, z: c.cz }, hondo: c.d, ...this.estorbos(v) }; const T = this.vida?.()?.estorbos(v.x, v.z); if (T?.length) mundo.pilas = [...mundo.pilas, ...T]; }
    S.sobrePuente = mundo.via?.puente; const [B0, B1] = this.borde ??= [aLocal(LIMITES[0], LIMITES[3]), aLocal(LIMITES[2], LIMITES[1])];
    while (this.acum >= PASO) { this.acum -= PASO; v.paso(PASO, mando, mundo); v.x = lim(v.x, B0.x + 60, B1.x - 60); v.z = lim(v.z, B0.z + 60, B1.z - 60); }
    return mundo;
  }
  /** Mira la calle que viene: guía el volante suelto y llega a cada curva a una velocidad que se puede tomar */
  anticipar(mundo) {
    const v = this.v, S = this.suelo, s = Math.sin(v.h), c = -Math.cos(v.h); let lim2 = Infinity;
    for (const [i, T] of [.55, 1, 1.6].entries()) { const L = Math.max(7 + i * 7, v.v * T), q = S.via(v.x + s * L, v.z + c * L, 14, 4, s, c); if (!q || q.d > q.w + 5) { if (i === 0) break; lim2 = Math.min(lim2, 81 + 26 * (L * .75)); break; } const g = Math.abs(desvio(q, v.h)); if (i === 0) mundo.lejos = q; if (g > .1) { const vc2 = Math.max(64, 9 * L / g); lim2 = Math.min(lim2, vc2 + 22 * L * .45); } }
    if (lim2 < Infinity) mundo.limite = Math.sqrt(lim2);
  }
  // ---------- cuadro
  cuadro(t) {
    if (document.hidden) { this.t = t; return; } if (this.t === null) this.t = t; const real = (t - this.t) / 1000; this.t = t; this.dt = Math.min(.1, real); this.calidad(real); const mundo = this.avanzar(Math.min(.3, real), this.mando.leer(this.dt));
    this.escena.sinReflejo = this.tipo === 'auto' && (this.suelo.aAgua ?? 0) > (this.justo ? 90 : 700); this.colocar(this.dt); if (this.tipo === 'lancha') this.salpicar(this.dt); this.camara(this.dt); this.letrero(t, mundo); this.mapa.triggerRepaint();
  }
  calidad(dt) { // si el teléfono no alcanza, baja la resolución en vez de trabarse
    if (dt <= 0 || dt > 1.5) return; dt = Math.min(dt, .3); this.med = this.med ? this.med * .94 + dt * .06 : dt; this.cuenta = (this.cuenta ?? 0) + dt; this.lentos++; if (this.lentos < 12 || this.cuenta < 1.6 || this.med < .030) return; this.lentos = this.cuenta = 0;
    if (this.dpr > .86) { this.dpr = Math.max(.85, this.dpr * (this.med > .05 ? .7 : .82)); this.mapa.setPixelRatio(this.dpr); } else this.justo = true;
  }
  colocar(dt) {
    const v = this.v, m = this.modelo, E = this.E;
    if (this.tipo === 'auto') {
      const { caj, ruedas } = m.userData; E.set(Math.atan(v.lomo), -v.h, Math.atan(v.lado)); m.quaternion.setFromEuler(E); m.position.set(v.x, v.y, v.z); caj.rotation.set(v.cabeceo, 0, -v.balanceo); for (const r of ruedas) { r.giro.rotation.y = r.del ? -v.volante : 0; r.m.rotation.x = -v.rueda; }
      const l = this.escena.luz.dirLuz ?? this.escena.luz.dir, s = this.sombra, k = lim(1 / Math.max(.3, l.y), 1, 3) * .22; s.quaternion.copy(m.quaternion); s.position.set(v.x - l.x * k, v.y + .05, v.z - l.z * k); s.material.opacity = .42 - .2 * this.uNoche.value;
    } else { E.set(v.cab, -v.h, v.bal); m.quaternion.setFromEuler(E); m.position.set(v.x, v.y, v.z); this.mar.barco(this.barco()); }
    this.grupo.updateMatrixWorld(true); void dt;
  }
  salpicar(dt) {
    const v = this.v, R = this.rocio, s = Math.sin(v.h), c = -Math.cos(v.h), l = this.escena.luz, k = 1 - .82 * l.noche; R.u.uC.value.setRGB(k, k, k); R.u.uP.value = this.mapa.getCanvas().height * .9; this.resto = (this.resto ?? 0) + dt * (lim((Math.abs(v.u) - 4) * 5, 0, 55) + Math.min(260, v.pantoque * 240) + Math.abs(v.w) * 10);
    while (this.resto > 1) { this.resto--; const l2 = Math.random() < .5 ? -1 : 1, q = 1.7 - Math.random() * 1.8, f = lim(v.u / 16, .2, 1.2), a = 1 + v.pantoque * 1.4; R.echar(v.x + s * q - c * l2 * .95, v.y + .12, v.z + c * q + s * l2 * .95, s * v.u * .55 - c * l2 * (1.8 + Math.random() * 2.4) * f * a, (1.1 + Math.random() * 1.9) * f * a, c * v.u * .55 + s * l2 * (1.8 + Math.random() * 2.4) * f * a); } R.paso(dt);
  }
  camara(dt) {
    const v = this.v, C = CAMARAS[this.tipo][this.cam], [atras, alto, mira, ade, seg] = C, m = this.mapa, ini = this.dCam === null, k = ini ? 1 : 1 - Math.exp(-dt * seg), W = m.getContainer(); if ((W.clientHeight > W.clientWidth) !== this.vert) this.fov();
    this.hc = giroCorto(this.hc + giroCorto(v.h - this.hc) * k); const h = this.hc + this.mando.mira.x, s = Math.sin(h), c = -Math.cos(h), rap = Math.min(1, Math.abs(v.v) / (this.tipo === 'auto' ? 46 : 27)), D = atras > 0 ? atras * (1 + .1 * rap) : atras, yv = this.yc = ini ? v.y : this.yc + (v.y - this.yc) * (1 - Math.exp(-dt * (this.cam === 2 ? 20 : 6)));
    this.abre = ini ? 0 : (this.abre ?? 0) + (rap ** 1.3 - (this.abre ?? 0)) * (1 - Math.exp(-dt * 2.2)); this.fov();
    let d = D; if (D > 0 && this.tipo === 'auto' && !this.suelo.enPuente(v)) d = Math.min(D, Math.max(3.2, this.libre(v.x, v.z, -s, -c, D + .8) - .8)); this.dCam = ini ? d : this.dCam + (d - this.dCam) * (1 - Math.exp(-dt * (d < this.dCam ? 14 : 2.2))); d = this.dCam;
    const falta = D > 0 ? D - d : 0, ex = v.x - s * d, ez = v.z - c * d; let ey = yv + alto + falta * .55 + this.mando.mira.y * Math.max(4, D); ey = Math.max(ey, this.relieve.altura(ex, ez) + 1); if (this.tipo === 'lancha') { // al pasar bajo un puente la cámara se agacha con la lancha
      let te = null; if (D > 0) for (const q of [-d - 3, -d, -d * .5, 0, 9, 17]) { const y = this.puentes.techo(v.x + s * q, v.z + c * q, 1.5); if (y !== null && y > 2.3) te = Math.min(te ?? 99, y); } if (te !== null) this.te = te; this.agacha = (this.agacha ?? 0) + ((te !== null ? 1 : 0) - (this.agacha ?? 0)) * (1 - Math.exp(-dt * (te !== null ? 4.5 : 2))); if (this.te) ey += (Math.min(ey, Math.max(1.5, this.te - .9)) - ey) * this.agacha; ey = Math.max(ey, 1.3); }
    const tx = v.x + s * ade, tz = v.z + c * ade, ty = Math.min(ey - .12, yv + mira + (this.cam === 2 ? (this.tipo === 'auto' ? v.lomo : v.cab * .5) * ade : 0));
    const [a, b] = aLonLat(ex, ez), [p, q] = aLonLat(tx, tz); m.jumpTo(m.calculateCameraOptionsFromTo(new LngLat(a, b), ey, new LngLat(p, q), ty));
  }
  /** Distancia libre de muros desde un punto hacia una dirección */
  libre(x, z, dx, dz, max) { const S = this.suelo.muros; let m = max; for (let i = 0; i < S.length; i += 4) { const ax = S[i] - x, az = S[i + 1] - z, ex = S[i + 2] - S[i], ez = S[i + 3] - S[i + 1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue; const t = (ax * ez - az * ex) / den; if (t < .5 || t >= m) continue; const u = (ax * dz - az * dx) / den; if (u >= -.02 && u <= 1.02) m = t; } return m; }
  letrero(t, mundo) {
    if (t - (this.tl ?? 0) > 350) { this.tl = t; const v = this.v, [vo, va] = aLonLat(v.x, v.z); this.api.nombres.seguir(vo, va, v.h); if (this.tipo === 'auto') { const a = mundo.puente ? 'Puente Tampico' : mundo.via && mundo.via.d < mundo.via.w + 3 ? mundo.via.n : ''; this.nombre = a || (mundo.via && mundo.via.d < mundo.via.w + 3 ? 'Calle sin nombre' : 'Fuera de la calle'); const col = this.api.nombres.colonia(vo, va); this.detalle = 'Hacia el ' + ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'][Math.round((v.h / G + 360) % 360 / 45) % 8] + (col ? ', cerca de ' + col : ''); }
      else if (!this.pn && t - (this.tn ?? -9e9) > 1800) { this.pn = true; this.tn = t; this.suelo.cuerpo(v.x, v.z).then(r => { this.nombre = r.nombre || ({ mar: 'Golfo de México', rio: 'Río Pánuco', laguna: 'Laguna', canal: 'Canal' }[r.tipo] ?? 'Mar abierto'); }).catch(() => { }).finally(() => { this.pn = false; }); this.detalle = 'Viento: ' + NV[this.api.estado.viento].toLowerCase(); } }
    this.mando.tablero({ kmh: Math.abs(this.v.v) * 3.6, lugar: this.nombre ?? '', detalle: this.detalle ?? '' });
  }
}
export { CAMARAS };
