# AUTO-01 · Comando unico e ripresa

La campagna usa Windows x64, Node 24, Python 3.12 e la RTX 3090. I dettagli delle versioni sono in [gpu.json](gpu.json), [requirements.txt](requirements.txt) e nei registri [C](build-C.json) e [rete](build-rete.json). Le dipendenze per il gioco sono le stesse del pilota.

## Verifica della consegna

Da radice con Node e chess.js 1.4.0 del progetto. Per ripristinare la dipendenza se manca, usare `npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund`. La verifica offline non avvia motori, Python o GPU.

```powershell
node --test --test-reporter=spec ricerca/auto01/*.test.mjs
node ricerca/auto01/avvia.mjs verifica
```

Il controllo ricostruisce i calendari, i 55.160 esempi ordinari, i registri delle partite, la simultaneità, le scelte, l'ordine delle rivali, i bersagli di entrambi gli aggiornamenti, le misure e il verdetto. Controlla le correzioni dei file binari rispetto ai digest registrati da PyTorch. I log delle ricerche, l'ottimizzazione e i tempi sono evidenze dell'esecuzione originaria. Non si rigiocano partite per verificarle.

## Avvio o ripresa della campagna

```powershell
node ricerca/auto01/avvia.mjs
```

Dalla radice della copia congelata. La directory locale predefinita è `%TEMP%\Andrea-AUTO-01-v1`, sostituibile prima del primo avvio con `ANDREA_AUTO_HOME`. Contiene `cuda` e `sessione`, entrambe fuori da Git. Il blocco esclusivo è una named pipe locale. Per sospendere creare il file vuoto `sessione\ARRESTA` o usare una volta Ctrl+C. Attendere la chiusura ordinata dei processi. Alla ripresa togliere il file se presente e usare lo stesso comando, nella stessa copia. Le operazioni sincrone quali un blocco di addestramento o la rilettura di un archivio devono prima terminare. Il progresso si legge in `sessione\progresso.json`. I guasti sono registrati in locale. Una diagnosi di partita o di costo impedisce di rilanciare automaticamente la misura guasta. Non si assegnano vittorie a tavolino. A campagna conclusa il comando mostra il verdetto registrato.

## Preparazione originaria prima del primo avvio

In copia pulita, dopo `git fetch origin`, con toolchain originale in `$strumenti` e chess.js dal lock. Il ramo usato per la campagna ha origine da `5bf1feceb490f67b6223cca3aea1800330b22917`. L'ambiente è isolato dalle installazioni globali. Distribuzione [PyTorch CUDA 12.8 per Windows](https://pytorch.org/get-started/previous-versions/).

```powershell
git switch --no-track -c esperimenti/auto-01 origin/main
git merge --no-ff --no-edit 0fec750ee2be28ed50725ffb6d12dfdeac78ea0b
git diff --exit-code origin/main -- ORCHESTRATORE.md
$homeAuto = Join-Path $env:TEMP 'Andrea-AUTO-01-v1'
$pythonAuto = Join-Path $homeAuto 'cuda\Scripts\python.exe'
py -3.12 -m venv (Join-Path $homeAuto 'cuda')
& $pythonAuto -m pip install --only-binary=:all: torch==2.11.0 --index-url https://download.pytorch.org/whl/cu128
& $pythonAuto -m pip install --only-binary=:all: numpy==2.2.6
& $pythonAuto -m pip freeze
& $pythonAuto -I ricerca/auto01/rete.py prova
New-Item -ItemType Directory -Path ../C
git archive --format=tar --output=../C.tar e22deec7f97f349a35d3035d3a855d3a6123278e ricerca/src ricerca/CMakeLists.txt ricerca/compila.ps1 ricerca/toolchain.ps1 ricerca/verifica.ps1 ricerca/build-tools ricerca/tests
tar -xf ../C.tar -C ../C
node ../C/ricerca/build-tools/compila.mjs $strumenti
node ricerca/build-tools/compila.mjs $strumenti
Copy-Item ../C/ricerca/build/motore.exe ricerca/build/C.exe
Copy-Item ../C/ricerca/build/provenienza.json ricerca/runs/AUTO-01/build-C.json
Copy-Item ricerca/build/provenienza.json ricerca/runs/AUTO-01/build-rete.json
node ricerca/auto01/aperture.mjs genera
node ricerca/auto01/aperture.mjs verifica
node ricerca/auto01/piano.mjs prova
node --test --test-reporter=spec ricerca/auto01/*.test.mjs
```

I risultati di `pip freeze` e del test CUDA sono salvati come testo e JSON UTF-8 senza BOM. Dopo il commit dei sorgenti e dei documenti, `node ricerca/auto01/piano.mjs congela` registra le impronte nel piano. Il piano ha un proprio commit antecedente al comando di misura. La prova CUDA e i test sintetici usano dati separati da quelli della campagna. Le istruzioni di preparazione documentano l'esecuzione originaria, senza sovrascrivere gli archivi consegnati.

Per disattivare la rete e riavviare G0 usare `ricerca\build\motore.exe --weights ricerca/runs/P03-01/C.pesi`. La Release C esatta ricompilata è `ricerca\build\C.exe` con i medesimi argomenti. L'avvio senza opzioni ripristina i pesi base. Nessuna modifica alle installazioni di gioco personali.