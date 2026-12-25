// Presupuestos por nivel. 'media' está pensada para un iPhone.
export const NIVELES = {
  alta: { nombre: 'Alta', dpr: 2, sombra: 3072, radioDetalle: 4200, triangulos: 1500000, arboles: 22000, arbolesCerca: 1500, radioArboles: 2100, tinacos: true, fps: 40, radioMedio: 14000, cuartos: 130 },
  media: { nombre: 'Media', dpr: 1.6, sombra: 2048, radioDetalle: 2700, triangulos: 520000, arboles: 8000, arbolesCerca: 550, radioArboles: 1200, tinacos: true, fps: 30, radioMedio: 9000, cuartos: 32 },
  ligera: { nombre: 'Ligera', dpr: 1.15, sombra: 1024, radioDetalle: 1700, triangulos: 260000, arboles: 3000, arbolesCerca: 160, radioArboles: 700, tinacos: false, fps: 20, radioMedio: 6000, cuartos: 0 },
};
export function automatica() {
  const tactil = matchMedia('(pointer: coarse)').matches, chica = Math.min(innerWidth, innerHeight) < 700, mem = navigator.deviceMemory ?? 8, nucleos = navigator.hardwareConcurrency ?? 4;
  if (mem <= 2 || nucleos <= 2) return 'ligera';
  if (tactil || chica || mem <= 4) return 'media';
  return 'alta';
}
export function elegir(pedida) {
  if (NIVELES[pedida]) return pedida;
  try { const g = localStorage.getItem('tampico3d.calidad'); if (NIVELES[g]) return g; } catch { /* sin almacenamiento */ }
  return automatica();
}
export const guardar = c => { try { localStorage.setItem('tampico3d.calidad', c); } catch { /* */ } };
