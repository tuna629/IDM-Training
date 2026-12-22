(function(){
"use strict";
const BANK=window.QUESTIONS;
const STORE="idm_agiles_projektmanagement_v1";
const MODES={all:"Gesamtes Skript",A:"Grundlagen & Projektmanagement",B:"Kommunikation & Mindset",C:"Scrum",D:"Weitere agile Prozessmodelle",E:"Methoden & Techniken",F:"Hybrid, Change & Skalierung"};
const LEVELS={e:12,m:6,h:2};
let state=load(),filter="all",storageFailed=false;
const $=id=>document.getElementById(id);
function fresh(){return {tests:[],usedIds:[],active:0,mode:"all",nextNumber:1}}
function load(){try{const x=JSON.parse(localStorage.getItem(STORE)||"null");if(x&&Array.isArray(x.tests)&&Array.isArray(x.usedIds)&&MODES[x.mode])return x}catch(e){}return fresh()}
function save(){try{localStorage.setItem(STORE,JSON.stringify(state));return true}catch(e){storageFailed=true;notice("Der Browser konnte den Verlauf nicht dauerhaft speichern. Aktuelle Tests bleiben bis zum Schließen dieser Seite verfügbar.");return false}}
function notice(s){$("notice").textContent=s;$("notice").hidden=!s}
function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function unused(mode){const used=new Set(state.usedIds);return BANK.filter(q=>(mode==="all"||q.category===mode)&&!used.has(q.id))}
function poolInfo(){const n=unused($("mode").value).length;$("pool").textContent=n+" unverwendete Fragen in diesem Bereich · "+Math.floor(n/20)+" vollständige neue Tests möglich";$("new").disabled=n<20;$("new").title=n<20?"Für einen neuen Test werden mindestens 20 unverwendete Fragen benötigt.":""}
function selectBalanced(candidates,count){
 const groups={};for(const q of shuffle(candidates))(groups[q.category]??=[]).push(q);
 const total=candidates.length;
 if(!total||count<=0)return [];
 const plan=Object.entries(groups).map(([cat,qs])=>{const quota=qs.length*count/total;return {cat,qs,n:Math.floor(quota),fraction:quota%1,tie:Math.random()}});
 let remaining=count-plan.reduce((s,p)=>s+p.n,0);
 for(const p of plan.sort((a,b)=>b.fraction-a.fraction||b.tie-a.tie)){if(remaining>0&&p.n<p.qs.length){p.n++;remaining--}}
 return plan.flatMap(p=>p.qs.slice(0,p.n));
}
function shuffledOptions(q){const a=shuffle(q.options.map((text,i)=>({text,right:q.correct.includes(i)})));return {...q,options:a.map(x=>x.text),correct:a.map((x,i)=>x.right?i:-1).filter(i=>i>=0)}}
function generate(mode){
 const available=unused(mode);if(available.length<20)return null;
 const picked=[];
 for(const [lv,n] of Object.entries(LEVELS))picked.push(...selectBalanced(available.filter(q=>q.level===lv),Math.min(n,available.filter(q=>q.level===lv).length)));
 if(picked.length<20){const ids=new Set(picked.map(q=>q.id));picked.push(...selectBalanced(available.filter(q=>!ids.has(q.id)),20-picked.length))}
 return shuffle(picked).map(shuffledOptions)
}
function start(){const mode=$("mode").value,qs=generate(mode);if(!qs){notice("Für diesen Bereich sind weniger als 20 unverwendete Fragen verfügbar. Bitte einen anderen Themenbereich wählen oder einen alten Test wiederholen.");return}
 const t={number:state.nextNumber++,mode,questions:qs,attempts:[{answers:{},evaluated:false,score:null}],activeAttempt:0,createdAt:new Date().toISOString()};
 state.tests.push(t);state.usedIds.push(...qs.map(x=>x.id));state.active=state.tests.length-1;state.mode=mode;filter="all";notice("");save();render();window.scrollTo({top:0,behavior:"smooth"})}
function T(){return state.tests[state.active]}
function A(){const t=T();return t?t.attempts[t.activeAttempt]:null}
function score(q,sel){const k=q.correct.length;return Math.max(0,Math.min(1,(sel.filter(i=>q.correct.includes(i)).length-sel.filter(i=>!q.correct.includes(i)).length)/k))}
function evaluate(){const t=T(),a=A();if(!t||!a||a.evaluated)return;const total=t.questions.reduce((sum,q)=>sum+score(q,a.answers[q.id]||[]),0);a.score=Math.round(total*100)/100;a.evaluated=true;filter="all";save();render();window.scrollTo({top:0,behavior:"smooth"})}
function retry(){const t=T();if(!t||!A().evaluated)return;t.attempts.push({answers:{},evaluated:false,score:null});t.activeAttempt=t.attempts.length-1;filter="all";save();render();window.scrollTo({top:0,behavior:"smooth"})}
function updateAnswered(){if(!$("answered"))return;const a=A();$("answered").textContent=Object.values(a.answers).filter(x=>x.length).length+"/20 beantwortet"}
function render(){
 $("mode").value=state.mode;poolInfo();
 if(!state.tests.length){start();return}
 const tabs=$("tabs");tabs.textContent="";state.tests.forEach((t,i)=>{const b=document.createElement("button");b.className="tab "+(i===state.active?"active":"");b.textContent="Test "+t.number;b.onclick=()=>{state.active=i;filter="all";save();render()};tabs.appendChild(b)});
 const t=T(),a=A(),answered=Object.values(a.answers).filter(x=>x.length).length;
 let h="<b>Test "+t.number+"</b> · "+esc(MODES[t.mode])+" · Versuch "+(t.activeAttempt+1)+" von "+t.attempts.length+" · <span id='answered'>"+answered+"/20 beantwortet</span>";
 if(a.evaluated)h+="<div class='score'>"+a.score.toFixed(2).replace(".",",")+" / 20 Punkte · "+(a.score*5).toFixed(1).replace(".",",")+" %</div>";
 const counts=t.questions.reduce((o,q)=>(o[q.level]++,o),{e:0,m:0,h:0});
 h+="<div class='muted'>"+counts.e+" leicht · "+counts.m+" mittel · "+counts.h+" schwierig · "+state.usedIds.length+" / "+BANK.length+" Fragen bereits verwendet</div>";
 $("status").innerHTML=h;
 if(t.attempts.length>1){let bar=document.createElement("div");bar.className="attempts";t.attempts.forEach((x,i)=>{const b=document.createElement("button");b.className=i===t.activeAttempt?"active":"";b.textContent="Versuch "+(i+1)+(x.evaluated?" · "+x.score.toFixed(2).replace(".",",")+" P":"");b.onclick=()=>{t.activeAttempt=i;filter="all";save();render()};bar.appendChild(b)});$("status").appendChild(bar)}
 for(const id of ["eval","evalBottom"])$(id).disabled=a.evaluated;
 for(const id of ["retry","errors","allbtn"])$(id).disabled=!a.evaluated;
 $("evalBottom").hidden=a.evaluated;
 const quiz=$("quiz");quiz.textContent="";let shown=0;
 t.questions.forEach((q,qi)=>{const sel=a.answers[q.id]||[],pts=a.evaluated?score(q,sel):null;if(filter==="errors"&&a.evaluated&&pts===1)return;shown++;
 const card=document.createElement("section");card.className="card";card.dataset.question=q.id;
 card.innerHTML="<div class='question-head'><div class='meta'>Frage "+(qi+1)+" von 20 · "+esc(q.kind)+"</div><button class='info-button' type='button' aria-expanded='false'>ⓘ Skriptstelle</button></div><div class='info-note' hidden>Vgl. IDM, Agiles Projektmanagement, S. "+esc(q.page)+" (gedruckte Seitenzahl).</div><div class='question'>"+esc(q.prompt)+"</div>";
 const ib=card.querySelector(".info-button"),info=card.querySelector(".info-note");ib.onclick=()=>{info.hidden=!info.hidden;ib.setAttribute("aria-expanded",String(!info.hidden))};
 q.options.forEach((op,oi)=>{const label=document.createElement("label");label.className="option";let note="";
 if(a.evaluated){const c=q.correct.includes(oi),s=sel.includes(oi);if(c&&s){label.classList.add("correct");note=" – richtig gewählt"}else if(!c&&s){label.classList.add("wrong");note=" – falsch gewählt"}else if(c&&!s){label.classList.add("missed");note=" – richtig, nicht gewählt"}}
 const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.checked=sel.includes(oi);checkbox.disabled=a.evaluated;checkbox.onchange=()=>{const current=A();if(current.evaluated)return;const ans=new Set(current.answers[q.id]||[]);if(checkbox.checked)ans.add(oi);else ans.delete(oi);current.answers[q.id]=[...ans];save();updateAnswered()};
 const span=document.createElement("span");span.innerHTML="<b>"+String.fromCharCode(97+oi)+")</b> "+esc(op)+(note?" <small>"+esc(note)+"</small>":"");label.append(checkbox,span);card.appendChild(label)});
 if(a.evaluated){const feedback=document.createElement("div");feedback.className="feedback";feedback.innerHTML="<b>Richtige Lösung:</b> "+q.correct.map(i=>String.fromCharCode(97+i)).join(", ")+" · <b>Punkte:</b> "+pts.toFixed(2).replace(".",",")+"/1<br>"+esc(q.explain)+"<div class='source'>Vgl. IDM, Agiles Projektmanagement, S. "+esc(q.page)+".</div>";card.appendChild(feedback)}quiz.appendChild(card)});
 if(!shown)quiz.innerHTML="<div class='status empty'>Keine Fehler in diesem Versuch.</div>";
 if(storageFailed)notice("Der Browser konnte den Verlauf nicht dauerhaft speichern. Aktuelle Tests bleiben bis zum Schließen dieser Seite verfügbar.");
}
function reset(){if(!confirm("Wirklich alle Tests dieses Faches und ihre Versuche in diesem Browser löschen? Danach können dieselben Fragen wieder erscheinen."))return;state=fresh();filter="all";try{localStorage.removeItem(STORE)}catch(e){}render()}
if(!Array.isArray(BANK)||BANK.length<20){notice("Die Fragenbank konnte nicht geladen werden. Bitte die Seite neu laden.");return}
$("new").onclick=start;$("eval").onclick=evaluate;$("evalBottom").onclick=evaluate;$("retry").onclick=retry;$("errors").onclick=()=>{filter="errors";render()};$("allbtn").onclick=()=>{filter="all";render()};$("mode").onchange=e=>{state.mode=e.target.value;save();poolInfo()};$("resetHistory").onclick=reset;$("top").onclick=()=>window.scrollTo({top:0,behavior:"smooth"});
render()
})();
