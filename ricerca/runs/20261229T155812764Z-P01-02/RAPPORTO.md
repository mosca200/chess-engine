# P01-02 · Sequenza originale delle mosse legali

**29 dicembre 2026 · Nessuna differenza reale rilevata.** Due esecuzioni Release, inclusa una in clone pulito, superano tutti i controlli. Le due estrazioni separate dal riferimento producono lo stesso archivio byte per byte. Il motore conserva lo SHA-256 approvato. Nessuna campagna cronometrata.

[Mandato a656f9b](https://github.com/mosca200/chess-engine/blob/a656f9b2cb8900a1ea1ee7ef29612f5fa8c14dd3/ORCHESTRATORE.md) · [Test 95fdc01](https://github.com/mosca200/chess-engine/commit/95fdc01d9a95787a892204df69cfc7d2d936f05c) · [Prove 61c2c90](https://github.com/mosca200/chess-engine/commit/61c2c9049f9a14e6c1808c74d653673aa2b831ee) · [Impronte](SHA256SUMS) · [Controlli sui registri](sintesi.log)

## Cosa rileva il test

All'inizio `Board::legal()` restituisce `b1c3 b1a3 g1h3 g1f3` come prime quattro mosse. Invertendo la prima e la quarta si ottiene `g1f3 b1a3 g1h3 b1c3`. Ordinando alfabeticamente una copia di ciascuna lista, entrambe coincidono con l'output di `regole --legal`, che inizia con `a2a3 a2a4`. La [prova iniziale](riferimento.log) riproduce il limite del vecchio controllo. Un ordinamento stabile della ricerca può conservare lo scambio a parità di merito.

Il [nuovo confronto](../../tests/sequenza/confronto.mjs) accetta i dati integri e respinge le cinque modifiche applicate separatamente in memoria. Gli indici partono da 1. I [messaggi completi](../P01-02-suite/generatore.log) riportano la FEN iniziale, il prefisso UCI quando presente, la fase e il primo scarto. Le copie integre sono ricontrollate dopo le mutazioni.

| Difetto | Caso e primo scarto | Atteso | Osservato |
|---|---|---|---|
| Scambio | inizio, mossa 1 | `b1c3` | `g1f3` |
| Omissione | inizio, mossa 2 | `b1a3` | `g1h3` |
| Duplicazione | inizio, mossa 2 | `b1a3` | `b1c3` |
| Cattura en passant senza flag | ep-legale, mossa 8 | `e5d6*` | `e5d6` |
| Storia ripristinata male | triplice, chiave di storia dopo `undo b1c3` | `13848490390966368566` | `0` |

Nei [controlli aggiuntivi](controlli-negativi.log) il test standalone esce con codice 1 in assenza dell'archivio e su un gzip valido con una mossa alterata. Il produttore rifiuta con codice 1 sia lo stesso clone sia un altro clone sul commit del candidato. Sul prefisso di sette semimosse prima della triplice, respinte anche 56 alterazioni di stato (sette campi × prima e dopo `legal` × quattro fasi) e quattro scambi d'ordine. Originale accettato prima e dopo. Questi esiti negativi sono intenzionali.

## Campione e conteggi per esecuzione

| Origine | Casi | Bianco / Nero | Mosse | Catture | Risposte dopo make |
|---|---:|---:|---:|---:|---:|
| [Campione approvato](../P01-01-suite/generatore.jsonl) | 1.024 | 512 / 512 | 33.932 | 3.727 | 1.136.663 |
| Storie a seme fisso | 576 | 288 / 288 | 17.458 | 1.978 | 537.451 |
| Mirati | 22 | 16 / 6 | 246 | 9 | 4.126 |
| **Totale** | **1.622** | **816 / 806** | **51.636** | **5.714** | **1.678.240** |

- Il [campionatore](../../tests/sequenza/casi.mjs) legge solo la FEN dalle 1.024 righe approvate, nell'ordine del file. Il campo `moves` è già ordinato. Resta attivo il [controllo precedente](../../tests/generatore.mjs) con seme 23122026. Entrambi i nuovi `generatore.jsonl` coincidono con l'originale.
- Per le storie, chess.js 1.4.0 sceglie da `moves()` con il generatore congruenziale a 32 bit del campione, seme 51002, al massimo 48 semimosse per partita. Si deduplicano i primi quattro campi della FEN. I 576 prefissi richiedono 13.772 semimosse rigiocate dall'inizio con `Board::play`. Sono 576 chiavi distinte tra loro. Su tutte le 1.622 radici, chess.js verifica separatamente l'insieme, le catture e lo scacco. Il confronto ordina copie e cerca duplicati per UCI anche se i flag differiscono.
- L'[adattatore](../../tests/sequenza/osserva.hpp) osserva la lista originale due volte. Prova ogni mossa sullo stesso oggetto con `make`, registra stato e lista figlia, esegue `undo` e verifica il ritorno allo stato e alla lista precedenti. Sono 51.636 coppie nuove, distinte dai 3.072 ripristini preesistenti. Le 1.678.240 risposte sono i singoli elementi delle liste figlie, esclusi i ricontrolli della radice.
- Prima della generazione si usa una copia per ottenere la lista completa necessaria a `result`. Dopo la generazione si usa la lista completa effettiva. Si confrontano FEN, chiavi di posizione e storia a 64 bit rese come stringhe, ripetizioni, scacco, esito e possibilità effettiva di reclamo (`Ongoing && claimable()`). Come perft, il test può esplorare mosse geometricamente legali anche a partita già terminata per patta.

## Casi mirati e limiti

Inchiodatura di torre, evasione unica e doppio scacco, arrocco corto impedito dal transito attaccato, en passant in evasione e inchiodato, promozioni e sottopromozioni con e senza presa. Verificati anche stallo, cattura obbligata che lascia i soli re, passaggio da 99 a 100 e da 149 a 150 semimosse e precedenza del matto a 150. La triplice rigiocata e la stessa FEN ricaricata hanno uguali posizione e lista, ma diverse storia, ripetizioni e possibilità di reclamo. La quintupla termina automaticamente la partita.

La FEN conserva la casa di ogni doppia spinta. La chiave la considera solo in presenza di cattura en passant legale. Due delle 576 storie condividono la chiave con il campione approvato, pur differendo nella FEN. Sono `storia/4/2` con `d6` rispetto a `fen/904` e `storia/5/1` con `f3` rispetto a `fen/989`. In entrambi i casi manca la cattura legale. Le altre 574 chiavi sono aggiuntive.

Il riferimento congela il comportamento, inclusi eventuali limiti comuni. chess.js fornisce un controllo indipendente degli insiemi alle radici. L'ordine e le chiavi dipendono dal motore. Resta il [limite del materiale morto](../../README.md#posizione-e-arbitro) oltre il criterio a una semimossa. Il [muro di pedoni](../P01-02-suite/modulo_position.log) conserva `Ongoing` nelle condizioni documentate. La prova preesistente visita 1.152 configurazioni senza scacco. Nessuna modifica alle regole del motore.

## Provenienza e riproduzione

Windows x64 10.0.26300, Ryzen 7 5800X, Node 24.19.0 e chess.js 1.4.0 dal lockfile. CMake 4.5.2, Ninja 1.13.2, Clang e LLD 23.1.8, Release C++20 `-O3 -DNDEBUG`, runtime statico e `SOURCE_DATE_EPOCH=0`. I test usano controlli espliciti in C++ e asserzioni Node attive in Release. Il ramo parte dal mandato su `origin/main`. Rispetto a [d1fe94f](https://github.com/mosca200/chess-engine/commit/d1fe94f0be34f6fd6b0b7ff5612db625d643c5e0) il mandato modifica solo `ORCHESTRATORE.md`.

| Oggetto | SHA-256 |
|---|---|
| `motore.exe` nelle quattro build | `fe6acb956923868ed1b8f8cdda9bd40b9e1bd0d70acb4d81310ee8548a6da7a8` |
| `regole.exe` con adattatore | `9982100f49adc115c16fa4ac17c0bbb40af06ab0dd07076ab555a7276ed9b0c7` |
| Campione P01-01 | `a6b36553b82e530722190c50759530296d5ba57b292f1e1db97553b076262be6` |
| JSONL atteso, 24.277.989 byte | `d4f052e506f28701ce6111e4c147b9330362dc0c40a62ebf51d88d6b2f8dc9ee` |
| [Archivio gzip](../../tests/sequenza/attesi.jsonl.gz), 2.062.649 byte | `37cfa359dfdcb98a4dfd3a89efb6ef896b426e8f732c5ae2c22eb431126298b0` |

Ogni riga degli attesi contiene `test` (ID, FEN iniziale, prefisso UCI e FEN di arrivo), `parent` e `children` nell'ordine della lista. Ogni posizione contiene `state` e `moves`. Un asterisco dopo l'UCI indica una cattura. La [verifica ordinaria](../../tests/sequenza/verifica.mjs) controlla entrambe le impronte e non importa il produttore degli attesi.

### Suite ordinaria

Dalla radice del ramo con le [dipendenze installate](../../README.md#compilare-e-verificare). Usare ID nuovi. Le due prove registrate usano `P01-02-suite` e `P01-02-replica` in cloni distinti. Nei log `<strumenti>` indica la toolchain condivisa, `.` il clone corrente e `<temp>` la cartella temporanea. La copia pulita parte dal commit dei test senza build, con le sole dipendenze Node ripristinate.

```powershell
$tools = (Resolve-Path .\ricerca\.tools).Path
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1 -Strumenti $tools
if ($LASTEXITCODE) { throw 'Build fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id P01-02-locale -Strumenti $tools
if ($LASTEXITCODE) { throw 'Suite fallita' }
```

| Prova | Gruppi | Perft | Ripristini casuali | UCI go / bestmove | Codice |
|---|---:|---:|---:|---:|---:|
| [Suite](../P01-02-suite/verifica.json) · [log](suite.log) | 12/12 | 17/17 | 3.072 | 92 / 92 | 0 |
| [Clone pulito](../P01-02-replica/verifica.json) · [log](replica.log) | 12/12 | 17/17 | 3.072 | 92 / 92 | 0 |

I 3.072 ripristini casuali usano 32 sequenze e seme 20261223. Le [compilazioni](compila.log) hanno restituito zero. Coincidono i log di sequenza nelle due suite e tutti gli 11 binari tra le quattro build. Rispetto a P01-01 restano uguali tutti i 36 sorgenti del motore e 10 eseguibili. Cambia solo `regole.exe` con l'adattatore. Le misure UCI della suite servono al collaudo funzionale.

### Rigenerare solo dal commit fissato

Eseguire dal clone della consegna con cronologia Git, Node e toolchain locale già preparata. Usare una nuova directory esterna. Il [produttore](../../tests/sequenza/rigenera.mjs) verifica checkout, registro, hash e input di P01-01 salvo i due file dell'adattatore. Scrive una sola volta nella build del riferimento. Il comando finale confronta i file senza sostituire gli attesi della suite.

```powershell
$ErrorActionPreference = 'Stop'
$tools = (Resolve-Path .\ricerca\.tools).Path
$ref = Join-Path ([IO.Path]::GetTempPath()) ('P01-02-' + [guid]::NewGuid())
git clone --no-hardlinks --no-checkout . $ref
if ($LASTEXITCODE) { throw 'Clone fallito' }
git -C $ref switch --detach d1fe94f0be34f6fd6b0b7ff5612db625d643c5e0
if ($LASTEXITCODE) { throw 'Commit assente' }
New-Item -ItemType Directory -Path "$ref\ricerca\tests\sequenza" | Out-Null
Copy-Item -LiteralPath .\ricerca\tests\regole.cpp -Destination "$ref\ricerca\tests\regole.cpp"
Copy-Item -LiteralPath .\ricerca\tests\sequenza\osserva.hpp -Destination "$ref\ricerca\tests\sequenza\osserva.hpp"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$ref\ricerca\compila.ps1" -Strumenti $tools
if ($LASTEXITCODE) { throw 'Build riferimento fallita' }
node ricerca/tests/sequenza/rigenera.mjs $ref $tools
if ($LASTEXITCODE) { throw 'Estrazione fallita' }
$got = (Get-FileHash -LiteralPath "$ref\ricerca\build\attesi.jsonl.gz").Hash
$expected = (Get-FileHash -LiteralPath .\ricerca\tests\sequenza\attesi.jsonl.gz).Hash
if ($got -ne $expected) { throw 'Attesi diversi' }
```

[Prima estrazione](riferimento.log) · [Registro](riferimento.json) · [Seconda estrazione e confronto dei byte](riferimento-replica.log) · [Secondo registro](riferimento-replica.json). Le due estrazioni usano copie separate del commit fissato. I registri includono orari e impronte della configurazione generata localmente, che possono variare tra cartelle.

Le 56 impronte in [SHA256SUMS](SHA256SUMS) si riferiscono a percorsi dalla radice Git e includono sorgenti dei test, campione, attesi, suite, registri e log. Per ricontrollarle dalla radice su Windows si può usare PowerShell.

```powershell
Get-Content -LiteralPath 'ricerca/runs/20261229T155812764Z-P01-02/SHA256SUMS' | ForEach-Object {
    $digest, $file = $_ -split '  ', 2
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256 -ErrorAction Stop).Hash -ne $digest) {
        throw "Impronta diversa per $file"
    }
}
```
