# AUTO-08 · Alberi e diversità

## Dati e scelta

L'albero è un dato JSON. Una foglia è una delle stringhe `"A"`, `"C"` o `"S"`. Un nodo è la lista `[segnale,soglia,ramoVero,ramoFalso]`. Si scende a sinistra se il valore è minore o uguale alla soglia. Ogni segnale compare al massimo una volta nell'intero albero, con un limite complessivo di tre nodi di decisione. La dimensione usata in parità è il numero di decisioni dopo la riduzione ricorsiva dei nodi con due figli identici.

Il banco invia all'interprete soltanto una riga di JSON compatto `[albero,"FEN",credito]`. La risposta è una sola lettera, prima della ricerca. Il saldo precede l'accredito del turno corrente. La FEN viene dalla storia già giocata. Nessun identificativo è tra gli ingressi. Il processo mantiene l'ordine delle richieste e ricrea l'albero e i segnali a ogni riga. Un errore invalida la coda. La scelta si controlla anche con un'implementazione indipendente in JavaScript, utilizzabile offline senza binari.

| Segnale | Valore | Soglie in ordine di estrazione |
| --- | --- | --- |
| `credito` | Saldo personale in nodi | 0, 131071, 262143, 524287 |
| `semimosse` | Semimosse già giocate da startpos, incluse quelle di libro | 20, 32, 48, 64, 80, 96, 128 |
| `stasi` | Semimosse dall'ultima presa o mossa di pedone, quinto campo FEN | 0, 1, 3, 7 |
| `pedoni` | Pedoni dei due colori | 6, 8, 10, 12, 14 |
| `pezzi` | Cavalli, alfieri, torri e donne dei due colori | 2, 4, 6, 8, 10, 12 |
| `donne` | Donne dei due colori | 0, 1 |
| `saldo` | Materiale di chi muove meno quello opposto, pedone 1, cavallo e alfiere 3, torre 5, donna 9, re 0 | −4, −2, −1, 0, 1, 3 |
| `centro` | Case occupate nel rettangolo da c3 a f6, estremi inclusi | 3, 5, 7, 9, 11 |

## Proposte e genealogia

Ogni gruppo inizia con il genitore e riceve quattro proposte accettate in ordine di estrazione. L'identificativo conserva il percorso, la generazione e l'ordine di accettazione. Il genitore mantiene il suo ID originale. Il generatore è `rng` xorshift32 di AUTO-01. I semi sono 18011 per ER, 18022 e 18023 per E, 18032 e 18033 per R. Ogni estrazione da una lista usa l'indice intero restituito da `rng` sulla sua lunghezza. Anche una lista di lunghezza uno consuma un'estrazione.

ER e R estraggono da zero il numero di decisioni fra 1, 2 e 3. Con n decisioni, il ramo vero riceve un numero di decisioni estratto fra 0 e n−1 e il ramo falso riceve le restanti n−1 meno quelle assegnate al ramo vero. Si estraggono il segnale tra quelli disponibili nell'ordine della tabella, poi la soglia nella sua lista. Si procede ricorsivamente sul ramo vero e poi sul falso, togliendo i segnali già usati. A quota zero si estrae una foglia dalla lista A, C, S. R usa il genitore come termine di confronto per diversità e punti. La generazione delle sue proposte ignora l'albero, la genealogia e gli esiti precedenti.

E parte ogni volta dal proprio genitore e sceglie, in quest'ordine, tra tre tipi di modifica equiprobabili. La posizione da cambiare si estrae tra quelle ammissibili in visita anticipata, ramo vero prima del falso. Il campo `via` contiene una V o una F per ogni arco a partire dalla radice. Il campo `nuovo` conserva la sostituzione prima della riduzione.

1. **Decisione**. Si mantengono i figli. Si estrae un segnale escludendo quelli degli altri nodi. Se si ripete il segnale originale si esclude la sua vecchia soglia.
2. **Foglia**. Si estrae una delle altre due modalità.
3. **Sottoalbero**. Si sostituisce un sottoalbero diverso dalla radice. Per una decisione si estrae la nuova dimensione da zero fino al massimo compatibile con le decisioni esterne. Per una foglia si parte da uno, quindi si escludono le foglie quando il genitore ha già tre decisioni. Si genera come per ER, tenendo occupati i segnali esterni.

Se il genitore è una singola foglia, solo l'espansione può creare una proposta variabile. E espande allora la radice con la stessa regola dei sottoalberi, fra una e tre decisioni. Nessun tipo di proposta assegna modalità a mano.

## Verifiche e scarti

Il campione di comportamento contiene le 5.920 storie di apprendimento di AUTO-03 nell'ordine originale, verificate con l'archivio di studio di AUTO-06. Ogni FEN è ripetuta, nell'ordine, con saldo 0, 131072, 262144 e 524288. Sono 23.680 casi a peso uguale. I saldi sono scenari prefissati, indipendenti dal credito che si osserverà nelle partite. L'ID resta solo nel registro del campione.

Si riduce ogni proposta e si applicano in ordine gli stessi filtri in tutti i gruppi, senza eccezioni per le mutazioni.

- `costante` scarta una sola foglia. La foglia A è ammessa come genitore.
- `identica` scarta una funzione uguale a una già presente, anche con diversa disposizione delle decisioni. Per ogni segnale della coppia si prendono le soglie distinte e il massimo più uno. Il prodotto cartesiano contiene un rappresentante per ogni combinazione degli intervalli a risposta costante. Si confrontano così tutte le combinazioni dei segnali interi, senza ipotizzare quali siano raggiungibili insieme su una scacchiera.
- `concentrazione` scarta una modalità sopra il 90% dei casi.
- `rara` scarta una foglia raggiunta in meno del 2% dei casi.
- `vicina` scarta una proposta che cambia modalità in meno del 5% dei casi rispetto anche a una sola strategia già accettata, incluso il genitore.

Si arresta la generazione se 10.000 tentativi non bastano. Il registro conserva i tentativi e gli scarti per ragione. Per ogni strategia riporta i conteggi per foglia e modalità, l'impronta SHA-256 delle lettere concatenate nell'ordine del campione, il numero di scelte diverse dal genitore in `cambi` e le distanze dalle strategie precedenti del gruppo. Questi conteggi caratterizzano le proposte. La selezione dipende dai punti giocati e dalle regole di parità del piano.

## Riproduzione

Dalla radice della copia, con la stessa cartella di strumenti usata per il motore in `$strumenti`, si può compilare il solo interprete C++20. I test usano posizioni sintetiche e includono il confronto delle due implementazioni quando il binario è presente.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ricerca/auto08/compila.ps1 $strumenti
node --test --test-reporter=spec ricerca/auto08/alberi.test.mjs
```

Il binario locale è `ricerca/build/interprete.exe`. Il piano congela la sua impronta. I dati delle strategie restano separati dal programma.
