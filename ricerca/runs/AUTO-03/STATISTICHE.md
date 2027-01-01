# AUTO-03 · Punteggi e uso dei nodi

[Calcolo](../../auto03/statistiche.mjs) · [Test sintetici](../../auto03/statistiche.test.mjs) · [Aperture](APERTURE.md) · [Torneo](PARTITE.md)

## Contrasti e intervalli

Ogni confronto comprende 96 partite, 48 coppie a colori invertiti, otto partite per famiglia. La verifica richiede 192 ID consecutivi, quattro partite sulla stessa apertura per ciascuna delle 48 linee, colori invertiti in ciascuna coppia e nessun esito tecnico. A ottiene un punto per vittoria, mezzo per patta e zero per sconfitta. La misura primaria è il punteggio percentuale contro C. Il punteggio contro H misura il confronto con la regola di stabilità.

Si considerano le 12 famiglie in ordine alfabetico. Il [generatore Mulberry32](../../banco/piano.mjs), seme 13044, produce 10.000 repliche di 12 estrazioni uniformi con reinserimento. Ogni estrazione porta tutte le aperture della famiglia, con i due colori e i due avversari. Lo stesso sorteggio vale per entrambi i confronti. Per ogni confronto si ordinano le 10.000 percentuali e si prendono i ranghi 250 e 9.750, a partire da uno. Si indica se l'intervallo descrittivo al 95% comprende il 50%, estremi inclusi.

A è candidato a una futura conferma soltanto con **più di 48 punti in entrambi i confronti** e nessuna anomalia. Un errore di budget o un torneo incompleto impedisce di emettere un verdetto. I criteri non prevedono promozioni o stime Elo.

## Contabilità individuale

Si ricostruiscono conti separati da zero per ciascun colore in ciascuna partita. Le semimosse del libro non conferiscono credito. Per ogni turno proprio si aggiungono 262.144 nodi e si sottraggono tutte le visite effettive incluse quelle dell'iterazione interrotta. Per ogni prefisso il totale speso più il saldo deve uguagliare 262.144 per il numero dei turni propri. Il controllo si ripete sui registri dopo quello del banco.

- `risparmi` somma i nodi non spesi rispetto alla quota ordinaria nei turni sotto quota. Comprende anche eventuali interventi delle protezioni. `reinvestiti` somma i soli nodi spesi oltre quota. La differenza è `creditoInutilizzato`, somma dei saldi finali, inutilizzabili nelle partite successive.
- `arresti`, `ordinari` ed `estensioni` contano le azioni. `senzaPunto` è un sottoinsieme dei turni ordinari. `oltreQuota` conta quante estensioni hanno consumato effettivamente più di 262.144 nodi. `nodiPerTurno` divide tutte le visite per i turni fuori libro del singolo giocatore.
- In `uso.A` si ricalcola l'azione di H dai livelli UCI completati da A al primo punto utile, con il medesimo credito pregresso di A. `decisioni` contiene le azioni effettive per riga e le azioni di H per colonna, nell'ordine arresto, ordinaria, estensione. `percentualeDiversaH` divide le differenze per tutti i turni di A. `percentualeDiversaAlPunto` le divide per i soli turni in cui esiste una decisione. L'assenza del punto conserva l'azione ordinaria per entrambi.
- I dati di `uso` sono disponibili sul torneo completo e separatamente per serie. Nelle matrici di C e H la stessa procedura usa i rispettivi prefissi e saldi. Non si presume che A e H abbiano percorso le stesse storie nelle partite.

## Esempi di trasferimento

Per spiegare il trasferimento si attribuiscono i nodi spesi oltre quota al risparmio disponibile più antico dello stesso giocatore nella stessa partita, fino a esaurirlo, poi al successivo. Questa convenzione contabile non modifica la politica. Il programma cerca un'estensione di A a vittoria, sconfitta e patta, se presente. Preferisce un cambiamento di mossa tra l'ultimo livello completato entro 262.144 nodi e l'ultimo effettivo, poi una decisione diversa da H. A parità sceglie la prima per ID e semimossa. L'esito della partita non dimostra l'effetto causale della scelta su quel turno.
