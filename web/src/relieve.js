// Altura del terreno en memoria: lee las teselas z12 del relieve y contesta en metros sin preguntar al mapa.
import { tesela, hay } from './datos.js';
import { OX, OY, E, rango } from './marco.js';
const Z = 12, N = 256, K = 2 ** Z;
export class Relieve {
  constructor() { this.t = new Map(); this.version = 0; this.oyentes = []; this.listo = hay('relieve.pmtiles') ? this.cargar() : Promise.resolve(); }
  async cargar() {
    const [x0, y0, x1, y1] = rango(Z), cx = OX * K, cy = OY * K, l = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) l.push([x, y, Math.hypot(x + .5 - cx, y + .5 - cy)]);
    l.sort((a, b) => a[2] - b[2]);
    const uno = async ([x, y]) => { try { const d = await tesela('relieve', Z, x, y); if (d) { this.t.set(x * 8192 + y, await this.leer(d)); this.version++; } } catch (e) { console.warn('relieve', x, y, e); } };
    await Promise.all(l.slice(0, 4).map(uno)); for (const f of this.oyentes) f();
    this.resto = (async () => { for (let i = 4; i < l.length; i += 4) await Promise.all(l.slice(i, i + 4).map(uno)); for (const f of this.oyentes) f(); })();
  }
  async leer(d) {
    const b = await createImageBitmap(new Blob([d]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    this.c ??= Object.assign(document.createElement('canvas'), { width: N, height: N }); this.g ??= this.c.getContext('2d', { willReadFrequently: true });
    this.g.clearRect(0, 0, N, N); this.g.drawImage(b, 0, 0, N, N); b.close?.(); const p = this.g.getImageData(0, 0, N, N).data, s = new Int16Array(N * N);
    for (let i = 0; i < s.length; i++) s[i] = Math.max(-32000, Math.min(32000, Math.round((p[i * 4] * 256 + p[i * 4 + 1] + p[i * 4 + 2] / 256 - 32768) * 10)));
    return s;
  }
  /** Altura en metros en el marco local. 0 si aún no hay dato. */
  altura(x, z) {
    const fx = (x * E + OX) * K, fy = (z * E + OY) * K, tx = Math.floor(fx), ty = Math.floor(fy), s = this.t.get(tx * 8192 + ty); if (!s) return 0;
    const px = Math.min(N - 1, Math.max(0, (fx - tx) * N - .5)), py = Math.min(N - 1, Math.max(0, (fy - ty) * N - .5)), ix = Math.min(N - 2, px | 0), iy = Math.min(N - 2, py | 0), u = px - ix, v = py - iy, i = iy * N + ix;
    return ((s[i] * (1 - u) + s[i + 1] * u) * (1 - v) + (s[i + N] * (1 - u) + s[i + N + 1] * u) * v) / 10;
  }
}
