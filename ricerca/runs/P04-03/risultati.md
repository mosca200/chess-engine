# P04-03 · Risultati del candidato

Conferma **positiva**. Serie completa di 288 coppie. Il candidato ha raccolto **318,5 punti su 576** (55,295%). Intervallo al 95% da **51,823%** a **58,420%** con ricampionamento per famiglia.

![Punteggio per famiglia e intervallo complessivo](famiglie.svg)

## Punteggi

| Candidato | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |
|---|---:|---:|---:|---:|---:|---:|
| Bianco | 288 | 139 | 49 | 100 | 163,5 | 56,771 |
| Nero | 288 | 137 | 36 | 115 | 155,0 | 53,819 |
| Totale | 576 | 276 | 85 | 215 | 318,5 | 55,295 |

Ogni riga comprende 24 coppie. Le terne riportano vittorie, patte e sconfitte del candidato.

| Famiglia | V / P / S | Punti su 48 | % | Bianco V / P / S | Punti su 24 | Nero V / P / S | Punti su 24 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Anderssen's Opening | 25 / 4 / 19 | 27,0 | 56,250 | 14 / 3 / 7 | 15,5 | 11 / 1 / 12 | 11,5 |
| Canard Opening | 25 / 9 / 14 | 29,5 | 61,458 | 11 / 4 / 9 | 13,0 | 14 / 5 / 5 | 16,5 |
| Carr Defense | 25 / 7 / 16 | 28,5 | 59,375 | 14 / 4 / 6 | 16,0 | 11 / 3 / 10 | 12,5 |
| Döry Defense | 25 / 11 / 12 | 30,5 | 63,542 | 11 / 5 / 8 | 13,5 | 14 / 6 / 4 | 17,0 |
| Gunderam Defense | 20 / 8 / 20 | 24,0 | 50,000 | 11 / 4 / 9 | 13,0 | 9 / 4 / 11 | 11,0 |
| Lasker Simul Special | 27 / 4 / 17 | 29,0 | 60,417 | 13 / 3 / 8 | 14,5 | 14 / 1 / 9 | 14,5 |
| Lemming Defense | 22 / 5 / 21 | 24,5 | 51,042 | 11 / 4 / 9 | 13,0 | 11 / 1 / 12 | 11,5 |
| Paleface Attack | 20 / 9 / 19 | 24,5 | 51,042 | 9 / 6 / 9 | 12,0 | 11 / 3 / 10 | 12,5 |
| Saragossa Opening | 25 / 5 / 18 | 27,5 | 57,292 | 12 / 4 / 8 | 14,0 | 13 / 1 / 10 | 13,5 |
| Valencia Opening | 23 / 7 / 18 | 26,5 | 55,208 | 10 / 4 / 10 | 12,0 | 13 / 3 / 8 | 14,5 |
| Wade Defense | 22 / 10 / 16 | 27,0 | 56,250 | 13 / 6 / 5 | 16,0 | 9 / 4 / 11 | 11,0 |
| Ware Defense | 17 / 6 / 25 | 20,0 | 41,667 | 10 / 2 / 12 | 11,0 | 7 / 4 / 13 | 9,0 |

| Punti per coppia | 0 | ½ | 1 | 1½ | 2 |
|---|---:|---:|---:|---:|---:|
| Coppie | 29 | 27 | 143 | 32 | 57 |

[Tutte le coppie](coppie.csv) · [Dati e dettagli delle partite](risultati.json)

## Unico criterio di conferma

Bootstrap con Mulberry32, seme 54033. Per ciascuno dei 10.000 campioni si estraggono con reinserimento 12 famiglie intere nell’ordine di chiavi indicato nel [piano](piano.json). Entrambi i colori e tutte le ripetizioni sono inclusi.

I ranghi 250 e 9.750 dal più piccolo valgono 597 e 673 mezzi punti su 1.152. Il verdetto usa gli estremi prima di arrotondare. Un intervallo degenere o che comprende il 50% è inconcludente.

[Campioni in ordine di generazione](bootstrap.csv) · [Procedura](comandi.md)

## Verifica tecnica

Durata esterna 2909,279 secondi. 69569 semimosse totali, di cui 6488 nel libro e 63081 ricercate in PVS. Residuo minimo 222 ms. I 144 riepiloghi concordano con il ricalcolo. Nessuna anomalia tecnica riscontrata.

| Motivo verificato | Partite |
|---|---:|
| matto | 491 |
| materiale insufficiente | 24 |
| triplice ripetizione | 49 |
| 50 mosse | 12 |
