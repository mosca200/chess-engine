# R01-REV3 · Verifica delle risposte UCI e degli archivi

29 dicembre 2026 · [Mandato e base f6e45a6](https://github.com/mosca200/chess-engine/blob/f6e45a655c58bacc26643df5dcb6dc10fea769ac/ORCHESTRATORE.md) · [Implementazione 9c7aa62](https://github.com/mosca200/chess-engine/commit/9c7aa6218476a0d600242aaf12c680b95445adfe) · [Guida](../../README.md#r01-rev3--verificare-la-ripartenza-e-i-dati-riletti)

**Esito dello sviluppo.** I 61 nuovi test passano. I nove comandi di REV2 e quattro controlli supplementari sono usciti con 0. I prodotti pubblicati si ricostruiscono senza eseguibili. Il confronto con la base riguarda il banco, i suoi test e la documentazione. Motore, impostazioni, piani, archivi precedenti e mandato restano invariati.

## Prima e dopo

[Prima](prima.log) · [Dopo](dopo.log) · [Ricostruzioni e controlli supplementari](storico.log)

| Gruppo | Test superati sulla base | Test superati su REV3 |
|---|---:|---:|
| Ripartenze AlphaBeta | 2/14 | 14/14 |
| Diagnostiche in partita, orologi e mate | 3/18 | 18/18 |
| PGN generati da startpos | 0/7 | 7/7 |
| Chiavi univoche in indice e JSONL | 0/22 | 22/22 |
| Totale | **5/61** | **61/61** |

Ho eseguito il frammento del mandato su `9dd1c23330b28aea833fc83b9f55c052700845fe` e verificato che fino alla base di sviluppo cambia solo `ORCHESTRATORE.md`. Entrambe le chiamate restituivano lo stesso oggetto. Sul codice corretto la prima passa e la seconda termina con codice 1, con una visita anziché le 21 attese a d1. È l'errore previsto sul dato alterato.

Per riprodurre le regressioni ho usato due copie e gli stessi file di test. Le prime 56 prove sono state scritte ed eseguite prima delle correzioni. Ho aggiunto cinque verifiche di confine e ripetuto entrambe le suite complete anche sulla base intatta. Dei 56 test falliti sulla base, 45 non ricevevano il rifiuto atteso, 10 ricevevano un errore successivo alla perdita della chiave duplicata e uno respingeva un commento PGN legittimo. Il log iniziale conserva i nomi e i conteggi degli errori raggruppati, omettendo gli stack ripetitivi.

### 1 · Ripartenza AlphaBeta

[Verificatore](../../banco/orologi.mjs) · [Test diretti e su copie risigillate](../../banco/test/rilettura-rev3.mjs) · [Ricerca locale](../../src/engine/local.cpp) · [Tabella](../../src/engine/table.hpp)

Le condizioni seguenti valgono per la ripartenza AlphaBeta dalla posizione iniziale con TT fredda. La finestra della radice è completa. Indicando con `n` il numero di mosse legali iniziali, pari a 20, il primo livello visita la radice e i suoi `n` figli quieti. Al secondo livello si contano in tutto due radici e `n` figli a profondità positiva. Un risultato alla profondità precedente non può sostituire la visita richiesta a quella successiva.

Il primo figlio della seconda iterazione esamina tutte le 20 repliche del Nero. Ciascun altro figlio ne esamina almeno una. Le posizioni dopo due tratti sono distinte e fuori scacco. Ne seguono almeno `n + n + (n − 1) = 59` valutazioni. Le uscite risolutive dalla TT possono occupare soltanto visite di quiescenza prive di valutazione.

Ho provato singolarmente d1 da 21 a 1, quiescenza da 59 a 81, valutazioni da 59 a 0 e 58, uscite TT da 0 a 22 e 1. Tutte e sei le mutazioni sono respinte col motivo atteso sia da `verifyMate` sia da `render(dir, false)`. Passano le otto risposte storiche, compresi tre stop. Una risposta sintetica con 82 visite e una mossa legale diversa passa il controllo strutturale. Anche il processo simulato del [test di trasporto](../../banco/test/trasporto.mjs) ora usa un totale compatibile.

### 2 · Diagnostiche UCI

[Arbitro](../../banco/partite.mjs) · [Chiave di ripetizione](../../banco/ripetizioni.mjs) · [Test con risposte registrate e sessioni simulate](../../banco/test/arbitro-rev3.mjs)

La quinta semimossa del finale R01 è legale. Il verificatore respinge ora lo stallo aggiunto alla risposta e i due falsi avvisi di reclamo. L'acquisizione simulata si ferma prima del successivo `go`. La stessa protezione sui terminali vale nella ricerca a tempo e nella risposta allo stop storico, prima di chiedere il recupero.

In partita l'arbitro ha già deciso se fermarsi prima del turno. Se è presente un avviso, deve essere unico e indicare la mossa effettiva. Si consulta la FEN successiva fornita dal generatore legale. Sono necessari due precedenti con la stessa chiave oppure 100 semimosse. Solo la mossa giocata aggiorna lo storico. Il reclamo alla 16ª passa in A e fallisce in B. Alla 17ª in B passa `with b1c3`, falliscono `with e2e4`, `now` e il doppio avviso. Passano anche l'assenza di avviso, la distinzione tra 99 e 100 semimosse e l'analisi di una posizione già reclamabile.

### 3 · PGN

Prima del caricamento si controllano nome, unicità e valore degli otto tag del formato interno. Prima di rigiocare le mosse si confronta anche la posizione di partenza letta con la posizione iniziale standard. Restano i controlli sulla sequenza, il primo arresto legittimo, la causa, il risultato e la FEN finale.

I sei PGN alterati sono respinti, inclusi lo stato iniziale a 100 semimosse, i duplicati con spazi, tabulazioni o righe vuote e i tag simulati nei commenti. Il commento con un finto tag in un PGN valido viene accettato. I quattro PGN storici coincidono byte per byte e terminano per matto dopo 125, 125, 99 e 99 semimosse.

### 4 · JSON e JSONL

[Lettore condiviso](../../banco/json.mjs) · [Grezzi](../../banco/grezzi.mjs) · [Piano e campione](../../banco/piano.mjs)

Il lettore confronta il numero di membri dichiarati fuori dalle stringhe con quello dopo la decodifica e la serializzazione. Un nome duplicato riduce il conteggio anche con escape o valori identici. Il controllo si applica al singolo record prima di consegnarlo al verificatore. La decompressione dei grezzi resta a flusso.

Dodici casi sull'indice coprono `greetings`, `mate` e `old`. Otto casi JSONL coprono `recovery.lines` su entrambi i record, in entrambi gli ordini e con nomi letterali o in escape. Per ogni modifica ai record ho ricompresso la copia, aggiornato lunghezza e SHA-256 e risigillato l'indice. I derivati originali restano immutati. Tutti i rifiuti riguardano chiavi duplicate. Altri due test coprono oggetti dentro un array e il campione JSONL. Sono validi i nomi in oggetti diversi, le stringhe con due punti, virgolette e barre, e la copia ricompressa senza alterazioni.

## Riproduzione

Windows x64 10.0.26300, Node 24.19.0 e chess.js 1.4.0. Ho copiato la dipendenza locale in cloni temporanei. In un clone nuovo la si può ripristinare dal lockfile con `npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund`. Il codice del banco è il commit `9c7aa6218476a0d600242aaf12c680b95445adfe`. Il clone di verifica non conteneva file .exe né le cartelle di build o strumenti. I controlli iniziale e finale di pulizia sono nei log.

Per osservare gli insuccessi iniziali usa un clone temporaneo di `f6e45a655c58bacc26643df5dcb6dc10fea769ac` con la stessa dipendenza. Copia soltanto i due nuovi test di REV3 nelle rispettive posizioni. Esegui i primi due comandi Node riportati sotto separatamente. Il codice atteso è 1 per entrambi. Le impronte SHA-256 coincidono nelle due copie.

- [rilettura-rev3.mjs](../../banco/test/rilettura-rev3.mjs) `d2c105b1f3b95eec1f6425e986069263a7d22f06fb148ff9aa53b5f80718aceb`
- [arbitro-rev3.mjs](../../banco/test/arbitro-rev3.mjs) `9a9558ed4bffe88c3a8bc4a89dab5075fdc9d340d09cfdeec100d37c4fda96cb`

Dalla radice della consegna esegui le due suite, i nove comandi di REV2 e i quattro controlli aggiuntivi. La funzione interrompe la sequenza a ogni uscita diversa da zero.

```powershell
function Invoke-Rev3Node {
    & node.exe @args
    if ($LASTEXITCODE) { throw "Errore Node $args" }
}
Invoke-Rev3Node --test --test-reporter=spec ricerca/banco/test/rilettura-rev3.mjs
Invoke-Rev3Node --test --test-reporter=spec ricerca/banco/test/arbitro-rev3.mjs
Invoke-Rev3Node --test --test-reporter=spec ricerca/banco/test/partite.mjs
Invoke-Rev3Node --test --test-reporter=spec ricerca/banco/test/annunci.mjs
Invoke-Rev3Node ricerca/banco/test/negativi.mjs
Invoke-Rev3Node ricerca/banco/prova.mjs verifica 20261229T142904084Z-R01-REV2/confronto
Invoke-Rev3Node ricerca/banco/test/indici.mjs 20261229T142904084Z-R01-REV2/confronto
Invoke-Rev3Node ricerca/banco/prova.mjs verifica 20261229T140529307Z-R01-REV1/confronto
Invoke-Rev3Node ricerca/banco/prova.mjs verifica 20261224T104958708Z-R01/parita
Invoke-Rev3Node ricerca/banco/prova.mjs verifica 20261224T104958708Z-R01/finale
Invoke-Rev3Node ricerca/banco/test/continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
Invoke-Rev3Node ricerca/banco/test/trasporto.mjs
Invoke-Rev3Node ricerca/banco/test/grezzi.mjs
Invoke-Rev3Node ricerca/banco/test/statistiche.mjs
Invoke-Rev3Node ricerca/banco/test/profilo.mjs
```

## Esito e limiti

Per ciascuno dei confronti REV2 e REV1 ho ricostruito 1 coppia ordinaria, 16 confronti di confine e 2 prove mate. La continuità fra `parita` e `finale` riguarda 2.240 confronti, 28 tracce e 290 confini per raccolta. I 640 profili e i 5.120 tempi di R01 provengono dai grezzi storici. Nessuna nuova acquisizione, compilazione, campagna cronometrata o prova di forza. I processi nel test di trasporto sono simulatori Node.

I controlli strutturali non certificano la correttezza di ogni punteggio. Il lettore PGN verifica il formato interno del banco. Resta il [limite documentato dei cataloghi storici](../../README.md#r01-rev2--verificare-annunci-risposte-e-partite) sui binari sconosciuti. Nessun controllo richiesto rimane aperto. Consegna pronta per il riesame.
