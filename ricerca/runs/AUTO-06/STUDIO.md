# AUTO-06 · Studio delle tre ricerche

## Campione fissato prima delle misure

[Il codice di studio](../../auto06/studio.mjs) controlla lo SHA-256 del [campione di sviluppo di AUTO-03](../AUTO-03/sviluppo/campione.json.gz) (`0112c0ead6a6034c2e94263ac8d731abc79e2780ac6237bc274138b61ca45006`). L'archivio contiene entrambe le partizioni. All'apertura si estraggono solo le righe con `validazione === false`. Si mantengono le 5.920 storie delle 370 partite di apprendimento in otto famiglie, nell'ordine degli ID d'origine, con prefisso `S/`. Le due famiglie riservate alla verifica restano escluse.

Per ogni partita si rigioca dalla posizione iniziale la storia più lunga. A ogni semimossa campionata devono coincidere il prefisso completo prima della scelta, il numero di semimossa e la FEN con i contatori. Si ricalcolano le [orbite per simmetria](../../replica/simmetrie.mjs) e se ne richiede l'unicità.

Per l'eventuale misura del costo si ordinano lessicograficamente le famiglie e si usa [la permutazione di AUTO-01](../../auto01/comune.mjs) (Fisher–Yates con xorshift32) sulle storie di ciascuna famiglia in ordine di ID. Si prendono le prime 15 per famiglia con seme `16031 + 100*i`, per `i` da 0 a 7. Si permutano i 120 ID così concatenati con seme 16831. Il campione si determina prima di conoscere le mosse.

## Confronto appaiato

C gioca in PVS, AlphaBeta e SogliaConferma dalle medesime storie con 262.144 nodi a ricerca, un thread, TT nuova da 120 MiB e ponder spento. Per confrontare tempi effettivamente misurati si esegue anche PVS da zero. Si evitano così il riuso dei livelli di AUTO-03 e il controllo di parità richiesto per quel riuso. Si applicano i pesi di C senza reti o politiche dei precedenti AUTO.

Nelle divergenze il giudice C-PVS esamina ciascun figlio distinto una sola volta dalla storia completa, con TT indipendente e 2.097.152 nodi salvo terminali e protezioni. Si applica il giudizio di AUTO-02. Le prove riguardano esiti dimostrati sulla scacchiera. Le stime dipendono anche dal valutatore e dalla ricerca che il giudice condivide con C-PVS. L'accordo di tutte le modalità non garantisce la correttezza della mossa.

## Conteggi e arresto

PVS vale sempre 0. Ogni alternativa riceve +1 per un guadagno, −1 per una regressione, 0 se la mossa è identica o il giudizio è pari o incerto. Si conservano separati i conteggi per classe di giudizio, i cambi e le regressioni. Il massimo di ogni storia può spettare a una modalità sola, a due o a tutte e tre. Per le coppie si distingue se propongono la stessa mossa. Il pari merito a tre include anche mosse diverse con punteggio zero.

Il massimo retrospettivo è la somma dei massimi per storia. Il margine è la differenza tra questo massimo e il maggiore dei tre saldi a modalità fissa. In caso di parità si elencano tutti i migliori fissi e si usa il primo nell'ordine PVS, AlphaBeta, SogliaConferma per ripartire il margine fra le famiglie.

Per ogni famiglia `contributo` sottrae al massimo di quella famiglia il saldo della modalità fissa scelta sul totale. La somma dei contributi deve ricostruire il margine complessivo. Il campo locale `margine` usa invece il miglior saldo fisso in quella famiglia e può quindi essere più basso.

Su tutte le 5.920 storie, **meno di 60 scelte nette** chiudono lo studio prima dell'apprendimento. Da 60 in su si procede. La soglia misura l'utilità potenziale rispetto al giudizio interno. Non stima la forza in partita.

Le [prove sintetiche](../../auto06/studio.test.mjs) coprono la ricostruzione, il sorteggio, i pareggi, i contributi e il confine fra 59 e 60. Dalla radice del progetto si eseguono con `node --test --test-reporter=spec ricerca/auto06/studio.test.mjs`.
