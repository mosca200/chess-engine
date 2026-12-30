# P03-01-SEL · Aperture della selezione

Il [calendario](calendario.json) fissa 320 coppie da 20 famiglie, ciascuna presente una volta in ogni giro di 20 coppie. Il candidato ha il Bianco negli ID dispari e il Nero negli ID pari. L'ID di coppia precede la distribuzione ai flussi. La sfida può concludersi prima di esaurire il calendario.

## Fonti e costruzione

Il [generatore](../../sel/aperture.mjs) parte dalle 3.865 righe del [catalogo locale](../P04-02/fonte). La [normalizzazione](../../selezione/famiglie.mjs) è la stessa del pilota. Tolte le sue 35 famiglie, si contano per famiglia le linee da 4 a 14 semimosse. Si scelgono le venti famiglie con più righe ammissibili per lunghezza, a parità in ordine ASCII. Questa scelta privilegia la disponibilità di varianti nel catalogo.

1. Si percorrono le famiglie in ordine ASCII. In ciascuna si considerano prima le fonti più lunghe, a parità in ordine di catalogo. Il campo `fonte` contiene nome del TSV e numero di riga da uno, intestazione compresa. Le stringhe `mosse` e `aggiunte` sono in notazione UCI, rispettivamente l'intera linea e le sole estensioni.
2. Le fonti da otto semimosse in poi sono candidate senza modifiche. Si portano quelle più corte a otto semimosse scegliendo fra le mosse legali di chess.js 1.4.0. Si ordinano per frequenza decrescente della risposta SAN alla SAN precedente nel catalogo, per il colore al tratto. A parità prevalgono la frequenza della singola SAN per quel colore e poi l'ordine ASCII. Al primo passaggio si prende sempre la prima opzione. Nei successivi si varia la prima aggiunta usando la seconda opzione, poi la terza e così via, mantenendo la prima per le rimanenti semimosse. Il [prefisso di catalogo più lungo](../../conferma/aperture.mjs) deve identificare proprio la riga d'origine.
3. Per ogni famiglia si conservano le prime 16 proposte ammesse dai filtri sotto indicati. Con Mulberry32 seme 53102 e il [mescolamento del progetto](../../qualita/base.mjs) si generano in successione le 16 permutazioni delle famiglie, ciascuna a partire dalla lista ASCII. Poi con lo stesso generatore si mescolano le 16 linee di ogni famiglia, procedendo per nome ASCII. Nel giro i si usa la linea i di ciascuna famiglia.

Le 320 aperture provengono da 244 righe e 36 codici ECO. Si ottengono da 8 a 16 fonti distinte per famiglia e da 13 a 16 rami distinti sulle prime otto semimosse. Le aperture direttamente dal catalogo sono 60. Sono state aggiunte una semimossa a 80 linee, due a 74, tre a 62 e quattro a 44. La frequenza nel catalogo è un criterio testuale. Nessun motore, giudizio o esito di partita entra nella scelta. Le estensioni legali non garantiscono equilibrio o qualità teorica.

## Separazione

La chiave è l'orbita di [simmetrie ammesse](../../replica/simmetrie.mjs) della FEN normalizzata, inclusi tratto, arrocco e presa en passant legale. Il [manifesto del pilota](../P03-01/SHA256SUMS) vincola i byte delle fonti utilizzate. Il generatore ricostruisce da startpos le linee del pilota e le 307 riserve, includendo posizione iniziale e prefissi. Poi ripercorre le 116.487 semimosse fuori libro dei 1.000 ID dai 25 registri UCI, controllando ID, radice, indice di semimossa e FEN finale. Le posizioni terminali sono comprese.

| Insieme | Orbite distinte | In comune con le 320 radici |
|---|---:|---:|
| Calendario e riserve del pilota con prefissi | 4.497 | 0 |
| Continuazioni del pilota | 109.688 | 0 |
| Unione storica | 114.175 | 0 |
| Prefissi propri della selezione | 931 | 0 |

Sono escluse radici terminali, con una sola mossa, già presenti nell'unione storica, equivalenti a una radice scelta o incontrate nei prefissi. Si esclude anche la candidata se un suo prefisso contiene una radice scelta. I normali prefissi in comune sono ammessi.

I [42 scarti](scarti.json.gz) registrano la prima causa incontrata per proposta. Il campo `giro` identifica il passaggio sulle fonti, da zero, prima del sorteggio del calendario. Le cause sono 21 prefissi più lunghi, 14 posizioni del libro del pilota, 3 radici già attraversate, 3 radici equivalenti e 1 prefisso su una radice già scelta. In [separazione.json](separazione.json) le impronte riguardano il JSON compatto dell'array ordinato delle orbite, in UTF-8.

## Verifica dalla radice

```powershell
node ricerca/sel/aperture.mjs verifica
node --test ricerca/sel/aperture.test.mjs
```

La modalità `genera` è riservata alla preparazione iniziale e rifiuta sovrascritture. La verifica rigenera calendario, scarti e separazione, confrontandoli con i file pubblicati dopo decompressione. I test ricostruiscono le 320 linee con l'arbitro del pilota e verificano fonti, colori, prefissi, ordine e collisioni simulate.
