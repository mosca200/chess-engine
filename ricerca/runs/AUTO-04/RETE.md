# AUTO-04 · Adattamento della valutazione

[Interfaccia e controllo](../../auto04/rete.mjs) · [Ottimizzazione CUDA](../../auto04/rete.py) · [Formato e calcolo GPU](../../auto01/rete.py) · [Inferenza C++](../../src/engine/network.cpp) · [Prove sintetiche](../../auto04/rete.test.mjs)

## Risorse comuni alle proposte

Ogni proposta consegna all'ottimizzatore un elenco ordinato di posizioni FEN, obiettivi compresi fra 0 e 1 dal punto di vista del Bianco e pesi non negativi. Il programma aggiunge la valutazione statica di C e registra l'impronta di questo ingresso insieme al seme e all'identità del genitore. Il programma CUDA legge solo gli esempi preparati, l'eventuale rete del genitore, il proprio stato di ripresa e il segnale di sospensione.

- Si conserva la valutazione di C e si impara una correzione intera compresa fra −96 e +96 centesimi di pedone. Il formato `ANDNET01` usa 782 indicatori per pezzi, turno, diritti di arrocco ed en passant, 8 unità nascoste e 6.273 coefficienti inclusi i termini costanti. L'inferenza nel motore avviene sulla CPU con accumulatore incrementale.
- Per la prima generazione si estraggono i coefficienti di ingresso con la normale di deviazione 0,035, intercette 0,35. Si accoppiano le colonne adiacenti copiando la prima di ciascuna coppia sulla seconda. Le uscite opposte +0,25 e −0,25 per coppia, con intercetta zero, danno inizialmente una correzione nulla in ogni posizione. Il seme è appaiato fra varianti autonome e casuali. Si riusa il codice di AUTO-01 senza caricarne pesi.
- Per la seconda generazione le quattro varianti ripartono ciascuna dallo stesso file esportato del vincitore autonomo di prima generazione. Si verifica che riesportare i pesi appena caricati dia esattamente lo stesso file. Adam riparte da zero. Con la stessa inizializzazione già fissata e il lotto completo non c'è ulteriore casualità nell'ottimizzazione.
- Ogni variante riceve 320 passi Adam a tasso 0,0015 sull'intero lotto, senza estrazioni o arresti per merito. Gli algoritmi PyTorch sono deterministici, con TF32 disabilitato sulla RTX 3090. Si usano gli stessi arrotondamenti del motore già in addestramento, con derivata identità per l'arrotondamento. La rete finale è sempre quella del passo 320.

## Obiettivo

Siano `c` la valutazione di C, `d` la correzione corrente e `d0` quella del genitore al passo zero. Per ogni esempio si usa l'entropia incrociata binaria fra l'obiettivo fornito e la probabilità `sigmoid((c + d) / 180)`. Si aggiunge `0,02 × ((d − d0) / 96)²` per limitare la deriva rispetto alla valutazione ereditata. La perdita del lotto è la media pesata dei termini, normalizzata per la somma dei pesi. La scelta delle esperienze, gli obiettivi e l'importanza delle righe sono definiti prima di questo calcolo.

## Ripresa e verifiche

A intervalli di 40 passi si salva localmente in modo atomico lo stato della rete e di Adam, inclusi il passo raggiunto, la durata cumulata dell'ottimizzazione e l'impronta dei pesi. Il segnale di pausa interrompe la procedura al primo salvataggio disponibile. La ripresa verifica identità dell'ingresso, genitore, ambiente, seme e parametri, poi continua dal passo successivo. Un addestramento già concluso viene riletto e verificato. Il tempo `ns` del singolo modello è quello di ottimizzazione sincronizzato con CUDA. Il cronometro di campagna include anche inizializzazione, salvataggi, esportazione e controlli.

Ogni variante archivia `rete.bin` e `training.json`. La parità è esatta su **tutti** gli esempi, inclusi quelli di peso ridotto o nullo. Si confrontano le correzioni intere di PyTorch e JavaScript come sequenza di interi a 16 bit, byte meno significativo per primo. La funzione `--features` delle due Release deve restituire esattamente C e C più la correzione per ciascuna riga. Si richiede un cambiamento osservabile sia rispetto a C sia rispetto al genitore. Nel registro `parita.cambi` conta i punteggi diversi da C e `parita.rispettoGenitore` quelli diversi dal genitore.

Il ricalcolo offline verifica nuovamente gli ingressi, la genealogia, le impronte dei pesi e delle uscite intere e ricostruisce le valutazioni a partire dai pesi esportati. Tempi, esecuzione CUDA e confronto con i binari sono misure registrate durante la campagna.

Per provare anche arresto e ripresa su dati sintetici, con i due eseguibili in `ricerca/build` e il Python isolato di AUTO-01, dalla radice eseguire

```powershell
$env:ANDREA_AUTO04_PROVA_CUDA = Join-Path $env:TEMP 'Andrea-AUTO-01-v1\cuda\Scripts\python.exe'
node --test --test-reporter=spec ricerca/auto04/rete.test.mjs
```
