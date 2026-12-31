# AUTO-08 · Evolvere una strategia con i punti delle partite

**Sei lo sviluppatore. Esegui un unico esperimento riprendibile.** Andrea deve generare strategie, provarle in partita e decidere quali conservare. Vogliamo sapere se modificare una strategia selezionata porta più vantaggio che proporre ogni volta strategie nuove a parità di prove.

## Decisione su AUTO-07

[AUTO-07](https://github.com/mosca200/chess-engine/blob/492be8f43a9938d63263e69070b882b39c01dd8c/ricerca/runs/AUTO-07/RAPPORTO.md) è chiuso. P contro C ottiene 42, 43 e 36,5 punti su 96. Nessun seme supera entrambi gli avversari. Nelle 106 coppie diagnostiche con scarto profondo di almeno 40 cp, il ricalcolo esplorativo mostra un aumento dell’errore sul divario del 4,10–5,29% rispetto a C. Si conserva C-PVS. In questa prova i punti giocati guidano la selezione. Nessun giudizio profondo, correzione di pesi o obiettivo di previsione.

Aggiornati da GitHub. Crea `esperimenti/auto-08` dal commit di questo mandato su `origin/main` in una copia pulita. Solo lì incorpora AUTO-07 con `git merge --no-ff --no-edit 492be8f43a9938d63263e69070b882b39c01dd8c`. Controlla che il mandato resti invariato. Lavora in `ricerca/`. Preserva motore, archivi precedenti, stabile, Gioca C, Cute Chess e partite personali. Verifica le impronte di binari, modello A e pesi C.

## Che cosa può decidere Andrea

Una strategia è un piccolo albero binario che sceglie **prima di ogni turno** una sola modalità. Il banco consulta l’albero e avvia una sola ricerca dalla radice. Riusa i tre metodi congelati con gli stessi pesi C.

- **C** usa PVS a quota fissa.
- **S** usa SogliaConferma a quota fissa. Il suo +28 in [AUTO-06](https://github.com/mosca200/chess-engine/blob/2ca5e1e2f635565239130215195511f973e49410/ricerca/runs/AUTO-06/RAPPORTO.md) è una stima interna.
- **A** usa PVS con l’allocatore appreso di [AUTO-03](https://github.com/mosca200/chess-engine/blob/a628bd6536b998b4d44704fb289561d5f2b2065a/ricerca/runs/AUTO-03/RAPPORTO.md), modello e regole originali. Può risparmiare o reinvestire nodi nel corso della partita. L’allocatore opera solo in PVS.

Ogni giocatore parte da zero e riceve 262.144 nodi a ogni proprio turno fuori libro. Registra credito prima e dopo, nodi effettivi e scelta. Il credito resta personale nella stessa partita anche cambiando modalità. C e S possono spendere al massimo la quota ordinaria, A fino a 524.288 solo con credito sufficiente. Ricostruisci e verifica ogni saldo come in AUTO-03. Vietati prestiti, ricerche preliminari, accesso alle alternative e trasferimenti tra partite.

Alberi con al massimo tre nodi di decisione. Segnali numerici semplici ricavabili dalla scacchiera, dalla storia già giocata e dal credito disponibile. Escludi identificativi, nome dell’avversario, famiglia, libro, esito e dati futuri. Il programma sceglie quali segnali usare, le soglie e le foglie. Nessuna specializzazione assegnata a mano. Usa un interprete deterministico C++20 verificabile offline, separato dai motori. Registra la strategia in un formato dati caricabile senza ricompilare.

## Tre generazioni e un controllo

Prima delle misure congela in Git codice, semi, segnali, grammatica, distribuzioni, mutazioni, deduplicazione, regole di parità e arresto, calendari e riserve. Un solo comando. Nessun dato di finali precedenti per generare o selezionare strategie.

1. Ogni generazione usa 24 aperture nuove, tre per ciascuna delle otto famiglie di studio di AUTO-03. Tutte le strategie affrontano C sulle medesime radici con entrambi i colori, 48 partite per strategia. Il punteggio è vittorie più metà delle patte. Si riparte da zero punti a ogni generazione.
2. Prima generazione comune ai due percorsi. Rappresenta A come una sola foglia. Confronta A e quattro alberi generati da zero. Esegui una sola volta le 240 partite e assegna lo stesso vincitore a entrambi.
3. Nelle due generazioni seguenti **E** rimette alla prova il proprio vincitore e quattro discendenti ottenuti mutandone una decisione, una foglia o un sottoalbero. **R** rimette alla prova il proprio vincitore e quattro nuovi alberi indipendenti dalla genealogia. Stessa grammatica, stessi vincoli di complessità e di diversità. Ogni gruppo deve contenere cinque strategie diverse sul campione di comportamento prefissato. Ogni percorso sceglie solo dai propri risultati, a parità conserva il genitore se è fra i migliori, altrimenti preferisce l’albero più piccolo e infine l’ordine prefissato. Il controllo riguarda il modo di generare le proposte. Anche R seleziona per punti.
4. Congela ogni popolazione e la sua genealogia prima di giocare. Fissa le decisioni prima di generare i figli. Riporta anche cambi di comportamento su un insieme di posizioni e crediti di studio prefissato, frequenze reali delle modalità e nodi per turno. Nessun ritocco a vista. Dopo tre generazioni congela E e R senza consultare la finale.

## Prova separata e criterio di arresto

E affronta **C, A, S e R** sulle stesse 48 radici nuove a colori invertiti. Sono 96 partite per confronto. Usa 24 famiglie già note con due radici nuove ciascuna, esterne allo studio. Riusa il metodo di AUTO-07 con esclusioni aggiornate fino ad AUTO-07 e alle nuove generazioni, comprese continuazioni, prefissi, riserve, trasposizioni e simmetrie. Preserva le nove famiglie inedite del catalogo corto. Sostituzioni deterministiche prima di aprire ogni fase. In caso di impossibilità documenta il limite.

La domanda primaria riguarda E contro R. Riporta anche i tre confronti con le strategie fisse. Se due strategie coincidono, documenta l’identità, evita duplicati e non assegnare vittorie fittizie. Se coincidono due avversari di E, usa le stesse partite per entrambi, dichiarando il riuso. Un’identità di E con un avversario impedisce la candidatura. Riporta per ogni confronto valido vittorie, patte, sconfitte, punti e intervalli descrittivi al 95% da 10.000 ricampionamenti comuni per famiglia a colori appaiati. Indica se includono il pareggio.

Conserva E **solo come candidato da confermare** se usa almeno due modalità in finale, supera il 50% in ciascuno dei quattro confronti e non presenta anomalie. Niente promozione automatica, stima Elo o conclusione a tempo uguale. Una sola traiettoria per percorso limita l’attribuzione del vantaggio alla mutazione.

## Limiti e consegna

Massimo 1.200 partite di sviluppo e 384 finali. **120 minuti reali cumulati** per dati, calcolo, selezione e partite, comprese le riprese. Escludi sviluppo del codice, compilazione, pause e redazione. Al limite salva il parziale e il comando di ripresa senza riavvio automatico né verdetto sulle fasi incomplete.

Dodici partite simultanee con riassegnazione immediata finché resta coda. Un thread per motore, TT da 120 MiB reinizializzata a ogni ricerca, ponder spento, nessun orologio scacchistico o profondità fissa bassa. Se riusi risposte verifica anche modalità, politica, credito, storia completa, binario, pesi e opzioni. Prova cambio di modalità, parità, credito, ripresa senza duplicati e gestione degli errori transitori di salvataggio. Nessuna vittoria tecnica.

In `ricerca/runs/AUTO-08/` conserva piano, comando, strategie, scelte per turno, genealogia, PGN, costi, controlli e ricalcolo offline. In `RAPPORTO.md` indica cosa Andrea ha cambiato, se ha mantenuto il vantaggio fuori dallo studio e con quale spesa effettiva. Aggiorna guida e stato. Pubblica solo su **`origin/esperimenti/auto-08`** senza forzare. Verifica il commit remoto e restituisci il link al rapporto e il verdetto. Fermati senza modificare main o assegnare altri lavori.
