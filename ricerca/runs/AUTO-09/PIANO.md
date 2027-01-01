# AUTO-09 · Piano prima del torneo

La misura primaria è il punteggio diretto di **R34 contro A**. R34 è stato individuato dopo aver visto i risultati di AUTO-08. Qui il programma ne verifica la provenienza e lo congela senza proporre alternative. I risultati precedenti non contribuiscono al punteggio. Il [mandato](../../../ORCHESTRATORE.md) è quello di `cd9e5fa`. Solo nella copia sperimentale è stato incorporato AUTO-08 a `6aeeb8c`.

## Dati e ordine delle operazioni

- Il [piano macchina](piano.json) lega le impronte del codice, dell'interprete C++20, dei due eseguibili, del modello A e dei pesi C alle regole fissate qui e nei documenti su [strategie](STRATEGIE.md), [aperture](APERTURE.md) e [misure](MISURE.md). Il controllo attraversa i piani precedenti, verifica il manifesto di AUTO-08 e confronta i mandati nelle rispettive revisioni.
- Con il cronometro avviato si ricostruiscono la genealogia e la tabella di M dai soli turni di R34 nella terza generazione. Si preparano le esclusioni storiche, 144 aperture nuove e 144 riserve di 24 famiglie note esterne allo studio. Si preservano le nove famiglie inedite. Se il campione non è realizzabile si registrano i limiti prima di giocare.
- Si registrano in Git strategie, tabella, controlli, radici, riserve e calendario prima della prima partita. Semi 19011 per M, 19061 per le aperture e 19081 per il ricampionamento comune. Ogni estrazione di M è associata alla radice, al colore e al turno proprio. La tabella rimane immutata anche se il profilo osservato di M si discosta da quello di R34.
- Il [calendario](../../auto09/calendario.mjs) è composto da sei blocchi di 288 partite. Ogni blocco comprende una radice per famiglia. Si percorrono le 24 radici per ciascun confronto e poi si invertono i colori. L'ordine iniziale è R34–A, R34–C, R34–M, A–C, A–M, M–C. A ogni blocco si ruota di un posto verso sinistra e si inverte il colore iniziale del primo giocatore di ciascun confronto. Le assegnazioni seguono gli ID in ordine, senza attendere la fine delle altre partite al cambio di blocco.
- Vittoria un punto, patta mezzo. A 1.728 partite complete il programma verifica i flussi di M, i costi e le sequenze, ricampiona le 24 famiglie 10.000 volte e ricalcola il minimo dei tre punteggi di R34 a ogni replica. Gli intervalli al 95% sono descrittivi. Una sola decisione è ammessa. R34 resta candidato da confermare se segna **più di 144 punti su 288 in ognuno** dei confronti con A, C e M, con controllo comparabile e nessuna anomalia. Per il confronto diretto con M si ammettono scarti assoluti fino a 5 punti percentuali sulla quota di A e sui cambi per transizione, fino al 5% sui nodi per turno rispetto a R34. Oltre le tolleranze si sospende il giudizio sulla scelta contestuale. C-PVS resta stabile.

## Banco, credito e ripresa

Si riusano [coda e controllo della simultaneità](../../auto08/coda.mjs), [registri, fonti e verifica di AUTO-08](../../auto08/partite.mjs) e [interprete originale](../../auto08/interprete.cpp). Dodici partite simultanee con riassegnazione immediata. Ciascun flusso ha un processo per C e uno per A. Cerca solo quello scelto, con un thread, PVS, TT da 120 MiB reinizializzata, ponder spento e nessun orologio scacchistico. L'unico comando è `go nodes 262144`. A usa il modello di AUTO-03 e può fermarsi prima o arrivare a 524.288 nodi con almeno 262.144 di saldo preesistente. Ogni giocatore parte da zero fuori libro. Il credito rimane personale nella partita anche quando si cambia modalità.

Il banco esegue [la scelta](../../auto09/turni.mjs) prima della ricerca e la controlla con una seconda implementazione per R34. Per M conserva anche la riga, l'intero estratto e le coordinate. La chiave di riuso lega alla stessa richiesta l'intera storia, FEN, modalità, credito, politica, binari, modello, pesi, opzioni e per M anche l'estrazione. La risposta viene addebitata in nodi al giocatore anche se è riusata. Il costo fisico conta solo le fonti originali. A pari storia, modalità e credito si controlla la coerenza anche fra politiche diverse.

I salvataggi per ID con impronta interna sono sincronizzati e rinominati con tentativi ripetuti in caso di blocco temporaneo. La conferma della fonte precede il riuso. In pausa, una copia per ID e un indice permettono il recupero senza una stringa monolitica. In caso di errore tecnico si conserva la diagnosi senza attribuire una vittoria. I test coprono anche interruzione, ripresa dopo errori di rinomina, prefissi comuni dei flussi di M, parità con il C++ e prove dei due motori su storia sintetica.

## Comando unico

Da radice, con Node 24.19.0, chess.js del laboratorio e gli eseguibili congelati di AUTO-08, nella copia di sviluppo con piano già registrato in Git.

```powershell
node ricerca/auto09/avvia.mjs
```

Il limite cumulativo di 7.200 secondi comprende dati, calendario, partite, misure e riprese. Sviluppo, compilazione, pause e redazione sono esterni. L'[orologio](../../auto07/tempo.mjs) salva ogni cinque secondi durante il gioco e ai passaggi di fase. Riserva 30 secondi alla chiusura. Ctrl+C o un file `ARRESTA` nella cartella `%TEMP%\Andrea-AUTO-09-v1\sessione` chiedono la pausa. Dopo aver rimosso l'eventuale segnale si usa di nuovo lo stesso comando. Al limite si conserva il parziale senza verdetto e senza riavvio automatico. Solo con nuova autorizzazione si può usare `node ricerca/auto09/avvia.mjs riprendi`.

## Verifica separata

```powershell
node ricerca/auto09/avvia.mjs verifica
```

La verifica rilegge l'archivio concluso in una copia pulita, senza binari e senza rete. Rigenera strategie, tabella, calendari e riserve, ripercorre la coda, rigioca le partite dall'inizio e verifica ogni scelta, estrazione, addebito e riuso. Controlla i PGN, i dati UCI, le misure e il verdetto. A consegna sigillata controlla anche il manifesto SHA-256.
