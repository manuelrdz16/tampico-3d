// Presupuestos por nivel. 'media' está pensada para un iPhone.
export const NIVELES = {
  alta: { nombre: 'Alta', dpr: 2, sombra: 3072, radioDetalle: 4200, triangulos: 1500000, arboles: 22000, arbolesCerca: 1500, radioArboles: 2100, tinacos: true, fps: 40, radioMedio: 14000, cuartos: 130 },
  media: { nombre: 'Media', dpr: 1.6, sombra: 2048, radioDetalle: 2700, triangulos: 520000, arboles: 8000, arbolesCerca: 550, radioArboles: 1200, tinacos: true, fps: 30, radioMedio: 9000, cuartos: 32 },
  ligera: { nombre: 'Ligera', dpr: 1.15, sombra: 1024, radioDetalle: 1700, triangulos: 260000, arboles: 3000, arbolesCerca: 160, radioArboles: 700, tinacos: false, fps: 20, radioMedio: 6000, cuartos: 0 },
};
/** Nivel de arranque según el aparato. gpu: nombre de la tarjeta, si el navegador lo dice. */
export function automatica(gpu = '') {
  const tactil = matchMedia('(pointer: coarse)').matches, chica = Math.min(screen.width, screen.height) < 700, mem = navigator.deviceMemory ?? 8, nucleos = navigator.hardwareConcurrency ?? 4;
  if (mem <= 2 || nucleos <= 2 || /swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 'ligera';
  if (tactil || chica || mem <= 4 || /intel.*(uhd|hd) graphics|mali|adreno|powervr/i.test(gpu)) return 'media';
  return 'alta';
}
const guardada = () => { try { const g = localStorage.getItem('tampico3d.calidad'); return NIVELES[g] ? g : null; } catch { return null; /* sin almacenamiento */ } };
/** { nivel, manual }: manda lo que pide la dirección, luego lo que la persona eligió antes y al final el aparato. */
export function elegir(pedida, gpu) { const g = NIVELES[pedida] ? pedida : guardada(); return { nivel: g ?? automatica(gpu), manual: !!g }; }
export const guardar = c => { try { if (c) localStorage.setItem('tampico3d.calidad', c); else localStorage.removeItem('tampico3d.calidad'); } catch { /* */ } };
/** Nombre de la tarjeta gráfica. Solo se pregunta en computadoras: un teléfono arranca en media de todos modos. */
export function tarjeta() { if (!matchMedia('(pointer: fine)').matches) return ''; try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'), n = String(g?.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) ?? ''); return n; } catch { return ''; } }

/**
 * Ajusta la calidad a lo que el aparato puede, midiendo cuánto tarda cada cuadro. Sin DOM: se prueba con tiempos inventados (pruebas/calidad.mjs).
 * Baja por escalones: primero la resolución, de poco en poco hasta 0.65; luego refresca menos el reflejo y las sombras; al final cambia de nivel.
 * Sube un escalón a la vez y solo tras un buen rato holgado. Cada escalón recuerda cuántas veces no se sostuvo: la espera para volver a él se triplica cada vez, y volver a un nivel más alto pide el doble.
 * Lo que elige la persona manda: con nivel fijo no se mueve nada, salvo la resolución mientras maneja (libre = true).
 */
const ESCALAS = [1, .9, .8, .72, .65], ORDEN = ['alta', 'media', 'ligera'], VENTANA = 1300, MINIMO = 12, HOLGURA = 9000;
export class Regulador {
  constructor({ nivel, manual = false, alCambiar = () => { } }) { this.alCambiar = alCambiar; this.fijar(nivel, manual); }
  /** Empieza de nuevo desde un nivel */
  fijar(nivel, manual) {
    this.manual = manual; this.nivelBase = nivel; const desde = ORDEN.indexOf(nivel); this.libre = false; this.esc = [];
    for (const n of ORDEN.slice(desde)) { const primero = n === nivel; for (const e of ESCALAS) if (primero || e < .85) this.esc.push({ nivel: n, escala: e, ahorro: 0 }); if (n !== 'ligera') this.esc.push({ nivel: n, escala: .65, ahorro: 1 }, { nivel: n, escala: .65, ahorro: 2 }); }
    this.i = 0; this.fallas = this.esc.map(() => 0); this.piso = 0; this.reiniciar(); this.holgado = 0; this.prueba = null;
  }
  get estado() { return this.esc[this.i]; }
  reiniciar() { this.m = []; this.suma = 0; this.lentas = 0; }
  /** Al salir del manejo con nivel fijo, la resolución regresa a la que toca */
  soltar(libre) { if (this.libre === libre) return; this.libre = libre; this.reiniciar(); if (this.manual && !libre && this.i) { this.i = 0; this.alCambiar(this.estado); } }
  /** dt: ms desde el cuadro anterior. continuo: los cuadros van seguidos (se mueve la cámara); si no, esperado dice cada cuánto se piden. ignorar: hay teselas cargando o la pestaña estuvo oculta. */
  medir({ dt, continuo = true, esperado = 0, ignorar = false }) {
    if (this.manual && !this.libre) return; if (ignorar || !(dt > 0) || dt > 900) { if (dt > 900) this.reiniciar(); return; } if (continuo !== this.cont) { this.cont = continuo; this.reiniciar(); }
    this.m.push(dt); this.suma += dt; if (this.suma < VENTANA || this.m.length < MINIMO) return; const l = this.m.sort((a, b) => a - b), med = l[Math.floor(l.length * .55)]; this.m = []; this.suma = 0;
    const tope = Math.max(continuo ? 29 : Math.max(30, esperado * 1.45), this.piso * 1.3), limite = this.manual ? ESCALAS.length - 1 : this.esc.length - 1;
    if (this.prueba && continuo) { // ¿sirvió bajar? Un navegador que se limita a 30 cuadros no mejora por pintar menos: se devuelve la resolución
      const p = this.prueba; if (med > p.med * .93 && ++p.n >= 2) { this.prueba = null; if (med < 36) { this.piso = med; this.poner(p.i); return; } if (this.estado.escala > .65) { this.poner(Math.min(limite, this.esc.findIndex((e, k) => k > this.i && e.ahorro === 1) >>> 0)); return; } } else if (med <= p.med * .93) this.prueba = null; }
    if (med > tope) { this.holgado = 0; if (++this.lentas < 2 && med < tope * 1.8) return; this.lentas = 0; if (this.i >= limite) return; this.fallas[this.i] = Math.min(4, this.fallas[this.i] + 1); this.prueba ??= continuo ? { med, i: this.i, n: 0 } : null; this.poner(Math.min(limite, this.i + (med > tope * 1.8 ? 2 : 1))); return; }
    this.lentas = 0; if (!continuo) return; if (med > Math.max(19.5, this.piso * 1.12)) { this.holgado = 0; return; }
    this.holgado += VENTANA; if (this.holgado > 12000) this.fallas[this.i] = 0; if (!this.i) return; const sube = this.esc[this.i - 1], espera = HOLGURA * 3 ** Math.max(0, this.fallas[this.i - 1] - 1) * (sube.nivel !== this.estado.nivel ? 2 : 1); if (this.holgado >= espera) { this.holgado = 0; this.prueba = null; this.poner(this.i - 1); }
  }
  poner(i) { if (i === this.i || !this.esc[i]) return; this.i = i; this.reiniciar(); this.alCambiar(this.estado); }
}
