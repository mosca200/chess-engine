# P01-03 · confronto

Manifesto SHA-256 `ceef8068508b891c9acaab0ba1ab4d81a27cc74b8dd9d03d06eb62bca24dc354`. Dati dal 2026-12-29T16:27:42.245Z al 2026-12-29T16:30:07.928Z.

| Fase | Righe verificate |
|---|---:|
| identity | 2240 |
| trace | 28 |
| edges | 290 |
| mate | 2 |
| warmup | 8 |
| time | 5120 |

## Equivalenza

Nessuna divergenza sui livelli completati, sulla decisione o sui contatori. Il confronto riga per riga esclude solo il tempo e il picco di memoria del processo. Le somme riportano un binario per coppia.

| Modalità | Coppie | Livelli | Visite | In quiescenza | Uscite TT | Valutazioni | Domande |
|---|---:|---:|---:|---:|---:|---:|---:|
| AlphaBeta | 320 | 1280 | 5541942 | 5071028 | 259497 | 4228692 | 0 |
| PVS | 320 | 1280 | 4448713 | 3975114 | 229947 | 3334877 | 0 |
| Soglia | 320 | 1280 | 4720500 | 4207298 | 280047 | 3527869 | 50401 |
| SogliaU3 | 320 | 1280 | 4721170 | 4207961 | 280016 | 3528748 | 50401 |
| SogliaConferma | 320 | 1280 | 4680059 | 4160379 | 282987 | 3488595 | 50648 |
| PVS+ | 320 | 1280 | 5039629 | 4566927 | 218674 | 3887137 | 0 |
| SogliaConferma+ | 320 | 1280 | 5202072 | 4670911 | 288399 | 3966199 | 51056 |

Tracce su 03SUf, 03eEH, 022Py, 02y4j. Coincidono 1400 candidate, 1734 domande e 34105 record di difesa.

## Limiti e ripartenza

56 confronti con il comando precedente senza reinviare la posizione.

| Comando | Coppie | Livelli completi | Domande interrotte |
|---|---:|---:|---:|
| go depth 5 | 56 | 280 | 0 |
| go nodes 0 | 56 | 0 | 0 |
| go nodes 1 | 56 | 0 | 0 |
| go nodes 4096 | 112 | 552 | 64 |
| go nodes 3 | 1 | 0 | 0 |
| go nodes 12 | 2 | 1 | 1 |
| go nodes 62 | 1 | 1 | 0 |
| go nodes 10 | 1 | 0 | 1 |
| go nodes 155 | 1 | 3 | 1 |
| go nodes 388 | 1 | 3 | 1 |
| go nodes 20 | 1 | 0 | 0 |
| go nodes 21 | 2 | 2 | 0 |

- old · `go mate 1` rifiutato dopo 0.195 ms. Ripartenza a d2 con b1c3.
- new · `go mate 1` rifiutato dopo 0.126 ms. Ripartenza a d2 con b1c3.

## Prestazioni

5.120 ricerche cronometrate da `go` a `bestmove` su 320 FEN, 4 giri per configurazione. Tempi in millisecondi. La mediana è il punto medio dei due valori centrali per gruppi pari. Il p95 usa il rango superiore.

| Metodo | Binario | Ricerche | Totale | Mediana | p95 |
|---|---|---:|---:|---:|---:|
| PVS | Riferimento | 1.280 | 21.164,748 | 12,515 | 45,459 |
| PVS | Nuovo | 1.280 | 13.637,451 | 8,096 | 28,814 |
| SogliaConferma | Riferimento | 1.280 | 22.147,032 | 12,793 | 44,911 |
| SogliaConferma | Nuovo | 1.280 | 14.282,116 | 8,294 | 28,582 |

Le differenze sottraggono il riferimento dal nuovo binario a parità di metodo, FEN e giro. La variazione è 100 × (somma nuova − somma di riferimento) / somma di riferimento. Gli intervalli percentili al 95% usano 10.000 ricampionamenti appaiati per FEN con seme 123456789. Gli ID sono ordinati in ASCII. Ogni estrazione usa gli stessi indici per tutti i metodi, conserva i giri insieme e ricalcola il rapporto delle somme.

| Metodo | Δ totale | Variazione | IC 95% | Verdetto |
|---|---:|---:|---|---|
| PVS | -7.527,297 | -35,5653% | da -35,9898% a -35,1358% | superato |
| SogliaConferma | -7.864,916 | -35,5123% | da -35,9068% a -35,1230% | superato |

Il controllo è superato se l’estremo superiore non supera 0,0000%. Una regressione richiede l’estremo inferiore sopra il margine. Negli altri casi l’esito è inconcludente. La classificazione precede gli arrotondamenti.

| Metodo | Δ mediana / p95 | Ricerche − / = / + | Δ mediana / p95 per FEN | FEN − / = / + |
|---|---:|---:|---:|---:|
| PVS | -4,480 / -1,202 | 1.280 / 0 / 0 | -4,469 / -1,144 | 320 / 0 / 0 |
| SogliaConferma | -4,520 / -1,147 | 1.280 / 0 / 0 | -4,496 / -1,156 | 320 / 0 / 0 |

Per FEN si usa la media dei giri. I segni indicano un nuovo binario più rapido, uguale o più lento.

Picco di memoria residente del processo di riferimento 124,664 MiB (130.719.744 byte), del nuovo processo 124,633 MiB (130.686.976 byte). Ogni processo resta attivo fra più ricerche e metodi. Il picco riguarda il processo nel suo insieme e non si può attribuire a una singola ricerca.
