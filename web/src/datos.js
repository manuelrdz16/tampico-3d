// Acceso a los archivos del atlas. Todo es del mismo sitio; ninguna petición sale a otro servidor.
import { addProtocol } from 'maplibre-gl';
import { PMTiles } from 'pmtiles';

const BASE = new URL('./', document.baseURI).href;
const PRESENTES = new Set(__DATOS__);
/** Ruta pública de cualquier archivo, con el cambio de extensión de window.ATLAS_EXT si hace falta. */
export function urlPublica(ruta) {
  const m = globalThis.ATLAS_EXT ?? {};
  if (m[ruta]) return BASE + m[ruta];
  const p = ruta.lastIndexOf('.'), ext = ruta.slice(p + 1);
  return BASE + (m[ext] ? ruta.slice(0, p + 1) + m[ext] : ruta);
}
export const urlDato = nombre => urlPublica('datos/' + nombre);
export const hay = nombre => PRESENTES.has(nombre);

/** Fuente de PMTiles: pide trozos con Range y, si el servidor contesta con el archivo entero (200), lo guarda y corta de ahí. */
export class FuenteSitio {
  constructor(url) { this.url = url; this.entero = null; this.primera = null; }
  getKey() { return this.url; }
  async pedir(a, n, signal) {
    const r = await fetch(this.url, { headers: { Range: `bytes=${a}-${a + n - 1}` }, signal });
    if (r.status === 206) return { data: await r.arrayBuffer() };
    if (!r.ok) throw new Error(`${this.url}: HTTP ${r.status}`);
    const b = await r.arrayBuffer();
    if (b.byteLength > n || a === 0) { this.entero = b; return this.cortar(a, n); }
    return { data: b };
  }
  cortar(a, n) { return { data: this.entero.slice(a, Math.min(a + n, this.entero.byteLength)) }; }
  async getBytes(a, n, signal) {
    if (this.entero) return this.cortar(a, n);
    // La primera petición decide si hay Range; las demás la esperan para no bajar el archivo entero varias veces.
    if (!this.primera) { this.primera = this.pedir(a, n); this.primera.catch(() => { this.primera = null; }); return this.primera; }
    await this.primera; if (this.entero) return this.cortar(a, n);
    return this.pedir(a, n, signal);
  }
}
const abiertos = new Map();
/** nombre sin extensión: 'base', 'edificios'... */
export function archivo(nombre) { if (!abiertos.has(nombre)) abiertos.set(nombre, new PMTiles(new FuenteSitio(urlDato(nombre + '.pmtiles')))); return abiertos.get(nombre); }
const recientes = new Map(); // el mapa y el agua piden las mismas teselas de base: se bajan una vez
export async function tesela(nombre, z, x, y, signal) {
  if (!hay(nombre + '.pmtiles')) return null;
  if (nombre === 'base') { const k = `${z}/${x}/${y}`; let p = recientes.get(k); if (!p) { p = archivo(nombre).getZxy(z, x, y).then(r => r?.data ?? null); p.catch(() => recientes.delete(k)); recientes.set(k, p); if (recientes.size > 48) recientes.delete(recientes.keys().next().value); } const d = await p; return d ? d.slice(0) : null; }
  const r = await archivo(nombre).getZxy(z, x, y, signal); return r?.data ?? null; }
export async function json(nombre, siFalta = null) { if (!hay(nombre)) return siFalta; try { const r = await fetch(urlDato(nombre)); return r.ok ? await r.json() : siFalta; } catch { return siFalta; } }

// Tesela vacía de 1 px, para los huecos de una imagen
const VACIA = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
let planaMar = null;
async function mar() { // relieve de -2 m en codificación terrarium: 32766 = 127*256 + 254
  if (!planaMar) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = 'rgb(127,254,0)'; g.fillRect(0, 0, 256, 256); planaMar = new Promise(s => c.toBlob(b => s(b.arrayBuffer()), 'image/png')); }
  return (await planaMar).slice(0);
}
export function registrarProtocolo() {
  addProtocol('atlas', async ({ url }, control) => {
    const [, nombre, z, x, y] = /^atlas:\/\/([\w-]+)\/(\d+)\/(\d+)\/(\d+)/.exec(url), d = await tesela(nombre, +z, +x, +y, control?.signal);
    if (d) return { data: d };
    if (nombre === 'relieve') return { data: await mar() };
    return { data: nombre === 'base' || nombre === 'edificios' || nombre === 'celdas' ? new ArrayBuffer(0) : VACIA.slice().buffer };
  });
}
export const plantilla = nombre => `atlas://${nombre}/{z}/{x}/{y}`;
