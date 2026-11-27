# Diga dopo Diga

Puzzle di ingegneria fluviale per browser, pensato per il telefono in orizzontale.
La mappa è fatta di esagoni e riempie tutto lo schermo: da ogni casella ci si muove in sei direzioni.
Sei un castoro ingegnere: rosicchi alberi, costruisci dighe, scavi canali e porti
l'acqua al livello giusto per la tana prima dell'alba, tenendo d'occhio il lupo.

## Livelli

Trentatré livelli: quattro stagioni, "Il grande fiume", "La valle dei lupi" e "La tana". La stagione cambia i colori della mappa e l'atmosfera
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
| 26 | La valle dei lupi | Il lupo affamato | Il lupo ti insegue ovunque sulla terra |
| 27 | La valle dei lupi | Il lago dell'esca | Attirare il lupo dalla parte sbagliata del lago |
| 28 | La valle dei lupi | Il canale di fuga | Il lupo si mette davanti al canale |
| 29 | La valle dei lupi | Due lupi, una valle | Due lupi liberi, il fiume come muro |
| 30 | La valle dei lupi | La valle allagata | Gran finale: due dighe a livelli diversi |
| 31 | La tana | La stanza bagnata | Vasi comunicanti: scavare una soglia sposta l'acqua |
| 32 | La tana | Vasi comunicanti | Tappare l'ingresso collegato allo stagno |
| 33 | La tana | La dispensa | Rami sott'acqua, letto all'asciutto |

### Dentro la tana

Si gioca nelle stanze della tana. Qui l'acqua non arriva da una sorgente: ogni casella ne contiene
una quantità e il volume totale si conserva. L'acqua collegata sta allo stesso livello (vasi
comunicanti) e passa una soglia solo se la sua superficie è più alta. Scavare una soglia o
smontare un tappo la fa scendere verso le stanze più basse; un tronco (diga) fa da tappo.
Se c'è un ingresso, è collegato allo stagno fuori, che tiene fisso il livello: finché è aperto,
tutto ciò che è collegato all'ingresso resta a quel livello.

- **Letto** (trucioli chiari, bollino zZ): deve restare asciutto.
- **Dispensa** (cerchi tratteggiati, bollino con il conto): i rami contano solo se stanno sott'acqua.
- In una casella si possono ammucchiare più tronchi; se ne trasporta uno alla volta.

### Il lupo

Il lupo si muove ovunque sulla terra asciutta e sul ghiaccio. Nell'acqua bassa che scorre entra
solo per attraversarla o per prenderti; nell'acqua profonda (laghi, stagni, canali allagati) mai.
Ogni ora fa un passo lungo la strada più breve verso il castoro; se il castoro è al sicuro (acqua
profonda o sotto il ghiaccio), va sulla riva asciutta più vicina e lo aspetta. Se ti è accanto e non
sei al sicuro, sei preso. Il colpo di coda (dall'acqua, costa 1 ora) lo rimanda nella sua tana per 3 ore. Dove c'è il lupo non si scava.
I lupi non si sovrappongono: un lupo non entra nella casella di un altro, e ognuno ha la sua tana.

### Regole dell'acqua

- **Corrente:** un tronco posato dove l'acqua scorre va a valle di 2 caselle all'ora.
  Si ferma in acqua ferma (stagni, laghetti), contro una diga o un altro tronco.
  Se esce dalla mappa è perso. Posare (F) non costa ore.
- **Laghetti** (ninfee): muoversi dentro un laghetto costa 0 ore, anche con un tronco.
  Se non passano ore, anche i lupi restano fermi.

## Comandi

- **Telefono:** scorri il dito sulla mappa in una delle sei direzioni per fare un passo
  (o tocca una casella vicina).
  Le azioni sono i pulsanti tondi in basso a destra: quello grande cambia disegno secondo
  cosa puoi fare (incisivi, tronchi, diga, fango, pala…); attorno ci sono la tromba per
  battere la coda, la clessidra per aspettare, la freccia circolare per girarsi
  (gratis, una faccia in senso orario: serve a scegliere dove costruire) e il tronco per posare.
- **Tane:** sopra ogni tana da 1 a 3 gocce indicano la profondità richiesta; si riempiono
  di blu quando l'acqua ci arriva, diventano rosse se è troppa.
- **Tastiera:** Q (alto-sinistra), E (alto-destra), A (sinistra), D (destra), Z (basso-sinistra),
  C (basso-destra); le frecce su/giù vanno in diagonale dal lato verso cui guardi.
  Spazio/Invio azione, F posa, V girati, T coda, X aspetta, U annulla, R ricomincia, M musica, H suggerimento.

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
- `tools/viz.js`: mostra un livello in testo, mossa per mossa.
- `manifest.webmanifest`, `icon.svg`: installazione come app.

## Aggiungere o modificare livelli

Ogni livello in `js/levels.js` ha una mappa delle quote (`h`), una mappa degli oggetti (`o`),
le ore disponibili, la soglia per le 3 stelle (`par`) e una soluzione scritta. Poi:

```bash
node tools/solve.js
```

La soglia `par` è il minimo di ore trovato; nel gioco le 3 stelle si ottengono con al massimo
`par + 2` ore, per lasciare spazio al ragionamento.

Per ogni livello lo strumento rigioca la soluzione scritta e cerca la soluzione più breve
possibile. Segnala livelli irrisolvibili, ore insufficienti o troppo abbondanti, e soglie da
3 stelle sbagliate. Con `--path` stampa la soluzione ottima; con dei numeri controlla solo quei
livelli (`node tools/solve.js --path 12 13`).

Nei livelli grandi, con molti scavi o con i lupi, le combinazioni sono troppe e la ricerca si ferma:
lì fa fede la soluzione scritta. Due aiuti per scriverla:

- `node tools/viz.js 27 "ne c nw e E"` mostra la mappa in testo mossa per mossa (castoro, lupi, acqua).
- `node tools/solve.js --path 13 --prefix "w e E se"` fa partire la ricerca dopo le mosse indicate.
- Simboli delle soluzioni: `e ne nw w sw se` passo nella direzione, la stessa in maiuscolo
  (`E NE …`) azione verso quella casella, `c` coda, `z` aspetta, `q` posa.
- Nei livelli con lo scavo, `solverDig` (solo per il risolutore) limita le caselle in cui provare a scavare.
