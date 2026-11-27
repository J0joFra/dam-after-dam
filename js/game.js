/* Diga dopo Diga — interfaccia, disegno e input. Le regole stanno in js/engine.js, i livelli in js/levels.js. */
(function(){
"use strict";

var $ = function(id){ return document.getElementById(id); };
var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
var isTouch = matchMedia("(pointer: coarse)").matches;
if (isTouch) document.body.classList.add("touch");
var DPR_MAX = 2;
var KEY = "diga-dopo-diga-v1";

// ---------- Progressi (stelle per livello, salvate per id) ----------
var progress = { v:3, stars:{} };
try {
  var raw = JSON.parse(localStorage.getItem(KEY) || "null");
  if (raw && raw.v===3) progress = raw;
  else if (raw){ // versioni precedenti: stelle salvate per posizione
    var oldOrder = raw._v===2
      ? ["prima-diga","fango","galleggia","due-famiglie","lupo","fango-zanne","canale","inverno"]
      : ["prima-diga","fango","galleggia","due-famiglie","lupo","fango-zanne","inverno"];
    oldOrder.forEach(function(id,i){ if (raw[i]) progress.stars[id]=raw[i]; });
  }
} catch (e) {}
function saveProgress(){ try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (e) {} }
function starsOf(i){ return progress.stars[LEVELS[i].id] || 0; }

// ---------- Tavolozze per stagione ----------
var PAL = {
  spring:{ land:["#557634","#658a3a","#7aa144","#90b552","#6f8250"], bush:"rgba(28,60,22,0.45)", tree:["#2c5a28","#356b30","#418039"], deco:["#f3e26a","#f6a7c8","#ffffff"] },
  summer:{ land:["#66772f","#788b36","#8fa242","#a7b552","#7f8248"], bush:"rgba(40,58,20,0.45)", tree:["#2d5226","#3a6430","#48773a"], deco:["#d9c56a","#e8d98a"] },
  autumn:{ land:["#66632f","#787336","#8f8443","#a69652","#7f7748"], bush:"rgba(70,46,18,0.45)", tree:["#9c4318","#c46a26","#e0a33a"], deco:["#d0702a","#e2a03a","#a8461a"] },
  winter:{ land:["#c9d4db","#d5dee4","#e1e8ed","#ebf0f4","#cfd8de"], bush:"rgba(120,140,150,0.35)", tree:["#27483a","#305744","#3a6750"], deco:["#ffffff"] }
};

// ---------- Stato della partita ----------
var game = { lv:0, L:null, st:null, w:null, undo:[], ended:null, modal:null, coachOff:false, coachAt:-1, hover:-1, quote:false,
  disp:null, fx:[], parts:[], amb:[], bgKey:"", splash:0, logAnim:{}, lostLogs:[] };

function rnd(a,b){ return a+Math.random()*(b-a); }
function hash(x,y,k){ var h=(x*374761393+y*668265263+k*2147483647)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967295; }
function vibrate(ms){ try { if (navigator.vibrate) navigator.vibrate(ms); } catch(e){} }

// Aiuto: aperto per qualche secondo, poi resta solo l'etichetta (su telefono)
var coachTimer=0;
function openCoach(ms){ var co=$("coach"); co.classList.remove("mini"); clearTimeout(coachTimer); if (ms) coachTimer=setTimeout(function(){ co.classList.add("mini"); }, ms); }
// Messaggi: un avviso breve sopra la mappa (e lo stesso testo per i lettori di schermo).
var toastTimer=0;
function say(t,warn){
  $("status").textContent=t||"";
  var el=$("toast"); clearTimeout(toastTimer);
  if (!t){ el.classList.remove("show"); return; }
  el.textContent=t; el.classList.toggle("warn",!!warn); el.classList.add("show");
  toastTimer=setTimeout(function(){ el.classList.remove("show"); }, warn ? 2600 : 1600);
}

function act(kind, dir){
  if (game.ended || game.modal) return;
  var s=game.st, w=game.w, cost, msg="", before={ bx:s.bx, by:s.by };
  if (kind==="move"){
    if (s.face!==dir){ s.face=dir; Sound.play("turn"); updateUI(); return; }
    var m=moveFor(s,w,dir);
    if (!m.ok){ say(m.msg,true); bump(dir); return; }
    if (s.hours<m.cost){ say("Servono "+m.cost+" ore, ne resta"+(s.hours===1?"":"no")+" "+s.hours+".",true); Sound.play("bump"); return; }
    var dragging = s.carry==="log" && m.cost===2;
    game.undo.push(cloneState(s)); applyMove(s,m,dir); cost=m.cost; msg=m.msg;
    if (m.intoWater){ splashAt(m.x,m.y,10); Sound.play("splash"); }
    else if (m.under) Sound.play("bubble");
    else if (frozenAt(s,m.t)) Sound.play("ice");
    else if (w.wet[m.t]) Sound.play("swim");
    else Sound.play(dragging?"drag":"step");
  } else if (kind==="action"){
    var a=actionFor(s,w,s.face);
    if (!a){ say(isTouch ? "Niente da fare qui" : hintFor(s,w),true); Sound.play("bump"); return; }
    if (s.hours<a.cost){ say("Servono "+a.cost+" ore, ne resta"+(s.hours===1?"":"no")+" "+s.hours+".",true); Sound.play("bump"); return; }
    game.undo.push(cloneState(s)); msg=applyAction(s,a,s.face); cost=a.cost;
    actionFx(a); Sound.play(a.kind);
    if (a.kind==="gnaw") Sound.play("fall",0.5);
  } else if (kind==="tail"){
    var tf=tailFor(s,w); if (!tf.ok){ say(tf.msg,true); Sound.play("bump"); return; }
    if (s.hours<1){ say("Non hai più ore.",true); return; }
    game.undo.push(cloneState(s)); applyTail(s); cost=1; msg="SPLASH! I lupi scappano nella loro tana."; game.splash=performance.now();
    splashAt(s.bx,s.by,16); Sound.play("slap"); Sound.play("flee",0.4);
  } else if (kind==="wait"){
    if (s.hours<1) return;
    game.undo.push(cloneState(s)); applyWait(s); cost=1; msg="Aspetti un'ora."; Sound.play("tick");
  } else if (kind==="drop"){
    var df=dropFor(s,w); if (!df.ok){ say(df.msg,true); Sound.play("bump"); return; }
    game.undo.push(cloneState(s)); msg=applyDrop(s,w); cost=0;
    Sound.play(w.wet[hereIdx(s)] ? "plop" : "drop");
  }
  game.hint=null;
  if (kind==="move") { $("status").textContent=msg; } else say(msg);
  var wetBefore=countWet(w), lostBefore=s.flags.lost;
  DRIFT_TRACE=[]; var r=advance(s,cost); game.w=r.w; logDrift(DRIFT_TRACE); DRIFT_TRACE=null;
  if (s.flags.lost>lostBefore){ msg="Un tronco è scivolato via con la corrente."; say(msg,true); Sound.play("lost",0.3); }
  var wetAfter=countWet(r.w);
  if (wetAfter>wetBefore) Sound.play("fill",0.2); else if (wetAfter<wetBefore) Sound.play("drain",0.2);
  if (r.end==="win") win(); else if (r.end) lose(r.end);
  updateUI();
}
// Animazione dei tronchi trascinati dalla corrente: ogni tronco segue il suo percorso a ritroso.
function logDrift(trace){
  if (!trace || !trace.length) return;
  var now=performance.now(), trails={};
  Object.keys(game.logAnim||{}).forEach(function(k){ trails[k]=game.logAnim[k]; });
  trace.forEach(function(m){
    var from=m[0], to=m[1], tr=trails[from] ? trails[from].cells : [from];
    delete trails[from];
    if (to<0) game.lostLogs.push({ cells:tr.concat([-1]), t0:now, from:from });
    else trails[to]={ cells:tr.concat([to]), t0:now };
  });
  game.logAnim=trails;
  if (trace.length && now-(game.flowT||0)>1500){ game.flowT=now; Sound.play("flow"); }
}
// =================== SUGGERIMENTI ===================
// La soluzione del livello è una strada: se sei su un suo punto ti mostra le prossime mosse,
// altrimenti cerca (con un limite) la via più corta per tornarci.
var hintPlan=null;
function prepareHint(){
  var L=game.L, toks=(L.solution||"").trim().split(/\s+/).filter(Boolean), s=newState(L), w=calcWater(s), keys=new Map();
  keys.set(stateKey(s),0);
  for (var k=0;k<toks.length;k++){
    var c=applyToken(s,w,toks[k]); if (c<0) break;
    var r=advance(s,c); w=r.w;
    var key=stateKey(s); if (!keys.has(key)) keys.set(key,k+1);
    if (r.end) break;
  }
  hintPlan={ keys:keys, toks:toks };
}
function findHint(){
  if (!hintPlan) return null;
  var s0=game.st, k0=stateKey(s0);
  if (hintPlan.keys.has(k0)) return hintPlan.toks.slice(hintPlan.keys.get(k0));
  var saved=WATER_CACHE; WATER_CACHE=new Map();
  var buckets=[[{ s:cloneState(s0), w:game.w, path:[] }]], seen=new Set([k0]), expanded=0, found=null;
  for (var cost=0; cost<buckets.length && !found && expanded<6000; cost++){
    var q=buckets[cost]; if (!q) continue;
    for (var qi=0; qi<q.length && !found && expanded<6000; qi++){
      var nd=q[qi]; expanded++;
      var toks=tokensFrom(nd.s,nd.w);
      for (var ti=0; ti<toks.length; ti++){
        var s2=cloneState(nd.s), c=applyToken(s2,nd.w,toks[ti]); if (c<0) continue;
        var r=advance(s2,c); if (r.end==="caught" || r.end==="dawn") continue;
        var path=nd.path.concat([toks[ti]]);
        if (r.end==="win"){ found=path; break; }
        var key=stateKey(s2);
        if (hintPlan.keys.has(key)){ found=path.concat(hintPlan.toks.slice(hintPlan.keys.get(key))); break; }
        if (seen.has(key)) continue; seen.add(key);
        (buckets[cost+c]=buckets[cost+c]||[]).push({ s:s2, w:r.w, path:path });
      }
    }
  }
  WATER_CACHE=saved;
  return found;
}
// Verifica che una sequenza di mosse porti davvero alla vittoria con le ore rimaste.
function pathWins(st,w,path){
  var s=cloneState(st);
  for (var k=0;k<path.length;k++){ var c=applyToken(s,w,path[k]); if (c<0) return false; var r=advance(s,c); w=r.w; if (r.end) return r.end==="win"; }
  return false;
}
// Cosa suggerire: le prossime mosse, oppure quante mosse annullare per tornare dove la strada funzionava ancora.
function planHint(){
  var path=findHint();
  if (path && path.length && pathWins(game.st,game.w,path)) return { path:path };
  for (var k=game.undo.length-1, n=1; k>=0; k--, n++){
    var snap=game.undo[k], key=stateKey(snap);
    if (hintPlan.keys.has(key) && pathWins(snap,calcWater(cloneState(snap)),hintPlan.toks.slice(hintPlan.keys.get(key)))) return { undo:n };
  }
  return { reset:true };
}
var DIR_WORD={ up:"in alto", down:"in basso", left:"a sinistra", right:"a destra" };
function showHint(){
  if (game.ended || game.modal) return;
  var plan=planHint(), path=plan.path;
  if (!path){
    var btn=plan.undo ? $("btnUndo") : $("btnReset");
    say(plan.undo ? "Ore insufficienti: annulla "+plan.undo+(plan.undo===1?" mossa ↶":" mosse ↶") : "Ore insufficienti: ricomincia ⟲", true);
    Sound.play("bump"); btn.classList.add("flash"); setTimeout(function(){ btn.classList.remove("flash"); },1700);
    game.hintUndo=plan.undo||0; return;
  }
  // simula le prossime 4 mosse per disegnarle sulla mappa
  var s=cloneState(game.st), w=game.w, marks=[], text="";
  for (var k=0;k<Math.min(4,path.length);k++){
    var t=path[k], dir=TOKEN_DIR[t], m={ n:k+1, cell:hereIdx(s), label:"" };
    if (t==="c"){ m.label="Coda"; if (!k) text="Batti la coda"; }
    else if (t==="w"){ m.label="Aspetta"; if (!k) text="Aspetta"; }
    else if (t==="q"){ m.label="Posa"; if (!k) text="Posa il tronco"; }
    else if (t===t.toUpperCase()){
      var mv=moveFor(s,w,dir); m.cell=mv.ok?mv.t:m.cell; m.move=true;
      if (!k) text="Vai "+DIR_WORD[dir];
    } else {
      var a=actionFor(s,w,dir); if (a){ m.cell=a.target; m.label=a.label.replace(/ (l'albero|il tronco|la diga|un canale|il fango)$/,""); }
      if (!k) text=(a?(ACTION_SHORT[a.kind]||a.label):"Azione")+" "+DIR_WORD[dir];
    }
    marks.push(m);
    var c=applyToken(s,w,t); if (c<0) break;
    var r=advance(s,c); w=r.w; if (r.end) break;
  }
  game.hint={ marks:marks, t0:performance.now() };
  say(text);
  Sound.play("ui");
}
function countWet(w){ var n=0; for (var i=0;i<w.wet.length;i++) n+=w.wet[i]; return n; }
function doUndo(){
  if (game.modal==="intro") return;
  if (!game.undo.length){ say("Niente da annullare.",true); return; }
  game.st=game.undo.pop(); game.ended=null; closeModal(); Sound.play("undo"); game.hint=null; game.logAnim={}; game.lostLogs=[]; game.w=calcWater(game.st); say("Mossa annullata."); updateUI();
}
// 3 stelle: al massimo 2 ore in più del minimo necessario (par), per lasciare spazio al ragionamento.
var STAR_SLACK = 2;
function star3(){ return game.L.par + STAR_SLACK; }
function stars(){ var used=game.L.hours-game.st.hours, p=star3(); return used<=p?3:used<=p+Math.max(3,Math.ceil(p*0.2))?2:1; }
function win(){
  game.ended="win"; vibrate([30,40,30]); Sound.play("win",0.3); Sound.setDanger(false);
  var s=stars(), used=game.L.hours-game.st.hours, next=game.lv<LEVELS.length-1, id=game.L.id;
  if ((progress.stars[id]||0)<s){ progress.stars[id]=s; saveProgress(); }
  game.st.lodges.forEach(function(lg){ sparkle(lg.i%game.st.W, (lg.i/game.st.W)|0, 26); });
  setTimeout(function(){
    if (game.ended!=="win") return;
    openModal("end", '<h2>Tana al sicuro!</h2>'+
      '<div class="stars" aria-label="'+s+' stelle su 3">'+"★".repeat(s)+'<span class="off">'+"★".repeat(3-s)+'</span></div>'+
      '<div class="stat">'+icon("moon",18)+used+' ore'+(s<3?' <span class="small">· ★★★ con '+star3()+'</span>':'')+'</div>'+
      '<div class="row"><button class="btn" data-do="reset" aria-label="Rigioca">'+icon("reset",18)+'</button><button class="btn" data-do="home" aria-label="Menu">'+icon("home",18)+'</button>'+
      (next ? '<button class="action" data-do="next">Avanti '+icon("next",18)+'</button>' : '<button class="action" data-do="home">Fine! '+icon("home",18)+'</button>')+'</div>');
  }, reduce ? 0 : 650);
}
function lose(why){
  game.ended=why; vibrate(why==="caught"?[60,30,60]:40); Sound.play(why==="caught"?"howl":"dawn"); Sound.setDanger(false);
  var t = why==="caught"
    ? '<div class="bigicon">'+icon("wolf",44)+'</div><h2>Preso!</h2><p>Al sicuro solo in acqua profonda.</p>'
    : '<div class="bigicon">'+icon("sun",44)+'</div><h2>È l\'alba</h2><p>Ore finite.</p>';
  openModal("end", t+'<div class="row"><button class="btn" data-do="undo">'+icon("undo",18)+' Annulla</button><button class="action" data-do="reset">'+icon("reset",18)+' Da capo</button></div>');
}

// ---------- Effetti ----------
function addPart(p){ if (game.parts.length<260) game.parts.push(p); }
function splashAt(x,y,n){ for (var k=0;k<n;k++){ var a=rnd(0,Math.PI*2), v=rnd(0.6,1.6); addPart({ x:x+0.5, y:y+0.5, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:0, max:rnd(0.35,0.6), size:rnd(0.03,0.06), color:"230,246,255", drag:3 }); } }
function dust(x,y,col,n){ for (var k=0;k<n;k++){ var a=rnd(0,Math.PI*2), v=rnd(0.3,1.1); addPart({ x:x+0.5+rnd(-0.2,0.2), y:y+0.5+rnd(-0.2,0.2), vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:0, max:rnd(0.4,0.8), size:rnd(0.03,0.07), color:col, drag:2.5 }); } }
function sparkle(x,y,n){ for (var k=0;k<n;k++){ var a=rnd(0,Math.PI*2), v=rnd(0.5,2); addPart({ x:x+0.5, y:y+0.5, vx:Math.cos(a)*v, vy:Math.sin(a)*v-0.8, life:0, max:rnd(0.6,1.2), size:rnd(0.03,0.06), color:k%2?"255,214,120":"255,255,255", drag:1.5, glow:true }); } }
function bump(dir){ var d=DIRS[dir]; game.disp.bump={ dx:d[0], dy:d[1], t:performance.now() }; vibrate(12); Sound.play("bump"); }
function actionFx(a){
  var s=game.st, x=a.target%s.W, y=(a.target/s.W)|0;
  if (a.kind==="gnaw"){ game.fx.push({ type:"fall", x:x, y:y, dir:s.face, t0:performance.now() }); dust(x,y,"214,170,110",14); }
  else if (a.kind==="dig") dust(x,y,"110,78,46",16);
  else if (a.kind==="build"||a.kind==="seal"||a.kind==="dismantle") dust(x,y,"140,100,60",10);
  else if (a.kind==="deliver") sparkle(x,y,14);
  else if (a.kind==="pick") dust(x,y,"214,170,110",5);
}

// ---------- Finestre ----------
function openModal(kind, html, cls){
  game.modal=kind; var d=$("dialog"); d.className="dialog"+(cls?" "+cls:""); d.innerHTML=html; $("modal").hidden=false;
  var b=d.querySelector(".action"); if (b) b.focus();
}
function closeModal(){ game.modal=null; $("modal").hidden=true; introStop(); }
// Obiettivo del livello come piccole icone: tane con il livello d'acqua, tronchi da portare, lupi.
function goalChipsHTML(L, s){
  var drop=function(opt){ return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z" fill="'+(opt?'none':'#3a9ad6')+'" stroke="#3a9ad6" stroke-width="2"'+(opt?' stroke-dasharray="3 2"':'')+'/></svg>'; };
  var out="";
  s.lodges.forEach(function(lg){ if (lg.range){ var r=lg.range, d=""; for (var k=1;k<=Math.min(3,Math.max(r[0],r[1]));k++) d+=drop(k>r[0]); out+='<span class="chip goal-lodge">'+d+'</span>'; } });
  if (s.need){ var l=""; for (var j=0;j<s.need;j++) l+='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="2" y="8" width="17" height="8" rx="4" fill="#9c6634"/><ellipse cx="19" cy="12" rx="2.6" ry="4" fill="#e0b47a"/></svg>'; out+='<span class="chip goal-log">'+l+'</span>'; }
  return out;
}
function showIntro(){
  var L=game.L, I=L.intro, n=game.lv;
  var controls = isTouch ? "Scorri il dito sulla mappa per muoverti. Le azioni sono i pulsanti tondi in basso a destra." : "Frecce o WASD per muoverti, Spazio per l'azione (o i pulsanti tondi in basso a destra).";
  openModal("intro", (I.kind?'<canvas class="intro-cv" id="introCv" width="320" height="160" aria-hidden="true"></canvas>':'')+
    '<div><div class="eyebrow">'+(n+1)+' · '+SEASONS[L.season].name+'</div><h2 class="intro-name">'+L.name+'</h2>'+
    '<span class="new">'+(function(t){ t=t.replace(/^(Novità|Sfida|Gran finale): ?/,""); return t.charAt(0).toUpperCase()+t.slice(1); })(I.title)+'</span>'+
    '<div class="goalchips">'+goalChipsHTML(L,game.st)+'</div>'+
    '<details'+(isTouch?'':' open')+'><summary>Regole</summary><p>'+I.text+'</p><p>'+L.goal+'</p>'+(n===0?'<p>'+controls+'</p>':'')+'</details>'+
    '<div class="row"><button class="action" data-do="start">'+icon("play",16)+' Gioca</button></div></div>', "intro"+(I.kind?"":" noanim"));
  if (I.kind) introStart(I.kind);
}
var introRaf=0;
function introStart(kind){
  var c=$("introCv"); if (!c) return;
  var r=Math.min(DPR_MAX, window.devicePixelRatio||1); c.width=320*r; c.height=160*r;
  var g=c.getContext("2d"); g.setTransform(r,0,0,r,0,0);
  var t0=performance.now();
  var frame=function(now){ drawIntro(g, kind, reduce ? 0.85*6000 : now-t0); if (!reduce) introRaf=requestAnimationFrame(frame); };
  introRaf=requestAnimationFrame(frame);
}
function introStop(){ cancelAnimationFrame(introRaf); introRaf=0; }

// ---------- Caricamento ----------
function makeDisp(s,w){
  return { vis:Array.from(w.wet,function(v){ return v?1:0; }), dd:w.depth.map(function(d,i){ return w.wet[i]?d:0; }), rx:s.bx, ry:s.by, wolves:s.wolves.map(function(f){ var c=wolfCell(f); return { x:c%s.W, y:(c/s.W)|0, a:0 }; }), bump:null };
}
function load(n, opts){
  opts=opts||{};
  game.lv=n; game.L=LEVELS[n]; game.st=newState(game.L); game.undo=[]; game.ended=null; game.coachOff=false;
  game.w=calcWater(game.st); game.disp=makeDisp(game.st,game.w); game.fx=[]; game.parts=[]; game.amb=[]; game.bgKey=""; game.logAnim={}; game.lostLogs=[];
  closeModal(); say("");
  $("lvNum").textContent=String(n+1);
  $("btnTail").innerHTML="";
  $("lvName").textContent=game.L.name;
  $("goal").textContent=game.L.goal; $("fact").textContent=game.L.fact;
  $("hoursOf").textContent="/ "+game.L.hours;
  $("par").textContent="★★★ ≥ "+(game.L.hours-star3());
  $("btnTail").hidden=$("btnWait").hidden=!game.st.wolves.length;
  document.body.dataset.season=game.L.season;
  game.hint=null; game.splash=0; prepareHint();
  showScreen("game"); resize(); updateUI(); if (opts.intro!==false) showIntro(); Sound.music(game.L.season);
}
function coachStep(){
  var c=game.L.coach; if (!c || game.coachOff || game.ended) return null;
  for (var k=0;k<c.length;k++) if (!c[k].done(game.st,game.w)) return { k:k, n:c.length, step:c[k] };
  return null;
}
function updateUI(){
  var s=game.st, w=game.w;
  $("hoursLeft").textContent=s.hours;
  $("hoursBar").style.width=(100*Math.max(0,s.hours)/game.L.hours)+"%";
  var a=actionFor(s,w,s.face), btn=$("btnAction");
  if (a){ btn.disabled=false; btn.innerHTML=art(a.kind,56)+'<span class="cost">'+a.cost+'h</span>'; btn.setAttribute("aria-label",a.label+", "+a.cost+" ore"); }
  else { btn.disabled=true; btn.innerHTML=art("none",56); btn.setAttribute("aria-label","Nessuna azione: "+hintFor(s,w)); }
  btn.title = a ? a.label : hintFor(s,w);
  var pa=$("padAct"); pa.innerHTML=icon(a?a.kind:"none",26); pa.classList.toggle("off",!a); pa.setAttribute("aria-label", a?a.label:"Nessuna azione");
  $("btnDrop").disabled=!dropFor(s,w).ok;
  $("btnTail").disabled=!tailFor(s,w).ok;
  if (!$("btnTail").innerHTML){ $("btnTail").innerHTML=art("tail",36)+'<span class="cost">1h</span>'; $("btnWait").innerHTML=art("wait",34)+'<span class="cost">1h</span>'; $("btnDrop").innerHTML=art("drop",34)+'<span class="cost">0h</span>'; }
  var html="";
  s.lodges.forEach(function(lg){
    if (!lg.range) return; var st=lodgeStatus(s,w,lg);
    html+='<span class="chip '+(st.ok?'ok':'bad')+'" title="'+st.text+'">'+icon("lodge",18)+icon("water",13)+(st.lvl===null?'0':st.lvl)+(st.ok?icon("check",15):' → '+st.need)+'</span>';
  });
  if (s.need>0) html+='<span class="chip '+(s.stock>=s.need?'ok':'')+'" title="Tronchi nella dispensa">'+icon("log",18)+s.stock+'<span class="of">/'+s.need+'</span>'+(s.carry==="log"?' <span class="of">+1</span>':'')+'</span>';
  if (s.wolves.length){
    var resting=s.wolves.filter(function(f){ return f.rest>0; }), safe=beaverSafe(s,w), nearW=false;
    s.wolves.forEach(function(f){ if (f.rest===0 && dist(s,wolfCell(f),hereIdx(s))<=3) nearW=true; });
    var cls = resting.length===s.wolves.length ? "sleep" : (!safe && nearW) ? "near" : safe ? "safe" : "";
    html+='<span class="chip wolf '+cls+'" title="'+(safe?"Al sicuro":"Il lupo ti può raggiungere")+'">'+icon("wolf",18)+(s.wolves.length>1?s.wolves.length:'')+
      (resting.length===s.wolves.length ? icon("zz",14)+resting[0].rest+'h' : safe ? icon("water",14) : '!')+'</span>';
  }
  $("goalChips").innerHTML=html;
  var near=false;
  if (!game.ended && !beaverSafe(s,w)) s.wolves.forEach(function(f){ if (f.rest===0 && dist(s,wolfCell(f),hereIdx(s))<=3) near=true; });
  Sound.setDanger(near);
  var cs=coachStep(), co=$("coach");
  if (cs){
    co.hidden=false; $("coachStep").textContent=(cs.k+1)+"/"+cs.n; $("coachText").textContent=cs.step.t;
    if (game.coachShown!==cs.k+"/"+game.lv){ game.coachShown=cs.k+"/"+game.lv; openCoach(isTouch ? 5000 : 0); }
    var at=cs.step.at(s,w), at0=Array.isArray(at)?at[0]:at, top = at0>=0 && ((at0/s.W)|0) >= s.H/2;
    co.classList.toggle("top",top); co.classList.toggle("bottom",!top); game.coachAt=at;
  } else { co.hidden=true; game.coachAt=-1; }
  if (game.hover>=0) showCell(game.hover);
}
function showCell(i){
  var s=game.st, w=game.w; if (i<0) return;
  var p=["Quota "+s.h[i]];
  if (s.dam[i]) p.push("diga +"+s.dam[i]);
  if (frozenAt(s,i)) p.push("ghiaccio: sopra si cammina, sotto si nuota");
  else if (s.winter && w.wet[i]) p.push("buco nel ghiaccio");
  else p.push(w.wet[i] ? (w.depth[i]>0 ? "acqua a livello "+w.S[i]+", profonda "+w.depth[i] : "ruscello che scorre") : "asciutta");
  var o=s.obj[i]; var names={ tree:"albero", stump:"ceppo", lodge:"tana", mud:"banco di fango", rock:"masso" };
  if (o) p.push(names[o]);
  if (s.item[i]) p.push("tronco"); if (i===s.src) p.push("sorgente");
  if (s.pond[i]) p.push("laghetto: muoversi qui non costa ore");
  else if (w.wet[i] && w.depth[i]<=0 && !frozenAt(s,i) && !s.dam[i]) p.push("la corrente trascina i tronchi");
  s.wolves.forEach(function(f){ if (f.den===i) p.push("tana del lupo"); });
  $("cellInfo").textContent=p.join(" · ");
}
function showScreen(name){ $("home").hidden = name!=="home"; $("game").hidden = name!=="game"; if (name==="home") homeEnter(); }

// =================== DISEGNO ===================
function mix(a,b,t){ var A=parseInt(a.slice(1),16), B=parseInt(b.slice(1),16); var r=(A>>16)+((B>>16)-(A>>16))*t, g=((A>>8)&255)+(((B>>8)&255)-((A>>8)&255))*t, bl=(A&255)+((B&255)-(A&255))*t; return "rgb("+(r|0)+","+(g|0)+","+(bl|0)+")"; }
function waterColor(d){ if (d<=0) return "#7cc0dc"; if (d<=1) return mix("#7cc0dc","#3a8cc0",d); if (d<=2) return mix("#3a8cc0","#23699c",d-1); return mix("#23699c","#174d78",Math.min(1,d-2)); }

// Strato fisso: terreno, dislivelli, decorazioni, massi. Si ridisegna solo quando cambiano quote o dimensioni.
function buildBg(view, s, season){
  var c=view.cell, W=s.W, H=s.H, P=PAL[season]||PAL.spring;
  var bg=view.bg || (view.bg=document.createElement("canvas"));
  bg.width=view.cv.width; bg.height=view.cv.height;
  var g=bg.getContext("2d"); g.setTransform(view.dpr,0,0,view.dpr,0,0); g.clearRect(0,0,W*c,H*c);
  var x,y,i,q;
  for (y=0;y<H;y++) for (x=0;x<W;x++){
    i=y*W+x; var h=s.h[i];
    g.fillStyle=P.land[Math.min(h,4)]; g.fillRect(x*c,y*c,c+0.5,c+0.5);
    for (q=0;q<5;q++){ g.fillStyle = q%2 ? "rgba(255,255,230,0.07)" : "rgba(0,0,0,0.05)"; g.fillRect(x*c+hash(x,y,q)*c, y*c+hash(x,y,q+9)*c, 2, 2); }
    if (s.h0 && h<s.h0[i]){ g.fillStyle="rgba(92,62,36,0.55)"; g.fillRect(x*c+2,y*c+2,c-4,c-4); g.fillStyle="rgba(60,40,22,0.35)"; g.fillRect(x*c+4,y*c+4,c-8,3); }
    else if (h>=4 && (x===0||y===0||x===W-1||y===H-1)){ g.fillStyle=P.bush; for (q=0;q<3;q++){ g.beginPath(); g.arc(x*c+(0.2+0.6*hash(x,y,q+20))*c, y*c+(0.2+0.6*hash(x,y,q+30))*c, c*(0.12+0.06*hash(x,y,q+33)),0,7); g.fill(); } }
    else if (hash(x,y,77)<0.35){
      var dx=x*c+hash(x,y,78)*c*0.8+c*0.1, dy=y*c+hash(x,y,79)*c*0.8+c*0.1;
      if (season==="spring"){ g.fillStyle=P.deco[(hash(x,y,80)*3)|0]; g.beginPath(); g.arc(dx,dy,c*0.045,0,7); g.fill(); }
      else if (season==="autumn"){ g.fillStyle=P.deco[(hash(x,y,80)*3)|0]; g.save(); g.translate(dx,dy); g.rotate(hash(x,y,81)*6); g.fillRect(-c*0.05,-c*0.025,c*0.1,c*0.05); g.restore(); }
      else if (season==="summer"){ g.strokeStyle="rgba(60,70,25,0.45)"; g.lineWidth=1; g.beginPath(); g.moveTo(dx,dy); g.lineTo(dx-c*0.04,dy-c*0.08); g.moveTo(dx,dy); g.lineTo(dx+c*0.03,dy-c*0.09); g.stroke(); }
      else { g.fillStyle="rgba(160,185,205,0.45)"; g.fillRect(dx,dy,2,2); }
    }
  }
  // dislivelli: ombra sul lato basso, luce sul lato alto
  for (y=0;y<H;y++) for (x=0;x<W;x++){
    i=y*W+x;
    [[1,0],[0,1],[-1,0],[0,-1]].forEach(function(d){
      var nx=x+d[0], ny=y+d[1]; if (nx<0||ny<0||nx>=W||ny>=H) return;
      var dh=s.h[i]-s.h[ny*W+nx]; if (dh<=0) return;
      var a=Math.min(0.5,0.16+0.1*dh), sw=c*0.2, gx0, gy0, gx1, gy1, rx, ry, rw, rh;
      if (d[0]===1){ rx=(x+1)*c; ry=y*c; rw=sw; rh=c; gx0=rx; gy0=0; gx1=rx+sw; gy1=0; }
      else if (d[0]===-1){ rx=x*c-sw; ry=y*c; rw=sw; rh=c; gx0=x*c; gy0=0; gx1=x*c-sw; gy1=0; }
      else if (d[1]===1){ rx=x*c; ry=(y+1)*c; rw=c; rh=sw; gx0=0; gy0=ry; gx1=0; gy1=ry+sw; }
      else { rx=x*c; ry=y*c-sw; rw=c; rh=sw; gx0=0; gy0=y*c; gx1=0; gy1=y*c-sw; }
      var gr=g.createLinearGradient(gx0,gy0,gx1,gy1); gr.addColorStop(0,"rgba(30,20,8,"+a+")"); gr.addColorStop(1,"rgba(30,20,8,0)");
      g.fillStyle=gr; g.fillRect(rx,ry,rw,rh);
      g.strokeStyle="rgba(255,255,235,"+(season==="winter"?0.5:0.18)+")"; g.lineWidth=1;
      g.beginPath();
      if (d[0]===1){ g.moveTo((x+1)*c-1,y*c); g.lineTo((x+1)*c-1,(y+1)*c); }
      else if (d[0]===-1){ g.moveTo(x*c+1,y*c); g.lineTo(x*c+1,(y+1)*c); }
      else if (d[1]===1){ g.moveTo(x*c,(y+1)*c-1); g.lineTo((x+1)*c,(y+1)*c-1); }
      else { g.moveTo(x*c,y*c+1); g.lineTo((x+1)*c,y*c+1); }
      g.stroke();
    });
  }
  // massi
  for (i=0;i<W*H;i++) if (s.obj[i]==="rock"){
    x=i%W; y=(i/W)|0; var cx=x*c+c/2, cy=y*c+c/2;
    g.fillStyle="rgba(0,0,0,0.28)"; g.beginPath(); g.ellipse(cx+c*0.06,cy+c*0.1,c*0.4,c*0.3,0,0,7); g.fill();
    var rg=g.createRadialGradient(cx-c*0.12,cy-c*0.14,c*0.05,cx,cy,c*0.42); rg.addColorStop(0,"#b3b0a8"); rg.addColorStop(1,"#6b6862");
    g.fillStyle=rg; g.beginPath(); g.moveTo(cx-c*0.38,cy+c*0.12); g.quadraticCurveTo(cx-c*0.4,cy-c*0.3,cx-c*0.05,cy-c*0.36); g.quadraticCurveTo(cx+c*0.38,cy-c*0.3,cx+c*0.38,cy+c*0.05); g.quadraticCurveTo(cx+c*0.3,cy+c*0.32,cx,cy+c*0.3); g.quadraticCurveTo(cx-c*0.3,cy+c*0.32,cx-c*0.38,cy+c*0.12); g.fill();
    if (season==="winter"){ g.fillStyle="rgba(250,252,255,0.9)"; g.beginPath(); g.ellipse(cx-c*0.04,cy-c*0.24,c*0.22,c*0.09,0,0,7); g.fill(); }
  }
  // vignetta
  var vg=g.createRadialGradient(W*c/2,H*c/2,Math.min(W,H)*c*0.35,W*c/2,H*c/2,Math.max(W,H)*c*0.75);
  vg.addColorStop(0,"rgba(0,0,0,0)"); vg.addColorStop(1,"rgba(0,10,20,0.28)"); g.fillStyle=vg; g.fillRect(0,0,W*c,H*c);
}

function lerpK(dt,rate){ return reduce ? 1 : 1-Math.exp(-dt*rate); }

function drawScene(view, s, w, d, t, dt, o){
  var g=view.g, c=view.cell, W=s.W, H=s.H, season=o.season, P=PAL[season]||PAL.spring;
  var bgKey=W+"x"+H+"|"+c+"|"+view.dpr+"|"+season+"|"+s.h.join("");
  if (view.bgKey!==bgKey){ buildBg(view,s,season); view.bgKey=bgKey; }
  var kW=lerpK(dt,5), kB=lerpK(dt,16), kF=lerpK(dt,11), i, x, y, q;
  for (i=0;i<W*H;i++){ d.vis[i]+=((w.wet[i]?1:0)-d.vis[i])*kW; d.dd[i]+=((w.wet[i]?w.depth[i]:0)-d.dd[i])*kW; }
  d.rx+=(s.bx-d.rx)*kB; d.ry+=(s.by-d.ry)*kB;
  g.setTransform(view.dpr,0,0,view.dpr,0,0);
  g.drawImage(view.bg,0,0,W*c,H*c);

  // ---- acqua ----
  for (y=0;y<H;y++) for (x=0;x<W;x++){
    i=y*W+x; var v=d.vis[i]; if (v<0.02) continue;
    var fz=frozenAt(s,i);
    g.globalAlpha=Math.min(1,v)*0.94; g.fillStyle=waterColor(d.dd[i]); g.fillRect(x*c,y*c,c+0.5,c+0.5);
    if (fz){
      g.globalAlpha=Math.min(1,v); g.fillStyle="rgba(214,236,247,0.9)"; g.fillRect(x*c,y*c,c+0.5,c+0.5);
      g.strokeStyle="rgba(120,165,195,0.65)"; g.lineWidth=1;
      g.beginPath(); g.moveTo(x*c+hash(x,y,1)*c,y*c); g.lineTo(x*c+c*0.5,y*c+hash(x,y,2)*c); g.lineTo(x*c+c,y*c+hash(x,y,3)*c); g.stroke();
      g.globalAlpha=1; continue;
    }
    if (s.pond && s.pond[i]){ drawLily(g,x,y,c,t,season); g.globalAlpha=1; }
    if (s.winter){ g.globalAlpha=1; g.fillStyle="#174d78"; g.fillRect(x*c,y*c,c,c); g.strokeStyle="rgba(240,248,255,0.95)"; g.lineWidth=3; g.beginPath(); g.ellipse(x*c+c/2,y*c+c/2,c*0.42,c*0.38,0,0,7); g.stroke(); continue; }
    g.globalAlpha=Math.min(1,v)*0.55; g.strokeStyle="#e9f7ff"; g.lineWidth=1.4;
    if (w.wet[i] && w.depth[i]<=0 && w.par[i]>=0){
      var p=w.par[i], fdx=(p%W)-x, fdy=((p/W)|0)-y;
      for (q=0;q<3;q++){
        var ph=reduce?0.2+q*0.3:((t/1300+q/3+hash(x,y,q))%1), cx=x*c+c/2+fdx*(ph-0.5)*c, cy=y*c+c/2+fdy*(ph-0.5)*c, off=(q-1)*0.25*c;
        g.globalAlpha=Math.min(1,v)*0.55*Math.sin(ph*Math.PI);
        g.beginPath(); g.moveTo(cx-fdx*c*0.12+fdy*off, cy-fdy*c*0.12+fdx*off); g.lineTo(cx+fdx*c*0.12+fdy*off, cy+fdy*c*0.12+fdx*off); g.stroke();
      }
    } else if (w.depth[i]>0){
      var ph2=reduce?0:Math.sin(t/1100+hash(x,y,3)*6.28);
      g.globalAlpha=Math.min(1,v)*(0.14+0.12*ph2);
      g.beginPath(); g.arc(x*c+c*(0.3+0.4*hash(x,y,4)), y*c+c*(0.3+0.4*hash(x,y,5)), c*0.13, Math.PI*1.1, Math.PI*1.9); g.stroke();
      g.globalAlpha=Math.min(1,v)*(0.1+0.08*Math.sin(t/1500+hash(x,y,6)*6.28));
      g.beginPath(); g.arc(x*c+c*(0.25+0.5*hash(x,y,7)), y*c+c*(0.3+0.5*hash(x,y,8)), c*0.08, Math.PI*1.15, Math.PI*1.85); g.stroke();
    }
    // schiuma lungo la riva
    g.globalAlpha=Math.min(1,v)*(0.35+0.15*(reduce?0:Math.sin(t/700+x*1.7+y)));
    g.strokeStyle="#f2fbff"; g.lineWidth=Math.max(1.2,c*0.05);
    g.beginPath();
    if (x>0 && !w.wet[i-1]){ g.moveTo(x*c+1,y*c); g.lineTo(x*c+1,(y+1)*c); }
    if (x<W-1 && !w.wet[i+1]){ g.moveTo((x+1)*c-1,y*c); g.lineTo((x+1)*c-1,(y+1)*c); }
    if (y>0 && !w.wet[i-W]){ g.moveTo(x*c,y*c+1); g.lineTo((x+1)*c,y*c+1); }
    if (y<H-1 && !w.wet[i+W]){ g.moveTo(x*c,(y+1)*c-1); g.lineTo((x+1)*c,(y+1)*c-1); }
    g.stroke();
    g.globalAlpha=1;
  }
  // sorgente
  if (s.src>=0){
    var sx=s.src%W, sy=(s.src/W)|0, sph=reduce?0:(t/600)%1;
    g.strokeStyle="rgba(255,255,255,0.8)"; g.lineWidth=2;
    g.save(); g.translate(sx*c+c/2, sy*c+c/2); g.rotate(sx===0?0:sx===W-1?Math.PI:sy===0?Math.PI/2:-Math.PI/2);
    for (q=0;q<2;q++){ var ox=(-0.25+q*0.25+sph*0.25)*c; g.beginPath(); g.moveTo(ox-c*0.08,-c*0.14); g.lineTo(ox+c*0.06,0); g.lineTo(ox-c*0.08,c*0.14); g.stroke(); }
    g.restore();
  }
  // ---- lupi: sentieri, tane, pericolo ----
  s.wolves.forEach(function(f){
    g.save(); g.strokeStyle="rgba(60,40,30,0.4)"; g.lineWidth=Math.max(2,c*0.06); g.setLineDash([2,c*0.16]); g.lineCap="round";
    g.restore();
    var den=f.den, ddx=(den%W)*c+c/2, ddy=((den/W)|0)*c+c/2;
    g.fillStyle="#5b5650"; for (q=0;q<5;q++){ g.beginPath(); g.arc(ddx+Math.cos(q*1.26)*c*0.3, ddy+Math.sin(q*1.26)*c*0.3, c*0.12,0,7); g.fill(); }
    g.fillStyle="#1d1712"; g.beginPath(); g.ellipse(ddx,ddy,c*0.22,c*0.17,0,0,7); g.fill();
  });
  if (!o.noDanger && s.wolves.length){
    var dz=dangerCells(s,w), pulse=reduce?0.3:0.24+0.08*Math.sin(t/260);
    g.fillStyle="rgba(225,45,35,"+pulse+")";
    for (i=0;i<W*H;i++) if (dz[i]) g.fillRect((i%W)*c,((i/W)|0)*c,c,c);
    s.wolves.forEach(function(f){ var nx=wolfNext(s,w,f); if (nx && nx.pos!==f.pos){ var pc=nx.pos; g.save(); g.strokeStyle="rgba(255,90,70,0.9)"; g.lineWidth=2; g.setLineDash([4,3]); g.strokeRect((pc%W)*c+4,((pc/W)|0)*c+4,c-8,c-8); g.restore(); } });
  }
  // ---- oggetti ----
  for (y=0;y<H;y++) for (x=0;x<W;x++){
    i=y*W+x; var ccx=x*c+c/2, ccy=y*c+c/2, ob=s.obj[i];
    if (s.dam[i]) drawDam(g,ccx,ccy,c,s.dam[i],x,y,w.wet[i],t);
    if (ob==="stump") drawStump(g,ccx,ccy,c,season);
    if (ob==="mud") drawMud(g,ccx,ccy,c,x,y);
    if (s.item[i]==="log"){
      var bob=w.wet[i]&&!frozenAt(s,i)&&!reduce?Math.sin(t/500+x)*c*0.03:0, lx=ccx, ly=ccy, ang=0;
      var an=o.logAnim && o.logAnim[i];
      if (an){ var pp=trailPos(an,t,W,c); if (pp){ lx=pp.x; ly=pp.y; ang=pp.a; } else delete o.logAnim[i]; }
      drawLog(g,lx,ly+bob,c,w.wet[i]&&!frozenAt(s,i),ang);
    }
    if (ob==="tree") drawTree(g,ccx,ccy,c,x,y,P,season,t);
    if (ob==="lodge"){
      var lg=s.lodges.filter(function(l){ return l.i===i; })[0], info=null;
      if (lg && lg.range){ var ls=lodgeStatus(s,w,lg); info={ ok:ls.ok, label:ls.ok?"✓ "+ls.lvl:(ls.lvl===null?"–":ls.lvl)+" → "+ls.need }; }
      else if (s.need>0) info={ ok:s.stock>=s.need, label:"Scorte "+s.stock+"/"+s.need };
      drawLodge(g,ccx,ccy,c,info,o.noLabels,season,t);
    }
  }
  // tronchi persi oltre il bordo
  if (o.lostLogs) for (var li=o.lostLogs.length-1; li>=0; li--){
    var lg3=o.lostLogs[li], cells=lg3.cells.slice(0,-1), last=cells[cells.length-1], prev=cells.length>1?cells[cells.length-2]:last;
    var ext={ cells:cells.concat([last]), t0:lg3.t0 }, pq=trailPos(ext,t,W,c,true);
    if (!pq){ o.lostLogs.splice(li,1); continue; }
    g.save(); g.globalAlpha=pq.fade; drawLog(g,pq.x,pq.y,c,true,pq.a); g.restore();
  }
  // albero che cade
  game.fx = game.fx.filter(function(e){ return t-e.t0<600; });
  if (o.fx) o.fx.forEach(function(e){
    var p=Math.min(1,(t-e.t0)/550), dd=DIRS[e.dir], ang=Math.atan2(dd[1],dd[0]);
    g.save(); g.globalAlpha=1-p*p; g.translate(e.x*c+c/2, e.y*c+c/2);
    var dist2=p*p*c*0.9; g.translate(Math.cos(ang)*dist2, Math.sin(ang)*dist2); g.scale(1-p*0.25,1-p*0.25);
    drawTree(g,0,0,c,e.x,e.y,P,season,t); g.restore();
  });
  // aiuto e bersaglio
  // da dove esce l'acqua di ogni lago (sfioro): frecce bianche lungo la corrente
  drawOutlets(g,c,s,w,t);
  var coachList = Array.isArray(o.coachAt) ? o.coachAt : (o.coachAt>=0 ? [o.coachAt] : []);
  coachList.forEach(function(ca){
    if (ca<0) return;
    var tx=ca%W, ty=(ca/W)|0, pl=reduce?0.5:(Math.sin(t/260)+1)/2;
    g.save(); g.fillStyle="rgba(255,210,138,"+(0.12+0.12*pl)+")"; g.fillRect(tx*c,ty*c,c,c);
    g.strokeStyle="#ffd28a"; g.lineWidth=3; g.globalAlpha=0.5+0.5*pl;
    g.beginPath(); g.arc(tx*c+c/2,ty*c+c/2,c*(0.55+0.12*pl),0,7); g.stroke(); g.restore();
  });
  if (o.action!=null){ var ax=o.action%W, ay=(o.action/W)|0; g.save(); g.strokeStyle="#ffb35c"; g.lineWidth=2.5; g.setLineDash([6,4]); g.lineDashOffset=reduce?0:-t/60; g.strokeRect(ax*c+3,ay*c+3,c-6,c-6); g.restore();
    if (o.actionKind==="dig"){ // anteprima: quota prima → dopo, e cosa succede al lago
      var lb=s.h[o.action]+" → "+(s.h[o.action]-1), pv=digPreview(s,w,o.action);
      g.font="700 "+Math.max(10,Math.round(c*0.24))+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle";
      var bw=g.measureText(lb).width+12, bx2=ax*c+c/2, by2=ay*c+c*0.5;
      g.fillStyle="rgba(92,62,36,0.92)"; g.beginPath(); g.roundRect(bx2-bw/2,by2-c*0.17,bw,c*0.34,c*0.17); g.fill();
      g.fillStyle="#fff"; g.fillText(lb,bx2,by2+1);
      if (pv){
        var bw2=g.measureText(pv.text).width+12, by3=by2+c*0.4;
        g.fillStyle=pv.mood>0?"#2b8a4a":pv.mood<0?"#b8372a":"rgba(30,60,90,0.92)"; g.beginPath(); g.roundRect(bx2-bw2/2,by3-c*0.17,bw2,c*0.34,c*0.17); g.fill();
        g.fillStyle="#fff"; g.fillText(pv.text,bx2,by3+1);
      }
    }
  }
  // castoro
  var moving=Math.hypot(s.bx-d.rx,s.by-d.ry), bx=d.rx, by=d.ry;
  if (d.bump){ var bp=(t-d.bump.t)/220; if (bp<1){ var bo=Math.sin(bp*Math.PI)*0.12; bx+=d.bump.dx*bo; by+=d.bump.dy*bo; } else d.bump=null; }
  drawBeaver(g, bx*c+c/2, by*c+c/2, c, t, s.face, inWater(s,w), s.carry, s.under, moving);
  if (o.splash && t-o.splash<1200){
    var sp=(t-o.splash)/1200; g.strokeStyle="rgba(255,255,255,"+(1-sp)+")"; g.lineWidth=3;
    for (q=0;q<3;q++){ var rr=0.4+sp*2.4-q*0.45; if (rr>0){ g.beginPath(); g.arc(d.rx*c+c/2, d.ry*c+c/2, c*rr,0,7); g.stroke(); } }
  }
  // lupi
  s.wolves.forEach(function(f,k){
    var dw=d.wolves[k], wc=wolfCell(f), wx=wc%W, wy=(wc/W)|0, ddx2=wx-dw.x, ddy2=wy-dw.y;
    if (Math.abs(ddx2)+Math.abs(ddy2)>0.05) dw.a=Math.atan2(ddy2,ddx2);
    var far=Math.abs(ddx2)+Math.abs(ddy2)>1.5, kk=far?lerpK(dt,4):kF;
    dw.x+=ddx2*kk; dw.y+=ddy2*kk;
    drawWolf(g, dw.x*c+c/2, dw.y*c+c/2, c, dw.a, f.rest, t, Math.hypot(ddx2,ddy2));
  });
  if (o.hint) drawHint(g,c,s,d,o.hint,t);
  // particelle
  drawParticles(g,c,dt,game.parts);
  // notte → alba
  if (o.night!=null){
    var f2=o.night;
    g.fillStyle="rgba(16,26,70,"+(0.26*(1-f2))+")"; g.fillRect(0,0,W*c,H*c);
    if (f2>0.5){ g.fillStyle="rgba(255,150,80,"+(0.16*Math.pow((f2-0.5)/0.5,2))+")"; g.fillRect(0,0,W*c,H*c); }
  }
  drawAmbient(g,c,W,H,dt,t,season,o.amb);
  // etichette sopra a tutto
  if (!o.noLabels) for (i=0;i<W*H;i++) if (s.obj[i]==="lodge"){
    var lg2=s.lodges.filter(function(l){ return l.i===i; })[0], inf=null;
    if (lg2 && lg2.range){ var ls2=lodgeStatus(s,w,lg2); inf={ ok:ls2.ok, label:ls2.ok?"✓ "+ls2.lvl:(ls2.lvl===null?"–":ls2.lvl)+" → "+ls2.need }; }
    else if (s.need>0) inf={ ok:s.stock>=s.need, label:"Scorte "+s.stock+"/"+s.need };
    if (lg2) drawLodgeBadge(g,(i%W)*c+c/2,((i/W)|0)*c+c/2,c,lg2,s,w);
  }
  if (o.quote){
    g.font="700 "+Math.max(9,Math.round(c*0.2))+"px ui-monospace, Menlo, monospace"; g.textBaseline="top"; g.textAlign="left";
    for (i=0;i<W*H;i++){ g.fillStyle = w.wet[i] ? "rgba(255,255,255,0.75)" : season==="winter" ? "rgba(60,80,95,0.6)" : "rgba(25,35,15,0.55)"; g.fillText(String(s.h[i]), (i%W)*c+3, ((i/W)|0)*c+2); }
  }
  if (o.hover>=0){ var hx=o.hover%W, hy=(o.hover/W)|0; g.strokeStyle="rgba(255,255,255,0.6)"; g.lineWidth=1; g.strokeRect(hx*c+0.5,hy*c+0.5,c-1,c-1); }
}

// Posizione lungo un percorso di caselle: 5 caselle al secondo.
function trailPos(an,t,W,c,lost){
  var n=an.cells.length-1; if (n<=0) return null;
  var p=(t-an.t0)/1000*5; if (p>=n) return lost ? null : null;
  var k=Math.floor(p), f=p-k, a=an.cells[k], b=an.cells[k+1];
  var ax=(a%W)*c+c/2, ay=((a/W)|0)*c+c/2, bx=(b%W)*c+c/2, by=((b/W)|0)*c+c/2;
  return { x:ax+(bx-ax)*f, y:ay+(by-ay)*f, a:Math.atan2(by-ay,bx-ax)*0.25, fade: lost && k===n-1 ? 1-f : 1 };
}
// Anteprima di uno scavo: come cambia il lago dove si trova il castoro e se le tane migliorano o peggiorano.
var previewCache={ key:"", val:null };
function digPreview(s,w,target){
  var key=target+"|"+s.h.join("")+"|"+s.dam.join("");
  if (previewCache.key===key) return previewCache.val;
  var s2=cloneState(s); s2.h[target]--; var w2=computeWater(s2), val=null;
  var here=hereIdx(s), before=w.wet[here]&&w.depth[here]>0 ? w.S[here] : null, after=w2.wet[here]&&w2.depth[here]>0 ? w2.S[here] : null;
  var score=function(ww){ var n=0; s.lodges.forEach(function(lg){ if (lg.range && lodgeStatus(s,ww,lg).ok) n++; }); return n; };
  var sb=score(w), sa=score(w2), lostLodge=s.lodges.some(function(lg){ return lg.range && w.wet[lg.i] && w.depth[lg.i]>0 && !(w2.wet[lg.i] && w2.depth[lg.i]>0); });
  if (before!==null && before!==after) val={ text:"lago "+before+" → "+(after===null?"vuoto":after), mood: sa>sb?1:(sa<sb||after===null||lostLodge)?-1:0 };
  else if (sa!==sb) val={ text: sa>sb ? "la tana si allaga bene" : "la tana peggiora", mood: sa>sb?1:-1 };
  previewCache={ key:key, val:val };
  return val;
}
// Lo sfioro: dove la corrente lascia un lago (acqua ferma → acqua che scorre) disegna una freccia che pulsa.
function drawOutlets(g,c,s,w,t){
  if (s.src<0 || s.winter) return;
  var W=s.W, a=s.src, n=0;
  while (a>=0 && n++<W*s.H){
    var b=w.par[a]; if (b<0) break;
    if (w.depth[a]>0 && w.depth[b]<=0){
      var ax=(a%W)*c+c/2, ay=((a/W)|0)*c+c/2, bx=(b%W)*c+c/2, by=((b/W)|0)*c+c/2, ang=Math.atan2(by-ay,bx-ax);
      var ph=reduce?0.5:((t/900)%1);
      g.save(); g.translate((ax+bx)/2,(ay+by)/2); g.rotate(ang);
      g.strokeStyle="rgba(255,255,255,0.95)"; g.lineWidth=Math.max(2.5,c*0.08); g.lineCap="round"; g.lineJoin="round";
      g.shadowColor="rgba(0,40,80,0.6)"; g.shadowBlur=4;
      for (var k=0;k<2;k++){ var ox=(-0.18+k*0.22+ph*0.12)*c; g.globalAlpha=0.55+0.45*Math.sin((ph+k*0.5)*Math.PI);
        g.beginPath(); g.moveTo(ox-c*0.1,-c*0.16); g.lineTo(ox+c*0.06,0); g.lineTo(ox-c*0.1,c*0.16); g.stroke(); }
      g.restore();
    }
    a=b;
  }
}
function drawHint(g,c,s,d,h,t){
  var W=s.W, pulse=reduce?0.5:(Math.sin((t-h.t0)/220)+1)/2, px=d.rx*c+c/2, py=d.ry*c+c/2;
  g.save();
  // percorso tratteggiato dal castoro attraverso le caselle in cui si muove
  g.strokeStyle="rgba(255,226,120,0.9)"; g.lineWidth=Math.max(2,c*0.07); g.setLineDash([c*0.12,c*0.1]); g.lineDashOffset=reduce?0:-(t/40); g.lineCap="round";
  g.beginPath(); g.moveTo(px,py);
  h.marks.forEach(function(m){ if (m.move){ g.lineTo((m.cell%W)*c+c/2, ((m.cell/W)|0)*c+c/2); } });
  g.stroke(); g.setLineDash([]);
  // più mosse sulla stessa casella diventano un solo segno ("1·2")
  var groups=[]; h.marks.forEach(function(m){ var gr=groups.filter(function(x){ return x.cell===m.cell; })[0];
    if (gr){ gr.nums.push(m.n); if (m.label && gr.label.indexOf(m.label)<0) gr.label=gr.label?gr.label+" · "+m.label:m.label; }
    else groups.push({ cell:m.cell, n:m.n, nums:[m.n], label:m.label||"" }); });
  groups.reverse().forEach(function(m){
    var cx=(m.cell%W)*c+c/2, cy=((m.cell/W)|0)*c+c/2, first=m.n===1, r=c*(first?0.24+0.05*pulse:0.18)*(m.nums.length>1?1.25:1);
    if (first){ g.fillStyle="rgba(255,226,120,"+(0.18+0.15*pulse)+")"; g.fillRect((m.cell%W)*c,((m.cell/W)|0)*c,c,c); }
    g.fillStyle=first?"#ffd84a":"rgba(255,226,120,0.85)"; g.strokeStyle="#5a3d00"; g.lineWidth=2;
    g.beginPath(); g.arc(cx,cy,r,0,7); g.fill(); g.stroke();
    g.fillStyle="#3a2600"; g.font="800 "+Math.max(10,Math.round(r*(m.nums.length>1?0.8:1.2)))+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle";
    g.fillText(m.nums.join("·"),cx,cy+1);
    if (m.label){
      g.font="700 "+Math.max(10,Math.round(c*0.2))+"px system-ui, sans-serif";
      var tw=g.measureText(m.label).width+10, ty=cy+r+c*0.16;
      g.fillStyle="rgba(58,38,0,0.9)"; g.beginPath(); g.roundRect(cx-tw/2,ty-c*0.13,tw,c*0.26,c*0.13); g.fill();
      g.fillStyle="#ffe9a8"; g.fillText(m.label,cx,ty+1);
    }
  });
  g.restore();
}
function drawParticles(g,c,dt,arr){
  for (var k=arr.length-1;k>=0;k--){
    var p=arr[k]; p.life+=dt; if (p.life>=p.max){ arr.splice(k,1); continue; }
    var dr=Math.exp(-(p.drag||0)*dt); p.vx*=dr; p.vy*=dr; p.x+=p.vx*dt; p.y+=p.vy*dt;
    var a=1-p.life/p.max;
    g.fillStyle="rgba("+p.color+","+a+")";
    g.beginPath(); g.arc(p.x*c,p.y*c,p.size*c*(p.glow?1+0.5*a:1),0,7); g.fill();
  }
}
function drawAmbient(g,c,W,H,dt,t,season,amb){
  if (reduce || !amb) return;
  var want = season==="winter" ? 34 : season==="autumn" ? 12 : 14;
  while (amb.length<want) amb.push({ x:Math.random()*W, y:Math.random()*H, ph:Math.random()*6.28, s:rnd(0.5,1) });
  for (var k=0;k<amb.length;k++){
    var p=amb[k];
    if (season==="winter"){ p.y+=dt*0.5*p.s; p.x+=Math.sin(t/900+p.ph)*dt*0.2; if (p.y>H){ p.y=-0.2; p.x=Math.random()*W; } g.fillStyle="rgba(255,255,255,"+(0.5+0.4*p.s)+")"; g.beginPath(); g.arc(p.x*c,p.y*c,c*0.03*p.s+0.6,0,7); g.fill(); }
    else if (season==="autumn"){ p.y+=dt*0.35*p.s; p.x+=Math.sin(t/700+p.ph)*dt*0.5; if (p.y>H){ p.y=-0.2; p.x=Math.random()*W; } g.save(); g.translate(p.x*c,p.y*c); g.rotate(t/600*p.s+p.ph); g.fillStyle=k%2?"rgba(214,120,40,0.85)":"rgba(230,170,60,0.85)"; g.fillRect(-c*0.05,-c*0.025,c*0.1,c*0.05); g.restore(); }
    else { p.x+=Math.cos(t/1300+p.ph)*dt*0.25; p.y+=Math.sin(t/1100+p.ph*1.3)*dt*0.2; if (p.x<0) p.x+=W; if (p.x>W) p.x-=W; if (p.y<0) p.y+=H; if (p.y>H) p.y-=H;
      var gl=0.35+0.45*Math.max(0,Math.sin(t/500+p.ph*3)); g.fillStyle="rgba(255,240,150,"+gl+")"; g.beginPath(); g.arc(p.x*c,p.y*c,c*0.035+1,0,7); g.fill();
      g.fillStyle="rgba(255,240,150,"+(gl*0.25)+")"; g.beginPath(); g.arc(p.x*c,p.y*c,c*0.1,0,7); g.fill(); }
  }
}
function drawLily(g,x,y,c,t,season){
  g.globalAlpha=0.22; g.fillStyle="#7fe0c8"; g.fillRect(x*c,y*c,c+0.5,c+0.5); g.globalAlpha=1;
  for (var q=0;q<2;q++){
    var px=x*c+c*(0.25+0.5*hash(x,y,q+120)), py=y*c+c*(0.25+0.5*hash(x,y,q+130)), r=c*(0.12+0.05*hash(x,y,q+140)), rot=hash(x,y,q+150)*6.28+(reduce?0:Math.sin(t/2000+q+x)*0.15);
    g.fillStyle=season==="autumn"?"#7d8a3a":"#3f8f45"; g.beginPath(); g.moveTo(px,py); g.arc(px,py,r,rot+0.35,rot+6.0); g.closePath(); g.fill();
    g.strokeStyle="rgba(20,60,25,0.5)"; g.lineWidth=1; g.beginPath(); g.moveTo(px,py); g.lineTo(px+Math.cos(rot+3.2)*r*0.8,py+Math.sin(rot+3.2)*r*0.8); g.stroke();
    if (hash(x,y,q+160)<0.3){ g.fillStyle=hash(x,y,q+170)<0.5?"#fbe3ef":"#fff6c8"; for (var k=0;k<5;k++){ var a=k*1.26+rot; g.beginPath(); g.ellipse(px+Math.cos(a)*r*0.25,py+Math.sin(a)*r*0.25,r*0.22,r*0.1,a,0,7); g.fill(); } g.fillStyle="#f3c94a"; g.beginPath(); g.arc(px,py,r*0.12,0,7); g.fill(); }
  }
}
function drawDam(g,cx,cy,c,lvl,x,y,wet,t){
  if (lvl===2){ g.fillStyle="#4a3524"; g.beginPath(); g.ellipse(cx,cy,c*0.47,c*0.41,0,0,7); g.fill(); }
  g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(cx+c*0.04,cy+c*0.06,c*0.44,c*0.34,0,0,7); g.fill();
  for (var q=0;q<(lvl===2?6:4);q++){
    var a=(hash(x,y,q+40)-0.5)*1.4+(q%2?0.6:-0.6), len=c*(0.7+0.2*hash(x,y,q+50)), ox=(hash(x,y,q+60)-0.5)*c*0.3, oy=(hash(x,y,q+70)-0.5)*c*0.3;
    g.save(); g.translate(cx+ox,cy+oy); g.rotate(a);
    g.fillStyle=q%2?"#8a5d33":"#734b28"; g.beginPath(); g.roundRect(-len/2,-c*0.065,len,c*0.13,c*0.06); g.fill();
    g.fillStyle="rgba(255,220,170,0.18)"; g.fillRect(-len/2+2,-c*0.05,len-4,c*0.03);
    g.fillStyle="#c9a06a"; g.beginPath(); g.arc(len/2,0,c*0.06,0,7); g.fill(); g.restore();
  }
  if (lvl===2){ g.fillStyle="rgba(74,53,36,0.6)"; g.beginPath(); g.ellipse(cx,cy,c*0.3,c*0.22,0.3,0,7); g.fill(); }
  if (wet && !reduce){ g.fillStyle="rgba(240,250,255,"+(0.35+0.2*Math.sin(t/200+x))+")"; for (q=0;q<3;q++){ g.beginPath(); g.arc(cx+(q-1)*c*0.22, cy+c*0.3+Math.sin(t/150+q)*c*0.03, c*0.06,0,7); g.fill(); } }
}
function drawStump(g,cx,cy,c,season){
  g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(cx+c*0.04,cy+c*0.05,c*0.2,c*0.16,0,0,7); g.fill();
  g.fillStyle="#9a7346"; g.beginPath(); g.arc(cx,cy,c*0.18,0,7); g.fill();
  g.fillStyle="#d2ad78"; g.beginPath(); g.arc(cx,cy,c*0.14,0,7); g.fill();
  g.strokeStyle="#9a7346"; g.lineWidth=1; g.beginPath(); g.arc(cx,cy,c*0.09,0,7); g.stroke(); g.beginPath(); g.arc(cx,cy,c*0.04,0,7); g.stroke();
  if (season==="winter"){ g.fillStyle="rgba(250,252,255,0.85)"; g.beginPath(); g.arc(cx-c*0.04,cy-c*0.04,c*0.08,0,7); g.fill(); }
}
function drawMud(g,cx,cy,c,x,y){
  g.fillStyle="#3f2e20"; g.beginPath(); g.ellipse(cx,cy+c*0.04,c*0.42,c*0.32,0,0,7); g.fill();
  g.fillStyle="#5c4430"; g.beginPath(); g.ellipse(cx-c*0.04,cy,c*0.34,c*0.24,0,0,7); g.fill();
  g.fillStyle="rgba(255,240,210,0.25)"; for (var q=0;q<4;q++){ g.beginPath(); g.arc(cx+(hash(x,y,q)-0.5)*c*0.5, cy+(hash(x,y,q+7)-0.5)*c*0.3, c*0.035,0,7); g.fill(); }
}
function drawLog(g,cx,cy,c,wet,ang){
  if (ang){ g.save(); g.translate(cx,cy); g.rotate(ang); drawLog(g,0,0,c,wet,0); g.restore(); return; }
  if (wet){ g.strokeStyle="rgba(230,246,255,0.5)"; g.lineWidth=1.5; g.beginPath(); g.ellipse(cx,cy,c*0.42,c*0.2,0,0,7); g.stroke(); }
  else { g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(cx+c*0.03,cy+c*0.07,c*0.36,c*0.12,0,0,7); g.fill(); }
  g.fillStyle="#7d4f27"; g.beginPath(); g.roundRect(cx-c*0.34,cy-c*0.11,c*0.68,c*0.22,c*0.1); g.fill();
  g.fillStyle="rgba(255,220,170,0.2)"; g.fillRect(cx-c*0.3,cy-c*0.08,c*0.58,c*0.04);
  g.fillStyle="#d0a66e"; g.beginPath(); g.ellipse(cx+c*0.33,cy,c*0.05,c*0.11,0,0,7); g.fill();
}
function drawTree(g,cx,cy,c,x,y,P,season,t){
  var sway = reduce ? 0 : Math.sin(t/1400+hash(x,y,5)*6)*c*0.02;
  g.fillStyle="rgba(10,25,5,0.3)"; g.beginPath(); g.ellipse(cx+c*0.1,cy+c*0.12,c*0.4,c*0.32,0,0,7); g.fill();
  g.fillStyle="#5a3a1e"; g.beginPath(); g.arc(cx,cy,c*0.08,0,7); g.fill();
  for (var q=0;q<3;q++){ g.fillStyle=P.tree[q]; g.beginPath(); g.arc(cx+sway*(q+1)*0.5+(hash(x,y,q+80)-0.5)*c*0.25, cy+(hash(x,y,q+90)-0.5)*c*0.25-q*c*0.03, c*(0.33-q*0.06),0,7); g.fill(); }
  g.fillStyle="rgba(255,255,220,0.16)"; g.beginPath(); g.arc(cx-c*0.08+sway,cy-c*0.11,c*0.1,0,7); g.fill();
  if (season==="winter"){ g.fillStyle="rgba(248,252,255,0.92)"; g.beginPath(); g.arc(cx-c*0.06+sway,cy-c*0.08,c*0.17,0,7); g.arc(cx+c*0.1+sway,cy+c*0.04,c*0.1,0,7); g.fill(); }
}
function drawLodge(g,cx,cy,c,info,noLabel,season,t){
  g.fillStyle="rgba(0,0,0,0.3)"; g.beginPath(); g.ellipse(cx+c*0.05,cy+c*0.07,c*0.44,c*0.38,0,0,7); g.fill();
  var rg=g.createRadialGradient(cx-c*0.12,cy-c*0.12,c*0.05,cx,cy,c*0.42); rg.addColorStop(0,"#7a5634"); rg.addColorStop(1,"#4a321d");
  g.fillStyle=rg; g.beginPath(); g.arc(cx,cy,c*0.41,0,7); g.fill();
  g.strokeStyle="#9a6e42"; g.lineWidth=Math.max(1.5,c*0.04); g.lineCap="round";
  for (var k=0;k<10;k++){ var a=k*0.63+0.3; g.beginPath(); g.moveTo(cx+Math.cos(a)*c*0.1,cy+Math.sin(a)*c*0.1); g.lineTo(cx+Math.cos(a+0.45)*c*0.38,cy+Math.sin(a+0.45)*c*0.38); g.stroke(); }
  g.fillStyle="#2e1f13"; g.beginPath(); g.arc(cx,cy,c*0.06,0,7); g.fill();
  if (season==="winter"){ g.fillStyle="rgba(248,252,255,0.85)"; g.beginPath(); g.arc(cx-c*0.06,cy-c*0.07,c*0.2,0,7); g.fill(); g.fillStyle="#2e1f13"; g.beginPath(); g.arc(cx,cy,c*0.05,0,7); g.fill();
    if (!reduce){ for (var q=0;q<3;q++){ var ph=((t/2400)+q/3)%1; g.fillStyle="rgba(255,255,255,"+(0.4*(1-ph))+")"; g.beginPath(); g.arc(cx+Math.sin(ph*6+q)*c*0.08, cy-ph*c*0.7, c*(0.05+ph*0.08),0,7); g.fill(); } } }
  if (noLabel || !info) return;
  g.strokeStyle=info.ok?"#4fd17a":"#ff6b57"; g.lineWidth=3; g.setLineDash(info.ok?[]:[5,4]); g.beginPath(); g.arc(cx,cy,c*0.47,0,7); g.stroke(); g.setLineDash([]);
}
// Sopra la tana: da 1 a 3 gocce per la profondità richiesta (piene quando l'acqua ci arriva,
// tratteggiate quelle facoltative, rosse se l'acqua è troppa) e i tronchi da portare.
function dropPath(g,x,y,r){ g.beginPath(); g.moveTo(x,y-r*1.35); g.bezierCurveTo(x+r*0.55,y-r*0.55,x+r,y-r*0.1,x+r,y+r*0.25); g.arc(x,y+r*0.25,r,0,Math.PI); g.bezierCurveTo(x-r,y-r*0.1,x-r*0.55,y-r*0.55,x,y-r*1.35); g.closePath(); }
function drawLodgeBadge(g,cx,cy,c,lg,s,w){
  var items=[], r=Math.max(4,c*0.12), gap=r*2.5;
  if (lg.range){
    var st=lodgeStatus(s,w,lg), lvl=st.lvl===null?0:st.lvl, hi=Math.min(3,lg.range[1]), too=lvl>lg.range[1];
    for (var k=1;k<=Math.max(hi,lg.range[0]);k++) items.push({ t:"drop", fill: lvl>=k, opt: k>lg.range[0], red: too });
  }
  if (s.need>0 && s.lodges[0]===lg) for (var j=0;j<s.need;j++) items.push({ t:"log", fill: j<s.stock });
  if (!items.length) return;
  var wdt=items.length*gap+r*0.8, y=cy-c*0.68, x0=cx-wdt/2;
  g.fillStyle="rgba(15,22,18,0.72)"; g.beginPath(); g.roundRect(x0,y-r*1.9,wdt,r*3.6,r*1.8); g.fill();
  items.forEach(function(it,k){
    var x=x0+r*0.4+gap*(k+0.5);
    if (it.t==="drop"){
      dropPath(g,x,y,r);
      g.fillStyle = it.red ? "#ef5a48" : it.fill ? "#5fc0ee" : "rgba(255,255,255,0.12)"; g.fill();
      g.lineWidth=Math.max(1.2,r*0.28); g.strokeStyle = it.red ? "#ffd2cc" : "#fff"; g.setLineDash(it.opt&&!it.fill?[r*0.5,r*0.4]:[]); g.stroke(); g.setLineDash([]);
    } else {
      g.fillStyle = it.fill ? "#b07a44" : "rgba(255,255,255,0.12)"; g.strokeStyle="#fff"; g.lineWidth=Math.max(1,r*0.25);
      g.beginPath(); g.roundRect(x-r*1.05,y-r*0.45,r*2.1,r*0.9,r*0.45); g.fill(); g.stroke();
      g.fillStyle = it.fill ? "#e0b47a" : "rgba(255,255,255,0.3)"; g.beginPath(); g.ellipse(x+r*0.95,y,r*0.25,r*0.45,0,0,7); g.fill();
    }
  });
}
function lodgeLabel(g,cx,cy,c,info){
  var fs=Math.max(10,Math.round(c*0.22)), label=info.label.replace("–","0"), water=!/Scorte/.test(label);
  if (!water) label=label.replace("Scorte ","");
  g.font="800 "+fs+"px system-ui, sans-serif"; g.textAlign="left"; g.textBaseline="middle";
  var iw=fs*0.8, tw=g.measureText(label).width+iw+14, ty=cy-c*0.64, x0=cx-tw/2;
  g.fillStyle=info.ok?"#2b8a4a":"#b8372a"; g.beginPath(); g.roundRect(x0,ty-c*0.16,tw,c*0.32,c*0.16); g.fill();
  g.fillStyle="#fff";
  if (water){ var dx=x0+5+iw/2, dy=ty+1; g.beginPath(); g.moveTo(dx,dy-iw*0.55); g.quadraticCurveTo(dx+iw*0.45,dy,dx+iw*0.4,dy+iw*0.15); g.arc(dx,dy+iw*0.15,iw*0.4,0,Math.PI); g.quadraticCurveTo(dx-iw*0.45,dy,dx,dy-iw*0.55); g.fill(); }
  else { g.fillStyle="#d0a66e"; g.beginPath(); g.roundRect(x0+5,ty-iw*0.2,iw,iw*0.4,iw*0.2); g.fill(); g.fillStyle="#fff"; }
  g.fillText(label,x0+iw+9,ty+1);
}
function drawBeaver(g,cx,cy,c,t,face,swim,carry,under,moving){
  g.save(); g.translate(cx,cy);
  if (under){
    g.globalAlpha=0.45;
    var b=reduce?0:(t/700)%1; g.fillStyle="rgba(255,255,255,0.9)";
    g.beginPath(); g.arc(c*0.1,-c*(0.1+b*0.3),c*0.04,0,7); g.arc(-c*0.08,-c*(0.2+((b+0.5)%1)*0.3),c*0.03,0,7); g.fill();
    swim=false;
  }
  if (swim){ var r=reduce?0:(t/900)%1; g.strokeStyle="rgba(230,246,255,"+(0.6-0.5*r)+")"; g.lineWidth=1.5; g.beginPath(); g.ellipse(0,0,c*(0.38+0.1*r),c*(0.3+0.08*r),0,0,7); g.stroke(); }
  if (!under){ var hg=g.createRadialGradient(0,0,c*0.1,0,0,c*0.62); hg.addColorStop(0,"rgba(255,245,210,0.38)"); hg.addColorStop(1,"rgba(255,245,210,0)"); g.fillStyle=hg; g.beginPath(); g.arc(0,0,c*0.62,0,7); g.fill(); }
  var wob = reduce ? 0 : Math.sin(t/55)*Math.min(1,moving*5)*0.16;
  var breathe = reduce ? 1 : 1+Math.sin(t/600)*0.015;
  g.rotate(ANG[face]+wob); g.scale(breathe,breathe);
  if (!swim && !under){ g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(c*0.03,c*0.05,c*0.42,c*0.22,0,0,7); g.fill(); }
  var tailW = reduce ? 0 : Math.sin(t/240)*0.12*(swim?1.5:0.5);
  g.save(); g.translate(-c*0.24,0); g.rotate(tailW); g.fillStyle="#33231a"; g.beginPath(); g.ellipse(-c*0.11,0,c*0.15,c*0.1,0,0,7); g.fill();
  g.strokeStyle="rgba(120,95,70,0.55)"; g.lineWidth=1; for (var k=-1;k<=1;k++){ g.beginPath(); g.moveTo(-c*0.2,k*c*0.04); g.lineTo(-c*0.02,k*c*0.04); g.stroke(); } g.restore();
  var bg2=g.createRadialGradient(-c*0.04,-c*0.06,c*0.04,0,0,c*0.3); bg2.addColorStop(0,"#a36a3c"); bg2.addColorStop(1,"#7a4a28");
  g.fillStyle=bg2; g.globalAlpha*=swim?0.93:1; g.beginPath(); g.ellipse(0,0,c*0.27,c*0.2,0,0,7); g.fill();
  g.strokeStyle="rgba(40,20,5,0.55)"; g.lineWidth=Math.max(1,c*0.03); g.stroke(); g.globalAlpha=under?0.45:1;
  g.fillStyle="#7a4a28"; g.beginPath(); g.arc(c*0.24,0,c*0.13,0,7); g.fill();
  g.beginPath(); g.arc(c*0.2,-c*0.11,c*0.04,0,7); g.arc(c*0.2,c*0.11,c*0.04,0,7); g.fill();
  g.fillStyle="#f08a1e"; g.fillRect(c*0.35,-c*0.035,c*0.05,c*0.07);
  g.fillStyle="#1d130b"; g.beginPath(); g.arc(c*0.36,0,c*0.035,0,7); g.fill();
  g.fillStyle="#fff"; g.beginPath(); g.arc(c*0.27,-c*0.06,c*0.025,0,7); g.arc(c*0.27,c*0.06,c*0.025,0,7); g.fill();
  g.fillStyle="#111"; g.beginPath(); g.arc(c*0.275,-c*0.06,c*0.012,0,7); g.arc(c*0.275,c*0.06,c*0.012,0,7); g.fill();
  if (carry==="log"){ g.fillStyle="#7d4f27"; g.beginPath(); g.roundRect(c*0.38,-c*0.32,c*0.11,c*0.64,c*0.05); g.fill(); g.fillStyle="#d0a66e"; g.beginPath(); g.ellipse(c*0.435,-c*0.32,c*0.055,c*0.03,0,0,7); g.fill(); }
  if (carry==="mud"){ g.fillStyle="#4b3726"; g.beginPath(); g.arc(c*0.42,0,c*0.1,0,7); g.fill(); g.fillStyle="rgba(255,240,210,0.25)"; g.beginPath(); g.arc(c*0.4,-c*0.03,c*0.03,0,7); g.fill(); }
  g.restore();
}
function drawWolf(g,cx,cy,c,ang,rest,t,moving){
  g.save(); g.translate(cx,cy);
  if (rest>0){
    g.fillStyle="#7d8188"; g.beginPath(); g.arc(0,0,c*0.24,0,7); g.fill();
    g.fillStyle="#a7abb1"; g.beginPath(); g.arc(c*0.08,-c*0.05,c*0.1,0,7); g.fill();
    g.font="700 "+Math.max(10,Math.round(c*0.24))+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle";
    g.fillStyle="#fff"; g.fillText("zZ "+rest+"h", 0, -c*0.52 - (reduce?0:Math.sin(t/500)*c*0.04));
    g.restore(); return;
  }
  g.rotate(ang);
  g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(c*0.03,c*0.05,c*0.44,c*0.2,0,0,7); g.fill();
  var step = reduce ? 0 : Math.sin(t/70)*Math.min(1,moving*4);
  g.strokeStyle="#5d6168"; g.lineWidth=c*0.06; g.lineCap="round";
  [[0.17,1],[-0.17,-1]].forEach(function(l){ g.beginPath(); g.moveTo(c*l[0],c*0.1); g.lineTo(c*l[0]+step*c*0.08*l[1],c*0.2); g.moveTo(c*l[0],-c*0.1); g.lineTo(c*l[0]-step*c*0.08*l[1],-c*0.2); g.stroke(); });
  var wag=reduce?0:Math.sin(t/150)*0.25;
  g.save(); g.translate(-c*0.3,0); g.rotate(wag); g.fillStyle="#666a71"; g.beginPath(); g.ellipse(-c*0.14,0,c*0.17,c*0.08,0,0,7); g.fill(); g.restore();
  g.fillStyle="#7d8188"; g.beginPath(); g.ellipse(0,0,c*0.3,c*0.17,0,0,7); g.fill();
  g.strokeStyle="rgba(120,20,10,0.6)"; g.lineWidth=Math.max(1,c*0.035); g.stroke();
  g.fillStyle="#5d6168"; g.beginPath(); g.ellipse(-c*0.02,0,c*0.22,c*0.07,0,0,7); g.fill();
  g.fillStyle="#8c9097"; g.beginPath(); g.arc(c*0.28,0,c*0.13,0,7); g.fill();
  g.beginPath(); g.moveTo(c*0.36,-c*0.07); g.lineTo(c*0.52,0); g.lineTo(c*0.36,c*0.07); g.fill();
  g.fillStyle="#1a1a1a"; g.beginPath(); g.arc(c*0.51,0,c*0.03,0,7); g.fill();
  g.fillStyle="#5d6168"; g.beginPath(); g.moveTo(c*0.22,-c*0.1); g.lineTo(c*0.2,-c*0.2); g.lineTo(c*0.3,-c*0.11); g.fill();
  g.beginPath(); g.moveTo(c*0.22,c*0.1); g.lineTo(c*0.2,c*0.2); g.lineTo(c*0.3,c*0.11); g.fill();
  g.fillStyle="#ffd84a"; g.beginPath(); g.arc(c*0.34,-c*0.05,c*0.022,0,7); g.arc(c*0.34,c*0.05,c*0.022,0,7); g.fill();
  g.restore();
}
var ANG = { right:0, down:Math.PI/2, left:Math.PI, up:-Math.PI/2 };

// =================== PLANCIA ===================
var cv=$("cv"), box=$("box");
var view = { cv:cv, g:cv.getContext("2d"), cell:40, dpr:1, bg:null, bgKey:"" };
function resize(){
  if ($("game").hidden || !game.st) return;
  var s=game.st, bw=box.clientWidth, bh=box.clientHeight;
  if (!bw || !bh) return;
  var nc=Math.max(12, Math.min(84, Math.floor(Math.min(bw/s.W, bh/s.H)))), nd=Math.min(DPR_MAX, window.devicePixelRatio||1);
  if (nc===view.cell && nd===view.dpr && cv.width===Math.round(s.W*nc*nd) && cv.height===Math.round(s.H*nc*nd)) return;
  view.cell=nc; view.dpr=nd;
  cv.style.width=s.W*nc+"px"; cv.style.height=s.H*nc+"px";
  cv.width=Math.round(s.W*nc*nd); cv.height=Math.round(s.H*nc*nd);
}
if (window.ResizeObserver) new ResizeObserver(function(){ resize(); }).observe(box);
addEventListener("orientationchange",function(){ setTimeout(function(){ resize(); homeResize(); },250); });
var shortMQ=matchMedia("(max-height: 520px)");
function placeCoach(){}
placeCoach(); if (shortMQ.addEventListener) shortMQ.addEventListener("change",placeCoach);

// =================== HOME ===================
var DEMO = {
  season:"spring",
  h:["4444444444444444","4333333333333334","4333333333333334","4330333333333334","0000000000000000","4333333333333334","4333333333333334","4333333333333334","4444444444444444"],
  o:["................",".T..T.......T.T.","......T..T......","...L............","S.....B..E......","..........l.....","................","..T.......M..T..","................"],
  ranges:[[1,3]],
  wolves:[{ path:[[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,6],[7,6],[6,6],[5,6],[4,6],[3,6],[2,6]], start:5, dir:1 }]
};
var hcv=$("homeCv");
var home={ s:newState(DEMO), w:null, d:null, last:0, view:{ cv:hcv, g:hcv.getContext("2d"), cell:40, dpr:1, bg:null, bgKey:"" }, amb:[] };
home.w=calcWater(home.s); home.d=makeDisp(home.s,home.w);
function homeResize(){
  var W=innerWidth, H=innerHeight, s=home.s, v=home.view;
  v.cell=Math.ceil(Math.max(W/s.W, H/s.H)); v.dpr=Math.min(1.5, window.devicePixelRatio||1);
  hcv.style.width=s.W*v.cell+"px"; hcv.style.height=s.H*v.cell+"px";
  hcv.width=Math.round(s.W*v.cell*v.dpr); hcv.height=Math.round(s.H*v.cell*v.dpr);
}
function renderGrid(){
  var first=-1; for (var i=0;i<LEVELS.length;i++) if (!starsOf(i)){ first=i; break; }
  var total=0; for (i=0;i<LEVELS.length;i++) total+=starsOf(i);
  $("btnPlay").textContent = first<0 ? "Rigioca" : first>0 ? "Continua · livello "+(first+1) : "Gioca";
  $("starTotal").textContent = total+" / "+(LEVELS.length*3)+" ★";
  var html="", lastSeason=null;
  LEVELS.forEach(function(l,i){
    var G=GROUPS.filter(function(gr){ return i>=gr.from && i<=gr.to; })[0], grp=G?G.name:"";
    if (grp!==lastSeason){ if (lastSeason) html+='</div></div>'; html+='<div class="season" data-season="'+(G?G.season:"")+'"><h3>'+grp+'</h3><div class="lv-grid">'; lastSeason=grp; }
    var s=starsOf(i);
    html+='<button class="lv-card'+(i===first?' next':'')+'" data-lv="'+i+'"><span class="n">'+(i+1)+'</span><span class="nm">'+l.name+'</span><span class="tag">'+l.tag+'</span><span class="st" aria-label="'+s+' stelle su 3">'+"★".repeat(s)+"☆".repeat(3-s)+'</span></button>';
  });
  html+='</div></div>';
  $("lvGrid").innerHTML=html;
}
function homeEnter(){ renderGrid(); homeResize(); document.body.dataset.season="spring"; Sound.setDanger(false); Sound.music("home"); }
function goFullscreenLandscape(){
  if (!isTouch) return;
  try {
    var el=document.documentElement, p=el.requestFullscreen && el.requestFullscreen({ navigationUI:"hide" });
    if (p && p.then) p.then(function(){ try { var q=screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape"); if (q&&q.catch) q.catch(function(){}); } catch(e){} }).catch(function(){});
  } catch(e){}
}

// =================== CICLO ===================
var lastT=0;
function loop(t){
  var dt=Math.min(0.05,(t-(lastT||t))/1000); lastT=t;
  if (!document.hidden){
    if (!$("game").hidden && game.st){
      var a=(game.ended||game.modal)?null:actionFor(game.st,game.w,game.st.face);
      drawScene(view, game.st, game.w, game.disp, t, dt, {
        season:game.L.season, quote:game.quote, coachAt:game.modal?-1:game.coachAt, action:a?a.target:null, actionKind:a?a.kind:null, hover:game.hover,
        splash:game.splash, fx:game.fx, amb:game.amb, logAnim:game.logAnim, lostLogs:game.lostLogs, hint:(game.modal||game.ended)?null:game.hint, night:1-Math.max(0,game.st.hours)/game.L.hours
      });
    } else if (!$("home").hidden){
      if (t-home.last>1100){ home.last=t; home.s.wolves.forEach(function(f){
        var opts=nbrs(home.s,f.pos).filter(function(n){ return wolfWaits(home.s,home.w,n) && n!==f.prev; });
        if (!opts.length) opts=nbrs(home.s,f.pos).filter(function(n){ return wolfWaits(home.s,home.w,n); });
        if (opts.length){ f.prev=f.pos; f.pos=opts[Math.floor(Math.random()*opts.length)]; } }); }
      drawScene(home.view, home.s, home.w, home.d, t, dt, { season:"spring", quote:false, coachAt:-1, action:null, hover:-1, noLabels:true, noDanger:true, amb:home.amb, night:0.15 });
    }
  }
  requestAnimationFrame(loop);
}

// =================== INPUT ===================
document.addEventListener("keydown",function(e){
  if ($("game").hidden) return;
  var k=e.key.toLowerCase();
  if (game.modal==="intro"){ if (k===" "||k==="enter"||k==="escape"){ e.preventDefault(); closeModal(); Sound.play("start"); } return; }
  if (k==="m"){ Sound.setMusic(!Sound.musicOn); syncAudioButtons(); return; }
  if (k==="h"){ showHint(); return; }
  var map={ arrowup:"up", w:"up", arrowdown:"down", s:"down", arrowleft:"left", a:"left", arrowright:"right", d:"right" };
  if (map[k]){ e.preventDefault(); act("move",map[k]); }
  else if (k===" "||k==="e"||k==="enter"){ if (e.target.tagName==="BUTTON" && k!=="e") return; e.preventDefault(); act("action"); }
  else if (k==="q") act("drop");
  else if (k==="c") act("tail");
  else if (k==="x"){ if (game.st.wolves.length) act("wait"); }
  else if (k==="z"||k==="backspace"){ e.preventDefault(); doUndo(); }
  else if (k==="r") load(game.lv,{ intro:false });
  else if (k==="n" && game.ended==="win" && game.lv<LEVELS.length-1) load(game.lv+1);
});
// Croce: si attiva alla pressione (senza ritardo) e ripete se tieni premuto.
var holdTimer=0;
function stopHold(){ clearTimeout(holdTimer); clearInterval(holdTimer); holdTimer=0; }
document.querySelectorAll(".pad [data-dir]").forEach(function(b){
  b.addEventListener("pointerdown",function(e){
    e.preventDefault(); stopHold(); var dir=b.dataset.dir; act("move",dir);
    holdTimer=setTimeout(function(){ if (game.st.face!==dir) act("move",dir); holdTimer=setInterval(function(){ act("move",dir); },170); },320);
  });
  ["pointerup","pointerleave","pointercancel"].forEach(function(ev){ b.addEventListener(ev,stopHold); });
  b.addEventListener("click",function(e){ if (e.detail===0) act("move",b.dataset.dir); });
  b.addEventListener("contextmenu",function(e){ e.preventDefault(); });
});
$("padAct").addEventListener("pointerdown",function(e){ e.preventDefault(); act("action"); });
$("padAct").addEventListener("click",function(e){ if (e.detail===0) act("action"); });
$("btnAction").addEventListener("click",function(){ act("action"); });
$("btnDrop").addEventListener("click",function(){ act("drop"); });
$("btnTail").addEventListener("click",function(){ act("tail"); });
$("btnWait").addEventListener("click",function(){ act("wait"); });
$("btnUndo").addEventListener("click",doUndo);
$("btnHint").addEventListener("click",showHint);
// Audio: si sblocca al primo tocco o tasto; due interruttori (musica, suoni) in home e nel gioco
["pointerdown","keydown"].forEach(function(ev){ document.addEventListener(ev,function(){ Sound.unlock(); },true); });
function syncAudioButtons(){
  document.querySelectorAll("[data-audio=music]").forEach(function(b){ b.setAttribute("aria-pressed",Sound.musicOn); b.classList.toggle("muted",!Sound.musicOn); });
  document.querySelectorAll("[data-audio=sfx]").forEach(function(b){ b.setAttribute("aria-pressed",Sound.sfxOn); b.classList.toggle("muted",!Sound.sfxOn); });
}
document.querySelectorAll("[data-audio]").forEach(function(b){
  b.addEventListener("click",function(){ if (b.dataset.audio==="music") Sound.setMusic(!Sound.musicOn); else { Sound.setSfx(!Sound.sfxOn); Sound.play("ui"); } syncAudioButtons(); });
});
syncAudioButtons();
$("btnReset").addEventListener("click",function(){ load(game.lv,{ intro:false }); });
$("btnHelp").addEventListener("click",function(){ game.coachOff=false; updateUI(); showIntro(); });
$("btnHome").addEventListener("click",function(){ closeModal(); showScreen("home"); });

$("coachX").addEventListener("click",function(){ $("coach").classList.add("mini"); if (!isTouch){ game.coachOff=true; updateUI(); } });
$("coachTag").addEventListener("click",function(){ if ($("coach").classList.contains("mini")) openCoach(isTouch ? 7000 : 0); else $("coach").classList.add("mini"); });
$("btnPlay").addEventListener("click",function(){ goFullscreenLandscape(); var f=-1; for (var i=0;i<LEVELS.length;i++) if (!starsOf(i)){ f=i; break; } load(f<0?0:f); });
$("lvGrid").addEventListener("click",function(e){ var b=e.target.closest("[data-lv]"); if (b){ goFullscreenLandscape(); load(+b.dataset.lv); } });
$("modal").addEventListener("click",function(e){
  var b=e.target.closest("[data-do]"); if (!b) return;
  var d=b.dataset.do;
  if (d==="start"){ closeModal(); Sound.play("start"); }
  else if (d==="next") load(game.lv+1);
  else if (d==="reset") load(game.lv,{ intro:false });
  else if (d==="undo") doUndo();
  else if (d==="home"){ closeModal(); showScreen("home"); }
});
function cellAt(e){ var r=cv.getBoundingClientRect(), x=Math.floor((e.clientX-r.left)/view.cell), y=Math.floor((e.clientY-r.top)/view.cell); return idxAt(game.st,x,y); }
cv.addEventListener("pointermove",function(e){ if (e.pointerType!=="mouse") return; game.hover=cellAt(e); if (game.hover>=0) showCell(game.hover); });
cv.addEventListener("pointerleave",function(){ game.hover=-1; });
cv.addEventListener("contextmenu",function(e){ e.preventDefault(); });
var swipe=null;
cv.addEventListener("pointerup",function(e){
  if (!swipe || e.pointerId!==swipe.id) return;
  var dx=e.clientX-swipe.x, dy=e.clientY-swipe.y, d=Math.max(Math.abs(dx),Math.abs(dy)); var sw=swipe; swipe=null;
  if (d<view.cell*0.6){ sw.tap(); return; }
  var dir = Math.abs(dx)>Math.abs(dy) ? (dx>0?"right":"left") : (dy>0?"down":"up");
  if (game.st.face!==dir) act("move",dir); act("move",dir);
});
cv.addEventListener("pointercancel",function(){ swipe=null; });
cv.addEventListener("pointerdown",function(e){
  if (e.pointerType!=="mouse"){ var ev=e; swipe={ id:e.pointerId, x:e.clientX, y:e.clientY, tap:function(){ tapCell(ev); } }; return; }
  tapCell(e);
});
function tapCell(e){
  var i=cellAt(e); if (i<0) return; var s=game.st;
  showCell(i);
  var dx=(i%s.W)-s.bx, dy=((i/s.W)|0)-s.by;
  if (dx===0&&dy===0) act("action");
  else if (Math.abs(dx)+Math.abs(dy)===1) act("move", dx===1?"right":dx===-1?"left":dy===1?"down":"up");
}
addEventListener("resize",function(){ resize(); homeResize(); });
document.addEventListener("visibilitychange",function(){ lastT=0; });

document.querySelectorAll("[data-ic]").forEach(function(el){ el.innerHTML=icon(el.dataset.ic, 20); });
window.game=game;
window.__api={ load:load, act:act }; window.__hint=planHint;
showScreen("home");
requestAnimationFrame(loop);
})();
