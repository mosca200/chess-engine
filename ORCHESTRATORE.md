# AUTO-10 · A riconosce le posizioni in cui vale la pena calcolare di più?

**Sei lo sviluppatore. Esegui una sola prova riprendibile.** Misura il valore di collegare la decisione di spesa ai segnali della ricerca in corso. Il programma costruisce da solo un controllo che ha accesso allo stesso credito di A e sceglie quanto spendere senza osservare quei segnali. Nessun nuovo addestramento o ritocco dopo i risultati.

## Decisione su AUTO-09

[AUTO-09](https://github.com/mosca200/chess-engine/blob/3ff63af77444a2ec7d054e7d9d7c2895502a4012/ricerca/runs/AUTO-09/RAPPORTO.md) è chiuso. R34 ottiene 46,18% contro A e 46,35% contro M. Si archivia R34. A ottiene 159/288 contro C (55,21%, intervallo descrittivo 51,91–58,51%) e 141/288 contro M. M usa a sua volta la rete di A in molti turni. Conserva C-PVS come riferimento e A come candidato da verificare.

Aggiornati da GitHub. Crea `esperimenti/auto-10` dal commit di questo mandato su `origin/main` in una copia pulita. Solo lì incorpora AUTO-09 con `git merge --no-ff --no-edit 3ff63af77444a2ec7d054e7d9d7c2895502a4012`. Verifica che il mandato resti invariato. Lavora in `ricerca/`, riusa il banco AUTO-09. Preserva motore, archivi precedenti, stabile, Gioca C, Cute Chess e partite personali. Controlla le impronte di binari, dati e pesi.

## Tre strategie con gli stessi pesi C

- **C** usa PVS a quota fissa T = 262.144 nodi.
- **A** usa l’allocatore congelato di [AUTO-03](https://github.com/mosca200/chess-engine/blob/a628bd6536b998b4d44704fb289561d5f2b2065a/ricerca/runs/AUTO-03/MODELLO.md), con modello e prezzo 32 invariati.
- **B** riceve lo stesso accredito e può fermarsi, proseguire o estendere la ricerca come A. Seleziona l’azione usando il proprio credito e segnali campionati da altre posizioni. Le mosse sono sempre scelte da PVS sulla scacchiera vera.

### Costruzione automatica di B

Usa solo gli input `x` dei 5.330 punti utili fra le 5.920 storie di studio in `AUTO-03/sviluppo/confronti.json.gz` con `validazione === false`. Escludi bersagli, esiti, vecchie finali e dati di verifica dalla costruzione di B. Per ogni input calcola la scelta di A con zero, una, due e tre quote di credito. Verifica che la politica mantenga la stessa fascia oltre tre quote. Conta arresti, prosecuzioni ordinarie ed estensioni, in quest’ordine.

| Credito prima del turno | Arresti | Ordinarie | Estensioni |
|---|---:|---:|---:|
| Meno di T | 5.317 | 13 | 0 |
| Da T a meno di 2T | 3.770 | 113 | 1.447 |
| Da 2T a meno di 3T | 2.264 | 241 | 2.825 |
| Almeno 3T | 1.462 | 302 | 3.566 |

La tabella serve da riscontro. Ricavala dai dati. Prima di ogni ricerca di B estrai uniformemente con reinserimento un indice fra i 5.330 e usa l’azione di quella riga alla fascia del saldo reale di B. Una sola estrazione per turno proprio fuori libro, anche se mancherà il punto utile. Registra indice, credito, azione richiesta ed effettiva. Nessun accesso alla storia corrente per il sorteggio. Per ciascuna replica, radice e colore genera un flusso deterministico indipendente, con gli stessi indici contro avversari diversi a pari turno proprio. La ripresa e l’ordine dei processi devono lasciare inalterate le estrazioni.

### Esecuzione senza modificare la ricerca

Usa per B lo stesso binario e la stessa interfaccia `--allocate` di A. Puoi generare tre modelli costanti nel formato ANDREA03 con prezzo 1 e tutti i parametri a zero salvo le prime due intercette finali, rispettivamente `(0,0)`, `(1,0)`, `(1,2)`. Seleziona il processo prima del singolo `go`. Verifica la parità con il codice C++20, inclusi i confini di credito. A e B intervengono al primo livello completo da 65.536 nodi inclusi a meno di T, con profondità sotto 128. Senza punto utile entrambi mantengono il limite ordinario. La disponibilità del punto e il costo dell’arresto dipendono sempre dalla posizione reale.

Un solo albero di ricerca per turno. TT da 120 MiB reinizializzata, un thread, ponder spento. Conto individuale per partita e colore come in AUTO-03. Accredita T a ogni turno proprio fuori libro. Estensione a 2T solo con almeno T di credito pregresso. Verifica a ogni turno che il saldo sia non negativo e uguale agli accrediti cumulati meno i nodi effettivi. Prova a parità di storia, azione e credito che coincidano mosse, livelli utili e nodi. Nei riusi verifica anche modello effettivo, modalità, opzioni e identità della richiesta.

## Torneo e verdetto automatico

Congela in Git codice, piano, modelli, tabella, ordine degli input, semi, flussi, criteri, calendario e riserve prima di giocare. Usa 144 radici nuove in 24 famiglie note esterne allo studio, sei per famiglia, con i controlli di AUTO-09 aggiornati a tutto lo storico fino ad AUTO-09. Verifica prefissi, continuazioni, riserve, trasposizioni e simmetrie. Preserva le nove famiglie inedite per conferma. Se il calendario è irrealizzabile documentalo prima di giocare.

- Due flussi indipendenti di B, designati in anticipo B1 e B2. Gioca A–B1, A–B2, B1–C, B2–C e una sola volta A–C. Stesse aperture e colori invertiti in tutti i confronti. Cinque serie da 288 partite, **1.440 in totale**, in blocchi bilanciati indipendenti dai risultati.
- La misura primaria è la media dei punteggi percentuali di A contro B1 e B2. Vittoria un punto, patta mezzo. Mostra le due repliche e tutti gli altri confronti, con vittorie, patte, sconfitte, punti e risultati per colore e famiglia. Intervalli descrittivi al 95% da 10.000 ricampionamenti comuni per famiglia, mantenendo appaiati colori, radici e repliche. Ricalcola le medie dentro ogni estrazione. Non sommare le vecchie campagne.
- In ciascun confronto A–B misura i nodi medi per turno su tutti i turni, le frequenze delle tre azioni sui soli punti utili, i turni senza punto, i saldi residui e le differenze per fascia di credito. Considera il controllo comparabile se in entrambe le repliche la spesa media di B differisce da A al massimo del 5% e ciascuna frequenza aggregata differisce al massimo di 5 punti percentuali. Sono tolleranze operative, da non correggere in corsa.
- Con torneo completo e regolare e controllo comparabile, considera il valore dei segnali sostenuto da questa prova solo se A supera il 50% in entrambe le repliche, il limite inferiore dell’intervallo primario supera il 50% e A supera C. Se il controllo è sbilanciato sospendi l’attribuzione. Se A e B superano C ma il confronto diretto è incerto, distingui il possibile vantaggio della flessibilità dal contributo ancora incerto dei segnali. Un intervallo che include la parità non dimostra equivalenza. Nessuna promozione automatica, stima Elo o conclusione a tempo uguale.

## Limiti e consegna

Un comando, 12 partite simultanee con riassegnazione immediata finché resta coda. **120 minuti reali cumulati** inclusi dati, misure, partite e riprese. Escludi sviluppo del codice, compilazione, pause e redazione. Prova la ripresa senza duplicati anche dopo errori di salvataggio. Nessuna vittoria tecnica. Al limite salva il parziale e il comando di ripresa senza riavvio automatico o verdetto sulle fasi incomplete.

In `ricerca/runs/AUTO-10/` conserva piano, comando, PGN, registri, costi, decisioni e ricalcolo offline. In `RAPPORTO.md` indica se A supera B, se A e B superano C e con quale spesa effettiva. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-10`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto e il verdetto. Fermati senza modificare main o assegnare altri lavori.
