# AUTO-12 · Piano e guida del validatore

[Mandato in revisione 2](../../../incarichi/AUTO-12.md) · [Configurazione](../../auto12/config.json) · [Importazione](IMPORTAZIONE.md) · [Aperture](APERTURE.md) · [Misure e decisione](MISURE.md)

La prova principale è E contro A su 144 radici esterne allo studio. Si confrontano E e R su 96 delle stesse radici. Il confronto con i controlli riguarda soltanto E. Nessun aggiornamento del motore, dei pesi o del genitore. La prova non include addestramento.

## Congelamento

1. Il ramo parte dalla revisione `93c5c2e` del mandato. Il merge isolato `6e94154` incorpora la [consegna AUTO-11](../AUTO-11/RAPPORTO.md) `b8f12f7` con le sue tre generazioni complete. Il [manifesto](../AUTO-11/finalisti.json) e il suo archivio sono vincolati per impronta. Le genealogie attese e i numeri del collaudo G3 sono nella configurazione.
2. Prima del calcolo si registrano in Git codice, test, criteri e semi. Il comando `node ricerca/auto12/piano.mjs congela` della prima preparazione richiede quel ramo pulito e verifica i genitori del merge. Il [piano](piano.json) così registrato identifica la sessione tramite il proprio SHA-256.
3. Il calcolo include l'importazione, la ricostruzione delle classifiche, il collaudo storico, la preparazione, il torneo e la decisione. Prima della prima partita il banco registra in Git [modelli](modelli/), [tabella](strategie.json), [parità con C++20](parita.json), [aperture e riserve](aperture.json.gz), [flussi](coordinate.json), [calendario](calendario.json) e [ID comuni della primaria](comuni.json). L'ordine ruota fra le sette serie in quattro blocchi da 360 incontri. Ogni blocco contiene 24 radici comuni, una per famiglia, e 12 aggiuntive per E–A. Il ritorno inverte i colori. Le prime 96 radici coprono quattro giri delle 24 famiglie. Le 48 aggiuntive coprono gli ultimi due. Nessuna sostituzione in base agli esiti.

## Credito e scelte di controllo

Come in AUTO-10, T vale 262.144 nodi a turno proprio fuori libro. Il saldo individuale parte da zero e cresce di T meno i nodi effettivi anche per i turni riusati. C ha il limite ordinario. La scelta avviene al primo livello completo da 65.536 nodi inclusi a meno di T, con profondità minore di 128. L'estensione a 2T richiede almeno T di credito pregresso. Senza punto utile il limite resta ordinario. Un thread per ricerca, TT da 120 MiB reinizializzata, ponder spento, PVS sulla posizione vera.

[Il generatore](../../auto12/strategie.mjs) ricostruisce i 5.330 ingressi utili di studio di AUTO-03 e verifica le azioni di E ai bordi delle fasce di saldo in quote intere 0, 1, 2, 3 o più, inclusa la saturazione. Le colonne delle frequenze sono arresto, ordinaria ed estensione. Il confronto con C++20 considera 12 saldi per ciascuno dei sei modelli.

A ogni turno proprio dopo il libro, B1 e B2 sorteggiano con reinserimento. Si leggono i primi 16 bit dello SHA-256 di `JSON.stringify(["AUTO-12/B/v1",seme,replica,apertura,colore,turno,tentativo])` come intero senza segno in ordine di rete. Seme 22011 o 22012, replica B1 o B2, apertura e turno da 1, colore del controllo bianco o nero. Il tentativo parte da zero e aumenta per valori da 63.960 inclusi. Il resto modulo 5.330 dà l'indice da zero. Il saldo reale seleziona la colonna. I tre modelli costanti K0, K1 e K2 applicano l'azione richiesta, senza usare i segnali della posizione per decidere. Il registro conserva l'estrazione anche senza punto utile.

Dodici partite simultanee, riassegnazione immediata e una ricerca attiva per flusso. Il riuso verifica storia, posizione, opzioni, politica, modello, estrazione, saldo, eseguibile, pesi e comando. Una risposta è disponibile solo dopo il salvataggio della fonte. Si controllano anche ricerche distinte a parità di storia, azione effettiva e credito. Nessuna vittoria tecnica.

## Comandi dalla radice del progetto

Windows, Node 24.19.0 e chess.js 1.4.0 (`npm ci --prefix laboratorio/tattica` con le dipendenze del progetto). Per giocare o abilitare i test UCI occorrono i due eseguibili C++20 di AUTO-11 in `ricerca/build`, C.exe e motore.exe, con le impronte del piano. Il ricalcolo offline usa solo Node, chess.js e i file del ramo.

```powershell
$env:ANDREA_AUTO12_UCI='1'
node --test --test-reporter=spec ricerca/auto12/*.test.mjs ricerca/auto07/partite.test.mjs ricerca/auto06/serie.test.mjs
node ricerca/auto12/importa.mjs ricerca/runs/AUTO-11/finalisti.json --offline
node ricerca/auto12/avvia.mjs verifica ricerca/runs/AUTO-11/finalisti.json
```

I [32 test](test.log) includono manifesti sintetici, ripresa dopo interruzione, controlli delle aperture, tabella di A, calibrazione, ricampionamento, decisioni e rifiuto di archivi incoerenti. La verifica ricostruisce anche i PGN, i conti, i riusi, i sorteggi e il rapporto. Una prova conclusa rimane chiusa.

Per una nuova esportazione di sviluppo v1 sostituire il percorso. Lasciare accanto al manifesto il suo archivio completo con percorsi relativi. Il comando `esegui` comprende la preparazione. Il comando separato `prepara` consente di fermarsi prima del torneo.

```powershell
node ricerca/auto12/avvia.mjs prepara percorso/finalisti.json
node ricerca/auto12/avvia.mjs esegui percorso/finalisti.json
node ricerca/auto12/avvia.mjs verifica percorso/finalisti.json
```

Se non si specifica il percorso viene usato AUTO-11. Il manifesto ufficiale identifica sempre AUTO-12. Una diversa impronta genera una cartella separata `ricerca/runs/VAL-<prime 20 cifre SHA-256>`, senza commit automatici. In quel caso si controllano la coerenza interna dell'esportazione e le esclusioni aggiuntive del ciclo importato. I risultati restano separati. Un futuro ciclo non rende di nuovo inedite le aperture di questa campagna.

Il limite di 120 minuti reali cumulati comprende le riprese ed esclude sviluppo, compilazione, pause e redazione. Il banco riserva 30 secondi alla chiusura. Lo stato locale è in `%TEMP%/Andrea-AUTO-12-v1/sessione` o nella cartella analoga con il nome del ciclo. Per sospendere usare Ctrl+C e attendere la chiusura. Ripetere `esegui` con lo stesso manifesto per riprendere. Il programma controlla l'impronta del piano e conserva i prefissi sincronizzati. Al limite salva il parziale senza verdetto e senza riavvio. Solo dopo un'ulteriore autorizzazione esplicita per altro tempo il comando è `node ricerca/auto12/avvia.mjs riprendi percorso/finalisti.json`.

A prova completa `verdetto.json` usa lo schema `andrea.auto12.verdetto` v1. Riporta le impronte di manifesto e piano, finalisti, prove, differenze, intervalli, criteri booleani, esclusioni e controlli. [Il rapporto](../../auto12/rapporto.mjs) viene generato dallo stesso oggetto. Il collaudo G3 resta distinto dai confronti nuovi in tutti i passaggi.
