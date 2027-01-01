# AUTO-02 · Saldo sul campione di verifica

[Calcolo](../../auto02/statistiche.mjs) · [Test](../../auto02/statistiche.test.mjs) · [Regola di astensione e controllo fisso](MODELLO.md)

Il calcolo finale richiede la conclusione della campagna senza anomalie e la disponibilità dei tempi isolati. In caso di arresto anticipato non si estrapola un verdetto dai primi esempi.

## Unità e confronti

Ogni decisione campionata occupa una riga. La stessa storia fornisce il riferimento PVS, il risultato del selettore e quello del controllo fisso scelto sulla validazione. Le 192 partite C contro C servono a generare le posizioni. Il risultato di queste partite non interviene nella misura.

Per ciascuna alternativa il confronto con la scelta di PVS vale +1 in caso di miglioramento, −1 in caso di peggioramento e 0 negli altri casi. Il denominatore comprende sempre tutte le decisioni, incluse astensioni, scadenze, scelte invariate e stime incerte. Il saldo per 100 è cento volte la somma dei risultati divisa per il numero di decisioni. Per costruzione PVS ha saldo zero.

La differenza appaiata usa il risultato del selettore meno quello del controllo **nella stessa storia**. Il contributo può variare da −2 a +2. Nel riepilogo `coppie` ha righe per il selettore e colonne per il controllo, ordinate per valori −1, 0, +1. Sono registrati sia i totali sia i dati per famiglia.

## Incertezza

Le famiglie sono ordinate per nome con `Array.sort()`. Il generatore [Mulberry32](../../banco/piano.mjs) parte dal seme 12044. In ciascuna delle 10.000 repliche si estraggono con reinserimento tante famiglie quante sono quelle osservate, con probabilità uniforme. Ogni estrazione porta con sé **tutte** le storie della famiglia, con i due risultati appaiati. I saldi e la differenza sono ricalcolati sul numero effettivo di decisioni della replica, che può variare. In questo modo le aperture della stessa famiglia rimangono insieme e le due alternative condividono esattamente lo stesso campione.

Gli estremi descrittivi al 95% sono i valori di rango 250 e 9.750 in ordine crescente, con primo rango 1 e senza interpolazione. `pareggioPossibile` indica che l'intervallo include lo zero, estremi compresi. Per il selettore lo zero rappresenta il pareggio rispetto a PVS. Per la differenza rappresenta il pareggio con il controllo fisso. Con poche famiglie l'incertezza può essere ampia e gli intervalli possono anche degenerare.

## Criterio

A verifiche tecniche superate, `promettente` richiede congiuntamente un saldo del selettore strettamente positivo, una differenza appaiata strettamente positiva e un rapporto fra tempi isolati totali del selettore attivo e di C al massimo pari a 1,10. Le soglie si applicano senza arrotondare i valori. Il giudizio descrittivo sull'incertezza resta separato da questa decisione. La misura riguarda le scelte a parità di nodi e non fornisce una stima Elo o di forza a tempo uguale.
