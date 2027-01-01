# AUTO-10 · Aperture e riserve

[Generatore](../../auto10/aperture.mjs) · [Test sintetici](../../auto10/aperture.test.mjs) · [Regole di AUTO-09](../AUTO-09/APERTURE.md) · [Simmetrie](../../replica/simmetrie.mjs)

## Calendario comune

Ogni confronto usa le stesse **144 radici**, una volta per colore. Sei giri di 24 famiglie producono 288 partite per confronto, 1.440 in totale. Si congelano anche sei riserve per famiglia, altre 144 radici. Il torneo ha una fase unica. Le posizioni raggiunte in partita, gli esiti e le eventuali riprese lasciano invariato il calendario.

## Posizioni da escludere

Per ogni archivio si verifica l'impronta SHA-256 del manifesto e di ciascun file letto. Il programma ricostruisce l'indice storico di AUTO-09 fino ad AUTO-08, inclusi studio, proposte e risposte delle rianalisi, prefissi, riserve e continuazioni. Il riepilogo completo deve coincidere con il [verbale di AUTO-09](../AUTO-09/controlli.json), che registra 759.132 orbite e 1.340 radici dal torneo di AUTO-03.

Per aggiungere AUTO-09 il programma esegue tre controlli.

1. Ripercorre il libro delle 144 titolari e delle 144 riserve e verifica le FEN. Confronta le impronte delle titolari, delle riserve, della loro unione e dei 912 prefissi distinti con il verbale.
2. Ricostruisce il [calendario di AUTO-09](../AUTO-09/calendario.json) dalle titolari e lo confronta con quello archiviato. Rigioca tutte le [1.728 partite](../AUTO-09/uci) nei 54 lotti UCI da 32. Verifica gli identificativi, le aperture, la progressione delle semimosse, la legalità delle mosse e le posizioni finali. Le semimosse fuori libro devono essere 190.260, come nel [consuntivo](../AUTO-09/VERIFICHE.md).
3. Aggiunge all'indice ogni posizione di libro e ogni continuazione, compresa la posizione finale. Alle radici protette aggiunge tutte le 288 orbite di AUTO-09, per un totale di 1.628. Il registro delle esclusioni riporta conteggi e impronte degli insiemi. Le vecchie partite servono solo per le esclusioni.

La chiave è l'orbita della posizione normalizzata da chess.js. Comprende tratto, diritti di arrocco ed en passant legalmente disponibile. Ignora i contatori e identifica trasposizioni e simmetrie ammesse dal banco. Le 288 nuove radici, riserve incluse, devono essere distinte ed esterne allo storico e a tutti i nuovi prefissi. I prefissi possono condividere tratti di libro, ma devono evitare tutte le radici protette.

## Scelta e ordine delle linee

Il [selettore di AUTO-09](../../auto09/aperture.mjs) riceve l'indice aggiornato. Considera le famiglie delle finali di AUTO-03, AUTO-04 e AUTO-05, in quest'ordine. Per ciascuna fonte prende in ordine alfabetico le prime otto famiglie note e distinte che offrono dodici linee ammissibili. Esclude le famiglie dello studio di AUTO-03 e dei tre campioni di AUTO-07. I nomi delle **nove famiglie inedite** devono coincidere con quelli riservati in AUTO-08 e AUTO-09.

Si usano le fonti da una a dodici semimosse del [catalogo locale](../../conferma/aperture.mjs), dalla più lunga alla più breve e poi in ordine di catalogo. Ogni linea aggiunge almeno due semimosse e ne conta almeno otto in totale. Per le prime due aggiunte si provano le coppie di indici da 0 a 15 ordinate per somma e poi per primo indice. Ogni coppia scorre le fonti della famiglia. Le aggiunte successive usano l'indice zero. Si ordinano le mosse legali per frequenza decrescente nel catalogo come risposta all’ultima mossa, poi per frequenza decrescente per il colore al tratto e infine per SAN crescente. La fonte deve rimanere il prefisso di catalogo più lungo. Si scartano le estensioni impossibili, le posizioni terminali e quelle con una sola mossa legale.

Per ciascuna famiglia il generatore ripristina l'ordine di accettazione delle prime sei linee usando gli indici e la fonte. Un unico [mescolatore Fisher–Yates](../../qualita/base.mjs) con seme **20061** permuta queste sei titolari. Le sei riserve restano in ordine di accettazione. A ogni giro lo stesso flusso permuta la lista alfabetica delle 24 famiglie e si usa la successiva titolare di ciascuna.

Una famiglia incompleta lascia libere tutte le sue scelte provvisorie. Se una fonte non offre otto famiglie complete, il programma restituisce un calendario vuoto e registra quante sono disponibili prima di giocare.
