# AUTO-02 · Costo isolato su 120 storie

[Misura](../../auto02/costo.mjs) · [Lettura UCI](../../auto02/ricerca.mjs) · [Test sintetici](../../auto02/costo.test.mjs)

## Campionamento

Dopo la raccolta delle 192 partite C contro C e prima di interrogare il selettore sulle posizioni finali, si fissano 120 ID nel file `costo/campione.json`. La selezione dipende solo da ID, famiglia e seme. Ogni storia conserva l'intera sequenza di mosse da inizio partita e la FEN raggiunta.

Le righe ordinate per ID si raggruppano per famiglia. Si usa il generatore xorshift di AUTO-01 con seme **12002**. Si mescola con Fisher-Yates la lista di ogni famiglia, in ordine alfabetico di famiglia. A ogni giro si rimescola una copia dell'elenco alfabetico e si estrae l'ultimo elemento ancora disponibile di ciascuna lista fino a 120. Con 16 famiglie, otto ne forniscono otto e otto ne forniscono sette. Anche con meno famiglie le numerosità differiscono al massimo di uno.

## Ordine delle ricerche

Ogni turno usa la Release C oppure la versione sperimentale in una delle due modalità `--selector` e `--ignore`. Queste ultime leggono lo stesso modello. Tutte leggono gli stessi pesi C. Si eseguono 20 cicli del seguente ordine, con una storia diversa per riga.

| Riga nel ciclo | Prima | Seconda | Terza |
|---|---|---|---|
| 1 | C | Attivo | Ignora |
| 2 | Attivo | Ignora | C |
| 3 | Ignora | C | Attivo |
| 4 | Ignora | Attivo | C |
| 5 | Attivo | C | Ignora |
| 6 | C | Ignora | Attivo |

Ogni versione occupa ciascun posto 40 volte e segue ciascuna altra versione 40 volte entro le terne. Nessuna versione compare due volte consecutive, anche fra terne. La prima ricerca di ogni processo su una nuova sessione usa la posizione iniziale per riscaldamento. Queste tre ricerche in ordine C, Attivo, Ignora sono registrate a parte ed escluse dai totali.

## Intervalli temporali e confronti

Il banco controlla PID, eseguibili, argomenti, pesi, modello e saluto UCI. Ogni ricerca parte da `ucinewgame` con PVS, un thread, TT da 120 MiB e ponder disattivato. Si inviano la posizione completa e `go nodes 262144`. Il timeout UCI di 120 secondi è diagnostico. La [sessione](../../banco/sessione.mjs) misura in nanosecondi dall'invio di `go` alla ricezione di `bestmove` con `process.hrtime.bigint()`. Il tempo include il calcolo del consiglio, quando eseguito, e il trasporto della risposta. Restano esclusi l'apertura dei processi, la preparazione, le barriere, i controlli e i salvataggi. Una ricerca alla volta, verificando l'assenza di sovrapposizioni sugli intervalli esterni delle richieste complete.

La modalità Ignora deve produrre lo stesso punto di scelta, gli stessi rami, le stesse proposte e lo stesso consiglio di Attivo. Ignora deve anche riprodurre le righe UCI di C, tolta la sola diagnostica AUTO-02 e normalizzati tempo interno e picco di memoria secondo il [confronto del banco](../../banco/risposta.mjs). I dialoghi di C e Attivo sono disponibili per riuso nel confronto appaiato sulle medesime storie.

## Salvataggio e ripresa

`costo/registro.gz` contiene sessioni, PID, impronte, tempi e risposte UCI. Il contenuto decompresso è una riga di SHA-256 e il JSON a cui si riferisce. Dopo ogni ricerca accettata si scrive tramite file temporaneo, flush e rinomina. La ripresa verifica identità e ordine del prefisso, avvia tre processi, effettua i nuovi riscaldamenti e riparte dalla prima richiesta mancante, anche a metà di una terna. L'arresto conserva le misure già registrate. Un guasto tecnico lascia una diagnosi locale e blocca la ripetizione automatica. Il ricalcolo offline usa solo gli archivi.

`costo.json` contiene le somme dei tempi, i nodi effettivi, i nodi/s, i tempi ai ranghi 12, 60 e 108 su 120 e gli eventuali arresti al limite interno di profondità. Nessuna eliminazione di valori estremi. Il rapporto primario divide la somma dei tempi di Attivo per la somma di C. Il confronto esatto per la soglia è `10 × nsAttivo ≤ 11 × nsC`. Il costo di Ignora documenta quanto richiede produrre il consiglio mantenendo le scelte di C. Le misure a budget di nodi fissato non consentono conclusioni sulla forza a tempo uguale.
