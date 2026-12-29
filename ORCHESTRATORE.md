# P02-06 · Bonus per i pedoni passati

**Sei lo sviluppatore.** Implementa un solo cambiamento nel valutatore C++20. Misurane il costo e confronta il candidato con il motore attuale in 128 partite. Pubblica l’esperimento sul ramo e fermati per il riesame.

Ho integrato [P02-02](ricerca/runs/20261229T164709580Z-P02-02/RAPPORTO.md). Il confronto fra le ricerche è inconcludente. Su `0PU3m` a 50 ms entrambe spingono `a7a5`, mentre `g4h4` crea un passato nero in h5. È un esempio per la diagnosi. La causa dell’errore resta aperta.

## Riferimento e ipotesi

Aggiornati da GitHub, preserva il lavoro locale e crea `esperimenti/p02-06` da `origin/main` al commit di questo mandato. Ricompila in una copia separata [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7). Verifica lo SHA-256 Release di `motore.exe` pari a `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c`. Prima del codice registra in Git il piano, le aperture, i semi e i criteri qui fissati.

In [evaluate](ricerca/src/engine/evaluation.cpp) aggiungi al valore esistente del pedone il bonus seguente, simmetrico per colore.

| Traversa dal proprio lato | 2ª | 3ª | 4ª | 5ª | 6ª | 7ª |
|---|---:|---:|---:|---:|---:|---:|
| Bonus in centipedoni | 0 | 0 | 5 | 15 | 30 | 60 |

Il pedone deve essere il più avanzato del proprio colore sulla colonna. Nessun pedone avversario deve trovarsi **strettamente davanti** sulla stessa colonna o sulle due adiacenti. Gli altri pezzi non contano. Mantieni prospettiva del tratto e saturazione finale. Isola la modifica di produzione in un commit. Lascia invariati ricerca, ordinamento, altri pesi, stato della scacchiera, UCI, archivi e mandato.

## Verifiche e costo

- Aggiungi test Release con differenze attese rispetto alla formula precedente. Copri entrambi i colori, bordi, pedoni doppi, ostacolo centrale o laterale, pedone avversario alla pari o dietro, promozione e ripristino. Esegui la [suite](ricerca/README.md). Se cambia un atteso legato al vecchio punteggio, dimostra il motivo e conserva la proprietà verificata, inclusi minimax e arresti.
- Congela i binari prima della misura. Usa PVS per entrambi, un thread, TT da 120 MiB, profilo, tracce e riuso difese spenti. Sulle [400 radici già note](ricerca/runs/20261229T164709580Z-P02-02/campione.json), con storia, confronta i due binari a `go nodes 65536`, poi a 50 e 200 ms. Riscaldamento esterno e due giri con ordine invertito, una ricerca per volta. Riusa la [sessione UCI](ricerca/banco/sessione.mjs).
- A visite fisse riporta i nodi effettivi e `100 × (Σ tempo candidato / Σ tempo riferimento − 1)` da `go` a `bestmove` sui due giri. A tempo uguale riporta profondità, sforamenti, cambi di mossa e accordo con la prima risposta tattica. Mostra cosa succede sulle 11 radici con errori comuni. Usa questi dati solo per diagnosi. Nessuna taratura dopo la misura.

## Pilota in partita

Usa [fastchess v1.8.3-alpha](https://github.com/Disservin/fastchess/releases/tag/v1.8.3-alpha) come arbitro esterno. Collocalo sotto `ricerca/.tools/`, fuori da Git. Verifica lo SHA-256 dell’[archivio ufficiale](https://github.com/Disservin/fastchess/releases/expanded_assets/v1.8.3-alpha) `fastchess-windows-x86-64.zip` pari a `e4c66cceec4122d0638022da55e6841487a1dd9a4819685893749dbd7c645033`. Registra anche l’impronta dell’eseguibile.

- Prepara 64 aperture PGN legali e nuove di 8–14 semimosse da almeno 16 famiglie, senza duplicati o trasposizioni finali. Riservale allo sviluppo. Usa ciascuna linea due volte, scambiando i colori. Controlla che l’arbitro avvii davvero due binari distinti in PVS.
- Una sola serie di 64 coppie a **2 secondi + 20 ms per mossa** per giocatore. Segui il [manuale](https://github.com/Disservin/fastchess/blob/v1.8.3-alpha/man.md) con `-rounds 64 -games 2 -concurrency 1` e `-each tc=2+0.02 option.SearchMode=PVS`. Ponder, tablebase e aggiudicazioni basate sui punteggi spenti. Salva i PGN con gli orologi usando `-pgnout file=partite.pgn append=false timeleft=true`, oltre a log e motivi di fine partita.
- Verifica legalità, colori, aperture, completezza e risultati dai PGN. Riporta dal lato candidato vittorie, patte, sconfitte, percentuale dei punti, distribuzione su cinque esiti per coppia, durata e variabilità. Stima l’incertezza ricampionando 10.000 volte famiglie intere. Conserva ogni anomalia. Niente sostituzioni di partite o arresti per il punteggio.

Il pilota serve a misurare costo, affidabilità e variabilità. Richiedo suite superata, 64 coppie valide, zero illegalità, crash o perdite per tempo e aumento del tempo totale a visite fisse al massimo del 10% per considerare tecnicamente ammissibile la variante. Nessuna promozione o stima Elo dal pilota.

Aggiorna guida e stato. In `ricerca/runs/<id>/` conserva piano, ambiente, comandi, hash, test, grezzi, PGN e rapporto ricalcolabile senza eseguibili. Pubblica anche esiti negativi o incompleti su **`origin/esperimenti/p02-06`** senza forzare. Verifica l’hash remoto, comunica link al commit, costo e risultati. **Fermati e lascia all’orchestratore la decisione su main.**
