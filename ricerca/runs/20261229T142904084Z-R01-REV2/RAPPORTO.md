# R01-REV2 · Arbitro e verifiche del banco

29 dicembre 2026 · [Base 7a8b6e9](https://github.com/mosca200/chess-engine/commit/7a8b6e9a8ec29cc8fa2b461800e1abd5d4c87c16) · [Intervento d9770aa](https://github.com/mosca200/chess-engine/commit/d9770aa4a353fa08ed7acd165bfb16a97e197e15) · [Piano v3](../../banco/piani/r01-rev2.json) · [Manifesto](confronto/manifesto.json) · [Risultati](confronto/derivati/risultati.md)

**Tutti e quattro i rilievi sono riprodotti e corretti.** Con la presa inchiodata l’arbitro reclama alla sedicesima semimossa. La rilettura rifiuta il risultato incompleto e la continuazione tardiva. Non sono cambiati i sorgenti C++, le opzioni, i pesi, le politiche di ricerca o gli archivi pubblicati.

All’avvio `git status -sb`, `git fetch origin` e `git show origin/main:ORCHESTRATORE.md` hanno confermato la base REV1. Il mandato REV2 era nella copia locale di `ORCHESTRATORE.md`, unica modifica preesistente. È rimasto fuori dai commit e compare nel manifesto come modifica locale. Il suo SHA-256 è `79c5ff764157364287fed22661b4ebf6c7a57e4cf0d3c4547f20151c06acde9d`.

## Triplice ripetizione

[Prima](prima.log) · [Dopo](dopo.log) · [Test](../../banco/test/partite.mjs) · [Arbitro](../../banco/partite.mjs) · [Chiave condivisa](../../banco/ripetizioni.mjs)

Con chess.js 1.4.0 il conteggio interno delle ripetizioni separava due posizioni anche quando la presa en passant era illegale. Il banco usa ora i primi quattro campi della FEN normale di chess.js, che conserva la casa en passant solo se c’è una presa legale. Il conteggio parte dalla posizione iniziale e avanza solo con le semimosse giocate, comprese quelle di apertura. Consultazioni, simulazioni e annullamenti non aggiungono occorrenze. L’arbitro verifica prima matto, stallo e materiale morto, poi triplice e 50 mosse. Il limite di semimosse si applica per ultimo.

Le sessioni simulate restituiscono una mossa legale e una visita a ogni `go`. A apre con `e2e4 e7e5 f2f4 e5f4 e4e5 d8e7 g1f3 d7d5`. La mossa `e5d6` esporrebbe il re alla donna. In B la donna è in f6 e la presa è legale. Dopo le otto semimosse il ciclo è `b1c3 b8c6 c3b1 c6b8`. Le attese sono fissate nel test prima del rigioco. I numeri di semimossa includono l’apertura. Ogni patta nella tabella è per triplice ripetizione.

| Caso | Limite | Bianco / Nero | Base, anche in rilettura | Atteso e ottenuto in REV2 | `go` in REV2 |
|---|---:|---|---|---|---:|
| A | 16 | old / new | Incompleta a 16 | Patta a 16 | 8 |
| A | 16 | new / old | Incompleta a 16 | Patta a 16 | 8 |
| A | 20 | old / new | Patta a 17 | Patta a 16 | 8 |
| A | 20 | new / old | Patta a 17 | Patta a 16 | 8 |
| B | 16 | old / new | Incompleta a 16 | Incompleta a 16 | 8 |
| B | 16 | new / old | Incompleta a 16 | Incompleta a 16 | 8 |
| B | 20 | old / new | Patta a 17 | Patta a 17 | 9 |
| B | 20 | new / old | Patta a 17 | Patta a 17 | 9 |

In A contano 8, 12 e 16. In B contano 9, 13 e 17. La posizione iniziale si ripete a 0, 4 e 8. Muovere e riportare le torri fa perdere i diritti d’arrocco, con reclamo a 12. L’analisi UCI continua fino alla quinta occorrenza, a 24 in A e a 25 in B.

Su 13 test ne passavano 7, ora passano tutti. Vengono respinti gli errori di arresto, continuazione, risultato e causa in apertura, nei grezzi e nel PGN. Il controllo dei tag comprende un `Result` discordante dal marcatore finale e due `Termination` contraddittori. I [quattro PGN di R01](../20261224T104958708Z-R01/finale/derivati/partite.pgn) rigenerati e rigiocati coincidono byte per byte con l’archivio. Tutti e quattro terminano 1-0 per matto, rispettivamente dopo 125, 125, 99 e 99 semimosse.

## Annunci UCI

Sull’[indice REV1](../20261229T140529307Z-R01-REV1/confronto/grezzi/indice.json) la rimozione di `ProfileSearch` da `old` o da entrambi i ruoli, in `edges` oppure in tutte le sessioni registrate, superava il controllo e lasciava identici i prodotti. Le quattro prove ora falliscono per l’annuncio del ruolo alterato. I test agiscono dopo il controllo dei sigilli.

Il [piano v3](../../banco/piani/r01-rev2.json) fissa `catalogs.old` e `catalogs.new` prima dell’acquisizione. Il [catalogo](../../banco/cataloghi.mjs) identifica l’intera sequenza di righe attese. Mancanze, valori ambigui e chiavi JSON duplicate sono errori. Le sessioni dedicate a `mate` usano ora lo stesso controllo delle altre. L’[indice](confronto/grezzi/indice.json) conserva tutti e sei gli annunci reali.

| Cataloghi old / new | Copie alterate respinte sia dal controllo di acquisizione sia in rilettura |
|---|---:|
| Storico / storico | 108 |
| Storico / moderno | 120 |
| Moderno / moderno | 144 |

I [14 test su annunci e attese](../../banco/test/annunci.mjs) passano. Le 372 mutazioni coprono opzioni duplicate, rimosse e valori iniziali alterati per ciascun ruolo o entrambi, in una fase o in tutte. Dopo l’acquisizione, il [test degli indici](../../banco/test/indici.mjs) ha anche riscritto e risigillato 12 copie temporanee senza `ProfileSearch`. Tutte sono state respinte con la [fase e il ruolo previsti](senza-eseguibili.log).

**Limite degli archivi v1 e v2.** I quattro binari pubblicati sono identificati mediante SHA-256. Per un binario sconosciuto il primo annuncio registrato vincola gli altri. Una rimozione uniforme che imiti un catalogo storico compatibile può quindi sfuggire su quel binario. Gli indici precedenti non contengono l’annuncio delle sessioni `mate`. I nuovi congelamenti richiedono v3.

## Diagnostica e contatori

Il [test negativo](../../banco/test/negativi.mjs) usa copie in memoria dei grezzi REV1. Sulla base passavano indebitamente 78 alterazioni su 148. Ora il banco le respinge tutte.

| Gruppo | Accettate per errore sulla base | Respinte in REV2 |
|---|---:|---:|
| Diagnostica e ripartenza di `go mate 1` | 12 | 12/12 |
| Nove contatori di lavoro su 12 prove terminali | 66 | 108/108 |
| Visite, TT e riserva legale | 0 | 28/28 |

- Il [verificatore](../../banco/orologi.mjs) esige `info string errore parametro go non supportato mate` seguito da un solo `bestmove 0000` per il rifiuto. Il primo record di REV1 ora fallisce sia con `errore materiale insufficiente` sia con uno stallo anteposto alla ripartenza. Restano validi tre stop storici e tre rifiuti con recupero ordinario AlphaBeta da `startpos` a d2.
- Il [confronto](../../banco/confronto.mjs) rifiuta `questions 900` sul matto a 4.096 visite anche con risposte alterate identiche. Le prove cambiano singolarmente `qnodes`, `tthits`, `probes`, `researches`, `evaluations`, `decisions`, `open`, `questions` e `interrupted` su matto, stallo e 75 mosse, con 0, 1, 4.096 visite e a d2. Passano le 12 risposte valide e altre 12 con variazioni di tempo e picco di memoria.
- Nei [controlli di processo](banco.log) ciascun eseguibile supera 21 casi validi e respinge 12 alterazioni. REV1 conserva cinque rifiuti di orologi incompleti con recupero e dieci controlli validi. Superati anche trasporto, grezzi, statistiche, profilo e manifesto.

## Provenienza e acquisizione unica

Windows x64 10.0.26300, AMD Ryzen 7 5800X, Node 24.19.0 e chess.js 1.4.0. Build C++20 Release `-O3 -DNDEBUG` con Clang e LLD 23.1.8, CMake 4.5.2, Ninja 1.13.2, `SOURCE_DATE_EPOCH=0`. Un thread di ricerca e TT da 120 MiB.

| Oggetto | SHA-256 |
|---|---|
| R01, `ricerca/.tools/rev1/r01.exe` | `d75122f0a0da2a394628cf382b557b07f8ae89b99f645a0f0df36b7c972bc30d` |
| REV1, `ricerca/build/motore.exe` | `583fd8a377d4491811530c959c944e2f9d0c175ea8fc99f68b6b360c903a71d3` |
| [Registro di build](../R01-REV2-suite/build.json) | `a69cb26cf21413b59e517f3f358ac5e9ec9ed5227fe2df7ff7771341635dc88a` |
| [Suite](../R01-REV2-suite/verifica.json) | `0e9313b61e71b7db930d73478e173f9850ac0c02ebb81b6aa3b123e4252fa7eb` |
| [Piano](../../banco/piani/r01-rev2.json) | `12c4e6aff5ea2902b6be177df17d85c366def980deff66342288f9996125b4e4` |
| [Manifesto](confronto/manifesto.json) | `263c12ff1bafb0ff535af1c53d439bb79d56bc8281603bd0e2dfb4a6a4e3421a` |

I due eseguibili presenti all’avvio coincidevano con il [manifesto REV1](../20261229T140529307Z-R01-REV1/confronto/manifesto.json). Mancavano strumenti, registro e altri prodotti di build. Dopo aver conservato una copia di REV1 ho eseguito `compila.ps1` e la [suite completa](suite.log). Coincidono con [REV1](../R01-REV1-suite/build.json) i 55 input, i 13 file della toolchain, la configurazione e i dieci eseguibili. Il nuovo registro differisce per le marche temporali e i file generati da CMake. Superati 11 gruppi in 5,857 s, 92 risposte a 92 `go` e 13 arresti.

[Un’unica acquisizione](esecuzione.log) con binari distinti per file e contenuto. A d2 PVS sceglie `b1c3` con 81 visite di cui 59 in quiescenza. Nei 16 confronti di confine coincidono decisioni, livelli e contatori. Le 12 prove sulle tre radici terminali si concludono a livello zero con una visita, zero quando il budget è nullo. Matto e stallo restituiscono `0000`, il caso delle 75 mosse conserva `g6e4`. Entrambi i binari rifiutano `go mate 1` senza stop e ripartono a d2 con `b1c3`.

[Rilettura senza eseguibili](senza-eseguibili.log) riuscita su una copia con banco, strumenti di provenienza, dipendenze Node, `build.json`, `verifica.json` e la cartella `confronto`. [Ricostruiti byte per byte](storico.log) anche il confronto REV1 e le raccolte `parita` e `finale` di R01. Confermata la continuità su 2.240 confronti, 28 tracce e 290 confini per raccolta. I 5.120 tempi e 640 profili derivano dai grezzi già pubblicati. Nessuna nuova campagna cronometrata, prova di forza o sessione di addestramento.

## Riproduzione

Dalla radice del clone, con le [dipendenze ripristinate](../../README.md#compilare-e-verificare). I log registrano il codice di uscita di ogni comando. I percorsi locali degli errori sono abbreviati.

```powershell
function Invoke-Rev2Node {
    & node.exe @args
    if ($LASTEXITCODE) { throw "Errore Node $args" }
}
$id = '20261229T142904084Z-R01-REV2/confronto'
Invoke-Rev2Node --test --test-reporter=spec ricerca/banco/test/partite.mjs
Invoke-Rev2Node --test --test-reporter=spec ricerca/banco/test/annunci.mjs
Invoke-Rev2Node ricerca/banco/test/negativi.mjs
Invoke-Rev2Node ricerca/banco/prova.mjs verifica $id
Invoke-Rev2Node ricerca/banco/test/indici.mjs $id
Invoke-Rev2Node ricerca/banco/prova.mjs verifica 20261229T140529307Z-R01-REV1/confronto
Invoke-Rev2Node ricerca/banco/prova.mjs verifica 20261224T104958708Z-R01/parita
Invoke-Rev2Node ricerca/banco/prova.mjs verifica 20261224T104958708Z-R01/finale
Invoke-Rev2Node ricerca/banco/test/continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
```

Per riprodurre [gli insuccessi iniziali](prima.log) estrarre `git archive 7a8b6e9` in una cartella temporanea. Ripristinare le dipendenze e copiarvi soltanto i tre test `partite.mjs`, `annunci.mjs` e `negativi.mjs` da d9770aa in `ricerca/banco/test`. Eseguire i tre comandi del log con il filtro `--test-name-pattern=REV1` per gli annunci. Ognuno deve uscire con 1. I controlli positivi restano eseguibili senza binari.

Per una nuova raccolta usare un clone separato. Per ottenere R01 da zero seguire il [ripristino di 469a167](../20261229T140529307Z-R01-REV1/RAPPORTO.md#riprodurre) fino alla copia di `r01.exe`. Passare quindi a d9770aa, dove gli ID seguenti sono ancora liberi. Con la funzione PowerShell sopra, eseguire in serie i comandi seguenti.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Build' }
$ref = Get-Content -Raw -Encoding UTF8 ricerca/runs/20261229T140529307Z-R01-REV1/confronto/manifesto.json | ConvertFrom-Json
foreach ($role in 'old','new') {
    $bin = $ref.executables.$role
    if ((Get-FileHash -LiteralPath $bin.path).Hash -ne $bin.sha256) { throw "Binario diverso $role" }
}
$suite = 'R01-REV2-suite'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id $suite
if ($LASTEXITCODE) { throw 'Suite' }
Invoke-Rev2Node ricerca/banco/prova.mjs congela $id ricerca/banco/piani/r01-rev2.json verifica $suite $ref.executables.old.path $ref.executables.new.path
foreach ($phase in 'esegui','rapporto','verifica') {
    Invoke-Rev2Node ricerca/banco/prova.mjs $phase $id
}
```

Il [test degli indici](../../banco/test/indici.mjs) accompagna i risultati nella consegna successiva a d9770aa. Il registro di build e il manifesto di una nuova esecuzione dipendono anche da ambiente e orari. Non sono stati pubblicati eseguibili. La consegna si ferma qui per il riesame.
