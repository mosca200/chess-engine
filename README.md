# Chess Engine

Motore UCI di scacchi classici in C++20 per Windows x64. Usa una CPU locale, un thread di calcolo e una tabella delle trasposizioni da 120 MiB. Per giocare basta `ricerca/build/motore.exe` con una GUI UCI.

[Stato del progetto](ricerca/STATO.md) · [Guida e protocollo](ricerca/README.md) · [Rapporto R01](ricerca/runs/20261224T104958708Z-R01/RAPPORTO.md)

## Compilazione e prova

Da un clone con la cronologia Git aprire PowerShell nella radice del repository. Node.js 24 serve alla build, ai controlli e agli strumenti di ricerca. Il primo ripristino delle dipendenze e della toolchain richiede una connessione. I percorsi possono contenere spazi.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Ripristino delle dipendenze fallito' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
```

La build Release prepara Clang, LLD, CMake e Ninja in `ricerca/.tools`. Dopo una modifica, ricompilare. La suite rifiuta input o binari diversi da quelli registrati e crea una nuova cartella in `ricerca/runs`.

## Giocare

Avviare `.\ricerca\build\motore.exe` e inviare queste righe in ordine, aspettando `uciok` e `readyok` dopo i primi due comandi.

```text
uci
isready
position startpos
go depth 4
```

Dopo `bestmove b1c3` si può inviare `quit`. [Opzioni effettive](ricerca/README.md#modalità-di-ricerca-uci) disponibili con `setoption name … value …`.

| Opzione | Impostazione iniziale | Altri valori |
|---|---|---|
| SearchMode | AlphaBeta | PVS, Soglia, SogliaU3, SogliaConferma |
| TraceQuestions | false | true |
| ReuseDefense | false | true, solo in PVS e SogliaConferma a d4 |
| ProfileSearch | Off | Summary, Detail |

## Mappa del repository

- [Posizione e regole](ricerca/src/position), [approfondimento iterativo](ricerca/src/search.cpp), [politiche, verifiche e ricerca locale](ricerca/src/engine), [sessione UCI](ricerca/src/uci).
- [Prove del motore](ricerca/tests) e [provenienza della build](ricerca/build-tools). Il motore non carica librerie scacchistiche esterne.
- [Banco attivo](ricerca/banco) per acquisire, confrontare e ricostruire risultati. [Comandi e dati](ricerca/README.md#banco-di-ricerca).
- [Archivio](ricerca/archivio) per il ripristino del riferimento e il controllo delle cinque campagne storiche. `misure`, `ordine`, `replica` e `difese` conservano gli strumenti precedenti.
- [Laboratorio storico](laboratorio/RAPPORTO.md) e [piano originale](PROMPT_ALGORITMO.md).

Dopo il ripristino delle dipendenze, questi comandi controllano la prova pubblicata e gli archivi senza avviare il motore.

```powershell
node .\ricerca\banco\prova.mjs verifica 20261224T104958708Z-R01/finale
node .\ricerca\archivio\verifica.mjs
```
