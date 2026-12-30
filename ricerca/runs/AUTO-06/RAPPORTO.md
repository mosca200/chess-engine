# AUTO-06 breve · Previsioni, mosse e scelta della ricerca

**30 dicembre 2026 · Si conserva C con PVS.**

1. **Previsioni e mosse.** Nei sei controlli la previsione media migliora, ma la scelta della mossa mostra un vantaggio esiguo secondo C. Il saldo è +4 su 2.285 storie, e scende a −3 nel sottoinsieme in cui la previsione media migliora. L'88,4% della riduzione dell'errore viene da mosse rimaste uguali. Non emerge una relazione affidabile fra una previsione più precisa e una mossa migliore.
2. **Scelta della ricerca.** SogliaConferma ottiene +28 su 5.920 storie. Il massimo retrospettivo è +40. Restano **12 scelte nette**, sotto la soglia prefissata di **60**. Arresto prima dell'addestramento. Nessuna promozione o conclusione sulla forza in partita.

[Mandato 46aa31f](../../../ORCHESTRATORE.md) · [Piano e comando](PIANO.md) · [Diagnosi](DETTAGLIO.md) · [Margine](margine.json) · [Costi e verifiche](VERIFICHE.md)

### Come leggere il giudizio

Nelle divergenze, C-PVS ha esaminato ogni mossa distinta dalla posizione successiva con la storia completa, TT nuova e 2.097.152 nodi, otto volte la quota ordinaria. Si applica il [criterio di AUTO-02](../../auto02/ricerca.mjs). Due esiti provati consentono il confronto diretto. Altrimenti ciascun figlio richiede una prova oppure due livelli finali entro 45 centesimi di pedone. Se manca questa stabilità il confronto è incerto. Con stabilità, uno scarto inferiore a 40 centesimi è neutro.

**Tutti i guadagni e le regressioni riportati sono stime.** Nessun confronto ha due prove scacchistiche. Il giudice condivide la ricerca e la valutazione del riferimento C-PVS e può condividerne gli errori. I saldi contano guadagni meno regressioni. I punti di partita compaiono solo nelle sfide già giocate.

## 1. Dalla previsione alla mossa

Per ogni ciclo ho ricostruito la storia fino alla mossa del genitore e verificato dai registri FEN, pesi, opzioni, quota, livelli e risposta. Il ricalcolo di [AUTO-05](../../auto05/esito.mjs) riproduce le sei selezioni tra quattro varianti e le decisioni. Per il sesto ciclo la base è D51. Le colonne Δ contano le storie in cui cambia il valore statico in centesimi di pedone o la mossa PVS.

| Variante su genitore | Storie | Statica Δ | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| D13 su C | 384 | 377 | 143 | 6 | 8 | 114 | 15 | −2 |
| D23 su C | 384 | 378 | 154 | 13 | 8 | 121 | 12 | +5 |
| D33 su C | 382 | 373 | 150 | 9 | 6 | 114 | 21 | +3 |
| D41 su C | 384 | 376 | 92 | 6 | 6 | 69 | 11 | 0 |
| D51 su C | 384 | 382 | 127 | 8 | 9 | 93 | 17 | −1 |
| D61 su D51 | 367 | 361 | 82 | 6 | 7 | 64 | 5 | −1 |
| **Sei cicli** | 2285 | 2247 | 748 | 48 | 44 | 575 | 81 | +4 |

Dei 2.247 cambi di valutazione statica, 1.511 lasciano invariata la mossa. Dei 38 valori statici rimasti uguali, 12 accompagnano un cambio di mossa. La ricerca valuta anche le posizioni successive. Le variazioni di probabilità e quelle in centesimi hanno qui gli stessi conteggi.

### Dove si riduce l'errore

Si mantengono i pesi di AUTO-05 per turni, partite e famiglie, poi si dà lo stesso peso ai sei cicli. La riduzione è l'errore quadratico medio prima meno quello dopo. Le due colonne a destra sono contributi additivi sul campione intero.

| Bersaglio | Prima | Dopo | Riduzione | Mossa uguale | Mossa diversa |
|---|---:|---:|---:|---:|---:|
| Seguito a quattro semimosse | 0,0239473 | 0,0228893 | 0,0010580 | 0,0010738 | −0,0000158 |
| Esito del genitore | 0,1116389 | 0,1092801 | 0,0023588 | 0,0019478 | 0,0004109 |
| Media | 0,0677931 | 0,0660847 | 0,0017084 | 0,0015108 | 0,0001976 |

**L'88,4% della riduzione media si ottiene a mossa invariata.** Per il seguito, dove la mossa cambia l'errore aggregato aumenta leggermente. Per l'esito finale diminuisce anche in quel gruppo. Il bersaglio resta la partita del genitore, compreso il seguito che la variante avrebbe potuto evitare.

| Bersaglio | Previsione | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| seguito | migliora | 1021 | 737 | 284 | 18 | 23 | 212 | 31 | −5 |
| seguito | pari | 38 | 26 | 12 | 0 | 0 | 10 | 2 | 0 |
| seguito | peggiora | 1226 | 774 | 452 | 30 | 21 | 353 | 48 | +9 |
| esito | migliora | 1144 | 796 | 348 | 25 | 27 | 264 | 32 | −2 |
| esito | pari | 39 | 27 | 12 | 0 | 0 | 10 | 2 | 0 |
| esito | peggiora | 1102 | 714 | 388 | 23 | 17 | 301 | 47 | +6 |
| media | migliora | 1152 | 806 | 346 | 23 | 26 | 265 | 32 | −3 |
| media | pari | 38 | 26 | 12 | 0 | 0 | 10 | 2 | 0 |
| media | peggiora | 1095 | 705 | 390 | 25 | 18 | 300 | 47 | +7 |

Quando migliora la previsione media, la mossa cambia in 346 casi su 1.152. Il saldo di quei cambi è −3. Quando peggiora, cambia in 390 su 1.095 con saldo +7. Questi dati non dimostrano nemmeno che peggiorare la previsione sia utile. I turni della stessa partita sono collegati e i cambi con segno sono pochi. [Tabelle per ciclo](DETTAGLIO.md) · [Pesi e previsioni per ID](previsioni.json.gz) · [Risultati completi](diagnosi.json)

### Confronto comune sulle storie di R24

Fra le 372 storie, C e D51 differiscono nella statica 367 volte e nella mossa 160. Tutti e quattro i metodi concordano in 204 casi. Con i bersagli di R24, l'errore medio scende da 0,0838229 a 0,0815722. La riduzione di 0,0022506 comprende +0,0023301 a mossa uguale e −0,0000794 a mossa diversa, salvo arrotondamenti. Il [dettaglio](DETTAGLIO.md) separa seguito ed esito anche qui.

| Contro C-PVS | Storie | Mossa = | Mossa Δ | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| D51-PVS | 372 | 212 | 160 | 8 | 8 | 134 | 10 | 0 |
| AlphaBeta | 372 | 364 | 8 | 1 | 1 | 4 | 2 | 0 |
| SogliaConferma | 372 | 358 | 14 | 2 | 0 | 9 | 3 | +2 |

Le altre ricerche ripropongono esattamente **6 dei 160 cambi di D51**. Tre vengono da AlphaBeta soltanto, due da SogliaConferma soltanto e uno da entrambe. È condiviso **1 degli 8 guadagni e 1 delle 8 regressioni**. I tre casi con un cambiamento di ricerca valutato con segno chiariscono la differenza fra condividere un'idea e trovare un'occasione sfuggita.

| ID | C-PVS | D51 | AlphaBeta | SogliaConferma | Stima rispetto a C-PVS |
|---|---|---|---|---|---|
| R6/14/33 | a1a2 | e1c1 | e1c1 | e1c1 | Tutti e tre +44 cp |
| R6/24/91 | d4d3 | d4e4 | d4e4 | d4d3 | D51 e AlphaBeta −66 cp |
| R6/16/63 | b2c1 | d1f2 | b2c1 | g2g1 | D51 +278 cp, SogliaConferma +267 cp |

Sono **zero** le storie in cui un'altra ricerca migliora su C-PVS mentre D51 non migliora. Su una storia SogliaConferma trova una diversa alternativa favorevole. Sei miglioramenti di D51 non hanno alcun guadagno corrispondente delle altre ricerche. È un riscontro retrospettivo su 12 partite di famiglie note, successivo alla scelta di D51. [Giudizi per storia](R6/giudizi.json.gz)

### Le sfide già giocate

Per ognuna delle 16 coppie a colori invertiti per ciclo, il conteggio parte dalla fine del libro e si ferma prima della prima mossa diversa. La colonna “Comuni” somma le semimosse comuni delle 16 coppie, “Bivio subito” conta i prefissi vuoti. V, P e S indicano vittorie, patte e sconfitte della variante.

| Variante | Comuni | Mediana | Min–max | Bivio subito | Identiche | V | P | S | Punti su 32 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| D13 | 37 | 2 | 0–10 | 4 | 0 | 8 | 7 | 17 | 11,5 |
| D23 | 29 | 1 | 0–6 | 6 | 0 | 10 | 3 | 19 | 11,5 |
| D33 | 29 | 1 | 0–5 | 2 | 0 | 13 | 6 | 13 | 16 |
| D41 | 71 | 3 | 0–25 | 2 | 0 | 13 | 3 | 16 | 14,5 |
| D51 | 40 | 2 | 0–8 | 3 | 0 | 18 | 3 | 11 | 19,5 |
| D61 | 53 | 3 | 0–15 | 3 | 0 | 10 | 7 | 15 | 13,5 |

Nessuna delle 96 coppie è identica. I 259 tratti comuni precedono 96 divergenze, 20 delle quali immediate. Tutti gli 86,5 punti delle varianti provengono quindi dalle coppie divergenti. D51 ha ottenuto 19,5 su 32 nella sfida e un saldo di −1 nel controllo delle mosse. Le aperture sono diverse e la variante è stata scelta fra quattro. Il risultato di una partita non si può attribuire alla prima divergenza. [Prefissi, mosse e punti per coppia](sfide.json)

## 2. Scelta fra ricerche

Per lo studio ho usato le 5.920 storie di apprendimento di AUTO-03, 16 per ognuna di 370 partite in otto famiglie. Per avere tempi osservati nelle stesse condizioni ho eseguito anche PVS da zero. Tutte le modalità hanno ricevuto la stessa storia completa, C con [gli stessi pesi](../P03-01/C.pesi), TT indipendente e quota ordinaria. Nessuna rete e nessuna politica appresa. I risultati della diagnosi sono esclusi.

Su **5.632 storie su 5.920** i tre metodi scelgono la stessa mossa. Nei restanti 288 casi ci sono sempre due mosse distinte. Si sono quindi giudicati 576 figli. Le due alternative cambiano insieme la mossa di PVS in 33 casi, perciò le righe della tabella si sovrappongono.

| Rispetto a PVS | Cambi | Guadagni | Regressioni | Neutri | Incerti | Saldo | Unico migliore |
|---|---:|---:|---:|---:|---:|---:|---:|
| PVS | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| AlphaBeta | 134 | 2 | 16 | 91 | 25 | −14 | 2 |
| SogliaConferma | 187 | 38 | 10 | 104 | 35 | +28 | 38 |

L'ultima colonna conta le storie in cui il metodo supera entrambi gli altri sul punteggio assegnato. In 9 casi vincono a pari merito PVS e AlphaBeta, in 15 PVS e SogliaConferma. In 5.855 casi il punteggio è identico per tutti, comprese 223 divergenze senza segno. L'accordo non garantisce una mossa corretta.

### Perché ci si ferma

PVS vale zero. Per gli altri metodi si somma +1 per una mossa migliore, −1 per una peggiore e zero per una mossa invariata, neutra o incerta. Scegliendo dopo aver visto i giudizi, si possono ottenere **40** guadagni. SogliaConferma da sola ne ottiene 38 e perde 10 volte, con saldo **+28**. Il margine di **12** si compone delle dieci regressioni evitabili e dei due guadagni esclusivi di AlphaBeta. Equivale a 0,203 scelte nette ogni 100 storie.

| Famiglia | Storie | Divergenze | Saldo AB | Regressioni AB | Saldo SC | Regressioni SC | Massimo | Contributo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Siciliana | 1120 | 55 | −3 | 4 | +4 | 2 | 7 | 3 |
| Scozzese | 400 | 20 | 0 | 0 | +5 | 0 | 5 | 0 |
| Est-indiana | 720 | 33 | 0 | 1 | +4 | 1 | 6 | 2 |
| Nimzo-indiana | 640 | 27 | −2 | 2 | +1 | 1 | 2 | 1 |
| Spagnola | 960 | 50 | −5 | 5 | +4 | 3 | 7 | 3 |
| Gambetto di donna | 1040 | 55 | −2 | 2 | +4 | 2 | 6 | 2 |
| Olandese | 400 | 26 | −1 | 1 | +3 | 1 | 4 | 1 |
| Caro-Kann | 640 | 22 | −1 | 1 | +3 | 0 | 3 | 0 |
| **Totale** | 5920 | 288 | −14 | 16 | +28 | 10 | 40 | 12 |

AB indica AlphaBeta e SC SogliaConferma. PVS vale zero in ogni famiglia. Ogni contributo è il massimo della famiglia meno il saldo di SC, il miglior metodo fisso globale. Nessuna famiglia contribuisce per più di tre scelte. [Margine e pareggi per famiglia](margine.json) · [Giudizi](studio/giudizi.json.gz) · [Dialoghi UCI](studio/uci)

Il criterio congelato richiede **almeno 60**. La campagna si chiude prima dell'apprendimento. Le 1.760 storie riservate alla verifica sono rimaste escluse. Le 120 storie per l'eventuale costo sono state [prefissate](costo-prefissato.json) e la misura isolata del selettore non è stata eseguita. Nessun torneo. La soglia riguarda l'utilità potenziale di selezionare la ricerca con questa misura. Rimane aperta la questione della forza in partita.

## Tracciabilità

La campagna ha richiesto **16 minuti e 30,903 secondi** su 40 minuti, con un solo avvio. Il [registro dei tempi](tempi.json) include preparazione dei campioni, calcolo e salvataggi. Su 23.944 nuove richieste, 177 hanno raggiunto la protezione interna a 128 livelli prima della quota. In tutte le storie interessate c'è stato accordo fra i metodi. Tutti i giudizi profondi hanno raggiunto la quota.

I [controlli offline](VERIFICHE.md) comprendono il ricalcolo da copia pulita, il riscontro indipendente dei dialoghi e le prove sintetiche di ripresa. Piano e campioni sono stati registrati in Git prima delle nuove ricerche. Il ramo sperimentale mantiene intatti i sorgenti del motore e gli archivi precedenti.
