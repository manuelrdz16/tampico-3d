// Arranque de cada Worker del arnés: monta un DedicatedWorkerGlobalScope mínimo y carga el script pedido.
import { parentPort, workerData } from 'node:worker_threads';
import vm from 'node:vm';
import { crearFetch, crearClaseWorker, instalarGanchos, virtuales, rutaLocal, enviar, recibir, ImageData, ImageBitmap, OffscreenCanvas, createImageBitmap, fs } from './comun.mjs';
const { cfg, url, blob, tipo, nombre, control } = workerData, g = globalThis;
const mandar = m => control.postMessage(m), texto = a => a.map(x => x instanceof Error ? x.stack : typeof x === 'object' ? (() => { try { return JSON.stringify(x); } catch { return String(x); } })() : String(x)).join(' ');
for (const n of ['error', 'warn', 'log', 'info', 'debug']) console[n] = (...a) => mandar({ consola: n, texto: `[worker] ${texto(a)}` });
control.unref();
const base = () => url.startsWith('http') ? url : cfg.origen + cfg.base, reg = { recibir: mandar, error: (d, e) => mandar({ error: d, texto: e?.stack ?? String(e) }) };
const def = (k, value) => Object.defineProperty(g, k, { value, writable: true, configurable: true });
class WorkerGlobalScope { static [Symbol.hasInstance](o) { return o === g; } }
for (const [k, v] of Object.entries({ self: g, name: nombre, WorkerGlobalScope, DedicatedWorkerGlobalScope: WorkerGlobalScope, ImageData, ImageBitmap, OffscreenCanvas, createImageBitmap, isSecureContext: true, origin: cfg.origen, ...crearFetch(cfg, base, p => mandar({ peticion: p })), Worker: crearClaseWorker(cfg, base, reg) })) def(k, v);
const u = new URL(base()); def('location', { href: url, origin: u.origin, protocol: u.protocol, host: u.host, hostname: u.hostname, port: u.port, pathname: u.pathname, search: u.search, hash: u.hash, toString() { return url; } });
const oy = { message: new Set(), error: new Set(), messageerror: new Set() };
g.onmessage = null; g.onerror = null;
def('postMessage', (m, t) => enviar(parentPort, m, t)); def('close', () => process.exit(0));
def('addEventListener', (t, f, o) => { if (o?.once) { const h = f; f = e => { oy[t]?.delete(f); h(e); }; } oy[t]?.add(f); }); def('removeEventListener', (t, f) => oy[t]?.delete(f));
def('requestAnimationFrame', f => setTimeout(() => f(performance.now()), 16)); def('cancelAnimationFrame', clearTimeout);
const leer = r => { const f = rutaLocal(cfg, new URL(r, base()).href); if (!f) throw new DOMException(`importScripts: no existe ${r}`, 'NetworkError'); return fs.readFileSync(f, 'utf8'); };
def('importScripts', (...rs) => { for (const r of rs) vm.runInThisContext(leer(r), { filename: String(r) }); });
process.on('unhandledRejection', e => reg.error('promesa rechazada en worker', e));
instalarGanchos(cfg);
let codigo = blob ? await blob.text() : null;
if (tipo === 'module') { let destino = url; if (codigo != null) { destino = `${cfg.origen}/__blob__/worker.js`; virtuales.set(destino, codigo); } await import(destino); }
else vm.runInThisContext(codigo ?? (url.startsWith('data:') ? await (await fetch(url)).text() : leer(url)), { filename: url });
// Como en el navegador, los mensajes en cola se entregan cuando el script ya corrió
parentPort.on('message', m => { const ev = { type: 'message', data: recibir(m), target: g, currentTarget: g, origin: '', ports: [] }; for (const f of [g.onmessage, ...oy.message]) { if (!f) continue; typeof f === 'function' ? f.call(g, ev) : f.handleEvent(ev); } });
