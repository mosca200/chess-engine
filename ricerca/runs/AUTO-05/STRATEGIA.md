# AUTO-05 · Come Andrea sceglie le esperienze e le correzioni

[Implementazione](../../auto05/strategia.mjs) · [Test sintetici](../../auto05/strategia.test.mjs)

Le due memorie sono separate. Ciascuna mantiene i campioni e le rianalisi dei propri studi, identificati da ciclo, genitore, partita e semimossa. Un rifiuto lascia disponibili sia lo studio sia i riscontri di tutte e quattro le ipotesi. Dal controllo e dalle sfide si riportano soltanto misure aggregate. In partita il motore riceve i pesi congelati e la storia fino alla mossa da giocare.

## Prima della rianalisi

Il programma calcola in ogni studio due mediane, una sul divario assoluto fra previsione statica e PVS e una sull'oscillazione in centesimi di pedone fra gli ultimi due livelli. Per il divario usa probabilità orientate al Bianco, con la logistica di AUTO-04 e divisore 180. Somma 2 se il divario supera la mediana e 1 se l'oscillazione supera la sua. Le celle da 0 a 3 descrivono condizioni relative al genitore di origine.

Per stimare la probabilità di trovare una rivale migliore, D suddivide ancora ogni cella secondo il calo della stima PVS dopo quattro semimosse dalla parte di chi deve muovere. Somma 4 al codice se il calo supera 0,05. Per ogni classe, tra le N rianalisi precedenti conta S giudizi favorevoli alla rivale secondo il [giudice](../../auto02/ricerca.mjs) di AUTO-02. La media è q = (S+1)/(N+25), con deviazione standard u = √(q(1−q)/(N+26)). La somma delle q sulle scelte fornisce la previsione del numero di rivali migliori. La frequenza riguarda i casi scelti e include nel denominatore anche i casi incerti. Una stima favorevole può rivelarsi errata.

La priorità di D somma cinque contributi.

- q + 0,7 u, per dare spazio anche alle classi poco esplorate.
- 0,35 volte il calo positivo della stima PVS.
- 0,06 volte il divario assoluto e 0,04 volte l'oscillazione divisa per 100 e limitata a 1.
- L'utilità pregressa della cella. Per ciascuna precedente proposta mirata alla cella si prende la riduzione relativa dell'errore nel controllo troncata a ±0,10. Per le ipotesi provate in partita si aggiunge 0,03 × (punti/32 − 0,5). Si divide la somma per il numero di proposte mirate più due.
- Una penalità di 0,015 per ogni riga della stessa partita che la precede nella graduatoria senza penalità.

Si prendono le prime 128 storie distinte. La permutazione xorshift32 con seme 15010 + 100 i, dove i è il ciclo da 1 a 6, risolve i pari merito. R prende direttamente le prime 128 della permutazione uniforme senza reinserimento. Registra le stesse statistiche per diagnosi. Prima delle rianalisi si salvano anche le scelte che si otterrebbero azzerando i conteggi delle rianalisi precedenti e l'utilità passata sullo stesso campione corrente.

## Spazio delle ipotesi

Le scelte riguardano il gruppo da privilegiare, il segnale da apprendere e la frazione di correzione. Si incrociano fino a cinque gruppi, tre segnali e tre frazioni, per un massimo di 45 combinazioni distinte.

- Ciascuna cella coperta da almeno tre partite della memoria può ricevere un peso moltiplicato per 2,5. Il gruppo 4 dà lo stesso rilievo a tutte le celle.
- Per le posizioni ordinarie si usa una quota di esito e si divide il resto fra PVS corrente e PVS dopo quattro semimosse. Per i figli la componente di ricerca viene dalla rianalisi. La rivale ha quota di esito zero. I figli mantengono il gruppo della storia d'origine.
- Le frazioni di correzione sono 10%, 25% e 50%.

| Segnale | Quota esito | Quota corrente nella componente PVS | Peso di un figlio stabile |
|---|---:|---:|---:|
| seguito | 0% | 25% | 1 |
| misto | 45% | 10% | 1 |
| profondo | 10% | 65% | 4 |

Si ricalcola la stima statica del genitore corrente per tutte le posizioni della memoria. Alla stima si aggiunge la frazione scelta dello scarto dal bersaglio, dopo aver limitato lo scarto a ±0,35. Nello scarto, il contributo di ricerca dei genitori precedenti è ridotto al 70%, lasciando intatta la componente dell'esito. Una prova diretta usa integralmente il valore dimostrato.

Ogni orbita di posizioni contribuisce una volta. Se una rianalisi raggiunge una posizione ordinaria di un'altra partita, si conserva la partita titolare. Entro questi vincoli la precedenza va a prove, figli stabili, posizioni ordinarie e infine figli instabili. A pari priorità prevale il primo ingresso. Il peso di base vale 1 per le posizioni ordinarie, 0,25 per i figli instabili e segue la tabella per gli altri figli. Si normalizzano i pesi a somma uno entro ogni partita dopo aver applicato l'enfasi di gruppo. Il riuso integrale dello studio, l'ancoraggio al genitore e la penalità di deriva durante i 120 passi fissi limitano la perdita delle capacità precedenti.

## Come D stima il trasferimento

**Anteprima sul solo studio.** Per ciascuna combinazione il programma simula quanto potrebbe aiutare una correzione di calibrazione. La stima statica del genitore corrente, orientata al giocatore di turno, individua una delle cinque fasce di ampiezza 0,2. A turno si esclude una partita intera. In ogni fascia si sommano gli scarti dei bersagli rispetto al genitore, orientati al tratto e pesati come nell'addestramento sulle altre partite. La correzione simulata è metà della somma divisa per il peso della fascia più due. Si riporta il risultato dalla parte del Bianco e lo si limita fra zero e uno. Si confrontano i due errori quadratici sulle posizioni ordinarie della partita esclusa, prima e dopo la correzione. La riduzione relativa delle medie tra partite è l'anteprima A. Per ogni riduzione relativa si divide la differenza fra prima e dopo per il massimo fra 0,001 e il valore prima. Questa approssimazione serve a ordinare le ipotesi prima di addestrare la rete.

**Correzione dai controlli precedenti.** Per ogni ipotesi provata si conserva la riduzione relativa effettiva nel controllo. D apprende la differenza fra questa misura e l'anteprima A registrata a suo tempo, troncata a ±0,15, con regressione ridge. Per due ricette, g, s e c valgono 1 se coincidono rispettivamente gruppo, segnale e frazione, 0 altrimenti. La somiglianza K è 0,25 + 0,5 g + 0,75 s + 0,5 c + 0,25 (gs + gc + sc + gsc). Si usa la matrice B = K + I sulle ricette osservate. Per una nuova ricetta x, k contiene le somiglianze con queste ricette. La previsione di riduzione relativa nel controllo è A + kᵀ B⁻¹ y, dove y raccoglie le differenze osservate. Prima di ogni riscontro il secondo termine vale zero.

**Scelta e incertezza.** Il merito aggiunge alla previsione 0,03 volte una seconda stima ridge di punti/32 − 0,5, costruita solo sulle ipotesi andate in sfida. L'indice di incertezza è 0,01 √(K(x,x) − kᵀ B⁻¹ k). D prende il massimo merito, poi la massima incertezza, poi due volte il massimo della somma di merito e incertezza. Dopo ciascuna scelta la ricetta esce dall'insieme disponibile e si aggiorna la sola incertezza includendo la ricetta fra quelle sondate. Questa regola favorisce alternative diverse. L'indice serve all'esplorazione e non misura la significatività dei risultati.

Una permutazione xorshift32 con seme 15020 + 100 i risolve i pari merito. R estrae uniformemente le prime quattro combinazioni della stessa permutazione sul proprio spazio ammissibile. I semi di ottimizzazione sono 15040 + 100 i + j per entrambi i percorsi, con j da 1 a 4.

**Confronto senza riscontro.** A parità di pesi, esempi cumulativi, rianalisi effettive e semi si ripete la scelta senza i dati dei controlli e delle sfide precedenti. Si registrano le ipotesi alternative, il numero di combinazioni sostituite e il numero di posti cambiati, compreso l'eventuale riordino fra semi. Le sole otto reti effettive passano all'addestramento. Il confronto isola l'effetto sul processo di scelta nel ciclo corrente. Non misura come si sarebbe evoluto un terzo percorso.
