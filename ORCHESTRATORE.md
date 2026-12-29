# R01-REV2-REVIEW · Riesame indipendente del banco

**Incarico attivo `R01-REV2-REVIEW` per il direttore tecnico e scientifico.** Esamina la consegna R01-REV2, decidi se accettarla e pubblica il prossimo incarico in `ORCHESTRATORE.md` su `origin/main`. Lo sviluppo di REV2 è già concluso. Durante il riesame lascia invariati i sorgenti, gli archivi pubblicati e le impostazioni del motore.

## Materiale da esaminare

- [Mandato originale R01-REV2](https://github.com/mosca200/chess-engine/blob/645772955e8d81c59cba8141710cc69811117c6b/ORCHESTRATORE.md), conservato in Git dopo la consegna.
- [Differenze fra la base 7a8b6e9 e la consegna 9dd1c23](https://github.com/mosca200/chess-engine/compare/7a8b6e9a8ec29cc8fa2b461800e1abd5d4c87c16...9dd1c23330b28aea833fc83b9f55c052700845fe), con le [correzioni d9770aa](https://github.com/mosca200/chess-engine/commit/d9770aa4a353fa08ed7acd165bfb16a97e197e15).
- [Rapporto e comandi di riproduzione](ricerca/runs/20261229T142904084Z-R01-REV2/RAPPORTO.md), [manifesto](ricerca/runs/20261229T142904084Z-R01-REV2/confronto/manifesto.json), [stato](ricerca/STATO.md), [guida](ricerca/README.md) e [obiettivi scientifici](PROMPT_ALGORITMO.md).

## Verifiche indipendenti

Controlla la revisione effettiva di `origin/main` e preserva il lavoro locale. Usa una copia isolata della consegna `9dd1c23330b28aea833fc83b9f55c052700845fe`. Distingui sempre i risultati che hai riprodotto da quelli dichiarati nel rapporto. Esegui i test e le controprove su copie temporanee, controllando ogni codice di uscita. Non ripetere l’acquisizione minima o le campagne cronometrate.

1. Ricostruisci i casi A e B del mandato a colori invertiti. Verifica gli otto esiti, la prima semimossa di arresto, l’assenza di ulteriori `go` e il rifiuto di grezzi e PGN incoerenti. Controlla i diritti d’arrocco, la posizione iniziale, la distinzione tra triplice e quintupla e i quattro PGN storici.
2. Verifica che il piano v3 vincoli le opzioni di ciascun eseguibile prima della raccolta, anche nella fase `mate`. Prova rimozioni simmetriche e singole, duplicati e cambi di default, anche con sigilli ricalcolati. Valuta il limite dei piani v1 e v2 per binari sconosciuti.
3. Riproduci le diagnostiche errate di `go mate 1`, lo stallo inventato nella ripartenza a d2 e i contatori impossibili alla radice terminale, anche con zero visite. Controlla che continuino a passare le risposte valide e gli stop storici.
4. Verifica provenienza, hash e invariabilità del motore. Rileggi senza eseguibili i confronti REV2 e REV1 e le raccolte `parita` e `finale` di R01. Verifica la continuità con i comandi del rapporto. Cerca anche difetti non coperti dai test consegnati.

## Decisione e passaggio a Codex

Motiva l’esito del riesame con prove riproducibili, eventuali limiti e controlli rimasti aperti. Se trovi un difetto bloccante, prepara un incarico correttivo con esempio minimo, comportamento osservato, risultato atteso e test di accettazione.

Se accetti REV2, valuta per prima l’ottimizzazione dell’ordinamento delle mosse. Il risparmio preliminare di circa il 22% è un’ipotesi da verificare. Scegli e motiva un solo esperimento. Specifica riferimento congelato, modifica ammessa, campione, protocolli di equivalenza deterministica e misura dei tempi, criteri quantitativi di accettazione e ripristino. Tieni separati costo computazionale e forza di gioco. Lascia a Codex l’implementazione e l’esecuzione.

Riporta la decisione e il nuovo incarico operativo in `ORCHESTRATORE.md`. Pubblica solo quel file su `origin/main` senza forzare e verifica l’hash remoto. Restituisci all’utente il link e una sola frase da inoltrare a Codex con l’identificativo del nuovo incarico. Fermati dopo il passaggio di consegne.
