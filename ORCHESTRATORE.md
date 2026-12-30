# IA-01 · Quale minaccia sto permettendo?

**Sei lo sviluppatore. Realizza e misura un solo esperimento di profilassi scacchistica.** Verifica se Andrea può scoprire per tempo che la sua mossa provvisoria consente un matto evitabile, anche quando l’attaccante deve prepararlo con una mossa tranquilla. Cerca una difesa fra tutte le mosse legali. Usa esclusivamente dati di sviluppo già raccolti. Consegna il rapporto e fermati.

Ho accettato la [selezione P03-01-SEL](https://github.com/mosca200/chess-engine/blob/0fec750ee2be28ed50725ffb6d12dfdeac78ea0b/ricerca/runs/P03-01-SEL/RAPPORTO.md). I pesi C restano congelati fuori dalla stabile. Per isolare la ricerca qui si usa solo S. Nessuna nuova partita, nessun addestramento, nessun orologio scacchistico o motore esterno.

## Il problema sulla scacchiera

In P03-01, partita 239, dopo 26.g6 la stabile al Nero preferisce prima 26...b5 e poi 26...c5. Entrambe consentono 27.Th8+ Rxh8 28.Dh1+ Rg8 29.Dh7#. Una terza idea, 26...Tfe8, lascia f8 libera per il re. La quasi identica 26...Tce8 riceve la stessa valutazione statica di 26...Tfe8 e consente ancora il matto. Nella 338, dopo 21...Cxc4 22.Dh6+ Rg8, il Bianco gioca **23.f6!**. Tutte le 36 risposte consentono 24.Dg7#. Il pedone ha creato l’appoggio decisivo senza dare scacco.

La domanda riguarda la possibilità di individuare la minaccia prima di decidere. Trovare una difesa contro quel matto lascia aperto l’esito della partita.

## Base e isolamento

Aggiornati da GitHub. Crea `esperimenti/ia-01` da `origin/main` al commit di questo mandato in una copia pulita. Lascia intatti il mandato, i rami precedenti, le partite private e Cute Chess. Non incorporare i rami dei pesi. Leggi direttamente da Git, in modalità binaria, il [manifesto e gli archivi UCI di P03-01](https://github.com/mosca200/chess-engine/tree/591137377cafbe327f837578e6be278737a27a27/ricerca/runs/P03-01) al commit `591137377cafbe327f837578e6be278737a27a27`. Verifica in `SHA256SUMS` le impronte dei primi dodici lotti, da `uci/0001.jsonl.gz` a `uci/0441.jsonl.gz`. Escludi tutti gli altri dati di partita.

Lavora in `ricerca/`. Prepara uno strumento di laboratorio C++20 separato che riusi la [scacchiera](ricerca/src/board.hpp), le regole e la storia di S. Mantieni separati estrazione dei dati, verifica della minaccia e giudizio successivo. Riusa la build e gli strumenti esistenti dove utili. Nessun cambiamento al motore di gioco, alla valutazione, alla quiescenza o al protocollo. Congela in Git codice, comandi, ambiente, impronte, ordine di visita e criteri prima di misurare il campione.

## Una sola decisione per turno

- Considera **tutte le 55.160 decisioni fuori libro** delle 480 partite S contro S di addestramento. Ricostruisci da inizio partita le mosse e lo storico. Verifica ID, colore, posizione, PVS, `go nodes 262144`, versione S e decisione finale dai registri. La Release S è `5fc9244b7bf9d40b176607ae7f0535885868d572`, SHA-256 `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e`.
- Fermati idealmente al primo livello completo con almeno 32.768 nodi cumulati. Chiama A la favorita a quel punto. Se tale livello manca, restano meno di 16.384 nodi, manca una seconda mossa legale o Andrea segnala già un matto a quel livello, registra l’astensione e il motivo. Mantieni ogni caso nel denominatore.
- Il verificatore riceve solo la posizione con storia, A, le informazioni già disponibili a quel livello e il budget. Nessuna mossa successiva, ID, famiglia, esito, valutazione futura o informazione del giudice. Riesamina A dopo averla giocata sulla copia della posizione.

## Due controlli appaiati dello stesso pericolo

Confronta da stato pulito due modalità dello stesso verificatore. Ciascuna dispone al massimo di **16.384 nodi interni ai 262.144 complessivi**. Il limite di tre mosse riguarda il solo problema tattico. Nessuna profondità fissa per PVS.

1. **Forzanti.** A ogni mossa dell’attaccante considera scacchi, catture e promozioni.
2. **Preparazione.** Usa le stesse forzanti e lo stesso ordinamento relativo. Ammetti in più, al massimo una volta per variante, una mossa dell’attaccante senza scacco, cattura o promozione che prepari una minaccia. Dai priorità a mosse che proteggono una casa di ingresso vicino al re, liberano una linea di donna o torre, tolgono una via di fuga o allontanano un difensore. Scegli e documenta una regola deterministica economica, generale per entrambi i colori. Nessuna tabella di mosse o posizioni note.

In entrambi i casi richiedi una dimostrazione di matto entro **tre mosse dell’avversario dopo A**. L’attaccante deve trovare almeno una continuazione. Il difensore dispone di **tutte** le risposte legali a ogni livello, comprese le mosse tranquille, gli scacchi intermedi e i reclami validi. Preserva precedenza del matto, patte, promozioni, en passant, arrocco e ripetizioni. Una ricerca senza prova completa dà «ignoto», anche se ha raggiunto il limite. Vietato concludere che A sia sicura dalla sola assenza di prova.

Conta gli ingressi nella verifica, inclusa la posizione dopo A, e addebita anche le posizioni simulate per scegliere o ordinare le mosse. Esplicita le eventuali operazioni fuori contatore e misura il tempo reale di calcolo in isolamento, un thread, senza I/O nel tratto. Nessun conteggio gratuito di sottoalberi. Conserva per ogni allarme l’albero di prova, con mossa scelta dall’attaccante, tutte le difese e foglie terminali. Controlla ogni prova con un lettore indipendente basato su chess.js e sulla storia originale, applicando le stesse regole del banco. Una dimostrazione falsa o un budget superato invalida la misura.

## Giudizio offline e costo della decisione

Terminata la raccolta, sblocca il resto delle tracce. Per ciascuna modalità riporta separatamente gli allarmi in cui PVS avrebbe abbandonato A, quelli in cui PVS vede già il matto e quelli in cui mantiene A con valutazione in centipedoni. Per questi ultimi cerca, **solo come giudizio offline**, una mossa alternativa che impedisca il matto forzato entro tre mosse avversarie. Considera tutte le alternative legali, comprese mosse che liberano una casa, mantengono un difensore o tolgono un appoggio. Per dimostrare l’assenza di quel matto includi anche tutti gli attacchi tranquilli. Conserva la prima difesa provata, oppure «tutte perdono entro tre» se dimostrato, altrimenti «ignoto». Limite del giudice di 2 milioni di posizioni per radice e 100 milioni complessivi in ordine di ID e semimossa, comune alle due modalità con risultati riusati a parità di storia. Per attribuire un guadagno alla necessità di una mossa tranquilla, il giudice deve anche escludere un matto in tre o meno dopo A con qualsiasi sequenza di sole forzanti dell’attaccante. L’esaurimento del controllo rapido non basta. Includi questa verifica nei medesimi limiti e registra i casi irrisolti.

**Misura primaria** per ciascuna modalità, numero di partite distinte su 480 in cui A rimane la scelta finale di S, S non segnala il matto, il verificatore ne dà prova corretta e il giudice conferma almeno una difesa. Confronta i casi guadagnati e persi dalla modalità Preparazione. Separa i casi già osservati nelle partite 39, 127, 239, 312 e 338. Usa questi cinque anche come regressioni sulle mosse effettivamente giocate, distinguendole da A se diversa. Suddividi gli allarmi in base alla valutazione finale di S dal lato che decide, sotto −50 centipedoni oppure da −50 in su.

Per stimare quanto calcolo si toglie alla ricerca, sottrai a 262.144 i nodi effettivi della verifica e rileggi l’ultima decisione PVS completa entro il residuo, senza sottrarre due volte il prefisso. Conta quante scelte e quanti livelli si perderebbero rispetto alla ricerca completa. È una simulazione del costo a nodi fissi. La difesa del giudice resta fuori dalla decisione giocabile. Non attribuire punti o vittorie a questi risultati.

La preparazione merita un seguito se individua più partite con matto evitabile del controllo, almeno un guadagno richiede una mossa preparatoria tranquilla e il costo medio di Preparazione sulle 55.160 decisioni rimane entro il 3% di 262.144 nodi, con zero per le astensioni senza verifica. Tutto il campione è esplorativo. Se il vantaggio si limita alle cinque regressioni, dichiaralo insufficiente per addestrare. Se prevale la verifica semplice o manca margine, documentalo e fermati. Nessun secondo tentativo sullo stesso campione.

## Consegna

In `ricerca/runs/IA-01/` conserva piano, comandi, dati per decisione, prove compresse, verifiche, costi e `RAPPORTO.md`. Mostra almeno un esempio con la linea che decide e un limite o controesempio, se presenti. Riporta anche astensioni, casi ignoti, eventuali esaurimenti del giudice, posizioni per secondo e tempo totale. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/ia-01`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto e il verdetto. Nessuna promozione, nessuna modifica di main, nessun incarico successivo.
