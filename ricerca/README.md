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

## T03-04 · Riuso delle difese

Il [protocollo del direttore](https://github.com/mosca200/chess-engine/blob/6feb410bacf215fa029b7b8d3e9b8a411de12f29/ORCHESTRATORE.md) confronta SogliaConferma e PVS sulle stesse 320 FEN di T03-02. Il [rapporto](runs/20261223T233846980Z-T03-04-d4/risultati.md) documenta un aumento di visite e di tempo con entrambi i metodi. `ReuseDefense` resta spenta. AlphaBeta è la modalità iniziale.

### Opzione UCI e ambito

Il motore annuncia `option name ReuseDefense type check default false`. Dopo `uciok`, per il caso di prova della difesa tranquilla si possono inviare queste righe.

```text
setoption name SearchMode value SogliaConferma
setoption name ReuseDefense value true
setoption name TraceQuestions value true
position fen 7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1
go depth 4
```

Dopo `bestmove` si può ripetere con `setoption name SearchMode value PVS`. Per disattivare riuso e tracce inviare `setoption name ReuseDefense value false` e `setoption name TraceQuestions value false`. Ogni `go` acquisisce le opzioni correnti.

Il riuso agisce soltanto nell’iterazione d4 della radice e nei due metodi indicati, anche se la ricerca prosegue oltre d4. In `decide` e in ogni invocazione di `visit` la coppia locale conserva la candidata e la risposta legale che ha causato l’ultimo taglio beta nel figlio. Letture dirette della TT, terminali, reclami immediati e ricerche interrotte non la aggiornano. La coppia scade all’uscita dal padre.

Per una candidata diversa, se il figlio ha almeno una semimossa ordinaria, il motore cerca la risposta completa nell’elenco legale, comprese le promozioni. Se presente la porta in testa o subito dopo la mossa legale della TT, mantenendo stabili le altre. Coincidenze, suggerimenti illegali e verifiche sulla candidata di origine lasciano invariato l’ordine. La ricerca usa finestra, storia e regole del nuovo figlio. Nessun trasferimento di valori o limiti. Ordine iniziale e spareggio alla radice, quiescenza e parametri restano invariati.

### Verificare la raccolta pubblicata

Dalla radice del repository con Node.js 24.14.0, i comandi seguenti usano i soli file versionati e non avviano il motore. I test includono casi di dati alterati e intervalli che toccano lo zero.

```powershell
$id = '20261223T233846980Z-T03-04-d4'
node .\ricerca\difese\test.mjs
if ($LASTEXITCODE) { throw 'Test del protocollo falliti' }
node .\ricerca\difese\test-analisi.mjs
if ($LASTEXITCODE) { throw 'Test dei calcoli falliti' }
node .\ricerca\difese\congela.mjs $id --verifica
if ($LASTEXITCODE) { throw 'Manifesto o calendario non conforme' }
node .\ricerca\difese\riepilogo.mjs $id --verifica
if ($LASTEXITCODE) { throw 'Raccolta o prodotti non conformi' }
```

Il riepilogo controlla hash, rotazioni e 12 precedenze immediate per FEN, dati T03-02, livelli, punteggi PVS, intervalli a soglia, domande e finestre, contatori e costi delle tracce. Ricostruisce e confronta byte per byte sei file. Senza `--verifica` riscrive questi sei prodotti.

| File | Contenuto |
|---|---|
| `posizioni.csv` | Una riga per FEN e configurazione, limiti finali, visite, quattro tempi in ms, posti e riga della traccia |
| `coppie.csv` | Una riga per FEN e metodo, acceso meno spento, tempi sommati su quattro giri e costi dei tentativi |
| `difese.csv` | Conteggi per FEN, configurazione attiva, padre e tipo. La riga `total` include le successive tre classi |
| `estremi.json` | Figli della radice e prima risposta anticipata ai due estremi di ciascun metodo |
| `risultati.json`, `risultati.md` | Misure, bootstrap, contrasti, decisione e rapporto leggibile |

Per ripetere anche la verifica indipendente degli ordini e delle mosse legali serve chess.js 1.4.0 dal lockfile, come per la [suite](#compilare-e-verificare). Il comando confronta il risultato con [legali.json](runs/20261223T233846980Z-T03-04-d4/legali.json). Il riepilogo senza chess.js usa il controllo archiviato, ne verifica versione, hash del modulo e delle tracce e riscontra i conteggi.

```powershell
node .\ricerca\difese\legali.mjs $id --verifica
if ($LASTEXITCODE) { throw 'Differenze negli ordini o nelle mosse legali' }
```

### Leggere una traccia

`TraceQuestions` aggiunge in PVS e SogliaConferma a d4 un record per figlio ordinario completato, a riuso sia acceso sia spento. Il formato è in postordine, con `0000` per mossa assente. I numeri di visita sono cumulativi nel singolo `go`.

```text
info string defense parent start nodes ply alpha beta value move source reply tt cut exit before after capture cutCapture attempt cost score
```

- `parent` e `start` sono le visite di ingresso di padre e figlio. `nodes` include il figlio e i suoi discendenti. `ply` va da 1 a 3. Finestra e valore sono nel verso del figlio.
- `move` è la candidata, `source reply` la coppia all’ingresso, `tt` il suggerimento legale della tabella e `cut` la risposta effettiva del taglio. `exit` vale 0 per ricerca, 1 per TT diretta, 2 per terminale e 3 per reclamo immediato.
- `before after` sono i posti da 1 dopo l’ordinamento ordinario e dopo il riuso. Zero indica nessuna difesa legale proposta. `capture cutCapture` indicano le catture della risposta proposta se legale e di quella che taglia.
- `attempt cost score` registrano prima visita, costo inclusivo e risultato della sola risposta spostata e provata. Restano zero quando il suggerimento TT ha già tagliato. La somma dei costi può includere prove annidate. Il conteggio distinto usa l’unione degli intervalli di visita.

`tracce.jsonl.gz` contiene blocchi gzip concatenati. Per leggere le righe citate nel rapporto, indicare il numero della riga JSONL e l’indice in `lines`, entrambi da 1. Questo esempio mostra il controllo, il taglio d’origine e il tentativo fallito in `03eEH`.

```powershell
node .\ricerca\difese\estrai.mjs $id 769:158 770:157 770:158
```

### Riprodurre il protocollo in una nuova cartella

La consegna usa una sola raccolta. Per riprodurla separatamente, compilare e superare la suite come sopra. Il congelamento senza ID verifica gli hash dell’ultima suite T03-04, usa le 320 FEN di T03-02 e crea un nuovo archivio. Il generatore Mulberry32 usa il seme `30304` per il calendario e `123456789` per i 10.000 ricampionamenti appaiati per FEN. Inserire l’ID appena stampato.

```powershell
node .\ricerca\difese\congela.mjs
if ($LASTEXITCODE) { throw 'Congelamento fallito' }
$nuovo = Read-Host 'ID appena congelato'
node .\ricerca\difese\congela.mjs $nuovo --verifica
if ($LASTEXITCODE) { throw 'Calendario non riproducibile' }
node .\ricerca\difese\misura.mjs $nuovo
if ($LASTEXITCODE) { throw 'Raccolta incompleta, vedere anomalie.json e raccolta.json' }
node .\ricerca\difese\legali.mjs $nuovo
if ($LASTEXITCODE) { throw 'Controllo di legalità fallito' }
node .\ricerca\difese\riepilogo.mjs $nuovo
if ($LASTEXITCODE) { throw 'Analisi fallita' }
node .\ricerca\difese\riepilogo.mjs $nuovo --verifica
if ($LASTEXITCODE) { throw 'Ricostruzione fallita' }
```

`misura.mjs` rifiuta una cartella già usata. Registra otto riscaldamenti fuori campione, 5.120 tempi esterni da `go depth 4` a `bestmove` con tracce disattivate e poi, in un processo separato, 1.280 tracce. Un solo eseguibile, un thread, 120 MiB di TT e una generazione nuova per ricerca. I tempi delle tracce sono esclusi.

Le sezioni storiche restano valide per la ricostruzione offline. Per **nuove misure con i motori precedenti** usare una copia del commit di consegna corrispondente, [e0cf428 per T03-02](https://github.com/mosca200/chess-engine/commit/e0cf4288832bb07e155dcabf8f8004ee9c0e6a80) o [a624484 per T03-03](https://github.com/mosca200/chess-engine/commit/a6244845730f36ebb4586ee310cd940b997820b6). La verifica della replica pubblicata identifica i vecchi sorgenti tramite gli hash del manifesto e della suite storica.

## T03-03 · Replica su 960 posizioni

Il [protocollo del direttore](https://github.com/mosca200/chess-engine/blob/4024c727b7ee2f5d3649572261a5df1b00e3b6de/ORCHESTRATORE.md) fissa la replica a d4. Il [rapporto](runs/20261223T230937570Z-T03-03-d4/risultati.md) usa unicamente le 960 nuove posizioni. Il motore e la configurazione sono quelli di [e0cf428](https://github.com/mosca200/chess-engine/commit/e0cf4288832bb07e155dcabf8f8004ee9c0e6a80).

### Verificare i file pubblicati

Dalla radice del repository, con Node.js 24.14.0 e i soli file versionati, questi comandi controllano l’analisi senza eseguire il motore né accedere alla rete.

```powershell
$id = '20261223T230937570Z-T03-03-d4'
node .\ricerca\replica\test-analisi.mjs
if ($LASTEXITCODE) { throw 'Test dei calcoli falliti' }
node .\ricerca\replica\riepilogo.mjs $id --verifica
if ($LASTEXITCODE) { throw 'Archivio o riepilogo non conforme' }
```

Il secondo comando verifica hash, campione, calendario, riscaldamenti e dialoghi UCI. Ricalcola i confronti e ricostruisce le domande dai candidati e dalle risposte a d3 e d4. Confronta byte per byte `prima.jsonl`, `dopo.jsonl`, `posizioni.csv`, `coppie.csv`, `risultati.json` e `risultati.md`. Senza `--verifica` riscrive questi sei prodotti. Nelle righe di `coppie.csv` prive di intervento i campi C, Q e V restano vuoti e il risparmio è zero. I tempi in questo file sommano le tre repliche, disponibili singolarmente in `posizioni.csv`.

Per **ripetere l’estrazione senza nuove ricerche** serve anche chess.js 1.4.0 dal lockfile del laboratorio. Se manca, seguire le istruzioni nella sezione [Compilare e verificare](#compilare-e-verificare). Questi comandi usano i frammenti locali e non richiedono il binario.

```powershell
node .\ricerca\replica\test.mjs
if ($LASTEXITCODE) { throw 'Test di campionamento falliti' }
node .\ricerca\replica\congela.mjs 20261223T230937570Z-T03-03-d4 --verifica
if ($LASTEXITCODE) { throw 'Estrazione diversa dal manifesto' }
```

### Dati e ordine di estrazione

Il [database dei problemi Lichess](https://database.lichess.org/#puzzles) è pubblicato con licenza CC0. Il [prefisso di 4 MiB](replica/dati/lichess-4MiB.zst) è una risposta HTTP 206 alla richiesta dell’intervallo `0-4194303` del file indicato in [fonte.json](replica/dati/fonte.json). È un frammento di un flusso Zstandard. Lo script salta il frame iniziale, conserva solo le righe terminate da LF e scarta l’intestazione. Il prefisso contiene integralmente i 512 KiB storici. Anche se la fonte cambia, l’estrazione usa i byte archiviati.

I dieci registri del laboratorio individuano 1.760 ID distinti. Si ricavano partite e radici dal frammento storico e si verifica l’appartenenza delle 320 FEN di sviluppo. Le sole 454 brevi rimaste dopo i filtri su ID, lunghezza e temi rendono necessario il prefisso ampliato. Si ordinano per ID ASCII le prime 32.768 righe di dati, si applica Fisher–Yates con Mulberry32 del laboratorio e seme `30303`, poi si esaminano i casi nell’ordine estratto fino a 480 per gruppo. Il campo `row` conta le righe di dati da 1 e `rank` indica il posto nella permutazione, anch’esso da 1. Il manifesto elenca prima le brevi e poi le lunghe, mantenendo l’ordine di estrazione in ogni gruppo. `plies` include la prima mossa già applicata alla FEN.

La partita è identificata dal codice di otto caratteri nell’URL, indipendentemente da orientamento e semimossa. La chiave confronta i primi quattro campi della FEN normalizzata da chess.js. La seconda chiave è il minimo lessicografico fra le trasformazioni ammesse da pedoni, arrocco ed en passant. Le famiglie di apertura si ricavano dal primo tag, se disponibile. Le esclusioni e le appartenenze ai registri storici sono archiviate per riga.

### Riprodurre il protocollo in una nuova raccolta

La consegna contiene **una sola replica**. Per un’eventuale riproduzione separata usare una copia Git con la storia del commit approvato. Servono la build Release e la suite locale corrispondente. Se mancano o i rispettivi hash differiscono, eseguire prima i due comandi in [Compilare e verificare](#compilare-e-verificare). Il nome della suite prodotta dal codice invariato termina ancora in `T03-02`.

```powershell
node .\ricerca\replica\congela.mjs
if ($LASTEXITCODE) { throw 'Campione non congelato' }
```

Questo comando confronta i sorgenti con Git, verifica i file della suite e confronta le mosse legali di chess.js con `regole.exe --legal`. Salva manifesto, calendario e hash in una nuova cartella. Solo per tale riproduzione, usare l’ID appena stampato nei comandi seguenti.

```powershell
$nuovo = Read-Host 'ID appena congelato'
node .\ricerca\replica\congela.mjs $nuovo --verifica
if ($LASTEXITCODE) { throw 'Estrazione non ripetibile' }
node .\ricerca\replica\misura.mjs $nuovo
if ($LASTEXITCODE) { throw 'Raccolta incompleta, vedere anomalie.json e raccolta.json' }
node .\ricerca\replica\riepilogo.mjs $nuovo
if ($LASTEXITCODE) { throw 'Riepilogo fallito' }
node .\ricerca\replica\riepilogo.mjs $nuovo --verifica
if ($LASTEXITCODE) { throw 'Riepilogo non riproducibile' }
```

La raccolta rifiuta il riuso dello stesso manifesto. Riprende da T03-02 il calendario bilanciato con seme `20261223`, i tre metodi, il riscaldamento, il timer e le tracce separate. Le visite aggiuntive sono il cumulativo d4 meno il cumulativo d3, una volta per FEN. I 10.000 ricampionamenti appaiati per FEN con seme `123456789` ricalcolano il rapporto delle somme. Per il tempo esterno si tengono insieme le tre repliche dei due metodi. La scelta perfetta è calcolata sui soli totali d4 per FEN a raccolta conclusa. Nessun dato successivo alla scelta è utilizzato dal motore.

## T03-02 · Conferma della favorita a profondità 4

Il [protocollo del direttore](https://github.com/mosca200/chess-engine/blob/6567e2359e7c8e5e9ed11aedb707cf574133ee48/ORCHESTRATORE.md) confronta SogliaConferma con Soglia e PVS. Per ripetere la raccolta, eseguire prima la [compilazione e la verifica ordinarie](../README.md#compilazione-e-prova) dalla radice del repository. In PowerShell, con Node.js 24, usare i comandi seguenti.

```powershell
node .\ricerca\ordine\test.mjs
if ($LASTEXITCODE) { throw 'Test degli strumenti falliti' }
node .\ricerca\ordine\misura.mjs
if ($LASTEXITCODE) { throw 'Raccolta incompleta' }
```

Il comando stampa l’ID di una cartella nuova in `ricerca/runs`. Per produrre il rapporto di quella raccolta sostituire l’ID dell’esempio con il nuovo. Per ricostruire il [rapporto pubblicato](runs/20261223T224025893Z-T03-02-d4/risultati.md) bastano i file versionati e Node.js. Il comando con `--verifica` esegue il confronto byte per byte senza scrivere file.

```powershell
$id = '20261223T224025893Z-T03-02-d4'
node .\ricerca\ordine\riepilogo.mjs $id
if ($LASTEXITCODE) { throw 'Riepilogo non riuscito' }
node .\ricerca\ordine\riepilogo.mjs $id --verifica
```

### Come leggere la prova

- [protocollo.mjs](ordine/protocollo.mjs) richiede che la suite T03-02 più recente sia completa e che gli hash locali corrispondano. Rilegge i dati grezzi di T03-01 e verifica calendario, repliche e riferimenti. In ciascuna delle 320 FEN la variante occupa i posti prima assegnati a SogliaU3. I tre metodi usano il medesimo eseguibile con TT da 120 MiB e nuova generazione a ogni `go`.
- [misura.mjs](ordine/misura.mjs) esegue sei riscaldamenti fuori campione, poi 2.880 ricerche a `go depth 4`. Cronometro monotono dall’invio del comando fino alla ricezione di `bestmove`. Le 640 tracce provengono da un processo successivo. Gli archivi `riscaldamento.jsonl.gz`, `misure.jsonl.gz` e `tracce.jsonl.gz` conservano le righe UCI. Configurazione, semi, hash ed esiti sono in `manifest.json`, `raccolta.json` e `anomalie.json`.
- [diagnosi.mjs](ordine/diagnosi.mjs) ricostruisce la precedenza e gli intervalli da zero. [conferma.mjs](ordine/conferma.mjs) verifica il prefisso comune fino alla prima rivale e l’intero livello senza intervento. Ad ogni FEN corrisponde una riga di `prima.jsonl` con i dati noti al momento della scelta e una di `dopo.jsonl` con gli esiti. Si collegano tramite `id`.
- In `prima.jsonl`, `spent` include la visita della radice d4. `A` è la favorita, `B` la prima rivale, `rank` indica la posizione nell’ordine di spareggio a partire da 1. `tA` è il tentativo di conferma e `tB` la soglia del controllo. `eligible` riporta intervalli, precedenze e soglie di tutte le rivali ammissibili. Se il livello si chiude prima della scelta, tutte le visite vanno al prefisso. In `dopo.jsonl`, `gain` misura l’aumento del minimo della favorita e `removed` elenca le rivali escluse immediatamente.
- In `coppie.csv`, una riga per FEN, `C` è il costo residuo del controllo inclusa B, `Q` il costo della conferma e `V` il costo residuo successivo della variante. Il risparmio è `C − Q − V`. Senza intervento i tre campi sono vuoti e il risparmio è zero. I tempi sono somme delle tre repliche in ms. `posizioni.csv` conserva la mossa e i singoli tempi per ogni metodo. [statistiche.mjs](ordine/statistiche.mjs) usa tutte le FEN una volta per le visite e tutte le repliche per i tempi. Il rapporto percentuale usa il segno opposto al risparmio in visite.
- [test.mjs](ordine/test.mjs) verifica su dati sintetici ricampionamento, appaiamenti, prefissi, saldi e rifiuto di tracce errate. [riepilogo.mjs](ordine/riepilogo.mjs) ricostruisce tabelle, risultati numerici ed esempi. Per T03-01 conserva nel campo `analysis` gli hash degli script originali del commit approvato. Le statistiche storiche vengono ricalcolate dai registri.

## Ordine delle rivali a profondità 4 · T03-01

Per ripetere il [confronto](runs/20261223T222011512Z-T03-01-d4/risultati.md) tra SogliaU3, Soglia e PVS, usare una copia separata della [versione T03-01](https://github.com/mosca200/chess-engine/tree/46e50e9deef978fd2cbdd827ef7186151424aac4). Dopo la [compilazione e la verifica ordinarie](../README.md#compilazione-e-prova), avviare la raccolta dalla radice di quella versione con Node.js 24. Nel ramo corrente il comando di raccolta esegue T03-02.

```powershell
node .\ricerca\ordine\misura.mjs
if ($LASTEXITCODE) { throw 'Raccolta incompleta' }
```

Il comando restituisce l’ID di una cartella in `ricerca/runs`. Per produrre il rapporto di una nuova raccolta sostituire l’ID seguente con quello stampato. Per rileggere i risultati pubblicati bastano Node.js 24 e i file versionati. Il primo comando Node ricostruisce i file, il secondo li confronta in memoria senza modificarli.

```powershell
$id = '20261223T222011512Z-T03-01-d4'
node .\ricerca\ordine\riepilogo.mjs $id
if ($LASTEXITCODE) { throw 'Riepilogo non riuscito' }
node .\ricerca\ordine\riepilogo.mjs $id --verifica
```

Per controllare su casi sintetici le visite marginali, il ricampionamento, i tempi appaiati e il rifiuto di prefissi discordanti, usare `node .\ricerca\ordine\test.mjs`.

- [protocollo.mjs](ordine/protocollo.mjs) richiede la suite T03-01 più recente superata, controlla gli hash prima della misura e rilegge T02-01C. Confronta gli elenchi di mosse legali delle due suite e recupera i risultati storici di d1–d4 per PVS e Soglia. Riusa la rotazione dei metodi delle prove a 50 ms, sostituendo AlphaBeta con SogliaU3. Il solo comando di ricerca è `go depth 4`.
- [misura.mjs](ordine/misura.mjs) salva configurazione, ambiente, semi e hash in `manifest.json`. Usa un processo UCI per riscaldamento e misure e ne avvia un altro per le tracce. Le risposte UCI integrali con ID, replica, posto, metodo e tempo esterno sono in `riscaldamento.jsonl.gz`, `misure.jsonl.gz` e `tracce.jsonl.gz`. Solo il secondo archivio alimenta i confronti di costo. Le anomalie bloccano la raccolta e lasciano FEN e dialogo in `anomalie.json`. Gli esiti e gli hash dei tre archivi sono in `raccolta.json`.
- [riepilogo.mjs](ordine/riepilogo.mjs) ricontrolla i registri e produce `posizioni.csv`, `risultati.json` e `risultati.md`. [statistiche.mjs](ordine/statistiche.mjs) calcola il rapporto dei totali di visite aggiuntive, ricampiona le FEN appaiate e confronta separatamente i tempi. [diagnosi.mjs](ordine/diagnosi.mjs) ricostruisce la precedenza dalla FEN e dalle mosse legali, verifica le domande e individua la prima divergenza per posizione.

## Confronto a parità di risorse T02-01C

Il [protocollo del direttore](https://github.com/mosca200/chess-engine/blob/4ed5a663c60eed8a36dd5efaa7a48c7aa0548bfa/ORCHESTRATORE.md) riguarda il motore di `57d1db9`. Per ripetere la raccolta storica usare la [versione approvata di T02-01C](https://github.com/mosca200/chess-engine/tree/a22d6bf399e0fdb3af216e0312cabdff0e860874) in una copia separata. Il riepilogo storico resta eseguibile anche sul ramo corrente. Dalla radice della versione storica, dopo la [compilazione e la verifica ordinarie](../README.md#compilazione-e-prova), avviare una sola raccolta. Sulla macchina di prova occorrono circa 12 minuti.

```powershell
node .\ricerca\misure\misura.mjs
if ($LASTEXITCODE) { throw 'Raccolta incompleta' }
```

Il comando stampa l'identificativo della nuova cartella in `ricerca/runs`. Per ricostruire i risultati pubblicati bastano Node.js 24 e i file versionati, senza compilare, installare dipendenze o eseguire il motore. Per una nuova raccolta sostituire l'identificativo con quello appena stampato.

```powershell
$id = '20261223T214130553Z-T02-01C'
node .\ricerca\misure\riepilogo.mjs $id
if ($LASTEXITCODE) { throw 'Riepilogo non riuscito' }
```

La variante `node .\ricerca\misure\riepilogo.mjs $id --verifica` confronta in memoria i risultati ricostruiti con quelli su disco. Con `--dialogo 1` al posto di `--verifica` mostra la prima ricerca. La numerazione corrisponde alle righe di `misure.jsonl.gz` dopo la decompressione. Il comando `node .\ricerca\misure\test.mjs` controlla su dati sintetici sia i calcoli sia il rifiuto di dialoghi errati.

### Raccolta e controlli

- [misura.mjs](misure/misura.mjs) controlla gli hash della suite più recente di T02-01B, inclusi i sorgenti approvati e l'eseguibile locale. Il nome della suite segue il suffisso fisso dello script originale. Prima di avviare il motore salva il manifest con le condizioni, le tre modalità, gli hash e la selezione. Le mosse legali sono quelle già confrontate con chess.js dalla suite ordinaria.
- [piano.mjs](misure/piano.mjs) legge solo ID, FEN, lunghezza e prima mossa pubblicata dei due archivi. La verifica di unicità sui primi quattro campi FEN è più restrittiva del confronto su tutti e sei. Il piano è specifico per queste 320 radici senza esclusioni. Se cambia il campione il programma si ferma.
- Un solo processo UCI, un solo thread di calcolo e una nuova generazione logica della TT da 120 MiB per ogni `go`. Riscaldamento fuori campione a 4.096 visite dalla posizione iniziale e da Kiwipete, una volta per metodo. Il motore riceve la FEN pronta per l'analisi. ID, lunghezza e soluzione rimangono nel programma di misura.
- Fisher–Yates con xorshift32 e seme `20261223` permuta l'ordine delle radici a ogni passaggio e stabilisce l'ordine di base dei tre metodi per FEN. Dopo il passaggio a 1.024 e 4.096 nodi seguono tre passaggi a 50 e 200 ms. I due budget si alternano in apertura di ciascun gruppo. Per ogni FEN e budget a tempo ciascun metodo occupa una volta ogni posto.
- [sessione.mjs](misure/sessione.mjs) aspetta `readyok` dopo il caricamento della FEN. Usa `process.hrtime.bigint()` dall'invio di `go` fino alla ricezione della riga `bestmove`, includendo il trasporto UCI. Analisi, compressione e scrittura avvengono fuori dal tratto cronometrato. La barriera successiva intercetta le risposte duplicate.
- [controlli.mjs](misure/controlli.mjs) confronta tutti i livelli comuni anche tra budget e repliche differenti. All'interno di un metodo verifica anche l'identità di limiti e visite cumulative. Per i riferimenti converte `mate N` nella scala interna usando la parità della semimossa. Per Soglia usa gli estremi grezzi. Una discordanza blocca la raccolta e conserva i dialoghi interessati.
- [verifica.mjs](misure/verifica.mjs) rilegge l'archivio, controlla il calendario e verifica separatamente rotazioni, copertura e prefissi. [statistiche.mjs](misure/statistiche.mjs) calcola il saldo appaiato per FEN, il bootstrap percentile e i costi per livello.

### File della raccolta

| File | Contenuto |
|---|---|
| `manifest.json`, `riscaldamento.json` | Campione, ambiente, semi, identificativi, opzioni e sei ricerche fuori campione |
| `misure.jsonl.gz` | Una riga per ricerca con posizione identificata da ID, budget, replica, posto, modalità, millisecondi esterni e righe UCI integrali da `go` a `bestmove`. Archivio gzip in blocchi concatenati |
| `raccolta.json`, `anomalie.json` | Conteggio, esito, hash dell'archivio e violazioni del protocollo |
| `risultati.md`, `riepilogo.json` | Tabelle, esempi e valori numerici prima dell'arrotondamento |
| `posizioni-50ms.csv` | Profondità per metodo e replica, somma e media delle tre differenze Soglia meno PVS |
| `scostamenti.json` | Riserve e superamenti del tempo nominale con FEN e numero di riga per `--dialogo` |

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

Il comando `uci` annuncia `option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia var SogliaU3 var SogliaConferma`. Per usare Principal Variation Search nella stessa sessione, inviare le righe seguenti dopo `uciok`.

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

### Variante sperimentale SogliaConferma

Per attivarla, dopo `uciok` inviare le righe seguenti. La seconda riga abilita la diagnostica facoltativa.

```text
setoption name SearchMode value SogliaConferma
setoption name TraceQuestions value true
position fen 7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1
go depth 4
```

Solo a d4, quando Soglia interrogherebbe per la prima volta una rivale B, il [selettore](src/selection.hpp) conta le rivali ammissibili. Per confermare la favorita A occorrono almeno due rivali, una risposta completa che abbia già alzato L(A) nel livello e un intervallo ancora aperto. Il minimo iniziale garantito da un reclamo non basta. Se il livello è già chiuso o manca una condizione, la variante segue Soglia per tutto il livello.

La conferma chiede una sola volta se A raggiunge L(A)+1. Una risposta positiva diventa il nuovo minimo, una negativa chiude l’intervallo al minimo precedente. La scelta riparte con le regole ordinarie, anche se B è uscita dalla gara. In questo esempio la conferma su `c2d3` a 24 restituisce 31 e la prima rivale `c2d2` deve raggiungere 32. Lo stato della conferma dura solo per il livello e per il `go` corrente. La variante è disattivata all’avvio e non usa U3.

### Variante sperimentale SogliaU3

La variante è disattivata all’avvio. Per provare il caso delle sottopromozioni con le tracce attive inviare dopo `uciok` le seguenti righe.

```text
setoption name SearchMode value SogliaU3
setoption name TraceQuestions value true
position fen 8/k1P5/2K5/8/8/8/8/8 w - - 0 1
go depth 4
```

A d3 completata, SogliaU3 registra per ogni mossa, promozione compresa, il limite superiore prima del reclamo corrente. A d4 inizializza normalmente gli intervalli. Solo dopo aver raggiunto la stima iniziale o abbassata, a ogni domanda sceglie la rivale ammissibile con U3 più alto, incluso 29.999. A parità sceglie la prima secondo la precedenza originale. La ricerca iniziale di una candidata, la favorita e lo spareggio delle mosse mantengono le regole di Soglia. Nessuna priorità U3 negli altri livelli. I dati durano un solo `go`.

### Tracce delle domande

L’opzione `TraceQuestions` è disattivata per impostazione predefinita. Per i metodi a soglia, a d3 e d4 emette `info string candidate profondità mossa L U U3` nell’ordine iniziale e `info string question profondità mossa soglia risposta fase U3 visite` per ogni risposta completa. Il campo fase vale 0 durante la ricerca della prima candidata che raggiunge la stima, 1 per una rivale e 2 per la conferma. Il codice 32.000 indica priorità inattiva. Per tornare al controllo senza tracce, dopo `bestmove` inviare `setoption name TraceQuestions value false` e `setoption name SearchMode value Soglia`.

## Ricerca e spareggio

`src/search.*` usa negamax con approfondimento iterativo da profondità 1. Alla radice l'ordine iniziale è stabile e tiene conto di promozioni, catture ordinate per vittima e attaccante e guadagno di centralità. A parità prevale la prima ottima in quest'ordine, salvo quando la scelta dell'ultima iterazione completa è ancora ottima. Nei nodi interni può avere precedenza il suggerimento della tabella. In AlphaBeta e PVS una candidata sostituisce la favorita solo con un punteggio strettamente maggiore.

In [PVS](https://chessprogramming.org/Principal_Variation_Search) il primo figlio usa la finestra corrente negata `[-β, −α]`. Per i figli successivi, se `β − α > 1`, il motore sonda `[-α−1, −α]`. Se il risultato visto dal genitore è strettamente compreso fra α e β, ripete la ricerca con `[-β, −α]` prima di aggiornare la favorita. I limiti in tabella mantengono il proprio verso. La quiescenza usa lo stesso alpha-beta in tutte le modalità.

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
