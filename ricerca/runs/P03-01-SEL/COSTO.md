# P03-01-SEL · Costo di ricerca

## Campione fissato prima delle misure

La sorgente è il [campione di addestramento](../P03-01/campione-1.json.gz) di P03-01, SHA-256 `142c99ecc019cbba2a68e9ad9b5a1a44c232b740b6938ff16e4c1cd550981844`. Si leggono i 480 ID di addestramento in ordine crescente, tenendo i primi dieci per ciascuna delle dieci famiglie. Per ogni partita si usa il sesto esempio, indice 5 nell’array delle righe. Le cento posizioni così ottenute restano in ordine crescente di ID. Si ricostruiscono le prime `ply` semimosse dalla posizione iniziale, libro compreso, e si verificano la legalità, l’assenza di esiti precedenti, la FEN a sei campi e la storia delle ripetizioni. Non si usano valutazioni o risultati per filtrare il campione.

[Campione di costo](campione.json) · [Codice](../../sel/costo.mjs) · [Prove controllate](../../sel/costo.test.mjs)

```powershell
node ricerca/sel/costo.mjs genera
node ricerca/sel/costo.mjs verifica
node --test ricerca/sel/costo.test.mjs
```

Il primo comando è per la preparazione iniziale e rifiuta la sovrascrittura. Il secondo ricostruisce tutte le posizioni e confronta l’impronta dell’intero file. Le prove usano soltanto tracce sintetiche.

## Protocollo isolato

Si aprono due processi persistenti identificati, uno per versione. Si attende la conclusione di ogni ricerca e la conferma di disponibilità prima di passare alla successiva. La prima sequenza S-C-C-S parte dalla posizione iniziale e serve soltanto per il riscaldamento. Queste quattro risposte sono conservate a parte nel riepilogo. La misura comincia con S-C-C-S sulla prima posizione del campione, poi C-S-S-C sulla seconda, alternando fino alla centesima. In totale si misurano 200 ricerche per versione.

Ogni richiesta, incluso il riscaldamento, comincia con `ucinewgame`, PVS, TraceQuestions e ReuseDefense disattivati e ProfileSearch Off. Seguono una barriera `isready`, la posizione completa da startpos con le mosse, una seconda barriera, `go nodes 262144` e la barriera finale dopo bestmove. Un thread per motore e TT da 120 MiB. La [tabella](../../src/engine/table.hpp) cambia generazione a ogni ricerca ed esclude le voci precedenti. Si confrontano le due risposte per ciascuna combinazione di posizione e versione, ignorando solo i tempi e il picco di memoria.

La [sessione UCI](../../banco/sessione.mjs) misura l’intervallo in nanosecondi con `process.hrtime.bigint()` dall’invio di go alla ricezione di bestmove. Registra le righe in RAM. Nessuna scrittura su disco, nessuna misura concorrente, nessun orologio scacchistico. Il timeout diagnostico di 120 secondi segnala un incidente tecnico. Gli estremi monotoni esterni delle richieste, barriere comprese, permettono di verificare che non si sovrappongano. Per il costo si usa soltanto il tempo interno alle due estremità go e bestmove, comprensivo del trasporto UCI.

## Decisione prima delle partite

Il costo relativo è la somma dei nanosecondi di C divisa per quella di S, meno uno. Si autorizza la selezione se e solo se `10 × nsC ≤ 11 × nsS` sui totali interi delle 400 risposte misurate. L’uguaglianza è ammessa. Oltre la soglia si chiude con costo eccessivo, senza partite. Nessun taglio di valori estremi e nessuna seconda misura. La prova di costo non contribuisce allo SPRT.

Il riepilogo comprende somme e percentili P10, P50 e P90 a rango superiore dei tempi, dei nodi effettivi e delle profondità completate. Una risposta senza livello completo vale profondità zero. Si elencano gli eventuali arresti al massimo interno di 128 livelli prima del budget. L’avviso di sicurezza o un’altra anomalia tecnica invalida la prova.
