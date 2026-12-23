// Eje y rasante del Puente Tampico, los mismos de monumentos/puente-tampico/modelo.mjs, para poder circular por arriba.
import { aLocal } from '../marco.js';
const TH = .6279997, R = 1145.92, S1 = -418.5, LC = 306, C = Math.cos(TH), S = Math.sin(TH), FV = 146.75, G = .0485; export const S0 = -957, SF = 800;
const O = aLocal(-97.8371445, 22.2284181);
export function eje(s) { if (s >= S1) return { x: O.x + s * C, z: O.z + s * S, a: TH }; const d = S1 - s, q = Math.min(d, LC), a = TH - q / R, e = Math.max(0, d - LC); return { x: O.x + S1 * C - R * (S - Math.sin(a)) - e * Math.cos(a), z: O.z + S1 * S - R * (Math.cos(a) - C) - e * Math.sin(a), a }; }
export function rasante(s) { const d = Math.abs(s); if (d <= FV) return 55 - s * s / 6046; let y = 55 - FV * FV / 6046 - (d - FV) * G; if (s < -912) y += (-912 - s) ** 2 * G / 120; if (s > 760) y += (s - 760) ** 2 * G / 160; return y; }
const CAJA = (() => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let s = S0; s <= SF; s += 20) { const p = eje(s); a = Math.min(a, p.x); b = Math.min(b, p.z); c = Math.max(c, p.x); d = Math.max(d, p.z); } return [a - 15, b - 15, c + 15, d + 15]; })();
/** Posición sobre el puente: { s, u, y, a } o null si no se está encima de su planta */
export function sobre(x, z) {
  if (x < CAJA[0] || z < CAJA[1] || x > CAJA[2] || z > CAJA[3]) return null; let s = (x - O.x) * C + (z - O.z) * S; for (let i = 0; i < 6; i++) { const p = eje(s); s += (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a); }
  if (s < S0 || s > SF) return null; const p = eje(s), u = -(x - p.x) * Math.sin(p.a) + (z - p.z) * Math.cos(p.a); return Math.abs(u) > 9 ? null : { s, u, a: p.a, y: rasante(s) + .06 };
}
/** Barreras del puente: el camellón al centro y la banqueta a la orilla. Mueve el auto y le quita la velocidad lateral. */
export function barreras(auto, vel) { const p = sobre(auto.x, auto.z); if (!p) return; const l = Math.sign(p.u) || 1, m = Math.abs(p.u), k = Math.min(5.5, Math.max(2.2, m)); if (k === m) return; const nx = -Math.sin(p.a), nz = Math.cos(p.a), d = (k - m) * l; auto.x += nx * d; auto.z += nz * d; const vn = vel.x * nx + vel.z * nz; if (vn * d < 0) { auto.golpe = Math.max(auto.golpe, Math.abs(vn)); vel.x -= vn * nx; vel.z -= vn * nz; } }
