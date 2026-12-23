# Istruzioni dell’orchestratore

**Incarico attivo `T03-01` · Quanto costa l’ordine delle verifiche a profondità 4?**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. **Esegui un solo esperimento.** Verifica se dare precedenza alle rivali con limite superiore più alto al livello precedente riduce il lavoro di Soglia. Mantieni la variante disattivata per impostazione predefinita. Il direttore deciderà se estenderla dopo il riesame.

## Riesame di T02-01C

Approvo la consegna [a22d6bf](https://github.com/mosca200/chess-engine/commit/a22d6bf399e0fdb3af216e0312cabdff0e860874) dopo la revisione degli strumenti e dei [risultati pubblicati](ricerca/runs/20261223T214130553Z-T02-01C/risultati.md). Sono documentate 7.680 ricerche sulle 320 posizioni. Il vantaggio di profondità di Soglia rispetto a PVS resta inconcludente sia a 50 sia a 200 ms.

A profondità 4, Soglia ha usato meno visite di PVS in 187 posizioni su 320. Sulle altre 133 il costo aggiuntivo ha portato il totale a 4.720.500 visite contro 4.448.713, il 6,11% in più. Questi sono conteggi cumulativi. Il nuovo esperimento isola il lavoro del quarto livello. L’effetto dell’ordine resta da dimostrare.

## Prima di cominciare

1. Controlla lo stato di Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’identificativo attivo è diverso da quello ricevuto, segnala il cambio e fermati.
2. Aggiorna la copia di lavoro preservando le modifiche locali. Leggi [STATO.md](ricerca/STATO.md), [le convenzioni del motore](ricerca/README.md) e la tappa 3 del [piano](PROMPT_ALGORITMO.md). Questo incarico supera l’attesa del riesame precedente e circoscrive il lavoro attuale.
3. Se `T03-01` è già consegnato, restituisci il link al commit e i risultati. Se è in corso riparti dalla prima verifica aperta.

## Unica variazione ammessa

- Conserva Soglia originale come controllo e PVS come riferimento esterno alla variante. Mantieni AlphaBeta predefinito. Rendi la variante selezionabile separatamente e documenta come attivarla.
- Al completamento della profondità 3 conserva per ogni mossa alla radice il suo limite superiore finale U, prima di applicare l’eventuale reclamo già disponibile alla radice. Associalo alla mossa, inclusa la promozione, indipendentemente dalla sua posizione nella lista. Scarta questi dati a ogni nuovo `go`.
- **Solo a profondità 4**, quando una candidata ha già raggiunto la soglia iniziale o quella abbassata, interroga per prima la rivale ancora ammissibile con U precedente maggiore. A parità di U conserva l’ordine originale delle domande. Usa il valore registrato anche se è rimasto al massimo iniziale e conta questi casi separatamente.
- Mantieni distinti l’ordine delle domande e lo spareggio delle mosse. Preserva l’ordine della prima ricerca di una candidata che raggiunga la soglia, la regola per scegliere la favorita, le soglie richieste e il criterio di chiusura. Reinizializza tutti gli intervalli come nella versione originale. I limiti precedenti servono solo per la priorità. Non trasferire punteggi, escludere rivali o cambiare valutatore, quiescenza, TT o gestione del tempo.
- Nessun altro criterio, addestramento o ottimizzazione in questo incarico. Evita regolazioni basate sui risultati delle 320 posizioni.

## Verifiche prima della misura

Integra nella suite un caso in cui cambia davvero la prima rivale interrogata, uno con U uguali e uno in cui la precedenza decide una parità. Verifica anche un arresto durante una domanda riordinata. Mantieni le regressioni precedenti. L’oracolo attuale arriva al massimo a profondità 3. **Aggiungi almeno un caso piccolo a profondità 4** in cui il nuovo ordine entri in funzione. Controlla mossa, intervalli e singole risposte contro minimax esaustivo con e senza TT.

Ricompila in Release e fai passare la suite completa. Sul campione esteso richiedi che Soglia originale e variante abbiano stessi nodi, mosse e intervalli fino alla profondità 3. A ciascun livello completato la mossa deve coincidere con quella di PVS e il suo punteggio esatto deve essere contenuto in entrambi gli intervalli. In caso di discordanza isola la FEN, conserva la traccia e risolvi l’errore prima di interpretare i tempi.

## Confronto a profondità fissa

Usa tutte le 320 FEN di T02-01C, 160 brevi e 160 lunghe, senza selezionare le sole posizioni sfavorevoli. Usa lo stesso eseguibile per i tre metodi, un thread, TT da 120 MiB e una nuova ricerca per prova. Dopo un riscaldamento esterno al campione, esegui `go depth 4` con tre repliche appaiate per posizione e metodo. Alterna l’ordine dei tre metodi come in T02-01C. Misura il tempo esterno da `go` a `bestmove`, includendo il costo della priorità e tenendo le scritture dei registri fuori dall’intervallo.

1. **Misura primaria.** Per ogni FEN ricava le visite aggiuntive del quarto livello sottraendo il cumulativo a profondità 3 da quello a profondità 4. Verifica che i conteggi siano riproducibili e conta ogni FEN una sola volta. Calcola la variazione percentuale del totale della variante rispetto a Soglia originale. Un valore negativo indica un risparmio. Riporta l’intervallo al 95% con 10.000 ricampionamenti appaiati per FEN, ricalcolando il rapporto delle somme a ogni estrazione. Se l’intervallo include zero, concludi «inconcludente».
2. **Effetto pratico.** Riporta i tempi complessivi appaiati fino a profondità 4, comprese mediana e p95, i nodi cumulativi, il confronto con PVS e le posizioni migliorate, equivalenti o peggiorate. Distingui costi in visite e in tempo. Segnala ogni mancato completamento e ogni scostamento dei riferimenti dai registri precedenti.
3. **Diagnosi.** Conta le FEN in cui cambia almeno una domanda, quante decisioni fra rivali hanno priorità indistinguibili e quante hanno U ancora al massimo. Mostra i tre maggiori risparmi e i tre maggiori aggravi, con FEN, prima domanda diversa, relativa priorità e costo. Raccogli eventuali tracce dettagliate in una prova separata dal cronometraggio. Questi dati di sviluppo non dimostrano un guadagno Elo.

## Consegna su Git

Conserva i risultati di T02-01C e la possibilità di rileggerli. Aggiungi comandi riproducibili per eseguire il nuovo confronto e ricostruire il riepilogo dai dati salvati. Archivia configurazione, seme, hash, misure grezze compresse, tracce ed esiti in `ricerca/runs/<id>/`. Aggiorna `ricerca/STATO.md` con `T03-01`, copertura, costi, limiti e una raccomandazione motivata. Anche un esito negativo è una consegna valida. Se le verifiche falliscono o mancano prove, documenta il blocco.

Crea un commit con l’identificativo dell’incarico e i soli file pertinenti. Lascia `ORCHESTRATORE.md` al direttore. Pubblica su `origin/main` senza forzare il push né sovrascrivere cambiamenti altrui. Verifica il commit remoto e restituisci il link con una breve sintesi. Se il push è impedito indica il motivo e dove si trova il lavoro.

**Fermati per il riesame.**
