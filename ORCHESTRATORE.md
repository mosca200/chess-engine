# P01-02 · Verificare l’ordine originale delle mosse legali

**Incarico attivo `P01-02` · Sei lo sviluppatore.** Implementa ed esegui un test differenziale di `Board::legal()` in Release. Pubblica la consegna e fermati per il riesame. L’orchestratore mantiene questo file. Non delegare il lavoro e non assegnare un altro incarico.

## Riferimento e obiettivo

L’orchestratore ha approvato [P01-01](ricerca/runs/20261229T153056529Z-P01-01/RAPPORTO.md). Il riferimento congelato è il commit [d1fe94f](https://github.com/mosca200/chess-engine/commit/d1fe94f0be34f6fd6b0b7ff5612db625d643c5e0). Il suo `motore.exe` ha SHA-256 `fe6acb956923868ed1b8f8cdda9bd40b9e1bd0d70acb4d81310ee8548a6da7a8`.

Oggi [regole.cpp](ricerca/tests/regole.cpp) e [generatore.mjs](ricerca/tests/generatore.mjs) ordinano alfabeticamente le mosse per confrontarne l’insieme. [position.cpp](ricerca/tests/modules/position.cpp) fissa l’ordine originale solo su casi mirati. In posizione iniziale `Board::legal()` comincia con `b1c3 b1a3 g1h3 g1f3`, mentre `regole --legal` comincia con `a2a3 a2a4`. Scambiare `b1c3` e `g1f3` lascia identico l’insieme e può invertire uno spareggio a pari priorità. Il nuovo test deve rilevarlo senza alterare il comportamento del motore.

## Sviluppo richiesto

1. Controlla `git status -sb`, aggiorna i riferimenti da GitHub e verifica `git show origin/main:ORCHESTRATORE.md`. Preserva il lavoro locale. Crea `esperimenti/p01-02` dal commit del mandato su `origin/main`. Lavora nei test sotto `ricerca/tests/`, nella documentazione e in nuove raccolte. Mantieni invariati `ricerca/src/`, banco, piani, archivi pubblicati e questo file.
2. Crea un riferimento riproducibile con i sorgenti di `d1fe94f0be34f6fd6b0b7ff5612db625d643c5e0` estratti in una copia separata. Puoi usare lo stesso adattatore di test per leggere i due motori. Registra la sequenza **prima di qualsiasi ordinamento**, in UCI con indicazione delle catture, e lo stato della posizione. Conserva attesi, impronte e comando per rigenerarli dal commit fissato. Il test ordinario deve usare gli attesi congelati e fallire se mancano o sono alterati. Evita di rigenerarli dal candidato durante la verifica.
3. Riusa le 1.024 FEN del [campione approvato](ricerca/runs/P01-01-suite/generatore.jsonl), ignorando il campo già ordinato come fonte della sequenza. Confronta elemento per elemento col riferimento. Su una copia verifica separatamente legalità, completezza e assenza di duplicati contro chess.js 1.4.0. Conserva il controllo esistente sulle 33.932 mosse.
4. Aggiungi almeno 512 posizioni con storia, ottenute rigiocando sequenze riproducibili a seme fisso, con entrambi i colori. Controlla FEN, chiavi di posizione e storia, ripetizioni, scacco, esito e possibilità di reclamo prima e dopo generazioni ripetute e dopo `make` e `undo`. Confronta il ripristino con lo stato precedente. Usa la lista completa per i terminali. Distingui la casa en passant scritta nella FEN dalla possibilità legale di catturare.
5. Includi casi mirati di inchiodatura, evasione e doppio scacco, arrocco attraverso una casa attaccata, en passant legale e inchiodato, promozioni con e senza presa, matto, stallo e materiale morto dopo cattura forzata. Verifica la stessa posizione con storie diverse, triplice e quintupla, soglie di 50 e 75 mosse e precedenza del matto. Conserva i limiti già documentati del riconoscimento delle posizioni morte.

## Prove e consegna

- Prima mostra che il vecchio confronto degli insiemi accetta lo scambio iniziale. Poi, su copie in memoria, fai respingere al nuovo controllo quello scambio, una mossa omessa, una duplicata, un flag di cattura errato e uno stato ripristinato male. Ogni difetto deve produrre una diagnosi specifica con caso, sequenza riproducibile, primo scarto e valori atteso e osservato. Dimostra anche il passaggio degli originali integri.
- Integra la verifica nel percorso standard di `ricerca/verifica.ps1` con controlli attivi sotto `-DNDEBUG`. Esegui `ricerca/compila.ps1` e `ricerca/verifica.ps1 -Id <nuovo-id>`. Esigi uscita zero, identico SHA-256 del motore, 17 perft, 3.072 ripristini e tutti i controlli preesistenti superati. Ripeti in copia pulita, verificando la riproducibilità degli attesi. Nessuna campagna cronometrata.
- Aggiorna [guida](ricerca/README.md) e [stato](ricerca/STATO.md). In `ricerca/runs/<id>/` documenta provenienza, comandi, semi, conteggi, prove positive e negative, log e limiti. Se trovi una differenza reale, conserva il caso minimo e segnalalo senza cambiare il motore o adattare gli attesi.
- Pubblica i soli file pertinenti su **`origin/esperimenti/p01-02`**, senza forzare e lasciando `main` all’orchestratore. Verifica l’hash remoto. Restituisci all’utente il link al commit, i risultati e gli eventuali problemi aperti. **Fermati qui.**
