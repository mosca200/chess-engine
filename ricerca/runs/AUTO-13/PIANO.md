# AUTO-13 · Procedura e piano della revisione 3

[Mandato](../../../incarichi/AUTO-13.md) · [Dati e filtri](DATI.md) · [Apprendimento](RETE.md) · [Integrazione C++20](MOTORE.md) · [Misure e decisione](MISURE.md) · [Test preliminari](test.log)

## Origine e vincoli

La campagna parte da `ef23723` e dal merge isolato `91511f7` con la [consegna di AUTO-12](../AUTO-12/RAPPORTO.md) `4f4aa19`. Il programma richiede il piano e l’archivio verificati di AUTO-12, 1.440 partite, esito completo senza anomalie e attestazione di ricalcolo offline. La revisione 3 sostituisce le precedenti. Nessuna sessione preesistente rilevata all’avvio.

Il programma apprende WDL soltanto dai risultati finali, usando lo stato legale prima del turno. Il modello iniziale parte da pesi casuali. C resta il riferimento. Nessun aggiornamento dello stabile, nessuna promozione automatica.

## Prima delle misure

1. Si registrano in Git codice, prove, protocolli e impronte delle due compilazioni. `node ricerca/auto13/piano.mjs congela` richiede il ramo sperimentale pulito e controlla i genitori del merge. Il [piano macchina](piano.json) lega le regole dei filtri e della partizione, i semi, le scelte di apprendimento e le decisioni ai file sorgente. La [configurazione della rete](rete.json) è generata da `rete.py --piano`.
2. A cronometro avviato si ricostruiscono lo storico fino ad AUTO-12, incluse riserve, prefissi, continuazioni, trasposizioni e simmetrie, e i calendari. Prima di leggere i dati umani si registrano in Git le 96 radici di sviluppo di AUTO-11 e le 144 nuove radici della prova con 144 riserve e 24 famiglie. Si conservano le nove famiglie inedite dello storico sperimentale. Le classificazioni non entrano nella rete. Non si persegue l’esclusione di intere famiglie dal database umano. Il vincolo sui dati è l’esclusione delle posizioni protette e delle loro orbite.
3. Il selettore di AUTO-10 sceglie, fra le famiglie note di ciascuna fonte, le prime otto in ordine alfabetico con dodici linee ammissibili. Per ogni famiglia restano sei titolari e sei riserve. Il seme 23061 permuta le titolari e l’ordine delle famiglie in sei giri. In ciascun giro si ruotano le tre serie, alternando il primo colore fra giri e invertendolo al ritorno. Il [calendario](calendario.json) precede l’apprendimento. Anche il [calendario ridotto](coincidenti.json) in caso di identità dei pesi è fissato in anticipo.
4. Si censisce per intero il [mese di gennaio 2015](https://database.lichess.org/#standard) con licenza CC0. Il lettore verifica l’impronta compressa e conta frame, byte PGN, eventi e intestazioni di risultato fino a fine file. Il parser indipendente deve concordare. Si congelano [aggregati](corpus.json) e [impronte delle partizioni](partizioni.json) prima di addestrare. Griglia ogni otto semimosse con seme 23014 e assegnazione iniziale 90/5/5 con seme 23013. I file dei giocatori, i campioni e gli indici di ripresa restano fuori da Git.
5. N0 e il lineare L percorrono sei volte i dati umani di addestramento. Le scelte usano soltanto la perdita di validazione. N0 e L sono registrati prima delle 96 partite autonome. Si controllano e congelano esperienza e separazione, poi si aggiornano N e H da N0. Stesso ottimizzatore e 128 passi da 4.096 esempi. In N sono autonomi 512 esempi per passo, in H nessuno. Per ciascuna rete da giocare si confrontano PyTorch e C++ su 100 posizioni. Le due continuazioni sono registrate prima di aprire il test e di avviare la prova di forza. Nessun aggiustamento successivo.
6. Si giocano N–C, H–C e N–H, 288 partite ciascuna. Dodici flussi con assegnazione del successivo ID nella stessa transizione di chiusura. Si riusano soltanto risposte già salvate con storia completa, configurazione e pesi identici. I nodi dei riusi sono addebitati. La verifica distingue costi logici e fisici. Nessuna vittoria tecnica. C usa [C.pesi](../P03-01/C.pesi). Un thread, PVS, TT da 120 MiB reinizializzata, 262.144 nodi a turno, ponder spento e nessun allocatore.
7. I 10.000 ricampionamenti appaiati per famiglia hanno seme 23081. Candidatura di N soltanto a prova completa e regolare con limite inferiore di N–C sopra il 50%. Per attribuire un beneficio all’esperienza si richiedono entrambi i limiti inferiori sopra la parità per N–H e per lo scarto appaiato contro C. Nessuna conclusione a parità di tempo di gioco.

## Ambiente

Windows x64, AVX2, Node 24.19.0, chess.js 1.4.0 da `npm ci --prefix laboratorio/tattica` nella radice. Nella cartella `ricerca` predisporre [toolchain.ps1](../../toolchain.ps1) o indicare il corrispondente percorso con `ANDREA_TOOLS`. Per giocare occorre il riferimento storico C.exe in build con l’impronta del piano. Si usa il medesimo eseguibile di AUTO-12. Per Python si può impostare `ANDREA_PYTHON` con il percorso dell’interprete. La configurazione predefinita usa il virtualenv CUDA locale di AUTO-01. Ambiente di prova Python 3.12.10, NumPy 2.2.6, PyTorch 2.11.0+cu128 e RTX 3090.

Eseguire da `ricerca`. Per i test Python la riga seguente usa la stessa variabile d’ambiente del programma.

```powershell
$env:ANDREA_PYTHON = Join-Path $env:TEMP 'Andrea-AUTO-01-v1\cuda\Scripts\python.exe'
node auto13/dati-build.mjs
node auto13/wdl-build.mjs
node --test --test-reporter=spec auto13/*.test.mjs auto07/partite.test.mjs auto06/serie.test.mjs
& $env:ANDREA_PYTHON -B auto13/rete_test.py
```

## Esecuzione e ripresa

```powershell
node auto13/avvia.mjs esegui
```

Un solo comando governa il ciclo. La named pipe impedisce due avvii nella stessa area. Il registro cumulativo in `%TEMP%/Andrea-AUTO-13-v3/sessione` lega il tempo al piano e comprende preparazione, apprendimento, controlli, partite e riprese. Sviluppo, compilazione, pause, redazione e verifica a posteriori restano separati. Massimo 960 partite e 7.200 secondi con riserva di chiusura. Per fermare il ciclo creare `ARRESTA` nella cartella di sessione, attendere il salvataggio e rimuovere soltanto quel segnale prima della ripresa.

Ripetere `esegui` con le stesse opzioni. Si riutilizzano soltanto i frammenti di partite completi con sorgente e checksum confermati, i checkpoint compatibili e i turni già consolidati. Una prova chiusa resta chiusa. Al limite si conserva lo stato parziale con la copertura effettiva senza decisione definitiva. Non è previsto un riavvio automatico. Solo un’autorizzazione separata per altro tempo consente `node auto13/avvia.mjs riprendi`.

## Altri dati e ricalcolo

Il [lettore](../../auto13/fonte.mjs) usa `%LOCALAPPDATA%/AndreaChess/Dati/Lichess/standard`, modificabile con `--directory` o `ANDREA_DATABASE`. La cartella contiene il catalogo originale di 167 mesi e il file del mese selezionato. L’opzione `--mese AAAA-MM` sceglie un solo elemento. Se manca il file, solo con `--recupera` il comando di esecuzione può recuperare quel mese e verificarlo prima della creazione esclusiva. Nessuna sostituzione di file difformi o acquisizione automatica di altri mesi. `--base percorso/modello.wdl` permette di iniziare da altri pesi ANDWDL01. Una diversa sorgente o base produce una cartella separata per mese e impronta senza commit automatici. Ogni mese mantiene i propri frammenti e il proprio registro.

```powershell
node auto13/avvia.mjs verifica
node auto13/avvia.mjs replica
```

Usare le stesse opzioni di mese, directory e base dell’esecuzione originale. Entrambi i comandi operano offline su aree separate. Il primo richiede il file locale verificato, l’importatore ricompilato e l’ambiente Python. Ricostruisce i campioni, controlla ordini, copertura e riusi, ricalcola il test dai modelli e rigioca le mosse registrate senza lanciare i motori di ricerca. Il secondo ripete anche gli aggiornamenti su CUDA e le verifiche di parità con il binario WDL. Nessuno dei due genera partite. Il confronto include PGN, registri, dati aggregati, verdetto, dettaglio e rapporto.
