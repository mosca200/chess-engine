# AUTO-01 · Calendari e riserve

Il [generatore](../../auto01/aperture.mjs) fissa ordine e colori prima della campagna. Gli ID sono assoluti. La coppia identifica un'apertura nella fase. In finale si distinguono i tre confronti con il campo `avversario`. Gli ID dispari assegnano il Bianco alla generazione in esame, quelli pari invertono i colori. Ogni apertura finale viene usata per sei partite consecutive nell'ordine G2 contro G1, G2 contro C, G2 contro R. I dodici flussi ricevono il prossimo ID libero in ordine crescente, indipendentemente da quando termina l'altra partita di una coppia.

| Elenco | ID | Radici | Famiglie | Righe di origine | ECO distinti | Linee estese |
|---|---|---:|---:|---:|---:|---:|
| [Sviluppo](sviluppo.json) | 1–128 | 64 | 8 | 64 | 35 | 9 |
| [Finale preregistrata](finali.json) | 129–512 | 64 | 16 | 48 | 11 | 63 |
| [Riserve della finale](riserve.json) | 1–64 di riserva | 64 | 16 | 44 | 11 | 64 |

## Scelta delle linee

Si usa il [catalogo locale](../P04-02/fonte) di 3.865 righe con la [normalizzazione del pilota](../../selezione/famiglie.mjs). L'ordine delle famiglie segue la disponibilità decrescente di righe da 4 a 14 semimosse, con parità in ordine ASCII. Per lo sviluppo si parte dalle dieci famiglie delle partite 1–480 del pilota. Per la finale si escludono tutte le 55 famiglie del pilota e della selezione, che includono le otto di sviluppo.

1. Per ciascuna famiglia si percorrono prima le righe più lunghe, a parità in ordine di catalogo. Si riusa la regola di [P03-01-SEL](../P03-01-SEL/APERTURE.md). Le fonti da otto semimosse in su restano invariate. Si estendono le più brevi a otto. Si ordinano le mosse legali di chess.js per frequenza decrescente della risposta SAN alla SAN precedente nel catalogo per il colore al tratto. Poi contano la frequenza della singola SAN per lo stesso colore e l'ordine ASCII. Fino a 16 passaggi sulle fonti, cambiando solo l'indice della prima aggiunta da 0 a 15 secondo il passaggio. Per le aggiunte successive si usa la prima mossa in ordine.
2. Il prefisso di catalogo più lungo deve essere la fonte di partenza. La radice deve essere non terminale e avere almeno due mosse legali. Si applicano i filtri di separazione descritti sotto. Si accettano le prime otto proposte valide per famiglia, con almeno due fonti distinte. Se non bastano si esclude la famiglia e si procede in ordine. Si usano le prime otto famiglie ammesse in sviluppo e le prime sedici in finale.
3. Nelle otto proposte accettate si privilegia la diversità delle fonti. Si prende la prima linea per ciascuna fonte, poi la seconda per ciascuna e così via, a parità in ordine di ammissione. Si conservano tutte e otto le linee per ciascuna famiglia di sviluppo. Per le finali si usano le prime quattro e si prenotano le quattro successive come riserve nell'ordine ottenuto.
4. Si usa il [mescolamento del banco](../../qualita/base.mjs) con seme 53103. Per prima cosa si mescolano le linee principali di ogni famiglia ammessa nell'ordine di ammissione delle famiglie. Si ordinano i nomi per ASCII e a ogni giro si riparte da questa lista, mescolandola e usando una linea per famiglia. Si completa prima lo sviluppo con otto giri e poi l'intera procedura per la finale con quattro giri, senza azzerare il generatore.

La fonte è identificata dal TSV e dalla riga da uno, intestazione compresa. `mosse` riporta tutta la linea in UCI e `aggiunte` le sole estensioni. Queste regole garantiscono legalità e riproducibilità. La frequenza testuale delle mosse non garantisce l'equilibrio delle posizioni o la qualità teorica delle varianti.

## Separazione

La chiave è l'[orbita delle simmetrie ammesse](../../replica/simmetrie.mjs), con turno, diritti di arrocco ed en passant legale, senza i contatori. Si escludono trasposizioni e simmetrie, radici raggiunte prima sulla stessa o su un'altra linea, anche se la linea è una riserva, e linee che attraversano una radice già ammessa. Normali prefissi in comune sono permessi.

Nel [registro delle esclusioni](separazione.json) le 192 radici risultano distinte e disgiunte dalle 668 orbite dei prefissi e dalle **335.301 orbite storiche**. Le impronte degli insiemi sono SHA-256 del JSON compatto dell'array ordinato di chiavi. Le fonti precedenti alla campagna servono qui esclusivamente a escludere posizioni, senza usare esiti o stime per selezionare aperture.

- [Storico del banco](../../esterno/storico.mjs) fino a P04-04, più le 96 linee di P04-05 e 18.016 semimosse delle 192 partite.
- [Pilota](../P03-01/APERTURE.md), compresi prefissi e riserve, e 116.487 semimosse fuori libro delle 1.000 partite. Lo storico riusa il controllo dei file del pilota implementato nella selezione.
- [Selezione](../P03-01-SEL/APERTURE.md), comprese le linee preregistrate rimaste inutilizzate, e 30.456 semimosse fuori libro delle 250 partite. Per le due serie P03 si rigiocano le mosse dei registri UCI fino alle posizioni terminali.

Prima della finale la funzione `finali` rigioca le 128 partite di sviluppo in ordine di ID e confronta le radici finali con l'unione delle posizioni del libro di sviluppo, delle continuazioni e delle FEN di rianalisi, incluse le alternative. A ogni collisione prende la prima riserva libera e non collidente della stessa famiglia. Aggiorna tutte e sei le partite della stessa apertura, conservando ID, colori, coppia e avversari. Registra chiavi e ID sostituiti, conteggi e intersezioni finali. Se mancano riserve si arresta prima della fase finale.

## Verifica dalla radice del progetto

```powershell
node ricerca/auto01/aperture.mjs verifica
node --test ricerca/auto01/aperture.test.mjs
```

Il primo comando rigenera in memoria i quattro file JSON e li confronta byte per byte. Il secondo rigioca le linee con l'arbitro del banco e verifica struttura, colori, prefissi, collisioni simulate, riserve e arresto per esaurimento. La modalità `genera` del primo comando è stata usata per la preparazione iniziale e rifiuta sovrascritture.
