# AUTO-09 · Famiglie, colori e prime differenze

[Rapporto](RAPPORTO.md) · [Tabella di M e costi per fascia](CONTROLLO.md) · [Conteggi per famiglia](famiglie.json) · [Tutte le coppie contro C](sequenze.json)

## Risultati per colore

Il punteggio è del primo giocatore indicato, con il colore della seconda colonna. Le due righe di ciascun confronto usano le stesse 144 aperture.

| Confronto | Colore | Vinte | Patte | Perse | Punti su 144 | Punteggio |
|---|---|---:|---:|---:|---:|---:|
| R34–A | bianco | 50 | 31 | 63 | 65,5 | 45,49% |
| R34–A | nero | 52 | 31 | 61 | 67,5 | 46,88% |
| R34–C | bianco | 62 | 28 | 54 | 76 | 52,78% |
| R34–C | nero | 65 | 24 | 55 | 77 | 53,47% |
| R34–M | bianco | 53 | 32 | 59 | 69 | 47,92% |
| R34–M | nero | 51 | 27 | 66 | 64,5 | 44,79% |
| A–C | bianco | 66 | 26 | 52 | 79 | 54,86% |
| A–C | nero | 64 | 32 | 48 | 80 | 55,56% |
| A–M | bianco | 58 | 27 | 59 | 71,5 | 49,65% |
| A–M | nero | 56 | 27 | 61 | 69,5 | 48,26% |
| M–C | bianco | 62 | 29 | 53 | 76,5 | 53,13% |
| M–C | nero | 58 | 33 | 53 | 74,5 | 51,74% |

R34 è sotto metà dei punti con entrambi i colori contro A e M. Contro C è sopra metà in entrambi i colori. A ottiene contro C tre punti in più di R34 con il Bianco e tre in più con il Nero.

## Risultati per famiglia

Ogni cella indica **Bianco / Nero**, punti del primo giocatore su sei radici per colore. Il valore di parità è 3 per colore, 6 nella famiglia intera. Le chiavi delle famiglie coincidono con quelle del [calendario](calendario.json). La colonna Δ contro C sottrae i punti di A da quelli di R34 contro C sommando i due colori.

![Punti per ciascuna famiglia e colore, da zero a sei](famiglie.svg)

| Famiglia | R34–A | R34–C | R34–M | A–C | A–M | M–C | Δ contro C |
|---|---:|---:|---:|---:|---:|---:|---:|
| amaropening | 2,5 / 1,5 | 3,5 / 4 | 3,5 / 2 | 4,5 / 4 | 3,5 / 2,5 | 2,5 / 4 | −1 |
| amazonattack | 0,5 / 6 | 0 / 5 | 0,5 / 6 | 0 / 6 | 0 / 5 | 0 / 5 | −1 |
| amsterdamattack | 1,5 / 3 | 1,5 / 3 | 2,5 / 2,5 | 2,5 / 3 | 2,5 / 3 | 2 / 3 | −1 |
| anderssensopening | 3 / 3 | 2,5 / 4 | 2,5 / 3 | 2,5 / 4 | 3 / 3 | 3,5 / 4 | 0 |
| australiandefense | 4 / 1 | 3 / 3 | 2,5 / 3 | 4 / 3 | 3 / 3 | 4 / 3,5 | −1 |
| barnesdefense | 5 / 2 | 5,5 / 2 | 4,5 / 1 | 5 / 1,5 | 4 / 0,5 | 4,5 / 2,5 | +1 |
| basqueopening | 2 / 3,5 | 2 / 3 | 2,5 / 3 | 2 / 3,5 | 2,5 / 3,5 | 2 / 3 | −0,5 |
| blumenfeldcountergambit | 2,5 / 2 | 4,5 / 4 | 3,5 / 2 | 4,5 / 3,5 | 3,5 / 2,5 | 4,5 / 2,5 | +0,5 |
| bongcloudattack | 3,5 / 3,5 | 4,5 / 5 | 3,5 / 2 | 3 / 4,5 | 2,5 / 1,5 | 4,5 / 4 | +2 |
| canardopening | 3 / 2,5 | 1,5 / 2,5 | 2 / 2,5 | 3,5 / 1,5 | 4 / 2 | 2 / 1,5 | −1 |
| carrdefense | 4,5 / 1 | 3,5 / 2 | 4,5 / 1 | 4 / 2,5 | 4 / 1,5 | 4 / 2,5 | −1 |
| clemenzopening | 4 / 2,5 | 5 / 2,5 | 5 / 2 | 3,5 / 2,5 | 4,5 / 2 | 2 / 1 | +1,5 |
| collesystem | 4 / 1,5 | 5 / 2 | 4 / 1,5 | 5 / 2 | 4,5 / 1,5 | 5 / 2 | 0 |
| creepycrawlyformation | 3 / 3,5 | 4,5 / 4 | 3,5 / 3,5 | 4,5 / 4 | 3 / 3 | 4,5 / 3,5 | 0 |
| czechdefense | 4 / 2 | 5,5 / 1,5 | 3,5 / 0 | 4 / 2,5 | 3,5 / 0,5 | 5 / 3 | +0,5 |
| dorydefense | 3,5 / 0,5 | 4,5 / 2,5 | 4,5 / 0,5 | 4,5 / 3,5 | 5 / 0,5 | 2,5 / 3,5 | −1 |
| dresdenopening | 0 / 5,5 | 1 / 5 | 0,5 / 5 | 1 / 5,5 | 1 / 5,5 | 2 / 4 | −0,5 |
| durasgambit | 2 / 3 | 3 / 4 | 1 / 3,5 | 3,5 / 4 | 1 / 4 | 2,5 / 4 | −0,5 |
| eastindiandefense | 2 / 4 | 1,5 / 3,5 | 2 / 4 | 1,5 / 3,5 | 2 / 4 | 2 / 3 | 0 |
| friedfoxdefense | 2,5 / 3 | 3,5 / 1,5 | 4,5 / 3 | 4 / 2 | 4,5 / 4 | 4 / 1,5 | −1 |
| globalopening | 0,5 / 4,5 | 2 / 4,5 | 0 / 3,5 | 2 / 5,5 | 1 / 4,5 | 2,5 / 5,5 | −1 |
| goldsmithdefense | 3 / 2 | 3 / 3 | 4 / 5 | 3,5 / 3 | 4 / 5 | 3 / 2 | −0,5 |
| horwitzdefense | 3 / 3,5 | 2,5 / 2,5 | 2,5 / 3 | 3,5 / 2 | 2,5 / 3 | 4 / 3 | −0,5 |
| marienbadsystem | 2 / 3 | 3 / 3 | 2 / 2 | 3 / 3 | 2,5 / 4 | 4 / 3 | 0 |

Un esempio della differenza fra i colori è `amazonattack`. R34 contro A segna mezzo punto col Bianco e sei col Nero, quindi 6,5 su 12 insieme. In `dresdenopening` segna zero e 5,5. Il ricampionamento mantiene insieme tutti i risultati di ogni famiglia. Nessuna famiglia viene esclusa in base al punteggio.

## Confronto a parità di radice e colore contro C

Per ciascuna delle 288 coppie si confrontano le mosse di R34–C e A–C fino alla prima differenza. Le altre colonne riguardano il risultato dell'intera partita. I due scarti per colore e quello totale sono espressi in punti a favore di R34.

| Famiglia | Identiche | Esito uguale | Meglio R34 | Meglio A | Δ Bianco | Δ Nero | Δ Totale |
|---|---:|---:|---:|---:|---:|---:|---:|
| amaropening | 8 | 9 | 1 | 2 | −1 | 0 | −1 |
| amazonattack | 9 | 11 | 0 | 1 | 0 | −1 | −1 |
| amsterdamattack | 1 | 5 | 3 | 4 | −1 | 0 | −1 |
| anderssensopening | 10 | 12 | 0 | 0 | 0 | 0 | 0 |
| australiandefense | 8 | 11 | 0 | 1 | −1 | 0 | −1 |
| barnesdefense | 7 | 10 | 2 | 0 | +0,5 | +0,5 | +1 |
| basqueopening | 6 | 11 | 0 | 1 | 0 | −0,5 | −0,5 |
| blumenfeldcountergambit | 3 | 11 | 1 | 0 | 0 | +0,5 | +0,5 |
| bongcloudattack | 3 | 8 | 4 | 0 | +1,5 | +0,5 | +2 |
| canardopening | 5 | 9 | 1 | 2 | −2 | +1 | −1 |
| carrdefense | 4 | 9 | 1 | 2 | −0,5 | −0,5 | −1 |
| clemenzopening | 3 | 7 | 3 | 2 | +1,5 | 0 | +1,5 |
| collesystem | 6 | 12 | 0 | 0 | 0 | 0 | 0 |
| creepycrawlyformation | 8 | 12 | 0 | 0 | 0 | 0 | 0 |
| czechdefense | 5 | 7 | 3 | 2 | +1,5 | −1 | +0,5 |
| dorydefense | 8 | 11 | 0 | 1 | 0 | −1 | −1 |
| dresdenopening | 4 | 11 | 0 | 1 | 0 | −0,5 | −0,5 |
| durasgambit | 6 | 9 | 1 | 2 | −0,5 | 0 | −0,5 |
| eastindiandefense | 4 | 12 | 0 | 0 | 0 | 0 | 0 |
| friedfoxdefense | 6 | 10 | 0 | 2 | −0,5 | −0,5 | −1 |
| globalopening | 7 | 11 | 0 | 1 | 0 | −1 | −1 |
| goldsmithdefense | 5 | 11 | 0 | 1 | −0,5 | 0 | −0,5 |
| horwitzdefense | 6 | 8 | 2 | 2 | −1 | +0,5 | −0,5 |
| marienbadsystem | 6 | 8 | 2 | 2 | 0 | 0 | 0 |

| Colore di R34 e A | Coppie | Identiche | Stesso esito | Meglio R34 | Meglio A | Differenza di punti |
|---|---:|---:|---:|---:|---:|---:|
| Bianco | 144 | 66 | 118 | 12 | 14 | −3 |
| Nero | 144 | 72 | 117 | 12 | 15 | −3 |
| Totale | 288 | 138 | 235 | 24 | 29 | −6 |

### Prima mossa diversa

| Situazione al punto di separazione | Bianco | Nero | Totale |
|---|---:|---:|---:|
| Modalità diversa e credito uguale | 7 | 5 | 12 |
| Modalità e credito diversi | 30 | 32 | 62 |
| Stessa modalità e credito diverso | 41 | 35 | 76 |
| Stessa modalità e stesso credito | 0 | 0 | 0 |
| Nessuna separazione | 66 | 72 | 138 |

Le 150 coppie che si separano comprendono 97 esiti ancora coincidenti. Nei prefissi identici delle 288 coppie ci sono 21.733 semimosse fuori libro. Di queste, 15.136 hanno la stessa modalità e lo stesso credito, 2.126 hanno modalità diverse e 4.471 hanno la stessa modalità con credito diverso. In tutte le 21.733 la mossa resta la stessa.

Il [registro delle sequenze](sequenze.json) conserva per ogni coppia gli ID dei due PGN, i risultati, la lunghezza del prefisso e, quando le mosse divergono, il numero di semimossa, le due mosse, le modalità e i crediti prima della scelta. Il confronto non assegna il risultato a una singola mossa.

### Un esempio sulla prima radice

Nella difesa ceca (`czechdefense`, apertura 1) R34 e A giocano col Bianco contro C. Sono le partite [25](uci/0001.jsonl.gz) e [73](uci/0065.jsonl.gz). Le prime otto semimosse sono di libro, le successive 88 coincidono. La tabella segue i turni del Bianco fino alla prima differenza. Le mosse sono in notazione UCI e il credito è quello prima dell'accredito del turno.

| Semimossa | Contatore | Modalità R34 | Credito R34 | Nodi R34 | Mossa R34 | Credito A | Nodi A | Mossa A |
|---:|---:|---|---:|---:|---|---:|---:|---|
| 89 | 5 | C | 163.486 | 262.144 | e3d4 | 163.486 | 107.262 | e3d4 |
| 91 | 7 | C | 163.486 | 262.144 | c4c5 | 318.368 | 524.288 | c4c5 |
| 93 | 1 | A | 163.486 | 116.277 | b3a5 | 56.224 | 116.277 | b3a5 |
| 95 | 1 | A | 309.353 | 524.288 | a5c4 | 202.091 | 143.737 | a5c4 |
| 97 | 3 | A | 47.209 | 66.816 | **c4d6** | 320.498 | 524.288 | **c4b6** |

Alle semimosse 89 e 91 R34 usa la quota fissa. A prima risparmia e poi reinveste. I due continuano a scegliere le stesse mosse anche dopo il ritorno di R34 all'allocatore. Alla semimossa 97 solo A dispone di credito sufficiente per estendere. Le mosse si separano, ma entrambe le partite finiscono 1–0.
