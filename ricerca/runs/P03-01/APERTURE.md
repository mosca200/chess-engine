# P03-01 · Calendario delle aperture

Le righe del [calendario](calendario.json) e delle [riserve](riserve.json) indicano il file e il numero di riga nel [catalogo locale](../P04-02/fonte), compresa l'intestazione nel conteggio. Le cinque tabelle TSV contengono 3.865 linee. Il generatore riusa [catalog](../../conferma/aperture.mjs), la [normalizzazione delle famiglie](../../selezione/famiglie.mjs) e le [simmetrie ammesse](../../replica/simmetrie.mjs). Le linee sono tratte integralmente dalle tabelle. Nessuna estensione e nessuna selezione in base a giudizi o a partite.

| Fase | ID | Radici | Famiglie | ECO distinti | Riserve |
|---|---|---:|---:|---:|---:|
| Addestramento | 1–480 | 480 | 10 | 296 | 87 |
| Validazione | 481–600 | 120 | 5 | 56 | 44 |
| Sfida | 601–1.000 | 200 | 20 | 74 | 176 |

## Selezione prima del gioco

1. Le [quote](../../pilota/aperture.mjs) ripartiscono 35 famiglie disgiunte fra le fasi. Le dieci di addestramento offrono da 25 a 70 linee ciascuna. Le cinque di validazione ne offrono 24 ciascuna. In sfida ogni famiglia offre dieci coppie. Si usano linee da 6 a 22 semimosse per coprire famiglie di diversa consistenza.
2. Si percorrono le linee per lunghezza decrescente, mantenendo l'ordine del catalogo a parità. Si ricostruiscono le mosse da inizio partita con chess.js in SAN stretta. La posizione finale deve essere non terminale con almeno due mosse legali. La chiave canonica include turno, arrocco ed eventuale presa en passant legale. Sono escluse radici equivalenti ad altre radici o a posizioni intermedie, anche sulla stessa linea. Il controllo si applica a tutte le fasi e alle riserve insieme.
3. Un generatore Mulberry32 con seme 53100 alimenta tutti i mescolamenti Fisher–Yates. Per ogni fase e famiglia in ordine ASCII, si mescolano le linee e si alternano i codici ECO, una linea per codice per giro. Entro ciascun codice si alternano allo stesso modo i rami definiti dalle prime sei semimosse. Si prendono le linee fino alla quota e si registrano in ordine fino a dieci riserve successive per famiglia.
4. Si mescolano insieme le linee scelte della fase e si assegnano gli ID. Per ogni linea della sfida, la partita dispari ha C con il Bianco e la successiva con il Nero. Le 800 radici e le 307 riserve sono distinte. Con la posizione iniziale e i prefissi di tutte queste linee si ottengono 4.497 orbite. Per escludere dagli esempi anche ogni altra posizione di libro si aggiungono tutte le linee del catalogo locale, prefissi compresi. L'insieme finale comprende 7.983 orbite.

## Controllo a ogni cambio di fase

Prima di giocare si confrontano le chiavi delle radici con tutte le posizioni incontrate nelle continuazioni delle fasi precedenti. In caso di collisione si procede per ID crescente e si prende la prima riserva libera della stessa famiglia che superi il medesimo controllo. Si registrano ID, linea sostituita, riserva e chiavi. In sfida si sostituiscono insieme le due linee della coppia conservando i colori. Se mancano riserve il programma segnala un errore e interrompe la procedura prima di iniziare la fase.

## Riproduzione

Dalla radice del repository, il primo comando ricostruisce i file in memoria e li confronta byte per byte. Il secondo esegue anche la rilettura indipendente delle linee dal PGN del catalogo e simula collisioni e riserve esaurite.

```powershell
node ricerca/pilota/aperture.mjs verifica
node --test ricerca/pilota/aperture.test.mjs
```

Per creare i due file iniziali si è usato `node ricerca/pilota/aperture.mjs genera`. Il comando rifiuta la sovrascrittura.
