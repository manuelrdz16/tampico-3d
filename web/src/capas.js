// Capas temáticas: qué se enciende, su leyenda, su fuente y su fecha.
import { hay, json } from './datos.js';
import { PALETA, MODOS } from './edificios.js';
import { RED } from './rutas.js';
import { t, raw } from './i18n/index.js';

const USOS = ['Sin dato', 'Vivienda', 'Comercio', 'Industria', 'Educación', 'Salud', 'Culto', 'Gobierno y cultura', 'Hotel', 'Tanque', 'Oficina'];
export { USOS };
export const usos = () => raw('uses') ?? USOS;
const cel = () => hay('celdas.pmtiles');

export const CAPAS = [
  { id: 'ciudad', nombre: 'Ciudad', icono: 'ciudad', texto: 'La ciudad con luz natural. Las fachadas, los colores, las ventanas, las banquetas y las rayas de las calles son dibujo; las huellas y las alturas son datos.', modo: 'ciudad', fuente: 'Huellas de OpenStreetMap, Google Open Buildings y Overture Maps', fecha: 'Dic. 2026' },
  { id: 'altura', nombre: 'Altura', icono: 'altura', texto: 'Metros de la banqueta a la azotea. Solo una parte viene medida en OpenStreetMap; el resto es estimación satelital.', modo: 'altura', leyenda: PALETA.altura.map((c, i) => [c, ['Hasta 3 m', '6 m', '10 m', '16 m', '28 m', '50 m o más'][i]]), rampa: true, fuente: 'OpenStreetMap y Google Open Buildings 2.5D', fecha: 'Estimación de 2023' },
  { id: 'crecimiento', nombre: 'Crecimiento 2016 a 2023', icono: 'crecimiento', texto: 'Primer año en que el satélite reconoce cada edificio. En 2016 empieza la serie: ese color reúne todo lo anterior. De lejos, cada cuadro toma color según la parte de sus edificios que es nueva.', modo: 'crecimiento', capas: ['capa-crecimiento'], leyenda: [...PALETA.crecimiento.map((c, i) => [c, i ? String(2016 + i) : '2016 o antes']), ['#c4c5c5', 'Sin señal clara']], fuente: 'Google Open Buildings 2.5D Temporal', fecha: '2016 a 2023' },
  { id: 'uso', nombre: 'Uso', icono: 'uso', texto: 'Uso registrado por la comunidad de OpenStreetMap o deducido de los lugares de Overture. La mayoría de las casas no lo tiene.', modo: 'uso', leyenda: PALETA.uso.map((c, i) => [c, USOS[i]]), fuente: 'OpenStreetMap y Overture Maps', fecha: 'Dic. 2026' },
  { id: 'poblacion', nombre: 'Población', icono: 'poblacion', texto: 'Habitantes por hectárea en celdas de unos 150 m. Es un modelo que reparte el censo sobre las construcciones que ve el satélite.', modo: 'maqueta', capas: ['capa-poblacion'], pide: cel, leyenda: [['#fbe9c4', '1'], ['#f6c177', '40'], ['#ea8551', '90'], ['#c94b4b', '160'], ['#7d2a5c', '260 o más hab/ha']], rampa: true, fuente: 'Meta, High Resolution Settlement Layer', fecha: 'Publicado en 2021' },
  { id: 'relieve', nombre: 'Relieve y tierras bajas', icono: 'relieve', texto: 'Altura del suelo sobre el nivel del mar. Azul: menos de 2 m. No es un mapa de inundación: el modelo tiene errores de varios metros.', modo: 'maqueta', capas: ['capa-elevacion'], pide: cel, leyenda: [['#1f6f8b', '0 m'], ['#56a9b4', '2 m'], ['#a9d3bd', '4 m'], ['#e9e3b4', '8 m'], ['#e5b36c', '16 m'], ['#c27746', '32 m'], ['#8a4a32', '60 m']], rampa: true, fuente: 'Copernicus DEM GLO-30, acondicionado', fecha: '2011 a 2015' },
  { id: 'agua', nombre: 'Agua 1984 a 2021', icono: 'agua', texto: 'Con qué frecuencia hubo agua en cada punto en imágenes Landsat de 38 años. Los tonos claros marcan orillas que van y vienen.', modo: 'maqueta', capas: ['capa-agua_historica'], pide: () => hay('agua_historica.pmtiles'), sinAgua3D: true, leyenda: [['#f3dfb8', '1 % de los meses'], ['#f0b26b', ''], ['#dd7d6a', ''], ['#9a6fa8', 'La mitad'], ['#4a78b5', ''], ['#17627f', ''], ['#0b4a5e', 'Siempre']], rampa: true, fuente: 'JRC Global Surface Water 1.4, Comisión Europea', fecha: '1984 a 2021' },
  { id: 'cobertura', nombre: 'Cobertura del suelo', icono: 'cobertura', texto: 'Qué cubre cada 10 metros del terreno, según radar e imágenes ópticas de satélite.', modo: 'maqueta', capas: ['capa-cobertura'], pide: () => hay('cobertura.pmtiles'), sinAgua3D: true, leyenda: [['#2f6b4a', 'Arbolado'], ['#9a9a5b', 'Matorral'], ['#b9c77a', 'Pastizal'], ['#e2b866', 'Cultivo'], ['#c8553d', 'Construido'], ['#e8dcc3', 'Suelo desnudo'], ['#2f7f95', 'Agua'], ['#5fae9b', 'Humedal'], ['#1f8a70', 'Manglar']], fuente: 'ESA WorldCover v200', fecha: '2021' },
  { id: 'rutas', nombre: 'Rutas de transporte', icono: 'rutas', texto: 'Cuántas rutas pasan por cada calle. Toca una calle para ver cuáles son. Los recorridos oficiales son de 2011 y 2022: algunos ya cambiaron.', modo: 'maqueta', rutas: true, pide: () => hay('rutas.json'), leyenda: RED.map(([, c, t]) => [c, t]), rampa: true, fuente: 'Gobierno de Tamaulipas, trazo sobre calles de OpenStreetMap', fecha: '2011, 2022 y 2026' },
  { id: 'servicios', nombre: 'Servicios', icono: 'servicios', texto: 'Salud, educación, cultura y transporte que están en los datos abiertos. Pueden faltar lugares.', modo: 'maqueta', capas: ['servicios', 'nombre-servicios'], pide: () => hay('servicios.json'), leyenda: [['#d1495b', 'Salud'], ['#2b7a9b', 'Educación'], ['#c98a1b', 'Cultura'], ['#6a5a8c', 'Transporte']], fuente: 'OpenStreetMap y Overture Maps', fecha: 'Dic. 2026' },
  { id: 'puerto', nombre: 'Puerto e industria', icono: 'puerto', texto: 'Recintos portuarios, zonas industriales, naves y tanques, en Tampico, Madero y Altamira.', modo: 'uso', resalta: ['puerto', 'industria'], leyenda: [['#c9b6d6', 'Zona industrial'], ['#f0a98e', 'Puerto'], ['#7a6a8a', 'Nave'], ['#8a8f98', 'Tanque']], fuente: 'OpenStreetMap', fecha: 'Dic. 2026' },
];

export function capaInfo(c) {
  const base = typeof c === 'string' ? porId(c) : c;
  const k = `layers.items.${base.id}`;
  let leyenda = base.leyenda;
  if (base.id === 'altura') {
    const l = raw(`${k}.legend`);
    leyenda = PALETA.altura.map((col, i) => [col, l?.[i] ?? base.leyenda[i][1]]);
  } else if (base.id === 'crecimiento') {
    leyenda = [...PALETA.crecimiento.map((col, i) => [col, i ? String(2016 + i) : t(`${k}.legendBefore`)]), ['#c4c5c5', t(`${k}.legendNoSignal`)]];
  } else if (base.id === 'uso') {
    const u = usos();
    leyenda = PALETA.uso.map((col, i) => [col, u[i] ?? USOS[i]]);
  } else if (base.id === 'poblacion') {
    leyenda = [['#fbe9c4', '1'], ['#f6c177', '40'], ['#ea8551', '90'], ['#c94b4b', '160'], ['#7d2a5c', t(`${k}.legendMax`)]];
  } else if (base.id === 'agua') {
    leyenda = [['#f3dfb8', t(`${k}.legendStart`)], ['#f0b26b', ''], ['#dd7d6a', ''], ['#9a6fa8', t(`${k}.legendMid`)], ['#4a78b5', ''], ['#17627f', ''], ['#0b4a5e', t(`${k}.legendEnd`)]];
  } else if (base.id === 'cobertura' || base.id === 'servicios' || base.id === 'puerto') {
    const l = raw(`${k}.legend`);
    leyenda = base.leyenda.map(([col, fallback], i) => [col, l?.[i] ?? fallback]);
  } else if (base.id === 'rutas') {
    leyenda = RED.map(([, col, lbl], i) => [col, i === RED.length - 1 ? t('routes.redMax') : lbl]);
  }
  return {
    ...base,
    nombre: t(`${k}.name`),
    texto: t(`${k}.text`),
    fuente: t(`${k}.source`),
    fecha: t(`${k}.date`),
    leyenda,
  };
}

export const porId = id => CAPAS.find(c => c.id === id) ?? CAPAS[0];
const TODAS = [...new Set(CAPAS.flatMap(c => c.capas ?? []))]; let serviciosCargados = false;
export async function encender(id, { mapa, edificios, agua, suelo }) {
  const c = porId(id); edificios.modo = MODOS[c.modo]; for (const k of TODAS) if (mapa.getLayer(k)) mapa.setLayoutProperty(k, 'visibility', c.capas?.includes(k) ? 'visible' : 'none'); agua?.oculta(!!c.sinAgua3D); if (mapa.getLayer('agua')) mapa.setLayoutProperty('agua', 'visibility', c.sinAgua3D ? 'none' : 'visible');
  if (mapa.getLayer('suelo-amplio')) mapa.setPaintProperty('suelo-amplio', 'fill-color', c.resalta ? ['match', ['get', 'tipo'], 'industria', '#c9b6d6', 'puerto', '#f0a98e', '#eee9de'] : ['match', ['get', 'tipo'], ...Object.entries(suelo).flat(), '#eee9de']);
  if (id === 'servicios' && !serviciosCargados) { serviciosCargados = true; const l = await json('servicios.json', []); mapa.getSource('servicios').setData({ type: 'FeatureCollection', features: (Array.isArray(l) ? l : l.puntos ?? []).map(([t, n, x, y]) => ({ type: 'Feature', properties: { t, n }, geometry: { type: 'Point', coordinates: [x, y] } })) }); }
  return c;
}
