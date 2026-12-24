# R01 · parita

Manifesto SHA-256 `05641ee7e134aeb2d0e377ef65d10382b15224418ceb5b43630d24c920a5d39b`. Dati dal 2026-12-24T16:35:18.605Z al 2026-12-24T16:38:04.876Z.

| Fase | Righe verificate |
|---|---:|
| identity | 2240 |
| trace | 28 |
| edges | 290 |
| mate | 2 |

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

- old · `go mate 1` fermato dal controllo esterno dopo 267.083 ms. Ripartenza a d2 con b1c3.
- new · `go mate 1` fermato dal controllo esterno dopo 258.810 ms. Ripartenza a d2 con b1c3.
