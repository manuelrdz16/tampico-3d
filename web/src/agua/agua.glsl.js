// Sombreador del agua de Tampico 3D (GLSL ES 3.00 a través de Three). MIT.
export const vertAgua = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
uniform vec3 uGiroA,uGiroB,uGiroC;
out vec2 vLoc; flat out vec2 vOri; flat out vec2 vA; flat out vec2 vB; flat out vec2 vC; out vec3 vPos;
#ifdef MALLA
uniform sampler2D tA,tB,tCampo; uniform float uAmp[27]; uniform vec4 uBbox; uniform vec4 uMalla; uniform float uHayCampo;
#endif
#ifdef ORILLA
in float ancho; out float vD;
#endif
vec2 girar(vec3 g, vec2 p){ return vec2(g.x*p.x+g.y*p.y, -g.y*p.x+g.x*p.y)*g.z; }
void main(){
  vec3 p = position;
  #ifdef MALLA
  p.xz *= uMalla.z;
  #endif
  vOri = modelMatrix[3].xz; vLoc = p.xz;
  vA = fract(girar(uGiroA,vOri)); vB = fract(girar(uGiroB,vOri)); vC = fract(girar(uGiroC,vOri));
  #ifdef ORILLA
  vD = ancho;
  #endif
  #ifdef MALLA
  vec2 m=vOri+p.xz; vec4 c=textureLod(tCampo,(m-uBbox.xy)*uBbox.zw,0.); float d=uHayCampo>.5?c.r*c.r*255.:255., r=length(m-uMalla.xy);
  float e=clamp(c.a,0.,1.)*8.; int i=int(min(e,7.)); float f=e-float(i);
  float aA=mix(uAmp[i*3],uAmp[i*3+3],f), aB=mix(uAmp[i*3+1],uAmp[i*3+4],f);
  float mo = smoothstep(uMalla.w,uMalla.w*2.2,d)*(1.-smoothstep(uMalla.z*.6,uMalla.z*.97,r)), lod=log2(max(1.,r*.012));
  p.y += mo*(aA*textureLod(tA,vA+girar(uGiroA,p.xz),max(0.,lod-1.)).w + aB*textureLod(tB,vB+girar(uGiroB,p.xz),lod+1.).w);
  #endif
  vec4 worldPosition = modelMatrix*vec4(p,1.); vPos = worldPosition.xyz;
  vec4 mvPosition = viewMatrix*worldPosition; vec3 transformedNormal = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  gl_Position = projectionMatrix*mvPosition;
  #include <shadowmap_vertex>
}`;

export const fragAgua = /* glsl */`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
in vec2 vLoc; flat in vec2 vOri; flat in vec2 vA; flat in vec2 vB; flat in vec2 vC; in vec3 vPos;
#ifdef ORILLA
in float vD;
#endif
uniform sampler2D tCampo,tFlujo,tColor,tB,tC,tRuido;
#ifndef LIGERA
uniform sampler2D tA;
#endif
uniform vec4 uBbox; uniform float uHayCampo; uniform float uAmp[27]; uniform vec3 uGiroA,uGiroB,uGiroC;
uniform vec4 uViento;      // xy hacia dónde sopla, z U m/s, w pendiente cuadrática capilar
uniform vec4 uRomp;        // x altura, y omega, z fase temporal (rad), w fase lenta
uniform vec4 uCorr;        // x fase1, y fase2, z peso, w metros de recorrido a rapidez 1
uniform vec2 uRacha;       // desplazamiento de rachas
uniform vec4 uNubes; uniform vec3 uNubeColor,uSolCielo; uniform vec3 uLuzDir,uLuzColor,uAlto,uHoriz,uResplandor; uniform vec4 uAureola;
uniform vec4 uNiebla; uniform float uOpacidad,uNoche,uSesgo,uT;
uniform vec4 uObst[N_OBST]; uniform int uNObst; uniform vec4 uEsc[4]; uniform int uNEsc; uniform float uAnchoEsc;
#ifdef REFLEJO
uniform sampler2D tReflejo; uniform mat4 uMatReflejo; uniform vec4 uRef; // x activo, y alto en px / campo, z nivel máx, w alcance
#endif
#ifdef MALLA_ACTIVA
uniform vec4 uMalla;
#endif
#ifdef ESTELAS
uniform vec4 uBarco[2]; uniform vec4 uBarcoB[2]; uniform vec2 uCurva; // xz, rumbo unitario | rapidez, eslora, manga, fuerza | curvatura del trayecto
#endif
#ifdef LLUVIA
uniform float uLluvia;
#endif

float cuad(float x){ return x*x; }
vec2 girar(vec3 g, vec2 p){ return vec2(g.x*p.x+g.y*p.y, -g.y*p.x+g.x*p.y)*g.z; }
vec2 desgirar(vec3 g, vec2 s){ return vec2(g.x*s.x-g.y*s.y, g.y*s.x+g.x*s.y); }

// Mismo degradado y mismas nubes que la bóveda del visor (src/cielo.js), suavizados por la rugosidad.
float hc(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float nc(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hc(i),hc(i+vec2(1,0)),f.x),mix(hc(i+vec2(0,1)),hc(i+vec2(1,1)),f.x),f.y); }
vec3 cielo(vec3 d, float s2){
  float y=max(d.y,0.), m=max(dot(d,uSolCielo),0.);
  vec3 c=mix(uHoriz,mix(uHoriz,uAlto,.75),1.-exp(-y*13./(1.+20.*s2))); c=mix(c,uAlto,1.-exp(-y*2.6));
  float ancho=1.+60.*s2;                       // la aureola se abre con la rugosidad
  c+=uAureola.rgb*(.22*pow(m,10.)+.35*pow(m,90./ancho)/sqrt(ancho));
  #ifndef LIGERA
  if(uNubes.x>.01 && y>.012){ vec2 q=d.xz/(y+.09)*1.35+uNubes.yz; float n=.5*nc(q)+.25*nc(q*2.03+17.)+.125*nc(q*4.12+51.5)+.055, an=.14+1.6*sqrt(s2);
    float k=smoothstep(.64-an,.64+an,n)*smoothstep(.012,.11,y)*uNubes.x*exp(-9.*s2); c=mix(c,uNubeColor,k*mix(.72,.21,uNoche)); }
  #endif
  c+=uResplandor*exp(-y*7.);
  return c;
}

float sombraSol(vec2 desv){
  float s=1.;
  #if defined(USE_SHADOWMAP) && !defined(LIGERA)
  #if NUM_DIR_LIGHT_SHADOWS > 0
    vec4 q=vDirectionalShadowCoord[0]; q.xy+=desv*q.w;
    #if defined(ALTA) || !defined(SHADOWMAP_TYPE_PCF)
      s=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius*1.8,q);
    #else
      q.xyz/=q.w; q.z+=directionalLightShadows[0].shadowBias;
      if(all(greaterThan(q.xy,vec2(0.)))&&all(lessThan(q.xyz,vec3(1.)))) s=mix(1.,texture(directionalShadowMap[0],q.xyz),directionalLightShadows[0].shadowIntensity);
    #endif
  #elif NUM_SUN_LIGHT_SHADOWS > 0
    s=getSunShadow(sunShadowMap[0],sunLightShadows[0],0);
  #endif
  #endif
  return s;
}

void main(){
  vec2 p=vOri+vLoc; vec2 uv=(p-uBbox.xy)*uBbox.zw;
  vec3 aCam=cameraPosition-vPos; float dist=length(aCam); vec3 V=aCam/dist; V.y=max(V.y,.004);
  float px=max(length(dFdx(vPos)),length(dFdy(vPos)));     // huella mayor del pixel, m
  float pm=sqrt(length(dFdx(vPos))*length(dFdy(vPos)));    // huella media

  vec4 ca=texture(tCampo,uv); float vd=ca.r, d=vd*vd*255.; vec2 gd=ca.gb*2.-1.; float ex=ca.a;
  if(uHayCampo<.5){ d=90.; vd=.594; gd=vec2(0.); ex=.35; }
  #ifdef ORILLA
  d=min(d,vD+3.); vd=sqrt(d/255.);
  #endif
  #ifdef MALLA_ACTIVA
  float rM=length(p-uMalla.xy)/max(uMalla.z,.001);          // las dos mallas se traslapan un poco: sin huecos
  #ifdef MALLA
  if(d<uMalla.w || rM>.992) discard;
  #else
  if(d>uMalla.w+2. && rM<.98) discard;
  #endif
  #endif
  vec4 fl=texture(tFlujo,uv); vec2 vel=fl.rg*2.-1.; float rap=length(vel), playa=fl.b, veta=fl.a;
  if(rap<.02){ vel=vec2(0.); rap=0.; }
  vec3 turb=texture(tColor,uv).rgb; turb*=turb;                    // guardado como raíz


  // --- amplitudes por exposición
  float e=clamp(ex,0.,1.)*8.; int i0=int(min(e,7.)); float fe=e-float(i0);
  vec3 amp=vec3(mix(uAmp[i0*3],uAmp[i0*3+3],fe),mix(uAmp[i0*3+1],uAmp[i0*3+4],fe),mix(uAmp[i0*3+2],uAmp[i0*3+5],fe));
  // rachas: manchas de cientos de metros que rizan o alisan la superficie
  vec2 rz=texture(tRuido,p/1730.+uRacha).rb;
  float racha=smoothstep(.26,.74,rz.x*.62+rz.y*.38);
  float abrigo=smoothstep(.0,.16,vd+ex*.35);               // al pie de la orilla el viento casi no toca el agua
  float viv=mix(uViento.z<2.?.30:.60,uViento.z<2.?1.:1.3,racha)*mix(.35,1.,abrigo);
  amp.z*=viv; amp.y*=mix(.75,1.15,racha);
  float cap=uViento.w*viv*viv*mix(.45,1.,smoothstep(0.,.5,ex));

  // --- turbulencia detrás de pilas y escolleras
  float est=0., espObs=0.; vec2 sObs=vec2(0.);
  for(int i=0;i<N_OBST;i++){ if(i>=uNObst)break;
    vec4 o=uObst[i]; vec2 r=p-o.xy; float R=o.z; if(dot(r,r)>cuad(46.*R+20.)) continue;
    float dl=length(r)-R; espObs+=(1.-smoothstep(0.,.7+uViento.z*.09,abs(dl-.3)))*.7;
    if(rap>.04){ vec2 f=vel/rap; float a=dot(r,f), b=dot(r,vec2(-f.y,f.x)); a+=R;
      if(a>0.){ float s=a/(5.2*R), w=R*(1.+.16*a/R), on=sin(6.2831853*(s-uT*.21*rap*1.6/(5.2*R)*1.2));
        float bb=b-on*R*.75*smoothstep(0.,4.*R,a), q=exp(-cuad(bb/w))*exp(-a/(17.*R))*smoothstep(0.,R,a)*min(1.,rap*2.2);
        est+=q; float c=cos(6.2831853*(s-uT*.21*rap*1.6/(5.2*R)*1.2)); sObs+=q*.055*(f*c*sign(b)+vec2(-f.y,f.x)*on);
        espObs+=q*.55*exp(-a/(5.*R)); } } }
  float dEsc=1e3;
  for(int i=0;i<4;i++){ if(i>=uNEsc)break; vec2 a=uEsc[i].xy,b=uEsc[i].zw-a; dEsc=min(dEsc,length(p-a-b*clamp(dot(p-a,b)/dot(b,b),0.,1.))); }
  cap*=mix(1.,.65+.7*veta,smoothstep(.05,.3,rap)); est=min(est,1.); amp.z=min(1.5,amp.z+est*.55); cap+=est*.006;

  // --- olas
  vec2 s=vec2(0.); float var=0., alt=0.; vec2 uB=girar(uGiroB,vLoc), uC=girar(uGiroC,vLoc);
  vec2 deriva=rz.xy*.9;                                    // deformación lenta: rompe la repetición
  #ifndef LIGERA
  vec2 uA=girar(uGiroA,vLoc), dxA=dFdx(uA), dyA=dFdy(uA);
  if(amp.x>.02){ vec4 A=textureGrad(tA,vA+uA,dxA,dyA); s+=desgirar(uGiroA,A.xy)*amp.x; var+=max(0.,A.z-dot(A.xy,A.xy))*amp.x*amp.x; alt+=A.w*amp.x; }
  #endif
  vec4 B=texture(tB,vB+uB+deriva*.35,uSesgo);
  s+=desgirar(uGiroB,B.xy)*amp.y; var+=max(0.,B.z-dot(B.xy,B.xy))*amp.y*amp.y; alt+=B.w*amp.y;
  #ifdef ALTA
  vec3 g2=vec3(.309,.951,uGiroB.z*1.618); vec4 B2=texture(tB,fract(girar(g2,vOri))+girar(g2,vLoc)-deriva*.5,uSesgo); // segunda octava girada, sólo relieve fino
  s+=desgirar(g2,B2.xy)*amp.y*.55; var+=max(0.,B2.z-dot(B2.xy,B2.xy))*cuad(amp.y*.55);
  #endif
  vec2 bc=vC+uC+deriva*2.1; vec4 C;
  #ifndef LIGERA
  {                                                        // dos retículas de escala y giro distintos: ni mosaico ni salto de fase
    vec3 g3=vec3(uGiroC.x*.9336-uGiroC.y*.3584,uGiroC.y*.9336+uGiroC.x*.3584,uGiroC.z*.7639);
    vec2 bd=fract(girar(g3,vOri))+girar(g3,vLoc)-deriva*1.3, va=vel*uCorr.w; float w=.5;
    if(rap>.0){ bc-=girar(uGiroC,va)*uCorr.x; bd-=girar(g3,va)*uCorr.y; w=mix(.5,uCorr.z,smoothstep(.0,.1,rap)); }
    vec4 c1=texture(tC,bc,uSesgo), c2=texture(tC,bd,uSesgo); float n=1./sqrt(w*w+(1.-w)*(1.-w));
    vec2 q2=desgirar(g3,c2.xy); c2.xy=vec2(uGiroC.x*q2.x+uGiroC.y*q2.y,-uGiroC.y*q2.x+uGiroC.x*q2.y);
    C=mix(c2,c1,w); C.xy*=n; C.w*=n;
  }
  #else
  C=texture(tC,bc);
  #endif
  s+=desgirar(uGiroC,C.xy)*amp.z; var+=max(0.,C.z-dot(C.xy,C.xy))*amp.z*amp.z; alt+=C.w*amp.z;
  s+=sObs;

  // --- rompiente: el tren gira hasta quedar paralelo a la costa y rompe donde H > 0.6 h
  float esp=0., orla=1., Hr=uRomp.x*max(playa*.8,smoothstep(.45,.85,ex));
  if(playa>.02 && Hr>.05 && vd<.97){
    float pend=.0125, kw=uRomp.y*inversesqrt(9.81*pend);
    vec4 rl=texture(tRuido,p/620.+.21), r2=texture(tRuido,p/131.+vec2(uRomp.w*.003,0.));
    // cada cresta llega torcida: el fondo real no es una rampa perfecta
    float D=max(d+(rl.b-.5)*34.*vd+(r2.r-.5)*20.*vd,.05), h=max(D*pend+.38*sin(min(D,190.)*.052+rl.r*3.)*smoothstep(4.,45.,D),.03);
    float fase=(2.*kw*sqrt(D)+uRomp.z+(rl.r-.5)*9.)/6.2831853, n=floor(fase), w=fase-n, fw=min(fwidth(fase),.7);
    float nc=floor(fase+.5), un=(r2.r-.5)*.9+(rl.b-.5)*.3;             // alturas de Rayleigh: una por cresta
    float Hl=Hr*sqrt(-.5*log(clamp(fract(sin(nc*12.9898)*43758.5453)+un,.02,.98))), Hp=Hr*sqrt(-.5*log(clamp(fract(sin(n*12.9898)*43758.5453)+un,.02,.98)));
    float rompe=smoothstep(.75,1.7,Hl*1.28/h)*smoothstep(.97,.72,vd), rompio=smoothstep(.75,1.7,Hp*1.28/h)*smoothstep(.97,.72,vd);
    float Hb=min(Hl,.72*h), lon=6.2831853*sqrt(D)/kw, cr=w<.5?w:w-1.;    // cr>0 dorso, cr<0 frente
    float perfil=cr>0.?exp(-cr*7.):exp(cr*26.), dp=cr>0.?-7.*perfil:26.*perfil, ro=smoothstep(.0,.5,rompe);
    dp=mix(-3.1416*sin(6.2831853*cr),dp,ro); perfil=mix(.5+.5*cos(6.2831853*cr),perfil,ro);  // redonda mar afuera, abrupta al romper
    float nit=(1.-smoothstep(.12,.5,fw))*playa*smoothstep(.0,.12,vd);
    float sr=clamp(Hb*dp/lon,-.35,.55); s=mix(s,s*.45,nit*(1.-vd)); s+=gd*sr*nit; var+=sr*sr*(1.-nit)*.4; alt+=Hb*(perfil-.2)*nit;
    // espuma: rodillo en el frente y encaje que se deshace detrás
    float gr=clamp((.8+2.6*Hb)/lon,.02,.16), rod=smoothstep(-gr-fw*.5,-gr*.3,cr)*(1.-smoothstep(gr*.2,gr*1.3+fw*.5,cr));
    float cola=exp(-w*2.6)*smoothstep(0.,.05,w), enc=texture(tRuido,(p+gd*(w*4.))/37.).g*.6+texture(tRuido,p.yx/12.7+.3).g*.4;
    float den=clamp(cola*rompio,0.,1.), vela=smoothstep(.62-den*.5,1.02-den*.42,enc)*den, media=rompe*.30;
    float cub=max(rod*rompe*(.55+.6*enc), vela*1.05+den*.10);
    esp+=mix(cub,media,smoothstep(.25,.65,fw))*playa;
    turb=mix(turb,vec3(.30,.26,.17),playa*.45*exp(-d/38.)*(.6+.8*rl.r));  // arena en suspensión
    // lámina que sube y baja en la arena
    float sube=(4.+9.*uRomp.x)*(.5+.5*sin(uRomp.z*.5+rl.r*9.+r2.r*3.)), bd=d-sube*.55;
    orla=mix(1.,smoothstep(-1.5,3.5,bd),playa); esp+=playa*(1.-smoothstep(.0,3.2,abs(bd-1.2)))*smoothstep(.12,.75,enc)*.8*step(d,30.);
  }

  // --- borreguitos e hileras de espuma con viento fuerte
  #ifndef LIGERA
  float bor=smoothstep(6.5,13.,uViento.z)*smoothstep(.35,.9,ex);
  if(bor>.01){
    float hn=alt/(uRomp.x*.27+.02), res=1.-smoothstep(1.5,7.,px);
    vec4 r3=texture(tRuido,p/41.+uRacha*9.), hl=texture(tRuido,vec2(dot(p,uViento.xy)/900.-uT*.0011,dot(p,vec2(-uViento.y,uViento.x))/74.));
    float cre=smoothstep(1.25,2.1,hn+(r3.r-.5)*2.2+(racha-.5)*.8)*smoothstep(.30,.95,r3.g*.7+texture(tRuido,p.yx/15.7+.6).g*.5+.12);
    esp+=bor*mix(.012+.022*racha,cre*.95,res)+bor*smoothstep(.60,.86,hl.b*.62+hl.g*.42)*.13*(.5+racha)*mix(smoothstep(.05,.6,r3.g),.45,smoothstep(.3,2.,px));
  }
  #endif
  if(dEsc<uAnchoEsc+40.){ float en=smoothstep(.3,1.,ex)*uRomp.x+uViento.z*.02, pul=.5+.5*sin(uRomp.z+texture(tRuido,p/63.).r*14.);
    float an=3.5+en*6.5*(.35+.65*pul), k=texture(tRuido,p/19.+uRacha*3.).g*.6+texture(tRuido,p.yx/7.1).g*.4, dE=min(d,max(dEsc-uAnchoEsc,0.)), q=1.-smoothstep(an*.15,an,dE); esp+=smoothstep(.56-q*.42,.95-q*.40,k)*smoothstep(0.,.3,q)*min(.8,.16+en); }
  if(espObs>.01){ float k=texture(tRuido,p/9.3-vel*uCorr.x*.4).g; esp+=smoothstep(.95-.75*min(espObs,1.),1.2-.6*min(espObs,1.),k+.12)*min(1.,.3+uViento.z*.05+rap)*.85; }

  #ifdef ESTELAS
  for(int i=0;i<2;i++){ vec4 b=uBarco[i],bb=uBarcoB[i]; if(bb.w<.01)continue;
    vec2 r=p-b.xy; float x=-dot(r,b.zw), y=dot(r,vec2(-b.w,b.z)), kc=i==0?uCurva.x:uCurva.y; if(abs(kc)>1e-4){ float R=1./abs(kc), sg=sign(kc), an=atan(x,R-y*sg); y=(R-length(vec2(x,R-y*sg)))*sg; x=an*R; b.zw=b.zw*cos(an)-vec2(-b.w,b.z)*sin(an)*sg; } // la estela sigue la curva que trae el barco
    x+=bb.y*.42; float ay=abs(y); if(x<=0.||x>2600.)continue;
    float k0=9.81/(bb.x*bb.x), ta=ay/max(x,.5), q=1.-8.*ta*ta, dec=exp(-x/900.)*bb.w; 
    if(q>0.){ float rq=sqrt(q), ampK=.34*bb.x*min(bb.x,5.)/9.81*min(1.,5./bb.x)*min(1.,sqrt(bb.y/30.))*inversesqrt(1.+k0*x)*smoothstep(0.,.05,q)*(1.+1.4*exp(-q*9.));
      for(int j=0;j<2;j++){ float t=j==0?(1.-rq)/max(4.*ta,1e-3):(1.+rq)/max(4.*ta,1e-3); if(t>5.)continue; float c=inversesqrt(1.+t*t), sn=t*c, kk=k0/(c*c), ph=kk*(x*c+ay*sn);
        float fi=exp(-cuad(kk*px*.45)-cuad(kk*min(bb.y,30.)*.035)), aa=ampK*(j==0?.55:1.)*exp(-kk*.35)*dec; vec2 dir=-b.zw*c+vec2(-b.w,b.z)*sn*sign(y); float g=-aa*kk*sin(ph+.785); s+=dir*g*fi; alt+=aa*cos(ph+.785)*fi; var+=.5*cuad(aa*kk)*(1.-fi*fi); } }
    float wm=bb.z*(.42+.11*sqrt(x/bb.z)), nu=exp(-cuad(y/wm)), vj=exp(-x/(bb.y*2.6)); vec4 k1=texture(tRuido,vec2(x*.16-uT*.4,y)/43.), k2=texture(tRuido,vec2(x*.5,y*1.3)/17.3);
    float mz=k1.b*.55+k2.g*.35+k2.b*.25; esp+=nu*smoothstep(.70-.45*vj,1.0-.35*vj,mz)*min(1.,vj*1.5+.12)*.85*bb.w; s*=1.-.6*nu*exp(-x/700.); cap*=1.-.6*nu*exp(-x/700.); }
  #endif
  #ifdef LLUVIA
  if(uLluvia>.01){ float fl_=1.-smoothstep(.04,.35,px); if(fl_>0.) for(int j=0;j<3;j++){ vec2 q=p*(1.6+float(j)*.55)+float(j)*17.3, c=floor(q), f=fract(q); vec2 hh=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);
      float t=fract(uT*.9+hh.x*7.+float(j)*.33), r=length(f-.3-.4*hh)*1., a=r-t*.33; s+=(f-.3-.4*hh)/max(r,.02)*sin(a*62.)*exp(-a*a*900.)*(1.-t)*.5*uLluvia*step(hh.y,.75)*fl_; } var+=.007*uLluvia; }
  #endif

  // --- normal, rugosidad y mirada
  float s2=max(var+cap,2e-4), sg=sqrt(s2), cot=sqrt(1.-V.y*V.y)/V.y; vec2 Vh=V.xz/max(length(V.xz),1e-4);
  float corr=s2*cot; corr=corr/(1.+corr/(1.25*sg));        // facetas visibles: se inclinan hacia quien mira
  vec3 N=normalize(vec3(-s.x+Vh.x*corr,1.,-s.y+Vh.y*corr)), Nr=normalize(vec3(-s.x,1.,-s.y));
  float nv=max(dot(Nr,V),.01);                              // la rugosidad entra una sola vez, en F
  float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
  vec3 R=reflect(-V,N); R.y=abs(R.y)+.002; R=normalize(R);

  // --- sombra (difusa: la luz se reparte dentro del agua turbia)
  float som=sombraSol(s*.0012), somD=mix(.42,1.,som);

  // --- reflejo del cielo y de la ciudad
  vec3 cie=cielo(R,s2);
  #ifdef REFLEJO
  if(uRef.x>.01){
    float D=clamp(dist*.22,14.,150.); vec4 q=uMatReflejo*vec4(vPos.x+R.x*D,max(R.y*D,0.),vPos.z+R.z*D,1.); vec2 ru=q.xy/q.w*.5+.5;
    float niv=clamp(log2(max(1.,sg*1.6*uRef.y*D/(D+dist))),0.,uRef.z); vec4 rf;
    #ifdef ALTA
      float dv=sg*uRef.y*.9*D/(D+dist)/uRef.y; rf=(textureLod(tReflejo,ru,niv)*2.+textureLod(tReflejo,ru+vec2(0.,dv),niv)+textureLod(tReflejo,ru-vec2(0.,dv),niv)+textureLod(tReflejo,ru+vec2(0.,2.*dv),niv))*.2;
    #else
      rf=textureLod(tReflejo,ru,niv);
    #endif
    vec2 bo=smoothstep(vec2(0.),vec2(.04),ru)*smoothstep(vec2(0.),vec2(.04),1.-ru); float k=uRef.x*bo.x*bo.y*step(0.,q.w)*(1.-smoothstep(uRef.w*.6,uRef.w,dist));
    cie=mix(cie,cie*(1.-rf.a)+rf.rgb,k);
  }
  #endif

  // --- destello del sol (Cox y Munk, elíptico según el viento)
  vec3 H=normalize(uLuzDir+V); vec2 sh=-H.xz/max(H.y,.02)-s; float hh=dot(sh,uViento.xy), ht=dot(sh,vec2(-uViento.y,uViento.x));
  float sx=s2*1.22, sy=s2*.78, pr=exp(-.5*(hh*hh/(sx*.5)+ht*ht/(sy*.5)))/(3.14159*sqrt(sx*sy));
  float hv=max(dot(H,V),0.), fh=.02+.98*pow(1.-hv,5.), nl=max(uLuzDir.y,.0), a1=sg*cot*.7, a2=sg*sqrt(1.-min(nl*nl,1.))/max(nl,.01)*.7;
  float sombM=1./(1.+max(0.,a1-.35)*.8+max(0.,a2-.35)*.8);
  vec3 bri=uLuzColor*(fh*pr*sombM/(4.*pow(H.y,4.)*max(V.y,.06)))*som;
  // exposición de cámara: el camino de sol conserva su forma y su centelleo sin quemarse entero
  vec2 az=normalize(uLuzDir.xz+1e-4); float bl=max(bri.r,max(bri.g,bri.b)), chis=mix(1.,.45+1.5*smoothstep(.35,.8,texture(tRuido,vec2(dot(p,vec2(-az.y,az.x))/420.,dot(p,az)/1300.)).g),smoothstep(900.,4000.,dist)*.8);
  bri*=bl>1e-4?1.55*(1.-exp(-bl*.085*chis))/bl:0.;

  // --- luz que sale del agua: color medido, turbidez y profundidad supuesta por la distancia
  float prof=(1.-exp(-d/(playa>.4?120.:26.)))*mix(2.2,9.,max(playa,smoothstep(.05,.4,rap)));
  float clar=1.-exp(-1.35*prof);
  vec3 col=turb*mix(vec3(1.22,1.16,1.02),vec3(.93,.97,1.),clar);
  col*=1.+(veta-.5)*.36*smoothstep(.05,.3,rap)+(rz.x-.5)*.14;
  col=mix(col,col*1.12+vec3(.008,.007,.004),est*.7);
  vec3 cen=uHoriz*.42+uAlto*.58; float Es=nl*(1.-fh*.5);
  vec3 cuerpo=col*(uLuzColor*(Es*somD*.3183)+cen*.95+uResplandor*.5);
  // luz a través de las crestas
  float cre=clamp(alt*.55+.12,0.,1.)*pow(max(dot(-V.xz,uLuzDir.xz)*.5+.5,0.),2.)*pow(1.-V.y,2.);
  cuerpo+=col*vec3(.75,1.25,.85)*uLuzColor*(cre*som*.42*smoothstep(-.02,.12,uLuzDir.y));

  vec3 c=cuerpo*(1.-F)+cie*F+bri;

  // --- espuma
  #ifdef ORILLA
  {
    float en=clamp(.10+uViento.z*.045,0.,.8)*mix(.5,1.,abrigo)+Hr*.6, pul=sin(uT*1.15+p.x*.31+p.y*.27+rz.y*21.)*.5+.5, k=texture(tRuido,p/4.7+uRacha*2.).g, k2=texture(tRuido,p/27.-uRacha).b;
    float an=.22+en*(1.1+1.2*pul)*(.45+1.1*k2), lin=1.-smoothstep(an*.4,an,vD), fin=smoothstep(1.6,.35,px/max(an,.3));
    esp+=lin*(.18+.82*smoothstep(.30,.72,k+.3*pul))*min(1.,en*1.25)*mix(.35,1.,fin)*(1.-smoothstep(16.,30.,ca.r*ca.r*255.));
  }
  #endif
  esp=clamp(esp,0.,1.);
  vec3 luzE=uLuzColor*(max(nl,.0)*mix(.45,1.,som)*.3183)+cen*.92+uResplandor*.6;
  c=mix(c,luzE*vec3(.80,.81,.78),esp*.93);

  // --- borde: el agua somera deja ver el fondo y moja la orilla
  float turbio=1.-exp(-2.6*max(prof,.0)), al=mix(turbio*.35+.65,1.,max(F,esp))*mix(orla,1.,smoothstep(.05,.4,playa));
  c=mix(c,vec3(.40,.31,.175)*luzE*(.92+.16*rz.y)+cie*F*.55,(1.-orla)*smoothstep(.05,.4,playa)); // arena mojada con brillo de cielo
  #ifdef ORILLA
  al=(1.-smoothstep(4.,7.,vD))*esp; c=luzE*vec3(.80,.81,.78);
  if(vD<0.){ al=mix(.34,.18,playa)*smoothstep(-1.-Hr*3.5,-.0,vD)*(1.-smoothstep(16.,30.,ca.r*ca.r*255.)); c=turb*.12*(cen+uLuzColor*nl*.3183); }
  #endif
  float cm=max(c.r,max(c.g,c.b)); c*=cm>.75?(.75+.25*(1.-exp(-(cm-.75)*2.2)))/cm:1.; c=mix(c,vec3(min(cm,1.)),.35*smoothstep(1.,2.2,cm));
  gl_FragColor=vec4(c,al*uOpacidad);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float nb=1.-exp(-cuad(dist*uNiebla.w)); gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(cielo(normalize(vec3(-V.x,.002,-V.z)),0.),1.)).rgb,nb);
  gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
}`;
