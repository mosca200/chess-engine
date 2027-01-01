# AUTO-11 · Aperture del ciclo di sviluppo

[Generatore](../../auto11/aperture.mjs) · [Test](../../auto11/aperture.test.mjs) · [Partizione di AUTO-03](../AUTO-03/sviluppo/campione.json.gz) · [Controlli di AUTO-10](../AUTO-10/controlli.json)

Ogni generazione usa **16 radici**, due per ciascuna delle otto famiglie di studio di AUTO-03. Tutte le politiche della stessa generazione giocano sulle stesse radici con entrambi i colori contro A e C. Le 16 riserve per generazione sono congelate con le titolari. Le 48 titolari e le 48 riserve hanno 96 orbite distinte. Le aperture servono alla selezione e non costituiscono una prova finale sui vincitori.

## Origine e separazione

Il generatore controlla le impronte del campione di AUTO-03 e del verbale di AUTO-10. Usa le etichette delle famiglie e di validazione e tiene da parte le 7.680 orbite del campione. Le 5.920 storie di studio identificano le famiglie Caro-Kann, Olandese, Est-indiana, Nimzo-indiana, Gambetto di donna, Spagnola, Scozzese e Siciliana. I nomi normalizzati coincidono con quelli di AUTO-10.

Le mosse provengono esclusivamente dalle linee complete del [catalogo locale](../P04-02/fonte) di Lichess, revisione `468fab651fdf9d85683f1536b60a90c069b45c32`, licenza CC0-1.0. Il [piano P04-02](../P04-02/piano.json) registra le impronte dei cinque file da a.tsv a e.tsv. La classificazione usa le [regole del catalogo](../../selezione/famiglie.mjs). La scelta delle linee non usa esiti, punteggi o analisi del motore.

Sono protette 45 famiglie, comprese l’Inglese e la Francese di validazione, le 34 famiglie delle finali di AUTO-03, AUTO-04 e AUTO-05 e le nove inedite riservate. Le titolari e le riserve evitano le 1.012 orbite raggiunte percorrendo le linee di catalogo di queste famiglie. Si applicano i controlli al campione e al catalogo, senza pretendere che ogni posizione sia inedita in tutta la storia del progetto.

## Selezione e ordine

1. Si considerano le linee di studio da 8 a 14 semimosse in ordine di catalogo. Si esclude la linea se uno dei suoi prefissi corrisponde a una voce di una famiglia protetta. Il programma rigioca le mosse in SAN con chess.js e scarta le radici terminali, a mossa unica, presenti nel campione o protette.
2. La [chiave di orbita](../../replica/simmetrie.mjs) identifica trasposizioni e simmetrie ammesse conservando tratto, diritti di arrocco ed en passant legale. A parità di orbita resta la prima linea della stessa famiglia. Se le famiglie divergono si elimina l’intera orbita. Una radice non può comparire fra i prefissi propri di alcuna linea ammessa al primo passaggio. I tratti di libro comuni restano possibili.
3. Un solo flusso [Fisher–Yates con Mulberry32](../../qualita/base.mjs) di seme **21061** permuta le linee disponibili di ciascuna famiglia in ordine alfabetico di chiave. Il programma richiede almeno dodici linee per famiglia, prende le prime sei come titolari e le successive sei come riserve. A ogni generazione assegna in ordine due titolari e due riserve per famiglia.
4. Per ogni generazione lo stesso flusso permuta quattro volte la lista alfabetica delle famiglie. I primi due giri ordinano le titolari, i due successivi ordinano le riserve. Il controllo finale rigioca in UCI tutte le linee e verifica sorgente, famiglia, legalità, FEN, orbita, unicità e separazione dai prefissi.

## Interfaccia

`genera(seme)` accetta un intero senza segno a 32 bit e restituisce `{generazioni, controlli}`. Ogni elemento di `generazioni` contiene il numero `generazione` da 1 a 3 e gli elenchi `radici` e `riserve`. Ogni linea ha `famiglia`, `fonte` (file e numero di riga), `eco`, `nome`, `mosse` UCI, `fen` e `chiave`. `controlli` contiene le liste di famiglie, i conteggi degli scarti, le impronte e le intersezioni. `verifica(generazioni)` ripete i controlli sulle linee fornite. Rigenerare con lo stesso seme permette di controllare anche l’ordine.

Dalla radice del progetto si eseguono i test con `node --test ricerca/auto11/aperture.test.mjs`. Il collaudo usa i semi separati 113 e 114 e l’arbitro del banco, senza avviare motori.
