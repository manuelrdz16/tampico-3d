// Rutas de transporte público: la red por calle, la ruta elegida y su ficha.
import { json } from './datos.js';
import { icono } from './iconos.js';
import { plano } from './buscar.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const TIPOS = { b: ['Autobús o microbús', '#0f7c8a', '#4fb7a6'], a: ['Carro de ruta', '#c2410c', '#ee9a3c'], v: ['Van o combi', '#7c3aed', '#c084e8'] };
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
const CAPAS_MAPA = ['rutas-red', 'rutas-toque', 'ruta-borde', 'ruta-linea', 'ruta-flechas', 'ruta-puntas', 'ruta-letras', 'ruta-nombres'];

export class Rutas {
  constructor(mapa, idEscena) { this.mapa = mapa; this.idEscena = idEscena; this.l = null; this.activa = null; this.visible = false; }
  async cargar() {
    return this.pide ??= this.armar();
  }
  /** Solo los datos, para buscar sin encender la capa */
  leer() { return this.lee ??= json('rutas.json', { rutas: [], red: [] }).then(d => { for (const r of d.rutas) r.p = plano(`${r.n} ${r.nombre} ${r.t1} ${r.t2}`); this.por = new Map(d.rutas.map(r => [String(r.n), r])); return this.datos = d; }); }
  async armar() {
    const d = await this.leer(), m = this.mapa;
    m.addSource('rutas-red', { type: 'geojson', tolerance: .3, data: capa(d.red.map(([s, a]) => ({ type: 'Feature', properties: { k: s.length, s: s.join(',') }, geometry: { type: 'LineString', coordinates: abre(a) } }))) });
    m.addSource('ruta', { type: 'geojson', tolerance: .25, data: capa([]) });
    if (!m.hasImage('flecha-ruta')) m.addImage('flecha-ruta', flecha(), { pixelRatio: 2 });
    const antes = m.getLayer('pavimento3d') ? 'pavimento3d' : this.idEscena, cap = { 'line-cap': 'round', 'line-join': 'round', visibility: 'none' }, tono = ['match', ['get', 't'], ...Object.entries(TIPOS).flatMap(([k, [, c, d]]) => [k, c, k + '2', d]), '#0f7c8a'], lado = ['*', ['get', 'o'], 1], corre = ancho(10, ['*', 1.6, lado], 14, ['*', 3.4, lado], 17, ['*', 6.5, lado], 20, ['*', 15, lado]);
    m.addLayer({ id: 'rutas-red', type: 'line', source: 'rutas-red', layout: { ...cap, 'line-sort-key': ['get', 'k'] }, paint: { 'line-color': ['interpolate', ['linear'], ['get', 'k'], ...RED.flatMap(([n, c]) => [n, c])], 'line-width': ancho(10, ['+', .5, ['*', .09, ['get', 'k']]], 14, ['+', 1.6, ['*', .2, ['min', 18, ['get', 'k']]]], 17, ['+', 4, ['*', .4, ['min', 18, ['get', 'k']]]], 20, 22), 'line-opacity': .92 } }, antes);
    m.addLayer({ id: 'rutas-toque', type: 'line', source: 'rutas-red', layout: cap, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 7, 14, 16, 16, 26] } }, antes);
    m.addLayer({ id: 'ruta-borde', type: 'line', source: 'ruta', filter: ['==', ['geometry-type'], 'LineString'], layout: cap, paint: { 'line-color': '#fffdf6', 'line-width': ancho(10, 5, 14, 9, 17, 16, 20, 36), 'line-offset': corre } }, antes);
    m.addLayer({ id: 'ruta-linea', type: 'line', source: 'ruta', filter: ['==', ['geometry-type'], 'LineString'], layout: cap, paint: { 'line-color': tono, 'line-width': ancho(10, 3, 14, 6, 17, 11.5, 20, 28), 'line-offset': corre } }, antes);
    m.addLayer({ id: 'ruta-flechas', type: 'symbol', source: 'ruta', minzoom: 10.5, maxzoom: 14.2, filter: ['==', ['geometry-type'], 'LineString'], layout: { visibility: 'none', 'symbol-placement': 'line', 'symbol-spacing': 74, 'icon-image': 'flecha-ruta', 'icon-offset': ['match', ['get', 'o'], 1, ['literal', [0, 6]], ['literal', [0, 0]]], 'icon-size': ['interpolate', ['linear'], ['zoom'], 11, .5, 14, .6, 17, .95], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'map' } }, antes);
    // Ninguna línea puede ir después de una capa 3D (pavimento o escena): con relieve, el suelo se volvería a pintar encima de los edificios
    m.addLayer({ id: 'ruta-puntas', type: 'circle', source: 'ruta', filter: ['==', ['geometry-type'], 'Point'], layout: { visibility: 'none' }, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 9, 16, 12], 'circle-color': tono, 'circle-stroke-color': '#fffdf6', 'circle-stroke-width': 2.5 } });
    m.addLayer({ id: 'ruta-letras', type: 'symbol', source: 'ruta', filter: ['==', ['geometry-type'], 'Point'], layout: { visibility: 'none', 'text-field': ['get', 'l'], 'text-font': ['Atlas Negrita'], 'text-size': 13, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#fff' } });
    m.addLayer({ id: 'ruta-nombres', type: 'symbol', source: 'ruta', filter: ['all', ['==', ['geometry-type'], 'Point'], ['has', 'n']], layout: { visibility: 'none', 'text-field': ['get', 'n'], 'text-font': ['Atlas Negrita'], 'text-size': 13.5, 'text-max-width': 9, 'text-variable-anchor-offset': ['top', [0, 1], 'bottom', [0, -1], 'left', [1.1, 0], 'right', [-1.1, 0]], 'text-justify': 'auto', 'text-padding': 1 }, paint: { 'text-color': '#0e2a33', 'text-halo-color': 'rgba(255,253,247,.96)', 'text-halo-width': 2 } });
    return this.l = d.rutas;
  }
  async ver(si) { this.visible = si; if (!si && !this.pide) return; await this.cargar(); if (!this.visible) this.elegir(null); for (const k of CAPAS_MAPA) this.mapa.setLayoutProperty(k, 'visibility', this.visible ? 'visible' : 'none'); }
  /** Dibuja una ruta y devuelve su caja [[lon,lat],[lon,lat]], o null si no tiene trazo. ver: 'iv', 'i' solo ida, 'v' solo vuelta */
  elegir(n, ver = 'iv') {
    const r = n == null ? null : this.por?.get(String(n)); this.activa = r ?? null; if (!this.l) return null; const m = this.mapa, F = [];
    if (r?.ida) {
      const i = abre(r.ida), v = abre(r.vta), x = extremos(r), linea = (c, t) => F.push({ type: 'Feature', properties: { t, o: 1 }, geometry: { type: 'LineString', coordinates: c } }), punta = (c, l, n, t) => F.push({ type: 'Feature', properties: { t, l, ...(n ? { n } : {}) }, geometry: { type: 'Point', coordinates: c } });
      if (v && ver.includes('v')) linea(v, r.tipo + '2'); if (!v || ver.includes('i')) linea(i, r.tipo); if (v) { punta(i.at(-1), 'B', x.nb, r.tipo); punta(i[0], 'A', x.na, r.tipo); } else punta(i[0], 'A', 'Salida y regreso', r.tipo);
    }
    m.getSource('ruta').setData(capa(F)); this.alDibujar?.(F.filter(f => f.properties.o).map(f => ({ c: f.geometry.coordinates, color: TIPOS[r.tipo][f.properties.t.length] }))); m.setPaintProperty('rutas-red', 'line-opacity', F.length ? .13 : .92); return this.caja(n);
  }
  caja(n) { const r = this.por?.get(String(n)); if (!r?.ida) return null; const c = [...abre(r.ida), ...(abre(r.vta) ?? [])]; let a = 999, b = 999, d = -999, e = -999; for (const [x, y] of c) { a = Math.min(a, x); d = Math.max(d, x); b = Math.min(b, y); e = Math.max(e, y); } return [[a, b], [d, e]]; }
  /** Rutas con al menos un punto dentro de una zona [oeste, sur, este, norte] */
  dentro([w, s, e, n]) { return this.l.filter(r => r.ida && (r.pts ??= [...abre(r.ida), ...(abre(r.vta) ?? [])]).some(([x, y]) => x > w && x < e && y > s && y < n)); }
  /** Rutas que pasan por donde se tocó */
  tocar(p) { if (!this.visible || !this.l) return []; const s = new Set(); for (const f of this.mapa.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], { layers: ['rutas-toque'] })) for (const n of f.properties.s.split(',')) s.add(n); return [...s].map(n => this.por.get(n)).filter(Boolean).sort((a, b) => a.n - b.n); }
  buscar(q) { const k = plano(q).split(' ').filter(Boolean); return this.datos.rutas.filter(r => !r.sin && k.every(w => /^\d+$/.test(w) ? r.n.startsWith(w) : r.p.includes(w))); }
}
function flecha() { const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.strokeStyle = '#fffdf6'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(14, 9); g.lineTo(26, 20); g.lineTo(14, 31); g.stroke(); return g.getImageData(0, 0, 40, 40); }
/** Colonia o lugar de una terminal: lo que va entre paréntesis, sin "Col." */
const corta = t => { if (!t) return ''; const m = /\(([^)]*)/.exec(t); return (m ? m[1].replace(/^\s*(col[.,]?|colonia|frac\.?|fracc\.?|fraccionamiento)\s+/i, '').replace(/^de las /i, 'Las ') : t).trim(); };
// En estas tres, el lugar escrito no concuerda con el extremo del trazo: no se le pone nombre
const DUDA = new Set(['21', '35', '91']);
/** Nombres de los dos extremos. a, b para leer; na, nb para el mapa (vacíos si no se sabe) */
export function extremos(r) { const d = DUDA.has(String(r.n)), na = d ? '' : corta(r.t1), nb = d || r.t2 === r.t1 ? '' : corta(r.t2); return { vuelta: !!r.vta, a: na ? (na === nb ? 'el punto A' : na) : 'el punto A', b: nb && nb !== na ? nb : 'el punto B', na, nb }; }
export const renglon = r => `<li><button type="button" data-ruta="${r.n}"><span class="num-ruta" style="background:${TIPOS[r.tipo][1]}">${r.n}</span><span><b>${esc(r.nombre)}</b><small>${TIPOS[r.tipo][0]}${r.nivel ? '' : '. Sin trazo'}${r.nivel === 3 ? '. Aproximada' : ''}</small></span></button></li>`;
const liga = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
export function detalleRuta(r) {
  const [t, x] = NIVEL[r.nivel], c = CAMBIOS[r.n];
  return `${c ? `<p class="aviso-ruta"><b>Cambió.</b> ${c[0]} ${liga(c[1], 'Nota de prensa')}</p>` : ''}<dl class="datos"><dt>Servicio</dt><dd>${TIPOS[r.tipo][0]}</dd>${r.km ? `<dt>${r.parte ? 'Dentro del mapa' : 'Ida y vuelta'}</dt><dd>${r.km.toLocaleString('es-MX', { maximumFractionDigits: 0 })} km</dd>` : ''}${r.t1 ? `<dt>Terminal</dt><dd>${esc(r.t1)}</dd>` : ''}${r.t2 && r.t2 !== r.t1 ? `<dt>Otra terminal</dt><dd>${esc(r.t2)}</dd>` : ''}<dt>Trazo</dt><dd>${t}</dd></dl><p class="nota">${x} Tiene concesiones en el listado estatal de mayo de 2026. No incluye horarios, paradas ni tarifa.</p><p class="nota" style="margin-top:4px">Fuentes: ${r.nivel === 1 ? liga(FUENTES.estudio, 'Estudio de 2022') : liga(FUENTES.itinerario, 'Itinerarios de 2011')} y ${liga(FUENTES.concesion, 'listado de 2026')}.</p>`;
}
