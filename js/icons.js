/* Diga dopo Diga — icone dell'interfaccia (SVG in linea, colore = currentColor). */
var ICONS = {
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  lodge:'<path d="M3 19h18"/><path d="M5 19a7 7 0 0 1 14 0"/><path d="M10.5 19v-2.5h3V19"/><path d="M8 14l2-3M16 14l-2-3M12 12V9"/>',
  log:'<rect x="3" y="9" width="15" height="6" rx="3"/><ellipse cx="18" cy="12" rx="2.2" ry="3"/><path d="M7 12h6"/>',
  wolf:'<path d="M4 3l4 5h8l4-5v8l-2.5 5L12 21l-5.5-5L4 11z"/><circle cx="9" cy="12" r=".9" fill="currentColor"/><circle cx="15" cy="12" r=".9" fill="currentColor"/><path d="M11 16h2"/>',
  zz:'<path d="M4 6h6l-6 7h6M13 12h5l-5 6h5"/>',
  tail:'<path d="M3 18c2.5-2 4.5-2 6 0s3.5 2 6 0 3.5-2 6 0"/><path d="M7 13l-1.5-4M12 12V6M17 13l1.5-4"/>',
  wait:'<path d="M6 3h12M6 21h12"/><path d="M7.5 3c0 5 9 6 9 9s-9 4-9 9M16.5 3c0 5-9 6-9 9s9 4 9 9"/>',
  drop:'<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 20h14"/>',
  gnaw:'<path d="M6 4h12v5a6 6 0 0 1-12 0z"/><path d="M12 4v11"/><path d="M8 19l1.5-2M16 19l-1.5-2"/>',
  pick:'<rect x="5" y="16" width="14" height="4.5" rx="2.2"/><path d="M12 13V3.5M8 7.5l4-4 4 4"/>',
  build:'<path d="M3 19h18"/><path d="M5 19l2-5h10l2 5"/><path d="M8 14l1.5-4h5l1.5 4"/>',
  mud:'<path d="M4 17c0-4.5 3.5-7.5 8-7.5s8 3 8 7.5z"/><circle cx="9" cy="14" r="1" fill="currentColor"/><circle cx="14.5" cy="13" r=".8" fill="currentColor"/>',
  seal:'<path d="M3 19h18"/><path d="M5 19l2-5h10l2 5"/><path d="M9 14c0-2.5 1.5-4 3-4s3 1.5 3 4"/>',
  dismantle:'<path d="M3 19h18"/><path d="M5 19l2-5h10l2 5"/><path d="M8 4l8 7M16 4l-8 7"/>',
  dig:'<path d="M14 3.5l6.5 6.5"/><path d="M17.2 6.8l-8.4 8.4"/><path d="M5.5 14.5l4 4-3 3-4-4z"/>',
  deliver:'<path d="M3 20h18"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M12 3v9M8.5 8.5L12 12l3.5-3.5"/>',
  none:'<circle cx="12" cy="12" r="8"/><path d="M8.5 12h7"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 1 1 3.7 2.4c-.8.4-1.2 1-1.2 1.9"/><path d="M12 17h.01"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  reset:'<path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8.5"/><path d="M3.5 3.5v5h5"/>',
  play:'<path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor"/>',
  next:'<path d="M5 12h13M13 6l6 6-6 6"/>',
  home:'<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/>',
  sun:'<circle cx="12" cy="14" r="4"/><path d="M12 4v3M4.5 9l2 1.5M19.5 9l-2 1.5M3 18h18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cross:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  water:'<path d="M12 3.5c3 4 5.5 6.8 5.5 9.8a5.5 5.5 0 0 1-11 0c0-3 2.5-5.8 5.5-9.8z"/>',
  snow:'<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  music:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="16" r="3" fill="currentColor"/><path class="x" d="M3 3l18 18"/>',
  sound:'<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="x" d="M3 3l18 18"/>'
};
function icon(name, size){
  var s=size||20;
  return '<svg class="i i-'+name+'" viewBox="0 0 24 24" width="'+s+'" height="'+s+'" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[name]||ICONS.none)+'</svg>';
}
// Etichette brevi delle azioni (una parola), per i pulsanti
var ACTION_SHORT = { gnaw:"Rosicchia", pick:"Prendi", build:"Diga", mud:"Fango", seal:"Sigilla", dismantle:"Smonta", dig:"Scava", deliver:"Consegna" };
