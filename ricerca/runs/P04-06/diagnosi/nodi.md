# Serie tecnicamente non valida · dati grezzi

Tutti i 384 esiti ufficiali, incluse due sconfitte per tempo. I calcoli documentano il campione respinto. Gli intervalli non consentono di stabilire un vantaggio di forza. [Rapporto](../RAPPORTO.md)

## Diagnosi di una serie tecnicamente invalida

I conteggi includono le ricerche di Andrea nelle due partite perse per tempo.

## Nodi di Andrea dopo l’ultima profondità completata

| Versione | Ricerche | Con profondità | Senza profondità | Nodi totali inclusi | Nodi all’ultimo livello | Nodi successivi | Quota |
|---|---:|---:|---:|---:|---:|---:|---:|
| stabile | 9771 | 9771 | 0 | 388951261 | 202947974 | 186003287 | 47,8217% |
| scudo | 9687 | 9687 | 0 | 391849596 | 201935011 | 189914585 | 48,4662% |

Dai soli log UCI di Andrea. Per ogni ricerca con almeno un livello completato sottraggo il conteggio cumulativo dell’ultima riga `info depth` dal totale `info string total nodes`. Divido la somma delle differenze per la somma degli stessi totali. Le ricerche senza profondità completata restano fuori da entrambe le somme. Il rapporto descrive il lavoro svolto a fine ricerca. La sua utilità resta da valutare.

[Contatori per singola ricerca](nodi.csv)
