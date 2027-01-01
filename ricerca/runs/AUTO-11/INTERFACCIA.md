# AUTO-11 · Uso e formato di scambio

[Piano](PIANO.md) · [Codice](../../auto11) · [Configurazione](../../auto11/config.json) · [Generatore](POLITICHE.md) · [Selezione](SELEZIONE.md)

## Comando unico

Dalla radice del ramo sperimentale, con Node 24.19.0 e chess.js 1.4.0 installato in `laboratorio/tattica/node_modules`. Il gioco usa Windows, gli eseguibili C++20 `ricerca/build/C.exe` e `ricerca/build/motore.exe` e i pesi di [C](../P03-01/C.pesi). Per il controllo storico prima della campagna ufficiale serve anche `ricerca/build/interprete.exe` di AUTO-08. Le impronte sono nel [piano](piano.json). Nessun interprete esterno sceglie le strategie.

```powershell
node ricerca/auto11/avvia.mjs
```

Questo comando avvia o riprende la sessione ufficiale con il piano già registrato. A consegna conclusa legge l’esito esistente. Una seconda istanza non può occupare la sessione. L’area di lavoro è `%TEMP%\Andrea-AUTO-11-v1\sessione`. Un’interruzione controllata con Ctrl+C chiude il turno e salva il parziale. Alla ripresa si convalidano configurazione, cronometro, fonti, crediti e scelte salvate. Prima di iniziare una nuova generazione il programma rilegge e verifica i risultati precedenti. Un errore tecnico conserva la diagnosi e non assegna punti.

Al limite si salva il parziale senza ulteriore avvio. Solo dopo un’autorizzazione separata per altro tempo il comando è `node ricerca/auto11/avvia.mjs riprendi`. Il limite della campagna qui documentata è di due ore.

## Configurazione riutilizzabile

Per un ciclo separato passare `--config percorso.json` allo stesso comando. Il file è UTF-8. Versione 1, modello ANDREA03 a prezzo 32 con percorso relativo a `ricerca/`, seme della procedura e seme delle aperture interi da 0 a 4.294.967.295. Per esempio, un profilo diverso da quello della prova può avere questa forma.

```json
{
  "versione": 1,
  "iniziale": "runs/AUTO-03/modello.txt",
  "seme": 701,
  "semeAperture": 21061
}
```

Il modello iniziale prende il ruolo di A sia per generare sia come avversario. Con lo stesso percorso e gli stessi semi la sessione e l’archivio `ricerca/runs/EV-<identificativo>` sono gli stessi. Il programma stampa il percorso e verifica l’impronta del modello. Un profilo esterno non crea commit, non usa la sessione ufficiale e non può specificarne la configurazione identica. Il componente [ciclo](../../auto11/ciclo.mjs) riceve cartelle, piano, aperture, vettori, orologio e funzioni di registrazione. Il [collaudo minimo](../../auto11/minimo.mjs) mostra come chiamarlo in isolamento.

## Esportazione

Il file `finalisti.json` è scritto atomicamente solo dopo la terza selezione e i controlli di integrità. Tutti i campi `percorso` sono relativi alla cartella contenente il file, con separatore `/`. Le impronte SHA-256 sono esadecimali minuscole. I file ANDREA03 sono in UTF-8 con LF e a capo finale.

| Campo | Significato |
|---|---|
| `schema`, `versione`, `stato`, `ambito` | `andrea.auto11.finalisti`, 1, `completo`, `sviluppo` per il ciclo reale |
| `piano`, `semi` | Percorso e impronta del piano, semi base e derivati |
| `A`, `C`, `motore` | Modello iniziale, PVS a quota fissa e pesi, base e impronte degli eseguibili |
| `ingressi` | Percorso e SHA-256 del JSON gzip di vettori x, numero, ordine e codifica delle azioni |
| `finalisti.E`, `finalisti.R` | Ciascuno ha `id`, `percorso`, `sha256`, `firma`, `conteggi`, `genitore`, `seme`, `tentativo`, `modifiche`, `distanze` |
| `percorsoSelezione` | Le tre vittorie del percorso con riferimenti e impronte delle classifiche, anche quando il vincitore rimane lo stesso |
| `genealogia` | Sequenza dei modelli da A al finalista attraverso le sole mutazioni che lo hanno prodotto |

La [firma](POLITICHE.md) è lo SHA-256 dei 21.320 byte delle azioni. Prima di caricare un finalista, controllare schema, versione, stato, ambito e impronta del modello. Per caricarlo si usano `motore.exe --weights C.pesi --allocate <file>` e la stessa interfaccia di credito di AUTO-03. I due percorsi possono restituire lo stesso modello.

## Ricalcolo senza motori

```powershell
node ricerca/auto11/avvia.mjs verifica
```

Per i profili esterni aggiungere la stessa opzione `--config percorso.json`. La verifica rilegge i dati, rigenera i figli dai semi, rigioca le partite archiviate, ricalcola selezioni ed esportazione e le confronta con i file. Il primo passaggio usa le 5.330 righe di studio per il filtro. I punti derivano solo dai risultati dei registri. La verifica non lancia nuove partite.
