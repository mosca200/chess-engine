# AUTO-05 · Trasferimento, decisioni e prova separata

[Selezione e confronti](../../auto05/esito.mjs) · [Tempo isolato](../../auto05/costo.mjs) · [Prove sintetiche](../../auto05/esito.test.mjs)

## Errore di studio e di controllo

La metrica si riferisce allo studio **del ciclo corrente** e al controllo successivo. Si calcola sui turni ordinari del genitore contro sé stesso, con entrambi i colori. Si escludono gli esempi aggiunti dalle rianalisi. La procedura di [campionamento](../../auto04/diagnosi.mjs) è la stessa per tutte le versioni confrontate. Richiede almeno due livelli terminati, valore PVS corrente in modulo sotto 28.001 e una stima PVS dopo quattro semimosse. Si filtrano le orbite escluse e ripetute. Nello studio si richiede anche una rivale ammissibile. Si prendono fino a 16 turni per colore e partita dopo permutazione xorshift32. Per il ciclo i da 1 a 6, la base è 20.000 + 1.000 i nello studio e 30.000 + 1.000 i nel controllo. Si somma il doppio dell'ID della partita e uno per il Nero.

Per una valutazione in centesimi di pedone dal punto di vista del Bianco, la previsione è la logistica del valore diviso per 180. Si confrontano la previsione statica del genitore e quelle delle quattro varianti congelate sugli stessi turni. I bersagli sono la previsione PVS del genitore dopo quattro semimosse e il risultato del Bianco (1, ½ o 0). Per ciascun bersaglio si mediano gli scarti quadratici prima entro partita, poi fra partite della stessa famiglia, infine fra famiglie. L'errore usato nella scelta è la semisomma dei due errori risultanti.

Le partite prive di turni ammissibili restano nel conteggio delle partite e sono elencate in `vuote`. Non si imputano valori né si estraggono sostitute. Si mediano solo partite e famiglie misurabili. Se manca un'intera famiglia di controllo, elencata in `escluse`, si disputa comunque la sfida della variante scelta ma si mantiene il genitore. Il campione complessivo deve essere misurabile.

Ogni variazione `delta` è l'errore del genitore meno quello della variante. Un numero positivo indica un miglioramento. La variazione `relativo` divide il delta per l'errore del genitore con denominatore minimo di 0,001. La selezione minimizza l'errore di controllo senza arrotondare. A parità prevale il nome di variante lessicograficamente minore. L'errore sullo studio è descrittivo.

## Sfida e genealogia

Su 16 radici la variante selezionata affronta il genitore con entrambi i colori, anche quando il controllo è sfavorevole. Si verificano le quattro famiglie da quattro coppie, gli avversari e la corrispondenza delle aperture. Vittoria, patta e sconfitta valgono 1, ½ e 0. Si cambia genitore solo con verifica tecnica superata, controllo completo per famiglia, errore strettamente inferiore, oltre 16 punti su 32 e impronta SHA-256 dei pesi assente dalla propria linea di genitori. Il riepilogo conserva anche i motivi di ogni rifiuto. Il riscontro destinato alle proposte successive usa solo aggregati del controllo e delle sfide.

## Tempo isolato

Prima della prima rianalisi si fissano 60 storie comuni dal primo studio con C. Si escludono turni già arrivati a 128 livelli e si permutano le partite con xorshift32 e seme 15071. Si prende un turno per partita a rotazione, nell'ordine campionato, fino a 60. Si enumerano C, ultimo D, ultimo R ed eventuale predecessore P di D, omettendo le ripetizioni per impronta dei pesi. Se rimane solo C si misura la sola base.

Per una, due, tre o quattro versioni distinte si usano rispettivamente le sequenze di indici 0, 01, 012 e 0132. Alla storia i, numerata da zero, si aggiunge i a ogni indice modulo il numero delle versioni. Per tre versioni si inverte inoltre l'ordine nelle ultime tre storie di ogni blocco di sei. Ogni versione occupa ciascun posto lo stesso numero di volte e precede immediatamente ciascuna altra versione con la stessa frequenza entro storia.

Dopo una ricerca di riscaldamento dalla posizione iniziale per versione e sessione, si esegue una sola ricerca alla volta con TT rinnovata. Si controllano la storia, la legalità, i 262.144 nodi effettivi e l'ordine delle finestre temporali. Si contano le tracce diverse da C per mossa, valutazione o nodi di un livello. Ogni discendente deve presentare almeno una differenza. Per ogni versione si sommano tutti i tempi da `go` a `bestmove` senza escludere estremi. Il rapporto con C usa le somme sulle medesime 60 storie. Ogni ricerca conclusa è salvata prima della successiva.

## Finale e criteri

Si verificano in ordine D–C, D–P se D è cambiato, D–R e R–C. Le identità sono confrontate tramite le impronte dei pesi. Si saltano avversari identici. Quando una coppia è già prevista si riusa la stessa serie, leggendo i risultati dal punto di vista corretto anche se la richiesta inverte i ruoli. Ogni voce indica la fonte o il motivo di esclusione. Se D e R sono C la finale rimane chiusa e il verdetto è negativo.

Per ogni coppia distinta si usano le stesse 50 radici, cinque per famiglia, a colori invertiti. Il riepilogo verifica l'identità delle aperture. Per il ricampionamento si ordinano alfabeticamente le dieci famiglie. Con Mulberry32 e seme 15081 si eseguono 10.000 repliche di dieci estrazioni uniformi con reinserimento. Ciascuna estrazione conserva insieme tutti i confronti e tutte le coppie della famiglia. Gli estremi descrittivi al 95% sono le percentuali ai ranghi 250 e 9.750, a partire da uno.

D resta candidato solo con almeno due cambi effettivi, oltre 50 punti su 100 sia contro C sia contro P, tempo isolato entro il 110% di C e controlli superati. Il criterio separato per il vantaggio su R richiede un cambio di D e un intervallo D–R non degenere con limite inferiore oltre il 50%. Un solo percorso per metodo limita la generalizzazione. Nessuna promozione, stima Elo o conclusione a parità di tempo.
