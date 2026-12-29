# P01-03 · Costo dei controlli di legalità

**29 dicembre 2026 · Ammissibile al riesame per l'integrazione.** A parità di mosse, decisioni e lavoro di ricerca, il tempo totale scende del **35,57% con PVS** e del **35,51% con SogliaConferma** rispetto a `4af6f52`. Entrambi i metodi superano le soglie. La decisione finale e l'integrazione in `main` restano all'orchestratore.

[Risultati del banco](confronto/derivati/risultati.md) · [Dati numerici](confronto/derivati/risultati.json) · [Tempi per FEN](confronto/derivati/tempi.csv) · [Grezzi](confronto/grezzi) · [Suite](../P01-03-suite)

## Decisione

| Metodo | Totale old → new (ns) | Δ del tempo | IC 95% percentile | Δ ≤ −3% e limite superiore < 0% |
|---|---:|---:|---:|---|
| PVS | 21.164.748.400 → 13.637.451.100 | −35,5653% | da −35,9898% a −35,1358% | Sì |
| SogliaConferma | 22.147.031.500 → 14.282.115.600 | −35,5123% | da −35,9068% a −35,1230% | Sì |

Il [ricalcolo indipendente dal CSV](statistiche.log) conferma `Δ = 100 × (Σ ns_new − Σ ns_old) / Σ ns_old` e gli intervalli. Le due condizioni del mandato sono applicate prima di arrotondare, oltre al controllo automatico del banco con margine zero. Per ogni ID si sommano i quattro giri mantenendo la coppia old/new. Sui 320 ID in ordine ASCII, 10.000 campioni con reinserimento, seme 123456789, estrazioni comuni ai due metodi. Per ogni campione si ricalcola il rapporto delle somme. Gli estremi corrispondono ai ranghi 250 e 9.750.

## Acquisizione ed equivalenza

Un'unica acquisizione dalle 16:27:42 alle 16:30:07 UTC. Nessun tentativo interrotto, giro scartato o ritocco dopo la misura. Il [registro dei comandi](banco.log) e l'[indice](confronto/grezzi/indice.json) riportano fasi e impronte. Sigilli del [manifesto](confronto/manifesto.sha256), dei [grezzi](confronto/grezzi/indice.sha256) e dei [derivati](confronto/derivati/SHA256SUMS).

- 320 FEN, 160 per gruppo, sette configurazioni a `go depth 4`. Su 2.240 coppie, 8.960 livelli, 34.354.085 nodi e 30.859.618 qnodes per binario. Zero differenze su risposte, decisioni e contatori. Esclusi solo `time`, `peakbytes` e `ns`.
- Nelle 28 tracce coincidono 1.400 candidate, 1.734 domande e 34.105 record di difesa. Superati i 290 confronti di confine. Entrambi i binari rifiutano `go mate 1` e ripartono a profondità 2 con `b1c3`.
- Stessa macchina, un thread per motore, TT da 120 MiB e una ricerca attiva alla volta. Solo PVS e SogliaConferma, `ReuseDefense` e `TraceQuestions` disattivati, `ProfileSearch Off` predefinito. Dopo otto riscaldamenti esclusi, 320 FEN × 2 metodi × 2 binari × 4 giri bilanciati, seme 51003. Tutte le 5.120 risposte coincidono con le rispettive risposte deterministiche.

### Tempi da go a bestmove

Ogni riga riassume 1.280 misure in millisecondi. Mediana dei due valori centrali e p95 al rango superiore.

| Metodo | Binario | Totale | Mediana | p95 |
|---|---|---:|---:|---:|
| PVS | old | 21.164,7484 | 12,51510 | 45,4593 |
| PVS | new | 13.637,4511 | 8,09600 | 28,8142 |
| SogliaConferma | old | 22.147,0315 | 12,79345 | 44,9113 |
| SogliaConferma | new | 14.282,1156 | 8,29430 | 28,5824 |

Differenze new meno old in ms. I segni contano i casi più rapidi, uguali e più lenti, nell'ordine.

| Metodo | Giro 1 | Giro 2 | Giro 3 | Giro 4 | FEN − / = / + | Repliche − / = / + |
|---|---:|---:|---:|---:|---:|---:|
| PVS | −1.884,9081 | −1.889,3559 | −1.869,4826 | −1.883,5507 | 320 / 0 / 0 | 1.280 / 0 / 0 |
| SogliaConferma | −1.958,6295 | −1.964,1276 | −1.966,5982 | −1.975,5606 | 320 / 0 / 0 | 1.280 / 0 / 0 |

| Lavoro per binario | Nodi per giro | Qnodes per giro | Nodi su 4 giri | Qnodes su 4 giri |
|---|---:|---:|---:|---:|
| PVS | 4.448.713 | 3.975.114 | 17.794.852 | 15.900.456 |
| SogliaConferma | 4.680.059 | 4.160.379 | 18.720.236 | 16.641.516 |

Il picco residente è di 130.719.744 byte (124,664 MiB) per old e 130.686.976 byte (124,633 MiB) per new. Ogni processo serve entrambi i metodi e più ricerche. Il picco misura l'intero processo.

**Limiti.** Il tempo include l'intera ricerca e lo scambio UCI. La prova non separa il costo della scansione dei raggi dal risparmio delle chiamate a `safe`. Gli intervalli descrivono la variabilità per FEN su questo campione di sviluppo a profondità 4. Una sola acquisizione lascia aperta la variabilità tra sessioni e macchine. Nessuna inferenza sulla forza di gioco.

## Perché il percorso breve è sicuro

[Modifica C++](https://github.com/mosca200/chess-engine/commit/631f6c3a94a5801ad7ec41943afb86cbcd32ae59) · [Generatore](../../src/position/legal.cpp)

La sola modifica di produzione è dentro `Board::legal()`. All'ingresso si calcola una volta lo scacco. Se il re è al sicuro, per ciascuna delle otto direzioni si cerca il primo ostacolo dal re. Se è amico, si cerca il successivo nella stessa direzione. Si marca la casa del primo pezzo se il secondo è un avversario capace di attaccare lungo quel raggio. Una donna vale in tutte le direzioni, una torre in quelle ortogonali e un alfiere in quelle diagonali.

1. **Occupazione delle case.** Per una mossa ordinaria di un pezzo diverso dal re, la casa del re resta fissa. Si libera soltanto la partenza. All'arrivo resta il pezzo mosso, anche in caso di presa o promozione. Un avversario catturato scompare e nessun pezzo avversario si sposta.
2. **Attacchi senza ostacoli intermedi.** Pedoni, cavalli e re avversari attaccano in base alle loro case e a quella del re. Liberare la partenza non può creare uno di questi attacchi.
3. **Attacchi lungo una linea.** Se dopo la mossa un nuovo raggio raggiungesse il re, la partenza sarebbe stata l'unico ostacolo fra il re e l'attaccante. Infatti ogni altro ostacolo preesistente rimarrebbe sul raggio, anche se sostituito dal pezzo mosso. La partenza era quindi il primo ostacolo amico e l'attaccante compatibile era il secondo. La scansione li avrebbe trovati. Per una partenza non marcata questo è impossibile.
4. **Casi da verificare.** Il contrassegno richiede `safe` per ogni destinazione. Un pezzo inchiodato può ancora restare sulla linea o catturare l'attaccante. In scacco tutte le evasioni passano da `safe`, come le mosse ordinarie del re. L'arrocco usa lo scacco iniziale già noto e conserva i controlli di diritti, case libere, transito e destinazione. L'en passant usa sempre `safe`, perché libera anche la casa del pedone catturato. Due ostacoli possono così scomparire dallo stesso raggio.
5. **Stato e ordine.** Le marcature sono un array locale di 64 booleani, senza nuove allocazioni dinamiche né riuso fra chiamate. Il percorso breve legge soltanto lo stato. Il percorso completo ripristina le case come prima. La proprietà vale quindi per ogni candidata successiva nella stessa posizione. L'ordine di visita delle case, delle direzioni e delle promozioni è invariato. Ogni decisione di inserimento coincide con quella originale, perciò coincidono anche le sequenze e le precedenze a pari merito.

Restano invariati `safe`, `attacked`, `hasLegalEp`, storia, ricerca, quiescenza, valutazione, ordinamento, opzioni e banco.

## Controlli prima della misura

Il [test mirato](../../tests/legalita.mjs) usa `regole --sequenza` della build di riferimento, verificandone l'impronta. Confronta gli elementi, le catture, lo stato prima e dopo generazioni ripetute e le liste dopo `make` e `undo`. Su copie confronta separatamente insiemi, duplicati e catture con chess.js 1.4.0, anche nelle posizioni figlie. Le 7 FEN del mandato diventano 14 invertendo i colori, riflettendo le traverse e adattando tratto, diritti e casa en passant. Ogni sequenza è confrontata con il riferimento della stessa FEN, senza presupporre che la riflessione preservi l'ordine.

| Caso, verificato per entrambi i colori | Attesa sul lato bianco |
|---|---|
| Pedone inchiodato | Ammessa `e5e6`, esclusa `e5d6` |
| Promozione su diagonale | Solo presa in d8, con donna, torre, alfiere o cavallo |
| En passant con scoperta | Esclusa `g5f6` se espone il re alla torre |
| En passant con schermo | Ammessa `g5f6` se il pedone in e5 resta sul raggio |
| Doppia inchiodatura | Nessuna mossa da f2, torre da e2 lungo la colonna fino alla presa in e8 |
| Scacco di alfiere | Solo mosse ordinarie del re, niente torre né arrocco |
| Due prese en passant | Ammesse sia `e5f6` sia `g5f6` |

[Prima](prima.log) e [dopo](dopo.log) la modifica si ottengono le stesse liste. **14 casi, 96 mosse, 18 catture, 1.178 risposte, zero divergenze**. I controlli sono esterni al motore e restano attivi con `-DNDEBUG`.

La [suite Release](../P01-03-suite/verifica.json) ha superato 12 gruppi su 12 con uscita zero. Superati [17 perft e 3.072 ripristini](../P01-03-suite/regole.log) e [92 comandi go con 92 bestmove](../P01-03-suite/protocollo.log). Il [log del generatore](../P01-03-suite/generatore.log) è identico a P01-02. Coincidono le 33.932 mosse sulle 1.024 FEN del confronto con chess.js e tutte le sequenze sui 1.622 casi, 51.636 coppie make/undo e 1.678.240 risposte. I cinque rifiuti artificiali sono previsti. [Controlli sui registri e sugli attesi congelati](controlli.log).

## Provenienza e comandi

| Passo | Commit | Evidenza |
|---|---|---|
| Mandato su `origin/main` | [74bd665](https://github.com/mosca200/chess-engine/blob/74bd6656c98dc3c230c486da889a22594e6b468d/ORCHESTRATORE.md) | Base del ramo `esperimenti/p01-03`. Differisce da old solo per il mandato. |
| Riferimento ricompilato in un clone separato | [4af6f52](https://github.com/mosca200/chess-engine/commit/4af6f52a152958d07d2e0c7d685eb5a3f60ad9b0) | [Registro old](build-old.json) e [confronto con P01-02](riferimento.log) |
| Piano prima del codice | [553d369](https://github.com/mosca200/chess-engine/commit/553d369d55763d6c244255765ed2a28f11ea1ec3) | [Piano v3](../../banco/piani/p01-03.json) e [calendario](piano.log) |
| Test sulla base | [7ab8a83](https://github.com/mosca200/chess-engine/commit/7ab8a83fe29d0bb544f492d9363f722564e5f904) | [Registro prima dell'intervento](build-before.json) |
| Sola modifica di produzione | [631f6c3](https://github.com/mosca200/chess-engine/commit/631f6c3a94a5801ad7ec41943afb86cbcd32ae59) | [Registro new](../P01-03-suite/build.json) |
| Suite e registri, al congelamento | [53e50d8](https://github.com/mosca200/chess-engine/commit/53e50d83ecfeb7c1490663252d4bb744f4004223) | [Manifesto](confronto/manifesto.json) con `git.changes = []` |

Windows x64 10.0.26300, AMD Ryzen 7 5800X, 16 processori logici, 34.265.096.192 byte di RAM, Node 24.19.0 e chess.js 1.4.0 dal lockfile. Clang e LLD 23.1.8 per `x86_64-w64-windows-gnu`, CMake 4.5.2, Ninja 1.13.2 in serie. Release C++20 con `-O3 -DNDEBUG`, runtime C++ statico e `SOURCE_DATE_EPOCH=0`.

| SHA-256 | Valore |
|---|---|
| old, anche prima dell'intervento | `fe6acb956923868ed1b8f8cdda9bd40b9e1bd0d70acb4d81310ee8548a6da7a8` |
| new | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |
| Piano | `bbdb4deb863283cfa7dbc39bc0a7cd3e760c2c5d24f219a3d9f9ac783fb26b63` |
| Campione | `b90c248484ddedf1d0523c79427838b270170252e345815f555f055bfb9901b4` |
| Calendario | `5a78a19c4b1eef0bad3abf5f87fa686258582a565aa0c879c5a346ff20e3b1bf` |
| Manifesto | `ceef8068508b891c9acaab0ba1ab4d81a27cc74b8dd9d03d06eb62bca24dc354` |

Old coincide con [P01-02](../P01-02-suite/build.json) su 63 input, 13 file della toolchain e 11 eseguibili. Nella build prima dell'intervento si aggiunge il solo test. Dopo cambia unicamente `src/position/legal.cpp` nei 64 input. Il piano conserva l'ordine delle chiavi di P01-01. Cambiano titolo, commit e impronta del riferimento e seme dei tempi. Il calendario è stato controllato prima del codice e di nuovo sul manifesto prima dell'avvio.

I comandi seguenti documentano la raccolta eseguita. Ogni compilazione e verifica è uscita con codice zero. I percorsi locali sono resi relativi nei log. `<strumenti>` indica la toolchain condivisa di old. Il candidato usa la stessa toolchain in `ricerca/.tools`. I due cloni sono affiancati e hanno le dipendenze Node del lockfile.

```powershell
# Clone old
git switch --detach 4af6f52a152958d07d2e0c7d685eb5a3f60ad9b0
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1 -Strumenti '<strumenti>'
Get-FileHash -Algorithm SHA256 .\ricerca\build\motore.exe

# Clone del ramo, dopo il piano e con il test, prima della modifica
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
node ricerca/tests/legalita.mjs ../old/ricerca/build/regole.exe

# Dopo il commit 631f6c3
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
node ricerca/tests/legalita.mjs ../old/ricerca/build/regole.exe
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id P01-03-suite
```

Per il congelamento si è conservata una copia verificata di old in `ricerca/.tools/p01-03/old.exe`. Gli eseguibili restano separati e fuori da Git. I comandi del [banco](banco.log) documentano l'unica acquisizione. Gli ID sono già utilizzati.

```powershell
node ricerca/banco/prova.mjs congela 20261229T162304625Z-P01-03/confronto ricerca/banco/piani/p01-03.json confronto P01-03-suite ricerca/.tools/p01-03/old.exe ricerca/build/motore.exe
node ricerca/banco/prova.mjs esegui 20261229T162304625Z-P01-03/confronto
node ricerca/banco/prova.mjs rapporto 20261229T162304625Z-P01-03/confronto
node ricerca/banco/prova.mjs verifica 20261229T162304625Z-P01-03/confronto
```

### Rilettura senza eseguibili

In un clone del [commit dei dati](https://github.com/mosca200/chess-engine/commit/5363ba9909e970abff6bcf74226a0fdfe284896e) con la dipendenza chess.js ripristinata dal clone locale, nessun file `.exe` e nessuna directory `ricerca/build` o `ricerca/.tools`, la [verifica fuori linea](offline.log) ha ricostruito in memoria JSON, Markdown, CSV e SHA256SUMS identici byte per byte. Albero pulito prima e dopo. Da un clone con le [dipendenze installate](../../README.md#compilare-e-verificare) basta il comando seguente.

```powershell
node ricerca/banco/prova.mjs verifica 20261229T162304625Z-P01-03/confronto
if ($LASTEXITCODE) { throw 'Verifica P01-03 fallita' }
```
