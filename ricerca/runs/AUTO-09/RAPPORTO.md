# AUTO-09 · La regola di R34 migliora l’allocatore A?

**R34 non supera A.** Nel confronto diretto ha ottenuto **133 punti su 288 (46,18%)**, con 102 vittorie, 62 patte e 124 sconfitte. L’intervallo descrittivo al 95% va dal 43,40% al 48,96%. R34 supera C nel campione, ma resta sotto il 50% anche contro l’alternanza casuale M. **Nessuna candidatura. Si conserva C con PVS.**

[Mandato](../../../ORCHESTRATORE.md) · [Piano e comandi](PIANO.md) · [Esito automatico](esito.json) · [Famiglie e colori](DETTAGLIO.md) · [Tabella di M](CONTROLLO.md) · [Costi, PGN e verifiche](VERIFICHE.md)

## Le tre domande

- **La regola aggiunge valore ad A?** Nel confronto primario R34 ha segnato 65,5 punti con il Bianco e 67,5 con il Nero, su 144 per colore. Ha superato metà dei punti in 6 famiglie, pareggiato in 3 e chiuso sotto metà in 15.
- **R34 supera la base C?** Sì, con 153 su 288 (53,13%). L’intervallo comprende il 50%. Anche A supera C, con 159 punti. Le stesse aperture permettono di confrontare le sequenze delle due strategie contro C.
- **È utile scegliere la modalità in base alla posizione?** La regola specifica di R34 ha ottenuto 133,5 su 288 (46,35%) contro M. Il controllo è comparabile secondo i criteri fissati. La scelta contestuale non mostra un vantaggio in questa prova. L’intervallo comprende il 50%, quindi rimane incertezza sulla differenza fra le due strategie.

## Il torneo

Il programma ha caricato il [finalista R34](../AUTO-08/finalisti.json) e ne ha verificato la [genealogia](strategie.json). R34 usa A, l’allocatore appreso di AUTO-03, quando il contatore delle cinquanta mosse è compreso fra zero e tre semimosse. Oltre tre usa C, PVS a quota fissa. M alterna le stesse modalità seguendo la frequenza iniziale e le transizioni osservate nelle sole 48 partite di studio di R34 in terza generazione. R34 era stato individuato dopo aver visto i risultati di AUTO-08. Nessuna strategia è stata riottimizzata.

Ciascun confronto usa le stesse 144 aperture nuove in 24 famiglie note esterne allo studio, con entrambi i colori. Si legge il risultato del **primo giocatore** di ogni riga. Una patta vale mezzo punto.

| Confronto | Vinte | Patte | Perse | Punti su 288 | Punteggio | Intervallo 95% | Include 50% |
|---|---:|---:|---:|---:|---:|---:|---:|
| R34–A | 102 | 62 | 124 | 133 | 46,18% | 43,40% – 48,96% | no |
| R34–C | 127 | 52 | 109 | 153 | 53,13% | 48,61% – 57,64% | sì |
| R34–M | 104 | 59 | 125 | 133,5 | 46,35% | 42,53% – 50,52% | sì |
| A–C | 130 | 58 | 100 | 159 | 55,21% | 51,91% – 58,51% | no |
| A–M | 114 | 54 | 120 | 141 | 48,96% | 45,49% – 52,95% | sì |
| M–C | 120 | 62 | 106 | 151 | 52,43% | 47,57% – 56,94% | sì |
| Minimo R34 | — | — | — | 133 | 46,18% | 42,36% – 48,09% | no |

![Punteggi e intervalli al 95% per i sei confronti e il minimo di R34](intervalli.svg)

Il minimo riguarda i tre confronti di R34. È ricalcolato dentro ciascuno dei 10.000 ricampionamenti comuni per famiglia, mantenendo insieme sei radici e i due colori. Il suo intervallo è quindi diverso da quello di R34–A anche se i due valori osservati coincidono. Gli intervalli descrivono la variabilità fra famiglie. La [regola di candidatura](MISURE.md) richiede più di 144 punti in ognuno dei tre confronti, con controllo comparabile, torneo completo e nessuna anomalia. R34 supera la soglia solo contro C. Gli altri tre confronti non danno luogo a una selezione successiva.

## Quanto somiglia M a R34?

Nel confronto diretto le due strategie ricevono entrambe 262.144 nodi a ogni turno proprio fuori libro. Ogni giocatore può riutilizzare i propri risparmi nella stessa partita quando sceglie A. La decisione di M sulla modalità è indipendente dalla posizione. L’allocatore A continua a lavorare sulla posizione e sul credito effettivi di M.

| Misura nel confronto diretto | R34 | M | M meno R34 | Tolleranza |
|---|---:|---:|---:|---:|
| Quota di A | 72,35% | 73,12% | +0,77 punti percentuali | ±5 punti |
| Cambi fra turni propri | 16,26% | 17,88% | +1,61 punti percentuali | ±5 punti |
| Nodi medi per turno | 254.948 | 254.783 | −0,065% | ±5% |

Gli scarti sono calcolati prima dell’arrotondamento. Le tre misure aggregate rispettano le tolleranze. **Dal 61° turno proprio**, M usa A nel 46,87% dei casi e R34 nel 31,31%. La differenza di 15,56 punti percentuali in questa fascia limita la somiglianza nelle partite lunghe. Il [dettaglio delle fasce](CONTROLLO.md) comprende cambi, arresti, estensioni, consumo e credito residuo. Il torneo misura punti a parità di accredito, senza stimare la forza a tempo uguale.

## Dove si separano R34 e A contro C?

Delle 288 coppie a radice e colore uguali, **138 hanno tutte le mosse identiche e 235 lo stesso esito**. Nei tratti comuni, in 2.126 turni distribuiti su 276 coppie la modalità cambia fra i due giocatori ma la mossa resta la stessa.

Delle 150 coppie che a un certo punto giocano mosse diverse, 74 divergono con modalità diverse e 76 con la stessa modalità ma credito diverso. In 97 delle 150 l’esito finale coincide comunque. Nelle altre 53 R34 ottiene un esito migliore 24 volte e A 29 volte. Il saldo è di sei punti a favore di A. Questi dati localizzano la prima differenza e non permettono di attribuirle l’esito. I [risultati per famiglia e colore](DETTAGLIO.md) riportano anche la scomposizione delle divergenze.

La [prima radice del calendario](DETTAGLIO.md#un-esempio-sulla-prima-radice) mostra il meccanismo. Alla semimossa 97, dopo una storia identica, entrambi usano A. R34 ha 47.209 nodi di credito e sceglie `c4d6`. A ha 320.498 nodi di credito, estende la ricerca e sceglie `c4b6`. Entrambi vincono col Bianco.

La [campagna](tempi.json) ha completato 1.728 partite in 2.839,304 secondi su 7.200, con dodici flussi e nessuna anomalia. Il [riscontro indipendente](riscontro.json) e il [ricalcolo offline](offline.log) permettono di verificare partite, scelte, saldi e decisione.
