# AUTO-03 · Andrea impara quanto calcolare a ogni turno

**Sei lo sviluppatore. Implementa, addestra ed esegui il confronto in partita. Pubblica la consegna sul ramo sperimentale e fermati.** La domanda è se Andrea possa riconoscere quando conviene fermarsi e investire i nodi risparmiati in un turno successivo. PVS conserva la scelta fra tutte le mosse legali.

## Decisione dopo AUTO-02

[AUTO-02](https://github.com/mosca200/chess-engine/blob/bcc8631a834880e45354f5729c77656128ceef97/ricerca/runs/AUTO-02/RAPPORTO.md) è chiuso. Anticipare una singola rivale offriva al massimo 8 decisioni nette aggiuntive su 2.960 rispetto alla migliore priorità fissa. Mantieni C e lascia spente le priorità di AUTO-02.

Nuova osservazione sulle sole 2.960 tracce di apprendimento di C. Fermandosi al **primo livello completato con almeno 65.536 nodi cumulati** entro il limite ordinario, oppure mantenendo C in assenza di quel livello, si conserva la mossa in 2.924 casi e si risparmiano 354.810.881 visite su 775.946.240 (45,73%). Interrompere esattamente a 65.536 nodi avrebbe cambiato 644 mosse. Il risparmio è retrospettivo. Il valore scacchistico del trasferimento va misurato su partite nuove.

## Una sola modifica sperimentale

Aggiornati da GitHub. Crea `esperimenti/auto-03` da `origin/main` al commit di questo mandato in una copia pulita. Solo lì esegui `git merge --no-ff --no-edit bcc8631a834880e45354f5729c77656128ceef97` per riusare strumenti e dati. Verifica che il mandato resti invariato. Lavora in `ricerca/`. Preserva archivi precedenti, stabile, Cute Chess, copie e partite personali.

Il riferimento **C** è la Release congelata di `e22deec7f97f349a35d3035d3a855d3a6123278e` con `--weights ricerca/runs/P03-01/C.pesi`. Verifica le impronte del piano AUTO-02 e la parità a politica spenta. PVS iterativa, un thread, TT da 120 MiB per motore, ponder spento, nessun orologio scacchistico o limite basso di profondità. Conserva valutazione, ordine, regole, protezioni e ultima decisione completa. Nessun altro motore, valutazione esterna o modello precedente oltre a C.

1. Ogni giocatore parte da zero. Prima di ogni suo turno fuori libro riceve **262.144 nodi**. A fine turno paga tutte le visite effettive, compresa l’iterazione interrotta. Il residuo resta allo stesso giocatore nella stessa partita. Vietati debiti, anticipi e trasferimenti tra giocatori o partite. Per ogni prefisso verifica che i nodi spesi non superino 262.144 per il numero dei turni propri. C mantiene il tetto fisso per mossa e non usa risparmi precedenti.
2. La versione **A** prende una sola decisione al primo livello completo da almeno 65.536 nodi con residuo entro 262.144. Può fermarsi subito, proseguire normalmente fino a 262.144 o estendere fino a **524.288 nodi totali** se ha già risparmiato almeno 262.144 nei turni precedenti. Se manca il punto di scelta, termina come C. Prosegui la stessa ricerca con la stessa TT. In partita nessuna copia esplorativa gratuita, nessuna previsione sostituisce la mossa PVS.
3. Il controllo semplice **H** usa lo stesso credito e punto decisionale. Se la favorita coincide con quella del livello precedente, si ferma. Se è cambiata, estende quando il credito lo permette, altrimenti prosegue normalmente. Senza livello precedente usa il limite ordinario. Questo controllo serve a distinguere il contributo dell’apprendimento da quello di una regola di stabilità.

## Imparare il valore del calcolo

Congela in Git codice, semi, campioni o regole di estrazione, obiettivi, limiti, criterio di selezione e calendario prima delle rispettive misure. Riusa le 480 partite S/S di sviluppo P03-01 e la separazione per famiglie di AUTO-02. Conserva le 3.840 storie e amplia fino a 16 turni per partita, **7.680 in tutto al massimo**, senza duplicati, trasposizioni o simmetrie ammesse. Separa apprendimento e validazione. Escludi le finali storiche.

- Registra le decisioni reali di C ai tre arresti. Una sola traccia fino a 524.288 nodi per storia è sufficiente se dimostri su un campione prefissato che i prefissi coincidono con le ricerche interrotte separatamente. Se manca un livello idoneo entro il budget ordinario, la mossa resta quella di C. Mantieni distinti costo dei livelli completati e nodi addebitati. Verifica anche il riscontro retrospettivo sopra.
- Dove le mosse divergono, confronta una volta ogni figlio distinto partendo dalla stessa storia con C congelato e TT indipendente, 2.097.152 nodi per figlio salvo terminali e protezioni. Usa il giudice di AUTO-02 distinguendo prove, stime e incertezza. Conserva anche regressioni e decisioni invariate. Un cambio di mossa da solo non dà un premio.
- Addestra sulla RTX 3090 un modello compatto per prevedere il beneficio di continuare o estendere rispetto a fermarsi. Usa anche il costo e la probabilità di completare un altro livello come segnali di apprendimento. Il punto decisionale può utilizzare solo scacchiera, storia, credito e informazioni già osservate nella ricerca. Nessun accesso alla durata futura, alle risposte, al giudice o all’identità della partita. Definisci come attribuire valore ai nodi conservati per i turni successivi. Nelle simulazioni scorri i turni in ordine cronologico per partita e colore, senza conoscere i turni futuri o accreditare mosse non campionate.
- Questo pilota usa un addestramento leggero, al massimo due minuti di ottimizzazione CUDA entro il limite della campagna. Il criterio di arresto di AUTO-02 riguardava le tre priorità archiviate. Qui misura direttamente il trasferimento in partita. Scegli sulla validazione e congela un solo modello prima di giocare. Esporta in C++20, verifica la parità delle azioni e l’effettivo utilizzo del modello. In partita usa la CPU senza chiamate Python.

## Un solo torneo di 192 partite

Usa **48 aperture nuove** bilanciate su almeno 12 famiglie, con il catalogo locale e le estensioni legali riproducibili di AUTO-02. Escludi famiglie di P03-01, P03-01-SEL e AUTO-01, radici note, collisioni con sviluppo e rianalisi, trasposizioni e simmetrie. Usa le medesime aperture nei due confronti, con colori invertiti per ogni coppia. Nessun aggiornamento durante il torneo.

- **96 partite A contro C** misurano il progresso rispetto alla versione di riferimento.
- **96 partite A contro H** misurano il valore della decisione appresa rispetto alla regola semplice.
- **12 partite simultanee** con riassegnazione immediata finché resta coda. Verifica la simultaneità dai registri. Registra per ogni turno credito prima e dopo, livello di scelta, azione, nodi effettivi e mossa. Alla ripresa ricostruisci i saldi senza doppio accredito. Nessuna vittoria tecnica.

La misura primaria è il punteggio di A contro C, con mezzo punto per patta. Riporta separatamente entrambi i confronti, vittorie, patte, sconfitte, percentuali e intervalli descrittivi al 95% ricampionando famiglie intere con coppie intatte. Mostra risparmi, estensioni, credito inutilizzato, nodi per turno e frequenza delle decisioni diverse da H sugli stessi prefissi e a pari credito. Misura il costo dell’inferenza su un campione di sviluppo prefissato a parità di nodi, confrontando C con la versione che calcola e ignora il consiglio.

Conserva A come candidato da confermare solo se supera il 50% in entrambi i confronti senza anomalie o violazioni di budget. Indica se gli intervalli includono il pareggio. Nessuna promozione, stima Elo o conclusione a parità di tempo. Se la prova è negativa, archivia anche i fallimenti e conserva C.

## Limite e consegna

Un comando riprendibile, **60 minuti di tempo reale cumulato** per la campagna, inclusi dati, rianalisi, allenamento, misure e torneo. Escludi sviluppo del codice, compilazione, pause e redazione. Al limite arresta il calcolo in sicurezza, salva stato e comando di ripresa e pubblica il parziale senza verdetto né riavvio automatico. Mantieni il piano e i risultati completati.

In `ricerca/runs/AUTO-03/` conserva piano, comando di ricalcolo, dati, pesi, costi, PGN e `RAPPORTO.md`. Illustra dai registri come i nodi risparmiati abbiano finanziato una ricerca successiva, se è avvenuto. Mostra anche un caso sfavorevole se presente. Verifica i confini di credito, la ripresa e il ripristino di C. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-03`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto e il verdetto. Fermati senza modificare main o assegnare nuovi lavori.
