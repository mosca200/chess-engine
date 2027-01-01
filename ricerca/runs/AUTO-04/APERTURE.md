# AUTO-04 · Calendari e riserve

[Generatore](../../auto04/aperture.mjs) · [Test](../../auto04/aperture.test.mjs) · [Calendari e fonti](aperture.json) · [Chiavi storiche](storico.json.gz)

## Disegno fissato prima delle misure

| Fase | Famiglie | Radici per famiglia | Riserve per famiglia | Partite per radice | Partite |
|---|---:|---:|---:|---:|---:|
| `studio1` | 8 | 6 | 2 | 1 | 48 |
| `verifica1` | 2 | 6 | 2 | 8 | 96 |
| `studio2` | 8 | 6 | 2 | 1 | 48 |
| `verifica2` | 2 | 6 | 2 | 8 | 96 |
| `finale` | 12 | 4 | 4 | 10 | 480 |

Il calendario iniziale contiene 768 partite su 168 radici. Le 88 riserve hanno superato gli stessi controlli delle titolari. Lo studio mantiene le otto famiglie di apprendimento di AUTO-03. Inglese e Francese restano riservate alla validazione. Lo studio usa una sola partita per radice, con lo stesso genitore da entrambi i lati. Il libro determina chi muove per primo fuori libro.

Le quattro proposte di ciascuna generazione giocano ognuna le stesse dodici aperture contro il genitore, con entrambi i colori. In finale ogni apertura ospita nell'ordine G2–C, G1–C, G2–G1, G1–R1, G2–R2. Il primo nome ha il Bianco nella prima partita della coppia e il Nero nella seconda. Gli ID di partita, coppia e apertura sono locali alla fase. Le partite dello studio hanno `coppia` nulla.

## Controlli delle posizioni

1. Il [filtro storico](../../auto02/aperture-storico.mjs) e le [rianalisi precedenti](../../auto03/aperture.mjs) ricostruiscono le 399.368 orbite registrate prima del torneo AUTO-03. Comprendono le vecchie finali, le radici, i libri con riserve, le continuazioni e le posizioni delle rianalisi. Si confrontano le impronte dei manifesti e dei dati utilizzati.
2. Si aggiungono le posizioni di libro di AUTO-03 e tutte le 21.677 semimosse fuori libro delle sue 192 partite. L'unione ha 413.707 chiavi distinte. La [regola di equivalenza](../../replica/simmetrie.mjs) ignora i contatori della FEN, conserva turno, arrocco ed en passant legale e accorpa trasposizioni e simmetrie ammesse. Il file `storico.json.gz` conserva l'elenco ordinato. Il ricalcolo offline ricostruisce anche questo file dagli archivi d'origine.
3. Nessuna delle 256 radici è presente nello storico o nelle 1.198 chiavi di prefisso delle altre linee o del proprio libro. Il controllo è simultaneo su tutte le fasi e su tutte le riserve. Sono ammessi prefissi comuni fra più libri.
4. Appena prima di ciascuna fase, si controllano le radici contro le posizioni delle fasi già svolte, incluse le rianalisi. Un'eventuale collisione fa scattare la prima riserva libera della stessa famiglia nell'ordine congelato, saltando riserve già usate o a loro volta in collisione. La sostituzione vale per tutti i confronti e i colori di quell'apertura, senza cambiare ID. Il controllo registra le chiavi sostituite e le impronte degli insiemi confrontati. Esaurite le riserve utili si interrompe la procedura.

## Come si ottengono le linee

Si riusano il [catalogo locale](../P04-02/fonte) e l'ordine delle [estensioni di AUTO-03](../AUTO-03/APERTURE.md). Le righe di catalogo ammesse hanno da una a dodici semimosse. A parità di famiglia si ordinano per lunghezza decrescente conservando l'ordine del catalogo a pari lunghezza. Si aggiungono almeno due mosse legali fino ad almeno otto semimosse complessive. Si varia la coppia degli indici delle prime due aggiunte, da zero a quindici per ciascuna, in ordine crescente di somma e poi di primo indice. Per le aggiunte successive l'indice è zero. L'ordine delle mosse privilegia la risposta SAN più frequente all'ultima SAN per chi ha il tratto, poi la frequenza della SAN per quel lato, poi l'ordine ASCII. La fonte deve essere il prefisso più lungo trovato nel catalogo. Ogni radice deve consentire almeno due mosse e non essere terminale.

Si procede nell'ordine delle fasi della tabella, in ordine alfabetico di famiglia nello sviluppo. Per la finale si escludono le 71 famiglie storiche e le 12 di AUTO-03. Le 31 altre famiglie con fonti ammissibili si ordinano per numero decrescente di righe e poi per nome ASCII. Si prendono le prime dodici che forniscono otto radici ammissibili ciascuna. In sei famiglie le quattro titolari provengono da una sola riga del catalogo. Per questo il ricampionamento mantiene sempre insieme le linee della stessa famiglia. Le estensioni legali non garantiscono equilibrio scacchistico.

Le prime sei linee ammesse in ciascuna famiglia di sviluppo e le prime quattro in ciascuna famiglia finale sono titolari. Le altre sono riserve nell'ordine di estrazione. Il [generatore del progetto](../../qualita/base.mjs) con seme 53106 permuta prima le titolari di ciascuna famiglia e poi l'ordine alfabetico delle famiglie a ogni giro, una radice per famiglia.

## Verifiche dalla radice del ramo

```powershell
node --test --test-reporter=spec ricerca/auto04/aperture.test.mjs
node ricerca/auto04/aperture.mjs verifica
```

Il comando originario `node ricerca/auto04/aperture.mjs prepara` crea i due archivi in una copia che ne è priva, con scrittura esclusiva. Il comando `verifica` li ricostruisce in memoria e controlla le impronte senza avviare motori.
