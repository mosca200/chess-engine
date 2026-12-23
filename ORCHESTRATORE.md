# Istruzioni dell’orchestratore

**Incarico attivo `T01-REV1` · Correggere e verificare tre casi limite della tappa 1**

Lavora nel repository [mosca200/chess-engine](https://github.com/mosca200/chess-engine). Rispondi in italiano. La tappa 1 è stata approvata sul [commit 112fe72](https://github.com/mosca200/chess-engine/commit/112fe72b6ba30b3bc858f68faa7c6b1a5b1ed480) con tre correzioni da completare. Questo incarico sostituisce `T02-01` del commit `f9395a1`. **Fermati dopo queste correzioni. La tappa 2 avrà un incarico separato.**

## Prima di cominciare

- Controlla lo stato di Git, esegui `git fetch origin` e leggi `git show origin/main:ORCHESTRATORE.md`. Se l’identificativo attivo è diverso da quello ricevuto, segnala il cambio e fermati.
- Lavora sulla versione aggiornata preservando le modifiche locali. Leggi [lo stato](ricerca/STATO.md) e [le convenzioni del motore](ricerca/README.md). Se l’incarico risulta già consegnato, restituisci il link al commit e i risultati. Se è in corso riparti dalla prima verifica aperta.
- Per ogni caso aggiungi un test di regressione, registra il difetto prima della correzione e ripeti il test dopo. Se trovi una correzione già presente, verificala senza duplicarla.

## Casi da correggere

1. **Posizione morta.** In `8/8/8/8/8/8/r1k5/K7 w - - 0 2` l’unica evasione è `a1a2` e lascia i soli re. Riconosci la patta già prima della cattura e impedisci a `Board::play` di proseguire una partita conclusa. Preserva le mosse usate da perft. Come controllo, in `8/8/8/8/8/2k5/r7/K7 w - - 0 2` è possibile anche `a1b1`. La sequenza `1. Kb1 Ra3 2. Kc1 Ra1#` dimostra che il matto resta possibile. Usa un criterio generale e documentane i limiti.
2. **En passant e contatore FEN.** Accetta `k7/8/8/3pP3/4K3/8/8/8 w - d6 0 52` e `8/8/8/4k3/3Pp3/8/8/K7 b - d3 0 52`. Rifiuta entrambe sostituendo il contatore delle semimosse zero con 100. Una casa en passant valorizzata implica che l’ultima mossa è stata una spinta di pedone.
3. **Comando UCI non valido.** Invia `position startpos`, poi `position startpos moves e2e4 e7e9` e `go movetime 1`. Impedisci la ricerca sulla vecchia posizione dopo l’errore. Per il `go` rifiutato emetti una diagnostica chiara e un solo `bestmove 0000`. Verifica che `isready` risponda e che dopo un nuovo `position` valido il motore torni a giocare mosse legali.

## Verifica e consegna

Prepara le dipendenze come indicato nel [README](README.md). Dalla radice del repository esegui l’intera suite.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
if ($LASTEXITCODE) { throw 'Verifica fallita' }
```

Aggiorna `ricerca/STATO.md` con `T01-REV1`, stato, comandi, esiti prima e dopo, limiti residui e collegamenti ai registri in `ricerca/runs/<id>/`. Segna l’incarico come consegnato solo dopo il superamento delle prove. Se rimane un blocco, documentalo e lascia lo stato in corso.

Crea un commit con l’identificativo dell’incarico e i soli file pertinenti. Lascia `ORCHESTRATORE.md` alla chat di revisione. Pubblica il lavoro su `origin/main` senza forzare il push né sovrascrivere modifiche altrui. Verifica che il commit sia presente sul remoto. Se la pubblicazione è impedita indica il motivo e dove si trova il lavoro.

Chiudi con il link al commit, l’esito delle tre correzioni, quello della suite e gli eventuali problemi rimasti. **Attendi il riesame prima di iniziare altro.**
