# R01-REV1 · Confronto con R01 · verifica

Manifesto SHA-256 `2463693e3580e792de31394af5f6b1342ae24db4e8a16cc55de2cc32e042beed`. Dati dal 2026-12-29T14:10:29.022Z al 2026-12-29T14:10:29.471Z.

| Fase | Righe verificate |
|---|---:|
| identity | 1 |
| edges | 16 |
| mate | 2 |

## Equivalenza

Nessuna divergenza sui livelli completati, sulla decisione o sui contatori. Il confronto riga per riga esclude solo il tempo e il picco di memoria del processo. Le somme riportano un binario per coppia.

| Modalità | Coppie | Livelli | Visite | In quiescenza | Uscite TT | Valutazioni | Domande |
|---|---:|---:|---:|---:|---:|---:|---:|
| PVS | 1 | 2 | 81 | 59 | 0 | 59 | 0 |

## Limiti e ripartenza

0 confronti con il comando precedente senza reinviare la posizione.

| Comando | Coppie | Livelli completi | Domande interrotte |
|---|---:|---:|---:|
| go nodes 0 | 4 | 0 | 0 |
| go nodes 1 | 4 | 0 | 0 |
| go nodes 4096 | 4 | 4 | 0 |
| go depth 2 | 4 | 2 | 0 |

- old · `go mate 1` rifiutato dopo 0.146 ms. Ripartenza a d2 con b1c3.
- new · `go mate 1` rifiutato dopo 0.182 ms. Ripartenza a d2 con b1c3.
