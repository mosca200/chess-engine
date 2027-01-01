# AUTO-06 · Esecuzione e verifiche

[Rapporto](RAPPORTO.md) · [Piano e ripresa](PIANO.md) · [Impronte del piano](piano.json) · [Tempi](tempi.json) · [Riscontro](riscontro.json) · [SHA-256 della consegna](SHA256SUMS)

## Provenienza e sequenza

| Passaggio | Commit |
|---|---|
| Mandato breve su main | [46aa31f](https://github.com/mosca200/chess-engine/commit/46aa31fe1f09d9788a52deae802578dc4186ef88) |
| Merge sul solo ramo sperimentale di AUTO-05 a 6b45599 | [00d7a68](https://github.com/mosca200/chess-engine/commit/00d7a68c9d308cd23600ed32dee85a8c2ae9295f) |
| Protocollo, test e codice | [f7e9f3a](https://github.com/mosca200/chess-engine/commit/f7e9f3ad870e71098e78d5aa205f35b946b7dbfb) |
| Impronte e semi | [a06e9e6](https://github.com/mosca200/chess-engine/commit/a06e9e6244d1e924c10ac2a67a5c1924fb6dc552) |
| Campioni prima della prima nuova ricerca | [8f04c60](https://github.com/mosca200/chess-engine/commit/8f04c6022b76694e4d436af7a66461f231485d78) |
| Archivio delle misure | [b997eb8](https://github.com/mosca200/chess-engine/commit/b997eb8289a2ac187291f7223ddbbd72ededd141) |

Il comando dalla radice è `node ricerca/auto06/avvia.mjs`. Un solo avvio, nessuna pausa durante le misure. Piano SHA-256 `0425e0300a77cce0d7be6de487e2e066c02749f4fca3e3d44c0c901f733a3253`. Verificati il [piano AUTO-05](../AUTO-05/piano.json) e le 228 impronte elencate, incluso il testo del suo mandato nel commit storico. Verificati anche i registri e le reti effettivamente usati tramite il manifesto di AUTO-05.

La Release di C proviene da `e22deec7f97f349a35d3035d3a855d3a6123278e`. I due binari sono quelli dell'esecuzione AUTO-05 ricontrollati byte per byte tramite SHA-256. Il [piano](piano.json) identifica C.exe, motore.exe, C.pesi e ambiente. Solo la diagnosi delle varianti usa il motore con rete. Nelle tre modalità di studio e nei giudizi profondi è attivo solo C con `--weights ricerca/runs/P03-01/C.pesi`. Un thread per motore, TT da 120 MiB reinizializzata, ponder spento, 12 flussi del banco.

## Tempo e dialoghi

| Fase | Secondi reali |
|---|---:|
| Controlli e campioni con commit locale | 15,125 |
| D1–D6 | 344,994 |
| R6 | 98,482 |
| Scomposizione | 0,076 |
| Studio | 531,944 |
| Margine e chiusura | 0,282 |
| **Totale su 2.400 s** | **990,903** |

I [tempi di parete](tempi.json) sono cumulati. Nella tabella successiva i tempi UCI sono invece somme dei singoli intervalli misurati da go a bestmove, anche simultanei. I costi per blocco riportano anche il tempo interno del motore. Sono misure in parallelo e non consentono confronti di forza a parità di tempo. Ogni blocco contiene i dialoghi in `uci/` e gli esiti per ID in `giudizi.json.gz`.

| Blocco | Tipo | Nuove | Riusi | Nodi | Livelli | Tempo UCI in s | Protezioni |
|---|---|---:|---:|---:|---:|---:|---:|
| [D1](D1/costi.json) | D13-PVS | 384 | 0 | 100663296 | 2381 | 96,291 | 0 |
| [D1](D1/costi.json) | figlio | 286 | 0 | 599785472 | 2083 | 602,216 | 0 |
| [D2](D2/costi.json) | D23-PVS | 384 | 0 | 100663296 | 2321 | 96,147 | 0 |
| [D2](D2/costi.json) | figlio | 308 | 0 | 645922816 | 2224 | 661,544 | 0 |
| [D3](D3/costi.json) | D33-PVS | 382 | 0 | 100139008 | 2327 | 98,131 | 0 |
| [D3](D3/costi.json) | figlio | 300 | 0 | 629145600 | 2194 | 666,523 | 0 |
| [D4](D4/costi.json) | D41-PVS | 384 | 0 | 100663296 | 2543 | 98,452 | 0 |
| [D4](D4/costi.json) | figlio | 184 | 0 | 385875968 | 1491 | 381,206 | 0 |
| [D5](D5/costi.json) | D51-PVS | 384 | 0 | 100663296 | 2423 | 96,265 | 0 |
| [D5](D5/costi.json) | figlio | 254 | 0 | 532676608 | 1885 | 534,287 | 0 |
| [D6](D6/costi.json) | D61-PVS | 367 | 0 | 96206848 | 2319 | 93,099 | 0 |
| [D6](D6/costi.json) | figlio | 164 | 0 | 343932928 | 1295 | 334,892 | 0 |
| [R6](R6/costi.json) | C-PVS | 372 | 0 | 97517568 | 2258 | 99,208 | 0 |
| [R6](R6/costi.json) | D51-PVS | 372 | 0 | 97517568 | 2268 | 91,677 | 0 |
| [R6](R6/costi.json) | C-AlphaBeta | 372 | 0 | 97517568 | 2222 | 98,689 | 0 |
| [R6](R6/costi.json) | C-SogliaConferma | 372 | 0 | 96993536 | 2496 | 97,896 | 2 |
| [R6](R6/costi.json) | figlio | 339 | 2 | 710934528 | 2507 | 714,339 | 0 |
| [studio](studio/costi.json) | C-PVS | 5920 | 0 | 1551641850 | 37571 | 1563,771 | 1 |
| [studio](studio/costi.json) | C-AlphaBeta | 5920 | 0 | 1551641850 | 36846 | 1566,591 | 1 |
| [studio](studio/costi.json) | C-SogliaConferma | 5920 | 0 | 1506635029 | 58416 | 1513,176 | 173 |
| [studio](studio/costi.json) | figlio | 576 | 0 | 1207959552 | 4363 | 1211,660 | 0 |

- 21.533 nuove ricerche alla radice e 2.411 nuovi giudizi profondi, per 10.654.697.481 nodi. Su 2.413 figli conteggiati per storia, nessun terminale immediato. Due giudizi di `R6/13/15` provengono da `D6/1/15` con storia e condizioni identiche, registrati con la fonte. I costi li contano solo in D6.
- Nei sei cicli D sono state riusate a parte 2.285 risposte PVS storiche dei genitori, senza addebitare tempi ricostruiti. Per R6 la risposta storica di R24 serve a convalidare il campione. Tutte le 1.488 scelte alla radice sono nuove.
- Lo studio ha 17.760 nuove scelte e 576 nuovi giudizi, senza prefissi riusati o dati oltre quota. Le 175 risposte di studio sotto quota e le due di R6 sono arrivate al [limite interno di 128 livelli](../../src/engine/types.hpp). In nessuna delle storie coinvolte si è osservata una divergenza. I registri conservano anche gli intervalli aperti di SogliaConferma.
- Non sono stati prodotti un modello, scelte di verifica, una misura isolata del selettore o nuove partite. Si applica l'[arresto per margine insufficiente](esito.json).

## Come verificare

Con Node 24.19 e chess.js 1.4.0 dal lock del progetto, dalla radice del ramo, senza motori, Python o GPU, si possono eseguire i controlli seguenti.

```powershell
node --test --test-reporter=spec ricerca/auto06/*.test.mjs
node ricerca/auto06/avvia.mjs verifica
node ricerca/runs/AUTO-06/riscontro.mjs
```

I [15 test sintetici](test.log) coprono anche un salvataggio bloccato temporaneamente da EPERM e EBUSY, un'interruzione fra risposte e il recupero del temporaneo già sincronizzato. Le 483 richieste simulate su 161 storie vengono completate senza duplicati. Sono verificati anche il conto cumulato dopo una pausa e il blocco al limite.

Il [ricalcolo offline](offline.log) parte dall'archivio in una copia pulita senza `ricerca/build`. Ricostruisce le storie, ripete la selezione di AUTO-05, verifica la legalità e il contenuto dei dialoghi e ricalcola campioni, costi, giudizi e risultati senza invocare motori. Quando presente, viene controllato anche il manifesto della consegna.

Il [riscontro indipendente](riscontro.mjs) usa solo i moduli standard Node. Rilegge richieste, risposte e campioni, controlla il riuso e le visite, riconta i figli e ricalcola i saldi e il margine. Per legalità ed esiti terminali si fa riferimento al primo controllo. L'uscita deve coincidere con [riscontro.json](riscontro.json).
