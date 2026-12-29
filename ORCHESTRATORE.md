# P02-08 · Riconoscere il matto immediato in quiescenza

**Sei lo sviluppatore.** Realizza un solo candidato sperimentale che riconosca anche i matti in una mossa senza cattura né promozione in quiescenza. Verifica le scelte a tempo breve e misura il costo. Nessun torneo in questo incarico. Pubblica il risultato sul ramo sperimentale e fermati per il riesame.

## Perché intervenire

Ho approvato [P04-05](ricerca/runs/P04-05/RAPPORTO.md). Contro Stockfish 19 con forza limitata a `UCI_Elo=1800`, Andrea ha ottenuto 55/192 punti a 2 s + 20 ms per mossa. Nelle partite 4, 122 e 129 l’ultima profondità pubblicata era 3. Dopo la scelta di Andrea, uno scacco e una risposta, la donna avversaria ha dato matto alla quarta semimossa con una mossa senza cattura. In tutti e tre i casi esistevano difese contro il matto entro due mosse avversarie. L’esito a gioco perfetto resta ignoto.

Fuori scacco, [Local::quiescence](ricerca/src/engine/local.cpp) scarta le mosse senza cattura né promozione dopo aver gestito la valutazione statica e i reclami. Verifica se questo limite spiega le scelte osservate. Distingui sempre la profondità completata dal lavoro dell’iterazione interrotta. I tre casi sono regressioni note e non misurano il guadagno di forza.

## Base e perimetro

Aggiornati da GitHub e crea `esperimenti/p02-08` da `origin/main` al commit di questo mandato, in una copia pulita. Preserva il lavoro locale, la cartella privata `partite/`, i profili Cute Chess, gli archivi e il mandato. Riferimento congelato [5fc9244](https://github.com/mosca200/chess-engine/commit/5fc9244b7bf9d40b176607ae7f0535885868d572), stesso codice di [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983). SHA-256 Release `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e`. Usa una copia verificata del binario stabile o ricompila il riferimento separatamente.

- Nei nodi di quiescenza fuori scacco ancora aperti dopo i tagli validi, considera anche una mossa tranquilla che dia **matto immediato**. Riconosci il matto sulla posizione risultante, con tutte le difese legali. Usa il medesimo punteggio e la stessa distanza che otterresti visitando il figlio terminale. Uno scacco con una difesa non basta. Mantieni invariata la gestione in scacco, dove si cercano già tutte le evasioni.
- Puoi usare un filtro economico per individuare gli scacchi possibili. Verificane la completezza anche per scoperte e arrocco. Evita una generazione completa delle risposte per ogni mossa tranquilla. Escludi estensioni generali di scacco, eccezioni per le tre posizioni, ritocchi al valutatore, all’ordinamento, alle cadenze o alla scelta fra iterazioni.
- Preserva make/undo, ripetizioni, precedenza del matto, regole di patta, TT, limiti alfa-beta, spareggi e validità dei risultati dopo uno stop. Tutto il lavoro deve rientrare nel budget e nel profilo. Nessun risultato parziale può sostituire l’ultima iterazione completa.

## Verifiche che decidono il riesame

1. **Correttezza.** Aggiorna l’oracolo di [minimax](ricerca/tests/minimax.cpp) con un controllo esaustivo indipendente dal filtro di produzione. Verifica il confronto fra modalità di ricerca, con e senza TT, e la suite Release. Copri matto tranquillo, scacco difendibile, stallo, cattura o promozione, reclami e ripristino dello stato. Giustifica ogni cambiamento degli attesi con l’oracolo. Non indebolire i controlli precedenti.
2. **Tre regressioni.** Ricostruisci dai [PGN](ricerca/runs/P04-05/partite.pgn) la storia completa fino a prima di `15...Kf6`, `28...Qe8` e `23.b7`. Confronta riferimento e candidato in PVS a profondità 3, poi ai budget esatti di **64.233, 61.220 e 70.471 nodi** rispettivamente. Ripeti con i comandi di orologio originali di [posizioni.log](ricerca/runs/P04-05/posizioni.log) per tre giri alternati. Riporta mossa, valutazione, profondità completata, visite e tempo. Per ciascuna scelta verifica in modo indipendente, come in [diagnosi.mjs](ricerca/esterno/diagnosi.mjs), se ammette matto entro due mosse avversarie. Registra eventuali differenze fra la riproduzione e la partita originale.
3. **Costo e qualità a pari tempo.** Riusa le 400 posizioni di sviluppo di [P02-02](ricerca/runs/20261229T164709580Z-P02-02/campione.json) e la procedura appaiata di [P02-06](ricerca/runs/P02-06/RAPPORTO.md). Due giri in ordine inverso fra i motori a 65.536 nodi e a 50 ms. Un processo alla volta in ricerca, stessa macchina e build Release, PVS, un thread, TT da 120 MiB e diagnostica spenta. Prima delle misure comparative registra in un commit piano, campione, calendario, comandi e impronte. Misura il costo a visite fisse come `100 × (tempo totale candidato / tempo totale riferimento − 1)` da go a bestmove. A 50 ms confronta profondità, sforamenti, riserve e accordi sulle 200 tattiche, indicando soluzioni perse e recuperate. Questi dati di sviluppo non valgono come prova indipendente di forza.

Per l’ammissione tecnica richiedo correttezza, nessuna regressione grave, tutte e tre le difese trovate a profondità 3 e un aumento del tempo totale a visite fisse non superiore al **10%**. Mostra separatamente se il beneficio sopravvive ai nodi e agli orologi originali. Se un criterio fallisce, documenta il limite, conserva il risultato e fermati. Nessuna promozione automatica, nessuna seconda variante per inseguire la soglia.

## Consegna

In `ricerca/runs/P02-08/` salva piano, ambiente, comandi, commit, impronte, grezzi compressi, controlli, ricalcolo offline e un rapporto breve con confronto, limiti e verdetto. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/p02-08`** senza forzare, qualunque sia l’esito. Verifica il commit remoto e restituisci il link al rapporto.
