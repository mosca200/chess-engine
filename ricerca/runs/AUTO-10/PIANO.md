# AUTO-10 · Piano prima del torneo

La misura primaria è la **media dei punteggi di A contro B1 e B2**. A usa i segnali della ricerca in partita. B li campiona da altri turni e dispone dello stesso meccanismo di credito. Il [mandato](../../../ORCHESTRATORE.md) è quello di `7f95a62`. Solo nella copia sperimentale è stato incorporato AUTO-09 a `3ff63af`. Il programma non addestra né modifica alcun modello.

## Congelamenti e ordine delle operazioni

1. Il [piano macchina](piano.json) lega le impronte del codice, degli archivi, dei binari, dei pesi C e del modello A alle regole fissate qui e nei documenti su [strategie](STRATEGIE.md), [aperture](APERTURE.md) e [misure](MISURE.md). L’interprete ereditato da AUTO-08 figura nel controllo storico delle impronte. Non prende decisioni nel torneo.
2. Avviato il cronometro, si ricostruiscono gli ingressi di studio in ordine e la tabella di B. Si controllano contro il C++20 le sei uscite intere e la decisione di A e dei tre modelli costanti per ciascun ingresso e dodici saldi, inclusi i confini. Il programma costruisce le esclusioni fino ad AUTO-09, 144 aperture nuove e 144 riserve di 24 famiglie note esterne allo studio. Preserva le nove famiglie inedite. Se il calendario è irrealizzabile, ne registra i motivi prima di giocare.
3. Prima della prima partita si registrano in Git gli ingressi con le azioni, la tabella, i modelli, il riscontro C++, i controlli storici, le radici, le riserve, il calendario e le 576 coordinate dei flussi con il primo indice. Il codice e i semi fissano ogni estrazione futura senza limite di turni. Semi 20011 e 20012 per B1 e B2, 20061 per le aperture e 20081 per il ricampionamento.
4. Il [calendario](../../auto10/calendario.mjs) ha sei blocchi di 240 partite. Ogni blocco percorre una radice per famiglia per ciascuna coppia, poi inverte i colori. L’ordine iniziale è A–B1, A–B2, B1–C, B2–C, A–C. A ogni blocco si ruota di un posto verso sinistra e si inverte il colore iniziale del primo giocatore. La coda assegna gli ID in ordine, senza barriere al cambio di blocco.
5. Con 1.440 partite complete il programma verifica indici, costi e coerenza, ricampiona le 24 famiglie 10.000 volte e ricalcola le medie in ciascuna estrazione. Per attribuire un vantaggio ai segnali occorrono regolarità, comparabilità di entrambe le repliche, A sopra il 50% contro B1, B2 e C, limite inferiore primario sopra il 50%. Per ogni confronto diretto si ammettono scarti assoluti fino al 5% dei nodi medi di A e fino a 5 punti percentuali su ciascuna azione ai punti utili. I risultati precedenti restano esclusi dal punteggio. Nessun aggiustamento in corsa.

## Banco, credito e ripresa

La [coda](../../auto10/coda.mjs) e i [registri](../../auto10/partite.mjs) adattano il banco di AUTO-09. Dodici partite simultanee con riassegnazione immediata. Ogni flusso ha cinque processi disponibili, C, A e tre istanze K0, K1, K2 dello stesso eseguibile di A con i file B0, B1, B2. Entrambe le repliche possono scegliere una qualsiasi di queste tre istanze. Cerca solo quella selezionata, con un thread, PVS, TT da 120 MiB reinizializzata, ponder spento e nessun orologio scacchistico. Un solo `go nodes 262144` per ricerca originale. A e B possono arrivare a 524.288 nodi solo con almeno 262.144 di credito pregresso. Il conto parte da zero per ogni giocatore in ogni partita e viene verificato dopo ciascuna mossa fuori libro.

La [chiave di riuso](../../auto10/turni.mjs) lega la storia, FEN, modalità, credito, politica, processo logico e relativo modello, binari, pesi, opzioni e per B anche le coordinate e l’estrazione. Il costo in nodi viene addebitato anche dopo un riuso. Il costo fisico conta solo le fonti originali. A pari storia, azione effettiva e credito si confrontano separatamente anche le risposte di modelli diversi, incluse mossa, punto utile, profondità, punteggi e nodi dei livelli completi.

I salvataggi per ID con impronta interna sono sincronizzati e rinominati prima del riuso. Se la rinomina fallisce anche dopo i tentativi previsti, si controlla il temporaneo e alla ripresa si verifica che prolunghi il prefisso registrato. Una pausa conserva una copia per ID e un indice. In caso di incidente tecnico si conserva la diagnosi, senza vittorie tecniche. Il [collaudo](test.log) include guasti di salvataggio, ripresa, riusi, orologio e prove su storie sintetiche.

## Comando unico

Dalla radice della copia sperimentale con piano già registrato, Node 24.19.0, chess.js del laboratorio e gli eseguibili congelati.

```powershell
node ricerca/auto10/avvia.mjs
```

Il limite è di 7.200 secondi cumulati per dati, misure, partite e riprese, con 30 secondi riservati alla chiusura. Sono esclusi sviluppo, compilazione, pause e redazione. Il registro locale è in `%TEMP%\Andrea-AUTO-10-v1\sessione`. Lo stesso comando riprende una pausa entro il limite. Raggiunto il limite si salva il parziale senza verdetto né riavvio. Solo con una nuova autorizzazione si può usare `node ricerca/auto10/avvia.mjs riprendi`.

## Ricalcolo a torneo concluso

```powershell
node ricerca/auto10/avvia.mjs verifica
```

Senza eseguibili né rete, il comando verifica le impronte, ricostruisce ingressi, uscite attese e calendario, ripercorre code, richieste e risposte, rigioca le partite con chess.js e confronta PGN, spese, intervalli e decisione. La verifica d’archivio non genera nuove partite.
