# AUTO-13 · Motore C++20 e formato ANDWDL01

[Inferenza](../../auto13/wdl.cpp) · [Interfaccia](../../auto13/wdl.hpp) · [Compilazione](../../auto13/wdl-build.mjs) · [Test](../../auto13/wdl.test.mjs)

## Compilazione e uso

Dalla cartella `ricerca`, con Node 24, Windows x64, AVX2 e gli strumenti di [toolchain.ps1](../../toolchain.ps1). Se gli strumenti sono condivisi fra più copie, la variabile `ANDREA_TOOLS` o il primo argomento dello script indicano la directory di installazione al posto di `.tools`.

```powershell
node auto13/wdl-build.mjs
node --test --test-reporter=spec auto13/wdl.test.mjs
```

Per le regressioni il banco usa anche l’eseguibile di riferimento in `build/C.exe`. Il nuovo eseguibile è `build/wdl.exe`. La compilazione registra impronte di sorgenti, strumenti ed eseguibile in `build/wdl.json`. Usa C++20, ottimizzazione O3, collegamento statico e timestamp PE azzerato. Soltanto il modulo di inferenza usa i flag aggiuntivi `-mavx2 -ffp-contract=off`.

Per preservare i programmi storici, lo script ricrea in `build/wdl-stage` due unità a partire dalle copie verificate di [uci.cpp](../../src/uci.cpp) ed [evaluation.cpp](../../src/engine/evaluation.cpp). Verifica le impronte di entrambe e l’unicità di ogni punto di inserimento. Introduce il caricamento prima del parser delle vecchie opzioni e il ritorno immediato di WDL all’ingresso della funzione di valutazione. Non modifica i file originari. Le altre unità del motore vengono compilate direttamente dai sorgenti esistenti.

Esempio con un modello esportato, indicato tramite percorso relativo o assoluto.

```powershell
$modello = 'percorso/modello.wdl'
'4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 4' | .\build\wdl.exe --wdl $modello --predict
.\build\wdl.exe --wdl $modello
```

Il primo comando di inferenza legge una FEN completa per riga fino a fine file. Emette tre probabilità separate da spazi, vittoria, patta e sconfitta del giocatore al tratto, seguite dal punteggio intero. Questo comando misura la sola funzione statica. Il secondo avvia il protocollo UCI. La ricerca verifica i terminali prima di valutare.

La modalità `--wdl` accetta un solo modello ed eventualmente `--predict`. Le combinazioni con `--weights`, `--net`, `--features` o con gli allocatori vengono rifiutate. File non leggibile, dimensioni errate, formato inatteso, checksum errato o coefficienti invalidi fanno terminare l’eseguibile con stato 2. Il caricamento precede la sessione UCI. Il modello resta immutabile per l’intero processo. Senza `--wdl` restano disponibili le opzioni e i valori storici.

## File binario

Tutti i campi usano byte meno significativo per primo. Le matrici sono per righe, senza riempimento. Lunghezza totale 100.648 byte.

| Offset in byte | Campo | Rappresentazione |
| ---: | --- | --- |
| 0 | Formato e versione | 8 byte ASCII `ANDWDL01` |
| 8 | Dimensioni | Tre uint32, nell’ordine 782, 32, 3 |
| 20 | W1 | 782 × 32 float32 |
| 100.116 | b1 | 32 float32 |
| 100.244 | W2 | 32 × 3 float32 |
| 100.628 | b2 | 3 float32 |
| 100.640 | Controllo di integrità | uint64 FNV-1a sui 100.640 byte precedenti |

Il controllo parte da 14695981039346656037. Per ogni byte esegue XOR e moltiplica per 1099511628211 modulo 2⁶⁴. Le impronte SHA-256 dell’esperimento identificano separatamente i file. Il caricatore richiede pesi finiti con valore assoluto al massimo 10⁶, limite che preserva il margine numerico.

## Dal tratto alla valutazione

Se muove il Nero, la trasformazione scambia i colori, inverte le traverse con `sq ^ 56` e scambia i diritti di arrocco dei due colori. Il riferimento canonico ha sempre il Bianco al tratto. L’inversione simultanea di colori, tratto e traverse lascia quindi la previsione identica.

- Gli indici 0–767 rappresentano i pezzi secondo `PNBRQKpnbrqk`. La casa a1 vale 0 e h8 vale 63. L’indice è 64 volte il numero del piano più la casa.
- Gli indici 768 e 769 rappresentano il tratto canonico. È attivo 768.
- Gli indici 770–773 indicano i diritti `KQkq` presenti.
- Gli indici 774–781 rappresentano la colonna di presa en passant. [Board](../../src/board.cpp) controlla che esista una presa legale, inclusa la sicurezza del re. Una doppia spinta senza presa legale lascia gli otto ingressi spenti.

Al vettore b1 si aggiungono le righe attive di W1, in ordine di casa canonica, tratto, diritti e colonna. Si applica ReLU alle 32 somme in precisione singola. Si calcolano i tre logit della testa affine in precisione doppia e si normalizzano con softmax sottraendo il massimo. Il lato al tratto determina l’orientamento di tutta la posizione. Il contatore di mosse, la storia delle ripetizioni, la prossima mossa e il risultato non sono ingressi della rete.

Il valore atteso è `pV + pP / 2`. La funzione statica arrotonda `1000 × (pV − pS)` con `std::lround`, ossia metà lontano dallo zero. È una trasformazione monotona del valore atteso. Il punteggio fra −1.000 e +1.000 è orientato al tratto e cambia segno risalendo l’albero negamax. UCI lo espone nel campo `score cp`. La scala non è una stima del valore di un pedone. I punteggi di matto restano separati, a partire da 30.000 in valore assoluto con la correzione di distanza.

## Conoscenze conservate e regressioni

Il ramo WDL salta il calcolo delle caratteristiche di C, la correzione residuale e la relativa tabella incrementale. Resta la conoscenza scacchistica della ricerca. [PVS](../../src/engine/local.cpp) usa approfondimento iterativo, finestre di prova e riesame, quiescenza con catture e promozioni, evasione degli scacchi e gestione dei reclami di patta. [L’ordinamento](../../src/engine/order.hpp) privilegia il suggerimento della tabella, le promozioni, le catture in base ai valori convenzionali di vittima e attaccante e il movimento verso il centro. Questi criteri possono incidere sul gioco a nodi fissati. La [TT](../../src/engine/table.hpp) da 120 MiB cambia generazione a ogni ricerca. Si mantengono le regole del motore, compreso il criterio sufficiente di materiale morto di [result.cpp](../../src/position/result.cpp).

Le prove sintetiche confrontano l’inferenza con un lettore JS indipendente, verificano l’inversione, i diritti, la presa en passant anche sotto inchiodatura e la promozione. Controllano i rifiuti, il segno a profondità 1 e 2 con tre reti costanti, la priorità del matto, lo stallo, il materiale morto, la quintuplice ripetizione e le 75 mosse. Le regressioni coprono la valutazione classica, i pesi di C, il residuo AUTO-01, le scelte AUTO-03 e una ricerca PVS da 8.192 nodi contro il riferimento, esclusi i campi variabili di tempo e memoria.
