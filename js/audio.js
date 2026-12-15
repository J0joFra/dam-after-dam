/* Diga dopo Diga — musica ed effetti sonori, tutti sintetizzati con la Web Audio API (nessun file audio). */
var Sound = (function(){
  "use strict";
  var KEY = "diga-dopo-diga-audio";
  var prefs = { music:true, sfx:true };
  try { var p = JSON.parse(localStorage.getItem(KEY) || "null"); if (p) prefs = Object.assign(prefs, p); } catch(e){}
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch(e){} }

  var ctx=null, master, musicBus, sfxBus, ambBus, revSendMusic, revSendSfx, noiseBuf;
  var unlocked=false;

  function init(){
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC(); } catch(e){ return false; }
    master = ctx.createDynamicsCompressor(); master.threshold.value=-14; master.ratio.value=3; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = prefs.music ? 0.5 : 0; musicBus.connect(master);
    ambBus = ctx.createGain(); ambBus.gain.value = prefs.music ? 1 : 0; ambBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = prefs.sfx ? 0.85 : 0; sfxBus.connect(master);
    // riverbero: risposta all'impulso generata (rumore che decade)
    // riverbero: risposta all'impulso generata (rumore che decade).
    // Due catene separate, così l'eco della musica si spegne insieme alla musica e quella degli effetti con gli effetti.
    var len = ctx.sampleRate*2.4, ir = ctx.createBuffer(2,len,ctx.sampleRate);
    for (var ch=0; ch<2; ch++){ var d=ir.getChannelData(ch); for (var i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6); }
    var revM = ctx.createConvolver(), revS = ctx.createConvolver(); revM.buffer = ir; revS.buffer = ir;
    revSendMusic = ctx.createGain(); revSendMusic.gain.value=0.9; revSendMusic.connect(revM); revM.connect(musicBus);
    revSendSfx = ctx.createGain(); revSendSfx.gain.value=0.9; revSendSfx.connect(revS); revS.connect(sfxBus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate*2, ctx.sampleRate);
    var nd = noiseBuf.getChannelData(0); for (var k=0;k<nd.length;k++) nd[k]=Math.random()*2-1;
    document.addEventListener("visibilitychange", function(){ if (!ctx) return; if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume(); });
    return true;
  }
  // I browser fanno partire l'audio solo dopo un gesto dell'utente.
  function unlock(){
    if (!init()) return;
    if (ctx.state!=="running") ctx.resume();
    if (!unlocked){
      unlocked=true;
      var b=ctx.createBuffer(1,1,22050), s=ctx.createBufferSource(); s.buffer=b; s.connect(ctx.destination); s.start(0);
      if (wantedTrack) startMusic(wantedTrack);
    }
  }

  // ---------- Mattoncini ----------
  function mtof(m){ return 440*Math.pow(2,(m-69)/12); }
  function tone(f, t, dur, o){
    o=o||{};
    var osc=ctx.createOscillator(), g=ctx.createGain(), out=g;
    osc.type=o.type||"sine"; osc.frequency.setValueAtTime(f,t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20,o.to), t+(o.glide||dur));
    if (o.detune) osc.detune.value=o.detune;
    if (o.vib){ var l=ctx.createOscillator(), lg=ctx.createGain(); l.frequency.value=o.vib; lg.gain.value=o.vibAmt||f*0.02; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t+dur+0.1); }
    var peak=o.gain==null?0.3:o.gain, a=o.attack==null?0.005:o.attack, r=o.release==null?dur*0.8:o.release;
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a);
    g.gain.setValueAtTime(peak,t+Math.max(a,dur-r)); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    osc.connect(g);
    if (o.lp){ var f2=ctx.createBiquadFilter(); f2.type="lowpass"; f2.frequency.value=o.lp; f2.Q.value=o.q||0.7; g.connect(f2); out=f2; }
    out.connect(o.bus||sfxBus); if (o.rev){ var sg=ctx.createGain(); sg.gain.value=o.rev; out.connect(sg); sg.connect(o.bus===musicBus?revSendMusic:revSendSfx); }
    osc.start(t); osc.stop(t+dur+0.05);
  }
  function noise(t, dur, o){
    o=o||{};
    var src=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain();
    src.buffer=noiseBuf; src.playbackRate.value=o.rate||1;
    f.type=o.filter||"bandpass"; f.frequency.setValueAtTime(o.freq||1000,t); f.Q.value=o.q||1;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to,t+dur);
    var peak=o.gain==null?0.3:o.gain, a=o.attack==null?0.003:o.attack;
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    src.connect(f); f.connect(g); g.connect(o.bus||sfxBus);
    if (o.rev){ var sg=ctx.createGain(); sg.gain.value=o.rev; g.connect(sg); sg.connect(o.bus===musicBus?revSendMusic:revSendSfx); }
    src.start(t, Math.random()*1.5); src.stop(t+dur+0.05);
  }
  function rnd(a,b){ return a+Math.random()*(b-a); }

  // ---------- Effetti ----------
  var FX = {
    step:function(t){ noise(t,0.07,{ freq:rnd(500,800), q:1.2, gain:0.12, filter:"lowpass" }); },
    drag:function(t){ noise(t,0.32,{ freq:500, to:300, q:0.8, gain:0.16, filter:"lowpass", attack:0.05 }); noise(t+0.12,0.2,{ freq:900, q:3, gain:0.05 }); },
    ice:function(t){ noise(t,0.09,{ freq:rnd(3000,4200), q:4, gain:0.1 }); tone(rnd(1800,2200),t,0.06,{ type:"triangle", gain:0.03 }); },
    swim:function(t){ noise(t,0.28,{ freq:700, to:1400, q:2, gain:0.1, attack:0.06, filter:"bandpass" }); },
    splash:function(t){ noise(t,0.45,{ freq:2400, to:600, q:0.6, gain:0.3, filter:"lowpass", rev:0.25 }); tone(140,t,0.15,{ to:70, gain:0.18 }); for (var k=0;k<4;k++) tone(rnd(700,1400),t+0.06+k*0.04,0.06,{ to:rnd(1500,2400), type:"sine", gain:0.05 }); },
    bubble:function(t){ for (var k=0;k<3;k++) tone(rnd(300,500),t+k*0.07,0.08,{ to:rnd(700,1000), gain:0.06 }); },
    turn:function(t){ noise(t,0.03,{ freq:1500, q:2, gain:0.04 }); },
    bump:function(t){ tone(110,t,0.14,{ to:70, gain:0.25, type:"sine" }); noise(t,0.08,{ freq:300, gain:0.1, filter:"lowpass" }); },
    gnaw:function(t){ for (var k=0;k<9;k++) noise(t+k*0.055,0.045,{ freq:rnd(2200,4000), q:2, gain:rnd(0.3,0.45) }); },
    fall:function(t){ tone(rnd(180,220),t,0.5,{ to:90, type:"sawtooth", gain:0.05, lp:600, vib:12, vibAmt:8 }); noise(t+0.45,0.35,{ freq:220, q:0.7, gain:0.4, filter:"lowpass", rev:0.2 }); tone(70,t+0.45,0.35,{ to:40, gain:0.35 }); },
    pick:function(t){ tone(300,t,0.09,{ to:520, type:"triangle", gain:0.14 }); noise(t,0.05,{ freq:900, gain:0.06 }); },
    drop:function(t){ tone(260,t,0.1,{ to:160, type:"triangle", gain:0.12 }); },
    build:function(t){ [0,0.11,0.2].forEach(function(d,i){ tone(180-i*15,t+d,0.12,{ type:"triangle", gain:0.2, lp:900 }); noise(t+d,0.06,{ freq:600, q:1.5, gain:0.12 }); }); },
    mud:function(t){ noise(t,0.22,{ freq:300, to:150, q:2, gain:0.2, filter:"lowpass" }); tone(120,t,0.15,{ to:90, gain:0.1 }); },
    seal:function(t){ noise(t,0.3,{ freq:400, to:180, q:3, gain:0.25, filter:"bandpass" }); tone(90,t+0.05,0.2,{ to:60, gain:0.15 }); FX.pick(t+0.25); },
    dismantle:function(t){ for (var k=0;k<4;k++){ tone(rnd(160,240),t+k*0.08,0.09,{ type:"triangle", gain:0.12, lp:800 }); } noise(t,0.35,{ freq:700, q:1, gain:0.12 }); },
    dig:function(t){ noise(t,0.2,{ freq:1200, to:400, q:1, gain:0.45, filter:"bandpass" }); noise(t+0.12,0.14,{ freq:250, q:0.7, gain:0.4, filter:"lowpass" }); },
    deliver:function(t){ [72,76,79,84].forEach(function(n,i){ tone(mtof(n),t+i*0.07,0.5,{ type:"triangle", gain:0.08, rev:0.4 }); }); },
    slap:function(t){ noise(t,0.6,{ freq:3000, to:500, q:0.5, gain:0.5, filter:"lowpass", rev:0.6 }); tone(95,t,0.3,{ to:45, gain:0.5 }); },
    tick:function(t){ tone(1800,t,0.03,{ type:"square", gain:0.04, lp:3000 }); tone(1400,t+0.5,0.03,{ type:"square", gain:0.03, lp:3000 }); },
    undo:function(t){ tone(700,t,0.12,{ to:350, type:"triangle", gain:0.08 }); },
    fill:function(t){ for (var k=0;k<6;k++) tone(rnd(250,450)+k*60,t+k*0.06,0.1,{ to:rnd(900,1300), gain:0.045, rev:0.2 }); noise(t,0.6,{ freq:600, to:1200, q:0.7, gain:0.07, attack:0.2, filter:"lowpass" }); },
    drain:function(t){ noise(t,0.7,{ freq:1200, to:300, q:0.8, gain:0.09, attack:0.1, filter:"lowpass" }); tone(400,t,0.5,{ to:150, gain:0.05 }); },
    flee:function(t){ tone(900,t,0.18,{ to:1300, type:"sawtooth", gain:0.04, lp:2000 }); tone(1100,t+0.2,0.15,{ to:700, type:"sawtooth", gain:0.03, lp:2000 }); },
    howl:function(t){ tone(330,t,1.6,{ to:520, glide:0.5, type:"sawtooth", gain:0.12, lp:1300, vib:5.5, vibAmt:10, attack:0.2, release:0.8, rev:0.6 }); tone(337,t+0.05,1.5,{ to:515, glide:0.5, type:"triangle", gain:0.08, vib:5, vibAmt:9, attack:0.25, release:0.8, rev:0.6 }); },
    win:function(t){ [60,64,67,72,76,79,84].forEach(function(n,i){ tone(mtof(n),t+i*0.09,0.7,{ type:"triangle", gain:0.11, rev:0.5 }); }); [48,55,60].forEach(function(n){ tone(mtof(n),t+0.6,1.4,{ type:"sine", gain:0.12, attack:0.05, rev:0.5 }); }); },
    dawn:function(t){ [3200,3600,3000,3800].forEach(function(f,i){ tone(f,t+i*0.16,0.1,{ to:f*1.3, gain:0.05, rev:0.3 }); }); tone(mtof(57),t+0.2,1.5,{ gain:0.08, attack:0.3, rev:0.5 }); tone(mtof(53),t+0.6,1.5,{ gain:0.07, attack:0.3, rev:0.5 }); },
    plop:function(t){ tone(420,t,0.12,{ to:180, gain:0.18 }); noise(t,0.2,{ freq:1800, to:700, q:0.8, gain:0.12, filter:"lowpass" }); for (var k=0;k<2;k++) tone(rnd(800,1200),t+0.08+k*0.05,0.05,{ to:1600, gain:0.04 }); },
    flow:function(t){ noise(t,0.5,{ freq:900, to:1500, q:1.5, gain:0.05, attack:0.12 }); },
    lost:function(t){ noise(t,0.9,{ freq:1500, to:400, q:0.8, gain:0.12, attack:0.05, filter:"lowpass" }); tone(500,t,0.6,{ to:200, type:"triangle", gain:0.06 }); },
    ui:function(t){ tone(880,t,0.05,{ type:"triangle", gain:0.05 }); },
    start:function(t){ [67,72].forEach(function(n,i){ tone(mtof(n),t+i*0.08,0.25,{ type:"triangle", gain:0.07, rev:0.3 }); }); }
  };
  function play(name, delay){
    if (!prefs.sfx || !unlocked || !ctx || !FX[name]) return;
    try { FX[name](ctx.currentTime+0.01+(delay||0)); } catch(e){}
  }

  // ---------- Musica generativa ----------
  // Ogni stagione ha tonalità, tempo, giro di accordi e strumento della melodia propri.
  var TRACKS = {
    home:   { root:57, bpm:78, scale:[0,2,4,7,9],     chords:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]], lead:"triangle", bell:false, shaker:false },
    spring: { root:60, bpm:84, scale:[0,2,4,7,9],     chords:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]], lead:"triangle", bell:false, shaker:true },
    summer: { root:55, bpm:92, scale:[0,2,4,7,9,11],  chords:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]], lead:"square",   bell:false, shaker:true },
    autumn: { root:52, bpm:74, scale:[0,3,5,7,10],    chords:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]], lead:"triangle", bell:false, shaker:false },
    lodge:  { root:50, bpm:68, scale:[0,2,3,5,7,10],  chords:[[0,3,7],[5,8,12],[3,7,10],[7,10,14]], lead:"sine",     bell:true,  shaker:false },
    winter: { root:62, bpm:64, scale:[0,2,3,7,9],     chords:[[0,3,7],[5,8,12],[8,12,15],[7,10,14]], lead:"sine",     bell:true,  shaker:false }
  };
  var track=null, wantedTrack=null, timer=0, nextT=0, step=0, seed=1, danger=false, amb=null, phrase=[];
  function srand(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  function makePhrase(T){
    // 4 battute da 8 crome: una passeggiata casuale sulla scala, che si ripete con piccole variazioni
    var out=[], deg=2;
    for (var i=0;i<32;i++){
      if (srand()<(T.bell?0.32:0.5)){ deg=Math.max(0,Math.min(T.scale.length*2-1,deg+Math.round((srand()-0.5)*3))); out.push(deg); } else out.push(-1);
    }
    return out;
  }
  function degToMidi(T,deg){ var o=Math.floor(deg/T.scale.length); return T.root+12+T.scale[deg%T.scale.length]+12*o; }
  function schedule(){
    if (!ctx || !track || !prefs.music) return;
    var T=TRACKS[track], spb=60/T.bpm/2; // durata di una croma
    while (nextT < ctx.currentTime+0.2){
      var bar=Math.floor(step/8)%4, pos=step%8, ch=T.chords[bar], t=nextT;
      if (step%32===0){ if (step%64===0 || !phrase.length) phrase=makePhrase(T); else phrase=phrase.map(function(d){ return d>=0 && srand()<0.25 ? Math.max(0,d+(srand()<0.5?-1:1)) : d; }); }
      if (pos===0){ // accordo d'ambiente per tutta la battuta
        ch.forEach(function(n,k){ tone(mtof(T.root+n-12),t,spb*8.2,{ type:"sine", gain:0.035, attack:spb*2, release:spb*3, detune:(k-1)*6, bus:musicBus, rev:0.5 }); });
      }
      if (pos===0 || pos===4){ tone(mtof(T.root+ch[0]-24),t,spb*3.5,{ type:"triangle", gain:0.12, lp:400, attack:0.01, release:spb*2, bus:musicBus }); }
      var d=phrase[step%32];
      if (d>=0){
        var m=degToMidi(T,d);
        if (T.bell){ tone(mtof(m+12),t,1.6,{ type:"sine", gain:0.05, attack:0.002, release:1.4, bus:musicBus, rev:0.7 }); tone(mtof(m+12)*2.76,t,0.5,{ type:"sine", gain:0.012, bus:musicBus, rev:0.7 }); }
        else tone(mtof(m),t,spb*1.6,{ type:T.lead, gain:T.lead==="square"?0.025:0.06, lp:T.lead==="square"?1800:3000, attack:0.008, release:spb, bus:musicBus, rev:0.35 });
      }
      if (T.shaker && pos%2===1) noise(t,0.05,{ freq:7000, q:1, gain:pos===3||pos===7?0.03:0.018, filter:"highpass", bus:musicBus });
      if (danger && (pos===0 || pos===4)){ tone(55,t,0.18,{ to:40, gain:0.35, bus:musicBus }); tone(55,t+0.2,0.16,{ to:40, gain:0.25, bus:musicBus }); }
      nextT+=spb; step++;
    }
  }
  function startMusic(name){
    wantedTrack=name;
    if (!ctx || !unlocked || !prefs.music) return;
    if (track===name && timer) return;
    track=name; seed=(name.length*7919+Date.now())%2147483647||1; phrase=[];
    nextT=Math.max(nextT, ctx.currentTime+0.1); step=0;
    if (!timer) timer=setInterval(schedule, 40);
    setAmbience(name!=="home");
  }
  function stopMusic(){ clearInterval(timer); timer=0; track=null; }
  // Fruscio dell'acqua sotto la musica durante il gioco.
  function setAmbience(on){
    if (!ctx) return;
    if (on && !amb){
      var src=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain(), lfo=ctx.createOscillator(), lg=ctx.createGain();
      src.buffer=noiseBuf; src.loop=true; f.type="lowpass"; f.frequency.value=650; f.Q.value=0.4;
      g.gain.value=0.0001; g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime+1.5);
      lfo.frequency.value=0.13; lg.gain.value=220; lfo.connect(lg); lg.connect(f.frequency);
      src.connect(f); f.connect(g); g.connect(ambBus); src.start(); lfo.start();
      amb={ src:src, g:g, lfo:lfo };
    } else if (!on && amb){
      var a=amb; amb=null; a.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime+0.8);
      setTimeout(function(){ try { a.src.stop(); a.lfo.stop(); } catch(e){} }, 900);
    }
  }
  function setMusic(on){
    prefs.music=on; save();
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(on?0.5:0, ctx.currentTime, 0.1); ambBus.gain.setTargetAtTime(on?1:0, ctx.currentTime, 0.1);
    if (on){ if (wantedTrack) startMusic(wantedTrack); }
    else { stopMusic(); setAmbience(false); }
  }
  function setSfx(on){ prefs.sfx=on; save(); if (ctx) sfxBus.gain.setTargetAtTime(on?0.85:0, ctx.currentTime, 0.05); }
  function setDanger(on){ danger=!!on; }

  // Per i test: collega un analizzatore all'uscita e restituisce il volume medio.
  function tap(){ if (!ctx) return null; var a=ctx.createAnalyser(); a.fftSize=2048; master.connect(a); var buf=new Float32Array(a.fftSize);
    return function(){ a.getFloatTimeDomainData(buf); var s=0; for (var i=0;i<buf.length;i++) s+=buf[i]*buf[i]; return Math.sqrt(s/buf.length); }; }

  // l'app Android mette in pausa l'audio quando va in secondo piano
  function pauseAll(){ if (ctx && ctx.state==="running") ctx.suspend(); }
  function resumeAll(){ if (ctx && unlocked) ctx.resume(); }
  return { pause:pauseAll, resume:resumeAll, tap:tap, unlock:unlock, play:play, music:startMusic, stopMusic:stopMusic, setMusic:setMusic, setSfx:setSfx, setDanger:setDanger,
    get musicOn(){ return prefs.music; }, get sfxOn(){ return prefs.sfx; }, get ready(){ return unlocked; } };
})();
