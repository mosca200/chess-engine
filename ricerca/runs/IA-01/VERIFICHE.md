# IA-01 · Tracciabilità e verifiche

[Rapporto](RAPPORTO.md) · [Piano e comandi](PIANO.md) · [Ambiente e SHA-256 prima della misura](piano.json)

## Sequenza del 30 dicembre 2026

1. Base del [mandato](https://github.com/mosca200/chess-engine/commit/daa56a398f1b953a8542d4f58c1b0293f00f7864) in una copia pulita. Nessuna differenza in `ricerca/src` rispetto a `5fc9244b7bf9d40b176607ae7f0535885868d572`. Confermate le impronte del manifesto P03-01 e dei dodici lotti su byte letti con Git. La Release S è identificata dai registri. La misura riusa la sua scacchiera, senza avviare il motore.
2. [Codice e metodo](https://github.com/mosca200/chess-engine/commit/c2a81a592bef62a5f95df085499275aa6acc363f) e [preregistrazione](https://github.com/mosca200/chess-engine/commit/4c482ff44012622197f61446b847ae8a6bee7cb3) in Git prima dell'estrazione. LLVM MinGW, clang 23.1.8 statico in Release, C++20. Node 24.19.0 e chess.js 1.4.0. I comandi e i criteri sono fissati nel piano. Nessuna correzione al codice dopo il congelamento.
3. [Dati e prove](https://github.com/mosca200/chess-engine/commit/f3cc4abc8bdbe21d61f5e052776ea9b64febfe3a) dopo una sola misura. Estrazione dalle 12:03:59 alle 12:05:38 locali, [processo di misura](misura.json) dalle 11:05:39.174 alle 11:05:52.293 UTC, chiusura dell'analisi alle 12:06:00 locali (UTC+1). Nessuna attività di gioco avviata. Lettura degli esiti e giudizi separati dal controllo rapido.
4. [Ricalcolo offline](offline.log) in un secondo clone al commit dei dati, con l'oggetto storico di P03-01 disponibile senza merge, dipendenza chess.js e nessuna directory di build. Rilette e controllate le 55.160 decisioni dal pilota. Coincidono estrazione completa, proiezione cieca, impronte, prove e archivi derivati. Ricostruiti ordine e corrispondenza dei giudizi con storia e A, limiti, cumulati e legalità delle alternative. I risultati tattici del giudice sono quelli registrati nell'unica esecuzione. Il ricalcolo non ripete l'esplorazione degli attacchi.
5. Il [riscontro indipendente](riscontro.json) dai soli due archivi di decisioni e prove conferma abbinamento uno a uno, conti di nodi e foglie, motivi di astensione, scelte nel residuo, guadagni, perdite e verdetto. Controllo delle impronte dei file di consegna con [SHA256SUMS](SHA256SUMS).

## Test e certificati

- Compilazione senza avvisi e `--test` superato sia per `ia01-verifica.exe` sia per `ia01-giudice.exe`. Casi sintetici per scacchi di scoperta, promozioni, en passant, arrocco, matto immediato, reclami e precedenza del matto, interruzioni al limite e integrità della storia. Il giudice confronta anche la ricerca a due turni con un riferimento privo di filtro geometrico.
- 14 test Node superati prima della misura, 6 per l'estrattore, 6 per il lettore e 2 per il confronto e i criteri di seguito. Inclusi registri e prove volutamente alterati, risposte omesse o duplicate, tranquilla per variante e triplice ripetizione.
- Convalida indipendente con chess.js di tutti i 58 alberi principali, 1.454 posizioni comprese le radici dopo A e 510 foglie di matto. Zero prove errate e zero superamenti dei limiti. Verificate anche le 18 prove supplementari sulle mosse giocate delle regressioni. I 204 turni con uscita riusata sono controllati di nuovo dal solo lettore.
- Il confronto illustrativo delle torri nella 239 riproduce con chess.js dalla FEN registrata le sole mosse indicate nel mandato. Non modifica alcun giudizio o contatore.

## Guida agli archivi

Ogni `.jsonl.gz` contiene righe JSON in UTF-8. Gli ID partita e le semimosse assolute iniziano da 1. Le mosse sono UCI salvo le linee SAN. `w` indica il Bianco e `b` il Nero. Tutte le durate `ns` sono nanosecondi.

| Archivio | Righe | Contenuto |
|---|---:|---|
| [Raccolta](raccolta.jsonl.gz) | 51.786 | Uscite F e P nell'ordine degli ingressi ammessi, con nodi, simulazioni, durata, interruzione e albero oppure null |
| [Decisioni](decisioni.jsonl.gz) | 55.160 | ID, semimossa, FEN, colore, numero di mosse legali, prefisso, A, astensione, livelli PVS, giocata, costi e livello residuo per modo, giudizio condiviso ove previsto |
| [Prove](prove.jsonl.gz) | 58 | Una per allarme e modalità, albero completo, linea SAN e UCI, profondità e verifiche del lettore |
| [Giudice](giudice.jsonl.gz) | 19 | Risultati unici nell'ordine di visita, con prima difesa o esito, necessità della tranquilla e costi |
| [Giocate supplementari](giocate.jsonl.gz) | 44 | Uscite sulle mosse effettive non già coperte, solo per le cinque regressioni |
| [Regressioni](regressioni.jsonl.gz) | 248 | Tutti i turni fuori libro delle cinque, A e giocata distinte, indicatore di riuso, prove e verifiche |

Per ricostruire la storia prima di ogni decisione si usano la partita e la semimossa nei dodici lotti originari, come fa [estrai.mjs](../../ia01/estrai.mjs). La FEN da sola non descrive le ripetizioni. [sintesi.json](sintesi.json) raccoglie costi, esiti e differenze fra insiemi. Il campo `tranquille` del lettore conta le mosse tranquille nell'intero certificato, anche su rami distinti. Nella sintesi indica quanti alberi ne contengono almeno una.