# P04-04 · Replica indipendente del bonus per i pedoni passati

**Sei lo sviluppatore.** Gioca una sola serie di **288 coppie, 576 partite** su nuove aperture. Misura se il vantaggio si ripete a motori e cadenza invariati. Pubblica i risultati sul ramo sperimentale e fermati per il riesame.

Ho approvato la [conferma P04-03](https://github.com/mosca200/chess-engine/blob/7d3da6b0f10e9649154258d7e35f15510f2119e2/ricerca/runs/P04-03/RAPPORTO.md). Il candidato ha ottenuto 318,5 punti su 576 con intervallo al 95% da 51,823% a 58,420%. La replica ha un verdetto proprio. Riparti da zero ed escludi dal calcolo ogni partita precedente.

## Due versioni dello stesso motore

| Ruolo | Commit | SHA-256 Release di motore.exe |
|---|---|---|
| Candidato con il bonus | [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983) | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Riferimento senza il bonus | [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7) | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |

Aggiornati da GitHub e preserva il lavoro locale. Crea `esperimenti/p04-04` da `origin/main` al commit di questo mandato. **Solo sul ramo sperimentale** esegui `git merge --no-ff --no-edit 7d3da6b0f10e9649154258d7e35f15510f2119e2`. Verifica che il mandato resti invariato. Mantieni intatti motori, pesi, test e archivi precedenti. Riusa i binari se le impronte coincidono, altrimenti ricompila i due commit in copie separate. Riusa gli strumenti di `ricerca/conferma/` e limita le modifiche a quanto serve per questa replica.

## Aperture indipendenti

Usa il catalogo in `ricerca/runs/P04-02/fonte/` e la classificazione di `ricerca/selezione/famiglie.mjs`. Prepara **32 aperture per ciascuna delle 9 famiglie** seguenti, elencate nell’ordine da usare per il calcolo statistico.

```text
australiandefense  barnesdefense  basqueopening
clemenzopening  durasgambit  eastindiandefense
goldsmithdefense  montevideodefense  zukertortdefense
```

- Riprendi la procedura di P04-03. Usa il prefisso di catalogo più lungo applicabile e distingui le mosse aggiunte. Costruisci linee plausibili di 10, 12 o 14 semimosse totali, diversificando le diramazioni prima delle ultime due semimosse. Nessun filtro basato su valutazioni, partite di prova o risultati dei motori.
- Conserva tutte le esclusioni storiche della conferma, incluso l’intero calendario P04-02. Aggiungi le 12 famiglie, i prefissi, le radici e le posizioni incontrate nelle 576 partite di P04-03. Verifica la separazione delle nuove radici dallo storico e dalle continuazioni di addestramento. Scarta linee illegali o terminali, radici duplicate, trasposizioni e simmetrie anche rispetto alle posizioni intermedie delle altre linee.
- Usa il seme `54004` e la stessa procedura di mescolamento della conferma. Forma 32 blocchi da 9 aperture, una per famiglia in ciascun blocco. Prima di giocare registra in un commit piano, generatore, verifiche di separazione, calendario PGN ordinato, comandi, ambiente, impronte e procedura statistica.

## Una sola serie a numerosità fissa

Riprendi il [comando di P04-03](https://github.com/mosca200/chess-engine/blob/7d3da6b0f10e9649154258d7e35f15510f2119e2/ricerca/runs/P04-03/serie.json) con il nuovo calendario e `-event P04-04`. Stessa macchina, fastchess v1.8.3-alpha con la stessa impronta, candidato per primo, PVS su entrambi, un thread e TT da 120 MiB per motore, 2 secondi + 20 ms per mossa. Gioca ogni apertura due volte scambiando i colori. Mantieni `-rounds 288 -games 2 -concurrency 1` senza SPRT.

Nessun arresto basato sul punteggio, estensione, sostituzione o seconda serie. Verifica dai PGN, eventi e log l’identità dei processi, gli orologi, le mosse, i colori e i risultati. In caso di illegalità, crash, perdita per tempo, coppia incompleta o altra anomalia grave, conserva le evidenze e dichiara la replica tecnicamente non valida.

## Decisione prefissata

Calcola la percentuale di punti del candidato come `100 × (vittorie + 0,5 × patte) / 576`. Stima l’intervallo al 95% con bootstrap per famiglia. Usa Mulberry32 con seme `54044` e genera 10.000 campioni. Per ciascuno estrai 9 famiglie con reinserimento dall’elenco sopra. Ogni estrazione include tutte le 32 coppie della famiglia con entrambi i colori, contando le ripetizioni. Ordina i totali in mezzi punti e usa i ranghi 250 e 9.750 contando da uno, senza interpolazione.

Decidi a serie completa e valida prima di arrotondare. Se l’intervallo è degenere, esito **inconcludente**. Altrimenti la replica è **positiva** se il limite inferiore supera il 50%, **negativa** se il superiore è sotto il 50%, **inconcludente** negli altri casi. Lascia all’orchestratore la decisione sull’integrazione in `main`.

## Consegna

In `ricerca/runs/P04-04/` conserva piano, comandi, ambiente, aperture, impronte, PGN, eventi e log compressi. Documenta il ricalcolo offline e i controlli mirati sugli adattamenti. Riporta avversari e versioni, vittorie, patte, sconfitte, punti complessivi, per colore e per famiglia, intervallo, verdetto, durata e anomalie. Indica i limiti dovuti alla cadenza breve e alle sole nove famiglie laterali. Aggiorna guida e stato.

Pubblica soltanto su **`origin/esperimenti/p04-04`** senza forzare, qualunque sia l’esito. Verifica il commit remoto e restituisci il link al rapporto con il verdetto.
