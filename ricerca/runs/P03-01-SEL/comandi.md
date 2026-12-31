# P03-01-SEL · Preparazione, avvio e verifica

## Avvio o ripresa

Dalla radice del ramo `esperimenti/p03-01-sel` con Node 24.19.0 e chess.js 1.4.0 del progetto.

```powershell
node ricerca/sel/avvia.mjs
```

La raccolta avviene sulla copia del commit di congelamento con gli eseguibili verificati. Dopo la consegna lo stesso comando mostra il rapporto. Una named pipe locale impedisce il doppio avvio. Il salvataggio dedicato è in `%TEMP%\Andrea-P03-01-SEL-v1`, fuori dalle directory sincronizzate. Usare Ctrl+C una volta o creare il file vuoto `ARRESTA` nella cartella della sessione per sospendere nuove prenotazioni. Attendere la chiusura di quelle già assegnate, togliere il file se presente e usare lo stesso comando per riprendere. Un incidente tecnico richiede riesame e non permette una seconda serie. La diagnostica con eventuali percorsi resta locale.

## Comandi di preparazione eseguiti prima della misura

In una nuova copia pulita, con i riferimenti aggiornati da GitHub. I comandi documentano i passaggi dell’unica prova. I file già pubblicati non devono essere rigenerati per la verifica offline.

```powershell
git switch -c esperimenti/p03-01-sel origin/main
git merge --no-ff --no-edit 591137377cafbe327f837578e6be278737a27a27
git diff --exit-code origin/main -- ORCHESTRATORE.md
```

Toolchain originale del pilota in `$strumenti` e dipendenza chess.js locale verificata dal manifesto. Compilazioni separate in cartelle sorelle della copia di lavoro, usando soltanto i file dei commit indicati.

```powershell
$versioni = @{ S = '5fc9244b7bf9d40b176607ae7f0535885868d572'
              C = 'e22deec7f97f349a35d3035d3a855d3a6123278e' }
New-Item -ItemType Directory -Force ricerca/build
foreach ($v in 'S','C') {
  New-Item -ItemType Directory -Path "../$v"
  git archive --format=tar "--output=../$v.tar" $versioni[$v] ricerca/src ricerca/CMakeLists.txt ricerca/compila.ps1 ricerca/toolchain.ps1 ricerca/verifica.ps1 ricerca/build-tools ricerca/tests
  tar -xf "../$v.tar" -C "../$v"
  node "../$v/ricerca/build-tools/compila.mjs" $strumenti
  if ($LASTEXITCODE) { throw 'Compilazione fallita' }
  Copy-Item "../$v/ricerca/build/motore.exe" "ricerca/build/$v.exe"
  Copy-Item "../$v/ricerca/build/provenienza.json" "ricerca/runs/P03-01-SEL/build-$v.json"
}
node ricerca/sel/aperture.mjs genera
node ricerca/sel/costo.mjs genera
node --test --test-reporter=spec ricerca/selezione/sprt.test.mjs ricerca/sel/aperture.test.mjs ricerca/sel/coda.test.mjs ricerca/sel/costo.test.mjs ricerca/sel/soglia.test.mjs ricerca/pilota/pilota.test.mjs
node ricerca/sel/costo.mjs verifica
```

Dopo aver versionato gli strumenti, le prove e i dati iniziali, `node ricerca/sel/piano.mjs` produce il manifesto a sua volta congelato in Git. Le impronte riguardano i byte dei file. Solo il mandato è normalizzato a LF per la conversione automatica di Git. Nessun ricalcolo del vecchio piano contro il nuovo mandato.

## Riproduzione senza motori

```powershell
node ricerca/sel/avvia.mjs verifica
```

Verifica la separazione storica, il campione, i tempi registrati e la soglia del costo. Se ci sono partite, ricostruisce cronologia, ID, colori, nodi, turni, PGN e primo attraversamento, comprese le coppie già assegnate. Il ricalcolo non avvia processi di gioco. Per la sola decisione dai PGN, quando presenti, il comando è

```powershell
node ricerca/sel/avvia.mjs pgn
```

Quest’ultimo legge il calendario e le partite, ricostruisce i punteggi per coppia e procede fino alla prima soglia o al tetto. Solo a calcolo concluso confronta i risultati con il resoconto della serie.
