# P02-07 · Valutare i pedoni che proteggono il re

**Sei lo sviluppatore.** Realizza un solo candidato con un bonus per lo scudo pedonale del re. Misura il costo e, se supera i controlli tecnici, esegui un pilota interno di **128 partite, quattro in parallelo**. Pubblica la consegna e fermati per il riesame.

Ho chiuso [P02-08](https://github.com/mosca200/chess-engine/blob/cb3bbad46cc688c22521e97bce7330f0808919d1/ricerca/runs/P02-08/RAPPORTO.md). Evita i tre matti noti ma costa +11,5028% a visite fisse, oltre il limite del 10%. La prova resta archiviata sul ramo sperimentale. Parti dalla stabile senza incorporare P02-08.

## Un solo cambiamento

Il [valutatore](ricerca/src/engine/evaluation.cpp) considera la centralità del re e la fase della partita. Verifica se riconoscere una copertura di pedoni davanti al re, quando c’è ancora materiale per attaccarlo, aiuta a scegliere posizioni meno esposte.

Aggiornati da GitHub. Crea `esperimenti/p02-07` da `origin/main` al commit di questo mandato, in una copia pulita. Lascia intatti il mandato, le partite private, Cute Chess e gli archivi precedenti. Riferimento [5fc9244](https://github.com/mosca200/chess-engine/commit/5fc9244b7bf9d40b176607ae7f0535885868d572), SHA-256 Release `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e`. Copia e verifica il binario stabile o ricompilalo separatamente.

Nel codice di produzione modifica soltanto la valutazione statica. Riusa la scansione dei pezzi e le maschere dei pedoni. Nessun cambio a ricerca, quiescenza, bonus per i passati, ordinamento, UCI o gestione del tempo. Congela la seguente ipotesi senza tarare i pesi sui risultati.

- Usa le traverse relative al colore, da 1 a 8 a partire dalla propria prima traversa. Per un re sulla prima o seconda traversa considera tre colonne consecutive centrate sulla sua colonna, spostando il centro su b o g ai bordi. Per un re più avanzato lo scudo vale zero.
- Per ogni colonna conta solo il pedone amico più vicino fra quelli **strettamente davanti** al re sulla seconda o terza traversa relativa. Assegna 12 centipedoni sulla seconda e 6 sulla terza. Zero se manca. Esempio con re bianco in g1 e pedoni f2, g3 e h2, scudo di 30 prima della scalatura.
- Calcola `fase = clamp(nonPawn - 1800, 0, 3200)` usando il totale già presente. Aggiungi al punteggio del Bianco `(scudoBianco - scudoNero) * fase / 3200` con divisione intera verso zero prima della prospettiva del tratto e della saturazione esistenti. A materiale ridotto il termine si annulla.

## Ammissione al pilota

1. Compila in Release. Verifica il contributo contro un calcolo indipendente e includi colori invertiti, bordi, pedoni doppiati, re sulla seconda traversa, arrocco, fase intermedia e finali. Esegui la suite, mantieni i controlli di minimax e motiva gli attesi eventualmente cambiati. Mantieni intatti i test delle regole.
2. Congela in Git codice, piano, eseguibili identificati dalle impronte, campione, calendario e metodo di analisi prima delle misure comparative. Riusa le [400 posizioni di sviluppo](ricerca/runs/20261229T164709580Z-P02-02/campione.json) e la [procedura appaiata](ricerca/runs/P02-06/RAPPORTO.md) con due giri in ordine inverso a 65.536 nodi e 50 ms. Un solo motore in ricerca per volta per queste misure isolate. PVS, un thread, TT da 120 MiB per motore, profilo e diagnostica spenti. Riporta tempi esterni, profondità, riserve, sforamenti e soluzioni tattiche perse o recuperate.
3. Procedi alle partite solo con suite superata, nessuna regressione grave e costo massimo del **10%** a nodi fissi, calcolato prima degli arrotondamenti come `100 × (tempo totale candidato / tempo totale riferimento − 1)` da go a bestmove. Altrimenti conserva il risultato negativo e chiudi la consegna.

## Pilota a quattro partite simultanee

Confronta **scudo contro stabile**, a parità di hardware e opzioni. Entrambi in PVS a priorità normale con un thread, TT da 120 MiB ciascuno, 2 secondi + 20 ms per mossa. Niente ponder, tablebase, SPRT, aggiudicazioni anticipate o motori esterni.

- Congela prima delle partite 64 aperture con colori invertiti, otto per famiglia. Usa `benonidefense`, `englishopening`, `grunfelddefense`, `kingsindiandefense`, `nimzoindiandefense`, `queensgambit`, `ruylopez`, `siciliandefense`. Riprendi il [catalogo e i filtri di P04-05](ricerca/esterno/aperture.mjs) con seme 52007, righe complete da 8 a 22 semimosse e rotazione fra ECO. Aggiungi alle esclusioni i codici riconoscibili e le posizioni del calendario e delle partite P04-05. Niente radici duplicate, trasposte o equivalenti per simmetria. Forma otto blocchi mescolati da otto famiglie.
- Avvia insieme **quattro istanze indipendenti di fastchess v1.8.3-alpha** con l’impronta di [P04-05](ricerca/runs/P04-05/serie.json), ciascuna con `-concurrency 1 -rounds 16 -games 2`. Distribuisci i blocchi a rotazione, due per istanza. Ogni istanza gioca 32 partite e conserva le due partite della stessa apertura con colori scambiati. Totale 64 coppie. Assegna prima del via un identificativo globale a ciascuna coppia.
- Usa cartelle, copie degli eseguibili, processi, PGN e log distinti per istanza. Riusa le verifiche di [partita](ricerca/selezione/partite.mjs) separatamente per ogni flusso. Verifica identità, opzioni, mosse, orologi, risultati, copertura e assenza di doppioni prima di aggregare. Documenta dalle marche temporali la sovrapposizione effettiva delle quattro istanze, la durata complessiva dal primo avvio all’ultima chiusura, partite al minuto e carico esterno. Distingui i processi previsti da eventuali altri carichi.
- Nessuna estensione, sostituzione o ripetizione. Per crash, illegalità, perdita per tempo, coppia mancante o altra anomalia grave conserva i dati e dichiara il pilota tecnicamente non valido.

A pilota valido riporta dal lato candidato vittorie, patte, sconfitte, punti su 128, risultati per colore, famiglia e istanza. Intervallo descrittivo al 95% con Mulberry32 seme 52077, 10.000 campioni, otto famiglie con reinserimento in ordine ASCII, includendo tutte le coppie della famiglia a ogni estrazione. Usa i ranghi 250 e 9.750 contando da uno. Il pilota orienta il riesame. Nessuna promozione o stima di Elo assoluto.

## Consegna

In `ricerca/runs/P02-07/` conserva piano, ambiente, comandi, commit, impronte, dati grezzi compressi, controlli mirati, ricalcolo offline e un rapporto breve con costo, decisioni e limiti. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/p02-07`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto con il verdetto.
