// Vuelta de 360 grados alrededor de un lugar: encuadra según su tamaño, gira al llegar y se detiene en cuanto alguien toca el mapa.
// Medio ancho aproximado de cada monumento en metros (de su modelo) e inclinación de la cámara.
const TALLA = { catedral: [40, 62], 'kiosco-plaza-de-armas': [11, 56], 'aduana-maritima': [44, 64], 'edificio-la-luz': [30, 58], 'palacio-municipal': [38, 58], 'estacion-ferrocarril': [30, 60], 'puente-tampico': [265, 72], 'puente-de-las-artes': [112, 66], 'faro-ciudad-madero': [16, 68], 'espacio-cultural-metropolitano': [80, 64], 'rueda-tampico': [28, 68], 'estadio-tamaulipas': [105, 60], 'piramide-las-flores': [22, 60], 'iest-anahuac': [104, 58], 'uat-centro-sur': [92, 60] };
// Vista de cerca: rumbo hacia el que mira la fachada (de cada expediente), ancho que debe caber, distancia máxima a la fachada y lo que la fachada sale del centro, en metros
export const FRENTE = { catedral: [207, 30, 95, 24], 'kiosco-plaza-de-armas': [207, 24, 46, 5], 'aduana-maritima': [290, 48, 80, 40], 'edificio-la-luz': [346, 38, 72, 18], 'palacio-municipal': [105, 60, 78, 10], 'estacion-ferrocarril': [292, 34, 70, 14], 'puente-tampico': [110, 200, 470, 0], 'puente-de-las-artes': [196, 70, 64, 4], 'faro-ciudad-madero': [100, 14, 78, 4], 'espacio-cultural-metropolitano': [190, 90, 140, 15], 'rueda-tampico': [262, 50, 110, 14], 'estadio-tamaulipas': [109, 130, 190, 40], 'piramide-las-flores': [253, 30, 60, 12], 'iest-anahuac': [168, 46, 74, 12], 'uat-centro-sur': [352, 44, 74, 10] };
const ABIERTO = new Set(['puente-tampico', 'puente-de-las-artes', 'faro-ciudad-madero', 'rueda-tampico']); // sin edificios altos alrededor
const VEL = 7.5, FRENO = 1.2, TOPE = 600; // grados por segundo, segundos para tomar velocidad, segundos máximos seguidos
const FOV = Math.PI / 180 * 36.87;

export class Giro {
  constructor({ mapa, fps }) {
    this.mapa = mapa; this.fps = fps; this.activo = false; this.oyentes = []; this.turno = 0; this.puesto = false;
    const alto = () => this.detener(), c = mapa.getCanvasContainer(); for (const t of ['pointerdown', 'wheel', 'touchstart']) c.addEventListener(t, alto, { passive: true, capture: true });
    c.addEventListener('keydown', e => { if (/^(Arrow|[+=-]$)/.test(e.key)) alto(); }, true);
  }
  avisar() { for (const f of this.oyentes) f(this.activo); }
  /** Encuadre [lon, lat, zoom, inclinación, rumbo] con margen para la tarjeta */
  encuadre(f, tapaAbajo = 0) {
    const m = this.mapa, k = m.getContainer(), W = k.clientWidth, H = k.clientHeight, [r, p0] = TALLA[f.id] ?? [Math.max(20, f.altura_m), 60], libre = Math.max(200, H - tapaAbajo), P = p0 * Math.PI / 180;
    const alto = Math.max(f.altura_m, 1), S = Math.max(2 * r / Math.min(1, W / libre) * 1.15, alto * Math.sin(P) * 1.5 + r * Math.cos(P)) * 1.15; // metros que deben caber en el alto libre
    let mpp = S / libre, D = H / 2 / Math.tan(FOV / 2) * mpp; const piso = (ABIERTO.has(f.id) ? alto * .5 : Math.max(58, alto * 1.25)); // la cámara no baja de los techos vecinos
    if (D * Math.cos(P) < piso) { D = piso / Math.cos(P); mpp = D * Math.tan(FOV / 2) * 2 / H; }
    const zoom = Math.log2(78271.517 * Math.cos(f.centro[1] * Math.PI / 180) / mpp), sube = Math.min(libre * .5, alto * .5 * Math.sin(P) / mpp); // baja el centro para que el monumento quede a media altura
    return { vista: [...f.centro, Math.min(20.2, zoom), p0, m.getBearing()], margen: { top: Math.round(sube * 2), bottom: Math.round(tapaAbajo), left: 0, right: 0 } };
  }
  /** Vista baja y cercana, de frente a la fachada */
  cerca(f, tapaAbajo = 0) {
    const k = this.mapa.getContainer(), W = k.clientWidth, H = k.clientHeight, [az, ancho, tope, fondo] = FRENTE[f.id] ?? [180, 40, 90, 10], libre = Math.max(200, H - tapaAbajo), T = 2 * Math.tan(FOV / 2), alto = Math.max(6, f.altura_m), P = 78 * Math.PI / 180;
    const D = fondo + Math.min(tope, Math.max(26, alto * 1.2 / (T * libre / H), ancho * 1.12 / (T * W / H))), sube = alto * .42 + D / Math.tan(P), a = az * Math.PI / 180, lejos = sube * Math.tan(P) - D, lon = f.centro[0] - Math.sin(a) * lejos / (111320 * Math.cos(f.centro[1] * Math.PI / 180)), lat = f.centro[1] - Math.cos(a) * lejos / 110700; // el centro del mapa queda en el suelo, atrás del edificio
    const mpp = sube / Math.cos(P) * T / H; return { vista: [lon, lat, Math.log2(78271.517 * Math.cos(lat * Math.PI / 180) / mpp), 78, (az + 180) % 360], margen: { top: 0, bottom: Math.round(tapaAbajo), left: 0, right: 0 } };
  }
  /** Empieza a girar cuando termine el vuelo en curso */
  alLlegar() { const n = ++this.turno, ir = () => { if (n === this.turno) this.girar(); }; if (this.mapa.isMoving()) this.mapa.once('moveend', () => setTimeout(ir, 250)); else setTimeout(ir, 250); }
  girar() {
    if (this.activo) return; this.activo = true; const n = ++this.turno, m = this.mapa; let t0 = null, ant = 0; this.avisar();
    const paso = t => {
      if (n !== this.turno || !this.activo) return; t0 ??= ant = t; const dt = (t - ant) / 1000;
      if (document.hidden) ant = t; else if (dt >= .9 / this.fps()) { const s = (t - t0) / 1000; if (s > TOPE) return this.detener(); ant = t; m.jumpTo({ bearing: m.getBearing() + VEL * Math.min(dt, .1) * Math.min(1, s / FRENO) }); }
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  detener() { this.turno++; if (!this.activo) return; this.activo = false; this.avisar(); }
  /** Quita el margen de la tarjeta sin que salte la vista */
  soltarMargen() { const m = this.mapa, p = m.getPadding(); if (p.top || p.bottom) m.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 350 }); }
}
