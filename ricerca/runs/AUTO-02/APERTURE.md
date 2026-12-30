# AUTO-02 · Aperture per la verifica

Il [generatore](../../auto02/aperture.mjs) si usa solo dopo aver superato il controllo sul margine di apprendimento e congelato il modello. Produce in memoria il calendario delle 192 partite C contro C e il registro delle esclusioni. Se l'esperimento si arresta prima, la prova resta disponibile. Le partite servono a ottenere storie nuove. Il loro risultato non entra nel confronto fra le azioni.

## Separazione storica

- Il [controllo dello storico](../../auto02/aperture-storico.mjs) ricostruisce le esclusioni fino a P04-05, il pilota P03-01 e la selezione P03-01-SEL, comprese le riserve e le linee inutilizzate. Rifiuta qualunque differenza rispetto alle 55 famiglie e all'impronta delle 335.301 orbite del [registro AUTO-01](../AUTO-01/separazione.json).
- Aggiunge libro, riserve, partite di sviluppo e finali di AUTO-01, per un totale di 71 famiglie escluse. Rigioca le 64.649 semimosse fuori libro delle 512 partite sino alle posizioni terminali. Verifica anche le 2.562 orbite di [rianalisi](../AUTO-01/controllo-finale.json), comprese le risposte e le terze mosse osservate dopo l'aggiornamento. L'argomento `extra` consente di aggiungere FEN dello sviluppo corrente. Le impronte degli insiemi sono SHA-256 del JSON compatto dell'array ordinato delle chiavi.
- Una radice deve essere estranea allo storico, distinta da tutte le altre e assente da ogni prefisso proprio, inclusa la posizione iniziale. I prefissi possono essere comuni a più linee. Il controllo vale in entrambi i sensi, anche quando una linea aggiunta dopo attraverserebbe una radice già ammessa. Si confrontano le [orbite](../../replica/simmetrie.mjs), con turno, diritti di arrocco ed en passant legale, ignorando i contatori. Si escludono così anche trasposizioni e simmetrie ammesse.

## Costruzione e bilanciamento

1. Si usa il [catalogo locale](../P04-02/fonte) con la [normalizzazione del pilota](../../selezione/famiglie.mjs). Le fonti ammesse contano da una a dodici semimosse. Fra le famiglie rimaste si procede per numero decrescente di righe ammesse, poi per nome in ordine ASCII. In ogni famiglia si visitano prima le linee più lunghe, a parità in ordine di catalogo.
2. Ogni linea raggiunge almeno otto semimosse e riceve almeno due aggiunte. Si ordinano le mosse legali come in AUTO-01, per frequenza decrescente della risposta SAN alla SAN precedente nel catalogo per il colore al tratto, poi per frequenza della SAN per quel colore e infine per ASCII. Le prime due aggiunte variano su coppie di indici da 0 a 15, per somma crescente, poi per primo indice crescente. Per ogni coppia si provano tutte le fonti della famiglia fino a completare la quota. Per le aggiunte successive si usa l'indice zero. La fonte deve essere il prefisso di catalogo più lungo della linea completa. La posizione finale deve essere non terminale con almeno due mosse legali.
3. Si prendono le prime 16 famiglie con 12 linee ammissibili ciascuna. Le famiglie che non coprono la quota lasciano libere le proprie posizioni. Se le esclusioni impediscono di completare il calendario si riparte da zero con una famiglia in meno fino a un minimo di otto, senza mai allentare i filtri. Con `n` famiglie si dividono le 192 partite in parti intere uguali e si distribuisce il resto alle prime famiglie ammesse, una partita in più ciascuna. Sotto otto famiglie il generatore si ferma.
4. Si usa il [mescolamento del banco](../../qualita/base.mjs) con seme 53104. Si mescolano le linee di ogni famiglia all'ammissione. A ogni giro si rimescola la lista dei nomi ordinati per ASCII e si prende una linea per famiglia finché ce ne sono. Gli ID da 1 a 192 seguono quest'ordine. Nessuna sostituzione in base al gioco.

Ogni riga conserva la FEN, la sequenza UCI integrale, le aggiunte e gli indici scelti. La fonte identifica file TSV e riga numerata da uno, intestazione compresa. `separazione.usate` registra righe disponibili, numero di linee, fonti originarie distinte e loro elenco per famiglia. Più linee possono derivare da una sola fonte. L'estensione legale non garantisce equilibrio teorico e le linee della stessa famiglia possono dipendere fra loro.

I [test](../../auto02/aperture.test.mjs) usano soltanto cataloghi, partite e rianalisi sintetici.

```powershell
node --test ricerca/auto02/aperture.test.mjs
```
