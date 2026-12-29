# P04-04 · Risultati del candidato

Replica **positiva**. Serie completa di 288 coppie. Il candidato ha raccolto **328,0 punti su 576** (56,944%). Intervallo al 95% da **52,778%** a **60,764%** con ricampionamento per famiglia.

![Punteggio per famiglia e intervallo complessivo](famiglie.svg)

## Punteggi

| Candidato | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |
|---|---:|---:|---:|---:|---:|---:|
| Bianco | 288 | 137 | 52 | 99 | 163,0 | 56,597 |
| Nero | 288 | 147 | 36 | 105 | 165,0 | 57,292 |
| Totale | 576 | 284 | 88 | 204 | 328,0 | 56,944 |

Ogni riga comprende 32 coppie. Le terne riportano vittorie, patte e sconfitte del candidato.

| Famiglia | V / P / S | Punti su 64 | % | Bianco V / P / S | Punti su 32 | Nero V / P / S | Punti su 32 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Australian Defense | 29 / 8 / 27 | 33,0 | 51,563 | 14 / 4 / 14 | 16,0 | 15 / 4 / 13 | 17,0 |
| Barnes Defense | 22 / 13 / 29 | 28,5 | 44,531 | 11 / 9 / 12 | 15,5 | 11 / 4 / 17 | 13,0 |
| Basque Opening | 38 / 9 / 17 | 42,5 | 66,406 | 18 / 7 / 7 | 21,5 | 20 / 2 / 10 | 21,0 |
| Clemenz Opening | 35 / 9 / 20 | 39,5 | 61,719 | 17 / 5 / 10 | 19,5 | 18 / 4 / 10 | 20,0 |
| Duras Gambit | 31 / 16 / 17 | 39,0 | 60,938 | 15 / 8 / 9 | 19,0 | 16 / 8 / 8 | 20,0 |
| East Indian Defense | 26 / 17 / 21 | 34,5 | 53,906 | 11 / 9 / 12 | 15,5 | 15 / 8 / 9 | 19,0 |
| Goldsmith Defense | 32 / 6 / 26 | 35,0 | 54,688 | 17 / 5 / 10 | 19,5 | 15 / 1 / 16 | 15,5 |
| Montevideo Defense | 35 / 8 / 21 | 39,0 | 60,938 | 17 / 4 / 11 | 19,0 | 18 / 4 / 10 | 20,0 |
| Zukertort Defense | 36 / 2 / 26 | 37,0 | 57,813 | 17 / 1 / 14 | 17,5 | 19 / 1 / 12 | 19,5 |

| Punti per coppia | 0 | ½ | 1 | 1½ | 2 |
|---|---:|---:|---:|---:|---:|
| Coppie | 22 | 29 | 136 | 49 | 52 |

[Tutte le coppie](coppie.csv) · [Dati e dettagli delle partite](risultati.json)

## Unico criterio di replica

Bootstrap con Mulberry32, seme 54044. Per ciascuno dei 10.000 campioni si estraggono con reinserimento 9 famiglie intere nell’ordine di chiavi indicato nel [piano](piano.json). Entrambi i colori e tutte le ripetizioni sono inclusi.

I ranghi 250 e 9.750 dal più piccolo valgono 608 e 700 mezzi punti su 1.152. Il verdetto usa gli estremi prima di arrotondare. Un intervallo degenere o che comprende il 50% è inconcludente.

[Campioni in ordine di generazione](bootstrap.csv) · [Procedura](comandi.md)

## Verifica tecnica

Durata esterna 2955,313 secondi. 71391 semimosse totali, di cui 6684 nel libro e 64707 ricercate in PVS. Residuo minimo 222 ms. I 144 riepiloghi concordano con il ricalcolo. Nessuna anomalia tecnica riscontrata.

| Motivo verificato | Partite |
|---|---:|
| matto | 488 |
| triplice ripetizione | 49 |
| materiale insufficiente | 25 |
| 50 mosse | 13 |
| stallo | 1 |
