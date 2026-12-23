# Cosa conviene sviluppare nel motore di scacchi

Studio esplorativo locale del 23 dicembre 2026. Node.js 24.14.0, Windows x64, Ryzen 3 7320U. Una ricerca alla volta con un thread di calcolo. La prima versione del prompt proponeva di alternare l'esame della mossa favorita con quello della rivale più promettente. Ho verificato la proposta e le alternative prima di definire il nuovo piano.

**La scelta per il progetto.** Svilupperei un controllore che chiede se una rivale può superare la mossa migliore alla profondità corrente. Il prototipo arriva vicino a PVS, un riferimento classico, e sa decidere anche quando il punteggio preciso di una mossa resta ignoto. A tempo uguale non è emerso un vantaggio affidabile. La parte da sperimentare è se l'autoapprendimento possa scegliere meglio quali verifiche eseguire.

**In breve.** 1.760 posizioni tattiche distinte, di cui 320 nell'ultima prova, tre tipi di finali e 16.000 continuazioni giocate nei finali. Le prime mosse pubblicate su Lichess misurano il successo su un insieme di problemi tattici. Per stimare la forza serviranno partite complete con un orologio e un avversario. Nessuna prova del laboratorio ha coinvolto Stockfish.

## 1. Prova di mediogioco

Ho estratto problemi con almeno dieci pezzi da un prefisso di 512 KiB del [database pubblico di Lichess](https://database.lichess.org/#puzzles), distribuito con licenza CC0. Dopo la prima mossa del file, i metodi ricevono solo la posizione. Tema, sequenza corretta e punteggio sono esclusi dalla ricerca. Il campione è stratificato e limitato a una parte del database. I problemi hanno una soluzione tattica, quindi non rappresentano le posizioni di una normale partita.

Il primo confronto usa lo stesso ordinamento iniziale e una valutazione semplice di materiale, centralizzazione e scacco. Il tetto è 1.024 visite per posizione. Ogni ritorno su un nodo conta ancora come visita, anche se la generazione delle mosse è già in memoria. Per questi risultati a visite fisse si riusa la struttura di gioco tra metodi, senza condividere le priorità della ricerca.

| Gruppo | Alpha-beta semplice | Costo | Soglia congiunta | Risposte prima |
|---|---:|---:|---:|---:|
| 200 matti in due | 62,5% | 55,0% | 52,5% | 97,0% |
| 200 tattiche di vantaggio | 50,0% | 33,5% | 34,0% | 60,0% |
| 300 nuove tattiche di vantaggio | 51,7% | 34,7% | 35,0% | 66,3% |
| 100 matti in tre | 41,0% | 27,0% | 26,0% | 44,0% |

Per il matto in due viene verificato che dopo la mossa proposta ogni difesa consenta il matto. Per gli altri gruppi si misura la coincidenza della prima mossa con quella pubblicata. Una soluzione alternativa può così risultare errata. Nei 300 problemi nuovi il metodo che esamina le risposte trova 199 mosse pubblicate contro 155. Il vantaggio di 14,7 punti percentuali ha un intervallo descrittivo al 95% da 9,3 a 20,0 punti. Nei matti in tre la differenza di 3 punti ha intervallo da −6 a +12.

Tutti i 200 matti in due iniziano con scacco. Una verifica specializzata, con 256 visite prelevate dalle 1.024, ha dimostrato tutti e 200 i matti con le tre strategie a cui è stata applicata. Sui 300 problemi di vantaggio non ha trovato alcun matto e ha abbassato il risultato di Risposte prima dal 66,3% al 65,3%. È una ragione per attivarla in modo selettivo e addebitarle sempre il tempo speso.

### Cosa fanno gli algoritmi

- **Alpha-beta semplice** completa iterazioni di profondità crescente e riusa l'ordine della mossa precedente. Non include quiescenza o una tabella di punteggi. È un riferimento didattico, molto più semplice di un motore di vertice.
- **Costo** stima quanto sarebbe difficile cambiare la decisione alla radice. Se una sola variazione basta usa il minimo dei costi, altrimenti li somma. Tiene conto di distanza dalla soglia e incertezza della foglia. La variante congiunta ammette anche una correzione simultanea delle due mosse verso un valore intermedio.
- **Risposte prima** valuta le mosse legali, poi una risposta per candidata quando il budget lo consente. Alterna fino a tre rami prioritari. Prova a rispondere alla difesa peggiore e allarga l'insieme delle difese considerate. Riusa la mossa che ha funzionato in un ramo vicino se è legale, mai il punteggio. Il prototipo si ferma dopo tre semimosse. La valutazione delle difese ancora inesplorate resta il suo punto fragile.

### Confronto con una ricerca classica più forte

I risultati precedenti possono indurre a promuovere troppo presto la ricerca sperimentale. Ho selezionato 400 nuovi problemi senza tag di matto, metà con tre semimosse di soluzione e metà con almeno cinque. Ho aggiunto al riferimento un ordinamento più efficace e la quiescenza, che completa gli scambi e considera tutte le evasioni dallo scacco. Ho disattivato a turno la quiescenza e il riuso delle risposte.

| Lunghezza e visite | Alpha-beta ordinato | Con quiescenza | Risposte prima | Senza riuso delle risposte |
|---|---:|---:|---:|---:|
| Brevi, 1.024 | 46,0% | 79,0% | 61,5% | 63,0% |
| Brevi, 4.096 | 70,0% | 85,0% | 69,0% | 68,5% |
| Lunghe, 1.024 | 45,5% | 52,5% | 53,5% | 52,5% |
| Lunghe, 4.096 | 52,5% | 62,5% | 52,5% | 53,0% |

Il riuso delle mosse di risposta non ha dato un effetto coerente. A 4.096 visite Risposte prima ha consumato in media circa 3.450 visite nei problemi brevi e 3.544 in quelli lunghi. Si ferma a tre semimosse e può esaurire prima il lavoro che sa svolgere. Le medie nei test a tempo sono calcolate su due ripetizioni ruotando l'ordine e usando ogni volta una nuova scacchiera, senza dati memorizzati da altre ricerche.

Nei test a tempo, ciascuna lunghezza ha 80 posizioni a 50 ms e altre 40 a 200 ms. La tabella riporta la percentuale di prime mosse uguali alla soluzione pubblicata. Non si può attribuire al solo aumento del tempo una differenza fra due campioni diversi.

| Serie | Alpha-beta con quiescenza | Risposte prima | Differenza in punti, IC 95% |
|---|---:|---:|---:|
| Brevi, 50 ms | 84,38% | 66,25% | −18,13 [−27,50 a −8,75] |
| Brevi, 200 ms | 85,00% | 67,50% | −17,50 [−32,50 a −2,50] |
| Lunghe, 50 ms | 48,75% | 54,38% | +5,63 [−3,75 a +15,63] |
| Lunghe, 200 ms | 61,25% | 47,50% | −13,75 [−26,25 a −2,50] |

### Cosa succede dando la stessa quiescenza a entrambi

Per isolare il ruolo della routine tattica ho riscritto i due metodi con una funzione comune e senza il riuso delle mosse di taglio del riferimento precedente. I 240 nuovi problemi provengono da partite diverse da quelle dei primi 1.200. Su 120 posizioni per gruppo le percentuali a visite fisse sono queste.

| Serie | Alpha-beta | Risposte prima | Alpha-beta con Q | Risposte con Q | Q solo alla terza semimossa |
|---|---:|---:|---:|---:|---:|
| Brevi, 1.024 | 50,00% | 70,00% | 75,00% | 55,83% | 53,33% |
| Brevi, 4.096 | 74,17% | 75,83% | 85,00% | 64,17% | 61,67% |
| Lunghe, 1.024 | 45,83% | 49,17% | 56,67% | 43,33% | 39,17% |
| Lunghe, 4.096 | 55,83% | 53,33% | 62,50% | 44,17% | 46,67% |

A 50 ms, su 80 posizioni per gruppo ripetute due volte, Risposte con Q raggiunge il 60,00% contro il 70,63% di alpha-beta con Q nelle brevi. Nelle lunghe arriva al 43,75% contro il 53,75%. Le differenze sono −10,63 [−20,00 a −2,50] e −10,00 [−17,50 a −3,75] punti percentuali.

**Dove va il lavoro.** Risposte con Q richiede una stima puntuale della posizione dopo ciascuna candidata. Alpha-beta può fermarsi appena una difesa è sufficiente a escluderla. A 1.024 visite la variante sperimentale ha speso in media 974 visite aggiuntive nella quiescenza. In 126 casi su 240 ha esaurito il budget prima di completare il primo esame di tutte le mosse. Il riferimento ha mancato la prima iterazione 6 volte. A 4.096 visite i conteggi sono 28 e 0. Le versioni sperimentali possono restituire la migliore fra le mosse esaminate quando il giro è incompleto. La versione classica in assenza di iterazioni complete usa una scelta statica di emergenza. Queste differenze fanno parte dei risultati.

La lezione è conservare una decisione valida mentre si controlla una rivale. Se basta sapere se una mossa supera una soglia, cercarne la valutazione precisa può essere troppo costoso.

### Confrontare direttamente le mosse con una soglia

Ho realizzato un secondo prototipo in [sfida.mjs](tattica/sfida.mjs). A ogni profondità cerca una mossa che nessun'altra possa superare. Per ogni candidata mantiene due limiti interi sul suo valore minimax a quella profondità. Prima verifica se almeno una raggiunge una stima iniziale. Se nessuna ci riesce riduce la soglia al massimo dei limiti superiori. Appena ha una favorita, chiede a ciascuna rivale ancora in gara se può superarne il limite inferiore. Le parità rispettano l'ordine fissato a inizio iterazione. Ogni verifica completata restringe un intervallo. Allo scadere del tempo viene utilizzata l'ultima decisione completa. Se manca, si seleziona una mossa legale usando le stime statiche disponibili.

Un esempio su una scala intera rende il criterio verificabile. Se i margini di A sono [40, 90], quelli di B [15, 39] e quelli di C [20, 75], B è esclusa a questo livello. Per C è sufficiente chiedere se raggiunge 41, assumendo che A prevalga a parità. Se il limite superiore di C scende a 40, A vince il confronto. Il valore esatto di A può restare sconosciuto. Un livello più profondo può cambiare tutto.

Il controllo comprende alpha-beta e *Principal Variation Search* (PVS). La modalità Soglia esamina prima la mossa della precedente iterazione. La variante Priorità affianca una stima grezza del costo basata sull'iterazione precedente. Tutti usano la stessa scala 0–10.000, la stessa quiescenza e memoria separata per singolo percorso. I limiti dei nodi sono riusati soltanto a parità di profondità residua. Non si uniscono storie diverse.

Il criterio ha precedenti nella [ricerca con memoria di Plaat e colleghi](https://ijcai.org/proceedings/1995/36) e nel [Best Node Search descritto da Rutko](https://www.bjmc.lu.lv/fileadmin/user_upload/lu_portal/projekti/bjmc/Contents/770_7.pdf). La domanda di ricerca riguarda la scelta e il costo delle verifiche. La selezione tramite soglie ha una storia precedente a questo studio.

Un minimax esaustivo sui 1.000 alberi di verifica ha controllato le decisioni dei quattro metodi a cinque profondità. Tutte le 20.000 decisioni concordano. Per le due varianti a soglia ho verificato 27.893 risposte rispetto ai valori esatti. Altre 4.000 interruzioni, una visita prima del termine, hanno conservato la scelta dell'ultima profondità completata. Queste verifiche includono parità e finte evasioni dallo scacco nei giochi sintetici. Il motore completo dovrà ripeterle con le regole reali.

#### Risultato della ricerca a soglia

La prova usa 320 ulteriori problemi, 160 per lunghezza. A 4.096 visite i due metodi principali trovano rispettivamente **237** (Soglia) e **232** (PVS) prime mosse pubblicate su 320. I cinque casi in più sono una differenza esplorativa. Il confronto per lunghezza segue sotto. La colonna Priorità usa l'ordinamento in funzione del costo.

| Gruppo | Alpha-beta | PVS | Soglia | Priorità |
|---|---:|---:|---:|---:|
| Brevi, 1.024 | 72,50% | 71,88% | 73,13% | 73,13% |
| Brevi, 4.096 | 76,25% | 76,25% | 77,50% | 76,88% |
| Lunghe, 1.024 | 55,00% | 55,63% | 57,50% | 56,88% |
| Lunghe, 4.096 | 68,75% | 68,75% | 70,63% | 70,63% |

**Che cosa è cambiato realmente.** A 4.096 visite Soglia ha terminato 884 iterazioni su 924 con un intervallo ancora aperto per la mossa scelta. Poteva decidere pur ignorando il punteggio esatto a quel livello. Dove entrambi i metodi hanno finito il secondo livello, il rapporto medio geometrico fra le visite richieste da Soglia e da PVS è stato 0,962 nelle brevi (156 casi) e 0,897 nelle lunghe (157 casi). La stima esclude i casi in cui uno dei metodi non ha finito il livello. Il vantaggio può sparire ai livelli successivi. Le chiamate ripetute e la gestione delle priorità consumano risorse. A 4.096 visite, la variante Priorità ha raggiunto una profondità media inferiore alla versione semplice in entrambi i gruppi.

Il criterio primario è il numero di livelli completati a 50 ms. Per ogni lunghezza ho usato 100 problemi con due repliche a 50 ms e altri 50 con due repliche a 200 ms. Il tempo include ricerca e decisione, a partire dalla posizione già caricata. Non include il protocollo UCI. La differenza è calcolata come Soglia meno PVS, in semimosse.

| Prova | Profondità PVS | Profondità Soglia | Differenza, IC 95% | Mossa pubblicata PVS | Mossa pubblicata Soglia |
|---|---:|---:|---:|---:|---:|
| Brevi, 50 ms | 1,685 | 1,720 | +0,035 [−0,050 a +0,115] | 75,0% | 76,0% |
| Lunghe, 50 ms | 1,535 | 1,570 | +0,035 [−0,050 a +0,120] | 55,0% | 53,5% |
| Brevi, 200 ms | 2,620 | 2,540 | −0,080 [−0,200 a +0,020] | 68,0% | 68,0% |
| Lunghe, 200 ms | 2,530 | 2,560 | +0,030 [−0,060 a +0,130] | 70,0% | 68,0% |

A 50 ms, su 400 esecuzioni per algoritmo, PVS ha usato 25 volte la scelta di emergenza e Soglia 20. Le esecuzioni oltre il 110% del tempo nominale sono state 3 per PVS e 1 per Soglia. A 200 ms ci sono state rispettivamente 2 e 0 scelte di emergenza e nessuno sforamento del 10%. Le medie includono questi casi.

**Quanto potrebbe imparare il selettore.** Dopo le prove ho confrontato sui registri i due ordinamenti interi Soglia e Priorità. A 4.096 visite hanno scelto mosse diverse 3 volte su 320. In uno dei tre casi Soglia ha trovato la mossa pubblicata e Priorità l'ha persa. Negli altri due nessuna delle due l'ha trovata. Anche un selettore che conoscesse già l'esito e scegliesse il migliore fra i due ordinamenti per ogni posizione avrebbe trovato 237 soluzioni, esattamente quante Soglia da sola. Lo stesso limite si osserva a 1.024 visite. Questo vincolo vale per questi due ordinamenti e questi problemi. Un modello che interviene durante la ricerca può produrre percorsi diversi da entrambi. Conviene raccogliere anche esempi di costo e di risposta a ogni singola domanda.

**Verdetto.** Non è emerso un vantaggio affidabile a tempo uguale. La procedura ha dimostrato che sa concludere il confronto senza determinare sempre un valore preciso. Il prossimo esperimento utile è misurare se un selettore appreso riduce il lavoro speso per confronti che lasciano invariata la decisione. L'esperimento deve includere il costo del selettore. PVS rimane il riferimento da battere.

## 2. Cosa ha imparato il modello

Ho provato due forme di apprendimento.

**Scegliere una ricerca.** A partire dallo stesso albero parziale, un piccolo regressore sceglie se continuare con l'alternanza fra favorita e rivale o passare al costo di confutazione. Su 6.000 posizioni di addestramento 864 hanno prodotto differenze nella correttezza della mossa. Il selettore ha superato entrambe le alternative fisse solo nel campione di donna. Non lo proporrei come componente principale.

**Confrontare due mosse.** Su 6.000 radici, 2.000 per materiale, il prototipo ha forzato la prima e la seconda scelta in due continuazioni distinte. Ha poi giocato entrambi i colori con lo stesso algoritmo congelato, 256 visite per semimossa e limite di 60 semimosse. L'apprendimento usa solo gli esiti osservati. Nei finali di donna e torre, se entrambe le continuazioni vincono, preferisce quella che arriva al matto prima. Nei pedoni considera solo vittoria e patta. Le tabelle esatte servono a selezionare le famiglie di posizioni iniziali e a valutare i risultati. Le etichette del comparatore vengono dalle continuazioni giocate.

Nella prima serie, 1.369 coppie di pedone su 2.000 erano incomplete. Il motore a volte sceglieva una vittoria futura stimata a pari valore con la promozione vincente immediata. Ho ripetuto le stesse 4.000 continuazioni di pedone dando precedenza alla vittoria immediata a pari valore. Nessuna di queste coppie è rimasta incompleta. Le serie di donna e torre non sono cambiate. Il registro contiene quindi 16.000 continuazioni e 6.000 radici di addestramento distinte. Il modello aggiornato usa 5.963 coppie concluse, con una copia a segno invertito di ciascuna. Le copie invertite non sono osservazioni indipendenti.

Un regressore lineare regolarizzato usa 13 differenze fra le alternative, incluse stime, dispersione, visite e risposte esplorate. Sopra la soglia fissata di 0,1 può preferire la seconda scelta, con protezioni per stime già risolte. I pesi vengono congelati. In una partita completa la raccomandazione è usare questo segnale per chiedere una verifica, lasciando intatte le vittorie dimostrate.

### Controllo su posizioni assenti dalle partite di addestramento

Il primo insieme di prova aveva radici diverse da quelle iniziali di addestramento. Alcune di queste posizioni erano però apparse nelle continuazioni giocate. Il controllo finale ha quindi escluso le prime 7.500 radici per materiale e le posizioni incontrate nelle linee giocate, comprese quelle interrotte, con simmetrie e turno. I discendenti delle nuove ricerche possono ancora essere comuni. Rimaniamo negli stessi tre tipi di finale.

Con 512 visite su 1.000 nuove posizioni per materiale, il modello ha cambiato 56 decisioni. Ha prodotto 22 miglioramenti, 7 peggioramenti e 27 risultati invariati rispetto alla scelta della stessa ricerca senza correzione.

| Finale | Alpha-beta semplice | Costo incrementale | Con apprendimento | Utile / dannosa | Effetto del modello in punti percentuali, IC 95% |
|---|---:|---:|---:|---:|---:|
| Donna | 63,0% | 69,5% | 70,1% | 7 / 1 | +0,6 [0,1 a 1,2] |
| Torre | 72,0% | 74,9% | 75,7% | 13 / 5 | +0,8 [0,0 a 1,6] |
| Pedone | 91,9% | 92,1% | 92,2% | 2 / 1 | +0,1 [−0,2 a 0,5] |

Per donna e torre conta la mossa che mantiene il matto più breve contro difesa ottimale. Anche una mossa classificata come errore può ancora vincere. Per il pedone conta la conservazione della vittoria in posizioni dove almeno una mossa patta. Le percentuali dei tre materiali rispondono a domande diverse.

Con 2 ms nominali, su altre 500 radici per materiale, tre ripetizioni alternate e costo dell'inferenza incluso, il guadagno del modello rispetto alla versione senza apprendimento a tempo pieno è stato +0,27 punti con la donna, +0,67 con la torre e +0,20 con il pedone. Tutti e tre gli intervalli includono zero. Rispetto alla decisione precedente della stessa ricerca il modello ha cambiato in meglio il saldo di 12 decisioni con la donna e 5 con la torre e lo ha peggiorato di una col pedone. Questo isola gli scambi effettuati, mentre il confronto a tempo pieno include anche il calcolo sacrificato per poter usare il modello.

**Limite pratico.** A 2 ms il modello aggiornato ha conservato il 95,47% delle vittorie di pedone contro il 97,67% di alpha-beta semplice. La differenza stimata è −2,2 punti, con intervallo da −4,0 a −0,53. Questo risultato sconsiglia di sostituire la ricerca classica in modo indiscriminato.

## 3. Controlli tecnici e precedenti scientifici

Gli alberi sintetici hanno una funzione precisa. Servono a scoprire errori di propagazione e di scelta. Su 1.000 alberi per famiglia a 257 visite, la ricerca per costo ha scelto una mossa ottima nel 97,8% dei casi regolari, nel 95,2% dei casi tattici simulati e nell'85,6% di quelli con errore sistematico. Il risultato sui problemi reali è molto diverso. Questo è il motivo per cui i giochi sintetici restano test di sviluppo.

Le tabelle locali dei tre finali sono state costruite da zero. Ho controllato la ricorrenza minimax o l'insieme delle vittorie su 1.098.916 configurazioni legali, inclusi entrambi i turni. Per la torre il numero di classi di simmetria col Nero al tratto coincide con le 28.056 voci del [dataset UCI di Bain e Hoff](https://archive.ics.uci.edu/dataset/23/chess%2Bking%2Brook%2Bvs%2Bking). Ho anche confrontato 21.261 mosse in 1.801 posizioni con [chess.js 1.4.0](https://github.com/jhlywa/chess.js/releases/tag/v1.4.0). È una verifica del generatore su un campione. Le tabelle complete non sono state confrontate voce per voce con un secondo oracolo.

La cache incrementale ha mantenuto la scelta e la valutazione del metodo originale in 1.800 confronti. A 2.048 visite il rapporto fra i tempi dei due metodi andava da 1,93 a 2,82 nella ripetizione finale. Il rapporto dipende da implementazione e macchina. L'esperimento a blocchi non ha dato un vantaggio sistematico.

Le idee hanno precedenti in [B* di Berliner](https://www.sciencedirect.com/science/article/pii/0004370279900031), nei [conspiracy numbers di McAllester](https://www.sciencedirect.com/science/article/pii/0004370288900197), nel [valore del calcolo di Russell e Wefald](https://ijcai.org/proceedings/1989/53), nella [scelta della mossa alla radice](https://proceedings.neurips.cc/paper_files/paper/2017/hash/a6d259bfbfa2062843ef543e21d7ec8e-Abstract.html) e nell'[apprendimento della selezione dei calcoli](https://arxiv.org/abs/1711.06892). Lo studio mette alla prova una combinazione di meccanismi. Non stabilisce una priorità scientifica.

Tutti gli intervalli citati sono descrittivi, con 2.000 ricampionamenti appaiati per posizione. Le repliche di una posizione restano insieme. I confronti sono multipli, l'hardware è uno solo e i tempi possono variare. Non è stato giocato alcun match contro Stockfish. Il laboratorio non è un eseguibile UCI e non fornisce una stima Elo.

## 4. Come verificare e ripetere lo studio

Il [prompt di sviluppo](../PROMPT_ALGORITMO.md) è autonomo. Il laboratorio è materiale di verifica facoltativo. Il file `protocollo.md` descrive il primo ciclo di prove sui finali. Le serie successive sono esplorative e sono documentate negli script e nei rispettivi riepiloghi JSON. Le decisioni grezze sono in `risultati/*.jsonl.gz`. Le tabelle complete dei finali sono ricostruite in memoria quando servono.

Usa Node.js 24.14.0, con supporto Zstandard, e PowerShell dalla cartella del prompt. Per una copia estratta dall'archivio installa la dipendenza locale fissata nel lockfile. La copia di lavoro ha già chess.js 1.4.0. Il codice tattico usa alcune sue funzioni interne.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
node .\laboratorio\verifica.mjs
```

La verifica non rigenera i risultati. Rilegge i dati, controlla identificatori, mosse e riepiloghi, esegue test di correttezza e verifica gli hash dei sorgenti registrati nei rispettivi esperimenti. Conserva la codifica e i terminatori di riga originali. Se un test fallisce restituisce un codice diverso da zero.

Per rigenerare tutte le prove usa una **copia separata** perché questi comandi riscrivono i registri corrispondenti. L'esecuzione completa richiede più tempo. Lancia una prova per volta. Le misure a tempo variano con la macchina e il carico.

```powershell
$prove = @(
  'prove.mjs', 'prove.mjs tempo', 'replica.mjs', 'autoapprendimento.mjs',
  'conferma.mjs', 'indipendente.mjs', 'tattica/prova.mjs', 'tattica/estesa.mjs',
  'tattica/parita.mjs', 'tattica/misura-sfida.mjs', 'verifica.mjs'
)
foreach ($prova in $prove) {
  $parametri = ('.\laboratorio\' + $prova).Split(' ')
  node @parametri
  if ($LASTEXITCODE -ne 0) { throw "Errore durante $prova" }
}
```

Il frammento `lichess-inizio.zst` contiene solo i primi 524.288 byte del [file di problemi Lichess](https://database.lichess.org/#puzzles) e viene letto dal codice come prefisso. L'hash del campione è in `risultati/tattica.json`. Le prove usano la posizione risultante dalla prima mossa del file. I finali semplificati e le prove tattiche non riproducono ogni regola agonistica. In particolare il prototipo tattico tratta la triplice ripetizione osservata dalla radice e il raggiungimento di 100 semimosse senza progressi come patte. La prima tappa del progetto completo richiede di distinguere i diritti di reclamo dalle patte automatiche.
