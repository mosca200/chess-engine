# AUTO-04 · Due generazioni di Andrea a quota fissa

**30 dicembre 2026 · La linea si ferma. Si conserva C.** Nella prova primaria G2 ottiene **43,5 punti su 96 contro C (45,31%)**. Nessuno dei tre confronti richiesti per la candidatura supera il 50%. Anche il vantaggio delle proposte autonome rispetto a quelle casuali resta da dimostrare.

[Esito automatico](esito.json) · [PGN della finale](finale/partite.pgn.gz) · [Registri UCI](finale/uci) · [Genealogia](genealogia.json) · [Piano](PIANO.md) · [Comandi e ripristino](comandi.md) · [Impronte](SHA256SUMS)

## Prova separata

I risultati sono quelli del primo giocatore indicato, con un punto per vittoria e mezzo per patta. Ogni confronto ha usato le stesse 48 aperture con entrambi i colori.

| Confronto | Vinte | Patte | Perse | Punti su 96 | Punteggio | Intervallo descrittivo al 95% | Include il 50% |
|---|---:|---:|---:|---:|---:|---:|---|
| **G2 contro C** | **34** | **19** | **43** | **43,5** | **45,31%** | **39,06–51,56%** | Sì |
| G1 contro C | 30 | 13 | 53 | 36,5 | 38,02% | 28,65–47,92% | No |
| G2 contro G1 | 36 | 17 | 43 | 44,5 | 46,35% | 39,58–52,60% | Sì |
| G1 contro R1 | 43 | 9 | 44 | 47,5 | 49,48% | 42,71–56,77% | Sì |
| G2 contro R2 | 33 | 20 | 43 | 43 | 44,79% | 39,06–50,00% | Sì, all'estremo superiore |

**Progresso.** G2 raccoglie sette punti più di G1 contro C. Nello scontro diretto resta però sotto la metà dei punti contro G1. Solo l'intervallo di G1 contro C esclude il pareggio, a sfavore di G1. Il costo rispetta la soglia prevista. Le tre condizioni sul punteggio falliscono tutte.

**Autonomia.** In ciascun passaggio i due vincitori provengono dallo stesso genitore. Il confronto misura congiuntamente la scelta delle esperienze e il modo di aggiornare la valutazione. La media dei due punteggi contro i controlli è **47,14%**, con intervallo **42,19–52,34%**. Nessuno dei due punteggi supera il 50% e il limite inferiore della media resta sotto il 50%. Le proposte autonome hanno individuato errori ricorrenti e cambiato strategia, ma il ciclo non mostra un vantaggio in partita sulle proposte casuali. La prova riguarda le proposte estratte con questi semi e questo spazio di modifiche.

### Punti per famiglia su otto disponibili

| Famiglia | G2–C | G1–C | G2–G1 | G1–R1 | G2–R2 |
|---|---:|---:|---:|---:|---:|
| Amsterdam | 5 | 3,5 | 4 | 4 | 3 |
| Australian | 4,5 | 3 | 4 | 2,5 | 2 |
| Barnes | 4 | 0,5 | 2 | 4 | 3,5 |
| Basque | 2,5 | 4 | 2,5 | 3,5 | 4,5 |
| Bongcloud | 3,5 | 2 | 4,5 | 4 | 4 |
| Canard | 2,5 | 1,5 | 3 | 4 | 3,5 |
| Horwitz | 3 | 4,5 | 3 | 6 | 4,5 |
| Marienbad | 4,5 | 6 | 5 | 3 | 4 |
| Polish | 2,5 | 2 | 3,5 | 4 | 3,5 |
| Rubinstein | 4,5 | 3 | 5 | 5 | 2,5 |
| Ware | 4 | 3,5 | 3,5 | 5 | 4,5 |
| Zukertort | 3 | 3 | 4,5 | 2,5 | 3,5 |

Contro C, G2 supera il 50% in quattro famiglie, lo raggiunge in due e scende sotto in sei. I 10.000 ricampionamenti con reinserimento mantengono insieme le quattro aperture, i colori e tutti e cinque i confronti di ciascuna famiglia. Si calcola anche la media dei due confronti contro i controlli in ciascuna replica. Gli intervalli hanno solo 12 famiglie di partenza. In sei di esse le quattro aperture derivano da un'unica linea del catalogo, estesa legalmente. [Criteri e limiti delle aperture](APERTURE.md)

## Come sono nate le proposte

**Decisioni fissate nel codice.** Ho stabilito due obiettivi numerici, le regole per formare i gruppi, la griglia delle modifiche ammesse, il controllo casuale, gli spareggi e il criterio finale. Il [piano](PIANO.md) fissa anche la quantità di lavoro. Nessuno ha indicato un tema scacchistico o una posizione da correggere. I due obiettivi confrontano la previsione statica del genitore con la stima PVS quattro semimosse più tardi (seguito) e con il risultato della partita (esito). Entrambi sono orientati al Bianco e misurati con l'errore quadratico medio.

**Decisioni di Andrea.** Da 48 partite del genitore contro sé stesso per generazione, Andrea misura gli errori in quattro gruppi di posizioni. Le soglie sono le mediane del numero di pezzi e della variazione assoluta di valutazione fra gli ultimi due livelli completati. La graduatoria tiene conto di gravità, frequenza nel campione, incertezza fra partite e, al secondo giro, degli effetti osservati in validazione. Per ciascun obiettivo il programma sceglie gruppo, 96 storie, quota da conservare del genitore e importanza dei giudizi profondi stabili. Nel controllo le scelte sono uniformi sullo stesso spazio, con 96 storie senza reinserimento. Semi di addestramento appaiati.

| Variante | Bersaglio | Gruppo | Storie nel gruppo su 96 | Genitore conservato | Peso profondo | Seme |
|---|---|---:|---:|---:|---:|---:|
| A11 | Seguito | 1 | 96 | 55% | 2 | 14140 |
| R11 | Seguito | 3 | 14 | 10% | 2 | 14140 |
| A12 | Esito | 2 | 96 | 55% | 6 | 14141 |
| R12 | Esito | 1 | 22 | 55% | 6 | 14141 |
| A21 | Seguito | 0 | 96 | 55% | 2 | 14240 |
| R21 | Seguito | 2 | 39 | 55% | 6 | 14240 |
| A22 | Esito | 2 | 96 | 55% | 2 | 14241 |
| R22 | Esito | 0 | 20 | 55% | 6 | 14241 |

Il gruppo 0 comprende le posizioni entro entrambe le mediane, il gruppo 1 supera solo la soglia di variazione, il 2 solo quella dei pezzi, il 3 entrambe. Le mediane passano da 19 pezzi e 7 centesimi di pedone a 21 e 10. I gruppi sono relativi a ciascun campione. [Ipotesi iniziali e alternative](gen1/ipotesi.json) · [Seconda diagnosi e memoria](gen2/ipotesi.json)

### Una modifica spiegata dalla prima generazione

Nella prima validazione il vincitore G1 ha aumentato l'errore sull'esito del gruppo 2 da 0,23444 a 0,24656 su 392 posizioni, un peggioramento del 5,17%. Nel secondo studio questo gruppo resta il primo per priorità sull'esito. In 321 delle 430 osservazioni la previsione differisce dal risultato di almeno 0,20. L'errore quadratico medio per partita è 0,18323, con errore standard 0,02108 fra 48 partite.

Andrea mantiene il gruppo 2 per A22 e riduce **da 6 a 2** il peso dei figli stabili. La frequenza elevata avrebbe comportato 6. La regressione misurata nella prima validazione porta a 2 secondo la regola già congelata. Per il seguito, A21 passa invece dal gruppo 1 al gruppo 0. L'errore di G1 era aumentato del 17,33% nel primo e dell'11,04% nel secondo. Anche i nuovi dati favorivano il gruppo 0. Il cambio di gruppo da solo non isola l'effetto della memoria.

### Rianalisi e addestramento

Ogni proposta ha ricevuto le stesse righe ordinarie della propria generazione e 192 esempi di figli, giocata e rivale, con storia completa e TT indipendente. Ciascun genitore ha giudicato una volta sola ogni coppia comune. Tutte le proposte che l'hanno richiesta ne pagano il costo nel registro. Sono esclusi dai campioni le orbite storiche e i dati delle fasi precedenti, incluse le posizioni di validazione. Le partite lunghe forniscono al massimo 16 turni per colore.

| Generazione | Ordinarie | Storie uniche su 384 | Figli | Nodi effettivi | Rivale migliore | Giocata migliore | Neutri | Incerti |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Prima](gen1/sintesi.json) | 1.535 | 352 | 704 | 1.476.395.008 | 10 | 157 | 119 | 66 |
| [Seconda](gen2/sintesi.json) | 1.520 | 358 | 716 | 1.499.463.680 | 15 | 153 | 141 | 49 |

Ogni figlio ha ricevuto 2.097.152 visite salvo un terminale per materiale insufficiente, storia 39/134 del secondo studio. I [primi confronti](gen1/confronti.json.gz) e i [secondi](gen2/confronti.json.gz) contengono rispettivamente cinque e quattro prove su singoli figli. Tutti i vantaggi con segno sono stime del genitore. Nessuna coppia aveva due esiti dimostrati.

Le otto [reti](RETE.md) hanno ricevuto 320 passi ciascuna sulla RTX 3090. Sono state verificate tutte le 13.756 valutazioni di addestramento in PyTorch, JavaScript e C++20, con errore massimo zero centesimi di pedone. La prima generazione parte da correzione nulla, la seconda dal solo G1. Le otto varianti modificano effettivamente la valutazione ricevuta. Nei tornei si usa solo il calcolo incrementale sulla CPU.

## Selezione e alternative scartate

Le quattro varianti di ogni generazione hanno affrontato il proprio genitore su 12 aperture comuni a colori invertiti. La colonna finale misura la variazione dell'errore dichiarato rispetto al genitore sui turni comuni della cella scelta. Un segno positivo indica un peggioramento. Le righe di validazione sono 1.522 nella prima generazione e 1.529 nella seconda.

| Variante | Vinte | Patte | Perse | Punti su 24 | Righe mirate | Variazione errore |
|---|---:|---:|---:|---:|---:|---:|
| [A11 → G1](A11/training.json) | 10 | 4 | 10 | 12 | 438 | +17,33% |
| [A12](A12/training.json) | 5 | 5 | 14 | 7,5 | 392 | +8,81% |
| [R11](R11/training.json) | 6 | 2 | 16 | 7 | 307 | +27,17% |
| [R12 → R1](R12/training.json) | 7 | 5 | 12 | 9,5 | 438 | +5,44% |
| [A21 → G2](A21/training.json) | 10 | 3 | 11 | 11,5 | 438 | +1,98% |
| [A22](A22/training.json) | 10 | 3 | 11 | 11,5 | 417 | +1,25% |
| [R21 → R2](R21/training.json) | 12 | 3 | 9 | 13,5 | 417 | +8,94% |
| [R22](R22/training.json) | 10 | 3 | 11 | 11,5 | 438 | −3,09% |

La [prima selezione](gen1/selezione.json) sceglie A11 e R12 in base ai punti. La [seconda](gen2/selezione.json) registra la regressione di entrambe le proposte autonome contro G1. A21 prevale allo spareggio sull'errore medio comune, 0,092227 contro 0,092280. R21 vince il controllo. **Solo R22 ha ridotto l'errore previsto**, ma ha ottenuto due punti in meno di R21. Nessuna scelta è stata rivista dopo aver osservato la finale.

### Una posizione sfavorevole per G2

Fra le 438 righe della cella prevista per A21 ho preso a posteriori quella con il più grande aumento dell'errore sul seguito. È la [partita 26 della seconda validazione](verifica2/partite.pgn.gz), Inglese, G1–A21. Prima della 38ª mossa del Bianco la posizione è

```text
1q4k1/3b1r2/2pP2P1/1pR5/1r2N3/3Pn3/4P3/Q3KB2 w - - 0 38
```

La valutazione statica per il Bianco scende da −90 di G1 a −226 di G2, da 0,378 a 0,222 sulla scala di apprendimento. La ricerca di G1 sceglie 38.gxf7+ in tutti e sei i livelli completati. Dopo 38…Rxf7 39.Df6+ Rg8 annuncia matto in due. Seguono 40.Tg5+ Rh7 41.Dg7#. La sequenza mostra un limite della previsione statica. Non dimostra quale mossa avrebbe scelto G2 con il Bianco. [Traccia UCI](verifica2/uci/0001.jsonl.gz) · [Campione comune](gen2/validazione.json.gz)

## Costo a nodi uguali

Le [60 storie](storie-costo.json) sono state scelte nel primo studio prima delle rianalisi. Il [registro isolato](costo.gz) comprende 300 ricerche misurate in una sessione, dopo riscaldamento. Ogni modello ha usato 15.728.640 nodi. Le quattro reti danno tracce diverse da C in tutte le storie, contando anche valori e nodi dei livelli.

| Modello | Secondi su 60 | Variazione rispetto a C |
|---|---:|---:|
| C | 11,403 | — |
| G1 | 10,290 | −9,76% |
| G2 | 10,265 | −9,98% |
| R1 | 10,287 | −9,78% |
| R2 | 10,266 | −9,96% |

Il rapporto [G2/C](costo.json) è 0,9002 e rispetta il limite 1,10. Sono tempi UCI fra `go` e `bestmove` sullo stesso computer, con ordini bilanciati. I binari e gli alberi visitati differiscono. La misura non identifica il costo della sola rete né consente conclusioni sulla forza a parità di tempo.

## Integrità e riproducibilità

[Mandato b62414a](https://github.com/mosca200/chess-engine/blob/b62414a4cc57c4938518b9552c37588dc6b8e872/ORCHESTRATORE.md) · [Codice aaf9d1b](https://github.com/mosca200/chess-engine/commit/aaf9d1b2d3d9c60ef945fafed14ab9e32ae9714a) · [Piano 55c45cd](https://github.com/mosca200/chess-engine/commit/55c45cdbcc67d30f8a7c037762b6cd6d96dcfec0) · [Genealogia 4591dbb](https://github.com/mosca200/chess-engine/commit/4591dbb3c9d8fa743469ab1eb4763340e5946f4a) · [Archivio c47802c](https://github.com/mosca200/chess-engine/commit/c47802ca460f31e7e55c82280b8ff3dbe6525385)

Ho creato la copia pulita da `origin/main` e incorporato [AUTO-03](../AUTO-03/RAPPORTO.md) con merge `392d471`. I suoi pesi e i registri precedenti sono invariati. In questa campagna il genitore iniziale è C, con le politiche di AUTO-02 e AUTO-03 disattivate. Il codice, i semi e le regole sono rimasti fissi. Il comando ha registrato in Git le [prime ipotesi](https://github.com/mosca200/chess-engine/commit/a8b325154c4601810ba9c9d9e37e742a86166dd3) e le [seconde](https://github.com/mosca200/chess-engine/commit/f4d53ba9b16577b57511bd9f2ceeb24c097d4535) prima delle rispettive rianalisi, le reti del [primo giro](https://github.com/mosca200/chess-engine/commit/fcf14c6aeb1f1657712d073ee109eb3302de8f17) e del [secondo](https://github.com/mosca200/chess-engine/commit/c7dff44c7ea98cc3961a7d6d1e0102fd110e9b0b) prima delle validazioni, i quattro vincitori e il calendario prima di costo e finale.

Sono state controllate 168 radici titolari e 88 riserve rispetto a 413.707 orbite storiche e ai prefissi dei libri. Le 12 famiglie finali escludono le 71 storiche e le 12 di AUTO-03. Al momento del [congelamento finale](finale/calendario.json) il controllo aggiuntivo ha considerato 32.516 posizioni distinte del nuovo sviluppo, incluse continuazioni e rianalisi. Nessuna sostituzione in alcuna fase.

### Esecuzione

[Tempi](tempi.json) e [registro](campagna.log) documentano una sola sessione di **48 min 9,758 s** sui 60 minuti consentiti, senza pause o riavvii. Il [banco](PARTITE.md) ha mantenuto 12 partite attive finché restava coda, con 708 riassegnazioni. L'ultima colonna è il tempo minimo misurato con dodici ricerche UCI effettivamente sovrapposte, ricavato da finestre conservative. Include solo i tratti di sovrapposizione garantita.

| Fase e PGN | Partite | Turni fuori libro | Ricambi | Secondi con 12 ricerche |
|---|---:|---:|---:|---:|
| [Studio 1](studio1/partite.pgn.gz) | 48 | 5.172 | 36 | 16,44 |
| [Validazione 1](verifica1/partite.pgn.gz) | 96 | 10.560 | 84 | 16,63 |
| [Studio 2](studio2/partite.pgn.gz) | 48 | 5.947 | 36 | 67,51 |
| [Validazione 2](verifica2/partite.pgn.gz) | 96 | 10.941 | 84 | 139,22 |
| [Finale](finale/partite.pgn.gz) | 480 | 59.225 | 468 | 864,35 |

Le 768 partite hanno richiesto 24.063.292.113 nodi su 91.845 turni fuori libro. Il tetto è 262.144 nodi a turno. In 56 turni è intervenuta prima la protezione originale a 128 livelli. Nessuna violazione del budget o vittoria tecnica. Si contano 640 matti, 47 reclami per triplice ripetizione, 44 per la regola delle 50 mosse, 36 patte per materiale insufficiente e uno stallo.

### Verifiche e ripristino

Superate 22 prove Node, incluso il cambio delle proposte sui due campioni sintetici a parità di semi. Una prima prova ha rivelato che per campioni pari l'uso del solo elemento centrale superiore poteva accorpare i due gruppi. Prima del congelamento ho corretto la mediana usando entrambi gli elementi centrali. Le prove hanno verificato anche riassegnazione, arresto ordinato e ripresa senza duplicati, conservazione del cronometro, ripresa CUDA con identità dei pesi e rispetto delle soglie. Il controllo C++ della rete ha superato 20.723 ripristini. L'arresto forzato può perdere la frazione di tempo dall'ultimo salvataggio, come descritto nei [comandi](comandi.md). Non si è verificato nella campagna.

Il [ricalcolo offline](offline.log) ricostruisce l'esperimento dall'archivio Git senza binari o addestramento. Un [secondo programma](riscontro.mjs) usa soltanto moduli standard Node per rileggere i registri e controllare i risultati, i bilanci, le finestre, il costo e gli intervalli con istogrammi e aritmetica intera. Il [riscontro](riscontro.json) coincide anche sui due criteri decisionali. I tempi e l'esecuzione originaria dei motori e della GPU restano osservazioni registrate.

```powershell
node ricerca/auto04/avvia.mjs verifica
node ricerca/runs/AUTO-04/riscontro.mjs
```

Per ripristinare C usare la Release verificata `e22deec7f97f349a35d3035d3a855d3a6123278e` con `ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi` e `setoption name SearchMode value PVS`. La [prova a rete spenta](ripristino.json) conferma la parità dei due binari su quattro storie. Nessuna promozione, stima Elo o modifica alle installazioni di gioco.
