# P03-01 · Primo ciclo automatico di Andrea

**Ciclo tecnico completato. Segnale promettente.** Una generazione, pesi congelati prima della validazione. Nessuna promozione o stima Elo.

Su 1.000 ID unici completati, le prime 480 partite hanno fornito 5760 esempi e le 120 di validazione 1440. Le altre 400 costituiscono la sfida indipendente.

## Apprendimento

| Coefficiente | S | C |
|---|---:|---:|
| Avanzamento pedone | 7 | 5 |
| Centralità cavallo | 4 | 3 |
| Centralità alfiere | 2 | 3 |
| Torre in settima | 14 | 17 |
| Centralità re sopra 1.800 | -2 | -2 |
| Centralità re fino a 1.800 | 4 | 4 |
| Passati (%) | 100 | 200 |

Scala 362,923346, parametro di patta -0,408221. Perdita logaritmica media per partita, senza penalità.

| Dati | Partite utili | S | C | C − S |
|---|---:|---:|---:|---:|
| Addestramento | 480 | 0,878260946 | 0,874675771 | -0,003585175 |
| Validazione | 120 | 0,852711637 | 0,843139393 | -0,009572244 |

Obiettivo penalizzato finale 0,876175824. Partite senza esempi 0 in [addestramento](modello.json) e 0 in [validazione](validazione.json). Nei due file sono indicati ID e motivi delle esclusioni.

## Sfida indipendente

C ottiene **232,5 punti su 400 (58,125%)**. Intervallo descrittivo al 95% da **54,75% a 61,75%**.

Il segnale è **promettente**. La perdita di validazione diminuisce. Il limite inferiore supera il 50%.

| C | Vittorie | Patte | Sconfitte | Punti | Punteggio |
|---|---:|---:|---:|---:|---:|
| Totale | 204 | 57 | 139 | 232,5 | 58,125% |
| Bianco | 115 | 20 | 65 | 125 | 62,5% |
| Nero | 89 | 37 | 74 | 107,5 | 53,75% |

| Famiglia | V | P | S | Punti | Punteggio | C Bianco | C Nero |
|---|---:|---:|---:|---:|---:|---:|---:|
| benkogambit | 6 | 5 | 9 | 8,5 | 42,5% | 45% | 40% |
| bishopsopening | 9 | 6 | 5 | 12 | 60% | 75% | 45% |
| blackmardiemergambit | 10 | 3 | 7 | 11,5 | 57,5% | 60% | 55% |
| catalanopening | 10 | 1 | 9 | 10,5 | 52,5% | 80% | 25% |
| fourknightsgame | 8 | 4 | 8 | 10 | 50% | 40% | 60% |
| grunfelddefense | 13 | 0 | 7 | 13 | 65% | 90% | 40% |
| kingsgambit | 14 | 2 | 4 | 15 | 75% | 85% | 65% |
| kingspawngame | 10 | 4 | 6 | 12 | 60% | 65% | 55% |
| latviangambit | 9 | 4 | 7 | 11 | 55% | 55% | 55% |
| moderndefense | 11 | 1 | 8 | 11,5 | 57,5% | 40% | 75% |
| nimzowitschdefense | 9 | 1 | 10 | 9,5 | 47,5% | 50% | 45% |
| petrovsdefense | 9 | 4 | 7 | 11 | 55% | 50% | 60% |
| philidordefense | 11 | 2 | 7 | 12 | 60% | 75% | 45% |
| pircdefense | 10 | 3 | 7 | 11,5 | 57,5% | 55% | 60% |
| pterodactyldefense | 9 | 2 | 9 | 10 | 50% | 45% | 55% |
| queenspawngame | 10 | 3 | 7 | 11,5 | 57,5% | 55% | 60% |
| retiopening | 9 | 4 | 7 | 11 | 55% | 50% | 60% |
| scandinaviandefense | 11 | 5 | 4 | 13,5 | 67,5% | 80% | 55% |
| tarraschdefense | 12 | 1 | 7 | 12,5 | 62,5% | 80% | 45% |
| viennagame | 14 | 2 | 4 | 15 | 75% | 75% | 75% |

Ogni famiglia comprende dieci coppie a colori invertiti. L’intervallo usa 10.000 campioni di 20 famiglie intere con reinserimento, ordine ASCII, Mulberry32 con seme 53101 e ranghi 250 e 9.750 da uno.

I [risultati per coppia](sfida.json) includono le 200 aperture a colori scambiati. Intervallo descrittivo basato sulle famiglie di questo campione.

## Controlli e costo

Un thread per motore, TT da 120 MiB. Per ogni risposta sono stati verificati storia, comando effettivo «go nodes 262144», legalità, nodi e livelli. I percentili P10 / P50 / P90 usano il rango superiore, con zero in assenza di livelli completi.

| Fase e versione | Risposte | Nodi totali | Nodi per mossa | Profondità in semimosse | Secondi cumulati delle risposte |
|---|---:|---:|---:|---:|---:|
| Addestramento S | 55160 | 14455140332 | 262144 / 262144 / 262144 | 5 / 6 / 8 | 10923,70 |
| Validazione S | 13487 | 3535277184 | 262144 / 262144 / 262144 | 5 / 6 / 8 | 2599,87 |
| Sfida C | 23935 | 6271034315 | 262144 / 262144 / 262144 | 5 / 6 / 8 | 4784,24 |
| Sfida S | 23905 | 6263662994 | 262144 / 262144 / 262144 | 5 / 6 / 8 | 4671,39 |

Arresti prima del budget 49. Sostituzioni di radici 0. Interruzioni della sessione 0. [Controlli e cronologia](controlli.json).

| Fase | Durata raccolta (s) | Otto simultanee (s) | CPU sistema | Salvataggi MiB | Esempio di sovrapposizione UTC |
|---|---:|---:|---:|---:|---|
| Addestramento | 1404,53 | 1374,28 | 53,72% | 7,16 | 2026-12-29T23:36:39.354Z – 2026-12-29T23:36:54.882Z |
| Validazione | 347,23 | 318,47 | 51,07% | 1,76 | 2026-12-30T00:02:48.943Z – 2026-12-30T00:03:05.174Z |
| Sfida | 1215,95 | 1176,04 | 53,00% | 6,30 | 2026-12-30T00:09:16.951Z – 2026-12-30T00:09:28.343Z |

Carico complessivo del sistema durante la raccolta. I tempi delle risposte si sovrappongono e comprendono le pipe. Registri UCI compressi 13,08 MiB. Esecuzione e risorse in [sessione](sessione.json).

Le 35 famiglie sono disgiunte. Escluse 7983 classi di libro. Rigiocati i PGN, verificate le collisioni con le continuazioni precedenti e confrontati i punteggi degli esempi con il valutatore Release.

[Piano](PIANO.md) · [Ambiente](piano.json) · [Aperture](APERTURE.md) · [Metodo](APPRENDIMENTO.md) · [Comandi e ricalcolo](comandi.md)
