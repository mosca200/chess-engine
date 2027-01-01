# AUTO-11 · Calendario e regola di selezione

[Procedura](../../auto11/selezione.mjs) · [Test](../../auto11/selezione.test.mjs) · [Politiche](POLITICHE.md) · [Aperture](APERTURE.md)

## Partecipanti

La prima generazione produce da A quattro proposte, da `G11` a `G14`. La classifica è comune. Il vincitore entra in entrambi i percorsi alla seconda generazione.

In ciascuna delle due generazioni successive entrano il vincitore del rispettivo percorso e quattro proposte nuove. **Tutti ripartono da zero punti.** E usa il proprio vincitore come genitore delle mutazioni. R lo mantiene tra i concorrenti e genera le nuove proposte sempre da A. I nomi delle nuove proposte iniziano con la lettera del percorso, seguita dal numero della generazione e dal numero progressivo da 1 a 4. Ogni uscente conserva il nome e il modello originali. A e C sono i due avversari di riferimento e non partecipano alla classifica.

## Identità e ordine degli incontri

Il calendario usa per tutti i concorrenti le stesse 16 radici della generazione, due per ciascuna famiglia di studio. Per ogni candidato si percorrono le radici nell’ordine fissato contro A con il Bianco, poi contro A con il Nero. Si ripete contro C, prima con il Bianco e poi con il Nero. Si hanno quindi 32 partite contro A e 32 contro C.

L’ordine dei candidati è quello numerico in G1. Nelle generazioni successive si visita prima E, poi R, in ciascun caso iniziando dall’uscente e proseguendo in ordine numerico. La coppia `(fase, id)` identifica un incontro. La fase è `G1`, `G2` o `G3` e l’ID parte da 1 in ogni fase.

Per due modelli con lo stesso SHA-256 nella stessa generazione si gioca solo la serie del primo nome incontrato. La mappa `fonti` riporta per ogni candidato il nome sotto il quale si trovano le sue partite. Entrambi i percorsi ricevono il punteggio intero. Due copie dello stesso modello in uno stesso gruppo causano un errore. La firma di comportamento sul campione finito serve al filtro delle proposte. Da sola non permette di condividere le partite di due modelli con parametri diversi.

| Generazione | Candidati in classifica | Serie condivise obbligatorie | Partite da giocare al massimo |
|---|---:|---:|---:|
| G1 | 4 comuni | 4 | 256 |
| G2 | 5 per percorso | 1 | 576 |
| G3 | 5 per percorso | 0 | 640 |

Il vincolo di 1.536 partite scende così ad al più **1.472 incontri fisici**. In G3 la rivalutazione di uno stesso uscente in entrambi i percorsi risparmia ulteriori 64 partite. Si applica la stessa regola a eventuali altre identità fra percorsi. La condivisione di una serie è distinta dal riuso di una risposta del motore a parità di richiesta nei registri del banco.

## Punti e spareggio

Si ordinano i candidati per punti totali decrescenti contro A e C. Una vittoria vale un punto, una patta mezzo e una sconfitta zero. In caso di parità vince il valore esadecimale più piccolo dello SHA-256 dei byte UTF-8 prodotti da questa espressione JavaScript.

```js
JSON.stringify(['AUTO-11/spareggio/v1', seme, generazione, id])
```

Qui `seme` è il seme intero di spareggio del piano, `generazione` è il numero intero da 1 a 3 e `id` è il nome del candidato. Si usano 64 caratteri esadecimali minuscoli. In caso di identico SHA-256 si prende il nome minore in ordine lessicografico. L’ordine di arrivo delle partite, il numero di vittorie, i nodi e le differenze di comportamento non entrano nello spareggio.

## Interfaccia sincrona

- `gruppi(generazione, precedenti)` accetta `null` o il parametro omesso in G1, poi l’oggetto `vincitori` della generazione precedente. Ogni gruppo esplicita `ramo`, `genitore`, `uscente`, `nuove` e `candidati`.
- `fonti(elenco, sha256)` associa ogni candidato al primo nome del modello identico. `elenco` è l’array di gruppi, `sha256` è l’oggetto delle impronte dei modelli indicizzato per nome.
- `programma(generazione, radici, elenco, sha256)` restituisce le righe da giocare. Per predisporre il calendario prima di conoscere i risultati si possono usare i segnaposti `E1` e `R1` per gli uscenti destinati a G2 e `E2` e `R2` per quelli destinati a G3. Il calendario effettivo si ricava dai vincitori registrati e dalle vere impronte, applicando la condivisione sopra descritta.
- `spareggio(seme, generazione, id)` restituisce la chiave esadecimale. Si può calcolare prima del primo incontro.
- `seleziona(generazione, radici, elenco, sha256, partite, seme)` rifiuta i segnaposti, i registri incompleti, gli ID duplicati, le righe difformi dal calendario e i risultati non validi. Restituisce `generazione`, `vincitori` con i nomi per E e R, `classifiche` con la classifica G oppure le due classifiche E e R, `partite` giocate, `condivise` valide per entrambi i percorsi e `fonti`. Ogni riga riporta `id`, `fonte`, `sha256`, `spareggio`, `n`, `vinte`, `patte`, `perse`, `punti` e il dettaglio `contro` per A e C.

Per il collaudo si possono usare radici ridotte. Il [banco](../../auto11/partite.mjs) richiede 16 radici per la campagna ufficiale. Dalla radice del progetto si eseguono i test con `node --test ricerca/auto11/selezione.test.mjs`. La simulazione di ripresa rigenera i modelli su ingressi sintetici, interrompe i registri durante G2 e inverte l’ordine delle dodici code alla ripresa. Confronta testi dei modelli, genealogie e classifiche con il ciclo continuo e verifica l’unicità di tutti gli ID.

La terza classifica conclude la selezione. I risultati sulle famiglie di studio descrivono il collaudo del componente. Non costituiscono una valutazione indipendente della forza dei finalisti.
