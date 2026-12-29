# Giudizio sulle scelte a 65.536 nodi

Su 400 posizioni cambiano 24 scelte. Saldo +1, pari a **+0,25 per 100**. Assegnando ogni incerto al caso peggiore si ottengono +1 scelte nette (+0,25 per 100). Segnale **non promettente**.

Con correttezza e parità confermate, la soglia è almeno una scelta netta per 100 e saldo peggiore strettamente positivo. È una valutazione di sviluppo sulle mosse, senza conclusioni sulla forza in partita.

| Gruppo | N | Uguali | Cambi | Favorevoli | Sfavorevoli | Neutri | Incerti | Saldo | Peggiore |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Totale | 400 | 376 | 24 | 2 | 1 | 21 | 0 | 1 | 1 |
| Ordinarie | 200 | 180 | 20 | 1 | 1 | 18 | 0 | 0 | 0 |
| Tattiche | 200 | 196 | 4 | 1 | 0 | 3 | 0 | 1 | 1 |
| Sola prova stretta | 7 | 0 | 7 | 1 | 1 | 5 | 0 | 0 | 0 |
| Figlio completo | 17 | 0 | 17 | 1 | 0 | 16 | 0 | 1 | 1 |

Le ultime due righe ripartiscono solo i cambi. A è la mossa pubblicata, B quella scelta con i limiti. Concordanze con la prima risposta tattica su 200 problemi, A 176, B 177, comuni 176, perse 0, recuperate 1.

## Stato al termine della ricerca

| Stato | Posizioni |
|---|---:|
| Nessuna scelta completa | 0 |
| Ultimo livello completo | 0 |
| Limite superiore di A mancante | 136 |
| Limite inferiore di una rivale mancante | 240 |
| Nessuna superiorità stretta | 0 |
| Cambio | 24 |

## Confronti AlphaBeta

La prova locale su d+1 confronta due mosse e non certifica la migliore in assoluto. Per il giudizio si riparte dalla storia dopo ciascuna mossa, con 1.048.576 nodi per figlio. Valori dalla radice alla profondità comune D, mossa forzata inclusa. Per le stime occorre D > d+1. Terminali e reclami seguono P02-02. M+ e M− indicano matto dato o subito. Matti dello stesso segno sono equivalenti. Tra valori in centipedoni occorrono almeno 50 cp di scarto assoluto. Le stime insufficienti restano visibili e non contribuiscono al saldo.

Confronti certi 0, stime ammesse 24, incerti 0.

**Guadagni** con cambio di esito di matto, nessuno. Scarti maggiori in cp, 0UwJ6 (+678), O-Alekhine_Defense-6 (+115).

**Danni** con cambio di esito di matto, nessuno. Scarti maggiori in cp, O-Kings_Gambit_Accepted-4 (-67).

| ID | Gruppo | d | A | U(A) | B | L(B) | Prova di B | D | Valore A | Valore B | Esito |
|---|---|---:|---|---:|---|---:|---|---:|---:|---:|---|
| O-Philidor_Defense-1 | ordinaria | 4 | f3d2 | 3 | e4f5 | 4 | Sola prova stretta | 6 | 1 | 5 | neutro |
| O-Grunfeld_Defense-1 | ordinaria | 3 | a1c1 | 33 | h1g1 | 38 | Figlio completo | 6 | 29 | 38 | neutro |
| O-French_Defense-2 | ordinaria | 4 | d7b6 | -4 | b7b6 | 0 | Figlio completo | 8 | -14 | -11 | neutro |
| O-Bird_Opening-2 | ordinaria | 5 | e7e6 | 450 | b6c5 | 451 | Sola prova stretta | 8 | 463 | 438 | neutro |
| O-Four_Knights_Game-3 | ordinaria | 3 | c4b5 | -18 | c3d5 | -13 | Figlio completo | 6 | -18 | -12 | neutro |
| O-Kings_Gambit_Accepted-4 | ordinaria | 4 | h7h5 | 72 | f7f6 | 82 | Sola prova stretta | 7 | 72 | 5 | sfavorevole |
| O-Alekhine_Defense-4 | ordinaria | 4 | f8e7 | -5 | f8b4 | -4 | Figlio completo | 7 | -5 | -6 | neutro |
| O-Queens_Gambit_Accepted-4 | ordinaria | 4 | a8e8 | 115 | h7h5 | 119 | Figlio completo | 7 | 118 | 123 | neutro |
| O-English_Opening-4 | ordinaria | 4 | e6e5 | -63 | b7b6 | -57 | Figlio completo | 8 | -69 | -72 | neutro |
| O-Italian_Game-5 | ordinaria | 4 | c3c4 | -451 | h2h3 | -442 | Figlio completo | 7 | -451 | -442 | neutro |
| O-Alekhine_Defense-6 | ordinaria | 4 | h8h6 | -587 | e8f7 | -475 | Sola prova stretta | 7 | -581 | -466 | favorevole |
| O-Queens_Gambit_Accepted-6 | ordinaria | 4 | a8c8 | -194 | h6f5 | -191 | Sola prova stretta | 7 | -183 | -193 | neutro |
| O-Alekhine_Defense-7 | ordinaria | 3 | a1c1 | 339 | f1e2 | 344 | Figlio completo | 7 | 352 | 345 | neutro |
| O-Queens_Gambit_Declined-7 | ordinaria | 4 | f3d2 | 130 | d4g7 | 146 | Figlio completo | 8 | 135 | 117 | neutro |
| O-Ruy_Lopez-8 | ordinaria | 4 | e7f6 | -107 | h8h6 | -106 | Sola prova stretta | 7 | -107 | -79 | neutro |
| O-Scotch_Game-8 | ordinaria | 4 | f4h4 | -25 | f4f5 | -21 | Figlio completo | 8 | -14 | -27 | neutro |
| O-Bird_Opening-8 | ordinaria | 4 | c6f3 | 27 | c6d5 | 31 | Figlio completo | 7 | 37 | 31 | neutro |
| O-Ruy_Lopez-9 | ordinaria | 4 | f6e6 | 92 | g4f3 | 93 | Figlio completo | 7 | 85 | 85 | neutro |
| O-Scotch_Game-9 | ordinaria | 4 | c5d4 | 217 | e5f3 | 241 | Figlio completo | 8 | 196 | 241 | neutro |
| O-Four_Knights_Game-9 | ordinaria | 3 | f6d7 | -20 | c6e7 | -16 | Figlio completo | 6 | -25 | -22 | neutro |
| 0UwJ6 | tattica | 4 | g8g6 | -570 | g5g2 | -102 | Figlio completo | 7 | -544 | 134 | favorevole |
| 0iiJa | tattica | 7 | g7g6 | -4 | h6h5 | -3 | Sola prova stretta | 11 | -124 | -151 | neutro |
| 0WLJx | tattica | 4 | a2a4 | -214 | e5d7 | -197 | Figlio completo | 7 | -214 | -201 | neutro |
| 0dmeh | tattica | 5 | c2d1 | -69 | f2d2 | -66 | Figlio completo | 8 | -80 | -81 | neutro |
