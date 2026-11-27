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
function newState(Lv){
  var H = Lv.h.length, W = Lv.h[0].length, N = W*H;
  var s = {
    W:W, H:H, h:new Array(N), h0:null, dam:new Array(N).fill(0), obj:new Array(N).fill(null), item:new Array(N).fill(0),
    lodges:[], src:-1, bx:0, by:0, face:LEGACY_FACE[Lv.face]||Lv.face||"e", carry:null, hours:Lv.hours||0,
    wolves:[], flags:{ slapped:false, lost:0 }, winter:!!Lv.winter, dig:!!Lv.dig, hole:new Uint8Array(N), pond:new Uint8Array(N), frozen:null,
    under:false, stock:0, need:Lv.stock||0,
    inside:!!Lv.inside, wa:null, bed:null, store:null, storeNeed:Lv.store||0, entry:Lv.entry==null?-1:Lv.entry
  };
  if (s.inside){ s.wa=new Float64Array(N); s.bed=new Uint8Array(N); s.store=new Uint8Array(N); s.dig=true; }
  var li = 0;
  for (var y=0;y<H;y++) for (var x=0;x<W;x++){
    var i=y*W+x, ch=Lv.o[y][x];
    s.h[i] = +Lv.h[y][x];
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
    else if (ch==="#") s.obj[i]="wall";
    else if (ch==="Z") s.bed[i]=1;
    else if (ch==="K") s.store[i]=1;
  }
  // dentro la tana: livello iniziale dell'acqua di ogni casella (cifra = superficie, "." = asciutto)
  if (s.inside){
    if (Lv.water) for (y=0;y<H;y++) for (x=0;x<W;x++){ var cw=Lv.water[y][x]; if (cw>="0" && cw<="9"){ i=y*W+x; s.wa[i]=Math.max(0, +cw - floorAt(s,i)); } }
    settleInside(s);
  }
  s.h0 = s.h.slice();
  // lupi: { den:[x,y], at:[x,y] } (tana e posizione iniziale)
  (Lv.wolves||[]).forEach(function(wf){
    var den=wf.den || wf.path[0], at=wf.at || (wf.path ? wf.path[wf.start||0] : den);
    s.wolves.push({ den:den[1]*W+den[0], pos:at[1]*W+at[0], rest:0 });
  });
  return s;
}
function cloneState(s){
  var c = Object.assign({}, s);
  c.h=s.h.slice(); c.dam=s.dam.slice(); c.obj=s.obj.slice(); c.item=s.item.slice(); if (s.wa) c.wa=s.wa.slice();
  c.wolves=s.wolves.map(function(f){ return { den:f.den, pos:f.pos, rest:f.rest }; });
  c.flags=Object.assign({}, s.flags);
  return c;
}
function stateKey(s){
  var trees=""; for (var i=0;i<s.obj.length;i++) trees += s.obj[i]==="tree" ? "1" : "0";
  var items=""; for (i=0;i<s.item.length;i++) items += s.item[i];
  return [s.bx, s.by, s.carry||"-", s.under?1:0, s.stock, s.dam.join(""), trees, items, s.dig ? s.h.join("") : "",
    s.wolves.map(function(f){ return f.pos+","+f.rest; }).join(";"), s.wa ? waterKey(s) : ""].join("|");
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
// ---------- Acqua dentro la tana: vasi comunicanti ----------
// Qui l'acqua non arriva da una sorgente: ogni casella ne contiene una quantità (s.wa) e il volume si conserva.
// Acqua collegata sta allo stesso livello; supera una soglia solo se la sua superficie è più alta.
// L'ingresso (s.src) è collegato allo stagno fuori, che sta fermo al livello s.entry: l'acqua in più esce da lì.
var EPSW = 1e-6;
function floorAt(s,i){ return s.obj[i]==="wall" ? 99 : s.h[i]+s.dam[i]; }
function surfAt(s,i){ return floorAt(s,i)+s.wa[i]; }
function waterKey(s){ var k=""; for (var i=0;i<s.wa.length;i++) if (s.wa[i]>EPSW) k+=i+":"+Math.round(s.wa[i]*1000)+","; return k; }
// Ricalcola dove sta l'acqua dopo un cambiamento del terreno (scavo, tappo, diga smontata).
function settleInside(s){
  var N=s.W*s.H, wa=s.wa, i, k, bodies=[];
  // 1) quanta acqua c'è in ogni casella (resta dove si trova, poi si riassesta)
  for (i=0;i<N;i++) if (wa[i]>EPSW) bodies.push({ V:wa[i], seed:i });
  for (i=0;i<N;i++) wa[i]=0;
  // 2) lo stagno fuori riempie tutto ciò che è collegato all'ingresso sotto il suo livello
  var inf=new Uint8Array(N);
  if (s.src>=0 && s.entry>=0){
    var q=[s.src]; inf[s.src]=1;
    while (q.length){ var c2=q.pop(); wa[c2]=Math.max(0,s.entry-floorAt(s,c2));
      var n2=nbrs(s,c2); for (k=0;k<n2.length;k++){ var m=n2[k]; if (!inf[m] && floorAt(s,m)<s.entry){ inf[m]=1; q.push(m); } } }
  }
  // 3) versa di nuovo l'acqua di ogni casella, dalle più basse
  bodies.sort(function(a,b){ return floorAt(s,a.seed)-floorAt(s,b.seed); });
  bodies.forEach(function(b){ pourInside(s,b.seed,b.V,inf); });
  for (i=0;i<N;i++) if (wa[i]<1e-9) wa[i]=0;
}
function pourInside(s,seed,V,inf){
  var wa=s.wa, guard=0;
  while (V>EPSW && guard++<500){
    // la superficie d'acqua (o il pavimento asciutto) allo stesso livello del punto di partenza
    var L=surfAt(s,seed), reg=[seed], inR={}, k, j, absorbed=false; inR[seed]=1;
    for (k=0;k<reg.length;k++){ var ns=nbrs(s,reg[k]); for (j=0;j<ns.length;j++){ var n=ns[j];
      if (!inR[n] && s.obj[n]!=="wall" && Math.abs(surfAt(s,n)-L)<EPSW){ inR[n]=1; reg.push(n); } } }
    for (k=0;k<reg.length;k++) if (inf[reg[k]]) absorbed=true;
    if (absorbed) return; // esce dall'ingresso verso lo stagno
    var best=-1, bs=1e9;
    for (k=0;k<reg.length;k++){ var nb=nbrs(s,reg[k]); for (j=0;j<nb.length;j++){ var m=nb[j]; if (inR[m] || s.obj[m]==="wall") continue; var sm=surfAt(s,m); if (sm<bs){ bs=sm; best=m; } } }
    if (best<0){ for (k=0;k<reg.length;k++) wa[reg[k]]+=V/reg.length; return; }
    if (bs<L-EPSW){ seed=best; continue; }             // trabocca verso una casella più bassa
    var need=(bs-L)*reg.length;
    if (V<=need+EPSW){ for (k=0;k<reg.length;k++) wa[reg[k]]+=V/reg.length; return; }
    for (k=0;k<reg.length;k++) wa[reg[k]]+=bs-L;       // sale fino alla soglia più bassa, poi continua
    V-=need;
  }
}
function insideWater(s){
  var N=s.W*s.H, S=new Array(N), par=new Int32Array(N).fill(-1), wet=new Uint8Array(N), depth=new Array(N);
  for (var i=0;i<N;i++){ depth[i]=s.wa[i]; wet[i]=s.wa[i]>0.001?1:0; S[i]=floorAt(s,i)+s.wa[i]; }
  return { S:S, par:par, wet:wet, depth:depth };
}
// In inverno ogni casella d'acqua è gelata, tranne i buchi.
var WATER_CACHE = null; // il risolutore la imposta a una Map per non ricalcolare l'acqua
function calcWater(s){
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
function bedsDry(s,w){ for (var i=0;i<s.W*s.H;i++) if (s.bed[i] && w.wet[i]) return false; return true; }
function storeCount(s,w){ var n=0; for (var i=0;i<s.W*s.H;i++) if (s.store[i] && w.wet[i]) n+=s.item[i]; return n; }
function isWon(s,w){
  if (s.need>0 && s.stock<s.need) return false;
  if (s.inside){ if (!bedsDry(s,w)) return false; if (s.storeNeed>0 && storeCount(s,w)<s.storeNeed) return false; }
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
  if (beaverSafe(s,w)) return false;
  var b=hereIdx(s);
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
function isBlocked(s,i){ var o=s.obj[i]; return o==="tree"||o==="lodge"||o==="mud"||o==="rock"||o==="wall"; }
function canBuild(s,i){ return i>=0 && !s.winter && !isBlocked(s,i) && i!==s.src && s.dam[i]===0 && !s.item[i]; }
// Si scava terra libera (anche sott'acqua, per approfondire un canale), mai sul bordo della mappa né sotto il ghiaccio.
function canDig(s,w,i){
  if (!s.dig || i<0) return false;
  var x=i%s.W, y=(i/s.W)|0;
  if (SOLVER_DIG && !SOLVER_DIG[i]) return false;
  if (s.wolves.some(function(f){ return f.pos===i; })) return false;
  if (s.inside && s.bed[i]) return false;
  return x>0 && y>0 && x<s.W-1 && y<s.H-1 && s.h[i]>0 && !frozenAt(s,i) && !s.obj[i] && !s.item[i] && !s.dam[i] && i!==s.src;
}
// Solo per il risolutore: se un livello ha "solverDig", la ricerca prova a scavare solo in quelle caselle.
var SOLVER_DIG = null;
// L'azione possibile guardando nella direzione `face`. Null se non c'è niente da fare.
function actionFor(s,w,face){
  var f=facingIdx(s,face), h=hereIdx(s);
  if (s.need>0 && s.carry==="log" && f>=0 && s.obj[f]==="lodge" && inWater(s,w)) return { kind:"deliver", cost:1, label:"Porta il tronco in tana", target:f };
  if (s.under) return null;
  if (f>=0 && s.obj[f]==="tree") return { kind:"gnaw", cost:2, label:"Rosicchia l'albero", target:f };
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
    return { ok:false, msg: o==="tree" ? "C'è un albero: rosicchialo." : o==="lodge" ? "Nella tana si entra solo da sott'acqua." : o==="rock" ? "Un masso: non si passa." : o==="wall" ? "Parete della tana." : "Banco di fango: prendine un po' con Azione." };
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
  if (s.inside && (a.kind==="build"||a.kind==="seal"||a.kind==="dismantle"||a.kind==="dig")) settleInside(s);
  return msg;
}
function applyActionRaw(s,a,face){
  s.face=face||s.face; s.hours-=a.cost;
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
    case "deliver": s.carry=null; s.stock++; return "Tronco nella dispensa: "+s.stock+" di "+s.need+".";
  }
  return "";
}
function applyMove(s,m,dir){ s.face=dir; s.hours-=m.cost; s.bx=m.x; s.by=m.y; s.under=m.under; }
function applyTail(s){ s.hours-=1; s.wolves.forEach(function(f){ f.pos=f.den; f.rest=TAIL_REST; }); s.flags.slapped=true; }
function applyWait(s){ s.hours-=1; }
function applyDrop(s,w){
  var h=hereIdx(s), was=s.carry; s.carry=null;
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
  var w=calcWater(s);
  if (isWon(s,w)) return { w:w, end:"win" };
  if (caught(s,w)) return { w:w, end:"caught" };
  for (var k=0;k<cost;k++){
    for (var dk=0;dk<DRIFT_SPEED;dk++) driftStep(s,w);
    if (s.wolves.length){ var dm=wolfDistances(s,w); for (var j=0;j<s.wolves.length;j++) wolfStep(s,w,s.wolves[j],dm); }
    if (caught(s,w)) return { w:w, end:"caught" };
  }
  if (s.hours<=0) return { w:w, end:"dawn" };
  return { w:w, end:null };
}

// Applica un singolo simbolo di soluzione allo stato. Restituisce le ore spese, oppure -1 se non è possibile.
// Simboli: e ne nw w sw se = muovi · E NE NW W SW SE = azione guardando in quella direzione · c coda · z aspetta · q posa
var TOKEN_DIR = { e:"e", ne:"ne", nw:"nw", w:"w", sw:"sw", se:"se", E:"e", NE:"ne", NW:"nw", W:"w", SW:"sw", SE:"se" };
function applyToken(s,w,t){
  if (t==="c"){ if (!tailFor(s,w).ok || s.hours<1) return -1; applyTail(s); return 1; }
  if (t==="z"){ if (s.hours<1) return -1; applyWait(s); return 1; }
  if (t==="q"){ if (!dropFor(s,w).ok) return -1; applyDrop(s,w); return 0; }
  var dir=TOKEN_DIR[t]; if (!dir) return -1;
  if (t===t.toLowerCase()){ var m=moveFor(s,w,dir); if (!m.ok || s.hours<m.cost) return -1; applyMove(s,m,dir); return m.cost; }
  var a=actionFor(s,w,dir); if (!a || s.hours<a.cost) return -1; applyAction(s,a,dir); return a.cost;
}
// Tutte le mosse possibili da uno stato, come simboli (le usa la ricerca dei suggerimenti).
function tokensFrom(s,w){
  var out=[];
  DIR_NAMES.forEach(function(dir){ if (moveFor(s,w,dir).ok) out.push(dir); if (actionFor(s,w,dir)) out.push(dir.toUpperCase()); });
  if (s.carry==="log" && dropFor(s,w).ok) out.push("q");
  if (s.wolves.length){ if (tailFor(s,w).ok) out.push("c"); out.push("z"); }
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
