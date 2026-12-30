/* Tension artérielle : mesures, moyennes et courbe, dans l'onglet Journal.
   Les mesures et le repère choisi sont enregistrés avec la nutrition : sur l'appareil et dans nutrition.json, dans le dépôt privé.
   Sans réglage, le repère est celui de l'Assurance maladie pour une mesure à la maison : moyenne sous 135/85.
   https://www.ameli.fr/assure/sante/bons-gestes/soins/prendre-tension-arterielle-domicile */
(()=>{
/* sans nutrition.js (fichier non chargé), le journal des séances marche quand même */
if(!globalThis.NU)return;
const{$,$$,h,f,uid,cl,pl,day,dfr,ic,I,say,midi,V,A,dlg,shut,toast,undo,render,go,logs,bad,setX}=APP,{N,touch,seg,kd,dt,av,auj,dTx,nJ,pas,PER,jours}=NU.outils;
const J864=864e5,REP=[135,85];
V.te={p:'30',a:null,b:null,n:14};

/* ---------- Données ---------- */
/* une prise : d heure, m mesures [systolique, diastolique, pouls ou null], une à trois à la suite */
let L0=null,sig='';
const prises=()=>{const s=Object.entries(N.t).map(([id,p])=>id+(p.u||0)).join();if(s!==sig||!L0){sig=s;L0=Object.entries(N.t).filter(([,p])=>p.m?.length&&p.d).map(([id,p])=>({id,d:p.d,m:p.m,...mo(p.m)})).sort((a,b)=>b.d-a.d)}return L0};
const moyV=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
/* moyenne de toutes les mesures, comme sur le relevé d'automesure */
const mo=m=>({s:moyV(m.map(x=>x[0])),i:moyV(m.map(x=>x[1])),p:moyV(m.map(x=>x[2]).filter(v=>v!=null)),n:m.length});
const mes=L=>L.flatMap(p=>p.m),entre=(a,b)=>prises().filter(p=>{const k=kd(p.d);return k>=a&&k<=b});
const rp=()=>{const r=N.r.tension;return r?.s>0&&r?.i>0?[r.s,r.i]:REP},perso=()=>!!N.r.tension?.s;
const R=Math.round,tx=m=>m.s==null?'–':R(m.s)+' / '+R(m.i),haut=m=>R(m.s)>=rp()[0]||R(m.i)>=rp()[1],alerte=m=>m.s>=180||m.i>=110;
const hr=d=>{const t=new Date(d);return t.getHours()+'\u00a0h\u00a0'+String(t.getMinutes()).padStart(2,'0')},mom=d=>{const t=new Date(d).getHours();return t>=4&&t<12?'m':t>=17||t<4?'s':''};
const bornes=()=>{const t=auj();if(V.te.p!=='x')return[av(t,1-V.te.p),t];const a=V.te.a||av(t,-89),b=V.te.b||t;return a<=b?[a,b]:[b,a]};
const maj1=x=>x.replace(/^./,c=>c.toUpperCase());

/* ---------- Écran ---------- */
const hero=()=>{const t=auj(),P=prises(),m=mo(mes(entre(av(t,-6),t))),q=mo(mes(entre(av(t,-13),av(t,-7)))),[S,D]=rp();
  if(!P.length)return`<section class="tile teh"><h2>Suis ta tension</h2><p class="mut">Note tes mesures : le carnet calcule tes moyennes, matin et soir, et trace la courbe.</p><button class="b" data-a="teNew">Ajouter une mesure</button></section>`;
  if(!m.n){const d=P[0];return`<section class="tile teh"><small>Dernière mesure, ${dfr(d.d,{day:'numeric',month:'long'})}</small><b class="big">${tx(d)}</b><p class="mut">Rien depuis 7 jours.</p><button class="b" data-a="teNew">Ajouter une mesure</button></section>`}
  const ht=haut(m),ds=q.n?R(m.s)-R(q.s):0,di=q.n?R(m.i)-R(q.i):0,sg=v=>v>0?'+'+v:v<0?'−'+-v:'0';
  return`<section class="tile teh"><small>Moyenne sur 7 jours</small><b class="big" aria-label="${R(m.s)} sur ${R(m.i)} millimètres de mercure">${tx(m)}</b><small>mmHg${m.p!=null?` · pouls ${R(m.p)}`:''} · ${pl(m.n,'mesure')}</small>
  <p class="tee${ht?' al':''}">${ht?'<span aria-hidden="true">▲</span>':ic(I.ok)}<span>${(ht?['Au-dessus du repère','Au-dessus de ton repère']:['Sous le repère','Sous ton repère'])[+perso()]} de ${S} / ${D}</span></p>
  ${q.n?`<p class="mut sm">${ds||di?`${sg(ds)} / ${sg(di)} par rapport aux 7 jours d’avant`:'Comme les 7 jours d’avant'}</p>`:m.n<12?'<p class="mut sm">Encore peu de mesures. Vise 3 mesures matin et soir, 3 jours de suite.</p>':''}
  <button class="b" data-a="teNew">Ajouter une mesure</button></section>`};
const stats=()=>{const[a,b]=bornes(),P=entre(a,b);if(!P.length)return'';const M=mes(P),m=mo(M),x=q=>mo(mes(P.filter(p=>mom(p.d)===q))),mt=x('m'),so=x('s'),[S,D]=rp(),ok=M.filter(v=>v[0]<S&&v[1]<D).length,mm=i=>[Math.min(...M.map(v=>v[i])),Math.max(...M.map(v=>v[i]))],[s0,s1]=mm(0),[d0,d1]=mm(1),l=(n,v,u)=>`<p><span>${n}</span><span>${v}${u?` <small>${u}</small>`:''}</span></p>`;
  return`<div class="tes">${mt.n?l('Matin',tx(mt),pl(mt.n,'mesure')):''}${so.n?l('Soir',tx(so),pl(so.n,'mesure')):''}${l('Systolique, min et max',s0+' à '+s1)}${l('Diastolique, min et max',d0+' à '+d1)}${m.p!=null?l('Pouls moyen',R(m.p)):''}${l(`Mesures sous ${S} / ${D}`,ok+' sur '+M.length)}</div>`};
const liste=()=>{const P=prises(),L=P.slice(0,V.te.n);if(!L.length)return'';let k0='';
  return`<h2 class="mo">Mesures</h2><div class="gr0">${L.map(p=>{const k=kd(p.d),t=k!==k0?(nJ(k)||maj1(dTx(k))):'';k0=k;return`<button class="li te" data-a="teMod" data-x="${p.id}"><span>${t?`<b>${t}</b>`:''}<span class="sm mut">${hr(p.d)}${p.n>1?' · '+p.n+' mesures':''}</span></span><span class="tev${haut(p)?' al':''}"><b>${haut(p)?'<span aria-hidden="true">▲ </span><span class="vh">au-dessus du repère : </span>':''}${tx(p)}</b><small>${p.p!=null?R(p.p)+' bpm':''}</small></span>${ic(I.chev)}</button>`}).join('')}</div>${P.length>L.length?'<button class="add" style="margin-top:13px" data-a="tePlus">Mesures plus anciennes</button>':''}`};
const page=jr=>{const[a,b]=bornes();return seg('teO',V.jo,[['s','Séances'],...(globalThis.ES?[['e','Escalade']]:[]),['t','Tension']],'Journal')+(V.jo==='e'&&globalThis.ES?ES.suivi():V.jo!=='t'?`<div class="tej">${jr()}</div>`:`<div class="nu"><div class="nu2 te2"><div>${hero()}</div>${prises().length?`<section class="pg"><div class="pgh"><h2>Évolution</h2></div><div class="pd">${seg('tePer',V.te.p,PER,'Période')}${V.te.p==='x'?`<div class="two tw"><label class="fl"><span>Du</span><input class="fld" type="date" id="tea" value="${day(dt(a))}" max="${day(Date.now())}"></label><label class="fl"><span>Au</span><input class="fld" type="date" id="teb" value="${day(dt(b))}" max="${day(Date.now())}"></label></div>`:''}</div><p class="cr" id="ter"></p><svg class="cv" id="tev" role="img" tabindex="0"></svg><p class="lg" id="tel"></p>${stats()}</section>`:''}<div>${liste()}<div class="gr0 teb"><button class="li" data-a="teAide"><span><b>Bien mesurer sa tension</b></span>${ic(I.chev)}</button><button class="li" data-a="teRep"><span><b>Repère</b></span><span class="mut">${rp().join(' / ')}</span>${ic(I.chev)}</button>${prises().length?`<button class="li" data-a="teCsv"><span><b>Exporter pour mon médecin</b><span class="sm mut">Tableau CSV de toutes les mesures</span></span>${ic(I.chev)}</button>`:''}</div></div></div></div>`)};

/* ---------- Courbe ---------- */
/* systolique et diastolique sur la même échelle. 7 jours : chaque prise, reliée. Jusqu'à 90 jours : prises pâles et moyenne sur 7 jours. Au-delà : une moyenne par semaine. */
let C=null;
function draw(){
  const v=$('#tev');if(!v||V.v!=='journal'||V.jo!=='t')return;const[a,b]=bornes(),J=jours(a,b),bx=v.getBoundingClientRect(),W=Math.max(240,bx.width||340),H=bx.height||240,sem=J.length>90,c7=J.length<=7,t0=+midi(dt(a))-J864/2,t1=t0+J.length*J864,P=entre(a,b).reverse(),[S,D]=rp(),key=a+b;
  if(!C||C.key!==key)C={key,i:null};
  if(!P.length){v.style.display='none';v.innerHTML='';C.x=null;C.pts=[];$('#tel').innerHTML='';$('#ter').innerHTML='<span class="mut">Aucune mesure sur cette période.</span>';return}
  v.style.display='';
  let ln,pts;
  if(sem){ln=[];for(let i=0;i<J.length;i+=7){const e=J[Math.min(J.length-1,i+6)],m=mo(mes(P.filter(p=>kd(p.d)>=J[i]&&kd(p.d)<=e)));ln.push(m.n?{...m,t:(+dt(J[i])+ +dt(e))/2,k:J[i]}:null)}pts=ln.filter(Boolean)}
  else{ln=c7?P.map(p=>({...p,t:p.d})):J.map(k=>{const x=av(k,-6),m=mo(mes(prises().filter(p=>{const q=kd(p.d);return q>=x&&q<=k})));return m.n?{...m,t:+dt(k),k}:null});pts=P.map(p=>({...p,t:p.d}))}
  const al=[...pts,...ln.filter(Boolean)],y0=Math.floor((Math.min(D,...al.map(p=>p.i))-4)/10)*10,y1=Math.ceil((Math.max(S,...al.map(p=>p.s))+4)/10)*10,sp=Math.max(10,pas(y1-y0,5)),L=39,Rr=55,TT=13,BB=26,X=t=>L+Math.min(1,Math.max(0,(t-t0)/(t1-t0)))*(W-L-Rr),Y=y=>TT+(y1-y)/(y1-y0)*(H-TT-BB),n1=x=>x.toFixed(1);
  let g='';for(let y=Math.ceil(y0/sp)*sp;y<=y1;y+=sp)g+=`<line x1="${L}" x2="${W-Rr}" y1="${n1(Y(y))}" y2="${n1(Y(y))}" stroke="var(--line)"/><text x="${L-8}" y="${n1(Y(y)+4)}" text-anchor="end">${y}</text>`;
  for(const y of[S,D])g+=`<line x1="${L}" x2="${W-Rr}" y1="${n1(Y(y))}" y2="${n1(Y(y))}" stroke="var(--edge)" stroke-width="1.5" stroke-dasharray="5 3"/>`;
  for(const[q,c]of[['s','ts'],['i','ti']]){
    if(!c7&&!sem)g+=pts.map(p=>`<circle class="${c}" cx="${n1(X(p.t))}" cy="${n1(Y(p[q]))}" r="3" opacity=".35"/>`).join('');
    let run=[];const fl=()=>{if(run.length>1)g+=`<polyline class="tl ${c}" points="${run.map(p=>n1(X(p.t))+','+n1(Y(p[q]))).join(' ')}"/>`;else if(run.length&&!c7)g+=`<circle class="${c}" cx="${n1(X(run[0].t))}" cy="${n1(Y(run[0][q]))}" r="3"/>`;run=[]};
    for(const p of ln)p?run.push(p):fl();fl();if(c7)g+=pts.map(p=>`<circle class="${c}" cx="${n1(X(p.t))}" cy="${n1(Y(p[q]))}" r="4.500" stroke="var(--soft)" stroke-width="2"/>`).join('')}
  C.pts=pts;C.x=pts.map(p=>X(p.t));if(C.i!=null)C.i=Math.min(C.i,pts.length-1);const la=C.i!=null?pts[C.i]:ln.filter(Boolean).at(-1);
  if(C.i!=null)g+=`<line x1="${n1(X(la.t))}" x2="${n1(X(la.t))}" y1="${TT}" y2="${H-BB}" stroke="var(--edge)"/>`;
  for(const[q,c]of[['s','ts'],['i','ti']])g+=`<circle class="${c}" cx="${n1(X(la.t))}" cy="${n1(Y(la[q]))}" r="6.500" stroke="var(--soft)" stroke-width="2"/>`;
  /* marge de droite : nom de la courbe, et repère écarté s'il tombe dessus */
  const nm=C.i==null?la:ln.filter(Boolean).at(-1);for(const[q,n,r]of[['s','Sys',S],['i','Dia',D]]){const y=Y(nm[q]),z=Y(r);let w=z;if(Math.abs(w-y)<15)w=y+(z<y?-15:15);g+=`<text class="lv" x="${W-Rr+8}" y="${n1(y+5)}">${n}</text><text x="${W-Rr+8}" y="${n1(w+4)}">${r}</text>`}
  const dd={day:'numeric',month:'short',...(J.length>300?{year:'2-digit'}:{})};g+=`<text x="${L}" y="${H-5}">${dTx(a,dd)}</text><text x="${W-Rr}" y="${H-5}" text-anchor="end">${dTx(b,dd)}</text>`;
  v.setAttribute('viewBox',`0 0 ${W} ${H}`);v.innerHTML=g;
  const m=mo(mes(P));$('#ter').innerHTML=C.i==null?`<b>${tx(m)}</b> en moyenne<br><span class="mut sm">${pl(m.n,'mesure')}</span>`:`<b>${tx(la)}</b>${la.p!=null?` · pouls ${R(la.p)}`:''}<br><span class="mut sm">${sem?'Semaine du '+dTx(la.k,{day:'numeric',month:'long'})+', '+pl(la.n,'mesure'):maj1(dfr(la.d,{weekday:'long',day:'numeric',month:'long'}))+', '+hr(la.d)}</span>`;
  v.setAttribute('aria-label',`Courbe de la tension. Moyenne ${R(m.s)} sur ${R(m.i)}, ${pl(m.n,'mesure')}. Flèches gauche et droite pour parcourir.`);
  $('#tel').innerHTML=(sem?'<span><i class="l1"></i>Moyenne de chaque semaine</span>':c7?'':'<span><i class="l1"></i>Moyenne sur 7 jours</span><span><i class="l2"></i>Chaque prise</span>')+`<span><i class="lr"></i>Repère</span>`}

/* ---------- Ajouter, corriger ---------- */
let F=null;
const loc=d=>{const t=new Date(d-new Date(d).getTimezoneOffset()*6e4);return t.toISOString().slice(0,16)};
const lig=(v,j)=>`<div class="ter" role="group" aria-label="Mesure ${j+1}"><span>${j+1}</span>${[['s','Systolique',v[0]],['d','Diastolique',v[1]],['p','Pouls',v[2]]].map(([k,n,x])=>`<input class="fld" id="te-${k}${j}" data-te="${k}" inputmode="numeric" autocomplete="off" value="${x??''}" aria-label="${n}, mesure ${j+1}" aria-describedby="tee">`).join('')}</div>`;
const lire=()=>F.m.map((_,j)=>['s','d','p'].map(k=>$('#te-'+k+j).value.trim()));
const effort=d=>[...logs(),...Object.values(N.g)].some(l=>l.d<=d&&(l.f?d-l.f<18e5&&l.f>l.d:d-l.d<144e5)),tard=()=>{const d=+new Date($('#ted').value);$('#tex').textContent=effort(d)?'Tu as fait une séance dans les 30 dernières minutes : cette mesure peut être faussée.':''};
const form=()=>{const x={dirty:false,foot:'<button class="g" data-a="ferme" data-x="2">Annuler</button><button class="b" data-a="teOk">Enregistrer</button>'};F.x=x;
  dlg(2,F.id?'Mesure':'Nouvelle mesure',`<label class="fl" style="margin-top:0"><span>Date et heure</span><input class="fld" type="datetime-local" id="ted" value="${loc(F.d)}" max="${loc(Date.now()+6e4)}"></label><p class="mut sm" id="tex"></p>
  <div class="ter teh0" aria-hidden="true"><span></span><span>Systolique</span><span>Diastolique</span><span>Pouls</span></div><div id="teg">${F.m.map(lig).join('')}</div><p class="er" id="tee"></p><button class="mn lnk" data-a="teLig"${F.m.length>2?' hidden':''}><span>Ajouter une mesure à la suite</span></button>${F.id?'<button class="mn dg" data-a="teDel"><span>Supprimer</span></button>':''}`,`<button class="b" data-a="teOk">Enregistrer</button>`,x);tard()};
/* 12/8 se lit 120/80 */
const val=(s,d)=>s<=26&&d<=16?[s*10,d*10]:[s,d],nb=t=>/^\d{1,3}([.,]\d)?$/.test(t)?+t.replace(',','.'):NaN;
const conseil=m=>{const M1=m.at(-1);if(!alerte({s:M1[0],i:M1[1]}))return false;
  dlg(2,'Tension très élevée',`<p><b style="font-weight:600">${M1[0]} / ${M1[1]}</b> est enregistré.</p><p style="margin-top:13px">Reste assis au calme 5 minutes, puis mesure encore. Si elle reste aussi haute, contacte un médecin aujourd’hui.</p><p style="margin-top:13px"><b style="font-weight:600">Appelle le 15 tout de suite</b> si tu as mal à la poitrine, du mal à respirer, un mal de tête brutal, un trouble de la vue ou de la parole, ou une faiblesse d’un côté du corps.</p>`,'<a class="g tel" href="tel:15">Appeler le 15</a><button class="b" data-a="teNew">Mesurer encore</button>');return true};
Object.assign(A,{
  teO:x=>{V.jo=x;go('journal')},
  tePer:x=>{V.te.p=x;C=null;render()},tePlus:()=>{V.te.n+=30;render()},
  teNew:()=>{const n=Math.min(3,Math.max(1,prises()[0]?.m.length||1));F={id:null,d:Date.now(),m:Array.from({length:n},()=>[])};form();$('#te-s0').focus({preventScroll:true})},
  teMod:id=>{const p=N.t[id];if(!p)return;F={id,d:p.d,m:cl(p.m)};form()},
  teLig:()=>{const v=lire();F.m=[...v,[]];$('#teg').innerHTML=F.m.map(lig).join('');$('#d2 [data-a=teLig]').hidden=F.m.length>2;$('#te-s'+(F.m.length-1)).focus()},
  teDel:()=>{const id=F.id,o=N.t[id];delete N.t[id];touch('t',id);F.x.dirty=false;setX(null);shut(2);render();undo('Mesure supprimée',()=>{N.t[id]=o;touch('t',id);render()})},
  teOk:()=>{const d=+new Date($('#ted').value),m=[],e=(t,k)=>bad('#tee',t,'#te-'+k);if(!d||d>Date.now()+12e4)return bad('#tee','Choisis une date passée.','#ted');
    for(const[j,r]of lire().entries()){if(!r[0]&&!r[1]&&!r[2])continue;let s=nb(r[0]),i=nb(r[1]);const p=r[2]?nb(r[2]):null;if(!r[0]||Number.isNaN(s))return e('Note la systolique, le plus grand chiffre.','s'+j);if(!r[1]||Number.isNaN(i))return e('Note la diastolique, le plus petit chiffre.','d'+j);[s,i]=val(s,i).map(R);
      if(s<60||s>260)return e('La systolique doit être entre 60 et 260.','s'+j);if(i<30||i>160)return e('La diastolique doit être entre 30 et 160.','d'+j);if(i>=s)return e('La systolique doit dépasser la diastolique.','d'+j);if(p!=null&&!(p>=30&&p<=220))return e('Le pouls doit être entre 30 et 220.','p'+j);m.push([s,i,p])}
    if(!m.length)return e('Note au moins une mesure.','s0');const id=F.id||uid(),nv=!F.id;N.t[id]={...N.t[id],d,m};touch('t',id);F.x.dirty=false;setX(null);shut(2);C=null;render();if(!nv||!conseil(m))toast(nv?`${tx(mo(m))} enregistré.`:'Mesure modifiée.')},
  teRep:()=>{const[S,D]=rp();dlg(2,'Repère',`<p class="mut">À la maison, une moyenne est normale sous 135 / 85 selon l’Assurance maladie. Si ton médecin t’a donné une autre cible, note-la ici.</p><div class="two"><label class="fl"><span>Systolique</span><input class="fld" id="ters" inputmode="numeric" autocomplete="off" value="${S}" aria-describedby="tere"></label><label class="fl"><span>Diastolique</span><input class="fld" id="terd" inputmode="numeric" autocomplete="off" value="${D}" aria-describedby="tere"></label></div><p class="er" id="tere" style="margin-top:8px"></p>${perso()?'<button class="mn lnk" data-a="teRep0"><span>Revenir à 135 / 85</span></button>':''}`,'<button class="b" data-a="teRepOk">Enregistrer</button>')},
  teRep0:()=>{delete N.r.tension;touch('r','tension');shut(2);render()},
  teRepOk:()=>{const s=nb($('#ters').value.trim()),i=nb($('#terd').value.trim());if(!(s>=80&&s<=200))return bad('#tere','La systolique doit être entre 80 et 200.','#ters');if(!(i>=40&&i<s))return bad('#tere','La diastolique doit être entre 40 et la systolique.','#terd');if(s===REP[0]&&i===REP[1])delete N.r.tension;else N.r.tension={s:R(s),i:R(i)};touch('r','tension');shut(2);render();toast('Repère enregistré.')},
  teAide:()=>dlg(2,'Bien mesurer sa tension',`<ul class="teu"><li><b>3 mesures le matin</b>, avant le petit-déjeuner, et <b>3 le soir</b>, avant le coucher, à 1 ou 2 minutes d’intervalle.</li><li><b>3 jours de suite</b>, avant un rendez-vous ou quand tu veux une moyenne fiable.</li><li>Pas de sport, de tabac, de café ni de repas dans les 30 minutes d’avant.</li><li>Assis au calme 3 à 5 minutes, dos soutenu, jambes décroisées, pieds à plat.</li><li>Bras nu posé sur une table, brassard à hauteur du cœur, toujours le même bras, sans parler.</li></ul><p class="mut sm">C’est la moyenne qui compte, pas une mesure isolée. Elle ne remplace pas l’avis de ton médecin.</p><a class="mn lnk" href="https://www.ameli.fr/assure/sante/bons-gestes/soins/prendre-tension-arterielle-domicile" target="_blank" rel="noopener"><span>Source : ameli.fr</span>${ic(I.chev)}</a>`,'<button class="b" data-a="ferme" data-x="2">OK</button>'),
  teCsv:()=>{const P=[...prises()].reverse();if(!P.length)return toast('Aucune mesure.');A.exporter('csv','\ufeff'+[['Date','Heure','Moment','Mesure','Systolique (mmHg)','Diastolique (mmHg)','Pouls'],...P.flatMap(p=>p.m.map((m,j)=>[day(p.d),loc(p.d).slice(11),{m:'Matin',s:'Soir'}[mom(p.d)]||'Journée',j+1,m[0],m[1],m[2]??'']))].map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n'),'tension')}
});
document.addEventListener('input',e=>{const t=e.target,k=t.dataset?.te;
  if(k&&F){F.x.dirty=true;$('#tee').textContent='';/* champ complet : on passe au suivant tout seul */
    if(e.inputType&&!/^delete/.test(e.inputType)&&t.selectionStart===t.value.length&&(k==='s'?/^([12]\d\d|[6-9]\d)$/:/^(1\d\d|[3-9]\d)$/).test(t.value)){const a=$$('#teg input'),n=a[a.indexOf(t)+1];if(n&&!n.value)n.focus()}}
  else if(t.id==='ted'&&F){F.x.dirty=true;tard()}});
document.addEventListener('change',e=>{const t=e.target;if((t.id==='tea'||t.id==='teb')&&t.value){V.te[t.id==='tea'?'a':'b']=t.value.replace(/-/g,'');C=null;render()}});

/* ---------- Style ---------- */
document.body.insertAdjacentHTML('beforeend',`<style>
body[data-v=journal] #main>.seg{margin-bottom:13px}.tej>.mo:first-child{margin-top:0}
.teh{padding:21px;text-align:center}.teh h2{font-size:1.75rem;margin-bottom:8px}.teh>small{display:block;font-size:.95rem;color:var(--mut)}.teh .big{display:block;margin:8px 0 5px;font-weight:600;font-size:3.4rem;line-height:1;letter-spacing:-.05em;font-variant-numeric:tabular-nums}.teh .b{margin-top:21px;min-height:48px;padding-inline:34px;font-weight:600}
.tee{display:flex;align-items:center;justify-content:center;gap:5px;margin:13px 0 3px;font-weight:500;color:var(--link)}.tee.al{color:var(--red)}.tee .ic{width:1.1rem;height:1.1rem;stroke-width:2.4}
.tes{margin:21px 8px 0;border-top:1px solid var(--line)}.tes p{display:flex;align-items:baseline;justify-content:space-between;gap:13px;padding:8px 0;border-bottom:1px solid var(--line);font-size:.95rem;line-height:1.35}.tes p:last-child{border:0;padding-bottom:0}.tes p>span:last-child{flex:none;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}.tes small{font-weight:400;color:var(--mut);font-size:.88rem}
.li.te>span:first-child{flex:1}.tev{text-align:right;font-variant-numeric:tabular-nums}.li .tev b{font-weight:600}.tev small{display:block;font-size:.88rem;color:var(--mut)}.tev.al b{color:var(--red)}.teb{margin-top:21px}
.cv .ts{fill:var(--blue)}.cv .ti{fill:light-dark(#0b5fa5,#a8d8ff)}.cv .tl{fill:none;stroke-width:3;stroke-linejoin:round;stroke-linecap:round}.cv .tl.ts{stroke:var(--blue)}.cv .tl.ti{stroke:light-dark(#0b5fa5,#a8d8ff)}.lr{width:21px;border-top:2px dashed var(--edge)}
.ter{display:grid;grid-template-columns:21px repeat(3,minmax(0,1fr));gap:8px;align-items:center;margin-bottom:8px}.ter>span:first-child{color:var(--mut);font-weight:600;text-align:center}.ter input{text-align:center;font-size:1.3rem;font-weight:600;min-height:55px;padding:0 3px;font-variant-numeric:tabular-nums}.teh0{margin:21px 0 5px;font-size:.88rem;color:var(--mut);text-align:center}#tex:not(:empty){margin-top:8px}#tee:not(:empty){margin:5px 0 8px}
.teu{margin:0;padding-left:21px}.teu li{margin-bottom:8px}.teu b{font-weight:600}.teu+.sm{margin:13px 0}.tel{display:grid;place-items:center;text-decoration:none;color:inherit}
@media(min-width:700px){.teh{padding:34px}}@media(min-width:900px){.tes{margin-inline:0}}
@container pg (min-width:800px){.te2{grid-template-rows:auto 1fr}.te2>.pg{margin-top:0;grid-column:2;grid-row:1/span 2}.te2>div>.mo:first-child{margin-top:21px}}
</style>`);
globalThis.TE={page,draw,cv:()=>[C,draw,'#ter']};
if(V.v==='journal')render();
})();
