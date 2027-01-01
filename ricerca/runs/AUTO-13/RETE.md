# AUTO-13 · Dalla posizione alle probabilità

[Programma](../../auto13/rete.py) · [Test sintetici](../../auto13/rete_test.py) · [Preparazione dei dati](DATI.md) · [Ricerca C++20](MOTORE.md)

## Cosa apprende la rete

N0 parte da pesi casuali e osserva soltanto stati precedenti alla mossa. Il bersaglio è il risultato finale della partita visto da chi deve muovere, nell’ordine vittoria, patta, sconfitta (W, D, L). L’addestramento minimizza l’entropia incrociata in logaritmi naturali. Nessun campo delle successive mosse o della ricerca contribuisce all’ingresso.

Gli indici da 0 a 767 rappresentano le 64 case da a1 a h8 per i dodici tipi e colori nell’ordine `PNBRQKpnbrqk`. La codifica presenta il giocatore al tratto come Bianco. Quando deve muovere il Nero, si scambiano colori e diritti d’arrocco e si specchiano le traverse con `sq ^ 56`. Il tratto canonico usa quindi sempre 768 della coppia 768–769. Gli indici 770–773 indicano i diritti KQkq canonici. Solo in presenza di almeno una presa en passant legale si attiva l’indice 774–781 della colonna. La trasformazione rende invarianti le previsioni invertendo insieme colori, traverse e tratto.

Il record locale contiene 38 indici crescenti uint16 con eventuale riempimento 782, un byte per l’esito 0–2, uno zero e un uint16 per il numero di esempi di quella partita. Totale 80 byte little endian. Gli ingressi diventano un vettore binario di 782 componenti per posizione. Il riempimento finisce in una colonna aggiuntiva eliminata prima della moltiplicazione. Le etichette e il numero di esempi sono tensori separati.

La rete densa ha 32 unità nascoste ReLU e tre uscite affini con softmax, per 25.155 parametri appresi. Il termine di confronto lineare L ha tre uscite affini con softmax dagli stessi 782 ingressi, per 2.349 parametri. La base costante predice le frequenze WDL ponderate del solo addestramento umano.

## Piano fissato prima del calcolo

La configurazione JSON è disponibile con `python ricerca/auto13/rete.py --piano`. Il ciclo utilizza PyTorch su CUDA in float32 con algoritmi deterministici, TF32 disabilitato e `CUBLAS_WORKSPACE_CONFIG=:4096:8`. I modelli partono dall’inizializzazione standard di `torch.nn.Linear` su CPU. Gli aggiornamenti usano AdamW con β₁ = 0,9, β₂ = 0,999, ε = 10⁻⁸, decadimento disaccoppiato 0,01 anche sui bias. Nessuna regola dipende dalle prove di forza o dalla perdita di test.

| Oggetto | Inizio | Passaggi o passi | Lotto | Tasso di apprendimento |
| --- | --- | ---: | ---: | ---: |
| N0 | Seme 23011 | 6 epoche | 4.096 | 0,003 |
| L | Seme 23012 | 6 epoche | 4.096 | 0,003 |
| N | N0 congelato | 128 aggiornamenti | 4.096 | 0,00035 |
| H | N0 congelato | 128 aggiornamenti | 4.096 | 0,00035 |

Ogni fonte con M righe e G partite assegna a un esempio di una partita con k righe il peso M/(Gk). Il peso complessivo di ciascuna partita è quindi lo stesso entro la fonte. La perdita del lotto somma le perdite ponderate e divide per 4.096 anche nell’ultimo lotto parziale.

### N0 e L

Le sei epoche usano permutazioni indipendenti di tutte le righe umane di addestramento, identiche fra N0 e L. Il generatore è NumPy PCG64 con seme 23031 più il numero d’epoca da 1. La presenza di ogni riga è verificata con un vettore booleano. Per ogni epoca completa si pubblicano numero di lotti, righe totali e distinte e SHA-256 della permutazione, espressa come indici a partire da zero in uint32 little endian. Si conservano anche la perdita sull’intera validazione e l’impronta dell’esportazione. Per ciascun modello si seleziona la prima epoca con perdita minima sulla validazione.

### N e H

Entrambe le copie partono dagli stessi byte di N0, con un ottimizzatore nuovo ciascuna. Si fissa il risultato all’ultimo dei 128 passi. La validazione a fine aggiornamento è descrittiva. I 524.288 esempi umani di H provengono da permutazioni successive della raccolta di addestramento, estratte con un generatore PCG64 inizializzato una volta con seme 23051. N riceve gli stessi primi 3.584 esempi umani di ogni lotto e sostituisce gli ultimi 512 con esempi delle partite autonome di N0. Si usano permutazioni successive dei dati autonomi con seme 23052.

N consuma così 458.752 esempi umani e 65.536 propri, il 12,5% delle righe. Le quantità includono i riusi. Il peso di ciascun esempio è quello della sua fonte, calcolato prima delle ripetizioni. Il rapporto salva per ogni flusso le estrazioni, le righe distinte, gli istogrammi degli usi incluso lo zero se presente, e l’impronta della successione degli indici. Per i soli esempi autonomi include anche il numero di usi di ogni singola riga nell’ordine di `self.bin`.

## Esportazione e misura sui dati separati

Il modello non lineare contiene `ANDWDL01`, le dimensioni 782, 32, 3 come uint32, quindi i coefficienti float32 nell’ordine W₁[782,32], b₁[32], W₂[32,3], b₂[3]. Il lineare contiene `ANDLIN01`, le dimensioni 782, 0, 3 e un’unica coppia di matrice e bias. Tutte le matrici sono per righe e i numeri little endian. Un uint64 FNV-1a copre i byte precedenti. L’archivio usa anche SHA-256. Si verifica il ciclo di lettura e riscrittura e si rifiutano lunghezze errate, coefficienti non finiti o impronte diverse.

La prova di parità confronta in modo indipendente il modello PyTorch riletto dai byte con l’opzione `--predict` del motore. Le tolleranze sono 10⁻⁵ assoluto su ciascuna probabilità e un punto sul punteggio intero, per tenere conto dell’arrotondamento della somma. Il punteggio è `round(1000 × (P(W) − P(L)))`, con i casi a metà arrotondati lontano dallo zero.

Il test si esegue soltanto dopo aver congelato N e H. Le previsioni sono calcolate su CPU dai pesi esportati. Il calcolo dei logaritmi e delle statistiche usa float64. Per tutti e cinque i predittori si riportano metriche ponderate per partita.

- `perdita` è la media del logaritmo negativo della probabilità assegnata all’esito effettivo, in nat.
- `brier` è la somma sulle tre classi degli errori quadratici rispetto all’esito binario di ciascuna classe, mediata sulle posizioni.
- `accuratezza` è la frequenza di corrispondenza tra la classe più probabile e l’esito. In caso di parità si privilegia la prima classe in ordine WDL.
- `ece` misura lo scarto assoluto medio tra probabilità della classe favorita e sua frequenza di successo, raggruppando le previsioni per confidenza in dieci fasce di ampiezza 0,1. L’estremo inferiore è incluso, quello superiore è escluso tranne 1. Ogni fascia pesa secondo la propria massa di esempi ponderati. `eceClasse` ripete il calcolo separatamente per W, D e L usando tutte le posizioni. Le tabelle riportano numerosità grezza, peso relativo, probabilità media e frequenza osservata. Una fascia vuota ha valori nulli e peso zero.

## Comandi e ripresa

La procedura principale gestisce il tempo cumulato, l’ordine delle fasi e il congelamento in Git. I comandi elementari seguenti, dalla cartella `ricerca`, usano un interprete con NumPy e PyTorch. DATI, AREA e OUT indicano rispettivamente i dati locali, i checkpoint locali e una cartella di esportazione. Per riprodurre isolatamente il ciclo completo usare AREA e OUT vuote. In presenza di una precedente esecuzione usare lo stesso piano, le stesse sorgenti e le stesse directory.

```powershell
python -B auto13/rete_test.py
python -B auto13/rete.py iniziale DATI AREA OUT
python -B auto13/rete.py parita --fen posizioni.fen --exe build/wdl.exe OUT/modelli/N0.wdl
python -B auto13/rete.py aggiorna DATI AREA OUT
python -B auto13/rete.py test DATI AREA OUT
python -B auto13/rete.py verifica DATI AREA OUT --offline
```

La prima fase legge soltanto `train.bin` e `val.bin` e scrive `iniziale.json`, `modelli/N0.wdl`, `modelli/L.bin`. La fase di aggiornamento richiede anche `self.bin`, generato dalle partite di N0. Scrive `aggiorna.json`, `modelli/N.wdl` e `modelli/H.wdl`. Ripetere la parità anche per N e H. Per una nuova esecuzione sperimentale si può cambiare DATI e passare a `iniziale` anche `--base percorso/modello.wdl` con un modello compatibile. La campagna ufficiale parte da pesi casuali.

La fase `test` legge `test.bin` e i prodotti delle due fasi precedenti e genera `previsione.json`. La fase `verifica` non scrive file. Controlla i dati locali con le impronte delle quattro raccolte, ricostruisce le permutazioni, la copertura e i riusi, rilegge i modelli, ricalcola il test e confronta i byte con il file pubblicato. Si può usare come OUT la directory della prova pubblicata. Per controllare anche la riproducibilità degli aggiornamenti si ripetono `iniziale`, `aggiorna`, `test` a parità di dispositivo e ambiente con gli stessi dati e due nuove cartelle, confrontando i file byte per byte.

Le fasi di calcolo accettano `--stop FILE` e `--ms DURATA` in millisecondi, conteggiata dal processo corrente. L’uscita 75 indica una sospensione. Il programma conserva modello, stato dell’ottimizzatore, miglior checkpoint di validazione, epoche completate e cursore della permutazione. Sincronizza su disco ogni 256 lotti, a fine epoca e alla sospensione, controllata ogni 32 lotti. `AREA/copertura.json` distingue epoche complete e prefisso dell’epoca in corso. L’impronta lega checkpoint, dati, parametri, ambiente e modello di partenza. I temporanei e i tensori locali restano fuori dall’archivio pubblico.
