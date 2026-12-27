// Tarjetas de detalle: monumento, edificio o punto buscado.
import { icono } from './iconos.js';
import { usos } from './capas.js';
import { mesDe } from './nombres.js';
import { t, raw, getIntlLocale } from './i18n/index.js';

export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = (n, d = 0) => Number(n).toLocaleString(getIntlLocale(), { maximumFractionDigits: d });
const seguro = u => /^https?:\/\//.test(u ?? '') ? u : null;
export const enlace = (u, tText) => seguro(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(tText)}</a>` : esc(tText);
export const dominio = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return t('common.source').toLowerCase(); } };
const cabeza = titulo => `<div class="cabeza"><h2>${esc(titulo)}</h2><button type="button" class="cerrar" data-cerrar aria-label="${esc(t('common.close'))}">${icono('cerrar')}</button></div>`;
const anio = f => f.id === 'piramide-las-flores' ? t('card.monument.centuryRange') : f.anio;
const cita = o => ` <span class="cita">${enlace(o.fuente, o.sitio)}</span>`;

export function tipoSitio(s) {
  const m = raw('siteTypes');
  return (s?.tipo && m?.[s.tipo]) || s?.t || '';
}

export function tipoLugar(k) {
  const m = raw('placeTypes');
  if (k && m?.[k]) return m[k];
  return k ? k.charAt(0).toUpperCase() + k.slice(1) : '';
}

export function deMonumento(f) {
  const est = f.altura_tipo !== 'publicada';
  const mon = raw(`monuments.${f.id}`) ?? {};
  const frase = mon.frase ?? f.frase;
  const medida = f.medida ? { t: mon.medida?.t ?? f.medida.t, v: mon.medida?.v ?? f.medida.v } : null;
  const nota = mon.nota ?? f.nota;
  const mira = f.mira?.map((m, i) => ({ ...m, v: mon.mira?.[i] ?? m.v }));
  const historia = f.historia ? { ...f.historia, v: mon.historia ?? f.historia.v } : null;
  const datos = f.datos?.map((d, i) => ({ ...d, t: mon.datos?.[i]?.t ?? d.t, v: mon.datos?.[i]?.v ?? d.v }));
  const heightNote = est
    ? esc(t('card.monument.estHeightNote'))
    : t('card.monument.pubHeightNote', { link: enlace(f.altura_fuente, dominio(f.altura_fuente)) });
  const quoteNote = t('card.monument.quoteSource', { link: enlace(f.fuente_frase, dominio(f.fuente_frase)) });

  return cabeza(f.nombre)
    + `<p class="frase">${esc(frase)}</p>`
    + `<dl class="datos"><dt>${esc(t('card.monument.year'))}</dt><dd>${esc(anio(f))}</dd>${medida ? `<dt>${esc(medida.t)}</dt><dd>${esc(medida.v)}</dd>` : ''}<dt>${esc(t('card.monument.height'))}</dt><dd>${num(f.altura_m, 1)} m${est ? ' ' + esc(t('common.approx')) : ''}</dd></dl>`
    + `<div class="acciones"><button type="button" class="boton claro" data-giro aria-pressed="false">${icono('giro')}${esc(t('card.monument.spin360'))}</button><button type="button" class="boton claro" data-cerca="${f.id}">${icono('lupa')}${esc(t('card.monument.closer'))}</button><button type="button" class="boton claro" data-ir="${f.id}">${f.id === 'puente-de-las-artes' ? icono('lancha') + esc(t('card.monument.goBoat')) : icono('auto') + esc(t('card.monument.goCar'))}</button></div>`
    + (datos ? `<details class="sobre"${matchMedia('(min-width: 721px)').matches ? ' open' : ''}><summary>${esc(t('card.monument.detailsSummary'))}</summary>` : '')
    + (mira?.length ? `<h3>${esc(t('card.monument.lookCloser'))}</h3><ul class="mira">${mira.map(m => `<li>${esc(m.v)}.${cita(m)}</li>`).join('')}</ul>` : '')
    + (historia ? `<h3>${esc(t('card.monument.history'))}</h3><p class="historia">${esc(historia.v)}${cita(historia)}</p>` : '')
    + (datos?.length ? `<h3>${esc(t('card.monument.facts'))}</h3><dl class="datos mas">${datos.map(d => `<dt>${esc(d.t)}</dt><dd>${esc(d.v)}${cita(d)}</dd>`).join('')}</dl></details>` : '')
    + (nota ? `<p class="nota">${esc(nota)}</p>` : '')
    + `<p class="nota">${heightNote}${quoteNote}</p>`;
}

export function deEdificio(e) {
  const U = usos();
  const a = e.anio ? (e.anio <= 2016 ? t('common.before2016') : String(e.anio)) : t('common.noData');
  const como = raw(`card.building.how.${e.fuente}`) ?? t('common.noData');
  return cabeza(e.nombre || (e.uso ? U[e.uso] : t('card.building.fallbackTitle')))
    + `<dl class="datos"><dt>${esc(t('card.building.height'))}</dt><dd>${num(e.altura, 1)} m${e.fuente === 1 ? '' : ' ' + esc(t('common.approx'))}</dd><dt>${esc(t('card.building.sourceHow'))}</dt><dd>${esc(como)}</dd><dt>${esc(t('card.building.use'))}</dt><dd>${esc(e.uso ? U[e.uso] : t('common.noData'))}</dd><dt>${esc(t('card.building.seenSince'))}</dt><dd>${esc(a)}</dd><dt>${esc(t('card.building.footprint'))}</dt><dd>${num(e.area)} m²</dd></dl>`
    + `<p class="nota">${esc(t('card.building.note'))}</p>`;
}

/** Comercio, servicio o lugar público. donde: colonia cercana, si se sabe */
export const deSitio = (s, donde) =>
  cabeza(s.n)
  + `<dl class="datos"><dt>${esc(t('card.site.whatIs'))}</dt><dd>${esc(tipoSitio(s))}</dd>${s.dir ? `<dt>${esc(t('card.site.address'))}</dt><dd>${esc(s.dir)}</dd>` : ''}${donde ? `<dt>${esc(t('card.site.zone'))}</dt><dd>${esc(t('card.site.near', { place: donde }))}</dd>` : ''}<dt>${esc(t('card.site.source'))}</dt><dd>${esc(s.f)}</dd><dt>${esc(t('card.site.date'))}</dt><dd>${esc(mesDe(s.mes))}</dd></dl>`
  + `<p class="nota">${esc(t('card.site.note'))}</p>`;

export const deLugar = l => cabeza(l.n) + `<p class="nota">${esc(tipoLugar(l.t))}</p>`;

/** Tienda: qué se sabe de su lugar y qué es aproximado */
export const deTienda = e => {
  const placed = e.p ? t('card.store.realFootprint') : (raw(`card.store.placed.${e.como}`) ?? '');
  const nota = e.nota ? (e.c === 'altama' || /Galerías Altama/.test(e.nota) ? t('card.store.altamaNote') : e.nota) : '';
  return cabeza(e.nombre)
    + `<dl class="datos">${e.dir ? `<dt>${esc(t('card.store.address'))}</dt><dd>${esc(e.dir)}</dd>` : ''}<dt>${esc(t('card.store.model'))}</dt><dd>${esc(t('card.store.approximate'))}</dd><dt>${esc(t('card.store.location'))}</dt><dd>${esc(placed)}</dd><dt>${esc(t('card.store.source'))}</dt><dd>${esc(e.fuente)}</dd></dl>`
    + (nota ? `<p class="nota">${esc(nota)}</p>` : '')
    + `<p class="nota">${esc(t('card.store.note'))}</p>`;
};
