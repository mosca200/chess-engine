# AUTO-13 · Andrea impara dai risultati delle partite

**C resta il riferimento. N è candidato a conferma indipendente. La prova non consente di attribuire un beneficio all’esperienza propria.**

N ottiene **181,0 punti su 288 contro C** (62,85%, intervallo descrittivo al 95% [58,68 … 67,01]%). Il confronto primario è classificato come favorevole.

La rete iniziale N0 impara dai risultati umani. Da N0 partono N, che usa anche esperienza autonoma, e H, che continua sui soli dati umani. Tutte e tre stimano vittoria, patta e sconfitta dal punto di vista del giocatore al tratto. La ricerca usa soltanto la rete per il valore statico. Nel [motore](../../auto13/wdl.cpp) rimangono le regole, PVS, l’ordinamento e le altre conoscenze di ricerca descritte nella [guida tecnica](../../runs/AUTO-13/MOTORE.md).

## Prova di forza

| Serie | Partite | Vinte | Patte | Perse | Punti | % | Intervallo 95% in % | Lettura |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| N–C | 288 | 169 | 24 | 95 | 181,0 | 62,85 | [58,68 … 67,01] | favorevole |
| H–C | 288 | 165 | 35 | 88 | 182,5 | 63,37 | [57,81 … 68,75] | favorevole |
| N–H | 288 | 128 | 44 | 116 | 150,0 | 52,08 | [46,53 … 57,81] | incerto |

Ogni serie usa le stesse 144 radici in 24 famiglie note esterne allo studio, a colori invertiti. I 10.000 ricampionamenti con reinserimento usano le medesime famiglie per colori e confronti, con seme 23081. Il conteggio è dal punto di vista del primo giocatore. La parità vale il 50% per una serie e zero per la differenza.

Contro C, N meno H vale **-0,52 punti percentuali** con intervallo al 95% [-6,94 … 6,25] (incerto). Il diretto N–H è incerto. Per attribuire un beneficio servono entrambi i limiti inferiori sopra la rispettiva parità.

A parità di radice e colore contro C, 4 sequenze su 288 sono identiche. Gli esiti coincidono in 149 casi. N fa meglio in 73 e peggio in 66. Si osservano 284 prime mosse diverse in 1.314 turni dei modelli a storia comune. Tutte le coppie concorrono allo scarto. [Suddivisione per famiglia, colore e costi](DETTAGLIO.md).

## Cosa cambia nella previsione

Test umano riservato di 49.314 partite e 356.658 posizioni. Le medie attribuiscono lo stesso peso a ciascuna partita. Per perdita, Brier ed errore di calibrazione (ECE) valori inferiori sono migliori.

| Modello | Perdita in nat | Brier | Accuratezza % | ECE % | ECE vittoria % | ECE patta % | ECE sconfitta % |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Frequenze umane | 0,846673 | 0,542399 | 47,737 | 0,034 | 0,051 | 0,085 | 0,034 |
| Lineare | 0,710095 | 0,439072 | 65,396 | 1,296 | 1,196 | 0,200 | 1,392 |
| N0 umana | 0,688128 | 0,423514 | 66,703 | 0,645 | 1,063 | 0,275 | 0,739 |
| N mista | 0,691000 | 0,424331 | 66,748 | 0,849 | 1,060 | 1,717 | 0,716 |
| H umana | 0,686358 | 0,422053 | 66,915 | 0,621 | 0,617 | 0,160 | 0,538 |

La perdita di N0 rispetto al lineare cambia di -0,021967 nat. Rispetto a N0 la variazione è +0,002872 per N e -0,001769 per H. Lo scarto N meno H è +0,004642 nat. La previsione degli esiti umani e la forza di gioco misurano fenomeni diversi. [Fasce di calibrazione e valori completi](previsione.json).

### Apprendimento e riuso

La rete 782 → 32 ReLU → 3 e il controllo lineare usano gli stessi ingressi. N0 parte da pesi casuali. Ognuno dei due modelli iniziali ha completato 6 passaggi su 7.125.737 esempi, per 42.754.422 presentazioni a N0. La sola validazione ha selezionato l’epoca 6 per N0 e 5 per L. [Copertura e impronte delle permutazioni](iniziale.json).

Su 96 radici di sviluppo di AUTO-11, N0 ha giocato contro sé stessa senza libro dopo la radice. Il Bianco ha vinto 40 volte, il Nero 33, con 23 patte. Da 11.508 stati prima della mossa restano 11.492 esempi. Le esclusioni riguardano 0 stati protetti, 8 di validazione e 8 del test. Il solo bersaglio è l’esito finale.

N e H ripartono dagli stessi pesi con un nuovo ottimizzatore e ricevono 128 lotti da 4.096. H riceve 524.288 esempi umani. N condivide 458.752 di questi esempi e riceve 65.536 presentazioni di 11.492 esempi propri distinti. [Conteggi di riuso per singolo esempio](aggiorna.json).

| Usi per singola posizione autonoma | Numero di posizioni |
| --- | ---: |
| 5 | 3.416 |
| 6 | 8.076 |

## Dati umani e separazione

L’intero [mese 2015-01](https://database.lichess.org/standard/lichess_db_standard_rated_2015-01.pgn.zst) di [Lichess](https://database.lichess.org/#standard) è distribuito con licenza CC0. Sono stati verificati 285.559.460 byte compressi, 1.504.279.575 byte PGN, 45 frame Zstandard e 45 intestazioni ignorabili. Prima dei filtri si contano 1.497.237 partite, 748.608 vittorie bianche, 693.341 vittorie nere e 55.288 patte. [Provenienza, impronte e bilancio](corpus.json).

Ogni scarto compare una volta secondo la sua causa principale. Il saldo è progressivo per categoria. Le terminazioni registrate come normali non permettono di riconoscere ogni possibile disconnessione.

| Motivo | In entrata | Escluse | Rimaste |
| --- | ---: | ---: | ---: |
| Risultato non valido o incoerente | 1.497.237 | 0 | 1.497.237 |
| Tempo scaduto | 1.497.237 | 484.208 | 1.013.029 |
| Altra terminazione o campo assente | 1.013.029 | 11.816 | 1.001.213 |
| Variante o partenza speciale | 1.001.213 | 0 | 1.001.213 |
| Sintassi | 1.001.213 | 0 | 1.001.213 |
| Mossa illegale | 1.001.213 | 0 | 1.001.213 |
| Terminale incoerente | 1.001.213 | 898 | 1.000.315 |
| Meno di otto semimosse | 1.000.315 | 19.622 | 980.693 |
| Ripetizione della linea completa | 980.693 | 1.456 | 979.237 |
| Solo posizioni protette | 979.237 | 0 | 979.237 |

Prima di eliminare le ripetizioni, 65.141.766 semimosse legali producono 8.143.098 campioni. Si tolgono 2.306 campioni di partite duplicate, 14 protetti e 307.796 assegnati ad altre partizioni. 1.728 partite cambiano assegnazione iniziale per conservare almeno un campione ammissibile. 17 ripetizioni hanno un esito diverso dalla prima occorrenza.

| Partizione | Partite | Esempi | Orbite distinte | Vittoria | Patta | Sconfitta |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Addestramento | 881.072 | 7.125.737 | 6.234.249 | 3.327.686 | 512.246 | 3.285.805 |
| Validazione | 48.851 | 350.587 | 347.663 | 162.394 | 26.801 | 161.392 |
| Test | 49.314 | 356.658 | 347.028 | 166.128 | 26.630 | 163.900 |

L’indice delle esclusioni comprende 985.169 orbite storiche di posizioni. Le 144 radici della finale e 144 riserve restano escluse dall’apprendimento anche per trasposizione o simmetria. Le nove famiglie inedite sono preservate.

| Stati visitati | Visite | Protette | Train | Validazione | Test | Esperienza |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| N0 · prefissi | 1.100 | 0 | 865 | 24 | 187 | — |
| N0 · radici | 96 | 0 | 58 | 0 | 0 | — |
| N0 · seguito | 11.412 | 0 | 191 | 8 | 8 | — |
| N0 · finali | 96 | 0 | 0 | 0 | 0 | — |
| Finale · prefissi | 7.488 | 0 | 3.444 | 180 | 1.260 | 0 |
| Finale · radici | 864 | 864 | 0 | 0 | 0 | 0 |
| Finale · seguito | 96.051 | 0 | 530 | 26 | 23 | 146 |
| Finale · finali | 864 | 0 | 1 | 0 | 1 | 0 |

I conteggi sono visite con molteplicità, inclusa la posizione iniziale fra i prefissi. I prefissi, i seguiti e le posizioni finali possono sovrapporsi a stati già osservati. Le colonne confrontano le visite con le orbite campionate. La colonna esperienza della finale può sovrapporsi al train. Le visite autonome in validazione o test sono escluse dagli aggiornamenti. [Controllo N0](esperienza/separazione.json) e [controllo finale](finale/separazione.json).

## Nodi e tempo reale

| Giocatore | Turni | Riusi | Nodi/turno | Profondità media | Cambi fra livelli | ms/ricerca |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| N0 | 11.508 | 0 | 261.615,0 | 6,46 | 26.549 | 334,51 |
| N | 32.049 | 326 | 261.994,9 | 6,18 | 66.803 | 328,23 |
| C | 31.322 | 1.170 | 262.028,3 | 6,44 | 32.099 | 271,83 |
| H | 33.544 | 343 | 261.981,1 | 6,21 | 70.194 | 325,43 |

La prova fissa 262.144 nodi a turno, un thread, TT da 120 MiB reinizializzata e ponder spento. Il tempo medio usa le sole ricerche eseguite fisicamente. I riusi sono addebitati nel confronto a nodi. Le differenze di tempo non permettono di inferire il risultato di una partita con orologi uguali. La finale ha raggiunto 12 partite simultanee. In finale si contano 0 anomalie.

## Materiali

[Piano](piano.json) · [Verdetto](verdetto.json) · [Modelli](modelli/) · [Calendario](calendario.json) · [Tempi](tempi.json)

[PGN autonomi](esperienza/partite.pgn.gz) · [UCI autonomi](esperienza/uci/) · [PGN finali](finale/partite.pgn.gz) · [UCI finali](finale/uci/)

[Guida](PIANO.md) · [Dati](DATI.md) · [Rete](RETE.md) · [Criteri](MISURE.md) · [Verifiche](VERIFICHE.md)
