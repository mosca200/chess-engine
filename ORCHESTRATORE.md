# P04-02 · Selezione del bonus per i pedoni passati

**Sei lo sviluppatore.** Esegui una sola prova sequenziale a colori invertiti fra i due motori congelati. Pubblica il risultato e fermati per il riesame.

Ho ammesso tecnicamente [P02-06](https://github.com/mosca200/chess-engine/blob/725989fa4c186de8233af06cb2c313814526d983/ricerca/runs/P02-06/RAPPORTO.md). Nel pilota il candidato ha ottenuto 70,5 punti su 128 e a visite fisse ha impiegato lo 0,1164% di tempo in più. L’intervallo al 95% comprende il 50%. Riparti da zero, senza riutilizzare i risultati del pilota.

## Due versioni dello stesso motore

| Ruolo | Commit | SHA-256 Release di motore.exe |
|---|---|---|
| Candidato con il bonus | [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983) | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Riferimento senza il bonus | [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7) | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |

Aggiornati da GitHub e preserva il lavoro locale. Crea `esperimenti/p04-02` da `origin/main` al commit di questo mandato. **Solo sul ramo sperimentale** incorpora la consegna con `git merge --no-ff --no-edit 725989fa4c186de8233af06cb2c313814526d983`. Verifica che il mandato resti invariato. Mantieni intatti C++, pesi, test e archivi. Riusa i binari se le impronte coincidono, altrimenti ricompila i due commit in copie separate. Adatta solo gli strumenti necessari alla selezione.

## Aperture indipendenti

Prima di giocare registra in Git il piano, il PGN ordinato e le impronte. Prepara 320 linee da [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32), file da `a.tsv` a `e.tsv` della revisione indicata. Conserva provenienza, ECO, nome e mosse di ciascuna linea.

- Usa le linee complete di 5–26 semimosse. Come famiglia prendi il nome prima dei due punti, normalizza grafia, accenti e punteggiatura e raggruppa le varianti della stessa famiglia. Escludi le famiglie del pilota e quelle note di P02-02. Elimina linee illegali, terminali e posizioni finali duplicate, trasposte o simmetriche, anche rispetto alle radici storiche.
- Mescola con il seme `54002` prima della selezione, massimo 24 linee per famiglia. Se mancano linee idonee completa con le restanti lunghezze da 4 semimosse in su, con gli stessi filtri. Alterna le famiglie per quanto possibile e congela l’ordine prima del primo incontro. Nessun filtro sulle valutazioni o sugli esiti dei motori.

## Un solo test con arresto prefissato

Riprendi la configurazione del [pilota](https://github.com/mosca200/chess-engine/blob/725989fa4c186de8233af06cb2c313814526d983/ricerca/runs/P02-06/pilota.json). Arbitro fastchess v1.8.3-alpha con la stessa impronta. Candidato per primo, PVS su entrambi, un thread, TT da 120 MiB, 2 secondi + 20 ms per mossa. Una partita alla volta. Ogni apertura si gioca due volte scambiando i colori.

Per la selezione usa il [test sequenziale di fastchess](https://github.com/Disservin/fastchess/blob/v1.8.3-alpha/man.md) con queste opzioni al posto dei corrispondenti parametri del pilota.

```text
-rounds 320 -games 2 -concurrency 1 -report penta=true -ratinginterval 2
-sprt elo0=0 elo1=30 alpha=0.05 beta=0.05 model=logistic
```

Il test confronta due ipotesi fissate in anticipo, parità e vantaggio di 30 Elo del candidato. Il valore di 30 Elo non è una stima del pilota. I due rischi nominali valgono il 5% ciascuno. Verifica sui cinque esiti per coppia, secondo il [calcolo dell’arbitro](https://github.com/Disservin/fastchess/blob/v1.8.3-alpha/app/src/matchmaking/sprt/sprt.cpp), il logaritmo del rapporto di verosimiglianza (LLR) dal lato candidato. Decidi al primo limite raggiunto su coppie complete, prima degli arrotondamenti.

- LLR ≥ ln(19) → selezione positiva.
- LLR ≤ −ln(19) → selezione negativa.
- Nessun limite raggiunto entro 320 coppie, al massimo 640 partite → inconcludente. Nessuna estensione o seconda serie.

Controlla identità dei processi, colori, mosse, orologi e risultati dai PGN e dai log. Per illegalità, crash, perdita per tempo o coppia incompleta conserva i dati e segnala il problema. Nessuna sostituzione o promozione automatica.

## Consegna

In `ricerca/runs/P04-02/` salva piano, comandi, ambiente, aperture, hash, PGN, eventi, log compressi e ricalcolo offline. Riporta vittorie, patte, sconfitte, punti, distribuzione pentanomiale, andamento del LLR, motivo di arresto, durata e limiti dovuti a famiglie correlate. Aggiorna guida e stato. Pubblica sul solo **`origin/esperimenti/p04-02`** senza forzare, anche se l’esito è negativo o inconcludente. Verifica il commit remoto e restituisci il link con il verdetto. **Fermati.** Lascia `main` e la decisione finale all’orchestratore.
