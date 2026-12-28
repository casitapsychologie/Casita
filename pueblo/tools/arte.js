// Pinta en acuarela (SVG + turbulencia) el paisaje, flores, nubes, luna y farolito.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const OUT=path.join(__dirname,'..','art');
let seed=1;
const wc=(id,s,o={})=>`<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${o.e||.03}" numOctaves="3" seed="${s}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${o.d??5}" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency="${o.f||.012}" numOctaves="4" seed="${s+7}" result="p"/><feColorMatrix in="p" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 0 0 0 -1.05" result="lite"/><feComposite in="lite" in2="d" operator="in" result="l2"/>
<feColorMatrix in="p" values="0 0 0 0 .1  0 0 0 0 .15  0 0 0 0 .3  0 1.9 0 0 -.86" result="dk"/><feComposite in="dk" in2="d" operator="in" result="d2"/>
<feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="${s+3}" result="g"/><feColorMatrix in="g" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1.4 0 -.62" result="gr"/><feComposite in="gr" in2="d" operator="in" result="g2"/>
<feMorphology in="d" operator="erode" radius="${o.r??2}" result="er"/><feGaussianBlur in="er" stdDeviation="${(o.r??2)*.9}" result="eb"/><feComposite in="d" in2="eb" operator="out" result="edge"/><feColorMatrix in="edge" values=".55 0 0 0 0  0 .55 0 0 0  0 0 .6 0 0  0 0 0 .5 0" result="ed"/>
<feComponentTransfer in="l2" result="l3"><feFuncA type="linear" slope="${o.l??.4}"/></feComponentTransfer><feComponentTransfer in="d2" result="d3"><feFuncA type="linear" slope="${o.k??.3}"/></feComponentTransfer>
<feMerge><feMergeNode in="d"/><feMergeNode in="l3"/><feMergeNode in="d3"/><feMergeNode in="g2"/><feMergeNode in="ed"/></feMerge></filter>`;
const hill=(w,h,base,amps,c1,c2,extra='',o={})=>{let p=`M-20 ${h+20}`;const top=x=>base+amps.reduce((s,[a,k,f])=>s+a*Math.sin(2*Math.PI*k*x/w+f),0);
 for(let x=-20;x<=w+20;x+=10)p+=`L${x} ${top(x).toFixed(1)}`;p+=`L${w+20} ${h+20}Z`;
 return {w,h,b:`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>${wc('w',seed+=11,{e:.02,d:6,f:.006,r:2,...o})}</defs><g filter="url(#w)"><path d="${p}" fill="url(#g)"/></g>${typeof extra=='function'?extra(top):extra}`}};
const R=(()=>{let s=42;return()=>(s=(s*16807)%2147483647)/2147483647})();
const A={};
A['monte-lejos']=hill(2400,420,130,[[60,2,0],[34,5,1],[14,9,2]],'#a9b9dc','#d5dbea');
A['monte-medio']=hill(2400,420,110,[[42,3,2],[20,7,.4]],'#a3c3ae','#cfe0c4',top=>{let t='';for(let i=0;i<70;i++){const x=R()*2360+20,y=top(x)+6+R()*50,s=.6+R()*.8;t+=R()<.5?`<ellipse cx="${x}" cy="${y-16*s}" rx="${15*s}" ry="${20*s}"/>`:`<path d="M${x-11*s} ${y}q${8*s} ${-28*s} ${11*s} ${-52*s}q${4*s} ${26*s} ${11*s} ${52*s}z"/>`}
 return `<defs>${wc('w2',77,{e:.06,d:4,f:.03,r:1})}</defs><g filter="url(#w2)" fill="#7fa88d">${t}</g>`});
A['pradera']=hill(2400,520,60,[[16,2,1],[9,5,0]],'#8fbb83','#5f9a70',top=>{let t='',c=['#4f8a62','#6fa873','#a9cd8f'];for(let i=0;i<900;i++){const x=R()*2400,y=top(x)+8+R()*R()*400,h=10+R()*20*(1+(y-60)/300);t+=`<path d="M${x} ${y}q${R()*6-3} ${-h*.6} ${R()*12-6} ${-h}" stroke="${c[i%3]}" stroke-width="${1.6+R()*2}" opacity="${.35+R()*.4}"/>`}
 return `<g fill="none" stroke-linecap="round">${t}</g>`},{k:.22});
const cloud=(w,h,list,c)=>({w,h,b:`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fdfbfa"/><stop offset="1" stop-color="${c}"/></linearGradient>${wc('w',seed+=9,{e:.018,d:12,f:.012,r:3,k:.12})}</defs><g filter="url(#w)"><path fill="url(#g)" d="${list}"/></g>`});
A['nube1']=cloud(560,260,'M70 210C20 205 20 150 70 145C70 95 135 75 170 105C195 40 300 30 325 100C365 70 430 90 432 140C500 130 525 205 460 212Z','#b9cbe6');
A['nube2']=cloud(420,180,'M50 145C10 140 18 95 62 98C75 50 150 45 172 85C205 50 275 60 285 100C340 85 385 140 335 148Z','#c9d3ea');
const spr=(w,h,b,o)=>({w,h,b:`<defs>${wc('w',seed+=5,{e:.03,d:4,f:.02,r:2,...o})}</defs><g filter="url(#w)">${b}</g>`});
A['luna']=spr(300,300,`<circle cx="150" cy="150" r="118" fill="#fbeec4"/><g fill="#ead9a4" opacity=".8"><circle cx="112" cy="112" r="26"/><circle cx="188" cy="150" r="17"/><circle cx="130" cy="196" r="20"/><circle cx="196" cy="90" r="10"/><circle cx="85" cy="165" r="9"/></g>`,{k:.12});
A['arbol']=spr(260,380,`<path d="M118 370q8-70 4-150h18q-4 80 6 150z" fill="#8a6650"/><path d="M130 20C70 15 45 70 55 105C10 130 15 215 70 225C95 262 170 262 192 225C245 215 250 130 205 105C215 60 185 18 130 20Z" fill="#7dac7c"/><path d="M192 225C245 215 250 130 205 105C212 72 196 40 168 27C186 90 178 190 110 250C145 256 178 246 192 225Z" fill="#5c916b"/>`);
A['cipres']=spr(140,420,`<path d="M64 410v-50h12v50z" fill="#8a6650"/><path d="M70 14C35 110 14 220 24 330C30 372 110 372 116 330C126 220 105 110 70 14Z" fill="#6a9c7c"/><path d="M70 14C105 110 126 220 116 330C112 356 90 364 68 364C98 270 94 120 70 14Z" fill="#4b7f69"/>`);
A['arbusto']=spr(300,150,`<path d="M20 140C0 90 45 65 75 80C90 25 165 20 180 65C225 40 285 75 280 140Z" fill="#74a578"/><path d="M280 140C285 95 250 58 210 62C225 95 200 128 150 140Z" fill="#568a68"/><g fill="#f3bccb"><circle cx="75" cy="105" r="8"/><circle cx="130" cy="70" r="8"/><circle cx="165" cy="112" r="8"/><circle cx="230" cy="98" r="8"/><circle cx="105" cy="125" r="6"/></g>`);
A['tallo']=spr(120,260,`<path d="M57 258C50 180 66 90 59 8" fill="none" stroke="#5b9468" stroke-width="7" stroke-linecap="round"/><path d="M57 190C20 185 8 150 8 130C40 135 58 155 57 190Z" fill="#7fb27c"/><path d="M59 160C90 158 110 130 112 106C80 108 60 128 59 160Z" fill="#5b9468"/>`,{r:1});
const pet=(n,rx,ry,d,c,rot=0)=>Array.from({length:n},(_,i)=>`<ellipse cx="100" cy="${100-d}" rx="${rx}" ry="${ry}" fill="${Array.isArray(c)?c[i%c.length]:c}" fill-opacity=".92" transform="rotate(${360/n*i+rot} 100 100)"/>`).join('');
const eye=(r,c,c2)=>`<circle cx="100" cy="100" r="${r}" fill="${c}"/><circle cx="97" cy="97" r="${r*.5}" fill="${c2}"/>`;
const F={r:1,d:5};
A['f-ango']=spr(200,200,pet(5,36,42,42,['#e79aa2','#d9808c'])+pet(5,14,26,30,'#b8505f')+eye(15,'#f6d98a','#c98a3a'),F);
A['f-soi']=spr(200,200,pet(8,19,44,46,['#a9a3dc','#8d8acb'])+pet(8,10,26,30,'#6b69b0',22)+eye(17,'#f9e4a4','#e0b04c'),F);
A['f-valo']=spr(200,200,pet(12,13,42,50,['#fffdf6','#eef1e4'])+eye(24,'#f1c04e','#d99632'),F);
A['f-fray']=spr(200,200,pet(6,29,44,44,['#f6b48a','#ee9468'])+pet(6,9,28,32,'#d96f4b')+eye(14,'#fbe3a8','#a8532f'),F);
A['f-nor']=spr(200,200,pet(14,13,40,54,['#f5c95a','#e9ae3c'])+eye(33,'#9a6238','#6f4326'),F);
A['f-lie']=spr(200,200,pet(9,18,42,48,['#8fbbe0','#6c9ccc'])+pet(9,9,24,28,'#46739f',20)+eye(13,'#fdf0c8','#e6b95a'),F);
const cap={ango:'#d9808c',soi:'#8d8acb',valo:'#f3f1e2',fray:'#ee9468',nor:'#e9ae3c',lie:'#6c9ccc'};
for(const k in cap)A['c-'+k]=spr(100,120,`<path d="M50 10C25 35 22 75 50 100C78 75 75 35 50 10Z" fill="${cap[k]}"/><path d="M50 112C18 108 18 72 28 58C38 72 44 76 50 92C56 76 62 72 72 58C82 72 82 108 50 112Z" fill="#6fa673"/>`,{r:1,d:3});
A['farolito']=spr(160,200,`<path d="M36 40C26 80 32 130 48 164H112C128 130 134 80 124 40C108 22 52 22 36 40Z" fill="#ffd592"/><path d="M58 30C50 80 54 130 64 164H96C106 130 110 80 102 30Z" fill="#ffe9b8"/><path d="M48 164H112V176H48Z" fill="#c87060"/>`,{r:1.5,k:.1});
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:2400,height:700}});
 for(const [n,s] of Object.entries(A)){await p.setContent(`<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}">${s.b}</svg>`);
  await p.locator('svg').screenshot({path:`${OUT}/${n}.png`,omitBackground:true})}
 await b.close()})();
