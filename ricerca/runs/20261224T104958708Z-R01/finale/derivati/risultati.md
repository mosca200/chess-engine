# R01 · finale

Manifesto SHA-256 `cb190a97aad49a2ec01eb07ee72f3e1040febf738d1fe24c438a2780155b1db7`. Dati dal 2026-12-24T17:07:36.528Z al 2026-12-24T17:13:28.040Z.

| Fase | Righe verificate |
|---|---:|
| identity | 2240 |
| trace | 28 |
| edges | 290 |
| mate | 2 |
| clocks | 1 |
| games | 1 |
| profile | 640 |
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

- old · `go mate 1` fermato dal controllo esterno dopo 255.866 ms. Ripartenza a d2 con b1c3.
- new · `go mate 1` rifiutato dopo 0.248 ms. Ripartenza a d2 con b1c3.

## Orologi reali

| Binario | Ricerche | Oltre il budget / a tempo | Oltre il 10% | Sforamento max ms | Stop max ms | Ready max ms | Ripartenze |
|---|---:|---:|---:|---:|---:|---:|---:|
| old | 24 | 0 / 12 | 0 | 0.000 | 0.280 | 0.224 | 4 |
| new | 24 | 0 / 12 | 0 | 0.000 | 0.649 | 0.328 | 4 |

## Partite di collaudo

Tutti i [PGN](partite.pgn) riletti. Nessun errore o timeout. Le partite verificano il banco.

| Turno | Bianco | Nero | Semimosse | Visite | Al limite / ricerche | Esito | Termine |
|---|---|---|---:|---:|---:|---|---|
| 1 | old | new | 125 | 495616 | 121 / 121 | 1-0 | matto |
| 2 | new | old | 125 | 495616 | 121 / 121 | 1-0 | matto |
| 3 | old | new | 99 | 389120 | 95 / 95 | 1-0 | matto |
| 4 | new | old | 99 | 389120 | 95 / 95 | 1-0 | matto |

- e2e4 e7e5 g1f3 b8c6 · 121 semimosse comuni dopo l’apertura. Linee identiche.
- d2d4 d7d5 c2c4 e7e6 · 95 semimosse comuni dopo l’apertura. Linee identiche.

[Profilo della quiescenza](profilo.md) su 640 ricerche in una sessione dedicata.

## Prestazioni

5.120 ricerche cronometrate da `go` a `bestmove` su 320 FEN, 4 giri per configurazione. Tempi in millisecondi. La mediana è il punto medio dei due valori centrali per gruppi pari. Il p95 usa il rango superiore.

| Metodo | Binario | Ricerche | Totale | Mediana | p95 |
|---|---|---:|---:|---:|---:|
| PVS | Riferimento | 1.280 | 40.176,767 | 26,029 | 76,592 |
| PVS | Nuovo | 1.280 | 37.296,062 | 23,666 | 72,932 |
| SogliaConferma | Riferimento | 1.280 | 41.763,153 | 26,045 | 77,673 |
| SogliaConferma | Nuovo | 1.280 | 38.723,558 | 23,792 | 73,835 |

Le differenze sottraggono il riferimento dal nuovo binario a parità di metodo, FEN e giro. La variazione è 100 × (somma nuova − somma di riferimento) / somma di riferimento. Gli intervalli percentili al 95% usano 10.000 ricampionamenti appaiati per FEN con seme 123456789. Gli ID sono ordinati in ASCII. Ogni estrazione usa gli stessi indici per tutti i metodi, conserva i giri insieme e ricalcola il rapporto delle somme.

| Metodo | Δ totale | Variazione | IC 95% | Verdetto |
|---|---:|---:|---|---|
| PVS | -2.880,705 | -7,1701% | da -8,0541% a -6,2704% | superato |
| SogliaConferma | -3.039,595 | -7,2782% | da -8,0351% a -6,5673% | superato |

Il controllo è superato se l’estremo superiore non supera +3,0000%. Una regressione richiede l’estremo inferiore sopra il margine. Negli altri casi l’esito è inconcludente. La classificazione precede gli arrotondamenti.

| Metodo | Δ mediana / p95 | Ricerche − / = / + | Δ mediana / p95 per FEN | FEN − / = / + |
|---|---:|---:|---:|---:|
| PVS | -1,965 / 0,758 | 1.185 / 0 / 95 | -1,950 / -0,113 | 309 / 0 / 11 |
| SogliaConferma | -1,994 / 0,550 | 1.172 / 0 / 108 | -1,934 / 0,321 | 301 / 0 / 19 |

Per FEN si usa la media dei giri. I segni indicano un nuovo binario più rapido, uguale o più lento.

Picco di memoria residente del processo di riferimento 124,641 MiB (130.695.168 byte), del nuovo processo 124,625 MiB (130.678.784 byte). Ogni processo resta attivo fra più ricerche e metodi. Il picco riguarda il processo nel suo insieme e non si può attribuire a una singola ricerca.
