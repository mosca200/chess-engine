# Istruzioni dell’orchestratore

**Incarico attivo `T03-02` · Conviene verificare ancora la favorita prima di esaminare le rivali?**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. Esegui un solo esperimento della tappa 3. La decisione da studiare è se spendere una domanda sulla favorita oppure passare subito alla prima rivale. Misura il costo fino alla chiusura del livello, compresi i tentativi inutili.

## Riesame di T03-01

Approvo la consegna [46e50e9](https://github.com/mosca200/chess-engine/commit/46e50e9deef978fd2cbdd827ef7186151424aac4). Il [rapporto](ricerca/runs/20261223T222011512Z-T03-01-d4/risultati.md) documenta 2.880 ricerche complete e nessuna divergenza di mossa nei 3.840 confronti per livello. Al quarto livello SogliaU3 aggiunge 670 visite rispetto a Soglia, pari a +0,0182% con intervallo al 95% da −0,3258% a +0,4280%. L’esito è inconcludente. **U3 resta disattivata e non viene estesa.**

In 175 delle 271 posizioni in cui cambia l’ordine delle domande il costo in visite resta identico. Proviamo a cambiare la soglia che le rivali devono superare. Se la favorita dimostra un valore minimo più alto, alcune rivali potrebbero diventare meno costose da escludere. La domanda in più potrebbe anche costare più del lavoro risparmiato.

## Prima di cominciare

1. Controlla lo stato di Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’identificativo attivo è diverso da quello ricevuto, segnala il cambio e fermati.
2. Aggiorna la copia di lavoro preservando le modifiche locali. Leggi [STATO.md](ricerca/STATO.md), [le convenzioni del motore](ricerca/README.md) e la tappa 3 del [piano](PROMPT_ALGORITMO.md). Questo incarico autorizza il passo successivo al riesame e ne delimita il contenuto.
3. Se `T03-02` è già consegnato, restituisci il link al commit e i risultati. Se è in corso riparti dalla prima verifica aperta.

## Unica modifica alla ricerca

Aggiungi una modalità UCI sperimentale separata, `SogliaConferma`, derivata da Soglia originale. Mantieni AlphaBeta predefinito, Soglia come controllo e PVS come riferimento. Lascia riproducibili le prove precedenti. Nessuna combinazione con U3, nessuna regolazione sul campione e nessun addestramento in questo incarico.

1. **Solo a profondità 4**, segui Soglia fino alla prima volta in cui interrogherebbe una rivale. Chiama A la favorita secondo le regole originali e B la rivale che il controllo sceglierebbe. Se il livello si chiude prima, non intervenire.
2. In quel solo momento conta le rivali ammissibili. Una rivale che precede A nello spareggio deve poter raggiungere `L(A)`, le altre devono poter raggiungere `L(A)+1`. Intervieni se restano almeno due rivali ammissibili, A ha già alzato il proprio limite inferiore con una risposta completa in questo livello e `L(A) < U(A)`. Se manca una condizione, prosegui con Soglia per tutto il livello.
3. Quando le condizioni valgono, prima di B chiedi una volta **«A vale almeno L(A)+1?»** con la consueta finestra unitaria. Se la risposta è positiva, aggiorna L con il valore restituito. Se è negativa, U deve scendere a L, dato che i valori sono interi. Usa i normali controlli sui limiti e tratta ogni contraddizione come errore.
4. Ricalcola la decisione con Soglia originale. B può anche essere ormai esclusa. Nessuna seconda conferma, neppure se cambia la favorita. Conserva gli effetti ordinari della domanda sulla tabella delle trasposizioni. Non cambiare precedenze, stima iniziale, trattamento dei reclami, valutatore, quiescenza, memoria o gestione del tempo. Azzera lo stato della variante a ogni `go`.

## Correttezza prima delle misure

- Aggiungi casi piccoli a d4 con conferma riuscita e fallita, verifica l’assenza di conferma con una sola rivale o con intervallo chiuso e copri lo spareggio. Usa minimax esaustivo con e senza TT per controllare mossa, intervalli e risposte. Per le condizioni difficili da raggiungere sulla scacchiera sono ammessi anche test diretti del selettore.
- Interrompi durante la conferma e verifica che resti disponibile la decisione completa di d3. Verifica anche il limite di una sola conferma, l’isolamento tra ricerche e l’assenza di nuove conferme agli altri livelli.
- Ricompila in Release e supera la suite completa. Sulle 320 FEN richiedi stessi nodi, mosse e intervalli fra Soglia e variante fino a d3. A d4 verifica con tracce separate il prefisso identico fino al punto di scelta, incluse soglie, risposte e visite. Quando la variante non interviene, richiedi identità per tutto il livello.
- A ogni profondità completata la mossa deve coincidere con quella di PVS e il punteggio PVS deve rientrare in entrambi gli intervalli. Verifica i riferimenti contro T03-01. Isola e correggi eventuali divergenze prima di interpretare i costi.

## Prova appaiata e criterio di decisione

Riusa il protocollo di T03-01 con `SogliaConferma` al posto di `SogliaU3`. Tutte le 320 FEN, 160 brevi e 160 lunghe, stesso eseguibile, un thread, TT da 120 MiB con generazione nuova, riscaldamento esterno e tre repliche appaiate con rotazione bilanciata dei tre metodi. Esegui `go depth 4`. Cronometra da `go` a `bestmove` includendo selezione e conferma. Tieni scritture e tracce diagnostiche fuori dai tempi.

**Misura primaria.** Usa le visite del solo quarto livello, cumulativo d4 meno cumulativo d3. Verifica la riproducibilità delle repliche e conta ogni FEN una volta, incluse quelle senza intervento. Calcola `100 × (Σ variante − Σ Soglia) / Σ Soglia` e l’intervallo al 95% con gli stessi 10.000 ricampionamenti appaiati per FEN di T03-01, ricalcolando il rapporto delle somme. Intervallo sotto zero significa risparmio, sopra zero aggravio, se include zero esito inconcludente.

**Costo pratico.** Riporta anche nodi cumulativi, tempi esterni totali, differenze appaiate, mediana, p95 e confronto con PVS. Distingui le posizioni migliorate, equivalenti e peggiorate. Raccomanda di estendere la prova solo se le verifiche sono superate, l’intervallo primario è interamente sotto zero e il tempo esterno totale osservato non aumenta rispetto a Soglia. Lascia comunque la modalità disattivata. Non dedurre Elo da queste misure.

## Quanto lavoro fa risparmiare la verifica?

Dividi il costo di Soglia a d4 in due parti usando le tracce. La prima comprende la visita della radice e tutte le domande che precedono la prima verifica di una rivale. La seconda va da quella verifica inclusa alla chiusura del livello. Se nessuna rivale viene interrogata, assegna tutto alla prima parte. Riporta la quota di visite di ciascuna parte sul totale e i motivi delle mancate attivazioni.

Per ogni FEN con intervento conserva separatamente i dati disponibili **prima** della scelta (A, B, intervalli, soglie, precedenze, numero di rivali e visite già spese) e gli esiti osservati **dopo**. Registra di quanto sale L, quante rivali escono subito e tre costi in visite.

- `C` è il costo residuo del controllo, inclusa la prima domanda a B.
- `Q` è il costo della sola conferma.
- `V` è il costo residuo della variante dopo la conferma.

Verifica per ogni coppia che `C − Q − V` coincida con le visite d4 risparmiate rispetto al controllo. Riepiloga conferme riuscite e fallite, risparmi netti, parità e aggravi. Mostra la FEN e le domande decisive per il maggior risparmio e il maggior aggravio, se presenti. Queste distinzioni servono alla diagnosi. Non usare l’esito futuro per decidere quando intervenire.

## Consegna su Git

Lavora in `ricerca/`. Conserva gli archivi storici e la possibilità di ricostruirne i riepiloghi. Documenta i comandi riproducibili e salva configurazione, semi, hash, misure grezze compresse, tracce, dati appaiati per FEN e rapporto in `ricerca/runs/<id>/`. Aggiorna `ricerca/STATO.md` con copertura, risultati, limiti e raccomandazione. Anche un esito negativo è valido. Se restano problemi o prove mancanti, documentali.

Crea un commit con `T03-02` e i soli file pertinenti. Lascia `ORCHESTRATORE.md` al direttore. Pubblica su `origin/main` senza forzare né sovrascrivere cambiamenti altrui. Verifica il commit remoto e restituisci il link con una breve sintesi. Se il push è impedito indica il motivo e dove si trova il lavoro.

**Fermati per il riesame.**
