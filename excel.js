/* Trendfloor – Excel-Sicherung (excel.js)
   Liest alle Daten direkt aus dem Handy-Speicher (nur lesend) und baut daraus eine echte
   .xlsx-Datei mit mehreren Blättern. Funktioniert offline, keine Bibliothek nötig. */
const Excel=(()=>{
const enc=new TextEncoder(),p2=n=>String(n).padStart(2,'0');
const WT=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
/* ---------- ZIP (ohne Kompression) ---------- */
const crcT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
function zip(files){const parts=[],cen=[];let off=0;const d=new Date(),dt=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dd=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
files.forEach(f=>{const nm=enc.encode(f.name),c=crc(f.data),sz=f.data.length;
const h=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(dt),...u16(dd),...u32(c),...u32(sz),...u32(sz),...u16(nm.length),...u16(0)]);
parts.push(h,nm,f.data);
cen.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(dt),...u16(dd),...u32(c),...u32(sz),...u32(sz),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
off+=h.length+nm.length+sz});
const cs=cen.reduce((a,b)=>a+b.length,0);
const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cs),...u32(off),0,0]);
return new Blob([...parts,...cen,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
/* ---------- XLSX ---------- */
const X=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const col=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
/* Zellwerte: String | Zahl | {d:'YYYY-MM-DD'} Datum | {dt:'ISO'} Datum+Zeit */
const serial=(y,m,d,h,mi)=>{const days=Math.round((Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5);return Math.round((days+((h||0)*60+(mi||0))/1440)*1e10)/1e10};
const isoD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?serial(+m[1],+m[2],+m[3]):null};
const isoDT=s=>{const d=new Date(s);return isNaN(d)?null:serial(d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes())};
function sheetXml(head,rows){const all=[head.map(h=>({h}))].concat(rows),widths=head.map(h=>String(h).length+2);
const sd=all.map((r,ri)=>'<row r="'+(ri+1)+'">'+r.map((v,ci)=>{const ref=col(ci)+(ri+1);if(ri===0)return'<c r="'+ref+'" s="1" t="inlineStr"><is><t>'+X(v.h)+'</t></is></c>';
if(v===null||v===undefined||v==='')return'';
if(typeof v==='number'){if(!isFinite(v))return'';widths[ci]=Math.max(widths[ci],String(v).length+2);return'<c r="'+ref+'" s="3"><v>'+v+'</v></c>'}
if(typeof v==='object'){let n=null,s=2;if(v.d!==undefined)n=isoD(v.d);else if(v.dt!==undefined){n=isoDT(v.dt);s=4}
if(n===null)return'';widths[ci]=Math.max(widths[ci],s===4?17:12);return'<c r="'+ref+'" s="'+s+'"><v>'+n+'</v></c>'}
const t=String(v);widths[ci]=Math.max(widths[ci],Math.min(60,t.split('\n')[0].length+2));
return'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+X(t)+'</t></is></c>'}).join('')+'</row>').join('');
const cols='<cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.min(60,Math.max(8,w))+'" customWidth="1"/>').join('')+'</cols>';
const last=col(head.length-1)+all.length;
return'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:'+last+'"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>'+cols+'<sheetData>'+sd+'</sheetData>'+(all.length>1?'<autoFilter ref="A1:'+last+'"/>':'')+'</worksheet>'}
const STYLES='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy"/><numFmt numFmtId="165" formatCode="dd\\.mm\\.yyyy\\ hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0659AA"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
function build(sheets){const f=[],T=s=>enc.encode(s);
f.push({name:'[Content_Types].xml',data:T('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>')});
f.push({name:'_rels/.rels',data:T('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')});
f.push({name:'xl/workbook.xml',data:T('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+X(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>')});
f.push({name:'xl/_rels/workbook.xml.rels',data:T('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')});
f.push({name:'xl/styles.xml',data:T(STYLES)});
sheets.forEach((s,i)=>f.push({name:'xl/worksheets/sheet'+(i+1)+'.xml',data:T(sheetXml(s.head,s.rows))}));
return zip(f)}
/* ---------- Daten lesen (nur lesend) ---------- */
const rd=(k,def)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'?v:def}catch(e){return def}};
const arr=v=>Array.isArray(v)?v:[];
const nz=s=>{if(typeof s==='number')return s;const t=String(s==null?'':s).trim();return/^-?\d+([.,]\d+)?$/.test(t)?parseFloat(t.replace(',','.')):t};
const r2=x=>Math.round(x*100)/100;
const tmin=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(String(t||''));return m?+m[1]*60+ +m[2]:null};
const dts=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?new Date(+m[1],+m[2]-1,+m[3],12):null};
const isoStr=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const kwOf=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);const y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y0)/864e5+1)/7)};
const hm=t=>{const d=new Date(t);return isNaN(d)?'':p2(d.getHours())+':'+p2(d.getMinutes())};
const dayIso=t=>{const d=new Date(t);return isNaN(d)?'':isoStr(d)};
function collect(){
const Z=rd('tf_zeit_v1',{}),M=rd('tf_mat_v1',{}),R=rd('tf_regie_v1',{}),F=rd('tf_fahrt_v1',{}),K=rd('tf_kontakte_v1',{});
const projects=arr(Z.projects),pById={};projects.forEach(p=>pById[p.id]=p);
const pLabel=id=>{const p=pById[id];return p?(p.name||p.addr||''):''};
const pNr=id=>{const p=pById[id];return p?(p.nr||''):''};
const art=id=>{const p=pById[id],k=p&&p.kind;return k==='urlaub'?'Urlaub':k==='krank'?'Krankenstand':k==='feiertag'?'Feiertag':'Arbeit'};
const sheets=[],cnt={};
/* Stunden */
const E=arr(Z.entries).slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.start).localeCompare(String(b.start)));
const stRows=E.map(e=>{const d=dts(e.date),a=art(e.projectId),ab=a!=='Arbeit',s=tmin(e.start),en=tmin(e.end),pa=+e.pause||0;
const h=s!==null&&en!==null?Math.max(0,en-s-pa)/60:0;
return[{d:e.date},d?WT[d.getDay()]:'',d?kwOf(d):'',d?d.getFullYear():'',d?d.getMonth()+1:'',pLabel(e.projectId),pNr(e.projectId),a,ab?'':(e.start||''),ab?'':(e.run?'':(e.end||'')),ab?'':pa,r2(h),arr(e.tasks).join(', '),arr(e.colleagues).join(', '),e.auto||'',e.note||'']});
sheets.push({name:'Stunden',head:['Datum','Wochentag','KW','Jahr','Monat','Projekt','Projektnr.','Art','Von','Bis','Pause (min)','Stunden','Tätigkeiten','Kollegen','Auto','Notiz'],rows:stRows});cnt.Stunden=stRows.length;
/* Monatsübersicht */
const SOLL={0:0,1:8,2:8,3:8,4:8,5:7,6:0},sum={};let first=null;
E.forEach(e=>{const d=dts(e.date);if(!d)return;const a=art(e.projectId),s=tmin(e.start),en=tmin(e.end),h=s!==null&&en!==null?Math.max(0,en-s-(+e.pause||0))/60:0,k=d.getFullYear()+'-'+p2(d.getMonth()+1);
(sum[k]=sum[k]||{Arbeit:0,Urlaub:0,Krankenstand:0,Feiertag:0})[a]+=h;if(!first||d<first)first=d});
const mRows=[];if(first){const now=new Date(),today=isoStr(now);for(let y=first.getFullYear(),m=first.getMonth();y<now.getFullYear()||(y===now.getFullYear()&&m<=now.getMonth());){
const k=y+'-'+p2(m+1),s=sum[k]||{Arbeit:0,Urlaub:0,Krankenstand:0,Feiertag:0};let soll=0;for(let d=new Date(y,m,1,12);d.getMonth()===m;d.setDate(d.getDate()+1)){if(isoStr(d)<=today)soll+=SOLL[d.getDay()]}
const tot=s.Arbeit+s.Urlaub+s.Krankenstand+s.Feiertag;mRows.push([y,m+1,r2(s.Arbeit),r2(s.Urlaub),r2(s.Krankenstand),r2(s.Feiertag),r2(tot),soll,r2(tot-soll)]);m++;if(m>11){m=0;y++}}}
sheets.push({name:'Monatsübersicht',head:['Jahr','Monat','Arbeit (Std)','Urlaub (Std)','Krankenstand (Std)','Feiertag (Std)','Gesamt (Std)','Soll (Std)','Differenz (Std)'],rows:mRows});
/* Projekte */
sheets.push({name:'Projekte',head:['Projektname','Projektnr.','Auftraggeber','Adresse','Telefon','Art','Abgeschlossen'],rows:projects.map(p=>[p.name||'',p.nr||'',p.client||'',p.addr||'',p.tel||'',art(p.id),p.done||p.closed?'ja':''])});cnt.Projekte=projects.length;
/* Materialschein */
const mRowsM=[];Object.keys(M.s||{}).forEach(pid=>{const p=pById[pid]||pById[+pid];arr(M.s[pid]).forEach(r=>mRowsM.push([p?(p.name||p.addr||''):pid,p?(p.nr||''):'',{d:r.d},r.n||'',nz(r.q),r.u||'',nz(r.k),nz(r.mpp),nz(r.r),nz(r.rk),arr(r.w).join(', ')]))});
mRowsM.sort((a,b)=>String(a[0]).localeCompare(String(b[0]))||String((a[2]||{}).d).localeCompare(String((b[2]||{}).d)));
sheets.push({name:'Materialschein',head:['Projekt','Projektnr.','Datum','Material','Menge','Einheit','Pakete','m² pro Paket','Retour','Retour Pakete','Arbeiter'],rows:mRowsM});cnt.Material=mRowsM.length;
/* Räume & Flächen */
const Ra=rd('tf_raum_v1',{p:{}}),rzR=[],rzS=[],nm=id=>{const p=pById[id];return p?(p.name||p.addr||''):String(id)};
Object.keys(Ra.p||{}).forEach(id=>{const d=Ra.p[id]||{},m={};arr(d.z).forEach(z=>{rzR.push([nm(id),pNr(id),z.raum||'',z.art||'',nz(z.m2),z.ok?'ja':'',z.note||'']);const x=m[z.art]||(m[z.art]={s:0,hs:0,pl:0,ok:0});x.pl+=+nz(z.m2)||0;if(z.ok)x.ok+=+nz(z.m2)||0});
arr(d.soll).forEach(s=>{const x=m[s.art]||(m[s.art]={s:0,hs:0,pl:0,ok:0});x.s+=+nz(s.m2)||0;x.hs=1});
Object.keys(m).forEach(a=>{const x=m[a];rzS.push([nm(id),pNr(id),a,x.hs?r2(x.s):'',r2(x.pl),r2(x.ok),x.hs?r2(x.s-x.pl):''])})});
sheets.push({name:'Räume & Flächen',head:['Projekt','Projektnr.','Raum','Arbeit','Fläche (m²)','Erledigt','Notiz'],rows:rzR});
sheets.push({name:'Auftragsmengen',head:['Projekt','Projektnr.','Arbeit','Auftrag (m²)','Geplant (m²)','Erledigt (m²)','Rest (m²)'],rows:rzS});cnt.Raeume=rzR.length;
/* Regiebericht */
const reps=arr(R.reports).slice().sort((a,b)=>(+a.number||0)-(+b.number||0)),rK=[],rA=[],rM=[];
reps.forEach(r=>{const proj=r.projectLabel||pLabel(r.projectId);let tot=0;arr(r.rows).forEach(w=>{const h=nz(w.hours);if(typeof h==='number')tot+=h;rA.push([r.number||'',proj,{d:w.date},w.worker||'',h,w.description||''])});
arr(r.materials).forEach(m=>{if(m&&(m.name||m.qty))rM.push([r.number||'',proj,m.name||'',nz(m.qty),m.unit||''])});
rK.push([r.number||'',proj,r.placeDate||'',r2(tot),r.signatureName||'',r.signedAt?{dt:r.signedAt}:'',r.locked?'unterschrieben':'offen'])});
sheets.push({name:'Regieberichte',head:['Nr.','Projekt','Ort / Datum','Stunden gesamt','Unterschrieben von','Unterschrift am','Status'],rows:rK});
sheets.push({name:'Regie-Arbeit',head:['Regiebericht Nr.','Projekt','Datum','Arbeiter','Stunden','Tätigkeit'],rows:rA});
sheets.push({name:'Regie-Material',head:['Regiebericht Nr.','Projekt','Material','Menge','Einheit'],rows:rM});cnt.Regie=rK.length;
/* Fahrtenbuch */
const priv=arr(F.priv),tage=arr(F.tage);
const pk=t=>{const z=arr(t.st)[0];if(!z)return 0;const dd=dayIso(z.zeit);return priv.filter(p=>p.fertig&&dayIso(p.ts)===dd).reduce((a,p)=>{if(p.kmS!==undefined&&p.kmS!==''&&+p.kmE&&+t.kmS&&+t.kmE)return a+Math.max(0,Math.min(+p.kmE,+t.kmE)-Math.max(+p.kmS,+t.kmS));return a+(p.kmS!==undefined||p.km<2000?(+p.km||0):0)},0)};
const gps=o=>o&&o.lat!==undefined&&o.lon!==undefined?o.lat+', '+o.lon:'';
const fT=tage.slice().sort((a,b)=>String((arr(a.st)[0]||{}).zeit).localeCompare(String((arr(b.st)[0]||{}).zeit))).map(t=>{const st=arr(t.st),s0=st[0]||{},sl=st.length>1?st[st.length-1]:null,mid=st.slice(1,sl?-1:undefined).filter(x=>x&&x.typ!=='Ende');
const priv_=pk(t),ks=nz(t.kmS),ke=nz(t.kmE),firma=typeof ks==='number'&&typeof ke==='number'?Math.max(0,ke-ks-priv_):'';
return[{d:dayIso(s0.zeit)},t.fahrer||'',hm(s0.zeit),s0.adr||'',sl?hm(sl.zeit):'',sl?(sl.adr||''):'',ks,ke,priv_,firma,mid.map(x=>(hm(x.zeit)+' '+[x.name,x.adr].filter(Boolean).join(', ')+(x.zweck?' ('+x.zweck+')':'')).trim()).join('\n'),t.fertig?'ja':'offen',gps(s0),sl?gps(sl):'']});
sheets.push({name:'Fahrtenbuch Firma',head:['Datum','Fahrer','Start','Start-Adresse','Ende','End-Adresse','km Start','km Ende','davon privat (km)','Firma (km)','Stationen','Abgeschlossen','Start GPS','Ende GPS'],rows:fT});cnt.Fahrten=fT.length;
const fP=priv.slice().sort((a,b)=>String(a.ts).localeCompare(String(b.ts))).map(p=>[{d:dayIso(p.ts)},hm(p.ts),p.a1||'',hm(p.ts2),p.a2||'',nz(p.kmS),nz(p.kmE),nz(p.km),p.fertig?'ja':'offen',p.lat1!==undefined?p.lat1+', '+p.lon1:'',p.lat2!==undefined?p.lat2+', '+p.lon2:'']);
sheets.push({name:'Privatfahrten',head:['Datum','Von','Start-Adresse','Bis','End-Adresse','km Start','km Ende','Privat (km)','Abgeschlossen','Start GPS','Ende GPS'],rows:fP});
const aus=arr(F.aus).slice().sort((a,b)=>String(a.ts).localeCompare(String(b.ts)));let prevKm=null;
const fA=aus.map(x=>{let v='';const km=nz(x.km),l=nz(x.l);if(x.typ==='Tanken'&&typeof km==='number'&&km>0){if(prevKm!==null&&km>prevKm&&typeof l==='number')v=r2(l/(km-prevKm)*100);prevKm=km}
return[{dt:x.ts},x.typ||'',x.ort||'',x.adr||'',km,l,typeof nz(x.lp)==='number'?r2(nz(x.lp)*1000)/1000:'',typeof nz(x.ges)==='number'?r2(nz(x.ges)):'',v,x.notiz||'']});
sheets.push({name:'Tanken & Ausgaben',head:['Datum / Uhrzeit','Art','Ort','Adresse','km-Stand','Liter','€ pro Liter','Gesamt (€)','Verbrauch (l/100 km)','Notiz'],rows:fA});cnt.Tanken=fA.length;
/* Kontakte */
const kl=arr(K.list);sheets.push({name:'Kontakte',head:['Name','Gruppe','Funktion','Telefon','E-Mail','Info'],rows:kl.map(c=>[c.name||'',c.group||'',c.role||'',c.phone||'',c.mail||'',c.info||''])});cnt.Kontakte=kl.length;
return{sheets,cnt,name:(Z.set&&Z.set.name)||''}}
function make(){const c=collect(),d=new Date(),stamp=d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const who=String(c.name||'').trim().replace(/[^A-Za-z0-9ÄÖÜäöüß_-]+/g,'-');
return{blob:build(c.sheets),name:'Trendfloor-Excel-Sicherung'+(who?'_'+who:'')+'_'+stamp+'.xlsx',cnt:c.cnt,created:d.toISOString()}}
return{make,collect,build}})();
if(typeof module!=='undefined')module.exports=Excel;
