# P04-06 · Comandi e controlli

## Ricalcolo offline

Dalla radice del ramo `esperimenti/p04-06`, con Node.js 24.19 e chess.js del lockfile in `laboratorio/tattica`. Per l'installazione iniziale usare `npm.cmd --prefix laboratorio/tattica ci --ignore-scripts --no-audit --no-fund` oppure copiare il modulo verificato. Il ricalcolo usa soltanto dati archiviati, senza eseguibili dei motori o dell'arbitro.

```powershell
node --test ricerca/duello/congela.test.mjs ricerca/duello/flussi-uci.test.mjs ricerca/duello/statistiche.test.mjs ricerca/duello/tempi.test.mjs
node ricerca/duello/impronte.mjs verifica
node ricerca/duello/congela.mjs verifica
node ricerca/duello/riesame.mjs verifica
```

La verifica delle impronte copre i file di questa cartella escluso lo stesso manifesto. Il congelamento confronta anche gli strumenti, le sorgenti della build e gli originali del calendario P04-05. Il riesame convalida i singoli flussi prima di confrontare le terne e di ricostruire risultati, tempi e contatori. Le durate sono ricavate dai registri della sessione originale.

## Preparazione originale

Copia pulita a `6ff594c75a4065d70714c484d027697dd7d4524a`. Il primo genitore del merge è il mandato a otto istanze. Il secondo è la consegna P02-07. Il merge mantiene il mandato e i sorgenti di Scudo, senza cambiare alcun motore.

```powershell
git fetch origin
git switch --no-track -c esperimenti/p04-06 origin/main
git merge --no-ff --no-edit 2d134d3262be499ddd082eb3dfc47c2103963f42
git diff --exit-code origin/main -- ORCHESTRATORE.md
git diff --exit-code e506d6cdf8c1cea4100940147f62bb7d5e567753 HEAD -- ricerca/src ricerca/tests
```

Stabile è la copia della Release installata di 5fc9244. Scudo è compilato in una seconda copia pulita a e506d6c con `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1 -Strumenti $strumenti`. Il percorso della toolchain è omesso dal [log](compilazione.log). Vedi [provenienza della build](build-scudo.json). Stockfish 19 Windows x86-64 universal con rete incorporata e fastchess v1.8.3-alpha sono copie delle versioni di P04-05. Le quattro impronte SHA-256 sono nel [piano](piano.json).

## Sessione singola

1. Copie di lavoro in `ricerca/.tools`, ignorata da Git, con nomi `stabile.exe`, `scudo.exe`, `stockfish.exe` e `fastchess.exe`. Dopo i test, commit di metodo, piano e strumenti. Eseguire `node ricerca/duello/congela.mjs congela` una sola volta e registrare in Git tutti i calendari e il file di congelamento prima del via.
2. Una sola acquisizione con `node ricerca/duello/gioca.mjs acquisisci`. Gli argomenti esatti per ogni arbitro sono nel campo `instances[].args` del piano. In ciascuna delle otto nuove cartelle locali si copiano `andrea.exe` selezionato per versione, `stockfish.exe`, `fastchess.exe` e il libro, senza reti aggiuntive o configurazioni esterne. Si controllano gli hash locali prima del via, sui percorsi dei processi osservati e dopo la chiusura. Si attende la chiusura di tutte le istanze, senza riavvii o sostituzioni.
3. In ogni cartella dell'archivio rimangono i due PGN, i log compressi e `serie.json` con i digest prima e dopo la compressione. Il monitor PowerShell identifica per nome e percorso i processi previsti. Per i carichi esterni salva solo dati aggregati.
4. Su serie completa eseguire `node ricerca/duello/riesame.mjs salva`. Per un difetto grave conservare i dati raccolti, dichiarare il confronto invalido e fermarsi. Dopo il ricalcolo indipendente e il rapporto generare il manifesto con `node ricerca/duello/impronte.mjs salva`.

Ogni comando di acquisizione richiede una cartella nuova. Per il riesame usare esclusivamente le modalità di verifica del primo paragrafo.
