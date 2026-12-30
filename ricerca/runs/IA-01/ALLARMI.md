# IA-01 · Tutti gli allarmi

[Rapporto](RAPPORTO.md) · [Decisioni](decisioni.jsonl.gz) · [Alberi](prove.jsonl.gz) · [Giudice](giudice.jsonl.gz)

Una riga per posizione in ordine di ID e semimossa assoluta, a partire da 1. Notazione SAN internazionale. La variante è la prima tra le più lunghe della prova P e inizia con A. Le risposte sono esempi legali. La partita storica può proseguire diversamente. La colonna S contiene la scelta finale e il valore dal lato che decide, in centipedoni oppure matto con segno (M).

FP indica un allarme comune, P una prova del solo controllo con preparazione. Il giudice interviene soltanto se S conferma A in centipedoni. La colonna difesa indica la prima alternativa che esclude il matto entro tre turni avversari. «Tutte perdono» si riferisce allo stesso orizzonte. L’ultima colonna è il costo del giudice, inclusa l’eventuale esclusione delle sole forzanti.

| ID/ply | Modi | Variante dimostrata da A | S | Nodi F / P | Difesa | Nodi giudice |
|---|---|---|---|---:|---|---:|
| 13/52 | FP | exf3 Ng6+ Kh7 Nf8+ Kh8 Qh7# | Be5 −667 | 56 / 157 | — | — |
| 39/61 | FP | Rfxf6 Qxc2+ Ka1 Qd1+ Kb2 Rc2# | Rfxf6 58 | 55 / 144 | Qxe7+ | 259 |
| 77/103 | FP | Ra4 Qd1+ Kxa2 Qfxa4+ Ba3 Qab3# | Kxa2 M−4 | 846 / 1155 | — | — |
| 113/148 | P | Kb7 Rf7+ Ka6 Qb8 Ba2 Ra7# | Kb7 −1757 | 637 / 385 | Kb5 | 9913 |
| 127/60 | FP | fxg5 f6+ Kg8 Qxg5+ Kf8 Qg7# | fxg5 −2 | 65 / 279 | Rcxe3 | 1514 |
| 133/46 | FP | hxg5 Qxg5+ Kh8 Qh6+ Kg8 Qh7# | hxg5 −615 | 80 / 203 | Qe7 | 6976 |
| 204/66 | FP | Rf7 Qd8+ Rf8 Qg5+ Kh8 Qg7# | Rf7 −508 | 121 / 435 | Qf1+ | 67 |
| 211/60 | FP | Kd8 Bg8+ Kc8 Be6+ Rd7 Rc1# | Kd8 M−3 | 796 / 1664 | — | — |
| 239/52 | FP | c5 Rh8+ Kxh8 Qh1+ Kg8 Qh7# | c5 247 | 8 / 58 | Qxf3+ | 53 |
| 254/77 | FP | Rgf1 Qc3+ Ka2 Qb3+ Ka1 Nc2# | Rgf1 −1612 | 54 / 154 | Rg8+ | 489 |
| 268/68 | FP | Rbh8 Rd6+ Ke4 Re1+ Kf5 Rf6# | b6+ −349 | 88 / 265 | — | — |
| 268/72 | FP | Ra8 Rd6+ Ke4 Re1+ Kf5 Rf6# | Ra8 −488 | 72 / 275 | Rb7+ | 309 |
| 275/42 | FP | f5 Bxf5 Re8 Qh7+ Kf8 Qh8# | f5 M−3 | 742 / 1882 | — | — |
| 280/67 | FP | a6 Rf2+ Ke1 Re2+ Kd1 Rd3# | a6 −669 | 32 / 118 | Qf8+ | 672 |
| 289/48 | FP | Kf8 g7+ Rxg7 Qxg7+ Ke8 Bh5# | Kf8 −543 | 49 / 328 | Rxg6 | 4680 |
| 290/60 | FP | Ne8 Rxe8 a5 Bxg6+ Rxg6 Qh8# | Ne8 M−3 | 286 / 980 | — | — |
| 293/137 | FP | Kc6 Qf6+ Kb7 Rb2+ Ka7 Qb6# | Kc6 M−3 | 246 / 431 | — | — |
| 312/69 | P | Bg2 Qxg3 Kg1 Rf8 Ra3 Qh2# | Bg2 185 | 369 / 769 | Qxc5 | 3605 |
| 338/42 | P | Nxc4 Qh6+ Kg8 f6 Ra6 Qg7# | Nxc4 −24 | 55 / 295 | Bxf5 | 3170 |
| 352/100 | P | Ra7 Qf6+ Kg8 Rc8+ Kh7 Qh6# | Ra7 −1323 | 738 / 467 | Tutte perdono | 5268 |
| 353/80 | FP | Qf3 Qe5+ Rf6 Qxf6+ Kh7 Qg7# | Qf3 −100 | 134 / 400 | Qe2+ | 554 |
| 355/79 | FP | Ne7+ Rxe7 Qg6+ Rxg6 b5 Qg1# | Ne7+ M−3 | 118 / 191 | — | — |
| 363/34 | FP | Nb4 Qd6+ Kd8 Bb6+ Kc8 Qc7# | Nb4 −332 | 67 / 205 | Qxd1+ | 407 |
| 404/51 | P | Qxf5 Nxf5 Rb1 Nd3+ Kd1 Rd2# | Qxf5 M−3 | 248 / 1681 | — | — |
| 412/55 | FP | Ke1 Qf2+ Kd1 Nxb2+ Rxb2 Rc1# | Ke1 −1231 | 91 / 245 | Qxg6+ | 59 |
| 422/29 | FP | Qxg7 Nc2+ Kd1 Nxf2+ Ke2 Qe3# | Qf4 −531 | 134 / 414 | — | — |
| 425/60 | FP | Qb6 Re7+ Kh6 Qg8 Ra6 Rh7# | Be6 −133 | 346 / 184 | — | — |
| 432/69 | FP | Qxb2 Qd3+ Kxf4 Rc4+ Ne4 Rxe4# | Qxb2 −697 | 230 / 694 | Qxe6+ | 2198 |
| 435/68 | P | Nxe1 Rd2 Nc2+ Rxc2 Ra6 Qg4# | Nxe1 −1389 | 1373 / 3216 | Tutte perdono | 7929 |
| 436/62 | FP | f5 Rxf8+ Kxg7 Qh8+ Kg6 Rg3# | f5 M−3 | 44 / 121 | — | — |
| 460/54 | FP | f6 Qxg4 Ra7 Bxf6+ Kf7 Qg6# | f6 −1260 | 688 / 1945 | Tutte perdono | 4490 |
| 463/150 | FP | Kg8 Bc4+ Rf7 c8=Q+ Kg7 Qg6# | Rxf5 −1779 | 75 / 214 | — | — |

Alla 425/60 P usa una tranquilla e F dà una prova differente con sole forzanti, Qb6 Qh5+ Kg7 Re7+ Kf6 Qg5#. S alla fine gioca Be6. È un esempio del perché la presenza di una tranquilla nell’albero non ne provi la necessità.
