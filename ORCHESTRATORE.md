# AUTO-07 · Imparare a confrontare due mosse

**Sei lo sviluppatore. Esegui una sola prova breve e riprendibile.** Andrea può migliorare in partita se dalle proprie rianalisi impara quanto una mossa sia preferibile all’altra? Il programma deve costruire le coppie, addestrare due varianti e applicare da solo la regola di candidatura.

## Decisione su AUTO-06

[AUTO-06](https://github.com/mosca200/chess-engine/blob/2ca5e1e2f635565239130215195511f973e49410/ricerca/runs/AUTO-06/RAPPORTO.md) è chiuso. L’88,4% della riduzione dell’errore riguarda posizioni in cui la mossa resta uguale. Nei 748 cambi il giudice stima 48 guadagni e 44 regressioni. Il selettore fra ricerche ha un margine retrospettivo di 12 su 5.920, sotto i 60 richiesti. Il saldo +28 di SogliaConferma è esplorativo. Nessuna prova in partita. Conserva C con PVS come riferimento.

Aggiornati da GitHub. Crea `esperimenti/auto-07` da questo mandato su `origin/main` in una copia pulita. Solo lì esegui `git merge --no-ff --no-edit 2ca5e1e2f635565239130215195511f973e49410`. Controlla che il mandato resti invariato. Lavora in `ricerca/`, senza modificare il motore, i vecchi archivi, la stabile, Gioca C, Cute Chess o le partite personali. Riusa i banchi AUTO-05 e AUTO-06. Verifica le impronte di codice, binari, dati e pesi.

## Un solo cambiamento nell’apprendimento

Congela in Git protocollo, codice, semi, partizioni, calendario con riserve e regole di decisione prima delle nuove misure. Nessuna finale passata per apprendere o scegliere. Niente giudizi esterni, ritocchi manuali o tentativi aggiuntivi dopo aver visto i risultati.

1. **Esempi di studio.** Usa le rianalisi di C in `AUTO-05/ciclo{1,2}/DR/confronti.json.gz` e `ciclo{3,4,5}/D/confronti.json.gz` e le divergenze in `AUTO-06/studio/giudizi.json.gz`. Ricostruisci storia, radice e due figli distinti. Una coppia per storia, contando una volta i riusi. Mantieni i due figli entrambi stabili, senza prova, con 2.097.152 nodi ciascuno e valore assoluto sotto 28.001 cp. Includi i quasi pareggi. Prima di controllare le sovrapposizioni mi aspetto 634 + 224 = 858 coppie in otto famiglie. Verifica duplicati, trasposizioni e simmetrie fra partizioni. Documenta ogni esclusione.
2. **Due reti gemelle.** Parti da C con correzione iniziale nulla, architettura residuale, formato e addestramento deterministico di AUTO-05. Stessi pesi iniziali, seme, coppie equiponderate, ottimizzatore, 120 passi e penalità di deriva in entrambi i casi. La rete riceve soltanto la posizione del singolo figlio. Escludi identità del metodo, ordine di proposta, mossa giocata, esito e informazioni future dagli ingressi.
3. **Obiettivo.** Per ciascun figlio usa la probabilità prevista dalla valutazione statica corretta e quella bersaglio del giudizio profondo, entrambe dalla parte di chi muove alla radice. Applica la sigmoide di AUTO-05 con scala 180, verificando il segno anche col Nero. Siano `e1, e2` gli errori previsione meno bersaglio. La variante **P** minimizza `((e1-e2)/2)^2`. Il controllo **V** minimizza `(e1^2+e2^2)/2`. Aggiungi la stessa penalità media sui due figli. Verifica che la perdita di V a parità di previsioni equivalga a quella di P più `((e1+e2)/2)^2`. Prova lo scambio dei figli e la parità fra rete esportata e C++20. Congela entrambe le reti prima dei riscontri.

## Dalla preferenza alla partita

- **Preferenza statica.** Usa come diagnosi retrospettiva le coppie di AUTO-06 in D1–D6 e R6 con esattamente due figli e gli stessi filtri. Confronta C, P e V sull’errore del divario e sull’ordine per scarti profondi di almeno 40 cp. Conta separatamente correzioni, regressioni e parità. Questi dati sono già stati osservati. Tienili fuori dallo studio.
- **Mossa dopo la ricerca.** Sulle 1.760 storie di verifica di AUTO-03 escluse dallo studio di AUTO-06 confronta C, P e V in PVS a quota uguale, storia completa e TT indipendente. Nelle divergenze giudica ogni figlio distinto una volta con C-PVS e il protocollo profondo di AUTO-06. Riporta i tre confronti diretti, cambi, guadagni, regressioni, neutri e incerti per famiglia. Il giudice condivide i limiti di C. Le due diagnosi non scelgono le reti né decidono se giocare.
- **Prova primaria.** Gioca P contro C e P contro V sulle stesse 48 aperture, colori invertiti, 96 partite per confronto, 192 totali. Usa il calendario pilota qui sotto.
- **Decisione automatica.** Riporta vittorie, patte, sconfitte, punti e minimo dei due punteggi percentuali di P. Intervalli descrittivi al 95% da 10.000 ricampionamenti comuni per famiglia con coppie intatte, ricalcolando anche il minimo. Solo con entrambi i punteggi sopra il 50% e nessuna anomalia conserva P come candidato da confermare. Segnala se gli intervalli includono il pareggio. Un solo seme limita la conclusione. Nessuna promozione, stima Elo o affermazione a tempo uguale.

## Calendario pilota

Restano solo nove famiglie inedite nel catalogo corto. Riservale a una conferma. Per questa prova usa **24 famiglie già note con due radici nuove ciascuna**, esterne allo studio e alle diagnosi. Prendi otto famiglie da ciascun calendario finale di AUTO-03, AUTO-04 e AUTO-05, in ordine ASCII fra le ammissibili. Usa solo i nomi delle famiglie e l’indice delle posizioni da escludere. Genera radici e riserve dal catalogo locale con le estensioni legali di AUTO-05. Controlla radici, prefissi, continuazioni, rianalisi, trasposizioni e simmetrie rispetto allo storico fino ad AUTO-06 e al nuovo sviluppo. Nessuna scelta basata sui risultati. Documenta eventuali impossibilità e il limite delle famiglie già viste.

## Limiti e consegna

Un comando, **40 minuti reali cumulati** inclusi dati, addestramento, misure e partite. Escludi sviluppo, compilazione, pause e redazione. Ripresa verificata senza duplicati. Al limite salva il parziale e il comando di ripresa, senza riavvio automatico né verdetto sulle fasi incomplete.

Un thread e TT da 120 MiB per motore, ponder spento, 262.144 nodi a turno fuori libro, nessun orologio scacchistico o profondità fissa bassa. Dodici partite simultanee con riassegnazione immediata finché resta coda. Verifica dai registri e nessuna vittoria tecnica.

In `ricerca/runs/AUTO-07/` conserva piano, comando, esempi tracciabili, pesi, costi, registri e ricalcolo offline. In `RAPPORTO.md` distingui ciò che il motore ha imparato sulle preferenze, sulle mosse e in partita. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-07`** senza forzare. Verifica il commit remoto e restituisci link al rapporto e verdetto. Fermati senza modificare main o assegnare nuovi lavori.
