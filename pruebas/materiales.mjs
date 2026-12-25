// Capturas y medidas de materiales en una sola carga, con los cuadros contados para que en software no se haga eterno.
// node pruebas/materiales.mjs ancho alto calidad carpeta toma1,toma2,...   Con MEDIR=n dibuja n cuadros y da la mediana; con TITILA=1 mueve apenas la cámara y mide cuánto cambian los pixeles.
import fs from 'node:fs'; import path from 'node:path'; import { abrir } from './arnes.mjs';
const [, , W, H, calidad, carpeta, cuales] = process.argv, t0 = performance.now(), di = (...a) => process.stdout.write([((performance.now() - t0) / 1000).toFixed(0) + 's', ...a].join(' ') + '\n');
// calle: [lon, lat, metros sobre el piso, rumbo, a qué altura mira a 40 m, hora]. mapa: [lon, lat, zoom, inclinación, rumbo, hora]
const TOMAS = JSON.parse(fs.readFileSync(new URL('./tomas.json', import.meta.url), 'utf8'));
const p = await abrir({ raiz: process.env.RAIZ ?? 'web/dist', html: 'index.html', consulta: `?congelado=1&calidad=${calidad}&hora=17.1${process.env.EXTRA ?? ''}`, ancho: +W, alto: +H, dpr: 1, silencio: true });
try {
  await p.esperar(undefined, 4); await p.evaluar('for(let i=0;i<300&&!window.listo;i++) await dormir(150);'); di('listo');
  await p.evaluar(`mapa.triggerRepaint = () => { }; globalThis.llenar = async () => { const A = window.atlas, l = () => A.edificios.lista && A.monumentos.listos && mapa.areTilesLoaded() && !A.calles3d.pide && !A.calles3d.falta?.(); mapa.redraw(); for (let v = 0, i = 0; i < 14 && v < 2; i++) { await dormir(250); for (let k = 0; k < 60 && !l(); k++) await dormir(100); v = l() ? v + 1 : 0; mapa.redraw(); } };
globalThis.ver = async c => { const A = window.atlas; if (c.calle) { const [lon, lat, h, rum, obj, hora] = c.calle; A.api.hora(hora); const a = A.aLocal(lon, lat), x = a.x, z = a.z, y = Math.max(0, A.relieve.altura(x, z)), r = rum * Math.PI / 180, b = A.aLonLat(x + Math.sin(r) * 40, z - Math.cos(r) * 40); mapa.setMaxPitch(89); mapa.setMaxZoom(24); mapa.setCenterClampedToGround(false); mapa.setVerticalFieldOfView(c.fov ?? (innerHeight > innerWidth ? 64 : 48)); mapa.jumpTo(mapa.calculateCameraOptionsFromTo({ lng: lon, lat }, y + h, { lng: b[0], lat: b[1] }, y + obj)); } else { const [lon, lat, zoom, pitch, bearing, hora] = c.mapa; A.api.hora(hora); mapa.setVerticalFieldOfView(36.87); mapa.setCenterClampedToGround(true); mapa.jumpTo({ center: [lon, lat], zoom, pitch, bearing }); } A.escena.tVida = 10; await llenar(); };`);
  if (process.env.PREVIO) await p.evaluar(`const A = window.atlas; ${process.env.PREVIO}`);
  for (const n of cuales.split(',')) { try {
    const [k, hora] = n.split('@'), c = structuredClone(TOMAS[k]); if (hora) (c.calle ?? c.mapa)[5] = +hora; await p.evaluar(`await ver(${JSON.stringify(c)})`); let r = '';
    if (process.env.MEDIR) r = JSON.stringify(await p.evaluar(`const g = mapa.painter.context.gl, q = new Uint8Array(4), l = []; for (let i = 0; i < ${+process.env.MEDIR}; i++) { const t = performance.now(); mapa.redraw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, q); l.push(performance.now() - t); } l.sort((a, b) => a - b); return { ms: Math.round(l[l.length >> 1]), min: Math.round(l[0]), tri: atlas.escena.estadisticas.triangulos };`));
    if (process.env.TITILA) for (let i = 0; i < 2; i++) { await p.captura(path.join(carpeta, `${n}_t${i}.png`)); await p.evaluar(`const c = mapa.getFreeCameraOptions?.(); mapa.jumpTo({ bearing: mapa.getBearing() + ${process.env.TITILA} }); mapa.redraw();`); }
    else await p.captura(path.join(carpeta, n.replace('@', '_') + '.png')); di(n, r); } catch (e) { di(n, 'FALLO', e.stack.slice(0, 700)); } }
} catch (e) { di('FALLO', e.stack); }
for (const e of [...new Set(p.errores ?? [])].slice(0, 6)) di('error', e.slice(0, 1500));
process.exit(0);
