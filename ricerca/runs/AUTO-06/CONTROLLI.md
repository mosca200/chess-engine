# AUTO-06 · Come tornare alle stesse storie di AUTO-05

[Ricostruzione](../../auto06/controlli.mjs) · [Prove sintetiche](../../auto06/controlli.test.mjs) · [Piano AUTO-05](../AUTO-05/piano.json) · [Indice delle impronte](../AUTO-05/SHA256SUMS)

## Campioni della diagnosi

Si usano tutte le 2.285 righe dei sei controlli di D, nell'ordine degli archivi `cicloN/D/controllo.json.gz`. Le 372 righe di `ciclo6/R/controllo.json.gz` formano un confronto separato. Non si aggiungono posizioni personali o di tornei finali. I campioni, le risposte UCI e i giudizi di questa diagnosi non entrano nel selettore.

| Ciclo | Genitore | Variante scelta |
|---:|---|---|
| 1 | C | D13 |
| 2 | C | D23 |
| 3 | C | D33 |
| 4 | C | D41 |
| 5 | C | D51 |
| 6 | D51 | D61 |

Il programma controlla l'impronta del manifesto e del piano di AUTO-05 e verifica ogni archivio usato rispetto al manifesto. Controlla i pesi di C, le reti, le identità degli eseguibili registrati, l'abbinamento fra ID e calendario e le opzioni del banco. I turni del genitore provengono dai lotti `controlloN/uci/*.jsonl.gz`. Le chiavi hanno la forma `D1/partita/semimossa` fino a `D6/partita/semimossa` e `R6/partita/semimossa`. Gli ID restano quelli fisici del calendario, anche quando il blocco di R comincia dopo le dodici partite di D.

Per ogni partita si ripercorrono da startpos il libro e tutte le mosse registrate, verificando posizione UCI completa, tratto, versione, modalità PVS, TT da 120 MiB, budget di 262.144 nodi salvo protezione a 128 livelli e ultima decisione. Per ciascuna storia campionata si verificano anche la FEN a sei campi, la legalità delle preferenze di ogni livello, la mossa del genitore, la previsione statica, la stima PVS corrente e quella quattro semimosse dopo. Le probabilità sono orientate al Bianco e l'esito è verificato sulla posizione terminale della partita del genitore. La storia trasmessa alla nuova ricerca termina immediatamente prima della mossa campionata. Nessun dato successivo viene comunicato al motore.

Per D, [seleziona](../../auto05/esito.mjs) ricalcola l'intero oggetto `selezione.json` dalle quattro proposte, dai rispettivi pesi, dai campioni di studio e controllo e dai calendari. Il risultato deve coincidere con il registro originale, inclusi i dettagli per partita e famiglia. La decisione della sfida deve riprodurre la successione dei genitori. Per il confronto comune il genitore registrato è R24. Si mantengono il seguito e l'esito di R24 anche nel confronto fra C e D51.

## Coppie a colori invertiti

Per ogni `sfidaN` si usano le 32 partite di D. Si raggruppano per apertura e si richiedono 16 coppie con identiche mosse di libro, FEN e famiglia, a colori invertiti. L'ordine della coppia pone per prima la partita con la variante al Bianco. Si contano le **semimosse comuni fuori libro**, esclusa la prima mossa diversa. A ogni turno confrontato le due richieste UCI devono coincidere sulla storia completa, anche quando inizia il Nero. Alla prima divergenza si registrano la storia, la semimossa assoluta, il tratto e le risposte distinte del genitore e della variante. Non si confrontano mosse successive, neanche se le due linee tornano sulla stessa posizione.

Per una coppia interamente identica devono coincidere anche lunghezza, esito, motivo di termine e posizione finale. A colori invertiti questo assegna sempre un punto su due alla variante. Il riepilogo conserva per ciclo la somma, la mediana e gli estremi delle lunghezze comuni, il numero di coppie identiche e divergenti, i punti in entrambi i gruppi, le vittorie, le patte e le sconfitte della variante. La sfida usa aperture diverse dal controllo in cui la variante è stata scelta fra quattro. I punti descrivono le partite complete e non stimano l'effetto causale della prima mossa diversa.
