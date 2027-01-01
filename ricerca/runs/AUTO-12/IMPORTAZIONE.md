# AUTO-12 · Importazione dei finalisti

L’[importatore](../../auto12/importa.mjs) legge un’esportazione completa [AUTO-11 v1](../AUTO-11/INTERFACCIA.md). Dalla radice del progetto, con Node 24.19 e le dipendenze del banco installate, si può ispezionare il risultato in JSON senza aprire partite.

```powershell
node ricerca/auto12/importa.mjs ricerca/runs/AUTO-11/finalisti.json
node ricerca/auto12/importa.mjs ricerca/runs/AUTO-11/finalisti.json --offline
node --test ricerca/auto12/importa.test.mjs
```

Per un altro ciclo di sviluppo v1 sostituire solo il percorso di `finalisti.json`. Portare con il file l’intera cartella del ciclo, comprese le tre generazioni. L’importazione usa la copia di A inclusa nel ciclo e ammette altri semi e modelli iniziali. Le attese specifiche della prova su AUTO-11 sono parametri della campagna. Il comando di ispezione non impone un vincitore o una genealogia.

## Verifiche

1. Il programma controlla schema, versione, stato, ambito, piano e semi, completamento di G1, G2 e G3 e assenza di anomalie dichiarate. I nomi interni sono relativi alla cartella fisica del manifesto. Sono rifiutati i percorsi assoluti, i passaggi alla cartella superiore e i collegamenti che escono dalla cartella.
2. Confronta motore, base e pesi di C con le impronte del banco di AUTO-10. In modalità ordinaria verifica anche i due eseguibili locali. `--offline` omette la lettura degli eseguibili e mantiene gli altri controlli, inclusi quelli sui pesi e sulle impronte nei registri.
3. Controlla gli ingressi sui 5.330 vettori di studio di AUTO-03. Rigenera A in formato canonico, poi figli e scarti a partire dai semi del piano e dai vincitori ricalcolati. Confronta SHA-256 dei file, firme delle azioni nelle quattro fasce e dati delle mutazioni.
4. Ricostruisce i calendari. Per ogni partita verifica la corrispondenza tra identificativo, registro UCI, impronta di chiusura e PGN archiviato. Ricalcola punteggi, spareggi e classifiche dai risultati registrati, quindi ricostruisce l’esportazione e la confronta con il documento ricevuto. Per la riproduzione integrale delle mosse storiche è disponibile il [ricalcolo di AUTO-11](../AUTO-11/INTERFACCIA.md#ricalcolo-senza-motori).

## Integrazione

La funzione sincrona `importa(file, {offline, attese})` restituisce tre campi.

- `rapporto` contiene le impronte, le tre selezioni e i due finalisti. Per ciascuno, `vincitori` segue le tre graduatorie mentre `genealogia` risale dai genitori effettivi fino ad A e li presenta in ordine di discendenza. In R, ad esempio, l’uscente può cambiare a ogni selezione e il genitore resta A.
- `percorsi` contiene i percorsi assoluti locali dei modelli A, E e R. Il rapporto serializzabile omette i percorsi locali.
- `g3` contiene i registri dei soli finalisti per il collaudo appaiato. `rapporto.finalisti[ramo].fonte` identifica il concorrente nei registri. A parità di SHA-256 del modello, `coincidenti` è vero, le fonti coincidono e si restituisce la serie una sola volta.

Quando il chiamante fornisce `attese`, l’importatore richiede anche lo SHA-256 del manifesto e le due liste di identificativi in `genealogie.E` e `genealogie.R`. Un controllo fallito interrompe l’importazione.

I [test](../../auto12/importa.test.mjs) producono due archivi temporanei con mutazioni su 256 ingressi sintetici ed esiti simulati. Verificano sia due discendenze distinte sia un unico vincitore comune e provano alterazioni a documenti, percorsi, modelli, classifiche e registri. Solo i test impostano `collaudo: true`, incompatibile con le attese ufficiali.
