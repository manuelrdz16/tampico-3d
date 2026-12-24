// Por dónde andan los barcos y los aviones. El canal sigue el centro del río medido sobre la orilla del dato; carriles, horarios y rutas en el mar son inventados.
export const CANAL = [[20000, -8000], [14110, -6822], [11190, -6119], [9439, -5693], [8972, -5579], [8506, -5464], [8039, -5350], [7572, -5235], [7105, -5125], [6873, -5062], [6649, -4975], [6430, -4876], [6218, -4763], [6012, -4639], [5787, -4558], [5558, -4484], [5345, -4374], [5132, -4263], [4918, -4154], [4704, -4045], [4513, -3901], [4326, -3751], [4112, -3643], [3918, -3502], [3719, -3368], [3516, -3240], [3313, -3111], [3114, -2977], [2940, -2811], [2771, -2640], [2619, -2455], [2483, -2256], [2351, -2056], [2239, -1843], [2149, -1621], [2089, -1388], [2040, -1153], [2005, -915], [1977, -676], [1955, -437], [1974, -198], [1996, 41], [2008, 281], [1965, 516], [1830, 714], [1637, 854], [1412, 938], [1179, 997], [940, 983], [703, 943], [467, 898], [235, 836], [9, 755], [-217, 673], [-442, 590], [-665, 500], [-892, 420], [-1117, 336], [-1345, 261]];
const TAU = Math.PI * 2;
export const cortar = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
/** Curva suave (Catmull-Rom centrípeta por tramos) muestreada cada `paso` metros. Contesta posición, rumbo y curvatura a una distancia s. */
export class Ruta {
  constructor(P, { cerrada = false, paso = 25 } = {}) {
    this.cerrada = cerrada; const n = P.length, q = i => cerrada ? P[(i + n) % n] : P[Math.min(n - 1, Math.max(0, i))], M = [], D = P[0].length;
    for (let i = 0; i < (cerrada ? n : n - 1); i++) { const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(1, Math.round(L / paso)), h = (u, v) => Math.max(1e-3, Math.sqrt(Math.hypot(v[0] - u[0], v[1] - u[1]))), t0 = 0, t1 = t0 + (a === b ? h(b, c) : h(a, b)), t2 = t1 + h(b, c), t3 = t2 + (c === d ? h(b, c) : h(c, d));
      for (let j = 0; j < k; j++) { const t = t1 + (t2 - t1) * j / k, o = []; for (let e = 0; e < D; e++) { const A = a === b ? 2 * b[e] - c[e] : a[e], E = c === d ? 2 * c[e] - b[e] : d[e], A1 = (t1 - t) / (t1 - t0) * A + (t - t0) / (t1 - t0) * b[e], A2 = (t2 - t) / (t2 - t1) * b[e] + (t - t1) / (t2 - t1) * c[e], A3 = (t3 - t) / (t3 - t2) * c[e] + (t - t2) / (t3 - t2) * E, B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; o.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2); } M.push(o); } }
    M.push(cerrada ? M[0] : [...P[n - 1]]); this.M = M; this.S = new Float64Array(M.length); for (let i = 1; i < M.length; i++) this.S[i] = this.S[i - 1] + Math.hypot(M[i][0] - M[i - 1][0], M[i][1] - M[i - 1][1]); this.L = this.S[M.length - 1];
  }
  i(s) { const S = this.S; let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } return a; }
  norma(s) { return this.cerrada ? ((s % this.L) + this.L) % this.L : Math.min(this.L, Math.max(0, s)); }
  punto(s) { s = this.norma(s); const i = this.i(s), a = this.M[i], b = this.M[i + 1], t = (s - this.S[i]) / Math.max(1e-6, this.S[i + 1] - this.S[i]); return a.map((v, j) => v + (b[j] - v) * t); }
  /** { x, z, h, k } con h rumbo (0 = norte, a la derecha crece) y k curvatura. lado: metros a estribor. */
  en(s, lado = 0, e = 14) { const p = this.punto(s), a = this.punto(s - e), b = this.punto(s + e), h = Math.atan2(b[0] - a[0], -(b[1] - a[1])), h0 = Math.atan2(p[0] - a[0], -(p[1] - a[1])), h1 = Math.atan2(b[0] - p[0], -(b[1] - p[1])), k = cortar(h1 - h0) / e; return { x: p[0] + Math.cos(h) * lado, z: p[1] + Math.sin(h) * lado, h, k: Number.isFinite(k) ? k : 0, p }; }
  /** Distancia s del punto de la ruta más cercano a (x, z) */
  cerca(x, z) { let m = 0, d = 1e18; for (let i = 0; i < this.M.length; i++) { const q = (this.M[i][0] - x) ** 2 + (this.M[i][1] - z) ** 2; if (q < d) { d = q; m = i; } } return this.S[m]; }
}
