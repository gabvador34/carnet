/* Escalade : séances de bloc et de voie, volume et suivi, dans l'onglet Journal.
   Les séances sont enregistrées avec la nutrition : sur l'appareil et dans nutrition.json, dans le dépôt privé.
   Points : 100 pour un passage réussi au niveau du moment, 80 % pour un essai (barème de KAYA, https://kayaclimb.com/blog/workload).
   Les 15 % par demi-cotation et les valeurs des passages non cotés sont un choix du carnet.
   Charge : effort sur 10 × minutes (https://doi.org/10.3389/fnins.2017.00612). */
(()=>{
if(!globalThis.NU)return;
const{$,$$,h,f,fk,uid,cl,pl,day,dfr,ic,I,say,midi,V,A,dlg,shut,menu,toast,undo,render,go,bad}=APP,{N,touch,seg,kd,dt,av,auj,dTx,nJ}=NU.outils;
const MIN=6e4,J90=90*864e5,PAS=.85,PLUS=1.15,RATE=.8,DI=[['b','Bloc'],['v','Voie']],R=Math.round;
const SC={b:['3','4','4+','5','5+',...[6,7,8].flatMap(n=>['A','B','C'].flatMap(c=>[n+c,n+c+'+'])),'9A'],v:['3','4a','4b','4c','5a','5b','5c',...[6,7,8,9].flatMap(n=>['a','b','c'].flatMap(c=>[n+c,n+c+'+']))].slice(0,-1)};
/* passages non cotés : du plus dur au plus facile, et leur poids */
const NC={x3:['Dur',1],x2:['Moyen',PAS**2],x1:['Facile',PAS**4]};
const CO={blanc:['Blanc','#fff'],jaune:['Jaune','#ffd60a'],orange:['Orange','#ff9f0a'],vert:['Vert','#30b94d'],bleu:['Bleu','#0a6cff'],rouge:['Rouge','#e5342b'],rose:['Rose','#ff7ab8'],violet:['Violet','#8e44c9'],marron:['Marron','#8a5a33'],gris:['Gris','#8e8e93'],noir:['Noir','#1d1d1f']};
Object.assign(V,{es:V.es??null,eq:null,ea:0,eb:null,em:0,eg:{q:null,m:'p',n:20}});

/* ---------- Données ---------- */
/* une séance : d début, f fin, e effort, h hauteur du mur, c cotation des couleurs ce jour-là,
   p passages [bloc ou voie, cotation | ~couleur | x1 à x3, réussi 1 ou 0, secondes depuis le début] */
const rg=()=>N.r.grimpe||{},setRg=o=>{N.r.grimpe={...rg(),...o};touch('r','grimpe')};
const mode=q=>rg()['m'+q]||'c',coul=q=>rg()['k'+q]||{},ix=(q,k)=>SC[q].indexOf(k);
const cot=(o,q,k)=>k[0]==='x'?null:k[0]==='~'?o?.c?.[q+k]??coul(q)[k.slice(1)]??null:k;
const enc=()=>Object.entries(N.g).filter(([,o])=>!o.f).sort((a,b)=>b[1].d-a[1].d)[0]?.[0]||null;
let L0=[],sig=null;
const poids=(q,k,i,ref)=>k[0]==='x'?NC[k][1]:i<0||ref<0?0:i<ref?PAS**(ref-i):PLUS**(i-ref);
/* toutes les séances, avec leurs totaux. Le niveau se lit dans les séances d'avant : corriger l'une recalcule les suivantes */
const tout=()=>{const s=Object.entries(N.g).map(([id,o])=>id+(o.u||0)).join()+'/'+(rg().u||0);if(s===sig)return L0;sig=s;
  L0=Object.entries(N.g).map(([id,o])=>({id,o,d:o.d})).sort((a,b)=>a.d-b.d);
  for(const s of L0)for(const[q]of DI){const P=s.o.p.filter(p=>p[0]===q);if(P.length)s[q]={P:P.map(p=>[p[1],ix(q,cot(s.o,q,p[1])),p[2]]),n:P.length,r:P.filter(p=>p[2]).length,b:Math.max(-1,...P.filter(p=>p[2]).map(p=>ix(q,cot(s.o,q,p[1]))))}}
  for(const s of L0)for(const[q]of DI){const z=s[q];if(!z)continue;z.nv=niv0(q,s.d,s.id);const ref=z.nv>=0?z.nv:z.b>=0?z.b:Math.max(-1,...z.P.map(p=>p[1]));z.ref=ref;
    z.pt=z.P.reduce((a,[k,i,ok])=>a+100*poids(q,k,i,ref)*(ok?1:RATE),0);z.m=q==='v'?z.r*(s.o.h||0):0}
  return L0};
/* niveau : meilleure réussite cotée des 3 mois d'avant t, celle donnée dans les réglages comprise ; à défaut, la plus récente connue */
const niv0=(q,t,sauf)=>{const dc=rg()['n'+q],i0=dc?.[0]?ix(q,dc[0]):-1;let m=i0>=0&&dc[1]>=t-J90?i0:-1,der=-1;
  for(const s of L0){if(s.d>t||s.id===sauf||!(s[q]?.b>=0))continue;der=s[q].b;if(s.d>=t-J90)m=Math.max(m,s[q].b)}
  return m>=0?m:der>=0?der:i0};
const niv=(q,t=Date.now(),sauf)=>{tout();return niv0(q,t,sauf)},de=id=>tout().find(s=>s.id===id);
const min=o=>Math.max(1,R(((o.f||Date.now())-o.d)/MIN)),charge=o=>o.f&&o.e?o.e*min(o):0;
const hm=m=>m<60?m+'\u00a0min':Math.floor(m/60)+'\u00a0h'+(m%60?'\u00a0'+String(m%60).padStart(2,'0'):'');
const nP=o=>pl(o.p.length,'passage'),pp=v=>fk(R(v));
const maj1=x=>x.replace(/^./,c=>c.toUpperCase());
const EF=['','Très facile','Facile','Modéré','Assez dur','Dur','Dur','Très dur','Très dur','Presque maximal','Maximal'];
const lundi=k=>av(k,-((dt(k).getDay()+6)%7));

/* ---------- Pendant la séance ---------- */
const past=c=>`<i class="esc" style="background:${CO[c][1]}" aria-hidden="true"></i>`;
/* nom d'une ligne : 6B, Jaune, Dur */
const nom=k=>k[0]==='x'?NC[k][0]:k[0]==='~'?CO[k.slice(1)]?.[0]||k.slice(1):k,nomL=k=>k[0]==='x'?'Non coté, '+NC[k][0].toLowerCase():nom(k);
const cpt=(o,q,k,ok)=>o.p.filter(p=>p[0]===q&&p[1]===k&&!!p[2]===!!ok).length;
const lignes=(o,q,ref)=>{const S=SC[q],mo=mode(q),pris=[...new Set(o.p.filter(p=>p[0]===q).map(p=>p[1]))];
  if(mo==='c'){const c=ref>=0?ref:ix(q,q==='b'?'5+':'5c'),a=V.ea?0:Math.max(0,Math.min(S.length-7,c-4)),b=V.ea?S.length-1:a+6;return S.map((k,i)=>[k,i]).filter(([k,i])=>i>=a&&i<=b||pris.includes(k)).map(e=>e[0]).concat(pris.filter(k=>k[0]==='~')).sort((x,y)=>ix(q,cot(o,q,y))-ix(q,cot(o,q,x)))}
  return[...new Set([...(mo==='k'?Object.entries(coul(q)).filter(([c,v])=>CO[c]&&v).map(([c])=>'~'+c):[]),...pris.filter(k=>k[0]!=='x')])].sort((x,y)=>ix(q,cot(o,q,y))-ix(q,cot(o,q,x)))};
const ligne=(o,q,k,ref)=>{const a=cpt(o,q,k,1),b=cpt(o,q,k,0),c=k[0]==='~',n=c?cot(o,q,k):null,moi=!!k&&k[0]!=='x'&&ref>=0&&ix(q,cot(o,q,k))===ref,bt=(ok,v,i)=>`<button class="esb${ok?'':' k'}${v?' on':''}" data-a="esP" data-x="${k}" data-y="${ok}" aria-label="${nomL(k)}, ${ok?'réussi':'essai'}${v?' : '+v:''}">${ic(i)}<span>${v||''}</span></button>`;
  return`<div class="esl1"><button class="esn" data-a="esL" data-x="${k}" aria-label="${nomL(k)}${moi?', ton niveau':''} : corriger">${c?past(k.slice(1)):''}<span><b>${nom(k)}</b>${moi?`<small>${c?'~'+n+', ':''}ton niveau</small>`:c&&n?`<small class="m">~${n}</small>`:''}</span></button>${bt(1,a,I.ok)}${bt(0,b,I.x)}</div>`};
function saisie(o){
  const q=V.eq,ref=niv(q,o.d,V.es),mo=mode(q),L=lignes(o,q,ref),z=de(V.es)?.[q],der=o.p.at(-1);
  return`<div class="es">${seg('esQ',q,DI,'Bloc ou voie')}
  <section class="tile est"><div class="esl1 t" aria-hidden="true"><span>${L.length?L[0][0]==='~'?'Couleur':'Cotation':'Difficulté ressentie'}</span><span>Réussi</span><span>Essai</span></div>${L.map(k=>ligne(o,q,k,ref)).join('')}
  ${L.length?'<h2 class="esh">Non coté</h2>':''}${Object.keys(NC).map(k=>ligne(o,q,k,ref)).join('')}</section>
  ${mo==='c'?`<button class="ps" data-a="esA">${V.ea?'Voir moins de cotations':'Voir toutes les cotations'}</button>`:mo==='k'&&!L.length?'<button class="ps" data-a="esReg">Choisir les couleurs de ta salle</button>':''}
  ${q==='v'?`<div class="gr0"><button class="li" data-a="esH"><span><b>Hauteur du mur</b></span><span class="mut">${o.h?f(o.h)+' m'+(z?.m?' · '+f(z.m)+' m grimpés':''):'À noter'}</span>${ic(I.chev)}</button></div>`:''}
  ${o.f?'<button class="b trg" data-a="esM" data-x="0">OK</button>':''}</div>
  ${der?`<div class="esu gl"><span>Dernier : <b>${nom(der[1])}${der[1][0]==='x'?', non coté':''}</b>, ${der[2]?'réussi':'essai'}${der[0]!==q?der[0]==='b'?' en bloc':' en voie':''}</span><button class="g" data-a="esU">Annuler</button></div>`:''}`}

/* ---------- Fin de séance, et séance rouverte depuis le journal ---------- */
/* passages par cotation, du plus dur au plus facile, les non cotés à la fin */
const repart=(q,Z)=>{const m=new Map();for(const s of Z)for(const[k,i,ok]of s[q]?.P||[]){const e=m.get(k)||{k,i,r:0,e:0};ok?e.r++:e.e++;e.i=i;m.set(k,e)}
  const L=[...m.values()].sort((a,b)=>(a.k[0]==='x')-(b.k[0]==='x')||b.i-a.i||(b.k>a.k?1:-1)),mx=Math.max(1,...L.map(e=>e.r+e.e)),w=v=>(v/mx*100).toFixed(2)+'%';let nc=0;
  return L.length?`<p class="lg esg"><span><i class="d"></i>Réussi</span><span><i class="n"></i>Essai</span></p>${L.map(e=>{const t=e.k[0]==='x'&&!nc++&&L.length>1&&L[0].k[0]!=='x'?'<p class="esh">Non coté</p>':'';return`${t}<div class="esr" role="img" aria-label="${nomL(e.k)} : ${pl(e.r,'réussi')}, ${pl(e.e,'essai')}"><span>${e.k[0]==='~'?past(e.k.slice(1)):''}${nom(e.k)}</span><div class="bar">${e.r?`<i class="d" style="width:${w(e.r)}"></i>`:''}${e.e?`<i class="n" style="width:${w(e.e)}"></i>`:''}</div><b>${e.r+e.e}</b></div>`}).join('')}`:''};
/* écart avec la moyenne des séances des 3 mois d'avant */
const ecart=(s,q)=>{const P=tout().filter(x=>x!==s&&x.o.f&&x[q]&&x.d<s.d&&x.d>=s.d-J90);if(P.length<2||!s[q].pt)return'';const m=P.reduce((a,x)=>a+x[q].pt,0)/P.length;if(!m)return'';const p=R((s[q].pt/m-1)*100);
  return`<p class="trd${p>0?' up':''}">${p?`<span aria-hidden="true">${p>0?'▲':'▼'} </span>${p>0?'+':'−'}${Math.abs(p)} % par rapport à ta moyenne`:'Comme ta moyenne'}</p>`};
const record=(s,q)=>s[q].nv>=0&&s[q].b>s[q].nv?`<p class="trd up"><span aria-hidden="true">★ </span>Nouveau niveau : ${SC[q][s[q].b]}</p>`:'';
function bilan(o){
  const s=de(V.es),D=DI.filter(([q])=>s[q]),viv=!o.f,fin=o.f||V.eb,mn=Math.max(1,R((fin-o.d)/MIN)),un=D.length===1&&D[0][0],r=D.reduce((a,[q])=>a+s[q].r,0),n=o.p.length;
  const st=[[r,r>1?'réussis':'réussi'],[n-r,n-r>1?'essais':'essai'],un?[pp(s[un].pt),'points']:[n,'passages'],...(un==='v'&&s.v.m?[[f(s.v.m)+' m','grimpés']]:[])];
  return`<div class="es">${n?`<section class="ex trc fin">${viv?`<span class="trk${V.an?' an':''}" aria-hidden="true">${ic(I.ok)}</span><h2 tabindex="-1">Séance terminée</h2>`:''}<div class="trn">${st.map(([v,l])=>`<span><b>${v}</b><small>${l}</small></span>`).join('')}</div>${un?ecart(s,un)+record(s,un):''}</section>`:'<p class="mut esv0">Aucun passage noté.</p>'}
  ${D.map(([q,t])=>`<section class="pg"><h2>${un?'Par cotation':t}</h2>${un?'':`<p class="esm">${pp(s[q].pt)} points${s[q].m?' · '+f(s[q].m)+' m grimpés':''}</p>${ecart(s,q)}${record(s,q)}`}${repart(q,[s])}</section>`).join('')}
  <section class="pg"><h2>Effort de la séance</h2><div class="ese" role="group" aria-label="Effort de 1 à 10">${[1,2,3,4,5,6,7,8,9,10].map(v=>`<button data-a="esE" data-x="${v}" aria-pressed="${o.e===v}" aria-label="${v}, ${EF[v].toLowerCase()}">${v}</button>`).join('')}</div><p class="mut sm esq">${o.e?`${EF[o.e]}. Charge : ${o.e} × ${mn} min = <b>${pp(o.e*mn)}</b>`:'1 très facile, 10 maximal. Pense à la séance entière.'}</p>
  <div class="stp"><span>Durée</span><div><button class="rd" data-a="esD" data-x="-5" aria-label="5 minutes de moins"${mn<=5?' disabled':''}>${ic(I.moins)}</button><output>${hm(mn)}</output><button class="rd" data-a="esD" data-x="5" aria-label="5 minutes de plus">${ic(I.plus)}</button></div></div>
  ${viv?'':`<label class="esdb"><span>Début</span><input class="fld" type="datetime-local" id="esd0" value="${loc(o.d)}" max="${loc(Date.now())}"></label>`}</section>
  ${viv?'<button class="b trg" data-a="esOk">Enregistrer la séance</button><div class="trs"><button class="ps" data-a="esRe">Continuer la séance</button></div>':'<div class="gr0 esz"><button class="li" data-a="esM" data-x="1"><span><b>Corriger les passages</b></span>'+ic(I.chev)+'</button><button class="li dg" data-a="esX"><span><b>Supprimer la séance</b></span></button></div>'}</div>`}
const loc=d=>new Date(d-new Date(d).getTimezoneOffset()*6e4).toISOString().slice(0,16);
const page=()=>{const o=N.g[V.es];if(!o)return'<div class="vide"><p>Cette séance n’existe plus.</p><button class="b" data-a="esB">Retour</button></div>';V.eq??=o.p.at(-1)?.[0]||derQ();return(o.f?!V.em:V.eb)?bilan(o):saisie(o)};
const derQ=()=>tout().filter(s=>s.o.p.length).at(-1)?.o.p.at(-1)[0]||'b';
const sous=o=>o.f?maj1(dfr(o.d,{weekday:'long',day:'numeric',month:'long'})):[hm(min(o)),o.p.length&&nP(o)].filter(Boolean).join(' · ');
const bar=()=>{const o=N.g[V.es];return`<div><button class="i bk" data-a="esB" aria-label="${o?.f?'Retour au journal':'Retour aux séances'}">${ic(I.back)}</button><div class="tt"><h1 tabindex="-1">Escalade</h1><small id="estt">${o?sous(o):''}</small></div>${o&&!o.f?`<button class="i" data-a="esMenu" aria-label="Options : séance d’escalade">${ic(I.dots)}</button>${V.eb?'':'<button class="g" data-a="esT">Terminer</button>'}`:''}</div>`};
setInterval(()=>{const e=$("#estt"),o=N.g[V.es];if(e&&V.v==='grimpe'&&o&&!o.f&&!document.hidden)e.textContent=sous(o)},15000);
/* séance en cours, sur l'accueil */
const live=()=>{const id=enc();if(!id)return'';const o=N.g[id];return`<button class="live" data-a="esO" data-x="${id}"><b>Escalade</b> en cours${day(o.d)===day(Date.now())?'':' depuis le '+dfr(o.d)}</button>`};

/* ---------- Suivi, dans le journal ---------- */
const faites=()=>tout().filter(s=>s.o.f&&s.o.p.length);
const qs=()=>DI.filter(([q])=>faites().some(s=>s[q])),disc=()=>{const Q=qs();return Q.some(e=>e[0]===V.eg.q)?V.eg.q:Q.some(e=>e[0]===derQ())?derQ():Q[0]?.[0]||'b'};
const ME={p:['Points',(s,q)=>s[q]?.pt||0,'point'],n:['Passages',(s,q)=>s[q]?.n||0,'passage'],m:['Mètres',(s,q)=>s[q]?.m||0,'m'],c:['Charge',s=>charge(s.o),'de charge']};
const uTx=(m,v)=>m==='m'?f(R(v))+' m':m==='c'?pp(v)+' de charge':pp(v)+' '+ME[m][2]+(R(v)>=2?'s':'');
const sem=()=>{const k=lundi(auj());return faites().filter(s=>kd(s.d)>=k)};
const carte=s=>{const o=s.o,D=DI.filter(([q])=>s[q]);return`<button class="li" data-a="esO" data-x="${s.id}"><span><b>${maj1(nJ(kd(s.d))||dfr(s.d,{weekday:'long',day:'numeric',month:'long'}))}</b><span class="sm mut">${D.map(([q,t])=>`${t} : ${pl(s[q].r,'réussi')}${s[q].n-s[q].r?', '+pl(s[q].n-s[q].r,'essai'):''}`).join('<br>')}<br>${hm(min(o))}${o.e?' · effort '+o.e+' sur 10':''}</span></span><span class="esk">${D.map(([q])=>`<b>${pp(s[q].pt)}</b><small>${D.length<2?'points':q==='b'?'pts bloc':'pts voie'}</small>`).join('')}</span>${ic(I.chev)}</button>`};
function suivi(){
  const F=faites(),q=disc(),W=sem(),w=W.filter(s=>s[q]),v=enc(),Q=qs(),M=['p','n',...(q==='v'&&F.some(s=>s.v?.m)?['m']:[]),...(F.some(s=>charge(s.o))?['c']:[])];if(!M.includes(V.eg.m))V.eg.m='p';
  const go1=`<button class="b" data-a="${v?'esO':'esNew'}"${v?` data-x="${v}"`:''}>${v?'Reprendre la séance':'Commencer une séance'}</button>`,pied=`<div class="gr0 teb"><button class="li" data-a="esAide"><span><b>Comment c’est calculé</b></span>${ic(I.chev)}</button><button class="li" data-a="esPasse"><span><b>Noter une séance passée</b></span>${ic(I.chev)}</button><button class="li" data-a="esReg"><span><b>Réglages d’escalade</b></span>${ic(I.chev)}</button>${F.length?`<button class="li" data-a="esCsv"><span><b>Exporter en CSV</b></span>${ic(I.chev)}</button>`:''}</div>`;
  if(!F.length)return`<div class="es0"><section class="tile teh"><h2>Suis tes séances d’escalade</h2><p class="mut">Note tes blocs et tes voies, réussis ou essayés. Le carnet calcule ton volume et ton niveau.</p>${go1}</section>${pied}</div>`;
  const p=w.reduce((a,s)=>a+s[q].pt,0),mn=w.reduce((a,s)=>a+min(s.o),0),n=w.reduce((a,s)=>a+s[q].n,0),t90=F.filter(s=>s.d>=Date.now()-J90&&s[q]),L=[...F].reverse().slice(0,V.eg.n),nv=Q.map(([d,t])=>[niv(d),d,t]).filter(e=>e[0]>=0);let m0='';
  return`<div class="nu"><div class="nu2 te2"><div>${Q.length>1?`<div class="esd">${seg('esG',q,Q,'Bloc ou voie')}</div>`:''}<section class="tile teh"><small>Cette semaine${Q.length>1?q==='b'?', en bloc':', en voie':''}</small><b class="big">${pp(p)}</b><small>${R(p)>=2?'points':'point'}</small><p class="mut sm esq">${w.length?[pl(w.length,'séance'),pl(n,'passage'),hm(mn)].join(' · '):'Pas encore de séance'}</p>${go1}</section>
  ${nv.length?`<section class="pg"><h2>Ton niveau</h2><div class="esnv">${nv.map(([i,d])=>`<span><b>${SC[d][i]}</b><small>en ${d==='b'?'bloc':'voie'}</small></span>`).join('')}</div><p class="mut sm">Meilleure réussite cotée des 3 derniers mois</p></section>`:''}</div>
  <div class="esx"><section class="pg"><div class="pgh"><h2>Volume par semaine</h2></div><div class="pd">${seg('esMe',V.eg.m,M.map(m=>[m,ME[m][0]]),'Mesure')}</div><p class="cr" id="escr"></p><svg class="cv" id="esv" role="img" tabindex="0"></svg></section>
  ${t90.length?`<section class="pg"><h2>Par cotation</h2><p class="mut sm esm">3 derniers mois</p>${repart(q,t90)}</section>`:''}</div>
  <div>${L.map(s=>{const m=maj1(dfr(s.d,{month:'long',year:'numeric'})),x=m!==m0?`${m0?'</div>':''}<h2 class="mo">${m}</h2><div class="gr0">`:'';m0=m;return x+carte(s)}).join('')}</div>${F.length>L.length?'<button class="add" style="margin-top:13px" data-a="esPlus">Séances plus anciennes</button>':''}${pied}</div></div></div>`}
/* barres : une par semaine, la semaine choisie en bleu franc */
let C=null;
function draw(){
  const v=$('#esv');if(!v||V.v!=='journal'||V.jo!=='e')return;const q=disc(),m=V.eg.m,bx=v.getBoundingClientRect(),W=Math.max(240,bx.width||340),H=bx.height||240,k1=lundi(auj()),F=faites(),nb=Math.min(W>560?20:12,Math.max(6,F.length?R((+midi(dt(k1))-+midi(dt(lundi(kd(F[0].d)))))/6048e5)+1:6));
  const S=Array.from({length:nb},(_,i)=>av(k1,-7*(nb-1-i))),pts=S.map(k=>{const e=av(k,6),L=F.filter(s=>kd(s.d)>=k&&kd(s.d)<=e&&(m==='c'||s[q]));return{k,n:L.length,y:L.reduce((a,s)=>a+ME[m][1](s,q),0)}}),key=q+m+nb+k1;if(C?.key!==key)C={key,i:null};
  if(C.i==null)C.i=nb-1;const mx=Math.max(1,...pts.map(p=>p.y)),u=10**Math.floor(Math.log10(mx/2.5)),sp=Math.max(m==='n'?1:0,[1,2,5,10].map(z=>z*u).find(z=>mx/z<=3.5)||mx),b=Math.max(mx*1.05,sp),lg=Math.max(...[0,1,2,3].map(z=>pp(z*sp<=b?z*sp:0).length)),Lx=lg*8+13,TT=8,BB=26,X=i=>Lx+(i+.5)*(W-Lx)/nb,Y=y=>TT+(b-y)/b*(H-TT-BB),n1=x=>x.toFixed(1),bw=Math.min(34,(W-Lx)/nb-5);
  let g='';for(let y=0;y<=b;y+=sp)g+=`<line x1="${Lx}" x2="${W}" y1="${n1(Y(y))}" y2="${n1(Y(y))}" stroke="var(--line)"/><text x="${Lx-8}" y="${n1(Y(y)+4)}" text-anchor="end">${pp(y)}</text>`;
  const T=nb>12?4:nb>8?3:2;pts.forEach((p,i)=>{const x=X(i)-bw/2,y=Y(p.y),ht=Y(0)-y,r=Math.min(5,ht,bw/2);if(p.y>0)g+=`<path class="${i===C.i?'eb1':'eb0'}" d="M${n1(x)} ${n1(Y(0))}V${n1(y+r)}q0 ${n1(-r)} ${n1(r)} ${n1(-r)}h${n1(bw-2*r)}q${n1(r)} 0 ${n1(r)} ${n1(r)}V${n1(Y(0))}z"/>`;
    if((nb-1-i)%T===0)g+=`<text x="${n1(Math.min(X(i),W-17))}" y="${H-5}" text-anchor="middle">${+p.k.slice(6)}/${+p.k.slice(4,6)}</text>`});
  C.pts=pts;C.x=pts.map((_,i)=>X(i));const p=pts[C.i];v.setAttribute('viewBox',`0 0 ${W} ${H}`);v.innerHTML=g;
  $('#escr').innerHTML=`<b>${uTx(m,p.y)}</b><br><span class="mut sm">${C.i===nb-1?'Cette semaine':'Semaine du '+dTx(p.k,{day:'numeric',month:'long'})}, ${p.n?pl(p.n,'séance'):'aucune séance'}${m==='c'&&qs().length>1?', bloc et voie':''}</span>`;
  v.setAttribute('aria-label',`${ME[m][0]} par semaine, sur ${nb} semaines. Flèches gauche et droite pour parcourir.`)}
/* page Volume : rappel, sans l'ajouter aux séries */
const rappel=()=>{const k=av(auj(),-6),n=faites().filter(s=>kd(s.d)>=k).length;return n?`<br><span class="sm">+ ${n} séance${n>1?'s':''} d’escalade, non comptée${n>1?'s':''}</span>`:''};

/* ---------- Réglages ---------- */
const opt=(q,v,vide)=>`<option value="">${vide}</option>`+[...SC[q]].reverse().map(k=>`<option${k===v?' selected':''}>${k}</option>`).join('');
const demNiv=q=>{if(rg()['n'+q]||niv(q)>=0||mode(q)==='0')return;const d=q==='b';
  dlg(2,d?'Ton niveau en bloc':'Ton niveau en voie',`<label class="fl" style="margin-top:0"><span>Meilleure réussite de ces 3 derniers mois</span><select class="fld" id="esn0">${opt(q,d?'6A':'6a','Je ne sais pas')}</select></label>${d?'':`<label class="fl"><span>Hauteur du mur, en mètres</span><input class="fld" id="esh0" inputmode="decimal" autocomplete="off" placeholder="12" value="${f(rg().h)}" aria-describedby="eshe"></label><p class="er" id="eshe" style="margin-top:5px"></p>`}<p class="mut sm" style="margin:13px 0">Les points se comptent par rapport à ce niveau. Il suivra ensuite tes réussites.</p><button class="mn lnk" data-a="esReg"><span>Ma salle utilise des couleurs, ou n’indique rien</span>${ic(I.chev)}</button>`,`<button class="b" data-a="esNiv" data-x="${q}">OK</button>`)};
const haut=t=>{const v=/^\d{1,2}([.,]\d)?$/.test(t)?+t.replace(',','.'):NaN;return v>=2&&v<=60?v:NaN};
const regl=()=>dlg(2,'Réglages d’escalade',DI.map(([q,t])=>{const m=mode(q),dc=rg()['n'+q];return`<h3>${t}</h3><label class="co"><span>${q==='b'?'Blocs affichés':'Voies affichées'} par</span><select data-es="m${q}">${[['c','Cotation'],['k','Couleur'],['0','Difficulté ressentie']].map(([k,n])=>`<option value="${k}"${m===k?' selected':''}>${n}</option>`).join('')}</select></label>
  ${m==='k'?`<p class="mut sm" style="padding:8px 0">Donne la cotation approximative de chaque couleur de ta salle.</p>${Object.entries(CO).map(([c,[n]])=>`<label class="co"><span class="esnk">${past(c)}${n}</span><select data-es="k${q}" data-c="${c}">${opt(q,coul(q)[c],'Pas dans ma salle')}</select></label>`).join('')}`:''}
  <label class="co"><span>Niveau de départ</span><select data-es="n${q}">${opt(q,dc?.[0],'Je ne sais pas')}</select></label>${q==='v'?`<label class="co"><span>Hauteur du mur</span><span class="gr"><input class="fld" data-es="h" inputmode="decimal" autocomplete="off" value="${f(rg().h)}" aria-label="Hauteur du mur en mètres"><span>m</span></span></label>`:''}`}).join('')+'<p class="mut sm" style="padding-top:13px">Le niveau de départ compte 3 mois, puis seules tes réussites comptent. Les lignes « Non coté » sont toujours là.</p>','<button class="b" data-a="ferme" data-x="2">OK</button>');

/* ---------- Actions ---------- */
const O=()=>N.g[V.es],sauve=()=>{touch('g',V.es);render()};
const ouvre=(id,q=null)=>{Object.assign(V,{es:id,eq:q,ea:0,eb:null,em:0});go('grimpe',null)};
const ajoute=(o,q,k,ok,t)=>{o.p.push([q,k,ok?1:0,t]);if(k[0]==='~')(o.c??={})[q+k]=coul(q)[k.slice(1)]??o.c?.[q+k]??null};
const retire=(o,q,k,ok)=>{const i=o.p.findLastIndex(p=>p[0]===q&&p[1]===k&&!!p[2]===!!ok);if(i<0)return false;o.p.splice(i,1);return true};
const sec=o=>o.f?0:Math.max(0,R((Date.now()-o.d)/1000));
const ligDlg=k=>{const o=O(),q=V.eq,st=(ok,n)=>`<div class="stp"><span>${n}</span><div><button class="rd" data-a="esS" data-x="${k}" data-y="${ok}-" aria-label="${n} : un de moins"${cpt(o,q,k,ok)?'':' disabled'}>${ic(I.moins)}</button><output>${cpt(o,q,k,ok)}</output><button class="rd" data-a="esS" data-x="${k}" data-y="${ok}+" aria-label="${n} : un de plus">${ic(I.plus)}</button></div></div>`;
  dlg(2,nomL(k),st(1,'Réussis')+st(0,'Essais')+(k[0]==='x'?`<label class="co"><span>Cotation apprise depuis</span><select id="escot">${opt(q,'','Choisir')}</select></label><p class="er" id="esce"></p><button class="mn lnk" data-a="esV" data-x="${k}" data-y="1"${cpt(o,q,k,1)?'':' disabled'}><span>Déplacer un réussi vers cette cotation</span></button><button class="mn lnk" data-a="esV" data-x="${k}" data-y="0"${cpt(o,q,k,0)?'':' disabled'}><span>Déplacer un essai vers cette cotation</span></button>`:''),'<button class="b" data-a="ferme" data-x="2">OK</button>')};
const suppr=()=>{const id=V.es,o=O();if(!o)return;const fini=o.f;delete N.g[id];touch('g',id);if($('#d2').open)shut(2);V.eb=null;if(fini){V.jo='e';go('journal',null)}else go('seances',null);undo(fini?'Séance supprimée.':'Séance abandonnée.',()=>{N.g[id]=o;touch('g',id);render()})};
Object.assign(A,{
  esNew:()=>{const v=enc();if(v)return ouvre(v);const id=uid(),q=derQ();N.g[id]={d:Date.now(),f:null,p:[],h:rg().h||null,e:null};touch('g',id);ouvre(id,q);demNiv(q)},
  /* séance déjà faite : 1 h 30 par défaut, tout se corrige ensuite */
  esPasse:()=>{const id=uid(),q=derQ(),n=Date.now();N.g[id]={d:n-90*MIN,f:n,p:[],h:rg().h||null,e:null};touch('g',id);ouvre(id,q);V.em=1;render();demNiv(q)},
  esO:id=>ouvre(id),esB:()=>{const o=O();if(o?.f&&V.em){V.em=0;return render()}if(o?.f&&!o.p.length)return suppr();if(o&&!o.f){V.eb=null;return go('seances',null)}V.jo='e';go('journal',null)},
  esQ:q=>{V.eq=q;V.ea=0;render();demNiv(q)},esA:()=>{V.ea=V.ea?0:1;render()},
  esP:(k,y)=>{const o=O(),q=V.eq,ok=y==='1';ajoute(o,q,k,ok,sec(o));sauve();say(`${nomL(k)}, ${ok?'réussi':'essai'} : ${cpt(o,q,k,ok)}`)},
  esU:()=>{const o=O(),p=o.p.pop();if(!p)return;V.eq=p[0];sauve();say(`Annulé : ${nomL(p[1])}, ${p[2]?'réussi':'essai'}`)},
  esL:k=>ligDlg(k),
  esS:(k,y)=>{const o=O();y[1]==='+'?ajoute(o,V.eq,k,y[0]==='1',sec(o)):retire(o,V.eq,k,y[0]==='1');sauve();const a=`#d2 [data-a=esS][data-y="${y}"]`;ligDlg(k);const b=$(a);(b?.disabled?$('#d2 .df .b'):b)?.focus({preventScroll:true});say(String(cpt(o,V.eq,k,y[0]==='1')))},
  esV:(k,y)=>{const c=$('#escot').value,o=O(),q=V.eq;if(!c)return bad('#esce','Choisis d’abord la cotation.','#escot');const i=o.p.findLastIndex(p=>p[0]===q&&p[1]===k&&!!p[2]===(y==='1'));if(i<0)return;o.p[i][1]=c;sauve();shut(2);toast(`Un passage déplacé en ${c}.`)},
  esT:()=>{const o=O();if(!o.p.length)return menu('Aucun passage noté',[['Continuer la séance',()=>{},0,1],['Abandonner la séance',suppr,1]]);
    /* séance oubliée : elle finit au dernier passage */
    const d=o.d+(o.p.at(-1)[3]||0)*1000,n=Date.now();V.eb=n-d>2*36e5?Math.max(d,o.d+MIN):n;V.an=1;render();V.an=0;scrollTo(0,0);$('.trc h2')?.focus({preventScroll:true})},
  esRe:()=>{V.eb=null;render();scrollTo(0,0)},
  esE:v=>{const o=O();o.e=o.e===+v?null:+v;sauve()},
  esD:d=>{const o=O(),m=x=>Math.max(o.d+5*MIN,Math.min(o.d+12*60*MIN,x+ +d*MIN));if(o.f){o.f=m(o.f);sauve()}else{V.eb=m(V.eb);render()}},
  esOk:()=>{const o=O(),s=de(V.es),nv=DI.filter(([q])=>s[q]?.nv>=0&&s[q].b>s[q].nv).map(([q])=>SC[q][s[q].b]);o.f=Math.max(V.eb||Date.now(),o.d+MIN);touch('g',V.es);V.eb=null;C=null;V.jo='e';go('journal',null);toast(nv.length?`Séance enregistrée. Nouveau niveau : ${nv.join(' et ')} !`:'Séance enregistrée.')},
  esM:x=>{V.em=+x;V.ea=0;render();scrollTo(0,0)},esX:()=>suppr(),
  esMenu:()=>menu('Séance d’escalade',[['Réglages d’escalade',()=>regl(),0,0,1],['Comment c’est calculé',()=>A.esAide(),0,0,1],['Abandonner la séance',suppr,1]]),
  esH:()=>dlg(2,'Hauteur du mur',`<label class="fl" style="margin-top:0"><span>En mètres</span><input class="fld" id="esh0" inputmode="decimal" autocomplete="off" value="${f(O().h)}" aria-describedby="eshe"></label><p class="er" id="eshe" style="margin-top:5px"></p>`,'<button class="b" data-a="esHok">Enregistrer</button>'),
  esHok:()=>{const v=haut($('#esh0').value.trim()),o=O();if(!v)return bad('#eshe','Note une hauteur entre 2 et 60 m.','#esh0');o.h=v;if(!o.f)setRg({h:v});shut(2);sauve()},
  esNiv:q=>{const n=$('#esn0').value||null,e=$('#esh0'),t=e?.value.trim(),v=t?haut(t):null;if(Number.isNaN(v))return bad('#eshe','Note une hauteur entre 2 et 60 m.','#esh0');setRg({['n'+q]:[n,Date.now()],...(v?{h:v}:{})});if(v&&O()){O().h=v;touch('g',V.es)}shut(2);render()},
  esReg:()=>regl(),
  esG:q=>{V.eg.q=q;C=null;render()},esMe:m=>{V.eg.m=m;C=null;render()},esPlus:()=>{V.eg.n+=30;render()},
  esAide:()=>dlg(2,'Comment c’est calculé',`<h3 style="margin-top:0">Points</h3><ul class="teu"><li><b>100 points</b> pour un passage réussi à ton niveau, c’est-à-dire ta meilleure réussite cotée des 3 mois d’avant.</li><li><b>15 % de moins</b> pour chaque demi-cotation en dessous, <b>15 % de plus</b> au-dessus.</li><li><b>Un essai raté</b> vaut 80 % d’une réussite.</li><li><b>Non coté :</b> 100 points pour « Dur », ${R(PAS**2*100)} pour « Moyen », ${R(PAS**4*100)} pour « Facile ». Il ne change pas ton niveau.</li></ul><p class="mut sm">Ils servent à comparer tes séances entre elles. Les 100 points, les 3 mois et les 80 % viennent de l’application KAYA. Les 15 % et le barème « Non coté » sont un choix du carnet, pas des chiffres scientifiques.</p>
  <h3>Charge</h3><p>Effort de la séance sur 10 × durée en minutes. C’est la mesure la plus étudiée, dans plusieurs sports.</p><h3>Mètres</h3><p>Voies réussies × hauteur du mur.</p><h3>Volume musculaire</h3><p>L’escalade n’y est pas ajoutée : rien ne permet de convertir un bloc en séries.</p><a class="mn lnk" href="https://kayaclimb.com/blog/workload" target="_blank" rel="noopener" style="margin-top:13px"><span>Source des points : KAYA</span>${ic(I.chev)}</a><a class="mn lnk" href="https://doi.org/10.3389/fnins.2017.00612" target="_blank" rel="noopener"><span>Source de la charge : Haddad et coll., 2017</span>${ic(I.chev)}</a>`,'<button class="b" data-a="ferme" data-x="2">OK</button>'),
  esCsv:()=>{const F=faites();if(!F.length)return toast('Aucune séance d’escalade.');A.exporter('csv','\ufeff'+[['Date','Heure','Durée (min)','Effort','Charge','Type','Passage','Cotation','Réussis','Essais','Points de la séance','Mètres'],...F.flatMap(s=>DI.filter(([q])=>s[q]).flatMap(([q,t])=>[...new Set(s[q].P.map(p=>p[0]))].map(k=>[day(s.d),loc(s.d).slice(11),min(s.o),s.o.e??'',charge(s.o)||'',t,nomL(k),cot(s.o,q,k)??'',cpt(s.o,q,k,1),cpt(s.o,q,k,0),R(s[q].pt),q==='v'?f(s[q].m):''])))].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n'),'escalade')}
});
document.addEventListener('change',e=>{const t=e.target,k=t.dataset?.es;
  if(t.id==='esd0'){const o=O(),d=+new Date(t.value);if(!o?.f)return;if(!d||d>Date.now()){t.value=loc(o.d);return toast('Choisis une date passée.')}const l=o.f-o.d;o.d=d;o.f=d+l;C=null;return sauve()}
  if(!k)return;
  if(k==='h'){const v=haut(t.value.trim());if(t.value.trim()&&!v){t.value=f(rg().h);return toast('La hauteur va de 2 à 60 m.')}setRg({h:v||null});const o=O();if(o&&!o.f&&V.v==='grimpe'){o.h=v||null;touch('g',V.es)}}
  else if(k[0]==='k')setRg({[k]:{...coul(k[1]),[t.dataset.c]:t.value||undefined}});
  else if(k[0]==='n')setRg({[k]:[t.value||null,Date.now()]});
  else{setRg({[k]:t.value});regl();$(`#d2 [data-es="${k}"]`)?.focus({preventScroll:true})}
  render()});

/* ---------- Style ---------- */
document.body.insertAdjacentHTML('beforeend',`<style>
body.esl #bot{display:none}body[data-v=grimpe] #main{padding-top:13px}body.esl #panes{padding-bottom:110px}.es{max-width:36rem;margin:0 auto}.es>.seg{margin-bottom:13px}.es>.ps{display:block;margin:5px auto 8px}.es>.gr0{margin-top:13px}
.est{padding:5px 13px 8px 21px}.esl1{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,89px) minmax(0,89px);gap:8px;align-items:center;min-height:57px}.esl1+.esl1{border-top:1px solid var(--line)}.esl1.t{min-height:34px;font-size:.88rem;color:var(--mut)}.esl1.t+.esl1{border-top:1px solid var(--line)}.esl1.t>span+span{text-align:center}
.esn{display:flex;align-items:center;gap:8px;text-align:left;min-height:48px;border-radius:8px}.esn b{display:block;font-size:1.375rem;font-weight:600;line-height:1.15;letter-spacing:-.024em;overflow-wrap:anywhere}.esn small{display:block;font-size:.82rem;font-weight:500;line-height:1.2;color:var(--link)}.esn small.m{color:var(--mut);font-weight:400}.esn:hover b{color:var(--link)}
.esb{display:flex;align-items:center;justify-content:center;gap:5px;height:46px;border-radius:99px;background:var(--fill);color:var(--mut);font-weight:600;font-size:1.2rem;font-variant-numeric:tabular-nums;transition:transform .15s,background .15s;user-select:none;-webkit-user-select:none}.esb .ic{width:1.1rem;height:1.1rem;stroke-width:2.2}.esb span:empty{display:none}.esb:hover{background:var(--fil2)}.esb:active{transform:scale(.94);background:var(--line)}.esb.on{background:var(--blue);color:var(--on)}.esb.k.on{background:light-dark(#d7edff,#17466c);color:var(--ink)}
.esh{font-size:.88rem;font-weight:400;color:var(--mut);letter-spacing:0;line-height:1.3;margin:0;padding:13px 0 5px;border-top:1px solid var(--line)}.esc{display:inline-block;width:16px;height:16px;border-radius:50%;border:1px solid var(--edge);flex:none}
.esu{position:fixed;z-index:18;left:50%;transform:translateX(-50%);bottom:calc(13px + env(safe-area-inset-bottom,0px));width:min(calc(100% - 26px),460px);display:flex;align-items:center;justify-content:space-between;gap:13px;padding:8px 8px 8px 21px;border-radius:34px;border:.5px solid var(--hair);box-shadow:0 5px 21px rgb(0 0 0/.13)}.esu b{font-weight:600}.esu span{line-height:1.25}.esu .g{flex:none;min-height:44px}@media(min-width:700px){.esu{bottom:21px}}
.es .ex{margin:0}.es .trc.fin{padding:21px}.es .trc.fin .trn:first-child{margin-top:0}.es .trd{margin-top:13px}.es .pg h2,.esx .pg h2{font-size:1.2rem}.es .pg{padding:21px}.es .pg h2{margin:0 0 8px}.esv0{text-align:center;padding:34px 21px}.esm{margin:3px 0 0 8px}.es .esm{margin:0;font-weight:500}.es .esm+.trd{margin-top:3px}
.esr{display:grid;grid-template-columns:4.6rem minmax(0,1fr) 1.8rem;gap:8px;align-items:center;min-height:34px}.esr span{display:flex;align-items:center;gap:5px;font-weight:500}.esr b{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}.esr .bar{gap:2px;background:none;border-radius:5px}.esr .bar i{border-radius:3px}.esr .bar .d{background:var(--blue)}.esx .esr,.esx .esh{margin-inline:8px}.es .lg{padding:8px 0}.esx .lg{padding:8px}p.esh{margin-top:8px}
.esg i{width:13px;height:13px;border-radius:3px}.esg .d{background:var(--blue)}.esg .n{background:repeating-linear-gradient(135deg,var(--blue) 0 2.5px,light-dark(#d7edff,#17466c) 2.5px 6px)}
.ese{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.ese button{min-height:44px;border-radius:99px;background:var(--fld);font-weight:500;font-size:1.08rem;font-variant-numeric:tabular-nums}.ese button:hover{background:var(--fill)}.ese button[aria-pressed=true]{background:var(--blue);color:var(--on);font-weight:600}.esq{padding:8px 0 13px}.teh .esq{padding:0}.esq b{color:var(--ink);font-weight:600}.es .stp output{width:auto;min-width:5.5rem}.esdb{display:flex;align-items:center;justify-content:space-between;gap:13px;padding:8px 0;border-top:1px solid var(--line)}.pg .esdb .fld{width:auto;min-width:0;margin:0;padding:0 8px;font-weight:500}
.esz .dg{color:var(--red)}.es .trg{margin-top:13px}.es .trs{padding-top:5px}.esd{margin-bottom:13px}.esk{text-align:right;flex:none;font-variant-numeric:tabular-nums}.esk b{font-weight:600!important}.esk small{display:block;font-size:.82rem;color:var(--mut)}.esnv{display:flex;gap:55px;margin:8px 8px 5px}.esnv b{display:block;font-size:2.125rem;font-weight:600;line-height:1.1;letter-spacing:-.03em}.esnv small{font-size:.95rem;color:var(--mut)}.esnv+p{margin-left:8px}.esnk{display:flex;align-items:center;gap:8px}
.eb0{fill:light-dark(#9fd3fb,#1f5078)}.eb1{fill:var(--blue)}.es0{max-width:36rem;margin:0 auto}
@media(max-width:359px){.esl1{gap:5px}.est{padding-inline:13px 8px}}
@container pg (min-width:800px){.te2>.esx{margin-top:0;grid-column:2;grid-row:1/span 2}.esx>.pg:first-child{margin-top:0}}
@media(min-width:900px){.esr,.esx .esh,.esnv{margin-inline:0!important}.esm,.esnv+p{margin-left:0}.esx .lg{padding-inline:0}}
</style>`);
globalThis.ES={page,bar,live,suivi,draw,rappel,enCours:()=>V.v==='grimpe'&&!!O()&&(!O().f||!!V.em),fini:()=>!!O()?.f,cv:()=>[C,draw,'#escr'],outils:{tout,niv,SC}};
if(['journal','grimpe','volume'].includes(V.v)||V.v==='seances'&&!V.ed&&enc())render();
})();
