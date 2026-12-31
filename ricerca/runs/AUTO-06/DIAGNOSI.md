# AUTO-06 · Quando cambia la mossa

[Calcolo](../../auto06/diagnosi.mjs) · [Test sintetici](../../auto06/diagnosi.test.mjs) · [Controlli sui campioni](CONTROLLI.md) · [Misura originale](../AUTO-05/MISURE.md)

## Due confronti separati

Nei sei controlli di D, ogni riga confronta la variante selezionata e il suo genitore sulla storia ricostruita fino all'istante della decisione. Entrambi usano PVS. I bersagli sono la stima PVS dopo quattro semimosse e l'esito finale della partita del genitore. Resta fisso quel seguito anche quando la variante cambierebbe la prima mossa. Il confronto non osserva cosa sarebbe successo giocando la variante.

Il campione comune di R24 ha 372 turni su 12 partite. Il riferimento per valutazioni e mosse è C in PVS. La variante è D51 in PVS. I due bersagli restano quelli di R24. Si confrontano anche le mosse di AlphaBeta e SogliaConferma con gli stessi pesi di C. Il controllo è retrospettivo, dopo la scelta di D51, su famiglie già note. Si tiene separato dai sei cicli e dallo studio del selettore.

## Come si divide la riduzione dell'errore

`statiche` conta i cambi di valutazione in centesimi di pedone. `probabilita` conta le variazioni della logistica della valutazione divisa per 180, dal punto di vista del Bianco. Si distingue la saturazione numerica della logistica. `perStatica` incrocia il cambio in centesimi con il bilancio delle mosse. Si può scegliere una mossa diversa anche con lo stesso valore statico alla radice.

Per ogni turno si calcolano i due errori quadratici e la loro media per riferimento e variante. La riduzione è l'errore del riferimento meno quello della variante. Si usa il peso

```text
1 / (numero di famiglie × partite della famiglia × turni della partita)
```

Nel dettaglio per ID, `cpPrima` e `cpDopo` sono le valutazioni statiche, `probabilitaPrima` e `probabilitaDopo` le probabilità. `peso` è il coefficiente del turno nella media del proprio campione e `delta` contiene le riduzioni prima della ponderazione.

I conteggi riguardano il campione completo del ciclo. Per il riepilogo dei sei cicli il peso di un turno si divide ancora per sei, così ogni ciclo contribuisce in egual misura. I conteggi di righe, cambi, guadagni e regressioni sono invece somme semplici.

Per ciascuno di `seguito`, `esito` e `media`, si sommano separatamente le riduzioni pesate delle mosse uguali e delle mosse diverse. Si mantengono i denominatori originari anche nei sottogruppi. Le colonne sono quindi contributi in unità di errore quadratico medio. Sommate ricostruiscono la riduzione totale, anche in presenza di segni opposti. Si controllano sia l'additività sia la corrispondenza delle misure con il ricalcolo di AUTO-05, con tolleranza assoluta inferiore a 10⁻¹².

In `incrocio` si distinguono riduzione strettamente positiva, nulla o negativa per il singolo turno sui valori calcolati prima dell'arrotondamento. Ogni riga dell'incrocio contiene il bilancio delle mosse e il proprio contributo alla riduzione. Il numero di giudizi nel sottogruppo è `diverse`. I casi con la stessa mossa restano in `uguali`.

## Come si giudica un cambio

Rispetto alla mossa PVS di riferimento si usa il [giudice di AUTO-02](../../auto02/ricerca.mjs) sugli stessi figli distinti analizzati con C in PVS. Un segno positivo conta come guadagno, uno negativo come regressione. Il saldo è la differenza dei conteggi. Un confronto diretto fra due figli con prova si conta fra le dimostrazioni anche se è pari. In quel caso contribuisce anche al conteggio dei neutri. Un giudizio incerto pesa zero e rimane distinto dai neutri. Una mossa identica pesa zero e non implica correttezza.

Il giudice approfondisce con la stessa valutazione e lo stesso algoritmo di C in PVS. Può condividere gli errori del riferimento. Una stima favorevole non equivale a una dimostrazione o a un punto in partita. Le sfide di AUTO-05 confrontano su altre aperture la migliore di quattro varianti e il genitore. Il risultato finale di una sfida non viene assegnato alla prima divergenza.

## Sovrapposizioni sulle partite di R24

L'unità principale è la storia. Due metodi che propongono la stessa alternativa contano una volta nell'unione. Per ogni filtro `storie` conta almeno una corrispondenza e `figli` conta le distinte mosse corrispondenti entro ogni storia, sommate fra storie. I campi `soloAlphaBeta`, `soloSogliaConferma`, `entrambeStessa` ed `entrambeDiverse` sono disgiunti. `nessuna` è il complemento rispetto a tutte le 372 storie.

- `condivise` richiede che D51 cambi la mossa di C in PVS e che almeno una delle altre ricerche scelga esattamente quella nuova mossa. `guadagniCondivisi` e `regressioniCondivise` richiedono anche il rispettivo segno.
- `miglioriRicerche` conta i casi in cui almeno una ricerca alternativa migliora su C in PVS. `sfuggite` richiede inoltre che a D51 non risulti un guadagno, includendo i casi di mossa invariata, neutra, incerta o peggiore. Due sottoinsiemi isolano la mossa invariata e la regressione.
- `altreMigliori` considera tutte le mosse migliorative su C in PVS diverse da quella di D51. Può includere storie in cui D51 propone a sua volta un miglioramento. I confronti sono sempre contro C in PVS e non mettono in graduatoria due alternative entrambe migliori della base.
- `guadagniSoloRete` conta i casi in cui solo D51 migliora su C in PVS. `tutteUguali` richiede che tutte e quattro le proposte coincidano.
