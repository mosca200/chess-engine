# AUTO-07 esteso · Protocollo congelato

[Mandato 2b3583a](../../../ORCHESTRATORE.md) · [Dati e filtri](DATI.md) · [Reti gemelle](RETI.md) · [Calendario e riserve](CALENDARIO.md) · [Impronte e semi](piano.json)

## Unità e ordine della prova

Il ramo esperimenti/auto-07 nasce dal mandato esteso a due ore su origin/main e incorpora AUTO-06 al commit 2ca5e1e con merge esplicito, conservando il mandato. Restano invariati motore, archivi precedenti e installazioni di gioco. Le partite personali sono escluse. Le finali precedenti servono solo a identificare famiglie e posizioni da escludere.

Si registra in Git il codice insieme a questo protocollo, quindi si genera e si registra piano.json. Il comando unico avvia il tempo prima dell'estrazione, verifica impronte di codice, manifesti, archivi utilizzati, binari e pesi, ricostruisce le partizioni e genera calendario e riserve. Ne fa un commit prima di addestrare. I tre semi **17011, 17012, 17013** sono fissi in quest'ordine. Per ciascuno si riparte da C, si addestrano P e V sugli stessi esempi e si registrano insieme in Git le due reti e la base comune prima dei riscontri.

Per ogni seme si verifica la parità con C++20, si esegue la diagnosi statica, si misurano le mosse dopo la ricerca, si controllano le aperture e si giocano le partite. Soltanto dopo il risultato della prova primaria, registrato in Git, si procede alle repliche indipendentemente dal suo segno. Nessuna scelta di modello, arresto per un punteggio intermedio o modifica del campione in base ai risultati.

## Preferenza statica

Si confrontano le [reti esportate](RETI.md) e C sui figli del solo campione diagnostico D1–D6 e R6 di AUTO-06. Ogni storia ha peso uno. Si riporta la media del quadrato dell'errore nel divario di probabilità, cioè quattro volte la componente P prima della penalità. Sono inclusi i quasi pareggi. Per l'ordine servono almeno 40 cp di differenza assoluta nei giudizi profondi. Si confrontano i segni dei divari in cp, con i valori statici orientati al tratto della radice. Una parità statica rimane tale anche quando il giudice esprime una preferenza.

Per P rispetto a C, V rispetto a C e P rispetto a V si conta come correzione il passaggio da ordine errato a corretto e come regressione l'inverso. Si registrano a parte entrata, uscita e permanenza nella parità. Le matrici hanno per righe il secondo metodo e per colonne il primo. La diagnosi è retrospettiva e non decide la candidatura.

## Mossa dopo la ricerca

Si confrontano C, P e V sulle 1.760 storie riservate, da startpos con la storia completa. Si applica il banco di AUTO-06, in PVS per tutti a 262.144 nodi, con TT indipendenti. Nelle divergenze ogni figlio distinto della storia è giudicato una volta da C in PVS a 2.097.152 nodi, salvo terminali e protezione interna. Si usa il confronto di AUTO-02 ripreso da AUTO-06. Si riconoscono i terminali e il matto immediato in risposta. Due prove consentono il confronto diretto. Altrimenti ciascun figlio richiede una prova oppure due livelli finali entro 45 cp. In assenza di stabilità il confronto è incerto. Con stabilità, uno scarto assoluto minore di 40 cp è neutro. Si separano prove, stime, casi neutri, incerti e mosse identiche.

Ogni confronto diretto P−C, V−C, P−V vale +1 per una mossa migliore del primo metodo e −1 per una peggiore, zero altrimenti. Una prova pari è conteggiata fra i neutri. Ogni storia pesa uno, con riepiloghi per famiglia. C condivide valutazione e ricerca col giudice. Questi esiti non controllano l'accesso al gioco.

## Partite e decisione

Si applicano le [esclusioni prestabilite](CALENDARIO.md), con seme 17061. Per ciascuna inizializzazione si effettuano quattro giri sulle stesse 48 radici, in ordine P bianco contro C, P nero contro C, P bianco contro V, P nero contro V. Le prenotazioni proseguono senza barriera fra giri. Per il primo seme eventuali sostituzioni sono determinate solo da sovrapposizioni e dall'ordine delle riserve. Le repliche mantengono le stesse radici attive e gli stessi colori. Un'impossibilità si documenta, senza allentare i vincoli.

Il banco riprende la coda, l'arbitro e il controllo della simultaneità di AUTO-05. Dodici partite in parallelo con riassegnazione immediata finché resta coda. Ogni motore usa un thread, TT da 120 MiB e ponder disattivato. PVS a 262.144 nodi per turno fuori libro, senza orologio scacchistico o profondità fissa bassa. Il timeout di comunicazione di 120 secondi sospende in caso di guasto. Nessuna vittoria tecnica. Si verificano dai dialoghi le mosse, i turni, le quote, i riusi, le finestre effettive di attività, le cause di fine partita e i PGN.

I due punteggi di P sono 100 × (vittorie + patte / 2) / 96. La misura congiunta è il loro minimo. Si estraggono con reinserimento 24 famiglie intere ordinate per nome, due aperture ciascuna, tenendo unite entrambe le coppie a colori invertiti su ciascuna apertura. Si usano le stesse estrazioni per i confronti e per ciascun seme, 10.000 repliche con generatore del banco e seme 17081. Il minimo si ricalcola in ogni replica. Gli intervalli descrittivi al 95% usano gli elementi 250 e 9.750 in ordine crescente, contando da uno. Si segnala se il 50% appartiene all'intervallo, estremi inclusi.

P del primo seme è candidato da confermare solo se entrambi i punteggi superano strettamente il 50% e non ci sono anomalie. La candidatura non dipende dagli intervalli. Le due repliche misurano la sensibilità all'inizializzazione, senza selezione a posteriori e senza sommare le aperture come osservazioni indipendenti. Al massimo 576 partite. Nessuna promozione, stima Elo o affermazione a tempo uguale.

## Esecuzione e ripresa

La copia di esecuzione usa Node 24, chess.js dal lock del progetto, i [binari Release](../AUTO-03/comandi.md) identificati da piano.json e l'ambiente CUDA di AUTO-01 in `%TEMP%\Andrea-AUTO-01-v1\cuda`. Dopo i due commit iniziali, dalla radice si esegue un unico comando.

```powershell
node ricerca/auto07/avvia.mjs
```

La sessione locale è in `%TEMP%\Andrea-AUTO-07-v1\sessione`, protetta da una pipe esclusiva. Ctrl+C o un file ARRESTA in questa cartella sospendono l'assegnazione. Rimuovere il segnale prima della ripresa con lo stesso comando. L'orologio monotono si salva per fase, a ogni progresso e ogni cinque secondi. Il limite complessivo è di **7.200 secondi** incluse estrazione, addestramento, misure e partite. Sono esclusi sviluppo, compilazione, pause e redazione. Gli ultimi 30 secondi servono a concludere le richieste in corso e salvare il parziale. Nessun riavvio automatico o giudizio sulle fasi incomplete. Dopo il limite solo una nuova autorizzazione può consentire di aggiungere `riprendi` al comando.

La ripresa verifica identità del piano, partizioni, inizializzazioni, modelli e registri. L'addestramento conserva lo stato ogni 40 passi. Le singole risposte e i turni si salvano prima di proseguire, con checksum e rinomina atomica. Tra semi si riusa soltanto C a identità di binario, pesi, storia UCI completa, opzioni e quota. Le fonti nei dialoghi delle mosse sono ID prefissati dal seme. Nelle partite il quarto campo dei tempi indica l'ID sorgente locale o la stringa seme/id per un rinvio precedente. Si escludono i riusi dai nuovi tempi di ricerca.

Il ricalcolo offline di una consegna completa usa Node e chess.js senza motori, Python o GPU. Si verificano le impronte delle misure originali CUDA e C++20, si ripetono i calcoli dalle reti intere e si rigiocano i registri archiviati.

```powershell
node ricerca/auto07/avvia.mjs verifica
```
