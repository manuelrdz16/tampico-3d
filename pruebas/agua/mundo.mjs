// Geografía sintética para el banco del agua: costa con escolleras, río que se angosta, laguna y canal.
import * as THREE from 'three';
export const LADO = 6400, M = LADO / 2, FMAX = 40000;
const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return Math.hypot(x - a - u * t, z - b - v * t); };
export const costa = (z) => 1400 + 60 * Math.sin(z / 900) + 14 * Math.sin(z / 170), rioZ = (x) => 900 + 220 * Math.sin(x / 900), rioA = (x) => 150 - 55 * Math.exp(-(((x + 600) / 420) ** 2));
export const ESC = [{ x1: 1380, z1: 1065, x2: 2350, z2: 960 }, { x1: 1380, z1: 1375, x2: 2350, z2: 1270 }];
const PENDR = (x) => Math.cos(Math.atan(220 / 900 * Math.cos(x / 900)));
export function sd(x, z) { // >0 dentro del agua, metros
  const mar = x - costa(z), rio = x < 1500 ? (rioA(x) - Math.abs(z - rioZ(x))) * PENDR(x) : -1e3;
  const dx = x + 600, dz = z + 600, r = Math.hypot(dx, dz * 1.25), a = Math.atan2(dz, dx), lag = 430 * (1 + 0.14 * Math.sin(2 * a + 1) + 0.09 * Math.sin(3 * a) + 0.04 * Math.sin(7 * a)) - r, isla = Math.hypot(x + 720, z + 690) - 45;
  const canal = z > -600 && z < 800 ? 16 - Math.abs(x + 560 - 20 * Math.sin(z / 160)) : -1e3;
  let w = Math.max(mar, rio, Math.min(lag, isla), canal); for (const e of ESC) w = Math.min(w, seg(x, z, e.x1, e.z1, e.x2, e.z2) - 7); return w;
}
function textura(w, h, f) { const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.set(f(-M + (i + 0.5) * LADO / w, -M + (j + 0.5) * LADO / h), (j * w + i) * 4); const t = new THREE.DataTexture(d, w, h); t.needsUpdate = true; return t; }
const alc = (x, z, bx, bz) => { let F = 0; for (let k = 0; k < 140; k++) { const s = 16 * Math.pow(1.045, k), X = x + bx * (F + s), Z = z + bz * (F + s); if (X > M) return 255; if (Math.abs(Z) > M || X < -M) { if (X > costa(Z)) return 255; break; } if (sd(X, Z) < 0) break; F += s; } return Math.round(255 * Math.min(1, Math.sqrt(F / FMAX))); };
export function texturas() {
  const e = VEC(112), n = VEC(350);
  const campo = textura(400, 400, (x, z) => { const s = sd(x, z); return s <= -8 ? [0, 0, 0, 0] : [Math.max(0, Math.min(255, s)), alc(x, z, ...e), alc(x, z, ...n), Math.round(255 * Math.min(1, (s + 8) / 16))]; });
  const flujo = textura(400, 400, (x, z) => { let vx = 0, vz = 0, r = 0; if (x < 1500 && Math.abs(z - rioZ(x)) < rioA(x) + 20) { const t = Math.atan(220 / 900 * Math.cos(x / 900)); vx = Math.cos(t); vz = Math.sin(t); r = 0.62 * 100 / rioA(x) * Math.max(0, 1 - ((z - rioZ(x)) / rioA(x)) ** 4 * 0.8); } else if (x >= 1500) { const q = Math.hypot(x - 1500, z - 1120), s = Math.exp(-(((z - 1120) / (130 + Math.max(0, x - 2350) * 0.4)) ** 2)); vx = 1; vz = Math.max(-1, Math.min(1, (z - 1120) / 900)); const l = Math.hypot(vx, vz); vx /= l; vz /= l; r = 0.6 * s * Math.exp(-Math.max(0, q - 850) / 900); } return [Math.round((vx * 0.5 + 0.5) * 255), Math.round((-vz * 0.5 + 0.5) * 255), Math.round(Math.min(1, r) * 255), 255]; });
  const color = textura(256, 256, (x, z) => { const mar = Math.max(0, Math.min(1, (x - costa(z)) / 900)), pl = x > 1300 ? Math.exp(-(((z - 1130 - (x - 2300) * -0.12) / (150 + Math.max(0, x - 2000) * 0.35)) ** 2)) * Math.exp(-Math.max(0, x - 2300) / 1100) : 0, rio = x < 1450 && Math.abs(z - rioZ(x)) < 330, m = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t); let c = rio ? [116, 108, 76] : x > 1200 ? m(m([112, 124, 100], [58, 101, 104], mar), [118, 111, 80], pl) : [82, 100, 66]; return [...c.map(Math.round), 255]; });
  return { campo, flujo, color, meta: { bboxLocal: [-M, -M, M, M], alcance_max_m: FMAX, gananciaVisor: 1 } };
}
function VEC(r) { const a = r * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; } // hacia de dónde viene el viento
// Malla por cuadros marchantes: teselas de agua y una de tierra
export function mallas(paso = 10, tes = 1600) {
  const agua = [], T = LADO / tes, tierra = { position: [], index: [] };
  for (let tz = 0; tz < T; tz++) for (let tx = 0; tx < T; tx++) {
    const ox = -M + tx * tes, oz = -M + tz * tes, w = { position: [], index: [] }, n = tes / paso, V = new Float64Array((n + 1) ** 2); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) V[j * (n + 1) + i] = sd(ox + i * paso, oz + j * paso) || 1e-3;
    const mm = new Map(); const vert = (g, x, z, y, bx, bz, cache) => { if (cache) { const k = Math.round(x * 100) * 1e7 + Math.round(z * 100); let v = mm.get(k); if (v === undefined) { v = g.position.length / 3; mm.set(k, v); g.position.push(x, y, z); } return v; } g.position.push(x + bx, y, z + bz); return g.position.length / 3 - 1; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a * paso, b * paso, V[b * (n + 1) + a]]);
      for (const s of [1, -1]) { const pol = []; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (a[2] * s > 0) pol.push(a); if (a[2] * b[2] < 0) { const t = a[2] / (a[2] - b[2]); pol.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } if (pol.length < 3) continue; const g = s > 0 ? w : tierra, id = pol.map((q) => vert(g, q[0], q[1], s > 0 ? 0 : 0.55, ox, oz, s > 0)); for (let k = 1; k < id.length - 1; k++) g.index.push(id[0], id[k + 1], id[k]); } }
    if (w.index.length) agua.push({ clave: `${tx},${tz}`, geo: { position: new Float32Array(w.position), index: new Uint32Array(w.index) }, origen: { x: ox, z: oz }, lado: tes });
  }
  return { agua, tierra };
}
