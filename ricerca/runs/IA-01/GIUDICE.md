# Giudice offline di IA-01

Il giudice gira una volta, in un solo processo e su un solo thread, dopo la raccolta delle prove rapide. Usa la scacchiera di S. Non conosce la valutazione, la famiglia, il risultato o le mosse future. ID e semimossa controllano soltanto l'ordine del lavoro e identificano il risultato.

## Protocollo

`ricerca/ia01/giudice.cpp` legge da stdin righe UTF-8 senza BOM nel formato `id ply A F|P [storia]`. Ogni storia parte dalla posizione iniziale e contiene le `ply − 1` mosse UCI **precedenti** ad A. L'ingresso è in ordine strettamente crescente per coppia numerica ID e semimossa. La selezione e la deduplicazione a parità di storia e A avvengono a monte. Una riga rappresenta entrambe le modalità quando coincidono.

- `F` indica una prova di matto già convalidata che usa sole forzanti dell'attaccante. Basta per attribuire `forzanti = matto`.
- `P` richiede anche il controllo esaustivo delle sole forzanti dopo A. La prova rapida con una tranquilla lascia ancora aperta la possibilità di una diversa soluzione per sole forzanti.

Una riga JSON per richiesta riporta `id`, `ply`, `a`, `esito` (`difesa`, `tutte perdono entro tre`, `ignoto`), la prima `difesa` UCI dimostrata oppure `null`, e `forzanti` (`matto`, `escluso`, `ignoto`). Soltanto `escluso` insieme alla prova rapida di matto dimostra la necessità di una tranquilla. Una difesa esclude il matto nell'orizzonte e non dà garanzie sul seguito della partita.

## Prova e confutazione

1. Si provano tutte le mosse legali diverse da A, fino alla prima difesa dimostrata o al limite. Per ciascuna si cerca un matto entro tre turni dell'avversario. Un solo attacco vincente basta. Perché sia vincente, il matto deve resistere a ogni risposta legale. Una sola risposta che lo impedisce confuta quel tentativo. La ricerca procede in profondità e interrompe ogni nodo appena ha il testimone sufficiente.
2. Si ammettono tutti gli attacchi, anche due tranquille consecutive. Per `P`, dopo aver esaminato le alternative si ripete la ricerca sulla sola A, restringendo i turni dell'attaccante a scacchi, catture e promozioni. Nessuna restrizione sulle risposte. Il risultato del primo controllo resta valido se si esaurisce il secondo.
3. Ogni nodo controlla il risultato di S con la lista legale completa. Come al banco, il matto precede le patte e si reclama alla prima posizione utile. Ciò include anche il reclamo sulla mossa intenzionale del difensore, perché il figlio raggiunto con quella mossa viene valutato prima di cercare altri attacchi. Lo storico di S segue ogni `make` e `undo`, compresa la fase di ripetizione precedente alla radice.
4. All'ultimo turno dell'attaccante basta cercare scacchi che lascino zero mosse legali. Un filtro geometrico conserva un sovrainsieme degli scacchi. Per donna, torre e alfiere si includono le destinazioni sul raggio dal re fino al primo ostacolo compreso. Un pezzo lineare già sul raggio libero nella propria direzione di attacco darebbe scacco prima della mossa e la posizione di partenza sarebbe illegale. Per cavallo e pedone si usano le rispettive geometrie di attacco. Si includono tutte le partenze dal primo ostacolo se dietro c'è un pezzo amico capace di scacco lungo quel raggio. Si conservano sempre arrocco, en passant e promozioni. Lo scacco effettivo viene controllato sulla scacchiera dopo la mossa. Nei turni precedenti il filtro può escludere mosse solo nella verifica delle sole forzanti e solo per mosse senza cattura o promozione.

## Ordine e costi

Nei nodi interni e tra le alternative si ordinano le mosse per priorità decrescente. Contano nell'ordine l'eventuale mossa decisiva del fratello precedente se ancora legale, il possibile scacco geometrico, la promozione, la cattura e la mossa di re. A parità vale l'ordine di `Board::legal()`. All'ultimo turno si usa l'ordine legale con l'eventuale suggerimento in testa. Un suggerimento cambia solo l'ordine di visita. Non si riusano conclusioni tra rami, né si eseguono simulazioni per ordinare.

Il contatore `nodi` addebita una posizione per la radice iniziale e una prima di ogni `make` della ricerca, comprese le mosse scartate dopo il controllo effettivo dello scacco. `nodiForzanti` è il sottoinsieme consumato dal secondo controllo, inclusa la posizione dopo A, zero quando si riusa la prova convalidata. Il limite comune è il minore tra 2.000.000 e il residuo dei 100.000.000 complessivi. `totale` è il cumulato. `esaurito` indica una visita necessaria impedita dal limite. Completare la prova sull'ultimo nodo disponibile è valido. Al primo rifiuto si propaga `ignoto` per il quesito ancora aperto. Finito il plafond complessivo, le richieste successive costano zero nodi.

`ns` misura con `steady_clock` la sola funzione di giudizio, inclusi generazione legale, controlli delle regole, ordinamento e ripristino delle posizioni. Le operazioni locali sulla posizione corrente, comprese le verifiche di legalità interne a S, non generano ingressi separati. Lettura, ricostruzione e convalida della storia iniziale e scrittura del risultato sono fuori tempo e contatore.

## Prove sintetiche

L'opzione `--test` usa solo posizioni costruite. Verifica gli scacchi ammessi dal filtro confrontandoli con le mosse effettivamente giocate, e la ricerca a due turni contro una versione senza filtro né ordinamento. Include arrocco, en passant, promozioni, scacchi di scoperta, stallo, reclami e precedenza del matto. Esercita anche le alternative tutte perdenti e i limiti zero, parziale, esatto e di un nodo insufficiente.

Nel caso artificiale `7k/8/4K3/8/8/8/8/2Q5 b - - 95 1`, dopo `h8h7` il Bianco può dare matto entro tre turni, ma le sole forzanti non bastano. `h8g8` lo impedisce entro l'orizzonte. La prova controlla che un'interruzione sull'ultimo nodo del secondo quesito conservi la difesa già trovata e lasci ignota la necessità della tranquilla.
