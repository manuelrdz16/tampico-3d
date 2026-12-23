// node pruebas/captura.mjs --raiz web/dist --url "index.html?x=y" --ancho 390 --alto 844 --dpr 2 --espera 20 --salida pruebas/salida/movil.png --js "mapa.jumpTo({zoom:15})"
// Otras: --base /repo/  --entrada x.js  --red  --tamano "#panel=320x844" (repetible)  --medio prefers-color-scheme=dark (repetible)  --fondo "#fff"  --texto (imprime el texto del DOM)  --peticiones  --silencio
import { parseArgs } from 'node:util';
import { abrir } from './arnes.mjs';
const s = { type: 'string' }, b = { type: 'boolean' }, { values: v } = parseArgs({ options: { raiz: { ...s, default: 'web/dist' }, url: { ...s, default: 'index.html' }, entrada: s, base: s, ancho: { ...s, default: '1280' }, alto: { ...s, default: '800' }, dpr: { ...s, default: '1' }, espera: { ...s, default: '20' }, salida: { ...s, default: 'pruebas/salida/captura.png' }, js: s, fondo: s, red: b, texto: b, peticiones: b, silencio: b, tamano: { ...s, multiple: true }, medio: { ...s, multiple: true } } });
const i = v.url.search(/[?#]/), html = (i < 0 ? v.url : v.url.slice(0, i)) || 'index.html', t0 = performance.now(), di = (...a) => process.stdout.write(a.join(' ') + '\n');
const p = await abrir({ raiz: v.raiz, html, consulta: i < 0 ? '' : v.url.slice(i), entrada: v.entrada, base: v.base, ancho: +v.ancho, alto: +v.alto, dpr: +v.dpr, red: v.red, silencio: v.silencio,
  tamanos: Object.fromEntries((v.tamano ?? []).map(t => { const [, k, w, h] = /^(.*)=(\d+)x(\d+)$/.exec(t); return [k, [+w, +h]]; })), medios: Object.fromEntries((v.medio ?? []).map(m => m.split('='))) });
let falla = false;
try {
  di('mapa:', await p.esperar(undefined, +v.espera));
  if (v.js) { const r = await p.evaluar(v.js); if (r !== undefined && r !== p.mapa()) di('js:', (() => { try { return JSON.stringify(r); } catch { return String(r); } })()); await p.dormir(100); di('mapa:', await p.esperar(undefined, +v.espera)); }
  const c = await p.captura(v.salida, { fondo: v.fondo }); di(`captura: ${c.ruta} (${c.ancho}x${c.alto})`);
} catch (e) { falla = true; di('FALLO:', e.stack); }
if (v.texto) di('texto:', p.document.body.textContent.replace(/\s+/g, ' ').trim());
const ext = p.peticiones.filter(x => x.tipo === 'externa'), mal = p.peticiones.filter(x => x.estado >= 400);
if (v.peticiones) for (const x of p.peticiones) di(' ', x.estado ?? 'EXT', x.url, x.rango ?? '');
di(`peticiones: ${p.peticiones.length} (${mal.length} con error, ${ext.length} a otros hosts)`); for (const x of new Set([...mal, ...ext].map(x => `${x.estado ?? 'externa'} ${x.url}`))) di('  -', x);
di(`errores: ${p.errores.length}, avisos: ${p.avisos.length}, cuadros: ${p.cuadros()}, ${((performance.now() - t0) / 1000).toFixed(1)} s`); if (v.silencio) for (const e of p.errores) di('  !', e);
for (const a of new Set(p.avisos)) di('  ~', a.slice(0, 300));
process.exit(falla || p.errores.length ? 1 : 0);
