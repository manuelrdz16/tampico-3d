// Buscador local: sin acentos, por palabras, sobre los monumentos, comercios.json (nombres para ubicarse) y lugares.json (colonias, calles, agua).
import { json } from './datos.js';
import { plano } from './texto.js';
export { plano };
const PESO = { monumento: 0, municipio: 1, laguna: 2, playa: 2, plaza: 3, colonia: 1.5, parque: 4, hospital: 5, escuela: 6, calle: 4 }, KX = 103000, KY = 110750;
// Otras maneras de decirles: siglas pegadas, nombres viejos y palabras de todos los días
const OTRAS = [[/^h e b/, 'heb'], [/^galerias altama/, 'altama city center plaza'], [/imss/, 'seguro social'], [/^hospital mac/, 'cemain'], [/^beneficencia/, 'bene hospital'], [/^central de autobuses/, 'central camionera camiones terminal'], [/^terminal etn|^senda/, 'camiones autobuses central'], [/^sam s/, 'sams'], [/^tec madero/, 'tecnologico itcm instituto ciudad madero'], [/^tecnologico de monterrey/, 'tec itesm'], [/^uat/, 'universidad autonoma tamaulipas facultades'], [/^3 arcos/, 'tres'], [/^aeropuerto/, 'avion vuelos'], [/^oxxo gas/, 'gasolinera'], [/^cfe/, 'luz comision federal electricidad'], [/^pasaportes/, 'sre relaciones exteriores'], [/^presidencia|^palacio municipal/, 'ayuntamiento presidencia palacio'], [/^mercado municipal de tampico/, 'mercados hidalgo juarez'], [/^expo/, 'centro convenciones'], [/^tiendas 3b/, '3b tres b'], [/^hs hotsson$/, 'camino real'], [/^the home depot/, 'homedepot'], [/^hospital general carlos/, 'tampico civil']];
// De estos hay uno solo y ya viene en comercios.json
const UNICOS = ['playa miramar', 'aeropuerto', 'instituto tecnologico de ciudad madero', 'centro de investigacion del tecnologico', 'tecnologico de monterrey', 'club campestre'];
let indice = null;
export async function preparar(fichas, sitios) {
  if (indice) return indice; const l = await json('lugares.json', []), a = Array.isArray(l) ? l : l.lugares ?? [], S = await sitios?.cargar().catch(() => []) ?? [];
  const arma = (n, t, lon, lat, z, mas) => { const p = plano(n); return { n, t, lon, lat, z, p, w: p.split(' '), o: '', ...mas }; };
  const L = S.filter(s => !fichas.some(f => f.nombre === s.n)).map(s => { const e = arma(s.n, s.t, s.lon, s.lat, s.r < 3 ? 16.5 : 17.3, { s, r: s.r }); e.o = [plano(s.t), ...OTRAS.filter(([k]) => k.test(e.p)).map(x => x[1])].join(' ').trim().split(' '); return e; });
  const celda = new Map(); for (const e of L) { const k = `${Math.round(e.lon * 200)}/${Math.round(e.lat * 200)}`; (celda.get(k) ?? celda.set(k, []).get(k)).push(e); }
  const CLASE = new Set(['escuela', 'hospital', 'comercio', 'cultura', 'deporte', 'parque', 'plaza', 'playa', 'puerto', 'industria', 'aeropuerto', 'lugar']);
  const ya = x => { if (!CLASE.has(x[1])) return false; const p = plano(x[0]), i = Math.round(x[2] * 200), j = Math.round(x[3] * 200); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const e of celda.get(`${i + u}/${j + v}`) ?? []) { const d = Math.hypot((e.lon - x[2]) * KX, (e.lat - x[3]) * KY); if (d < 60 && e.r < 3 || d < 400 && (e.p === p || e.p.includes(p) || p.includes(e.p))) return true; } return UNICOS.some(u => p.startsWith(u) && L.some(e => e.p.startsWith(u))); };
  indice = [...fichas.map(f => arma(f.nombre, 'monumento', ...f.centro, 17, { id: f.id })), ...L, ...a.filter(x => x[1] !== 'monumento' && !ya(x)).map(x => arma(x[0], x[1], x[2], x[3], x[4] ?? 16))]; return indice;
}
/** centro: [lon, lat] de la vista. Entre sucursales de una misma cadena salen primero las cercanas, seis cuando mucho. */
export function buscar(q, max = 24, centro = null) {
  const p = plano(q); if (!indice || p.length < 2) return []; const ks = p.split(' ').filter(k => !['de', 'la', 'el', 'del', 'los', 'las', 'en', 'col'].includes(k) || p.length < 4), r = []; if (!ks.length) return [];
  for (const e of indice) {
    let s = 0, no = false; for (const k of ks) { const i = e.w.findIndex(w => w.startsWith(k)); if (i >= 0) s += (i ? 1.5 : 0) + (e.w[i] === k ? 0 : .6); else if (k === 'colonia' && e.t === 'colonia') s -= 1; else if (e.o && e.o.some(w => w.startsWith(k))) s += 2; else if (k.length > 3 && e.p.includes(k)) s += 6; else { no = true; break; } } if (no) continue;
    if (e.p === p) s -= 5; else if (e.p.startsWith(p)) s -= 2; const d = centro ? Math.hypot((e.lon - centro[0]) * KX, (e.lat - centro[1]) * KY) / 1000 : 0; e.km = centro ? d : null; r.push([s + (e.s ? .4 + e.r * .55 + Math.min(d, 15) * .06 : (PESO[e.t] ?? 5) * .35) + e.p.length * .02, e]);
  }
  r.sort((a, b) => a[0] - b[0]); const n = new Map(), f = []; for (const [, e] of r) { const c = (n.get(e.p) ?? 0) + 1; n.set(e.p, c); if (c > 6 && e.s) continue; f.push(e); if (f.length >= max) break; } return f;
}
