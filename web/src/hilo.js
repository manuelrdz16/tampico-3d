// Puente con el obrero: promesas numeradas.
let w, n = 0; const espera = new Map();
export function pedir(m, transferir = []) {
  if (!w) { w = new Worker(new URL('./obrero.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { const f = espera.get(data.n); espera.delete(data.n); if (data.r?.error) f?.[1](new Error(data.r.error)); else f?.[0](data.r); }; w.onerror = e => console.error('obrero', e.message); }
  return new Promise((s, f) => { espera.set(++n, [s, f]); w.postMessage({ ...m, n }, transferir); });
}
export const avisar = m => w?.postMessage(m);
