# P04-04 · Replica indipendente del bonus per i pedoni passati

**Replica positiva.** Il candidato con il bonus ha ottenuto **328 punti su 576 (56,944%)**. L’intervallo al 95% con bootstrap per famiglia è **52,778% – 60,764%**. L’unica serie ha completato le 288 coppie previste ed è tecnicamente valida.

Il limite inferiore supera il 50% di circa 2,778 punti percentuali. Sui 10.000 campioni ordinati, i ranghi 250 e 9.750 valgono rispettivamente 608 e 700 mezzi punti su 1.152. L’intervallo è non degenere e **608 > 576**. La decisione segue quindi il criterio fissato prima del gioco, applicato ai soli dati di P04-04 prima di arrotondare.

| Candidato | Partite | Vittorie | Patte | Sconfitte | Punti | Quota |
|---|---:|---:|---:|---:|---:|---:|
| Con il Bianco | 288 | 137 | 52 | 99 | 163 | 56,597% |
| Con il Nero | 288 | 147 | 36 | 105 | 165 | 57,292% |
| **Totale** | **576** | **284** | **88** | **204** | **328** | **56,944%** |

![Punteggio per famiglia e intervallo complessivo](famiglie.svg)

Il candidato supera il 50% in otto famiglie su nove. La Basque Opening ha dato il punteggio più alto (42,5 su 64). La Barnes Defense è l’unica sotto la parità (28,5 su 64). I confronti fra singole famiglie descrivono il campione. Il verdetto dipende dal solo intervallo complessivo.

[Tabella per famiglia e colore](risultati.md) · [Punteggi delle 288 coppie](coppie.csv) · [10.000 campioni](bootstrap.csv) · [Partite PGN](partite.pgn) · [Dettaglio completo](risultati.json)

## Validità tecnica

- **Durata** di 2.955,313 secondi, circa 49 min 15 s, misurati con orologio monotono. Avvio il 29 dicembre 2026 alle 19:56:49 UTC e conclusione alle 20:46:04 UTC. Fastchess è uscito con codice zero e motivo `completed`. Nessun arresto anticipato, prolungamento, recupero o seconda serie.
- **Processi** identificati come arbitro PID 18868, candidato 25556 e riferimento 14568. Ho confrontato i percorsi dei due motori attivi e le impronte dei file. Entrambi annunciano `Ricerca 0.1`. I nomi logici e gli hash distinti ne fissano i ruoli. Un avvio per motore, nessun riavvio e impronte immutate a fine serie.
- **Verifica** di 71.391 semimosse legali con il [lettore condiviso](../../selezione/partite.mjs), di cui 6.684 di apertura. Per ciascuna delle 64.707 mosse fuori libro ho controllato la storia inviata al motore, il comando di ricerca, PVS, TT, risposta, posizione, incremento e orologi contro eventi e PGN. Residuo minimo osservato 222 ms. Colori scambiati e prefissi esatti in tutte le coppie. I 144 riepiloghi dell’arbitro concordano con i conteggi cumulativi e le cinque celle per coppia.
- **Finali** verificati sulla scacchiera, con 488 matti e 88 patte. Le patte comprendono 49 triplici ripetizioni, 25 casi di materiale insufficiente, 13 applicazioni della regola delle 50 mosse e uno stallo. Nessuna illegalità, crash, perdita per tempo, sostituzione o coppia incompleta. Registro degli errori vuoto e nessun avviso di anomalia.

## Protocollo e versioni

[Mandato c8bc839](https://github.com/mosca200/chess-engine/blob/c8bc8396048f2eb82204abf9e059c3f67a2fb06d/ORCHESTRATORE.md) · [Merge 1356338](https://github.com/mosca200/chess-engine/commit/1356338fce36c35589918d07d6fc3285770bf954) · [Preregistrazione 55b182a](https://github.com/mosca200/chess-engine/commit/55b182a096427d404e6caac25d06c4679be7a2d4) · [Piano](piano.json) · [Comandi](comandi.md) · [Preparazione](preparazione.log)

Ho creato `esperimenti/p04-04` dal commit del mandato su `origin/main`. Il merge senza avanzamento rapido ha incorporato [P04-03](https://github.com/mosca200/chess-engine/commit/7d3da6b0f10e9649154258d7e35f15510f2119e2) esclusivamente sul ramo sperimentale. Ho verificato il mandato rispetto a `c8bc839` e il resto dell’albero rispetto a `7d3da6b`. Il codice dei motori, i pesi, i test esistenti e gli archivi precedenti sono rimasti intatti.

| Ruolo | Commit o versione | SHA-256 dell’eseguibile |
|---|---|---|
| Candidato con il bonus | [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983) | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Riferimento senza bonus | [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7) | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |
| Arbitro fastchess | [v1.8.3-alpha](https://github.com/Disservin/fastchess/releases/tag/v1.8.3-alpha) | `a7aa6762058e1f699809e9f3d1a35b609e90dbb2c3dde32d99099d641780eb9b` |

Le impronte hanno permesso di riusare i tre eseguibili. L’[ambiente](congelamento.json) corrisponde a quello di P04-03, AMD Ryzen 7 5800X e Windows x64 10.0.26300. Il 29 dicembre 2026 ho congelato i file alle 19:56:22 UTC e registrato il commit alle 19:56:38 UTC, prima dell’avvio. La replica ha un proprio campione e un proprio verdetto. I risultati precedenti sono esclusi da tutti i conteggi.

### Calendario e separazione

[Calendario in PGN](aperture.pgn) · [Indice dettagliato](aperture.json) · [Controlli di separazione](separazione.json)

1. Ho letto le 3.865 righe dei [cinque TSV archiviati](../P04-02/fonte) del [catalogo Lichess 468fab6](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32). Le [chiavi di famiglia](../../selezione/famiglie.mjs) e il [confronto dei prefissi](../../conferma/aperture.mjs) sono quelli della conferma. La riga dichiarata deve essere il prefisso più lungo applicabile nell’intero catalogo. Ho escluso le 90 chiavi riservate da P02-02, pilota e intero libro P04-02, più le 12 di P04-03.
2. Dai 12 prefissi delle nove famiglie ho sviluppato a mano [90 varianti](../../conferma/replica/linee.mjs) con idee di sviluppo, lotta per il centro, fianchetto e sicurezza del re. Tre alternative del Bianco e tre risposte del Nero per variante danno 810 linee candidate. I tag `Prefix` e `Added` nel PGN distinguono le mosse originali e quelle aggiunte. L’indice conserva anche file, riga, ECO, nome, UCI, FEN e chiave di simmetria. Ho usato chess.js per la legalità, senza consultare motori o partite di prova.
3. Il [controllo storico](../../conferma/replica/storico.mjs) ricostruisce 120.216 gruppi di posizioni equivalenti da 16 fonti. Ai 65.240 della conferma, inclusi il calendario P04-02 completo e 16.000 continuazioni di addestramento, si aggiungono 1.114 gruppi nuovi dai prefissi e dalle radici di P04-03 e 53.862 dalle 63.081 mosse fuori libro. Il confronto include le posizioni finali delle partite. Per le [simmetrie](../../replica/simmetrie.mjs) contano tratto, arrocco e presa en passant legale, ignorando i contatori.
4. Il [generatore](../../conferma/replica/aperture.mjs) applica Fisher-Yates discendente con flusso Mulberry32 e seme 54004. Per ogni famiglia mescola il bacino, alterna i rami in ordine di primo incontro e rimescola le 32 linee idonee. Il ramo è definito dalle prime due semimosse dopo il prefisso più breve della famiglia. Seguono 32 blocchi da nove chiavi rimescolate, una linea per chiave, senza ripetizioni consecutive nemmeno fra blocchi.
5. Durante la selezione quattro radici sono state scartate per collisioni storiche, due Australian e due East Indian. Una Montevideo è stata scartata dal controllo sulle posizioni intermedie. Le 288 radici conservate sono legali, non terminali e distinte anche per trasposizione e simmetria. Nessuna coincide con lo storico o con la posizione intermedia di un’altra linea selezionata.

| Chiave | Prefissi scelti e numero di linee | Rami | Varianti prima delle ultime due semimosse |
|---|---|---:|---:|
| australiandefense | Australian Defense (32) | 10 | 10 |
| barnesdefense | Barnes Defense (32) | 10 | 10 |
| basqueopening | Basque Opening (32) | 10 | 10 |
| clemenzopening | Clemenz Opening (28) · Clemenz Opening: Spike Lee Gambit (4) | 8 | 10 |
| durasgambit | Duras Gambit (32) | 8 | 10 |
| eastindiandefense | East Indian Defense (32) | 10 | 10 |
| goldsmithdefense | Goldsmith Defense (28) · Goldsmith Defense: Picklepuss Defense (4) | 8 | 9 |
| montevideodefense | Montevideo Defense (32) | 10 | 10 |
| zukertortdefense | Zukertort Defense: Kingside Variation (16) · Zukertort Defense: Sicilian Knight Variation (16) | 10 | 10 |

Il calendario include 89 varianti distinte prima delle ultime due semimosse. Le lunghezze sono 10 semimosse per 91 linee, 12 per 163 e 14 per 34. Tocca sempre al Bianco all’uscita dal libro. Il candidato ha il Bianco nella prima partita della coppia e il Nero nella seconda. SHA-256 del calendario `3a2380299f1de163cb328ecc7ffecabf1f466178fb18b43cbb1e7e6de59d0ce5`.

### Una sola serie fissa

[Registro di esecuzione](serie.json) · [Acquisizione](acquisizione.log) · [Eventi](eventi.jsonl.gz) · [Traccia UCI](arbitro.log.gz) · [Uscita standard](stdout.log.gz) · [Errori](stderr.log.gz)

Il comando di P04-03 cambia solo nell’evento, con il nuovo calendario letto in ordine sequenziale. Primo motore Candidato, PVS su entrambi, un thread e TT di 120 MiB per motore. Due secondi iniziali più 20 ms per mossa per parte, una partita per volta. Nessuna aggiudicazione in base al punteggio. Il seme dell’arbitro resta 52602. L’evento iniziale riporta zero partite precedenti, nessuna ripresa e SPRT disattivato.

### Metodo di decisione

La [procedura preregistrata](../../conferma/replica/statistiche.mjs) usa il punteggio percentuale 100 × (vittorie + 0,5 × patte) / 576. Ogni estrazione include tutte le 64 partite della famiglia, con i due colori e tutte le ripetizioni. Un nuovo flusso [Mulberry32](../../banco/piano.mjs), seme 54044, genera 10.000 campioni di nove estrazioni con reinserimento. Gli indici partono da zero, nell’ordine della tabella dei prefissi fissato dal mandato. Per ciascuno si prende la parte intera di nove volte il numero casuale.

I due estremi al 95% sono i ranghi 250 e 9.750 dal più piccolo, contando da uno, senza interpolazione. Per conservare la precisione si ordinano interi in mezzi punti. A serie completa e valida un intervallo degenere è inconcludente. Altrimenti la replica è positiva per limite inferiore sopra il 50%, negativa per superiore sotto il 50%, inconcludente in tutti gli altri casi. Nessun arrotondamento entra nella decisione.

### Limiti

Le nove famiglie laterali hanno lo stesso peso indipendentemente da quanto compaiano nelle partite reali. Diverse linee condividono molte mosse. Il bootstrap mantiene insieme le 32 coppie di ogni famiglia, ma i gruppi sono soltanto nove e alcune strutture possono ripetersi fra famiglie. Il tratto iniziale fisso e la cadenza molto breve possono favorire specifici schemi di ricerca o di gestione del tempo. Il risultato riguarda i due eseguibili, il libro e la macchina indicati. Non permette di stimare il guadagno Elo a cadenze più lunghe. L’integrazione su `main` resta all’orchestratore.

## Verifica offline

La [prima elaborazione](ricalcolo.log) ha prodotto le tabelle, i due CSV, il dettaglio JSON, il grafico e le [19 impronte](SHA256SUMS). Il registro della serie conserva gli hash prima e dopo la compressione. Il PGN originale include la riga vuota finale dell’arbitro. Il [riscontro indipendente](riscontro.log) legge intestazioni e risultati dei PGN, implementa Mulberry32 con prodotti interi esatti e calcola i ranghi usando frequenze dei punteggi. Coincidono le schede di tutti i gruppi, i due colori, ognuno dei 10.000 campioni e il verdetto.

Per ripetere i controlli in lettura dalla radice con Node.js 24.19.0 e chess.js 1.4.0 già installato in `laboratorio/tattica`, conservare le terminazioni di riga originali.

```powershell
node --test ricerca/conferma/replica/aperture.test.mjs ricerca/conferma/replica/statistiche.test.mjs
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/replica/aperture.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/replica/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Ho eseguito questi controlli in un [clone pulito](offline.log) del [commit 5bbe537](https://github.com/mosca200/chess-engine/commit/5bbe537254345c3e9d1c7625cb66e8d24f527443) senza build, motori o arbitro. Ho copiato soltanto le dipendenze Node locali. I sette test comprendono la configurazione senza SPRT, la separazione, l’ordine delle famiglie, il ricampionamento, le soglie esatte, le serie incomplete e gli intervalli degeneri. Il ricalcolo ha riprodotto i file byte per byte e lasciato il clone pulito. Prima del gioco ho verificato anche che i moduli condivisi ricostruiscano ancora l’archivio P04-03.
