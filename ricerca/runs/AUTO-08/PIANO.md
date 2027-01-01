# AUTO-08 · Piano prima delle misure

Andrea sceglie in base ai punti in partita. La domanda primaria è se la strategia selezionata mutando il vincitore (E) ottenga più del 50% contro quella selezionata con proposte sempre nuove (R). I confronti con C, A e S sono necessari per la candidatura. Si gioca una sola traiettoria per percorso, insufficiente per isolare l'effetto causale della mutazione.

Il [mandato](../../../ORCHESTRATORE.md) è quello di `e9b3767`. Il ramo isolato incorpora AUTO-07 a `492be8f`. Il [piano macchina](piano.json) lega le impronte del codice, dei binari, del modello A, dell'interprete e dei pesi congelati alle regole scritte qui e nei dettagli su [alberi](ALBERI.md), [aperture](APERTURE.md) e [turni](TURNI.md). I punteggi degli archivi precedenti non entrano nella generazione o nella selezione.

## Ordine vincolante

1. Prima del gioco si rigenerano i 23.680 casi di comportamento di studio, le esclusioni storiche, i quattro calendari e tutte le riserve. Si registrano in Git prima di aprire la prima generazione. I semi sono 18061 per il libro, 18011 per il gruppo comune, 18022 e 18023 per E, 18032 e 18033 per R. Nessun tentativo supplementare in base ai risultati.
2. In ogni generazione si applicano le sostituzioni previste e si congelano in Git popolazioni, genealogia, differenze sul campione, incontri e colori. Ogni strategia gioca contro C prima con il Bianco sulle 24 radici nell'ordine fissato, poi con il Nero sulle stesse radici. Una vittoria vale un punto, una patta mezzo. La prima generazione comune parte da A e quattro proposte nuove. Nelle altre due, in ordine E e R, il vincitore del proprio gruppo precede le sue quattro alternative. Una volta per strategia e per colore anche quando il medesimo albero compare nei due gruppi. Le fonti dei riusi sono esplicite.
3. In ciascun gruppo vince il massimo dei punti su 48 partite della sola generazione. A pari punti resta il genitore se è tra i migliori, altrimenti si preferiscono meno nodi di decisione e poi l'ordine di ammissione. Si registrano risultati e scelte in Git prima di generare le alternative successive. Massimo 1.200 partite di studio. Si congelano entrambi i finalisti con la terza decisione, prima di aprire la finale.
4. Si gioca E contro C, A, S e R in quest'ordine, su 48 radici con il Bianco e le stesse 48 con il Nero, massimo 384 partite. Se l'avversario coincide con E il confronto manca e la candidatura decade. In caso di avversari uguali si assegna a entrambi il confronto effettivo con il primo, senza altre partite. L'identità delle funzioni si verifica sulla partizione comune delle soglie.
5. Le 24 famiglie sono ordinate come stringhe e ricampionate 10.000 volte con [il generatore del banco](../../banco/piano.mjs), seme 18081. Ogni replica estrae con reinserimento 24 famiglie per tutti i confronti insieme, conservando entrambe le radici e i due colori. Si ordinano le percentuali su 96 e si riportano i ranghi 250 e 9.750, a partire da uno, con inclusione degli estremi nel controllo del 50%. Intervalli descrittivi. Nessun aggiustamento o soglia sugli intervalli.
6. Si conserva E soltanto come candidato da confermare se usa almeno due modalità in finale, supera 48 punti in ciascun confronto valido su quattro richiesti e i controlli non evidenziano anomalie. Niente Elo, modifiche del motore o conclusioni a tempo uguale. I costi riportano sia i nodi addebitati a ogni turno sia quelli eseguiti fisicamente una volta per fonte.

## Esecuzione e ripresa

Node 24.19.0 con la dipendenza chess.js del laboratorio. I percorsi seguenti sono relativi alla radice del repository. Nella copia di sviluppo servono i binari identici di AUTO-07 e l'interprete compilato come in ALBERI.md. Il congelamento iniziale di codice e piano precede il singolo comando di campagna.

```powershell
node ricerca/auto08/avvia.mjs
```

Il banco impiega 12 flussi con assegnazione immediata e due processi per flusso. Uno solo cerca alla volta per partita. Si registrano PID, orari, coda e intervalli monotoni di ricerca. La sovrapposizione conservativa deve raggiungere 12 ricerche. Ogni risposta validata si conserva con checksum, scrittura sincronizzata e rinomina con nuovi tentativi in caso di blocco temporaneo. I test sintetici coprono anche interruzione, ripresa in un'altra cartella, errori di protocollo, parità, credito e cambi di modalità. Vedi [registro](test.log).

Il limite cumulativo di 7.200 secondi comprende ricostruzione delle esclusioni, generazione, calcolo, selezione, registrazioni e partite. Sviluppo, compilazione, pause e redazione sono esterni. Si smette di avviare ricerche con 30 secondi di margine per salvare lo stato. Lo stato locale risiede in `%TEMP%\Andrea-AUTO-08-v1\sessione`. Ctrl+C o un file `ARRESTA` nella sessione chiedono una pausa. Rimosso il segnale, lo stesso comando riprende dalla cronologia verificata. Se il limite è raggiunto il comando ordinario rimane bloccato. Solo con nuova autorizzazione si può usare `node ricerca/auto08/avvia.mjs riprendi`. Nessun riavvio automatico o verdetto per fasi incomplete.

## Controllo dell'archivio concluso

```powershell
node ricerca/auto08/avvia.mjs verifica
```

Il ricalcolo separato dalla campagna si esegue senza motori, compilatore o accesso alla rete. Rigenera campione, calendari, alberi e decisioni. Per ogni partita ricostruisce da capo cronologia, FEN, foglie, interventi di A, saldi, esito e PGN. Verifica fonti, concorrenza, spese, punteggi e intervalli contro l'archivio. A consegna sigillata controlla anche il manifesto SHA-256.
