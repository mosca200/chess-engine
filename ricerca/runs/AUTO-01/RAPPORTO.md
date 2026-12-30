# AUTO-01 · Andrea impara dalle proprie partite?

**Verdetto del 30 dicembre 2026. G2 non supera il criterio di candidatura. Rimane disponibile G0, cioè C.** G2 ottiene il 54,30% contro il genitore G1, ma si ferma al 45,31% contro la versione C da cui è iniziato il ciclo. Il costo rispetta il limite. Il risultato contro il controllo casuale R non dimostra un vantaggio della selezione autonoma.

[Mandato](../../../ORCHESTRATORE.md) · [Piano](PIANO.md) · [Impronte iniziali](piano.json) · [Verdetto automatico](esito.json) · [Riscontro dai PGN](riscontro.json) · [Comandi](comandi.md) · [SHA-256](SHA256SUMS)

## Un'unica finale su 64 aperture e 16 famiglie nuove

Ciascuna riga finale usa le **stesse aperture** e una coppia a colori invertiti per apertura. Risultati dal punto di vista di G2. Intervalli descrittivi al 95% da 10.000 ricampionamenti di famiglie intere, con le coppie intatte.

| Confronto finale | Vinte | Patte | Perse | Punti su 128 | Punteggio | Intervallo 95% |
|---|---:|---:|---:|---:|---:|---:|
| **G2 contro G1, misura primaria** | 59 | 21 | 48 | 69,5 | **54,30%** | 47,27–60,94% |
| G2 contro C, progresso complessivo | 48 | 20 | 60 | 58 | **45,31%** | 38,67–51,95% |
| G2 contro R, scelta degli esempi | 55 | 26 | 47 | 68 | **53,13%** | 48,83–57,81% |

- **Rispetto al genitore** G2 guadagna 5,5 punti sul pareggio. Supera il 50% in 9 famiglie su 16, pareggia in una e resta sotto in sei.
- **Rispetto a C** mancano sei punti al pareggio. G2 totalizza 34,5/64 col Bianco e 23,5/64 col Nero. Chiude sotto il 50% in nove famiglie, in parità in due e sopra in cinque. Il mancato superamento della soglia contro C basta a escludere la candidatura.
- **Rispetto a R** il margine osservato è di quattro punti sul pareggio. Il limite inferiore è 48,83%. Non è soddisfatta la richiesta di superare il 50% anche all'estremo inferiore di un intervallo non degenere.

Tutti e tre gli intervalli finali includono il 50%. La regola di conservazione dà una decisione univoca, mentre la direzione dell'effetto resta inconcludente in ciascun confronto. Le partite fissano il numero di nodi. Non consentono di stimare l'Elo o la forza a parità di tempo.

**Sviluppo separato.** Nelle prime 128 partite G1 contro C ha ottenuto 37 vittorie, 24 patte e 67 sconfitte, 49/128 (38,28%, intervallo 33,20–43,36%). L'apprendimento successivo usa queste partite. Il punteggio di sviluppo e quello della finale provengono da famiglie differenti, quindi la loro differenza non misura il progresso di G2. Il confronto diretto G2 contro G1 è la misura prevista per questo scopo. [Criteri e ricampionamento](STATISTICHE.md)

## Da 55.160 decisioni ai tre modelli

G0 è il motore C con [C.pesi](../P03-01/C.pesi). G1 ha studiato **480 partite della vecchia S contro sé stessa** e tutte le loro 55.160 decisioni fuori libro. Il programma ha campionato prima la partita e poi il turno, così una partita lunga non ha ricevuto più peso. Il bersaglio combina per l'80% la stima PVS di S trasformata in probabilità e per il 20% l'esito reale di quella partita. Le 120 partite di validazione, la sfida da 400 e la selezione successiva sono escluse dall'apprendimento.

La rete stima una correzione di C entro ±96 cp da pezzi e case, turno, arrocchi ed en passant legale. Ha otto unità nascoste e usa pesi quantizzati già durante l'addestramento. L'implementazione C++ aggiorna anche le componenti di C in modo incrementale. La ricerca non riceve i risultati successivi, le analisi o gli ID. [Architettura e ripristino](INFERENZA.md) · [Piano e obiettivi](PIANO.md)

| Modello | Inizializzazione | Passi | Secondi CUDA sincronizzati | Picco allocato | Parità esatta PyTorch / C++ |
|---|---|---:|---:|---:|---:|
| [G1](G1/rete.bin) | Da zero | 2.400 | 7,418 | 253.237.760 byte | 55.160 / 55.160 |
| [G2](G2/rete.bin) | G1 | 400 | 1,404 | 246.940.160 byte | 55.672 / 55.672 |
| [R](R/rete.bin) | G1 | 400 | 1,415 | 246.940.160 byte | 55.672 / 55.672 |

Ogni modello occupa 12.554 byte. Eseguito un aggiornamento preliminare reale su RTX 3090 con PyTorch 2.11.0+cu128 nel solo ambiente virtuale. Tempi di ottimizzazione al netto di preparazione, salvataggi ed esportazione. [GPU](gpu.json) · [Impronte](modelli.json) · [Registro G1](G1/training.json) · [Registro G2](G2/training.json) · [Registro R](R/training.json)

## Che cosa ha scelto Andrea

Dopo le 128 partite G1 contro C, il programma ha individuato **6.834 posizioni ammissibili distinte**. Per G2 ha scelto 192 turni per divergenza fra previsione e seguito, cambi di preferenza e incertezza, più 64 estratti a caso. R ha ricevuto 256 posizioni casuali dal medesimo insieme. Entrambi gli aggiornamenti ripartono dalla stessa G1, con gli stessi semi e risorse, 384 esempi ordinari più 64 coppie di alternative per lotto. Le selezioni si sovrappongono in 9 radici.

- **503 radici distinte**, una rivale per ciascuna dopo aver ordinato l'intera lista legale. A parità di storia la G1 congelata aveva a disposizione 1.835.008 nodi per ciascun figlio. Dei 1.006 figli, 1.005 hanno consumato l'intero budget. Alla 24/322 la rivale consentiva un reclamo immediato per triplice ripetizione, risolto dal banco senza ricerca.
- In altri tre figli la risposta eseguita sulla scacchiera dà matto in una. Nessun confronto ha entrambe le alternative provate. Su 503 confronti, 160 sono stime con margine e stabilità sufficienti e 343 restano incerti. Per G2 la ripartizione è 72 e 184, per R è 90 e 166. Gli esempi incerti ricevono un peso minore per la stima profonda.
- Sulle sue 256 radici, dopo l'aggiornamento e a 262.144 nodi, **G2 conferma 138 mosse, passa alla rivale 36 volte e sceglie una terza mossa 82 volte**. Delle 36 rivali adottate, solo cinque hanno una stima stabile con margine sufficiente, tre a favore e due contro. Le altre 31 rimangono incerte. Il cambiamento di decisione da solo non dimostra un miglioramento.
- Conteggio effettivo di 1.844.183.040 nodi di rianalisi più 67.108.864 di controllo dopo l'aggiornamento. Massimo 3.932.160 per radice, 4.194.304 includendo il turno originario. Le scelte comuni riusano lo stesso risultato. Le partite finali non hanno prodotto alcun aggiornamento.

[Ammissibili](ammissibili.json.gz) · [Scelte e motivazioni](scelte.json) · [Liste legali e storie](radici.json.gz) · [Rianalisi](rianalisi.json.gz) · [Confronti](confronti.json) · [Cambi di decisione](cambi.json)

### Due esempi scelti per divergenza e instabilità

Punteggi dal lato che decide. Fra i cambi verso la rivale nel gruppo scelto per priorità, i due esempi mostrano il massimo e il minimo scarto stimato per la rivale. Sono esempi di sviluppo e non contribuiscono al confronto finale.

**46 / semimossa 16, scelta favorevole secondo la rianalisi.** G1 preferisce 8…Axc3+ per cinque livelli, poi gioca **8…Aa5** al sesto. La stima del Nero passa da −17 a −254 cp con la risposta del Bianco. Nella rianalisi a pari budget Andrea stima −171 cp dopo 8…Aa5 con 9.b4 come risposta, contro −10 cp dopo 8…Axc3+ con 9.bxc3. Scarto di +161 cp. G2 sceglie **8…Axc3+** alla stessa radice.

**80 / semimossa 26, caso sfavorevole.** G1 gioca **13…Ch5**, dopo aver considerato anche l'arrocco. La stima dal Nero passa da +26 a −136 cp. La rianalisi stima −99 cp dopo 13…Ch5 con 14.g4 e −151 cp dopo 13…O-O con 14.e5. G2 sceglie **13…O-O**, l'alternativa peggiore di 52 cp secondo queste stime.

## Costo isolato

| Versione | Secondi per 100 ricerche | Nodi/s | Variazione del tempo su C |
|---|---:|---:|---:|
| C | 18,416 | 1.423.425 | riferimento |
| G1 | 16,959 | 1.545.795 | −7,92% |
| G2 | 16,958 | 1.545.840 | **−7,92%** |
| R | 16,971 | 1.544.697 | −7,85% |

Le quattro versioni hanno esaminato 26.214.400 nodi ciascuna sulle stesse 100 storie di sviluppo, una ricerca per volta in ordine bilanciato. Esclusi i quattro riscaldamenti. Nessun arresto anticipato. La differenza comprende il calcolo incrementale di C e la diversa ricerca indotta dalla rete. Il tempo della sola rete non è stato isolato. [Metodo](COSTO.md) · [Misure](costo.json) · [Dialoghi UCI](costo.json.gz)

## Calendario e integrità

I primi dodici lotti del pilota hanno alimentato il solo addestramento iniziale. Per le aperture le esclusioni coprono 335.301 orbite storiche di posizioni. Le otto famiglie dello sviluppo appartengono all'insieme già impiegato nel pilota. Le 16 famiglie finali sono distinte dalle 55 precedenti. Il [controllo dopo lo sviluppo](controllo-finale.json) include 2.562 orbite di rianalisi e conferma zero collisioni fra le radici finali e libro, continuazioni, rianalisi o famiglie escluse. Nessuna riserva utilizzata. Su 64 radici finali, 63 derivano da estensioni legali. La varietà delle posizioni non implica indipendenza tra partite della stessa famiglia.

[Calendari e riserve](APERTURE.md) · [Calendario effettivo](calendario-finale.json) · [Banco e simultaneità](PARTITE.md)

| Verifica | Sviluppo | Finale |
|---|---:|---:|
| ID assegnati una sola volta | 1–128 | 129–512 |
| Partite | 128 | 384 |
| Decisioni fuori libro | 15.261 | 49.388 |
| Massimo di partite e ricerche sovrapposte | 12 | 12 |
| Riassegnazioni senza attendere il gruppo | 116 | 372 |
| Mediana tra fine e prima ricerca successiva | 34,1 ms | 27,2 ms |
| Tempo minimo con 12 richieste UCI in volo | 221,492 s | 754,900 s |
| Durata fra prima e ultima ricerca | 367,953 s | 1.153,861 s |
| Sessioni di gioco / anomalie di gioco | 1 / 0 | 1 / 0 |

Il banco ha mantenuto 12 posti assegnati finché rimanevano incontri in coda, con un thread per ricerca, TT da 120 MiB per processo, PVS, 262.144 nodi a mossa e ponder disattivato. La contemporaneità di dodici ricerche è un limite inferiore misurato sugli intervalli delle richieste. Le pause fra le mosse e la coda finale con meno di dodici partite spiegano la differenza rispetto alla durata complessiva.

**Interruzione tecnica tra le fasi.** Alle 11:58:14 UTC, dopo il salvataggio e la convalida delle 128 partite di sviluppo, Windows ha rifiutato la sostituzione del file locale `progresso.json` con errore `EPERM`, in coincidenza con una lettura dello stato. Il comando è ripartito alle 11:58:31 UTC con lo stesso piano. Ha riutilizzato G1 e ricontrollato l'archivio completo dello sviluppo prima della selezione. Nessuna partita era in corso. Nessun ID ripetuto, cambio di calendario, ricalcolo dei pesi di G1 o modifica dei criteri. L'incidente riguarda il file di avanzamento e resta distinto dal contatore delle anomalie di gioco. [Registro di esecuzione](ciclo.log)

Durata dall'inizio della ricostruzione all'emissione del verdetto, inclusa la ripresa, **36 min 26 s**. [PGN sviluppo](sviluppo/partite.pgn.gz) · [Registri UCI sviluppo](sviluppo/uci) · [Simultaneità sviluppo](sviluppo/simultaneita.json) · [PGN finale](finale/partite.pgn.gz) · [Registri UCI finale](finale/uci) · [Simultaneità finale](finale/simultaneita.json)

## Controlli e ripristino

Il [codice](https://github.com/mosca200/chess-engine/commit/000e5a8288c5e2eb23b22a688bab055c0cb9d9c2) e la [preregistrazione](https://github.com/mosca200/chess-engine/commit/77a87b76a56a7386cdd8da4d6e462223ae627ede) precedono la campagna. Le due Release sono state costruite separatamente. La Release C e i suoi pesi coincidono con le impronte del piano P03-01-SEL. A rete spenta i dialoghi PVS canonici coincidono con C su quattro storie di controllo, a 262.144 nodi per storia. Verificati anche i pesi base senza opzioni. [Ripristino](ripristino.json)

Superati 23 test Node e 12 eseguibili di test C++, inclusi 20.723 controlli incrementali. Il [riscontro indipendente](riscontro.mjs) rilegge direttamente le intestazioni PGN e i registri, ricostruisce i 512 ID, i tempi di sovrapposizione, i 40.000 ricampionamenti delle quattro serie e il verdetto. Il [ricalcolo offline](offline.log) in un secondo clone del [commit dei dati](https://github.com/mosca200/chess-engine/commit/251c0c0eff2ffdd64ac6c49afc9aa8637e37a855), senza motori compilati né uso della GPU, ha confermato punteggi, intervalli e verdetto in 6 min 15 s.

Per ripristinare G0 si avvia la Release C con `--weights ricerca/runs/P03-01/C.pesi`. Anche il binario sperimentale accetta questi soli argomenti e lascia spenta la rete. Senza opzioni si torna ai pesi base. G1, G2 e R restano archiviati come evidenze. Nessuna promozione o modifica di `main`.