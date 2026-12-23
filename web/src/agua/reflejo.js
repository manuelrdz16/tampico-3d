// Reflejo plano en y = 0 con matrices crudas. MIT.
// La vista espejo es V·M (M invierte y). Para no tocar el sentido de las caras de cada material se invierte
// también el eje x de la proyección: dos espejos dejan intacto el giro de los triángulos.
import * as THREE from 'three';
const M = new THREE.Matrix4().makeScale(1, -1, 1), X = new THREE.Matrix4().makeScale(-1, 1, 1);
export class Reflejo {
  constructor(alto, halfFloat = true) {
    this.alto = alto; this.rt = null; this.tipo = halfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = false; this.cam.matrixWorldAutoUpdate = false;
    this.mat = new THREE.Matrix4(); this.ocultos = []; this.plano = new THREE.Vector4(); this.q = new THREE.Vector4(); this.col = new THREE.Color(); this.inv = new THREE.Matrix4(); this.activo = false;
  }
  medida(asp) {
    const w = Math.max(16, Math.round(this.alto * asp)); if (this.rt && this.rt.width === w) return; this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(w, this.alto, { type: this.tipo, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false }); this.rt.texture.name = 'agua-reflejo';
  }
  pintar(renderer, escena, camara, objetos, grupoAgua) {
    const P = camara.projectionMatrix, V = camara.matrixWorldInverse, c = this.cam, pe = P.elements; this.medida(Math.abs(pe[5] / pe[0]) || 1);
    c.matrixWorldInverse.multiplyMatrices(V, M); c.matrixWorld.copy(c.matrixWorldInverse).invert(); c.projectionMatrix.multiplyMatrices(X, P);
    // muestreo: el objeto real Q cae en P·V·M·Q (sin el giro en x de la proyección se corrige aquí)
    this.mat.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    // plano cercano oblicuo (Lengyel): recorta lo que está bajo el agua sin recompilar materiales
    const p = this.plano.set(0, 1, 0, 0.05); this.inv.copy(c.matrixWorld).transpose(); p.applyMatrix4(this.inv); // plano mundo -> vista: inv(V')^T
    const e = c.projectionMatrix.elements; this.inv.copy(c.projectionMatrix).invert(); const q = this.q.set(Math.sign(p.x), Math.sign(p.y), 1, 1).applyMatrix4(this.inv), k = 2 / p.dot(q);
    if (Number.isFinite(k) && k > 0) { e[2] = p.x * k - e[3]; e[6] = p.y * k - e[7]; e[10] = p.z * k - e[11]; e[14] = p.w * k - e[15]; }
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const oc = this.ocultos; oc.length = 0; const esc = (o) => { if (o.visible) { oc.push(o); o.visible = false; } };
    if (objetos) for (const h of escena.children) { if (!h.isLight && !objetos.includes(h) && !(h.children.length && objetos.some((o) => { let a = o; while (a) { if (a === h) return true; a = a.parent; } return false; }))) esc(h); }
    esc(grupoAgua);
    const rt0 = renderer.getRenderTarget(), au = renderer.shadowMap.autoUpdate, bg = escena.background, al = renderer.getClearAlpha(), ac = renderer.autoClear, nie = escena.fog; renderer.getClearColor(this.col);
    renderer.shadowMap.autoUpdate = false; escena.background = null; escena.fog = nie; renderer.autoClear = true; renderer.setRenderTarget(this.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(escena, c);
    renderer.setRenderTarget(rt0); renderer.setClearColor(this.col, al); renderer.shadowMap.autoUpdate = au; escena.background = bg; renderer.autoClear = ac; for (const o of oc) o.visible = true; oc.length = 0; this.activo = true;
  }
  dispose() { this.rt?.dispose(); this.rt = null; }
}
