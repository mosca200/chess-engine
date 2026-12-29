# Risultati delle coppie

Esito del criterio preregistrato **inconcludente**. Segno positivo per SogliaConferma (S), negativo per PVS (P).

## Scelta per coppia

N comprende tutte le repliche. F e D indicano divergenze a favore e a danno di S. Nulle indica divergenze giudicabili sotto soglia o con stesso esito di matto. La somma di uguali, F, D, nulle e incerte vale N. Certe e stimate ripartiscono F, D e nulle.

| Budget | Gruppo | N | Uguali | F | D | Nulle | Incerte | Certe | Stimate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 65.536 nodi | Totale | 400 | 391 | 1 | 2 | 6 | 0 | 0 | 9 |
| 65.536 nodi | Mediogiochi | 200 | 193 | 1 | 0 | 6 | 0 | 0 | 7 |
| 65.536 nodi | Tattiche | 200 | 198 | 0 | 2 | 0 | 0 | 0 | 2 |
| 50 ms | Totale | 800 | 778 | 5 | 2 | 15 | 0 | 0 | 22 |
| 50 ms | Mediogiochi | 400 | 380 | 5 | 0 | 15 | 0 | 0 | 20 |
| 50 ms | Tattiche | 400 | 398 | 0 | 2 | 0 | 0 | 0 | 2 |
| 200 ms | Totale | 800 | 780 | 4 | 0 | 14 | 2 | 0 | 18 |
| 200 ms | Mediogiochi | 400 | 384 | 2 | 0 | 12 | 2 | 0 | 14 |
| 200 ms | Tattiche | 400 | 396 | 2 | 0 | 2 | 0 | 0 | 4 |

## Saldo per 100 coppie

Saldo = 100 × (F − D) / N. Gli estremi attribuiscono tutte le divergenze incerte a P o a S. L’intervallo percentile riguarda il saldo con incerte a zero. K indica le unità di ricampionamento.

| Budget | Gruppo | K | N | F − D | Saldo | IC 95% | Estremi |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 65.536 nodi | Totale | 192 | 400 | -1 | -0,250 | -1,187 … 0,525 | -0,250 … -0,250 |
| 65.536 nodi | Mediogiochi | 25 | 200 | 1 | 0,500 | 0,000 … 1,531 | 0,500 … 0,500 |
| 65.536 nodi | Tattiche | 180 | 200 | -2 | -1,000 | -2,577 … 0,000 | -1,000 … -1,000 |
| 50 ms | Totale | 192 | 800 | 3 | 0,375 | -0,453 … 1,151 | 0,375 … 0,375 |
| 50 ms | Mediogiochi | 25 | 400 | 5 | 1,250 | 0,249 … 2,525 | 1,250 … 1,250 |
| 50 ms | Tattiche | 180 | 400 | -2 | -0,500 | -1,554 … 0,000 | -0,500 … -0,500 |
| 200 ms | Totale | 192 | 800 | 4 | 0,500 | 0,000 … 1,276 | 0,250 … 0,750 |
| 200 ms | Mediogiochi | 25 | 400 | 2 | 0,500 | 0,000 … 1,515 | 0,000 … 1,000 |
| 200 ms | Tattiche | 180 | 400 | 2 | 0,500 | 0,000 … 1,563 | 0,500 … 0,500 |

## Errori comuni

Il riferimento è la mossa libera di AlphaBeta rivalutata sul figlio. I casi contati sono la somma di perdite di almeno 100 cp per entrambi e matti favorevoli mancati da entrambi. Le colonne successive distinguono radici uniche, scelta identica ed esiti certi fra i casi contati.

Fuori dal totale sono indicati i matti contrari rispetto a un riferimento ordinario con perdita anche per l’altro metodo, le terne incerte e le coincidenze del riferimento con almeno una proposta. In quest’ultimo caso è impossibile che entrambe perdano rispetto al riferimento.

| Budget | Gruppo | N | ≥100 cp | Matto mancato | Totale | Radici | Uguali | Certi | Matto contrario | Terne incerte | Coincidenze |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 65.536 nodi | Totale | 400 | 11 | 0 | 11 | 11 | 11 | 0 | 0 | 0 | 320 |
| 65.536 nodi | Mediogiochi | 200 | 6 | 0 | 6 | 6 | 6 | 0 | 0 | 0 | 136 |
| 65.536 nodi | Tattiche | 200 | 5 | 0 | 5 | 5 | 5 | 0 | 0 | 0 | 184 |
| 50 ms | Totale | 800 | 22 | 0 | 22 | 11 | 22 | 0 | 0 | 0 | 635 |
| 50 ms | Mediogiochi | 400 | 12 | 0 | 12 | 6 | 12 | 0 | 0 | 0 | 269 |
| 50 ms | Tattiche | 400 | 10 | 0 | 10 | 5 | 10 | 0 | 0 | 0 | 366 |
| 200 ms | Totale | 800 | 4 | 0 | 4 | 2 | 4 | 0 | 0 | 0 | 726 |
| 200 ms | Mediogiochi | 400 | 2 | 0 | 2 | 1 | 2 | 0 | 0 | 0 | 336 |
| 200 ms | Tattiche | 400 | 2 | 0 | 2 | 1 | 2 | 0 | 0 | 0 | 390 |

Radici con almeno un errore comune tra tutti i budget 11 su 400. Il giudice ha eseguito 400 ricerche libere e 504 forzate, con un massimo di 4 per radice. Figli terminali 26, figli con reclamo 0, radici con reclamo 0.

## Accordo con la prima risposta Lichess

Una corrispondenza riguarda una singola mossa. Il riferimento si ripete per ciascuna replica. Nessun accordo entra nel saldo.

| Budget | N tattiche | P | S | Entrambi | Solo P | Solo S | Nessuno | Riferimento |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 65.536 nodi | 200 | 177 | 175 | 175 | 2 | 0 | 23 | 184 |
| 50 ms | 400 | 352 | 350 | 350 | 2 | 0 | 48 | 368 |
| 200 ms | 400 | 356 | 358 | 356 | 0 | 2 | 42 | 368 |

## Diagnostica

Medie dell’ultima profondità completa, dei nodi e dei millisecondi esterni. d128 conta le ricerche arrivate al limite di profondità. Mediana e P95 sono quantili empirici al rango superiore. Ogni ricerca con tempo esterno oltre il limite è uno sforamento. Una riserva ha profondità zero. Rif. conta gli accordi di mossa con AlphaBeta.

| Budget | Metodo | N | Prof. | Mediana prof. | d128 | Nodi | ms | Mediana | P95 | Max | Riserve | Oltre | Rif. |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 65.536 nodi | PVS | 400 | 5,200 | 5 | 0 | 65536,000 | 46,000 | 46,146 | 53,805 | 61,493 | 0 | 0 | 317 |
| 65.536 nodi | SogliaConferma | 400 | 13,140 | 5 | 26 | 61295,745 | 43,026 | 45,515 | 53,992 | 61,550 | 0 | 0 | 317 |
| 50 ms | PVS | 800 | 5,209 | 5 | 0 | 66219,500 | 47,050 | 47,048 | 47,066 | 47,343 | 0 | 0 | 626 |
| 50 ms | SogliaConferma | 800 | 13,129 | 5 | 52 | 61987,739 | 44,048 | 47,047 | 47,066 | 47,163 | 0 | 0 | 630 |
| 200 ms | PVS | 800 | 6,317 | 6 | 0 | 275014,514 | 197,067 | 197,064 | 197,092 | 197,145 | 0 | 0 | 710 |
| 200 ms | SogliaConferma | 800 | 14,170 | 6 | 52 | 257367,621 | 184,318 | 197,065 | 197,101 | 197,136 | 0 | 0 | 722 |

### Sole divergenze per profondità completata

Strati descrittivi a posteriori. Una differenza di profondità può dipendere dalla posizione e dal metodo.

| Budget | Profondità | Divergenze | F | D | Nulle | Incerte |
| --- | --- | --- | --- | --- | --- | --- |
| 65.536 nodi | S < P | 3 | 0 | 1 | 2 | 0 |
| 65.536 nodi | S > P | 6 | 1 | 1 | 4 | 0 |
| 50 ms | S < P | 7 | 0 | 2 | 5 | 0 |
| 50 ms | S > P | 15 | 5 | 0 | 10 | 0 |
| 200 ms | S < P | 4 | 0 | 0 | 4 | 0 |
| 200 ms | S > P | 16 | 4 | 0 | 10 | 2 |
