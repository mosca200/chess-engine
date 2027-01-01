# AUTO-07 · Calendario pilota

[Generatore](../../auto07/calendario.mjs) · [Test sintetici](../../auto07/calendario.test.mjs) · [Estensioni di AUTO-05](../../auto05/aperture.mjs) · [Simmetrie](../../replica/simmetrie.mjs)

## Famiglie e ordine

Per ciascuno dei calendari finali di AUTO-03, AUTO-04 e AUTO-05, in quest'ordine, si ordinano i nomi delle famiglie in ASCII e si scelgono le prime otto ammissibili. Si escludono le famiglie dello studio, della diagnosi statica e delle 1.760 storie di verifica. Servono per famiglia due titolari e due riserve. Le famiglie non sono nuove. Si usano radici nuove per un confronto pilota e si conservano le famiglie inedite per una possibile conferma. Nessuna selezione dipende da mosse preferite, punteggi o risultati delle vecchie finali.

Si usa il catalogo locale di 3.865 righe verificato dalle impronte del progetto. Per ogni famiglia si prendono le righe da 1 a 12 semimosse in ordine di lunghezza decrescente, mantenendo a parità l'ordine del catalogo. Si applicano le estensioni di AUTO-05 fino ad almeno otto semimosse e almeno due aggiunte oltre la fonte. La graduatoria delle mosse legali usa le frequenze delle risposte nel catalogo, poi le frequenze della mossa e infine l'ordine SAN. Per le prime due aggiunte si esplorano gli indici da 0 a 15 per somma crescente, poi per primo indice crescente. Si percorrono le fonti per ciascuna coppia di indici. Le aggiunte successive usano l'indice zero. La fonte deve essere il prefisso più lungo riconosciuto nel catalogo. Si scartano posizioni terminali e a mossa unica.

Si accettano le prime quattro linee valide per famiglia. Eventuali gruppi incompleti non vincolano i successivi. Le prime due linee sono titolari e le altre due riserve in ordine di generazione. Come in AUTO-05, un unico [mescolatore Fisher–Yates](../../qualita/base.mjs) con seme **17061** permuta le due titolari di ogni gruppo in ordine di accettazione. Poi lo stesso flusso permuta per ciascuno dei due giri i 24 nomi ordinati in ASCII, con una radice per famiglia per giro. Il calendario è comune ai due confronti e a tutti i semi di addestramento. Ogni radice produce quattro partite per seme, due per avversario a colori invertiti.

## Posizioni escluse

Il confronto usa la chiave canonica di simmetria a partire dalla FEN normalizzata da chess.js. Rimuove i contatori, conserva il tratto, i diritti di arrocco e l'eventuale en passant legale. Posizioni raggiunte in diverso ordine e posizioni simmetriche ammesse dal banco coincidono.

- Si verificano i manifesti di AUTO-03, AUTO-04, AUTO-05 e AUTO-06 e le impronte delle singole fonti lette. Si parte dall'indice delle posizioni fino ad AUTO-04 conservato in AUTO-05 e verificato anche per numero e impronta delle orbite.
- Si aggiungono tutti i cammini di libro di AUTO-05, comprese le riserve, le continuazioni delle partite fisiche e le rianalisi dei sei cicli con figli e risposte. Dai vecchi tornei si ricavano solo i nomi delle famiglie e l'indice di esclusione delle posizioni.
- Per AUTO-06 si includono le posizioni dei sette blocchi diagnostici e dello studio. Si rigiocano tutte le mosse proposte, comprese quelle unanimi, e le risposte delle rianalisi. Non si usano i giudizi come filtro.
- Per il nuovo sviluppo si includono i prefissi completi, le radici e i figli disponibili nei tre campioni. Per anticipare le nuove rianalisi si esclude anche ogni candidata raggiungibile in una o due semimosse legali da una qualunque delle 1.760 posizioni di verifica, indipendentemente dal seme e dalla mossa che sarà scelta.

L'ultimo controllo usa un filtro necessario prima di generare le mosse legali. Ciascun lato gioca al massimo una volta e può quindi aggiungere al massimo un pezzo su una casa nuova, oppure il re e la torre con un arrocco. Si considerano tutte le immagini della candidata con pedoni, che sono sempre presenti in queste linee di al massimo 14 tratti. Le sole esclusioni per raggiungibilità provengono dal rigioco legale e dall'uguaglianza delle orbite.

Si bloccano radici titolari o di riserva già viste nello storico o nello sviluppo e tutte le equivalenze fra le 96 radici. Una radice non può comparire come posizione intermedia della propria linea o di un'altra linea selezionata. I nuovi prefissi non possono attraversare radici del torneo AUTO-03 o delle fasi AUTO-04 e AUTO-05, comprese le relative riserve. Le prime mosse di libro possono essere comuni.

## Verifica al momento del gioco

Il piano in `aperture.json.gz` registra le fonti, l'ordine, le riserve, i nomi candidati, accettati ed esclusi, gli scarti, le firme e le intersezioni. Se mancano otto famiglie ammissibili per una fonte si documenta l'insufficienza e non si allentano i criteri.

A ogni seme si verificano anche le mosse effettivamente scelte nel nuovo sviluppo, con rigioco dei figli e delle eventuali risposte. Al primo seme una collisione può essere risolta solo con la prima riserva libera della stessa famiglia, prima del gioco. Il verbale registra ogni sostituzione. Se le riserve sono esaurite si registra l'impossibilità. Le repliche mantengono le 48 radici attive del primo seme. Un'eventuale collisione in una replica rende impossibile il confronto su quel calendario e non consente di scegliere aperture diverse.
