# Istruzioni dell’orchestratore

**Incarico attivo `T02-01B` · Scegliere la mossa con la ricerca a soglia**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. **Esegui solo questo incarico.** L’obiettivo è stabilire se il motore può scegliere la mossa corretta senza doverne sempre conoscere il punteggio esatto. Il confronto esteso a tempo, l’ottimizzazione delle priorità e l’apprendimento verranno esaminati separatamente.

## Riesame di T02-01A

Approvo il [commit 57fc030](https://github.com/mosca200/chess-engine/commit/57fc0304995f10bb69532e8132318b828521cf34) dopo la revisione del codice e dei registri pubblicati. Il [log minimax](ricerca/runs/20261223T210338493Z-T02-01A/minimax.log) riporta 216 confronti concordi su 54 coppie posizione/profondità in quattro configurazioni. Con la tabella delle trasposizioni attiva PVS ha visitato 4.515 nodi e alpha-beta 4.450. Il campione arriva a profondità 3. Mantieni entrambi i riferimenti e lascia AlphaBeta come modalità predefinita.

## Prima di cominciare

1. Controlla lo stato Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’identificativo attivo è diverso da quello ricevuto, segnala il cambio e fermati.
2. Aggiorna la copia di lavoro preservando le modifiche locali. Leggi [STATO.md](ricerca/STATO.md), [le convenzioni del motore](ricerca/README.md) e la tappa 2 del [piano](PROMPT_ALGORITMO.md). Questo incarico supera la precedente attesa di riesame. La modalità semplice del [prototipo](laboratorio/tattica/sfida.mjs) illustra l’idea. Conserva nel motore le regole, i punteggi e le distanze dal matto del C++.
3. Se `T02-01B` è già consegnato, restituisci il link al commit e i risultati. Se è in corso riparti dalla prima verifica aperta.

## Un solo obiettivo di sviluppo

Aggiungi `Soglia` come terzo valore di `SearchMode`. La ricerca alla radice sceglie quale domanda porre, mentre il nucleo alpha-beta esistente la risolve a finestra stretta. Condividi valutatore, quiescenza, gestione delle patte, ordinamento iniziale, conteggio delle visite e limiti di memoria e tempo. Nessuna nuova potatura selettiva.

- **Valori e precedenza.** A ogni profondità riparti con un intervallo intero completo `[L,U]` per ciascuna mossa, dalla prospettiva del giocatore alla radice. Includi i valori di matto. Fissa lo spareggio prima dell’iterazione come in T02-01A. Il livello precedente può suggerire l’ordine e la prima soglia. I suoi limiti decadono.
- **Domanda.** Verifica se una candidata raggiunge la soglia intera `t` solo se `L < t ≤ U`. Usa la finestra `[t−1,t]` alla radice, con segno e limiti corretti nel figlio negamax. Una risposta completa deve restringere l’intervallo e lasciare al suo interno il valore vero a quella profondità. Conserva i limiti separatamente per mossa. Prova prima senza tabella, poi con la TT esistente a parità di storia e profondità residua.
- **Decisione.** Cerca una candidata che raggiunga la stima iniziale. Se tutte falliscono, scendi al massimo limite superiore residuo. Scegli la favorita A con il limite inferiore più alto, rispettando la precedenza. Una rivale B che vince lo spareggio deve raggiungere `L(A)`, le altre devono raggiungere `L(A)+1`. Aggiorna la favorita dopo ogni risposta. Chiudi il livello appena nessuna rivale può prevalere. Gestisci estremi, parità, mossa unica e radice terminale senza domande ridondanti.
- **Patte.** Un reclamo già disponibile alla radice si applica dopo aver scelto la migliore mossa giocabile. Un reclamo ottenibile dichiarando una specifica mossa porta il valore di quella mossa ad almeno zero. Conserva la distinzione anche nei limiti.
- **Risultato e arresto.** Conserva insieme mossa, profondità e intervallo dell’ultima decisione completa. Se il punteggio resta aperto, comunica il limite corretto in UCI e rendi leggibili entrambi gli estremi nella diagnostica. Evita punteggi esatti o distanze di matto non dimostrati. Se il tempo o i nodi finiscono durante una domanda, scarta l’aggiornamento incompleto e conserva l’ultima decisione conclusa o la riserva legale.

## Criteri di accettazione

1. Mantieni i 216 confronti precedenti. Applica Soglia alle stesse 54 coppie con TT spenta e accesa. Per i **108 confronti nuovi** richiedi la stessa mossa dell’oracolo, compreso lo spareggio, e un intervallo finale che contenga il suo punteggio. Quando l’intervallo si chiude, il punteggio deve coincidere esattamente.
2. Estendi l’oracolo esaustivo per conservare il valore di **ogni candidata**. Nei test piccoli controlla ogni domanda completata, la risposta rispetto alla soglia, il restringimento e la validità dei limiti. L’oracolo resta esterno al motore. Fai fallire la suite al primo errore con posizione, mossa, profondità, soglia e limiti prima e dopo.
3. Documenta almeno un caso con più mosse legali in cui la scelta è conclusa e il punteggio della vincitrice resta aperto. Mostra perché ciascuna rivale è esclusa. Copri anche una parità che cambia la scelta per precedenza, una soglia iniziale troppo alta, un matto e i due tipi di reclamo.
4. Verifica le interruzioni durante la prima iterazione e dopo una decisione completa. Prova via UCI il passaggio fra le tre modalità, un comando invalido, il limite di nodi e `stop`. Conserva tutte le regressioni precedenti. Richiedi una sola risposta `bestmove` per ogni `go`.
5. Riporta domande completate e interrotte, decisioni con intervallo aperto, visite totali incluse quelle ripetute, quiescenza, valutazioni e riusi TT. Distingui decisioni e singole domande. Il criterio per questo passo è la correttezza. Registra eventuali costi elevati senza cambiare il campione.

## Consegna

Integra i controlli nella suite ordinaria. Compila ed esegui la verifica completa con i comandi del [README](README.md). Documenta la modalità UCI e aggiorna `ricerca/STATO.md` con `T02-01B`, stato, comandi, atteso e osservato, limiti ed evidenze in `ricerca/runs/<id>/`. Segna l’incarico come consegnato solo se le prove passano. Se rimane un blocco, documentalo e lascia lo stato in corso.

Crea un commit con l’identificativo dell’incarico e i soli file pertinenti. Lascia `ORCHESTRATORE.md` alla chat di revisione. Pubblica su `origin/main` senza forzare il push né sovrascrivere cambiamenti altrui. Verifica il commit remoto e restituisci il link con una breve sintesi delle prove. Se il push è impedito indica il motivo e dove si trova il lavoro.

**Fermati per il riesame.**
