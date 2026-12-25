// Cuando algo falla fuera del mapa: el sistema le quita la tarjeta gráfica a la página, o el sitio se actualizó y ya no existe un archivo que falta por bajar.
// En los dos casos se vuelve a abrir la página donde estaba, sin caer en un ciclo.
const CLAVE = 'tampico3d.recarga.', PAUSA = 5 * 60e3;
/** ¿Se puede recargar sola? Una vez cada cinco minutos por motivo; sin almacenamiento no se arriesga. */
export function puede(motivo, ahora = Date.now(), caja = null) { try { const s = caja ?? sessionStorage, k = CLAVE + motivo, a = +(s.getItem(k) ?? 0); if (ahora - a < PAUSA) return false; s.setItem(k, String(ahora)); return s.getItem(k) === String(ahora); } catch { return false; } }
export const falloDeArchivo = e => /dynamically imported module|Importing a module script failed|error loading dynamically|Failed to fetch|Load failed|Unable to preload|MIME type/i.test(String(e?.message ?? e));
let yendo = false;
function volver(enlace) { if (yendo) return; yendo = true; try { const u = enlace?.(); if (u) history.replaceState(null, '', u); } catch { /* dirección fija */ } location.reload(); }
/** Carga algo que se baja hasta que hace falta. Si el archivo ya no está porque salió una versión nueva, recarga una vez. */
export async function perezoso(traer, enlace) { try { return await traer(); } catch (e) { if (falloDeArchivo(e) && navigator.onLine !== false && puede('archivo')) { volver(enlace); return new Promise(() => { }); } throw e; } }
function letrero(texto, enlace) {
  let d = document.querySelector('.pausa'); if (!d) { d = document.createElement('div'); d.className = 'pausa'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', 'El mapa está en pausa'); d.innerHTML = '<p></p><button type="button" class="boton">Abrir de nuevo</button>'; d.querySelector('button').addEventListener('click', () => volver(enlace)); document.body.append(d); } d.querySelector('p').textContent = texto; return d;
}
/** Vigila la pérdida del contexto gráfico. Al volver a la pestaña abre el mapa en la misma vista y un poco más ligero. */
export function vigilar(lienzo, enlace) {
  let perdido = false; const seguir = () => { if (!perdido || document.hidden) return; if (puede('contexto')) { letrero('El mapa se pausó para liberar memoria. Se está abriendo de nuevo donde estabas.', enlace); try { sessionStorage.setItem('tampico3d.ligero', '1'); } catch { /* */ } setTimeout(() => volver(enlace), 900); } else letrero('El mapa se pausó para liberar memoria. Cierra otras pestañas y ábrelo de nuevo: regresas a la misma vista.', enlace); };
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); perdido = true; seguir(); }); document.addEventListener('visibilitychange', seguir);
}
/** Después de una pausa por memoria se arranca un nivel abajo, solo en esa pestaña */
export function trasPausa(nivel) { try { if (sessionStorage.getItem('tampico3d.ligero')) return { alta: 'media', media: 'ligera' }[nivel] ?? nivel; } catch { /* */ } return nivel; }
