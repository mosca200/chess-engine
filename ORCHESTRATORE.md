# P03-01-SEL · Selezione dei pesi appresi da Andrea

**Sei lo sviluppatore. Esegui una sola selezione indipendente del candidato C contro la stabile S, pubblica la consegna e fermati.** Verifica se il vantaggio si ripresenta su nuove aperture a parità di nodi, con un costo di ricerca accettabile. Mantieni **8 partite simultanee e 262.144 nodi per mossa**. Nessun nuovo addestramento.

Il [pilota P03-01](https://github.com/mosca200/chess-engine/blob/591137377cafbe327f837578e6be278737a27a27/ricerca/runs/P03-01/RAPPORTO.md) ha superato il riesame tecnico. C ha ridotto la perdita di validazione da 0,85271 a 0,84314 e ottenuto 232,5 punti su 400. La prova riguarda l’insieme dei pesi. Riparti da zero nel conteggio della selezione.

## Versioni congelate

Aggiornati da GitHub e crea `esperimenti/p03-01-sel` da `origin/main` al commit di questo mandato in una copia pulita. Solo sul ramo sperimentale esegui `git merge --no-ff --no-edit 591137377cafbe327f837578e6be278737a27a27`. Verifica che il mandato resti invariato. Lavora in `ricerca/`. Conserva intatti sorgenti del motore, pesi, prove e archivi precedenti, partite private e installazioni di Cute Chess.

| Ruolo | Origine e avvio | SHA-256 |
|---|---|---|
| S | Release di `5fc9244b7bf9d40b176607ae7f0535885868d572`, senza argomenti | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| C | Release di `e22deec7f97f349a35d3035d3a855d3a6123278e`, con `--weights` e percorso di C.pesi | `d5d4ed8a905aa7880971511073658fb32201de6c7ddd5c0abc24a4b6c861231e` |
| C.pesi | `ricerca/runs/P03-01/C.pesi` con valori `5 3 3 17 -2 4 200` | `7d588cea368c925e809f662477608fb7e14b47f6b29cb202f02c06f2e6959a3e` |

Verifica file, argomenti e identità dei processi effettivamente usati. Se necessario ricompila in copie separate con la toolchain del pilota. Avvia la prova solo con le impronte indicate. Usa un manifesto e un’area locale non sincronizzata propri. L’eventuale ricalcolo storico di P03-01 richiede il suo checkout perché il piano include il vecchio mandato.

## Piano e costo

Prima delle misure congela in Git codice degli strumenti, ambiente, comandi, controlli, regole di arresto, impronte, campione di costo e calendario completo. Riusa l’arbitro UCI di P03-01 e il calcolo pentanomiale già verificato in [P04-02](ricerca/selezione/sprt.mjs). Mantieni PVS, un thread e TT da 120 MiB per motore, ponder, profilo, tracce sperimentali e riuso delle difese spenti. Storico completo da inizio partita. **Solo `go nodes 262144` per ogni ricerca**, senza orologio scacchistico o profondità imposta. Conserva le protezioni interne.

Misura prima il costo **sulle stesse 100 posizioni**, in isolamento, una ricerca alla volta. In `campione-1.json.gz` di P03-01 prendi per ogni famiglia le prime dieci partite per ID e il sesto esempio di ciascuna. Ricostruisci la storia fino a `ply` e verifica la FEN. Dopo riscaldamento uguale e separato, alterna S-C-C-S e C-S-S-C da una posizione all’altra, stato pulito a ogni ricerca. Misura con orologio monotono da invio di `go` a ricezione di `bestmove` senza scritture sincrone nel tratto. Riporta tempi, nodi effettivi e profondità. Il costo relativo è `somma tempi C / somma tempi S − 1`. Oltre **+10%**, chiudi con esito «costo eccessivo» e consegna senza giocare. Queste posizioni servono soltanto a misurare il costo.

## Aperture della selezione

- Prepara **320 coppie** in 20 famiglie da 16 aperture, diverse da tutte le 35 famiglie di P03-01. Usa il [catalogo locale](ricerca/conferma/aperture.mjs), la [normalizzazione](ricerca/selezione/famiglie.mjs) e le [simmetrie ammesse](ricerca/replica/simmetrie.mjs). Ammetti estensioni legali riproducibili di prefissi. Verifica la famiglia tramite il prefisso di catalogo più lungo, documenta fonte e mosse aggiunte. Varia i rami. Nessuna scelta in base a valutazioni o esiti.
- Escludi radici terminali, con una sola mossa, duplicate, trasposte, equivalenti o presenti nei prefissi di altre linee selezionate. Escludi anche le posizioni del calendario e delle riserve di P03-01, prefissi inclusi, e **tutte le continuazioni delle 1.000 partite**. Confronta le orbite delle radici con tali insiemi, conservando i normali prefissi comuni tra aperture. Registra gli scarti e verifica la separazione prima di giocare.
- Ordina con Mulberry32, seme `53102`. In ogni giro mescola le 20 famiglie e preleva una linea per famiglia senza ripetizioni. Fissa gli ID prima del via. C ha il Bianco nella prima partita di ogni coppia e il Nero nella seconda.

## Un solo test sequenziale

Mantieni **8 partite in gioco contemporaneamente** finché restano coppie da assegnare. Ogni flusso prende la prima coppia libera in ordine di ID, ne gioca le due partite di seguito e passa subito alla successiva. Niente barriere tra gruppi di otto. Conserva i log in memoria durante il gioco e salvali fuori dal percorso di risposta. Riusa i controlli del pilota su comandi, colori, nodi, storia, legalità, patte, matti e PGN. Nessun taglio di lunghezza o aggiudicazione anticipata.

1. Calcola il rapporto logaritmico di verosimiglianza (LLR) dal lato C con lo [SPRT pentanomiale](ricerca/selezione/sprt.mjs) di P04-02. Ipotesi logistiche 0 e +30 Elo, rischi nominali 5% per lato. Sono ipotesi di selezione. Usa i cinque conteggi da 0 a 2 punti per coppia in passi di mezzo punto.
2. **Decidi in ordine di calendario**, mai in ordine di arrivo. Aggiorna il LLR una coppia alla volta sul prefisso consecutivo completo, senza saltare ID. Alla prima soglia raggiunta prima degli arrotondamenti blocca nuove assegnazioni. LLR ≥ ln(19) dà selezione positiva, LLR ≤ −ln(19) negativa. Senza soglia entro la coppia 320, esito inconcludente.
3. Completa le coppie già assegnate. Conserva e controlla tutte le partite oltre la prima soglia e riportale a parte, senza includerle nella decisione. **Massimo assoluto 640 partite**, incluse quelle oltre soglia. Nessuna estensione o seconda serie. Verifica su casi controllati il completamento fuori ordine e il primo attraversamento anche se più coppie diventano disponibili insieme.
4. Salva atomicamente i progressi per ID e consenti la ripresa della stessa sessione senza doppioni, con pesi, calendario e decisione invariati. In caso di illegalità, crash, blocco, coppia irrecuperabile o incoerenza dei dati ferma il banco, conserva la diagnosi e segnala la prova come tecnicamente non valida. Nessun risultato d’ufficio o sostituzione selettiva.

## Consegna

In `ricerca/runs/P03-01-SEL/` salva piano, calendario, comandi, riscontro di costo, PGN, registri compressi, controlli e ricalcolo offline della prima soglia dai PGN. Nel `RAPPORTO.md` indica esito, vittorie, patte, sconfitte, punti per colore e famiglia, pentanomiale, andamento del LLR, coppie valide per la decisione e ulteriori coppie concluse. Documenta durata, sovrapposizione effettiva di otto partite, nodi e profondità completata per versione (P10, mediana, P90), arresti anticipati e limiti dovuti alle famiglie correlate.

Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/p03-01-sel`** senza forzare, anche se il risultato è sfavorevole. Verifica il commit remoto e restituisci il link al rapporto, il costo e il verdetto. **Nessuna stima Elo, promozione, modifica di main o avvio di altre prove.**
