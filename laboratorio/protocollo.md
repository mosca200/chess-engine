# Protocollo del banco di prova

Studio esplorativo per decidere quale algoritmo far sviluppare all'altra chat. I risultati riguardano il prototipo Node.js, su un solo thread. Non stimano la forza in partita. Questa specifica è stata fissata dopo aver esaminato le prime 200 posizioni per materiale, prima delle prove sul campione separato.

## Cosa confrontare

- **Alpha-beta** usa approfondimento iterativo e suggerimento della mossa precedente per posizione. Nessun riuso di punteggi, estensione, quiescenza o altra potatura selettiva.
- **Ampiezza** espande il nodo aperto meno profondo, in ordine di scoperta.
- **Valore** segue le stime minimax centrali, saltando i sottoalberi interamente risolti. **Valore10** esplora in ampiezza ogni dieci espansioni.
- **Duello** alterna la stima bassa della favorita e quella alta della rivale più ottimista. È la regola del primo prompt sperimentale, con esplorazione ogni dieci espansioni.
- **Conteggio** cerca il numero minimo di foglie da correggere per scalzare la favorita. **Costo** pesa ogni correzione con 1 + (distanza dalla soglia / incertezza)². Entrambi considerano tutte le rivali ed esplorano ogni dieci espansioni. Quando deve cambiare un solo figlio si usa il minimo dei costi, quando devono cambiare tutti si sommano. Nel secondo caso si verifica per primo il requisito più costoso. Nessuna di queste quantità è una prova matematica della bontà di una mossa.
- **Scelta appresa** è una prova separata. Dopo un prefisso comune Duello con tetto di 128 visite, scegli una sola volta fra continuare con Duello o passare a Costo fino a 512. Il modello lineare stima la differenza degli indicatori di mossa ottima, con regressione ridge, penalità 0,1 sulla media dei quadrati dei residui con caratteristiche standardizzate e intercetta libera. Il confronto include le due scelte costanti e il limite teorico di chi conoscesse già la risposta migliore fra le due. Nessun accesso all'oracolo durante la ricerca. Questo misura solo la capacità di scegliere un blocco di calcolo da esperienze raccolte automaticamente.

## Campioni

Su 1.000 alberi per ciascuna famiglia (regolare, tattica, distorta) a quattro figli e cinque livelli confronta a 65 e 257 visite con il minimax esatto. Semi da 70001 a 71000. Registra frequenza di mosse ottime e perdita media di utilità, senza mediare condizioni diverse.

Per ogni finale usa il Bianco al tratto. Rimuovi i doppioni per rotazione e riflessione in donna e torre, per riflessione orizzontale in pedone. Ordina con Fisher–Yates e seme 103. Le prime 200 posizioni sono di sviluppo, le successive 2.000 di apprendimento per materiale, poi 500 di validazione, poi 1.000 di prova. Le posizioni possono condividere continuazioni. Il campione riservato riguarda le radici. Non misura la generalizzazione a partite o materiali nuovi.

- **Donna e torre**. Vittorie con matto in almeno 5 semimosse contro difesa ottimale. Conta la percentuale di mosse che conservano la distanza minima al matto, incluse tutte le mosse a pari merito. Conta separatamente le vittorie buttate in patta e il ritardo medio in semimosse fra le mosse ancora vincenti. Una mossa più lenta può vincere ugualmente.
- **Pedone**. Vittorie con almeno una mossa che patta. Conta la percentuale che mantiene la vittoria. Le promozioni sono giudicate per esito, compresi stallo e cattura del pezzo. Non mescolare questo indicatore con la distanza al matto.

## Costi e interpretazione

Tetti di 128, 512 e 2.048 visite. Una visita comprende la valutazione di un nodo anche se terminale o ripetuto. Gli alberi espliciti non iniziano un gruppo di figli se non c'è spazio per completarlo. Alpha-beta prende l'ultima iterazione completa. Riporta le visite effettive. Il confronto di costo è limitato da una generazione delle mosse precalcolata per tutti.

Verifica il tempo con Alpha-beta, Valore10, Duello e Costo su 2 ms indicativi per posizione, dopo riscaldamento, con tre ripetizioni, ruotando l'ordine. Usa le stesse prime 300 radici di prova per materiale. Registra tempi, visite, superamenti del 10% e rari ritorni di emergenza. Analizza per radice con media delle tre repliche. Il tempo comprende la selezione. Windows, garbage collection e ottimizzazioni JIT possono influenzarlo. Lo scopo è diagnosticare il costo relativo di questo prototipo.

Riporta per ciascun materiale la differenza fra Duello e Alpha-beta a 512 visite e a tempo, fra Costo e Duello a 512 visite, e fra Scelta appresa e ciascuna scelta costante. Intervalli descrittivi al 95% da bootstrap appaiato di radici con 2.000 ricampionamenti. Più confronti, nessuna rivendicazione di significatività globale. Una politica che non generalizza o che perde a tempo resta un riferimento sperimentale. Nessuna promozione sulla base del solo pilota.
