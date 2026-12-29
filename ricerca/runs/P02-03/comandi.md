# P02-03 · Comandi

## Ricalcolo su copia pulita

Dalla radice del ramo `esperimenti/p02-03` con Node 24.19 e chess.js 1.4.0 dal lockfile in `laboratorio/tattica`. Per una copia priva del modulo si può usare `npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund` o copiare la dipendenza verificata. Il ricalcolo usa solo i file del repository e tale modulo, senza lanciare eseguibili scacchistici.

```powershell
node --test ricerca/limiti/analisi.test.mjs ricerca/limiti/prove.test.mjs
node ricerca/limiti/impronte.mjs verifica
node ricerca/limiti/base.mjs verifica
node ricerca/limiti/riesame.mjs verifica
```

Il banco rilegge le posizioni con le loro storie, confronta le tracce UCI, ricostruisce l’ordine delle mosse e le finestre effettive ed esclude il valore dell’eventuale chiamata interrotta. Verifica le richieste al giudice prima di ricalcolare i risultati. Il manifesto include i dati della cartella escluso se stesso. Il congelamento identifica anche gli strumenti e i sorgenti della build.

## Preparazione originale

Copia pulita da `origin/main` al mandato 7691ea3. Unica differenza dalla base di rilascio 5fc9244 prima dell’intervento, il mandato. Copia della Release installata in `ricerca/.tools/stabile.exe` e SHA-256 confrontato con il mandato. Cartella locale ignorata da Git.

```powershell
git fetch origin
git switch --no-track -c esperimenti/p02-03 origin/main
git diff --exit-code 5fc9244 HEAD -- ricerca/src ricerca/tests
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1 -Strumenti $strumenti
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id P02-03-suite -Strumenti $strumenti
```

Il percorso locale della toolchain è omesso dai log. La [provenienza della build](suite/build.json) conserva versioni e impronte. L'eseguibile ottenuto è copiato in `ricerca/.tools/osservato.exe`. Il registro della suite è archiviato in `suite`. La suite preesistente include i test di protocollo dei comandi temporizzati e un controllo PGN di cinque semimosse. Rimangono verifiche di regressione separate dalla misura, che usa soltanto nodi fissi e non organizza partite.

## Misura unica

1. Copia integrale del campione, test e commit di sorgenti, piano e metodi. Esecuzione di `node ricerca/limiti/base.mjs congela` e secondo commit con calendario e impronte.
2. Una sola esecuzione di `node ricerca/limiti/banco.mjs acquisisci` dopo i due commit. Per la stabile nessun argomento. Per l’osservato `--p02-03` abilita la riga diagnostica aggiuntiva. Ogni ricerca è racchiusa tra due barriere UCI. Il [piano](piano.json) registra opzioni e limiti. I file gzip conservano i comandi e tutte le risposte comprese fra `go` e `bestmove`, con tempo esterno in nanosecondi. Le identità UCI sono nei rispettivi file JSON.
3. Il flusso PVS si chiude prima della verifica delle 400 coppie. Solo dopo tale verifica la Release stabile valuta i figli diversi, A e poi B con due ricerche AlphaBeta separate. Nessuna ricerca libera o ulteriore valutazione su mosse uguali.
4. `node ricerca/limiti/riesame.mjs salva` produce i risultati dai dati grezzi. Dopo il ricalcolo su altra copia e il rapporto, `node ricerca/limiti/impronte.mjs salva` registra le impronte finali.

## Traccia sperimentale

Una riga `info string p0203` in JSON, assente per impostazione iniziale. I campi sono profondità entrata, motivo di arresto, alternativa e chiamate alla radice dell’ultimo livello. Ogni chiamata riporta nell’ordine mossa, fase, alfa, beta, visite cumulative precedenti, costo in visite e valore in centipedoni o scala di matto. Un valore nullo indica chiamata interrotta. La voce `full` identifica la prima mossa a finestra piena, `probe` la prova stretta e `research` la nuova ricerca. I valori sono sempre dal lato della radice. Le prove decisive sono anche in [cambi.json](cambi.json).
