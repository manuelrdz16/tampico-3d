// Rutas de transporte público: la red por calle, la ruta elegida y su ficha.
import { json } from './datos.js';
import { icono } from './iconos.js';
import { plano } from './buscar.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const TIPOS = { b: ['Autobús o microbús', '#0f7c8a'], a: ['Carro de ruta', '#c2410c'], v: ['Van o combi', '#7c3aed'] };
export const RED = [[1, '#8fc3c4', '1'], [3, '#3f9aa3', '3'], [6, '#f0a23a', '6'], [10, '#e4572e', '10'], [18, '#8e1f3f', '18 o más']];
const NIVEL = {
  1: ['Levantada en campo', 'Recorrido levantado a bordo por el estudio estatal de transporte de 2022.'],
  2: ['Itinerario oficial de 2011', 'Trazada calle por calle con el itinerario del Periódico Oficial de 2011. Su largo coincide con el del padrón de 2012.'],
  3: ['Trazo aproximado', 'Sale del itinerario oficial de 2011, pero algunas calles ya no se llaman igual y hay tramos deducidos.'],
  0: ['Sin trazo', 'El itinerario publicado no alcanza para ubicarla en las calles de hoy. Solo se muestran sus terminales.'],
};
const FUENTES = { estudio: 'https://finanzas.tamaulipas.gob.mx/uploads/2026/proyecto-analisis-costo-beneficio/01/ACB_SIT_Publico_ZCTMA.pdf', itinerario: 'http://po.tamaulipas.gob.mx/wp-content/uploads/2018/10/cxxxvi-132-031111F-ANEXO-MATAMOROS.pdf', concesion: 'http://po.tamaulipas.gob.mx/wp-content/uploads/2026/05/cli-55-070526-ANEXO-1.pdf' };
// Cambios de 2026 que la prensa publicó y que el trazo no incluye
const CAMBIOS = { 24: ['Desde el 25 de abril de 2026 va por avenida Las Torres y el nuevo hospital del ISSSTE. El trazo es anterior.', 'https://www.milenio.com/comunidad/rutas-transporte-publico-cambiaron-recorrido-tampico'], 38: ['Desde mayo de 2026 llega al nuevo hospital del ISSSTE por avenida Las Torres. El trazo es anterior.', 'https://www.milenio.com/comunidad/ruta-circuito-norte-llegara-issste-tampico-ruta'], 26: ['En abril de 2026 se anunció un cambio en su recorrido. El trazo es anterior.', 'https://expreso.press/2026/04/28/modificacion-de-rutas-podria-ser-programa-piloto-comision-de-movilidad'] };
const abre = a => { if (!a?.length) return null; let x = a[0], y = a[1]; const r = [[x / 1e5, y / 1e5]]; for (let i = 2; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push([x / 1e5, y / 1e5]); } return r; };
const capa = f => ({ type: 'FeatureCollection', features: f });
const ancho = (...p) => ['interpolate', ['exponential', 1.5], ['zoom'], ...p];
const CAPAS_MAPA = ['rutas-red', 'rutas-toque', 'ruta-borde', 'ruta-linea', 'ruta-flechas', 'ruta-puntas'];

export class Rutas {
  constructor(mapa, idEscena) { this.mapa = mapa; this.idEscena = idEscena; this.l = null; this.activa = null; this.visible = false; }
  async cargar() {
    if (this.l) return this.l; const d = await json('rutas.json', { rutas: [], red: [] }), m = this.mapa; this.l = d.rutas; this.por = new Map(d.rutas.map(r => [String(r.n), r])); for (const r of this.l) r.p = plano(`${r.n} ${r.nombre} ${r.t1} ${r.t2}`);
    m.addSource('rutas-red', { type: 'geojson', tolerance: .3, data: capa(d.red.map(([s, a]) => ({ type: 'Feature', properties: { k: s.length, s: s.join(',') }, geometry: { type: 'LineString', coordinates: abre(a) } }))) });
    m.addSource('ruta', { type: 'geojson', tolerance: .25, data: capa([]) });
    if (!m.hasImage('flecha-ruta')) m.addImage('flecha-ruta', flecha(), { pixelRatio: 2 });
    const antes = m.getLayer('pavimento3d') ? 'pavimento3d' : this.idEscena, cap = { 'line-cap': 'round', 'line-join': 'round', visibility: 'none' }, tono = ['match', ['get', 't'], ...Object.entries(TIPOS).flatMap(([k, [, c]]) => [k, c]), '#0f7c8a'];
    m.addLayer({ id: 'rutas-red', type: 'line', source: 'rutas-red', layout: { ...cap, 'line-sort-key': ['get', 'k'] }, paint: { 'line-color': ['interpolate', ['linear'], ['get', 'k'], ...RED.flatMap(([n, c]) => [n, c])], 'line-width': ancho(10, ['+', .5, ['*', .09, ['get', 'k']]], 14, ['+', 1.6, ['*', .2, ['min', 18, ['get', 'k']]]], 17, ['+', 4, ['*', .4, ['min', 18, ['get', 'k']]]], 20, 22), 'line-opacity': .92 } }, antes);
    m.addLayer({ id: 'rutas-toque', type: 'line', source: 'rutas-red', layout: cap, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 26 } }, antes);
    m.addLayer({ id: 'ruta-borde', type: 'line', source: 'ruta', filter: ['==', ['geometry-type'], 'LineString'], layout: cap, paint: { 'line-color': '#fffdf6', 'line-width': ancho(10, 4.5, 14, 8, 17, 15, 20, 34) } }, antes);
    m.addLayer({ id: 'ruta-linea', type: 'line', source: 'ruta', filter: ['==', ['geometry-type'], 'LineString'], layout: cap, paint: { 'line-color': tono, 'line-width': ancho(10, 2.6, 14, 5, 17, 10, 20, 24) } }, antes);
    m.addLayer({ id: 'ruta-flechas', type: 'symbol', source: 'ruta', minzoom: 12.5, filter: ['==', ['geometry-type'], 'LineString'], layout: { visibility: 'none', 'symbol-placement': 'line', 'symbol-spacing': 90, 'icon-image': 'flecha-ruta', 'icon-size': ['interpolate', ['linear'], ['zoom'], 13, .42, 17, .8], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'map' } }, antes);
    // Ninguna línea puede ir después de una capa 3D (pavimento o escena): con relieve, el suelo se volvería a pintar encima de los edificios
    m.addLayer({ id: 'ruta-puntas', type: 'circle', source: 'ruta', filter: ['==', ['geometry-type'], 'Point'], layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 4, 16, 8], 'circle-color': '#fffdf6', 'circle-stroke-color': tono, 'circle-stroke-width': 3 } });
    return this.l;
  }
  async ver(si) { this.visible = si; if (!si && !this.l) return; await this.cargar(); if (!this.visible) this.elegir(null); for (const k of CAPAS_MAPA) this.mapa.setLayoutProperty(k, 'visibility', this.visible ? 'visible' : 'none'); }
  /** Dibuja una ruta y devuelve su caja [[lon,lat],[lon,lat]], o null si no tiene trazo */
  elegir(n) {
    const r = n == null ? null : this.por?.get(String(n)); this.activa = r ?? null; if (!this.l) return null; const m = this.mapa, L = r ? [abre(r.ida), abre(r.vta)].filter(Boolean) : [], P = L.length ? [L[0][0], ...(L[1] ? [L[1][0]] : [])] : [];
    m.getSource('ruta').setData(capa([...L.map(c => ({ type: 'Feature', properties: { t: r.tipo }, geometry: { type: 'LineString', coordinates: c } })), ...P.map(c => ({ type: 'Feature', properties: { t: r.tipo }, geometry: { type: 'Point', coordinates: c } }))])); m.setPaintProperty('rutas-red', 'line-opacity', L.length ? .16 : .92);
    if (!L.length) return null; const c = L.flat(), x = c.map(p => p[0]), y = c.map(p => p[1]); return [[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]];
  }
  /** Rutas que pasan por donde se tocó */
  tocar(p) { if (!this.visible || !this.l) return []; const s = new Set(); for (const f of this.mapa.queryRenderedFeatures([[p.x - 6, p.y - 6], [p.x + 6, p.y + 6]], { layers: ['rutas-toque'] })) for (const n of f.properties.s.split(',')) s.add(n); return [...s].map(n => this.por.get(n)).filter(Boolean).sort((a, b) => a.n - b.n); }
  buscar(q) { const k = plano(q).split(' ').filter(Boolean); return this.l.filter(r => !r.sin && k.every(w => /^\d+$/.test(w) ? r.n.startsWith(w) : r.p.includes(w))); }
}
function flecha() { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.strokeStyle = '#fffdf6'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(14, 9); g.lineTo(26, 20); g.lineTo(14, 31); g.stroke(); return g.getImageData(0, 0, 40, 40); }
export const renglon = r => `<li><button type="button" data-ruta="${r.n}"><span class="num-ruta" style="background:${TIPOS[r.tipo][1]}">${r.n}</span><span><b>${esc(r.nombre)}</b><small>${TIPOS[r.tipo][0]}${r.nivel ? '' : '. Sin trazo'}${r.nivel === 3 ? '. Aproximada' : ''}</small></span></button></li>`;
const liga = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, cierra = `<button type="button" class="cerrar" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button>`;
export function fichaRuta(r) {
  const [t, x] = NIVEL[r.nivel], c = CAMBIOS[r.n];
  return `<div class="cabeza"><h2><span class="num-ruta" style="background:${TIPOS[r.tipo][1]}">${r.n}</span> ${esc(r.nombre)}</h2>${cierra}</div><dl class="datos"><dt>Servicio</dt><dd>${TIPOS[r.tipo][0]}</dd>${r.km ? `<dt>${r.parte ? 'Dentro del mapa' : 'Ida y vuelta'}</dt><dd>${r.km.toLocaleString('es-MX', { maximumFractionDigits: 0 })} km</dd>` : ''}${r.t1 ? `<dt>Terminal</dt><dd>${esc(r.t1)}</dd>` : ''}${r.t2 && r.t2 !== r.t1 ? `<dt>Otra terminal</dt><dd>${esc(r.t2)}</dd>` : ''}<dt>Trazo</dt><dd>${t}</dd></dl>${c ? `<p class="aviso-ruta"><b>Cambió.</b> ${c[0]} ${liga(c[1], 'Nota de prensa')}</p>` : ''}<p class="nota">${x} Tiene concesiones en el listado estatal de mayo de 2026. No incluye horarios, paradas ni tarifa.</p><p class="nota" style="margin-top:4px">Fuentes: ${r.nivel === 1 ? liga(FUENTES.estudio, 'Estudio de 2022') : liga(FUENTES.itinerario, 'Itinerarios de 2011')} y ${liga(FUENTES.concesion, 'listado de 2026')}.</p><div class="acciones"><button type="button" class="boton claro" data-abrir="rutas">${icono('rutas')}Ver todas</button></div>`;
}
export const fichaCalle = l => `<div class="cabeza"><h2>${l.length === 1 ? 'Pasa una ruta' : `Pasan ${l.length} rutas`}</h2>${cierra}</div><ul class="lista">${l.map(renglon).join('')}</ul>`;
