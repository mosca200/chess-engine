# P02-06 · Bonus per i pedoni passati

**Variante tecnicamente ammissibile al riesame.** A visite fisse l’aumento del tempo totale è **+0,1164%** rispetto al limite del 10%. La suite Release è superata. Le 64 coppie sono valide, con zero mosse illegali, arresti anomali o sconfitte per tempo. Il candidato ha ottenuto **70,5 punti su 128**. L’intervallo al 95% comprende il 50%, perciò il pilota lascia aperta la questione della forza di gioco.

[Diagnosi per budget e per posizione](diagnosi.md) · [Risultati delle 64 coppie](pilota.md) · [PGN](partite.pgn) · [Ricalcolo](#ricalcolo-e-materiali)

## Costo e scelte

Ognuno dei due binari ha eseguito 800 ricerche da 65.536 nodi effettivi, quindi **52.428.800 nodi** in totale. Il costo è 100 × (38.568.062.600 / 38.523.210.400 − 1) sui nanosecondi complessivi da go a bestmove. Nel primo giro è −0,003%, nel secondo +0,236%. La misura comprende i cambi dell’albero di ricerca dovuti al nuovo punteggio. Il costo della sola funzione di valutazione non è isolato.

| Budget | Profondità media R / C | Mosse diverse su 800 | Accordi Lichess R / C su 400 | Sforamenti R / C |
|---|---:|---:|---:|---:|
| 65.536 nodi | 5,200 / 5,183 | 68 | 354 / 352 | — |
| 50 ms | 5,149 / 5,147 | 79 | 354 / 352 | 1 / 0 |
| 200 ms | 6,296 / 6,295 | 68 | 356 / 358 | 0 / 0 |

R indica il riferimento, C il candidato. Nessuna riserva. Il riferimento ha impiegato **51,5742 ms** su `0jqvD` nel secondo giro a 50 ms, giocando `b3b7` a profondità 4 dopo 26.483 nodi. La misura resta nel campione. Lo sforamento esterno è distinto da una perdita per tempo in partita.

### Le undici radici con errori comuni

A 50 ms il candidato cambia mossa rispetto al riferimento in 9 coppie su 22, su cinque radici. Concorda con la mossa del giudice storico 6 volte contro 1 del riferimento. A 200 ms gli accordi sono 16 contro 12. Il [dettaglio delle undici radici](diagnosi.md#undici-radici-con-errori-comuni-a-50-ms-in-p02-02) conserva entrambi i giri e tutti i budget.

Su `0PU3m` il candidato sceglie `g4h4` e il riferimento `a7a5` in entrambi i giri a 65.536 nodi e a 50 ms. A 200 ms entrambi giocano `g4h4`. La cattura elimina il pedone bianco in h4. Il pedone nero in h5 si trova sulla sua quarta traversa e il pedone bianco g5 è alla pari. Il passato nero ha così diritto a 5 cp. La mossa è coerente con l’ipotesi e con la prima risposta Lichess. La valutazione cambia in molte foglie, perciò questa osservazione non individua la causa unica della vecchia scelta.

Su `0Vkwc` entrambi restano su `g5e6` a tutti i budget, mentre la risposta tattica è `a1e1`. Su `O-Alekhine_Defense-7` a 200 ms il candidato si discosta dal giudice storico con `f1e2` e il riferimento concorda con `c4d5`. Il campione diagnostico contiene esempi in entrambe le direzioni.

## Affidabilità e variabilità del pilota

| Dal lato del candidato | Vittorie | Patte | Sconfitte | Punti | Percentuale |
|---|---:|---:|---:|---:|---:|
| Bianco | 25 | 13 | 26 | 31,5 / 64 | 49,219% |
| Nero | 35 | 8 | 21 | 39 / 64 | 60,938% |
| Totale | **60** | **21** | **47** | **70,5 / 128** | **55,078%** |

**IC 95% per famiglia da 47,656% a 61,719%.** Le coppie con 0, 0,5, 1, 1,5 e 2 punti sono rispettivamente **5, 8, 34, 3 e 14**. Deviazione standard campionaria di 0,579 punti su 2 per coppia. La serie è durata 642,386 s. La lunghezza media è 122,516 semimosse, con deviazione standard 47,454. I tempi delle singole partite sono riportati nel [riepilogo del pilota](pilota.md).

Ho rigiocato 15.682 semimosse dei PGN con chess.js e confrontato le 13.890 fuori libro con le mosse, gli orologi e i comandi dei due processi. PVS e TT da 120 MiB risultano in tutti i totali UCI. Gli orologi iniziali riportati da fastchess sono 2.020 ms per parte, incluso l’incremento. Ogni aggiornamento torna al millisecondo. Residuo minimo 234 ms. Nessun avviso dell’arbitro, nessun riavvio, nessuna partita mancante. I finali verificati sono 107 matti, 16 triplici ripetizioni e 5 patte per materiale insufficiente.

## Ipotesi e implementazione

[Mandato 28f18a8](https://github.com/mosca200/chess-engine/blob/28f18a817c1ba72a51f621e8f53ace0002f7e94d/ORCHESTRATORE.md) · [Piano 00bd684](https://github.com/mosca200/chess-engine/commit/00bd684b44cd70760d6b1ae875a4e01386fc3e39) · [Valutatore 9bc4f69](https://github.com/mosca200/chess-engine/commit/9bc4f69db6931cc0d437d26dfbd332000f4e2195) · [Test e strumenti 16121a2](https://github.com/mosca200/chess-engine/commit/16121a2855bcef5df1ad4a587dcd6f9849e903e6) · [Congelamento aaa0120](https://github.com/mosca200/chess-engine/commit/aaa012077eacf1030fc87ff8320ef669ccb5983a)

L’ipotesi è che valorizzare un pedone passato in base all’avanzamento possa cambiare alcune decisioni. Il [piano](piano.json) e il [libro di sviluppo](aperture.pgn) sono entrati in Git prima del codice. Il solo intervento di produzione è in [evaluate](../../src/engine/evaluation.cpp). I pesi preesistenti restano identici.

Durante la scansione della scacchiera il valutatore raccoglie due maschere locali dei pedoni. Per ogni colore marca come ostacoli i pedoni di entrambi i colori sulla colonna e, spostando lateralmente la sola maschera avversaria, quelli nemici sulle adiacenti. Le maschere dei bordi impediscono che a e h diventino adiacenti. La propagazione verso la propria base per 1, 2 e 4 traverse copre la colonna a partire dall’ostacolo. Lo spostamento finale di una traversa esclude l’ostacolo stesso. Così un pedone alla pari o dietro non blocca il bonus e un pedone proprio più avanti esclude quello arretrato.

| Traversa dal proprio lato | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---:|---:|---:|---:|---:|---:|
| Bonus in cp | 0 | 0 | 5 | 15 | 30 | 60 |

Il contributo dei Bianchi meno quello dei Neri precede il cambio di segno per il tratto e la saturazione a ±28.000 cp. Nessuno stato aggiunto alla scacchiera. Ricerca, ordinamento e protocollo invariati.

### Test e attesa cambiata

I [test Release](../../tests/modules/evaluation.cpp) usano una copia indipendente della formula precedente e delta espliciti. Sono passati **93 confronti mirati** e **20.945 confronti differenziali** con un oracolo che esplora le altre case per ciascun pedone. Coprono colori, turni, traverse, colonne esterne, doppi e tripli, ostacoli, parità, pezzi, promozione, sottopromozione, en passant e ripristino. Tre alberi a profondità 3 includono la radice tattica `0PU3m`.

La [prima suite](suite-iniziale/verifica.json) si è fermata in [minimax](suite-iniziale/minimax.log) su `8/8/5k2/8/8/2P5/3K4/8 w - - 0 1`. Il caso storico richiedeva che il tentativo di confermare la spinta fallisse. Con il bonus la graduatoria cambia a d4.

| Mossa | Formula precedente | Con bonus | Esempio di linea a d4 |
|---|---:|---:|---|
| c3c4 | 123 | 137 | Prima c3c4 f6f5 d2d3 f5e5. Ora c3c4 f6f5 c4c5 f5e4 |
| d2d3 | 130 | 130 | d2d3 f6f5 d3d4 f5e6 |

Nella nuova linea il pedone in c5 beneficia di 15 cp su un valore base di 122 cp. Lo scarto rispetto ai 123 originari è di 14 cp perché cambia anche la continuazione. Sulla linea del re il pedone rimane in terza. Prima la soglia 124 riceveva 123, ora la soglia 129 riceve 136, un limite inferiore compatibile con il valore completo 137. Si vedano la [traccia precedente](regressione.log) e il [minimax aggiornato](suite/minimax.log).

Ho conservato la posizione originale e aggiunto il caso con il re bianco in c2 anziché d2. Qui la conferma di `c3c4` a 130 riceve 129 e la favorita di d3 viene superata da `c2d3` a d4. I [controlli minimax](../../tests/minimax.cpp) verificano entrambi i casi con e senza TT e riuso. I [test degli arresti](../../tests/controllo.cpp) esercitano anche il caso negativo prima, durante e al termine della domanda, verificando la decisione completa precedente e il ripristino.

La [suite finale](suite/verifica.json) ha superato tutti i gruppi, inclusi 676 confronti minimax senza differenze e 90 ricerche UCI con 13 prove di stop. Il motore candidato conserva lo stesso hash della prima build. Sono cambiati solo i test dopo il primo fallimento.

### Ambiente e misure

[Riferimento](riferimento.json) ricompilato in un clone separato a [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7). [Candidato](suite/build.json) compilato con la stessa toolchain. Windows x64 10.0.26300, Ryzen 7 5800X, 16 processori logici, Node.js 24.19.0, chess.js 1.4.0, Clang e LLD 23.1.8, Ninja 1.13.2, CMake 4.5.2, Release C++20 con `-O3 -DNDEBUG`. [Impronte e ambiente](congelamento.json) registrati prima delle misure.

| File | SHA-256 |
|---|---|
| Riferimento | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |
| Candidato | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Archivio fastchess | `e4c66cceec4122d0638022da55e6841487a1dd9a4819685893749dbd7c645033` |
| fastchess.exe | `a7aa6762058e1f699809e9f3d1a35b609e90dbb2c3dde32d99099d641780eb9b` |

La [sessione UCI](../../banco/sessione.mjs) misura il tempo esterno in ns dall’invio di `go` alla ricezione di `bestmove`. Una sola ricerca alla volta, un thread, TT da 120 MiB per binario, PVS, tracce, profilo e riuso difese spenti. Prima di ogni ricerca `ucinewgame` e barriera UCI. Due posizioni esterne di riscaldamento per binario. Il [calendario](calendario.json), seme 52601, alterna l’ordine iniziale in ciascuno strato di gruppo e colore e lo inverte nella seconda replica. Tre blocchi di 1.600 ricerche a 65.536 nodi, 50 ms e 200 ms. Nessuna taratura dopo la misura.

Le [400 radici](../20261229T164709580Z-P02-02/campione.json) provengono dallo sviluppo precedente. Per i mediogiochi si parte dall’inizio della partita. Per le tattiche si dispone della FEN e della prima mossa, con ripetizioni antecedenti ignote. La prima risposta Lichess entra solo nel ricalcolo. Un cambio di mossa da solo non indica un miglioramento. I confronti a tempo e i casi già conosciuti sono esclusivamente diagnostici.

### Protocollo del pilota

Il libro contiene 64 linee legali di 14 semimosse in 16 famiglie di quattro. [Verifica delle aperture](../../passati/aperture.mjs) con chess.js, chiavi finali normalizzate senza contatori, nessuna trasposizione fra le linee o sui prefissi storici controllati. Sono incluse tutte le 204 linee preparate e le 250 varianti del piano P02-02. Le aperture sono riservate allo sviluppo.

[fastchess v1.8.3-alpha](https://github.com/Disservin/fastchess/releases/tag/v1.8.3-alpha) proviene dall’[archivio ufficiale](https://github.com/Disservin/fastchess/releases/expanded_assets/v1.8.3-alpha) verificato prima dell’estrazione. [Manuale della versione](https://github.com/Disservin/fastchess/blob/v1.8.3-alpha/man.md). Una serie, due partite per linea a colori scambiati in ordine sequenziale, seme 52602, una partita per volta. Per giocatore 2 secondi più 20 ms per mossa. Nessun ponder, tablebase, aggiudicazione da punteggio o arresto statistico. Nessuna sostituzione. Comando completo in [pilota.json](pilota.json).

Punteggio dal lato candidato con mezzo punto per patta. Il ricampionamento prende con reinserimento 16 famiglie intere in ciascuna delle 10.000 estrazioni, mantenendo unite le aperture e le due partite di ogni coppia. Ordine ASCII, Mulberry32 del banco con seme 52603, IC percentile ai ranghi 250 e 9.750. Le deviazioni standard descrittive usano il denominatore n − 1. Il pilota misura costo, affidabilità e variabilità. La decisione su `main` resta all’orchestratore.

## Ricalcolo e materiali

Dalla radice del ramo, con le dipendenze della [guida](../../README.md#p02-06--bonus-per-i-pedoni-passati) già disponibili, eseguire i comandi seguenti.

```powershell
node --test ricerca/passati/test.mjs
node ricerca/passati/rapporto.mjs verifica
```

Il [controllo in clone separato](offline.log) non richiede eseguibili né rete. [SHA256SUMS](SHA256SUMS) copre i dati della prova e i derivati numerici. Il controllo rilegge le due suite e verifica la coerenza dei registri, senza rieseguire la compilazione. Per ripetere i test C++ seguire la procedura standard nella guida con un nuovo ID.

- [Build](compilazioni.log), [prima suite e confronto con la formula precedente](regressione.log), [suite finale](suite.log), [verifica dell’arbitro](strumenti.log), [congelamento e acquisizione](acquisizione.log). Nei comandi `<strumenti>` indica la directory della toolchain condivisa. La build di riferimento è in un clone `old` affiancato a quello di lavoro.
- [Misure](misure.json) e [grezzi JSONL gzip](misure.jsonl.gz). Ogni ricerca contiene chiave, richiesta completa, linee UCI, ns esterni e riepilogo. Il [CSV](ricerche.csv) contiene solo le 4.800 ricerche misurate, nell’ordine di acquisizione.
- [Partite PGN](partite.pgn) con orologi, [eventi](eventi.jsonl.gz), [traccia dell’arbitro](arbitro.log.gz), [uscita standard](stdout.log.gz) ed [errori standard](stderr.log.gz). Le etichette Candidato e Riferimento identificano gli eseguibili perché entrambi annunciano `Ricerca 0.1`. I risultati per singola partita, il punteggio di ogni coppia e le misure non arrotondate sono in [risultati.json](risultati.json).

I comandi di acquisizione sotto riportati documentano la campagna già conclusa. L’arbitro e le copie dei motori restano fuori da Git. I dati della suite sono archiviati in `suite-iniziale` e `suite` con i rispettivi ID originali nei registri.

```text
node ricerca/passati/congela.mjs ../old/ricerca <strumenti>
node ricerca/passati/misure.mjs acquisisci
node ricerca/passati/pilota.mjs acquisisci
node ricerca/passati/rapporto.mjs crea
```
