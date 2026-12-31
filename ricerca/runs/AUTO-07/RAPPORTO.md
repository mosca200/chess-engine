# AUTO-07 · Imparare il divario tra due mosse

**31 dicembre 2026 · Nessuna candidatura. Si conserva C con PVS.**

Nella prova primaria P ha ottenuto **42 punti su 96 contro C** e **42,5 su 96 contro V**. Il minimo dei due punteggi è **43,75%**. Il criterio richiedeva che entrambi superassero il 50% senza anomalie. La [decisione del programma](primaria.json) è stata registrata [prima delle repliche](https://github.com/mosca200/chess-engine/commit/76432fe3fd0404f29e51eb3b7751dbbed871820a). In nessuno dei tre semi P ha superato entrambi gli avversari.

P impara a stimare un po' meglio di C il divario fra due mosse. Questo miglioramento non si traduce in un saldo positivo delle mosse dopo la ricerca né in un vantaggio in partita contro C.

[Mandato esteso](../../../ORCHESTRATORE.md) · [Piano e comando](PIANO.md) · [Risultati](esito.json) · [Tabelle per famiglia](DETTAGLIO.md) · [Costi, pesi e verifiche](VERIFICHE.md)

## 1. Che cosa hanno imparato le reti

C è il riferimento. P apprende la differenza di probabilità fra due figli e V apprende i valori dei due figli separatamente. Per ogni seme si riparte da C con correzione nulla e con gli stessi parametri iniziali per entrambe le reti. Le due varianti condividono architettura, coppie equiponderate, ottimizzatore, 120 aggiornamenti e penalità di deriva. La rete vede un figlio alla volta. Solo il calcolo della perdita combina le due previsioni.

Le [858 coppie di studio](studio.json.gz) comprendono 634 rianalisi di AUTO-05 e 224 di AUTO-06, in otto famiglie. Di queste, 431 hanno uno scarto inferiore a 40 centesimi di pedone. Il controllo di separazione lascia integre le 858 coppie. La [diagnosi retrospettiva](diagnosi.json.gz) usa altre 816 storie di AUTO-06, già osservate in precedenza. Sono 817 coppie ammissibili prima di contare una sola volta la storia comune a D6 e R6.

Sullo studio P riduce la propria componente di errore del 14,37–15,33% rispetto alla base, V la propria del 24,63–25,31%. Le due percentuali riguardano obiettivi diversi. Il confronto comune è l'errore quadratico medio sul divario di probabilità nelle 816 storie diagnostiche, a pesi esportati. Le ultime tre colonne riguardano le 106 coppie con scarto profondo di almeno 40 cp.

| Seme | Modello | Errore sul divario | Riduzione su C | Ordine corretto | Errato | Pari |
|---|---|---:|---:|---:|---:|---:|
| Tutti | C | 0,0095256 | — | 42 | 41 | 23 |
| [17011](seme1/preferenze.json) | P | 0,0094496 | 0,80% | 50 | 55 | 1 |
| [17011](seme1/preferenze.json) | V | 0,0102822 | −7,94% | 53 | 51 | 2 |
| [17012](seme2/preferenze.json) | P | 0,0094878 | 0,40% | 52 | 51 | 3 |
| [17012](seme2/preferenze.json) | V | 0,0102294 | −7,39% | 55 | 49 | 2 |
| [17013](seme3/preferenze.json) | P | 0,0094525 | 0,77% | 50 | 52 | 4 |
| [17013](seme3/preferenze.json) | V | 0,0102692 | −7,81% | 52 | 52 | 2 |

**P riduce l'errore sul divario dello 0,40–0,80% rispetto a C** in tutti e tre i semi. V lo aumenta. Il numero di ordini corretti da solo è poco informativo perché C lascia 23 parità. Nel primo seme P scioglie quei pareggi con 9 scelte corrette e 14 errate. Sulle preferenze espresse da C, P corregge cinque errori e introduce sei regressioni dirette. Un ordine errato diventa pari. Il [dettaglio](DETTAGLIO.md) riporta tutte le transizioni. Il guadagno sul divario non stabilisce un vantaggio nell'ordinamento.

## 2. Quale mossa viene scelta dopo la ricerca

Su tutte le 1.760 storie riservate di AUTO-03 si confrontano C, P e V in PVS a 262.144 nodi, con storia completa e TT indipendente. Nelle divergenze C-PVS giudica una volta ogni figlio distinto della storia a 2.097.152 nodi, salvo terminali. Ogni confronto riguarda direttamente le due mosse indicate. Il saldo è il numero di guadagni del primo metodo meno le regressioni rispetto al secondo.

| Seme | Confronto | Cambi | Guadagni | Regressioni | Neutri | Incerti | Saldo |
|---|---|---:|---:|---:|---:|---:|---:|
| [17011](seme1/mosse.json) | P-C | 631 | 31 | 39 | 498 | 63 | −8 |
| [17011](seme1/mosse.json) | V-C | 685 | 30 | 40 | 530 | 85 | −10 |
| [17011](seme1/mosse.json) | P-V | 634 | 38 | 39 | 493 | 64 | −1 |
| [17012](seme2/mosse.json) | P-C | 616 | 27 | 39 | 491 | 59 | −12 |
| [17012](seme2/mosse.json) | V-C | 692 | 31 | 44 | 532 | 85 | −13 |
| [17012](seme2/mosse.json) | P-V | 668 | 37 | 38 | 525 | 68 | −1 |
| [17013](seme3/mosse.json) | P-C | 605 | 24 | 41 | 479 | 61 | −17 |
| [17013](seme3/mosse.json) | V-C | 692 | 31 | 43 | 529 | 89 | −12 |
| [17013](seme3/mosse.json) | P-V | 665 | 39 | 43 | 513 | 70 | −4 |

P rispetto a C ha saldo negativo in tutti i semi. Anche il confronto diretto fra P e V rimane lievemente negativo. **La famiglia cambia il segno del confronto P−V**. Nell'Apertura inglese i saldi sono −12, −13 e −11. Nella Difesa francese sono +11, +12 e +7. Le due famiglie offrono un riscontro limitato. I risultati non autorizzano a scegliere un metodo in base alla famiglia.

Tutti i guadagni e le regressioni di questa tabella sono stime del giudice interno. I confronti con due esiti provati sono pari. Le mosse identiche non ricevono un giudizio di correttezza. C-PVS condivide ricerca e valutazione con il riferimento, quindi può condividerne gli errori. Le [due diagnosi](DETTAGLIO.md) non sono entrate nella selezione delle reti o nella decisione di giocare.

## 3. Prova in partita e sensibilità all'inizializzazione

Ogni seme usa le stesse 48 aperture, due per ciascuna di 24 famiglie già note. Si alternano i colori su ogni radice contro ciascun avversario. Punti, vittorie e sconfitte sono sempre dal punto di vista di P.

| Seme | Avversario | Vinte | Patte | Perse | Punti su 96 | Punteggio | Intervallo 95% | Include 50% |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| [17011](seme1/esito.json) | C | 33 | 18 | 45 | 42 | 43,75% | 34,90%–53,13% | Sì |
| [17011](seme1/esito.json) | V | 32 | 21 | 43 | 42,5 | 44,27% | 35,94%–53,13% | Sì |
| [17012](seme2/esito.json) | C | 36 | 14 | 46 | 43 | 44,79% | 37,50%–52,60% | Sì |
| [17012](seme2/esito.json) | V | 41 | 10 | 45 | 46 | 47,92% | 39,58%–56,25% | Sì |
| [17013](seme3/esito.json) | C | 30 | 13 | 53 | 36,5 | 38,02% | 30,21%–45,83% | No |
| [17013](seme3/esito.json) | V | 41 | 18 | 37 | 50 | 52,08% | 43,23%–61,46% | Sì |

| Seme | Ruolo | Minimo di P | Intervallo 95% | Include 50% | Entrambi sopra 50% |
|---|---|---:|---:|---:|---:|
| 17011 | Primario | 43,75% | 33,85%–48,96% | No | No |
| 17012 | Prima replica | 44,79% | 36,98%–50,00% | Sì | No |
| 17013 | Seconda replica | 38,02% | 30,21%–45,83% | No | No |

Gli intervalli sono descrittivi. Si ricampionano 24 famiglie con reinserimento per 10.000 volte, a coppie intatte e con le stesse estrazioni per i confronti. In ciascuna estrazione si ricalcola il minimo. Per la primaria entrambi gli intervalli individuali includono il pareggio. L'intervallo del minimo resta sotto il 50% perché in ogni replica conta il punteggio più basso e l'avversario corrispondente può cambiare. La candidatura usa i due punteggi osservati.

Contro C, P rimane sotto il 50% in tutte le prove. Contro V supera il 50% solo con 17013, proprio il seme con il punteggio più basso contro C. Il vantaggio simultaneo cercato non si è verificato. Le 576 partite ripetono lo stesso calendario e non sono 576 osservazioni indipendenti. Le famiglie erano note e le radici nuove. La prova non misura la generalizzazione a famiglie inedite o la forza a parità di tempo.

## 4. Integrità della prova

La campagna ha completato il piano in **39 minuti e 57,766 secondi** sui 120 minuti disponibili. Un solo avvio, nessuna pausa e nessuna vittoria tecnica. Il banco ha verificato dodici partite e dodici ricerche simultanee con 180 riassegnazioni per seme. Nessuna riserva necessaria. Tutti i modelli esportati hanno riprodotto esattamente i punteggi interi C++20 sulle 5.108 posizioni controllate per modello e seme.

[Estrazione e scarti](DATI.md) · [Obiettivi e parità](RETI.md) · [Calendario pilota](CALENDARIO.md) · [Riscontro indipendente](riscontro.json) · [Ricalcolo da copia pulita](offline.log)
