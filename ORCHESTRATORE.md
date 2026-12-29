# P04-03 · Conferma del bonus per i pedoni passati

**Sei lo sviluppatore.** Prepara e gioca una sola serie di **288 coppie, 576 partite**. Misura se il candidato supera il 50% dei punti su famiglie di aperture nuove. Pubblica la consegna sul ramo sperimentale e fermati per il riesame.

Ho approvato la [selezione P04-02](https://github.com/mosca200/chess-engine/blob/d7a6240fe0bc29857e6c28421fcbb14e2e3616b6/ricerca/runs/P04-02/RAPPORTO.md). Alla 89ª coppia il candidato ha superato per la prima volta il limite positivo con 102,5 punti su 178. La conferma parte da zero. Escludi tutti i risultati precedenti.

## Due versioni dello stesso motore

| Ruolo | Commit | SHA-256 Release di motore.exe |
|---|---|---|
| Candidato con il bonus | [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983) | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Riferimento senza il bonus | [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7) | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |

Aggiornati da GitHub e preserva il lavoro locale. Crea `esperimenti/p04-03` da `origin/main` al commit di questo mandato. **Solo sul ramo sperimentale** esegui `git merge --no-ff --no-edit d7a6240fe0bc29857e6c28421fcbb14e2e3616b6`. Mantieni invariati mandato, motori, pesi, test esistenti e archivi precedenti. Riusa i binari verificandone le impronte oppure ricompila i due commit in copie separate. Riusa il verificatore delle partite e limita le aggiunte agli strumenti necessari per questa conferma.

## Campione da congelare prima di giocare

Usa i prefissi del catalogo già archiviato in `ricerca/runs/P04-02/fonte/` e le chiavi di `ricerca/selezione/famiglie.mjs`. Prepara **24 aperture per ciascuna delle 12 famiglie** seguenti.

```text
anderssensopening  carrdefense  waredefense  saragossaopening
valenciaopening  wadedefense  canardopening  palefaceattack
dorydefense  gunderamdefense  laskersimulspecial  lemmingdefense
```

- I prefissi sono brevi. Completa ciascuno con continuazioni plausibili e diversificate fino a 10–14 semimosse totali, usando più diramazioni per famiglia. Distingui nel materiale pubblicato il prefisso originale dalle mosse aggiunte. Documenta fonte, ECO, nome, regola di generazione e filtri. Nessuna scelta basata su valutazioni, partite di prova o risultati dei motori.
- Verifica la famiglia sul prefisso di catalogo più lungo applicabile. Escludi le famiglie note di P02-02, quelle del pilota e **tutto** il calendario P04-02, comprese le linee mai giocate. Scarta linee illegali o terminali e radici duplicate, trasposte o equivalenti per simmetria anche rispetto agli archivi storici. Escludi le radici incontrate in eventuali continuazioni di addestramento.
- Alterna le famiglie in 24 blocchi da 12, una linea per famiglia in ciascun blocco. Usa il seme `54003` per mescolare linee e ordine delle famiglie. Prima della prima partita registra in un commit piano, generatore, verifiche di separazione, PGN ordinato, comandi, impronte e procedura statistica riproducibile.

## Serie a numerosità fissa

Riprendi [configurazione e impronte di P04-02](https://github.com/mosca200/chess-engine/blob/d7a6240fe0bc29857e6c28421fcbb14e2e3616b6/ricerca/runs/P04-02/serie.json). Stesso hardware, fastchess v1.8.3-alpha, candidato per primo, PVS su entrambi, un thread e TT da 120 MiB per motore, 2 secondi + 20 ms per mossa. Gioca ogni apertura due volte scambiando i colori.

Imposta `-rounds 288 -games 2 -concurrency 1 -event P04-03` e rimuovi interamente `-sprt` con i suoi parametri. Nessun arresto in base al punteggio, estensione, sostituzione o seconda serie. Verifica dai PGN, eventi e log le identità dei processi, gli orologi, le mosse, i colori e i risultati. In caso di illegalità, crash, perdita per tempo, coppia incompleta o altra anomalia grave, conserva le evidenze e dichiara la prova tecnicamente non valida.

## Un solo criterio di conferma

Calcola il punteggio percentuale del candidato come `100 × (vittorie + 0,5 × patte) / 576`. Stima l’intervallo al 95% con bootstrap per famiglia. Con seme `54033` genera 10.000 campioni, ciascuno estraendo 12 famiglie con reinserimento. Per ogni estrazione includi tutte le 24 coppie della famiglia, con entrambi i colori, contando le ripetizioni. Indica il generatore pseudocasuale e l’ordine iniziale delle chiavi. Ordina i 10.000 punteggi e usa i ranghi 250 e 9.750 contando da uno.

Decidi a serie completa e valida, prima di arrotondare. Se l’intervallo è degenere, esito **inconcludente**. Altrimenti la conferma è **positiva** se il limite inferiore supera il 50%, **negativa** se il superiore è sotto il 50%, **inconcludente** negli altri casi. Nessuna promozione in `main`.

## Consegna

In `ricerca/runs/P04-03/` conserva piano, ambiente, comandi, aperture, hash, PGN, eventi e log compressi, con ricalcolo offline e controlli mirati della nuova analisi. Riporta avversari e versioni, vittorie, patte, sconfitte, punti complessivi, per colore e per famiglia, intervallo, verdetto, durata e anomalie. Spiega quanto le aperture laterali e la cadenza limitano la generalizzazione. Aggiorna guida e stato.

Pubblica soltanto su **`origin/esperimenti/p04-03`** senza forzare, qualunque sia l’esito. Verifica il commit remoto e restituisci link al rapporto e verdetto.
