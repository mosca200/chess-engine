# Istruzioni dell’orchestratore

**Incarico attivo `T03-03` · Il risparmio della conferma si ripete su 960 posizioni nuove?**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. **Esegui una sola replica a profondità 4 con il motore invariato.** Cambia il campione. Mantieni fissi i metodi, la profondità e il criterio di decisione.

## Riesame di T03-02

Approvo la [consegna e0cf428](https://github.com/mosca200/chess-engine/commit/e0cf4288832bb07e155dcabf8f8004ee9c0e6a80) e autorizzo la replica. Il [rapporto](ricerca/runs/20261223T224025893Z-T03-02-d4/risultati.md) documenta 2.880 ricerche complete e 3.840 confronti per livello senza divergenze di mossa. Rispetto a Soglia, la conferma ha risparmiato 40.441 visite al quarto livello (−1,1006%, IC 95% da −2,2231% a −0,0336%). Il tempo esterno totale fino a d4 è sceso dello 0,7073%.

Il risultato supera il criterio stabilito, ma il costo aumenta in 186 FEN su 320. Anche quando la conferma alza il minimo della favorita, solo 82 casi su 207 risparmiano visite. **SogliaConferma rimane disattivata.** La nuova prova deve chiarire quanto sia ripetibile il vantaggio e quanto spazio esista per un futuro selettore.

## Avvio e perimetro

1. Controlla lo stato di Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’incarico attivo è cambiato, segnala il cambio e fermati. Aggiorna la copia preservando il lavoro locale. Se `T03-03` è già consegnato, restituisci il link al commit e i risultati. Altrimenti riprendi dalla prima verifica aperta.
2. Leggi [STATO.md](ricerca/STATO.md), [le istruzioni di misura](ricerca/README.md), il [piano](PROMPT_ALGORITMO.md) e il [campionamento del pilota](laboratorio/tattica/misura-sfida.mjs). Questo incarico autorizza solo la replica descritta qui.
3. Mantieni `ricerca/src/`, configurazione del motore e parametri di ricerca identici a `e0cf428`. Verifica i sorgenti contro Git e registra hash del binario e della suite Release superata. Riutilizza la build verificata se corrisponde, altrimenti ricompila e ripeti la suite. Sono ammesse modifiche agli strumenti di campionamento, verifica e misura e alla loro documentazione in `ricerca/`. Conserva la riproducibilità degli archivi precedenti. Nessuna nuova euristica, addestramento o modifica ai valori predefiniti.

## Congela il campione prima delle misure

- Seleziona **480 problemi brevi e 480 lunghi** dal database di problemi Lichess con gli stessi criteri tattici del pilota. Richiedi `middlegame`, almeno uno fra `advantage` e `crushing`, assenza di `mate`, 4 semimosse nel campo originale per le brevi o almeno 6 per le lunghe. Applica la prima mossa del file, verifica la legalità della sequenza e usa la posizione dopo la prima mossa, con almeno dieci pezzi e due mosse legali. Passa al motore solo la FEN.
- Ricostruisci l’elenco dei **1.760 problemi storici** dai registri del laboratorio, comprese le 320 FEN di sviluppo. Ricava gli identificativi delle partite dal frammento originale. Escludi problemi, partite e posizioni già usati. Nel nuovo campione una sola radice per partita. Elimina anche trasposizioni e simmetrie che preservano le regole, confrontando i primi quattro campi della FEN normalizzata. Registra colori al tratto, famiglie di apertura se disponibili, esclusioni e controlli di sovrapposizione.
- Parti da `laboratorio/lichess-inizio.zst`. Se insufficiente, usa un prefisso più ampio della [stessa fonte pubblica](https://database.lichess.org/#puzzles) in una cartella separata, senza sovrascrivere il frammento storico. Leggi solo righe complete. Fissa come bacino le prime 32.768 righe di dati del prefisso ampliato, estendendolo per blocchi di altrettante righe solo se mancano casi idonei. Registra fonte, licenza, data, dimensione e hash. Conserva i dati necessari a ricostruire l’estrazione senza dipendere da futuri aggiornamenti della fonte.
- Ordina i candidati per ID, applica una permutazione riproducibile con seme `30303` e prendi i primi casi idonei fino alle due quote. Prima di avviare le ricerche salva il manifesto con ID, partita, gruppo, FEN, calendario e hash. Controlla le mosse legali con il generatore indipendente già usato. Non scegliere o sostituire posizioni in base a risultati, tempi o attivazione della conferma. Se la fonte è inaccessibile e mancano casi, conserva il campione disponibile e indica il limite. Una prova parziale non vale come replica completa.

## Protocollo congelato

Riprendi T03-02 con `Soglia`, `SogliaConferma` e `PVS`. Un solo eseguibile, un thread, TT da 120 MiB con generazione nuova per ricerca, riscaldamento fuori campione e `go depth 4`. Tre repliche appaiate per posizione e metodo con rotazione bilanciata come in T03-02, seme `20261223`. Sono previste **8.640 ricerche cronometrate** e **1.920 tracce separate** dei due metodi a soglia. Misura da `go` a `bestmove`, includendo selezione e conferma, senza scritture su disco nell’intervallo.

Verifica la riproducibilità dei conteggi. A ogni livello richiedi stessa mossa dei tre metodi e punteggio PVS contenuto nei due intervalli. Fino a d3 i metodi a soglia devono avere stessi nodi e limiti. A d4 controlla il prefisso comune fino all’intervento, l’intero livello quando manca e il saldo `C − Q − V` quando avviene. Conserva le anomalie e i casi incompleti. Se emerge un difetto del motore, isola la posizione e documentalo senza cambiare il candidato durante la replica.

## Decisione fissata prima della raccolta

**Misura primaria sulle sole 960 nuove FEN.** Per ciascuna conta una volta le visite aggiuntive d4, pari al cumulativo d4 meno il cumulativo d3. Includi anche le posizioni senza conferma. Calcola `100 × (Σ SogliaConferma − Σ Soglia) / Σ Soglia`. Replica l’intervallo percentile al 95% di T03-02 con 10.000 ricampionamenti appaiati per FEN, seme `123456789`, ricalcolando il rapporto delle somme. Tieni separati tutti i risultati storici.

- Considera replicato il risparmio in visite se l’intero intervallo è sotto zero. Se include zero l’esito è inconcludente, se è sopra zero c’è un aggravio.
- Raccomanda di proseguire con questa variante solo a campione completo, con controlli superati, risparmio replicato e tempo esterno totale fino a d4 non superiore a Soglia. Riporta a parte l’incertezza del tempo totale relativo, ricampionando FEN con le tre repliche appaiate insieme. Distingui il segno osservato dall’evidenza di un vantaggio temporale.
- Riporta nodi cumulativi, tempi appaiati, mediana, p95, confronto con PVS, conteggi di miglioramenti, parità e peggioramenti, risultati per lunghezza, costi delle conferme riuscite e fallite e i due casi estremi. Nessuna conclusione sulla forza di gioco.

**Margine per l’autoapprendimento.** Come sola diagnosi calcola `Σ min(visite d4 Soglia, visite d4 SogliaConferma)`, scegliendo a posteriori il metodo meno costoso in ciascuna FEN. Confronta questo totale con entrambi i metodi fissi e PVS. È il miglior costo teorico per questa singola scelta binaria con previsione perfetta e gratuita. Sul vecchio campione si potevano risparmiare al massimo 87.528 visite rispetto a Soglia, contro 291.256 di distacco da PVS. Verifica se sul nuovo campione anche una scelta perfetta lascerebbe un divario. Non usare dati futuri nella ricerca.

## Consegna su Git

Documenta comandi riproducibili, configurazione, tempi, limiti e decisione. Conserva manifesto, misure grezze compresse, tracce, dati appaiati e rapporto in `ricerca/runs/<id>/`. Verifica che il riepilogo sia ricostruibile dai file archiviati. Aggiorna `ricerca/STATO.md`. Anche un risultato negativo o inconcludente è utile.

Crea un commit con `T03-03` e i soli file pertinenti. Lascia `ORCHESTRATORE.md` al direttore. Pubblica su `origin/main` senza forzare né sovrascrivere modifiche altrui. Verifica il commit remoto e restituisci il link con una breve sintesi. Se il push è impedito indica il motivo e dove si trova il lavoro.

**Fermati per il riesame.**
