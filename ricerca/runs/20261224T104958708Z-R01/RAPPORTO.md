# R01 · Refactor del motore e del banco di ricerca

**Consegna per il riesame del direttore · 24 dicembre 2026**

Il refactor conserva le decisioni e l'albero misurato sulle prove deterministiche. **Zero divergenze su 2.240 coppie a d4**, sia prima sia dopo le correzioni. Sulle 5.120 ricerche cronometrate il tempo totale scende del **7,17% in PVS** e del **7,28% in SogliaConferma**. Per entrambi l'estremo superiore dell'intervallo di confidenza al 95% resta sotto il margine del +3%. Le 640 ricerche strumentate conservano risposte e contatori della prova senza profilo.

Si può cambiare la prima domanda lasciando invariati risolutore locale, TT e protocollo. Nel caso verificato la conferma riesce in 36 visite, la rivale viene esclusa in 18 e i due rami pubblicano la stessa mossa. **Raccomando di misurare quanto potrebbe guadagnare una selezione perfetta alla scadenza**, prima di investire in un modello. AlphaBeta resta predefinito. PVS rimane il riferimento, SogliaConferma senza riuso il controllo. `ReuseDefense` resta spento e archiviato.

[Equivalenza iniziale](parita/derivati/risultati.md) · [Misure finali](finale/derivati/risultati.md) · [Profilo per livello](finale/derivati/profilo.md) · [Partite](finale/derivati/partite.pgn) · [Riproduzione](../../README.md#banco-di-ricerca)

Nessun test obbligatorio è rimasto da eseguire. Restano limiti nella rilevazione delle posizioni morte e nella latenza esterna. Il [clone di controllo](clone.log) ha registrato due sforamenti, riportati separatamente. Le quattro partite collaudano il banco e non misurano la forza.

## Dal riferimento alle due prove

Il [mandato R01](https://github.com/mosca200/chess-engine/blob/faa22eb3b97a89ac903e0595096f327a016baee8/ORCHESTRATORE.md) parte da [T03-04](https://github.com/mosca200/chess-engine/commit/d5894d75ffe76d24f8d91b0f28375b1e92ff30f3). Al primo fetch, HEAD e `origin/main` erano entrambi `faa22eb`. Rispetto a `d5894d7` era cambiato soltanto il mandato. [Identità iniziale](riferimento/identita.log), [suite rieseguita prima del refactor](riferimento/verifica.json) e [ricostruzione indipendente](archivi.log) documentano i controlli.

1. Alle 10:49:58 UTC del 24 dicembre 2026 ho separato l'eseguibile Release originale. Tutti i 25 hash del registro storico coincidevano. La ricompilazione dai 14 input originali nella directory isolata ha riprodotto il binario byte per byte impostando il timestamp PE originale a 1798068923. Versioni identiche di Clang e LLD 23.1.8, CMake 4.5.2 e Ninja 1.13.2.
2. Il [primo commit](https://github.com/mosca200/chess-engine/commit/446e7a5d5cc20f0b3c0a649f5ffdfb38d824c7d9) fissa [piano](../../banco/piani/r01.json), [campione](../../banco/campioni/sviluppo.jsonl), ordini, casi e criteri. Sulle 320 FEN, 160 brevi e 160 lunghe, ID, gruppi e liste di mosse legali coincidono con T03-02. La [prova del comparatore](riferimento/autoprova.log) usa deliberatamente due copie distinte dello stesso riferimento. Le 17 coppie integre passano e 28 alterazioni vengono respinte. La prima cambia le visite d2 da 32 a 33 su `pedoni`. La [ripetizione](banco.log) usa l'eseguibile originale e quello ricostruito.
3. Il motore intermedio [3907613](https://github.com/mosca200/chess-engine/commit/39076139a783e2c1ff479b426798515059aa5b0a) conserva i due difetti storici. Ho [verificato la parità](parita/derivati/risultati.md) e ne ho registrato [i dati](https://github.com/mosca200/chess-engine/commit/b6731fe601e1531fee22d3912b208d5f9ab908bc) prima dei commit correttivi. La seconda acquisizione usa il [codice congelato in 0413d48](https://github.com/mosca200/chess-engine/commit/0413d4829fe4bbd74a196e7f65025a067eb82c73) e include le correzioni e il profilo opzionale.
4. La [suite finale](../R01-finale/verifica.json) indica quali eseguibili sono stati provati. Il [registro di build](../R01-finale/build.json) contiene input ricorsivi, hash della toolchain, comandi generati e prodotti. La build usa C++20 Release `-O3 -DNDEBUG`, runtime statico, x64, un thread di calcolo e TT da 125.829.120 byte. Dalla build riproducibile il timestamp PE è zero. Il banco richiede due file distinti per percorso, identità del file e contenuto. Ricontrolla i byte prima e dopo l'acquisizione.

| Eseguibile | SHA-256 | Prova |
|---|---|---|
| Riferimento | `decf26760a5f1fbe4844e1da386c5e5bd69756d8b697a9f6eb4aa7f8d241817e` | [T03-04](../20261223T233528650Z-T03-04/verifica.json) |
| Refactor prima delle correzioni | `56e5426158c590ac78f6a1d931a63641457ace6c2dba2e3f2648cb30a9c64324` | [Manifesto di parità](parita/manifesto.json) |
| Refactor corretto | `d75122f0a0da2a394628cf382b557b07f8ae89b99f645a0f0df36b7c972bc30d` | [Manifesto finale](finale/manifesto.json) |

L’impronta SHA-256 del programma di prova con piano, campione e calendario è `f41ccb67d892826420e5314e0ae35755a21662e064d1898c488af7d4fcd20d64` sia nell'autoprova iniziale sia nel manifesto finale. La verifica su copie temporanee rifiuta input aggiunti o retrodatati, test annidati modificati, modalità di compilazione cambiata e sostituzione del motore. Dopo la ricompilazione la funzione retrodatata passa da 713 a 714. [Registro delle prove di provenienza](provenienza.log).

## Confini del motore

| Prima | Ora | Proprietà che resta verificabile |
|---|---|---|
| `board.cpp` gestiva l'intera scacchiera | [Stato reversibile](../../src/board.cpp), [notazione](../../src/position/notation.cpp), [legalità](../../src/position/legal.cpp), [storia](../../src/position/history.hpp), [risultato](../../src/position/result.cpp) | Ordine di generazione, arrocco, promozioni, en passant effettivo, ripetizioni, soglie delle patte, matto prima della patta |
| Pesi e priorità nella visita | [Valutatore](../../src/engine/evaluation.cpp) e [ordinamento](../../src/engine/order.hpp) | Il primo massimo è la riserva. La precedenza per le parità è fissata alla radice, l'ordine interno di visita può cambiare per un suggerimento legale |
| Lettura e riscrittura della TT nella ricerca | [Tabella](../../src/engine/table.hpp) con voci da 40 byte, 3.145.728 posti | Un suggerimento deve appartenere alla lista legale. Il valore richiede anche generazione, chiave, storia, profondità e un limite che risolva la finestra. Restano indice diretto, sostituzione e matto relativo al nodo |
| Un oggetto di attraversamento mescolava selezione, TT, nodi e iterazioni | [Approfondimento](../../src/search.cpp), [budget](../../src/engine/budget.hpp), [politiche](../../src/engine/policy.hpp), [selettore](../../src/selection.hpp), [decisione](../../src/engine/decision.cpp), [ricerca locale](../../src/engine/local.cpp) | Una sola visita entrando in quiescenza. Finestra PVS, controllo dei terminali prima del filtro, tutte le evasioni in scacco, reclamo anche con tranquilla dichiarata |
| Lettura e risposte UCI nello stesso sorgente | [Catalogo](../../src/uci/options.cpp), [parser](../../src/uci/parser.cpp), [sessione](../../src/uci/session.cpp), [uscite](../../src/uci/output.cpp), [osservatori](../../src/uci/observers.cpp) | Il nucleo non scrive sulle pipe o su disco. Il worker legge una copia delle opzioni. Resta disponibile `isready` durante il calcolo |
| Build e test potevano riferirsi a versioni diverse | [Registro](../../build-tools/provenienza.mjs) e [verificatore](../../tests/verifica.mjs) | Il controllo iniziale rifiuta input e prodotti discordanti. Una seconda lettura chiude la suite. Nessun ID storico scelto implicitamente |
| Quattro percorsi di acquisizione legati alle tappe precedenti | [Un banco](../../banco/prova.mjs) e [un comando per gli archivi](../../archivio/verifica.mjs) | Piano e campione autonomi, rigioco senza processi UCI, controllo degli archivi con gli strumenti della loro epoca |

### Cosa vede una politica

Il [contratto di verifica](../../src/engine/verification.hpp) espone nel momento della scelta le candidate ordinate, l'intervallo di ciascuna, l'eventuale U3, la storia della radice, la finestra e il budget già usato. Il selettore dispone solo dei dati disponibili in quel momento. La scelta d3/d4 è configurata una volta per livello. U3 raccoglie i limiti a d3 e li usa a d4. La conferma ha una sola occasione a d4. Il riuso storico delle difese rimane opzionale in PVS e SogliaConferma a d4. Nessuna estensione o nuova politica di gioco.

Il risolutore riceve la domanda, nega la finestra per il figlio e restituisce un valore con il verso del limite oppure un'interruzione. La risposta conserva il costo in visite. Un'interruzione porta la causa e lascia vuoti il valore e il limite. Solo la risposta completa restringe l'intervallo. Il livello pubblica insieme profondità, mossa e intervallo. Le variazioni della TT e le risposte osservate dopo la scelta sono esiti da misurare. Vanno escluse dagli input di un futuro selettore.

### Controprova sulla prima rivale

FEN `7k/8/8/3p4/8/4P3/2K5/8 w - - 0 1`. Il [test C++](../../tests/modules/decision.cpp) esegue separatamente le due politiche e ripete la selezione sullo stesso vettore. Confronta tutte le 29 coppie domanda-risposta precedenti, le nove candidate ordinate e i rispettivi intervalli, la posizione, la storia, i contatori e l'intera TT, inclusa la generazione. Una sola copia della tabella al punto di scelta per coppia di prove. Il motore in gioco non effettua questa copia. Entrambe le esecuzioni raggiungono d4 con 154 visite spese e la decisione d3 `c2d3 [23,29999]`.

| Budget | Politica | Domanda alla radice | Risposta | Costo | Intervallo della candidata dopo la risposta | Pubblicazione |
|---:|---|---|---|---:|---|---|
| 4.096 | Soglia | rivale `c2d2` in [23,24] | superiore −1 | 18 | [−29998,−1] | d4 `c2d3` |
| 4.096 | SogliaConferma | favorita `c2d3` in [23,24] | inferiore +31 | 36 | [31,29999] | d4 `c2d3` |
| 155 | Soglia | rivale `c2d2` in [23,24] | limite di nodi | 1 | [−29998,29999] invariato | d3 `c2d3` |
| 155 | SogliaConferma | favorita `c2d3` in [23,24] | limite di nodi | 1 | [23,29999] invariato | d3 `c2d3` |

[Log prima delle correzioni](../R01-parita/modulo_decision.log) e [log finale](../R01-finale/modulo_decision.log). La conferma riesce e costa il doppio della singola verifica rivale. La decisione disponibile ai due budget coincide. Per misurare il vantaggio di una politica servono anche il seguito della ricerca e la qualità della mossa restituita alla scadenza.

## Difetti e limiti

- **Ultima foglia.** Su `4q3/8/8/4k3/8/8/8/R6K w - - 0 1` la [copia strumentata di d5894d7](riferimento/scadenza.log) e il [refactor a parità](../R01-parita/modulo_budget.log) pubblicavano d1 `a1e1` con AlphaBeta e PVS anche se la scadenza cadeva nella foglia finale. Soglia conservava già la riserva. Il [controllo corretto](https://github.com/mosca200/chess-engine/commit/05e0379e03da09ea231edc46153ba12aad1f0027) scarta il valore arrivato dopo la scadenza. La [regressione finale](../R01-finale/modulo_budget.log) in tutte le modalità conserva d0 `a1d1` a scadenza, oppure d1 se l'interruzione arriva a d2. Con esattamente 32 visite AlphaBeta, 40 PVS o 46 nelle tre modalità a soglia, d1 restituisce `a1e1`. Il tetto di sicurezza di 256 semimosse interrompe l'iterazione senza creare un valore fittizio.
- **Stop dopo la risposta.** La prima simulazione di stop a nodi residui costanti poteva scattare tra due domande. Il test adesso arma lo stop dall'interno dell'ultima verifica. Inoltre la prima correzione di scadenza generalizzata scartava una decisione a soglia già chiusa se l'osservatore segnalava lo stop dopo l'ultima risposta. Il [controllo storico](../R01-correzioni/controllo.log) ha rilevato la regressione. [Prima divergenza](../R01-correzioni/prima-divergenza.log), [correzione](https://github.com/mosca200/chess-engine/commit/761c7ae30e52bd5b7f07e91e47bbcc07de8e8229) e [ripetizione riuscita](../R01-confini/verifica.json). A soglia il confine è prima di applicare la risposta, oppure prima di chiudere una scelta obbligata senza domande. AlphaBeta e PVS controllano lo stop al rientro dalla ricerca locale. Gli oracoli precedenti sono rimasti intatti.
- **Input non supportato.** [In origine](riferimento/mate.json) e [prima della correzione](parita/derivati/risultati.md) il motore leggeva il valore numerico di `go mate 1` senza imporre il limite. È intervenuto il controllo esterno impostato a 250 ms. Il [parser corretto](https://github.com/mosca200/chess-engine/commit/a0399e5be1666c092e3c164705a737c8877f93bd) rifiuta i parametri sconosciuti, mantiene i quattro campi dei due orologi, emette una diagnostica e un solo `bestmove 0000`. La posizione rimane disponibile. Non è stato aggiunto un risolutore di matto.
- **Posizioni morte.** Restano i criteri sufficienti sul materiale e sulle posizioni in cui ogni continuazione lascia subito materiale morto. Il [muro di pedoni](../R01-finale/modulo_position.log) `7k/8/8/p1p1p1p1/P1P1P1P1/8/8/K7 w - - 0 1` resta classificato `Ongoing`. Il test percorre 1.152 configurazioni di re e turno senza scacco. Il motore non certifica tutti i blocchi e le sequenze forzate lunghe. Una FEN isolata non ricrea le ripetizioni precedenti. Le impronte di posizione e storia a 64 bit ammettono collisioni.

## Cosa è rimasto identico

| Controllo Release | Atteso | Osservato |
|---|---|---|
| [Regole](../R01-finale/regole.log) e [generatore indipendente](../R01-finale/generatore.log) | Conteggi esatti e ripristino completo | 17 perft, 3.072 ripristini, 1.024 FEN con 33.932 mosse, nessuna differenza rispetto a chess.js 1.4.0 |
| [Minimax](../R01-finale/minimax-sintesi.log) con e senza TT | Oracolo esaustivo invariato | 324 + 80 + 80 + 160 = 644 confronti, nessuna divergenza. [Log compresso](../R01-finale/minimax.log.gz) |
| [Interruzioni](../R01-finale/controllo.log), [UCI e PGN](../R01-finale/protocollo.log) | Riserva o decisione completa, una risposta per comando | 92 `go`, 92 `bestmove`, 13 stop UCI, nessuna mossa illegale, risposta doppia o blocco. PGN riletto |
| [Moduli](../../tests/modules) | Nessuna perdita di stato o informazione | Posizione, memoria, budget, decisione, profilo, protocollo. 11 gruppi complessivi in 8,881 s |
| Due confronti d4, prima e dopo le correzioni | 320 FEN × 7 configurazioni ciascuno, 0 differenze | In ciascuna acquisizione 2.240 coppie, 8.960 livelli, 34.354.085 visite per binario. Coincidono mosse, punteggi o limiti, visite cumulative, risposta e contatori finali |
| Tracce su `03SUf`, `03eEH`, `022Py`, `02y4j` | Stesso ordine, campi e costi | Per acquisizione 28 coppie, 1.400 candidate, 1.734 domande e 34.105 record di difesa identici |
| Oltre d4 e budget deterministici | Due colori, posizioni ordinarie e tattiche, storie e ripartenze | 290 coppie per acquisizione, incluse 56 a d5, 56 a zero nodi, 56 a un nodo, 112 a 4.096 nodi di cui 56 senza nuovo `position`, 10 mirate |
| Continuità dei dati | Stesse righe deterministiche nelle due campagne | [Impronte coincidenti](continuita.log) su equivalenza, tracce e casi di confine. [Dati prima](parita/grezzi/indice.json) e [dopo](finale/grezzi/indice.json) |

Le sette configurazioni sono le cinque modalità storiche e i due controlli con riuso attivo in PVS e SogliaConferma. Il confronto esclude soltanto tempi e memoria residente osservata. La TT resta vincolata. La diagnostica aggiunge una sola opzione UCI con default `Off`. Sono rimasti invariati i precedenti annunci.

Fra i limiti [mirati](finale/derivati/risultati.json) ci sono lo stop PVS dentro il sondaggio a 3 visite e dentro la seconda ricerca a 12 e 62, interruzioni durante le verifiche di Soglia e SogliaConferma, e la chiusura esatta di d1 a 21 visite dalla posizione iniziale. I due `go` consecutivi a 4.096 visite mantengono le stesse opzioni, FEN e storia.

### Orologi e collaudo in partita

Le [48 ricerche sugli orologi](finale/derivati/risultati.md#orologi-reali) coprono, per ciascun motore, i due metodi e i due colori. Il banco verifica la legalità, il prefisso completato, la risposta unica, `isready` mentre si cerca e la ripartenza a d2. Nessun vincolo di uguaglianza della mossa fra ricerche concluse a profondità diverse.

| Binario | 1 ms | 50 ms | 60 ms da orologio | Massimo dopo stop | Massimo per ready | Sforamenti |
|---|---:|---:|---:|---:|---:|---:|
| Storico | 0,059–0,100 | 47,179–49,302 | 57,215–57,252 | 0,280 | 0,224 | 0/12 |
| R01 | 0,064–0,091 | 47,118–47,200 | 57,217–57,287 | 0,649 | 0,328 | 0/12 |

Tempi esterni in millisecondi, quattro misure per colonna di budget e binario. A 1 ms il motore restituisce la riserva. Tutte le otto ripartenze sono riuscite. L'assenza di sforamenti in questa prova breve non garantisce il comportamento sotto carico. Il vecchio `go mate 1` ha richiesto lo stop esterno e ha risposto in 255,866 ms. Il nuovo lo ha rifiutato in 0,248 ms. Entrambi hanno poi restituito `b1c3` a d2.

Le [quattro partite](finale/derivati/partite.pgn) con PVS identico hanno mantenuto la storia completa. L'arbitro chess.js reclama alla prima posizione raggiunta che lo consente. Verifica prima il matto e non anticipa il reclamo sulla mossa dichiarata. In entrambe le coppie ha vinto il Bianco per matto, a 125 semimosse dopo l'avvio con `e2e4 e7e5 g1f3 b8c6` e a 99 con `d2d4 d7d5 c2c4 e7e6`, aperture incluse. Tutte le 432 ricerche hanno consumato 4.096 visite, per 1.769.472 visite complessive. A colori invertiti coincidono le 216 coppie di risposte. Quattro PGN riletti fino alla stessa FEN, nessuna partita incompleta, nessun errore o timeout. Il collaudo non fornisce una stima Elo.

### Ricostruzione e ritardi osservati nel clone

Sul [clone pulito di 63ead95](clone.log), in una cartella con spazi, ho ripristinato il solo pacchetto del lockfile. Entrambe le prove si sono ricostruite senza eseguibili. Poi ho compilato e verificato il clone, usando la stessa toolchain tramite `-Strumenti`. Coincidono tutti i 55 input, i 13 file della toolchain, la configurazione e gli hash dei dieci eseguibili. Si possono rigenerare i risultati conservati e ottenere lo stesso motore senza ripetere le misurazioni.

Nella **suite supplementare del clone**, distinta dalla campagna congelata, si sono osservati due sforamenti esterni con AlphaBeta. Dopo l'arrocco nella Kiwipete, `go movetime 1` ha impiegato 1,005 ms con zero visite e tempo interno di 0 ms. Dopo `e2e4`, `go wtime 6000 btime 1200 winc 0 binc 30` ha impiegato 81,935 ms su 60 nominali, con 57 ms interni. Già alla ricezione di d1 erano trascorsi circa 28,4 ms a fronte di 2 ms dichiarati dal motore. I registri non separano attesa sulla pipe, pianificazione dei processi e consegna al lettore. Non è possibile attribuire il ritardo a una di queste componenti. Le risposte sono state singole e legali, con `readyok` successivo. Restano documentate entrambe le osservazioni, senza sostituire i tempi della prova congelata.

## Prestazioni a parità di albero

**Superato per entrambi i metodi.** [Acquisizione](finale/esecuzione.log), [tempi appaiati per posizione](finale/derivati/tempi.csv), [risultati completi](finale/derivati/risultati.md#prestazioni) e [dati grezzi](finale/grezzi/time.jsonl.gz).

PC locale AMD Ryzen 3 7320U, Windows x64 10.0.26300, Node.js 24.14.0. Un'unica raccolta di costo con i binari congelati, senza esperimenti paralleli. Due processi persistenti dedicati, otto riscaldamenti fuori campione, un solo `go depth 4` attivo per volta, riuso, tracce e profilo spenti. Cronometro monotono da scrittura di `go` a ricezione di `bestmove`. Opzioni, FEN, barriere, controlli, compressione e scrittura su disco rimangono fuori dalla misura.

Quattro configurazioni ottenute incrociando metodo e binario. Il seme 41001 governa le permutazioni di etichette e posizioni. Le sequenze ABDC, BCAD, CDBA e DACB assegnano ogni posto una volta a ciascuna configurazione per FEN, coprendo tutte le 12 precedenze interne ordinate. Verificate [3.840 precedenze](continuita.log). Quattro giri, 1.280 ricerche per cella, 5.120 totali.

| Metodo | Totale storico → nuovo (ms) | Mediana (ms) | p95 (ms) | Variazione del totale | IC 95% |
|---|---:|---:|---:|---:|---:|
| PVS | 40.176,767 → 37.296,062 | 26,029 → 23,666 | 76,592 → 72,932 | −7,1701% | [−8,0541%, −6,2704%] |
| SogliaConferma | 41.763,153 → 38.723,558 | 26,045 → 23,792 | 77,673 → 73,835 | −7,2782% | [−8,0351%, −6,5673%] |

La variazione è `100 × (Σ nuovo / Σ storico − 1)`. I 10.000 ricampionamenti con reinserimento, seme 123456789, estraggono FEN appaiate ordinando gli ID in ASCII. Un'estrazione conserva insieme le quattro repliche e usa gli stessi indici per i due metodi. Percentili empirici ai ranghi 250 e 9.750. Superamento con estremo superiore ≤ +3%, regressione con estremo inferiore > +3%, altrimenti inconcludente.

Il nuovo binario è più rapido sulla somma delle repliche per 309 FEN in PVS e 301 in SogliaConferma. Rimangono rispettivamente 11 e 19 FEN più lente. Picco residente di processo 130.695.168 byte per lo storico e 130.678.784 per il nuovo. La TT è identica. I picchi riguardano il processo nell'insieme dei due metodi. La fase cronometrata dura 160,229 s includendo gli intervalli fra ricerche. L'intera acquisizione finale dura 351,512 s.

I risultati descrivono questo PC e questo campione di sviluppo. Il confronto isola il pacchetto di modifiche nel suo insieme. Non attribuisce il risparmio a uno specifico file o a una singola funzione. Il tempo totale del nuovo PVS resta inferiore a quello di SogliaConferma.

## Dove si concentra la quiescenza

[Profilo per livello](finale/derivati/profilo.md) · [Istogrammi e misure](finale/derivati/profilo.json) · [Sessione separata](finale/grezzi/profile.jsonl.gz)

Il compilatore genera dal medesimo nucleo un percorso di gioco privo dei contatori diagnostici e uno strumentato. Per 640 ricerche, 2.560 livelli, il confronto con le risposte prive di diagnostica conserva mosse, limiti, visite e contatori. A ogni livello la differenza di visite cumulative è uguale alla somma di ordinarie, primi ingressi e ricorsive. Verificate anche le somme di visite in quiescenza (Q), uscite immediate TT e valutazioni. L'istogramma conta una sequenza dal primo ingresso in Q al ritorno, rami alternativi compresi. La somma delle frequenze dà gli ingressi. La somma di costo per frequenza dà le visite Q.

| Dalle iterazioni 1–4 | PVS | SogliaConferma |
|---|---:|---:|
| Ordinarie | 473.599 | 519.680 |
| Primi ingressi Q | 1.204.465 | 1.225.865 |
| Ricorsive Q | 2.770.649 | 2.934.514 |
| Quota delle visite in Q | 89,354% | 88,896% |
| Uscite TT ordinarie / Q | 11.007 / 218.940 | 49.197 / 233.790 |
| Arresti statici Q | 2.121.286 | 2.176.698 |
| Nodi Q in scacco / evasioni visitate | 413.077 / 593.065 | 430.187 / 618.044 |
| Catture / promozioni visitate in Q | 2.517.292 / 15.314 | 2.668.249 / 16.259 |
| Costo 1 | 65,883% | 64,670% |
| p50 / p90 / p95 / p99 / p99,9 | 1 / 6 / 10 / 30 / 123 | 1 / 6 / 11 / 32 / 125 |
| Massimo | 2.035 | 1.493 |
| Quota di visite Q nell'1% più costoso | 21,917% | 21,453% |

Gli scacchi sono contati dopo la TT e il controllo terminale. Evasioni, catture e promozioni sono attributi delle mosse percorse e possono sovrapporsi. Un arresto sulla valutazione statica esclude il caso in cui il reclamo basterebbe già a tagliare.

**Al solo d4** la differenza SogliaConferma meno PVS è di 250.815 visite. Si divide in 39.878 ordinarie, 29.323 primi ingressi e 181.614 ricorsive in più. L'84,10% del divario ricade in Q. Questo localizza le visite, senza stabilire quale scelta a monte le abbia prodotte. Per `022Py` il percorso `g4f4 c6c5 h2h4 b8d7` apre in entrambi i casi la sequenza più costosa di d4, 1.510 e 1.493 visite fino a una profondità massima di 27 semimosse. Il [controllo indipendente](continuita.log) ha rigiocato con chess.js i 32 percorsi conservati, limitati ai quattro ID prefissati.

### Componenti misurate

| Somma dei tempi trascorsi nelle chiamate strumentate (ms) | PVS ordinaria | PVS Q | SogliaConferma ordinaria | SogliaConferma Q |
|---|---:|---:|---:|---:|
| Generazione legale completa | 585,058 | 4.765,823 | 591,789 | 4.930,139 |
| Ordinamento | 2.068,018 | 148,658 | 2.147,497 | 163,578 |
| Valutazione | 0 | 578,261 | 0,241 | 605,012 |

In Q si generano 122.079.618 mosse legali in PVS e 127.698.782 in SogliaConferma. Dopo arresti e filtro ne arrivano all'ordinamento il 3,63% e il 3,75%. Fra le sole tre componenti misurate, la generazione assorbe circa il 65% della durata. Circa il 93% del tempo di ordinamento ricade sui nodi ordinari. Una valutazione futura più costosa toccherebbe oltre 3,3 milioni di chiamate per metodo su una singola passata.

Sono somme di durate monotone con il costo della strumentazione, distinte dalla misura esterna a profilo spento. Mancano altre attività quali gestione dello stato, TT e comunicazione. Non si può leggere il numero di visite come tempo CPU, né prevedere dalla tabella il risparmio di una scorciatoia.

## Riproducibilità e archivi

La nuova prova parte dal campione autonomo. Il manifesto versionato identifica commit, differenze locali, ambiente, suite, input, eseguibili, piano, semi e calendario. Al congelamento e alla chiusura dell'acquisizione si verificano build, dati e file attivi. La raccolta usa ID espliciti e creazione esclusiva. Una discordanza conserva il primo contesto e non viene sostituita da una ripetizione silenziosa.

Le righe JSONL compresse includono impronta del manifesto, fase, indice, configurazione e dialogo ricevuto. La rilettura controlla elenco, dimensioni e SHA-256 prima della decompressione a flusso. Verifica poi l'esatta sequenza prevista. Il riepilogo ricalcola JSON, Markdown, CSV e PGN e li confronta con i [prodotti conservati](finale/derivati/SHA256SUMS). I [test negativi](banco.log) includono duplicati, falsi abbinamenti, troncamenti, file o righe mancanti, modifica dei prodotti, processi bloccati, errori su stderr e doppi `bestmove`.

Il [verificatore degli archivi](../../archivio/verifica.mjs) estrae con Git i 43 strumenti originali di `d5894d7` senza conversione di testo. Legge dalla copia di lavoro i dati storici e controlla i byte sullo stesso flusso copiato in un'area isolata. I riepiloghi originali girano con i permessi di lettura limitati all'area temporanea. [369 file e 52.065.959 byte](archivi.log) coincidono con i blob storici. Ricostruiti byte per byte 4 prodotti di T02-01C, 3 di T03-01, 6 per ciascuna delle tappe T03-02, T03-03 e T03-04, in totale 25. Su copie temporanee sono state respinte anche le conversioni LF/CRLF.

Dopo il ripristino delle [dipendenze](../../../README.md#compilazione-e-prova), questi comandi PowerShell controllano le raccolte dalla radice del repository.

```powershell
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/parita
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/finale
node .\ricerca\banco\test\continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
node .\ricerca\archivio\verifica.mjs
```

Per ripristinare il riferimento si usa `node .\ricerca\archivio\ripristina.mjs` dopo la preparazione della toolchain. Il comando produce `ricerca/.tools/ripristino/d5894d7/motore.exe` e rifiuta qualsiasi hash diverso da quello della suite storica. L'originale separato prima della riscrittura era in `ricerca/.tools/riferimenti/d5894d7/motore.exe`. I [comandi di parità](parita/esecuzione.log) e [della prova finale](finale/esecuzione.log) registrano gli ID utilizzati. Per una nuova esecuzione usare ID liberi. La [guida](../../README.md#banco-di-ricerca) descrive i passaggi.

## Scelta della prossima architettura

| Direzione | Costo | Rischio principale | Beneficio atteso | Cosa la smentirebbe |
|---|---|---|---|---|
| Ridurre il costo delle foglie a parità di albero | Sviluppo e verifica di un percorso di generazione più economico. Il protocollo di costo attuale richiede circa 160 s | Perdere stallo, evasioni, reclamo su tranquilla o ordine delle mosse | Beneficio condiviso fra i metodi. La generazione completa domina le tre componenti osservate, soprattutto in Q | Anche una sola divergenza deterministica viola il vincolo. A parità di albero, un tempo totale senza risparmio toglie il vantaggio pratico |
| Stimare il costo complessivo di verifiche alternative | Due rami con prefisso riprodotto e giudizio profondo solo per mosse diverse. Nessun addestramento nella diagnosi | Confrontare stati diversi, trascurare i tentativi falliti o usare informazioni successive alla scelta | Quantificare se resta una mossa migliore alla scadenza, includendo i cambiamenti della TT e il seguito tattico | Persino un selettore perfetto guadagna troppo poco rispetto alla migliore scelta fissa |
| Apprendere dalle partite proprie con un piccolo valutatore incrementale condiviso | Raccolta di partite, addestramento e inferenza a milioni di foglie, poi partite appaiate | Perdita di profondità a tempo uguale, dati autocorrelati, contaminazione delle aperture | Valutazioni migliori potrebbero migliorare entrambi i metodi anche quando visitano meno nodi | Il vantaggio scompare a tempo uguale dopo aver addebitato l'inferenza, o non si replica su aperture nuove |

La prima strada ha un bersaglio di costo visibile. La seconda può chiarire con un investimento limitato se il controllo delle domande abbia margine pratico. La [replica T03-03](../20261223T230937570Z-T03-03-d4/risultati.md) lascia il 3,86% di visite in più di PVS anche scegliendo perfettamente fra le due politiche per costo a d4. [T03-04](../20261223T233846980Z-T03-04-d4/risultati.md) mostra quanto pesi il seguito dopo un taglio. Rimane aperta la qualità della scelta quando il budget termina prima del livello successivo. È questa l'incertezza che raccomando di risolvere per prima. La terza strada richiede dati di forza che il collaudo attuale non fornisce.

## Un solo esperimento proposto al direttore

**Quanto varrebbe scegliere perfettamente la prima verifica alla scadenza?** La raccomandazione riguarda un esperimento di diagnosi prima dell'addestramento. R01 non allena un selettore e non cambia la politica predefinita.

1. Congelare 320 nuove posizioni, una per partita e famiglia, con i due colori bilanciati, disgiunte dal pilota, da T03 e dalle aperture riservate alle prove di forza. Registrare storia completa, chiavi, provenienza e seme. Un solo budget di 12.288 visite per radice, prefisso incluso. Il budget cade vicino alle [mediane cumulative d4 di sviluppo](../20261223T233846980Z-T03-04-d4/risultati.md#visite) e mira a produrre decisioni complete e incomplete. Si tratta di una prima approssimazione deterministica della scadenza. I tempi osservati restano un vincolo per l'eventuale seguito.
2. Partire due volte con TT fresca della stessa dimensione. Rigiocare fino alla prima rivale idonea di d4, verificando identità di storia, intervalli, ordine, domande, visite spese e TT. Il controllo A interroga la prima rivale come Soglia. B usa l'unica conferma di SogliaConferma. Dopo la scelta applicare in entrambi i rami la politica ordinaria, conservando in ciascuno i cambiamenti prodotti nella sua TT. Contare costi di risposte fallite, seguito tattico, interruzione e ultima decisione pubblicata. Una radice che non raggiunge la scelta contribuisce zero e rimane nel denominatore.
3. Contare le mosse pubblicate diverse. Solo per quelle, applicare le due mosse con la storia corretta e stimarle offline con lo stesso PVS indipendente a d4 dal figlio, TT azzerata, massimo 65.536 visite per figlio. Riportare i valori dal lato della radice, trattare i reclami disponibili e limitare l'utilità proxy a [−200,+200] centipedoni. Per una coppia non valutabile riportare l'intervallo fra esito peggiore e migliore possibile senza escluderla. Agli esiti dimostrati dare precedenza e tenerli distinti dalle stime.
4. Quantificare il margine di una scelta perfetta con `media(max(A,B)) − max(media(A),media(B))` e un intervallo di confidenza al 95% da 10.000 ricampionamenti delle famiglie appaiate. Pubblicare anche le frequenze di accesso, cambio della mossa e mancanza di giudizio. Il massimo è retrospettivo. Costi e risposte dei rami, TT successiva e giudizio profondo non entrano nelle caratteristiche disponibili prima della scelta.
5. Fissare prima dell'estrazione un minimo pratico di 1 centipedone medio sul campione intero. Se persino il limite superiore al 95% della stima ottimistica resta sotto 1, abbandonare questa scelta binaria. Un intervallo che attraversa il minimo è inconcludente. Solo un limite inferiore prudente sopra 1 giustificherebbe valutare un successivo apprendimento su dati separati. La metrica misura opportunità rispetto al giudice scelto. La forza a tempo uguale richiederebbe in seguito verifiche indipendenti in partita.

Costo previsto per il PC della prova, esclusa la preparazione del campione. Al massimo 7.864.320 visite nei due rami e 41.943.040 nel giudice se tutte le mosse differissero. Nel nuovo binario, a profilo spento, il rapporto fra tempo esterno e visite è 2,07–2,10 µs per visita. A parità di quel costo, circa 16 s per i rami al tetto e fino a circa 105 s complessivi con il giudice al tetto. Prevedere 2–5 minuti includendo controlli di prefisso, TT e trasporto. È una stima di pianificazione sensibile alla distribuzione delle posizioni.
