// Interfaz: barra, paneles, tarjeta, leyenda y recorrido. Sin dependencias.
import { icono } from './iconos.js';
import { CAPAS, porId } from './capas.js';
import { esc, num, enlace, deMonumento, deEdificio, deLugar, deTienda, deSitio } from './ficha.js';
import { preparar, buscar } from './buscar.js';
import { PARADAS } from './recorrido.js';
import { ACERCA } from './acerca.js';
import { cifras } from './cifras.js';
import { NIVELES } from './calidad.js';
import { GRUPOS } from './nombres.js';
import { FRENTE } from './giro.js';
import { renglon, fichaRuta, fichaCalle } from './rutas.js';
import { salidaPuesta } from './sol.js';
const $ = s => document.querySelector(s), hhmm = h => { const m = Math.round(h * 60) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], fechaDe = d => { const f = new Date(2026, 0, d); return `${f.getDate()} ${MESES[f.getMonth()]}`; };
const VIENTOS = { brisa: ['Brisa', 'Del este y sureste, la de casi todo el año.'], norte: ['Norte', 'Frente frío: viento fuerte y oleaje en el Golfo.'], calma: ['Calma', 'Sin viento. El agua refleja la ciudad.'] };
const HERRAMIENTAS = [['buscar', 'Buscar'], ['lugares', 'Lugares'], ['capas', 'Capas'], ['manejar', 'Manejar'], ['recorrido', 'Recorrido'], ['luz', 'Luz y agua'], ['cifras', 'En cifras'], ['acerca', 'Acerca de']];
/** Salidas sugeridas: [nombre, nota, lon, lat, rumbo] */
const SALIDAS = {
  auto: [['Plaza de Armas', 'Centro histórico, junto a la Catedral', -97.8577, 22.2150, 180], ['Puente Tampico', 'Sube y cruza el Pánuco hacia Veracruz', -97.84446, 22.23242, 111], ['Avenida Hidalgo', 'La avenida principal, hacia el norte', -97.8714, 22.2430, 340], ['Playa Miramar', 'El bulevar Costero, con el Golfo al lado', -97.7975, 22.2800, 0]],
  lancha: [['Río Pánuco, centro', 'Frente a la Aduana Marítima', -97.8573, 22.2085, 90], ['Laguna del Carpintero', 'Agua quieta; al norte pasas bajo el Puente de las Artes', -97.8562, 22.2290, 350], ['Playa Miramar', 'Mar abierto y olas que rompen', -97.7850, 22.2850, 180], ['Escolleras', 'La boca del río, entre el Pánuco y el Golfo', -97.7870, 22.2625, 80], ['Laguna de Pueblo Viejo', 'La más amplia, al sur del río', -97.8850, 22.1900, 200], ['Laguna del Chairel', 'Al poniente de la ciudad', -97.8858, 22.2665, 270]],
};
const marca = (b, on) => b.setAttribute('aria-checked', String(on));

export function crearInterfaz(api) {
  const dock = $('.dock'), panel = $('.panel'), ficha = $('.ficha'), tour = $('.tour'), leyenda = $('.leyenda'), ctrl = $('.controles'), aviso = $('.aviso'), chico = matchMedia('(max-width: 720px)'), e = api.estado; let vehiculo = 'auto', abierto = null, origen = null, parada = -1, tAviso = 0, diaBase = null;
  dock.innerHTML = HERRAMIENTAS.map(([id, n]) => `<button type="button" data-abrir="${id}" aria-expanded="false">${icono(id)}<span>${n}</span></button>`).join('');
  ctrl.innerHTML = `<button type="button" class="solo-escritorio" data-c="mas" aria-label="Acercar">${icono('mas')}</button><button type="button" class="solo-escritorio" data-c="menos" aria-label="Alejar">${icono('menos')}</button><button type="button" data-c="norte" aria-label="Orientar al norte"><span class="aguja" style="display:grid">${icono('norte')}</span></button><button type="button" data-c="satelite" aria-pressed="${e.satelite}" aria-label="Imagen de satélite">${icono('satelite')}</button><button type="button" data-c="compartir" aria-label="Compartir esta vista">${icono('compartir')}</button><button type="button" class="hora" data-abrir="luz" aria-label="Cambiar la hora">${hhmm(e.hora)}</button>`;
  const aguja = ctrl.querySelector('.aguja'); api.mapa.on('rotate', () => { aguja.style.transform = `rotate(${-api.mapa.getBearing()}deg)`; }); aguja.style.transform = `rotate(${-api.mapa.getBearing()}deg)`; for (const b of ctrl.children) b.title = b.getAttribute('aria-label');
  const decir = t => { aviso.textContent = t; aviso.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { aviso.hidden = true; }, 2600); };
  const cab = t => `<div class="cabeza"><h2>${t}</h2><button type="button" class="cerrar" data-cerrar-panel aria-label="Cerrar">${icono('cerrar')}</button></div>`;

  const VISTAS = {
    buscar() {
      panel.innerHTML = cab('Buscar') + `<label class="nota" for="q">Tienda, hospital, escuela, colonia, calle o monumento</label><input id="q" class="campo" type="search" autocomplete="off" enterkeyhint="search"><ul class="lista" style="margin-top:8px"></ul>`;
      const i = panel.querySelector('#q'), ul = panel.querySelector('ul'); let r = []; const pintar = () => { const c = api.mapa.getCenter(); r = buscar(i.value, 24, [c.lng, c.lat]); ul.innerHTML = r.map((x, k) => `<li><button type="button" data-r="${k}"><span><b>${esc(x.n)}</b><small>${esc(x.t.charAt(0).toUpperCase() + x.t.slice(1))}${x.s?.dir ? '. ' + esc(x.s.dir) : ''}${x.s && x.km != null ? `. A ${x.km < 1 ? Math.max(1, Math.round(x.km * 10)) * 100 + ' m' : num(x.km, 1) + ' km'}` : ''}</small></span></button></li>`).join('') || (i.value.trim().length > 1 ? `<li class="nota" style="padding:10px">Nada con ese nombre. Prueba con otra palabra.</li>` : ''); };
      preparar(api.monumentos.l, api.nombres).then(pintar); i.addEventListener('input', pintar); i.addEventListener('keydown', k => { if (k.key === 'Enter' && r[0]) ir(r[0]); }); ul.addEventListener('click', ev => { const b = ev.target.closest('[data-r]'); if (b) ir(r[+b.dataset.r]); }); i.focus();
    },
    lugares() { panel.innerHTML = cab('Lugares') + `<ul class="lista">${api.monumentos.l.map(f => `<li><button type="button" data-m="${f.id}"><span class="anio">${f.id === 'piramide-las-flores' ? 'S. XI' : f.anio}</span><span><b>${esc(f.nombre)}</b><small>${f.medida ? esc(f.medida.corto) : `${num(f.altura_m, 1)} m${f.altura_tipo === 'publicada' ? '' : ' aprox.'}`}</small></span></button></li>`).join('')}</ul>`; },
    manejar() {
      const pintar = () => { panel.innerHTML = cab('Manejar') + `<div class="opciones" role="radiogroup" aria-label="Vehículo">${[['auto', 'En auto'], ['lancha', 'En lancha']].map(([k, n]) => `<button type="button" role="radio" data-vehiculo="${k}" aria-checked="${k === vehiculo}">${icono(k)}${n}</button>`).join('')}</div><p class="nota" style="margin:10px 0 4px">${vehiculo === 'auto' ? 'Recorre las calles. Elige de dónde sales.' : 'Navega ríos, lagunas y mar. Las olas, el viento y la corriente mueven la lancha.'}</p><ul class="lista salidas"><li><button type="button" data-salida="-1"><span><b>Desde aquí</b><small>${vehiculo === 'auto' ? 'La calle más cercana a lo que ves' : 'El agua más cercana a lo que ves'}</small></span></button></li>${SALIDAS[vehiculo].map(([n, t], i) => `<li><button type="button" data-salida="${i}"><span><b>${n}</b><small>${t}</small></span></button></li>`).join('')}</ul>`; };
      pintar(); panel.onclick = ev => { const b = ev.target.closest('[data-vehiculo]'); if (b && abierto === 'manejar') { vehiculo = b.dataset.vehiculo; pintar(); } };
    },
    capas() { panel.innerHTML = cab('Capas') + `<div class="nombres"><button type="button" class="interruptor" role="switch" data-nombres aria-checked="${api.nombres.si}"><span><b>Nombres y comercios</b><small>Para ubicarte: tiendas, hospitales, escuelas y más</small></span><i></i></button><div class="fichitas" role="group" aria-label="Qué nombres se ven"${api.nombres.si ? '' : ' hidden'}>${Object.entries(GRUPOS).map(([k, [n, c]]) => `<button type="button" data-grupo="${k}" aria-pressed="${!api.nombres.fuera.has(k)}" style="--c:${c}">${n}</button>`).join('')}</div></div><ul class="lista" role="radiogroup" aria-label="Capa del mapa">${CAPAS.filter(c => !c.pide || c.pide()).map(c => `<li><button type="button" role="radio" data-capa="${c.id}" aria-checked="${c.id === e.capa}">${icono(c.icono)}<span><b>${c.nombre}</b><small>${c.fuente}. ${c.fecha}</small></span></button></li>`).join('')}</ul>`; },
    luz() {
      const [s, p] = salidaPuesta(e.dia); panel.innerHTML = cab('Luz y agua') + `<div class="grupo" style="margin-top:0"><label for="h">Hora <output id="ho">${hhmm(e.hora)}</output></label><input id="h" type="range" min="0" max="23.75" step=".25" value="${e.hora}"></div><div class="grupo"><label for="d">Fecha <output id="do">${fechaDe(e.dia)}</output></label><input id="d" type="range" min="1" max="365" step="1" value="${e.dia}"><p class="nota" id="sp"></p></div>
<div class="grupo"><h3 id="tv">Viento</h3><div class="opciones" role="radiogroup" aria-labelledby="tv">${Object.entries(VIENTOS).map(([k, [n]]) => `<button type="button" role="radio" data-viento="${k}" aria-checked="${k === e.viento}">${n}</button>`).join('')}</div><p class="nota" id="vn" style="margin-top:6px">${VIENTOS[e.viento][1]}</p></div>
<div class="grupo"><h3 id="tc">Calidad</h3><div class="opciones" role="radiogroup" aria-labelledby="tc">${[['auto', { nombre: 'Auto' }], ...Object.entries(NIVELES)].map(([k, n]) => `<button type="button" role="radio" data-calidad="${k}" aria-checked="${k === (e.manual ? e.calidad : 'auto')}">${n.nombre}</button>`).join('')}</div><p class="nota" style="margin-top:6px">En Auto, el mapa se ajusta solo a tu equipo. Elige Ligera si se siente lento o se calienta el teléfono.</p></div>`;
      const sp = panel.querySelector('#sp'), pon = ([a, b]) => { sp.textContent = `El sol sale a las ${hhmm(a)} y se pone a las ${hhmm(b)}.`; }; pon([s, p]); panel.querySelector('#h').addEventListener('input', ev => { api.hora(+ev.target.value); panel.querySelector('#ho').textContent = hhmm(e.hora); ctrl.querySelector('.hora').textContent = hhmm(e.hora); }); panel.querySelector('#d').addEventListener('input', ev => { api.dia(+ev.target.value); panel.querySelector('#do').textContent = fechaDe(e.dia); pon(salidaPuesta(e.dia)); });
    },
    rutas() {
      panel.innerHTML = cab('Rutas de transporte') + `<label class="nota" for="qr">Número, colonia o lugar</label><input id="qr" class="campo" type="search" autocomplete="off" enterkeyhint="search"><p class="nota" id="nr" style="margin:8px 2px 0"></p><ul class="lista" style="margin-top:4px"></ul>`;
      const i = panel.querySelector('#qr'), ul = panel.querySelector('ul'), pintar = () => { const l = api.rutas.buscar(i.value); ul.innerHTML = l.map(renglon).join(''); panel.querySelector('#nr').textContent = i.value.trim() ? (l.length ? `${l.length} ${l.length === 1 ? 'ruta' : 'rutas'}` : 'Ninguna con ese nombre.') : `${l.length} rutas con concesión en 2026; ${l.filter(r => r.nivel).length} con recorrido en el mapa.`; };
      api.rutas.cargar().then(() => { if (abierto === 'rutas') pintar(); }); i.addEventListener('input', pintar);
    },
    cifras() { panel.innerHTML = cab('La ciudad en cifras') + '<div class="cuerpo"></div>'; cifras(panel.querySelector('.cuerpo')); },
    acerca() { panel.innerHTML = cab('Acerca de') + `<div class="acerca">${ACERCA}</div>`; },
  };
  function abrir(id, desde) {
    if (id === 'recorrido') { cerrarPanel(); return parada >= 0 ? finTour() : irParada(0); } if (abierto === id) return cerrarPanel(true); origen = desde ?? origen; abierto = id; if (parada >= 0) finTour(); if (chico.matches) cerrarFicha(); panel.hidden = false; document.body.classList.add('con-panel'); panel.scrollTop = 0; panel.setAttribute('aria-label', HERRAMIENTAS.find(h => h[0] === id)?.[1] ?? 'Rutas de transporte'); VISTAS[id](); for (const b of dock.children) b.setAttribute('aria-expanded', String(b.dataset.abrir === (id === 'rutas' ? 'capas' : id))); if (id !== 'buscar') panel.focus({ preventScroll: true });
  }
  function cerrarPanel(foco) { if (!abierto) return; abierto = null; panel.hidden = true; document.body.classList.remove('con-panel'); panel.innerHTML = ''; for (const b of dock.children) b.setAttribute('aria-expanded', 'false'); if (foco) origen?.focus?.(); }
  function mostrarFicha(html) { if (chico.matches) cerrarPanel(); if (parada >= 0) finTour(); ficha.innerHTML = html; ficha.hidden = false; ficha.scrollTop = 0; }
  function cerrarFicha() { if (ficha.hidden) return; ficha.hidden = true; ficha.innerHTML = ''; api.giro.detener(); api.giro.soltarMargen(); api.soltar(); if (e.capa === 'rutas') api.rutas.elegir(null); }
  function mostrarMonumento(f) { mostrarFicha(deMonumento(f)); api.elegir(f.id); }
  /** Elegir un lugar: vuela, lo encuadra según su tamaño y al llegar da la vuelta completa a su alrededor */
  function irMonumento(id) {
    const f = api.monumentos.l.find(m => m.id === id); if (!f) return; if (chico.matches) cerrarPanel(); mostrarMonumento(f);
    const { vista, margen } = api.giro.encuadre(f, chico.matches ? ficha.offsetHeight + 63 : 0); api.volar(vista, undefined, margen); if (!api.quieto.matches) api.giro.alLlegar();
  }
  async function irRuta(n) {
    if (e.capa !== 'rutas') await capa('rutas'); if (chico.matches) cerrarPanel(); const r = api.rutas.por.get(String(n)); if (!r) return; mostrarFicha(fichaRuta(r)); const c = api.rutas.elegir(n); if (!c) return decir('Esta ruta no tiene recorrido en el mapa');
    api.giro.detener(); const m = chico.matches ? { top: 150, bottom: ficha.offsetHeight + 85, left: 34, right: 60 } : { top: 60, bottom: 60, left: abierto ? 610 : 230, right: innerWidth >= 1700 ? 500 : 460 }, o = api.mapa.cameraForBounds(c, { padding: m, maxZoom: 15.5, bearing: 0, pitch: 0 }); if (o) api.volar([o.center.lng ?? o.center[0], o.center.lat ?? o.center[1], o.zoom - .1, 28, 0], 1800);
  }
  function deCerca(id) { const f = api.monumentos.l.find(m => m.id === id); if (!f) return; api.giro.detener(); const { vista, margen } = api.giro.cerca(f, chico.matches ? Math.min(ficha.offsetHeight, innerHeight * .46) + 63 : 0); api.volar(vista, 2200, margen); }
  const botonGiro = si => { for (const b of document.querySelectorAll('[data-giro]')) { b.setAttribute('aria-pressed', String(si)); b.innerHTML = icono(si ? 'pausa' : 'giro') + (si ? 'Detener' : 'Girar 360'); } };
  api.giro.oyentes.push(botonGiro);
  /** Lugar con nombre: su ficha y, si viene del buscador, el vuelo hasta él */
  function irSitio(s, vuela = true) { if (chico.matches) cerrarPanel(); api.soltar(); mostrarFicha(deSitio(s, api.nombres.colonia(s.lon, s.lat))); api.pinchar(s); if (vuela) api.volar([s.lon, s.lat, s.r < 3 ? 16.6 : 17.4, 55, api.mapa.getBearing()], undefined, chico.matches ? { top: 0, bottom: Math.min(ficha.offsetHeight, innerHeight * .4), left: 0, right: 0 } : undefined); }
  function ir(x) { if (x.id) return irMonumento(x.id); if (x.s) return irSitio(x.s); if (chico.matches) cerrarPanel(); mostrarFicha(deLugar(x)); api.soltar(); api.pinchar(x); api.volar([x.lon, x.lat, Math.min(17.5, x.z), 55, api.mapa.getBearing()]); }

  function irParada(i) {
    parada = Math.max(0, Math.min(PARADAS.length - 1, i)); const p = PARADAS[parada]; cerrarPanel(); cerrarFicha(); parada = Math.max(0, Math.min(PARADAS.length - 1, i)); tour.innerHTML = `<div class="cabeza"><h2>${esc(p.titulo)}</h2><button type="button" class="cerrar" data-t="fin" aria-label="Terminar el recorrido">${icono('cerrar')}</button></div><p>${esc(p.texto)}</p><p class="nota" style="margin-top:4px">Fuente: ${enlace(p.fuente, p.nombre)}</p><div class="pasos"><button type="button" class="boton claro" data-t="-1" ${parada ? '' : 'disabled'}>${icono('anterior')}Anterior</button><span class="nota">${parada + 1} de ${PARADAS.length}</span><button type="button" class="boton" data-t="1">${parada === PARADAS.length - 1 ? 'Terminar' : 'Siguiente'}${parada === PARADAS.length - 1 ? '' : icono('siguiente')}</button></div>`; tour.hidden = false; api.elegir(p.id ?? null);
    { diaBase ??= e.dia; const D = p.dia ?? diaBase; if (D !== e.dia) api.dia(D); const h = p.hora === 'ocaso' ? salidaPuesta(e.dia)[1] - .42 : p.hora; api.hora(h); ctrl.querySelector('.hora').textContent = hhmm(h); } api.volar(p.vista); if (p.id && !api.quieto.matches) api.giro.alLlegar(); for (const b of dock.children) b.setAttribute('aria-expanded', String(b.dataset.abrir === 'recorrido'));
  }
  function finTour() { parada = -1; api.giro.detener(); if (diaBase != null && diaBase !== e.dia) api.dia(diaBase); diaBase = null; tour.hidden = true; api.elegir(null); for (const b of dock.children) if (b.dataset.abrir === 'recorrido') b.setAttribute('aria-expanded', 'false'); }
  async function manejar(tipo, i) {
    const s = Array.isArray(i) ? [0, 0, ...i] : i == null || i < 0 ? null : SALIDAS[tipo][i]; cerrarPanel(); cerrarFicha(); if (parada >= 0) finTour(); if (e.capa !== 'ciudad') await capa('ciudad'); decir(tipo === 'auto' ? 'Preparando el auto' : 'Preparando la lancha');
    try { const x = await api.manejar(tipo, s && s.slice(2)); if (x) decir(x); else { aviso.hidden = true; ctrl.querySelector('.hora').textContent = hhmm(e.hora); } } catch (x) { console.error('manejar', x); decir('No se pudo empezar. Inténtalo de nuevo.'); }
  }
  async function capa(id) {
    const c = await api.capa(id); for (const b of panel.querySelectorAll('[data-capa]')) marca(b, b.dataset.capa === id); if (id === 'ciudad') { leyenda.hidden = true; return; }
    const l = c.leyenda ?? [], n = l.length; leyenda.innerHTML = `<h3>${c.nombre}</h3><p class="texto">${c.texto}</p>` + (c.rampa ? `<div class="rampa" style="background:linear-gradient(90deg,${l.map(x => x[0]).join(',')})"></div><div class="marcas"><span>${l[0][1]}</span>${n > 4 ? `<span>${l[n >> 1][1]}</span>` : ''}<span>${l[n - 1][1]}</span></div>` : `<ul>${l.map(([k, t]) => `<li><i style="background:${k}"></i>${t}</li>`).join('')}</ul>`) + `<p class="fuente">${c.fuente}. ${c.fecha}.</p>` + (c.rutas ? `<button type="button" class="boton claro" data-abrir="rutas">${icono('buscar')}Elegir una ruta</button>` : ''); leyenda.hidden = false;
  }
  async function compartir() { const u = api.enlace(); try { if (navigator.share && chico.matches) { await navigator.share({ title: 'Tampico 3D', url: u }); return; } await navigator.clipboard.writeText(u); decir('Enlace copiado'); } catch (x) { if (x?.name === 'AbortError') return; try { history.replaceState(null, '', u); decir('El enlace quedó en la barra de direcciones'); } catch { decir('No se pudo copiar el enlace'); } } }

  document.addEventListener('click', ev => {
    const b = ev.target.closest?.('button'); if (!b) return; const d = b.dataset;
    if (d.abrir) abrir(d.abrir, b); else if (d.salida) manejar(vehiculo, +d.salida); else if (d.cerca) deCerca(d.cerca); else if (d.ir === 'iest-anahuac') manejar('auto', [-97.879055, 22.32326, 357]); else if (d.ir === 'puente-de-las-artes') manejar('lancha', [-97.855678, 22.233469, -7.3]); else if (d.ir) { const f = api.monumentos.l.find(m => m.id === d.ir), [a, , t] = FRENTE[f.id] ?? [180, 0, 60], r = a * Math.PI / 180, m = Math.min(75, t * .7 + (FRENTE[f.id]?.[3] ?? 0)); manejar('auto', f.id === 'puente-tampico' ? 1 : [f.centro[0] + Math.sin(r) * m / 103000, f.centro[1] + Math.cos(r) * m / 110700, (a + 180) % 360]); } else if ('nombres' in d) { const si = !api.nombres.si; api.nombres.alternar(si); marca(b, si); panel.querySelector('.fichitas').hidden = !si; } else if (d.grupo) b.setAttribute('aria-pressed', String(api.nombres.grupo(d.grupo))); else if ('cerrarPanel' in d) cerrarPanel(true); else if ('cerrar' in d) cerrarFicha(); else if (d.m) irMonumento(d.m); else if (d.ruta) irRuta(d.ruta); else if ('giro' in d) api.giro.activo ? api.giro.detener() : api.giro.girar(); else if (d.capa) { capa(d.capa); if (chico.matches) cerrarPanel(true); }
    else if (d.viento) { api.viento(d.viento); for (const x of panel.querySelectorAll('[data-viento]')) marca(x, x === b); panel.querySelector('#vn').textContent = VIENTOS[d.viento][1]; } else if (d.calidad) { api.calidad(d.calidad); for (const x of panel.querySelectorAll('[data-calidad]')) marca(x, x === b); }
    else if (d.t) { if (d.t === 'fin' || (d.t === '1' && parada === PARADAS.length - 1)) finTour(); else irParada(parada + +d.t); }
    else if (d.c === 'mas') api.mapa.zoomIn(); else if (d.c === 'menos') api.mapa.zoomOut(); else if (d.c === 'norte') api.mapa.easeTo({ bearing: 0 }); else if (d.c === 'compartir') compartir(); else if (d.c === 'satelite') { const si = !e.satelite; api.satelite(si); b.setAttribute('aria-pressed', String(si)); }
  });
  document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || document.body.classList.contains('manejando')) return; if (abierto) cerrarPanel(true); else if (parada >= 0) finTour(); else cerrarFicha(); });
  return { capa, irSitio, irRuta, mostrarRutas: l => { api.rutas.elegir(null); l.length === 1 ? irRuta(l[0].n) : mostrarFicha(fichaCalle(l)); }, abrir, manejar, SALIDAS, alSalirDeManejar() { ctrl.querySelector('.hora').textContent = hhmm(e.hora); }, mostrarMonumento, irMonumento, mostrarEdificio: x => mostrarFicha(deEdificio(x)), mostrarTienda: x => mostrarFicha(deTienda(x)), cerrarFicha, irParada, decir, cargado() { const c = $('.carga'); if (!c || c.classList.contains('fuera')) return; c.classList.add('fuera'); setTimeout(() => c.remove(), 600); } };
}
void porId;
