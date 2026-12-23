# Chess Engine

Motore di scacchi classici in C++20 per Windows x64, con protocollo UCI e generatore di mosse legali. La ricerca usa alpha-beta come impostazione predefinita. L'opzione [SearchMode](ricerca/README.md#modalità-di-ricerca-uci) permette di selezionare anche PVS, Soglia e la variante sperimentale SogliaU3. Lo [stato del progetto](ricerca/STATO.md) riporta i risultati delle verifiche.

## Compilazione e prova

Dal primo clone, aprire PowerShell nella radice del repository. Node.js 24 serve ai test. Lo script di compilazione prepara Clang, LLD, CMake e Ninja in `ricerca/.tools` al primo avvio. Il ripristino delle dipendenze e il primo download degli strumenti richiedono una connessione.

```powershell
npm.cmd --prefix .\laboratorio\tattica ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE) { throw 'Ripristino delle dipendenze fallito' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1
if ($LASTEXITCODE) { throw 'Compilazione fallita' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1
```

Il binario risultante è `ricerca/build/motore.exe`. Può essere caricato in una GUI compatibile con UCI oppure avviato da PowerShell. Una breve sessione di prova usa i comandi seguenti, uno per riga.

```text
uci
isready
position startpos
go depth 4
```

Attendere la risposta `bestmove` prima di inviare `quit`.

## Materiale del progetto

- [Documentazione del motore](ricerca/README.md) e [sorgenti](ricerca/src)
- [Test automatici](ricerca/tests) e [registri delle prove](ricerca/runs)
- [Rapporto del laboratorio](laboratorio/RAPPORTO.md) e [piano di ricerca](PROMPT_ALGORITMO.md)

Il repository conserva i sorgenti e i risultati sperimentali. Gli eseguibili, gli archivi di consegna e gli strumenti di compilazione rimangono locali.
