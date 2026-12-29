# P02-02 · Qualità delle mosse a tempo uguale

**Sei lo sviluppatore.** Implementa ed esegui il confronto fra `SogliaConferma` e `PVS`. Misura quando una scelta diversa aiuta, quando danneggia e quali errori sono comuni. Pubblica la consegna e fermati per il riesame.

Ho approvato e integrato [P01-03](ricerca/runs/20261229T162304625Z-P01-03/RAPPORTO.md). Usa per tutti i ruoli lo stesso `motore.exe` Release di [bd21237](https://github.com/mosca200/chess-engine/commit/bd21237932581b11d9f78e8bf897590e561b46ab), SHA-256 `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c`.

## Campione di sviluppo

Aggiornati da GitHub, preserva il lavoro locale e crea `esperimenti/p02-02` da `origin/main` al commit del mandato. Aggiungi solo gli strumenti necessari alla prova. Riusa [sessione UCI](ricerca/banco/sessione.mjs), [lettura delle risposte](ricerca/banco/risposta.mjs) e [simmetrie](ricerca/replica/simmetrie.mjs). Mantieni invariati motore, banco storico, archivi e questo file.

Prima dell’estrazione registra in Git il piano con semi, aperture, esclusioni, rimpiazzi e ordine delle prove. Congela campione e calendario prima del confronto. In ciascun gruppo usa 100 radici col Bianco al tratto e 100 col Nero, almeno due scelte legali, una radice per partita.

- **200 mediogiochi ordinari.** Prepara aperture variate di almeno 20 famiglie, massimo 10 radici per famiglia. Prosegui con `AlphaBeta` a 4.096 nodi per mossa. Preleva tra la 24ª e la 40ª semimossa, fuori scacco e con almeno 16 pezzi. Conserva la storia completa. Evita selezioni basate su valutazione o disaccordo.
- **200 tattiche nuove.** Campiona dalle righe dati 32.769–82.731 del [prefisso Lichess locale](ricerca/replica/dati/fonte.json). Come in [campione.mjs](ricerca/replica/campione.mjs), applica la prima mossa alla FEN per ottenere la radice. Conserva il prefisso disponibile e nascondi la soluzione durante la ricerca.

Registra partita e famiglia se nota. Escludi terminali, duplicati, trasposizioni e simmetrie ammesse fra le 400 radici e rispetto ai campioni del laboratorio, di sviluppo e di T03-03. Segnala i limiti della storia disponibile.

## Una sola acquisizione

Stessa macchina, un thread, TT da 120 MiB, una ricerca alla volta. Alterna `SearchMode` con riuso difese, tracce e profilo spenti. Riscalda su posizioni esterne.

| Comando | Coppie per radice | Scopo |
|---|---:|---|
| `go nodes 65536` | 1 | Diagnosi iniziale a visite uguali |
| `go movetime 50` | 2 | Misura primaria |
| `go movetime 200` | 2 | Verifica del segno |

Bilancia l’ordine iniziale e invertilo nel secondo giro. Conserva tutte le 4.000 ricerche misurate, incluse riserve e sforamenti. Registra `bestmove` effettiva, ultima profondità completa, visite e tempo esterno da `go` a `bestmove`. Per blocchi, mosse illegali o errori di protocollo ferma la prova e conserva il caso.

## Giudizio sulle scelte

Usa `AlphaBeta` a `go nodes 1048576`. Per ogni radice trova una mossa di riferimento con una ricerca libera. Poi forza ogni mossa distinta proposta dai due metodi e dal riferimento, aggiungendola alla stessa storia con `position … moves`. Una ricerca pulita allo stesso budget per figlio, riutilizzabile solo per la stessa radice e mossa. Al massimo 12 ricerche del giudice per radice, inclusa quella libera.

Confronta le mosse alla massima profondità completa comune dei figli interessati. Riporta i valori dalla prospettiva del giocatore alla radice, invertendo il segno. Per le stime richiedi che la profondità, inclusa la mossa forzata, superi quella di entrambi i metodi, altrimenti marca il caso incerto. Rispetta terminali e reclami. Separa esiti certi, giudizi fallibili e accordo con la soluzione tattica. Il giudice condivide il valutatore. Nessuna conversione in punti attesi o Elo.

## Criterio fissato e consegna

- A 50 ms calcola per SogliaConferma il saldo `100 × (favorevoli − sfavorevoli) / 800`. Conta scarti di almeno 50 centipedoni. Un matto favorevole prevale sui punteggi ordinari, che prevalgono su un matto contrario. Valuta la patta a 0 centipedoni. Mosse uguali, stesso esito di matto e scarti minori danno contributo nullo. Conta a parte i confronti incerti, con contributo nullo nel saldo, e mostra gli estremi assegnandoli tutti all’uno o all’altro metodo.
- Calcola l’IC 95% con 10.000 ricampionamenti per famiglia, per partita se ignota, mantenendo unite coppie e repliche. Riporta anche i gruppi separati e i saldi a 200 ms e visite fisse coi rispettivi denominatori. Considera promettente un metodo solo se a 50 ms guadagna almeno una scelta netta ogni 100 coppie, l’IC esclude zero e il saldo resta a suo favore attribuendogli tutti gli incerti come perdite. Richiedi inoltre lo stesso segno a 200 ms. Altrimenti esito inconcludente.
- Conta i casi in cui **entrambi** perdono almeno 100 centipedoni rispetto al riferimento o mancano un matto favorevole. Mostra esempi riproducibili di errori comuni e divergenze, con storia, mosse e giudizi. Distingui osservazioni e ipotesi sulle cause.
- Verifica con test mirati prospettiva, profondità, terminali, duplicati e denominatori. Salva in `ricerca/runs/<id>/` piano, campione, hash, ambiente, comandi, grezzi, rapporto e ricalcolo senza motore. Aggiorna guida e stato. Pubblica anche gli esiti negativi su **`origin/esperimenti/p02-02`** senza forzare. Verifica l’hash remoto e restituisci il link al commit e i risultati essenziali. **Fermati.** Lascia all’orchestratore il riesame e l’integrazione in `main`.
