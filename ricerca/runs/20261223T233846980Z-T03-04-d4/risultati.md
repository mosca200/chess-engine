# T03-04 · Provare prima la stessa difesa riduce le visite?

## Esito e decisione

**SogliaConferma · aggravio.** Con il riuso, il quarto livello costa 4.156.151 visite contro 3.634.138 a opzione spenta. La differenza è **+522.013 (+14,3641%, IC 95% da +10,5984% a +18,3456%)**. Il tempo esterno totale fino a d4 varia di +3.681,585 ms (+8,8205%, IC 95% da +6,4894% a +11,1414%).

**PVS, controllo secondario · aggravio.** Con il riuso, il quarto livello costa 3.974.239 visite contro 3.383.323 a opzione spenta. La differenza è **+590.916 (+17,4656%, IC 95% da +13,9986% a +21,0245%)**. Il tempo esterno totale fino a d4 varia di +4.334,018 ms (+10,8258%, IC 95% da +8,8422% a +12,8289%).

La variazione di SogliaConferma meno quella di PVS è **−3,1014 pp (IC 95% da −5,6227 a −0,9177)**. L’aggravio relativo è minore per SogliaConferma. Il costo cresce in entrambi i metodi. Il divario d4 fra SogliaConferma e PVS passa da +250.815 visite (+7,4133%) a +181.912 (+4,5773%).

**Non raccomando una replica per SogliaConferma.** Non raccomando una replica per PVS. La decisione richiede tutte le FEN, controlli superati, IC delle visite interamente sotto zero e tempo totale osservato senza aumento per lo stesso metodo. I controlli e la copertura sono completi. Entrambi i costi aumentano. ReuseDefense resta disattivata. AlphaBeta resta la modalità predefinita.

## Protocollo e verifiche

Tutte le 320 FEN di sviluppo di [T03-02](../20261223T224025893Z-T03-02-d4/risultati.md), 160 brevi e 160 lunghe, senza esclusioni. Le 960 della replica T03-03 restano fuori. Un solo eseguibile Release -O3 -DNDEBUG C++20, un thread e TT da 120 MiB con una nuova generazione a ogni `go`. AMD Ryzen 3 7320U with Radeon Graphics, Windows 10.0.26300 x64, Node.js v24.14.0.

[Suite Release](../20261223T233528650Z-T03-04/verifica.json) superata prima delle misure. SHA-256 del resoconto `d2390514e0c31036587365402df9fa3c2cc5e40f196f76b731b6705875a328ed`, del motore `decf26760a5f1fbe4844e1da386c5e5bd69756d8b697a9f6eb4aa7f8d241817e`. [Minimax esaustivo](../20261223T233528650Z-T03-04/minimax.log) con e senza TT, [prove dirette e arresti](../20261223T233528650Z-T03-04/controllo.log) e [protocollo UCI](../20261223T233528650Z-T03-04/protocollo.log).

S indica SogliaConferma, P indica PVS. Il suffisso 0 indica opzione spenta e 1 accesa. Il [calendario](calendario.jsonl.gz) è stato congelato il `2026-12-23T23:38:47.001Z`, prima della [raccolta](raccolta.json) iniziata il `2026-12-23T23:39:00.428Z`. Mulberry32 con seme `30304` permuta le quattro etichette per FEN e le FEN di ciascun giro. Con le sequenze ABDC, BCAD, CDBA, DACB ogni configurazione occupa tutti i posti una volta. Le 3.840 precedenze interne ai blocchi coprono tutte le 12 coppie ordinate una volta per FEN.

Dopo [otto riscaldamenti](riscaldamento.jsonl.gz) su due posizioni esterne, 5.120 [ricerche cronometrate](misure.jsonl.gz) in quattro giri. Cronometro monotono da `go depth 4` a `bestmove`, inclusi trasporto UCI e gestione dei suggerimenti. Configurazione, caricamento della FEN, verifiche e scritture sono fuori intervallo. La fase delle misure ha richiesto 173,909 s comprese le operazioni tra ricerche. Il ciclo completo con tracce è durato 241,317 s.

- Tutte le ricerche sono complete, con 20.480 livelli e conteggi ripetibili. Le configurazioni spente riproducono mossa, valori o limiti e visite dei 2.560 livelli storici. Identità acceso/spento fino a d3 in 7.680 confronti.
- In 5.120 confronti a quattro per livello la mossa coincide, i due PVS danno lo stesso valore esatto e i due intervalli a soglia lo contengono.
- Le 1.280 [tracce](tracce.jsonl.gz) provengono da un processo successivo. Riproducono decisioni e conteggi, con tempi esclusi. La verifica ricostruisce le finestre, le domande e le coppie locali per padre. [Nessuna anomalia](anomalie.json).
- [Controllo indipendente](legali.json) con chess.js 1.4.0 sui 1.778.848 figli ordinari. Su 756.547 suggerimenti esaminati nella lista legale, 655.976 sono legali e 100.571 illegali. Verificati 415.495 cambi di ordine, senza differenze.

## Confronti appaiati

Le visite a d4 sono la differenza tra i cumulativi d4 e d3. Ogni FEN conta una volta, a prescindere dall’uso della difesa. Per A − B la variazione è `100 × (Σ A − Σ B) / Σ B`. Il segno negativo indica un costo minore di A. I tre conteggi indicano meno, uguale o più costo. La mediana usa il punto medio dei due valori centrali e il p95 il rango superiore.

Intervalli percentili al 95% da 10.000 ricampionamenti con reinserimento, Mulberry32 con seme `123456789` e FEN ordinate per ID ASCII. Gli stessi indici estraggono insieme metodi, opzioni e quattro tempi della FEN. A ogni estrazione si ricalcolano i rapporti delle somme e poi la loro differenza in punti percentuali (pp). Estremi ai ranghi 250 e 9.750. Solo un intervallo interamente sotto zero indica risparmio, interamente sopra zero indica aggravio. Se contiene zero, l’esito è inconcludente.

### Visite

| Config. | Fino a d3 | Solo d4 | d4 mediana / p95 | Fino a d4 | Cumulativo mediana / p95 |
| --- | --- | --- | --- | --- | --- |
| S0 | 1.045.921 | 3.634.138 | 8.220,5 / 32.018 | 4.680.059 | 10.951,5 / 36.731 |
| S1 | 1.045.921 | 4.156.151 | 9.942,0 / 33.485 | 5.202.072 | 12.742,0 / 39.931 |
| P0 | 1.065.390 | 3.383.323 | 7.873,5 / 28.821 | 4.448.713 | 10.877,5 / 36.718 |
| P1 | 1.065.390 | 3.974.239 | 9.589,5 / 30.955 | 5.039.629 | 12.832,5 / 38.400 |

| Costo | Coppia | Δ totale | Var. | IC 95% | FEN − / = / + | Δ mediana / p95 | Tolte / aggiunte |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo d4 | S1 − S0 | +522.013 | +14,3641% | da +10,5984% a +18,3456% | 44 / 0 / 276 | 1.223,5 / 5.869 | 124.490 / 646.503 |
| Solo d4 | P1 − P0 | +590.916 | +17,4656% | da +13,9986% a +21,0245% | 33 / 0 / 287 | 1.408,5 / 6.804 | 69.750 / 660.666 |
| Solo d4 | S0 − P0 | +250.815 | +7,4133% | da +2,8570% a +12,6406% | 137 / 0 / 183 | 24,5 / 6.246 | 179.940 / 430.755 |
| Solo d4 | S1 − P1 | +181.912 | +4,5773% | da +0,9140% a +8,7357% | 152 / 0 / 168 | 12,5 / 6.031 | 228.357 / 410.269 |
| Cumulativo | S1 − S0 | +522.013 | +11,1540% | da +8,2655% a +14,1283% | 44 / 0 / 276 | 1.223,5 / 5.869 | 124.490 / 646.503 |
| Cumulativo | P1 − P0 | +590.916 | +13,2829% | da +10,7512% a +15,8635% | 33 / 0 / 287 | 1.408,5 / 6.804 | 69.750 / 660.666 |
| Cumulativo | S0 − P0 | +231.346 | +5,2003% | da +1,6121% a +9,2703% | 180 / 1 / 139 | −47,5 / 7.026 | 235.872 / 467.218 |
| Cumulativo | S1 − P1 | +162.443 | +3,2233% | da +0,1898% a +6,6307% | 184 / 0 / 136 | −78,0 / 6.170 | 279.476 / 441.919 |

Il divario fra le due variazioni sul cumulativo è −2,1289 pp (IC 95% da −3,9990 a −0,5141). Il prefisso identico entro metodo lascia invariata la differenza assoluta acceso meno spento.

### Tempi esterni fino a d4

Tutti i tempi sono in millisecondi. Totali su 1.280 ricerche per configurazione. Le prime distribuzioni usano ogni singola ricerca, le ultime la media dei quattro giri per FEN.

| Config. | Totale | Media | Mediana / p95 | Mediana / p95 per FEN | Totali giri 1 / 2 / 3 / 4 |
| --- | --- | --- | --- | --- | --- |
| S0 | 41.738,915 | 32,609 | 26,152 / 80,128 | 26,233 / 77,679 | 10.469,072 / 10.427,333 / 10.350,323 / 10.492,186 |
| S1 | 45.420,499 | 35,485 | 29,092 / 82,527 | 29,228 / 81,583 | 11.361,616 / 11.372,258 / 11.275,069 / 11.411,556 |
| P0 | 40.034,148 | 31,277 | 25,908 / 77,239 | 26,179 / 75,407 | 10.038,754 / 9.997,082 / 9.978,962 / 10.019,350 |
| P1 | 44.368,165 | 34,663 | 29,032 / 81,706 | 29,312 / 81,684 | 11.143,139 / 11.050,186 / 11.041,624 / 11.133,216 |

| Coppia | Δ totale | Var. | IC 95% | Δ mediana / p95 | Ricerche − / = / + | Δ mediana / p95 per FEN | FEN − / = / + |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 − S0 | +3.681,585 | +8,8205% | da +6,4894% a +11,1414% | 2,167 / 11,790 | 216 / 0 / 1.064 | 2,164 / 11,192 | 50 / 0 / 270 |
| P1 − P0 | +4.334,018 | +10,8258% | da +8,8422% a +12,8289% | 2,589 / 13,102 | 169 / 0 / 1.111 | 2,559 / 12,954 | 41 / 0 / 279 |
| S0 − P0 | +1.704,767 | +4,2583% | da +1,2217% a +7,6080% | −0,057 / 13,855 | 664 / 0 / 616 | −0,052 / 12,276 | 163 / 0 / 157 |
| S1 − P1 | +1.052,334 | +2,3718% | da −0,2823% a +5,2203% | −0,241 / 14,249 | 708 / 0 / 572 | −0,158 / 12,311 | 179 / 0 / 141 |

Le differenze confrontano la stessa FEN nello stesso giro. Per il conteggio delle posizioni si confrontano i quattro tempi sommati prima dell’arrotondamento. La differenza fra le variazioni di tempo è −2,0053 pp (IC 95% da −3,7674 a −0,3910).

### Brevi e lunghe

Lettura descrittiva dei due gruppi fissati in T03-02. La decisione riguarda l’intero campione.

| Gruppo | Coppia | Δ d4 | Var. d4 | IC 95% | FEN − / = / + | Δ ms | Var. tempo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Brevi (160) | S1 − S0 | +273.369 | +14,6885% | da +9,6657% a +20,0382% | 25 / 0 / 135 | +1.838,689 | +8,5774% |
| Brevi (160) | P1 − P0 | +306.351 | +17,6006% | da +12,9616% a +22,4613% | 17 / 0 / 143 | +2.235,077 | +10,9674% |
| Lunghe (160) | S1 − S0 | +248.644 | +14,0237% | da +8,3405% a +19,9199% | 19 / 0 / 141 | +1.842,896 | +9,0772% |
| Lunghe (160) | P1 − P0 | +284.565 | +17,3225% | da +12,2111% a +22,5081% | 16 / 0 / 144 | +2.098,941 | +10,6789% |

## Cosa succede nelle risposte

Un padre conserva solo l’ultima candidata confutata e la risposta che ha causato il taglio beta. Alla domanda successiva sulla stessa candidata non propone quella risposta. Per una sorella la cerca nella lista legale, promozione compresa. La colloca dietro l’eventuale mossa legale della TT o in testa, con ordine residuo stabile. Punteggio e taglio vengono ricalcolati. L’effetto è limitato ai figli ordinari in d4. Alla radice riguarda le risposte alle candidate, senza spostare le candidate stesse.

| Config. | Figli | Stessa | Disponibili | TT diretta | Terminale | Reclamo | Lista | FEN con cambio | FEN con prova |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | 473.486 | 35 | 434.076 | 54.113 | 28 | 0 | 379.935 | 320 | 320 |
| P1 | 421.230 | 0 | 382.790 | 6.162 | 16 | 0 | 376.612 | 320 | 320 |

Una coppia è disponibile se proviene da una candidata diversa dello stesso padre. Il conteggio esclude le nuove verifiche della stessa candidata e include le uscite prima della lista. Nella lista le classi si escludono a vicenda. “Già prima” indica il primo posto libero dopo la TT. “Saltate” conta le risposte spostate al secondo posto quando il primo produce già il taglio.

| Config. | Disponibili | Lista | Illegali | Uguali TT | Già prime | Spostate | Saltate | Provate | Tagli | Fallite | Visite fallite |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | 434.076 | 379.935 | 51.134 | 49.868 | 71.050 | 207.883 | 24.559 | 183.324 | 159.254 | 24.070 | 266.532 |
| P1 | 382.790 | 376.612 | 49.437 | 46.697 | 72.866 | 207.612 | 21.736 | 185.876 | 164.149 | 21.727 | 253.742 |

### Radice, nodi interni e tipo di risposta

Il tipo è quello della risposta nella nuova posizione se ne è verificata la legalità, altrimenti quello all’origine. Una promozione con cattura è inclusa nelle catture. Il padre di un figlio a ply 1 è la radice, a ply 2 o 3 è interno. Ogni riga “Tutte” è il subtotale delle tre successive.

| Config. | Padre | Risposta | Disponibili | Lista | Illegali | Uguali TT | Già prime | Spostate | Saltate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | Radice | Tutte | 12.993 | 12.993 | 2.865 | 4.598 | 1.067 | 4.463 | 4.303 |
| S1 | Radice | Tranquilla | 4.560 | 4.560 | 141 | 544 | 48 | 3.827 | 3.680 |
| S1 | Radice | Cattura | 8.427 | 8.427 | 2.720 | 4.052 | 1.019 | 636 | 623 |
| S1 | Radice | Promozione | 6 | 6 | 4 | 2 | 0 | 0 | 0 |
| S1 | Interni | Tutte | 421.083 | 366.942 | 48.269 | 45.270 | 69.983 | 203.420 | 20.256 |
| S1 | Interni | Tranquilla | 218.469 | 188.133 | 6.960 | 24.189 | 3.108 | 153.876 | 17.132 |
| S1 | Interni | Cattura | 202.208 | 178.409 | 41.232 | 21.022 | 66.738 | 49.417 | 3.114 |
| S1 | Interni | Promozione | 406 | 400 | 77 | 59 | 137 | 127 | 10 |
| P1 | Radice | Tutte | 11.293 | 11.293 | 2.487 | 4.193 | 991 | 3.622 | 3.514 |
| P1 | Radice | Tranquilla | 3.554 | 3.554 | 83 | 366 | 37 | 3.068 | 2.968 |
| P1 | Radice | Cattura | 7.733 | 7.733 | 2.400 | 3.825 | 954 | 554 | 546 |
| P1 | Radice | Promozione | 6 | 6 | 4 | 2 | 0 | 0 | 0 |
| P1 | Interni | Tutte | 371.497 | 365.319 | 46.950 | 42.504 | 71.875 | 203.990 | 18.222 |
| P1 | Interni | Tranquilla | 188.136 | 185.852 | 6.758 | 22.360 | 2.835 | 153.899 | 15.396 |
| P1 | Interni | Cattura | 182.990 | 179.102 | 40.118 | 20.088 | 68.932 | 49.964 | 2.816 |
| P1 | Interni | Promozione | 371 | 365 | 74 | 56 | 108 | 127 | 10 |

| Config. | Padre | Risposta | Provate | Tagli | Fallite | Visite con taglio | Visite fallite |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | Radice | Tutte | 160 | 44 | 116 | 31.570 | 8.148 |
| S1 | Radice | Tranquilla | 147 | 39 | 108 | 29.029 | 7.969 |
| S1 | Radice | Cattura | 13 | 5 | 8 | 2.541 | 179 |
| S1 | Radice | Promozione | 0 | 0 | 0 | 0 | 0 |
| S1 | Interni | Tutte | 183.164 | 159.210 | 23.954 | 1.506.273 | 258.384 |
| S1 | Interni | Tranquilla | 136.744 | 116.120 | 20.624 | 1.172.784 | 226.361 |
| S1 | Interni | Cattura | 46.303 | 42.974 | 3.329 | 332.885 | 32.005 |
| S1 | Interni | Promozione | 117 | 116 | 1 | 604 | 18 |
| P1 | Radice | Tutte | 108 | 32 | 76 | 17.967 | 10.593 |
| P1 | Radice | Tranquilla | 100 | 29 | 71 | 17.272 | 10.486 |
| P1 | Radice | Cattura | 8 | 3 | 5 | 695 | 107 |
| P1 | Radice | Promozione | 0 | 0 | 0 | 0 | 0 |
| P1 | Interni | Tutte | 185.768 | 164.117 | 21.651 | 1.500.723 | 243.149 |
| P1 | Interni | Tranquilla | 138.503 | 119.723 | 18.780 | 1.154.075 | 214.336 |
| P1 | Interni | Cattura | 47.148 | 44.278 | 2.870 | 346.044 | 28.795 |
| P1 | Interni | Promozione | 117 | 116 | 1 | 604 | 18 |

Ogni prova comprende il suo sottoalbero e l’eventuale seconda ricerca PVS. Un fallimento significa che la risposta spostata non ha tagliato, anche quando una mossa successiva ci riesce. I costi per tentativo possono sovrapporsi. Unendo gli intervalli di visite dei fallimenti per FEN si ottengono 265.468 visite distinte in S1 e 252.578 in P1. Queste visite includono lavoro che potrebbe essere necessario anche nell’ordine di controllo.

### Dove varia il costo a d4

Il conteggio seguente assegna ogni visita una sola volta. Per configurazione si aggiungono 320 visite alla radice alle quattro componenti. La radice si annulla nelle differenze.

| Config. | Ply 1 | Ply 2 | Ply 3 | Quiescenza | Totale d4 |
| --- | --- | --- | --- | --- | --- |
| S0 | 13.436 | 32.279 | 416.290 | 3.171.813 | 3.634.138 |
| S1 | 13.844 | 33.064 | 426.578 | 3.682.345 | 4.156.151 |
| P0 | 11.947 | 23.070 | 387.110 | 2.960.876 | 3.383.323 |
| P1 | 11.947 | 22.995 | 386.288 | 3.552.689 | 3.974.239 |
| S1 − S0 | +408 | +785 | +10.288 | +510.532 | +522.013 |
| P1 − P0 | 0 | −75 | −822 | +591.813 | +590.916 |

In quiescenza SogliaConferma registra +510.532 visite e PVS +591.813 rispetto ai rispettivi controlli. Sui tre ply ordinari la differenza è +11.481 per SogliaConferma e −897 per PVS. La quiescenza usa le stesse regole in tutti i casi.

Il solo conteggio dei tagli non misura il risparmio. Anche un taglio riuscito può richiedere più visite della prima risposta nell’ordine precedente. L’ordine può cambiare anche i limiti fail-soft, le domande successive e le linee che entrano in quiescenza. Il saldo appaiato copre l’intera iterazione.

## Tracce agli estremi

Estremi delle differenze di visite a d4 per metodo, con precedenza all’ID minore in caso di parità. I riferimenti `riga:indice` partono da 1 nella sequenza decompressa di [tracce.jsonl.gz](tracce.jsonl.gz) e nel vettore `lines`. [estremi.json](estremi.json) conserva tutti i figli della radice, il taglio di origine e la prima prova dopo un cambio d’ordine. Le due chiamate iniziano con la stessa storia e finestra. Questo esempio locale illustra il meccanismo e da solo non spiega il saldo della FEN.

### SogliaConferma · maggior risparmio · `02y4j`

`q1rr2k1/1b2bpp1/p2pp2p/8/2P1n3/P2B1N2/1B2QPPP/3RR1K1 w - - 0 23`

Decisione comune `d3e4`. Da 45.403 a 21.853 visite a d4 (**−23.550**). Tracce spenta e accesa alle righe 1173 e 1174. Fra le candidate alla radice, il contributo maggiore nella direzione del saldo è `h2h4`, da 5.968 a 2.320 visite (−3.648), sommando tutte le chiamate.

- Prima prova dopo `d3e4 b7e4 b2e5`. Nel padre `3932`, `e4f3` aveva confutato `b2d4` (`1174:167`, valore 107 con beta -200).
- Nel figlio `4024`, finestra `[-201, -200)`, la risposta `e4f3` passa dalla posizione 2 alla 1 (TT assente). Costa 6 visite e restituisce 107 con taglio.
- Intero figlio a parità di ingresso, spento `1173:168` con 8 visite e taglio `d6e5`, acceso `1174:168` con 7 e taglio `e4f3`.
- Nell’intera posizione si contano 626 prove, 598 tagli e 28 fallimenti (898 visite inclusive).

### SogliaConferma · maggior aggravio · `03eEH`

`3r1rk1/pb3ppp/1pq1pn2/2b3N1/2P5/1P6/PBB2PPP/R2R1QK1 b - - 3 18`

Decisione comune `h7h6`. Da 18.119 a 39.523 visite a d4 (**+21.404**). Tracce spenta e accesa alle righe 769 e 770. Fra le candidate alla radice, il contributo maggiore nella direzione del saldo è `b6b5`, da 202 a 2.638 visite (+2.436), sommando tutte le chiamate.

- Prima prova dopo `d8d1 c2d1 b6b5`. Nel padre `4634`, `b2d4` aveva confutato `c5d4` (`770:157`, valore 234 con beta -15).
- Nel figlio `4709`, finestra `[-16, -15)`, la risposta `b2d4` passa dalla posizione 6 alla 1 (TT assente). Costa 6 visite e restituisce -218 senza taglio.
- Intero figlio a parità di ingresso, spento `769:158` con 21 visite e taglio `b2f6`, acceso `770:158` con 27 e taglio `b2f6`.
- Nell’intera posizione si contano 999 prove, 966 tagli e 33 fallimenti (1.548 visite inclusive).

### PVS · maggior risparmio · `022Py`

`rnbq2r1/pp2b2k/2p1p2p/3pN3/2PPp1Q1/1P2P1P1/P4PBP/R4RK1 w - - 3 14`

Decisione comune `g4f4`. Da 84.394 a 68.561 visite a d4 (**−15.833**). Tracce spenta e accesa alle righe 731 e 732. Fra le candidate alla radice, il contributo maggiore nella direzione del saldo è `g4f4`, da 40.200 a 28.103 visite (−12.097), sommando tutte le chiamate.

- Prima prova dopo `g4h3 a7a5 a1e1`. Nel padre `6482`, `g8g5` aveva confutato `a1d1` (`732:10`, valore 222 con beta 213).
- Nel figlio `7896`, finestra `[212, 213)`, la risposta `g8g5` passa dalla posizione 4 alla 1 (TT assente). Costa 52 visite e restituisce 222 con taglio.
- Intero figlio a parità di ingresso, spento `731:11` con 392 visite e taglio `g8g5`, acceso `732:11` con 53 e taglio `g8g5`.
- Nell’intera posizione si contano 577 prove, 486 tagli e 91 fallimenti (5.251 visite inclusive).

### PVS · maggior aggravio · `03SUf`

`r2q3r/pp2kpp1/2n1p3/3pb3/3n2Q1/2NB4/PPPB1PPP/3RR1K1 w - - 7 20`

Decisione comune `e1e5`. Da 31.317 a 50.136 visite a d4 (**+18.819**). Tracce spenta e accesa alle righe 207 e 208. Fra le candidate alla radice, il contributo maggiore nella direzione del saldo è `g1f1`, da 721 a 2.211 visite (+1.490), sommando tutte le chiamate.

- Prima prova dopo `e1e5 c6e5 a2a4`. Nel padre `12450`, `e5d3` aveva confutato `g4g7` (`208:7`, valore -58 con beta -148).
- Nel figlio `12588`, finestra `[-149, -148)`, la risposta `e5d3` passa dalla posizione 2 alla 1 (TT assente). Costa 13 visite e restituisce 164 con taglio.
- Intero figlio a parità di ingresso, spento `207:8` con 4 visite e taglio `e5g4`, acceso `208:8` con 14 e taglio `e5d3`.
- Nell’intera posizione si contano 1.153 prove, 1.060 tagli e 93 fallimenti (4.227 visite inclusive).

## Limiti e riproduzione

La prova riguarda 320 posizioni di sviluppo alla sola profondità quattro. Il campionamento per FEN non corregge per eventuali famiglie di aperture comuni. I tempi dipendono da macchina e carico. Il confronto riguarda l’ordinamento condiviso a parità di ricerca e non misura la forza di gioco. Nessuna stima Elo, selezione di posizioni o regolazione dopo la prova.

[Manifesto](manifest.json) (SHA-256 `f8732eeacae6b7a6a2e5b0bf447b239e3ac0b17e970a31932ec816c6925f0daa`), [hash dei dati](raccolta.json), [configurazioni e tempi per giro](posizioni.csv), [coppie per metodo](coppie.csv), [conteggi per padre e tipo](difese.csv), [risultati completi](risultati.json) e [comandi e formato della traccia](../../README.md#t03-04--riuso-delle-difese). Dalla radice del repository, con Node.js v24.14.0, il comando seguente verifica i sei file derivati byte per byte senza eseguire il motore.

`node ricerca/difese/riepilogo.mjs 20261223T233846980Z-T03-04-d4 --verifica`
