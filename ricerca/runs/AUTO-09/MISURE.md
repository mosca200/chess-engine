# AUTO-09 · Misure e decisione

Protocollo fissato prima delle partite. Il ricalcolo usa i registri del torneo e la verifica della simultaneità. Una fase incompleta, un calendario incoerente o un errore di integrità bloccano il verdetto. Servono 1.728 ID distinti e conclusi, 144 radici in 24 famiglie da sei e tutte le dodici combinazioni di incontro e colore su ciascuna radice.

## Punti e incertezza

La misura primaria è il punteggio di R34 contro A. Seguono R34 contro C e contro M. Gli altri tre confronti completano il quadro. Il primo nome nella chiave riceve 1 per vittoria, ½ per patta e 0 per sconfitta. Ogni confronto vale 288 partite. Il 50% corrisponde a 144 punti.

- `esito.json` riporta vittorie, patte, sconfitte, punti e percentuali per confronto. `minimo` è il punteggio più basso di R34 nei suoi tre confronti.
- `famiglie.json` separa i risultati per famiglia e per colore del primo giocatore. In ogni confronto ci sono 12 partite per famiglia, sei col Bianco e sei col Nero.
- Per gli intervalli descrittivi al 95% si usa Mulberry32 del banco con seme 19081. Le 24 famiglie sono ordinate per nome con `sort()` di JavaScript. Ogni replica ne estrae 24 con reinserimento, conservando tutte le radici, i due colori e i sei confronti di ciascuna. Gli stessi indici danno i sei punteggi e, in quella replica, il minimo dei tre punteggi di R34. Si ripete 10.000 volte.
- Come in AUTO-08, `ic` contiene le percentuali ai ranghi 250 e 9.750 in ordine crescente, contando da uno. `includePareggio` comprende gli estremi. Gli intervalli descrivono la variabilità fra famiglie sul calendario studiato e non costituiscono un criterio di candidatura.

## R34 e M

`confronto.json` riporta lo scontro diretto, il totale dei tre incontri di ciascun giocatore e i due avversari comuni A e C separatamente. Ogni prospetto comprende anche le fasce di turno proprio fuori libro 1, 2–20, 21–40, 41–60 e 61 o più. Si azzera la storia delle modalità a ogni partita.

La quota di A è il numero di turni in A diviso per tutti i turni propri. La frequenza di cambio divide i passaggi A→C e C→A per tutte le transizioni fra turni propri consecutivi nella stessa partita. Si conta la transizione nella fascia di arrivo, anche ai confini. Al primo turno manca il denominatore dei cambi. I rapporti senza denominatore restano `null`. Si aggregano i conteggi prima di dividere.

`arresti` ed `estensioni` contano le azioni 0 e 2 nella traccia dell’allocatore. `sottoQuota` e `oltreQuota` contano i consumi effettivi inferiori o superiori a 262.144 nodi. `limiteProfonditaPrimaDelTetto` conta separatamente le ricerche finite al livello 128 prima del tetto deciso. Si usano i nodi addebitati, inclusi i riusi. Per ogni partita si prende il credito dopo l’ultimo turno, o zero se manca. Per fascia si sommano i saldi in ingresso e in uscita delle sole partite che la raggiungono. Il saldo in uscita comprende il credito riportato. Sommare le uscite delle diverse fasce conterebbe più volte lo stesso credito.

Gli scarti hanno segno M meno R34. La comparabilità si decide **solo sui totali dello scontro diretto**, prima di qualunque arrotondamento.

| Campo | Misura | Intervallo ammesso |
| --- | --- | --- |
| `quotaAPP` | Differenza nella quota di A in punti percentuali | da −5 a +5 |
| `cambiPP` | Differenza nella frequenza di cambio in punti percentuali | da −5 a +5 |
| `nodiPercento` | 100 × (nodi medi per turno di M / nodi medi per turno di R34 − 1) | da −5% a +5% |

I limiti sono inclusi e verificati con prodotti interi. Occorrono tutte e tre le misure entro tolleranza. Gli scarti nelle fasce, nel totale generale e contro gli avversari comuni servono a descrivere le differenze. Nessun parametro di M viene aggiornato.

## Sequenze contro C e coerenza della ricerca

`sequenze.json` appaia R34–C e A–C per radice e colore di R34 e A, per 288 coppie. Il dettaglio identifica entrambe le partite. Il prefisso comprende tutte le semimosse uguali fuori libro fino alla prima differenza esclusa. Si confrontano anche gli esiti finali. Le differenze di punti sono orientate da A verso R34. I riepiloghi mostrano quante coppie migliorano per ciascuno, anche per famiglia e colore.

- `modalitaDiversaMossaUguale` conta le semimosse del prefisso con modalità diversa a parità di mossa. `partiteConModalitaDiversaMossaUguale` conta una sola volta ogni coppia interessata.
- Alla prima mossa diversa, `divergenzeModalitaDiversa` include anche i casi in cui cambia il credito. `divergenzeEntrambeDifferenze` ne indica il sottoinsieme. `divergenzeCreditoDiverso` conta solo le prime divergenze a modalità uguale e credito iniziale diverso. Questi conteggi descrivono il punto di separazione senza attribuirgli l’esito.
- Su tutto il torneo si raggruppano le richieste per storia UCI completa, modalità e credito prima del turno, anche fra giocatori diversi. Per ogni gruppo si confrontano le risposte con la prima. Restano vincolanti posizione, opzioni, comando, mossa, nodi, saldo, traccia di A e tutte le righe UCI in ordine. Il confronto canonico del banco esclude i tempi `time`, la durata esterna `ns` e il picco di memoria `peakbytes` del processo. La dimensione della tabella di trasposizione resta vincolante. Il banco verifica separatamente ogni riuso contro la fonte originale.

## Verdetto

R34 rimane candidato da confermare solo se **supera 144 punti in ciascuno dei confronti contro A, C e M**, il controllo è comparabile, la campagna è completa e non risultano anomalie. Con M poco comparabile si sospende il giudizio sull’effetto della scelta contestuale. C-PVS resta stabile in ogni caso. Nessuna promozione, stima Elo o conclusione a parità di tempo.
