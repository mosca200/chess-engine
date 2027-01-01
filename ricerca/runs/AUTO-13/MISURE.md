# AUTO-13 · Criteri e misure della prova di forza

[Calendario](../../auto13/calendario.mjs) · [Ricalcolo](../../auto13/esito.mjs) · [Prove sintetiche](../../auto13/esito.test.mjs) · [Motore](MOTORE.md)

## Domande e campione

La primaria **N–C** verifica se il modello aggiornato con partite umane ed esperienza propria supera il riferimento C a parità di nodi. La serie **H–C** misura contro lo stesso riferimento il controllo aggiornato esclusivamente con partite umane. La serie **N–H** confronta direttamente i due aggiornamenti. I tre confronti condividono 144 radici, sei per ciascuna delle 24 famiglie. Ogni radice si gioca con i colori invertiti in ciascuna serie.

Con due modelli distinti si giocano 288 partite per serie, 864 in tutto. Le 96 partite autonome di N0 appartengono alla formazione e restano escluse dalle misure di forza. In caso di modelli identici si disputa la sola serie N–C. H–C ne riprende le stesse righe, lo scarto è nullo per costruzione e N–H rimane assente. Nessun punto aggiuntivo viene assegnato.

Le prove riportano vittorie, patte, sconfitte, punti e percentuale dal punto di vista del primo giocatore nella sigla. Un punto per vittoria, mezzo punto per patta, zero per sconfitta. La percentuale è 100 volte la somma dei punti divisa per il numero di partite. Il colore indica quello del primo giocatore.

## Appaiamento e intervalli

Le partite N–C e H–C si appaiano per radice e colore di N e H. Le 288 coppie includono tutte le sequenze identiche. Il confronto delle mosse si ferma alla prima differenza, con verifica della storia e della posizione correnti a ogni passo. Finché la storia è comune, C deve giocare la stessa mossa con gli stessi nodi, profondità e numero di cambi. Il denominatore delle divergenze è il totale dei turni propri delle due reti confrontati sulla stessa storia, contando una volta ogni coppia di turni e includendo quello della prima mossa diversa. Si conservano anche i punti di ciascuna partita, il primo scarto nelle mosse e i conteggi delle sequenze identiche e degli esiti uguali, migliori o peggiori per N.

La differenza appaiata in punti percentuali è 100 volte la somma dei punti di N meno quelli di H contro C, divisa per il numero di coppie. La parità è zero. Si verifica l’identità tra il calcolo per coppie e quello per serie.

Gli intervalli descrittivi al 95% usano 10.000 ricampionamenti con reinserimento, seme 23081 e [generatore del banco](../../banco/piano.mjs). A ogni replica si estraggono 24 indici dalla lista ordinata delle famiglie. La stessa estrazione vale per tutte le serie, i colori e la differenza appaiata. Ogni famiglia estratta conserva tutte le proprie radici, i due colori e tutti gli incontri. Punteggi percentuali e differenza sono ricalcolati all’interno di ogni replica. Gli estremi sono il 250° e il 9.750° valore in ordine crescente, con indici da uno. La procedura è identica nelle sintesi per colore. Le righe di ciascuna famiglia riportano i punteggi osservati.

## Decisione prima delle misure

- La candidatura di N a conferma indipendente richiede la prova completa e regolare e il limite inferiore di N–C strettamente superiore al 50%. C resta il riferimento. Nessuna promozione automatica.
- Il beneficio dell’esperienza propria viene attribuito in questa prova solo se completa e regolare, con limite inferiore di N–H sopra il 50% **e** limite inferiore della differenza appaiata contro C sopra zero. I due confronti restano visibili separatamente. La scelta richiede evidenza concorde su entrambi e non influisce sulla soglia di candidatura.
- Un intervallo che comprende la parità, anche in un estremo, lascia il confronto incerto. Un limite superiore inferiore al 50% indica una sconfitta del primo giocatore. Per la differenza appaiata un intervallo interamente negativo favorisce H. Nessuna inferenza di equivalenza da un esito incerto.

## Costo e stabilità delle mosse

I dati UCI riportano l’ultima profondità completata e quante volte la prima mossa cambia fra due livelli consecutivi completati nello stesso turno. Si contano sia i turni con almeno un cambio sia i cambi sul numero di confronti possibili fra livelli. Queste misure interne alla ricerca sono distinte dalla prima divergenza fra N e H a parità di storia.

La quota è 262.144 nodi a turno fuori libro, con arresto anticipato ammesso a profondità massima 128. Il costo logico comprende tutti i turni, riusi inclusi. I nodi fisici e il tempo fisico sommano solo le ricerche originali. Il tempo reale di ricerca è misurato dall’invio del comando fino alla risposta del processo. La media fisica lo divide per il numero delle ricerche effettive. La media logica ripete il tempo della fonte anche sui riusi. Un denominatore nullo produce `null`. La somma dei tempi dei processi paralleli è distinta dalla durata della campagna.

Il riepilogo conserva separatamente la spesa complessiva, quella per giocatore e quella per serie e giocatore. Nell’esperienza autonoma N0 gioca entrambi i colori e ogni turno è contato una sola volta. Tempi e velocità descrivono il costo osservato. Da un torneo a nodi fissati non si ricava la forza a parità di tempo.
