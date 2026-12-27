// Interfaz: barra, paneles, tarjeta, leyenda y recorrido. Sin dependencias.
import { icono } from './iconos.js';
import { CAPAS, porId, capaInfo } from './capas.js';
import { esc, num, enlace, deMonumento, deEdificio, deLugar, deTienda, deSitio, tipoSitio, tipoLugar } from './ficha.js';
import { preparar, buscar } from './buscar.js';
import { PARADAS, paradaInfo } from './recorrido.js';
import { acercaHtml } from './acerca.js';
import { cifras } from './cifras.js';
import { NIVELES } from './calidad.js';
import { GRUPOS, grupoNombre } from './nombres.js';
import { FRENTE } from './giro.js';
import { renglon } from './rutas.js';
import { TarjetaRuta } from './tarjeta-ruta.js';
import { plano } from './texto.js';
import { salidaPuesta } from './sol.js';
import { LOCALES, getLang, setLang, onLangChange, t, raw } from './i18n/index.js';

const $ = s => document.querySelector(s), hhmm = h => { const m = Math.round(h * 60) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const fechaDe = d => { const f = new Date(2026, 0, d); const ms = raw('months') ?? ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']; return t('common.dateFmt', { day: f.getDate(), month: ms[f.getMonth()] }); };
const VIENTO_KEYS = ['brisa', 'norte', 'calma'];
const HERRAMIENTA_IDS = ['buscar', 'lugares', 'capas', 'manejar', 'recorrido', 'luz', 'cifras', 'acerca'];
/** Salidas sugeridas: [lon, lat, rumbo] */
const SALIDAS = {
  auto: [[-97.8577, 22.2150, 180], [-97.84446, 22.23242, 111], [-97.8714, 22.2430, 340], [-97.7975, 22.2800, 0]],
  lancha: [[-97.8573, 22.2085, 90], [-97.8562, 22.2290, 350], [-97.7850, 22.2850, 180], [-97.7870, 22.2625, 80], [-97.8850, 22.1900, 200], [-97.8858, 22.2665, 270]],
};
const marca = (b, on) => b.setAttribute('aria-checked', String(on));

export function crearInterfaz(api) {
  const dock = $('.dock'), panel = $('.panel'), ficha = $('.ficha'), tour = $('.tour'), leyenda = $('.leyenda'), ctrl = $('.controles'), aviso = $('.aviso'), idioma = $('.idioma'), chico = matchMedia('(max-width: 720px)'), e = api.estado;
  let vehiculo = 'auto', abierto = null, origen = null, parada = -1, tAviso = 0, diaBase = null, filtro = '', cercanas = false, subido = 0, volverA = null, fichaActual = null, busquedaTexto = '';
  const tr = new TarjetaRuta({ api, chico, alCambiar: n => { document.body.classList.toggle('con-ruta', !!n || !!tr.elige); for (const b of panel.querySelectorAll('[data-ruta]')) b.toggleAttribute('aria-current', b.dataset.ruta === String(n)); } });

  function pintarIdioma() {
    if (!idioma) return;
    const cur = getLang();
    idioma.setAttribute('aria-label', t('meta.langSwitcherAria'));
    idioma.innerHTML = LOCALES.map(l => `<button type="button" data-lang="${l.code}" aria-pressed="${l.code === cur}" title="${esc(l.label)}" aria-label="${esc(l.label)}">${l.short}</button>`).join('');
  }

  function pintarDock() {
    dock.setAttribute('aria-label', t('meta.toolsAria'));
    dock.innerHTML = HERRAMIENTA_IDS.map(id => `<button type="button" data-abrir="${id}" aria-expanded="${String(abierto === (id === 'capas' && abierto === 'rutas' ? 'rutas' : id) || (id === 'recorrido' && parada >= 0))}">${icono(id)}<span>${esc(t(`tools.${id}`))}</span></button>`).join('');
  }

  let aguja = null;
  function pintarControles() {
    ctrl.setAttribute('aria-label', t('meta.controlsAria'));
    ctrl.innerHTML = `<button type="button" class="solo-escritorio" data-c="mas" aria-label="${esc(t('controls.zoomIn'))}">${icono('mas')}</button><button type="button" class="solo-escritorio" data-c="menos" aria-label="${esc(t('controls.zoomOut'))}">${icono('menos')}</button><button type="button" data-c="norte" aria-label="${esc(t('controls.north'))}"><span class="aguja" style="display:grid">${icono('norte')}</span></button><button type="button" data-c="satelite" aria-pressed="${e.satelite}" aria-label="${esc(t('controls.satellite'))}">${icono('satelite')}</button><button type="button" data-c="compartir" aria-label="${esc(t('controls.share'))}">${icono('compartir')}</button><button type="button" class="hora" data-abrir="luz" aria-label="${esc(t('controls.time'))}">${hhmm(e.hora)}</button>`;
    aguja = ctrl.querySelector('.aguja');
    aguja.style.transform = `rotate(${-api.mapa.getBearing()}deg)`;
    for (const b of ctrl.children) b.title = b.getAttribute('aria-label');
  }

  function pintarCromo() {
    $('#mapa')?.setAttribute('aria-label', t('meta.mapAria'));
    const sub = $('.marca p'); if (sub) sub.textContent = t('meta.subtitle');
    const cred = $('.creditos button'); if (cred) cred.textContent = t('meta.creditsButton');
    const cargaSpan = $('.carga span'); if (cargaSpan) cargaSpan.textContent = t('meta.loading');
    pintarIdioma();
    pintarDock();
    pintarControles();
  }

  pintarCromo();
  api.mapa.on('rotate', () => { if (aguja) aguja.style.transform = `rotate(${-api.mapa.getBearing()}deg)`; });
  const decir = txt => { aviso.textContent = txt; aviso.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { aviso.hidden = true; }, 2600); };
  const cab = titulo => `<div class="cabeza"><h2>${esc(titulo)}</h2><button type="button" class="cerrar" data-cerrar-panel aria-label="${esc(t('common.close'))}">${icono('cerrar')}</button></div>`;

  const VISTAS = {
    buscar() {
      panel.innerHTML = cab(t('search.title')) + `<label class="nota" for="q">${esc(t('search.label'))}</label><input id="q" class="campo" type="search" autocomplete="off" enterkeyhint="search" value="${esc(busquedaTexto)}"><ul class="lista" style="margin-top:8px"></ul>`;
      const i = panel.querySelector('#q'), ul = panel.querySelector('ul'); let r = []; const pintar = () => {
        busquedaTexto = i.value;
        const c = api.mapa.getCenter();
        const m = /^(?:rutas?\b\s*)?(\d{1,3})$|^rutas?\s+(.+)$/.exec(plano(i.value));
        r = [...(m && api.rutas.datos ? api.rutas.buscar(m[1] ?? m[2]).slice(0, 8).map(o => ({ ruta: o.n, n: t('search.routeTitle', { n: o.n }), t: o.nombre, rawT: true })) : []), ...buscar(i.value, 24, [c.lng, c.lat])];
        ul.innerHTML = r.map((x, k) => {
          const cat = x.rawT ? x.t : (x.s ? tipoSitio(x.s) : tipoLugar(x.t));
          const dist = x.s && x.km != null ? '. ' + t('search.distance', { dist: x.km < 1 ? Math.max(1, Math.round(x.km * 10)) * 100 + ' m' : num(x.km, 1) + ' km' }) : '';
          return `<li><button type="button" data-r="${k}"><span><b>${esc(x.n)}</b><small>${esc(cat)}${x.s?.dir ? '. ' + esc(x.s.dir) : ''}${esc(dist)}</small></span></button></li>`;
        }).join('') || (i.value.trim().length > 1 ? `<li class="nota" style="padding:10px">${esc(t('search.empty'))}</li>` : '');
      };
      preparar(api.monumentos.l, api.nombres).then(pintar); api.rutas.leer().then(pintar); i.addEventListener('input', pintar); i.addEventListener('keydown', k => { if (k.key === 'Enter' && r[0]) ir(r[0]); }); ul.addEventListener('click', ev => { const b = ev.target.closest('[data-r]'); if (b) ir(r[+b.dataset.r]); }); i.focus();
    },
    lugares() {
      panel.innerHTML = cab(t('places.title')) + `<ul class="lista">${api.monumentos.l.map(f => {
        const mon = raw(`monuments.${f.id}`);
        const sub = f.medida ? (mon?.medida?.corto ?? f.medida.corto) : `${num(f.altura_m, 1)} m${f.altura_tipo === 'publicada' ? '' : ' ' + t('common.approx')}`;
        return `<li><button type="button" data-m="${f.id}"><span class="anio">${esc(f.id === 'piramide-las-flores' ? t('places.centuryXI') : f.anio)}</span><span><b>${esc(f.nombre)}</b><small>${esc(sub)}</small></span></button></li>`;
      }).join('')}</ul>`;
    },
    manejar() {
      const pintar = () => {
        const starts = raw(`drive.starts.${vehiculo}`) ?? [];
        panel.innerHTML = cab(t('drive.title')) + `<div class="opciones" role="radiogroup" aria-label="${esc(t('drive.vehicleAria'))}">${[['auto', t('drive.auto')], ['lancha', t('drive.lancha')]].map(([k, n]) => `<button type="button" role="radio" data-vehiculo="${k}" aria-checked="${k === vehiculo}">${icono(k)}${esc(n)}</button>`).join('')}</div><p class="nota" style="margin:10px 0 4px">${esc(vehiculo === 'auto' ? t('drive.noteAuto') : t('drive.noteBoat'))}</p><ul class="lista salidas"><li><button type="button" data-salida="-1"><span><b>${esc(t('drive.fromHere'))}</b><small>${esc(vehiculo === 'auto' ? t('drive.fromHereAuto') : t('drive.fromHereBoat'))}</small></span></button></li>${SALIDAS[vehiculo].map((_, i) => `<li><button type="button" data-salida="${i}"><span><b>${esc(starts[i]?.name ?? '')}</b><small>${esc(starts[i]?.note ?? '')}</small></span></button></li>`).join('')}</ul>`;
      };
      pintar(); panel.onclick = ev => { const b = ev.target.closest('[data-vehiculo]'); if (b && abierto === 'manejar') { vehiculo = b.dataset.vehiculo; pintar(); } };
    },
    capas() {
      panel.innerHTML = cab(t('layers.title')) + `<div class="nombres"><button type="button" class="interruptor" role="switch" data-nombres aria-checked="${api.nombres.si}"><span><b>${esc(t('layers.namesToggle'))}</b><small>${esc(t('layers.namesNote'))}</small></span><i></i></button><div class="fichitas" role="group" aria-label="${esc(t('layers.namesGroupAria'))}"${api.nombres.si ? '' : ' hidden'}>${Object.entries(GRUPOS).map(([k, [, c]]) => `<button type="button" data-grupo="${k}" aria-pressed="${!api.nombres.fuera.has(k)}" style="--c:${c}">${esc(grupoNombre(k))}</button>`).join('')}</div></div><ul class="lista" role="radiogroup" aria-label="${esc(t('layers.layerGroupAria'))}">${CAPAS.filter(c => !c.pide || c.pide()).map(c => { const ci = capaInfo(c); return `<li><button type="button" role="radio" data-capa="${c.id}" aria-checked="${c.id === e.capa}">${icono(c.icono)}<span><b>${esc(ci.nombre)}</b><small>${esc(ci.fuente)}. ${esc(ci.fecha)}</small></span></button></li>`; }).join('')}</ul>`;
    },
    luz() {
      const [s, p] = salidaPuesta(e.dia);
      panel.innerHTML = cab(t('light.title')) + `<div class="grupo" style="margin-top:0"><label for="h">${esc(t('light.time'))} <output id="ho">${hhmm(e.hora)}</output></label><input id="h" type="range" min="0" max="23.75" step=".25" value="${e.hora}"></div><div class="grupo"><label for="d">${esc(t('light.date'))} <output id="do">${esc(fechaDe(e.dia))}</output></label><input id="d" type="range" min="1" max="365" step="1" value="${e.dia}"><p class="nota" id="sp"></p></div>
<div class="grupo"><h3 id="tv">${esc(t('light.wind'))}</h3><div class="opciones" role="radiogroup" aria-labelledby="tv">${VIENTO_KEYS.map(k => `<button type="button" role="radio" data-viento="${k}" aria-checked="${k === e.viento}">${esc(t(`wind.${k}.name`))}</button>`).join('')}</div><p class="nota" id="vn" style="margin-top:6px">${esc(t(`wind.${e.viento}.desc`))}</p></div>
<div class="grupo"><h3 id="tc">${esc(t('light.quality'))}</h3><div class="opciones" role="radiogroup" aria-labelledby="tc">${['auto', ...Object.keys(NIVELES)].map(k => `<button type="button" role="radio" data-calidad="${k}" aria-checked="${k === (e.manual ? e.calidad : 'auto')}">${esc(t(`quality.${k}`))}</button>`).join('')}</div><p class="nota" style="margin-top:6px">${esc(t('quality.note'))}</p></div>`;
      const sp = panel.querySelector('#sp'), pon = ([a, b]) => { sp.textContent = t('light.sunTimes', { sunrise: hhmm(a), sunset: hhmm(b) }); }; pon([s, p]); panel.querySelector('#h').addEventListener('input', ev => { api.hora(+ev.target.value); panel.querySelector('#ho').textContent = hhmm(e.hora); ctrl.querySelector('.hora').textContent = hhmm(e.hora); }); panel.querySelector('#d').addEventListener('input', ev => { api.dia(+ev.target.value); panel.querySelector('#do').textContent = fechaDe(e.dia); pon(salidaPuesta(e.dia)); });
    },
    rutas() {
      panel.innerHTML = cab(t('routes.title')) + `<label class="nota" for="qr">${esc(t('routes.searchLabel'))}</label><input id="qr" class="campo" type="search" autocomplete="off" enterkeyhint="search" value="${esc(filtro)}"><div class="fichitas" style="margin-top:8px"><button type="button" id="cerca" aria-pressed="${cercanas}" style="--c:var(--agua)">${esc(t('routes.nearbyOnly'))}</button></div><p class="nota" id="nr" style="margin:8px 2px 0" aria-live="polite"></p><ul class="lista" style="margin-top:4px"></ul>`;
      const i = panel.querySelector('#qr'), ul = panel.querySelector('ul'), bc = panel.querySelector('#cerca'), nr = panel.querySelector('#nr'), pintar = () => {
        filtro = i.value; let l = api.rutas.buscar(filtro); if (cercanas) { const [x0, y0, x1, y1] = chico.matches ? [0, 70, innerWidth, innerHeight - 63] : [0, 0, innerWidth, innerHeight], c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => api.mapa.unproject(p)), s = new Set(api.rutas.dentro([Math.min(...c.map(p => p.lng)), Math.min(...c.map(p => p.lat)), Math.max(...c.map(p => p.lng)), Math.max(...c.map(p => p.lat))])); l = l.filter(r => s.has(r)); }
        ul.innerHTML = l.map(renglon).join(''); for (const b of ul.querySelectorAll('[data-ruta]')) b.toggleAttribute('aria-current', b.dataset.ruta === String(tr.r?.n));
        nr.textContent = filtro.trim() || cercanas
          ? (l.length ? t(l.length === 1 ? 'routes.countOne' : 'routes.countMany', { count: l.length }) : cercanas ? t('routes.emptyNearby') : t('routes.emptySearch'))
          : t('routes.summary', { total: l.length, mapped: l.filter(r => r.nivel).length });
      };
      api.rutas.cargar().then(() => { if (abierto !== 'rutas') return; pintar(); panel.scrollTop = subido; }); i.addEventListener('input', pintar); bc.addEventListener('click', () => { cercanas = !cercanas; bc.setAttribute('aria-pressed', String(cercanas)); pintar(); });
    },
    cifras() {
      const sel = panel.querySelector('#mun')?.value ?? 'zona';
      panel.innerHTML = cab(t('stats.title')) + '<div class="cuerpo"></div>';
      cifras(panel.querySelector('.cuerpo'), sel);
    },
    acerca() { panel.innerHTML = cab(t('about.title')) + `<div class="acerca">${acercaHtml()}</div>`; },
  };

  function abrir(id, desde) {
    if (id === 'recorrido') { cerrarPanel(); return parada >= 0 ? finTour() : irParada(0); } if (abierto === id) return cerrarPanel(true); origen = desde ?? origen; abierto = id; if (parada >= 0) finTour(); if (chico.matches) cerrarFicha(); panel.hidden = false; document.body.classList.add('con-panel'); panel.scrollTop = 0; panel.setAttribute('aria-label', id === 'rutas' ? t('routes.title') : t(`tools.${id}`)); if (id === 'rutas' && e.capa !== 'rutas') capa('rutas'); VISTAS[id](); for (const b of dock.children) b.setAttribute('aria-expanded', String(b.dataset.abrir === (id === 'rutas' ? 'capas' : id))); if (id !== 'buscar') panel.focus({ preventScroll: true });
  }
  function cerrarPanel(foco) { if (!abierto) return; if (abierto === 'rutas') subido = panel.scrollTop; abierto = null; panel.hidden = true; document.body.classList.remove('con-panel'); panel.innerHTML = ''; for (const b of dock.children) b.setAttribute('aria-expanded', 'false'); if (foco) origen?.focus?.(); }
  function mostrarFicha(html, meta = null) { if (chico.matches) cerrarPanel(); if (parada >= 0) finTour(); fichaActual = meta; ficha.innerHTML = html; ficha.hidden = false; ficha.scrollTop = 0; }
  function repintarFicha() {
    if (!fichaActual || ficha.hidden) return;
    const { tipo, data, extra } = fichaActual;
    if (tipo === 'monumento') ficha.innerHTML = deMonumento(data);
    else if (tipo === 'edificio') ficha.innerHTML = deEdificio(data);
    else if (tipo === 'sitio') ficha.innerHTML = deSitio(data, extra);
    else if (tipo === 'lugar') ficha.innerHTML = deLugar(data);
    else if (tipo === 'tienda') ficha.innerHTML = deTienda(data);
    botonGiro(api.giro.activo);
  }
  function cerrarFicha() { if (ficha.hidden) return; ficha.hidden = true; ficha.innerHTML = ''; fichaActual = null; api.giro.detener(); api.giro.soltarMargen(); api.soltar(); }
  function mostrarMonumento(f) { mostrarFicha(deMonumento(f), { tipo: 'monumento', data: f }); api.elegir(f.id); }
  /** Elegir un lugar: vuela, lo encuadra según su tamaño y al llegar da la vuelta completa a su alrededor */
  function irMonumento(id) {
    const f = api.monumentos.l.find(m => m.id === id); if (!f) return; if (chico.matches) cerrarPanel(); mostrarMonumento(f);
    const { vista, margen } = api.giro.encuadre(f, chico.matches ? ficha.offsetHeight + 63 : 0); api.volar(vista, undefined, margen); if (!api.quieto.matches) api.giro.alLlegar();
  }
  /** serie: rutas vecinas para pasar de una a otra; undefined deja la que había */
  async function irRuta(n, serie, vuela = true) { if (e.capa !== 'rutas') await capa('rutas'); if (chico.matches) cerrarPanel(); if (parada >= 0) finTour(); cerrarFicha(); await api.rutas.cargar(); if (!tr.mostrar(n, { serie, vuela }) && tr.r) decir(t('routes.noGeometry')); }
  function deCerca(id) { const f = api.monumentos.l.find(m => m.id === id); if (!f) return; api.giro.detener(); const { vista, margen } = api.giro.cerca(f, chico.matches ? Math.min(ficha.offsetHeight, innerHeight * .46) + 63 : 0); api.volar(vista, 2200, margen); }
  const botonGiro = si => { for (const b of document.querySelectorAll('[data-giro]')) { b.setAttribute('aria-pressed', String(si)); b.innerHTML = icono(si ? 'pausa' : 'giro') + esc(si ? t('card.monument.stop') : t('card.monument.spin360')); } };
  api.giro.oyentes.push(botonGiro);
  /** Lugar con nombre: su ficha y, si viene del buscador, el vuelo hasta él */
  function irSitio(s, vuela = true) { if (chico.matches) cerrarPanel(); api.soltar(); const col = api.nombres.colonia(s.lon, s.lat); mostrarFicha(deSitio(s, col), { tipo: 'sitio', data: s, extra: col }); api.pinchar(s); if (vuela) api.volar([s.lon, s.lat, s.r < 3 ? 16.6 : 17.4, 55, api.mapa.getBearing()], undefined, chico.matches ? { top: 0, bottom: Math.min(ficha.offsetHeight, innerHeight * .4), left: 0, right: 0 } : undefined); }
  function ir(x) { if (x.ruta) return irRuta(x.ruta); if (x.id) return irMonumento(x.id); if (x.s) return irSitio(x.s); if (chico.matches) cerrarPanel(); mostrarFicha(deLugar(x), { tipo: 'lugar', data: x }); api.soltar(); api.pinchar(x); api.volar([x.lon, x.lat, Math.min(17.5, x.z), 55, api.mapa.getBearing()]); }

  function pintarTour() {
    if (parada < 0) return;
    const p = paradaInfo(parada);
    tour.innerHTML = `<div class="cabeza"><h2>${esc(p.titulo)}</h2><button type="button" class="cerrar" data-t="fin" aria-label="${esc(t('tour.endAria'))}">${icono('cerrar')}</button></div><p>${esc(p.texto)}</p><p class="nota" style="margin-top:4px">${esc(t('common.source'))}: ${enlace(p.fuente, p.nombre)}</p><div class="pasos"><button type="button" class="boton claro" data-t="-1" ${parada ? '' : 'disabled'}>${icono('anterior')}${esc(t('tour.prev'))}</button><span class="nota">${esc(t('tour.stepOf', { current: parada + 1, total: PARADAS.length }))}</span><button type="button" class="boton" data-t="1">${esc(parada === PARADAS.length - 1 ? t('tour.finish') : t('tour.next'))}${parada === PARADAS.length - 1 ? '' : icono('siguiente')}</button></div>`;
  }
  function irParada(i) {
    parada = Math.max(0, Math.min(PARADAS.length - 1, i)); const p = PARADAS[parada]; cerrarPanel(); cerrarFicha(); parada = Math.max(0, Math.min(PARADAS.length - 1, i)); pintarTour(); tour.hidden = false; api.elegir(p.id ?? null);
    { diaBase ??= e.dia; const D = p.dia ?? diaBase; if (D !== e.dia) api.dia(D); const h = p.hora === 'ocaso' ? salidaPuesta(e.dia)[1] - .42 : p.hora; api.hora(h); ctrl.querySelector('.hora').textContent = hhmm(h); } api.volar(p.vista); if (p.id && !api.quieto.matches) api.giro.alLlegar(); for (const b of dock.children) b.setAttribute('aria-expanded', String(b.dataset.abrir === 'recorrido'));
  }
  function finTour() { parada = -1; api.giro.detener(); if (diaBase != null && diaBase !== e.dia) api.dia(diaBase); diaBase = null; tour.hidden = true; api.elegir(null); for (const b of dock.children) if (b.dataset.abrir === 'recorrido') b.setAttribute('aria-expanded', 'false'); }
  async function manejar(tipo, i) {
    const s = Array.isArray(i) ? i : i == null || i < 0 ? null : SALIDAS[tipo][i]; cerrarPanel(); cerrarFicha(); if (parada >= 0) finTour(); volverA = tr.r?.n ?? null; if (e.capa !== 'ciudad') await capa('ciudad'); decir(tipo === 'auto' ? t('drive.preparingAuto') : t('drive.preparingBoat'));
    try { const x = await api.manejar(tipo, s); if (x) decir(x); else { aviso.hidden = true; ctrl.querySelector('.hora').textContent = hhmm(e.hora); } } catch (x) { console.error('manejar', x); decir(t('drive.startError')); }
  }
  function pintarLeyenda(id) {
    if (id === 'ciudad') { leyenda.hidden = true; return; }
    const c = capaInfo(id);
    const l = c.leyenda ?? [], n = l.length;
    leyenda.innerHTML = `<h3>${esc(c.nombre)}</h3><p class="texto">${esc(c.texto)}</p>` + (c.rampa ? `<div class="rampa" style="background:linear-gradient(90deg,${l.map(x => x[0]).join(',')})"></div><div class="marcas"><span>${esc(l[0][1])}</span>${n > 4 ? `<span>${esc(l[n >> 1][1])}</span>` : ''}<span>${esc(l[n - 1][1])}</span></div>` : `<ul>${l.map(([k, lbl]) => `<li><i style="background:${k}"></i>${esc(lbl)}</li>`).join('')}</ul>`) + `<p class="fuente">${esc(c.fuente)}. ${esc(c.fecha)}.</p>` + (c.rutas ? `<button type="button" class="boton claro" data-abrir="rutas">${icono('buscar')}${esc(t('layers.chooseRoute'))}</button>` : '');
    leyenda.hidden = false;
  }
  async function capa(id) {
    await api.capa(id); for (const b of panel.querySelectorAll('[data-capa]')) marca(b, b.dataset.capa === id); if (id !== 'rutas') tr.quitar(); pintarLeyenda(id);
  }
  async function compartir() { const u = api.enlace(); try { if (navigator.share && chico.matches) { await navigator.share({ title: 'Tampico 3D', url: u }); return; } await navigator.clipboard.writeText(u); decir(t('share.copied')); } catch (x) { if (x?.name === 'AbortError') return; try { history.replaceState(null, '', u); decir(t('share.inAddressBar')); } catch { decir(t('share.copyFailed')); } } }

  onLangChange(() => {
    pintarCromo();
    if (abierto) {
      panel.setAttribute('aria-label', abierto === 'rutas' ? t('routes.title') : t(`tools.${abierto}`));
      VISTAS[abierto]();
    }
    pintarLeyenda(e.capa);
    repintarFicha();
    pintarTour();
    if (tr.r || tr.elige) tr.pintar();
    else tr.e.setAttribute('aria-label', t('routes.card.aria'));
  });

  document.addEventListener('click', ev => {
    const b = ev.target.closest?.('button'); if (!b) return; const d = b.dataset;
    if (d.lang) { setLang(d.lang); return; }
    if (d.abrir) abrir(d.abrir, b); else if (d.salida) manejar(vehiculo, +d.salida); else if (d.cerca) deCerca(d.cerca); else if (d.ir === 'iest-anahuac') manejar('auto', [-97.879055, 22.32326, 357]); else if (d.ir === 'uat-centro-sur') manejar('auto', [-97.861078, 22.278802, 180]); else if (d.ir === 'puente-de-las-artes') manejar('lancha', [-97.855678, 22.233469, -7.3]); else if (d.ir) { const f = api.monumentos.l.find(m => m.id === d.ir), [a, , dist] = FRENTE[f.id] ?? [180, 0, 60], r = a * Math.PI / 180, m = Math.min(75, dist * .7 + (FRENTE[f.id]?.[3] ?? 0)); manejar('auto', f.id === 'puente-tampico' ? 1 : [f.centro[0] + Math.sin(r) * m / 103000, f.centro[1] + Math.cos(r) * m / 110700, (a + 180) % 360]); } else if ('nombres' in d) { const si = !api.nombres.si; api.nombres.alternar(si); marca(b, si); panel.querySelector('.fichitas').hidden = !si; } else if (d.grupo) b.setAttribute('aria-pressed', String(api.nombres.grupo(d.grupo))); else if ('cerrarPanel' in d) cerrarPanel(true); else if ('cerrar' in d) cerrarFicha(); else if (d.m) irMonumento(d.m); else if (d.ruta) irRuta(d.ruta, 'serie' in d ? undefined : ev.target.closest('.panel') && filtro.trim() ? { q: filtro.trim(), l: api.rutas.buscar(filtro) } : null); else if ('giro' in d) api.giro.activo ? api.giro.detener() : api.giro.girar(); else if (d.capa) { capa(d.capa); if (chico.matches) cerrarPanel(true); }
    else if (d.viento) { api.viento(d.viento); for (const x of panel.querySelectorAll('[data-viento]')) marca(x, x === b); panel.querySelector('#vn').textContent = t(`wind.${d.viento}.desc`); } else if (d.calidad) { api.calidad(d.calidad); for (const x of panel.querySelectorAll('[data-calidad]')) marca(x, x === b); }
    else if (d.t) { if (d.t === 'fin' || (d.t === '1' && parada === PARADAS.length - 1)) finTour(); else irParada(parada + +d.t); }
    else if (d.c === 'mas') api.mapa.zoomIn(); else if (d.c === 'menos') api.mapa.zoomOut(); else if (d.c === 'norte') api.mapa.easeTo({ bearing: 0 }); else if (d.c === 'compartir') compartir(); else if (d.c === 'satelite') { const si = !e.satelite; api.satelite(si); b.setAttribute('aria-pressed', String(si)); }
  });
  document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || document.body.classList.contains('manejando')) return; if (abierto) cerrarPanel(true); else if (parada >= 0) finTour(); else cerrarFicha(); });
  return { capa, irSitio, irRuta, tarjeta: tr, mostrarRutas: l => { if (chico.matches) cerrarPanel(); cerrarFicha(); tr.calle(l); }, abrir, manejar, SALIDAS, alSalirDeManejar() { ctrl.querySelector('.hora').textContent = hhmm(e.hora); if (volverA != null) { irRuta(volverA, null, false); volverA = null; } }, mostrarMonumento, irMonumento, mostrarEdificio: x => mostrarFicha(deEdificio(x), { tipo: 'edificio', data: x }), mostrarTienda: x => mostrarFicha(deTienda(x), { tipo: 'tienda', data: x }), cerrarFicha, irParada, decir, cargado() { const c = $('.carga'); if (!c || c.classList.contains('fuera')) return; c.classList.add('fuera'); setTimeout(() => c.remove(), 600); } };
}
void porId;
