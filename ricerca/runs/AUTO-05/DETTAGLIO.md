# AUTO-05 · Le 48 proposte e il loro riscontro

[Rapporto](RAPPORTO.md) · [Metodo di scelta](STRATEGIA.md) · [Calcolo degli errori](MISURE.md) · [Genealogia](genealogia.json)

Gli errori sono medie quadratiche. Le riduzioni sono espresse in percentuale dell'errore del genitore sullo stesso campione. Una riduzione negativa segnala una regressione. Si considerano i valori non arrotondati per le scelte. La variante migliore nel controllo di ciascun percorso va in sfida. Per le altre tre non si raccolgono punti.

## Errori delle varianti scelte

La colonna turni indica rispettivamente il numero di posizioni ordinarie di studio e di controllo. Tutte le partite hanno contribuito alle medie. Il collegamento su ciascun nome porta al dettaglio per bersaglio, famiglia e partita di tutte le varianti del percorso.

| Ciclo | Genitore | Scelta | Turni | Studio prima | Dopo | Riduzione | Controllo prima | Dopo | Riduzione |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | C | [D13](ciclo1/D/selezione.json) | 1243 / 384 | 0,104321 | 0,093203 | 10,66% | 0,072606 | 0,068721 | 5,35% |
| 1 | C | [R12](ciclo1/R/selezione.json) | 1243 / 384 | 0,104321 | 0,085037 | 18,48% | 0,072606 | 0,069969 | 3,63% |
| 2 | C | [D23](ciclo2/D/selezione.json) | 1280 / 384 | 0,099672 | 0,091393 | 8,31% | 0,064548 | 0,064418 | 0,20% |
| 2 | C | [R24](ciclo2/R/selezione.json) | 1280 / 384 | 0,099672 | 0,091317 | 8,38% | 0,064548 | 0,062759 | 2,77% |
| 3 | C | [D33](ciclo3/D/selezione.json) | 1279 / 382 | 0,080829 | 0,075115 | 7,07% | 0,075846 | 0,074534 | 1,73% |
| 3 | R24 | [R34](ciclo3/R/selezione.json) | 1280 / 384 | 0,084258 | 0,082904 | 1,61% | 0,052179 | 0,052338 | -0,31% |
| 4 | C | [D41](ciclo4/D/selezione.json) | 1280 / 384 | 0,071317 | 0,068905 | 3,38% | 0,055170 | 0,054611 | 1,01% |
| 4 | R24 | [R44](ciclo4/R/selezione.json) | 1231 / 375 | 0,079407 | 0,078088 | 1,66% | 0,079370 | 0,079702 | -0,42% |
| 5 | C | [D51](ciclo5/D/selezione.json) | 1280 / 384 | 0,063216 | 0,059902 | 5,24% | 0,054661 | 0,051299 | 6,15% |
| 5 | R24 | [R53](ciclo5/R/selezione.json) | 1280 / 384 | 0,068956 | 0,068011 | 1,37% | 0,072471 | 0,072885 | -0,57% |
| 6 | D51 | [D61](ciclo6/D/selezione.json) | 1280 / 367 | 0,075665 | 0,071990 | 4,86% | 0,083927 | 0,082926 | 1,19% |
| 6 | R24 | [R64](ciclo6/R/selezione.json) | 1280 / 372 | 0,079927 | 0,070680 | 11,57% | 0,085835 | 0,083287 | 2,97% |

## Previsioni prima dell'addestramento ed errori osservati

Il primo numero della ricetta è il gruppo. Il gruppo 4 usa tutto il campione senza dare più peso a una cella. Seguono il segnale e la frazione di correzione. L'anteprima viene dalla simulazione sullo studio con esclusione a turno di una partita. La previsione di D aggiunge la correzione appresa dagli errori di previsione precedenti. Per R la previsione è la sola anteprima e non influisce sull'estrazione. La colonna punti si riferisce alla sfida contro il genitore su 32 partite.

### Percorso D

| Rete | Ricetta | Anteprima | Previsione sul controllo | Riduzione in studio | Riduzione nel controllo | Punti | Decisione |
|---|---|---:|---:|---:|---:|---:|---|
| [D11](D11/training.json) | 2 · profondo · 50% | 1,29% | 1,29% | 10,74% | 4,08% | — | Esclusa al controllo |
| [D12](D12/training.json) | 4 · seguito · 25% | 0,40% | 0,40% | 5,08% | 2,74% | — | Esclusa al controllo |
| [D13](D13/training.json) | 3 · profondo · 50% | 1,11% | 1,11% | 10,66% | 5,35% | 11,5 | Respinta in sfida |
| [D14](D14/training.json) | 4 · profondo · 50% | 1,14% | 1,14% | 10,76% | 4,77% | — | Esclusa al controllo |
| [D21](D21/training.json) | 3 · profondo · 50% | 1,02% | 4,48% | 7,96% | -0,13% | — | Esclusa al controllo |
| [D22](D22/training.json) | 0 · misto · 10% | 0,11% | 0,56% | 3,56% | 0,05% | — | Esclusa al controllo |
| [D23](D23/training.json) | 4 · profondo · 50% | 1,02% | 4,24% | 8,31% | 0,20% | 11,5 | Respinta in sfida |
| [D24](D24/training.json) | 1 · profondo · 50% | 0,93% | 3,40% | 8,23% | -0,46% | — | Esclusa al controllo |
| [D31](D31/training.json) | 2 · profondo · 50% | 1,28% | 3,22% | 7,66% | 0,16% | — | Esclusa al controllo |
| [D32](D32/training.json) | 1 · misto · 25% | 0,34% | 0,28% | 7,26% | -0,11% | — | Esclusa al controllo |
| [D33](D33/training.json) | 2 · seguito · 50% | 0,90% | 2,39% | 7,07% | 1,73% | 16,0 | Respinta in sfida |
| [D34](D34/training.json) | 2 · profondo · 25% | 0,80% | 2,26% | 4,53% | 1,01% | — | Esclusa al controllo |
| [D41](D41/training.json) | 4 · seguito · 25% | 0,45% | 2,22% | 3,38% | 1,01% | 14,5 | Respinta in sfida |
| [D42](D42/training.json) | 1 · seguito · 10% | 0,17% | 0,27% | 1,35% | 0,67% | — | Esclusa al controllo |
| [D43](D43/training.json) | 4 · seguito · 50% | 0,82% | 2,24% | 6,30% | 0,93% | — | Esclusa al controllo |
| [D44](D44/training.json) | 3 · seguito · 50% | 0,89% | 2,07% | 6,45% | 0,56% | — | Esclusa al controllo |
| [D51](D51/training.json) | 3 · profondo · 50% | 1,14% | 2,29% | 5,24% | 6,15% | 19,5 | Accettata |
| [D52](D52/training.json) | 3 · misto · 10% | 0,20% | 0,42% | 2,48% | 1,76% | — | Esclusa al controllo |
| [D53](D53/training.json) | 4 · profondo · 25% | 0,69% | 1,72% | 3,42% | 3,42% | — | Esclusa al controllo |
| [D54](D54/training.json) | 4 · profondo · 50% | 1,11% | 2,27% | 5,99% | 5,45% | — | Esclusa al controllo |
| [D61](D61/training.json) | 3 · profondo · 50% | 0,52% | 2,81% | 4,86% | 1,19% | 13,5 | Respinta in sfida |
| [D62](D62/training.json) | 0 · profondo · 10% | 0,14% | 1,01% | 1,04% | 0,53% | — | Esclusa al controllo |
| [D63](D63/training.json) | 3 · profondo · 25% | 0,33% | 2,12% | 2,70% | 0,70% | — | Esclusa al controllo |
| [D64](D64/training.json) | 3 · profondo · 10% | 0,17% | 2,09% | 1,18% | 0,76% | — | Esclusa al controllo |

### Percorso R

| Rete | Ricetta | Anteprima | Previsione sul controllo | Riduzione in studio | Riduzione nel controllo | Punti | Decisione |
|---|---|---:|---:|---:|---:|---:|---|
| [R11](R11/training.json) | 4 · seguito · 25% | 0,35% | 0,35% | 5,21% | 2,15% | — | Esclusa al controllo |
| [R12](R12/training.json) | 3 · misto · 50% | 0,57% | 0,57% | 18,48% | 3,63% | 16,0 | Respinta in sfida |
| [R13](R13/training.json) | 0 · seguito · 10% | 0,12% | 0,12% | 2,06% | 0,71% | — | Esclusa al controllo |
| [R14](R14/training.json) | 1 · profondo · 10% | 0,22% | 0,22% | 2,26% | 1,40% | — | Esclusa al controllo |
| [R21](R21/training.json) | 0 · misto · 50% | 0,36% | 0,36% | 14,93% | 1,80% | — | Esclusa al controllo |
| [R22](R22/training.json) | 1 · profondo · 25% | 0,38% | 0,38% | 4,02% | 1,78% | — | Esclusa al controllo |
| [R23](R23/training.json) | 4 · profondo · 25% | 0,43% | 0,43% | 4,39% | 1,24% | — | Esclusa al controllo |
| [R24](R24/training.json) | 3 · profondo · 50% | 0,84% | 0,84% | 8,38% | 2,77% | 17,0 | Accettata |
| [R31](R31/training.json) | 3 · profondo · 10% | 0,13% | 0,13% | 1,68% | -0,58% | — | Esclusa al controllo |
| [R32](R32/training.json) | 4 · misto · 50% | 0,32% | 0,32% | 13,94% | -1,85% | — | Esclusa al controllo |
| [R33](R33/training.json) | 1 · misto · 10% | 0,06% | 0,06% | 3,47% | -0,34% | — | Esclusa al controllo |
| [R34](R34/training.json) | 0 · profondo · 10% | 0,11% | 0,11% | 1,61% | -0,31% | 13,5 | Respinta in sfida |
| [R41](R41/training.json) | 1 · profondo · 10% | 0,10% | 0,10% | 1,57% | -0,43% | — | Esclusa al controllo |
| [R42](R42/training.json) | 4 · profondo · 10% | 0,12% | 0,12% | 1,70% | -0,46% | — | Esclusa al controllo |
| [R43](R43/training.json) | 4 · misto · 25% | 0,17% | 0,17% | 8,73% | -0,51% | — | Esclusa al controllo |
| [R44](R44/training.json) | 3 · profondo · 10% | 0,12% | 0,12% | 1,66% | -0,42% | 16,0 | Respinta in sfida |
| [R51](R51/training.json) | 4 · misto · 50% | 0,31% | 0,31% | 13,10% | -4,10% | — | Esclusa al controllo |
| [R52](R52/training.json) | 2 · profondo · 25% | 0,28% | 0,28% | 3,41% | -0,98% | — | Esclusa al controllo |
| [R53](R53/training.json) | 0 · profondo · 10% | 0,09% | 0,09% | 1,37% | -0,57% | 16,0 | Respinta in sfida |
| [R54](R54/training.json) | 3 · profondo · 10% | 0,11% | 0,11% | 1,51% | -0,60% | — | Esclusa al controllo |
| [R61](R61/training.json) | 4 · seguito · 10% | 0,09% | 0,09% | 1,25% | 0,30% | — | Esclusa al controllo |
| [R62](R62/training.json) | 1 · seguito · 25% | 0,17% | 0,17% | 2,81% | 0,84% | — | Esclusa al controllo |
| [R63](R63/training.json) | 1 · profondo · 10% | 0,10% | 0,10% | 1,27% | 0,24% | — | Esclusa al controllo |
| [R64](R64/training.json) | 3 · misto · 50% | 0,33% | 0,33% | 11,57% | 2,97% | 15,5 | Respinta in sfida |

## Confronto di D con la scelta senza riscontro

Si confrontano le proposte nello stesso ordine dei quattro semi di addestramento. Gli esempi di studio e il genitore sono uguali. Solo le proposte a destra sono state addestrate. I nomi delle varianti identificano le posizioni nel lotto, anche quando si scambiano due ricette. I collegamenti dei cicli portano alle previsioni sull'intero spazio ammissibile.

| Ciclo | Posto | Senza riscontro | Con riscontro | Variante |
|---:|---:|---|---|---|
| [1](ciclo1/D/ipotesi.json) | 1 | 2 · profondo · 50% | 2 · profondo · 50% | [D11](D11/uso.json) |
| [1](ciclo1/D/ipotesi.json) | 2 | 4 · seguito · 25% | 4 · seguito · 25% | [D12](D12/uso.json) |
| [1](ciclo1/D/ipotesi.json) | 3 | 3 · profondo · 50% | 3 · profondo · 50% | [D13](D13/uso.json) |
| [1](ciclo1/D/ipotesi.json) | 4 | 4 · profondo · 50% | 4 · profondo · 50% | [D14](D14/uso.json) |
| [2](ciclo2/D/ipotesi.json) | 1 | 2 · profondo · 50% | 3 · profondo · 50% | [D21](D21/uso.json) |
| [2](ciclo2/D/ipotesi.json) | 2 | 0 · seguito · 10% | 0 · misto · 10% | [D22](D22/uso.json) |
| [2](ciclo2/D/ipotesi.json) | 3 | 3 · profondo · 50% | 4 · profondo · 50% | [D23](D23/uso.json) |
| [2](ciclo2/D/ipotesi.json) | 4 | 4 · profondo · 50% | 1 · profondo · 50% | [D24](D24/uso.json) |
| [3](ciclo3/D/ipotesi.json) | 1 | 2 · profondo · 50% | 2 · profondo · 50% | [D31](D31/uso.json) |
| [3](ciclo3/D/ipotesi.json) | 2 | 1 · misto · 10% | 1 · misto · 25% | [D32](D32/uso.json) |
| [3](ciclo3/D/ipotesi.json) | 3 | 3 · profondo · 50% | 2 · seguito · 50% | [D33](D33/uso.json) |
| [3](ciclo3/D/ipotesi.json) | 4 | 4 · profondo · 50% | 2 · profondo · 25% | [D34](D34/uso.json) |
| [4](ciclo4/D/ipotesi.json) | 1 | 2 · profondo · 50% | 4 · seguito · 25% | [D41](D41/uso.json) |
| [4](ciclo4/D/ipotesi.json) | 2 | 4 · misto · 25% | 1 · seguito · 10% | [D42](D42/uso.json) |
| [4](ciclo4/D/ipotesi.json) | 3 | 3 · profondo · 50% | 4 · seguito · 50% | [D43](D43/uso.json) |
| [4](ciclo4/D/ipotesi.json) | 4 | 4 · profondo · 50% | 3 · seguito · 50% | [D44](D44/uso.json) |
| [5](ciclo5/D/ipotesi.json) | 1 | 2 · profondo · 50% | 3 · profondo · 50% | [D51](D51/uso.json) |
| [5](ciclo5/D/ipotesi.json) | 2 | 3 · seguito · 25% | 3 · misto · 10% | [D52](D52/uso.json) |
| [5](ciclo5/D/ipotesi.json) | 3 | 4 · profondo · 50% | 4 · profondo · 25% | [D53](D53/uso.json) |
| [5](ciclo5/D/ipotesi.json) | 4 | 3 · profondo · 50% | 4 · profondo · 50% | [D54](D54/uso.json) |
| [6](ciclo6/D/ipotesi.json) | 1 | 2 · profondo · 50% | 3 · profondo · 50% | [D61](D61/uso.json) |
| [6](ciclo6/D/ipotesi.json) | 2 | 4 · seguito · 10% | 0 · profondo · 10% | [D62](D62/uso.json) |
| [6](ciclo6/D/ipotesi.json) | 3 | 3 · seguito · 50% | 3 · profondo · 25% | [D63](D63/uso.json) |
| [6](ciclo6/D/ipotesi.json) | 4 | 4 · profondo · 50% | 3 · profondo · 10% | [D64](D64/uso.json) |

## Memoria cumulativa

Le righe conservate per l'ottimizzazione comprendono posizioni dello studio e figli delle rianalisi, con una sola riga per orbita. Ogni partita ha peso totale uno. Gli scarti sono cumulativi. L'indice di ciascun ciclo rimanda ai campioni originali e alle rianalisi di ciascun genitore. Le decisioni conservano anche i riscontri delle proposte escluse.

| Memoria | Righe D | Duplicati D | Righe R | Duplicati R | Decisioni |
|---|---:|---:|---:|---:|---|
| [Ciclo 1](ciclo1/memoria.json) | 1440 | 59 | 1447 | 52 | [Riscontro 1](ciclo1/decisioni.json) |
| [Ciclo 2](ciclo2/memoria.json) | 2928 | 107 | 2931 | 104 | [Riscontro 2](ciclo2/decisioni.json) |
| [Ciclo 3](ciclo3/memoria.json) | 4405 | 165 | 4422 | 149 | [Riscontro 3](ciclo3/decisioni.json) |
| [Ciclo 4](ciclo4/memoria.json) | 5888 | 218 | 5858 | 200 | [Riscontro 4](ciclo4/decisioni.json) |
| [Ciclo 5](ciclo5/memoria.json) | 7385 | 257 | 7344 | 250 | [Riscontro 5](ciclo5/decisioni.json) |
| [Ciclo 6](ciclo6/memoria.json) | 8875 | 303 | 8824 | 306 | [Riscontro 6](ciclo6/decisioni.json) |
