# AUTO-11 · Sviluppa l’evoluzione autonoma dell’allocatore di Andrea

Sei lo sviluppatore di chess-engine. Consegna un componente riutilizzabile che, dato un modello iniziale e un seme, generi varianti, le faccia competere, selezioni il genitore successivo e produca due modelli congelati senza scelte umane. Le partite sono il collaudo del componente.

## Ingresso e isolamento

Esegui git fetch origin. Questo file è il mandato. ORCHESTRATORE.md descrive AUTO-10, da non rilanciare. Attendi la sua consegna finale verificata su `origin/esperimenti/auto-10`. Controlla rapporto, completezza, piano e impronte. Anche un esito scientifico negativo è valido. Se manca la consegna o è parziale, segnala il blocco senza avviare misure. Non duplicare un lavoro già avviato.

In una copia pulita crea `esperimenti/auto-11` dal commit di origin/main che introduce questo file. Incorpora solo lì il commit verificato di AUTO-10 con git merge --no-ff --no-edit. Registra le revisioni. Lavora in `ricerca/`. Preserva mandati, archivi precedenti, stabile, Gioca C, Cute Chess e partite personali.

## Software da realizzare

1. **Generatore di politiche.** Carica e riscrivi il formato ANDREA03 di `ricerca/runs/AUTO-03/modello.txt` (A). Implementa mutazioni deterministiche, limitate e finite dei parametri della rete. Mantieni architettura, prezzo 32, segnali, pesi scacchistici C e ricerca PVS invariati. Registra genitore, seme, modifiche e impronta SHA-256 di ogni modello. Verifica che il motore carichi davvero il figlio.
2. **Filtro di diversità.** Calcola la firma delle azioni sui 5.330 input x di studio utili di AUTO-03, senza esiti né validazione, nelle quattro fasce di credito di AUTO-10. Scarta cloni comportamentali del genitore o di altre proposte dello stesso gruppo. Fissa prima soglia di differenza, limiti di mutazione e massimo di tentativi. Se esauriti, salva la diagnosi. Verifica le decisioni contro il C++ ai confini del credito.
3. **Ciclo di selezione.** Implementa due modalità della stessa procedura. E muta il vincitore precedente. R riparte sempre da A per generare proposte indipendenti e conserva in gara il proprio vincitore. Stessa legge di mutazione e stesso budget. Seleziona per punti totali contro A e C, patta mezzo punto, con spareggio deterministico preregistrato indipendente dagli esiti. Nessun ritocco dopo aver visto i risultati.
4. **Persistenza e riuso.** Un solo comando avvia o riprende il ciclo da configurazione. Salva atomicamente stato, genealogia, modelli e partite identificate univocamente. Ricostruisci classifiche e finalisti dai registri anche senza giocare. Esporta `ricerca/runs/AUTO-11/finalisti.json` solo a ciclo completo, con versione dello schema, percorsi relativi, SHA-256, firme, genealogie e riferimenti a piano, A, C, motore e semi. Deve essere leggibile da un altro programma.

## Prove obbligatorie prima della campagna

Aggiungi test automatici per lettura e riscrittura del modello, mutazioni riproducibili, filtro dei cloni, parità col motore, selezione su esiti sintetici noti e discendenza corretta di E e R. Simula interruzione e ripresa con ordine dei processi diverso. Verifica stessi modelli, stesse classifiche e zero duplicati. Esegui una prova minima end-to-end separata dai dati ufficiali. Congela in Git codice, prove, configurazione, semi, criteri, calendario e riserve prima delle misure.

## Collaudo e consegna

- Generazione 1 comune con quattro proposte da A. Nelle generazioni 2 e 3 ogni percorso rivaluta il proprio vincitore e quattro nuove proposte sulle stesse aperture della generazione. Nessun punto ereditato. Valuta una sola volta gli incontri identici condivisi, imputandoli a entrambi i percorsi.
- Per politica e generazione usa 16 radici, due per ciascuna delle otto famiglie di studio di AUTO-03, diverse fra generazioni. Contro A e C a colori invertiti sono 64 partite per politica, al massimo 1.536 complessive. Escludi le famiglie di verifica. Registra punti, azioni, diversità delle mosse, credito e nodi effettivi. Nessun test finale sui vincitori.
- Eredita contabilità e controlli di AUTO-10. T = 262.144 nodi a turno proprio fuori libro, estensione a 2T solo con almeno T pregresso, saldo individuale sempre verificato. C a quota fissa. Un thread, TT reinizializzata da 120 MiB, ponder spento.
- 12 partite simultanee con riassegnazione immediata. Massimo 120 minuti reali cumulati di calcolo incluse riprese, esclusi sviluppo, compilazione, pause e redazione. Al limite salva il parziale e il comando di ripresa. Nessun riavvio automatico, vittoria tecnica o finalista inventato.

Procedi autonomamente. Documenta comandi, test e interfaccia. Pubblica codice, test, modelli, piano, PGN, registri e `ricerca/runs/AUTO-11/RAPPORTO.md` con stato esplicito, esito del ricalcolo e limiti della selezione. Pubblica solo su **origin/esperimenti/auto-11** senza forzare. Verifica SHA remoto e recuperabilità degli artefatti. Restituisci commit e link al rapporto. Fermati qui. AUTO-12 richiede il secondo messaggio in coda.
