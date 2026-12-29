# Riproduzione di P02-07

Dalla radice del ramo sperimentale, con Node 24.19 e chess.js del lockfile in `laboratorio/tattica`. Per una nuova copia installare la dipendenza con `npm ci --prefix laboratorio/tattica --ignore-scripts` o copiare il modulo verificato. Il ricalcolo usa solo file del progetto e il modulo. Non avvia motori, arbitri o connessioni.

```powershell
node --test ricerca/scudo/aperture.test.mjs ricerca/scudo/statistiche.test.mjs
node ricerca/scudo/congela.mjs verifica
node ricerca/scudo/costo.mjs verifica
```

Per una serie completata aggiungere `node ricerca/scudo/pilota.mjs verifica`. Per gli hash finali eseguire `node ricerca/scudo/impronte.mjs verifica`. Gli script rifiutano dati discordanti. Il replay convalida i tempi registrati e ricalcola i totali, senza tentare di riprodurre le durate fisiche.

## Acquisizione originale su Windows

Copia pulita dal mandato indicato in [piano.json](piano.json), sul ramo `esperimenti/p02-07`. Le impronte di stabile, candidato e fastchess sono nel piano. La stabile installata coincide con la Release richiesta di 5fc9244. fastchess v1.8.3-alpha proviene dagli strumenti già verificati per P04-05. Nella directory locale ignorata `ricerca/.tools` i nomi sono `riferimento.exe`, `candidato.exe` e `fastchess.exe`. Nessun binario in Git.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\compila.ps1 -Strumenti $strumenti
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\ricerca\verifica.ps1 -Id P02-07-suite -Strumenti $strumenti
```

`$strumenti` è il percorso locale della toolchain esistente, omesso dai log. La provenienza è in [suite/build.json](suite/build.json). La cartella della suite è stata spostata qui come `suite`. L'eseguibile ottenuto è stato copiato come candidato, il campione P02-02 copiato integralmente. Verifiche SHA-256 prima e dopo l'acquisizione.

1. Commit di codice, test, ipotesi e metodi. Esecuzione di `node ricerca/scudo/congela.mjs congela` una sola volta e commit di calendari, libri, esclusioni, prova Benoni e impronte. Il piano identifica ciascun comando fastchess per argomenti e il seme di ciascuna istanza.
2. Verifica del carico iniziale con `node ricerca/scudo/carico.mjs`, poi `node ricerca/scudo/misure.mjs acquisisci` e `node ricerca/scudo/costo.mjs salva`. Le quattro ricerche iniziali di riscaldamento sono conservate nel flusso gzip ed escluse dai totali.
3. Decisione tecnica e commit prima del pilota. Solo in caso di ammissione, una sola esecuzione di `node ricerca/scudo/gioca.mjs acquisisci`. Ogni cartella locale `istanza-N` riceve tre copie esclusive e il proprio PGN. Avvii senza attese intermedie. La misura monotona va dal primo avvio all'ultima chiusura e si confronta con gli orari dei PGN. Il monitor campiona a intervalli di circa cinque secondi. Per i processi esterni salva soltanto indicatori aggregati.
4. Su quattro serie complete eseguire `node ricerca/scudo/pilota.mjs salva`. Pubblicare le evidenze anche in caso di arresto tecnico. Nessuna ripetizione delle acquisizioni.
