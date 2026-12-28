// Calendario, agenda, recordatorios, proyectos, videos, dinero y álbum.
// pueblo.js pinta la escena y guarda los datos (window.PU); aquí vive el resto.
window.PLAN=boot=>{
const {$,D,H,by,esc,ico,pic,day,clamp,say,still}=PU;
const L=(es,fr)=>D.lang=='es'?es:fr, uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const save=PU.save, loc=()=>D.lang=='es'?'es':'fr-FR';
const dt=k=>new Date(k+'T12:00'), fmt=(k,o)=>dt(k).toLocaleDateString(loc(),o), add=(k,n)=>{const d=dt(k);d.setDate(d.getDate()+n);return day(d)};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
// los stickers llegan en paquetes por tema; cada <img data-k="nombre"> se llena al aparecer
const BASE='llave-corazon mercado metro corazon-curita coctel notas regalo marranito monedas crecer diario'.split(' '),PK={},SU={},where={};for(const k in STICKERS)for(const n of STICKERS[k].split(' '))where[n]=k;for(const n of BASE)where[n]='base';
const pack=k=>PK[k]??=fetch(`packs/${k}.json`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(a=>{for(const[n,s]of a)SU[n]??=URL.createObjectURL(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type:'image/webp'}))}).catch(()=>{delete PK[k];say(L('No cargaron los stickers. Revisa tu conexión.','Les stickers n’ont pas chargé. Vérifie ta connexion.'),4000)});
const fill=i=>{const n=i.dataset.k;if(SU[n])i.src=SU[n];else if(where[n])pack(where[n]).then(()=>{if(SU[n])i.src=SU[n]})};
new MutationObserver(m=>{for(const r of m)for(const n of r.addedNodes)if(n.nodeType==1){if(n.matches('img[data-k]'))fill(n);n.querySelectorAll('img[data-k]').forEach(fill)}}).observe(document.body,{childList:true,subtree:true});
const I={
 hoy:'<path d="M4 11.500L12 4l8 7.500V20H4zM10 20v-5h4v5"/>',calendario:'<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7"/>',
 proyectos:'<path d="M12 21v-9M12 14c-5 0-7-3-7-7 4 0 7 2 7 7zM12 12c0-5 3-7 7-7 0 5-3 7-7 7z"/>',dinero:'<path d="M4 7.500h15v11.500H4zM4 7.500L15.500 4v3.500M19 11h-4.500a2.200 2.200 0 0 0 0 4.400H19"/>',album:'<path d="M4 5h16v14H4zM4 16l4.500-4.500L12 15l3-3 5 4.500"/><circle cx="15.500" cy="8.500" r="1.300"/>',
 ok:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',mas:'<path d="M12 5v14M5 12h14"/>',menos:'<path d="M5 12h14"/>',
 gi:'<path d="M5 5v5h5M5.500 10A7.500 7.500 0 1 1 5 14"/>',gd:'<path d="M19 5v5h-5M18.500 10A7.500 7.500 0 1 0 19 14"/>',fr:'<path d="M4 4h11v11H4zM9 18v2h11V9h-2"/>',x:'<path d="M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13"/>',lapiz:'<path d="M4 20l1-4.500L16 4.500 19.500 8 8.500 19z"/>'};

/* ---------- datos por defecto ---------- */
const CATS=[['casa','Casa','Maison','llave-corazon'],['mercado','Mercado','Courses','mercado'],['transporte','Transporte','Transport','metro'],['salud','Salud y terapia','Santé et thérapie','corazon-curita'],['salidas','Salidas','Sorties','coctel'],['trabajo','Trabajo','Travail','notas'],['otros','Otros','Autres','regalo']];
D.cats??=CATS.map(([id,es,fr,s])=>({id,es,fr,s,b:0}));
const lab=x=>x.n??x[D.lang];
const STAGE=[['Idea','Idée','#f2dfb4'],['Guion','Script','#d9d8f2'],['Grabar','À filmer','#fbdcc6'],['Editar','Montage','#cbe1ef'],['Publicado','Publié','#d3e5cd']];
const PLAT=['Reel','TikTok','Story','Carrusel','YouTube','Shorts'];
let view='hoy',month=PU.key.slice(0,7),sel=PU.key,pday=PU.key,sub='pr',chip=D.lang=='es'?'es':'fr',cur=null;

/* ---------- fotos: en IndexedDB, achicadas a 1400 px ---------- */
const idb=new Promise(r=>{try{const q=indexedDB.open('casita-fotos',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch(e){r(null)}});
const mem={},url={};
const op=async(m,f)=>{const db=await idb;if(!db)throw 0;return new Promise((r,j)=>{const x=db.transaction('f',m),q=f(x.objectStore('f'));x.oncomplete=()=>r(q.result);x.onerror=x.onabort=()=>j(x.error)})};
const putF=(id,b)=>op('readwrite',s=>s.put(b,id)), getF=async id=>mem[id]??await op('readonly',s=>s.get(id)).catch(()=>null);
async function hydrate(root){for(const i of root.querySelectorAll('img[data-f]')){const id=i.dataset.f;if(!url[id]){const b=await getF(id);if(b)url[id]=URL.createObjectURL(b)}if(url[id]){if(i.src!=url[id])i.src=url[id]}else i.alt=L('Foto no encontrada','Photo introuvable')}}
async function shrink(file){const u=URL.createObjectURL(file);try{const i=new Image;i.src=u;await i.decode();const k=Math.min(1,1400/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);return{b:await new Promise(r=>c.toBlob(r,'image/jpeg',.84)),r:c.height/c.width}}finally{URL.revokeObjectURL(u)}}
const orphan=id=>{if(!Object.values(D.pages).some(p=>p.it.some(o=>o.f==id))){delete mem[id];op('readwrite',s=>s.delete(id)).catch(()=>{})}};

/* ---------- citas y recordatorios ---------- */
// ¿cae el evento e en el día k?
function on(e,k){if(!e.d)return false;if(e.d==k)return true;if(!e.rep||k<e.d||e.fin&&k>e.fin)return false;const a=dt(e.d),b=dt(k);
 if(e.rep=='d')return true;if(e.rep=='s')return a.getDay()==b.getDay();
 const last=new Date(b.getFullYear(),b.getMonth()+1,0).getDate(),same=b.getDate()==Math.min(a.getDate(),last);
 return e.rep=='m'?same:same&&a.getMonth()==b.getMonth()}
const items=k=>[...D.ev.filter(e=>on(e,k)),...D.vid.filter(v=>v.d==k).map(v=>({id:v.id,v:1,t:v.t,d:k,h:v.h,hr:v.hr,st:v.st})),...D.pr.filter(p=>p.d==k).map(p=>({id:p.id,p:1,t:p.t,d:k,h:p.h}))].sort((a,b)=>(a.hr||'')<(b.hr||'')?-1:1);
const doneOn=(e,k)=>!!e.ok?.[e.d?k:'x'];
const row=(e,k,dte)=>{const h=by[e.h]||H[0],s=e.v?L('Publicar video','Publier la vidéo')+` · ${L(...STAGE[e.st])}`:e.p?L('Fecha del proyecto','Échéance du projet'):'';const sm=[dte?cap(fmt(k,{weekday:'short',day:'numeric',month:'short'})):'',s,e.nt].filter(Boolean).join(' · ');
 return `<li class="it ${doneOn(e,k)||e.v&&e.st==4?'off':''}">${e.k=='t'?`<button class="ck" data-ck="${esc(e.id)}" data-k="${k}" aria-pressed="${doneOn(e,k)}" aria-label="${L('Hecho','Fait')}: ${esc(e.t)}"><i>${ico(I.ok)}</i></button>`:`<span class="hh" style="background:${h.c}"><img src="art/${h.id}.webp" alt=""></span>`}<button class="txt" data-${e.v?'vid':e.p?'goto':'ev'}="${esc(e.id)}"><b>${esc(e.t)}</b>${sm?`<small>${esc(sm)}</small>`:''}</button>${e.hr?`<span class="tm">${esc(e.hr)}</span>`:''}</li>`};
const empty=(s,txt,btns)=>`<div class="empty"><img data-k="${esc(s)}" alt=""><div><p>${txt}</p>${btns}</div></div>`;
const btn=(a,x,two)=>`<button class="btn ${two?'two':''}" data-do="${a}">${x}</button>`;

/* ---------- formularios ---------- */
const hs=['h',L('Casita','Casita'),'house'];
const nota=(v,i)=>v[i]?.trim()||'';
const FORM={
 ev:(id,c)=>{const e=D.ev.find(x=>x.id==id),k=e?.k||c?.k||'c';return{t:e?L('Cambiar','Modifier'):k=='t'?L('Nuevo recordatorio','Nouveau rappel'):L('Nueva cita','Nouveau rendez-vous'),v:e||{d:c?.d,h:k=='t'?'valo':'lie',k},
  f:[['t',k=='t'?L('¿Qué quieres recordar?','De quoi veux-tu te souvenir ?'):L('¿Qué tienes?','Qu’as-tu de prévu ?'),'req'],['d',L('Día','Jour')+(k=='t'?L(' (opcional)',' (facultatif)'):''),k=='t'?'date':'datereq'],['hr',L('Hora','Heure'),'time'],['al',L('Avisarme','Me prévenir'),'sel',[['',L('Sin aviso','Pas de rappel')],['0',L('A la hora','À l’heure')],['10',L('10 minutos antes','10 minutes avant')],['60',L('1 hora antes','1 heure avant')],['1440',L('1 día antes','1 jour avant')]]],['rep',L('Se repite','Se répète'),'sel',[['',L('No','Non')],['d',L('Cada día','Chaque jour')],['s',L('Cada semana','Chaque semaine')],['m',L('Cada mes','Chaque mois')],['a',L('Cada año','Chaque année')]]],['nt',L('Nota','Note'),'txt'],hs],
  ok(v){const o=e||{id:uid(),k,ok:{}};const mv=e&&(e.d!=v.d||e.hr!=v.hr||e.al!=v.al);Object.assign(o,v);if(mv)for(const q in D.fired)if(q.startsWith(o.id+'|'))delete D.fired[q];if(!e)D.ev.push(o);if(o.d){sel=o.d;month=o.d.slice(0,7)}PU.focus(o.h);if(!e)PU.burst(o.h);if(o.al!==''&&o.d)askN()},del:e&&(()=>D.ev=D.ev.filter(x=>x!=e)),extra:e?.d?['ics',L('Pasar al calendario del celular','Envoyer au calendrier du téléphone')]:null}},
 pr:(id,c)=>{const e=D.pr.find(x=>x.id==id);return{t:e?L('Cambiar proyecto','Modifier le projet'):L('Nuevo proyecto','Nouveau projet'),v:e||{h:'fray'},
  f:[['t',L('¿Qué quieres construir?','Que veux-tu construire ?'),'req'],['why',L('¿Por qué te importa?','Pourquoi c’est important pour toi ?'),'text'],['d',L('Fecha (opcional)','Échéance (facultatif)'),'date'],hs],ok(v){if(e)Object.assign(e,v);else D.pr.push({id:uid(),s:[],...v});sub='pr'},del:e&&(()=>D.pr=D.pr.filter(x=>x!=e))}},
 vid:(id,c)=>{const e=D.vid.find(x=>x.id==id);return{t:e?L('Mi video','Ma vidéo'):L('Nueva idea de video','Nouvelle idée de vidéo'),v:e||{h:'fray',st:0,pl:'Reel',d:c?.d},
  f:[['t',L('¿De qué va?','De quoi ça parle ?'),'req'],['g',L('Gancho: la primera frase','Accroche : la première phrase'),'text'],['nt',L('Guion y notas','Script et notes'),'txt'],['pl',L('Formato','Format'),'sel',PLAT.map(x=>[x,x=='Carrusel'?L(x,'Carrousel'):x])],['st',L('Etapa','Étape'),'sel',STAGE.map((s,i)=>[i,L(...s)])],['d',L('Se publica el','Publication le'),'date'],['hr',L('Hora','Heure'),'time'],['al',L('Avisarme','Me prévenir'),'sel',[['',L('Sin aviso','Pas de rappel')],['0',L('A la hora','À l’heure')],['60',L('1 hora antes','1 heure avant')],['1440',L('1 día antes','1 jour avant')]]],hs],
  ok(v){v.st=+v.st;if(e){const w=e.st;for(const q in D.fired)if(q.startsWith(e.id+'|'))delete D.fired[q];Object.assign(e,v);if(w!=4&&v.st==4)PU.party()}else D.vid.push({id:uid(),...v});if(view=='proyectos')sub='vid'},del:e&&(()=>D.vid=D.vid.filter(x=>x!=e))}},
 tx:(id,c)=>{const e=D.tx.find(x=>x.id==id),inn=e?e.in:c?.in;return{t:e?L('Cambiar movimiento','Modifier'):inn?L('Entró dinero','Argent reçu'):L('Nuevo gasto','Nouvelle dépense'),v:e?{...e,a:num(e.a)}:{d:month==PU.key.slice(0,7)?PU.key:month+'-01',c:c?.c||'mercado'},
  f:[['a',L('¿Cuánto?','Combien ?')+` (${D.cur})`,'money'],['t',L('¿Qué fue?','C’était quoi ?'),'text'],...(inn?[]:[['c',L('Categoría','Catégorie'),'sel',D.cats.map(x=>[x.id,lab(x)])]]),['d',L('Día','Jour'),'datereq'],['rep',L('Se repite cada mes','Se répète chaque mois'),'chk']],
  ok(v){v.a=parse(v.a);if(e)Object.assign(e,v);else D.tx.push({id:uid(),in:!!inn,...v});if(!e||!e.rep)month=v.d.slice(0,7)},del:e&&(()=>{// lo que se repite deja de contar desde el mes que se mira; lo anterior se conserva
   if(e.rep&&e.d.slice(0,7)<month)e.fin=add(month+'-01',-1);else D.tx=D.tx.filter(x=>x!=e)})}},
 cat:(id,c)=>{const e=D.cats.find(x=>x.id==id);return{t:e?lab(e):L('Nueva categoría','Nouvelle catégorie'),v:e?{t:lab(e),b:e.b?num(e.b):'',s:e.s}:{s:'monedas'},f:[['t',L('Nombre','Nom'),'req'],['b',L('Tope al mes (opcional)','Plafond mensuel (facultatif)')+` (${D.cur})`,'money0'],['s','Sticker','sel',stkList().map(x=>[x,x.replace(/-/g,' ')])]],
  ok(v){const o={b:parse(v.b)||0,s:v.s};if(e){Object.assign(e,o);if(v.t!=lab(e))e.n=v.t}else D.cats.push({id:uid(),n:v.t,...o})},del:e&&e.id!='otros'&&(()=>{for(const x of D.tx)if(x.c==e.id)x.c='otros';D.cats=D.cats.filter(x=>x!=e)})}},
 goal:id=>{const e=D.goals.find(x=>x.id==id);return{t:e?L('Mi alcancía','Ma tirelire'):L('Nueva alcancía','Nouvelle tirelire'),v:e?{t:e.t,m:num(e.m),a:e.a?num(e.a):'',d:e.d}:{},f:[['t',L('¿Para qué ahorras?','Tu économises pour quoi ?'),'req'],['m',L('¿Cuánto necesitas?','Il te faut combien ?')+` (${D.cur})`,'money'],['a',L('¿Cuánto llevas?','Tu as déjà combien ?'),'money0'],['d',L('¿Para cuándo? (opcional)','Pour quand ? (facultatif)'),'date']],ok(v){const o={t:v.t,m:parse(v.m),a:parse(v.a)||0,d:v.d};if(e)Object.assign(e,o);else D.goals.push({id:uid(),...o})},del:e&&(()=>D.goals=D.goals.filter(x=>x!=e))}},
 coin:id=>{const e=D.goals.find(x=>x.id==id);return{t:e.t,v:{},f:[['a',L('¿Cuánto metes hoy?','Combien aujourd’hui ?')+` (${D.cur})`,'money']],ok(v){const w=e.a<e.m;e.a+=parse(v.a);coins=id;if(w&&e.a>=e.m){PU.party();say(L('¡Llegaste a tu meta!','Objectif atteint !'),4500)}}}},
 txt:(id)=>{const p=page(),e=p.it.find(o=>o.id==id);return{t:e?.f?L('Texto de la foto','Légende de la photo'):L('Escribir en la página','Écrire sur la page'),v:{t:e?.t||''},f:[['t',L('Tu texto','Ton texte'),e?.f?'text':'txt']],ok(v){if(e)e.t=v.t;else if(v.t)cur=put({t:v.t,s:60}).id},del:null}},
 cfg:()=>({t:L('Ajustes','Réglages'),v:{cur:D.cur},f:[['cur',L('Moneda','Monnaie'),'sel',[['EUR','Euro (€)'],['COP','Peso colombiano ($)'],['USD','Dólar / Dollar (US$)'],['MXN','Peso mexicano ($)'],['CHF','Franc suisse (CHF)'],['CAD','Dollar canadien (CA$)']]]],ok(v){D.cur=v.cur}})
};
let F=null;
function ask(name,id,c,vals){const f=FORM[name](id,c),v={...f.v,...vals};F={name,id,c,f};
 const fld=([k,l,ty,o])=>{const x=v[k]??'',i=`id="q-${k}" name="${k}"`;
  if(ty=='house')return `<label>${l}</label><div class="hs">${H.map(h=>`<label><input type="radio" name="h" id="q-h-${h.id}" value="${h.id}" ${h.id==(v.h||'ango')?'checked':''}><span style="background:${h.c}"><img src="art/${h.id}.webp" alt=""></span>${h.n}</label>`).join('')}</div>`;
  if(ty=='chk')return `<label class="chk"><input type="checkbox" ${i} ${x?'checked':''}>${l}</label>`;
  return `<label>${l}${ty=='sel'?`<select ${i}>${o.map(([a,b])=>`<option value="${esc(a)}" ${String(a)==String(x)?'selected':''}>${esc(b)}</option>`).join('')}</select>`:ty=='txt'?`<textarea ${i} maxlength="4000">${esc(x)}</textarea>`:`<input ${i} value="${esc(x)}" autocomplete="off" ${{date:'type="date"',datereq:'type="date" required',time:'type="time"',req:'required maxlength="90"',money:'inputmode="decimal" required',money0:'inputmode="decimal"',text:'maxlength="140"'}[ty]||''}>`}</label>`};
 $('askf').innerHTML=`<h2>${esc(f.t)}</h2>${f.f.map(fld).join('')}<div class="row"><button class="btn" value="ok">${L('Guardar','Enregistrer')}</button><button class="link" type="button" data-q="x">${L('Cancelar','Annuler')}</button>${f.del?`<button class="link" type="button" data-q="del">${L('Borrar','Supprimer')}</button>`:''}</div>${f.extra?`<button class="link" type="button" data-q="${f.extra[0]}">${f.extra[1]}</button>`:''}`;
 if(!$('ask').open)$('ask').showModal();$('ask').scrollTop=0}
const vals=()=>{const o={};for(const[k,,ty]of F.f.f)o[k]=ty=='chk'?$('q-'+k).checked:ty=='house'?$('askf').querySelector('[name=h]:checked').value:$('q-'+k).value.trim();return o};
$('askf').onsubmit=e=>{e.preventDefault();const v=vals();for(const[k,,ty]of F.f.f)if(ty=='money'&&!(parse(v[k])>0)||ty=='money0'&&v[k]&&!(parse(v[k])>=0)){const q=$('q-'+k);q.setCustomValidity(L('Escribe una cantidad, como 25,50','Écris un montant, comme 25,50'));q.reportValidity();q.oninput=()=>q.setCustomValidity('');return}
 F.f.ok(v);save();$('ask').close();draw()};
$('askf').onclick=e=>{const q=e.target.closest('[data-q]')?.dataset.q;if(!q)return;if(q=='x')return $('ask').close();if(q=='ics')return ics(D.ev.find(x=>x.id==F.id));
 if(e.target.dataset.sure){F.f.del();save();$('ask').close();draw()}else{e.target.dataset.sure=1;e.target.textContent=L('Sí, borrar','Oui, supprimer')}};

/* ---------- dinero ---------- */
const deci=()=>D.cur=='COP'?0:2;
const money=n=>new Intl.NumberFormat(loc(),{style:'currency',currency:D.cur,currencyDisplay:'narrowSymbol',minimumFractionDigits:n%1?deci():0,maximumFractionDigits:deci()}).format(n);
const num=n=>String(n).replace('.',',');
// "1.200,50", "1 200", "25,5" y "25.50" valen; un solo separador con tres cifras detrás es de miles
function parse(s){s=String(s??'').replace(/[^\d.,-]/g,'');const i=Math.max(s.lastIndexOf('.'),s.lastIndexOf(','));if(i>=0){const both=s.includes('.')&&s.includes(','),many=s.split(s[i]).length>2,tail=s.length-i-1;s=(tail==3&&!both||many)?s.replace(/[.,]/g,''):s.slice(0,i).replace(/[.,]/g,'')+'.'+s.slice(i+1)}const n=parseFloat(s);return isNaN(n)?0:Math.round(n*100)/100}
const inM=m=>D.tx.filter(x=>x.d.slice(0,7)==m||x.rep&&x.d.slice(0,7)<m&&(!x.fin||x.fin>=m+'-01'));
const sum=a=>Math.round(a.reduce((s,x)=>s+x.a,0)*100)/100;
let coins=null;
function dinero(){const T=inM(month),inc=sum(T.filter(x=>x.in)),out=T.filter(x=>!x.in),spent=sum(out);
 const dd=x=>month+'-'+x.d.slice(8);
 $('v-dinero').innerHTML=`<section class="in">${head(month,L)}<div id="mo"><p>${L('Entró','Entrées')}<b>${money(inc)}</b></p><p>${L('Salió','Sorties')}<b>${money(spent)}</b></p><p>${L('Queda','Reste')}<b class="q">${money(Math.round((inc-spent)*100)/100)}</b></p></div>
 <div class="row" style="margin-bottom:30px">${btn('tx-out',L('Anotar gasto','Noter une dépense'))}${btn('tx-in',L('Anotar ingreso','Noter une entrée'),1)}</div>
 <div id="mw"><div><div class="head"><h2>${L('En qué se va','Où ça part')}</h2><button class="link" data-do="cat-new">${L('Añadir','Ajouter')}</button></div>${D.cats.map(c=>{const s=sum(out.filter(x=>x.c==c.id)),q=c.b?s/c.b:spent?s/spent:0;return `<button class="cat" data-cat="${esc(c.id)}"><img data-k="${esc(c.s)}" alt=""><span><b>${esc(lab(c))}</b><span>${money(s)}${c.b?` ${L('de','sur')} ${money(c.b)}`:''}</span></span><span class="bar"><i class="${c.b?q>1?'ov':q>.8?'hi':'':''}" style="width:${clamp(q)*100}%"></i></span></button>`}).join('')}<p style="color:var(--soft);margin-top:8px">${L('Toca una categoría para ponerle un tope.','Touche une catégorie pour lui donner un plafond.')}</p></div>
 <div><div class="head"><h2>${L('Mis alcancías','Mes tirelires')}</h2><button class="link" data-do="goal-new">${L('Añadir','Ajouter')}</button></div>${D.goals.length?D.goals.map(g=>{const q=clamp(g.a/g.m);return `<div class="goal"><div class="pig"><img data-k="${esc('marranito')}" alt=""><img data-k="${esc('marranito')}" alt="" style="clip-path:inset(${100-q*100}% 0 0)">${coins==g.id&&!still?[0,1,2,3].map(i=>`<u style="animation-delay:${i*.16}s"></u>`).join(''):''}</div><div style="flex:1"><button class="txt" data-goal="${g.id}" style="text-align:left;padding:0"><b style="font-weight:500;overflow-wrap:anywhere">${esc(g.t)}</b></button><p>${money(g.a)} ${L('de','sur')} ${money(g.m)}</p>${g.d?`<p style="color:var(--soft);font-size:14px">${L('Para el','Pour le')} ${fmt(g.d,{day:'numeric',month:'long',year:'numeric'})}</p>`:''}<button class="btn" data-coin="${g.id}" style="margin-top:8px">${L('Meter monedas','Mettre des pièces')}</button></div></div>`}).join(''):empty('marranito',L('Un viaje, un curso, un respiro. Ponle nombre a lo que ahorras.','Un voyage, une formation, un peu d’air. Donne un nom à ton épargne.'),btn('goal-new',L('Crear una alcancía','Créer une tirelire')))}
 <div class="head" style="margin-top:32px"><h2>${L('Movimientos','Mouvements')}</h2></div>${T.length?`<ul class="list">${T.sort((a,b)=>dd(a)<dd(b)?1:-1).map(x=>{const c=D.cats.find(c=>c.id==x.c);return `<li class="it"><span class="hh"><img data-k="${esc(x.in?'monedas':c?.s||'regalo')}" alt=""></span><button class="txt" data-tx="${x.id}"><b>${esc(x.t||(x.in?L('Ingreso','Entrée'):lab(c||D.cats[0])))}</b><small>${Math.min(+x.d.slice(8),new Date(+month.slice(0,4),+month.slice(5),0).getDate())} ${fmt(month+'-01',{month:'short'})}${x.rep?' · '+L('cada mes','chaque mois'):''}</small></button><span class="amt">${x.in?'+':'−'}${money(x.a)}</span></li>`}).join('')}</ul>`:`<p style="color:var(--soft)">${L('Nada anotado este mes.','Rien de noté ce mois-ci.')}</p>`}</div></div></section>`;coins=null}

/* ---------- calendario ---------- */
const head=m=>`<div class="mon"><button class="sq" data-mv="-1" aria-label="${L('Mes anterior','Mois précédent')}">${ico(I.l)}</button><h2>${fmt(m+'-01',{month:'long',year:'numeric'})}</h2><button class="sq" data-mv="1" aria-label="${L('Mes siguiente','Mois suivant')}">${ico(I.r)}</button></div>`;
function calendario(){const f=dt(month+'-01'),off=(f.getDay()+6)%7,n=new Date(f.getFullYear(),f.getMonth()+1,0).getDate(),wk=[...Array(7)].map((_,i)=>new Date(2024,0,1+i).toLocaleDateString(loc(),{weekday:'narrow'}).toUpperCase());
 const ev=items(sel);
 $('v-calendario').innerHTML=`<section class="in"><div id="calw"><div>${head(month)}<div class="cal">${wk.map(x=>`<i>${x}</i>`).join('')}${'<span></span>'.repeat(off)}${[...Array(n)].map((_,i)=>{const k=month+'-'+String(i+1).padStart(2,'0'),e=items(k),p=D.pages[k]?.it||[],ph=p.find(o=>o.f),s=p.filter(o=>o.k).pop();
  return `<button data-day="${k}" class="${k==PU.key?'now':''}" aria-pressed="${k==sel}" aria-label="${esc(fmt(k,{weekday:'long',day:'numeric',month:'long'}))}${e.length?', '+e.length+' '+L('en agenda','à l’agenda'):''}">${ph?`<img class="ph" data-f="${ph.f}" alt="">`:''}<span class="n">${i+1}</span>${s?`<img class="st" data-k="${esc(s.k)}" alt="">`:''}<span class="dots">${e.slice(0,4).map(x=>`<u style="background:${DOT[x.h]||DOT.ango}"></u>`).join('')}</span></button>`}).join('')}</div></div>
 <div><div class="head"><div><h2>${cap(fmt(sel,{weekday:'long',day:'numeric'}))}</h2><p>${sel==PU.key?L('Hoy','Aujourd’hui'):cap(fmt(sel,{month:'long',year:'numeric'}))}</p></div></div>
 ${ev.length?`<ul class="list" style="margin-bottom:16px">${ev.map(e=>row(e,sel)).join('')}</ul>`:`<p style="color:var(--soft);margin-bottom:16px">${L('Este día está libre.','Cette journée est libre.')}</p>`}
 <div class="row">${btn('ev-c',L('Añadir cita','Ajouter un rendez-vous'))}${btn('ev-t',L('Recordatorio','Rappel'),1)}${btn('deco',L('Decorar este día','Décorer ce jour'),1)}</div></div></div></section>`;hydrate($('v-calendario'))}
const DOT={ango:'#d9707c',soi:'#8681cc',valo:'#5a9465',fray:'#ea8452',nor:'#dba02c',lie:'#4f8bc2'};

/* ---------- agenda en Hoy ---------- */
function agenda(){const k=PU.key,T=items(k),pend=D.ev.filter(e=>e.k=='t'&&!e.rep&&!e.ok?.[e.d||'x']&&(!e.d||e.d<k)),nx=[];
 for(let i=1;i<=7&&nx.length<4;i++)for(const e of items(add(k,i)))if(nx.length<4&&e.rep!='d')nx.push([e,add(k,i)]);
 $('ag').innerHTML=`<div class="head"><h2>${L('Mi agenda','Mon agenda')}</h2><button class="link" data-go="calendario">${L('Ver el mes','Voir le mois')}</button></div>
 ${T.length||pend.length?`<ul class="list">${T.map(e=>row(e,k)).join('')}${pend.map(e=>row(e,e.d||'x',!!e.d)).join('')}</ul>`:`<p style="color:var(--soft)">${L('Hoy no tienes nada anotado.','Rien de prévu aujourd’hui.')}</p>`}
 <div class="row" style="margin-top:14px">${btn('hoy-c',L('Añadir cita','Ajouter un rendez-vous'))}${btn('hoy-t',L('Recordatorio','Rappel'),1)}</div>
 ${nx.length?`<h2 style="margin:28px 0 12px">${L('Lo que viene','À venir')}</h2><ul class="list">${nx.map(([e,d])=>row(e,d,1)).join('')}</ul>`:''}`;
 $('tools').innerHTML=`<button class="link" data-do="cfg">${L('Moneda','Monnaie')}</button><button class="link" data-do="out">${L('Guardar una copia','Sauvegarder une copie')}</button><button class="link" data-do="in">${L('Recuperar una copia','Restaurer une copie')}</button>`}

/* ---------- proyectos y videos ---------- */
function proyectos(){const v=$('v-proyectos'),sx=$('board')?.scrollLeft||0;
 v.innerHTML=`<section class="in"><div class="seg"><button data-sub="pr" aria-pressed="${sub=='pr'}">${L('Proyectos','Projets')}</button><button data-sub="vid" aria-pressed="${sub=='vid'}">${L('Videos','Vidéos')}</button></div>
 ${sub=='pr'?`<div class="head"><div><h2>${L('Lo que estoy construyendo','Ce que je construis')}</h2><p>${L('Cada paso enciende un piso de la casita.','Chaque étape allume un étage de la Casita.')}</p></div>${D.pr.length?`<button class="link" data-do="pr-new">${L('Añadir','Ajouter')}</button>`:''}</div>
 ${D.pr.length?`<div id="prs">${D.pr.map(p=>{const h=by[p.h],n=p.s.filter(s=>s.ok).length,q=p.s.length?n/p.s.length:0;return `<article class="pj" style="background:${h.c}"><div class="top"><span class="pic">${pic(h,` style="clip-path:inset(${100-q*100}% 0 0)"`)}</span><div><h3>${esc(p.t)}</h3>${p.why?`<p>${esc(p.why)}</p>`:''}<p>${p.s.length?`${n} ${L('de','sur')} ${p.s.length}`:''}${p.d?`${p.s.length?' · ':''}${fmt(p.d,{day:'numeric',month:'short'})}`:''}</p><button class="link" data-pr="${p.id}">${L('Editar','Modifier')}</button></div></div>
 <ul class="list">${p.s.map((s,i)=>`<li class="it ${s.ok?'off':''}"><button class="ck" data-step="${p.id}|${i}" aria-pressed="${!!s.ok}" aria-label="${esc(s.t)}"><i>${ico(I.ok)}</i></button><span class="txt" style="display:grid;align-items:center"><b>${esc(s.t)}</b></span><button class="ck" data-rm="${p.id}|${i}" aria-label="${L('Quitar','Retirer')} ${esc(s.t)}">${ico(I.x)}</button></li>`).join('')}</ul>
 <form data-add="${p.id}"><input id="st-${p.id}" maxlength="90" placeholder="${L('Siguiente paso','Prochaine étape')}" aria-label="${L('Siguiente paso','Prochaine étape')}" autocomplete="off"><button class="sq" aria-label="${L('Añadir paso','Ajouter l’étape')}">${ico(I.mas)}</button></form></article>`}).join('')}</div>`:empty('crecer',L('Un curso, una mudanza, un sueño. Divídelo en pasos y mira cómo se enciende.','Une formation, un déménagement, un rêve. Découpe-le en étapes et regarde-le s’allumer.'),btn('pr-new',L('Crear un proyecto','Créer un projet')))}`
 :`<div class="head"><div><h2>${L('Mis videos','Mes vidéos')}</h2><p>${L('Guarda la idea hoy y publícala más tarde. Las fechas salen en tu calendario.','Garde l’idée aujourd’hui, publie-la plus tard. Les dates apparaissent dans ton calendrier.')}</p></div></div><div style="margin-bottom:16px">${btn('vid-new',L('Guardar una idea','Noter une idée'))}</div>
 <div id="board">${STAGE.map((s,i)=>{const a=D.vid.filter(x=>x.st==i).sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1);return `<div class="col" style="background:${s[2]}"><h3>${L(...s)}<span>${a.length||''}</span></h3>${a.map(x=>`<div class="vd"><button class="txt" data-vid="${x.id}"><b>${esc(x.t)}</b>${x.g?`<small>${esc(x.g)}</small>`:''}<small>${esc(x.pl)}${x.d?` · ${fmt(x.d,{weekday:'short',day:'numeric',month:'short'})}${x.hr?', '+esc(x.hr):''}`:''}</small></button><div class="mv">${i?`<button class="sq" data-mvv="${x.id}|-1" aria-label="${L('Volver a','Revenir à')} ${L(...STAGE[i-1])}">${ico(I.l)}</button>`:'<span></span>'}${i<4?`<button class="fw" data-mvv="${x.id}|1">${L(...STAGE[i+1])}${ico(I.r)}</button>`:''}</div></div>`).join('')}</div>`}).join('')}</div>`}</section>`;
 if($('board'))$('board').scrollLeft=sx}

/* ---------- álbum: página del día con stickers, fotos y texto ---------- */
const PAPER=['#fffdf8','#f3cfd2','#d9d8f2','#d3e5cd','#fbdcc6','#cbe1ef','#f2dfb4'];
const page=()=>D.pages[pday]??{it:[],bg:0};
const stkList=()=>Object.values(STICKERS).flatMap(x=>x.split(' '));
function put(o){const p=D.pages[pday]??={it:[],bg:0};const n=p.it.length;o={id:uid(),x:50+(n*13%34)-17,y:46+(n*19%40)-20,s:34,a:o.t&&!o.f?0:(n*7%15)-7,...(o.t&&!o.f?{x:50,y:12+n*17%76}:{}),...o};p.it.push(o);return o}
const obj=(o,ed)=>`<${ed?'button type="button"':'span'} class="o ${o.f?'p':o.k?'k':'t'} ${ed&&o.id==cur?'sel':''}" data-o="${o.id}" ${ed?`aria-label="${esc(o.k?o.k.replace(/-/g,' '):o.f?L('Foto','Photo'):o.t)}"`:''} style="${pos(o)}">${o.f?`<img data-f="${o.f}" alt="" style="aspect-ratio:${1/(o.r||1)}"><em>${esc(o.t||'')}</em>`:o.k?`<img data-k="${esc(o.k)}" alt="" draggable="false">`:esc(o.t)}</${ed?'button':'span'}>`;
const pos=o=>`--s:${o.s};left:${o.x}%;top:${o.y}%;width:${o.k||o.f?o.s:Math.min(94,o.s*1.25)}%;transform:translate(-50%,-50%) rotate(${o.a}deg)`;
const sheet=(k,ed)=>{const p=D.pages[k]??{it:[],bg:0};return `<div class="page" ${ed?'id="pg"':''} style="background-color:${PAPER[p.bg||0]}">${p.it.map(o=>obj(o,ed)).join('')}${ed&&!p.it.length?`<div class="hint"><img data-k="diario" alt=""><span>${L('Pega un sticker, una foto o unas palabras','Colle un sticker, une photo ou quelques mots')}</span></div>`:''}</div>`};
const CH=()=>[['es','Frases'],['fr','En français'],['calma',L('Calma','Calme')],['plan',L('Planear','Organiser')],['col','Colombia'],['fra','France'],['fiesta',L('Fiesta','Fête')]];
function tools(){const o=page().it.find(o=>o.id==cur),b=(a,i,l)=>`<button class="sq" data-t2="${a}" aria-label="${l}" title="${l}">${ico(I[i])}</button>`;
 $('tb').innerHTML=o?b('m','menos',L('Más pequeño','Plus petit'))+b('g','mas',L('Más grande','Plus grand'))+b('i','gi',L('Girar a la izquierda','Tourner à gauche'))+b('d','gd',L('Girar a la derecha','Tourner à droite'))+b('f','fr',L('Traer al frente','Mettre devant'))+(o.k?'':b('e','lapiz',L('Editar texto','Modifier le texte')))+b('x','x',L('Quitar','Retirer')):page().it.length?`<p style="color:var(--soft);align-self:center">${L('Toca algo para moverlo, girarlo o cambiar su tamaño.','Touche un élément pour le déplacer, le tourner ou changer sa taille.')}</p>`:''}
function tray(){$('chips').innerHTML=CH().map(([k,l])=>`<button data-ch="${k}" aria-pressed="${k==chip}">${l}</button>`).join('');$('tray').innerHTML=STICKERS[chip].split(' ').map(s=>`<button data-s="${s}" aria-label="${s.replace(/-/g,' ')}"><img loading="lazy" data-k="${esc(s)}" alt=""></button>`).join('')}
function album(){const ks=Object.keys(D.pages).filter(k=>D.pages[k].it.length).sort().reverse(),ph=ks.flatMap(k=>D.pages[k].it.filter(o=>o.f).map(o=>[k,o]));
 const v=$('v-album');
 v.innerHTML=`<section class="in"><div class="mon"><button class="sq" data-pd="-1" aria-label="${L('Día anterior','Jour précédent')}">${ico(I.l)}</button><h2>${cap(fmt(pday,{weekday:'long',day:'numeric',month:'long'}))}</h2><button class="sq" data-pd="1" aria-label="${L('Día siguiente','Jour suivant')}">${ico(I.r)}</button></div>
 <div id="alb"><div>${sheet(pday,1)}<div id="tb"></div><div id="papers">${PAPER.map((c,i)=>`<button data-pp="${i}" style="background:${c}" aria-pressed="${i==(page().bg||0)}" aria-label="${L('Papel','Papier')} ${i+1}"></button>`).join('')}</div></div>
 <div><div class="row" style="margin-bottom:12px">${btn('foto',L('Añadir foto','Ajouter une photo'))}${btn('txt',L('Escribir','Écrire'),1)}</div><div class="chips" id="chips"></div><div id="tray"></div></div></div></section>
 ${ks.length?`<section class="in" style="padding-top:0"><h2 style="margin-bottom:16px">${L('Mis páginas','Mes pages')}</h2><div id="pages">${ks.map(k=>`<button data-pg="${k}">${sheet(k)}${fmt(k,{day:'numeric',month:'short'})}</button>`).join('')}</div></section>`:''}
 ${ph.length?`<section class="in" style="padding-top:0"><h2 style="margin-bottom:16px">${L('Mis fotos','Mes photos')}</h2><div id="fotos">${ph.map(([k,o])=>`<button data-pg="${k}"><img data-f="${o.f}" alt="${esc(o.t||fmt(k,{day:'numeric',month:'long'}))}" style="aspect-ratio:${1/(o.r||1)}"></button>`).join('')}</div></section>`:''}`;
 tools();tray();hydrate(v)}
const pg=()=>{const n=document.createElement('div');n.innerHTML=sheet(pday,1);$('pg').replaceWith(n.firstChild);tools();hydrate($('pg'))};
// un dedo mueve; dos dedos agrandan y giran
{const pt=new Map;let g=null;const v=$('v-album');
 const obj=()=>page().it.find(o=>o.id==cur), els=()=>$('pg')?.querySelector(`[data-o="${cur}"]`);
 const two=()=>{const[a,b]=[...pt.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,a:Math.atan2(b.y-a.y,b.x-a.x)*57.3}};
 v.addEventListener('pointerdown',e=>{if(!e.target.closest('#pg'))return;const el=e.target.closest('.o');if(!el&&!pt.size){if(cur){cur=null;pg()}return}
  if(el&&!pt.size&&cur!=el.dataset.o){els()?.classList.remove('sel');cur=el.dataset.o;el.classList.add('sel');tools()}
  pt.set(e.pointerId,{x:e.clientX,y:e.clientY});(els()||$('pg')).setPointerCapture(e.pointerId);const o=obj();g={o:{...o},x:e.clientX,y:e.clientY,...(pt.size==2?{t:two()}:{})}});
 v.addEventListener('pointermove',e=>{if(!pt.has(e.pointerId)||!g)return;pt.set(e.pointerId,{x:e.clientX,y:e.clientY});const o=obj(),r=$('pg').getBoundingClientRect();if(!o)return;
  if(pt.size>=2&&g.t){const t=two();o.s=clamp(g.o.s*t.d/g.t.d,10,95);o.a=Math.round(g.o.a+t.a-g.t.a)}else if(pt.size==1&&!g.t){o.x=clamp(g.o.x+(e.clientX-g.x)/r.width*100,0,100);o.y=clamp(g.o.y+(e.clientY-g.y)/r.height*100,0,100)}els().style.cssText=pos(o)});
 const up=e=>{if(!pt.delete(e.pointerId))return;if(!pt.size){g=null;save()}};v.addEventListener('pointerup',up);v.addEventListener('pointercancel',up);
 v.addEventListener('focusin',e=>{const el=e.target.closest('#pg .o');if(el&&el.dataset.o!=cur){els()?.classList.remove('sel');cur=el.dataset.o;el.classList.add('sel');tools()}});
 v.addEventListener('keydown',e=>{if(!e.target.closest('#pg .o'))return;const o=obj(),m={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];if(!o)return;if(m){e.preventDefault();o.x=clamp(o.x+m[0],0,100);o.y=clamp(o.y+m[1],0,100);els().style.cssText=pos(o);save()}else if(e.key=='Delete'||e.key=='Backspace'){e.preventDefault();edit('x')}})}
function edit(a){const p=page(),o=p.it.find(o=>o.id==cur);if(!o)return;if(a=='e')return ask('txt',o.id);if(a=='m')o.s=clamp(o.s*.87,10,95);if(a=='g')o.s=clamp(o.s*1.15,10,95);if(a=='i')o.a-=10;if(a=='d')o.a+=10;if(a=='f')p.it=[...p.it.filter(x=>x!=o),o];if(a=='x'){p.it=p.it.filter(x=>x!=o);cur=null;if(o.f)orphan(o.f)}save();if(a=='x')album();else pg()}
$('pick').onchange=async e=>{const fs=[...e.target.files];e.target.value='';let bad=0;for(const f of fs){try{const{b,r}=await shrink(f),id=uid();mem[id]=b;await putF(id,b).then(()=>{delete mem[id]},()=>{bad=2});cur=put({f:id,r,s:44,t:''}).id}catch(x){bad=1}}save();album();
 if(bad)say(bad==2?L('La foto se ve, pero este navegador no la va a guardar.','La photo s’affiche, mais ce navigateur ne la gardera pas.'):L('No pude abrir una de las fotos. Prueba con JPG o PNG.','Impossible d’ouvrir une photo. Essaie en JPG ou PNG.'),5000);else navigator.storage?.persist?.().catch(()=>{})};

/* ---------- avisos ---------- */
const canN=()=>{try{return'Notification'in window}catch(e){return false}};
const askN=()=>{try{if(canN()&&Notification.permission=='default')Notification.requestPermission()?.catch?.(()=>{})}catch(e){}};
const queue=[];
function alarms(){const now=Date.now();for(const k of[PU.key,add(PU.key,1),add(PU.key,-1)])for(const e of[...D.ev.filter(e=>on(e,k)),...D.vid.filter(v=>v.d==k&&v.st<4)]){if(e.al==null||e.al===''||doneOn(e,k))continue;const q=e.id+'|'+k,start=new Date(k+'T'+(e.hr||'09:00')).getTime(),at=start-e.al*6e4;
  if(now<at||now>Math.max(start,at)+36e5*3||D.fired[q])continue;D.fired[q]=k;queue.push([e,k]);try{if(canN()&&Notification.permission=='granted')new Notification(e.t,{body:e.hr||'',icon:'art/ango.webp'})}catch(x){}}
 for(const q in D.fired)if(D.fired[q]<add(PU.key,-7))delete D.fired[q];if(queue.length){save();ring()}}
function ring(){const q=queue[0];$('bell').hidden=!q;if(!q)return;const[e,k]=q,w=k==PU.key?L('Hoy','Aujourd’hui'):cap(fmt(k,{weekday:'long'}));$('bell').innerHTML=`<p><b>${esc(e.t)}</b><br>${w}${e.hr?', '+esc(e.hr):''}</p><button class="btn">${L('Listo','OK')}</button>`}
$('bell').onclick=e=>{if(e.target.closest('button')){queue.shift();ring()}};

/* ---------- archivos ---------- */
async function file(name,data,type){try{if(window.claude?.use){const d=await claude.use('downloads');if(!d)return say(L('Aquí no se pueden guardar archivos.','Impossible d’enregistrer un fichier ici.'),4000);await d.save({filename:name,data:new Blob([data],{type})})}else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}}catch(e){say(L('No se guardó el archivo.','Le fichier n’a pas été enregistré.'),4000)}}
function ics(e){const x=s=>String(s||'').replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,'\\n'),z=k=>k.replace(/-/g,''),end=new Date(new Date(e.d+'T'+(e.hr||'09:00')).getTime()+36e5),p=n=>String(n).padStart(2,'0');
 const l=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Casita//Pueblo//ES','BEGIN:VEVENT','UID:'+e.id+'@casita','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),...(e.hr?['DTSTART:'+z(e.d)+'T'+e.hr.replace(':','')+'00','DTEND:'+z(day(end))+'T'+p(end.getHours())+p(end.getMinutes())+'00']:['DTSTART;VALUE=DATE:'+z(e.d),'DTEND;VALUE=DATE:'+z(add(e.d,1))]),'SUMMARY:'+x(e.t),...(e.nt?['DESCRIPTION:'+x(e.nt)]:[]),...(e.rep?['RRULE:FREQ='+{d:'DAILY',s:'WEEKLY',m:'MONTHLY',a:'YEARLY'}[e.rep]]:[]),...(e.al?['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+x(e.t),'TRIGGER:'+(e.hr?'-PT'+e.al+'M':+e.al>=1440?'-PT15H':'PT9H'),'END:VALARM']:[]),'END:VEVENT','END:VCALENDAR'];
 file('casita.ics',l.map(s=>s.replace(/(.{60})(?=.)/gu,'$1\r\n ')).join('\r\n')+'\r\n','text/calendar')}
const b64=b=>new Promise(r=>{const f=new FileReader;f.onload=()=>r(f.result);f.readAsDataURL(b)});
async function backup(){const fotos={};for(const p of Object.values(D.pages))for(const o of p.it)if(o.f){const b=await getF(o.f);if(b)fotos[o.f]=await b64(b)}file(`casita-${PU.key}.json`,JSON.stringify({casita:1,D,fotos}),'application/json')}
$('pickb').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const j=JSON.parse(await f.text());if(j.casita!==1||j.D?.v!==1||!Array.isArray(j.D.hab)||!Array.isArray(j.D.ev))throw 0;for(const[id,u]of Object.entries(j.fotos||{})){if(!/^data:image\/jpeg;base64,/.test(u))continue;const s=atob(u.split(',')[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);const b=new Blob([a],{type:'image/jpeg'});await putF(id,b).catch(()=>mem[id]=b)}Object.assign(D,j.D);save();PU.redraw();say(L('Copia recuperada.','Copie restaurée.'))}catch(x){say(L('Ese archivo no es una copia de Casita.','Ce fichier n’est pas une copie de Casita.'),4500)}};
PU.full=()=>{try{localStorage.setItem('casita-prueba','1');localStorage.removeItem('casita-prueba')}catch(e){}say(L('Este navegador no está guardando tus datos. Guarda una copia.','Ce navigateur n’enregistre pas tes données. Sauvegarde une copie.'),6000)};

/* ---------- navegación y toques ---------- */
const V=[['hoy','Hoy','Aujourd’hui','ango'],['calendario','Calendario','Calendrier','soi'],['proyectos','Proyectos','Projets','fray'],['dinero','Dinero','Argent','nor'],['album','Álbum','Album','lie']];
const DRAW={hoy:agenda,calendario,proyectos,dinero,album};
function draw(){$('nav').setAttribute('aria-label',L('Secciones','Sections'));$('nav').innerHTML=V.map(([k,es,fr])=>`<a href="#${k}" ${k==view?'aria-current="page"':''}>${ico(I[k])}${k=='hoy'?L('Hoy','Jour'):L(k=='calendario'?'Mes':es,k=='calendario'?'Mois':fr)}</a>`).join('');
 for(const[k]of V)$('v-'+k).hidden=k!=view;$('scene').classList.toggle('mini',view!='hoy');const v=V.find(x=>x[0]==view);PU.title(view=='hoy'?'':L(v[1],v[2]));DRAW[view]()}
PU.draw=draw;
function go(k,keep){const ch=k!=view;view=k;draw();if(ch&&!keep){scrollTo({top:0});setTimeout(()=>PU.focus(V.find(x=>x[0]==k)[3]),60)}}
const route=()=>{const k=location.hash.slice(1);go(DRAW[k]?k:'hoy')};addEventListener('hashchange',route);
const nav=k=>{location.hash=k;go(k)};
document.addEventListener('submit',e=>{const id=e.target.dataset?.add;if(!id)return;e.preventDefault();const i=e.target.querySelector('input'),v=i.value.trim();if(!v)return;D.pr.find(p=>p.id==id).s.push({t:v});save();proyectos();$('st-'+id).focus()});
const DO={'ev-c':()=>ask('ev',null,{d:sel,k:'c'}),'ev-t':()=>ask('ev',null,{d:sel,k:'t'}),'hoy-c':()=>ask('ev',null,{d:PU.key,k:'c'}),'hoy-t':()=>ask('ev',null,{d:PU.key,k:'t'}),deco(){pday=sel;cur=null;nav('album')},'pr-new':()=>ask('pr'),'vid-new':()=>ask('vid'),'tx-out':()=>ask('tx',null,{in:false}),'tx-in':()=>ask('tx',null,{in:true}),'cat-new':()=>ask('cat'),'goal-new':()=>ask('goal'),foto:()=>$('pick').click(),txt:()=>ask('txt'),cfg:()=>ask('cfg'),out:backup,in:()=>$('pickb').click()};
document.addEventListener('click',e=>{const b=e.target.closest('main button');if(!b)return;const d=b.dataset;
 if(d.do)DO[d.do]?.();else if(d.go)nav(d.go);
 else if(d.ck){const ev=D.ev.find(x=>x.id==d.ck),k=ev.d?d.k:'x';ev.ok??={};if(ev.ok[k])delete ev.ok[k];else{ev.ok[k]=1;PU.focus(ev.h);PU.burst(ev.h)}save();
  // el recordatorio tachado se queda a la vista un momento antes de irse
  b.setAttribute('aria-pressed',!!ev.ok[k]);b.parentNode.classList.toggle('off',!!ev.ok[k]);setTimeout(()=>DRAW[view](),still?0:900)}
 else if(d.ev)ask('ev',d.ev);else if(d.vid)ask('vid',d.vid);else if(d.goto){sub='pr';nav('proyectos')}
 else if(d.day){sel=d.day;calendario();document.querySelector(`[data-day="${sel}"]`).focus({preventScroll:true})}
 else if(d.mv){const f=dt(month+'-01');f.setMonth(f.getMonth()+ +d.mv);month=day(f).slice(0,7);if(view=='calendario')sel=month==PU.key.slice(0,7)?PU.key:month+'-01';DRAW[view]();document.querySelector(`#v-${view} [data-mv="${d.mv}"]`).focus({preventScroll:true})}
 else if(d.sub){sub=d.sub;proyectos()}else if(d.pr)ask('pr',d.pr);
 else if(d.step||d.rm){const[id,i]=(d.step||d.rm).split('|'),p=D.pr.find(x=>x.id==id);if(d.rm)p.s.splice(+i,1);else{const s=p.s[i];s.ok=!s.ok;PU.focus(p.h);if(s.ok){PU.burst(p.h);if(p.s.every(x=>x.ok)){PU.party();say(L('¡Proyecto encendido!','Projet allumé !'),4500)}}}save();proyectos()}
 else if(d.mvv){const[id,n]=d.mvv.split('|'),x=D.vid.find(x=>x.id==id);x.st=clamp(x.st+ +n,0,4);save();if(x.st==4&&n>0){PU.party();say(L('¡Publicado!','Publié !'),4000)}proyectos()}
 else if(d.cat)ask('cat',d.cat);else if(d.goal)ask('goal',d.goal);else if(d.coin)ask('coin',d.coin);else if(d.tx)ask('tx',d.tx);
 else if(d.pd){pday=add(pday,+d.pd);cur=null;album()}else if(d.pg){pday=d.pg;cur=null;album();scrollTo({top:0,behavior:still?'auto':'smooth'})}
 else if(d.pp){(D.pages[pday]??={it:[],bg:0}).bg=+d.pp;save();album()}
 else if(d.ch){chip=d.ch;tray()}else if(d.s){cur=put({k:d.s}).id;save();pg();$('pg').scrollIntoView({block:'nearest',behavior:still?'auto':'smooth'})}else if(d.t2)edit(d.t2)});

PU.state=()=>({view,month,sel,pday,sub,ask:$('ask').open?{name:F.name,id:F.id,c:F.c,v:vals()}:null});
if(boot){({month,sel,pday,sub}=boot)}
view=boot?.view||(DRAW[location.hash.slice(1)]?location.hash.slice(1):'hoy');draw();
if(boot?.ask)ask(boot.ask.name,boot.ask.id,boot.ask.c,boot.ask.v);
setTimeout(alarms,still?0:4500);setInterval(alarms,15000);
};
