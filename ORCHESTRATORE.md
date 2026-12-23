# Istruzioni dell’orchestratore

**Incarico attivo `T02-01A` · Implementare e verificare Principal Variation Search (PVS)**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. **Esegui solo questo incarico.** La ricerca a soglia, il confronto esteso delle prestazioni e l’autoapprendimento avranno incarichi separati.

## Esito del riesame precedente

Ho approvato `T01-REV1` sul [commit ac109f5](https://github.com/mosca200/chess-engine/commit/ac109f587fb88c95dedb07bc2fca6eddff127cfe). Ho ricompilato i due commit in una cartella separata. Gli stessi tre test falliscono su `59dd688` e passano su `ac109f5`. Sono passati anche tutti e cinque i gruppi della suite, inclusi 102 confronti con minimax e 42 ricerche UCI. Rimane il limite documentato delle posizioni morte riconosciute tramite una sola semimossa forzata.

## Prima di cominciare

1. Controlla lo stato di Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’identificativo è diverso da quello ricevuto, segnala il cambio e fermati.
2. Aggiorna la copia di lavoro preservando le modifiche locali. Leggi [STATO.md](ricerca/STATO.md), [le convenzioni del motore](ricerca/README.md) e la tappa 2 del [piano](PROMPT_ALGORITMO.md). Questo file stabilisce quale parte eseguire adesso e supera le precedenti richieste di attesa.
3. Se `T02-01A` è già consegnato, restituisci il link al commit e i risultati. Se è in corso riparti dalla prima verifica aperta.

## Obiettivo

A ogni profondità completata, alpha-beta e PVS devono scegliere **la stessa mossa e lo stesso punteggio** dell’oracolo minimax, anche quando più mosse sono ottime. Questo passaggio prepara il riferimento con cui in seguito misureremo l’algoritmo a soglia.

### 1. Due metodi selezionabili

- Mantieni alpha-beta come impostazione predefinita. Aggiungi un’opzione [UCI](https://backscattering.de/chess/uci/) di tipo `combo` chiamata `SearchMode` con valori `AlphaBeta` e `PVS`. Annunciala con `uci`. Verifica il passaggio a PVS e il ritorno ad alpha-beta nello stesso processo. Un valore non valido deve lasciare intatta la modalità precedente. Evita modifiche concorrenti durante una ricerca.
- Condividi generazione delle mosse, valutazione, ordine iniziale, quiescenza, gestione delle patte, limiti, memoria e contatori. Mantieni l’approfondimento iterativo e l’isolamento della tabella delle trasposizioni (TT) fra ricerche. Evita nuove potature selettive.
- Implementa [PVS](https://chessprogramming.org/Principal_Variation_Search) nel negamax. Cerca il primo figlio con la finestra corrente. Per i successivi, quando la finestra è più ampia di un punto, prova nel figlio la finestra `[-α−1, −α]`. Tornato alla prospettiva del genitore, se `α < risultato < β`, ripeti con `[-β, −α]` prima di aggiornare la favorita. Distingui limiti e valori esatti nella TT. Conta anche le visite delle ricerche ripetute.

### 2. Criteri di verifica

- **Spareggio indipendente.** Estendi [minimax.cpp](ricerca/tests/minimax.cpp). Per la prima profondità usa l’ordine stabile iniziale della radice. Alle profondità successive conserva la precedente scelta dell’oracolo se è ancora ottima, altrimenti scegli la prima ottima nell’ordine iniziale. Calcola l’atteso senza usare la scelta del motore. Mantieni distinta la migliore mossa giocabile dal reclamo di patta già disponibile alla radice.
- **Copertura.** Conserva le 51 coppie posizione/profondità attuali, inclusi i 14 casi a pari merito. Prova entrambi i metodi con e senza TT, per almeno 204 confronti esatti. Richiedi zero differenze di mossa e punteggio. Mantieni le prove su matto, scacco, ripetizioni, reclami e mossa unica.
- **Sondaggio e seconda ricerca.** Aggiungi contatori o una traccia di test che dimostrino l’esecuzione di entrambe le operazioni. Caso utile già verificato su `ac109f5` con FEN `7k/8/5KQ1/8/8/8/8/8 w - - 0 1`. A zero nodi la riserva è `g6e4`. A profondità 1 l’unico matto è `g6g7`. Controlla che PVS trovi il matto e che un test attraversi davvero una seconda ricerca a finestra completa.
- **Interruzioni.** Interrompi in modo riproducibile durante il sondaggio e durante la successiva ricerca completa. Verifica che la scelta resti quella dell’ultima iterazione conclusa, oppure una riserva legale se manca. Rispetta il budget di nodi e produci un solo `bestmove` per ogni `go`. Mantieni le tre regressioni di `T01-REV1`.
- **Misure.** Riporta separatamente nodi totali, nodi di quiescenza, riusi TT, numero di sondaggi e seconde ricerche. Mostra il confronto a profondità uguale. Un aumento del lavoro va segnalato e analizzato. Non richiedere un guadagno di velocità per superare questo controllo di correttezza.

## Consegna

Integra i test nella suite ordinaria. Prepara le dipendenze come indicato nel [README](README.md) ed esegui dalla radice del progetto.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Aggiorna `ricerca/STATO.md` con `T02-01A`, stato, comandi, copertura, atteso e osservato, limiti ed evidenze in `ricerca/runs/<id>/`. Documenta l’opzione UCI. Segna l’incarico come consegnato solo dopo le verifiche. Se rimane un blocco, documentalo e lascia lo stato in corso.

Crea un commit con l’identificativo dell’incarico e i soli file pertinenti. Lascia `ORCHESTRATORE.md` alla chat di revisione. Pubblica su `origin/main` senza forzare il push né sovrascrivere cambiamenti altrui. Verifica la presenza del commit remoto e restituisci il link con una breve sintesi delle prove. Se il push è impedito indica il motivo e dove si trova il lavoro.

**Fermati per il riesame.**
