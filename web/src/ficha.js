// Tarjetas de detalle: monumento, edificio o punto buscado.
import { icono } from './iconos.js';
import { USOS } from './capas.js';
import { mesDe } from './nombres.js';
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = (n, d = 0) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: d });
const seguro = u => /^https?:\/\//.test(u ?? '') ? u : null;
export const enlace = (u, t) => seguro(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
export const dominio = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'fuente'; } };
const cabeza = t => `<div class="cabeza"><h2>${esc(t)}</h2><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button></div>`;
const anio = f => f.id === 'piramide-las-flores' ? 'Entre 1000 y 1250' : f.anio;
const cita = o => ` <span class="cita">${enlace(o.fuente, o.sitio)}</span>`;
export function deMonumento(f) {
  const est = f.altura_tipo !== 'publicada';
  return cabeza(f.nombre) + `<p class="frase">${esc(f.frase)}</p><dl class="datos"><dt>Año</dt><dd>${esc(anio(f))}</dd>${f.medida ? `<dt>${esc(f.medida.t)}</dt><dd>${esc(f.medida.v)}</dd>` : ''}<dt>Altura</dt><dd>${num(f.altura_m, 1)} m${est ? ' aprox.' : ''}</dd></dl><div class="acciones"><button type="button" class="boton claro" data-giro aria-pressed="false">${icono('giro')}Girar 360</button><button type="button" class="boton claro" data-cerca="${f.id}">${icono('lupa')}De cerca</button><button type="button" class="boton claro" data-ir="${f.id}">${f.id === 'puente-de-las-artes' ? icono('lancha') + 'Ir en lancha' : icono('auto') + 'Ir en auto'}</button></div>${f.datos ? `<details class="sobre"${matchMedia('(min-width: 721px)').matches ? ' open' : ''}><summary>Detalles, historia y datos</summary>` : ''}${f.mira?.length ? `<h3>Mira de cerca</h3><ul class="mira">${f.mira.map(m => `<li>${esc(m.v)}.${cita(m)}</li>`).join('')}</ul>` : ''}${f.historia ? `<h3>Su historia</h3><p class="historia">${esc(f.historia.v)}${cita(f.historia)}</p>` : ''}${f.datos?.length ? `<h3>Datos</h3><dl class="datos mas">${f.datos.map(d => `<dt>${esc(d.t)}</dt><dd>${esc(d.v)}${cita(d)}</dd>`).join('')}</dl></details>` : ''}${f.nota ? `<p class="nota">${esc(f.nota)}</p>` : ''}<p class="nota">${est ? 'No hay altura publicada: se estimó con fotografías. ' : `Altura publicada en ${enlace(f.altura_fuente, dominio(f.altura_fuente))}. `}Fuente de la frase: ${enlace(f.fuente_frase, dominio(f.fuente_frase))}.</p>`;
}
const COMO = { 1: 'Medida en OpenStreetMap', 2: 'Estimación satelital de Google (2023)', 3: 'Supuesta, sin medición' };
export function deEdificio(e) {
  const a = e.anio ? (e.anio <= 2016 ? '2016 o antes' : String(e.anio)) : 'Sin dato';
  return cabeza(e.nombre || (e.uso ? USOS[e.uso] : 'Edificio')) + `<dl class="datos"><dt>Altura</dt><dd>${num(e.altura, 1)} m${e.fuente === 1 ? '' : ' aprox.'}</dd><dt>Cómo se sabe</dt><dd>${COMO[e.fuente] ?? 'Sin dato'}</dd><dt>Uso</dt><dd>${e.uso ? USOS[e.uso] : 'Sin dato'}</dd><dt>Visto desde</dt><dd>${a}</dd><dt>Huella</dt><dd>${num(e.area)} m²</dd></dl><p class="nota">La forma en planta es dato. El color, las ventanas y las puertas son dibujo.</p>`;
}
/** Comercio, servicio o lugar público. donde: colonia cercana, si se sabe */
export const deSitio = (s, donde) => cabeza(s.n) + `<dl class="datos"><dt>Qué es</dt><dd>${esc(s.t)}</dd>${s.dir ? `<dt>Dirección</dt><dd>${esc(s.dir)}</dd>` : ''}${donde ? `<dt>Zona</dt><dd>Cerca de ${esc(donde)}</dd>` : ''}<dt>Fuente</dt><dd>${esc(s.f)}</dd><dt>Fecha</dt><dd>${mesDe(s.mes)}</dd></dl><p class="nota">Puede haberse movido o cerrado desde entonces.</p>`;
export const deLugar = l => cabeza(l.n) + `<p class="nota">${esc(l.t.charAt(0).toUpperCase() + l.t.slice(1))}</p>`;
/** Tienda: qué se sabe de su lugar y qué es aproximado */
const COLOCADA = { huella: 'Sobre la huella del edificio más probable', local: 'Al frente de un edificio mayor', suelta: 'Junto a la calle, sin huella en los datos' };
export const deTienda = e => cabeza(e.nombre) + `<dl class="datos">${e.dir ? `<dt>Dirección</dt><dd>${esc(e.dir)}</dd>` : ''}<dt>Modelo</dt><dd>Aproximado</dd><dt>Lugar</dt><dd>${e.p ? 'Con la planta real del edificio' : COLOCADA[e.como]}</dd><dt>Fuente</dt><dd>${esc(e.fuente)}</dd></dl>${e.nota ? `<p class="nota">${esc(e.nota)}</p>` : ''}<p class="nota">La fachada, los colores y los autos son dibujo. El atlas no tiene relación con la marca.</p>`;
