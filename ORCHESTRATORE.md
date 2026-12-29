# Riesame di R01 · Motore e banco di prova

**Incarico attivo `R01-REV1` · Correggere quattro problemi riprodotti nel protocollo UCI e nel banco.**

Codex in Visual Studio cura sviluppo, test e pubblicazione. Il revisore mantiene questo file. Lavora in italiano su [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Consegna le quattro correzioni e fermati per il riesame.

## Esito della review su [469a167](https://github.com/mosca200/chess-engine/commit/469a1678607b6835d2d6080edd58ba1af3806561)

Ho ricostruito le raccolte `parita` e `finale` dai dati pubblicati. Coincidono le risposte deterministiche su 2.240 coppie, 28 coppie con traccia e 290 confronti di confine per raccolta. Ho verificato la continuità fra le due raccolte. Su una compilazione temporanea MSVC x64 dei sorgenti invariati passano anche `modulo_protocol` e [il test UCI](ricerca/tests/uci.mjs) con 92 comandi `go` e 92 risposte `bestmove`. Le controprove sotto coprono casi che questi controlli lasciano aperti.

Conservo i risultati del [rapporto R01](ricerca/runs/20261224T104958708Z-R01/RAPPORTO.md). Prima dell’esperimento sulla scelta della prima verifica serve poter usare R01 come riferimento e distinguere una conclusione legittima da una ricerca incompleta. Il [mandato R01](https://github.com/mosca200/chess-engine/blob/faa22eb3b97a89ac903e0595096f327a016baee8/ORCHESTRATORE.md) resta nello storico.

## Avvio

Esegui `git status -sb`, `git fetch origin` e `git show origin/main:ORCHESTRATORE.md`. Se l’incarico attivo è cambiato, segnala il cambio e fermati. Aggiorna la copia preservando il lavoro locale. Leggi [stato](ricerca/STATO.md) e [guida](ricerca/README.md). Se `R01-REV1` è già consegnato, restituisci commit e verifiche. Se è in corso, riprendi dal primo controllo aperto.

Prima di correggere il parser conserva un eseguibile separato di `469a167` con configurazione e hash. Per ogni rilievo aggiungi un test che riproduca il problema, registra l’esito iniziale e ripetilo dopo la correzione. Usa copie in memoria o cartelle temporanee per i dati alterati.

## 1 · Alta priorità · Orologio del lato al tratto assente

In [`readGo`](ricerca/src/uci/parser.cpp#L38-L78) il tempo dell’avversario viene ignorato. Se manca il tempo del giocatore al tratto, anche incremento e mosse al controllo lasciano la scadenza al massimo. Senza altri limiti la [sessione](ricerca/src/uci/session.cpp#L61-L81) avvia comunque la ricerca. Ho dovuto inviare `stop` con un timer esterno da 250 ms in tutti e cinque i casi. Esegui ogni `go` separatamente.

| Posizione | Comandi da rifiutare | Controllo valido |
|---|---|---|
| `position startpos` | `go btime 1200`, `go winc 30`, `go movestogo 30` | `go wtime 1200` |
| `position startpos moves e2e4` | `go wtime 1200`, `go binc 30` | `go btime 1200` |

- Se un comando contiene campi di orologio senza il tempo del lato al tratto, accettalo solo se specifica anche `depth`, `nodes`, `movetime` o `infinite`. Negli altri casi con orologio incompleto emetti una diagnostica chiara e un solo `bestmove 0000` senza avviare la ricerca.
- Verifica il parser e il processo UCI con timeout esterno. Dopo ogni rifiuto invia `isready`, attendi `readyok` e verifica una risposta legale a `go depth 2` sulla stessa posizione, con opzioni invariate. Preserva il tempo residuo zero come valore valido, `go btime 1200 nodes 1` col Bianco, `go infinite` con `stop` e il comportamento di `go` senza parametri.

## 2 · Alta priorità · Posizioni terminali nel confronto

In [`factory().verify`](ricerca/banco/confronto.mjs#L38-L52) il banco pretende il consumo esatto di `go nodes N` anche quando la [radice è già terminale](ricerca/src/search.cpp#L18-L27). A profondità fissa basta invece una riga `info string terminal` per saltare il controllo della profondità. Ho riprodotto entrambi gli errori nella fase `edges` usando la stessa risposta nei due lati del comparatore in memoria.

| Prova | Risultato da accettare |
|---|---|
| `7k/6Q1/6K1/8/8/8/8/8 b - - 0 1` | Matto, `bestmove 0000` |
| `7k/5Q2/6K1/8/8/8/8/8 b - - 0 1` | Stallo, `bestmove 0000` |
| `7k/8/5KQ1/8/8/8/8/8 w - - 150 76` | Patta automatica per 75 mosse, riserva legale |

Per ciascuna FEN prova `go nodes 0`, `go nodes 1`, `go nodes 4096` e `go depth 2`. Verifica zero livelli completati, causa corretta e una sola visita, salvo zero visite a budget nullo. Oggi a 4.096 il banco segnala `Budget di visite inatteso` per tutte e tre.

Come prova negativa prendi la risposta reale a `position startpos` e `go nodes 1`, anteponi `info string terminal stalemate` a entrambe le copie e verificale come `go depth 2`. Oggi passano a profondità zero. Devono fallire. Determina l’esito atteso indipendentemente dalle risposte, usando posizione, storia e regole documentate. Distingui le patte reclamabili da quelle automatiche. Conserva i controlli stretti su profondità e visite per le prove ordinarie.

## 3 · Annunci UCI con R01 come riferimento

[`checkGreeting`](ricerca/banco/resoconto.mjs#L14-L23) toglie `ProfileSearch` solo da `new`. Dall’[indice finale](ricerca/runs/20261224T104958708Z-R01/finale/grezzi/indice.json) prendi `greetings.identity.new` e usalo sia come `old` sia come `new` in un test della funzione. Due annunci identici falliscono con `Identificazione e opzioni storiche`.

Accetta due annunci moderni identici e conserva il confronto storico che ammette l’aggiunta di `ProfileSearch`. Verifica che opzioni duplicate, rimosse o con valori predefiniti alterati continuino a causare un errore. Controlla sia l’acquisizione sia la rilettura.

## 4 · Risposta a `go mate 1` per ciascun eseguibile

In [`examiner`](ricerca/banco/resoconto.mjs#L42-L50) il ruolo `old` impone sempre lo stop esterno. Ho passato a `check('mate', { engine: 'old' }, raw)` il secondo record `raw` dei [dati finali](ricerca/runs/20261224T104958708Z-R01/finale/grezzi/mate.jsonl.gz). R01 rifiuta subito il comando e riparte a d2. Il banco risponde `Comportamento storico inatteso`.

Rendi esplicita nel piano l’attesa per ciascun eseguibile. Per i piani già pubblicati mantieni le attese originali. Copri le tre coppie `timeout/timeout`, `timeout/refused` e `refused/refused`. Una risposta diversa da quella prevista deve fallire. Mantieni i controlli di [diagnostica, stop e ripartenza](ricerca/banco/orologi.mjs#L115-L135).

## Verifica e consegna

1. Mantieni invariati algoritmi, pesi, modalità predefinita, TT e opzioni. Lascia intatti il piano R01, gli archivi, i risultati già pubblicati e questo file. Rinvia nuovi esperimenti e addestramento.
2. Segui il [README](README.md) per dipendenze, build Release e suite completa. Esegui anche i test del banco interessati. Con un nuovo piano minimo confronta il binario R01 conservato con quello corretto, distinti per file e contenuto. Includi una posizione ordinaria, le tre terminali e il rifiuto di `go mate 1` da entrambi. Congela, acquisisci, genera il rapporto e rileggilo senza eseguibili. Verifica che i casi ordinari coincidano.
3. Dalla radice verifica che entrambe le raccolte storiche si ricostruiscano byte per byte. Controlla l’esito di ciascun comando.

```powershell
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/parita
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/finale
node .\ricerca\banco\test\continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
```

Aggiorna `ricerca/STATO.md` e la guida con i comportamenti verificati. In `ricerca/runs/<id>/` conserva comandi, hash, risultati prima e dopo e log essenziali. Pubblica solo i file pertinenti con commit `R01-REV1` su `origin/main`, senza forzare. Verifica l’hash remoto e restituisci il link ai commit, l’esito dei quattro punti e gli eventuali controlli aperti. **Fermati per la review.**
