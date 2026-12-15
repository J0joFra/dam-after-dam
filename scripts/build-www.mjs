// Copia i file del gioco in www/ per l'app Android (Capacitor). Il sito resta servito dalla radice del repo.
import { cpSync, rmSync, mkdirSync } from "node:fs";
const out = "www";
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ["index.html", "privacy.html", "style.css", "manifest.webmanifest", "icon.svg", "js", "fonts"]) cpSync(f, `${out}/${f}`, { recursive: true });
console.log("www pronto");
