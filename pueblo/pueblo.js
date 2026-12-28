{
const $=i=>document.getElementById(i), still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ico=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,k)=>a+(b-a)*k;

/* ---------- datos ---------- */
// win = [x0,y0,x1,y1] de cada ventana en el dibujo; ch = chimenea; base = línea del suelo
const H=[
{id:'ango',n:'Angö',es:'Apaciguarme',fr:"M'apaiser",c:'#f3cfd2',w:329,h:690,base:640,ch:[61,122],win:[[222,526,242,558],[146,502,203,532],[152,391,193,454],[152,294,193,356],[152,190,195,250]]},
{id:'soi',n:'Soï',es:'Comprenderme',fr:'Me comprendre',c:'#d9d8f2',w:350,h:678,base:628,ch:[62,76],win:[[143,503,210,622],[81,343,121,426],[226,342,267,426],[81,226,121,305],[226,222,267,304],[131,94,216,178]]},
{id:'valo',n:'Valö',es:'Reconstruirme',fr:'Me reconstruire',c:'#d3e5cd',w:528,h:619,base:570,ch:[137,2],win:[[327,418,347,452],[242,388,309,420],[95,412,146,498],[402,412,453,498],[95,272,146,358],[402,270,453,357],[247,110,284,171]]},
{id:'fray',n:'Fräy',es:'Atreverme',fr:'Oser',c:'#fbdcc6',w:501,h:558,base:508,ch:[332,2],win:[[185,378,203,408],[99,353,162,387],[271,360,306,432],[389,360,429,432],[111,241,149,310],[271,241,306,310],[389,240,429,312],[104,124,157,176],[390,141,428,179]]},
{id:'nor',n:'Nör',es:'Dar sentido',fr:'Donner du sens',c:'#f2dfb4',w:702,h:590,base:540,ch:[240,2],win:[[118,434,168,502],[275,372,331,476],[576,354,631,466],[75,358,123,410],[156,356,204,408],[112,191,151,246],[282,248,336,318],[434,244,484,307],[559,238,613,307]]},
{id:'lie',n:'Lië',es:'Mis relaciones',fr:'Me relier',c:'#cbe1ef',w:623,h:533,base:484,ch:[565,64],win:[[252,358,271,388],[380,358,399,388],[301,328,351,363],[50,298,105,395],[144,298,201,395],[471,298,527,395],[305,228,346,286],[121,147,169,230],[477,147,527,230]]}];
const by=Object.fromEntries(H.map(h=>[h.id,h]));
const HAB=[['b1','ango','Respirar un minuto','Respirer une minute'],['b2','soi','Escribir cómo me siento','Écrire ce que je ressens'],['b3','valo','Mover el cuerpo','Bouger mon corps'],['b4','fray','Decir que no a algo','Dire non à quelque chose'],['b5','nor','Un rato para lo que me importa','Un moment pour ce qui compte'],['b6','lie','Hablar con alguien que quiero','Parler à quelqu’un que j’aime'],['b7','ango','Soltar el celular un rato','Poser mon téléphone un moment'],['b8','valo','Acostarme a mi hora','Me coucher à mon heure']];
const T={es:{mood:'¿Qué clima hay hoy por dentro?',care:'Lo que me cuida',edit:'Editar',done:'Listo',water:'Mi agua',drink:'Bebí un vaso',undo:'Quitar uno',thanks:'Algo bueno de hoy',thanks2:'Escríbelo y suéltalo. De noche lo verás brillar como una estrella sobre el pueblo.',ph:'El café con sol en la ventana',release:'Soltar el farolito',week:'Mi semana',week2:'Aquí no hay rachas que perder. Cada ventana encendida cuenta.',foot:'Lo que escribes se guarda solo en este navegador. Si borras sus datos, se pierde.',name:'¿Qué quieres hacer?',house:'¿En qué casita vive?',save:'Guardar',cancel:'Cancelar',del:'Borrar',nuevo:'Nuevo hábito',cambiar:'Cambiar hábito',add:'Añadir un hábito',bt:'Un minuto con Angö',inn:'Inhala',out:'Exhala',stop:'Terminar',secs:n=>`Quedan ${n} segundos`,count:(a,b)=>a==b&&b?'Todo el pueblo está encendido.':a?`${a} de ${b} encendidos`:'Toca uno y mira el pueblo.',cups:n=>n?(n<8?'Cada vaso hace crecer la planta.':'Floreció. Qué bien te cuidas.'):'La maceta espera su primer vaso.',g:['Buenas noches','Buenos días','Buenas tardes','Buenas noches'],times:['Ahora','Amanecer','Mediodía','Atardecer','Noche'],play:'Ver un día entero',lit:h=>`${h.n} se encendió`,all:'¡Todo el pueblo está encendido!',pl:'Ver casitas a la izquierda',pr:'Ver casitas a la derecha',up:'Ahí va tu farolito.',bow:'Salió el arcoíris.',br:'Respirar un minuto',scene:(a,b)=>`Pueblo de seis casitas en acuarela. ${a} de ${b} hábitos encendidos hoy.`},
fr:{mood:'Quel temps fait-il en toi ?',care:'Ce qui prend soin de moi',edit:'Modifier',done:'Terminé',water:'Mon eau',drink:'J’ai bu un verre',undo:'En retirer un',thanks:'Une bonne chose aujourd’hui',thanks2:'Écris-la et laisse-la partir. La nuit, elle brillera comme une étoile au-dessus du village.',ph:'Un café au soleil, à la fenêtre',release:'Lâcher la lanterne',week:'Ma semaine',week2:'Ici, aucune série à perdre. Chaque fenêtre allumée compte.',foot:'Ce que tu écris reste uniquement dans ce navigateur. Si tu effaces ses données, c’est perdu.',name:'Que veux-tu faire ?',house:'Dans quelle Casita ?',save:'Enregistrer',cancel:'Annuler',del:'Supprimer',nuevo:'Nouvelle habitude',cambiar:'Modifier l’habitude',add:'Ajouter une habitude',bt:'Une minute avec Angö',inn:'Inspire',out:'Expire',stop:'Terminer',secs:n=>`Encore ${n} secondes`,count:(a,b)=>a==b&&b?'Tout le village est allumé.':a?`${a} sur ${b} allumées`:'Touches-en une et regarde le village.',cups:n=>n?(n<8?'Chaque verre fait pousser la plante.':'Elle a fleuri. Tu prends bien soin de toi.'):'Le pot attend son premier verre.',g:['Bonne nuit','Bonjour','Bon après-midi','Bonsoir'],times:['Maintenant','Aube','Midi','Coucher du soleil','Nuit'],play:'Voir une journée entière',lit:h=>`${h.n} s’est allumée`,all:'Tout le village est allumé !',pl:'Voir les Casitas à gauche',pr:'Voir les Casitas à droite',up:'Ta lanterne s’envole.',bow:'Un arc-en-ciel est sorti.',br:'Respirer une minute',scene:(a,b)=>`Village de six maisons à l’aquarelle. ${a} habitudes sur ${b} allumées aujourd’hui.`}};
const M=[
['sol','Alegría','Joie','Sale el sol y llegan las mariposas.','Le soleil sort et les papillons arrivent.','<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>'],
['calma','Calma','Calme','Cielo tranquilo. No hay que hacer nada con esto, solo estar.','Ciel tranquille. Rien à faire, juste être là.','<path d="M7 18h10a4 4 0 0 0 .6-7.9A6 6 0 0 0 6.2 11.300A3.400 3.400 0 0 0 7 18z"/>'],
['niebla','Cansancio','Fatigue','Baja la niebla. Hoy se vale ir más despacio.','La brume descend. Aujourd’hui, tu peux ralentir.','<path d="M4 8h11M18 8h2M3 12h4M10 12h11M5 16h9M17 16h3"/>'],
['lluvia','Tristeza','Tristesse','Llueve en el pueblo. El jardín también necesita esta agua.','Il pleut sur le village. Le jardin a aussi besoin de cette eau.','<path d="M7 14h10a3.700 3.700 0 0 0 .5-7.300A5.600 5.600 0 0 0 6.500 7.700A3.200 3.200 0 0 0 7 14zM8.500 17l-1 3M12.500 17l-1 3M16.500 17l-1 3"/>'],
['viento','Ansiedad','Anxiété','Sopla el viento. Puedes parar un momento y respirar.','Le vent souffle. Tu peux t’arrêter un instant et respirer.','<path d="M3 9h11a3 3 0 1 0-2.700-4.300M3 13h15.500a2.800 2.800 0 1 1-2.500 4M3 17h7"/>']];

const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let D={v:1,lang:(navigator.language||'es').startsWith('fr')?'fr':'es',hab:HAB.map(([id,h,es,fr])=>({id,h,es,fr})),days:{},notes:[],ev:[],pr:[],vid:[],tx:[],cats:null,goals:[],pages:{},cur:'EUR',fired:{}};
try{const s=JSON.parse(localStorage.getItem('casita-pueblo'));if(s&&s.v===1)D={...D,...s}}catch(e){}
const save=()=>{try{localStorage.setItem('casita-pueblo',JSON.stringify(D))}catch(e){window.PU?.full()}};
let key=day();
const today=()=>D.days[key]??={done:[],water:0,mood:null,of:0};
const t=k=>T[D.lang][k], lab=h=>h.name??h[D.lang];
const isDone=id=>today().done.includes(id);

/* ---------- interfaz ---------- */
let part=-1,editing=false,draft=null;
const TI=[null,6.7,12.5,18.7,22.5];
const tIco=['<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>','<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 3v6M9 6l3-3 3 3M4 11l1.500 1.200M20 11l-1.500 1.200"/>',M[0][5],'<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 3v6M9 6l3 3 3-3M4 11l1.500 1.200M20 11l-1.500 1.200"/>','<path d="M19.500 14.500A8 8 0 1 1 10 4.500a6.500 6.500 0 0 0 9.500 10z"/>'];
const pic=(h,extra='')=>`<img src="art/${h.id}.webp" alt=""><img src="art/${h.id}-luz.webp" alt=""${extra}>`;
let slot=0;
function draw(){
 document.documentElement.lang=D.lang;
 for(const e of document.querySelectorAll('[data-t]'))e.textContent=t(e.dataset.t);
 $('lang').textContent=D.lang=='es'?'FR':'ES';$('lang').setAttribute('aria-label',D.lang=='es'?'Passer en français':'Cambiar a español');
 $('tnote').placeholder=t('ph');$('tnote').setAttribute('aria-label',t('thanks'));
 $('date').textContent=new Date().toLocaleDateString(D.lang=='es'?'es':'fr-FR',{weekday:'long',day:'numeric',month:'long'});
 part=-1;
 $('play').setAttribute('aria-label',t('play'));$('play').title=t('play');$('pl').setAttribute('aria-label',t('pl'));$('pr').setAttribute('aria-label',t('pr'));
 $('times').innerHTML=tIco.map((d,i)=>`<button data-i="${i}" aria-pressed="${i==slot}" aria-label="${t('times')[i]}" title="${t('times')[i]}">${ico(d)}</button>`).join('');
 const d=today(),m=M.find(x=>x[0]==d.mood);
 $('moods').innerHTML=M.map(x=>`<button data-m="${x[0]}" aria-pressed="${x==m}">${ico(x[5])}${D.lang=='es'?x[1]:x[2]}</button>`).join('');
 $('feel').innerHTML=m?esc(D.lang=='es'?m[3]:m[4])+(m[0]=='viento'?` <button class="link" id="fb">${t('br')}</button>`:''):'';
 const n=D.hab.filter(h=>isDone(h.id)).length;$('count').textContent=t('count')(n,D.hab.length);
 $('land').setAttribute('aria-label',t('scene')(n,D.hab.length));
 $('edit').textContent=t(editing?'done':'edit');$('cards').className=editing?'edit':'';
 $('cards').innerHTML=D.hab.map(h=>{const c=by[h.h];return `<button class="card" data-id="${esc(h.id)}" ${editing?'':`aria-pressed="${isDone(h.id)}"`} style="background:${c.c}"><span class="ok">${ico('<path d="M5 12.500l4.500 4.500L19 7.500"/>')}</span><span class="h"><span class="pic">${pic(c)}</span></span><b>${esc(lab(h))}</b><small>${c.n}, ${c[D.lang].toLowerCase()}</small></button>`}).join('')+`<button class="card" id="add">${ico('<path d="M12 4v16M4 12h16"/>')}<b>${t('add')}</b></button>`;
 water();
 $('notes').innerHTML=D.notes.slice(-4).reverse().map(x=>`<li><small>${esc(new Date(x.d+'T12:00').toLocaleDateString(D.lang,{day:'numeric',month:'short'}))}</small>${esc(x.t)}</li>`).join('');
 week();window.PU?.draw();
}
function week(){
 const now=new Date(),mon=new Date(now);mon.setDate(now.getDate()-(now.getDay()+6)%7);
 $('week').innerHTML=[0,1,2,3,4,5,6].map(i=>{const d=new Date(mon);d.setDate(mon.getDate()+i);const k=day(d),r=D.days[k],is=k==key,of=is?D.hab.length:r?.of||0,n=is?D.hab.filter(h=>isDone(h.id)).length:Math.min(r?.done.length||0,of),h=H[i%6],q=of?n/of:0;
 // la luz sube desde la planta baja
 return `<div class="${is?'now':''}"><div class="pic ${n||is?'':'none'}"><span>${pic(h,` style="clip-path:inset(${100-q*100}% 0 0)"`)}</span></div><b>${d.toLocaleDateString(D.lang,{weekday:'narrow'}).toUpperCase()}</b><small>${k>key?'':of?`${n}/${of}`:'0'}</small></div>`}).join('');
}
$('pot').innerHTML=['tallo','h1','h2','h3','h4','flor','maceta'].map(n=>`<img id="p-${n}" src="art/pl-${n}.webp" alt="">`).join('');
const org={h1:'48% 53%',h2:'51% 48%',h3:'48% 34%',h4:'51% 32%',flor:'50% 24%'};for(const k in org)$('p-'+k).style.transformOrigin=org[k];
function water(){const n=today().water;$('cups').textContent=n+' / 8';$('wtxt').textContent=t('cups')(n);$('undrink').style.visibility=n?'':'hidden';
 const at={h1:3,h2:4,h3:6,h4:7,flor:8};for(const k in at)$('p-'+k).style.transform=n>=at[k]?'scale(1)':'scale(0)';
 $('p-tallo').style.clipPath=`inset(${mix(61,20,[0,.3,.5,.62,.75,.85,.95,1,1][Math.min(n,8)])}% 0 0)`}
let sayT;function say(s,ms=2600){$('say').textContent=s;$('say').classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>$('say').classList.remove('on'),ms)}

function toggle(id){
 const d=today(),h=D.hab.find(x=>x.id==id);if(!h)return;const on=!isDone(id);
 d.done=on?[...d.done,id]:d.done.filter(x=>x!=id);d.of=D.hab.length;save();
 const c=document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);c?.setAttribute('aria-pressed',on);
 const n=D.hab.filter(x=>isDone(x.id)).length;$('count').textContent=t('count')(n,D.hab.length);$('land').setAttribute('aria-label',t('scene')(n,D.hab.length));week();
 focus(h.h);
 if(on){burst(h.h);if(n==D.hab.length){say(t('all'),4500);party()}else if(d.mood=='lluvia'){W.bow=1;say(t('bow'))}else say(t('lit')(by[h.h]))}
}
$('cards').onclick=e=>{const b=e.target.closest('.card');if(!b)return;if(b.id=='add')return open(null);if(editing)return open(b.dataset.id);
 if(b.dataset.id=='b1'&&!isDone('b1'))return breathe();toggle(b.dataset.id)};
$('edit').onclick=()=>{editing=!editing;draw()};
$('moods').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=today();d.mood=d.mood==b.dataset.m?null:b.dataset.m;W.bow=0;save();draw();document.querySelector(`[data-m=${b.dataset.m}]`).focus({preventScroll:true})};
$('feel').onclick=e=>{if(e.target.id=='fb')breathe()};
$('lang').onclick=()=>{D.lang=D.lang=='es'?'fr':'es';save();draw()};
$('drink').onclick=()=>{const d=today();if(d.water<20)d.water++;save();const c=$('can');c.classList.remove('go');void c.offsetWidth;c.classList.add('go');setTimeout(()=>c.classList.remove('go'),1700);setTimeout(water,still?0:600)};
$('undrink').onclick=()=>{const d=today();d.water=Math.max(0,d.water-1);save();water()};
$('tf').onsubmit=e=>{e.preventDefault();const v=$('tnote').value.trim();if(!v)return;D.notes.push({d:key,t:v});save();$('tnote').value='';$('tnote').blur();draw();
 scrollTo({top:0,behavior:still?'auto':'smooth'});setTimeout(()=>{say(t('up'),3500);lantern(cam+vw*.5,1.5)},still?0:700)};
function open(id,v){draft=id;const h=D.hab.find(x=>x.id==id);$('dt').textContent=t(h?'cambiar':'nuevo');$('hhouse').innerHTML=H.map(c=>`<option value="${c.id}">${c.n}, ${c[D.lang].toLowerCase()}</option>`).join('');$('hname').value=v?.[0]??(h?lab(h):'');$('hhouse').value=v?.[1]??(h?h.h:'ango');$('ddel').hidden=!h;$('dlg').showModal()}
$('dcancel').onclick=()=>$('dlg').close();
$('ddel').onclick=()=>{D.hab=D.hab.filter(h=>h.id!=draft);today().of=D.hab.length;save();$('dlg').close();draw()};
$('df').onsubmit=()=>{const v=$('hname').value.trim();if(!v)return;const h=D.hab.find(x=>x.id==draft);if(h){if(v!=lab(h))h.name=v;h.h=$('hhouse').value}else D.hab.push({id:'u'+Date.now(),h:$('hhouse').value,name:v});today().of=D.hab.length;save();draw()};

/* respiración: 4 s al inhalar, 6 s al exhalar, seis veces */
let bi=0;
function breathe(){const s=performance.now(),b=$('breath');b.showModal();clearInterval(bi);let ph;
 const step=()=>{const e=(performance.now()-s)/1000;if(e>=60){end(true);return}const c=e%10,inn=c<4;$('left').textContent=t('secs')(Math.ceil(60-e));if(inn!==ph){ph=inn;$('cue').textContent=t(inn?'inn':'out');if(!still){$('bm').style.transition=`transform ${inn?4:6}s ease-in-out`;$('bm').style.transform=`scale(${inn?1:.62})`}}};
 const end=ok=>{clearInterval(bi);b.close();$('bm').style.transform='';if(ok&&D.hab.some(h=>h.id=='b1')&&!isDone('b1')){scrollTo({top:0,behavior:'smooth'});toggle('b1')}};
 // terminar antes también vale
 $('bstop').onclick=()=>end(performance.now()-s>8000);b.onclose=()=>clearInterval(bi);step();bi=setInterval(step,200)}

/* ---------- la escena ---------- */
const img={};const names=['monte-lejos','monte-medio','pradera','nube1','nube2','luna','arbol','cipres','arbusto','tallo','farolito','mar-ala','mar-cuerpo','sol',...H.flatMap(h=>[h.id,h.id+'-luz','f-'+h.id,'c-'+h.id])];
for(const n of names){const i=new Image;i.src=`art/${n}.webp`;img[n]=i}
const ok=i=>i.complete&&i.naturalWidth;
const sky=$('sky').getContext('2d'),land=$('land').getContext('2d');
let miniT='',vw=0,vh=0,cam=0,camT=0,world=0,pos={},dpr=1;
const dot=c0=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=8;i++){const q=i/8;r.addColorStop(q,c0.replace(/[\d.]+\)$/,m=>(parseFloat(m)*(1-q)**2.2).toFixed(3)+')'))};g.fillStyle=r;g.fillRect(0,0,128,128);return c};
const glow=dot('rgba(255,170,80,1)'),halo=dot('rgba(255,240,200,.9)'),puff=dot('rgba(255,255,255,.8)');
const W={warm:0,mist:0,rain:0,wind:0,joy:0,bow:0,bowA:0};
function size(){const r=$('scene').getBoundingClientRect();vw=r.width;vh=r.height;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2.6e6/(vw*vh)));
 for(const c of[$('sky'),$('land')]){c.width=Math.round(vw*dpr);c.height=Math.round(vh*dpr)}
 const k=vh*.5/690,sum=H.reduce((s,h)=>s+h.w*k,0),gap=Math.max(vh*.085,Math.min(vh*.3,(vw-sum)/7));let x=Math.max(gap,(vw-sum-gap*5)/2);
 H.forEach((h,i)=>{pos[h.id]={x,y:vh*(.785+[0,.012,-.004,.01,0,.012][i]),k,w:h.w*k};x+=h.w*k+gap});
 world=Math.max(vw,x);camT=clamp(camT,0,world-vw);cam=clamp(cam,0,world-vw);pans()}
const pans=()=>{$('pl').hidden=camT<8;$('pr').hidden=camT>world-vw-8};
function focus(id){const p=pos[id];if(!p)return;camT=clamp(p.x+p.w/2-vw/2,0,Math.max(0,world-vw));if(still)cam=camT;pans()}
const go=s=>{camT=clamp(camT+s*vw*.7,0,world-vw);if(still)cam=camT;pans()};
$('pl').onclick=()=>go(-1);$('pr').onclick=()=>go(1);
{let sx=0,sc=0,dn=false,mv=0;const L=$('land');
 L.onpointerdown=e=>{dn=true;sx=e.clientX;sc=cam;mv=0;L.setPointerCapture(e.pointerId)};
 L.onpointermove=e=>{if(!dn)return;mv=Math.max(mv,Math.abs(e.clientX-sx));camT=clamp(sc-(e.clientX-sx)*1.15,0,world-vw);cam=mix(cam,camT,.6);pans()};
 L.onpointercancel=()=>dn=false;
 L.onpointerup=e=>{if(!dn)return;dn=false;if(mv>6)return;const x=e.offsetX+cam,h=H.find(h=>x>pos[h.id].x&&x<pos[h.id].x+pos[h.id].w);if(h){focus(h.id);const l=D.hab.filter(a=>a.h==h.id);say(`${h.n}, ${h[D.lang].toLowerCase()}`+(l.length?`: ${l.filter(a=>isDone(a.id)).length}/${l.length}`:''))}};
 L.onkeydown=e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(s){e.preventDefault();go(s)}}}

const SKY=[[0,'#141c46','#27356b','#4a558f'],[4.8,'#1d2759','#474f8c','#9080b0'],[6.4,'#6d8dcb','#f0bfc4','#ffe0b5'],[8.5,'#77aee0','#b3d5ee','#f4ecdc'],[16,'#74ade0','#b6d7ee','#f7ebd2'],[18.300,'#6b83c4','#f2b3a0','#ffd899'],[19.600,'#39437f','#9c77a8','#f2a48c'],[21,'#18224f','#303e78','#5b619b'],[24,'#141c46','#27356b','#4a558f']].map(([h,...c])=>[h,c.map(x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)))]);
const skyAt=h=>{let i=0;while(SKY[i+1][0]<h)i++;const a=SKY[i],b=SKY[i+1],k=(h-a[0])/(b[0]-a[0]);return a[1].map((c,j)=>c.map((v,q)=>mix(v,b[1][j][q],k)))};
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const nightAt=h=>Math.max(ss(18.6,20.6,h),1-ss(4.8,6.8,h)),duskAt=h=>Math.max(0,1-Math.abs(h-18.6)/1.7,1-Math.abs(h-6.7)/1.5);
const nowH=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60};
let clock=nowH(),anim=null,demo=0;
function sweep(to,ms){const from=clock,d=((to-from)%24+24)%24;if(still||d<.02){clock=to;anim=null;return}anim={from,d,ms,s:0}}
$('times').onclick=e=>{const b=e.target.closest('button');if(!b)return;demo=0;slot=+b.dataset.i;sweep(slot?TI[slot]:nowH(),2600);for(const x of $('times').children)x.setAttribute('aria-pressed',x==b)};
$('play').onclick=()=>{if(still){slot=4;clock=22.5;return draw()}
 clock=5.2;demo=.001;anim={from:5.2,d:23.95,ms:19000,s:0,lin:1,end(){demo=0;slot=0;sweep(nowH(),2500);draw()}};cam=0;camT=0;scrollTo({top:0,behavior:'smooth'})};

const rnd=(a,b)=>a+Math.random()*(b-a);
const stars=Array.from({length:110},()=>[Math.random(),Math.random()**1.3*.62,rnd(.5,1.7),rnd(0,6)]);
const clouds=[[.05,.16,.3,1],[.42,.3,.22,2],[.72,.1,.34,1],[1.02,.25,.26,2],[.25,.4,.18,2],[.88,.38,.2,1]];
const flies=Array.from({length:22},()=>[Math.random(),rnd(.7,.95),rnd(0,6),rnd(.5,1.4)]);
const wings=Array.from({length:6},(_,i)=>[Math.random()*6,rnd(.5,1),i/6]);
const drops=Array.from({length:130},()=>[Math.random(),Math.random(),rnd(.8,1.3)]);
let P=[]; // humo, pétalos, farolitos, brillos
const lit={},bloom={};for(const h of H)lit[h.id]=h.win.map(()=>0);
const petal={ango:'#e79aa2',soi:'#a9a3dc',valo:'#fffdf6',fray:'#f6b48a',nor:'#f5c95a',lie:'#8fbbe0'};
function burst(id){if(still)return;const p=pos[id];for(let i=0;i<26;i++)P.push({k:'petal',x:p.x+rnd(0,p.w),y:p.y-rnd(0,vh*.3),vx:rnd(-30,30),vy:rnd(-70,-10),r:rnd(3,6.5),a:rnd(0,6),c:petal[id],l:rnd(2.200,4)})}
function lantern(x,s=1,dl=0){if(still)return;P.push({k:'lamp',x,y:vh*.8,vx:rnd(-6,6),vy:-vh*rnd(.085,.13),r:vh*.045*s,a:rnd(0,6),l:13,w:dl})}
function party(){for(let i=0;i<20;i++)lantern(cam+rnd(0,1)*vw,rnd(.5,1),rnd(0,3));for(const h of H)burst(h.id)}
const put=(c,i,x,y,w,h)=>{if(ok(i))c.drawImage(i,x,y,w,h)};
function layer(c,i,y,h,sh){if(!ok(i))return;const w=i.naturalWidth*h/i.naturalHeight;for(let x=-(sh%w);x<vw;x+=w)c.drawImage(i,x,y,w+1,h)}

// árboles y arbustos entre casitas [antes de la casita i, sprite, desplazamiento, tamaño]
const trees=[[0,'arbol',-.09,.3],[1,'cipres',-.045,.34],[2,'arbol',-.05,.27],[3,'cipres',-.04,.36],[4,'arbol',-.05,.29],[5,'cipres',-.045,.33],[6,'arbol',.05,.3]];
let last=0,seen=true,nite=null,T0=0;
new IntersectionObserver(([e])=>seen=e.isIntersecting).observe($('scene'));
function frame(ms){
 requestAnimationFrame(frame);if(!seen||document.hidden||!vw)return;
 const dt=Math.min(.05,(ms-last)/1000||.016);last=ms;if(!still)T0+=dt;const s=T0;
 if(anim){anim.s+=dt*1000;const q=clamp(anim.s/anim.ms),e=anim.lin?q:q*q*(3-2*q);clock=(anim.from+anim.d*e)%24;if(demo)demo=q+.001;if(q>=1){const f=anim.end;anim=null;f?.()}}
 else if(!slot)clock=nowH();
 if(demo)camT=clamp((demo-.04)/.86)*(world-vw);
 cam=mix(cam,camT,1-Math.exp(-dt*(demo?6:3.2)));
 const mood=demo?'':today().mood,ez=(k,v)=>W[k]=mix(W[k],v,still?1:1-Math.exp(-dt*1.1));
 ez('rain',+(mood=='lluvia'));ez('mist',+(mood=='niebla'));ez('wind',+(mood=='viento'));ez('joy',+(mood=='sol'||!!demo));ez('bowA',W.bow&&mood=='lluvia'?1:0);
 const n=nightAt(clock),dk=duskAt(clock),gray=clamp(W.rain*.55+W.mist*.5+W.wind*.2);
 if((n>.5)!==nite){nite=n>.5;$('scene').classList.toggle('dark',nite);document.documentElement.classList.toggle('night',nite)}

 const pt=clock<5?0:clock<12?1:clock<19?2:3;if(pt!=part){part=pt;$('greet').textContent=miniT||t('g')[pt]}
 /* cielo */
 let c=sky;c.setTransform(dpr,0,0,dpr,0,0);
 const g=c.createLinearGradient(0,0,0,vh*.8),dull=mix(178,64,n);
 skyAt(clock).forEach((v,i)=>g.addColorStop([0,.5,1][i],`rgb(${v.map((x,j)=>mix(x,dull+[0,8,24][j],gray*.7)|0)})`));c.fillStyle=g;c.fillRect(0,0,vw,vh);
 if(n>.02){c.fillStyle='#fff6dc';for(const[x,y,r,f]of stars){c.globalAlpha=n*(1-gray*.8)*(.55+.45*Math.sin(s*1.6+f));c.beginPath();c.arc(((x*1.3*vw-cam*.05)%(vw*1.1)+vw*1.1)%(vw*1.1),y*vh,r,0,7);c.fill()}
  // cada cosa buena escrita es una estrella más grande
  D.notes.slice(-40).forEach((x,i)=>{const a=(i*.618+.13)%1,b=.08+((i*.381)%1)*.4,r=3.2+Math.sin(s*1.300+i)*.8;c.globalAlpha=n*(1-gray*.6);c.drawImage(halo,a*vw-r*5,b*vh-r*5,r*10,r*10);c.beginPath();for(let q=0;q<8;q++){const w=q*Math.PI/4,R=q%2?r*.38:r*1.9;c.lineTo(a*vw+Math.sin(w)*R,b*vh-Math.cos(w)*R)}c.fill()})}
 c.globalAlpha=1;
 const sp=(clock-5.6)/(19.6-5.6);
 if(sp>-.05&&sp<1.05){const x=vw*mix(.06,.94,sp),y=vh*(.74-Math.sin(Math.PI*clamp(sp))*.47),r=vh*mix(.24,.3,W.joy);c.globalAlpha=1-gray*.75;c.drawImage(halo,x-r*1.5,y-r*1.5,r*3,r*3);c.save();c.translate(x,y);c.rotate(s*.06);put(c,img.sol,-r/2,-r/2,r,r);c.restore()}
 const mp=((clock-18.8+24)%24)/11.4;
 if(mp<1.05){const x=vw*mix(.08,.94,mp),y=vh*(.76-Math.sin(Math.PI*clamp(mp))*.54),r=vh*.17;c.globalAlpha=clamp(n*1.300)*(1-gray*.6);c.drawImage(halo,x-r*1.7,y-r*1.7,r*3.4,r*3.4);put(c,img.luna,x-r/2,y-r/2,r,r)}
 if(W.bowA>.01){c.lineWidth=vh*.022;['#d9808c','#ee9468','#f5c95a','#8fbb83','#6c9ccc','#8d8acb'].forEach((q,i)=>{c.strokeStyle=q;c.globalAlpha=W.bowA*mix(.6,.35,n);c.beginPath();c.arc(vw*.5,vh*.86,vh*(.7-i*.021),Math.PI,0);c.stroke()})}
 const v=.004+W.wind*.035;
 clouds.forEach(([x,y,w,k],i)=>{const i2=img['nube'+k],cw=vh*w*1.7*(1+gray*.5),sp=vw*1.4+cw,X=((x*sp+s*v*vw*(1+i*.15)-cam*.1)%sp+sp)%sp-cw;c.globalAlpha=(i<3||gray>.1?1:.0)*(i<3?1:gray*1.6)*mix(.95,.34,n);put(c,i2,X,y*vh,cw,cw*i2.naturalHeight/i2.naturalWidth)});c.globalAlpha=1;
 if(n<.5&&mood!='lluvia'){c.strokeStyle='#4b4a68';c.lineWidth=1.6;c.globalAlpha=(1-2*n)*.75;for(let i=0;i<4;i++){const x=((s*14+i*24+(i%2)*9)%(vw+260))-90,y=vh*.34+i%3*13+Math.sin(s*.7+i)*5,f=Math.sin(s*7+i*2)*4;c.beginPath();c.moveTo(x-8,y-f);c.quadraticCurveTo(x-3,y-3,x,y);c.quadraticCurveTo(x+3,y-3,x+8,y-f);c.stroke()}c.globalAlpha=1}

 /* tierra */
 c=land;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,vw,vh);
 layer(c,img['monte-lejos'],vh*.44,vh*.42,cam*.25);
 const tint=(a,b)=>{c.globalCompositeOperation='source-atop';if(n>.01){c.fillStyle=`rgba(24,32,82,${n*a})`;c.fillRect(0,0,vw,vh)}if(dk>.01){c.fillStyle=`rgba(255,140,90,${dk*b})`;c.fillRect(0,0,vw,vh)}if(gray>.02){c.fillStyle=`rgba(150,160,190,${gray*.22})`;c.fillRect(0,0,vw,vh)}c.globalCompositeOperation='source-over'};
 tint(.35,.16);
 layer(c,img['monte-medio'],vh*.55,vh*.42,cam*.5);tint(.3,.05);
 layer(c,img.pradera,vh*.68,vh*.42,cam);
 const sway=(q)=>Math.sin(s*(1.1+W.wind*2.600)+q)*(.012+W.wind*.05);
 for(const[i,k,dx,h]of trees){const p=pos[H[Math.min(i,5)].id],x=(i<6?p.x:p.x+p.w)+dx*vh-cam,hh=h*vh,im=img[k];if(!ok(im)||x<-hh||x>vw+hh)continue;const w=hh*im.naturalWidth/im.naturalHeight;c.save();c.translate(x,vh*.775);c.transform(1,0,sway(i*2)*1.300,1,0,0);c.drawImage(im,-w/2,-hh,w,hh);c.restore()}
 for(const h of H){const p=pos[h.id],x=p.x-cam;if(x>vw||x+p.w<0)continue;put(c,img[h.id],x,p.y-h.base*p.k,p.w,h.h*p.k)}
 H.forEach((h,i)=>{if(i%2)return;const p=pos[h.id],w=vh*.17;put(c,img.arbusto,p.x+p.w-cam-w*.35,p.y-w*.36,w,w/2)});
 tint(.4,.09);
 // una flor por hábito
 const cnt={};
 D.hab.forEach((h,i)=>{const p=pos[h.h];if(!p)return;const j=cnt[h.h]=(cnt[h.h]??-1)+1,sd=[.14,.86,.3,.72,0,1][j%6],x=p.x+p.w*sd-cam,y=vh*(.9+(j%3)*.028-(j%2)*.012),want=demo?ss(.12+i*.055,.2+i*.055,demo):+isDone(h.id);
  bloom[h.id]=still?want:mix(bloom[h.id]??0,want,1-Math.exp(-dt*3));if(x<-60||x>vw+60)return;const b=bloom[h.id],hh=vh*mix(.085,.15,b),R=vh*.105*b*(1+Math.sin(b*Math.PI)*.35),ca=1-ss(.1,.6,b),q=sway(i*1.7)*2.2;
  c.save();c.translate(x,y);c.transform(1,0,q,1,0,0);put(c,img.tallo,-hh*.24,-hh,hh*.48,hh);c.translate(0,-hh);
  if(ca>0){c.globalAlpha=ca;put(c,img['c-'+h.h],-vh*.021,-vh*.035,vh*.042,vh*.05);c.globalAlpha=1}
  if(R>1){c.rotate((1-b)*-1.5+q);put(c,img['f-'+h.h],-R/2,-R/2,R,R)}c.restore()});
 tint(.34,.05);
 // ventanas
 const total={},dn={};for(const h of D.hab){total[h.h]=(total[h.h]||0)+1;if(isDone(h.id))dn[h.h]=(dn[h.h]||0)+1}
 H.forEach((h,hi)=>{const p=pos[h.id],N=h.win.length,q=demo?ss(.42+hi*.05,.5+hi*.05,demo)*(1-ss(.93,.99,demo)):(dn[h.id]||0)/(total[h.id]||1),k=q?Math.max(1,Math.round(q*N)):0,x=p.x-cam,y=p.y-h.base*p.k,L=lit[h.id],im=img[h.id+'-luz'];let full=0;
  h.win.forEach((w,i)=>{const want=i<k?1:0;// se encienden de abajo arriba, una tras otra
   const free=want?(i==0||L[i-1]>.55):(i==N-1||L[i+1]<.45);if(still)L[i]=want;else if(free)L[i]=clamp(L[i]+Math.sign(want-L[i])*dt*4.5);full+=L[i];
   if(L[i]<.01||x>vw+40||x+p.w<-40||!ok(im))return;const[a,b,d,e]=w,W2=(d-a)*p.k,H2=(e-b)*p.k;c.globalAlpha=L[i];c.drawImage(im,a,b,d-a,e-b,x+a*p.k,y+b*p.k,W2,H2);
   const G=Math.max(W2,H2)*4.6,fl=.92+.08*Math.sin(s*5+i*3+hi);c.globalCompositeOperation='lighter';c.globalAlpha=L[i]*fl*(.1+n*.42);c.drawImage(glow,x+(a+d)/2*p.k-G/2,y+(b+e)/2*p.k-G/2,G,G);c.globalCompositeOperation='source-over'});
  c.globalAlpha=1;
  if(full>N-.1){if(n>.05){c.globalCompositeOperation='lighter';c.globalAlpha=n*.3;c.drawImage(glow,x-p.w*.05,p.y-vh*.03,p.w*1.1,vh*.13);c.globalCompositeOperation='source-over';c.globalAlpha=1}
   if(!still&&Math.random()<dt*2.6)P.push({k:'smoke',x:p.x+h.ch[0]*p.k,y:y+h.ch[1]*p.k,vx:rnd(2,8)+W.wind*50,vy:-rnd(12,20),r:vh*.012,l:5})}});
 // vida
 if(!still){
 if(n>.3)for(const[x,y,f,v]of flies){const X=((x*world+Math.sin(s*.5*v+f)*30-cam)%world+world)%world,a=(n-.3)*1.4*Math.max(0,Math.sin(s*1.5*v+f));if(a<=0||X>vw)continue;c.globalCompositeOperation='lighter';c.globalAlpha=a;c.drawImage(halo,X-7,y*vh+Math.cos(s*.7*v+f)*14-7,14,14);c.globalCompositeOperation='source-over'}
 const mj=W.joy*(1-n);if(mj>.02&&ok(img['mar-ala']))for(const[f,v,x0]of wings){const X=vw*(x0+.08)+Math.sin(s*.4*v+f)*vw*.14,Y=vh*(.68+.12*Math.sin(s*.63*v+f*2)),z=vh*.036*(.8+v*.5),fl=Math.abs(Math.sin(s*8*v+f))*.85+.15;c.save();c.globalAlpha=mj;c.translate(X,Y);c.rotate(Math.sin(s*.8+f)*.4);for(const q of[1,-1]){c.save();c.scale(q*fl,1);put(c,img['mar-ala'],-z*.97,-z*.75,z,z*1.49);c.restore()}put(c,img['mar-cuerpo'],-z*.1,-z*.75,z*.22,z*1.49);c.restore()}
 if(W.wind>.3&&Math.random()<dt*9*W.wind)P.push({k:'petal',x:cam-20,y:rnd(.2,.85)*vh,vx:rnd(120,260),vy:rnd(-20,20),r:rnd(3,6),a:rnd(0,6),c:Object.values(petal)[rnd(0,6)|0],l:7});
 if(W.rain>.02){c.strokeStyle='#dbe8f8';c.lineWidth=1.3;c.globalAlpha=W.rain*.6;c.beginPath();for(const d of drops){d[1]+=dt*d[2]*1.15;if(d[1]>1){d[1]=-.05;d[0]=Math.random()}const X=d[0]*vw,Y=d[1]*vh;c.moveTo(X,Y);c.lineTo(X-2,Y+vh*.028*d[2])}c.stroke()}
 P=P.filter(o=>(o.w>0||(o.l-=dt)>0)&&o.y>-80&&o.x<cam+vw+200);
 for(const o of P){if(o.w>0){o.w-=dt;continue}o.x+=o.vx*dt;o.y+=o.vy*dt;const X=o.x-cam;
  if(o.k=='petal'){o.vy=Math.min(o.vy+60*dt,34);o.a+=dt*2;c.save();c.globalAlpha=clamp(o.l);c.translate(X+Math.sin(o.a)*8,o.y);c.rotate(o.a);c.fillStyle=o.c;c.beginPath();c.ellipse(0,0,o.r,o.r*(.35+.3*Math.abs(Math.sin(o.a*1.3))),0,0,7);c.fill();c.restore()}
  else if(o.k=='smoke'){o.r+=dt*vh*.008;c.globalAlpha=clamp(o.l/5)*.5;c.drawImage(puff,X+Math.sin(o.l*1.5)*4-o.r,o.y-o.r,o.r*2,o.r*2)}
  else{const r=o.r;c.save();c.globalAlpha=clamp(o.l/2);c.translate(X+Math.sin(s*.8+o.a)*10,o.y);c.rotate(Math.sin(s+o.a)*.07);c.drawImage(halo,-r*2,-r*2,r*4,r*4);put(c,img.farolito,-r*.8,-r,r*1.6,r*2);c.restore()}}}
 c.globalAlpha=1;
 if(W.mist>.02)for(let i=0;i<7;i++){const w=vw*.9,X=((i*.31*vw+s*9*(1+i%3))%(vw+w))-w;c.globalAlpha=W.mist*.95;c.drawImage(puff,X,vh*(.5+i%3*.1),w,vh*.34)}
 c.globalAlpha=1;
}
new ResizeObserver(size).observe($('scene'));
setInterval(()=>{if(day()!=key){key=day();draw()}},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&day()!=key){key=day();draw()}});

window.PU={$,D,H,by,M,save,esc,ico,pic,day,clamp,say,burst,focus,still,party:()=>party(),get key(){return key},lang:()=>D.lang,redraw:draw,draw(){},full(){},
 // título de la sección en lugar del saludo
 title(x){miniT=x;part=-1}};
const start=st=>{draw();size();window.PLAN(st?.plan);if(st?.note)$('tnote').value=st.note;if(st?.dlg)open(st.dlg.id,st.dlg.v);
 // al abrir, el cielo recorre unas horas hasta llegar a la de ahora
 if(!still&&!st?.note){const to=clock;clock=(to+17)%24;sweep(to,3400)}requestAnimationFrame(frame)};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({note:$('tnote').value,plan:window.PU.state?.(),dlg:$('dlg').open?{id:draft,v:[$('hname').value,$('hhouse').value]}:null}));
hot?.ready?hot.ready(start):start(hot?.data??{});
}
