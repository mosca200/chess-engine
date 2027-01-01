# AUTO-12 · Registro della verifica fuori campione

[Rapporto](RAPPORTO.md) · [Decisione completa](verdetto.json) · [Guida e comandi](PIANO.md) · [Risultati estesi](DETTAGLIO.md) · [Impronte](SHA256SUMS)

## Revisioni

Il [mandato](../../../incarichi/AUTO-12.md) è quello della [revisione 2](https://github.com/mosca200/chess-engine/commit/93c5c2e6ae709196a3c4cbfad88f2a87af3c7c45). Il [merge isolato](https://github.com/mosca200/chess-engine/commit/6e941547fd7454a44593b56553fcc6377521b4b9) conserva come secondo genitore la [consegna AUTO-11](https://github.com/mosca200/chess-engine/commit/b8f12f717d9be85e3a1c4cdd3f516607a12e1a44). Il ramo sperimentale mantiene intatti motore, modelli di partenza, mandati e archivi precedenti.

| Passaggio | Commit | Contenuto |
| --- | --- | --- |
| Programma e prove | [89c0c1d](https://github.com/mosca200/chess-engine/commit/89c0c1d22ab51c4ae4e89b0aef584522a0ff9fe6) | [Codice](../../auto12), [configurazione](../../auto12/config.json), [32 test superati](test.log), [criteri](MISURE.md) |
| Percorsi prima del calcolo | [24458d7](https://github.com/mosca200/chess-engine/commit/24458d797c20f07972b04a23cdb9640f4970fbd4) | Correzione del calcolo dei percorsi quando la radice termina con un separatore |
| Congelamento prima della sessione | [38915a2](https://github.com/mosca200/chess-engine/commit/38915a263e0411a022530e20c1b9126ef7d27bf7) | [Piano e impronte](piano.json) |
| Congelamento prima delle partite | [0a2f767](https://github.com/mosca200/chess-engine/commit/0a2f767a67616bf5b0058f0170f7ff3c16de7bc3) | [Modelli](modelli/), [tabella](strategie.json), [flussi](coordinate.json), [radici](aperture.json.gz), [calendario](calendario.json), [ID comuni](comuni.json) |
| Chiusura | [5213b0e](https://github.com/mosca200/chess-engine/commit/5213b0ea497fa9ec3dec242b589c802ebe8d55a5) | [PGN](partite.pgn.gz), [45 lotti UCI](uci/), [eventi](eventi.jsonl.gz), [verdetto](verdetto.json) e [rapporto](RAPPORTO.md) |

Il piano fissa 244 impronte di file e identifica la sessione con SHA-256 `37dabf8862a8e53289149c9859860acc0509254daed1d4ad660edc9a7cbc9634`. La verifica del [manifesto di AUTO-11](../AUTO-11/finalisti.json) ha restituito `92f83c400dc7ae79a8689b0f5443c6a0ce9fe7b98ddc2e15856ae5f2b413b71f`.

## Prima della prima mossa

- [Importazione](importazione.json) e [collaudo separato](collaudo-g3.json) ricostruiscono le classifiche delle tre generazioni e i confronti di G3. Su 64 coppie, 34 sequenze e 50 esiti identici, 5 migliori e 9 peggiori per E. La discendenza di E22 passa per G13. R32 discende direttamente da A anche se in G2 aveva vinto R22.
- Il [controllo di parità](parita.json) confronta JavaScript e C++20 per 383.760 combinazioni di modello, [ingresso](input.json.gz) e credito. Il banco ha verificato entrambi i binari prima di giocare.
- La [verifica delle aperture](controlli.json) ha indicizzato 926.646 orbite storiche di posizioni, comprese le continuazioni e le riserve. Sono disponibili 144 titolari e 144 riserve, con 979 prefissi distinti. Tutte le sei intersezioni vietate sono vuote. Nessuna delle nove famiglie inedite è stata usata.

## Esecuzione del 1 gennaio 2027

Una [sessione](tempi.json) di 2.788,741 secondi su 7.200. Importazione e collaudo G3 hanno richiesto 3,755 s, controlli e parità 3,965 s, esclusioni e calendario 138,133 s, torneo 2.640,197 s, flussi e costi 1,645 s, confronti e decisione 1,046 s. Nessun riavvio o aggiustamento.

La [coda](simultaneita.json) ha raggiunto 12 partite e 12 ricerche simultanee. Ha riassegnato 1.428 volte un flusso libero nella stessa transizione di chiusura. Fra la chiusura di una partita e il primo turno della successiva sullo stesso flusso la mediana registrata è 29,85 ms. Quattro blocchi di 360 partite, con 1.440 identificativi distinti, nessuna anomalia e nessuna vittoria tecnica.

| Controllo | Riscontro |
| --- | --- |
| [Costo](costi.json) | 156.633 turni fuori libro, 107.206 ricerche fisiche e 49.427 riusi. 39.982.915.427 nodi addebitati, di cui 27.595.668.399 calcolati fisicamente |
| [Coerenza](coerenza.json) | 95.168 gruppi di storia, azione e credito. 61.465 confronti di mossa, nodi e livelli, di cui 23.809 fra ricerche distinte |
| [Flussi](flussi.json) | 384 sequenze, 10.377 estrazioni per B1 e 10.541 per B2. In 2.235 turni senza punto utile, l’ordinaria ha cambiato l’azione richiesta 2.157 volte |
| [Coppie](appaiate.json) | 384 coppie contro A o C, con radice e colore uguali. 171 sequenze identiche, 313 esiti uguali, 43 migliori e 28 peggiori per E |
| [Misure](famiglie.json) | Risultati per famiglia, colore, avversario e replica, con differenze calcolate sulle sole 96 radici comuni |
| [Comparabilità](confronto.json) | Tutte le otto verifiche aggregate sono entro tolleranza. Le differenze per fascia rimangono descrittive |

![Punteggi e differenze fra E22 e R32 con intervalli descrittivi al 95%](intervalli.svg)

Il vantaggio appaiato medio di E22 vale 3,52 punti percentuali. La [ripartizione per colore](DETTAGLIO.md#differenze-appaiate-fra-e-e-r) mostra +0,52 con il Bianco e +6,51 con il Nero. Il diretto e la media favoriscono E22, mentre lo scarto contro A da solo ammette la parità. La prova principale e la media contro i controlli restano incerte.

Gli scarti aggregati di nodi per turno dei controlli sono −0,52% e −0,30%. Con una quota scendono a −8,55% e −8,56%. Con tre o più quote salgono a +4,13% e +2,25% e gli scarti nella frequenza di estensione sono +9,02 e +7,06 punti percentuali. Le soglie erano fissate sui totali. Le differenze di distribuzione e l’intervallo della media contro B limitano le conclusioni sul contributo dei segnali. R non ha controlli B propri.

## Riproduzione

Il [ricalcolo offline](offline.log) in un clone pulito del commit di chiusura, con chess.js e senza eseguibili del motore, verifica dati di partenza, classifiche, esclusioni, legalità, posizione, saldi, tracce, fonti dei riusi, eventi, risultati e PGN prima di ricostruire misure, verdetto e rapporto. Il verdetto riprodotto ha SHA-256 `6b2f4db86872b97d607a04e165dd4e2d2d1887931fc9dd6162858a6de10959cd`.

Il [secondo programma](riscontro.mjs) usa soltanto i moduli nativi di Node. Per questo archivio completo con due finalisti distinti riconta dai registri anche i sorteggi, le uscite dei modelli, gli addebiti, le coppie e i criteri. Usa la molteplicità di ciascuna famiglia per le 10.000 estrazioni e legge i percentili dalle frequenze cumulate dei mezzi punti. Il [riscontro](riscontro.json) coincide. La verifica scacchistica completa è affidata al primo comando.

```powershell
node ricerca/auto12/avvia.mjs verifica
node ricerca/runs/AUTO-12/riscontro.mjs
node ricerca/runs/AUTO-12/dettaglio.mjs
node ricerca/runs/AUTO-12/grafici.mjs
```

I due comandi centrali emettono rispettivamente il riscontro JSON e il dettaglio Markdown. L’ultimo verifica la figura. L’elenco [SHA256SUMS](SHA256SUMS) copre tutti i file di questa cartella tranne sé stesso. Il comando di verifica integrale lo controlla se presente. I materiali di lettura e il riscontro aggiunti dopo la chiusura non entrano nella decisione.
