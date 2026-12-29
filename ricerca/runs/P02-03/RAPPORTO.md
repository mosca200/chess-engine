# P02-03 · Prove concluse nel livello PVS interrotto

**29 dicembre 2026. Segnale non promettente secondo il criterio fissato.** Su 400 posizioni la regola cambia 24 mosse (6%). Il giudice più profondo stima 2 miglioramenti e 1 peggioramento di almeno 50 centipedoni. Gli altri 21 cambi restano sotto soglia. Nessun incerto. Il saldo è **+1 su 400, cioè +0,25 per 100**, anche nello scenario peggiore. Servivano almeno 4 scelte nette e un saldo peggiore positivo. La prova si ferma qui.

| Gruppo | Posizioni | Cambi | Favorevoli | Sfavorevoli | Neutri | Incerti | Saldo |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ordinarie | 200 | 20 | 1 | 1 | 18 | 0 | 0 |
| Tattiche | 200 | 4 | 1 | 0 | 3 | 0 | +1 |

## Quanto conta la prova stretta

In 136 posizioni il budget finisce prima di ottenere il limite superiore della scelta pubblicata A. In altre 240 manca una risposta che alzi il limite inferiore di una rivale. Nei 24 cambi il limite inferiore di B supera strettamente quello superiore di A nello stesso livello d+1. La prova riguarda le due mosse e lascia aperto il confronto con le altre.

- **7 cambi** dipendono dalla sola prova stretta di B. La nuova ricerca si interrompe in tutti e sette. Il guadagno su `O-Alekhine_Defense-6` (+115 cp) e il danno su `O-Kings_Gambit_Accepted-4` (−67 cp) si compensano nel saldo per numero di scelte.
- **17 cambi** hanno già un valore esatto del figlio B. L'unico guadagno sopra soglia è `0UwJ6`, da `g8g6` a `g5g2` (+678 cp). La concordanza con la prima risposta tattica sale da 176 a 177 su 200, senza perdite.

Nel caso sfavorevole, al livello 5 la prova stretta dà almeno +82 cp per `f7f6` contro +72 per `h7h5`. AlphaBeta conferma +83 contro +72 a quel livello. Alla profondità comune 7 stima invece +5 contro +72. Una prova locale corretta può quindi portare a una scelta peggiore più in profondità.

[Dettaglio e graduatoria](risultati.md) · [Tutte le posizioni](posizioni.csv) · [Limiti, finestre, ordine e visite dei cambi](cambi.json)

## Controlli e costo

- [Suite Release](suite/verifica.json) superata, 14 prove. [Sei alberi esaustivi](suite/modulo_evidence.log) con e senza TT, 2.203 budget e 10.828 verifiche dei limiti. Nove [test del banco](test.log) superati. Il controllo PGN e i comandi temporizzati della suite preesistente sono separati dalla misura.
- [Parità](controlli.json) su 400/400 radici e 2.073 livelli completi. Stesse mosse, valori, profondità, contatori e arresto a 65.536 nodi. Profilo e riuso delle difese spenti, un thread, TT da 120 MiB. L'osservatore calcola B nella stessa ricerca, senza visite aggiuntive. Il normale `bestmove` resta A.
- Tempi esterni cumulativi da `go` a `bestmove` di 18,737 s per Stabile e 19,784 s con osservatore (+5,59%). Una sola coppia per posizione, ordine alternato. Nel costo rientrano l'emissione e il trasporto della diagnostica. I tempi sono descrittivi.
- Solo per i cambi, [48 ricerche AlphaBeta della stabile](giudice.jsonl.gz) da 1.048.576 nodi, con storia ricostruita dopo ciascuna mossa. Tutte le stime superano d+1 alla profondità comune includendo la mossa forzata. Un [riscontro aggiuntivo](riscontro.csv) dopo la misura rilegge gli stessi log al livello d+1 e conferma tutte le 65 risposte decisive, senza nuove ricerche.

Campione di sviluppo e stime di un giudice interno. Nessuna conclusione sulla forza in partita. Nessuna modifica alla regola o estensione del campione.

[Mandato 7691ea3](https://github.com/mosca200/chess-engine/blob/7691ea362281238e6a5d494820f3135a00f40487/ORCHESTRATORE.md) · [Codice e piano](https://github.com/mosca200/chess-engine/commit/31bb84428e705cbc75035959a6d722e48648bb26) · [Congelamento](https://github.com/mosca200/chess-engine/commit/a491ea2d5fa94cf7c6659df53974a2c62508baf8) · [Misure PVS](misure.jsonl.gz) · [Ambiente e impronte](piano.json) · [Comandi](comandi.md) · [Ricalcolo offline](offline.log) · [SHA-256](SHA256SUMS)

Per ripetere anche il controllo supplementare eseguire `node ricerca/runs/P02-03/riscontro.mjs verifica` dalla radice.
