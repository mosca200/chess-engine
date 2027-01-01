# Ricerca 0.1 · Motore UCI e banco di ricerca

## AUTO-13 · Andrea impara a valutare le posizioni dai risultati

[Rapporto](runs/AUTO-13/RAPPORTO.md) · [Verdetto](runs/AUTO-13/verdetto.json) · [Istruzioni](runs/AUTO-13/PIANO.md) · [Archivio e filtri](runs/AUTO-13/DATI.md) · [Rete](runs/AUTO-13/RETE.md) · [Motore C++20](runs/AUTO-13/MOTORE.md) · [Modelli](runs/AUTO-13/modelli/) · [Verifiche](runs/AUTO-13/VERIFICHE.md) · [Codice](auto13/)

**Andrea supera C a parità di nodi. N è candidato a conferma indipendente e C resta il riferimento.** La rete iniziale N0 ha imparato dai risultati di partite umane. Le due continuazioni hanno ricevuto lo stesso numero di esempi. N ha sostituito un ottavo degli esempi umani con posizioni ricavate da 96 partite autonome. H ha proseguito con soli dati umani.

N ottiene il 62,85% contro C, H il 63,37%. Il 52,08% di N contro H ha un intervallo descrittivo al 95% da 46,53% a 57,81%. Il contributo dell’esperienza propria rimane incerto. H ha la perdita più bassa sul test umano. N impiega in media il 22% di tempo in più di C per ricerca nella serie primaria.

![Perdita sul test umano e punteggi nelle tre serie da 288 partite](runs/AUTO-13/confronto.svg)

Dalla radice del progetto, con i soli moduli nativi di Node 24, si possono controllare i risultati pubblicati e la corrispondenza del grafico con i dati. Per ricostruire il corpus dal PGN locale e ripetere anche l’apprendimento su CUDA seguire la [procedura di replica](runs/AUTO-13/VERIFICHE.md).

```powershell
node ricerca/runs/AUTO-13/riscontro.mjs
node ricerca/runs/AUTO-13/grafici.mjs
```

## AUTO-12 · Validatore indipendente di E22 e R32

[Rapporto](runs/AUTO-12/RAPPORTO.md) · [Verdetto](runs/AUTO-12/verdetto.json) · [Guida e test](runs/AUTO-12/PIANO.md) · [Importatore](runs/AUTO-12/IMPORTAZIONE.md) · [Aperture](runs/AUTO-12/APERTURE.md) · [Criteri](runs/AUTO-12/MISURE.md) · [Famiglie e credito](runs/AUTO-12/DETTAGLIO.md) · [Verifiche](runs/AUTO-12/VERIFICHE.md) · [Codice](auto12)

**Si mantengono A e C.** Su 144 radici esterne allo studio E22 totalizza 144,5/288 contro A. L’intervallo al 95% comprende il 50%, come quello della media contro i due controlli. R32 perde contro A. Sulle 96 radici comuni il vantaggio osservato per R32 in selezione si inverte nei punteggi. E22 ottiene il 54,43% nello scontro diretto. Il risultato riguarda i due finalisti di AUTO-11.

![Punteggi e differenze fra E22 e R32 con intervalli descrittivi al 95%](runs/AUTO-12/intervalli.svg)

Per ricalcolare la prova senza motori, dalla radice di questo ramo con Node 24 e chess.js del laboratorio, eseguire il primo comando. Il secondo esegue un controllo indipendente con i soli moduli nativi di Node. Per validare un'altra esportazione di sviluppo v1 usare i comandi `prepara` ed `esegui` con il suo manifesto, come indicato nella [guida](runs/AUTO-12/PIANO.md#comandi-dalla-radice-del-progetto).

```powershell
node ricerca/auto12/avvia.mjs verifica ricerca/runs/AUTO-11/finalisti.json
node ricerca/runs/AUTO-12/riscontro.mjs
```

## AUTO-11 · Evoluzione autonoma dell’allocatore

[Rapporto](runs/AUTO-11/RAPPORTO.md) · [Finalisti](runs/AUTO-11/finalisti.json) · [Uso e interfaccia](runs/AUTO-11/INTERFACCIA.md) · [Piano e test](runs/AUTO-11/PIANO.md) · [Mutazioni](runs/AUTO-11/POLITICHE.md) · [Aperture](runs/AUTO-11/APERTURE.md) · [Selezione](runs/AUTO-11/SELEZIONE.md) · [Classifiche](runs/AUTO-11/DETTAGLIO.md) · [Archivio](runs/AUTO-11/VERIFICHE.md) · [Codice](auto11)

Il componente genera, filtra e seleziona modelli ANDREA03. E muta il vincitore precedente e ha confermato [E22](runs/AUTO-11/modelli/E22.txt). R genera sempre dal modello iniziale e ha selezionato [R32](runs/AUTO-11/modelli/R32.txt). Entrambi rivalutano il proprio uscente da zero punti. Le 1.472 partite sono di sviluppo. Nessun test finale o promozione.

Dalla radice del ramo `esperimenti/auto-11`, il primo comando ricostruisce il ciclo con Node 24 e chess.js del laboratorio senza eseguibili. Il secondo verifica il solo archivio con Node. Per cambiare modello iniziale e semi in un profilo separato usare la [configurazione](runs/AUTO-11/INTERFACCIA.md).

```powershell
node ricerca/auto11/avvia.mjs verifica
node ricerca/runs/AUTO-11/riscontro.mjs
```

## AUTO-10 · Quanto valgono i segnali della ricerca in corso?

[Rapporto](runs/AUTO-10/RAPPORTO.md) · [Piano e ripresa](runs/AUTO-10/PIANO.md) · [Costruzione di B](runs/AUTO-10/STRATEGIE.md) · [Aperture](runs/AUTO-10/APERTURE.md) · [Misure](runs/AUTO-10/MISURE.md) · [Colori, famiglie e credito](runs/AUTO-10/DETTAGLIO.md) · [Costi, PGN e registri](runs/AUTO-10/VERIFICHE.md) · [Codice](auto10)

A sceglie quanto calcolare dai segnali del turno corrente. B dispone dello stesso credito e usa segnali campionati da altre posizioni. Su 576 partite dirette A ottiene **299 punti (51,91%, intervallo descrittivo 49,31–54,43%)**. Entrambe le repliche di B rispettano le tolleranze di spesa. Contro C a quota fissa A ottiene il 52,26% e B il 52,95%. La flessibilità può essere utile. Il contributo dei segnali rimane incerto. C-PVS resta il riferimento.

Dalla radice di `esperimenti/auto-10` si può ricalcolare l’archivio senza eseguibili. Il primo comando usa Node 24 e chess.js del laboratorio. I tre successivi richiedono solo Node.

```powershell
node ricerca/auto10/avvia.mjs verifica
node ricerca/runs/AUTO-10/riscontro.mjs
node ricerca/runs/AUTO-10/dettaglio.mjs
node ricerca/runs/AUTO-10/grafici.mjs
```

## AUTO-09 · Verifica della regola R34 contro A, C e un controllo casuale

[Rapporto](runs/AUTO-09/RAPPORTO.md) · [Piano e ripresa](runs/AUTO-09/PIANO.md) · [Strategie](runs/AUTO-09/STRATEGIE.md) · [Aperture](runs/AUTO-09/APERTURE.md) · [Misure](runs/AUTO-09/MISURE.md) · [Famiglie e colori](runs/AUTO-09/DETTAGLIO.md) · [Tabella di M](runs/AUTO-09/CONTROLLO.md) · [Costi, PGN e registri](runs/AUTO-09/VERIFICHE.md) · [Codice](auto09)

R34 usa l'allocatore A quando il contatore delle cinquanta mosse vale da zero a tre semimosse, C negli altri casi. In 288 partite per confronto ha ottenuto 133 punti contro A, 153 contro C e 133,5 contro M. Il controllo casuale M rispetta le tolleranze previste. Nessuna candidatura. Resta C con PVS.

Dalla radice di `esperimenti/auto-09`, con Node 24 e chess.js del laboratorio, si può ricalcolare l'archivio senza motori. Per il secondo controllo e per le figure basta la libreria standard di Node.

```powershell
node ricerca/auto09/avvia.mjs verifica
node ricerca/runs/AUTO-09/riscontro.mjs
node ricerca/runs/AUTO-09/grafici.mjs
```

## AUTO-08 · Strategie selezionate con i punti delle partite

[Rapporto](runs/AUTO-08/RAPPORTO.md) · [Piano e ripresa](runs/AUTO-08/PIANO.md) · [Grammatica](runs/AUTO-08/ALBERI.md) · [Genealogia e comportamento](runs/AUTO-08/DETTAGLIO.md) · [Calendari](runs/AUTO-08/APERTURE.md) · [Turni e credito](runs/AUTO-08/TURNI.md) · [Costi, PGN e registri](runs/AUTO-08/VERIFICHE.md) · [Codice](auto08)

Andrea seleziona per punti alberi che scelgono fra PVS fisso, SogliaConferma e PVS con allocatore. Nella prova separata la strategia evoluta E ha ottenuto 40,5/96 contro R, selezionata tra proposte nuove e il proprio genitore. Contro C ha ottenuto 48/96. Nessuna candidatura. Resta C con PVS.

I [due alberi finali](runs/AUTO-08/finalisti.json) sono dati caricabili dall'interprete. Per ricalcolare la campagna dalla radice di `esperimenti/auto-08` servono Node 24 e chess.js del laboratorio. Il secondo comando usa solo la libreria standard di Node.

```powershell
node ricerca/auto08/avvia.mjs verifica
node ricerca/runs/AUTO-08/riscontro.mjs
```

## AUTO-07 · Apprendere la preferenza fra due mosse

[Rapporto](runs/AUTO-07/RAPPORTO.md) · [Piano e ripresa](runs/AUTO-07/PIANO.md) · [Dati](runs/AUTO-07/DATI.md) · [Reti](runs/AUTO-07/RETI.md) · [Tabelle per famiglia](runs/AUTO-07/DETTAGLIO.md) · [Pesi, PGN e registri](runs/AUTO-07/VERIFICHE.md) · [Codice](auto07)

P ha imparato il divario fra due figli e V i loro valori individuali. Nella prova primaria P ha ottenuto 42/96 contro C e 42,5/96 contro V. In nessuno dei tre semi ha superato entrambi gli avversari. Si conserva C con PVS.

Per il ricalcolo offline dalla radice di `esperimenti/auto-07` servono Node 24 e chess.js del progetto. Il secondo controllo usa solo i moduli standard Node.

```powershell
node ricerca/auto07/avvia.mjs verifica
node ricerca/runs/AUTO-07/riscontro.mjs
```

## AUTO-06 breve · Previsioni, mosse e scelta della ricerca

[Rapporto](runs/AUTO-06/RAPPORTO.md) · [Piano e comando](runs/AUTO-06/PIANO.md) · [Diagnosi per ciclo](runs/AUTO-06/DETTAGLIO.md) · [Margine per famiglia](runs/AUTO-06/margine.json) · [Costi e verifiche](runs/AUTO-06/VERIFICHE.md) · [Codice](auto06)

Nei sei controlli di AUTO-05 l'88,4% della riduzione dell'errore medio si ottiene senza cambiare la mossa. Il saldo dei cambi secondo C è +4 su 2.285 storie. Nello studio separato delle tre ricerche, il massimo retrospettivo supera SogliaConferma di 12 scelte nette su 5.920. La soglia di 60 ferma l'esperimento prima dell'addestramento. Resta il riferimento C con PVS.

Per il ricalcolo offline dalla radice di `esperimenti/auto-06` si usano Node 24 e chess.js del progetto. Il secondo controllo richiede solo i moduli standard Node.

```powershell
node ricerca/auto06/avvia.mjs verifica
node ricerca/runs/AUTO-06/riscontro.mjs
```

## AUTO-05 · Sei cicli con memoria cumulativa

[Rapporto](runs/AUTO-05/RAPPORTO.md) · [Piano](runs/AUTO-05/PIANO.md) · [Genealogia](runs/AUTO-05/genealogia.json) · [48 proposte](runs/AUTO-05/DETTAGLIO.md) · [Finale in PGN](runs/AUTO-05/finale/partite.pgn.gz) · [Comandi e ripristino](runs/AUTO-05/comandi.md) · [Codice](auto05)

Sul ramo `esperimenti/auto-05` Andrea ha accettato un aggiornamento per percorso. D51 ha ottenuto 49/100 contro C e 61,5/100 contro R24. È soddisfatto il criterio separato per il vantaggio su R in questa prova. D non raggiunge le soglie per la candidatura. Si conserva C con PVS e `--weights ricerca/runs/P03-01/C.pesi`.

Per ricalcolare i risultati dalla radice con Node 24 e chess.js del progetto eseguire i comandi seguenti. Il secondo controlla i registri e i pesi con i soli moduli standard Node.

```powershell
node ricerca/auto05/avvia.mjs verifica
node ricerca/runs/AUTO-05/riscontro.mjs
```

## AUTO-04 · Due generazioni autonome a quota fissa

[Rapporto](runs/AUTO-04/RAPPORTO.md) · [Piano](runs/AUTO-04/PIANO.md) · [Genealogia](runs/AUTO-04/genealogia.json) · [Finale in PGN](runs/AUTO-04/finale/partite.pgn.gz) · [Comandi e ripristino](runs/AUTO-04/comandi.md) · [Codice](auto04)

Il ciclo di `esperimenti/auto-04` si ferma dopo 768 partite. G2 ottiene 43,5/96 contro C e 44,5/96 contro G1. La media contro le proposte casuali selezionate nelle due generazioni è 47,14%. Nessuna promozione. Si conserva C con PVS e `--weights ricerca/runs/P03-01/C.pesi`. La politica A di AUTO-03 rimane archiviata separatamente.

Per ricalcolare la consegna da registri e pesi, dalla radice con Node 24 e chess.js del progetto eseguire

```powershell
node ricerca/auto04/avvia.mjs verifica
node ricerca/runs/AUTO-04/riscontro.mjs
```

## AUTO-03 · Come distribuire i nodi fra i turni

[Rapporto](runs/AUTO-03/RAPPORTO.md) · [Piano](runs/AUTO-03/PIANO.md) · [Partite PGN](runs/AUTO-03/partite/partite.pgn.gz) · [Comandi e ripristino](runs/AUTO-03/comandi.md) · [Codice](auto03)

Il ramo `esperimenti/auto-03` conserva A come candidato da confermare. Andrea ha ottenuto 53,5/96 contro C e 49/96 contro la regola di stabilità H. Entrambi gli intervalli al 95% includono il pareggio. Rimane in uso C con PVS e `--weights ricerca/runs/P03-01/C.pesi`. La politica sperimentale richiede il banco che conserva i saldi individuali.

Per ricalcolare la campagna e controllare i registri senza eseguire i motori, dalla radice con Node 24 e chess.js del progetto eseguire

```powershell
node ricerca/auto03/avvia.mjs verifica
node ricerca/runs/AUTO-03/riscontro.mjs
```


## AUTO-02 · Quale variante approfondire

[Rapporto](runs/AUTO-02/RAPPORTO.md) · [Piano](runs/AUTO-02/PIANO.md) · [Comandi e ripristino](runs/AUTO-02/comandi.md) · [Codice](auto02)

La campagna sul ramo `esperimenti/auto-02` si è conclusa al controllo preliminare. Sulle 2.960 decisioni di apprendimento la scelta a posteriori guadagna 0,270 scelte nette ogni 100 rispetto alla migliore priorità fissa. La soglia era 1. Resta in uso C con `--weights ricerca/runs/P03-01/C.pesi` e PVS. Nessun modello addestrato sui dati della campagna e nessuna partita della verifica finale avviata.

Per ricalcolare il risultato dalla radice con Node 24 e chess.js del progetto bastano gli archivi del ramo.

```powershell
node ricerca/auto02/avvia.mjs verifica
node ricerca/runs/AUTO-02/riscontro.mjs
```


## AUTO-01 · Due generazioni di autoapprendimento

[Rapporto](runs/AUTO-01/RAPPORTO.md) · [Piano](runs/AUTO-01/PIANO.md) · [Comandi e ripresa](runs/AUTO-01/comandi.md) · [Laboratorio](auto01) · [Modelli e impronte](runs/AUTO-01/modelli.json)

La campagna sul ramo `esperimenti/auto-01` è conclusa. G2 ha superato il 50% contro G1 ed è rimasta sotto il 50% contro C. G0 rimane disponibile. Per verificarla dalla radice dopo aver ripristinato chess.js con il lock del progetto, servono Node 24 e i file del ramo. Non occorrono motori, Python o GPU.

```powershell
node ricerca/auto01/avvia.mjs verifica
node ricerca/runs/AUTO-01/riscontro.mjs
```

Il comando unico `node ricerca/auto01/avvia.mjs` effettua la campagna o la riprende dalla semimossa salvata. Sulla consegna conclusa mostra il verdetto. I modelli per il gioco sono autonomi da PyTorch. Dopo la compilazione, `ricerca\build\motore.exe --weights ricerca/runs/P03-01/C.pesi` ripristina C senza rete. L'opzione aggiuntiva `--net ricerca/runs/AUTO-01/G2/rete.bin` abilita G2 solo per quel processo. Si può indicare allo stesso modo la rete di G1 o R. Senza argomenti si torna ai pesi base. Nessun aggiornamento automatico delle installazioni personali.

## Uso del motore

[Stato](STATO.md) · [Rapporto architetturale R01](runs/20261224T104958708Z-R01/RAPPORTO.md) · [Risultati](runs/20261224T104958708Z-R01/finale/derivati/risultati.md) · [Quiescenza](runs/20261224T104958708Z-R01/finale/derivati/profilo.md)

Per giocare su Windows x64 basta `ricerca/build/motore.exe`. Il programma legge e scrive righe UCI. Operano un solo thread di calcolo e una tabella delle trasposizioni (TT) da 120 MiB. AlphaBeta è la modalità iniziale, PVS il riferimento e SogliaConferma senza riuso il controllo sperimentale.

## P03-01-SEL · Selezione indipendente dei pesi di Andrea

[Rapporto](runs/P03-01-SEL/RAPPORTO.md) · [Piano](runs/P03-01-SEL/PIANO.md) · [Aperture](runs/P03-01-SEL/APERTURE.md) · [Costo](runs/P03-01-SEL/COSTO.md) · [Comandi e ripresa](runs/P03-01-SEL/comandi.md)

Il ramo `esperimenti/p03-01-sel` conserva la stabile e il candidato del pilota con le rispettive impronte. Dalla radice con Node 24.19.0 e chess.js 1.4.0, `node ricerca/sel/avvia.mjs` avvia o riprende la sessione preparata al commit di congelamento. A consegna avvenuta legge il rapporto senza avviare altre ricerche.

Per ricalcolare il primo attraversamento partendo dai PGN e poi controllare tutto l’archivio senza eseguibili, usare

```powershell
node ricerca/sel/avvia.mjs pgn
node ricerca/sel/avvia.mjs verifica
```

Dopo la misura isolata del costo, la selezione usa otto flussi indipendenti a 262.144 nodi per mossa. Il banco prende le coppie in ordine di calendario e blocca nuove assegnazioni alla prima soglia sul prefisso completo. Ogni flusso termina la propria coppia. Le partite eccedenti restano archiviate e separate dalla decisione.

Per riprodurre lo storico P03-01 usare il [checkout del pilota](https://github.com/mosca200/chess-engine/tree/591137377cafbe327f837578e6be278737a27a27). Il relativo manifesto include il mandato precedente.

## P03-01 · Autoapprendimento a nodi fissi

[Rapporto](runs/P03-01/RAPPORTO.md) · [Piano](runs/P03-01/PIANO.md) · [Metodo](runs/P03-01/APPRENDIMENTO.md) · [Comandi e verifica](runs/P03-01/comandi.md)

Il ramo `esperimenti/p03-01` contiene una singola generazione. Dalla radice del progetto, per avviare o riprendere la sessione preparata, eseguire

```powershell
node ricerca/pilota/avvia.mjs
```

Con la sessione completa il comando visualizza il rapporto senza giocare. Per verificare l’archivio in un clone con chess.js 1.4.0, usare `node ricerca/pilota/avvia.mjs verifica`. Questa modalità non richiede binari. I registri contengono la storia UCI completa, compresa l’apertura. Le prove e il ricalcolo offline sono documentati in [offline.log](runs/P03-01/offline.log).

Il pilota usa otto partite simultanee a 262.144 nodi per mossa. Le prime 480 partite tra copie della stabile alimentano l’addestratore. Dopo il congelamento dei pesi, 120 partite separate misurano la perdita di validazione. Le 400 della sfida mettono a confronto il candidato e la stabile su 200 aperture a colori scambiati. Il banco si ferma dopo questa generazione.

Nel solo eseguibile sperimentale, il comando PowerShell `& .\ricerca\build\motore.exe --weights .\ricerca\runs\P03-01\C.pesi` carica i coefficienti appresi una volta all’avvio. Senza argomenti restano attivi quelli di base. La modalità separata `--features` legge FEN da standard input per verificare i punteggi usati nell’apprendimento. I profili di gioco e la stabile rimangono invariati.

## Compilare e verificare

Da PowerShell nella radice di un clone con cronologia Git, con Node.js 24. Per il primo ripristino di chess.js e il download degli strumenti serve una connessione. I percorsi possono contenere spazi.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Ripristino delle dipendenze fallito' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
```

[toolchain.ps1](toolchain.ps1) scarica gli archivi mancanti con curl e controlla lo SHA-256 prima di estrarli con tar sotto `ricerca/.tools`. [compila.ps1](compila.ps1) riconfigura CMake con `--fresh`, rigenera con `--clean-first` e Ninja in serie, C++20 Release `-O3 -DNDEBUG`, runtime C++ statico. Per usare una toolchain già preparata in un altro clone, passare la stessa directory `-Strumenti` ai due script PowerShell. Il banco richiede la toolchain locale in `.tools` per ricontrollare la build al congelamento e in acquisizione.

Il [registro di build](build-tools/provenienza.mjs) in `ricerca/build/provenienza.json` lega i sorgenti e i test, anche annidati, a file della toolchain, comandi generati, configurazione ed eseguibili. Se i byte cambiano, `verifica.ps1` rifiuta la build prima del primo test. Ricompilare anche se i timestamp sono gli stessi.

La suite esegue in serie regole, confronto indipendente con chess.js, minimax, interruzioni, protocollo, PGN e [test dei moduli](tests/modules). Anche con `NDEBUG` i controlli restano attivi. Al primo errore l'uscita è diversa da zero. Ogni esecuzione crea una nuova cartella in `ricerca/runs`, con ID UTC o `-Id` esplicito, copia del registro, `verifica.json`, misure e log. Il banco associa un ID preciso alla prova.

### P04-05 · Andrea contro Stockfish 19 a forza limitata

Il [rapporto](runs/P04-05/RAPPORTO.md) presenta l’unica serie da 96 coppie a 2 s + 20 ms per mossa. Andrea ottiene **55/192 (28,646%)** contro Stockfish 19 con `UCI_Elo=1800`. L’intervallo al 95% dal 21,875% al 35,417% indica un vantaggio di Stockfish a questa impostazione. Il campione è esplorativo e non stima l’Elo assoluto.

[Calendario](runs/P04-05/aperture.pgn) · [174 codici ECO esclusi](runs/P04-05/esclusioni.json) · [Punteggi per colore e famiglia](runs/P04-05/risultati.md) · [Partite](runs/P04-05/partite.pgn) · [Controlli sui grezzi](runs/P04-05/riscontro.log)

Per [riprodurre i risultati](runs/P04-05/offline.log) dal ramo `esperimenti/p04-05` usare Node.js 24.19.0 con chess.js 1.4.0 già installato in `laboratorio/tattica`. Dalla radice del repository eseguire i comandi seguenti. Funzionano senza motori, NNUE o collegamento di rete.

```powershell
node --test ricerca/esterno/aperture.test.mjs ricerca/esterno/eco.test.mjs ricerca/esterno/statistiche.test.mjs
node ricerca/esterno/aperture.mjs verifica
node ricerca/esterno/rapporto.mjs verifica
node --test ricerca/esterno/uci.test.mjs
node ricerca/esterno/diagnosi.mjs
```

La verifica rilegge l’archivio e confronta i 10.000 campioni. L’ultimo comando verifica le difese contro i matti brevi descritti nel rapporto. Il [piano](runs/P04-05/piano.json) e la [procedura di acquisizione](runs/P04-05/comandi.md) documentano una serie già conclusa.

### P04-04 · Replica indipendente del bonus per i pedoni passati

Il [rapporto della replica](runs/P04-04/RAPPORTO.md) descrive l’unica serie di 288 coppie su nove famiglie nuove. Il [calendario](runs/P04-04/aperture.json) distingue i prefissi di catalogo dalle continuazioni aggiunte. Il [piano](runs/P04-04/piano.json) fissa l’ordine delle famiglie e l’unico criterio di decisione. Sono disponibili [tabelle per colore e famiglia](runs/P04-04/risultati.md) e [10.000 campioni bootstrap](runs/P04-04/bootstrap.csv).

Per ripetere la verifica sul ramo `esperimenti/p04-04`, dalla radice con Node.js 24.19.0, chess.js 1.4.0 già installato e terminazioni di riga originali, usare i seguenti comandi in lettura. Non servono rete, toolchain, arbitro o motori.

```powershell
node --test ricerca/conferma/replica/aperture.test.mjs ricerca/conferma/replica/statistiche.test.mjs
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/replica/aperture.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/replica/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Il [ricalcolo offline](runs/P04-04/offline.log) ricostruisce le aperture, verifica la [separazione](runs/P04-04/separazione.json) e confronta PGN, eventi, log UCI e orologi. Il calcolo statistico considera solo le partite della replica. Serie conclusa, integrazione riservata all’orchestratore.

### P04-03 · Conferma del bonus per i pedoni passati

Il [rapporto](runs/P04-03/RAPPORTO.md) documenta la serie fissa da 288 coppie. Il [calendario](runs/P04-03/aperture.json) distingue i prefissi di catalogo dalle continuazioni aggiunte. Il [piano](runs/P04-03/piano.json) fissa l’unico criterio di conferma. Le [tabelle per colore e famiglia](runs/P04-03/risultati.md) e i [campioni bootstrap](runs/P04-03/bootstrap.csv) consentono il riscontro dei risultati.

Per ripetere la verifica sul ramo `esperimenti/p04-03`, dalla radice con Node.js 24.19.0, chess.js 1.4.0 già installato e terminazioni di riga originali, usare i seguenti comandi in lettura. Non servono rete, toolchain, arbitro o motori.

```powershell
node --test ricerca/conferma/aperture.test.mjs ricerca/conferma/statistiche.test.mjs
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/aperture.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Il [ricalcolo offline](runs/P04-03/offline.log) ricostruisce le aperture, controlla la [separazione](runs/P04-03/separazione.json), riproduce le mosse registrate, confronta log UCI e orologi e verifica il bootstrap delle 12 famiglie. La serie è conclusa. L’integrazione resta all’orchestratore.

### P04-02 · Selezione del bonus per i pedoni passati

Il [rapporto della selezione](runs/P04-02/RAPPORTO.md) documenta l’unica serie, con le [320 aperture preregistrate](runs/P04-02/aperture.json) e il [piano](runs/P04-02/piano.json). Il [grafico](runs/P04-02/llr.svg) e il [CSV per coppia](runs/P04-02/andamento.csv) mostrano il primo superamento della soglia positiva alla 89ª coppia. La decisione sull’integrazione spetta all’orchestratore.

Per controllare la consegna dalla radice del ramo `esperimenti/p04-02`, con Node.js 24.19.0, chess.js 1.4.0 già installato e terminazioni di riga originali, eseguire i tre comandi in lettura. Non servono rete, toolchain, arbitro o motori.

```powershell
node --test ricerca/selezione/sprt.test.mjs ricerca/selezione/test.mjs
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/selezione/aperture.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/selezione/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Il [ricalcolo offline](runs/P04-02/offline.log) rigenera in memoria il libro dalle fonti archiviate, rigioca le mosse dei [PGN](runs/P04-02/partite.pgn) e confronta eventi, orologi, log UCI e risultati. Controlla il LLR senza arrotondamenti dopo ogni coppia e verifica i file ricalcolati contro le [20 impronte](runs/P04-02/SHA256SUMS). La serie è chiusa.

### P02-06 · Bonus per i pedoni passati

Il [rapporto](runs/P02-06/RAPPORTO.md) presenta l’unica modifica al [valutatore](src/engine/evaluation.cpp), il [costo e le 11 radici note](runs/P02-06/diagnosi.md) e il [pilota da 64 coppie](runs/P02-06/pilota.md). Un pedone passato ottiene 0, 0, 5, 15, 30 o 60 cp dalle traverse relative 2–7. Conta solo il pedone più avanzato del colore sulla colonna. Un avversario lo blocca solo se è un pedone strettamente davanti sulla stessa colonna o su una adiacente. La [prova differenziale](tests/modules/evaluation.cpp) fa parte della suite Release.

Per verificare le evidenze dalla radice, con Node.js 24.19.0, chess.js 1.4.0 già installato e terminazioni di riga originali, usare i seguenti comandi. Funzionano senza rete, toolchain, motori o arbitro.

```powershell
node --test ricerca/passati/test.mjs
if ($LASTEXITCODE) { throw 'Test P02-06 falliti' }
node ricerca/passati/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Ricalcolo P02-06 fallito' }
```

[Il ricalcolo](passati/rapporto.mjs) ricostruisce il calendario e le richieste UCI, verifica le [aperture riservate allo sviluppo](runs/P02-06/aperture.pgn) e rigioca le [128 partite](runs/P02-06/partite.pgn). Confronta PGN, eventi e traccia dei processi, ricalcola punti, costi e intervalli, verifica [gli hash](runs/P02-06/SHA256SUMS) e confronta i risultati byte per byte. I tempi registrati si riferiscono alla singola acquisizione. I comandi per acquisire sono documentati nel rapporto e rifiutano di sovrascrivere i dati.

### P02-02 · Qualità delle mosse a tempo uguale

Il [rapporto](runs/20261229T164709580Z-P02-02/RAPPORTO.md) confronta SogliaConferma e PVS in 200 mediogiochi e 200 tattiche. La [tabella](runs/20261229T164709580Z-P02-02/risultati.md) separa il saldo a 50 ms, i controlli a 200 ms e a visite fisse, le perdite comuni e l’accordo con Lichess. Gli [esempi](runs/20261229T164709580Z-P02-02/esempi.md) riportano il comando UCI con la storia disponibile e i valori dei figli dalla prospettiva del giocatore alla radice.

Per verificare la consegna in un clone con Node.js 24.19.0 e chess.js 1.4.0 già installato come sopra, dalla radice eseguire i tre comandi seguenti. Funzionano senza rete, compilatore o eseguibile. Conservare i file del repository con le terminazioni originali.

```powershell
node --test ricerca/qualita/test.mjs
if ($LASTEXITCODE) { throw 'Test P02-02 falliti' }
node ricerca/qualita/estrai.mjs
if ($LASTEXITCODE) { throw 'Campione P02-02 discordante' }
node ricerca/qualita/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Risultati P02-02 discordanti' }
```

[estrai.mjs](qualita/estrai.mjs) senza argomenti ripercorre le aperture usando il registro di preparazione, applica le esclusioni sullo storico e sul prefisso locale e controlla campione, scarti, calendario e hash. [rapporto.mjs](qualita/rapporto.mjs) ricostruisce richieste, risposte, giudizi e ricampionamenti. Verifica byte per byte CSV, JSON, tabelle, esempi e [SHA256SUMS](runs/20261229T164709580Z-P02-02/SHA256SUMS). I log e il testo di commento sono tracciati da Git. I comandi di acquisizione nel rapporto documentano l’unica esecuzione e rifiutano di sovrascriverne i dati.

### P01-03 · Controlli di legalità

In [Board::legal()](src/position/legal.cpp) si calcola lo scacco una volta. Fuori scacco il generatore marca i pezzi che sono l'unico ostacolo fra il re e una torre, un alfiere o una donna avversari lungo una direzione di attacco. Per una mossa ordinaria di un pezzo diverso dal re la destinazione rimane occupata. Solo la partenza può aprire la linea. Restano i controlli completi per pezzi marcati, evasioni, re, arrocco ed en passant. Il [rapporto](runs/20261229T162304625Z-P01-03/RAPPORTO.md) contiene la dimostrazione e le misure sui due metodi.

Il [test mirato](tests/legalita.mjs) richiede due build Release separate. Dalla radice del ramo, con dipendenze installate e un clone affiancato `old` compilato al commit `4af6f52`, eseguire il comando seguente. Il test controlla l'impronta di `regole.exe` del riferimento e usa chess.js 1.4.0 per gli insiemi e le catture.

```powershell
node .\ricerca\tests\legalita.mjs ..\old\ricerca\build\regole.exe
if ($LASTEXITCODE) { throw 'Prove di legalità P01-03 fallite' }
```

Le 7 FEN e le 7 posizioni riflesse a colori invertiti sono confrontate separatamente con l'ordine originale del riferimento. La [suite standard](runs/P01-03-suite/verifica.json) mantiene le verifiche di P01-02. Per rileggere i tempi del [piano P01-03](banco/piani/p01-03.json) senza compilare usare il primo comando di verifica del [banco](#banco-di-ricerca).

### P01-02 · Ordine delle mosse legali

Nel gruppo `generatore`, dopo le 1.024 FEN controllate con chess.js 1.4.0, la [verifica differenziale](tests/sequenza/verifica.mjs) esamina le liste originali di `Board::legal()`, comprese catture e promozioni. Confronta gli stati prima e dopo generazioni ripetute e dopo ogni `make` e `undo`. Le liste per gli insiemi sono ordinate su copie. Il [rapporto](runs/20261229T155812764Z-P01-02/RAPPORTO.md) descrive i 576 prefissi con storia, i 22 casi mirati, le prove negative e la procedura di rigenerazione da una copia separata di `d1fe94f`.

Dopo la compilazione, per eseguire il solo confronto dalla radice con Node 24.19.0 e le dipendenze del lockfile, usare il comando seguente.

```powershell
node .\ricerca\tests\sequenza\verifica.mjs .\ricerca\build\regole.exe
if ($LASTEXITCODE) { throw 'Sequenze legali diverse' }
```

Gli [attesi congelati](tests/sequenza/attesi.jsonl.gz) sono input della build. L'assenza del file o una variazione della sua impronta blocca la verifica. La suite non li rigenera. Per riprodurre uno scarto, passare a `regole.exe --sequenza` una riga con FEN iniziale, tabulazione e prefisso UCI separato da spazi (anche vuoto). L'asterisco dopo una mossa indica una cattura. Il [log di esempio](runs/P01-02-suite/generatore.log) mostra la sequenza e il primo valore diverso. Le righe `Respinto` dei cinque difetti intenzionali sono previste nel test riuscito.

## Mappa del motore

| Responsabilità | File e confine |
|---|---|
| Scacchiera | [Board](src/board.hpp), [transizioni e annullamento](src/board.cpp), [notazione, legalità, storia e risultati](src/position) |
| Valutazione e ordine | [Pesi](src/engine/evaluation.hpp), [punteggio](src/engine/evaluation.cpp), [priorità, ordine stabile e riserva](src/engine/order.hpp) |
| Memoria | [Table](src/engine/table.hpp) separa suggerimento e valore riutilizzabile. [Refutation](src/defense.hpp) resta locale al padre |
| Approfondimento | [Search](src/search.cpp) pubblica un solo risultato per iterazione completa. [Budget](src/engine/budget.hpp) gestisce nodi, scadenza, stop e sicurezza |
| Politica | [Configurazione per livello](src/engine/policy.hpp), [selettore](src/selection.hpp), [stato e applicazione](src/engine/decision.cpp) |
| Verifica | [Domanda, risposta, ispezione](src/engine/verification.hpp) e [ricerca locale](src/engine/local.cpp) condivisa, inclusi PVS e quiescenza |
| Diagnostica | [Profilo](src/engine/profile.hpp) e [misure per componente](src/engine/meter.hpp), attivati su richiesta |
| Trasporto | [Ingresso](src/uci.cpp), [catalogo, parser, sessione e osservatori UCI](src/uci). Solo lo strato UCI pubblica righe sulle pipe |

Per cambiare la scelta della domanda intervenire nel selettore e nella configurazione. Il vettore delle candidate mantiene la precedenza per le parità. `Inquiry` cattura mossa, indice, finestra, profondità, intervallo, U3, limite, scadenza e visite già spese. `Local::verify` restituisce la risposta (`Answer`) con valore e verso del limite, costo e causa di arresto. Se la domanda è interrotta mancano valore e limite e `Decision::apply` lascia intatti gli intervalli. Le viste dell'osservatore valgono per la sola chiamata. Il [test sul prefisso](tests/modules/decision.cpp) confronta una copia della TT al punto di scelta con la TT della seconda esecuzione.

## Banco di ricerca

[banco/prova.mjs](banco/prova.mjs) è l'ingresso comune per confronto fra eseguibili, tempi, profilo, orologi e partite. Il [piano R01](banco/piani/r01.json) referenzia un [campione autonomo](banco/campioni/sviluppo.jsonl). Ogni riga del campione ha `id`, `fen` e, se serve, `group`. Per le nuove acquisizioni usare la [versione 3](banco/piani/r01-rev2.json). Scegliere cataloghi UCI, attese per `go mate 1`, profondità, metodi, posizioni, regole di confronto, semi e fasi prima del congelamento. I casi speciali possono includere un comando `position ... moves ...` con storia.

Per verificare le raccolte pubblicate eseguire dalla radice i comandi seguenti. Servono Node e le dipendenze del lockfile. La lettura non richiede build o eseguibili UCI.

```powershell
node .\ricerca\banco\prova.mjs verifica 20261229T162304625Z-P01-03/confronto
if ($LASTEXITCODE) { throw 'Confronto P01-03' }
node .\ricerca\banco\prova.mjs verifica 20261229T153056529Z-P01-01/confronto
if ($LASTEXITCODE) { throw 'Confronto P01-01' }
node .\ricerca\banco\prova.mjs verifica 20261229T142904084Z-R01-REV2/confronto
if ($LASTEXITCODE) { throw 'Confronto REV2' }
node .\ricerca\banco\prova.mjs verifica 20261229T140529307Z-R01-REV1/confronto
if ($LASTEXITCODE) { throw 'Confronto REV1' }
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/parita
if ($LASTEXITCODE) { throw 'Parità R01' }
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/finale
if ($LASTEXITCODE) { throw 'Finale R01' }
node .\ricerca\banco\test\continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
if ($LASTEXITCODE) { throw 'Continuità R01' }
```

Per ripetere il confronto minimo REV2 scegliere ID inediti. Servono la build Release di REV1 e una copia separata di R01. Il [rapporto](runs/20261229T142904084Z-R01-REV2/RAPPORTO.md) indica come ottenere e verificare i due file. Non avviare altre prove durante la raccolta.

```powershell
$suite = 'mia-suite'
$id = 'mia-prova'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id $suite
if ($LASTEXITCODE) { throw 'Suite fallita' }
$old = '.\ricerca\.tools\rev1\r01.exe'
node .\ricerca\banco\prova.mjs congela $id .\ricerca\banco\piani\r01-rev2.json verifica $suite $old
if ($LASTEXITCODE) { throw 'Congelamento fallito' }
node .\ricerca\banco\prova.mjs esegui $id
if ($LASTEXITCODE) { throw 'Acquisizione fallita' }
node .\ricerca\banco\prova.mjs rapporto $id
if ($LASTEXITCODE) { throw 'Ricostruzione fallita' }
node .\ricerca\banco\prova.mjs verifica $id
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

- [Congelamento](banco/manifesto.mjs) con SHA-256 dei file necessari e degli eseguibili distinti, commit, modifiche locali, ambiente, suite, [piano e calendario](banco/piano.mjs). L'ultimo argomento facoltativo di `congela` è il nuovo binario, altrimenti `ricerca/build/motore.exe`. Deve coincidere con quello della suite. La fase `parita` richiede il binario intermedio con il comportamento storico di `go mate 1`. La fase `finale` prevede il rifiuto esplicito nel nuovo motore.
- [Acquisizione](banco/raccolta.mjs) in serie con [sessioni UCI](banco/sessione.mjs), timeout e barriere `isready`. La fase dei tempi riusa i due processi preriscaldati. La configurazione e le scritture si svolgono fuori da `go` → `bestmove`. Una divergenza ferma la raccolta e conserva il contesto in `prima-divergenza.json`. I [dati grezzi](banco/grezzi.mjs) in `grezzi/*.jsonl.gz` sono membri gzip concatenati, con indice e impronte separati.
- [Controllo](banco/confronto.mjs) delle righe, dei livelli, dei contatori e della legalità. [Orologi](banco/orologi.mjs) e [arbitro](banco/partite.mjs) usano lo stesso trasporto. Le partite mantengono la storia completa e il PGN viene riletto.
- [Ricostruzione](banco/resoconto.mjs) a flusso con [analisi appaiata](banco/statistiche.mjs) e [profilo](banco/profilo.mjs). `rapporto` crea `derivati` se manca. Su prodotti già presenti, sia `rapporto` sia `verifica` esigono identità byte per byte dopo il ricalcolo in memoria. `verifica` richiede tutti i prodotti e i sigilli. Gli ID sono sempre espliciti.

### P01-01 · Verificare il costo dell'ordinamento

Il [piano P01-01](banco/piani/p01-01.json) confronta il riferimento `a2f1619` con la modifica a [order](src/engine/order.hpp). Nel candidato un inserimento stabile usa 64 punteggi locali per le liste brevi. Per liste più lunghe, un vettore temporaneo conserva tutte le mosse con le rispettive priorità e viene ordinato con `std::stable_sort`. Il [test Release](tests/modules/order.cpp) confronta la sequenza completa con il comparatore originale. Dopo la compilazione si può eseguire separatamente con `.\ricerca\build\modulo_order.exe` o nella suite standard.

Il [rapporto](runs/20261229T153056529Z-P01-01/RAPPORTO.md) riporta i due SHA-256, le prove prima e dopo, le 5.120 misure sui quattro giri e il [controllo dal CSV](runs/20261229T153056529Z-P01-01/statistiche.log). Il banco ricalcola i derivati dai grezzi. Il mandato aggiunge al margine automatico zero due condizioni sui valori non arrotondati per ciascun metodo, Δ ≤ −3% e limite superiore dell'IC 95% < 0%. PVS (−22,97%) e SogliaConferma (−22,45%) le soddisfano entrambe sul campione di sviluppo. La misura riguarda l'intera ricerca.

### R01-REV3 · Verificare la ripartenza e i dati riletti

La [ripartenza](banco/orologi.mjs) dopo `go mate 1` usa AlphaBeta da `startpos` con TT fredda. Al primo livello sono necessarie 21 visite. Al secondo si contano 22 visite ordinarie cumulative e almeno 59 valutazioni in quiescenza. Un'uscita TT risolutiva salta la valutazione. Il banco verifica questi vincoli anche dopo lo stop storico. Il totale dei nodi può variare con l'ordine delle mosse.

Nelle [partite](banco/partite.mjs) una dichiarazione terminale inattesa interrompe la sessione prima della richiesta successiva. Lo stesso controllo vale per orologi e prova mate. L'arbitro ha già controllato la posizione corrente. Un eventuale avviso di patta deve indicare la mossa effettiva e produrre la terza occorrenza oppure raggiungere 100 semimosse. La verifica consulta la FEN successiva e lo storico senza registrare la mossa due volte. In analisi una patta reclamabile permette ancora la ricerca.

Il rigioco PGN riguarda il formato generato dal banco da `startpos`. Si verificano prima le otto intestazioni univoche, poi la FEN iniziale, la storia e l'esito. I commenti nel testo delle mosse non forniscono tag. Una diversa origine `SetUp` o `FEN` è incompatibile con queste partite.

Il [lettore JSON](banco/json.mjs) esige nomi univoci per ciascun oggetto nel piano, nel campione, nel manifesto, nell'indice e nei singoli record dei grezzi. Vale anche per nomi con escape. In caso di errore sui grezzi controllare fase e numero di riga indicati nella diagnostica. I dati compressi continuano a essere riletti a flusso.

Per le regressioni servono solo Node 24, le dipendenze del lockfile e le quattro raccolte pubblicate. I test ricomprimono e risigillano copie temporanee. Il [rapporto REV3](runs/20261229T150505303Z-R01-REV3/RAPPORTO.md) include la riproduzione dei fallimenti sulla base, i nove controlli di REV2 e gli esiti completi.

```powershell
node --test --test-reporter=spec ricerca/banco/test/rilettura-rev3.mjs
if ($LASTEXITCODE) { throw 'Ripartenze o documenti JSON' }
node --test --test-reporter=spec ricerca/banco/test/arbitro-rev3.mjs
if ($LASTEXITCODE) { throw 'Diagnostiche UCI o PGN' }
```

### R01-REV2 · Verificare annunci, risposte e partite

Il [piano minimo v3](banco/piani/r01-rev2.json) fissa `"catalogs": { "old": "modern", "new": "modern" }`. Ogni ruolo deve comparire una volta. Il piano e il manifesto rifiutano anche chiavi JSON duplicate. I [cataloghi](banco/cataloghi.mjs) stabiliscono le righe UCI complete e ordinate. `legacy` comprende `SearchMode`, `TraceQuestions` e `ReuseDefense`. `modern` aggiunge `ProfileSearch`. Si possono confrontare due cataloghi uguali o passare da `legacy` a `modern`. Per `profile` il candidato deve essere moderno.

Il congelamento associa il catalogo di ciascun ruolo allo SHA-256 del binario e controlla le identità note. Ogni nuova sessione deve annunciare il catalogo previsto prima del primo `go`. La rilettura verifica gli stessi dati nell’indice, anche per `mate`. `warmup` usa le sessioni di `time`. Non si apre `old` per `profile`.

I piani v1 e v2 restano leggibili. Per i quattro binari delle tre raccolte storiche il catalogo deriva dallo SHA-256. Se un vecchio manifesto contiene un binario sconosciuto, il primo annuncio disponibile per quel ruolo vincola le altre sessioni. In quel caso non è sempre rilevabile la rimozione uniforme di `ProfileSearch`. Gli indici precedenti alla v3 non registravano gli annunci di `mate`. Per ripetere le acquisizioni originali con i vecchi schemi usare la revisione indicata nel rispettivo manifesto.

- L’[arbitro](banco/partite.mjs) e l’[analisi UCI](banco/piano.mjs) condividono la [chiave di ripetizione](banco/ripetizioni.mjs). Contano disposizione, turno, diritti d’arrocco ed en passant solo se esiste una presa legale. La posizione iniziale e ciascuna semimossa effettiva, apertura compresa, contano una volta. Le simulazioni non modificano il conteggio. L’arbitro reclama alla terza occorrenza raggiunta, l’analisi prosegue fino alla quinta. Rilettura dei grezzi e rigioco PGN controllano il primo arresto, la causa e il risultato.
- La [verifica di mate](banco/orologi.mjs) distingue lo stop storico dal rifiuto con `info string errore parametro go non supportato mate` e `bestmove 0000`. Da `startpos` deve seguire un normale recupero AlphaBeta a d2, con due livelli esatti in centipedoni, totale coerente e mossa legale.
- In una radice già terminale [il confronto](banco/confronto.mjs) esige zero per `qnodes`, `tthits`, `probes`, `researches`, `evaluations`, `decisions`, `open`, `questions` e `interrupted`. Restano i vincoli sulla causa, sulla TT, sulle visite e sulla riserva descritti sotto. Tempo e picco di memoria possono variare.

I seguenti controlli usano copie in memoria o temporanee. Il [test degli indici](banco/test/indici.mjs) ricalcola il sigillo di ogni copia alterata e verifica il motivo del rifiuto.

```powershell
node --test --test-reporter=spec .\ricerca\banco\test\partite.mjs .\ricerca\banco\test\annunci.mjs
if ($LASTEXITCODE) { throw 'Partite o annunci' }
node .\ricerca\banco\test\negativi.mjs
if ($LASTEXITCODE) { throw 'Mate o contatori' }
node .\ricerca\banco\test\indici.mjs 20261229T142904084Z-R01-REV2/confronto
if ($LASTEXITCODE) { throw 'Indici alterati' }
```

### R01-REV1 · Orologi, terminali e due eseguibili recenti

Il [piano minimo](banco/piani/r01-rev1.json) usa `version: 2`. Se una fase contiene `mate`, il campo `mate.expect` deve avere esattamente due chiavi, `old` e `new`. Ciascuna ammette `timeout` per un motore che richiede lo stop esterno o `refused` per il rifiuto immediato con diagnostica e un solo `bestmove 0000`. In entrambi i casi si verifica la ripartenza a d2. In v1 il riferimento storico richiede lo stop e il candidato segue `mate.expect[fase]`. I piani pubblicati conservano lo schema originale.

Nei confronti deterministici il [banco](banco/confronto.mjs) ricava il termine dalla [posizione e dalla storia](banco/piano.mjs), con chiave normalizzata anche per la presa en passant. Per le radici terminali richiede la causa corretta, zero livelli, una visita (zero con `go nodes 0`) e una riserva legale quando disponibile. Le patte reclamabili non esentano dai controlli ordinari. Una radice ordinaria deve completare la profondità o consumare le visite richieste. Inserire le posizioni terminali in `edges` e riservare la fase di profilo a radici con livelli effettivamente completati.

Dopo il ripristino delle dipendenze si può [rileggere la prova pubblicata](runs/20261229T140529307Z-R01-REV1/confronto/derivati/risultati.md) senza motori. Per ripeterla da zero, inclusi riferimento separato, build Release e controlli prima e dopo, seguire il [registro dei comandi](runs/20261229T140529307Z-R01-REV1/RAPPORTO.md).

```powershell
node .\ricerca\banco\prova.mjs verifica 20261229T140529307Z-R01-REV1/confronto
if ($LASTEXITCODE) { throw 'Confronto R01-REV1 non riproducibile' }
node --test --test-reporter=spec .\ricerca\banco\test\annunci.mjs
if ($LASTEXITCODE) { throw 'Annunci o attese errati' }
```

Dopo la build corrente, eseguire le due regressioni sul processo reale.

```powershell
node .\ricerca\banco\test\orologi-uci.mjs .\ricerca\build\motore.exe
if ($LASTEXITCODE) { throw 'Orologi o ripartenze errati' }
node .\ricerca\banco\test\terminali.mjs .\ricerca\build\motore.exe
if ($LASTEXITCODE) { throw 'Controllo dei terminali fallito' }
```

## Posizione e arbitro

- [Il generatore](src/position/legal.cpp) produce mosse pseudo-legali e verifica la sicurezza del re sulla scacchiera modificata. `make` e `undo` salvano e ripristinano l'intero stato. `play` convalida la mossa e rifiuta continuazioni da posizioni concluse. Perft percorre le mosse legalmente eseguibili sulla scacchiera senza fermarsi ai reclami o alle patte automatiche.
- FEN a sei campi. I controlli strutturali non dimostrano che ogni posizione sia raggiungibile. La chiave Zobrist a 64 bit comprende pezzi, turno, diritti e colonna en passant solo se esiste una cattura legale. La FEN conserva anche la casa en passant senza cattura. La storia aggiunge un'impronta a 64 bit del multinsieme delle posizioni dopo l'ultima cattura, spinta di pedone o perdita di diritti, e il contatore delle semimosse. La perdita di diritti interrompe la finestra delle ripetizioni, senza azzerare il contatore delle 50 mosse. Le collisioni sono possibili. Una FEN isolata non ricostruisce le ripetizioni precedenti. Trasmettere la storia con `position startpos moves ...` o `position fen ... moves ...`.
- Secondo gli [articoli 5 e 9 FIDE](https://handbook.fide.com/chapter/e012023), una triplice ripetizione o 100 semimosse senza cattura né mossa di pedone offrono la possibilità di reclamare. La ricerca tratta lo zero come opzione sia nella posizione attuale sia dichiarando la mossa che raggiungerebbe la condizione. Conserva la miglior mossa giocabile se l'arbitro rinuncia e può preferire una vittoria. La quintupla e le 150 semimosse terminano invece la partita. Il matto sull'ultima mossa prevale.
- Il [protocollo UCI](https://backscattering.de/chess/uci/) lascia il risultato della partita all'arbitro esterno. Le righe `info string draw claim available ...` sono informative. Per un reclamo sulla mossa prevista l'arbitro deve controllare la storia e accettarlo prima di applicare la mossa. Il collaudo con chess.js chiude alla prima posizione raggiunta reclamabile, senza reclami preventivi. Se arrivasse `go` dopo una patta automatica, il motore segnala `terminal` e, se esistono mosse sulla scacchiera, restituisce una riserva che l'arbitro deve ignorare. Matto e stallo producono `bestmove 0000`.
- Se la FEN indica una casa en passant, il contatore delle semimosse deve essere zero anche quando nessun pedone può catturare. La doppia spinta precedente ha azzerato il contatore. Il numero di mossa completa resta indipendente.
- Il materiale è certamente morto con i soli re, con un unico cavallo oltre ai re o con soli alfieri tutti su case dello stesso colore oltre ai re. Due cavalli contro re non bastano per concludere che il matto sia impossibile.
- Dopo il controllo di matto e stallo, il motore riconosce la patta anche quando **tutte** le mosse legali lasciano subito uno dei materiali morti elencati. Il criterio usa la lista completa prima di selezionare le mosse di quiescenza. Basta escludere dal conteggio il pezzo catturato, poiché un alfiere resta su case dello stesso colore. Una mossa tranquilla conserva il materiale, una presa en passant lascia un pedone e una promozione offre anche la donna. La prova si ferma a una semimossa. Può non riconoscere blocchi, stalli forzati o sequenze più lunghe. Perft continua a usare `legal`, `make` e `undo` anche quando `play` rifiuta la continuazione della partita.
- Un comando UCI `position` errato invalida la posizione precedente. Il motore diagnostica l'errore e rifiuta ogni `go` senza avviare la ricerca, emettendo una diagnostica e un solo `bestmove 0000`. `isready` rimane disponibile. Un nuovo `position` valido ripristina il gioco e `ucinewgame` reimposta la posizione iniziale.
- Un `go` rifiutato per parametro mancante o numerico non valido, per esempio `go nodes xyz`, riceve una diagnostica e un solo `bestmove 0000`. La posizione e la modalità selezionata restano disponibili.
- Se `go` contiene campi di orologio, occorre il tempo del giocatore al tratto (`wtime` o `btime`) oppure almeno uno fra `depth`, `nodes`, `movetime` e `infinite`. Zero è un tempo residuo valido. Col Bianco, `go btime 1200` produce `info string errore orologio mancante per il lato al tratto` e `bestmove 0000` senza avviare il calcolo. Sono validi `go btime 1200 nodes 1` e `go wtime 0`. Il rifiuto lascia intatte posizione e opzioni. Restano validi anche `go` senza parametri e `go infinite` con `stop`.
- Limite noto sulla FEN `7k/8/8/p1p1p1p1/P1P1P1P1/8/8/K7 w - - 0 1`. Il [test](tests/modules/position.cpp) visita 1.152 configurazioni raggiungibili di re e turno senza scacco. Il motore mantiene `Ongoing` perché la verifica locale del materiale non riconosce quel muro.

## Modalità di ricerca UCI

| Opzione | Tipo | Predefinito | Valori |
|---|---|---|---|
| `SearchMode` | combo | AlphaBeta | AlphaBeta, PVS, Soglia, SogliaU3, SogliaConferma |
| `TraceQuestions` | check | false | true, false |
| `ReuseDefense` | check | false | true, false |
| `ProfileSearch` | combo | Off | Off, Summary, Detail |

Il [parser](src/uci/parser.cpp) gestisce `go depth`, `nodes`, `movetime`, `movestogo`, `wtime`, `btime`, `winc`, `binc` e `infinite`. Un limite non supportato come `go mate 1` riceve una diagnostica e un solo `bestmove 0000`. La ricerca successiva può usare la stessa posizione. `isready` funziona anche durante la ricerca. L’ultima visita disponibile può completare il livello. Una scadenza o uno stop nell’ultima foglia invalidano il risultato in corso. L’osservatore di una domanda riceve la risposta dopo la sua convalida. Se quella risposta chiude la decisione, uno stop successivo la conserva.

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

### Profilo della quiescenza

```text
setoption name SearchMode value PVS
setoption name ProfileSearch value Detail
position startpos
go depth 4
```

Dopo `bestmove` disattivare con `setoption name ProfileSearch value Off`. `Summary` e `Detail` aggiungono una riga `info string profile` seguita da JSON per ogni livello completo. `ordinary`, `entries` e `recursive` partizionano le visite del singolo livello. `histogram` raggruppa le sequenze per costo inclusivo dal primo ingresso in quiescenza al ritorno. Solo `Detail` può aggiungere `example` con il percorso UCI della sequenza più costosa del livello. Le durate delle componenti sono tempi trascorsi a diagnostica accesa e includono l'effetto della misura. Per il gioco e le prove di velocità lasciare `Off`.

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

La tabella delle trasposizioni (TT) è a indirizzamento diretto, 120 MiB. Una nuova generazione logica a ogni `go` isola le ricerche. Riutilizza un valore esatto o un limite sufficiente al taglio solo a parità di chiave, impronta storica e profondità residua. Il matto è memorizzato rispetto al nodo. Una mossa suggerita cambia solo l'ordine della lista legale. Un’interruzione impedisce il salvataggio dei nodi ancora aperti. Le risposte già calcolate nella stessa generazione possono restare in tabella. Il contatore comprende la radice a ogni iterazione, quiescenza e letture risolutive dalla TT. Il passaggio alla quiescenza conta una volta. La preparazione della riserva è inclusa nel tempo, fuori dal conto delle visite.

Il valutatore esprime centipedoni dal lato al tratto. Pedone 100, cavallo 320, alfiere 330, torre 500, donna 900. La centralità C vale 14 meno le distanze assolute dal centro raddoppiate sui due assi, da 0 a 12. Il pedone riceve 7 per traversa dalla propria base più C, il cavallo 4C, l'alfiere 2C, la torre 14 in settima. Il re riceve 4C se il materiale totale esclusi re e pedoni è al massimo 1.800, altrimenti −2C. La valutazione è limitata a ±28.000, separata dai matti.

La riga finale `info string total nodes` indica anche `mode`, `probes` (sondaggi) e `researches` (seconde ricerche). Ogni fase conta quando visita almeno un nodo, anche se interrotta. Il totale dei nodi include tutte le visite ripetute. In caso di interruzione dentro una fase, `info string pvs interrupted probe` o `research` identifica quella più interna. I contatori comprendono il lavoro parziale, mentre la decisione conserva solo i livelli completi.

`evaluations` conta le chiamate al valutatore, inclusa la stima iniziale di Soglia. `decisions` conta i livelli conclusi e `open` quelli con punteggio ancora aperto. `questions` conta le domande completate, anche durante un livello poi scartato. `interrupted` vale 1 se una domanda ha consumato visite senza produrre una risposta valida, 0 anche se lo stop cade tra due domande. Nel log minimax `selectionNs` misura il tempo cumulativo per scegliere la domanda o constatare la decisione, esclusi il calcolo della risposta e i controlli dell'oracolo.

[La sessione UCI](src/uci/session.cpp) mantiene disponibile l'ingresso durante la ricerca. Un solo thread effettua il calcolo. `stop` usa un flag atomico e attende la fine del lavoro. Una ricerca interrotta conserva l'ultima iterazione completa o la riserva legale. La variante UCI mostra la prima mossa. Il limite di profondità nominale è 128. A 256 semimosse totali la ricerca scarta il livello in corso e segnala il limite, senza inventare una foglia in scacco. `go infinite` aspetta sempre `stop` o la chiusura della ricerca, anche in posizione terminale.

Con gli orologi si accantona il minore fra 50 ms e il 5% del tempo residuo più 2 ms. Il tempo disponibile si divide per `movestogo` o 30, aggiungendo tre quarti dell'incremento, entro il disponibile. Il margine finale è da 1 a 3 ms, anche per `movetime`. A 1 ms si restituisce la riserva senza creare un thread di calcolo. Lo scheduler del sistema e il trasporto UCI possono introdurre ritardi.

## Provenienza

| Componente | Versione e uso | Licenza o fonte |
|---|---|---|
| [LLVM-MinGW](https://github.com/mstorsjo/llvm-mingw/releases/tag/20261215) | 20261215 UCRT x86_64, Clang e LLD 23.1.8 | [LLVM e libc++](licenze/LLVM.txt), Apache 2.0 con eccezioni LLVM |
| [mingw-w64](https://github.com/mingw-w64/mingw-w64/blob/master/COPYING) | 15.0.0 alpha nel pacchetto della toolchain | Licenze per componente, parti di pubblico dominio, [winpthreads MIT e BSD](licenze/winpthreads.txt) |
| [CMake](https://github.com/Kitware/CMake/releases/tag/v4.5.2) e [Ninja](https://github.com/ninja-build/ninja/blob/v1.13.2/COPYING) | 4.5.2 e 1.13.2, sola compilazione | BSD-3-Clause e Apache 2.0 |
| [chess.js](https://github.com/jhlywa/chess.js/releases/tag/v1.4.0) | 1.4.0, oracolo e arbitro nei soli test Node | [BSD-2-Clause](https://github.com/jhlywa/chess.js/blob/v1.4.0/LICENSE) |
| [Lichess](https://database.lichess.org/#puzzles) | FEN del pilota dai due registri locali a 4.096 visite | CC0 per i problemi, usati per regressione |
| [Perft Results](https://www.chessprogramming.org/Perft_Results) | Posizioni e conteggi da 1 a 5 | Controllo della generazione delle mosse |

## Archivio e controlli aggiuntivi

Il laboratorio rimane la fonte storica del pilota, delle FEN di regressione e del lockfile di chess.js. Le cartelle `misure`, `ordine`, `replica` e `difese` conservano le implementazioni originali. I vecchi protocolli dipendono da versioni precise degli strumenti e dagli hash originali. [Guida storica dei cinque protocolli](https://github.com/mosca200/chess-engine/blob/d5894d75ffe76d24f8d91b0f28375b1e92ff30f3/ricerca/README.md).

```powershell
node .\ricerca\archivio\verifica.mjs
node .\ricerca\archivio\test.mjs
node .\ricerca\archivio\ripristina.mjs --prova
node .\ricerca\archivio\scadenza.mjs
node .\ricerca\build-tools\test.mjs
```

Il primo comando estrae da Git gli strumenti del [riferimento d5894d7](https://github.com/mosca200/chess-engine/commit/d5894d75ffe76d24f8d91b0f28375b1e92ff30f3), confronta i byte delle raccolte della copia di lavoro con i blob storici e ricalcola 25 prodotti in un'area isolata, senza scrivere negli archivi. Il secondo verifica il rifiuto delle alterazioni su copie. I successivi richiedono la toolchain locale. `ripristina.mjs --prova` confronta il binario con l'hash della suite storica, senza installarlo. Togliere `--prova` per conservarlo in `ricerca/.tools/ripristino/d5894d7/motore.exe`. Il timestamp PE del riferimento è 1798068923. Per la nuova build si fissa `SOURCE_DATE_EPOCH=0` e si verifica il campo PE di ogni eseguibile. `scadenza.mjs` riproduce il difetto sull'originale iniettando un orologio soltanto nella copia di prova. L'ultimo comando prova la provenienza su sorgenti e test annidati, modifiche retrodatate e artefatti sostituiti.

I [test del banco](banco/test) comprendono copie alterate, arresti, orologi, partite, rigenerazione, istogrammi e bootstrap. I comandi completi sono nel [registro R01](runs/20261224T104958708Z-R01/banco.log). L'autoprova del comparatore usa due copie distinte dello stesso riferimento e una risposta alterata. Il congelamento di un confronto reale richiede invece binari diversi.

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

Il riuso agisce soltanto nell’iterazione d4 della radice e nei due metodi indicati, anche se la ricerca prosegue oltre d4. In `Decision::run` e in ogni invocazione di `visit` la coppia locale conserva la candidata e la risposta legale che ha causato l’ultimo taglio beta nel figlio. Letture dirette della TT, terminali, reclami immediati e ricerche interrotte non la aggiornano. La coppia scade all’uscita dal padre.

Per una candidata diversa, se il figlio ha almeno una semimossa ordinaria, il motore cerca la risposta completa nell’elenco legale, comprese le promozioni. Se presente la porta in testa o subito dopo la mossa legale della TT, mantenendo stabili le altre. Coincidenze, suggerimenti illegali e verifiche sulla candidata di origine lasciano invariato l’ordine. La ricerca usa finestra, storia e regole del nuovo figlio. Nessun trasferimento di valori o limiti. Ordine iniziale e spareggio alla radice, quiescenza e parametri restano invariati.

### Leggere una traccia

`TraceQuestions` aggiunge in PVS e SogliaConferma a d4 un record per figlio ordinario completato, a riuso sia acceso sia spento. Il formato è in postordine, con `0000` per mossa assente. I numeri di visita sono cumulativi nel singolo `go`.

```text
info string defense parent start nodes ply alpha beta value move source reply tt cut exit before after capture cutCapture attempt cost score
```

- `parent` e `start` sono le visite di ingresso di padre e figlio. `nodes` include il figlio e i suoi discendenti. `ply` va da 1 a 3. Finestra e valore sono nel verso del figlio.
- `move` è la candidata, `source reply` la coppia all’ingresso, `tt` il suggerimento legale della tabella e `cut` la risposta effettiva del taglio. `exit` vale 0 per ricerca, 1 per TT diretta, 2 per terminale e 3 per reclamo immediato.
- `before after` sono i posti da 1 dopo l’ordinamento ordinario e dopo il riuso. Zero indica nessuna difesa legale proposta. `capture cutCapture` indicano le catture della risposta proposta se legale e di quella che taglia.
- `attempt cost score` registrano prima visita, costo inclusivo e risultato della sola risposta spostata e provata. Restano zero quando il suggerimento TT ha già tagliato. La somma dei costi può includere prove annidate. Il conteggio distinto usa l’unione degli intervalli di visita.

## T03-03 · Replica su 960 posizioni

[Rapporto](runs/20261223T230937570Z-T03-03-d4/risultati.md) e [protocollo storico](replica/protocollo.mjs). Le 960 posizioni della replica restano separate dal campione di sviluppo.

## T03-02 · Conferma della favorita a profondità 4

[Rapporto](runs/20261223T224025893Z-T03-02-d4/risultati.md) e [manifesto di origine](runs/20261223T224025893Z-T03-02-d4/manifest.json) delle 320 FEN usate in R01.

## Ordine delle rivali a profondità 4 · T03-01

[Rapporto](runs/20261223T222011512Z-T03-01-d4/risultati.md) della prova di SogliaU3, con Soglia e PVS.

## Confronto a parità di risorse T02-01C

[Rapporto](runs/20261223T214130553Z-T02-01C/risultati.md) del confronto iniziale fra le ricerche a risorse fissate.
