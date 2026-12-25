// Capa de rutas en el visor: datos, lista, tarjeta, toque, encuadre y regreso. RAIZ=web/dist node pruebas/rutas.mjs
import fs from 'node:fs'; import { abrir } from './arnes.mjs';
const di = (...a) => process.stdout.write(a.join(' ') + '\n'), ANCHO = 390, ALTO = 700, p = await abrir({ raiz: process.env.RAIZ ?? 'web/dist', html: 'index.html', consulta: '?congelado=1&calidad=ligera', ancho: ANCHO, alto: ALTO, dpr: 1, silencio: true, medios: { 'prefers-reduced-motion': 'reduce' } }); let mal = 0; const ok = (n, x, d = '') => { if (!x) mal++; di(x ? 'bien' : 'MAL ', n, d); };
try {
  await p.esperar(undefined, 4); await p.evaluar('for(let i=0;i<200&&!window.atlas?.ui;i++) await dormir(100); mapa.triggerRepaint=()=>{};');
  // jsdom no maqueta: se le dan a la tarjeta las medidas que tiene en el teléfono
  const r = await p.evaluar(`const A=window.atlas,U=A.ui,R=A.api.rutas,T=U.tarjeta,q=s=>document.querySelector(s),toca=e=>e.dispatchEvent(new window.MouseEvent('click',{bubbles:true})),n=()=>mapa.getStyle().sources.ruta.data.features.filter(f=>f.geometry.type==='LineString').length,o={};
    const H={baja:60,media:190,alta:322}; T.e.getBoundingClientRect=()=>{ const h=T.e.hidden?0:H[T.alto]; return {left:0,right:${ANCHO},width:h?${ANCHO}:0,height:h,top:${ALTO}-63-h,bottom:${ALTO}-63}; }; T.chico={matches:true};
    // buscar "ruta 24" sin haber abierto la capa
    U.abrir('buscar'); await R.leer(); await dormir(400); const b0=q('#q'); b0.value='ruta 24'; b0.dispatchEvent(new window.Event('input')); o.busca=q('.panel li').textContent; U.abrir('buscar');
    await U.capa('rutas'); o.vis=mapa.getLayoutProperty('rutas-red','visibility'); o.leyenda=!!q('.leyenda [data-abrir="rutas"]');
    U.abrir('rutas'); await dormir(300); const lista=()=>[...document.querySelectorAll('.panel [data-ruta]')].map(b=>b.dataset.ruta); o.lista=lista().length; const i=q('#qr'); i.value='playa'; i.dispatchEvent(new window.Event('input')); o.playa=lista().join();
    // de la lista a la ruta, con las vecinas de la búsqueda
    toca(q('.panel [data-ruta="83"]')); await dormir(200); o.r83=T.r?.n; o.serie=T.serie?.l.length; o.trazo=n();
    toca(q('.tr-tira [data-ruta="7"]')); await dormir(200); o.r7=T.r?.n; o.serie7=T.serie?.l.length;
    // bajar, subir y detalles: la ruta sigue
    toca(q('[data-tr="alto"]')); o.baja=T.alto+' '+n(); toca(q('[data-tr="alto"]')); toca(q('[data-tr="mas"]')); o.alta=T.alto+' '+n(); toca(q('[data-tr="mas"]'));
    const P=(t,y)=>{ const e=new window.Event(t,{bubbles:true}); e.clientY=y; e.pointerId=1; return e; }; const cab=()=>q('.tr-cab h2'); cab().dispatchEvent(P('pointerdown',500)); T.e.dispatchEvent(P('pointermove',580)); T.e.dispatchEvent(P('pointerup',580)); o.dedo=T.alto+' '+n(); cab().dispatchEvent(P('pointerdown',600)); T.e.dispatchEvent(P('pointermove',560)); T.e.dispatchEvent(P('pointerup',560)); o.dedo2=T.alto+' '+n();
    // un lugar encima y de regreso; Escape; lista y de regreso
    U.irSitio(A.nombres.l[5]??{n:'x',lon:-97.86,lat:22.23,r:1,t:'',f:''},false); o.lugar=n()+' '+q('.ficha').hidden; U.cerrarFicha(); o.tras=n()+' '+T.r?.n; document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'})); o.esc=n(); toca(q('.tr-botones [data-abrir="rutas"]')); await dormir(200); o.vuelve=q('#qr')?.value+' '+q('.panel [aria-current]')?.dataset.ruta+' '+n(); U.abrir('rutas');
    // sentidos
    toca(q('[data-tr="i"]')); o.i=T.ver+n(); toca(q('[data-tr="v"]')); o.v=T.ver+n(); toca(q('[data-tr="v"]')); o.iv=T.ver+n();
    // tocar otra calle no quita la elegida
    U.mostrarRutas([R.por.get('24'),R.por.get('10')]); o.calle=T.r?.n+' '+n()+' '+T.serie.l.length; toca(q('.tr-tira [data-ruta="24"]')); await dormir(200); o.f24=T.e.textContent; o.t24=T.r.n;
    // encuadre de todas las rutas en el espacio libre, con la tarjeta media
    const fuera=[]; for(const x of R.l.filter(r=>r.ida)){ T.mostrar(x.n,{serie:null}); await dormir(0); const [x0,y0,x1,y1]=T.libre(); let m=0; for(const c of R.pts=R.dentro&&(x.pts??(R.dentro([-99,21,-96,24]),x.pts))){ const k=mapa.project(c); m=Math.max(m,x0-k.x,k.x-x1,y0-k.y,k.y-y1); } if(m>7) fuera.push(x.n+':'+m.toFixed(0)); } o.fuera=fuera; o.libre=T.libre();
    U.irRuta('64',null); await dormir(100); o.f64=T.e.textContent; o.t64=n(); toca(q('[data-tr="quitar"]')); o.quita=n()+' '+T.e.hidden+' '+T.hay+' '+document.body.classList.contains('con-ruta');
    U.mostrarRutas(R.l.slice(0,3)); o.elige=q('.transporte h2').textContent+' '+document.querySelectorAll('.transporte [data-ruta]').length; toca(q('.transporte [data-ruta]')); await dormir(100); o.elegida=T.r?.n; o.enlace=A.api.enlace();
    const L=R.l.filter(r=>!r.sin); o.n=L.length; o.con=L.filter(r=>r.ida).length; o.malas=L.filter(r=>{ if(!r.ida) return false; let x=r.ida[0],y=r.ida[1],m=0; for(let j=2;j<r.ida.length;j+=2){ x+=r.ida[j]; y+=r.ida[j+1]; if(x<-98.2e5||x>-97.6e5||y<22e5||y>22.8e5) m=1; } return m; }).map(r=>r.n);
    await U.capa('ciudad'); o.limpia=n(); o.fuera2=mapa.getLayoutProperty('rutas-red','visibility')+T.hay; return o;`);
  const { f24, f64, ...resto } = r; di(JSON.stringify(resto));
  ok('buscador general encuentra "ruta 24"', /^Ruta 24/.test(r.busca), r.busca); ok('capa y leyenda', r.vis === 'visible' && r.leyenda); ok(`lista ${r.lista} de ${r.n}, con trazo ${r.con}`, r.lista === r.n && r.con > 80); ok('buscar playa', /(^|,)83(,|$)/.test(r.playa) && /(^|,)7(,|$)/.test(r.playa)); ok('de la lista a la ruta, con vecinas', r.r83 === '83' && r.serie > 1 && r.trazo === 2 && r.r7 === '7' && r.serie7 === r.serie);
  ok('bajar la tarjeta no quita la ruta', r.baja === 'baja 2' && r.alta === 'alta 2'); ok('con el dedo tampoco', r.dedo === 'baja 2' && r.dedo2 === 'media 2'); ok('un lugar encima, Escape y la lista tampoco', r.lugar === '2 false' && r.tras === '2 7' && r.esc === 2 && r.vuelve === 'playa 7 2', [r.lugar, r.tras, r.esc, r.vuelve].join(' / ')); ok('sentidos', r.i === 'i1' && r.v === 'v1' && r.iv === 'iv2'); ok('tocar otra calle conserva la elegida', r.calle === '7 2 2' && r.t24 === '24');
  ok('ficha 24 avisa el cambio', /Cambió/.test(f24) && /2022/.test(f24)); ok('todas las rutas caben en la zona libre', !r.fuera.length, r.fuera.join(' ')); ok('ruta 64 sin trazo', /Sin recorrido/.test(f64) && r.t64 === 0); ok('solo Quitar la quita', r.quita === '0 true false false'); ok('calle sin ruta elegida: ' + r.elige, /^Pasan 3 rutas 3$/.test(r.elige) && r.elegida); ok('el enlace lleva la ruta', /ruta=\d+/.test(r.enlace)); ok('coordenadas dentro del mapa', !r.malas.length); ok('al cambiar de capa se limpia', r.limpia === 0 && r.fuera2 === 'nonefalse');
} catch (e) { mal++; di('MAL', e.stack); } void fs;
di(mal ? mal + ' fallas' : 'todas bien'); process.exit(mal ? 1 : 0);
