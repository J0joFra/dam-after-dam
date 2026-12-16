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
// Un livello si sblocca con almeno 2 stelle nel precedente, oppure almeno 5 stelle in tutto negli ultimi 3.
function unlocked(i){
  if (i<=0) return true;
  if (starsOf(i-1)>=2) return true;
  var sum=0; for (var k=Math.max(0,i-3);k<i;k++) sum+=starsOf(k);
  return sum>=5;
}
var LOCK_MSG="Per sbloccarlo: 2 stelle nel livello prima, oppure 5 stelle negli ultimi 3.";

// ---------- Tavolozze per stagione ----------
var PAL = {
  spring:{ land:["#557634","#658a3a","#7aa144","#90b552","#6f8250"], bush:"rgba(28,60,22,0.45)", tree:["#2c5a28","#356b30","#418039"], deco:["#f3e26a","#f6a7c8","#ffffff"] },
  summer:{ land:["#66772f","#788b36","#8fa242","#a7b552","#7f8248"], bush:"rgba(40,58,20,0.45)", tree:["#2d5226","#3a6430","#48773a"], deco:["#d9c56a","#e8d98a"] },
  autumn:{ land:["#66632f","#787336","#8f8443","#a69652","#7f7748"], bush:"rgba(70,46,18,0.45)", tree:["#9c4318","#c46a26","#e0a33a"], deco:["#d0702a","#e2a03a","#a8461a"] },
  lodge:{ land:["#8a6744","#957252","#a07e5c","#ab8a67","#b59674"], bush:"rgba(25,15,8,0.5)", tree:["#2c5a28","#356b30","#418039"], deco:["#a58a5c","#8c7048"] },
  winter:{ land:["#c9d4db","#d5dee4","#e1e8ed","#ebf0f4","#cfd8de"], bush:"rgba(120,140,150,0.35)", tree:["#27483a","#305744","#3a6750"], deco:["#ffffff"] }
};

// ---------- Stato della partita ----------
var game = { lv:0, L:null, st:null, w:null, undo:[], ended:null, modal:null, coachOff:false, coachAt:-1, hover:-1, quote:false,
  disp:null, fx:[], parts:[], amb:[], bgKey:"", splash:0, logAnim:{}, lostLogs:[] };

function rnd(a,b){ return a+Math.random()*(b-a); }
function hash(x,y,k){ var h=(x*374761393+y*668265263+k*2147483647)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967295; }
function vibrate(ms){ if (window.nativeVibrate) return window.nativeVibrate(ms); try { if (navigator.vibrate) navigator.vibrate(ms); } catch(e){} }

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
  if (game.coachHint && !game.coachAuto){ game.coachHint=false; $("coach").hidden=true; game.coachAt=-1; }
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
  var wetBefore=countWet(w), lostBefore=s.flags.lost, wetMap=s.inside?null:Array.from(w.wet);
  DRIFT_TRACE=[]; var r=advance(s,cost); game.w=r.w; logDrift(DRIFT_TRACE); DRIFT_TRACE=null;
  if ((s.root||s).sub){ setCur(s,true); s=game.st; }
  if (s.flags.lost>lostBefore){ msg="Un tronco è scivolato via con la corrente."; say(msg,true); Sound.play("lost",0.3); }
  var wetAfter=countWet(r.w);
  if (wetMap && !s.inside && wetAfter>wetBefore){ // l'acqua arriva su caselle nuove: piccoli schizzi
    for (var wi=0, nw=0; wi<r.w.wet.length && nw<10; wi++) if (r.w.wet[wi] && !wetMap[wi]){ splashAt(wi%s.W,(wi/s.W)|0,4); nw++; } }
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
        var r=advance(s2,c); if (r.end==="caught" || r.end==="dawn" || r.end==="wet" || r.end==="kid") continue;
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
var DIR_WORD={ e:"a destra", w:"a sinistra", ne:"in alto a destra", nw:"in alto a sinistra", se:"in basso a destra", sw:"in basso a sinistra" };
function showHint(){
  if (game.ended || game.modal) return;
  game.coachHint=true; game.coachShown=""; updateUI();
  var plan=planHint(), path=plan.path;
  if (!path){
    var btn=$("btnReset");
    say("Le ore non bastano più: ricomincia ⟲", true);
    Sound.play("bump"); btn.classList.add("flash"); setTimeout(function(){ btn.classList.remove("flash"); },1700);
    game.hintUndo=plan.undo||0; return;
  }
  // simula le prossime 4 mosse per disegnarle sulla mappa
  var s=cloneState(game.st), w=game.w, marks=[], text="";
  for (var k=0;k<Math.min(4,path.length);k++){
    var t=path[k], dir=TOKEN_DIR[t], m={ n:k+1, cell:hereIdx(s), label:"" };
    if (t==="c"){ m.label="Coda"; if (!k) text="Batti la coda"; }
    else if (t==="z"){ m.label="Aspetta"; if (!k) text="Aspetta"; }
    else if (t==="q"){ m.label="Posa"; if (!k) text="Posa il tronco"; }
    else if (t===t.toLowerCase()){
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
// Livelli collegati: la vista attiva è fuori (dall'alto) o dentro la tana (di lato).
function setCur(s, animate){
  var R=s.root||s, c=(R.sub && R.view==="in") ? R.sub : R, old=game.st;
  var changed = !old || old.inside!==c.inside || old.W!==c.W || old.H!==c.H;
  if (animate && changed && old) startTrans(old, c);
  game.st=c; game.w=calcWater(c);
  if (changed){ game.disp=makeDisp(c,game.w); view.geoKey=""; view.bgKey=""; game.hint=null; game.logAnim={}; game.lostLogs=[]; game.parts=[]; resize(); }
}
function startTrans(from, to){
  var img=document.createElement("canvas"); img.width=cv.width; img.height=cv.height; img.getContext("2d").drawImage(cv,0,0);
  var G=view.geo, R=from.root||from, i=from.inside ? from.entIdx : (R.lodges[0] ? R.lodges[0].i : hereIdx(from));
  game.trans={ img:img, t0:performance.now(), x:CX(G,from,i), y:CY(G,from,i), into:!from.inside };
  Sound.play(from.inside ? "splash" : "bubble");
}
function drawTrans(t){
  var tr=game.trans; if (!tr) return;
  var p=(t-tr.t0)/(reduce?250:750); if (p>=1){ game.trans=null; return; }
  var g=view.g, G=view.geo, sc=tr.into ? 1+p*2.5 : 1-p*0.6, e=p*p*(3-2*p);
  g.save(); g.setTransform(view.dpr,0,0,view.dpr,0,0);
  // la vista vecchia si allontana (entrando ingrandisce la tana, uscendo si rimpicciolisce) e sfuma
  g.globalAlpha=1-e; g.translate(tr.x,tr.y); g.scale(sc,sc); g.translate(-tr.x,-tr.y); g.drawImage(tr.img,0,0,G.w,G.h);
  g.restore();
  // cerchio che si apre sulla vista nuova
  g.save(); g.setTransform(view.dpr,0,0,view.dpr,0,0); g.globalAlpha=Math.max(0,0.6*(1-e)); g.fillStyle="#120b06";
  g.beginPath(); g.rect(0,0,G.w,G.h); g.arc(G.w/2,G.h/2,Math.max(G.w,G.h)*e,0,7,true); g.fill("evenodd"); g.restore();
}
function doUndo(){
  if (game.modal==="intro") return;
  if (!game.undo.length){ say("Niente da annullare.",true); return; }
  setCur(game.undo.pop(), false); game.ended=null; closeModal(); Sound.play("undo"); game.hint=null; game.logAnim={}; game.lostLogs=[]; game.w=calcWater(game.st); say("Mossa annullata."); updateUI();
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
      (next && unlocked(game.lv+1) ? '<button class="action" data-do="next">Avanti '+icon("next",18)+'</button>' : next ? '<button class="action" data-do="reset">'+icon("reset",18)+' Riprova</button>' : '<button class="action" data-do="home">Fine! '+icon("home",18)+'</button>')+'</div>'+
      (next && !unlocked(game.lv+1) ? '<p class="small lockmsg">'+icon("lock",14)+' Il livello '+(game.lv+2)+' è bloccato. '+LOCK_MSG+'</p>' : ''));
  }, reduce ? 0 : 650);
}
function lose(why){
  game.ended=why; vibrate(why==="caught"?[60,30,60]:40); Sound.play(why==="caught"?"howl":"dawn"); Sound.setDanger(false);
  var t = why==="caught"
    ? '<div class="bigicon">'+icon("wolf",44)+'</div><h2>Preso!</h2><p>Al sicuro solo in acqua profonda.</p>'
    : why==="kid" ? '<div class="bigicon">'+icon("wolf",44)+'</div><h2>Un cucciolo è stato preso!</h2><p>Nell\'acqua bassa vicino al lupo i piccoli non sono al sicuro.</p>'
    : why==="wet" ? '<div class="bigicon">'+icon("water",44)+'</div><h2>Cucciolo bagnato!</h2><p>I cuccioli devono restare all\'asciutto.</p>'
    : '<div class="bigicon">'+icon("sun",44)+'</div><h2>È l\'alba</h2><p>Ore finite.</p>';
  openModal("end", t+'<div class="row"><button class="action" data-do="reset">'+icon("reset",18)+' Da capo</button></div>');
}

// ---------- Effetti ----------
function addPart(p){ if (game.parts.length<260) game.parts.push(p); }
function cu(x,y){ var G=view.geo; return [GX(G,x,y)/G.c, GY(G,y)/G.c]; }
function splashAt(x,y,n){ var P0=cu(x,y); for (var k=0;k<n;k++){ var a=rnd(0,Math.PI*2), v=rnd(0.6,1.6); addPart({ x:P0[0], y:P0[1], vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:0, max:rnd(0.35,0.6), size:rnd(0.03,0.06), color:"230,246,255", drag:3 }); } }
function dust(x,y,col,n){ var P0=cu(x,y); for (var k=0;k<n;k++){ var a=rnd(0,Math.PI*2), v=rnd(0.3,1.1); addPart({ x:P0[0]+rnd(-0.2,0.2), y:P0[1]+rnd(-0.2,0.2), vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:0, max:rnd(0.4,0.8), size:rnd(0.03,0.07), color:col, drag:2.5 }); } }
function sparkle(x,y,n){ var P0=cu(x,y); for (var k=0;k<n;k++){ var a=rnd(0,Math.PI*2), v=rnd(0.5,2); addPart({ x:P0[0], y:P0[1], vx:Math.cos(a)*v, vy:Math.sin(a)*v-0.8, life:0, max:rnd(0.6,1.2), size:rnd(0.03,0.06), color:k%2?"255,214,120":"255,255,255", drag:1.5, glow:true }); } }
function bump(dir){ game.disp.bump={ a:DIR_ANGLE[dir]||0, t:performance.now() }; vibrate(12); Sound.play("bump"); }
function actionFx(a){
  var s=game.st, x=a.target%s.W, y=(a.target/s.W)|0;
  if (a.kind==="gnaw"){ game.fx.push({ type:"fall", x:x, y:y, dir:s.face, t0:performance.now() }); dust(x,y,"214,170,110",14); }
  else if (a.kind==="dig") dust(x,y,"110,78,46",16);
  else if (a.kind==="build"||a.kind==="seal"||a.kind==="dismantle") dust(x,y,"140,100,60",10);
  else if (a.kind==="deliver") sparkle(x,y,14);
  else if (a.kind==="pick") dust(x,y,"214,170,110",5);
}

// ---------- Tutorial iniziale: le azioni, una scheda alla volta ----------
function hexArrows(){
  var a='<svg viewBox="0 0 120 104" width="132" height="114" aria-hidden="true"><polygon points="60,22 82,35 82,61 60,74 38,61 38,35" fill="#7aa144" stroke="#fff" stroke-width="2"/>';
  for (var k=0;k<6;k++){ var an=k*Math.PI/3, x=60+Math.cos(an)*44, y=48+Math.sin(an)*44, x0=60+Math.cos(an)*26, y0=48+Math.sin(an)*26;
    a+='<line x1="'+x0.toFixed(1)+'" y1="'+y0.toFixed(1)+'" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="#f08a33" stroke-width="4" stroke-linecap="round"/><circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="5" fill="#f08a33"/>'; }
  return a+'<circle cx="60" cy="48" r="9" fill="#8a5530"/></svg>';
}
function tutFb(name,ring,label){ return '<span class="tut-fb"><span class="tut-ring" style="--ring:'+ring+'">'+art(name,30)+'</span><b>'+label+'</b></span>'; }
var TUTORIAL=[
  { t:"Sei un castoro ingegnere", art:function(){ return '<div class="tut-big">'+icon("moon",56)+'</div>'; },
    p:"Ogni livello è una notte. In alto a sinistra vedi le ore che restano: ogni mossa ne consuma. Finisci il lavoro prima dell'alba!" },
  { t:"Muoversi", art:hexArrows,
    p:"Le caselle sono esagoni: puoi andare in sei direzioni. Scorri il dito sulla mappa verso dove vuoi andare, oppure tocca una casella vicina. Un passo costa 1 ora; trascinare un tronco sulla terra ne costa 2, in acqua galleggia e costa 1." },
  { t:"Il pulsante grande", art:function(){ return '<div class="tut-row">'+tutFb("gnaw","#46c46a","Rosicchia")+tutFb("pick","#46c46a","Prendi")+tutFb("build","#46c46a","Diga")+tutFb("mud","#46c46a","Fango")+tutFb("dig","#46c46a","Scava")+tutFb("deliver","#46c46a","In tana")+'</div>'; },
    p:"Il pulsante verde in basso a destra agisce sulla casella davanti al castoro (quella col tratteggio bianco). Il disegno cambia secondo cosa puoi fare: rosicchiare un albero, prendere un tronco, costruire una diga, sigillarla col fango, scavare, portare cibo in tana." },
  { t:"Girarsi e posare", art:function(){ return '<div class="tut-row">'+tutFb("rotate","#b48cff","Girati")+tutFb("drop","#d97b3a","Posa")+'</div>'; },
    p:"La freccia viola gira il castoro di un lato, senza consumare ore: serve a scegliere dove costruire. Il tronco con la freccia posa quello che porti (gratis): in acqua che scorre, il tronco va con la corrente." },
  { t:"Lupi e attese", art:function(){ return '<div class="tut-row">'+tutFb("tail","#3cc2d6","Coda")+tutFb("wait","#e8b43a","Aspetta")+'</div>'; },
    p:"Quando ci sono i lupi compaiono altri due pulsanti. Battere la coda in acqua li fa scappare nella tana per qualche ora (costa 1 ora). La clessidra fa passare un'ora senza muoversi. In acqua profonda sei al sicuro." },
  { t:"Acqua, dighe e tane", art:function(){ return '<div class="tut-big tut-drops"><svg viewBox="0 0 24 24" width="40" height="40"><path d="M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z" fill="#3a9ad6"/></svg><svg viewBox="0 0 24 24" width="40" height="40"><path d="M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z" fill="none" stroke="#3a9ad6" stroke-width="2" stroke-dasharray="3 2"/></svg></div>'; },
    p:"Le gocce sopra una tana dicono quanta acqua le serve: l'ingresso sott'acqua, la camera all'asciutto. Una diga di tronchi alza l'acqua di 1, sigillata col fango di 2. In alcuni livelli entri anche nella tana, vista di lato: lì l'acqua cade e si livella." },
  { t:"Dentro la tana", art:function(){ return '<div class="tut-row">'+tutFb("dig","#46c46a","Scava")+tutFb("pickkit","#46c46a","Cucciolo")+tutFb("build","#46c46a","Tappo")+'</div>'; },
    p:"In alcuni livelli vedi la tana tagliata a metà. Ti muovi solo dove hai qualcosa sotto le zampe, oppure nuotando. La terra marrone si scava e l'acqua scende sempre dove è più basso; la roccia grigia no. Un ramo in una galleria fa da tappo. I cuccioli non devono bagnarsi: con un cucciolo in bocca non puoi nuotare." },
  { t:"Aiuti e stelle", art:function(){ return '<div class="tut-row">'+'<span class="tut-fb"><span class="tut-ring" style="--ring:#f3c94a">'+icon("bulb",26)+'</span><b>Aiuto</b></span>'+'<span class="tut-fb"><span class="tut-ring" style="--ring:#cfd8de">'+icon("reset",26)+'</span><b>Da capo</b></span>'+'<span class="tut-fb"><span class="tut-ring" style="--ring:#cfd8de">'+icon("help",26)+'</span><b>Regole</b></span></div>'; },
    p:"La lampadina mostra le prossime mosse e un consiglio. Non si torna indietro: se sbagli, ricomincia da capo. Fai 3 stelle usando al massimo 2 ore più del minimo. Per sbloccare un livello servono 2 stelle in quello prima, oppure 5 stelle negli ultimi 3." }
];
var TUTORIAL_FIRST=[
  { t:"Sei un castoro ingegnere", art:function(){ return '<div class="tut-big">'+icon("moon",56)+'</div>'; },
    p:"Ogni livello è una notte: porta l'acqua al livello giusto per la tana prima dell'alba. Ogni mossa costa ore, le vedi in alto a sinistra." },
  { t:"Ti guido io", art:function(){ return '<div class="tut-row">'+tutFb("gnaw","#46c46a","Azione")+'</div>'+hexArrows(); },
    p:"" }
];
var tut={ k:0, done:null, list:TUTORIAL };
function showTutorial(done, short){
  tut.k=0; tut.done=done; tut.list=short ? TUTORIAL_FIRST : TUTORIAL;
  TUTORIAL_FIRST[1].p = isTouch ? "Scorri il dito sulla mappa per muoverti. Il pulsante grande in basso a destra fa il resto: rosicchia, prende, costruisce. Nei primi livelli ti mostro io, passo passo, cosa toccare."
    : "Muoviti coi tasti Q E A D Z C o cliccando una casella vicina. Il pulsante grande (o la barra spaziatrice) fa il resto: rosicchia, prende, costruisce. Nei primi livelli ti mostro io, passo passo, cosa fare.";
  renderTutorial();
}
function renderTutorial(){
  var T=tut.list[tut.k], last=tut.k===tut.list.length-1, dots="";
  for (var i=0;i<tut.list.length;i++) dots+='<i class="'+(i===tut.k?'on':'')+'"></i>';
  openModal("tutorial", '<button class="dlg-x" data-do="tend" aria-label="Chiudi">×</button><div class="tut">'+
    '<div class="tut-art">'+T.art()+'</div><div class="tut-body"><div class="eyebrow">Come si gioca · '+(tut.k+1)+'/'+tut.list.length+'</div><h2>'+T.t+'</h2><p>'+T.p+'</p>'+
    '<div class="tut-dots">'+dots+'</div><div class="row">'+(tut.k>0?'<button class="btn" data-do="tprev">'+icon("back",16)+' Indietro</button>':'')+
    '<button class="action" data-do="'+(last?'tend':'tnext')+'">'+(last?(tut.done?'Gioca '+icon("play",16):'Ho capito'):'Avanti '+icon("next",16))+'</button></div></div></div>', "tutorial");
}
function endTutorial(){ progress.tutorial=true; saveProgress(); closeModal(); var d=tut.done; tut.done=null; if (d) d(); }
// ---------- Finestre ----------
function openModal(kind, html, cls){
  game.modal=kind; var d=$("dialog"); d.className="dialog"+(cls?" "+cls:"");
  d.innerHTML=(kind==="intro"?'<button class="dlg-x" data-do="start" aria-label="Chiudi">×</button>':'')+html; $("modal").hidden=false;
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
  var controls = isTouch ? "Scorri il dito sulla mappa per muoverti. Le azioni sono i pulsanti tondi in basso a destra." : "Q E A D Z C (o le frecce) per muoverti, Spazio per l'azione (o i pulsanti tondi in basso a destra).";
  openModal("intro", (I.kind?'<canvas class="intro-cv" id="introCv" width="320" height="160" aria-hidden="true"></canvas>':'')+
    '<div><div class="eyebrow">'+(n+1)+' · '+SEASONS[L.season].name+'</div><h2 class="intro-name">'+L.name+'</h2>'+
    '<span class="new">'+(function(t){ t=t.replace(/^(Novità|Sfida|Gran finale|New|Challenge|Grand finale): ?/,""); return t.charAt(0).toUpperCase()+t.slice(1); })(I.title)+'</span>'+
    '<div class="goalchips">'+goalChipsHTML(L,game.st)+'</div>'+
    '<details'+(!isTouch || !starsOf(n) ? ' open' : '')+'><summary>Regole</summary><p>'+I.text+'</p><p>'+L.goal+'</p>'+(n===0?'<p>'+controls+'</p>':'')+'</details>'+
    '<div class="row"><button class="action" data-do="start">'+icon("play",16)+(game.started?' Continua':' Gioca')+'</button></div></div>', "intro"+(I.kind?"":" noanim"));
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
  return { vis:Array.from(w.wet,function(v){ return v?1:0; }), dd:w.depth.map(function(d,i){ return w.wet[i]?d:0; }), ux:unitX(s.bx,s.by), uy:unitY(s.by),
    wolves:s.wolves.map(function(f){ var c=wolfCell(f), y=(c/s.W)|0; return { ux:unitX(c%s.W,y), uy:unitY(y), a:0 }; }), bump:null };
}
function load(n, opts){
  opts=opts||{};
  game.lv=n; game.L=LEVELS[n]; game.st=null; setCur(newState(game.L),false); game.undo=[]; game.ended=null; game.coachOff=false; game.trans=null; game.started=false; game.coachAuto=!!(n<GUIDED && LEVELS[n].coach && !starsOf(n)); game.coachHint=game.coachAuto; game.guide=null; guideCache.key=null;
  game.w=calcWater(game.st); game.disp=makeDisp(game.st,game.w); game.fx=[]; game.parts=[]; game.amb=[]; game.bgKey=""; game.logAnim={}; game.lostLogs=[];
  closeModal(); say("");
  $("lvNum").textContent=String(n+1);
  $("btnTail").innerHTML="";
  $("lvName").textContent=game.L.name;
  $("goal").textContent=game.L.goal; $("fact").textContent=game.L.fact;
  $("hoursOf").textContent="/ "+game.L.hours;
  $("par").textContent="★★★ ≥ "+(game.L.hours-star3());
  $("btnTail").hidden=!game.st.wolves.length; $("btnWait").hidden=!game.st.wolves.length && !(game.st.inside && game.st.flood>0) && !(game.st.kids && game.st.kids.length);
  document.body.dataset.season=game.L.season;
  game.hint=null; game.splash=0; prepareHint();
  showScreen("game"); resize(); updateUI(); if (opts.intro!==false) showIntro(); Sound.music(game.L.season);
}
// Il pulsante grande quando non c'è niente da fare: due parole su cosa cercare
function shortHint(s,w){
  var c=s.sub && s.view==="in" ? s.sub : s;
  if (c.under) return "Nuota fino<br>a un buco";
  if (c.carry==="kit") return "Portalo<br>sul letto";
  if (c.carry==="veg") return c.inside ? "Posalo<br>in alto" : "Portale<br>in tana";
  if (c.carry==="mud") return "Girati verso<br>la diga";
  if (c.carry==="log") return c.inside ? "Girati verso<br>la galleria" : c.need>0 ? "Portalo<br>in tana" : "Girati verso<br>un posto libero";
  if (c.inside) return "Girati verso<br>la terra";
  return c.dig ? "Girati verso<br>albero o terra" : "Girati verso<br>un albero";
}
function coachText(t){ var r=coachText0(t); if (typeof EN_VALUES!=="undefined") EN_VALUES.add(r); return r; }
function coachText0(t){
  if (isTouch) return t.replace(/\s*\((sul computer|on a computer):[^)]*\)/g,"");
  return t.replace(/Scorri il dito in una delle sei direzioni, o tocca una casella vicina \(sul computer: ([^)]*)\)/,"Muoviti coi tasti $1 o clicca una casella vicina")
          .replace(/premi il pulsante grande in basso a destra/,"premi il pulsante grande in basso a destra (o la barra spaziatrice)")
          .replace(/Swipe in one of the six directions, or tap a neighbouring cell \(on a computer: ([^)]*)\)/,"Move with the $1 keys or click a neighbouring cell")
          .replace(/press the big button at the bottom right/,"press the big button at the bottom right (or the space bar)");
}
// Guida dei primi livelli: dalla prossima mossa della soluzione, cosa indicare (un gesto sulla mappa o un pulsante)
var guideCache={ key:null, tok:null }, GUIDED=10; // i primi 10 livelli insegnano un concetto alla volta: lì la guida parte da sola
function guideNext(){
  var s=game.st; if (game.ended || game.modal) return null;
  var key=stateKey(s);
  if (guideCache.key!==key){ var path=findHint(); guideCache.key=key; guideCache.tok=(path && path.length && pathWins(s,game.w,path)) ? path[0] : null; }
  var t=guideCache.tok; if (!t) return null;
  if (t==="c") return { btn:"btnTail" };
  if (t==="z") return { btn:"btnWait" };
  if (t==="q") return { btn:"btnDrop" };
  var dir=TOKEN_DIR[t], cur=s.sub && s.view==="in" ? s.sub : s;
  if (t===t.toLowerCase()) return { swipe:dir };
  if (cur.face===dir) return { btn:"btnAction" };
  // girarsi: col gesto se lì non si può camminare (si gira e basta), altrimenti col pulsante viola
  return moveFor(cur,game.w,dir).ok ? { btn:"btnRotate" } : { swipe:dir };
}
function setGuide(gd){
  game.guide=gd;
  ["btnAction","btnTail","btnWait","btnDrop","btnRotate"].forEach(function(id){ $(id).classList.toggle("guide", !!(gd && gd.btn===id)); });
}
function coachStep(){
  var c=game.L.coach; if (!c || !game.coachHint || game.ended || game.st.linked) return null;
  for (var k=0;k<c.length;k++) if (!c[k].done(game.st,game.w)) return { k:k, n:c.length, step:c[k] };
  return null;
}
function updateUI(){
  var s=game.st, w=game.w;
  $("hoursLeft").textContent=s.hours;
  $("hoursBar").style.width=(100*Math.max(0,s.hours)/game.L.hours)+"%";
  var a=actionFor(s,w,s.face), btn=$("btnAction");
  if (a){ btn.disabled=false; btn.innerHTML=art(a.kind,56)+'<span class="cost">'+a.cost+'h</span>'; btn.setAttribute("aria-label",a.label+", "+a.cost+" ore"); }
  else { btn.disabled=true; btn.innerHTML='<span class="nohint">'+shortHint(s,w)+'</span>'; btn.setAttribute("aria-label","Nessuna azione: "+hintFor(s,w)); }
  btn.title = a ? a.label : hintFor(s,w);
  var pa=$("padAct"); pa.innerHTML=icon(a?a.kind:"none",26); pa.classList.toggle("off",!a); pa.setAttribute("aria-label", a?a.label:"Nessuna azione");
  $("btnDrop").disabled=!dropFor(s,w).ok;
  $("btnTail").disabled=!tailFor(s,w).ok;
  if (!$("btnTail").innerHTML){ $("btnTail").innerHTML=art("tail",36)+'<span class="cost">1h</span>'; $("btnWait").innerHTML=art("wait",34)+'<span class="cost">1h</span>'; $("btnDrop").innerHTML=art("drop",34); $("btnRotate").innerHTML=art("rotate",34); }
  var html="";
  s.lodges.forEach(function(lg){
    if (!lg.range) return; var st=lodgeStatus(s,w,lg);
    html+='<span class="chip '+(st.ok?'ok':'bad')+'" title="'+st.text+'">'+icon("lodge",18)+icon("water",13)+(st.lvl===null?'0':st.lvl)+(st.ok?icon("check",15):' → '+st.need)+'</span>';
  });
  if (s.need>0) html+='<span class="chip '+(s.stock>=s.need?'ok':'')+'" title="Tronchi e verdure nella dispensa">'+icon("log",18)+s.stock+'<span class="of">/'+s.need+'</span>'+(s.carry==="log"||s.carry==="veg"?' <span class="of">+1</span>':'')+'</span>';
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
    co.hidden=false; $("coachStep").textContent=(cs.k+1)+"/"+cs.n; $("coachText").textContent=coachText(cs.step.t);
    if (game.coachShown!==cs.k+"/"+game.lv){ game.coachShown=cs.k+"/"+game.lv; openCoach(isTouch && !game.coachAuto ? 5000 : 0); }
    var at=cs.step.at(s,w), at0=Array.isArray(at)?at[0]:at, top = at0>=0 && ((at0/s.W)|0) >= s.H/2;
    co.classList.toggle("top",top); co.classList.toggle("bottom",!top); game.coachAt=at;
  } else { co.hidden=true; game.coachAt=-1; }
  setGuide(cs && game.coachAuto ? guideNext() : null);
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
  if (s.item[i]) p.push(s.item[i]>1 ? s.item[i]+" tronchi" : "tronco"); if (i===s.src) p.push("sorgente");
  if (s.pond[i]) p.push("laghetto: muoversi qui non costa ore");
  else if (w.wet[i] && w.depth[i]<=0 && !frozenAt(s,i) && !s.dam[i]) p.push("la corrente trascina i tronchi");
  s.wolves.forEach(function(f){ if (f.den===i) p.push("tana del lupo"); });
  $("cellInfo").textContent=p.join(" · ");
}
function showScreen(name){ $("home").hidden = name!=="home"; $("game").hidden = name!=="game"; if (name==="home") homeEnter(); }

// =================== DISEGNO (esagoni) ===================
function mix(a,b,t){ var A=parseInt(a.slice(1),16), B=parseInt(b.slice(1),16); var r=(A>>16)+((B>>16)-(A>>16))*t, g=((A>>8)&255)+(((B>>8)&255)-((A>>8)&255))*t, bl=(A&255)+((B&255)-(A&255))*t; return "rgb("+(r|0)+","+(g|0)+","+(bl|0)+")"; }
function waterColor(d){ if (d<=0) return "#7cc0dc"; if (d<=1) return mix("#7cc0dc","#3a8cc0",d); if (d<=2) return mix("#3a8cc0","#23699c",d-1); return mix("#23699c","#174d78",Math.min(1,d-2)); }
var SQ3=Math.sqrt(3);
// Geometria: esagoni con le punte in alto, righe dispari spostate di mezza casella.
// Le posizioni "in unità" sono in raggi di esagono; il pixel è origine + unità × raggio.
function unitX(x,y){ return SQ3*(x+0.5*(y&1))+SQ3/2; }
function unitY(y){ return 1.5*y+1; }
function GX(G,x,y){ return G.ox+unitX(x,y)*G.R; }
function GY(G,y){ return G.oy+unitY(y)*G.R; }
function CX(G,s,i){ return GX(G,i%s.W,(i/s.W)|0); }
function CY(G,s,i){ return GY(G,(i/s.W)|0); }
function hexPath(g,cx,cy,r){ g.beginPath(); for (var k=0;k<6;k++){ var a=-Math.PI/2+k*Math.PI/3; if (k) g.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a)); else g.moveTo(cx+r*Math.cos(a),cy+r*Math.sin(a)); } g.closePath(); }
// Estremi del lato in comune con la vicina nella direzione dir
function edgePts(cx,cy,r,dir){ var t=DIR_ANGLE[dir]; return [cx+r*Math.cos(t-Math.PI/6), cy+r*Math.sin(t-Math.PI/6), cx+r*Math.cos(t+Math.PI/6), cy+r*Math.sin(t+Math.PI/6)]; }
function nbrDir(s,i,dir){ var x=i%s.W, y=(i/s.W)|0, d=dirOffset(y,dir); return idxAt(s,x+d[0],y+d[1]); }
// Casella sotto un punto dello schermo
function cellAtPx(G,s,px,py){
  var row=Math.round(((py-G.oy)/G.R-1)/1.5), best=-1, bd=1e9;
  for (var y=row-1;y<=row+1;y++){ if (y<0||y>=s.H) continue;
    var col=Math.round(((px-G.ox)/G.R-SQ3/2)/SQ3-0.5*(y&1));
    for (var x=col-1;x<=col+1;x++){ if (x<0||x>=s.W) continue; var dx=GX(G,x,y)-px, dy=GY(G,y)-py, dd=dx*dx+dy*dy; if (dd<bd){ bd=dd; best=y*s.W+x; } } }
  return bd<=G.R*G.R ? best : -1;
}

// Strato fisso: terreno, dislivelli, decorazioni, massi, e il bosco che continua fino ai bordi dello schermo.
function buildBg(view, s, season){
  var G=view.geo, R=G.R, c=G.c, W=s.W, H=s.H, P=PAL[season]||PAL.spring;
  var bg=view.bg || (view.bg=document.createElement("canvas"));
  bg.width=view.cv.width; bg.height=view.cv.height;
  var g=bg.getContext("2d"); g.setTransform(view.dpr,0,0,view.dpr,0,0); g.clearRect(0,0,G.w,G.h);
  if (s.inside){ buildBgInside(g,G,s); return; }
  g.fillStyle=season==="lodge"?"#2b1c11":P.land[4]; g.fillRect(0,0,G.w,G.h);
  // bosco fuori dalla mappa
  var x0=Math.floor(-G.ox/(SQ3*R))-2, x1=Math.ceil((G.w-G.ox)/(SQ3*R))+2, y0=Math.floor(-G.oy/(1.5*R))-2, y1=Math.ceil((G.h-G.oy)/(1.5*R))+2;
  var x,y,i,q;
  for (y=y0;y<=y1;y++) for (x=x0;x<=x1;x++){
    if (x>=0&&y>=0&&x<W&&y<H) continue;
    var cx=GX(G,x,y), cy=GY(G,y), hx=((x%97)+97)%97, hy=((y%89)+89)%89;
    hexPath(g,cx,cy,R+0.6); g.fillStyle=season==="lodge"?mix("#3a271a","#1f140c",0.2+0.2*hash(hx,hy,5)):mix(P.land[4].length===7?P.land[4]:"#6f8250","#26341c",0.18+0.12*hash(hx,hy,5)); g.fill();
    if (season==="lodge"){ drawSticks(g,cx,cy,R,hx,hy); continue; }
    g.fillStyle=P.bush; for (q=0;q<3;q++){ g.beginPath(); g.arc(cx+(hash(hx,hy,q+20)-0.5)*R*1.1, cy+(hash(hx,hy,q+30)-0.5)*R*1.1, R*(0.28+0.14*hash(hx,hy,q+33)),0,7); g.fill(); }
  }
  for (y=0;y<H;y++) for (x=0;x<W;x++){
    i=y*W+x; var h=s.h[i], cx2=GX(G,x,y), cy2=GY(G,y);
    if (s.obj[i]==="wall"){ hexPath(g,cx2,cy2,R+0.6); g.fillStyle=mix("#3a271a","#1f140c",0.2+0.2*hash(x,y,5)); g.fill(); drawSticks(g,cx2,cy2,R,x,y); continue; }
    hexPath(g,cx2,cy2,R+0.6); g.fillStyle=P.land[Math.min(h,4)]; g.fill();
    if (!s.inside){
      // luce morbida al centro della casella, bordo appena più scuro: le caselle si leggono senza una griglia dura
      var cg=g.createRadialGradient(cx2-R*0.25,cy2-R*0.3,R*0.1,cx2,cy2,R*1.05); cg.addColorStop(0,"rgba(255,255,225,0.10)"); cg.addColorStop(1,"rgba(0,0,0,0.07)");
      hexPath(g,cx2,cy2,R+0.6); g.fillStyle=cg; g.fill();
      hexPath(g,cx2,cy2,R*0.97); g.strokeStyle="rgba(0,0,0,0.09)"; g.lineWidth=1; g.stroke();
      if (season!=="lodge" && season!=="winter"){ // ciuffi d'erba
        g.strokeStyle=mix(P.land[Math.min(h,4)],"#1d3010",0.28); g.lineWidth=Math.max(1,R*0.035); g.lineCap="round";
        for (q=0;q<3;q++){ var tx=cx2+(hash(x,y,q+300)-0.5)*R*1.2, ty=cy2+(hash(x,y,q+310)-0.5)*R*1.1, tl=R*(0.09+0.05*hash(x,y,q+320));
          g.beginPath(); g.moveTo(tx,ty); g.lineTo(tx-tl*0.5,ty-tl); g.moveTo(tx,ty); g.lineTo(tx+tl*0.1,ty-tl*1.2); g.moveTo(tx,ty); g.lineTo(tx+tl*0.6,ty-tl*0.9); g.stroke(); }
      }
    }
    if (s.bed && s.bed[i]) drawBedding(g,cx2,cy2,R,x,y);
    if (s.inside && i===s.src){ g.fillStyle="#120b06"; g.beginPath(); g.ellipse(cx2,cy2,R*0.62,R*0.5,0,0,7); g.fill(); }
    for (q=0;q<5;q++){ g.fillStyle = q%2 ? "rgba(255,255,230,0.07)" : "rgba(0,0,0,0.05)"; g.fillRect(cx2+(hash(x,y,q)-0.5)*R*1.3, cy2+(hash(x,y,q+9)-0.5)*R*1.3, 2, 2); }
    if (s.h0 && h<s.h0[i]){ hexPath(g,cx2,cy2,R*0.82); g.fillStyle="rgba(92,62,36,0.55)"; g.fill(); }
    else if (h>=4 && season!=="lodge" && (x===0||y===0||x===W-1||y===H-1)){ g.fillStyle=P.bush; for (q=0;q<3;q++){ g.beginPath(); g.arc(cx2+(hash(x,y,q+20)-0.5)*R*1.1, cy2+(hash(x,y,q+30)-0.5)*R*1.1, R*(0.24+0.12*hash(x,y,q+33)),0,7); g.fill(); } }
    else if (hash(x,y,77)<0.4){
      var dx=cx2+(hash(x,y,78)-0.5)*R*1.1, dy=cy2+(hash(x,y,79)-0.5)*R*1.1;
      if (season==="spring"){ g.fillStyle=P.deco[(hash(x,y,80)*3)|0]; g.beginPath(); g.arc(dx,dy,c*0.045,0,7); g.fill(); }
      else if (season==="autumn"){ g.fillStyle=P.deco[(hash(x,y,80)*3)|0]; g.save(); g.translate(dx,dy); g.rotate(hash(x,y,81)*6); g.fillRect(-c*0.05,-c*0.025,c*0.1,c*0.05); g.restore(); }
      else if (season==="summer"){ g.strokeStyle="rgba(60,70,25,0.45)"; g.lineWidth=1; g.beginPath(); g.moveTo(dx,dy); g.lineTo(dx-c*0.04,dy-c*0.08); g.moveTo(dx,dy); g.lineTo(dx+c*0.03,dy-c*0.09); g.stroke(); }
      else if (season==="lodge"){ g.strokeStyle="rgba(40,24,12,0.5)"; g.lineWidth=1.2; g.beginPath(); g.moveTo(dx,dy); g.quadraticCurveTo(dx+c*0.06,dy-c*0.05,dx+c*0.13,dy+c*0.02); g.stroke(); }
      else { g.fillStyle="rgba(160,185,205,0.45)"; g.fillRect(dx,dy,2,2); }
    }
  }
  // dislivelli: ombra verso la casella più bassa, luce sul bordo di quella più alta
  for (i=0;i<W*H;i++){
    var ax=CX(G,s,i), ay=CY(G,s,i);
    DIR_NAMES.forEach(function(dir){
      var n=nbrDir(s,i,dir); if (n<0) return;
      var dh=s.h[i]-s.h[n]; if (dh<=0) return;
      var e=edgePts(ax,ay,R,dir), nx=CX(G,s,n), ny=CY(G,s,n), a=Math.min(0.5,0.16+0.1*dh), f=0.3;
      var mx=(e[0]+e[2])/2, my=(e[1]+e[3])/2, gr=g.createLinearGradient(mx,my,mx+(nx-mx)*f,my+(ny-my)*f);
      gr.addColorStop(0,"rgba(30,20,8,"+a+")"); gr.addColorStop(1,"rgba(30,20,8,0)");
      g.fillStyle=gr; g.beginPath(); g.moveTo(e[0],e[1]); g.lineTo(e[2],e[3]); g.lineTo(e[2]+(nx-mx)*f,e[3]+(ny-my)*f); g.lineTo(e[0]+(nx-mx)*f,e[1]+(ny-my)*f); g.closePath(); g.fill();
      if (s.obj[i]==="wall" || s.obj[n]==="wall") return;
      g.strokeStyle="rgba(255,255,235,"+(season==="winter"?0.5:0.2)+")"; g.lineWidth=1.2; g.beginPath(); g.moveTo(e[0],e[1]); g.lineTo(e[2],e[3]); g.stroke();
    });
  }
  // vignetta sui bordi dello schermo
  var vg=g.createRadialGradient(G.w/2,G.h/2,Math.min(G.w,G.h)*0.45,G.w/2,G.h/2,Math.max(G.w,G.h)*0.75);
  vg.addColorStop(0,"rgba(0,0,0,0)"); vg.addColorStop(1,"rgba(0,10,20,0.32)"); g.fillStyle=vg; g.fillRect(0,0,G.w,G.h);
}

// Dentro la tana: cerchi tratteggiati sulla dispensa, e un bollino su letto e dispensa (verde se a posto)
function drawInsideGoals(g,G,s,w,t){
  var R=G.R, firstBed=-1, firstK=-1, firstG=-1, i;
  for (i=0;i<s.W*s.H;i++){
    var cx=CX(G,s,i), cy=CY(G,s,i);
    if (s.bed[i] && firstBed<0) firstBed=i;
    if (s.store[i]){ if (firstK<0) firstK=i;
      g.save(); g.setLineDash([R*0.18,R*0.12]); g.lineWidth=Math.max(2,R*0.07); g.strokeStyle=s.wa[i]>=0.5?"rgba(255,230,170,0.85)":"rgba(255,140,110,0.85)";
      g.beginPath(); g.arc(cx,cy,R*0.6,0,7); g.stroke(); g.restore(); }
    if (s.pantry[i]){ if (firstG<0) firstG=i;
      g.save(); g.setLineDash([R*0.18,R*0.12]); g.lineWidth=Math.max(2,R*0.07); g.strokeStyle=dryAt(s,i)?"rgba(140,230,120,0.95)":"rgba(255,140,110,0.9)";
      g.strokeRect(cx-R*0.55,cy-R*0.55,R*1.1,R*1.1); g.restore(); }
  }
  function badge(i,ok,text){
    var x=CX(G,s,i)-R*0.55, y=CY(G,s,i)-R*0.75, r=Math.max(10,R*0.36);
    g.fillStyle=ok?"#2b8a4a":"#b8372a"; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); g.strokeStyle="#fff"; g.lineWidth=2; g.stroke();
    g.fillStyle="#fff"; g.font="800 "+Math.round(r*(text.length>2?0.8:1))+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(text,x,y+1);
  }
  for (i=0;i<s.W*s.H;i++) if (s.ent && s.ent[i]){
    var ok=s.wa[i]>=0.5, ux=CX(G,s,i), uy=CY(G,s,i);
    g.save(); g.setLineDash([R*0.2,R*0.12]); g.lineWidth=Math.max(2,R*0.08); g.strokeStyle=ok?"rgba(120,200,255,0.95)":"rgba(255,140,110,0.95)"; hexPath(g,ux,uy,R*0.8); g.stroke(); g.restore();
    var bx5=ux+R*0.6, by5=uy-R*0.7, r5=Math.max(10,R*0.36); g.fillStyle=ok?"#2b8a4a":"#b8372a"; g.beginPath(); g.arc(bx5,by5,r5,0,7); g.fill(); g.strokeStyle="#fff"; g.lineWidth=2; g.stroke();
    g.strokeStyle="#fff"; g.lineWidth=2; g.beginPath(); g.moveTo(bx5-r5*0.45,by5+r5*0.4); g.lineTo(bx5-r5*0.45,by5-r5*0.05); g.arc(bx5,by5-r5*0.05,r5*0.45,Math.PI,0); g.lineTo(bx5+r5*0.45,by5+r5*0.4); g.stroke();
  }
  if (firstBed>=0) badge(firstBed, s.kits ? kitsSafe(s)>=s.kits : bedsDry(s), s.kits ? kitsSafe(s)+"/"+s.kits : "zZ");
  if (firstK>=0 && s.storeNeed>0) badge(firstK, storeCount(s)>=s.storeNeed, storeCount(s)+"/"+s.storeNeed);
  if (firstG>=0 && s.vegNeed>0) badge(firstG, vegCount(s)>=s.vegNeed, vegCount(s)+"/"+s.vegNeed);
  if (s.src>=0 && s.flood>0 && s.inflow>0){
    var bx=CX(G,s,s.src)+R*1.25, by=CY(G,s,s.src)-R*0.85, r=Math.max(16,R*0.62), blocked=!rainReachesBeds(s);
    g.fillStyle=blocked?"#e8f2f8":"#d6e4ee"; g.strokeStyle=blocked?"#2b8a4a":"#2c5f8a"; g.lineWidth=2.5;
    g.beginPath(); g.arc(bx-r*0.55,by,r*0.55,Math.PI*0.5,Math.PI*1.5); g.arc(bx-r*0.1,by-r*0.35,r*0.6,Math.PI,Math.PI*1.95); g.arc(bx+r*0.55,by,r*0.5,Math.PI*1.5,Math.PI*0.5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle="#1f4f78"; g.font="800 "+Math.round(r*0.85)+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(blocked?"✓":s.flood,bx,by+1);
    if (!reduce && !blocked){ g.fillStyle="#5fb4ea"; for (var dq=0;dq<3;dq++){ var dp=((t/700)+dq/3)%1; g.globalAlpha=1-dp; g.beginPath(); g.ellipse(bx-r*0.5+dq*r*0.5, by+r*0.6+dp*r*0.8, r*0.08, r*0.15,0,0,7); g.fill(); } g.globalAlpha=1; }
  }
}
// ---------- Tana in sezione ----------
function earthCell(g,cx,cy,R,x,y,rock){
  hexPath(g,cx,cy,R+0.6); g.fillStyle=rock?mix("#77736d","#5e5a55",hash(x,y,5)):mix("#7b5434","#6a4529",hash(x,y,5)); g.fill();
  if (rock){
    g.save(); hexPath(g,cx,cy,R+0.6); g.clip();
    for (var q=0;q<3;q++){ var sx=cx+(q-1)*R*0.62+(hash(x,y,q+70)-0.5)*R*0.2, sy=cy+((q%2)?R*0.28:-R*0.22), sr=R*(0.42+0.1*hash(x,y,q+80));
      var sg=g.createRadialGradient(sx-sr*0.3,sy-sr*0.4,sr*0.1,sx,sy,sr); sg.addColorStop(0,"#a8a49c"); sg.addColorStop(1,"#6a665f");
      g.fillStyle=sg; g.beginPath(); g.ellipse(sx,sy,sr,sr*0.72,hash(x,y,q+90),0,7); g.fill(); g.strokeStyle="rgba(30,28,25,0.55)"; g.lineWidth=Math.max(1,R*0.04); g.stroke(); }
    g.restore(); return;
  }
  for (var q2=0;q2<4;q2++){ g.fillStyle="rgba(40,22,10,0.35)"; g.beginPath(); g.arc(cx+(hash(x,y,q2+20)-0.5)*R*1.2, cy+(hash(x,y,q2+30)-0.5)*R*1.2, R*(0.06+0.06*hash(x,y,q2+40)),0,7); g.fill(); }
  if (hash(x,y,50)<0.35){ g.strokeStyle="rgba(205,170,120,0.45)"; g.lineWidth=Math.max(1,R*0.05); g.beginPath(); var rx=cx+(hash(x,y,51)-0.5)*R, ry=cy-R*0.6; g.moveTo(rx,ry); g.quadraticCurveTo(rx+R*0.3,ry+R*0.4,rx-R*0.1,ry+R*1.1); g.stroke(); }
}
function buildBgInside(g,G,s){
  var R=G.R, W=s.W, H=s.H, x, y, i;
  // cielo sopra la superficie, terra tutto intorno
  var top=GY(G,0)-R*0.75, sky=g.createLinearGradient(0,0,0,Math.max(10,top));
  sky.addColorStop(0,"#1b2c46"); sky.addColorStop(1,"#3e5b70"); g.fillStyle=sky; g.fillRect(0,0,G.w,Math.max(0,top));
  g.fillStyle="#6a4529"; g.fillRect(0,top,G.w,G.h-top);
  var x0=Math.floor(-G.ox/(SQ3*R))-2, x1=Math.ceil((G.w-G.ox)/(SQ3*R))+2, y1=Math.ceil((G.h-G.oy)/(1.5*R))+2;
  function skyCell(cx,cy){ hexPath(g,cx,cy,R+0.6); var sg=g.createLinearGradient(0,cy-R,0,cy+R); sg.addColorStop(0,"#2a4058"); sg.addColorStop(1,"#3e5b70"); g.fillStyle=sg; g.fill(); }
  for (y=0;y<=y1;y++) for (x=x0;x<=x1;x++){ if (x>=0&&x<W&&y<H) continue; var hx=((x%97)+97)%97;
    var edge=y<H ? (x<0?y*W:y*W+W-1) : -1; // fuori dai lati: cielo se la casella di bordo è cielo
    if (edge>=0 && s.sky[edge]) skyCell(GX(G,x,y),GY(G,y)); else earthCell(g,GX(G,x,y),GY(G,y),R,hx,y,y>=H); }
  for (y=0;y<H;y++) for (x=0;x<W;x++){
    i=y*W+x; var cx=GX(G,x,y), cy=GY(G,y);
    if (s.obj[i]==="earth" || s.obj[i]==="wall"){ earthCell(g,cx,cy,R,x,y,s.obj[i]==="wall"); continue; }
    if (s.sky[i]){ skyCell(cx,cy); if (s.sink[i]){ g.strokeStyle="rgba(200,235,255,0.8)"; g.lineWidth=2; g.beginPath(); g.moveTo(cx-R*0.3,cy); g.lineTo(cx+R*0.3,cy); g.lineTo(cx+R*0.12,cy-R*0.18); g.moveTo(cx+R*0.3,cy); g.lineTo(cx+R*0.12,cy+R*0.18); g.stroke(); } continue; }
    // stanza scavata: buio caldo
    hexPath(g,cx,cy,R+0.6); var rg=g.createRadialGradient(cx,cy-R*0.3,R*0.1,cx,cy,R*1.2); rg.addColorStop(0,"#4a3220"); rg.addColorStop(1,"#2a1a0e"); g.fillStyle=rg; g.fill();
    if (s.bed[i]) drawBedding(g,cx,cy+R*0.35,R*0.75,x,y);
    if (i===s.src){ g.fillStyle="rgba(150,190,215,0.35)"; hexPath(g,cx,cy,R*0.9); g.fill(); }
  }
  // erba lungo la superficie: sopra la prima riga e sopra la terra che ha il cielo addosso
  var openTop = !s.sky.some(function(v){ return v; });
  if (openTop){
    g.strokeStyle="#4f7a34"; g.lineWidth=Math.max(3,R*0.18); g.lineCap="round";
    g.beginPath(); g.moveTo(0,top+2); g.lineTo(G.w,top+2); g.stroke();
    g.strokeStyle="#6f9a45"; g.lineWidth=1.5;
    for (x=0;x<G.w;x+=7){ var gh=R*(0.15+0.2*hash(x,3,9)); g.beginPath(); g.moveTo(x,top+2); g.lineTo(x+2,top-gh); g.stroke(); }
  } else for (i=0;i<W*H;i++){
    if (s.obj[i]!=="earth") continue; var yy=(i/W)|0;
    var up=nbrs(s,i).filter(function(n){ return ((n/W)|0)<yy && s.sky[n]; }); if (!up.length && yy>0) continue; if (!up.length && yy===0 && !s.sky[i]) { }
    if (!up.length) continue;
    var ex2=CX(G,s,i), ey2=CY(G,s,i)-R*0.55; g.strokeStyle="#5f8a3c"; g.lineWidth=Math.max(2,R*0.12); g.lineCap="round";
    g.beginPath(); g.moveTo(ex2-R*0.85,ey2+R*0.05); g.lineTo(ex2+R*0.85,ey2+R*0.05); g.stroke();
    g.strokeStyle="#79a64c"; g.lineWidth=1.3; for (var q2=0;q2<6;q2++){ var gx2=ex2-R*0.75+q2*R*0.3; g.beginPath(); g.moveTo(gx2,ey2); g.lineTo(gx2+R*0.05,ey2-R*(0.15+0.15*hash(i,q2,3))); g.stroke(); }
  }
  // sorgente sul fondo dello stagno
  (s.fonts||[]).forEach(function(f){ var fx=CX(G,s,f), fy=CY(G,s,f); g.strokeStyle="rgba(190,235,255,0.7)"; g.lineWidth=1.5; for (var q3=0;q3<3;q3++){ g.beginPath(); g.arc(fx,fy+R*0.4,R*(0.2+q3*0.18),Math.PI*1.15,Math.PI*1.85); g.stroke(); } });
  // ingresso: apertura nel prato
  if (s.src>=0){ var ex=CX(G,s,s.src); g.fillStyle="#2a1a0e"; g.beginPath(); g.ellipse(ex,top+2,R*0.7,R*0.28,0,0,7); g.fill(); }
}
function drawInsideWater(g,G,s,d,t){
  var R=G.R, W=s.W, H=s.H, i;
  for (i=0;i<W*H;i++){
    var a=d.dd[i]; if (a<0.02 || solidAt(s,i)) continue;
    var cx=CX(G,s,i), cy=CY(G,s,i), yTop=a>=0.985 ? cy-R-1 : cy+0.75*R-a*1.5*R;
    g.save(); hexPath(g,cx,cy,R+0.6); g.clip();
    g.fillStyle="rgba(58,140,192,0.88)"; g.fillRect(cx-R,yTop,2*R,cy+R-yTop+1);
    if (a<0.985){ var wv=reduce?0:Math.sin(t/600+i)*R*0.03; g.fillStyle="rgba(220,245,255,0.75)"; g.fillRect(cx-R,yTop+wv-1,2*R,2); }
    g.restore();
  }
  // pioggia che cade dall'ingresso
  if (s.flood>0 && s.inflow>0 && s.src>=0 && !solidAt(s,s.src)){
    var ex=CX(G,s,s.src), ey=CY(G,s,s.src); g.strokeStyle="rgba(170,215,240,0.8)"; g.lineWidth=1.5;
    for (var q=0;q<6;q++){ var ph=reduce?q/6:((t/500+q/6)%1); g.beginPath(); g.moveTo(ex+(q-2.5)*R*0.18, ey-R+ph*R*1.6); g.lineTo(ex+(q-2.5)*R*0.18, ey-R+ph*R*1.6+R*0.25); g.stroke(); }
  }
}
function drawDamSide(g,cx,cy,R){
  g.save(); hexPath(g,cx,cy,R*0.95); g.clip(); g.fillStyle="#4a3524"; g.fillRect(cx-R,cy-R,2*R,2*R);
  for (var k=0;k<5;k++){ var yy=cy-R*0.7+k*R*0.34; g.fillStyle=k%2?"#8a5d33":"#7a5230"; g.beginPath(); g.roundRect(cx-R*0.95+(k%2)*R*0.2,yy,R*1.7,R*0.26,R*0.12); g.fill(); g.fillStyle="#e0b47a"; g.beginPath(); g.ellipse(cx+R*0.75+(k%2)*R*0.2,yy+R*0.13,R*0.07,R*0.12,0,0,7); g.fill(); }
  g.restore();
}
function drawTreeSide(g,cx,cy,R,x,y,t){
  var sway=reduce?0:Math.sin(t/1400+x)*R*0.04;
  g.fillStyle="#6b4a2b"; g.fillRect(cx-R*0.12,cy-R*0.2,R*0.24,R*1.05);
  g.fillStyle="#2f6b33"; g.beginPath(); g.arc(cx+sway,cy-R*0.55,R*0.55,0,7); g.fill();
  g.fillStyle="#3d8040"; g.beginPath(); g.arc(cx-R*0.25+sway,cy-R*0.35,R*0.35,0,7); g.arc(cx+R*0.28+sway,cy-R*0.4,R*0.32,0,7); g.fill();
}
function drawPlantSide(g,cx,cy,R,t){
  var sw=reduce?0:Math.sin(t/900)*R*0.05;
  g.strokeStyle="#5fa83f"; g.lineWidth=Math.max(1.5,R*0.08); g.lineCap="round";
  for (var k=-2;k<=2;k++){ g.beginPath(); g.moveTo(cx+k*R*0.15,cy+R*0.8); g.quadraticCurveTo(cx+k*R*0.2,cy,cx+k*R*0.28+sw,cy-R*0.7); g.stroke(); }
  g.fillStyle="#7a4a28"; [-1,1].forEach(function(k){ g.beginPath(); g.roundRect(cx+k*R*0.18-R*0.06+sw,cy-R*0.6,R*0.12,R*0.4,R*0.06); g.fill(); });
}
// Giunchi visti dall'alto: ciuffo verde con le spighe marroni
function drawReeds(g,cx,cy,c,x,y,t){
  g.fillStyle="rgba(0,0,0,0.2)"; g.beginPath(); g.ellipse(cx+c*0.05,cy+c*0.08,c*0.36,c*0.28,0,0,7); g.fill();
  for (var k=0;k<9;k++){ var a=k*0.7+hash(x,y,k)*0.5, r=c*(0.12+0.18*hash(x,y,k+9)), sw=reduce?0:Math.sin(t/900+k)*c*0.02;
    g.strokeStyle=k%2?"#5fa83f":"#4b8f33"; g.lineWidth=Math.max(1.5,c*0.05); g.lineCap="round";
    g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx+Math.cos(a)*r+sw,cy+Math.sin(a)*r); g.stroke(); }
  g.fillStyle="#7a4a28"; for (var q=0;q<3;q++){ g.beginPath(); g.ellipse(cx+(q-1)*c*0.13,cy-c*0.06+(q%2)*c*0.1,c*0.05,c*0.09,0.4,0,7); g.fill(); }
}
function drawSchool(g,cx,cy,c,t){
  g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(cx+c*0.05,cy+c*0.08,c*0.42,c*0.34,0,0,7); g.fill();
  var rg=g.createRadialGradient(cx-c*0.1,cy-c*0.1,c*0.05,cx,cy,c*0.42); rg.addColorStop(0,"#9a6b3c"); rg.addColorStop(1,"#5e3f22");
  g.fillStyle=rg; g.beginPath(); g.arc(cx,cy,c*0.38,0,7); g.fill();
  g.strokeStyle="#3d2914"; g.lineWidth=1.5; for (var k=0;k<7;k++){ var a=k*0.9; g.beginPath(); g.moveTo(cx+Math.cos(a)*c*0.1,cy+Math.sin(a)*c*0.1); g.lineTo(cx+Math.cos(a)*c*0.36,cy+Math.sin(a)*c*0.36); g.stroke(); }
  var wv=reduce?0:Math.sin(t/300)*c*0.03;
  g.strokeStyle="#e9e2cc"; g.lineWidth=Math.max(1.5,c*0.04); g.beginPath(); g.moveTo(cx,cy); g.lineTo(cx,cy-c*0.62); g.stroke();
  g.fillStyle="#f08a33"; g.beginPath(); g.moveTo(cx,cy-c*0.62); g.lineTo(cx+c*0.3,cy-c*0.52+wv); g.lineTo(cx,cy-c*0.42); g.closePath(); g.fill();
}
function drawKids(g,G,s,w,t){
  var c=G.c, R=G.R, done=0, tot=s.kids.length, goal=s.kids[0].to;
  s.kids.forEach(function(k,j){
    if (k.done){ done++; return; }
    var nx=kidNext(s,w,k), cx=CX(G,s,k.pos), cy=CY(G,s,k.pos)+(j%2?R*0.18:-R*0.18), wait=nx===k.pos;
    if (!wait){ g.save(); g.setLineDash([4,3]); g.strokeStyle="rgba(255,230,150,0.9)"; g.lineWidth=2; g.beginPath(); g.arc(CX(G,s,nx),CY(G,s,nx),R*0.32,0,7); g.stroke(); g.restore(); }
    var face=nx!==k.pos ? (dirBetween(s,k.pos,nx)||"e") : "e";
    g.save(); g.translate(cx,cy); g.scale(0.62,0.62); g.translate(-cx,-cy);
    drawBeaver(g,cx,cy,c,t+j*400,face,true,null,false,0); g.restore();
    if (wait){ g.fillStyle="rgba(255,255,255,0.9)"; for (var q=0;q<3;q++){ var ph=reduce?1:(Math.sin(t/250-q)>0?1:0.4); g.globalAlpha=ph; g.beginPath(); g.arc(cx-R*0.2+q*R*0.2,cy-R*0.55,R*0.07,0,7); g.fill(); } g.globalAlpha=1; }
  });
  // bollino sulla meta: quanti sono arrivati
  var bx=CX(G,s,goal)+R*0.6, by=CY(G,s,goal)-R*0.7, r=Math.max(10,R*0.36);
  g.fillStyle=done===tot?"#2b8a4a":"#b8372a"; g.beginPath(); g.arc(bx,by,r,0,7); g.fill(); g.strokeStyle="#fff"; g.lineWidth=2; g.stroke();
  g.fillStyle="#fff"; g.font="800 "+Math.round(r*0.8)+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(done+"/"+tot,bx,by+1);
}
function drawVeg(g,cx,cy,c){
  g.strokeStyle="#e08a3a"; g.lineWidth=Math.max(2,c*0.06); g.lineCap="round"; g.beginPath(); g.moveTo(cx,cy+c*0.25); g.lineTo(cx,cy-c*0.05); g.stroke();
  g.fillStyle="#5fbf4a"; for (var k=-1;k<=1;k++){ g.beginPath(); g.ellipse(cx+k*c*0.13,cy-c*0.12,c*0.08,c*0.2,k*0.5,0,7); g.fill(); }
  g.fillStyle="#3f9a35"; g.beginPath(); g.ellipse(cx,cy-c*0.18,c*0.07,c*0.2,0,0,7); g.fill();
}
function drawKit(g,cx,cy,c,t){
  var br=reduce?0:Math.sin(t/500)*c*0.012, k=1.3;
  var hg=g.createRadialGradient(cx,cy,c*0.05,cx,cy,c*0.42); hg.addColorStop(0,"rgba(255,220,150,0.35)"); hg.addColorStop(1,"rgba(255,220,150,0)");
  g.fillStyle=hg; g.beginPath(); g.arc(cx,cy,c*0.42,0,7); g.fill();
  g.save(); g.translate(cx,cy); g.scale(k,k);
  g.fillStyle="#3a2414"; g.beginPath(); g.ellipse(-c*0.2,c*0.1,c*0.12,c*0.05,0.3,0,7); g.fill();
  var kg=g.createRadialGradient(-c*0.03,-c*0.02,c*0.02,0,c*0.05,c*0.22); kg.addColorStop(0,"#b77a48"); kg.addColorStop(1,"#8a5530");
  g.fillStyle=kg; g.beginPath(); g.ellipse(0,c*0.05,c*0.2,c*0.14+br,0,0,7); g.fill();
  g.fillStyle="#a86f40"; g.beginPath(); g.arc(c*0.17,-c*0.02,c*0.11,0,7); g.fill();
  g.fillStyle="#6b4022"; g.beginPath(); g.arc(c*0.12,-c*0.12,c*0.04,0,7); g.fill();
  g.fillStyle="#c79a6a"; g.beginPath(); g.ellipse(c*0.26,c*0.01,c*0.05,c*0.04,0,0,7); g.fill();
  g.fillStyle="#1d130b"; g.beginPath(); g.arc(c*0.3,-c*0.005,c*0.018,0,7); g.fill();
  g.strokeStyle="#2a1a0e"; g.lineWidth=1.2; g.beginPath(); g.arc(c*0.19,-c*0.04,c*0.025,0.2,2.9); g.stroke();
  g.restore();
  if (!reduce){ var zp=(t/1800)%1; g.globalAlpha=Math.sin(zp*Math.PI)*0.85; g.fillStyle="#fff"; g.font="800 "+Math.max(9,Math.round(c*0.17))+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle";
    g.fillText("z", cx+c*0.12+zp*c*0.12, cy-c*0.25-zp*c*0.2); g.globalAlpha=1; }
}
function drawBeaverSide(g,cx,cy,c,face,swim,carry,t,moving){
  var dir=/w/.test(face)?-1:1, tilt=/n/.test(face)?-0.35:/s/.test(face)?0.35:0, bob=swim&&!reduce?Math.sin(t/300)*c*0.03:0;
  g.save(); g.translate(cx,cy+c*0.1+bob); g.rotate(tilt*dir);
  if (swim){ g.fillStyle="rgba(255,255,255,0.25)"; g.beginPath(); g.ellipse(0,c*0.12,c*0.45,c*0.06,0,0,7); g.fill(); }
  sideBeaver(g,0,0,c*0.34,dir,carry==="log");
  if (carry==="kit"){ g.save(); g.scale(0.7,0.7); drawKit(g,dir*c*0.62,-c*0.2,c,t); g.restore(); }
  if (carry==="veg"){ drawVeg(g,dir*c*0.4,-c*0.18,c*0.8); }
  if (carry==="mud"){ g.fillStyle="#4a3524"; g.beginPath(); g.arc(dir*c*0.4,-c*0.05,c*0.1,0,7); g.fill(); }
  g.restore();
}
// Parete della tana: rami e fango intrecciati
function drawSticks(g,cx,cy,R,x,y){
  for (var q=0;q<4;q++){
    var a=hash(x,y,q+40)*Math.PI, l=R*(0.55+0.35*hash(x,y,q+41)), ox=(hash(x,y,q+42)-0.5)*R*0.9, oy=(hash(x,y,q+43)-0.5)*R*0.9;
    g.strokeStyle=q%2?"rgba(120,82,46,0.75)":"rgba(92,62,34,0.8)"; g.lineWidth=Math.max(2,R*0.13); g.lineCap="round";
    g.beginPath(); g.moveTo(cx+ox-Math.cos(a)*l/2,cy+oy-Math.sin(a)*l/2); g.lineTo(cx+ox+Math.cos(a)*l/2,cy+oy+Math.sin(a)*l/2); g.stroke();
  }
}
// Letto: trucioli di legno chiari
function drawBedding(g,cx,cy,R,x,y){
  hexPath(g,cx,cy,R*0.9); g.fillStyle="#b89660"; g.fill();
  g.strokeStyle="#e3c98f"; g.lineWidth=Math.max(1.2,R*0.06); g.lineCap="round";
  for (var q=0;q<9;q++){ var a=hash(x,y,q+60)*6.28, px=cx+(hash(x,y,q+61)-0.5)*R*1.2, py=cy+(hash(x,y,q+62)-0.5)*R*1.1, l=R*0.22;
    g.beginPath(); g.moveTo(px,py); g.quadraticCurveTo(px+Math.cos(a)*l,py+Math.sin(a)*l-l*0.4,px+Math.cos(a)*l*1.6,py+Math.sin(a)*l*1.6); g.stroke(); }
}
function lerpK(dt,rate){ return reduce ? 1 : 1-Math.exp(-dt*rate); }

function drawScene(view, s, w, d, t, dt, o){
  var g=view.g, G=view.geo, R=G.R, c=G.c, W=s.W, H=s.H, season=o.season, P=PAL[season]||PAL.spring;
  var bgKey=W+"x"+H+"|"+R+"|"+G.ox+"|"+G.oy+"|"+G.w+"|"+G.h+"|"+view.dpr+"|"+season+"|"+s.h.join("")+(s.inside?"|"+s.obj.map(function(o){ return o?o[0]:"."; }).join(""):"");
  if (view.bgKey!==bgKey){ buildBg(view,s,season); view.bgKey=bgKey; }
  var kW=lerpK(dt,5), kB=lerpK(dt,16), kF=lerpK(dt,11), i, q;
  for (i=0;i<W*H;i++){ d.vis[i]+=((w.wet[i]?1:0)-d.vis[i])*kW; d.dd[i]+=((s.inside ? s.wa[i] : (w.wet[i]?w.depth[i]:0))-d.dd[i])*kW; }
  var tux=unitX(s.bx,s.by), tuy=unitY(s.by);
  d.ux+=(tux-d.ux)*kB; d.uy+=(tuy-d.uy)*kB;
  g.setTransform(view.dpr,0,0,view.dpr,0,0);
  g.drawImage(view.bg,0,0,G.w,G.h);

  // ---- acqua ----
  if (s.inside) drawInsideWater(g,G,s,d,t);
  for (i=0;i<W*H && !s.inside;i++){
    var v=d.vis[i]; if (v<0.02) continue;
    var x=i%W, y=(i/W)|0, cx=CX(G,s,i), cy=CY(G,s,i), fz=frozenAt(s,i);
    g.globalAlpha=Math.min(1,v)*0.94; hexPath(g,cx,cy,R+0.6); g.fillStyle=waterColor(d.dd[i]); g.fill();
    if (!fz){ var wg=g.createRadialGradient(cx-R*0.3,cy-R*0.35,R*0.05,cx,cy,R*1.1); wg.addColorStop(0,"rgba(255,255,255,0.12)"); wg.addColorStop(1,"rgba(0,20,50,0.10)"); hexPath(g,cx,cy,R+0.6); g.fillStyle=wg; g.fill(); }
    if (!fz && !reduce && w.depth[i]>0){ // scintillii sull'acqua ferma
      for (q=0;q<2;q++){ var sp=(t/1700+hash(x,y,q+400))%1; g.globalAlpha=Math.min(1,v)*0.7*Math.sin(sp*Math.PI)*Math.sin(sp*Math.PI);
        var gx2=cx+(hash(x,y,q+410)-0.5)*R, gy2=cy+(hash(x,y,q+420)-0.5)*R, gl=R*0.09; g.fillStyle="#ffffff";
        g.beginPath(); g.moveTo(gx2,gy2-gl); g.lineTo(gx2+gl*0.25,gy2); g.lineTo(gx2,gy2+gl); g.lineTo(gx2-gl*0.25,gy2); g.closePath(); g.fill(); }
      g.globalAlpha=Math.min(1,v)*0.94; }
    if (fz){
      g.globalAlpha=Math.min(1,v); hexPath(g,cx,cy,R+0.6); g.fillStyle="rgba(214,236,247,0.9)"; g.fill();
      g.strokeStyle="rgba(120,165,195,0.65)"; g.lineWidth=1;
      g.beginPath(); g.moveTo(cx+(hash(x,y,1)-0.5)*R,cy-R*0.7); g.lineTo(cx+(hash(x,y,2)-0.5)*R*0.6,cy); g.lineTo(cx+(hash(x,y,3)-0.5)*R,cy+R*0.7); g.stroke();
      g.globalAlpha=1; continue;
    }
    if (s.pond && s.pond[i]){ drawLily(g,cx,cy,c,x,y,t,season); g.globalAlpha=1; }
    if (s.winter){ g.globalAlpha=1; hexPath(g,cx,cy,R+0.6); g.fillStyle="#174d78"; g.fill(); g.strokeStyle="rgba(240,248,255,0.95)"; g.lineWidth=3; g.beginPath(); g.ellipse(cx,cy,R*0.62,R*0.55,0,0,7); g.stroke(); continue; }
    g.globalAlpha=Math.min(1,v)*0.55; g.strokeStyle="#e9f7ff"; g.lineWidth=1.4;
    if (w.wet[i] && w.depth[i]<=0 && w.par[i]>=0){
      var p=w.par[i], fdx=(CX(G,s,p)-cx)/(SQ3*R), fdy=(CY(G,s,p)-cy)/(SQ3*R);
      for (q=0;q<3;q++){
        var ph=reduce?0.2+q*0.3:((t/1300+q/3+hash(x,y,q))%1), sx=cx+fdx*(ph-0.5)*SQ3*R, sy=cy+fdy*(ph-0.5)*SQ3*R, off=(q-1)*0.35*R;
        g.globalAlpha=Math.min(1,v)*0.55*Math.sin(ph*Math.PI);
        g.beginPath(); g.moveTo(sx-fdx*R*0.2+fdy*off, sy-fdy*R*0.2-fdx*off); g.lineTo(sx+fdx*R*0.2+fdy*off, sy+fdy*R*0.2-fdx*off); g.stroke();
      }
    } else if (w.depth[i]>0){
      var ph2=reduce?0:Math.sin(t/1100+hash(x,y,3)*6.28);
      g.globalAlpha=Math.min(1,v)*(0.14+0.12*ph2);
      g.beginPath(); g.arc(cx+(hash(x,y,4)-0.5)*R*0.8, cy+(hash(x,y,5)-0.5)*R*0.8, R*0.22, Math.PI*1.1, Math.PI*1.9); g.stroke();
      g.globalAlpha=Math.min(1,v)*(0.1+0.08*Math.sin(t/1500+hash(x,y,6)*6.28));
      g.beginPath(); g.arc(cx+(hash(x,y,7)-0.5)*R, cy+(hash(x,y,8)-0.5)*R, R*0.14, Math.PI*1.15, Math.PI*1.85); g.stroke();
    }
    // schiuma lungo la riva
    g.globalAlpha=Math.min(1,v)*(0.35+0.15*(reduce?0:Math.sin(t/700+x*1.7+y)));
    g.strokeStyle="#f2fbff"; g.lineWidth=Math.max(1.2,R*0.08); g.beginPath();
    DIR_NAMES.forEach(function(dir){ var n=nbrDir(s,i,dir); if (n>=0 && !w.wet[n]){ var e=edgePts(cx,cy,R*0.97,dir); g.moveTo(e[0],e[1]); g.lineTo(e[2],e[3]); } });
    g.stroke(); g.globalAlpha=1;
  }
  // sorgente: frecce verso la corrente
  if (s.src>=0 && w.par[s.src]>=0){
    var sxp=CX(G,s,s.src), syp=CY(G,s,s.src), pp=w.par[s.src], sph=reduce?0:(t/600)%1;
    g.strokeStyle="rgba(255,255,255,0.8)"; g.lineWidth=2;
    g.save(); g.translate(sxp,syp); g.rotate(Math.atan2(CY(G,s,pp)-syp,CX(G,s,pp)-sxp));
    for (q=0;q<2;q++){ var ox=(-0.4+q*0.4+sph*0.4)*R; g.beginPath(); g.moveTo(ox-R*0.14,-R*0.24); g.lineTo(ox+R*0.1,0); g.lineTo(ox-R*0.14,R*0.24); g.stroke(); }
    g.restore();
  }
  // ---- lupi: tane e pericolo ----
  s.wolves.forEach(function(f){
    var ddx=CX(G,s,f.den), ddy=CY(G,s,f.den);
    g.fillStyle="rgba(0,0,0,0.3)"; g.beginPath(); g.ellipse(ddx+c*0.05,ddy+c*0.08,c*0.46,c*0.36,0,0,7); g.fill();
    for (q=0;q<7;q++){ var da=q*0.9-0.4, dr=c*(0.13+0.04*(q%3)), dpx=ddx+Math.cos(da)*c*0.3, dpy=ddy+Math.sin(da)*c*0.26;
      var dg=g.createRadialGradient(dpx-dr*0.3,dpy-dr*0.4,dr*0.1,dpx,dpy,dr); dg.addColorStop(0,"#a39d93"); dg.addColorStop(1,"#5b5650");
      g.fillStyle=dg; g.beginPath(); g.arc(dpx,dpy,dr,0,7); g.fill(); g.strokeStyle="rgba(30,28,24,0.6)"; g.lineWidth=1; g.stroke(); }
    var cg2=g.createRadialGradient(ddx,ddy+c*0.02,c*0.02,ddx,ddy,c*0.24); cg2.addColorStop(0,"#000"); cg2.addColorStop(1,"#2a221b");
    g.fillStyle=cg2; g.beginPath(); g.ellipse(ddx,ddy+c*0.02,c*0.22,c*0.16,0,0,7); g.fill();
  });
  if (!o.noDanger && s.wolves.length){
    var dz=dangerCells(s,w), pulse=reduce?0.3:0.24+0.08*Math.sin(t/260);
    g.fillStyle="rgba(225,45,35,"+pulse+")";
    for (i=0;i<W*H;i++) if (dz[i]){ hexPath(g,CX(G,s,i),CY(G,s,i),R); g.fill(); }
    s.wolves.forEach(function(f){ var nx=wolfNext(s,w,f); if (nx && nx.pos!==f.pos){ g.save(); g.strokeStyle="rgba(255,90,70,0.9)"; g.lineWidth=2; g.setLineDash([4,3]); hexPath(g,CX(G,s,nx.pos),CY(G,s,nx.pos),R*0.8); g.stroke(); g.restore(); } });
  }
  // ---- tana: cerchi della dispensa e stato del letto ----
  if (s.inside) drawInsideGoals(g,G,s,w,t);
  // ---- oggetti ----
  for (i=0;i<W*H;i++){
    var ox2=i%W, oy2=(i/W)|0, ccx=CX(G,s,i), ccy=CY(G,s,i), ob=s.obj[i];
    if (s.dam[i] && !s.inside) drawDam(g,ccx,ccy,c,s.dam[i],ox2,oy2,w.wet[i],t);
    if (ob==="rock") drawRock(g,ccx,ccy,c,R,ox2,oy2,w.wet[i]&&!frozenAt(s,i),season,t);
    if (ob==="stump") drawStump(g,ccx,ccy,c,season);
    if (ob==="mud") drawMud(g,ccx,ccy,c,ox2,oy2);
    if (s.item[i]>0){
      var bob=w.wet[i]&&!frozenAt(s,i)&&!reduce?Math.sin(t/500+ox2)*c*0.03:0, lx=ccx, ly=ccy, ang=0, wetL=w.wet[i]&&!frozenAt(s,i);
      var an=o.logAnim && o.logAnim[i];
      if (an){ var tp=trailPos(G,s,an,t); if (tp){ lx=tp.x; ly=tp.y; ang=tp.a; } else delete o.logAnim[i]; }
      // catasta: fino a 3 tronchi disegnati uno sull'altro, oltre un numero
      var nl=s.item[i], shown=Math.min(3,nl);
      for (var k2=0;k2<shown;k2++){ var sx2= shown===1?0:(k2===2?0:(k2?1:-1)*c*0.1), sy2= shown===1?0:(k2===2?-c*0.16:c*0.04); drawLog(g,(k2&&an?ccx:lx)+sx2,(k2&&an?ccy:ly)+sy2+bob,c,wetL,k2?0:ang); }
      if (nl>1){ var bx4=ccx+c*0.3, by4=ccy-c*0.3; g.fillStyle="rgba(40,26,14,0.92)"; g.beginPath(); g.arc(bx4,by4,c*0.15,0,7); g.fill(); g.strokeStyle="#e0b47a"; g.lineWidth=1.5; g.stroke();
        g.fillStyle="#fff"; g.font="800 "+Math.round(c*0.18)+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(nl,bx4,by4+1); }
    }
    if (s.inside && s.dam[i]){ drawDamSide(g,ccx,ccy,G.R); }
    if (s.inside && ob==="tree"){ drawTreeSide(g,ccx,ccy,G.R,ox2,oy2,t); continue; }
    if (s.inside && ob==="plant"){ drawPlantSide(g,ccx,ccy,G.R,t); continue; }
    if (s.inside){
      for (var kv=0; kv<(s.veg[i]||0); kv++) drawVeg(g,ccx+(kv-0.5*(s.veg[i]-1))*c*0.28,ccy+c*0.12,c*0.9);
      for (var kk=0; kk<(s.kit[i]||0); kk++) drawKit(g,ccx+(kk-0.5*(s.kit[i]-1))*c*0.4,ccy+c*0.12,c,t+kk*700);
    }
    if (ob==="tree") drawTree(g,ccx,ccy,c,ox2,oy2,P,season,t);
    if (ob==="plant" && !s.inside) drawReeds(g,ccx,ccy,c,ox2,oy2,t);
    if (ob==="school") drawSchool(g,ccx,ccy,c,t);
    if (ob==="lodge"){
      var lg=s.lodges.filter(function(l){ return l.i===i; })[0], info=null;
      if (lg && lg.range){ var ls=lodgeStatus(s,w,lg); info={ ok:ls.ok }; }
      else if (s.need>0) info={ ok:s.stock>=s.need };
      drawLodge(g,ccx,ccy,c,info,o.noLabels,season,t);
    }
  }
  // tronchi persi oltre il bordo
  if (o.lostLogs) for (var li=o.lostLogs.length-1; li>=0; li--){
    var lg3=o.lostLogs[li], cells=lg3.cells.slice(0,-1), last=cells[cells.length-1];
    var pq=trailPos(G,s,{ cells:cells.concat([last]), t0:lg3.t0 },t,true);
    if (!pq){ o.lostLogs.splice(li,1); continue; }
    g.save(); g.globalAlpha=pq.fade; drawLog(g,pq.x,pq.y,c,true,pq.a); g.restore();
  }
  // albero che cade
  game.fx = game.fx.filter(function(e){ return t-e.t0<600; });
  if (o.fx) o.fx.forEach(function(e){
    var p=Math.min(1,(t-e.t0)/550), ang=DIR_ANGLE[e.dir]||0, ei=e.y*W+e.x;
    g.save(); g.globalAlpha=1-p*p; g.translate(CX(G,s,ei), CY(G,s,ei));
    var dist2=p*p*c*0.9; g.translate(Math.cos(ang)*dist2, Math.sin(ang)*dist2); g.scale(1-p*0.25,1-p*0.25);
    drawTree(g,0,0,c,e.x,e.y,P,season,t); g.restore();
  });
  // sfioro, aiuto e bersaglio
  drawOutlets(g,G,s,w,t);
  var coachList = Array.isArray(o.coachAt) ? o.coachAt : (o.coachAt>=0 ? [o.coachAt] : []);
  coachList.forEach(function(ca){
    if (ca<0) return;
    var pl=reduce?0.5:(Math.sin(t/260)+1)/2, kx=CX(G,s,ca), ky=CY(G,s,ca);
    g.save(); hexPath(g,kx,ky,R); g.fillStyle="rgba(255,210,138,"+(0.12+0.12*pl)+")"; g.fill();
    g.strokeStyle="#ffd28a"; g.lineWidth=3; g.globalAlpha=0.5+0.5*pl;
    g.beginPath(); g.arc(kx,ky,R*(1.0+0.15*pl),0,7); g.stroke(); g.restore();
  });
  if (o.guide && o.guide.swipe && !s.under){
    var gang=DIR_ANGLE[o.guide.swipe], bx0=G.ox+d.ux*R, by0=G.oy+d.uy*R, gp=reduce?0.6:((t%1500)/1500);
    var gm=Math.min(1,gp/0.7), ge=1-Math.pow(1-gm,3), glen=R*1.55, gx=bx0+Math.cos(gang)*(R*0.35+ge*glen), gy=by0+Math.sin(gang)*(R*0.35+ge*glen);
    var gal=gp<0.08?gp/0.08:gp>0.8?Math.max(0,1-(gp-0.8)/0.2):1;
    g.save(); g.globalAlpha=gal;
    g.strokeStyle="rgba(255,255,255,0.75)"; g.lineWidth=Math.max(4,R*0.16); g.lineCap="round";
    g.beginPath(); g.moveTo(bx0+Math.cos(gang)*R*0.35, by0+Math.sin(gang)*R*0.35); g.lineTo(gx,gy); g.stroke();
    g.fillStyle="rgba(255,255,255,0.95)"; g.beginPath(); g.arc(gx,gy,Math.max(8,R*0.24),0,7); g.fill();
    g.strokeStyle="rgba(240,138,51,0.95)"; g.lineWidth=Math.max(2,R*0.07); g.beginPath(); g.arc(gx,gy,Math.max(8,R*0.24)+R*0.12*(1-gal*0.5),0,7); g.stroke();
    g.restore();
  }
  if (o.action!=null){
    var ax=CX(G,s,o.action), ay=CY(G,s,o.action);
    g.save(); g.strokeStyle="#ffb35c"; g.lineWidth=2.5; g.setLineDash([6,4]); g.lineDashOffset=reduce?0:-t/60; hexPath(g,ax,ay,R*0.86); g.stroke(); g.restore();
    if (o.actionKind==="dig"){ // anteprima: quota prima → dopo, e cosa succede al lago
      var lb=s.inside ? "scava" : s.h[o.action]+" → "+(s.h[o.action]-1), pv=digPreview(s,w,o.action);
      g.font="700 "+Math.max(10,Math.round(c*0.24))+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle";
      var bw=g.measureText(lb).width+12;
      g.fillStyle="rgba(92,62,36,0.92)"; g.beginPath(); g.roundRect(ax-bw/2,ay-c*0.17,bw,c*0.34,c*0.17); g.fill();
      g.fillStyle="#fff"; g.fillText(lb,ax,ay+1);
      if (pv){
        var bw2=g.measureText(pv.text).width+12, by3=ay+c*0.4;
        g.fillStyle=pv.mood>0?"#2b8a4a":pv.mood<0?"#b8372a":"rgba(30,60,90,0.92)"; g.beginPath(); g.roundRect(ax-bw2/2,by3-c*0.17,bw2,c*0.34,c*0.17); g.fill();
        g.fillStyle="#fff"; g.fillText(pv.text,ax,by3+1);
      }
    }
  }
  // cuccioli e ospiti: nuotano da soli; tratteggio sulla prossima casella, puntini se aspettano
  if (s.kids && s.kids.length) drawKids(g,G,s,w,t);
  // casella davanti al castoro: lì va l'azione (tratteggio bianco + freccetta sul lato)
  var fi=facingIdx(s);
  if (fi>=0 && o.action!==undefined && !s.under){
    var fx2=CX(G,s,fi), fy2=CY(G,s,fi), pul=reduce?0.6:0.5+0.2*Math.sin(t/260);
    g.save(); g.setLineDash([R*0.22,R*0.16]); g.lineWidth=Math.max(2,R*0.09); g.strokeStyle="rgba(255,255,255,"+pul+")";
    hexPath(g,fx2,fy2,R*0.82); g.stroke(); g.setLineDash([]);
    var ex=GX(G,s.bx,s.by), ey=GY(G,s.by), mx=(ex+fx2)/2, my=(ey+fy2)/2, an=Math.atan2(fy2-ey,fx2-ex);
    g.translate(mx,my); g.rotate(an); g.fillStyle="rgba(255,255,255,"+(pul+0.2)+")";
    g.beginPath(); g.moveTo(R*0.2,0); g.lineTo(-R*0.1,-R*0.17); g.lineTo(-R*0.1,R*0.17); g.closePath(); g.fill(); g.restore();
  }
  // castoro
  var moving=Math.hypot(tux-d.ux,tuy-d.uy)/SQ3, bpx=G.ox+d.ux*R, bpy=G.oy+d.uy*R;
  if (d.bump){ var bp=(t-d.bump.t)/220; if (bp<1){ var bo=Math.sin(bp*Math.PI)*0.2*R; bpx+=Math.cos(d.bump.a)*bo; bpy+=Math.sin(d.bump.a)*bo; } else d.bump=null; }
  if (s.inside) drawBeaverSide(g, bpx, bpy, c, s.face, swimAt(s,hereIdx(s)), s.carry, t, moving);
  else drawBeaver(g, bpx, bpy, c, t, s.face, inWater(s,w), s.carry, s.under, moving);
  if (o.splash && t-o.splash<1200){
    var sp=(t-o.splash)/1200; g.strokeStyle="rgba(255,255,255,"+(1-sp)+")"; g.lineWidth=3;
    for (q=0;q<3;q++){ var rr=0.4+sp*2.4-q*0.45; if (rr>0){ g.beginPath(); g.arc(bpx, bpy, c*rr,0,7); g.stroke(); } }
  }
  // lupi
  s.wolves.forEach(function(f,k){
    var dw=d.wolves[k], wc=wolfCell(f), wux=unitX(wc%W,(wc/W)|0), wuy=unitY((wc/W)|0), ddx2=wux-dw.ux, ddy2=wuy-dw.uy;
    if (Math.abs(ddx2)+Math.abs(ddy2)>0.08) dw.a=Math.atan2(ddy2,ddx2);
    var far=Math.hypot(ddx2,ddy2)>2.6, kk=far?lerpK(dt,4):kF;
    dw.ux+=ddx2*kk; dw.uy+=ddy2*kk;
    drawWolf(g, G.ox+dw.ux*R, G.oy+dw.uy*R, c, dw.a, f.rest, t, Math.hypot(ddx2,ddy2)/SQ3);
  });
  if (o.hint) drawHint(g,G,s,d,o.hint,t);
  // particelle
  drawParticles(g,c,dt,game.parts);
  // notte → alba
  if (o.night!=null){
    var f2=o.night;
    g.fillStyle="rgba(16,26,70,"+(0.26*(1-f2))+")"; g.fillRect(0,0,G.w,G.h);
    if (f2>0.5){ g.fillStyle="rgba(255,150,80,"+(0.16*Math.pow((f2-0.5)/0.5,2))+")"; g.fillRect(0,0,G.w,G.h); }
  }
  drawAmbient(g,c,G.w,G.h,dt,t,season,o.amb);
  // gocce e tronchi sopra le tane
  if (!o.noLabels) s.lodges.forEach(function(lg2){ drawLodgeBadge(g,CX(G,s,lg2.i),CY(G,s,lg2.i),c,lg2,s,w); });
  if (o.hover>=0){ g.strokeStyle="rgba(255,255,255,0.6)"; g.lineWidth=1.5; hexPath(g,CX(G,s,o.hover),CY(G,s,o.hover),R*0.95); g.stroke(); }
}

// Posizione lungo un percorso di caselle: 5 caselle al secondo.
function trailPos(G,s,an,t,lost){
  var n=an.cells.length-1; if (n<=0) return null;
  var p=(t-an.t0)/1000*5; if (p>=n) return null;
  var k=Math.floor(p), f=p-k, a=an.cells[k], b=an.cells[k+1];
  if (a==null || b==null) return null;
  var ax=CX(G,s,a), ay=CY(G,s,a), bx=CX(G,s,b), by=CY(G,s,b);
  if (!isFinite(ax+ay+bx+by)) return null;
  return { x:ax+(bx-ax)*f, y:ay+(by-ay)*f, a:Math.atan2(by-ay,bx-ax)*0.25, fade: lost && k===n-1 ? 1-f : 1 };
}
// Anteprima di uno scavo: come cambia il lago dove si trova il castoro e se le tane migliorano o peggiorano.
var previewCache={ key:"", val:null };
function digPreview(s,w,target){
  var key=target+"|"+s.h.join("")+"|"+s.dam.join("")+(s.inside?"|"+waterKey(s)+s.obj.join(""):"");
  if (previewCache.key===key) return previewCache.val;
  if (s.inside){
    var t2=cloneState(s); t2.obj[target]=null; settleInside(t2); var moved=0, k;
    for (k=0;k<s.W*s.H;k++) moved+=Math.abs(t2.wa[k]-s.wa[k]);
    var bd=bedsDry(s), ad=bedsDry(t2), v2=null;
    if (bd!==ad) v2={ text: ad ? "il letto si asciuga" : "il letto si bagna", mood: ad?1:-1 };
    else if (moved>0.01) v2={ text:"l'acqua si sposta", mood:0 };
    previewCache={ key:key, val:v2 }; return v2;
  }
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
function drawOutlets(g,G,s,w,t){
  if (s.src<0 || s.winter) return;
  var a=s.src, n=0, c=G.c;
  while (a>=0 && n++<s.W*s.H){
    var b=w.par[a]; if (b<0) break;
    if (w.depth[a]>0 && w.depth[b]<=0){
      var ax=CX(G,s,a), ay=CY(G,s,a), bx=CX(G,s,b), by=CY(G,s,b), ang=Math.atan2(by-ay,bx-ax);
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
function drawHint(g,G,s,d,h,t){
  var c=G.c, R=G.R, pulse=reduce?0.5:(Math.sin((t-h.t0)/220)+1)/2, px=G.ox+d.ux*R, py=G.oy+d.uy*R;
  g.save();
  g.strokeStyle="rgba(255,226,120,0.9)"; g.lineWidth=Math.max(2,c*0.07); g.setLineDash([c*0.12,c*0.1]); g.lineDashOffset=reduce?0:-(t/40); g.lineCap="round";
  g.beginPath(); g.moveTo(px,py);
  h.marks.forEach(function(m){ if (m.move) g.lineTo(CX(G,s,m.cell), CY(G,s,m.cell)); });
  g.stroke(); g.setLineDash([]);
  var groups=[]; h.marks.forEach(function(m){ var gr=groups.filter(function(x){ return x.cell===m.cell; })[0];
    if (gr){ gr.nums.push(m.n); if (m.label && gr.label.indexOf(m.label)<0) gr.label=gr.label?gr.label+" · "+m.label:m.label; }
    else groups.push({ cell:m.cell, n:m.n, nums:[m.n], label:m.label||"" }); });
  groups.reverse().forEach(function(m){
    var cx=CX(G,s,m.cell), cy=CY(G,s,m.cell), first=m.n===1, r=c*(first?0.24+0.05*pulse:0.18)*(m.nums.length>1?1.25:1);
    if (first){ hexPath(g,cx,cy,R); g.fillStyle="rgba(255,226,120,"+(0.18+0.15*pulse)+")"; g.fill(); }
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
  W=W/c; H=H/c;
  var want = season==="winter" ? 34 : season==="autumn" ? 12 : 14;
  while (amb.length<want) amb.push({ x:Math.random()*W, y:Math.random()*H, ph:Math.random()*6.28, s:rnd(0.5,1) });
  for (var k=0;k<amb.length;k++){
    var p=amb[k];
    if (season==="winter"){ p.y+=dt*0.5*p.s; p.x+=Math.sin(t/900+p.ph)*dt*0.2; if (p.y>H){ p.y=-0.2; p.x=Math.random()*W; } g.fillStyle="rgba(255,255,255,"+(0.5+0.4*p.s)+")"; g.beginPath(); g.arc(p.x*c,p.y*c,c*0.03*p.s+0.6,0,7); g.fill(); }
    else if (season==="autumn"){ p.y+=dt*0.35*p.s; p.x+=Math.sin(t/700+p.ph)*dt*0.5; if (p.y>H){ p.y=-0.2; p.x=Math.random()*W; } g.save(); g.translate(p.x*c,p.y*c); g.rotate(t/600*p.s+p.ph); g.fillStyle=k%2?"rgba(214,120,40,0.85)":"rgba(230,170,60,0.85)"; g.fillRect(-c*0.05,-c*0.025,c*0.1,c*0.05); g.restore(); }
    else { p.x+=Math.cos(t/1300+p.ph)*dt*0.25; p.y+=Math.sin(t/1100+p.ph*1.3)*dt*0.2; if (p.x<0) p.x+=W; if (p.x>W) p.x-=W; if (p.y<0) p.y+=H; if (p.y>H) p.y-=H;
      var gl=0.35+0.45*Math.max(0,Math.sin(t/500+p.ph*3)); if (season==="lodge") gl*=0.45; g.fillStyle="rgba(255,240,150,"+gl+")"; g.beginPath(); g.arc(p.x*c,p.y*c,c*0.035+1,0,7); g.fill();
      g.fillStyle="rgba(255,240,150,"+(gl*0.25)+")"; g.beginPath(); g.arc(p.x*c,p.y*c,c*0.1,0,7); g.fill(); }
  }
}
function drawLily(g,cx,cy,c,x,y,t,season){
  g.globalAlpha=0.22; hexPath(g,cx,cy,c/1.7); g.fillStyle="#7fe0c8"; g.fill(); g.globalAlpha=1;
  for (var q=0;q<2;q++){
    var px=cx+(hash(x,y,q+120)-0.5)*c*0.55, py=cy+(hash(x,y,q+130)-0.5)*c*0.55, r=c*(0.12+0.05*hash(x,y,q+140)), rot=hash(x,y,q+150)*6.28+(reduce?0:Math.sin(t/2000+q+x)*0.15);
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
// Masso: un blocco di pietre che riempie la casella, con muschio sopra e schiuma intorno se è nel fiume.
// Deve leggersi subito come "qui non si passa".
function drawRock(g,cx,cy,c,R,x,y,wet,season,t){
  hexPath(g,cx,cy,R*0.9); g.fillStyle=wet?"rgba(20,40,60,0.28)":"rgba(40,35,25,0.22)"; g.fill();
  if (wet){ var fp=reduce?0.5:(Math.sin(t/500+x+y)+1)/2; g.strokeStyle="rgba(240,250,255,"+(0.55+0.3*fp)+")"; g.lineWidth=Math.max(1.5,c*0.045);
    g.beginPath(); g.ellipse(cx,cy+c*0.05,c*(0.52+0.03*fp),c*(0.43+0.03*fp),0,0,7); g.stroke(); }
  g.fillStyle="rgba(0,0,0,0.32)"; g.beginPath(); g.ellipse(cx+c*0.07,cy+c*0.14,c*0.5,c*0.36,0,0,7); g.fill();
  // tre pietre: due dietro, una grande davanti
  var stones=[[-0.2,-0.12,0.26,0.3],[0.22,-0.08,0.24,0.6],[0,0.1,0.35,0]];
  stones.forEach(function(st,k){
    var sx=cx+c*st[0], sy=cy+c*st[1], r=c*st[2], rot=st[3]+hash(x,y,k+500)*0.6;
    var rg=g.createRadialGradient(sx-r*0.35,sy-r*0.45,r*0.1,sx,sy,r*1.1); rg.addColorStop(0,"#c9c5bb"); rg.addColorStop(0.55,"#8f8b83"); rg.addColorStop(1,"#55524d");
    g.fillStyle=rg; g.beginPath();
    for (var q=0;q<7;q++){ var a=rot+q/7*6.283, rr=r*(0.82+0.22*hash(x,y,k*10+q+510)); var px=sx+Math.cos(a)*rr, py=sy+Math.sin(a)*rr*0.88; if (q) g.lineTo(px,py); else g.moveTo(px,py); }
    g.closePath(); g.fill(); g.strokeStyle="rgba(35,32,28,0.75)"; g.lineWidth=Math.max(1,c*0.03); g.stroke();
    g.strokeStyle="rgba(50,46,40,0.5)"; g.lineWidth=Math.max(0.8,c*0.018); g.beginPath(); g.moveTo(sx-r*0.2,sy+r*0.05); g.lineTo(sx+r*0.15,sy+r*0.3); g.stroke();
    g.fillStyle="rgba(255,255,255,0.25)"; g.beginPath(); g.ellipse(sx-r*0.32,sy-r*0.42,r*0.28,r*0.14,-0.5,0,7); g.fill();
  });
  if (season==="winter"){ g.fillStyle="rgba(250,252,255,0.95)"; g.beginPath(); g.ellipse(cx-c*0.02,cy-c*0.12,c*0.24,c*0.09,0,0,7); g.ellipse(cx-c*0.18,cy-c*0.25,c*0.12,c*0.05,0,0,7); g.fill(); }
  else if (season!=="lodge"){ g.fillStyle=season==="autumn"?"rgba(150,130,50,0.8)":"rgba(95,140,60,0.85)"; g.beginPath(); g.ellipse(cx-c*0.05,cy-c*0.15,c*0.12,c*0.05,-0.2,0,7); g.ellipse(cx+c*0.17,cy-c*0.2,c*0.07,c*0.035,0.3,0,7); g.fill(); }
}
function drawStump(g,cx,cy,c,season){
  g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(cx+c*0.04,cy+c*0.05,c*0.2,c*0.16,0,0,7); g.fill();
  g.fillStyle="#9a7346"; g.beginPath(); g.arc(cx,cy,c*0.18,0,7); g.fill();
  g.fillStyle="#d2ad78"; g.beginPath(); g.arc(cx,cy,c*0.14,0,7); g.fill();
  g.strokeStyle="#9a7346"; g.lineWidth=1; g.beginPath(); g.arc(cx,cy,c*0.09,0,7); g.stroke(); g.beginPath(); g.arc(cx,cy,c*0.04,0,7); g.stroke();
  if (season==="winter"){ g.fillStyle="rgba(250,252,255,0.85)"; g.beginPath(); g.arc(cx-c*0.04,cy-c*0.04,c*0.08,0,7); g.fill(); }
}
function drawMud(g,cx,cy,c,x,y){
  g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(cx+c*0.04,cy+c*0.08,c*0.44,c*0.32,0,0,7); g.fill();
  g.fillStyle="#33241a"; g.beginPath();
  for (var q=0;q<9;q++){ var a=q/9*6.283, rr=c*(0.38+0.06*hash(x,y,q+600)); var px=cx+Math.cos(a)*rr, py=cy+Math.sin(a)*rr*0.78; if (q) g.lineTo(px,py); else g.moveTo(px,py); }
  g.closePath(); g.fill();
  var mg=g.createRadialGradient(cx-c*0.1,cy-c*0.1,c*0.03,cx,cy,c*0.34); mg.addColorStop(0,"#7a5a3c"); mg.addColorStop(1,"#4a3424");
  g.fillStyle=mg; g.beginPath(); g.ellipse(cx-c*0.02,cy-c*0.02,c*0.31,c*0.22,0,0,7); g.fill();
  g.fillStyle="#3a291c"; for (q=0;q<5;q++){ g.beginPath(); g.arc(cx+(hash(x,y,q+610)-0.5)*c*0.45, cy+(hash(x,y,q+620)-0.5)*c*0.3, c*(0.03+0.03*hash(x,y,q+630)),0,7); g.fill(); }
  g.fillStyle="rgba(255,245,220,0.35)"; g.beginPath(); g.ellipse(cx-c*0.12,cy-c*0.1,c*0.1,c*0.035,-0.3,0,7); g.fill();
  g.fillStyle="rgba(255,245,220,0.2)"; g.beginPath(); g.ellipse(cx+c*0.1,cy+c*0.04,c*0.05,c*0.02,-0.3,0,7); g.fill();
}
function drawLog(g,cx,cy,c,wet,ang){
  if (ang){ g.save(); g.translate(cx,cy); g.rotate(ang); drawLog(g,0,0,c,wet,0); g.restore(); return; }
  if (wet){ g.strokeStyle="rgba(230,246,255,0.5)"; g.lineWidth=1.5; g.beginPath(); g.ellipse(cx,cy,c*0.44,c*0.21,0,0,7); g.stroke(); }
  else { g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(cx+c*0.03,cy+c*0.08,c*0.37,c*0.12,0,0,7); g.fill(); }
  var lg=g.createLinearGradient(cx,cy-c*0.12,cx,cy+c*0.12); lg.addColorStop(0,"#9a6534"); lg.addColorStop(0.5,"#7d4f27"); lg.addColorStop(1,"#5a3519");
  g.fillStyle=lg; g.beginPath(); g.roundRect(cx-c*0.35,cy-c*0.12,c*0.7,c*0.24,c*0.11); g.fill();
  g.strokeStyle="rgba(50,28,10,0.55)"; g.lineWidth=Math.max(0.8,c*0.016);
  g.beginPath(); g.moveTo(cx-c*0.27,cy-c*0.05); g.lineTo(cx+c*0.05,cy-c*0.05); g.moveTo(cx-c*0.12,cy+c*0.05); g.lineTo(cx+c*0.24,cy+c*0.05); g.stroke();
  g.fillStyle="#5a3519"; g.beginPath(); g.ellipse(cx-c*0.06,cy+c*0.01,c*0.035,c*0.025,0,0,7); g.fill();
  g.fillStyle="rgba(255,220,170,0.22)"; g.fillRect(cx-c*0.3,cy-c*0.09,c*0.56,c*0.03);
  g.fillStyle="#e0b47a"; g.beginPath(); g.ellipse(cx+c*0.34,cy,c*0.06,c*0.12,0,0,7); g.fill();
  g.strokeStyle="#a87a48"; g.lineWidth=Math.max(0.7,c*0.012); g.beginPath(); g.ellipse(cx+c*0.34,cy,c*0.035,c*0.075,0,0,7); g.stroke();
}
function drawTree(g,cx,cy,c,x,y,P,season,t){
  var sway = reduce ? 0 : Math.sin(t/1400+hash(x,y,5)*6)*c*0.025;
  g.fillStyle="rgba(10,25,5,0.32)"; g.beginPath(); g.ellipse(cx+c*0.12,cy+c*0.16,c*0.42,c*0.3,0,0,7); g.fill();
  g.fillStyle="#4a2f17"; g.beginPath(); g.roundRect(cx-c*0.06,cy-c*0.02,c*0.12,c*0.26,c*0.05); g.fill();
  g.fillStyle="#6b4424"; g.fillRect(cx-c*0.03,cy,c*0.03,c*0.22);
  var ox=cx+sway, oy=cy-c*0.08, n=7, k, a2, rr;
  // bordo scuro, poi ciuffi di chioma in tre toni
  g.fillStyle=mix(P.tree[0],"#000000",0.35);
  for (k=0;k<n;k++){ a2=k/n*6.283+hash(x,y,k+80)*0.5; rr=c*(0.15+0.04*hash(x,y,k+90)); g.beginPath(); g.arc(ox+Math.cos(a2)*c*0.2, oy+Math.sin(a2)*c*0.17, rr+c*0.03,0,7); g.fill(); }
  g.beginPath(); g.arc(ox,oy,c*0.24,0,7); g.fill();
  for (k=0;k<n;k++){ a2=k/n*6.283+hash(x,y,k+80)*0.5; rr=c*(0.15+0.04*hash(x,y,k+90)); g.fillStyle=P.tree[k%2]; g.beginPath(); g.arc(ox+Math.cos(a2)*c*0.2, oy+Math.sin(a2)*c*0.17, rr,0,7); g.fill(); }
  g.fillStyle=P.tree[1]; g.beginPath(); g.arc(ox,oy,c*0.23,0,7); g.fill();
  g.fillStyle=P.tree[2]; g.beginPath(); g.arc(ox-c*0.07,oy-c*0.07,c*0.15,0,7); g.fill();
  g.fillStyle="rgba(255,255,220,0.22)"; g.beginPath(); g.arc(ox-c*0.11,oy-c*0.12,c*0.07,0,7); g.fill();
  if (season==="autumn"){ g.fillStyle="rgba(255,210,120,0.5)"; for (k=0;k<4;k++){ g.beginPath(); g.arc(ox+(hash(x,y,k+200)-0.5)*c*0.4, oy+(hash(x,y,k+210)-0.5)*c*0.34, c*0.025,0,7); g.fill(); } }
  if (season==="winter"){ g.fillStyle="rgba(248,252,255,0.94)"; g.beginPath(); g.arc(ox-c*0.08,oy-c*0.1,c*0.15,0,7); g.arc(ox+c*0.12,oy-c*0.02,c*0.09,0,7); g.arc(ox-c*0.2,oy+c*0.04,c*0.07,0,7); g.fill(); }
}
function drawLodge(g,cx,cy,c,info,noLabel,season,t){
  g.fillStyle="rgba(0,0,0,0.32)"; g.beginPath(); g.ellipse(cx+c*0.06,cy+c*0.09,c*0.47,c*0.4,0,0,7); g.fill();
  var rg=g.createRadialGradient(cx-c*0.14,cy-c*0.16,c*0.04,cx,cy,c*0.44); rg.addColorStop(0,"#6e4d2e"); rg.addColorStop(1,"#3a2716");
  g.fillStyle=rg; g.beginPath(); g.arc(cx,cy,c*0.43,0,7); g.fill();
  g.lineCap="round";
  // tre giri di rami, ognuno tangente al cerchio e un po' storto: sembra una catasta, non una ruota
  [[0.36,13,0.05],[0.25,10,0.045],[0.13,6,0.04]].forEach(function(ring,ri){
    for (var k=0;k<ring[1];k++){
      var a=k/ring[1]*6.283+ri*0.7+((k*37)%11)*0.03, rr=c*ring[0], len=c*(0.2+0.06*((k*13+ri)%5)/4), tilt=0.35+((k*7)%5)*0.08;
      var px=cx+Math.cos(a)*rr, py=cy+Math.sin(a)*rr, ta=a+Math.PI/2+tilt;
      g.strokeStyle=["#8a5d33","#a0703f","#6f4825"][(k+ri)%3]; g.lineWidth=Math.max(1.6,c*ring[2]);
      g.beginPath(); g.moveTo(px-Math.cos(ta)*len/2,py-Math.sin(ta)*len/2); g.lineTo(px+Math.cos(ta)*len/2,py+Math.sin(ta)*len/2); g.stroke();
      if (k%3===0){ g.fillStyle="#d0a66e"; g.beginPath(); g.arc(px+Math.cos(ta)*len/2,py+Math.sin(ta)*len/2,g.lineWidth*0.45,0,7); g.fill(); }
    }
  });
  g.fillStyle="rgba(58,40,24,0.55)"; for (var m=0;m<5;m++){ var ma=m*1.3+0.4; g.beginPath(); g.ellipse(cx+Math.cos(ma)*c*0.2,cy+Math.sin(ma)*c*0.2,c*0.07,c*0.045,ma,0,7); g.fill(); }
  g.fillStyle="rgba(255,230,190,0.14)"; g.beginPath(); g.arc(cx-c*0.13,cy-c*0.15,c*0.17,0,7); g.fill();
  g.fillStyle="#24170d"; g.beginPath(); g.arc(cx,cy,c*0.055,0,7); g.fill();
  if (season==="winter"){ g.fillStyle="rgba(248,252,255,0.88)"; g.beginPath(); g.arc(cx-c*0.07,cy-c*0.08,c*0.22,0,7); g.arc(cx+c*0.14,cy-c*0.12,c*0.1,0,7); g.fill(); g.fillStyle="#24170d"; g.beginPath(); g.arc(cx,cy,c*0.05,0,7); g.fill(); }
  // fiato caldo che esce dallo sfiato
  if (!reduce && (season==="winter" || season==="autumn")){ for (var q=0;q<3;q++){ var ph=((t/2400)+q/3)%1; g.fillStyle="rgba(255,255,255,"+(0.35*(1-ph))+")"; g.beginPath(); g.arc(cx+Math.sin(ph*6+q)*c*0.08, cy-ph*c*0.7, c*(0.05+ph*0.08),0,7); g.fill(); } }
  if (noLabel || !info) return;
  g.strokeStyle=info.ok?"#4fd17a":"#ff6b57"; g.lineWidth=3; g.setLineDash(info.ok?[]:[5,4]); g.beginPath(); g.arc(cx,cy,c*0.5,0,7); g.stroke(); g.setLineDash([]);
}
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
  g.rotate((DIR_ANGLE[face]||0)+wob); g.scale(breathe*1.32,breathe*1.32);
  if (!swim && !under){ g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(c*0.03,c*0.05,c*0.42,c*0.22,0,0,7); g.fill(); }
  var tailW = reduce ? 0 : Math.sin(t/240)*0.12*(swim?1.5:0.5);
  g.save(); g.translate(-c*0.24,0); g.rotate(tailW); g.fillStyle="#33231a"; g.beginPath(); g.ellipse(-c*0.11,0,c*0.15,c*0.1,0,0,7); g.fill();
  g.strokeStyle="rgba(120,95,70,0.55)"; g.lineWidth=1; for (var k=-1;k<=1;k++){ g.beginPath(); g.moveTo(-c*0.2,k*c*0.04); g.lineTo(-c*0.02,k*c*0.04); g.stroke(); } g.restore();
  var bg2=g.createRadialGradient(-c*0.04,-c*0.06,c*0.04,0,0,c*0.3); bg2.addColorStop(0,"#a36a3c"); bg2.addColorStop(1,"#7a4a28");
  g.fillStyle=bg2; g.globalAlpha*=swim?0.93:1; g.beginPath(); g.ellipse(0,0,c*0.27,c*0.2,0,0,7); g.fill();
  g.strokeStyle="rgba(40,20,5,0.55)"; g.lineWidth=Math.max(1,c*0.03); g.stroke(); g.globalAlpha=under?0.45:1;
  if (!under){ var pw=reduce?0:Math.sin(t/(swim?160:90))*Math.min(1,moving*5+(swim?0.6:0))*c*0.035; g.fillStyle="#3b2618";
    [[0.12,0.17,pw],[0.12,-0.17,-pw],[-0.13,0.17,-pw],[-0.13,-0.17,pw]].forEach(function(f){ g.beginPath(); g.ellipse(c*f[0]+f[2],c*f[1],c*0.055,c*0.04,0,0,7); g.fill(); }); }
  g.fillStyle="#7a4a28"; g.beginPath(); g.arc(c*0.24,0,c*0.13,0,7); g.fill();
  g.strokeStyle="rgba(40,20,5,0.5)"; g.lineWidth=Math.max(1,c*0.025); g.stroke();
  g.fillStyle="#5e3a1f"; g.beginPath(); g.arc(c*0.19,-c*0.115,c*0.045,0,7); g.arc(c*0.19,c*0.115,c*0.045,0,7); g.fill();
  g.fillStyle="#b88458"; g.beginPath(); g.arc(c*0.19,-c*0.115,c*0.022,0,7); g.arc(c*0.19,c*0.115,c*0.022,0,7); g.fill();
  g.fillStyle="#8f5a33"; g.beginPath(); g.ellipse(c*0.31,0,c*0.07,c*0.075,0,0,7); g.fill();
  g.strokeStyle="rgba(255,255,255,0.55)"; g.lineWidth=Math.max(0.7,c*0.01);
  g.beginPath(); g.moveTo(c*0.33,-c*0.04); g.lineTo(c*0.4,-c*0.11); g.moveTo(c*0.33,-c*0.03); g.lineTo(c*0.42,-c*0.06); g.moveTo(c*0.33,c*0.04); g.lineTo(c*0.4,c*0.11); g.moveTo(c*0.33,c*0.03); g.lineTo(c*0.42,c*0.06); g.stroke();
  g.fillStyle="#f08a1e"; g.fillRect(c*0.35,-c*0.035,c*0.05,c*0.07);
  g.fillStyle="#1d130b"; g.beginPath(); g.arc(c*0.36,0,c*0.035,0,7); g.fill();
  g.fillStyle="#fff"; g.beginPath(); g.arc(c*0.27,-c*0.06,c*0.025,0,7); g.arc(c*0.27,c*0.06,c*0.025,0,7); g.fill();
  g.fillStyle="#111"; g.beginPath(); g.arc(c*0.275,-c*0.06,c*0.012,0,7); g.arc(c*0.275,c*0.06,c*0.012,0,7); g.fill();
  if (carry==="log"){ g.fillStyle="#7d4f27"; g.beginPath(); g.roundRect(c*0.38,-c*0.32,c*0.11,c*0.64,c*0.05); g.fill(); g.fillStyle="#d0a66e"; g.beginPath(); g.ellipse(c*0.435,-c*0.32,c*0.055,c*0.03,0,0,7); g.fill(); }
  if (carry==="veg"){ g.strokeStyle="#5fbf4a"; g.lineWidth=Math.max(1.5,c*0.04); for (var vk=-2;vk<=2;vk++){ g.beginPath(); g.moveTo(c*0.38,0); g.lineTo(c*0.62,vk*c*0.08); g.stroke(); } g.fillStyle="#7a4a28"; g.beginPath(); g.ellipse(c*0.6,0,c*0.05,c*0.08,0,0,7); g.fill(); }
  if (carry==="mud"){ g.fillStyle="#4b3726"; g.beginPath(); g.arc(c*0.42,0,c*0.1,0,7); g.fill(); g.fillStyle="rgba(255,240,210,0.25)"; g.beginPath(); g.arc(c*0.4,-c*0.03,c*0.03,0,7); g.fill(); }
  g.restore();
}
function drawWolf(g,cx,cy,c,ang,rest,t,moving){
  g.save(); g.translate(cx,cy);
  if (rest>0){
    var br=reduce?1:1+Math.sin(t/700)*0.03;
    g.fillStyle="rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(c*0.04,c*0.06,c*0.34,c*0.28,0,0,7); g.fill();
    g.save(); g.scale(br,br);
    g.fillStyle="#6f737a"; g.beginPath(); g.arc(0,0,c*0.3,0,7); g.fill();
    g.fillStyle="#8c9097"; g.beginPath(); g.arc(-c*0.03,-c*0.03,c*0.22,0,7); g.fill();
    g.strokeStyle="#5a5e65"; g.lineWidth=c*0.1; g.lineCap="round"; g.beginPath(); g.arc(0,0,c*0.24,0.6,2.6); g.stroke(); // coda attorno
    g.fillStyle="#d7d9dc"; g.beginPath(); g.ellipse(c*0.1,c*0.12,c*0.1,c*0.07,0.5,0,7); g.fill();
    g.fillStyle="#9ea2a8"; g.beginPath(); g.arc(c*0.12,-c*0.02,c*0.12,0,7); g.fill();
    g.fillStyle="#5a5e65"; g.beginPath(); g.moveTo(c*0.05,-c*0.1); g.lineTo(c*0.08,-c*0.2); g.lineTo(c*0.14,-c*0.11); g.fill();
    g.strokeStyle="#2a2a2a"; g.lineWidth=Math.max(1,c*0.02); g.beginPath(); g.arc(c*0.15,-c*0.03,c*0.03,0.2,2.9); g.stroke();
    g.restore();
    g.font="800 "+Math.max(10,Math.round(c*0.24))+"px system-ui, sans-serif"; g.textAlign="center"; g.textBaseline="middle";
    var zy=-c*0.55-(reduce?0:Math.sin(t/500)*c*0.04), zt="zZ "+rest+"h", zw=g.measureText(zt).width+12;
    g.fillStyle="rgba(20,28,40,0.75)"; g.beginPath(); g.roundRect(-zw/2,zy-c*0.15,zw,c*0.3,c*0.15); g.fill();
    g.fillStyle="#fff"; g.fillText(zt, 0, zy+1);
    g.restore(); return;
  }
  g.rotate(ang); g.scale(1.25,1.25);
  g.fillStyle="rgba(0,0,0,0.28)"; g.beginPath(); g.ellipse(c*0.03,c*0.06,c*0.46,c*0.22,0,0,7); g.fill();
  var step = reduce ? 0 : Math.sin(t/70)*Math.min(1,moving*4);
  g.fillStyle="#4c5057";
  [[0.17,1],[-0.17,-1]].forEach(function(l){ [[1,1],[-1,-1]].forEach(function(sd){ g.beginPath(); g.ellipse(c*l[0]+step*c*0.07*l[1]*sd[0],c*0.17*sd[1],c*0.06,c*0.045,0,0,7); g.fill(); }); });
  var wag=reduce?0:Math.sin(t/150)*0.25;
  g.save(); g.translate(-c*0.29,0); g.rotate(wag); g.fillStyle="#5d6168"; g.beginPath(); g.ellipse(-c*0.15,0,c*0.18,c*0.085,0,0,7); g.fill();
  g.fillStyle="#c9ccd0"; g.beginPath(); g.ellipse(-c*0.3,0,c*0.05,c*0.045,0,0,7); g.fill(); g.restore();
  var bgw=g.createRadialGradient(-c*0.05,-c*0.05,c*0.03,0,0,c*0.32); bgw.addColorStop(0,"#9a9ea5"); bgw.addColorStop(1,"#6a6e75");
  g.fillStyle=bgw; g.beginPath(); g.ellipse(0,0,c*0.31,c*0.18,0,0,7); g.fill();
  g.strokeStyle="rgba(130,20,10,0.65)"; g.lineWidth=Math.max(1,c*0.03); g.stroke();
  g.fillStyle="#4f535a"; g.beginPath(); g.ellipse(-c*0.03,0,c*0.22,c*0.065,0,0,7); g.fill(); // striscia scura sul dorso
  g.strokeStyle="rgba(60,62,68,0.6)"; g.lineWidth=Math.max(0.8,c*0.015); for (var k=0;k<4;k++){ g.beginPath(); g.moveTo(-c*0.18+k*c*0.1,-c*0.12); g.lineTo(-c*0.21+k*c*0.1,-c*0.16); g.moveTo(-c*0.18+k*c*0.1,c*0.12); g.lineTo(-c*0.21+k*c*0.1,c*0.16); g.stroke(); }
  g.fillStyle="#8c9097"; g.beginPath(); g.arc(c*0.28,0,c*0.135,0,7); g.fill();
  g.fillStyle="#d7d9dc"; g.beginPath(); g.moveTo(c*0.33,-c*0.08); g.lineTo(c*0.53,-c*0.02); g.lineTo(c*0.53,c*0.02); g.lineTo(c*0.33,c*0.08); g.closePath(); g.fill();
  g.fillStyle="#1a1a1a"; g.beginPath(); g.arc(c*0.53,0,c*0.032,0,7); g.fill();
  g.fillStyle="#4c5057"; g.beginPath(); g.moveTo(c*0.21,-c*0.09); g.lineTo(c*0.17,-c*0.22); g.lineTo(c*0.3,-c*0.11); g.fill();
  g.beginPath(); g.moveTo(c*0.21,c*0.09); g.lineTo(c*0.17,c*0.22); g.lineTo(c*0.3,c*0.11); g.fill();
  g.fillStyle="#e8a0a0"; g.beginPath(); g.moveTo(c*0.21,-c*0.11); g.lineTo(c*0.195,-c*0.17); g.lineTo(c*0.26,-c*0.115); g.fill(); g.beginPath(); g.moveTo(c*0.21,c*0.11); g.lineTo(c*0.195,c*0.17); g.lineTo(c*0.26,c*0.115); g.fill();
  g.fillStyle="#ffd84a"; g.beginPath(); g.arc(c*0.35,-c*0.055,c*0.026,0,7); g.arc(c*0.35,c*0.055,c*0.026,0,7); g.fill();
  g.fillStyle="#111"; g.beginPath(); g.arc(c*0.355,-c*0.055,c*0.011,0,7); g.arc(c*0.355,c*0.055,c*0.011,0,7); g.fill();
  g.restore();
}
var ANG = { right:0, down:Math.PI/2, left:Math.PI, up:-Math.PI/2 };

// =================== PLANCIA ===================
var cv=$("cv"), box=$("box");
var view = { cv:cv, g:cv.getContext("2d"), cell:40, dpr:1, bg:null, bgKey:"", geo:{ R:20, c:34, ox:0, oy:0, w:1, h:1 } };
// La parte giocabile (senza l'anello di bordo) riempie lo spazio tra i comandi; il bosco continua fino ai bordi.
function fitGeo(s, w, h, ml, mr, mt, mb, cover, whole){
  var G={ w:w, h:h };
  if (whole){ // tana in sezione: si vede tutta la mappa, con un po' di cielo sopra
    var Wu=SQ3*(s.W+0.5), Hu=1.5*(s.H-1)+2+0.8, aw=Math.max(50,w-ml-mr), ah=Math.max(50,h-mt-mb);
    G.R=Math.max(8, Math.min(aw/Wu, ah/Hu, 64)); G.ox=ml+(aw-Wu*G.R)/2; G.oy=mt+(ah-Hu*G.R)/2+0.8*G.R;
  } else if (cover){
    var Wu=SQ3*(s.W+0.5), Hu=1.5*(s.H-1)+2; G.R=Math.max(w/Wu, h/Hu); G.ox=(w-Wu*G.R)/2; G.oy=(h-Hu*G.R)/2;
  } else {
    var iw=SQ3*(s.W-1.5), ih=1.5*(s.H-3)+2, aw=Math.max(50,w-ml-mr), ah=Math.max(50,h-mt-mb);
    G.R=Math.max(8, Math.min(aw/iw, ah/ih, 64));
    G.ox=ml+(aw-iw*G.R)/2-SQ3*G.R; G.oy=mt+(ah-ih*G.R)/2-1.5*G.R;
  }
  G.c=G.R*1.7;
  return G;
}
function resize(){
  if ($("game").hidden || !game.st) return;
  var s=game.st, bw=box.clientWidth, bh=box.clientHeight;
  if (!bw || !bh) return;
  var wide=bw/bh>1.5, nd=Math.min(DPR_MAX, window.devicePixelRatio||1);
  var G=fitGeo(s,bw,bh, wide?Math.min(70,bw*0.08):8, wide?Math.min(240,bw*0.26):8, wide?6:56, wide?6:120, false, s.inside);
  var key=[bw,bh,nd,G.R,G.ox,G.oy,s.W,s.H].join("|");
  if (view.geoKey===key) return;
  view.geoKey=key; view.geo=G; view.dpr=nd; view.cell=G.c;
  cv.style.width=bw+"px"; cv.style.height=bh+"px";
  cv.width=Math.round(bw*nd); cv.height=Math.round(bh*nd);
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
var home={ s:newState(DEMO), w:null, d:null, last:0, view:{ cv:hcv, g:hcv.getContext("2d"), cell:40, dpr:1, bg:null, bgKey:"", geo:{ R:20, c:34, ox:0, oy:0, w:1, h:1 } }, amb:[] };
home.w=calcWater(home.s); home.d=makeDisp(home.s,home.w);
function homeResize(){
  var W=innerWidth, H=innerHeight, v=home.view;
  v.dpr=Math.min(1.5, window.devicePixelRatio||1); v.geo=fitGeo(home.s,W,H,0,0,0,0,true); v.cell=v.geo.c;
  hcv.style.width=W+"px"; hcv.style.height=H+"px";
  hcv.width=Math.round(W*v.dpr); hcv.height=Math.round(H*v.dpr);
}
function renderGrid(){
  var first=-1; for (var i=0;i<LEVELS.length;i++) if (!starsOf(i) && unlocked(i)){ first=i; break; }
  if (first<0){ for (i=LEVELS.length-1;i>=0;i--) if (unlocked(i) && starsOf(i)<3){ first=i; break; } }
  var total=0; for (i=0;i<LEVELS.length;i++) total+=starsOf(i);
  $("btnPlay").textContent = first<0 ? "Rigioca" : (first>0 || total>0) ? "Continua · livello "+(first+1) : "Gioca";
  $("starTotal").textContent = total+" / "+(LEVELS.length*3)+" ★";
  var html="", lastSeason=null;
  LEVELS.forEach(function(l,i){
    var G=GROUPS.filter(function(gr){ return i>=gr.from && i<=gr.to; })[0], grp=G?G.name:"";
    if (grp!==lastSeason){ if (lastSeason) html+='</div></div>'; html+='<div class="season" data-season="'+(G?G.season:"")+'">'+(grp?'<h3>'+grp+'</h3>':'')+'<div class="lv-grid">'; lastSeason=grp; }
    var s=starsOf(i);
    var lk=!unlocked(i);
    if (lk){ html+='<button class="lv-card locked" data-kind="'+(l.inside||l.lodgeIn?'tana':l.season)+'" data-locked="1" aria-label="Livello '+(i+1)+' bloccato" title="'+LOCK_MSG+'"><span class="n">'+(i+1)+'</span><span class="lock">'+icon("lock",22)+'</span><span class="tag">'+LOCK_MSG.replace("Per sbloccarlo: ","")+'</span></button>'; return; }
    html+='<button class="lv-card'+(i===first?' next':'')+'" data-kind="'+(l.inside||l.lodgeIn?'tana':l.season)+'" data-lv="'+i+'"><span class="n">'+(i+1)+'</span><span class="nm">'+l.name+'</span><span class="tag">'+l.tag+'</span><span class="st" aria-label="'+s+' stelle su 3">'+"★".repeat(s)+"☆".repeat(3-s)+'</span></button>';
  });
  html+='</div></div>';
  $("lvGrid").innerHTML=html;
}
function homeEnter(){ renderGrid(); homeResize(); document.body.dataset.season="spring"; Sound.setDanger(false); Sound.music("home"); }
function goFullscreenLandscape(){
  if (!isTouch || document.documentElement.classList.contains("native")) return;   // nell'app è già a schermo intero e in orizzontale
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
        season:game.st.inside?"lodge":game.L.season, quote:game.quote, coachAt:game.modal?-1:game.coachAt, guide:game.modal?null:game.guide, action:a?a.target:null, actionKind:a?a.kind:null, hover:game.hover,
        splash:game.splash, fx:game.fx, amb:game.amb, logAnim:game.logAnim, lostLogs:game.lostLogs, hint:(game.modal||game.ended)?null:game.hint, night:1-Math.max(0,game.st.hours)/game.L.hours
      });
      drawTrans(t);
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
  if (game.modal==="intro"){ if (k===" "||k==="enter"||k==="escape"){ e.preventDefault(); closeModal(); if (!game.started) Sound.play("start"); game.started=true; } return; }
  if (k==="m"){ Sound.setMusic(!Sound.musicOn); syncAudioButtons(); return; }
  if (k==="h"){ showHint(); return; }
  // Esagoni: Q=nord-ovest E=nord-est A=ovest D=est Z=sud-ovest C=sud-est; frecce su/giù seguono il lato verso cui guardi
  var west=/w/.test(game.st.face);
  var map={ q:"nw", e:"ne", a:"w", d:"e", z:"sw", c:"se", arrowleft:"w", arrowright:"e", arrowup: west?"nw":"ne", arrowdown: west?"sw":"se" };
  if (map[k]){ e.preventDefault(); go(map[k]); }
  else if (k===" "||k==="enter"){ if (e.target.tagName==="BUTTON") return; e.preventDefault(); act("action"); }
  else if (k==="f") act("drop");
  else if (k==="v") rotate();
  else if (k==="t") act("tail");
  else if (k==="x"){ if (game.st.wolves.length || (game.st.inside && game.st.flood>0) || (game.st.kids && game.st.kids.length)) act("wait"); }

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
// Girati di una faccia in senso orario (gratis): utile per scegliere dove costruire
function rotate(){ var s=game.st; if (!s || game.ended || game.modal) return; var i=DIR_NAMES.indexOf(s.face); if (i<0) i=0; act("move",DIR_NAMES[(i+5)%6]); }
$("btnRotate").addEventListener("click",rotate);
$("btnTail").addEventListener("click",function(){ act("tail"); });
$("btnWait").addEventListener("click",function(){ act("wait"); });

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
$("btnPlay").addEventListener("click",function(){
  goFullscreenLandscape(); var f=-1, i;
  for (i=0;i<LEVELS.length;i++) if (!starsOf(i) && unlocked(i)){ f=i; break; }
  if (f<0) for (i=LEVELS.length-1;i>=0;i--) if (unlocked(i)){ f=i; break; }
  if (!progress.tutorial) showTutorial(function(){ load(Math.max(0,f)); }, true); else load(Math.max(0,f));
});
$("btnHow").addEventListener("click",function(){ showTutorial(null); });
// Lingua: il pulsante mostra l'altra lingua; la scelta resta salvata
(function(){ var b=$("btnLang"), other=LANG==="en"?"it":"en";
  b.textContent=other.toUpperCase(); b.setAttribute("aria-label", other==="en"?"Language: English":"Lingua: italiano"); b.title=other==="en"?"English":"Italiano";
  b.addEventListener("click",function(){ setLang(other); });
  $("privLink").href="privacy.html?lang="+LANG; })();
$("lvGrid").addEventListener("click",function(e){
  var lk=e.target.closest("[data-locked]"); if (lk){ Sound.play("bump"); homeToast(LOCK_MSG); return; }
  var b=e.target.closest("[data-lv]"); if (b){ goFullscreenLandscape(); load(+b.dataset.lv); }
});
function homeToast(t){ var el=$("homeToast"); el.textContent=t; el.classList.add("show"); clearTimeout(homeToast.tm); homeToast.tm=setTimeout(function(){ el.classList.remove("show"); },2600); }
$("modal").addEventListener("click",function(e){
  if (e.target===$("modal") && game.modal==="intro"){ closeModal(); return; }
  if (e.target===$("modal") && game.modal==="tutorial"){ endTutorial(); return; }
  var b=e.target.closest("[data-do]"); if (!b) return;
  var d=b.dataset.do;
  if (d==="tnext"){ tut.k=Math.min(tut.list.length-1,tut.k+1); renderTutorial(); return; }
  if (d==="tprev"){ tut.k=Math.max(0,tut.k-1); renderTutorial(); return; }
  if (d==="tend"){ endTutorial(); return; }
  if (d==="start"){ closeModal(); if (!game.started) Sound.play("start"); game.started=true; }
  else if (d==="next") load(game.lv+1);
  else if (d==="reset") load(game.lv,{ intro:false });

  else if (d==="home"){ closeModal(); showScreen("home"); }
});
function cellAt(e){ var r=cv.getBoundingClientRect(); return cellAtPx(view.geo, game.st, e.clientX-r.left, e.clientY-r.top); }
// Un passo nella direzione indicata (gira e muove insieme)
function go(dir){
  if (game.ended || game.modal) return;
  if (game.st.face!==dir){ act("move",dir); var cs=game.st.sub && game.st.view==="in" ? game.st.sub : game.st; if (!moveFor(cs,game.w,dir).ok && actionFor(cs,game.w,dir)) return; }
  act("move",dir);
}
function dirFromAngle(a){ var best="e", bd=9; DIR_NAMES.forEach(function(dn){ var d=Math.abs(Math.atan2(Math.sin(a-DIR_ANGLE[dn]),Math.cos(a-DIR_ANGLE[dn]))); if (d<bd){ bd=d; best=dn; } }); return best; }
cv.addEventListener("pointermove",function(e){ if (e.pointerType!=="mouse") return; game.hover=cellAt(e); if (game.hover>=0) showCell(game.hover); });
cv.addEventListener("pointerleave",function(){ game.hover=-1; });
cv.addEventListener("contextmenu",function(e){ e.preventDefault(); });
var swipe=null;
cv.addEventListener("pointerup",function(e){
  if (!swipe || e.pointerId!==swipe.id) return;
  var dx=e.clientX-swipe.x, dy=e.clientY-swipe.y, d=Math.hypot(dx,dy); var sw=swipe; swipe=null;
  if (d<Math.max(14,view.geo.R*0.6)){ sw.tap(); return; }
  go(dirFromAngle(Math.atan2(dy,dx)));
});
cv.addEventListener("pointercancel",function(){ swipe=null; });
cv.addEventListener("pointerdown",function(e){
  if (e.pointerType!=="mouse"){ var ev=e; swipe={ id:e.pointerId, x:e.clientX, y:e.clientY, tap:function(){ tapCell(ev); } }; return; }
  tapCell(e);
});
function tapCell(e){
  var i=cellAt(e); if (i<0) return; var s=game.st, h=hereIdx(s);
  showCell(i);
  if (i===h){ act("action"); return; }
  var dir=dirBetween(s,h,i); if (dir) go(dir);
}

addEventListener("resize",function(){ resize(); homeResize(); });
document.addEventListener("visibilitychange",function(){ lastT=0; });

document.querySelectorAll("[data-ic]").forEach(function(el){ el.innerHTML=icon(el.dataset.ic, 20); });
window.game=game;
window.__api={ load:load, act:act, go:go, unlocked:function(i){ return unlocked(i); }, stars:function(o){ if (o) progress.stars=o; return progress; } }; window.__hint=planHint;
// Agganci per l'app Android (js/native.js): tasto indietro e ritorno dall'app in secondo piano
window.DigaApp = {
  back: function(){   // true se ha fatto qualcosa, false se si è già sulla schermata iniziale
    if (!$("modal").hidden) {
      if (game.modal === "intro") { closeModal(); if (!game.started) Sound.play("start"); game.started = true; return true; }
      closeModal(); if (game.ended && !$("game").hidden) showScreen("home"); return true;
    }
    if (!$("game").hidden) { showScreen("home"); return true; }
    return false;
  },
  resume: function(){ resize(); homeResize(); }
};
showScreen("home");
requestAnimationFrame(loop);
})();
