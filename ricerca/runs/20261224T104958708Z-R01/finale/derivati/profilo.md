## Profilo della quiescenza

Sessione diagnostica separata su 320 posizioni. Le 640 ricerche hanno prodotto 2.560 livelli. Per ogni livello la somma di ordinarie, primi ingressi e ricorsive coincide con l’incremento del contatore UCI. Q comprende ingressi e ricorsione, anche su uscita immediata dalla tabella delle trasposizioni (TT).

| Metodo | Livello | Ordinarie | Ingressi Q | Ricorsive Q | Totale | Q % | TT ordinaria | TT Q |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PVS | 1 | 320 | 12.348 | 58.745 | 71.413 | 99,552 | 0 | 2.096 |
| PVS | 2 | 12.289 | 30.585 | 182.313 | 225.187 | 94,543 | 0 | 9.599 |
| PVS | 3 | 38.543 | 412.807 | 317.440 | 768.790 | 94,987 | 1.771 | 27.557 |
| PVS | 4 | 422.447 | 748.725 | 2.212.151 | 3.383.323 | 87,514 | 9.236 | 179.688 |
| PVS | Tutti | 473.599 | 1.204.465 | 2.770.649 | 4.448.713 | 89,354 | 11.007 | 218.940 |
| SogliaConferma | 1 | 320 | 12.383 | 47.080 | 59.783 | 99,465 | 0 | 1.615 |
| SogliaConferma | 2 | 12.871 | 32.297 | 185.628 | 230.796 | 94,423 | 0 | 10.806 |
| SogliaConferma | 3 | 44.164 | 403.137 | 308.041 | 755.342 | 94,153 | 5.400 | 28.886 |
| SogliaConferma | 4 | 462.325 | 778.048 | 2.393.765 | 3.634.138 | 87,278 | 43.797 | 192.483 |
| SogliaConferma | Tutti | 519.680 | 1.225.865 | 2.934.514 | 4.680.059 | 88,896 | 49.197 | 233.790 |

Gli arresti statici escludono i reclami già sufficienti per il taglio. Gli scacchi contano nodi Q non terminali dopo la TT. Evasioni, catture e promozioni descrivono mosse realmente visitate in Q e possono sovrapporsi.

| Metodo | Livello | Arresti statici | In scacco | Evasioni | Catture | Promozioni |
| --- | --- | --- | --- | --- | --- | --- |
| PVS | 1 | 31.187 | 8.607 | 12.409 | 52.960 | 383 |
| PVS | 2 | 90.823 | 26.503 | 37.051 | 166.799 | 918 |
| PVS | 3 | 496.986 | 54.268 | 72.353 | 286.999 | 1.814 |
| PVS | 4 | 1.502.290 | 323.699 | 471.252 | 2.010.534 | 12.199 |
| PVS | Tutti | 2.121.286 | 413.077 | 593.065 | 2.517.292 | 15.314 |
| SogliaConferma | 1 | 28.343 | 6.944 | 9.772 | 42.666 | 362 |
| SogliaConferma | 2 | 90.826 | 26.576 | 37.733 | 169.450 | 737 |
| SogliaConferma | 3 | 481.709 | 53.057 | 70.218 | 278.793 | 1.981 |
| SogliaConferma | 4 | 1.575.820 | 343.610 | 500.321 | 2.177.340 | 13.179 |
| SogliaConferma | Tutti | 2.176.698 | 430.187 | 618.044 | 2.668.249 | 16.259 |

### Costo delle sequenze tattiche

Ogni sequenza conta il primo ingresso in Q e tutte le visite fino al ritorno, inclusi i rami alternativi. I quantili usano il rango arrotondato per eccesso fra le sequenze del gruppo. La coda comprende l’1% più costoso, arrotondato per eccesso in numero di sequenze. La sua quota è calcolata sulle visite Q.

| Metodo | Livello | Costo 1 (%) | Media | p50 | p90 | p95 | p99 | p99,9 | Max | Visite Q nella coda | Quota % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PVS | 1 | 72,741 | 5,757 | 1 | 11 | 22 | 76 | 294 | 2.035 | 22.117 | 31,11 |
| PVS | 2 | 39,17 | 6,961 | 3 | 14 | 24 | 70 | 250 | 1.202 | 46.855 | 22,008 |
| PVS | 3 | 91,742 | 1,769 | 1 | 1 | 4 | 15 | 80 | 1.744 | 196.422 | 26,898 |
| PVS | 4 | 52,604 | 3,955 | 1 | 8 | 12 | 34 | 126 | 1.510 | 565.578 | 19,102 |
| PVS | Tutti | 65,883 | 3,3 | 1 | 6 | 10 | 30 | 123 | 2.035 | 871.219 | 21,917 |
| SogliaConferma | 1 | 72,89 | 4,802 | 1 | 10 | 19 | 60 | 197 | 947 | 15.487 | 26,045 |
| SogliaConferma | 2 | 40,871 | 6,748 | 3 | 14 | 25 | 68 | 236 | 1.215 | 43.817 | 20,106 |
| SogliaConferma | 3 | 91,249 | 1,764 | 1 | 1 | 4 | 17 | 76 | 1.124 | 177.452 | 24,952 |
| SogliaConferma | 4 | 51,755 | 4,077 | 1 | 8 | 13 | 36 | 134 | 1.493 | 617.526 | 19,469 |
| SogliaConferma | Tutti | 64,67 | 3,394 | 1 | 6 | 11 | 32 | 125 | 1.493 | 892.545 | 21,453 |

PVS concentra il 89,354% delle visite in Q. La coda assorbe il 21,917% delle visite Q. Quote delle chiamate svolte in Q (generazioni 89,028%, ordinamenti 77,872%, valutazioni 100%).

SogliaConferma concentra il 88,896% delle visite in Q. La coda assorbe il 21,453% delle visite Q. Quote delle chiamate svolte in Q (generazioni 89,32%, ordinamenti 78,741%, valutazioni 99,991%).

### Lavoro per componente

La generazione conta la lista legale completa prima del filtro tattico. Il primo livello include la lista preliminare della radice. AlphaBeta e PVS la rigenerano a ogni livello, le modalità a soglia la riutilizzano. Le durate sommano il tempo trascorso (wall time) nelle sole chiamate strumentate e risentono della misura stessa. Da questi tempi non si ricavano consumo CPU o prestazioni a diagnostica spenta.

| Metodo | Livello | Ambito | Generazioni | Mosse legali | Ordinamenti | Mosse ordinate | Valutazioni | Generazione ms | Ordine ms | Valutazione ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PVS | 1 | Ordinaria | 640 | 23.820 | 320 | 11.910 | 0 | 2,49 | 1,609 | 0 |
| PVS | 1 | Q | 68.997 | 2.136.580 | 37.638 | 101.265 | 60.218 | 97,413 | 3,92 | 11,577 |
| PVS | 2 | Ordinaria | 12.289 | 462.612 | 12.289 | 462.612 | 0 | 15,424 | 53,18 | 0 |
| PVS | 2 | Q | 203.299 | 6.257.171 | 111.846 | 305.040 | 176.166 | 293,753 | 10,612 | 30,969 |
| PVS | 3 | Ordinaria | 36.772 | 1.317.255 | 36.733 | 1.317.255 | 0 | 48,277 | 149,69 | 0 |
| PVS | 3 | Q | 702.690 | 24.821.055 | 204.660 | 553.936 | 647.378 | 877,151 | 18,679 | 113,377 |
| PVS | 4 | Ordinaria | 413.211 | 15.976.848 | 412.877 | 15.976.848 | 0 | 518,867 | 1.863,538 | 0 |
| PVS | 4 | Q | 2.781.188 | 88.864.812 | 1.272.524 | 3.467.163 | 2.451.115 | 3.497,505 | 115,448 | 422,338 |
| PVS | Tutti | Ordinaria | 462.912 | 17.780.535 | 462.219 | 17.768.625 | 0 | 585,058 | 2.068,018 | 0 |
| PVS | Tutti | Q | 3.756.174 | 122.079.618 | 1.626.668 | 4.427.404 | 3.334.877 | 4.765,823 | 148,658 | 578,261 |
| SogliaConferma | 1 | Ordinaria | 320 | 11.910 | 320 | 11.910 | 320 | 1,529 | 1,752 | 0,241 |
| SogliaConferma | 1 | Q | 57.848 | 1.853.349 | 29.371 | 83.602 | 50.770 | 81,023 | 3,157 | 9,542 |
| SogliaConferma | 2 | Ordinaria | 12.551 | 472.059 | 12.871 | 483.969 | 0 | 15,761 | 57,59 | 0 |
| SogliaConferma | 2 | Q | 207.119 | 6.359.029 | 115.828 | 317.556 | 180.078 | 265,092 | 10,909 | 31,843 |
| SogliaConferma | 3 | Ordinaria | 38.444 | 1.377.336 | 38.728 | 1.389.246 | 0 | 49,407 | 155,638 | 0 |
| SogliaConferma | 3 | Q | 682.292 | 24.142.426 | 199.757 | 544.103 | 628.409 | 838,95 | 18,568 | 107,151 |
| SogliaConferma | 4 | Ordinaria | 418.208 | 16.126.154 | 418.347 | 16.138.064 | 0 | 525,091 | 1.932,517 | 0 |
| SogliaConferma | 4 | Q | 2.979.330 | 95.343.978 | 1.396.808 | 3.840.105 | 2.629.018 | 3.745,074 | 130,944 | 456,476 |
| SogliaConferma | Tutti | Ordinaria | 469.523 | 17.987.459 | 470.266 | 18.023.189 | 320 | 591,789 | 2.147,497 | 0,241 |
| SogliaConferma | Tutti | Q | 3.926.589 | 127.698.782 | 1.741.764 | 4.785.366 | 3.488.275 | 4.930,139 | 163,578 | 605,012 |

### Esempi prefissati

Il percorso va dalla radice al primo ingresso della sequenza più costosa dell’ultimo livello per ciascun caso. La profondità massima è espressa in semimosse dalla radice.

| Metodo | ID | Livello | Percorso UCI | Costo | Ricorsive | Profondità massima |
| --- | --- | --- | --- | --- | --- | --- |
| PVS | 03SUf | 4 | h2h4 f7f5 g4g6 d4c2 | 347 | 346 | 17 |
| PVS | 022Py | 4 | g4f4 c6c5 h2h4 b8d7 | 1.510 | 1.509 | 27 |
| PVS | 03eEH | 4 | f6d5 c4d5 c6c7 d5e6 | 707 | 706 | 24 |
| PVS | 02y4j | 4 | d3e4 g7g5 e4g6 d6d5 | 312 | 311 | 18 |
| SogliaConferma | 03SUf | 4 | d2g5 e5f6 h2h4 f6g5 | 367 | 366 | 14 |
| SogliaConferma | 022Py | 4 | g4f4 c6c5 h2h4 b8d7 | 1.493 | 1.492 | 27 |
| SogliaConferma | 03eEH | 4 | f6d5 c4d5 c6c7 d5e6 | 666 | 665 | 24 |
| SogliaConferma | 02y4j | 4 | b2a1 f7f5 d3c2 e4f2 | 760 | 759 | 19 |
