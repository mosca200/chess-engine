# AUTO-02 · Andrea impara quale variante approfondire prima di muovere

**Sei lo sviluppatore. Implementa ed esegui l’esperimento, pubblica la consegna e fermati.** La domanda è se Andrea possa scegliere da solo quando proseguire normalmente e quando anticipare la verifica di una rivale, migliorando la mossa con lo stesso budget. Un solo esperimento con una decisione automatica prima dell’addestramento.

## Perché cambiamo obiettivo

[AUTO-01](https://github.com/mosca200/chess-engine/blob/3268783711f4e9a35ea1218a4a5397d66c24f3bd/ricerca/runs/AUTO-01/RAPPORTO.md) è chiuso. G2 ha ottenuto il 45,31% contro C. Mantieni C. Nello sviluppo la rianalisi ha stimato una rivale migliore di almeno 40 cp con valori stabili in 23 delle 256 posizioni selezionate e in 2 delle 256 casuali. G2 ha adottato la rivale in 3 dei 23 casi, confermato la giocata in 10 e scelto una terza mossa in 10. Sono indizi a posteriori. In partita la risposta avversaria è ancora ignota.

Nei 7.638 turni di C dello sviluppo, 919.180.248 nodi su 2.001.998.701 (45,91%) sono stati spesi dopo l’ultimo livello completato. Quella frazione è nota solo a ricerca finita. Misura anche i danni di anticipare una verifica quando PVS avrebbe completato un livello in più.

## Base e isolamento

Aggiornati da GitHub. Crea `esperimenti/auto-02` da `origin/main` al commit di questo mandato in una copia pulita. Solo lì esegui `git merge --no-ff --no-edit 3268783711f4e9a35ea1218a4a5397d66c24f3bd` per riusare strumenti e dati. Verifica che il mandato resti invariato. Lavora in `ricerca/`. Lascia intatti archivi precedenti, stabile, Cute Chess, copie e partite personali.

Se hai già iniziato dal mandato `7cb04dd`, conserva il lavoro sullo stesso ramo. Prima delle misure incorpora questo aggiornamento e verifica il piano. Se hai già avviato le misure con il vecchio piano, concludi quella sola serie secondo i criteri congelati e indicane la versione nel rapporto.

Riferimento congelato C come in AUTO-01, Release di `e22deec7f97f349a35d3035d3a855d3a6123278e` con `--weights ricerca/runs/P03-01/C.pesi`. Verifica impronte e parità a selettore spento. Nessuna rete G1/G2/R, modifica della valutazione, regola scacchistica aggiunta a mano o fonte esterna. PVS, 262.144 nodi totali per decisione, approfondimento iterativo, un thread, TT da 120 MiB, ponder spento. Nessun orologio scacchistico o limite basso di profondità.

## Una scelta dentro la ricerca

1. Al primo livello completo con almeno 65.536 nodi cumulati e budget residuo, osserva lo stato disponibile. Se manca questo punto, mantieni C e conta il caso. Vietato scegliere a posteriori l’ultimo livello utile.
2. Dallo stesso prefisso confronta PVS invariata e fino a tre azioni, ognuna delle quali dà precedenza al confronto fra la favorita e una diversa rivale al livello successivo. Considera tutte le mosse legali. Genera le proposte automaticamente dalle informazioni già disponibili e riserva una proposta all’esplorazione casuale quando possibile. La ricerca deve poter trovare anche una terza mossa.
3. Per ogni azione riproduci esattamente storia, TT, contatori e prefisso, con continuazioni isolate. Addebita il prefisso e ogni visita successiva al medesimo limite. Dopo la verifica usa il residuo per proseguire la ricerca. Fissa prima della misura come usare i confronti conclusi, con limiti validi allo stesso livello e dalla stessa prospettiva. Una previsione può assegnare priorità. Per cambiare la mossa occorre una verifica conclusa. Preserva l’ultima decisione valida su interruzione, legalità, reclami, matti e patte. Registra le verifiche incomplete e i casi invariati.
4. Le copie servono solo per creare e valutare gli esempi. In uso reale esegui una sola azione, compresa la possibilità di lasciare PVS invariata. Niente informazioni future, esiti, ID o valutazioni del giudice fra gli ingressi.

## Imparare dal risultato di ciascuna azione

Prima delle misure congela in Git codice, semi, regole di campionamento, limiti di addestramento e criteri. Campiona fino a **3.840 decisioni ordinarie** dalle 480 partite S/S di sviluppo di P03-01, al massimo otto per partita. Ricostruisci le storie e rifai le ricerche con C. Separa otto famiglie per apprendimento e due per validazione. Deduplica posizioni, trasposizioni e simmetrie. Le finali precedenti restano escluse.

**Limite operativo di 60 minuti per la campagna.** Misura il tempo reale cumulato dalla preparazione dei dati alla fine delle misure, includendo rianalisi, addestramento, partite e verifica. Sviluppo del codice, compilazione, pause e redazione del rapporto restano fuori. Registra tempi per fase, avanzamento e stato riprendibile. Al limite arresta il calcolo in sicurezza e salva il punto di ripresa senza riavvio automatico. Se la prova è incompleta, pubblica lo stato e il comando di ripresa senza emettere un verdetto parziale. Mantieni piano, semi, ID e risultati completati. Nessuna sconfitta per tempo o riduzione dei nodi per rientrare nel limite.

- Per le mosse finali diverse rianalizza ogni figlio distinto dalla medesima storia con C congelato, cache indipendenti e 2.097.152 nodi per figlio salvo terminali e protezioni. Tratta le terze mosse come tutte le altre. Distingui esiti dimostrati, stime e incerti. Per le stime riusa la stabilità di AUTO-01 sui due figli (variazione entro 45 cp fra gli ultimi due livelli) e il margine di almeno 40 cp. Una stima profonda resta fallibile.
- Rispetto alla decisione di C assegna +1 per una scelta migliore, −1 per una peggiore e 0 per invariata, neutra o incerta. Riporta le categorie separate e i casi in cui il giudizio cambia con la profondità. La misura primaria è il saldo per 100 decisioni sul campione intero, comprese astensioni e scadenze.
- **Prima di addestrare**, sulle sole otto famiglie calcola il saldo di chi potesse scegliere a posteriori la migliore azione per ogni caso. Confrontalo con la migliore regola fissa fra PVS e ciascuna priorità sempre applicata, con ripiego su PVS se assente. Se il margine è inferiore a 1 scelta netta per 100 decisioni, chiudi con il rapporto. Non consumare la prova finale.
- Se c’è margine, addestra sulla RTX 3090 un modello compatto che stimi il beneficio di ciascuna azione dai confronti osservati, inclusi danni e zeri. Usa rappresentazioni dal punto di vista del giocatore al tratto. Scegli sulla validazione la soglia per astenersi e il controllo fisso da battere. Congela un solo modello, esportalo in C++20 e verifica la parità. Nessuna chiamata a Python in gioco.

## Una verifica su posizioni nuove

Dopo il congelamento genera **192 partite C contro C da 192 aperture distinte**. Punta a 16 famiglie nuove con 12 aperture ciascuna. Se le esclusioni lo impediscono, bilancia il campione su almeno otto famiglie secondo una regola prefissata. Usa il catalogo locale ed estensioni legali riproducibili variando anche la seconda semimossa aggiunta. Puoi partire da linee brevi e da una singola fonte per famiglia. Escludi le famiglie di P03-01, P03-01-SEL e AUTO-01 e controlla le collisioni storiche come in AUTO-01. Registra il numero di fonti originarie per famiglia.

Mantieni **12 partite simultanee** con riassegnazione immediata finché resta coda. Verifica la simultaneità dai registri. Queste partite procurano posizioni, il loro risultato non misura la forza del selettore.

Campiona fino a dieci decisioni per partita con la regola prefissata, per **1.920 decisioni di verifica al massimo**, separate dallo sviluppo. Confronta una sola volta il selettore attivo, PVS e il controllo fisso su tutte le storie campionate. Riporta saldi, differenze appaiate e intervalli descrittivi al 95% ricampionando famiglie intere.

Per la sola misura del tempo isolato usa 120 di queste storie, scelte con seme e regola prefissati prima di conoscere i risultati, bilanciate fra le famiglie. A parità di nodi alterna in ordine bilanciato C, selettore attivo con costo di inferenza incluso e versione che calcola il consiglio e lo ignora. Controlla che quest’ultima riproduca C.

Considera promettente il selettore se il saldo supera sia zero sia il controllo fisso, il costo totale isolato resta entro +10% rispetto a C e non emergono anomalie. Indica se l’incertezza consente ancora un pareggio. Nessun ritocco dopo la prova, stima Elo, promozione o conclusione sulla forza a tempo uguale.

## Consegna

In `ricerca/runs/AUTO-02/` conserva piano, comando, codice di ricalcolo, dati, costi, eventuale modello e `RAPPORTO.md`. Mostra una decisione migliorata e una peggiorata se presenti, cosa si sapeva al momento della scelta e dove sono finiti i nodi. Verifica i confini di budget e il ripristino di C. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-02`** senza forzare, verifica il commit remoto e restituisci link al rapporto e verdetto anche in caso di arresto anticipato. Fermati senza modificare main o assegnare nuovi lavori.
