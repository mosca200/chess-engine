# AUTO-07 · Verifiche e costi

[Rapporto](RAPPORTO.md) · [Piano e ripresa](PIANO.md) · [Impronte](piano.json) · [Tempi reali](tempi.json) · [Riscontro](riscontro.json) · [Manifesto dei risultati](SHA256SUMS)

## Congelamenti in Git

| Passaggio | Commit |
|---|---|
| Mandato esteso su main | [2b3583a](https://github.com/mosca200/chess-engine/commit/2b3583aa28b4615a6cd92cbecba601e34e2ffb0d) |
| Merge di AUTO-06 sul ramo sperimentale | [c6cd93f](https://github.com/mosca200/chess-engine/commit/c6cd93f497931e0d74ca7149809df2100ea96a54) |
| Sorgenti, criteri, semi e test | [e59e578](https://github.com/mosca200/chess-engine/commit/e59e578d450191ea090bc3c2c46efe70cc97d39f) |
| Impronte del piano | [f6cd34b](https://github.com/mosca200/chess-engine/commit/f6cd34bb4b75e3538785f53764c27b4685afa6b0) |
| Campioni, calendario e riserve | [92dba04](https://github.com/mosca200/chess-engine/commit/92dba046fd4d1e0c5d4b692561e2fd4e3d9fee18) |
| P e V di 17011 | [70283cf](https://github.com/mosca200/chess-engine/commit/70283cf03b4211baa5e6d37a84ec4213c195c849) |
| Radici attive di 17011 | [9b97860](https://github.com/mosca200/chess-engine/commit/9b97860614228b6d05f94b0960c6574b8c3d402d) |
| Decisione primaria | [76432fe](https://github.com/mosca200/chess-engine/commit/76432fe3fd0404f29e51eb3b7751dbbed871820a) |
| P e V di 17012 | [9656431](https://github.com/mosca200/chess-engine/commit/96564313d0c00f2917290047a8dc304fb71097de) |
| Radici attive di 17012 | [3ee4f25](https://github.com/mosca200/chess-engine/commit/3ee4f252bfb2ae41c35778e209e38bc8100e5a06) |
| P e V di 17013 | [413db93](https://github.com/mosca200/chess-engine/commit/413db9325e0412a09488c3ed121d6d3d7e1a77c3) |
| Radici attive di 17013 | [c7cd5f3](https://github.com/mosca200/chess-engine/commit/c7cd5f3ba33b028b3f84bed37acfc7cdc1504ed0) |
| Archivio completo delle misure | [3871a6f](https://github.com/mosca200/chess-engine/commit/3871a6f13d6b8cb8284c53f2f346aa382e1e4704) |

L'impronta SHA-256 del [piano](piano.json) è `c2950e821c33125f96fde6ab0f189e9d846d7a8faaeeacd7f9a30f986607f06b`. Il programma controlla anche le impronte dei piani AUTO-05 e AUTO-06, dei sorgenti e dei file di origine. I vecchi mandati si verificano sui rispettivi commit. Le misure usano le stesse Release di AUTO-06, con C da `e22deec7f97f349a35d3035d3a855d3a6123278e` e [C.pesi](../P03-01/C.pesi). La rete residua è caricata solo per P e V. Nessuna modifica al motore.

## Dati e separazione

Il [registro dei controlli](controlli.json) elenca origini, ID, motivi di esclusione, riusi e collisioni. Le [regole di estrazione](DATI.md) precedono la campagna.

| Insieme | Candidati dopo filtri | Storie uniche conservate | Partite | Famiglie | Bianco al tratto | Nero al tratto |
|---|---:|---:|---:|---:|---:|---:|
| [Studio](studio.json.gz) | 858 | 858 | 363 | 8 | 424 | 434 |
| [Diagnosi](diagnosi.json.gz) | 817 | 816 | 84 | 4 | 424 | 392 |
| [Verifica](verifica.json.gz) | 1760 | 1760 | 110 | 2 | 901 | 859 |

I primi due cicli di AUTO-05 hanno 30 richieste comuni a D e R, già unificate nei registri fisici. Le due rianalisi della storia R6/13/15 riprendono quelle di D6/1/15. Si tiene la prima occorrenza. Non ci sono altre esclusioni fra i tre campioni dopo il filtro di stabilità, prove, quota, valore e numero di figli. Il controllo fra partizioni comprende le orbite di tutte le radici e dei figli, inclusi tutti i figli legali delle storie di verifica. All'interno di ciascuna partizione la stessa posizione può ricorrere in storie diverse. Le 27 collisioni interne dello studio, 137 della diagnosi e 330 della verifica sono documentate.

Sono escluse 635.241 orbite storiche di posizioni fino ad AUTO-06. Le [48 radici attive e le 48 riserve](aperture.json.gz) non si sovrappongono a queste posizioni o allo sviluppo. Le prime otto famiglie ammissibili per ognuna delle tre fonti hanno fornito tutte le linee necessarie. Le partite hanno seguito il [calendario congelato](calendario.json) in ogni seme. Nessuna riserva attraversata nelle verifiche né sostituzione. [Criteri di generazione](CALENDARIO.md)

## Tempo reale e lavoro del banco

Un avvio, nessuna pausa. La ricostruzione dei dati ha richiesto 22,464 s e il calendario iniziale 28,677 s, entrambi compresi nel totale di **2.397,766 s su 7.200**. La campagna si è fermata appena completato il piano. I tempi delle fasi includono controlli, avvio dei processi, salvataggi e congelamenti. Ricalcolo offline e redazione sono successivi alla chiusura delle misure.

| Seme | Addestramento | Preferenze | Mosse | Aperture attive | Partite | Risultato | Totale in s |
|---|---:|---:|---:|---:|---:|---:|---:|
| 17011 | 11,649 | 0,290 | 475,160 | 1,416 | 523,717 | 1,130 | 1013,362 |
| 17012 | 5,631 | 0,244 | 173,201 | 1,387 | 500,098 | 0,195 | 680,756 |
| 17013 | 6,219 | 0,306 | 156,064 | 1,639 | 487,901 | 0,378 | 652,507 |

| Seme | Fase | Richieste | Nuove | Riusi locali | Da semi precedenti | Nodi nuovi | Secondi UCI | Protezioni |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| [17011](seme1/mosse/costi.json) | mosse | 7224 | 7224 | 0 | 0 | 5460211158 | 5471,532 | 3 |
| [17011](seme1/partite/costi.json) | partite | 23347 | 23148 | 199 | 0 | 6062835270 | 5809,005 | 24 |
| [17012](seme2/mosse/costi.json) | mosse | 7250 | 3864 | 0 | 3386 | 1643652068 | 1619,527 | 2 |
| [17012](seme2/partite/costi.json) | partite | 22801 | 22239 | 182 | 380 | 5825817191 | 5568,789 | 18 |
| [17013](seme3/mosse/costi.json) | mosse | 7236 | 3684 | 0 | 3552 | 1266164708 | 1267,224 | 2 |
| [17013](seme3/partite/costi.json) | partite | 22544 | 21674 | 188 | 682 | 5677267134 | 5394,394 | 21 |

I tempi UCI sono somme di intervalli misurati da go a bestmove anche in parallelo. Sono esclusi i tempi dei riusi. Le 90.402 richieste corrispondono a 81.833 ricerche nuove, 569 riusi nella stessa fase e 8.000 da semi precedenti, per 25.935.947.529 nodi nuovi. I 70 arresti sotto quota corrispondono alla protezione a 128 livelli del motore. Nessun tempo è stato ricostruito dai nodi. I tempi UCI non sono tempi di parete della campagna.

| Seme | Sessioni | Picco partite | Picco ricerche | Secondi con 12 ricerche | Riassegnazioni | Anomalie |
|---|---:|---:|---:|---:|---:|---:|
| [17011](seme1/partite/simultaneita.json) | 1 | 12 | 12 | 334,798 | 180 | 0 |
| [17012](seme2/partite/simultaneita.json) | 1 | 12 | 12 | 310,069 | 180 | 0 |
| [17013](seme3/partite/simultaneita.json) | 1 | 12 | 12 | 304,818 | 180 | 0 |

Il tempo con dodici ricerche è il limite inferiore verificato tramite sovrapposizione delle finestre UCI in processi distinti. Il successore è prenotato nella stessa transizione che chiude la partita finché resta coda. Nessuna vittoria tecnica.

## Pesi, dialoghi e parità

| Seme | Pesi | Parità C++20 | Scelte e giudizi | Partite | Sincronizzazione |
|---|---|---|---|---|---|
| 17011 | [P](seme1/P/rete.bin) · [V](seme1/V/rete.bin) | [Parità](seme1/parita.json) | [UCI](seme1/mosse/uci) · [Giudizi](seme1/mosse/giudizi.json.gz) | [UCI](seme1/partite/uci) · [PGN](seme1/partite/partite.pgn.gz) | [Coda](seme1/partite/simultaneita.json) |
| 17012 | [P](seme2/P/rete.bin) · [V](seme2/V/rete.bin) | [Parità](seme2/parita.json) | [UCI](seme2/mosse/uci) · [Giudizi](seme2/mosse/giudizi.json.gz) | [UCI](seme2/partite/uci) · [PGN](seme2/partite/partite.pgn.gz) | [Coda](seme2/partite/simultaneita.json) |
| 17013 | [P](seme3/P/rete.bin) · [V](seme3/V/rete.bin) | [Parità](seme3/parita.json) | [UCI](seme3/mosse/uci) · [Giudizi](seme3/mosse/giudizi.json.gz) | [UCI](seme3/partite/uci) · [PGN](seme3/partite/partite.pgn.gz) | [Coda](seme3/partite/simultaneita.json) |

L'addestramento usa Python 3.12.10, PyTorch 2.11.0+cu128 e CUDA 12.8 sulla RTX 3090 con algoritmi deterministici. Le 5.108 FEN controllate per modello e seme comprendono 1.716 figli di studio, 1.632 figli di diagnosi e le 1.760 radici della verifica. L'errore massimo su 45.972 confronti tra predizione intera e C++20 è zero centesimi di pedone. [Obiettivi, deriva e prove di simmetria](RETI.md)

## Ripresa e verifica offline

I [35 test sintetici](test.log) coprono segno e scambio dei figli, filtri, scelta delle aperture, ricampionamento, soglia stretta, sospensione e ripresa senza duplicati. Fra le prove ci sono il recupero del salvataggio temporaneo dopo errori di rinomina, una pausa fra due risposte, una partita interrotta a metà, il ripristino degli ID attivi e due tornei sintetici da 192 con riuso fra semi. Il limite è cumulato. L'esecuzione reale non ha avuto bisogno di riprese.

Dalla radice del ramo con Node 24.19 e chess.js 1.4.0 dal lock del progetto si eseguono i seguenti controlli, senza motori, Python o GPU.

```powershell
node --test --test-reporter=spec ricerca/auto07/*.test.mjs ricerca/auto05/partite.test.mjs ricerca/auto06/serie.test.mjs
node ricerca/auto07/avvia.mjs verifica
node ricerca/runs/AUTO-07/riscontro.mjs
```

Il [ricalcolo offline](offline.log) in copia pulita senza ricerca/build rigenera i campioni e il calendario, ricontrolla i pesi esportati e le impronte delle misure, ripete le diagnosi e rigioca le partite. Verifica anche le finestre effettive di attività, le fonti riusate e i PGN. Le esecuzioni CUDA e C++20 restano quelle archiviate. Il [riscontro indipendente](riscontro.mjs) usa soltanto i moduli standard Node. Dai registri riconta mosse, riusi, nodi, tempi, partite e punteggi, verifica le estrazioni comuni e riproduce la decisione. La sua uscita deve coincidere con [riscontro.json](riscontro.json).
