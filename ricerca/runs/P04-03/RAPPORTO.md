# P04-03 · Conferma del bonus per i pedoni passati

**Conferma positiva.** Il candidato con il bonus ha ottenuto **318,5 punti su 576 (55,295%)**. L’intervallo al 95% per famiglia è **51,823% – 58,420%**. L’unica serie ha completato le 288 coppie previste ed è tecnicamente valida.

Il limite inferiore supera il 50% di circa 1,823 punti percentuali. Sui 10.000 campioni ordinati, i ranghi 250 e 9.750 valgono rispettivamente 597 e 673 mezzi punti su 1.152. L’intervallo ha ampiezza positiva e **597 > 576**. La decisione segue quindi il criterio fissato prima del gioco, senza usare valori arrotondati o risultati precedenti.

| Candidato | Partite | Vittorie | Patte | Sconfitte | Punti | Quota |
|---|---:|---:|---:|---:|---:|---:|
| Con il Bianco | 288 | 139 | 49 | 100 | 163,5 | 56,771% |
| Con il Nero | 288 | 137 | 36 | 115 | 155,0 | 53,819% |
| **Totale** | **576** | **276** | **85** | **215** | **318,5** | **55,295%** |

![Punteggio per famiglia e intervallo complessivo](famiglie.svg)

Il candidato supera il 50% in 10 famiglie su 12. Il risultato migliore è nella Döry Defense (30,5 su 48), la Gunderam Defense è pari (24 su 48) e la Ware Defense è sotto la parità (20 su 48). Questi confronti descrivono il campione. Il verdetto si basa solo sull’intervallo complessivo.

[Tabella per famiglia e colore](risultati.md) · [Punteggi delle 288 coppie](coppie.csv) · [10.000 campioni](bootstrap.csv) · [Partite PGN](partite.pgn) · [Dettaglio completo](risultati.json)

## Validità tecnica

- **Durata** di 2.909,279 secondi, circa 48 min 29 s, misurati con orologio monotono. Avvio il 29 dicembre 2026 alle 18:40:11 UTC e conclusione alle 19:28:40 UTC. Fastchess è uscito con codice zero e motivo `completed`. Nessun arresto anticipato, prolungamento, recupero o seconda serie.
- **Processi** identificati come arbitro PID 804, candidato 23532 e riferimento 6252. Per i motori ho confrontato i percorsi dei processi vivi e le impronte dei file. Entrambi annunciano `Ricerca 0.1`. I nomi logici e gli hash distinti ne fissano i ruoli. Un avvio per motore, nessun riavvio e impronte immutate a fine serie.
- **Verifica** di 69.569 semimosse legali con il [lettore condiviso](../../selezione/partite.mjs), di cui 6.488 di apertura. Per ciascuna delle 63.081 mosse fuori libro ho controllato la storia inviata al motore, il comando di ricerca, PVS, TT, risposta, posizione, incremento e orologi contro eventi e PGN. Residuo minimo osservato 222 ms. Colori scambiati e prefissi esatti in tutte le coppie. I 144 riepiloghi dell’arbitro concordano con i conteggi cumulativi e le cinque celle per coppia.
- **Finali** verificati sulla scacchiera, con 491 matti e 85 patte. Le patte comprendono 49 triplici ripetizioni, 24 casi di materiale insufficiente e 12 applicazioni della regola delle 50 mosse. Nessuna illegalità, crash, perdita per tempo, sostituzione o coppia incompleta. Registro degli errori vuoto e nessun avviso di anomalia.

## Protocollo e versioni

[Mandato 260376c](https://github.com/mosca200/chess-engine/blob/260376cb510d63832a05069031d4cd43828d7eae/ORCHESTRATORE.md) · [Merge 3d63a27](https://github.com/mosca200/chess-engine/commit/3d63a275b5806fdc7614fba598310f65f28a9347) · [Preregistrazione e9b1f83](https://github.com/mosca200/chess-engine/commit/e9b1f835ed9098a53875f85622b5c476874d8564) · [Piano](piano.json) · [Comandi](comandi.md) · [Preparazione](preparazione.log)

Il ramo `esperimenti/p04-03` nasce da `origin/main` al commit del mandato. Il merge senza avanzamento rapido ha incorporato [P04-02](https://github.com/mosca200/chess-engine/commit/d7a6240fe0bc29857e6c28421fcbb14e2e3616b6) soltanto sul ramo sperimentale. Ho controllato il mandato rispetto a `260376c` e il resto dell’albero rispetto a `d7a6240`. Sono rimasti invariati i motori, i pesi, i test esistenti e gli archivi precedenti.

| Ruolo | Commit o versione | SHA-256 dell’eseguibile |
|---|---|---|
| Candidato con il bonus | [725989f](https://github.com/mosca200/chess-engine/commit/725989fa4c186de8233af06cb2c313814526d983) | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| Riferimento senza bonus | [2ec9b4b](https://github.com/mosca200/chess-engine/commit/2ec9b4b80bb9d6cf4cb6518803b19ecb8e0298b7) | `2eea8d40151e3bdd59ab0d609e693c88ba8acc69e2e7a6f2f967577af374803c` |
| Arbitro fastchess | [v1.8.3-alpha](https://github.com/Disservin/fastchess/releases/tag/v1.8.3-alpha) | `a7aa6762058e1f699809e9f3d1a35b609e90dbb2c3dde32d99099d641780eb9b` |

Ho riusato i tre eseguibili dopo aver verificato le impronte del piano. L’[ambiente](congelamento.json) coincide con P04-02, su AMD Ryzen 7 5800X e Windows x64 10.0.26300. Il 29 dicembre 2026 ho congelato i file alle 18:39:47 UTC e registrato il commit alle 18:40:02 UTC. La serie è iniziata dopo il commit. Nessuna partita di prova o risultato precedente è entrato nel campione.

### Costruzione del libro

[Calendario PGN](aperture.pgn) · [Indice dettagliato](aperture.json) · [Controlli di separazione](separazione.json)

1. Ho letto le 3.865 righe dei [cinque TSV archiviati](../P04-02/fonte) del [catalogo Lichess 468fab6](https://github.com/lichess-org/chess-openings/tree/468fab651fdf9d85683f1536b60a90c069b45c32). Ho applicato le [chiavi di P04-02](../../selezione/famiglie.mjs) e confrontato ogni sequenza con il prefisso corrispondente più lungo dell’intero catalogo. Sono escluse le 90 chiavi riservate da P02-02, dal pilota e da tutto P04-02.
2. Dai 15 prefissi delle 12 famiglie prescritte ho costruito [108 varianti](../../conferma/linee.mjs) con idee di sviluppo, centro, fianchetto e sicurezza del re. Tre alternative del Bianco e tre risposte del Nero per variante producono 972 sequenze candidate. La fonte documenta i soli prefissi. I tag `Prefix` e `Added` e i rispettivi campi nell’indice separano le aggiunte dalle mosse di catalogo. Il generatore usa chess.js per la legalità, senza consultare motori.
3. Il [controllo storico](../../conferma/storico.mjs) comprende 14 fonti e 65.240 gruppi di posizioni equivalenti. Include le 64 aperture del pilota, tutte le 320 della selezione, i prefissi e le posizioni incontrate nelle partite precedenti e 16.000 continuazioni di addestramento. Per le [simmetrie](../../replica/simmetrie.mjs) contano tratto, arrocco e presa en passant legale. I contatori sono ignorati. Le 288 radici sono distinte, legali, non terminali e senza collisioni con lo storico o con i passaggi intermedi di un’altra linea selezionata.
4. Il [generatore](../../conferma/aperture.mjs) applica Fisher-Yates discendente con flusso Mulberry32 e seme 54003. Per famiglia mescola il bacino, alterna i rami in ordine di primo incontro e rimescola le 24 linee idonee. Il ramo è definito dalle prime due semimosse dopo il prefisso più breve della famiglia. Seguono 24 blocchi di 12 chiavi rimescolate, una linea per chiave, senza ripetizioni consecutive nemmeno tra blocchi.

| Chiave | Prefissi scelti e numero di linee | Rami |
|---|---|---:|
| anderssensopening | Anderssen's Opening (21) · Anderssen's Opening: Polish Gambit (3) | 9 |
| carrdefense | Carr Defense (21) · Carr Defense: Zilbermints Gambit (3) | 9 |
| waredefense | Ware Defense (21) · Ware Defense: Snagglepuss Defense (3) | 9 |
| saragossaopening | Saragossa Opening (24) | 7 |
| valenciaopening | Valencia Opening (24) | 7 |
| wadedefense | Wade Defense (24) | 8 |
| canardopening | Canard Opening (24) | 6 |
| palefaceattack | Paleface Attack (24) | 6 |
| dorydefense | Döry Defense (24) | 8 |
| gunderamdefense | Gunderam Defense (24) | 8 |
| laskersimulspecial | Lasker Simul Special (24) | 8 |
| lemmingdefense | Lemming Defense (24) | 8 |

Le 288 linee provengono da 99 delle 108 varianti prima delle due semimosse finali. Le lunghezze sono 10 semimosse per 118 linee, 12 per 158 e 14 per 12. Il tratto fuori libro spetta sempre al Bianco. Il candidato ha il Bianco nella prima partita della coppia e il Nero nella seconda. SHA-256 del calendario `c3302ba684ef82e6e1fd42861f7f9c579e9df82e4b8cc95e645d195321d6f7fc`.

### Una sola serie fissa

[Registro di esecuzione](serie.json) · [Acquisizione](acquisizione.log) · [Eventi](eventi.jsonl.gz) · [Traccia UCI](arbitro.log.gz) · [Uscita standard](stdout.log.gz) · [Errori](stderr.log.gz)

Ho mantenuto il comando della selezione modificando l’evento e il numero di turni e rimuovendo interamente lo SPRT. Primo motore Candidato, PVS su entrambi, un thread e TT di 120 MiB per motore. Due secondi iniziali più 20 ms per mossa per parte, una partita per volta. Nessuna aggiudicazione da punteggio. Il seme dell’arbitro resta 52602 e il libro è letto in ordine sequenziale. L’evento iniziale dichiara zero partite precedenti, nessuna ripresa e test sequenziale disattivato.

### Metodo di conferma

La [procedura preregistrata](../../conferma/statistiche.mjs) usa il punteggio percentuale 100 × (vittorie + 0,5 × patte) / 576. Ogni estrazione include tutte le 48 partite della famiglia, con i due colori e tutte le ripetizioni. Un nuovo flusso [Mulberry32](../../banco/piano.mjs), seme 54033, genera 10.000 campioni di 12 estrazioni con reinserimento. Gli indici partono da zero, nell’ordine ASCII della tabella dei [risultati per famiglia](risultati.md). Per ciascuno si prende la parte intera di 12 volte il numero casuale.

I due estremi al 95% sono i ranghi 250 e 9.750 dal più piccolo, contando da uno, senza interpolazione. Per conservare la precisione si ordinano interi in mezzi punti. A serie completa e valida un intervallo degenere è inconcludente. Altrimenti la conferma è positiva per limite inferiore sopra il 50%, negativa per superiore sotto il 50%, inconcludente in tutti gli altri casi. Nessun arrotondamento entra nella decisione.

### Limiti

Le 12 famiglie laterali hanno lo stesso peso, indipendentemente da quanto compaiano nelle partite reali. Diverse linee condividono molte mosse e alcune differiscono solo nel finale di apertura. Il bootstrap mantiene insieme le partite della stessa famiglia. Con soli 12 gruppi e strutture che possono ricorrere anche fra famiglie resta incerta la trasferibilità ad altri libri. Il tratto iniziale fisso e la cadenza molto breve possono favorire specifici schemi di ricerca o di gestione del tempo. Il risultato riguarda i due eseguibili a questa cadenza sulla macchina indicata. Non permette di stimare il guadagno Elo a cadenze più lunghe. La decisione su `main` resta all’orchestratore.

## Verifica offline

La [prima elaborazione](ricalcolo.log) ha prodotto le tabelle, i due CSV, il dettaglio JSON, il grafico e le [19 impronte](SHA256SUMS). Il registro della serie conserva gli hash prima e dopo la compressione. Il PGN originale include la riga vuota finale dell’arbitro. Il [riscontro indipendente](riscontro.log) legge intestazioni e risultati dei PGN, implementa Mulberry32 con prodotti interi esatti e calcola i ranghi usando frequenze dei punteggi. Coincidono le schede di tutti i gruppi, i due colori, ognuno dei 10.000 campioni e il verdetto.

Per ripetere i controlli in lettura dalla radice con Node.js 24.19.0 e chess.js 1.4.0 già installato in `laboratorio/tattica`, conservare le terminazioni di riga originali.

```powershell
node --test ricerca/conferma/aperture.test.mjs ricerca/conferma/statistiche.test.mjs
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/aperture.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
node ricerca/conferma/rapporto.mjs verifica
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Ho eseguito questi controlli in un [clone pulito](offline.log) del [commit 13425ab](https://github.com/mosca200/chess-engine/commit/13425ab57d12b4aadef391a2e2b2b9ada5dcf8cd) senza build, motori o arbitro. Le sole dipendenze Node sono state copiate dalla macchina locale. Tutti i sei test sono superati, compresi quelli su soglie esatte, intervalli degeneri, famiglia ripetuta, ranghi, colori e serie incomplete. Il ricalcolo ha riprodotto i file byte per byte e lasciato il clone pulito.
