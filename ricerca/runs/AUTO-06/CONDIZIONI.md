# AUTO-06 · Piano dopo la misura del margine

Si accede a queste fasi solo con un margine di almeno **60 su 5.920** nello [studio](STUDIO.md). Si implementa ciascuna fase solo quando viene raggiunta e se ne congela il codice in Git prima della misura. Restano validi il comando unico e il limite cumulato di 40 minuti. Al limite si salva il parziale con il comando di ripresa, senza riavvio automatico né verdetto sulla fase incompleta.

## Apprendimento

Si usano soltanto le 5.920 storie di studio, con peso unitario. Un solo albero CART di regressione stima insieme i saldi di AlphaBeta e SogliaConferma rispetto a PVS. I segnali interi, in ordine, si ricavano dalla FEN prima della ricerca.

1. Numero di pedoni, cavalli, alfieri, torri e donne del lato al tratto, poi gli stessi cinque conteggi per l'altro lato.
2. Tratto (1 per il Bianco), contatore delle semimosse per la regola delle cinquanta mosse, diritti di arrocco del lato al tratto e dell'altro lato (1 corto, 2 lungo, 3 entrambi, 0 nessuno), presenza della casa en passant (0 o 1).

Si escludono ID, fonte, famiglia, esito, ricerche preliminari e dati delle alternative dagli ingressi. I dati della diagnosi e delle finali precedenti non orientano alcuna scelta.

A ogni nodo si provano i tagli `x ≤ t` su tutti i valori osservati con entrambi i figli di numerosità almeno pari al minimo. Si massimizza la riduzione della somma degli errori quadratici delle due uscite rispetto alle rispettive medie, senza regolarizzazione nel taglio. Si richiede un guadagno strettamente positivo. A parità prevalgono il primo segnale e poi la soglia minore. Si termina se manca un taglio valido o si raggiunge la profondità massima (radice a 0). In una foglia di N storie, ogni stima è la somma dei relativi saldi divisa per N + 32. Se la stima maggiore non supera la soglia di scelta si usa PVS, altrimenti si usa il metodo con stima maggiore e a parità AlphaBeta.

Si incrociano quattro profondità massime (1, 2, 3, 4), due minimi di foglia (40 e 120) e due soglie di scelta (0 e 0,01). Per ciascuna delle 16 configurazioni si esclude a rotazione una famiglia intera e si predice solo su quella. Si riportano saldi e frequenze fuori campione complessivi e per famiglia. A parità di saldo totale massimo prevalgono, nell'ordine, il maggiore fra i saldi peggiori di famiglia, la profondità minore, il minimo di foglia maggiore e la soglia maggiore. Si riaddestra una sola volta su tutto lo studio e si congela in Git la regola esportata prima della verifica.

## Verifica e costo

Sulle 1.760 storie delle due famiglie riservate si registrano prima dei nuovi giudizi tutte le scelte e si controlla la parità con il codice C++20. Si ripete il confronto appaiato dello studio, indicando guadagni e regressioni per modalità e famiglia. Date le frequenze complessive di scelta `fₘ` e i saldi fissi `Sₘ`, il saldo atteso del sorteggio indipendente è `Σ fₘ Sₘ`. Si prosegue soltanto con parità confermata, almeno due modalità usate e saldo totale strettamente superiore a ciascuno dei tre saldi fissi e all'atteso. Due famiglie offrono un filtro preliminare.

Sulle [120 storie prefissate](STUDIO.md), in isolamento, si alterna chi parte per primo, selettore completo sulle posizioni dispari ed esecuzione diretta della modalità già scelta sulle pari (60 per ordine). Si cronometra anche l'estrazione dei segnali, la decisione e il cambio di modalità nel percorso completo. Si richiede parità di nodi, livelli, visite e mossa a TT indipendenti, esclusi i tempi. Si chiude senza torneo se manca la parità o se il tempo totale del selettore supera 1,05 volte quello diretto.

## Torneo e decisione

Si usa [xorshift32](../../auto01/comune.mjs) con semi distinti. Si escludono le 105 famiglie già usate, si permutano con seme 16061 i nomi residui ordinati del catalogo locale e si prendono le prime otto famiglie capaci di fornire tre radici ciascuna con le [estensioni legali di AUTO-05](../../auto05/aperture.mjs). Si controllano storico, riserve, prefissi, continuazioni, rianalisi, trasposizioni e simmetrie fino ad AUTO-05 e sul nuovo sviluppo, anche fra le nuove radici. Le finali precedenti servono solo a escludere sovrapposizioni. Se il campione è irrealizzabile si documentano gli scarti e ci si ferma.

Si congelano in Git calendario e frequenze della verifica prima del gioco. Le stesse 24 aperture a colori invertiti danno 48 partite contro ciascuno dei tre metodi fissi e 48 contro il sorteggio, 192 in totale. Nel flusso di seme 16071 la partita del sorteggio di indice i (da 0 a 47 in ordine di calendario) usa le estrazioni i, i + 48, i + 96 e così via. A ogni turno fuori libro dell'avversario casuale si estrae di nuovo secondo le frequenze congelate nell'ordine PVS, AlphaBeta, SogliaConferma, indipendentemente dalla posizione e dall'ordine di esecuzione.

Una decisione per turno sulla CPU in C++20 senza Python, una ricerca dalla radice con C a 262.144 nodi fuori libro, un thread, TT da 120 MiB per motore, ponder spento, senza orologio o profondità fissa bassa. Si tengono 12 partite simultanee con riassegnazione immediata finché resta coda. Si verificano i registri senza attribuire vittorie tecniche.

Per ogni confronto si riportano vittorie, patte, sconfitte e punti del selettore. Con seme 16081 si ricampionano 10.000 volte otto famiglie con reinserimento, usando la stessa estrazione per tutti i confronti e mantenendo intatte le coppie. Si ricalcola ogni volta anche la misura primaria, il minimo dei tre punteggi contro i fissi. Gli intervalli descrittivi al 95% usano i percentili 2,5 e 97,5, indicando se comprendono il 50%. Si conserva solo come candidato da confermare se il minimo osservato e il punteggio contro il sorteggio superano entrambi il 50% senza anomalie. Nessuna promozione, stima Elo o conclusione a parità di tempo.
