# Istruzioni dell’orchestratore

**Incarico attivo `T03-04` · Quanto lavoro si risparmia provando la stessa difesa contro più mosse?**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. **Esegui un solo esperimento della tappa 3.** Verifica se una risposta avversaria che ha appena confutato una candidata riduce il costo di esaminare le altre. Prova lo stesso meccanismo in SogliaConferma e in PVS.

## Riesame di T03-03

Approvo la [replica a624484](https://github.com/mosca200/chess-engine/commit/a6244845730f36ebb4586ee310cd940b997820b6). Il [rapporto](ricerca/runs/20261223T230937570Z-T03-03-d4/risultati.md) documenta 8.640 ricerche complete su 960 nuove posizioni, senza divergenze di mossa. Rispetto a Soglia, SogliaConferma risparmia il 2,5051% delle visite al quarto livello (IC 95% da −3,6667% a −1,4675%) e l’1,6476% del tempo totale fino a d4. Il costo in visite aumenta in 535 FEN. La replica usa partite distinte, con alcune famiglie di apertura in comune con lo storico.

**SogliaConferma diventa il controllo sperimentale per la ricerca a soglia.** PVS resta il riferimento e AlphaBeta resta predefinito. Scegliendo a posteriori il metodo meno costoso fra Soglia e SogliaConferma per ciascuna FEN resterebbero ancora 382.875 visite in più di PVS a d4 (+3,8579%). Rinviamo l’addestramento su questa scelta binaria e interveniamo sul costo di risolvere ciascuna domanda.

## Avvio

1. Controlla lo stato di Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’incarico attivo è cambiato, segnala il cambio e fermati. Aggiorna la copia di lavoro preservando le modifiche locali.
2. Leggi [STATO.md](ricerca/STATO.md), [le convenzioni del motore](ricerca/README.md) e la tappa 3 del [piano](PROMPT_ALGORITMO.md). Questo incarico autorizza il passo successivo al riesame e ne delimita il contenuto. Se `T03-04` è già consegnato, restituisci il link al commit e i risultati. Altrimenti riprendi dalla prima verifica aperta.

## Unica modifica alla ricerca

Introduci un’opzione UCI booleana disattivata per impostazione predefinita. L’effetto è limitato a PVS e SogliaConferma, **solo durante l’iterazione della radice a profondità 4**. Il suggerimento riguarda l’ordine delle risposte nel figlio. L’ordine delle mosse alla radice e lo spareggio restano invariati.

- In ogni nodo padre conserva al massimo una coppia locale composta dalla candidata appena confutata e dalla risposta che ha prodotto il taglio. Alla radice includi sia il ciclo di domande di `decide` sia il ciclo PVS di `visit`. Applica la stessa regola nei nodi interni finché il figlio ha almeno una semimossa di ricerca ordinaria. Nessun intervento in quiescenza.
- Aggiorna la coppia solo quando il figlio ha effettivamente cercato una risposta legale e quella risposta ha causato un taglio beta nella finestra del figlio. Distingui il taglio dalla semplice restituzione della mossa migliore. Escludi letture dirette della tabella, terminali, reclami senza ricerca di una risposta e ricerche interrotte. Conserva l’ultima coppia valida finché il padre resta attivo.
- Per una **diversa candidata dello stesso padre**, controlla se quella risposta compare nell’elenco legale del nuovo figlio, inclusa l’eventuale promozione. Se è illegale ignorala. Se è legale, provala subito dopo l’eventuale mossa legale suggerita dalla tabella delle trasposizioni (TT). In assenza di un suggerimento TT valido, provala per prima. Non duplicare mosse, mantieni stabile l’ordine delle rimanenti e ammetti anche difese tranquille. Una nuova verifica della stessa candidata non è una sorella.
- Ricalcola sempre la risposta con la finestra, la storia e le regole del nuovo figlio. Nessun punteggio, limite o taglio passa da un ramo all’altro. Scarta la coppia all’uscita dal padre. Nessuno stato globale per profondità, fra iterazioni o fra comandi `go`.
- Mantieni invariati valutatore, generatore, TT, quiescenza, logica PVS, soglie, conferma unica, gestione del tempo e memoria di ricerca. Le risposte fail-soft e il seguito delle domande possono cambiare per effetto dell’ordine. Nessun altro criterio, addestramento o regolazione sul campione.

## Prove di correttezza

Ricompila in Release e supera la suite completa. Aggiungi casi mirati per una difesa tranquilla che anticipa un taglio, una risposta illegale nella sorella, coincidenza e conflitto con il suggerimento TT, una nuova domanda sulla stessa candidata e isolamento tra padri. Copri anche una risposta che, pur legale, non confuta la seconda mossa.

A d4 verifica su piccole posizioni con minimax esaustivo, con e senza TT, mossa e punteggio PVS, singoli limiti e risposte di SogliaConferma. Dimostra che il riuso cambia realmente l’ordine in entrambi i metodi. Interrompi durante una risposta anticipata e verifica il recupero dell’ultima decisione completa. Controlla che l’opzione sia inerte nelle altre modalità e che nessun suggerimento venga applicato in altre iterazioni.

## Confronto sul campione di sviluppo

Usa tutte le **320 FEN di T03-02**, 160 brevi e 160 lunghe, senza selezioni. Lascia fuori le 960 della replica. Incrocia i due metodi con l’opzione spenta e accesa. Usa un eseguibile, un thread, TT da 120 MiB con generazione nuova per ricerca, riscaldamento fuori campione e `go depth 4`.

Esegui **quattro repliche appaiate per ciascuna delle quattro configurazioni**, 5.120 ricerche cronometrate. Congela prima il calendario con seme `30304`. Per ogni FEN fai occupare a ciascuna configurazione ogni posto una volta. Bilancia anche le precedenze immediate, ad esempio con le sequenze ABDC, BCAD, CDBA, DACB dopo una permutazione casuale delle quattro etichette per FEN. Misura da `go` a `bestmove` compreso il costo di gestione dei suggerimenti. Tieni scritture e tracce dettagliate fuori dal cronometraggio.

- Verifica che le configurazioni spente riproducano mosse, valori o limiti e visite di [T03-02](ricerca/runs/20261223T224025893Z-T03-02-d4/risultati.md). Per ciascun metodo richiedi identità fra acceso e spento fino a d3. A ogni livello completato richiedi identica mossa nelle quattro configurazioni, stesso punteggio esatto dei due PVS e sua inclusione in entrambi gli intervalli a soglia. Risolvi ogni scostamento prima della valutazione.
- In una sessione separata raccogli le tracce di diagnosi e controlla che riproducano i conteggi. Distingui suggerimenti disponibili, illegali, già primi o coincidenti con la TT, effettivi cambi di ordine, tagli causati dalla risposta anticipata e tentativi senza taglio. Riporta anche le visite spese nei tentativi falliti. Separa radice e nodi interni, risposte tranquille e catture. Mostra una traccia verificabile per il maggior risparmio e il maggior aggravio. Un taglio osservato da solo non dimostra un risparmio.

## Criterio fissato prima della prova

**Misura primaria.** Per SogliaConferma confronta il riuso attivo con il riuso disattivato sulle visite del solo quarto livello, calcolate come cumulativo d4 meno cumulativo d3. Verifica la riproducibilità e conta ogni FEN una volta, anche senza interventi. Calcola `100 × (Σ acceso − Σ spento) / Σ spento`. Usa 10.000 ricampionamenti appaiati per FEN, seme `123456789`, intervallo percentile al 95% e rapporto delle somme ricalcolato a ogni estrazione. L’intervallo interamente sotto zero indica risparmio, sopra zero aggravio, altrimenti esito inconcludente.

**Controllo su PVS.** Calcola la stessa variazione per PVS. Con gli stessi indici estratti per tutti i metodi stima anche l’intervallo della differenza fra le due variazioni percentuali, SogliaConferma meno PVS. Solo un intervallo interamente negativo sostiene un beneficio relativo maggiore per SogliaConferma. Riporta il divario tra i metodi a opzione spenta e accesa. Attribuisci all’ordinamento condiviso gli eventuali benefici comuni.

**Effetto pratico.** Riporta nodi cumulativi, tempi esterni totali, differenze appaiate, mediana, p95 e posizioni migliorate, equivalenti o peggiorate. Per il tempo ricampiona le FEN con le quattro repliche insieme. Raccomanda una replica per SogliaConferma solo con campione completo, controlli superati, risparmio primario e tempo totale osservato senza aumento rispetto alla stessa modalità spenta. Valuta PVS separatamente come confronto secondario. Lascia l’opzione disattivata. Nessuna deduzione Elo.

## Consegna su Git

Lavora in `ricerca/`. Conserva gli archivi storici e la possibilità di ricostruirne i riepiloghi. Documenta i comandi e salva manifesto, semi, hash, misure grezze compresse, tracce, dati appaiati e rapporto in `ricerca/runs/<id>/`. Verifica la ricostruzione e aggiorna `ricerca/STATO.md` con esito, limiti e raccomandazione. Anche un risultato negativo è utile. Se restano problemi o prove mancanti, documentali.

Crea un commit con `T03-04` e i soli file pertinenti. Lascia `ORCHESTRATORE.md` al direttore. Pubblica su `origin/main` senza forzare né sovrascrivere cambiamenti altrui. Verifica il commit remoto e restituisci il link con una breve sintesi. Se il push è impedito indica il motivo e dove si trova il lavoro.

**Fermati per il riesame.**
