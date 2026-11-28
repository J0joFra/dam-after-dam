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
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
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
var ACTION_SHORT = { gnaw:"Rosicchia", pick:"Prendi", build:"Diga", mud:"Fango", seal:"Sigilla", dismantle:"Smonta", dig:"Scava", deliver:"Consegna", harvest:"Raccogli" };

// Disegni a colori per i pulsanti tondi in basso a destra (stile console)
var BTN_ART = {
  gnaw:'<path d="M4 6c0-1.7 1.3-3 3-3h10c1.7 0 3 1.3 3 3v1H4z" fill="#c96b5a"/>'+
       '<rect x="5.2" y="6" width="6.3" height="14.5" rx="2.6" fill="#f2a43a" stroke="#fff" stroke-width="1.4"/>'+
       '<rect x="12.5" y="6" width="6.3" height="14.5" rx="2.6" fill="#f2a43a" stroke="#fff" stroke-width="1.4"/>'+
       '<path d="M7 9v8M14.3 9v8" stroke="#ffd79a" stroke-width="1.3" stroke-linecap="round"/>',
  pickkit:'<ellipse cx="12" cy="14" rx="8" ry="6" fill="#9a6438" stroke="#fff" stroke-width="1.2"/><circle cx="17" cy="10" r="4" fill="#a86f40" stroke="#fff" stroke-width="1.2"/><circle cx="18.2" cy="9.4" r="0.9" fill="#111"/><circle cx="15.6" cy="6.8" r="1.4" fill="#7a4a28"/>',
  pickveg:'<path d="M12 21c-1-4-1-8 0-12" stroke="#e08a3a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M12 10C8 9 5 6 5 3c4 0 7 3 7 7zM12 10c4-1 7-4 7-7-4 0-7 3-7 7zM12 12c-3 1-6 0-8-2 3-2 6-1 8 2z" fill="#5fbf4a" stroke="#fff" stroke-width="1"/>',
  harvest:'<path d="M12 21c-1-4-1-8 0-12" stroke="#e08a3a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M12 10C8 9 5 6 5 3c4 0 7 3 7 7zM12 10c4-1 7-4 7-7-4 0-7 3-7 7zM12 12c-3 1-6 0-8-2 3-2 6-1 8 2z" fill="#5fbf4a" stroke="#fff" stroke-width="1"/>',
  pick:'<rect x="2.5" y="12.5" width="16" height="6.5" rx="3.2" fill="#8a5a2e" stroke="#fff" stroke-width="1.2"/><ellipse cx="18.5" cy="15.75" rx="2.4" ry="3.25" fill="#e0b47a" stroke="#fff" stroke-width="1.2"/>'+
       '<rect x="4.5" y="5" width="16" height="6.5" rx="3.2" fill="#9c6634" stroke="#fff" stroke-width="1.2"/><ellipse cx="20.5" cy="8.25" rx="2.4" ry="3.25" fill="#e0b47a" stroke="#fff" stroke-width="1.2"/>'+
       '<path d="M6 15.7h8M8 8.2h8" stroke="#5e3b1c" stroke-width="1" stroke-linecap="round"/>',
  build:'<path d="M2 20h20" stroke="#6ec3f0" stroke-width="2.5" stroke-linecap="round"/>'+
        '<g stroke="#fff" stroke-width="1.1"><rect x="2.5" y="14" width="19" height="4" rx="2" fill="#8a5a2e" transform="rotate(-6 12 16)"/><rect x="3.5" y="9.5" width="17" height="4" rx="2" fill="#9c6634" transform="rotate(7 12 11.5)"/><rect x="5" y="5" width="14" height="4" rx="2" fill="#8a5a2e" transform="rotate(-5 12 7)"/></g>',
  mud:'<path d="M3 17c0-5 4-8.5 9-8.5s9 3.5 9 8.5c0 1.7-1.3 3-3 3H6c-1.7 0-3-1.3-3-3z" fill="#5c4130" stroke="#fff" stroke-width="1.3"/><circle cx="9" cy="14" r="1.5" fill="#8a6a50"/><circle cx="14.5" cy="12.5" r="1.1" fill="#8a6a50"/><circle cx="16" cy="16.5" r="1" fill="#8a6a50"/>',
  seal:'<g stroke="#fff" stroke-width="1.1"><rect x="2.5" y="15" width="19" height="4" rx="2" fill="#8a5a2e"/><rect x="3.5" y="10.5" width="17" height="4" rx="2" fill="#9c6634"/></g>'+
       '<path d="M7 10.5c0-3.5 2.4-6 5-6s5 2.5 5 6z" fill="#5c4130" stroke="#fff" stroke-width="1.2"/><circle cx="11" cy="8" r="1" fill="#8a6a50"/>',
  dismantle:'<g stroke="#fff" stroke-width="1.1"><rect x="2" y="15" width="9" height="4" rx="2" fill="#8a5a2e" transform="rotate(-18 6 17)"/><rect x="13" y="15" width="9" height="4" rx="2" fill="#8a5a2e" transform="rotate(16 18 17)"/><rect x="5" y="7" width="14" height="4" rx="2" fill="#9c6634" transform="rotate(-30 12 9)"/></g>'+
            '<path d="M3 4l3 3M21 4l-3 3M12 2v3" stroke="#ffd84a" stroke-width="1.8" stroke-linecap="round"/>',
  dig:'<path d="M14.5 2.5l7 7" stroke="#c8ced6" stroke-width="2.6" stroke-linecap="round"/><path d="M18 6L9.5 14.5" stroke="#9c6634" stroke-width="2.6" stroke-linecap="round"/>'+
      '<path d="M5.5 12.5l6 6-3.5 3.5c-1.2 1.2-3 1.2-4.2 0l-1.8-1.8c-1.2-1.2-1.2-3 0-4.2z" fill="#c8ced6" stroke="#fff" stroke-width="1.2"/><path d="M2 22h8" stroke="#8a6a50" stroke-width="2" stroke-linecap="round"/>',
  deliver:'<path d="M2 21a10 10 0 0 1 20 0z" fill="#6b4a2b" stroke="#fff" stroke-width="1.2"/><path d="M10 21v-4h4v4z" fill="#2e1f13"/>'+
          '<rect x="7" y="3" width="10" height="4.5" rx="2.2" fill="#9c6634" stroke="#fff" stroke-width="1.1"/><path d="M12 8.5v4.5M9.5 11l2.5 2.5 2.5-2.5" stroke="#ffd84a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
  tail:'<path d="M2.5 9.5h3l2-1.5v8l-2-1.5h-3z" fill="#e8c25a" stroke="#fff" stroke-width="1"/>'+
       '<path d="M7.5 10h6.5c1.5 0 2.5-1.8 3.2-4 .9 3 .9 9 0 12-.7-2.2-1.7-4-3.2-4H7.5z" fill="#f2cf5f" stroke="#fff" stroke-width="1.1"/>'+
       '<ellipse cx="17.6" cy="12" rx="1.6" ry="6.2" fill="#c99a2e" stroke="#fff" stroke-width="1.1"/><path d="M20.5 7.5l2-1.5M21 12h2M20.5 16.5l2 1.5" stroke="#6ec3f0" stroke-width="1.6" stroke-linecap="round"/>',
  wait:'<path d="M6 2.5h12M6 21.5h12" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M7.5 3c0 5 9 6 9 9s-9 4-9 9h9c0-5-9-6-9-9s9-4 9-9z" fill="none" stroke="#fff" stroke-width="1.6"/>'+
       '<path d="M9.5 6.5h5c-.6 1.6-2.5 2.5-2.5 4-0-1.5-1.9-2.4-2.5-4z" fill="#f2cf5f"/><path d="M8.7 19.8c.6-2.2 3.3-3.3 3.3-5 0 1.7 2.7 2.8 3.3 5z" fill="#f2cf5f"/>',
  rotate:'<path d="M18.5 8.5A8 8 0 1 0 20 13" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M20.5 3.5v6h-6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13l0-5" stroke="#f3c94a" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="13" r="2" fill="#f3c94a"/>',
  drop:'<rect x="3" y="3" width="15" height="6" rx="3" fill="#9c6634" stroke="#fff" stroke-width="1.1"/><ellipse cx="18" cy="6" rx="2.2" ry="3" fill="#e0b47a" stroke="#fff" stroke-width="1.1"/>'+
       '<path d="M12 11v7M8.5 15l3.5 3.5 3.5-3.5" stroke="#ffd84a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M3 21.5c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 6 0" stroke="#6ec3f0" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  none:'<circle cx="12" cy="12" r="5" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="2"/>'
};
function art(name, size){ var s=size||40; return '<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" aria-hidden="true">'+(BTN_ART[name]||BTN_ART.none)+'</svg>'; }
