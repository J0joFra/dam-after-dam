#!/usr/bin/env node
/* Controlla i livelli di Diga dopo Diga.
   Per ogni livello: rigioca la soluzione scritta in js/levels.js e cerca la soluzione più breve
   (Dijkstra sulle ore). Segnala livelli irrisolvibili, ore insufficienti e soglie da 3 stelle sbagliate.

   Uso:  node tools/solve.js            tutti i livelli
         node tools/solve.js 12 15      solo alcuni (numero del livello, da 1)
         node tools/solve.js --path 7   stampa anche la soluzione ottima trovata */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

const root = path.join(__dirname, "..");
const ctx = { console };
vm.createContext(ctx);
for (const f of ["js/levels.js", "js/engine.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
const E = ctx;
E.WATER_CACHE = new Map();

const args = process.argv.slice(2);
const showPath = args.includes("--path");
// --prefix "U U L ..." : la ricerca parte dopo queste mosse (utile nei livelli troppo grandi); la soluzione stampata le include
const pi = args.indexOf("--prefix"), PREFIX = pi>=0 ? args[pi+1].trim().split(/\s+/) : null;
const only = args.filter((a,i) => /^\d+$/.test(a) && args[i-1]!=="--prefix").map(Number);
const CAP = 600000; // stati ricordati al massimo: oltre, il livello si controlla solo con la soluzione scritta

class Heap {
  constructor(){ this.a = []; }
  push(x){ const a=this.a; a.push(x); let i=a.length-1; while (i>0){ const p=(i-1)>>1; if (a[p][0]<=x[0]) break; a[i]=a[p]; i=p; } a[i]=x; }
  pop(){
    const a=this.a, top=a[0], last=a.pop();
    if (a.length){
      let i=0; const n=a.length;
      for (;;){
        const l=2*i+1, r=l+1; let m=-1, mv=last[0];
        if (l<n && a[l][0]<mv){ m=l; mv=a[l][0]; }
        if (r<n && a[r][0]<mv) m=r;
        if (m<0) break;
        a[i]=a[m]; i=m;
      }
      a[i]=last;
    }
    return top;
  }
  get size(){ return this.a.length; }
}

function solve(Lv){
  E.WATER_CACHE.clear();
  E.SOLVER_DIG = null;
  if (Lv.solverDig){ const W=Lv.o[0].length, m=new Uint8Array(W*Lv.o.length); Lv.solverDig.forEach(([x,y])=>{ m[y*W+x]=1; }); E.SOLVER_DIG=m; }
  const big = Object.assign({}, Lv, { hours: 999 });
  const s0 = E.newState(big); let w0 = E.calcWater(s0);
  if (PREFIX){ for (const t of PREFIX){ const c=E.applyToken(s0,w0,t); if (c<0) return { cost:null, expanded:0, prefixFail:t }; const r=E.advance(s0,c); w0=r.w; if (r.end) return { cost:null, expanded:0, prefixFail:t+" ("+r.end+")" }; } }
  const pre = PREFIX ? 999 - s0.hours : 0;
  const best = new Map(), parent = new Map(), heap = new Heap();
  const k0 = E.stateKey(s0); best.set(k0, 0); heap.push([0, s0, w0, k0]);
  let expanded = 0;
  while (heap.size){
    let [g, s, w, key] = heap.pop();
    if (key === "WIN"){ // ricostruisci il percorso
      const toks = []; let k = s;
      while (parent.has(k)){ const p = parent.get(k); toks.push(p.t); k = p.k; }
      return { cost: g + pre, path: (PREFIX||[]).concat(toks.reverse()), expanded };
    }
    if (g > best.get(key)) continue;
    if (++expanded > CAP || best.size > CAP*2) return { cost: null, expanded, capped: true };
    if (E.WATER_CACHE.size > 50000) E.WATER_CACHE.clear();
    const tryNext = (s2, cost, tok) => {
      s2 = s2.root || s2; // livelli collegati: si ragiona sempre sulla coppia fuori/dentro
      const r = E.advance(s2, cost);
      if (r.end === "caught" || r.end === "dawn" || r.end === "wet" || r.end === "kid") return;
      const ng = g + cost;
      if (r.end === "win"){
        const wk = "WIN#" + key + "#" + tok;
        if (!parent.has(wk)){ parent.set(wk, { k:key, t:tok }); heap.push([ng, wk, null, "WIN"]); }
        return;
      }
      const k2 = E.stateKey(s2);
      if (best.has(k2) && best.get(k2) <= ng) return;
      best.set(k2, ng); parent.set(k2, { k:key, t:tok }); heap.push([ng, s2, r.w, k2]);
    };
    const P = s; { const c0 = s.sub && s.view==="in" ? s.sub : s; s = c0; }
    for (const dir of E.DIR_NAMES){
      const m = E.moveFor(s, w, dir);
      if (m.ok){ const s2 = E.cloneState(s); E.applyMove(s2, m, dir); tryNext(s2, m.cost, dir); }
      let a = E.actionFor(s, w, dir);
      // con "solverDig" il risolutore non scava altrove: ma se nel gioco quell'azione sarebbe uno scavo, il simbolo vuol dire altro
      if (a && E.SOLVER_DIG && a.kind!=="dig"){ const keep=E.SOLVER_DIG; E.SOLVER_DIG=null; const real=E.actionFor(s, w, dir); E.SOLVER_DIG=keep; if (real && real.kind!==a.kind) a=null; }
      if (a){ const s2 = E.cloneState(s); E.applyAction(s2, a, dir); tryNext(s2, a.cost, dir.toUpperCase()); }
    }
    if (E.dropFor(s, w).ok && (s.carry==="log" || (s.inside && s.carry))){ const s2 = E.cloneState(s); E.applyDrop(s2, w); tryNext(s2, 0, "q"); }
    if (!s.wolves.length && ((s.inside && s.flood>0) || (s.kids && s.kids.length && !E.kidsHome(s)))){ const s3 = E.cloneState(s); E.applyWait(s3); tryNext(s3, 1, "z"); }
    if (s.wolves.length){
      if (E.tailFor(s, w).ok){ const s2 = E.cloneState(s); E.applyTail(s2); tryNext(s2, 1, "c"); }
      const s3 = E.cloneState(s); E.applyWait(s3); tryNext(s3, 1, "z");
    }
  }
  return { cost: null, expanded };
}

let problems = 0;
E.LEVELS.forEach((Lv, n) => {
  if (only.length && !only.includes(n+1)) return;
  const label = String(n+1).padStart(2) + " " + Lv.name.padEnd(24);
  const rp = Lv.solution ? E.replay(Lv, Lv.solution) : { ok:false, why:"nessuna soluzione scritta" };
  const t0 = Date.now();
  const sv = solve(Lv); E.SOLVER_DIG = null;
  const ms = Date.now() - t0;
  const opt = sv.cost ?? rp.used;
  const notes = [];
  if (!rp.ok) notes.push("soluzione scritta NON funziona (" + rp.why + (rp.at!=null ? " al passo " + (rp.at+1) : "") + ")");
  if (sv.prefixFail) notes.push("il prefisso non funziona alla mossa " + sv.prefixFail);
  if (sv.capped) notes.push("ricerca interrotta dopo " + CAP + " stati");
  else if (sv.cost === null) notes.push("IRRISOLVIBILE");
  if (opt != null && Lv.par !== opt) notes.push("3 stelle: " + Lv.par + " → dovrebbe essere " + opt);
  if (opt != null && Lv.hours < opt) notes.push("ore insufficienti (" + Lv.hours + " < " + opt + ")");
  if (opt != null && Lv.hours > opt + Math.max(4, Math.ceil(opt*0.35))) notes.push("ore molto abbondanti (" + Lv.hours + ")");
  if (notes.length) problems++;
  console.log(label, "ottimo", String(sv.cost ?? "?").padStart(3), "· scritta", String(rp.ok ? rp.used : "✗").padStart(3),
    "· ore", String(Lv.hours).padStart(3), "· par", String(Lv.par).padStart(3), "·", (ms/1000).toFixed(1)+"s", sv.expanded, "stati",
    notes.length ? "\n     ⚠ " + notes.join("\n     ⚠ ") : "");
  if (showPath && sv.path) console.log("     " + sv.path.join(" "));
});
process.exit(problems ? 1 : 0);
