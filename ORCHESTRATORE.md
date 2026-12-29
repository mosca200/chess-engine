# P01-03 · Evitare controlli di legalità ridondanti

**Incarico attivo `P01-03` · Sei lo sviluppatore.** Implementa in C++20 una sola ottimizzazione di [Board::legal()](ricerca/src/position/legal.cpp), dimostrane la correttezza e misura il tempo di ricerca. Pubblica la consegna e fermati per il riesame. Lascia all’orchestratore questo file, l’integrazione in `main` e la decisione finale.

## Obiettivo e riferimento

Per ogni mossa candidata ordinaria, `safe(from, to)` modifica temporaneamente la scacchiera, controlla gli attacchi al re e ripristina le case. Evita questa operazione nei soli casi in cui puoi dimostrare che il re rimane al sicuro. Conserva l’intera sequenza di mosse, comprese le precedenze a pari merito.

L’orchestratore ha approvato [P01-02](ricerca/runs/20261229T155812764Z-P01-02/RAPPORTO.md). Congela come `old` il commit [4af6f52](https://github.com/mosca200/chess-engine/commit/4af6f52a152958d07d2e0c7d685eb5a3f60ad9b0) e ricompilalo in una copia separata. Il suo `motore.exe` Release deve avere SHA-256 `fe6acb956923868ed1b8f8cdda9bd40b9e1bd0d70acb4d81310ee8548a6da7a8`. Conserva gli eseguibili separati.

## Prima della modifica

1. Controlla `git status -sb`, aggiorna i riferimenti da GitHub e leggi `git show origin/main:ORCHESTRATORE.md`, [stato](ricerca/STATO.md) e [guida](ricerca/README.md). Preserva il lavoro locale. Crea `esperimenti/p01-03` dal commit del mandato su `origin/main`.
2. Registra prima del codice il nuovo piano `ricerca/banco/piani/p01-03.json`. Copia [p01-01.json](ricerca/banco/piani/p01-01.json) cambiando solo `title` in `P01-03`, `reference.commit` in `4af6f52a152958d07d2e0c7d685eb5a3f60ad9b0`, `reference.sha256` nell’impronta indicata sopra e `time.seed` in `51003`. Conserva ordine delle chiavi e margine zero. Ho verificato il calendario in memoria. Il valore atteso di `calendar.sha256` è `5a78a19c4b1eef0bad3abf5f87fa686258582a565aa0c879c5a346ff20e3b1bf`.
3. Aggiungi test attivi in Release ed eseguili sulla base prima di intervenire sul motore. Confronta le liste complete in ordine originale contro `regole --sequenza` del riferimento e, su copie, gli insiemi delle mosse e le catture contro chess.js 1.4.0. Usa le posizioni sotto e le corrispondenti posizioni a colori scambiati, riflettendo i ranghi e adattando tratto, diritti e casa en passant. Ho verificato tutti i 14 insiemi sui due generatori.

| FEN | Controllo mirato |
|---|---|
| `k3r3/8/3p4/4P3/8/8/8/4K3 w - - 0 1` | Il pedone inchiodato può avanzare con `e5e6`. La cattura `e5d6` è illegale. |
| `3b1r1k/4P3/8/8/7K/8/8/8 w - - 0 1` | Il pedone promuove solo catturando in d8, con tutte e quattro le scelte. |
| `k7/8/8/r4pPK/8/8/8/8 w - f6 0 2` | `g5f6` scoprirebbe la torre lungo la quinta traversa. |
| `k7/8/8/r3PpPK/8/8/8/8 w - f6 0 2` | Con il pedone in e5, `g5f6` è legale. |
| `k3r3/8/8/8/7b/8/4RN2/4K3 w - - 0 1` | Due inchiodature. Nessuna mossa del cavallo, la torre può restare sulla colonna e catturare in e8. |
| `k7/8/8/8/1b6/8/8/4K2R w K - 0 1` | Re in scacco, niente arrocco o mosse della torre. |
| `k7/8/8/4PpP1/8/8/8/4K3 w - f6 0 2` | Entrambe le catture en passant in f6 sono legali. |

## Intervento e controlli

- Limita il cambiamento di produzione a `Board::legal()` e agli ausili locali in `ricerca/src/position/legal.cpp`. Fuori scacco, per una mossa ordinaria di un pezzo diverso dal re, la destinazione resta occupata dal pezzo mosso. Dimostra quando liberare la casa di partenza non può aprire una linea d’attacco al re. Riusa la conclusione nella singola generazione. Nessuno stato persistente o condiviso.
- Mantieni il percorso completo per le evasioni, il re, l’arrocco, l’en passant, le possibili inchiodature e i casi incerti. Un pezzo inchiodato può avere mosse legali. Conserva `safe`, `attacked`, `hasLegalEp`, storia, valutazione, ricerca, quiescenza, ordinamento e opzioni UCI. Isola il cambiamento di produzione in un commit.
- Ripeti i test mirati e la suite con `ricerca/compila.ps1` e `ricerca/verifica.ps1 -Id <suite>`. Esigi uscita zero, 17 perft, 3.072 ripristini, 92/92 risposte UCI e zero divergenze sui 1.622 casi e 51.636 coppie make/undo di P01-02. Mantieni intatti [attesi congelati](ricerca/tests/sequenza/attesi.jsonl.gz), controlli esistenti, banco, vecchi piani e archivi. Prima di misurare risolvi ogni scarto o documenta il caso minimo e fermati.

## Misura e decisione

Usa un nuovo ID e sorgenti puliti. Congela i due binari distinti con la suite del candidato e controlla il calendario. Esegui una sola acquisizione completa dalla radice.

```text
node ricerca/banco/prova.mjs congela <id>/confronto ricerca/banco/piani/p01-03.json confronto <suite> <old> <new>
node ricerca/banco/prova.mjs esegui <id>/confronto
node ricerca/banco/prova.mjs rapporto <id>/confronto
node ricerca/banco/prova.mjs verifica <id>/confronto
```

- **Equivalenza obbligatoria.** 320 FEN a profondità 4, sette configurazioni, 2.240 coppie, 8.960 livelli per binario, 28 tracce, 290 confronti di confine e due rifiuti di `go mate 1` con ripartenza valida. Escludi dal confronto solo `time`, `peakbytes` e `ns`. Alla prima divergenza conserva il caso e interrompi. Conserva ogni tentativo. Riparti soltanto per un guasto tecnico documentato con un nuovo ID.
- **Tempi appaiati.** Stessa macchina, un thread per motore, TT da 120 MiB, una ricerca attiva alla volta. PVS e SogliaConferma senza riuso, tracce o profilo. Otto riscaldamenti esclusi, poi 5.120 misure su quattro giri bilanciati. Includi ogni replica, senza tarature dopo la misura.
- **Soglia di ammissione.** Per ciascun metodo richiedo `Δ = 100 × (Σ ns_new − Σ ns_old) / Σ ns_old ≤ −3%` e limite superiore dell’IC 95% strettamente sotto zero, prima degli arrotondamenti. Usa 10.000 ricampionamenti appaiati per ID, giri uniti, seme `123456789`, estrazioni comuni. Riporta anche mediane, p95, differenze per giro, segni per FEN, nodi, qnodes e picco di memoria. Questo esperimento misura il costo della ricerca. Nessuna stima Elo.

## Consegna

Aggiorna guida e stato. In `ricerca/runs/` conserva suite, registri di build, manifesto, grezzi, sigilli, derivati e un rapporto con dimostrazione di correttezza, comandi, ambiente, hash, risultati e limiti. Verifica la ricostruzione senza eseguibili. Pubblica anche gli esiti negativi o inconcludenti su **`origin/esperimenti/p01-03`**, senza forzare. Verifica l’hash remoto, restituisci all’utente il link al commit e i risultati per entrambi i metodi. **Fermati per il riesame.**
