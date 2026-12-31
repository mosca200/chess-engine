# AUTO-03 · Torneo e controllo dei crediti

[Banco](../../auto03/partite.mjs) · [Turni e saldi](../../auto03/partite-turni.mjs) · [Coda](../../auto03/coda.mjs) · [Verifiche sintetiche](../../auto03/partite.test.mjs)

## Partite e richieste UCI

Il banco controlla 48 aperture distinte anche per simmetria, distribuite su almeno 12 famiglie. Ciascuna alimenta quattro partite, nell'ordine A–C, C–A, A–H, H–A. Ogni coppia ha lo stesso libro a colori scambiati. I 192 ID sono fissati dal calendario e conservano la stessa associazione durante le riprese.

Per ogni flusso si aprono processi distinti A, C e H e si verificano PID, eseguibili, argomenti, pesi C, modello A, piano e saluto UCI. La ricerca di ogni motore usa un thread, TT da 120 MiB e PVS iterativa con ponder spento. Per ogni partita si reinizializzano i due partecipanti. Si trasmette a ogni turno la storia integrale da startpos con le mosse di libro comprese. A e H ricevono anche il comando `credito N` prima della posizione. Il comando `go nodes 262144` indica la quota ordinaria, anche nel campo Evento del PGN. Il totale addebitato è il numero di visite effettive della risposta UCI, inclusa l'iterazione interrotta. Il timeout di trasporto è diagnostico e non assegna punti.

La barriera di sessione controlla i comandi emessi. Prima di accettare una mossa il banco verifica il punto di scelta, la politica e il consiglio da quei soli livelli, il tetto, l'ultima iterazione completa e la legalità di tutte le mosse annunciate. L'arbitro del progetto applica reclami e terminali, con precedenza del matto. La scacchiera riceve la mossa della ricerca. Il programma che predice il valore del calcolo non propone mosse.

## Saldo per partita e colore

I conti nascono a zero. Il libro non genera crediti. Se un giocatore arriva con saldo B, dispone di B + 262.144 e paga il totale N delle visite. Si verificano sia B + 262.144 − N ≥ 0 sia l'identità fra questo residuo e 262.144 × turni propri − spesa cumulata. Il controllo si ripete dopo ciascun turno. Un'estensione richiede B ≥ 262.144 e ha tetto di 524.288. C non usa i residui precedenti. Il conto viene scartato alla fine di ogni partita.

In `partite/uci/NNNN.jsonl.gz` ogni riga è una partita. Per ogni elemento di `replies` sono conservati la richiesta, le righe UCI, la durata, il tipo di motore, la mossa, `nodi`, `creditoPrima` senza la nuova quota, `creditoDopo` dopo la spesa e `traccia`. Nella traccia `d` e `n` indicano livello e visite del punto di scelta, zero se assente. `a` vale 0 per fermarsi, 1 per il limite ordinario e 2 per l'estensione. `h` è l'azione che H sceglierebbe dallo stesso prefisso e con lo stesso saldo. Il confronto con H non comporta una seconda ricerca.

## Concorrenza, ripresa e verifica

La coda prenota dodici partite e, finché resta coda, riassegna ciascun posto nella transizione di chiusura. Ogni sessione ha un orologio monotono. La terna `tempi` conserva per turno la sessione, l'istante prima dell'invio e quello dopo la barriera di risposta, in nanosecondi. Se un intervallo ha estremi I e F e la richiesta è durata D, il tratto da F − D a I + D, quando positivo, è sicuramente coperto dalla richiesta. La scansione di questi tratti deve trovare dodici ricerche sovrapposte su flussi distinti. `partite/simultaneita.json` conserva anche la durata minima misurata con dodici richieste sovrapposte e i tempi di ricambio. `partite/eventi.jsonl.gz` contiene assegnazioni, chiusure, digest e sessioni.

Il salvataggio atomico di ogni ID avviene soltanto dopo mossa e addebito. Alla sospensione il banco lascia concludere le richieste già inviate e blocca nuove assegnazioni. L'eventuale `partite/pausa.gz` consente di ripristinare il prefisso anche se manca lo stato locale. Alla ripresa, da calendario e dialoghi si ricostruiscono scacchiera, ripetizioni e saldi di ogni partita aperta, senza ripetere ricerche concluse. Una chiusura salvata prima della transizione di coda viene recuperata verificando la partita e il suo PGN. Un guasto tecnico conserva la diagnosi e blocca la ripetizione automatica.

Il ricalcolo offline ripercorre la coda, le finestre effettive, tutti i dialoghi UCI e i saldi. Verifica le partite dall'inizio e rilegge i PGN, comparando mosse, posizione finale e risultato. I test sintetici usano storie costruite per il collaudo, incluse due rinunce successive che finanziano un'estensione dopo una ripresa.

```powershell
node --test --test-reporter=spec ricerca/auto03/partite.test.mjs
```
