# P02-08 · Procedura

Ramo `esperimenti/p02-08` dal [mandato](https://github.com/mosca200/chess-engine/blob/dd0ae4a4819b99644360700aa4da5cf3bfc4a04b/ORCHESTRATORE.md) su origin/main. [Commit del candidato e del banco](https://github.com/mosca200/chess-engine/commit/c0dea3d00285f7b4999b9bde23cf768794d80028). Clone temporaneo senza file privati. Il riferimento è una copia locale verificata del binario stabile di Andrea, SHA-256 nel [piano](piano.json). Nessuna modifica alle installazioni permanenti. Nel clone sono presenti solo le dipendenze Node locali di laboratorio/tattica e le copie di lavoro dei due binari in ricerca/.tools.

## Preparazione già eseguita

```powershell
git fetch origin
git show origin/main:ORCHESTRATORE.md
git switch --no-track -c esperimenti/p02-08 origin/main
git diff --exit-code 725989f HEAD -- ricerca/src
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1 -Strumenti '<strumenti>'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id P02-08-suite3 -Strumenti '<strumenti>'
node --test ricerca/matto/piano.test.mjs
node ricerca/matto/base.mjs congela
node ricerca/matto/base.mjs verifica
```

`<strumenti>` indica la directory locale della toolchain già installata. [Build](suite/build.json) C++20 Release, Clang 23.1.8, Ninja, [suite](suite/verifica.json) e [log](suite.log). I registri delle prime due esecuzioni sono in [suite-iniziale](suite-iniziale/verifica.json) e [suite-intermedia](suite-intermedia/verifica.json). Il [confronto dei test](regressione.log) documenta gli arresti prima dell’adeguamento degli attesi e l’estensione della nuova prova di minimax a d4. Nelle tre [compilazioni](compilazioni.log) il motore è identico byte per byte. L’unico breve finale giocato dalla suite UCI è il collaudo esistente del protocollo.

## Acquisizione prevista una sola volta

Dopo il commit del congelamento, `node ricerca/matto/misure.mjs acquisisci` parte soltanto con albero pulito e registri assenti. Il [calendario](calendario.json) include 4 riscaldamenti, 30 ricerche sulle [tre storie](casi.json) di P04-05 e 3.200 ricerche sul [campione](campione.json) di P02-02 identico all’[originale](../20261229T164709580Z-P02-02/campione.json). A ogni ricerca si inviano, nell’ordine, i comandi seguenti.

```text
ucinewgame
setoption name SearchMode value PVS
setoption name ProfileSearch value Off
setoption name TraceQuestions value false
setoption name ReuseDefense value false
position <posizione e storia>
isready
go <budget della riga>
isready
```

La prima barriera precede il go. La seconda segue bestmove. Tempi monotoni esterni misurati da [sessione.mjs](../../banco/sessione.mjs). Due processi persistenti, uno solo in ricerca alla volta. Un thread per motore, 120 MiB per la tabella delle trasposizioni. Le risposte attese non vengono inviate ai motori. I grezzi UCI sono scritti come membri gzip consecutivi, uno per riga. Nessuna eliminazione di misure. I [criteri](piano.json) sono fissati prima dell’acquisizione.

## Ricalcolo offline

Dalla radice del commit di consegna con Node.js 24.19.0 e chess.js 1.4.0 già installato in laboratorio/tattica secondo il lockfile. Non occorrono motori, compilatore o accesso alla rete.

```powershell
node --test ricerca/matto/piano.test.mjs
node ricerca/matto/base.mjs verifica
node ricerca/matto/rapporto.mjs verifica
```

Si ricalcolano campione, calendario, risposte ammesse, riepiloghi e classificazione delle scelte sui tre casi. I tempi sono letti dai grezzi. I comandi di verifica non effettuano nuove misure.
