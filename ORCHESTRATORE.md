# Istruzioni dell’orchestratore

**Incarico `T02-01` · Correzioni della tappa 1 e sviluppo della tappa 2**

Sei la chat di sviluppo del repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. Esegui le modifiche, compila e verifica il motore. Fermati alla consegna della tappa 2.

## Punto di partenza

Ho approvato la tappa 1 del [commit 112fe72](https://github.com/mosca200/chess-engine/commit/112fe72b6ba30b3bc858f68faa7c6b1a5b1ed480) dopo una compilazione pulita e il superamento dei cinque gruppi di test. Restano i tre casi elencati sotto.

1. Leggi la versione più recente di questo file su `origin/main`. Controlla lo stato Git e conserva eventuali modifiche locali. Aggiorna la copia di lavoro solo se puoi farlo senza perdere lavoro.
2. Leggi [STATO.md](ricerca/STATO.md), il [README del motore](ricerca/README.md) e le sezioni «Mandato», «Tappa 2» e «Consegna a ogni riesame» del [piano](PROMPT_ALGORITMO.md). Questo incarico sostituisce l’invito iniziale del piano a eseguire la tappa 1 e la richiesta di riesame ancora aperta in STATO.md.
3. Se `T02-01` risulta già consegnato in `ricerca/STATO.md`, riferisci il commit e i risultati esistenti. Se è in corso riparti dalla prima verifica aperta. Lascia questo file all’orchestratore.

## 1. Correggi i tre casi riscontrati

Riproduci ciascun caso con un test che fallisca prima della correzione e passi dopo. Conserva i test.

- **Patta per posizione morta.** In `8/8/8/8/8/8/r1k5/K7 w - - 0 2` l’unica evasione è `a1a2`, che lascia i soli re. Riconosci la posizione morta già prima della cattura e impedisci a `Board::play` di proseguire una partita conclusa. Preserva la generazione delle mosse per perft. Verifica anche una posizione simile in cui il re può evitare la cattura e il matto resta possibile. Documenta i limiti residui del riconoscimento.
- **FEN incoerente.** Rifiuta `k7/8/8/3pP3/4K3/8/8/8 w - d6 100 52`. La casa en passant implica che l’ultima mossa è stata una spinta di pedone, quindi il contatore delle semimosse dev’essere zero. Accetta la stessa FEN con `d6 0 52` e verifica entrambi i colori.
- **Posizione UCI rifiutata.** Invia in sequenza `position startpos`, `position startpos moves e2e4 e7e9` e `go movetime 1`. Oggi il motore segnala l’errore e poi gioca dalla vecchia posizione. Impedisci la ricerca su uno stato obsoleto. Rispondi al `go` rifiutato con una diagnostica chiara e un solo `bestmove 0000`. Mantieni funzionante `isready` e verifica il recupero con un nuovo `position` valido.

Ricompila, esegui l’intera suite e separa le correzioni in un primo commit. Se i controlli passano, procedi subito alla tappa 2.

## 2. Implementa e confronta le tre ricerche

Segui integralmente la tappa 2 del piano. Mantieni alpha-beta come riferimento e aggiungi PVS e ricerca a soglia, selezionabili tramite un’opzione UCI documentata. Condividi valutatore, quiescenza, regole, memoria, ordine iniziale, conteggio delle visite e gestione del tempo. Usa [il prototipo del laboratorio](laboratorio/tattica/sfida.mjs) come riferimento per i confronti.

**Prima verifica la correttezza.**

- Estendi l’oracolo minimax per esigere la stessa mossa a parità di profondità e spareggio, con e senza tabella delle trasposizioni. Fissa l’ordine prima di ogni iterazione. Dai precedenza alla mossa dell’ultima iterazione completa.
- Sui casi piccoli confronta ogni risposta a soglia con il valore esaustivo della singola candidata. Per ogni domanda completata verifica che l’intervallo si restringa e contenga il valore corretto. La mossa può essere determinata mentre il suo punteggio resta incerto. Segnala correttamente i limiti nell’output UCI.
- Distingui il reclamo di patta già disponibile alla radice da quello ottenibile dichiarando una mossa. Applica il primo dopo aver scelto la migliore mossa giocabile. Il secondo porta il valore di quella specifica mossa ad almeno zero.
- Includi parità, matto, stallo, patte, mossa unica, ripetizioni, limiti di nodi e interruzioni durante una verifica. Conserva l’ultima decisione completa o una riserva legale. Nessun dato parziale deve diventare un limite valido.

**Poi misura le prestazioni.** Usa le stesse posizioni per i tre metodi. Parti dai casi del laboratorio, mantenendo distinti problemi brevi e lunghi. Prova a 1.024 e 4.096 visite e a 50 e 200 ms, con ordine alternato e un thread. Riporta profondità completata, visite, tempo, ritardi, scelte di emergenza e costo per raggiungere lo stesso livello, indicando quanti casi sono esclusi. Confronta la ricerca a soglia con PVS anche se risulta più lenta. Queste prove non danno una stima Elo.

## 3. Consegna su Git

Dalla radice del progetto usa le istruzioni del [README](README.md) per preparare le dipendenze. Mantieni funzionanti i comandi seguenti.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Aggiorna `ricerca/STATO.md` con l’identificativo `T02-01`, lo stato, i comandi, i risultati attesi e osservati, gli eventuali problemi e i collegamenti ai registri in `ricerca/runs/<id>/`. Segna l’incarico come consegnato solo dopo le verifiche. Se una prova resta bloccata, descrivila e mantieni lo stato in corso.

Crea un commit separato per la tappa 2. Includi soltanto sorgenti, test, documentazione e risultati pertinenti. Pubblica i commit su `origin/main` se disponi delle autorizzazioni, senza forzare il push o sovrascrivere cambiamenti altrui. Verifica il commit remoto. Se la pubblicazione è impedita, indica dove si trova il lavoro e cosa la blocca.

Chiudi con il link al commit, il percorso del resoconto e la sintesi in massimo 12 righe prevista dal piano. **Attendi il riesame dell’orchestratore prima di iniziare la tappa 3.**
