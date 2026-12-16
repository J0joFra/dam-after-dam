/* Diga dopo Diga — lingue. Il gioco è scritto in italiano; in inglese ogni testo mostrato
   (finestre, pulsanti, messaggi, scritte disegnate sulla mappa) passa da tr(), che lo cerca in js/lang-en.js.
   La lingua: ?lang=en|it, poi la scelta salvata, poi la lingua del telefono. */
"use strict";
var LANG = (function(){
  var q=(location.search.match(/[?&]lang=(it|en)/)||[])[1]; if (q){ try{ localStorage.setItem("diga-lang",q); }catch(e){} return q; }
  try{ var s=localStorage.getItem("diga-lang"); if (s==="it"||s==="en") return s; }catch(e){}
  return /^it\b/i.test(navigator.language||"it") ? "it" : "en";
})();
document.documentElement.lang = LANG;
function setLang(l){ try{ localStorage.setItem("diga-lang",l); }catch(e){} location.reload(); }
var EN = {}, EN_PAT = [], EN_VALUES = new Set(), I18N_MISSING = new Set();
function trCore(s){
  if (Object.prototype.hasOwnProperty.call(EN,s)) return EN[s];
  for (var k=0;k<EN_PAT.length;k++){ var m=s.match(EN_PAT[k][0]); if (m) return typeof EN_PAT[k][1]==="function" ? EN_PAT[k][1].apply(null,m) : s.replace(EN_PAT[k][0],EN_PAT[k][1]); }
  if (s.indexOf(" · ")>0){ var ps=s.split(" · ").map(function(p){ return /[A-Za-zÀ-ÿ]/.test(p) ? trCore(p) : p; });
    return ps.indexOf(null)<0 ? ps.join(" · ") : null; }
  return null;
}
function tr(s){
  if (LANG!=="en" || s==null) return s;
  s=String(s); var m=s.match(/^(\s*)([\s\S]*?)(\s*)$/), core=m[2];
  if (!core || !/[A-Za-zÀ-ÿ]{2}/.test(core) || /^\d+h$/.test(core) || EN_VALUES.has(core)) return s;
  var t=trCore(core);
  if (t==null){ I18N_MISSING.add(core); return s; }
  EN_VALUES.add(t); return m[1]+t+m[3];
}
// Scritte disegnate sul canvas
(function(){
  var P=CanvasRenderingContext2D.prototype, ft=P.fillText, st=P.strokeText, mt=P.measureText;
  P.fillText=function(t,x,y,w){ return w===undefined ? ft.call(this,tr(t),x,y) : ft.call(this,tr(t),x,y,w); };
  P.strokeText=function(t,x,y,w){ return w===undefined ? st.call(this,tr(t),x,y) : st.call(this,tr(t),x,y,w); };
  P.measureText=function(t){ return mt.call(this,tr(t)); };
})();
// Testi nella pagina: si traducono appena compaiono
function trNode(n){
  if (LANG!=="en") return;
  if (n.nodeType===3){ var v=n.nodeValue, t=tr(v); if (t!==v) n.nodeValue=t; return; }
  if (n.nodeType!==1 || n.tagName==="SCRIPT" || n.tagName==="STYLE") return;
  ["aria-label","title","placeholder"].forEach(function(a){ var v=n.getAttribute(a); if (v){ var t=tr(v); if (t!==v) n.setAttribute(a,t); } });
  for (var c=n.firstChild;c;c=c.nextSibling) trNode(c);
}
if (LANG==="en"){
  var startObs=function(){
    trNode(document.body); document.title=tr(document.title);
    new MutationObserver(function(ms){ ms.forEach(function(m){
      if (m.type==="characterData") trNode(m.target);
      else if (m.type==="attributes") trNode(m.target);
      else m.addedNodes.forEach(trNode);
    }); }).observe(document.body,{ childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:["aria-label","title","placeholder"] });
  };
  // dopo che tutti gli script (anche js/lang-en.js) sono caricati
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",startObs); else startObs();
}
// I testi dei livelli (nome, regole, obiettivo, curiosità, guida) stanno in LEVELS_EN, per id
function applyLevelLang(){
  if (LANG!=="en" || typeof LEVELS_EN==="undefined") return;
  LEVELS.forEach(function(L){ var e=LEVELS_EN[L.id]; if (!e) return;
    if (e.name) L.name=e.name; if (e.tag) L.tag=e.tag; if (e.goal) L.goal=e.goal; if (e.fact) L.fact=e.fact;
    if (L.intro){ if (e.title) L.intro.title=e.title; if (e.text) L.intro.text=e.text; }
    if (L.coach && e.coach) L.coach.forEach(function(c,i){ if (e.coach[i]) c.t=e.coach[i]; });
    var nt=(e.title||"").replace(/^(New|Challenge|Grand finale): ?/,""); nt=nt.charAt(0).toUpperCase()+nt.slice(1);
    [e.name,e.tag,e.goal,e.fact,e.title,e.text,nt].concat(e.coach||[]).forEach(function(v){ if (v) EN_VALUES.add(v); });
  });
}
