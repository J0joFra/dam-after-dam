// =================== APP ANDROID (Capacitor) ===================
// Nel browser questo file non fa nulla. Nell'app: tasto indietro, vibrazione nativa,
// audio in pausa quando l'app va in secondo piano, schermo intero in orizzontale.
(function(){
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var P = C.Plugins || {};
  document.documentElement.classList.add("native");

  // Schermo intero: nasconde le barre di sistema (riappaiono scorrendo dal bordo)
  function immersive(){ try { if (P.SystemBars) P.SystemBars.hide(); } catch(e){} }
  immersive();

  // Vibrazione con il motore del telefono (nella WebView navigator.vibrate non sempre funziona)
  if (P.Haptics) window.nativeVibrate = function(ms){
    try {
      if (Array.isArray(ms)) P.Haptics.impact({ style: ms[0] >= 50 ? "HEAVY" : "MEDIUM" });
      else if (ms <= 15) P.Haptics.impact({ style: "LIGHT" });
      else P.Haptics.vibrate({ duration: ms });
    } catch(e){}
  };

  // Tasto indietro: chiude la finestra aperta, poi torna ai livelli, poi riduce l'app
  if (P.App) {
    P.App.addListener("backButton", function(){
      if (window.DigaApp && window.DigaApp.back()) return;
      if (P.App.minimizeApp) P.App.minimizeApp(); else P.App.exitApp();
    });
    // In secondo piano: musica ferma; al ritorno di nuovo a schermo intero
    P.App.addListener("appStateChange", function(st){
      if (!st.isActive) { try { Sound.pause(); } catch(e){} return; }
      try { Sound.resume(); } catch(e){}
      immersive(); try { window.DigaApp && window.DigaApp.resume(); } catch(e){}
    });
  }
})();
