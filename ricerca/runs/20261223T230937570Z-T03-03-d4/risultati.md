# T03-03 · Replica della conferma su 960 nuove posizioni

`20261223T230937570Z-T03-03-d4` · [Incarico](https://github.com/mosca200/chess-engine/blob/4024c727b7ee2f5d3649572261a5df1b00e3b6de/ORCHESTRATORE.md) · [Manifesto](manifest.json) · [Dati appaiati](coppie.csv) · [Tempi per replica](posizioni.csv) · [Risultati numerici](risultati.json) · [Comandi](../../README.md#t03-03--replica-su-960-posizioni)

## Esito e decisione

**Risparmio replicato.** Sulle sole 960 nuove FEN, SogliaConferma usa 10.443.039 visite al quarto livello contro 10.711.365 di Soglia. La differenza è **-268.326 visite (-2,5051%, IC 95% da -3,6667% a -1,4675%)**. La variante costa meno in 246 FEN, altrettanto in 179 e di più in 535.

Il tempo esterno totale fino a d4 varia di **-1.469,094 ms (-1,6476%, IC 95% da -2,5096% a -0,8547%)**. Secondo l’intervallo appaiato la variante è più rapida su queste FEN. Sulla media delle tre repliche la variante è più rapida in 449 FEN e più lenta in 511. Rispetto a PVS la variazione è +5,2244% per le visite del quarto livello e +3,1092% per il tempo totale.

**Raccomando di proseguire con questa variante.** Il campione è completo e i controlli sono superati. L’intervallo delle visite è interamente sotto zero. Il tempo osservato soddisfa il vincolo sul totale. Il criterio usa il segno del totale osservato e richiede entrambi i risultati. SogliaConferma rimane disattivata in attesa del riesame. AlphaBeta resta predefinito.

## Campione congelato

Dai dieci registri del laboratorio sono stati ricostruiti [i problemi storici](storico.jsonl.gz), con 1.760 ID distinti e le relative partite. Applicando la prima mossa del frammento originale si ritrovano tutte le FEN, incluse le 320 di sviluppo. Tra le 8.963 righe complete, esclusi gli ID storici e applicati temi e lunghezza, rimanevano al massimo 454 brevi e 653 lunghe.

Il [database Lichess](https://database.lichess.org/#puzzles) è distribuito con licenza CC0-1.0. Il [prefisso archiviato](../../replica/dati/lichess-4MiB.zst) di 4.194.304 byte, acquisito il `2026-12-23T23:04:02Z`, coincide nei primi 524.288 byte con il file storico. SHA-256 `020fc5041cb06bc96e02a17f994d41189b237b41683d5dbc104ff54c11d06936`. [Metadati della risposta HTTP](../../replica/dati/fonte.json). Delle 82.731 righe complete, escluse intestazione e coda parziale, sono entrate nel bacino solo le prime 32.768. Nessuna estensione ulteriore.

Ordine ASCII per ID e permutazione Fisher–Yates con Mulberry32, seme `30303`. Sono state esaminate 4.300 righe fino al riempimento di entrambe le quote. Le [esclusioni](esclusioni.jsonl.gz) riportano il primo motivo applicabile. 633 per lunghezza, 2.375 per temi, 218 per ID storico, 114 per quota brevi piena.

I temi richiesti sono `middlegame` e almeno uno fra `advantage` e `crushing`. Sono esclusi i problemi con il tema `mate`. Si richiedono 4 semimosse originali per le brevi o almeno 6 per le lunghe. chess.js 1.4.0 ha verificato l’intera sequenza di ogni problema. La radice dopo la prima mossa ha almeno dieci pezzi e due mosse legali. Tutte le 34.930 mosse sulle nuove FEN coincidono con [quelle del generatore C++](generatore.jsonl.gz). Al motore di ricerca arriva solo la FEN.

| Gruppo | FEN | Bianco | Nero | Con apertura | Senza apertura | Famiglie note |
|---|---:|---:|---:|---:|---:|---:|
| Storico | 1.760 | 943 | 817 | 555 | 1.205 | 75 |
| Brevi | 480 | 248 | 232 | 168 | 312 | 51 |
| Lunghe | 480 | 256 | 224 | 116 | 364 | 39 |
| Nuove | 960 | 504 | 456 | 284 | 676 | 58 |

Le 960 radici provengono da 960 partite distinte. Nessuna sovrapposizione interna o con lo storico per ID, partita, FEN, primi quattro campi normalizzati o simmetrie ammesse. Si ignorano i contatori e si conserva l’en passant solo se legale. Si ammette la riflessione delle traverse con scambio di colori e tratto. Senza diritti di arrocco è ammessa anche la riflessione delle colonne. In assenza anche di pedoni ed en passant valgono le otto simmetrie della scacchiera con o senza scambio di colori e tratto.

Il primo valore di OpeningTags approssima la famiglia. 53 famiglie note compaiono anche nello storico. Le aperture non sono un filtro. Il [registro di campionamento](campione.json) contiene conteggi per famiglia e controlli di sovrapposizione.

Manifesto congelato il `2026-12-23T23:09:37.641Z`, prima delle misure. SHA-256 [verificato](manifest.sha256) `23e3954919f4d9f85344352d8aa73b7a0f91336ed2a71787e8f2a0a6f0288b2d`. Nessuna FEN sostituita o esclusa dopo la scelta.

## Configurazione e controlli

Il confronto Git con [e0cf428](https://github.com/mosca200/chess-engine/commit/e0cf4288832bb07e155dcabf8f8004ee9c0e6a80) conferma sorgenti e configurazione invariati. Sono stati ricontrollati i 24 hash della [suite Release](../20261223T223835200Z-T03-02/verifica.json) già superata in tutti e cinque i gruppi. Riutilizzata la stessa build Release -O3 -DNDEBUG C++20. SHA-256 del resoconto della suite `b4a630fcae4fcdbb95b0dff31f7dc8e37b2486cec91bc5c29b16151675b7b42a`, del motore `bcdc3a281f09d14dcbc84a50ead76d4aa8e0e4b451197c5932cc8423556826f3`.

AMD Ryzen 3 7320U with Radeon Graphics, win32 10.0.26300 x64, Node.js v24.14.0. Un eseguibile, un thread di ricerca e TT da 120 MiB con una nuova generazione a ogni `go`. Sei [riscaldamenti](riscaldamento.jsonl.gz) su due FEN esterne. Tre repliche appaiate di `go depth 4` con [rotazione](calendario.jsonl.gz) di T03-02 e seme `20261223`. Ogni metodo occupa una volta ciascun posto in ogni FEN.

Il tempo esterno monotono va dall’invio di `go` alla ricezione di `bestmove` e comprende le pipe UCI, la selezione e l’eventuale conferma. Preparazione della posizione, validazione e scritture su disco sono fuori intervallo. La [raccolta](raccolta.json) è iniziata il `2026-12-23T23:09:55.855Z`. La fase cronometrata ha richiesto 265,679 s, incluse le verifiche fra ricerche. Il ciclo completo con tracce è durato 331,955 s.

Le [misure grezze](misure.jsonl.gz) comprendono 8.640 ricerche complete e 34.560 livelli. Le visite e i contatori si ripetono nelle tre repliche. Nelle 11.520 terne per livello la mossa coincide e il punteggio PVS rientra in entrambi gli intervalli. In tutti gli 8.640 confronti fino a d3 coincidono anche nodi e limiti dei metodi a soglia. Le [tracce](tracce.jsonl.gz) di 1.920 ricerche successive, raccolte in un processo separato, riproducono i conteggi e le decisioni. I loro tempi sono esclusi. [Nessuna anomalia](anomalie.json) e nessuna ricerca incompleta.

## Visite del quarto livello

**SogliaConferma rispetto a Soglia** · -2,5051% con IC 95% da -3,6667% a -1,4675%. Esito **risparmio**.

Ogni FEN conta una volta. Si sottrae al cumulativo di d4 quello di d3 dopo aver verificato che le tre repliche concordino sulle visite di ogni livello. La variazione è 100 × (ΣA − ΣB) / ΣB. I valori negativi indicano un risparmio. Le colonne − / = / + contano le FEN con costo minore, uguale o maggiore per A.

Per ciascun confronto si estraggono con rimpiazzo le FEN appaiate del gruppo e si ricalcola il rapporto delle somme in ciascuno dei 10.000 campioni. ID in ordine ASCII, Mulberry32 con seme 123456789. Intervallo percentile al 2,5% e 97,5% con rango arrotondato per eccesso. Se include zero, il risultato è inconcludente. I confronti secondari sono descrittivi.

| Gruppo | A − B | FEN | Visite A | Visite B | Δ visite | Variazione | IC 95% | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | 960 | 10.443.039 | 10.711.365 | -268.326 | -2,5051% | -3,6667% a -1,4675% | 246 / 179 / 535 |
| Totale | SogliaConferma − PVS | 960 | 10.443.039 | 9.924.540 | +518.499 | +5,2244% | +1,0251% a +9,8146% | 455 / 4 / 501 |
| Totale | Soglia − PVS | 960 | 10.711.365 | 9.924.540 | +786.825 | +7,9281% | +3,3944% a +12,7924% | 521 / 2 / 437 |
| Brevi | SogliaConferma − Soglia | 480 | 4.896.716 | 5.098.228 | -201.512 | -3,9526% | -6,1406% a -2,0519% | 133 / 87 / 260 |
| Brevi | SogliaConferma − PVS | 480 | 4.896.716 | 4.569.674 | +327.042 | +7,1568% | +2,9603% a +11,9929% | 225 / 2 / 253 |
| Brevi | Soglia − PVS | 480 | 5.098.228 | 4.569.674 | +528.554 | +11,5666% | +6,3838% a +17,3972% | 254 / 0 / 226 |
| Lunghe | SogliaConferma − Soglia | 480 | 5.546.323 | 5.613.137 | -66.814 | -1,1903% | -2,1418% a -0,3328% | 113 / 92 / 275 |
| Lunghe | SogliaConferma − PVS | 480 | 5.546.323 | 5.354.866 | +191.457 | +3,5754% | -3,0806% a +11,2900% | 230 / 2 / 248 |
| Lunghe | Soglia − PVS | 480 | 5.613.137 | 5.354.866 | +258.271 | +4,8231% | -2,0192% a +12,7015% | 267 / 2 / 211 |

Sul quarto livello SogliaConferma risparmia complessivamente 403.950 visite nelle posizioni dove costa meno di Soglia e ne aggiunge 135.624 nelle altre. Il saldo è di -268.326 visite.

## Visite cumulative fino a d4

| Gruppo | A − B | FEN | Visite A | Visite B | Δ visite | Variazione | IC 95% | − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | 960 | 13.397.876 | 13.666.202 | -268.326 | -1,9634% | -2,8824% a -1,1481% | 246 / 179 / 535 |
| Totale | SogliaConferma − PVS | 960 | 13.397.876 | 12.871.140 | +526.736 | +4,0924% | +0,6830% a +7,7539% | 556 / 2 / 402 |
| Totale | Soglia − PVS | 960 | 13.666.202 | 12.871.140 | +795.062 | +6,1771% | +2,4825% a +10,0925% | 558 / 1 / 401 |
| Brevi | SogliaConferma − Soglia | 480 | 6.296.050 | 6.497.562 | -201.512 | -3,1013% | -4,8308% a -1,6010% | 133 / 87 / 260 |
| Brevi | SogliaConferma − PVS | 480 | 6.296.050 | 5.926.835 | +369.215 | +6,2295% | +2,5792% a +10,2563% | 276 / 1 / 203 |
| Brevi | Soglia − PVS | 480 | 6.497.562 | 5.926.835 | +570.727 | +9,6295% | +5,2721% a +14,2873% | 278 / 1 / 201 |
| Lunghe | SogliaConferma − Soglia | 480 | 7.101.826 | 7.168.640 | -66.814 | -0,9320% | -1,6770% a -0,2610% | 113 / 92 / 275 |
| Lunghe | SogliaConferma − PVS | 480 | 7.101.826 | 6.944.305 | +157.521 | +2,2683% | -3,0307% a +8,3539% | 280 / 1 / 199 |
| Lunghe | Soglia − PVS | 480 | 7.168.640 | 6.944.305 | +224.335 | +3,2305% | -2,2297% a +9,4559% | 280 / 0 / 200 |

## Lavoro per metodo

I totali usano una sola replica per FEN. Le visite comprendono anche quelle ripetute e la quiescenza (Q). I contatori finali coprono tutti e quattro i livelli. I riusi TT sono quelli risolutivi.

| Gruppo | Metodo | Cumulativo d3 | Solo d4 | Cumulativo d4 | Q | Valutazioni | Riusi TT | Decisioni / aperte | Domande / interrotte | Sondaggi / seconde |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma | 2.954.837 | 10.443.039 | 13.397.876 | 11.895.184 | 10.022.342 | 813.720 | 3.840 / 3.240 | 148.808 / 0 | 0 / 0 |
| Totale | Soglia | 2.954.837 | 10.711.365 | 13.666.202 | 12.177.166 | 10.266.937 | 809.075 | 3.840 / 3.399 | 148.085 / 0 | 0 / 0 |
| Totale | PVS | 2.946.600 | 9.924.540 | 12.871.140 | 11.507.418 | 9.691.124 | 662.731 | 3.840 / 0 | 0 / 0 | 378.324 / 7.467 |
| Brevi | SogliaConferma | 1.399.334 | 4.896.716 | 6.296.050 | 5.561.870 | 4.747.156 | 354.670 | 1.920 / 1.674 | 73.710 / 0 | 0 / 0 |
| Brevi | Soglia | 1.399.334 | 5.098.228 | 6.497.562 | 5.768.044 | 4.927.041 | 354.062 | 1.920 / 1.739 | 73.333 / 0 | 0 / 0 |
| Brevi | PVS | 1.357.161 | 4.569.674 | 5.926.835 | 5.251.314 | 4.476.306 | 298.476 | 1.920 / 0 | 0 / 0 | 180.656 / 3.269 |
| Lunghe | SogliaConferma | 1.555.503 | 5.546.323 | 7.101.826 | 6.333.314 | 5.275.186 | 459.050 | 1.920 / 1.566 | 75.098 / 0 | 0 / 0 |
| Lunghe | Soglia | 1.555.503 | 5.613.137 | 7.168.640 | 6.409.122 | 5.339.896 | 455.013 | 1.920 / 1.660 | 74.752 / 0 | 0 / 0 |
| Lunghe | PVS | 1.589.439 | 5.354.866 | 6.944.305 | 6.256.104 | 5.214.818 | 364.255 | 1.920 / 0 | 0 / 0 | 197.668 / 4.198 |

## Tempi fino a d4

Tempi in ms su tutte le ricerche, dal comando `go` alla risposta `bestmove` per il tempo esterno e secondo il contatore del motore per quello interno. Per FEN si usa la media delle tre repliche. La mediana usa i due valori centrali quando il numero è pari. Il p95 usa il rango arrotondato per eccesso.

| Gruppo | Metodo | Ricerche | Esterno totale | Med. / p95 | Per FEN med. / p95 | Interno totale | Med. / p95 | Per FEN med. / p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma | 2.880 | 87.693,968 | 23,067 / 78,685 | 23,051 / 78,353 | 85.833,000 | 22,000 / 78,000 | 22,333 / 77,667 |
| Totale | Soglia | 2.880 | 89.163,062 | 23,514 / 80,572 | 23,500 / 81,805 | 87.337,000 | 23,000 / 80,000 | 23,000 / 81,000 |
| Totale | PVS | 2.880 | 85.049,579 | 22,723 / 78,680 | 22,757 / 78,254 | 83.204,000 | 22,000 / 78,000 | 22,000 / 77,667 |
| Brevi | SogliaConferma | 1.440 | 41.776,220 | 21,889 / 74,293 | 21,988 / 72,531 | 40.829,000 | 21,000 / 74,000 | 21,333 / 72,000 |
| Brevi | Soglia | 1.440 | 42.891,269 | 22,706 / 78,598 | 22,458 / 75,598 | 41.972,000 | 22,000 / 78,000 | 22,000 / 75,000 |
| Brevi | PVS | 1.440 | 39.595,235 | 21,281 / 64,177 | 21,291 / 64,418 | 38.677,000 | 21,000 / 64,000 | 20,667 / 64,000 |
| Lunghe | SogliaConferma | 1.440 | 45.917,748 | 24,062 / 81,926 | 23,812 / 82,429 | 45.004,000 | 23,000 / 81,000 | 23,167 / 81,667 |
| Lunghe | Soglia | 1.440 | 46.271,793 | 24,152 / 82,001 | 24,098 / 82,546 | 45.365,000 | 23,500 / 81,000 | 23,500 / 81,667 |
| Lunghe | PVS | 1.440 | 45.454,344 | 24,491 / 85,216 | 24,474 / 85,268 | 44.527,000 | 24,000 / 85,000 | 24,000 / 84,667 |

Ogni differenza confronta i tempi di A e B sulla stessa FEN nella stessa replica. La variazione percentuale confronta i tempi totali. Le distribuzioni riassumono prima le singole differenze e poi la loro media per FEN. Le colonne − / = / + contano i confronti più rapidi, uguali o più lenti per A.

### Tempo esterno · differenze appaiate in ms

| Gruppo | A − B | Δ totale | Variazione | Δ medio | Coppie med. / p95 | Coppie − / = / + | FEN med. / p95 | FEN − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | -1.469,094 | -1,6476% | -0,510 | 0,024 / 2,198 | 1.401 / 0 / 1.479 | 0,053 / 1,892 | 449 / 0 / 511 |
| Totale | SogliaConferma − PVS | +2.644,389 | +3,1092% | +0,918 | -0,164 / 13,027 | 1.553 / 0 / 1.327 | -0,185 / 12,676 | 537 / 0 / 423 |
| Totale | Soglia − PVS | +4.113,483 | +4,8366% | +1,428 | -0,233 / 16,867 | 1.615 / 0 / 1.265 | -0,268 / 15,868 | 541 / 0 / 419 |
| Brevi | SogliaConferma − Soglia | -1.115,049 | -2,5997% | -0,774 | 0,001 / 2,012 | 720 / 0 / 720 | 0,054 / 1,468 | 225 / 0 / 255 |
| Brevi | SogliaConferma − PVS | +2.180,984 | +5,5082% | +1,515 | -0,099 / 12,773 | 761 / 0 / 679 | -0,174 / 12,676 | 262 / 0 / 218 |
| Brevi | Soglia − PVS | +3.296,034 | +8,3243% | +2,289 | -0,194 / 19,390 | 793 / 0 / 647 | -0,267 / 16,562 | 272 / 0 / 208 |
| Lunghe | SogliaConferma − Soglia | -354,045 | -0,7651% | -0,246 | 0,047 / 2,411 | 681 / 0 / 759 | 0,044 / 2,167 | 224 / 0 / 256 |
| Lunghe | SogliaConferma − PVS | +463,404 | +1,0195% | +0,322 | -0,210 / 13,418 | 792 / 0 / 648 | -0,216 / 12,162 | 275 / 0 / 205 |
| Lunghe | Soglia − PVS | +817,449 | +1,7984% | +0,568 | -0,270 / 14,034 | 822 / 0 / 618 | -0,269 / 14,137 | 269 / 0 / 211 |

### Tempo interno · differenze appaiate in ms

| Gruppo | A − B | Δ totale | Variazione | Δ medio | Coppie med. / p95 | Coppie − / = / + | FEN med. / p95 | FEN − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Totale | SogliaConferma − Soglia | -1.504,000 | -1,7221% | -0,522 | 0,000 / 2,000 | 853 / 1.213 / 814 | 0,000 / 2,000 | 383 / 196 / 381 |
| Totale | SogliaConferma − PVS | +2.629,000 | +3,1597% | +0,913 | 0,000 / 13,000 | 1.225 / 602 / 1.053 | 0,000 / 12,333 | 476 / 93 / 391 |
| Totale | Soglia − PVS | +4.133,000 | +4,9673% | +1,435 | 0,000 / 17,000 | 1.285 / 531 / 1.064 | -0,333 / 16,000 | 505 / 65 / 390 |
| Brevi | SogliaConferma − Soglia | -1.143,000 | -2,7232% | -0,794 | 0,000 / 2,000 | 444 / 613 / 383 | 0,000 / 1,667 | 202 / 89 / 189 |
| Brevi | SogliaConferma − PVS | +2.152,000 | +5,5640% | +1,494 | 0,000 / 13,000 | 595 / 302 / 543 | 0,000 / 12,333 | 229 / 55 / 196 |
| Brevi | Soglia − PVS | +3.295,000 | +8,5193% | +2,288 | 0,000 / 19,000 | 621 / 265 / 554 | -0,333 / 16,667 | 251 / 28 / 201 |
| Lunghe | SogliaConferma − Soglia | -361,000 | -0,7958% | -0,251 | 0,000 / 2,000 | 409 / 600 / 431 | 0,000 / 2,000 | 181 / 107 / 192 |
| Lunghe | SogliaConferma − PVS | +477,000 | +1,0713% | +0,331 | 0,000 / 14,000 | 630 / 300 / 510 | -0,333 / 12,333 | 247 / 38 / 195 |
| Lunghe | Soglia − PVS | +838,000 | +1,8820% | +0,582 | 0,000 / 14,000 | 664 / 266 / 510 | -0,333 / 14,000 | 254 / 37 / 189 |

## Incertezza sul tempo esterno totale

Per ogni FEN si sommano in nanosecondi le tre repliche di ciascun metodo. I 10.000 campioni appaiati estraggono FEN intere con rimpiazzo, mantenendo insieme tutti e sei i tempi della coppia. Stesso ordine, generatore, seme e ranghi delle visite. Si ricalcola 100 × (ΣA − ΣB) / ΣB a ogni estrazione. Questo intervallo descrive la variabilità fra FEN nelle condizioni osservate.

| Gruppo | A − B | FEN | Tempo A (ms) | Tempo B (ms) | Variazione | IC 95% |
|---|---|---:|---:|---:|---:|---:|
| Totale | SogliaConferma − Soglia | 960 | 87.693,968 | 89.163,062 | -1,6476% | da -2,5096% a -0,8547% |
| Totale | SogliaConferma − PVS | 960 | 87.693,968 | 85.049,579 | +3,1092% | da +0,2829% a +6,1302% |
| Totale | Soglia − PVS | 960 | 89.163,062 | 85.049,579 | +4,8366% | da +1,7821% a +8,0544% |
| Brevi | SogliaConferma − Soglia | 480 | 41.776,220 | 42.891,269 | -2,5997% | da -4,1323% a -1,2366% |
| Brevi | SogliaConferma − PVS | 480 | 41.776,220 | 39.595,235 | +5,5082% | da +2,3833% a +9,0014% |
| Brevi | Soglia − PVS | 480 | 42.891,269 | 39.595,235 | +8,3243% | da +4,6499% a +12,2385% |
| Lunghe | SogliaConferma − Soglia | 480 | 45.917,748 | 46.271,793 | -0,7651% | da -1,5355% a -0,0134% |
| Lunghe | SogliaConferma − PVS | 480 | 45.917,748 | 45.454,344 | +1,0195% | da -3,2892% a +5,9257% |
| Lunghe | Soglia − PVS | 480 | 46.271,793 | 45.454,344 | +1,7984% | da -2,6957% a +6,8532% |

## Margine teorico della scelta binaria

Si somma per FEN il minimo tra le visite d4 di Soglia e SogliaConferma. La scelta avviene a posteriori solo per questa diagnosi. Presuppone una previsione gratuita e sempre corretta. Nessuna informazione sugli esiti entra nel motore. I delta confrontano il minimo con ciascun metodo fisso.

| Gruppo | Σ min | Δ da Soglia | Δ da SogliaConferma | Δ da PVS | Soglia − PVS |
|---|---:|---:|---:|---:|---:|
| Totale | 10.307.415 | -403.950 (-3,7712%) | -135.624 (-1,2987%) | +382.875 (+3,8579%) | +786.825 |
| Brevi | 4.834.937 | -263.291 (-5,1644%) | -61.779 (-1,2616%) | +265.263 (+5,8049%) | +528.554 |
| Lunghe | 5.472.478 | -140.659 (-2,5059%) | -73.845 (-1,3314%) | +117.612 (+2,1964%) | +258.271 |

Il massimo risparmio rispetto a Soglia è **403.950** visite, contro 786.825 di distacco iniziale da PVS. Anche con scelta perfetta restano **382.875 visite in più di PVS** (+3,8579%). Questo limite riguarda soltanto la scelta fra i due metodi osservati sul quarto livello.

## Prima della scelta e fino alla chiusura

Delle 10.711.365 visite di Soglia a d4, **3.450.789 (32,2161%)** coprono le radici e le 11.243 domande prima della prima rivale. Le altre **7.260.576 (67,7839%)** vanno dalla prima rivale inclusa alla chiusura. Se manca la prima rivale tutto il livello appartiene alla prima parte.

La variante interviene in **787 FEN**. Su tutte le posizioni il prefisso coincide per mossa, soglia, risposta e visite. Nei 173 casi senza conferma coincidono anche tutte le domande successive, gli intervalli e i contatori. Le condizioni mancanti sono conteggiate separatamente. In questo campione i motivi non si sovrappongono.

| Motivo della mancata attivazione | FEN |
|---|---:|
| Chiusura prima di interrogare una rivale | 159 |
| Una sola rivale ammissibile | 14 |
| Minimo di A mai alzato da una risposta | 0 |
| Intervallo di A già chiuso | 0 |

## Costo della conferma

C comprende il lavoro residuo di Soglia, inclusa la prima domanda a B. Q misura la sola conferma. V comprende tutto il resto della ricerca della variante a d4. In ogni coppia con intervento si verifica **C − Q − V = visite di Soglia − visite della variante**. Qui un saldo positivo indica un risparmio. Una conferma è riuscita se alza L, anche se la posizione alla fine costa di più.

| Esito | FEN | C | Q | V | Risparmio netto | Meno / uguali / più visite | Somma aumenti L | Rivali escluse subito |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Riuscita | 614 | 5.816.882 | 90.147 | 5.396.764 | +329.971 | 245 / 0 / 369 | 24.311 | 0 |
| Fallita | 173 | 1.442.213 | 71.478 | 1.432.380 | -61.645 | 1 / 6 / 166 | 0 | 0 |
| Totale | 787 | 7.259.095 | 161.625 | 6.829.144 | +268.326 | 246 / 6 / 535 | 24.311 | 0 |

Prima di addebitare la conferma il saldo C − V è +429.951 visite. Le conferme costano 161.625 visite, incluse 71.478 per i tentativi falliti. Il minimo sale in 614 FEN, ma solo in 245 di queste diminuisce il costo del quarto livello.

In 787 interventi su 787 tutte le rivali ammissibili hanno ancora U = 29.999 al punto di scelta. Nessuna rivale esce immediatamente. La conferma può cambiare il costo delle domande successive anche quando tutte le rivali restano in gara. I confronti includono gli effetti ordinari della TT.

I [dati prima della scelta](prima.jsonl) sono separati dagli [esiti successivi](dopo.jsonl). Il [prospetto appaiato](coppie.csv) include anche le posizioni senza conferma. Negli esempi ogni domanda riporta mossa, soglia, risposta e visite. L’indice parte da 1 a d4 e il confronto per mossa somma tutte le sue domande dopo il prefisso comune.

### Massimo risparmio · 08Bsg

`5rk1/pp4bp/2pP2p1/2p1n3/2q5/8/PPBB2PP/R2Q3K w - - 0 25`

La scelta avviene alla domanda 2 di d4, dopo 303 visite. La favorita A è `c2b3` [27, 29999] al posto 1. B è `c2g6` [-29998, 29999] al posto 2 nello stesso ordine iniziale. Le rivali ammissibili sono 36.

- Soglia interroga `c2g6` a 28 → 12 (143 visite).
- SogliaConferma interroga `c2b3` a 28 → 351 (57 visite). Il minimo di A sale di 324. Tutte le rivali restano in gara.
- Dopo la conferma la variante interroga `c2g6` a 352 → 201 (136 visite).

Dopo il prefisso comune, la mossa con il maggiore scarto assoluto di visite è `d6d7`. Su questa mossa il saldo è di +4.469 visite.

- Soglia · n. 32 `d6d7` a 28 → 21 (4.634 visite).
- SogliaConferma · n. 33 `d6d7` a 352 → 316 (165 visite).

La mossa finale è `c2b3` in entrambi i casi. Il quarto livello costa 48.921 visite al controllo e 18.418 alla variante. Il risparmio netto è **48.618 − 57 − 18.058 = +30.503** visite.

### Massimo aggravio · 01L4j

`r2q1rkb/pb4Np/1n3p1P/3pn1p1/6P1/P1N1BP2/1P1QB3/R3K2R b KQ - 1 22`

La scelta avviene alla domanda 5 di d4, dopo 3.161 visite. La favorita A è `b6c4` [134, 29999] al posto 4. B è `a7a5` [-29998, 29999] al posto 5 nello stesso ordine iniziale. Le rivali ammissibili sono 28.

- Soglia interroga `a7a5` a 135 → 10 (294 visite).
- SogliaConferma interroga `b6c4` a 135 → 134 (9.844 visite). Il minimo di A resta invariato. Tutte le rivali restano in gara.
- Dopo la conferma la variante interroga `a7a5` a 135 → 10 (294 visite).

Dopo il prefisso comune, la mossa con il maggiore scarto assoluto di visite è `b6c4`. Su questa mossa il saldo è di -9.844 visite.

- Soglia · nessuna domanda.
- SogliaConferma · n. 5 `b6c4` a 135 → 134 (9.844 visite).

La mossa finale è `b6c4` in entrambi i casi. Il quarto livello costa 15.381 visite al controllo e 25.225 alla variante. Il risparmio netto è **12.220 − 9.844 − 12.220 = -9.844** visite.

## Costo per lunghezza

Saldo positivo per il risparmio C − Q − V. Le righe senza intervento riportano le parità sull’intero quarto livello.

| Gruppo | Esito | FEN | C | Q | V | Risparmio | Meno / uguali / più visite |
|---|---|---:|---:|---:|---:|---:|---:|
| Brevi | Riuscita | 324 | 2.974.849 | 37.146 | 2.705.132 | +232.571 | 132 / 0 / 192 |
| Brevi | Fallita | 70 | 515.154 | 35.128 | 511.085 | -31.059 | 1 / 1 / 68 |
| Brevi | Assente | 86 | — | — | — | 0 | 0 / 86 / 0 |
| Lunghe | Riuscita | 290 | 2.842.033 | 53.001 | 2.691.632 | +97.400 | 113 / 0 / 177 |
| Lunghe | Fallita | 103 | 927.059 | 36.350 | 921.295 | -30.586 | 0 / 5 / 98 |
| Lunghe | Assente | 87 | — | — | — | 0 | 0 / 87 / 0 |

## Limiti

Un unico campione tattico di mediogioco da un prefisso Lichess a profondità 4. I risultati storici sono separati e nessuna FEN storica contribuisce alle stime. Il ricampionamento tratta le FEN come indipendenti. La diversità delle partite non esclude correlazioni fra aperture o motivi tattici. I tempi risentono del carico della macchina e l’intervallo non misura la variazione fra sessioni o hardware. Nessuna conclusione sulla forza di gioco o su altre profondità.
