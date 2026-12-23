// Arnés: corre la app web REAL en Node (DOM de jsdom + WebGL2 de headless-gl + Workers reales) para sacar capturas y cazar errores.
// Una página por proceso (los módulos ESM no se pueden descargar). Ver captura.mjs para el uso por línea de comandos.
import { JSDOM, VirtualConsole } from 'jsdom';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import * as clasesGL from 'gl';
import { crearFetch, crearClaseWorker, instalarGanchos, virtuales, iniciarLienzo, estadoLienzo, ponerImagen, redimensionar, pedirContexto, aBlob, aDataURL, leerGL, ImageData, ImageBitmap, OffscreenCanvas, createImageBitmap, skia, fs, path } from './comun.mjs';

const dormir = ms => new Promise(r => setTimeout(r, ms));

/**
 * @param {object} o
 * @param {string} o.raiz      carpeta que se sirve en el origen (p. ej. web/dist). Si existe raiz/public también se sirve.
 * @param {string} [o.html]    ruta del HTML dentro de raiz (index.html)
 * @param {string} [o.entrada] módulo a importar en lugar de los <script> del HTML
 * @param {string} [o.consulta] '?a=b#hash'
 * @param {number} [o.ancho] [o.alto] [o.dpr]
 * @param {string} [o.base]    prefijo público ('/' o '/repo/')
 * @param {boolean} [o.red]    true deja pasar fetch a otros hosts; por defecto fallan y quedan en peticiones
 * @param {boolean} [o.manual] true: requestAnimationFrame solo avanza con cuadro()
 * @param {object} [o.tamanos] { '#panel': [320, 844], '#mapa': [1280, 800] } medidas CSS, porque no hay maquetación
 * @param {object} [o.medios]  { 'prefers-color-scheme': 'dark', 'prefers-reduced-motion': 'reduce', pointer: 'coarse', hover: 'none' }
 */
export async function abrir({ html = 'index.html', entrada, ancho = 1280, alto = 800, dpr = 1, raiz, consulta = '', base = '/', red = false, manual = false, tamanos = {}, medios = {}, silencio = false, origen = 'http://localhost:4173' } = {}) {
  if (globalThis.__arnes) throw new Error('El arnés abre una sola página por proceso.');
  raiz = path.resolve(raiz ?? '.');
  const errores = [], avisos = [], consola = [], peticiones = [], vivos = new Set();
  const textoDe = x => x instanceof Error ? (x.stack ?? String(x)) : typeof x === 'string' ? x : (() => { try { return JSON.stringify(x) ?? String(x); } catch { return String(x); } })();
  const crudo = { ...console };
  const anotar = (nivel, t) => { consola.push({ nivel, texto: t }); if (nivel === 'error') errores.push(t); if (nivel === 'warn') avisos.push(t); if (!silencio) crudo[nivel === 'error' ? 'error' : 'log'](`[${nivel}] ${t}`); };
  const error = (donde, e) => anotar('error', `${donde}: ${textoDe(e)}${e?.cause ? '\n  causa: ' + textoDe(e.cause) : ''}`);
  for (const n of ['error', 'warn', 'log', 'info', 'debug']) console[n] = (...a) => anotar(n, a.map(textoDe).join(' '));
  process.on('unhandledRejection', e => { error('promesa rechazada', e); }); process.on('uncaughtException', e => error('excepción', e));

  const dirHtml = html.replace(/[^/]*$/, ''), url = new URL(html.replace(/(^|\/)index\.html$/, '$1') + consulta, origen + base).href;
  const cfg = { origen, base, red, raices: [raiz, path.join(raiz, 'public')].filter(d => fs.existsSync(d)) };
  const vc = new VirtualConsole(); vc.on('jsdomError', e => { if (/css/i.test(e.type ?? '') || /Not implemented/.test(e.message)) avisos.push(`jsdom: ${e.message.slice(0, 200)}`); else error('jsdom', e.detail ?? e.cause ?? e); });
  for (const n of ['error', 'warn', 'log', 'info']) vc.on(n, (...a) => console[n](...a));
  const dom = new JSDOM(fs.readFileSync(path.join(raiz, html), 'utf8'), { url, pretendToBeVisual: true, virtualConsole: vc }), win = dom.window, doc = win.document;
  if (doc.readyState !== 'complete') await new Promise(r => win.addEventListener('load', r, { once: true }));
  const poner = (k, value) => { for (const o of [globalThis, win]) try { Object.defineProperty(o, k, { value, writable: true, configurable: true }); } catch { try { o[k] = value; } catch { /* fijo en jsdom */ } } };

  // ---- globales del navegador
  const conserva = new Set(['Event', 'EventTarget', 'CustomEvent', 'MessageEvent', 'CloseEvent', 'navigator', 'Storage', 'localStorage', 'sessionStorage', 'WebSocket', 'EventSource']);
  const nombresNode = Object.getOwnPropertyNames(globalThis), atado = new Map();
  for (const k of new Set([...Object.getOwnPropertyNames(win), 'addEventListener', 'removeEventListener', 'dispatchEvent'])) {
    if ((k in globalThis && !conserva.has(k)) || ['undefined', 'NaN', 'Infinity'].includes(k)) continue;
    Object.defineProperty(globalThis, k, { configurable: true, enumerable: false, set(v) { win[k] = v; atado.delete(k); }, get() { const v = win[k]; if (typeof v !== 'function' || /^[A-Z]/.test(k)) return v; if (!atado.has(k)) atado.set(k, v.bind(win)); return atado.get(k); } });
  }
  for (const k of nombresNode) if (!(k in win)) try { Object.defineProperty(win, k, { configurable: true, get: () => globalThis[k], set(v) { globalThis[k] = v; } }); } catch { /* */ }
  for (const k of ['window', 'self', 'top', 'parent']) try { Object.defineProperty(globalThis, k, { value: win, configurable: true, writable: true }); } catch { /* */ }
  Object.defineProperty(globalThis, 'origin', { value: origen, configurable: true });
  const baseURL = () => doc.baseURI, registro = { error, recibir(m) { if (m.consola) anotar(m.consola, m.texto); else if (m.error) anotar('error', `${m.error}: ${m.texto}`); else if (m.peticion) peticiones.push({ ...m.peticion, hilo: 'worker' }); } };
  const { fetch, Request, XMLHttpRequest } = crearFetch(cfg, baseURL, p => { peticiones.push(p); if (p.estado === 404) avisos.push(`404 ${p.url}`); });
  const esquema = { 'prefers-color-scheme': 'light', 'prefers-reduced-motion': 'no-preference', pointer: ancho < 700 ? 'coarse' : 'fine', hover: ancho < 700 ? 'none' : 'hover', 'any-pointer': 'fine', 'any-hover': 'hover', 'display-mode': 'browser', ...medios };
  const px = v => parseFloat(v) * (/r?em$/.test(v) ? 16 : 1);
  const cumple = q => q.split(',').some(p => { let no = false; p = p.trim(); if (/^not\s/.test(p)) { no = true; p = p.slice(4); } const r = p.replace(/^(only\s+)?(screen|all|print)?(\s+and\s+)?/, m => /print/.test(m) ? '(nunca) ' : '').split(/\s+and\s+/).every(c => { if (!c) return true; const m = /^\(\s*([\w-]+)\s*(?::\s*([^)]+?)\s*)?\)$/.exec(c.trim()); if (!m) { const d = /^\(\s*(width|height)\s*([<>]=?)\s*([\w.]+)\s*\)$/.exec(c.trim()); if (!d) return false; const a = d[1] === 'width' ? ancho : alto, b = px(d[3]); return { '<': a < b, '<=': a <= b, '>': a > b, '>=': a >= b }[d[2]]; } const [, k, v] = m; if (k === 'min-width') return ancho >= px(v); if (k === 'max-width') return ancho <= px(v); if (k === 'min-height') return alto >= px(v); if (k === 'max-height') return alto <= px(v); if (k === 'orientation') return v === (alto >= ancho ? 'portrait' : 'landscape'); if (/resolution/.test(k)) return k.startsWith('min') ? dpr >= parseFloat(v) : dpr <= parseFloat(v); return v ? esquema[k] === v : !!esquema[k] && !/^(none|no-preference)$/.test(esquema[k]); }); return no ? !r : r; });
  class MediaQueryList extends win.EventTarget { constructor(q) { super(); this.media = q; this.matches = cumple(q); this.onchange = null; } addListener(f) { this.addEventListener('change', f); } removeListener(f) { this.removeEventListener('change', f); } }
  class Observador { constructor(f) { this.f = f; this.els = new Set(); } unobserve(e) { this.els.delete(e); } disconnect() { this.els.clear(); } takeRecords() { return []; } }
  class ResizeObserver extends Observador { observe(e) { this.els.add(e); setTimeout(() => { if (!this.els.has(e)) return; const [width, height] = medir(e), caja = [{ inlineSize: width, blockSize: height }]; this.f([{ target: e, contentRect: { x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height }, contentBoxSize: caja, borderBoxSize: caja, devicePixelContentBoxSize: [{ inlineSize: width * dpr, blockSize: height * dpr }] }], this); }, 0); } }
  class IntersectionObserver extends Observador { observe(e) { this.els.add(e); setTimeout(() => { if (this.els.has(e)) this.f([{ target: e, isIntersecting: true, intersectionRatio: 1, boundingClientRect: e.getBoundingClientRect(), intersectionRect: e.getBoundingClientRect(), rootBounds: null, time: performance.now() }], this); }, 0); } }

  // ---- cuadros de animación
  let idCuadro = 0, colaCuadros = new Map(), relojCuadros = null, nCuadros = 0;
  const cuadro = t => { relojCuadros = null; const c = colaCuadros; colaCuadros = new Map(); nCuadros++; t ??= performance.now(); for (const f of c.values()) { try { f(t); } catch (e) { error('requestAnimationFrame', e); } } };
  const requestAnimationFrame = f => { colaCuadros.set(++idCuadro, f); if (!manual && relojCuadros === null) relojCuadros = setTimeout(cuadro, 16); return idCuadro; };

  // ---- fuentes (Skia usa las del sistema; aquí se suman las del FontFace API y los @font-face del CSS)
  const reglasFuente = [];
  class FontFace {
    constructor(family, fuente, d = {}) { this.family = family.replace(/^["']|["']$/g, ''); this.fuente = fuente; Object.assign(this, { style: 'normal', weight: 'normal', stretch: 'normal', unicodeRange: 'U+0-10FFFF', featureSettings: 'normal', display: 'auto' }, d); this.status = 'unloaded'; this.loaded = new Promise((s, n) => { this.si = s; this.no = n; }); this.loaded.catch(() => { }); if (typeof fuente !== 'string') this.load().catch(() => { }); }
    load() {
      return this.p ??= (async () => {
        this.status = 'loading';
        try { let b = this.fuente; if (typeof b === 'string') { const m = [...b.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)]; let r; for (const [, u] of m) { r = await fetch(new URL(u, this.base ?? baseURL())); if (r.ok) break; } if (!r?.ok) throw new DOMException('A network error occurred.', 'NetworkError'); b = await r.arrayBuffer(); }
          const buf = ArrayBuffer.isView(b) ? Buffer.from(b.buffer, b.byteOffset, b.byteLength) : Buffer.from(b); if (!skia.GlobalFonts.register(buf, this.family)) throw new DOMException('Invalid font data', 'SyntaxError');
          this.status = 'loaded'; this.si(this); return this; } catch (e) { this.status = 'error'; this.no(e); throw e; }
      })();
    }
  }
  const familias = f => f.replace(/^.*?\d[\w.%]*(\/\S+)?\s+/, '').split(',').map(s => s.trim().replace(/^["']|["']$/g, '').toLowerCase());
  class FontFaceSet extends win.EventTarget { s = new Set(); status = 'loaded'; get ready() { return Promise.allSettled([...this.s].filter(f => f.p).map(f => f.p)).then(() => this); } get size() { return this.s.size; } add(f) { this.s.add(f); return this; } delete(f) { return this.s.delete(f); } has(f) { return this.s.has(f); } clear() { this.s.clear(); } forEach(f) { this.s.forEach(f); } [Symbol.iterator]() { return this.s.values(); } values() { return this.s.values(); } de(f) { const n = familias(f); return [...this.s].filter(x => n.includes(x.family.toLowerCase())); } load(f) { return Promise.all(this.de(f).map(x => x.load())); } check(f) { return this.de(f).every(x => x.status === 'loaded'); } }
  const fuentes = new FontFaceSet(); Object.defineProperty(doc, 'fonts', { value: fuentes, configurable: true });
  const leerCSS = (css, desde) => { for (const [, c] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) { const v = k => new RegExp(`(?:^|;)\\s*${k}\\s*:\\s*([^;]+)`, 'i').exec(c)?.[1].trim(); if (!v('font-family') || !v('src')) continue; const f = new FontFace(v('font-family'), v('src'), { weight: v('font-weight') ?? 'normal', style: v('font-style') ?? 'normal' }); f.base = desde; fuentes.add(f); reglasFuente.push(f.family); } };

  for (const [k, v] of Object.entries({
    fetch, Request, XMLHttpRequest, Response: globalThis.Response, Headers: globalThis.Headers, Blob: globalThis.Blob, File: globalThis.File, URL: globalThis.URL, URLSearchParams: globalThis.URLSearchParams, AbortController: globalThis.AbortController, AbortSignal: globalThis.AbortSignal, TextDecoder: globalThis.TextDecoder, TextEncoder: globalThis.TextEncoder, performance: globalThis.performance, crypto: globalThis.crypto, structuredClone: globalThis.structuredClone, DOMException: globalThis.DOMException, FormData: globalThis.FormData, console,
    Worker: crearClaseWorker(cfg, baseURL, registro, vivos), OffscreenCanvas, ImageBitmap, ImageData, createImageBitmap, FontFace, FontFaceSet, ResizeObserver, IntersectionObserver, MediaQueryList, matchMedia: q => new MediaQueryList(q),
    requestAnimationFrame, cancelAnimationFrame: id => colaCuadros.delete(id), requestIdleCallback: f => setTimeout(() => f({ didTimeout: false, timeRemaining: () => 20 }), 1), cancelIdleCallback: clearTimeout,
    devicePixelRatio: dpr, innerWidth: ancho, innerHeight: alto, outerWidth: ancho, outerHeight: alto, isSecureContext: true, scrollTo() { }, scroll() { }, alert() { }, confirm: () => true, prompt: () => null, visualViewport: Object.assign(new win.EventTarget(), { width: ancho, height: alto, scale: 1, offsetLeft: 0, offsetTop: 0 }),
    CSS: { escape: s => String(s).replace(/[^\w\u0080-\uffff-]/g, c => '\\' + c).replace(/^(-?)(\d)/, (_, a, d) => `${a}\\3${d} `), supports: () => true },
    ...Object.fromEntries(Object.entries(clasesGL).filter(([k]) => /^WebGL/.test(k))),
  })) poner(k, v);
  Object.defineProperty(win.navigator, 'hardwareConcurrency', { value: 4, configurable: true }); Object.defineProperty(win.navigator, 'language', { value: 'es-MX', configurable: true }); Object.defineProperty(win.navigator, 'languages', { value: ['es-MX', 'es'], configurable: true });
  Object.defineProperty(win.navigator, 'maxTouchPoints', { value: ancho < 700 ? 5 : 0, configurable: true }); Object.defineProperty(win.navigator, 'clipboard', { value: { writeText: async () => { }, readText: async () => '' }, configurable: true });
  for (const [k, v] of Object.entries({ width: ancho, height: alto, availWidth: ancho, availHeight: alto })) Object.defineProperty(win.screen, k, { value: v, configurable: true });

  // jsdom solo acepta su propio AbortSignal en addEventListener; la app usa el de Node
  { const p = win.EventTarget.prototype, orig = p.addEventListener; p.addEventListener = function (t, f, o) { if (o && typeof o === 'object' && o.signal) { const { signal, ...r } = o; if (signal.aborted) return; signal.addEventListener('abort', () => this.removeEventListener(t, f, r), { once: true }); o = r; } return orig.call(this ?? win, t, f, o); }; }

  // ---- medidas: no hay maquetación, solo reglas simples (ver "qué no es de fiar")
  const reglas = Object.entries(tamanos), PANTALLA = 'html,body,.maplibregl-map,.maplibregl-canvas-container,.maplibregl-control-container,#mapa,#map';
  function medir(e) {
    for (const [s, t] of reglas) if (e.matches?.(s)) return t;
    const papa = () => e.parentElement ? medir(e.parentElement) : [ancho, alto], de = (v, i) => !v ? null : /px$/.test(v) ? parseFloat(v) : /%$/.test(v) ? papa()[i] * parseFloat(v) / 100 : /vw$/.test(v) ? ancho * parseFloat(v) / 100 : /vh$/.test(v) ? alto * parseFloat(v) / 100 : null;
    const w = de(e.style?.width, 0), h = de(e.style?.height, 1); if (w !== null && h !== null) return [w, h];
    if (e.tagName === 'CANVAS') return [w ?? e.width, h ?? e.height]; if (e.tagName === 'IMG') return [w ?? e.width, h ?? e.height];
    if (e.matches?.(PANTALLA)) { const p = e.matches('html,body') ? [ancho, alto] : papa(); return [w ?? p[0], h ?? (p[1] || alto)]; }
    const n = (e.textContent ?? '').trim().length, W = w ?? Math.min(papa()[0], n ? n * 7 + 16 : papa()[0]); return [W, h ?? (n ? Math.ceil((n * 7 + 16) / Math.max(1, papa()[0])) * 18 : 0)];
  }
  const EP = win.Element.prototype, HP = win.HTMLElement.prototype, caja = (w, h) => ({ x: 0, y: 0, left: 0, top: 0, right: w, bottom: h, width: w, height: h, toJSON() { return this; } });
  for (const [o, ks] of [[EP, ['client', 'scroll']], [HP, ['offset']]]) for (const k of ks) { Object.defineProperty(o, k + 'Width', { configurable: true, get() { return Math.round(medir(this)[0]); } }); Object.defineProperty(o, k + 'Height', { configurable: true, get() { return Math.round(medir(this)[1]); } }); }
  EP.getBoundingClientRect = function () { return caja(...medir(this)); }; EP.getClientRects = function () { return [this.getBoundingClientRect()]; };
  for (const k of ['scrollIntoView', 'scrollTo', 'setPointerCapture', 'releasePointerCapture', 'requestFullscreen']) EP[k] ??= function () { }; EP.animate ??= function () { return { finished: Promise.resolve(), cancel() { }, finish() { }, play() { }, pause() { }, addEventListener() { } }; };

  // ---- <canvas>, <img>
  const CP = win.HTMLCanvasElement.prototype, est = c => estadoLienzo(c) ?? (iniciarLienzo(c, +(c.getAttribute('width') ?? 300), +(c.getAttribute('height') ?? 150)), estadoLienzo(c));
  for (const [k, e] of [['width', 'w'], ['height', 'h']]) Object.defineProperty(CP, k, { configurable: true, get() { return est(this)[e]; }, set(v) { est(this); redimensionar(this, e, v); this.setAttribute(k, String(estadoLienzo(this)[e])); } });
  CP.getContext = function (t, a) { est(this); return pedirContexto(this, t, a); }; CP.toDataURL = function (t, q) { est(this); return aDataURL(this, t, q); }; CP.toBlob = function (f, t, q) { est(this); aBlob(this, t, q).then(f); };
  CP.transferControlToOffscreen = () => { throw new DOMException('transferControlToOffscreen no está emulado en el arnés', 'NotSupportedError'); };
  const IP = win.HTMLImageElement.prototype, img = i => estadoLienzo(i)?.imagen, vacia = '';
  Object.defineProperty(IP, 'src', { configurable: true, get() { const s = this.getAttribute('src'); return s ? new URL(s, baseURL()).href : vacia; }, set(v) { this.setAttribute('src', v); const mia = this.__carga = {}; this.__lista = false; this.__p = (async () => { try { const r = await fetch(v); if (!r.ok) throw new Error(`HTTP ${r.status}`); const i = await skia.loadImage(Buffer.from(await r.arrayBuffer())); if (this.__carga !== mia) return; ponerImagen(this, i); this.__lista = true; this.dispatchEvent(new win.Event('load')); } catch (e) { if (this.__carga !== mia) return; this.__lista = true; this.__fallo = e; avisos.push(`imagen ${v.slice(0, 120)}: ${e.message}`); this.dispatchEvent(new win.Event('error')); } })(); } });
  for (const [k, n] of [['width', 'naturalWidth'], ['height', 'naturalHeight']]) { Object.defineProperty(IP, n, { configurable: true, get() { return img(this)?.[k] ?? 0; } }); Object.defineProperty(IP, k, { configurable: true, get() { return this.hasAttribute(k) ? +this.getAttribute(k) : this[n]; }, set(v) { this.setAttribute(k, v); } }); }
  Object.defineProperty(IP, 'complete', { configurable: true, get() { return !this.getAttribute('src') || !!this.__lista; } }); IP.decode = async function () { await this.__p; if (this.__fallo) throw new DOMException('The source image cannot be decoded.', 'EncodingError'); };
  for (const i of doc.images) if (i.getAttribute('src')) i.src = i.getAttribute('src');

  // ---- <link>: hojas de estilo (se incrustan para getComputedStyle) y modulepreload (Vite espera su evento load)
  const enlazar = async l => { if (l.__visto || !l.href) return; l.__visto = true; let ok = true; if (l.rel === 'stylesheet' && new URL(l.href).origin === origen) { const r = await fetch(l.href); ok = r.ok; if (ok) { const css = await r.text(); leerCSS(css, l.href); const s = doc.createElement('style'); s.__visto = true; s.dataset.de = l.href; s.textContent = css; l.after(s); } } else if (l.rel === 'stylesheet') { peticiones.push({ tipo: 'externa', url: l.href, permitida: false }); ok = false; } await dormir(0); l.dispatchEvent(new win.Event(ok ? 'load' : 'error')); };
  const mirar = n => { if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('link,style')]) { if (e.tagName === 'LINK') enlazar(e).catch(x => error('<link>', x)); if (e.tagName === 'STYLE' && !e.__visto) { e.__visto = true; leerCSS(e.textContent, baseURL()); } } };
  new win.MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(mirar); }).observe(doc, { childList: true, subtree: true });
  await Promise.all([...doc.querySelectorAll('link')].map(enlazar)); mirar(doc.documentElement);

  // ---- scripts
  let estado = 'interactive'; Object.defineProperty(doc, 'readyState', { configurable: true, get: () => estado }); globalThis.__arnes = { errores, peticiones };
  const mapaImp = doc.querySelector('script[type=importmap]'); if (mapaImp) cfg.importmap = JSON.parse(mapaImp.textContent);
  instalarGanchos(cfg);
  const cargar = async u => { try { await import(u); } catch (e) { error(`al cargar ${u}`, e); } };
  const clasicos = [], modulos = []; let n = 0;
  if (entrada) modulos.push(/^https?:/.test(entrada) ? entrada : fs.existsSync(path.join(raiz, entrada)) ? new URL(entrada, origen + base).href : pathToFileURL(path.resolve(entrada)).href);
  else for (const s of doc.scripts) {
    const src = s.getAttribute('src'), t = s.type; if (t === 'module') { if (src) modulos.push(new URL(src, baseURL()).href); else { const u = new URL(`__en_linea_${n++}.js`, origen + base + dirHtml).href; virtuales.set(u, s.textContent); modulos.push(u); } }
    else if (!t || /javascript/.test(t)) { if (s.noModule) continue; clasicos.push(src ? { u: new URL(src, baseURL()).href } : { c: s.textContent }); }
  }
  // window (jsdom) y globalThis (Node) son objetos distintos: lo que la app cuelgue de uno se ve desde el otro
  Object.setPrototypeOf(globalThis, new Proxy(Object.getPrototypeOf(globalThis), { has: (t, k) => k in t || (typeof k === 'string' && k in win), get: (t, k, r) => k in t ? Reflect.get(t, k, r) : typeof k === 'string' ? win[k] : undefined }));
  const antes = new Set(Object.getOwnPropertyNames(globalThis));
  for (const { u, c } of clasicos) try { vm.runInThisContext(c ?? await (async () => { const r = await fetch(u); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })(), { filename: u ?? url }); } catch (e) { error(`script ${u ?? 'en línea'}`, e); }
  for (const k of Object.getOwnPropertyNames(globalThis)) if (!antes.has(k)) Object.defineProperty(win, k, { configurable: true, get: () => globalThis[k], set(v) { globalThis[k] = v; } });
  for (const m of modulos) await cargar(m);
  doc.dispatchEvent(new win.Event('DOMContentLoaded', { bubbles: true })); estado = 'complete'; doc.dispatchEvent(new win.Event('readystatechange')); win.dispatchEvent(new win.Event('load'));

  // ---- utilidades
  // jsdom, como el navegador, expone window.<id> para los elementos con id: hay que descartar un <div id="mapa">
  const mapa = () => [win.mapa, win.map, globalThis.mapa, globalThis.map].find(m => typeof m?.getCanvas === 'function') ?? null;
  const lienzo = () => doc.querySelector('canvas.maplibregl-canvas') ?? [...doc.querySelectorAll('canvas')].find(c => estadoLienzo(c)?.tipo === 'gl');
  /** Espera a que el mapa quede quieto. Devuelve 'idle', 'quieto' (la app repinta sin parar, pero ya cargó todo) o 'tiempo'. */
  async function esperar(m = mapa(), segundos = 20) {
    const fin = performance.now() + segundos * 1000; while (!m && performance.now() < fin) { await dormir(50); m = mapa(); } if (!m) return 'sin mapa';
    let idle = false, quieto = 0; const si = () => { idle = true; }; m.on('idle', si); m.triggerRepaint();
    try { while (performance.now() < fin) { await dormir(50); if (idle) return 'idle'; quieto = m.isStyleLoaded() && m.areTilesLoaded() && !m.isMoving() ? quieto + 1 : 0; if (quieto > 40) return 'quieto'; } return 'tiempo'; } finally { m.off('idle', si); }
  }
  /** Escribe el lienzo en PNG a resolución física. fondo: color CSS bajo las zonas transparentes. */
  async function captura(ruta, { fondo = '#ffffff', c = lienzo(), m = mapa() } = {}) {
    if (!c) throw new Error('No hay ningún <canvas> con WebGL en la página');
    if (m?.redraw && m.getCanvas() === c) m.redraw(); const gl = estadoLienzo(c).gl; if (!gl) throw new Error('El lienzo no tiene contexto WebGL');
    const fallos = []; for (let e; (e = gl.getError()) && fallos.length < 5;) fallos.push('0x' + e.toString(16)); if (fallos.length) anotar('error', `gl.getError: ${fallos.join(', ')}`);
    const { width, height, data } = leerGL(gl); let opaco = true; for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) { opaco = false; break; }
    if (!opaco) { const t = skia.createCanvas(1, 1).getContext('2d'); t.fillStyle = fondo; t.fillRect(0, 0, 1, 1); const f = t.getImageData(0, 0, 1, 1).data; for (let i = 0; i < data.length; i += 4) { const q = 1 - data[i + 3] / 255; data[i] += f[0] * q; data[i + 1] += f[1] * q; data[i + 2] += f[2] * q; data[i + 3] = 255; } }
    const s = skia.createCanvas(width, height); s.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0); fs.mkdirSync(path.dirname(path.resolve(ruta)), { recursive: true }); fs.writeFileSync(ruta, s.encodeSync('png')); return { ruta: path.resolve(ruta), ancho: width, alto: height };
  }
  /** Clic simulado en px CSS sobre el lienzo del mapa (o el elemento dado) */
  function clic(x, y, el = lienzo()) { for (const t of ['mousemove', 'mousedown', 'mouseup', 'click']) el.dispatchEvent(new win.MouseEvent(t, { bubbles: true, cancelable: true, view: win, clientX: x, clientY: y, button: 0, buttons: t === 'mousedown' ? 1 : 0, detail: 1 })); }
  async function evaluar(js) { const m = mapa(), F = Object.getPrototypeOf(async function () { }).constructor; let f; try { f = new F('window', 'mapa', 'map', 'clic', 'dormir', `return (${js}\n)`); } catch { f = new F('window', 'mapa', 'map', 'clic', 'dormir', js); } return f(win, m, m, clic, dormir); }
  async function cerrar() { for (const w of vivos) await w.terminate(); }
  return { dom, window: win, document: doc, errores, avisos, consola, peticiones, mapa, lienzo, esperar, captura, clic, evaluar, dormir, cuadro, cuadros: () => nCuadros, medir, cerrar };
}
