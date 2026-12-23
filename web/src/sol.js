// Posición del sol (fórmulas de baja precisión de Meeus) y paleta de luz según su altura.
import { Color, Vector3 } from 'three';
const R = Math.PI / 180, LAT = 22.2159, LON = -97.8574, HUSO = -6;
/** dia: día del año 1..366, hora: hora local decimal. Devuelve altura y azimut en grados (azimut desde el norte, hacia el este). */
export function posicion(dia, hora) {
  const d = dia - 1 + (hora - HUSO) / 24 - .5 + 9496; // días desde J2000, tomando 2026
  const g = (357.529 + .98560028 * d) * R, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, ob = (23.439 - 3.6e-7 * d) * R;
  const ar = Math.atan2(Math.cos(ob) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(ob) * Math.sin(L)), gmst = (18.697374558 + 24.06570982441908 * d) % 24, H = (gmst * 15 + LON) * R - ar;
  const alt = Math.asin(Math.sin(LAT * R) * Math.sin(dec) + Math.cos(LAT * R) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(LAT * R) - Math.sin(LAT * R) * Math.cos(H));
  return { altura: alt / R, azimut: (az / R + 360) % 360 };
}
/** Vector unitario hacia el sol en el marco local (x este, y arriba, z sur) */
export function direccion(dia, hora, v = new Vector3()) { const { altura, azimut } = posicion(dia, hora), a = altura * R, z = azimut * R; return v.set(Math.cos(a) * Math.sin(z), Math.sin(a), -Math.cos(a) * Math.cos(z)); }
export function salidaPuesta(dia) { let s = null, p = null, a = posicion(dia, 3).altura; for (let h = 3; h < 23; h += 1 / 60) { const b = posicion(dia, h).altura; if (a < -.83 && b >= -.83) s = h; if (a >= -.83 && b < -.83) p = h; a = b; } return [s, p]; }
export const diaDelAnio = f => Math.floor((Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) - Date.UTC(f.getFullYear(), 0, 0)) / 864e5);

// altura del sol -> luz. suelo: factor que tiñe el mapa base; noche: 0..1 enciende ventanas y faroles
const T = [
  { h: -18, sol: '#7f97c9', f: .16, alto: '#050b1c', hor: '#16233a', amb: '#33476f', fa: .55, suelo: '#434a5c', noche: 1 },
  { h: -9, sol: '#7f97c9', f: .14, alto: '#0e1b3c', hor: '#33405f', amb: '#4a5d8c', fa: .7, suelo: '#4d5468', noche: 1 },
  { h: -3, sol: '#e58f6a', f: .3, alto: '#27406f', hor: '#c98a78', amb: '#7e88ad', fa: 1.2, suelo: '#7c7a93', noche: .85 },
  { h: 1.5, sol: '#ff9a56', f: 2.3, alto: '#4a74a8', hor: '#f3b083', amb: '#a5a6bd', fa: 2.0, suelo: '#c9aea4', noche: .35 },
  { h: 9, sol: '#ffc583', f: 3.3, alto: '#5f97cd', hor: '#f1dfc8', amb: '#c6c9d2', fa: 2.7, suelo: '#f3e0cd', noche: 0 },
  { h: 24, sol: '#ffe6c2', f: 3.2, alto: '#4f94d6', hor: '#dbe8ee', amb: '#c3d3e4', fa: 2.6, suelo: '#fdf6ec', noche: 0 },
  { h: 50, sol: '#fff4e2', f: 3.0, alto: '#3f8ad4', hor: '#cfe5f1', amb: '#c9dbec', fa: 2.2, suelo: '#ffffff', noche: 0 },
].map(o => ({ ...o, sol: new Color(o.sol), alto: new Color(o.alto), hor: new Color(o.hor), amb: new Color(o.amb), suelo: new Color(o.suelo) }));
export function nuevaLuz() { return { dir: new Vector3(), dirLuz: new Vector3(), sol: new Color(), fuerza: 1, alto: new Color(), hor: new Color(), amb: new Color(), fuerzaAmb: 1, suelo: new Color(), noche: 0, altura: 0, azimut: 0 }; }
export function luz(dia, hora, l = nuevaLuz()) {
  const p = posicion(dia, hora); l.altura = p.altura; l.azimut = p.azimut; direccion(dia, hora, l.dir);
  let i = 1; while (i < T.length - 1 && p.altura > T[i].h) i++; const a = T[i - 1], b = T[i], t = Math.min(1, Math.max(0, (p.altura - a.h) / (b.h - a.h)));
  for (const [k, o] of [['sol', 'sol'], ['alto', 'alto'], ['hor', 'hor'], ['amb', 'amb'], ['suelo', 'suelo']]) l[k].lerpColors(a[o], b[o], t);
  l.fuerza = a.f + (b.f - a.f) * t; l.fuerzaAmb = a.fa + (b.fa - a.fa) * t; l.noche = a.noche + (b.noche - a.noche) * t;
  // Con el sol bajo el horizonte alumbra la luna: una luz fría y alta, opuesta al sol
  if (l.dir.y > .03) l.dirLuz.copy(l.dir); else l.dirLuz.set(-l.dir.x * .6, .75, -l.dir.z * .6).normalize();
  if (l.dirLuz.y < .12) { l.dirLuz.y = .12; l.dirLuz.normalize(); }
  return l;
}
