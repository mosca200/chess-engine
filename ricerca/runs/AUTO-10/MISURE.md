# AUTO-10 · Misure e criteri di decisione

## Punteggi del torneo

Il [riepilogo automatico](../../auto10/esito.mjs) richiede tutte le 1.440 partite. Per ogni radice controlla le cinque coppie con entrambi i colori e la corrispondenza di famiglia, posizione e sequenza di apertura. Ci sono 144 radici distinte, sei per ciascuna delle 24 famiglie. Una fase incompleta resta senza verdetto.

In ogni coppia il primo nome indica il giocatore cui si riferiscono punteggio e colore. Una vittoria vale un punto, una patta mezzo e una sconfitta zero. Le serie A–B1, A–B2, B1–C, B2–C e A–C hanno 288 partite ciascuna. Si usano solo le partite di AUTO-10.

**La misura primaria A–B è la media aritmetica delle percentuali di A contro B1 e B2.** Con due serie di uguale dimensione si calcola come 100 volte la somma dei punti di A divisa per 576. B–C riassume allo stesso modo i risultati di B1 e B2 contro C. Le due righe di sintesi sommano anche vittorie, patte, sconfitte e punti. A–C compare una sola volta.

### Ricampionamento comune per famiglia

Il programma ordina i nomi delle famiglie con `sort()` e usa [Mulberry32](../../banco/piano.mjs) con seme 20081. In ciascuna delle 10.000 estrazioni prende 24 famiglie con reinserimento. Ogni occorrenza porta con sé tutte le 60 partite della famiglia, incluse le sei radici, i due colori e le cinque serie. Ricalcola le percentuali e le due medie all’interno dell’estrazione, sia complessivamente sia per colore.

Gli intervalli descrittivi al 95% usano il 250° e il 9.750° valore in ordine crescente, contando da uno. Un intervallo che include il 50% lascia aperta la possibilità di parità e non dimostra equivalenza.

## Spesa nei confronti diretti

Si misurano separatamente A–B1 e A–B2. Le medie dei nodi sono rapporti fra nodi addebitati e turni propri fuori libro, inclusi i riusi e i turni senza punto utile. Le percentuali di arresto, prosecuzione ordinaria ed estensione usano invece come denominatore i soli turni che raggiungono il [punto utile](STRATEGIE.md). Conta l’azione effettiva anche se la ricerca termina prima del tetto. Senza punto utile il limite resta ordinario e il turno compare nel conteggio separato `senzaPunto`.

Il saldo parte da zero per ciascun colore in ogni partita. A ogni turno proprio si aggiunge T = 262.144 e si sottraggono i nodi effettivi. Le fasce `0`, `1`, `2`, `3+` dipendono dal numero di quote intere prima dell’accredito, raggruppando tutti i saldi da 3T in su. Ogni saldo finale entra una sola volta nel residuo totale. Nel dettaglio per fascia conta la fascia dell’ultimo turno del giocatore. La media del residuo usa il numero di partite concluse nel gruppo. Una partita senza turni propri contribuisce con zero al totale e non entra in alcuna fascia.

Tutti gli scarti hanno il segno di B meno A. Ogni replica deve rispettare insieme le seguenti tolleranze sui valori aggregati.

| Misura | Calcolo dello scarto | Intervallo ammesso |
| --- | --- | --- |
| Nodi medi per turno | 100 × (media B − media A) / media A | da −5% a +5% |
| Ciascuna delle tre azioni | percentuale di B − percentuale di A | da −5 a +5 punti percentuali |

Il programma confronta prodotti interi prima di arrotondare. Se manca un denominatore, lo scarto è `null` e la tolleranza aggregata non è verificata. Solo gli scarti aggregati in tabella determinano la comparabilità. Gli scarti per fascia, la percentuale di turni senza punto e i saldi finali sono descrittivi. Una replica fuori tolleranza rende il controllo non comparabile anche se la media tra le repliche rientra nei limiti.

## Interpretazione

Solo un torneo completo, regolare e con entrambe le repliche comparabili può sostenere il valore dei segnali. Occorre che A superi il 50% contro B1, contro B2 e contro C e che il limite inferiore dell’intervallo primario superi il 50%. Le disuguaglianze sono strette. In presenza di anomalie o di un controllo sbilanciato si sospende l’attribuzione.

Se A e B in media superano C e il confronto diretto resta incerto, la flessibilità di spesa potrebbe essere utile anche se il contributo dei segnali rimane incerto. Il resoconto distingue il risultato medio di B dalle singole repliche. C-PVS resta il riferimento. La prova non comporta promozioni automatiche, stime Elo né conclusioni a tempo uguale.

A torneo concluso, `esito.json` riporta i punteggi complessivi, gli intervalli e la decisione. `famiglie.json` contiene i totali per colore e il dettaglio di ciascuna famiglia. `confronto.json` documenta spesa, azioni, scarti e tolleranze. I [test sintetici](../../auto10/esito.test.mjs) si eseguono dalla radice del progetto con `node --test ricerca/auto10/esito.test.mjs`.
