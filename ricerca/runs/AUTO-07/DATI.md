# AUTO-07 · Origine, filtri e separazione dei dati

[Estrazione](../../auto07/dati.mjs) · [Test sintetici](../../auto07/dati.test.mjs) · [Controlli e scarti per ID](controlli.json)

Prima delle misure il programma congela tre insiemi ordinati. Le storie contengono le mosse UCI dalla posizione iniziale fino all'istante prima della scelta. Il campo `ply` è il numero della semimossa da scegliere, contando da uno. La FEN conserva tutti e sei i campi. Per le coppie si aggiungono esattamente due figli, ordinati per mossa UCI crescente. Il codice della fonte, la partita, la storia e le mosse servono alla ricostruzione e alle verifiche. La rete riceve soltanto la posizione del singolo figlio.

## Studio

Il file [studio.json.gz](studio.json.gz) segue l'ordine originale delle righe di ciascun archivio.

1. Prima le rianalisi dei cicli 1–5 di AUTO-05, in ordine di ciclo. Si leggono i confronti fisici DR dei primi due cicli e quelli D dei tre successivi. Il codice `A5/ciclo1/DR/partita/ply` indica una riga di `AUTO-05/ciclo1/DR/confronti.json.gz`. Una richiesta congiunta di D e R tiene un solo posto. La famiglia e le mosse provengono dal campione D e dal registro della partita di studio fra due C. Si controllano anche la corrispondenza con le radici archiviate e la firma della rianalisi.
2. Poi le divergenze di [AUTO-06 nello studio](../AUTO-06/studio/giudizi.json.gz). L'ID `S/n` conserva il numero n della riga originaria di AUTO-03. Si esige la corrispondenza fra le 5.920 storie di AUTO-06 e le righe di apprendimento di AUTO-03.

Il programma verifica prima delle intersezioni l'attesa di 634 coppie da AUTO-05 e 224 da AUTO-06, in otto famiglie complessive. Scarti e riusi sono registrati, senza ricampionare.

## Diagnosi e verifica

- [Diagnosi statica](diagnosi.json.gz). Stessa procedura sui blocchi di AUTO-06 da D1 a D6 e infine R6, con ID originali `blocco/partita/ply`. Le risposte storiche dei genitori rimangono distinte dalle rianalisi profonde di C. Una risposta profonda con una fonte precedente deve combaciare per posizione UCI completa, motore, opzioni, quota, tempi e righe. Le coppie non entrano nell'addestramento.
- [Verifica della mossa](verifica.json.gz). Tutte le 1.760 storie delle 110 partite nelle due famiglie riservate del [campione AUTO-03](../AUTO-03/sviluppo/campione.json.gz), 16 turni per partita. Gli ID `V/n` seguono l'ordine originale. Il filtro usa il campo di appartenenza e la lista delle famiglie riservate. I giudizi storici di quella verifica restano esclusi.

## Controlli

Si verificano le impronte dei manifesti e dei singoli file aperti. Il programma rigioca le partite da startpos, controlla il prefisso di ogni storia, la FEN e il tratto. Rilegge richieste e risposte per ciascun figlio dalle rianalisi di [AUTO-05](../../auto04/analisi.mjs) e [AUTO-06](../../auto06/ricerca.mjs), con TT da 120 MiB. Si confrontano la posizione del figlio, i nodi, i livelli completati, la risposta e la FEN successiva. Le posizioni terminali si controllano con l'arbitro del banco.

Se il motore al tratto nel figlio restituisce +56 cp, il valore per chi ha scelto quel figlio alla radice è −56 cp, con entrambi i colori. Si ricostruiscono anche il valore precedente e la stabilità. Si accetta una coppia solo quando entrambi i figli sono senza prova, stabili entro 45 cp fra i due livelli finali, con 2.097.152 nodi e valore assoluto inferiore a 28.001 cp. Anche due giudizi identici sono ammessi. La soglia di 40 cp riguarda soltanto la misura dell'ordine nella diagnosi.

## Sovrapposizioni

Si confrontano le [orbite](../../replica/simmetrie.mjs) delle radici e dei figli fra le tre partizioni. Per la verifica si proteggono preventivamente **tutte le mosse legali**, dato che le nuove scelte non sono ancora note. Una coincidenza esatta di FEN, una trasposizione che cambia solo i contatori o una simmetria ammessa hanno lo stesso effetto. L'arrocco, il tratto e l'en passant legale fanno parte della chiave. Hanno priorità, in ordine, la verifica integrale, lo studio, la diagnosi. Una collisione fra partizioni elimina l'intera coppia del gruppo successivo.

Si conserva la prima coppia ammissibile per storia completa, anche nei riusi fra D e R6. All'interno di una partizione possono esistere legami fra storie diverse, per esempio un figlio che diventa la radice di un altro turno della stessa partita. Si segnalano tali coincidenze senza eliminare storie distinte.

Nel file [controlli.json](controlli.json), `origini` conta le righe e i filtri di ciascun archivio. `scarti` riporta ogni ID escluso e i motivi, comprese le righe senza figli perché le mosse concordano. `riusi` documenta richieste condivise e riferimenti UCI. `collisioniInterne` riporta gli incontri con la prima posizione della stessa orbita nella partizione. `ripartizione` dà le numerosità finali, il numero di orbite protette e i quasi pareggi con scarto assoluto minore di 40 cp.
