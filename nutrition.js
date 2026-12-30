/* Suivi alimentaire : la journée, les tendances et les aliments.
   Aliments de base : aliments.json, public, tiré de la table Ciqual (voir outils/aliments.py).
   Tout ce qui est personnel (repas, aliments créés, objectifs) reste sur l'appareil et dans nutrition.json, dans le dépôt privé.
   Aucun objectif n'est écrit ici : sans eux, l'écran montre les quantités et propose de les régler. */
(()=>{
const{$,$$,h,f,fk,uid,flat,cl,pl,et,day,dfr,ic,I,keep,say,midi,V,A,dlg,shut,menu,toast,undo,render,go,api,pull,b64,unb,logs,busyUI,bad,sync,JC,GH,setX}=APP;

/* ---------- Nutriments ---------- */
/* clé : nom, symbole, unité, estimé. L'ordre des 24 premiers est celui de la grille */
const NT={na:['Sodium','Na','mg'],cl:['Chlorure','Cl','mg'],k:['Potassium','K','mg'],ca:['Calcium','Ca','mg'],p:['Phosphore','P','mg'],mg:['Magnésium','Mg','mg'],fe:['Fer','Fe','mg'],zn:['Zinc','Zn','mg'],cu:['Cuivre','Cu','mg'],i:['Iode','I','µg'],se:['Sélénium','Se','µg'],mn:['Manganèse','Mn','mg'],
va:['Vitamine A','A','µg'],b1:['Vitamine B1','B1','mg'],b2:['Vitamine B2','B2','mg'],b3:['Vitamine B3','B3','mg'],b5:['Vitamine B5','B5','mg'],b6:['Vitamine B6','B6','mg'],b9:['Vitamine B9','B9','µg'],b12:['Vitamine B12','B12','µg'],c:['Vitamine C','C','mg'],d:['Vitamine D','D','µg'],e:['Vitamine E','E','mg'],k1:['Vitamine K1','K1','µg'],
eau:['Eau et boissons','','L'],fib:['Fibres','','g'],ala:['Oméga-3 végétal','','g'],epa:['Oméga-3 marins','','mg'],la:['Oméga-6','','g'],
saj:['Sucres ajoutés','','g',1],ox:['Oxalates','','mg',1],phy:['Phytates','','mg',1],caf:['Caféine','','mg',1],alc:['Alcool','','verres'],ph:['Phosphates ajoutés','','aliments'],
kcal:['Énergie','','kcal'],prot:['Protéines','','g'],gluc:['Glucides','','g'],lip:['Lipides','','g'],ags:['Graisses saturées','','g']};
const K=Object.keys(NT),G24=K.slice(0,24),GRP=[['Minéraux',G24.slice(0,12)],['Vitamines',G24.slice(12)],['Eau, fibres et acides gras',['eau','fib','ala','epa','la']],['À limiter',['saj','ox','phy','caf','alc','ph']],['Macros, à titre indicatif',['kcal','prot','gluc','lip','ags']]],MAC=GRP[4][1];
/* le maximum de ces vitamines ne vise qu'une de leurs formes */
const FORM={va:['ret','rétinol'],b9:['b9s','acide folique ajouté']},ALL=[...K,'ret','b9s'];
const EXPL={cl:'Suit le sel quand la table ne donne pas la valeur.',saj:'Estimation, à partir des sucres de la table. Le miel et les sirops comptent.',ox:'Estimation : listes de Wake Forest et de Harvard. Les valeurs varient beaucoup d’une source à l’autre.',phy:'Estimation : milieu des valeurs publiées. Le trempage et le levain en retirent une partie.',caf:'Estimation : valeurs moyennes de l’Autorité européenne de sécurité des aliments.',ph:'Aliments qui contiennent souvent des additifs E338 à E343 ou E450 à E452. L’étiquette fait foi.',alc:'1 verre = 10 g d’alcool.',eau:'Boissons notées comme aliments comprises.'};
const RPS=[['1','Petit-déjeuner'],['2','Déjeuner'],['3','Collation'],['4','Dîner']],rpN=m=>RPS[m-1][1];
const nf=v=>v==null?'–':Math.abs(v)>=100?fk(Math.round(v)):f(Math.abs(v)>=10?Math.round(v*10)/10:v),un=(k,v)=>'verres aliments'.includes(NT[k][2])&&v<2?NT[k][2].slice(0,-1):NT[k][2],qt=(k,v)=>nf(v)+'\u00a0'+un(k,v);
const nmi=k=>{const n=NT[k][0];return n[0].toLowerCase()+n.slice(1)};

/* ---------- Données ---------- */
/* a aliments créés, j repas (jour-repas), b boissons (jour), o objectifs (nutriment), r réglages, t tension (voir tension.js), g grimpe (voir escalade.js) */
const LN='carnet-nutri-1',FN='/contents/nutrition.json',KN='ajbortg';
let N={a:{},j:{},b:{},o:{},r:{},t:{},g:{}},TB={},RU={},D={},ts=0,tp=0,busy=false,why='',late=false,T=new Map(),SR=null;
const nz=v=>v==null||v===''||!isFinite(v)?null:+v,arr=a=>Array.isArray(a)?a:[];
const norm=(k,o)=>k==='a'?{...o,n:String(o.n??''),ps:arr(o.ps).filter(p=>p&&+p[1]>0).map(p=>[String(p[0]),+p[1]]),m:+o.m||0,v:Object.fromEntries(Object.entries(o.v||{}).filter(([q,v])=>ALL.includes(q)&&nz(v)!=null).map(([q,v])=>[q,+v]))}
 :k==='j'?{...o,i:arr(o.i).filter(x=>x&&+x[1]>0).map(x=>[String(x[0]),+x[1],String(x[2]??'')])}:k==='b'?{...o,l:Math.max(0,+o.l||0)}:k==='o'?{...o,min:nz(o.min),max:nz(o.max),mx2:nz(o.mx2)}:k==='t'?{...o,d:+o.d||0,m:arr(o.m).map(x=>arr(x).slice(0,3).map(nz)).filter(x=>x[0]>0&&x[1]>0)}
 :k==='g'?{...o,d:+o.d||0,f:nz(o.f),e:nz(o.e),h:nz(o.h),p:arr(o.p).filter(x=>Array.isArray(x)&&/^[bv]$/.test(x[0])&&/^([3-9][A-Ca-c]?\+?|~[a-z]+|x[123])$/.test(x[1])).map(x=>[x[0],x[1],x[2]?1:0,+x[3]||0])}:{...o};
const okId=(k,id)=>/^[\w-]+$/.test(id)&&(k!=='j'||/^\d{8}-[1-4]$/.test(id))&&(k!=='b'||/^\d{8}$/.test(id))&&(k!=='o'||!!NT[id]);
const put=o=>{for(const k of KN)for(const[id,v]of Object.entries(o?.[k]||{}))if(v&&typeof v==='object'&&okId(k,id))N[k][id]=norm(k,v)};
const fresh=()=>{T=new Map();SR=null};
try{const o=JSON.parse(localStorage.getItem(LN)||'null');if(o){put(o.S);TB=o.TB||{};D=o.D||{}}}catch{}
let plein=false;
const store=()=>{clearTimeout(ts);ts=0;try{localStorage.setItem(LN,JSON.stringify({S:N,TB,D}));plein=false}catch{if(!plein){plein=true;toast('Cet appareil n’a plus de place pour enregistrer.')}}};
const touch=(k,id)=>{const p=k+'/'+id,n=Date.now();if(N[k][id]){N[k][id].u=Math.max(n,(TB[p]||0)+1,(RU[p]||0)+1);delete TB[p]}else TB[p]=Math.max(n,(RU[p]||0)+1);D[p]=1;fresh();if(!ts)ts=setTimeout(store,250);soon();sync()};
/* même règle que le carnet : le plus récent gagne, fiche par fiche */
const mergeIn=o=>{let ch=false;for(const[p,t]of Object.entries(o.X||{}))if(!(TB[p]>=t))TB[p]=t;
  for(const k of KN)for(const[id,v]of Object.entries(o.S?.[k]||{})){const p=k+'/'+id,l=N[k][id],u=v?.u||0;RU[p]=Math.max(RU[p]||0,u);if(!v||typeof v!=='object'||!okId(k,id)||TB[p]&&TB[p]>=u||l&&(l.u||0)>=u)continue;N[k][id]=norm(k,cl(v));delete D[p];ch=true}
  for(const p in TB){const[k,id]=p.split('/'),l=N[k]?.[id];if(!l)continue;if((l.u||0)>TB[p])delete TB[p];else{delete N[k][id];delete D[p];ch=true}}
  if(ch)fresh();return ch};
const ahead=o=>[...KN].some(k=>Object.entries(N[k]).some(([id,v])=>{const r=o.S?.[k]?.[id];return!r||(v.u||0)>(r.u||0)}))||Object.entries(TB).some(([p,t])=>!(o.X?.[p]>=t));
const stamp=p=>{const[k,id]=p.split('/');return N[k][id]?.u??TB[p]},vu=()=>['nutrition','grimpe','volume'].includes(V.v)||V.v==='journal'&&V.jo!=='s'||V.v==='seances'&&!V.ed,show=()=>{if(!vu())return;if(busyUI())late=true;else render()};
async function push(){const g=GH();if(!g||busy)return;busy=true;clearTimeout(tp);let ok=false;why='';
  try{for(let n=0;n<6&&!ok;n++){const{sha,o}=await pull(g,FN);if(g!==GH())break;if(mergeIn(o)){store();show()}
      const M=Object.keys(D).map(p=>[p,stamp(p)]);
      if(ahead(o)){const r=await api(g,FN,{method:'PUT',body:JSON.stringify({message:'Nutrition '+new Date().toLocaleString('fr-FR'),content:b64(JSON.stringify({v:1,S:N,X:TB})),...(sha?{sha}:{})})});
        if(r.s===409||r.s===422){await new Promise(z=>setTimeout(z,250*(n+1)+Math.random()*300));continue}if(!r.ok)throw{s:r.s}}
      for(const[p,u]of M)if(stamp(p)===u)delete D[p];ok=true}
  }catch(e){why=e instanceof SyntaxError?'Fichier illisible':e?.s?'Accès refusé':'Hors ligne'}
  busy=false;if(!ok&&!why)why='Hors ligne';store();sync();if(!ok||Object.keys(D).length)tp=setTimeout(push,ok?3000:30000)}
const soon=()=>{if(!GH())return;clearTimeout(tp);tp=setTimeout(push,4000)};
addEventListener('pagehide',store);document.addEventListener('visibilitychange',()=>{if(document.hidden)store()});
addEventListener('storage',e=>{if(e.key!==LN||!e.newValue)return;try{const o=JSON.parse(e.newValue);if(mergeIn({S:o.S,X:o.TB}))show()}catch{}});

/* ---------- Aliments ---------- */
/* v valeurs pour 100 g (absente = inconnue, jamais 0), ps portions [nom, grammes], m portion proposée, l boisson, ph phosphates ajoutés, a remarque */
let B=null,FM=[],SRC='',raté=false;
const charge=()=>fetch('aliments.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(o=>{SRC=o.src;FM=o.f;B=new Map(o.a.map(([id,n,fa,ps,m,v,x])=>[id,{id,n,f:fa,ps,m,v:Object.fromEntries(o.k.map((k,i)=>[k,v[i]]).filter(e=>e[1]!=null)),...(x?.l?{l:1}:{}),...(x?.p?{ph:1}:{}),...(x?.a?{a:x.a}:{})}]));raté=false}).catch(()=>{raté=true}).finally(()=>{fresh();show()});
const fd=id=>N.a[id]||B?.get(id)||null,pers=id=>!!N.a[id],nom=id=>fd(id)?.n||'Aliment supprimé';
const val=(d,k)=>k==='eau'?d.l?.1:0:k==='ph'?null:k==='alc'?d.v.alc==null?0:d.v.alc/10:k==='cl'?d.v.cl??(d.v.na==null?null:d.v.na*1.54):k==='ret'?d.v.ret??(d.v.va===0?0:null):k==='b9s'?d.v.b9s??0:d.v[k]??null;
const eff=d=>d.ps[d.m]||d.ps[0]||['100 g',100],pTx=(t,g)=>!t||t===nf(g)+' g'?nf(g)+' g':(/^(Petite|Moyenne|Grande)$/.test(t)?'Portion '+t.toLowerCase():t)+', '+nf(g)+' g';

/* ---------- Jours ---------- */
const kd=t=>day(t).replace(/-/g,''),dt=k=>new Date(+k.slice(0,4),+k.slice(4,6)-1,+k.slice(6),12),av=(k,n)=>kd(midi(dt(k),n)),auj=()=>kd(Date.now()),cur=()=>{const t=auj();return V.nu.d&&V.nu.d<t?V.nu.d:t};
const dTx=(k,o={weekday:'long',day:'numeric',month:'long'})=>dfr(dt(k),o),nJ=k=>k===auj()?'Aujourd’hui':k===av(auj(),-1)?'Hier':null;
const rep=(k,m)=>N.j[k+'-'+m],plein3=r=>!!r&&(r.i.length>0||!!r.z),faits=k=>RPS.filter(([m])=>plein3(rep(k,m))),note=k=>faits(k).length>=3;
/* complément de vitamine D : périodes [du, au (exclu), µg], pour que les jours passés gardent leur calcul */
const main=()=>N.r.main||{},vdD=k=>arr(main().vd).filter(p=>k>=p[0]&&(!p[1]||k<p[1])).at(-1)?.[2]||0;
const tot=k=>{if(T.has(k))return T.get(k);const v={},inc={},by={};for(const q of ALL){v[q]=0;by[q]=[]}
  const add=(q,x,n,id)=>{v[q]+=x;if(x>0)by[q].push([n,x,id])};
  for(const[m]of RPS)for(const[id,g]of rep(k,m)?.i||[]){const d=fd(id);for(const q of ALL){if(q==='ph'){if(d?.ph)add(q,1,d.n,id);continue}const x=d&&val(d,q);if(x==null)(inc[q]??=[]).push(d?.n||'Aliment supprimé');else add(q,x*g/100,d.n,id)}}
  if(N.b[k]?.l)add('eau',N.b[k].l,'Eau');const c=vdD(k);if(c&&faits(k).length)add('d',c,'Complément');
  const r={v,inc,by};T.set(k,r);return r};
/* moyenne des jours notés, sur les n jours qui finissent à k */
const moy=(q,k,n)=>{let s=0,c=0,inc=0;for(let i=0;i<n;i++){const j=av(k,-i);if(!note(j))continue;const t=tot(j);s+=t.v[q];c++;if(t.inc[q])inc=1}return c?{v:s/c,n:c,inc}:null};

/* ---------- Objectifs ---------- */
const ob=k=>N.o[k]||{},aObj=()=>Object.keys(N.o).length>0,dOff=k=>!vdD(k);
/* la vitamine D du soleil ne se mesure pas : sans complément, elle s'affiche mais ne compte pas comme un manque */
const mins=k=>G24.filter(q=>ob(q).min!=null&&(q!=='d'||!dOff(k)));
/* niveau : 3 alerte, 2 au-dessus du maximum avec un second seuil plus haut, 1 proche du maximum. Les macros sont indicatives : jamais d'alerte */
const etat=(q,v,vm,inc)=>{const o=ob(q),r=o.min?v/o.min:null,mx=o.max,m=MAC.includes(q);return{v,vm,inc:!!inc,o,r,ok:r==null||r>=1,n:mx==null||!vm&&!mx?0:m?vm>mx?2:0:o.mx2!=null&&vm>=o.mx2?3:vm>mx?o.mx2!=null?2:3:mx&&vm>=.9*mx?1:0}};
const st=(k,q)=>{const t=tot(k),m=FORM[q]?.[0]||q;return etat(q,t.v[q],t.v[m],t.inc[q])};
const but=q=>{const o=ob(q),u=NT[q][2];return o.min!=null&&o.max!=null?`${nf(o.min)} à ${nf(o.max)} ${u}`:o.min!=null?`${nf(o.min)} ${u} ou plus`:o.max===0?'aucun':o.max!=null?`${qt(q,o.max)} au maximum`:''};
/* c : version courte, pour les lignes où le maximum est déjà écrit à côté */
const maxTx=(q,s,c)=>{const w=FORM[q]?` de ${FORM[q][1]}`:'',m=c?'':` : ${qt(q,s.o.max)}`;return s.n===3&&s.o.mx2!=null?`Au-dessus du seuil d’alerte : ${qt(q,s.o.mx2)}`:s.n===2?`Au-dessus du maximum${w}${m}${s.o.mx2!=null?`. Alerte à ${qt(q,s.o.mx2)}`:''}`:s.n===3?s.o.max?`Au-dessus du maximum${w}${m}`:'Au-dessus de ton objectif : aucun':`Proche du maximum${w}${m}`};

/* ---------- Régularité ---------- */
/* Un jour compte quand 3 repas sur 4 sont notés, au plus tard 48 h après. 7 jours validés donnent 1 jour de gel, 2 en réserve au plus. */
const lim=k=>+new Date(+k.slice(0,4),+k.slice(4,6)-1,+k.slice(6)+3),aTemps=k=>faits(k).filter(([m])=>(rep(k,m).c||rep(k,m).u||0)<lim(k)).length>=3;
const serie=()=>{const t=auj();if(SR?.t===t&&Date.now()<SR.fin)return SR;const js=Object.keys(N.j).map(x=>x.slice(0,8)).sort(),e={};let n=0,gel=0,q=0,best=0,tt=0,fin=lim(av(t,-2));
  if(js.length)for(let k=js[0];k<=t;k=av(k,1)){
    if(aTemps(k)){n++;q++;tt++;e[k]='f';best=Math.max(best,n);if(q%7===0)gel=Math.min(2,gel+1)}
    else if(k===t||Date.now()<lim(k))e[k]=n?'a':'';
    else if(n&&gel){gel--;e[k]='g'}else{n=q=gel=0}}
  return SR={t,fin,n,gel,best,tt,e}};
const jTx=n=>pl(n,'jour')+(n>1?' d’affilée':'');

/* ---------- Écran du jour ---------- */
const seg=(a,cur,L,lb)=>`<div class="seg" role="group" aria-label="${lb}">${L.map(([k,n])=>`<button data-a="${a}" data-x="${k}" aria-pressed="${k===cur}">${n}</button>`).join('')}</div>`;
const cell=(k,q)=>{const s=st(k,q),has=s.o.min!=null,off=q==='d'&&dOff(k),ok=has&&s.r>=1,p=Math.round((s.r||0)*100),pc=ok?100:Math.min(99,p);
  const tx=s.n>1?'&gt; max':s.n?'max':ok?ic(I.ok):has?(s.inc?'≥\u200a':'')+pc+'\u2009%':nf(s.v);
  return`<button class="nc${ok&&!off?' ok':''}${s.n>1?' al':s.n?' nr':''}" data-a="nuN" data-x="${q}" aria-label="${NT[q][0]} : ${s.inc&&!ok?'au moins ':''}${qt(q,s.v)}${has?`, ${p} % du minimum`:''}${s.n?'. '+maxTx(q,s):''}"><i style="height:${has?Math.min(100,p):0}%"></i><b>${NT[q][1]}</b><small>${tx}</small></button>`};
/* une ligne : nom, remarque, quantité sur sa cible, barre */
const row=(k,q,nt)=>{const s=st(k,q),ty=s.n||s.o.min==null?s.o.max:s.o.min,x=s.n?s.vm:s.v,w=ty?Math.min(100,x/ty*100):x?100:0;
  return`<button class="lm${s.n>1?' al':''}" data-a="nuN" data-x="${q}"><span><b>${NT[q][0]}</b><small>${nt??(s.n?maxTx(q,s,1):s.r==null?s.o.max!=null?'Sous le maximum':'':s.r>=1?'Minimum atteint':q==='d'&&dOff(k)?'Le soleil n’est pas compté':'')}</small></span><span class="v"><b>${s.inc&&!s.n&&!s.ok?'≥ ':''}${nf(x)}</b>${ty!=null?' / '+nf(ty):''} ${un(q,ty??x)}</span>${ty!=null?`<span class="bar"><i class="d" style="width:${w.toFixed(1)}%"></i></span>`:''}</button>`};
const surv=k=>{const n=faits(k).length;if(!n&&!tot(k).v.eau)return[];
  const L=[...G24,...GRP[2][1],...GRP[3][1]].map(q=>[q,st(k,q)]),hi=L.filter(([q,s])=>s.n&&(q!=='cl'||st(k,'na').n<2))/* le chlorure suit le sel : une ligne suffit */.sort((a,b)=>b[1].n-a[1].n||(b[0]==='na')-(a[0]==='na')||b[1].vm/(b[1].o.max||1)-a[1].vm/(a[1].o.max||1)),lo=L.filter(([q,s])=>!s.n&&!s.ok&&(q!=='d'||!dOff(k))).sort((a,b)=>a[1].r-b[1].r);
  return[...hi.slice(0,2),...lo,...hi.slice(2)].slice(0,3).map(([q,s])=>{const m=s.n>1&&moy(FORM[q]?.[0]||q,k,7);
    return row(k,q,s.n?maxTx(q,s,1)+(m?`<br>Moyenne sur 7 jours : ${qt(q,m.v)}`:''):k===auj()?`Encore ${qt(q,s.o.min-s.v)} pour le minimum`:'Sous le minimum')})};
const muscu=k=>logs().some(l=>kd(l.d)===k);
const eauR=k=>{const v=tot(k).v.eau,o=ob('eau'),l=N.b[k]?.l||0;return`<div class="li eau"><button data-a="nuN" data-x="eau"><b>Eau et boissons</b><span class="sm mut">${f(Math.round(v*100)/100)} L${o.min!=null?` sur ${f(o.min)} L`:''}${main().rh&&muscu(k)?'<br>Jour de séance : bois aussi ce que tu as sué.':''}</span></button><button class="rd" data-a="nuEau" data-x="-1" aria-label="Retirer un verre d’eau, 25 cl"${l?'':' disabled'}>${ic(I.moins)}</button><button class="rd" data-a="nuEau" data-x="1" aria-label="Ajouter un verre d’eau, 25 cl">${ic(I.plus)}</button></div>`};
const repR=(k,m,n)=>{const r=rep(k,m),L=r?.i||[];return`<div class="li"><button data-a="nuM" data-x="${m}"><b>${n}</b><span class="sm mut">${L.length?h(L.map(x=>nom(x[0])).join(', ')):r?.z?'Rien mangé':'Pas encore noté'}</span></button><button class="rd" data-a="nuPlus" data-x="${m}" aria-label="Ajouter au repas : ${n}">${ic(I.plus)}</button></div>`};
const attend=()=>{const s=serie(),h1=av(auj(),-1),h2=av(auj(),-2),k=[h2,h1].find(x=>s.e[x]==='a');return k?`<button class="tile nap" data-a="nuJ" data-x="${k}"><span><b>${k===h1?'Hier':'Avant-hier'} n’est pas complet</b><small>${k===h1?'Tu as jusqu’à demain soir pour noter 3 repas.':'Tu as jusqu’à ce soir pour noter 3 repas.'}</small></span>${ic(I.chev)}</button>`:''};
const rJour=()=>{const k=cur(),t=auj(),M=mins(k),n=M.filter(q=>st(k,q).ok).length,s=serie(),S3=surv(k),v=tot(k).v,ex=MAC.filter(q=>ob(q).max!=null&&v[q]>ob(q).max);
  return`<div class="dn"><button class="i" data-a="nuJ" data-x="-" aria-label="Jour précédent">${ic(I.back)}</button><label><b>${nJ(k)?nJ(k)+', '+dTx(k,{day:'numeric',month:'long'}):dTx(k).replace(/^./,c=>c.toUpperCase())}</b><input type="date" id="nud" aria-label="Choisir un jour" value="${day(dt(k))}" max="${day(Date.now())}"></label><button class="i" data-a="nuJ" data-x="+" aria-label="Jour suivant"${k>=t?' disabled':''}>${ic(I.chev)}</button></div>
  <div class="nu2"><div>${k===t?attend():''}<section class="tile nh"><div class="nt"><div>${M.length?`<b class="big">${n}</b><span class="of"> sur ${M.length}</span><small>minimums atteints</small>`:'<b class="of">Ta journée</b><small>Aucun objectif réglé</small>'}</div><button class="stk" data-a="nuSer" aria-label="Régularité : ${jTx(s.n)}">${ic(I.feu)}<b>${s.n}</b><small>${s.n>1?'jours':'jour'}</small></button></div>
  <div class="ng">${G24.map(q=>cell(k,q)).join('')}</div>${M.length?'<p class="leg">Coche : minimum atteint. Cadre : proche du maximum ou au-dessus. ≥ : certaines valeurs manquent.</p>':'<button class="cbl" data-a="nuObj"><span>Régler mes objectifs</span>'+ic(I.chev)+'</button>'}</section>
  ${S3.length?`<h2 class="mo">À surveiller</h2><section class="tile nl">${S3.join('')}</section>`:''}<button class="add nto" data-a="nuTous">Voir tous les nutriments</button></div>
  <div><h2 class="mo">Repas</h2><div class="gr0">${RPS.map(([m,n])=>repR(k,m,n)).join('')}${eauR(k)}</div>
  ${v.kcal?`<p class="mac">${nf(Math.round(v.kcal))} kcal · protéines ${nf(Math.round(v.prot))} g<br>glucides ${nf(Math.round(v.gluc))} g · lipides ${nf(Math.round(v.lip))} g${ex.length?`<br>${ex.map(q=>`${NT[q][0]} au-dessus de ton maximum de ${qt(q,ob(q).max)}`).join('<br>')}`:''}</p>`:''}</div></div>`};

/* ---------- Tendances ---------- */
let T1=null;
const PER=[['7','7 jours'],['30','30 jours'],['x','Période']],bornes=()=>{const t=auj();if(V.nu.p!=='x')return[av(t,1-V.nu.p),t];const a=V.nu.a||av(t,-89),b=V.nu.b||t;return a<=b?[a,b]:[b,a]};
const jours=(a,b)=>{const r=[];for(let k=a;k<=b&&r.length<1100;k=av(k,1))r.push(k);return r};
const rTend=()=>{const s=serie(),t=auj(),wk=Array.from({length:7},(_,i)=>av(t,i-6)),q=V.nu.k,[a,b]=bornes(),G=GRP.map(([n,L])=>`<optgroup label="${n}">${L.map(k=>`<option value="${k}"${k===q?' selected':''}>${NT[k][0]}</option>`).join('')}</optgroup>`).join('');
  const R=mins(t).map(k=>[k,moy(k,t,30)]).filter(e=>e[1]).map(([k,m])=>[k,m.v/ob(k).min*100,m.inc]).sort((x,y)=>x[1]-y[1]),nj=moy('kcal',t,30)?.n||0;
  return`<section class="tile jr ns"><button data-a="nuSer"><b>Journal rempli</b><small>${s.n?ic(I.feu)+jTx(s.n)+' · record '+s.best:'Note 3 repas sur 4 pour commencer une série'}</small><span class="wk" aria-hidden="true">${wk.map(k=>`<i class="${{f:'f',g:'gel'}[s.e[k]]||''}${k===t?' t':''}">${JC[(dt(k).getDay()+6)%7]}</i>`).join('')}</span></button>${s.gel?`<div class="gl2"><b>${s.gel}</b><small>${s.gel>1?'jours':'jour'} de gel</small></div>`:''}</section>
  <div class="nu2"><section class="pg"><div class="pgh"><h2>Évolution</h2><select class="fld" id="nuk" aria-label="Nutriment">${G}</select></div><div class="pd">${seg('nuPer',V.nu.p,PER,'Période')}${V.nu.p==='x'?`<div class="two tw"><label class="fl"><span>Du</span><input class="fld" type="date" id="nua" value="${day(dt(a))}" max="${day(Date.now())}"></label><label class="fl"><span>Au</span><input class="fld" type="date" id="nub" value="${day(dt(b))}" max="${day(Date.now())}"></label></div>`:''}</div>
  <p class="cr" id="nur"></p><svg class="cv" id="nuv" role="img" tabindex="0"></svg><p class="lg" id="nul"></p></section>
  ${R.length?`<section class="pg nk"><div class="pgh"><h2>Part du minimum</h2></div><p class="mut sm">Moyenne sur ${pl(nj,'jour')} noté${nj>1?'s':''} des 30 derniers, du plus bas au plus haut</p>${(V.nu.all?R:R.slice(0,6)).map(([k,p,inc])=>`<button class="vr" data-a="nuCb" data-x="${k}" aria-label="${NT[k][0]} : ${inc&&p<100?'au moins ':''}${Math.round(p)} % du minimum. Voir la courbe"><span>${NT[k][0]}</span><span class="bar"><i class="d" style="width:${(Math.min(p,125)/1.25).toFixed(1)}%"></i><u style="left:80%"></u></span><b>${inc&&p<100?'≥ ':''}${fk(Math.round(p))}<small> %</small></b></button>`).join('')}${R.length>6?`<button class="cbl" data-a="nuRk"><span>${V.nu.all?'Voir les 6 plus bas':'Voir les '+R.length}</span>${ic(V.nu.all?I.haut:I.bas)}</button>`:''}</section>`:''}</div>`};
const pas=(d,n)=>{const e=10**Math.floor(Math.log10(d/n)),r=d/n/e;return(r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*e};
/* 7 jours : points reliés. 30 jours et plus : points pâles et moyenne sur 7 jours. Au-delà de 90 jours : une moyenne par semaine. Un jour non noté laisse un trou. */
function draw(){
  const v=$('#nuv');if(!v||V.v!=='nutrition')return;const q=V.nu.k,o=ob(q),[a,b]=bornes(),J=jours(a,b),W=Math.max(240,v.getBoundingClientRect().width||340),H=v.getBoundingClientRect().height||240,sem=J.length>90,c7=J.length<=7;
  const pt=J.map((k,i)=>note(k)?{i,k,y:tot(k).v[q]}:null),dn=pt.filter(Boolean);
  const key=q+a+b;if(!T1||T1.key!==key)T1={key,i:null};
  if(!dn.length){v.style.display='none';v.innerHTML='';T1.x=null;T1.pts=[];$('#nul').innerHTML='';$('#nur').innerHTML='<span class="mut">Aucun jour noté sur cette période. Un jour compte à partir de 3 repas.</span>';return}
  v.style.display='';
  let ln=[],P;
  if(sem){for(let i=0;i<J.length;i+=7){const w=pt.slice(i,i+7).filter(Boolean),n=Math.min(7,J.length-i);ln.push(w.length?{i:i+(n-1)/2,k:J[i],y:w.reduce((s,p)=>s+p.y,0)/w.length,n:w.length}:null)}P=ln.filter(Boolean)}
  else{ln=c7?pt:J.map((k,i)=>{const m=moy(q,k,7);return m?{i,k,y:m.v}:null});P=dn}
  const ys=[...(sem?P:dn).map(p=>p.y),...ln.filter(Boolean).map(p=>p.y)];let hi=Math.max(...ys),lo=Math.min(...ys);
  if(o.min!=null){lo=Math.min(lo,o.min);hi=Math.max(hi,o.min*1.1)}if(o.max!=null&&!MAC.includes(q)&&hi>o.max*.6)hi=Math.max(hi,o.max*1.05);if(hi<=lo)hi=lo+(lo||1)*.2;
  const s=pas((hi-lo)*1.15||1,4),y0=Math.max(0,Math.floor((lo-(hi-lo)*.08)/s)*s),y1=Math.ceil((hi+(hi-lo)*.02)/s)*s,tk=[];for(let y=y0;y<=y1+s/1e3;y+=s)tk.push(+y.toFixed(6));
  const tw=t=>t>=1e4?fk(t/1000)+'k':nf(t),L=13+Math.max(...tk.map(t=>tw(t).length))*7.5,R=55,TT=13,BB=26,X=i=>L+(J.length>1?i/(J.length-1):.5)*(W-L-R),Y=y=>TT+(y1-y)/(y1-y0)*(H-TT-BB),n1=x=>x.toFixed(1);
  let g='';const zn=!MAC.includes(q)&&(o.min!=null||o.max!=null);
  if(zn){const z1=o.max!=null&&o.max<y1?Y(o.max):TT,z0=o.min!=null?Y(o.min):Y(y0);if(z0>z1)g+=`<rect class="zo" x="${L}" y="${n1(z1)}" width="${n1(W-L-R)}" height="${n1(z0-z1)}"/>`}
  for(const t of tk)g+=`<line x1="${L}" x2="${W-R}" y1="${n1(Y(t))}" y2="${n1(Y(t))}" stroke="var(--line)"/><text x="${L-8}" y="${n1(Y(t)+4)}" text-anchor="end">${tw(t)}</text>`;
  const li=(y,t)=>{g+=`<line x1="${L}" x2="${W-R}" y1="${n1(Y(y))}" y2="${n1(Y(y))}" stroke="var(--link)" stroke-width="1.5" stroke-dasharray="5 3"/>`;tx.push([Y(y),t])},tx=[];
  if(zn&&o.min!=null)li(o.min,'min');if(zn&&o.max!=null&&!FORM[q]&&o.max<=y1)li(o.max,'max');
  if(!c7&&!sem)g+=dn.map(p=>`<circle cx="${n1(X(p.i))}" cy="${n1(Y(p.y))}" r="3" fill="var(--edge)" opacity=".6"/>`).join('');
  let run=[];const fl=()=>{if(run.length>1)g+=`<polyline class="nln" points="${run.map(p=>n1(X(p.i))+','+n1(Y(p.y))).join(' ')}"/>`;else if(run.length)g+=`<circle cx="${n1(X(run[0].i))}" cy="${n1(Y(run[0].y))}" r="3" fill="var(--blue)"/>`;run=[]};
  for(const p of ln)p?run.push(p):fl();fl();if(c7)g+=dn.map(p=>`<circle cx="${n1(X(p.i))}" cy="${n1(Y(p.y))}" r="5" fill="var(--blue)" stroke="var(--soft)" stroke-width="2"/>`).join('');
  T1.pts=P;T1.x=P.map(p=>X(p.i));if(T1.i!=null)T1.i=Math.min(T1.i,P.length-1);
  const la=T1.i!=null?P[T1.i]:ln.filter(Boolean).at(-1);
  if(T1.i!=null)g+=`<line x1="${n1(X(la.i))}" x2="${n1(X(la.i))}" y1="${TT}" y2="${H-BB}" stroke="var(--edge)"/>`;
  g+=`<circle cx="${n1(X(la.i))}" cy="${n1(Y(la.y))}" r="7" fill="var(--link)" stroke="var(--soft)" stroke-width="2"/>${T1.i==null?`<text class="lv" x="${n1(X(la.i)+11)}" y="${n1(Y(la.y)+5)}">${nf(la.y)}</text>`:''}`;
  /* noms des repères dans la marge de droite, écartés l'un de l'autre et de la dernière valeur : rien ne couvre la courbe */
  {const oc=T1.i==null?[Y(la.y)]:[];for(const[y,t]of tx.sort((a,b)=>a[0]-b[0])){let z=y;for(const e of oc)if(Math.abs(z-e)<15)z=e+(z<e?-15:15);oc.push(z);g+=`<text class="ol" x="${W-R+5}" y="${n1(z+4)}">${t}</text>`}}
  const dd={day:'numeric',month:'short',...(J.length>300?{year:'2-digit'}:{})};g+=`<text x="${L}" y="${H-5}">${dTx(a,dd)}</text><text x="${W-R}" y="${H-5}" text-anchor="end">${dTx(b,dd)}</text>`;
  v.setAttribute('viewBox',`0 0 ${W} ${H}`);v.innerHTML=g;
  const m=dn.reduce((x,p)=>x+p.y,0)/dn.length,u=x=>`<b>${nf(x)}</b> ${un(q,x)}`,i7=T1.i!=null&&!sem&&!c7?moy(q,la.k,7):null,nt=n=>`${pl(n,'jour')} noté${n>1?'s':''}`,cap=t=>t.replace(/^./,c=>c.toUpperCase());
  $('#nur').innerHTML=(T1.i==null?`${u(m)} par jour en moyenne`:sem?`${u(la.y)} par jour`:u(la.y))+`<br><span class="mut sm">${but(q)?`${MAC.includes(q)?'Repère':'Objectif'} : ${but(q)}<br>`:''}${T1.i==null?`${nt(dn.length)} sur ${J.length}`:sem?`Semaine du ${dTx(la.k,{day:'numeric',month:'long'})}, ${nt(la.n)}`:cap(dTx(la.k,{weekday:'long',day:'numeric',month:'short'}))+(i7?` · moyenne 7 jours : ${qt(q,i7.v)}`:'')}</span>`;
  v.setAttribute('aria-label',`Courbe : ${NT[q][0]}. Moyenne ${qt(q,m)} par jour, de ${qt(q,Math.min(...dn.map(p=>p.y)))} à ${qt(q,Math.max(...dn.map(p=>p.y)))}. Flèches gauche et droite pour parcourir.`);
  $('#nul').innerHTML=sem?'<span><i class="l1"></i>Moyenne de chaque semaine</span>':c7?'':'<span><i class="l1"></i>Moyenne sur 7 jours</span><span><i class="l2"></i>Chaque jour</span>'}

/* ---------- Liste d'aliments ---------- */
const COURT={'Poissons et fruits de mer':'Poissons','Pommes de terre et céréales':'Féculents','Noix et graines':'Noix','Sel, herbes et condiments':'Condiments'};
/* aliments notés récemment : ceux de ce repas d'abord, puis les plus fréquents */
const rec=m=>{const c={},t=auj();for(const[id,r]of Object.entries(N.j)){const o=id.slice(0,8);if(o<av(t,-55))continue;for(const x of r.i){if(!fd(x[0])||N.a[x[0]]?.z)continue;const e=c[x[0]]??={n:0,d:''};e.n+=id.at(-1)===m?3:1;if(o>=e.d){e.d=o}}}return Object.entries(c).sort((a,b)=>b[1].n-a[1].n||(b[1].d>a[1].d?1:-1)).map(e=>e[0]).slice(0,40)};
/* dernière portion notée pour cet aliment */
const der=id=>{let b='',x=null;for(const[k,r]of Object.entries(N.j))if(k>b)for(const i of r.i)if(i[0]===id){b=k;x=i}return x?[x[2],x[1]]:eff(fd(id))};
const tous=()=>[...Object.values(N.a).filter(a=>!a.z),...(B?.values()||[])];
const cherche=q=>{const w=flat(q).replace(/œ/g,'oe').split(/[\s'’]+/).filter(Boolean),R=rec(''),z=[];for(const d of tous()){const n=flat(d.n).replace(/œ/g,'oe');if(!w.every(t=>n.includes(t)))continue;z.push([d,(n.startsWith(w[0])?0:RegExp('[\\s\'’(]'+w[0].replace(/[^\w]/g,'.')).test(n)?1:2)-(R.includes(d.id)?.5:0)-(pers(d.id)?.25:0)])}return z.sort((a,b)=>a[1]-b[1]||a[0].n.localeCompare(b[0].n,'fr')).map(e=>e[0])};
const chips=(a,on,rc)=>`<div class="chs nfl" role="group" aria-label="Famille d’aliments">${[...(rc?[['r','Récents']]:[]),['t','Tous'],['p','Perso'],...FM.map((n,i)=>[String(i),COURT[n]||n])].map(([k,n])=>`<button class="ch" data-a="${a}" data-x="${k}" aria-pressed="${k===on}">${n}</button>`).join('')}</div>`;
const choix=(q,fi,m)=>{if(q.trim())return[['',cherche(q)]];if(fi==='r')return[['',(V.nu.rl||rec(m)).map(fd).filter(Boolean)]];const az=L=>L.sort((a,b)=>a.n.localeCompare(b.n,'fr')),pe=az(Object.values(N.a).filter(a=>!a.z));if(fi==='p')return[['',pe]];const by=i=>az([...(B?.values()||[])].filter(d=>d.f===i));if(fi!=='t')return[['',by(+fi)]];return[...(pe.length?[['Perso',pe]]:[]),...FM.map((n,i)=>[n,by(i)])]};
const bdg=id=>pers(id)?'<em>Perso</em>':'';
const vide=(q,fi)=>`<p class="mut nvd">${raté&&!B?'La liste des aliments n’a pas pu être chargée.':!B?'Chargement…':q.trim()?'Aucun aliment trouvé.':fi==='p'?'Tu n’as pas encore créé d’aliment.':'Rien pour l’instant.'}</p>`;
const creerL=q=>`<button class="mn lnk" data-a="nuNew"><span>${q.trim()?`Créer «\u00a0${h(q.trim())}\u00a0»`:'Créer un aliment'}</span></button>`;
const rAlim=()=>`<div class="find"><input id="nuq" type="search" placeholder="Chercher un aliment" value="${h(V.nu.q)}" aria-label="Chercher un aliment" autocomplete="off"></div>${chips('nuFa',V.nu.f,0)}<div id="nulst">${alimL()}</div>`;
const alimL=()=>{const L=choix(V.nu.q,V.nu.f,'').filter(e=>e[1].length);const c=`<div class="gr0"><button class="li lnk" data-a="nuNew"><span>${V.nu.q.trim()?`Créer «\u00a0${h(V.nu.q.trim())}\u00a0»`:'Créer un aliment'}</span></button></div>`,av=!V.nu.q.trim()||!L.length;return`${av?c:''}${L.map(([n,a])=>`${n?`<h2 class="mo">${n}</h2>`:'<div class="esp"></div>'}<div class="gr0">${a.map(d=>`<button class="li" data-a="nuAl" data-x="${d.id}"><span><b>${h(d.n)}${bdg(d.id)}</b><span class="sm mut">${h(pTx(...eff(d)))}</span></span>${ic(I.chev)}</button>`).join('')}</div>`).join('')||vide(V.nu.q,V.nu.f)}${av?'':'<div class="esp"></div>'+c}${raté&&!B?'<button class="add" data-a="nuRe">Réessayer</button>':''}<p class="src">${B?`${fk(B.size)} aliments de base, valeurs ${h(SRC)}. Les aliments marqués «\u00a0Perso\u00a0» sont les tiens.`:''}</p>`};

/* ---------- Ajouter à un repas ---------- */
/* AJ : jour k, repas m, recherche q, famille f, sel : aliment → [nom de portion, grammes] */
let AJ=null;
const stepG=g=>g<=10?1:g<=50?5:g<=200?10:25,edG=(a,id,t,g)=>{const d=fd(id);return`<div class="po"><div class="chs" role="group" aria-label="Portion">${(d?.ps||[]).map(([n,w],i)=>`<button class="ch" data-a="${a}P" data-x="${id}" data-y="${i}" aria-pressed="${n===t&&w===g}">${h(n)}</button>`).join('')}</div><div class="stp"><span>Quantité</span><div><button class="rd" data-a="${a}G" data-x="${id}" data-y="-1" aria-label="Moins"${g<=1?' disabled':''}>${ic(I.moins)}</button><label class="gr"><input inputmode="decimal" autocomplete="off" data-nug="${a}" data-id="${id}" value="${f(g)}" aria-label="Quantité en grammes"><span>g</span></label><button class="rd" data-a="${a}G" data-x="${id}" data-y="1" aria-label="Plus">${ic(I.plus)}</button></div></div></div>`};
const fdR=d=>{const s=AJ.sel.get(d.id),[t,g]=s||AJ.df?.[d.id]||der(d.id);return`<div class="fd" data-f="${d.id}"><button class="mn pk" data-a="nuSel" data-x="${d.id}" aria-pressed="${!!s}"><span><b>${h(d.n)}${bdg(d.id)}</b><span class="sm mut">${h(pTx(t,g))}</span></span><span class="tick">${ic(I.ok)}</span></button>${s?edG('nuA',d.id,t,g):''}</div>`};
const ajL=()=>{const L=choix(AJ.q,AJ.f,AJ.m).filter(e=>e[1].length);return L.map(([n,a])=>(n?`<h3 class="fam">${n}</h3>`:'')+a.map(fdR).join('')).join('')||vide(AJ.q,AJ.f)};
const hier=()=>{const r=rep(av(AJ.k,-1),AJ.m);return r?.i.filter(x=>fd(x[0]))||[]};
const ajF=()=>{const n=AJ.sel.size,r=rep(AJ.k,AJ.m);return n?`<button class="b" data-a="nuOk">Ajouter ${pl(n,'aliment')}</button>`:(plein3(r)?'':'<button class="g" data-a="nuRien">Rien mangé</button>')+(hier().length&&!r?.i.length?'<button class="g" data-a="nuHier">Reprendre hier</button>':'')||'<button class="b" disabled style="opacity:.5">Choisis des aliments</button>'};
const ajDlg=()=>{dlg(1,rpN(AJ.m),`<div class="find"><input id="nuaq" type="search" placeholder="Chercher un aliment" value="${h(AJ.q)}" aria-label="Chercher un aliment" autocomplete="off"></div>${chips('nuFi',AJ.f,1)}<div id="nual">${ajL()}</div>${creerL('')}`,`<div id="nuaf" style="display:contents">${ajF()}</div>`);$('#d1').style.height='88%'};
const ajRow=id=>keep(()=>{const e=$$('#nual .fd').find(e=>e.dataset.f===id),d=fd(id);if(e&&d)e.outerHTML=fdR(d);$('#nuaf').innerHTML=ajF()});
const ajMaj=()=>{if(!AJ||!$('#nual'))return;$('#nual').innerHTML=ajL();$('#nuaf').innerHTML=ajF()};
const ecrit=(k,m,fn)=>{const id=k+'-'+m,o=N.j[id]?cl(N.j[id]):{i:[]},vu=plein3(o);fn(o);if(o.i.length)delete o.z;if(!plein3(o))delete N.j[id];else{if(!vu)o.c=Date.now();N.j[id]=o}touch('j',id)};
const defait=(k,m)=>{const id=k+'-'+m,b=N.j[id]?cl(N.j[id]):null;return()=>{if(b)N.j[id]=b;else delete N.j[id];touch('j',id);render()}};
/* célèbre sobrement le troisième repas : le jour compte */
const apres=(k,t,fn,av0)=>{render();const s=serie();undo(!av0&&note(k)&&s.e[k]==='f'?`${t} Jour validé, ${jTx(s.n)}.`:t,fn)};

/* ---------- Un repas noté ---------- */
let RE=null;
const reDlg=()=>keep(()=>{const{k,m}=RE,r=rep(k,m),L=r?.i||[],c=q=>L.reduce((s,x)=>{const d=fd(x[0]),v=d&&val(d,q);return s+(v||0)*x[1]/100},0);
  dlg(2,rpN(m),L.length?L.map((x,i)=>{const d=fd(x[0]);return`<div class="fd"><button class="mn" data-a="nuIt" data-x="${i}" aria-expanded="${RE.o===i}"><span><b>${h(nom(x[0]))}${bdg(x[0])}</b><span class="sm mut">${h(pTx(x[2],x[1]))}</span></span>${ic(RE.o===i?I.haut:I.bas)}</button>${RE.o===i&&d?edG('nuI',x[0],x[2],x[1]):''}${RE.o===i?`<div class="psr">${d?`<button class="ps" data-a="nuAl" data-x="${x[0]}">Voir ses valeurs</button>`:''}<button class="ps rg0" data-a="nuRm" data-x="${i}">Retirer</button></div>`:''}</div>`}).join('')+`<p class="mac">${nf(Math.round(c('kcal')))} kcal · protéines ${nf(Math.round(c('prot')))} g</p>`:`<p class="mut">${r?.z?'Tu as noté que tu n’as rien mangé.':'Rien de noté.'}</p>`,`${r?.z?'<button class="g" data-a="nuRz">Effacer</button>':''}<button class="b" data-a="nuPlus" data-x="${m}">Ajouter des aliments</button>`)});
const reSet=(i,g,t)=>{const{k,m}=RE;ecrit(k,m,o=>{o.i[i][1]=g;o.i[i][2]=t})};

/* ---------- Un nutriment ---------- */
/* où en trouver : par portion habituelle, sans les aliments qui useraient à eux seuls plus de la moitié d'un maximum */
const riches=q=>{const o=ob(q),L=Object.entries(N.o).filter(([k,x])=>x.max!=null&&k!==q&&NT[k]);if(o.min==null)return[];return tous().map(d=>{const[t,g]=eff(d),x=(val(d,q)||0)*g/100;return[d,x,t,g]}).filter(([d,x,,g])=>x>=o.min*.05&&!L.some(([k,m])=>k==='ph'?d.ph&&!m.max:(val(d,FORM[k]?.[0]||k)||0)*g/100>m.max*.5)&&!(o.max!=null&&(val(d,FORM[q]?.[0]||q)||0)*g/100>o.max*.5)).sort((a,b)=>b[1]-a[1]).slice(0,8)};
const nDlg=q=>{const k=cur(),s=st(k,q),t=tot(k),L=[...t.by[q].reduce((m,[n,x])=>m.set(n,(m.get(n)||0)+x),new Map())].sort((a,b)=>b[1]-a[1]),m=moy(q,k,7),I0=[...new Set(t.inc[q]||[])],R=q==='eau'?[]:riches(q),fo=FORM[q];
  dlg(2,NT[q][0],`<p class="cr"><b>${s.inc?'≥ ':''}${nf(s.v)}</b> ${un(q,s.v)} ${k===auj()?'aujourd’hui':'le '+dTx(k,{day:'numeric',month:'long'})}<br><span class="mut sm">${[but(q)&&'Objectif : '+but(q),m&&`Moyenne sur 7 jours : ${qt(q,m.v)}`].filter(Boolean).join('<br>')}</span></p>
  ${s.n?`<p class="nal${s.n>1?' al':''}">${maxTx(q,s)}.</p>`:''}${fo&&s.o.max!=null?`<p class="mut sm">Le maximum ne vise que ${q==='va'?'le rétinol':'l’acide folique ajouté'} : ${qt(q,s.vm)} ce jour.</p>`:''}${q==='d'&&dOff(k)?'<p class="mut sm">Sans complément, elle ne compte pas dans les minimums : la part du soleil ne se mesure pas.</p>':''}${s.o.nt?`<p class="mut sm">${h(s.o.nt)}</p>`:''}
  ${L.length?`<h3>D’où ça vient</h3><div class="why">${L.slice(0,8).map(([n,x])=>`<p><span>${h(n)}</span><span>${qt(q,x)}</span></p>`).join('')}</div>`:''}${I0.length?`<p class="mut sm">Valeur inconnue pour : ${h(I0.slice(0,8).join(', '))}${I0.length>8?` et ${I0.length-8} autres`:''}. Le total réel est donc plus haut.</p>`:''}
  ${R.length?`<h3>Où en trouver</h3><div class="why">${R.map(([d,x,n,g])=>`<p><span>${h(d.n)}<br><small class="mut">${h(pTx(n,g))}</small></span><span>${Math.round(x/ob(q).min*100)} %</span></p>`).join('')}</div><p class="mut sm">Part de ton minimum dans une portion. Les aliments qui prendraient plus de la moitié d’un de tes maximums sont écartés.</p>`:''}${EXPL[q]?`<p class="mut sm nex">${EXPL[q]}</p>`:''}`,`<button class="g" data-a="nuObE" data-x="${q}">Objectif</button><button class="b" data-a="nuCb" data-x="${q}">Voir la courbe</button>`)};
const tousDlg=()=>{const k=cur();dlg(2,'Tous les nutriments',GRP.map(([n,L])=>`<h3>${n}</h3><div class="nl">${L.map(q=>row(k,q)).join('')}</div>`).join('')+'<p class="mut sm nex">Vitamine B8 : non suivie, la table Ciqual ne la donne pas.</p>')};

/* ---------- Fiche d'un aliment ---------- */
let FA=null;
const faDlg=()=>keep(()=>{const d=fd(FA.id);if(!d)return;const P=[...d.ps,...(d.ps.some(p=>p[1]===100)?[]:[['100 g',100]])],[,g]=P[FA.p]||P[0],pe=pers(d.id),li=q=>{const v=q==='ph'?d.ph?1:0:val(d,q),x=v==null?null:q==='ph'?v:v*g/100,o=ob(q);return q==='eau'||q==='ph'&&!x||q==='alc'&&!x?'':`<p><span>${NT[q][0]}${NT[q][3]&&x!=null&&!pe?' <small class="mut">estimé</small>':''}</span><span>${x==null?'<span class="mut">Inconnu</span>':q==='ph'?'Souvent':qt(q,x)}${x!=null&&o.min&&!MAC.includes(q)?` <small class="mut">${Math.round(x/o.min*100)} %</small>`:''}</span></p>`};
  dlg(2,h(d.n),`<p class="mut sm">${pe?'Aliment perso'+(d.b?`, à partir de : ${h(d.b)}`:''):`${h(FM[d.f]||'')} · valeurs ${h(SRC)}`}${d.a?`<br>${h(d.a)}`:''}</p><div class="chs nps" role="group" aria-label="Portion">${P.map(([n,w],i)=>`<button class="ch" data-a="nuFp" data-x="${i}" aria-pressed="${i===FA.p}">${h(n)}${n===nf(w)+' g'?'':`, ${nf(w)} g`}</button>`).join('')}</div>
  ${GRP.map(([n,L])=>{const x=L.map(li).join('');return x?`<h3>${n}</h3><div class="why">${x}</div>`:''}).join('')}${aObj()?'<p class="mut sm nex">Les pourcentages donnent la part de ton minimum du jour.</p>':''}`,`${pe?`<button class="g no" data-a="nuDel" data-x="${d.id}">Supprimer</button><button class="g" data-a="nuEd" data-x="${d.id}">Modifier</button>`:`<button class="g" data-a="nuDup" data-x="${d.id}">Créer une variante</button>`}<button class="b" data-a="nuAu" data-x="${d.id}">Ajouter à un repas</button>`)});

/* ---------- Créer ou modifier un aliment ---------- */
const F0=['kcal','prot','gluc','lip'],F1=['saj','fib','ags','ala','epa','la'],F2=['na','k','p','ca'],F3=G24.filter(k=>!F2.includes(k)),F4=['ox','phy','caf','alc'];
let FO=null;
const inp=(q,n,u)=>`<label class="co nin"><span>${n||NT[q][0]}${q==='na'?'<small class="mut">1 g de sel = 400 mg</small>':''}</span><span class="iv"><input class="fld" inputmode="decimal" autocomplete="off" id="nuv-${q}" data-nuv="${q}" value="${FO.v[q]??''?h(f(FO.v[q])):''}" placeholder="Inconnu"><small>${u||NT[q][2]}</small></span></label>`;
const det=(n,L)=>`<details class="cg"><summary><span>${n}</span>${ic(I.chev)}</summary>${L}</details>`;
const vals=()=>`<p class="tg">Macros, pour 100 g</p>${F0.map(q=>inp(q)).join('')}${det('Sucres ajoutés, fibres et acides gras',F1.map(q=>inp(q)).join(''))}<p class="tg">Micronutriments, pour 100 g</p>${F2.map(q=>inp(q)).join('')}${det('20 autres micronutriments',F3.map(q=>inp(q)+(q==='va'?inp('ret','dont rétinol','µg'):'')).join(''))}${det('Oxalates, phytates, caféine, alcool',F4.map(q=>q==='alc'?inp(q,'Alcool','g'):inp(q)).join(''))}`;
const nbL=q=>q.trim()?`${cherche(q).filter(d=>d.id!==FO.id).slice(0,5).map(d=>`<button class="mn" data-a="nuNb" data-x="${d.id}"><span><b>${h(d.n)}${bdg(d.id)}</b></span>${ic(I.plus)}</button>`).join('')||'<p class="mut sm nvd">Aucun aliment trouvé.</p>'}`:'';
const foDlg=()=>{const x={dirty:false,foot:'<button class="g" data-a="ferme" data-x="2">Annuler</button><button class="b" data-a="nuSave">Enregistrer</button>'};FO.x=x;
  dlg(2,FO.id?'Modifier l’aliment':'Nouvel aliment',`<label class="fl"><span>Nom</span><input class="fld" id="nun" autocomplete="off" value="${h(FO.n)}" aria-describedby="nune"></label><p class="er" id="nune"></p>
  <label class="fl"><span>Partir d’un aliment proche</span><input class="fld" id="nunb" type="search" autocomplete="off" placeholder="Chercher, pour reprendre ses valeurs"></label><div id="nunl"></div><p class="mut sm" id="nubs">${FO.b?'Valeurs reprises de : '+h(FO.b):''}</p>
  <div class="two"><label class="fl"><span>Portion</span><input class="fld" id="nupn" autocomplete="off" value="${h(FO.pn)}" placeholder="1 tranche"></label><label class="fl"><span>Poids, en g</span><input class="fld" id="nupg" inputmode="decimal" autocomplete="off" value="${h(FO.pg)}" aria-describedby="nupe"></label></div><p class="er" id="nupe"></p>
  <p class="mut sm nex">Laisse vide ce que tu ne connais pas : l’aliment sera compté «\u00a0inconnu\u00a0», pas zéro.</p><div id="nuvs">${vals()}</div><p class="er" id="nuve"></p>
  <label class="co nsw"><span>Contient des phosphates ajoutés<small class="mut">E338 à E343, E450 à E452</small></span><input type="checkbox" role="switch" id="nuph"${FO.ph?' checked':''}></label><label class="co nsw"><span>C’est une boisson<small class="mut">Compte dans l’eau du jour</small></span><input type="checkbox" role="switch" id="nuli"${FO.l?' checked':''}></label>`,`<button class="b" data-a="nuSave">Enregistrer</button>`,x)};
const neufA=(n,d)=>{const e=d?eff(d):['',''];FO={id:null,n:n||'',v:d?{...d.v}:{},b:d?.n||'',pn:e[0],pg:e[1]===''?'':f(e[1]),ph:d?.ph,l:d?.l,aj:!!$('#d1').open&&!!AJ};foDlg()};
const num=t=>{t=String(t).trim().replace(/[\s\u00a0\u202f]/g,'').replace(',','.');return t===''?null:/^(\d+\.?\d*|\.\d+)$/.test(t)?+t:NaN};

/* ---------- Objectifs et réglages ---------- */
const obDlg=()=>{const vd=arr(main().vd).at(-1),on=vd&&!vd[1],l=q=>`<button class="mn" data-a="nuObE" data-x="${q}" data-y="1"><span><b>${NT[q][0]}</b><span class="sm mut">${but(q)||'Pas d’objectif'}</span></span>${ic(I.chev)}</button>`;
  dlg(2,'Objectifs nutrition',`<label class="co nsw"><span>Complément de vitamine D<small class="mut">${nf((vd?.[2]||25)*40)} UI, soit ${f(vd?.[2]||25)} µg, ajoutés chaque jour noté</small></span><input type="checkbox" role="switch" id="nuvd"${on?' checked':''}></label><label class="co nsw"><span>Rappel d’eau les jours de séance</span><input type="checkbox" role="switch" id="nurh"${main().rh?' checked':''}></label>${GRP.map(([n,L])=>`<h3>${n}</h3>${L.map(l).join('')}`).join('')}${arr(main().nt).length?`<h3>À retenir</h3><p class="mut sm">${main().nt.map(h).join('<br>')}</p>`:''}`)};
let OE=null;
const oeDlg=(q,ret)=>{const o=ob(q),u=NT[q][2];OE={q,ret};dlg(2,NT[q][0],`${[['min','Minimum'],['max','Maximum'],['mx2','Seuil d’alerte, plus haut que le maximum']].map(([k,n])=>`<label class="fl"><span>${n}, en ${u} par jour</span><input class="fld" id="nuo-${k}" inputmode="decimal" autocomplete="off" value="${o[k]!=null?f(o[k]):''}" placeholder="Aucun" aria-describedby="nuoe"></label>`).join('')}<p class="er" id="nuoe" style="margin-top:8px"></p>${o.nt?`<p class="mut sm nex">${h(o.nt)}</p>`:''}`,'<button class="b" data-a="nuObOk">Enregistrer</button>')};
const serDlg=()=>keep(()=>{const s=serie(),t=auj(),td=(new Date().getDay()+6)%7,L=Array.from({length:35},(_,i)=>av(t,i-28-td)),et0={f:'validé',g:'jour de gel',a:'à compléter'};
  dlg(2,'Journal rempli',`<div class="jn"><b>${s.n}</b><span>${s.n>1?'jours d’affilée':'jour'}</span><small>Record ${s.best} · ${s.tt} au total</small></div><div class="cal"><div aria-hidden="true">${JC.map(j=>`<i>${j}</i>`).join('')}</div><div role="group" aria-label="Jours notés">${L.map(k=>`<button data-a="nuJ" data-x="${k}" class="${s.e[k]==='g'?'gel':''}" aria-pressed="${s.e[k]==='f'}"${k===t?' aria-current="date"':''}${k>t?' disabled':''} aria-label="${dTx(k)}${et0[s.e[k]]?', '+et0[s.e[k]]:''}">${+k.slice(6)}</button>`).join('')}</div></div>
  <p class="lg cl3"><span><i class="l3"></i>Validé</span><span><i class="l3 gel"></i>Jour de gel</span></p><div class="stp"><span>Jours de gel en réserve</span><div><output>${s.gel} sur 2</output></div></div>
  <p class="mut sm nex">Un jour est validé quand 3 repas sur 4 sont notés, «\u00a0Rien mangé\u00a0» compris. Tu as 48 h pour compléter un oubli. 7 jours validés te donnent 1 jour de gel, qui sert tout seul le jour où tu oublies. Dépasser un maximum ne casse jamais la série.</p>`)});

/* ---------- Page ---------- */
V.nu={s:'jour',d:null,k:'mg',p:'30',a:null,b:null,all:0,q:'',f:'t'};
const page=()=>seg('nuS',V.nu.s,[['jour','Jour'],['tend','Tendances'],['alim','Aliments']],'Nutrition')+`<div class="nu">${V.nu.s==='jour'?rJour():V.nu.s==='tend'?rTend():rAlim()}</div>`;
Object.assign(A,{
  nuS:x=>{V.nu.s=x;V.nu.d=V.nu.d===auj()?null:V.nu.d;T1=null;render();scrollTo(0,0)},
  nuJ:x=>{const k=cur(),t=auj(),n=x==='-'?av(k,-1):x==='+'?av(k,1):x;V.nu.d=n>=t?null:n;V.nu.s='jour';if($('#d2').open)shut(2);render();if(x.length>1)scrollTo(0,0);say(nJ(cur())||dTx(cur()))},
  nuN:q=>nDlg(q),nuTous:()=>tousDlg(),nuSer:()=>serDlg(),nuRe:()=>{raté=false;charge()},
  nuEau:x=>{const k=cur(),l=Math.max(0,Math.round(((N.b[k]?.l||0)+x*.25)*100)/100);if(l)N.b[k]={...N.b[k],l};else delete N.b[k];touch('b',k);render();say(f(tot(k).v.eau)+' litres')},
  nuM:m=>{const r=rep(cur(),m);if(!plein3(r))return A.nuPlus(m);RE={k:cur(),m,o:null};reDlg()},
  nuPlus:m=>{if($('#d2').open)shut(2);AJ={k:cur(),m,q:'',sel:new Map(),f:''};const hi=hier().map(x=>x[0]);V.nu.rl=[...new Set([...hi,...rec(m)])];AJ.f=V.nu.rl.length?'r':'t';AJ.df=Object.fromEntries(hier().map(x=>[x[0],[x[2],x[1]]]));ajDlg()},
  nuFi:x=>{AJ.f=x;AJ.q='';$('#nuaq').value='';$$('#d1 .nfl .ch').forEach(b=>b.setAttribute('aria-pressed',b.dataset.x===x));$('#nual').innerHTML=ajL()},
  nuFa:x=>{V.nu.f=x;V.nu.q='';$('#nuq').value='';$$('#main .nfl .ch').forEach(b=>b.setAttribute('aria-pressed',b.dataset.x===x));$('#nulst').innerHTML=alimL()},
  nuSel:id=>{if(AJ.sel.has(id))AJ.sel.delete(id);else AJ.sel.set(id,AJ.df?.[id]||der(id));ajRow(id)},
  nuAP:(id,i)=>{AJ.sel.set(id,[...fd(id).ps[i]]);ajRow(id)},
  nuAG:(id,s)=>{const[,g]=AJ.sel.get(id),n=Math.max(1,Math.round((g+s*stepG(s<0?g-1:g))*10)/10);AJ.sel.set(id,['',n]);ajRow(id)},
  nuHier:()=>{for(const[id,g,t]of hier())AJ.sel.set(id,[t,g]);AJ.f='r';ajDlg()},
  nuOk:()=>{const{k,m,sel}=AJ,z=defait(k,m),v0=note(k);ecrit(k,m,o=>{for(const[id,[t,g]]of sel){const e=o.i.find(x=>x[0]===id);if(e){e[1]=Math.round((e[1]+g)*10)/10;e[2]=''}else o.i.push([id,g,t])}});const n=sel.size;AJ=null;shut(1);apres(k,`${pl(n,'aliment')} ajouté${n>1?'s':''}.`,z,v0)},
  nuRien:()=>{const{k,m}=AJ,z=defait(k,m),v0=note(k);ecrit(k,m,o=>{o.i=[];o.z=1});AJ=null;shut(1);apres(k,`${rpN(m)} : rien mangé.`,z,v0)},
  nuRz:()=>{const{k,m}=RE;delete N.j[k+'-'+m];touch('j',k+'-'+m);shut(2);render()},
  nuIt:i=>{RE.o=RE.o===+i?null:+i;reDlg()},
  nuIP:(id,i)=>{const[t,g]=fd(id).ps[i];reSet(RE.o,g,t);reDlg();render()},
  nuIG:(id,s)=>{const g=rep(RE.k,RE.m).i[RE.o][1];reSet(RE.o,Math.max(1,Math.round((g+s*stepG(s<0?g-1:g))*10)/10),'');reDlg();render()},
  nuRm:i=>{const{k,m}=RE,z=defait(k,m),n=nom(rep(k,m).i[i][0]);ecrit(k,m,o=>o.i.splice(i,1));RE.o=null;render();if(rep(k,m))reDlg();else shut(2);undo(`${n} : retiré.`,()=>{z();if($('#d2').open&&RE)reDlg()})},
  nuPer:x=>{V.nu.p=x;T1=null;render()},nuRk:()=>{V.nu.all=V.nu.all?0:1;render()},
  nuCb:q=>{V.nu.k=q;V.nu.s='tend';T1=null;if($('#d2').open)shut(2);render();$('#nuv')?.closest('.pg').scrollIntoView({block:'start'})},
  nuAl:id=>{FA={id,p:fd(id)?.m||0};faDlg()},nuFp:i=>{FA.p=+i;faDlg()},
  nuAu:id=>menu('Ajouter à',RPS.map(([m,n])=>[n,()=>{A.nuPlus(m);AJ.sel.set(id,der(id));V.nu.rl=[...new Set([id,...V.nu.rl])];AJ.f='r';ajDlg()},0,0,1])),
  nuNew:()=>{const q=$('#d1').open&&AJ?AJ.q:V.nu.q;neufA(q.trim().replace(/^./,c=>c.toUpperCase()))},nuDup:id=>neufA('',fd(id)),
  nuEd:id=>{const d=N.a[id],e=eff(d);FO={id,n:d.n,v:{...d.v},b:d.b||'',pn:e[0]==='100 g'&&e[1]===100?'':e[0],pg:f(e[1]),ph:d.ph,l:d.l};foDlg()},
  nuNb:id=>{const d=fd(id),e=eff(d);FO.v={...d.v};FO.b=d.n;FO.ph=d.ph;FO.l=d.l;FO.x.dirty=true;$('#nuvs').innerHTML=vals();$('#nubs').textContent='Valeurs reprises de : '+d.n;$('#nunb').value='';$('#nunl').innerHTML='';$('#nuph').checked=!!d.ph;$('#nuli').checked=!!d.l;if(!$('#nupg').value){$('#nupn').value=e[0];$('#nupg').value=f(e[1])}if(!$('#nun').value)$('#nun').focus();else $('#nupn').focus();say('Valeurs reprises de : '+d.n)},
  nuSave:()=>{const n=$('#nun').value.trim(),g=num($('#nupg').value),pn=$('#nupn').value.trim();$('#nune').textContent=$('#nupe').textContent=$('#nuve').textContent='';if(!n)return bad('#nune','Donne un nom à l’aliment.','#nun');if(g!==null&&!(g>0))return bad('#nupe','Le poids doit être un nombre de grammes.','#nupg');
    const v={};for(const e of $$('#d2 [data-nuv]')){const x=num(e.value),q=e.dataset.nuv;e.toggleAttribute('aria-invalid',Number.isNaN(x));if(Number.isNaN(x)){e.closest('details')?.setAttribute('open','');return bad('#nuve','Une valeur n’est pas un nombre.','#nuv-'+q)}if(x!=null)v[q]=x}
    if(FO.v.b9s!=null)v.b9s=FO.v.b9s;const id=FO.id||'p'+uid(),w=g??100,b=FO.id?cl(N.a[id]):null;
    N.a[id]={...b,id,n,ps:[[pn||nf(w)+' g',w]],m:0,v,...(FO.b?{b:FO.b}:{}),c:b?.c||Date.now()};for(const[k,e]of[['ph','#nuph'],['l','#nuli']])if($(e).checked)N.a[id][k]=1;else delete N.a[id][k];
    touch('a',id);FO.x.dirty=false;setX(null);const aj=FO.aj;shut(2);if(aj&&AJ){AJ.sel.set(id,[...N.a[id].ps[0]]);V.nu.rl=[...new Set([id,...V.nu.rl])];AJ.q='';AJ.f='r';ajDlg();say('Aliment créé.');return render()}render();toast(b?'Aliment modifié.':'Aliment créé.')},
  nuDel:id=>{N.a[id].z=1;touch('a',id);shut(2);render();undo('Aliment supprimé. Tes jours passés le gardent.',()=>{delete N.a[id].z;touch('a',id);render()})},
  nuObj:()=>obDlg(),nuObE:(q,y)=>oeDlg(q,!!y),
  nuObOk:()=>{const{q,ret}=OE,v={};for(const k of['min','max','mx2']){v[k]=num($('#nuo-'+k).value);if(Number.isNaN(v[k]))return bad('#nuoe','Note un nombre, ou laisse vide.','#nuo-'+k)}if(v.min!=null&&v.max!=null&&v.max<v.min)return bad('#nuoe','Le maximum doit dépasser le minimum.','#nuo-max');if(v.mx2!=null&&(v.max==null||v.mx2<=v.max))return bad('#nuoe','Le seuil d’alerte doit dépasser le maximum.','#nuo-mx2');
    const o={...N.o[q]};for(const k in v)if(v[k]==null)delete o[k];else o[k]=v[k];if(o.min==null&&o.max==null)delete N.o[q];else N.o[q]=o;touch('o',q);render();if(ret)obDlg();else shut(2);toast('Objectif enregistré.')},
  nuCsv:()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',js=[...new Set([...Object.keys(N.j).map(k=>k.slice(0,8)),...Object.keys(N.b)])].sort();if(!js.length)return toast('Aucun jour noté.');
    A.exporter('csv','\ufeff'+[['Date','Repas notés',...K.map(k=>`${NT[k][0]} (${NT[k][2]})`),'Valeurs incomplètes',...RPS.map(r=>r[1])],...js.map(k=>{const t=tot(k);return[day(dt(k)),faits(k).length,...K.map(x=>f(Math.round(t.v[x]*100)/100)),K.filter(x=>t.inc[x]).map(x=>NT[x][0]).join(', '),...RPS.map(([m])=>{const r=rep(k,m);return r?.z&&!r.i.length?'Rien mangé':(r?.i||[]).map(x=>nom(x[0])+' '+f(x[1])+' g').join(', ')})]})].map(r=>r.map(q).join(';')).join('\r\n'))}
});
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='nuq'){V.nu.q=t.value;$('#nulst').innerHTML=alimL()}
  else if(t.id==='nuaq'){AJ.q=t.value;$('#nual').innerHTML=ajL()}
  else if(t.id==='nunb')$('#nunl').innerHTML=nbL(t.value);
  else if(t.dataset.nug){const g=num(t.value),ok=g>0&&g<=5000;t.toggleAttribute('aria-invalid',!ok);if(!ok)return;const id=t.dataset.id,p=$$('.ch',t.closest('.po'));p.forEach((b,i)=>b.setAttribute('aria-pressed',fd(id).ps[i][1]===g));if(t.dataset.nug==='nuA')AJ.sel.set(id,['',g]);else reSet(RE.o,g,'');$('.sm',t.closest('.fd')).textContent=nf(g)+' g'}
  else if(FO?.x&&$('#d2').contains(t)&&t.closest('.nin,.fl,.nsw')&&$('#nun')){FO.x.dirty=true;if(t.id==='nun')$('#nune').textContent='';if(t.dataset.nuv)$('#nuve').textContent=''}});
document.addEventListener('change',e=>{const t=e.target,d=t.value?.replace(/-/g,'');
  if(t.id==='nud'){t.blur();if(d)A.nuJ(d)}
  else if(t.id==='nuk'){V.nu.k=t.value;T1=null;draw()}
  else if((t.id==='nua'||t.id==='nub')&&d){V.nu[t.id==='nua'?'a':'b']=d;T1=null;draw()}
  else if(t.dataset.nug==='nuI'&&num(t.value)>0)render();
  else if(t.id==='nurh'){N.r.main={...main(),rh:t.checked?1:0};touch('r','main');render()}
  else if(t.id==='nuvd'){const L=cl(arr(main().vd)),p=L.at(-1),k=auj();if(t.checked){if(p&&p[1]===k)p[1]=null;else if(!p||p[1])L.push([k,null,p?.[2]||25])}else if(p&&!p[1]){if(p[0]===k)L.pop();else p[1]=k}N.r.main={...main(),vd:L};touch('r','main');render()}});
document.addEventListener('click',e=>{if(e.target.id==='nud')try{e.target.showPicker?.()}catch{}});

/* ---------- Style ---------- */
/* espacements : 1 2 3 5 8 13 21 34 55 89, comme le reste du carnet */
document.body.insertAdjacentHTML('beforeend',`<style>
body[data-v=nutrition] #main>.seg{margin-bottom:8px}
.nu .i:disabled{opacity:.3}.nu .rd:disabled{opacity:.35}
.dn{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.dn label{position:relative;min-height:var(--tap);display:grid;place-items:center;text-align:center;border-radius:8px}.dn b{font-weight:600;font-size:min(1.0625rem,4.8vw)}.dn input{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer;font-size:16px}.dn input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;cursor:pointer}.dn label:focus-within{outline:3px solid var(--link);outline-offset:-3px}
.nap{display:flex;align-items:center;gap:13px;width:100%;text-align:left;padding:13px 21px;margin-bottom:13px}.nap>span{flex:1}.nap b{display:block;font-weight:600;line-height:1.3}.nap small{display:block;font-size:.9rem;color:var(--mut);line-height:1.35}.nap .ic{color:var(--edge);width:1rem;height:1rem;flex:none}.nap:hover{background:var(--fill)}
.nh{padding:21px}.nt{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:21px}.nt .big{font-weight:600;font-size:3.4rem;line-height:.9;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.nt .of{font-size:1.375rem;font-weight:600;letter-spacing:-.02em}.nt small{display:block;color:var(--mut);font-size:.95rem;line-height:1.3;margin-top:8px}
.stk{display:grid;grid-template-columns:auto auto;align-items:center;justify-content:center;gap:0 3px;padding:8px;margin:-8px;border-radius:13px;min-width:var(--tap);flex:none}.stk:hover{background:var(--fill)}.stk .ic{color:var(--link);width:1.5rem;height:1.5rem}.stk b{font-size:1.375rem;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}.stk small{grid-column:1/-1;margin-top:5px;text-align:center}
.ng{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}.nc{position:relative;height:55px;border-radius:13px;background:var(--fill);overflow:hidden;display:grid;align-content:center;justify-items:center;gap:1px;transition:transform .15s}.nc:active{transform:scale(.96)}.nc i{position:absolute;left:0;right:0;bottom:0;background:light-dark(#b5d9f8,#1f5078)}.nc.ok i{background:var(--blue)}.nc b,.nc small{position:relative}.nc b{font-weight:600;font-size:1.0625rem;line-height:1.1}.nc small{font-size:.75rem;line-height:.95rem;font-weight:500;height:.95rem;font-variant-numeric:tabular-nums;letter-spacing:-.03em;white-space:nowrap}.nc small .ic{width:.9rem;height:.9rem;stroke-width:2.6}.nc.ok{color:var(--on)}.nc.nr,.nc.al{overflow:visible}.nc.nr i,.nc.al i{border-radius:13px}.nc.nr{box-shadow:0 0 0 1px var(--soft),0 0 0 3px var(--ink)}.nc.al{box-shadow:0 0 0 1px var(--soft),0 0 0 3px var(--red)}.nc:focus-visible{outline-offset:3px;z-index:1}
.leg{margin-top:13px;font-size:.82rem;line-height:1.35;color:var(--mut)}.nh .cbl{margin-top:13px}.nto{margin-top:8px}
.nl{padding:5px 21px}dialog .nl{padding:0}.lm{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 13px;align-items:end;padding:13px 0;width:100%;text-align:left}.lm+.lm{border-top:1px solid var(--line)}.lm:hover b{color:var(--link)}.lm:active{opacity:.6}.lm b{font-weight:600;line-height:1.3}.lm small{display:block;font-size:.88rem;line-height:1.35;color:var(--mut)}.lm .v{font-size:.95rem;color:var(--mut);font-variant-numeric:tabular-nums;white-space:nowrap}.lm .v b{color:var(--ink);font-size:1.1rem}.lm .bar{grid-column:1/-1;height:8px}.lm.al .v b,.lm.al small{color:var(--red)}
.nu .li>button:first-child{padding:5px 0}.nu .li .rd{color:var(--link);width:var(--h);height:var(--h);position:relative}.nu .li .rd::after{content:"";position:absolute;inset:-3px}.li b em,.fd b em{font-style:normal;font-size:.75rem;font-weight:600;color:var(--link);border:1px solid currentColor;border-radius:99px;padding:1px 8px;margin-left:8px;vertical-align:1px}
.mac{padding:21px 8px 0;font-size:.88rem;line-height:1.45;color:var(--mut);text-align:center;font-variant-numeric:tabular-nums}
.nu2{display:grid;gap:0 13px}.nu2>div>.mo:first-child{margin-top:21px}
@container pg (min-width:800px){.nu2{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}.nu2>div>.mo:first-child{margin-top:0}}
.nfl{flex-wrap:nowrap;overflow-x:auto;gap:8px;margin:0 -21px;padding:5px 21px 13px!important;scrollbar-width:none}.nfl::-webkit-scrollbar{display:none}.nfl .ch{flex:none;white-space:nowrap}.nu .nfl{margin:0 -13px;padding-inline:13px!important}@media(min-width:700px){.nfl,.nu .nfl{flex-wrap:wrap;margin:0;padding-inline:0!important}}
.nu .find{margin:13px 0 8px}dialog .find{margin-bottom:8px}.esp{height:13px}.src{padding:21px 8px;font-size:.82rem;color:var(--mut)}.nvd{padding:21px 0}.nu .nvd{padding:34px 13px;text-align:center}.li.lnk{color:var(--link)}
.pk .tick .ic{color:inherit}dialog .find{padding-top:3px}.fd+.fd{border-top:1px solid var(--line)}.fd .mn{border:0;min-height:55px;padding:5px 0}#nual+.mn{margin-top:0}#nual .fam{padding:21px 0 5px}.po{padding:3px 0 13px}.po .stp{flex-wrap:nowrap;border:0;padding:13px 0 0}.po .chs{gap:13px 5px}.gr{position:relative;display:block}.gr input{width:5.5rem!important;padding-right:21px!important}.gr span{position:absolute;right:13px;top:50%;transform:translateY(-50%);color:var(--mut);font-size:.95rem}.gr input[aria-invalid]{border:2px solid var(--red)}.rg0{color:var(--red)!important}.fd .psr{padding-bottom:8px;margin-left:-8px}
.nal{margin-top:13px;font-weight:500}.nal.al{color:var(--red)}.db>.sm{margin-top:8px}.nex{margin-top:13px!important}.db .why{background:var(--soft)}.why small{line-height:1.3}.nps{margin-top:13px;gap:13px 5px}
.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:13px}.tw{grid-template-columns:repeat(auto-fit,minmax(8.75rem,1fr))}.nin{flex-wrap:nowrap;padding:5px 0}.nin>span:first-child,.nsw>span{flex:1 1 8rem}.nin>span>small,.nsw small{display:block;font-size:.82rem;line-height:1.35}.iv{position:relative;width:8.5rem}.iv input{padding-right:55px;font-weight:600;font-variant-numeric:tabular-nums;min-height:var(--h)}.iv input::placeholder{font-weight:400;color:var(--mut)}.iv>small{position:absolute;right:13px;top:50%;transform:translateY(-50%);color:var(--mut);font-size:.88rem;pointer-events:none}.iv input[aria-invalid]{border:2px solid var(--red)}.cg .nin{padding-left:13px}
.nsw{flex-wrap:nowrap;padding:8px 0;cursor:pointer}.nsw input{-webkit-appearance:none;appearance:none;width:51px;height:31px;border-radius:99px;background:var(--edge);position:relative;flex:none;margin:0;cursor:pointer;transition:background .2s}.nsw input::before{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgb(0 0 0/.3);transition:transform .2s}.nsw input:checked{background:var(--link)}.nsw input:checked::before{transform:translateX(20px)}.nsw input::after{content:"";position:absolute;inset:-8px}.db>.nsw:first-child{border-top:0}
.ns{margin:13px 0 0}.wk .gel,.cal .gel,.l3.gel{background:light-dark(#b5d9f8,#1f5078)!important;box-shadow:inset 0 0 0 1.5px var(--link)}.wk .gel{color:var(--ink)}.gl2{text-align:center;flex:none}.gl2 b{font-size:1.375rem}.gl2 small{display:block!important;font-size:.82rem!important}
.nu .pgh{flex-wrap:nowrap;gap:13px}.nu .pgh .fld{flex:0 1 auto;min-width:0;max-width:62%;text-overflow:ellipsis}.pd{padding:13px 8px 0}.pd .seg{max-width:none}.nu .pg .cv{margin-top:8px}.zo{fill:light-dark(#e3f2fe,#12304a)}.cv .ol{fill:var(--link);font-weight:500}.nln{fill:none;stroke:var(--blue);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
.lg{display:flex;flex-wrap:wrap;gap:5px 21px;padding:8px 8px 0;font-size:.88rem;color:var(--mut)}.lg:empty{display:none}.lg span{display:flex;align-items:center;gap:5px}.l1{width:21px;height:3px;border-radius:3px;background:var(--blue)}.l2{width:8px;height:8px;border-radius:50%;background:var(--edge);opacity:.7}.l3{width:13px;height:13px;border-radius:50%;background:var(--blue)}.cl3{justify-content:center;padding:13px 0 21px}
.nk{padding-inline:21px!important}.nk h2{margin-left:0!important}.nk>.sm{padding:3px 0 8px}.nk .vr{grid-template-columns:7.2rem minmax(0,1fr) 4.2rem}.nk .vr .bar{height:8px}
@media(max-width:359px){.gl2{display:none}.nu .pgh .fld{max-width:55%}.ng{gap:3px}}@media(min-width:900px){.pd{padding-inline:0}.nk{padding-inline:34px!important}.lg:not(.cl3){padding-inline:0}}
</style>`);

globalThis.NU={outils:{N,touch,seg,kd,dt,av,auj,dTx,nJ,pas,PER,jours,arr,main},page,draw,push,off:()=>why,cv:()=>[T1,draw,'#nur'],calm:()=>{if(late){late=false;if(vu())render()}},data:()=>N,load:o=>{put(o);fresh();for(const k of KN)for(const id in o[k]||{})if(N[k][id])touch(k,id)}};
charge();if(V.v==='nutrition')render();push();
})();
