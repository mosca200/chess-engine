# AUTO-11 · Evoluzione autonoma dell’allocatore di Andrea

**Stato al 1° gennaio 2027 · Ciclo completato e ricalcolato.** Il programma ha generato venti proposte, giocato 1.472 partite e selezionato due modelli senza interventi sulla scelta dei vincitori. Il percorso E ha confermato **[E22](modelli/E22.txt)** e il percorso R ha scelto **[R32](modelli/R32.txt)**. Il [file di scambio](finalisti.json) contiene i riferimenti ai modelli congelati, le impronte, le firme delle azioni, le genealogie e le classifiche di origine.

[Uso e interfaccia](INTERFACCIA.md) · [Codice](../../auto11) · [Piano preregistrato](PIANO.md) · [Classifiche e misure](DETTAGLIO.md) · [Archivio e verifiche](VERIFICHE.md)

## Che cosa ha scelto il programma

| Generazione | Percorso | Genitore dei quattro nuovi modelli | Vincitore | Contro A | Contro C | Punti |
|---|---|---|---|---:|---:|---:|
| 1 | Comune | A | G13 | 17,5 | 18 | 35,5/64 |
| 2 | E | G13 | E22 | 15 | 16,5 | 31,5/64 |
| 2 | R | A | R22 | 15 | 16 | 31/64 |
| 3 | E | E22 | **E22** | 17 | 20 | **37/64** |
| 3 | R | A | **R32** | 20 | 20 | **40/64** |

![Le classifiche delle tre generazioni, con i vincitori e gli uscenti rivalutati](selezione.svg)

G1 ha una classifica comune. Dalla seconda generazione, E muta il proprio vincitore mentre R riparte da A. Entrambi mantengono l’uscente in gara. Ogni generazione usa nuove aperture e azzera tutti i punti. In G2 le 64 partite di G13 sono state giocate una volta e accreditate a entrambi. Nel gruppo R, R22 e R21 hanno ottenuto 31 punti ciascuno. La [chiave di spareggio](G2/selezione.json) di R22 comincia con `4067bbe4`, quella di R21 con `eb18766b`. Il valore minore ha assegnato il primo posto a R22.

In G3 l’uscente E22 ha preceduto E34 di mezzo punto. R32 ha superato sia R34 sia l’uscente R22, entrambi a 33,5. I tre vincitori successivi del percorso R sono G13, R22 e R32. La genealogia di R32 parte direttamente da A. Per E22 la catena delle mutazioni è A → G13 → E22.

## Comportamento dei due modelli nella terza generazione

| Misura | E22 | R32 |
|---|---:|---:|
| Vittorie / patte / sconfitte | 30 / 14 / 20 | 32 / 16 / 16 |
| Azioni diverse da A sui 21.320 casi di studio | 1.099 | 1.619 |
| Turni fuori libro | 3.509 | 3.638 |
| Senza punto utile | 336 | 359 |
| Arresti / ordinarie / estensioni sui punti utili | 2.102 / 148 / 923 | 2.270 / 50 / 959 |
| Azioni diverse da A sui segnali e saldi incontrati | 166 su 3.173 | 343 su 3.279 |
| Nodi addebitati | 898.388.404 | 921.091.195 |
| Nodi per turno | 256.024,05 | 253.186,14 |
| Credito residuo complessivo | 21.474.892 | 32.588.677 |

A parità di radice, colore e avversario, E22 e R32 hanno giocato la [stessa sequenza di mosse](G3/diversita.json) in 34 coppie di partite su 64. Nelle altre 30, la prima mossa diversa è stata del candidato. Nei 2.343 turni propri con storia ancora comune, le decisioni di spesa sono diverse 347 volte. Dei 751 turni con uguale saldo prima della scelta, otto hanno prodotto mosse diverse. Una scelta di spesa diversa può lasciare invariata la mossa e modificare il credito per il turno successivo.

## Portata della selezione

I 37 punti di E22 e i 40 di R32 sono stati ottenuti **contro A e C sulle aperture di studio**. I modelli sono stati selezionati usando proprio questi risultati. Non è stato svolto uno scontro diretto né un test finale indipendente. I tre punti di differenza non stabiliscono quale percorso sia più forte. Anche le variazioni di punteggio fra generazioni vanno lette tenendo conto del cambio delle aperture. C-PVS rimane il riferimento e nessun modello viene promosso.

## Verifiche e riuso

- [Generatore e filtro](POLITICHE.md) conservano il formato ANDREA03, il prezzo 32 e i pesi C. Tutte le venti proposte hanno superato la soglia al primo tentativo. La distanza minima osservata nei confronti prescritti è stata di 599 azioni, contro una soglia di 214. I rifiuti e l’esaurimento dei tentativi sono stati esercitati nei test sintetici.
- Il [collaudo iniziale](minimo.json) ha prodotto modelli, classifiche e finalisti identici con e senza interruzione, cambiando l’ordine dei processi alla ripresa. Superati tutti i [32 test](test.log).
- La [campagna](esito.json) ha richiesto [2.459,669 secondi](tempi.json) su 7.200 con dodici partite simultanee. Nessuna anomalia, ripresa o vittoria tecnica. Il [ricalcolo offline](offline.log) e il [riscontro separato](riscontro.json) confermano le scelte e l’esportazione.

Per ricalcolare il ciclo dal ramo sperimentale, dalla radice del progetto, senza avviare i motori.

```powershell
node ricerca/auto11/avvia.mjs verifica
```

Per controllare il solo archivio con la libreria standard di Node basta eseguire `node ricerca/runs/AUTO-11/riscontro.mjs`. I [comandi per un nuovo profilo](INTERFACCIA.md) usano lo stesso componente con un modello iniziale e semi specificati nella configurazione.
