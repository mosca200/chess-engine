# P02-03 · Usare le verifiche già concluse quando si interrompe PVS

**Sei lo sviluppatore. Implementa e misura un solo algoritmo sperimentale di scelta della mossa a nodi fissi.** Può Andrea correggere l’ultima scelta completa se, al livello successivo, ha già dimostrato che una rivale è migliore? Nessuna nuova partita, nessun orologio, nessun motore esterno. Pubblica i risultati e fermati per il riesame.

Ho chiuso [P04-06](https://github.com/mosca200/chess-engine/blob/f5c438bb7710cd861823db6c4fea488a4b869435/ricerca/runs/P04-06/RAPPORTO.md) come tecnicamente non valido. Due sconfitte per tempo quasi simultanee. Scudo aveva già comunicato la mossa in 23 ms su 341 disponibili. Il ritardo successivo dell’arbitro non giustifica modifiche al tempo di Andrea. Nessuna promozione. Nei [contatori di Stabile](https://github.com/mosca200/chess-engine/blob/f5c438bb7710cd861823db6c4fea488a4b869435/ricerca/runs/P04-06/diagnosi/nodi.md) il 47,82% dei nodi cade dopo l’ultima profondità completata. Verifica se quel lavoro può cambiare utilmente la scelta.

## Base e perimetro

Aggiornati da GitHub. Crea `esperimenti/p02-03` da `origin/main` al commit di questo mandato, in una copia pulita. Usa Andrea Stabile [5fc9244](https://github.com/mosca200/chess-engine/commit/5fc9244b7bf9d40b176607ae7f0535885868d572), SHA-256 Release `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e`. Lascia fuori i rami sperimentali dello scudo e dei confronti esterni. Preserva mandato, archivi, partite private e profili Cute Chess.

In [Search::run](ricerca/src/search.cpp) PVS conserva la scelta dell’ultima profondità interamente conclusa. Nel [risolutore locale](ricerca/src/engine/local.cpp) una prova a finestra stretta può aver già stabilito un limite utile prima che si interrompa la ricerca successiva. Calcola entrambe le scelte **durante la stessa ricerca**. Usa un osservatore sperimentale disattivabile e registra l’alternativa separatamente nel banco. Lascia invariati il normale `bestmove`, il punteggio e la profondità pubblicati via UCI. Nessuna modifica a valutatore, ordinamento, finestre, tabella, quiescenza o budget.

## Unica regola da provare

1. Sia A la mossa pubblicata dall’ultima iterazione completa di profondità d. All’ingresso in d+1 azzera i limiti delle mosse alla radice. I valori del livello precedente non vincolano quello nuovo.
2. Registra solo risposte effettivamente concluse alla radice, inclusa la prova PVS a finestra stretta prima dell’eventuale nuova ricerca. Dalla prospettiva del tratto classifica ciascuna risposta con la finestra effettiva di quella chiamata. Aggiorna il limite inferiore L, quello superiore U o entrambi per un valore esatto. Mantieni storia, reclami di patta e distanze di matto coerenti col motore. Scarta il valore di una chiamata interrotta. Una prova conclusa prima di quella chiamata resta utilizzabile.
3. Solo se d ≥ 1 e d+1 è rimasta incompleta per esaurimento dei nodi, considera le rivali B per cui **L(B) > U(A)** a d+1. Scegli quella con L massimo, a parità la prima nell’ordine di visita alla radice. Altrimenti conserva A o la riserva originale. Nessuna visita aggiuntiva. Se l’ultima visita completa un intero livello, vale la normale decisione completa.
4. Questa regola dimostra un confronto locale fra due mosse. Altre mosse potrebbero ancora superarle. Per ogni cambio conserva A, B, profondità, limiti, finestre, ordine e visite delle prove decisive. Distingui i cambi resi possibili dalla sola prova stretta da quelli già giustificati da una ricerca completa del figlio.

## Verifica e misura senza orologio

- Compila in Release. Esegui la suite e controlli mirati con piccoli alberi risolti esaustivamente. Verifica inclusione dei valori nei limiti, interruzione durante la prova o la nuova ricerca, uguaglianza, cambio di livello, ultima visita esatta, patte, matti e assenza di una scelta completa. Ogni cambio deve essere giustificato da prove valide alla stessa profondità.
- Prima della misura congela in Git codice, piano, impronte, campione, metodo di giudizio e analisi. Riusa le [400 posizioni di sviluppo con storia di P02-02](ricerca/runs/20261229T164709580Z-P02-02/campione.json), SHA-256 `0c53b3fcda07f755ad8c8839dd19a56f1c1ff25e389c1d05bcd65692a91a8d42`. Una ricerca PVS da **65.536 nodi** per posizione e versione, un thread, TT da 120 MiB, profilo e riuso delle difese spenti. Nessun limite di tempo scacchistico.
- Confronta la traccia delle decisioni complete con la Release stabile. Richiedi stesse mosse, valori, profondità, contatori di visite e arresto per lo stesso budget. Registra tempi esterni solo per descrivere il costo di osservazione. Se il percorso cambia o una prova è falsa, correggi il difetto prima di interpretare i dati e documentalo.
- Per le sole scelte differenti sottoponi A e B al medesimo giudice AlphaBeta **della stabile**. Riparti dalla storia reale dopo ciascuna mossa, con ricerca separata da 1.048.576 nodi per figlio. Riusa il [metodo di P02-02](ricerca/qualita/giudizio.mjs) con segno dalla radice, terminali e reclami. Per le stime richiedi una profondità comune, inclusa la mossa forzata, strettamente maggiore di d+1. Altrimenti segna il caso incerto. Mantieni distinta la prova locale dalla stima più profonda.

## Decisione e consegna

Misura primaria **100 × (cambi favorevoli − cambi sfavorevoli) / 400**. Usa la soglia di 50 centipedoni e il trattamento dei matti di P02-02. Mosse uguali, differenze sotto soglia e incertezze valgono zero. Riporta anche il saldo attribuendo tutti gli incerti al caso peggiore, i conteggi per posizioni ordinarie e tattiche, la concordanza tattica e i maggiori guadagni e danni. Se non c’è alcun cambio, documenta quanti casi si fermano prima di ottenere i limiti necessari.

Considera il segnale promettente per ulteriori verifiche soltanto con correttezza e parità confermate, almeno **una scelta netta ogni 100 posizioni** e saldo ancora positivo nello scenario peggiore. In caso contrario conserva l’esito e fermati senza ritoccare la regola o ampliare il campione. È una prova di sviluppo sulla qualità stimata delle mosse. Nessuna conclusione sulla forza in partita.

In `ricerca/runs/P02-03/` conserva piano, ambiente, comandi, commit, impronte, dati grezzi compressi, controlli, ricalcolo offline e un breve `RAPPORTO.md`. Aggiorna guida e stato. Escludi binari e dati privati. Pubblica solo su **`origin/esperimenti/p02-03`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto con il numero di cambi, il saldo, gli incerti e il verdetto.
