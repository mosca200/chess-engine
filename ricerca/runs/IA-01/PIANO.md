# IA-01 · Piano prima della misura

Un solo confronto appaiato su dati di sviluppo. Ramo `esperimenti/ia-01` dalla base `daa56a398f1b953a8542d4f58c1b0293f00f7864` del [mandato](../../../ORCHESTRATORE.md). Nessun gioco, nuova ricerca PVS, aggiornamento di pesi o modifica alla stabile. [Estrazione](ESTRATTORE.md) e [giudice](GIUDICE.md) sono parte del piano. Il secondo commit registra in `piano.json` il primo commit di codice e metodo, SHA-256, ambiente, toolchain, binari e fonti chiuse prima dell'estrazione. Il codice della scacchiera è quello di S.

## Controllo rapido

1. Ordine crescente ID e semimossa assoluta. Una sola riga per decisione ammissibile, `16384 A [storia UCI precedente]`. Il programma non riceve ID, etichette, punteggi o futuro. Ricostruzione da zero, copia distinta per visita. F poi P sulle righe dispari, P poi F sulle pari. Nessuno stato tattico riusato. Un solo thread, nessuna tabella di mosse o posizioni. Le prove sintetiche sono separate dal percorso di misura.
2. Visita in profondità dopo A. Serve almeno un attacco vincente entro tre mosse dell'attaccante. Per ciascuno servono sottoalberi completi per tutte le difese legali. Si interrompe alla prima confutazione o al primo attacco dimostrato. Matto prima delle patte, compresi i reclami alla prima posizione utile come al banco. Il matto dato da A o da una difesa non è un successo dell'attaccante. Mancanza di prova sempre **ignoto**, anche al limite.
3. All'attacco si scorre `Board::legal()` e si prende subito il primo matto in una. Si esaminano i possibili scacchi con un filtro geometrico sulla posizione presente. Si includono l'attacco diretto, la partenza dal primo ostacolo con pezzo lineare alle spalle, tutti gli arrocchi, le promozioni e le prese en passant. Un pezzo lineare già sul percorso libero nella sua direzione di attacco darebbe già scacco. La verifica effettiva avviene sulla posizione addebitata dopo la mossa. All'ultimo turno solo uno scacco può dare matto.
4. Per il seguito, ordine stabile per punteggio decrescente. Le forzanti hanno 1.000 più 4 per scacco, 2 per promozione e 1 per cattura. F ammette solo queste. In P si aggiungono al massimo le prime **sei** tranquille con punteggio positivo per nodo, se restano almeno due mosse e nessuna tranquilla è stata spesa in quel ramo. Sulla posizione simulata si contano le case adiacenti al re avversario controllate dal pezzo mosso, 3 punti se libere e 2 se occupate. Per ogni donna o torre amica rimasta a controllare la stessa casa si sommano 6 punti. Si aggiungono 7 per ogni segmento sgombrato tra tale pezzo pesante e una casa della corona, anche senza doppio controllo. Stessa regola per entrambi i colori. Si preferiscono appoggi alle entrate, copertura delle fughe e linee liberate. Il filtro può mancare altre idee o una seconda tranquilla.
5. In difesa precedono catture e promozioni, poi i movimenti del re, poi il resto. In ogni parità resta l'ordine legale di S. Nessuna risposta viene scartata per categoria o punteggio. Il reclamo sulla mossa intenzionale è intercettato esaminandone il figlio.
6. Il primo nodo è la posizione dopo A. Ogni `make` della visita costa un nodo, anche per decidere, ordinare o riconoscere un matto immediato (`ordinamento`). Ripetere la mossa per scendere costa di nuovo. Il rifiuto di un ingresso oltre 16.384 interrompe la prova e scarta ogni albero parziale. Nessun addebito separato per copie e ripristini, raggi, generazione e test di legalità interni a S sulla posizione corrente, regole, confronti, ordinamento in memoria e costruzione dei certificati. Tutti inclusi nel tempo monotono `steady_clock` da prima della copia fino al rilascio della scacchiera. Ricostruzione e validazione dell'ingresso, lettura, serializzazione e scrittura sono fuori tempo e contatore. Posizioni al secondo uguali alla somma dei nodi divisa per la somma dei tempi reali, separata per modo.
7. Si registra integralmente la raccolta prima di riaprire i livelli completi. Ogni prova contiene `m` dell'attaccante e lista `d` di risposte difensive con mossa `m` e prova figlia `p`. Lista vuota soltanto al matto. Il lettore indipendente chess.js parte dalla storia, verifica ogni arco e foglia, reclami e disponibilità della tranquilla per variante. Mostra la prima linea più lunga con difese in ordine UCI. Prove errate o budget superati invalidano la misura. Nessuna ripetizione del confronto.

## Analisi fissata

- Tutte le 55.160 decisioni rimangono nel denominatore. Segnalare le astensioni, gli ignoti e i limiti. Incrociare abbandono di A, conferma con matto e conferma in cp con le fasce finali sotto −50, almeno −50 e matto, sempre dal lato che decide. I casi in cui A cambia e appare un matto rientrano nella prima classe.
- Solo per A confermata in cp con prova valida, unione dei due modi e [giudizio offline](GIUDICE.md) per storia completa e A, nell'ordine originario. Nessuna difesa del giudice cambia la decisione. Confronto principale fra insiemi di ID distinti su 480 con almeno una difesa provata. Mostrare anche le differenze per semimossa. Una tranquilla è necessaria solo se il giudice esclude tutte le soluzioni per sole forzanti. Per il criterio conta almeno un ID guadagnato con una tale radice.
- Separare 39, 127, 239, 312 e 338. Come diagnostica dopo il giudizio considerare **tutti** i turni fuori libro delle cinque sulle mosse giocate. Riusare l'uscita quando già misurata, altrimenti passare la mossa effettiva con lo stesso limite e nessuna etichetta. Verifica integrale dei certificati anche qui. Nessun inserimento di questi controlli supplementari nella statistica, nel giudizio o nei costi principali.
- Ultimo livello PVS completo entro 262.144 meno il costo effettivo, nessuna seconda sottrazione del prefisso. Contare mosse diverse, turni con perdita di livello e somma dei livelli persi. Zero costi rapidi per le astensioni.
- Seguito solo con più partite confermate per P, almeno un guadagno che richiede la tranquilla e media P entro il 3% di 262.144. Se il vantaggio si limita alle cinque note, insufficiente per addestrare. Nessuna conclusione di forza, punti o promozione. Arresto dopo il rapporto.

## Comandi da radice, Windows x64 e Node 24

Dipendenze chess.js 1.4.0 dal lock del progetto e LLVM MinGW 20261215 già predisposti. `$strumenti` indica la directory `ricerca/.tools` anche di un altro clone. In un clone nuovo ripristinare chess.js con `npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund`. Rendere raggiungibile l'oggetto P03-01 con `git fetch --no-tags origin refs/heads/esperimenti/p03-01` se manca, senza incorporarlo.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ricerca/ia01/compila.ps1 -Strumenti $strumenti
node --test ricerca/ia01/estrai.test.mjs ricerca/ia01/controllo.test.mjs ricerca/ia01/analisi.test.mjs
# Primo commit di codice, piano e test. Poi, prima di leggere le decisioni
node ricerca/ia01/avvia.mjs congela $strumenti
# Secondo commit del solo piano.json. Unica raccolta, in sequenza
node ricerca/ia01/avvia.mjs estrazione
node ricerca/ia01/avvia.mjs misura
node ricerca/ia01/avvia.mjs analisi
```

Per la verifica della consegna eseguire soltanto i seguenti comandi in una copia pulita con Git, chess.js e i commit indicati. Non servono eseguibili C++. Il ricalcolo ricostruisce le storie, controlla le impronte e tutte le prove, convalida i record del giudice e confronta i dati derivati byte per byte. Il riscontro separato ricalcola i totali dai soli archivi delle decisioni e delle prove. Nessuna nuova ricerca.

```powershell
node ricerca/ia01/avvia.mjs offline
node ricerca/ia01/riscontro.mjs
```