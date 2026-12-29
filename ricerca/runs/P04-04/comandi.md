# P04-04 · Comandi e disegno della replica

## Prima del gioco

Il ramo è stato preparato in un clone separato alla revisione `c8bc8396048f2eb82204abf9e059c3f67a2fb06d` di `origin/main`. Ho controllato il mandato byte per byte e la coincidenza del resto dell’albero con P04-03 subito dopo il merge. Ho riusato Node.js 24.19.0, chess.js 1.4.0 e, dopo verifica SHA-256, le copie locali del candidato, del riferimento e di fastchess in `ricerca/.tools`. Il [piano](piano.json) identifica la macchina, i parametri e gli eseguibili.

```powershell
git fetch origin
git show origin/main:ORCHESTRATORE.md
git switch --no-track -c esperimenti/p04-04 origin/main
git merge --no-ff --no-edit 7d3da6b0f10e9649154258d7e35f15510f2119e2
git diff --exit-code origin/main -- ORCHESTRATORE.md
git diff --exit-code 7d3da6b0f10e9649154258d7e35f15510f2119e2 -- . ':(exclude)ORCHESTRATORE.md'
node --test ricerca/conferma/aperture.test.mjs ricerca/conferma/statistiche.test.mjs
node ricerca/conferma/rapporto.mjs verifica
node --test ricerca/conferma/replica/aperture.test.mjs ricerca/conferma/replica/statistiche.test.mjs
node ricerca/conferma/replica/aperture.mjs congela
node ricerca/conferma/replica/aperture.mjs verifica
```

I primi due comandi Node verificano la compatibilità degli strumenti condivisi con la conferma precedente. La nuova analisi usa esclusivamente le partite della replica. Le prove impiegano dati sintetici per i punteggi ed esaminano il calendario prima del gioco. Il comando di congelamento produce libro, indice, verifica di separazione, ambiente e impronte una sola volta. Il piano, le fonti della procedura, le prove e i file congelati vengono registrati in Git prima della prima partita.

## Calendario

I [cinque TSV di Lichess](../P04-02/fonte) archiviati alla revisione [468fab6](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32) forniscono i prefissi. I file sono verificati con le impronte del piano. Le [chiavi di famiglia](../../selezione/famiglie.mjs) e il titolo derivano dal prefisso più lungo presente nel catalogo completo. L’indice conserva file, riga inclusa l’intestazione, ECO, nome, mosse del prefisso e mosse aggiunte. Nel PGN i tag `Prefix` e `Added` distinguono le due parti.

Le [continuazioni](../../conferma/replica/linee.mjs) sono costruite a mano e verificate con chess.js. I rami si diversificano prima dell’ultima mossa per colore. Il [generatore](../../conferma/replica/aperture.mjs) usa il flusso Mulberry32 della conferma con seme 54004 per linee e ordine delle famiglie. Nessuna valutazione di motore, partita di prova o selezione sui risultati. Il confronto con le [posizioni storiche](../../conferma/replica/storico.mjs) estende tutte le esclusioni della conferma ai prefissi, alle radici e alle posizioni giocate in P04-03. Si applicano le simmetrie del banco anche alle continuazioni di addestramento e alle posizioni intermedie delle nuove linee.

## Unica acquisizione

Comando storico riservato al commit di congelamento. Su un archivio già acquisito usare soltanto le verifiche offline.

```powershell
node ricerca/conferma/replica/gioca.mjs acquisisci
```

Riga di comando di fastchess eseguita da `ricerca/.tools` con argomenti separati, nuovo libro sequenziale e nessuna regola di arresto per punteggio.

```text
fastchess-windows-x86-64/fastchess.exe -engine cmd=candidato.exe name=Candidato -engine cmd=riferimento.exe name=Riferimento -each tc=2+0.02 option.SearchMode=PVS option.ProfileSearch=Off option.TraceQuestions=false option.ReuseDefense=false -rounds 288 -games 2 -concurrency 1 -openings file=aperture.pgn format=pgn order=sequential -srand 52602 -pgnout file=partite.pgn append=false timeleft=true -log file=arbitro.log level=trace append=false engine=true -events file=eventi.jsonl -site Locale -event P04-04 -report penta=true -ratinginterval 2 -autosaveinterval 0
```

## Decisione prefissata

La verifica tecnica precede ogni conclusione. Per una serie completa e valida di 576 partite si applica il [calcolo preregistrato](../../conferma/replica/statistiche.mjs). Con un nuovo flusso Mulberry32 del banco, seme 54044, si generano 10.000 campioni da 9 estrazioni di famiglia con reinserimento. Gli indici partono da zero, nell’ordine del mandato.

```text
australiandefense barnesdefense basqueopening clemenzopening durasgambit eastindiandefense goldsmithdefense montevideodefense zukertortdefense
```

Ogni indice è la parte intera di 9 volte il successivo numero casuale in [0, 1). Si sommano tutte le 64 partite della famiglia per ogni estrazione, ripetizioni incluse. Si ordinano i totali in mezzi punti interi e si prendono il 250° e il 9.750° dal più piccolo. La percentuale è 100 × (vittorie + 0,5 × patte) / 576. Decisione senza arrotondare. Intervallo degenere inconcludente. Altrimenti positiva soltanto con limite inferiore sopra il 50%, negativa soltanto con limite superiore sotto il 50%, inconcludente negli altri casi.

## Ricalcolo in lettura dopo l’acquisizione

La prima elaborazione dei dati usa `node ricerca/conferma/replica/rapporto.mjs crea`. Su un clone della consegna senza build o motori, con chess.js installato e terminazioni di riga originali, usare dalla radice i seguenti comandi.

```powershell
node --test ricerca/conferma/replica/aperture.test.mjs ricerca/conferma/replica/statistiche.test.mjs
node ricerca/conferma/replica/aperture.mjs verifica
node ricerca/conferma/replica/rapporto.mjs verifica
```
