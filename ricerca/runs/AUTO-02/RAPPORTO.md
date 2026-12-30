# AUTO-02 · Quando conviene anticipare una rivale?

**30 dicembre 2026 · Chiusura prevista prima dell'addestramento. Resta C.** Sulle 2.960 decisioni di apprendimento, la migliore priorità fissa ottiene un saldo di +7. Scegliendo dopo aver visto tutte le rianalisi si arriverebbe a +15. Il margine di **8 scelte nette, 0,270 ogni 100**, è inferiore alla soglia di 1 ogni 100. Per proseguire ne sarebbero servite almeno 30 in più della regola fissa.

[Mandato aggiornato](../../../ORCHESTRATORE.md) · [Piano preregistrato](PIANO.md) · [Impronte iniziali](piano.json) · [Esito automatico](esito.json) · [Comandi e ripristino](comandi.md) · [SHA-256](SHA256SUMS)

## La decisione sulle otto famiglie

Il saldo è il numero di decisioni stimate migliori di C meno quelle stimate peggiori, con tutte le decisioni nel denominatore. Il riferimento PVS di C vale zero. La scelta a posteriori può conservare C in ogni posizione e conosce già il giudizio delle rianalisi, informazione indisponibile in partita.

| Regola | Migliori | Peggiori | Zeri | Saldo | Saldo per 100 |
|---|---:|---:|---:|---:|---:|
| PVS invariata | 0 | 0 | 2.960 | 0 | 0,000 |
| 1 · Limite più alto | 3 | 2 | 2.955 | +1 | +0,034 |
| **2 · Preferenza recente o costo** | **13** | **6** | **2.941** | **+7** | **+0,236** |
| 3 · Esplorazione fra le residue | 0 | 2 | 2.958 | −2 | −0,068 |
| Scelta a posteriori, inclusa PVS | 15 | 0 | 2.945 | +15 | +0,507 |

La seconda priorità ritrova una precedente favorita oppure sceglie la mossa residua più costosa. Delle 15 posizioni in cui è disponibile un guadagno, ne coglie 13. Anche un selettore che conoscesse le etichette potrebbe soltanto evitare i sei peggioramenti e recuperare le due occasioni mancate, ID 1799 e 1880. Questo limite riguarda il campione, le tre proposte e il modo di verificarle. Non stabilisce quanto possa migliorare Andrea con altri metodi.

Il [controllo automatico](margine.json) ha quindi concluso l'esperimento. L'addestramento su dati reali, la scelta della soglia sulla validazione, il calendario, le 192 partite C contro C a 12 simultanee, la verifica sulle 1.920 decisioni massime e il costo isolato sulle 120 storie restano ineseguiti. Nessun modello di campagna, intervallo finale, stima Elo o conclusione sulla forza di gioco. Il tempo disponibile non ha determinato l'arresto.

## Che cosa è stato misurato

Dalle sole 480 partite S/S di sviluppo P03-01, il programma ha ricostruito 55.160 turni fuori libro ed estratto otto decisioni per partita. Ha ottenuto 3.840 orbite distinte, escludendo trasposizioni e simmetrie ammesse. Le famiglie Francese e Inglese, 880 decisioni, sono rimaste fuori dal calcolo preliminare. Le altre otto sono Siciliana, Scozzese, Indiana di re, Nimzo-indiana, Spagnola, Gambetto di donna, Olandese e Caro-Kann.

Il motore ha rifatto la ricerca con C dalla storia completa. Per ogni azione ha rigenerato lo stesso prefisso, con una nuova generazione della tabella delle trasposizioni (TT) e contatori reinizializzati. Il programma ha confrontato livelli, mosse, valori e nodi con C, oltre a rami e segnali fra varianti. Il costo del prefisso rientra sempre nei 262.144 nodi, con PVS iterativa, un thread, TT da 120 MiB e ponder disattivato. Nessun punteggio futuro o risultato della partita entra nella ricerca.

**I nodi rimasti alla fine non erano prevedibili al momento di decidere.** Nelle 3.840 ricerche di C, 468.584.146 nodi su 1.006.375.410 (46,56%) sono stati spesi dopo l'ultimo livello completato. La decisione si prendeva al primo livello concluso da 65.536 nodi in poi con budget residuo. In 568 casi C ha poi completato almeno un ulteriore livello. In 388 casi mancava il punto utile e in altri 47 mancava una rivale legale.

[Sviluppo](sviluppo/campione.json.gz) · [Giudizi per storia](sviluppo/confronti.json.gz) · [Tracce UCI](sviluppo/uci) · [Riepilogo su tutte le 3.840 storie](sviluppo/sintesi.json)

### Quanto spesso il confronto cambia la mossa

Questa tabella comprende anche la validazione e serve a documentare tutte le esecuzioni. Le colonne contano azioni. Una stessa posizione può contribuire a più righe.

| Priorità | Eseguite | Coppie concluse | Incomplete | Mossa diversa da C | Stime migliori / peggiori | Neutre | Incerte |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 3.405 | 1.900 | 1.505 | 87 | 5 / 2 | 65 | 15 |
| 2 | 3.324 | 1.950 | 1.374 | 177 | 16 / 8 | 135 | 18 |
| 3 | 3.229 | 2.021 | 1.208 | 23 | 1 / 2 | 15 | 5 |
| Totale | 9.958 | 5.871 | 4.087 | 287 | 22 / 12 | 215 | 38 |

- Su 11.520 applicazioni teoriche delle tre regole, 1.562 ripiegano su PVS per proposta assente. Nessuna verifica incompleta ha cambiato la mossa. Dei 5.871 confronti conclusi, 314 provano la superiorità della rivale sulla favorita a quel livello. In 270 casi la coppia decide la mossa mentre il livello globale è ancora incompleto.
- Le 287 variazioni rispetto a C riguardano 238 posizioni. Le terze mosse sono ammesse. In tre casi una terza mossa differisce da C, due giudizi neutri e uno incerto. Sei azioni hanno perso un livello rispetto a C, con un peggioramento, due giudizi neutri e tre mosse invariate.
- Per i 525 figli distinti nelle rispettive storie si contano 524 ricerche da 2.097.152 nodi e un reclamo immediato per triplice ripetizione (ID 2916). Nessuna coppia aveva due esiti dimostrati. La rianalisi è una stima fallibile. Ogni figlio deve variare al massimo di 45 centesimi di pedone (cp) fra gli ultimi due livelli e lo scarto complessivo deve raggiungere 40 cp per assegnare un segno.
- Tra penultimo e ultimo livello dei due figli, 38 confronti cambiano fascia rispetto alle soglie ±40 cp. Sono 81 le inversioni di segno senza soglia. Le due categorie possono sovrapporsi. All'ID 1799 la stima di 54.Txe6 rispetto a 54.Tg8+ passa da −17 a +46 cp. All'ID 1020 lo scarto passa da +101 a −157 cp e il caso resta incerto.

## Due decisioni viste dalla parte del Nero

Sono esempi di sviluppo individuati dopo l'esecuzione per illustrare i due segni. La prima ricerca del livello successivo valuta esattamente la favorita. La sonda della rivale produce un limite alla stessa profondità. Solo una risposta conclusa strettamente superiore consente il cambio su livello parziale. Un successivo livello completo prevale sempre.

### ID 1068 · Andrea torna a preferire Tc2

[Partita S/S 134, Spagnola, semimossa 110](sviluppo/uci/1025.gz) · `8/7k/6p1/1p5q/2r5/5PQ1/3B3p/7K b - - 1 55`

Fino al quinto livello Andrea preferiva **55…Tc2**. Al sesto, dopo 118.708 nodi, fra 29 mosse legali passa a **55…b4** con +543 cp, davanti a +538 di Tc2. C non completa il settimo livello e conferma b4.

La priorità 2 anticipa Tc2. Al settimo livello b4 vale +457 e la sonda per Tc2 garantisce almeno +461. Il livello globale resta incompleto, ma la coppia basta a scegliere Tc2. Nella rianalisi separata C stima +526 dopo Tc2 e +413 dopo b4, **+113 cp** a favore del cambio. Al penultimo livello dei due figli lo scarto era +122 cp.

### ID 276 · Anticipare Cb8 costa un livello

[Partita S/S 35, Siciliana, semimossa 24](sviluppo/uci/0257.gz) · `r1b1k2r/2qnbppp/p2p1n2/1p2pNB1/1P2PPP1/2N2Q2/P1P4P/2KR1B1R b kq - 1 12`

Al terzo livello erano state esaminate 35 mosse. La favorita **12…Rf8** valeva −30 cp. Per **12…Cb8** era disponibile solo un limite superiore di −44. La terza priorità estrae Cb8. Al quarto livello Rf8 vale −220 e Cb8 raggiunge un limite inferiore di −218. La coppia è conclusa, ma la ricerca non riesce a completare il quarto livello e sceglie Cb8.

PVS ordinaria completa invece il quarto livello a 258.394 nodi e trova una terza mossa, **12…Af8**, con −39 cp. La rianalisi stima −53 dopo Af8 e −171 dopo Cb8, **−118 cp** per la verifica anticipata. Lo scarto precedente era −111. Battere la favorita della coppia ha lasciato fuori una risposta migliore.

| Impiego dei nodi | ID 1068, priorità 2 | ID 276, priorità 3 |
|---|---:|---:|
| Prefisso comune con C | 118.708 | 93.287 |
| Nuovo livello e ricerca della favorita | 67.145 | 4.321 |
| Sonda della rivale | 19.301 | 4.163 |
| Prosecuzione dopo la sonda | 56.990 | 160.373 |
| **Totale per azione** | **262.144** | **262.144** |

## Integrità, tempi e ripristino

Il [codice e i criteri](https://github.com/mosca200/chess-engine/commit/cdc7678aa93a9e5e25e1f81b77961af0130d85f4) e il [piano definitivo](https://github.com/mosca200/chess-engine/commit/cdc2f3a7626eace89787fefccded2d426f803e66) precedono le misure. Una sola esecuzione il 30 dicembre 2026 dalle 13:00:08 alle 13:07:23 UTC, **434,390 secondi** sui 3.600 disponibili. La preparazione ha richiesto 7,456 s, lo sviluppo con le rianalisi 426,916 s, il controllo del margine 0,018 s. Nessuna sospensione o anomalia tecnica di campagna. [Tempi](tempi.json) · [Avanzamento](campagna.log)

Le 3.840 ricerche di riferimento e 9.958 azioni hanno consumato 3.616.805.362 nodi, le rianalisi 1.098.907.648. Una sola ricerca alla radice è terminata sotto il budget. All'ID 2221 C ha raggiunto la protezione originaria a profondità 128 dopo 4.594 nodi, con contatore delle semimosse a 99. Il caso è incluso con saldo zero. Nessuna modifica dei limiti per contenere la durata.

Superati 13 programmi di test C++ e 28 test Node. Controllati i confini immediatamente prima e alla conclusione della coppia, la ripresa, la [Release](build.json) e la [parità a selettore spento](ripristino.json) su quattro storie. Su 11.019 proposte **sintetiche**, il test CUDA sulla RTX 3090 ha verificato l'esatta uguaglianza dei punteggi PyTorch, JavaScript e C++. Questi dati di collaudo sono separati dalla campagna.

Il [ricalcolo offline](offline.log) su una copia del [commit dei dati](https://github.com/mosca200/chess-engine/commit/eda5952fbe8ad52ce5ff8e36469c863746466002) priva di eseguibili ha confermato il risultato. Il [secondo conteggio](riscontro.mjs) rilegge direttamente le tracce UCI, ricostruisce i saldi e la decisione preliminare. [Esito del riscontro](riscontro.json)

Per ripristinare C avviare `ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi`. Anche il binario sperimentale con i soli pesi lascia il selettore spento. Nessuna promozione o modifica di `main`.
