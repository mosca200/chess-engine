# AUTO-11 · Provenienza, registri e ricalcolo

[Rapporto](RAPPORTO.md) · [Piano](PIANO.md) · [Interfaccia](INTERFACCIA.md) · [Manifesto SHA-256](SHA256SUMS)

## Revisioni della prova

Il [mandato](../../../incarichi/AUTO-11.md) è quello di [db5c8b5](https://github.com/mosca200/chess-engine/commit/db5c8b54ea172ffdc9fd6d28df412a484c81083c). Il [merge isolato](https://github.com/mosca200/chess-engine/commit/91411535707ecb299fc714b3ab08f5a537b5f85a) ha per secondo genitore la consegna verificata di [AUTO-10](https://github.com/mosca200/chess-engine/commit/a7a0235e46c5f68e4c0c015c9354268abd7ecb74). Il programma controlla il suo manifesto, il piano e l’esito completo. Nessun cambiamento ai mandati, alla ricerca PVS, ai pesi scacchistici o alle prove precedenti.

| Passaggio | Commit | Artefatti |
|---|---|---|
| Software e prove | [1009dbb](https://github.com/mosca200/chess-engine/commit/1009dbbaef3e162b306b2ec14bc6b2e3afb31465) | [Codice](../../auto11), [configurazione](../../auto11/config.json), [test](test.log), [collaudo minimo](minimo.json) |
| Congelamento prima delle misure | [bfa674e](https://github.com/mosca200/chess-engine/commit/bfa674ebd75d3668db51abd6bd4529faa0a3739b) | [Piano](piano.json), [aperture e riserve](aperture.json), [calendario](calendario.json) |
| Ingressi e parità | [fd9bd1c](https://github.com/mosca200/chess-engine/commit/fd9bd1c30084218e8acc6960164f2de961cb9bac) | [Modello iniziale](iniziale.json), [vettori](input.json.gz), [pesi](C.pesi), [parità di A](parita.json) |
| Generazione 1 | [Proposte](https://github.com/mosca200/chess-engine/commit/613140eb630f665fa362fc5e85eaaf353e0d9e51) · [Chiusura](https://github.com/mosca200/chess-engine/commit/3f2f8f08fde680f91eab5eefb068b4af05a4ae95) | [Selezione comune](G1/selezione.json), [parità](G1/parita.json) |
| Generazione 2 | [Proposte](https://github.com/mosca200/chess-engine/commit/badb1391cab71c7d9c64394b0d951a8b8812640a) · [Chiusura](https://github.com/mosca200/chess-engine/commit/cdac64a8daec24df749a5cc5a9f8658ab68d91a0) | [Selezioni E e R](G2/selezione.json), [parità](G2/parita.json) |
| Generazione 3 | [Proposte](https://github.com/mosca200/chess-engine/commit/98cc647302d8a636231387b4a829951b50fe67c8) · [Chiusura](https://github.com/mosca200/chess-engine/commit/d36c8d798b62bd252ed893269f54ab2979338d75) | [Selezioni E e R](G3/selezione.json), [parità](G3/parita.json) |
| Esportazione | [36cb0bd](https://github.com/mosca200/chess-engine/commit/36cb0bd238596846c7bf5ab5fe4151af7c154ed1) | [Finalisti](finalisti.json), [stato e costi](esito.json), [tempi](tempi.json) |

## File da recuperare

| Oggetto | SHA-256 dei byte del file |
|---|---|
| [Piano](piano.json) | `3eaa4a0b87b88985ace2f117b4ffae854d7372323ded48afbf8f57384652130e` |
| [Esportazione](finalisti.json) | `92f83c400dc7ae79a8689b0f5443c6a0ce9fe7b98ddc2e15856ae5f2b413b71f` |
| [A](modelli/A.txt) | `b3f04e07fe640d99a64f184201aca3895a2c12b2bfd633e411b7f23ee2e7df6b` |
| [E22](modelli/E22.txt) | `ffec1128f634e0f390eff3e498627462faeb1372595e913f0289db5b5b0c9bf2` |
| [R32](modelli/R32.txt) | `5d5a025e02a1227558d187a1645f7876a20c12fe53c11f653f8457c92ca1c28b` |
| [Pesi C](C.pesi) | `7d588cea368c925e809f662477608fb7e14b47f6b29cb202f02c06f2e6959a3e` |

La cartella [modelli](modelli) contiene A e venti figli. Per ciascuno il binario C++20 ha caricato il file con `--forecast` e ha restituito le sei uscite intere e l’azione su 5.330 ingressi e dodici saldi. Tutti i 1.343.160 confronti coincidono. In partita il banco controlla percorso di avvio, opzioni e impronte del modello, del motore e dei pesi. Per ogni allocatore confronta la traccia di `--allocate` con l’inferenza indipendente sulla posizione reale.

## Partite e misure

| Fase | Partite | Valide per entrambi | Turni | Ricerche | Riusi | Nodi addebitati | Nodi fisici |
|---|---:|---:|---:|---:|---:|---:|---:|
| [G1](G1/costi.json) | 256 | 256 | 25.733 | 15.553 | 10.180 | 6.596.111.687 | 4.014.830.689 |
| [G2](G2/costi.json) | 576 | 64 | 62.464 | 33.342 | 29.122 | 15.978.045.867 | 8.569.797.432 |
| [G3](G3/costi.json) | 640 | 0 | 70.983 | 36.505 | 34.478 | 18.215.721.969 | 9.456.760.834 |
| **Totale** | **1.472** | **320** | **159.180** | **85.400** | **73.780** | **40.789.879.523** | **22.041.388.955** |

Ogni percorso riceve 896 risultati, 256 della generazione comune e 320 per ciascuna delle due successive. Delle 1.792 attribuzioni, 320 riutilizzano una partita comune. A livello di singola ricerca il costo fisico conta la fonte una volta sola. Per ciascun conto individuale si addebitano tutte le risposte usate, comprese quelle riutilizzate. I riepiloghi per candidato sono nel [dettaglio](DETTAGLIO.md).

| Fase | Calendario | Partite | Registri di ricerca | Coda | Risultati tecnici |
|---|---|---|---|---|---|
| G1 | [ID](G1/calendario.json) | [PGN](G1/partite.pgn.gz) | [8 lotti](G1/uci) | [Eventi](G1/eventi.jsonl.gz) · [Tempi](G1/simultaneita.json) | [Azioni](G1/profili.json) · [Mosse](G1/diversita.json) · [Coerenza](G1/coerenza.json) |
| G2 | [ID](G2/calendario.json) | [PGN](G2/partite.pgn.gz) | [18 lotti](G2/uci) | [Eventi](G2/eventi.jsonl.gz) · [Tempi](G2/simultaneita.json) | [Azioni](G2/profili.json) · [Mosse](G2/diversita.json) · [Coerenza](G2/coerenza.json) |
| G3 | [ID](G3/calendario.json) | [PGN](G3/partite.pgn.gz) | [20 lotti](G3/uci) | [Eventi](G3/eventi.jsonl.gz) · [Tempi](G3/simultaneita.json) | [Azioni](G3/profili.json) · [Mosse](G3/diversita.json) · [Coerenza](G3/coerenza.json) |

Ogni lotto gzip contiene 32 partite, una per riga JSON. La generazione e il tag PGN Round identificano la riga del calendario. In `replies` si trovano storia, FEN, opzioni, credito prima e dopo, comando, risposta UCI, livello utile, azione effettiva, mossa e nodi. La traccia dei modelli riporta segnali e uscite. In `tempi` allo stesso indice si leggono sessione, inizio e fine. Un quarto elemento indica l’ID della partita fonte nello stesso lotto o in un altro lotto della generazione, alla stessa semimossa.

Ogni fase ha raggiunto 12 partite e 12 ricerche simultanee. Dopo le prime 12 assegnazioni di ogni fase si registrano rispettivamente 244, 564 e 628 ricambi immediati. In 97.649 confronti con il primo elemento della stessa storia, azione e credito, coincidono mosse, livelli e nodi. Nessuna anomalia, interruzione, vittoria tecnica o sostituzione di radice. Un solo avvio del comando ha consumato **2.459,669 secondi su 7.200**.

## Verifiche dopo la chiusura

Il [registro offline](offline.log) documenta il ricalcolo del commit di esportazione in una copia pulita, priva della cartella di compilazione. Il banco ha ricostruito il campione dai dati di studio e le aperture dal catalogo, rigenerato le mutazioni e rigiocato le partite con l’arbitro. Il controllo include legalità, esiti PGN, turni, riusi, metriche, classifiche e file di scambio. Le istruzioni per la ripetizione sono in [INTERFACCIA.md](INTERFACCIA.md).

Il [riscontro autonomo](riscontro.mjs) richiede solo Node e la cartella di questa prova. Usa gli ingressi già estratti e ricostruisce modifiche, firme, uscite attese ai confini del credito, classifiche e finalisti incrociando PGN e UCI. La convalida integrale della legalità è affidata al primo controllo. L’uscita deve coincidere con [riscontro.json](riscontro.json). Il [generatore delle tabelle](dettaglio.mjs) confronta anche tabella e figura con i dati archiviati.

```powershell
node ricerca/auto11/avvia.mjs verifica
node ricerca/runs/AUTO-11/riscontro.mjs
node ricerca/runs/AUTO-11/dettaglio.mjs
```
