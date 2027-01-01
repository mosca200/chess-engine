# AUTO-10 · Come B sceglie la spesa

C usa PVS a quota fissa T = 262.144 nodi. A sceglie la spesa con il [modello congelato di AUTO-03](../AUTO-03/MODELLO.md) e i segnali del turno corrente. B usa lo stesso credito disponibile per scegliere una fascia e prende la decisione di A su un ingresso di studio estratto a sorte. La mossa, il raggiungimento del punto utile e il numero effettivo di nodi dipendono sempre dalla ricerca sulla posizione in partita.

## Popolazione e fasce

[Il programma](../../auto10/strategie.mjs) controlla le impronte del modello e dell’[archivio di sviluppo](../AUTO-03/sviluppo/confronti.json.gz) rispetto al [congelamento di AUTO-03](../AUTO-03/congelamento.json). Seleziona le 5.920 righe con `validazione === false`. Scarta le 590 senza punto utile e conserva in ordine di archivio le 5.330 occorrenze di `x`, comprese le ripetizioni. Non consulta bersagli, esiti o altre campagne per questa selezione.

Il credito è il saldo del colore prima dell’accredito del turno proprio fuori libro. Per ogni ingresso il [selettore di A](../../auto03/modello.mjs) calcola le azioni a 0, T, 2T e 3T. A prezzo iniziale 32, il prezzo effettivo è 32, 16, 8 o 4. Da 3T in poi resta 4 perché il numero di dimezzamenti è limitato a tre. Il programma controlla anche l’ultimo intero prima di ogni confine fino a 4T e confronta le scelte a 4T, 8T e al massimo intero sicuro di JavaScript con quelle a 3T.

| Fascia | Credito | 0 · arresto | 1 · ordinaria | 2 · estensione |
|---:|:---|---:|---:|---:|
| 0 | [0, T) | 5.317 | 13 | 0 |
| 1 | [T, 2T) | 3.770 | 113 | 1.447 |
| 2 | [2T, 3T) | 2.264 | 241 | 2.825 |
| 3 | da 3T | 1.462 | 302 | 3.566 |

Questi conteggi servono a verificare la costruzione. Per il sorteggio ogni riga conserva `{x, azioni}` con quattro azioni in ordine di fascia. L’impronta `sha256Input` identifica l’intera sequenza di righe, serializzata con `JSON.stringify(input)` in UTF-8 senza spazi o a capo finale.

## Un indice per turno proprio

I semi sono **20011 per B1** e **20012 per B2**. Ogni replica ha un flusso per radice (da 1 a 144) e colore di B (`bianco` o `nero`). Per riprodurre una singola estrazione si procede così.

1. Numerare da 1 i turni propri fuori libro, inclusi quelli senza punto utile. Iniziare ogni turno con `tentativo = 0`.
2. Calcolare SHA-256 sui byte UTF-8 di `JSON.stringify(["AUTO-10/B/v1",seme,replica,apertura,colore,turno,tentativo])`. Leggere i primi due byte come intero senza segno in ordine big-endian.
3. Per un valore da 63.960 a 65.535 incrementare `tentativo` e ripetere il passo 2 nello stesso turno. Altrimenti usare il resto della divisione per 5.330 come indice da 0 a 5.329.
4. Prendere l’azione richiesta nella riga così individuata, alla colonna `min(3, floor(credito / T))`.

Nell’intervallo accettato ciascun indice compare esattamente dodici volte. L’estrazione è con reinserimento. Per esempio, per B1 alla radice 1 con il bianco al turno 14 si scarta 65.520 e si accetta 63.189, ottenendo l’indice 4.559. Il turno 15 riparte dal tentativo zero. Avversario, posizione, saldo e processo non entrano nella chiave. Il medesimo turno di B contro A e contro C usa quindi lo stesso indice anche se i saldi portano ad azioni diverse.

## Esecuzione della richiesta

Entrambe le repliche possono usare ciascuno dei tre modelli costanti. Nelle chiavi di `modelli` il numero dopo B indica l’azione richiesta. In `strategie` indica la replica. I tre modelli ANDREA03 hanno prezzo 1 e tutti i parametri nulli salvo le prime due intercette finali, rispettivamente (0, 0), (1, 0) e (1, 2). L’estensione è ammessa solo da T di credito pregresso.

Il banco sceglie il processo prima del singolo `go`. Il [codice di allocazione](../../src/engine/allocation.cpp) applica l’azione al primo livello completo con almeno 65.536 nodi e meno di T, a profondità inferiore a 128. Senza punto utile l’azione effettiva è 1 anche se la richiesta era diversa. L’indice del turno resta registrato.

Per eseguire le [prove sintetiche](../../auto10/strategie.test.mjs) dalla radice del progetto usare `node --test ricerca/auto10/strategie.test.mjs`.
