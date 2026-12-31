# AUTO-01 · Confronti e criteri fissati prima della misura

Il [calcolo](../../auto01/verdetto.mjs) usa gli esiti convalidati dal banco, i tempi totali in nanosecondi della misura isolata sugli stessi 100 casi e il numero di anomalie. Si controllano gli ID in ordine numerico, le coppie a colori invertiti, le famiglie di ogni giro e l'identità delle aperture tra avversari. Una serie incompleta o incoerente interrompe il calcolo.

## Che cosa misura ogni serie

| Serie | Lato valutato | Avversario | Uso |
|---|---|---|---|
| Sviluppo | G1 | C | Descrizione delle partite da cui il programma sceglie le posizioni |
| Finale primaria | G2 | G1 | Progresso rispetto al genitore |
| Finale complessiva | G2 | C | Progresso rispetto alla partenza G0 |
| Controllo casuale | G2 | R | Contributo della scelta degli esempi rispetto al campionamento casuale |

Per ogni riga si contano vittorie, patte e sconfitte su 128 partite. Una vittoria vale un punto, una patta mezzo. La percentuale è 100 volte la somma dei punti divisa per il numero di partite. Gli stessi conteggi sono disponibili separatamente per il Bianco e il Nero. Gli esiti delle quattro serie rimangono distinti.

## Intervallo descrittivo al 95%

Ogni famiglia porta nel campione tutte le sue coppie, con entrambi i colori intatti. In sviluppo le otto famiglie hanno otto coppie ciascuna. In ciascun confronto finale le sedici famiglie hanno quattro coppie ciascuna. I totali di famiglia in mezzi punti bastano per calcolare ogni replica.

1. Si ordinano per nome ASCII le famiglie e si inizializza il [generatore Mulberry32 del banco](../../banco/piano.mjs) con seme 11050 all'inizio di ciascuna serie. I tre confronti finali usano quindi le stesse estrazioni.
2. In ciascuna delle 10.000 repliche si estrae con reinserimento un numero di famiglie pari al numero originale. Per ogni estrazione si moltiplica il numero pseudocasuale in [0, 1) per il numero di famiglie e si prende la parte intera come indice a partire da zero.
3. Si conserva l'istogramma dei totali in mezzi punti, da 0 a 256. Si leggono i valori ai ranghi 250 e 9.750 della serie ordinata in senso crescente, contando da uno e senza interpolazione. Si moltiplicano per 100 e si dividono per 256.
4. Si segnalano come degeneri gli intervalli con estremi identici. Le percentuali impiegate nelle decisioni precedono qualunque arrotondamento per la presentazione.

## Decisioni automatiche

- **G2 candidato a una futura conferma** solo se supera il 50% sia contro G1 sia contro C, le anomalie sono zero e il tempo isolato di G2 non supera il 110% del tempo di C. Il confronto esatto sui tempi è `10 × nsG2 ≤ 11 × nsC`. `costoRelativo` è la differenza dei tempi G2 e C divisa per il tempo di C.
- **Evidenza a favore della selezione autonoma** solo se le anomalie sono zero e l'intervallo contro R ha limite inferiore strettamente superiore al 50% e limite superiore maggiore dell'inferiore. Il verdetto sulla scelta degli esempi è distinto da quello sulla conservazione del candidato.
- L'intervallo che comprende il 50% o ha estremi uguali lascia il confronto inconcludente. La soglia di conservazione del candidato usa i punteggi osservati contro G1 e C e ammette che i relativi intervalli siano ancora inconcludenti. Un intervallo non degenere interamente sotto il 50% indica un segnale sfavorevole nel confronto considerato.

Nessun aggiornamento del modello dipende dalle prove finali. Le differenze a nodi fissati non stabiliscono la forza a parità di tempo. G0 resta disponibile in ogni caso.

## Verifica sintetica

`node --test ricerca/auto01/verdetto.test.mjs` controlla risultati per colore, allineamento delle aperture, integrità delle coppie, soglie, casi degeneri e due impronte di riferimento delle distribuzioni calcolate indipendentemente con aritmetica BigInt. I test assegnano soltanto esiti artificiali ai calendari preregistrati.
