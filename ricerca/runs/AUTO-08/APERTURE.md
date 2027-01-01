# AUTO-08 · Calendari e riserve

[Generatore](../../auto08/aperture.mjs) · [Test sintetici](../../auto08/aperture.test.mjs) · [Metodo di AUTO-07](../AUTO-07/CALENDARIO.md) · [Simmetrie](../../replica/simmetrie.mjs)

## Ordine fissato prima del gioco

Il seme **18061** alimenta un solo [mescolatore Fisher–Yates](../../qualita/base.mjs). I candidati provengono dal catalogo locale di 3.865 righe. Nomi e posizioni delle vecchie finali servono a identificare le famiglie e a costruire le esclusioni. La generazione delle aperture ignora punteggi, giudizi e vincitori.

| Fase | Famiglie | Radici per famiglia | Riserve per famiglia | Totale titolari |
| --- | ---: | ---: | ---: | ---: |
| Generazione 1 | 8 | 3 | 3 | 24 |
| Generazione 2 | 8 | 3 | 3 | 24 |
| Generazione 3 | 8 | 3 | 3 | 24 |
| Finale | 24 | 2 | 2 | 48 |

1. Si prendono in ordine ASCII le otto famiglie delle 5.920 storie di apprendimento di AUTO-03. Si controlla che il campione corrisponda, nello stesso ordine, a quello di AUTO-06. Per ogni famiglia si cercano le prime 18 linee ammissibili. Si mescolano le prime nove e si assegnano in blocchi di tre alle generazioni. Le altre nove servono da riserve, tre per generazione in ordine di accettazione.
2. Si percorrono le tre generazioni in ordine. Per ciascuno dei tre giri di ogni generazione si mescola a partire dall'ordine ASCII la lista delle otto famiglie. Ogni giro prende la successiva titolare per famiglia. Tutte le strategie di quella generazione condividono il calendario e giocano a colori invertiti.
3. Per la finale si esaminano nell'ordine le famiglie dei calendari finali di AUTO-03, AUTO-04 e AUTO-05. Per ogni fonte si prendono in ordine ASCII le prime otto ammissibili, esterne allo studio e ai tre campioni di AUTO-07. Si accettano solo famiglie note e distinte. Per ciascuna servono quattro linee. Le prime due si mescolano nello stesso flusso casuale già usato per lo studio. Le altre due sono riserve nell'ordine di accettazione. I due giri finali mescolano ciascuno le 24 famiglie a partire dall'ordine ASCII. Tutti i confronti finali condividono le 48 radici attive a colori invertiti.

## Estensioni e controlli

Per famiglia si percorrono le fonti da una a dodici semimosse, dalle più lunghe alle più corte e a parità nell'ordine del catalogo. Si aggiungono almeno due mosse fino ad almeno otto semimosse totali. Le mosse legali sono ordinate per frequenza decrescente nel catalogo come risposta all'ultima mossa, poi per frequenza per il lato al tratto e infine per SAN crescente. Per le prime due aggiunte si provano coppie di indici da 0 a 15 per somma crescente, poi per primo indice crescente. Si percorrono tutte le fonti per ogni coppia. Le aggiunte successive usano l'indice zero. La fonte deve restare il prefisso più lungo riconosciuto nel catalogo. Si scartano linee impossibili, posizioni terminali e posizioni con un'unica scelta legale. Le scelte di un gruppo incompleto non vincolano i successivi.

Si verificano le impronte SHA-256 dei manifesti di AUTO-03 fino ad AUTO-07 e di ogni file storico utilizzato. L'indice di esclusione conserva l'orbita di ogni posizione, calcolata dalla FEN normalizzata da chess.js. Tratto, diritti di arrocco ed en passant legalmente disponibile fanno parte della chiave. I contatori vengono ignorati. Trasposizioni e simmetrie ammesse dal banco coincidono.

- Si parte dall'indice fino ad AUTO-04 conservato in AUTO-05. Per AUTO-05 si rigiocano tutte le linee di libro, incluse le riserve, le continuazioni delle partite e le mosse delle rianalisi con le relative risposte.
- Per AUTO-06 si includono i sette blocchi diagnostici e lo studio con tutte le proposte, anche unanimi, e le risposte disponibili. Numero e impronta delle orbite accumulate devono coincidere con il controllo di AUTO-07.
- Per AUTO-07 si includono i percorsi di studio, diagnosi e verifica, i figli, le proposte e le risposte registrate nei tre semi. Si rigiocano le 96 linee di libro, riserve comprese, e le continuazioni delle 576 partite. Si verificano anche le impronte delle orbite di sviluppo e di verifica.
- Per il comportamento si proteggono tutte le 5.920 storie di studio e i loro prefissi, qualunque sia il sottoinsieme adottato per misurare la diversità.
- Le 120 titolari e le 120 riserve devono avere orbite distinte, esterne all'indice di esclusione e a tutti i nuovi prefissi. I nuovi prefissi non possono attraversare le radici del torneo AUTO-03 o delle fasi di AUTO-04, AUTO-05 e AUTO-07, incluse le riserve. Sono ammessi tratti iniziali di libro in comune. Si controlla che le nove famiglie inedite del catalogo corto restino disponibili.

## Apertura di una fase

Prima di giocare una fase si confrontano le sue radici con tutte le orbite delle continuazioni giocate nelle fasi precedenti di AUTO-08. Se una titolare è già stata attraversata, nell'ordine del calendario si prende la prima riserva libera della stessa famiglia e fase. Si saltano le riserve già attraversate o assegnate. Il verbale conserva il numero e l'impronta delle orbite precedenti, le sostituzioni e il controllo finale delle intersezioni. Le riserve restano assegnate alla loro fase. Una ripresa ricostruisce le stesse scelte.

Se una famiglia di studio è insufficiente, se una fonte finale non offre otto gruppi completi o se le riserve sono esaurite, si registra il limite e si lascia vuoto il calendario attivo della fase interessata. I criteri restano fissi.
