import fs from 'node:fs';
import path from 'node:path';
const AQUI = import.meta.dirname, DATOS = path.join(AQUI, 'public/datos'), MON = path.join(AQUI, 'public/monumentos');
// La lista de archivos presentes se fija al construir: así el visor sabe qué puede encender sin pedir nada de más.
const lista = d => fs.existsSync(d) ? fs.readdirSync(d) : [];
export default () => {
  const datos = [...new Set([...lista(DATOS).filter(f => fs.statSync(path.join(DATOS, f)).isFile()), ...(process.env.TAMPICO_PROV ? lista(process.env.TAMPICO_PROV) : [])])], monumentos = lista(MON).filter(id => fs.existsSync(path.join(MON, id, 'manifest.json')));
  const EXP = path.join(AQUI, '../monumentos/expedientes/indice.json');
  let fichas = []; try { fichas = JSON.parse(fs.readFileSync(EXP, 'utf8')); } catch { /* aún no existe */ }
  return {
    root: AQUI, base: './', publicDir: 'public',
    define: { __DATOS__: JSON.stringify(datos), __MONUMENTOS__: JSON.stringify(monumentos), __FICHAS__: JSON.stringify(fichas.map(({ huellas, ...f }) => f)), __VERSION__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
    build: { outDir: path.join(AQUI, 'dist'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 2200, assetsInlineLimit: 0, rolldownOptions: { output: { assetFileNames: a => /\.mjs$/.test(a.names?.[0] ?? a.name ?? '') ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]' } } },
    worker: { format: 'es' },
  };
};
