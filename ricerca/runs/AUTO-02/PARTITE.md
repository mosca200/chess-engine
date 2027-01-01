# AUTO-02 · Raccolta delle posizioni di verifica

[Calendario](APERTURE.md) · [Banco](../../auto02/partite.mjs) · [Coda](../../auto02/coda.mjs) · [Test sintetici](../../auto02/partite.test.mjs)

## C contro C

Se si supera il criterio preliminare, dopo il congelamento del modello il banco gioca una partita per ognuna delle 192 aperture. Il campionamento riceve per ciascun ID la famiglia, la lunghezza del libro e la sequenza UCI da inizio partita. Le valutazioni e il risultato restano nel registro. Queste partite servono solo per ricavare le storie da studiare.

I due colori, `C-B` e `C-N`, identificano processi distinti dello stesso C. Entrambi leggono `C.pesi` con `--weights`. A inizio sessione si verificano le impronte del binario e dei pesi di P03-01-SEL, gli argomenti, il saluto UCI, il percorso e i PID dei 24 processi. Alla chiusura si ricontrollano le impronte. Ciascun flusso ha al massimo una ricerca in corso.

Il [trasporto di AUTO-01](../../auto01/partite.mjs) invia la storia completa a ogni turno, usa PVS e `go nodes 262144`, un thread, TT da 120 MiB e ponder disattivato. Il limite tecnico di 120 secondi sul dialogo UCI intercetta guasti. Nessun orologio scacchistico o limite di semimosse. Il [controllo del pilota](../../pilota/partite.mjs) ammette meno nodi solo al raggiungimento del limite interno di 128 livelli. L'[arbitro](../../banco/partite.mjs) controlla le mosse di tutti i livelli, il matto, le patte e i reclami con chess.js 1.4.0.

## Dodici flussi e arresto sicuro

Si assegnano in ordine gli ID 1–192. La coda assegna la partita successiva allo stesso flusso nella transizione che chiude la precedente. Non si attende il completamento del gruppo. Senza pause, dopo le 12 assegnazioni iniziali seguono 180 riassegnazioni. L'ora UTC descrive la sequenza degli eventi. Un orologio monotono misura le sovrapposizioni entro ciascuna sessione.

Ogni risposta UCI è salvata in `partite/id/NNNN.json.gz` sotto la directory di lavoro locale. `partite/stato.json.gz` registra la coda. Ogni salvataggio contiene un SHA-256 e passa da un file temporaneo, flush e rinomina. Alla richiesta di arresto si esauriscono le sole richieste già avviate e si chiudono i processi. Un errore tecnico interrompe il banco e conserva una diagnosi locale. Nessun risultato d'ufficio.

Alla ripresa si confrontano le impronte di piano, calendario, binario e pesi. Si controllano gli ID conclusi tramite i digest di chiusura e si ricostruiscono le partite attive dalle risposte salvate, mantenendo ciascun flusso. Il primo turno richiesto è il primo mancante. Se la mossa terminale è salvata ma manca la transizione di coda, si convalida la partita prima di registrare la sola chiusura. Un'interruzione improvvisa può rendere necessaria la ripetizione del turno non ancora salvato.

Per una sospensione prima del completamento dell'archivio, `esportaPausa` raccoglie coda e ID in `partite/pausa.gz` nella consegna. Per riprendere su una copia con la stessa configurazione si mantiene questo file e si usa il comando di ripresa generale. In assenza dello stato locale il banco ripristina automaticamente i file dalla copia portatile, dopo averne controllato il digest e il contesto. Se lo stato locale esiste, prevale per conservare i progressi successivi.

## Verifica dei registri

Nell'archivio concluso, sotto `partite/`, i sei lotti `uci/NNNN.jsonl.gz` contengono ciascuno 32 partite in ordine di calendario con i dialoghi UCI e i tempi. `partite.pgn.gz` raccoglie le trascrizioni complete. `eventi.jsonl.gz` registra avvii, assegnazioni, chiusure, pause e riprese. La verifica durante la campagna controlla i turni in diretta, poi ricostruisce la coda e verifica l'integrità dei lotti. Il ricalcolo offline con `rileggi` controlla anche ogni risposta UCI e ogni PGN rigiocando le mosse senza avviare motori.

`simultaneita.json` separa i posti occupati dalle richieste UCI effettivamente sovrapposte. Per ogni turno si conoscono istante di invio `a`, fine della barriera `b` e durata `d` fra invio effettivo e risposta. L'intervallo `[b − d, a + d)`, quando non vuoto, è sicuramente compreso nella richiesta. La scansione di questi intervalli verifica che non si sovrappongano ricerche sullo stesso flusso e richiede una durata positiva a dodici richieste simultanee. `nsDodici` è un limite inferiore su tale durata. Esclude le pause fra sessioni.
