// Arranque del visor. Expone window.mapa y window.listo.
import 'maplibre-gl/dist/maplibre-gl.css';
import './interfaz.css';
import { Map as Mapa, setWorkerUrl } from 'maplibre-gl';
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import * as THREE from 'three';
import { registrarProtocolo } from './datos.js';
import { LIMITES, aLonLat, aLocal } from './marco.js';
import { NIVELES, elegir, guardar, automatica, tarjeta, Regulador } from './calidad.js';
import { perezoso, vigilar, trasPausa } from './resguardo.js';
import { diaDelAnio } from './sol.js';
import { Relieve } from './relieve.js';
import { Escena } from './escena.js';
import { Edificios } from './edificios.js';
import { Arboles } from './arboles.js';
import { Monumentos } from './monumentos.js';
import { Mar } from './mar.js';
import { Puentes } from './puentes.js';
import { Calles } from './calles.js';
import { Tiendas } from './tiendas.js';
import { TEXTURA } from './textura.js';
import { RELIEVE } from './relieves.js';
import { crearEstilo, rotulosDe, COLOR_SUELO } from './estilo.js';
import { porId, encender } from './capas.js';
import { crearInterfaz } from './interfaz.js';
import { Giro } from './giro.js';
import { Rutas } from './rutas.js';
import { Cinta } from './cinta.js';
import { Nombres } from './nombres.js';
import { getLang, t } from './i18n/index.js';

const q = new URLSearchParams(location.search), numero = (k, a, b, d) => { const v = parseFloat(q.get(k)); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
export const INICIO = innerWidth < innerHeight ? [-97.8583, 22.2119, 16, 73, 241] : [-97.8575, 22.2122, 16.3, 74, 232];
const [vlon, vlat, vz, vp, vb] = (() => { const v = (q.get('vista') ?? '').split(',').map(Number); return v.length >= 3 && v.every(Number.isFinite) ? [v[0], v[1], v[2], v[3] ?? 55, v[4] ?? 0] : INICIO; })();
const hoy = new Date(), fecha = /^(\d\d)-(\d\d)$/.exec(q.get('fecha') ?? '');
const gpu = tarjeta(), pedida = elegir(q.get('calidad'), gpu); if (!pedida.manual) pedida.nivel = trasPausa(pedida.nivel);
const estado = { hora: numero('hora', 0, 24, 17.1), dia: fecha ? diaDelAnio(new Date(2026, +fecha[1] - 1, +fecha[2])) : diaDelAnio(hoy), capa: porId(q.get('capa')).id, viento: ['brisa', 'norte', 'calma'].includes(q.get('viento')) ? q.get('viento') : 'brisa', satelite: q.get('satelite') === '1', calidad: pedida.nivel, manual: pedida.manual };
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const niveles = () => NIVELES[estado.calidad];
const ajuste = new Regulador(pedida), densidadPx = () => Math.min(devicePixelRatio || 1, niveles().dpr) * ajuste.estado.escala;
let sucio = true;
window.listo = false;

setWorkerUrl(new URL(urlWorker, import.meta.url).href); registrarProtocolo();
const fuentes = Promise.race([Promise.all(['600 16px "Atlas Texto"', '700 16px "Atlas Negrita"', 'italic 16px "Atlas Cursiva"', '16px "Atlas Cursiva"'].map(f => document.fonts.load(f).catch(() => { }))), new Promise(s => setTimeout(s, 2500))]);

async function arrancar() {
  await fuentes; const M = .06;
  const mapa = window.mapa = new Mapa({ container: 'mapa', style: crearEstilo(estado), center: [vlon, vlat], zoom: vz, pitch: vp, bearing: vb, minZoom: 9.6, maxZoom: 21.4, maxPitch: 80, maxBounds: [[LIMITES[0] - M, LIMITES[1] - M], [LIMITES[2] + M * 1.6, LIMITES[3] + M]], canvasContextAttributes: { antialias: true, powerPreference: 'high-performance' }, attributionControl: false, pixelRatio: densidadPx(), fadeDuration: 200, cancelPendingTileRequestsWhileZooming: false, renderWorldCopies: false, dragRotate: true, localIdeographFontFamily: false });
  mapa.on('error', e => console.warn('mapa', e.error?.message ?? e)); mapa.touchZoomRotate.enableRotation(); mapa.keyboard.enable();
  mapa.addImage('alfiler', alfiler()); vigilar(mapa.getCanvas(), () => window.atlas?.api.enlace());
  const relieve = new Relieve(), edificios = new Edificios(niveles), tiendas = new Tiendas({ relieve, edificios }), monumentos = new Monumentos({ relieve }), arboles = new Arboles({ calidad: niveles, relieve, edificios, tiendas }), mar = new Mar({ calidad: () => estado.calidad, niveles }), puentes = new Puentes({ relieve });
  const escena = new Escena({ mapa, relieve, calidad: niveles }), repintar = () => mapa.triggerRepaint();
  escena.escena.add(mar.grupo, edificios.grupo, tiendas.grupo, arboles.grupo, monumentos.grupo, puentes.grupo, mar.faroles); escena.reflejables = [edificios.grupo, monumentos.grupo, puentes.grupo, arboles.grupo]; escena.agua = mar; escena.antesReflejo = si => { vida?.enReflejo(si && estado.calidad !== 'alta'); edificios.soloCerca(si, estado.calidad === 'alta' ? 1400 : 500); for (const l of Object.values(arboles.lotes)) for (const [i, x] of l.entries()) x.m.visible = si ? i === 0 && l.length > 1 && x.n > 0 : x.n > 0; };
  const estadoAgua = () => ({ solDir: escena.luz.dir, solColor: escena.luz.sol.clone().multiplyScalar(Math.max(1.2, escena.luz.fuerza)), cieloAlto: escena.luz.alto, cieloHorizonte: escena.luz.hor, niebla: { color: escena.luz.hor, densidad: escena.escena.fog.density }, viento: estado.viento, hora: estado.hora });
  escena.alIniciar = r => { mar.iniciar(r, estadoAgua()).catch(e => { console.error('agua', e); mar.fallo = true; mar.listo = true; }); };
  const ensuciar = () => { sucio = true; repintar(); }; edificios.alCambiar = e => { escena.sombraSucia ||= e.z === 14; if (e.z === 14) arboles.ultima = null; ensuciar(); }; monumentos.alCambiar = () => { escena.sombraSucia = true; ensuciar(); }; puentes.alCambiar = monumentos.alCambiar; mar.alCambiar = ensuciar; arboles.alCambiar = ensuciar; relieve.oyentes.push(() => { arboles.t.clear(); arboles.ultima = null; escena.sombraClave = ''; ensuciar(); });

  // Antes de cada cuadro: qué teselas, árboles y rótulos tocan. Solo se recalcula si la cámara se movió.
  const calles3d = new Calles({ relieve, edificios, receptor: escena.receptor }); calles3d.alCambiar = ensuciar; calles3d.escena.add(tiendas.piso); tiendas.alCambiar = ensuciar;
  let manejo = null, vida = null; const ult = { x: 0, z: 0, d: 0, b: 0, p: 0 }, reloj = { value: 0 }; let densidad = 0;
  escena.antes.push(t => {
    const c = escena.cerca, d = Math.max(escena.dist, escena.distMin ?? 0), b = mapa.getBearing(), p = mapa.getPitch(), F = Math.hypot(c.x - ult.x, c.z - ult.z) > d * .03 || Math.abs(d / ult.d - 1) > .04 || Math.abs(b - ult.b) > (manejo?.activo ? 7 : 3) || Math.abs(p - ult.p) > 2;
    if (F || sucio) { sucio = false; Object.assign(ult, { x: c.x, z: c.z, d, b, p }); TEXTURA.uDetalle.value = estado.calidad === 'ligera' || porId(estado.capa).modo !== 'ciudad' ? 0 : 1; RELIEVE.uFino.value = TEXTURA.uDetalle.value; TEXTURA.uPiso.value = estado.satelite ? 0 : TEXTURA.uDetalle.value; edificios.actualizar(c, d, escena.visible); mar.actualizar(c, d, escena.visible); mar.alumbrar(escena.luz.noche, c); calles3d.actualizar(escena.foco, d, escena.visible); escena.uMancha.value = calles3d.activa && calles3d.suelo.malla.visible ? 0 : 1; RELIEVE.uBrilla.value = estado.calidad === 'alta' && !escena.ahorro ? 1 : 0; } if (arboles.actualizar(c, escena.camara, d)) escena.sombraSucia = true; if (tiendas.actualizar(estado.calidad, escena.frustum)) escena.sombraSucia = true;
    if (!quieto.matches) { mar.reloj = arboles.reloj.value = t; } else mar.reloj ??= 10; escena.tAgua = quieto.matches ? 10 : t; vida?.paso(manejo?.congelado ? escena.tVida ?? t : t, quieto.matches, manejo?.activo && manejo.tipo === 'lancha' ? manejo.v : null);
    if (Math.abs(densidad - escena.escena.fog.density) > densidad * .02) { densidad = escena.escena.fog.density; mar.fijar({ niebla: { color: escena.luz.hor, densidad } }); }
    const L = mapa.getCanvas(); monumentos.actualizar(escena.camara.matrixWorld.elements && { x: escena.camara.matrixWorld.elements[12], y: escena.camara.matrixWorld.elements[13], z: escena.camara.matrixWorld.elements[14] }, escena.camara, escena.vp, L.clientWidth, L.clientHeight);
  });
  let nombres = null, deNoche = null, estiloListo = false; const nocturno = () => { const n = escena.luz.noche > .55; if (n !== deNoche && estiloListo) { deNoche = n; rotulosDe(mapa, n); nombres?.noche(n); } };
  const ponerLuz = () => { escena.ponerHora(estado.dia, estado.hora); edificios.u.uNoche.value = escena.luz.noche; sucio = true; mar.fijar(estadoAgua()); nocturno(); repintar(); };
  ponerLuz();

  // Agua en movimiento: se pide otro cuadro al ritmo de la calidad, solo si se ve agua y la página está a la vista
  let turno = 0; mapa.on('render', () => { if (turno || quieto.matches || document.hidden || !(mar.enPantalla() || vida?.mueve)) return; const ms = Math.max(1000 / niveles().fps, mar.enPantalla() ? mar.siguiente() : 0); if (!Number.isFinite(ms)) return; turno = setTimeout(() => { turno = 0; repintar(); }, ms * .8); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) repintar(); });

  await new Promise(s => mapa.once('style.load', s)); estiloListo = true; mapa.addLayer(escena, mapa.getLayer('ancla') ? 'ancla' : undefined); mapa.addLayer(escena.capaRotulos(monumentos.rotulos)); if (mapa.getLayer('nombre-calles')) mapa.moveLayer('nombre-calles', escena.id); mapa.addLayer(calles3d.capa(escena), mapa.getLayer('nombre-calles') ? 'nombre-calles' : escena.id); nocturno();
  const ambito = { mapa, edificios, agua: mar, suelo: COLOR_SUELO }, rutas = new Rutas(mapa, escena.id); { let cinta = null; rutas.alDibujar = L => { if (!cinta && !L.length) return; (cinta ??= new Cinta({ escena: escena.escena, relieve, mapa, repintar: () => { sucio = true; repintar(); } })).poner(L); }; } nombres = new Nombres({ mapa, monumentos, estado }); nombres.oscuro = deNoche; nombres.cargar().then(() => { escena.rango = null; repintar(); }).catch(e => console.warn('nombres', e));

  // Selección
  const marcado = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#e4572e', transparent: true, opacity: .55, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); marcado.frustumCulled = false; marcado.visible = false; marcado.renderOrder = 40; marcado.matrixAutoUpdate = false; escena.escena.add(marcado);
  const soltar = () => { marcado.visible = false; monumentos.elegido = null; mapa.getSource('lugares').setData({ type: 'FeatureCollection', features: [] }); repintar(); };
  function marcar(e) {
    const c = e.contorno, n = c.length / 2, P = [], I = [], y0 = e.base - .5, y1 = e.base + e.altura + .15; for (let i = 0; i < n; i++) P.push(c[i * 2], y0, c[i * 2 + 1], c[i * 2], y1, c[i * 2 + 1]); for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2; I.push(a, b, b + 1, a, b + 1, a + 1); } for (const t of e.tapa) I.push(t * 2 + 1); marcado.geometry.dispose(); const g = marcado.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); marcado.visible = true; repintar();
  }
  mapa.on('click', async ev => { if (manejo?.activo) return; if (estado.capa === 'rutas') { const l = rutas.tocar(ev.point); if (l.length) { ui.mostrarRutas(l); return; } }
    // Con una ruta elegida, tocar un edificio o un terreno no hace nada: solo responden los letreros
    if (estado.capa === 'rutas' && ui.tarjeta.hay) { const m = monumentos.tocar(ev.point.x, ev.point.y, ...Object.values(escena.rayo(ev.point.x, ev.point.y))), s = nombres.tocar(ev.point); if (m?.t === 0) ui.irMonumento(m.e.id); else if (s) { soltar(); ui.irSitio(s, false); } else ui.cerrarFicha(); return; } const { o, d } = escena.rayo(ev.point.x, ev.point.y), m = monumentos.tocar(ev.point.x, ev.point.y, o, d), s = m?.t === 0 ? null : nombres.tocar(ev.point); if (s) { soltar(); ui.irSitio(s, false); return; } const e = m?.t === 0 ? null : await edificios.tocar(o.toArray(), d.toArray()), tt = m?.t === 0 ? null : tiendas.tocar(o, d); soltar(); if (tt && tt.t < Math.min(e?.t ?? Infinity, m?.t ?? Infinity)) { if (tt.e.campus) { ui.irMonumento(tt.e.campus); return; } marcar(tt); ui.mostrarTienda(tt.e); return; } if (m && !(e && e.t < m.t)) { ui.irMonumento(m.e.id); } else if (e) { marcar(e); ui.mostrarEdificio(e); } else ui.cerrarFicha(); });

  const giro = new Giro({ mapa, fps: () => niveles().fps }), SIN = { top: 0, bottom: 0, left: 0, right: 0 };
  const volar = ([lon, lat, zoom, pitch, bearing], ms, padding = SIN) => { giro.detener(); const o = { center: [lon, lat], zoom, pitch, bearing, padding }; quieto.matches ? mapa.jumpTo(o) : mapa.flyTo({ ...o, duration: ms, maxDuration: 9000, curve: 1.3, essential: true }); };
  // Sobre la imagen de satélite o sobre una capa de datos, las calles se aclaran para dejar ver lo de abajo
  function calles() { const datos = porId(estado.capa).modo === 'maqueta', f = estado.satelite ? .38 : datos ? .5 : 1, g = estado.satelite ? 0 : datos ? .18 : 1; if (f === calles.f && g === calles.g) return; calles.f = f; calles.g = g; for (const [k, min] of [['local', 12.6], ['secundaria', 11], ['primaria', 9], ['mayor', 8]]) for (const [p, v] of [['calle-', f], ['borde-', g]]) if (mapa.getLayer(p + k)) mapa.setPaintProperty(p + k, 'line-opacity', ['interpolate', ['linear'], ['zoom'], min, 0, min + .6, v]); }
  const api = {
    estado, mapa, monumentos, rutas, nombres, volar, soltar, giro, quieto, inicio: () => volar(INICIO),
    async capa(id) { estado.capa = id; const c = await encender(id, ambito); await rutas.ver(!!c.rutas).catch(e => console.warn('rutas', e)); nombres.capa = id; nombres.poner(); escena.rango = null; /* el rango de profundidad del mapa depende de cuántas capas tiene */ calles(); sucio = true; repintar(); return c; },
    hora(h) { estado.hora = h; ponerLuz(); }, dia(d) { estado.dia = d; ponerLuz(); },
    viento(v) { estado.viento = v; mar.fijar({ viento: v }); repintar(); },
    satelite(si) { estado.satelite = si; if (mapa.getLayer('satelite')) mapa.setLayoutProperty('satelite', 'visibility', si ? 'visible' : 'none'); calles(); repintar(); },
    /** La persona elige: alta, media, ligera o auto. Con auto el mapa se ajusta solo a lo que el aparato alcanza. */
    calidad(c) { const si = c !== 'auto'; guardar(si ? c : null); ajuste.fijar(si ? c : automatica(gpu), si); estado.manual = si; ajustar(ajuste.estado); },
    ajuste,
    /** tipo: auto | lancha. desde: [lon, lat, rumbo] o null para empezar donde está la vista. Contesta un texto si no se pudo. */
    async manejar(tipo, desde = null) { giro.detener(); mapa.stop(); soltar(); if (!manejo) { const { Manejo } = await perezoso(() => import('./conducir/index.js'), api.enlace); manejo ??= new Manejo({ mapa, escena, relieve, mar, monumentos, puentes, tiendas, vida: () => vida, api, alSalir: () => { sucio = true; ui.alSalirDeManejar(); repintar(); } }); window.atlas.manejo = manejo; } return manejo.entrar(tipo, desde); },
    /** Más margen alrededor del mapa, para que una ruta larga quepa entera arriba de su tarjeta */
    holgura(si) { if (si === !!api.holgado) return; api.holgado = si; const x = si ? .3 : 0; mapa.setMinZoom(si ? 9 : 9.6); mapa.setMaxBounds([[LIMITES[0] - M - x, LIMITES[1] - M - x], [LIMITES[2] + M * 1.6 + x, LIMITES[3] + M + x]]); },
    pinchar(l) { mapa.getSource('lugares').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { n: l.n }, geometry: { type: 'Point', coordinates: [l.lon, l.lat] } }] }); },
    elegir(id) { monumentos.elegido = id; repintar(); },
    enlace() { const u = new URL(location.href.split(/[?#]/)[0]), c = mapa.getCenter(), p = u.searchParams; p.set('vista', [c.lng.toFixed(5), c.lat.toFixed(5), mapa.getZoom().toFixed(2), mapa.getPitch().toFixed(0), mapa.getBearing().toFixed(0)].join(',')); p.set('hora', estado.hora.toFixed(1)); if (estado.capa !== 'ciudad') p.set('capa', estado.capa); if (estado.capa === 'rutas' && ui.tarjeta.r) p.set('ruta', ui.tarjeta.r.n); if (estado.viento !== 'brisa') p.set('viento', estado.viento); if (estado.satelite) p.set('satelite', '1'); if (getLang() !== 'es') p.set('lang', getLang()); return u.href.replaceAll('%2C', ','); },
  };
  // Calidad al vuelo: solo cuenta cuadros con la página a la vista, sin teselas a medio cargar y pasados los primeros segundos
  function ajustar(e) { const otro = e.nivel !== estado.calidad; estado.calidad = e.nivel; escena.ahorro = edificios.ahorro = e.ahorro; if (mar.agua) mar.agua.ahorro = e.ahorro; mapa.setPixelRatio(densidadPx()); if (otro) { mar.fijarCalidad(e.nivel); mar.fijar(estadoAgua()); arboles.armar(); escena.sombraSucia = true; } sucio = true; repintar(); }
  ajuste.alCambiar = ajustar; let previo = 0, desde = Infinity, ocupado = 0; mapa.on('render', () => { const t = performance.now(), dt = t - previo; previo = t; if (!window.listo || document.hidden || manejo?.congelado) return; if (desde === Infinity) desde = t + 6000; if (edificios.pidiendo || mar.pidiendo || calles3d.pide || !mapa.areTilesLoaded()) ocupado = t + 500; const maneja = !!manejo?.activo; ajuste.soltar(maneja); ajuste.medir({ dt, continuo: maneja || mapa.isMoving(), esperado: 1000 / niveles().fps, ignorar: t < desde || t < ocupado || dt > 900 }); });
  document.addEventListener('visibilitychange', () => { previo = performance.now(); ocupado = previo + 1500; ajuste.reiniciar(); });
  const ui = crearInterfaz(api); await ui.capa(estado.capa); if (estado.capa === 'rutas' && /^\d{1,3}$/.test(q.get('ruta') ?? '')) ui.irRuta(q.get('ruta'), null, !q.get('vista')); if (estado.satelite) api.satelite(true);
  window.atlas = { escena, edificios, tiendas, calles3d, piso: TEXTURA.uPiso, monumentos, puentes, arboles, mar, relieve, nombres, estado, api, ui, THREE, aLocal, aLonLat };
  const animar = async () => { if (vida) return vida; const { Vida } = await perezoso(() => import('./vida/index.js'), api.enlace); vida ??= new Vida({ escena, relieve, mar, calidad: () => manejo?.activo && manejo.justo ? 'ligera' : estado.calidad, estado: () => estado, alCambiar: () => { escena.sombraSucia = true; repintar(); } }); window.atlas.vida = vida; relieve.oyentes.push(() => vida.escolleras.alCambiar()); escena.sombraSucia = sucio = true; repintar(); return vida; }; window.atlas.animar = animar;
  const t0 = performance.now(), mira = setInterval(() => { const ok = edificios.lista && monumentos.listos && mar.listo && mapa.areTilesLoaded() && escena.cuadros > 3; if (ok || performance.now() - t0 > 30000) { if (ok && !mar.fallo && mapa.getLayer('agua')) mapa.setPaintProperty('agua', 'fill-color', ['match', ['get', 'tipo'], 'mar', '#e0cb9f', 'laguna', '#6f9896', 'canal', '#62807f', '#66878a']); /* bajo el mar 3D va arena: la orilla no deja ver una franja azul */ ui.cargado(); if (ok) { window.listo = true; clearInterval(mira); repintar(); setTimeout(() => animar().catch(e => console.warn('vida', e)), 60); setTimeout(() => calles3d.precompilar(escena, edificios).catch(e => console.warn('sombreadores', e)), 400); if (['auto', 'lancha'].includes(q.get('modo'))) ui.manejar(q.get('modo'), null); } } else repintar(); }, 250);
}
function alfiler() { const c = document.createElement('canvas'); c.width = 56; c.height = 72; const g = c.getContext('2d'); g.fillStyle = '#e4572e'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(28, 68); g.bezierCurveTo(6, 42, 4, 34, 4, 27); g.arc(28, 27, 24, Math.PI, 0); g.bezierCurveTo(52, 34, 50, 42, 28, 68); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(28, 27, 9, 0, 7); g.fill(); return g.getImageData(0, 0, 56, 72); }
arrancar().catch(e => { console.error('arranque', e); const a = document.querySelector('.carga'); if (a) a.innerHTML = `<span>${t('meta.webglError')}</span>`; });
