/* Diga dopo Diga — animazioni delle schede tutorial (vista di lato). */
"use strict";
var introReduce = typeof matchMedia!=="undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
var clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var ramp=(p,a,b)=>clamp((p-a)/(b-a),0,1);
function label(g,text,x,y,ok){
  g.font="700 12px system-ui, sans-serif"; const w=g.measureText(text).width+14;
  g.fillStyle=ok===true?"#2b8a4a":ok===false?"#b8372a":"#33402f"; g.beginPath(); g.roundRect(x,y,w,20,10); g.fill();
  g.fillStyle="#fff"; g.textBaseline="middle"; g.textAlign="left"; g.fillText(text,x+7,y+10.5);
}
function sideLodge(g,cx,base,wl){
  g.fillStyle="#6b4a2b"; g.beginPath(); g.moveTo(cx-55,base); g.quadraticCurveTo(cx,base-120,cx+55,base); g.fill();
  g.strokeStyle="#8b6238"; g.lineWidth=2;
  for (let k=0;k<7;k++){ g.beginPath(); g.moveTo(cx-40+k*12,base-4); g.lineTo(cx-30+k*10,base-44-((k*37)%14)); g.stroke(); }
  const chY=base-38;
  g.fillStyle="#2e1f13"; g.beginPath(); g.ellipse(cx-6,chY,22,11,0,0,7); g.fill();
  g.strokeStyle="#2e1f13"; g.lineWidth=9; g.lineCap="round"; g.beginPath(); g.moveTo(cx+8,chY+4); g.lineTo(cx+40,base-6); g.stroke();
  if (wl<chY+11){ g.save(); g.beginPath(); g.ellipse(cx-6,chY,22,11,0,0,7); g.clip(); g.fillStyle="#3a8cc0"; g.fillRect(cx-30,wl,50,40); g.restore(); }
  return { chY, entY:base-8 };
}
function sideDam(g,x,base,h,mud){
  if (h<=0) return;
  if (mud){ g.fillStyle="#4a3524"; g.beginPath(); g.moveTo(x-16,base); g.lineTo(x-8,base-h); g.lineTo(x+8,base-h); g.lineTo(x+16,base); g.fill(); }
  g.fillStyle="#7a5230";
  for (let y=base-8; y>base-Math.min(h,mud?h-14:h)-1; y-=9){ g.beginPath(); g.roundRect(x-14,y,28,8,4); g.fill(); g.fillStyle=g.fillStyle==="#7a5230"?"#8a5d33":"#7a5230"; }
}
function sideBeaver(g,x,y,s,dir,carry){
  g.save(); g.translate(x,y); g.scale(dir,1);
  // coda piatta con le squame
  g.fillStyle="#2e2016"; g.beginPath(); g.ellipse(-s*1.3,s*0.28,s*0.68,s*0.2,0.18,0,7); g.fill();
  g.strokeStyle="rgba(120,95,70,0.5)"; g.lineWidth=Math.max(0.6,s*0.05);
  for (let k=0;k<4;k++){ g.beginPath(); g.moveTo(-s*1.75+k*s*0.28,s*0.16+k*s*0.03); g.lineTo(-s*1.65+k*s*0.28,s*0.42); g.stroke(); }
  g.fillStyle="#5e3a1f"; g.beginPath(); g.ellipse(-s*0.55,s*0.5,s*0.28,s*0.16,0,0,7); g.fill(); // zampa dietro
  const bg=g.createRadialGradient(-s*0.2,-s*0.3,s*0.1,0,0,s*1.05); bg.addColorStop(0,"#a36a3c"); bg.addColorStop(1,"#6f4224");
  g.fillStyle=bg; g.beginPath(); g.ellipse(0,0,s,s*0.62,0,0,7); g.fill();
  g.strokeStyle="rgba(40,20,5,0.45)"; g.lineWidth=Math.max(0.8,s*0.06); g.stroke();
  g.fillStyle="#5e3a1f"; g.beginPath(); g.ellipse(s*0.6,s*0.52,s*0.18,s*0.12,0,0,7); g.fill(); // zampa davanti
  g.fillStyle="#7a4a28"; g.beginPath(); g.arc(s*0.85,-s*0.25,s*0.45,0,7); g.fill();
  g.fillStyle="#5e3a1f"; g.beginPath(); g.arc(s*0.62,-s*0.62,s*0.14,0,7); g.fill(); // orecchio
  g.fillStyle="#9a6438"; g.beginPath(); g.ellipse(s*1.15,-s*0.15,s*0.2,s*0.17,0,0,7); g.fill(); // muso
  g.fillStyle="#f6f0e0"; g.fillRect(s*1.17,-s*0.03,s*0.1,s*0.2); g.fillStyle="#f08a1e"; g.fillRect(s*1.17,-s*0.03,s*0.1,s*0.06); // incisivi
  g.fillStyle="#1d130b"; g.beginPath(); g.arc(s*1.3,-s*0.24,s*0.07,0,7); g.fill(); // naso
  g.fillStyle="#111"; g.beginPath(); g.arc(s*0.95,-s*0.4,s*0.08,0,7); g.fill();
  g.fillStyle="#fff"; g.beginPath(); g.arc(s*0.97,-s*0.43,s*0.025,0,7); g.fill();
  g.strokeStyle="rgba(255,255,255,0.6)"; g.lineWidth=Math.max(0.5,s*0.025);
  g.beginPath(); g.moveTo(s*1.2,-s*0.12); g.lineTo(s*1.55,-s*0.2); g.moveTo(s*1.2,-s*0.06); g.lineTo(s*1.55,-s*0.02); g.stroke();
  if (carry){ g.fillStyle="#7d4f27"; g.beginPath(); g.roundRect(s*0.6,-s*0.75,s*1.6,s*0.32,s*0.15); g.fill(); g.fillStyle="#d0a66e"; g.beginPath(); g.ellipse(s*2.18,-s*0.59,s*0.08,s*0.15,0,0,7); g.fill(); }
  g.restore();
}
function sideWolf(g,x,y,s,dir,t){
  g.save(); g.translate(x,y); g.scale(dir,1);
  const step=Math.sin(t/90)*s*0.25;
  g.strokeStyle="#5d6168"; g.lineWidth=s*0.18; g.lineCap="round";
  [[-0.7,step],[-0.45,-step],[0.55,-step],[0.8,step]].forEach(([lx,o])=>{ g.beginPath(); g.moveTo(lx*s,s*0.2); g.lineTo(lx*s+o,s*0.95); g.stroke(); });
  g.fillStyle="#666a71"; g.beginPath(); g.ellipse(-s*1.3,-s*0.1,s*0.55,s*0.18,-0.4,0,7); g.fill();
  g.fillStyle="#7d8188"; g.beginPath(); g.ellipse(0,0,s*1.05,s*0.45,0,0,7); g.fill();
  g.fillStyle="#8c9097"; g.beginPath(); g.arc(s*1.05,-s*0.4,s*0.4,0,7); g.fill();
  g.beginPath(); g.moveTo(s*1.3,-s*0.55); g.lineTo(s*1.85,-s*0.3); g.lineTo(s*1.3,-s*0.18); g.fill();
  g.fillStyle="#5d6168"; g.beginPath(); g.moveTo(s*0.85,-s*0.7); g.lineTo(s*0.95,-s*1.1); g.lineTo(s*1.15,-s*0.72); g.fill();
  g.fillStyle="#ffd84a"; g.beginPath(); g.arc(s*1.2,-s*0.5,s*0.07,0,7); g.fill();
  g.restore();
}
function drawIntro(g,kind,ms){
  const W=320, H=160; g.clearRect(0,0,W,H);
  const sky=g.createLinearGradient(0,0,0,H); sky.addColorStop(0,"#1f3350"); sky.addColorStop(1,"#3c5a6b"); g.fillStyle=sky; g.fillRect(0,0,W,H);
  g.fillStyle="#f3eccb"; g.beginPath(); g.arc(286,22,9,0,7); g.fill();
  const base=146;
  if (kind==="vessels" || kind==="plug" || kind==="store" || kind==="kits" || kind==="nest" || kind==="drain" || kind==="veg" || kind==="both"){ drawInside(g,kind,ms,W,H); return; }
  if (kind==="school"){
    const p=(ms%7000)/7000, deep=ramp(p,0.2,0.32), kx=40+ramp(p,0.35,0.9)*210;
    g.fillStyle="#6d8b3d"; g.fillRect(0,96,W,H-96);
    g.fillStyle=deep>0.5?"#2f7fb5":"#78bcd9"; g.fillRect(0,108-deep*10,W,30+deep*10);
    g.fillStyle="#5e3f22"; g.beginPath(); g.arc(280,100,16,Math.PI,0); g.fill(); g.strokeStyle="#e9e2cc"; g.lineWidth=2; g.beginPath(); g.moveTo(280,98); g.lineTo(280,62); g.stroke(); g.fillStyle="#f08a33"; g.beginPath(); g.moveTo(280,62); g.lineTo(298,68); g.lineTo(280,74); g.fill();
    sideWolf(g,150,86,12,-1,ms);
    if (deep>0.5){ sideBeaver(g,kx,118,6,1,false); sideBeaver(g,kx-22,120,6,1,false); }
    else { sideBeaver(g,60,118,6,1,false); sideBeaver(g,38,120,6,1,false); g.fillStyle="#fff"; g.fillRect(56,104,3,3); g.fillRect(62,104,3,3); g.fillRect(68,104,3,3); }
    sideDam(g,306,140,deep*30,false);
    label(g, deep>0.5 ? "Acqua profonda: i cuccioli passano" : "Acqua bassa vicino al lupo: aspettano", 8, 8, deep>0.5 ? true : false);
    label(g, "Diga o colpo di coda: aiutali ad arrivare", 8, 32);
    return;
  }
  if (kind==="dam" || kind==="mud" || kind==="level"){
    const p=(ms%6000)/6000, damX=232;
    let damH, wl, mud=false, step=0, lodgeBase=base;
    if (kind==="dam"){ damH=ramp(p,0.15,0.35)*42; wl=base-6-ramp(p,0.35,0.6)*30; }
    else if (kind==="mud"){ lodgeBase=base-26; damH=26+ramp(p,0.35,0.5)*26; mud=p>0.35; wl=base-28-ramp(p,0.5,0.7)*26; step=26; }
    else { damH=70-ramp(p,0.3,0.5)*28; mud=true; wl=base-74+ramp(p,0.5,0.7)*36; }
    g.fillStyle="#3a8cc0"; g.fillRect(0,wl,damX,base-wl); g.fillRect(damX,base-6,W-damX,6);
    g.fillStyle="rgba(255,255,255,0.35)"; g.fillRect(0,wl,damX,2);
    if (step){ g.fillStyle="#6d8b3d"; g.fillRect(20,lodgeBase,140,base-lodgeBase); }
    const lo=sideLodge(g,90,lodgeBase,wl);
    sideDam(g,damX,base,damH,mud);
    if (kind==="mud" && p>0.22 && p<0.36){ const fy=20+(p-0.22)/0.14*(base-damH-24); g.fillStyle="#4a3524"; g.beginPath(); g.arc(damX,fy,8,0,7); g.fill(); }
    g.fillStyle="#6d8b3d"; g.fillRect(0,base,W,H-base);
    sideBeaver(g, damX+26, Math.min(base-10, wl-4) , 9, -1, false);
    const entCovered = wl < lo.entY-6, chamberWet = wl < lo.chY+11;
    if (kind==="level"){ label(g, chamberWet?"Camera allagata":"Camera asciutta", 8, 8, !chamberWet); label(g, entCovered?"Ingresso sommerso":"Ingresso scoperto", 8, 32, entCovered); }
    else label(g, entCovered?"Ingresso sommerso":"Ingresso scoperto", 8, 8, entCovered);
    const dl = kind==="dam" ? (damH>20?"Diga +1":"") : kind==="mud" ? (mud?"Fango: +2":"Tronchi: +1") : (damH>60?"Diga +2":"Fango tolto: +1");
    if (dl) label(g, dl, damX-40, 8);
    return;
  }
  if (kind==="float"){
    const p=(ms%7000)/7000, tick=Math.floor(ramp(p,0.05,0.85)*12);
    g.fillStyle="#6d8b3d"; g.fillRect(0,48,W,34);
    g.fillStyle="#3a8cc0"; g.fillRect(0,110,W,40); g.fillStyle="rgba(255,255,255,0.35)"; g.fillRect(0,110,W,2);
    const landStep=Math.min(6,Math.floor(tick/2)), waterStep=Math.min(6,tick);
    for (let k=0;k<=6;k++){ g.fillStyle="rgba(255,255,255,0.25)"; g.fillRect(30+k*40,82,2,6); g.fillRect(30+k*40,150,2,6); }
    sideBeaver(g, 30+landStep*40, 40, 10, 1, true);
    sideBeaver(g, 30+waterStep*40, 108, 10, 1, true);
    label(g, `Terra: ${landStep*2} ore`, 8, 6, false);
    label(g, `Acqua: ${waterStep} ore`, 8, 128-40, true);
    return;
  }
  if (kind==="canal"){
    const p=(ms%7000)/7000, cs=36, y0=62, dug=Math.floor(ramp(p,0.05,0.55)*5.99);
    g.fillStyle="#86a248"; g.fillRect(0,y0-cs,W,cs*3);
    for (let k=0;k<8;k++){
      const x=8+k*cs, water = k<2 || k-2<dug;
      g.fillStyle = water ? "#3a8cc0" : "#86a248"; g.fillRect(x,y0,cs,cs);
      g.strokeStyle="rgba(40,28,14,0.25)"; g.strokeRect(x+0.5,y0+0.5,cs-1,cs-1);
      g.fillStyle = water ? "rgba(255,255,255,0.8)" : "rgba(25,35,15,0.6)"; g.font="700 10px ui-monospace, monospace"; g.textAlign="left"; g.textBaseline="top";
      g.fillText(k<2 ? "0" : (k-2<dug ? "0" : "1"), x+3, y0+2);
    }
    // alberi alla fine del canale
    g.fillStyle="#2c5a28"; [[8+7*cs+18,y0-14],[8+7*cs+18,y0+cs+14]].forEach(([x,y])=>{ g.beginPath(); g.arc(x,y,12,0,7); g.fill(); });
    let bx, carry=false;
    if (p<0.6) bx = 8 + (2+dug)*cs - 6;
    else { carry=true; bx = 8 + 7*cs - ramp(p,0.62,0.95)*(5*cs); }
    sideBeaver(g, bx, y0+cs/2+2, 8, p<0.6?1:-1, carry);
    if (p<0.6 && dug<6 && Math.floor(ms/200)%2){ g.fillStyle="#6b4a2b"; g.beginPath(); g.arc(8+(2+dug)*cs+cs/2, y0+cs/2, 4, 0, 7); g.fill(); }
    label(g, p<0.6 ? "Scava: 1 ora per casella" : "Il tronco galleggia: 1 ora a passo", 8, 8, true);
    label(g, "Quota 1 → 0: l'acqua entra", 8, 132);
    return;
  }
  if (kind==="hunt"){
    var pH=(ms%6500)/6500;
    g.fillStyle="#6d8b3d"; g.fillRect(0,60,W,44);
    g.fillStyle="#3a8cc0"; g.fillRect(0,104,W,56); g.fillStyle="rgba(255,255,255,0.35)"; g.fillRect(0,104,W,2);
    // il castoro corre verso destra sulla terra, poi si tuffa
    var bx2, by2, swim=false;
    if (pH<0.45){ bx2=60+ramp(pH,0,0.45)*170; by2=86; }
    else if (pH<0.55){ bx2=230+ramp(pH,0.45,0.55)*20; by2=86+ramp(pH,0.45,0.55)*36; }
    else { bx2=250; by2=122; swim=true; }
    // il lupo lo insegue, poi si ferma sulla riva
    var wx2 = pH<0.55 ? 10+ramp(pH,0.05,0.55)*200 : 210+ramp(pH,0.55,0.7)*30;
    g.fillStyle="rgba(225,45,35,0.28)"; g.beginPath(); g.ellipse(wx2,84,40,18,0,0,7); g.fill();
    sideWolf(g, wx2, 76, 10, 1, pH<0.7?ms:0);
    if (swim){ g.strokeStyle="rgba(255,255,255,0.7)"; g.lineWidth=1.5; g.beginPath(); g.ellipse(bx2,by2+2,16,5,0,0,7); g.stroke(); }
    sideBeaver(g, bx2, by2, 9, 1, false);
    label(g, pH<0.45 ? "Il lupo ti segue: un passo per ogni ora" : pH<0.7 ? "In acqua profonda sei al sicuro" : "Lui ti aspetta sulla riva", 8, 8, pH<0.45 ? false : true);
    return;
  }
  if (kind==="lower"){
    var pL=(ms%7000)/7000, base2=140, bankH=ramp(pL,0.3,0.4)<1 ? 40 : 40, cut=pL>0.35 ? 18 : 0, over=pL>0.75 && pL<0.95;
    var rim=base2-40+cut+(over?18:0), wl2=base2-40+cut*ramp(pL,0.35,0.55)+(over?18*ramp(pL,0.78,0.9):0);
    g.fillStyle="#6d8b3d"; g.beginPath(); g.moveTo(0,base2-70); g.lineTo(30,base2-70); g.lineTo(40,base2); g.lineTo(200,base2); g.lineTo(210,rim); g.lineTo(240,rim); g.lineTo(250,base2-4); g.lineTo(W,base2-4); g.lineTo(W,H); g.lineTo(0,H); g.fill();
    g.fillStyle="#3a8cc0"; g.fillRect(34,wl2,172,base2-wl2); g.fillStyle="rgba(255,255,255,0.35)"; g.fillRect(34,wl2,172,2);
    g.fillStyle="#78bcd9"; g.fillRect(206,rim-3,40,3); g.fillRect(246,base2-8,W-246,4);
    g.strokeStyle="#fff"; g.lineWidth=3; g.lineCap="round"; var ar=introReduce?0:((ms/600)%1)*8; g.beginPath(); g.moveTo(215+ar,rim-12); g.lineTo(225+ar,rim-6); g.lineTo(215+ar,rim); g.stroke();
    sideBeaver(g, 222, rim-22, 8, -1, false);
    if (pL>0.3 && pL<0.4 && Math.floor(ms/120)%2){ g.fillStyle="#6b4a2b"; g.beginPath(); g.arc(225,rim-4,5,0,7); g.fill(); }
    label(g, "Livello del lago: "+(over?"0 (svuotato!)":pL>0.4?"1":"2"), 8, 8, over?false:pL>0.4?true:undefined);
    label(g, over?"Scavare due volte svuota il lago":"Scava lo sfioro una volta: il lago scende", 8, 32);
    return;
  }
  if (kind==="drift"){
    // vista dall'alto: un fiume a S, il tronco posato a monte scende fino allo stagno davanti alla diga
    var pD=(ms%6000)/6000, cs=28, ox=20, oy=30;
    var river=[[0,0],[1,0],[2,0],[3,0],[3,1],[3,2],[4,2],[5,2],[6,2],[7,2],[8,2],[9,2]], pool=[[7,2],[8,2],[9,2]];
    g.fillStyle="#86a248"; g.fillRect(ox-10,oy-10,cs*10+20,cs*3+20);
    river.forEach(function(p){ var still=pool.some(function(q){ return q[0]===p[0]&&q[1]===p[1]; }); g.fillStyle=still?"#2f7fae":"#78bcd9"; g.fillRect(ox+p[0]*cs,oy+p[1]*cs,cs+0.5,cs+0.5); });
    g.strokeStyle="rgba(255,255,255,0.7)"; g.lineWidth=1.5;
    for (var k=0;k<river.length-4;k++){ var a2=river[k], b2=river[k+1], ph=(ms/700+k*0.3)%1; var xx=ox+(a2[0]+(b2[0]-a2[0])*ph)*cs+cs/2, yy=oy+(a2[1]+(b2[1]-a2[1])*ph)*cs+cs/2; g.beginPath(); g.moveTo(xx-3,yy); g.lineTo(xx+3,yy); g.stroke(); }
    var damX=ox+10*cs; sideDam(g,damX-4,oy+3*cs,cs*0.9,false);
    var path=river.slice(0,10), pos=Math.min(path.length-1, ramp(pD,0.15,0.75)*(path.length-1)), i0=Math.floor(pos), f0=pos-i0, A=path[i0], Bp=path[Math.min(path.length-1,i0+1)];
    var lx=ox+(A[0]+(Bp[0]-A[0])*f0)*cs+cs/2, ly=oy+(A[1]+(Bp[1]-A[1])*f0)*cs+cs/2;
    g.fillStyle="#7d4f27"; g.beginPath(); g.roundRect(lx-11,ly-4,22,8,4); g.fill(); g.fillStyle="#d0a66e"; g.beginPath(); g.ellipse(lx+10,ly,2,4,0,0,7); g.fill();
    sideBeaver(g, ox+cs*0.5, oy-4, 7, 1, pD<0.15);
    label(g, pD<0.15 ? "Posa il tronco nella corrente" : pD<0.8 ? "La corrente: 2 caselle all'ora" : "Si ferma nell'acqua ferma", 8, 128, pD>=0.8 ? true : undefined);
    return;
  }
  if (kind==="pond"){
    var pP=(ms%6000)/6000, cs2=30, ox2=25, oy2=40, steps=Math.floor(ramp(pP,0.1,0.8)*8.99);
    g.fillStyle="#86a248"; g.fillRect(0,oy2-10,W,cs2*2+20);
    for (var k2=0;k2<9;k2++){ var lily=k2>=2&&k2<=6; g.fillStyle=lily?"#2f8aa6":"#86a248"; g.fillRect(ox2+k2*cs2,oy2,cs2+0.5,cs2*2); if (lily){ g.fillStyle="#3f8f45"; g.beginPath(); g.arc(ox2+k2*cs2+10,oy2+12,7,0.4,6); g.fill(); g.beginPath(); g.arc(ox2+k2*cs2+20,oy2+42,6,2,7.5); g.fill(); } }
    var hours=0; for (var k3=1;k3<=steps;k3++){ if (!(k3>=2&&k3<=6)) hours++; }
    sideBeaver(g, ox2+steps*cs2+cs2/2, oy2+cs2, 9, 1, false);
    label(g, "Ore usate: "+hours, 8, 8, steps>=2&&steps<=6 ? true : undefined);
    label(g, "Nel laghetto muoversi costa 0 ore", 8, 128);
    return;
  }
  if (kind==="ice"){
    const p=(ms%7000)/7000, holeX=238;
    g.fillStyle="#eef5fa"; g.fillRect(0,64,W,14);
    g.fillStyle="#22679a"; g.fillRect(0,78,W,70);
    g.fillStyle="#d6ecf7"; g.fillRect(0,70,holeX-22,14); g.fillRect(holeX+22,70,W-holeX-22,14);
    g.strokeStyle="rgba(120,165,195,0.8)"; g.lineWidth=1; for (let k=0;k<6;k++){ g.beginPath(); g.moveTo(20+k*34,72); g.lineTo(30+k*34,82); g.stroke(); }
    g.fillStyle="#eef5fa"; g.fillRect(0,148,W,12);
    const wx = 40 + ((ms/30)%260);
    g.fillStyle="rgba(225,45,35,0.25)"; g.beginPath(); g.ellipse(wx,62,40,16,0,0,7); g.fill();
    sideWolf(g, wx, 54, 9, 1, ms);
    let bx, by;
    if (p<0.6){ bx=30+ramp(p,0,0.6)*(holeX-30); by=112; }
    else { bx=holeX; by=112-ramp(p,0.6,0.75)*30; }
    g.save(); if (p<0.6) g.globalAlpha=0.75; sideBeaver(g,bx,by,10,1,false); g.restore();
    if (p<0.6){ g.fillStyle="rgba(255,255,255,0.8)"; for (let k=0;k<3;k++){ const yy=104-((ms/12+k*14)%22); g.beginPath(); g.arc(bx+8+k*3,yy,2,0,7); g.fill(); } }
    label(g, p<0.6 ? "Sotto il ghiaccio: al sicuro" : "Esci solo dai buchi", 8, 8, true);
    label(g, "Sul ghiaccio: il lupo ti raggiunge", 8, 134, false);
    return;
  }
  if (kind==="wolf"){
    const p=(ms%6500)/6500;
    g.fillStyle="#6d8b3d"; g.fillRect(0,60,W,40);
    g.fillStyle="#3a8cc0"; g.fillRect(0,100,W,60); g.fillStyle="rgba(255,255,255,0.35)"; g.fillRect(0,100,W,2);
    let wx, dir=-1;
    if (p<0.45) wx=320-ramp(p,0,0.45)*130;
    else if (p<0.55) wx=190;
    else { wx=190+ramp(p,0.55,0.8)*200; dir=1; }
    if (p<0.55){ g.fillStyle="rgba(225,45,35,0.3)"; g.beginPath(); g.ellipse(wx,80,46,22,0,0,7); g.fill(); }
    sideWolf(g, wx, 72, 11, dir, ms);
    sideBeaver(g, 140, 108, 10, 1, false);
    if (p>0.42 && p<0.7){
      const q=ramp(p,0.42,0.7);
      g.strokeStyle=`rgba(255,255,255,${1-q})`; g.lineWidth=2.5;
      for (let k=0;k<3;k++){ const r=4+q*60-k*14; if (r>0){ g.beginPath(); g.ellipse(124,112,r,r*0.35,0,0,7); g.stroke(); } }
      g.font="800 18px system-ui, sans-serif"; g.fillStyle="#fff"; g.textAlign="center"; g.fillText("SPLASH!",124,140);
    }
    label(g, p<0.45 ? "Il lupo: un passo per ogni ora" : p<0.55 ? "Batti la coda dall'acqua" : "Il lupo scappa per 3 ore", 8, 8, p<0.45 ? false : true);
  }
}


// Dentro la tana (vista di lato): terra, stanze scavate, acqua che si livella.
function sideRoomI(g,x0,x1,top,floor){ g.fillStyle="#2a1b10"; g.beginPath(); g.roundRect(x0,top,x1-x0,floor-top,10); g.fill(); }
function sideWaterI(g,x0,x1,lvl,floor){ if (lvl>=floor-0.5) return; g.fillStyle="#3a8cc0"; g.fillRect(x0,lvl,x1-x0,floor-lvl); g.fillStyle="rgba(255,255,255,0.35)"; g.fillRect(x0,lvl,x1-x0,2); }
function bedding(g,x0,x1,floor){ g.strokeStyle="#d9b77a"; g.lineWidth=2; for (let k=x0+4;k<x1-4;k+=7){ g.beginPath(); g.moveTo(k,floor-2); g.lineTo(k+5,floor-7-((k*13)%5)); g.stroke(); } }
function drawInside(g,kind,ms,W,H){
  g.fillStyle="#5a3d24"; g.fillRect(0,0,W,H);
  g.fillStyle="rgba(0,0,0,0.12)"; for (let k=0;k<40;k++){ g.beginPath(); g.arc((k*71)%W,(k*37)%H,2+(k%3),0,7); g.fill(); }
  const p=(ms%7000)/7000;
  if (kind==="vessels"){
    // stanza del letto a sinistra (allagata), pozzo profondo a destra, soglia di terra in mezzo
    const sill=72+48*ramp(p,0.2,0.36), lv=80+40*ramp(p,0.38,0.7), rv=155-29*ramp(p,0.38,0.7);
    sideRoomI(g,16,130,50,120); sideRoomI(g,166,312,50,155);
    g.fillStyle="#2a1b10"; g.fillRect(128,sill,40,120-sill+1);
    bedding(g,20,126,120);
    sideWaterI(g,16,130,lv,120); sideWaterI(g,166,312,rv,155);
    if (sill<119 && lv<120) sideWaterI(g,128,168,lv,120);
    sideBeaver(g, 110, Math.min(lv,112)-4, 9, 1, false);
    if (p>0.2 && p<0.36 && Math.floor(ms/120)%2){ g.fillStyle="#6b4a2b"; g.beginPath(); g.arc(134,sill-4,5,0,7); g.fill(); }
    label(g, p<0.38 ? "Letto allagato" : p<0.7 ? "L'acqua passa nel pozzo…" : "Il letto è asciutto", 8, H-50, p>=0.7 ? true : p<0.38 ? false : undefined);
    label(g, "Scava la soglia: l'acqua scende dove è più basso", 8, H-26);
    return;
  }
  if (kind==="plug"){
    // a sinistra lo stagno fuori, poi la galleria d'ingresso, la sala e un pozzo vuoto
    const plug=p>0.25, drain=ramp(p,0.5,0.8);
    g.fillStyle="#3a8cc0"; g.fillRect(0,0,44,H); g.fillStyle="rgba(255,255,255,0.35)"; g.fillRect(0,78,44,2);
    sideRoomI(g,40,100,112,138); sideRoomI(g,96,212,50,110); sideRoomI(g,236,312,70,155);
    g.fillStyle="#2a1b10"; g.fillRect(70,100,30,14);
    const hall = plug ? 78+32*drain : 78;
    sideWaterI(g,40,100,78,138); sideWaterI(g,96,212,hall,110); sideWaterI(g,70,100,plug?hall:78,114); sideWaterI(g,236,312,155-22*drain,155);
    if (drain>0){ g.fillStyle="#2a1b10"; g.fillRect(208,96,32,14); sideWaterI(g,208,240,Math.max(hall,96),110); }
    if (plug){ g.fillStyle="#7a5230"; for (let y=112;y<138;y+=8){ g.beginPath(); g.roundRect(56,y,22,7,3); g.fill(); } }
    sideBeaver(g, 160, Math.min(hall,102)-4, 9, -1, p>0.12 && p<0.25);
    label(g, !plug ? "Ingresso aperto: lo stagno tiene piena la sala" : drain<1 ? "Tappo nella galleria…" : "Ora la sala si svuota nel pozzo", 8, H-50, drain>=1 ? true : !plug ? false : undefined);
    label(g, "Prima tappa l'ingresso, poi apri il pozzo", 8, H-26);
    return;
  }
  if (kind==="both"){
    // stagno a destra con diga sul ruscello, tana a sinistra: la stanza sopra l'acqua, l'ingresso sotto
    const dam=ramp(p,0.25,0.4), lv=104-dam*20;
    const sky=g.createLinearGradient(0,0,0,80); sky.addColorStop(0,"#1f3350"); sky.addColorStop(1,"#3c5a6b"); g.fillStyle=sky; g.fillRect(0,0,W,84);
    g.fillStyle="#5a3d24"; g.beginPath(); g.moveTo(0,84); g.lineTo(40,84); g.quadraticCurveTo(80,20,130,84); g.lineTo(150,84); g.lineTo(160,124); g.lineTo(250,124); g.lineTo(256,84); g.lineTo(W,84); g.lineTo(W,H); g.lineTo(0,H); g.fill();
    g.fillStyle="#2a1b10"; g.beginPath(); g.roundRect(64,50,44,22,8); g.fill(); bedding(g,66,104,72);
    g.fillStyle="#2a1b10"; g.fillRect(104,64,10,48); g.fillRect(104,104,50,10);
    sideWaterI(g,150,256,lv,124); sideWaterI(g,104,154,Math.max(lv,104),114); if (lv<104) sideWaterI(g,104,114,lv,104);
    if (dam>0){ g.fillStyle="#7a5230"; for (let y=84;y>84-dam*22;y-=7){ g.beginPath(); g.roundRect(256,y-6,18,6,3); g.fill(); } }
    g.fillStyle="#78bcd9"; g.fillRect(274,80,W-274,4);
    g.fillStyle="#6f9a45"; g.fillRect(0,82,40,3); g.fillRect(274,82,W-274,3);
    const entOk=lv<106;
    g.setLineDash([3,3]); g.strokeStyle=entOk?"#8fd0ff":"#ff8c6e"; g.lineWidth=2; g.strokeRect(120,102,16,14); g.setLineDash([]);
    sideBeaver(g, p<0.25?230:p<0.4?250:160, p<0.4?78:Math.min(lv,110)-4, 9, p<0.4?1:-1, p<0.25);
    label(g, entOk ? "Ingresso sott'acqua, letto asciutto" : "Ingresso all'asciutto: entra il predatore", 8, H-50, entOk ? true : false);
    label(g, "La diga alza lo stagno: non troppo!", 8, H-26);
    return;
  }
  if (kind==="kits"){
    // pioggia dall'alto nella stanza di destra; quando trabocca arriva ai cuccioli in basso a sinistra
    const fill=ramp(p,0.05,0.75), up=p>0.35;
    g.fillStyle="#6f9a45"; g.fillRect(0,0,W,6);
    sideRoomI(g,226,262,0,60); sideRoomI(g,200,300,60,150); sideRoomI(g,40,150,112,140); sideRoomI(g,150,206,100,112); sideRoomI(g,40,110,30,56); sideRoomI(g,60,84,56,112);
    g.strokeStyle="rgba(170,215,240,0.8)"; g.lineWidth=1.5; for (let q=0;q<5;q++){ const yy=((ms/6+q*30)%60); g.beginPath(); g.moveTo(236+q*5,yy); g.lineTo(236+q*5,yy+8); g.stroke(); }
    const lv=150-fill*48; sideWaterI(g,200,300,Math.max(lv,102),150);
    if (lv<104){ sideWaterI(g,150,206,lv,112); sideWaterI(g,40,150,140-ramp(p,0.6,0.75)*12,140); }
    bedding(g,44,106,56);
    const kx= up ? 52 : 100; g.fillStyle="#9a6438"; g.beginPath(); g.ellipse(kx,up?50:134,7,5,0,0,7); g.fill();
    g.beginPath(); g.ellipse(up?66:118,up?50:134,7,5,0,0,7); g.fill();
    sideBeaver(g, p<0.2?110:p<0.35?72:80, p<0.2?132:p<0.35?84:48, 9, -1, false);
    label(g, up ? "Cuccioli all'asciutto, in alto" : "Arriva la piena…", 8, H-50, up ? true : undefined);
    label(g, "Portali su uno alla volta: non devono bagnarsi", 8, H-26);
    return;
  }
  if (kind==="nest"){
    // come la piena, ma un ramo nella galleria ferma l'acqua prima del nido
    const plug=p>0.3, fill=ramp(p,0.05,0.8), up=p>0.62;
    g.fillStyle="#6f9a45"; g.fillRect(0,0,W,6);
    sideRoomI(g,226,262,0,60); sideRoomI(g,200,300,60,150); sideRoomI(g,40,150,112,140); sideRoomI(g,150,206,100,112); sideRoomI(g,40,110,30,56); sideRoomI(g,60,84,56,112);
    g.strokeStyle="rgba(170,215,240,0.8)"; g.lineWidth=1.5; for (let q=0;q<5;q++){ const yy=((ms/6+q*30)%60); g.beginPath(); g.moveTo(236+q*5,yy); g.lineTo(236+q*5,yy+8); g.stroke(); }
    const lv=150-fill*(plug?80:48); sideWaterI(g,200,300,Math.max(lv,70),150);
    if (!plug && lv<104){ sideWaterI(g,150,206,lv,112); }
    if (plug){ g.fillStyle="#7a5230"; for (let x=176;x<202;x+=9){ g.beginPath(); g.roundRect(x,101,8,11,3); g.fill(); } }
    bedding(g,44,106,56);
    const kx= up ? 52 : 100; g.fillStyle="#9a6438"; g.beginPath(); g.ellipse(kx,up?50:134,7,5,0,0,7); g.fill(); g.beginPath(); g.ellipse(up?66:118,up?50:134,7,5,0,0,7); g.fill();
    sideBeaver(g, p<0.3?120+ramp(p,0.05,0.3)*45:p<0.45?110:p<0.62?72:80, p<0.3?108:p<0.45?132:p<0.62?84:48, 9, p<0.3?1:-1, p<0.3);
    label(g, !plug ? "La pioggia trabocca verso il nido…" : up ? "Nido all'asciutto, cuccioli nel letto" : "Ramo nella galleria: l'acqua resta di là", 8, H-50, up ? true : !plug ? false : undefined);
    label(g, "Prima tappa la galleria, poi porta su i cuccioli", 8, H-26);
    return;
  }
  if (kind==="drain"){
    // sotto la stanza della pioggia c'è un pozzo vuoto: scavando il pavimento l'acqua scende lì
    const dug=p>0.25, fill=ramp(p,0.05,0.85), up=p>0.6;
    g.fillStyle="#6f9a45"; g.fillRect(0,0,W,6);
    sideRoomI(g,226,262,0,50); sideRoomI(g,200,300,50,92); sideRoomI(g,206,296,108,156); sideRoomI(g,40,150,96,122); sideRoomI(g,150,206,82,92); sideRoomI(g,40,110,24,50); sideRoomI(g,60,84,50,96);
    g.strokeStyle="rgba(170,215,240,0.8)"; g.lineWidth=1.5; for (let q=0;q<5;q++){ const yy=((ms/6+q*30)%50); g.beginPath(); g.moveTo(236+q*5,yy); g.lineTo(236+q*5,yy+8); g.stroke(); }
    if (dug){ g.fillStyle="#2a1b10"; g.fillRect(238,90,24,20); const well=156-ramp(p,0.28,0.85)*44; sideWaterI(g,206,296,well,156); sideWaterI(g,238,262,Math.min(well,108),110); sideWaterI(g,200,300,Math.max(86,150-fill*60),92); }
    else { const lv=92-fill*30; sideWaterI(g,200,300,lv,92); if (lv<86) sideWaterI(g,150,206,lv,92); }
    if (p>0.18 && p<0.26 && Math.floor(ms/120)%2){ g.fillStyle="#6b4a2b"; g.beginPath(); g.arc(250,96,5,0,7); g.fill(); }
    bedding(g,44,100,50);
    const kx= up ? 52 : 100; g.fillStyle="#9a6438"; g.beginPath(); g.ellipse(kx,up?44:116,7,5,0,0,7); g.fill(); g.beginPath(); g.ellipse(up?66:118,up?44:116,7,5,0,0,7); g.fill();
    sideBeaver(g, p<0.26?250:p<0.42?110:p<0.6?72:80, p<0.26?84:p<0.42?114:p<0.6?70:42, 9, p<0.26?1:-1, false);
    label(g, !dug ? "Nessun ramo per tappare…" : up ? "Cuccioli all'asciutto, in alto" : "Scavato: la pioggia scende nel pozzo", 8, H-50, up ? true : undefined);
    label(g, "Scava lo scolo, poi porta su i cuccioli", 8, H-26);
    return;
  }
  if (kind==="veg"){
    sideRoomI(g,20,150,40,70); sideRoomI(g,60,150,90,120); sideRoomI(g,180,300,120,150); sideRoomI(g,140,166,70,92);
    for (let k=0;k<2;k++){ const done=p>0.3+k*0.3; const vx=done?40+k*24:100+k*20, vy=done?64:114; g.strokeStyle="#e08a3a"; g.lineWidth=3; g.beginPath(); g.moveTo(vx,vy); g.lineTo(vx,vy-8); g.stroke(); g.fillStyle="#5fbf4a"; g.beginPath(); g.ellipse(vx-4,vy-12,3,7,-0.4,0,7); g.ellipse(vx+4,vy-12,3,7,0.4,0,7); g.fill(); }
    g.setLineDash([4,3]); g.strokeStyle="#8ce678"; g.lineWidth=2; g.strokeRect(28,46,56,22); g.setLineDash([]);
    sideWaterI(g,180,300,132,150); g.fillStyle="#7d4f27"; g.beginPath(); g.roundRect(220,128,50,8,4); g.fill();
    label(g, "Verdure in alto, all'asciutto", 8, H-50, p>0.6 ? true : undefined);
    label(g, "Rami in basso, sott'acqua", 8, H-26);
    return;
  }
  // dispensa: rami portati sott'acqua, il letto resta asciutto
  sideRoomI(g,16,140,60,110); sideRoomI(g,170,312,70,150);
  bedding(g,20,136,110); sideWaterI(g,170,312,104,150);
  const n=p<0.3?0:p<0.65?1:2, carry=(p>0.1&&p<0.3)||(p>0.45&&p<0.65), ph=p<0.35?(p-0.1)/0.2:(p-0.45)/0.2, bx=carry? 100+ph*130 : 80;
  for (let k=0;k<n;k++){ g.fillStyle="#7d4f27"; g.beginPath(); g.roundRect(220+k*10,136-k*9,52,9,4); g.fill(); g.fillStyle="#e0b47a"; g.beginPath(); g.ellipse(272+k*10,140.5-k*9,3,4.5,0,0,7); g.fill(); }
  sideBeaver(g, bx, bx>170?112:102, 9, 1, carry);
  label(g, "Rami nella dispensa: "+n+" di 2", 8, H-50, n===2 ? true : undefined);
  label(g, "La dispensa sta sott'acqua, il letto all'asciutto", 8, H-26);
}
