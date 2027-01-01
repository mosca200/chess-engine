# AUTO-03 · Andrea decide quanto calcolare a ogni turno

**30 dicembre 2026 · A resta candidato da confermare. C rimane il riferimento.** A supera la soglia prescritta in entrambe le serie senza anomalie. Contro la regola semplice H il margine è di un solo punto su 96 rispetto al pareggio. Entrambi gli intervalli includono il 50%. Il torneo non dimostra una superiorità stabile e non comporta alcuna promozione.

[Esito](esito.json) · [Tutte le partite in PGN](partite/partite.pgn.gz) · [Registri per turno](partite/uci) · [Piano](PIANO.md) · [Comandi e ripristino](comandi.md) · [Impronte](SHA256SUMS)

## Risultati dal punto di vista di A

| Avversario | Vinte | Patte | Perse | Punti | Punteggio | Intervallo descrittivo al 95% |
|---|---:|---:|---:|---:|---:|---:|
| C, limite fisso · misura primaria | 42 | 23 | 31 | 53,5/96 | **55,73%** | 48,44–64,06% |
| H, stabilità della mossa | 42 | 14 | 40 | 49/96 | **51,04%** | 45,31–57,29% |

A ottiene con il Bianco 32 punti su 48 contro C e 30,5 contro H. Con il Nero scende a 21,5 e 18,5 su 48. Ogni [apertura](aperture.json) compare con entrambi i colori in entrambi i confronti. Nessun risultato tecnico. Le partite terminano per matto (155), triplice ripetizione (29), materiale insufficiente (6) o regola delle 50 mosse (2).

Il [calendario](calendario.json) comprende quattro radici per ciascuna di 12 famiglie. Le [esclusioni](separazione.json) non hanno lasciato incroci con famiglie vietate, prefissi o le 399.368 chiavi dello storico controllato. Gli intervalli derivano da 10.000 [ricampionamenti](STATISTICHE.md) delle famiglie intere, mantenendo insieme i due colori e gli avversari. I punti sotto sono su otto per casella. Con così poche famiglie i risultati dipendono sensibilmente dal campione.

| Famiglia | Contro C | Contro H |
|---|---:|---:|
| Amar | 4 | 4 |
| Amazon | 2,5 | 3 |
| Anderssen | 6,5 | 6 |
| Blumenfeld | 6,5 | 4 |
| Carr | 4 | 5 |
| Clemenz | 3,5 | 4 |
| Colle | 5 | 3,5 |
| Goldsmith | 4 | 3,5 |
| Hippopotamus | 5 | 4 |
| Mieses | 4 | 5 |
| Sodium | 4,5 | 3 |
| San Giorgio | 4 | 4 |

## Dove finiscono i nodi

Ogni giocatore riceve 262.144 nodi all'inizio di ogni proprio turno fuori libro. Il saldo precedente appartiene soltanto a quel giocatore nella stessa partita. C usa il tetto fisso. Al primo livello completo da almeno 65.536 nodi con spazio entro il tetto, A sceglie una volta se fermarsi, proseguire o estendere la stessa ricerca fino a 524.288. Per estendere serve una quota intera già risparmiata. H si ferma se la mossa preferita è stabile, altrimenti estende quando può. Senza livello precedente H mantiene il limite ordinario. In tutti i casi PVS sceglie la mossa dall'ultimo livello completo e paga anche quello interrotto.

| Giocatore | Turni | Arresti | Ordinari | Estensioni | Nodi per turno | Risparmiati | Reinvestiti | Residuo finale |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A contro C | 5.408 | 3.337 | 631 | 1.440 | 254.704 | 417.723.540 | 377.487.360 | 40.236.180 |
| C | 5.402 | 0 | 5.402 | 0 | 262.144 | 0 | 0 | 0 |
| A contro H | 5.435 | 3.343 | 650 | 1.442 | 254.853 | 417.638.483 | 378.011.648 | 39.626.835 |
| H | 5.432 | 3.686 | 789 | 957 | 216.129 | 500.822.817 | 250.871.808 | 249.951.009 |
| **A complessivo** | **10.843** | **6.680** | **1.281** | **2.882** | **254.779** | **835.362.023** | **755.499.008** | **79.863.015** |

- A reinveste il **90,44%** dei risparmi. H ne reinveste il 50,09%. Nel confronto diretto A spende il 17,92% di nodi in più per turno rispetto a H. La disponibilità iniziale è identica, la spesa effettiva differisce. Il punto di vantaggio su H non basta a isolare la qualità delle previsioni dal maggiore uso del credito.
- In **1.634 estensioni su 2.882** (56,70%) A completa almeno un livello oltre l'ultimo disponibile al limite ordinario. In 397 (13,78%) cambia anche la mossa. Le restanti 1.248 estensioni senza livello aggiuntivo consumano comunque l'intera quota extra.
- I registri mostrano le sei uscite della rete e l'applicazione del consiglio in tutti i **9.777 punti** di A. Negli altri 1.066 turni manca un punto utile. Ricalcolando H sugli stessi prefissi e saldi di A, si ottengono 2.997 decisioni diverse, il 27,64% dei turni o il 30,65% dei punti utili. In particolare, 1.587 volte A estende dove H si fermerebbe, 575 volte accade il contrario. La matrice completa è in [esito.json](esito.json).

### Due trasferimenti verificabili nel [primo lotto UCI](partite/uci/0001.jsonl.gz)

I casi seguono la [regola prefissata](STATISTICHE.md). Per illustrare l'origine dei 262.144 nodi aggiuntivi si attribuisce la spesa ai risparmi più vecchi ancora disponibili. In entrambi i casi H, a pari saldo e prefisso, si sarebbe fermato.

**Partita 1, Blumenfeld, A–C 1–0.** All'inizio della 32ª mossa il Bianco ha già 737.311 nodi. Il livello 5 a 67.497 visite preferisce 32.Rh3 (`g2h3`), ancora in testa al limite ordinario. Il livello 6 si chiude a 405.030 e preferisce 32.Ta7 (`b7a7`). Il conto paga 524.288 e conserva 737.311 + 262.144 − 524.288 = **475.167**.

| Mossa di A | Nodi risparmiati | Quota usata per 32.Ta7 |
|---|---:|---:|
| 23.Dc1 | 137.753 | 22.368 |
| 24.hxg4 | 168.669 | 168.669 |
| 25.Cf3 | 143.735 | 71.107 |
| **Totale usato** | | **262.144** |

La partita 3 contro H segue la stessa linea fino a 32.Ta7 e finisce patta. La prima differenza fra le due partite si osserva alla 78ª semimossa. La vittoria della prima partita non dimostra che 32.Ta7 l'abbia causata.

**Partita 20, Mieses, H–A 1–0.** Il Nero usa 185.837 nodi conservati con 47…axb4 e 76.307 con 48…De6. Al livello 7, con 225.894 visite, la scelta è 55…Dd4+ (`c4d4`). A estende e il livello 8, completato a 476.469, cambia la scelta in 55…Dc2+ (`c4c2`). Pagate 524.288 visite, il saldo scende da 691.528 a **429.384**. A perde. Per questo turno di torneo non c'è un giudizio indipendente sul valore relativo delle due mosse.

## Da 480 partite alla scelta del modello

Ho riusato le 3.840 storie di AUTO-02, verificando la corrispondenza delle ricerche ordinarie con i prefissi di C. Le 3.840 aggiunte portano il [campione](sviluppo/campione.json.gz) a 16 turni per partita e 7.680 posizioni distinte anche per le simmetrie ammesse. Otto famiglie per l'apprendimento (5.920 righe), Inglese e Francese per la validazione (1.760). Nessuna finale storica usata per apprendere.

Sulle sole 2.960 righe di apprendimento originali, fermarsi al primo livello utile o mantenere C in sua assenza conserva **2.924 mosse**. Si risparmiano 354.810.881 visite su 775.946.240 (45,73%). Il taglio esattamente a 65.536 nodi avrebbe cambiato 644 mosse, contro 36. La differenza nasce dall'attesa di un livello completo.

Sulle 7.680 storie ho ricostruito i tre arresti dalla stessa ricerca e confrontato i prefissi con 279 ricerche separate su 96 storie prefissate. Nelle tracce 2.221 e 4.964 la protezione a 128 livelli interviene a 4.594 e 11.514 visite. Nei 774 casi senza punto di scelta tutte le azioni mantengono C. Per le 614 storie con mosse diverse ho confrontato 1.228 figli distinti, inclusa una triplice ripetizione già reclamabile nella storia 2.916. Gli altri 1.227 hanno ricevuto 2.097.152 visite ciascuno, con TT indipendente.

| Confronto con l'arresto al punto utile | Mossa invariata | Migliori | Peggiori | Neutre | Incerte | Saldo |
|---|---:|---:|---:|---:|---:|---:|
| Ordinaria | 7.587 | 11 | 2 | 65 | 15 | +9 |
| Estesa dove esiste il punto | 7.066 | 75 | 12 | 438 | 89 | +63 |

I [giudizi](sviluppo/confronti.json.gz) sono retrospettivi. Le differenze con segno qui sono tutte stime di C, con margine di almeno 40 centesimi di pedone e controllo della stabilità degli ultimi livelli. Una prova su un singolo figlio non dimostra l'ordine tra le due mosse. Le estensioni della tabella ignorano la disponibilità di credito. [Sintesi e ripartizione per campione](sviluppo/sintesi.json)

### Quanto vale una quota conservata

La [rete](MODELLO.md) legge 20 valori dei livelli già conclusi. Le sue 16 unità nascoste alimentano sei stime, tre per ciascuna prosecuzione. Prevedono il beneficio rispetto all'arresto, la probabilità di completare un altro livello e il costo aggiuntivo. Ho usato 5.330 punti utili di apprendimento, 240 passi su RTX 3090 con PyTorch 2.11.0 e CUDA 12.8, 0,724 secondi di ottimizzazione su 120 disponibili e un picco di 70.287.360 byte allocati.

Per spendere una quota intera si sottrae al beneficio un prezzo iniziale di 32/1.024. Il prezzo si dimezza per ogni quota intera già risparmiata, fino a tre dimezzamenti. I sette prezzi iniziali da 1 a 64, in ordine crescente per potenze di due, ottengono saldi +4, +4, +6, +5, +6, **+9**, +5 [in validazione](training.json). La [simulazione cronologica](simulazione.json.gz) separa partita e colore e non dà credito per turni mancanti. Con 32 si hanno 1.261 arresti, 209 limiti ordinari e 290 estensioni. Dieci miglioramenti stimati e una regressione rispetto all'arresto. Le storie successive restano quelle registrate nella partita di origine.

**Regressione stimata.** Nella storia 6.747, Francese, il Nero ha già 391.406 nodi di credito. A profondità 6, dopo 117.071 visite, preferisce 39…Tf3+ (`f4f3`). Anche il limite ordinario conserva questa mossa. Con 524.288 visite completa la profondità 7 e sceglie 39…Af6 (`g5f6`). Le due rianalisi indipendenti danno −437 e −489 dal punto di vista del Nero. La perdita stimata è di 52 centesimi di pedone. Il saldo residuo è 129.262.

### Parità e costo

Ho verificato la [parità esatta](parita.json) delle sei uscite intere su tutti i 6.906 punti fra GPU, JavaScript e C++ e delle 48.342 azioni fra JavaScript e C++ con sette crediti, compresi 262.143, 262.144 e 262.145. I [pesi esportati](modello.txt) e il prezzo sono rimasti fissi. In partita il motore esegue l'inferenza sulla CPU, senza Python.

Su [96 storie di sviluppo prefissate](costo.gz), dopo riscaldamento e alternando l'ordine, C e la versione che calcola e ignora il consiglio hanno speso 25.165.824 nodi ciascuna. Tutte le 96 tracce canoniche coincidono, con 88 chiamate alla rete. Il tempo sommato da `go` a `bestmove` passa da 17,613 a 18,555 secondi, **+5,35%**. La [misura](costo.json) include differenze fra i binari, diagnostica e trasporto UCI. Non isola il tempo aritmetico della rete e non misura la forza a parità di tempo.

## Integrità dell'esperimento e ricalcolo

[Mandato 5063c20](https://github.com/mosca200/chess-engine/blob/5063c20afdeb7f56a04bd11c8d4275d4845228e4/ORCHESTRATORE.md) · [Codice 35f23e1](https://github.com/mosca200/chess-engine/commit/35f23e13dd74d173131396f816d40121eda48f37) · [Piano 8e59888](https://github.com/mosca200/chess-engine/commit/8e59888fa86b74709d8f7ec4b88ed9704f7066b0) · [Modello e calendario 5a0c4da](https://github.com/mosca200/chess-engine/commit/5a0c4da7bc0b06da88e91ff3864738b531db4d59) · [Dati 4854a8b](https://github.com/mosca200/chess-engine/commit/4854a8bf0993b1425fb7b99d27311343f67baaaf)

Il ramo `esperimenti/auto-03` parte dal mandato su `origin/main` e incorpora [AUTO-02](../AUTO-02/RAPPORTO.md) con merge `dbb73ac`. Le priorità di AUTO-02 restano spente. Il [piano registrato](piano.json) precede i dati e il [congelamento di modello, campioni e calendario](congelamento.json) precede sia il costo sia il torneo.

- [Tempi](tempi.json) e [registro di campagna](campagna.log) documentano una sessione di **19 min 14,882 s** sui 60 minuti consentiti, compresi 494,113 s di torneo. Nessuna pausa o ripartenza. PVS iterativa, un thread e TT da 120 MiB per motore, ponder spento e nessun orologio scacchistico.
- La [coda](partite/eventi.jsonl.gz) registra 12 partite simultanee e 180 riassegnazioni. L'intervallo mediano fra chiusura e nuovo avvio è di 37,24 ms, il massimo di 85,46 ms. Per almeno 316,23 s complessivi si sovrappongono 12 richieste UCI anche usando le [finestre conservative](partite/simultaneita.json). Tutti i 21.677 turni rispettano il budget di ogni prefisso per partita e colore.
- Superati 28 test Node e 14 programmi di test C++. I casi sintetici includono la [ripresa dopo due risparmi](../../auto03/partite.test.mjs), la ricostruzione delle quote senza doppio accredito e il rifiuto di saldi alterati. Per sospendere usare l'arresto ordinato dei [comandi](comandi.md). In caso di chiusura forzata il cronometro persistito può non comprendere il tempo dall'ultimo salvataggio. Questa eventualità non si è verificata.
- La Release C di `e22deec7f97f349a35d3035d3a855d3a6123278e` e i pesi coincidono con le impronte del piano AUTO-02. Il [controllo di ripristino](ripristino.json) confronta quattro storie UCI con la politica spenta e controlla H ai due lati della soglia. Per usare C avviare `ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi` e impostare `setoption name SearchMode value PVS`. Nessuna modifica alle installazioni di gioco.

Il [ricalcolo offline](offline.log) parte dall'archivio Git dei dati senza eseguibili né addestramento. Ricostruisce anche la legalità delle partite e verifica le azioni della rete dalle tracce. Un [secondo controllo](riscontro.mjs), separato dal codice dell'esperimento, rilegge PGN e UCI, ricostruisce i saldi, misura le sovrapposizioni e ripete il ricampionamento usando interi a 32 bit tramite BigInt. Il [riscontro](riscontro.json) coincide anche sui due intervalli e sul verdetto.

Dalla radice del ramo, con Node 24 e chess.js 1.4.0 come nei [comandi](comandi.md), eseguire

```powershell
node ricerca/auto03/avvia.mjs verifica
node ricerca/runs/AUTO-03/riscontro.mjs
```
