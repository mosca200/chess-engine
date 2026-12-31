# AUTO-02 · Esecuzione e ripresa

## Consegna

Dalla radice del ramo con Node 24, se necessario ripristinare chess.js 1.4.0 dal lock del progetto. Il ricalcolo usa solo gli archivi per ricostruire i campioni, rileggere i dialoghi UCI, controllare le azioni e le rianalisi e ricalcolare la decisione. Se la prova finale è stata ammessa, verifica anche il modello esportato, le aperture, le partite, il costo e gli intervalli. Non rigioca le ricerche e non ripete l'ottimizzazione.

```powershell
npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund
node ricerca/auto02/avvia.mjs verifica
```

Il comando della campagna è `node ricerca/auto02/avvia.mjs`. Alla conclusione rilegge l'esito già disponibile. Per la sospensione usare una volta Ctrl+C oppure creare `sessione/ARRESTA` nella cartella locale e attendere la chiusura. Togliere il segnale di arresto prima della ripresa. Dopo una pausa ordinaria basta il comando iniziale, che conserva il tempo già consumato. Al limite dei 60 minuti non avviene alcun rilancio. Solo per un'ulteriore finestra autorizzata usare `node ricerca/auto02/avvia.mjs riprendi`, con i medesimi dati, modello e semi.

Il percorso locale è `%TEMP%\Andrea-AUTO-02-v1`, sostituibile con `ANDREA_AUTO02_HOME` prima dell'avvio. `sessione/progresso.json` contiene orari e tempo cumulato per fase. Stato e ricerche sono scritti atomicamente. Le risposte completate si rileggono per ID. Le partite ripartono dalla storia salvata. `pausa.gz` conserva anche i record parziali esportati. Nei lotti di sviluppo e verifica `uci/NNNN.gz` il primo ID è NNNN e la prima riga decompressa è lo SHA-256 del JSON che segue. Le posizioni e i turni sono in `campione.json.gz`, i giudizi in `confronti.json.gz`. In caso di errore esaminare la diagnosi locale prima di qualsiasi ripresa.

## Preparazione originaria

Copia pulita a `ae5817bd778af83cdb1a6cf4fa7b296382772160` e merge locale `git merge --no-ff --no-edit 3268783711f4e9a35ea1218a4a5397d66c24f3bd` solo su `esperimenti/auto-02`. Il commit dei sorgenti e dei criteri contiene l'implementazione per la riproduzione, il suo successore il piano firmato dalle impronte. Non sovrascrivere una campagna conclusa.

La Release originale C usata in AUTO-01 è stata conservata con il suo [registro di build](../AUTO-01/build-C.json). È riproducibile con [questi comandi](../AUTO-01/comandi.md) dal commit `e22deec7f97f349a35d3035d3a855d3a6123278e`. `$strumenti` indica la toolchain originale. `$releaseC` indica il suo eseguibile. Si riusa il Python isolato di AUTO-01, con le [dipendenze CUDA](../AUTO-01/requirements.txt). Eventuale percorso alternativo in `ANDREA_AUTO02_PYTHON`. Per le prove sintetiche CUDA impostare `ANDREA_AUTO02_PROVA_CUDA` al percorso del medesimo interprete.

```powershell
node ricerca/build-tools/compila.mjs $strumenti
Copy-Item -LiteralPath $releaseC -Destination ricerca/build/C.exe
Copy-Item -LiteralPath ricerca/build/provenienza.json -Destination ricerca/runs/AUTO-02/build.json
node --test --test-reporter=spec ricerca/auto02/*.test.mjs
node ricerca/auto02/piano.mjs prova
```

Solo al primo congelamento, dopo il commit del codice e dei documenti su copia pulita, `node ricerca/auto02/piano.mjs congela`. Registrare `piano.json` in Git prima del comando di campagna. Le prove sintetiche sono separate dai dati di misura.

## Ripristino

Per C avviare `ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi`. Anche `ricerca/build/motore.exe` con i soli pesi lascia il selettore spento. Usare `setoption name SearchMode value PVS` e `go nodes 262144`. Le opzioni aggiuntive `--priority 0` fino a `--priority 3` servono alle prove. Solo in presenza del modello usare `--selector ricerca/runs/AUTO-02/modello.txt` per il selettore o `--ignore` con lo stesso file per il consiglio ignorato. Non è richiesta alcuna modifica dei profili di gioco.
