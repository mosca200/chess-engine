# P02-08 · Matto immediato in quiescenza

**Candidato non ammesso per costo.** A 65.536 nodi il tempo complessivo cresce dell’**11,5028%**, oltre il limite del 10%. Le difese richieste riescono in tutti e tre i casi a profondità 3, in tutti e tre a visite originali e nelle nove ripetizioni a orologio. Suite Release superata. Nessuna seconda variante, promozione o torneo.

[Mandato](https://github.com/mosca200/chess-engine/blob/dd0ae4a4819b99644360700aa4da5cf3bfc4a04b/ORCHESTRATORE.md) · [Candidato](https://github.com/mosca200/chess-engine/commit/c0dea3d00285f7b4999b9bde23cf768794d80028) · [Piano e congelamento](https://github.com/mosca200/chess-engine/commit/5012c542e68ae93ee76ee64e1d82e20abc9bdbaf) · [Dati e analisi](https://github.com/mosca200/chess-engine/commit/8f70e1814afce54c6711772218c24113da23fcbd)

## Tre regressioni note

| Partita | Riferimento a d3 | Candidato a d3 | Candidato a nodi originali | Candidato nei tre giri a orologio |
|---|---|---|---|---|
| 4 | Kf6, +171 cp | Qa5, −147 cp | Qd3, −291 cp a d5 | Qd3, −228 cp a d4 |
| 122 | Qe8, +216 cp | Nf4, −141 cp | Nf3+, −509 cp a d5 | Nf3+, −509 cp a d5 |
| 129 | b7, +386 cp | Qf3, +208 cp | Qf3, +208 cp a d3 | Qf3, +208 cp a d3 |

Il riferimento [5fc9244](https://github.com/mosca200/chess-engine/commit/5fc9244b7bf9d40b176607ae7f0535885868d572) riproduce le tre scelte, i valori e la profondità 3 delle partite a ogni budget. Le [30 ricerche](regressioni.md) distinguono tempi interni ed esterni, visite dell’ultima iterazione completa e lavoro successivo. Nelle partite la decisione era pronta dopo 7.873, 11.083 e 4.447 visite cumulative. Le ulteriori 56.360, 50.137 e 66.024 visite non avevano completato il livello successivo. A parità di orologio cambiano i nodi totali.

**Perché la scelta cambia.** Nelle [tre storie originali](casi.json), dopo la mossa di Andrea, lo scacco e la risposta, il lato al tratto è fuori scacco. Qf5#, Qh6# e Qh3# sono matti senza cattura né promozione alla quarta semimossa. Il riferimento a d3 li esclude dal seguito di quiescenza. Il [riscontro sulle posizioni](riscontro.log) verifica questa condizione. Cambiando solo tale regola, già a d3 le tre decisioni evitano il matto entro due mosse avversarie. L’[analisi indipendente della scacchiera](../../matto/casi.mjs) prova anche i tratti senza scacco e tutte le possibili difese, conservando la storia. Questo isola un limite dell’orizzonte su questi casi. Non garantisce una patta o una vittoria a gioco perfetto.

## Costo e qualità di sviluppo

Sulle [400 posizioni di P02-02](campione.json), due giri con ordine dei motori invertito. PVS, Release, un thread, TT da 120 MiB e diagnostica spenta. I due binari hanno visitato **52.428.800 nodi ciascuno** nel blocco fisso. Da go a bestmove il costo vale `100 × (41.601.820.900 / 37.310.107.400 − 1)` sui nanosecondi totali. Entrambi i giri superano la soglia, rispettivamente +11,5660% e +11,4396%. La misura include l’effetto dell’albero diverso a parità di visite.

A 50 ms la profondità media completa scende da 5,18375 a 5,11250. Nessuna riserva e nessuno sforamento esterno nelle 800 ricerche per motore. Sulle 200 tattiche si passa da 176 a 177 accordi con la prima risposta Lichess in ciascun giro. Una sola posizione recuperata, `0Swc1` con `h5h4` invece di `e5f6`. Nessuna soluzione persa. [Dettaglio](costo.md) · [Righe per radice](ricerche.csv). Sono dati di sviluppo e non misurano il guadagno di forza.

## Correttezza e riproduzione

Il [filtro](../../src/position/legal.cpp) considera le destinazioni di scacco diretto, le partenze che possono scoprire un raggio e i due arrocchi. [Local](../../src/engine/local.cpp) verifica lo scacco sul figlio, cerca una fuga del re e, se manca, controlla tutte le risposte legali. Solo il matto entra nel ciclo ordinario dei figli con la distanza e il budget consueti. Il tempo del filtro rientra nella generazione di quiescenza.

- [14 controlli Release](suite/verifica.json) superati. Il [differenziale](suite/modulo_quiet.log) non rileva scacchi omessi su 274.549 tranquille, fra cui 8.096 scacchi e cinque arrocchi con scacco. L’[oracolo esaustivo](suite/minimax.log) copre 16 foglie mirate, 120 confronti fra cinque modalità con e senza TT e altri 30 sul finale UCI.
- [Attesi aggiornati](regressione.log). La sottopromozione c7c8r vale +524 cp a d1 e matto in due già a d2. Rimane il controllo di tutti i budget intermedi. Per interrompere anche una seconda ricerca PVS con cambio di scelta, il nuovo caso passa da c7c8q a c6d5 ai due livelli, con stop a 15 e 34 visite. Nel caso originale l’oracolo verifica a d4 la prima rivale SogliaU3 c6d5 con limite precedente 924. Nel finale UCI e6f6 è l’unica ottima a d3 e conserva la precedenza a d4 e d5 tra tre mosse a pari merito, inclusa b1b7. Le prime due suite documentano un vecchio atteso incompatibile e un nuovo test inizialmente fermato a d2 anziché d4. [Stesso binario](compilazioni.log) nelle tre build.
- [Piano](piano.json) · [Calendario](calendario.json) · [Ambiente e impronte](congelamento.json) · [Comandi](comandi.md) · [Acquisizione](misure.json) · [Grezzi UCI compressi](misure.jsonl.gz) · [SHA-256](SHA256SUMS) · [Ricalcolo offline](offline.log). Conservate tutte le 3.234 ricerche, comprese le quattro di riscaldamento. Il calcolo del costo esclude riscaldamento e regressioni.
