# AUTO-08 · Controllo dei turni

Il libro si rigioca da `startpos` senza accrediti. Alla prima mossa fuori libro entrambi i saldi sono zero. Il banco passa all’interprete C++ esclusivamente l’albero del giocatore di turno, la FEN raggiunta e il suo credito **prima** dell’accredito. Confronta la foglia con il calcolo indipendente in JavaScript prima di autorizzare l’unica ricerca. Un disaccordo ferma la prova.

| Foglia | Processo del flusso | SearchMode | Spesa ammessa |
| --- | --- | --- | --- |
| C | `C.exe` | `PVS` | Fino a 262.144 nodi |
| S | Lo stesso `C.exe` | `SogliaConferma` | Fino a 262.144 nodi |
| A | `motore.exe --allocate` con il modello di AUTO-03 | `PVS` | Arresto alla soglia appresa, quota ordinaria o 524.288 nodi con almeno 262.144 già risparmiati |

I due processi di ogni flusso usano gli stessi pesi C. Prima di ogni ricerca il banco invia `ucinewgame`, modalità esplicita, `TraceQuestions false`, `ReuseDefense false`, `ProfileSearch Off`, il solo eventuale comando `credito` di A e la storia completa. Controlla la sequenza trasmessa e le due barriere `isready` attorno a `go nodes 262144`. Un solo thread cerca, senza ponder o orologio scacchistico. Il motore reinizializza la TT a ogni ricerca. Il totale UCI deve riportare 125.829.120 byte e la modalità richiesta.

Il credito resta del colore che ha mosso anche quando cambia foglia. Dopo ogni turno il banco controlla entrambe le uguaglianze

- saldo nuovo = saldo precedente + 262.144 − nodi effettivi
- saldo nuovo = 262.144 × turni propri fuori libro − nodi propri cumulati

Un saldo negativo ferma la partita. Per A si riusano [il controllo dei segnali e del modello](../../auto03/ricerca.mjs) e [l’addebito di AUTO-03](../../auto03/partite-turni.mjs). Si verifica il primo livello utile di almeno 65.536 nodi, se esiste, compresi ingressi, uscite e decisione dell’allocatore. A parte un arresto deliberato di A, solo il raggiungimento del limite interno di 128 livelli consente di spendere meno del tetto.

## Lettura dei registri

Ogni elemento di `replies` riporta giocatore, semimossa, FEN iniziale del turno, comando di posizione, opzioni, impronta dell’albero, foglia `tipo`, dialogo ricevuto, mossa, nodi, credito prima e dopo. Per A include anche la traccia verificata dell’allocatore. La riga corrispondente in `tempi` contiene sessione, invio e fine in nanosecondi dall’origine monotona della sessione. In caso di riuso gli ultimi due tempi coincidono e un quarto campo identifica la partita fonte. Il valore `ns` della risposta resta quello misurato alla fonte.

Il [banco dei turni](../../auto08/turni.mjs) limita il riuso alla fase corrente. La chiave comprende impronte del contesto, del piano, del calendario, dei binari, dei pesi e del modello, albero del giocatore, foglia, saldo, storia integrale, FEN, opzioni, comando e timeout. Ogni giocatore consulta comunque il proprio albero e paga la risposta sul proprio conto. I costi fisici contano una volta sola la ricerca originale. Chi attende una risposta simultanea può usarla solo dopo il salvataggio della fonte. Alla ripresa e nel controllo offline si escludono ricerche duplicate, riferimenti circolari, fonti successive o risposte diverse.

La ricostruzione riparte dal libro, ricalcola le scelte senza motori, verifica i saldi e la legalità delle mosse di tutti i livelli, controlla i reclami e riconosce le posizioni terminali. Per le partite complete il [validatore PGN](../../banco/partite.mjs) rilegge intestazioni, mosse e risultato e confronta la FEN finale. Un errore tecnico interrompe il flusso senza assegnare punti.

## Collaudo di sviluppo

Da `ricerca/`, in PowerShell, il comando seguente abilita anche la prova con i due eseguibili e l’interprete locali.

```powershell
$env:ANDREA_AUTO08_UCI = '1'
node --test --test-isolation=none auto08/turni.test.mjs
```

I [test](../../auto08/turni.test.mjs) usano soltanto storie sintetiche. La prova con binari reali esegue sette turni con foglie S, C, S, S, A, S, A e controlla il rigioco. Le altre prove simulano credito, ripresa, matto, ripetizione, riuso simultaneo, guasti e alterazioni dei dati. Nessuna di queste partite partecipa alla selezione.
