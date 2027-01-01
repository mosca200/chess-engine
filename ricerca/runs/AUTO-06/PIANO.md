# AUTO-06 breve · Piano congelato

[Mandato 46aa31f](../../../ORCHESTRATORE.md) · [Controlli](CONTROLLI.md) · [Diagnosi](DIAGNOSI.md) · [Studio](STUDIO.md) · [Condizioni successive](CONDIZIONI.md)

## Comando unico

Dalla radice del ramo sperimentale, con Node 24, chess.js del lock e i due eseguibili Release identificati in [piano.json](piano.json), si avvia e si riprende con

```powershell
node ricerca/auto06/avvia.mjs
```

I programmi e gli archivi delle partite personali restano esclusi. Si usano solo i dati di sviluppo specificati e i processi del banco. Prima delle nuove ricerche si controllano il ramo, il mandato, le impronte del piano AUTO-05, i due eseguibili, i pesi e gli archivi di provenienza. Il vecchio mandato si verifica nel commit incorporato. Il comando estrae i campioni senza eseguire il motore e li registra in un commit locale prima di qualsiasi nuovo giudizio. Nessun prelievo dalle vecchie finali per lo sviluppo.

Il limite è unico di 2.400 secondi reali, compreso il lavoro sui dati. L'orologio monotono parte prima dei controlli e si salva per fase, a ogni progresso e ogni cinque secondi. Una riserva finale di 15 secondi serve a concludere e salvare le richieste in corso. Il tempo di sviluppo delle eventuali fasi successive è escluso. Una pipe esclusiva protegge la sessione locale in `%TEMP%\Andrea-AUTO-06-v1\sessione`. Un file `ARRESTA` o Ctrl+C sospende la coda. Togliere l'eventuale segnale prima della ripresa. Al limite si conserva il parziale, senza riavvio automatico. Solo con nuova autorizzazione si può aggiungere `riprendi` al comando per estendere il limite. Nessun verdetto sulle fasi incomplete.

## Ordine e archivi

1. Ricostruzione e congelamento dei sei controlli D, di R6, delle sfide con i colori invertiti, dello studio e dei 120 ID per l'eventuale costo.
2. Diagnosi nei blocchi D1–D6, poi R6. Le 2.285 risposte dei genitori provengono dai registri documentati, escluse dai nuovi tempi. Su R6 la risposta di R24 serve a verificare la storia. Il riferimento è C-PVS. Ogni altro eventuale riuso richiede coincidenza di eseguibile e pesi, storia completa, opzioni e quota fra blocchi già verificati. Il campo `fonte` punta all'ID precedente.
3. Studio separato con sole 5.920 storie di AUTO-03 e tre ricerche nuove per ciascuna. Nessun riuso dalla diagnosi. Prima si misura il margine, poi si applica senza arrotondare la soglia di 60. Si sviluppano solo le fasi raggiunte.
4. Si verificano di nuovo le impronte prima del verdetto. I tempi delle singole interrogazioni parallele da go a bestmove sono in nanosecondi e non vanno sommati per ricavare il tempo di parete. I costi riportano separatamente anche il tempo interno del motore.

Il banco gestisce fino a 12 flussi, un thread e 120 MiB di TT per motore. Prima di ogni interrogazione invia ucinewgame e le opzioni esplicite, senza ponder, profili, tracce ausiliarie o riuso della difesa. Solo il confronto delle reti diagnostiche usa motore.exe con --net. Per la scelta fra ricerche e per il giudice si usa esclusivamente C.exe con C.pesi. Quota ordinaria di 262.144 nodi, senza tempo di gioco o profondità prefissata. Il timeout di comunicazione di 120 secondi è una protezione del banco.

Nei disaccordi si analizzano i figli distinti a 2.097.152 nodi, tranne terminali e protezioni. Si riprende AUTO-02. Si riconoscono i terminali e il matto immediato in risposta. Due prove consentono il confronto diretto. Altrimenti si richiedono per entrambi i figli una prova o gli ultimi due livelli completati entro 45 centesimi l'uno dall'altro. Una differenza assoluta di almeno 40 dà una stima con segno, una minore è neutra. L'instabilità dà un incerto. Le storie coincidenti non sono giudicate.

Ogni risposta è salvata prima di procedere. I lotti `uci/*.gz` contengono SHA-256 interno su una prima riga e poi JSON con identificativi, firma del blocco, richieste e risposte. I file `*.json.gz` sono JSON gzip ordinario. La ripresa controlla firme, prefissi, opzioni e risposte già disponibili. In caso di rinomina temporaneamente impedita riprova il salvataggio, poi può recuperare il temporaneo sincronizzato alla riapertura. Le prove sintetiche usano `node --test --test-reporter=spec ricerca/auto06/*.test.mjs`.

Per verificare una consegna completa senza eseguibili, con Node e chess.js, si usa `node ricerca/auto06/avvia.mjs verifica`. Si rileggono i registri archiviati, si verificano mosse e livelli e si ricalcolano campioni, costi e risultati. In una consegna sigillata si controlla anche SHA256SUMS.
