/* Diga dopo Diga — livelli.
   h: quote del terreno (una cifra per casella).
   o: oggetti. T albero, L tana, B castoro, S sorgente, M fango, D diga, E diga sigillata, l tronco, O buco nel ghiaccio, R masso, P laghetto.
   ranges: per ogni tana (in ordine di lettura) il livello d'acqua accettato [min,max], oppure null se non conta.
   stock: tronchi da portare nella tana. wolves: lupi, con la tana (den) e la posizione di partenza (at). Si muovono ovunque sulla terra.
   solution: una soluzione valida (e w ne nw se sw muovi, E W NE NW SE SW azione in quella direzione, c coda, z aspetta, q posa).
   Controlla sempre con:  node tools/solve.js */
"use strict";

function X(s,x,y){ return y*s.W+x; }
function findItem(s){ return s.item.findIndex(function(v){ return v>0; }); }
function damCount(s){ return s.dam.filter(function(d){ return d>0; }).length; }
function damMax(s){ return Math.max.apply(null, s.dam); }
function firstDam(s){ return s.dam.findIndex(function(d){ return d>0; }); }

var SEASONS = {
  spring: { name:"Primavera" },
  summer: { name:"Estate" },
  autumn: { name:"Autunno" },
  winter: { name:"Inverno" },
  lodge: { name:"La tana" }
};

// Gruppi della schermata dei livelli
var GROUPS = [
  { name:"", season:"spring", from:0, to:49 }
];

var LEVELS = [
  {
    id:"prima-diga", season:"spring", name:"La prima diga", tag:"La diga", hours:11, par:7, face:"right",
    intro:{ kind:"dam", title:"Novità: la diga", text:"È primavera e hai trovato il posto giusto per la tua prima tana. Manca solo l'acqua: una diga ferma il ruscello e il livello sale dietro di lei, fino a nascondere l'ingresso ai predatori." },
    goal:"Porta l'acqua della tana a livello 1 o 2: rosicchia l'albero e costruisci una diga a valle della tana.",
    fact:"I castori costruiscono dighe per alzare l'acqua: l'ingresso della tana resta sott'acqua e i predatori non riescono a entrare. I loro incisivi sono arancioni perché contengono ferro, che li rende più duri.",
    h:["3333333333","3222222223","3222022223","0000000000","3222222223","3222222223","3333333333"],
    o:["..........",".....B.T..","....L.....","S.........","..........","..........",".........."],
    ranges:[[1,2]],
    solution:"e E E sw SE",
    coach:[
      { t:"Scorri il dito in una delle sei direzioni, o tocca una casella vicina (sul computer: Q E A D Z C). Raggiungi l'albero.", at:function(s){ return X(s,6,1); }, done:function(s){ return (s.bx===6&&s.by===1)||s.obj[X(s,7,1)]!=="tree"; } },
      { t:"Girati verso l'albero e premi il pulsante grande in basso a destra: gli incisivi lo rosicchiano.", at:function(s){ return X(s,7,1); }, done:function(s){ return s.obj[X(s,7,1)]!=="tree"; } },
      { t:"Raccogli il tronco.", at:findItem, done:function(s){ return s.carry==="log"||damCount(s)>0; } },
      { t:"Portalo sulla riva e costruisci la diga nel ruscello, più a valle della tana (a destra).", at:function(s){ return X(s,6,3); }, done:function(s){ return damCount(s)>0; } },
      { t:"Guarda l'acqua salire dietro la diga fino a coprire l'ingresso della tana.", at:function(s){ return s.lodges[0].i; }, done:function(){ return false; } }
    ]
  },
  {
    id:"fango", season:"spring", name:"Sigillare col fango", tag:"Il fango", hours:20, par:15, face:"right",
    intro:{ kind:"mud", title:"Novità: il fango", text:"La tana dei vicini è più in alto e un tronco da solo non basta. Una diga di tronchi alza l'acqua di 1; sigillata col fango, di 2. Il fango sta sull'altra riva." },
    goal:"Acqua a livello 2 o 3: costruisci la diga e sigillala col fango.",
    fact:"Per sigillare le dighe i castori usano fango e sassi, che trasportano stretti tra le zampe anteriori e il petto. Di notte riparano ogni falla appena sentono il rumore dell'acqua che scorre.",
    h:["44444444444","43333333334","43331333334","00000000000","43333333334","43333333334","44444444444"],
    o:["...........","..B.....T..","....L......","S..........","...........",".......M...","..........."],
    ranges:[[2,3]],
    solution:"e e e e e E E sw SE se sw SE NE",
    coach:[
      { t:"Prima costruisci una diga di tronchi, come nel livello 1.", at:function(s){ return s.obj[X(s,8,1)]==="tree"?X(s,8,1):findItem(s)>=0?findItem(s):X(s,7,3); }, done:function(s){ return damCount(s)>0; } },
      { t:"Una diga di tronchi alza l'acqua di 1: non basta. Cammina sulla diga per attraversare e prendi il fango.", at:function(s){ return X(s,7,5); }, done:function(s){ return s.carry==="mud"||damMax(s)>=2; } },
      { t:"Girati verso la diga e sigillala col fango: +2.", at:firstDam, done:function(s){ return damMax(s)>=2; } }
    ]
  },
  {
    id:"galleggia", season:"spring", name:"Il legno galleggia", tag:"Galleggiare", hours:26, par:19, face:"down",
    intro:{ kind:"float", title:"Novità: il legno galleggia", text:"Qui il ruscello è largo due caselle e gli alberi sono lontani. Sulla terra trascinare un tronco costa 2 ore a passo; in acqua galleggia e ne costa 1." },
    goal:"Costruisci due dighe, una sopra l'altra, portando i tronchi a nuoto.",
    fact:"Sulla terraferma il castoro è lento e goffo, in acqua è agilissimo. Per questo trasporta il legno a nuoto, e a volte scava canali apposta per farlo galleggiare fino al cantiere.",
    h:["4444444444444","4333333333334","4333333303334","0000000000000","4000000000000","4333333333334","4333333333334","4444444444444"],
    o:[".............","..B..........","..TT....L....","S............",".............",".............",".............","............."],
    ranges:[[1,2]],
    solution:"SW sw se NW e E NW NW q e e W e e SE SW E",
    coach:[
      { t:"Rosicchia l'albero e raccogli il tronco.", at:function(s){ return X(s,2,2); }, done:function(s){ return s.carry==="log"||damCount(s)>0; } },
      { t:"Entra subito in acqua: nuotando il tronco costa 1 ora per casella invece di 2.", at:function(s){ return X(s,2,3); }, done:function(s,w){ return (s.carry==="log"&&w.wet[X(s,s.bx,s.by)])||damCount(s)>0; } },
      { t:"Servono due dighe, una sopra l'altra, a valle della tana. Il secondo albero si può rosicchiare direttamente dall'acqua.", at:function(){ return -1; }, done:function(s){ return damCount(s)>=2; } }
    ]
  },
  {
    id:"primo-canale", season:"spring", name:"Il primo canale", tag:"Scavare", hours:10, par:5, face:"w", dig:true, solverDig:[[4,3],[5,3],[6,3],[7,3]],
    intro:{ kind:"canal", title:"Novità: scavare", text:"Una famiglia ha costruito la tana in una conca rimasta all'asciutto. Scavando, la terra scende di un gradino (1 ora): quando finisce sotto l'acqua vicina, l'acqua entra." },
    goal:"Scava un passaggio dal fiume fino alla conca della tana.",
    fact:"Le zampe posteriori del castoro sono palmate come quelle di un'anatra: sott'acqua spingono, mentre la coda piatta fa da timone.",
    h:["4444444444444","4333333333334","2222222222222","4333333333334","4333311133334","4333333333334","4444444444444"],
    o:[".............",".............","S............",".............","......L......","..........B..","............."],
    ranges:[[2,2]],
    solution:"w w nw NW NW",
    coach:[
      { t:"Vai nella conca accanto alla tana e scava la riva verso il fiume. Una volta non basta: la terra deve scendere sotto l'acqua.", at:function(s){ return [X(s,6,3),X(s,7,3)]; }, done:function(s){ return s.h[X(s,6,3)]<=1 || s.h[X(s,7,3)]<=1; } }
    ]
  },
  {
    id:"stanza-bagnata", season:"lodge", name:"La stanza bagnata", tag:"L'acqua scende", hours:7, par:3, face:"w", inside:true,
    intro:{ kind:"vessels", title:"Novità: dentro la tana", text:"La piena è entrata nella tana e ha bagnato il letto. Qui la vedi di lato: l'acqua cade verso il basso e tra stanze collegate si mette allo stesso livello. Ti muovi solo dove hai qualcosa sotto le zampe, o nuotando; la terra marrone si scava, la roccia grigia no." },
    goal:"Asciuga il letto: scava il pavimento sopra una stanza vuota abbastanza grande per tutta l'acqua.",
    fact:"Dentro la tana i castori dormono su un ripiano sopra il livello dell'acqua, coperto di trucioli di legno che asciugano il pelo.",
    o:["%%%%%S%%%%%","%%%%%.%%%%%","%BZZ...%%%%","%%%%%%%%%%%","%..%.....%%","%%%%......%","%%%%%%%%%%%"],
    water:["","","~~~~~~~","","","",""],
    solution:"e e SE",
    coach:[
      { t:"Qui vedi la tana di lato: ti muovi solo dove hai qualcosa sotto le zampe, oppure nuotando. La terra marrone si scava, la roccia grigia no.", at:function(){ return -1; }, done:function(s){ return s.hours<7; } },
      { t:"La buca a sinistra è piccola: tiene solo due caselle d'acqua. Scava il pavimento sopra la stanza grande.", at:function(s){ return [X(s,3,3),X(s,4,3)]; }, done:function(s){ return s.obj[X(s,3,3)]!=="earth" || s.obj[X(s,4,3)]!=="earth"; } }
    ]
  },
  {
    id:"lupo", season:"summer", name:"Il lupo", tag:"Il lupo", hours:13, par:9, face:"up",
    intro:{ kind:"wolf", title:"Novità: il lupo e il colpo di coda", text:"D'estate un lupo gira lungo il ruscello. Ogni ora fa un passo verso di te, anche nell'acqua bassa: solo l'acqua profonda lo ferma. Dall'acqua batti la coda e scapperà nella sua tana per 3 ore." },
    goal:"Acqua a livello 1 o 2. L'unico albero è sulla riva del lupo: spaventalo, poi costruisci la diga.",
    fact:"Quando un castoro avverte un pericolo, batte la coda piatta sull'acqua. Il colpo rimbomba e avvisa tutta la famiglia, che si tuffa. I suoi nemici principali sono lupi, linci, coyote e orsi.",
    h:["444444444444","433333333334","433333333334","433333333334","433033333334","000000000000","433333333334","444444444444"],
    o:["............","............","......T.....","............","...L........","S.....B.....","............","............"],
    ranges:[[1,2]],
    wolves:[{ den:[10,1], at:[6,3] }],
    solution:"c nw ne NW NW sw SE",
    coach:[
      { t:"Il lupo fa un passo verso di te per ogni ora. Le caselle rosse sono pericolose. Il ruscello qui è basso: il lupo può raggiungerti anche in acqua. Batti la coda per spaventarlo.", at:function(s){ return X(s,s.bx,s.by); }, done:function(s){ return s.flags.slapped||s.obj[X(s,6,2)]!=="tree"; } },
      { t:"Hai 3 ore prima che esca dalla tana. Sali sulla riva, rosicchia l'albero e prendi il tronco.", at:function(s){ return X(s,6,2); }, done:function(s){ return s.carry==="log"||damCount(s)>0; } },
      { t:"Torna in acqua e costruisci la diga a valle della tana.", at:function(s){ return X(s,7,5); }, done:function(){ return false; } }
    ]
  },
  {
    id:"corrente", season:"spring", name:"La corrente", tag:"La corrente", hours:18, par:12, face:"w", stock:1,
    intro:{ kind:"drift", title:"Novità: la corrente", text:"Gli alberi buoni crescono a monte, la tana è giù nello stagno. Un tronco posato dove l'acqua scorre viaggia da solo, due caselle all'ora, e si ferma nell'acqua ferma. Posare non costa ore." },
    goal:"Porta un tronco alla tana: affidalo alla corrente e raggiungilo dalla scorciatoia.",
    fact:"I castori sfruttano la corrente: tagliano i rami a monte e li lasciano scendere fino alla diga, dove l'acqua ferma li trattiene.",
    h:["44444444444","22222222223","43333333323","43333333323","43333333323","41113333323","21112222223","44444444444"],
    o:["...........","S..........","........T..",".......B...","...........","...........","..L........","..........."],
    ranges:[null],
    solution:"NE NE sw sw sw w w w W",
    coach:[ { t:"Rosicchia l'albero, prendi il tronco e posalo nel fiume: scenderà da solo fino allo stagno.", at:function(s){ return X(s,8,2); }, done:function(s){ return s.stock>0; } } ]
  },
  {
    id:"laghetti", season:"summer", name:"Laghetti", tag:"Le ninfee", hours:14, par:9, face:"up", stock:2,
    intro:{ kind:"pond", title:"Novità: i laghetti", text:"Nel laghetto delle ninfee l'acqua è calma: nuotare qui non costa ore, e se il tempo non passa anche il lupo resta fermo. Al posto dei tronchi vanno bene anche le verdure: i giunchi si raccolgono in un'ora e non pesano." },
    goal:"Porta in tana 2 tronchi o verdure.",
    fact:"Le ninfee crescono nell'acqua calma degli stagni dei castori. Le loro radici sono uno dei cibi preferiti dei castori in estate.",
    h:["4444444444444","4222222222224","4222222222224","4200000000024","1100000000011","4200000000024","4222222222224","4222222222224","4444444444444"],
    o:[".............",".....T...T...",".............","..PPPPPPPPP..","S.PLPPPPPPP..","..PPPPPPPPP..","..V..........","......B......","............."],
    ranges:[null],
    wolves:[{ den:[11,1], at:[8,2] }],
    solution:"ne nw nw nw w sw sw sw W ne NW ne ne ne NE NE sw w SW",
    coach:[
      { t:"Nel laghetto muoversi costa 0 ore e, se non passa tempo, il lupo resta fermo. Avvicinati all'albero passando dal laghetto.", at:function(s){ return X(s,5,3); }, done:function(s){ return s.obj[X(s,5,1)]!=="tree"; } },
      { t:"Prima di uscire batti la coda dal laghetto: il lupo scappa e hai 3 ore per rosicchiare e tornare.", at:function(s){ return X(s,5,2); }, done:function(s){ return s.stock>0; } },
      { t:"Fai lo stesso con l'altro albero.", at:function(s){ return X(s,9,1); }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"ghiaccio", season:"winter", name:"Sotto il ghiaccio", tag:"Il ghiaccio", hours:19, par:13, face:"e", winter:true, stock:1,
    intro:{ kind:"ice", title:"Novità: il ghiaccio", text:"Il primo inverno: il lago è gelato. Sopra il ghiaccio cammini come sulla terra; sotto nuoti, ma entri ed esci solo dai buchi. Con il terreno gelato le dighe non si costruiscono." },
    goal:"Porta un tronco alla tana nuotando sotto il ghiaccio.",
    fact:"D'inverno i castori non vanno in letargo: nuotano sotto il ghiaccio fino alla dispensa vicino alla tana.",
    h:["4444444444444","4333333333334","4330000000334","1100000000011","4330000000334","4333333333334","4444444444444"],
    o:[".............","..T..........",".............","S..O....L....",".............",".....B.......","............."],
    ranges:[null],
    solution:"nw nw nw w NW NW se e e e e E",
    coach:[ { t:"Prendi il tronco, poi entra nel buco nel ghiaccio e nuota sotto fino alla tana.", at:function(s){ return [X(s,2,1),X(s,3,3)]; }, done:function(s){ return s.stock>0; } } ]
  },
  {
    id:"scuola", season:"summer", name:"A scuola!", tag:"I cuccioli", hours:23, par:11, face:"w",
    intro:{ kind:"school", title:"Novità: i cuccioli vanno a scuola", text:"Primo giorno di scuola! I due cuccioli nuotano da soli verso la tana con la bandierina, una casella all'ora. Nell'acqua profonda passano; in quella bassa vicino al lupo si fermano ad aspettare. Con la clessidra fai passare il tempo." },
    goal:"Porta i cuccioli a scuola: rendi profondo il fiume o tieni lontano il lupo.",
    fact:"I piccoli di castoro restano con i genitori per due anni: imparano a costruire guardando gli adulti e aiutando con i lavori più semplici.",
    h:["4444444444444","4333333333334","4113333333334","2112222222222","4113333333334","4333333333334","4444444444444"],
    o:[".............","...........T.","..L.......Y..","S...........",".........B...","......T......","............."],
    wolves:[{ den:[3,6], at:[6,4] }],
    kids:[{ at:[1,2], to:[10,2] },{ at:[2,4], to:[10,2] }],
    solution:"nw c w w c sw SE SE q e z",
    coach:[
      { t:"Il lupo è accanto al fiume, dove l'acqua è bassa: i cuccioli non passano. Costruisci una diga a valle della scuola per rendere il fiume profondo.", at:function(s){ return [X(s,11,3),X(s,11,1)]; }, done:function(s){ return damCount(s)>0; } }
    ]
  },
  {
    id:"entra", season:"summer", name:"Entra nella tana", tag:"Dentro e fuori", hours:14, par:9, face:"e", solverDig:[], ranges:[],
    intro:{ kind:"both", title:"Novità: entrare nella tana", text:"La dispensa è dentro la tana. Dall'acqua girati verso la tana e premi Azione: entri, e la vista passa di lato. Per uscire torna all'ingresso e premi di nuovo Azione." },
    goal:"Raccogli le verdure e mettile nella dispensa asciutta (il quadrato verde).",
    fact:"La tana è un cumulo di rami e fango in mezzo allo stagno: la stanza è sopra l'acqua, gli ingressi sotto.",
    h:["44444444444","43333333334","43311111334","22211111222","43311111334","43333333334","44444444444"],
    o:["...........","...........","...........","S....L.....","...........","..V..B.....","..........."],
    lodgeIn:{ veg:1, o:["#######","#%%%%%#","#GZ.%%#","#%%U%%#"] },
    solution:"w w W ne ne E nw w w q",
    coach:[ { t:"Raccogli i giunchi, poi tuffati nello stagno, girati verso la tana e premi Azione per entrare.", at:function(s){ return [X(s,2,5),s.lodges[0].i]; }, done:function(s){ return false; } } ]
  },
  {
    id:"tappo", season:"lodge", name:"Piove nella tana", tag:"Il tappo", hours:9, par:4, face:"w", inside:true, inflow:1, flood:12,
    intro:{ kind:"plug", title:"Novità: la piena dall'ingresso", text:"Fuori diluvia e l'acqua entra dall'ingresso in alto: il numero dice quante ore di pioggia mancano. Un ramo in una galleria fa da tappo. L'ordine conta: se apri il pozzo prima di tappare, la pioggia lo riempie." },
    goal:"Asciuga il letto: tappa l'ingresso col ramo, poi scava verso il pozzo.",
    fact:"Le tane dei castori hanno un camino d'aria in cima, coperto di rami e fango: d'inverno si vede il vapore uscire quando fa molto freddo.",
    o:["%%%%%S%%%%%","%%%%%.%%%%%","%ZZZ..lB%%%","%%%%%%%%%%%","%%%%....%%%","%%%%...%%%%","%%%%%%%%%%%"],
    water:["","","..~~~~~~","","","",""],
    solution:"w E NW SW",
    coach:[
      { t:"Prendi il ramo e tappa la galleria sopra di te, prima che entri altra pioggia.", at:function(s){ return [findItem(s),X(s,5,1)]; }, done:function(s){ return s.dam.some(function(d){ return d>0; }); } },
      { t:"Ora scava il pavimento: l'acqua già entrata scende nel pozzo.", at:function(s){ return [X(s,5,3),X(s,6,3)]; }, done:function(s){ return false; } }
    ]
  },
  {
    id:"due-pozzi", season:"lodge", name:"Due pozzi", tag:"Vasi comunicanti", hours:10, par:6, face:"w", inside:true,
    intro:{ kind:"vessels", title:"Sfida: due pozzi", text:"Stavolta il pavimento è di roccia e si scava solo in due punti. Sotto ci sono due pozzi, ma nessuno basta da solo: conta le caselle." },
    goal:"Asciuga il letto facendo scendere l'acqua nei pozzi.",
    fact:"Le tane hanno spesso più ingressi e gallerie: se l'acqua sale, i castori scavano o tappano per tenere asciutta la stanza.",
    o:["%%%%%S%%%%%","%%%%%.%%%%%","%ZZZ...B%%%","##%###%####","%%..%%..%%%","%%..%%..%%%","%%%%%%%%%%%"],
    water:["","","~~~~~~~~","","","",""], solverDig:[[2,3],[6,3]],
    solution:"w SE w w w SW",
    coach:[ { t:"Ogni pozzo tiene 4 caselle d'acqua, ma nel letto ce ne sono 7: apri tutti e due i pozzi.", at:function(s){ return [X(s,2,3),X(s,6,3)]; }, done:function(s){ return false; } } ]
  },
  {
    id:"gradini", season:"spring", name:"Gradini", tag:"Due dighe", hours:19, par:14, face:"up",
    intro:{ kind:null, title:"Sfida: i gradini", text:"Due famiglie abitano lo stesso ruscello, che scende a gradini. Ogni gradino ha bisogno della sua diga: l'acqua di un gradino non sale oltre la diga del gradino sotto." },
    goal:"Tana in alto a livello 3, tana in mezzo a livello 2: una diga per gradino.",
    fact:"Lungo lo stesso torrente una famiglia di castori può costruire una serie di dighe, una dopo l'altra. La diga di castori più lunga conosciuta, in Canada, supera gli 850 metri e si vede dai satelliti.",
    h:["5555555555555","5444433333335","5424433133335","2222211110000","5444433333335","5444433333335","5555555555555"],
    o:[".............","........T....","..L....L.....","S............","....T.B......",".............","............."],
    ranges:[[3,3],[2,2]],
    solution:"w W W ne W e e e nw NE NE SE",
    coach:[
      { t:"Ogni gradino del torrente ha la sua diga. Per la tana in alto costruisci sul gradino alto (quota 2), più a valle della tana: l'albero a sinistra è il più vicino.", at:function(s){ return [X(s,4,4),X(s,4,3)]; }, done:function(s){ return damCount(s)>0; } },
      { t:"Ora la tana in mezzo: un'altra diga sul gradino medio (quota 1), più a valle di lei. Usa l'albero in alto.", at:function(s){ return [X(s,8,1),X(s,8,3)]; }, done:function(s){ return false; } }
    ]
  },
  {
    id:"due-famiglie", season:"spring", name:"Due famiglie", tag:"Il livello giusto", hours:24, par:18, face:"down",
    intro:{ kind:"level", title:"Novità: il livello giusto", text:"Una vecchia diga sigillata tiene l'acqua troppo alta e la tana a valle è allagata. Le dighe si possono anche disfare: a bocca vuota togli il fango (da +2 a +1), oppure smonti la diga e ti riprendi il tronco." },
    goal:"Tana a monte a livello 2 o 3, tana a valle esattamente a 1.",
    fact:"La tana ha una camera asciutta sopra il pelo dell'acqua. I castori regolano il livello di continuo: alzano la diga quando l'acqua cala e aprono varchi quando sale troppo.",
    h:["4444444444444","4333333333334","4331333330334","1111110000000","4333333333334","4333333333334","4333333333334","4444444444444"],
    o:[".............",".......B.....","...L.....L...","S..........E.",".............","....T........",".............","............."],
    ranges:[[2,3],[1,1]],
    solution:"e e e sw se E w w w sw w w w SE SE NE",
    coach:[
      { t:"La camera della tana a valle è allagata. Senza trasportare niente, girati verso la vecchia diga e togli il fango.", at:function(s){ return X(s,11,3); }, done:function(s){ return s.dam[X(s,11,3)]<2; } },
      { t:"Ora l'acqua della tana a monte è troppo bassa. Costruisci una diga tra le due tane.", at:function(s){ return s.obj[X(s,4,5)]==="tree"?X(s,4,5):findItem(s); }, done:function(){ return false; } }
    ]
  },
  {
    id:"affamato", season:"summer", name:"Il lupo affamato", tag:"Il lupo libero", hours:18, par:13, face:"up",
    intro:{ kind:"hunt", title:"Novità: il lupo ti insegue", text:"Questo lupo ha fame e non resta sulla sua riva: si muove ovunque sulla terra, un passo all'ora verso di te. Se sei in acqua profonda va sulla riva più vicina e ti aspetta. L'esagono rosso tratteggiato è il suo prossimo passo." },
    goal:"Acqua a livello 1 o 2. L'albero è lontano dal fiume, ma la tana del lupo è ancora più lontana.",
    fact:"Un lupo può percorrere decine di chilometri in una notte. I castori lo sanno: d'estate non si allontanano mai più di qualche decina di metri dall'acqua.",
    h:["444444444444","433333333334","433333333334","433333333334","433033333334","000000000000","433333333334","444444444444"],
    o:["............",".........T..","............","............","...L........","S.....B.....","............","............"],
    ranges:[[1,2]],
    wolves:[{ den:[1,1], at:[5,2] }],
    solution:"e c ne ne ne NE NE se se SE",
    coach:[
      { t:"Il lupo ti viene incontro appena esci dall'acqua. La sua tana però è lontana, a nord-ovest: batti la coda e avrai il tempo di arrivare all'albero.", at:function(s){ return X(s,s.bx,s.by); }, done:function(s){ return s.flags.slapped||s.obj[X(s,9,1)]!=="tree"; } },
      { t:"Rosicchia l'albero, prendi il tronco e torna in acqua prima che il lupo ti raggiunga.", at:function(s){ return X(s,9,1); }, done:function(s){ return s.carry==="log"||damCount(s)>0; } },
      { t:"Costruisci la diga nel fiume, più a valle della tana.", at:function(s){ return X(s,9,5); }, done:function(s){ return false; } }
    ]
  },
  {
    id:"dispensa", season:"lodge", name:"La dispensa", tag:"Rami sott'acqua", hours:16, par:10, face:"e", inside:true, store:2,
    intro:{ kind:"store", title:"Novità: la dispensa", text:"L'autunno si avvicina: è ora di fare scorte. I castori tengono i rami sott'acqua, così restano freschi tutto l'inverno. Un ramo in acqua costa 1 ora a passo, all'asciutto 2." },
    goal:"Due rami nella dispensa (i cerchi), che deve essere allagata. Il letto resta asciutto.",
    fact:"Una famiglia di castori ammucchia in autunno centinaia di rami vicino all'ingresso della tana: d'inverno, sotto il ghiaccio, nuota fino alla dispensa e mangia la corteccia.",
    o:["%%%%%%%S%%%","%%%%%%%.%%%","%ZZZ%.Bll%%","%%%%%.%%%%%","%%%KKK%%%%%","%%%KKK%%%%%","%%%%%%%%%%%"],
    water:["","","~~~~","","","",""],
    solution:"w W e e E q SW SE SE SW SE",
    coach:[
      { t:"Scava la parete del letto: l'acqua passa nel corridoio e scende nella dispensa.", at:function(s){ return X(s,4,2); }, done:function(s){ return s.obj[X(s,4,2)]!=="earth"; } },
      { t:"Ora porta i due rami nella dispensa allagata. Puoi anche scavare una via più corta verso il basso.", at:function(s){ return [X(s,7,2),X(s,8,2)]; }, done:function(s){ return false; } }
    ]
  },
  {
    id:"pozza", season:"autumn", name:"La pozza", tag:"Abbassare il lago", hours:18, par:13, face:"down", dig:true,
    intro:{ kind:"lower", title:"Sfida: abbassare il lago", text:"Il lago esce dal punto più basso del suo bordo, dove c'è la freccia bianca. Scava quel punto e tutto il lago scende con lui; scavalo troppo e si svuota." },
    goal:"La tana nella conca vuole esattamente livello 1, il lago è a 2: abbassalo di uno e collegalo alla conca.",
    fact:"Le zone umide create dai castori trattengono l'acqua come spugne: durante le siccità restano verdi e aiutano a fermare gli incendi.",
    h:["444444444444","433333333334","400002333334","000002200034","400002333334","432333333334","440444444444"],
    o:["............","...B........","............","S.......L...","............","............","............"],
    ranges:[[1,1]],
    solution:"sw se sw w SE e e ne E E e E E",
    coach:[
      { t:"Hai scavato troppo: lo sfioro è sceso a 0 e il lago si svuota. Premi Ricomincia (⟲) e riprova scavando una volta sola.", at:function(s){ return X(s,2,5); }, done:function(s){ return s.h[X(s,2,5)]>0; } },
      { t:"La freccia bianca indica da dove esce l'acqua del lago: è il punto più basso del bordo, a quota 2. Nuota fin lì, sopra quella casella.", at:function(s){ return [X(s,2,4),X(s,2,5)]; }, done:function(s){ return (s.bx===2&&s.by===4)||s.h[X(s,2,5)]<2; } },
      { t:"Girati verso il basso e scava UNA volta sola: lo sfioro passa da 2 a 1 e tutto il lago scende a livello 1.", at:function(s){ return X(s,2,5); }, done:function(s){ return s.h[X(s,2,5)]<2; } },
      { t:"Ora il lago è a livello 1. Vai sulla casella a destra del lago e scava due volte la terra davanti a te (quota 2 → 0).", at:function(s){ return [X(s,4,3),X(s,5,3)]; }, done:function(s){ return s.h[X(s,5,3)]===0; } },
      { t:"Entra nel canale e scava due volte anche la casella successiva: l'acqua arriverà nella conca della tana.", at:function(s){ return X(s,6,3); }, done:function(){ return false; } }
    ]
  },
  {
    id:"ansa", season:"summer", name:"L'ansa del lupo", tag:"Corrente e lupo", hours:14, par:10, face:"up", stock:2,
    intro:{ kind:null, title:"Sfida: l'ansa", text:"Il fiume gira intorno alla penisola del lupo e finisce in un laghetto. Gli alberi crescono proprio a casa sua: lascia lavorare la corrente." },
    goal:"Porta in tana 2 tronchi o verdure.",
    fact:"Nelle anse dei fiumi la corrente rallenta: è lì che i castori costruiscono più volentieri, perché la diga regge meglio.",
    h:["5555555555555","5333333333335","2222222222335","5333333331335","5333333331335","5330000000335","1110000000335","5333333333335","5555555555555"],
    o:[".............",".............","S............","......T......","..T..........","...PPPPPPP...","...PLPPPPP...",".......B...V.","............."],
    ranges:[null],
    wolves:[{ den:[8,4], at:[6,4] }],
    solution:"ne e e e SE w w nw w w w w w SE nw W W se e se W",
    coach:[
      { t:"Il lupo vive sulla penisola. Batti la coda dal fiume, poi rosicchia l'albero vicino all'acqua.", at:function(s){ return X(s,6,3); }, done:function(s){ return s.obj[X(s,6,3)]!=="tree"; } },
      { t:"Posa il tronco nel fiume: la corrente lo porta fino al laghetto.", at:function(s){ return X(s,9,4); }, done:function(s){ return s.stock>0; } },
      { t:"Nel laghetto muoversi costa 0 ore: raccogli i tronchi e consegnali alla tana.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"fango-zanne", season:"summer", name:"Fango e zanne", tag:"Tutto insieme", hours:28, par:21, face:"right",
    intro:{ kind:null, title:"Tutto insieme", text:"Niente di nuovo, ma tutto insieme: una diga da sigillare e un lupo che fa la guardia al fango. Se ti serve far passare il tempo, usa Aspetta." },
    goal:"Acqua a livello 2 o 3: diga sigillata col fango. E fai entrare i due ospiti.",
    fact:"Un castoro può restare sott'acqua fino a 15 minuti. Orecchie e narici si chiudono con delle valvole e una membrana trasparente gli protegge gli occhi.",
    h:["444444444444","433333333334","433313333334","000000000000","433333333334","433333333334","433333333334","444444444444"],
    o:["............","..B.....T...","....L.......","S...........","............","............","....M.......","............"],
    ranges:[[2,3]],
    wolves:[{ den:[1,6], at:[9,5] }],
    kids:[{ at:[0,3], to:[4,2] },{ at:[1,3], to:[4,2] }],
    solution:"e e se se c e ne e NE NE sw w c w W sw sw SW ne NW",
    coach:[
      { t:"Prima la diga: rosicchia l'albero in alto e costruisci nel fiume, più a valle della tana.", at:function(s){ return X(s,8,1); }, done:function(s){ return damCount(s)>0; } },
      { t:"Il fango è sulla riva del lupo. Batti la coda dall'acqua vicino al fango, poi esci: hai 3 ore.", at:function(s){ return X(s,4,6); }, done:function(s){ return s.carry==="mud"||damMax(s)>=2; } },
      { t:"Torna alla diga e sigillala col fango.", at:function(s){ return firstDam(s); }, done:function(s){ return damMax(s)>=2; } }
    ]
  },
  {
    id:"fiume", season:"spring", name:"Il fiume tortuoso", tag:"La corrente", hours:30, par:20, face:"up", stock:2,
    intro:{ kind:"drift", title:"Sfida: il fiume tortuoso", text:"Un fiume lungo e pieno di curve, con tutti gli alberi a monte. Trascinare i tronchi fin giù costerebbe troppe ore: affidali alla corrente." },
    goal:"Porta in tana 2 tronchi o verdure, nello stagno in fondo al fiume.",
    fact:"Un castoro può abbattere un piccolo albero in una sola notte, rosicchiandolo tutto intorno fino a lasciargli la forma di una clessidra.",
    h:["6666666666666","3333355555556","6555255555556","6555222115556","6555555515056","6555555500006","6555555555516","6666666666616"],
    o:[".............","S............",".T.T.........",".............",".........BL..",".............",".......V.....","............."],
    ranges:[null],
    solution:"w w w w nw nw W W q e se se e se SW e e NE W NE",
    coach:[
      { t:"Risali il fiume fino agli alberi in alto a sinistra.", at:function(s){ return [X(s,1,2),X(s,3,2)]; }, done:function(s){ return s.obj[X(s,1,2)]!=="tree"||s.obj[X(s,3,2)]!=="tree"; } },
      { t:"Raccogli il tronco, entra nel fiume e premi Posa: la corrente lo porterà da sola fino allo stagno. Intanto vai all'altro albero.", at:function(s){ return X(s,1,1); }, done:function(s){ return s.stock>0||s.item.some(function(v,i){ return v && s.h[i]===0; }); } },
      { t:"Scendi allo stagno, raccogli i tronchi fermi e consegnali alla tana.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"ospiti", season:"summer", name:"Gli ospiti", tag:"Altri castori", hours:27, par:17, face:"e", dig:true, solverDig:[[7,3],[8,3],[9,3]],
    intro:{ kind:"school", title:"Novità: castori ospiti", text:"Due giovani castori risalgono il fiume in cerca di casa, ma lo stagno della tana è chiuso dalla riva. Gli ospiti nuotano da soli verso la tana e, come i cuccioli, nell'acqua bassa non passano vicino al lupo." },
    goal:"Fai entrare i due ospiti: scava un canale dal fiume allo stagno.",
    fact:"Una colonia di castori è una famiglia: i genitori, i piccoli dell'anno e quelli dell'anno prima. Quando i giovani se ne vanno, a volte trovano ospitalità in una tana vicina.",
    h:["4444444444444","4333333333334","2222222222222","4333333333334","4333333311134","4333333311134","4333333333334","4444444444444"],
    o:[".............","...........T.","S............",".............",".............",".........L...",".....B.......","............."],
    wolves:[{ den:[12,1], at:[11,3] }],
    kids:[{ at:[1,2], to:[9,5] },{ at:[2,2], to:[9,5] }],
    solution:"ne ne ne nw c se E E se e se w se nw z sw w",
    coach:[
      { t:"Scava la riva tra il fiume e lo stagno, due volte: la terra deve scendere sotto l'acqua.", at:function(s){ return X(s,8,3); }, done:function(s){ return s.h[X(s,8,3)]<=1; } }
    ]
  },
  {
    id:"piena", season:"lodge", name:"La piena", tag:"I cuccioli", hours:20, par:12, face:"e", inside:true, inflow:1, flood:10, solverDig:[],
    intro:{ kind:"kits", title:"Novità: i cuccioli", text:"Sono nati i cuccioli! Dormono nella stanza più bassa e sta arrivando la piena. Non devono bagnarsi: portali su uno alla volta (con un cucciolo in bocca non puoi nuotare)." },
    goal:"Cuccioli nel letto in alto, all'asciutto, fino alla fine della piena.",
    fact:"I piccoli di castoro nascono in primavera, già con il pelo e gli occhi aperti. Per le prime settimane non escono dalla tana: sanno nuotare, ma il pelo non è ancora impermeabile.",
    o:["%%%%%%%S%%%%","%%%%%%%.%%%%","%ZZ.%%%.%%%%","%%%.%%%.%%%%","%%%.%%....%%","%%%Bkk%...%%","%%%%%%%...%%","%%%%%%%...%%","%%%%%%%%%%%%"],
    water:[],
    solution:"e E w q E nw q SE ne q SW nw q SE w q E q",
    coach:[
      { t:"La pioggia riempie la stanza a destra; quando trabocca arriva ai cuccioli. Portali su, nel letto in alto.", at:function(s){ return [X(s,4,5),X(s,1,2)]; }, done:function(s){ return kitsSafe(s)>0; } },
      { t:"Ora il secondo, prima che arrivi l'acqua. Puoi anche posarli a metà strada, dove è asciutto.", at:function(s){ return X(s,2,2); }, done:function(s){ return kitsSafe(s)>=2; } }
    ]
  },
  {
    id:"sassi", season:"summer", name:"Sassi nel fiume", tag:"I massi", hours:35, par:26, face:"left",
    intro:{ kind:null, title:"Novità: i massi", text:"Nel fiume ci sono grossi massi: non si spostano e non si scavalcano, né a piedi né a nuoto. L'acqua invece ci passa intorno." },
    goal:"Acqua a livello 2 o 3: diga sigillata. Albero e fango sono oltre i massi.",
    fact:"Nelle dighe i castori incastrano anche sassi e radici. I sassi sul fondo fanno da base e tengono fermi i rami contro la corrente.",
    h:["444444444444","433333333334","433333333334","433313333334","000000000000","433333333334","433333333334","444444444444"],
    o:["............",".T.....R....",".......R..B.","....L..R....","S......R....","...R........",".M.R........","............"],
    ranges:[[2,3]],
    solution:"nw nw w w w w w sw w W W se se se E w sw sw W ne ne e E",
    coach:[
      { t:"I massi bloccano la riva nord: per arrivare all'albero passa a nuoto lungo il fiume.", at:function(s){ return X(s,1,1); }, done:function(s){ return s.obj[X(s,1,1)]!=="tree"; } },
      { t:"Costruisci la diga nel fiume, più a valle della tana (a destra).", at:function(s){ return X(s,5,4); }, done:function(s){ return damCount(s)>0; } },
      { t:"Il fango è a sud-ovest, oltre i massi: raggiungilo dal fiume, poi sigilla la diga.", at:function(s){ return X(s,1,6); }, done:function(s){ return damMax(s)>=2; } }
    ]
  },
  {
    id:"dentro-fuori", season:"spring", name:"Dentro e fuori", tag:"Gran finale", hours:43, par:33, face:"e", ranges:[],
    intro:{ kind:"both", title:"Gran finale: dentro e fuori", text:"Una tana da sistemare dentro e fuori. Il livello dello stagno decide l'acqua dentro: l'ingresso va coperto, ma se alzi troppo si allaga il letto." },
    goal:"Una diga non troppo alta, poi un ramo nella dispensa sott'acqua (il cerchio) e le verdure in quella asciutta (il quadrato verde).",
    fact:"Nella tana i castori si pettinano il pelo con un'unghia doppia delle zampe posteriori e lo ungono con un olio che lo rende impermeabile.",
    h:["4444444444444","4333333333334","4333333333334","2222222222222","4333333333334","4333333333334","4444444444444"],
    o:[".............","..T..........","......B......","S....L.......","...V.....T...",".............","............."],
    solverDig:[], lodgeIn:{ store:1, veg:1, o:["#########","#%%%%%%%#","#GZZ.%%%#","#%%%UK%%#"] },
    solution:"e e se sw E E NE w w w w W ne E nw w w w q e e e se SE nw w NW NW se e E e q",
    coach:[
      { t:"L'ingresso della tana è all'asciutto: costruisci una diga semplice sul fiume, a valle della tana. Non sigillarla: con +2 si allaga il letto.", at:function(s){ return [X(s,5,3),X(s,8,3)]; }, done:function(s){ return damCount(s)>0; } },
      { t:"Ora porta nella tana un ramo e le verdure: dall'acqua girati verso la tana e premi Azione per entrare.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return false; } }
    ]
  },
  {
    id:"esca", season:"summer", name:"Il lago dell'esca", tag:"Attirare il lupo", hours:28, par:20, face:"up", stock:2,
    intro:{ kind:null, title:"Sfida: l'esca", text:"Il lupo va sempre sulla riva più vicina a te. Fatti vedere da un lato del lago, poi attraversalo a nuoto: a lui toccherà fare tutto il giro." },
    goal:"Porta in tana 2 tronchi o verdure. E fai entrare i due ospiti.",
    fact:"I castori nuotano a circa 8 km/h e sott'acqua si orientano benissimo: per un predatore sulla riva è difficile prevedere dove riemergeranno.",
    h:["44444444444","43333333334","43333333334","00000000334","40000000334","10000000334","43333333334","44444444444"],
    o:["...........",".T....T....","...........","S..........","....L......","...........","..B......V.","..........."],
    ranges:[null],
    wolves:[{ den:[9,6], at:[5,6] }],
    kids:[{ at:[0,3], to:[4,4] },{ at:[1,3], to:[4,4] }],
    solution:"nw nw ne ne NW NW se e c SE e e ne NE NE sw w SW",
    coach:[
      { t:"Il lago taglia la valle: il lupo può passare da sud a nord solo dal lato est. Entra nel lago e batti la coda: lo manderai nella sua tana, nell'angolo sud-est.", at:function(s){ return X(s,s.bx,s.by); }, done:function(s){ return s.flags.slapped; } },
      { t:"Esci a nord-ovest e rosicchia l'albero: per raggiungerti il lupo deve fare tutto il giro.", at:function(s){ return X(s,1,1); }, done:function(s){ return s.stock>0; } },
      { t:"Per il secondo albero batti di nuovo la coda prima di uscire.", at:function(s){ return X(s,6,1); }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"inverno", season:"winter", name:"Inverno", tag:"Il ghiaccio", hours:38, par:28, face:"up", winter:true, stock:2,
    intro:{ kind:"ice", title:"Sfida: l'inverno", text:"Inverno pieno, e ora il lupo cammina anche sul ghiaccio. Sotto sei al sicuro, ma risali solo dai buchi." },
    goal:"Porta 2 tronchi alla tana, consegnandoli dall'acqua.",
    fact:"D'inverno i castori non vanno in letargo. Restano nella tana e nuotano sotto il ghiaccio fino alla dispensa, una catasta di rami infilati nel fondo vicino all'ingresso. Dal buco in cima alla tana esce il vapore del loro respiro.",
    h:["4444444444444","4333333333334","4330000000334","4330000000334","1110000000111","4330000000334","4333333333334","4444444444444"],
    o:[".............",".............",".T.......O.T.","...O..L......","S............",".....O.......",".....B.......","............."],
    ranges:[null],
    wolves:[{ den:[11,6], at:[10,4] }],
    solution:"nw nw nw c w nw W W e se e e ne e SW e e c e E E w sw w W",
    coach:[
      { t:"Entra nel buco nel ghiaccio. Da lì nuoti sotto il ghiaccio, dove il lupo non può prenderti.", at:function(s){ return X(s,5,5); }, done:function(s){ return s.bx!==5||s.by!==6; } },
      { t:"Sotto il ghiaccio risali solo dai buchi. Vai al buco vicino all'albero a ovest.", at:function(s){ return X(s,3,3); }, done:function(s){ return s.obj[X(s,1,2)]!=="tree"||s.stock>0; } },
      { t:"Torna sotto il ghiaccio con il tronco, girati verso la tana e consegnalo.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>0; } },
      { t:"Il secondo albero è vicino alla tana del lupo. Batti la coda dal buco prima di uscire.", at:function(s){ return X(s,9,2); }, done:function(s){ return s.stock>1; } }
    ]
  },
  {
    id:"verdure", season:"lodge", name:"Rami e verdure", tag:"Due dispense", hours:33, par:25, face:"e", inside:true, store:1, veg:2, solverDig:[[1,5],[2,5],[3,5],[4,5],[5,5]],
    intro:{ kind:"veg", title:"Novità: le verdure", text:"D'estate a cena ci sono anche radici di ninfea, giunchi ed erba. Le verdure vanno all'asciutto, nella dispensa in alto (i quadrati verdi); i rami sott'acqua, in basso. Le verdure non galleggiano: in acqua vanno a fondo." },
    goal:"Due verdure in alto, un ramo nella dispensa allagata in basso, letto asciutto.",
    fact:"Un castoro mangia fino a un chilo di cibo al giorno. D'estate preferisce erbe, foglie e piante acquatiche; d'inverno vive della corteccia dei rami messi da parte.",
    o:["%%%%%%S%%%%","%%%%%%.%%%%","%...GGB%%%%","%%%%%.%%%%%","%lZvv.%%%%%","%%%%%%%%%%%","%%%KKKKK%%%","%%%KKKKK%%%","%%%%%%%%%%%"],
    water:["","","","","~~~~~~","","","",""],
    solution:"sw sw W ne nw q se sw w W e ne nw w q e se sw w w w W e e e q SW SE",
    coach:[
      { t:"L'acqua ha bagnato il letto e le verdure. Prima porta le verdure in alto, nei quadrati verdi.", at:function(s){ return [X(s,4,2),X(s,5,2)]; }, done:function(s){ return vegCount(s)>=2; } },
      { t:"Poi scava verso la dispensa in basso: l'acqua scende, e lì va anche il ramo.", at:function(s){ return [X(s,1,4),X(s,4,5)]; }, done:function(s){ return false; } }
    ]
  },
  {
    id:"recupero", season:"autumn", name:"Legno di recupero", tag:"Riciclare", hours:26, par:20, face:"up",
    intro:{ kind:null, title:"Sfida: niente alberi", text:"In questa valle gli alberi sono finiti. Il legno però c'è ancora, nelle vecchie dighe: smontandole ti riprendi il tronco." },
    goal:"Tre tane a livello 3, 2 e 1. Le due dighe sigillate servono così come sono. E fai entrare i due ospiti.",
    fact:"I castori mangiano la corteccia dei rami. Il legno scortecciato che resta non si butta: finisce nella diga o nelle pareti della tana.",
    h:["4444444444444","4333333333334","4313333303304","1111100000000","4333333333334","4333333333334","4444444444444"],
    o:[".............",".............","..L.....L..L.","SD..E....E...","..........B..",".............","............."],
    ranges:[[3,3],[2,2],[1,1]],
    kids:[{ at:[12,3], to:[2,2] },{ at:[11,3], to:[2,2] }],
    solution:"w w w w w w w w ne W e e e e e e e e E",
    coach:[
      { t:"Le due dighe sigillate tengono le prime due tane al livello giusto: non toccarle. Il legno buono è nella vecchia diga sommersa in alto a sinistra: smontala.", at:function(s){ return X(s,1,3); }, done:function(s){ return s.carry==="log"||s.dam[X(s,1,3)]===0; } },
      { t:"Porta il tronco fino alla tana a destra e costruisci la diga subito a valle di lei.", at:function(s){ return [X(s,10,3),X(s,11,3)]; }, done:function(s){ return false; } }
    ]
  },
  {
    id:"tre-famiglie", season:"autumn", name:"Tre famiglie", tag:"Tre gradini", hours:30, par:23, face:"up",
    intro:{ kind:null, title:"Sfida: tre famiglie", text:"Tre famiglie, tre tane, tre gradini dello stesso fiume, e ognuna vuole un livello diverso." },
    goal:"Le due tane in alto a livello 3, quella in basso a 1: tre dighe, una sigillata. E fai entrare i due ospiti.",
    fact:"Il castoro è il roditore più grande d'Europa e del Nord America: un adulto pesa tra i 20 e i 30 chili.",
    h:["5555555555555","5444444444445","5244414444045","2222111100000","5444444444445","5444444444445","5555555555555"],
    o:[".............",".........M...",".L...L....L..","S............","........B....","..T...T....T.","............."],
    ranges:[[3,3],[3,3],[1,1]],
    kids:[{ at:[12,3], to:[1,2] },{ at:[11,3], to:[1,2] }],
    solution:"w w SE SE ne E nw e e ne E sw se W e e e sw SE SE NE",
    coach:[
      { t:"Tre tane su tre gradini. Comincia dalla tana in alto: una diga sul gradino alto, più a valle di lei.", at:function(s){ return X(s,3,3); }, done:function(s){ return damCount(s)>0; } },
      { t:"La tana in mezzo vuole livello 3: la sua diga sul gradino medio va sigillata col fango (in alto a destra).", at:function(s){ return [X(s,7,3),X(s,9,1)]; }, done:function(s){ return damMax(s)>=2; } },
      { t:"Per la tana in basso basta una diga semplice in fondo al fiume.", at:function(s){ return X(s,11,3); }, done:function(s){ return false; } }
    ]
  },
  {
    id:"nido", season:"lodge", name:"Il nido", tag:"Tappa la galleria", hours:24, par:15, face:"e", inside:true, inflow:1, flood:16, solverDig:[],
    intro:{ kind:"nest", title:"Sfida: piove sul nido", text:"Questa pioggia è troppo forte: non fai in tempo a spostare i cuccioli. Prima ferma l'acqua, con un ramo nella galleria che trabocca verso il nido." },
    goal:"Tappa la galleria, poi porta i due cuccioli nel letto.",
    fact:"I castori ristrutturano la tana ogni anno: aggiungono rami e fango in autunno, e in primavera riparano i danni delle piene.",
    o:["%%%%%%%S%%%%","%%%%%%%.%%%%","%ZZ.%%%.%%%%","%%%.%%%.%%%%","%%%l%%....%%","%%%Bkk%...%%","%%%%%%%...%%","%%%%%%%...%%","%%%%%%%%%%%%"],
    water:[],
    solution:"E q e E w q NW E nw SE q SE ne q SW nw q SE w q E q",
    coach:[ { t:"Prendi il ramo e tappa il passaggio tra la stanza della pioggia e il nido.", at:function(s){ return [X(s,3,4),X(s,6,4)]; }, done:function(s){ return s.dam.some(function(d){ return d>0; }); } } ]
  },
  {
    id:"notte-corta", season:"summer", name:"Notte corta", tag:"Poche ore", hours:34, par:30, face:"right",
    intro:{ kind:null, title:"Sfida: la notte corta", text:"Le notti d'estate sono brevi e le ore bastano appena. Pensa all'ordine delle mosse prima di partire." },
    goal:"Acqua a livello 1 o 2: il ruscello è largo due, servono due tronchi. E fai entrare i due ospiti.",
    fact:"I castori sono attivi soprattutto di notte e al crepuscolo. D'estate, quando le notti sono brevi, lavorano anche nelle prime ore del giorno.",
    h:["4444444444444","4333333333334","4333033333334","0000000000000","4000000000000","4333333333334","4333333333334","4444444444444"],
    o:[".............","..........T..","....L........","S............","......B......",".............","..T..........","............."],
    ranges:[[1,2]],
    wolves:[{ den:[11,1], at:[9,2] }],
    kids:[{ at:[12,3], to:[4,2] },{ at:[11,3], to:[4,2] }],
    solution:"ne c e e e c ne NE sw c ne NE sw w w w w W sw w c w sw SW SW e NE",
    coach:[
      { t:"Le ore sono poche. Comincia dall'albero sulla riva sud, dove non c'è il lupo.", at:function(s){ return X(s,2,6); }, done:function(s){ return s.obj[X(s,2,6)]!=="tree"; } },
      { t:"Per l'albero a nord batti la coda dall'acqua: il lupo resta nella tana per 3 ore.", at:function(s){ return X(s,10,1); }, done:function(s){ return s.obj[X(s,10,1)]!=="tree"; } },
      { t:"Il ruscello è largo due: servono due dighe una sopra l'altra, più a valle della tana.", at:function(s){ return -1; }, done:function(s){ return false; } }
    ]
  },
  {
    id:"prima-la-famiglia", season:"spring", name:"Prima la famiglia", tag:"Dentro e fuori", hours:44, par:34, face:"e", ranges:[], solverDig:[],
    intro:{ kind:"both", title:"Sfida: prima la famiglia", text:"Serve una diga, ma i cuccioli dormono nella stanza bassa: appena lo stagno sale, si allaga. L'acqua dentro si aggiorna quando rientri." },
    goal:"Cuccioli nel letto asciutto e ingresso della tana sott'acqua.",
    fact:"Nelle prime settimane i piccoli restano nella stanza della tana; se l'acqua sale, i genitori li spostano più in alto.",
    h:["4444444444444","4333333333334","4333333333334","2222222222222","4333333333334","4333333333334","4444444444444"],
    o:[".............",".............","......B......","S....L.......",".........T...",".............","............."],
    lodgeIn:{ o:["#########","#ZZ..%%%#","#%%%.%%%#","#%%%.%%%#","#%kkU%%%#"] },
    solution:"se W W ne nw nw w q e se se sw w W e ne nw nw w w q e e se se sw SE e e SE SE E w w W",
    coach:[ { t:"Entra subito nella tana: i cuccioli sono nella stanza bassa. Dopo, la diga.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return false; } } ]
  },
  {
    id:"due-lupi", season:"summer", name:"Due lupi", tag:"Due lupi", hours:41, par:32, face:"right",
    intro:{ kind:null, title:"Novità: due lupi", text:"Ora i lupi sono due, uno per riva. Il colpo di coda li spaventa entrambi, ma ognuno torna nella sua tana: guarda dove sono prima di uscire dall'acqua." },
    goal:"Acqua a livello 2 o 3: l'albero è a nord, il fango a sud. E fai entrare i due ospiti.",
    fact:"Nei parchi del Nord America i castori sono una preda importante per i lupi in estate, quando passano più tempo a terra a cercare cibo.",
    h:["444444444444","433333333334","433333333334","433313333334","000000000000","433333333334","433333333334","444444444444"],
    o:["............","........T...","............","....L.......","S.....B.....","............","..M.........","............"],
    ranges:[[2,3]],
    wolves:[
      { den:[10,1], at:[7,2] },
      { den:[10,6], at:[4,5] }
    ],
    kids:[{ at:[11,4], to:[4,3] },{ at:[10,4], to:[4,3] }],
    solution:"c e c ne ne NE w sw sw c e c ne ne NE q sw sw c ne NE sw w w w E w sw SW ne e E",
    coach:[
      { t:"L'esagono tratteggiato rosso è il prossimo passo di ogni lupo: appena esci dall'acqua ti vengono incontro. Batti la coda prima di uscire.", at:function(s){ return X(s,8,1); }, done:function(s){ return s.obj[X(s,8,1)]!=="tree"; } },
      { t:"Una diga proprio sotto la tana basta: l'acqua sale anche nella sua baia.", at:function(s){ return X(s,4,4); }, done:function(s){ return damCount(s)>0; } },
      { t:"Il fango è sulla riva sud, dove vive il secondo lupo. Batti la coda prima di uscire, poi sigilla la diga.", at:function(s){ return X(s,2,6); }, done:function(s){ return damMax(s)>=2; } }
    ]
  },
  {
    id:"ospiti-lupi", season:"autumn", name:"Ospiti in pericolo", tag:"Ospiti e due lupi", hours:24, par:16, face:"w", dig:true, solverDig:[[5,3],[5,4],[4,3],[4,4],[6,3],[6,4]],
    intro:{ kind:"school", title:"Sfida: ospiti in pericolo", text:"Tre castori risalgono il fiume verso la tua tana, ma due lupi sorvegliano il guado." },
    goal:"Fai entrare i tre ospiti: scava il canale e tieni lontani i lupi.",
    fact:"Quando una tana si allaga o viene distrutta, i castori possono essere accolti da una famiglia vicina per l'inverno.",
    h:["4444444444444","4333333333114","2222222222112","4333333333114","4333333333334","4331111133334","4331111133334","4444444444444"],
    o:[".............","..T......T...","......B.....S",".............",".............",".............","....L........","............."],
    wolves:[{ den:[1,6], at:[1,5] },{ den:[11,6], at:[11,5] }],
    kids:[{ at:[11,1], to:[4,6] },{ at:[10,2], to:[4,6] },{ at:[11,3], to:[4,6] }],
    solution:"w SE SE se c SW SW W W c E SW e ne ne z",
    coach:[ { t:"Scava la riva tra il fiume e lo stagno: due caselle di terra, due volte ciascuna. Se un lupo ci sta sopra, batti la coda.", at:function(s){ return [X(s,5,3),X(s,5,4)]; }, done:function(s){ return false; } } ]
  },
  {
    id:"scolo", season:"lodge", name:"Lo scolo", tag:"Cuccioli e pozzo", hours:22, par:16, face:"e", inside:true, inflow:1, flood:16, solverDig:[[7,7],[8,7],[9,7]],
    intro:{ kind:"drain", title:"Sfida: lo scolo", text:"Piove forte e di rami per tappare non ce ne sono. Sotto la stanza della pioggia, però, c'è un pozzo vuoto." },
    goal:"Cuccioli nel letto, all'asciutto, fino alla fine della pioggia.",
    fact:"Le tane hanno canali di scolo: se l'acqua sale troppo i castori ne scavano di nuovi per farla defluire.",
    o:["%%%%%%%S%%%%","%%%%%%%.%%%%","%ZZ.%%%.%%%%","%%%.%%%.%%%%","%%%.%%....%%","%%%Bkk%...%%","%%%%%%%...%%","%%%%%%%%%%%%","%%%%%%.....%","%%%%%%.....%","%%%%%%%%%%%%"],
    water:[],
    solution:"e E w q E nw q SE ne q SW nw w q z z z e SE w q",
    coach:[ { t:"Scava il pavimento della stanza della pioggia: l'acqua scende nel pozzo. Poi porta su i cuccioli.", at:function(s){ return [X(s,8,7),X(s,4,5)]; }, done:function(s){ return false; } } ]
  },
  {
    id:"lupi-ghiaccio", season:"winter", name:"Lupi sul ghiaccio", tag:"Due lupi", hours:44, par:34, face:"up", winter:true, stock:2,
    intro:{ kind:null, title:"Sfida: due lupi sul ghiaccio", text:"Un altro inverno, ma stavolta i lupi sono due e attraversano il lago gelato." },
    goal:"Porta 2 tronchi alla tana passando sotto il ghiaccio.",
    fact:"D'inverno il ghiaccio protegge i castori: i lupi ci camminano sopra, ma non possono raggiungerli sotto.",
    h:["4444444444444","4333333333334","4330000000334","4330000000334","1110000000111","4330000000334","4333333333334","4444444444444"],
    o:[".............",".............",".T.......O.T.","...O..L......","S............",".....O.......",".....B.......","............."],
    ranges:[null],
    wolves:[
      { den:[11,6], at:[10,4] },
      { den:[1,6], at:[2,5] }
    ],
    solution:"ne nw nw w c w nw W e se c w nw W e se e e E ne e e e c e E E w w w SW",
    coach:[
      { t:"Sotto il ghiaccio sei al sicuro. Entra dal buco in basso e nuota fino al buco a ovest.", at:function(s){ return [X(s,5,5),X(s,3,3)]; }, done:function(s){ return s.obj[X(s,1,2)]!=="tree"||s.stock>0; } },
      { t:"I lupi camminano sul ghiaccio e vanno verso il buco dove sei. Esci quando sono lontani, oppure aspetta nel buco con Aspetta.", at:function(s){ return X(s,1,2); }, done:function(s){ return s.stock>0; } },
      { t:"Per l'albero a est batti la coda dal buco vicino prima di uscire.", at:function(s){ return X(s,9,2); }, done:function(s){ return s.stock>1; } }
    ]
  },
  {
    id:"notte-artica", season:"winter", name:"Notte artica", tag:"Aspettare", hours:33, par:29, face:"up", winter:true, stock:2,
    intro:{ kind:null, title:"Sfida: la notte artica", text:"La notte più fredda dell'anno: due lupi girano tra la riva e il ghiaccio. A volte la mossa migliore è aspettare nel buco." },
    goal:"Porta 2 tronchi alla tana. Gli alberi sono agli angoli della riva nord.",
    fact:"Nella tana d'inverno la temperatura resta sopra lo zero anche quando fuori fa -20 °C, grazie alle pareti di fango gelato e al calore della famiglia.",
    h:["44444444444","43333333334","43000000034","11000000011","43000000034","43333333334","44444444444"],
    o:["...........",".T.......T.","..O.....O..","S....L.....",".....O.....",".....B.....","..........."],
    ranges:[null],
    wolves:[
      { den:[4,1], at:[4,1] },
      { den:[6,1], at:[7,1] }
    ],
    solution:"nw w ne w nw w c w NE NE e e e e SE e e e c e NE NE w w w w SE",
    coach:[
      { t:"I due lupi partono dalla riva nord e ti vengono incontro. Entra subito nel buco centrale.", at:function(s){ return X(s,5,4); }, done:function(s){ return s.bx!==5||s.by!==5; } },
      { t:"Esci da un buco d'angolo solo quando i lupi sono lontani. Il colpo di coda li rimanda nella loro tana.", at:function(s){ return [X(s,2,2),X(s,8,2)]; }, done:function(s){ return s.stock>0; } },
      { t:"Consegna il tronco dall'acqua, poi fai lo stesso dall'altro lato.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>1; } }
    ]
  },
  {
    id:"piena-dispensa", season:"lodge", name:"Pioggia sulla dispensa", tag:"Tappo e dispensa", hours:24, par:17, face:"e", inside:true, inflow:1, flood:18, store:1, solverDig:[[5,3],[6,3],[4,5],[5,5]],
    intro:{ kind:"plug", title:"Sfida: pioggia sulla dispensa", text:"Piove nella tana proprio mentre fai le scorte. Hai due rami: uno per tappare, uno per la dispensa. E la pioggia può anche tornarti utile." },
    goal:"Letto asciutto e un ramo nella dispensa allagata.",
    fact:"I rami della dispensa vengono infilati nel fango del fondo, così non galleggiano via.",
    o:["%%%%%%S%%%%","%%%%%%.%%%%","%ZZB..ll.%%","%%%%%%%%.%%","%%%%%%%%.%%","%%%KKK%%.%%","%%%KKK....%","%%%%%%%%%%%"],
    water:["","","","","","","",""],
    solution:"e e e e W W e W se sw se sw w w nw q",
    coach:[ { t:"Un ramo per tappare l'ingresso sopra di te, l'altro nella dispensa in basso: la pioggia può anche servire a riempirla.", at:function(s){ return [X(s,6,1),X(s,4,5)]; }, done:function(s){ return false; } } ]
  },
  {
    id:"fuga", season:"autumn", name:"Il canale di fuga", tag:"Canale e lupo libero", hours:46, par:35, face:"right", stock:2, dig:true,
    intro:{ kind:null, title:"Sfida: il canale di fuga", text:"Mentre scavi sei in acqua e il lupo non ti prende. Lui però si piazza sulla riva davanti a te, e dove c'è il lupo non si scava." },
    goal:"Porta 2 tronchi alla tana: scava un canale fino agli alberi e rosicchiali dall'acqua.",
    fact:"Il castoro può chiudere le labbra dietro gli incisivi: così rosicchia anche sott'acqua senza bere.",
    h:["44444444444","41111111114","40001111114","00001111114","10001111114","41111111114","44444444444"],
    o:["...........","...........","........T..","S.L.B......","........T..","...........","..........."],
    ranges:[null],
    wolves:[{ den:[9,5], at:[7,1] }],
    solverDig:[[4,3],[5,3],[6,3],[7,3],[8,3]],
    solution:"w E e E e E e c E e E e NW NW w w w w w W e e e e e SW SW w w w w w W",
    coach:[
      { t:"Scava il canale verso est partendo dallo stagno: in acqua il lupo non ti prende. Se si mette davanti a te, dove c'è lui non si scava: batti la coda e continua.", at:function(s){ return [X(s,4,3),X(s,8,3)]; }, done:function(s){ return s.h[X(s,8,3)]===0||s.stock>0; } },
      { t:"Dalla fine del canale rosicchi entrambi gli alberi senza mai uscire dall'acqua.", at:function(s){ return X(s,8,3); }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"scorte-autunno", season:"autumn", name:"Le scorte d'autunno", tag:"Diga, fango e dispense", hours:70, par:59, face:"e", ranges:[], solverDig:[],
    intro:{ kind:"both", title:"Sfida: le scorte d'autunno", text:"Ultime scorte prima del gelo. La dispensa è più in alto dell'ingresso, quindi serve una diga sigillata, e il fango è sulla riva del lupo." },
    goal:"Diga sigillata, due rami nella dispensa allagata, verdure in quella asciutta, letto asciutto.",
    fact:"In autunno una famiglia di castori può accumulare fino a mille rami nella dispensa sott'acqua.",
    h:["5555555555555","5444444444445","5444444444445","2222222222222","5444444444445","5444444444445","5555555555555"],
    o:[".............","..T.T........","......B......","S....L.......","........T....",".M.V.........","............."],
    wolves:[{ den:[0,6], at:[2,5] }],
    lodgeIn:{ store:2, veg:1, o:["#########","#ZZ.G%%%#","#%%%%.%%#","#%KK.%%%#","#%%%U%%%#"] },
    solution:"se c e SE SE E w nw w sw w w w c sw SE ne e e e ne e se e E w c nw w w NE NE se E nw q se SE c nw w NW NW se e E nw q se SE c sw SW ne E ne ne nw q",
    coach:[ { t:"La dispensa è un gradino sopra l'ingresso: serve acqua a livello 2, cioè diga sigillata col fango.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return damMax(s)>=2; } } ]
  },
  {
    id:"canale", season:"autumn", name:"Il canale", tag:"I canali", hours:64, par:59, face:"right", dig:true, stock:3,
    intro:{ kind:"canal", title:"Canali lunghi", text:"Gli alberi sono lontani dallo stagno, troppo per trascinare i tronchi. Un canale lungo può portare l'acqua fino a loro." },
    goal:"Porta 3 tronchi nella dispensa della tana.",
    fact:"I castori scavano canali lunghi anche centinaia di metri per far galleggiare il legno fino allo stagno. Così passano meno tempo sulla terraferma, dove sono più esposti ai predatori.",
    h:["44444444444444","41111111111114","40000111111114","00000111111114","10000111111114","41111111111114","44444444444444"],
    o:["..............","..............","..........T...","S.L.B......T..","..........T...","..............",".............."],
    ranges:[null],
    solution:"E e E e E e E e E e E e NW NW w w w w w w w W e e e e e e e SW SW w w w w w w w W e e e e e e e E E w w w w w w w W",
    coach:[
      { t:"Davanti a te c'è terra: premi il pulsante con la pala per scavare. L'acqua dello stagno entra nel canale.", at:function(s){ return X(s,5,3); }, done:function(s){ return s.h[X(s,5,3)]===0||s.stock>0; } },
      { t:"Entra nel canale e continua a scavare fino agli alberi.", at:function(s){ return X(s,10,3); }, done:function(s){ return s.h[X(s,10,3)]===0||s.stock>0; } },
      { t:"Rosicchia gli alberi dal canale e porta i tronchi a nuoto alla tana. Si consegnano girandosi verso di lei.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>=3; } }
    ]
  },
  {
    id:"valle", season:"autumn", name:"Due lupi, una valle", tag:"Due lupi liberi", hours:41, par:31, face:"up",
    intro:{ kind:null, title:"Sfida: due lupi liberi", text:"Due lupi, uno per riva, e un fiume pieno di curve: dove l'acqua è bassa lo attraversano." },
    goal:"Acqua a livello 2 o 3: l'albero è a nord, il fango a sud. E fai entrare i due ospiti.",
    fact:"Lupi e castori convivono da milioni di anni. Dove tornano i lupi, i castori costruiscono più vicino all'acqua e gli stagni diventano più grandi.",
    h:["4444444444444","4333333333334","0000033333334","4333031333334","4333000003334","4333333303334","4333333300000","4333333333334","4444444444444"],
    o:[".............",".........T...","S............","......L......","......B......",".............",".............","..M..........","............."],
    ranges:[[2,3]],
    wolves:[{ den:[1,1], at:[8,2] }, { den:[11,7], at:[4,7] }],
    kids:[{ at:[0,2], to:[6,3] },{ at:[1,2], to:[6,3] }],
    solution:"c e e c ne ne NE NE q w sw sw c e ne NE sw w c w E w w sw sw SW ne ne e e E",
    coach:[
      { t:"Ogni lupo vive sulla sua riva, ma dove il fiume è basso lo può attraversare. Batti la coda: le loro tane sono lontane dall'albero e dal fango.", at:function(s){ return X(s,s.bx,s.by); }, done:function(s){ return s.flags.slapped; } },
      { t:"Il lupo del nord è veloce. Rosicchia l'albero, torna in acqua, batti di nuovo la coda e solo allora prendi il tronco.", at:function(s){ return X(s,9,1); }, done:function(s){ return damCount(s)>0; } },
      { t:"Diga subito a valle della tana, poi il fango a sud per sigillarla.", at:function(s){ return [X(s,7,4),X(s,2,7)]; }, done:function(s){ return damMax(s)>=2; } }
    ]
  },
  {
    id:"dispensa-lontana", season:"winter", name:"La dispensa lontana", tag:"Lunghe nuotate", hours:64, par:53, face:"up", winter:true, stock:2,
    intro:{ kind:null, title:"Sfida: il lago lungo", text:"Un lago lungo e pochi buchi nel ghiaccio. Le nuotate sono lunghe: decidi bene dove risalire." },
    goal:"Porta 2 tronchi alla tana, in fondo al lago.",
    fact:"D'inverno un castoro esce pochissimo: passa i mesi freddi tra la tana e la dispensa, per risparmiare energie.",
    h:["444444444444444","433333333333334","433000000000334","433000000000334","111000000000111","433000000000334","433333333333334","444444444444444"],
    o:["...............","...............",".T.............","...O......L....","S..............",".T.........O...","............B..","..............."],
    ranges:[null],
    wolves:[{ den:[13,1], at:[7,1] }],
    solution:"w ne w w w w w w w w nw ne c w nw W W se e e e e e e e E w w w w w w c w sw se W W nw ne e e e e e e e E",
    coach:[
      { t:"Il lago è lungo: dal buco in basso a destra nuota sotto il ghiaccio fino al buco a ovest, vicino agli alberi.", at:function(s){ return [X(s,11,5),X(s,3,3)]; }, done:function(s){ return s.bx<=3||s.stock>0; } },
      { t:"Il lupo ti aspetta vicino al buco: battigli la coda prima di uscire.", at:function(s){ return X(s,3,3); }, done:function(s){ return s.stock>0; } },
      { t:"Porta i tronchi sotto il ghiaccio fino alla tana e consegnali girato verso di lei.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>1; } }
    ]
  },
  {
    id:"rete", season:"autumn", name:"La rete", tag:"Fermare il legno", hours:63, par:53, face:"up", stock:2,
    intro:{ kind:null, title:"Sfida: fermare il legno", text:"Senza una diga, un tronco lasciato nel fiume scivola oltre il bordo della mappa e lo perdi. Con la diga, la corrente lo porta dritto da lei." },
    goal:"Acqua a livello 1 e 2 tronchi nella dispensa: in tutto servono tre tronchi. E fai entrare i due ospiti.",
    fact:"Una diga di castori funziona anche da rete: trattiene rami, foglie e sedimenti che la corrente porterebbe via, e intorno nasce uno stagno pieno di vita.",
    h:["5555555555555","5444444444445","5441111144445","5441444040445","5442444000000","5442444444445","2222444444445","5555555555555"],
    o:[".............","......T......",".............","....T....L...",".....B.......","..T..........","S............","............."],
    ranges:[[1,1]],
    kids:[{ at:[0,6], to:[9,3] },{ at:[1,6], to:[9,3] }],
    solution:"ne W W nw e e se sw e e e E w w w ne nw w NE NE q w w w se sw se W W q nw ne nw e e e e E se sw e e NE w w ne NW sw e e NE",
    coach:[
      { t:"Prima la diga! Senza diga i tronchi lasciati nel fiume scivolano fuori dalla mappa. Usa l'albero qui vicino e costruisci a valle della tana.", at:function(s){ return [X(s,4,3),X(s,11,4)]; }, done:function(s){ return damCount(s)>0; } },
      { t:"Ora risali il fiume: rosicchia gli altri alberi, entra in acqua e posa i tronchi. Arriveranno da soli allo stagno.", at:function(s){ return [X(s,6,1),X(s,2,5)]; }, done:function(s){ return s.stock>0; } },
      { t:"Raccogli i tronchi fermi nello stagno e consegnali alla tana.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"canale-lupo", season:"autumn", name:"Canale e lupo", tag:"Canali e lupo", hours:62, par:50, face:"right", dig:true, stock:2,
    intro:{ kind:null, title:"Sfida: canale e lupo", text:"Il lupo vive su un altopiano, proprio dove crescono gli alberi. L'acqua profonda di un canale è un muro che non può attraversare." },
    goal:"Porta 2 tronchi alla tana.",
    fact:"I canali servono anche come vie di fuga: un castoro sorpreso a terra corre verso l'acqua più vicina e si tuffa.",
    h:["4444444444444","4111111113334","4000111113334","0000111113334","1000111113334","4111111113334","4444444444444"],
    o:[".............",".............","..........T..","S.L.B........","..........T..",".............","............."],
    ranges:[null],
    wolves:[{ den:[11,1], at:[9,2] }],
    solverDig:[[4,3],[5,3],[6,3],[7,3],[8,3],[9,3],[10,3]],
    solution:"w E e E e E e E e c E e E E E e c E E E e NW NW w w w w w w w W e e e e e e e SW SW w w w w w w w W",
    coach:[
      { t:"Scava il canale dritto verso est partendo dallo stagno. Ogni casella di quota 1 si scava in un'ora e poi si riempie.", at:function(s){ return [X(s,4,3),X(s,8,3)]; }, done:function(s){ return s.h[X(s,8,3)]===0||s.stock>0; } },
      { t:"La prima casella dell'altopiano (quota 3) costa tre scavi, ma ne vale la pena: l'acqua profonda è un muro per il lupo.", at:function(s){ return X(s,9,3); }, done:function(s){ return s.h[X(s,9,3)]===0||s.stock>0; } },
      { t:"Dal canale fai un passo a est per rosicchiare. Se il lupo è vicino, batti la coda prima di uscire.", at:function(s){ return X(s,10,3); }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"disgelo", season:"spring", name:"Il disgelo", tag:"Gran finale", hours:50, par:39, face:"right", stock:2,
    intro:{ kind:null, title:"Gran finale: il disgelo", text:"La neve si scioglie e il fiume si gonfia. Sigilla la vecchia diga: il prato si allaga e il legno potrà arrivare a galla fino alla tana." },
    goal:"Acqua a livello 2 e 2 tronchi nella dispensa. E fai entrare i due ospiti.",
    fact:"In primavera lo scioglimento della neve riempie i fiumi. Le dighe dei castori rallentano la piena e trattengono l'acqua per l'estate.",
    h:["44444444444444","41111111111134","41111111111134","41111111111134","00000000000034","43333333333034","43333333333034","44444444444044"],
    o:["..............",".........T....","...L......T...","..............","S.....B.......","...........D..",".....M........",".............."],
    ranges:[[2,2]],
    wolves:[
      { den:[11,1], at:[9,3] },
      { den:[1,6], at:[6,5] }
    ],
    kids:[{ at:[11,7], to:[3,2] },{ at:[11,6], to:[3,2] }],
    solution:"c w se SW nw e e e e e e SE ne nw W W w w w w w w w W e e e e e NE NE w w w w w W",
    coach:[
      { t:"Prima la diga. Il fango è sulla riva sud: dall'acqua batti la coda, così il lupo di quella riva scappa.", at:function(s){ return X(s,5,6); }, done:function(s){ return s.carry==="mud"||damMax(s)>=2; } },
      { t:"Sigilla la vecchia diga: l'acqua sale e il prato si allaga.", at:function(s){ return X(s,11,5); }, done:function(s){ return damMax(s)>=2; } },
      { t:"Ora gli alberi si raggiungono a nuoto: rosicchiali dall'acqua e porta i tronchi alla tana.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"allagata", season:"spring", name:"La valle allagata", tag:"Gran finale", hours:77, par:62, face:"right", stock:2,
    intro:{ kind:null, title:"Gran finale: la valle allagata", text:"Se allaghi il prato, i lupi non possono più attraversarlo. Ma il fango sta dall'altra parte, e prima devi prenderlo." },
    goal:"Tana del prato a livello 2 con 2 tronchi; tana a valle a livello 1, con una diga tutta sua. E fai entrare i due ospiti.",
    fact:"Una famiglia di castori può trasformare una valle in pochi anni: prati allagati, stagni, boschi di salici. Per questo li chiamano ingegneri degli ecosistemi.",
    h:["44444444444444","41111111111134","41111111111134","41111111111134","00000000000034","43333333333034","43333333333034","43333333330034","44444444444044"],
    o:["..............",".........T....","...L......T...","..............","S.....B.......","...........D..","........T.....",".....M....L...",".............."],
    ranges:[[2,2],[1,1]],
    wolves:[{ den:[12,1], at:[8,2] }, { den:[1,7], at:[6,6] }],
    kids:[{ at:[11,5], to:[3,2] },{ at:[11,4], to:[3,2] }],
    solution:"c w se sw SE ne nw e e e e e e SE w w w c se SW SW nw e e e c se sw se SW nw c ne nw ne nw W W w w w w w w w W e e e e e NE NE w w w w w W",
    coach:[
      { t:"Prima il fango: sigilla la vecchia diga e il prato si allaga. Dopo, i lupi non potranno più attraversarlo.", at:function(s){ return [X(s,5,7),X(s,11,5)]; }, done:function(s){ return s.dam[X(s,11,5)]>=2; } },
      { t:"La tana a valle vuole livello 1: costruisci una diga semplice in fondo al fiume, con l'albero della riva sud.", at:function(s){ return [X(s,8,6),X(s,11,8)]; }, done:function(s){ return s.dam[X(s,11,8)]>0; } },
      { t:"Ora porta a nuoto i due tronchi del prato nella tana.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"grande-fiume", season:"spring", name:"Il grande fiume", tag:"Gran finale", hours:88, par:71, face:"up", stock:2,
    intro:{ kind:null, title:"Gran finale: il grande fiume", text:"Il fiume più lungo della valle: corrente, un laghetto e il fango sulla riva del lupo. Usa tutto quello che hai imparato." },
    goal:"Acqua a livello 2 e 2 tronchi nella dispensa.",
    fact:"Le dighe dei castori rallentano i fiumi, alzano le falde e creano zone umide. In alcuni paesi i castori sono stati reintrodotti apposta per proteggere i fiumi dalla siccità e dalle piene.",
    h:["666666666666666","333333355555556","655555251115556","652222211115556","651555555550556","651111111000056","655555555555056","655555555555056","666666666666066"],
    o:["...............","S..............","...T....PPPT...","........PPP....","....T...B..L...","...............","...............","......M........","..............."],
    ranges:[[2,2]],
    wolves:[{ den:[2,3], at:[5,6] }],
    solution:"ne e e nw E E se c e se se SW w w w c w w w sw SE ne e e e e e e SW w w w w w w w w NW NW e e e e e e e NW w w w w w w w nw nw NW NW se se e e e e e e e NW",
    coach:[
      { t:"Prima la diga, a valle della tana, dove il fiume gira verso il basso. L'albero accanto al laghetto è il più comodo: nel laghetto ti muovi gratis.", at:function(s){ return [X(s,11,2),X(s,12,6)]; }, done:function(s){ return damCount(s)>0; } },
      { t:"Con la diga i tronchi posati a monte scendono fino allo stagno. Rosicchia gli alberi lungo il fiume e posali in acqua.", at:function(s){ return [X(s,4,4),X(s,3,2)]; }, done:function(s){ return damMax(s)>=2||s.stock>0; } },
      { t:"Prendi il fango sulla riva del lupo (batti la coda prima di uscire) e sigilla la diga.", at:function(s){ return X(s,6,7); }, done:function(s){ return damMax(s)>=2; } },
      { t:"Consegna i due tronchi alla tana.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return s.stock>=2; } }
    ]
  },
  {
    id:"notte-di-piena", season:"spring", name:"Notte di piena", tag:"Salva tutti", hours:72, par:61, face:"e", ranges:[], solverDig:[],
    intro:{ kind:"both", title:"Sfida: notte di piena", text:"L'ultima notte, la più lunga: arriva la piena e c'è da salvare tutti. Prima i cuccioli, poi la diga, gli ospiti e le scorte." },
    goal:"Cuccioli nel letto, ingresso sott'acqua, i due ospiti in tana, un ramo nella dispensa allagata e verdure in quella asciutta.",
    fact:"Durante le piene di primavera i castori lavorano senza sosta: riparano la diga, spostano i piccoli più in alto e mettono al sicuro le scorte.",
    h:["4444444444444","4333333333334","4113333333334","2112222222222","4113333333334","4333333333334","4444444444444"],
    o:[".............","..T..........","......B..V...","S....L.......",".......T.T...",".............","............."],
    wolves:[{ den:[12,0], at:[11,5] }],
    kids:[{ at:[1,2], to:[5,3] },{ at:[1,4], to:[5,3] }],
    lodgeIn:{ store:1, veg:1, o:["#########","#ZZ.G%%%#","#%%%.%%%#","#%%%.%%%#","#KkkU%%%#"] },
    solution:"se W W ne nw nw w q e se se sw w W e ne nw nw w w q e e se se sw SE c e se W W NW nw w c e se E E w nw W w w w q e e e SE c e ne E sw w W ne nw ne q",
    coach:[ { t:"Prima entra nella tana e porta su i cuccioli: quando alzerai lo stagno la loro stanza si allaga.", at:function(s){ return s.lodges[0].i; }, done:function(s){ return false; } } ]
  }
];
