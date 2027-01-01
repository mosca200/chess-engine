# AUTO-11 · Classifiche e comportamento

[Rapporto](RAPPORTO.md) · [Regola di selezione](SELEZIONE.md) · [Finalisti](finalisti.json) · [Ricalcolo](VERIFICHE.md)

Ogni candidato riparte da zero punti e disputa 32 partite contro A e 32 contro C. Le righe sono ordinate secondo la regola di selezione congelata. La chiave abbreviata di spareggio mostra le prime otto cifre esadecimali. Le classifiche JSON contengono le chiavi complete.

Nei profili, i conteggi delle tre azioni comprendono solo i punti utili. La colonna ≠ A conta le decisioni diverse da quelle che A avrebbe preso sugli stessi segnali e con lo stesso saldo. Il residuo somma i saldi finali. Le medie includono anche i turni senza punto utile e le risposte riusate. A e C sono i riferimenti su tutti gli incontri fisici della generazione.

La diversità delle mosse si misura su 64 coppie di partite per ogni coppia di candidati. A parità di radice, colore e avversario si segue la storia comune fino alla prima mossa diversa inclusa. Si contano le azioni diverse su tutti i turni propri appaiati. Le ultime due colonne limitano il confronto ai turni con lo stesso saldo iniziale.

## Generazione 1

[Proposte e scarti](G1/popolazione.json) · [Calendario](G1/calendario.json) · [Selezione](G1/selezione.json) · [PGN](G1/partite.pgn.gz) · [Risposte UCI](G1/uci)

### Classifica comune

Genitore delle proposte [A](modelli/A.txt). Seme 3269806044. Tentativi scartati 0.

| Politica | Vinte | Patte | Perse | Contro A | Contro C | Punti | Spareggio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [G13](modelli/G13.txt) | 31 | 9 | 24 | 17,5 | 18 | **35,5** | `7ec0be9c` |
| [G12](modelli/G12.txt) | 29 | 5 | 30 | 14,5 | 17 | 31,5 | `22d90ffe` |
| [G14](modelli/G14.txt) | 29 | 4 | 31 | 15,5 | 15,5 | 31 | `b7e816a3` |
| [G11](modelli/G11.txt) | 27 | 5 | 32 | 14 | 15,5 | 29,5 | `acaa6c7d` |

### Distanze sulle 21.320 azioni di studio

Il minimo comprende genitore, A, eventuale uscente e proposte già accettate nello stesso gruppo. La soglia è 214.

| Figlio | Genitore | Tentativo | Dal genitore | Da A | Minimo | Firma abbreviata |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [G11](modelli/G11.txt) | A | 1 | 948 | 948 | 948 | `28224c96f8f4` |
| [G12](modelli/G12.txt) | A | 1 | 622 | 622 | 622 | `b24f06d663c2` |
| [G13](modelli/G13.txt) | A | 1 | 1.051 | 1.051 | 1.051 | `4236d766b648` |
| [G14](modelli/G14.txt) | A | 1 | 1.546 | 1.546 | 1.287 | `ad01a6ee37f7` |

### Turni, azioni e credito

| Politica | Turni | Senza punto | Arresti | Ordinarie | Estensioni | ≠ A | Nodi/turno | Residuo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 5.944 | 576 | 3.626 | 148 | 1.594 | 0 | 253.713,84 | 50.108.868 |
| C | 6.924 | 595 | 0 | 6.329 | 0 | — | 262.144,00 | 0 |
| G11 | 3.172 | 294 | 1.972 | 37 | 869 | 102 | 254.298,14 | 24.887.062 |
| G12 | 3.249 | 292 | 1.980 | 97 | 880 | 82 | 254.467,39 | 24.941.306 |
| G13 | 3.211 | 245 | 1.922 | 191 | 853 | 142 | 254.067,19 | 25.934.623 |
| G14 | 3.233 | 269 | 1.886 | 218 | 860 | 177 | 254.792,31 | 23.768.006 |

### Diversità delle mosse

| Coppia | Sequenze uguali | Sequenze diverse | Turni comuni | Azioni diverse | Saldi uguali | Mosse diverse a saldo uguale |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| G11–G12 | 41 | 23 | 2.294 | 214 | 1.386 | 8 |
| G11–G13 | 38 | 26 | 2.270 | 309 | 1.035 | 5 |
| G11–G14 | 39 | 25 | 2.497 | 302 | 1.286 | 3 |
| G12–G13 | 38 | 26 | 2.170 | 219 | 1.323 | 7 |
| G12–G14 | 41 | 23 | 2.350 | 269 | 1.214 | 5 |
| G13–G14 | 37 | 27 | 2.484 | 292 | 1.149 | 3 |

## Generazione 2

[Proposte e scarti](G2/popolazione.json) · [Calendario](G2/calendario.json) · [Selezione](G2/selezione.json) · [PGN](G2/partite.pgn.gz) · [Risposte UCI](G2/uci)

### Percorso E

Genitore delle proposte [G13](modelli/G13.txt). Uscente [G13](modelli/G13.txt). Seme 3671415110. Tentativi scartati 0.

| Politica | Vinte | Patte | Perse | Contro A | Contro C | Punti | Spareggio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [E22](modelli/E22.txt) | 25 | 13 | 26 | 15 | 16,5 | **31,5** | `1b72f476` |
| [E21](modelli/E21.txt) | 24 | 12 | 28 | 13 | 17 | 30 | `348fc07a` |
| [G13](modelli/G13.txt) | 23 | 14 | 27 | 14,5 | 15,5 | 30 | `7df1dbc5` |
| [E24](modelli/E24.txt) | 23 | 13 | 28 | 12,5 | 17 | 29,5 | `163b10e4` |
| [E23](modelli/E23.txt) | 22 | 13 | 29 | 12 | 16,5 | 28,5 | `213996a4` |

### Percorso R

Genitore delle proposte [A](modelli/A.txt). Uscente [G13](modelli/G13.txt). Seme 1659957200. Tentativi scartati 0.

| Politica | Vinte | Patte | Perse | Contro A | Contro C | Punti | Spareggio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [R22](modelli/R22.txt) | 25 | 12 | 27 | 15 | 16 | **31** | `4067bbe4` |
| [R21](modelli/R21.txt) | 26 | 10 | 28 | 14,5 | 16,5 | 31 | `eb18766b` |
| [G13](modelli/G13.txt) | 23 | 14 | 27 | 14,5 | 15,5 | 30 | `7df1dbc5` |
| [R24](modelli/R24.txt) | 21 | 13 | 30 | 12,5 | 15 | 27,5 | `bf54fa0a` |
| [R23](modelli/R23.txt) | 21 | 11 | 32 | 12 | 14,5 | 26,5 | `e805f876` |

### Distanze sulle 21.320 azioni di studio

Il minimo comprende genitore, A, eventuale uscente e proposte già accettate nello stesso gruppo. La soglia è 214.

| Figlio | Genitore | Tentativo | Dal genitore | Da A | Minimo | Firma abbreviata |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [E21](modelli/E21.txt) | G13 | 1 | 2.379 | 3.142 | 2.379 | `b01a2b580e81` |
| [E22](modelli/E22.txt) | G13 | 1 | 1.221 | 1.099 | 1.099 | `e5d2a43fab4f` |
| [E23](modelli/E23.txt) | G13 | 1 | 3.943 | 4.842 | 2.254 | `133d5bdc8d37` |
| [E24](modelli/E24.txt) | G13 | 1 | 1.980 | 1.562 | 1.562 | `ab180d6b0207` |
| [R21](modelli/R21.txt) | A | 1 | 1.062 | 1.062 | 770 | `d09809818d1d` |
| [R22](modelli/R22.txt) | A | 1 | 673 | 673 | 673 | `0ef768074cf9` |
| [R23](modelli/R23.txt) | A | 1 | 1.558 | 1.558 | 1.509 | `7ca01d85edb3` |
| [R24](modelli/R24.txt) | A | 1 | 2.085 | 2.085 | 1.410 | `889b3ad5040a` |

### Turni, azioni e credito

| Politica | Turni | Senza punto | Arresti | Ordinarie | Estensioni | ≠ A | Nodi/turno | Residuo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 15.444 | 1.415 | 9.406 | 529 | 4.094 | 0 | 254.539,92 | 117.437.356 |
| C | 15.801 | 1.359 | 0 | 14.442 | 0 | — | 262.127,72 | 257.290 |
| E21 | 3.467 | 337 | 1.809 | 523 | 798 | 451 | 253.842,09 | 28.782.723 |
| E22 | 3.475 | 335 | 2.117 | 133 | 890 | 155 | 253.101,49 | 31.422.719 |
| E23 | 3.487 | 292 | 1.652 | 784 | 759 | 809 | 252.956,71 | 32.036.069 |
| E24 | 3.544 | 329 | 2.188 | 113 | 914 | 279 | 250.873,47 | 39.942.767 |
| G13 | 3.429 | 341 | 1.990 | 232 | 866 | 164 | 253.624,86 | 29.212.147 |
| R21 | 3.358 | 345 | 1.955 | 221 | 837 | 167 | 253.333,89 | 29.584.366 |
| R22 | 3.349 | 316 | 2.116 | 41 | 876 | 95 | 252.769,54 | 31.395.074 |
| R23 | 3.335 | 300 | 2.077 | 39 | 919 | 231 | 254.294,52 | 26.178.009 |
| R24 | 3.775 | 338 | 2.113 | 394 | 930 | 362 | 254.125,87 | 30.268.429 |

### Diversità delle mosse

| Coppia | Sequenze uguali | Sequenze diverse | Turni comuni | Azioni diverse | Saldi uguali | Mosse diverse a saldo uguale |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| E21–E22 | 31 | 33 | 2.220 | 458 | 624 | 8 |
| E21–E23 | 45 | 19 | 2.653 | 434 | 695 | 5 |
| E21–E24 | 35 | 29 | 2.436 | 513 | 571 | 3 |
| E21–G13 | 42 | 22 | 2.699 | 443 | 838 | 3 |
| E21–R21 | 33 | 31 | 2.374 | 425 | 727 | 3 |
| E21–R22 | 39 | 25 | 2.642 | 602 | 716 | 0 |
| E21–R23 | 26 | 38 | 1.890 | 506 | 482 | 10 |
| E21–R24 | 35 | 29 | 2.432 | 368 | 826 | 3 |
| E22–E23 | 28 | 36 | 1.920 | 532 | 391 | 9 |
| E22–E24 | 25 | 39 | 1.915 | 305 | 596 | 13 |
| E22–G13 | 36 | 28 | 2.302 | 290 | 1.059 | 11 |
| E22–R21 | 37 | 27 | 2.526 | 328 | 1.220 | 11 |
| E22–R22 | 38 | 26 | 2.382 | 280 | 1.132 | 8 |
| E22–R23 | 35 | 29 | 2.241 | 286 | 1.169 | 6 |
| E22–R24 | 25 | 39 | 1.857 | 347 | 597 | 13 |
| E23–E24 | 35 | 29 | 2.618 | 696 | 519 | 1 |
| E23–G13 | 34 | 30 | 2.294 | 563 | 455 | 4 |
| E23–R21 | 31 | 33 | 2.120 | 506 | 428 | 4 |
| E23–R22 | 32 | 32 | 2.249 | 692 | 450 | 2 |
| E23–R23 | 22 | 42 | 1.644 | 535 | 356 | 9 |
| E23–R24 | 40 | 24 | 2.655 | 562 | 626 | 1 |
| E24–G13 | 29 | 35 | 2.163 | 352 | 808 | 8 |
| E24–R21 | 28 | 36 | 2.042 | 326 | 811 | 7 |
| E24–R22 | 34 | 30 | 2.343 | 319 | 1.018 | 7 |
| E24–R23 | 20 | 44 | 1.611 | 294 | 501 | 15 |
| E24–R24 | 38 | 26 | 2.872 | 477 | 987 | 1 |
| G13–R21 | 43 | 21 | 2.656 | 197 | 1.847 | 1 |
| G13–R22 | 47 | 17 | 2.897 | 443 | 1.135 | 3 |
| G13–R23 | 29 | 35 | 1.887 | 360 | 724 | 11 |
| G13–R24 | 35 | 29 | 2.270 | 282 | 1.058 | 6 |
| R21–R22 | 39 | 25 | 2.528 | 399 | 1.082 | 3 |
| R21–R23 | 29 | 35 | 1.966 | 358 | 868 | 13 |
| R21–R24 | 27 | 37 | 1.982 | 272 | 927 | 8 |
| R22–R23 | 33 | 31 | 1.989 | 295 | 643 | 10 |
| R22–R24 | 32 | 32 | 2.276 | 439 | 781 | 3 |
| R23–R24 | 19 | 45 | 1.575 | 396 | 467 | 15 |

## Generazione 3

[Proposte e scarti](G3/popolazione.json) · [Calendario](G3/calendario.json) · [Selezione](G3/selezione.json) · [PGN](G3/partite.pgn.gz) · [Risposte UCI](G3/uci)

### Percorso E

Genitore delle proposte [E22](modelli/E22.txt). Uscente [E22](modelli/E22.txt). Seme 1683689895. Tentativi scartati 0.

| Politica | Vinte | Patte | Perse | Contro A | Contro C | Punti | Spareggio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [E22](modelli/E22.txt) | 30 | 14 | 20 | 17 | 20 | **37** | `f5ee0d4e` |
| [E34](modelli/E34.txt) | 29 | 15 | 20 | 16 | 20,5 | 36,5 | `8d71ff93` |
| [E31](modelli/E31.txt) | 30 | 10 | 24 | 16 | 19 | 35 | `430ec2d1` |
| [E32](modelli/E32.txt) | 28 | 13 | 23 | 15,5 | 19 | 34,5 | `ff275a6a` |
| [E33](modelli/E33.txt) | 25 | 15 | 24 | 15,5 | 17 | 32,5 | `5bc32c49` |

### Percorso R

Genitore delle proposte [A](modelli/A.txt). Uscente [R22](modelli/R22.txt). Seme 959032239. Tentativi scartati 0.

| Politica | Vinte | Patte | Perse | Contro A | Contro C | Punti | Spareggio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [R32](modelli/R32.txt) | 32 | 16 | 16 | 20 | 20 | **40** | `21e493ff` |
| [R34](modelli/R34.txt) | 27 | 13 | 24 | 16 | 17,5 | 33,5 | `24c9d74b` |
| [R22](modelli/R22.txt) | 28 | 11 | 25 | 15 | 18,5 | 33,5 | `aec3a4d8` |
| [R33](modelli/R33.txt) | 27 | 12 | 25 | 15 | 18 | 33 | `b9d127cc` |
| [R31](modelli/R31.txt) | 25 | 14 | 25 | 15,5 | 16,5 | 32 | `5e457712` |

### Distanze sulle 21.320 azioni di studio

Il minimo comprende genitore, A, eventuale uscente e proposte già accettate nello stesso gruppo. La soglia è 214.

| Figlio | Genitore | Tentativo | Dal genitore | Da A | Minimo | Firma abbreviata |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [E31](modelli/E31.txt) | E22 | 1 | 638 | 1.250 | 638 | `30ef357c3f71` |
| [E32](modelli/E32.txt) | E22 | 1 | 599 | 1.414 | 599 | `919d38b6135a` |
| [E33](modelli/E33.txt) | E22 | 1 | 2.184 | 2.461 | 1.934 | `92c04f02bbf4` |
| [E34](modelli/E34.txt) | E22 | 1 | 950 | 952 | 950 | `c83d66d99827` |
| [R31](modelli/R31.txt) | A | 1 | 876 | 876 | 876 | `0208140b5eff` |
| [R32](modelli/R32.txt) | A | 1 | 1.619 | 1.619 | 1.387 | `db14d7c89e54` |
| [R33](modelli/R33.txt) | A | 1 | 2.190 | 2.190 | 1.819 | `d80a4c4eb67f` |
| [R34](modelli/R34.txt) | A | 1 | 1.066 | 1.066 | 643 | `6a8ede62e0d6` |

### Turni, azioni e credito

| Politica | Turni | Senza punto | Arresti | Ordinarie | Estensioni | ≠ A | Nodi/turno | Residuo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 18.347 | 1.814 | 11.145 | 456 | 4.932 | 0 | 254.635,88 | 137.751.561 |
| C | 17.131 | 1.832 | 0 | 15.299 | 0 | — | 262.144,00 | 0 |
| E22 | 3.509 | 336 | 2.102 | 148 | 923 | 166 | 256.024,05 | 21.474.892 |
| E31 | 3.460 | 365 | 2.089 | 96 | 910 | 193 | 255.250,19 | 23.852.589 |
| E32 | 3.389 | 327 | 1.999 | 184 | 879 | 220 | 255.014,95 | 24.160.356 |
| E33 | 3.658 | 375 | 2.011 | 392 | 880 | 376 | 254.666,80 | 27.351.599 |
| E34 | 3.571 | 347 | 2.213 | 53 | 958 | 132 | 255.234,68 | 24.673.192 |
| R22 | 3.565 | 358 | 2.210 | 28 | 969 | 96 | 255.051,45 | 25.284.954 |
| R31 | 3.562 | 345 | 2.125 | 154 | 938 | 133 | 255.101,39 | 25.085.769 |
| R32 | 3.638 | 359 | 2.270 | 50 | 959 | 343 | 253.186,14 | 32.588.677 |
| R33 | 3.596 | 331 | 2.200 | 83 | 982 | 307 | 255.348,78 | 24.435.628 |
| R34 | 3.557 | 337 | 2.126 | 156 | 938 | 170 | 255.006,98 | 25.386.366 |

### Diversità delle mosse

| Coppia | Sequenze uguali | Sequenze diverse | Turni comuni | Azioni diverse | Saldi uguali | Mosse diverse a saldo uguale |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| E22–E31 | 49 | 15 | 2.953 | 237 | 1.819 | 4 |
| E22–E32 | 44 | 20 | 2.860 | 166 | 1.852 | 1 |
| E22–E33 | 40 | 24 | 2.666 | 424 | 865 | 0 |
| E22–E34 | 41 | 23 | 2.934 | 301 | 1.553 | 0 |
| E22–R22 | 35 | 29 | 2.679 | 363 | 1.132 | 3 |
| E22–R31 | 39 | 25 | 2.893 | 294 | 1.472 | 4 |
| E22–R32 | 34 | 30 | 2.343 | 347 | 751 | 8 |
| E22–R33 | 34 | 30 | 2.450 | 376 | 918 | 0 |
| E22–R34 | 43 | 21 | 2.918 | 287 | 1.381 | 2 |
| E31–E32 | 46 | 18 | 2.867 | 229 | 1.705 | 2 |
| E31–E33 | 37 | 27 | 2.500 | 432 | 830 | 3 |
| E31–E34 | 44 | 20 | 2.908 | 287 | 1.367 | 2 |
| E31–R22 | 34 | 30 | 2.780 | 385 | 1.090 | 2 |
| E31–R31 | 38 | 26 | 2.810 | 353 | 1.225 | 7 |
| E31–R32 | 31 | 33 | 2.345 | 336 | 716 | 7 |
| E31–R33 | 33 | 31 | 2.465 | 356 | 1.008 | 0 |
| E31–R34 | 42 | 22 | 2.780 | 343 | 1.237 | 5 |
| E32–E33 | 41 | 23 | 2.596 | 382 | 979 | 4 |
| E32–E34 | 40 | 24 | 2.858 | 317 | 1.290 | 0 |
| E32–R22 | 37 | 27 | 2.673 | 398 | 990 | 2 |
| E32–R31 | 47 | 17 | 2.898 | 284 | 1.560 | 5 |
| E32–R32 | 27 | 37 | 2.098 | 342 | 642 | 5 |
| E32–R33 | 36 | 28 | 2.471 | 362 | 1.051 | 0 |
| E32–R34 | 43 | 21 | 2.828 | 274 | 1.440 | 3 |
| E33–E34 | 38 | 26 | 2.630 | 455 | 855 | 0 |
| E33–R22 | 38 | 26 | 2.578 | 512 | 826 | 0 |
| E33–R31 | 44 | 20 | 2.814 | 436 | 1.061 | 0 |
| E33–R32 | 30 | 34 | 2.348 | 432 | 637 | 4 |
| E33–R33 | 31 | 33 | 2.299 | 492 | 728 | 1 |
| E33–R34 | 44 | 20 | 2.849 | 439 | 1.032 | 0 |
| E34–R22 | 43 | 21 | 2.807 | 231 | 1.680 | 3 |
| E34–R31 | 39 | 25 | 2.887 | 352 | 1.245 | 3 |
| E34–R32 | 31 | 33 | 2.218 | 246 | 886 | 8 |
| E34–R33 | 36 | 28 | 2.455 | 383 | 861 | 0 |
| E34–R34 | 44 | 20 | 2.960 | 383 | 1.291 | 1 |
| R22–R31 | 41 | 23 | 2.818 | 348 | 1.267 | 1 |
| R22–R32 | 33 | 31 | 2.313 | 250 | 1.066 | 8 |
| R22–R33 | 35 | 29 | 2.447 | 394 | 777 | 0 |
| R22–R34 | 37 | 27 | 2.665 | 363 | 1.114 | 2 |
| R31–R32 | 27 | 37 | 2.245 | 351 | 747 | 5 |
| R31–R33 | 35 | 29 | 2.493 | 359 | 950 | 3 |
| R31–R34 | 50 | 14 | 3.186 | 238 | 2.078 | 2 |
| R32–R33 | 29 | 35 | 2.210 | 395 | 603 | 2 |
| R32–R34 | 31 | 33 | 2.320 | 376 | 743 | 5 |
| R33–R34 | 36 | 28 | 2.504 | 372 | 939 | 3 |
