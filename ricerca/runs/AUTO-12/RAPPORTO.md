# AUTO-12 · Verifica indipendente dei finalisti

**Si mantengono A e C. R non supera i criteri di conferma.**

Nella prova primaria E22 ottiene **144,5 punti su 288** contro A (50,17%, intervallo al 95% [47,74 … 52,78]%). Il confronto è incerto.

| Ramo | Finalista | Vincitori G1 → G2 → G3 | Discendenza effettiva |
| --- | --- | --- | --- |
| E | E22 | G13 → E22 → E22 | A → G13 → E22 |
| R | R32 | G13 → R22 → R32 | A → R32 |

## Risultati fuori campione

Le 1.440 partite usano 144 nuove radici di 24 famiglie note estranee allo studio, con i colori invertiti. Le nove famiglie inedite restano disponibili. Le 96 radici comuni sono fissate prima del torneo. Le altre 48 completano solo la primaria.

| Serie | Partite | Vinte | Patte | Perse | Punti | % | Intervallo 95% in % | Lettura |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **E–A primaria** | 288 | 118 | 53 | 117 | 144,5 | 50,17 | [47,74 … 52,78] | incerto |
| E–A comuni | 192 | 79 | 32 | 81 | 95 | 49,48 | [46,88 … 52,34] | incerto |
| E–C | 192 | 97 | 29 | 66 | 111,5 | 58,07 | [54,17 … 61,72] | favorevole |
| E–R diretto | 192 | 88 | 33 | 71 | 104,5 | 54,43 | [51,04 … 58,07] | favorevole |
| R–A | 192 | 73 | 33 | 86 | 89,5 | 46,61 | [43,23 … 49,48] | sconfitta |
| R–C | 192 | 87 | 33 | 72 | 103,5 | 53,91 | [50,52 … 57,55] | favorevole |
| E–B1 | 192 | 91 | 25 | 76 | 103,5 | 53,91 | [48,44 … 59,64] | incerto |
| E–B2 | 192 | 83 | 35 | 74 | 100,5 | 52,34 | [48,70 … 55,99] | incerto |
| E–B media | 384 | 174 | 60 | 150 | 204 | 53,13 | [49,48 … 57,03] | incerto |

Il punteggio è del primo giocatore. E–A comuni è un sottoinsieme della primaria. E–B somma i conteggi delle due repliche e ne media le percentuali con pesi uguali. Il [dettaglio per famiglia e colore](DETTAGLIO.md) conserva i denominatori.

Gli intervalli descrittivi al 95% derivano da 10.000 ricampionamenti delle 24 famiglie con reinserimento, seme 22081. Ogni estrazione mantiene insieme radici, colori e repliche. Medie e differenze sono ricalcolate a ogni estrazione. Un intervallo che include la parità lascia il confronto incerto e non dimostra equivalenza.

## E e R contro gli stessi avversari

Contro A il vantaggio osservato in G3 per R si inverte a favore di E. L’intervallo dello scarto contro A include lo zero. La differenza fra i finalisti contro A resta incerta. Contro C è avanti E e nella media è avanti E. Nello scontro diretto è avanti E (54,43% per E, esito favorevole). Lo scarto contro A concorda con il diretto. La media concorda con il diretto. Il confronto dei segni riguarda i punteggi osservati.

Il collaudo sui registri di G3 ha ricostruito 64 coppie con 34 sequenze identiche e 50 esiti uguali. E ha fatto meglio in 5 casi e peggio in 9. Le partite di selezione restano separate dalla verifica.

| Avversario | G3 punti E / R | G3 Δ | Nuovi punti E / R | Nuovo Δ | Intervallo 95% del nuovo Δ | Lettura |
| --- | --- | --- | --- | --- | --- | --- |
| A | 17 / 20 | -9,38 | 95 / 89,5 | +2,86 | [-0,26 … 6,77] | incerto |
| C | 20 / 20 | 0,00 | 111,5 / 103,5 | +4,17 | [0,26 … 7,81] | favorevole a E |
| Media | 37 / 40 | -4,69 | 206,5 / 193 | +3,52 | [0,91 … 6,38] | favorevole a E |

Δ misura E meno R in punti percentuali, con parità a zero. Per avversario i punti sono su 32 partite in G3 e su 192 nella verifica. La riga Media somma i punti e dà pari peso ai due scarti. Le 384 coppie nuove includono tutte le sequenze identiche a parità di radice e colore.

### Quando divergono le due partite

| Contro | Coppie | Sequenze identiche | Esiti uguali | E meglio | E peggio | Δ azione | Δ saldo prima | Δ saldo dopo | Δ mossa |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 192 | 86 | 160 | 19 | 13 | 187 | 164 | 187 | 106 |
| C | 192 | 85 | 153 | 24 | 15 | 183 | 157 | 183 | 107 |
| totale | 384 | 171 | 313 | 43 | 28 | 370 | 321 | 370 | 213 |

Le ultime quattro colonne contano le coppie con una prima differenza nel campo indicato. Si confrontano le decisioni dei finalisti finché la storia è comune, incluso il turno della prima mossa diversa.

| Credito prima del turno | Turni confrontati | Azioni diverse | Mosse diverse |
| --- | --- | --- | --- |
| Uguale | 4.763 | 370 | 46 |
| Diverso | 8.082 | 1.533 | 167 |

## I controlli di E

A ogni turno B1 e B2 sorteggiano con reinserimento un ingresso di studio. Il credito reale del controllo determina la fascia. Solo la scelta dell’azione ignora i segnali della posizione corrente. La ricerca PVS sceglie la mossa sulla scacchiera effettiva.

| Quote prima del turno | Ingressi di studio | Arresti | Ordinarie | Estensioni |
| --- | --- | --- | --- | --- |
| 0 | 5.330 | 5.298 | 32 | 0 |
| 1 | 5.330 | 3.480 | 202 | 1.648 |
| 2 | 5.330 | 2.057 | 375 | 2.898 |
| 3+ | 5.330 | 1.223 | 426 | 3.681 |

Ogni turno proprio fuori libro aggiunge una quota di 262.144 nodi e sottrae i nodi spesi. Per estendere fino a due quote ne occorre almeno una di credito pregresso. C ha un limite fisso.

### Denominatori, spesa e saldi

Ogni coppia di numeri riporta E a sinistra e la replica indicata a destra. La spesa media include i turni senza punto utile. Il saldo medio finale usa il numero di partite concluse, ripartite per fascia prima dell’ultimo turno proprio. Tutti i saldi sono in nodi.

| Replica | Quote | Turni | Utili | Senza punto | Nodi per turno | Partite | Saldo medio finale |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Tutte | 10.383 / 10.377 | 9.286 / 9.255 | 1.097 / 1.122 | 255.353,08 / 254.025,84 | 192 / 192 | 367.240,40 / 438.760,95 |
| B1 | 0 | 3.393 / 2.916 | 2.977 / 2.550 | 416 / 366 | 146.895,59 / 147.560,03 | 73 / 45 | 244.984,08 / 254.999,27 |
| B1 | 1 | 4.560 / 4.527 | 4.083 / 4.067 | 477 / 460 | 283.048,08 / 258.845,93 | 82 / 89 | 362.614,01 / 389.375,11 |
| B1 | 2 | 2.021 / 2.381 | 1.854 / 2.147 | 167 / 234 | 350.221,96 / 342.938,26 | 27 / 46 | 556.449,48 / 603.565,04 |
| B1 | 3+ | 409 / 553 | 372 / 491 | 37 / 62 | 377.546,31 / 393.145,81 | 10 / 12 | 786.783,30 / 862.396,58 |
| B2 | Tutte | 10.539 / 10.541 | 9.471 / 9.428 | 1.068 / 1.113 | 255.129,57 / 254.366,25 | 192 / 192 | 385.026,61 / 427.006,69 |
| B2 | 0 | 3.538 / 3.047 | 3.106 / 2.654 | 432 / 393 | 146.388,62 / 148.597,03 | 70 / 45 | 265.999,14 / 265.562,51 |
| B2 | 1 | 4.575 / 4.589 | 4.124 / 4.131 | 451 / 458 | 287.235,50 / 262.641,39 | 79 / 88 | 380.568,01 / 402.359,28 |
| B2 | 2 | 2.006 / 2.310 | 1.853 / 2.118 | 153 / 192 | 347.761,77 / 343.141,20 | 37 / 47 | 544.523,35 / 551.634,74 |
| B2 | 3+ | 420 / 595 | 388 / 525 | 32 / 70 | 378.988,23 / 387.532,68 | 6 / 12 | 848.822,17 / 725.043,42 |

### Frequenze e scarti

Le frequenze sono percentuali sui soli punti utili. Gli scarti misurano la replica meno E, in percentuale rispetto a E per i nodi e in punti percentuali per le frequenze. Il trattino indica un denominatore assente.

| Replica | Quote | Arresti % | Ordinarie % | Estensioni % | Δ nodi % | Δ arresti | Δ ordinarie | Δ estensioni |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | Tutte | 67,32 / 66,23 | 3,74 / 3,90 | 28,95 / 29,86 | -0,52 | -1,08 | +0,16 | +0,92 |
| B1 | 0 | 99,29 / 99,49 | 0,71 / 0,51 | 0,00 / 0,00 | +0,45 | +0,20 | -0,20 | 0,00 |
| B1 | 1 | 59,93 / 64,99 | 3,70 / 3,79 | 36,37 / 31,23 | -8,55 | +5,06 | +0,09 | -5,14 |
| B1 | 2 | 39,75 / 38,80 | 7,28 / 7,27 | 52,97 / 53,94 | -2,08 | -0,95 | -0,02 | +0,97 |
| B1 | 3+ | 29,84 / 23,83 | 10,75 / 7,74 | 59,41 / 68,43 | +4,13 | -6,01 | -3,01 | +9,02 |
| B2 | Tutte | 67,18 / 65,95 | 3,66 / 4,12 | 29,15 / 29,93 | -0,30 | -1,23 | +0,45 | +0,78 |
| B2 | 0 | 99,32 / 99,51 | 0,68 / 0,49 | 0,00 / 0,00 | +1,51 | +0,19 | -0,19 | 0,00 |
| B2 | 1 | 58,34 / 63,35 | 4,05 / 4,41 | 37,61 / 32,24 | -8,56 | +5,01 | +0,36 | -5,37 |
| B2 | 2 | 40,42 / 39,42 | 6,80 / 6,80 | 52,78 / 53,78 | -1,33 | -1,00 | -0,00 | +1,00 |
| B2 | 3+ | 31,70 / 23,81 | 8,51 / 9,33 | 59,79 / 66,86 | +2,25 | -7,89 | +0,83 | +7,06 |

Per B1 lo scarto di spesa passa da -0,52% nel totale a +4,13% con almeno tre quote. Per B2 lo scarto di spesa passa da -0,30% nel totale a +2,25% con almeno tre quote.

Per ciascuna replica si controllano gli scarti aggregati in valore assoluto. Il limite è 5% per i nodi e 5 punti percentuali per ciascuna azione, estremi inclusi. Le fasce descrivono le differenze interne alla replica.

Entrambe le repliche rispettano le tolleranze aggregate. Il confronto con i controlli riguarda soltanto E.

## Decisione

Si mantengono A e C. R non supera i criteri di conferma. I criteri usano i valori prima dell’arrotondamento. Contro A conta la primaria per E e il campione comune per R. Il trattino indica un criterio non previsto.

| Requisito | E candidato | R da confermare |
| --- | --- | --- |
| Calendario completo | sì | sì |
| Nessuna anomalia | sì | sì |
| B1 comparabile | sì | — |
| B2 comparabile | sì | — |
| Limite inferiore contro A sopra il 50% | no | no |
| Limite inferiore contro C sopra il 50% | sì | sì |
| Limite inferiore contro R sopra il 50% | sì | — |
| Limite inferiore della media contro B sopra il 50% | no | — |
| Punteggio contro B1 sopra il 50% | sì | — |
| Punteggio contro B2 sopra il 50% | sì | — |

### Motivi di esclusione

- E · Limite inferiore contro A al 50% o sotto.
- E · Limite inferiore della media contro B al 50% o sotto.
- R · Limite inferiore contro A al 50% o sotto.

R resta una verifica secondaria e non subentra a E. Lo scontro diretto riguarda i finalisti di questa prova. Una sola genealogia non dimostra la superiorità generale del metodo. Il validatore lascia invariati motore e genitore.

## Dati per il ricalcolo

[Verdetto](verdetto.json) · [Piano](piano.json) · [Calendario](calendario.json) · [Partite PGN](partite.pgn.gz) · [Registri UCI](uci/) · [Simultaneità](simultaneita.json)

[Manifesto](../AUTO-11/finalisti.json) · [Importazione](IMPORTAZIONE.md) · [Protocollo](PIANO.md) · [Aperture](APERTURE.md) · [Misure](MISURE.md) · [Verifiche](VERIFICHE.md)

- SHA-256 del manifesto `92f83c400dc7ae79a8689b0f5443c6a0ce9fe7b98ddc2e15856ae5f2b413b71f`
- SHA-256 del piano `37dabf8862a8e53289149c9859860acc0509254daed1d4ad660edc9a7cbc9634`
