/* Diga dopo Diga — regole del gioco.
   Funzioni pure, senza DOM: le usa il gioco (js/game.js) e il risolutore (tools/solve.js). */
"use strict";

// Griglia a esagoni con le punte in alto, righe sfalsate: le righe dispari sono spostate di mezza casella a destra.
// Sei direzioni: est, nord-est, nord-ovest, ovest, sud-ovest, sud-est.
var DIR_NAMES = ["e","ne","nw","w","sw","se"];
var HEX_EVEN = { e:[1,0], ne:[0,-1], nw:[-1,-1], w:[-1,0], sw:[-1,1], se:[0,1] };
var HEX_ODD  = { e:[1,0], ne:[1,-1], nw:[0,-1],  w:[-1,0], sw:[0,1],  se:[1,1] };
var DIR_ANGLE = { e:0, ne:-Math.PI/3, nw:-2*Math.PI/3, w:Math.PI, sw:2*Math.PI/3, se:Math.PI/3 };
var LEGACY_FACE = { right:"e", left:"w", up:"ne", down:"se" };
function dirOffset(y,dir){ return ((y&1) ? HEX_ODD : HEX_EVEN)[dir]; }
var TAIL_REST = 4; // ore in cui il lupo resta nella tana, compresa quella del colpo di coda

// ---------- Stato ----------
// Caratteri della mappa oggetti:
// T albero, L tana, B castoro, S sorgente, M fango, D diga, E diga sigillata, l tronco, O buco nel ghiaccio, R masso, P laghetto
// Livello collegato: Lv.lodgeIn è la tana vista di lato. Lo stato principale è quello di fuori (vista dall'alto);
// s.sub è la tana, s.view dice dove si trova il castoro ("out" o "in").
function newState(Lv){
  if (Lv.lodgeIn){
    var root=newStateMap(Lv), sub=newStateMap(Object.assign({ inside:true, hours:Lv.hours }, Lv.lodgeIn));
    sub.linked=true; sub.root=root; root.sub=sub; root.view="out";
    sub.entIdx=sub.ent.indexOf(1); sub.lin=-1;
    return root;
  }
  return newStateMap(Lv);
}
function newStateMap(Lv){
  var H = Lv.o.length, W = Lv.o[0].length, N = W*H;
  var s = {
    W:W, H:H, h:new Array(N), h0:null, dam:new Array(N).fill(0), obj:new Array(N).fill(null), item:new Array(N).fill(0),
    lodges:[], src:-1, bx:0, by:0, face:LEGACY_FACE[Lv.face]||Lv.face||"e", carry:null, hours:Lv.hours||0,
    wolves:[], flags:{ slapped:false, lost:0 }, winter:!!Lv.winter, dig:!!Lv.dig, hole:new Uint8Array(N), pond:new Uint8Array(N), frozen:null,
    under:false, stock:0, need:Lv.stock||0,
    inside:!!Lv.inside, wa:null, bed:null, store:null, pantry:null, veg:null, kit:null,
    storeNeed:Lv.store||0, vegNeed:Lv.veg||0, kits:0, inflow:Lv.inflow||0, flood:Lv.flood||0
  };
  if (s.inside){ s.wa=new Float64Array(N); s.bed=new Uint8Array(N); s.store=new Uint8Array(N); s.pantry=new Uint8Array(N); s.veg=new Uint8Array(N); s.kit=new Uint8Array(N);
    s.sky=new Uint8Array(N); s.sink=new Uint8Array(N); s.ent=new Uint8Array(N); s.fonts=[]; s.dig=true; }
  var li = 0;
  for (var y=0;y<H;y++) for (var x=0;x<W;x++){
    var i=y*W+x, ch=Lv.o[y][x];
    s.h[i] = Lv.h ? +Lv.h[y][x] : H-1-y; // dentro la tana (vista in sezione) la quota è la riga, dal basso
    if (ch==="T") s.obj[i]="tree";
    else if (ch==="L"){ s.obj[i]="lodge"; var r=(Lv.ranges||[])[li++]; s.lodges.push({ i:i, range:r||null }); }
    else if (ch==="B"){ s.bx=x; s.by=y; }
    else if (ch==="S") s.src=i;
    else if (ch==="M") s.obj[i]="mud";
    else if (ch==="R") s.obj[i]="rock";
    else if (ch==="D") s.dam[i]=1;
    else if (ch==="E") s.dam[i]=2;
    else if (ch==="l") s.item[i]=1;
    else if (ch==="O") s.hole[i]=1;
    else if (ch==="P") s.pond[i]=1;
    else if (ch==="Y") s.obj[i]="school";
    else if (ch==="#") s.obj[i]="wall";
    else if (ch==="V") s.obj[i]="plant";
    else if (s.inside && ch===","){ s.sky[i]=1; }
    else if (s.inside && ch==="F"){ s.sky[i]=1; s.fonts.push(i); }
    else if (s.inside && ch==="X"){ s.sky[i]=1; s.sink[i]=1; }
    else if (s.inside && ch==="U"){ s.ent[i]=1; }
    else if (ch==="%") s.obj[i]="earth";
    else if (ch==="Z") s.bed[i]=1;
    else if (ch==="K") s.store[i]=1;
    else if (ch==="G") s.pantry[i]=1;
    else if (ch==="v") s.veg[i]=1;
    else if (ch==="k"){ s.kit[i]=1; s.kits++; }
  }
  if (s.inside) for (i=0;i<N;i++) if ((s.obj[i]==="tree"||s.obj[i]==="plant") ) s.sky[i]=1;
  // dentro la tana: "~" casella piena d'acqua, "-" mezza
  if (s.inside){
    if (Lv.water) for (y=0;y<H;y++) for (x=0;x<W;x++){ var cw=(Lv.water[y]||"")[x]; i=y*W+x; if (cw==="~") s.wa[i]=1; else if (cw==="-") s.wa[i]=0.5; }
    settleInside(s); gravityInside(s);
  }
  s.h0 = s.h.slice();
  // castori che si muovono da soli (cuccioli che vanno a scuola, ospiti che entrano in tana): { at:[x,y], to:[x,y] }
  s.kids=(Lv.kids||[]).map(function(k){ return { pos:k.at[1]*W+k.at[0], to:k.to[1]*W+k.to[0], done:false }; });
  // lupi: { den:[x,y], at:[x,y] } (tana e posizione iniziale)
  (Lv.wolves||[]).forEach(function(wf){
    var den=wf.den || wf.path[0], at=wf.at || (wf.path ? wf.path[wf.start||0] : den);
    s.wolves.push({ den:den[1]*W+den[0], pos:at[1]*W+at[0], rest:0 });
  });
  return s;
}
function cloneState(s){
  if (s.root) return cloneState(s.root).sub; // si copia sempre la coppia fuori/dentro
  var c = cloneOne(s);
  if (s.sub){ c.sub=cloneOne(s.sub); c.sub.root=c; }
  return c;
}
function cloneOne(s){
  var c = Object.assign({}, s);
  c.h=s.h.slice(); c.dam=s.dam.slice(); c.obj=s.obj.slice(); c.item=s.item.slice(); if (s.wa){ c.wa=s.wa.slice(); c.veg=s.veg.slice(); c.kit=s.kit.slice(); }
  c.wolves=s.wolves.map(function(f){ return { den:f.den, pos:f.pos, rest:f.rest }; });
  if (s.kids) c.kids=s.kids.map(function(k){ return { pos:k.pos, to:k.to, done:k.done }; });
  c.flags=Object.assign({}, s.flags);
  return c;
}
function stateKey(s){
  if (s.root) return stateKey(s.root);
  if (s.sub) return s.view+"#"+stateKeyOne(s)+"#"+stateKeyOne(s.sub);
  return stateKeyOne(s);
}
function stateKeyOne(s){
  var trees=""; for (var i=0;i<s.obj.length;i++) trees += s.obj[i]==="tree" ? "1" : s.obj[i]==="plant" ? "2" : "0";
  var items=""; for (i=0;i<s.item.length;i++) items += s.item[i];
  return [s.bx, s.by, s.carry||"-", s.under?1:0, s.stock, s.dam.join(""), trees, items, s.dig ? s.h.join("") : "",
    s.wolves.map(function(f){ return f.pos+","+f.rest; }).join(";"), (s.kids||[]).map(function(k){ return k.done?"d":k.pos; }).join(";"), s.wa ? waterKey(s)+"/"+s.obj.map(function(o){ return o==="earth"?1:0; }).join("")+"/"+s.veg.join("")+"/"+s.kit.join("")+"/"+s.flood : ""].join("|");
}

// ---------- Geometria ----------
function idxAt(s,x,y){ return (x>=0 && y>=0 && x<s.W && y<s.H) ? y*s.W+x : -1; }
function nbrs(s,i){
  var x=i%s.W, y=(i/s.W)|0, o=[], T=(y&1)?HEX_ODD:HEX_EVEN;
  for (var k=0;k<6;k++){ var d=T[DIR_NAMES[k]], n=idxAt(s,x+d[0],y+d[1]); if (n>=0) o.push(n); }
  return o;
}
// Direzione da una casella a una vicina (o null se non sono vicine)
function dirBetween(s,a,b){
  var x=a%s.W, y=(a/s.W)|0, T=(y&1)?HEX_ODD:HEX_EVEN;
  for (var k=0;k<6;k++){ var d=T[DIR_NAMES[k]]; if (idxAt(s,x+d[0],y+d[1])===b) return DIR_NAMES[k]; }
  return null;
}
// Distanza in passi tra due caselle esagonali (coordinate cubiche)
function hexCube(s,i){ var x=i%s.W, y=(i/s.W)|0, q=x-((y-(y&1))>>1); return [q, y, -q-y]; }
function dist(s,a,b){ var A=hexCube(s,a), B=hexCube(s,b); return Math.max(Math.abs(A[0]-B[0]),Math.abs(A[1]-B[1]),Math.abs(A[2]-B[2])); }
function hereIdx(s){ return s.by*s.W+s.bx; }
function facingIdx(s,face){ var d=dirOffset(s.by, face||s.face); return d ? idxAt(s, s.bx+d[0], s.by+d[1]) : -1; }

// ---------- Acqua ----------
// Livello di sfioro di ogni casella: il punto più alto del percorso più basso verso il bordo
// (priority flood a secchi). L'acqua parte dalla sorgente, scende a valle e riempie le conche che incontra.
function computeWater(s){
  var N=s.W*s.H, S=new Array(N), par=new Int32Array(N).fill(-1), vis=new Uint8Array(N), eff=new Array(N), maxE=0, i;
  for (i=0;i<N;i++){ eff[i]=s.h[i]+s.dam[i]; if (eff[i]>maxE) maxE=eff[i]; }
  var B=[]; for (i=0;i<=maxE;i++) B.push([]);
  for (i=0;i<N;i++){
    var x=i%s.W, y=(i/s.W)|0;
    if ((x===0||y===0||x===s.W-1||y===s.H-1) && i!==s.src){ S[i]=eff[i]; vis[i]=1; B[eff[i]].push(i); }
  }
  for (var v=0; v<=maxE; v++){
    var q=B[v];
    for (var k=0;k<q.length;k++){
      var c=q[k], ns=nbrs(s,c);
      for (var j=0;j<ns.length;j++){ var n=ns[j]; if (!vis[n]){ vis[n]=1; var sv=Math.max(eff[n],v); S[n]=sv; par[n]=c; B[sv].push(n); } }
    }
  }
  var depth=new Array(N), wet=new Uint8Array(N);
  for (i=0;i<N;i++) depth[i]=S[i]-eff[i];
  if (s.src>=0){
    // 1) il corso d'acqua: dalla sorgente si segue la discesa fino al bordo
    var st=[], cc=s.src;
    while (cc>=0 && !wet[cc]){ wet[cc]=1; st.push(cc); cc=par[cc]; }
    // 2) i laghi: da ogni casella bagnata l'acqua si allarga alle caselle più basse della sua superficie
    while (st.length){
      cc=st.pop();
      var nn=nbrs(s,cc);
      for (j=0;j<nn.length;j++){ n=nn[j]; if (!wet[n] && S[n]===S[cc] && depth[n]>0){ wet[n]=1; st.push(n); } }
    }
  }
  return { S:S, par:par, wet:wet, depth:depth };
}
// ---------- Dentro la tana: vista in sezione ----------
// La mappa è un taglio verticale: in alto la superficie con l'ingresso, sotto terra le stanze.
// Ogni casella vuota contiene da 0 a 1 d'acqua; il volume si conserva. L'acqua cade verso il basso,
// riempie prima le caselle più basse che riesce a raggiungere e, nei vasi comunicanti, sale allo stesso livello.
// Non scavalca una soglia più alta della sua superficie. Terra (%) e roccia (#) sono piene; un tronco fa da tappo.
var EPSW = 1e-6;
function solidAt(s,i){ var o=s.obj[i]; return o==="wall" || o==="earth" || s.dam[i]>0; }
function floorAt(s,i){ return solidAt(s,i) ? 99 : s.h[i]; }
function surfAt(s,i){ return floorAt(s,i)+s.wa[i]; }
function waterKey(s){ var k=""; for (var i=0;i<s.wa.length;i++) if (s.wa[i]>EPSW) k+=i+":"+Math.round(s.wa[i]*1000)+","; return k; }
function belowCells(s,i){ var x=i%s.W, y=(i/s.W)|0, T=(y&1)?HEX_ODD:HEX_EVEN, o=[]; ["sw","se"].forEach(function(d){ o.push(idxAt(s,x+T[d][0],y+T[d][1])); }); return o; }
// Poggia su qualcosa: terra, roccia o tappo sotto (o il fondo della mappa)
function restsOn(s,i){ var b=belowCells(s,i); return b.some(function(n){ return n<0 || solidAt(s,n); }); }
function swimAt(s,i){ return s.wa[i]>=0.5; }
// Versa V d'acqua nella casella `seed`: scende e si allarga nelle caselle più basse raggiungibili senza salire sopra la testa d'acqua.
function pourInside(s,seed,V){
  var wa=s.wa, guard=0;
  // prima cade: finché sotto c'è una casella vuota più bassa, l'acqua scende
  for (var dsc=0; dsc<60; dsc++){
    var lo=-1; belowCells(s,seed).forEach(function(n){ if (n>=0 && !solidAt(s,n) && surfAt(s,n)<surfAt(s,seed)-EPSW && (lo<0 || surfAt(s,n)<surfAt(s,lo))) lo=n; });
    if (lo<0) break; seed=lo;
  }
  var z=surfAt(s,seed);
  while (V>EPSW && guard++<800){
    // caselle raggiungibili: collegate passando da caselle con il fondo non più alto della testa d'acqua
    var reach=[seed], seen={}, k, j; seen[seed]=1;
    for (k=0;k<reach.length;k++){ var ns=nbrs(s,reach[k]); for (j=0;j<ns.length;j++){ var n=ns[j]; if (!seen[n] && !solidAt(s,n) && floorAt(s,n)<=z+EPSW){ seen[n]=1; reach.push(n); } } }
    var cand=reach.filter(function(c){ return wa[c]<1-EPSW; });
    if (!cand.length){ // tutto pieno fino alla testa: l'acqua sale nella casella sopra, se c'è; altrimenti esce
      var up=-1; reach.forEach(function(c){ nbrs(s,c).forEach(function(n){ if (!seen[n] && !solidAt(s,n) && (up<0 || floorAt(s,n)<floorAt(s,up))) up=n; }); });
      if (up<0) return; z=floorAt(s,up); continue;
    }
    var minS=1e9; cand.forEach(function(c){ minS=Math.min(minS,surfAt(s,c)); });
    var G=cand.filter(function(c){ return surfAt(s,c)<minS+EPSW; });
    if (G.some(function(c){ return s.sink && s.sink[c]; })) return; // esce dalla mappa con il ruscello
    var t=minS+V/G.length;
    cand.forEach(function(c){ var sc=surfAt(s,c); if (sc>minS+EPSW) t=Math.min(t,sc); });
    G.forEach(function(c){ t=Math.min(t,floorAt(s,c)+1); });
    if (minS<z-EPSW) t=Math.min(t,z);
    else { // si sale tutti insieme: fermati quando si raggiunge il fondo di una nuova casella
      reach.forEach(function(c){ nbrs(s,c).forEach(function(n){ if (!seen[n] && !solidAt(s,n) && floorAt(s,n)>z+EPSW) t=Math.min(t,floorAt(s,n)); }); });
    }
    if (t<=minS+EPSW) return; // non dovrebbe succedere: evita giri a vuoto
    G.forEach(function(c){ wa[c]+=t-minS; });
    V-=(t-minS)*G.length;
    if (minS>=z-EPSW) z=Math.max(z,t);
  }
}
// Ricalcola dove sta l'acqua dopo un cambiamento (scavo, tappo): ogni casella riversa la sua acqua, dal basso.
function settleInside(s){
  var N=s.W*s.H, wa=s.wa, i, list=[];
  for (i=0;i<N;i++){ if (wa[i]>EPSW && !solidAt(s,i)) list.push([i,wa[i]]); wa[i]=0; }
  list.sort(function(a,b){ return s.h[a[0]]-s.h[b[0]] || a[0]-b[0]; });
  list.forEach(function(e){ pourInside(s,e[0],e[1]); });
  // il ruscello che entra da un lato non si esaurisce mai
  if (s.fonts) s.fonts.forEach(function(f){ pourInside(s,f,200); });
  // tana collegata: dall'ingresso entra (o esce) acqua fino al livello dello stagno fuori
  if (s.linked && s.entIdx>=0) linkLevelInside(s);
  for (i=0;i<N;i++) if (wa[i]<1e-9) wa[i]=0; else if (wa[i]>1) wa[i]=1;
}
function linkLevelInside(s){
  var N=s.W*s.H, L=s.lin, e=s.entIdx, seen={}, q=[e], i;
  if (L<=floorAt(s,e)){ // stagno basso: l'acqua dentro collegata all'ingresso esce
    seen[e]=1; while (q.length){ var c=q.pop(); s.wa[c]=0; nbrs(s,c).forEach(function(n){ if (!seen[n] && !solidAt(s,n) && s.wa[n]>EPSW && floorAt(s,n)<=floorAt(s,c)){ seen[n]=1; q.push(n); } }); }
    return;
  }
  seen[e]=1;
  while (q.length){ var c2=q.pop(); s.wa[c2]=Math.min(1,Math.max(s.wa[c2],L-floorAt(s,c2)));
    nbrs(s,c2).forEach(function(n){ if (!seen[n] && !solidAt(s,n) && floorAt(s,n)<L){ seen[n]=1; q.push(n); } }); }
  // l'acqua in più sopra quel livello, collegata, scende fuori dalla tana
  for (i=0;i<N;i++) if (seen[i] && floorAt(s,i)+s.wa[i]>L+EPSW) s.wa[i]=Math.max(0,L-floorAt(s,i));
}
// Livello dello stagno all'ingresso della tana, in righe della vista di lato: fondo dell'ingresso + profondità fuori
function linkSync(root){
  var w=calcWaterOut(root), lg=root.lodges[0], sub=root.sub, d=0;
  if (lg && w.wet[lg.i]) d=Math.max(0,w.depth[lg.i]);
  sub.lin=floorAt(sub,sub.entIdx)+d;
  settleInside(sub); gravityInside(sub);
}
// Gravità: castoro, verdure e cuccioli cadono finché poggiano su qualcosa o galleggiano (castoro e tronchi in acqua).
function fallFrom(s,i,floats){
  for (var g=0; g<40; g++){
    if (restsOn(s,i) || (floats && swimAt(s,i))) return i;
    var b=belowCells(s,i).filter(function(n){ return n>=0 && !solidAt(s,n); });
    if (!b.length) return i;
    i=b.length>1 && s.wa[b[1]]<s.wa[b[0]] ? b[1] : b[0];
  }
  return i;
}
function gravityInside(s){
  var N=s.W*s.H, i, n, moved=false;
  var b=fallFrom(s,hereIdx(s),true); if (b!==hereIdx(s)){ s.bx=b%s.W; s.by=(b/s.W)|0; s.under=false; moved=true; }
  [["item",true],["veg",false],["kit",false]].forEach(function(p){
    var arr=s[p[0]];
    for (i=N-1;i>=0;i--) if (arr[i]>0){ n=fallFrom(s,i,p[1]); if (n!==i){ arr[n]+=arr[i]; arr[i]=0; moved=true; } }
  });
  return moved;
}
// La piena: ogni ora entra acqua dall'ingresso in cima, finché dura e finché l'ingresso non è tappato.
function floodHour(s){
  if (!s.inside || s.flood<=0 || s.inflow<=0) return;
  var a=Math.min(s.inflow,s.flood); s.flood-=a;
  if (s.src>=0 && !solidAt(s,s.src)) pourInside(s,s.src,a);
}
function insideWater(s){
  var N=s.W*s.H, S=new Array(N), par=new Int32Array(N).fill(-1), wet=new Uint8Array(N), depth=new Array(N);
  for (var i=0;i<N;i++){ depth[i]=s.wa[i]; wet[i]=s.wa[i]>=0.5?1:0; S[i]=floorAt(s,i)+s.wa[i]; }
  return { S:S, par:par, wet:wet, depth:depth };
}
function dryAt(s,i){ return s.wa[i]<0.05; }
// In inverno ogni casella d'acqua è gelata, tranne i buchi.
var WATER_CACHE = null; // il risolutore la imposta a una Map per non ricalcolare l'acqua
function calcWater(s){
  if (s.sub && s.view==="in") return calcWater(s.sub);
  return calcWaterOut(s);
}
function calcWaterOut(s){
  if (s.inside){ s.frozen=null; return insideWater(s); }
  var key = WATER_CACHE ? s.h.join("")+"/"+s.dam.join("") : null, w, fr;
  if (key && WATER_CACHE.has(key)){ var c=WATER_CACHE.get(key); w=c.w; fr=c.fr; }
  else {
    w=computeWater(s); fr=null;
    if (s.winter){ fr=new Uint8Array(w.wet.length); for (var i=0;i<w.wet.length;i++) fr[i] = w.wet[i] && !s.hole[i] ? 1 : 0; }
    if (key) WATER_CACHE.set(key, { w:w, fr:fr });
  }
  s.frozen = fr;
  return w;
}
function frozenAt(s,i){ return !!(s.frozen && s.frozen[i]); }
// Il castoro è "in acqua" se è in acqua libera, oppure sotto il ghiaccio.
function inWater(s,w){ var b=hereIdx(s); return !!w.wet[b] && (!frozenAt(s,b) || s.under); }

function lodgeStatus(s,w,lg){
  if (!lg.range) return { ok:true, free:true, lvl:null, need:"", text:"" };
  var ok = w.wet[lg.i] && w.depth[lg.i]>0, lvl=w.S[lg.i], r=lg.range, need = r[0]===r[1] ? ""+r[0] : r[0]+"–"+r[1];
  if (!ok) return { ok:false, lvl:null, need:need, text:"Ingresso scoperto: serve più acqua" };
  if (lvl<r[0]) return { ok:false, lvl:lvl, need:need, text:"Acqua troppo bassa" };
  if (lvl>r[1]) return { ok:false, lvl:lvl, need:need, text:"Camera allagata: troppa acqua" };
  return { ok:true, lvl:lvl, need:need, text:"Ingresso sommerso, camera asciutta" };
}
// Dentro la tana: i letti (Z) devono essere asciutti; i rami della dispensa (K) contano solo se stanno sott'acqua.
// Letti: asciutti. Con i cuccioli conta solo che ogni cucciolo sia su un letto asciutto.
function bedsDry(s){ for (var i=0;i<s.W*s.H;i++) if (s.bed[i] && !dryAt(s,i)) return false; return true; }
function kitsSafe(s){ var n=0; for (var i=0;i<s.W*s.H;i++) if (s.kit[i] && s.bed[i] && dryAt(s,i)) n+=s.kit[i]; return n; }
function storeCount(s){ var n=0; for (var i=0;i<s.W*s.H;i++) if (s.store[i] && s.wa[i]>=0.5) n+=s.item[i]; return n; }
function vegCount(s){ var n=0; for (var i=0;i<s.W*s.H;i++) if (s.pantry[i] && dryAt(s,i)) n+=s.veg[i]; return n; }
function kitWet(s){ for (var i=0;i<s.W*s.H;i++) if (s.kit[i] && s.wa[i]>=0.5) return true; return s.carry==="kit" && s.wa[hereIdx(s)]>=0.5; }
// La pioggia che entra dall'ingresso può arrivare ai letti? (se no, non serve aspettare la fine della piena)
function rainReachesBeds(s){
  if (s.src<0 || solidAt(s,s.src)) return false;
  var seen={}, q=[s.src]; seen[s.src]=1;
  while (q.length){ var c=q.pop(); if (s.bed[c]) return true; nbrs(s,c).forEach(function(n){ if (!seen[n] && !solidAt(s,n)){ seen[n]=1; q.push(n); } }); }
  return false;
}
function insideGoals(s){
  return { ent: !s.ent || s.ent.every(function(e,i){ return !e || s.wa[i]>=0.5; }), beds: s.kits ? kitsSafe(s)>=s.kits : bedsDry(s), store: !s.storeNeed || storeCount(s)>=s.storeNeed, veg: !s.vegNeed || vegCount(s)>=s.vegNeed, flood: s.flood<=0 || !rainReachesBeds(s) };
}
// ---------- Cuccioli e ospiti ----------
// Nuotano da soli verso la meta, una casella all'ora, solo nell'acqua. Non si avvicinano a un lupo sveglio
// se l'acqua non è profonda. In acqua bassa accanto a un lupo sveglio vengono presi.
function kidDanger(s,w,i){
  if (w.wet[i] && !frozenAt(s,i) && w.depth[i]>=1) return false;
  for (var k=0;k<s.wolves.length;k++){ var f=s.wolves[k]; if (f.rest===0 && dist(s,f.pos,i)<=1) return true; }
  return false;
}
function kidCanSwim(s,w,i,goal){ return i===goal || (w.wet[i] && !frozenAt(s,i) && !isBlocked(s,i)); }
function kidNext(s,w,kid){
  if (kid.done) return null;
  var N=s.W*s.H, d=new Int16Array(N).fill(-1), q=[kid.to]; d[kid.to]=0;
  for (var a=0;a<q.length;a++){ var c=q[a]; if (c!==kid.to && !kidCanSwim(s,w,c,kid.to)) continue;
    nbrs(s,c).forEach(function(n){ if (d[n]<0 && kidCanSwim(s,w,n,kid.to) && !kidDanger(s,w,n)){ d[n]=d[c]+1; q.push(n); } }); }
  var best=kid.pos, bd=d[kid.pos]<0?1e9:d[kid.pos];
  nbrs(s,kid.pos).forEach(function(n){ if (d[n]>=0 && d[n]<bd){ bd=d[n]; best=n; } });
  return best;
}
function kidsStep(s,w){
  (s.kids||[]).forEach(function(k){ if (k.done) return; var n=kidNext(s,w,k); if (n!=null) k.pos=n; if (k.pos===k.to) k.done=true; });
}
function kidCaught(s,w){
  return (s.kids||[]).some(function(k){ return !k.done && kidDanger(s,w,k.pos); });
}
function kidsHome(s){ return !s.kids || s.kids.every(function(k){ return k.done; }); }
function linkedWon(root){
  var sub=root.sub, wo=calcWaterOut(root);
  if (root.carry || sub.carry) return false;
  if (!kidsHome(root)) return false;
  for (var k=0;k<root.lodges.length;k++) if (!lodgeStatus(root,wo,root.lodges[k]).ok) return false;
  if (sub.lin<0) return false; // nella tana non sei ancora entrato
  var gl=insideGoals(sub); return gl.ent && gl.beds && gl.store && gl.veg;
}
function isWon(s,w){
  if (s.root) return linkedWon(s.root);
  if (s.sub) return linkedWon(s);
  if (s.need>0 && s.stock<s.need) return false;
  if (!kidsHome(s)) return false;
  if (s.inside){ var gl=insideGoals(s); if (!gl.ent || !gl.beds || !gl.store || !gl.veg || !gl.flood || s.carry) return false; }
  for (var k=0;k<s.lodges.length;k++) if (!lodgeStatus(s,w,s.lodges[k]).ok) return false;
  return true;
}

// ---------- Lupi ----------
// Il lupo cammina ovunque sulla terra asciutta e sul ghiaccio. Nell'acqua bassa (che scorre, profondità 0)
// entra solo per attraversarla o per prendere il castoro; nell'acqua profonda mai.
// Ogni ora fa un passo lungo la strada più breve verso il castoro; se il castoro è al sicuro
// (acqua profonda o sotto il ghiaccio) va sulla riva asciutta più vicina e lo aspetta lì.
// A parità di strada sceglie su, giù, sinistra, destra.
function wolfCell(f){ return f.pos; }
function shallowAt(s,w,i){ return !!w.wet[i] && !frozenAt(s,i) && w.depth[i]<=0; }
function wolfWalkable(s,w,i){ return !isBlocked(s,i) && (!w.wet[i] || frozenAt(s,i) || shallowAt(s,w,i)); }
function wolfWaits(s,w,i){ return !isBlocked(s,i) && (!w.wet[i] || frozenAt(s,i)); }
// Al sicuro dal lupo: in acqua profonda o sotto il ghiaccio. Nell'acqua bassa il lupo ti raggiunge.
function beaverSafe(s,w){ var b=hereIdx(s); if (s.under) return true; return !!w.wet[b] && !frozenAt(s,b) && w.depth[b]>=1; }
function wolfDistances(s,w){
  var N=s.W*s.H, d=new Int16Array(N).fill(-1), q=[], b=hereIdx(s);
  var goals = beaverSafe(s,w) ? nbrs(s,b).filter(function(n){ return wolfWaits(s,w,n); }) : [b];
  goals.forEach(function(g){ if (d[g]<0){ d[g]=0; q.push(g); } });
  for (var k=0;k<q.length;k++){ var c=q[k], ns=nbrs(s,c); for (var j=0;j<ns.length;j++){ var n=ns[j]; if (d[n]<0 && wolfWalkable(s,w,n)){ d[n]=d[c]+1; q.push(n); } } }
  return d;
}
// I lupi non si sovrappongono: un lupo non entra in una casella occupata da un altro lupo.
function wolfAt(s,i,except){ for (var k=0;k<s.wolves.length;k++){ var o=s.wolves[k]; if (o!==except && o.pos===i) return true; } return false; }
function wolfNext(s,w,f,dmap){
  if (f.rest>0) return null;
  var d=dmap||wolfDistances(s,w), cur=d[f.pos], best=f.pos, bd=cur<0?1e9:cur;
  var ns=nbrs(s,f.pos);
  for (var k=0;k<ns.length;k++){ var n=ns[k]; if (d[n]>=0 && d[n]<bd && wolfWalkable(s,w,n) && !wolfAt(s,n,f)){ bd=d[n]; best=n; } }
  return { pos:best };
}
function wolfStep(s,w,f,dmap){ if (f.rest>0){ f.rest--; return; } f.pos=wolfNext(s,w,f,dmap).pos; }
function caught(s,w){
  var b=hereIdx(s);
  if (!s.under) for (var q=0;q<s.wolves.length;q++) if (s.wolves[q].rest===0 && s.wolves[q].pos===b) return true; // sulla casella del lupo si viene presi sempre (non sotto il ghiaccio)
  if (beaverSafe(s,w)) return false;
  for (var k=0;k<s.wolves.length;k++){ var f=s.wolves[k]; if (f.rest===0 && dist(s,wolfCell(f),b)<=1) return true; }
  return false;
}
function dangerCells(s,w){
  var out=new Uint8Array(s.W*s.H);
  s.wolves.forEach(function(f){
    if (f.rest>0) return;
    var c=wolfCell(f); [c].concat(nbrs(s,c)).forEach(function(n){ if (!(w.wet[n] && !frozenAt(s,n) && w.depth[n]>=1)) out[n]=1; });
  });
  return out;
}

// ---------- Regole delle azioni ----------
function isBlocked(s,i){ var o=s.obj[i]; return o==="tree"||o==="plant"||o==="school"||o==="lodge"||o==="mud"||o==="rock"||o==="wall"||o==="earth"||(s.inside&&s.dam[i]>0); }
function canBuild(s,i){ return i>=0 && !s.winter && !isBlocked(s,i) && i!==s.src && s.dam[i]===0 && !s.item[i]; }
// Si scava terra libera (anche sott'acqua, per approfondire un canale), mai sul bordo della mappa né sotto il ghiaccio.
function canDig(s,w,i){
  if (!s.dig || i<0) return false;
  var x=i%s.W, y=(i/s.W)|0;
  if (SOLVER_DIG && !SOLVER_DIG[i]) return false;
  if (s.wolves.some(function(f){ return f.pos===i; })) return false;
  if (s.inside) return s.obj[i]==="earth" && !s.kit[i];
  return x>0 && y>0 && x<s.W-1 && y<s.H-1 && s.h[i]>0 && !frozenAt(s,i) && !s.obj[i] && !s.item[i] && !s.dam[i] && i!==s.src;
}
// Solo per il risolutore: se un livello ha "solverDig", la ricerca prova a scavare solo in quelle caselle.
var SOLVER_DIG = null;
// L'azione possibile guardando nella direzione `face`. Null se non c'è niente da fare.
function insideAction(s,w,f,h){
  if (s.linked && h===s.entIdx && (f<0 || (solidAt(s,f) && !s.dam[f]))) return { kind:"exit", cost:1, label:"Esci dalla tana", target:h };
  if (f>=0 && s.obj[f]==="tree") return { kind:"gnaw", cost:2, label:"Rosicchia l'albero", target:f };
  if (!s.carry && f>=0 && s.obj[f]==="plant") return { kind:"harvest", cost:1, label:"Raccogli le verdure", target:f };
  if (s.carry==="log" && f>=0 && !solidAt(s,f) && !s.kit[f] && !s.bed[f] && f!==s.src+0*0 && s.dam[f]===0 && !s.item[f] && !s.veg[f] && (f!==hereIdx(s))) return { kind:"build", cost:1, label:"Tappa la galleria", target:f };
  if (s.carry==="log" && f===s.src && s.dam[f]===0) return { kind:"build", cost:1, label:"Tappa l'ingresso", target:f };
  if (s.carry) return null;
  if (f>=0 && s.kit[f]) return { kind:"pickkit", cost:1, label:"Prendi il cucciolo", target:f };
  if (f>=0 && s.veg[f]) return { kind:"pickveg", cost:1, label:"Prendi le verdure", target:f };
  if (f>=0 && s.item[f]>0) return { kind:"pick", cost:1, label:"Raccogli il ramo", target:f };
  if (f>=0 && s.dam[f]>0) return { kind:"dismantle", cost:2, label:"Togli il tappo", target:f };
  if (canDig(s,w,f)) return { kind:"dig", cost:1, label:"Scava", target:f };
  if (s.kit[h]) return { kind:"pickkit", cost:1, label:"Prendi il cucciolo", target:h };
  if (s.veg[h]) return { kind:"pickveg", cost:1, label:"Prendi le verdure", target:h };
  if (s.item[h]>0) return { kind:"pick", cost:1, label:"Raccogli il ramo", target:h };
  return null;
}
function actionFor(s,w,face){
  var f=facingIdx(s,face), h=hereIdx(s);
  if (s.sub && f>=0 && s.obj[f]==="lodge" && inWater(s,w)) return { kind:"enter", cost:1, label:"Entra nella tana", target:f };
  if (s.inside) return insideAction(s,w,f,h);
  if (s.need>0 && (s.carry==="log"||s.carry==="veg") && f>=0 && s.obj[f]==="lodge" && inWater(s,w)) return { kind:"deliver", cost:1, label: s.carry==="veg" ? "Porta le verdure in tana" : "Porta il tronco in tana", target:f };
  if (s.under) return null;
  if (f>=0 && s.obj[f]==="tree") return { kind:"gnaw", cost:2, label:"Rosicchia l'albero", target:f };
  if (!s.carry && f>=0 && s.obj[f]==="plant") return { kind:"harvest", cost:1, label:"Raccogli le verdure", target:f };
  if (s.carry==="mud" && f>=0 && s.dam[f]===1) return { kind:"seal", cost:1, label:"Sigilla la diga", target:f };
  if (s.carry==="log" && canBuild(s,f)) return { kind:"build", cost:1, label:"Costruisci la diga", target:f };
  if (!s.carry && f>=0 && s.item[f]>0) return { kind:"pick", cost:1, label:"Raccogli il tronco", target:f };
  if (!s.carry && f>=0 && s.obj[f]==="mud") return { kind:"mud", cost:1, label:"Prendi il fango", target:f };
  if (!s.carry && f>=0 && s.dam[f]>0) return { kind:"dismantle", cost:2, label: s.dam[f]===2 ? "Togli il fango" : "Smonta la diga", target:f };
  if (!s.carry && canDig(s,w,f)) return { kind:"dig", cost:1, label:"Scava un canale", target:f };
  if (!s.carry && s.item[h]>0) return { kind:"pick", cost:1, label:"Raccogli il tronco", target:h };
  return null;
}
function hintFor(s,w){
  var f=facingIdx(s);
  if (s.need>0 && s.carry==="log") return s.under ? "Girati verso la tana per consegnare." : "Torna in acqua e girati verso la tana.";
  if (s.under) return "Sotto il ghiaccio puoi solo nuotare. Risali da un buco.";
  if (s.carry==="log" && f>=0 && s.dam[f]>0) return "Una diga di tronchi si alza solo col fango.";
  if (s.carry==="mud" && f>=0 && s.dam[f]===2) return "Questa diga è già sigillata.";
  if (s.carry==="mud") return "Girati verso una diga di tronchi.";
  if (s.carry==="log" && floats(s,w,hereIdx(s))) return "Posa il tronco: la corrente lo porterà a valle.";
  if (s.carry==="log") return "Girati verso una casella libera.";
  return s.dig ? "Girati verso un albero o verso terra da scavare." : "Girati verso albero, tronco, fango o diga.";
}
function moveFor(s,w,dir){
  var d=dirOffset(s.by,dir); if (!d) return { ok:false, msg:"" };
  var x=s.bx+d[0], y=s.by+d[1], t=idxAt(s,x,y);
  if (t<0) return { ok:false, msg:"Bordo della mappa." };
  if (isBlocked(s,t)){
    var o=s.obj[t];
    return { ok:false, msg: o==="tree" ? "C'è un albero: rosicchialo." : o==="lodge" ? "Nella tana si entra solo da sott'acqua." : o==="rock" ? "Un masso: non si passa." : o==="wall" ? "Parete della tana." : o==="earth" ? "Terra: scavala." : o==="plant" ? "Verdure: raccoglile con Azione." : "Banco di fango: prendine un po' con Azione." };
  }
  if (s.inside){
    if (!swimAt(s,t) && !restsOn(s,t)) return { ok:false, msg:"Lì non c'è niente su cui appoggiarsi." };
    if (s.carry==="kit" && swimAt(s,t)) return { ok:false, msg:"Il cucciolo non deve bagnarsi." };
  }
  var fromWater=inWater(s,w), toUnder=false, toWater=!!w.wet[t];
  if (frozenAt(s,t)){ toUnder=fromWater; toWater=toUnder; }
  else if (!w.wet[t] && s.under) return { ok:false, msg:"Sei sotto il ghiaccio: risali da un buco." };
  var lily = toWater && s.pond[t] && !frozenAt(s,t);
  var cost = lily ? 0 : (s.carry==="log" && !toWater) ? 2 : 1;
  var msg = lily ? "Laghetto: muoversi qui non costa ore." : toUnder ? "Nuoti sotto il ghiaccio." : s.carry==="log" ? (toWater ? "Il tronco galleggia: 1 ora." : "Trascinarlo all'asciutto: 2 ore.") : (frozenAt(s,t) ? "Cammini sul ghiaccio: il lupo può raggiungerti." : "");
  return { ok:true, cost:cost, x:x, y:y, t:t, under:toUnder, intoWater:toWater && !fromWater, msg:msg };
}
function dropFor(s,w){
  if (!s.carry) return { ok:false, msg:"Non stai trasportando niente." };
  if (s.inside && s.carry==="kit" && swimAt(s,hereIdx(s))) return { ok:false, msg:"Non posare il cucciolo in acqua." };
  if (!s.inside && s.carry==="veg") return { ok:false, msg:"Le verdure portale in tana." };
  if (s.under) return { ok:false, msg:"Sotto il ghiaccio non puoi posare niente." };
  return { ok:true, cost:0 };
}
function tailFor(s,w){
  if (!s.wolves.length) return { ok:false, msg:"" };
  if (s.under) return { ok:false, msg:"Sotto il ghiaccio la coda non fa rumore: vai in un buco." };
  if (!inWater(s,w)) return { ok:false, msg:"Per battere la coda devi essere in acqua." };
  return { ok:true, cost:1 };
}

// Applicano la mossa allo stato (che cambia). Le ore si scalano qui.
function applyAction(s,a,face){
  var msg=applyActionRaw(s,a,face);
  if (s.inside && a.kind!=="exit"){ if (a.kind==="build"||a.kind==="dismantle"||a.kind==="dig"||a.kind==="gnaw"||a.kind==="harvest") settleInside(s); gravityInside(s); }
  return msg;
}
function applyActionRaw(s,a,face){
  s.face=face||s.face; s.hours-=a.cost;
  if (a.kind==="enter"){ var sub=s.sub; s.view="in"; sub.hours=s.hours; sub.carry=s.carry; s.carry=null;
    sub.bx=sub.entIdx%sub.W; sub.by=(sub.entIdx/sub.W)|0; sub.face="ne"; linkSync(s); return "Sei entrato nella tana."; }
  if (a.kind==="exit"){ var root=s.root; root.view="out"; root.hours=s.hours; root.carry=s.carry; s.carry=null; return "Sei uscito dalla tana."; }
  if (s.inside) switch (a.kind){
    case "build": s.dam[a.target]=1; s.carry=null; return a.target===s.src ? "Ingresso tappato: la piena resta fuori." : "Galleria tappata.";
    case "dismantle": s.dam[a.target]=0; s.carry="log"; return "Tappo tolto: hai ripreso il ramo.";
    case "dig": s.obj[a.target]=null; return "Hai scavato.";
    case "pick": s.item[a.target]--; s.carry="log"; return "Hai il ramo tra i denti.";
    case "pickveg": s.veg[a.target]--; s.carry="veg"; return "Hai le verdure.";
    case "pickkit": s.kit[a.target]--; s.carry="kit"; return "Hai il cucciolo: portalo all'asciutto.";
    case "gnaw": s.obj[a.target]=null; s.item[a.target]++; return "Albero abbattuto: il ramo cade.";
    case "harvest": s.obj[a.target]=null; s.carry="veg"; return "Hai le verdure.";
  }
  switch (a.kind){
    case "gnaw": s.obj[a.target]="stump"; s.item[a.target]++; return "Albero abbattuto: il tronco è sul ceppo.";
    case "pick": s.item[a.target]--; s.carry="log"; return "Hai il tronco tra i denti.";
    case "build": s.dam[a.target]=1; s.carry=null; return "Diga costruita: +1.";
    case "mud": s.carry="mud"; return "Hai una palla di fango.";
    case "seal": s.dam[a.target]=2; s.carry=null; return "Diga sigillata: ora tiene +2.";
    case "dismantle":
      if (s.dam[a.target]===2){ s.dam[a.target]=1; return "Fango tolto: la diga scende a +1."; }
      s.dam[a.target]=0; s.carry="log"; return "Diga smontata: hai ripreso il tronco.";
    case "dig": s.h[a.target]--; return "Hai scavato: la quota scende a "+s.h[a.target]+".";
    case "harvest": s.obj[a.target]=null; s.carry="veg"; return "Hai le verdure: portale in tana.";
    case "deliver": s.carry=null; s.stock++; return "Tronco nella dispensa: "+s.stock+" di "+s.need+".";
  }
  return "";
}
function applyMove(s,m,dir){ s.face=dir; s.hours-=m.cost; s.bx=m.x; s.by=m.y; s.under=m.under; }
function applyTail(s){ s.hours-=1; s.wolves.forEach(function(f){ f.pos=f.den; f.rest=TAIL_REST; }); s.flags.slapped=true; }
function applyWait(s){ s.hours-=1; }
function applyDrop(s,w){
  var h=hereIdx(s), was=s.carry; s.carry=null;
  if (s.inside){
    if (was==="kit"){ s.kit[h]++; gravityInside(s); return "Cucciolo posato."; }
    if (was==="veg"){ s.veg[h]++; gravityInside(s); return "Verdure posate."; }
    if (was==="log"){ s.item[h]++; gravityInside(s); return "Ramo posato."; }
  }
  if (was!=="log") return "Il fango si sbriciola.";
  s.item[h]++;
  return w && floats(s,w,h) ? "Il tronco va con la corrente." : "Tronco posato.";
}

// ---------- Tronchi che scorrono ----------
// Un tronco in acqua che scorre (profondità 0, non gelata) va a valle di DRIFT_SPEED caselle all'ora.
// Si ferma in acqua ferma (stagni, laghetti), contro una diga o un altro tronco; se esce dalla mappa è perso.
var DRIFT_SPEED = 2;
var DRIFT_TRACE = null; // il gioco la usa per animare i tronchi: [da, a] oppure [da, -1] se perso
function floats(s,w,i){ return !!w.wet[i] && w.depth[i]<=0 && !frozenAt(s,i) && !s.dam[i]; }
function driftStep(s,w){
  var moved=false, done={};
  for (var i=0;i<s.item.length;i++){
    if (!s.item[i] || done[i] || !floats(s,w,i)) continue;
    var n=w.par[i];
    if (n<0){ s.item[i]--; s.flags.lost++; moved=true; if (DRIFT_TRACE) DRIFT_TRACE.push([i,-1]); continue; }
    if (s.dam[n] || s.item[n] || isBlocked(s,n)) continue;
    s.item[i]--; s.item[n]++; done[n]=1; moved=true;
    if (DRIFT_TRACE) DRIFT_TRACE.push([i,n]);
  }
  return moved;
}

// Dopo ogni mossa: ricalcola l'acqua, controlla vittoria e lupo, fa passare le ore.
function advance(s,cost){
  if (s.root) return advance(s.root,cost);
  if (s.sub){
    var cur = s.view==="in" ? s.sub : s, other = cur===s ? s.sub : s;
    other.hours=cur.hours;
    var r = cur===s ? advanceOut(s,cost) : advanceInside(cur,cost);
    other.hours=cur.hours; return r;
  }
  return advanceOut(s,cost);
}
function advanceOut(s,cost){
  if (s.inside) return advanceInside(s,cost);
  var w=calcWater(s);
  if (isWon(s,w)) return { w:w, end:"win" };
  if (caught(s,w)) return { w:w, end:"caught" };
  if (kidCaught(s,w)) return { w:w, end:"kid" };
  for (var k=0;k<cost;k++){
    for (var dk=0;dk<DRIFT_SPEED;dk++) driftStep(s,w);
    if (s.kids && s.kids.length){ kidsStep(s,w); if (isWon(s,w)) return { w:w, end:"win" }; }
    if (s.wolves.length){ var dm=wolfDistances(s,w); for (var j=0;j<s.wolves.length;j++) wolfStep(s,w,s.wolves[j],dm); }
    if (caught(s,w)) return { w:w, end:"caught" };
    if (kidCaught(s,w)) return { w:w, end:"kid" };
  }
  if (isWon(s,w)) return { w:w, end:"win" };
  if (s.hours<=0) return { w:w, end:"dawn" };
  return { w:w, end:null };
}

function advanceInside(s,cost){
  gravityInside(s);
  var w=calcWater(s);
  if (kitWet(s)) return { w:w, end:"wet" };
  if (isWon(s,w)) return { w:w, end:"win" };
  for (var k=0;k<cost;k++){
    floodHour(s); gravityInside(s); w=calcWater(s);
    if (kitWet(s)) return { w:w, end:"wet" };
  }
  if (isWon(s,w)) return { w:w, end:"win" };
  if (s.hours<=0) return { w:w, end:"dawn" };
  return { w:w, end:null };
}
// Applica un singolo simbolo di soluzione allo stato. Restituisce le ore spese, oppure -1 se non è possibile.
// Simboli: e ne nw w sw se = muovi · E NE NW W SW SE = azione guardando in quella direzione · c coda · z aspetta · q posa
var TOKEN_DIR = { e:"e", ne:"ne", nw:"nw", w:"w", sw:"sw", se:"se", E:"e", NE:"ne", NW:"nw", W:"w", SW:"sw", SE:"se" };
function applyToken(s,w,t){
  if (s.sub && s.view==="in") return applyToken(s.sub,w,t);
  if (t==="c"){ if (!tailFor(s,w).ok || s.hours<1) return -1; applyTail(s); return 1; }
  if (t==="z"){ if (s.hours<1) return -1; applyWait(s); return 1; }
  if (t==="q"){ if (!dropFor(s,w).ok) return -1; applyDrop(s,w); return 0; }
  var dir=TOKEN_DIR[t]; if (!dir) return -1;
  if (t===t.toLowerCase()){ var m=moveFor(s,w,dir); if (!m.ok || s.hours<m.cost) return -1; applyMove(s,m,dir); return m.cost; }
  var a=actionFor(s,w,dir); if (!a || s.hours<a.cost) return -1; applyAction(s,a,dir); return a.cost;
}
// Tutte le mosse possibili da uno stato, come simboli (le usa la ricerca dei suggerimenti).
function tokensFrom(s,w){
  if (s.sub && s.view==="in") return tokensFrom(s.sub,w);
  var out=[];
  DIR_NAMES.forEach(function(dir){ if (moveFor(s,w,dir).ok) out.push(dir); if (actionFor(s,w,dir)) out.push(dir.toUpperCase()); });
  if ((s.carry==="log" || (s.inside && s.carry)) && dropFor(s,w).ok) out.push("q");
  if (s.wolves.length){ if (tailFor(s,w).ok) out.push("c"); out.push("z"); }
  else if ((s.inside && s.flood>0) || (s.kids && s.kids.length && !kidsHome(s))) out.push("z");
  return out;
}

// Esegue una soluzione scritta come sequenza di simboli (vedi applyToken).
function replay(Lv, tokens){
  var s=newState(Lv), w=calcWater(s), end=null;
  var list = Array.isArray(tokens) ? tokens : tokens.trim().split(/\s+/);
  for (var k=0;k<list.length;k++){
    var cost=applyToken(s,w,list[k]);
    if (cost<0) return { ok:false, at:k, why:"mossa impossibile ("+list[k]+")" };
    var r=advance(s,cost); w=r.w; end=r.end;
    if (end && (end!=="win" || k<list.length-1)) return { ok:end==="win", at:k, why:end, used:Lv.hours-s.hours };
  }
  return { ok:end==="win", why:end||"incompleto", used:Lv.hours-s.hours };
}
