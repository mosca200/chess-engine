# IA-01 · Estrazione delle decisioni

`ricerca/ia01/estrai.mjs` legge con `git show` binario il manifesto di P03-01 al commit `591137377cafbe327f837578e6be278737a27a27` e dodici nomi prefissati, da `uci/0001.jsonl.gz` a `uci/0441.jsonl.gz` a passi di 40. Prima di decomprimere controlla SHA-256 del manifesto e dei dodici archivi. `fonti()` si arresta a questo controllo.

`estrai()` richiede 40 righe per archivio, ID consecutivi da 1 a 480 nella fase 1, S per entrambi i colori e 55.160 turni fuori libro. Controlla l’impronta del piano, dei pesi di base e della Release S indicata nel mandato (`5fc9244b7bf9d40b176607ae7f0535885868d572`, eseguibile `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e`). Ricostruisce da startpos con chess.js 1.4.0 anche il libro, il diritto al reclamo e le ripetizioni. Verifica posizioni, colore, opzioni PVS, `go nodes 262144`, semimossa assoluta a partire da 1, legalità di ogni favorita, corrispondenza tra ultimo livello, bestmove e mossa giocata, FEN ed esito terminali. Come nel pilota accetta un arresto anticipato solo al livello 128.

La prima profondità completa con almeno 32.768 nodi cumulati determina A. Un solo motivo di astensione per turno, con questa precedenza.

1. Nessun livello alla soglia.
2. Meno di 16.384 nodi residui su 262.144.
3. Mossa legale unica.
4. Punteggio di matto al prefisso, di qualsiasi segno.

A resta registrata se il prefisso esiste. `ingresso()` produce una copia delle sole mosse **precedenti** a partire da startpos, A e il budget di 16.384 nodi. Nei casi di astensione non produce una richiesta. Le verifiche di coerenza dei registri completi restano interne all’estrattore.

Per l’analisi successiva `simula()` rilegge l’ultimo livello completo entro 262.144 meno il costo osservato, inclusi i nodi del prefisso nel residuo. Registra se cambia la mossa e la differenza di profondità. Il costo di un’astensione è zero. Un eventuale ripiego senza livelli resta invariato e senza valutazione.

Da radice, `node --test ricerca/ia01/estrai.test.mjs` prova i confini, le ripetizioni, la separazione dei dati e il rifiuto di registri incoerenti usando soli casi artificiali.
