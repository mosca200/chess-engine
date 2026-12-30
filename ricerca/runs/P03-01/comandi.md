# P03-01 · Esecuzione e verifica

## Avvio o ripresa

Dalla radice del progetto con Node.js 24, in PowerShell.

```powershell
node ricerca/pilota/avvia.mjs
```

Dopo le 1.000 partite lo stesso comando legge il rapporto. Non apre alcun motore e non ricomincia l’allenamento. Nel clone pubblicato basta Node per questa lettura. Su una sessione incompleta usare la stessa copia al [commit di congelamento](https://github.com/mosca200/chess-engine/commit/7f0a59d4d07a82ab4b0f72fd729bbea778c87ed3) con le Release e le dipendenze verificate. Il programma avanza senza conferme tra le fasi. I progressi mostrano partite complete, flussi, partite al minuto dall’avvio corrente e ultimo salvataggio.

Per una pausa usare Ctrl+C una volta oppure creare il file vuoto `%TEMP%\Andrea-P03-01-v1\ARRESTA`. Il banco smette di distribuire ID, porta a termine quelli in corso e chiude i processi. Prima di riprendere togliere il file di pausa se presente. Dopo uno spegnimento si usa il medesimo comando. Non cancellare i salvataggi. Una named pipe locale impedisce due avvii. Le copie di lavoro dei log sono in otto cartelle locali per flusso. Ogni ID è legato al piano e al file dei pesi. In presenza di un incidente tecnico consultare la diagnostica locale `incidente.gz` prima di intervenire. Il programma rifiuta salvataggi alterati o parametri diversi.

## Come è stato preparato il pilota

Copia pulita dal [mandato](https://github.com/mosca200/chess-engine/commit/8f9ffc4656f35a6d5c407089ca6cca68fcf8ab1a), senza altri rami incorporati. Windows x64, Node 24.19.0, chess.js 1.4.0 dal lock del progetto, toolchain locale condivisa. La [guida](../../README.md) descrive il ripristino delle dipendenze. I seguenti comandi documentano i passaggi prima della preregistrazione. La variabile `$strumenti` indica la directory assoluta della toolchain già verificata. La copia sorella `stable` contiene un’estrazione pulita dei sorgenti e dei test della stabile.

```powershell
git archive --format=tar --output=../stable.tar 5fc9244 ricerca/src ricerca/CMakeLists.txt ricerca/compila.ps1 ricerca/toolchain.ps1 ricerca/verifica.ps1 ricerca/build-tools ricerca/tests
New-Item -ItemType Directory -Path ../stable
tar -xf ../stable.tar -C ../stable
node ../stable/ricerca/build-tools/compila.mjs $strumenti
node ricerca/build-tools/compila.mjs $strumenti
Copy-Item ../stable/ricerca/build/motore.exe ricerca/build/stabile.exe
Copy-Item ../stable/ricerca/build/provenienza.json ricerca/runs/P03-01/build-S.json
Copy-Item ricerca/build/provenienza.json ricerca/runs/P03-01/build-C.json
node ricerca/pilota/aperture.mjs genera
node ricerca/pilota/test-engine.mjs ../stable/ricerca/build/motore.exe ricerca/build/motore.exe
node ricerca/pilota/prove.mjs
```

L’uscita JSON delle prove del motore è in [test-engine.log](test-engine.log), gli altri esiti in [prove.log](prove.log). Il generatore rifiuta la sovrascrittura dei calendari. Prima della prima partita sono stati versionati [codice, piano, prove e calendario](https://github.com/mosca200/chess-engine/commit/e22deec7f97f349a35d3035d3a855d3a6123278e), poi è stato eseguito `node ricerca/pilota/piano.mjs` ed è stato versionato [piano.json](piano.json). Si normalizza a LF il solo mandato per l’impronta perché Git ne converte gli a capo su Windows. Per le misure si è eseguito il solo comando di avvio in una directory temporanea locale non sincronizzata.

## Ricalcolo offline

Con le dipendenze locali del progetto già presenti, senza binari né collegamenti esterni, dalla radice.

```powershell
node ricerca/pilota/aperture.mjs verifica
node ricerca/pilota/test-training.mjs
node --test ricerca/pilota/pilota.test.mjs ricerca/pilota/aperture.test.mjs ricerca/pilota/sfida.test.mjs
node ricerca/pilota/avvia.mjs verifica
```

La modalità di verifica rilegge [25 registri compressi](uci) con 40 ID consecutivi per file, identifica le radici dopo le eventuali sostituzioni e ricostruisce comandi, movimenti, finali, PGN e campioni. Ricalcola i pesi dai soli dati di addestramento e confronta i byte dei risultati, compreso il rapporto. Le misure di tempo, spazio e carico sono osservazioni della sessione originale. Ogni campione compresso conserva storie, motivi di esclusione, esempi selezionati, termini, punteggi e probabilità. I file dei pesi sono [S.pesi](S.pesi) e [C.pesi](C.pesi).

## Riscontro supplementare sui dati pubblicati

Con Node 24.19.0 usare `node ricerca/runs/P03-01/riscontro.mjs`. Questo controllo separato dal pilota ricompone le 1.000 copie compresse originali per confrontarne impronte e dimensioni con la sessione, somma le visite e verifica gli arresti anticipati. Ricalcola la perdita a partire dalle tre probabilità salvate per posizione e verifica l’istogramma dei 10.000 ricampionamenti con aritmetica intera BigInt. I risultati sono in [offline.log](offline.log). Le [impronte](SHA256SUMS) coprono l’intero archivio P03-01 tranne il manifesto stesso.
