# T02-01C · Confronto a parità di risorse

**Soglia meno PVS a 50 ms** · -0,0135 semimosse in media, IC 95% da -0,0479 a +0,0208. Saldo inconcludente.

320 posizioni e 7.680 ricerche. Ogni modalità ha una prova per budget di nodi e tre repliche per durata. Le riserve contano come profondità zero.

## Profondità completata

Ogni posizione pesa una volta. Si calcola prima la media delle differenze fra repliche appaiate. I segni + / = / − contano le posizioni in cui la somma intera delle differenze è positiva, nulla o negativa. Gli intervalli che comprendono zero danno un risultato inconcludente.

Bootstrap percentile con 10.000 ricampionamenti con rimpiazzo delle posizioni in ciascun gruppo, tenendo insieme le repliche. ID in ordine ASCII, Mulberry32 con seme 123456789 per ciascun confronto. Quantili empirici al 2,5% e 97,5% con rango arrotondato per eccesso. I confronti secondari sono descrittivi.

| Gruppo | Budget | A − B | Posizioni | Media A | Media B | Δ medio | IC 95% | + / = / − |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | 50 ms | Soglia − PVS | 320 | 3,9896 | 4,0031 | -0,0135 | -0,0479 a +0,0208 | 26 / 264 / 30 |
| Totale | 50 ms | Soglia − AlphaBeta | 320 | 3,9896 | 3,9271 | +0,0625 | +0,0229 a +0,1042 | 46 / 248 / 26 |
| Totale | 50 ms | PVS − AlphaBeta | 320 | 4,0031 | 3,9271 | +0,0760 | +0,0479 a +0,1073 | 40 / 272 / 8 |
| Totale | 200 ms | Soglia − PVS | 320 | 5,0792 | 5,0729 | +0,0063 | -0,0198 a +0,0323 | 27 / 269 / 24 |
| Totale | 200 ms | Soglia − AlphaBeta | 320 | 5,0792 | 5,0083 | +0,0708 | +0,0385 a +0,1042 | 48 / 258 / 14 |
| Totale | 200 ms | PVS − AlphaBeta | 320 | 5,0729 | 5,0083 | +0,0646 | +0,0406 a +0,0896 | 37 / 277 / 6 |
| Totale | 1.024 nodi | Soglia − PVS | 320 | 1,8000 | 1,7875 | +0,0125 | -0,0281 a +0,0531 | 20 / 282 / 18 |
| Totale | 1.024 nodi | Soglia − AlphaBeta | 320 | 1,8000 | 1,7000 | +0,1000 | +0,0531 a +0,1469 | 41 / 267 / 12 |
| Totale | 1.024 nodi | PVS − AlphaBeta | 320 | 1,7875 | 1,7000 | +0,0875 | +0,0563 a +0,1219 | 30 / 288 / 2 |
| Totale | 4.096 nodi | Soglia − PVS | 320 | 2,8750 | 2,8563 | +0,0188 | -0,0188 a +0,0563 | 22 / 282 / 16 |
| Totale | 4.096 nodi | Soglia − AlphaBeta | 320 | 2,8750 | 2,7313 | +0,1438 | +0,0969 a +0,1906 | 56 / 254 / 10 |
| Totale | 4.096 nodi | PVS − AlphaBeta | 320 | 2,8563 | 2,7313 | +0,1250 | +0,0875 a +0,1656 | 40 / 279 / 1 |
| Brevi | 50 ms | Soglia − PVS | 160 | 3,9646 | 4,0042 | -0,0396 | -0,0896 a +0,0083 | 11 / 131 / 18 |
| Brevi | 50 ms | Soglia − AlphaBeta | 160 | 3,9646 | 3,9292 | +0,0354 | -0,0208 a +0,0938 | 20 / 125 / 15 |
| Brevi | 50 ms | PVS − AlphaBeta | 160 | 4,0042 | 3,9292 | +0,0750 | +0,0396 a +0,1146 | 19 / 139 / 2 |
| Brevi | 200 ms | Soglia − PVS | 160 | 5,0500 | 5,0417 | +0,0083 | -0,0292 a +0,0479 | 13 / 135 / 12 |
| Brevi | 200 ms | Soglia − AlphaBeta | 160 | 5,0500 | 4,9896 | +0,0604 | +0,0229 a +0,1021 | 19 / 138 / 3 |
| Brevi | 200 ms | PVS − AlphaBeta | 160 | 5,0417 | 4,9896 | +0,0521 | +0,0208 a +0,0875 | 15 / 141 / 4 |
| Brevi | 1.024 nodi | Soglia − PVS | 160 | 1,8375 | 1,8000 | +0,0375 | -0,0250 a +0,1063 | 13 / 138 / 9 |
| Brevi | 1.024 nodi | Soglia − AlphaBeta | 160 | 1,8375 | 1,7250 | +0,1125 | +0,0438 a +0,1813 | 22 / 132 / 6 |
| Brevi | 1.024 nodi | PVS − AlphaBeta | 160 | 1,8000 | 1,7250 | +0,0750 | +0,0313 a +0,1250 | 14 / 144 / 2 |
| Brevi | 4.096 nodi | Soglia − PVS | 160 | 2,8813 | 2,8875 | -0,0063 | -0,0563 a +0,0438 | 8 / 143 / 9 |
| Brevi | 4.096 nodi | Soglia − AlphaBeta | 160 | 2,8813 | 2,7563 | +0,1250 | +0,0625 a +0,1875 | 25 / 130 / 5 |
| Brevi | 4.096 nodi | PVS − AlphaBeta | 160 | 2,8875 | 2,7563 | +0,1313 | +0,0813 a +0,1875 | 20 / 140 / 0 |
| Lunghe | 50 ms | Soglia − PVS | 160 | 4,0146 | 4,0021 | +0,0125 | -0,0333 a +0,0583 | 15 / 133 / 12 |
| Lunghe | 50 ms | Soglia − AlphaBeta | 160 | 4,0146 | 3,9250 | +0,0896 | +0,0333 a +0,1500 | 26 / 123 / 11 |
| Lunghe | 50 ms | PVS − AlphaBeta | 160 | 4,0021 | 3,9250 | +0,0771 | +0,0333 a +0,1250 | 21 / 133 / 6 |
| Lunghe | 200 ms | Soglia − PVS | 160 | 5,1083 | 5,1042 | +0,0042 | -0,0313 a +0,0396 | 14 / 134 / 12 |
| Lunghe | 200 ms | Soglia − AlphaBeta | 160 | 5,1083 | 5,0271 | +0,0813 | +0,0292 a +0,1333 | 29 / 120 / 11 |
| Lunghe | 200 ms | PVS − AlphaBeta | 160 | 5,1042 | 5,0271 | +0,0771 | +0,0438 a +0,1167 | 22 / 136 / 2 |
| Lunghe | 1.024 nodi | Soglia − PVS | 160 | 1,7625 | 1,7750 | -0,0125 | -0,0625 a +0,0375 | 7 / 144 / 9 |
| Lunghe | 1.024 nodi | Soglia − AlphaBeta | 160 | 1,7625 | 1,6750 | +0,0875 | +0,0250 a +0,1500 | 19 / 135 / 6 |
| Lunghe | 1.024 nodi | PVS − AlphaBeta | 160 | 1,7750 | 1,6750 | +0,1000 | +0,0563 a +0,1500 | 16 / 144 / 0 |
| Lunghe | 4.096 nodi | Soglia − PVS | 160 | 2,8688 | 2,8250 | +0,0438 | -0,0125 a +0,1000 | 14 / 139 / 7 |
| Lunghe | 4.096 nodi | Soglia − AlphaBeta | 160 | 2,8688 | 2,7063 | +0,1625 | +0,0938 a +0,2313 | 31 / 124 / 5 |
| Lunghe | 4.096 nodi | PVS − AlphaBeta | 160 | 2,8250 | 2,7063 | +0,1188 | +0,0688 a +0,1750 | 20 / 139 / 1 |

## Visite per completare lo stesso livello

A budget fisso ogni unità è una posizione con la stessa replica per A e B. Nelle righe **FEN uniche** ciascuna posizione conta una volta su tutte le prove. Per ogni metodo si usa la prima occorrenza del livello raggiunto, anche se in budget diversi, verificando che il numero di visite sia riproducibile.

Per ogni metodo si riportano le unità incluse ed escluse. Entrambi, solo A, solo B e nessuno ripartiscono tutte le unità. Le visite e i rapporti usano soltanto le unità raggiunte da entrambi. Le colonne − / = / + contano le coppie in cui A usa meno, altrettante o più visite di B. Si legge il cumulativo del solo livello richiesto. Σ indica il rapporto delle somme, G la media geometrica dei rapporti individuali A/B. Sotto 1 il metodo A usa meno visite. Il trattino indica che manca una coppia confrontabile.

### Totale

| Budget | A / B | Livello | A incl. / escl. | B incl. / escl. | Entrambi | Solo A / solo B | Nessuno | Visite A / B | Σ | G | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 50 ms | Soglia / PVS | 2 | 960 / 0 | 959 / 1 | 959 | 1 / 0 | 0 | 869.624 / 887.580 | 0,9798 | 0,9586 | 650 / 9 / 300 |
| 50 ms | Soglia / PVS | 3 | 959 / 1 | 959 / 1 | 958 | 1 / 1 | 0 | 3.125.483 / 3.183.099 | 0,9819 | 0,9668 | 685 / 3 / 270 |
| 50 ms | Soglia / PVS | 4 | 760 / 200 | 790 / 170 | 737 | 23 / 53 | 147 | 7.059.546 / 6.919.746 | 1,0202 | 1,0098 | 450 / 0 / 287 |
| 50 ms | Soglia / AlphaBeta | 2 | 960 / 0 | 959 / 1 | 959 | 1 / 0 | 0 | 870.007 / 1.139.394 | 0,7636 | 0,8333 | 752 / 3 / 204 |
| 50 ms | Soglia / AlphaBeta | 3 | 959 / 1 | 953 / 7 | 952 | 7 / 1 | 0 | 3.039.317 / 3.506.479 | 0,8668 | 0,8745 | 769 / 3 / 180 |
| 50 ms | Soglia / AlphaBeta | 4 | 760 / 200 | 738 / 222 | 697 | 63 / 41 | 159 | 6.359.957 / 7.008.565 | 0,9075 | 0,9120 | 535 / 0 / 162 |
| 50 ms | PVS / AlphaBeta | 2 | 959 / 1 | 959 / 1 | 958 | 1 / 1 | 0 | 885.595 / 1.131.034 | 0,7830 | 0,8703 | 635 / 78 / 245 |
| 50 ms | PVS / AlphaBeta | 3 | 959 / 1 | 953 / 7 | 952 | 7 / 1 | 0 | 3.070.719 / 3.504.370 | 0,8763 | 0,9036 | 740 / 27 / 185 |
| 50 ms | PVS / AlphaBeta | 4 | 790 / 170 | 738 / 222 | 728 | 62 / 10 | 160 | 6.630.166 / 7.474.320 | 0,8871 | 0,9027 | 654 / 9 / 65 |
| 200 ms | Soglia / PVS | 2 | 960 / 0 | 960 / 0 | 960 | 0 / 0 | 0 | 871.737 / 889.800 | 0,9797 | 0,9585 | 651 / 9 / 300 |
| 200 ms | Soglia / PVS | 3 | 960 / 0 | 960 / 0 | 960 | 0 / 0 | 0 | 3.137.763 / 3.196.170 | 0,9817 | 0,9667 | 687 / 3 / 270 |
| 200 ms | Soglia / PVS | 4 | 959 / 1 | 960 / 0 | 959 | 0 / 1 | 0 | 14.057.681 / 13.275.794 | 1,0589 | 1,0381 | 561 / 0 / 398 |
| 200 ms | Soglia / AlphaBeta | 2 | 960 / 0 | 960 / 0 | 960 | 0 / 0 | 0 | 871.737 / 1.141.284 | 0,7638 | 0,8333 | 753 / 3 / 204 |
| 200 ms | Soglia / AlphaBeta | 3 | 960 / 0 | 960 / 0 | 960 | 0 / 0 | 0 | 3.137.763 / 3.687.960 | 0,8508 | 0,8712 | 777 / 3 / 180 |
| 200 ms | Soglia / AlphaBeta | 4 | 959 / 1 | 950 / 10 | 950 | 9 / 0 | 1 | 13.480.061 / 15.491.400 | 0,8702 | 0,9017 | 716 / 0 / 234 |
| 200 ms | PVS / AlphaBeta | 2 | 960 / 0 | 960 / 0 | 960 | 0 / 0 | 0 | 889.800 / 1.141.284 | 0,7796 | 0,8694 | 636 / 78 / 246 |
| 200 ms | PVS / AlphaBeta | 3 | 960 / 0 | 960 / 0 | 960 | 0 / 0 | 0 | 3.196.170 / 3.687.960 | 0,8666 | 0,9012 | 747 / 27 / 186 |
| 200 ms | PVS / AlphaBeta | 4 | 960 / 0 | 950 / 10 | 950 | 10 / 0 | 0 | 12.740.837 / 15.491.400 | 0,8224 | 0,8686 | 869 / 9 / 72 |
| 1.024 nodi | Soglia / PVS | 2 | 235 / 85 | 237 / 83 | 223 | 12 / 14 | 71 | 108.210 / 118.765 | 0,9111 | 0,9073 | 161 / 3 / 59 |
| 1.024 nodi | Soglia / PVS | 3 | 26 / 294 | 22 / 298 | 20 | 6 / 2 | 292 | 11.814 / 14.585 | 0,8100 | 0,7647 | 17 / 0 / 3 |
| 1.024 nodi | Soglia / PVS | 4 | 0 / 320 | 0 / 320 | 0 | 0 / 0 | 320 | 0 / 0 | — | — | 0 / 0 / 0 |
| 1.024 nodi | Soglia / AlphaBeta | 2 | 235 / 85 | 215 / 105 | 205 | 30 / 10 | 75 | 92.735 / 109.607 | 0,8461 | 0,8528 | 160 / 1 / 44 |
| 1.024 nodi | Soglia / AlphaBeta | 3 | 26 / 294 | 19 / 301 | 18 | 8 / 1 | 293 | 10.155 / 13.070 | 0,7770 | 0,7331 | 15 / 1 / 2 |
| 1.024 nodi | Soglia / AlphaBeta | 4 | 0 / 320 | 0 / 320 | 0 | 0 / 0 | 320 | 0 / 0 | — | — | 0 / 0 / 0 |
| 1.024 nodi | PVS / AlphaBeta | 2 | 237 / 83 | 215 / 105 | 214 | 23 / 1 | 82 | 107.073 / 113.933 | 0,9398 | 0,9464 | 118 / 26 / 70 |
| 1.024 nodi | PVS / AlphaBeta | 3 | 22 / 298 | 19 / 301 | 19 | 3 / 0 | 298 | 13.243 / 13.494 | 0,9814 | 0,9758 | 13 / 3 / 3 |
| 1.024 nodi | PVS / AlphaBeta | 4 | 0 / 320 | 0 / 320 | 0 | 0 / 0 | 320 | 0 / 0 | — | — | 0 / 0 / 0 |
| 4.096 nodi | Soglia / PVS | 2 | 317 / 3 | 315 / 5 | 314 | 3 / 1 | 2 | 262.627 / 262.267 | 1,0014 | 0,9618 | 212 / 3 / 99 |
| 4.096 nodi | Soglia / PVS | 3 | 252 / 68 | 252 / 68 | 240 | 12 / 12 | 56 | 512.145 / 530.598 | 0,9652 | 0,9526 | 184 / 1 / 55 |
| 4.096 nodi | Soglia / PVS | 4 | 31 / 289 | 27 / 293 | 24 | 7 / 3 | 286 | 61.725 / 63.556 | 0,9712 | 0,9459 | 17 / 0 / 7 |
| 4.096 nodi | Soglia / AlphaBeta | 2 | 317 / 3 | 308 / 12 | 308 | 9 / 0 | 3 | 247.855 / 297.578 | 0,8329 | 0,8499 | 239 / 1 / 68 |
| 4.096 nodi | Soglia / AlphaBeta | 3 | 252 / 68 | 224 / 96 | 216 | 36 / 8 | 60 | 433.696 / 477.487 | 0,9083 | 0,8962 | 174 / 1 / 41 |
| 4.096 nodi | Soglia / AlphaBeta | 4 | 31 / 289 | 22 / 298 | 20 | 11 / 2 | 287 | 48.934 / 52.187 | 0,9377 | 0,9123 | 14 / 0 / 6 |
| 4.096 nodi | PVS / AlphaBeta | 2 | 315 / 5 | 308 / 12 | 308 | 7 / 0 | 5 | 246.542 / 297.578 | 0,8285 | 0,8832 | 201 / 26 / 81 |
| 4.096 nodi | PVS / AlphaBeta | 3 | 252 / 68 | 224 / 96 | 223 | 29 / 1 | 67 | 465.611 / 499.954 | 0,9313 | 0,9357 | 162 / 9 / 52 |
| 4.096 nodi | PVS / AlphaBeta | 4 | 27 / 293 | 22 / 298 | 22 | 5 / 0 | 293 | 56.575 / 59.159 | 0,9563 | 0,9606 | 17 / 2 / 3 |
| FEN uniche | Soglia / PVS | 2 | 320 / 0 | 320 / 0 | 320 | 0 / 0 | 0 | 290.579 / 296.600 | 0,9797 | 0,9585 | 217 / 3 / 100 |
| FEN uniche | Soglia / PVS | 3 | 320 / 0 | 320 / 0 | 320 | 0 / 0 | 0 | 1.045.921 / 1.065.390 | 0,9817 | 0,9667 | 229 / 1 / 90 |
| FEN uniche | Soglia / PVS | 4 | 320 / 0 | 320 / 0 | 320 | 0 / 0 | 0 | 4.720.500 / 4.448.713 | 1,0611 | 1,0385 | 187 / 0 / 133 |
| FEN uniche | Soglia / AlphaBeta | 2 | 320 / 0 | 320 / 0 | 320 | 0 / 0 | 0 | 290.579 / 380.428 | 0,7638 | 0,8333 | 251 / 1 / 68 |
| FEN uniche | Soglia / AlphaBeta | 3 | 320 / 0 | 320 / 0 | 320 | 0 / 0 | 0 | 1.045.921 / 1.229.320 | 0,8508 | 0,8712 | 259 / 1 / 60 |
| FEN uniche | Soglia / AlphaBeta | 4 | 320 / 0 | 317 / 3 | 317 | 3 / 0 | 0 | 4.507.395 / 5.194.080 | 0,8678 | 0,9010 | 239 / 0 / 78 |
| FEN uniche | PVS / AlphaBeta | 2 | 320 / 0 | 320 / 0 | 320 | 0 / 0 | 0 | 296.600 / 380.428 | 0,7796 | 0,8694 | 212 / 26 / 82 |
| FEN uniche | PVS / AlphaBeta | 3 | 320 / 0 | 320 / 0 | 320 | 0 / 0 | 0 | 1.065.390 / 1.229.320 | 0,8666 | 0,9012 | 249 / 9 / 62 |
| FEN uniche | PVS / AlphaBeta | 4 | 320 / 0 | 317 / 3 | 317 | 3 / 0 | 0 | 4.262.172 / 5.194.080 | 0,8206 | 0,8681 | 290 / 3 / 24 |

### Brevi

| Budget | A / B | Livello | A incl. / escl. | B incl. / escl. | Entrambi | Solo A / solo B | Nessuno | Visite A / B | Σ | G | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 50 ms | Soglia / PVS | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 448.377 / 447.438 | 1,0021 | 0,9748 | 324 / 0 / 156 |
| 50 ms | Soglia / PVS | 3 | 479 / 1 | 480 / 0 | 479 | 0 / 1 | 0 | 1.579.141 / 1.531.578 | 1,0311 | 0,9891 | 335 / 0 / 144 |
| 50 ms | Soglia / PVS | 4 | 374 / 106 | 398 / 82 | 367 | 7 / 31 | 75 | 3.507.650 / 3.437.963 | 1,0203 | 1,0085 | 226 / 0 / 141 |
| 50 ms | Soglia / AlphaBeta | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 448.377 / 610.215 | 0,7348 | 0,8243 | 384 / 0 / 96 |
| 50 ms | Soglia / AlphaBeta | 3 | 479 / 1 | 477 / 3 | 476 | 3 / 1 | 0 | 1.553.638 / 1.770.813 | 0,8774 | 0,8862 | 383 / 3 / 90 |
| 50 ms | Soglia / AlphaBeta | 4 | 374 / 106 | 370 / 110 | 345 | 29 / 25 | 81 | 3.135.606 / 3.458.470 | 0,9066 | 0,9167 | 264 / 0 / 81 |
| 50 ms | PVS / AlphaBeta | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 447.438 / 610.215 | 0,7332 | 0,8457 | 324 / 45 / 111 |
| 50 ms | PVS / AlphaBeta | 3 | 480 / 0 | 477 / 3 | 477 | 3 / 0 | 0 | 1.502.364 / 1.781.058 | 0,8435 | 0,8936 | 384 / 12 / 81 |
| 50 ms | PVS / AlphaBeta | 4 | 398 / 82 | 370 / 110 | 367 | 31 / 3 | 79 | 3.366.219 / 3.788.039 | 0,8886 | 0,9093 | 329 / 6 / 32 |
| 200 ms | Soglia / PVS | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 448.377 / 447.438 | 1,0021 | 0,9748 | 324 / 0 / 156 |
| 200 ms | Soglia / PVS | 3 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 1.586.877 / 1.539.705 | 1,0306 | 0,9890 | 336 / 0 / 144 |
| 200 ms | Soglia / PVS | 4 | 479 / 1 | 480 / 0 | 479 | 0 / 1 | 0 | 7.148.015 / 6.691.082 | 1,0683 | 1,0440 | 276 / 0 / 203 |
| 200 ms | Soglia / AlphaBeta | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 448.377 / 610.215 | 0,7348 | 0,8243 | 384 / 0 / 96 |
| 200 ms | Soglia / AlphaBeta | 3 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 1.586.877 / 1.846.515 | 0,8594 | 0,8814 | 387 / 3 / 90 |
| 200 ms | Soglia / AlphaBeta | 4 | 479 / 1 | 473 / 7 | 473 | 6 / 0 | 1 | 6.756.965 / 7.932.189 | 0,8518 | 0,9004 | 359 / 0 / 114 |
| 200 ms | PVS / AlphaBeta | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 447.438 / 610.215 | 0,7332 | 0,8457 | 324 / 45 / 111 |
| 200 ms | PVS / AlphaBeta | 3 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 1.539.705 / 1.846.515 | 0,8338 | 0,8911 | 387 / 12 / 81 |
| 200 ms | PVS / AlphaBeta | 4 | 480 / 0 | 473 / 7 | 473 | 7 / 0 | 0 | 6.369.011 / 7.932.189 | 0,8029 | 0,8635 | 434 / 6 / 33 |
| 1.024 nodi | Soglia / PVS | 2 | 119 / 41 | 118 / 42 | 111 | 8 / 7 | 34 | 50.999 / 55.665 | 0,9162 | 0,9234 | 82 / 0 / 29 |
| 1.024 nodi | Soglia / PVS | 3 | 17 / 143 | 14 / 146 | 13 | 4 / 1 | 142 | 8.192 / 9.646 | 0,8493 | 0,8239 | 10 / 0 / 3 |
| 1.024 nodi | Soglia / PVS | 4 | 0 / 160 | 0 / 160 | 0 | 0 / 0 | 160 | 0 / 0 | — | — | 0 / 0 / 0 |
| 1.024 nodi | Soglia / AlphaBeta | 2 | 119 / 41 | 107 / 53 | 103 | 16 / 4 | 37 | 43.896 / 52.251 | 0,8401 | 0,8554 | 82 / 0 / 21 |
| 1.024 nodi | Soglia / AlphaBeta | 3 | 17 / 143 | 13 / 147 | 12 | 5 / 1 | 142 | 7.281 / 8.766 | 0,8306 | 0,8050 | 9 / 1 / 2 |
| 1.024 nodi | Soglia / AlphaBeta | 4 | 0 / 160 | 0 / 160 | 0 | 0 / 0 | 160 | 0 / 0 | — | — | 0 / 0 / 0 |
| 1.024 nodi | PVS / AlphaBeta | 2 | 118 / 42 | 107 / 53 | 106 | 12 / 1 | 41 | 49.755 / 53.337 | 0,9328 | 0,9352 | 56 / 15 / 35 |
| 1.024 nodi | PVS / AlphaBeta | 3 | 14 / 146 | 13 / 147 | 13 | 1 / 0 | 146 | 9.069 / 9.190 | 0,9868 | 0,9769 | 8 / 3 / 2 |
| 1.024 nodi | PVS / AlphaBeta | 4 | 0 / 160 | 0 / 160 | 0 | 0 / 0 | 160 | 0 / 0 | — | — | 0 / 0 / 0 |
| 4.096 nodi | Soglia / PVS | 2 | 158 / 2 | 156 / 4 | 155 | 3 / 1 | 1 | 128.175 / 124.197 | 1,0320 | 0,9801 | 104 / 0 / 51 |
| 4.096 nodi | Soglia / PVS | 3 | 125 / 35 | 129 / 31 | 122 | 3 / 7 | 28 | 254.907 / 263.586 | 0,9671 | 0,9545 | 92 / 0 / 30 |
| 4.096 nodi | Soglia / PVS | 4 | 18 / 142 | 17 / 143 | 16 | 2 / 1 | 141 | 41.508 / 41.216 | 1,0071 | 0,9936 | 10 / 0 / 6 |
| 4.096 nodi | Soglia / AlphaBeta | 2 | 158 / 2 | 152 / 8 | 152 | 6 / 0 | 2 | 120.734 / 147.141 | 0,8205 | 0,8454 | 120 / 0 / 32 |
| 4.096 nodi | Soglia / AlphaBeta | 3 | 125 / 35 | 113 / 47 | 109 | 16 / 4 | 31 | 212.802 / 232.961 | 0,9135 | 0,9025 | 86 / 1 / 22 |
| 4.096 nodi | Soglia / AlphaBeta | 4 | 18 / 142 | 16 / 144 | 15 | 3 / 1 | 141 | 38.010 / 39.263 | 0,9681 | 0,9543 | 10 / 0 / 5 |
| 4.096 nodi | PVS / AlphaBeta | 2 | 156 / 4 | 152 / 8 | 152 | 4 / 0 | 4 | 116.705 / 147.141 | 0,7932 | 0,8626 | 100 / 15 / 37 |
| 4.096 nodi | PVS / AlphaBeta | 3 | 129 / 31 | 113 / 47 | 113 | 16 / 0 | 31 | 228.611 / 245.318 | 0,9319 | 0,9384 | 84 / 4 / 25 |
| 4.096 nodi | PVS / AlphaBeta | 4 | 17 / 143 | 16 / 144 | 16 | 1 / 0 | 143 | 40.798 / 42.767 | 0,9540 | 0,9561 | 12 / 2 / 2 |
| FEN uniche | Soglia / PVS | 2 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 149.459 / 149.146 | 1,0021 | 0,9748 | 108 / 0 / 52 |
| FEN uniche | Soglia / PVS | 3 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 528.959 / 513.235 | 1,0306 | 0,9890 | 112 / 0 / 48 |
| FEN uniche | Soglia / PVS | 4 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 2.417.278 / 2.253.809 | 1,0725 | 1,0447 | 92 / 0 / 68 |
| FEN uniche | Soglia / AlphaBeta | 2 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 149.459 / 203.405 | 0,7348 | 0,8243 | 128 / 0 / 32 |
| FEN uniche | Soglia / AlphaBeta | 3 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 528.959 / 615.505 | 0,8594 | 0,8814 | 129 / 1 / 30 |
| FEN uniche | Soglia / AlphaBeta | 4 | 160 / 0 | 158 / 2 | 158 | 2 / 0 | 0 | 2.266.363 / 2.674.343 | 0,8474 | 0,8992 | 120 / 0 / 38 |
| FEN uniche | PVS / AlphaBeta | 2 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 149.146 / 203.405 | 0,7332 | 0,8457 | 108 / 15 / 37 |
| FEN uniche | PVS / AlphaBeta | 3 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 513.235 / 615.505 | 0,8338 | 0,8911 | 129 / 4 / 27 |
| FEN uniche | PVS / AlphaBeta | 4 | 160 / 0 | 158 / 2 | 158 | 2 / 0 | 0 | 2.138.230 / 2.674.343 | 0,7995 | 0,8625 | 145 / 2 / 11 |

### Lunghe

| Budget | A / B | Livello | A incl. / escl. | B incl. / escl. | Entrambi | Solo A / solo B | Nessuno | Visite A / B | Σ | G | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 50 ms | Soglia / PVS | 2 | 480 / 0 | 479 / 1 | 479 | 1 / 0 | 0 | 421.247 / 440.142 | 0,9571 | 0,9426 | 326 / 9 / 144 |
| 50 ms | Soglia / PVS | 3 | 480 / 0 | 479 / 1 | 479 | 1 / 0 | 0 | 1.546.342 / 1.651.521 | 0,9363 | 0,9450 | 350 / 3 / 126 |
| 50 ms | Soglia / PVS | 4 | 386 / 94 | 392 / 88 | 370 | 16 / 22 | 72 | 3.551.896 / 3.481.783 | 1,0201 | 1,0110 | 224 / 0 / 146 |
| 50 ms | Soglia / AlphaBeta | 2 | 480 / 0 | 479 / 1 | 479 | 1 / 0 | 0 | 421.630 / 529.179 | 0,7968 | 0,8423 | 368 / 3 / 108 |
| 50 ms | Soglia / AlphaBeta | 3 | 480 / 0 | 476 / 4 | 476 | 4 / 0 | 0 | 1.485.679 / 1.735.666 | 0,8560 | 0,8629 | 386 / 0 / 90 |
| 50 ms | Soglia / AlphaBeta | 4 | 386 / 94 | 368 / 112 | 352 | 34 / 16 | 78 | 3.224.351 / 3.550.095 | 0,9082 | 0,9074 | 271 / 0 / 81 |
| 50 ms | PVS / AlphaBeta | 2 | 479 / 1 | 479 / 1 | 478 | 1 / 1 | 0 | 438.157 / 520.819 | 0,8413 | 0,8957 | 311 / 33 / 134 |
| 50 ms | PVS / AlphaBeta | 3 | 479 / 1 | 476 / 4 | 475 | 4 / 1 | 0 | 1.568.355 / 1.723.312 | 0,9101 | 0,9137 | 356 / 15 / 104 |
| 50 ms | PVS / AlphaBeta | 4 | 392 / 88 | 368 / 112 | 361 | 31 / 7 | 81 | 3.263.947 / 3.686.281 | 0,8854 | 0,8960 | 325 / 3 / 33 |
| 200 ms | Soglia / PVS | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 423.360 / 442.362 | 0,9570 | 0,9426 | 327 / 9 / 144 |
| 200 ms | Soglia / PVS | 3 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 1.550.886 / 1.656.465 | 0,9363 | 0,9449 | 351 / 3 / 126 |
| 200 ms | Soglia / PVS | 4 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 6.909.666 / 6.584.712 | 1,0493 | 1,0324 | 285 / 0 / 195 |
| 200 ms | Soglia / AlphaBeta | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 423.360 / 531.069 | 0,7972 | 0,8424 | 369 / 3 / 108 |
| 200 ms | Soglia / AlphaBeta | 3 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 1.550.886 / 1.841.445 | 0,8422 | 0,8611 | 390 / 0 / 90 |
| 200 ms | Soglia / AlphaBeta | 4 | 480 / 0 | 477 / 3 | 477 | 3 / 0 | 0 | 6.723.096 / 7.559.211 | 0,8894 | 0,9029 | 357 / 0 / 120 |
| 200 ms | PVS / AlphaBeta | 2 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 442.362 / 531.069 | 0,8330 | 0,8938 | 312 / 33 / 135 |
| 200 ms | PVS / AlphaBeta | 3 | 480 / 0 | 480 / 0 | 480 | 0 / 0 | 0 | 1.656.465 / 1.841.445 | 0,8995 | 0,9114 | 360 / 15 / 105 |
| 200 ms | PVS / AlphaBeta | 4 | 480 / 0 | 477 / 3 | 477 | 3 / 0 | 0 | 6.371.826 / 7.559.211 | 0,8429 | 0,8737 | 435 / 3 / 39 |
| 1.024 nodi | Soglia / PVS | 2 | 116 / 44 | 119 / 41 | 112 | 4 / 7 | 37 | 57.211 / 63.100 | 0,9067 | 0,8916 | 79 / 3 / 30 |
| 1.024 nodi | Soglia / PVS | 3 | 9 / 151 | 8 / 152 | 7 | 2 / 1 | 150 | 3.622 / 4.939 | 0,7333 | 0,6658 | 7 / 0 / 0 |
| 1.024 nodi | Soglia / PVS | 4 | 0 / 160 | 0 / 160 | 0 | 0 / 0 | 160 | 0 / 0 | — | — | 0 / 0 / 0 |
| 1.024 nodi | Soglia / AlphaBeta | 2 | 116 / 44 | 108 / 52 | 102 | 14 / 6 | 38 | 48.839 / 57.356 | 0,8515 | 0,8501 | 78 / 1 / 23 |
| 1.024 nodi | Soglia / AlphaBeta | 3 | 9 / 151 | 6 / 154 | 6 | 3 / 0 | 151 | 2.874 / 4.304 | 0,6678 | 0,6080 | 6 / 0 / 0 |
| 1.024 nodi | Soglia / AlphaBeta | 4 | 0 / 160 | 0 / 160 | 0 | 0 / 0 | 160 | 0 / 0 | — | — | 0 / 0 / 0 |
| 1.024 nodi | PVS / AlphaBeta | 2 | 119 / 41 | 108 / 52 | 108 | 11 / 0 | 41 | 57.318 / 60.596 | 0,9459 | 0,9576 | 62 / 11 / 35 |
| 1.024 nodi | PVS / AlphaBeta | 3 | 8 / 152 | 6 / 154 | 6 | 2 / 0 | 152 | 4.174 / 4.304 | 0,9698 | 0,9735 | 5 / 0 / 1 |
| 1.024 nodi | PVS / AlphaBeta | 4 | 0 / 160 | 0 / 160 | 0 | 0 / 0 | 160 | 0 / 0 | — | — | 0 / 0 / 0 |
| 4.096 nodi | Soglia / PVS | 2 | 159 / 1 | 159 / 1 | 159 | 0 / 0 | 1 | 134.452 / 138.070 | 0,9738 | 0,9443 | 108 / 3 / 48 |
| 4.096 nodi | Soglia / PVS | 3 | 127 / 33 | 123 / 37 | 118 | 9 / 5 | 28 | 257.238 / 267.012 | 0,9634 | 0,9506 | 92 / 1 / 25 |
| 4.096 nodi | Soglia / PVS | 4 | 13 / 147 | 10 / 150 | 8 | 5 / 2 | 145 | 20.217 / 22.340 | 0,9050 | 0,8570 | 7 / 0 / 1 |
| 4.096 nodi | Soglia / AlphaBeta | 2 | 159 / 1 | 156 / 4 | 156 | 3 / 0 | 1 | 127.121 / 150.437 | 0,8450 | 0,8543 | 119 / 1 / 36 |
| 4.096 nodi | Soglia / AlphaBeta | 3 | 127 / 33 | 111 / 49 | 107 | 20 / 4 | 29 | 220.894 / 244.526 | 0,9034 | 0,8898 | 88 / 0 / 19 |
| 4.096 nodi | Soglia / AlphaBeta | 4 | 13 / 147 | 6 / 154 | 5 | 8 / 1 | 146 | 10.924 / 12.924 | 0,8452 | 0,7973 | 4 / 0 / 1 |
| 4.096 nodi | PVS / AlphaBeta | 2 | 159 / 1 | 156 / 4 | 156 | 3 / 0 | 1 | 129.837 / 150.437 | 0,8631 | 0,9038 | 101 / 11 / 44 |
| 4.096 nodi | PVS / AlphaBeta | 3 | 123 / 37 | 111 / 49 | 110 | 13 / 1 | 36 | 237.000 / 254.636 | 0,9307 | 0,9330 | 78 / 5 / 27 |
| 4.096 nodi | PVS / AlphaBeta | 4 | 10 / 150 | 6 / 154 | 6 | 4 / 0 | 150 | 15.777 / 16.392 | 0,9625 | 0,9727 | 5 / 0 / 1 |
| FEN uniche | Soglia / PVS | 2 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 141.120 / 147.454 | 0,9570 | 0,9426 | 109 / 3 / 48 |
| FEN uniche | Soglia / PVS | 3 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 516.962 / 552.155 | 0,9363 | 0,9449 | 117 / 1 / 42 |
| FEN uniche | Soglia / PVS | 4 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 2.303.222 / 2.194.904 | 1,0493 | 1,0324 | 95 / 0 / 65 |
| FEN uniche | Soglia / AlphaBeta | 2 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 141.120 / 177.023 | 0,7972 | 0,8424 | 123 / 1 / 36 |
| FEN uniche | Soglia / AlphaBeta | 3 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 516.962 / 613.815 | 0,8422 | 0,8611 | 130 / 0 / 30 |
| FEN uniche | Soglia / AlphaBeta | 4 | 160 / 0 | 159 / 1 | 159 | 1 / 0 | 0 | 2.241.032 / 2.519.737 | 0,8894 | 0,9029 | 119 / 0 / 40 |
| FEN uniche | PVS / AlphaBeta | 2 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 147.454 / 177.023 | 0,8330 | 0,8938 | 104 / 11 / 45 |
| FEN uniche | PVS / AlphaBeta | 3 | 160 / 0 | 160 / 0 | 160 | 0 / 0 | 0 | 552.155 / 613.815 | 0,8995 | 0,9114 | 120 / 5 / 35 |
| FEN uniche | PVS / AlphaBeta | 4 | 160 / 0 | 159 / 1 | 159 | 1 / 0 | 0 | 2.123.942 / 2.519.737 | 0,8429 | 0,8737 | 145 / 1 / 13 |

## Prima mossa e tempi

Ogni riga aggrega le singole ricerche, incluse le riserve. La concordanza riguarda la prima mossa pubblicata nei problemi già usati per lo sviluppo. Sono possibili alternative valide. I dati non consentono stime Elo né conclusioni sulla forza generale.

Tempi in ms. Quello esterno va da `go` a `bestmove`, quello interno è dichiarato dal motore. Mediana usuale e 95° percentile con rango arrotondato per eccesso. I superamenti contano le ricerche strettamente oltre il 100% e il 110% del tempo nominale. I limiti di nodi non prevedono una soglia di tempo.

| Gruppo | Budget | Metodo | Ricerche | Concordi | % | Riserve | Esterno med. / p95 | Interno med. / p95 | Est. >100% / >110% | Int. >100% / >110% |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | 50 ms | Soglia | 960 | 772 | 80,42 | 0 | 47,194 / 47,279 | 47,000 / 47,000 | 3 / 1 | 0 / 0 |
| Totale | 50 ms | PVS | 960 | 770 | 80,21 | 0 | 47,180 / 47,271 | 47,000 / 47,000 | 2 / 2 | 2 / 2 |
| Totale | 50 ms | AlphaBeta | 960 | 764 | 79,58 | 1 | 47,195 / 47,281 | 47,000 / 47,000 | 4 / 2 | 4 / 2 |
| Totale | 200 ms | Soglia | 960 | 800 | 83,33 | 0 | 197,211 / 197,279 | 197,000 / 197,000 | 2 / 0 | 2 / 0 |
| Totale | 200 ms | PVS | 960 | 804 | 83,75 | 0 | 197,197 / 197,280 | 197,000 / 197,000 | 1 / 1 | 1 / 1 |
| Totale | 200 ms | AlphaBeta | 960 | 797 | 83,02 | 0 | 197,211 / 197,276 | 197,000 / 197,000 | 1 / 1 | 1 / 1 |
| Totale | 1.024 nodi | Soglia | 320 | 213 | 66,56 | 5 | 2,642 / 3,786 | 2,000 / 3,000 | — | — |
| Totale | 1.024 nodi | PVS | 320 | 204 | 63,75 | 7 | 2,531 / 3,937 | 2,000 / 3,000 | — | — |
| Totale | 1.024 nodi | AlphaBeta | 320 | 203 | 63,44 | 10 | 2,577 / 3,839 | 2,000 / 3,000 | — | — |
| Totale | 4.096 nodi | Soglia | 320 | 237 | 74,06 | 0 | 9,316 / 14,538 | 9,000 / 14,000 | — | — |
| Totale | 4.096 nodi | PVS | 320 | 236 | 73,75 | 0 | 9,009 / 13,734 | 8,000 / 13,000 | — | — |
| Totale | 4.096 nodi | AlphaBeta | 320 | 232 | 72,50 | 0 | 9,097 / 13,267 | 8,000 / 12,000 | — | — |
| Brevi | 50 ms | Soglia | 480 | 409 | 85,21 | 0 | 47,196 / 47,279 | 47,000 / 47,000 | 2 / 1 | 0 / 0 |
| Brevi | 50 ms | PVS | 480 | 407 | 84,79 | 0 | 47,180 / 47,272 | 47,000 / 47,000 | 1 / 1 | 1 / 1 |
| Brevi | 50 ms | AlphaBeta | 480 | 404 | 84,17 | 0 | 47,194 / 47,278 | 47,000 / 47,000 | 2 / 2 | 2 / 2 |
| Brevi | 200 ms | Soglia | 480 | 421 | 87,71 | 0 | 197,211 / 197,276 | 197,000 / 197,000 | 2 / 0 | 2 / 0 |
| Brevi | 200 ms | PVS | 480 | 423 | 88,13 | 0 | 197,196 / 197,279 | 197,000 / 197,000 | 0 / 0 | 0 / 0 |
| Brevi | 200 ms | AlphaBeta | 480 | 419 | 87,29 | 0 | 197,211 / 197,276 | 197,000 / 197,000 | 0 / 0 | 0 / 0 |
| Brevi | 1.024 nodi | Soglia | 160 | 122 | 76,25 | 2 | 2,646 / 3,786 | 2,000 / 3,000 | — | — |
| Brevi | 1.024 nodi | PVS | 160 | 115 | 71,88 | 4 | 2,489 / 3,935 | 2,000 / 3,000 | — | — |
| Brevi | 1.024 nodi | AlphaBeta | 160 | 115 | 71,88 | 4 | 2,544 / 3,880 | 2,000 / 3,000 | — | — |
| Brevi | 4.096 nodi | Soglia | 160 | 123 | 76,88 | 0 | 9,343 / 14,705 | 9,000 / 14,000 | — | — |
| Brevi | 4.096 nodi | PVS | 160 | 122 | 76,25 | 0 | 9,150 / 13,718 | 8,500 / 13,000 | — | — |
| Brevi | 4.096 nodi | AlphaBeta | 160 | 122 | 76,25 | 0 | 9,149 / 13,267 | 8,000 / 12,000 | — | — |
| Lunghe | 50 ms | Soglia | 480 | 363 | 75,63 | 0 | 47,193 / 47,279 | 47,000 / 47,000 | 1 / 0 | 0 / 0 |
| Lunghe | 50 ms | PVS | 480 | 363 | 75,63 | 0 | 47,182 / 47,270 | 47,000 / 47,000 | 1 / 1 | 1 / 1 |
| Lunghe | 50 ms | AlphaBeta | 480 | 360 | 75,00 | 1 | 47,195 / 47,283 | 47,000 / 47,000 | 2 / 0 | 2 / 0 |
| Lunghe | 200 ms | Soglia | 480 | 379 | 78,96 | 0 | 197,211 / 197,279 | 197,000 / 197,000 | 0 / 0 | 0 / 0 |
| Lunghe | 200 ms | PVS | 480 | 381 | 79,38 | 0 | 197,200 / 197,281 | 197,000 / 197,000 | 1 / 1 | 1 / 1 |
| Lunghe | 200 ms | AlphaBeta | 480 | 378 | 78,75 | 0 | 197,210 / 197,274 | 197,000 / 197,000 | 1 / 1 | 1 / 1 |
| Lunghe | 1.024 nodi | Soglia | 160 | 91 | 56,88 | 3 | 2,637 / 3,744 | 2,000 / 3,000 | — | — |
| Lunghe | 1.024 nodi | PVS | 160 | 89 | 55,63 | 3 | 2,549 / 3,937 | 2,000 / 3,000 | — | — |
| Lunghe | 1.024 nodi | AlphaBeta | 160 | 88 | 55,00 | 6 | 2,602 / 3,729 | 2,000 / 3,000 | — | — |
| Lunghe | 4.096 nodi | Soglia | 160 | 114 | 71,25 | 0 | 9,235 / 14,333 | 9,000 / 14,000 | — | — |
| Lunghe | 4.096 nodi | PVS | 160 | 114 | 71,25 | 0 | 8,978 / 13,734 | 8,000 / 13,000 | — | — |
| Lunghe | 4.096 nodi | AlphaBeta | 160 | 110 | 68,75 | 0 | 8,936 / 13,217 | 8,000 / 12,000 | — | — |

### Mosse diverse

La prima frazione conta le coppie di ricerche con mosse diverse a parità di posizione e replica. La seconda conta le posizioni con almeno una discordanza.

| Gruppo | Budget | Metodi | Coppie diverse / prove | Posizioni diverse / posizioni |
| --- | --- | --- | --- | --- |
| Totale | 50 ms | Soglia / PVS | 14 / 960 | 8 / 320 |
| Totale | 50 ms | Soglia / AlphaBeta | 23 / 960 | 10 / 320 |
| Totale | 50 ms | PVS / AlphaBeta | 11 / 960 | 6 / 320 |
| Totale | 200 ms | Soglia / PVS | 12 / 960 | 7 / 320 |
| Totale | 200 ms | Soglia / AlphaBeta | 22 / 960 | 10 / 320 |
| Totale | 200 ms | PVS / AlphaBeta | 12 / 960 | 5 / 320 |
| Totale | 1.024 nodi | Soglia / PVS | 9 / 320 | 9 / 320 |
| Totale | 1.024 nodi | Soglia / AlphaBeta | 11 / 320 | 11 / 320 |
| Totale | 1.024 nodi | PVS / AlphaBeta | 6 / 320 | 6 / 320 |
| Totale | 4.096 nodi | Soglia / PVS | 12 / 320 | 12 / 320 |
| Totale | 4.096 nodi | Soglia / AlphaBeta | 18 / 320 | 18 / 320 |
| Totale | 4.096 nodi | PVS / AlphaBeta | 6 / 320 | 6 / 320 |
| Brevi | 50 ms | Soglia / PVS | 4 / 480 | 3 / 160 |
| Brevi | 50 ms | Soglia / AlphaBeta | 7 / 480 | 4 / 160 |
| Brevi | 50 ms | PVS / AlphaBeta | 3 / 480 | 2 / 160 |
| Brevi | 200 ms | Soglia / PVS | 8 / 480 | 4 / 160 |
| Brevi | 200 ms | Soglia / AlphaBeta | 10 / 480 | 5 / 160 |
| Brevi | 200 ms | PVS / AlphaBeta | 4 / 480 | 2 / 160 |
| Brevi | 1.024 nodi | Soglia / PVS | 7 / 160 | 7 / 160 |
| Brevi | 1.024 nodi | Soglia / AlphaBeta | 7 / 160 | 7 / 160 |
| Brevi | 1.024 nodi | PVS / AlphaBeta | 4 / 160 | 4 / 160 |
| Brevi | 4.096 nodi | Soglia / PVS | 4 / 160 | 4 / 160 |
| Brevi | 4.096 nodi | Soglia / AlphaBeta | 4 / 160 | 4 / 160 |
| Brevi | 4.096 nodi | PVS / AlphaBeta | 0 / 160 | 0 / 160 |
| Lunghe | 50 ms | Soglia / PVS | 10 / 480 | 5 / 160 |
| Lunghe | 50 ms | Soglia / AlphaBeta | 16 / 480 | 6 / 160 |
| Lunghe | 50 ms | PVS / AlphaBeta | 8 / 480 | 4 / 160 |
| Lunghe | 200 ms | Soglia / PVS | 4 / 480 | 3 / 160 |
| Lunghe | 200 ms | Soglia / AlphaBeta | 12 / 480 | 5 / 160 |
| Lunghe | 200 ms | PVS / AlphaBeta | 8 / 480 | 3 / 160 |
| Lunghe | 1.024 nodi | Soglia / PVS | 2 / 160 | 2 / 160 |
| Lunghe | 1.024 nodi | Soglia / AlphaBeta | 4 / 160 | 4 / 160 |
| Lunghe | 1.024 nodi | PVS / AlphaBeta | 2 / 160 | 2 / 160 |
| Lunghe | 4.096 nodi | Soglia / PVS | 8 / 160 | 8 / 160 |
| Lunghe | 4.096 nodi | Soglia / AlphaBeta | 14 / 160 | 14 / 160 |
| Lunghe | 4.096 nodi | PVS / AlphaBeta | 6 / 160 | 6 / 160 |

## Costo totale

Somme dei contatori finali, una volta per ricerca. I nodi includono le visite ripetute e la quiescenza (Q). I riusi TT sono quelli risolutivi. Ogni livello completato vale una decisione, aperta se il punteggio resta in un intervallo. Le domande di Soglia includono anche il lavoro in un livello poi scartato. I sondaggi e le seconde ricerche riguardano PVS.

| Gruppo | Budget | Metodo | Nodi | Q | Valutazioni | Riusi TT | Decisioni / aperte | Domande concluse / interrotte | Sondaggi / seconde |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | 50 ms | Soglia | 20.405.768 | 17.950.224 | 15.617.015 | 982.181 | 3.830 / 3.493 | 156.967 / 959 | 0 / 0 |
| Totale | 50 ms | PVS | 20.484.099 | 18.109.895 | 15.761.833 | 936.869 | 3.843 / 0 | 0 / 0 | 515.529 / 9.530 |
| Totale | 50 ms | AlphaBeta | 20.935.524 | 18.780.325 | 16.243.802 | 894.437 | 3.770 / 0 | 0 / 0 | 0 / 0 |
| Totale | 200 ms | Soglia | 82.769.260 | 71.042.704 | 61.992.760 | 4.592.202 | 4.876 / 4.465 | 196.970 / 959 | 0 / 0 |
| Totale | 200 ms | PVS | 83.468.246 | 71.973.497 | 62.736.968 | 4.489.754 | 4.870 / 0 | 0 / 0 | 839.429 / 15.849 |
| Totale | 200 ms | AlphaBeta | 85.276.017 | 74.785.634 | 64.865.819 | 4.325.714 | 4.808 / 0 | 0 / 0 | 0 / 0 |
| Totale | 1.024 nodi | Soglia | 327.680 | 304.958 | 264.036 | 11.292 | 576 / 529 | 25.519 / 313 | 0 / 0 |
| Totale | 1.024 nodi | PVS | 327.680 | 307.519 | 263.458 | 13.070 | 572 / 0 | 0 / 0 | 45.140 / 1.032 |
| Totale | 1.024 nodi | AlphaBeta | 327.680 | 309.448 | 265.506 | 10.813 | 544 / 0 | 0 / 0 | 0 / 0 |
| Totale | 4.096 nodi | Soglia | 1.310.720 | 1.184.893 | 1.037.401 | 50.989 | 920 / 841 | 38.036 / 319 | 0 / 0 |
| Totale | 4.096 nodi | PVS | 1.310.720 | 1.196.910 | 1.041.989 | 52.660 | 914 / 0 | 0 / 0 | 91.520 / 1.769 |
| Totale | 4.096 nodi | AlphaBeta | 1.310.720 | 1.210.643 | 1.052.299 | 45.037 | 874 / 0 | 0 / 0 | 0 / 0 |
| Brevi | 50 ms | Soglia | 10.166.946 | 8.946.623 | 7.832.314 | 467.110 | 1.903 / 1.770 | 78.137 / 480 | 0 / 0 |
| Brevi | 50 ms | PVS | 10.280.233 | 9.085.295 | 7.966.922 | 450.057 | 1.922 / 0 | 0 / 0 | 249.535 / 4.599 |
| Brevi | 50 ms | AlphaBeta | 10.517.340 | 9.425.911 | 8.195.117 | 440.420 | 1.886 / 0 | 0 / 0 | 0 / 0 |
| Brevi | 200 ms | Soglia | 41.353.714 | 35.589.507 | 31.243.513 | 2.206.908 | 2.424 / 2.255 | 98.022 / 480 | 0 / 0 |
| Brevi | 200 ms | PVS | 41.807.411 | 36.081.815 | 31.642.780 | 2.187.738 | 2.420 / 0 | 0 / 0 | 413.859 / 8.052 |
| Brevi | 200 ms | AlphaBeta | 42.790.026 | 37.533.081 | 32.757.718 | 2.120.818 | 2.395 / 0 | 0 / 0 | 0 / 0 |
| Brevi | 1.024 nodi | Soglia | 163.840 | 152.147 | 132.667 | 5.190 | 294 / 279 | 12.736 / 154 | 0 / 0 |
| Brevi | 1.024 nodi | PVS | 163.840 | 153.360 | 132.387 | 6.195 | 288 / 0 | 0 / 0 | 22.537 / 485 |
| Brevi | 1.024 nodi | AlphaBeta | 163.840 | 154.380 | 133.572 | 5.150 | 276 / 0 | 0 / 0 | 0 / 0 |
| Brevi | 4.096 nodi | Soglia | 655.360 | 591.573 | 521.123 | 23.256 | 461 / 430 | 18.860 / 160 | 0 / 0 |
| Brevi | 4.096 nodi | PVS | 655.360 | 597.337 | 523.774 | 24.357 | 462 / 0 | 0 / 0 | 44.849 / 842 |
| Brevi | 4.096 nodi | AlphaBeta | 655.360 | 603.610 | 527.843 | 21.260 | 441 / 0 | 0 / 0 | 0 / 0 |
| Lunghe | 50 ms | Soglia | 10.238.822 | 9.003.601 | 7.784.701 | 515.071 | 1.927 / 1.723 | 78.830 / 479 | 0 / 0 |
| Lunghe | 50 ms | PVS | 10.203.866 | 9.024.600 | 7.794.911 | 486.812 | 1.921 / 0 | 0 / 0 | 265.994 / 4.931 |
| Lunghe | 50 ms | AlphaBeta | 10.418.184 | 9.354.414 | 8.048.685 | 454.017 | 1.884 / 0 | 0 / 0 | 0 / 0 |
| Lunghe | 200 ms | Soglia | 41.415.546 | 35.453.197 | 30.749.247 | 2.385.294 | 2.452 / 2.210 | 98.948 / 479 | 0 / 0 |
| Lunghe | 200 ms | PVS | 41.660.835 | 35.891.682 | 31.094.188 | 2.302.016 | 2.450 / 0 | 0 / 0 | 425.570 / 7.797 |
| Lunghe | 200 ms | AlphaBeta | 42.485.991 | 37.252.553 | 32.108.101 | 2.204.896 | 2.413 / 0 | 0 / 0 | 0 / 0 |
| Lunghe | 1.024 nodi | Soglia | 163.840 | 152.811 | 131.369 | 6.102 | 282 / 250 | 12.783 / 159 | 0 / 0 |
| Lunghe | 1.024 nodi | PVS | 163.840 | 154.159 | 131.071 | 6.875 | 284 / 0 | 0 / 0 | 22.603 / 547 |
| Lunghe | 1.024 nodi | AlphaBeta | 163.840 | 155.068 | 131.934 | 5.663 | 268 / 0 | 0 / 0 | 0 / 0 |
| Lunghe | 4.096 nodi | Soglia | 655.360 | 593.320 | 516.278 | 27.733 | 459 / 411 | 19.176 / 159 | 0 / 0 |
| Lunghe | 4.096 nodi | PVS | 655.360 | 599.573 | 518.215 | 28.303 | 452 / 0 | 0 / 0 | 46.671 / 927 |
| Lunghe | 4.096 nodi | AlphaBeta | 655.360 | 607.033 | 524.456 | 23.777 | 433 / 0 | 0 / 0 | 0 / 0 |

## Esempi a 50 ms

Fino a tre posizioni per segno, ordinate per differenza media di profondità fra Soglia e PVS partendo dagli estremi. A parità prevale il primo ID in ordine ASCII. Ogni cella indica mossa, profondità, nodi totali e tempo esterno. Per il livello più alto osservato a 50 ms si indica anche il costo cumulativo per completarlo, cercandolo in tutti i budget della stessa posizione.

### Favorevoli a Soglia

**00QCD** · breve · Δ medio +1,0000 · mossa pubblicata `g2b7`

`3r1rk1/1q3ppp/4pb2/8/1P1N4/4P1P1/3B1PBP/R5K1 w - - 0 24`

Visite per completare d5 · Soglia 23.001 · PVS 28.103 · AlphaBeta 30.538

| Replica | Δ | Soglia | PVS | AlphaBeta |
| --- | --- | --- | --- | --- |
| 1 | 1 | `g2b7` · d5 · 23.864 · 47,102 ms | `g2b7` · d4 · 25.592 · 47,310 ms | `g2b7` · d4 · 25.373 · 47,205 ms |
| 2 | 1 | `g2b7` · d5 · 24.002 · 47,122 ms | `g2b7` · d4 · 25.618 · 47,157 ms | `g2b7` · d4 · 26.077 · 47,201 ms |
| 3 | 1 | `g2b7` · d5 · 23.469 · 47,083 ms | `g2b7` · d4 · 25.381 · 47,140 ms | `g2b7` · d4 · 26.188 · 47,284 ms |

**00pny** · breve · Δ medio +1,0000 · mossa pubblicata `e5f7`

`3r2rk/p3b2p/2n2p2/2pnNPP1/1p1p3q/3P1Q2/PPP3B1/R1B1R1K1 w - - 0 25`

Visite per completare d5 · Soglia 21.941 · PVS 22.887 · AlphaBeta 24.084

| Replica | Δ | Soglia | PVS | AlphaBeta |
| --- | --- | --- | --- | --- |
| 1 | 1 | `e5f7` · d5 · 22.414 · 47,133 ms | `e5f7` · d4 · 22.231 · 47,200 ms | `e5f7` · d4 · 22.835 · 47,200 ms |
| 2 | 1 | `e5f7` · d5 · 22.148 · 47,140 ms | `e5f7` · d4 · 22.003 · 47,151 ms | `e5f7` · d4 · 22.726 · 47,183 ms |
| 3 | 1 | `e5f7` · d5 · 22.348 · 47,070 ms | `e5f7` · d4 · 22.063 · 47,191 ms | `e5f7` · d4 · 22.497 · 47,194 ms |

**015PN** · lunga · Δ medio +1,0000 · mossa pubblicata `h5g6`

`r1b2rk1/ppp2p2/4p1pQ/3pP2P/3Pn3/2P1P3/PPKNq3/R7 w - - 0 19`

Visite per completare d5 · Soglia 21.964 · PVS 26.584 · AlphaBeta 33.965

| Replica | Δ | Soglia | PVS | AlphaBeta |
| --- | --- | --- | --- | --- |
| 1 | 1 | `a1d1` · d5 · 24.538 · 47,262 ms | `a1d1` · d4 · 25.393 · 47,160 ms | `a1d1` · d4 · 26.147 · 47,196 ms |
| 2 | 1 | `a1d1` · d5 · 24.320 · 47,120 ms | `a1d1` · d4 · 25.609 · 47,172 ms | `a1d1` · d4 · 26.445 · 47,250 ms |
| 3 | 1 | `a1d1` · d5 · 24.571 · 47,137 ms | `a1d1` · d4 · 25.871 · 47,205 ms | `a1d1` · d4 · 26.511 · 47,219 ms |

### Sfavorevoli a Soglia

**00UZP** · breve · Δ medio -1,0000 · mossa pubblicata `f5f2`

`5r1k/pQ4p1/6qp/5r2/3Pp1b1/2P5/P2B1PPP/R4R1K b - - 0 22`

Visite per completare d4 · Soglia 25.632 · PVS 20.028 · AlphaBeta 24.148

| Replica | Δ | Soglia | PVS | AlphaBeta |
| --- | --- | --- | --- | --- |
| 1 | -1 | `f5f2` · d3 · 25.358 · 47,202 ms | `f5f2` · d4 · 22.541 · 47,106 ms | `f5f2` · d4 · 24.402 · 47,125 ms |
| 2 | -1 | `f5f2` · d3 · 24.856 · 47,157 ms | `f5f2` · d4 · 21.822 · 47,259 ms | `f5f2` · d3 · 24.045 · 47,205 ms |
| 3 | -1 | `f5f2` · d3 · 24.995 · 47,207 ms | `f5f2` · d4 · 22.706 · 47,284 ms | `f5f2` · d3 · 24.015 · 47,281 ms |

**00WlQ** · breve · Δ medio -1,0000 · mossa pubblicata `e6d5`

`2r1r1k1/pp3pp1/4bb1p/2qN4/Q7/1P1RPN2/P4PPP/3R2K1 b - - 0 19`

Visite per completare d4 · Soglia 24.511 · PVS 17.205 · AlphaBeta 18.692

| Replica | Δ | Soglia | PVS | AlphaBeta |
| --- | --- | --- | --- | --- |
| 1 | -1 | `b7b5` · d3 · 22.323 · 47,218 ms | `b7b5` · d4 · 21.295 · 47,167 ms | `b7b5` · d4 · 21.720 · 47,238 ms |
| 2 | -1 | `b7b5` · d3 · 21.267 · 47,238 ms | `b7b5` · d4 · 20.845 · 47,142 ms | `b7b5` · d4 · 21.632 · 47,136 ms |
| 3 | -1 | `b7b5` · d3 · 22.559 · 47,205 ms | `b7b5` · d4 · 20.840 · 47,123 ms | `b7b5` · d4 · 21.930 · 47,169 ms |

**01sqg** · lunga · Δ medio -1,0000 · mossa pubblicata `f3h3`

`4rr1k/pp4pp/2p1B3/2bnpP1q/8/2NP1R2/PPPB2QP/4K3 w - - 7 21`

Visite per completare d4 · Soglia 25.284 · PVS 16.418 · AlphaBeta 18.501

| Replica | Δ | Soglia | PVS | AlphaBeta |
| --- | --- | --- | --- | --- |
| 1 | -1 | `f3h3` · d3 · 20.583 · 47,214 ms | `f3h3` · d4 · 18.161 · 47,078 ms | `f3h3` · d4 · 19.092 · 47,077 ms |
| 2 | -1 | `f3h3` · d3 · 20.087 · 47,206 ms | `f3h3` · d4 · 18.100 · 47,108 ms | `f3h3` · d4 · 19.142 · 47,084 ms |
| 3 | -1 | `f3h3` · d3 · 20.877 · 47,229 ms | `f3h3` · d4 · 18.106 · 47,104 ms | `f3h3` · d4 · 18.793 · 47,063 ms |
