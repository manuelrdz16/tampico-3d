// Buscador local: sin acentos, por palabras, sobre lugares.json y los monumentos.
import { json } from './datos.js';
export const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const PESO = { monumento: 0, municipio: 1, laguna: 2, playa: 2, plaza: 3, colonia: 3, parque: 4, hospital: 5, escuela: 6, calle: 7 };
let indice = null;
export async function preparar(fichas) {
  if (indice) return indice; const l = await json('lugares.json', []), a = Array.isArray(l) ? l : l.lugares ?? [];
  indice = [...fichas.map(f => [f.nombre, 'monumento', ...f.centro, 17, f.id]), ...a.filter(x => x[1] !== 'monumento')].map(x => { const p = plano(x[0]); return { n: x[0], t: x[1], lon: x[2], lat: x[3], z: x[4] ?? 16, id: x[5], p, w: p.split(' ') }; }); return indice;
}
export function buscar(q, max = 24) {
  const p = plano(q); if (!indice || p.length < 2) return []; const ks = p.split(' '), r = [];
  for (const e of indice) { let s = 0; for (const k of ks) { const i = e.w.findIndex(w => w.startsWith(k)); if (i < 0) { if (e.p.includes(k) && k.length > 2) s += 6; else { s = -1; break; } } else s += i ? 1.5 : 0; } if (s < 0) continue; if (e.p === p) s -= 5; else if (e.p.startsWith(p)) s -= 2; r.push([s + (PESO[e.t] ?? 5) * .35 + e.p.length * .02, e]); }
  return r.sort((a, b) => a[0] - b[0]).slice(0, max).map(x => x[1]);
}
