// Reflejo analítico de luces puntuales (alumbrado, muelles, faro): una estela por luz, con la misma
// estadística de pendientes de Cox y Munk. Sólo de noche. MIT.
import * as THREE from 'three';
const vert = /* glsl */`
in vec3 luz; in vec4 tinte; uniform float uSig,uNoche; uniform vec3 uGiroC; out vec3 vPos; flat out vec3 vLuz; flat out vec3 vTinte;
void main(){
  vec2 h=cameraPosition.xz-luz.xz; float L=length(h), H=max(cameraPosition.y,1.); vec2 f=h/max(L,1.), g=vec2(-f.y,f.x);
  float t0=luz.y/(luz.y+H)*L, sg=3.2*uSig;                      // punto especular
  float ini=t0*max(0.,1.-sg*1.5), fin=min(L*.985,t0+sg*(L-t0)*1.6+4.);  // hasta donde alcanza la pendiente
  float a=mix(ini,fin,position.y), r1=max(length(vec2(a,luz.y)),.5), r2=max(length(vec2(L-a,H)),1.);
  float w=max(sg*.62*(luz.y*r2+H*r1)/(r1+r2), r2*.0016);
  vec2 p=luz.xz+f*a+g*w*position.x; vPos=vec3(p.x,.06,p.y); vLuz=luz; vTinte=tinte.rgb*tinte.a*uNoche;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.); if(L>9000.||uNoche<.01) gl_Position=vec4(2.,2.,2.,1.);
}`;
const frag = /* glsl */`
in vec3 vPos; flat in vec3 vLuz; flat in vec3 vTinte; uniform float uSig,uHayCampo; uniform vec3 uGiroC; uniform vec4 uBbox; uniform sampler2D tC,tCampo; uniform vec4 uNiebla;
void main(){
  float d=1.; if(uHayCampo>.5){ d=texture(tCampo,(vPos.xz-uBbox.xy)*uBbox.zw).r; if(d<.03) discard; }
  vec3 l=vLuz-vPos, v=cameraPosition-vPos; float r1=length(l), r2=length(v); l/=r1; v/=r2; vec3 H=normalize(l+v);
  vec2 q=vec2(uGiroC.x*vPos.x+uGiroC.y*vPos.z,-uGiroC.y*vPos.x+uGiroC.x*vPos.z)*uGiroC.z; vec4 C=texture(tC,q,-.6);
  vec2 s=vec2(uGiroC.x*C.x-uGiroC.y*C.y,uGiroC.y*C.x+uGiroC.x*C.y); float res=clamp(dot(s,s)/max(C.z,1e-6),0.,1.); vec2 sh=-H.xz/max(H.y,.05)-s*min(1.,uSig*7.); float s2=uSig*uSig*mix(1.,.45,res)*.5;
  float p=exp(-dot(sh,sh)/s2)/(3.1416*s2), f=.02+.98*pow(1.-max(dot(H,v),0.),5.);
  vec3 c=vTinte*(p*f/(4.*pow(H.y,4.)*max(v.y,.05)*(r1*r1+12.)))*smoothstep(.02,.12,d)*exp(-pow(r2*uNiebla.w,2.));
  gl_FragColor=vec4(min(c,vec3(4.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export class Luces {
  constructor(max, U) {
    const g = new THREE.InstancedBufferGeometry(); const pos = [], idx = [], n = 10; for (let i = 0; i <= n; i++) pos.push(-1, i / n, 0, 1, i / n, 0); for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); this.max = max; this.luz = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.tinte = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('luz', this.luz); g.setAttribute('tinte', this.tinte); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uSig: U.uSigLuces, uNoche: U.uNoche, uGiroC: U.uGiroC, uHayCampo: U.uHayCampo, uBbox: U.uBbox, tC: U.tC, tCampo: U.tCampo, uNiebla: U.uNiebla }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    this.malla = new THREE.Mesh(g, this.mat); this.malla.frustumCulled = false; this.malla.renderOrder = 12; this.malla.visible = false;
  }
  fijar(lista) { const n = Math.min(this.max, lista.length), c = new THREE.Color(); for (let i = 0; i < n; i++) { const l = lista[i]; this.luz.setXYZ(i, l.x, l.y ?? 8, l.z); c.set(l.color ?? '#ffb765'); this.tinte.setXYZW(i, c.r, c.g, c.b, l.intensidad ?? 60); } this.luz.needsUpdate = this.tinte.needsUpdate = true; this.malla.geometry.instanceCount = n; }
  dispose() { this.malla.geometry.dispose(); this.mat.dispose(); }
}
