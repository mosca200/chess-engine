# P04-02 · Selezione del bonus per i pedoni passati

**Selezione positiva alla 89ª coppia.** Il 29 dicembre 2026 fastchess ha fermato l’unica serie dopo 178 partite con il motivo `sprt_h1`. Il LLR del candidato ha raggiunto **+2,947247340580496** contro il limite superiore **+2,9444389791664403**. I primi 88 valori erano compresi fra −1,166953 e +2,926017. Restano inutilizzate 231 aperture. Nessuna estensione o promozione.

| Candidato con il bonus | Vittorie | Patte | Sconfitte | Punti | Quota |
|---|---:|---:|---:|---:|---:|
| Con il Bianco | 55 | 4 | 30 | 57 su 89 | 64,045% |
| Con il Nero | 42 | 7 | 40 | 45,5 su 89 | 51,124% |
| **Totale** | **97** | **11** | **70** | **102,5 su 178** | **57,584%** |

| Punti per coppia | 0 | ½ | 1 | 1½ | 2 |
|---|---:|---:|---:|---:|---:|
| Coppie | 6 | 3 | 55 | 8 | 17 |

Nelle 55 coppie da un punto ogni motore ha vinto una partita. L’ultima apertura, un gambetto lettone, ha dato una sconfitta col Bianco e una vittoria col Nero al candidato. Anche a parità di punti nella singola coppia, la nuova distribuzione modifica il LLR. Fra la 88ª e la 89ª coppia è salito da +2,926017470307598 a +2,947247340580496, oltre il limite di circa 0,00280836.

![Andamento del LLR e limiti di arresto](llr.svg)

[Valori cumulativi di ogni coppia](andamento.csv) · [Risultati per famiglia, colore ed esito](risultati.md) · [Dettaglio completo](risultati.json) · [PGN originale](partite.pgn)

## Controlli sulla serie

- **Tempo e integrità.** Dalle 18:06:13 alle 18:21:25 UTC del 29 dicembre. Durata misurata con orologio monotono **912,729 s** (15 min 12,729 s). Il [congelamento](congelamento.json) delle 18:05:39 UTC e il commit del piano delle 18:06:08 UTC precedono l’avvio. Il registro iniziale riporta zero partite giocate e nessuna ripresa.
- **Processi.** Arbitro PID 9652, candidato 18004, riferimento 8460. Percorsi e impronte controllati a processi attivi per i due motori. Un solo avvio per motore nel log UCI. Gli eseguibili hanno conservato le impronte di partenza. Uscita zero, nessun avviso di errore, stderr vuoto.
- **Partite.** Le 89 aperture corrispondono in ordine alle prime 89 del piano. Sono presenti 35 famiglie con al massimo 7 coppie ciascuna. Tutte le coppie hanno colori invertiti. Il [controllo](../../selezione/partite.mjs) ha riprodotto 21.361 semimosse legali, incluse 1.456 di libro. Per le 19.905 ricerche PVS ha confrontato opzioni, TT, posizione, comando di ricerca, risposta, mosse e orologi con eventi e PGN. Minimo residuo osservato 222 ms. Nessuna illegalità, crash, caduta della bandierina, sostituzione o coppia incompleta.
- **Finali.** 167 matti e 11 patte, di cui 5 per triplice ripetizione, 4 per la regola delle 50 mosse e 2 per materiale insufficiente. Nella partita 61, alla semimossa 143, coesistono due motivi di patta. Il primo controllo offline si fermava perché il lettore condiviso controlla prima la ripetizione. Il verificatore della selezione ora verifica direttamente il motivo dichiarato, qui le 50 mosse. Un [test di regressione](../../selezione/test.mjs) copre entrambe le cause e il rifiuto di cause infondate. Nessun dato di partita è stato corretto.
- **Decisione.** I 45 riepiloghi di fastchess concordano per punteggio, pentanomiale e LLR alla precisione stampata. La stampa arriva ogni due coppie e alla fine. Il [riscontro indipendente](riscontro.log) usa il sorgente C++ del calcolo di fastchess v1.8.3-alpha e i conteggi estratti dai PGN. Sulle 89 coppie cumulative lo scarto assoluto massimo dal ricalcolo JavaScript è 8,44 × 10⁻¹⁵. Le decisioni coincidono a ogni passo. Anche le 27.210 distribuzioni sintetiche di controllo danno zero decisioni discordanti. I valori nel testo provengono dal calcolo C++, quelli nel CSV dal ricalcolo JavaScript.

## Protocollo congelato

[Mandato 1e91385](https://github.com/mosca200/chess-engine/blob/1e913856f5b1534cd44a2083313f8d3e8ab93a12/ORCHESTRATORE.md) · [Merge sul ramo 5904c1d](https://github.com/mosca200/chess-engine/commit/5904c1d4291bc90d6a07ffc0336b58e475592825) · [Preregistrazione 10c7ebe](https://github.com/mosca200/chess-engine/commit/10c7ebe9e9bc3b1ae1479122a1bdc174f48d408a) · [Piano](piano.json) · [Ambiente e impronte](congelamento.json)

Ho creato `esperimenti/p04-02` da `origin/main` al commit del mandato. Il merge senza avanzamento rapido ha incorporato il candidato esclusivamente sul ramo sperimentale. Ho controllato l’identità del mandato rispetto a `1e91385` e del resto dell’albero rispetto a `725989f` subito dopo il merge. Nessun cambiamento a C++, pesi, prove esistenti o archivi precedenti.

| Ruolo | Commit o versione | SHA-256 dell’eseguibile |
|---|---|---|
| Candidato, con bonus | [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983) | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Riferimento | [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7) | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |
| Arbitro fastchess | [v1.8.3-alpha](https://github.com/Disservin/fastchess/releases/tag/v1.8.3-alpha) | `a7aa6762058e1f699809e9f3d1a35b609e90dbb2c3dde32d99099d641780eb9b` |

Le tre impronte corrispondono ai file congelati e ne hanno permesso il riuso. Anche l’archivio ufficiale è stato verificato. Il comando completo e le identità dei processi sono nel [registro della serie](serie.json). I nomi logici distinguono le due copie che annunciano entrambe `Ricerca 0.1`.

### Aperture

La [fonte Lichess](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32) è fissata alla revisione `468fab651fdf9d85683f1536b60a90c069b45c32`. Le [copie dei cinque file](fonte) da a.tsv a e.tsv conservano i byte originali con [licenza CC0](fonte/LICENZA). L’[indice delle aperture](aperture.json) riporta per ciascuna voce file, numero di riga inclusa l’intestazione, codice ECO, nome completo, famiglia, notazione originale, sequenza UCI, FEN finale e chiave di simmetria.

1. Ho letto le 3.865 righe dati in ordine di file e le ho permutate prima della selezione con Fisher-Yates discendente e Mulberry32 del banco, seme 54002. Nessuna valutazione di motore è entrata nella selezione.
2. La [normalizzazione](../../selezione/famiglie.mjs) parte dal titolo prima dei due punti. Accorpa grafie, accenti, punteggiatura, suffissi e varianti dello stesso nome. Alcune voci della categoria generica Indian Defense sono riconducibili a famiglie già usate, come il Budapest del pilota. Ho escluso anche questi rimandi. Le 240 radici con famiglia nota di P02-02 e le 64 aperture del pilota determinano 41 chiavi escluse.
3. Ho controllato le mosse con chess.js e confrontato le posizioni finali usando le [simmetrie del banco](../../replica/simmetrie.mjs). Le 3.185 orbite storiche includono laboratorio, sviluppo, posizione iniziale, T03-03, P02-02 e le radici di apertura del pilota. I contatori non distinguono le trasposizioni.
4. Ho raggiunto 320 linee complete nella fascia principale, fra 5 e 24 semimosse effettive. Non è servito il recupero a partire da quattro semimosse. Fra i candidati esaminati nella fascia 5–26, 2.939 erano di famiglie riservate e 15 oltre quota. Nessuna apertura selezionata è illegale, terminale, duplicata, trasposta o simmetrica rispetto alle altre o alle radici storiche.
5. Le 49 famiglie hanno da 1 a 24 linee. A ogni turno ho privilegiato quella più indietro rispetto alla proporzione prevista, escludendo la precedente e mantenendo l’ordine mescolato interno. Nessuna ripetizione consecutiva di famiglia nel [PGN congelato](aperture.pgn). SHA-256 `d60d5210ce429926f970f8708837f916c252819fd5380f212ae51f7bf44359fa`.

### Una serie da zero

La configurazione segue il [manuale dell’arbitro](https://github.com/Disservin/fastchess/blob/v1.8.3-alpha/man.md). Primo motore Candidato, PVS su entrambi, un thread, TT da 120 MiB per processo, 2 secondi più 20 ms per mossa per parte. Tracce interne, profilo e riuso delle difese disattivati. Nessun ponder, tablebase, aggiudicazione da punteggio o ripresa di una serie precedente. Una partita per volta. Ogni apertura viene giocata prima con il candidato bianco, poi nero. Il seme 52602 dell’arbitro è ereditato dalla configurazione, il libro è letto in ordine sequenziale.

Si parte da zero punti, zero partite e LLR iniziale convenzionale zero. I risultati del pilota non entrano in nessun conteggio. Le ipotesi logistiche fissate sono H0 con scarto 0 e H1 con vantaggio di 30 Elo del candidato. I due rischi nominali valgono ciascuno il 5%. Questi valori descrivono il disegno del test. Non forniscono una stima della forza del bonus.

Il [ricalcolo](../../selezione/sprt.mjs) riproduce il [calcolo pentanomiale di fastchess](https://github.com/Disservin/fastchess/blob/v1.8.3-alpha/app/src/matchmaking/sprt/sprt.cpp). Aggrega le coppie per 0, ½, 1, 1½ e 2 punti dal lato candidato. La cella centrale unisce una vittoria per parte e due patte. Per il solo calcolo di verosimiglianza ciascuna cella vuota riceve 0,001. Per le due medie logistiche si adattano le frequenze con vincolo sulla media e si sommano le differenze dei logaritmi ponderate per i conteggi regolarizzati.

Si confronta il LLR **dopo ogni coppia**, in precisione piena. Le soglie sono ±ln(19), circa ±2,944438979. La prima soglia superiore dà selezione positiva, l’inferiore negativa. La soglia raggiunta alla 320ª coppia prevale sul tetto. Se entrambe restano fuori portata il risultato è inconcludente. I decimali nei riepiloghi dell’arbitro servono solo al controllo incrociato.

### Limiti

A colori scambiati i due motori affrontano la stessa posizione con entrambi i lati. Le partite della stessa coppia possono essere fortemente dipendenti. Il modello pentanomiale conserva la coppia come unità, ma aperture diverse della stessa famiglia possono condividere struttura, tattiche ed errori del valutatore. Alternanza e tetto per famiglia non eliminano questa dipendenza. I rischi del 5% sono nominali e la selezione si riferisce ai due eseguibili, al libro, alla macchina e alla cadenza fissati. La decisione su `main` resta all’orchestratore.

## Verifica offline

La [preparazione](preparazione.log) riporta i comandi e l’ambiente. L’[acquisizione](acquisizione.log) documenta la sola esecuzione. Il [registro](serie.json) conserva i parametri e gli SHA-256 prima e dopo la compressione di [eventi](eventi.jsonl.gz), [traccia UCI](arbitro.log.gz), [uscita standard](stdout.log.gz) ed [errori](stderr.log.gz). Il [manifesto](SHA256SUMS) copre 20 file, dalle fonti ai risultati ricalcolati. Il PGN conserva anche la riga vuota finale dell’arbitro.

Dalla radice del ramo, con Node.js 24.19.0 e chess.js 1.4.0 già installato in `laboratorio/tattica`, mantenere le terminazioni di riga originali ed eseguire solo i controlli in lettura.

```powershell
node --test ricerca/selezione/sprt.test.mjs ricerca/selezione/test.mjs
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/selezione/aperture.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/selezione/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Dopo la [generazione dei risultati](ricalcolo.log), ho verificato il [commit 0d09745](https://github.com/mosca200/chess-engine/commit/0d0974526a9c02a32c3abdd5af57c6e598fed81b) in un secondo clone senza build, motori o arbitro. Ho copiato soltanto le dipendenze Node locali. Il [log offline](offline.log) documenta 9 test superati e la ricostruzione delle 320 aperture, di tutti i risultati e del grafico, con verifica delle impronte e albero pulito prima e dopo. Il confronto C++ ausiliario è già registrato e non è richiesto per questi comandi.
