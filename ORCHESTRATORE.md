# P01-01 · Calcolare una sola volta la priorità di ciascuna mossa

**Incarico attivo `P01-01` · Sviluppo e misura.** Se l’utente ti ha chiesto di eseguire questo incarico, **sei lo sviluppatore**. Implementa l’ottimizzazione in C++20, scrivi i test, compila, esegui l’esperimento e pubblica il risultato. Il riesame di REV3 è concluso. Non delegare lo sviluppo, non scrivere un nuovo incarico e lascia invariato `ORCHESTRATORE.md`.

**L’orchestratore** controlla il codice e i dati pubblicati, decide se integrare il candidato e aggiorna questo file su `origin/main`. L’utente trasferisce fra le chat solo il messaggio di passaggio.

## Decisione su R01-REV3

**29 dicembre 2026 · Accettata.** Ho verificato la [consegna a2f1619](https://github.com/mosca200/chess-engine/commit/a2f1619fb12c3de564ec996d4d891dbabef84120) su GitHub e riesaminato il [diff dal mandato](https://github.com/mosca200/chess-engine/compare/f6e45a655c58bacc26643df5dcb6dc10fea769ac...a2f1619fb12c3de564ec996d4d891dbabef84120). Chiudo i quattro punti del [mandato REV3](https://github.com/mosca200/chess-engine/blob/f6e45a655c58bacc26643df5dcb6dc10fea769ac/ORCHESTRATORE.md). Il motore è rimasto invariato.

Su copie isolate senza eseguibili, con Node 24.19.0 e chess.js 1.4.0, ho riprodotto **5/61** test superati sulla base `f6e45a6` con i due nuovi test e **61/61** sulla consegna. Tutti i 15 comandi del [rapporto](ricerca/runs/20261229T150505303Z-R01-REV3/RAPPORTO.md) sono usciti con codice zero. Coincidono i derivati di REV1, REV2 e delle due raccolte R01, inclusi i quattro PGN. Confermata la continuità fra `parita` e `finale` su 2.240 coppie, 28 tracce e 290 confronti di confine per raccolta.

| Controllo indipendente aggiuntivo | Esito |
|---|---|
| Ripartenza AlphaBeta | Dalla posizione iniziale 20 mosse, 20 repliche quiete per ciascuna, 400 posizioni distinte fuori scacco. Valide le otto ripartenze. Respinte 48 variazioni unitarie di visite a d1, `qnodes`, valutazioni e uscite TT. |
| Partite e PGN | Respinto un falso stallo nell’ultima risposta di ciascuna partita. Respinta la duplicazione, anche a valore identico, di ognuno degli otto tag. |
| Lettura JSON | Accettati 384 documenti con chiavi in oggetti distinti. Respinti 768 duplicati nello stesso oggetto, con escape e ordine invertito. |

I controlli strutturali lasciano aperta la verifica di singoli punteggi. Per i vecchi cataloghi con binari sconosciuti vale il [limite documentato](ricerca/README.md#r01-rev2--verificare-annunci-risposte-e-partite). In questo riesame ho riletto i tempi storici senza acquisirne di nuovi.

## Incarico operativo P01-01

**Ipotesi.** In [order.hpp](ricerca/src/engine/order.hpp) il comparatore di `std::stable_sort` ricalcola `priority` su entrambi gli argomenti a ogni confronto. Misura quanto cambia il tempo complessivo di ricerca riutilizzando i punteggi nella singola chiamata a `order`, a parità di ordine e lavoro deterministico. Il risparmio preliminare del 22% è da verificare. Questa prova riguarda il costo sul campione di sviluppo. Sono esclusi addestramento, stime Elo e confronti di forza.

### 1 · Congela riferimento e piano

1. Controlla `git status -sb`, aggiorna i riferimenti da GitHub e leggi `git show origin/main:ORCHESTRATORE.md`, [stato](ricerca/STATO.md) e [guida](ricerca/README.md). Preserva il lavoro locale. Crea **`esperimenti/p01-01`** dal commit del mandato su `origin/main`. Pubblica la consegna su quel ramo e mantieni `main` invariato fino al riesame.
2. Ricompila in una copia separata **`a2f1619fb12c3de564ec996d4d891dbabef84120`** con la toolchain Release del progetto. Conserva `old` separato da `new`. Verifica che il suo SHA-256 sia `583fd8a377d4491811530c959c944e2f9d0c175ea8fc99f68b6b360c903a71d3` come nel [registro della suite](ricerca/runs/R01-REV2-suite/build.json). Documenta comandi, sorgenti e strumenti. Risolvi ogni scostamento prima della misura.
3. Prima di intervenire sul motore, registra in un commit il nuovo piano `ricerca/banco/piani/p01-01.json`. Parti da [r01.json](ricerca/banco/piani/r01.json), conserva ordine, configurazioni, campione, tracce, confini e parametri salvo le modifiche qui indicate. Lascia intatti il banco, i piani precedenti e gli archivi.

| Campo | Valore fissato |
|---|---|
| `version`, `title`, `reference` | `3`, `P01-01`, commit e SHA-256 di `old` indicati sopra |
| `catalogs` e `mate.expect` | `modern` per entrambi i ruoli, `refused` per entrambi su `go mate 1` |
| `phases` | Un solo gruppo `confronto` con `identity`, `trace`, `edges`, `mate`, `time` in quest’ordine. Ometti `clocks`, `games` e `profile`. |
| `time.seed`, `time.marginPercent` | `51001` e `0`. Mantieni i quattro giri bilanciati e il bootstrap di R01. |

### 2 · Sviluppa una sola variante

- Aggiungi in `ricerca/tests/modules/` un confronto C++ valido anche in Release. Usa come oracolo il comparatore originale con `std::stable_sort` su una copia. Confronta **l’intera sequenza di mosse** e verifica che la posizione resti invariata. Esegui il test prima e dopo l’intervento.
- Copri liste vuote, singole, filtrate e permutate, pareggi, suggerimento assente, presente e fuori lista, arrocco, en passant, promozioni e sottopromozioni con e senza presa. Aggiungi almeno 1.024 posizioni generate con seme fisso e riporta il numero di liste e mosse confrontate. Verifica che uno scambio artificiale fra due mosse a pari merito sia rilevato.
- Limita il cambiamento in `ricerca/src/` a `order` e agli eventuali ausili locali in `engine/order.hpp`. Calcola `priority` al massimo una volta per elemento e conserva la precedenza originale a parità di punteggio. Gestisci senza troncamenti ogni dimensione accettata in ingresso. Evita stato condiviso e riuso fra posizioni. Documenta memoria temporanea e allocazioni.
- Mantieni invariati `priority`, `fallback`, generatore, quiescenza, valutazione, ricerca, TT, opzioni UCI e profilazione. Isola la modifica al motore in un commit dedicato. Compila in Release con `ricerca/compila.ps1` ed esegui l’intera suite con `ricerca/verifica.ps1 -Id <suite>`. Verifica i codici di uscita.

### 3 · Esegui un confronto appaiato

Usa [prova.mjs](ricerca/banco/prova.mjs) dalla radice con identificativi nuovi. Congela a sorgenti puliti, con suite del candidato e hash dei due eseguibili distinti. Sostituisci i segnaposto con i percorsi effettivi.

```text
node ricerca/banco/prova.mjs congela <id>/confronto ricerca/banco/piani/p01-01.json confronto <suite> <old> <new>
node ricerca/banco/prova.mjs esegui <id>/confronto
node ricerca/banco/prova.mjs rapporto <id>/confronto
node ricerca/banco/prova.mjs verifica <id>/confronto
```

Ho verificato in memoria il calendario previsto sul campione `sviluppo.jsonl` di 320 FEN, 160 per gruppo. Il suo `calendar.sha256` è `ce58c2320908353b7319cf985dfab170aaef2a205b0ae8741a65830be5c13566` con l’ordine originale delle chiavi. Controlla il calendario prima di partire.

| Fase | Criterio |
|---|---|
| Equivalenza | 2.240 coppie a `go depth 4` nelle sette configurazioni, 8.960 livelli per binario, 28 tracce e 290 confronti di confine. Zero divergenze su risposte, decisioni e contatori. Esclusi solo `time`, `peakbytes` e `ns`. Due rifiuti di `go mate 1` con ripartenza valida. |
| Tempi | Stessa macchina, un thread per motore, TT da 120 MiB, una ricerca attiva alla volta. Solo PVS e SogliaConferma con `ReuseDefense` e tracce disattivati, `ProfileSearch Off`. Otto riscaldamenti esclusi, poi 320 × 2 metodi × 2 binari × 4 giri = 5.120 misure da `go` a `bestmove`. Ogni replica deve coincidere con la risposta deterministica. |

Esegui una sola acquisizione completa. Alla prima divergenza conserva `prima-divergenza.json` e il caso riproducibile, interrompi la misura e documenta il problema. Conserva ogni tentativo interrotto. Una ripartenza richiede una causa tecnica documentata e un nuovo ID. Nessuna selezione di giri, ritocco dopo aver letto i tempi o confronto con tempi di campagne precedenti.

### 4 · Criterio di decisione e consegna

Per ciascun metodo calcola `Δ = 100 × (Σ ns_new − Σ ns_old) / Σ ns_old`. Usa l’IC 95% percentile del banco su 10.000 ricampionamenti appaiati per ID, quattro giri uniti, estrazioni comuni ai metodi e seme `123456789`. Riporta totali, mediana, p95, differenze per giro, segni per FEN, nodi, qnodes e picco di memoria dei processi.

**Candidato ammissibile al riesame per l’integrazione** solo con tutti i controlli superati e, **per ciascuno dei due metodi**, `Δ ≤ −3%` ed estremo superiore dell’IC 95% `< 0%` sui valori non arrotondati. La soglia pratica del 3% si aggiunge al controllo automatico con margine zero. Distingui guadagno insufficiente, incertezza e rallentamento dimostrato. Conserva anche un esito negativo.

Aggiorna `ricerca/STATO.md` e la guida. Pubblica sotto `ricerca/runs/` suite, registro di build, manifesto, grezzi, sigilli, derivati e un rapporto con ambiente, commit, comandi, esiti, anomalie e limiti. Verifica la ricostruzione in una copia senza eseguibili. Pubblica solo i file pertinenti su **`origin/esperimenti/p01-01`**, senza forzare e senza integrare in `main`. Verifica l’hash remoto.

Restituisci all’utente il link alla consegna e una sintesi dei risultati. **Fermati per il riesame dell’orchestratore.** Solo a pubblicazione verificata, chiudi con questa frase sostituendo `<hash>` con l’hash effettivo.

> P01-01 pubblicato su origin/esperimenti/p01-01 al commit `<hash>`. Verifica il codice e i risultati e decidi se integrare il candidato.
