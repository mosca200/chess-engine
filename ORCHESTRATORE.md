# R01-REV3 · Coerenza delle risposte UCI e dei dati riletti

**Incarico attivo `R01-REV3` · Sviluppo.** Se l’utente ti ha chiesto di eseguire questo incarico, sei tu lo sviluppatore, anche se nella tua chat hai svolto il riesame precedente. Esegui direttamente i [quattro interventi](#incarico-operativo-r01-rev3), scrivi i test, correggi il banco, verifica i risultati e pubblica la consegna su `origin/main`. Il motore resta congelato.

## Ruoli e passaggio di consegne

- **Chat di sviluppo.** Porta a termine il lavoro in questa chat. Il commit [484c386](https://github.com/mosca200/chess-engine/commit/484c386fb70fb1bbc059dc022057d194c081d217) contiene solo il mandato. Le correzioni REV3 sono da implementare. Non inoltrare l’incarico a un’altra chat, non modificare `ORCHESTRATORE.md` e non assegnare il lavoro successivo.
- **Chat di orchestrazione.** Mantiene questo file, verifica indipendentemente il codice e i risultati pubblicati dallo sviluppatore, decide se accettarli e pubblica l’incarico successivo. L’utente trasferisce fra le due chat soltanto il messaggio di passaggio.

## Decisione su R01-REV2

L’orchestratore conferma la necessità di REV3. Su copie della consegna sono stati riprodotti falsi positivi in tutti e quattro i punti. Il riesame di REV2 riportato di seguito è già concluso e serve come riferimento per lo sviluppo.

### Verbale del riesame precedente

**29 dicembre 2026 · Chiedo una revisione prima di accettare il banco.** Confermo la correzione della triplice e gli esiti pubblicati. Il blocco riguarda la validazione delle prossime prove. Una ripartenza AlphaBeta impossibile e una falsa dichiarazione di stallo in una partita superano i controlli con risultati invariati. Sono due errori riproducibili anche in memoria, indipendenti dai sigilli. Gli originali esaminati non presentano queste anomalie.

[Mandato REV2](https://github.com/mosca200/chess-engine/blob/645772955e8d81c59cba8141710cc69811117c6b/ORCHESTRATORE.md) · [Mandato del riesame](https://github.com/mosca200/chess-engine/blob/72c745d4a5f9ee930acff342de983adce2c33d85/ORCHESTRATORE.md) · [Diff esaminato](https://github.com/mosca200/chess-engine/compare/7a8b6e9a8ec29cc8fa2b461800e1abd5d4c87c16...9dd1c23330b28aea833fc83b9f55c052700845fe) · [Rapporto REV2 e comandi](ricerca/runs/20261229T142904084Z-R01-REV2/RAPPORTO.md) · [Obiettivi](PROMPT_ALGORITMO.md)

### Verifiche riprodotte

Ho verificato `origin/main` a `72c745d`. Dopo la consegna `9dd1c23` è cambiato solo questo file. Ho usato copie isolate, Node 24.19.0 e chess.js 1.4.0. I nove comandi Node della sezione Riproduzione del rapporto sono usciti tutti con 0 su un clone senza eseguibili. Sulla base `7a8b6e9` con i tre file di test di REV2, i tre comandi previsti per gli insuccessi iniziali sono usciti con 1. Falliscono 6 test su 13 delle partite e i 4 sugli annunci filtrati per REV1. Passano erroneamente 78 alterazioni su 148.

Per A e B ho usato anche sessioni simulate indipendenti, controllando la storia inviata, il ruolo chiamato e l'assenza di ulteriori `go`. I numeri includono le otto semimosse dell'apertura. Ogni cella indica esito, ultima semimossa e numero di ricerche.

| Caso | Limite | Bianco old, Nero new | Bianco new, Nero old |
|---|---:|---|---|
| A, presa inchiodata | 16 | Triplice a 16, 8 go | Triplice a 16, 8 go |
| A, presa inchiodata | 20 | Triplice a 16, 8 go | Triplice a 16, 8 go |
| B, presa legale | 16 | Incompleta a 16, 8 go | Incompleta a 16, 8 go |
| B, presa legale | 20 | Triplice a 17, 9 go | Triplice a 17, 9 go |

- **Arbitro.** 13/13 test. Triplice dalla posizione iniziale alla semimossa 8, alla 12 nel caso delle torri del test. L'analisi UCI continua fino alla quintupla, a 24 in A e 25 in B. Respinti arresti anticipati o tardivi, esiti e cause errati dei test. I quattro PGN di R01 coincidono byte per byte e terminano 1-0 per matto a 125, 125, 99 e 99 semimosse.
- **Cataloghi.** 14/14 test. Il piano v3 vincola entrambi i ruoli. Respinte 372 alterazioni nei tre abbinamenti e le 12 copie risigillate del test. Su REV2 ho verificato anche 144 rimozioni, righe duplicate o cambi di default con indice risigillato. In una simulazione di `mate`, quattro comandi con annunci validi e zero togliendo `ProfileSearch` da un ruolo o da entrambi. In v1/v2 i quattro hash noti identificano i cataloghi. Con hash sconosciuti la rimozione uniforme può sembrare un catalogo storico, come confermato su una copia v2. Mancano gli annunci storici di `mate`.
- **Risposte.** Respinte 148/148 alterazioni del test, comprese la diagnostica sbagliata, lo stallo nella ripartenza e `questions 900`. Sulle 24 coppie terminali REV1 e REV2 respinte 216 mutazioni singole dei nove contatori, di cui 54 a zero visite. Valide tutte le otto sequenze `mate` delle quattro raccolte, tre stop e cinque rifiuti.
- **Provenienza.** Verificati i 20 file del [manifesto](ricerca/runs/20261229T142904084Z-R01-REV2/confronto/manifesto.json), SHA-256 `263c12ff1bafb0ff535af1c53d439bb79d56bc8281603bd0e2dfb4a6a4e3421a`, i due binari locali, piano, suite e registro. La sola modifica locale dichiarata al congelamento su `d9770aa` è il mandato, la cui impronta pubblicata coincide con il file in `6457729`. In un secondo clone di `9dd1c23` ho eseguito `compila.ps1` e `verifica.ps1 -Id REV2-review` con `-Strumenti` sulla toolchain verificata. Coincidono 55 input, 13 file degli strumenti, configurazione Release e tutti i 10 eseguibili con REV1 e REV2. Superati 11 gruppi, 92/92 risposte a `go`, 13 stop e le regressioni di orologi e terminali sul motore ricompilato.
- **Ricostruzione.** Confronti REV2 e REV1 identici ai propri prodotti archiviati, ciascuno con 1 coppia ordinaria, 16 di confine e 2 prove mate. R01 `parita` e `finale` ricostruite byte per byte, continuità confermata su 2.240 coppie, 28 tracce e 290 confini per raccolta.

L'acquisizione unica è dichiarata nel rapporto. Ho riletto i suoi dati e i tempi storici senza ripetere le raccolte. Il risparmio ipotizzato di circa il 22% sull'ordinamento resta da misurare. Rinviato ogni esperimento di costo o forza.

## Incarico operativo R01-REV3

Esegui `git status -sb`, `git fetch origin` e `git show origin/main:ORCHESTRATORE.md`. Controlla l'incarico attivo, preserva il lavoro locale e leggi [stato](ricerca/STATO.md) e [guida](ricerca/README.md). Lavora nel banco e nei suoi test. Lascia intatti motore, opzioni, piani esistenti, archivi pubblicati e questo file. Usa solo copie temporanee o in memoria. Per ciascun caso aggiungi prima la regressione, registra il fallimento sulla base e ripeti dopo la correzione.

### 1 · Ripartenza AlphaBeta a d2

Dalla radice di `9dd1c23` esegui il frammento con `node --input-type=module` su ingresso standard. Oggi stampa due volte lo stesso esito. Alla seconda chiamata [verifyMate](ricerca/banco/orologi.mjs) deve rifiutare la ripartenza.

```js
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { verifyMate } from './ricerca/banco/orologi.mjs'
const file = 'ricerca/runs/20261229T142904084Z-R01-REV2/confronto/grezzi/mate.jsonl.gz'
const { raw } = JSON.parse(gunzipSync(readFileSync(file)).toString().split('\n')[0])
console.log(verifyMate(raw, true))
const lines = raw.recovery.lines
lines[0] = lines[0].replace('nodes 21', 'nodes 1')
console.log(verifyMate(raw, true))
```

Dalla posizione iniziale AlphaBeta completa d1 visitando la radice e le posizioni dopo ciascuna delle 20 mosse legali. Nessuna di queste richiede ulteriori catture o evasioni. A d2 il totale cumulato comprende due radici e 20 figli a profondità positiva. Verifica gli invarianti di [ricerca](ricerca/src/engine/local.cpp) e [TT](ricerca/src/engine/table.hpp) che ne seguono. Sul totale originale di 81 nodi, anche le sostituzioni singole `qnodes 59 → 81`, `evaluations 59 → 0` e `tthits 0 → 22` sono accettate. In tutti e quattro i casi, con copia ricompressa e sigilli aggiornati, `render(dir, false)` conferma i derivati originali.

**Accettazione.** Respingi ciascuna mutazione per il motivo previsto, direttamente e in rilettura. Conserva gli otto recuperi storici inclusi quelli dopo lo stop. Distingui le proprietà strutturali di questa ricerca dalle misure dei singoli binari. Evita costanti universali per la mossa, il totale di 81, il tempo o la memoria.

### 2 · Diagnostiche incompatibili con la partita

Usa `raw` e `config` dell'ultimo test in [partite.mjs](ricerca/banco/test/partite.mjs) sul finale R01. In una copia inserisci prima del totale una riga con `raw[0].replies[0].lines.splice(-2, 0, 'info string terminal stalemate')`. Dopo `e2e4 e7e5 g1f3 b8c6` il Bianco gioca legalmente `b1c3`. Oggi [verifyGames](ricerca/banco/partite.mjs) accetta lo stallo e restituisce lo stesso riepilogo e PGN. Lo stesso accade con `info string draw claim available now` o `info string draw claim available with b1c3`. Ho riprodotto il falso stallo anche nella prima risposta a tempo di `clocks` e nella risposta sotto stop storico di `mate` del finale R01.

**Accettazione.** In acquisizione simulata e rilettura respingi i terminali impossibili nei turni ordinari, anche nei due percorsi di [orologi.mjs](ricerca/banco/orologi.mjs). Nelle partite verifica un eventuale reclamo rispetto alla storia e alla mossa effettiva, senza incrementare le ripetizioni durante il controllo. Sul caso B con limite 20, alla 17ª semimossa accetta `draw claim available with b1c3` e respingi `with e2e4`. Preserva i casi simulati senza avviso e le vere patte reclamabili in analisi. Con una risposta errata l'arbitro deve fermarsi prima del prossimo `go`.

### 3 · Posizione iniziale e intestazioni PGN

Nel test B con limite 20 usa lo stesso simulatore di `pgn` già presente. Prima di `[Result ` inserisci le due righe seguenti.

```pgn
[SetUp "1"]
[FEN "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 100 1"]
```

La posizione dichiarata consentirebbe già il reclamo per 50 mosse. Il primo tratto `e4` azzera il contatore e nasconde la differenza al confronto finale. Il banco certifica la triplice alla 17ª. In prove separate accetta anche un secondo tag contraddittorio anteposto all'originale, come `' [Termination "stallo"]\n'` con spazio iniziale o `'[Result\t"1-0"]\n'` con tabulazione.

**Accettazione.** Per le partite da `startpos` verifica l'origine prima della prima mossa. Respingi un diverso stato iniziale e le intestazioni ambigue prima che il lettore sovrascriva i duplicati. Conta i tag nel solo blocco di intestazione. Un commento nel testo delle mosse non deve poter sostituire un tag. Conserva il primo arresto legittimo e i quattro PGN storici identici.

### 4 · Dichiarazioni duplicate nei dati grezzi

Nella copia dell'[indice REV2](ricerca/runs/20261229T142904084Z-R01-REV2/confronto/grezzi/indice.json), nell’oggetto `greetings.mate` anteponi al membro `"old"` un secondo membro `"old"` con lo stesso elenco privato di `ProfileSearch`. Lascia valido l'ultimo membro. Ricalcola `indice.sha256` come nel [test degli indici](ricerca/banco/test/indici.mjs). Il controllo passa perché [grezzi.mjs](ricerca/banco/grezzi.mjs) conserva solo l'ultimo valore. Ho riprodotto sei varianti con `greetings`, `mate` o `old` ripetuti, in chiaro e con escape JSON, compreso `"o\u006cd"`. Passa anche una chiave `lines` con falso stallo aggiunta a `recovery` prima di quella valida nel primo record di `mate`.

**Accettazione.** Esigi chiavi univoche nell'indice e in ogni record JSONL, anche annidate o scritte con escape. Mantieni la lettura a flusso. Verifica entrambi gli ordini e il controllo positivo. Per le alterazioni dei record ricomprimi la copia, aggiorna dimensione e SHA-256 del file nell'indice e risigilla l'indice. Dimostra il rifiuto per ambiguità dei dati prima del confronto dei derivati.

## Consegna

Ripeti i nove comandi Node della sezione [Riproduzione](ricerca/runs/20261229T142904084Z-R01-REV2/RAPPORTO.md#riproduzione) e i nuovi test. Ricostruisci tutte e quattro le raccolte senza eseguibili. Verifica ogni codice di uscita e la continuità. Non ripetere l'acquisizione minima o le campagne cronometrate. Nessuna modifica all'ordinamento o sessione di addestramento.

Aggiorna guida e stato. In una nuova cartella `ricerca/runs/<id>/` documenta base, comandi, ambiente, prove prima e dopo, log essenziali, limiti e controlli aperti. Pubblica solo i file pertinenti con commit `R01-REV3` su `origin/main` senza forzare. Verifica l'hash remoto e restituisci link, esito dei quattro punti e questioni aperte. **Fermati per la review.**

Solo dopo la pubblicazione, chiudi con una frase per l’orchestratore indicando l’hash effettivo della consegna al posto di `<hash>`.

> R01-REV3 pubblicato su origin/main al commit `<hash>`. Verifica il codice e i risultati e pubblica il prossimo incarico.
