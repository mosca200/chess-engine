# AUTO-01 · Valutazione incrementale in C++20

## Avvio e ripristino

In una nuova sessione del binario sperimentale, dalla radice del progetto, aggiungere `--weights ricerca/runs/P03-01/C.pesi --net <file.bin>` per usare la rete esportata. Il medesimo processo UCI conserva lo stesso modello per tutta la sua vita. Per ripristinare G0 si avvia un nuovo processo con i soli pesi C.

```powershell
.\ricerca\build\motore.exe --weights ricerca/runs/P03-01/C.pesi
```

L'avvio senza entrambi gli argomenti usa i pesi base del pilota. Il banco identifica la Release originale C di riferimento dal commit `e22deec7f97f349a35d3035d3a855d3a6123278e`, con SHA-256 `d5d4ed8a905aa7880971511073658fb32201de6c7ddd5c0abc24a4b6c861231e`. L'impronta di `C.pesi` è `7d588cea368c925e809f662477608fb7e14b47f6b29cb202f02c06f2e6959a3e`.

In tutte le configurazioni, l'argomento finale facoltativo `--features` legge FEN da ingresso standard. La prima colonna restituisce la valutazione usata dalla ricerca, orientata al Bianco e comprensiva dell'eventuale correzione. Le altre otto colonne mantengono le caratteristiche di C.

## Formato e calcolo

Il file è lungo esattamente **12.554 byte**. Si apre con gli otto caratteri ASCII `ANDNET01`. Seguono solo interi a 16 bit con segno, byte meno significativo per primo. La rete si carica una sola volta dopo i pesi C e prima di creare qualunque posizione. Parametri fuori intervallo, intestazione errata, dati incompleti o eccedenti interrompono l'avvio.

| Parte | Valori | Intervallo ammesso |
|---|---:|---:|
| Pesi del primo strato, una riga di otto valori per ingresso | 782 × 8 | −768…768 |
| Bias delle otto unità | 8 | −768…768 |
| Pesi di uscita in cp | 8 | −256…256 |
| Bias di uscita in cp | 1 | −128…128 |

Gli ingressi sono binari, con indici a partire da zero.

- Da 0 a 767, indice del pezzo nell'ordine `PNBRQKpnbrqk` per 64 più l'indice della casa, con a1 = 0 e h8 = 63.
- 768 per Bianco al tratto oppure 769 per Nero al tratto.
- Da 770 a 773, diritti di arrocco in ordine `KQkq`.
- Da 774 a 781, colonna da a a h dell'en passant se esiste almeno una presa legale. Vale la stessa condizione già applicata alla chiave di ripetizione, inclusi i casi di inchiodatura.

Il calcolo è intero. Ogni unità somma le righe attive e il proprio bias, poi limita la somma all'intervallo 0…1.024. L'uscita è il prodotto scalare con i pesi finali più 1.024 volte il bias di uscita. Si divide per 1.024 arrotondando al centipedone più vicino, a parità di distanza lontano da zero. La correzione viene limitata a ±96 cp e sommata alla valutazione di C dal lato bianco. Restano l'orientamento al tratto e il limite storico di ±28.000 cp.

Con rete attiva il lettore FEN rifiuta più di 32 pezzi. Sommando anche turno, quattro diritti, un possibile en passant e bias, ogni unità prima della saturazione ha modulo al massimo 39 × 768 = 29.952. Il prodotto scalare con bias e arrotondamento rientra nei 32 bit con segno.

## Stato durante la ricerca

La [tabella incrementale](../../src/position/accumulator.hpp) contiene i contributi di ogni coppia pezzo e casa. La [scacchiera](../../src/board.cpp) sottrae il contributo precedente e somma quello nuovo a ogni sostituzione. Usa lo stesso percorso per inizializzazione, mosse ordinarie, promozioni, en passant e arrocco. `undo` ripristina le somme insieme allo stato, senza toccare la definizione delle chiavi. Le 288 combinazioni di turno, diritti ed eventuale colonna en passant sono precalcolate nel [modello](../../src/engine/network.cpp).

Con rete attiva si aggiornano anche i contributi separabili di [C](../../src/engine/evaluation.cpp), il materiale senza pedoni, la centralità dei re e le due maschere dei pedoni. La fase resta determinata dalla soglia di 1.800 cp e il bonus dei passati conserva l'unica divisione sul saldo. Le caratteristiche esportate vengono ricalcolate direttamente dalle 64 case per confronto. Le regole di fine partita, la gestione dei reclami e la ricerca restano quelle del pilota. Nessuna chiamata a Python o alla GPU per nodo.

## Controlli sintetici

- [Modulo network](../../tests/modules/network.cpp) con dati artificiali, 20.723 controlli fra posizioni e ripristini. L'oracolo ricostruisce le somme dalle case, deriva i diritti dalla FEN e cerca l'en passant nelle mosse legali. Controlla entrambe le parti al tratto, promozioni, arrocchi, prese speciali, arrotondamento, saturazione, file malformati e caricamenti ripetuti.
- Moduli preesistenti di valutazione e posizione superati nella build di prova.
- Controllo UCI con la Release C originale e il nuovo binario, sia con i soli pesi C sia con una rete nulla. Parità dei dialoghi PVS canonici a 32.768 nodi su cinque posizioni sintetiche. Con un bias artificiale di +23 cp cambiano i valori nei cinque dialoghi. Verificate anche le colonne di `--features` su quattro FEN e il rifiuto di tre combinazioni non valide degli argomenti. Questi controlli precedono la campagna.
