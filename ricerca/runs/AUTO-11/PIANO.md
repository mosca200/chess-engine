# AUTO-11 · Piano di sviluppo e collaudo

[Mandato](../../../incarichi/AUTO-11.md) · [Procedura](../../auto11/ciclo.mjs) · [Generatore](POLITICHE.md) · [Aperture](APERTURE.md) · [Selezione](SELEZIONE.md) · [Interfaccia](INTERFACCIA.md)

Il ciclo deve produrre due file ANDREA03 riutilizzabili partendo da un modello e un seme. Le partite servono a sviluppare e collaudare la selezione. Tutte le aperture appartengono allo studio. **Nessuna prova finale sui vincitori**, promozione o conclusione sulla forza fuori campione.

## Base e congelamento

- Il commit `db5c8b54ea172ffdc9fd6d28df412a484c81083c` introduce il mandato su main. Il ramo sperimentale incorpora la consegna verificata [AUTO-10](../AUTO-10/RAPPORTO.md) a `a7a0235e46c5f68e4c0c015c9354268abd7ecb74` con il merge isolato `91411535707ecb299fc714b3ab08f5a537b5f85a`. Sono stati verificati rapporto, manifesto, piano e completamento delle 1.440 partite precedenti. Il mandato resta invariato.
- Si registrano in Git codice, [configurazione](../../auto11/config.json), test e regole. Il [piano macchina](piano.json) registra impronte, revisioni e semi. Il seme base 21011 genera un intero per ciascuna chiave G1, E2, R2, E3, R3 e spareggio, leggendo le prime otto cifre esadecimali dello SHA-256 di `JSON.stringify(["AUTO-11/semi/v1",seme,chiave])`. Il seme delle aperture è 21061.
- [Titolari e riserve](aperture.json) e [calendario completo con le caselle dei vincitori](calendario.json) sono registrati prima delle misure. Il calendario fissa l’ordine di ogni incontro anche quando i nomi dipendono dai risultati della generazione precedente. Ogni generazione sostituisce le caselle, tiene la prima occorrenza per modello identico e verifica l’ordine. Le riserve rimangono escluse dal punteggio. Nessuna sostituzione in base agli esiti.
- A cronometro avviato si ricostruiscono aperture e ordine, si estraggono i soli 5.330 ingressi utili di studio e si verifica il modello iniziale. Si registrano in Git proposte, modifiche, scarti, controlli C++20 e calendario concreto prima di ciascuna generazione. A ogni chiusura si registrano partite e classifiche prima delle mutazioni successive. Il filtro richiede almeno 214 azioni diverse su 21.320 per ogni confronto richiesto. Sono ammessi 48 tentativi per proposta. Se il filtro si esaurisce, il programma salva la diagnosi e si ferma.
- G1 ha quattro proposte comuni. G2 e G3 hanno cinque concorrenti per percorso, compreso l’uscente rivalutato da zero. E muta l’uscente, R muta A. Ogni concorrente gioca 64 partite su 16 radici contro A e C a colori invertiti. La somma dei punti decide la classifica, seguita dallo spareggio SHA-256 crescente e infine dal nome crescente. A parità di modello gli incontri sono giocati una volta sola. Il limite di 1.536 partite comprende i due posti dell’uscente comune in G2. Dopo questa condivisione si arriva al massimo a 1.472 partite fisiche.

## Gioco, conti e arresto

Il banco di AUTO-10 conserva PVS, segnali, pesi C, un thread, TT da 120 MiB reinizializzata, ponder spento e un solo albero per turno. I candidati e A usano lo stesso binario con `--allocate` e prezzo 32. C ha il limite ordinario. La soglia è il primo livello completo da 65.536 nodi inclusi a meno di T = 262.144 e profondità inferiore a 128. Senza livello utile si prosegue con il limite ordinario. Estensione a 2T solo con almeno T pregresso. A ogni turno fuori libro il saldo individuale deve restare non negativo e pari a T per i turni propri meno i nodi effettivi.

Ogni generazione usa 12 partite simultanee e riassegna immediatamente il flusso libero finché c’è coda. La coppia (generazione, ID) identifica una partita. Il riuso verifica storia, FEN, modello e impronta della politica, modalità, opzioni, credito, peso, binario e comando. Si attende la conferma della fonte prima del riuso. Anche i turni riusati sono addebitati. La coerenza di mosse, livelli e nodi è controllata separatamente a parità di storia, azione effettiva e credito.

Per ogni coppia di candidati si appaiano radice, colore e avversario. Si contano le partite con sequenza identica, quelle con prima mossa diversa, i turni propri sulla storia ancora comune, le azioni diverse e le differenze di mossa a saldo uguale. I confronti si fermano alla prima mossa diversa. La scelta di A ricalcolata sui segnali e sul saldo di un candidato è solo una misura delle azioni. Nessuna di queste misure modifica la selezione.

Il cronometro copre dati, inferenze, parità, incontri, decisioni e riprese. Limite cumulato di 7.200 secondi con 30 secondi riservati alla chiusura. Sviluppo, compilazione, pause e redazione sono esclusi. Salvataggi atomici per turno e per transizione della coda, compresi i controlli su checksum e prefisso prima di recuperare una rinomina interrotta. Nessuna vittoria tecnica o esportazione parziale.

## Prove preliminari

Dalla radice del ramo, con gli eseguibili congelati e le dipendenze del laboratorio.

```powershell
$env:ANDREA_AUTO11_UCI='1'
$env:ANDREA_AUTO10_UCI='1'
node --test --test-reporter=spec ricerca/auto11/*.test.mjs ricerca/auto10/banco.test.mjs ricerca/auto07/partite.test.mjs ricerca/auto06/serie.test.mjs
node ricerca/auto11/minimo.mjs
```

[32 test](test.log) coprono anche le mutazioni, le soglie, la parità e le classifiche sintetiche con ordine di ripresa invertito. Il [collaudo minimo](minimo.json) usa il seme 11991, 256 ingressi artificiali e tre storie con matto in una. Due cicli reali di 92 partite ciascuno, uno continuo e uno con pausa, trasferimento e ordine di avvio dei processi invertito, hanno prodotto gli stessi 21 modelli inclusa A, classifiche e finalisti. Entrambi sono stati ricalcolati offline. Nessun duplicato. Le partite sintetiche non confluiscono nell’archivio ufficiale.
