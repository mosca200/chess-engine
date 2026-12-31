# AUTO-01 · Costo isolato di ricerca

## Storie e ordine

Un solo passaggio sui [100 esempi di costo di P03-01-SEL](../P03-01-SEL/campione.json), identici per i quattro modelli. Provengono esclusivamente dalle 480 partite S/S di addestramento. Si prendono le prime dieci partite in ordine di ID per ciascuna delle dieci famiglie e il sesto esempio del campione del pilota in ogni partita. Il programma controlla SHA-256 e selezione delle righe, rigioca le mosse da inizio partita e verifica posizione e storia prima delle misure.

L'[ordine di visita](../../auto01/costo.mjs) segue un quadrato di Williams ripetuto 25 volte. Per ogni storia si eseguono le quattro richieste consecutive nell'ordine indicato. Nessuna replica sulla stessa combinazione di modello e storia.

| Indice della storia | Primo | Secondo | Terzo | Quarto |
|---|---|---|---|---|
| 1, 5, …, 97 | C | G1 | R | G2 |
| 2, 6, …, 98 | G1 | G2 | C | R |
| 3, 7, …, 99 | G2 | R | G1 | C |
| 4, 8, …, 100 | R | C | G2 | G1 |

Ogni modello occupa ciascuna posizione 25 volte e segue ciascun altro modello 25 volte all'interno delle righe. Le misure iniziano solo dopo il congelamento dei modelli. Ogni sessione avvia quattro processi persistenti e li riscalda una volta, in ordine C, G1, G2, R, con la posizione iniziale. I riscaldamenti sono registrati all'indice 0 ed esclusi dal confronto.

## Misura e controlli

Il controller controlla la presenza di processi personali prima dell'apertura e registra i PID distinti. Verifica gli eseguibili rispetto al piano, il percorso e gli argomenti di avvio, le impronte delle reti e il saluto UCI. Ogni ricerca viene svolta da **un solo processo alla volta**, un thread, TT da 120 MiB. Il controller attende la barriera finale prima di avviare la successiva.

Ogni richiesta include `ucinewgame`, modalità PVS, TraceQuestions e ReuseDefense disattivati, ProfileSearch Off e `isready`, quindi posizione completa da startpos e nuova barriera, `go nodes 262144`, infine `isready` dopo bestmove. Il timeout di 120 secondi è esclusivamente diagnostico. La [sessione UCI](../../banco/sessione.mjs) usa `process.hrtime.bigint()` dall'invio di go alla ricezione di bestmove, trasporto compreso. Preparazione, controlli delle risposte, salvataggi e barriere sono fuori dall'intervallo. Per verificare l'assenza di sovrapposizioni si conservano anche gli estremi monotoni di ogni richiesta completa nella sessione.

Si controllano i comandi e tutte le risposte UCI. Per C si confrontano le righe con le due [tracce storiche della selezione](../P03-01-SEL/costo.json.gz) sulla stessa storia, ignorando solo tempi e picco di memoria. Le misure storiche non entrano nei totali del confronto.

## Ripresa e decisione

Il controller salva atomicamente il registro con checksum dopo i riscaldamenti e dopo ogni misura accettata. Alla ripresa verifica identità, ordine e completezza del prefisso, apre nuovi processi, li riscalda e prosegue dalla prima richiesta mancante anche se la serie si era fermata a metà di una riga. Un errore tecnico durante la misura conserva la diagnosi locale e blocca la ripetizione automatica. Il ricalcolo offline usa il registro di consegna senza avviare processi di gioco.

Il [registro](costo.json.gz) comprende comandi, risposte e intervalli. Il [riepilogo](costo.json) riporta per ogni modello numero di ricerche, somma dei nanosecondi, nodi effettivi, nodi al secondo, percentili dei tempi P10, P50 e P90 ai ranghi 10, 50 e 90 e arresti prima del budget. Il costo relativo è la somma dei tempi del modello divisa per quella di C, meno uno. Si includono tutte le 100 ricerche del modello, senza eliminare valori estremi. Per il criterio di costo del candidato si confrontano gli interi esatti con `10 × nsG2 ≤ 11 × nsC`. Il confronto a nodi fissi non dimostra l'esito di una sfida a parità di tempo.

Il comando `node --test ricerca/auto01/costo.test.mjs` controlla su tracce sintetiche l'ordine bilanciato, le riprese, la soglia e il rifiuto di errori nella sequenza, nei tempi e nelle risposte.
