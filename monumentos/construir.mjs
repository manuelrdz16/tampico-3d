// Genera lod0.glb, lod1.glb y manifest.json de cada monumento, y comprueba el estándar.
// Uso: node monumentos/construir.mjs [id ...]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core'; import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'; import { meshopt } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import Ajv from 'ajv/dist/2020.js'; import { Modelo } from './kit.mjs';
import { Color } from 'three';
process.env.FALDON ??= '0.6'; process.env.FONDO ??= '-1.5'; // faldones de lod1: el visor los entierra en el terreno inclinado
const AQUI = path.dirname(fileURLToPath(import.meta.url)), SAL = path.join(AQUI, '..', 'web', 'public', 'monumentos');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
export const io = () => new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const S = f => JSON.parse(fs.readFileSync(path.join(AQUI, 'esquemas', f)));
const ajv = new Ajv({ strict: false, validateFormats: false }); ajv.addSchema(S('city.schema.json'), 'city.schema.json'); const valida = ajv.compile(S('landmark.schema.json'));

export async function construir(id) {
  const dir = path.join(AQUI, id), mod = await import(pathToFileURL(path.join(dir, 'modelo.mjs')) + '?t=' + Date.now()), sal = path.join(SAL, id), inf = { id };
  fs.mkdirSync(sal, { recursive: true });
  for (const nivel of [0, 1]) {
    const m = new Modelo(mod.paneles); mod.construir(m, nivel); const geo = m.unir(), doc = new Document(), buf = doc.createBuffer(), mesh = doc.createMesh(id); let tri = 0, y0 = 1e9, y1 = -1e9;
    for (const [i, p] of m.orden.entries()) { const g = geo[p]; if (!g) continue; const d = mod.paneles[p], c = new Color(d.color), mat = doc.createMaterial(p).setBaseColorFactor([c.r, c.g, c.b, 1]).setRoughnessFactor(d.rugosidad ?? .85).setMetallicFactor(d.metal ?? 0); if (d.emisivo) { const e = new Color(d.emisivo); mat.setEmissiveFactor([e.r, e.g, e.b]); }
      const n = g.attributes.position.count, a = (t, arr) => doc.createAccessor().setType(t).setArray(arr).setBuffer(buf); g.computeBoundingBox(); y0 = Math.min(y0, g.boundingBox.min.y); y1 = Math.max(y1, g.boundingBox.max.y); tri += g.index.count / 3;
      mesh.addPrimitive(doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', a('VEC3', g.attributes.position.array)).setAttribute('NORMAL', a('VEC3', g.attributes.normal.array)).setAttribute('_PANEL', a('SCALAR', new Uint8Array(n).fill(i))).setIndices(a('SCALAR', n > 65535 ? new Uint32Array(g.index.array) : new Uint16Array(g.index.array)))); }
    doc.createScene(id).addChild(doc.createNode(id).setMesh(mesh));
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10 }));
    const bin = await io().writeBinary(doc); fs.writeFileSync(path.join(sal, `lod${nivel}.glb`), bin);
    const leido = await io().readBinary(bin); for (const p of leido.getRoot().listMeshes()[0].listPrimitives()) { const a = p.getAttribute('_PANEL'); if (!a || !p.getAttribute('NORMAL') || a.getNormalized() || ![5121, 5123, 5125].includes(a.getComponentType())) throw new Error(id + ': atributos fuera del estándar'); }
    inf['lod' + nivel] = { bytes: bin.length, triangulos: tri, base: +y0.toFixed(3), alto: +y1.toFixed(2) };
    if (y0 > .02 || y0 < (nivel ? -1.6 : -.02)) throw new Error(`${id} lod${nivel}: la base está en y=${y0}`);
    if (nivel === 0 && bin.length >= 300000) throw new Error(`${id}: lod0 pesa ${bin.length}`);
    if (Math.abs(y1 - mod.ficha.height_m) > Math.max(.3, mod.ficha.height_m * .01)) throw new Error(`${id} lod${nivel}: mide ${y1.toFixed(2)} y la ficha dice ${mod.ficha.height_m}`);
  }
  const { extra, ...f } = mod.ficha, man = { version: 1, id, name: f.name, city_id: 'tampico-3d', center: f.center, height_m: f.height_m, height_source: f.height_source, author: f.author, license: 'CC-BY-4.0', units: 'm', up: 'Y', base_y: 0, lod0: 'lod0.glb', lod1: 'lod1.glb', attributes: ['NORMAL', '_PANEL'], panels: Object.fromEntries(Object.keys(mod.paneles).map((p, i) => [i, p])) };
  if (!valida(man)) throw new Error(id + ': ' + ajv.errorsText(valida.errors));
  fs.writeFileSync(path.join(sal, 'manifest.json'), JSON.stringify(man, null, 2) + '\n'); return { ...inf, extra };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(AQUI).filter(d => fs.existsSync(path.join(AQUI, d, 'modelo.mjs'))); for (const id of ids) { const r = await construir(id); console.log(id, JSON.stringify(r.lod0), JSON.stringify(r.lod1)); } }
