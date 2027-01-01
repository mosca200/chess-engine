# AUTO-03 · Come A decide di spendere i nodi

[Addestramento CUDA](../../auto03/modello.py) · [Esportazione, controllo e validazione](../../auto03/modello.mjs) · [Inferenza C++](../../src/engine/allocation.cpp) · [Prove sintetiche](../../auto03/modello.test.mjs)

## Punto decisionale e segnali

L'unità di conto è la quota ordinaria T di 262.144 nodi. La politica interviene al primo livello completo con almeno 65.536 nodi cumulati e ancora spazio entro T. Se il punto manca si mantiene il normale limite di C. Questi turni rientrano nella simulazione dei saldi anche se manca un ingresso da fornire alla rete.

Le 20 componenti sono interi tra −128 e 128. Derivano dai soli livelli completi ormai osservati, dalla prospettiva del giocatore di turno. Il [ricalcolo JavaScript](../../auto03/ricerca.mjs) verifica anche gli ingressi prodotti dal motore. Con d profondità corrente, N visite cumulate e U e V costi dell'ultimo e del penultimo livello, si usano le componenti seguenti. I rapporti sono moltiplicati per 128, il denominatore minimo è 1, si tronca verso zero e si satura il risultato.

| Componenti | Informazione al punto decisionale |
|---|---|
| 1–5 | 12d, N/T, U/T, U/N, (N−U)/T |
| 6–9 | U/(8V), (T−N)/(4U), (T−N)V/U², (2T−N)V/U² |
| 10–14 | Valore PVS e suo modulo divisi per 4, differenza rispetto al livello precedente e suo modulo, differenza rispetto a due livelli prima |
| 15–16 | Escursione dei valori osservati e somma delle variazioni assolute divisa per d |
| 17–20 | Quota dei livelli in cui si preferisce la mossa corrente, numero di cambi diviso per d, lunghezza della serie corrente per 24, coincidenza con la mossa precedente per 128 |

Se mancano livelli precedenti, per le differenze di valore si ripete il valore più antico disponibile. V è zero al primo livello. Il credito prima della quota corrente entra nel confronto fra azioni. La rete non riceve numero di partita, risultati futuri, tempi, mosse avversarie o rianalisi.

## Sei previsioni con pesi condivisi

Il riferimento della decisione è l'arresto immediato. Si apprende una coppia di previsioni per ogni obiettivo. La prima riguarda il proseguimento fino a T, la seconda l'estensione fino a 2T. Si includono tutte le righe di apprendimento con punto decisionale, anche quando il proseguimento ha prodotto una regressione, un giudizio incerto o la stessa mossa. Ciascuna riga ha uguale peso.

| Uscite | Bersagli di addestramento | Peso per colonna |
|---|---|---:|
| 1–2 | Beneficio rispetto alla mossa di arresto secondo il giudice, −1, 0 oppure +1 | 1 |
| 3–4 | Indicatore di almeno un ulteriore livello completo, 0 oppure 1 | 0,125 |
| 5–6 | Costo aggiuntivo in quote, (visite effettive − N)/T, compresi i nodi del livello interrotto | 0,125 |

Una rete con 16 unità ReLU e sei uscite lineari minimizza la somma degli errori quadratici medi pesati per colonna più 0,00005 volte la somma dei quadrati dei pesi di entrambi gli strati, escluse le intercette. L'errore quadratico su indicatori binari serve a stimare la probabilità di completamento. Le previsioni vengono riportate entro i limiti fisici prima della decisione.

- Solo le righe di apprendimento contribuiscono a media e deviazione standard di popolazione di ciascun ingresso, con divisore minimo 1. La standardizzazione viene incorporata nei pesi e nelle intercette. Il file locale passato a CUDA contiene anche gli ingressi di validazione per la parità numerica, privi dei rispettivi bersagli.
- Seme 13021. Pesi iniziali da gaussiane centrate di deviazione 0,18 nel primo strato e 0,01 nel secondo. Intercette iniziali 0,1 e 0. I parametri da ottimizzare sono limitati all'intervallo [−1, 1].
- RTX 3090, doppia precisione, algoritmi deterministici, TF32 disabilitato. Adam con un lotto completo per ciascuno dei 240 passi, tasso 0,01. Una sola inizializzazione. Ogni 40 passi si salva lo stato di rete e ottimizzatore e si registra l'impronta. Si esporta soltanto l'ultimo passo. Il limite di 120 secondi è sorvegliato a ogni passo con sincronizzazione, con una riserva di un secondo e limite esterno sul processo Python. Le misure di ottimizzazione escludono caricamento, salvataggi ed esportazione.
- L'arrotondamento al più vicino, a parità verso il pari, si applica già durante l'addestramento con derivata identità per il calcolo dei gradienti. Il fattore Q vale 8.192 per i pesi e le intercette nascoste. S = Q² = 67.108.864 per le intercette finali.

## Il valore di una quota risparmiata

L'azione 0 ferma la ricerca al punto corrente. Vale zero nel confronto economico. L'azione 1 conserva il limite di C, l'azione 2 lo raddoppia. La 2 è disponibile solo se il credito residuo dai turni propri precedenti è almeno T.

Per ciascuna azione ulteriore si ottengono un beneficio atteso B limitato a [−1, 1], una probabilità P di completare un altro livello limitata a [0, 1] e un costo supplementare K limitato a [0, 2] quote. Il valore comparabile è **1024 B + 8 P − p K**. Vince l'azione disponibile di valore massimo, a parità quella di indice minore. L'inferenza intera moltiplica tutti i termini per S. La preferenza per un altro livello completo pesa al massimo 1/128 di un punto di beneficio. Si applica alla previsione al momento della scelta. Il punteggio di validazione rimane quello del giudice.

Il prezzo iniziale di una quota varia nella griglia 1, 2, 4, 8, 16, 32, 64. Conservare una quota equivale a rinviare una spesa di p/1024 punti di beneficio. Per ogni quota intera già in cassa, fino a tre, il prezzo si dimezza con minimo 1. Si prende il credito prima dell'accredito corrente. L'effetto è favorire il risparmio con saldo basso e consentire più spesa se il credito tende ad accumularsi. Il prezzo è una convenzione da selezionare sullo sviluppo, non una stima del valore in partita di una quantità di nodi.

## Validazione e congelamento

Per ciascun prezzo si riordinano le sole decisioni di validazione per partita e semimossa. La simulazione mantiene un saldo distinto per partita e colore, inizialmente zero. A ogni turno campionato applica la politica al prefisso e al saldo precedente. Solo dopo legge l'esito e il costo effettivo dell'azione selezionata. Aggiunge T e sottrae tutte le visite effettive, controlla il divieto di anticipo e l'identità di bilancio su ogni prefisso. I turni non campionati non procurano alcun credito. Il residuo alla fine della partita non assegna premi. È una simulazione sulle storie osservate, senza generare risposte alle scelte ipotetiche.

Si massimizza il saldo dei benefici rispetto all'arresto, con denominatore identico per tutti i prezzi. A parità prevalgono nell'ordine più turni con almeno un altro livello completo, meno visite effettive, prezzo iniziale minore. I pesi restano identici nella griglia. Un solo prezzo e una sola rete passano al torneo.

- `training.json` registra ambiente e tempi CUDA, picco allocato, impronte, sette simulazioni e selezione.
- `simulazione.json.gz` riporta prima e dopo di ciascun turno di validazione per la politica selezionata, con azione, beneficio e costo.
- `modello.txt` ha intestazione `ANDREA03 20 16 6 prezzo`. Seguono 16 righe di intercetta nascosta, 20 pesi d'ingresso e sei pesi d'uscita. L'ultima riga contiene le sei intercette finali. Le somme grezze sono inferiori a 2⁴³ in modulo. Si confrontano esattamente sul processore e sulla GPU, senza tolleranza.
- L'impronta di parità usa i sei punteggi interi grezzi, con segno a 64 bit in ordine little-endian e nell'ordine delle righe con punto decisionale. Il comando di ricalcolo verifica indipendentemente pesi, punteggi, scelta del prezzo, simulazione e saldi.

Per il [test sintetico](../../auto03/modello.test.mjs) usare `node --test ricerca/auto03/modello.test.mjs`. La parte CUDA si abilita impostando `ANDREA_AUTO03_PROVA_CUDA` al Python dell'ambiente isolato. Impostando anche `ANDREA_AUTO03_PROVA_CPP` al percorso di `motore.exe` si confrontano punteggi e azioni dell'implementazione C++ su crediti prefissati, compresi i due lati della soglia T. I campioni di prova sono artificiali e vengono rimossi al termine.
