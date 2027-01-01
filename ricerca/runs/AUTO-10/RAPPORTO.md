# AUTO-10 · A riconosce le posizioni in cui calcolare di più?

**A supera B nel campione, ma il vantaggio dei segnali resta incerto.** A ottiene 299 punti su 576, il **51,91%**. È sopra il 50% contro entrambe le repliche. L’intervallo descrittivo al 95% va dal **49,31% al 54,43%** e comprende la parità. Manca quindi una delle condizioni fissate prima del torneo. La prova non stabilisce nemmeno che le due strategie siano equivalenti.

**Contro C a quota fissa, A segna il 52,26% e B il 52,95%** con circa il 3% di nodi in meno per turno. Il risultato è compatibile con un beneficio della flessibilità di spesa anche quando la decisione si basa su segnali di altre posizioni. Il confronto diretto lascia aperto quanto aggiunga leggere la ricerca in corso. C-PVS resta il riferimento.

[Decisione automatica](esito.json) · [Piano](PIANO.md) · [Tabelle per colore, famiglia e credito](DETTAGLIO.md) · [Archivio e verifiche](VERIFICHE.md)

## Che cosa cambia fra A e B

Tutti scelgono la mossa con PVS sulla scacchiera reale e gli stessi pesi C. C ha un limite fisso di 262.144 nodi. A decide se fermarsi, proseguire o estendere usando il credito personale e i segnali del primo livello utile. B ha lo stesso conto, ma prima di ogni ricerca prende la decisione di A su un ingresso sorteggiato tra i 5.330 punti utili dello studio di AUTO-03, nella fascia del proprio credito. Le repliche B1 e B2 hanno semi indipendenti.

La posizione reale determina sempre se il punto utile viene raggiunto e quanto costa un arresto. Senza punto utile il limite resta ordinario. La [costruzione di B](STRATEGIE.md) e il [confronto con il C++20](parita.json) precedono la prima partita. Nessun addestramento o ritocco.

## Risultati sulle stesse 144 aperture

| Primo giocatore e avversario | Vinte | Patte | Perse | Punti | Punteggio | Intervallo 95% |
|---|---:|---:|---:|---:|---:|---:|
| **A–B, primaria** | **243** | **112** | **221** | **299/576** | **51,91%** | **49,31–54,43%** |
| A–B1 | 120 | 58 | 110 | 149/288 | 51,74% | 48,09–55,56% |
| A–B2 | 123 | 54 | 111 | 150/288 | 52,08% | 48,78–55,03% |
| A–C | 126 | 49 | 113 | 150,5/288 | 52,26% | 48,78–55,73% |
| **B–C, media** | **243** | **124** | **209** | **305/576** | **52,95%** | **50,17–55,73%** |
| B1–C | 118 | 69 | 101 | 152,5/288 | 52,95% | 49,65–56,42% |
| B2–C | 125 | 55 | 108 | 152,5/288 | 52,95% | 50,17–55,73% |

![Punteggi e intervalli al 95% per le cinque serie e le due medie](intervalli.svg)

Le cinque serie comprendono **1.440 partite** a colori invertiti. Le due righe di sintesi mostrano la media delle percentuali e sommano i conteggi delle repliche. A–C è giocata una sola volta. I [10.000 ricampionamenti comuni](MISURE.md) mantengono insieme le sei radici di ciascuna famiglia, i colori e le repliche. Le campagne precedenti non contribuiscono ai punteggi.

Contro B, A ottiene 170/288 con il Bianco (59,03%) e 129/288 con il Nero (44,79%). Nelle [24 famiglie](DETTAGLIO.md#famiglie-e-colori) è sopra la parità in 13, alla pari in 3 e sotto in 8. Contro C, l’intervallo della media di B è appena sopra il 50%. Quelli di A e della sola B1 includono la parità. Il confronto A–B resta la misura primaria.

## Quanti nodi hanno speso

Le medie includono tutti i turni fuori libro e addebitano anche le risposte riusate. Le azioni e le loro frequenze si riferiscono ai soli punti utili.

| Serie | Nodi/turno del primo | Nodi/turno del secondo | Scarto del secondo rispetto al primo |
|---|---:|---:|---:|
| A–B1 | 254.126,69 | 253.780,79 | −0,14% |
| A–B2 | 253.827,42 | 253.788,13 | −0,02% |

| Serie e giocatore | Turni | Senza punto | Arresti | Ordinarie | Estensioni | Saldo finale medio |
|---|---:|---:|---:|---:|---:|---:|
| A–B1 · A | 16.463 | 1.636 | 67,83% | 2,93% | 29,24% | 458.295 |
| A–B1 · B1 | 16.456 | 1.630 | 66,99% | 2,68% | 30,33% | 477.864 |
| A–B2 · A | 15.906 | 1.596 | 67,91% | 2,87% | 29,22% | 459.318 |
| A–B2 · B2 | 15.892 | 1.557 | 66,84% | 2,76% | 30,39% | 461.081 |

**Entrambe le repliche sono comparabili secondo il piano.** Gli scarti B meno A per arresti, ordinarie ed estensioni sono rispettivamente −0,84, −0,26 e +1,09 punti percentuali per B1, −1,07, −0,11 e +1,18 per B2. Le [otto verifiche aggregate](confronto.json) rientrano nelle tolleranze del 5% sui nodi e di 5 punti per ciascuna frequenza.

La spesa varia con il credito. Con almeno tre quote disponibili, B1 estende nel 64,68% dei punti utili contro il 55,86% di A, B2 nel 66,40% contro il 55,44%. In questa fascia B spende il 7,52% e il 9,83% in più per turno. Con una sola quota intera spende invece il 3,12% e il 5,26% in meno. Questi [scarti per fascia](DETTAGLIO.md#confronti-diretti-per-fascia-di-credito) descrivono come si arriva a costi medi simili. Il criterio prefissato usa solo i valori aggregati per replica.

| Serie contro C | Nodi/turno del primo | Nodi/turno di C |
|---|---:|---:|
| A–C | 254.189,67 | 262.129,65 |
| B1–C | 254.215,83 | 262.069,19 |
| B2–C | 253.969,42 | 262.069,37 |

Nei rispettivi confronti con C, A usa il 3,03% di nodi in meno e B il 3,04% in meno unendo i turni delle repliche. Un limite fisso può lasciare un piccolo residuo quando si completa la profondità massima. Questi confronti riguardano il costo in nodi. Non forniscono una stima Elo o conclusioni a tempo uguale.

## Integrità della prova

Il [registro dei tempi](tempi.json) riporta 2.962,736 secondi su 7.200, in una sola sessione con 12 partite simultanee. Nessuna anomalia o vittoria tecnica. Il [riscontro indipendente](riscontro.json) conferma punteggi, costi e decisione. Sono disponibili [PGN](partite.pgn.gz), [registri UCI](uci), [prova di coerenza](coerenza.json) e [comandi di ricalcolo](VERIFICHE.md). Nessuna promozione.
