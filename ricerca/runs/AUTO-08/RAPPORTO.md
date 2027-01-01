# AUTO-08 · La mutazione ha battuto le proposte nuove?

**No. Nel confronto diretto E ha ottenuto 40,5 punti su 96 contro R (42,19%). E non è candidato. Si conserva C con PVS.**

Andrea ha provato due modi di proporre strategie. E modifica il vincitore della generazione precedente. R lo rimette in gioco accanto a quattro nuovi alberi indipendenti. Entrambi selezionano per punti. Dopo tre generazioni le due scelte hanno ottenuto 28 su 48 contro C nell'ultima prova di studio. Sulle nuove aperture E ha pareggiato con C e perso il confronto con R.

[Mandato](../../../ORCHESTRATORE.md) · [Piano](PIANO.md) · [Alberi e genealogia](DETTAGLIO.md) · [Finalisti](finalisti.json) · [Esito completo](esito.json) · [Costi, registri e verifiche](VERIFICHE.md)

## Prova separata

Risultati dalla parte di E. Le quattro strategie avversarie e la strategia di E sono distinte. Ogni confronto comprende 48 aperture nuove giocate con entrambi i colori.

| Avversario | Vinte | Patte | Perse | Punti su 96 | Percentuale | Intervallo 95% | Include 50% |
|---|---:|---:|---:|---:|---:|---:|---:|
| R | 29 | 23 | 44 | 40,5 | 42,19% | 34,90% – 48,96% | no |
| C | 39 | 18 | 39 | 48 | 50,00% | 45,31% – 54,69% | sì |
| A | 34 | 18 | 44 | 43 | 44,79% | 38,54% – 50,52% | sì |
| S | 40 | 19 | 37 | 49,5 | 51,56% | 47,40% – 55,73% | sì |

La prova primaria è **E contro R**. E ha superato due punti su quattro in 6 famiglie, ne ha ottenuti esattamente due in 6 e ha chiuso sotto due in 12. Solo in questo confronto l'intervallo resta interamente sotto il 50%. Contro S, unico confronto con più di 48 punti, il margine è di 1,5 punti e l'intervallo comprende il pareggio.

Gli intervalli descrivono la variabilità fra le 24 famiglie. Si sono ricampionate 10.000 volte le stesse famiglie per tutti i confronti, tenendo insieme le due radici e i due colori. Il banco ha eseguito **una sola traiettoria per percorso**. Il risultato favorisce R in questa prova. Per attribuirlo in generale al modo di generare le proposte servirebbero traiettorie indipendenti. R resta il controllo sperimentale.

## Che cosa ha cambiato Andrea

1. **Partenza comune.** A, una foglia che usa l'allocatore appreso di AUTO-03, ha segnato 26 punti. Il migliore dei quattro alberi nuovi si è fermato a 25.
2. **Prima separazione.** Il percorso E ha espanso l'unica foglia di A. E22 passa a C quando il contatore delle 50 mosse è zero, altrimenti usa S. E22 ed E23 hanno entrambi segnato 26,5 con una sola decisione. Ha prevalso E22 per ordine di generazione. R ha scelto R24, un albero di tre decisioni su pedoni, occupazione del centro e contatore delle 50 mosse. Ha segnato 28.
3. **Ultima selezione.** E31 ha mantenuto le due foglie di E22 e cambiato la condizione. Sceglie **C se resta al massimo una donna in totale, S se ce ne sono almeno due**. Ha cambiato scelta in 13.884 casi su 23.680 e battuto il genitore di quattro punti sullo stesso calendario. R34, generato da zero, usa **A se il contatore delle 50 mosse è al massimo tre semimosse, C oltre tre**. Ha superato R24 di 5,5 punti.

| Fase | Genitore | Punti | Scelta | Punti | Guadagno | Cambi sul campione |
|---|---|---:|---:|---:|---:|---:|
| [1 · ER](gen1/selezione.json) | A | 26 | A | 26 | 0 | 0,00% |
| [2 · E](gen2/selezione.json) | A | 24 | E22 | 26,5 | 2,5 | 100,00% |
| [2 · R](gen2/selezione.json) | A | 24 | R24 | 28 | 4 | 42,60% |
| [3 · E](gen3/selezione.json) | E22 | 24 | E31 | 28 | 4 | 58,63% |
| [3 · R](gen3/selezione.json) | R24 | 22,5 | R34 | 28 | 5,5 | 54,38% |

Il guadagno è rispetto al genitore rigiocato nella stessa fase. I cambi sono misurati sul campione comune di posizioni e crediti di studio. I [dati per ogni strategia](DETTAGLIO.md) distinguono la frequenza su quel campione dalla frequenza osservata nelle partite. E31 è passato dal 58,33% contro C nell'ultima generazione al 50% sulle radici riservate. Il vantaggio di studio contro C si è quindi esaurito.

## Quanto è costata la scelta

Nel confronto principale E ha speso **260.675 nodi per turno** e R **255.657**. E ha usato C nel 65,9% dei turni e S nel 34,1%. R ha usato A nel 69,8% dei turni, ha conservato il credito passando a C e ha superato la quota ordinaria 1.073 volte, sempre con saldo sufficiente. Le due strategie avevano lo stesso accredito iniziale per turno. Il confronto non misura la forza a tempo uguale.

In tutta la finale E ha scelto C 14.775 volte e S 8.126 volte, con 428 cambi di modalità e 260.765 nodi medi sui suoi 22.901 turni. Sono rispettati sia il requisito di usare due modalità sia quello di assenza di anomalie. La candidatura richiedeva anche più del 50% in **tutti e quattro** i confronti. E lo ha superato soltanto contro S.

La campagna ha richiesto [3.092,712 secondi](tempi.json) su 7.200 in un solo avvio. Sono state giocate 1.152 partite di sviluppo e 384 finali. Le 48 partite comuni di A nella seconda generazione spiegano la differenza dal massimo di 1.200. I pesi C, i due eseguibili e il modello A sono rimasti quelli congelati. Nessuna vittoria tecnica o promozione.
