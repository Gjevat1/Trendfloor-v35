/* Trendfloor – Räume & Flächen (raum.js)
   Pro Projekt: Auftragsmengen (Soll) und Räume mit Arbeit und m². Vergleicht Auftrag und Planung. */
const Raum=(()=>{
const KEY='tf_raum_v1',ARTEN=['Vinyl','Laminat','Parkett','Schleifen','Versiegeln','Spachteln','PVC','Teppich','Sockelleisten','Sonstiges'],
RAEUME=['Vorraum','Abstellraum','Küche','Wohnzimmer','Schlafzimmer','Kinderzimmer 1','Kinderzimmer 2','Esszimmer','Bad','WC','Gang','Büro'];
let R={p:{},arten:ARTEN.slice()},root,titleEl,S={q:'',pid:null,ed:null,so:null,note:'',embed:false};
try{R=Object.assign(R,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
R.p=R.p||{};R.arten=(R.arten&&R.arten.length)?R.arten:ARTEN.slice();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(R))}catch(e){alert('Speichern nicht möglich!')}};
const Z=()=>Zeit.data(),p2=n=>String(n).padStart(2,'0'),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num=t=>{const x=parseFloat(String(t).replace(',','.'));return isFinite(x)?x:0},r2=x=>Math.round(x*100)/100,fmt=n=>(Math.round(n*100)/100).toFixed(2).replace('.',',').replace(/,00$/,'').replace(/(,\d)0$/,'$1');
const pname=p=>[p.name,p.addr].filter(Boolean).join(', ');
const P=id=>R.p[id]||(R.p[id]={soll:[],z:[],note:''});
/* Summen pro Arbeit */
function sums(id){const d=P(id),m={};const g=a=>m[a]||(m[a]={art:a,soll:0,hasSoll:false,plan:0,ok:0});
d.soll.forEach(s=>{const x=g(s.art);x.soll+=num(s.m2);x.hasSoll=true});d.z.forEach(z=>{const x=g(z.art),v=num(z.m2);x.plan+=v;if(z.ok)x.ok+=v});
return Object.values(m).sort((a,b)=>(b.hasSoll-a.hasSoll)||a.art.localeCompare(b.art))}
const rest=x=>{const r=r2(x.soll-x.plan);return!x.hasSoll?{t:'kein Auftragswert',c:'#5b6572'}:Math.abs(r)<0.005?{t:'✔ passt genau',c:'#2e8b3e'}:r>0?{t:'noch '+fmt(r)+' m² offen',c:'#c07a00'}:{t:fmt(-r)+' m² mehr als im Auftrag',c:'#c0392b'}};
/* Ansicht */
function detail(p){const d=P(p.id),sm=sums(p.id),tot=r2(d.z.reduce((a,z)=>a+num(z.m2),0)),ok=r2(d.z.filter(z=>z.ok).reduce((a,z)=>a+num(z.m2),0));
return`<div class="zc">${S.embed?'<b style="font-size:1.05rem;margin-top:6px">📐 Räume &amp; Flächen</b>':'<div class="zcard"><b>Kunde:</b> '+esc(p.client||'')+'<br><b>Objektnr.:</b> '+esc(p.nr||'')+'<br><b>BVH:</b> '+esc(pname(p))+'</div>'}
<div class="zcard"><b>Auftrag und Planung</b>${sm.length?sm.map(x=>{const r=rest(x);return`<button class="li" data-a="rm-sedit" data-art="${esc(x.art)}" style="margin-top:6px;border:1px solid #e3e7ec;border-radius:10px"><b>${esc(x.art)}</b><br><small>Auftrag ${x.hasSoll?fmt(x.soll)+' m²':'–'} · geplant ${fmt(x.plan)} m² · erledigt ${fmt(x.ok)} m²</small><br><small style="color:${r.c};font-weight:700">${r.t}</small></button>`}).join(''):'<br><small>Noch nichts eingetragen. Trage die Auftragsmengen ein, zum Beispiel „Vinyl 25,71 m²“.</small>'}
<button class="zb l" style="height:44px;width:100%;margin-top:8px" data-a="rm-sadd">＋ Auftragsmenge (aus dem Auftrag)</button></div>
<div class="zcard"><b>Räume</b> <small>(☐ antippen = erledigt, Zeile antippen = bearbeiten)</small>${d.z.length?d.z.map((z,i)=>`<div class="zrow" style="margin-top:6px"><button class="zb ${z.ok?'g':'l'}" data-a="rm-ok" data-i="${i}" style="width:44px;padding:0">${z.ok?'☑':'☐'}</button><button class="li" data-a="rm-edit" data-i="${i}" style="flex:1;border:1px solid #e3e7ec;border-radius:10px"><b>${esc(z.raum)}</b> · ${esc(z.art)}<br><small>${fmt(num(z.m2))} m²${z.note?' · '+esc(z.note):''}</small></button></div>`).join('')+`<div style="margin-top:8px"><b>Gesamt ${fmt(tot)} m²</b> <small>· erledigt ${fmt(ok)} m²</small></div>`:'<br><small>Noch keine Räume. Mit „＋ Raum / Fläche“ beginnen.</small>'}</div>
<button class="zb g" style="height:54px" data-a="rm-add">＋ Raum / Fläche</button>
<div class="zcard"><b>Notizen zum Auftrag</b><small> (Termin, Schlüssel, Hinweise)</small><textarea id="rm-note" rows="4" style="width:100%;box-sizing:border-box;margin-top:6px;font:inherit;padding:8px;border:1px solid #b9c4d2;border-radius:10px">${esc(d.note)}</textarea></div>
${S.pid==='neu'?'<div class="zcard"><small>Das PDF gibt es, sobald das Projekt gespeichert ist.</small></div>':'<button class="zb" style="height:50px" data-a="rm-pdf">📄 Raumliste als PDF senden</button>'}${S.note?'<div class="zcard"><small>'+esc(S.note)+'</small></div>':''}</div>`}
function view(){if(S.pid){const p=S.pid==='neu'?{id:'neu'}:Z().projects.find(x=>x.id==S.pid);if(p)return detail(p)}
const q=S.q.toLowerCase(),L=Z().projects.filter(p=>!p.kind&&!p.done&&(pname(p)+' '+p.nr+' '+p.client).toLowerCase().includes(q));
return`<div class="zc"><input id="rm-q" placeholder="🔍 Projekt suchen" value="${esc(S.q)}">${L.map(p=>{const d=R.p[p.id],n=d?d.z.length:0,t=d?r2(d.z.reduce((a,z)=>a+num(z.m2),0)):0;return`<button class="zh" data-a="rm-open" data-i="${p.id}"><span class="zn" style="text-align:left">${esc(pname(p))}<br><small>${esc(p.nr||'')} ${esc(p.client||'')}</small></span><small>${n?n+' Zeilen · '+fmt(t)+' m²':''}</small><span>›</span></button>`}).join('')||'<div class="zcard">Keine offenen Projekte. Projekte legst du in der Zeiterfassung an.</div>'}</div>`}
function dlg(){if(S.so){const s=S.so;return`<div class="mo"><div class="mb"><b>${s.id?'Auftragsmenge bearbeiten':'Auftragsmenge'}</b><label>Arbeit</label>${artSel('rm-sart',s.art)}<label>Menge laut Auftrag (m²)</label><input id="rm-sm2" inputmode="decimal" placeholder="z. B. 25,71" value="${esc(s.m2)}"><div class="zrow" style="margin-top:12px"><button class="zb l" data-a="rm-x">Abbrechen</button><button class="zb g" style="flex:1" data-a="rm-ssave">Speichern</button></div>${s.id?'<button class="zb r" style="margin-top:8px;width:100%" data-a="rm-sdel">Löschen</button>':''}</div></div>`}
const e=S.ed;if(!e)return'';const z=e.z,rs=[...new Set(RAEUME.concat(P(S.pid).z.map(x=>x.raum)))];
return`<div class="mo"><div class="mb"><b>${e.i<0?'Neue Fläche':'Fläche bearbeiten'}</b><label>Raum</label><input id="rm-raum" list="rm-rl" autocomplete="off" placeholder="z. B. Küche" value="${esc(z.raum)}"><datalist id="rm-rl">${rs.map(r=>`<option value="${esc(r)}">`).join('')}</datalist><label>Arbeit</label>${artSel('rm-art',z.art)}<label>Fläche (m²)</label><input id="rm-m2" inputmode="decimal" placeholder="z. B. 12,5" value="${esc(z.m2)}"><label>Notiz (optional)</label><input id="rm-zn" placeholder="z. B. alter Boden abbrechen" value="${esc(z.note||'')}"><div class="zrow" style="margin-top:12px"><button class="zb l" data-a="rm-x">Abbrechen</button><button class="zb g" style="flex:1" data-a="rm-save">Speichern</button></div>${e.i<0?'<button class="zb" style="margin-top:8px;width:100%" data-a="rm-save2">Speichern + nächster Raum</button>':'<button class="zb r" style="margin-top:8px;width:100%" data-a="rm-del">Löschen</button>'}</div></div>`}
const artSel=(id,v)=>`<select id="${id}" style="font:inherit;padding:10px;border:1px solid #b9c4d2;border-radius:10px;width:100%"><option value="">– wählen –</option>${[...new Set(R.arten.concat(v?[v]:[]))].map(a=>`<option ${a===v?'selected':''}>${esc(a)}</option>`).join('')}<option value="__neu">＋ Neue Arbeit …</option></select>`;
function render(){root.firstChild.innerHTML=view()+dlg();if(titleEl&&!S.embed)titleEl.textContent='Räume & Flächen'}
/* PDF */
function pdf(p){const{jsPDF}=window.jspdf,D=Z(),d=new jsPDF({unit:'mm',format:'a4'}),dd=P(p.id),X=10,W=190,n=new Date(),RH=7.2;
d.setFont('helvetica','normal');d.setFontSize(9);d.text('B.T.S.-Trendfloor Raumausstattungs-GmbH · Auenweg 35, 9500 Villach',X,12);d.setFont('helvetica','bold');d.setFontSize(22);d.text('RAUMLISTE',X,26);
d.setFontSize(10.5);d.text('Kunde:',X,38);d.text('Objektnr.:',X,45);d.text('BVH:',X,52);d.setFont('helvetica','normal');d.text(p.client||'',X+28,38);d.text(p.nr||'',X+28,45);d.text([p.name,p.addr].filter(Boolean).join(', '),X+28,52);
let y=62;const line=(a,b,c,e,bold)=>{d.setFont('helvetica',bold?'bold':'normal');d.setFontSize(10);d.text(d.splitTextToSize(String(a),80)[0]||'',X+2,y+5);d.text(String(b),X+84,y+5);d.text(String(c),X+144,y+5,{align:'right'});d.text(String(e),X+188,y+5,{align:'right'});d.setLineWidth(.2);d.line(X,y+RH,X+W,y+RH);y+=RH};
const pg=()=>{if(y>270){d.addPage();y=14}};
d.setFillColor(230,235,241);d.rect(X,y,W,RH,'F');line('Raum','Arbeit','m²','erledigt',true);
dd.z.forEach(z=>{pg();line(z.raum+(z.note?' ('+z.note+')':''),z.art,fmt(num(z.m2)),z.ok?'ja':'',false)});
y+=8;pg();d.setFont('helvetica','bold');d.setFontSize(11);d.text('Auftrag und Planung',X,y+4);y+=7;d.setFillColor(230,235,241);d.rect(X,y,W,RH,'F');line('Arbeit','Auftrag (m²)','geplant (m²)','erledigt (m²)',true);
sums(p.id).forEach(x=>{pg();line(x.art,x.hasSoll?fmt(x.soll):'–',fmt(x.plan),fmt(x.ok),false)});
if(dd.note){y+=8;pg();d.setFont('helvetica','bold');d.setFontSize(11);d.text('Notizen',X,y+4);y+=7;d.setFont('helvetica','normal');d.setFontSize(10);d.splitTextToSize(dd.note,W).forEach(t=>{pg();d.text(t,X,y+4);y+=5})}
d.setFontSize(9);d.text('Erstellt am '+p2(n.getDate())+'.'+p2(n.getMonth()+1)+'.'+n.getFullYear()+' '+p2(n.getHours())+':'+p2(n.getMinutes())+' von '+D.set.name,X,286);return d}
function send(p){if(!window.jspdf)return alert('PDF-Baustein fehlt (jspdf.min.js).');const D=Z(),d=pdf(p),nm='Raumliste_'+(p.nr||(p.name||p.addr||'Projekt').replace(/[^\wäöüÄÖÜß-]+/g,'_'))+'_'+new Date().getFullYear()+p2(new Date().getMonth()+1)+p2(new Date().getDate())+'.pdf';
const file=new File([d.output('blob')],nm,{type:'application/pdf'}),to=String(D.set.mail||'').split(/[\s,;]+/).filter(Boolean),subj='Raumliste '+[p.nr,p.client||p.name||p.addr].filter(Boolean).join(' '),body='Raumliste im Anhang.\n\n'+D.set.name;
if(navigator.canShare&&navigator.canShare({files:[file]})){if(to.length&&navigator.clipboard)navigator.clipboard.writeText(to.join(', ')).catch(()=>{});S.note=to.length?'E-Mail-Adressen kopiert – im Feld „An“ einfügen.':'';navigator.share({files:[file],title:subj,text:body}).catch(()=>{});render()}
else{d.save(nm);S.note='PDF gespeichert (Ordner „Downloads“).';render()}}
const emptyZ=()=>({id:uid(),raum:'',art:'',m2:'',note:'',ok:false});
function wire(m){
m.onclick=ev=>{ev.stopPropagation();const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,d=S.pid?P(S.pid):null;
if(a==='rm-open'){S.pid=b.dataset.i;S.note='';scrollTo(0,0);render()}
else if(a==='rm-add'){S.ed={i:-1,z:emptyZ()};const l=d.z[d.z.length-1];if(l)S.ed.z.art=l.art;render()}
else if(a==='rm-edit'){const i=+b.dataset.i;S.ed={i,z:JSON.parse(JSON.stringify(d.z[i]))};render()}
else if(a==='rm-ok'){const z=d.z[+b.dataset.i];z.ok=!z.ok;save();render()}
else if(a==='rm-x'){S.ed=null;S.so=null;render()}
else if(a==='rm-save'||a==='rm-save2'){const z=S.ed.z;z.raum=z.raum.trim();if(!z.raum)return alert('Bitte einen Raum angeben.');if(!z.art)return alert('Bitte eine Arbeit wählen.');if(!(num(z.m2)>0))return alert('Bitte die Fläche in m² eingeben.');
z.m2=fmt(num(z.m2));if(S.ed.i<0)d.z.push(z);else d.z[S.ed.i]=z;save();
if(a==='rm-save2'){S.ed={i:-1,z:Object.assign(emptyZ(),{art:z.art})}}else S.ed=null;render();if(a==='rm-save2'){const x=document.getElementById('rm-raum');if(x)x.focus()}}
else if(a==='rm-del'){if(confirm('Zeile löschen?')){d.z.splice(S.ed.i,1);S.ed=null;save();render()}}
else if(a==='rm-sadd'){S.so={id:'',art:d.z.length?d.z[d.z.length-1].art:'',m2:''};render()}
else if(a==='rm-sedit'){const art=b.dataset.art,s=d.soll.filter(x=>x.art===art);S.so={id:s.length?'1':'',art,m2:s.length?fmt(s.reduce((q,x)=>q+num(x.m2),0)):''};render()}
else if(a==='rm-ssave'){const s=S.so;if(!s.art)return alert('Bitte eine Arbeit wählen.');if(!(num(s.m2)>0))return alert('Bitte die Menge in m² eingeben.');d.soll=d.soll.filter(x=>x.art!==s.art);d.soll.push({id:uid(),art:s.art,m2:fmt(num(s.m2))});S.so=null;save();render()}
else if(a==='rm-sdel'){if(confirm('Auftragsmenge „'+S.so.art+'“ löschen?')){d.soll=d.soll.filter(x=>x.art!==S.so.art);S.so=null;save();render()}}
else if(a==='rm-pdf'){const p=Z().projects.find(x=>x.id==S.pid);if(p)send(p)}};
m.oninput=m.onchange=ev=>{ev.stopPropagation();const i=ev.target.id,v=ev.target.value,inp=ev.type==='input';
if(i==='rm-q'){if(!inp)return;S.q=v;render();const x=document.getElementById('rm-q');x.focus();x.setSelectionRange(v.length,v.length)}
else if(i==='rm-note'){P(S.pid).note=v;save()}
else if(S.ed&&i==='rm-raum')S.ed.z.raum=v;else if(S.ed&&i==='rm-m2')S.ed.z.m2=v;else if(S.ed&&i==='rm-zn')S.ed.z.note=v;
else if((i==='rm-art'||i==='rm-sart')&&!inp){let x=v;if(x==='__neu'){x=(prompt('Neue Arbeit (z. B. Teppich verlegen):')||'').trim();if(x&&!R.arten.includes(x)){R.arten.push(x);save()}}if(i==='rm-art')S.ed.z.art=x;else S.so.art=x;render()}
else if(S.so&&i==='rm-sm2')S.so.m2=v};
}
function summary(id){const d=R.p[id]||{soll:[],z:[],note:''};const sm=sums(id),tot=r2(d.z.reduce((a,z)=>a+num(z.m2),0)),ok=r2(d.z.filter(z=>z.ok).reduce((a,z)=>a+num(z.m2),0));
const none=!sm.length&&!d.z.length&&!d.note;
if(none)return'<div class="zcard"><b>📐 Räume &amp; Flächen</b><br><small>Noch nichts eingetragen. Über ✎ kannst du Räume, m² und Arbeiten eintragen.</small></div>';
return(sm.length?'<div class="zcard"><b>📐 Auftrag und Planung</b>'+sm.map(x=>{const q=rest(x);return'<div style="margin-top:8px;padding-top:6px;border-top:1px solid #e3e7ec"><b>'+esc(x.art)+'</b><br><small>Auftrag '+(x.hasSoll?fmt(x.soll)+' m²':'–')+' · geplant '+fmt(x.plan)+' m² · erledigt '+fmt(x.ok)+' m²</small><br><small style="color:'+q.c+';font-weight:700">'+q.t+'</small></div>'}).join('')+'</div>':'')
+'<div class="zcard"><b>Räume</b>'+(d.z.length?d.z.map(z=>'<div style="margin-top:8px;padding-top:6px;border-top:1px solid #e3e7ec"><b>'+(z.ok?'☑ ':'☐ ')+esc(z.raum)+'</b> · '+esc(z.art)+'<br><small>'+fmt(num(z.m2))+' m²'+(z.note?' · '+esc(z.note):'')+'</small></div>').join('')+'<div style="margin-top:10px;font-size:1.05rem"><b>Gesamt '+fmt(tot)+' m²</b> <small>· erledigt '+fmt(ok)+' m²</small></div>':'<br><small>Noch keine Räume eingetragen.</small>')+'</div>'
+(d.note?'<div class="zcard"><b>Notizen zum Auftrag</b><br><small style="white-space:pre-wrap">'+esc(d.note)+'</small></div>':'')}
return{open(r,t){root=r;titleEl=t;S={q:'',pid:null,ed:null,so:null,note:'',embed:false};r.innerHTML='<div></div>';wire(r.firstChild);render()},
mount(el,pid){root=el;titleEl=null;if(!S.embed||String(S.pid)!==String(pid)){S.ed=null;S.so=null;S.note=''}S.embed=true;S.pid=pid;el.innerHTML='<div></div>';wire(el.firstChild);render()},
adopt(id){if(R.p.neu){R.p[id]=R.p.neu;delete R.p.neu;save()}},discard(){if(R.p.neu){delete R.p.neu;save()}S.ed=null;S.so=null},
back(){if(S.so||S.ed){S.so=null;S.ed=null;render();return true}if(S.pid){S.pid=null;render();return true}return false},
summary,data(){return{R,pnameOf:id=>{const p=Z().projects.find(x=>x.id==id);return p?pname(p):''}}}}})();
if(typeof module!=='undefined')module.exports=Raum;
