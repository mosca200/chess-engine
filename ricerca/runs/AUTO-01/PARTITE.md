# AUTO-01 · Banco e prova di simultaneità

[Mandato](../../../ORCHESTRATORE.md) · [Coda](../../auto01/coda.mjs) · [Trasporto e archivi](../../auto01/partite.mjs) · [Test](../../auto01/partite.test.mjs)

## Calendario e risorse

Il comando di AUTO-01 chiama lo stesso banco nelle due fasi. Gli ID sono assoluti. In sviluppo 1–128 coprono 64 coppie G1 contro C. Nella prova finale 129–512 formano una sola coda di 384 giochi. Per ciascuna delle 64 aperture si succedono G2 contro G1, G2 contro C e G2 contro R, ogni volta con i colori invertiti. L'ordine di conclusione può differire dall'ordine di assegnazione.

La configurazione del pilota viene copiata per questa prova con **12 flussi** e ponder spento. Il banco ha un proprio indice per ID, indipendente dall'indice a otto flussi del pilota. Ogni flusso ha un processo distinto per ciascuna versione necessaria alla fase. I processi inattivi aspettano un comando. Si avviano 24 processi in sviluppo e 48 nella fase finale per evitare di ricaricare il rivale durante un cambio di partita. Ciascun flusso ha al massimo una partita e una richiesta di ricerca in corso.

Prima della prima assegnazione il banco verifica le impronte di binari e pesi, gli argomenti effettivi del processo, il saluto UCI, il percorso e i PID distinti dei figli attivi. C usa la Release e i pesi di P03-01-SEL con `--weights`. G1, G2 e R usano il medesimo eseguibile sperimentale, gli stessi pesi C e in più `--net` con il rispettivo modello. I registri includono le impronte e i PID per versione e flusso. Il banco ricontrolla le impronte alla chiusura dei processi.

Una sola ricerca per volta in ciascun motore, TT da 120 MiB, PVS, `go nodes 262144`, niente ponder, orologio scacchistico o profondità imposta. Il timeout tecnico della sessione UCI è 120 s. Restano attivi i controlli del pilota su budget e profondità interna, l'arbitro chess.js 1.4.0, le regole dei reclami e la precedenza del matto. A ogni turno si controllano la richiesta con tutta la storia, le due barriere di sincronizzazione, la legalità delle decisioni PVS e la mossa finale.

## Assegnazioni e ripresa

La prima assegnazione riempie i dodici flussi. La chiusura di un ID e la prenotazione del successivo disponibile sullo stesso flusso sono una sola operazione della coda. Non ci sono barriere per lotti né attese per il completamento della partita a colori invertiti. Una pausa sospende le assegnazioni. L'esaurimento della coda lascia terminare gli ultimi giochi senza aggiungerne altri.

Nell'area locale del comando, le sottocartelle `sviluppo` e `finale` conservano `stato.json.gz` con le transizioni della coda e, sotto `id/`, un salvataggio per partita, aggiornato a ogni mossa. Le scritture passano per file temporaneo, flush e rinomina, con SHA-256 nel salvataggio. Il blocco esclusivo è quello del comando generale.

Quando il controller segnala l'arresto, anche tramite il file locale `ARRESTA`, si registrano le risposte già in volo e si chiudono i processi. Alla ripresa, il banco confronta piano, calendario, eseguibili e pesi, ricostruisce da startpos le partite già avviate e riparte alla prima decisione mancante. Gli ID aperti rimangono sul flusso originale. La TT del motore inizia una generazione a ogni ricerca. Nessun risultato precedente deve essere ricostruito chiamando il motore.

Se il processo viene interrotto bruscamente durante un turno, si può dover ripetere la sola richiesta non ancora salvata. Se la rinomina del salvataggio terminale ha preceduto l'interruzione ma manca la chiusura di coda, si registra il digest dell'ID già concluso prima di continuare. Un guasto tecnico ferma le assegnazioni e lascia una diagnosi locale con la richiesta e i dati disponibili. Non si aggiudicano partite d'ufficio e non si sostituiscono gli ID.

## Archivi e controlli

In ciascuna sottocartella di consegna `sviluppo/` e `finale/` si conservano i seguenti file.

| File | Contenuto |
|---|---|
| `uci/NNNN.jsonl.gz` | Lotti di 32 ID in ordine di calendario, identificati dal primo ID assoluto. Una riga JSON per partita, con posizioni, livelli UCI, esito e tempi |
| `partite.pgn.gz` | PGN completo da startpos, riletto e confrontato con storia ed esito |
| `eventi.jsonl.gz` | Avvii e riprese con PID, assegnazioni, chiusure con SHA-256 della partita e nuovo ID sullo stesso flusso, eventuali pause |
| `simultaneita.json` | Impronte, risorse, confronti, conteggi, ricambi e verifica della sovrapposizione |

Il ricalcolo offline rigenera la coda dagli eventi, rifiuta buchi, doppie assegnazioni e digesti discordanti, rilegge i turni UCI e ricostruisce i PGN. Verifica sia i posti occupati (`massimoPartite`) sia le ricerche sovrapposte (`massimoRicerche`). Sono richiesti dodici flussi per entrambi i massimi e almeno un intervallo positivo di sovrapposizione a dodici.

A ogni risposta corrisponde una tripla in `tempi`, nell'ordine sessione, istante prima dell'invio di `go` e istante dopo la barriera successiva a `bestmove`. Gli istanti sono nanosecondi monotoni dall'apertura della sessione. Fra questi due estremi a e b, la sessione UCI misura una durata d dall'invio alla risposta. Il tratto da b − d ad a + d, quando positivo, è incluso nella richiesta UCI qualunque sia la ripartizione degli altri tempi. Sommando gli intervalli comuni su processi distinti si ottiene `nsDodici`, limite inferiore prudente del tempo con dodici richieste in volo. Non equivale alla misura dei cicli di CPU. Le finestre senza intersezione garantita sono contate in `finestreNulle`. `nsFinestra` somma le durate dal primo invio all'ultima barriera di ogni sessione. Le pause tra sessioni restano escluse.

`ricambi` conta le assegnazioni contestuali a una chiusura. Senza pause o interruzioni se ne attendono 116 in sviluppo e 372 nel finale. `intervalloFineInizioNs` misura il tempo dall'ultima barriera di una partita all'invio della prima ricerca della successiva sullo stesso flusso e nella stessa sessione. Include arbitro, salvataggi, convalida del libro e inizializzazione della nuova partita.

Da radice, `node --test ricerca/auto01/partite.test.mjs` usa solo risposte simulate, senza motori di gioco. Le prove coprono PID e UCI, riempimento immediato, tre confronti nella stessa coda, sovrapposizione reale contro serializzazione simulata, arresti, ripresa a metà partita, recupero della chiusura, rifiuto delle alterazioni e ricalcolo completo di un archivio sintetico.
