# AUTO-09 · Aperture e riserve

[Generatore](../../auto09/aperture.mjs) · [Test sintetici](../../auto09/aperture.test.mjs) · [Procedura di AUTO-08](../AUTO-08/APERTURE.md) · [Simmetrie](../../replica/simmetrie.mjs)

## Scelta prima della prima partita

Il torneo usa **144 radici comuni** a tutti i confronti, con entrambi i colori a ogni radice. Il piano comprende altre **144 riserve**, sei per famiglia. Tutte le aperture appartengono alla stessa fase. Il calendario resta fisso anche in caso di ripresa.

1. Si considerano nell'ordine le famiglie delle finali di AUTO-03, AUTO-04 e AUTO-05. Per ogni fonte si prendono le prime otto famiglie ammissibili in ordine ASCII. Occorrono famiglie note e distinte, esterne allo studio di AUTO-03 e ai tre campioni di AUTO-07. Anche le tre generazioni di AUTO-08 usano esclusivamente le otto famiglie dello studio. I calendari precedenti forniscono soltanto i nomi e le posizioni da escludere. Nessun risultato o giudizio entra nella scelta.
2. Per ogni famiglia si cercano le prime dodici linee ammissibili secondo la procedura di AUTO-08. Un unico [mescolatore Fisher–Yates](../../qualita/base.mjs) con seme **19061** permuta le prime sei. Le successive sei rimangono in ordine di accettazione come riserve. Dopo la selezione si eseguono sei giri. A ogni giro si rimescola con lo stesso flusso la lista delle 24 famiglie ordinata per nome e si usa la successiva titolare di ciascuna.
3. Per una famiglia insufficiente si documenta il numero raggiunto e si passa alla successiva della stessa fonte. Le scelte provvisorie del gruppo incompleto vengono scartate. Se una fonte non offre otto gruppi completi, il generatore restituisce il motivo e un calendario vuoto. Le nove famiglie inedite del catalogo corto restano escluse. Si verificano anche i loro nomi contro il verbale di AUTO-08.

## Generazione delle linee

Il [catalogo locale](../../conferma/aperture.mjs) contiene 3.865 righe. Le fonti da una a dodici semimosse della stessa famiglia vengono considerate per lunghezza decrescente, poi in ordine di catalogo. Si aggiungono almeno due semimosse fino a raggiungere almeno otto semimosse complessive. A ogni passo si ordinano le mosse legali per frequenza decrescente nel catalogo come risposta all'ultima mossa, poi per frequenza decrescente per il colore al tratto e infine per SAN crescente.

Si provano le 256 coppie di indici da 0 a 15 per le prime due aggiunte, in ordine di somma crescente, poi di primo indice crescente. Per ogni coppia si scorrono le fonti della famiglia fino a completare il gruppo o a esaurirle. Le eventuali aggiunte successive usano l'indice zero. La fonte deve rimanere il prefisso di catalogo più lungo. Si scartano le estensioni impossibili, le posizioni terminali e quelle con un'unica scelta legale.

## Esclusioni e riproducibilità

Si verificano le impronte SHA-256 dei manifesti e dei file utilizzati. Fino ad AUTO-07 si ricostruisce l'intero indice secondo AUTO-08, compresi l'indice fino ad AUTO-04, le rianalisi, le proposte e risposte, i percorsi di studio, i libri con riserve e le continuazioni. Il riepilogo completo deve coincidere con il [controllo congelato](../AUTO-08/controlli.json) di 699.846 orbite. Include le 5.920 storie impiegate da AUTO-08 per il comportamento, con tutti i loro prefissi.

Per AUTO-08 si rigiocano le 120 titolari e le 120 riserve, verificando FEN e impronte delle radici e dei prefissi. Prima di ogni fase si ricostruisce il suo calendario attivo, comprese le eventuali sostituzioni in base alle posizioni già raggiunte. Si confrontano le aperture di ciascuna partita con quel calendario e si rigiocano le risposte UCI fino alla FEN finale. I totali di controllo provengono dal [verbale di AUTO-08](../AUTO-08/VERIFICHE.md).

| Fase | Titolari | Riserve | Partite | Semimosse fuori libro |
| --- | ---: | ---: | ---: | ---: |
| Generazione 1 | 24 | 24 | 240 | 27.219 |
| Generazione 2 | 24 | 24 | 432 | 53.525 |
| Generazione 3 | 24 | 24 | 480 | 53.640 |
| Finale | 48 | 48 | 384 | 45.811 |
| Totale | 120 | 120 | 1.536 | 180.195 |

La chiave di ogni posizione è l'orbita della FEN normalizzata da chess.js. Tratto, diritti di arrocco ed en passant legalmente disponibile fanno parte della chiave. I contatori vengono ignorati. Trasposizioni e simmetrie ammesse dal banco coincidono.

Le 288 nuove radici, riserve comprese, devono avere orbite distinte, esterne all'indice storico e a tutti i nuovi prefissi. Un nuovo prefisso non può attraversare una radice del torneo di AUTO-03 o delle fasi di AUTO-04, AUTO-05, AUTO-07 e AUTO-08, riserve incluse. I tratti iniziali di libro possono essere condivisi. Il verbale conserva conteggi, impronte degli insiemi, scarti e intersezioni. Le continuazioni del nuovo torneo non cambiano il calendario già congelato.
