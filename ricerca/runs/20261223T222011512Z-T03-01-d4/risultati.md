# T03-01 · Ordine delle rivali a profondità 4

Run `20261223T222011512Z-T03-01-d4` · [Suite Release](../20261223T221818287Z-T03-01/verifica.json) · [Configurazione e hash](manifest.json) · [Esito della raccolta](raccolta.json) · [Dati per FEN](posizioni.csv)

## Copertura e controlli

Le 320 FEN di [T02-01C](../20261223T214130553Z-T02-01C/risultati.md) comprendono 160 brevi e 160 lunghe, senza esclusioni. Un unico eseguibile Release, un thread di ricerca e TT da 120 MiB con una nuova generazione a ogni `go`. Dopo sei ricerche su due FEN esterne, tre repliche appaiate di `go depth 4` per metodo e posizione. Calendario di T02-01C con seme 20261223, rotazione delle prove da 50 ms usata solo per l’ordine. Ciascun metodo occupa una volta ciascuno dei tre posti per FEN.

Tutte le 2.880 ricerche hanno completato d4. In 3.840 terne di risultati per livello la mossa coincide e il punteggio esatto di PVS rientra in entrambi gli intervalli. Stessi nodi, mosse e intervalli fra Soglia e SogliaU3 in tutti i 2.880 confronti fino a d3. Tutte le repliche riproducono i conteggi. Zero scostamenti su 2.560 livelli storici di PVS e Soglia per mosse, limiti e visite. I vecchi budget erano diversi, quindi i tempi storici non sono appaiati.

Il tempo esterno monotono include le pipe UCI e il lavoro di salvataggio e selezione delle priorità. Preparazione della posizione, verifiche e scritture su disco sono fuori intervallo. Le 640 ricerche diagnostiche in un processo successivo riproducono mosse, limiti e conteggi. I loro tempi sono esclusi dalle statistiche.

## Visite del quarto livello

**SogliaU3 rispetto a Soglia** · +0,0182% con IC 95% da -0,3258% a +0,4280%. Esito **inconcludente**.

Ogni FEN conta una volta. Si sottrae al cumulativo di d4 quello di d3 dopo aver verificato che le tre repliche concordino sulle visite di ogni livello. La variazione è 100 × (ΣA − ΣB) / ΣB. I valori negativi indicano un risparmio. Le colonne − / = / + contano le FEN con costo minore, uguale o maggiore per A.

Per ciascun confronto si estraggono con rimpiazzo le FEN appaiate del gruppo e si ricalcola il rapporto delle somme in ciascuno dei 10.000 campioni. ID in ordine ASCII, Mulberry32 con seme 123456789. Intervallo percentile al 2,5% e 97,5% con rango arrotondato per eccesso. Se include zero, il risultato è inconcludente. I confronti secondari sono descrittivi.

| Gruppo | A − B | FEN | Visite A | Visite B | Δ visite | Variazione | IC 95% | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaU3 − Soglia | 320 | 3.675.249 | 3.674.579 | +670 | +0,0182% | -0,3258% a +0,4280% | 65 / 224 / 31 |
| Totale | SogliaU3 − PVS | 320 | 3.675.249 | 3.383.323 | +291.926 | +8,6284% | +3,7247% a +14,1729% | 171 / 0 / 149 |
| Totale | Soglia − PVS | 320 | 3.674.579 | 3.383.323 | +291.256 | +8,6086% | +3,7862% a +13,9915% | 172 / 0 / 148 |
| Brevi | SogliaU3 − Soglia | 160 | 1.888.991 | 1.888.319 | +672 | +0,0356% | -0,6282% a +0,7824% | 35 / 111 / 14 |
| Brevi | SogliaU3 − PVS | 160 | 1.888.991 | 1.740.574 | +148.417 | +8,5269% | +1,8075% a +16,3594% | 88 / 0 / 72 |
| Brevi | Soglia − PVS | 160 | 1.888.319 | 1.740.574 | +147.745 | +8,4883% | +2,0112% a +15,9434% | 89 / 0 / 71 |
| Lunghe | SogliaU3 − Soglia | 160 | 1.786.258 | 1.786.260 | -2 | -0,0001% | -0,0616% a +0,0533% | 30 / 113 / 17 |
| Lunghe | SogliaU3 − PVS | 160 | 1.786.258 | 1.642.749 | +143.509 | +8,7359% | +2,1386% a +16,6716% | 83 / 0 / 77 |
| Lunghe | Soglia − PVS | 160 | 1.786.260 | 1.642.749 | +143.511 | +8,7360% | +2,1327% a +16,6789% | 83 / 0 / 77 |

Sul quarto livello SogliaU3 risparmia complessivamente 8.185 visite nelle posizioni dove costa meno di Soglia e ne aggiunge 8.855 nelle altre. Il saldo è di +670 visite.

## Visite cumulative fino a d4

| Gruppo | A − B | FEN | Visite A | Visite B | Δ visite | Variazione | IC 95% | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaU3 − Soglia | 320 | 4.721.170 | 4.720.500 | +670 | +0,0142% | -0,2530% a +0,3349% | 65 / 224 / 31 |
| Totale | SogliaU3 − PVS | 320 | 4.721.170 | 4.448.713 | +272.457 | +6,1244% | +2,2242% a +10,4228% | 186 / 0 / 134 |
| Totale | Soglia − PVS | 320 | 4.720.500 | 4.448.713 | +271.787 | +6,1093% | +2,2790% a +10,3625% | 187 / 0 / 133 |
| Brevi | SogliaU3 − Soglia | 160 | 2.417.950 | 2.417.278 | +672 | +0,0278% | -0,4894% a +0,6187% | 35 / 111 / 14 |
| Brevi | SogliaU3 − PVS | 160 | 2.417.950 | 2.253.809 | +164.141 | +7,2828% | +1,6842% a +13,4923% | 91 / 0 / 69 |
| Brevi | Soglia − PVS | 160 | 2.417.278 | 2.253.809 | +163.469 | +7,2530% | +1,8182% a +13,2292% | 92 / 0 / 68 |
| Lunghe | SogliaU3 − Soglia | 160 | 2.303.220 | 2.303.222 | -2 | -0,0001% | -0,0477% a +0,0410% | 30 / 113 / 17 |
| Lunghe | SogliaU3 − PVS | 160 | 2.303.220 | 2.194.904 | +108.316 | +4,9349% | -0,2681% a +11,1915% | 95 / 0 / 65 |
| Lunghe | Soglia − PVS | 160 | 2.303.222 | 2.194.904 | +108.318 | +4,9350% | -0,2654% a +11,1937% | 95 / 0 / 65 |

## Lavoro per metodo

I totali usano una sola replica per FEN. Le visite comprendono anche quelle ripetute e la quiescenza (Q). I contatori finali coprono tutti e quattro i livelli. I riusi TT sono quelli risolutivi.

| Gruppo | Metodo | Cumulativo d3 | Solo d4 | Cumulativo d4 | Q | Valutazioni | Riusi TT | Decisioni / aperte | Domande / interrotte | Sondaggi / seconde |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaU3 | 1.045.921 | 3.675.249 | 4.721.170 | 4.207.961 | 3.528.748 | 280.016 | 1.280 / 1.154 | 50.401 / 0 | 0 / 0 |
| Totale | Soglia | 1.045.921 | 3.674.579 | 4.720.500 | 4.207.298 | 3.527.869 | 280.047 | 1.280 / 1.154 | 50.401 / 0 | 0 / 0 |
| Totale | PVS | 1.065.390 | 3.383.323 | 4.448.713 | 3.975.114 | 3.334.877 | 229.947 | 1.280 / 0 | 0 / 0 | 125.995 / 2.343 |
| Brevi | SogliaU3 | 528.959 | 1.888.991 | 2.417.950 | 2.162.037 | 1.826.698 | 135.120 | 640 / 589 | 25.249 / 0 | 0 / 0 |
| Brevi | Soglia | 528.959 | 1.888.319 | 2.417.278 | 2.161.368 | 1.825.814 | 135.116 | 640 / 589 | 25.249 / 0 | 0 / 0 |
| Brevi | PVS | 513.235 | 1.740.574 | 2.253.809 | 2.015.137 | 1.702.838 | 112.724 | 640 / 0 | 0 / 0 | 60.358 / 1.044 |
| Lunghe | SogliaU3 | 516.962 | 1.786.258 | 2.303.220 | 2.045.924 | 1.702.050 | 144.896 | 640 / 565 | 25.152 / 0 | 0 / 0 |
| Lunghe | Soglia | 516.962 | 1.786.260 | 2.303.222 | 2.045.930 | 1.702.055 | 144.931 | 640 / 565 | 25.152 / 0 | 0 / 0 |
| Lunghe | PVS | 552.155 | 1.642.749 | 2.194.904 | 1.959.977 | 1.632.039 | 117.223 | 640 / 0 | 0 / 0 | 65.637 / 1.299 |

## Tempi fino a d4

Tempi in ms su tutte le ricerche, dal comando `go` alla risposta `bestmove` per il tempo esterno e secondo il contatore del motore per quello interno. Per FEN si usa la media delle tre repliche. La mediana usa i due valori centrali quando il numero è pari. Il p95 usa il rango arrotondato per eccesso.

| Gruppo | Metodo | Ricerche | Esterno totale | Med. / p95 | Per FEN med. / p95 | Interno totale | Med. / p95 | Per FEN med. / p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaU3 | 960 | 32.314,579 | 26,219 / 85,913 | 27,058 / 84,677 | 31.660,000 | 26,000 / 85,000 | 26,333 / 84,000 |
| Totale | Soglia | 960 | 32.007,020 | 26,245 / 84,232 | 26,176 / 80,061 | 31.382,000 | 26,000 / 84,000 | 25,667 / 79,667 |
| Totale | PVS | 960 | 30.997,204 | 26,203 / 79,940 | 26,756 / 79,873 | 30.353,000 | 26,000 / 79,000 | 26,333 / 79,333 |
| Brevi | SogliaU3 | 480 | 16.575,971 | 26,669 / 89,261 | 27,649 / 87,931 | 16.243,000 | 26,000 / 89,000 | 27,000 / 87,333 |
| Brevi | Soglia | 480 | 16.273,410 | 26,627 / 86,837 | 26,805 / 86,806 | 15.965,000 | 26,000 / 86,000 | 26,167 / 86,333 |
| Brevi | PVS | 480 | 15.892,140 | 25,765 / 91,322 | 26,672 / 95,452 | 15.564,000 | 25,000 / 91,000 | 26,167 / 95,000 |
| Lunghe | SogliaU3 | 480 | 15.738,608 | 26,006 / 79,966 | 26,306 / 76,050 | 15.417,000 | 25,000 / 79,000 | 25,667 / 75,333 |
| Lunghe | Soglia | 480 | 15.733,610 | 25,969 / 74,999 | 26,060 / 74,426 | 15.417,000 | 25,000 / 74,000 | 25,333 / 73,667 |
| Lunghe | PVS | 480 | 15.105,064 | 26,444 / 70,596 | 26,940 / 64,706 | 14.789,000 | 26,000 / 70,000 | 26,333 / 64,000 |

Ogni differenza confronta i tempi di A e B sulla stessa FEN nella stessa replica. La variazione percentuale confronta i tempi totali. Le distribuzioni riassumono prima le singole differenze e poi la loro media per FEN. Le colonne − / = / + contano i confronti più rapidi, uguali o più lenti per A.

### Tempo esterno · differenze appaiate in ms

| Gruppo | A − B | Δ totale | Variazione | Δ medio | Coppie med. / p95 | Coppie − / = / + | FEN med. / p95 | FEN − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaU3 − Soglia | +307,558 | +0,9609% | +0,320 | 0,005 / 4,232 | 479 / 0 / 481 | 0,017 / 4,164 | 155 / 0 / 165 |
| Totale | SogliaU3 − PVS | +1.317,374 | +4,2500% | +1,372 | -0,276 / 19,516 | 524 / 0 / 436 | -0,348 / 20,348 | 183 / 0 / 137 |
| Totale | Soglia − PVS | +1.009,816 | +3,2578% | +1,052 | -0,293 / 19,882 | 551 / 0 / 409 | -0,265 / 17,349 | 175 / 0 / 145 |
| Brevi | SogliaU3 − Soglia | +302,560 | +1,8592% | +0,630 | 0,023 / 4,302 | 237 / 0 / 243 | 0,013 / 5,336 | 79 / 0 / 81 |
| Brevi | SogliaU3 − PVS | +683,831 | +4,3029% | +1,425 | -0,289 / 19,703 | 260 / 0 / 220 | -0,323 / 20,348 | 91 / 0 / 69 |
| Brevi | Soglia − PVS | +381,270 | +2,3991% | +0,794 | -0,265 / 19,950 | 273 / 0 / 207 | -0,239 / 15,784 | 87 / 0 / 73 |
| Lunghe | SogliaU3 − Soglia | +4,998 | +0,0318% | +0,010 | -0,006 / 4,070 | 242 / 0 / 238 | 0,019 / 2,689 | 76 / 0 / 84 |
| Lunghe | SogliaU3 − PVS | +633,544 | +4,1942% | +1,320 | -0,248 / 18,727 | 264 / 0 / 216 | -0,427 / 18,587 | 92 / 0 / 68 |
| Lunghe | Soglia − PVS | +628,546 | +4,1612% | +1,309 | -0,375 / 18,908 | 278 / 0 / 202 | -0,277 / 17,349 | 88 / 0 / 72 |

### Tempo interno · differenze appaiate in ms

| Gruppo | A − B | Δ totale | Variazione | Δ medio | Coppie med. / p95 | Coppie − / = / + | FEN med. / p95 | FEN − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaU3 − Soglia | +278,000 | +0,8859% | +0,290 | 0,000 / 4,000 | 282 / 407 / 271 | 0,000 / 4,333 | 141 / 50 / 129 |
| Totale | SogliaU3 − PVS | +1.307,000 | +4,3060% | +1,361 | 0,000 / 19,000 | 448 / 154 / 358 | -0,333 / 20,333 | 170 / 19 / 131 |
| Totale | Soglia − PVS | +1.029,000 | +3,3901% | +1,072 | 0,000 / 20,000 | 442 / 171 / 347 | -0,333 / 17,333 | 166 / 23 / 131 |
| Brevi | SogliaU3 − Soglia | +278,000 | +1,7413% | +0,579 | 0,000 / 4,000 | 150 / 194 / 136 | 0,000 / 5,333 | 74 / 25 / 61 |
| Brevi | SogliaU3 − PVS | +679,000 | +4,3626% | +1,415 | 0,000 / 20,000 | 225 / 83 / 172 | -0,333 / 20,333 | 84 / 10 / 66 |
| Brevi | Soglia − PVS | +401,000 | +2,5765% | +0,835 | 0,000 / 20,000 | 213 / 91 / 176 | -0,167 / 15,667 | 80 / 13 / 67 |
| Lunghe | SogliaU3 − Soglia | 0,000 | 0,0000% | 0,000 | 0,000 / 4,000 | 132 / 213 / 135 | 0,000 / 3,000 | 67 / 25 / 68 |
| Lunghe | SogliaU3 − PVS | +628,000 | +4,2464% | +1,308 | 0,000 / 19,000 | 223 / 71 / 186 | -0,333 / 18,333 | 86 / 9 / 65 |
| Lunghe | Soglia − PVS | +628,000 | +4,2464% | +1,308 | 0,000 / 19,000 | 229 / 80 / 171 | -0,333 / 17,333 | 86 / 10 / 64 |

## Ordine delle domande a d4

La sequenza cambia in **271 FEN su 320**. La prima rivale cambia in 220 FEN. Le tracce derivano da prove separate dal cronometraggio.

I conteggi riguardano SogliaU3. C’è scelta quando almeno due rivali possono ancora prevalere. Se più rivali condividono il valore più alto di U3, prevale la prima secondo l’ordine stabile. La riga con tutte le priorità uguali è un sottoinsieme di queste parità. Il valore 29.999 è il massimo iniziale. La stessa mossa può ricevere più domande.

| Caso | Occorrenze | FEN interessate |
|---|---:|---:|
| Candidate alla radice | 11.910 | 320 |
| Candidate con U3 = 29.999 | 311 | 311 |
| Domande a d4, incluse quelle per raggiungere la stima | 13.189 | 320 |
| Domande a mosse con U3 = 29.999 | 502 | 311 |
| Domande a rivali | 9.953 | 277 |
| Una sola rivale ammissibile | 286 | 277 |
| Scelta tra almeno due rivali | 9.667 | 274 |
| Più rivali a pari priorità massima | 4.185 | 264 |
| Tutte le rivali a pari priorità, con scelta | 69 | 37 |
| Rivale interrogata con U3 = 29.999 | 75 | 22 |
| U3 = 29.999 con scelta | 70 | 21 |
| U3 = 29.999 senza scelta | 5 | 1 |
| Rivale diversa dalla prima ammissibile nello stesso stato | 8.327 | 271 |

La ricostruzione verifica l’ordine, le soglie, gli intervalli e le visite delle domande a d3 e d4. Per ogni candidata controlla che gli intervalli finali dei due metodi si sovrappongano. La verifica esaustiva delle risposte resta limitata ai casi piccoli della suite.

### Maggiori differenze di visite

La domanda è numerata da 1 all’inizio di d4, inclusa la ricerca della prima mossa che raggiunge la stima. Per ogni metodo sono indicati mossa, U3, soglia e visite alla prima divergenza. Per Soglia si mostra U3 ricostruito, che il controllo non usa. Il saldo copre l’intero quarto livello.

| ID | Domanda | Soglia · mossa / U3 / soglia / visite | SogliaU3 · mossa / U3 / soglia / visite | d4 Soglia | d4 SogliaU3 | Δ visite |
|---|---:|---|---|---:|---:|---:|
| 025si | 2 | d4f2 / -272 / -140 / 404 | h7h5 / -141 / -140 / 1.438 | 35.178 | 32.650 | -2.528 |
| 01WWp | 2 | e5f6 / -488 / -371 / 195 | d3e4 / -475 / -371 / 1.414 | 19.915 | 17.940 | -1.975 |
| 00UZP | 3 | g6d6 / -226 / -200 / 603 | g4e2 / -201 / -200 / 2.784 | 22.481 | 21.151 | -1.330 |
| 04uI2 | 2 | g3g7 / -921 / -403 / 143 | g3f3 / -409 / -403 / 3.142 | 94.980 | 100.967 | +5.987 |
| 05DNW | 2 | e6e5 / -121 / -119 / 604 | g8g5 / -120 / -119 / 429 | 15.605 | 16.980 | +1.375 |
| 00pny | 2 | e5c6 / -206 / -41 / 77 | f3h3 / -42 / -41 / 148 | 8.147 | 8.684 | +537 |

Il costo della prima domanda diversa spiega solo una parte del confronto. Le risposte successive possono cambiare le soglie e le rivali ancora ammissibili.

- **025si** · `rq1r2k1/5p1p/1pR3p1/1P6/3bN3/3P2PP/5P2/3Q1RK1 b - - 7 28`
- **01WWp** · `r4r2/4bpkp/p4npN/3bB3/7Q/Pq1B1P1P/6P1/R6K w - - 3 27`
- **00UZP** · `5r1k/pQ4p1/6qp/5r2/3Pp1b1/2P5/P2B1PPP/R4R1K b - - 0 22`
- **04uI2** · `r4rk1/p3ppb1/2n4p/1pBpPp2/2pP1N2/2P3Q1/3qB1PP/5RK1 w - - 2 23`
- **05DNW** · `6rk/8/4r2p/2ppNq2/Pb1p1P2/1P1P3P/4R2Q/5R1K b - - 2 38`
- **00pny** · `3r2rk/p3b2p/2n2p2/2pnNPP1/1p1p3q/3P1Q2/PPP3B1/R1B1R1K1 w - - 0 25`

## Limiti

Il confronto riguarda la profondità 4 e queste posizioni di sviluppo. L’intervallo ricampiona le FEN, senza modellare eventuali dipendenze fra posizioni. I tempi dipendono da macchina e carico. Nessuna stima Elo o generalizzazione ad altre profondità.
