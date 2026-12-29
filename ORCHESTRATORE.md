# P04-06 · Andrea contro Stockfish 19 a 1800, con e senza scudo del re

**Sei lo sviluppatore. Esegui e pubblica il confronto.** Gioca 192 nuove partite di Andrea Stabile contro Stockfish 19 e 192 di Andrea Scudo contro lo stesso avversario. In totale **384 partite, otto in parallelo**. Misura quanto cambia il punteggio di Andrea a parità di aperture, colori, cadenza e carico. Fermati alla consegna.

Ho riesaminato [P02-07](https://github.com/mosca200/chess-engine/blob/2d134d3262be499ddd082eb3dfc47c2103963f42/ricerca/runs/P02-07/RAPPORTO.md). Lo scudo costa il 2,42% in più a nodi fissi e ha ottenuto 78,5/128 contro la stabile nel pilota interno. È ammesso a questa prova esterna. La stabile resta invariata. Il precedente [55/192 contro Stockfish](ricerca/runs/P04-05/RAPPORTO.md) era a una partita alla volta. Tienilo separato da tutti i calcoli di questa serie.

## Versioni congelate

Aggiornati da GitHub. In una copia pulita crea `esperimenti/p04-06` da `origin/main` al commit di questo mandato. **Solo sul nuovo ramo sperimentale** incorpora la consegna P02-07 con `git merge --no-ff --no-edit 2d134d3262be499ddd082eb3dfc47c2103963f42`. Se hai già preparato il ramo con il mandato precedente, incorpora l’aggiornamento da `origin/main` prima di giocare e riusa il lavoro già fatto. Conserva questo mandato. Lascia intatti il codice dei motori, i parametri, le campagne precedenti, le partite private e i profili Cute Chess. Adatta solo gli strumenti di misura, i relativi controlli e la documentazione.

| Motore | Commit del codice | SHA-256 Release |
|---|---|---|
| Andrea Stabile | `5fc9244b7bf9d40b176607ae7f0535885868d572` | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Andrea Scudo | `e506d6cdf8c1cea4100940147f62bb7d5e567753` | `6a089d4ef7c6d4b01d3f18f05d0a634ed7529196161da2786788ee55a7cb8993` |

Riusa copie verificate o ricompila separatamente i commit. Entrambe le versioni si presentano come `Ricerca 0.1`. Controlla l’impronta dell’eseguibile effettivo in ciascuna istanza. Per Stockfish 19 Windows x86-64 universal con rete incorporata e per l’arbitro fastchess v1.8.3-alpha verifica le impronte del [piano P04-05](ricerca/runs/P04-05/piano.json). Se un’impronta diverge, risolvi prima di giocare.

## Un solo calendario

Riusa esattamente le [96 aperture di P04-05](ricerca/runs/P04-05/aperture.pgn) con [ID globale `n`, blocco e famiglia](ricerca/runs/P04-05/aperture.json). Per ogni apertura ciascuna versione di Andrea gioca una volta col Bianco e una col Nero contro Stockfish. Distribuisci le aperture in quattro gruppi secondo il resto di `(n − 1) mod 4`, in ordine crescente di ID. Ogni gruppo contiene quattro aperture per ciascuno dei sei blocchi. Le due istanze dello stesso gruppo usano lo stesso libro da 24 aperture, ciascuna per 48 partite.

| Gruppo | ID originali | Istanza Stabile | Istanza Scudo |
|---|---|---:|---:|
| 0 | 1, 5, 9, …, 93 | 1 | 2 |
| 1 | 2, 6, 10, …, 94 | 4 | 3 |
| 2 | 3, 7, 11, …, 95 | 5 | 6 |
| 3 | 4, 8, 12, …, 96 | 8 | 7 |

- Stessa macchina, priorità normale, un thread e 120 MiB di tabella per motore. Andrea usa `SearchMode=PVS`, `ProfileSearch=Off`, `TraceQuestions=false` e `ReuseDefense=false`. Solo su Stockfish imposta `Threads=1`, `Hash=120`, `UCI_LimitStrength=true` e `UCI_Elo=1800`. Niente ponder, tablebase, SPRT o aggiudicazioni anticipate.
- Congela in Git prima della prima partita il piano, le impronte, il calendario con le corrispondenze locali e globali, i comandi e il metodo di analisi. Parti a macchina libera. Avvia insieme **otto istanze indipendenti di fastchess**, quattro per versione, ciascuna con `-each tc=2+0.02 -rounds 24 -games 2 -concurrency 1`, aperture sequenziali e `-srand 52602`. Cartelle, copie degli eseguibili, PGN e log distinti.
- Riusa i controlli di [P04-05](ricerca/esterno/). Adatta gli strumenti di `ricerca/scudo/` in una cartella dedicata a P04-06. In particolare, `carico.ps1` deve riconoscere le cartelle da 1 a 8 e i nomi effettivi degli eseguibili. Verifica i 24 processi a pieno carico (otto arbitri e sedici motori) e aggiorna in `tempi.mjs` il conteggio delle partite simultanee nei PGN.
- Verifica ogni flusso separatamente, inclusi processi, identità, opzioni UCI, aperture, mosse legali, orologi e risultati. Controlla che ogni terna (versione, ID originale, colore di Andrea) compaia esattamente una volta. Documenta dalle marche temporali per quanto tempo hanno giocato davvero otto partite insieme. Riporta durata totale, partite al minuto, carico CPU e carico esterno.
- Nessuna estensione, sostituzione o ripetizione selettiva. In caso di crash, illegalità, perdita per tempo, partita mancante, doppione o altro difetto grave conserva i dati e dichiara il confronto tecnicamente non valido.

## Risultato da consegnare

A serie valida riporta dal lato di Andrea vittorie, patte, sconfitte, punti su 192 e percentuale per ciascuna versione. Una patta vale mezzo punto. Mostra il dettaglio per colore, famiglia e istanza. La misura primaria è la **differenza in punti percentuali** `100 × (punti Scudo − punti Stabile) / 192`.

Calcola intervalli descrittivi al 95% per le due percentuali e per la differenza appaiata. Usa Mulberry32 con seme 54066 e 10.000 campioni. Per ciascun campione estrai con reinserimento 16 famiglie dall’elenco in ordine ASCII. Per ogni estrazione includi insieme tutte le sei aperture della famiglia con entrambe le versioni ed entrambi i colori, contando le ripetizioni. Calcola la differenza nello stesso campione. Prendi i ranghi 250 e 9.750 di ciascuna serie ordinata, contando da uno.

Per la differenza, prima di arrotondare, un intervallo interamente sopra zero è favorevole allo scudo, uno interamente sotto zero è sfavorevole. Se include zero, l’esito è inconcludente. Segnala un eventuale intervallo degenere come inconcludente. Le aperture sono già note e Stockfish limitato può variare le scelte. Questa prova esplorativa non assegna un Elo ad Andrea e non autorizza promozioni.

Dai soli log UCI di Andrea riporta per versione anche la quota di nodi visitati dopo l’ultima profondità completata. Sulle ricerche con profondità completata usa la somma delle differenze fra nodi totali e nodi cumulativi all’ultima profondità, divisa per la somma dei nodi totali delle stesse ricerche. Conta a parte i casi senza profondità completata. È una misura del lavoro svolto a fine ricerca, senza deduzioni automatiche sulla sua utilità.

In `ricerca/runs/P04-06/` conserva piano, ambiente, comandi, commit, impronte, PGN, log compressi, controlli, ricalcolo offline e un breve `RAPPORTO.md`. Aggiorna guida e stato. Escludi binari, reti e dati privati. Pubblica solo su **`origin/esperimenti/p04-06`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto con i due punteggi, la differenza e il verdetto.
