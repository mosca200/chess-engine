# Confronto diagnostico PVS

Le 400 radici di P02-02 ricorrono due volte per budget con ordine invertito. Il costo è calcolato sul totale esterno dei due giri a visite fisse. Risultato **0,116%**.

| Budget | Binario | N | Nodi totali | Min | Max | Tempo totale (ms) | Media (ms) | Max (ms) | Profondità media | Oltre | Riserve |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| go nodes 65536 | riferimento | 800 | 52428800 | 65536 | 65536 | 38523,210 | 48,154 | 79,912 | 5,200 | 0 | 0 |
| go nodes 65536 | candidato | 800 | 52428800 | 65536 | 65536 | 38568,063 | 48,210 | 81,734 | 5,183 | 0 | 0 |
| go movetime 50 | riferimento | 800 | 49810912 | 26483 | 96910 | 37673,095 | 47,091 | 51,574 | 5,149 | 1 | 0 |
| go movetime 50 | candidato | 800 | 49874360 | 35864 | 97280 | 37668,729 | 47,086 | 47,396 | 5,147 | 0 | 0 |
| go movetime 200 | riferimento | 800 | 215296161 | 174715 | 406648 | 157672,226 | 197,090 | 197,157 | 6,296 | 0 | 0 |
| go movetime 200 | candidato | 800 | 215376682 | 153541 | 407375 | 157671,335 | 197,089 | 197,148 | 6,295 | 0 | 0 |

Oltre conta le durate da go a bestmove superiori al movetime. La profondità è l’ultima completa, zero in caso di riserva. Tutte le ricerche misurate restano nei denominatori.

| Giro a nodi fissi | Coppie | Riferimento (ns) | Candidato (ns) | Costo % |
|---|---:|---:|---:|---:|
| 1 | 400 | 19261122700 | 19260465500 | -0,003 |
| 2 | 400 | 19262087700 | 19307597100 | 0,236 |
| Totale | 800 | 38523210400 | 38568062600 | 0,116 |

## Mosse effettive e accordo con la prima risposta Lichess

| Budget | Cambi su 800 | Radici con cambi su 400 | Mediogiochi su 400 | Tattiche su 400 | Accordi R su 400 | Accordi C su 400 | Entrambi | Solo R | Solo C |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| go nodes 65536 | 68 | 34 | 56 | 12 | 354 | 352 | 350 | 4 | 2 |
| go movetime 50 | 79 | 41 | 67 | 12 | 354 | 352 | 350 | 4 | 2 |
| go movetime 200 | 68 | 34 | 52 | 16 | 356 | 358 | 352 | 4 | 6 |

## Undici radici con errori comuni a 50 ms in P02-02

R indica il riferimento, C il candidato. Ogni cella mostra le mosse R / C nel primo e nel secondo giro, separati da una virgola. Identiche repliche sono indicate con ×2. Il giudice storico e la prima risposta tattica sono riportati solo per confronto.

| ID | Comune storica | Giudice storico | Lichess | 65.536 nodi | 50 ms | 200 ms |
|---|---|---|---|---|---|---|
| O-Four_Knights_Game-4 | e4e2 | d6b4 | — | e4e2 / d6b4 ×2 | e4e2 / d6b4 ×2 | c6b4 / d6b4 ×2 |
| O-Petrovs_Defense-5 | b3b4 | e2c3 | — | b3b4 / a1c1 ×2 | b3b4 / a1c1 ×2 | a1c1 / e2c3 ×2 |
| O-Caro-Kann_Defense-5 | f1g2 | f4h6 | — | f1g2 / f1g2 ×2 | f1g2 / f1g2 ×2 | f1g2 / f1g2 ×2 |
| O-Alekhine_Defense-5 | d3c5 | c3e4 | — | d3c5 / d3c5 ×2 | d3c5 / d3c5 ×2 | c3e4 / c3e4 ×2 |
| O-Kings_Gambit_Accepted-7 | d4d5 | e3f5 | — | d4d5 / e3f5 ×2 | e3f5 / e3f5, d4d5 / e3f5 | d4d5 / e3f5 ×2 |
| O-Alekhine_Defense-7 | g2g4 | c4d5 | — | g2g4 / a1c1 ×2 | g2g4 / a1c1 ×2 | c4d5 / f1e2 ×2 |
| 0Swc1 | e5f6 | h5h4 | h5h4 | e5f6 / e5f6 ×2 | e5f6 / e5f6 ×2 | h5h4 / h5h4 ×2 |
| 0Vkwc | g5e6 | a1e1 | a1e1 | g5e6 / g5e6 ×2 | g5e6 / g5e6 ×2 | g5e6 / g5e6 ×2 |
| 0PU3m | a7a5 | g4h4 | g4h4 | a7a5 / g4h4 ×2 | a7a5 / g4h4 ×2 | g4h4 / g4h4 ×2 |
| 0UwJ6 | g8g6 | g5g2 | g5g2 | g8g6 / g8g6 ×2 | g8g6 / g8g6 ×2 | g5g2 / g5g2 ×2 |
| 0S8mw | a8b8 | b7b5 | b7b5 | a8b8 / a8b8 ×2 | a8b8 / a8b8 ×2 | b7b5 / b7b5 ×2 |
