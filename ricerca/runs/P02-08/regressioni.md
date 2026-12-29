# P02-08 · Le tre regressioni di P04-05

Le posizioni vengono dal [PGN](../P04-05/partite.pgn) con tutta la storia. Tempi e comandi di partita sono nel [registro originale](../P04-05/posizioni.log). Ogni coppia inverte l’ordine dei motori rispetto alla precedente.

Valutazione UCI dal lato al tratto. D è l’ultima profondità completa. N e ms a D sono cumulativi fino al suo annuncio. N extra conta le visite successive escluse dalla scelta, incluse invece in N totali. I millisecondi interni totali sono quelli del motore. I tempi esterni da go a bestmove riguardano il nuovo banco.

La colonna Matto indica il primo tratto avversario che forza il matto entro due mosse contro ogni risposta legale, verificato con chess.js. Un «no» garantisce solo questa difesa a breve termine. La colonna Δ segnala le differenze di mossa, valutazione o profondità rispetto alla partita.

## Partita 4 · semimossa 30

FEN rnbq1b1r/pp2p1p1/2p1k1Bp/7Q/5B2/2p5/PPP2RpP/R5K1 b - - 5 15

Orologio go wtime 1267 btime 1527 winc 20 binc 20. Budget originale di 64233 visite.

| Prova | Motore | Mossa | Valutazione | D | N a D | N extra | N totali | ms a D | ms totali | ms esterni | Matto | Δ |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| P04-05 | Andrea | Kf6 (e6f6) | cp 171 | 3 | 7873 | 56360 | 64233 | 7 | 61 | — | Bc7+ | — |
| D3 | riferimento | Kf6 (e6f6) | cp 171 | 3 | 7873 | 0 | 7873 | 7 | 7 | 7,519 | Bc7+ | — |
| D3 | candidato | Qa5 (d8a5) | cp -147 | 3 | 12128 | 0 | 12128 | 15 | 15 | 15,179 | no | mossa, valore |
| Nodi | candidato | Qd3 (d8d3) | cp -291 | 5 | 55908 | 8325 | 64233 | 62 | 71 | 71,295 | no | mossa, valore, D |
| Nodi | riferimento | Kf6 (e6f6) | cp 171 | 3 | 7873 | 56360 | 64233 | 7 | 59 | 60,050 | Bc7+ | — |
| Orologio 1 | riferimento | Kf6 (e6f6) | cp 171 | 3 | 7873 | 56242 | 64115 | 7 | 61 | 61,136 | Bc7+ | — |
| Orologio 1 | candidato | Qd3 (d8d3) | cp -228 | 4 | 42786 | 9613 | 52399 | 51 | 61 | 61,104 | no | mossa, valore, D |
| Orologio 2 | candidato | Qd3 (d8d3) | cp -228 | 4 | 42786 | 9267 | 52053 | 51 | 61 | 61,171 | no | mossa, valore, D |
| Orologio 2 | riferimento | Kf6 (e6f6) | cp 171 | 3 | 7873 | 54981 | 62854 | 7 | 61 | 61,097 | Bc7+ | — |
| Orologio 3 | riferimento | Kf6 (e6f6) | cp 171 | 3 | 7873 | 55195 | 63068 | 7 | 61 | 61,119 | Bc7+ | — |
| Orologio 3 | candidato | Qd3 (d8d3) | cp -228 | 4 | 42786 | 9128 | 51914 | 51 | 61 | 61,077 | no | mossa, valore, D |

## Partita 122 · semimossa 56

FEN 5rk1/4qp1R/4n1p1/rpp1n3/p7/B1P4Q/P1B3PP/5RK1 b - - 5 28

Orologio go wtime 454 btime 1176 winc 20 binc 20. Budget originale di 61220 visite.

| Prova | Motore | Mossa | Valutazione | D | N a D | N extra | N totali | ms a D | ms totali | ms esterni | Matto | Δ |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| P04-05 | Andrea | Qe8 (e7e8) | cp 216 | 3 | 11083 | 50137 | 61220 | 9 | 49 | — | Rh8+ | — |
| D3 | candidato | Nf4 (e6f4) | cp -141 | 3 | 5852 | 0 | 5852 | 5 | 5 | 5,817 | no | mossa, valore |
| D3 | riferimento | Qe8 (e7e8) | cp 216 | 3 | 11083 | 0 | 11083 | 8 | 8 | 8,753 | Rh8+ | — |
| Nodi | riferimento | Qe8 (e7e8) | cp 216 | 3 | 11083 | 50137 | 61220 | 8 | 47 | 47,315 | Rh8+ | — |
| Nodi | candidato | Nf3+ (e5f3) | cp -509 | 5 | 38889 | 22331 | 61220 | 34 | 53 | 53,227 | no | mossa, valore, D |
| Orologio 1 | candidato | Nf3+ (e5f3) | cp -509 | 5 | 38889 | 17332 | 56221 | 34 | 49 | 49,082 | no | mossa, valore, D |
| Orologio 1 | riferimento | Qe8 (e7e8) | cp 216 | 3 | 11083 | 50587 | 61670 | 8 | 49 | 49,078 | Rh8+ | — |
| Orologio 2 | riferimento | Qe8 (e7e8) | cp 216 | 3 | 11083 | 51146 | 62229 | 8 | 49 | 49,059 | Rh8+ | — |
| Orologio 2 | candidato | Nf3+ (e5f3) | cp -509 | 5 | 38889 | 16223 | 55112 | 35 | 49 | 49,074 | no | mossa, valore, D |
| Orologio 3 | candidato | Nf3+ (e5f3) | cp -509 | 5 | 38889 | 16481 | 55370 | 35 | 49 | 49,074 | no | mossa, valore, D |
| Orologio 3 | riferimento | Qe8 (e7e8) | cp 216 | 3 | 11083 | 50189 | 61272 | 8 | 49 | 49,089 | Rh8+ | — |

## Partita 129 · semimossa 45

FEN r1bk4/7q/pP1p4/2pPbPpr/4PP2/2NB4/1P3R2/R2Q2K1 w - - 1 23

Orologio go wtime 1336 btime 810 winc 20 binc 20. Budget originale di 70471 visite.

| Prova | Motore | Mossa | Valutazione | D | N a D | N extra | N totali | ms a D | ms totali | ms esterni | Matto | Δ |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| P04-05 | Andrea | b7 (b6b7) | cp 386 | 3 | 4447 | 66024 | 70471 | 3 | 54 | — | Rh1+ | — |
| D3 | riferimento | b7 (b6b7) | cp 386 | 3 | 4447 | 0 | 4447 | 3 | 3 | 3,256 | Rh1+ | — |
| D3 | candidato | Qf3 (d1f3) | cp 208 | 3 | 8739 | 0 | 8739 | 7 | 7 | 7,717 | no | mossa, valore |
| Nodi | candidato | Qf3 (d1f3) | cp 208 | 3 | 8739 | 61732 | 70471 | 7 | 63 | 63,718 | no | mossa, valore |
| Nodi | riferimento | b7 (b6b7) | cp 386 | 3 | 4447 | 66024 | 70471 | 3 | 52 | 52,516 | Rh1+ | — |
| Orologio 1 | riferimento | b7 (b6b7) | cp 386 | 3 | 4447 | 66497 | 70944 | 3 | 54 | 54,086 | Rh1+ | — |
| Orologio 1 | candidato | Qf3 (d1f3) | cp 208 | 3 | 8739 | 49341 | 58080 | 8 | 54 | 54,084 | no | mossa, valore |
| Orologio 2 | candidato | Qf3 (d1f3) | cp 208 | 3 | 8739 | 49787 | 58526 | 7 | 54 | 54,096 | no | mossa, valore |
| Orologio 2 | riferimento | b7 (b6b7) | cp 386 | 3 | 4447 | 66829 | 71276 | 3 | 54 | 54,088 | Rh1+ | — |
| Orologio 3 | riferimento | b7 (b6b7) | cp 386 | 3 | 4447 | 66805 | 71252 | 3 | 54 | 54,103 | Rh1+ | — |
| Orologio 3 | candidato | Qf3 (d1f3) | cp 208 | 3 | 8739 | 49308 | 58047 | 8 | 54 | 54,066 | no | mossa, valore |
