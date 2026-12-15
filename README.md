# Diga dopo Diga

Puzzle di ingegneria fluviale per browser, pensato per il telefono in orizzontale.
La mappa è fatta di esagoni e riempie tutto lo schermo: da ogni casella ci si muove in sei direzioni.
Sei un castoro ingegnere: rosicchi alberi, costruisci dighe, scavi canali e porti
l'acqua al livello giusto per la tana prima dell'alba, tenendo d'occhio il lupo.

## Livelli

Cinquanta livelli in un'unica lista. I primi 10 insegnano un concetto alla volta (diga, fango, trasporto,
scavo, tana, lupo, corrente, laghetti, ghiaccio, cuccioli); dopo, all'aperto e dentro la tana si mescolano
e diventano via via più complessi. Dal 20 in poi ogni livello chiede più cose insieme:
dighe, scorte, cuccioli da salvare, ospiti da far entrare, e cinque livelli giocati sia fuori sia dentro la tana. La stagione cambia i colori della mappa e l'atmosfera (lucciole, foglie, neve).

| # | Dove | Nome | Novità |
|---|------|------|--------|
| 1 | Primavera | La prima diga | La diga |
| 2 | Primavera | Sigillare col fango | Il fango |
| 3 | Primavera | Il legno galleggia | Galleggiare |
| 4 | Primavera | Il primo canale | Scavare |
| 5 | Tana | La stanza bagnata | L'acqua scende |
| 6 | Estate | Il lupo | Il lupo |
| 7 | Primavera | La corrente | La corrente |
| 8 | Estate | Laghetti | Le ninfee |
| 9 | Inverno | Sotto il ghiaccio | Il ghiaccio |
| 10 | Estate | A scuola! | I cuccioli + ospiti |
| 11 | Fuori e dentro | Entra nella tana | Dentro e fuori |
| 12 | Tana | Piove nella tana | Il tappo |
| 13 | Tana | Due pozzi | Vasi comunicanti |
| 14 | Primavera | Gradini | Due dighe |
| 15 | Primavera | Due famiglie | Il livello giusto |
| 16 | Estate | Il lupo affamato | Il lupo libero |
| 17 | Tana | La dispensa | Rami sott'acqua |
| 18 | Autunno | La pozza | Abbassare il lago |
| 19 | Estate | L'ansa del lupo | Corrente e lupo |
| 20 | Estate | Fango e zanne | Tutto insieme + ospiti |
| 21 | Primavera | Il fiume tortuoso | La corrente |
| 22 | Estate | Gli ospiti | Altri castori + ospiti |
| 23 | Tana | La piena | I cuccioli |
| 24 | Estate | Sassi nel fiume | I massi |
| 25 | Fuori e dentro | Dentro e fuori | Gran finale |
| 26 | Estate | Il lago dell'esca | Attirare il lupo + ospiti |
| 27 | Inverno | Inverno | Il ghiaccio |
| 28 | Tana | Rami e verdure | Due dispense |
| 29 | Autunno | Legno di recupero | Riciclare + ospiti |
| 30 | Autunno | Tre famiglie | Tre gradini + ospiti |
| 31 | Tana | Il nido | Tappa la galleria |
| 32 | Estate | Notte corta | Poche ore + ospiti |
| 33 | Fuori e dentro | Prima la famiglia | Dentro e fuori |
| 34 | Estate | Due lupi | Due lupi + ospiti |
| 35 | Autunno | Ospiti in pericolo | Ospiti e due lupi + ospiti |
| 36 | Tana | Lo scolo | Cuccioli e pozzo |
| 37 | Inverno | Lupi sul ghiaccio | Due lupi |
| 38 | Inverno | Notte artica | Aspettare |
| 39 | Tana | Pioggia sulla dispensa | Tappo e dispensa |
| 40 | Autunno | Il canale di fuga | Canale e lupo libero |
| 41 | Fuori e dentro | Le scorte d'autunno | Diga, fango e dispense |
| 42 | Autunno | Il canale | I canali |
| 43 | Autunno | Due lupi, una valle | Due lupi liberi + ospiti |
| 44 | Inverno | La dispensa lontana | Lunghe nuotate |
| 45 | Autunno | La rete | Fermare il legno + ospiti |
| 46 | Autunno | Canale e lupo | Canali e lupo |
| 47 | Primavera | Il disgelo | Gran finale + ospiti |
| 48 | Primavera | La valle allagata | Gran finale + ospiti |
| 49 | Primavera | Il grande fiume | Gran finale |
| 50 | Fuori e dentro | Notte di piena | Salva tutti + ospiti |

### Dentro la tana

La tana si vede in sezione, tagliata a metà: in alto il prato con l'ingresso, sotto terra le stanze.
Ogni casella vuota contiene da 0 a 1 d'acqua e il volume totale si conserva. L'acqua cade verso
il basso, riempie prima le caselle più basse e, nelle stanze collegate, sale allo stesso livello
(vasi comunicanti); non scavalca una soglia più alta della sua superficie.

- **Scavare** apre la terra; un **ramo** posato in una galleria la tappa (si può togliere).
- **Il castoro** cammina solo dove poggia su qualcosa (le gallerie a zig-zag si risalgono) e nuota
  nell'acqua alta almeno mezza casella; se il pavimento sparisce, cade.
- **Piena:** in alcuni livelli ogni ora entra acqua dall'ingresso (il numero sull'ingresso dice
  quanta ne manca). Si vince solo quando è finita, oppure quando non può più arrivare ai letti.
- **Letto** (trucioli chiari, bollino zZ): deve restare asciutto.
- **Cuccioli:** vanno portati uno alla volta su un letto asciutto; non devono mai bagnarsi
  (con un cucciolo in bocca non si nuota).
- **Dispensa dei rami** (cerchi): i rami contano solo sott'acqua.
- **Dispensa delle verdure** (quadrati verdi): le verdure contano solo all'asciutto; in acqua vanno a fondo.
- In una casella si possono ammucchiare più oggetti; se ne trasporta uno alla volta.
- **Dentro e fuori:** nell'ultimo livello fuori si gioca dall'alto e dentro la tana di lato. Per entrare,
  dall'acqua girati verso la tana e premi Azione; per uscire, dall'ingresso premi Azione. La vista cambia con
  una transizione. La profondità dell'acqua fuori, sulla tana, decide il livello dell'acqua dentro:
  l'ingresso (arco tratteggiato) deve stare sott'acqua e il letto all'asciutto. Rami e verdure portati dentro
  vanno nelle dispense.

### Cuccioli e ospiti

In alcuni livelli dei cuccioli vanno a scuola, o dei castori ospiti vogliono entrare nella tua tana.
Nuotano da soli verso la meta, una casella all'ora, solo nell'acqua. Nell'acqua bassa non passano accanto
a un lupo sveglio: si fermano e aspettano (tre puntini). Se vengono presi la partita finisce. Aiutali
rendendo l'acqua profonda con una diga, scavando un passaggio o battendo la coda. La clessidra fa passare il tempo.

### Verdure

In alcuni livelli all'aperto ci sono ciuffi di giunchi: si raccolgono in 1 ora, si trasportano senza
fatica e si consegnano in tana come i tronchi (contano per le scorte), ma non servono per le dighe.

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
  Spazio/Invio azione, F posa, V girati, T coda, X aspetta, R ricomincia, M musica, H suggerimento.

## Tutorial e sblocco dei livelli

- La prima volta che premi **Gioca** parte un breve tutorial a schede che spiega le azioni
  (muoversi, il pulsante grande, girarsi, posare, coda, aspettare, acqua e dighe, aiuti e stelle).
  Si rivede quando vuoi con il pulsante **?** della schermata iniziale.
- Un livello si sblocca con **almeno 2 stelle nel livello precedente**, oppure con **almeno 5 stelle
  in tutto negli ultimi 3 livelli**. I livelli bloccati hanno un lucchetto.

## Aiuti

- **Fumetti passo passo:** compaiono solo quando premi la lampadina, insieme alle prossime mosse disegnate sulla mappa.
- **Suggerimento** (lampadina o tasto H): disegna sulla mappa le prossime 4 mosse numerate.
  Segue la soluzione scritta del livello; se hai fatto mosse diverse cerca come ricollegarti.
  Se le ore rimaste non bastano più, suggerisce di ricominciare. Non si può annullare una mossa: si ricomincia da capo.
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

## App Android

Il gioco è anche un'app Android (Capacitor, cartella `android/`, package `app.digadopodiga.gioco`), in orizzontale
e a schermo intero, con tutti i file dentro: funziona senza internet (anche i caratteri sono inclusi, in `fonts/`).
Nell'app: tasto indietro (chiude la finestra, poi torna ai livelli, poi riduce l'app), vibrazione nativa,
musica in pausa quando l'app va in secondo piano.

- **APK di prova:** GitHub → Actions → *App Android* → ultima esecuzione → Artifacts → `diga-debug-apk`.
- **AAB per Google Play:** crea una chiave (`keytool -genkeypair -v -keystore app.keystore -alias diga -keyalg RSA -keysize 2048 -validity 10000`)
  e aggiungi in Settings → Secrets and variables → Actions i segreti `APP_KEYSTORE_BASE64` (`base64 -w0 app.keystore`),
  `APP_KEYSTORE_PASSWORD`, `APP_KEY_ALIAS`, `APP_KEY_PASSWORD`. Dalla build successiva c'è anche `diga-release-aab`.
- **Privacy:** `privacy.html` (italiano e inglese, collegata dalla schermata iniziale). Prima di pubblicare completa nome ed email evidenziati in giallo.
  Su Google Play usa `https://j0jofra.github.io/dam-after-dam/privacy.html` come URL dell'informativa.
- **Sicurezza dei dati (Play Console):** «La tua app raccoglie o condivide dati utente?» → **No**. Nessun annuncio, nessun acquisto in-app.
  Pubblico: tutte le età va bene (nessun dato raccolto); se scegli anche fasce sotto i 13 anni, Google applica le norme Famiglie, già rispettate perché non ci sono annunci né SDK di terze parti.
- In locale: Node 24, JDK 21, Android Studio → `npm ci && npm run sync && npx cap open android`.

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
- `js/native.js`: funzioni dell'app Android (nel browser non fa nulla).
- `fonts/`: caratteri inclusi (Bricolage Grotesque, Atkinson Hyperlegible, licenza SIL OFL).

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
