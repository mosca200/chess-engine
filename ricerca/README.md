# Ricerca 0.1 · Alpha-beta, PVS e Soglia

Motore UCI di scacchi classici per CPU. Il generatore, la ricerca e la valutazione sono in C++20. Per giocare su Windows x64 basta `ricerca/build/motore.exe`. Il programma legge e scrive righe UCI. Il [resoconto della tappa](STATO.md) identifica la build e le misure.

## Compilare e verificare

Dalla cartella che contiene `ricerca` e `laboratorio`, in PowerShell, eseguire i due comandi in ordine. Il secondo verifica i binari presenti in `build`. Ripetere il primo dopo modifiche ai sorgenti.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
```

`compila.ps1` usa CMake in Release, C++20, `-O3 -DNDEBUG`, runtime C++ statico, Ninja con un processo di compilazione alla volta. Se mancano gli strumenti, `toolchain.ps1` usa curl e tar di Windows per scaricare gli archivi in `ricerca/.tools`, verificarne lo SHA-256 prima dell'estrazione e usarli senza installazione globale. Gli strumenti già presenti vengono riutilizzati. Console di prova con Windows PowerShell 5.1 e Node.js 24.14.0. Nell'archivio della consegna sono inclusi i binari e il sottoinsieme del laboratorio necessario alle prove. Estrarlo in una cartella separata.

`verifica.ps1` esegue in serie regole, confronto con chess.js, minimax, interruzioni e protocollo con partita. Interrompe la suite al primo errore con stato diverso da zero. Ogni esecuzione scrive una nuova cartella in `ricerca/runs` con data UTC e millisecondi, riepilogo, hash dei file, tempi e log. I test C++ usano controlli attivi anche con `NDEBUG`. Per una copia priva del solo modulo Node, ripristinarlo dal lockfile in **una copia separata** del laboratorio con `npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund`. Il motore resta indipendente da Node e da altri motori.

## Posizione e arbitro

- `src/board.*` genera mosse pseudo-legali e verifica la sicurezza del re sulla scacchiera modificata. `make` e `undo` salvano e ripristinano l'intero stato. `play` convalida la mossa e rifiuta continuazioni da posizioni concluse. Perft percorre le mosse legalmente eseguibili sulla scacchiera senza fermarsi ai reclami o alle patte automatiche.
- FEN a sei campi. I controlli strutturali non dimostrano che ogni posizione sia raggiungibile. La chiave Zobrist a 64 bit comprende pezzi, turno, diritti e colonna en passant solo se esiste una cattura legale. La FEN conserva anche la casa en passant senza cattura. La storia aggiunge un'impronta a 64 bit del multinsieme delle posizioni dopo l'ultima cattura, spinta di pedone o perdita di diritti, e il contatore delle semimosse. La perdita di diritti interrompe la finestra delle ripetizioni, senza azzerare il contatore delle 50 mosse. Le collisioni sono possibili. Una FEN isolata non ricostruisce le ripetizioni precedenti. Trasmettere la storia con `position startpos moves ...` o `position fen ... moves ...`.
- Secondo gli [articoli 5 e 9 FIDE](https://handbook.fide.com/chapter/e012023), una triplice ripetizione o 100 semimosse senza cattura né mossa di pedone offrono la possibilità di reclamare. La ricerca tratta lo zero come opzione sia nella posizione attuale sia dichiarando la mossa che raggiungerebbe la condizione. Conserva la miglior mossa giocabile se l'arbitro rinuncia e può preferire una vittoria. La quintupla e le 150 semimosse terminano invece la partita. Il matto sull'ultima mossa prevale.
- Il [protocollo UCI](https://backscattering.de/chess/uci/) lascia il risultato della partita all'arbitro esterno. Le righe `info string draw claim available ...` sono informative. Per un reclamo sulla mossa prevista l'arbitro deve controllare la storia e accettarlo prima di applicare la mossa. Il collaudo con chess.js chiude alla prima posizione raggiunta reclamabile, senza reclami preventivi. Nessun reclamo si è verificato nella partita. Se arrivasse `go` dopo una patta automatica, il motore segnala `terminal` e, se esistono mosse sulla scacchiera, restituisce una riserva che l'arbitro deve ignorare. Matto e stallo producono `bestmove 0000`.
- Se la FEN indica una casa en passant, il contatore delle semimosse deve essere zero anche quando nessun pedone può catturare. La doppia spinta precedente ha azzerato il contatore. Il numero di mossa completa resta indipendente.
- Il materiale è certamente morto con i soli re, con un unico cavallo oltre ai re o con soli alfieri tutti su case dello stesso colore oltre ai re. Due cavalli contro re non bastano per concludere che il matto sia impossibile.
- Dopo il controllo di matto e stallo, il motore riconosce la patta anche quando **tutte** le mosse legali lasciano subito uno dei materiali morti elencati. Il criterio usa la lista completa prima di selezionare le mosse di quiescenza. Basta escludere dal conteggio il pezzo catturato, poiché un alfiere resta su case dello stesso colore. Una mossa tranquilla conserva il materiale, una presa en passant lascia un pedone e una promozione offre anche la donna. La prova si ferma a una semimossa. Può non riconoscere blocchi, stalli forzati o sequenze più lunghe. Perft continua a usare `legal`, `make` e `undo` anche quando `play` rifiuta la continuazione della partita.
- Un comando UCI `position` errato invalida la posizione precedente. Il motore diagnostica l'errore e rifiuta ogni `go` senza avviare la ricerca, emettendo una diagnostica e un solo `bestmove 0000`. `isready` rimane disponibile. Un nuovo `position` valido ripristina il gioco e `ucinewgame` reimposta la posizione iniziale.
- Un `go` rifiutato per parametro mancante o numerico non valido, per esempio `go nodes xyz`, riceve una diagnostica e un solo `bestmove 0000`. La posizione e la modalità selezionata restano disponibili.

## Modalità di ricerca UCI

Il comando `uci` annuncia `option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia`. Per usare Principal Variation Search nella stessa sessione, inviare le righe seguenti dopo `uciok`.

```text
setoption name SearchMode value PVS
isready
```

Dopo `readyok` si può provare il matto in una mossa.

```text
position fen 7k/8/5KQ1/8/8/8/8/8 w - - 0 1
go depth 1
```

Il risultato atteso è `bestmove g6g7`. Per tornare alla modalità predefinita usare `setoption name SearchMode value AlphaBeta`. Un valore sconosciuto produce una diagnostica e lascia invariata la selezione. Ogni `go` riceve una copia della modalità corrente, quindi un cambio durante il calcolo vale dalla ricerca successiva.

Per provare una decisione con punteggio ancora aperto, attendere `bestmove` e inviare le righe seguenti.

```text
setoption name SearchMode value Soglia
position startpos
go depth 1
```

Il motore sceglie `bestmove b1c3`. La riga `info string interval depth 1 lower 24 upper 29999` contiene gli estremi inclusivi nella scala interna della radice. La riga di ricerca riporta `score cp 24 lowerbound`. Il suffisso `lowerbound` indica un minimo garantito alla profondità indicata, `upperbound` un massimo. Il motore preferisce il limite inferiore e usa quello superiore se più informativo nella zona di matto negativo. Quando i due estremi coincidono, pubblica il punteggio esatto senza suffisso. Con la sola mossa obbligata e l'intervallo iniziale intatto, omette il campo `score`.

Per i matti resta la convenzione UCI in mosse. Ad esempio `score mate 3 lowerbound` con intervallo `[29995,29999]` dimostra una vittoria entro tre mosse e lascia aperta la possibilità di un matto più rapido. Con `[29999,29999]` il motore scrive `score mate 1`.

## Ricerca e spareggio

`src/search.*` usa negamax con approfondimento iterativo da profondità 1. Alla radice l'ordine iniziale è stabile e tiene conto di promozioni, catture ordinate per vittima e attaccante e guadagno di centralità. A parità prevale la prima ottima in quest'ordine, salvo quando la scelta dell'ultima iterazione completa è ancora ottima. Nei nodi interni può avere precedenza il suggerimento della tabella. In AlphaBeta e PVS una candidata sostituisce la favorita solo con un punteggio strettamente maggiore.

In [PVS](https://chessprogramming.org/Principal_Variation_Search) il primo figlio usa la finestra corrente negata `[-β, −α]`. Per i figli successivi, se `β − α > 1`, il motore sonda `[-α−1, −α]`. Se il risultato visto dal genitore è strettamente compreso fra α e β, ripete la ricerca con `[-β, −α]` prima di aggiornare la favorita. I limiti in tabella mantengono il proprio verso. La quiescenza usa lo stesso alpha-beta per le tre modalità.

### Decisione a soglia

1. A ogni profondità la radice fissa la precedenza e assegna a ciascuna mossa `[L,U] = [−29998,29999]`. Una radice giocabile può subire matto al più presto alla seconda semimossa e darlo alla prima. La facoltà di reclamare dichiarando una mossa alza a zero il suo minimo. La soglia iniziale è la valutazione statica a d1, poi il limite inferiore dell'ultima decisione. I vecchi intervalli decadono.
2. Se serve ancora un confronto, si cerca una mossa che raggiunga la stima. Quando tutte falliscono, la soglia scende al massimo U residuo. Raggiunta la soglia, la favorita è la prima mossa con L massimo. Una rivale che la precede deve raggiungere quel valore, le altre devono superarlo di almeno un punto.
3. La domanda `V ≥ t` richiede `L < t ≤ U`. La finestra `[t−1,t]` alla radice diventa `[−t,1−t]` nel figlio negamax. Il valore restituito a segno invertito sostituisce L se raggiunge t, altrimenti U. Ogni risposta completa riduce l'intervallo e riapre la scelta della favorita. La ricerca si ferma appena nessuna rivale può prevalere. Non occorrono domande in una posizione terminale o con una sola mossa.
4. Solo dopo aver scelto la migliore continuazione, il motore applica l'eventuale reclamo già disponibile alla radice, alzando a zero gli estremi negativi. Salva insieme profondità, intervallo e mossa. Una domanda interrotta lascia intatta l'ultima decisione completa. Senza decisioni resta la riserva legale.

I limiti valgono per la posizione, la storia e la profondità esaminate, con le regole di quiescenza comuni. Nei test `minimax.cpp` calcola separatamente il valore di ogni mossa. Dalla sequenza delle domande ricostruisce i limiti e verifica lo spareggio e l'esclusione di tutte le rivali. Il motore UCI non carica l'oracolo né conserva questa traccia.

### Nucleo comune, contatori e limiti

Alla frontiera si esaminano catture e promozioni. In scacco si cercano tutte le evasioni legali con i normali tagli alpha-beta, senza valutazione statica come alternativa. Si controllano anche le mosse tranquille che permettono di reclamare. Il punteggio di matto è ±30.000 corretto per la distanza in semimosse.

La tabella delle trasposizioni (TT) è a indirizzamento diretto, 120 MiB. Una nuova generazione logica a ogni `go` isola le ricerche. Riutilizza un valore esatto o un limite sufficiente al taglio solo a parità di chiave, impronta storica e profondità residua. Il matto è memorizzato rispetto al nodo. Una mossa suggerita cambia solo l'ordine della lista legale. I dati dei nodi interrotti non vengono salvati. Il contatore comprende la radice a ogni iterazione, quiescenza e letture risolutive dalla TT. Il passaggio alla quiescenza conta una volta. La preparazione della riserva è inclusa nel tempo, fuori dal conto delle visite.

Il valutatore esprime centipedoni dal lato al tratto. Pedone 100, cavallo 320, alfiere 330, torre 500, donna 900. La centralità C vale 14 meno le distanze assolute dal centro raddoppiate sui due assi, da 0 a 12. Il pedone riceve 7 per traversa dalla propria base più C, il cavallo 4C, l'alfiere 2C, la torre 14 in settima. Il re riceve 4C se il materiale totale esclusi re e pedoni è al massimo 1.800, altrimenti −2C. La valutazione è limitata a ±28.000, separata dai matti.

La riga finale `info string total nodes` indica anche `mode`, `probes` (sondaggi) e `researches` (seconde ricerche). Ogni fase conta quando visita almeno un nodo, anche se interrotta. Il totale dei nodi include tutte le visite ripetute. In caso di interruzione dentro una fase, `info string pvs interrupted probe` o `research` identifica quella più interna. I contatori comprendono il lavoro parziale, mentre la decisione conserva solo i livelli completi.

`evaluations` conta le chiamate al valutatore, inclusa la stima iniziale di Soglia. `decisions` conta i livelli conclusi e `open` quelli con punteggio ancora aperto. `questions` conta le domande completate, anche durante un livello poi scartato. `interrupted` vale 1 se una domanda ha consumato visite senza produrre una risposta valida, 0 anche se lo stop cade tra due domande. Nel log minimax `selectionNs` misura il tempo cumulativo per scegliere la domanda o constatare la decisione, esclusi il calcolo della risposta e i controlli dell'oracolo.

`src/uci.cpp` mantiene disponibile l'ingresso durante la ricerca. Un solo thread effettua il calcolo. `stop` usa un flag atomico e attende la fine del lavoro. Una ricerca interrotta conserva l'ultima iterazione completa o la riserva legale. La variante UCI mostra la prima mossa. Il limite di profondità nominale è 128. A 256 semimosse totali la ricerca scarta il livello in corso e segnala il limite, senza inventare una foglia in scacco. `go infinite` aspetta sempre `stop` o la chiusura della ricerca, anche in posizione terminale.

Con gli orologi si accantona il minore fra 50 ms e il 5% del tempo residuo più 2 ms. Il tempo disponibile si divide per `movestogo` o 30, aggiungendo tre quarti dell'incremento, entro il disponibile. Il margine finale è da 1 a 3 ms, anche per `movetime`. A 1 ms si restituisce la riserva senza creare un thread di calcolo. Lo scheduler del sistema e il trasporto UCI possono introdurre ritardi.

## Provenienza

| Componente | Versione e uso | Licenza o fonte |
|---|---|---|
| [LLVM-MinGW](https://github.com/mstorsjo/llvm-mingw/releases/tag/20261215) | 20261215 UCRT x86_64, Clang e LLD 23.1.8 | [LLVM e libc++](licenze/LLVM.txt), Apache 2.0 con eccezioni LLVM |
| [mingw-w64](https://github.com/mingw-w64/mingw-w64/blob/master/COPYING) | 15.0.0 alpha nel pacchetto della toolchain | Licenze per componente, parti di pubblico dominio, [winpthreads MIT e BSD](licenze/winpthreads.txt) |
| [CMake](https://github.com/Kitware/CMake/releases/tag/v4.5.2) e [Ninja](https://github.com/ninja-build/ninja/blob/v1.13.2/COPYING) | 4.5.2 e 1.13.2, sola compilazione | BSD-3-Clause e Apache 2.0 |
| [chess.js](https://github.com/jhlywa/chess.js/releases/tag/v1.4.0) | 1.4.0, oracolo e arbitro nei soli test Node | [BSD-2-Clause](../laboratorio/tattica/node_modules/chess.js/LICENSE) |
| [Lichess](https://database.lichess.org/#puzzles) | FEN del pilota dai due registri locali a 4.096 visite | CC0 per i problemi, usati per regressione |
| [Perft Results](https://www.chessprogramming.org/Perft_Results) | Posizioni e conteggi da 1 a 5 | Controllo della generazione delle mosse |
