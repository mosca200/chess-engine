# P03-01 · Piano di apprendimento

## Campione e separazione

Il [programma](../../pilota/training.mjs) usa soltanto gli esiti regolari di S contro S. Il bersaglio è il risultato finale dal punto di vista del Bianco. Ogni esempio descrive una posizione. La mossa che segue non riceve un'etichetta.

1. Per l'addestramento servono esattamente gli ID 1–480. Per la validazione servono gli ID 481–600. Le partite arrivano dall'arbitro e vengono esaminate in ordine crescente di ID. Si ricostruiscono le posizioni da quella iniziale verificando legalità, radice, FEN finale ed esito. Una partita irregolare interrompe il calcolo.
2. Si considerano solo le posizioni raggiunte **dopo** una mossa fuori libro. Nell'ordine si scartano l'ultima posizione, quelle sotto scacco, le posizioni escluse e i duplicati. L'identità è l'[orbita](../../replica/simmetrie.mjs) della FEN normalizzata da chess.js 1.4.0, con turno, diritti d'arrocco ed eventuale presa en passant legale. I contatori restano nella FEN archiviata.
3. Le esclusioni comprendono l'[insieme delle posizioni di libro](../../pilota/aperture.mjs), inclusi i prefissi delle riserve. Per la validazione si aggiungono **tutte** le continuazioni dell'addestramento, comprese le posizioni scartate, sotto scacco e terminali. Il modello registra l'impronta di questa unione e la validazione ne richiede l'identità. In ciascuna fase si escludono le orbite già campionate nelle partite precedenti. Nella stessa partita vale la prima occorrenza ammessa per orbita.
4. Su `n` posizioni rimaste, in ordine di gioco, si prendono `k = min(12, n)` esempi. Per `j = 0, …, k−1` si usa l'indice a base zero `floor((2j+1) n / (2k))`. È il centro di ciascuna frazione del percorso ammissibile. Nessun sorteggio.
5. Il campione conserva storia UCI completa in `moves`, lunghezza del libro, esito e numero di scarti per motivo. Ogni riga indica la semimossa assoluta `ply`, la FEN raggiunta dopo le prime `ply` mosse, l'orbita, i termini, i punteggi e le due terne di probabilità. Le partite con zero esempi compaiono anche in `empty` con i conteggi delle esclusioni. Non entrano nelle medie. Se una fase intera fosse priva di esempi il calcolo sarebbe impossibile e il pilota segnalerebbe un errore tecnico.

## Valutatore e probabilità

I sette pesi interi di S sono `7 4 2 14 -2 4 100`. L'ordine è avanzamento dei pedoni, centralità del cavallo, centralità dell'alfiere, torre in settima, centralità del re sopra 1.800 punti di materiale non pedonale, centralità del re fino a 1.800 inclusi e percentuale del bonus dei passati. Ogni peso può variare tra zero e il doppio del proprio valore iniziale, estremi inclusi.

Per ogni FEN si ricalcolano in JavaScript il termine fisso e i sette fattori bianchi meno neri, indipendentemente dal tratto. L'ultimo è la differenza dei bonus dei passati in centipedoni. Si moltiplica questa differenza per la percentuale intera e si divide per 100 troncando verso zero una sola volta. Si sommano tutti i contributi e si limita il punteggio a ±28.000 centipedoni. In esecuzione `--features` della Release sperimentale verifica termine per termine ogni esempio, prima ai valori di base, poi con il file effettivo di C. Il processo di riscontro usa al massimo 60 secondi per lotto e 4 MiB di uscita. Un errore di confronto ferma la procedura.

Per vittoria bianca, patta e vittoria nera le probabilità sono `softmax(z, b, −z)` con `z = punteggio / scala`. La perdita per esempio è il logaritmo naturale negativo della probabilità dell'esito. Si sottrae il massimo dei tre argomenti prima di esponenziare e si calcola la perdita direttamente dai logit per evitare il logaritmo di zero. Si media prima nella partita, poi fra partite utilizzabili. Con `G` partite utilizzabili ciascuna ha peso `1/G` e ognuno dei suoi `k` esempi ha peso `1/(Gk)`.

## Una calibrazione e un solo candidato

La calibrazione minimizza la perdita di S sui soli dati di addestramento. È convessa in `a = 1/scala` e `b`. Gli intervalli chiusi sono `[1/65536, 1]` per a e `[−20, 20]` per b. Per ogni a si minimizza in b per bisezione della derivata. La derivata è la media ponderata della probabilità di patta meno il suo indicatore. Si minimizza poi in a con la stessa procedura, usando b ottimizzato a ogni passo. La derivata per esempio è `punteggio × (P(vittoria) − P(sconfitta) − y)`, con `y = +1, 0, −1`. Per ciascuna bisezione si sceglie l'estremo inferiore se la derivata è già non negativa, altrimenti il superiore se lì è ancora non positiva. Negli altri casi si dimezza 48 volte, aggiornando l'estremo superiore solo per derivata positiva, e si prende il punto medio.

Si mantengono scala e b fissi. Dalla base S si minimizza per coordinate la funzione

```text
J(w) = perdita di addestramento(w) + (1/960) × somma_j ((w[j] − S[j]) / S[j])²
```

La penalità quadratica equivale a mezza unità per uno spostamento pari al modulo iniziale di un singolo peso, divisa per le 480 partite previste. Per ogni coordinata, nell'ordine del file, si provano tutti gli interi ammessi dal più piccolo al più grande. Si parte dal valore corrente e si aggiorna la scelta solo se J scende di oltre `1e−12` rispetto alla migliore scelta fino a quel punto. I pesi sono già interi durante la valutazione. Non ci sono arrotondamenti successivi. Ci si ferma dopo un giro completo senza modifiche o dopo 40 giri. La traccia riporta i pesi e J dopo ogni giro. La ricerca è locale e non garantisce il minimo globale.

Il file di C è ASCII con intestazione `Andrea-P03-01-v1`, seconda riga di sette interi separati da uno spazio e LF a fine di entrambe le righe. Le impronte SHA-256 riguardano i byte del file dei pesi, il JSON compatto UTF-8 del campione e, per ogni insieme di esclusione, il JSON compatto dell'array di chiavi ordinato con `sort()`. Il modello riporta genitore, impronte, parametri, perdita, penalità e obiettivo. Dopo il congelamento di C si confrontano le perdite **senza penalità** sui medesimi esempi di validazione. Non si ricalibra e non si riottimizza. I pesi restano fissati per tutta la sfida, anche se coincidono con S o se la perdita aumenta.

## Prove controllate

Da radice, `node ricerca/pilota/test-training.mjs ricerca/build/motore.exe` verifica il calcolo con la Release. Omettendo il percorso si prova il ricalcolo offline. Quattro linee artificiali prefissate e le relative copie controllano i tre esiti, i filtri, la ripetizione, gli indici di campionamento, il peso uguale per partita, la separazione, l'invarianza all'ordine di arrivo e il rifiuto di dati alterati. Queste prove non richiedono ricerche di mosse e non entrano nel pilota.
