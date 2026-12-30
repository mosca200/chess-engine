# P03-01-SEL · Verifica indipendente dei pesi di Andrea

**Selezione positiva.** C totalizza 133,0 punti su 232 (57,328%) nelle coppie che determinano la decisione.

Una sola selezione a partire da zero. S e C usano le Release congelate, C con [questi pesi](../P03-01/C.pesi). Il confronto riguarda l’insieme dei coefficienti. Nessun nuovo addestramento, nessuna promozione o stima Elo.

## Costo isolato

Su 100 posizioni, 200 ricerche per versione dopo quattro ricerche di riscaldamento escluse. Costo relativo di C **+2,151%**. Superato il controllo sul costo.

| Versione | Secondi totali | Nodi totali | Nodi P10 / P50 / P90 | Semimosse P10 / P50 / P90 | Arresti anticipati |
|---|---:|---:|---:|---:|---:|
| S | 35,963 | 52428800 | 262144 / 262144 / 262144 | 5 / 6 / 7 | 0 |
| C | 36,736 | 52428800 | 262144 / 262144 / 262144 | 5 / 6 / 8 | 0 |

La decisione usa le somme in nanosecondi prima di arrotondare. [Metodo](COSTO.md) · [Campione](campione.json)

Durata della fase di costo inclusi avvio e riscaldamento 75,26 s. [Riepilogo](costo.json) · [Risposte UCI](costo.json.gz)

## Decisione sul prefisso di calendario

**Selezione positiva**. Primo attraversamento alla coppia 116. Il rapporto logaritmico di verosimiglianza (LLR) dal lato di C è 2,959481128. Il prefisso comprende gli ID da 1 a 232.

SPRT pentanomiale con ipotesi logistiche 0 e +30 Elo e rischi nominali del 5% per lato. Soglie ±ln(19), circa ±2,944438979. I confronti precedono gli arrotondamenti. Le aperture della stessa famiglia possono dare esiti correlati. I rischi nominali del modello non garantiscono gli stessi tassi di errore su queste famiglie.

| Coppie incluse | LLR |
|---:|---:|
| 1 | -0,090171121 |
| 3 | -0,2698312 |
| 20 | 0,748522649 |
| 40 | 0,890319848 |
| 60 | 0,9459426 |
| 80 | 1,50332425 |
| 100 | 2,24593627 |
| 115 | 2,765779234 |
| 116 | 2,959481128 |

### Coppie valide per la decisione (116)

Pentanomiale di C per 0 / ½ / 1 / 1½ / 2 punti a coppia, nell’ordine **11 / 10 / 50 / 24 / 21**.

| C | Vittorie | Patte | Sconfitte | Punti | Punteggio |
|---|---:|---:|---:|---:|---:|
| Totale | 112 | 42 | 78 | 133 | 57,328% |
| Bianco | 69 | 21 | 26 | 79,5 | 68,534% |
| Nero | 43 | 21 | 52 | 53,5 | 46,121% |

| Famiglia | V | P | S | Punti | Punteggio | Punti C Bianco | Punti C Nero |
|---|---:|---:|---:|---:|---:|---:|---:|
| birdopening | 5 | 3 | 2 | 6,5 | 65% | 4,5/5 | 2/5 |
| bogoindiandefense | 7 | 2 | 3 | 8 | 66,667% | 5/6 | 3/6 |
| budapestgambit | 5 | 1 | 6 | 5,5 | 45,833% | 4,5/6 | 1/6 |
| centergame | 8 | 1 | 3 | 8,5 | 70,833% | 4/6 | 4,5/6 |
| danishgambit | 6 | 1 | 5 | 6,5 | 54,167% | 3,5/6 | 3/6 |
| englundgambit | 7 | 2 | 3 | 8 | 66,667% | 5/6 | 3/6 |
| grobopening | 9 | 2 | 1 | 10 | 83,333% | 6/6 | 4/6 |
| hungarianopening | 6 | 0 | 4 | 6 | 60% | 3/5 | 3/5 |
| indiandefense | 5 | 1 | 6 | 5,5 | 45,833% | 3/6 | 2,5/6 |
| kingsindianattack | 2 | 3 | 7 | 3,5 | 29,167% | 2/6 | 1,5/6 |
| londonsystem | 6 | 3 | 3 | 7,5 | 62,5% | 4/6 | 3,5/6 |
| nimzolarsenattack | 6 | 1 | 3 | 6,5 | 65% | 4,5/5 | 2/5 |
| oldindiandefense | 4 | 6 | 2 | 7 | 58,333% | 5/6 | 2/6 |
| polishopening | 5 | 2 | 3 | 6 | 60% | 4/5 | 2/5 |
| ponzianiopening | 5 | 2 | 5 | 6 | 50% | 4/6 | 2/6 |
| ratdefense | 3 | 0 | 9 | 3 | 25% | 3/6 | 0/6 |
| richterveresovattack | 5 | 5 | 2 | 7,5 | 62,5% | 3,5/6 | 4/6 |
| trompowskyattack | 5 | 1 | 6 | 5,5 | 45,833% | 3/6 | 2,5/6 |
| vangeetopening | 6 | 4 | 2 | 8 | 66,667% | 3/6 | 5/6 |
| zukertortopening | 7 | 2 | 3 | 8 | 66,667% | 5/6 | 3/6 |

### Coppie ulteriori (9)

Sono gli ID da 233 a 250. Erano già assegnati alla decisione e restano esclusi dal LLR.

Pentanomiale di C per 0 / ½ / 1 / 1½ / 2 punti a coppia, nell’ordine **2 / 0 / 3 / 1 / 3**.

| C | Vittorie | Patte | Sconfitte | Punti | Punteggio |
|---|---:|---:|---:|---:|---:|
| Totale | 10 | 1 | 7 | 10,5 | 58,333% |
| Bianco | 5 | 1 | 3 | 5,5 | 61,111% |
| Nero | 5 | 0 | 4 | 5 | 55,556% |

| Famiglia | V | P | S | Punti | Punteggio | Punti C Bianco | Punti C Nero |
|---|---:|---:|---:|---:|---:|---:|---:|
| birdopening | 2 | 0 | 2 | 2 | 50% | 1/2 | 1/2 |
| englundgambit | 1 | 1 | 0 | 1,5 | 75% | 0,5/1 | 1/1 |
| hungarianopening | 1 | 0 | 1 | 1 | 50% | 1/1 | 0/1 |
| londonsystem | 2 | 0 | 0 | 2 | 100% | 1/1 | 1/1 |
| nimzolarsenattack | 0 | 0 | 2 | 0 | 0% | 0/1 | 0/1 |
| polishopening | 2 | 0 | 2 | 2 | 50% | 1/2 | 1/2 |
| zukertortopening | 2 | 0 | 0 | 2 | 100% | 1/1 | 1/1 |

Al ricevimento dell’ID 224 il prefisso ha raggiunto 116 coppie. A quel punto erano già assegnate 125 coppie. Nessuna nuova assegnazione dopo la chiusura. [Andamento completo e risultati](sprt.json) · [Cronologia](sessione.json)

## Esecuzione e controlli

Completati 250 ID unici in 818,78 s dal primo avvio di partita all’ultimo esito, di cui 761,70 s con otto partite in gioco. Per esempio, da 2026-12-30T10:13:45.757Z a 2026-12-30T10:13:58.337Z erano attivi gli ID 1, 3, 5, 7, 9, 11, 13, 15. Interruzioni della sessione 0.

Tutte le 30456 richieste fuori libro hanno usato «go nodes 262144» con PVS, TT da 120 MiB e un thread. Le statistiche comprendono anche le coppie già assegnate oltre il prefisso. I percentili usano il rango superiore. Una risposta senza livello completo conta come profondità zero.

| Versione | Risposte | Visite totali | Nodi P10 / P50 / P90 | Semimosse P10 / P50 / P90 | Arresti sotto budget |
|---|---:|---:|---:|---:|---:|
| S | 15218 | 3988223659 | 262144 / 262144 / 262144 | 5 / 6 / 8 | 5 |
| C | 15238 | 3993675499 | 262144 / 262144 / 262144 | 5 / 6 / 8 | 4 |

Arresti anticipati al massimo interno di 128 livelli 9. Nessun avviso di sicurezza. Partite oltre 200 semimosse 25. Controllati anche i risultati oltre soglia. Il ricalcolo dai PGN coincide con il primo attraversamento o con l’esaurimento del calendario.

[Partite PGN](partite.pgn) · [Log per ID](uci) · [Controlli e arresti](controlli.json)

Le 320 aperture pianificate appartengono a 20 famiglie separate dalle 35 del pilota. Le estensioni legali non garantiscono posizioni equilibrate. Il risultato riguarda queste linee e questo limite di nodi.

[Piano](PIANO.md) · [Aperture e separazione](APERTURE.md) · [Manifesto](piano.json) · [Comandi e verifica offline](comandi.md)
