# AUTO-05 · Esecuzione e riscontro

## Verifica offline

Dalla radice del ramo con Node 24 e chess.js 1.4.0, installando la dipendenza dal lock soltanto se manca, eseguire

```powershell
npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund
node ricerca/auto05/avvia.mjs verifica
```

Per una campagna conclusa il comando controlla il manifesto, rigenera storico e calendari, rigioca i dialoghi UCI e verifica PGN, turni riusati e simultaneità. Ricostruisce le due memorie, i giudizi, le scelte, le previsioni con e senza riscontri e gli ingressi dell'ottimizzazione. Rilegge le reti intere, verifica le correzioni registrate e ripete selezione, decisioni, costo e verdetto. I tempi e le uscite originali CUDA e C++ restano misure archiviate. Il riscontro non richiede GPU, Python o motori.

## Preparazione originale

Copia pulita e merge indicati nel [piano](PIANO.md). Eseguibili originali di AUTO-04 in `ricerca/build/C.exe` e `ricerca/build/motore.exe` con [procedura di compilazione](../AUTO-03/comandi.md). Si usano Python isolato di AUTO-01 e le stesse [dipendenze](../AUTO-01/requirements.txt). La preparazione e il collaudo si eseguono solo in una nuova copia priva dei risultati, prima del commit di codice e documenti.

```powershell
node ricerca/auto05/aperture.mjs prepara
node ricerca/auto05/piano.mjs prova
$env:ANDREA_AUTO05_PROVA_CUDA = Join-Path $env:TEMP 'Andrea-AUTO-01-v1\cuda\Scripts\python.exe'
node --test --test-reporter=spec ricerca/auto05/*.test.mjs
```

Dopo il commit dei sorgenti e dei documenti, eseguire `node ricerca/auto05/piano.mjs congela` e registrare `piano.json` in Git. Il solo comando che conduce la campagna è

```powershell
node ricerca/auto05/avvia.mjs
```

Il programma fa i commit locali previsti dal piano. Non pubblica in rete. Quando esiste già il verdetto lo mostra senza aprire un nuovo esperimento.

## Sospensione e ripresa

La sessione locale è in `%TEMP%\Andrea-AUTO-05-v1\sessione`. Si possono configurare prima di iniziare la radice `ANDREA_AUTO05_HOME` e l'interprete `ANDREA_AUTO05_PYTHON`. Per sospendere creare nella sessione il segnale `ARRESTA` o premere Ctrl+C una volta e attendere la chiusura. Rimuovere il segnale prima della ripresa con lo stesso comando, nella stessa copia e con i salvataggi intatti. Esaminare eventuali incidenti tecnici prima di riprendere.

Il [cronometro monotono](../../auto05/tempo.mjs) salva con sostituzione atomica in `progresso.json` ai cambi di fase, agli avanzamenti e ogni cinque secondi quando il ciclo eventi è disponibile. Alla chiusura esporta `tempi.json`. La ripresa parte dal tempo cumulato, includendo i controlli di ricostruzione. Un arresto brutale può perdere la frazione di tempo dall'ultimo salvataggio. Si riservano 20 secondi prima del limite per la chiusura e si evita di entrare in addestramento o analisi delle partite negli ultimi 40 secondi. Solo dopo un'ulteriore autorizzazione esplicita, il comando `node ricerca/auto05/avvia.mjs riprendi` permette una nuova finestra oltre il limite, senza azzerare il tempo.

Il banco salva ogni turno con un'impronta e rilegge l'intera storia al riavvio. Le rianalisi salvano ogni figlio concluso. Il checkpoint locale Adam conserva parametri, stato dell'ottimizzatore, configurazione e progresso ogni 40 passi. L'addestramento usa l'intero campione in ordine fisso senza estrazioni dopo l'inizializzazione. I registri già conclusi devono rimanere identici durante la ricostruzione, inclusi i semi, i pesi e la memoria.

## Come leggere i registri

- `studioN`, `controlloN`, `sfidaN` ed eventuale `finale` conservano calendario, PGN compressi, eventi, statistiche di simultaneità e lotti da 32 ID al massimo in `uci`.
- `cicloN/memoria.json` indicizza per percorso gli studi e i confronti cumulativi. Il percorso `DR` identifica un lotto di rianalisi condiviso. Il campo `richieste` determina le righe utilizzabili. I turni sono identificati da fase, ID di partita e semimossa. Se i pesi coincidono, la fonte D è comune per studio e controllo.
- `cicloN/D` e `cicloN/R` riportano le scelte, le ipotesi e le selezioni. `decisioni.json` conserva la linea accettata e il riscontro di ogni proposta. In `dialoghi.gz`, `costo.gz` e negli eventuali `pausa.gz` la prima riga decompressa è lo SHA-256 del JSON che segue.
- Le cartelle da `D11` a `R64` contengono file di pesi, registri CUDA e prova UCI. La genealogia indica i nomi effettivi. Per ripristinare C avviare `ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi`, inviare `setoption name SearchMode value PVS` e usare `go nodes 262144`. Nessun file di rete per C.
