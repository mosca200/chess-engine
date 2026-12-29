# P04-05 · Andrea Engine contro Stockfish 19 a forza limitata

**Sei lo sviluppatore.** Gioca un unico confronto esterno di **96 coppie, 192 partite**. Misura il punteggio di Andrea a 2 s + 20 ms per mossa contro Stockfish 19 impostato a `UCI_Elo=1800`. L’obiettivo è scegliere il livello degli avversari e individuare errori ricorrenti. Pubblica i risultati e fermati per il riesame.

## Base approvata

Ho integrato il bonus per i pedoni passati. La [conferma](ricerca/runs/P04-03/RAPPORTO.md) ha dato 318,5/576, la [replica](ricerca/runs/P04-04/RAPPORTO.md) 328/576. Entrambi i limiti inferiori al 95% superano il 50%. Nelle ultime 101 partite della replica c’è stato altro carico scacchistico sulla macchina. È un limite della misura. Nessuna caduta di bandierina e tutte le coppie mantenute. Prima della sovrapposizione il candidato aveva ottenuto 266,5 punti nelle prime 237 coppie complete.

Aggiornati da GitHub. Crea `esperimenti/p04-05` da `origin/main` al commit di questo mandato. Usa una copia di lavoro pulita, separata dai file privati. Mantieni intatti mandato, sorgenti e pesi dei motori, test e archivi precedenti. Lascia fuori da Git la cartella locale `partite/`, binari, reti e percorsi personali. Riusa gli strumenti esistenti e limita gli adattamenti agli aspetti del confronto esterno.

## Motori e arbitro congelati

| Programma | Versione | SHA-256 dell’eseguibile |
|---|---|---|
| Andrea Engine | [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983), stesso codice di produzione di [0519303](https://github.com/mosca200/chess-engine/commit/05193037fc7959a55062a0cac67cfb720d0e3401) | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| [Stockfish 19](https://github.com/official-stockfish/Stockfish/releases/tag/sf_19) | Windows x86-64 universal, rete incorporata `nn-1a298aa575a0.nnue` | `45bc8e4969147db9c2eb533810637994619bff0eacc81ccfd9854394901bcbd0` |
| fastchess | [v1.8.3-alpha](https://github.com/Disservin/fastchess/releases/tag/v1.8.3-alpha) | `a7aa6762058e1f699809e9f3d1a35b609e90dbb2c3dde32d99099d641780eb9b` |

Lavora con copie verificate in una cartella temporanea. Su questo PC trovi i motori sotto `%LOCALAPPDATA%\AndreaChess\Motori`, in `Stabile\motore.exe` e `Stockfish19\stockfish-windows-x86-64-universal.exe`. Usa gli eseguibili direttamente a priorità normale. Lascia intatti i profili Cute Chess. Non usare valutazioni o mosse di Stockfish per guidare Andrea.

- **Andrea per primo.** PVS, un thread, TT da 120 MiB, `ProfileSearch=Off`, `TraceQuestions=false`, `ReuseDefense=false`.
- **Solo su Stockfish.** `Threads=1`, `Hash=120`, `UCI_LimitStrength=true`, `UCI_Elo=1800`. Verifica nome, rete e opzioni UCI effettivamente inviate. La [documentazione ufficiale](https://official-stockfish.github.io/docs/stockfish-wiki/UCI-Protocol-and-Stockfish-Commands.html) indica una cadenza di calibrazione diversa. Il numero 1800 identifica l’impostazione dell’avversario. Escludi stime di Elo assoluto e conclusioni sulla forza massima di Stockfish.
- **Entrambi.** Stessa macchina, `tc=2+0.02`, ponder spento, niente tablebase, libri interni o aggiudicazioni anticipate. Una sola partita alla volta. Prima di partire verifica che non siano in corso altri incontri o carichi pesanti. I processi inattivi della GUI possono restare aperti. Se compare un carico concorrente, documenta periodo e conseguenze senza eliminare risultati.

## Calendario nuovo da fissare prima di giocare

Per questo confronto esplorativo campiona aperture comuni. Le famiglie generali possono ricorrere rispetto allo sviluppo. Richiedi **varianti ECO e radici nuove**. Non usare questo campione per la prova finale di superiorità.

Prendi 6 linee in ciascuna delle 16 famiglie seguenti, con le chiavi di [famiglie.mjs](ricerca/selezione/famiglie.mjs).

```text
benonidefense  carokanndefense  catalanopening  dutchdefense
englishopening  frenchdefense  grunfelddefense  italiangame
kingsgambit  kingsindiandefense  nimzoindiandefense  queensgambit
queensindiandefense  ruylopez  siciliandefense  slavdefense
```

1. Usa le righe complete da 8 a 22 semimosse del [catalogo archiviato](ricerca/runs/P04-02/fonte). Scarta la riga se il suo codice ECO è già comparso in un prefisso di catalogo riconoscibile nelle sequenze disponibili di P02-02, del pilota, della selezione, della conferma o della replica. Considera calendari interi e partite. Elenca i codici esclusi e documenta i limiti di classificazione.
2. Estendi i filtri di [P04-04](ricerca/conferma/replica/storico.mjs) alle sue aperture e posizioni di partita. Escludi radici illegali, terminali, storiche, duplicate, trasposte o equivalenti per simmetria. Evita radici coincidenti con posizioni intermedie delle altre linee. Nessuna selezione basata sui risultati o sulle valutazioni.
3. Usa Mulberry32 con seme `54005` per mescolare ciascun bacino ed estrai a rotazione fra i codici ECO disponibili. Forma sei blocchi con una linea per famiglia in ordine mescolato. Registra in Git prima del via piano, codice di campionamento e analisi, fonti, esclusioni, PGN ordinato, impronte, comandi e ambiente.

## Serie e decisione

In fastchess imposta `-rounds 96 -games 2 -concurrency 1 -event P04-05`, aperture sequenziali e colori invertiti in ogni coppia. Nessuno SPRT, arresto per punteggio, estensione, sostituzione o seconda serie. Conserva PGN, eventi, log UCI e orologi. Verifica dai grezzi le identità, le opzioni specifiche per motore, i colori, la legalità, le terminazioni e i tempi. Le due implementazioni emettono informazioni UCI diverse. In caso di crash, illegalità, perdita per tempo, coppia incompleta o altra anomalia grave, conserva l’evidenza e segnala la prova come tecnicamente non valida.

A serie completa e valida calcola il punteggio di Andrea `100 × (vittorie + 0,5 × patte) / 192`. Intervallo al 95% come in P04-04 con Mulberry32, seme `54055`, 10.000 campioni, 16 estrazioni con reinserimento dall’elenco in ordine ASCII per campione. Ogni estrazione vale tutte le sei coppie della famiglia con le ripetizioni. Usa i ranghi 250 e 9.750 contando da uno, prima di arrotondare.

- Intervallo non degenere interamente sopra il 50% → vantaggio di Andrea a questa impostazione.
- Intervallo non degenere interamente sotto il 50% → vantaggio di Stockfish a questa impostazione.
- Negli altri casi → inconcludente. Nessuna dichiarazione di equivalenza.

## Consegna

In `ricerca/runs/P04-05/` pubblica piano, calendario, comandi, ambiente, impronte, dati grezzi con log compressi, ricalcolo offline e controlli mirati. Riporta vittorie, patte, sconfitte, punti complessivi, per colore e per famiglia, intervallo, verdetto, durata e anomalie. Per orientare il lavoro tecnico descrivi al massimo tre posizioni istruttive delle partite, con FEN, mossa, continuazione effettiva e limite dell’interpretazione. Distingui gli errori dimostrabili dalle ipotesi.

Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/p04-05`** senza forzare, qualunque sia l’esito. Verifica il commit remoto e restituisci il link al rapporto con il verdetto.
