# P01-01 · confronto

Manifesto SHA-256 `c3f3e0adf4f00507ac66ec227122460375f7becec2ef4dafba621a2b4ca7df45`. Dati dal 2026-12-29T15:38:37.343Z al 2026-12-29T15:41:56.783Z.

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

- old · `go mate 1` rifiutato dopo 0.171 ms. Ripartenza a d2 con b1c3.
- new · `go mate 1` rifiutato dopo 0.128 ms. Ripartenza a d2 con b1c3.

## Prestazioni

5.120 ricerche cronometrate da `go` a `bestmove` su 320 FEN, 4 giri per configurazione. Tempi in millisecondi. La mediana è il punto medio dei due valori centrali per gruppi pari. Il p95 usa il rango superiore.

| Metodo | Binario | Ricerche | Totale | Mediana | p95 |
|---|---|---:|---:|---:|---:|
| PVS | Riferimento | 1.280 | 27.398,466 | 17,807 | 52,963 |
| PVS | Nuovo | 1.280 | 21.105,380 | 12,543 | 45,699 |
| SogliaConferma | Riferimento | 1.280 | 28.467,933 | 18,009 | 52,865 |
| SogliaConferma | Nuovo | 1.280 | 22.078,088 | 12,745 | 44,216 |

Le differenze sottraggono il riferimento dal nuovo binario a parità di metodo, FEN e giro. La variazione è 100 × (somma nuova − somma di riferimento) / somma di riferimento. Gli intervalli percentili al 95% usano 10.000 ricampionamenti appaiati per FEN con seme 123456789. Gli ID sono ordinati in ASCII. Ogni estrazione usa gli stessi indici per tutti i metodi, conserva i giri insieme e ricalcola il rapporto delle somme.

| Metodo | Δ totale | Variazione | IC 95% | Verdetto |
|---|---:|---:|---|---|
| PVS | -6.293,085 | -22,9688% | da -24,4415% a -21,5901% | superato |
| SogliaConferma | -6.389,846 | -22,4458% | da -23,8532% a -21,1099% | superato |

Il controllo è superato se l’estremo superiore non supera 0,0000%. Una regressione richiede l’estremo inferiore sopra il margine. Negli altri casi l’esito è inconcludente. La classificazione precede gli arrotondamenti.

| Metodo | Δ mediana / p95 | Ricerche − / = / + | Δ mediana / p95 per FEN | FEN − / = / + |
|---|---:|---:|---:|---:|
| PVS | -4,632 / -1,042 | 1.280 / 0 / 0 | -4,608 / -1,040 | 320 / 0 / 0 |
| SogliaConferma | -4,707 / -1,016 | 1.279 / 0 / 1 | -4,710 / -1,050 | 320 / 0 / 0 |

Per FEN si usa la media dei giri. I segni indicano un nuovo binario più rapido, uguale o più lento.

Picco di memoria residente del processo di riferimento 124,656 MiB (130.711.552 byte), del nuovo processo 124,633 MiB (130.686.976 byte). Ogni processo resta attivo fra più ricerche e metodi. Il picco riguarda il processo nel suo insieme e non si può attribuire a una singola ricerca.
