# Diga dopo Diga

Puzzle di ingegneria fluviale per browser, pensato per il telefono in orizzontale.
Sei un castoro ingegnere: rosicchi alberi, costruisci dighe, scavi canali e porti
l'acqua al livello giusto per la tana prima dell'alba, tenendo d'occhio il lupo.

## Livelli

| # | Nome | Novità |
|---|------|--------|
| 1 | La prima diga | La diga alza l'acqua |
| 2 | Sigillare col fango | Il fango porta la diga da +1 a +2 |
| 3 | Il legno galleggia | In acqua un tronco costa 1 ora a passo, sulla terra 2 |
| 4 | Due famiglie | Abbassare l'acqua togliendo il fango |
| 5 | Il lupo | Pattuglia la riva; il colpo di coda lo fa scappare |
| 6 | Fango e zanne | Tutto insieme |
| 7 | Il canale | Scavare canali per far galleggiare il legno |
| 8 | Inverno | Ghiaccio: sopra si cammina, sotto si nuota |

## Comandi

- **Telefono:** croce direzionale a sinistra, tasto Azione al centro. Puoi anche
  toccare una casella vicina per girarti o muoverti, e il castoro per l'azione.
- **Tastiera:** frecce o WASD (la prima pressione gira, la seconda muove),
  Spazio/E azione, Q posa, C coda, X aspetta, Z annulla, R ricomincia.

## Provarlo

È un unico file statico, senza dipendenze da installare:

```bash
python3 -m http.server 8000
```

poi apri `http://localhost:8000`.

## Pubblicarlo su GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → branch `main`, cartella `/ (root)`.
Il gioco sarà su `https://<utente>.github.io/dam-after-dam/`.

Sul telefono, "Aggiungi a schermata Home" lo installa come app a schermo intero,
bloccata in orizzontale (vedi `manifest.webmanifest`).

## File

- `index.html`: tutto il gioco (HTML, CSS e JavaScript).
- `manifest.webmanifest`, `icon.svg`: installazione come app.
