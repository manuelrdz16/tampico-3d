// Panel "En cifras": composición de la ciudad a partir de resumen.json y del censo.
import { json } from './datos.js';
import { esc, num, enlace } from './ficha.js';
import { PALETA } from './edificios.js';
import { usos } from './capas.js';
import { t, raw } from './i18n/index.js';

const CENSO = { Tampico: [297562, 287030], 'Ciudad Madero': [205933, 197097], Altamira: [269790, 272734], 'Pueblo Viejo': [57909, 53807] };
const F_CENSO = 'https://www.inegi.org.mx/contenidos/productos/prod_serv/contenidos/espanol/bvinegi/productos/nueva_estruc/702825198015.pdf', F_EIC = 'https://www.inegi.org.mx/app/panorama2025/doc/PSM2025_Tabla_Indicadores_Estatal-Municipal.xlsx';
const barras = (l, total, color) => { const m = Math.max(...l.map(x => x[1]), 1); return `<ul class="barras">${l.map(([n, v, c], i) => `<li><span>${esc(n)}</span><i><b style="width:${Math.max(.8, v / m * 100).toFixed(1)}%;background:${c ?? color?.[i] ?? '#2f7f95'}"></b></i><em>${num(v)}${total ? ` <small>${v && v / total < .001 ? '&lt;0.1' : num(v / total * 100, v / total < .1 ? 1 : 0)} %</small>` : ''}</em></li>`).join('')}</ul>`; };
let datos = null;
export async function cifras(caja, elegido = 'zona') {
  datos ??= await json('resumen.json'); if (!datos) { caja.innerHTML = `<p class="nota">${esc(t('stats.unavailable'))}</p>`; return; }
  const M = datos.municipios ?? {}, nombres = ['Tampico', 'Ciudad Madero', 'Altamira', 'Pueblo Viejo'].filter(n => M[n]), d = elegido === 'zona' ? datos.total : M[elegido], n = d.edificios, h = d.por_altura, o = d.altura_origen, a = d.aparicion, c = d.cobertura_km2, u = d.usos, ce = CENSO[elegido], s = d.superficie_en_el_area_km2, parcial = elegido === 'Altamira' || elegido === 'Pueblo Viejo';
  const anios = ['2017', '2018', '2019', '2020', '2021', '2022', '2023'], mA = Math.max(...anios.map(k => a[k] ?? 0), 1);
  const U = usos();
  const CU = { vivienda: 1, comercio: 2, industria: 3, educacion: 4, salud: 5, culto: 6, gobierno_cultura: 7, hotel: 8, tanque: 9, oficina: 10 };
  const lc = raw('stats.landCover') ?? {};
  const COB = [['agua', lc.agua ?? 'Agua', '#4b8fa6'], ['pastizal', lc.pastizal ?? 'Pastizal', '#c8cf7a'], ['arbolado', lc.arbolado ?? 'Arbolado', '#4f8a4b'], ['construido', lc.construido ?? 'Construido', '#c9694f'], ['cultivo', lc.cultivo ?? 'Cultivo', '#d9a55b'], ['manglar', lc.manglar ?? 'Manglar', '#2f7f66'], ['humedal_herbaceo', lc.humedal_herbaceo ?? 'Humedal', '#8fbfae'], ['suelo_desnudo', lc.suelo_desnudo ?? 'Suelo desnudo', '#c9bfae']].filter(k => c?.[k[0]] > .05), suma = COB.reduce((q, k) => q + c[k[0]], 0);
  const bins = raw('stats.heightBins') ?? ['Hasta 4 m', '4 a 7 m', '7 a 10 m', '10 a 20 m', 'Más de 20 m'];

  caja.innerHTML = `<label class="nota" for="mun">${esc(t('stats.zone'))}</label><select id="mun" class="campo"><option value="zona">${esc(t('stats.allArea'))}</option>${nombres.map(x => `<option value="${x}"${x === elegido ? ' selected' : ''}>${x}</option>`).join('')}</select>${parcial ? `<p class="nota" style="margin-top:6px">${esc(t('stats.partialNote'))}</p>` : ''}
<dl class="cifras"><div><dt>${esc(t('stats.footprints'))}</dt><dd>${num(n)}</dd></div><div><dt>${esc(ce ? t('stats.popCensus') : t('stats.popSat'))}</dt><dd>${num(ce ? ce[0] : Math.round(d.poblacion_estimada_hrsl / 1000) * 1000)}</dd></div><div><dt>${esc(t('stats.streets'))}</dt><dd>${num(d.calles_km_total_vehicular)} km</dd></div><div><dt>${esc(t('stats.lowland'))}</dt><dd>${num(d.relieve.tierra_bajo_2m_km2)} km²</dd></div></dl>
${ce ? `<p class="nota">${t('stats.intercensalNote', { count: num(ce[1]), censo: enlace(F_CENSO, t('stats.census2020')), eic: enlace(F_EIC, t('stats.eic2025')) })}</p>` : ''}
<h3>${esc(t('stats.heightTitle'))}</h3>${barras([[bins[0], h.hasta_4_m], [bins[1], h['4_a_7_m']], [bins[2], h['7_a_10_m']], [bins[3], h['10_a_20_m']], [bins[4], h.mas_de_20_m]], h.hasta_4_m + h['4_a_7_m'] + h['7_a_10_m'] + h['10_a_20_m'] + h.mas_de_20_m, ['#e3bf85', '#dd9a5c', '#d06a48', '#a93a45', '#5b2550'])}<p class="nota">${esc(t('stats.heightNote', { assumed: num(o.supuesta), osm: num(o.osm), sat: num(o.satelite) }))}</p>
<h3>${esc(t('stats.yearlyTitle'))}</h3><div class="columnas" role="img" aria-label="${anios.map(k => `${k}: ${num(a[k] ?? 0)}`).join(', ')}">${anios.map(k => `<div><em>${num(a[k] ?? 0)}</em><b style="height:${((a[k] ?? 0) / mA * 84).toFixed(0)}px"></b><span>${k}</span></div>`).join('')}</div><p class="nota">${esc(t('stats.yearlyNote', { before: num(a['2016_o_antes']), unclear: num(a.sin_senal) }))}</p>
<h3>${esc(t('stats.knownUseTitle'))}</h3>${barras(Object.entries(u).filter(([k, v]) => CU[k] && v).sort((x, y) => y[1] - x[1]).map(([k, v]) => [U[CU[k]], v, PALETA.uso[CU[k]]]))}<p class="nota">${esc(t('stats.noUseNote', { pct: num(u.sin_dato / n * 100) }))}</p>
<h3>${esc(t('stats.landCoverTitle'))}</h3><div class="franja">${COB.sort((x, y) => c[y[0]] - c[x[0]]).map(([k, lbl, q]) => `<b style="flex:${c[k]};background:${q}" title="${esc(lbl)}"></b>`).join('')}</div><ul class="claves">${COB.map(([k, lbl, q]) => `<li><i style="background:${q}"></i>${esc(lbl)} <b>${num(c[k] / suma * 100)} %</b></li>`).join('')}</ul><p class="nota">${esc(t('stats.areaNote', { area: num(s) }))}</p>
<p class="nota" style="margin-top:14px">${esc(t('stats.footerNote'))}</p>`;
  caja.querySelector('#mun').addEventListener('change', e => { cifras(caja, e.target.value).then(() => caja.querySelector('#mun')?.focus()); });
}
