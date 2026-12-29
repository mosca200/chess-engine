# Confronto appaiato

Le 400 posizioni ricorrono due volte a ordine invertito. Il costo si calcola sui totali esterni dei due giri a nodi fissi. La soglia del 10% si applica ai nanosecondi interi. Costo **2,42247%**.

| Budget | Giro | Motore | N | Nodi | Totale ns | Media ms | Max ms | Prof. | Riserve | Oltre limite | Accordi tattici |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| go nodes 65536 | totale | riferimento | 800 | 52428800 | 37278042000 | 46,598 | 61,405 | 5,183 | 0 | 0 | 352/400 |
| go nodes 65536 | totale | candidato | 800 | 52428800 | 38181089900 | 47,726 | 64,886 | 5,197 | 0 | 0 | 352/400 |
| go nodes 65536 | 1 | riferimento | 400 | 26214400 | 18657993500 | 46,645 | 61,194 | 5,183 | 0 | 0 | 176/200 |
| go nodes 65536 | 1 | candidato | 400 | 26214400 | 19105881000 | 47,765 | 64,886 | 5,197 | 0 | 0 | 176/200 |
| go nodes 65536 | 2 | riferimento | 400 | 26214400 | 18620048500 | 46,550 | 61,405 | 5,183 | 0 | 0 | 176/200 |
| go nodes 65536 | 2 | candidato | 400 | 26214400 | 19075208900 | 47,688 | 62,352 | 5,197 | 0 | 0 | 176/200 |
| go movetime 50 | totale | riferimento | 800 | 52254552 | 37641272300 | 47,052 | 47,131 | 5,186 | 0 | 0 | 352/400 |
| go movetime 50 | totale | candidato | 800 | 50950666 | 37639615300 | 47,050 | 47,125 | 5,165 | 0 | 0 | 354/400 |
| go movetime 50 | 1 | riferimento | 400 | 26132569 | 18820786500 | 47,052 | 47,131 | 5,190 | 0 | 0 | 176/200 |
| go movetime 50 | 1 | candidato | 400 | 25473398 | 18819916000 | 47,050 | 47,115 | 5,165 | 0 | 0 | 177/200 |
| go movetime 50 | 2 | riferimento | 400 | 26121983 | 18820485800 | 47,051 | 47,123 | 5,183 | 0 | 0 | 176/200 |
| go movetime 50 | 2 | candidato | 400 | 25477268 | 18819699300 | 47,049 | 47,125 | 5,165 | 0 | 0 | 177/200 |

I tempi vanno da go a bestmove. Si conta come sforamento ogni tempo esterno oltre 50 ms nel blocco a tempo. La profondità è la media dei livelli completati. La riserva è una risposta senza iterazione completata su posizione non terminale.

## Confronti tattici

Accordo con la prima risposta del problema, a parità di radice e giro. Una scelta diversa può essere valida. Nessun giudice esterno.

### go nodes 65536

72 scelte diverse su 800 confronti, in 36 radici. Soluzioni perse 0, recuperate 0.

| Radice | Giro | Soluzione | Stabile | Scudo | Esito |
|---|---|---|---|---|---|

### go movetime 50

75 scelte diverse su 800 confronti, in 38 radici. Soluzioni perse 0, recuperate 2.

| Radice | Giro | Soluzione | Stabile | Scudo | Esito |
|---|---|---|---|---|---|
| 0UwNJ | 1 | c1a3 | h5f3 | c1a3 | recuperata |
| 0UwNJ | 2 | c1a3 | h5f3 | c1a3 | recuperata |
