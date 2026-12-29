# Casi riproducibili

Per ciascun tipo si prende il primo caso disponibile per ID e replica, dando precedenza a 50 ms, poi a 200 ms e infine a nodi fissi. Ogni esempio usa una radice diversa. Le categorie assenti non sono illustrate.

La riga UCI riproduce la storia disponibile. Per la libera usare quella riga, per ciascun figlio aggiungere in fondo la mossa indicata. Ogni volta ripartire con le opzioni del piano, AlphaBeta e `go nodes 1048576`. I grezzi permettono di ritrovare le scelte a tempo anche quando una nuova esecuzione cambierebbe mossa.

P indica PVS, S indica SogliaConferma, R indica il riferimento libero. Le profondità comuni includono la mossa forzata. Valori in cp per chi muove alla radice, M+ indica matto favorevole e M- matto contrario. I valori incerti sono mostrati solo per diagnosi.

## Perdita comune in centipedoni

0PU3m · tattica · Nero · 50 ms · replica 1

~~~text
position fen 8/p4p2/1pp5/6Pp/1PP2PkP/P3K3/8/8 w - - 1 43 moves e3e4
~~~

- PVS a7a5, profondità 8, 75400 nodi, 47,043 ms.
- SogliaConferma a7a5, profondità 8, 73470 nodi, 47,081 ms.
- R g4h4, profondità 11.
- Prima risposta Lichess g4h4 alla riga dati 41137.
- Terna (stima, profondità 12) P -780, S -780, R -43.
- Contributo al numeratore 0. Errore comune cp.
- Dopo a7a5 nel figlio si osserva profondità completa 12, risposta f4f5.
- Dopo g4h4 nel figlio si osserva profondità completa 11, risposta e4f3.

## Mediogioco a favore di SogliaConferma

O-Alekhine_Defense-6 · ordinaria · Nero · 50 ms · replica 1

~~~text
position startpos moves e2e4 g8f6 e4e5 f6d5 b1c3 e7e6 c3d5 e6d5 g1e2 b8c6 d2d4 a7a5 a2a4 f7f5 f2f4 h7h5 h2h4 d7d6 c1e3 d6e5 f4e5 c8e6 e2f4 f8b4 c2c3 c6e5 d4e5 d8e7 c3b4 e7b4 d1d2
~~~

- PVS h8h6, profondità 4, 58027 nodi, 47,056 ms.
- SogliaConferma e8f7, profondità 5, 59598 nodi, 47,051 ms.
- R e8f7, profondità 7.
- Duello (stima, profondità 7) P -571, S -456.
- Contributo al numeratore 1. Errore comune no.
- Dopo h8h6 nel figlio si osserva profondità completa 7, risposta d2b4.
- Dopo e8f7 nel figlio si osserva profondità completa 6, risposta d2b4.

## Tattica a favore di SogliaConferma

0fjIL · tattica · Bianco · 200 ms · replica 1

~~~text
position fen r4rk1/ppp5/1b4qp/4Q1p1/2P2p2/2PP3P/1P3PPB/R4RK1 b - - 0 21 moves g6d3
~~~

- PVS e5e6, profondità 5, 253402 nodi, 197,061 ms.
- SogliaConferma c4c5, profondità 6, 258266 nodi, 197,048 ms.
- R c4c5, profondità 6.
- Prima risposta Lichess c4c5 alla riga dati 67038.
- Duello (stima, profondità 8) P 2, S 177.
- Contributo al numeratore 1. Errore comune no.
- Dopo e5e6 nel figlio si osserva profondità completa 7, risposta g8g7.
- Dopo c4c5 nel figlio si osserva profondità completa 7, risposta a8e8.

## Tattica a favore di PVS

0nyuD · tattica · Bianco · 50 ms · replica 1

~~~text
position fen 3r4/6R1/kq1pQ3/pp6/3P2p1/2P2b2/PP3P1P/2K5 b - - 5 39 moves b5b4
~~~

- PVS e6c4, profondità 5, 68238 nodi, 47,051 ms.
- SogliaConferma h2h3, profondità 4, 63889 nodi, 47,045 ms.
- R e6c4, profondità 7.
- Prima risposta Lichess e6c4 alla riga dati 80395.
- Duello (stima, profondità 7) P 475, S -115.
- Contributo al numeratore -1. Errore comune no.
- Dopo e6c4 nel figlio si osserva profondità completa 9, risposta b6b5.
- Dopo h2h3 nel figlio si osserva profondità completa 6, risposta b6b5.

## Profondità insufficiente

O-Caro-Kann_Defense-5 · ordinaria · Bianco · 200 ms · replica 1

~~~text
position startpos moves e2e4 c7c6 d2d4 d7d5 f2f3 b8d7 b1c3 g8f6 e4e5 f6g8 g1e2 a7a5 a2a4 e7e6 g2g4 d8h4 e2g3 g8e7 c1e3 f7f6 f3f4 g7g5 b2b3 g5f4 e3f4 e7g6 d1d2 h4g4 g3e2 g4f3 h1g1 f8b4
~~~

- PVS f1g2, profondità 5, 237107 nodi, 197,065 ms.
- SogliaConferma f4h6, profondità 6, 233993 nodi, 197,108 ms.
- R f4h6, profondità 6.
- Duello (incerto, profondità 6) P -247, S -130.
- Contributo al numeratore 0. Errore comune no.
- Dopo f1g2 nel figlio si osserva profondità completa 7, risposta b4c3.
- Dopo f4h6 nel figlio si osserva profondità completa 5, risposta e8f7.
