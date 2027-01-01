# AUTO-08 · Costi e controlli

[Rapporto](RAPPORTO.md) · [Piano e comandi](PIANO.md) · [Saldi](TURNI.md) · [Tempi cumulativi](tempi.json) · [Manifesto SHA-256](SHA256SUMS)

## Cronologia in Git

Il mandato [e9b3767](https://github.com/mosca200/chess-engine/commit/e9b3767dc1a56edbcdf3b71d5a75d4b7f1c09342) è rimasto invariato nell'[integrazione di AUTO-07](https://github.com/mosca200/chess-engine/commit/273a428e81d8900e5feb28ae15c989df19f78df9). Le selezioni sono leggibili prima della creazione dei discendenti. La terza selezione contiene i [due finalisti](finalisti.json).

| Oggetto | Congelamento prima delle prove | Chiusura |
|---|---|---|
| Protocollo | [Codice e 27 test](https://github.com/mosca200/chess-engine/commit/335f6a1cd4c281e3bbb773c260fb281c77fd60fc) · [Impronte](https://github.com/mosca200/chess-engine/commit/cbac116e9df5b6eac47ff698b012b4a8d329238f) | [Campione, calendari e riserve](https://github.com/mosca200/chess-engine/commit/1d70e042f88682ad1ef55f6c095854bdf3e0a8c9) |
| Generazione 1 | [1b9aa0c](https://github.com/mosca200/chess-engine/commit/1b9aa0c3c8406e52ace2768e84dc90bdc8d2b34d) | [4e97675](https://github.com/mosca200/chess-engine/commit/4e97675136a12d94bbf34a7900b6981f433b79dc) |
| Generazione 2 | [2726aa7](https://github.com/mosca200/chess-engine/commit/2726aa7547dc10e06fe4c7667e680280100b5309) | [66ba683](https://github.com/mosca200/chess-engine/commit/66ba683967a0770381d069f0bfb30f854e50a60c) |
| Generazione 3 | [c579c80](https://github.com/mosca200/chess-engine/commit/c579c80a926d13554166a4c2a82019d59bd861df) | [fcadf84](https://github.com/mosca200/chess-engine/commit/fcadf841957b9103817b3ef58be8fb9709dbf843) |
| Finale | [7aad1bf](https://github.com/mosca200/chess-engine/commit/7aad1bf79486bd20e9a1efe8579824687cd71d2c) | [27253b1](https://github.com/mosca200/chess-engine/commit/27253b1479e46df7078bfc42625d684e59570c54) |

Il [piano macchina](piano.json) ha impronta `59acd92a03e930433b8a8575d2004409f3caad6cb95c63f64c33eeb2f180b0b5`. Contiene i digest di C.exe, motore.exe, C.pesi, modello.txt di A, interprete C++20 e sorgenti. I dati impiegati per l'esclusione delle aperture vengono controllati contro i relativi manifesti storici.

## Dati e separazione

Il [campione di comportamento](comportamento.json.gz) contiene 23.680 combinazioni, da 5.920 storie delle otto famiglie di studio di AUTO-03. Si sono escluse [699.846 posizioni distinte per orbita](controlli.json) fino ad AUTO-07. Il [libro congelato](aperture.json.gz) comprende 120 radici e 120 riserve su orbite distinte, senza sovrapposizioni con lo storico o i nuovi prefissi. Restano disponibili le nove famiglie inedite del catalogo corto.

Prima della seconda generazione, della terza e della finale si sono verificate rispettivamente 6.046, 21.617 e 38.340 orbite raggiunte dal gioco di AUTO-08, comprese le radici attive. Nessuna titolare o riserva della fase successiva è stata attraversata. Nessuna sostituzione. Le 24 famiglie finali sono note, esterne allo studio e distinte dalle otto usate per selezionare le strategie.

| Fase | Aperture e colori | Alberi e fonti | Partite | Coda | Decisione |
|---|---|---|---|---|---|
| gen1 | [Radici](gen1/aperture.json) · [Calendario](gen1/calendario.json) | [Strategie](gen1/strategie.json) · [Genealogia](gen1/popolazione.json) | [PGN](gen1/partite.pgn.gz) · [UCI](gen1/uci) | [Eventi](gen1/eventi.jsonl.gz) | [Punti](gen1/selezione.json) |
| gen2 | [Radici](gen2/aperture.json) · [Calendario](gen2/calendario.json) | [Strategie](gen2/strategie.json) · [Genealogia](gen2/popolazione.json) | [PGN](gen2/partite.pgn.gz) · [UCI](gen2/uci) | [Eventi](gen2/eventi.jsonl.gz) | [Punti](gen2/selezione.json) |
| gen3 | [Radici](gen3/aperture.json) · [Calendario](gen3/calendario.json) | [Strategie](gen3/strategie.json) · [Genealogia](gen3/popolazione.json) | [PGN](gen3/partite.pgn.gz) · [UCI](gen3/uci) | [Eventi](gen3/eventi.jsonl.gz) | [Punti](gen3/selezione.json) |
| finale | [Radici](finale/aperture.json) · [Calendario](finale/calendario.json) | [Strategie](finale/strategie.json) | [PGN](finale/partite.pgn.gz) · [UCI](finale/uci) | [Eventi](finale/eventi.jsonl.gz) | [Punti](finale/esito.json) |

I lotti UCI sono JSON per riga compressi con gzip, in ordine di calendario, 32 partite per file salvo l'ultimo. Il nome indica l'ID iniziale. Ogni fase ha una numerazione autonoma. Il file dei costi della fase separa i turni di C come avversario da quelli dei concorrenti che scelgono la foglia C.

## Spesa e credito

| Fase | Partite | Turni | Riusi | Ricerche | Nodi addebitati | Nodi fisici | Nodi/turno |
|---|---:|---:|---:|---:|---:|---:|---:|
| [gen1](gen1/costi.json) | 240 | 27.219 | 8.908 | 18.311 | 7.087.715.885 | 4.752.537.133 | 260.395,9 |
| [gen2](gen2/costi.json) | 432 | 53.525 | 16.885 | 36.640 | 13.881.921.266 | 9.455.619.826 | 259.354,0 |
| [gen3](gen3/costi.json) | 480 | 53.640 | 16.717 | 36.923 | 13.859.430.162 | 9.477.168.914 | 258.378,6 |
| [finale](finale/costi.json) | 384 | 45.811 | 8.731 | 37.080 | 11.859.954.319 | 9.582.525.598 | 258.888,8 |
| Totale | 1.536 | 180.195 | 51.241 | 128.954 | 46.689.021.632 | 33.267.851.471 | 259.102,8 |

Ogni ricerca è addebitata in nodi effettivi al giocatore anche se la risposta è già disponibile. I nodi fisici contano una volta la fonte originale di ogni risposta. La media divide i nodi addebitati per i turni fuori libro. Il riuso è limitato alla stessa fase e all'intera chiave descritta nei [controlli dei turni](TURNI.md). In finale gli 8.731 riusi sono tutti di E. L'ordine fisso dei confronti favorisce il riuso nei confronti eseguiti più tardi. Per questo la [spesa per incontro](DETTAGLIO.md) confronta nodi addebitati, senza deduzioni per il riuso.

Il tempo di campagna va dalle 13:31:22 alle 14:22:55 UTC del 31 dicembre 2026. Totale 3.092,712 secondi, compresi 48,360 per campione, esclusioni e calendari. Un avvio, nessuna pausa e nessuna ripresa. I tempi delle ricerche UCI si sovrappongono e la loro somma non rappresenta il tempo trascorso.

## Dodici flussi

| Fase | Partite simultanee | Ricerche simultanee | Ricambi | Mediana ms | Massimo ms | Secondi a 12 | Anomalie |
|---|---:|---:|---:|---:|---:|---:|---:|
| [gen1](gen1/simultaneita.json) | 12 | 12 | 228 | 31,70 | 93,46 | 221,633 | 0 |
| [gen2](gen2/simultaneita.json) | 12 | 12 | 420 | 34,51 | 115,32 | 432,108 | 0 |
| [gen3](gen3/simultaneita.json) | 12 | 12 | 468 | 34,44 | 77,70 | 437,966 | 0 |
| [finale](finale/simultaneita.json) | 12 | 12 | 372 | 33,08 | 70,74 | 488,881 | 0 |

I due massimi di ciascuna fase sono verificati sui registri. La riassegnazione avviene nella stessa transizione di chiusura finché resta coda. Mediana e massimo misurano il tempo fra fine dell'ultimo turno e invio o riuso del primo della partita successiva sullo stesso flusso. I secondi a 12 sono un limite inferiore per la sovrapposizione di ricerche fisiche, ricavato da invio, durata e barriera finale. Restano fuori l'attesa, i riusi e i turni nei quali la durata non consente una finestra certa.

## Riproduzione

- I [27 test di sviluppo](test.log) includono il cambio di modalità con i binari reali su storia sintetica, il ricalcolo dei saldi, la parità fra interpreti, la parità a punti, gli errori transitori di salvataggio, il recupero fra scrittura e chiusura e l'arresto al limite di tempo.
- Il [ricalcolo offline](offline.log) parte da una copia pulita del [commit degli archivi](https://github.com/mosca200/chess-engine/commit/b2bdd73c77ecc5af743cb1dad2298c60c4f168da), con chess.js e senza la cartella di compilazione. Rigioca i PGN, riesamina le risposte UCI e l'allocatore, rigenera i calendari e le popolazioni e verifica la selezione e gli intervalli.
- Il [riscontro separato](riscontro.mjs) usa solo la libreria standard di Node. Legge risultati dai PGN e nodi dai messaggi UCI. Ricalcola le foglie, i saldi, i riferimenti, gli spareggi e i percentili con istogrammi di mezzi punti. L'[uscita JSON](riscontro.json) contiene anche la spesa per confronto. Serve come controllo dell'archivio a campagna chiusa, senza intervenire sulle scelte.
