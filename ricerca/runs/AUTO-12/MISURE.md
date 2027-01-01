# AUTO-12 · Misure e decisione prima del torneo

La prova primaria è **E contro A** su 144 radici, con entrambi i colori. Si valuta una sola generazione per volta. Le partite degli studi e dei tornei precedenti rimangono escluse da punteggi e intervalli.

## Campione e punteggio

Il risultato si legge dal punto di vista del primo giocatore nella sigla. Vittoria, patta e sconfitta valgono rispettivamente 1, ½ e 0 punti. La percentuale è 100 volte la somma dei punti divisa per il numero di partite. Il colore indica quello del primo giocatore.

| Chiave | Radici | Partite | Uso |
| --- | ---: | ---: | --- |
| `E-A` | 1–144 | 288 | Primaria |
| `E-A-comuni` | 1–96 | 192 | Sottoinsieme della primaria, stessi identificativi |
| `E-C`, `E-R`, `R-A`, `R-C` | 1–96 | 192 ciascuna | Confronti distinti |
| `E-B1`, `E-B2` | 1–96 | 192 ciascuna | Controlli di E |
| `E-B` | 1–96 | 384 | Sintesi delle due repliche, medesimo peso |

Il calendario contiene 1.440 partite. Le due righe derivate non aggiungono incontri. Nella sintesi dei controlli si sommano le conte e i punti. La percentuale risultante è la media delle due percentuali perché le numerosità sono uguali anche per famiglia e colore.

Per A si sottraggono ai punti di E nelle 192 partite comuni i punti di R sulle stesse radici con gli stessi colori. Si divide per 192 e si moltiplica per 100. Per C si applica la stessa formula. La media attribuisce peso ½ a ciascuno dei due avversari. Si conservano tutte le coppie, comprese quelle con mosse o risultati identici. Le differenze sono in punti percentuali, positive a favore di E. Lo scontro diretto E–R si legge separatamente.

Se i due modelli coincidono si giocano 864 partite. R–A riusa E–A comuni, R–C riusa E–C. Le differenze sono nulle per costruzione. Lo scontro diretto è assente (`null`) e il vantaggio evolutivo rimane indeterminato.

## Intervalli descrittivi al 95%

Si ordinano i nomi delle 24 famiglie con `Array.sort()` e si inizializza una sola volta `random(22081)` di `banco/piano.mjs`. In ognuno dei 10.000 ricampionamenti si estraggono con reinserimento 24 indici da 0 a 23 con `Math.floor(24 * estrai())`. Ciascuna famiglia contribuisce con tutte le sue partite, tante volte quante è stata estratta. La stessa estrazione vale per tutte le serie, per entrambi i colori e per entrambe le repliche.

A ogni estrazione si ricalcolano punteggi, differenze e medie dai punti delle famiglie estratte. Ogni famiglia ha sei radici nella primaria e quattro comuni. I denominatori restano quindi costanti. Gli estremi sono il 250º e il 9.750º valore ordinato, senza interpolazione. Per ciascuna serie la parità è 50%, per le differenze è zero. Un intervallo che tocca o attraversa la parità lascia il confronto incerto. Un intervallo interamente sotto il 50% indica una sconfitta. I confronti usano i valori prima dell’arrotondamento.

## Spesa, azioni e credito

Per ogni giocatore si riparte da saldo zero a ogni partita. La quota T vale 262.144 nodi. Dopo ogni turno proprio fuori libro il saldo varia di T meno i nodi effettivamente spesi. Un’estensione richiede almeno T prima del turno e può spendere al massimo 2T. La fascia dipende dal numero di quote intere prima della decisione e assume i valori 0, 1, 2 o 3 e oltre.

- I nodi medi e la percentuale di turni senza punto utile hanno per denominatore tutti i turni propri.
- Le frequenze di arresto, ricerca ordinaria ed estensione usano solo i turni con punto utile e l’azione effettiva. Se manca il punto utile, la ricerca ordinaria si conta nella spesa ma resta fuori dalle frequenze.
- Il credito medio residuo divide la somma dei saldi finali per le partite concluse. Per fascia, si usa la fascia prima dell’ultimo turno proprio. Una partita senza turni propri contribuisce al totale con saldo zero e non ha una fascia finale.

In ciascuna replica si confronta B con E nelle partite di quella replica. Lo scarto relativo di spesa è 100 × (media B / media E − 1). Per ogni azione si sottrae la frequenza percentuale di E da quella di B. Si richiede uno scarto assoluto entro il 5% per la spesa ed entro 5 punti percentuali per ciascuna delle tre azioni. Gli estremi sono inclusi e si controllano per prodotti incrociati interi, come in AUTO-10.

Le soglie si applicano ai totali di **ciascuna** replica. Anche le fasce riportano denominatori e scarti per rendere visibili squilibri che possono compensarsi nel totale. Una misura senza denominatore è `null`. Se manca una misura richiesta sul totale o una replica supera una soglia, si sospende l’attribuzione ai segnali di E. Le differenze nei turni senza punto e nel credito residuo sono descrittive.

## Criteri e ricalcolo

Il riepilogo richiede il calendario completo, con entrambi i colori, senza duplicati e con i conti dei turni verificati. Le anomalie impediscono la candidatura e la segnalazione. Una prova incompleta non produce un verdetto definitivo.

- **E resta candidato** se entrambi i controlli sono comparabili, i limiti inferiori superano il 50% contro A nella primaria, contro C, contro R e nella media contro B, e il punteggio osservato supera il 50% contro ciascuna replica B. Se manca un requisito si mantengono A e C. Con finalisti coincidenti il requisito sul diretto rimane insoddisfatto.
- **R viene segnalato per conferma indipendente** se entrambi i limiti inferiori contro A e C superano il 50% sulle radici comuni. I controlli di E non intervengono nella scelta. R non subentra a E.

La lettura riguarda questi finalisti. Una sola genealogia non dimostra una superiorità generale del metodo.

In `auto12/esito.mjs`, `riepilogo(partite, sim, coincidenti)` restituisce `esito` con prove, differenze, criteri ed esclusioni, `famiglie` con conte e punteggi anche per colore, e `confronto` con i profili dei giocatori e gli scarti per replica e fascia. Dalla cartella `ricerca` si possono ripetere i test sintetici con `node --test auto12/esito.test.mjs`.
