# AUTO-05 · Andrea conserva l'esperienza, C resta il riferimento

**30 dicembre 2026 · Esito negativo per la candidatura di D.** D51 totalizza **49 punti su 100 contro C** e ha superato una sola volta i criteri di aggiornamento nei sei cicli. Il piano richiedeva più di 50 punti e almeno due cambi di genitore. Il predecessore immediato è C, quindi anche l'ultimo passaggio resta sotto soglia.

**D supera il controllo casuale in questa prova.** Contro R24 fa **61,5/100**, con intervallo descrittivo al 95% da **51,5% a 71,5%**. L'estremo inferiore supera il 50% e D è cambiato. Il criterio separato per il vantaggio su R è soddisfatto. R24 ottiene 44/100 contro C. Il vantaggio su R non dimostra un progresso rispetto alla base.

[Esito](esito.json) · [Genealogia](genealogia.json) · [PGN finali](finale/partite.pgn.gz) · [48 proposte](DETTAGLIO.md) · [Piano](PIANO.md) · [Verifiche](riscontro.json) · [Comandi](comandi.md) · [Impronte](SHA256SUMS)

## Prova separata

| Confronto | Vinte | Patte | Perse | Punti su 100 | Intervallo descrittivo al 95% |
|---|---:|---:|---:|---:|---:|
| **D51 contro C** | **40** | **18** | **42** | **49** | **39,5–58,5%** |
| D51 contro P, coincidente con C | 40 | 18 | 42 | 49 | 39,5–58,5% |
| D51 contro R24 | 53 | 17 | 30 | 61,5 | 51,5–71,5% |
| R24 contro C | 36 | 16 | 48 | 44 | 34,5–53,5% |

Tre confronti distinti, **300 partite**. Le prime due righe provengono dalle stesse 100 partite. Ogni confronto ha usato le stesse [50 aperture](finale/calendario.json) a colori invertiti. Il ricampionamento comune ha estratto 10.000 volte dieci famiglie intere con reinserimento, mantenendo abbinati colori e confronti. Nessun aggiornamento dalle finali.

| Famiglia | D51–C | D51–R24 | R24–C |
|---|---:|---:|---:|
| Creepy Crawly Formation | 3,5 | 8 | 7 |
| Czech Defense | 5,5 | 8 | 3 |
| Döry Defense | 2,5 | 7,5 | 2 |
| Dresden Opening | 5 | 5 | 6,5 |
| Duras Gambit | 6,5 | 7,5 | 5,5 |
| East Indian Defense | 3,5 | 5,5 | 4 |
| Fried Fox Defense | 6,5 | 7,5 | 3 |
| Global Opening | 7,5 | 4,5 | 5,5 |
| Gunderam Defense | 4,5 | 3,5 | 3,5 |
| Irish Gambit | 4 | 4,5 | 4 |

Punti su dieci per famiglia. D51 ha superato la metà in quattro famiglie contro C e in sei contro R24. Le dieci famiglie sono esterne alle 95 già usate. Per ciascuna era disponibile una sola fonte ammissibile nel catalogo, estesa legalmente in cinque radici. Le radici della stessa famiglia sono correlate. Gli intervalli descrivono la variabilità fra queste famiglie. È stato eseguito un solo percorso per metodo, quindi non si misura la variabilità tra addestramenti indipendenti.

## Sei decisioni per percorso

Il controllo misura l'errore quadratico medio della valutazione statica rispetto alla stima PVS dopo quattro semimosse e all'esito. Si media prima per partita e poi per famiglia. Le percentuali sotto indicano la riduzione rispetto al genitore di quel ciclo. Per cambiare genitore servivano sia una riduzione strettamente positiva nel controllo sia più di 16 punti in sfida, senza anomalie e con pesi nuovi. Ogni minimo ha giocato, anche quando peggiorava il controllo.

| Ciclo | Genitore | Scelta | Riduzione in studio | Nel controllo | V–P–S | Punti su 32 | Genitore dopo |
|---:|---|---|---:|---:|---:|---:|---|
| 1 | C | [D13](ciclo1/D/selezione.json) | 10,66% | 5,35% | 8–7–17 | 11,5 | C |
| 1 | C | [R12](ciclo1/R/selezione.json) | 18,48% | 3,63% | 13–6–13 | 16,0 | C |
| 2 | C | [D23](ciclo2/D/selezione.json) | 8,31% | 0,20% | 10–3–19 | 11,5 | C |
| 2 | C | [R24](ciclo2/R/selezione.json) | 8,38% | 2,77% | 13–8–11 | 17,0 | **R24** |
| 3 | C | [D33](ciclo3/D/selezione.json) | 7,07% | 1,73% | 13–6–13 | 16,0 | C |
| 3 | R24 | [R34](ciclo3/R/selezione.json) | 1,61% | -0,31% | 11–5–16 | 13,5 | R24 |
| 4 | C | [D41](ciclo4/D/selezione.json) | 3,38% | 1,01% | 13–3–16 | 14,5 | C |
| 4 | R24 | [R44](ciclo4/R/selezione.json) | 1,66% | -0,42% | 15–2–15 | 16,0 | R24 |
| 5 | C | [D51](ciclo5/D/selezione.json) | 5,24% | 6,15% | 18–3–11 | 19,5 | **D51** |
| 5 | R24 | [R53](ciclo5/R/selezione.json) | 1,37% | -0,57% | 15–2–15 | 16,0 | R24 |
| 6 | D51 | [D61](ciclo6/D/selezione.json) | 4,86% | 1,19% | 10–7–15 | 13,5 | D51 |
| 6 | R24 | [R64](ciclo6/R/selezione.json) | 11,57% | 2,97% | 12–7–13 | 15,5 | R24 |

Per D, 24 proposte su 24 hanno ridotto l'errore nello studio corrente e **21 su 24** nel controllo. Per R i conteggi sono 24 e **12**. Le riduzioni relative medie sulle quattro proposte dei sei cicli sono 5,67% e 1,77% per D, 5,43% e 0,36% per R. Sono dati descrittivi. Le varianti di un ciclo condividono partite e pesi di partenza. Dal terzo ciclo i due percorsi hanno genitori diversi e le partite possono divergere dalla prima mossa fuori libro.

Le 12 sfide hanno prodotto due soli cambi di genitore. D33, R12, R44 e R53 si sono fermate esattamente a 16 punti. R34, R44 e R53 erano le migliori del loro gruppo nel controllo ma tutte e quattro le proposte di R in ciascuno di quei cicli peggioravano l'errore. Nessuna partita è rimasta senza osservazioni per il confronto.

[Dettaglio delle 48 proposte](DETTAGLIO.md) · [D51](D51/training.json) · [R24](R24/training.json) · [Regola di accettazione](MISURE.md)

## Cosa ha cambiato l'esperienza

Il confronto senza riscontro mantiene fissi il genitore, i dati e i semi del ciclo corrente. Prima delle rianalisi si azzerano le frequenze e l'utilità passata. Prima dell'addestramento si mantengono le rianalisi effettive e si tolgono i riscontri dei controlli e delle sfide precedenti. Si contano le combinazioni sostituite su quattro, separatamente dai cambi di posto fra semi. Le combinazioni non scelte non hanno un risultato di gioco.

| Ciclo | Storie sostituite su 128 | Ricette sostituite su 4 | Posti cambiati su 4 | Scelta di D e alternative scartate |
|---:|---:|---:|---:|---|
| [1](ciclo1/D/ipotesi.json) | 0 | 0 | 0 | Senza precedenti, D prova tre correzioni profonde al 50% e una al 25% basata sul seguito. D13 vince il controllo ma perde la sfida. |
| [2](ciclo2/D/ipotesi.json) | 38 | 2 | 4 | D sostituisce la correzione profonda del gruppo 2 con quella del gruppo 1 e prova il segnale misto al 10% nel gruppo 0. Per D23 prevede una riduzione del 4,24% e osserva lo 0,20%. |
| [3](ciclo3/D/ipotesi.json) | 38 | 3 | 3 | D conserva la prima ipotesi e sostituisce le altre tre. D33 dà più peso al gruppo 2 e usa il seguito al 50%. Pareggia la sfida. |
| [4](ciclo4/D/ipotesi.json) | 47 | 4 | 4 | D abbandona le tre correzioni profonde e quella mista previste senza riscontro. Prova quattro aggiornamenti basati sul seguito. Il minimo D41 usa il 25% senza privilegiare un gruppo. |
| [5](ciclo5/D/ipotesi.json) | 38 | 2 | 4 | D porta al primo posto la correzione profonda al 50% del gruppo 3 e inserisce due alternative al 10% e al 25%. Accetta D51. La stessa combinazione figurava anche al quarto posto senza riscontro, con un altro seme. |
| [6](ciclo6/D/ipotesi.json) | 54 | 4 | 4 | Da D51, D prova il gruppo 3 al 10%, 25% e 50% e il gruppo 0 al 10%, sempre con segnale profondo. Scarta D61 dopo 13,5 punti e conserva D51. |

Il gruppo 3 supera le due mediane dello studio di origine, per divario fra previsione statica e ricerca e per oscillazione tra livelli. Il segnale profondo dà peso quattro ai figli stabili prima della normalizzazione per partita. **D51 e R24 hanno la stessa combinazione di gruppo, segnale e frazione**, usata però in cicli diversi con memoria, rianalisi e semi diversi. Anche D13 usava questa combinazione. Il cambio di D nel quinto ciclo non si può attribuire unicamente al riscontro passato.

Nei cinque cicli con precedenti, il riscontro ha sostituito complessivamente 215 scelte di storie su 640 e 15 combinazioni su 20, cambiando 19 posti su 20. Per R questi conteggi restano zero. Sulle 24 proposte effettive di D, la riduzione media prevista è stata dell'1,93%, contro l'1,77% osservato. La vicinanza delle medie nasconde errori nei singoli casi. La differenza assoluta media fra previsione e riduzione osservata è stata di **2,12 punti percentuali**, contro **1,51** usando la sola anteprima di studio sulle stesse proposte. La correzione appresa ha cambiato le scelte, ma su queste proposte ha peggiorato la precisione della previsione.

[Strategia](STRATEGIA.md) · [Alternative a pari seme](DETTAGLIO.md#confronto-di-d-con-la-scelta-senza-riscontro) · [Memoria dopo sei cicli](ciclo6/memoria.json)

## Problemi individuati

Ogni numero nella colonna «Rivale» indica quante volte il genitore ha giudicato la rivale migliore della giocata. «Giocata» conta il caso inverso. La previsione è la somma delle probabilità assegnate alle 128 storie prima di approfondire. Anche R registra la previsione senza utilizzarla per scegliere.

| Ciclo | Percorso | Previste | Rivale | Giocata | Neutre | Incerte | Esempi cumulativi |
|---:|---|---:|---:|---:|---:|---:|---:|
| [1](ciclo1/sintesi.json) | [D](ciclo1/D/scelte.json) | 5,12 | 11 | 48 | 30 | 39 | 1440 |
| [1](ciclo1/sintesi.json) | [R](ciclo1/R/scelte.json) | 5,12 | 3 | 49 | 55 | 21 | 1447 |
| [2](ciclo2/sintesi.json) | [D](ciclo2/D/scelte.json) | 10,51 | 9 | 50 | 27 | 42 | 2928 |
| [2](ciclo2/sintesi.json) | [R](ciclo2/R/scelte.json) | 3,81 | 7 | 39 | 66 | 16 | 2931 |
| [3](ciclo3/sintesi.json) | [D](ciclo3/D/scelte.json) | 8,38 | 12 | 50 | 32 | 34 | 4405 |
| [3](ciclo3/sintesi.json) | [R](ciclo3/R/scelte.json) | 4,12 | 2 | 45 | 61 | 20 | 4422 |
| [4](ciclo4/sintesi.json) | [D](ciclo4/D/scelte.json) | 11,30 | 10 | 59 | 34 | 25 | 5888 |
| [4](ciclo4/sintesi.json) | [R](ciclo4/R/scelte.json) | 3,52 | 6 | 44 | 63 | 15 | 5858 |
| [5](ciclo5/sintesi.json) | [D](ciclo5/D/scelte.json) | 8,03 | 7 | 51 | 35 | 35 | 7385 |
| [5](ciclo5/sintesi.json) | [R](ciclo5/R/scelte.json) | 3,71 | 6 | 45 | 62 | 15 | 7344 |
| [6](ciclo6/sintesi.json) | [D](ciclo6/D/scelte.json) | 9,91 | 11 | 49 | 45 | 23 | 8875 |
| [6](ciclo6/sintesi.json) | [R](ciclo6/R/scelte.json) | 3,76 | 1 | 52 | 59 | 16 | 8824 |

**D individua 60 rivali migliori su 768 richieste (7,81%), R ne individua 25 su 768 (3,26%).** Prima che i genitori divergessero erano 20 contro 10 su 256 per percorso. Nessun confronto fra i due figli ha una prova diretta su entrambi i rami. Le indicazioni favorevoli sono stime dei rispettivi genitori. D raccoglie anche più casi incerti, 198 contro 103. Le inversioni del segno del margine tra gli ultimi livelli sono 66 per D e 76 per R, comprese quelle incerte.

Le 17 storie comuni del primo ciclo e le 13 del secondo sono state calcolate una volta ciascuna. Le 1.536 richieste corrispondono quindi a 1.506 rianalisi distinte. I totali per percorso includono i riusi e non costituiscono campioni indipendenti. La memoria finale di D conserva 8.875 esempi dopo 303 duplicati eliminati, quella di R 8.824 dopo 306. Rifiutare i pesi ha sempre lasciato disponibili lo studio e i risultati aggregati.

## Costo, integrità e ripresa

La [misura isolata](costo.json) usa 60 storie comuni del primo studio, fissate prima della prima rianalisi. Ogni modello ha occupato ciascuna posizione dell'ordine 20 volte. Si sono misurati 15.728.640 nodi per modello. Per entrambi i discendenti la traccia di ricerca differisce da quella di C in tutte le 60 storie.

| Modello | Secondi complessivi | Tempo rispetto a C |
|---|---:|---:|
| C | 11,226789 | 100,00% |
| D51 | 10,187328 | 90,74% |
| R24 | 10,216711 | 91,00% |

D51 rispetta il limite del 110%. I risultati scacchistici si riferiscono a pari nodi. Nessuna promozione, stima Elo o conclusione sulla forza a parità di tempo.

- **Dati.** Lo [storico](APERTURE.md) esclude 500.814 orbite. L'unica sostituzione è l'apertura 1 della [terza sfida](sfida3/calendario.json), rimpiazzata con la prima riserva Alekhine dopo una collisione con lo sviluppo. Nessuna sostituzione in finale.
- **Partite.** Delle 1.008 partite di sviluppo addebitate, 104 erano comuni ai due percorsi nei primi due cicli. Si sono giocate 904 partite distinte di sviluppo e 300 finali, per **1.204 partite effettive** su 1.308 addebitate. In tutte le 19 fasi il registro dimostra 12 ricerche simultanee e riassegnazione immediata finché c'era coda, con 976 riassegnazioni. Nessuna vittoria tecnica.
- **Ricerche.** Nei 136.680 turni fuori libro ci sono 794 riusi puntuali e 135.886 ricerche effettive per 35.611.805.740 nodi. Le 41 ricerche sotto quota hanno raggiunto la protezione interna a 128 livelli. Dei 3.012 figli di rianalisi uno era terminale e gli altri 3.011 hanno usato 6.314.524.672 nodi. Sedici figli hanno una prova diretta. Non si sono reinvestiti i risparmi.
- **Reti.** 48 varianti, 120 passi ciascuna sulla RTX 3090, 5.760 passi totali. Parità esatta sulle 246.988 valutazioni verificate tra CUDA, lettore intero e motore C++20. Ogni rete ha modificato la traccia di una ricerca di studio rispetto al genitore. Le politiche AUTO-02 e AUTO-03 sono rimaste spente.
- **Tempo.** Il [cronometro](tempi.json) riporta **4.335,811 secondi** su 7.200, inclusi 45 secondi iniziali di preparazione e il ricalcolo alla ripresa. Anche includendo per intero i 62,555 secondi di interruzione, che comprendono le verifiche del salvataggio, si resta sotto 74 minuti. La riproduzione documentale a risultati chiusi è separata.

### Interruzione nella finale

Il programma si è fermato dopo 176 partite finali per un errore Windows `EPERM` nel rinominare il salvataggio dell'ID 182. Il file temporaneo già scritto coincideva con il registro diagnostico e aggiungeva al prefisso valido una sola risposta, `e4e3` alla semimossa 76. Dopo il controllo di integrità e il rigioco del prefisso, è stata completata la sostituzione atomica conservando il [salvataggio precedente](ripresa/prima.gz), quello [completo](ripresa/dopo.gz) e lo [stato della coda](ripresa/stato.json.gz). L'[impronta della diagnosi](ripresa/riscontro.json) è pubblicata senza i percorsi locali della macchina.

È stata necessaria una seconda invocazione dello stesso comando congelato. Nessuna modifica ai sorgenti, ai criteri o ai modelli. Il [registro](campagna.log) ripete i nomi delle fasi durante la ricostruzione delle memorie e la verifica dei file già prodotti. Il cronometro è ripartito da 3.890,392 secondi. I 12 ID attivi e i 21.135 turni finali già acquisiti risultano nei [registri definitivi](finale/uci). L'ID 182 è ripartito dalla semimossa 77 e si è concluso con una patta. Nessuna risposta confermata è stata rigiocata per ottenere un nuovo risultato.

## Riproduzione e ripristino di C

I [31 test](test.log) coprono anche l'effetto del riscontro a dati e semi fissi, le soglie, la simultaneità e il recupero dei pesi di un addestramento interrotto. Il [ricalcolo offline](offline.log) dal commit dei dati ricostruisce le mosse e le decisioni. Un [secondo controllo](riscontro.mjs) con i soli moduli standard Node rilegge [PGN, UCI, finestre simultanee e rianalisi](verifica-banco.mjs), ricalcola le stime dai pesi, le scelte, gli esiti e gli intervalli, e verifica la continuità del salvataggio. I due comandi dalla radice sono

```powershell
node ricerca/auto05/avvia.mjs verifica
node ricerca/runs/AUTO-05/riscontro.mjs
```

Per ripristinare C usare la Release di `e22deec7f97f349a35d3035d3a855d3a6123278e` senza rete aggiuntiva.

```powershell
ricerca/build/C.exe --weights ricerca/runs/P03-01/C.pesi
```

Inviare `setoption name SearchMode value PVS` e usare `go nodes 262144`. [Impronte e parità](ripristino.json) e [istruzioni complete](comandi.md). La stabile, Gioca C, Cute Chess e le partite personali sono rimasti invariati.
