# Istruzioni dell’orchestratore

**Incarico attivo `T02-01C` · Confrontare Soglia, PVS e AlphaBeta a parità di risorse**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. **Esegui solo questa misurazione.** La domanda è se il risparmio di visite osservato nei test piccoli permetta a Soglia di completare più livelli a tempo uguale. Mantieni invariato il motore del commit `57d1db9`. Puoi aggiungere gli strumenti esterni di misura e di verifica, i registri e la documentazione. Rinvia ottimizzazioni, nuove priorità, apprendimento e partite di forza.

## Riesame di T02-01B

Approvo il [commit 57d1db9](https://github.com/mosca200/chess-engine/commit/57d1db927f0fbacc5d54528f18218fbf6da71702) sulla base del codice e dei registri pubblicati. Il [log minimax](ricerca/runs/20261223T212825939Z-T02-01B/minimax.log#L2846-L2852) riporta 108 decisioni concordi di Soglia su 108, 84 intervalli ancora aperti e 1.200 domande verificate. Restano superati i 216 confronti dei riferimenti. Con tabella attiva, sulle 19 radici del controllo, Soglia ha totalizzato 4.226 visite, PVS 4.515 e AlphaBeta 4.450. La [prova di mossa unica](ricerca/runs/20261223T212825939Z-T02-01B/controllo.log) mostra perché i conteggi aggregati richiedono cautela.

## Prima di cominciare

1. Controlla lo stato di Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’identificativo attivo è diverso da quello ricevuto, segnala il cambio e fermati.
2. Aggiorna la copia di lavoro preservando le modifiche locali. Leggi [STATO.md](ricerca/STATO.md) e le [convenzioni del motore](ricerca/README.md). Questo incarico supera l’attesa di riesame. Se è già consegnato, restituisci il link al commit e i risultati. Se è in corso riparti dalla prima verifica aperta.
3. Ricompila in Release e verifica la suite ordinaria seguendo il [README](README.md). Registra commit dei sorgenti, hash dell’eseguibile, ambiente, opzioni e seme. Usa lo stesso binario per tutti i metodi. Se la suite fallisce, documenta il problema prima di procedere con le misure.

## Protocollo fissato prima delle prove

- **Campione.** Prendi i 160 casi [brevi](laboratorio/risultati/sfida-breve-4096.jsonl.gz) e i 160 [lunghi](laboratorio/risultati/sfida-lunga-4096.jsonl.gz) già presenti. Usa solo identificativo, FEN, lunghezza e mossa di riferimento. La FEN è già quella da analizzare. Invia al motore solo la posizione e i comandi UCI. Conserva gli originali. Dichiara duplicati, posizioni terminali e mosse uniche prima di osservare le prestazioni. Riporta questi casi separatamente. La misura principale riguarda tutte le radici distinte con almeno due mosse legali.
- **Condizioni.** Un solo motore in calcolo per volta, un thread, TT da 120 MiB e nuova ricerca a tabella logicamente vuota per ogni `go`. Riscalda le tre modalità su posizioni esterne al campione. Usa un ordine riproducibile e alterna le modalità affinché nei tre passaggi a tempo ognuna occupi una volta ciascuna posizione dell’ordine per ogni FEN.
- **Visite fisse.** Per ciascuna posizione e modalità esegui una ricerca a 1.024 e una a 4.096 nodi. Controlla il rispetto del limite e la coincidenza delle iterazioni concluse in comune fra i due budget della stessa modalità.
- **Tempo fisso.** Sulle stesse posizioni esegui `go movetime 50` e `go movetime 200`, tre repliche appaiate per ciascun budget e modalità. Misura con orologio monotono esterno dall’invio di `go` alla ricezione di `bestmove`. Tieni fuori dal tratto cronometrato caricamento della FEN, avvio del processo e scritture dei registri. Conserva anche il tempo dichiarato dal motore.
- **Controlli.** Registra mossa, livello, punteggio o estremi e nodi cumulativi per ogni iterazione completa. Alla stessa profondità, sulla stessa FEN, esigi la stessa mossa per tutti e tre i metodi, lo stesso punteggio per i due riferimenti e la sua inclusione nell’intervallo di Soglia. Se un livello non è stato completato, usa l’ultima decisione valida. Se manca, conta profondità zero e riserva. Verifica legalità e singola risposta. Isola ogni anomalia con FEN e dialogo riproducibile. In caso di discordanza a pari livello, segnala il blocco e non correggere il motore dentro questo incarico.

## Risultati da consegnare

1. **Misura primaria.** Differenza media nella profondità completata a 50 ms, Soglia meno PVS. Per ogni posizione calcola prima la media delle tre differenze appaiate. Riporta media complessiva, intervallo al 95% da almeno 2.000 ricampionamenti per posizione e conteggio di posizioni con saldo positivo, nullo e negativo. Mantieni insieme tutte le repliche di una posizione. Mostra anche i risultati separati per brevi e lunghe. Se l’intervallo comprende zero, il vantaggio resta inconcludente.
2. **Confronti secondari.** Ripeti a 200 ms, a nodi fissi e rispetto ad AlphaBeta. Per le profondità 2, 3 e 4 confronta le visite cumulative per terminare lo stesso livello, sulle sole coppie che lo raggiungono. Riporta numero di incluse ed escluse per metodo, rapporto delle visite e casi in cui uno solo arriva al livello. Non sommare i contatori cumulativi di iterazioni successive.
3. **Qualità e costo.** Riporta concordanza della prima mossa con la soluzione pubblicata, mosse diverse fra i metodi, riserve, tempi mediani e al 95° percentile, superamenti del tempo nominale e del 110%, nodi, quiescenza, valutazioni, riusi TT, domande interrotte e decisioni con intervallo aperto. I problemi sono già stati usati nello sviluppo. Evita stime Elo e conclusioni sulla forza generale.
4. **Diagnosi.** Mostra tre esempi favorevoli e tre sfavorevoli a Soglia, se disponibili, scelti per differenza di profondità a 50 ms. Per ogni esempio indica FEN, mosse, livelli e costo. Distingui ciò che si osserva dalle possibili spiegazioni. Proponi una sola ipotesi per il prossimo passo senza implementarla.

## Consegna su Git

Aggiungi un comando riproducibile per eseguire il confronto e uno per ricostruire il riepilogo dai dati salvati senza rigiocare le ricerche. Archivia manifest, misure grezze compresse, riepilogo e anomalie in `ricerca/runs/<id>/`. Aggiorna `ricerca/STATO.md` con `T02-01C`, comandi, copertura, risultati, limiti e collegamenti. Un risultato negativo o inconcludente è una consegna valida. Se le verifiche di correttezza falliscono o la raccolta resta incompleta, indica lo stato e i casi mancanti.

Crea un commit con l’identificativo dell’incarico e i soli file pertinenti. Lascia `ORCHESTRATORE.md` al direttore. Pubblica su `origin/main` senza forzare il push né sovrascrivere cambiamenti altrui. Verifica il commit remoto e restituisci il link con una breve sintesi. Se il push è impedito indica il motivo e dove si trova il lavoro.

**Fermati per il riesame prima di iniziare la tappa 3.**
