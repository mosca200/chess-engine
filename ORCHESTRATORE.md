# R01-REV2 · Arbitro delle partite e controlli del banco

**Incarico attivo `R01-REV2`.** Correggi il conteggio delle ripetizioni nelle partite e chiudi tre lacune di verifica riprodotte su [7a8b6e9](https://github.com/mosca200/chess-engine/commit/7a8b6e9a8ec29cc8fa2b461800e1abd5d4c87c16). Intervieni nel banco, nei suoi test e nella documentazione. Lascia invariati il motore C++, i pesi, le opzioni, gli archivi pubblicati e questo file. Consegna su `origin/main` e fermati per il riesame.

## Esito della review R01-REV1

Ho riesaminato [la modifica](https://github.com/mosca200/chess-engine/commit/b9582db9359201d34bf8e9f68f0969095eeaa80e) e [il rapporto](ricerca/runs/20261229T140529307Z-R01-REV1/RAPPORTO.md). In una copia isolata ho ricostruito senza eseguibili il confronto minimo (1 coppia ordinaria, 16 di confine, 2 prove mate), le due raccolte R01 e la loro continuità. Su build indipendente MSVC x64 C++20 ottimizzata ho ripetuto modulo protocollo, 92/92 risposte UCI, 13 stop, cinque rifiuti con recupero, dieci controlli validi, 21 casi accettati e 12 alterazioni respinte. Superati i sette test su annunci e mate.

Accetto gli esiti pubblicati. Resta incompleta la verifica delle opzioni rimosse e ho riprodotto un errore che può trasformare una patta in partita incompleta. Le quattro partite R01 rigiocate terminano correttamente per matto dopo 125, 125, 99 e 99 semimosse. Nessuna correzione retroattiva. Rinvia esperimenti di velocità, forza e addestramento.

## Avvio

Esegui `git status -sb`, `git fetch origin` e `git show origin/main:ORCHESTRATORE.md`. Verifica l’incarico e preserva il lavoro locale. Leggi [stato](ricerca/STATO.md) e [guida](ricerca/README.md). Se già consegnato, restituisci commit e verifiche. Per ogni rilievo conserva un test che fallisce sulla base e passa dopo la correzione. Altera solo copie in memoria o temporanee.

## 1 · Priorità alta · Triplice ripetizione nelle partite

[partite.mjs](ricerca/banco/partite.mjs) usa `board.isThreefoldRepetition()` di chess.js 1.4.0. In presenza di una cattura en passant impedita da un’inchiodatura il conteggio può separare posizioni con le stesse mosse legali. [piano.mjs](ricerca/banco/piano.mjs) ha già risolto questo caso per la quintupla.

Riproduci con `games` e `verifyGames`, sessioni UCI simulate con risposte legali da una visita, entrambi gli abbinamenti di colori. Imposta come apertura solo le prime otto semimosse.

- A · `e2e4 e7e5 f2f4 e5f4 e4e5 d8e7 g1f3 d7d5`. La presa `e5d6` esporrebbe il re alla donna e7.
- B · Sostituisci solo `d8e7` con `d8f6`. La presa è legale all’ottava semimossa.
- Ripeti ciclicamente `b1c3 b8c6 c3b1 c6b8`. Confronta il risultato e la semimossa finale, includendo l’apertura. Il banco reclama appena la posizione raggiunta lo consente.

| Caso | maxPlies | Osservato su 7a8b6e9 | Atteso |
|---|---:|---|---|
| A | 16 | Incompleta, accettata in rilettura | Patta per triplice alla 16ª (8, 12, 16) |
| A | 20 | Patta alla 17ª | Patta alla 16ª, nessun altro go |
| B | 16 | Incompleta | Incompleta |
| B | 20 | Patta alla 17ª | Patta alla 17ª (9, 13, 17) |

Condividi la chiave di ripetizione fra arbitro e piano. Comprende disposizione, turno, diritti di arrocco ed en passant solo se legalmente disponibile. Conta lo stato iniziale e ogni semimossa effettiva una volta, comprese le mosse di apertura. Non contare simulazioni, controlli ripetuti o annullamenti. Verifica anche perdita dei diritti d’arrocco e una ripetizione dalla posizione iniziale.

Applica il controllo ad apertura, acquisizione, rilettura dei grezzi e rigioco del PGN. Rifiuta una continuazione oltre la fine e copie con risultato, causa o arresto errati. Verifica con attese esplicite indipendenti dalla funzione sotto test. Conserva la distinzione fra reclamo dell’arbitro alla terza occorrenza e analisi UCI che continua fino alla quinta. Preserva le altre precedenze documentate.

## 2 · Identità delle opzioni per eseguibile

Su copie dell’[indice REV1](ricerca/runs/20261229T140529307Z-R01-REV1/confronto/grezzi/indice.json), togliendo `ProfileSearch` da `greetings.edges.old` oppure da entrambi i lati di `edges`, [checkGreeting e finish](ricerca/banco/resoconto.mjs) accettano prodotti identici anche se `identity` è moderna. Il test [annunci.mjs](ricerca/banco/test/annunci.mjs) esenta la rimozione dal riferimento.

- Per i nuovi piani congela il catalogo atteso di ciascun eseguibile prima di acquisire i dati. Rifiuta attese mancanti o ambigue. Mantieni la lettura delle versioni 1 e 2 e i loro prodotti identici. Usa le identità note dei binari storici dove disponibili. Documenta eventuali limiti sui vecchi piani privi di attese.
- Verifica in acquisizione e rilettura la coerenza di ogni ruolo fra sessioni e la corrispondenza al catalogo previsto. Copri storico/storico, storico/moderno e moderno/moderno. Rifiuta cambi di default, duplicati e rimozioni anche simmetriche, sia in una fase sia in tutte. Dimostra che le varianti alterate falliscono per il motivo previsto, oltre ai controlli degli hash.

## 3 · Due controlli negativi mirati

1. In [verifyMate](ricerca/banco/orologi.mjs) passa il primo record `raw` di `confronto/grezzi/mate.jsonl.gz` con attesa di rifiuto. Prova separatamente a sostituire la diagnostica con `info string errore materiale insufficiente` e ad anteporre `info string terminal stalemate` a `recovery.lines`. Entrambi passano oggi. Verifica esplicitamente il parametro `mate` non supportato e la ripartenza ordinaria coerente da startpos a d2. Conserva le prove storiche con stop.
2. In [confronto.mjs](ricerca/banco/confronto.mjs) prendi il matto a 4.096 visite dal confronto REV1. Cambia `questions 0` in `questions 900` in entrambe le copie. Oggi passa. Richiedi zero per tutti i contatori di lavoro incompatibili con l’uscita immediata da radice terminale. Prova mutazioni singole, anche a zero visite. Preserva tempo, memoria, riserva legale e regola delle visite.

## Consegna e criterio di accettazione

Esegui i test interessati, i nuovi casi negativi e una sola acquisizione minima col nuovo piano, usando i due eseguibili distinti R01 e REV1. Verifica i rispettivi hash pubblicati, congela, acquisisci, genera il rapporto e rileggilo senza eseguibili. Se servono build o suite per la provenienza segui la [guida](ricerca/README.md). Non ripetere le campagne cronometrate. Riesegui dalla radice i controlli seguenti, verificando ogni codice di uscita.

```powershell
node .\ricerca\banco\prova.mjs verifica 20261229T140529307Z-R01-REV1/confronto
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/parita
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/finale
node .\ricerca\banco\test\continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
```

Conserva in `ricerca/runs/<id>/` comandi, ambiente, hash e risultati prima/dopo, inclusi gli otto esiti della tabella a colori invertiti e il controllo sui quattro PGN storici. Aggiorna stato e guida. Pubblica solo i file pertinenti con commit `R01-REV2`, senza forzare. Verifica l’hash remoto, comunica link, evidenze ed eventuali limiti. **Fermati per la review.**
