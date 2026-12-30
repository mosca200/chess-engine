# AUTO-05 · Andrea accumula esperienza e decide quando cambiare

**Sei lo sviluppatore. Implementa ed esegui un solo esperimento autonomo di sei cicli. Pubblica la consegna sul ramo sperimentale e fermati.** La domanda è se Andrea riesca a trasformare ciò che scopre in miglioramenti sulle partite nuove, conservando l’esperienza anche quando scarta un aggiornamento.

## Decisione su AUTO-04

[AUTO-04](https://github.com/mosca200/chess-engine/blob/b1909f64607ed7be635c9b52234edab4d5bca5a5/ricerca/runs/AUTO-04/RAPPORTO.md) è chiuso. G1 ha ottenuto il 38,02% contro C, G2 il 45,31% contro C e il 46,35% contro G1. Media contro i controlli casuali 47,14%. Ferma quella linea e conserva C.

Dal riesame dei pesi e delle storie emerge un divario. Le quattro proposte autonome riducono del 24–26% l’errore quadratico medio sul proprio gruppo e bersaglio nello studio. In validazione lo aumentano tutte, dall’1,25% al 17,33%. Le rianalisi trovano invece una rivale stimata migliore in 21 richieste autonome su 384 contro 5 su 384 casuali, contando le richieste di ciascuna proposta. Sono stime del genitore. Vale la pena verificare separatamente la capacità di trovare problemi e quella di risolverli fuori campione.

Aggiornati da GitHub. Crea `esperimenti/auto-05` dal commit di questo mandato su `origin/main` in una copia pulita. Solo lì esegui `git merge --no-ff --no-edit b1909f64607ed7be635c9b52234edab4d5bca5a5`. Verifica che il mandato resti invariato. Lavora in `ricerca/`. Preserva gli archivi, la stabile, Gioca C, Cute Chess e le partite personali.

## Due percorsi indipendenti da C

Verifica la Release C di `e22deec7f97f349a35d3035d3a855d3a6123278e` con `--weights ricerca/runs/P03-01/C.pesi` contro il piano AUTO-04. Entrambi i percorsi partono da C senza altre reti. Congela ricerca, regole e protezioni. Mantieni spente le politiche di AUTO-02 e AUTO-03. Nessun motore o valutazione esterna.

- **D** decide quali problemi approfondire e come imparare. Dalle esperienze accumulate stima quali modifiche potrebbero ridurre l’errore su partite nuove. Genera ipotesi verificabili, esplora anche alternative incerte e aggiorna le proprie previsioni dai successi e dai fallimenti di tutte le proposte. Lascia al programma la scelta dei gruppi di esperienze, dei segnali da apprendere e dell’entità della correzione. Evita un calendario di ricette, temi scacchistici imposti o modifiche manuali fra i cicli.
- **R** campiona uniformemente le storie ammissibili e sorteggia le proposte con distribuzione prefissata sullo stesso spazio. Applica la stessa procedura di addestramento, verifica e accettazione. Stessi limiti di dati, capacità, nodi, passi, varianti e partite. Appaia semi di ottimizzazione e aperture. Ognuno conserva i propri pesi e la propria memoria. Dopo la prima divergenza il confronto riguarda i due percorsi completi.

Un solo comando senza interventi. Prima delle misure congela in Git codice, semi, spazio delle modifiche, criteri, risorse, calendari e riserve. Nessuna riscrittura automatica dei sorgenti. Verifica su dati sintetici che, a osservazioni correnti e seme identici, esperienze precedenti diverse possano cambiare le proposte di D. In ogni ciclo registra anche cosa proporrebbe senza il riscontro dei cicli passati, a parità di dati e pesi, senza addestrare varianti aggiuntive.

## Ripeti sei volte per ciascun percorso

1. **Raccogli esperienza.** Il genitore attuale gioca contro sé stesso su 40 nuove aperture di studio distribuite fra le otto famiglie di apprendimento di AUTO-04. Una partita per radice, entrambi i lati. Conserva una memoria cumulativa di storie, previsioni, esiti e rianalisi con origine e versione. Usa esempi nuovi e precedenti, anche dopo un rifiuto. Bilancia le partite, elimina i duplicati e distingui le stime dei diversi genitori.
2. **Studia.** Scegli 128 storie distinte del nuovo studio per percorso. Salva prima delle rianalisi le scelte, le motivazioni e le previsioni. Confronta la giocata con una rivale legale generata dal programma usando il genitore congelato, storia identica, TT indipendenti e 2.097.152 nodi per figlio salvo terminali e protezioni. Distingui prove, stime, casi neutri e incerti come in AUTO-04. Conta anche le regressioni.
3. **Proponi e addestra.** Genera quattro aggiornamenti diversi della valutazione per percorso, entro lo stesso spazio limitato. Congela le ipotesi prima dell’addestramento. Definisci come limitare il sovradattamento e la perdita di capacità precedenti. Per scegliere quando interrompere l’addestramento usa solo lo studio, separando eventuali campioni interni per partite intere. Addestra sulla RTX 3090, esporta e congela le otto varianti prima del controllo. Verifica parità e uso effettivo in C++20 sulla CPU. Nessun dato futuro disponibile in gioco.
4. **Misura il trasferimento.** Per percorso usa 12 nuove partite del genitore contro sé stesso, su quattro famiglie di controllo estranee allo studio, tre partite per famiglia. Confronta tutte le varianti e il genitore sulle medesime posizioni. Usa la media dei due errori quadratici di AUTO-04, rispetto alla previsione PVS dopo quattro semimosse e all’esito, prima per partita e poi per famiglia. Fissa campionamento e spareggi nel piano iniziale. Scegli il minimo fra le quattro varianti. Riporta anche la variazione rispetto al genitore nello studio e nel controllo.
5. **Decidi in partita.** La variante scelta sfida il genitore su altre 16 aperture a colori invertiti, 32 partite su quattro famiglie distinte da studio e controllo, quattro aperture per famiglia. Gioca anche se il primo controllo è negativo. Accetta la variante come genitore sperimentale solo se ha ridotto strettamente l’errore di controllo e supera 16/32 in partita senza anomalie. Altrimenti conserva il genitore. In entrambi i casi salva il riscontro aggregato per le scelte successive. Solo le posizioni di studio possono alimentare l’addestramento.

Completa i sei cicli anche in presenza di rifiuti. Distingui tentativi e cambi effettivi di genitore. Non accettare come nuovo un modello già presente nella propria genealogia. Riusa partite o ricerche identiche contabilizzandole per entrambi, senza contare una copia come osservazione indipendente o reinvestire il risparmio. Non scegliere retroattivamente il ciclo migliore.

## Una prova separata

Usa il catalogo locale e le estensioni legali riproducibili di AUTO-04. Per lo sviluppo scegli famiglie già note, con radici nuove a ogni fase e ciclo. Escludi i dati delle vecchie finali. Applica le esclusioni storiche di AUTO-04 estese a tutte le sue partite, riserve e rianalisi. Verifica radici, prefissi, continuazioni, trasposizioni e simmetrie anche rispetto al nuovo sviluppo. Sostituzioni solo con riserve prefissate prima della prova.

Congela in Git gli ultimi genitori accettati D e R, oppure C se invariati, e il predecessore immediato P dell’ultimo D accettato. Usa **50 aperture comuni in 10 famiglie inedite**, cinque per famiglia, escluse le 95 già usate. Gioca 100 partite per confronto a colori invertiti.

- **D contro C** misura il progresso complessivo ed è la prova primaria.
- **D contro P** verifica l’ultimo passaggio se D è cambiato.
- **D contro R** confronta i percorsi. **R contro C** misura il progresso del controllo.

Evita confronti fra modelli identici e ripetizioni dello stesso confronto. Documenta le coincidenze. Se entrambi restano C, chiudi con esito negativo senza aprire la prova finale. Nessun aggiornamento dalle finali. Riporta vittorie, patte, sconfitte, punti e intervalli descrittivi al 95% da 10.000 ricampionamenti comuni per famiglia, con colori e confronti intatti. Misura il tempo isolato dei modelli su 60 storie comuni di studio prefissate a pari nodi e ordine bilanciato.

Conserva D come candidato solo con almeno due aggiornamenti accettati, oltre il 50% sia contro C sia contro P, tempo isolato entro +10% su C e controlli superati. Segnala separatamente un vantaggio sul controllo solo se D è cambiato e il limite inferiore dell’intervallo non degenere di D contro R supera il 50%. Un solo percorso per metodo limita la generalizzazione. Nessuna promozione, stima Elo o conclusione a parità di tempo.

## Limiti e consegna

Al massimo **1.408 partite** incluse 1.008 di sviluppo. PVS iterativa, 262.144 nodi a turno fuori libro, un thread, TT da 120 MiB per motore, ponder spento, nessun orologio scacchistico o profondità fissa bassa. Mantieni 12 partite simultanee con riassegnazione immediata finché resta coda. Verifica la simultaneità dai registri. Nessuna vittoria tecnica.

**120 minuti reali cumulati** inclusi dati, calcolo, addestramento, controlli e partite. Escludi sviluppo, compilazione, pause e redazione. Prova arresto ordinato e ripresa atomica con memoria, pesi, semi, partite e cronometro invariati. Al limite salva il parziale e il comando di ripresa, pubblica senza verdetto né riavvio automatico.

In `ricerca/runs/AUTO-05/` conserva piano, comando, genealogia, memoria, ipotesi, decisioni, pesi, costi, PGN, registri e verifica offline. Nel `RAPPORTO.md` mostra per ciclo cosa Andrea ha cambiato grazie all’esperienza, cosa ha scartato e come ripristinare C. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-05`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto e il verdetto. Fermati senza modificare main o assegnare nuovi lavori.
