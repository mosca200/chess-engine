# P04-06 · Ricalcolo della serie respinta

**La serie resta tecnicamente non valida.** Gli strumenti in questa cartella sono stati aggiunti dopo l’archiviazione dei [dati grezzi](https://github.com/mosca200/chess-engine/commit/bfd7382473dda500c048a60899df3f5f7e78bed8). Le regole di ammissione, il programma di misura e tutti i flussi originali restano quelli congelati.

Dalla radice del progetto, con le dipendenze descritte nei [comandi](../comandi.md), eseguire i comandi separatamente.

```powershell
node ricerca/duello/congela.mjs verifica
node ricerca/duello/riesame.mjs verifica
node ricerca/runs/P04-06/diagnosi/riscontro.mjs verifica
node ricerca/duello/impronte.mjs verifica
```

Il secondo comando **deve terminare con codice 1**. Riproduce il rifiuto del controllo preregistrato al primo timeout, quello dell’istanza 6. Il terzo deve terminare con codice 0 e dichiara invalida la serie. Riproduce il rifiuto separatamente per le istanze 6 e 7 e verifica tutti i risultati della diagnosi prodotti inizialmente con `node ricerca/runs/P04-06/diagnosi/riscontro.mjs salva`. Non avvia partite e non modifica i PGN.

- [Controlli](controlli.json). Per le sei istanze senza sforamenti si usa il replay originario delle mosse. Per le altre due si verificano l’avviso e lo stop supplementare prima di passare le restanti righe al lettore UCI, inclusa la risposta di Stockfish rimasta senza mossa nel PGN. Il confronto con calendario, log, eventi e orologi comprende tutte le 384 partite.
- [Tempi](tempi.json) e [interruzioni nei log](pause.json). Il confronto tra durata dichiarata e differenza degli estremi è separato dal calcolo della sovrapposizione. Sono conservati tutti gli scarti, inclusi i quattro di due secondi. Le marche dei log sono in ora locale UTC+1. Il monitor registra in UTC. Un intervallo senza messaggi non dimostra l’arresto di un processo.
- [Punteggi grezzi](grezzi.md) e [contatori di Andrea](nodi.md). Nessun esito escluso, corretto o sostituito. Il ricampionamento numerico applica il metodo preregistrato per documentare i dati raccolti. La regola statistica di decisione sulla forza è inapplicabile perché due partite sono terminate per tempo.
