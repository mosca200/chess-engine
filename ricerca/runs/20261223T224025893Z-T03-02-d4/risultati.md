# T03-02 · Verifica della favorita a profondità 4

Run `20261223T224025893Z-T03-02-d4` · [Suite Release](../20261223T223835200Z-T03-02/verifica.json) · [Configurazione e hash](manifest.json) · [Esito della raccolta](raccolta.json) · [Dati per FEN](posizioni.csv)

## Copertura e controlli

Le 320 FEN di [T03-01](../20261223T222011512Z-T03-01-d4/risultati.md) comprendono 160 brevi e 160 lunghe, senza esclusioni. Un unico eseguibile Release, un thread di ricerca e TT da 120 MiB con una nuova generazione a ogni `go`. Dopo sei ricerche su due FEN esterne, tre repliche appaiate di `go depth 4` per metodo e posizione. Calendario di T03-01 con seme 20261223 e SogliaConferma al posto di SogliaU3. Ciascun metodo occupa una volta ciascuno dei tre posti per FEN.

Tutte le 2.880 ricerche hanno completato d4. In 3.840 terne di risultati per livello la mossa coincide e il punteggio esatto di PVS rientra in entrambi gli intervalli. Stessi nodi, mosse e intervalli fra Soglia e SogliaConferma in tutti i 2.880 confronti fino a d3. Tutte le repliche riproducono i conteggi. Zero scostamenti su 2.560 livelli storici di PVS e Soglia per mosse, limiti e visite. Coincidono anche le tracce di Soglia a d3 e d4 con quelle pubblicate in T03-01.

Il tempo esterno monotono include le pipe UCI, la selezione e la conferma. Preparazione della posizione, verifiche e scritture su disco sono fuori intervallo. Le 640 ricerche diagnostiche in un processo successivo riproducono mosse, limiti e conteggi. I loro tempi sono esclusi dalle statistiche.

## Visite del quarto livello

**SogliaConferma rispetto a Soglia** · -1,1006% con IC 95% da -2,2231% a -0,0336%. Esito **risparmio**.

Ogni FEN conta una volta. Si sottrae al cumulativo di d4 quello di d3 dopo aver verificato che le tre repliche concordino sulle visite di ogni livello. La variazione è 100 × (ΣA − ΣB) / ΣB. I valori negativi indicano un risparmio. Le colonne − / = / + contano le FEN con costo minore, uguale o maggiore per A.

Per ciascun confronto si estraggono con rimpiazzo le FEN appaiate del gruppo e si ricalcola il rapporto delle somme in ciascuno dei 10.000 campioni. ID in ordine ASCII, Mulberry32 con seme 123456789. Intervallo percentile al 2,5% e 97,5% con rango arrotondato per eccesso. Se include zero, il risultato è inconcludente. I confronti secondari sono descrittivi.

| Gruppo | A − B | FEN | Visite A | Visite B | Δ visite | Variazione | IC 95% | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | 320 | 3.634.138 | 3.674.579 | -40.441 | -1,1006% | -2,2231% a -0,0336% | 83 / 51 / 186 |
| Totale | SogliaConferma − PVS | 320 | 3.634.138 | 3.383.323 | +250.815 | +7,4133% | +2,8570% a +12,6406% | 137 / 0 / 183 |
| Totale | Soglia − PVS | 320 | 3.674.579 | 3.383.323 | +291.256 | +8,6086% | +3,7862% a +13,9915% | 172 / 0 / 148 |
| Brevi | SogliaConferma − Soglia | 160 | 1.861.115 | 1.888.319 | -27.204 | -1,4406% | -3,2183% a +0,1068% | 39 / 24 / 97 |
| Brevi | SogliaConferma − PVS | 160 | 1.861.115 | 1.740.574 | +120.541 | +6,9254% | +0,6027% a +14,2369% | 73 / 0 / 87 |
| Brevi | Soglia − PVS | 160 | 1.888.319 | 1.740.574 | +147.745 | +8,4883% | +2,0112% a +15,9434% | 89 / 0 / 71 |
| Lunghe | SogliaConferma − Soglia | 160 | 1.773.023 | 1.786.260 | -13.237 | -0,7410% | -2,1792% a +0,5276% | 44 / 27 / 89 |
| Lunghe | SogliaConferma − PVS | 160 | 1.773.023 | 1.642.749 | +130.274 | +7,9302% | +1,8534% a +15,3688% | 64 / 0 / 96 |
| Lunghe | Soglia − PVS | 160 | 1.786.260 | 1.642.749 | +143.511 | +8,7360% | +2,1327% a +16,6789% | 83 / 0 / 77 |

Sul quarto livello SogliaConferma risparmia complessivamente 87.528 visite nelle posizioni dove costa meno di Soglia e ne aggiunge 47.087 nelle altre. Il saldo è di -40.441 visite.

## Visite cumulative fino a d4

| Gruppo | A − B | FEN | Visite A | Visite B | Δ visite | Variazione | IC 95% | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | 320 | 4.680.059 | 4.720.500 | -40.441 | -0,8567% | -1,7383% a -0,0260% | 83 / 51 / 186 |
| Totale | SogliaConferma − PVS | 320 | 4.680.059 | 4.448.713 | +231.346 | +5,2003% | +1,6121% a +9,2703% | 180 / 1 / 139 |
| Totale | Soglia − PVS | 320 | 4.720.500 | 4.448.713 | +271.787 | +6,1093% | +2,2790% a +10,3625% | 187 / 0 / 133 |
| Brevi | SogliaConferma − Soglia | 160 | 2.390.074 | 2.417.278 | -27.204 | -1,1254% | -2,5282% a +0,0845% | 39 / 24 / 97 |
| Brevi | SogliaConferma − PVS | 160 | 2.390.074 | 2.253.809 | +136.265 | +6,0460% | +0,8477% a +12,0045% | 89 / 1 / 70 |
| Brevi | Soglia − PVS | 160 | 2.417.278 | 2.253.809 | +163.469 | +7,2530% | +1,8182% a +13,2292% | 92 / 0 / 68 |
| Lunghe | SogliaConferma − Soglia | 160 | 2.289.985 | 2.303.222 | -13.237 | -0,5747% | -1,7054% a +0,4061% | 44 / 27 / 89 |
| Lunghe | SogliaConferma − PVS | 160 | 2.289.985 | 2.194.904 | +95.081 | +4,3319% | -0,4611% a +10,1540% | 91 / 0 / 69 |
| Lunghe | Soglia − PVS | 160 | 2.303.222 | 2.194.904 | +108.318 | +4,9350% | -0,2654% a +11,1937% | 95 / 0 / 65 |

## Lavoro per metodo

I totali usano una sola replica per FEN. Le visite comprendono anche quelle ripetute e la quiescenza (Q). I contatori finali coprono tutti e quattro i livelli. I riusi TT sono quelli risolutivi.

| Gruppo | Metodo | Cumulativo d3 | Solo d4 | Cumulativo d4 | Q | Valutazioni | Riusi TT | Decisioni / aperte | Domande / interrotte | Sondaggi / seconde |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma | 1.045.921 | 3.634.138 | 4.680.059 | 4.160.379 | 3.488.595 | 282.987 | 1.280 / 1.094 | 50.648 / 0 | 0 / 0 |
| Totale | Soglia | 1.045.921 | 3.674.579 | 4.720.500 | 4.207.298 | 3.527.869 | 280.047 | 1.280 / 1.154 | 50.401 / 0 | 0 / 0 |
| Totale | PVS | 1.065.390 | 3.383.323 | 4.448.713 | 3.975.114 | 3.334.877 | 229.947 | 1.280 / 0 | 0 / 0 | 125.995 / 2.343 |
| Brevi | SogliaConferma | 528.959 | 1.861.115 | 2.390.074 | 2.130.594 | 1.799.125 | 137.400 | 640 / 560 | 25.381 / 0 | 0 / 0 |
| Brevi | Soglia | 528.959 | 1.888.319 | 2.417.278 | 2.161.368 | 1.825.814 | 135.116 | 640 / 589 | 25.249 / 0 | 0 / 0 |
| Brevi | PVS | 513.235 | 1.740.574 | 2.253.809 | 2.015.137 | 1.702.838 | 112.724 | 640 / 0 | 0 / 0 | 60.358 / 1.044 |
| Lunghe | SogliaConferma | 516.962 | 1.773.023 | 2.289.985 | 2.029.785 | 1.689.470 | 145.587 | 640 / 534 | 25.267 / 0 | 0 / 0 |
| Lunghe | Soglia | 516.962 | 1.786.260 | 2.303.222 | 2.045.930 | 1.702.055 | 144.931 | 640 / 565 | 25.152 / 0 | 0 / 0 |
| Lunghe | PVS | 552.155 | 1.642.749 | 2.194.904 | 1.959.977 | 1.632.039 | 117.223 | 640 / 0 | 0 / 0 | 65.637 / 1.299 |

## Tempi fino a d4

Tempi in ms su tutte le ricerche, dal comando `go` alla risposta `bestmove` per il tempo esterno e secondo il contatore del motore per quello interno. Per FEN si usa la media delle tre repliche. La mediana usa i due valori centrali quando il numero è pari. Il p95 usa il rango arrotondato per eccesso.

| Gruppo | Metodo | Ricerche | Esterno totale | Med. / p95 | Per FEN med. / p95 | Interno totale | Med. / p95 | Per FEN med. / p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma | 960 | 30.763,416 | 25,576 / 78,828 | 25,503 / 75,681 | 30.145,000 | 25,000 / 78,000 | 25,000 / 75,333 |
| Totale | Soglia | 960 | 30.982,571 | 25,926 / 79,365 | 26,061 / 78,278 | 30.354,000 | 25,000 / 79,000 | 25,333 / 77,667 |
| Totale | PVS | 960 | 29.586,318 | 25,334 / 77,199 | 25,184 / 76,252 | 28.965,000 | 25,000 / 77,000 | 24,667 / 75,667 |
| Brevi | SogliaConferma | 480 | 15.751,259 | 25,585 / 84,268 | 25,378 / 82,270 | 15.451,000 | 25,000 / 84,000 | 24,667 / 81,667 |
| Brevi | Soglia | 480 | 15.889,970 | 26,377 / 83,430 | 26,641 / 84,559 | 15.579,000 | 26,000 / 83,000 | 26,000 / 84,000 |
| Brevi | PVS | 480 | 15.104,270 | 25,061 / 82,943 | 25,181 / 80,315 | 14.791,000 | 24,000 / 82,000 | 24,333 / 79,667 |
| Lunghe | SogliaConferma | 480 | 15.012,157 | 25,517 / 69,468 | 25,678 / 68,450 | 14.694,000 | 25,000 / 69,000 | 25,000 / 68,000 |
| Lunghe | Soglia | 480 | 15.092,600 | 25,479 / 73,336 | 25,834 / 70,420 | 14.775,000 | 25,000 / 73,000 | 25,333 / 69,667 |
| Lunghe | PVS | 480 | 14.482,048 | 25,583 / 69,561 | 25,252 / 64,673 | 14.174,000 | 25,000 / 69,000 | 24,667 / 63,667 |

Ogni differenza confronta i tempi di A e B sulla stessa FEN nella stessa replica. La variazione percentuale confronta i tempi totali. Le distribuzioni riassumono prima le singole differenze e poi la loro media per FEN. Le colonne − / = / + contano i confronti più rapidi, uguali o più lenti per A.

### Tempo esterno · differenze appaiate in ms

| Gruppo | A − B | Δ totale | Variazione | Δ medio | Coppie med. / p95 | Coppie − / = / + | FEN med. / p95 | FEN − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | -219,154 | -0,7073% | -0,228 | 0,035 / 2,264 | 463 / 0 / 497 | 0,053 / 2,345 | 152 / 0 / 168 |
| Totale | SogliaConferma − PVS | +1.177,098 | +3,9785% | +1,226 | -0,076 / 12,431 | 499 / 0 / 461 | -0,067 / 12,393 | 165 / 0 / 155 |
| Totale | Soglia − PVS | +1.396,252 | +4,7193% | +1,454 | -0,292 / 18,612 | 527 / 0 / 433 | -0,219 / 16,367 | 178 / 0 / 142 |
| Brevi | SogliaConferma − Soglia | -138,711 | -0,8729% | -0,289 | 0,013 / 2,196 | 237 / 0 / 243 | -0,013 / 2,398 | 81 / 0 / 79 |
| Brevi | SogliaConferma − PVS | +646,989 | +4,2835% | +1,348 | -0,088 / 11,952 | 252 / 0 / 228 | -0,069 / 12,393 | 86 / 0 / 74 |
| Brevi | Soglia − PVS | +785,701 | +5,2018% | +1,637 | -0,204 / 18,701 | 259 / 0 / 221 | -0,087 / 16,367 | 88 / 0 / 72 |
| Lunghe | SogliaConferma − Soglia | -80,443 | -0,5330% | -0,168 | 0,059 / 2,264 | 226 / 0 / 254 | 0,070 / 2,130 | 71 / 0 / 89 |
| Lunghe | SogliaConferma − PVS | +530,109 | +3,6605% | +1,104 | -0,067 / 12,431 | 247 / 0 / 233 | 0,010 / 11,129 | 79 / 0 / 81 |
| Lunghe | Soglia − PVS | +610,552 | +4,2159% | +1,272 | -0,376 / 18,135 | 268 / 0 / 212 | -0,372 / 13,362 | 90 / 0 / 70 |

### Tempo interno · differenze appaiate in ms

| Gruppo | A − B | Δ totale | Variazione | Δ medio | Coppie med. / p95 | Coppie − / = / + | FEN med. / p95 | FEN − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | -209,000 | -0,6885% | -0,218 | 0,000 / 2,000 | 284 / 379 / 297 | 0,000 / 2,333 | 126 / 66 / 128 |
| Totale | SogliaConferma − PVS | +1.180,000 | +4,0739% | +1,229 | 0,000 / 13,000 | 370 / 221 / 369 | 0,000 / 12,333 | 147 / 30 / 143 |
| Totale | Soglia − PVS | +1.389,000 | +4,7954% | +1,447 | 0,000 / 18,000 | 429 / 172 / 359 | -0,333 / 16,333 | 164 / 23 / 133 |
| Brevi | SogliaConferma − Soglia | -128,000 | -0,8216% | -0,267 | 0,000 / 2,000 | 160 / 171 / 149 | 0,000 / 2,333 | 70 / 27 / 63 |
| Brevi | SogliaConferma − PVS | +660,000 | +4,4622% | +1,375 | 0,000 / 12,000 | 183 / 117 / 180 | 0,000 / 12,333 | 73 / 18 / 69 |
| Brevi | Soglia − PVS | +788,000 | +5,3276% | +1,642 | 0,000 / 18,000 | 200 / 97 / 183 | 0,000 / 16,333 | 76 / 16 / 68 |
| Lunghe | SogliaConferma − Soglia | -81,000 | -0,5482% | -0,169 | 0,000 / 2,000 | 124 / 208 / 148 | 0,000 / 2,000 | 56 / 39 / 65 |
| Lunghe | SogliaConferma − PVS | +520,000 | +3,6687% | +1,083 | 0,000 / 13,000 | 187 / 104 / 189 | 0,000 / 11,667 | 74 / 12 / 74 |
| Lunghe | Soglia − PVS | +601,000 | +4,2402% | +1,252 | 0,000 / 18,000 | 229 / 75 / 176 | -0,333 / 13,333 | 88 / 7 / 65 |

## Prima della scelta e fino alla chiusura

Delle 3.674.579 visite di Soglia a d4, **1.066.469 (29,0229%)** coprono le radici e le 3.236 domande prima della prima rivale. Le altre **2.608.110 (70,9771%)** vanno dalla prima rivale inclusa alla chiusura. Se manca la prima rivale tutto il livello appartiene alla prima parte.

La variante interviene in **274 FEN**. Su tutte le posizioni il prefisso coincide per mossa, soglia, risposta e visite. Nei 46 casi senza conferma coincidono anche tutte le domande successive, gli intervalli e i contatori. Le condizioni mancanti sono conteggiate separatamente. In questo campione i motivi non si sovrappongono.

| Motivo della mancata attivazione | FEN |
|---|---:|
| Chiusura prima di interrogare una rivale | 43 |
| Una sola rivale ammissibile | 3 |
| Minimo di A mai alzato da una risposta | 0 |
| Intervallo di A già chiuso | 0 |

## Costo della conferma

C comprende il lavoro residuo di Soglia, inclusa la prima domanda a B. Q misura la sola conferma. V comprende tutto il resto della ricerca della variante a d4. In ogni coppia con intervento si verifica **C − Q − V = visite di Soglia − visite della variante**. Qui un saldo positivo indica un risparmio. Una conferma è riuscita se alza L, anche se la posizione alla fine costa di più.

| Esito | FEN | C | Q | V | Risparmio netto | Meno / uguali / più visite | Somma aumenti L | Rivali escluse subito |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Riuscita | 207 | 1.994.004 | 32.780 | 1.894.522 | +66.702 | 82 / 0 / 125 | 7.847 | 0 |
| Fallita | 67 | 613.255 | 30.709 | 608.807 | -26.261 | 1 / 5 / 61 | 0 | 0 |
| Totale | 274 | 2.607.259 | 63.489 | 2.503.329 | +40.441 | 83 / 5 / 186 | 7.847 | 0 |

Prima di addebitare la conferma il saldo C − V è +103.930 visite. Le conferme costano 63.489 visite, incluse 30.709 per i tentativi falliti. Il minimo sale in 207 FEN, ma solo in 82 di queste diminuisce il costo del quarto livello.

In 274 interventi su 274 tutte le rivali ammissibili hanno ancora U = 29.999 al punto di scelta. Nessuna rivale esce immediatamente. La conferma può cambiare il costo delle domande successive anche quando tutte le rivali restano in gara. I confronti includono gli effetti ordinari della TT.

I [dati prima della scelta](prima.jsonl) sono separati dagli [esiti successivi](dopo.jsonl). Il [prospetto appaiato](coppie.csv) include anche le posizioni senza conferma. Negli esempi ogni domanda riporta mossa, soglia, risposta e visite. L’indice parte da 1 a d4 e il confronto per mossa somma tutte le sue domande dopo il prefisso comune.

### Massimo risparmio · 053oa

`r2q1rk1/1ppnbppp/p2p4/3P4/4P3/2N1B2B/PPP1QP1P/2K3R1 w - - 1 16`

La scelta avviene alla domanda 2 di d4, dopo 684 visite. La favorita A è `e2g4` [-15, 29999] al posto 1. B è `h3d7` [-29998, 29999] al posto 2 nello stesso ordine iniziale. Le rivali ammissibili sono 48.

- Soglia interroga `h3d7` a -14 → -15 (398 visite).
- SogliaConferma interroga `e2g4` a -14 → 59 (67 visite). Il minimo di A sale di 74. Tutte le rivali restano in gara.
- Dopo la conferma la variante interroga `h3d7` a 60 → 17 (327 visite).

Dopo il prefisso comune, la mossa con il maggiore scarto assoluto di visite è `f2f4`. Su questa mossa il saldo è di +5.125 visite.

- Soglia · n. 16 `f2f4` a -14 → -15 (6.845 visite).
- SogliaConferma · n. 17 `f2f4` a 60 → -4 (1.720 visite).

La mossa finale è `e2g4` in entrambi i casi. Il quarto livello costa 44.201 visite al controllo e 35.439 alla variante. Il risparmio netto è **43.517 − 67 − 34.688 = +8.762** visite.

### Massimo aggravio · 002e8

`3rnrk1/1b3pp1/4pb2/p3q3/1p1N4/3B2R1/PPPQN2P/1K4R1 w - - 2 24`

La scelta avviene alla domanda 2 di d4, dopo 6.803 visite. La favorita A è `c2c3` [-132, 29999] al posto 1. B è `d4e6` [-29998, 29999] al posto 2 nello stesso ordine iniziale. Le rivali ammissibili sono 47.

- Soglia interroga `d4e6` a -131 → -176 (624 visite).
- SogliaConferma interroga `c2c3` a -131 → -131 (4.546 visite). Il minimo di A sale di 1. Tutte le rivali restano in gara.
- Dopo la conferma la variante interroga `d4e6` a -130 → -176 (624 visite).

Dopo il prefisso comune, la mossa con il maggiore scarto assoluto di visite è `c2c3`. Su questa mossa il saldo è di -4.546 visite.

- Soglia · nessuna domanda.
- SogliaConferma · n. 2 `c2c3` a -131 → -131 (4.546 visite).

La mossa finale è `c2c3` in entrambi i casi. Il quarto livello costa 33.250 visite al controllo e 37.764 alla variante. Il risparmio netto è **26.447 − 4.546 − 26.415 = -4.514** visite.

## Criterio del direttore

**Raccomando di estendere la prova.** Le verifiche sono superate, l’estremo superiore dell’intervallo primario è -0,0336% e la variazione del tempo esterno totale rispetto a Soglia è -0,7073%. La modalità resta disattivata in attesa del riesame.

## Limiti

Il confronto riguarda la profondità 4 e queste posizioni di sviluppo. L’intervallo ricampiona le FEN, senza modellare eventuali dipendenze fra posizioni. I tempi dipendono da macchina e carico. Nessuna stima Elo o generalizzazione ad altre profondità.
