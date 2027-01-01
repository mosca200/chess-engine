# AUTO-13 · Valutazione autonoma dalle posizioni

**1 gennaio 2027. Revisione 3 completata. C resta il riferimento.** [Rapporto](runs/AUTO-13/RAPPORTO.md) · [Grafico](runs/AUTO-13/confronto.svg) · [Verdetto](runs/AUTO-13/verdetto.json) · [Procedura](runs/AUTO-13/PIANO.md) · [Revisioni e verifiche](runs/AUTO-13/VERIFICHE.md)

- Il ramo `esperimenti/auto-13` parte da `ef23723` e integra AUTO-12 `4f4aa19`. L’importatore ha letto per intero [gennaio 2015](runs/AUTO-13/corpus.json). Delle 1.497.237 partite, 979.237 soddisfano i criteri. Tutte contribuiscono a una sola partizione. N0 e il controllo lineare hanno completato [sei passaggi](runs/AUTO-13/iniziale.json) sui 7.125.737 esempi di addestramento.
- N0 ha giocato 96 partite contro sé stessa. N integra 11.492 esempi propri, H continua sui soli dati umani. Nel [test riservato](runs/AUTO-13/previsione.json) la perdita passa da 0,688128 per N0 a 0,691000 per N e 0,686358 per H.
- N totalizza 181/288 contro C e supera il criterio per la conferma indipendente a parità di nodi. N–H e lo scarto appaiato contro C lasciano incerto il beneficio dell’esperienza. [Misure per famiglia, colore e tempo reale](runs/AUTO-13/DETTAGLIO.md).
- 960 partite in [3.277,072 secondi](runs/AUTO-13/tempi.json) su 7.200, 12 flussi, nessuna anomalia. [31 prove](runs/AUTO-13/test.log), [replica offline](runs/AUTO-13/offline.log) e [riscontro indipendente](runs/AUTO-13/riscontro.json).

# AUTO-12 · Verifica indipendente dei due finalisti

**1 gennaio 2027. Prova completa. Si mantengono A e C.** [Rapporto](runs/AUTO-12/RAPPORTO.md) · [Verdetto](runs/AUTO-12/verdetto.json) · [Grafico](runs/AUTO-12/intervalli.svg) · [Guida](runs/AUTO-12/PIANO.md) · [Archivio](runs/AUTO-12/VERIFICHE.md)

- Il ramo `esperimenti/auto-12` parte dalla [revisione 2](https://github.com/mosca200/chess-engine/commit/93c5c2e6ae709196a3c4cbfad88f2a87af3c7c45) e integra la [consegna AUTO-11](https://github.com/mosca200/chess-engine/commit/b8f12f717d9be85e3a1c4cdd3f516607a12e1a44). [Software](https://github.com/mosca200/chess-engine/commit/24458d797c20f07972b04a23cdb9640f4970fbd4), [piano](https://github.com/mosca200/chess-engine/commit/38915a263e0411a022530e20c1b9126ef7d27bf7) e [dati di gara](https://github.com/mosca200/chess-engine/commit/0a2f767a67616bf5b0058f0170f7ff3c16de7bc3) fissati prima della prima partita.
- E22 ottiene il 50,17% contro A e il 53,13% nella media contro B. Entrambi gli intervalli includono il 50%. R32 raggiunge il 46,61% contro A e il 53,91% contro C. Nessun finalista supera tutti i criteri del proprio ramo. Le differenze appaiate medie (+3,52 punti percentuali per E22) e lo scontro diretto (54,43% per E22) concordano.
- [1.440 partite](runs/AUTO-12/partite.pgn.gz), 12 flussi, 156.633 turni, nessuna anomalia. [2.788,741 secondi](runs/AUTO-12/tempi.json) su 7.200. [32 test](runs/AUTO-12/test.log), [ricalcolo offline](runs/AUTO-12/offline.log) e [riscontro indipendente](runs/AUTO-12/riscontro.json).

# AUTO-11 · Sviluppo dell’allocatore evolutivo

**1 gennaio 2027. Ciclo completato.** [Rapporto](runs/AUTO-11/RAPPORTO.md) · [Modelli e genealogie](runs/AUTO-11/finalisti.json) · [Interfaccia](runs/AUTO-11/INTERFACCIA.md) · [Ricalcolo](runs/AUTO-11/VERIFICHE.md)

- Il ramo `esperimenti/auto-11` parte dal [mandato db5c8b5](https://github.com/mosca200/chess-engine/commit/db5c8b54ea172ffdc9fd6d28df412a484c81083c) e integra AUTO-10 solo nella copia sperimentale. [Codice e prove](https://github.com/mosca200/chess-engine/commit/1009dbbaef3e162b306b2ec14bc6b2e3afb31465), [semi, criteri, calendario e riserve](https://github.com/mosca200/chess-engine/commit/bfa674ebd75d3668db51abd6bd4529faa0a3739b) congelati prima della campagna.
- I vincitori sono G13 → E22 → E22 per E e G13 → R22 → R32 per R. Nell’ultima selezione [E22](runs/AUTO-11/modelli/E22.txt) ha ottenuto 37/64 e [R32](runs/AUTO-11/modelli/R32.txt) 40/64, sempre contro A e C. Risultati di sviluppo, senza confronto finale indipendente. C-PVS resta il riferimento.
- [1.472 partite](runs/AUTO-11/esito.json) in [2.459,669 secondi](runs/AUTO-11/tempi.json) su 7.200 con dodici flussi e nessuna anomalia. [32 test](runs/AUTO-11/test.log), [collaudo separato con ripresa](runs/AUTO-11/minimo.json), [ricalcolo offline](runs/AUTO-11/offline.log) e [controllo autonomo](runs/AUTO-11/riscontro.json).

# AUTO-10 · Segnali di A e controllo a pari credito

**1 gennaio 2027. Il vantaggio dei segnali resta incerto. C-PVS resta il riferimento.** [Rapporto](runs/AUTO-10/RAPPORTO.md) · [Esito](runs/AUTO-10/esito.json) · [Spesa](runs/AUTO-10/confronto.json) · [Archivio e verifiche](runs/AUTO-10/VERIFICHE.md)

- Il ramo `esperimenti/auto-10` parte dal [mandato 7f95a62](https://github.com/mosca200/chess-engine/commit/7f95a62c3c314e4cd3e3c79af9d193af8c466176) e integra AUTO-09 nella sola copia sperimentale. [Ingressi, tabella, modelli, flussi, aperture e calendario](https://github.com/mosca200/chess-engine/commit/6918c7736d1fbf569f365657a042f3d4a46a8350) registrati prima del gioco. Nessun addestramento.
- A supera B1 con 149/288 e B2 con 150/288. Media **51,91%**, intervallo descrittivo 49,31–54,43%. Entrambe le repliche sono comparabili secondo i criteri aggregati. Con almeno tre quote disponibili B estende più spesso di A di 8,82 e 10,97 punti percentuali. [Dettaglio per fascia, famiglia e colore](runs/AUTO-10/DETTAGLIO.md).
- Contro C, A segna 150,5/288 (52,26%) e B 305/576 (52,95%). Entrambi usano circa il 3% di nodi in meno per turno rispetto a C. Possibile beneficio della flessibilità di spesa. Nessuna promozione.
- [1.440 partite in 2.962,736 secondi](runs/AUTO-10/tempi.json) su 7.200 con dodici flussi e nessuna anomalia. [30 test](runs/AUTO-10/test.log), [ricalcolo offline](runs/AUTO-10/offline.log) e [riscontro indipendente](runs/AUTO-10/riscontro.json). Motore e archivi precedenti invariati.

# AUTO-09 · R34 contro A, C e l'alternanza casuale M

**31 dicembre 2026. Nessuna candidatura. Si conserva C con PVS.** [Rapporto](runs/AUTO-09/RAPPORTO.md) · [Esito](runs/AUTO-09/esito.json) · [Controllo M](runs/AUTO-09/CONTROLLO.md) · [Verifiche](runs/AUTO-09/VERIFICHE.md)

- Il ramo `esperimenti/auto-09` parte dal [mandato cd9e5fa](https://github.com/mosca200/chess-engine/commit/cd9e5fa9e40bd26c0086c860ca333ffcc6dde5dc) e incorpora AUTO-08 nella sola copia sperimentale. [Strategie, tabella e calendario](https://github.com/mosca200/chess-engine/commit/8cbbac0e814a65703d5c624f809d00456f8e71ee) registrati prima del gioco. Nessuna nuova ottimizzazione.
- Nel confronto primario R34 ottiene 133/288 contro A (46,18%, intervallo descrittivo 43,40–48,96%). Supera C con 153/288 (53,13%) e resta sotto M con 133,5/288 (46,35%). Gli intervalli contro C e M includono il 50%. M è comparabile secondo i criteri aggregati, con uno scarto di +15,56 punti nella quota di A dal 61° turno proprio.
- [Contro C a colori e radici uguali](runs/AUTO-09/DETTAGLIO.md), R34 e A giocano 138 sequenze identiche e registrano 235 esiti uguali in 288 coppie. A totalizza sei punti in più. Il torneo ha richiesto [2.839,304 secondi](runs/AUTO-09/tempi.json) su 7.200 con 1.728 partite, dodici flussi e nessuna anomalia. [29 test](runs/AUTO-09/test.log), [ricalcolo offline](runs/AUTO-09/offline.log) e [riscontro separato](runs/AUTO-09/riscontro.json). Motore e archivi precedenti invariati.

# AUTO-08 · Mutazione e proposte nuove a parità di prove

**31 dicembre 2026. Nessuna candidatura. Si conserva C con PVS.** [Rapporto](runs/AUTO-08/RAPPORTO.md) · [Esito](runs/AUTO-08/esito.json) · [Genealogia](runs/AUTO-08/DETTAGLIO.md) · [Verifiche](runs/AUTO-08/VERIFICHE.md)

- Il ramo `esperimenti/auto-08` parte dal [mandato e9b3767](https://github.com/mosca200/chess-engine/commit/e9b3767dc1a56edbcdf3b71d5a75d4b7f1c09342) e incorpora AUTO-07 nella sola copia sperimentale. [Codice e piano](runs/AUTO-08/piano.json) sono congelati prima delle misure.
- A ha vinto la prima generazione con 26/48. E ha poi scelto E22 e infine E31, che seleziona C con zero o una donna e S con almeno due. R ha scelto R24 e infine R34, che alterna A e C secondo il contatore delle 50 mosse. I [finalisti](runs/AUTO-08/finalisti.json) hanno segnato entrambi 28/48 contro C nell'ultima fase di studio.
- Sulle 48 nuove radici di 24 famiglie note E ottiene 40,5/96 contro R (42,19%, intervallo descrittivo 34,90–48,96%), 48/96 contro C, 43/96 contro A e 49,5/96 contro S. E supera il 50% solo contro S. Una traiettoria per percorso limita l'attribuzione del risultato alla mutazione.
- [3.092,712 secondi](runs/AUTO-08/tempi.json) su 7.200, 1.152 partite di sviluppo e 384 finali con 12 flussi, 180.195 turni e 128.954 ricerche fisiche. Nessuna anomalia. [27 test](runs/AUTO-08/test.log) superati. [Ricalcolo da copia pulita](runs/AUTO-08/offline.log) e [controllo separato](runs/AUTO-08/riscontro.json). Motore e archivi precedenti invariati.

# AUTO-07 · Preferenze, mosse e partite con tre inizializzazioni

**31 dicembre 2026. Nessuna candidatura. Si conserva C con PVS.** [Rapporto](runs/AUTO-07/RAPPORTO.md) · [Decisione primaria](runs/AUTO-07/primaria.json) · [Tre semi](runs/AUTO-07/esito.json) · [Costi e verifiche](runs/AUTO-07/VERIFICHE.md)

- Il ramo `esperimenti/auto-07` parte dal [mandato esteso 2b3583a](https://github.com/mosca200/chess-engine/commit/2b3583aa28b4615a6cd92cbecba601e34e2ffb0d) e incorpora AUTO-06 solo nella copia sperimentale. [Protocollo](runs/AUTO-07/PIANO.md), semi e codice congelati prima dell'estrazione. [Partizioni, calendario e riserve](https://github.com/mosca200/chess-engine/commit/92dba046fd4d1e0c5d4b692561e2fd4e3d9fee18) registrati prima dell'addestramento.
- Su 858 coppie di studio sono state addestrate P e V da una base comune per ciascun seme. Nella [diagnosi retrospettiva](runs/AUTO-07/DETTAGLIO.md) su 816 coppie P riduce l'errore sul divario dello 0,40–0,80% rispetto a C. Sulle 1.760 storie riservate, dopo ricerca PVS, i saldi di P contro C sono −8, −12 e −17 secondo il giudice interno.
- Sulle stesse 48 aperture nuove in 24 famiglie note, P ottiene contro C e V rispettivamente 42 e 42,5 punti su 96 con il primo seme, 43 e 46 con il secondo, 36,5 e 50 con il terzo. Minimi 43,75%, 44,79% e 38,02%. Il primo seme decide. Nessuna replica supera il 50% in entrambi i confronti.
- 576 partite completate in un'unica campagna di [2.397,766 secondi](runs/AUTO-07/tempi.json) su 7.200. Dodici partite simultanee, nessuna anomalia. [35 test](runs/AUTO-07/test.log) superati. [Ricalcolo da copia pulita](runs/AUTO-07/offline.log) e [controllo indipendente](runs/AUTO-07/riscontro.json) conformi. Motore e archivi precedenti invariati.

# AUTO-06 breve · Dalla previsione alla mossa e alla scelta della ricerca

**30 dicembre 2026. Si conserva C con PVS. Arresto prima dell'addestramento.** [Rapporto](runs/AUTO-06/RAPPORTO.md) · [Piano](runs/AUTO-06/PIANO.md) · [Impronte e verifiche](runs/AUTO-06/VERIFICHE.md) · [Archivio](runs/AUTO-06)

- Il ramo `esperimenti/auto-06` parte dal [mandato 46aa31f](https://github.com/mosca200/chess-engine/commit/46aa31fe1f09d9788a52deae802578dc4186ef88) e incorpora AUTO-05 a `6b45599` solo nella copia sperimentale. Codice, criteri, semi e campioni congelati prima delle ricerche. Sorgenti dei motori e archivi precedenti invariati.
- [Previsioni e mosse](runs/AUTO-06/DETTAGLIO.md). Su 2.285 storie cambiano 748 mosse. C stima 48 guadagni e 44 regressioni. L'88,4% della riduzione dell'errore medio riguarda mosse uguali. Sulle 372 storie di R24, D51 ottiene 8 guadagni e 8 regressioni. Le altre ricerche condividono un guadagno e una regressione, senza occasioni favorevoli sfuggite a D51.
- [Scelta della ricerca](runs/AUTO-06/margine.json). Su 5.920 storie di studio, 5.632 accordi e 288 divergenze. Saldi contro PVS di −14 per AlphaBeta e +28 per SogliaConferma. Massimo retrospettivo +40, margine 12 sotto la soglia di 60. Nessun addestramento, verifica sulle famiglie riservate, costo isolato o torneo. Nessuna conclusione sulla forza in partita.
- Un avvio, [990,903 secondi cumulati](runs/AUTO-06/tempi.json) su 2.400 e 23.944 ricerche nuove. Superati i [15 test](runs/AUTO-06/test.log), compresa la ripresa senza duplicati in presenza di errori di salvataggio. [Ricalcolo da copia pulita](runs/AUTO-06/offline.log) e [controllo indipendente](runs/AUTO-06/riscontro.json) conformi.

# AUTO-05 · Esperienza cumulativa e scelta del genitore

**30 dicembre 2026. Si conserva C. D supera R in questa prova.** [Rapporto](runs/AUTO-05/RAPPORTO.md) · [Esito](runs/AUTO-05/esito.json) · [Verifiche](runs/AUTO-05/riscontro.json) · [Comandi](runs/AUTO-05/comandi.md)

[Mandato 33bd1c8](https://github.com/mosca200/chess-engine/blob/33bd1c8e05c1c9f0c5f7c6bdaad2fb4ec5856061/ORCHESTRATORE.md) · [Codice a8bf8b2](https://github.com/mosca200/chess-engine/commit/a8bf8b2c8ac7fbd2c4e8549a5febd5a15344ab98) · [Piano d297685](https://github.com/mosca200/chess-engine/commit/d297685ec508dc8038b1652b881d660549bc0dc4) · [Genitori e88ec76](https://github.com/mosca200/chess-engine/commit/e88ec76955118d6081a8d02bebffceffdca800fb) · [Archivio f3b716c](https://github.com/mosca200/chess-engine/commit/f3b716c5021af5b9bdf0d6dab71bfaebae06811d)

- Il ramo `esperimenti/auto-05` incorpora AUTO-04 nella sola copia sperimentale. [Programma](auto05/avvia.mjs), [strategia](runs/AUTO-05/STRATEGIA.md), [piano](runs/AUTO-05/PIANO.md) e [archivio](runs/AUTO-05). Motori, politiche spente, mandato e archivi precedenti invariati.
- Sei cicli completi per percorso, 48 reti sulla RTX 3090, 246.988 verifiche di parità. D ha individuato 60 rivali stimate migliori in 768 richieste, R ne ha individuate 25. D ha ridotto l'errore nel controllo con 21 proposte su 24, R con 12. Il riscontro precedente ha cambiato 15 combinazioni su 20 per D nei cicli dal secondo al sesto. Il [dettaglio](runs/AUTO-05/DETTAGLIO.md) include scelte senza riscontro e varianti scartate.
- Un aggiornamento accettato per percorso, D51 al quinto ciclo e R24 al secondo. Nelle 300 partite finali D51–C 49% (39,5–58,5%), D51–R24 61,5% (51,5–71,5%) e R24–C 44% (34,5–53,5%). Il predecessore di D51 coincide con C. Intervalli descrittivi al 95% da 10.000 ricampionamenti comuni per famiglia. Costo isolato D51/C pari a 0,9074. Un solo percorso per metodo. Nessuna promozione o conclusione sulla forza a parità di tempo.
- 1.204 partite effettive su 1.308 addebitate, 12 simultanee e 4.335,811 secondi cumulati. [Ripresa](runs/AUTO-05/ripresa/riscontro.json) dopo un blocco di Windows nel salvataggio della partita finale 182, con lo stesso comando, stessi ID e nessuna risposta confermata persa. Nessuna vittoria tecnica.
- [31 test](runs/AUTO-05/test.log) superati. [Ricalcolo da copia pulita](runs/AUTO-05/offline.log) e [verifica indipendente](runs/AUTO-05/riscontro.mjs) di partite, rianalisi, decisioni, pesi e intervalli.

# AUTO-04 · Due generazioni autonome e controlli casuali

**30 dicembre 2026. Linea fermata, si conserva C. Vantaggio sul caso da dimostrare.** [Rapporto](runs/AUTO-04/RAPPORTO.md) · [Esito](runs/AUTO-04/esito.json) · [Verifiche](runs/AUTO-04/riscontro.json) · [Comandi](runs/AUTO-04/comandi.md)

[Mandato b62414a](https://github.com/mosca200/chess-engine/blob/b62414a4cc57c4938518b9552c37588dc6b8e872/ORCHESTRATORE.md) · [Codice aaf9d1b](https://github.com/mosca200/chess-engine/commit/aaf9d1b2d3d9c60ef945fafed14ab9e32ae9714a) · [Piano 55c45cd](https://github.com/mosca200/chess-engine/commit/55c45cdbcc67d30f8a7c037762b6cd6d96dcfec0) · [Genealogia 4591dbb](https://github.com/mosca200/chess-engine/commit/4591dbb3c9d8fa743469ab1eb4763340e5946f4a) · [Archivio c47802c](https://github.com/mosca200/chess-engine/commit/c47802ca460f31e7e55c82280b8ff3dbe6525385)

- Il ramo `esperimenti/auto-04` incorpora `a628bd6` solo nella copia sperimentale. [Ciclo unico](auto04/avvia.mjs), [diagnosi](auto04/diagnosi.mjs), [addestramento](auto04/rete.py), [archivio](runs/AUTO-04) e prove. Codice della ricerca, mandato e archivi precedenti invariati. Le politiche AUTO-02 e AUTO-03 restano spente.
- 96 partite di studio, 192 di validazione e 480 finali. 12 simultanee, 91.845 turni, 2.889,758 secondi di campagna su 3.600. Nessuna vittoria tecnica o violazione di budget. 710 storie rianalizzate per 1.420 figli distinti nelle rispettive storie, uno terminale. Otto reti con 320 passi ciascuna sulla RTX 3090 e parità esatta sulle 13.756 valutazioni di addestramento.
- La [selezione](runs/AUTO-04/genealogia.json) sceglie A11 e R12 nella prima generazione, A21 e R21 nella seconda. La regressione locale del 5,17% di G1 sul risultato nel gruppo 2 induce A22 a ridurre da 6 a 2 il peso dei giudizi profondi stabili. Solo R22 riduce l'errore previsto, ma perde la selezione in partita.
- G2–C 45,31% (39,06–51,56%), G1–C 38,02% (28,65–47,92%), G2–G1 46,35% (39,58–52,60%). Rapporto di tempo isolato G2/C pari a 0,9002. G1–R1 49,48%, G2–R2 44,79%, media 47,14% (42,19–52,34%). Intervalli descrittivi al 95% da famiglie intere. Nessuna promozione o conclusione sulla forza a parità di tempo.
- 22 test Node superati, compresi i campioni sintetici e la ripresa. [Ricalcolo da archivio Git](runs/AUTO-04/offline.log) e [controllo separato dei registri](runs/AUTO-04/riscontro.mjs) conformi.

# AUTO-03 · Distribuzione del calcolo fra i turni

**30 dicembre 2026. A resta candidato da confermare. C rimane il riferimento.** [Rapporto](runs/AUTO-03/RAPPORTO.md) · [Verifiche](runs/AUTO-03/riscontro.json) · [Comandi](runs/AUTO-03/comandi.md)

[Mandato 5063c20](https://github.com/mosca200/chess-engine/blob/5063c20afdeb7f56a04bd11c8d4275d4845228e4/ORCHESTRATORE.md) · [Codice 35f23e1](https://github.com/mosca200/chess-engine/commit/35f23e13dd74d173131396f816d40121eda48f37) · [Piano 8e59888](https://github.com/mosca200/chess-engine/commit/8e59888fa86b74709d8f7ec4b88ed9704f7066b0) · [Modello e calendario 5a0c4da](https://github.com/mosca200/chess-engine/commit/5a0c4da7bc0b06da88e91ff3864738b531db4d59) · [Dati 4854a8b](https://github.com/mosca200/chess-engine/commit/4854a8bf0993b1425fb7b99d27311343f67baaaf)

- `esperimenti/auto-03` incorpora `bcc8631` sul solo ramo sperimentale. [Politica C++20](src/engine/allocation.cpp), [ciclo riprendibile](auto03), test e [archivio](runs/AUTO-03). Mandato e archivi precedenti invariati. Priorità AUTO-02 spente.
- 7.680 storie distinte da 480 partite S/S, 1.228 figli confrontati, 240 passi su RTX 3090, prezzo selezionato 32. Parità esatta in 48.342 decisioni. Calcolare e ignorare il consiglio costa il 5,35% in più nel campione a nodi uguali, inclusa la diagnostica.
- [Torneo](runs/AUTO-03/esito.json) completato in un'unica campagna di 1.154,882 secondi, 192 partite su 48 radici di 12 famiglie, 12 simultanee. Nessuna anomalia su 21.677 turni. A reinveste 755.499.008 nodi in 2.882 estensioni, con 397 cambi di mossa oltre il limite ordinario.
- A contro C ottiene 42 vittorie, 23 patte e 31 sconfitte, 55,73% (48,44–64,06%). A contro H ottiene 42 vittorie, 14 patte e 40 sconfitte, 51,04% (45,31–57,29%). Entrambi gli intervalli descrittivi al 95% includono il pareggio. Nessuna promozione o conclusione sulla forza a parità di tempo.
- Superati 28 test Node e 14 programmi di test C++. [Ricalcolo da archivio Git](runs/AUTO-03/offline.log) e [controllo indipendente dei registri](runs/AUTO-03/riscontro.mjs) conformi.

# AUTO-02 · Priorità di verifica dentro PVS

**30 dicembre 2026. Chiusura al controllo preliminare, resta C.** [Mandato ae5817b](https://github.com/mosca200/chess-engine/blob/ae5817bd778af83cdb1a6cf4fa7b296382772160/ORCHESTRATORE.md) · [Codice cdc7678](https://github.com/mosca200/chess-engine/commit/cdc7678aa93a9e5e25e1f81b77961af0130d85f4) · [Piano cdc2f3a](https://github.com/mosca200/chess-engine/commit/cdc2f3a7626eace89787fefccded2d426f803e66) · [Dati eda5952](https://github.com/mosca200/chess-engine/commit/eda5952fbe8ad52ce5ff8e36469c863746466002) · [Rapporto](runs/AUTO-02/RAPPORTO.md)

- `esperimenti/auto-02` incorpora `3268783` soltanto sul ramo sperimentale. [Ricerca C++](src/engine/selector.cpp), [ciclo riprendibile](auto02), [archivio](runs/AUTO-02), test e documentazione. Mandato e campagne precedenti intatti.
- Dalle 480 partite S/S si ottengono 3.840 decisioni distinte. Sulle otto famiglie di apprendimento la migliore delle tre priorità fisse ha saldo +7, la scelta a posteriori +15. Le otto scelte nette aggiuntive valgono 0,270 per 100 contro una soglia di 1. Escluse le 880 decisioni riservate alla validazione.
- [Esito automatico](runs/AUTO-02/esito.json) in 434,390 secondi, senza anomalie. Nessun addestramento sui dati della campagna. Le 192 partite di verifica, il confronto e il costo isolato restano inutilizzati. Nessuna promozione o modifica di `main`.
- Superati 13 programmi di test C++, 28 test Node con prova sintetica CUDA, ricalcolo offline e [riscontro dai dialoghi UCI](runs/AUTO-02/riscontro.json). [Comandi](runs/AUTO-02/comandi.md). Nessun incarico successivo avviato.

# AUTO-01 · Andrea sceglie cosa studiare

**30 dicembre 2026. Due generazioni completate, nessuna candidatura o promozione.** [Mandato 5bf1fec](https://github.com/mosca200/chess-engine/blob/5bf1feceb490f67b6223cca3aea1800330b22917/ORCHESTRATORE.md) · [Piano 77a87b7](https://github.com/mosca200/chess-engine/commit/77a87b76a56a7386cdd8da4d6e462223ae627ede) · [Dati 251c0c0](https://github.com/mosca200/chess-engine/commit/251c0c0eff2ffdd64ac6c49afc9aa8637e37a855) · [Rapporto](runs/AUTO-01/RAPPORTO.md)

`esperimenti/auto-01` incorpora `0fec750` solo sul ramo sperimentale. [Ciclo riprendibile](auto01), [inferenza incrementale](runs/AUTO-01/INFERENZA.md) e test, [archivi](runs/AUTO-01), guida e stato. Mandato, archivi precedenti e installazioni personali intatti. Nessuna modifica di `main`.

- G0 è C, SHA-256 della Release e dei pesi conformi. G1 ha studiato 55.160 turni di 480 partite storiche S/S. Rete addestrata sulla RTX 3090, parità esatta PyTorch e C++ sui tre modelli.
- 128 partite G1 contro C, 503 radici distinte di rianalisi e 384 partite finali. Dodici flussi reali in entrambe le fasi. Tra le fasi un errore Windows sul file di avanzamento ha richiesto la ripresa. Nessuna partita duplicata o anomalia di gioco.
- G2 ottiene 69,5/128 contro G1 (54,30%), 58/128 contro C (45,31%) e 68/128 contro R (53,13%). Il costo isolato è inferiore del 7,92% rispetto a C. I tre intervalli descrittivi includono il 50%. Manca il superamento di C e non è dimostrato il vantaggio della selezione autonoma. G0 resta disponibile.
- [Comandi e ripresa](runs/AUTO-01/comandi.md), [verdetto automatico](runs/AUTO-01/esito.json) e [secondo conteggio dai PGN](runs/AUTO-01/riscontro.json). Superati 23 test Node e 12 programmi C++. Nessun incarico successivo avviato.

# P03-01-SEL · Selezione indipendente dei pesi di Andrea

**30 dicembre 2026. Selezione positiva, in attesa di riesame.** [Mandato 2be2e19](https://github.com/mosca200/chess-engine/commit/2be2e19c640bdd3703d3e2646426f7797a98ade2) · [Congelamento 650d05d](https://github.com/mosca200/chess-engine/commit/650d05d4864c69e506d1472bcc43cbb82efde435) · [Rapporto](runs/P03-01-SEL/RAPPORTO.md) · [Comandi](runs/P03-01-SEL/comandi.md)

Il ramo `esperimenti/p03-01-sel` incorpora il pilota 5911373 con merge 9709dc1. Sorgenti e pesi di Andrea invariati. [Strumenti](sel) e [archivio](runs/P03-01-SEL) dedicati alla sola selezione. Tutti i contatori della prova sono partiti da zero.

- [Costo isolato](runs/P03-01-SEL/costo.json) sulle stesse 100 posizioni. Su 200 ricerche per versione S impiega 35,963 s e C 36,736 s. **+2,151%** rispetto alla stabile, entro il 10% ammesso.
- [Calendario](runs/P03-01-SEL/calendario.json) di 320 coppie da 20 nuove famiglie. Zero collisioni con 114.175 orbite del pilota e con i prefissi delle altre linee. Le estensioni legali riguardano 260 delle 320 aperture pianificate.
- Primo attraversamento alla **coppia 116**, LLR 2,959481 rispetto alla soglia 2,944439. Nelle 232 partite della decisione C totalizza 112 vittorie, 42 patte, 78 sconfitte e **133 punti (57,328%)**. Pentanomiale 11 / 10 / 50 / 24 / 21. Con il Bianco 79,5/116, con il Nero 53,5/116. Il punteggio supera il 50% in 14 famiglie su 20. La correlazione fra aperture limita l’interpretazione dei rischi nominali.
- La [cronologia](runs/P03-01-SEL/sessione.json) mostra l’arrivo dell’ID 224 che consente di valutare in ordine le coppie dalla 112 alla 116. Già assegnate 125 coppie. Le 9 ulteriori, con 10 vittorie, una patta e 7 sconfitte per C, restano fuori dal calcolo. Nessuna assegnazione successiva.
- [Controlli](runs/P03-01-SEL/controlli.json) su 250 partite in 818,78 secondi. Otto partite simultanee per 761,70 secondi. In 9 delle 30.456 ricerche fuori libro si è completato il massimo interno di 128 livelli prima del budget. Nessun incidente tecnico. [Prove controllate](runs/P03-01-SEL/prove.log) · [Ricalcolo offline](runs/P03-01-SEL/offline.log) · [Impronte](runs/P03-01-SEL/SHA256SUMS).

La selezione riguarda il gruppo dei sette pesi al budget fissato. Nessun nuovo addestramento, stima Elo, promozione o altra serie.

# P03-01 · Primo ciclo automatico di Andrea

**30 dicembre 2026. Ciclo completato, segnale promettente in attesa di riesame.** [Mandato 8f9ffc4](https://github.com/mosca200/chess-engine/commit/8f9ffc4656f35a6d5c407089ca6cca68fcf8ab1a) · [Piano congelato 7f0a59d](https://github.com/mosca200/chess-engine/commit/7f0a59d4d07a82ab4b0f72fd729bbea778c87ed3) · [Rapporto](runs/P03-01/RAPPORTO.md) · [Comandi](runs/P03-01/comandi.md)

Ramo isolato `esperimenti/p03-01`. Da radice `node ricerca/pilota/avvia.mjs` avvia o riprende la sessione e, dopo il completamento, mostra il rapporto. Una generazione e 1.000 ID unici chiusi in 55 minuti e 6 secondi, incluso il controllo di fine fase. Nessuna interruzione, sostituzione di apertura o partita supplementare.

- Tutte le 480 partite iniziali hanno contribuito al [campione di addestramento](runs/P03-01/campione-1.json.gz) di 5.760 esempi. Rispetto a [S](runs/P03-01/S.pesi), [C](runs/P03-01/C.pesi) cambia avanzamento del pedone da 7 a 5, centralità del cavallo da 4 a 3 e dell’alfiere da 2 a 3, torre in settima da 14 a 17 e bonus dei passati dal 100% al 200%, il massimo ammesso. Invariati i coefficienti del re, −2 e 4.
- Su 1.440 esempi delle 120 partite di [validazione](runs/P03-01/validazione.json), perdita logaritmica media per partita da 0,852712 a 0,843139. C era già congelato. Nessuna seconda ottimizzazione.
- Nella [sfida indipendente](runs/P03-01/sfida.json), C ottiene 204 vittorie, 57 patte e 139 sconfitte, **232,5/400 (58,125%)**. Intervallo descrittivo al 95% da 54,75% a 61,75%, con 10.000 campioni di famiglie intere. C supera il 50% in 16 famiglie su 20. In 76 coppie su 200 ottiene più di un punto, in 88 esattamente uno e in 36 meno di uno.
- [Registri e controlli](runs/P03-01/controlli.json) confermano otto partite in parallelo nelle tre fasi e 116.487 richieste di soli 262.144 nodi. Su 49 turni in 25 partite il motore ha completato il livello massimo interno 128 prima del budget, senza avvisi di sicurezza. Visite totali 30.525.114.825. Oltre le 200 semimosse sono proseguite 94 partite.
- [Prove Release](runs/P03-01/prove.log), [caricamento dei pesi e parità](runs/P03-01/test-engine.log), [ricalcolo offline](runs/P03-01/offline.log) e [impronte](runs/P03-01/SHA256SUMS). Il risultato riguarda le aperture e il budget di questa prova. Nessuna promozione, stima Elo o modifica ai profili.

# P04-05 · Andrea contro Stockfish 19 a forza limitata

**29 dicembre 2026. Serie valida, vantaggio di Stockfish a questa impostazione. In attesa di riesame.** [Mandato 2797945](https://github.com/mosca200/chess-engine/blob/2797945d25f2c86ebe27b6d13909d0757cb687ae/ORCHESTRATORE.md) · [Preregistrazione 7e7acea](https://github.com/mosca200/chess-engine/commit/7e7aceac72db771e7529f659795a8281fd9513a3) · [Rapporto](runs/P04-05/RAPPORTO.md) · [Guida](README.md#p04-05--andrea-contro-stockfish-19-a-forza-limitata)

Ramo `esperimenti/p04-05` dalla base approvata con il bonus per i pedoni passati. Invariati mandato, motori, pesi, test e archivi precedenti. Il nuovo codice di campionamento, acquisizione, verifica e analisi è in [esterno](esterno). Nessuna integrazione in `main`.

- [Calendario](runs/P04-05/aperture.json) da 96 radici distinte, 85 codici ECO e 16 famiglie. Esclusi 174 codici incontrati in prefissi di catalogo riconoscibili e controllate 176.523 classi di posizioni storiche.
- [Unica serie](runs/P04-05/serie.json) con Andrea `725989f` contro Stockfish 19 a `UCI_Elo=1800`, 2 s + 20 ms, 934,685 s. Andrea ottiene **51 vittorie, 8 patte e 133 sconfitte, 55 punti su 192 (28,646%)**. Bianco 37/96, Nero 18/96. [Intervallo al 95%](runs/P04-05/risultati.md) da 21,875% a 35,417% su 10.000 ricampionamenti per famiglia.
- Nessun carico concorrente rilevato, errore grave o esclusione. Verificati 4.315 avvisi di divergenza fra variante e mossa scelta da Stockfish e sei tag ECO diversi dal calendario. Tutte le mosse di libro coincidono. PGN, eventi, log UCI e orologi concordano.
- [Ricalcolo offline](runs/P04-05/offline.log) su clone separato senza motori, 12 test superati e 22 impronte verificate. [Riscontro indipendente](runs/P04-05/riscontro.log) dei 10.000 totali e tre casi in cui Andrea poteva evitare un matto entro due mosse avversarie. L’esito oltre quell’orizzonte resta aperto.

Confronto esplorativo escluso dalla prova finale di superiorità. Nessuna stima di Elo assoluto. Nessuna seconda serie avviata.

# P04-04 · Replica indipendente del bonus per i pedoni passati

**29 dicembre 2026. Replica positiva, in attesa di riesame.** [Mandato c8bc839](https://github.com/mosca200/chess-engine/blob/c8bc8396048f2eb82204abf9e059c3f67a2fb06d/ORCHESTRATORE.md) · [Preregistrazione 55b182a](https://github.com/mosca200/chess-engine/commit/55b182a096427d404e6caac25d06c4679be7a2d4) · [Rapporto](runs/P04-04/RAPPORTO.md) · [Guida](README.md#p04-04--replica-indipendente-del-bonus-per-i-pedoni-passati)

Ho incorporato P04-03 soltanto su `esperimenti/p04-04` con il merge `1356338`. Mandato invariato. Eseguibili del candidato `725989f`, del riferimento `2ec9b4b` e di fastchess riutilizzati con SHA-256 conformi. Motori, pesi, prove esistenti e archivi precedenti intatti.

- [Calendario](runs/P04-04/aperture.json) da 32 blocchi di nove famiglie nuove. Il [controllo](runs/P04-04/separazione.json) esclude collisioni con 120.216 gruppi di posizioni storiche equivalenti, comprese le continuazioni di addestramento e tutte le posizioni di P04-03.
- [Unica serie](runs/P04-04/serie.json) completata in 49 min 15 s, senza anomalie. **328 punti su 576 (56,944%)**, 284 vittorie, 88 patte e 204 sconfitte. [Bootstrap per famiglia](runs/P04-04/risultati.md) con seme 54044, 10.000 campioni e intervallo al 95% da **52,778% a 60,764%**. La cadenza breve e le sole nove famiglie laterali limitano la generalizzazione.
- [Verifica offline](runs/P04-04/offline.log) sul [commit 5bbe537](https://github.com/mosca200/chess-engine/commit/5bbe537254345c3e9d1c7625cb66e8d24f527443) in un clone senza eseguibili. Sette test superati, 19 impronte verificate e 64.707 mosse fuori libro controllate. [Secondo calcolo](runs/P04-04/riscontro.log) concorde su tutti i campioni. Serie chiusa, nessuna promozione automatica su `main`.

# P04-03 · Conferma del bonus per i pedoni passati

**29 dicembre 2026. Conferma positiva, in attesa di riesame.** [Mandato 260376c](https://github.com/mosca200/chess-engine/blob/260376cb510d63832a05069031d4cd43828d7eae/ORCHESTRATORE.md) · [Preregistrazione e9b1f83](https://github.com/mosca200/chess-engine/commit/e9b1f835ed9098a53875f85622b5c476874d8564) · [Rapporto](runs/P04-03/RAPPORTO.md) · [Guida](README.md#p04-03--conferma-del-bonus-per-i-pedoni-passati)

Ho incorporato P04-02 soltanto su `esperimenti/p04-03` con il merge `3d63a27`. Il mandato resta invariato. Eseguibili del candidato `725989f`, del riferimento `2ec9b4b` e di fastchess riutilizzati con SHA-256 conformi. Motori, pesi, prove esistenti e archivi precedenti intatti.

- [Calendario](runs/P04-03/aperture.json) da 24 blocchi di 12 famiglie nuove. Il [controllo](runs/P04-03/separazione.json) esclude collisioni con 65.240 gruppi di posizioni storiche equivalenti, comprese le aperture mai giocate della selezione e le continuazioni di addestramento.
- [Unica serie](runs/P04-03/serie.json) completata in 48 min 29 s, senza anomalie. **318,5 punti su 576 (55,295%)**, 276 vittorie, 85 patte e 215 sconfitte. [Bootstrap per famiglia](runs/P04-03/risultati.md) con 10.000 campioni e intervallo al 95% da **51,823% a 58,420%**. Le aperture laterali e la cadenza breve limitano la generalizzazione.
- [Verifica offline](runs/P04-03/offline.log) sul [commit 13425ab](https://github.com/mosca200/chess-engine/commit/13425ab57d12b4aadef391a2e2b2b9ada5dcf8cd) in un clone senza eseguibili. Sei test superati, 19 impronte verificate e 63.081 mosse fuori libro controllate. [Secondo calcolo](runs/P04-03/riscontro.log) concorde su tutti i campioni. Serie chiusa, nessuna promozione automatica su `main`.

# P04-02 · Selezione del bonus per i pedoni passati

**29 dicembre 2026. Selezione positiva, in attesa di riesame.** [Mandato 1e91385](https://github.com/mosca200/chess-engine/blob/1e913856f5b1534cd44a2083313f8d3e8ab93a12/ORCHESTRATORE.md) · [Piano preregistrato 10c7ebe](https://github.com/mosca200/chess-engine/commit/10c7ebe9e9bc3b1ae1479122a1bdc174f48d408a) · [Rapporto](runs/P04-02/RAPPORTO.md) · [Guida](README.md#p04-02--selezione-del-bonus-per-i-pedoni-passati)

Sul solo ramo `esperimenti/p04-02` ho incorporato P02-06 con merge `5904c1d` e verificato le impronte dei due motori e dell’arbitro. Il mandato resta identico a quello di `origin/main`. C++, pesi, prove esistenti e archivi precedenti sono invariati rispetto al candidato `725989f`.

- L’unica [serie](runs/P04-02/serie.json), partita da zero, si è fermata dopo 89 coppie in 912,729 s. Il candidato ha ottenuto **102,5 punti su 178 (57,584%)**, 97 vittorie, 11 patte e 70 sconfitte. Pentanomiale da 0 a 2 punti `[6, 3, 55, 8, 17]`. Nessuna illegalità, crash, perdita per tempo o coppia incompleta.
- Il [LLR](runs/P04-02/andamento.csv) è passato da +2,92601747 alla 88ª coppia a **+2,94724734** alla 89ª. Prima soglia raggiunta +ln(19) ≈ +2,94443898, confermata dal [calcolo C++](runs/P04-02/riscontro.log). Il valore +30 Elo è l’ipotesi alternativa prefissata. Le 35 famiglie giocate possono introdurre correlazioni fra coppie.
- [Ricalcolo offline](runs/P04-02/offline.log) sul [commit 0d09745](https://github.com/mosca200/chess-engine/commit/0d0974526a9c02a32c3abdd5af57c6e598fed81b) in un clone senza eseguibili. Nove test superati, 320 aperture ricostruite, 20 impronte verificate e 19.905 mosse fuori libro controllate. Serie chiusa. Nessuna promozione automatica su `main`.

# P02-06 · Bonus per i pedoni passati

**29 dicembre 2026. Tecnicamente ammissibile al riesame.** [Mandato 28f18a8](https://github.com/mosca200/chess-engine/blob/28f18a817c1ba72a51f621e8f53ace0002f7e94d/ORCHESTRATORE.md) · [Piano](runs/P02-06/piano.json) · [Modifica 9bc4f69](https://github.com/mosca200/chess-engine/commit/9bc4f69db6931cc0d437d26dfbd332000f4e2195) · [Rapporto](runs/P02-06/RAPPORTO.md) · [Guida](README.md#p02-06--bonus-per-i-pedoni-passati)

Sul ramo `esperimenti/p02-06` l’unico cambiamento di produzione è il bonus simmetrico in `evaluate`. Riferimento `2ec9b4b` ricompilato con hash conforme. La [prima suite](runs/P02-06/suite-iniziale/verifica.json) ha trovato una conferma divenuta positiva. Il caso è conservato con la nuova graduatoria dimostrata e un secondo caso copre ancora la conferma negativa e i suoi arresti. [Suite Release finale](runs/P02-06/suite/verifica.json) superata con 676 confronti minimax e 93 controlli mirati più 20.945 differenziali sul valutatore.

- [Costo e diagnosi](runs/P02-06/diagnosi.md). A 52.428.800 nodi per binario il costo è **+0,1164%**. Un solo sforamento esterno, del riferimento a 50 ms, nessuna riserva. Su `0PU3m` il candidato sceglie `g4h4` in entrambi i giri a 50 ms, il riferimento `a7a5`.
- [Pilota](runs/P02-06/pilota.md). 64 coppie valide, 60 vittorie, 21 patte e 47 sconfitte. **55,078%** dei punti con IC 95% da 47,656% a 61,719% per famiglia. Nessuna illegalità, crash o perdita per tempo. Il pilota lascia incerta la forza relativa.
- [Verifica offline](runs/P02-06/offline.log) superata sul [commit 912a30f](https://github.com/mosca200/chess-engine/commit/912a30f6e4485774df28a666276b8c29d1799d4b) in un clone privo di eseguibili. Sette test, 42 hash e 128 PGN verificati. La decisione su `main` resta all’orchestratore.

# P02-02 · Qualità delle mosse a tempo uguale

**29 dicembre 2026. Esito inconcludente, pronto per il riesame.** [Mandato ebaf645](https://github.com/mosca200/chess-engine/blob/ebaf64579a4727519ee62591a64069d633710c47/ORCHESTRATORE.md) · [Piano](runs/20261229T164709580Z-P02-02/piano.json) · [Rapporto](runs/20261229T164709580Z-P02-02/RAPPORTO.md) · [Tabelle](runs/20261229T164709580Z-P02-02/risultati.md) · [Esempi](runs/20261229T164709580Z-P02-02/esempi.md) · [Guida](README.md#p02-02--qualità-delle-mosse-a-tempo-uguale)

P01-03 integrato dall’orchestratore. Sul ramo `esperimenti/p02-02` ho aggiunto gli [strumenti della prova](qualita) e il registro della singola acquisizione. Stesso Release `bd21237` per ogni ruolo, SHA-256 conforme. Piano in Git prima dell’estrazione, 400 radici e calendario congelati prima di misurare. Nessuna modifica al motore, al banco storico, agli archivi precedenti o al mandato.

A **50 ms** SogliaConferma ottiene 5 scelte favorevoli e 2 sfavorevoli su 800, con 778 mosse uguali, 15 divergenze neutre e zero incerte. Saldo **+0,375 per 100**, IC 95% da −0,453 a +1,151. Il guadagno resta sotto la soglia e l’intervallo comprende zero. Mediogiochi +1,250 e tattiche −0,500 su 400 coppie ciascuno. A 200 ms +0,500 su 800, estremi +0,250 e +0,750. A 65.536 nodi −0,250 su 400.

Il giudice condiviso stima 22 errori comuni su 11 radici a 50 ms, tutti con scelta identica. Nessun matto favorevole mancato da entrambi. Nessuna riserva o sforamento. Su 26 radici SogliaConferma si ferma a profondità 128 con lo stesso matto immediato di PVS. Tutte le coppie sono conservate.

[12 test mirati e ricalcolo offline](runs/20261229T164709580Z-P02-02/offline.log) superati in clone separato senza motore al [commit 37c233d](https://github.com/mosca200/chess-engine/commit/37c233d1178e1ae8854652c7588cad369ef8e0c8). Campione, calendario e risultati riprodotti dai grezzi. L’integrazione in `main` resta all’orchestratore.

# P01-03 · Controlli di legalità pronti per il riesame

**29 dicembre 2026.** [Mandato 74bd665](https://github.com/mosca200/chess-engine/blob/74bd6656c98dc3c230c486da889a22594e6b468d/ORCHESTRATORE.md) · [Modifica 631f6c3](https://github.com/mosca200/chess-engine/commit/631f6c3a94a5801ad7ec41943afb86cbcd32ae59) · [Rapporto e prova di correttezza](runs/20261229T162304625Z-P01-03/RAPPORTO.md) · [Guida](README.md#p01-03--controlli-di-legalità)

L'orchestratore ha approvato P01-02. Riferimento ricompilato `4af6f52`, hash conforme. Sul ramo `esperimenti/p01-03` l'unico intervento di produzione riguarda `Board::legal()`. Fuori scacco individua le possibili inchiodature una volta per generazione. Mantiene i controlli completi per le mosse che possono esporre il re.

| Metodo | Δ tempo totale | IC 95% appaiato | FEN più rapide / uguali / più lente |
|---|---:|---|---:|
| PVS | −35,5653% | da −35,9898% a −35,1358% | 320 / 0 / 0 |
| SogliaConferma | −35,5123% | da −35,9068% a −35,1230% | 320 / 0 / 0 |

**Ammissibile al riesame per l'integrazione.** Entrambi i metodi soddisfano Δ ≤ −3% e limite superiore < 0% prima dell'arrotondamento. Una sola acquisizione, 5.120 misure, nessuna replica scartata. Zero divergenze su 2.240 coppie, 8.960 livelli per binario, 28 tracce e 290 confronti di confine. Due rifiuti di `go mate 1` con ripartenza a d2.

[Test mirati](tests/legalita.mjs) superati prima e dopo sulle 14 FEN. [Suite](runs/P01-03-suite/verifica.json) 12/12, 17 perft, 3.072 ripristini e 92/92 risposte UCI. Log P01-02 identico sui 1.622 casi e 51.636 coppie make/undo. [Ricostruzione senza eseguibili](runs/20261229T162304625Z-P01-03/offline.log) riuscita. Il risultato riguarda i tempi sul campione di sviluppo a profondità 4. Integrazione in attesa dell'orchestratore.

# P01-02 · Controllo dell'ordine legale pronto per il riesame

**29 dicembre 2026.** [Mandato a656f9b](https://github.com/mosca200/chess-engine/blob/a656f9b2cb8900a1ea1ee7ef29612f5fa8c14dd3/ORCHESTRATORE.md) · [Test 95fdc01](https://github.com/mosca200/chess-engine/commit/95fdc01d9a95787a892204df69cfc7d2d936f05c) · [Rapporto e comandi](runs/20261229T155812764Z-P01-02/RAPPORTO.md) · [Guida](README.md#p01-02--ordine-delle-mosse-legali)

L'orchestratore ha approvato P01-01. Il riferimento congelato è `d1fe94f`. Due estrazioni indipendenti in copie separate hanno prodotto [attesi](tests/sequenza/attesi.jsonl.gz) identici byte per byte. Il motore mantiene lo SHA-256 `fe6acb956923868ed1b8f8cdda9bd40b9e1bd0d70acb4d81310ee8548a6da7a8`. Modificati solo test e documentazione, con nuove raccolte sul ramo `esperimenti/p01-02`.

| Controllo | Esito per esecuzione |
|---|---|
| [Suite](runs/P01-02-suite/verifica.json) e [replica pulita](runs/P01-02-replica/verifica.json) | 12/12 gruppi, uscita zero, 17 perft, 3.072 ripristini casuali e 92/92 risposte UCI |
| Ordine, catture e stato | 1.024 FEN del campione (33.932 mosse), 576 storie e 22 casi mirati. Zero differenze su 51.636 coppie make/undo e 1.678.240 risposte nelle liste figlie |
| [Prove negative](runs/P01-02-suite/generatore.log) | Il vecchio controllo per insiemi accetta lo scambio iniziale. Il nuovo respinge scambio, omissione, duplicato, cattura errata e ripristino errato |
| Integrità | Respinti attesi mancanti o alterati. Il produttore rifiuta il candidato come riferimento |

Nessuna divergenza reale da isolare. Resta il limite noto sulle posizioni morte oltre il criterio a una semimossa. Nessuna campagna cronometrata. Consegna per il riesame dell'orchestratore.

# P01-01 · Ordinamento stabile pronto per il riesame

**29 dicembre 2026.** [Mandato fba091c](https://github.com/mosca200/chess-engine/blob/fba091cd7bc10392ab3f37f9affc0b5ea7e9f96d/ORCHESTRATORE.md) · [Modifica 612a0a6](https://github.com/mosca200/chess-engine/commit/612a0a61ba6970b9c66740eda806118f06e0b1d6) · [Rapporto e comandi](runs/20261229T153056529Z-P01-01/RAPPORTO.md) · [Guida](README.md#p01-01--verificare-il-costo-dellordinamento)

**Ammissibile al riesame per l'integrazione.** Sul ramo `esperimenti/p01-01`, `order` calcola al massimo una priorità per elemento e preserva l'ordine dei pareggi. Il riferimento ricompilato coincide con il binario atteso. Piano registrato prima della modifica. Unica acquisizione sul campione di sviluppo con calendario conforme.

| Metodo | Δ tempo totale | IC 95% appaiato | FEN più rapide / uguali / più lente |
|---|---:|---|---:|
| PVS | −22,9688% | da −24,4415% a −21,5901% | 320 / 0 / 0 |
| SogliaConferma | −22,4458% | da −23,8532% a −21,1099% | 320 / 0 / 0 |

Il [test di sequenza](tests/modules/order.cpp) passa prima e dopo su 9.293 liste e 380.363 mosse e rileva lo scambio artificiale. [Suite](runs/P01-01-suite/verifica.json) 12/12. Zero divergenze su 2.240 coppie, 8.960 livelli per binario, 28 tracce e 290 confronti di confine. Due rifiuti validi di `go mate 1` con ripartenza a d2.

Tutte le 5.120 misure sono incluse, anche la singola replica più lenta di SogliaConferma. Confermati sul CSV i due criteri congiunti (Δ ≤ −3% e limite superiore < 0%) e ricostruiti i derivati senza eseguibili. Il risultato riguarda i tempi su questa macchina a profondità 4. Integrazione in `main` in attesa della decisione dell'orchestratore.

# R01-REV3 · Controlli del banco pronti per il riesame

**29 dicembre 2026.** [Mandato f6e45a6](https://github.com/mosca200/chess-engine/blob/f6e45a655c58bacc26643df5dcb6dc10fea769ac/ORCHESTRATORE.md) · [Codice 9c7aa62](https://github.com/mosca200/chess-engine/commit/9c7aa6218476a0d600242aaf12c680b95445adfe) · [Rapporto e comandi](runs/20261229T150505303Z-R01-REV3/RAPPORTO.md) · [Guida](README.md#r01-rev3--verificare-la-ripartenza-e-i-dati-riletti)

| Controllo | Sulla base | Su REV3 |
|---|---|---|
| Ripartenza AlphaBeta | 2/14 test | 14/14. Sei alterazioni respinte direttamente e con sigilli aggiornati. Validi gli otto recuperi storici. |
| Partite, orologi e mate | 3/18 | 18/18. Falsi terminali respinti prima del prossimo comando. Nelle partite i reclami sono verificati rispetto a storia e mossa. |
| PGN | 0/7 | 7/7. Origine e tag verificati. Il commento legittimo passa e i quattro PGN di R01 restano identici. |
| Indice e JSONL | 0/22 | 22/22. Chiavi duplicate riconosciute in entrambi gli ordini, anche annidate o con escape. |

[Prima](runs/20261229T150505303Z-R01-REV3/prima.log) 5/61, [dopo](runs/20261229T150505303Z-R01-REV3/dopo.log) 61/61. [Nove comandi REV2](runs/20261229T150505303Z-R01-REV3/storico.log) con uscita 0. I confronti REV2 e REV1 e le raccolte R01 `parita` e `finale` si ricostruiscono senza eseguibili. Confermata la continuità. Superati anche trasporto simulato, dati a flusso, statistiche e profilo.

Motore, opzioni, piani, risultati precedenti e mandato invariati. Nessuna nuova acquisizione, misura di prestazioni o sessione di addestramento. Nessun controllo richiesto rimane aperto. Consegna ferma per il riesame. Seguono le schede precedenti.

---

# R01-REV2 · Banco pronto per il riesame

**29 dicembre 2026.** Il banco ora reclama la patta alla 16ª semimossa quando una presa en passant è impedita dall’inchiodatura. Le quattro partite R01 conservano risultato, durata e PGN originali. Il motore C++, le opzioni, i pesi e le modalità di ricerca sono invariati. Nessuna nuova campagna di velocità, forza o addestramento.

[Codice d9770aa](https://github.com/mosca200/chess-engine/commit/d9770aa4a353fa08ed7acd165bfb16a97e197e15) · [Rapporto e comandi](runs/20261229T142904084Z-R01-REV2/RAPPORTO.md) · [Prima](runs/20261229T142904084Z-R01-REV2/prima.log) · [Dopo](runs/20261229T142904084Z-R01-REV2/dopo.log) · [Piano v3](banco/piani/r01-rev2.json) · [Manifesto](runs/20261229T142904084Z-R01-REV2/confronto/manifesto.json) · [Risultati](runs/20261229T142904084Z-R01-REV2/confronto/derivati/risultati.md)

| Controllo | Esito |
|---|---|
| [Partite](banco/test/partite.mjs) | 13/13 test. Otto esiti a colori invertiti conformi. Con la presa legale, partita incompleta a 16 e patta alla 17ª se il limite è 20. Quattro matti storici a 125, 125, 99 e 99 semimosse. |
| [Cataloghi UCI](banco/test/annunci.mjs) | 14/14 test su annunci e attese. Respinte 372 alterazioni dei cataloghi sia nel controllo di acquisizione sia in rilettura. Altre 12 copie dell’indice con sigillo valido respinte per fase e ruolo. |
| [Ripartenze e terminali](banco/test/negativi.mjs) | Respinte 148 alterazioni, di cui 78 accettate sulla base. Conservati tre stop storici, tre rifiuti e i recuperi a d2. |
| [Suite](runs/R01-REV2-suite/verifica.json) e [confronto unico](runs/20261229T142904084Z-R01-REV2/esecuzione.log) | 11 gruppi superati, 92/92 risposte UCI e 13 arresti. Tra R01 e REV1 coincidono una coppia ordinaria e 16 confronti di confine. Entrambi rifiutano `go mate 1` e ripartono con `b1c3`. |

[Rilettura senza eseguibili](runs/20261229T142904084Z-R01-REV2/senza-eseguibili.log) e [ricostruzioni storiche](runs/20261229T142904084Z-R01-REV2/storico.log) riuscite, continuità R01 confermata. I vecchi piani non salvavano gli annunci della sessione `mate`. Per binari storici sconosciuti rimane il [limite della prima identificazione](README.md#r01-rev2--verificare-annunci-risposte-e-partite). I quattro binari pubblicati hanno identità note.

Consegna ferma per il riesame. Seguono le schede precedenti.

---

# R01-REV1 · Quattro correzioni pronte per il riesame

**29 dicembre 2026.** [Intervento b9582db](https://github.com/mosca200/chess-engine/commit/b9582db9359201d34bf8e9f68f0969095eeaa80e) sul [mandato 03446f6](https://github.com/mosca200/chess-engine/blob/03446f640cefe77992c1149dc31e642f1f2dbfe5/ORCHESTRATORE.md). Il riferimento è `469a167`, ricompilato e conservato prima di cambiare il parser. Nel motore cambia soltanto [readGo](src/uci/parser.cpp). Algoritmi, pesi, TT, opzioni e valori predefiniti restano quelli di R01.

[Rapporto e comandi](runs/20261229T140529307Z-R01-REV1/RAPPORTO.md) · [Prima](runs/20261229T140529307Z-R01-REV1/prima.log) · [Dopo](runs/20261229T140529307Z-R01-REV1/dopo.log) · [Suite](runs/R01-REV1-suite/verifica.json) · [Piano](banco/piani/r01-rev1.json) · [Confronto](runs/20261229T140529307Z-R01-REV1/confronto/derivati/risultati.md) · [Rilettura senza eseguibili](runs/20261229T140529307Z-R01-REV1/senza-eseguibili.log)

| Controllo | Prima | Dopo |
|---|---|---|
| Orologi | I cinque comandi incompleti richiedevano uno stop esterno a 250 ms. | Cinque rifiuti con diagnostica e un solo `bestmove 0000`. Cinque `readyok` e ripartenze legali a d2 sulla stessa posizione in PVS con profilo Summary. Dieci controlli validi. |
| Terminali | Tre falsi errori a 4.096 visite. Uno stallo inventato aggirava la verifica a d2. | Il banco calcola la causa dalla posizione e dalla storia. Sui due eseguibili, per ciascuno, 21 risposte valide accettate e 12 alterazioni respinte. |
| Annunci | Due cataloghi moderni uguali erano respinti. | Acquisizione e rilettura accettano R01 come riferimento e l’aggiunta storica di ProfileSearch. Le alterazioni del catalogo vengono respinte. |
| `go mate 1` | `old` doveva sempre attendere lo stop. | Il piano v2 fissa l’attesa per ogni eseguibile. Provate le tre coppie richieste. Il piano v1 conserva le attese storiche. |

La Release supera 11 gruppi, 92 comandi UCI su 92 e 13 arresti nella suite standard. Il confronto congelato conta una coppia ordinaria, 16 confronti di confine e due rifiuti di `go mate 1` con recupero a d2. Nessuna divergenza deterministica. Riletti byte per byte i prodotti di `parita` e `finale` e confermata la continuità. I tempi delle campagne storiche provengono dai loro dati originali.

Nessun controllo obbligatorio aperto. Nessun nuovo esperimento o addestramento. L’incarico si ferma qui per il riesame. Il testo seguente documenta la consegna precedente.

---

# R01 · Refactor completato per il riesame del direttore

**24 dicembre 2026.** Il motore conserva l'albero misurato e le decisioni. Entrambi i controlli di costo sono superati. Il tempo totale scende del **7,17% in PVS** e del **7,28% in SogliaConferma**. AlphaBeta resta la modalità predefinita. PVS è il riferimento, SogliaConferma senza riuso il controllo. Soglia e SogliaU3 rimangono disponibili. Il direttore ha archiviato il riuso sistematico delle difese dopo T03-04. `ReuseDefense` resta spento.

[Rapporto architetturale](runs/20261224T104958708Z-R01/RAPPORTO.md) · [Guida tecnica](README.md) · [Riferimento](runs/20261224T104958708Z-R01/riferimento/identita.log) · [Parità prima delle correzioni](runs/20261224T104958708Z-R01/parita/derivati/risultati.md) · [Manifesto finale](runs/20261224T104958708Z-R01/finale/manifesto.json) · [Risultati](runs/20261224T104958708Z-R01/finale/derivati/risultati.md) · [PGN](runs/20261224T104958708Z-R01/finale/derivati/partite.pgn)

## Mappa prima e dopo

| Prima | Ora |
|---|---|
| `src/board.cpp` riuniva posizione e regole | [Stato reversibile](src/board.cpp) e [notazione, legalità, storia e risultato](src/position) |
| `src/search.cpp` gestiva valutazione, ordine, memoria, politiche e ricorsione | [Approfondimento iterativo](src/search.cpp), [selettore](src/selection.hpp) e [moduli del nucleo](src/engine). Una sola ricerca locale per AlphaBeta, PVS, quiescenza e verifiche |
| `src/uci.cpp` gestiva l'intero protocollo | [Catalogo, parser, sessione e osservatori](src/uci). Nuova diagnostica `ProfileSearch` predefinita su `Off` |
| Build e verifica separate, controlli non ricorsivi | [Provenienza](build-tools) generata in compilazione, registri e prodotti ricontrollati prima e dopo la suite |
| Acquisizioni storiche in `misure`, `ordine`, `replica`, `difese` | [Banco unico](banco/prova.mjs) per nuove prove con ID espliciti, campione e piano autonomi. [Verificatore degli archivi](archivio/verifica.mjs) per le cinque campagne storiche |

Il [contratto](src/engine/verification.hpp) distingue lo stato prima della verifica dalla risposta. Nella [prova architetturale](runs/R01-finale/modulo_decision.log) le due politiche condividono 29 domande, storia, TT da 120 MiB, nove candidate e 154 visite spese. Alla prima rivale d4, nella finestra [23,24], Soglia sceglie `c2d2` e ottiene un limite superiore di −1 in 18 visite. SogliaConferma sceglie `c2d3` e ottiene un limite inferiore di +31 in 36. Entrambe completano d4 con `c2d3`. Fermate a 155 visite conservano i limiti e d3 `c2d3 [23,29999]`.

## Matrice di verifica

| Prova | Atteso | Osservato |
|---|---|---|
| [Riferimento](runs/20261224T104958708Z-R01/riferimento/verifica.json) e [ripristino](runs/20261224T104958708Z-R01/archivi.log) | Binario separato prima delle modifiche, stesso SHA-256 di d5894d7 | 25 hash concordi, 5 gruppi superati, ricompilazione identica |
| [Build](runs/R01-finale/build.json) e [prove negative](runs/20261224T104958708Z-R01/provenienza.log) | Rifiuto prima dei test se cambiano gli input o i prodotti | 5 alterazioni rilevate, sorgente e test annidati eseguiti, ricompilazione del sorgente retrodatato da 713 a 714 |
| [Suite finale](runs/R01-finale/verifica.json) | Tutti gli oracoli precedenti invariati e nuove prove di confine | 11 gruppi in 8,881 s. 17 perft, 3.072 ripristini, 33.932 mosse su 1.024 FEN, [644 confronti minimax](runs/R01-finale/minimax-sintesi.log) con e senza TT, 92/92 risposte UCI, 13 stop e PGN |
| [Banco](runs/20261224T104958708Z-R01/banco.log) | Divergenze e copie corrotte rilevate | 17 coppie dell'autoprova, 28 alterazioni di risposte respinte. Respinti anche duplicati, troncamenti, prove mancanti, configurazioni mescolate e prodotti alterati |
| [Equivalenza e continuità](runs/20261224T104958708Z-R01/continuita.log) | Nessuna divergenza deterministica prima e dopo le correzioni | Per campagna 2.240 coppie, 8.960 livelli, 28 coppie con traccia e 290 confronti di confine. Sono inclusi 56 a d5 e 56 ripetizioni senza reinviare la posizione |
| [Orologi e partite](runs/20261224T104958708Z-R01/finale/derivati/risultati.md#orologi-reali) | Risposte legali e singole, recupero, 4 PGN riletti | 48 ricerche, 0/24 sforamenti a tempo nella campagna, 8 ripartenze. Quattro matti a 125, 125, 99 e 99 semimosse. 432 ricerche da 4.096 visite, linee identiche a colori invertiti, zero errori e timeout |
| [Archivi](runs/20261224T104958708Z-R01/archivi.log) e [clone pulito](runs/20261224T104958708Z-R01/clone.log) | Ricostruzione byte per byte | 369 file storici verificati e 25 prodotti ricalcolati. Entrambe le prove R01 rilette senza eseguibili. Ricompilati 10 eseguibili con gli stessi hash |

## Misure e limiti

[5.120 tempi](runs/20261224T104958708Z-R01/finale/derivati/tempi.csv), quattro repliche per cella, 320 FEN, a d4 senza riuso. PC AMD Ryzen 3 7320U, Windows x64, C++20 Release, Node.js 24.14.0. Due processi persistenti preriscaldati, una ricerca per volta. Seme 41001 e 3.840 precedenze bilanciate. Gli intervalli al 95% usano 10.000 ricampionamenti per FEN, repliche unite, seme 123456789. Il margine richiede l'estremo superiore entro +3%.

| Metodo | Totale storico → nuovo (ms) | Mediana (ms) | p95 (ms) | Rapporto delle somme, variazione e IC 95% |
|---|---:|---:|---:|---:|
| PVS | 40.176,767 → 37.296,062 | 26,029 → 23,666 | 76,592 → 72,932 | −7,1701% [−8,0541%, −6,2704%] |
| SogliaConferma | 41.763,153 → 38.723,558 | 26,045 → 23,792 | 77,673 → 73,835 | −7,2782% [−8,0351%, −6,5673%] |

Picco residente del processo da 124,641 a 124,625 MiB. Raccolta finale in 351,512 s, inclusi 160,229 s per la fase di costo. Il [profilo separato](runs/20261224T104958708Z-R01/finale/derivati/profilo.md) riconcilia 640 ricerche e 2.560 livelli. Quiescenza all'89,35% delle visite in PVS e all'88,90% in SogliaConferma. L'1% delle sequenze più costose assorbe il 21,92% e il 21,45% delle visite in quiescenza. Tra le tre componenti cronometrate domina la generazione legale completa. I tempi strumentati non misurano il consumo CPU.

- [Scadenza](runs/R01-finale/modulo_budget.log) e [parser](src/uci/parser.cpp) corretti solo dopo la parità. L'ultima visita disponibile può completare il livello. Stop e scadenza nell'ultima foglia conservano la decisione precedente o la riserva. La [regressione intermedia](runs/R01-correzioni/prima-divergenza.log) sullo stop dopo una risposta già accettata è stata corretta e [riverificata](runs/R01-confini/verifica.json). `go mate 1` richiedeva uno stop esterno. Ora il motore lo rifiuta in 0,248 ms nella prova finale, con un solo `bestmove 0000` e recupero a d2.
- [Limite storico sulle posizioni morte](runs/R01-finale/modulo_position.log). Un muro di pedoni con 1.152 configurazioni senza scacco rimane classificato in corso. I controlli sul materiale e sulle catture forzate a una semimossa sono sufficienti solo nei casi riconosciuti.
- [Suite supplementare del clone](runs/20261224T104958708Z-R01/clone.log). Due ritardi esterni con AlphaBeta, 1,005 ms a fronte di 1 e 81,935 ms a fronte di 60. Tempi interni di 0 e 57 ms. Già a d1 del secondo caso il lettore osserva circa 28,4 ms a fronte di 2 interni. Origine del ritardo esterno non isolata, nessun blocco o risposta illegale. I tempi brevi non sono garantiti.
- I confronti riguardano il campione di sviluppo. Nessuna inferenza Elo, nuova potatura, modifica dei pesi o campagna di addestramento.

## Comandi eseguiti

Dalla radice del repository, dipendenze come nella [guida](README.md#compilare-e-verificare). Gli ID delle suite già pubblicate sono occupati. L'esecuzione di verifica senza `-Id` ne crea uno nuovo. I comandi delle acquisizioni originali sono nei log di [parità](runs/20261224T104958708Z-R01/parita/esecuzione.log) e [raccolta finale](runs/20261224T104958708Z-R01/finale/esecuzione.log).

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
node .\ricerca\build-tools\test.mjs
node .\ricerca\archivio\ripristina.mjs
node .\ricerca\archivio\scadenza.mjs
node .\ricerca\archivio\test.mjs
node .\ricerca\archivio\verifica.mjs
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/parita
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/finale
node .\ricerca\banco\test\continuita.mjs 20261224T104958708Z-R01/parita 20261224T104958708Z-R01/finale
```

Per ripristinare il riferimento, `ripristina.mjs` usa i sorgenti del commit `d5894d75ffe76d24f8d91b0f28375b1e92ff30f3` in isolamento e conserva il binario in `ricerca/.tools/ripristino/d5894d7/motore.exe`. SHA-256 storico `decf26760a5f1fbe4844e1da386c5e5bd69756d8b697a9f6eb4aa7f8d241817e`. SHA-256 R01 `d75122f0a0da2a394628cf382b557b07f8ae89b99f645a0f0df36b7c972bc30d`. Il [manifesto](runs/20261224T104958708Z-R01/finale/manifesto.json) fissa la revisione `0413d4829fe4bbd74a196e7f65025a067eb82c73` senza modifiche locali.

## Riesame del direttore

Nessuna verifica obbligatoria di R01 resta aperta. La [raccomandazione motivata](runs/20261224T104958708Z-R01/RAPPORTO.md#un-solo-esperimento-proposto-al-direttore) è misurare, prima di addestrare, quanto cambierebbe la mossa alla scadenza scegliendo fra rivale e conferma dallo stesso prefisso, con storia, TT e budget equivalenti. La proposta è separata dai risultati. Attendo la decisione del direttore.

```text
R01 · Motore e strumenti riorganizzati, pronto al riesame.
Modifica · Politica, decisione, risolutore, TT, budget e UCI separati.
File · ricerca/src, banco, build-tools, archivio, tests e runs/20261224T104958708Z-R01.
Riproduzione · node ricerca/banco/prova.mjs verifica 20261224T104958708Z-R01/finale
Atteso · Identità dei contatori e limite superiore del costo entro +3%.
Osservato · 0 divergenze su 2.240 coppie, 28 tracce e 290 confini per campagna.
Confronto · PVS −7,17% [−8,05%, −6,27%], SogliaConferma −7,28% [−8,04%, −6,57%].
Difetti · Scadenza e go mate 1 corretti. Stop dopo l'ultima risposta preservato.
Limiti · Posizioni morte parziali, due ritardi esterni sul clone, forza ignota.
Costo · 5.120 tempi in 160,229 s, 640 profili, 4 PGN, 25 prodotti storici identici.
Decisione · AlphaBeta predefinito, riuso spento, arresto per il direttore.
Proposta · Quantificare il vantaggio della scelta perfetta a budget uguale.
```

---

## Storico delle consegne

T03-04 è stato approvato dal direttore come risultato negativo. I testi seguenti conservano lo stato dei precedenti riesami alla data di ciascuna consegna.

# T03-04 · Riuso delle difese consegnato per il riesame

**24 dicembre 2026 · Il riuso aumenta il costo in entrambi i metodi.** Sulle 320 FEN di sviluppo, a d4 SogliaConferma richiede **522.013 visite in più (+14,3641%, IC 95% da +10,5984% a +18,3456%)**. Anche il tempo esterno cresce dell’**8,8205%**. In PVS le visite aumentano del **17,4656%** e il tempo del **10,8258%**. Con il [criterio fissato dal direttore](https://github.com/mosca200/chess-engine/blob/6feb410bacf215fa029b7b8d3e9b8a411de12f29/ORCHESTRATORE.md) **non raccomando una replica per nessuno dei due metodi**. `ReuseDefense` resta spenta. SogliaConferma senza riuso è il controllo per la ricerca a soglia, PVS il riferimento e AlphaBeta la modalità predefinita.

[Rapporto completo](runs/20261223T233846980Z-T03-04-d4/risultati.md) · [Manifesto](runs/20261223T233846980Z-T03-04-d4/manifest.json) · [Risultati numerici](runs/20261223T233846980Z-T03-04-d4/risultati.json) · [Coppie](runs/20261223T233846980Z-T03-04-d4/coppie.csv) · [Tempi per giro](runs/20261223T233846980Z-T03-04-d4/posizioni.csv) · [Diagnosi](runs/20261223T233846980Z-T03-04-d4/difese.csv) · [Estremi](runs/20261223T233846980Z-T03-04-d4/estremi.json) · [Comandi](README.md#t03-04--riuso-delle-difese) · [Verifiche](runs/20261223T233846980Z-T03-04-d4/verifica-strumenti.log)

## Intervento e controlli

Solo durante l’iterazione d4, il padre conserva l’ultima candidata confutata e la risposta legale che ha causato il taglio beta nel figlio. Per un’altra candidata, la risposta viene cercata nella lista legale e provata dopo la mossa TT valida o in testa. Le rimanenti mantengono il proprio ordine. La coppia è locale, non contiene valori e si estingue col padre. Si applica anche alle difese tranquille e distingue le promozioni. Nessun intervento in quiescenza o sull’ordine iniziale e lo spareggio delle candidate alla radice.

- [Compilazione Release](runs/20261223T233528650Z-T03-04/compilazione.log) e [cinque gruppi di test](runs/20261223T233528650Z-T03-04/verifica.json) superati. I 17 perft, 3.072 ripristini e 33.932 mosse di 1.024 FEN confrontate con chess.js concordano. Il protocollo ha restituito un solo `bestmove` per ciascuno dei 92 `go`, con 13 arresti e PGN verificato.
- Ai 484 confronti precedenti si aggiungono [160 confronti minimax esaustivi](runs/20261223T233528650Z-T03-04/minimax.log) su dieci piccole posizioni fino a d4, con e senza TT. Verificate mossa e valutazione esatta PVS, mossa, limiti e 915 risposte individuali di SogliaConferma, di cui 269 a d4. Nessuna differenza su 744.351 visite di riferimento della nuova prova.
- Nelle [prove mirate](runs/20261223T233528650Z-T03-04/controllo.log) la tranquilla `g7f6` passa dal secondo al primo posto in entrambi i metodi, taglia a −140 in due visite e consente di interrompere durante la prima. Con TT, a 216 nodi in PVS e 388 in SogliaConferma, entrambi recuperano la decisione d3 `c2d3`. Senza TT lo stesso avviene a 203 e 410 nodi. Il `go` successivo riproduce d4.
- In conflitto con `h8e8` della TT, `h8a8` sale dal posto 19 al secondo e costa 11 visite senza tagliare. Taglia poi `h8d8`. Verificati anche la coincidenza con la TT, il rifiuto di una risposta illegale, nuove domande sulla stessa candidata, isolamento fra padri, uscite immediate e inattività fuori modalità e fuori iterazione. Le domande ripetute usano due posizioni mirate, dato che i limiti fail-soft con e senza TT possono cambiare il seguito.

## Misure e decisione

Un solo [calendario congelato](runs/20261223T233846980Z-T03-04-d4/calendario.jsonl.gz) con seme `30304` sulle 160 brevi e 160 lunghe di T03-02. Nessuna delle 960 FEN di T03-03. Quattro giri appaiati per configurazione, ciascun posto e ciascuna delle 12 precedenze immediate coperti una volta per FEN. Un solo eseguibile, un thread, TT di 120 MiB con nuova generazione a ogni ricerca. Otto riscaldamenti fuori campione. Cronometro da `go depth 4` a `bestmove`, gestione dei suggerimenti inclusa.

Tutte le [5.120 ricerche](runs/20261223T233846980Z-T03-04-d4/misure.jsonl.gz) hanno completato d4. Le configurazioni spente riproducono i 2.560 livelli storici e fino a d3 coincidono con le rispettive varianti accese. A ogni livello le quattro mosse concordano, i valori PVS coincidono e rientrano nei due intervalli a soglia. Le [1.280 tracce separate](runs/20261223T233846980Z-T03-04-d4/tracce.jsonl.gz) confermano le decisioni e i conteggi. [Controllo con chess.js](runs/20261223T233846980Z-T03-04-d4/legali.json) su 1.778.848 figli ordinari, 756.547 suggerimenti esaminati, 100.571 illegali e 415.495 cambi di ordine. Nessuna discrepanza.

| Metodo | Riuso | Visite solo d4 | Cumulativo | Tempo totale (ms) | Mediana / p95 (ms) |
|---|---|---:|---:|---:|---:|
| SogliaConferma | Spento | 3.634.138 | 4.680.059 | 41.738,915 | 26,152 / 80,128 |
| SogliaConferma | Acceso | 4.156.151 | 5.202.072 | 45.420,499 | 29,092 / 82,527 |
| PVS | Spento | 3.383.323 | 4.448.713 | 40.034,148 | 25,908 / 77,239 |
| PVS | Acceso | 3.974.239 | 5.039.629 | 44.368,165 | 29,032 / 81,706 |

Per le visite conto una volta ogni FEN, sottraendo d3 dal cumulativo d4. Per il tempo uso le 1.280 ricerche per riga. I 10.000 ricampionamenti per FEN con seme `123456789` tengono insieme i quattro giri e tutte le configurazioni, ricalcolando le variazioni delle somme con intervalli percentili al 95%.

- **SogliaConferma** risparmia visite su 44 FEN e ne aggiunge su 276, senza parità. Il tempo aumenta di 3.681,585 ms (IC della variazione da +6,4894% a +11,1414%). È più rapida su 50 FEN e più lenta su 270.
- **PVS** risparmia visite su 33 FEN e ne aggiunge su 287, senza parità. Il saldo è +590.916 visite (IC da +13,9986% a +21,0245%) e +4.334,018 ms (IC da +8,8422% a +12,8289%). È più rapida su 41 FEN e più lenta su 279.
- **SogliaConferma meno PVS** sulle variazioni relative dà −3,1014 punti percentuali (IC da −5,6227 a −0,9177). SogliaConferma subisce l’aggravio relativo minore. Il suo divario da PVS scende da 250.815 visite (+7,4133%) a 181.912 (+4,5773%). Entrambi i metodi spendono di più con il riuso.

## Perché il taglio non basta

| Metodo | Anticipate e provate | Tagli | Senza taglio | Visite nei fallimenti | Visite distinte |
|---|---:|---:|---:|---:|---:|
| SogliaConferma | 183.324 | 159.254 | 24.070 | 266.532 | 265.468 |
| PVS | 185.876 | 164.149 | 21.727 | 253.742 | 252.578 |

La colonna finale unisce gli intervalli di visita delle prove fallite annidate. Il saldo è misurato sull’intera iterazione. Sui tre ply ordinari SogliaConferma aggiunge 11.481 visite e PVS ne risparmia 897. La quiescenza, a regole invariate, registra rispettivamente **510.532 e 591.813 visite in più**.

- In SogliaConferma gli estremi sono `02y4j` (−23.550) e `03eEH` (+21.404). Nella seconda posizione la prima anticipazione `b2d4` costa sei visite senza tagliare. Lo stesso figlio passa da 21 a 27 visite.
- In PVS gli estremi sono `022Py` (−15.833) e `03SUf` (+18.819). In `03SUf`, dopo `e1e5 c6e5 a2a4`, `e5d3` taglia ma il figlio costa 14 visite. Nell’ordine originale `e5g4` tagliava in un figlio da quattro visite. Il [rapporto](runs/20261223T233846980Z-T03-04-d4/risultati.md#tracce-agli-estremi) distingue l’effetto locale dal saldo di ogni FEN.

La raccolta con le tracce è durata 241,317 s. Verificati i sei prodotti byte per byte senza motore e i riepiloghi storici da T02-01C a T03-03. Un ricalcolo indipendente dalle righe UCI conferma le 15 stime complessive e gli estremi dei rispettivi intervalli. Nessuna prova richiesta rimasta aperta. Limiti della prova sono la profondità fissa, le possibili affinità tra posizioni di sviluppo e la dipendenza dei tempi da macchina e carico. Nessuna conclusione Elo. Nessun addestramento o ulteriore esperimento.

### Resoconto copiabile

```text
T03-04 · Provata l’ultima difesa locale fra sorelle in SogliaConferma e PVS soltanto a d4.
Modifiche in ricerca/src, tests e difese. Rapporto in ricerca/runs/20261223T233846980Z-T03-04-d4/risultati.md.
node .\ricerca\difese\riepilogo.mjs 20261223T233846980Z-T03-04-d4 --verifica
Attese e osservate 320 FEN, 5.120 ricerche, 1.280 tracce, zero divergenze. Suite Release superata.
SogliaConferma acceso meno spento +522.013 visite (+14,3641%, IC 95% da +10,5984% a +18,3456%).
PVS +590.916 visite (+17,4656%, IC 95% da +13,9986% a +21,0245%).
Differenza −3,1014 punti (IC da −5,6227 a −0,9177). Divario da PVS +7,4133% spento, +4,5773% acceso.
In 03eEH b2d4 costa sei visite senza taglio. La posizione costa 21.404 visite in più.
Tempi esterni +8,8205% e +10,8258%. Raccolta con tracce 241,317 s. Nessuna stima Elo.
Non raccomando repliche. ReuseDefense resta spenta, PVS riferimento e AlphaBeta predefinito.
Prossima prova da definire dal direttore dopo il riesame. Lavoro fermo.
```

---

# T03-03 · Resoconto storico approvato in T03-04

**24 dicembre 2026 · Risparmio replicato.** Su 960 nuove posizioni SogliaConferma riduce di **268.326** le visite del quarto livello rispetto a Soglia (**−2,5051%, IC 95% da −3,6667% a −1,4675%**). Il tempo esterno totale fino a d4 scende di **1.469,094 ms (−1,6476%, IC 95% da −2,5096% a −0,8547%)**. Il campione è completo e i controlli sono superati. Secondo il [criterio del direttore](https://github.com/mosca200/chess-engine/blob/4024c727b7ee2f5d3649572261a5df1b00e3b6de/ORCHESTRATORE.md) raccomando di **proseguire con la variante**. SogliaConferma resta disattivata. AlphaBeta resta predefinito.

[Rapporto](runs/20261223T230937570Z-T03-03-d4/risultati.md) · [Risultati numerici](runs/20261223T230937570Z-T03-03-d4/risultati.json) · [Dati appaiati](runs/20261223T230937570Z-T03-03-d4/coppie.csv) · [Tempi per replica](runs/20261223T230937570Z-T03-03-d4/posizioni.csv) · [Manifesto](runs/20261223T230937570Z-T03-03-d4/manifest.json) · [Riproduzione](README.md#t03-03--replica-su-960-posizioni) · [Controlli e ricostruzione](runs/20261223T230937570Z-T03-03-d4/verifica-strumenti.log)

## Campione e controlli

Ho ricostruito i [1.760 problemi storici](runs/20261223T230937570Z-T03-03-d4/storico.jsonl.gz) dai registri del laboratorio, comprese le 320 FEN di sviluppo. Dopo i filtri su ID, lunghezza e temi, il frammento storico conteneva solo 454 brevi. Il [prefisso di 4 MiB](replica/dati/fonte.json) dello stesso [database Lichess](https://database.lichess.org/#puzzles) coincide nei primi 512 KiB con l’originale. Dal bacino delle prime 32.768 righe complete, ordinate per ID e permutate con seme `30303`, sono bastate 4.300 righe per raggiungere 480 brevi e 480 lunghe. Ho conservato [esclusioni](runs/20261223T230937570Z-T03-03-d4/esclusioni.jsonl.gz) e [controlli di sovrapposizione](runs/20261223T230937570Z-T03-03-d4/campione.json).

Le 960 radici provengono da 960 partite diverse, senza riusi interni o storici per ID, partita, posizione normalizzata o simmetria ammessa. Il Bianco è al tratto in 504 FEN, il Nero in 456. Sono note 58 famiglie di apertura per 284 problemi, di cui 53 famiglie presenti anche nello storico. chess.js 1.4.0 ha verificato tutte le sequenze e concorda con il [generatore C++](runs/20261223T230937570Z-T03-03-d4/generatore.jsonl.gz) su 34.930 mosse legali. Manifesto e [calendario](runs/20261223T230937570Z-T03-03-d4/calendario.jsonl.gz) sono stati congelati e ricontrollati prima delle ricerche. Al motore è stata passata solo la FEN.

Il confronto Git con [e0cf428](https://github.com/mosca200/chess-engine/commit/e0cf4288832bb07e155dcabf8f8004ee9c0e6a80) conferma sorgenti e configurazione invariati. Tutti i 24 hash corrispondono alla [suite Release superata](runs/20261223T223835200Z-T03-02/verifica.json), riutilizzata con il suo binario. SHA-256 del resoconto della suite `b4a630fcae4fcdbb95b0dff31f7dc8e37b2486cec91bc5c29b16151675b7b42a`, del motore `bcdc3a281f09d14dcbc84a50ead76d4aa8e0e4b451197c5932cc8423556826f3`.

Un thread, TT da 120 MiB rinnovata logicamente a ogni ricerca, sei riscaldamenti fuori campione, rotazione di T03-02 con seme `20261223`. Tre repliche appaiate per ciascun metodo. Cronometro da `go depth 4` a `bestmove`, comprese selezione e conferma. Nessuna scrittura del programma di misura nell’intervallo.

- Tutte le [8.640 ricerche cronometrate](runs/20261223T230937570Z-T03-03-d4/misure.jsonl.gz) sono complete e riproducono i conteggi. In 11.520 terne per livello la mossa coincide e il punteggio PVS rientra in entrambi gli intervalli. Fino a d3 coincidono anche nodi e limiti degli algoritmi a soglia in tutti gli 8.640 confronti.
- Le [1.920 tracce separate](runs/20261223T230937570Z-T03-03-d4/tracce.jsonl.gz) riproducono le misure. A d4 coincidono le 11.243 domande del prefisso, incluse soglie, risposte e visite. Nei 173 casi senza conferma coincide tutto il livello. In tutti i 787 interventi torna il saldo C − Q − V. [Nessuna anomalia](runs/20261223T230937570Z-T03-03-d4/anomalie.json).
- L’intera [raccolta](runs/20261223T230937570Z-T03-03-d4/raccolta.json) è durata 331,955 s. Sono stati ricostruiti byte per byte i sei prodotti del riepilogo. Verificati anche gli archivi di T02-01C, T03-01 e T03-02, tenuti separati dalle stime della replica.

## Confronti sulle sole nuove FEN

| Metodo | Visite d1–d3 | Solo d4 | Visite d1–d4 | Esterno totale (ms) | Mediana (ms) | p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| SogliaConferma | 2.954.837 | 10.443.039 | 13.397.876 | 87.693,968 | 23,067 | 78,685 |
| Soglia | 2.954.837 | 10.711.365 | 13.666.202 | 89.163,062 | 23,514 | 80,572 |
| PVS | 2.946.600 | 9.924.540 | 12.871.140 | 85.049,579 | 22,723 | 78,680 |

Il costo del quarto livello è il cumulativo d4 meno il cumulativo d3, una volta per FEN anche senza conferma. I tempi comprendono tutte le 2.880 ricerche per metodo. Gli intervalli percentili usano 10.000 ricampionamenti appaiati per FEN con seme `123456789`, ricalcolando il rapporto delle somme. Per il tempo si tengono insieme le tre repliche. Il criterio richiedeva che il tempo osservato non aumentasse. Anche l’intervallo del tempo resta sotto zero nelle condizioni della prova.

- Rispetto a Soglia, la variante risparmia 403.950 visite in 246 FEN, pareggia in 179 e aggiunge 135.624 visite in 535. Il risparmio netto è di 201.512 visite nelle brevi (−3,9526%) e 66.814 nelle lunghe (−1,1903%). Entrambi gli intervalli per lunghezza sono sotto zero.
- La mediana delle differenze esterne appaiate è +0,024 ms e il p95 è +2,198 ms. Sulla media delle tre repliche la variante è più rapida in 449 FEN e più lenta in 511. Il vantaggio sul totale dipende dall’entità dei risparmi.
- PVS conserva il costo totale minore. SogliaConferma usa il 5,2244% di visite in più al quarto livello, il 4,0924% in più sul cumulativo e il 3,1092% di tempo esterno in più rispetto a PVS.

## Diagnosi della scelta

Le [informazioni disponibili prima della scelta](runs/20261223T230937570Z-T03-03-d4/prima.jsonl) sono separate dagli [esiti](runs/20261223T230937570Z-T03-03-d4/dopo.jsonl). C è il lavoro residuo di Soglia dalla prima rivale compresa, Q la conferma, V il lavoro successivo della variante. Nessuna rivale è esclusa immediatamente.

| Esito | FEN | C | Q | V | Risparmio C − Q − V | Meno / uguali / più visite |
|---|---:|---:|---:|---:|---:|---:|
| Il minimo sale | 614 | 5.816.882 | 90.147 | 5.396.764 | +329.971 | 245 / 0 / 369 |
| Il minimo resta invariato | 173 | 1.442.213 | 71.478 | 1.432.380 | −61.645 | 1 / 6 / 166 |
| Interventi | 787 | 7.259.095 | 161.625 | 6.829.144 | +268.326 | 246 / 6 / 535 |

In `08Bsg`, 57 visite alzano il minimo di `c2b3` da 27 a 351 e il risparmio netto è di 30.503 visite. In `01L4j` la conferma di `b6c4` costa 9.844 visite senza alzare il minimo di 134. Il resto della ricerca costa come in Soglia.

**Una scelta perfetta e gratuita lascerebbe un divario da PVS.** Sommando a posteriori il minimo per FEN si ottengono 10.307.415 visite a d4. Sono 403.950 in meno di Soglia e 135.624 in meno di SogliaConferma. Del distacco iniziale di 786.825 visite da PVS ne restano **382.875 (+3,8579%)**. È il limite per questa sola scelta binaria. Nessun selettore addestrato o usato nella ricerca.

La prova riguarda questi mediogiochi tattici a d4. Il ricampionamento assume FEN indipendenti, con possibili affinità di apertura e motivi tattici. I tempi dipendono da macchina e carico. Nessuna conclusione sulla forza di gioco. Lavoro fermo per il riesame.

### Resoconto copiabile

```text
T03-03 · Replica a d4, motore e parametri di e0cf428 invariati.
Modifica del solo campione e degli strumenti in ricerca/replica.
File in ricerca/runs/20261223T230937570Z-T03-03-d4/, rapporto risultati.md.
node .\ricerca\replica\riepilogo.mjs 20261223T230937570Z-T03-03-d4 --verifica
Attese e osservate 960 nuove FEN, 8.640 misure e 1.920 tracce, zero difetti rilevati.
SogliaConferma − Soglia a d4 = −268.326 visite (−2,5051%, IC 95% da −3,6667% a −1,4675%).
Tempo totale −1,6476% (IC 95% da −2,5096% a −0,8547%). Raccolta 331,955 s.
Aggravio in 535 FEN, massimo +9.844 visite in 01L4j.
Scelta perfetta 10.307.415 visite, ancora +382.875 rispetto a PVS.
Risparmio replicato. Raccomando di proseguire, variante disattivata.
Prossima prova da assegnare dal direttore dopo il riesame.
```

---

# T03-02 · Resoconto storico approvato in T03-03

**23 dicembre 2026. A profondità 4 SogliaConferma risparmia 40.441 visite rispetto a Soglia.** La variazione del costo del solo quarto livello è **−1,1006%**, con **IC 95% da −2,2231% a −0,0336%**. Il tempo esterno totale fino a d4 diminuisce di **219,154 ms (−0,7073%)**. Le verifiche sono superate. Secondo il [criterio del direttore](https://github.com/mosca200/chess-engine/blob/6567e2359e7c8e5e9ed11aedb707cf574133ee48/ORCHESTRATORE.md) raccomando di **estendere la prova**. La variante resta disattivata in attesa del riesame.

[Rapporto completo](runs/20261223T224025893Z-T03-02-d4/risultati.md) · [Dati appaiati per FEN](runs/20261223T224025893Z-T03-02-d4/coppie.csv) · [Risultati numerici](runs/20261223T224025893Z-T03-02-d4/risultati.json) · [Configurazione e hash](runs/20261223T224025893Z-T03-02-d4/manifest.json) · [Comandi di riproduzione](README.md#t03-02--conferma-della-favorita-a-profondità-4) · [Verifica degli strumenti e degli archivi](runs/20261223T224025893Z-T03-02-d4/verifica-strumenti.log)

## Intervento e verifiche

`setoption name SearchMode value SogliaConferma` attiva la variante. Solo a d4, quando Soglia interrogherebbe la prima rivale B, la favorita A può ricevere una domanda a L(A)+1. Servono almeno due rivali ammissibili, un aumento del minimo di A già ottenuto con una risposta completa nel livello e un intervallo aperto. Anche la rinuncia consuma l’unica occasione. Dopo la risposta si ricalcola la decisione con le regole ordinarie. AlphaBeta resta predefinito. SogliaU3 è separata e disattivata.

La [compilazione Release da zero](runs/20261223T223835200Z-T03-02/compilazione.log) ha usato Clang e LLD 23.1.8, CMake 4.5.2 e Ninja 1.13.2. Windows x64, Ryzen 3 7320U, Node.js 24.14.0. SHA-256 del motore `bcdc3a281f09d14dcbc84a50ead76d4aa8e0e4b451197c5932cc8423556826f3`. Tutti i cinque gruppi della [suite](runs/20261223T223835200Z-T03-02/verifica.json) sono passati prima delle misure.

- [Minimax esaustivo](runs/20261223T223835200Z-T03-02/minimax.log) ha confermato **484 confronti su 484**. Ai 404 precedenti si aggiungono 80 confronti su cinque radici a d1–d4 con e senza TT, per Soglia e SogliaConferma. Controllate 462 nuove risposte, di cui 114 a d4, con verifica di soglie, intervalli, precedenze e mossa finale.
- In `conferma-si` il minimo di `c2d3` sale da 23 a 31 alla soglia 24. La prima rivale `c2d2` deve raggiungere 32. Alla fine `c2d3` e `c2c3` valgono 140 e prevale `c2d3` per precedenza. In `conferma-no`, `c3c4` risponde 123 alla soglia 124. L’intervallo si chiude a [123,123] e vince poi `d2d3`, senza nuova conferma. Gli altri casi coprono la rivale unica, il minimo iniziale da reclamo e la chiusura prima delle rivali.
- [Prove dirette e arresti](runs/20261223T223835200Z-T03-02/controllo.log) verificano anche la rinuncia con A già esatta e due rivali, l’esclusione di B e il limite di un solo intervento. Alla prima visita della conferma, con budget di 155 e 193 nodi, restano disponibili rispettivamente le decisioni d3 `c2d3` [23,29999] e `c3c4` [123,29999]. Stesso esito con e senza TT. Controllate le ricerche successive e l’assenza di conferme a d1–d3 e d5.
- Confermati i 17 perft, 3.072 ripristini e 33.932 mosse in 1.024 posizioni rispetto a chess.js 1.4.0. [Protocollo UCI](runs/20261223T223835200Z-T03-02/protocollo.log) con 82 comandi `go`, 82 risposte e partita PGN verificata.

## Copertura

Stesse 320 FEN di T03-01, 160 brevi e 160 lunghe, senza esclusioni. Stesso eseguibile per i tre metodi, un thread, TT da 120 MiB con una nuova generazione a ogni `go`. Sei [riscaldamenti fuori campione](runs/20261223T224025893Z-T03-02-d4/riscaldamento.jsonl.gz), poi tre repliche appaiate di `go depth 4`. Calendario con seme `20261223`, verificato contro T03-01 per ogni FEN, replica e posto. Cronometro monotono da `go` a `bestmove`, comprese selezione e conferma. Registrazione su disco fuori intervallo.

Tutte le [2.880 ricerche cronometrate](runs/20261223T224025893Z-T03-02-d4/misure.jsonl.gz) hanno concluso d4 con conteggi riproducibili. In 3.840 confronti per livello la mossa coincide e il punteggio esatto PVS rientra in entrambi gli intervalli. Nei 2.880 confronti fino a d3 coincidono anche visite e intervalli dei due metodi a soglia. Nessuno scostamento nei 2.560 livelli storici di PVS e Soglia, né nelle tracce di Soglia a d3 e d4 rispetto a T03-01.

Le [640 tracce separate](runs/20261223T224025893Z-T03-02-d4/tracce.jsonl.gz) riproducono le misure. A d4 coincidono mossa interrogata, soglia, risposta e visite per tutte le 3.236 domande prima della prima rivale. Nei 46 casi senza intervento coincide l’intero livello. In 43 il livello si chiude senza interrogare rivali e in tre rimane una sola rivale. [Nessuna anomalia](runs/20261223T224025893Z-T03-02-d4/anomalie.json).

## Visite e tempi

Le visite contano ciascuna FEN una volta. Si sottrae il cumulativo d3 dal cumulativo d4 e si confrontano le somme. I 10.000 ricampionamenti appaiati per FEN usano lo stesso ordine per ID e lo stesso seme `123456789` di T03-01. Si ricalcola il rapporto delle somme a ogni estrazione. I tempi includono tutte le 960 ricerche per metodo.

| Metodo | Visite d1–d3 | Solo d4 | Visite d1–d4 | Tempo esterno totale (ms) | Mediana (ms) | p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| SogliaConferma | 1.045.921 | 3.634.138 | 4.680.059 | 30.763,416 | 25,576 | 78,828 |
| Soglia | 1.045.921 | 3.674.579 | 4.720.500 | 30.982,571 | 25,926 | 79,365 |
| PVS | 1.065.390 | 3.383.323 | 4.448.713 | 29.586,318 | 25,334 | 77,199 |

- Rispetto a Soglia la variante risparmia 87.528 visite in 83 FEN, ne usa altrettante in 51 e aggiunge 47.087 visite in 186. Risparmio netto di 27.204 visite nelle brevi e 13.237 nelle lunghe. Gli intervalli dei singoli gruppi includono zero.
- Sulle 960 differenze di tempo esterno variante meno Soglia, mediana +0,035 ms e p95 +2,264 ms. Sulla media delle tre repliche la variante è più rapida in 152 FEN e più lenta in 168, senza parità. Il calo del totale dipende dall’entità dei risparmi. I [tempi di ciascuna replica](runs/20261223T224025893Z-T03-02-d4/posizioni.csv) consentono il confronto appaiato.
- PVS conserva il costo totale minore. Rispetto a PVS la variante spende il 7,4133% in più a d4, il 5,2003% in più sul cumulativo e il 3,9785% in più in tempo esterno. Il [rapporto](runs/20261223T224025893Z-T03-02-d4/risultati.md) riporta i confronti per ogni coppia e per lunghezza.

## Costo della conferma e limiti

Su 3.674.579 visite di Soglia a d4, **1.066.469 (29,0229%)** coprono radice e prefisso prima della prima rivale. Le altre **2.608.110 (70,9771%)** coprono la prima rivale e il lavoro fino alla chiusura. I [dati disponibili alla scelta](runs/20261223T224025893Z-T03-02-d4/prima.jsonl) sono separati dagli [esiti](runs/20261223T224025893Z-T03-02-d4/dopo.jsonl). Nelle 274 FEN con intervento, la differenza di visite d4 coincide sempre con il risparmio netto **C − Q − V**, dove C comprende B e il resto del controllo, Q la conferma e V tutto il lavoro successivo della variante.

| Esito | FEN | C | Q | V | Risparmio netto | Meno / uguali / più visite |
|---|---:|---:|---:|---:|---:|---:|
| L aumenta | 207 | 1.994.004 | 32.780 | 1.894.522 | +66.702 | 82 / 0 / 125 |
| U scende a L | 67 | 613.255 | 30.709 | 608.807 | −26.261 | 1 / 5 / 61 |
| Totale | 274 | 2.607.259 | 63.489 | 2.503.329 | +40.441 | 83 / 5 / 186 |

Tutte le rivali ammissibili hanno ancora U = 29.999 al punto di scelta. **Nessuna viene esclusa subito.** Il lavoro successivo diminuisce di 103.930 visite complessive prima di addebitare le 63.489 visite delle conferme. In `053oa` il minimo sale di 74, la domanda su `f2f4` passa da 6.845 a 1.720 visite e il risparmio netto è 8.762. In `002e8` il minimo sale di un solo punto al costo di 4.546 visite e l’aggravio netto è 4.514. Il rapporto mostra le FEN e le domande decisive per entrambi i casi.

L’estremo superiore dell’intervallo primario è vicino a zero e in più della metà delle FEN il costo aumenta. I risultati riguardano il totale su queste posizioni di sviluppo. Il ricampionamento tratta le FEN come indipendenti, i tempi risentono del carico della macchina e il confronto comprende gli effetti ordinari della TT. Nessuna deduzione Elo. Raccomando al direttore una verifica più estesa prima di decidere sull’uso della variante. Lavoro fermo per il riesame.

---

# T03-01 · Resoconto storico approvato in T03-02

**23 dicembre 2026. Esito inconcludente.** A profondità 4, dare precedenza alle rivali con limite superiore precedente più alto ha aggiunto **670 visite su 3.674.579** rispetto a Soglia, pari a **+0,0182%**. L’intervallo al 95% da **−0,3258% a +0,4280%** include zero. La variante resta disattivata. AlphaBeta è la modalità predefinita.

[Incarico del direttore](https://github.com/mosca200/chess-engine/blob/66fc8764cae0759823999ddcb5accfe16118b385/ORCHESTRATORE.md) · [Rapporto e sei casi estremi](runs/20261223T222011512Z-T03-01-d4/risultati.md) · [Dati per posizione](runs/20261223T222011512Z-T03-01-d4/posizioni.csv) · [Risultati numerici e diagnosi per FEN](runs/20261223T222011512Z-T03-01-d4/risultati.json) · [Configurazione e hash](runs/20261223T222011512Z-T03-01-d4/manifest.json) · [Comandi di riproduzione](README.md#ordine-delle-rivali-a-profondità-4--t03-01)

## Variante e verifiche

`setoption name SearchMode value SogliaU3` attiva la variante. Al completamento di d3 salva U per ogni mossa, inclusa la promozione, prima del reclamo corrente. Solo a d4, quando la stima iniziale o abbassata è raggiunta, interroga la rivale ammissibile con U3 maggiore. A pari priorità mantiene l’ordine originale. La precedenza per lo spareggio delle mosse resta indipendente. Ogni livello riparte dagli intervalli iniziali e ogni `go` scarta i dati precedenti. Soglia rimane il controllo, PVS il riferimento esatto.

[Build Release da zero](runs/20261223T221818287Z-T03-01/compilazione.log) con Clang e LLD 23.1.8, CMake 4.5.2 e Ninja 1.13.2 su Windows x64, Ryzen 3 7320U. SHA-256 del motore `8e0d2b0bb8cbee1e3115a7b30c57834a583d3d31b75aaebb316b4da004e4637e`. Superati i cinque gruppi della [suite](runs/20261223T221818287Z-T03-01/verifica.json) prima della raccolta.

- Regole e perft superati, 3.072 ripristini casuali corretti. Su 1.024 posizioni e 33.932 mosse nessuna differenza rispetto a chess.js 1.4.0. [Protocollo UCI](runs/20261223T221818287Z-T03-01/protocollo.log) con 77 comandi `go`, 77 risposte, 13 arresti, nessun blocco e partita PGN verificata.
- [Minimax esaustivo](runs/20261223T221818287Z-T03-01/minimax.log) ha confermato i 324 confronti precedenti e 80 nuovi confronti su cinque radici, da d1 a d4, con e senza TT per Soglia e SogliaU3. Verificate le singole risposte, gli intervalli e la mossa. Alle 1.200 domande precedenti si aggiungono 642 domande, di cui 178 a d4. Nessuna differenza dall’oracolo.
- In `u3-prima` la prima rivale cambia da `c2d2` a `c2c3`. A d4 `c2c3` e `c2d3` valgono entrambe 140. Vince `c2d3` per precedenza anche se `c2c3` raggiunge prima 140. In `u3-parita`, a U3 pari a 123, `d2d3` precede `d2e3`. In `u3-reclamo` il limite salvato per `a2a3` è −704 prima che il reclamo porti l’intervallo pubblicato a [0,0].
- [Interruzione alla prima visita della rivale riordinata](runs/20261223T221818287Z-T03-01/controllo.log) nel caso delle promozioni. Con TT si interrompe `c6d7` a 162 visite, senza TT `c6d5` a 191. Resta la scelta d3 `c7c8r` con [29997,29999]. Verificati anche l’isolamento tra ricerche e l’assenza di priorità a d5.

## Campione e controlli appaiati

Le stesse 320 FEN di T02-01C, 160 brevi e 160 lunghe, senza esclusioni. [Sei riscaldamenti](runs/20261223T222011512Z-T03-01-d4/riscaldamento.jsonl.gz) su due posizioni esterne. Un eseguibile, un thread di ricerca e TT da 120 MiB con generazione nuova per ogni prova. Tre repliche appaiate per FEN e metodo con `go depth 4`. Il calendario con seme `20261223` ruota i metodi in modo che ciascuno occupi una volta ogni posto. Verificate le 960 rotazioni.

Le [2.880 ricerche cronometrate](runs/20261223T222011512Z-T03-01-d4/misure.jsonl.gz) hanno concluso tutti gli 11.520 livelli. In 3.840 confronti a tre la mossa coincide e il punteggio PVS è sempre contenuto in entrambi gli intervalli. Fino a d3, Soglia e variante hanno visite, mosse e intervalli identici in 2.880 confronti. Tutte le repliche riproducono i conteggi. Nessuno scostamento di mosse, limiti o visite nei 2.560 livelli di PVS e Soglia confrontati con i registri precedenti. Anche il riepilogo storico delle 7.680 prove è stato ricostruito senza differenze.

## Costi osservati

Per le visite ogni FEN conta una volta. Si sottrae al cumulativo d4 il cumulativo d3. Il bootstrap appaiato estrae con rimpiazzo 320 FEN per ciascuno dei 10.000 campioni, con seme `123456789`, ricalcolando ogni volta la variazione percentuale del rapporto delle somme. I tempi esterni includono tutte le 960 ricerche per metodo dall’invio di `go` alla ricezione di `bestmove`, compresa la priorità. Le scritture dei registri avvengono fuori intervallo.

| Metodo | Visite d1–d3 | Solo d4 | Visite d1–d4 | Tempo totale (ms) | Mediana (ms) | p95 (ms) |
|---|---:|---:|---:|---:|---:|---:|
| SogliaU3 | 1.045.921 | 3.675.249 | 4.721.170 | 32.314,579 | 26,219 | 85,913 |
| Soglia | 1.045.921 | 3.674.579 | 4.720.500 | 32.007,020 | 26,245 | 84,232 |
| PVS | 1.065.390 | 3.383.323 | 4.448.713 | 30.997,204 | 26,203 | 79,940 |

- SogliaU3 risparmia 8.185 visite rispetto a Soglia in 65 FEN, pareggia in 224 e ne aggiunge 8.855 in 31. Il saldo è +672 nelle brevi e −2 nelle lunghe. Rispetto a PVS la variante usa l’8,6284% di visite in più nel solo quarto livello e il 6,1244% in più sul cumulativo.
- Il tempo esterno totale della variante supera Soglia di 307,558 ms (+0,9609%) e PVS di 1.317,374 ms (+4,2500%). Sulle 960 differenze appaiate variante meno Soglia, mediana +0,005 ms e p95 +4,232 ms. Sulla media delle tre repliche per FEN la variante è più rapida di Soglia in 155 casi, uguale in zero e più lenta in 165. Rispetto a PVS i conteggi sono 183, zero e 137.

## Diagnosi e raccomandazione

Le [640 tracce separate](runs/20261223T222011512Z-T03-01-d4/tracce.jsonl.gz) riproducono mosse, limiti e visite delle prove cronometrate. In 271 FEN cambia almeno una domanda, in 220 già la prima rivale. **In 175 delle 271 FEN il riordino lascia invariato il numero di visite.** Fra 9.667 decisioni con almeno due rivali ammissibili, 4.185 hanno più rivali a pari priorità massima e in 69 tutte le priorità sono uguali. Su 11.910 candidate, 311 conservano U3 al massimo iniziale di 29.999. Una rivale con tale limite viene interrogata 75 volte, di cui 70 con scelta e 5 senza alternativa.

Il massimo risparmio è di 2.528 visite in `025si`. L’aggravio di 5.987 in `04uI2` supera da solo i tre maggiori risparmi sommati (5.833). Le FEN, la prima domanda diversa, le priorità e i costi per domanda e per livello sono nel [dettaglio degli estremi](runs/20261223T222011512Z-T03-01-d4/risultati.md#maggiori-differenze-di-visite).

**Raccomandazione al direttore.** Mantenere SogliaU3 disattivata e non estenderla oltre d4. Il riordino è frequente, ma il saldo delle visite è inconcludente e il tempo esterno totale osservato non migliora. I tempi dipendono da macchina e carico. Il ricampionamento tratta le FEN come unità indipendenti. Queste posizioni di sviluppo a profondità fissa non dimostrano alcun guadagno Elo. [Raccolta completa](runs/20261223T222011512Z-T03-01-d4/raccolta.json), [nessuna anomalia](runs/20261223T222011512Z-T03-01-d4/anomalie.json). In attesa del riesame.

---

# T02-01C · Resoconto storico approvato in T03-01

**23 dicembre 2026. A 50 ms il vantaggio di Soglia su PVS resta inconcludente.** Soglia ha completato in media 3,9896 semimosse e PVS 4,0031. La differenza appaiata è **−0,0135 semimosse** con **IC 95% da −0,0479 a +0,0208**. Sulle 320 radici il saldo di Soglia è positivo in 26, nullo in 264 e negativo in 30. Anche a 200 ms l'intervallo comprende zero. Il motore di [`57d1db9`](https://github.com/mosca200/chess-engine/commit/57d1db927f0fbacc5d54528f18218fbf6da71702) è rimasto invariato.

[Risultati completi](runs/20261223T214130553Z-T02-01C/risultati.md) · [Dati per posizione a 50 ms](runs/20261223T214130553Z-T02-01C/posizioni-50ms.csv) · [Riepilogo numerico](runs/20261223T214130553Z-T02-01C/riepilogo.json) · [Misure grezze compresse](runs/20261223T214130553Z-T02-01C/misure.jsonl.gz) · [Manifest](runs/20261223T214130553Z-T02-01C/manifest.json)

## Protocollo e copertura

Ho verificato [l'incarico su main](https://github.com/mosca200/chess-engine/blob/4ed5a663c60eed8a36dd5efaa7a48c7aa0548bfa/ORCHESTRATORE.md) e ricompilato da zero in [Release](runs/20261223T213819893Z-T02-01B/compilazione.log). Windows x64, Ryzen 3 7320U, Clang e LLD 23.1.8, CMake 4.5.2, Ninja 1.13.2, Node.js 24.14.0 e chess.js 1.4.0. Tutti i metodi hanno usato lo stesso eseguibile, SHA-256 `be6c8fdef802d752a0aa00ba103f9916bd3479b3ab848f65aa7c586b1d324712`. Gli hash dei sorgenti e dei test coincidono con quelli approvati. La [suite ordinaria](runs/20261223T213819893Z-T02-01B/verifica.json) mantiene il suffisso T02-01B del verificatore originale. Cinque gruppi superati, inclusi 324 confronti minimax e 1.200 domande verificate.

Prima delle misure ho censito 160 casi brevi e 160 lunghi negli archivi originali. Ho usato ID, FEN, lunghezza e mossa di riferimento. Le FEN erano già pronte per l'analisi. Anche limitando la chiave ai primi quattro campi, **zero duplicati, zero terminali e zero mosse uniche**. Tutte le 320 radici hanno almeno due mosse legali. Tutte le soluzioni indicate sono legali. Nessuna esclusione dalla misura principale.

Un processo, un thread di calcolo e TT da 120 MiB con generazione nuova per ogni `go`. [Riscaldamento](runs/20261223T214130553Z-T02-01C/riscaldamento.json) su due radici esterne, sei ricerche escluse dai conteggi. Ordine riproducibile con seme `20261223`. Sono state verificate tutte le 1.920 rotazioni per FEN, modalità e budget a tempo. In ciascuna terna di repliche ogni metodo ha occupato una volta ciascun posto. Cronometro monotono esterno tra invio di `go` e ricezione di `bestmove`, dopo `readyok` e prima di elaborare o salvare i dati.

| Controllo | Atteso | Osservato |
|---|---|---|
| [Raccolta](runs/20261223T214130553Z-T02-01C/raccolta.json) | 320 × 3 modalità × (2 budget di nodi + 2 tempi × 3 repliche) | 7.680/7.680, durata complessiva 11 min 59,8 s incluso il riscaldamento |
| Vincoli UCI | Una sola risposta legale, ultima decisione o riserva | 7.680 risposte valide, zero [anomalie di protocollo](runs/20261223T214130553Z-T02-01C/anomalie.json) |
| Limiti di 1.024 e 4.096 nodi | Budget rispettati e prefissi comuni identici | 1.920 limiti raggiunti esattamente. 960 coppie, 1.692 livelli comuni concordi. In 22 coppie la prova da 1.024 nodi ha restituito la riserva |
| Accordo a pari profondità | Stessa mossa, valori esatti uguali per i riferimenti e contenuti nell'intervallo di Soglia | 30.397 iterazioni complete registrate. 1.611 coppie distinte FEN/profondità comuni ai riferimenti, 1.606 comuni a tutti e tre, zero divergenze. Ogni FEN ha almeno un livello comune ai tre metodi |

## Profondità completata

Ogni radice pesa una volta. A tempo fisso ho mediato le tre differenze appaiate per posizione, contando la riserva come d0. Ho ricampionato le posizioni con rimpiazzo 10.000 volte per confronto, tenendo unite le repliche. Intervalli percentili al 2,5% e 97,5%, seme `123456789`. I segni contano posizioni, comprese quelle in cui differenze opposte si compensano.

| Soglia meno PVS | Posizioni | Δ medio | IC 95% | Positive / nulle / negative |
|---|---:|---:|---:|---:|
| 50 ms, totale | 320 | −0,0135 | [−0,0479, +0,0208] | 26 / 264 / 30 |
| 50 ms, brevi | 160 | −0,0396 | [−0,0896, +0,0083] | 11 / 131 / 18 |
| 50 ms, lunghe | 160 | +0,0125 | [−0,0333, +0,0583] | 15 / 133 / 12 |
| 200 ms, totale | 320 | +0,0063 | [−0,0198, +0,0323] | 27 / 269 / 24 |
| 1.024 nodi | 320 | +0,0125 | [−0,0281, +0,0531] | 20 / 282 / 18 |
| 4.096 nodi | 320 | +0,0188 | [−0,0188, +0,0563] | 22 / 282 / 16 |

Rispetto ad AlphaBeta il saldo di Soglia è +0,0625 a 50 ms, +0,0708 a 200 ms, +0,1000 a 1.024 nodi e +0,1438 a 4.096 nodi. I quattro intervalli sul totale sono sopra zero. I [confronti secondari](runs/20261223T214130553Z-T02-01C/risultati.md#profondità-completata) riportano anche PVS rispetto ad AlphaBeta e tutti i risultati separati per lunghezza. Sono descrittivi.

## Visite per completare lo stesso livello

Ciascuna radice conta una sola volta nella tabella seguente. Per ogni metodo ho preso il cumulativo del solo livello richiesto alla prima occorrenza disponibile in qualunque prova. I conteggi per livello si sono ripetuti identici. I [dettagli per budget e replica](runs/20261223T214130553Z-T02-01C/risultati.md#visite-per-completare-lo-stesso-livello) distinguono i casi raggiunti da entrambi, da un solo metodo o da nessuno.

| Livello | FEN comuni | Nodi Soglia | Nodi PVS | Rapporto delle somme | Meno / uguali / più visite per Soglia |
|---|---:|---:|---:|---:|---:|
| d2 | 320 | 290.579 | 296.600 | 0,9797 | 217 / 3 / 100 |
| d3 | 320 | 1.045.921 | 1.065.390 | 0,9817 | 229 / 1 / 90 |
| d4 | 320 | 4.720.500 | 4.448.713 | 1,0611 | 187 / 0 / 133 |

Il risparmio di visite a d2 e d3 si inverte a d4. Qui i costi aggiuntivi sulle 133 radici più onerose per Soglia superano i risparmi sulle altre 187 di 271.787 visite. A 50 ms su 960 coppie, 737 completano d4 con entrambi, 23 solo con Soglia, 53 solo con PVS e 147 con nessuno. Confrontando Soglia e AlphaBeta su tutti i budget, entrambi raggiungono d4 su 317 radici e solo Soglia sulle altre tre.

## Prima mossa, tempi e lavoro svolto

| Budget | Concordi con la soluzione Soglia / PVS / AlphaBeta | Mosse diverse Soglia e PVS | Riserve Soglia / PVS / AlphaBeta |
|---|---:|---:|---:|
| 50 ms | 772 / 770 / 764 su 960 | 14 su 960 | 0 / 0 / 1 |
| 200 ms | 800 / 804 / 797 su 960 | 12 su 960 | 0 / 0 / 0 |
| 1.024 nodi | 213 / 204 / 203 su 320 | 9 su 320 | 5 / 7 / 10 |
| 4.096 nodi | 237 / 236 / 232 su 320 | 12 su 320 | 0 / 0 / 0 |

Il motore riserva 3 ms a entrambi i tempi nominali. A 50 ms le mediane esterne sono state 47,194 ms per Soglia, 47,180 per PVS e 47,195 per AlphaBeta. I rispettivi p95 sono 47,279, 47,271 e 47,281 ms. A 200 ms le mediane esterne vanno da 197,197 a 197,211 ms. Le [tabelle dei tempi](runs/20261223T214130553Z-T02-01C/risultati.md#prima-mossa-e-tempi) includono anche il tempo interno e i superamenti per metodo e gruppo.

Su 2.880 ricerche a 50 ms, nove hanno superato 50 ms e cinque anche 55 ms. A 200 ms sono quattro oltre 200 e due oltre 220 su 2.880. Ho conservato **tutte** le prove. Il [registro degli scostamenti](runs/20261223T214130553Z-T02-01C/scostamenti.json) identifica FEN e dialogo per le riserve e i superamenti. Alla riga 2.277, AlphaBeta su `03eEH` ha registrato 51 ms interni e zero visite, con riserva legale `d8d1`. I log non identificano la causa del ritardo.

A 50 ms Soglia ha visitato 20.405.768 nodi, inclusi 17.950.224 di quiescenza, con 15.617.015 valutazioni e 982.181 riusi TT. Ha completato 156.967 domande e ne ha interrotte 959. Su 3.830 decisioni, 3.493 avevano ancora un intervallo aperto. Il [costo totale](runs/20261223T214130553Z-T02-01C/risultati.md#costo-totale) riporta i contatori finali per tutti i budget e metodi, senza sommare le iterazioni cumulative.

## Diagnosi e limite della conclusione

I [tre esempi favorevoli e i tre sfavorevoli](runs/20261223T214130553Z-T02-01C/risultati.md#esempi-a-50-ms) sono gli estremi del saldo a 50 ms, con spareggio per ID ASCII. Per ciascuno sono disponibili FEN, soluzione, mosse e profondità delle tre repliche, visite complessive, tempi esterni e visite necessarie a completare il livello discriminante.

- Su `00QCD`, `00pny` e `015PN` Soglia completa d5 e PVS d4 in tutte le repliche. In `00QCD` per d5 servono 23.001 visite a Soglia e 28.103 a PVS. Entrambi scelgono `g2b7`.
- Su `00UZP`, `00WlQ` e `01sqg` Soglia completa d3 e PVS d4 nelle tre repliche. In `01sqg` per d4 servono 25.284 visite a Soglia e 16.418 a PVS. Entrambi scelgono `f3h3`.

In tutti e sei gli esempi i due metodi scelgono la stessa mossa. In `015PN` e `00WlQ` questa differisce dalla prima mossa pubblicata. Il campione era già usato nello sviluppo. Il confronto misura profondità e concordanza su questa macchina e su queste posizioni. Non consente stime Elo né conclusioni sulla forza generale.

**Unica ipotesi per il direttore, non implementata.** A d4, verificare prima le rivali con limite superiore più alto a d3 potrebbe ridurre il costo dei casi in cui Soglia richiede più visite di PVS. La priorità riguarderebbe solo l'ordine delle domande, con intervalli reinizializzati e spareggio invariato. Le misure attuali non attribuiscono il costo all'ordine delle domande.

## Riproduzione

Comandi eseguiti dalla radice. Per la ricompilazione da zero ho eseguito anche il target CMake `clean` nella build esistente. Per un primo clone valgono i comandi del [README](../README.md#compilazione-e-prova). Il comando di raccolta crea sempre una nuova cartella.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Ripristino delle dipendenze fallito' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node .\ricerca\misure\misura.mjs
```

Per ricostruire i risultati pubblicati e controllare la corrispondenza dei file senza avviare il motore ho eseguito anche i comandi seguenti. Le [istruzioni degli strumenti](README.md#confronto-a-parità-di-risorse-t02-01c) spiegano come consultare un singolo dialogo.

```powershell
node .\ricerca\misure\test.mjs
node .\ricerca\misure\riepilogo.mjs 20261223T214130553Z-T02-01C
node .\ricerca\misure\riepilogo.mjs 20261223T214130553Z-T02-01C --verifica
node .\ricerca\misure\riepilogo.mjs 20261223T214130553Z-T02-01C --dialogo 2277
```

**Stato finale.** Test degli strumenti superati e ricostruzione verificata byte per byte. Nessuna ricerca mancante. Lavoro fermo per il riesame del direttore. Nessuna modifica al motore e nessun avvio della tappa 3.

---

# T02-01B · Resoconto storico del commit 57d1db9

**23 dicembre 2026.** Il direttore ha approvato T02-01A e assegnato T02-01B su [`8f977e1`](https://github.com/mosca200/chess-engine/commit/8f977e114b25f7494d39ec11891d4af593dc9bf3). La nuova modalità [Soglia](README.md#decisione-a-soglia) ha scelto la stessa mossa di minimax in **108 confronti su 108**. In 84 il punteggio è rimasto aperto, in 24 è risultato esatto. Tutte le 1.200 risposte controllate hanno ristretto correttamente l'intervallo. Restano superati i 216 confronti di AlphaBeta e PVS. AlphaBeta rimane la modalità predefinita.

## Riproduzione

Comandi eseguiti dalla radice con uscita 0 su Windows x64, Ryzen 3 7320U, un thread di calcolo. Node.js 24.14.0, chess.js 1.4.0, Clang e LLD 23.1.8, CMake 4.5.2 e Ninja 1.13.2.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Ripristino delle dipendenze fallito' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

La [verifica finale](runs/20261223T212825939Z-T02-01B/verifica.json) è durata 5,194 s, esclusa la [compilazione](runs/20261223T212825939Z-T02-01B/compilazione.log). Eseguibile `ricerca/build/motore.exe` con SHA-256 `fc5391cba886705bacd20cf4edf4f6ea7c77a5af847c1b6d83a15351c3ef1a38`. I cinque gruppi sono passati. La TT occupa 120 MiB. Il picco del working set UCI è stato di 130.478.080 byte.

## Atteso e osservato

| Prova | Atteso | Osservato |
|---|---|---|
| [Riferimenti e Soglia](runs/20261223T212825939Z-T02-01B/minimax.log#L2846-L2852) | Stessa mossa, inclusi gli spareggi. Valore esatto per i riferimenti e contenuto nei limiti per Soglia | 324/324 su 54 coppie posizione/profondità in sei configurazioni. 15 parità, di cui due decise dalla precedenza della scelta precedente |
| Singole domande | Soglia utile, verso corretto della risposta, intervallo più stretto e ancora valido | 601/601 senza TT e 599/599 con TT. Verificata anche l'esclusione di ogni rivale alla chiusura del livello |
| [Arresti e casi limite](runs/20261223T212825939Z-T02-01B/controllo.log) | Ultima decisione integra o riserva. Zero domande per terminali e mossa unica | Superati prima, durante e dopo una domanda a d1 e d2, con e senza TT. Quattro terminali e due evasioni uniche per configurazione |
| [Protocollo](runs/20261223T212825939Z-T02-01B/protocollo.log) | Una sola risposta per ogni `go`, anche rifiutato | 73 `go`, 73 `bestmove`, 71 ricerche, due rifiuti, zero mosse illegali, duplicati o blocchi. [PGN](runs/20261223T212825939Z-T02-01B/partita.pgn) riletto e validato |
| [Regole](runs/20261223T212825939Z-T02-01B/regole.log) e [generatore](runs/20261223T212825939Z-T02-01B/generatore.log) | Conservare perft, annullamenti, regressioni T01-REV1 e accordo con chess.js | 17 perft, 3.072 annullamenti e 33.932 mosse in 1.024 posizioni senza differenze |

L'[oracolo](tests/minimax.cpp) ha esaminato 66.142 nodi e conservato 633 valori di mosse giocabili sulle 54 coppie. Per ogni profondità ricostruisce le precedenze e gli intervalli dal principio. Verifica le risposte rispetto ai valori esaustivi anche quando alpha-beta restituisce un limite distante dal punteggio vero. Il campione comprende 19 radici, fino a d2 per la posizione iniziale, d1 dopo e4 e d3 sulle altre 17. Nessuna esclusione aggiuntiva.

## Una scelta conclusa con valore ancora aperto

Nell'[infilata a d1](runs/20261223T212825939Z-T02-01B/minimax.log#L381-L416), `4q3/8/8/4k3/8/8/8/R6K w - - 0 1`, Soglia sceglie **`a1e1` con [−432, 29999]**. Minimax trova +452. La risposta alla soglia −432 basta per riprendere la precedenza su `h1g2`. La tabella riunisce tutte le 15 rivali per limite superiore finale e soglia necessaria rispetto alla vincitrice.

| Rivali | U | Minimo necessario per prevalere |
|---|---:|---:|
| `a1d1`, prima di `a1e1` nell'ordine stabile | −448 | −432 |
| `h1g2` | −432 | −431 |
| `a1a7` | −434 | −431 |
| `h1g1`, `h1h2` | −440 | −431 |
| `a1a4`, `a1a5`, `a1c1`, `a1f1`, `a1a3`, `a1a6`, `a1b1`, `a1g1`, `a1a2`, `a1a8` | −448 | −431 |

In ciascuna riga U è inferiore al minimo richiesto. Per `h1g2` il valore esatto è −432 e lo spareggio favorisce `a1e1`. Il limite della vincitrice è quindi sufficiente anche se ha segno diverso dal valore esaustivo.

- **Precedenza.** Nello [spareggio a d2](runs/20261223T212825939Z-T02-01B/minimax.log#L2726-L2785), `a1f6` precederebbe `b3c4` nell'ordine iniziale. Entrambe valgono +916. Vince `b3c4` grazie alla scelta a d1. A d3 vince `a1f6` da sola.
- **Stima troppo alta.** Nell'[inchiodatura a d1](runs/20261223T212825939Z-T02-01B/minimax.log#L1038-L1051) falliscono tutte e sei le prove a −469. Il massimo U scende a −477. La risposta −617 su `e1f1` lo porta a −593. A questa soglia `e1e2` chiude a [−593, −593]. La stima è stata abbassata in nove decisioni per configurazione.
- **Reclamo dichiarato.** Con la [storia della triplice](runs/20261223T212825939Z-T02-01B/minimax.log#L2073-L2081), solo `h7h8` garantisce almeno zero. Le quattro alternative hanno massimi negativi. Dalla [stessa FEN senza storia](runs/20261223T212825939Z-T02-01B/minimax.log#L2154-L2163) il Nero sceglie `h7g6` con minimo −500.
- **Reclamo corrente.** In `8/8/1n6/1n6/8/8/P7/K1k5 w - - 100 51` entrambe le spinte azzerano il contatore. Le [tre modalità](runs/20261223T212825939Z-T02-01B/controllo.log) scelgono `a2a3` (−696) anziché `a2a4` (−712) e solo dopo portano il risultato a [0, 0]. Con contatore iniziale zero conservano la mossa e −696.
- **Matto.** [Alla semimossa 150](runs/20261223T212825939Z-T02-01B/minimax.log#L1954) `g6g7` prevale sul reclamo e sulla patta automatica. [UCI](runs/20261223T212825939Z-T02-01B/uci.log#L503-L525) riporta `score mate 1` per [29999, 29999]. Nel finale di collaudo a d5 `b1b7` ottiene [29995, 29999] e `score mate 3 lowerbound`, matto entro tre mosse.

## Costo sul campione minimax

Ogni riga somma i 19 rapporti finali cumulativi. Le visite comprendono tutte le iterazioni, le ripetizioni, la quiescenza e i riusi risolutivi della TT. Le domande sono i confronti a soglia alla radice. I sondaggi PVS restano separati nel [log](runs/20261223T212825939Z-T02-01B/minimax.log#L2846-L2852).

| Metodo | TT | Decisioni | Aperte | Domande complete | Interrotte | Visite | Quiescenza | Valutazioni | Riusi TT |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| AlphaBeta | Spenta | 54 | 0 | 0 | 0 | 4.596 | 3.858 | 3.300 | 0 |
| PVS | Spenta | 54 | 0 | 0 | 0 | 4.701 | 3.952 | 3.383 | 0 |
| Soglia | Spenta | 54 | 42 | 601 | 0 | 4.402 | 3.721 | 3.224 | 0 |
| AlphaBeta | 120 MiB | 54 | 0 | 0 | 0 | 4.450 | 3.720 | 3.115 | 96 |
| PVS | 120 MiB | 54 | 0 | 0 | 0 | 4.515 | 3.778 | 3.160 | 110 |
| Soglia | 120 MiB | 54 | 42 | 599 | 0 | 4.226 | 3.555 | 3.008 | 119 |

Per ciascuna configurazione di Soglia, 39 decisioni aperte hanno più mosse legali e tre riguardano l'evasione unica. Il tempo cumulativo misurato per selezionare le domande e riconoscere la decisione è stato 41,4 µs senza TT e 39,3 µs con TT. Questi tempi brevi includono il costo della strumentazione e dipendono dal carico.

Con TT Soglia ha visitato 224 nodi in meno di AlphaBeta e 289 in meno di PVS sul totale. Parte del risparmio viene dai casi semplici. L'evasione unica costa tre visite contro 67 e 69. La [ricattura](runs/20261223T212825939Z-T02-01B/minimax.log#L1317-L1521) è il caso più costoso rispetto ai riferimenti. Con TT richiede 484 visite contro 421 e 418, senza TT 601 contro 462 e 445. Il campione a piccola profondità verifica la correttezza. Non permette conclusioni sulla velocità generale o sulla forza di gioco.

## Interruzioni e protocollo

I [controlli C++](runs/20261223T212825939Z-T02-01B/controllo.log) ripetono gli arresti con TT spenta e accesa. La sequenza delle domande completate deve essere un prefisso identico a quella della ricerca integra. Un solo nodo mancante alla fine del livello lascia in vigore la decisione precedente. L'ultimo nodo sufficiente permette di pubblicare quella nuova.

| Domanda | Nodi prima, durante, dopo | Completate nei tre arresti | Mossa conservata | A livello completo |
|---|---|---|---|---|
| Infilata d1, `a1e1` a −447 | 2, 10, 11 | 1, 1, 2 | Riserva `a1d1`, d0 | `a1e1` |
| Sottopromozione d2, `c7c8r` a 524 | 11, 12, 13 | 9, 9, 10 | `c7c8r`, d1 [524, 29999] | `c6d7` |

La [prima suite](runs/20261223T212549200Z-T02-01B/verifica.json) aveva superato 71 comandi `go`. Una [prova aggiuntiva](runs/20261223T212549200Z-T02-01B/go-invalido.log) ha rilevato che `go nodes xyz` riceveva solo la diagnostica. Ho corretto il rifiuto del comando e aggiunto la regressione alla suite. Nel [dialogo finale](runs/20261223T212825939Z-T02-01B/uci.log#L411-L430) arrivano l'errore, un solo `bestmove 0000` e `readyok`. Anche dopo un valore errato di SearchMode la modalità resta Soglia. Il passaggio tra tutte e tre le modalità nello stesso processo e il cambio durante `go infinite` sono verificati.

Nei [15 calcoli UCI in Soglia](runs/20261223T212825939Z-T02-01B/uci.json), separati dall'oracolo, si contano 24 decisioni, 17 aperte, 475 domande completate e quattro interrotte. Totale di 43.944 visite, 38.079 di quiescenza, 32.593 valutazioni e 894 riusi TT. [A due nodi](runs/20261223T212825939Z-T02-01B/uci.log#L433-L458) rimane la riserva `a1a7`. A 23 nodi da startpos resta `b1c3` a d1 [24, 29999]. Con [`go movetime 25`](runs/20261223T212825939Z-T02-01B/uci.log#L461-L474) il motore ha conservato d5 [18, 29999] e risposto in 23,2 ms esterni. Il [doppio stop](runs/20261223T212825939Z-T02-01B/uci.log#L542-L554) ha conservato d2 [0, 0]. Tempi e livelli raggiunti durante gli arresti asincroni possono variare.

**Stato finale.** Nessun blocco aperto. Restano i [limiti del riconoscimento delle posizioni morte e della storia da FEN](README.md#posizione-e-arbitro). La prossima verifica spetta al direttore. Confronto esteso a tempo, ottimizzazione delle priorità e apprendimento non avviati.

---

# T02-01A · Resoconto storico del commit 57fc030

**23 dicembre 2026.** Il direttore ha approvato T01-REV1 su `ac109f5`. Ho verificato l'incarico T02-01A su `origin/main` al commit `14664e0`. Alpha-beta rimane la modalità predefinita. L'opzione UCI [SearchMode](README.md#modalità-di-ricerca-uci) permette di selezionare PVS nello stesso processo. **216 confronti esatti superati su 216**. Nessuna differenza di mossa o di punteggio. Il lavoro è fermo per il riesame.

## Riproduzione e registri

Comandi eseguiti dalla radice con Node.js 24.14.0, chess.js 1.4.0, Clang e LLD 23.1.8, CMake 4.5.2 e Ninja 1.13.2 su Windows x64, Ryzen 3 7320U. Un thread di calcolo. Tutti i comandi hanno restituito 0.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Ripristino delle dipendenze fallito' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

La [prima esecuzione](runs/20261223T210209910Z-T02-01A/verifica.json) ha verificato l'oracolo e le interruzioni in C++. La [suite finale](runs/20261223T210338493Z-T02-01A/verifica.json) aggiunge quattro arresti mirati tramite UCI. Entrambe hanno completato i cinque gruppi e prodotto lo stesso log minimax, byte per byte. L'ultima verifica è durata 5,196 s, esclusa la [compilazione](runs/20261223T210338493Z-T02-01A/compilazione.log). Il binario `ricerca/build/motore.exe` ha SHA-256 `1b89c4d4c92bc4cd5be3fdeae559ad8de876c25f054c0b1f7488b819de172256`.

## Equivalenza e costo a profondità uguale

L'[oracolo minimax](runs/20261223T210338493Z-T02-01A/minimax.log) calcola gli ottimi e lo spareggio prima di eseguire le quattro configurazioni. Ricostruisce l'ordine iniziale senza interrogare la ricerca. Se la sua scelta precedente resta ottima, la conserva. La migliore mossa giocabile viene scelta prima di applicare l'eventuale reclamo già disponibile alla radice.

- Campione originale di 18 radici, 51 coppie posizione/profondità e 14 parità. Attesi e osservati 204 accordi esatti. Conservate le prove di scacco, matto, evasione unica, ripetizioni, reclami e stallo.
- Aggiunta la posizione `8/7k/8/8/8/1K6/8/Q7 w - - 0 1`. A d1 vince `b3c4` (+932). A d2 `a1f6` viene prima nell'ordine iniziale ma pareggia a +916 con `b3c4`, che mantiene la precedenza. A d3 `a1f6` diventa l'unica ottima (+932). Le quattro configurazioni concordano a tutti e tre i livelli, per altri 12 confronti.
- Totale di 19 radici, 54 coppie, 15 parità e 66.142 visite minimax. In due parità la precedenza della scelta precedente cambia effettivamente la mossa rispetto all'ordine iniziale. Profondità nominale 2 per startpos, 1 dopo e4, 3 sulle altre 17 radici, con quiescenza comune.

Ogni riga somma il conteggio finale cumulativo delle 19 ricerche, una per radice. Le visite includono le iterazioni precedenti, la quiescenza e le seconde ricerche. Ogni configurazione ha completato le stesse profondità.

| Metodo | TT | Accordi | Nodi totali | Quiescenza | Riusi TT | Sondaggi | Seconde ricerche |
|---|---|---:|---:|---:|---:|---:|---:|
| AlphaBeta | Spenta | 54/54 | 4.596 | 3.858 | 0 | 0 | 0 |
| PVS | Spenta | 54/54 | 4.701 | 3.952 | 0 | 1.051 | 30 |
| AlphaBeta | 120 MiB | 54/54 | 4.450 | 3.720 | 96 | 0 | 0 |
| PVS | 120 MiB | 54/54 | 4.515 | 3.778 | 110 | 1.029 | 24 |

**PVS ha visitato più nodi** in 13 radici su 19, altrettanti in 5 e meno in una, sia con sia senza TT. Con TT il saldo è +65 (+1,46%), di cui 58 in quiescenza. Senza TT è +105 (+2,28%), di cui 94 in quiescenza. Sulle sole 18 radici originali il saldo con TT è +60, da 3.419 a 3.479 nodi.

Quando il sondaggio suggerisce un miglioramento interno alla finestra, PVS torna sul figlio per confermarlo. In questo campione i risparmi ottenuti con la finestra stretta non hanno compensato le visite aggiuntive. Con TT, sottopromozione e inchiodatura incidono rispettivamente per +17 e +13 nodi, mentre nella ricattura PVS ne risparmia 3. Senza TT la sottopromozione richiede 6 seconde ricerche e 46 nodi in più rispetto ad alpha-beta. Il campione verifica la correttezza a piccola profondità. Non consente conclusioni sulla velocità generale o sulla forza in partita.

## Sondaggi, interruzioni e protocollo

Nel [log UCI](runs/20261223T210338493Z-T02-01A/uci.log), per `7k/8/5KQ1/8/8/8/8/8 w - - 0 1`, la riserva a zero nodi è `g6e4`. A d1 PVS trova il matto `g6g7` con 28 visite, 27 di quiescenza, 22 sondaggi e una seconda ricerca. A 27 visite rimane la riserva.

Le [prove C++](runs/20261223T210338493Z-T02-01A/controllo.log) individuano il primo budget che interrompe ciascuna fase dopo almeno una visita. Con e senza TT, ogni arresto è stato ripetuto e ha consumato esattamente il budget. Le [prove UCI](runs/20261223T210338493Z-T02-01A/uci.json) confermano le quattro interruzioni con TT.

| Livello interrotto | Budget nel sondaggio | Budget nella seconda ricerca | Mossa conservata | Scelta a livello completo |
|---|---:|---:|---|---|
| d1, infilata | 3 | 12 | `a1d1` di riserva | `a1e1` |
| d2, sottopromozione | 18 | 62 | `c7c8r` da d1 | `c6d7` |

Il passaggio AlphaBeta → PVS → AlphaBeta è avvenuto nello stesso processo. Un valore non valido ha lasciato PVS attivo. Un cambio durante `go infinite` ha avuto effetto dal `go` successivo. Osservati 55 comandi `go` e 55 risposte `bestmove`, comprese 54 ricerche e un rifiuto dopo una posizione errata. Nessuna mossa illegale, risposta duplicata o blocco. [Partita PGN](runs/20261223T210338493Z-T02-01A/partita.pgn) conclusa per matto in tre e riletta correttamente.

Restano superate le tre regressioni di T01-REV1, i [17 conteggi perft e 3.072 annullamenti](runs/20261223T210338493Z-T02-01A/regole.log) e il [confronto di 33.932 mosse su 1.024 posizioni](runs/20261223T210338493Z-T02-01A/generatore.log). Resta il limite documentato delle posizioni morte riconosciute con una sola semimossa forzata. I budget mirati UCI dipendono dall'ordinamento e vanno riconfermati se questo cambia. Nessun blocco aperto. Ricerca a soglia, confronto esteso e apprendimento non avviati.

---

# T01-REV1 · Resoconto storico del commit ac109f5

**23 dicembre 2026.** La tappa 1 è stata approvata sul commit `112fe72` con tre correzioni richieste. Ho verificato l'incarico su `origin/main` al commit `59dd688` e completato solo queste correzioni. La suite è passata con uscita 0. In attesa dell'orchestratore.

| Regressione | Prima, sul motore originale | Dopo la correzione |
|---|---|---|
| Posizione morta con unica evasione | `8/8/8/8/8/8/r1k5/K7 w - - 0 2` risultava giocabile e `play("a1a2")` riusciva. | Patta prima della cattura, mossa rifiutata e stato invariato. Perft conta ancora 1 e 5 a d1 e d2. Passa anche il caso a colori invertiti. Con il re nero in c3 resta possibile `1. Kb1 Ra3 2. Kc1 Ra1#`. |
| FEN con casa en passant | Con d6 per il Bianco e d3 per il Nero il parser accettava i contatori 0, 1 e 100. | Accetta entrambe le FEN con 0 ed entrambe le prese. Rifiuta tutte e quattro le varianti con 1 o 100. |
| UCI dopo `position startpos moves e2e4 e7e9` | `go movetime 1` restituiva `bestmove b1c3` dalla vecchia posizione. | Diagnostica di rifiuto, un solo `bestmove 0000` senza ricerca, `readyok` e, dopo `position startpos moves d2d4`, la risposta legale `b8c6`. |

**Registri prima della correzione** · [Tre regressioni con uscita 1](runs/20261223T204805335Z-T01-REV1-prima/regressioni.log) e [dialogo UCI](runs/20261223T204805335Z-T01-REV1-prima/uci.log). Le prove isolate hanno usato lo stesso eseguibile della tappa 1. Gli hash dei due file di test coincidono con quelli della suite finale.

**Registri dopo la correzione** · [Compilazione](runs/20261223T204932107Z-tappa1/compilazione.log), [regole e FEN](runs/20261223T204932107Z-tappa1/regole.log), [dialogo UCI](runs/20261223T204932107Z-tappa1/uci.log), [risultati e hash](runs/20261223T204932107Z-tappa1/verifica.json). Il binario `ricerca/build/motore.exe` ha SHA-256 `280b30a400009d291f610318de83b9c818562f4dac5abfbd09c52562735e8d99`.

**Suite completa** · 5 gruppi superati in 4,957 s. Confermati i 17 conteggi perft, 3.072 annullamenti, [33.932 mosse in 1.024 posizioni](runs/20261223T204932107Z-tappa1/generatore.log), [102 confronti con minimax](runs/20261223T204932107Z-tappa1/minimax.log) e [13 controlli sulle interruzioni](runs/20261223T204932107Z-tappa1/controllo.log). Le [42 ricerche UCI](runs/20261223T204932107Z-tappa1/uci.json) e il `go` rifiutato, registrato separatamente, hanno prodotto una risposta ciascuno. Nessuna mossa illegale, risposta duplicata o blocco. [Partita di collaudo](runs/20261223T204932107Z-tappa1/partita.pgn) conclusa per matto in tre e riletta correttamente.

**Comandi eseguiti dalla radice** · Il ripristino ha installato chess.js 1.4.0. I due test C++ sono eseguibili anche singolarmente con `ricerca/build/regole.exe --forced-dead` e `ricerca/build/regole.exe --ep-clock`. La verifica completa ripete entrambi insieme al test UCI.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Ripristino delle dipendenze fallito' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

**Limiti residui** · La nuova prova di posizione morta verifica tutte le continuazioni legali per una sola semimossa. Restano possibili posizioni morte non riconosciute per blocchi o sequenze forzate più lunghe. La coerenza del contatore en passant non garantisce la raggiungibilità di una FEN. [Convenzioni e limiti](README.md#posizione-e-arbitro). Nessun blocco aperto per T01-REV1.

---

# Tappa 1 · Resoconto storico del commit 112fe72

**23 dicembre 2026.** Il motore UCI di riferimento è compilato e verificato. Il lavoro è fermo in attesa dell'orchestratore. Nessun addestramento, PVS, confronto a soglia o incontro con un motore esterno.

**Eseguibile** [ricerca/build/motore.exe](build/motore.exe) · Windows x64, 1.516.032 byte  
**SHA-256** `0ec0858e8ba783b6eb2177088ea540fe8aaa9860de97b5cd0b4ff03a147baed9`  
**Run di riferimento** [20261223T202302915Z-tappa1](runs/20261223T202302915Z-tappa1/verifica.json) · [compilazione](runs/20261223T202302915Z-tappa1/compilazione.log) · [dettagli tecnici e limiti](README.md)

Dalla radice del progetto sono stati eseguiti entrambi i comandi con uscita 0.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
```

All'ispezione iniziale la cartella non era un repository Git. Mancavano un compilatore C++, il linker adatto e CMake nel PATH. La toolchain portabile in `.tools` è locale alla ricerca. Il controllo delle dipendenze del binario mostra solo Windows e Universal CRT. Macchina di prova con Ryzen 3 7320U, Windows x64, RAM visibile 7,33 GiB, Node 24.14.0, Clang e LLD 23.1.8, CMake 4.5.2 e Ninja 1.13.2. Un thread di calcolo e una ricerca per volta.

**Consegna per il riesame** · `ricerca/Tappa-1.zip` raccoglie sorgenti, binari, script, prove e dipendenze di test locali. La toolchain rimane fuori dall'archivio. Una [replica in una cartella separata](runs/20261223T202552193Z-tappa1/verifica.json) ha verificato gli hash dopo estrazione e ripetuto i cinque gruppi di test in 4,786 s con uscita 0. Nella stessa copia ho poi introdotto un errore intenzionale nella versione attesa di chess.js. La [prova negativa](runs/20261223T202613161Z-tappa1-negativo/nota.txt) conferma l'uscita 1 al primo errore e l'omissione dei tre gruppi successivi. Il file di prova è stato ripristinato e ne ho controllato l'hash.

## Atteso e osservato

| Prova | Atteso | Osservato |
|---|---|---|
| [Perft](runs/20261223T202302915Z-tappa1/regole.log) iniziale, d1–4 | 20 / 400 / 8.902 / 197.281 | 20 / 400 / 8.902 / 197.281 |
| Kiwipete, d1–3 | 48 / 2.039 / 97.862 | 48 / 2.039 / 97.862 |
| Altri perft CPW 3, 4 e 5 | 10 conteggi corretti | 10 su 10 |
| Regole e FEN | Diritti, scacchi, en passant, promozioni, terminali e patte distinti | Superati anche 16 casi di promozione, 8 FEN errate e matto alla semimossa 150 |
| Annullamento, seme 20261223 | FEN, chiavi, diritti, ripetizioni e mosse ripristinati | 3.072 su 3.072, in 32 sequenze |
| [Generatore contro chess.js](runs/20261223T202302915Z-tappa1/generatore.jsonl), seme 23122026 | ≥500 posizioni, entrambi i colori, insiemi uguali | 1.024 distinte, 512 per colore, 33.932 mosse, 0 differenze |
| [Minimax esaustivo](runs/20261223T202302915Z-tappa1/minimax.log) | Punteggio identico e mossa ottima, con e senza TT | 102 su 102, 18 radici e 51 coppie radice/profondità, di cui 14 con più ottimi |
| [Interruzioni interne](runs/20261223T202302915Z-tappa1/controllo.log) | Ultima iterazione completa o riserva | 13 su 13, compreso stop preventivo |
| [UCI](runs/20261223T202302915Z-tappa1/uci.log) | Una risposta per ricerca, nessun blocco o mossa illegale | 41 su 41, 4 risposte `0000` tra matti e stallo, 0 duplicati, 0 timeout e 0 arresti anomali |
| `go infinite` e doppio `stop` | Risposta singola e tempestiva | 7 arresti immediati e 6 in corso con `isready`, latenza 0,049–0,674 ms |
| `go movetime 1` con mosse disponibili | Mossa legale | 6 su 6, 0,305–0,436 ms fra invio e ricezione |
| [Partita PGN](runs/20261223T202302915Z-tappa1/partita.pgn) | Matto in tre dal finale scelto, rilettura identica | 1-0, `1. Qb7 Kg8 2. Kf6 Kf8 3. Qf7#`, PGN riletto e validato |

Il campione di mosse comprende 320 FEN del pilota, 13 mirate e 691 casuali. Sono regressioni di legalità, senza confronto con la soluzione dei problemi. L'oracolo minimax usa una ricorrenza separata dal punto di vista del Bianco, senza tagli né TT. Condivide generatore, valutatore e regole delle foglie. Esamina 5.131 nodi di quiescenza in scacco. In 406 di questi la valutazione statica sarebbe risultata migliore di ogni evasione legale. I punteggi e le scelte sono confrontati alle radici, accettando le parità.

## Costo e riproducibilità

- Verifica complessiva in 4,806 s esclusa la compilazione. TT da 120 MiB. Picco del working set del processo UCI 130.449.408 byte, pari a 124,41 MiB. Il limite di 128 MiB riguarda i dati di ricerca.
- Sulle stesse 51 coppie radice/profondità, minimax ha visitato 61.270 nodi, alpha-beta 3.567 senza TT e 3.421 con TT, con 93 riusi del valore. A profondità 4 dalla posizione iniziale, 2.075 visite con TT contro 2.265 senza, stessa `b1c3` a 0 centipedoni. La ripetizione ha confermato scelta, punteggio e contatori.
- Dopo `e2e4 c7c5`, tre ricerche a 4.096 nodi hanno riprodotto `b1c3`, d3, +24 centipedoni, 3.311 visite di quiescenza e 153 riusi. Tempo dall'invio alla risposta 8,014–8,746 ms.
- [Misure UCI](runs/20261223T202302915Z-tappa1/uci.json) dalla posizione iniziale a 50 ms, 31.185 nodi in 47,498 ms esterni. Con 1.200 ms residui e incremento di 30 ms, 57,455 ms per il Bianco e 57,401 ms per il Nero dopo `e4`. Tempi campionari dipendenti dal carico.
- L'unica partita usa lo stesso eseguibile per entrambi i colori a profondità 5, partendo da `7k/8/4K3/8/8/8/8/1Q6 w - - 0 1`. Serve al collaudo del protocollo. Nessuna stima Elo.

## Problemi incontrati e decisione

Il [primo minimax](runs/20261223-211711-ricerca/nota.txt) è stato interrotto per costo. Nelle prove strumentate è stato superato il limite cumulativo di due milioni di visite durante [startpos d3](runs/20261223-211825-ricerca/nota.txt) e [dopo e4 d2](runs/20261223-211901-ricerca/nota.txt). Questi due confronti restano ineseguiti. La suite definitiva verifica startpos fino a d2, dopo e4 a d1 e le altre 16 radici fino a d3. Ogni confronto conteggiato è esaustivo, incluse tutte le evasioni e le sequenze di scambio. Se raggiunge il limite dell'oracolo, la suite fallisce.

È stato corretto il caricamento di mosse oltre una patta automatica. Il test UCI invia volontariamente `a2a3` da una posizione con 150 semimosse per verificarne il rifiuto. Sono stati separati il tempo di risposta e le scritture su disco del collaudo. In [una prova precedente](runs/20261223T202146039Z-tappa1/verifica.json) il tempo esterno comprensivo di log ha raggiunto 1,023 ms a budget di 1 ms. Il percorso a tempo minimo sceglie subito la riserva. Nessuna garanzia di latenza assoluta su Windows.

Il riconoscimento delle posizioni morte è conservativo. La FEN da sola non contiene la storia completa. La decisione sui reclami spetta all'arbitro esterno. Le convenzioni e i casi coperti sono nel [README](README.md).

**Decisione proposta** · Accettare la tappa 1 come riferimento verificato. La prima verifica aperta è il riesame dell'orchestratore. Dopo l'approvazione, la prossima prova prevista dal mandato riguarda l'equivalenza delle decisioni e dei limiti con minimax nella tappa 2. Non è stata avviata.
