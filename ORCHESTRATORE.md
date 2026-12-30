# AUTO-04 · Andrea decide cosa imparare per due generazioni

**Sei lo sviluppatore. Implementa ed esegui un solo ciclo autonomo riprendibile, pubblica la consegna sul ramo sperimentale e fermati.** La domanda è se Andrea sappia riconoscere una debolezza nelle proprie partite, proporre modi diversi di correggerla, scegliere un discendente e usare ciò che ha imparato per migliorare ancora. Confronta le sue scelte con proposte casuali a pari risorse.

## Decisione su AUTO-03

[AUTO-03](https://github.com/mosca200/chess-engine/blob/a628bd6536b998b4d44704fb289561d5f2b2065a/ricerca/runs/AUTO-03/RAPPORTO.md) è concluso. A resta candidato da confermare. Ha ottenuto 53,5/96 contro C (55,73%) e 49/96 contro H (51,04%). Entrambi gli intervalli includono il 50%. Contro H ha speso il 17,92% di nodi in più per turno. Conserva A con i suoi pesi. **C resta il riferimento**. In questo ciclo tutti giocano a quota fissa per rendere confrontabili le generazioni.

Aggiornati da GitHub. Crea `esperimenti/auto-04` dal commit di questo mandato su `origin/main` in una copia pulita. Solo lì esegui `git merge --no-ff --no-edit a628bd6536b998b4d44704fb289561d5f2b2065a`. Verifica che il mandato resti invariato. Lavora in `ricerca/`. Preserva gli archivi, la stabile, Gioca C, Cute Chess e le partite personali.

## Un comando, due generazioni senza interventi

**G0 è C**. Verifica la Release di `e22deec7f97f349a35d3035d3a855d3a6123278e` e `--weights ricerca/runs/P03-01/C.pesi` contro le impronte del piano AUTO-03. Lascia disattivate le politiche di AUTO-02 e AUTO-03. Puoi riusare il formato e l’inferenza incrementale di AUTO-01, partendo dalla valutazione di C senza i vecchi pesi neurali. Nessun motore, giudizio o modello esterno.

Congela in Git prima delle misure il codice, i semi, i calendari con riserve, le risorse e le regole per generare, addestrare, scartare e selezionare le proposte. Definisci uno spazio limitato di modifiche all’apprendimento della valutazione. Lascia invariati ricerca, regole, protezioni e scelta PVS. Nessuna riscrittura automatica dei sorgenti. Le ipotesi concrete devono nascere dai dati. Verifica prima su due campioni sintetici con errori diversi che, a seme fisso, cambi anche ciò che Andrea propone di studiare.

Per ciascuna generazione `i = 1, 2` usa come genitore `G(i−1)` e ripeti questi passi.

1. **Gioca e diagnostica.** Genera 48 nuove partite del genitore contro sé stesso su 48 radici di sviluppo distinte. Usa entrambi i lati. Non duplicare una partita deterministica scambiando due copie identiche. Dalle storie, dai livelli completati, dalle previsioni e dai seguiti individua gruppi di errori ricorrenti. Registra frequenza, gravità e incertezza. Niente temi scacchistici, posizioni o correzioni scelti a mano.
2. **Formula due ipotesi diverse.** Per ciascuna indica quale errore dovrebbe diminuire e come verificarlo. Il programma sceglie sia quali esperienze approfondire sia come aggiornare il modello, per esempio come combinare esito e stime profonde o quanto conservare del genitore. Due semi diversi o due soglie della stessa graduatoria non bastano. Alla seconda generazione usa anche i progressi e le regressioni osservati nello sviluppo della prima per decidere cosa abbandonare, cambiare o approfondire.
3. **Costruisci il controllo.** Dallo stesso genitore genera altre due proposte con una distribuzione casuale prefissata sullo stesso spazio e campionamento uniforme delle esperienze ammissibili. Mantieni uguali dati disponibili, numero di esempi, ricerche, passi di ottimizzazione, capacità, semi di addestramento appaiati e selezione. Cambia solo il modo di proporre cosa e come studiare. Salva motivi, previsioni e scelte di entrambi i gruppi prima delle rianalisi. Il controllo misura il contributo congiunto di queste scelte in quel passaggio.
4. **Addestra e verifica.** Per proposta approfondisci 96 storie distinte. Confronta la giocata con una rivale generata da Andrea tra le mosse legali. Usa il genitore congelato, storia identica, TT indipendenti e 2.097.152 nodi per figlio salvo terminali e protezioni. Separa prove, stime e incertezza. Conserva anche regressioni e casi invariati. Riusa le ricerche identiche contabilizzandole per ogni proposta. Integra esempi ordinari delle partite di apprendimento. Evita che le partite lunghe dominino il campione. Addestra sulla RTX 3090, esporta e verifica parità e uso effettivo in C++20 su CPU. In partita nessun accesso a informazioni future, Python o giudizi aggiuntivi.
5. **Seleziona in partita.** Congela le quattro varianti. Ciascuna gioca contro il genitore sulle stesse 12 aperture di validazione a colori invertiti, 24 partite per variante. Misura anche se l’errore previsto diminuisce su dati di validazione comuni. Per ciascun gruppo scegli il miglior punteggio in partita con spareggio prefissato. Salva il vincitore autonomo Gi e quello casuale Ri. Solo Gi diventa il genitore sperimentale successivo. Se il migliore regredisce, registra il fallimento e cambia strategia al passo successivo. La discendenza è provvisoria. C resta sempre ripristinabile.

## Prova separata e verdetto automatico

Usa il catalogo locale e le estensioni legali riproducibili di AUTO-03. Scegli famiglie disgiunte per apprendimento e validazione fra quelle di sviluppo già note. Usa nuove radici in ogni fase e generazione. I risultati aggregati di validazione possono guidare la scelta successiva. Le relative posizioni restano fuori dall’addestramento. Escludi tutte le vecchie finali. Per la prova finale usa **48 aperture comuni di 12 famiglie inedite**, quattro per famiglia, escluse le 71 storiche e le 12 di AUTO-03. Controlla radici, prefissi, continuazioni, rianalisi, trasposizioni e simmetrie come in AUTO-03, includendo il suo torneo e il nuovo sviluppo. Sostituzioni solo da riserve prefissate prima di aprire la prova.

Dopo aver congelato in Git **G1, R1, G2 e R2**, gioca a colori invertiti su ciascuna apertura tutti e cinque i confronti. Nessun risultato finale può cambiare una scelta.

| Confronto | Domanda | Partite |
|---|---|---:|
| **G2 contro C** (misura primaria) | Il ciclo migliora il punto di partenza? | 96 |
| G1 contro C | Il primo passo migliora il punto di partenza? | 96 |
| G2 contro G1 | Il secondo passo migliora il genitore? | 96 |
| G1 contro R1 | Quanto vale la scelta autonoma al primo passo? | 96 |
| G2 contro R2 | Quanto vale la scelta autonoma al secondo passo? | 96 |

Riporta vittorie, patte, sconfitte, punti (½ per patta) e intervalli descrittivi al 95% da 10.000 ricampionamenti delle famiglie intere. Mantieni insieme colori e confronti. Misura il costo dei cinque modelli a parità di nodi su 60 storie di apprendimento prefissate, in isolamento e ordine bilanciato.

- Per conservare G2 come candidato, G1 deve superare il 50% contro C e G2 deve superarlo sia contro G1 sia contro C. Richiedi anche tutti i controlli superati e un tempo isolato di G2 al massimo del 10% superiore a C. Altrimenti ferma questa linea e conserva C.
- Valuta separatamente l’autonomia. Richiedi oltre il 50% contro Ri in entrambi i passaggi e limite inferiore sopra il 50% per l’intervallo non degenere della media dei due punteggi, calcolata in ogni ricampionamento comune. Altrimenti il vantaggio sul caso resta da dimostrare. Esplicita l’incertezza di ogni confronto. Nessuna promozione, stima Elo o conclusione a parità di tempo.

## Limiti e consegna

**768 partite complessive** fra 96 di apprendimento, 192 di validazione e 480 finali. Mantieni 12 partite simultanee con riassegnazione immediata finché resta coda in ogni fase. Verificalo dai registri. PVS iterativa, 262.144 nodi a turno fuori libro, un thread, TT da 120 MiB per motore, ponder spento, nessun orologio scacchistico o profondità fissa bassa. Nessuna vittoria tecnica.

**60 minuti reali cumulati** per dati, calcolo, addestramento, misure e partite. Escludi sviluppo, compilazione, pause e redazione. Prova arresto ordinato e ripresa atomica senza duplicati, cambi di seme o azzeramento del tempo. Al limite salva il parziale e il comando di ripresa, pubblica senza verdetto né riavvio automatico.

In `ricerca/runs/AUTO-04/` conserva piano, comando, decisioni automatiche e alternative scartate, genealogia, pesi, costi, PGN, registri e verifica offline. Nel `RAPPORTO.md` mostra una scelta di seconda generazione spiegata dai risultati della prima, un caso sfavorevole se presente e come ripristinare C. Distingui le decisioni prese da Andrea da quelle fissate nel codice. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-04`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto e il verdetto. Fermati senza modificare main o assegnare nuovi lavori.
