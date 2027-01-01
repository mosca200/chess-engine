# AUTO-12 · Sviluppa il validatore indipendente delle politiche di Andrea

Sei lo sviluppatore di chess-engine. Costruisci un programma riutilizzabile che importi i modelli prodotti da AUTO-11, generi controlli su misura, esegua una verifica su aperture escluse dalla selezione e restituisca una decisione motivata e ricalcolabile. L’interfaccia deve poter valutare una futura generazione cambiando il manifesto in ingresso, senza riscrivere il programma.

## Ingresso e isolamento

Esegui di nuovo git fetch origin. Questo file è il mandato. Ignora come incarichi attivi ORCHESTRATORE.md e AUTO-11. Verifica su `origin/esperimenti/auto-11` il commit finale pubblicato, il rapporto completo, le tre generazioni e `ricerca/runs/AUTO-11/finalisti.json`. Se AUTO-11 è incompleto o incoerente, conserva il lavoro e segnala il blocco. Nessun finalista sostitutivo, nuova selezione o duplicazione di campagne.

Crea `esperimenti/auto-12` in una copia pulita dal commit remoto verificato di AUTO-11. Verifica che includa questo mandato. Lavora in `ricerca/`. Mantieni intatti motore, modelli, mandati, archivi precedenti, stabile, Gioca C, Cute Chess e partite personali.

## Software da realizzare

1. **Importatore e controlli di integrità.** Valida versione del manifesto, percorsi, impronte, genealogie, configurazione del motore e identità di E, R, A e C. Riproduci la selezione dai registri di AUTO-11. Rifiuta artefatti mancanti o alterati prima di giocare. Se E e R coincidono documentalo, evita la serie identica e lascia indeterminato il vantaggio evolutivo. Non inventare punti.
2. **Generatore di controlli condizionati al credito.** Generalizza il codice di AUTO-10 a un modello in ingresso. Ricalcola per E la tabella delle tre azioni sui 5.330 input x utili di solo studio di AUTO-03, per zero, una, due e almeno tre quote di credito. Verifica la saturazione. Genera B1 e B2 con flussi deterministici indipendenti per replica, radice e colore. A ogni turno proprio fuori libro campiona un indice con reinserimento usando il saldo reale del controllo, senza segnali della posizione corrente. PVS sceglie sempre la mossa sulla posizione vera. Registra indice e azione richiesta ed effettiva.
3. **Verifica e decisione.** Implementa da riga di comando preparazione, esecuzione riprendibile e ricalcolo offline da PGN e registri. Controlla calendario, colori, duplicati, completezza, nodi e credito turno per turno. Genera `verdetto.json` e rapporto leggibile con esiti distinti per forza rispetto ad A, confronto con C, utilità della discendenza rispetto a R e contributo dei segnali rispetto ai controlli. Esplicita quali condizioni falliscono. Nessuna promozione automatica.

## Test e protocollo congelato

Aggiungi ed esegui test automatici. Con A riproduci esattamente la tabella di AUTO-10. Prova manifesto corrotto, modelli coincidenti, apertura contaminata, saldo negativo, partita mancante, replica sbilanciata e intervallo che include la parità. Verifica con dati sintetici il ricampionamento appaiato e la decisione. Simula un’interruzione e controlla che ripresa e ricalcolo restituiscano stessi sorteggi e risultati senza duplicati. Congela in Git codice, test, modelli, piano, criteri, semi, tabella e calendario prima di giocare. Nessun addestramento o aggiustamento sui risultati.

- Usa 144 radici nuove, sei per ciascuna delle 24 famiglie note esterne allo studio. Escludi sovrapposizioni con tutto lo storico fino ad AUTO-11, incluse riserve, prefissi, continuazioni, trasposizioni e simmetrie come in AUTO-10. Preserva le nove famiglie inedite. Se impossibile, documenta il vincolo prima di giocare.
- E affronta separatamente A, C, R, B1 e B2 a colori invertiti sullo stesso calendario. 288 partite per serie, massimo 1.440. Eredita le regole di AUTO-10 con T = 262.144 nodi, C fisso, estensione a 2T solo con almeno T di credito pregresso, un thread, TT reinizializzata da 120 MiB e ponder spento.
- Primaria E contro A. Riporta vittorie, patte, sconfitte, punti e punteggi per famiglia e colore per tutte le serie, più la media contro B1 e B2. Intervalli descrittivi al 95% da 10.000 ricampionamenti comuni per famiglia, mantenendo appaiati colori, radici e repliche. Ricalcola la media in ogni estrazione. Non sommare campagne precedenti.
- Misura nodi medi per turno, azioni sui punti utili, turni senza punto, saldi residui e differenze per fascia. In ciascuna replica B richiedi scarto di spesa media rispetto a E entro il 5% e scarto per ciascuna frequenza aggregata entro 5 punti percentuali. Se fallisce, sospendi l’attribuzione ai segnali.
- Conserva E come candidato solo a prova completa e regolare, con controlli comparabili, limite inferiore sopra il 50% contro A, C, R e nella media contro B, e punteggio sopra il 50% contro ciascun B. Altrimenti mantieni A e C. Distingui esito incerto e sconfitta. Un confronto E–R favorevole riguarda questi finalisti. Una sola genealogia non dimostra la superiorità generale del metodo.

## Esecuzione e consegna

Procedi autonomamente con 12 partite simultanee e riassegnazione immediata. Massimo 120 minuti reali cumulati di calcolo incluse riprese, esclusi sviluppo, compilazione, pause e redazione. Al limite salva il parziale e il comando di ripresa senza riavvio automatico o verdetto definitivo. Nessuna vittoria tecnica.

Pubblica programma, test, guida, piano, PGN, registri, verifiche, verdetto e `ricerca/runs/AUTO-12/RAPPORTO.md` solo su **origin/esperimenti/auto-12** senza forzare. Verifica SHA remoto e ricalcolo offline. Restituisci commit, link al rapporto e conclusioni. Fermati senza modificare main o avviare altri incarichi.
