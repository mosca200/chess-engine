# AUTO-10 · Archivio e verifiche

[Rapporto](RAPPORTO.md) · [Piano e comandi](PIANO.md) · [Decisione](esito.json) · [Manifesto SHA-256](SHA256SUMS)

## Cronologia

| Passaggio | Commit | Contenuto |
|---|---|---|
| Mandato su main | [7f95a62](https://github.com/mosca200/chess-engine/commit/7f95a62c3c314e4cd3e3c79af9d193af8c466176) | [ORCHESTRATORE.md](../../../ORCHESTRATORE.md) |
| Integrazione isolata | [135da1a](https://github.com/mosca200/chess-engine/commit/135da1afccb8719a310e1f65c6652b0ade09a2dd) | Secondo genitore [AUTO-09](https://github.com/mosca200/chess-engine/commit/3ff63af77444a2ec7d054e7d9d7c2895502a4012), mandato invariato |
| Prima delle misure | [2783eb8](https://github.com/mosca200/chess-engine/commit/2783eb847ac042ae676c530eb6e9f0519d5bf137) | [Codice](../../auto10), [protocollo](PIANO.md), [30 test superati](test.log) |
| Piano e impronte | [bf07405](https://github.com/mosca200/chess-engine/commit/bf07405ea599dc387f358e4b99539cfc4956f7f4) | [Piano macchina](piano.json), semi e limiti |
| Prima del gioco | [6918c77](https://github.com/mosca200/chess-engine/commit/6918c7736d1fbf569f365657a042f3d4a46a8350) | [Ingressi ordinati e decisioni](input.json.gz), [tabella](strategie.json), [modelli](modelli), [parità](parita.json), [flussi](coordinate.json), [controlli](controlli.json), [aperture e riserve](aperture.json.gz), [calendario](calendario.json) |
| Chiusura | [33e6fda](https://github.com/mosca200/chess-engine/commit/33e6fda4d0023a8b55aa29be5eb49d39b980cfb5) | Registri completi, spesa, intervalli e verdetto automatico |

Il piano ha impronta SHA-256 `66649034e641f1161a11588775d3a5c365205fd421c833f44679be47c2f182eb`. Il [controllo di provenienza](../../auto10/piano.mjs) attraversa i piani precedenti, verifica il manifesto di AUTO-09, i binari, i pesi e il modello di A. Le impronte dei processi di gioco sono anche nel [contesto del torneo](simultaneita.json). Motore e archivi precedenti invariati.

### Ingressi, modelli e aperture

Il campione contiene le 5.330 occorrenze utili delle 5.920 storie di studio. Per ogni ingresso, il modello di A a prezzo 32 e i tre modelli costanti a prezzo 1 sono stati controllati contro il binario C++20 con `--forecast`. Il file [parita.json](parita.json) conserva i dodici saldi, le impronte delle richieste e delle 63.960 risposte per ciascun modello. Tutti i 255.840 confronti delle sei uscite intere e della scelta coincidono. I conteggi per fascia corrispondono alla [tabella di riscontro](STRATEGIE.md).

Le [esclusioni](APERTURE.md) coprono 821.974 orbite storiche. L’aggiornamento comprende le 1.728 partite di AUTO-09 con 190.260 semimosse fuori libro. Le 144 titolari e le 144 riserve di AUTO-10 sono distinte e disgiunte dallo storico e dai 946 prefissi nuovi. I prefissi evitano le 1.628 radici storiche protette. Nessuna sovrapposizione con famiglie di studio o con le nove inedite. Nessuna sostituzione.

## Come leggere un turno

Il tag Round del [PGN](partite.pgn.gz) è l’ID del [calendario](calendario.json). I [45 lotti UCI](uci) contengono 32 partite ciascuno, in ordine di ID, una per riga JSON compressa con gzip. Il nome del lotto indica il primo ID.

- In `replies`, `engine` identifica il giocatore, `tipo` l’interfaccia A o C e `processo` l’istanza A, C, K0, K1 o K2. La richiesta include storia completa, FEN, opzioni, credito prima dell’accredito e politica. Il modello effettivo è l’impronta in `modello[processo]` della partita. L’opzione `--allocate` è comune ad A e ai tre modelli di B.
- Per B, `estrazione` riporta indice a base zero, fascia e richiesta. La replica, il numero di apertura, il colore e il turno proprio individuano l’estrazione. `utile` è il primo livello idoneo oppure `null`. `effettiva` vale 0 per l’arresto, 1 per la prosecuzione ordinaria e 2 per l’estensione. Le righe UCI originali sono in `lines`. Per A e B, `traccia` include anche i segnali della posizione vera e le uscite del modello scelto.
- In `tempi`, allo stesso indice si leggono sessione, inizio e fine in nanosecondi. Se presente, il quarto elemento è l’ID della partita fonte allo stesso indice. L’impronta della richiesta lega fra l’altro opzioni, storia, modalità, saldo, processo logico e modello. Le risposte riusate coincidono con quelle della fonte, salvata prima del riuso.

Il [controllo dei flussi](flussi.json) conta 65.490 sorteggi, uno per turno proprio di B. Le 576 sequenze hanno 38.080 coordinate distinte e 27.410 indici confrontati fra avversari. I prefissi comuni coincidono. In 6.360 turni manca il punto utile e il limite rimane ordinario. In 6.198 di questi turni la richiesta era un arresto o un’estensione, nei restanti 162 era già ordinaria. Il [dettaglio per modello](DETTAGLIO.md#dalla-richiesta-di-b-allazione-effettiva) separa richieste e azioni effettive.

La [verifica di coerenza](coerenza.json) raggruppa i 163.714 turni per storia, azione effettiva e credito. Si ottengono 116.362 gruppi e 47.352 confronti con il primo elemento del gruppo. In 7.554 confronti le fonti fisiche dei due elementi sono diverse, anche quando una delle due risposte è stata riusata. Questa cifra conta confronti, con possibili fonti ripetute. Le verifiche comprendono 3.197 confronti fra A e B1 e 2.012 fra A e B2 con fonti diverse. Stessa mossa, punto utile, livelli, punteggi e nodi in tutti i casi.

## Costi e simultaneità

| Giocatore | Turni | Riusi | Ricerche | Nodi addebitati | Nodi fisici | Nodi/turno | Credito residuo |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 48.733 | 16.261 | 32.472 | 12.380.626.370 | 8.386.532.973 | 254.050,16 | 394.437.182 |
| B1 | 33.220 | 6.187 | 27.033 | 8.437.890.878 | 6.940.269.905 | 254.000,33 | 270.532.802 |
| B2 | 32.270 | 6.472 | 25.798 | 8.192.712.144 | 6.615.288.965 | 253.880,14 | 266.674.736 |
| C | 49.491 | 15.070 | 34.421 | 12.971.058.267 | 9.020.548.187 | 262.089,23 | 2.710.437 |
| Totale | 163.714 | 43.990 | 119.724 | 41.982.287.659 | 30.962.640.030 | 256.436,76 | 934.355.157 |

I [costi](costi.json) addebitano ogni turno, inclusi i riusi. Le colonne fisiche contano solo le fonti originali. Il credito residuo è la somma dei saldi finali separati. A ogni turno è stata controllata l’identità fra saldo e accrediti cumulati meno i nodi effettivi. Per le frequenze delle azioni valgono le decisioni in [confronto.json](confronto.json). Nei costi i contatori di risparmio ed estensione descrivono invece i nodi effettivamente sotto o sopra la quota.

Gli [eventi](eventi.jsonl.gz) registrano le prime 12 assegnazioni e 1.428 ricambi immediati nella stessa transizione di coda. La [simultaneità](simultaneita.json) raggiunge 12 partite e 12 ricerche sovrapposte, con almeno 1.526,745 secondi a dodici ricerche nella finestra osservata. Tra fine e inizio sullo stesso flusso la mediana è 29,817 ms e il massimo 119,577 ms. Nessuna vittoria tecnica.

L’[orologio](tempi.json) riporta una sola sessione, senza pause o riavvii. Provenienza, costruzione di B e parità hanno richiesto 3,614 secondi, esclusioni e calendario 94,291, torneo e registri 2.862,720, controlli finali e decisione 2,111. Totale **2.962,736 secondi su 7.200**. Le durate individuali delle ricerche si sovrappongono.

## Ricalcolo dopo la chiusura

Dalla radice del ramo sperimentale, con Node 24.19.0 e chess.js 1.4.0 in `laboratorio/tattica/node_modules` per il primo comando.

```powershell
node ricerca/auto10/avvia.mjs verifica
node ricerca/runs/AUTO-10/riscontro.mjs
node ricerca/runs/AUTO-10/dettaglio.mjs
node ricerca/runs/AUTO-10/grafici.mjs
```

Il [registro offline](offline.log) documenta la verifica del commit di chiusura in una copia pulita senza cartella di compilazione. Il primo comando ricostruisce gli ingressi, le risposte attese del controllo di parità e le aperture. Rigioca ogni partita, verifica legalità, arbitro, richieste, PGN, decisioni, saldi, risultati e intervalli. Non avvia i motori.

Gli altri comandi usano solo la libreria standard di Node. Il [controllo separato](riscontro.mjs) rilegge gli ingressi e il modello congelati di AUTO-03 e usa i registri di AUTO-10 senza importare il banco. Ricostruisce segnali, decisioni, sorteggi, saldi, riusi, punteggi e intervalli. L’uscita deve coincidere con [riscontro.json](riscontro.json). Gli ultimi due comandi verificano le [tabelle](dettaglio.mjs) e le [figure](grafici.mjs) del rapporto.
