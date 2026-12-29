# Costo e scelte di sviluppo

Le 400 posizioni di P02-02 ricorrono due volte per budget con ordine invertito. R indica il riferimento, C il candidato. Il costo sulle somme esterne da go a bestmove a 65.536 nodi è **11,5028%**. Il limite inclusivo del 10% è superato.

| Giro a nodi fissi | Coppie | R (ns) | C (ns) | Costo % |
|---|---:|---:|---:|---:|
| 1 | 400 | 18670889300 | 20830358600 | 11,5660 |
| 2 | 400 | 18639218100 | 20771462300 | 11,4396 |
| Totale | 800 | 37310107400 | 41601820900 | 11,5028 |

La profondità è l’ultima completata, zero per la mossa di riserva. Tutte le osservazioni restano nei denominatori. Uno sforamento indica più di 50.000.000 ns esterni nel blocco a tempo.

| Budget | Binario | Ricerche | Nodi totali | Tempo medio ms | Max ms | Profondità media | Sforamenti | Riserve |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| go nodes 65536 | riferimento | 800 | 52428800 | 46,638 | 61,943 | 5,183 | — | 0 |
| go nodes 65536 | candidato | 800 | 52428800 | 52,002 | 71,435 | 5,195 | — | 0 |
| go movetime 50 | riferimento | 800 | 52126800 | 47,051 | 47,286 | 5,184 | 0 | 0 |
| go movetime 50 | candidato | 800 | 47063163 | 47,052 | 47,120 | 5,112 | 0 | 0 |
| 50 ms, solo tattiche | riferimento | 400 | 27130625 | 47,048 | 47,125 | 5,872 | 0 | 0 |
| 50 ms, solo tattiche | candidato | 400 | 24781797 | 47,048 | 47,120 | 5,825 | 0 | 0 |

## Prima risposta Lichess a 50 ms

Ogni giro comprende 200 tattiche. Una perdita indica accordo del solo riferimento, un recupero accordo del solo candidato. Le altre 200 posizioni per giro contribuiscono alle misure di costo e profondità. Il campione è di sviluppo.

| Giro | Tattiche | Accordi R | Accordi C | Entrambi | Perse | Recuperate |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 200 | 176 | 177 | 176 | 0 | 1 |
| 2 | 200 | 176 | 177 | 176 | 0 | 1 |
| Totale | 400 | 352 | 354 | 352 | 0 | 2 |

| Stesso esito in entrambi i giri | Tattiche su 200 |
|---|---:|
| Perse | 0 |
| Recuperate | 1 |

| ID | Giro | Esito | Lichess | R | C |
|---|---:|---|---|---|---|
| 0Swc1 | 1 | Recuperata | h5h4 | e5f6 | h5h4 |
| 0Swc1 | 2 | Recuperata | h5h4 | e5f6 | h5h4 |
