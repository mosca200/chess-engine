# P04-05 · Piano operativo e riproduzione

## Preparazione

Ramo `esperimenti/p04-05` dal [mandato](../../../ORCHESTRATORE.md) su `origin/main` al commit `2797945d25f2c86ebe27b6d13909d0757cb687ae`. Clone temporaneo separato. Le copie di Andrea stabile, [Stockfish 19 Windows universal](https://github.com/official-stockfish/Stockfish/releases/tag/sf_19) e [fastchess v1.8.3-alpha](https://github.com/Disservin/fastchess/releases/tag/v1.8.3-alpha) sono locali in `ricerca/.tools`. SHA-256 nel [piano](piano.json), identificazione in [identita.log](identita.log). Controllo preliminare con soli `uci`, `isready` e `quit` per i due motori. Nessun libro interno, tablebase, ponder o fonte esterna di suggerimenti per Andrea.

```powershell
git fetch origin
git show origin/main:ORCHESTRATORE.md
git switch --no-track -c esperimenti/p04-05 origin/main
git diff --exit-code 725989f HEAD -- ricerca/src
node --test ricerca/esterno/aperture.test.mjs ricerca/esterno/eco.test.mjs ricerca/esterno/statistiche.test.mjs
node ricerca/esterno/aperture.mjs congela
node ricerca/esterno/aperture.mjs verifica
```

[Catalogo CC0](../P04-02/fonte) archiviato da [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32). Righe intere di 8–22 semimosse nelle 16 famiglie del piano. Si esclude la riga se il suo codice è già apparso in qualunque prefisso SAN riconosciuto dalla prima mossa nello storico, anche breve. Le linee nuove possono avere in comune mosse iniziali e famiglie già usate. [Esclusioni](esclusioni.json) elenca codici, primo riscontro e fonti, comprese le riserve e le aperture mai giocate. Una FEN senza storia, una trasposizione o una lacuna del catalogo possono impedire la classificazione ECO.

Mulberry32 54005 e rotazione per codice secondo il piano. I conteggi degli scarti posizionali in [separazione.json](separazione.json) si fermano alla sesta accettazione per famiglia. Il filtro del banco sulle posizioni confronta anche le simmetrie e copre la replica fino al termine delle partite. Nessun uso dei risultati. Le 96 righe in [aperture.json](aperture.json) indicano file, riga TSV, SAN, mosse UCI e radice. Il [PGN](aperture.pgn) determina l’ordine delle coppie.

## Unica acquisizione

Dopo il commit di preregistrazione, a cartella pulita e solo sul suo commit, il comando di acquisizione è `node ricerca/esterno/gioca.mjs acquisisci`. Verifica di nuovo calendario, strumenti e ambiente. Due intervalli preliminari da cinque secondi devono risultare liberi. L’arbitro avvia i motori direttamente a priorità normale nella directory degli strumenti con il comando seguente.

```text
fastchess.exe -engine cmd=andrea.exe name=Andrea option.SearchMode=PVS option.ProfileSearch=Off option.TraceQuestions=false option.ReuseDefense=false -engine cmd=stockfish.exe name=Stockfish option.Threads=1 option.Hash=120 option.UCI_LimitStrength=true option.UCI_Elo=1800 -each tc=2+0.02 -rounds 96 -games 2 -concurrency 1 -openings file=aperture.pgn format=pgn order=sequential -srand 52602 -pgnout file=partite.pgn append=false timeleft=true -log file=arbitro.log level=trace append=false engine=true -events file=eventi.jsonl -site Locale -event P04-05 -report penta=true -ratinginterval 2 -autosaveinterval 0
```

Il [monitor](../../esterno/carico.mjs) rileva ogni cinque secondi CPU aggregata e quote di CPU dei processi visibili, eventuali motori concorrenti e priorità dei processi della prova. Le soglie sono nel piano. La CPU aggregata comprende il torneo. Gli identificativi di terzi restano in memoria. I campioni possono perdere processi brevi o inaccessibili. Nessun intervento sul gioco dopo il via, anche con segnalazioni di carico.

Andrea gioca col Bianco poi col Nero in ogni coppia. Una partita alla volta, cadenza 2 s + 20 ms per mossa. Il limite UCI di Stockfish è calibrato a una [cadenza diversa](https://official-stockfish.github.io/docs/stockfish-wiki/UCI-Protocol-and-Stockfish-Commands.html). UCI_Elo=1800 è la configurazione dell’avversario. Esclusi stime di Elo assoluto, inferenze sulla forza massima e riuso come prova finale di superiorità.

## Verifica senza motori

Dalla radice del commit di consegna con Node.js 24.19.0 e chess.js 1.4.0 già installato in `laboratorio/tattica` secondo il relativo lockfile, eseguire soltanto questi comandi. Non occorrono rete, eseguibili o NNUE.

```powershell
node --test ricerca/esterno/aperture.test.mjs ricerca/esterno/eco.test.mjs ricerca/esterno/statistiche.test.mjs
node ricerca/esterno/aperture.mjs verifica
node ricerca/esterno/rapporto.mjs verifica
```

Il controllo dei grezzi richiede identità e opzioni UCI distinte, rete, mosse e orologi coerenti tra PGN, eventi e traccia, colori invertiti e finali regolari. Se la serie è valida e completa, [statistiche.mjs](../../esterno/statistiche.mjs) calcola il punteggio di Andrea e l’intervallo al 95% da 10.000 campioni Mulberry32 54055. Ogni campione somma sedici famiglie con reinserimento, in ordine di indicizzazione ASCII, includendo tutte le sei coppie per estrazione. Decisione sui ranghi 250 e 9.750 da uno senza interpolazione o arrotondamento. Vale un vantaggio solo se l’intervallo è non degenere e interamente da un lato del 50%. In ogni altro caso valido, esito inconcludente.
