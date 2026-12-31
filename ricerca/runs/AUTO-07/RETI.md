# AUTO-07 · Due reti dalla stessa inizializzazione

[Addestramento](../../auto07/rete.py) · [Esportazione, controlli e ricalcolo](../../auto07/reti.mjs) · [Prove sintetiche](../../auto07/reti.test.mjs) · [Formato e implementazione CUDA](../../auto01/rete.py) · [Precedente AUTO-05](../../auto05/rete.py)

## Parte comune

Si usano nell'ordine i semi **17011**, **17012** e **17013**. Il primo definisce la prova primaria. Ogni rete riparte da C. A parità di seme si ripristina lo stesso generatore PyTorch e si verificano le impronte dei parametri iniziali sia in float32 sia nella rappresentazione intera. Ogni coppia di colonne adiacenti ha gli stessi pesi e coefficienti d'uscita opposti, con bias di uscita nullo. La correzione iniziale vale quindi zero su qualunque posizione. Il controllo si ripete sulle posizioni di studio e sul file esportato.

Un'unica rete per variante stima la correzione in centesimi di pedone da ciascun figlio preso singolarmente. Le 782 coordinate codificano pezzi e case, tratto, diritti di arrocco ed eventuale colonna en passant. Le otto unità nascoste, l'arrotondamento durante l'addestramento, la limitazione della correzione a ±96 cp e il formato intero `ANDNET01` sono quelli di AUTO-05. La rete non riceve ID, famiglia, ordine di proposta, mossa giocata, risultato, valutazione profonda o dati dell'altro figlio. I due figli si incontrano solo nel calcolo della perdita.

L'addestramento usa l'intero campione ordinato a ogni aggiornamento, con uguale peso per coppia. Si riprendono da AUTO-05 Adam a tasso 0,001, il vincolo sui pesi dopo ogni aggiornamento e 120 passi. L'esecuzione CUDA sulla RTX 3090 richiede algoritmi deterministici, TF32 disabilitato e un thread CPU. Il segnale di sospensione viene controllato tra i blocchi di 40 passi. Alla ripresa si verificano gli ingressi, l'ambiente e l'ultima impronta prima di ripristinare sia la rete sia lo stato di Adam.

## L'unica differenza

Per il figlio i, Cᵢ e la correzione δᵢ sono dal punto di vista del Bianco. Il segno s vale +1 se alla radice muove il Bianco e −1 se muove il Nero. Il giudizio profondo gᵢ è già dalla parte di chi muove alla radice. Si controlla che entrambi i figli abbiano il tratto opposto a quello della radice.

```text
p(x) = 1 / (1 + exp(−x / 180))
eᵢ = p(s × (Cᵢ + δᵢ)) − p(gᵢ)
P = ((e₁ − e₂) / 2)²
V = (e₁² + e₂²) / 2
comune = ((e₁ + e₂) / 2)²
deriva = ((δ₁ / 96)² + (δ₂ / 96)²) / 2
```

Si minimizza la media di P oppure V, sempre più 0,03 volte la media della deriva. Prima e dopo l'addestramento si calcolano entrambi i termini sulle stesse previsioni, si verifica per ogni coppia che V = P + comune e si scambiano i figli. Lo scambio deve invertire esattamente le due correzioni lasciando inalterate le perdite. La tolleranza assoluta sull'identità è inferiore a 3 × 10⁻⁷ in float32 e a 10⁻¹⁴ nel ricalcolo JavaScript. Le medie delle perdite devono concordare entro 10⁻⁶ fra le due implementazioni. Queste tolleranze riguardano il calcolo delle probabilità. Per le correzioni intere si richiede **parità esatta**.

## Cosa si conserva

In ogni cartella del seme, `iniziale.bin` è la base condivisa. Le sottocartelle `P` e `V` contengono ciascuna la rete finale `rete.bin` e il registro `training.json`. Le perdite dei passi 40, 80 e 120 includono la penalità e sono quelle da cui è stato calcolato l'aggiornamento. L'impronta di ciascun passo è della rete dopo l'aggiornamento. Le sezioni `prima` e `dopo` distinguono gli obiettivi e la deriva senza moltiplicatore sulla rete iniziale e su quella finale. Il campo `ns` misura gli intervalli di addestramento con sincronizzazione CUDA. Il tempo complessivo della campagna include anche inizializzazione, verifiche e salvataggi.

Dopo il congelamento in Git delle due reti, `parita.json` confronta il calcolo intero JavaScript e il comando C++20 `--features` della Release per C, P e V. Si usano nell'ordine entrambi i figli di ogni coppia di studio, entrambi quelli della diagnosi retrospettiva e le radici della verifica delle mosse. Il registro conserva le impronte delle FEN e dei punteggi. Per i figli di studio si confronta anche l'impronta delle correzioni CUDA con quella ricalcolata dalle reti esportate. La verifica offline ripete i calcoli dalle reti e li confronta con le impronte e i registri, senza richiedere Python, GPU o eseguibili.
