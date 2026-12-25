/* Animación de carga de la portada: cuaderno de espiral roja que pasa tiras con zooms de los proyectos.
   Toda la animación es una línea de tiempo calculada antes de empezar; cada fotograma se pinta desde el instante t.
   Solo corre si el <head> ha puesto la clase pl-on (portada, sin "reducir movimiento"); sale en cada carga.
   En pantallas verticales (móvil) el cuaderno va en vertical: espiral horizontal, tiras en columnas y las páginas pasan hacia arriba. */
(function(){
const root=document.documentElement;
if(!root.classList.contains('pl-on'))return;

// C color o gráfico · P foto · T tipografía: se alternan para que nunca coincidan dos del mismo tipo seguidas
const CATS='CCTPPPPCTTTPPPPCTPTPPPTCPTCTCTTTCCPPPPPCCC';
const V=innerHeight>innerWidth; // pantalla vertical (móvil)
const IMGS=[...CATS].map((_,i)=>'img/pl/'+(V?'m/':'')+'w'+String(i).padStart(2,'0')+'.webp'),CAT=[...CATS]; // m/: las mismas a 640 px
const IW=960,IH=1068;
const S={speed:75,dur:900,rows:2,hold:200,turns:2,grain:1}; // ajustes elegidos por Patricia (11 dic.)

/* ---------- piezas ---------- */
const ld=document.createElement('div');ld.id='pl';ld.setAttribute('aria-hidden','true');
ld.innerHTML='<div class="pl-half pl-l"></div><div class="pl-half pl-r"></div><div class="pl-flips"></div><div class="pl-spine"></div><div class="pl-grain"></div>';
const hl=ld.children[0],hr=ld.children[1],fl=ld.children[2],spine=ld.children[3],grain=ld.children[4];
const logo=document.createElement('div');logo.className='pl-logo';logo.setAttribute('aria-hidden','true');
document.body.append(logo,ld);
ld.classList.toggle('pl-v',V);

const coil=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 36'><defs><linearGradient id='g' x1='0' x2='1'><stop offset='0' stop-color='#6e080b'/><stop offset='.12' stop-color='#c8121a'/><stop offset='.3' stop-color='#ff3b33'/><stop offset='.38' stop-color='#ffd0c4'/><stop offset='.46' stop-color='#f0252a'/><stop offset='.75' stop-color='#c4111a'/><stop offset='.88' stop-color='#ff5a4a'/><stop offset='1' stop-color='#5a0507'/></linearGradient><linearGradient id='v' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#000' stop-opacity='.35'/><stop offset='.25' stop-color='#000' stop-opacity='0'/><stop offset='.8' stop-color='#000' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.45'/></linearGradient></defs><rect x='3' y='8' width='7' height='20' rx='2' fill='#0d0d0d' opacity='.8'/><rect x='34' y='8' width='7' height='20' rx='2' fill='#0d0d0d' opacity='.8'/><rect x='6' y='6' width='32' height='24' rx='3.5' fill='url(#g)'/><rect x='6' y='6' width='32' height='24' rx='3.5' fill='url(#v)'/><rect x='6.5' y='6.5' width='31' height='1.4' rx='.7' fill='#fff' opacity='.35'/></svg>`;
const noise=`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 -.2'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
ld.style.setProperty('--pl-coil',`url("data:image/svg+xml,${encodeURIComponent(coil)}")`);
ld.style.setProperty('--pl-coil-h',`url("data:image/svg+xml,${encodeURIComponent(coil.replace("viewBox='0 0 44 36'>","viewBox='0 0 36 44'><g transform='translate(36 0) rotate(90)'>").replace('</svg>','</g></svg>'))}")`);
ld.style.setProperty('--pl-noise',`url("data:image/svg+xml,${encodeURIComponent(noise)}")`);
if(!S.grain)grain.style.display='none';

/* ---------- imágenes ---------- */
// primero se calcula la animación y después se piden solo las imágenes que salen en ella
let ready=IMGS.map((_,i)=>i);
const loaded=[],keep=[];
function load(ids){ids.forEach(i=>{const im=new Image();keep.push(im);im.fetchPriority='high';im.src=IMGS[i];
  // decode(): llega ya descomprimida y no frena el fotograma en el que aparece
  im.decode().then(()=>loaded.push(i),()=>{})})}
const used=tl=>[...new Set(tl.rs.flatMap(R=>[R.l0,R.r0,...R.flips.flatMap(f=>[f.toL,f.toR])]))].filter(i=>i!=null);
const decks={C:[],P:[],T:[]};let lastCat='';
function draw(c){const d=decks[c];if(!d.length){const pool=ready.filter(i=>CAT[i]===c);for(let i=pool.length;i>1;i--){const j=Math.random()*i|0;[pool[i-1],pool[j]]=[pool[j],pool[i-1]]}d.push(...pool)}return d.shift()}
function pick(not,ex){
  if(!ready.length)return 0;
  const avoid=new Set([lastCat,not>=0?CAT[not]:'']);
  const cats=['C','P','T'].filter(c=>!avoid.has(c)&&ready.some(i=>CAT[i]===c));
  const c=cats.length?cats[Math.random()*cats.length|0]:CAT[ready[0]];
  let k=draw(c),n=0;
  // nunca una imagen que ya está a la vista en otra tira
  while((k===undefined||k===not||(ex&&ex.has(k)))&&n++<40){const cc=cats.length?cats[n%cats.length]:c;k=draw(cc)}
  if(k===undefined)k=ready[0];
  lastCat=CAT[k];return k}

/* ---------- geometría: la imagen cubre la página entera y cada tira enseña su trozo ---------- */
let rows=[],TL=null,T=0,LG=null;
function geo(){
  const pw=V?innerWidth:innerWidth/2,ph=V?innerHeight/2:innerHeight,s=Math.max(pw/IW,ph/IH),bw=IW*s,bh=IH*s;
  ld.style.setProperty('--bw',bw+'px');ld.style.setProperty('--bh',bh+'px');
  ld.style.setProperty('--ox',(pw-bw)/2+'px');ld.style.setProperty('--oy',(ph-bh)/2+'px');
  rows.forEach((r,i)=>{for(const el of [r.L,r.R,r.leaf]){
    if(V){el.style.setProperty('--rt','0px');el.style.setProperty('--rh',ph+'px');el.style.setProperty('--rl',pw/S.rows*i+'px');el.style.setProperty('--rw',pw/S.rows+'px')}
    else{el.style.setProperty('--rt',ph/S.rows*i+'px');el.style.setProperty('--rh',ph/S.rows+'px');el.style.setProperty('--rl','0px');el.style.setProperty('--rw','100%')}}});
  LG=null;if(TL)render(T);
}
for(let i=0;i<S.rows;i++){
  const L=document.createElement('div'),R=document.createElement('div'),leaf=document.createElement('div');
  L.className=R.className='pl-row';L.innerHTML=R.innerHTML='<div class="pl-face"></div>';
  leaf.className='pl-leaf';leaf.innerHTML='<div class="pl-face"></div><div class="pl-face pl-back"></div><div class="pl-shade"></div>';
  hl.append(L);hr.append(R);fl.append(leaf);rows.push({L,R,leaf,c:{}});
}
geo();addEventListener('resize',geo);

/* ---------- curvas ---------- */
function bez(x1,y1,x2,y2){const A=(a,b)=>1-3*b+3*a,B=(a,b)=>3*b-6*a,C=a=>3*a,f=(t,a,b)=>((A(a,b)*t+B(a,b))*t+C(a))*t,d=(t,a,b)=>3*A(a,b)*t*t+2*B(a,b)*t+C(a);
  return x=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;for(let k=0;k<8;k++){const e=f(t,x1,x2)-x,dd=d(t,x1,x2);if(Math.abs(e)<1e-5||!dd)break;t-=e/dd}return f(t,y1,y2)}}
const ePage=bez(.3,.05,.15,1),eSlide=bez(.55,0,.15,1),eRise=bez(.6,0,.15,1);
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,p)=>a+(b-a)*p;

/* ---------- línea de tiempo ---------- */
function plan(){
  const n=S.rows,fd=Math.max(260,S.speed*3),iv=S.speed*1.15,st=70;
  const vis=new Set();
  const rs=rows.map(()=>{const l=pick(-1,vis);vis.add(l);const r=pick(l,vis);vis.add(r);return{l0:l,r0:r,cur:{l,r},free:0,flips:[]}});
  const others=(i,side)=>{const x=new Set();rs.forEach((R,j)=>{if(j!==i){x.add(R.cur.l);x.add(R.cur.r);if(R.prev){x.add(R.prev.l);x.add(R.prev.r)}}else x.add(side==='l'?R.cur.r:R.cur.l)});return x};
  const two=i=>{const nl=pick(rs[i].cur.l,others(i,'l'));const ex=others(i,'r');ex.add(nl);const nr=pick(nl,ex);return[nl,nr]};
  const add=(i,t,nl,nr,d)=>{const R=rs[i],at=Math.max(t,R.free);R.flips.push({t:at,d,from:R.cur.r,toL:nl,toR:nr});R.prev=R.cur;R.cur={l:nl,r:nr};R.free=at+d;return at};
  let t=fd*.4;
  while(t<S.dur){
    if(Math.random()<.35){for(let i=0;i<n;i++){const[nl,nr]=two(i);add(i,t+i*st,nl,nr,fd)}}
    else{let bi=0;for(let i=1;i<n;i++)if(rs[i].free<rs[bi].free||(rs[i].free===rs[bi].free&&Math.random()<.5))bi=i;
      const[nl,nr]=two(bi);add(bi,t,nl,nr,fd)}
    t+=iv*(.94+Math.random()*.12);
  }
  // últimas páginas: frenan poco a poco; la última se lleva la página derecha y deja ver la portada
  let ft=Math.max(t,...rs.map(r=>r.free-fd*.5)),lastStart=0,lastEnd=0,lastD=fd;
  for(let k=0;k<S.turns;k++){
    const isLast=k===S.turns-1,d=fd*(1+.22*(k+1));
    let s0=Infinity;
    for(let i=0;i<n;i++){let nl,nr=null;if(isLast)nl=pick(rs[i].cur.l,others(i,'l'));else[nl,nr]=two(i);const at=add(i,ft+i*st,nl,nr,d);s0=Math.min(s0,at);lastEnd=Math.max(lastEnd,at+d)}
    if(isLast){lastStart=s0;lastD=d}
    ft=s0+d*.62;
  }
  const slide=lastEnd-lastD*.12,slideD=900,rise=slide+slideD*.55+S.hold,riseD=1000;
  return{rs,lastStart,lastD,slide,slideD,rise,riseD,end:rise+riseD+120};
}

const site=[...document.body.children].filter(el=>el!==ld&&el!==logo&&!/^(SCRIPT|STYLE)$/.test(el.tagName));let siteO='0';
/* ---------- un fotograma exacto para el instante t (ms) ---------- */
const setBg=(el,c,k,i)=>{if(c[k]!==i){c[k]=i;el.style.backgroundImage=i==null?'none':`url(${IMGS[i]})`}};
const setV=(el,c,k,v)=>{if(c[k]!==v){c[k]=v;el.style.visibility=v?'visible':'hidden'}};
function logoGeo(){
  const W=innerWidth,H=innerHeight,big=Math.min(W*(V?.78:.5),720);
  logo.style.setProperty('--pl-lw',big+'px');
  // sitio real del logo (mismas fórmulas que .logo y .logo .mark, o su caja si ya está maquetado)
  let tx=Math.max(16,72*W/1400),ty=Math.max(14,34*W/1400),tw=Math.min(210,Math.max(104,150*W/1400));
  const l=document.querySelector('#logo .mark')||document.getElementById('logo'),r=l&&l.getBoundingClientRect();
  if(r&&r.width){tx=r.left;ty=r.top;tw=r.width}
  return{cx:(W-big)/2,cy:(H-big*.235)/2,tx,ty,sc:tw/big};
}
function render(t){
  const tl=TL;
  tl.rs.forEach((R,i)=>{
    const row=rows[i],c=row.c;let l=R.l0,r=R.r0,act=null;
    for(const f of R.flips){if(t>=f.t+f.d){l=f.toL;r=f.toR}else{if(t>=f.t){act=f;r=f.toR}break}}
    setBg(row.L.firstChild,c,'l',l);
    setV(row.R,c,'rv',r!=null);if(r!=null)setBg(row.R.firstChild,c,'r',r);
    setV(row.leaf,c,'fv',!!act);
    if(act){
      const p=ePage(cl((t-act.t)/act.d));
      setBg(row.leaf.children[0],c,'ff',act.from);setBg(row.leaf.children[1],c,'fb',act.toL);
      row.leaf.style.transform=V?`rotateX(${180*p}deg) translateZ(${16*Math.sin(Math.PI*p)}px)`:`rotateY(${-180*p}deg) translateZ(${16*Math.sin(Math.PI*p)}px)`;
      row.leaf.children[2].style.opacity=(.28*Math.sin(Math.PI*p)).toFixed(3);
    }
  });
  const inLast=t>=tl.lastStart;
  ld.classList.toggle('pl-fin',inLast);
  ld.style.backgroundColor=inLast?'transparent':'';
  grain.style.opacity=inLast?.265*cl(1-(t-tl.lastStart)/tl.lastD):'';
  const pr=eRise(cl((t-tl.rise)/tl.riseD));
  // opacidad directa en cada bloque: con una variable en <html> se recalculaban los estilos de toda la web en cada fotograma
  const o=inLast?lerp(.14,1,pr).toFixed(3):'0';
  if(o!==siteO){siteO=o;site.forEach(el=>{el.style.opacity=o})}
  // el cuadernillo se desliza a la izquierda (en móvil, hacia arriba)
  const ps=eSlide(cl((t-tl.slide)/tl.slideD)),ax=V?'Y':'X',dx=-((V?innerHeight:innerWidth)/2+(V?spine.offsetHeight:spine.offsetWidth)+40)*ps;
  const tr=ps?`translate${ax}(${dx}px)`:'';hl.style.transform=fl.style.transform=tr;
  spine.style.transform=`translate${ax}(calc(-50% + ${dx}px))`;
  ld.style.visibility=ps>=1?'hidden':'';
  // logo: en el centro bajo las páginas y luego sube a su sitio
  if(!LG)LG=logoGeo();
  logo.style.opacity=inLast?1:0;
  logo.style.transform=`translate(${lerp(LG.cx,LG.tx,pr)}px,${lerp(LG.cy,LG.ty,pr)}px) scale(${lerp(1,LG.sc,pr)})`;
}

/* ---------- reproducción ---------- */
let done=false;
function finish(){
  if(done)return;done=true;
  root.classList.remove('pl-on');site.forEach(el=>el.style.removeProperty('opacity'));
  ld.remove();logo.remove();removeEventListener('resize',geo);
}
function go(){
  const t0=performance.now();
  const loop=now=>{T=Math.min(now-t0,TL.end);render(T);if(T<TL.end)requestAnimationFrame(loop);else finish()};
  render(0);requestAnimationFrame(loop);
}
// espera a las imágenes de la animación para que ningún fotograma cambie de golpe; si la conexión es lenta, a los 2,5 s se recalcula con las que haya
TL=plan();const need=used(TL);load(need);
const w0=performance.now();
(function wait(){
  if(loaded.length>=need.length)return go();
  if(performance.now()-w0>2500&&loaded.length>=8){ready=loaded.slice();decks.C=[];decks.P=[];decks.T=[];TL=plan();return go()}
  if(performance.now()-w0>8000)return finish(); // sin imágenes: se muestra la web sin animación
  setTimeout(wait,50);
})();
})();
