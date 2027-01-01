# AUTO-02 · Come Andrea apprende il beneficio di una priorità

[Codice CUDA](../../auto02/modello.py) · [Esportazione, validazione e ricalcolo](../../auto02/modello.mjs) · [Inferenza C++](../../src/engine/selector.cpp) · [Test](../../auto02/modello.test.mjs)

## Dati ammessi

L'accesso a CUDA richiede che nelle otto famiglie di apprendimento l'oracolo a posteriori superi la migliore regola fissa di almeno una scelta netta ogni 100 decisioni. Il controllo si esegue con interi e il denominatore include le decisioni senza proposte. L'oracolo sceglie un beneficio +1 se disponibile, altrimenti può astenersi con 0. Le quattro regole fisse sono PVS e le tre priorità per indice, con ripiego su PVS quando l'indice manca. La convalida su due famiglie rimane separata da questo calcolo.

Ogni proposta disponibile è un esempio con bersaglio −1, 0 o +1, sempre dalla prospettiva del giocatore che decide. Restano inclusi anche i danni e gli zeri, comprese le azioni che non hanno cambiato mossa. Il peso di un esempio è l'inverso del numero di azioni disponibili per quella decisione. Una decisione senza proposte non richiede una stima e resta un'astensione nelle statistiche. Le etichette delle due famiglie di validazione sono sostituite da `null` prima del passaggio a Python. Ogni esempio fornisce alla rete soltanto il vettore del prefisso, senza identificativi, esiti o analisi successive.

I 24 ingressi interi in [−128, 128] sono quelli costruiti da `Priority::complete` alla prima occasione consentita. L'ordine è fissato dal codice C++.

| Indici da 1 | Segnali |
|---|---|
| 1–5 | Profondità, ampiezza della radice, quota del budget, costo relativo dell'ultimo livello, rapporto fra residuo e quattro volte quel costo |
| 6–8 | Quote di quiescenza e risposte della tabella, nuove ricerche rispetto alle sonde |
| 9–14 | Valore della favorita, modulo, variazione, instabilità dei valori, frequenza dei cambi di mossa e conferma della preferenza precedente |
| 15–18 | Quote di costo della favorita e della rivale, loro rapporto e distacco della rivale usando il limite già disponibile |
| 19–21 | Esattezza del valore della rivale, recenza e frequenza come favorita |
| 22–24 | Indice di priorità, con una sola coordinata a 128 e le altre a zero |

## Un solo modello

L'addestramento usa la RTX 3090 con algoritmi deterministici, doppia precisione e TF32 disabilitato. Il seme è 12021. Una rete con 12 unità ReLU e uscita lineare condivide i pesi tra le tre azioni. La previsione stima il beneficio medio firmato rispetto a PVS. Un valore elevato può cambiare l'ordine della ricerca. Il cambio di mossa richiede comunque la verifica nella ricerca.

- Si calcolano media e deviazione standard di popolazione di ogni ingresso sulle sole proposte di apprendimento. Il divisore minimo è 1. I coefficienti della standardizzazione confluiscono nei pesi e nelle intercette per l'inferenza.
- I pesi dei due strati partono da gaussiane centrate con deviazioni standard 0,18 e 0,01. Le intercette iniziano a 0,1 e 0. I parametri da ottimizzare sono limitati a [−1, 1].
- Si eseguono 160 passi Adam con tasso 0,01, un lotto completo per passo. La funzione obiettivo è la media pesata degli errori quadratici più 0,00005 volte la somma dei quadrati dei pesi di entrambi gli strati, escluse le intercette. Si salva lo stato di rete e ottimizzatore ogni 40 passi e si usa esclusivamente l'ultimo passo. Nessuna ricerca fra diverse inizializzazioni.
- Già durante l'addestramento si arrotondano i coefficienti effettivi al più vicino, a parità verso il pari, con derivata identità per il solo calcolo dei gradienti. Il fattore è 8.192 per pesi e intercette nascoste, 67.108.864 per l'intercetta finale.

## Scelta sulla validazione

Per ciascuna decisione prevale la priorità disponibile con punteggio intero massimo **strettamente maggiore** della soglia. Se più azioni hanno quel punteggio si sceglie l'indice minore. L'assenza di una priorità idonea conserva PVS. Si confrontano le soglie 0, 1/256, 1/128, 1/64, 1/32, 1/16 e 1/8 moltiplicate per 67.108.864, più 2⁴³ per l'astensione totale.

Si massimizza il saldo sull'intera validazione. A parità prevalgono meno applicazioni e poi la soglia maggiore. Indipendentemente si sceglie la migliore delle quattro regole fisse sulla stessa validazione. A parità prevale l'indice minore, con PVS all'indice zero. La soglia e il controllo restano fissi per tutta la verifica finale.

## Parità e ripresa

Se si supera il criterio iniziale, `modello.txt` contiene l'intestazione `ANDREA02 24 12 soglia`, una riga per unità con intercetta, 24 pesi e coefficiente di uscita, poi l'intercetta finale. Il punteggio è la somma dell'intercetta finale e dei 12 prodotti del coefficiente di uscita per la parte positiva della somma affine. Il massimo modulo teorico rimane sotto 2⁴³, quindi i prodotti e le somme sono esatti sia in interi con segno a 64 bit sia in doppia precisione.

`training.json` registra ambiente CUDA, tempi sincronizzati di ottimizzazione, picco allocato, impronte, griglia e regole fisse. La parità dei punteggi ha tolleranza zero. L'impronta SHA-256 copre interi a 64 bit con segno in ordine little-endian, uno per azione in ordine di campionamento e proposta, su apprendimento e validazione. Il ricalcolo JavaScript controlla l'esportazione indipendentemente da CUDA. Dopo la compilazione di `ricerca/build/motore.exe`, per una verifica sintetica separata anche dell'inferenza C++ si può impostare `ANDREA_AUTO02_PROVA_CUDA` al percorso del Python dell'ambiente CUDA e lanciare `node --test ricerca/auto02/modello.test.mjs`. La prova usa esempi artificiali in una directory temporanea e non avvia la campagna.
