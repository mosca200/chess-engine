# R01-REV1 · Protocollo UCI e banco

29 dicembre 2026 · [Mandato 03446f6](https://github.com/mosca200/chess-engine/blob/03446f640cefe77992c1149dc31e642f1f2dbfe5/ORCHESTRATORE.md) · [Codice e prove b9582db](https://github.com/mosca200/chess-engine/commit/b9582db9359201d34bf8e9f68f0969095eeaa80e) · [Piano](../../banco/piani/r01-rev1.json) · [Manifesto](confronto/manifesto.json) · [Risultati](confronto/derivati/risultati.md)

**Le quattro correzioni sono verificate.** La revisione riguarda il parser di `go` e i controlli del banco. Non cambiano ricerca, pesi, opzioni, memoria o modalità predefinita. Il piano R01 e i risultati storici restano intatti. Nessun esperimento di forza o addestramento.

## Evidenze prima e dopo

I [test iniziali](prima.log) sono stati eseguiti prima della rispettiva modifica. L’uscita 1 è il fallimento atteso della regressione. Le risposte alterate erano copie in memoria. Nel [secondo passaggio](dopo.log) ogni comando esce con 0.

| Rilievo | Prima | Dopo |
|---|---|---|
| [Orologio mancante](../../banco/test/orologi-uci.mjs) | Il [modulo C++](../../tests/modules/protocol.cpp) non ottiene il rifiuto. Il processo risponde con una mossa solo dopo lo stop esterno programmato a 250 ms in tutti e cinque i casi. | Cinque diagnostiche, ognuna seguita da un solo `bestmove 0000`, senza iterazioni o contatori. Nessuno stop. Risposta fra 0,082 e 0,219 ms. Dopo la barriera `isready` e `readyok`, cinque ripartenze legali a d2, senza reinviare posizione o opzioni. |
| [Radice terminale](../../banco/test/terminali.mjs) | Il banco respinge matto, stallo e 75 mosse a 4.096 visite e accetta otto alterazioni, incluso lo stallo aggiunto alla risposta reale da una visita presentata come d2. | Con ciascun binario sono accettate 21 risposte valide e respinte tutte le 12 coppie alterate. La chiave da FEN effettiva distingue una presa en passant lecita da quella impedita da un’inchiodatura. Triplice e 100 semimosse restano reclamabili. Quintupla e 150 semimosse sono automatiche. |
| [Annunci](../../banco/test/annunci.mjs) | Due copie di `greetings.identity.new` del finale R01 falliscono con `Identificazione e opzioni storiche`. | I due annunci moderni sono ammessi in acquisizione e rilettura. Sono ammessi anche il catalogo storico e l’aggiunta di ProfileSearch. Le prove negative coprono duplicazioni, rimozioni, cambi dei valori iniziali e alterazioni comuni. |
| [Attese per motore](../../banco/resoconto.mjs) | Il secondo record di `finale/grezzi/mate.jsonl.gz` interpretato come `old` provoca `Comportamento storico inatteso`. | Il piano v2 accetta le coppie previste `timeout/timeout`, `timeout/refused` e `refused/refused` e respinge un esito opposto, diagnostica errata, stop mancante o recupero errato. In v1 il vecchio controllo rimane attivo, incluso il rifiuto intenzionale del secondo record come `old`. |

Sul processo UCI ho impostato PVS e ProfileSearch Summary. Ho confrontato la risposta di recupero con la ricerca a d2 prima dell’errore, escludendo picco di memoria, tempi e dati strumentali del profilo, e verificato una riga di profilo per livello. Con il Bianco le richieste problematiche sono `go btime 1200`, `go winc 30`, `go movestogo 30`. Dopo e2e4 sono `go wtime 1200` e `go binc 30`. I dieci controlli validi coprono entrambi i colori con 1.200 e 0 ms residui, limiti alternativi, `go` semplice e `infinite` con stop. Il parser verifica anche i limiti espliciti uguali ai valori predefiniti.

## Provenienza e confronto

Windows x64, Node 24.19.0, chess.js 1.4.0, LLVM-MinGW UCRT con Clang e LLD 23.1.8, CMake 4.5.2, Ninja 1.13.2, C++20 Release `-O3 -DNDEBUG`, runtime statico e `SOURCE_DATE_EPOCH=0`. I percorsi locali nei log di compilazione sono abbreviati alla radice del clone.

| Oggetto | SHA-256 |
|---|---|
| [Build 469a167](build-469a167.json) | `1fd30200a9b1d71ef3f56d49c4611f16bbd02fc319a5f51bfc7f8f90372fc1ee` |
| Eseguibile R01 conservato, `ricerca/.tools/rev1/r01.exe` | `d75122f0a0da2a394628cf382b557b07f8ae89b99f645a0f0df36b7c972bc30d` |
| [Build R01-REV1](../R01-REV1-suite/build.json) | `6611519f45a472e65ec58a2af3c57792e7f59dbdf7170d9ec37165fe73f76f33` |
| Eseguibile corretto, `ricerca/build/motore.exe` | `583fd8a377d4491811530c959c944e2f9d0c175ea8fc99f68b6b360c903a71d3` |
| [Suite](../R01-REV1-suite/verifica.json) | `fab449230298a5e78793d94615daed9f1da5db4abcef01d66aa848af4e1918d9` |
| [Manifesto congelato](confronto/manifesto.json) | `2463693e3580e792de31394af5f6b1342ae24db4e8a16cc55de2cc32e042beed` |

La ricompilazione di 469a167 precede la modifica del parser. I 55 input, 13 file della toolchain, dieci eseguibili e configurazione coincidono con [R01-finale](../R01-finale/build.json). Fra i due registri Release cambiano solo due input del motore e dei test, `src/uci/parser.cpp` e `tests/modules/protocol.cpp`, e due prodotti, `motore.exe` e `modulo_protocol.exe`. Gli eseguibili non fanno parte del commit.

[Build e suite](release.log) completate con 11 gruppi in 6,245 s. Il generatore concorda su 33.932 mosse di 1.024 FEN. La suite UCI standard ha contato 92 risposte a 92 comandi go, 13 arresti, nessuna risposta doppia o illegale e il [PGN](../R01-REV1-suite/partita.pgn) verificato. Le regressioni sul processo reale sono aggiuntive. Gli [altri controlli del banco](banco.log) includono trasporto, profilo, statistiche, dati grezzi, provenienza, confronto di 17 coppie e rifiuto di 28 alterazioni.

### Piano minimo

[Congelamento, acquisizione, rapporto e verifica](esecuzione.log) sono conclusi sul commit b9582db, senza modifiche locali ai sorgenti. I due file sono distinti per percorso, identità e contenuto. I [dati grezzi](confronto/grezzi) comprendono una coppia ordinaria da FEN, 16 confronti in `edges` e due prove di `go mate 1`. I numeri di visite qui sotto si riferiscono a ciascun eseguibile.

| Radice | Nodi 0 | Nodi 1 | Nodi 4.096 | Profondità 2 | Risposta |
|---|---|---|---|---|---|
| Iniziale | 0 | 1 | 4.096, d4 | 81, d2 | b1c3 |
| Matto | 0 | 1 | 1 | 1 | 0000, checkmate |
| Stallo | 0 | 1 | 1 | 1 | 0000, stalemate |
| 75 mosse | 0 | 1 | 1 | 1 | g6e4, riserva legale |

Nessuna divergenza deterministica. La radice iniziale a d2 dà gli stessi livelli e contatori da FEN e da `startpos`. I dodici casi terminali completano zero livelli. R01 e variante rifiutano `go mate 1` rispettivamente in 0,146 e 0,182 ms, senza stop, e ripartono a d2 con b1c3.

[Verifiche storiche](storico.log) e [rilettura in un clone senza eseguibili](senza-eseguibili.log) superate. Per ogni raccolta R01 si ricostruiscono i prodotti byte per byte e coincidono le risposte deterministiche di 2.240 confronti, 28 tracce e 290 confini fra le due raccolte. I 5.120 tempi e 640 profili del finale sono quelli pubblicati. Il verificatore storico ha inoltre controllato 369 file e ricalcolato i 25 prodotti delle cinque campagne precedenti.

## Riprodurre

I comandi seguenti partono dalla radice di un clone pulito con la cronologia della consegna. Per creare nuovi dati usare soltanto un clone di prova. Le verifiche sui dati pubblicati non richiedono gli eseguibili.

```powershell
$ErrorActionPreference = 'Stop'
function Invoke-R01Node {
    & node.exe @args
    if ($LASTEXITCODE) { throw "Errore Node $args" }
}
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Dipendenze' }
Invoke-R01Node ricerca/banco/prova.mjs verifica 20261229T140529307Z-R01-REV1/confronto
Invoke-R01Node ricerca/banco/prova.mjs verifica 20261224T104958708Z-R01/parita
Invoke-R01Node ricerca/banco/prova.mjs verifica 20261224T104958708Z-R01/finale
Invoke-R01Node ricerca/banco/test/continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
Invoke-R01Node --test --test-reporter=spec ricerca/banco/test/annunci.mjs
```

Per ricostruire il riferimento ho eseguito `git switch --detach 469a167` nel clone temporaneo, ripristinato le dipendenze con la cache sotto `ricerca/.tools/npm-cache` e lanciato `compila.ps1`. Ho copiato eseguibile e registro sotto `ricerca/.tools/rev1` prima di tornare a main. Fra 469a167 e l’assegnazione 03446f6 cambia solo il mandato. Per ripetere da una nuova cartella, con la funzione precedente, si possono usare i comandi seguenti.

```powershell
$copy = Join-Path $env:TEMP ('r01-rev1-' + [guid]::NewGuid().ToString('N'))
git clone --no-hardlinks . $copy
if ($LASTEXITCODE) { throw 'Clone' }
Set-Location -LiteralPath $copy
git switch --detach 469a167
if ($LASTEXITCODE) { throw 'Riferimento' }
New-Item -ItemType Directory -Path .\ricerca\.tools\rev1 | Out-Null
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund --cache .\ricerca\.tools\npm-cache
if ($LASTEXITCODE) { throw 'Dipendenze' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Build R01' }
$old = 'ricerca/.tools/rev1/r01.exe'
Copy-Item -LiteralPath ricerca/build/motore.exe -Destination $old
Copy-Item -LiteralPath ricerca/build/provenienza.json -Destination ricerca/.tools/rev1/base.json
if ((Get-FileHash $old).Hash -ne 'd75122f0a0da2a394628cf382b557b07f8ae89b99f645a0f0df36b7c972bc30d') { throw 'R01 diverso' }
git switch --detach b9582db9359201d34bf8e9f68f0969095eeaa80e
if ($LASTEXITCODE) { throw 'Sorgenti corretti' }
```

Per ripetere anche gli insuccessi iniziali, prima della nuova build collegare il test C++ alle due librerie R01 ancora in `ricerca/build`, come nella prima riga di [prima.log](prima.log). Eseguire i tre test Node dello stesso log con i file di produzione del banco presi da 469a167 in una copia separata e i nuovi test nella sua cartella `ricerca/banco/test`. Il riferimento per gli orologi è sempre `r01.exe`. Ogni insuccesso iniziale registrato ha codice 1.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Build R01-REV1' }
$new = 'ricerca/build/motore.exe'
if ((Get-FileHash $new).Hash -ne '583fd8a377d4491811530c959c944e2f9d0c175ea8fc99f68b6b360c903a71d3') { throw 'Motore diverso' }
$suite = 'R01-REV1-suite'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id $suite
if ($LASTEXITCODE) { throw 'Suite' }
Invoke-R01Node ricerca/banco/test/orologi-uci.mjs $new
Invoke-R01Node ricerca/banco/test/terminali.mjs $old
Invoke-R01Node ricerca/banco/test/terminali.mjs $new
Invoke-R01Node --test --test-reporter=spec ricerca/banco/test/annunci.mjs
$id = '20261229T140529307Z-R01-REV1/confronto'
Invoke-R01Node ricerca/banco/prova.mjs congela $id ricerca/banco/piani/r01-rev1.json verifica $suite $old
foreach ($phase in 'esegui','rapporto','verifica') {
    Invoke-R01Node ricerca/banco/prova.mjs $phase $id
}
```

Il commit dei sorgenti precede la pubblicazione delle prove e ha quindi gli ID liberi. Il confronto congelato originale fissa ambiente, calendario, suite e file. I tempi e le nuove impronte dei registri con marca temporale possono cambiare. Per la verifica senza binari ho clonato b9582db, copiato soltanto la dipendenza Node e le due nuove cartelle in `ricerca/runs`, verificato l’assenza di eseguibili e ripetuto i quattro comandi di rilettura. Il clone della consegna contiene già queste cartelle.

**Esito per il revisore.** Nessun controllo richiesto resta aperto. Il criterio storico delle posizioni morte riconosce il materiale insufficiente e il caso forzato a una semimossa. Restano i limiti documentati sui blocchi più complessi. L’incarico termina con la consegna per il riesame.
