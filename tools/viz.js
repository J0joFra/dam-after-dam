#!/usr/bin/env node
/* Mostra un livello mossa per mossa in testo: utile per scrivere le soluzioni.
   Uso: node tools/viz.js 27 "U U L c ..."
   Simboli: B castoro (b sotto il ghiaccio), W lupo (w se dorme), T albero, L tana, ~ acqua che scorre, = acqua ferma, # ghiaccio, D/E diga, M fango, R masso, l tronco, . terra */
"use strict";
const fs=require("fs"), path=require("path"), vm=require("vm");
const ctx={console}; vm.createContext(ctx);
for (const f of ["js/levels.js","js/engine.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname,"..",f),"utf8"),ctx);
const E=ctx, n=+process.argv[2], toks=(process.argv[3]||"").trim().split(/\s+/).filter(Boolean), quiet=process.argv.includes("--fine");
const Lv=E.LEVELS[n-1]; let s=E.newState(Lv), w=E.calcWater(s);
function show(title){
  console.log(title+"  ore "+s.hours+(s.carry?"  porta:"+s.carry:"")+(s.need?"  scorte "+s.stock+"/"+s.need:"")+(s.inside?"  piena "+s.flood:"")+"  lupi "+s.wolves.map(f=>"("+(f.pos%s.W)+","+((f.pos/s.W)|0)+")"+(f.rest?"z"+f.rest:"")).join(" "));
  for (let y=0;y<s.H;y++){ let r="";
    for (let x=0;x<s.W;x++){ const i=y*s.W+x; let ch=".";
      if (s.inside){ ch = E.solidAt(s,i) ? (s.obj[i]==="earth"?"%":s.dam[i]?"D":"#") : s.wa[i]>=0.95 ? "~" : s.wa[i]>=0.05 ? "-" : "."; if (s.bed[i]&&ch===".") ch="z"; if (s.kit[i]) ch="k"; if (s.veg[i]) ch="v"; if (i===s.src && ch===".") ch="S"; }
      else if (w.wet[i]) ch = E.frozenAt(s,i) ? "#" : (w.depth[i]>0 ? "=" : "~");
      const o=s.obj[i]; if (o==="tree") ch="T"; else if (o==="lodge") ch="L"; else if (o==="mud") ch="M"; else if (o==="rock") ch="R";
      if (s.dam[i]) ch = s.dam[i]===2 ? "E" : "D"; if (s.item[i]) ch="l";
      s.wolves.forEach(f=>{ if (f.pos===i) ch = f.rest ? "w" : "W"; });
      if (x===s.bx && y===s.by) ch = s.under ? "b" : "B";
      r+=ch+" "; }
    console.log((y&1?"    ":"   ")+r+"   "+(Lv.h?Lv.h[y]:"")); }
}
if (!quiet) show("inizio");
for (let k=0;k<toks.length;k++){
  const c=E.applyToken(s,w,toks[k]);
  if (c<0){ show("✗ mossa "+(k+1)+" '"+toks[k]+"' impossibile"); process.exit(1); }
  const r=E.advance(s,c); w=r.w;
  if (!quiet || r.end || k===toks.length-1) show((k+1)+": "+toks[k]+(r.end?"  → "+r.end:""));
  if (r.end) process.exit(r.end==="win"?0:1);
}
