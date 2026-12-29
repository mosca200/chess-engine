# P04-05 · Andrea Engine contro Stockfish 19 a forza limitata

**Vantaggio di Stockfish a questa impostazione.** Andrea ha ottenuto **55 punti su 192 (28,646%)**. L’intervallo al 95% va dal **21,875% al 35,417%**. La serie è tecnicamente valida. Tutte le 96 coppie sono entrate nel calcolo.

A 2 s + 20 ms per mossa, Stockfish 19 con `UCI_Elo=1800` è un avversario impegnativo per Andrea. Se l’obiettivo è ottenere un confronto più equilibrato, suggerisco di valutare un’impostazione inferiore in un incarico separato. Questo singolo livello non permette di indicare quale. La [documentazione UCI](https://official-stockfish.github.io/docs/stockfish-wiki/UCI-Protocol-and-Stockfish-Commands.html) indica una calibrazione a 120 s + 1 s. Il risultato riguarda i due eseguibili, il limite, la cadenza e le aperture qui provate. Non consente di assegnare un Elo assoluto ad Andrea né di valutare la forza massima di Stockfish.

[Mandato](https://github.com/mosca200/chess-engine/blob/2797945d25f2c86ebe27b6d13909d0757cb687ae/ORCHESTRATORE.md) · [Preregistrazione](https://github.com/mosca200/chess-engine/commit/7e7aceac72db771e7529f659795a8281fd9513a3) · [Piano](piano.json) · [Tabulati](risultati.md) · [PGN](partite.pgn) · [Ricalcolo offline](offline.log)

## Risultati dal lato di Andrea

| Andrea | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |
|---|---:|---:|---:|---:|---:|---:|
| Bianco | 96 | 34 | 6 | 56 | 37,0 | 38,542 |
| Nero | 96 | 17 | 2 | 77 | 18,0 | 18,750 |
| Totale | 192 | 51 | 8 | 133 | 55,0 | 28,646 |

Ogni riga comprende 6 coppie. Le terne riportano vittorie, patte e sconfitte di Andrea.

| Famiglia | V / P / S | Punti su 12 | % | Bianco V / P / S | Punti su 6 | Nero V / P / S | Punti su 6 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Benoni | 1 / 0 / 11 | 1,0 | 8,333 | 1 / 0 / 5 | 1,0 | 0 / 0 / 6 | 0,0 |
| Caro-Kann | 2 / 1 / 9 | 2,5 | 20,833 | 2 / 0 / 4 | 2,0 | 0 / 1 / 5 | 0,5 |
| Catalana | 6 / 0 / 6 | 6,0 | 50,000 | 3 / 0 / 3 | 3,0 | 3 / 0 / 3 | 3,0 |
| Olandese | 5 / 1 / 6 | 5,5 | 45,833 | 3 / 1 / 2 | 3,5 | 2 / 0 / 4 | 2,0 |
| Inglese | 5 / 0 / 7 | 5,0 | 41,667 | 4 / 0 / 2 | 4,0 | 1 / 0 / 5 | 1,0 |
| Francese | 4 / 0 / 8 | 4,0 | 33,333 | 3 / 0 / 3 | 3,0 | 1 / 0 / 5 | 1,0 |
| Grünfeld | 5 / 2 / 5 | 6,0 | 50,000 | 4 / 1 / 1 | 4,5 | 1 / 1 / 4 | 1,5 |
| Italiana | 3 / 0 / 9 | 3,0 | 25,000 | 2 / 0 / 4 | 2,0 | 1 / 0 / 5 | 1,0 |
| Gambetto di Re | 2 / 0 / 10 | 2,0 | 16,667 | 2 / 0 / 4 | 2,0 | 0 / 0 / 6 | 0,0 |
| Est-indiana | 2 / 1 / 9 | 2,5 | 20,833 | 1 / 1 / 4 | 1,5 | 1 / 0 / 5 | 1,0 |
| Nimzo-indiana | 5 / 0 / 7 | 5,0 | 41,667 | 4 / 0 / 2 | 4,0 | 1 / 0 / 5 | 1,0 |
| Gambetto di Donna | 1 / 0 / 11 | 1,0 | 8,333 | 0 / 0 / 6 | 0,0 | 1 / 0 / 5 | 1,0 |
| Ovest-indiana | 2 / 3 / 7 | 3,5 | 29,167 | 0 / 3 / 3 | 1,5 | 2 / 0 / 4 | 2,0 |
| Spagnola | 1 / 0 / 11 | 1,0 | 8,333 | 1 / 0 / 5 | 1,0 | 0 / 0 / 6 | 0,0 |
| Siciliana | 3 / 0 / 9 | 3,0 | 25,000 | 2 / 0 / 4 | 2,0 | 1 / 0 / 5 | 1,0 |
| Slava | 4 / 0 / 8 | 4,0 | 33,333 | 2 / 0 / 4 | 2,0 | 2 / 0 / 4 | 2,0 |

![Percentuali di Andrea per famiglia e intervallo complessivo](famiglie.svg)

Andrea ha raccolto 19 punti in più col Bianco che col Nero. In 14 famiglie su 16 è rimasto sotto il 50%, in Catalana e Grünfeld ha ottenuto 6 punti su 12. Le singole famiglie hanno solo sei coppie ciascuna. Le differenze per famiglia e colore sono descrittive. La distribuzione nelle [96 coppie](coppie.csv) è di 50, 2, 31, 6 e 7 coppie rispettivamente a 0, ½, 1, 1½ e 2 punti.

### Decisione preregistrata

Il punteggio è `100 × (51 + 8/2) / 192`. Per ognuno dei [10.000 campioni](bootstrap.csv), Mulberry32 con seme 54055 ha estratto 16 famiglie con reinserimento dall’elenco in ordine ASCII. Ogni estrazione include tutte le 12 partite della famiglia, anche quando si ripete. I ranghi 250 e 9.750 da uno dei totali ordinati valgono **84 e 136 mezzi punti su 384**. L’intervallo è non degenere e anche 136 è inferiore alla soglia di 192 mezzi punti. Il [riscontro indipendente](riscontro.log) legge i due PGN e replica i 10.000 totali con aritmetica BigInt. Tutti coincidono. Le statistiche automatiche di rating di fastchess restano nei grezzi e non entrano nella decisione.

## Calendario e separazione

Il [calendario congelato](aperture.pgn) usa sei blocchi di 16 linee, una per famiglia in ciascun blocco. Sono righe intere da 8 a 22 semimosse del [catalogo archiviato](../P04-02/fonte), mescolate con Mulberry32 54005 e selezionate a rotazione fra i codici disponibili. Nessuna valutazione o risultato ha guidato la scelta. Le [righe di origine](aperture.json) indicano file, numero di riga e radice.

- [174 codici ECO esclusi](esclusioni.json) su 14 fonti e 7.957 sequenze, comprese le ripetizioni fra registri. Contano tutti i prefissi SAN esatti riconosciuti, anche nelle riserve e nei calendari mai completati. Le 200 tattiche P02-02 con sola FEN sono prive della storia necessaria. L’assenza di un codice fra i prefissi riconosciuti non esclude una trasposizione o una lacuna del catalogo.
- **85 codici selezionati e 96 radici distinte**. Le famiglie e i primi tratti possono ricorrere. Il [controllo sulle posizioni](separazione.json) considera le simmetrie del banco e 176.523 classi storiche, comprese le aperture e le posizioni di gioco di P04-04. Nessuna collisione fra radici, con lo storico o con posizioni intermedie delle linee. Il campione resta esplorativo ed è escluso da una prova finale di superiorità.

## Integrità della serie

Il [registro](serie.json) collega il commit preregistrato, le impronte delle copie verificate e i comandi effettivi. Su Windows x64, Ryzen 7 5800X, fastchess v1.8.3-alpha ha eseguito una sola partita alla volta, prima con Andrea bianco poi a colori invertiti. Tutti e tre i processi erano a priorità normale. Nessun ponder, tablebase, libro interno, aggiudicazione anticipata, SPRT, sostituzione o estensione.

- **Andrea Engine** [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983), stesso codice di produzione di [0519303](https://github.com/mosca200/chess-engine/commit/05193037fc7959a55062a0cac67cfb720d0e3401), identità UCI `Ricerca 0.1`, un thread. In ogni partita `SearchMode=PVS`, `ProfileSearch=Off`, `TraceQuestions=false`, `ReuseDefense=false`. Le 8.988 ricerche confermano PVS e 125.829.120 byte di TT.
- **Stockfish 19** Windows x86-64 universal, `Threads=1`, `Hash=120`, `UCI_LimitStrength=true`, `UCI_Elo=1800` inviati in ogni partita solo a Stockfish. Le 9.028 ricerche confermano la rete incorporata `nn-1a298aa575a0.nnue`. Nessuna uscita di Stockfish ha guidato la ricerca di Andrea.
- **Durata** di 934,685 s, dalle 21:05:01 alle 21:20:35 UTC del 29 dicembre 2026. Due campioni preliminari all’1,88% e 2,89% di CPU. Su [189 campioni](carico.json) complessivi, massimo 16,72% di CPU totale e 0,106 core per il processo esterno più attivo. Nessuna sovrapposizione scacchistica rilevata o soglia superata. Il campionamento a cinque secondi può perdere carichi brevi.
- **Controlli** su 20.500 semimosse, 2.484 di libro e 18.016 giocate dai motori. PGN, [eventi](eventi.jsonl.gz) e [traccia UCI](arbitro.log.gz) concordano su posizioni, mosse e orologi. Minimo residuo registrato 107 ms. Verificati 184 matti, quattro ripetizioni, tre patte per la regola delle 50 mosse e una per materiale insufficiente. Nessun crash, mossa illegale, tempo scaduto o coppia incompleta. Tutti i 48 riepiloghi dell’[arbitro](stdout.log.gz) concordano con il [ricalcolo](risultati.json).

### Avvisi e classificazioni

Fastchess ha emesso 4.315 avvisi per una differenza fra la prima mossa dell’ultima variante principale di Stockfish e la sua `bestmove`. Il [controllo UCI](../../esterno/uci.mjs) ha riprodotto esattamente i 4.315 casi. Tutte le mosse giocate coincidono con la risposta finale del motore e sono legali. È un comportamento compatibile con la forza limitata. Il suffisso `ponder` di alcune risposte non ha avviato ricerche sul tempo altrui. Nessun altro avviso o errore.

Sei tag ECO di fastchess differiscono dal codice della riga estratta. Nelle partite 91–92 l’arbitro registra A65 anziché E81, nelle 101–102 D45 anziché D48, nelle 163 e 164 rispettivamente D37 e D39 anziché D24. Le mosse di libro sono identiche a quelle programmate in ogni caso. Per l’analisi resta valida la famiglia del calendario iniziale.

## Tre posizioni istruttive

Nelle 133 sconfitte, all’ultima decisione di Andrea ogni mossa legale permetteva un matto in una. In 80 casi c’era una sola mossa. Alla decisione precedente, **in tre casi** Andrea poteva ancora evitare tutti i matti entro due mosse avversarie. La [verifica a posteriori](../../esterno/diagnosi.mjs) enumera le alternative legali con la storia di partita, comprese le risposte senza scacco. Le FEN precedono la mossa evidenziata. Le continuazioni sono quelle giocate.

### Partita 4 · Olandese, Andrea nero

`rnbq1b1r/pp2p1p1/2p1k1Bp/7Q/5B2/2p5/PPP2RpP/R5K1 b - - 5 15`

**15...Kf6** 16.Bc7+ Ke6 17.Qf5#. L’alfiere libera la colonna f per la torre. Anche l’altra risposta 16...Bf5 permette 17.Qxf5#. Prima dello scacco, quattro scelte fra le 24 mosse legali evitavano il matto entro due, fra cui 15...Qd5.

### Partita 122 · Nimzo-indiana, Andrea nero

`5rk1/4qp1R/4n1p1/rpp1n3/p7/B1P4Q/P1B3PP/5RK1 b - - 5 28`

**28...Qe8** 29.Rh8+ Kg7 30.Qh6#. Lo scacco di torre lascia al re la sola g7. Sei mosse su 35 evitavano il matto entro l’orizzonte verificato, compresa 28...Qf6.

### Partita 129 · Benoni, Andrea bianco

`r1bk4/7q/pP1p4/2pPbPpr/4PP2/2NB4/1P3R2/R2Q2K1 w - - 1 23`

**23.b7** Rh1+ 24.Kg2 Qh3#. L’avanzata del pedone lascia entrare la torre sulla colonna h. Anche qui la risposta del re è unica. Dodici mosse su 46 evitavano il matto entro due, fra cui 23.Qxh5 che elimina la torre.

**Limite della diagnosi.** Le alternative provano che si poteva evitare il matto così rapido. Non provano che Andrea potesse pattare o vincere. Nei tre casi [l’ultima profondità dichiarata da Andrea](posizioni.log) era 3 e i punteggi erano rispettivamente +171, +216 e +386 centipawn. La profondità 3 ricorre in 94 delle 8.988 ricerche di Andrea. Il matto arriva alla quarta semimossa dalla posizione mostrata. Questo suggerisce di esaminare la gestione degli scacchi e il completamento dell’iterazione successiva. Le tracce non identificano la causa interna e i tre esempi non spiegano da soli il divario complessivo.

## Come verificare

[Comandi ed ambiente](comandi.md) · [Impronte del congelamento](congelamento.json) · [SHA-256 dei dati](SHA256SUMS) · [Acquisizione](acquisizione.log) · [Riscontro e controlli mirati](riscontro.log)

Il [clone di verifica](offline.log) parte dal [commit dei dati](https://github.com/mosca200/chess-engine/commit/39ad6887e85f1fe45e691b49c4657d3d183c63ee), senza motori, rete NNUE o build. Dalla radice con Node.js 24.19.0 e chess.js 1.4.0 locale, il ricalcolo si esegue senza connessione e senza giocare altre partite.

```powershell
node --test ricerca/esterno/aperture.test.mjs ricerca/esterno/eco.test.mjs ricerca/esterno/statistiche.test.mjs
node ricerca/esterno/aperture.mjs verifica
node ricerca/esterno/rapporto.mjs verifica
node --test ricerca/esterno/uci.test.mjs
node ricerca/esterno/diagnosi.mjs
```

La serie è chiusa. Il ramo sperimentale resta in attesa di riesame.
