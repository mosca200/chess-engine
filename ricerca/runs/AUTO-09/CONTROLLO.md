# AUTO-09 · Come si comporta il controllo casuale

[Rapporto](RAPPORTO.md) · [Strategie congelate](strategie.json) · [Regola di estrazione](STRATEGIE.md) · [Flussi riprodotti](flussi.json) · [Misure complete](confronto.json)

## Tabella congelata prima del torneo

La tabella usa esclusivamente i 2.749 turni propri di R34 nelle 48 partite di [terza generazione](../AUTO-08/gen3/uci) di AUTO-08. Comprendono 1.992 scelte A, 757 C e 478 cambi in 2.701 transizioni interne alle partite. Il primo turno è fuori libro. Le fasce successive si riferiscono al turno di arrivo. M usa le frazioni esatte e riparte a ogni partita.

| Turno proprio | Precedente | A | C | Totale | Probabilità di A |
|---|---|---:|---:|---:|---:|
| 1 | — | 45 | 3 | 48 | 93,75% |
| 2–20 | A | 764 | 64 | 828 | 92,27% |
| 2–20 | C | 55 | 29 | 84 | 65,48% |
| 21–40 | A | 559 | 97 | 656 | 85,21% |
| 21–40 | C | 93 | 128 | 221 | 42,08% |
| 41–60 | A | 272 | 68 | 340 | 80,00% |
| 41–60 | C | 57 | 150 | 207 | 27,54% |
| 61+ | A | 123 | 20 | 143 | 86,01% |
| 61+ | C | 24 | 198 | 222 | 10,81% |

Quando M sceglie A, l'allocatore appreso riceve la posizione corrente e il credito reale di M. Il selettore casuale usa solo la riga della tabella e una coordinata ripetibile del flusso. Il banco ha ricalcolato tutti i 47.704 turni di M. Le 288 combinazioni di apertura e colore coprono 19.058 coordinate distinte di turno e 28.646 ripetizioni fra avversari. I prefissi comuni coincidono in tutti i casi. Una ripetizione dell'estrazione non implica il riuso della ricerca. Occorre anche che la richiesta al motore sia identica.

## Comparabilità nel confronto diretto

Gli scarti indicano M meno R34. Le prime due colonne sono in punti percentuali, la terza è lo scarto percentuale fra i nodi medi per turno rispetto a R34. Al primo turno manca una transizione, perciò non si calcola una frequenza di cambio.

| Turni | Δ quota A (pp) | Δ cambi (pp) | Δ nodi/turno |
|---|---:|---:|---:|
| 1 | −0,35 | — | +1,711% |
| 2–20 | −1,73 | +2,83 | +0,229% |
| 21–40 | −0,10 | +0,68 | −0,119% |
| 41–60 | −3,15 | +4,30 | +0,005% |
| 61+ | +15,56 | −3,48 | −0,921% |
| Tutti | +0,77 | +1,61 | −0,065% |

Il verdetto usa solo la riga **Tutti**, applicando i limiti inclusivi di 5 punti percentuali, 5 punti percentuali e 5% prima di arrotondare. M è comparabile secondo i criteri prefissati. Dal 61° turno la quota di A di M supera quella di R34 di 15,56 punti percentuali. Questo scarto mostra un limite della somiglianza complessiva. In questa fascia entrano solo le partite abbastanza lunghe da raggiungerla. I dati non modificano la tabella.

## Profili per avversario

Ogni riga diretta comprende 288 partite. Contro C e contro A le due strategie sono misurate separatamente sulle medesime radici e colori. I totali comprendono 864 partite per giocatore. La frequenza è la quota di cambi sulle transizioni fra turni dello stesso giocatore. Gli arresti e le estensioni sono le azioni dell'allocatore ricostruite dalle tracce. Il saldo finale è la somma dei crediti individuali rimasti alla fine delle partite, in nodi.

| Campione | Giocatore | Turni | A | Quota A | Cambi / transizioni | Frequenza | Arresti | Estensioni | Nodi/turno | Saldo finale |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Diretto | R34 | 15.869 | 11.482 | 72,35% | 2.534 / 15.581 | 16,26% | 7.063 | 2.918 | 254.948,1 | 114.192.461 |
| Diretto | M | 15.879 | 11.611 | 73,12% | 2.787 / 15.591 | 17,88% | 7.230 | 3.003 | 254.783,2 | 116.882.122 |
| Contro C | R34 | 15.758 | 11.368 | 72,14% | 2.535 / 15.470 | 16,39% | 7.017 | 2.893 | 254.976,0 | 112.952.948 |
| Contro C | M | 15.777 | 11.505 | 72,92% | 2.762 / 15.489 | 17,83% | 7.166 | 2.955 | 254.670,4 | 117.911.041 |
| Contro A | R34 | 15.886 | 11.443 | 72,03% | 2.598 / 15.598 | 16,66% | 7.044 | 2.905 | 254.820,4 | 116.343.247 |
| Contro A | M | 16.048 | 11.722 | 73,04% | 2.812 / 15.760 | 17,84% | 7.285 | 3.033 | 254.866,2 | 116.793.484 |
| Tutti | R34 | 47.513 | 34.293 | 72,18% | 7.667 / 46.649 | 16,44% | 21.124 | 8.716 | 254.914,6 | 343.488.656 |
| Tutti | M | 47.704 | 34.838 | 73,03% | 8.361 / 46.840 | 17,85% | 21.681 | 8.991 | 254.773,8 | 351.586.647 |

Nel confronto diretto R34 ha speso 4.045.770.675 nodi e M 4.045.702.454. I saldi medi conclusivi sono rispettivamente 396.502 e 405.841 nodi per partita. R34 ha concluso cinque ricerche prima del tetto per il limite interno dei livelli, M quattro. Queste interruzioni spiegano la differenza fra arresti deliberati e turni con spesa sotto quota. Non si trasferisce alcun credito fra partite.

## Profili per fascia nel confronto diretto

| Fascia | Giocatore | Turni | A | Quota A | Cambi / transizioni | Frequenza | Arresti | Estensioni | Nodi/turno | Saldo in uscita |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | R34 | 288 | 274 | 95,14% | 0 / 0 | — | 235 | 0 | 162.525,7 | 28.690.080 |
| 1 | M | 288 | 273 | 94,79% | 0 / 0 | — | 231 | 0 | 165.305,8 | 27.889.394 |
| 2–20 | R34 | 5.454 | 4.966 | 91,05% | 595 / 5.454 | 10,91% | 3.208 | 1.045 | 240.484,7 | 146.819.945 |
| 2–20 | M | 5.453 | 4.871 | 89,33% | 749 / 5.453 | 13,74% | 3.167 | 1.046 | 241.035,8 | 142.992.461 |
| 21–40 | R34 | 4.900 | 3.657 | 74,63% | 1.021 / 4.900 | 20,84% | 2.149 | 1.082 | 265.561,5 | 127.008.116 |
| 21–40 | M | 4.904 | 3.655 | 74,53% | 1.055 / 4.904 | 21,51% | 2.176 | 1.098 | 265.244,8 | 124.430.766 |
| 41–60 | R34 | 3.154 | 1.936 | 61,38% | 616 / 3.154 | 19,53% | 1.104 | 594 | 265.965,4 | 80.882.734 |
| 41–60 | M | 3.160 | 1.840 | 58,23% | 753 / 3.160 | 23,83% | 1.071 | 570 | 265.978,0 | 78.881.346 |
| 61+ | R34 | 2.073 | 649 | 31,31% | 302 / 2.073 | 14,57% | 367 | 197 | 263.991,2 | 37.708.689 |
| 61+ | M | 2.074 | 972 | 46,87% | 230 / 2.074 | 11,09% | 585 | 289 | 261.560,0 | 41.477.245 |

Il saldo in uscita somma il credito alla fine della fascia nelle partite che la raggiungono. Le fasce successive possono spendere mediamente più di 262.144 nodi per turno grazie al credito precedente. Il saldo viene riportato fra le fasce della stessa partita. Sommarlo fra righe successive lo conterebbe più volte. I [dati per fascia](confronto.json) contengono anche saldo in entrata, numero di partite che raggiungono ciascuna fascia e spesa totale.
