# AUTO-03 · Calendario del torneo

[Generatore](../../auto03/aperture.mjs) · [Test su dati sintetici](../../auto03/aperture.test.mjs) · [Regole di partenza](../AUTO-02/APERTURE.md)

Una volta conclusa la rianalisi, il programma fissa 48 aperture in 12 famiglie, quattro per famiglia. Da ciascuna apertura si giocano quattro partite, con A prima col Bianco e poi col Nero contro C, quindi con gli stessi colori contro H. Per l'apertura numero `k` si usano le coppie `2k − 1` e `2k`, gli ID da `4k − 3` a `4k`. L'ordine di conclusione delle partite non interviene nella scelta delle linee.

## Posizioni escluse

Il [controllo storico di AUTO-02](../../auto02/aperture-storico.mjs) ricostruisce le esclusioni fino a P04-05, i due archivi P03-01 e P03-01-SEL e la campagna AUTO-01. Verifica le 335.301 orbite antecedenti ad AUTO-01, le 64.649 semimosse fuori libro di AUTO-01 e le sue 2.562 orbite di rianalisi. Sono comprese le riserve e le linee mai utilizzate dei calendari. Restano escluse 71 famiglie.

Per AUTO-02 il programma verifica il [manifesto](../AUTO-02/SHA256SUMS) e le impronte del campione e dei confronti. Per tutte le 3.840 storie esclude la radice, i figli delle decisioni finali di C e delle priorità disponibili, anche a mossa invariata, e le risposte osservate nelle rianalisi. Verifica le FEN dei figli e dei seguiti rigiocandone le mosse. Tutte le posizioni S/S di sviluppo sono già comprese in P03-01. Si aggiungono le posizioni passate dal ciclo AUTO-03, compresi i figli rianalizzati e i loro seguiti. Per queste esclusioni si usano solo posizioni e mosse.

Le chiavi confrontano [orbite di posizioni](../../replica/simmetrie.mjs), conservando turno, diritti di arrocco ed en passant legale, ignorando i contatori. Si escludono trasposizioni e simmetrie ammesse. Ogni radice deve essere distinta, estranea allo storico e assente da tutti i prefissi propri, incluso il proprio cammino. Si controllano anche i prefissi di una linea aggiunta dopo la scelta della radice. I prefissi possono essere comuni a più linee.

## Criterio di costruzione

1. Si usano il [catalogo locale](../P04-02/fonte) e la [normalizzazione del pilota](../../selezione/famiglie.mjs). Come in AUTO-02 si ammettono fonti da una a dodici semimosse. Si ordinano le famiglie per numero decrescente di righe ammesse, poi per nome della famiglia in ordine ASCII. In ogni famiglia si visitano prima le linee più lunghe, a parità nell'ordine del catalogo.
2. Ogni fonte riceve almeno due aggiunte legali e raggiunge almeno otto semimosse. L'ordinamento privilegia la risposta SAN più frequente alla SAN precedente nel catalogo per il lato al tratto, poi la frequenza della mossa per quel lato, infine l'ordine ASCII. Per le prime due aggiunte si provano coppie di indici da 0 a 15 per somma crescente, poi primo indice crescente. Per ogni coppia si scorrono le fonti della famiglia. Seguono eventuali aggiunte con indice zero.
3. La fonte deve essere il prefisso di catalogo più lungo della linea. La radice deve avere almeno due mosse legali ed essere giocabile. Si prendono le prime 12 famiglie in grado di fornire quattro linee ciascuna rispettando tutte le esclusioni. Se una famiglia non copre la quota, le sue scelte provvisorie vengono rilasciate. Sotto 12 famiglie la prova si arresta.
4. Si usa il [generatore del banco](../../qualita/base.mjs) con seme 53105. All'ammissione si mescolano le linee della famiglia. Per ciascuno dei quattro giri si rimescola la lista dei nomi ordinati per ASCII e si prende una linea per famiglia.

Il registro `separazione` riporta i conteggi e le impronte delle orbite, le intersezioni, gli scarti e le fonti TSV per famiglia. L'impronta di ogni insieme è lo SHA-256 del JSON compatto delle chiavi ordinate. Le estensioni legali non garantiscono equilibrio teorico. Anche quando più aperture derivano da un'unica fonte, il [ricampionamento](STATISTICHE.md) mantiene insieme l'intera famiglia.
