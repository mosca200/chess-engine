# IA-01 · Andrea può riconoscere il matto prima di decidere?

**Sì, in tre partite in più grazie a una mossa tranquilla. Preparazione merita un seguito esplorativo.** Su 480 partite S contro S, Forzanti individua 13 partite con un matto evitabile che S non annuncia e Preparazione ne individua 16. Nessuna perdita. Il costo medio di Preparazione è **207,14 nodi su 262.144 (0,0790%)**, comprese le astensioni a zero. Il limite era il 3%.

**Un solo guadagno fuori dai cinque esempi già noti**, la partita 113. In quella posizione S era già a −1.757 cp. I due guadagni con valutazione almeno −50 cp appartengono entrambi alle regressioni. Il segnale nuovo è quindi limitato. La prova riguarda la possibilità di evitare un matto a breve. Resta da stabilire se Andrea sappia trovare in gioco una difesa conveniente e che cosa accada dopo.

[Mandato](../../../ORCHESTRATORE.md) · [Piano](PIANO.md) · [Tutti gli allarmi](ALLARMI.md) · [Conteggi](sintesi.json) · [Verifiche](VERIFICHE.md) · [SHA-256](SHA256SUMS)

## Che cosa conta

A è la mossa preferita al primo livello PVS completo con almeno 32.768 nodi cumulati. Il verificatore riceve solo la storia fino a quel turno, A e un limite di 16.384 nodi interni al budget. F cerca scacchi, catture e promozioni. P aggiunge fino a sei tranquille candidate per nodo, con una sola tranquilla ammessa per variante. Ogni allarme dimostra il matto dopo A contro **tutte** le risposte legali entro tre mosse dell'avversario.

Si conta una partita una sola volta quando S alla fine mantiene A con valutazione in centipedoni, l'albero supera la verifica indipendente e il giudice prova almeno un'alternativa che impedisce il matto entro l'orizzonte. La difesa del giudice è disponibile solo a posteriori.

| Campione | F | P | Guadagni P | Perdite P |
|---|---:|---:|---|---:|
| Tutte le 480 partite | 13 (2,71%) | 16 (3,33%) | 113, 312, 338 | 0 |
| Cinque note | 3 | 5 | 312, 338 | 0 |
| Altre 475 | 10 | 11 | 113 | 0 |

I 13 casi comuni sono 39, 127, 133, 204, 239, 254, 268, 280, 289, 353, 363, 412 e 432. Anche il confronto per decisione dà tre guadagni e zero perdite. Ogni partita confermata ha una sola radice che soddisfa tutti i criteri. Nei tre guadagni il giudice ha escluso ogni soluzione con sole forzanti. I tre requisiti fissati prima della misura sono soddisfatti.

## Le tre preparazioni necessarie

Notazione italiana. Le varianti illustrano rami dei certificati. La mossa effettiva di S coincide con A in tutti e tre i casi. La colonna del giudice indica la prima difesa provata, senza confronto di valore fra alternative.

| ID e semimossa | A | S finale | Nodi F / P | Difesa offline | Nodi del giudice, di cui per escludere le sole forzanti |
|---|---|---:|---:|---|---:|
| 113 / 148 | 74…Rb7 | −1.757 cp | 637 / 385 | 74…Rb5 | 9.913 di cui 427 |
| 312 / 69 | 35.Ag2 | +185 cp | 369 / 769 | 35.Dxc5 | 3.605 di cui 320 |
| 338 / 42 | 21…Cxc4 | −24 cp | 55 / 295 | 21…Axf5 | 3.170 di cui 47 |

**113, il caso nuovo.** Dopo 74…Rb7 75.Tf7+ il re nero ha tre case. Su 75…Ra6 segue **76.Db8!** e, per esempio, 76…Aa2 77.Ta7#. Su 75…Rc6 la stessa 76.Db8! prepara 77.Tc7#. Su 75…Rb6 la donna va ancora in b8, stavolta con scacco. L'albero ha 18 foglie e due tranquille su rami diversi. In partita il Nero scelse 75…Ra6 e dopo 76.Db8! giocò 76…Axe6. Il Bianco concluse con 77.Db7#, un altro matto rispetto a quello del certificato. Il Nero poteva scegliere 74…Rb5, favorita ai livelli 2–4 e poi sostituita da 74…Rb7 al livello 5, a 48.184 nodi. Evitare il matto immediato lascia il Nero in una posizione valutata molto male da S.

**312.** Dopo 35.Ag2 Dxg3, 23 delle 24 risposte del Bianco consentono subito …Dh2#. Su 36.Rg1 il Nero deve proseguire diversamente. **36…Tf8!** controlla f1 e dopo tutte le 19 risposte segue 37…Dh2#. Un ramo è 37.Ta3 Dh2#. La cattura 35.Dxc5 è la difesa alternativa confermata dal giudice.

**338.** Dopo 21…Cxc4 22.Dh6+ Rg8 **23.f6!** il pedone protegge g7. Tutte le **36** risposte legali consentono 24.Dg7#, compresa la continuazione giocata 23…Dxa4. La difesa 21…Axf5 rimuove il pedone prima che avanzi.

## Controlli e controesempi

- **239 / 52.** S preferiva 26…b5 fino al livello 4 (22.849 nodi). Al primo livello ammesso, il quinto a 108.733, A è già 26…c5, poi mantenuta a +247 cp. Entrambi provano 27.Th8+ Rxh8 28.Dh1+ Rg8 29.Dh7#. La prima difesa trovata è **26…Dxf3+**. Rigiocando con chess.js la sola linea indicata nel mandato si ha matto anche dopo 26…b5 e 26…Tce8. Dopo 26…Tfe8 l'ultima mossa è 29.Dh7+ e il re dispone di 29…Rf8. Questo controllo della linea non stabilisce l'esito di altri attacchi.
- **435 / 68.** Dopo 34…Cxe1 la tranquilla 35.Td2 permette il matto, per esempio 35…Cc2+ 36.Txc2 Ta6 37.Dg4#. Il giudice ha verificato che anche le altre 26 mosse perdono entro tre. L'allarme è vero e non aggiunge una partita evitabile. Lo stesso limite riguarda 352 / 100 e 460 / 54.
- **425 / 60.** P usa una tranquilla ma F trova una diversa soluzione per sole forzanti. S cambia A. Contare le tranquille nelle prove senza verificare la loro necessità sovrastimerebbe il contributo di P.

## Dalle 55.160 decisioni ai 19 giudizi

Archivio [P03-01](https://github.com/mosca200/chess-engine/tree/591137377cafbe327f837578e6be278737a27a27/ricerca/runs/P03-01), soli lotti 0001–0441 a passi di 40. [Controlli di estrazione](ESTRATTORE.md) superati per 480 partite. Tutte le richieste sono `go nodes 262144`. In 19 turni la ricerca storica ha completato il livello 128 prima di consumare i nodi disponibili. Sono rimasti nel campione, 16 senza prefisso sufficiente e 3 verificati senza allarme.

**3.374 astensioni** per modo con motivo esclusivo, in ordine di precedenza.

| Motivo | Decisioni |
|---|---:|
| Nessun livello completo alla soglia | 482 |
| Meno di 16.384 nodi residui | 106 |
| Mossa legale unica | 777 |
| Matto già segnalato al prefisso | 2.009 |

Nei 51.786 turni verificati per modo, PVS cambia A 4.841 volte. F ha 26 allarmi in 25 partite e **51.760 ignoti**. P ha 32 allarmi in 31 partite e **51.754 ignoti**. Nessuna visita rapida ha raggiunto il tetto. L'assenza di prova lascia aperta la sicurezza di A. Il filtro può mancare altre tranquille, un piano che ne richieda due o un matto più lungo.

| Decisione finale di S | Sotto −50 cp | Da −50 cp in su | Matto | Totale |
|---|---:|---:|---:|---:|
| F, cambia A | 5 | 0 | 1 | 6 |
| F, mantiene A e vede matto | 0 | 0 | 6 | 6 |
| F, mantiene A in cp | 11 | 3 | 0 | 14 |
| **Tutti F** | **16** | **3** | **7** | **26** |
| P, cambia A | 5 | 0 | 1 | 6 |
| P, mantiene A e vede matto | 0 | 0 | 7 | 7 |
| P, mantiene A in cp | 14 | 5 | 0 | 19 |
| **Tutti P** | **19** | **5** | **8** | **32** |

Valutazioni dal lato che decide. La 77 / 103 cambia A e segnala matto, conteggiata una volta tra i cambi. Tra le conferme in cp, F ha 13 difese (10 sotto −50, 3 da −50 in su) e 1 caso senza difesa. P ha 16 difese (11 e 5) e 3 casi senza difesa. I sei allarmi aggiuntivi di P comprendono i tre guadagni, due casi senza difesa e un matto già visto alla fine da S.

Il [giudice](GIUDICE.md) ha trattato 19 radici uniche, riusando 14 giudizi tra i due modi. Per provare una difesa ha ammesso ogni attacco legale, comprese più tranquille. Nelle cinque radici con sola prova P in cp ha anche escluso il matto per sole forzanti. **Zero esaurimenti e zero giudizi irrisolti**. Massimo 9.913 su 2 milioni per radice, 52.612 su 100 milioni totali, di cui 2.638 per le sole forzanti. Tempo 0,0406002 s a 1.295.856 posizioni/s.

## Quanto calcolo rimane a PVS

| Costo sui 55.160 turni | F | P |
|---|---:|---:|
| Nodi totali | 2.423.818 | 11.425.799 |
| Di cui simulazioni di scelta e ordinamento | 1.249.225 | 7.804.330 |
| Media con astensioni a zero | 43,94 | 207,14 |
| Percentuale del budget | 0,0168% | 0,0790% |
| Mediana / 95° percentile / massimo | 15 / 180 / 3.920 | 125 / 696 / 7.128 |
| Tempo reale di calcolo a un thread | 1,9536403 s | 6,3100868 s |
| Posizioni/s | 1.240.667 | 1.810.720 |
| Turni con perdita di livello | 6 | 26 |
| Somma dei livelli persi | 6 | 26 |
| Scelte diverse | 1 | 4 |

Calcolo rapido totale **8,2637271 s**, 8,3043273 s incluso il giudice. La [raccolta](misura.json) ha richiesto 13,119 s comprese ricostruzioni e comunicazione col processo. L'intera sequenza di estrazione, misura e analisi è durata circa 122 s. Ambiente e conteggio sono nel [piano](PIANO.md). I nodi tattici possono avere costi diversi dai nodi PVS.

Simulazione con l'ultimo livello completo entro 262.144 meno i nodi effettivi del controllo. Il prefisso è già incluso. Sempre un solo livello perso sui turni interessati. Per F cambia la scelta in 207 / 50. Per P cambiano 207 / 50, 315 / 52, 364 / 60 e 435 / 22. Nessun allarme perde un livello. Non è stata giocata alcuna alternativa.

## Regressioni sulle mosse giocate

Verificati separatamente tutti i 248 turni fuori libro delle cinque partite. I numeri nelle ultime due colonne sono le semimosse assolute in cui la mossa **effettiva** consente un matto provato. Nelle cinque decisioni principali A coincide con la giocata. In 17 altri turni la giocata differisce da A e in uno A manca.

| ID | Turni | A diversa | A assente | Semimosse F | Semimosse P |
|---|---:|---:|---:|---|---|
| 39 | 55 | 3 | 1 | 61, 63, 65 | 61, 63, 65 |
| 127 | 49 | 2 | 0 | 60, 62, 64 | 60, 62, 64 |
| 239 | 49 | 3 | 0 | 52, 54, 56 | 52, 54, 56 |
| 312 | 59 | 7 | 0 | 73 | 69, 71, 73 |
| 338 | 36 | 2 | 0 | 46 | 42, 44, 46 |

Riusati 204 controlli appaiati. I 44 supplementari sulle giocate hanno consumato 1.620 nodi F e 7.995 P in 0,006423 s complessivi, con 18 prove supplementari convalidate. Sono esclusi da misura primaria, giudice e costi principali.

**Conclusione.** Il criterio di seguito è raggiunto su dati esclusivamente esplorativi. I risultati non misurano il valore di una difesa in partita, un incremento di forza o punti recuperati. Esperimento chiuso sul ramo dedicato. Stabile, pesi e `main` invariati.