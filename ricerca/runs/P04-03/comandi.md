# P04-03 · Comandi e disegno della conferma

## Prima della serie

Il ramo è stato preparato in un clone separato alla revisione `260376cb510d63832a05069031d4cd43828d7eae` di `origin/main`. Ho controllato che il merge conservasse il mandato byte per byte e che tutto il resto coincidesse con la consegna P04-02. Ho riusato Node.js 24.19.0, chess.js 1.4.0 e, dopo verifica SHA-256, le copie locali del candidato, del riferimento e di fastchess del pilota in `ricerca/.tools`. Il [piano](piano.json) identifica la macchina, i parametri e gli eseguibili.

```powershell
git fetch origin
git show origin/main:ORCHESTRATORE.md
git switch --no-track -c esperimenti/p04-03 origin/main
git merge --no-ff --no-edit d7a6240fe0bc29857e6c28421fcbb14e2e3616b6
git diff --exit-code origin/main -- ORCHESTRATORE.md
git diff --exit-code d7a6240fe0bc29857e6c28421fcbb14e2e3616b6 -- . ':(exclude)ORCHESTRATORE.md'
node --test ricerca/selezione/sprt.test.mjs ricerca/selezione/test.mjs
node ricerca/selezione/rapporto.mjs verifica
node --test ricerca/conferma/aperture.test.mjs ricerca/conferma/statistiche.test.mjs
node ricerca/conferma/aperture.mjs congela
node ricerca/conferma/aperture.mjs verifica
```

I primi due comandi Node verificano soltanto la compatibilità del lettore condiviso con l’archivio precedente. I nuovi test utilizzano serie sintetiche ed esaminano il calendario. Il comando di congelamento produce libro, indice, verifica di separazione, ambiente e impronte una sola volta. Il piano, le fonti della procedura, le prove e i file congelati devono essere registrati in un commit sul ramo prima del gioco.

## Calendario

Il [catalogo Lichess](../P04-02/fonte) archiviato alla revisione [468fab6](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32) fornisce soltanto i prefissi. I file TSV sono verificati con le impronte del piano. Le [chiavi di famiglia](../../selezione/famiglie.mjs) e il titolo sono quelli del prefisso più lungo presente nel catalogo completo. L’indice conserva file, riga inclusa l’intestazione, ECO, nome, mosse del prefisso e mosse aggiunte. Nel PGN i tag `Prefix` e `Added` distinguono le due parti.

Le [continuazioni](../../conferma/linee.mjs) sono costruite a mano con alternative di apertura e verificate con chess.js. La [selezione](../../conferma/aperture.mjs) non usa valutazioni o risultati. Il confronto con le [posizioni storiche](../../conferma/storico.mjs) utilizza le simmetrie del banco anche per le continuazioni di addestramento. L'ordine di estrazione, la priorità ai diversi rami e i filtri sono fissati nel piano. Il seme 54003 si applica al solo calendario.

## Unica acquisizione

Comando storico riservato al commit di congelamento. Su un archivio già acquisito usare soltanto le verifiche offline.

```powershell
node ricerca/conferma/gioca.mjs acquisisci
```

Riga di comando di fastchess eseguita da `ricerca/.tools` con argomenti separati, libro sequenziale e nessuna regola di arresto per punteggio.

```text
fastchess-windows-x86-64/fastchess.exe -engine cmd=candidato.exe name=Candidato -engine cmd=riferimento.exe name=Riferimento -each tc=2+0.02 option.SearchMode=PVS option.ProfileSearch=Off option.TraceQuestions=false option.ReuseDefense=false -rounds 288 -games 2 -concurrency 1 -openings file=aperture.pgn format=pgn order=sequential -srand 52602 -pgnout file=partite.pgn append=false timeleft=true -log file=arbitro.log level=trace append=false engine=true -events file=eventi.jsonl -site Locale -event P04-03 -report penta=true -ratinginterval 2 -autosaveinterval 0
```

## Decisione prefissata

La verifica tecnica precede ogni conclusione. Per una serie completa e valida di 576 partite si applica il [calcolo preregistrato](../../conferma/statistiche.mjs). Con un nuovo flusso Mulberry32 del banco, seme 54033, si effettuano 10.000 campioni da 12 estrazioni di famiglia con reinserimento. L’ordine iniziale ASCII da indice zero è il seguente.

```text
anderssensopening canardopening carrdefense dorydefense gunderamdefense laskersimulspecial lemmingdefense palefaceattack saragossaopening valenciaopening wadedefense waredefense
```

Ogni indice è la parte intera di 12 volte il successivo numero casuale in [0, 1). Si sommano tutte le 48 partite di ciascuna famiglia per ogni estrazione, ripetizioni incluse. Si ordinano i totali in mezzi punti interi e si prendono il 250° e il 9.750° dal più piccolo. La percentuale è 100 × (vittorie + 0,5 × patte) / 576. Decisione senza arrotondare. Intervallo degenere inconcludente. Altrimenti positiva soltanto con limite inferiore sopra il 50%, negativa soltanto con limite superiore sotto il 50%, inconcludente negli altri casi.

## Ricalcolo in lettura dopo l’acquisizione

La prima elaborazione dei dati usa `node ricerca/conferma/rapporto.mjs crea`. Su un clone della consegna, senza build o motori, con chess.js installato e terminazioni di riga originali, usare dalla radice i seguenti comandi.

```powershell
node --test ricerca/conferma/aperture.test.mjs ricerca/conferma/statistiche.test.mjs
node ricerca/conferma/aperture.mjs verifica
node ricerca/conferma/rapporto.mjs verifica
```
