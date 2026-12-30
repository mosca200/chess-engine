# AUTO-03 · Comandi e ripristino

## Ricalcolo della consegna

Dalla radice del ramo, con Node 24 e chess.js 1.4.0 dal lock del progetto. Il primo comando serve solo se manca la dipendenza.

```powershell
npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund
node ricerca/auto03/avvia.mjs verifica
```

Il controllo ricostruisce le storie, le etichette delle tre azioni, gli ingressi della rete, la validazione con saldi cronologici, le esclusioni, il calendario, i riscontri del costo, i PGN, i conti e le statistiche. Le misure UCI, i tempi e il calcolo su GPU sono registrazioni della campagna. Il ricalcolo non avvia motori né ottimizzazione.

## Campagna e ripresa

```powershell
node ricerca/auto03/avvia.mjs
```

Il comando verifica l'ambiente e le impronte del piano. In una campagna conclusa mostra l'esito. Durante la prima campagna effettua automaticamente il commit locale dei soli otto file del congelamento prima delle misure di costo e del torneo. Nessun push automatico.

La directory locale predefinita è `%TEMP%\Andrea-AUTO-03-v1`, sostituibile prima dell'avvio con `ANDREA_AUTO03_HOME`. Stato in `sessione/progresso.json`. Per sospendere creare `sessione/ARRESTA` oppure usare Ctrl+C una volta e attendere la chiusura. Rimuovere il segnale prima della ripresa e usare lo stesso comando, nella stessa copia, con lo stesso ambiente. Ogni avvio conta anche il tempo impiegato a rileggere le fasi precedenti. Al limite di 60 minuti serve un'esplicita decisione di proseguire. Per un'ulteriore finestra autorizzata usare `node ricerca/auto03/avvia.mjs riprendi`. I guasti tecnici richiedono l'esame della diagnosi locale.

I lotti `sviluppo/uci/NNNN.gz` hanno 128 ID al massimo e iniziano a NNNN. Come per `costo.gz` e gli eventuali `pausa.gz`, il primo rigo decompresso è lo SHA-256 del JSON che segue. Le posizioni sono in `sviluppo/campione.json.gz`, i giudizi in `sviluppo/confronti.json.gz`. Le risposte UCI del torneo sono JSON per riga in `partite/uci`. Le ricerche concluse sono rilette dai dati salvati e i crediti ricostruiti per turno. Nessuna sconfitta assegnata dall'orologio.

## Preparazione originaria

Copia pulita da `5063c20afdeb7f56a04bd11c8d4275d4845228e4`, ramo `esperimenti/auto-03`, poi `git merge --no-ff --no-edit bcc8631a834880e45354f5729c77656128ceef97`. Il mandato deve rimanere identico. Il commit del nuovo codice e quello successivo del piano precedono ogni misura. Operare fuori dalle installazioni di gioco.

`$strumenti` indica la toolchain originale. `$releaseC` indica la Release congelata ricompilata da `e22deec7f97f349a35d3035d3a855d3a6123278e` come documentato nei [comandi di AUTO-01](../AUTO-01/comandi.md). Si riusa il Python isolato di AUTO-01 con le [dipendenze CUDA](../AUTO-01/requirements.txt), percorso alternativo tramite `ANDREA_AUTO03_PYTHON`. Le variabili PROVA sono riservate ai test sintetici.

```powershell
node ricerca/build-tools/compila.mjs $strumenti
Copy-Item -LiteralPath $releaseC -Destination ricerca/build/C.exe
Copy-Item -LiteralPath ricerca/build/provenienza.json -Destination ricerca/runs/AUTO-03/build.json
$env:ANDREA_AUTO03_PROVA_CUDA = Join-Path $env:TEMP 'Andrea-AUTO-01-v1\cuda\Scripts\python.exe'
$env:ANDREA_AUTO03_PROVA_CPP = (Resolve-Path ricerca/build/motore.exe).Path
node --test --test-reporter=spec ricerca/auto03/*.test.mjs
node ricerca/auto03/piano.mjs prova
```

Al primo congelamento, dopo il commit dei sorgenti e dei documenti su copia pulita, `node ricerca/auto03/piano.mjs congela`. Registrare `piano.json` in Git prima del comando di campagna. Non sovrascrivere una campagna esistente.

## Uso e ripristino di C

La Release originale si avvia con `ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi`. Anche il binario sperimentale `ricerca/build/motore.exe` con i soli pesi lascia spente le politiche. Impostare PVS con `setoption name SearchMode value PVS`. Il banco invia la storia di mosse da startpos e `go nodes 262144`.

Il binario sperimentale con gli stessi pesi accetta in più `--allocate ricerca/runs/AUTO-03/modello.txt` per A, `--heuristic` per H oppure `--advise ricerca/runs/AUTO-03/modello.txt` per il consiglio ignorato. Queste modalità richiedono il comando supplementare `credito N` prima di ogni ricerca, dopo `ucinewgame`. N è il saldo prima di aggiungere la quota del nuovo turno. L'uso di queste modalità è riservato al banco che verifica la contabilità. Nessuna configurazione di Cute Chess viene modificata.
