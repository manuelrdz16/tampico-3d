// Espectro de oleaje para el agua de Tampico 3D. MIT.
// Construye trenes de olas periódicos en un parche (retícula entera) a partir de un espectro
// JONSWAP con corrección TMA de fondo finito, más un mar de fondo opcional.
export const G = 9.81;
const TAU = Math.PI * 2;

// Hacia dónde VA el oleaje, en ejes locales (x este, z sur). rumbo = de dónde viene, en grados.
const hacia = (rumbo) => { const r = (rumbo + 180) * Math.PI / 180; return [Math.sin(r), -Math.cos(r)]; };

export const VIENTOS = {
  brisa: { U: 5, rumbo: 110, canal: 0, fondo: { H: 0.55, T: 6.2 }, romp: { H: 0.75, T: 6.2 } },
  norte: { U: 14, rumbo: 5, canal: 1, fondo: { H: 1.1, T: 8.0 }, romp: { H: 2.1, T: 7.6 } },
  calma: { U: 1.2, rumbo: 110, canal: 0, fondo: { H: 0.25, T: 7.0 }, romp: { H: 0.32, T: 7.0 } },
};
for (const v of Object.values(VIENTOS)) v.dir = hacia(v.rumbo);

// Tres parches de escalas inconmensurables, girados para que sus retículas nunca coincidan.
export const BANDAS = [
  { L: 409, min: 17, max: 135, giro: 0.41, prof: 11 },
  { L: 71.3, min: 2.7, max: 17, giro: -0.67, prof: 8 },
  { L: 11.7, min: 0.24, max: 2.7, giro: 1.13, prof: 3 },
];

export const omegaDe = (k, d) => Math.sqrt(G * k * Math.tanh(Math.min(20, k * d)));
export function kDe(w, d) { let k = Math.max(w * w / G, w / Math.sqrt(G * d)); for (let i = 0; i < 8; i++) { const th = Math.tanh(Math.min(20, k * d)), f = G * k * th - w * w, df = G * th + G * k * d * (1 - th * th); k = Math.max(1e-6, k - f / df); } return k; }

function jonswap(w, U, F, d) {
  const wpD = 22 * Math.cbrt(G * G / (U * F)), wpM = 0.855 * G / U, des = wpD < wpM;
  const wp = Math.max(wpD, wpM), al = des ? 0.0081 : 0.076 * Math.pow(U * U / (F * G), 0.22), gam = des ? 1 : 3.3;
  const s = w < wp ? 0.07 : 0.09, r = Math.exp(-((w - wp) ** 2) / (2 * s * s * wp * wp));
  const wh = w * Math.sqrt(d / G), tma = wh <= 1 ? 0.5 * wh * wh : wh < 2 ? 1 - 0.5 * (2 - wh) ** 2 : 1;
  return al * G * G * Math.pow(w, -5) * Math.exp(-1.25 * Math.pow(wp / w, 4)) * Math.pow(gam, r) * tma;
}
const mardefondo = (w, H, T) => { const wp = TAU / T, s = 0.1 * wp; return (H * H / 16) / (s * Math.sqrt(TAU)) * Math.exp(-((w - wp) ** 2) / (2 * s * s)); };

// Integra elevación (m0) y pendiente (m2) del espectro entre dos números de onda.
function momentos(k0, k1, d, S, n = 10) { const w0 = omegaDe(k0, d), w1 = omegaDe(k1, d), dw = (w1 - w0) / n; let m0 = 0, m2 = 0; for (let i = 0; i < n; i++) { const w = w0 + (i + 0.5) * dw, e = S(w) * dw, k = kDe(w, d); m0 += e; m2 += e * k * k; } return [m0, m2]; }

const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Desviación angular con reparto cos^2s(θ/2), por inversión numérica.
function abanico(s, u) { const N = 64; let tot = 0; const c = []; for (let i = 0; i < N; i++) { const th = -Math.PI + (i + 0.5) * TAU / N; tot += Math.pow(Math.cos(th / 2) ** 2, s); c.push(tot); } let i = 0; while (i < N - 1 && c[i] < u * tot) i++; const a = i ? c[i - 1] : 0; return -Math.PI + (i + (u * tot - a) / (c[i] - a)) * TAU / N; }

/** Olas de una banda. Devuelve datos planos [nx, nz, amplitud, fase] y omegas (doble precisión). */
export function olasDe(viento, ib, n, alcanceMax) {
  const v = VIENTOS[viento], b = BANDAS[ib], rnd = azar(977 * (ib + 1) + 31), d = b.prof, ang = Math.atan2(v.dir[1], v.dir[0]);
  const datos = new Float32Array(n * 4), omega = new Float64Array(n), fase = new Float64Array(n);
  const k0 = TAU / b.max, k1 = TAU / b.min, wp = Math.max(22 * Math.cbrt(G * G / (v.U * alcanceMax)), 0.855 * G / v.U);
  const nf = ib === 0 ? Math.round(n * 0.3) : 0, nv = n - nf; // parte del cupo es mar de fondo
  let i = 0;
  const poner = (k, th, a) => {
    const c = Math.cos(b.giro), s = Math.sin(b.giro), x = Math.cos(th) * k, z = Math.sin(th) * k; // mundo -> retícula (misma rotación que el sombreador)
    let nx = Math.round((c * x + s * z) * b.L / TAU), nz = Math.round((-s * x + c * z) * b.L / TAU); if (!nx && !nz) nx = 1;
    const kk = Math.hypot(nx, nz) * TAU / b.L; datos[i * 4] = nx; datos[i * 4 + 1] = nz; datos[i * 4 + 2] = a; omega[i] = omegaDe(kk, d); fase[i] = rnd() * TAU; i++;
  };
  for (let j = 0; j < nv; j++) {
    const a = k0 * Math.pow(k1 / k0, j / nv), bb = k0 * Math.pow(k1 / k0, (j + 1) / nv), [m0] = momentos(a, bb, d, (w) => jonswap(w, v.U, alcanceMax, d), 6);
    const k = a * Math.pow(bb / a, rnd()), w = omegaDe(k, d), s = Math.max(1.6, 11 * Math.pow(Math.max(1, w / wp), -1.6));
    poner(k, ang + abanico(s, (j * 0.6180339887 + rnd() * 0.12) % 1), Math.sqrt(2 * m0));
  }
  for (let j = 0; j < nf; j++) { const w = TAU / v.fondo.T * (0.86 + 0.28 * (j + 0.5) / nf); poner(kDe(w, d), ang + (rnd() - 0.5) * 0.7, Math.sqrt(2 * mardefondo(w, v.fondo.H, v.fondo.T) * 0.28 * TAU / v.fondo.T / nf)); }
  return { datos, omega, fase, n };
}

/** Factor de amplitud por banda para 9 valores de alcance normalizado (raíz de fetch). */
export function amplitudes(viento, alcanceMax, salida = new Float32Array(27)) {
  const v = VIENTOS[viento];
  BANDAS.forEach((b, ib) => {
    const k0 = TAU / b.max, k1 = TAU / b.min, q = ib === 0 ? 0 : 1, m = (F, f) => { const r = momentos(k0, k1, b.prof, (w) => jonswap(w, v.U, F, b.prof) + (ib === 0 ? f * mardefondo(w, v.fondo.H, v.fondo.T) : 0), 24); return r[q]; };
    const ref = m(alcanceMax, 1);
    for (let i = 0; i < 9; i++) { const x = i / 8, F = Math.max(25, x * x * alcanceMax), f = Math.min(1, Math.max(0, (x - 0.55) / 0.35)); salida[i * 3 + ib] = Math.min(1.15, Math.sqrt(m(F, f * f) / ref)); }
  });
  return salida;
}

/** Pendiente cuadrática media total de Cox y Munk (1954) y la que ya resuelven las bandas. */
export function pendientes(viento, alcanceMax) {
  const v = VIENTOS[viento], total = 0.003 + 0.00512 * v.U; let res = 0;
  for (const b of BANDAS) res += momentos(TAU / b.max, TAU / b.min, b.prof, (w) => jonswap(w, v.U, alcanceMax, b.prof), 24)[1];
  return { total, resuelta: res, capilar: Math.max(total * 0.22, total - res) };
}
