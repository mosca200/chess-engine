# P04-06 · Andrea contro Stockfish 19 a 1800

**29 dicembre 2026 · Confronto tecnicamente non valido.** Due partite sono terminate per tempo. La differenza grezza è **+9,64 punti percentuali** per Scudo. Il mandato esclude un verdetto di forza in queste condizioni. Nessuna partita è stata scartata, sostituita o ripetuta.

| Andrea | Vittorie | Patte | Sconfitte | Punti | Percentuale grezza |
|---|---:|---:|---:|---:|---:|
| Stabile | 56 | 13 | 123 | 62,5/192 | 32,55% |
| Scudo | 75 | 12 | 105 | 81/192 | 42,19% |

Le **384 terne** di versione, apertura e colore sono tutte presenti una volta. I [dettagli per colore, famiglia e istanza](diagnosi/grezzi.md) includono i due esiti assegnati dall'arbitro. Il ricampionamento appaiato sulle 16 famiglie con seme 54066 documenta i dati grezzi. Gli intervalli non consentono di concludere che Scudo sia più forte. Nessuna stima Elo o promozione.

## Le due perdite per tempo

Entrambe nella seconda partita locale, con Andrea Scudo al Nero. Gli avvisi distano **135 microsecondi**.

- [Istanza 6](istanza-6/partite.pgn), partita 242, apertura 3. Scudo perde di 865 ms. Nel [log](istanza-6/arbitro.log.gz) trascorrono 23,155 ms da `go` a `bestmove c7d8`, poi altri 1.183,192 ms prima che fastchess registri la fine del calcolo. L'arbitro addebita 1.206 ms su 341 disponibili. La mossa compare nel PGN.
- [Istanza 7](istanza-7/partite.pgn), partita 290, apertura 4. Stockfish perde di 1.212 ms, con 217 disponibili. Il [log](istanza-7/arbitro.log.gz) registra `bestmove b4e1` dopo la richiesta `isready`. La risposta non è fra le mosse giocate. Passano altri 10,015 s dallo stop alla chiusura della partita.

Alle 23:27:49,351 locali terminano [intervalli senza messaggi](diagnosi/pause.json) superiori a un secondo in cinque istanze, 1, 3, 5, 6 e 7. Il campione CPU che li comprende indica 48,25% complessivo e al massimo 0,081 core per singolo processo esterno visibile. I dati non isolano la causa dei ritardi.

## Esecuzione e controlli

- [Tempi](diagnosi/tempi.json). Dal primo avvio all'ultima chiusura 268,872 s, pari a 85,69 partite/minuto. Otto arbitri sovrapposti per 232,232 s. **Otto partite in gioco per 195,195 s** sommando gli intervalli comuni dal primo `go` all'ultimo `bestmove` di ogni partita. I PGN, con precisione al secondo e finestre più ampie, indicano 231 s. Nella prima partita delle istanze 1, 2, 5 e 8 la differenza tra le marche supera di 2 s il campo `GameDuration`.
- [Carico](carico.json). Tutti i 24 processi previsti a priorità normale in 46 dei 54 campioni dopo il via. CPU media ponderata 51,23%, picco 60,68%. Nessun altro motore rilevato. Picco per singolo processo esterno 0,2387 core. Il campionamento ogni cinque secondi può perdere picchi brevi.
- [Controlli](diagnosi/controlli.json). Verificati impronte, opzioni, mosse e orologi per flusso. 38.962 semimosse fuori libro e 96 riepiloghi. Riscontrati 9.373 avvisi per differenze fra mossa di Stockfish e inizio dell'ultima variante principale. Per i 20 tag ECO diversi dal libro fanno fede le mosse e l'ID del calendario, verificati sul PGN.
- [Soli log UCI di Andrea](diagnosi/nodi.md). Dopo l'ultima profondità completata Stabile visita 186.003.287 nodi su 388.951.261 (**47,82%**, 9.771 ricerche), Scudo 189.914.585 su 391.849.596 (**48,47%**, 9.687 ricerche). Nessuna ricerca senza profondità completata. La quota non misura l'utilità di quei nodi.

## Metodo

[Mandato 6ff594c](https://github.com/mosca200/chess-engine/blob/6ff594c75a4065d70714c484d027697dd7d4524a/ORCHESTRATORE.md) · [Merge della consegna P02-07](https://github.com/mosca200/chess-engine/commit/ccb027bd77e076457c796ad07e9c33a27df65bc1) · [Strumenti e piano](https://github.com/mosca200/chess-engine/commit/5f3fe58a4e51d1745d274877fd470454cb7e6069) · [Calendario congelato prima del via](https://github.com/mosca200/chess-engine/commit/86e17d915d43a9aa586da2488f8bf6306dee5be8)

Le due versioni di Andrea hanno affrontato Stockfish 19 Windows x86-64 universal con rete incorporata e limite UCI a 1800. Stabile da 5fc9244, Scudo ricompilato da e506d6c. Tutte le impronte corrispondono al [piano](piano.json). PVS per Andrea, un thread e 120 MiB per motore, 2 s + 20 ms per mossa. Ryzen 7 5800X e Windows x64. Nessuna modifica ai motori.

Le [96 aperture](aperture.pgn) di P04-05 sono ripartite per resto di `(n − 1) mod 4`. Due arbitri per gruppo, ciascuno con lo stesso libro da 24 aperture e colori invertiti. Tutti i risultati sono nuovi. La serie storica a una partita alla volta resta fuori dai calcoli.


Il [controllo congelato](acquisizione.log) si ferma sul primo timeout. La [diagnosi successiva](diagnosi/README.md) riproduce separatamente entrambi i rifiuti. [Ricalcolo offline in copia pulita](offline.log) · [Dati originali](https://github.com/mosca200/chess-engine/commit/bfd7382473dda500c048a60899df3f5f7e78bed8) · [SHA-256](SHA256SUMS)
