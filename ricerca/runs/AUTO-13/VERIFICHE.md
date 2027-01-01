# AUTO-13 · Riproducibilità e limiti della prova

[Rapporto](RAPPORTO.md) · [Piano e comandi](PIANO.md) · [Verdetto](verdetto.json) · [Impronte SHA-256](SHA256SUMS) · [Registro offline](offline.log) · [Riscontro indipendente](riscontro.json)

**N supera la soglia per una conferma indipendente. C resta il riferimento.** La prova riguarda le 144 radici scelte prima di addestrare. I risultati contro C sono favorevoli sia con esperienza propria (N) sia con i soli dati umani (H). Per isolare il contributo dell’esperienza contano il diretto N–H e la differenza appaiata contro C. Entrambi gli intervalli includono la parità.

![Perdita delle previsioni sul test umano e intervalli dei punteggi per famiglia](confronto.svg)

H ottiene la perdita più bassa sul test umano. Sostituire il 12,5% delle righe di aggiornamento con esperienza propria aumenta la perdita di 0,004642 nat rispetto a H. L’errore di calibrazione sulla patta passa dallo 0,160% di H all’1,717% di N. Il test misura la previsione degli esiti umani. Per misurare la forza di gioco si usano le tre serie a colori invertiti. Nel confronto primario N impiega 335,39 ms per ricerca fisica e C 274,60 ms, in media. Il vantaggio osservato con lo stesso limite di nodi lascia aperta la questione della forza a tempo uguale.

## Ordine delle revisioni

Il [mandato](../../../incarichi/AUTO-13.md) è quello di [ef23723](https://github.com/mosca200/chess-engine/commit/ef23723497e9917708abbad1812e871bf9afbb10), revisione 3, oggetto Git `7eda2520c02c73f4bebf6c04ad4c2db50fbd08b3`. La [consegna precedente](../AUTO-12/VERIFICHE.md) è [4f4aa19](https://github.com/mosca200/chess-engine/commit/4f4aa190b16b50a4318c9a10ebcb31d3c66562df). Il merge [91511f7](https://github.com/mosca200/chess-engine/commit/91511f7a6589e2f8f8a505bff2c3cf57d23348de) li ha come primo e secondo genitore, rispettivamente.

| Commit sul ramo sperimentale | Contenuto registrato |
| --- | --- |
| [4c4b43e](https://github.com/mosca200/chess-engine/commit/4c4b43e62e36beb2447bfaed8bc93054db13cf1d) | [Software e prove](../../auto13/), procedure e impronte di compilazione |
| [2bfc951](https://github.com/mosca200/chess-engine/commit/2bfc951342fae5c62016aa65c2f4b6bf6ed5ba31) | [Piano](piano.json) con 387 impronte, fonte, semi, criteri, regole di campionamento e assegnazione |
| [2e58988](https://github.com/mosca200/chess-engine/commit/2e589880f991ebc25b8b5be50acabda59e25638e) | [Esclusioni](controlli.json), [radici protette](protette.fen) e [calendario](calendario.json) prima dei dati umani |
| [ba688b3](https://github.com/mosca200/chess-engine/commit/ba688b3a094af5a68c948301575f1a2c5e390d01) | [Bilancio dell’intero mese](corpus.json) e [partizioni](partizioni.json) prima di apprendere |
| [c835269](https://github.com/mosca200/chess-engine/commit/c8352696036e3548fc96d45759024c9b1c342c08) | [N0](modelli/N0.wdl) e [lineare](modelli/L.bin) scelti in validazione prima delle partite autonome |
| [c8080c3](https://github.com/mosca200/chess-engine/commit/c8080c3bf86f34706a319e32fd8215fabd4feca2) | [96 partite autonome](esperienza/partite.pgn.gz) e [separazione](esperienza/separazione.json) prima degli aggiornamenti |
| [924a9c9](https://github.com/mosca200/chess-engine/commit/924a9c9071ad352c57d52a550dee28ba4ae991a3) | [N](modelli/N.wdl) e [H](modelli/H.wdl) prima di accedere al test riservato |
| [7e7af7c](https://github.com/mosca200/chess-engine/commit/7e7af7c252b27ac885f980c90a77fc0cf9cb137c) | [Test di previsione](previsione.json) a pesi fissi |
| [18d1405](https://github.com/mosca200/chess-engine/commit/18d1405764cac62b3758b78b3898af2e7b37c757) | [864 partite finali](finale/partite.pgn.gz), [sovrapposizioni](finale/separazione.json), [misure](DETTAGLIO.md), rapporto e verdetto |

Il commit di documentazione successivo aggiunge gli indici, questo resoconto, il registro della replica, un secondo programma di controllo, il grafico e le impronte di consegna. L’archivio umano, i frammenti di ripresa e gli esempi individuali rimangono locali. I PGN pubblicati contengono esclusivamente le partite generate.

## Esecuzione e risorse

Il [cronometro](tempi.json) registra un avvio e **54 minuti e 37,072 secondi su 120 minuti** per l’intero ciclo, dalla verifica iniziale alla decisione. Entrambe le fasi di gioco hanno raggiunto 12 partite simultanee. Nessuna interruzione, anomalia o vittoria tecnica.

| Fase | Partite | Riassegnazioni | Turni | Ricerche fisiche | Riusi | Nodi addebitati | Nodi fisici |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Esperienza](esperienza/simultaneita.json) | 96 | 84 | 11.508 | 11.508 | 0 | 3.010.665.679 | 3.010.665.679 |
| [Finale](finale/simultaneita.json) | 864 | 852 | 96.915 | 95.076 | 1.839 | 25.391.821.199 | 24.909.738.383 |

Ogni riuso identifica la stessa storia completa, configurazione e pesi. Si addebitano i nodi anche ai riusi. Il costo in tempo per ricerca è calcolato sulle chiamate effettive. Le riassegnazioni seguono l’ordine del calendario al primo flusso libero. La mediana dell’intervallo tra fine e nuovo avvio è di 35,575 ms per l’esperienza e 28,544 ms per la finale.

## Prove preliminari e parità

Sono passati tutti i [28 test Node e 3 test Python](test.log). Tra le prove sintetiche rientrano l’invarianza degli ingressi e delle probabilità cambiando nomi, commenti, continuazione e risultato, le simmetrie, le mosse speciali, i terminali, i file corrotti e le regressioni dei percorsi senza `--wdl`. Il [test di ripresa](../../auto13/rete_test.py) interrompe un passaggio parziale, lo confronta con una corsa continua e ripete l’apprendimento su un altro archivio sintetico partendo da un modello già addestrato. Non è stato necessario scaricare altri mesi.

Su [100 posizioni comuni](sonde.fen) per modello si confrontano PyTorch e C++20. La tolleranza è di 10⁻⁵ per probabilità e un punto intero per il valore di ricerca.

| Modello | Massimo errore assoluto di probabilità | Massimo scarto in punti |
| --- | ---: | ---: |
| [N0](parita-N0.json) | 3,343 × 10⁻⁷ | 0 |
| [N](parita-N.json) | 2,992 × 10⁻⁷ | 0 |
| [H](parita-H.json) | 4,107 × 10⁻⁷ | 0 |

## Controllo dai soli file pubblicati

Dalla radice del progetto con Node 24, senza motori, database o librerie aggiuntive, si possono eseguire questi controlli.

```powershell
node ricerca/runs/AUTO-13/riscontro.mjs
node ricerca/runs/AUTO-13/grafici.mjs
```

Il [primo programma](riscontro.mjs) usa i moduli nativi di Node e scrive il [riepilogo](riscontro.json) sullo standard output. Controlla il bilancio del mese, la struttura dei modelli, gli ordini di visita dei dati, la selezione in validazione e i riusi per esempio. Ricostruisce le permutazioni PCG64 dagli stati iniziali dei semi di NumPy 2.2.6. Ricalcola la calibrazione dalle masse nelle fasce pubblicate. Ricontrolla i risultati dei PGN, gli eventi, i registri UCI, i costi fisici e i confronti. Ripete le 10.000 estrazioni appaiate delle famiglie e applica le soglie prima dell’arrotondamento. Il [secondo programma](grafici.mjs) confronta il grafico con quello generato dai file JSON.

Questi controlli dipendono dagli aggregati umani pubblicati. Per verificare direttamente la legalità delle partite umane, la costruzione delle partizioni, la perdita di previsione e i pesi appresi occorre la replica completa.

## Replica offline dal mese originale

Preparare l’ambiente descritto nel [piano](PIANO.md#ambiente), con il catalogo locale e il file compresso di gennaio 2015. Dalla radice del progetto eseguire i seguenti comandi.

```powershell
node ricerca/auto13/dati-build.mjs
node ricerca/auto13/wdl-build.mjs
node ricerca/auto13/avvia.mjs replica
```

La replica usa un’area separata dalla sessione di gioco. Il [registro](offline.log) si riferisce al clone pulito di `18d1405` con Node 24.19.0, Python 3.12.10, NumPy 2.2.6, PyTorch 2.11.0+cu128 e RTX 3090. Le due compilazioni riproducono le impronte di [importatore](importatore.json) e [motore WDL](wdl.json). La replica ricrea calendario, campioni e partizioni, ripete le sei epoche e i due aggiornamenti, verifica la parità e ricalcola il test. Le 960 partite vengono rilette dai registri senza nuove ricerche. Questa procedura verifica i dati e i risultati archiviati. Le durate e i nodi delle ricerche originarie restano misure registrate. Il tempo della verifica a posteriori è separato da quello della campagna.

Le impronte delle quattro esportazioni, del test e dei risultati coincidono. La replica ha ricostruito anche il rapporto e il verdetto lasciando pulito il clone.

| File | SHA-256 |
| --- | --- |
| [Piano](piano.json) | `ce4c40a04e9b10824e8f7858e6a9de7bd594ce04e27229c7ca0fe7e530702cc2` |
| [Verdetto](verdetto.json) | `8b031e87eff25c814e802ea4d757bd7b803ec2e0e474c25d1a3e12bddbab75e5` |

Il [manifesto finale](SHA256SUMS) elenca i file di questa cartella e delle sottocartelle, escluso il manifesto stesso. Il comando `replica` lo verifica quando è presente. Il controllo più leggero `node ricerca/auto13/avvia.mjs verifica` usa le esportazioni archiviate e ricalcola la previsione senza ripetere l’addestramento.
