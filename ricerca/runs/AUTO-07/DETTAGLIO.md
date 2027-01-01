# AUTO-07 · Tabelle dei tre semi

[Rapporto](RAPPORTO.md) · [Piano](PIANO.md) · [Registri e pesi](VERIFICHE.md)

## Apprendimento sulle 858 coppie

Ogni riga valuta entrambe le perdite sulle stesse previsioni dello studio. La componente P è un quarto dell'errore quadratico sul divario. A parità di rete, la perdita V è la somma di P e del quadrato dell'errore medio dei due figli. La penalità è già moltiplicata per 0,03 e viene indicata a parte. I tempi riguardano il solo calcolo dei 120 aggiornamenti con sincronizzazione CUDA. Il tempo complessivo include anche l'avvio del processo, i controlli, i salvataggi e i commit.

| Seme | Rete | Perdita P | Perdita V | Termine comune | Penalità di deriva | Tempo CUDA in ms |
|---|---|---:|---:|---:|---:|---:|
| Tutti | C | 0,0139816 | 0,0537427 | 0,0397611 | 0,0000000 | — |
| [17011](seme1/P/training.json) | P | 0,0119721 | 0,0524045 | 0,0404324 | 0,0007523 | 528,9 |
| [17011](seme1/V/training.json) | V | 0,0129759 | 0,0405036 | 0,0275277 | 0,0048731 | 419,1 |
| [17012](seme2/P/training.json) | P | 0,0118389 | 0,0522636 | 0,0404247 | 0,0007556 | 458,4 |
| [17012](seme2/V/training.json) | V | 0,0128851 | 0,0401408 | 0,0272557 | 0,0048480 | 414,7 |
| [17013](seme3/P/training.json) | P | 0,0119367 | 0,0524330 | 0,0404963 | 0,0007422 | 457,5 |
| [17013](seme3/V/training.json) | V | 0,0129296 | 0,0403009 | 0,0273713 | 0,0049109 | 418,9 |

I parametri di partenza di P e V coincidono entro ciascun seme, in virgola mobile e dopo la quantizzazione. Le tre basi differiscono fra semi. Le verifiche comprendono il segno con entrambi i colori e lo scambio dei due figli su tutte le coppie, prima e dopo l'addestramento. L'errore massimo nell'identità fra perdite in float32 è 8,94 × 10⁻⁸. Le correzioni intere esportate corrispondono esattamente alle impronte registrate. [Definizione delle perdite](RETI.md)

## Preferenze diagnostiche

Le 816 coppie hanno peso uguale, comprese le 710 con scarto profondo inferiore a 40 cp. Sulle 106 rimanenti si confronta anche l'ordine. Per ciascuna riga A-B la transizione va da B ad A. Una correzione inverte un ordine errato, una regressione inverte un ordine corretto. Le altre colonne distinguono le parità. I file dei tre semi riportano anche le matrici complete per gruppo, famiglia e tratto.

| Seme | Confronto | Correzioni | Regressioni | Pari → giusto | Pari → errato | Giusto → pari | Errato → pari | Pari → pari |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| [17011](seme1/preferenze.json) | P-C | 5 | 6 | 9 | 14 | 0 | 1 | 0 |
| [17011](seme1/preferenze.json) | V-C | 11 | 7 | 7 | 14 | 0 | 0 | 2 |
| [17011](seme1/preferenze.json) | P-V | 12 | 15 | 1 | 1 | 1 | 0 | 0 |
| [17012](seme2/preferenze.json) | P-C | 6 | 5 | 10 | 13 | 1 | 2 | 0 |
| [17012](seme2/preferenze.json) | V-C | 12 | 7 | 9 | 14 | 1 | 1 | 0 |
| [17012](seme2/preferenze.json) | P-V | 10 | 14 | 1 | 0 | 0 | 2 | 1 |
| [17013](seme3/preferenze.json) | P-C | 7 | 7 | 8 | 15 | 0 | 4 | 0 |
| [17013](seme3/preferenze.json) | V-C | 11 | 8 | 7 | 14 | 0 | 0 | 2 |
| [17013](seme3/preferenze.json) | P-V | 12 | 13 | 0 | 2 | 1 | 3 | 0 |

Il dettaglio per ID con giudizi profondi, cp previsti, divari di probabilità, errori e ordini è disponibile per [17011](seme1/preferenze.json.gz), [17012](seme2/preferenze.json.gz) e [17013](seme3/preferenze.json.gz).

## Verifica dopo la ricerca

| Seme | Concordi | Due mosse | Tre mosse | Figli | Terminali | Rianalisi nuove | Rianalisi riusate |
|---|---:|---:|---:|---:|---:|---:|---:|
| [17011](seme1/mosse/giudizi.json.gz) | 916 | 582 | 262 | 1950 | 6 | 1944 | 0 |
| [17012](seme2/mosse/giudizi.json.gz) | 901 | 601 | 258 | 1976 | 6 | 344 | 1626 |
| [17013](seme3/mosse/giudizi.json.gz) | 910 | 588 | 262 | 1962 | 6 | 164 | 1792 |

Le tre modalità di valutazione usano PVS sulle stesse 1.760 storie. Nella verifica delle repliche le risposte di C alla radice vengono sempre riusate dopo controllo. Nelle divergenze si condivide una sola valutazione di ciascun figlio della stessa storia. I terminali immediati sono risolti dall'arbitro senza ricerca. Nessun giudizio profondo si è fermato prima della quota.

| Seme | Famiglia | Storie | Confronto | Cambi | Guadagni | Regressioni | Neutri | Incerti | Saldo | Con due prove |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| [17011](seme1/mosse.json) | Inglese | 800 | P-C | 289 | 12 | 19 | 232 | 26 | −7 | 3 |
| [17011](seme1/mosse.json) | Inglese | 800 | V-C | 310 | 14 | 11 | 248 | 37 | +3 | 2 |
| [17011](seme1/mosse.json) | Inglese | 800 | P-V | 293 | 7 | 19 | 236 | 31 | −12 | 3 |
| [17011](seme1/mosse.json) | Francese | 960 | P-C | 342 | 19 | 20 | 266 | 37 | −1 | 3 |
| [17011](seme1/mosse.json) | Francese | 960 | V-C | 375 | 16 | 29 | 282 | 48 | −13 | 1 |
| [17011](seme1/mosse.json) | Francese | 960 | P-V | 341 | 31 | 20 | 257 | 33 | +11 | 2 |
| [17012](seme2/mosse.json) | Inglese | 800 | P-C | 286 | 10 | 22 | 228 | 26 | −12 | 0 |
| [17012](seme2/mosse.json) | Inglese | 800 | V-C | 314 | 15 | 14 | 248 | 37 | +1 | 2 |
| [17012](seme2/mosse.json) | Inglese | 800 | P-V | 319 | 7 | 20 | 262 | 30 | −13 | 2 |
| [17012](seme2/mosse.json) | Francese | 960 | P-C | 330 | 17 | 17 | 263 | 33 | 0 | 2 |
| [17012](seme2/mosse.json) | Francese | 960 | V-C | 378 | 16 | 30 | 284 | 48 | −14 | 1 |
| [17012](seme2/mosse.json) | Francese | 960 | P-V | 349 | 30 | 18 | 263 | 38 | +12 | 1 |
| [17013](seme3/mosse.json) | Inglese | 800 | P-C | 281 | 10 | 20 | 224 | 27 | −10 | 2 |
| [17013](seme3/mosse.json) | Inglese | 800 | V-C | 322 | 14 | 13 | 253 | 42 | +1 | 2 |
| [17013](seme3/mosse.json) | Inglese | 800 | P-V | 318 | 10 | 21 | 253 | 34 | −11 | 3 |
| [17013](seme3/mosse.json) | Francese | 960 | P-C | 324 | 14 | 21 | 255 | 34 | −7 | 1 |
| [17013](seme3/mosse.json) | Francese | 960 | V-C | 370 | 17 | 30 | 276 | 47 | −13 | 1 |
| [17013](seme3/mosse.json) | Francese | 960 | P-V | 347 | 29 | 22 | 260 | 36 | +7 | 0 |

“Con due prove” è un sottoinsieme dei neutri in questi dati. Tutti gli altri neutri sono stime stabili con scarto assoluto inferiore a 40 cp. Gli incerti pesano zero. Per ogni riga la somma di guadagni, regressioni, neutri e incerti coincide con i cambi. Le righe di confronti diversi condividono le stesse storie. Non si sommano fra loro.

## Punti di P per famiglia e avversario

Ogni cella indica i punti di P su quattro partite contro l'avversario in testa alla colonna, due radici a colori invertiti. La fonte identifica il calendario finale da cui proviene il nome della famiglia. Le radici sono nuove. Nessuna classifica delle famiglie è stata usata per sceglierle.

| Fonte | Famiglia | 17011 C | 17011 V | 17012 C | 17012 V | 17013 C | 17013 V |
|---|---|---:|---:|---:|---:|---:|---:|
| AUTO-03 | amaropening | 1 | 2 | 0,5 | 2 | 1,5 | 1,5 |
| AUTO-03 | amazonattack | 3 | 2,5 | 1 | 1 | 2 | 1 |
| AUTO-03 | anderssensopening | 3 | 1 | 3 | 1,5 | 1,5 | 3 |
| AUTO-03 | blumenfeldcountergambit | 1,5 | 2,5 | 1,5 | 2 | 1,5 | 2 |
| AUTO-03 | carrdefense | 1,5 | 3 | 3 | 2,5 | 1 | 0,5 |
| AUTO-03 | clemenzopening | 2 | 2,5 | 1 | 1,5 | 3,5 | 2,5 |
| AUTO-03 | collesystem | 2 | 0,5 | 1 | 2 | 2,5 | 2 |
| AUTO-03 | goldsmithdefense | 1 | 1 | 2 | 2,5 | 2 | 3 |
| AUTO-04 | amsterdamattack | 2 | 3,5 | 2 | 1 | 2,5 | 1,5 |
| AUTO-04 | australiandefense | 0,5 | 1 | 3 | 0,5 | 1 | 1,5 |
| AUTO-04 | barnesdefense | 1,5 | 0 | 1,5 | 3 | 1,5 | 3 |
| AUTO-04 | basqueopening | 1,5 | 1 | 2,5 | 3,5 | 1 | 1,5 |
| AUTO-04 | bongcloudattack | 1 | 2,5 | 3 | 2 | 2,5 | 4 |
| AUTO-04 | canardopening | 0,5 | 1 | 1 | 1 | 1,5 | 1 |
| AUTO-04 | horwitzdefense | 2 | 3 | 1 | 2,5 | 0,5 | 1,5 |
| AUTO-04 | marienbadsystem | 3 | 1 | 2 | 1 | 1 | 1,5 |
| AUTO-05 | creepycrawlyformation | 1 | 1,5 | 2 | 0,5 | 0,5 | 3,5 |
| AUTO-05 | czechdefense | 0,5 | 2,5 | 2 | 3 | 2,5 | 3 |
| AUTO-05 | dorydefense | 0,5 | 1,5 | 1 | 3 | 2 | 1 |
| AUTO-05 | dresdenopening | 2 | 2 | 1,5 | 2 | 0 | 2 |
| AUTO-05 | durasgambit | 1,5 | 1,5 | 2 | 2 | 1 | 2 |
| AUTO-05 | eastindiandefense | 3 | 1,5 | 1 | 3 | 1 | 3 |
| AUTO-05 | friedfoxdefense | 2,5 | 2 | 3 | 2 | 1,5 | 1,5 |
| AUTO-05 | globalopening | 4 | 2 | 1,5 | 1 | 1 | 3 |

Le stesse 24 famiglie sono le unità dei 10.000 ricampionamenti con reinserimento. Gli archivi [17011](seme1/esito.json), [17012](seme2/esito.json) e [17013](seme3/esito.json) riportano anche vittorie, patte e sconfitte per famiglia.
