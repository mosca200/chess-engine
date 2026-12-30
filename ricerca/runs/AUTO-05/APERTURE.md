# AUTO-05 · Aperture dei sei cicli e della prova separata

[Calendari e fonti](aperture.json) · [Esclusioni](storico.json.gz) · [Generatore](../../auto05/aperture.mjs) · [Test](../../auto05/aperture.test.mjs)

Le radici comuni sono 408 nello sviluppo e 50 nella prova separata. Il calendario iniziale fissa anche 242 riserve. Per ogni riga sono disponibili famiglia, codice ECO, riga di fonte, indici delle estensioni, mosse UCI dalla posizione iniziale, FEN e chiave di equivalenza. Il numero di apertura riparte da uno in ogni fase.

| Fase | Ripetizioni | Famiglie | Titolari per famiglia e fase | Riserve per famiglia e fase | Partite per percorso e fase |
|---|---:|---:|---:|---:|---:|
| Studio | 6 | 8 | 5 | 2 | 40 |
| Controllo | 6 | 4 | 3 | 2 | 12 |
| Sfida | 6 | 4 | 4 | 2 | 32 |
| Finale | 0 o 1 | 10 | 5 | 5 | 100 per confronto distinto |

La stessa radice vale per D e R e, nelle sfide e nella finale, per entrambi i colori. Si contano 1.008 partite di sviluppo per i due percorsi insieme prima dei riusi. Nella finale, quando prevista, si aggiungono al massimo 400 partite.

## Origine e ordine

Lo studio conserva le otto famiglie di AUTO-04. Delle altre famiglie già note si prendono le quattro con più righe ammissibili nel [catalogo locale](../P04-02/fonte) per il controllo e le quattro successive per la sfida. A parità decide il nome ASCII. I controlli comprendono Inglese, Francese, Partita Italiana e Gambetto di Re. Le sfide usano Difesa Alekhine, Partita di Pedone di Donna, Difesa Slava e Partita Viennese. Nessun risultato o valore delle vecchie finali entra nella scelta o nell'apprendimento.

Per la prova separata si escludono tutte le 95 famiglie già usate, comprese le 12 della finale AUTO-04. Restano 19 famiglie con righe ammissibili, ciascuna con **una sola fonte**. Si prendono nello stesso ordine le prime dieci capaci di fornire cinque radici e cinque riserve. La dipendenza fra le estensioni di una stessa fonte limita la generalizzazione. Nel ricampionamento si tiene insieme l'intera famiglia.

Le [estensioni legali di AUTO-04](../AUTO-04/APERTURE.md) partono da linee del catalogo lunghe da una a dodici semimosse. Per famiglia si esaminano prima le linee più lunghe, a parità nell'ordine del catalogo. Si aggiungono almeno due mosse fino ad almeno otto semimosse complessive. Si ordinano le mosse legali per frequenza decrescente della risposta SAN alla SAN precedente per il lato di turno, poi per frequenza della SAN per quel lato, infine per ASCII. Le prime due aggiunte variano su coppie di indici da 0 a 15 ordinate per somma e poi per primo indice. Le altre usano l'indice zero. La fonte deve essere il prefisso più lungo trovato nel catalogo. Si escludono terminali e radici con una sola mossa. La legalità non garantisce equilibrio né durata minima delle partite.

Si procede per tipo di fase, studio, controllo, sfida e infine prova separata. Nello sviluppo si elaborano le famiglie in ordine alfabetico entro tipo. Per ogni famiglia si prendono le prime titolari ammissibili per tutti i cicli e poi le riserve. Si permutano le titolari con il [generatore del progetto](../../qualita/base.mjs) e seme iniziale 54106, dividendole quindi in blocchi consecutivi per ciclo. Le riserve restano nell'ordine di estrazione, anch'esse in blocchi per ciclo. Per ogni giro di ogni fase si permuta l'elenco alfabetico delle famiglie e si inserisce una radice per famiglia. Si completano i sei cicli prima delle permutazioni della finale.

## Esclusioni e sostituzioni

Il [manifesto AUTO-04](../AUTO-04/SHA256SUMS) fissa l'impronta di ogni archivio letto. Si parte dalle 413.707 orbite storiche di AUTO-04. Si ripercorrono i libri di tutte le 256 radici e riserve, le 91.845 semimosse fuori libro delle 768 partite e le 710 rianalisi distinte, comprese le posizioni iniziali, i due figli e le risposte ove disponibili. L'unione contiene **500.814 orbite**. Le [simmetrie](../../replica/simmetrie.mjs) tengono conto del tratto, dei diritti d'arrocco e dell'en passant legale. I contatori della FEN non distinguono le trasposizioni.

Nessuna delle 700 radici, incluse le riserve, coincide con un'altra, con lo storico o con le 2.469 orbite dei prefissi dei nuovi libri. I libri possono condividere prefissi. Prima di ogni fase si confrontano le radici contro le posizioni attraversate nelle fasi precedenti, comprese continuazioni e rianalisi. In caso di collisione si usa la prima riserva libera della stessa famiglia e della stessa fase, mantenendo il numero di apertura per tutti i confronti. Si saltano le riserve già assegnate o in collisione. Se nessuna è disponibile il programma si arresta. Il calendario effettivo conserva le sostituzioni e le impronte delle orbite controllate.

## Verifiche dalla radice del ramo

```powershell
node --test --test-reporter=spec ricerca/auto05/aperture.test.mjs
node ricerca/auto05/aperture.mjs verifica
```

Il comando iniziale `node ricerca/auto05/aperture.mjs prepara` crea i due archivi prima delle misure con scrittura esclusiva. La verifica li rigenera in memoria senza avviare motori.
