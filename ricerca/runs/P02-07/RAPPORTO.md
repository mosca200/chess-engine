# P02-07 · Scudo pedonale del re

**29 dicembre 2026. Pilota tecnicamente valido, risultato favorevole allo scudo.** Scudo totalizza **78,5/128 (61,33%)** con 70 vittorie, 17 patte e 41 sconfitte. Intervallo descrittivo al 95% fra 54,30% e 67,97%. In attesa di riesame.

## Un solo candidato

Dalla [stabile 5fc9244](https://github.com/mosca200/chess-engine/commit/5fc9244b7bf9d40b176607ae7f0535885868d572), senza P02-08. L'unica modifica di produzione è in [evaluate](../../src/engine/evaluation.cpp). Riusa le maschere dei pedoni e registra le case dei re durante la scansione esistente. Per i re sulle prime due traverse considera tre colonne, centrate tra b e g. Conta una volta il pedone amico più vicino strettamente davanti, 12 cp sulla seconda traversa relativa o 6 sulla terza. Applica la fase alla differenza degli scudi e tronca verso zero prima del tratto e della saturazione. Nessuna taratura.

[Release](suite/build.json) su Windows x64, Ryzen 7 5800X. [Suite](suite/verifica.json) superata, 13 prove. [Oracolo per casa](../../tests/modules/evaluation.cpp) con 50 controlli mirati dello scudo, 93 sui passati e 20.945 confronti sugli alberi con ripristino. Minimax invariato, 176 confronti su 11 radici, zero differenze. Regole e attesi precedenti intatti.

## Costo e scelte

400 radici di sviluppo P02-02 con storia, due giri appaiati per limite, ordine dei binari invertito. Un solo motore alla volta in ricerca, PVS, un thread, TT da 120 MiB per motore, profilo e diagnostica spenti. Quattro riscaldamenti esclusi. [Ricerche grezze](misure.jsonl.gz) e [dettaglio per giro e problema](costo.md).

| Limite | Motore | Totale esterno | Profondità media | Risposte tattiche |
|---|---|---:|---:|---:|
| 65.536 nodi | Stabile | 37,2780420 s | 5,18250 | 352/400 |
| 65.536 nodi | Scudo | 38,1810899 s | 5,19750 | 352/400 |
| 50 ms | Stabile | 37,6412723 s | 5,18625 | 352/400 |
| 50 ms | Scudo | 37,6396153 s | 5,16500 | 354/400 |

A nodi fissi entrambi completano 52.428.800 visite. Il costo da `go` a `bestmove` è **+2,42247%**. La [decisione prima delle partite](https://github.com/mosca200/chess-engine/blob/be75a8cd61cbae4abe995a048925372b90d3c716/ricerca/runs/P02-07/ammissione.json) usa gli interi, con 10 × 38.181.089.900 ≤ 11 × 37.278.042.000. Nessuna riserva e nessuno sforamento esterno. Nessun accordo tattico perso. A 50 ms Scudo trova `c1a3` invece di `h5f3` in entrambi i giri di `0UwNJ`. È un solo problema recuperato. La profondità media a tempo scende di 0,02125 livelli. Le medie qui conservano cinque decimali. Per esempio, a nodi fissi Scudo raggiunge 5,19750 livelli, visualizzati come 5,197 nel dettaglio a tre decimali.

## Pilota interno

[64 aperture](aperture.json) da 8 a 22 semimosse con seme 52007, 8 per famiglia e 62 codici ECO distinti. [Esclusi](esclusioni.json) 288 codici. Zero collisioni fra radici o con le 194.404 orbite storiche, comprese le partite P04-05. Fra le 15 Benoni ammissibili il filtro sulle posizioni intermedie consente al massimo 7 righe compatibili, come mostra la [verifica esaustiva](benoni.json). Prima delle misure l'utente ha autorizzato un solo incrocio intermedio. La radice 10, riga 752 di `a.tsv`, si incontra alla ventesima semimossa della linea 40, riga 753. Le due radici finali sono diverse.

Quattro fastchess v1.8.3-alpha indipendenti. Ognuno ha giocato 16 coppie con colori invertiti a 2 s + 20 ms, con le stesse impostazioni PVS e priorità normale. Identificativi globali assegnati prima dell'avvio. [Flussi verificati separatamente](controlli.json) con 14.179 semimosse fuori libro e 32 riepiloghi coerenti. Nessuna illegalità, perdita per tempo, interruzione, ripetizione del test o coppia mancante. Minimo osservato sugli orologi 222 ms. PGN delle istanze [1](istanza-1/partite.pgn), [2](istanza-2/partite.pgn), [3](istanza-3/partite.pgn) e [4](istanza-4/partite.pgn).

- **Simultaneità.** Dalle 22:05:57,333 alle 22:08:47,126 UTC. Avvii distanziati al massimo di 612,3 ms. Durata monotona 169,793 s, pari a 45,23 partite al minuto. Quattro arbitri sovrapposti per 155,492 s. Con la precisione al secondo dei PGN, 153 s di gioco a quattro, almeno 65 s togliendo il primo secondo a ogni intervallo. [Esempio e calcolo](tempi.json).
- **Carico.** Il [monitor](carico.json) rileva tutti i 12 processi previsti in 30 dei 34 campioni dopo il via. Picco CPU complessivo 31,13%. Massimo per singolo processo esterno visibile 0,0283 core. Nessun altro motore rilevato o allarme. Il campionamento ogni cinque secondi può perdere picchi brevi.

[Esiti per colore, famiglia e istanza](pilota.md) · [64 coppie](coppie.csv) · [10.000 campioni](bootstrap.csv). Scudo segna 41/64 col Bianco e 37,5/64 col Nero. Supera il 50% in sette famiglie su otto. Gli estremi sono la Siciliana con 12,5/16 e l'Est-indiana con 6,5/16. L'intervallo ricampiona le otto famiglie intere con reinserimento, seme 52077 e ranghi 250 e 9.750. Solo otto famiglie, una cadenza e una macchina. Il segnale positivo giustifica il riesame, senza promozione o stime Elo.

## Tracciabilità

[Mandato bcb01f9](https://github.com/mosca200/chess-engine/blob/bcb01f91a05e8d170237653aa74b96a830efa3d2/ORCHESTRATORE.md) · [Codice e metodi e506d6c](https://github.com/mosca200/chess-engine/commit/e506d6cdf8c1cea4100940147f62bb7d5e567753) · [Calendari e impronte 8188bb1](https://github.com/mosca200/chess-engine/commit/8188bb17cdb652f6176dfd486ec242f3f18e2ca1) · [Piano e ambiente](piano.json) · [Comandi](comandi.md) · [Ricalcolo offline](offline.log) · [SHA-256](SHA256SUMS)
