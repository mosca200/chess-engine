# AUTO-06 · Dettaglio della diagnosi

[Rapporto](RAPPORTO.md) · [Definizioni e pesi](DIAGNOSI.md) · [Dati](diagnosi.json) · [Previsioni](previsioni.json.gz) · [Campioni con le risposte storiche](controlli.json.gz)

## Errore quadratico

Ogni riduzione è la differenza fra prima e dopo. I due contributi mantengono i pesi originali. I valori esposti sono arrotondati a sette decimali. L'aggregato dei sei cicli pesa ogni ciclo per un sesto. L'ultima riga resta separata e usa il seguito e l'esito di R24.

### Seguito a quattro semimosse

| Confronto | Prima | Dopo | Riduzione | Da mosse uguali | Da mosse diverse |
|---|---:|---:|---:|---:|---:|
| D13 su C | 0,0268598 | 0,0245565 | 0,0023033 | 0,0020337 | 0,0002696 |
| D23 su C | 0,0208777 | 0,0203057 | 0,0005720 | 0,0004306 | 0,0001414 |
| D33 su C | 0,0284552 | 0,0273904 | 0,0010648 | 0,0015419 | −0,0004771 |
| D41 su C | 0,0190025 | 0,0184760 | 0,0005264 | 0,0005042 | 0,0000222 |
| D51 su C | 0,0184471 | 0,0171287 | 0,0013183 | 0,0012931 | 0,0000252 |
| D61 su D51 | 0,0300413 | 0,0294784 | 0,0005629 | 0,0006392 | −0,0000763 |
| **Sei cicli** | 0,0239473 | 0,0228893 | 0,0010580 | 0,0010738 | −0,0000158 |
| D51 su C · R6 | 0,0316815 | 0,0284857 | 0,0031959 | 0,0029312 | 0,0002647 |

### Esito della partita

| Confronto | Prima | Dopo | Riduzione | Da mosse uguali | Da mosse diverse |
|---|---:|---:|---:|---:|---:|
| D13 su C | 0,1183526 | 0,1128847 | 0,0054679 | 0,0036385 | 0,0018295 |
| D23 su C | 0,1082190 | 0,1085303 | −0,0003113 | −0,0002060 | −0,0001052 |
| D33 su C | 0,1232361 | 0,1216786 | 0,0015575 | 0,0025173 | −0,0009598 |
| D41 su C | 0,0913378 | 0,0907458 | 0,0005920 | 0,0006458 | −0,0000538 |
| D51 su C | 0,0908757 | 0,0854686 | 0,0054071 | 0,0035181 | 0,0018889 |
| D61 su D51 | 0,1378121 | 0,1363728 | 0,0014393 | 0,0015732 | −0,0001339 |
| **Sei cicli** | 0,1116389 | 0,1092801 | 0,0023588 | 0,0019478 | 0,0004109 |
| D51 su C · R6 | 0,1359642 | 0,1346588 | 0,0013054 | 0,0017290 | −0,0004236 |

### Media dei due errori

| Confronto | Prima | Dopo | Riduzione | Da mosse uguali | Da mosse diverse |
|---|---:|---:|---:|---:|---:|
| D13 su C | 0,0726062 | 0,0687206 | 0,0038856 | 0,0028361 | 0,0010495 |
| D23 su C | 0,0645484 | 0,0644180 | 0,0001304 | 0,0001123 | 0,0000181 |
| D33 su C | 0,0758457 | 0,0745345 | 0,0013112 | 0,0020296 | −0,0007184 |
| D41 su C | 0,0551701 | 0,0546109 | 0,0005592 | 0,0005750 | −0,0000158 |
| D51 su C | 0,0546614 | 0,0512987 | 0,0033627 | 0,0024056 | 0,0009571 |
| D61 su D51 | 0,0839267 | 0,0829256 | 0,0010011 | 0,0011062 | −0,0001051 |
| **Sei cicli** | 0,0677931 | 0,0660847 | 0,0017084 | 0,0015108 | 0,0001976 |
| D51 su C · R6 | 0,0838229 | 0,0815722 | 0,0022506 | 0,0023301 | −0,0000794 |

## Precisione e qualità della mossa

Ogni riga riguarda un bersaglio e la direzione del cambio di errore sul singolo turno. I conteggi sono interi. La colonna “Mossa Δ” si divide fra guadagni, regressioni, neutri e incerti. I giudizi confrontano la variante e il suo riferimento. In R6 si confrontano D51 e C.

### D13 su C

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 181 | 121 | 60 | 5 | 2 | 45 | 8 | +3 |
| seguito | pari | 7 | 5 | 2 | 0 | 0 | 1 | 1 | 0 |
| seguito | peggiora | 196 | 115 | 81 | 1 | 6 | 68 | 6 | −5 |
| esito | migliora | 210 | 132 | 78 | 5 | 3 | 61 | 9 | +2 |
| esito | pari | 7 | 5 | 2 | 0 | 0 | 1 | 1 | 0 |
| esito | peggiora | 167 | 104 | 63 | 1 | 5 | 52 | 5 | −4 |
| media | migliora | 211 | 133 | 78 | 5 | 3 | 61 | 9 | +2 |
| media | pari | 7 | 5 | 2 | 0 | 0 | 1 | 1 | 0 |
| media | peggiora | 166 | 103 | 63 | 1 | 5 | 52 | 5 | −4 |

### D23 su C

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 167 | 112 | 55 | 4 | 4 | 43 | 4 | 0 |
| seguito | pari | 6 | 4 | 2 | 0 | 0 | 2 | 0 | 0 |
| seguito | peggiora | 211 | 114 | 97 | 9 | 4 | 76 | 8 | +5 |
| esito | migliora | 174 | 114 | 60 | 6 | 7 | 43 | 4 | −1 |
| esito | pari | 6 | 4 | 2 | 0 | 0 | 2 | 0 | 0 |
| esito | peggiora | 204 | 112 | 92 | 7 | 1 | 76 | 8 | +6 |
| media | migliora | 167 | 110 | 57 | 4 | 6 | 43 | 4 | −2 |
| media | pari | 6 | 4 | 2 | 0 | 0 | 2 | 0 | 0 |
| media | peggiora | 211 | 116 | 95 | 9 | 2 | 76 | 8 | +7 |

### D33 su C

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 169 | 117 | 52 | 2 | 4 | 39 | 7 | −2 |
| seguito | pari | 9 | 7 | 2 | 0 | 0 | 2 | 0 | 0 |
| seguito | peggiora | 204 | 108 | 96 | 7 | 2 | 73 | 14 | +5 |
| esito | migliora | 187 | 121 | 66 | 3 | 4 | 51 | 8 | −1 |
| esito | pari | 10 | 8 | 2 | 0 | 0 | 2 | 0 | 0 |
| esito | peggiora | 185 | 103 | 82 | 6 | 2 | 61 | 13 | +4 |
| media | migliora | 183 | 118 | 65 | 3 | 4 | 50 | 8 | −1 |
| media | pari | 9 | 7 | 2 | 0 | 0 | 2 | 0 | 0 |
| media | peggiora | 190 | 107 | 83 | 6 | 2 | 62 | 13 | +4 |

### D41 su C

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 180 | 144 | 36 | 2 | 2 | 27 | 5 | 0 |
| seguito | pari | 8 | 5 | 3 | 0 | 0 | 3 | 0 | 0 |
| seguito | peggiora | 196 | 143 | 53 | 4 | 4 | 39 | 6 | 0 |
| esito | migliora | 181 | 143 | 38 | 2 | 3 | 29 | 4 | −1 |
| esito | pari | 8 | 5 | 3 | 0 | 0 | 3 | 0 | 0 |
| esito | peggiora | 195 | 144 | 51 | 4 | 3 | 37 | 7 | +1 |
| media | migliora | 188 | 150 | 38 | 2 | 3 | 29 | 4 | −1 |
| media | pari | 8 | 5 | 3 | 0 | 0 | 3 | 0 | 0 |
| media | peggiora | 188 | 137 | 51 | 4 | 3 | 37 | 7 | +1 |

### D51 su C

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 177 | 126 | 51 | 3 | 6 | 36 | 6 | −3 |
| seguito | pari | 2 | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| seguito | peggiora | 205 | 130 | 75 | 5 | 3 | 56 | 11 | +2 |
| esito | migliora | 219 | 152 | 67 | 4 | 5 | 52 | 6 | −1 |
| esito | pari | 2 | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| esito | peggiora | 163 | 104 | 59 | 4 | 4 | 40 | 11 | 0 |
| media | migliora | 220 | 152 | 68 | 4 | 5 | 53 | 6 | −1 |
| media | pari | 2 | 1 | 1 | 0 | 0 | 1 | 0 | 0 |
| media | peggiora | 162 | 104 | 58 | 4 | 4 | 39 | 11 | 0 |

### D61 su D51

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 147 | 117 | 30 | 2 | 5 | 22 | 1 | −3 |
| seguito | pari | 6 | 4 | 2 | 0 | 0 | 1 | 1 | 0 |
| seguito | peggiora | 214 | 164 | 50 | 4 | 2 | 41 | 3 | +2 |
| esito | migliora | 173 | 134 | 39 | 5 | 5 | 28 | 1 | 0 |
| esito | pari | 6 | 4 | 2 | 0 | 0 | 1 | 1 | 0 |
| esito | peggiora | 188 | 147 | 41 | 1 | 2 | 35 | 3 | −1 |
| media | migliora | 183 | 143 | 40 | 5 | 5 | 29 | 1 | 0 |
| media | pari | 6 | 4 | 2 | 0 | 0 | 1 | 1 | 0 |
| media | peggiora | 178 | 138 | 40 | 1 | 2 | 34 | 3 | −1 |

### **Sei cicli**

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 1021 | 737 | 284 | 18 | 23 | 212 | 31 | −5 |
| seguito | pari | 38 | 26 | 12 | 0 | 0 | 10 | 2 | 0 |
| seguito | peggiora | 1226 | 774 | 452 | 30 | 21 | 353 | 48 | +9 |
| esito | migliora | 1144 | 796 | 348 | 25 | 27 | 264 | 32 | −2 |
| esito | pari | 39 | 27 | 12 | 0 | 0 | 10 | 2 | 0 |
| esito | peggiora | 1102 | 714 | 388 | 23 | 17 | 301 | 47 | +6 |
| media | migliora | 1152 | 806 | 346 | 23 | 26 | 265 | 32 | −3 |
| media | pari | 38 | 26 | 12 | 0 | 0 | 10 | 2 | 0 |
| media | peggiora | 1095 | 705 | 390 | 25 | 18 | 300 | 47 | +7 |

### D51 su C · R6

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 205 | 123 | 82 | 5 | 6 | 66 | 5 | −1 |
| seguito | pari | 5 | 3 | 2 | 0 | 0 | 1 | 1 | 0 |
| seguito | peggiora | 162 | 86 | 76 | 3 | 2 | 67 | 4 | +1 |
| esito | migliora | 192 | 108 | 84 | 5 | 5 | 67 | 7 | 0 |
| esito | pari | 5 | 3 | 2 | 0 | 0 | 1 | 1 | 0 |
| esito | peggiora | 175 | 101 | 74 | 3 | 3 | 66 | 2 | 0 |
| media | migliora | 192 | 111 | 81 | 4 | 5 | 66 | 6 | −1 |
| media | pari | 5 | 3 | 2 | 0 | 0 | 1 | 1 | 0 |
| media | peggiora | 175 | 98 | 77 | 4 | 3 | 67 | 3 | +1 |
