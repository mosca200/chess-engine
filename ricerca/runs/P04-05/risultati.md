# P04-05 · Risultati di Andrea

**vantaggio di Stockfish**. Serie completa di 96 coppie. Il candidato ha raccolto **55,0 punti su 192** (28,646%). Intervallo al 95% da **21,875%** a **35,417%** con ricampionamento per famiglia.

![Punteggio per famiglia e intervallo complessivo](famiglie.svg)

## Punteggi

| Andrea | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |
|---|---:|---:|---:|---:|---:|---:|
| Bianco | 96 | 34 | 6 | 56 | 37,0 | 38,542 |
| Nero | 96 | 17 | 2 | 77 | 18,0 | 18,750 |
| Totale | 192 | 51 | 8 | 133 | 55,0 | 28,646 |

Ogni riga comprende 6 coppie. Le terne riportano vittorie, patte e sconfitte di Andrea.

| Famiglia | V / P / S | Punti su 12 | % | Bianco V / P / S | Punti su 6 | Nero V / P / S | Punti su 6 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Benoni | 1 / 0 / 11 | 1,0 | 8,333 | 1 / 0 / 5 | 1,0 | 0 / 0 / 6 | 0,0 |
| Caro-Kann | 2 / 1 / 9 | 2,5 | 20,833 | 2 / 0 / 4 | 2,0 | 0 / 1 / 5 | 0,5 |
| Catalana | 6 / 0 / 6 | 6,0 | 50,000 | 3 / 0 / 3 | 3,0 | 3 / 0 / 3 | 3,0 |
| Olandese | 5 / 1 / 6 | 5,5 | 45,833 | 3 / 1 / 2 | 3,5 | 2 / 0 / 4 | 2,0 |
| Inglese | 5 / 0 / 7 | 5,0 | 41,667 | 4 / 0 / 2 | 4,0 | 1 / 0 / 5 | 1,0 |
| Francese | 4 / 0 / 8 | 4,0 | 33,333 | 3 / 0 / 3 | 3,0 | 1 / 0 / 5 | 1,0 |
| Grünfeld | 5 / 2 / 5 | 6,0 | 50,000 | 4 / 1 / 1 | 4,5 | 1 / 1 / 4 | 1,5 |
| Italiana | 3 / 0 / 9 | 3,0 | 25,000 | 2 / 0 / 4 | 2,0 | 1 / 0 / 5 | 1,0 |
| Gambetto di Re | 2 / 0 / 10 | 2,0 | 16,667 | 2 / 0 / 4 | 2,0 | 0 / 0 / 6 | 0,0 |
| Est-indiana | 2 / 1 / 9 | 2,5 | 20,833 | 1 / 1 / 4 | 1,5 | 1 / 0 / 5 | 1,0 |
| Nimzo-indiana | 5 / 0 / 7 | 5,0 | 41,667 | 4 / 0 / 2 | 4,0 | 1 / 0 / 5 | 1,0 |
| Gambetto di Donna | 1 / 0 / 11 | 1,0 | 8,333 | 0 / 0 / 6 | 0,0 | 1 / 0 / 5 | 1,0 |
| Ovest-indiana | 2 / 3 / 7 | 3,5 | 29,167 | 0 / 3 / 3 | 1,5 | 2 / 0 / 4 | 2,0 |
| Spagnola | 1 / 0 / 11 | 1,0 | 8,333 | 1 / 0 / 5 | 1,0 | 0 / 0 / 6 | 0,0 |
| Siciliana | 3 / 0 / 9 | 3,0 | 25,000 | 2 / 0 / 4 | 2,0 | 1 / 0 / 5 | 1,0 |
| Slava | 4 / 0 / 8 | 4,0 | 33,333 | 2 / 0 / 4 | 2,0 | 2 / 0 / 4 | 2,0 |

| Punti per coppia | 0 | ½ | 1 | 1½ | 2 |
|---|---:|---:|---:|---:|---:|
| Coppie | 50 | 2 | 31 | 6 | 7 |

[Tutte le coppie](coppie.csv) · [Dati e dettagli delle partite](risultati.json)

## Unico criterio di decisione

Bootstrap con Mulberry32, seme 54055. Per ciascuno dei 10.000 campioni si estraggono con reinserimento 16 famiglie intere nell’ordine di chiavi indicato nel [piano](piano.json). Entrambi i colori e tutte le ripetizioni sono inclusi.

I ranghi 250 e 9.750 dal più piccolo valgono 84 e 136 mezzi punti su 384. Il verdetto usa gli estremi prima di arrotondare. Un intervallo degenere o che comprende il 50% è inconcludente.

[Campioni in ordine di generazione](bootstrap.csv) · [Procedura](comandi.md)

## Verifica tecnica

Durata esterna 934,685 secondi. 20500 semimosse totali, di cui 2484 nel libro e 18016 giocate dai motori. Residuo minimo 107 ms. I 48 riepiloghi concordano con il ricalcolo. Avvisi sulla prima variante di Stockfish e sulla mossa giocata, 4315.

| Motivo verificato | Partite |
|---|---:|
| 50 mosse | 3 |
| matto | 184 |
| triplice ripetizione | 4 |
| materiale insufficiente | 1 |
