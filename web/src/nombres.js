// Nombres para ubicarse: comercios, servicios y lugares públicos como letreros del mapa, su búsqueda, su ficha y los pocos que se ven al manejar.
import { json } from './datos.js';
import { t, raw } from './i18n/index.js';
const vacio = { type: 'FeatureCollection', features: [] }, KX = 103000, KY = 110750;
export const GRUPOS = { comer: ['Comer', '#c25a1f'], compras: ['Compras', '#1f6f94'], salud: ['Salud', '#c0394b'], escuelas: ['Escuelas', '#6a56a3'], gasolina: ['Gasolina', '#46555e'], bancos: ['Bancos y trámites', '#2c7655'], hoteles: ['Hoteles', '#8d4a80'], mas: ['Parques, cultura y más', '#4c7a35'] };
export const grupoNombre = k => t(`groups.${k}`);
const COLOR = { cultura: '#a8721a', cine: '#a8721a', terminal: '#34508c', aero: '#34508c', panteon: '#6d7466', industria: '#6b6472', templo: '#8a6a3f', deporte: '#3d7d4a' };
// Dibujos propios en caja de 24: M mueve, L línea, Z cierra, O círculo (x y radio), F rellena lo que sigue
const DIBUJO = {
  plaza: 'M6 9 L7 19 L17 19 L18 9 Z M9 11 L9 8 L10.5 5.5 L13.5 5.5 L15 8 L15 11', super: 'M4 6 L6.5 6 L8.5 15 L17.5 15 L19.5 8.5 L7.2 8.5 F O9.5 18.5 1.3 F O16.5 18.5 1.3', depto: 'M6 9 L7 19 L17 19 L18 9 Z M9 11 L9 8 L10.5 5.5 L13.5 5.5 L15 8 L15 11', mercado: 'M5 9 L6.5 5.5 L17.5 5.5 L19 9 Z M7 9 L7 18.5 L17 18.5 L17 9 M10.5 18.5 L10.5 13.5 L13.5 13.5 L13.5 18.5', casa: 'M4.5 12 L12 5.5 L19.5 12 M7 10.5 L7 18.5 L17 18.5 L17 10.5', tienda: 'M5 9 L6.5 5.5 L17.5 5.5 L19 9 Z M7 9 L7 18.5 L17 18.5 L17 9', comercio: 'M5 9 L6.5 5.5 L17.5 5.5 L19 9 Z M7 9 L7 18.5 L17 18.5 L17 9',
  farmacia: 'M12 6 L12 18 M6 12 L18 12', clinica: 'M12 6 L12 18 M6 12 L18 12', hospital: 'M8 5.5 L8 18.5 M16 5.5 L16 18.5 M8 12 L16 12', uni: 'M3.5 10 L12 6 L20.5 10 L12 14 Z M7.5 12.2 L7.5 16.5 L12 18.5 L16.5 16.5 L16.5 12.2', escuela: 'M12 7.5 L12 18.5 M12 7.5 L5 6 L5 17 L12 18.5 L19 17 L19 6 Z', gasolina: 'M6.5 19 L6.5 5.5 L13.5 5.5 L13.5 19 Z M8.5 9.5 L11.5 9.5 M13.5 12 L16 12 L16 16.5 L18 16.5 L18 9 L16 7', banco: 'M4.5 10 L12 5.5 L19.5 10 Z M7 10 L7 16.5 M12 10 L12 16.5 M17 10 L17 16.5 M5 18.5 L19 18.5', gobierno: 'M7 19 L7 5 L17.5 5 L15.5 8.5 L17.5 12 L7 12', hotel: 'M4.5 18.5 L4.5 7 M4.5 15.5 L19.5 15.5 L19.5 18.5 M19.5 15.5 L19.5 12 L11 11 L11 15.5 F O7.8 12 1.6',
  comida: 'M8 5.5 L8 18.5 M5.8 5.5 L5.8 9.5 L10.2 9.5 L10.2 5.5 M16 18.5 L16 5.5 L14 9 L14 13 L16 13', cafe: 'M6 9 L6.8 17.5 L14.2 17.5 L15 9 Z M15 10.5 L18.5 10.5 L18 14.5 L14.7 14.5 M9 6.5 L9 5 M12 6.5 L12 5', parque: 'M12 19 L12 13 O12 9.5 4.5', cultura: 'M5 19 L19 19 M6 9.5 L12 5.5 L18 9.5 Z M8 9.5 L8 18.5 M12 9.5 L12 18.5 M16 9.5 L16 18.5', cine: 'M5 7 L19 7 L19 17 L5 17 Z M10.5 9.8 L14.5 12 L10.5 14.2 Z', deporte: 'O12 12 6.5 M5.8 10 L12 12 L18.2 10 M12 12 L12 18.5', templo: 'M12 4.5 L12 11 M9.5 7 L14.5 7 M6.5 19 L6.5 14 L12 10.5 L17.5 14 L17.5 19 Z', terminal: 'M6 5.5 L18 5.5 L18 16.5 L6 16.5 Z M6 11.5 L18 11.5 F O9 18 1.2 F O15 18 1.2', aero: 'M12 4.5 L12 19 M4.5 13 L12 9.5 L19.5 13 M9 18.5 L12 16.5 L15 18.5', panteon: 'M7.5 19 L7.5 9 L10 5.8 L14 5.8 L16.5 9 L16.5 19 Z M12 9 L12 14 M10 11 L14 11', industria: 'M5 19 L5 11 L10 14 L10 11 L15 14 L15 6 L19 6 L19 19 Z',
};
function icono(t, color, noche) {
  const c = document.createElement('canvas'), k = 2, S = 24 * k; c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = color; g.strokeStyle = noche ? 'rgba(10,24,32,.95)' : '#fffdf6'; g.lineWidth = 1.6 * k; g.beginPath(); g.arc(S / 2, S / 2, 10.2 * k, 0, 7); g.fill(); g.stroke();
  const q = 15 / 24 * k, o = (24 - 15) / 2 * k, X = v => +v * q + o; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 2.2 * q; g.lineCap = g.lineJoin = 'round'; g.beginPath(); let relleno = false; const cierra = () => { relleno ? g.fill() : g.stroke(); g.beginPath(); };
  for (const [, op, r] of DIBUJO[t].matchAll(/([MLZOF])([^MLZOF]*)/g)) { const v = r.trim().split(/ +/); if (op === 'M') { cierra(); relleno = false; g.moveTo(X(v[0]), X(v[1])); } else if (op === 'L') g.lineTo(X(v[0]), X(v[1])); else if (op === 'Z') g.closePath(); else if (op === 'F') { cierra(); relleno = true; } else { if (!relleno) cierra(); g.moveTo(X(v[0]) + v[2] * q, X(v[1])); g.arc(X(v[0]), X(v[1]), v[2] * q, 0, 7); } } cierra();
  return g.getImageData(0, 0, S, S);
}
export const mesDe = m => { const ms = raw('monthsDot') ?? ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.']; return t('common.monthYearFmt', { month: ms[m % 100 - 1] ?? '', year: m / 100 | 0 }); };
const CAPAS = ['sitio-chico', 'sitio-grande'], BASE = ['nombre-lugar', 'nombre-parque'], T = ['Atlas Texto'], TB = ['Atlas Negrita'];

export class Nombres {
  constructor({ mapa, monumentos, estado }) { this.mapa = mapa; this.mon = monumentos; this.estado = estado; this.l = []; this.col = []; this.si = true; this.fuera = new Set(); this.manejo = false; this.capa = 'ciudad'; this.oscuro = null; this.pide = null; try { const g = JSON.parse(localStorage.getItem('tampico3d.nombres')); if (g) { this.si = g.si !== false; this.fuera = new Set(g.fuera); } } catch { /* sin almacenamiento */ } }
  cargar() { return this.pide ??= this.traer(); }
  async traer() {
    const [d, lug] = await Promise.all([json('comercios.json'), json('lugares.json', [])]), m = this.mapa; if (!d) return []; this.datos = d; this.col = lug.filter(x => x[1] === 'colonia');
    this.l = d.lugares.map(([n, t, r, lon, lat, h, f, mes, dir], i) => ({ i, n, tipo: d.tipos[t][0], t: d.tipos[t][1], g: d.tipos[t][2], r, lon, lat, h, f: d.fuentes[f], rev: f === 0, mes, dir: dir || '' }));
    const F = p => ({ type: 'Feature', properties: { i: p.i, n: p.n, t: p.tipo, g: p.g, r: p.r, h: p.h }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } });
    this.iconos(); m.addSource('sitios', { type: 'geojson', data: { type: 'FeatureCollection', features: this.l.filter(s => !this.mon.l.some(e => e.nombre === s.n)).map(F) }, maxzoom: 17, buffer: 32, tolerance: 0 }); m.addSource('sitios-manejo', { type: 'geojson', data: vacio }); m.addSource('estorbos', { type: 'geojson', data: vacio });
    // El letrero va sobre la azotea del edificio en que está el lugar; la altura de los rótulos de monumentos aparta los nombres vecinos
    const texto = { 'text-font': T, 'text-variable-anchor-offset': ['left', [.95, 0], 'right', [-.95, 0], 'top', [0, .85], 'bottom', [0, -.85]], 'text-justify': 'auto', 'text-max-width': 8.5, 'text-line-height': 1.1, 'text-padding': 5, 'icon-padding': 4, 'text-field': ['get', 'n'] };
    const altura = ['interpolate', ['linear'], ['zoom'], 14, 0, 15.5, ['+', ['get', 'h'], 1.5]], pinta = { 'text-halo-width': 1.7, 'text-halo-blur': .3 };
    const pon = (id, o, antes) => m.addLayer({ id, type: 'symbol', ...o, layout: { ...texto, ...o.layout }, paint: { ...pinta } }, m.getLayer(antes) ? antes : 'rotulos3d');
    pon('sitio-chico', { source: 'sitios', minzoom: 15, layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 15, 11, 18, 12.5], 'icon-image': ['concat', 'sitio-', ['get', 't']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 15, .72, 18, .86], 'symbol-sort-key': ['get', 'r'], 'symbol-height-offset': altura } }, 'nombre-lugar');
    pon('sitio-grande', { source: 'sitios', minzoom: 11.5, layout: { 'text-font': TB, 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 11.5, 17, 13.5], 'icon-image': ['concat', 'sitio-', ['get', 't']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 12, .8, 17, 1], 'symbol-sort-key': ['get', 'r'], 'symbol-height-offset': altura } }, 'nombre-agua');
    pon('sitio-manejo', { source: 'sitios-manejo', layout: { visibility: 'none', 'text-font': TB, 'text-size': 25, 'icon-image': ['concat', 'sitio-', ['get', 't']], 'icon-size': 1.150, 'symbol-sort-key': ['get', 'r'], 'symbol-height-offset': ['+', ['get', 'h'], 1.5], 'text-field': ['format', ['get', 'n'], {}, '\n', {}, ['get', 'm'], { 'font-scale': .78 }] } }, 'marca');
    m.addLayer({ id: 'estorbo-rotulos', type: 'symbol', source: 'estorbos', layout: { 'icon-image': ['get', 'k'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-padding': 2, 'symbol-height-anchor': 'absolute', 'symbol-height-offset': ['get', 'h'] }, paint: { 'icon-opacity': 0 } }, 'rotulos3d');
    let t = 0; const lento = () => { const a = performance.now(); if (a - t > 350) { t = a; this.estorbar(); } }; m.on('render', lento); m.on('moveend', () => { t = 0; }); this.estorbar(); this.poner(); this.noche(this.oscuro ?? false); return this.l;
  }
  iconos() { for (const [t, , g] of this.datos.tipos) for (const n of [0, 1]) { const id = 'sitio-' + t + (n ? '-n' : ''); if (!this.mapa.hasImage(id)) this.mapa.addImage(id, icono(t, COLOR[t] ?? GRUPOS[g][1], n), { pixelRatio: 2 }); } }
  /** Huecos invisibles donde van los rótulos de los monumentos, para que ningún nombre quede debajo */
  estorbar() {
    const f = []; for (const e of this.mon.l) { if (!e.rotulo?.visible) continue; const w = Math.ceil(e.w / 10) * 10, k = 'hueco-' + w; if (!this.mapa.hasImage(k)) this.mapa.addImage(k, { width: w, height: 30, data: new Uint8Array(w * 120) }); f.push({ type: 'Feature', properties: { k, h: Math.round(e.punta + Math.min(40, Math.max(5, (e.d ?? 0) * .018))) }, geometry: { type: 'Point', coordinates: e.centro } }); }
    const c = f.map(x => x.properties.k + x.properties.h + x.geometry.coordinates[0]).join(); if (c === this.hueco) return; this.hueco = c; this.mapa.getSource('estorbos')?.setData({ type: 'FeatureCollection', features: f });
  }
  noche(n) {
    this.oscuro = n; const m = this.mapa; for (const id of [...CAPAS, 'sitio-manejo']) { if (!m.getLayer(id)) continue; const tono = ['match', ['get', 'g'], ...Object.entries(n ? { comer: '#ffd2b0', compras: '#c4e4f4', salud: '#ffc9cd', escuelas: '#ddd3ff', gasolina: '#dfe6ea', bancos: '#c3ecd6', hoteles: '#f3cdea', mas: '#d6edc3' } : { comer: '#7d3813', compras: '#164f69', salud: '#8b2433', escuelas: '#493a78', gasolina: '#34414a', bancos: '#1d543c', hoteles: '#67325d', mas: '#35591f' }).flat(), n ? '#eef4f3' : '#2a3f46'];
      m.setPaintProperty(id, 'text-color', tono); m.setPaintProperty(id, 'text-halo-color', n ? 'rgba(8,22,30,.92)' : 'rgba(255,253,247,.95)'); m.setLayoutProperty(id, 'icon-image', ['concat', 'sitio-', ['get', 't'], n ? '-n' : '']); }
  }
  /** Qué se ve: interruptor, categorías, capa temática y modo manejo */
  poner() {
    const m = this.mapa; if (!this.l.length || !m.getLayer('sitio-grande')) return; const ver = this.si && !this.manejo && this.capa !== 'servicios', v = b => b ? 'visible' : 'none', G = ['!', ['in', ['get', 'g'], ['literal', [...this.fuera]]]];
    m.setFilter('sitio-grande', ['all', ['<=', ['get', 'r'], ['step', ['zoom'], 0, 13, 1, 14, 2]], G]); m.setFilter('sitio-chico', ['all', ['>', ['get', 'r'], 2], ['<=', ['get', 'r'], ['step', ['zoom'], 3, 16, 4, 17, 5]], G]);
    for (const id of CAPAS) m.setLayoutProperty(id, 'visibility', v(ver)); m.setLayoutProperty('sitio-manejo', 'visibility', v(this.si && this.manejo)); for (const id of BASE) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', v(!this.si)); if (m.getLayer('nombre-colonia')) m.setLayoutProperty('nombre-colonia', 'visibility', v(!this.manejo));
    try { localStorage.setItem('tampico3d.nombres', JSON.stringify({ si: this.si, fuera: [...this.fuera] })); } catch { /* */ }
  }
  alternar(si) { this.si = si; this.poner(); }
  grupo(g) { this.fuera.has(g) ? this.fuera.delete(g) : this.fuera.add(g); this.poner(); return !this.fuera.has(g); }
  /** Lugar bajo un punto de la pantalla */
  tocar(p) { const c = CAPAS.filter(id => this.mapa.getLayer(id)); if (!c.length || !this.si) return null; const f = this.mapa.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], { layers: c }).sort((a, b) => a.properties.r - b.properties.r)[0]; return f ? this.l[f.properties.i] : null; }
  /** Colonia más cercana; en los datos abiertos las colonias son puntos, no límites */
  colonia(lon, lat, max = 650) { let m = null, q = max; for (const c of this.col) { const d = Math.hypot((c[2] - lon) * KX, (c[3] - lat) * KY); if (d < q) { q = d; m = c[0]; } } return m; }
  // ---------- al manejar: hasta seis nombres, los útiles que quedan adelante
  conducir(si) { this.manejo = si; this.ult = null; if (this.mapa.getSource('sitios-manejo')) { this.poner(); if (!si) this.mapa.getSource('sitios-manejo').setData(vacio); } }
  seguir(lon, lat, rumbo) {
    if (!this.si || !this.l.length) return; const u = this.ult, D = (a, b, c, d) => Math.hypot((a - c) * KX, (b - d) * KY); if (u && D(u.lon, u.lat, lon, lat) < 22 && Math.cos(u.rumbo - rumbo) > .94) return; this.ult = { lon, lat, rumbo };
    const s = Math.sin(rumbo), c = Math.cos(rumbo), v = []; for (const p of this.l) { const x = (p.lon - lon) * KX, y = (p.lat - lat) * KY; if (Math.abs(x) > 900 || Math.abs(y) > 900 || this.fuera.has(p.g)) continue; const d = Math.hypot(x, y), a = (x * s + y * c) / (d || 1), max = p.r < 2 ? 850 : p.r < 4 ? 420 : 210; if (d > max || d < 12 || a < .76) continue; v.push([p.r * 75 + d * .9 + (1 - a) * 160, d, x / d, y / d, p]); }
    v.sort((a, b) => a[0] - b[0]); const q = []; for (const o of v) { if (q.length >= 6) break; if (q.some(z => z[4].n === o[4].n || z[2] * o[2] + z[3] * o[3] > .993)) continue; q.push(o); }
    const k = q.map(o => o[4].i + ':' + this.metros(o[1])).join(); if (k === this.visto) return; this.visto = k; this.mapa.getSource('sitios-manejo').setData({ type: 'FeatureCollection', features: q.map(([, d, , , p]) => ({ type: 'Feature', properties: { i: p.i, n: p.n, t: p.tipo, g: p.g, r: p.r, h: Math.min(p.h, 14), m: this.metros(d) }, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } })) });
  }
  metros(d) { return `${d < 100 ? Math.max(10, Math.round(d / 10) * 10) : Math.round(d / 50) * 50} m`; }
}
