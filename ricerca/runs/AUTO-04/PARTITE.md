# AUTO-04 · Banco di gioco a risorse fisse

[Banco](../../auto04/partite.mjs) · [Coda](../../auto04/coda.mjs) · [Prove sintetiche](../../auto04/partite.test.mjs)

## Cinque fasi indipendenti

| Fase | Radici | Partite per radice | Totale | Riassegnazioni senza pause |
|---|---:|---:|---:|---:|
| Apprendimento 1 | 48 | 1 | 48 | 36 |
| Validazione 1 | 12 | 8 | 96 | 84 |
| Apprendimento 2 | 48 | 1 | 48 | 36 |
| Validazione 2 | 12 | 8 | 96 | 84 |
| Prova finale | 48 | 10 | 480 | 468 |

Il calendario della fase ha ID consecutivi da 1. Il banco raggruppa le aperture per orbita di posizione, controlla il libro e richiede su ogni radice gli stessi incontri con entrambi i colori. Quando gioca il genitore contro se stesso, una singola partita per radice basta. Le due copie sono processi distinti. Nel registro dei processi il nome del secondo termina con `:nero`. Quello del motore nel PGN e nei dialoghi resta lo stesso per entrambi i colori.

Per ciascuno dei dodici flussi il banco apre due processi di autoapprendimento oppure cinque processi di validazione o prova. All'avvio verifica PID, percorsi effettivi, argomenti, saluto UCI e impronte. Verifica di nuovo i binari e i pesi a fine fase. Sono ammessi solo `--weights` con i pesi di C e, per i discendenti, `--net` con la rispettiva rete. La TT è di 120 MiB per processo. Ciascuna ricerca usa un thread, PVS iterativa, ponder spento e `go nodes 262144`. Il motore riceve la storia da startpos con il libro. L'arbitro verifica comandi, barriere, legalità, budget, ultima decisione completa, reclami e terminali. Sono ammesse meno di 262.144 visite solo al raggiungimento della protezione interna a 128 livelli. Un errore tecnico arresta il banco senza assegnare punti. Il timeout di trasporto non è un orologio scacchistico.

## Simultaneità e registri

Le assegnazioni di nuovi ID avvengono nello stesso passaggio di coda che chiude il precedente, finché ci sono richieste e il banco non è in pausa. Ogni sessione usa un orologio monotono.

- `eventi.jsonl.gz` registra processi, prenotazioni, pause, riprese e chiusure. Ogni chiusura include lo SHA-256 dei dati completi dell'ID. Il controllo ripete le transizioni dalla coda iniziale.
- `uci/NNNN.jsonl.gz` contiene fino a 32 partite a partire dall'ID NNNN, una per riga. `replies` conserva i comandi e le risposte UCI. La corrispondente terna in `tempi` riporta numero di sessione, istante I prima di inviare la ricerca e istante F dopo la barriera di risposta, in nanosecondi.
- Se la durata da invio a ricezione di `bestmove` è D, l'intervallo interno da F − D a I + D, quando positivo, cade sicuramente all'interno della richiesta. Il controllo esige almeno un tratto con dodici richieste sovrapposte su flussi distinti. `simultaneita.json` conserva anche questa durata minima cumulata e i ritardi tra chiusura e prima ricerca successiva.
- `partite.pgn.gz` riporta tutte le partite della fase in ordine di calendario. In verifica offline il programma rilegge comandi, risposte e PGN, controllando mosse, posizione finale e risultato senza istanziare motori.

## Sospensione e ripresa

La sospensione ordinata lascia terminare le richieste già inviate. Ogni ID è salvato localmente dopo ogni mossa, con impronta e sostituzione atomica del file. La cronologia della coda si aggiorna a ogni transizione. Se l'ultima mossa è già nel file e la chiusura manca ancora dal registro, il programma verifica la partita e registra solo la chiusura. Una partita incompleta riparte dalla prima richiesta mancante dopo aver verificato il prefisso. Il banco confronta impronte del piano, calendario, motori e pesi prima di riprendere.

Se la fase è incompleta, `pausa.gz` conserva lo stato esportato e tutti gli ID già iniziati. Il primo rigo dopo la decompressione è lo SHA-256 del JSON che segue. Lo stato locale ha precedenza su una copia esportata in precedenza. Il conteggio del tempo cumulato è gestito dal comando di campagna.

Per provare coda, sospensione e ricalcolo usando solo casi sintetici eseguire dalla radice

```powershell
node --test --test-reporter=spec ricerca/auto04/partite.test.mjs
```
