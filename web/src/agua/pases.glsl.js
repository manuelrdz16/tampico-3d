// Pases de apoyo (triángulo de pantalla completa): olas periódicas, ruido y campos derivados. MIT.
export const vertPantalla = /* glsl */`
out vec2 vUv;
void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;

// Mar de Gerstner invertido: suma N trenes en una celda periódica. Salida: pendiente xz, |pendiente|^2, altura.
export const fragOlas = /* glsl */`
precision highp float;
uniform vec4 uOlas[N_OLAS]; uniform float uFase[N_OLAS]; uniform float uL; uniform float uFilo;
in vec2 vUv; layout(location=0) out vec4 sal;
const float TAU = 6.28318530718;
void main(){
  vec2 q = vUv;
  #ifdef PICUDAS
  vec2 D = vec2(0.);
  for(int i=0;i<N_OLAS;i++){ vec4 o=uOlas[i]; D += normalize(o.xy)*o.z*sin(TAU*dot(o.xy,vUv)+uFase[i]); }
  q += D*uFilo/uL;
  #endif
  float h=0., jxx=0., jzz=0., jxz=0.; vec2 g=vec2(0.); float kU = TAU/uL;
  for(int i=0;i<N_OLAS;i++){
    vec4 o=uOlas[i]; vec2 k=o.xy*kU; float t=TAU*dot(o.xy,q)+uFase[i], c=cos(t)*o.z, s=sin(t)*o.z, kl=length(k);
    h+=c; g-=k*s; vec2 d=k/kl*c; jxx-=d.x*k.x; jzz-=d.y*k.y; jxz-=d.x*k.y;
  }
  #ifdef PICUDAS
  float a=1.+uFilo*jxx, b=1.+uFilo*jzz, m=uFilo*jxz, det=max(a*b-m*m,.35);
  g = vec2(b*g.x-m*g.y, a*g.y-m*g.x)/det;
  #endif
  sal = vec4(g, dot(g,g), h);
}`;

// Ruido periódico: R nubes suaves (rachas), G encaje de espuma, B nubes finas, A grano.
export const fragRuido = /* glsl */`
precision highp float; precision highp int;
in vec2 vUv; layout(location=0) out vec4 sal;
uvec2 mz(ivec2 p,int s){ uvec2 v=uvec2(p+4096)+uint(s)*uvec2(7919u,104729u); v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return v; }
vec2 az(ivec2 p,int s){ return vec2(mz(p,s))/4294967295.; }
float grad(vec2 p,int per,int s){ ivec2 i=ivec2(floor(p)); vec2 f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.); float r[4];
  for(int k=0;k<4;k++){ ivec2 o=ivec2(k&1,k>>1), c=(i+o)%per; float a=az(c,s).x*6.2831853; r[k]=dot(vec2(cos(a),sin(a)),f-vec2(o)); }
  return mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y); }
float fbm(vec2 p,int per,int s){ float a=.5,t=0.; for(int i=0;i<5;i++){ t+=a*grad(p*float(per),per,s+i); per*=2; a*=.52; } return t; }
vec2 celdas(vec2 p,int per,int s){ p*=float(per); ivec2 i=ivec2(floor(p)); vec2 f=fract(p); float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 o=ivec2(x,y); vec2 q=vec2(o)+az((i+o+per)%per,s)-f; float d=dot(q,q); if(d<a){b=a;a=d;}else if(d<b)b=d; }
  return sqrt(vec2(a,b)); }
void main(){
  vec2 w = vUv + .018*vec2(fbm(vUv,6,40),fbm(vUv,6,60));
  vec2 c1=celdas(w,13,3), c2=celdas(w+.37,29,9), c3=celdas(w+.11,61,17);
  float e1=1.-smoothstep(.0,.30,c1.y-c1.x), e2=1.-smoothstep(.0,.34,c2.y-c2.x), e3=1.-smoothstep(.0,.42,c3.y-c3.x);
  float encaje = clamp(e1*.50+e2*.33+e3*.27 + fbm(vUv,5,80)*.55, 0., 1.);
  sal = vec4(clamp(fbm(vUv,4,1)*1.15+.5,0.,1.), encaje, clamp(fbm(vUv,18,20)*1.2+.5,0.,1.), az(ivec2(gl_FragCoord.xy),5).x);
}`;

// Campo derivado: R raíz de la distancia a la orilla, GB dirección que se aleja de la orilla, A exposición al viento vigente.
export const fragCampo = /* glsl */`
precision highp float; uniform sampler2D tCampo; uniform vec2 uPaso; uniform float uCanal;
in vec2 vUv; layout(location=0) out vec4 sal;
void main(){
  float d=0., ex=0., pe=0.; vec2 g=vec2(0.);
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
    vec4 c=texture(tCampo, vUv+vec2(x,y)*uPaso); float D=c.r*255.; vec2 o=vec2(x,y);
    float w=exp(-dot(o,o)*.7); d+=w*D; g+=o*w*D;
    float m=c.a*exp(-dot(o,o)*.2)+1e-4; ex+=m*mix(c.g,c.b,uCanal); pe+=m;
  }
  d/=1.*(1.+4.*exp(-.7)+4.*exp(-1.4)+4.*exp(-2.8)+8.*exp(-3.5)+4.*exp(-5.6));
  float l=length(g); g = l>1. ? g/l*min(1.,l/8.) : vec2(0.);
  sal=vec4(sqrt(clamp(d/255.,0.,1.)), g*.5+.5, ex/pe);
}`;

// Flujo derivado: RG velocidad (x este, z sur), B playa (rompiente), A vetas por convolución a lo largo de la corriente.
export const fragFlujo = /* glsl */`
precision highp float; uniform sampler2D tFlujo,tCampo,tRuido; uniform vec2 uPaso; uniform vec4 uLocal; uniform vec4 uEsc[8]; uniform int uNEsc;
in vec2 vUv; layout(location=0) out vec4 sal;
vec2 vel(vec2 u){ vec3 f=texture(tFlujo,u).rgb; vec2 v=(f.rg*2.-1.)*vec2(1.,-1.); float l=length(v); return l>.02? v/l*f.b : vec2(0.); }
void main(){
  vec2 v=vel(vUv); float veta=0., pe=0.;
  for(int s=-1;s<=1;s+=2){ vec2 u=vUv; for(int i=0;i<22;i++){ vec2 q=vel(u); float l=length(q); if(l<.03)break; u+=q/l*uPaso*float(s)*1.1; float w=1.-float(i)/23.; veta+=w*texture(tRuido,u/uPaso/97.).b; pe+=w; } }
  veta = pe>0. ? clamp((veta/pe-.5)*3.2+.5,0.,1.) : .5;
  vec4 c=texture(tCampo,vUv); float ex=max(c.g,c.b);
  for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)*2.-1.; vec4 q=texture(tCampo,vUv+o*uPaso*3.); ex=max(ex,max(q.g,q.b)); }
  float playa=smoothstep(.45,.8,ex)*(1.-smoothstep(.15,.45,length(v)));
  vec2 p=uLocal.xy+vUv*uLocal.zw;
  for(int i=0;i<8;i++){ if(i>=uNEsc)break; vec2 a=uEsc[i].xy,b=uEsc[i].zw-a; float t=clamp(dot(p-a,b)/dot(b,b),0.,1.); playa*=smoothstep(130.,265.,length(p-a-b*t)); }
  sal=vec4(v*.5+.5,playa,veta);
}`;

// Color derivado: mezcla secas y lluvias, deshace la ganancia, quita un poco de saturación y pone un mínimo turbio.
export const fragColor = /* glsl */`
precision highp float; uniform sampler2D tSecas,tLluvias; uniform vec2 uMezcla; // x temporada 0..1, y ganancia final
in vec2 vUv; layout(location=0) out vec4 sal;
void main(){ vec3 c=mix(pow(texture(tSecas,vUv).rgb,vec3(2.2)),pow(texture(tLluvias,vUv).rgb,vec3(2.2)),uMezcla.x)*uMezcla.y;
  c=mix(c,vec3(dot(c,vec3(.25,.6,.15))),.12); c=max(c,vec3(.045,.066,.038)); sal=vec4(sqrt(clamp(c,0.,1.)),1.); }`;
