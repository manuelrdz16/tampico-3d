// Tarjeta de la ruta elegida. Vive aparte de la ficha de lugares: subirla o bajarla nunca borra el trazo; solo lo hace "Quitar".
import { icono } from './iconos.js';
import { TIPOS, renglon, detalleRuta, extremos } from './rutas.js';
import { esc } from './ficha.js';
const PASOS = ['baja', 'media', 'alta'];
export class TarjetaRuta {
  /** abrirLista: abre el panel de rutas. alCambiar(n | null): la interfaz se entera de que hay o no hay ruta */
  constructor({ api, chico, alCambiar }) {
    Object.assign(this, { api, chico, alCambiar }); this.r = null; this.serie = null; this.elige = null; this.alto = 'media'; this.ver = 'iv'; this.ajustada = false;
    const e = this.e = document.createElement('section'); e.className = 'transporte'; e.hidden = true; e.tabIndex = -1; e.setAttribute('aria-label', 'Ruta de transporte'); document.querySelector('.ficha').after(e);
    e.addEventListener('click', ev => { const b = ev.target.closest('[data-tr]'); if (!b) return; const a = b.dataset.tr; if (a === 'quitar') this.quitar(); else if (a === 'alto') this.poner(this.alto === 'baja' ? 'media' : 'baja'); else if (a === 'mas') this.poner(this.alto === 'alta' ? 'media' : 'alta'); else if (a === 'toda') { this.ajustada = true; this.encuadrar(); } else if (a === 'i' || a === 'v') this.sentido(a); });
    for (const t of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) api.mapa.on(t, ev => { if (ev.originalEvent) this.ajustada = false; });
    this.arrastre(); addEventListener('resize', () => { if (this.ajustada && this.r) this.encuadrar(0); });
  }
  get hay() { return !!this.r; }
  /** Enseña una ruta. serie: { t, l } con las que comparten calle o búsqueda, para pasar de una a otra */
  mostrar(n, { serie, vuela = true } = {}) {
    const R = this.api.rutas, r = R.por.get(String(n)); if (!r) return false; if (serie !== undefined) this.serie = serie; if (this.serie && !this.serie.l.includes(r)) this.serie = null; if (this.r !== r) this.ver = 'iv';
    this.r = r; this.elige = null; if (this.alto === 'baja' || this.e.hidden) this.alto = 'media'; const c = R.elegir(r.n, this.ver); this.api.holgura(!!c); this.pintar(); this.alCambiar(r.n); if (c && vuela) { this.ajustada = true; this.encuadrar(); } return !!c;
  }
  /** Se tocó una calle con rutas. Si ya hay una elegida se queda dibujada hasta que se escoja otra */
  calle(l) {
    if (!this.r) { if (l.length === 1) return this.mostrar(l[0].n, { serie: null }); this.elige = l; this.serie = null; this.alto = 'media'; this.pintar(); this.alCambiar(null); return; }
    this.serie = l.length === 1 && l[0] === this.r ? null : { t: l.length === 1 ? 'Por la calle que tocaste pasa' : `Por la calle que tocaste pasan ${l.length}`, l }; if (this.alto === 'baja') this.alto = 'media'; this.pintar(); if (this.ajustada) this.encuadrar();
  }
  /** Tocar un sentido lo deja solo; tocarlo otra vez regresa a los dos */
  sentido(a) { this.ver = this.ver === a ? 'iv' : a; this.api.rutas.elegir(this.r.n, this.ver); for (const b of this.e.querySelectorAll('[data-tr="i"],[data-tr="v"]')) b.setAttribute('aria-pressed', String(this.ver.includes(b.dataset.tr))); }
  quitar() { const h = this.r || this.elige; this.r = this.serie = this.elige = null; this.alto = 'media'; this.ver = 'iv'; this.e.hidden = true; this.e.innerHTML = ''; this.api.rutas.elegir(null); this.api.holgura(false); if (h) this.alCambiar(null); }
  poner(alto) {
    if (alto === this.alto) return; this.alto = alto; const e = this.e; e.dataset.alto = alto; e.scrollTop = 0; const b = e.querySelector('[data-tr="alto"]'); if (b) { b.setAttribute('aria-expanded', String(alto !== 'baja')); b.setAttribute('aria-label', alto === 'baja' ? 'Subir la tarjeta' : 'Bajar la tarjeta'); } const m = e.querySelector('[data-tr="mas"]'); if (m) m.setAttribute('aria-expanded', String(alto === 'alta'));
    if (this.ajustada && this.r) this.encuadrar(500);
  }
  pintar() {
    const e = this.e, r = this.r, baja = this.alto === 'baja', flecha = `<button type="button" class="tr-flecha" data-tr="alto" aria-expanded="${!baja}" aria-label="${baja ? 'Subir' : 'Bajar'} la tarjeta">${icono('bajar')}</button>`; e.dataset.alto = this.alto; e.hidden = false; e.scrollTop = 0;
    if (!r) { const l = this.elige; e.innerHTML = `<div class="tr-cab"><h2>Pasan ${l.length} rutas</h2><button type="button" class="cerrar" data-tr="quitar" aria-label="Cerrar">${icono('cerrar')}</button></div><p class="nota">Elige una para ver su recorrido completo.</p><ul class="lista">${l.map(renglon).join('')}</ul>`; return; }
    const x = extremos(r), [, color, claro] = TIPOS[r.tipo], sen = (k, t, a, c) => `<button type="button" data-tr="${k}" aria-pressed="${this.ver.includes(k)}" style="--c:${c}"><i></i><span><b>${t}</b> ${a}</span></button>`;
    e.innerHTML = `<div class="tr-cab"><span class="num-ruta" style="background:${color}">${r.n}</span><h2>${esc(r.nombre)}</h2>${flecha}</div><div class="tr-cuerpo">${x.vuelta ? `<div class="tr-sentido" role="group" aria-label="Sentido que se ve">${sen('i', 'Ida', `hacia ${esc(x.b)}`, color)}${sen('v', 'Vuelta', `hacia ${esc(x.a)}`, claro)}</div>` : `<p class="nota tr-nota">${r.nivel ? 'Circuito: sale y regresa al mismo punto. Las flechas marcan el sentido.' : 'Sin recorrido en el mapa. En Detalles vienen sus terminales.'}</p>`}
${this.serie ? `<div class="tr-serie"><p class="nota">${esc(this.serie.t)}</p><div class="tr-tira">${this.serie.l.map(o => `<button type="button" data-ruta="${o.n}" data-serie aria-label="Ruta ${o.n}, ${esc(o.nombre)}"${o === r ? ' aria-current="true"' : ''} style="--c:${TIPOS[o.tipo][1]}"><b>${o.n}</b></button>`).join('')}</div></div>` : ''}
<div class="tr-botones"><button type="button" data-abrir="rutas">${icono('lista')}<span>Lista</span></button><button type="button" data-tr="toda"${r.nivel ? '' : ' disabled'}>${icono('encuadre')}<span>Ver toda</span></button><button type="button" data-tr="mas" aria-expanded="${this.alto === 'alta'}">${icono('acerca')}<span>Detalles</span></button><button type="button" data-tr="quitar">${icono('cerrar')}<span>Quitar</span></button></div><div class="tr-mas">${detalleRuta(r)}</div></div>`;
    const t = e.querySelector('[aria-current]'); if (t) { const c = t.parentElement; c.scrollLeft = t.offsetLeft - c.offsetLeft - c.clientWidth / 2 + t.offsetWidth / 2; }
  }
  /** Zona del mapa que nadie tapa, en pixeles: [izquierda, arriba, derecha, abajo] */
  libre() {
    const W = innerWidth, H = innerHeight, q = s => document.querySelector(s), c = this.e.getBoundingClientRect(), caja = s => { const b = q(s)?.getBoundingClientRect(); return b?.width ? b : null; }, marca = caja('.marca'), dock = caja('.dock'), panel = caja('.panel'), ctrl = caja('.controles');
    if (this.chico.matches) return [30, (marca?.bottom ?? 60) + 34, W - 66, (c.height ? c.top : dock?.top ?? H - 63) - 26]; const iz = Math.max(panel?.right ?? 0, dock?.right ?? 0, marca && !panel ? marca.right : 0) + 34, de = (c.width ? Math.min(c.left, ctrl?.left ?? W) : ctrl?.left ?? W) - 34; return de - iz > 200 ? [iz, 44, de, H - 60] : [34, 44, W - 80, H - 60];
  }
  /** Acomoda la vista para que la ruta entera quepa en la zona libre */
  encuadrar(ms = 1300) {
    const c = this.api.rutas.caja(this.r?.n); if (!c) return; const W = innerWidth, H = innerHeight, [x0, y0, x1, y1] = this.libre(), my = l => (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360))) / 360, a = (c[0][0] + 180) / 360, b = (c[1][0] + 180) / 360, u = my(c[1][1]), v = my(c[0][1]);
    const z = Math.min(15.5, Math.log2(Math.min(Math.max(80, x1 - x0) / (b - a), Math.max(80, y1 - y0) / (v - u)) / 512)), k = 512 * 2 ** z, mx = (a + b) / 2 - ((x0 + x1) / 2 - W / 2) / k, m = (u + v) / 2 - ((y0 + y1) / 2 - H / 2) / k; this.api.volar([mx * 360 - 180, 360 / Math.PI * Math.atan(Math.exp((180 - m * 360) * Math.PI / 180)) - 90, z, 0, 0], ms);
  }
  /** En el teléfono la tarjeta se sube y se baja con el dedo desde su encabezado */
  arrastre() {
    const e = this.e; let y0 = null, dy = 0; e.addEventListener('pointerdown', ev => { if (!this.chico.matches || !this.r || !ev.target.closest('.tr-cab') || ev.target.closest('button')) return; y0 = ev.clientY; dy = 0; try { e.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } });
    e.addEventListener('pointermove', ev => { if (y0 === null) return; dy = ev.clientY - y0; e.style.transform = `translateY(${Math.max(-24, Math.min(dy, e.offsetHeight - 40))}px)`; });
    const fin = ev => { if (y0 === null) return; y0 = null; e.style.transform = ''; const i = PASOS.indexOf(this.alto); if (ev.type === 'pointercancel') return; if (Math.abs(dy) < 7) { if (this.alto === 'baja') this.poner('media'); } else if (dy > 26) this.poner(PASOS[Math.max(0, dy > 200 ? 0 : i - 1)]); else if (dy < -26) this.poner(PASOS[Math.min(2, i + 1)]); };
    e.addEventListener('pointerup', fin); e.addEventListener('pointercancel', fin);
  }
}
