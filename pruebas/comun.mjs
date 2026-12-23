// Piezas compartidas por el hilo principal y los Workers del arnés: servidor de archivos por fetch,
// lienzos 2D (Skia) y WebGL2 (ANGLE/SwiftShader), ImageBitmap/ImageData, ganchos de módulos y clonado.
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks, createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { markAsUncloneable, isMainThread } from 'node:worker_threads';
import * as skia from '@napi-rs/canvas';
// El módulo nativo de headless-gl solo se puede cargar en un hilo: en los Workers getContext('webgl2') devuelve null
const createGL = isMainThread ? (await import('gl')).default : null;

const fetchNativo = globalThis.fetch, RequestNativo = globalThis.Request, EventTarget = globalThis.EventTarget, EventoNativo = globalThis.Event;
const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', geojson: 'application/geo+json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', glb: 'model/gltf-binary', gltf: 'model/gltf+json', wasm: 'application/wasm', pbf: 'application/x-protobuf', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', txt: 'text/plain' };

// ---------------------------------------------------------------- archivos
/** cfg = { origen, raices:[...], base:'/', red:false } */
export function rutaLocal(cfg, url) {
  const u = new URL(url); let p = decodeURIComponent(u.pathname);
  if (p.startsWith('/@fs/')) { const f = p.slice(4); return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null; }
  if (cfg.base !== '/' && p.startsWith(cfg.base)) p = '/' + p.slice(cfg.base.length); else if (cfg.base !== '/') return null;
  if (p.endsWith('/')) p += 'index.html';
  for (const r of cfg.raices) { const f = path.join(r, p); if (f.startsWith(r) && fs.existsSync(f) && fs.statSync(f).isFile()) return f; }
  return null;
}

export function crearFetch(cfg, base, registrar) {
  // Proxy y no subclase: MapLibre comprueba Object.hasOwn(Request.prototype, 'signal')
  const Request = new Proxy(RequestNativo, { construct: (T, [i, o]) => new T(typeof i === 'string' || i instanceof URL ? new URL(i, base()) : i, o) });
  async function fetch(entrada, init = {}) {
    const req = entrada instanceof RequestNativo ? entrada : null, url = new URL(req ? req.url : String(entrada), base()), señal = init?.signal ?? req?.signal;
    if (url.protocol === 'data:' || url.protocol === 'blob:') return fetchNativo(req ?? url, init);
    señal?.throwIfAborted();
    if (url.origin !== cfg.origen) {
      registrar({ tipo: 'externa', url: url.href, permitida: !!cfg.red });
      if (cfg.red) return fetchNativo(entrada, init);
      throw new TypeError(`Failed to fetch (el arnés no deja salir a la red: ${url.href})`);
    }
    const h = new Headers(init?.headers ?? req?.headers), rango = h.get('range'), metodo = (init?.method ?? req?.method ?? 'GET').toUpperCase(), f = rutaLocal(cfg, url);
    let r;
    if (!f) r = new Response(metodo === 'HEAD' ? null : 'Not Found', { status: 404, statusText: 'Not Found', headers: { 'content-type': 'text/plain' } });
    else {
      const st = await fs.promises.stat(f), cab = { 'content-type': MIME[path.extname(f).slice(1).toLowerCase()] ?? 'application/octet-stream', 'accept-ranges': 'bytes', etag: `"${st.size.toString(16)}-${Math.round(st.mtimeMs).toString(16)}"`, 'last-modified': st.mtime.toUTCString() };
      const m = rango && /^bytes=(\d*)-(\d*)$/.exec(rango);
      let a = 0, b = st.size - 1, estado = 200;
      if (m && (m[1] || m[2])) {
        if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(+m[2], b); } else a = Math.max(0, st.size - +m[2]);
        estado = a > b ? 416 : 206; cab['content-range'] = estado === 206 ? `bytes ${a}-${b}/${st.size}` : `bytes */${st.size}`;
      }
      if (estado === 416) r = new Response(null, { status: 416, headers: cab });
      else {
        const n = b - a + 1; cab['content-length'] = String(n); let cuerpo = null;
        if (metodo !== 'HEAD') { cuerpo = Buffer.allocUnsafeSlow(n); const fd = await fs.promises.open(f); try { let l = 0; while (l < n) { const { bytesRead } = await fd.read(cuerpo, l, n - l, a + l); if (!bytesRead) break; l += bytesRead; } } finally { await fd.close(); } }
        r = new Response(cuerpo, { status: estado, statusText: estado === 206 ? 'Partial Content' : 'OK', headers: cab });
      }
    }
    señal?.throwIfAborted();
    registrar({ tipo: 'local', url: url.href, estado: r.status, rango: rango ?? undefined });
    Object.defineProperty(r, 'url', { value: url.href }); return r;
  }
  /** XMLHttpRequest mínimo sobre el mismo fetch (solo asíncrono) */
  class XMLHttpRequest extends EventTarget {
    readyState = 0; status = 0; statusText = ''; response = null; responseType = ''; responseURL = ''; timeout = 0; withCredentials = false; upload = new EventTarget(); #c = new AbortController(); #h = {}; #r = null;
    open(m, u) { this.m = m; this.u = u; this.#paso(1); } setRequestHeader(k, v) { this.#h[k] = v; } overrideMimeType() { }
    getResponseHeader(k) { return this.#r?.headers.get(k) ?? null; } getAllResponseHeaders() { return [...this.#r?.headers ?? []].map(([k, v]) => `${k}: ${v}\r\n`).join(''); }
    get responseText() { return typeof this.response === 'string' ? this.response : ''; }
    #paso(n) { this.readyState = n; this.#avisa('readystatechange'); } #avisa(t) { try { this['on' + t]?.call(this, { type: t, target: this, currentTarget: this, loaded: 0, total: 0 }); } finally { try { this.dispatchEvent(new EventoNativo(t)); } catch { /* */ } } }
    abort() { this.#c.abort(); }
    async send(body) {
      try { const r = this.#r = await fetch(this.u, { method: this.m, headers: this.#h, body, signal: this.#c.signal }); this.status = r.status; this.statusText = r.statusText; this.responseURL = r.url; const t = this.responseType; this.response = t === 'arraybuffer' ? await r.arrayBuffer() : t === 'blob' ? await r.blob() : t === 'json' ? await r.json().catch(() => null) : await r.text(); }
      catch (e) { this.#paso(4); this.#avisa(e.name === 'AbortError' ? 'abort' : 'error'); this.#avisa('loadend'); return; }
      this.#paso(4); this.#avisa('load'); this.#avisa('loadend');
    }
  }
  return { fetch, Request, XMLHttpRequest };
}

// ---------------------------------------------------------------- módulos servidos como http://…
export const virtuales = new Map();   // url -> código (scripts en línea y blobs)
export function instalarGanchos(cfg) {
  const desdeRaiz = pathToFileURL(path.join(cfg.raices[0], '__arnes__.js')).href, partir = s => { const i = s.search(/[?#]/); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i)]; };
  registerHooks({
    resolve(esp, ctx, sig) {
      const padre = ctx.parentURL ?? '', delOrigen = padre.startsWith(cfg.origen) || padre.startsWith('data:') || padre.startsWith('blob:');
      if (esp.startsWith(cfg.origen)) return { url: esp, shortCircuit: true };
      if (!delOrigen) return sig(esp, ctx);
      if (/^\.{0,2}\//.test(esp)) return { url: new URL(esp, padre).href, shortCircuit: true };
      if (/^(node|data|file|blob):/.test(esp)) return sig(esp, ctx);
      const mapa = cfg.importmap?.imports ?? {};
      if (mapa[esp]) return { url: new URL(mapa[esp], cfg.origen + cfg.base).href, shortCircuit: true };
      for (const k of Object.keys(mapa).filter(k => k.endsWith('/') && esp.startsWith(k))) return { url: new URL(mapa[k] + esp.slice(k.length), cfg.origen + cfg.base).href, shortCircuit: true };
      const [limpio, cola] = partir(esp), r = sig(limpio, { ...ctx, parentURL: desdeRaiz });
      // MapLibre (y todo lo que se pida con ?url, ?raw o .css) se sirve por http para que su import.meta.url sirva para hallar el worker
      if (r.url.startsWith('file:') && (cola || limpio.endsWith('.css') || r.url.includes('/node_modules/maplibre-gl/'))) return { url: `${cfg.origen}/@fs${new URL(r.url).pathname}${cola}`, shortCircuit: true };
      return r;
    },
    load(url, ctx, sig) {
      if (!url.startsWith(cfg.origen)) return sig(url, ctx);
      const js = source => ({ format: 'module', source, shortCircuit: true });
      if (virtuales.has(url)) return js(virtuales.get(url));
      const f = rutaLocal(cfg, url), [sin, cola] = partir(url);
      if (!f) throw new Error(`Módulo no encontrado: ${url}`);
      if (/[?&]url\b/.test(cola)) return js(`export default ${JSON.stringify(new URL(sin).pathname)}`);
      const texto = fs.readFileSync(f, 'utf8');
      if (/[?&]raw\b/.test(cola)) return js(`export default ${JSON.stringify(texto)}`);
      if (/[?&]worker\b/.test(cola)) return js(`export default class extends Worker { constructor(o) { super(${JSON.stringify(sin)}, { type: 'module', ...o }); } }`);
      if (f.endsWith('.css')) return js(`const s = document.createElement('style'); s.textContent = ${JSON.stringify(texto)}; document.head.append(s); export default s.textContent;`);
      if (/\.(geo)?json$/.test(f)) return js(`export default ${texto}`);
      if (/\.(png|jpe?g|webp|svg|glb|woff2?|ttf|otf|pmtiles)$/.test(f)) return js(`export default ${JSON.stringify(new URL(sin).pathname)}`);
      return js(f.includes('/node_modules/') ? texto : texto.replaceAll('import.meta.env', `({BASE_URL:${JSON.stringify(cfg.base)},DEV:false,PROD:true,SSR:false,MODE:"production"})`));
    },
  });
}

// ---------------------------------------------------------------- imágenes y lienzos
const S = Symbol('arnes');            // estado interno: { tipo:'2d'|'gl'|null, cv, ctx, w, h }
export const ImageData = class ImageData extends skia.ImageData { constructor(...a) { super(...a); markAsUncloneable(this); } };
// Los búferes que entrega Skia no se pueden transferir entre hilos: se copian a uno normal
const bautizar = d => new ImageData(new Uint8ClampedArray(d.data), d.width, d.height);

export class ImageBitmap {
  constructor(cv, premultiplicada = true) { this[S] = { tipo: '2d', cv, premultiplicada }; markAsUncloneable(this); }
  get width() { return this[S].cv?.width ?? 0; } get height() { return this[S].cv?.height ?? 0; }
  close() { this[S].cv = null; }
}

/** Fuente de drawImage/createPattern -> objeto de Skia */
function aSkia(o) {
  const e = o?.[S]; if (!e) return o;
  if (e.imagen) return e.imagen;
  if (e.tipo === 'gl') { const { width, height, data } = leerGL(e.gl); const c = skia.createCanvas(width, height); c.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0); return c; }
  return e.cv ??= skia.createCanvas(Math.max(1, e.w), Math.max(1, e.h));
}
/** Fuente de texImage2D -> { width, height, data } RGBA sin premultiplicar */
function aPixeles(o) {
  const e = o[S]; if (e.tipo === 'gl') return e.cv;
  const f = aSkia(o), w = e.imagen ? o.naturalWidth : f.width, h = e.imagen ? o.naturalHeight : f.height;
  let ctx = e.imagen ? null : e.ctxCrudo ?? f.getContext('2d');
  if (!ctx) { ctx = skia.createCanvas(w, h).getContext('2d'); ctx.drawImage(f, 0, 0, w, h); }
  return { width: w, height: h, data: new Uint8ClampedArray(ctx.getImageData(0, 0, w, h).data.buffer) };
}
/** Píxeles del búfer de dibujo, con la fila de arriba primero */
export function leerGL(gl) {
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, crudo = new Uint8Array(w * h * 4), data = new Uint8ClampedArray(w * h * 4);
  const rf = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pb = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING), guard = [gl.PACK_ALIGNMENT, gl.PACK_ROW_LENGTH, gl.PACK_SKIP_ROWS, gl.PACK_SKIP_PIXELS].map(p => [p, gl.getParameter(p)]);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); for (const [p] of guard) gl.pixelStorei(p, p === gl.PACK_ALIGNMENT ? 4 : 0);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, crudo);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pb); for (const [p, v] of guard) gl.pixelStorei(p, v);
  for (let y = 0; y < h; y++) data.set(crudo.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  return { width: w, height: h, data };
}

function envolver2D(ctx, dueño) {
  const di = ctx.drawImage, cp = ctx.createPattern, gi = ctx.getImageData, ci = ctx.createImageData;
  const def = (k, value) => Object.defineProperty(ctx, k, { value, configurable: true, writable: true });
  def('drawImage', (o, ...a) => { if (o?.[S] && !(o.width > 0 && o.height > 0)) return; return di.call(ctx, aSkia(o), ...a); });
  def('createPattern', (o, r) => cp.call(ctx, aSkia(o), r));
  def('getImageData', (...a) => bautizar(gi.apply(ctx, a)));
  def('createImageData', (...a) => bautizar(typeof a[0] === 'object' ? ci.call(ctx, a[0].width, a[0].height) : ci.apply(ctx, a)));
  Object.defineProperty(ctx, 'canvas', { value: dueño, configurable: true });
  return ctx;
}

function envolverGL(gl, dueño) {
  for (const k of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) {
    const orig = gl[k];
    Object.defineProperty(gl, k, { configurable: true, writable: true, value: (...a) => {
      const i = a.length - 1, o = a[i], e = o && typeof o === 'object' ? o[S] : undefined;
      if (!e) return orig.apply(gl, a);
      if (e.imagen && !o.naturalWidth) throw new Error(`${k}: la imagen aún no carga (${o.src})`);
      a[i] = aPixeles(o);
      if (!(o instanceof ImageBitmap)) return orig.apply(gl, a);
      // Según la especificación, FLIP_Y y PREMULTIPLY no se aplican a ImageBitmap: cuentan las opciones de createImageBitmap
      const F = gl.UNPACK_FLIP_Y_WEBGL, P = gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, f = gl.getParameter(F), p = gl.getParameter(P);
      gl.pixelStorei(F, false); gl.pixelStorei(P, e.premultiplicada);
      try { return orig.apply(gl, a); } finally { gl.pixelStorei(F, f); gl.pixelStorei(P, p); }
    } });
  }
  try { Object.defineProperty(gl, 'canvas', { value: dueño, configurable: true }); } catch { /* queda el lienzo interno */ }
  return gl;
}

export function iniciarLienzo(o, w, h) { o[S] = { tipo: null, w, h }; }
export const estadoLienzo = o => o[S];
export function ponerImagen(o, imagen) { o[S] = { tipo: 'img', imagen }; }
export function redimensionar(o, eje, v) {
  const e = o[S]; v = Math.max(0, Math.trunc(+v) || 0); e[eje] = v; if (!e.cv) return;
  if (e.tipo === 'gl') e.cv[eje === 'w' ? 'width' : 'height'] = v; else e.cv[eje === 'w' ? 'width' : 'height'] = Math.max(1, v);
}
export function pedirContexto(o, tipo, attrs) {
  const e = o[S];
  if (tipo === '2d') {
    if (e.tipo === 'gl') return null; if (e.ctx) return e.ctx;
    e.tipo = '2d'; e.cv ??= skia.createCanvas(Math.max(1, e.w), Math.max(1, e.h)); e.ctxCrudo = e.cv.getContext('2d'); return e.ctx = envolver2D(e.ctxCrudo, o);
  }
  if (!['webgl2', 'webgl', 'experimental-webgl'].includes(tipo) || e.tipo === '2d' || !createGL) return null;
  if (e.gl) return (tipo === 'webgl2') === (e.version === 2) ? e.gl : null;
  const cv = createGL.createCanvas(Math.max(1, e.w), Math.max(1, e.h)), gl = cv.getContext(tipo, attrs); if (!gl) return null;
  Object.assign(e, { tipo: 'gl', cv, gl: envolverGL(gl, o), version: tipo === 'webgl2' ? 2 : 1 }); return e.gl;
}
export async function aBlob(o, tipo = 'image/png', q) { const f = aSkia(o), m = { 'image/jpeg': 'jpeg', 'image/webp': 'webp' }[tipo] ?? 'png'; return new Blob([await f.encode(m, q == null ? undefined : Math.round(q * 100))], { type: `image/${m}` }); }
export const aDataURL = (o, tipo = 'image/png', q) => aSkia(o).toDataURL(tipo, q);

export class OffscreenCanvas extends EventTarget {
  constructor(w, h) { super(); iniciarLienzo(this, w, h); markAsUncloneable(this); }
  get width() { return this[S].w; } set width(v) { redimensionar(this, 'w', v); }
  get height() { return this[S].h; } set height(v) { redimensionar(this, 'h', v); }
  getContext(t, a) { return pedirContexto(this, t, a); }
  convertToBlob(o = {}) { return aBlob(this, o.type, o.quality); }
  transferToImageBitmap() { const f = aSkia(this), c = skia.createCanvas(f.width, f.height); c.getContext('2d').drawImage(f, 0, 0); return new ImageBitmap(c); }
}

export async function createImageBitmap(fuente, ...r) {
  const rect = typeof r[0] === 'number' ? r.splice(0, 4) : null, op = r[0] ?? {};
  let f, w, h;
  if (fuente instanceof Blob) { try { f = await skia.loadImage(Buffer.from(await fuente.arrayBuffer())); } catch (e) { throw new DOMException(`The source image could not be decoded. (${e.message})`, 'InvalidStateError'); } w = f.width; h = f.height; }
  else if (fuente instanceof skia.ImageData) { w = fuente.width; h = fuente.height; f = skia.createCanvas(w, h); f.getContext('2d').putImageData(fuente, 0, 0); }
  else if (fuente?.[S]) { f = aSkia(fuente); w = fuente.naturalWidth || fuente.width; h = fuente.naturalHeight || fuente.height; }
  else throw new TypeError('createImageBitmap: fuente no admitida');
  const [sx, sy, sw, sh] = rect ?? [0, 0, w, h], W = op.resizeWidth ?? (op.resizeHeight ? Math.round(sw * op.resizeHeight / sh) : sw), H = op.resizeHeight ?? (op.resizeWidth ? Math.round(sh * op.resizeWidth / sw) : sh);
  const c = skia.createCanvas(Math.abs(W), Math.abs(H)), x = c.getContext('2d');
  if (op.imageOrientation === 'flipY') { x.translate(0, H); x.scale(1, -1); }
  x.drawImage(f, sx, sy, sw, sh, 0, 0, W, H); return new ImageBitmap(c, op.premultiplyAlpha !== 'none');
}

// ---------------------------------------------------------------- mensajes entre hilos
// El camino normal es el structuredClone de Node. Si el mensaje lleva ImageBitmap, ImageData u OffscreenCanvas (no clonables aquí) se envuelve.
const MARCA = '__arnes_envuelto__', nuestro = o => o instanceof ImageBitmap || o instanceof skia.ImageData || o instanceof OffscreenCanvas;
function recorrer(v, fn, visto = new Map()) {
  if (v === null || typeof v !== 'object') return v;
  if (visto.has(v)) return visto.get(v);
  const r = fn(v); if (r !== undefined) { visto.set(v, r); return r; }
  if (Array.isArray(v)) { const n = []; visto.set(v, n); for (const x of v) n.push(recorrer(x, fn, visto)); return n; }
  if (v instanceof Map) { const n = new Map(); visto.set(v, n); for (const [k, x] of v) n.set(recorrer(k, fn, visto), recorrer(x, fn, visto)); return n; }
  const p = Object.getPrototypeOf(v); if (p !== Object.prototype && p !== null) return v;
  const n = {}; visto.set(v, n); for (const k of Object.keys(v)) n[k] = recorrer(v[k], fn, visto); return n;
}
export function enviar(puerto, msg, transfer) {
  transfer = Array.isArray(transfer) ? transfer : transfer?.transfer ?? [];
  const raros = transfer.filter(nuestro), limpio = transfer.filter(t => !nuestro(t));
  if (!raros.length) { try { return puerto.postMessage(msg, limpio); } catch (e) { if (e.name !== 'DataCloneError') throw e; } }
  const extra = [], envuelto = recorrer(msg, o => {
    if (!nuestro(o)) return undefined;
    const px = o instanceof skia.ImageData ? o : aPixeles(o), data = new Uint8ClampedArray(px.data); extra.push(data.buffer);
    return { [MARCA]: o instanceof ImageBitmap ? 'bitmap' : o instanceof OffscreenCanvas ? 'lienzo' : 'datos', w: px.width, h: px.height, data, pre: o[S]?.premultiplicada };
  });
  puerto.postMessage({ [MARCA]: 'sobre', msg: envuelto }, [...limpio, ...extra]); for (const o of raros) if (o instanceof ImageBitmap) o.close();
}
export function recibir(msg) {
  if (msg?.[MARCA] !== 'sobre') return msg;
  return recorrer(msg.msg, o => {
    const t = o[MARCA]; if (!t) return undefined;
    const d = new ImageData(o.data, o.w, o.h); if (t === 'datos') return d;
    if (t === 'lienzo') { const c = new OffscreenCanvas(o.w, o.h); c.getContext('2d').putImageData(d, 0, 0); return c; }
    const c = skia.createCanvas(o.w, o.h); c.getContext('2d').putImageData(d, 0, 0); return new ImageBitmap(c, o.pre);
  });
}

// ---------------------------------------------------------------- Worker sobre worker_threads
import { Worker as Hilo, MessageChannel } from 'node:worker_threads';
import { resolveObjectURL } from 'node:buffer';
export function crearClaseWorker(cfg, base, registro, vivos = new Set()) {
  return class Worker {
    #h; #oy = { message: new Set(), error: new Set(), messageerror: new Set() }; onmessage = null; onerror = null; onmessageerror = null;
    constructor(url, op = {}) {
      url = String(url); const abs = new URL(url, base()).href; let blob;
      if (abs.startsWith('blob:')) { blob = resolveObjectURL(abs); if (!blob) throw new DOMException(`Blob no encontrado: ${abs}`, 'NetworkError'); }
      else if (!abs.startsWith('data:') && new URL(abs).origin !== cfg.origen) throw new DOMException(`Script at '${abs}' cannot be accessed from origin '${cfg.origen}'.`, 'SecurityError');
      const { port1, port2 } = new MessageChannel(); port1.on('message', registro.recibir); port1.unref();
      this.#h = new Hilo(new URL('./trabajador.mjs', import.meta.url), { workerData: { cfg, url: abs, blob, tipo: op.type ?? 'classic', nombre: op.name ?? '', control: port2 }, transferList: [port2] });
      this.#h.on('message', m => this.#emitir('message', { data: recibir(m), origin: '', ports: [] }));
      this.#h.on('error', e => { registro.error(`worker ${abs}`, e); this.#emitir('error', { message: e?.message, error: e, filename: abs, lineno: 0, colno: 0 }); });
      vivos.add(this.#h); this.#h.on('exit', () => vivos.delete(this.#h));
    }
    #emitir(type, x) { const ev = { type, target: this, currentTarget: this, preventDefault() { }, stopPropagation() { }, ...x }; for (const f of [this['on' + type], ...this.#oy[type]]) { if (!f) continue; try { typeof f === 'function' ? f.call(this, ev) : f.handleEvent(ev); } catch (e) { registro.error('oyente de worker', e); } } }
    postMessage(m, t) { enviar(this.#h, m, t); }
    addEventListener(t, f, o) { if (!f || !this.#oy[t]) return; if (o?.once) { const g = f; f = e => { this.removeEventListener(t, f); g.call(this, e); }; } this.#oy[t].add(f); }
    removeEventListener(t, f) { this.#oy[t]?.delete(f); }
    dispatchEvent(e) { this.#emitir(e.type, e); return true; }
    terminate() { this.#h.terminate(); }
  };
}
export { skia, fs, path };
