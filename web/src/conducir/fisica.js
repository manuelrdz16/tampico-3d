// Física de los vehículos. Sin mapa ni Three: se prueba sola en Node (pruebas/conducir.mjs).
// Metros, segundos y radianes. x este, z sur. Rumbo h: 0 = norte, crece hacia el este. Frente = (sen h, -cos h).
const lim = (x, a, b) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;
export const giroCorto = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Saca un círculo de los segmentos [ax,az,bx,bz,...] que toca. Mueve p y quita la velocidad que va contra ellos. Devuelve el golpe en m/s. */
export function chocar(p, r, segs, vel, rebote = .15, cuerpo = p) {
  let golpe = 0;
  for (let i = 0; i < segs.length; i += 4) {
    const ax = segs[i], az = segs[i + 1], ex = segs[i + 2] - ax, ez = segs[i + 3] - az, qx = p.x - ax, qz = p.z - az; if (Math.abs(qx) > 400) continue;
    const l2 = ex * ex + ez * ez, t = l2 > 0 ? lim((qx * ex + qz * ez) / l2, 0, 1) : 0, dx = qx - ex * t, dz = qz - ez * t, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
    const d = Math.sqrt(d2) || 1e-4, nx = dx / d, nz = dz / d, s = r - d; p.x += nx * s; p.z += nz * s; if (cuerpo !== p) { cuerpo.x += nx * s; cuerpo.z += nz * s; }
    const vn = vel.x * nx + vel.z * nz; if (vn < 0) { golpe = Math.max(golpe, -vn); vel.x -= vn * nx * (1 + rebote); vel.z -= vn * nz * (1 + rebote); }
  }
  return golpe;
}

/** Ángulo más corto entre un rumbo y una calle, que se puede tomar en los dos sentidos */
export const desvio = (v, h) => { const a = giroCorto(Math.atan2(v.dx, -v.dz) - h), b = giroCorto(a + Math.PI); return Math.abs(a) < Math.abs(b) ? a : b; };

// Velocidad máxima según la vía, en m/s: mayor, primaria, secundaria, local, andador, fuera de la calle
export const TOPES = [52, 44, 36, 26, 11, 13];
export class Auto {
  constructor() { Object.assign(this, { tipo: 'auto', x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, v: 0, volante: 0, rueda: 0, cabeceo: 0, balanceo: 0, lomo: 0, lado: 0, golpe: 0, derrape: 0 }); }
  poner(x, z, h, y = 0) { Object.assign(this, { x, z, h, y, vx: 0, vz: 0, v: 0, volante: 0, cabeceo: 0, balanceo: 0 }); }
  /** mando: { giro -1..1, gas 0..1, freno 0..1, mano }. mundo: { via, piso(x,z,y), muros, orillas, puente } */
  paso(dt, mando, mundo) {
    const via = mundo.via, enCalle = !!mundo.puente || !!via && via.d < via.w + 1.2, tope = Math.min(mundo.puente ? 40 : enCalle ? TOPES[via.c] : TOPES[5], mundo.limite ?? 99);
    let sx = Math.sin(this.h), sz = -Math.cos(this.h), v = this.vx * sx + this.vz * sz, l = this.vx * -sz + this.vz * sx; const v0 = v; // l > 0: se va hacia la derecha
    const { gas, freno } = mando;
    if (gas > 0) v += (v < 0 ? 9 : 12.5 * Math.max(0, 1 - (v / tope) ** 2)) * gas * dt;
    if (v > tope) v -= Math.min(v - tope, 13 * dt);
    if (freno > 0) v = v > .4 ? Math.max(0, v - 19 * freno * dt) : Math.max(-7, v - 6 * freno * dt);
    if (!gas && !freno) v -= Math.sign(v) * Math.min(Math.abs(v), (1.3 + .012 * v * v) * dt);
    v -= Math.sin(Math.atan(this.lomo)) * 9.81 * .35 * dt * (gas || Math.abs(v) > .6 ? 1 : 0); // las cuestas se sienten
    const cerrada = lim((Math.abs(mando.giro) - .35) / .65, 0, 1); if (v > 12) v -= cerrada * (v - 12) * 1.5 * dt; // al dar vuelta cerrada baja solo a una velocidad que sí gira
    // volante: a mayor velocidad, menos ángulo; límite de agarre lateral
    const maxA = .62 / (1 + Math.pow(Math.abs(v) / 10.5, 1.35)), meta = lim(mando.giro, -1, 1) * maxA; this.volante += (meta - this.volante) * (1 - Math.exp(-dt * 9));
    let r = v / 2.55 * Math.tan(this.volante); const agarre = mando.mano ? 18 : 13; if (Math.abs(r * v) > agarre) r = Math.sign(r) * agarre / Math.abs(v);
    if (mando.mano && Math.abs(v) > 4) r *= 1.35;
    // ayuda: con el volante suelto sigue la calle y busca su carril derecho
    if (enCalle && Math.abs(mando.giro) < .12 && v > 3) {
      const dif = desvio(via, this.h), dl = mundo.lejos ? desvio(mundo.lejos, this.h) : dif;
      if (Math.abs(dif) < .42) { const hh = this.h + dif, nx = Math.cos(hh), nz = Math.sin(hh), off = (this.x - via.x) * nx + (this.z - via.z) * nz, carril = via.w > 2.4 ? Math.min(via.w * .42, 2.6) : 0, k = lim(v / 9, .3, 1); r += lim((Math.abs(dl) < .9 ? dif * .9 + dl * 1.5 : dif * 2.4) + lim(carril - off, -2, 2) * .075, -.7, .7) * k; }
    }
    this.h = giroCorto(this.h + r * dt); this.rueda += v * dt / .34;
    // la carrocería gira y la velocidad la sigue según el agarre
    const wx = sx * v - sz * l, wz = sz * v + sx * l; sx = Math.sin(this.h); sz = -Math.cos(this.h); v = wx * sx + wz * sz; l = (wx * -sz + wz * sx) * Math.exp(-dt * (mando.mano ? 1.9 : 11)); this.derrape = Math.abs(l);
    const vel = { x: sx * v - sz * l, z: sz * v + sx * l }; this.x += vel.x * dt; this.z += vel.z * dt;
    // choques con dos círculos, adelante y atrás. Dentro de la calzada no estorban los edificios mal alineados.
    this.golpe = 0; const libre = via && via.d < Math.max(1, via.w * .72);
    if (mundo.puente) mundo.puente(this, vel); else for (const q of [1.25, -1.25]) { const p = { x: this.x + sx * q, z: this.z + sz * q }; if (!libre) this.golpe = Math.max(this.golpe, chocar(p, .98, mundo.muros, vel, .2, this)); if (!enCalle) this.golpe = Math.max(this.golpe, chocar(p, 1.3, mundo.orillas, vel, .1, this)); }
    this.vx = vel.x; this.vz = vel.z; this.v = vel.x * sx + vel.z * sz;
    // suelo bajo los ejes
    const a = mundo.piso(this.x + sx * 1.27, this.z + sz * 1.27, this.y), b = mundo.piso(this.x - sx * 1.27, this.z - sz * 1.27, this.y), i = mundo.piso(this.x + sz * .75, this.z - sx * .75, this.y), d = mundo.piso(this.x - sz * .75, this.z + sx * .75, this.y), kk = 1 - Math.exp(-dt * 14);
    this.y += ((a + b) / 2 - this.y) * kk; this.lomo += ((a - b) / 2.54 - this.lomo) * kk; this.lado += ((d - i) / 1.5 - this.lado) * kk;
    const ac = (this.v - v0) / dt; this.cabeceo += (lim(ac * .006, -.06, .05) - this.cabeceo) * (1 - Math.exp(-dt * 6)); this.balanceo += (lim(-r * v * .009, -.07, .07) - this.balanceo) * (1 - Math.exp(-dt * 6));
    return this;
  }
}

/** Lancha de fuera de borda de 7 m. Casco de planeo: arrastre con joroba, deriva al virar, y olas, viento y corriente del atlas. */
export class Lancha {
  constructor() { Object.assign(this, { tipo: 'lancha', x: 0, z: 0, y: 0, h: 0, u: 0, w: 0, r: 0, v: 0, vy: 0, cab: 0, vcab: 0, bal: 0, vbal: 0, golpe: 0, pantoque: 0, curva: 0, gas: 0, giro: 0 }); }
  poner(x, z, h) { Object.assign(this, { x, z, h, y: 0, u: 0, w: 0, r: 0, v: 0, vy: 0, cab: 0, vcab: 0, bal: 0, vbal: 0, curva: 0 }); }
  /** mundo: { ola(x,z), viento:{x,z,U}, corriente:{x,z}, hondo (m a la orilla), orillas, pilas } */
  paso(dt, mando, mundo) {
    this.gas += (mando.gas - this.gas) * (1 - Math.exp(-dt * 3)); this.giro += (lim(mando.giro, -1, 1) - this.giro) * (1 - Math.exp(-dt * 5)); // el motor tarda en responder
    let { u, w } = this; const ab = Math.abs(u), planea = suave(5, 10.5, u);
    u += (9.6 * this.gas - (mando.freno > 0 ? (u > .5 ? 6.5 : 2.6) * mando.freno : 0) - Math.sign(u) * (.055 * ab + (.0105 + .024 * (1 - planea) * suave(1.5, 6, ab)) * u * u)) * dt; if (u < -4.5) u = -4.5;
    if (mundo.hondo < 5 && u > 9) u -= (u - 9) * 1.8 * dt * (1 - mundo.hondo / 5); // junto a la orilla baja un poco, sin quedarse
    // guiñada: el chorro del motor y la quilla; a más velocidad, menos radio por comodidad
    const auto = suave(.2, 4, ab) * Math.min(1.05, 13 / Math.max(ab, 1)), rm = this.giro * (Math.sign(u || 1) * auto + .22 * this.gas); this.r += (rm - this.r) * (1 - Math.exp(-dt * 2.6));
    const vi = mundo.viento, sh = Math.sin(this.h), ch = Math.cos(this.h), deLado = vi.x * ch + vi.z * sh; this.r += deLado * vi.U * .00035 * (1 - planea) * dt * 6; // el viento abate la proa
    // al girar, la velocidad sigue recta y el casco derrapa
    const da = this.r * dt, u1 = u * Math.cos(da) + w * Math.sin(da), w1 = w * Math.cos(da) - u * Math.sin(da); this.h = giroCorto(this.h + da); u = u1; w = w1 * Math.exp(-dt * (1.5 + .16 * ab));
    const s = Math.sin(this.h), c = -Math.cos(this.h), vel = { x: s * u - c * w, z: c * u + s * w }; // derecha = (-c, s)
    const ab2 = .028 * (1 - .5 * planea); this.x += (vel.x + mundo.corriente.x + vi.x * vi.U * ab2) * dt; this.z += (vel.z + mundo.corriente.z + vi.z * vi.U * ab2) * dt;
    this.golpe = 0; for (const q of [2.1, -1.9]) { const p = { x: this.x + s * q, z: this.z + c * q }; this.golpe = Math.max(this.golpe, chocar(p, 1.15, mundo.orillas, vel, .25, this)); }
    for (const o of mundo.pilas ?? []) { const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz) || 1, R = o.r + (o.m ?? 2); if (d < R) { const nx = dx / d, nz = dz / d, vn = vel.x * nx + vel.z * nz; this.x = o.x + nx * R; this.z = o.z + nz * R; if (vn < 0) { this.golpe = Math.max(this.golpe, -vn); vel.x -= vn * nx * 1.3; vel.z -= vn * nz * 1.3; } } }
    u = vel.x * s + vel.z * c; w = vel.x * -c + vel.z * s; this.u = u; this.w = w; this.v = u; this.curva += ((ab > 1.5 ? this.r / Math.max(2, ab) : 0) - this.curva) * (1 - Math.exp(-dt * 1.1));
    // olas bajo proa, popa y bandas: el casco es un resorte amortiguado sobre ellas
    const pr = mundo.ola(this.x + s * 2.7, this.z + c * 2.7), po = mundo.ola(this.x - s * 2.6, this.z - c * 2.6), es = mundo.ola(this.x - c * 1, this.z + s * 1), bb = mundo.ola(this.x + c * 1, this.z - s * 1);
    const med = (pr + po + es + bb) / 4, yM = med + .17 * planea, dy = yM - this.y; this.vy += ((dy > -.15 ? dy * 46 : -9.81) - this.vy * (dy > -.15 ? 7.5 : .2)) * dt; this.y += this.vy * dt; // si la ola baja más rápido, la lancha vuela
    const trim = .115 * suave(2, 6.5, u) - .068 * suave(8, 14, u), cM = Math.atan2(pr - po, 5.3) * (1 - .35 * planea) + trim, bM = Math.atan2(es - bb, 2) * .7 - lim(this.r * u * .03, -.44, .44); // se inclina hacia adentro de la curva
    this.vcab += ((cM - this.cab) * 34 - this.vcab * 7) * dt; this.cab += this.vcab * dt; this.vbal += ((bM - this.bal) * 40 - this.vbal * 7) * dt; this.bal += this.vbal * dt;
    this.pantoque = Math.max(0, -this.vy) * suave(-.02, .12, med - this.y + .1) * suave(4, 11, ab); // golpe del casco al caer: levanta rocío
    return this;
  }
}

/** Oleaje del sombreador evaluado en un punto. Mismos trenes, giros, fases y atenuación que el agua que se ve. */
export class Oleaje {
  constructor(bandas) { this.b = bandas; this.amp = [0, 0]; this.ex = .3; this.d = 60; }
  /** agua: instancia de Agua. ex: exposición 0..1, d: metros a la orilla */
  preparar(agua, ex, d, t) {
    this.a = agua; this.d = d; this.ex = ex; const A = agua.U.uAmp.value, e = lim(ex, 0, 1) * 8, i = Math.min(7, e | 0), f = e - i, orilla = suave(3, 34, d); for (let b = 0; b < 2; b++) this.amp[b] = (A[i * 3 + b] * (1 - f) + A[i * 3 + 3 + b] * f) * orilla;
    this.t = t; const R = agua.U.uRomp.value; this.Hr = R.x * suave(.45, .85, ex) * (1 - suave(90, 190, d)); this.kw = R.y / Math.sqrt(9.81 * .0125); this.fr = (R.y * t) % TAU;
    this.fase ??= [new Float64Array(128), new Float64Array(128)]; for (let b = 0; b < 2; b++) { const o = agua.trenes[b]; if (o) for (let j = 0; j < o.n; j++) this.fase[b][j] = (o.fase[j] - o.omega[j] * t) % TAU; }
  }
  altura(x, z) {
    let h = 0; for (let b = 0; b < 2; b++) { const o = this.a.trenes[b], B = this.b[b], A = this.amp[b]; if (!o || A < .004) continue; const c = Math.cos(B.giro), s = Math.sin(B.giro), u = (c * x + s * z) / B.L * TAU, v = (-s * x + c * z) / B.L * TAU, D = o.datos, F = this.fase[b]; let y = 0; for (let j = 0, k = 0; j < o.n; j++, k += 4) y += D[k + 2] * Math.cos(D[k] * u + D[k + 1] * v + F[j]); h += y * A; }
    return h;
  }
  /** Con rompiente: el tren que llega a la playa. dl = metros a la orilla en ese punto */
  playa(dl) { return this.Hr > .02 ? .3 * this.Hr * Math.cos(2 * this.kw * Math.sqrt(Math.max(1, dl)) + this.fr) : 0; }
}
