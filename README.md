# Diga dopo Diga

Puzzle di ingegneria fluviale per browser, pensato per il telefono in orizzontale.
Sei un castoro ingegnere: rosicchi alberi, costruisci dighe, scavi canali e porti
l'acqua al livello giusto per la tana prima dell'alba, tenendo d'occhio il lupo.

## Livelli

Venticinque livelli: quattro stagioni e il gruppo "Il grande fiume". La stagione cambia i colori della mappa e l'atmosfera
(lucciole, foglie, neve).

| # | Stagione | Nome | Novità |
|---|----------|------|--------|
| 1 | Primavera | La prima diga | La diga alza l'acqua |
| 2 | Primavera | Sigillare col fango | Il fango porta la diga da +1 a +2 |
| 3 | Primavera | Il legno galleggia | In acqua un tronco costa 1 ora a passo, sulla terra 2 |
| 4 | Primavera | Due famiglie | Abbassare l'acqua togliendo il fango |
| 5 | Primavera | Gradini | Una diga per ogni gradino del torrente |
| 6 | Estate | Il lupo | Pattuglia la riva; il colpo di coda lo fa scappare |
| 7 | Estate | Fango e zanne | Tutto insieme |
| 8 | Estate | Sassi nel fiume | Massi che non si possono attraversare |
| 9 | Estate | Due lupi | Un lupo per riva |
| 10 | Estate | Notte corta | Poche ore: conta l'ordine delle mosse |
| 11 | Autunno | Il canale | Scavare canali per far galleggiare il legno |
| 12 | Autunno | La pozza | Scavare per abbassare un lago |
| 13 | Autunno | Canale e lupo | Il canale come via di fuga |
| 14 | Autunno | Legno di recupero | Niente alberi: il legno viene dalle vecchie dighe |
| 15 | Autunno | Tre famiglie | Tre tane su tre gradini |
| 16 | Inverno | Inverno | Ghiaccio: sopra si cammina, sotto si nuota |
| 17 | Inverno | Lupi sul ghiaccio | Due lupi sul lago gelato |
| 18 | Inverno | La dispensa lontana | Lunghe nuotate sotto il ghiaccio |
| 19 | Inverno | Notte artica | Aspettare il momento giusto |
| 20 | Inverno | Il disgelo | Gran finale |
| 21 | Il grande fiume | Il fiume tortuoso | La corrente porta i tronchi a valle |
| 22 | Il grande fiume | Laghetti | Nei laghetti muoversi costa 0 ore |
| 23 | Il grande fiume | La rete | Senza diga il legno scivola via |
| 24 | Il grande fiume | L'ansa del lupo | Corrente, laghetto e lupo |
| 25 | Il grande fiume | Il grande fiume | Gran finale |

### Regole dell'acqua

- **Corrente:** un tronco posato dove l'acqua scorre va a valle di 2 caselle all'ora.
  Si ferma in acqua ferma (stagni, laghetti), contro una diga o un altro tronco.
  Se esce dalla mappa è perso. Posare (Q) non costa ore.
- **Laghetti** (ninfee): muoversi dentro un laghetto costa 0 ore, anche con un tronco.
  Se non passano ore, anche i lupi restano fermi.

## Comandi

- **Telefono:** croce direzionale a sinistra, tasto Azione al centro. Puoi anche
  toccare una casella vicina per girarti o muoverti, e il castoro per l'azione.
- **Tastiera:** frecce o WASD (la prima pressione gira, la seconda muove),
  Spazio/E azione, Q posa, C coda, X aspetta, Z annulla, R ricomincia, M musica, H suggerimento.

## Aiuti

- **Fumetti passo passo** in tutti i livelli: spiegano l'idea chiave e cerchiano le caselle giuste.
- **Suggerimento** (lampadina o tasto H): disegna sulla mappa le prossime 4 mosse numerate.
  Segue la soluzione scritta del livello; se hai fatto mosse diverse cerca come ricollegarti.
  Se le ore rimaste non bastano più, dice quante mosse annullare.
- **Freccia bianca** sul punto da cui l'acqua esce da ogni lago.
- **Anteprima dello scavo**: quota prima e dopo, e come cambia il lago.

## Audio

Musica ed effetti sono generati dal browser (Web Audio API), senza file audio.
Ogni stagione ha la sua musica, che varia un po' a ogni giro; in gioco c'è il fruscio
dell'acqua e un battito cardiaco quando un lupo è vicino e sei all'asciutto.
Musica e suoni si accendono e spengono separatamente (la scelta resta salvata).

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

- `index.html`, `style.css`: pagina e stile.
- `js/levels.js`: i livelli (mappe, obiettivi, testi, una soluzione per ciascuno).
- `js/engine.js`: le regole del gioco, senza grafica.
- `js/game.js`: disegno, animazioni e comandi.
- `js/intro.js`: le animazioni delle schede tutorial.
- `js/audio.js`: musica ed effetti sonori.
- `tools/solve.js`: controlla i livelli (vedi sotto).
- `manifest.webmanifest`, `icon.svg`: installazione come app.

## Aggiungere o modificare livelli

Ogni livello in `js/levels.js` ha una mappa delle quote (`h`), una mappa degli oggetti (`o`),
le ore disponibili, la soglia per le 3 stelle (`par`) e una soluzione scritta. Poi:

```bash
node tools/solve.js
```

Per ogni livello lo strumento rigioca la soluzione scritta e cerca la soluzione più breve
possibile. Segnala livelli irrisolvibili, ore insufficienti o troppo abbondanti, e soglie da
3 stelle sbagliate. Con `--path` stampa la soluzione ottima; con dei numeri controlla solo quei
livelli (`node tools/solve.js --path 12 13`).

Nei livelli con molti scavi o più lupi le combinazioni sono troppe e la ricerca si ferma:
lì fa fede la soluzione scritta.
