# AUTO-09 · Strategie e controllo casuale

I dati congelati sono in [strategie.json](strategie.json). Il campo `genealogia` conserva la catena delle selezioni. In `strategie.M.righe` ogni riga pubblica i conteggi A e C per turno e modalità precedente. [Il codice](../../auto09/strategie.mjs) ricostruisce questi dati alla preparazione e al controllo offline.

## Origine dei giocatori

- **C** esegue PVS a quota fissa.
- **A** usa a ogni turno l’allocatore appreso di AUTO-03.
- **R34** viene dalla voce R di [finalisti.json](../AUTO-08/finalisti.json). L’[interprete di AUTO-08](../../auto08/interprete.cpp) legge il quinto campo della FEN, il numero di semimosse dall’ultima cattura o mossa di pedone. L’albero `["stasi",3,"A","C"]` sceglie A per 0, 1, 2 o 3 e C da 4 in poi. Il riferimento JavaScript ricontrolla la scelta.
- **M** estrae A o C una volta per turno proprio fuori libro. Quando estrae A, l’allocatore riceve la posizione corrente e il credito personale effettivo di M. Il saldo resta personale anche al cambio di modalità.

| Generazione di AUTO-08 | Percorso | Seme | Genitore a confronto | Selezione | Origine |
|---|---|---:|---|---|---|
| [1](../AUTO-08/gen1/selezione.json) | ER | 18011 | A | A | Genitore conservato |
| [2](../AUTO-08/gen2/selezione.json) | R | 18032 | A | R24 | Quarta proposta accettata |
| [3](../AUTO-08/gen3/selezione.json) | R | 18033 | R24 | R34 | Quarta proposta accettata |

Nel percorso R ogni proposta nasce da zero. R24 era il termine di confronto per la terza generazione. La verifica segue il genitore da una generazione all’altra e controlla per ogni scelta l’identità fra popolazione, strategie registrate e vincitore archiviato. Richiede che l’albero di R34 coincida anche con il finalista.

## Frequenze di M

La sola fonte delle sequenze sono i [registri UCI di gen3](../AUTO-08/gen3/uci) di AUTO-08. Si richiede una partita di R34 con ciascun colore per ognuna delle 24 aperture. Prima di contare le lettere si verificano l’ordine dei turni, l’impronta dell’albero di R34 e la conformità delle sue scelte. La funzione di conteggio riceve esclusivamente le 48 sequenze di modalità di R34. Ignora gli esiti e lascia fuori le finali.

I totali richiesti sono 2.749 turni, 1.992 scelte A, 757 C e 478 cambi su 2.701 transizioni interne alle partite. All’inizio di ogni partita la modalità precedente è assente. La prima riga richiede 45 A e 3 C. Per i turni successivi ci sono due righe per fascia, una dopo A e una dopo C. Conta il turno di **arrivo**. Per esempio, un passaggio da A al turno 20 a C al turno 21 incrementa la colonna C della riga 21–40 dopo A. Le altre fasce sono 2–20, 41–60 e 61 o più. Ogni riga deve avere almeno un’osservazione. Nessuna frequenza cambia durante il torneo.

## Riproduzione di una scelta

Si codifica in UTF-8, senza spazi o fine riga, il JSON compatto dell’elenco `["AUTO-09/M/v1",19011,apertura,colore,turno]`. L’apertura è l’indice da 1 a 144 della radice congelata. Il colore di M è `"bianco"` o `"nero"`. Il turno proprio fuori libro parte da 1. Le prime dodici cifre esadecimali dello SHA-256, lette nell’ordine scritto, danno l’intero senza segno `u48`. Per `["AUTO-09/M/v1",19011,1,"bianco",1]` vale 52706432938727.

Nella riga pertinente, con conteggi A e C, si sceglie A se e solo se `u48 × (A + C) < A × 2⁴⁸`. Il confronto usa interi esatti. La modalità precedente individua la riga e resta estranea al calcolo di `u48`. Non si ripete l’estrazione. Posizione, credito, avversario, esiti, processo e sessione sono assenti dalla chiave. A parità di radice e colore il prefisso comune deve così coincidere contro tutti gli avversari. Per riprendere bastano il numero dei turni propri registrati e l’ultima modalità.

I [test sintetici](../../auto09/strategie.test.mjs) controllano anche le soglie, la parità fra interpreti quando è presente il binario di AUTO-08, i conteggi al passaggio di fascia e la ripresa dei 288 flussi in ordine inverso.
