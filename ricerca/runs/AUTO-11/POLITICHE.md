# AUTO-11 · Politiche, mutazioni e filtro

[Generatore](../../auto11/politiche.mjs) · [Test](../../auto11/politiche.test.mjs) · [Modello iniziale A](../AUTO-03/modello.txt) · [Segnali e scelta](../AUTO-03/MODELLO.md) · [Allocatore C++20](../../src/engine/allocation.cpp)

## Ingressi e firma

La funzione `studio()` verifica l’impronta dell’[archivio di sviluppo](../AUTO-03/sviluppo/confronti.json.gz) e ne proietta i soli vettori `x` utili delle righe con `validazione === false`. Si contano 5.920 storie di studio e 5.330 punti utili. Si mantengono ordine e ripetizioni. La proiezione esclude esiti, bersagli e ingressi di validazione.

Ogni modello produce **21.320 azioni**. Per ciascun vettore, nell’ordine dell’archivio, si registrano le decisioni a credito 0, T, 2T e 3T, con T = 262.144 nodi. La funzione `firma(modello,input)` restituisce un buffer `azioni`, l’impronta SHA-256 `firma` dei suoi byte e la matrice `conteggi` di quattro righe per tre azioni. La posizione `4*i + f` del buffer contiene un singolo byte numerico, 0 per arresto, 1 per prosecuzione ordinaria o 2 per estensione, per l’ingresso e la fascia numerati da zero. L’impronta `sha256` della politica identifica invece il file di parametri.

La distanza è il numero di byte discordi fra due vettori. Per entrare nel gruppo una proposta deve differire **almeno nell’1%** delle azioni da ciascun riferimento, arrotondando il minimo all’intero superiore. Sul campione ufficiale servono almeno **214 differenze** rispetto ad A, al genitore, all’uscente quando presente e a ciascuna proposta già accettata nello stesso gruppo. Il filtro considera le azioni effettive della rete sul campione. Una firma diversa non garantisce mosse diverse in partita.

## Legge comune ai due percorsi

Il generatore conserva il formato ANDREA03 con 20 ingressi, 16 unità nascoste, 6 uscite e prezzo 32. Il testo canonico usa interi decimali separati da uno spazio, 16 righe di 27 parametri e una riga di 6 intercette dopo l’intestazione, con LF anche in fondo. Il lettore è quello di AUTO-03. Ogni tentativo parte da una copia integra del genitore e modifica dieci coefficienti distinti. Le coordinate `riga` e `colonna` sono a base zero dopo l’intestazione. Il registro conserva anche `prima` e `dopo`.

| Parametri nell’ordine di mutazione | Posizione | Numero | Modulo della variazione, estremi inclusi |
|---|---|---:|---:|
| Intercetta nascosta | Riga estratta fra 0 e 15, colonna 0 | 1 | 512–2.048 |
| Peso d’ingresso | Tre posizioni distinte nelle colonne 1–20 delle righe 0–15 | 3 | 2–8 |
| Peso del beneficio | Colonne 21 e 22 in ordine, una riga estratta per colonna | 2 | 2–6 |
| Peso del completamento | Riga estratta, poi colonna 23 o 24 | 1 | 32–128 |
| Peso del costo | Riga estratta, poi colonna 25 o 26 | 1 | 16–64 |
| Intercetta del beneficio | Riga 16, colonne 0 e 1 in ordine | 2 | 32.768–131.072 |

Per estrarre un indice fra 0 e `n-1` si calcola SHA-256 sui byte UTF-8 di `JSON.stringify(["AUTO-11/mutazione/v1",seme,genitore.sha256,id,tentativo,ordine])`. Si leggono i primi quattro byte come intero senza segno in ordine big-endian, lo si moltiplica per `n`, si divide per 2³² e si prende la parte intera. Il seme è un intero senza segno di 32 bit. Il tentativo parte da 1 per ciascun ID. L’ordine riparte da zero a ogni tentativo e cresce di uno dopo ogni indice. La durata delle partite e l’ordine dei processi non entrano nella sequenza.

Dopo la scelta della posizione si estrae prima il modulo crescente nell’intervallo indicato, poi il segno (0 negativo, 1 positivo). Per i pesi di ingresso si parte dalle 320 posizioni in ordine di riga e colonna e si toglie ogni posizione estratta dalla lista prima di scegliere la successiva. Se il passo supera i limiti del formato si inverte il segno. I limiti assoluti sono 8.192 × (1 + 20 × 128) per le intercette nascoste, 8.192 per i pesi e 8.192² per le intercette finali.

Il primo tentativo idoneo viene accettato. Il massimo è **48 tentativi per proposta**. All’esaurimento il generatore solleva un errore con `code = "ESAURITO"` e diagnosi JSON serializzabile in `diagnosi`, comprendente seme, genitore, soglia, proposte e scarti. Il chiamante può salvarla atomicamente e fermarsi. Nessun rilassamento automatico della soglia.

## Interfaccia e controllo col motore

Esempio sintetico dalla cartella `ricerca/`, in un modulo ECMAScript.

```js
import { iniziale, proponi, sintetici } from './auto11/politiche.mjs'

const input = sintetici()
const A = iniziale('runs/AUTO-03/modello.txt', input)
const gruppo = proponi({genitore:A, input, seme:0, ids:['U11','U12','U13','U14']})
const figlio = gruppo.proposte[0]
```

Per le generazioni successive, `genitore` è la politica completa da mutare. `escludi` è la lista delle ulteriori politiche di confronto, compresa A quando si muta l’uscente e compreso l’uscente quando si muta A. Il chiamante assegna gli ID ordinati e conserva il testo di ogni politica. Le proposte accettate contengono `id`, `genitore`, `seme`, `tentativo`, `modifiche`, `sha256`, `firma`, `conteggi`, `distanze` e `testo`. Gli scarti conservano gli stessi campi eccetto il testo, ricostruibile dalle modifiche. I primi tre campi di discendenza per A sono rispettivamente genitore nullo, seme nullo e tentativo zero.

Dopo la scrittura esatta di `figlio.testo`, `parita(file,figlio,input)` rilegge il modello, verifica impronta, firma e conteggi e passa quel file al binario con `--forecast`. Il confronto copre tutte le sei uscite intere e l’azione a 0, T−1, T, T+1, 2T−1, 2T, 2T+1, 3T−1, 3T, 3T+1, 4T e 64T. Per i dati di studio sono 63.960 righe per modello. La registrazione conserva le impronte delle richieste e delle risposte normalizzate a LF. Con quarto argomento `true` la funzione ricostruisce le impronte attese senza avviare alcun eseguibile.

Per ripetere i test con il binario disponibile, dalla radice del progetto.

```powershell
$env:ANDREA_AUTO11_UCI='1'
node --test ricerca/auto11/politiche.test.mjs
```

I test usano il modello iniziale e vettori artificiali. Comprendono sia il rifiuto di un clone esatto sia il caso di dieci differenze su 1.024 decisioni, appena sotto la soglia di undici. Una rete sintetica con scelta invariabile verifica la diagnosi dopo 48 rifiuti.
