# AUTO-09 · Archivio, spesa e riproduzione

[Rapporto](RAPPORTO.md) · [Piano e comandi](PIANO.md) · [Decisione automatica](esito.json) · [Manifesto SHA-256](SHA256SUMS)

## Cronologia

| Passaggio | Commit | Contenuto |
|---|---|---|
| Mandato su main | [cd9e5fa](https://github.com/mosca200/chess-engine/commit/cd9e5fa9e40bd26c0086c860ca333ffcc6dde5dc) | [ORCHESTRATORE.md](../../../ORCHESTRATORE.md) |
| Integrazione isolata | [314a7b2](https://github.com/mosca200/chess-engine/commit/314a7b204cbb60e3d48c78ce6753b86c70475bbc) | Secondo genitore [AUTO-08](https://github.com/mosca200/chess-engine/commit/6aeeb8c21b624a6a6526379f1e2fabc110c82b14), mandato invariato |
| Prima delle misure | [6df7f07](https://github.com/mosca200/chess-engine/commit/6df7f075670dfcef024441fa5729ad304a4eb61b) | [Codice](../../auto09) e [29 test superati](test.log) |
| Piano e impronte | [69131b2](https://github.com/mosca200/chess-engine/commit/69131b2abb45e2a7eb9246baf4a2c799c3ce3897) | [Piano macchina](piano.json), semi e limiti |
| Prima del gioco | [8cbbac0](https://github.com/mosca200/chess-engine/commit/8cbbac0e814a65703d5c624f809d00456f8e71ee) | [R34 e tabella M](strategie.json), [esclusioni](controlli.json), [aperture e riserve](aperture.json.gz), [ordine di gioco](calendario.json) |
| Chiusura | [3bdb68c](https://github.com/mosca200/chess-engine/commit/3bdb68c901b54b05100af00ef73edf545370ed57) | Registri completi e [riscontro indipendente](riscontro.json) |

L'impronta SHA-256 del piano è `5521a319a7883a2ebc34217aee2b4ece4c0a1b48c2bca4bf6d8ee83f1f810d45`. Il [controllo di provenienza](../../auto09/piano.mjs) verifica il manifesto e il piano precedenti, il codice, i due eseguibili, l'interprete, il modello A e i pesi C. Nessuna modifica a motore, interprete o archivi precedenti.

La ricostruzione delle [esclusioni](APERTURE.md) arriva a 759.132 orbite storiche includendo le 1.536 partite di AUTO-08. Le 144 radici e le 144 riserve di AUTO-09 sono tutte distinte, senza sovrapposizioni con storico o prefissi nuovi. Si sono usate 24 famiglie note, otto da ciascuna delle tre fonti ammesse, senza impiegare le nove inedite. Nessuna sostituzione.

## Registri e costi

- Il [PGN compresso](partite.pgn.gz) comprende 1.728 partite. La riga del [calendario](calendario.json) con ID pari al tag Round specifica radice, famiglia, blocco e orientamento.
- I [54 lotti UCI](uci) contengono 32 partite ciascuno in ordine di ID, una per riga JSON compressa con gzip. Il nome del lotto indica il primo ID. Per ogni turno si leggono in `replies` storia completa, FEN, giocatore, modalità, eventuale estrazione, opzioni, risposta, mossa, nodi, saldi e traccia di A. In `tempi` si trovano sessione, inizio e fine. Il quarto campo, se presente, rimanda alla partita fonte allo stesso indice.
- Il [registro di coda](eventi.jsonl.gz) contiene gli avvii dei processi, gli ID assegnati e le impronte delle chiusure. Il [controllo della simultaneità](simultaneita.json) ha registrato dodici partite e dodici ricerche simultanee, 1.716 riassegnazioni immediate e almeno 1.330,889 secondi di sovrapposizione a dodici ricerche fisiche. L'intervallo mediano fra fine dell'ultimo turno e invio o riuso del primo della partita successiva è 31,65 ms, il massimo 91,95 ms.
- I [288 flussi di M](flussi.json) conservano il prefisso più lungo per radice e colore, l'impronta delle estrazioni e la lunghezza contro ciascun avversario. Ogni prefisso comune coincide. I [conteggi per fascia e giocatore](confronto.json) comprendono anche il credito d'ingresso e il credito residuo.

| Giocatore | Turni | Riusi | Ricerche | Nodi addebitati | Nodi fisici | Nodi/turno | Credito residuo |
|---|---:|---:|---:|---:|---:|---:|---:|
| R34 | 47.513 | 18.075 | 29.438 | 12.111.759.216 | 7.624.296.802 | 254.914,6 | 343.488.656 |
| A | 47.737 | 17.827 | 29.910 | 12.149.844.504 | 7.737.768.572 | 254.516,3 | 364.123.624 |
| C | 47.306 | 21.292 | 26.014 | 12.400.210.576 | 6.818.640.528 | 262.127,6 | 773.488 |
| M | 47.704 | 18.349 | 29.355 | 12.153.730.729 | 7.585.432.474 | 254.773,8 | 351.586.647 |
| Totale | 190.260 | 75.543 | 114.717 | 48.815.545.025 | 29.766.138.376 | 256.572,8 | 1.059.972.415 |

I [costi](costi.json) addebitano ogni turno al saldo del giocatore. Le colonne fisiche attribuiscono la spesa alla prima ricerca che ha prodotto la risposta. I riusi sono quindi inclusi nella media per turno e contati una volta sola nella spesa fisica. Il credito residuo è la somma dei saldi finali separati. Vale esattamente il totale accreditato per i turni propri meno i nodi addebitati.

## Controlli incrociati

Il [confronto delle richieste](sequenze.json) ha trovato 105.452 combinazioni distinte di storia completa, modalità e credito. Ha confrontato 84.808 risposte con la prima della stessa combinazione, di cui 75.543 riusi e 9.265 ripetizioni fisiche. La chiave di riuso è più restrittiva e include la politica. Le ricerche controllate concordano su mossa, visite, saldo e righe deterministiche. Nessuna anomalia o vittoria tecnica.

L'[orologio cumulativo](tempi.json) riporta un solo avvio e nessuna pausa. Provenienza, genealogia e calendario hanno richiesto 70,542 secondi. Il torneo, compresa la verifica dei registri, ha richiesto 2.766,611 secondi. Flussi, costi, confronti e decisione hanno richiesto 2,151 secondi. Totale 2.839,304 su 7.200. Le durate individuali delle ricerche si sovrappongono.

## Ricalcolo dopo la chiusura

Il [registro offline](offline.log) documenta il controllo sull'archivio del commit di chiusura in una copia pulita, senza la cartella di compilazione. Il primo comando richiede Node 24 e chess.js del laboratorio. Rigioca ogni partita da principio, verifica legalità, arbitro, PGN, scelte, modello di A, estrazioni e credito, poi confronta i file rigenerati e la decisione con l'archivio.

```powershell
node ricerca/auto09/avvia.mjs verifica
node ricerca/runs/AUTO-09/riscontro.mjs
node ricerca/runs/AUTO-09/grafici.mjs
```

Il secondo comando esegue un [controllo separato](riscontro.mjs) con la sola libreria standard di Node. Incrocia SAN e UCI, ricostruisce il contatore delle cinquanta mosse e le estrazioni di M, legge la spesa e le decisioni dai registri e ricalcola punti, intervalli e minimo con istogrammi di mezzi punti. L'uscita deve coincidere con [riscontro.json](riscontro.json). Il terzo comando confronta le figure del rapporto con i valori in [esito.json](esito.json) e [famiglie.json](famiglie.json).
