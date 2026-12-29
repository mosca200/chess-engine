# P02-02 · Qualità delle mosse a tempo uguale

**Esito inconcludente.** A 50 ms SogliaConferma ottiene **3 scelte nette su 800**, pari a **+0,375 ogni 100 coppie** rispetto a PVS. L’IC 95% va da −0,453 a +1,151. Il segno resta positivo a 200 ms e a 50 ms non ci sono casi incerti. Due condizioni del piano non sono soddisfatte. Il guadagno osservato è inferiore a una scelta ogni 100 e l’intervallo comprende zero. Nessuno dei due metodi supera il criterio.

[Tabelle complete](risultati.md) · [Coppie](coppie.csv) · [Esempi con storia UCI](esempi.md) · [Ricalcolo](#riproduzione)

| Budget | Coppie | Mosse identiche | A favore di SogliaConferma | A favore di PVS | Sotto soglia o pari | Incerte | Saldo per 100 | IC 95% |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 65.536 nodi | 400 | 391 | 1 | 2 | 6 | 0 | −0,250 | −1,187 … +0,525 |
| **50 ms** | **800** | **778** | **5** | **2** | **15** | **0** | **+0,375** | **−0,453 … +1,151** |
| 200 ms | 800 | 780 | 4 | 0 | 14 | 2 | +0,500 | 0,000 … +1,276 |

La misura primaria è 100 × (5 − 2) / 800. L’attribuzione di tutti gli incerti a un metodo lascia invariati i saldi a 50 ms e a nodi fissi. A 200 ms gli estremi sono +0,250 e +0,750. Entrambi gli incerti sono repliche di `O-Caro-Kann_Defense-5`. La profondità comune di 6, inclusa la mossa forzata, eguaglia quella di SogliaConferma.

## Dove le scelte differiscono

A 50 ms nei **mediogiochi** ci sono 20 divergenze su 400 coppie. Cinque favoriscono SogliaConferma su quattro radici, con saldo +1,250 e IC 95% da +0,249 a +2,525. Nelle **tattiche** entrambe le divergenze su 400 favoriscono PVS sulla stessa radice, con saldo −0,500 e IC da −1,554 a 0,000. Il criterio preregistrato riguarda il totale. A 200 ms ciascun gruppo ha saldo +0,500 su 400 coppie. A nodi fissi i saldi sono +0,500 e −1,000 su 200 coppie per gruppo.

- Su `O-Alekhine_Defense-6` a 50 ms SogliaConferma sceglie `e8f7` e PVS `h8h6`. A profondità comune 7 il giudice stima −456 contro −571 cp per il Nero, un vantaggio di 115 cp.
- Su `0nyuD` a 50 ms PVS sceglie `e6c4`, prima risposta Lichess, e SogliaConferma `h2h3`. A profondità 7 il giudice stima +475 contro −115 cp per il Bianco. È la stessa scelta nelle due repliche.
- Su `0fjIL` a 200 ms SogliaConferma sceglie `c4c5`, prima risposta Lichess, contro `e5e6` di PVS. A profondità 8 le stime sono +177 e +2 cp per il Bianco.

Sulle 400 coppie tattiche a 50 ms PVS concorda con la prima risposta Lichess 352 volte, SogliaConferma 350 e la mossa libera di AlphaBeta 368. A 200 ms gli accordi sono 356, 358 e 368. La corrispondenza con la prima risposta non dimostra che la linea sia stata risolta per intero.

## Errori comuni

A 50 ms il giudice attribuisce a entrambi una perdita di almeno 100 cp in **22 coppie su 800**, corrispondenti a **11 radici** nelle due repliche. Sono sei mediogiochi e cinque tattiche. A nodi fissi ricorrono le stesse 11 radici su 400. A 200 ms rimangono 4 coppie su 800, relative a due radici. In tutti i casi i due metodi scelgono la stessa mossa. Nessun matto favorevole del riferimento mancato da entrambi, nessun matto contrario da contare separatamente e nessuna terna incerta.

In [`0PU3m`](esempi.md#perdita-comune-in-centipedoni) a 50 ms entrambi giocano `a7a5`. Per il Nero la stima a profondità 12 è −780 cp contro −43 cp per `g4h4`, che coincide con la soluzione. Un altro esempio, `O-Kings_Gambit_Accepted-7`, persiste a tutti i budget. La storia completa è la seguente.

```text
position startpos moves e2e4 e7e5 f2f4 e5f4 g1f3 d7d6 b1c3 b8d7 d2d4 g7g5 h2h4 g5g4 f3g1 g8f6 c1f4 a7a5 g1e2 b7b5 a2a4 b5b4 c3d5 f6e4 c2c4 c7c6 d5e3 h7h5 b2b3 c6c5 g2g3 f7f6 f1g2 c8b7 d1b1 d8e7
```

Entrambi giocano `d4d5`. Aggiungendo separatamente `d4d5` ed `e3f5` alla storia, il giudice stima +9 contro +233 cp per il Bianco a profondità 8, uno scarto di 224 cp.

## Osservazioni e limiti

**Profondità.** A 50 ms SogliaConferma completa più livelli in 15 delle 22 divergenze e meno livelli nelle altre 7. Le cinque scelte favorevoli cadono nel primo insieme, le due sfavorevoli nel secondo. A 200 ms le quattro favorevoli arrivano ancora da ricerche più profonde. È un’associazione descrittiva su pochi casi con repliche correlate.

**Budget effettivo.** Nessuna riserva e nessuno sforamento sulle 4.000 ricerche. Su 26 radici SogliaConferma raggiunge il tetto di profondità 128 prima di esaurire il budget, anche a nodi fissi. Il [controllo con chess.js](controlli.log) conferma lo stesso matto immediato per entrambi in tutte le 130 coppie su queste radici. Il limite assegnato è identico, le visite consumate possono differire. Il tetto alza la profondità media di SogliaConferma. La mediana a 50 ms è 5 per entrambi.

**Certezza.** Alle 400 ricerche libere corrispondono 504 figli distinti entro radice. Massimo quattro ricerche per radice, oltre a due riscaldamenti esterni per l’intera fase. I 26 figli terminali sono matti immediati. Nessun reclamo alla radice o nei figli. Tutte le divergenze giudicabili e tutti gli errori comuni dipendono da stime. Il giudice condivide il valutatore e può ripetere errori dei due metodi. Le partite sintetiche e le tattiche del prefisso sono un campione di sviluppo.

**Ipotesi.** Completare un livello in più potrebbe permettere di vedere una risposta critica. Un orizzonte simile o un limite comune del valutatore potrebbero spiegare le mosse identiche penalizzate dal giudice. Questa prova non isola i meccanismi e non misura la forza in partita.

## Protocollo e provenienza

[Mandato ebaf645](https://github.com/mosca200/chess-engine/blob/ebaf64579a4727519ee62591a64069d633710c47/ORCHESTRATORE.md) · [Piano 79c7574](https://github.com/mosca200/chess-engine/commit/79c7574354c1a9f71ccf7c5bbc8fcbc1c0094ead) · [Preparazione 3b2b600](https://github.com/mosca200/chess-engine/commit/3b2b60002d6529405f9f4a079cd37f4cd9caab92) · [Campione e calendario feaafcf](https://github.com/mosca200/chess-engine/commit/feaafcfb4ee273e2f3d23f7ac7d730c7acdcc121)

Il [piano](piano.json) precede l’estrazione. Il [congelamento](congelamento.json) del 29 dicembre 2026 alle 16:53:20 UTC precede la prima misura delle 16:54:07 UTC. L’esecuzione del [calendario](calendario.json) termina alle 17:01:02 UTC. AlphaBeta conclude il giudizio alle 17:12:03 UTC. I tre registri JSON indicano ambiente, orari UTC, commit, eseguibile, saluto UCI e hash dei grezzi. Il ramo di prova è `esperimenti/p02-02`.

### Campione

- [400 radici](campione.json) di partite distinte, 100 per colore in ciascun gruppo. Almeno due scelte legali. Per le esclusioni ho confrontato ID, partita, FEN, posizione senza contatori e orbita delle [simmetrie ammesse](../../replica/simmetrie.mjs), anche contro i 1.760 casi del laboratorio che comprendono i 320 di sviluppo, e i 960 di [T03-03](../20261223T230937570Z-T03-03-d4/manifest.json). Ho riservato le orbite dei due riscaldamenti.
- **200 mediogiochi** da 25 famiglie di aperture, 6–9 radici per famiglia. Dalle varianti SAN sono proseguito con AlphaBeta a 4.096 nodi per mossa. Il seme 52020 determina l’ordine dei candidati fra la 24ª e la 40ª semimossa del colore voluto. Fuori scacco, almeno 16 pezzi. Nessun filtro sul valore della posizione o sull’accordo dei metodi. La storia parte dalla posizione iniziale. Delle 204 linee considerate quattro hanno richiesto una sostituzione. Le partite accettate differiscono già nelle prime 24 semimosse.
- **200 tattiche** da una permutazione con seme 52021 delle righe dati 32.769–82.731 della [fonte locale](../../replica/dati/fonte.json). Per ogni riga valgono la FEN iniziale, con i suoi contatori, e la prima mossa del prefisso. Le ripetizioni antecedenti alla FEN sono ignote. La prima risposta della soluzione viene confrontata solo nel ricalcolo a giudizio concluso. Il motore riceve esclusivamente la posizione e le mosse già giocate. Il primo tag di apertura assegna 40 tattiche a 20 famiglie, di cui 13 condivise con i mediogiochi. Per le altre 160 tattiche l’unità è la partita.
- [53 scarti](esclusioni.json) di candidati, inclusi tentativi nella stessa linea. 16 scacchi, una FEN già accettata, sette semimosse oltre il termine della partita, un matto, tre linee ripetute e 25 tattiche oltre quota del Bianco. Il [registro di preparazione](preparazione.json) conta 5.516 ricerche.

### Macchina e acquisizione

Stesso [eseguibile Release](build.json) per preparazione, confronto e giudice, ricompilato da [bd21237](https://github.com/mosca200/chess-engine/commit/bd21237932581b11d9f78e8bf897590e561b46ab). SHA-256 `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c`. Clang e LLD 23.1.8, CMake 4.5.2, Ninja 1.13.2, Windows x64 10.0.26300, Ryzen 7 5800X, Node.js 24.19.0, chess.js 1.4.0. Il [controllo della build](build.log) confronta 64 input, 13 strumenti e 11 eseguibili con P01-03.

Una ricerca per volta, un thread, TT da 120 MiB. Ogni richiesta riparte con `ucinewgame`, tracce e riuso delle difese disattivati, profilo Off e `SearchMode` esplicito. La [sessione UCI](../../banco/sessione.mjs) attende `readyok` prima del cronometro e misura da `go` a `bestmove` in nanosecondi. Controllo della [risposta](../../banco/risposta.mjs), delle mosse legali e degli avvisi. Sono esterne al campione entrambe le posizioni di riscaldamento a 16.384 nodi.

Un solo passaggio sul calendario generato con seme 52022. A ogni budget ciascun metodo parte per primo su 50 radici per gruppo e colore. Secondo giro nello stesso ordine di radici e a metodi invertiti per le due prove a tempo. In [misure.json](misure.json) figurano le quattro ricerche di riscaldamento e tutte le 4.000 misure. Una riserva è una scelta senza profondità completa. Uno sforamento è un tempo esterno strettamente superiore al limite nominale. Entrambi restano nell’analisi.

### Giudizio e analisi

Per ogni radice il [giudice](giudice.json) AlphaBeta sceglie liberamente a 1.048.576 nodi, poi esamina allo stesso budget ogni mossa distinta proposta da almeno uno dei tre, aggiungendola alla storia con `position … moves`. I figli sono condivisi solo entro la stessa radice e mossa. La valutazione della mossa di riferimento usa la ricerca sul figlio. La libera ne stabilisce l’identità.

Il [giudizio](../../qualita/giudizio.mjs) inverte il segno dei valori del figlio. Per ogni confronto usa il minimo delle profondità complete dei figli stimati più la mossa forzata. La terna per gli errori comuni può avere una profondità diversa dal duello. Una stima deve superare la profondità di entrambi i metodi. Altrimenti il caso è incerto. Il matto immediato prevale sulle patte automatiche, il reclamo dichiarabile con la mossa vale zero e il reclamo già disponibile garantisce almeno la patta. I matti annunciati dalla ricerca restano stime. Esiti interamente determinati dalle regole sono certi.

Un matto favorevole prevale sui cp, i cp sul matto contrario. Stesso esito di matto, stessa mossa o scarto inferiore a 50 cp valgono zero. Gli incerti contano nel denominatore e valgono zero nel saldo. Gli estremi attribuiscono a turno tutti gli incerti a un metodo. Errori comuni se entrambi perdono almeno 100 cp rispetto al riferimento o entrambi mancano il suo matto favorevole. Come da piano, il matto contrario rispetto a un riferimento ordinario con perdita anche per l’altro metodo è indicato separatamente, senza attribuirgli un valore in cp.

L’[analisi](../../qualita/analisi.mjs) estrae con reinserimento tante unità quante sono le famiglie note e le partite prive di famiglia. Una stessa etichetta riunisce i due gruppi nel totale. Chiavi ordinate `f:` e `g:`, seme 52023 con un unico flusso per totale, mediogiochi e tattiche in sequenza. Per ogni estrazione si conservano tutte le coppie e repliche dell’unità e si ricalcola il rapporto sul numero di coppie estratte. Stessi indici fra budget, 10.000 campioni per insieme, IC percentile ai ranghi 250 e 9.750. Decisione sui valori non arrotondati.

## Riproduzione

Dalla radice del ramo con le dipendenze della [guida](../../README.md#p02-02--qualità-delle-mosse-a-tempo-uguale) già disponibili, eseguire senza motore i comandi seguenti.

```powershell
node --test ricerca/qualita/test.mjs
node ricerca/qualita/estrai.mjs
node ricerca/qualita/rapporto.mjs verifica
```

[Prove mirate](../../qualita/test.mjs) su prospettiva e segno, profondità e soglie, terminali e reclami, trasposizioni e simmetrie, proposte e limite di ricerche, calendario, riserve e sforamenti, duplicati, denominatori, unità di ricampionamento e regola di decisione. [Verifica in clone separato](offline.log) senza eseguibile. Il ricalcolo ricostruisce le richieste, convalida i grezzi, confronta i risultati byte per byte e ricontrolla [SHA256SUMS](SHA256SUMS). Il tempo esterno è un’osservazione della singola campagna e non è riproducibile con una nuova esecuzione.

Per tracciare una coppia usare ID, budget, replica e metodo in [coppie.csv](coppie.csv) e nelle [misure](misure.jsonl.gz). Per il [giudice](giudice.jsonl.gz) usare ID e mossa forzata, nulla per la libera. Nel [registro delle aperture](preparazione.jsonl.gz) la chiave è partita e semimossa. Ciascuna riga JSON dei gzip contiene richiesta completa, righe UCI, tempo esterno e riepilogo. Nel CSV `duel` indica il giudizio sulle due proposte, `triple` quello con il riferimento, `sign` il contributo di SogliaConferma e `common` il tipo di perdita comune. Le celle vuote indicano dati non applicabili. [Risultati non arrotondati](risultati.json).

I seguenti comandi sono il registro dell’unica acquisizione, eseguiti ai rispettivi commit prima e dopo il congelamento. I log della [build](build.log), della [preparazione](preparazione.log), dell’[acquisizione](acquisizione.log), dei [controlli sulle misure](controlli.log) e del [ricalcolo](test.log) conservano comandi ed esiti. `<strumenti>` indica la directory locale della toolchain. Il clone `old` contiene la build di riferimento, il clone affiancato `new` contiene l’esperimento. Gli script di scrittura rifiutano di sovrascrivere i grezzi.

```text
node ricerca/qualita/estrai.mjs ../old/ricerca/build/motore.exe
node ricerca/qualita/confronto.mjs ../old/ricerca/build/motore.exe
node ricerca/qualita/rapporto.mjs crea
```
