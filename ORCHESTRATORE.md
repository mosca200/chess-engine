# AUTO-09 · La regola scoperta da Andrea aggiunge valore ad A?

**Sei lo sviluppatore. Esegui una sola prova riprendibile.** Costruisci un controllo automatico per una strategia già selezionata. Il programma deve caricare il finalista R34 di AUTO-08, confrontarlo direttamente con le sue componenti e con un’alternanza casuale e decidere se conservarlo per una conferma. Nessuna nuova ottimizzazione.

## Decisione su AUTO-08

[AUTO-08](https://github.com/mosca200/chess-engine/blob/6aeeb8c21b624a6a6526379f1e2fabc110c82b14/ricerca/runs/AUTO-08/RAPPORTO.md) è chiuso. E31 ha fatto 40,5/96 contro R34 e 48/96 contro C. R34 ha totalizzato 55,5/96 contro E31, A ne ha fatti 53. Sullo stesso calendario contro E31 le sequenze di R34 e A coincidono in 43 partite su 96 e gli esiti in 83. Il vantaggio di R34 su A resta da verificare direttamente. R34 è stato individuato dopo aver visto i risultati. Una sola traiettoria per percorso limita le conclusioni sul modo di generare strategie. Conserva C-PVS.

Aggiornati da GitHub. Crea `esperimenti/auto-09` dal commit di questo mandato su `origin/main` in una copia pulita. Solo lì incorpora AUTO-08 con `git merge --no-ff --no-edit 6aeeb8c21b624a6a6526379f1e2fabc110c82b14`. Controlla che il mandato resti invariato. Lavora in `ricerca/`, riusa il banco AUTO-08 e verifica le impronte di codice, interprete, binari, modello A e pesi C. Preserva motore, archivi precedenti, stabile, Gioca C, Cute Chess e partite personali.

## Quattro giocatori congelati

- **C** usa PVS a quota fissa. **A** usa sempre l’allocatore appreso di AUTO-03.
- **R34** viene da `AUTO-08/finalisti.json`, percorso R. Controlla la genealogia e l’identità dell’albero con quello selezionato in terza generazione. Usa l’interprete di AUTO-08. Verifica che scelga A quando il contatore delle cinquanta mosse è da 0 a 3 semimosse incluse, C altrimenti.
- **M** alterna A e C cercando di riprodurre le frequenze e la durata delle sequenze di R34 senza consultare la posizione. Solo la scelta della modalità è casuale. Quando M sceglie A, l’allocatore usa la posizione e il credito reale di M come sempre.

Costruisci M dai soli turni di R34 nelle 48 partite di `AUTO-08/gen3`. Ignora risultati e vecchie finali. Al primo turno proprio fuori libro usa la frequenza iniziale di A (45 su 48). Dal secondo usa la frequenza empirica di A condizionata alla modalità precedente dello stesso giocatore e al numero del turno proprio fuori libro, per fasce 2–20, 21–40, 41–60 e 61 o più. Riparti da zero a ogni partita. Verifica **2.749 turni, 1.992 scelte A, 757 C e 478 cambi**. Pubblica i conteggi della tabella.

Prefissa flussi pseudocasuali riproducibili distinti per radice e colore di M, comuni fra i suoi avversari. Una sola estrazione per turno, indipendente da avversario, posizione, credito, esiti, ordine dei processi e riprese. Verifica che M riproduca la stessa sequenza di modalità a parità di flusso e numero di turni propri. Escludi qualsiasi riadattamento alle partite nuove.

## Torneo e misura primaria

Prima della prima partita congela in Git codice, piano, semi, tabella di M, strategie, calendario, riserve, esclusioni e criteri di decisione. Usa le procedure di AUTO-08 per 24 famiglie note esterne allo studio e sei radici nuove per famiglia. Controlla storico fino ad AUTO-08, prefissi, continuazioni, riserve, trasposizioni e simmetrie. I vecchi calendari servono solo per le esclusioni e i nomi delle famiglie. Conserva per il futuro le nove famiglie inedite del catalogo corto. Se il campione non è realizzabile documentalo prima di giocare.

Tutti contro tutti sulle stesse **144 aperture con colori invertiti**. Sei confronti da 288 partite, 1.728 totali. Una vittoria vale un punto, una patta mezzo. Alterna i confronti in blocchi bilanciati indipendenti dai risultati. La misura primaria è il punteggio diretto di **R34 contro A**. R34 contro C verifica il progresso sulla base. R34 contro M verifica se conta quando si sceglie A. Riporta anche A–C, A–M e M–C senza scegliere a posteriori il vincitore da promuovere.

Per ogni confronto riporta vittorie, patte, sconfitte, punti e intervalli descrittivi al 95% da 10.000 ricampionamenti comuni per famiglia, con radici e colori intatti. Ricalcola anche il minimo dei tre punteggi di R34 a ogni estrazione. Indica se gli intervalli includono il 50%. Mostra per famiglia e colore dove cambia il risultato.

## Che cosa cambia davvero

1. Per R34 e M misura quota di A, cambi per transizione fra turni propri, arresti, estensioni, nodi effettivi e credito residuo. Se nel loro confronto la quota di A o la frequenza di cambio differiscono di oltre 5 punti percentuali, oppure i nodi medi per turno di M differiscono di oltre il 5% rispetto a R34, dichiara il controllo poco comparabile. Sono tolleranze operative. Descrivi gli scarti anche per fascia e non correggerli dopo il gioco.
2. Sulle partite di R34 e A contro C a radice e colori uguali confronta le sequenze fino alla prima mossa diversa. Conta partite identiche, esiti coincidenti, differenze di modalità senza cambio di mossa e divergenze con stessa modalità ma credito diverso. Verifica che a identica storia, modalità e credito la ricerca sia coerente. Non attribuire l’esito a un singolo cambio.
3. **Decisione automatica.** R34 resta candidato da confermare solo se supera il 50% contro A, C e M, con controllo comparabile, campagna completa e nessuna anomalia. Distingui la candidatura dall’incertezza statistica. Se il controllo è poco comparabile, sospendi il giudizio sull’effetto della scelta contestuale. Nessuna promozione, stima Elo o affermazione a tempo uguale.

## Esecuzione e consegna

Un comando e **120 minuti reali cumulati** inclusi dati, partite, misure e riprese. Termina quando il piano è completo. Escludi sviluppo del codice, compilazione, pause e redazione. Al limite salva il parziale e il comando di ripresa senza riavvio automatico né verdetto sulle fasi incomplete.

Dodici partite simultanee con riassegnazione immediata finché resta coda. Un thread per motore, TT da 120 MiB reinizializzata, ponder spento, una ricerca per turno fuori libro. Contabilità di AUTO-08 con accredito di 262.144 nodi a turno proprio, saldo personale anche cambiando modalità e tetto di 524.288 solo per A con credito sufficiente. Nessun prestito o trasferimento fra partite. Verifica ogni riuso e riproduci ogni scelta, estrazione e saldo dai registri. Prova la ripresa senza duplicati anche dopo errori transitori di salvataggio. Nessuna vittoria tecnica.

In `ricerca/runs/AUTO-09/` conserva piano, comando, PGN, registri, costi, decisioni e ricalcolo offline. In `RAPPORTO.md` indica se R34 supera A, se supera C e se la scelta contestuale ha un vantaggio sul controllo. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-09`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto e il verdetto. Fermati senza modificare main o assegnare nuovi lavori.
