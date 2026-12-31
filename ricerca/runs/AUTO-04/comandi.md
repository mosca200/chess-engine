# AUTO-04 · Comandi, verifica e ripresa

## Ricalcolo

Dalla radice del ramo con Node 24 e chess.js 1.4.0, installando la dipendenza dal lock solo se manca, eseguire

```powershell
npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund
node ricerca/auto04/avvia.mjs verifica
```

Il ricalcolo usa i dati registrati. Verifica le impronte, ricostruisce storico, calendari, PGN e mosse di ciascuna partita, ricontrolla le 12 ricerche simultanee per fase, genera le proposte e gli ingressi dell'ottimizzazione, controlla pesi, punteggi, genealogia, costo e verdetto. I tempi UCI, il confronto con le Release e l'esecuzione CUDA sono misure archiviate. Non richiede motori, GPU o Python.

## Campagna originale

Copia pulita dal [mandato](../../../ORCHESTRATORE.md) e merge come nel [piano](PIANO.md). Eseguibili originali di AUTO-03 in `ricerca/build/C.exe` e `ricerca/build/motore.exe`. Stessi sorgenti e [procedura di compilazione](../AUTO-03/comandi.md). Si riusa il Python isolato di AUTO-01 con le sue [dipendenze](../AUTO-01/requirements.txt). Nella prima preparazione, prima di registrare sorgenti e documenti in Git, i comandi seguenti generano solo calendario, indice storico e controlli. Non sovrascrivere una campagna esistente.

```powershell
node ricerca/auto04/aperture.mjs prepara
node ricerca/auto04/piano.mjs prova
$env:ANDREA_AUTO04_PROVA_CUDA = Join-Path $env:TEMP 'Andrea-AUTO-01-v1\cuda\Scripts\python.exe'
node --test --test-reporter=spec ricerca/auto04/*.test.mjs
```

Dopo il commit dei sorgenti e dei documenti, eseguire `node ricerca/auto04/piano.mjs congela` e registrare `piano.json` in Git. L'unico comando che conduce il ciclo è

```powershell
node ricerca/auto04/avvia.mjs
```

Avviarlo dalla stessa copia di lavoro. Si effettuano commit locali selettivi delle ipotesi prima di ciascuna rianalisi, delle reti prima di ciascuna validazione e della genealogia prima della prova finale. Nessun push automatico. Se esiste già il verdetto, il comando ne mostra il contenuto.

## Sospensione

La directory è `%TEMP%\Andrea-AUTO-04-v1\sessione`. Sono configurabili prima del primo avvio la radice `ANDREA_AUTO04_HOME` e il Python `ANDREA_AUTO04_PYTHON`. Per sospendere creare nella sessione il segnale `ARRESTA` oppure premere Ctrl+C una volta e attendere la chiusura. Rimuovere il segnale prima di usare di nuovo il medesimo comando. Non cancellare i salvataggi locali. Non riavviare alla cieca dopo un guasto tecnico.

Il cronometro monotono parte dal totale precedente. Salva atomicamente su `progresso.json` ogni cinque secondi quando il ciclo eventi è disponibile, ai cambi di fase e agli avanzamenti. La chiusura esporta `tempi.json`. Un arresto brutale può perdere la frazione di tempo dall'ultimo salvataggio. La ripresa ordinata conserva le risposte UCI, ogni figlio concluso, le misure di costo, i semi e lo stato di Adam. Le verifiche di ripresa rientrano nel tempo cumulato. In prossimità dei 60 minuti si riservano 20 secondi per la chiusura e si evita di entrare in diagnosi o selezione negli ultimi 40 e in addestramento negli ultimi 30. Al limite si pubblica il parziale senza verdetto. Solo dopo un'ulteriore autorizzazione esplicita, il comando `node ricerca/auto04/avvia.mjs riprendi` apre una finestra supplementare senza azzerare il tempo.

## Archivi e ripristino

In `studio1`, `verifica1`, `studio2`, `verifica2` e `finale` i registri di partita sono in `uci/*.jsonl.gz`, una riga per ID, con `eventi.jsonl.gz` e `partite.pgn.gz`. In `gen1` e `gen2` la chiave partita/semimossa collega campione, ipotesi, radici e confronti. In `dialoghi.gz`, `costo.gz` e negli eventuali `pausa.gz` la prima riga decompressa è lo SHA-256 del JSON che segue. Le reti sono nelle cartelle delle otto varianti. `genealogia.json` associa ogni nome selezionato al file effettivo senza duplicarne i pesi.

Per tornare a C avviare `ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi`, inviare `setoption name SearchMode value PVS` e usare `go nodes 262144`. I discendenti usano la seconda Release con gli stessi pesi e in più `--net ricerca/runs/AUTO-04/NOME/rete.bin`. Nessuna modifica alle installazioni di gioco.
