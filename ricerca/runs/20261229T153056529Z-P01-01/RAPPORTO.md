# P01-01 · Priorità delle mosse e tempo di ricerca

**29 dicembre 2026 · Ammissibile al riesame per l'integrazione.** Sul campione di sviluppo il tempo totale scende del **22,97% con PVS** e del **22,45% con SogliaConferma**. Entrambi gli intervalli includono il risparmio ipotizzato del 22%. Nessuna divergenza deterministica. La decisione sull'integrazione resta all'orchestratore. `main` rimane invariato.

[Risultati del banco](confronto/derivati/risultati.md) · [Dati numerici](confronto/derivati/risultati.json) · [Tempi per FEN](confronto/derivati/tempi.csv) · [Grezzi](confronto/grezzi) · [Suite](../P01-01-suite)

## Decisione sui due metodi

| Metodo | Totale old → new (ns) | Δ del tempo | IC 95% percentile | Δ ≤ −3% e limite superiore < 0% |
|---|---:|---:|---:|---|
| PVS | 27.398.465.500 → 21.105.380.100 | −22,9688% | da −24,4415% a −21,5901% | Sì |
| SogliaConferma | 28.467.933.300 → 22.078.087.700 | −22,4458% | da −23,8532% a −21,1099% | Sì |

La variazione è `100 × (Σ ns_new − Σ ns_old) / Σ ns_old`. Il [controllo indipendente dal CSV](statistiche.log) ricostruisce anche gli intervalli e applica le due soglie prima dell'arrotondamento. Il banco accetta il limite superiore uguale a zero. Il mandato richiede che sia strettamente negativo e aggiunge la soglia pratica su Δ per entrambi i metodi. Con IC interamente negativo e Δ sopra −3% il guadagno sarebbe insufficiente. Un IC che comprende zero lascerebbe incertezza sul segno. Un limite inferiore positivo dimostrerebbe un rallentamento.

Per l'IC si sommano i quattro giri per ID, mantenendo appaiati old e new. Sui 320 ID in ordine ASCII, 10.000 campioni con reinserimento, seme 123456789 e stesse estrazioni per entrambi i metodi. Per ogni campione si ricalcola il rapporto delle somme. Gli estremi corrispondono ai ranghi 250 e 9.750.

## Acquisizione ed equivalenza

Un'unica acquisizione dalle 15:38:37 alle 15:41:56 UTC. Nessun tentativo interrotto, selezione di giri o intervento sul candidato dopo la misura. Il [registro dei comandi](banco.log) e l'[indice](confronto/grezzi/indice.json) riportano fasi e impronte. Sigilli del [manifesto](confronto/manifesto.sha256), dei [grezzi](confronto/grezzi/indice.sha256) e dei [derivati](confronto/derivati/SHA256SUMS).

- 320 FEN, 160 per gruppo, in sette configurazioni a `go depth 4`. Su 2.240 coppie, 8.960 livelli, 34.354.085 nodi e 30.859.618 qnodes per binario. Zero differenze su risposte, decisioni e contatori. Esclusi solo `time`, `peakbytes` e `ns`.
- Nelle 28 tracce coincidono 1.400 candidate, 1.734 domande e 34.105 record di difesa. Superati i 290 confronti di confine, incluse 56 ripetizioni senza reinvio della posizione. Entrambi i binari rifiutano `go mate 1` e ripartono a profondità 2 con `b1c3`.
- Sulla stessa macchina, un thread per motore, TT da 120 MiB e una ricerca attiva alla volta. Solo PVS e SogliaConferma, `ReuseDefense` e `TraceQuestions` disattivati, `ProfileSearch Off` predefinito. Dopo otto riscaldamenti esclusi, 320 FEN × 2 metodi × 2 binari × 4 giri bilanciati, seme 51001. Tutte le 5.120 risposte coincidono con le rispettive risposte deterministiche.

### Tempi da go a bestmove

Ogni riga riassume 1.280 misure in millisecondi. Mediana dei due valori centrali e p95 al rango superiore.

| Metodo | Binario | Totale | Mediana | p95 |
|---|---|---:|---:|---:|
| PVS | old | 27.398,4655 | 17,80700 | 52,9627 |
| PVS | new | 21.105,3801 | 12,54255 | 45,6992 |
| SogliaConferma | old | 28.467,9333 | 18,00860 | 52,8652 |
| SogliaConferma | new | 22.078,0877 | 12,74515 | 44,2158 |

Differenze new meno old in ms. I segni contano i casi più rapidi, uguali e più lenti, nell'ordine.

| Metodo | Giro 1 | Giro 2 | Giro 3 | Giro 4 | FEN − / = / + | Repliche − / = / + |
|---|---:|---:|---:|---:|---:|---:|
| PVS | −1.579,2209 | −1.575,1613 | −1.585,1447 | −1.553,5585 | 320 / 0 / 0 | 1.280 / 0 / 0 |
| SogliaConferma | −1.612,4797 | −1.582,0773 | −1.599,0165 | −1.596,2721 | 320 / 0 / 0 | 1.279 / 0 / 1 |

**Una replica più lenta**, mantenuta nel confronto. Per SogliaConferma su `02y4j` al secondo giro si passa da 65,5168 a 68,8425 ms. Sulla stessa FEN la somma dei quattro giri scende di 10,9415 ms. Il dato isolato non permette di stabilirne la causa.

| Lavoro per binario | Nodi per giro | Qnodes per giro | Nodi su 4 giri | Qnodes su 4 giri |
|---|---:|---:|---:|---:|
| PVS | 4.448.713 | 3.975.114 | 17.794.852 | 15.900.456 |
| SogliaConferma | 4.680.059 | 4.160.379 | 18.720.236 | 16.641.516 |

Il picco residente è di 130.711.552 byte (124,656 MiB) per old e 130.686.976 byte (124,633 MiB) per new. Ogni processo serve entrambi i metodi e più ricerche. Il picco misura l'intero processo e non isola la memoria dell'ordinamento.

**Limiti.** La misura comprende l'intera ricerca e lo scambio UCI. La variante cambia anche il modo di ordinare le liste brevi e le allocazioni, quindi il risparmio attribuibile al solo calcolo di `priority` resta indeterminato. Gli intervalli descrivono la variabilità per FEN sul campione di sviluppo, a questa profondità e con questo ambiente. Una sola acquisizione lascia aperta la variabilità tra sessioni e macchine. Nessuna inferenza sulla forza di gioco.

## Provenienza e sequenza dei commit

| Passo | Commit | Evidenza |
|---|---|---|
| Mandato su `origin/main` | [fba091c](https://github.com/mosca200/chess-engine/blob/fba091cd7bc10392ab3f37f9affc0b5ea7e9f96d/ORCHESTRATORE.md) | Ramo `esperimenti/p01-01` creato da qui. Rispetto al riferimento cambia solo il mandato. |
| Riferimento ricompilato in un clone separato | [a2f1619](https://github.com/mosca200/chess-engine/commit/a2f1619fb12c3de564ec996d4d891dbabef84120) | [Registro old](build-old.json) e [controlli](riferimento.log) |
| Piano prima della modifica | [1f35660](https://github.com/mosca200/chess-engine/commit/1f3566074e19876b82c3f5e7d52d5166cce32496) | [Piano v3](../../banco/piani/p01-01.json) e [verifica del calendario](piano.log) |
| Oracolo in Release | [8514145](https://github.com/mosca200/chess-engine/commit/8514145246bd11e4b2e525a967222516f9872c41) | [Test C++](../../tests/modules/order.cpp) e [prova prima della modifica](prima.log) |
| Unica modifica al motore | [612a0a6](https://github.com/mosca200/chess-engine/commit/612a0a61ba6970b9c66740eda806118f06e0b1d6) | [order.hpp](../../src/engine/order.hpp) e [prova dopo la modifica](candidato.log) |
| Suite e registri, al congelamento | [ab7e329](https://github.com/mosca200/chess-engine/commit/ab7e329e820d3799efeaa37c1a7eb6624c124832) | [Suite](../P01-01-suite/verifica.json), [registro new](../P01-01-suite/build.json) e [manifesto](confronto/manifesto.json) con `git.changes = []` |

Windows x64 10.0.26300, AMD Ryzen 7 5800X, 16 processori logici, 34.265.096.192 byte di RAM, Node 24.19.0 e chess.js 1.4.0. Clang e LLD 23.1.8 per `x86_64-w64-windows-gnu`, CMake 4.5.2, Ninja 1.13.2 in serie. Release C++20 con `-O3 -DNDEBUG`, runtime C++ statico e `SOURCE_DATE_EPOCH=0`.

| SHA-256 | Valore |
|---|---|
| old | `583fd8a377d4491811530c959c944e2f9d0c175ea8fc99f68b6b360c903a71d3` |
| new | `fe6acb956923868ed1b8f8cdda9bd40b9e1bd0d70acb4d81310ee8548a6da7a8` |
| Piano | `3a94f1a79f8ae00c389227155c52e6c87ae658d49eb0ddcf27e855ab73d2bb0e` |
| Campione | `b90c248484ddedf1d0523c79427838b270170252e345815f555f055bfb9901b4` |
| Calendario | `ce58c2320908353b7319cf985dfab170aaef2a205b0ae8741a65830be5c13566` |
| Manifesto | `c3f3e0adf4f00507ac66ec227122460375f7becec2ef4dafba621a2b4ca7df45` |

Coincidono con [REV2](../R01-REV2-suite/build.json) i 55 input, 13 file della toolchain, 10 eseguibili, configurazione, versioni e dipendenze DLL del riferimento. Anche aggiungendo il solo test, l'hash del motore resta quello di old. Tra old e new cambiano soltanto `src/engine/order.hpp` e l'aggiunta di `tests/modules/order.cpp` nei 56 input. Identici gli strumenti. Il controllo del piano confronta anche le 320 FEN, i gruppi, gli ID e le liste legali con l'origine. Il calendario è stato controllato prima di avviare la raccolta.

## Ordine e costi locali

Per 0 o 1 mosse `order` ritorna subito. Da 2 a 64, inserisce ogni mossa nel prefisso ordinato e sposta soltanto punteggi strettamente inferiori. Ogni passo lascia davanti i pari già incontrati. Il prefisso ordinato rimane stabile e la coda ancora da leggere resta intatta. I 64 interi locali occupano 256 byte sul target, oltre alle variabili scalari e alla copia della mossa. Nessuna allocazione dinamica in questo percorso. Il caso peggiore richiede un numero quadratico di spostamenti, limitato a 2.016.

Oltre 64, un vettore locale riservato per l'intera lista contiene coppie mossa e punteggio. Una prenotazione per almeno `n × sizeof(Ranked)` (16 byte per elemento sul target) più l'eventuale memoria temporanea di `std::stable_sort`. Il confronto usa solo il punteggio in ordine decrescente. Si ricopiano tutte le mosse. Gli indici sono `std::size_t` e la soglia sceglie l'algoritmo senza limitare la lunghezza. In entrambi i percorsi si calcola `priority` una sola volta per elemento. Nessuna memoria condivisa o conservata tra posizioni. Invariati `priority`, `fallback` e tutto il resto del motore.

Il test applica il comparatore originale con `std::stable_sort` a una copia e confronta l'intero vettore, FEN, chiavi di posizione e storia e ripetizioni. I controlli sollevano eccezioni anche in Release. Con seme 51001, prima e dopo, ha coperto **1.536 posizioni generate distinte** (762 con il Bianco al tratto, 774 con il Nero), **9.293 liste e 380.363 mosse** inclusi i casi mirati. Rilevato lo scambio artificiale fra due mosse diverse con uguale punteggio. Coperti vuoto, singola, filtri, permutazioni, suggerimento assente, presente e rimosso, arrocchi, en passant, promozioni e sottopromozioni con e senza presa, duplicati e taglie fino a 65.537, inclusi 63, 64 e 65.

La [suite completa](../P01-01-suite) ha superato 12 gruppi su 12, tutti con uscita zero. Il generatore coincide con chess.js su 1.024 posizioni e 33.932 mosse. Per UCI, 92 comandi `go`, 92 risposte `bestmove`, nessuna mossa illegale, blocco o risposta doppia. Verificati anche arresti e PGN della partita di collaudo.

## Comandi e verifica fuori linea

Comandi dalla radice del rispettivo clone. I log riportano gli esiti e sostituiscono i percorsi locali con `.` o `<strumenti>` per la toolchain già disponibile del riferimento. Le copie di sviluppo usano le dipendenze del lockfile. Ogni compilazione e prova riportata è uscita con codice zero.

```powershell
# Riferimento in una copia separata
git switch --detach a2f1619fb12c3de564ec996d4d891dbabef84120
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1 -Strumenti '<strumenti>'
Get-FileHash -Algorithm SHA256 .\ricerca\build\motore.exe

# Ramo di sviluppo, prima dell'intervento sul motore
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
.\ricerca\build\modulo_order.exe

# Dopo il commit 612a0a6
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
.\ricerca\build\modulo_order.exe
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id P01-01-suite
```

Per il congelamento, `ricerca/.tools/p01-01/old.exe` è una copia verificata del motore di riferimento. Il candidato resta in `ricerca/build/motore.exe`. Gli eseguibili sono esclusi da Git. I comandi seguenti documentano la raccolta già conclusa, con ID riservati a questa acquisizione.

```powershell
node ricerca/banco/prova.mjs congela 20261229T153056529Z-P01-01/confronto ricerca/banco/piani/p01-01.json confronto P01-01-suite ricerca/.tools/p01-01/old.exe ricerca/build/motore.exe
node ricerca/banco/prova.mjs esegui 20261229T153056529Z-P01-01/confronto
node ricerca/banco/prova.mjs rapporto 20261229T153056529Z-P01-01/confronto
node ricerca/banco/prova.mjs verifica 20261229T153056529Z-P01-01/confronto
```

### Rilettura senza motore

In un clone del [commit dei dati](https://github.com/mosca200/chess-engine/commit/261ce5f4192a4772e17e8deb4f8379402e69aed5) con la sola dipendenza chess.js ripristinata dal clone locale, nessun file `.exe`, nessuna directory `ricerca/build` o `ricerca/.tools`, la [verifica fuori linea](offline.log) ha ricostruito in memoria JSON, Markdown, CSV e SHA256SUMS identici byte per byte. Albero pulito prima e dopo. Per controllare la consegna da un clone del ramo con le [dipendenze installate](../../README.md#compilare-e-verificare) basta il comando seguente.

```powershell
node ricerca/banco/prova.mjs verifica 20261229T153056529Z-P01-01/confronto
if ($LASTEXITCODE) { throw 'Verifica P01-01 fallita' }
```
