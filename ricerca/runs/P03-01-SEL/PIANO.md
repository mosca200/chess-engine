# P03-01-SEL · Piano di selezione indipendente

Una sola prova del candidato C contro la stabile S in una copia locale non sincronizzata. Il [mandato](../../../ORCHESTRATORE.md) è quello del commit 2be2e19c640bdd3703d3e2646426f7797a98ade2. Il merge 9709dc1861fa13210bfbd1c872fd1ddbb9f830e2 incorpora il pilota 591137377cafbe327f837578e6be278737a27a27 senza cambiarne sorgenti, pesi, prove o archivi. Tutti i conteggi della selezione iniziano a zero. Il primo commit dopo il merge contiene strumenti, controlli, piano, campione e calendario. Il successivo fissa in [piano.json](piano.json) le loro impronte e l’ambiente prima delle misure.

## Versioni e identità

| Ruolo | Commit o file | SHA-256 |
|---|---|---|
| S | 5fc9244b7bf9d40b176607ae7f0535885868d572 | `b9fc12f37cdbe3392c579e6a9ebb936462d8a60b72508d91f892a9d90ddd314e` |
| C | e22deec7f97f349a35d3035d3a855d3a6123278e | `d5d4ed8a905aa7880971511073658fb32201de6c7ddd5c0abc24a4b6c861231e` |
| Pesi | [C.pesi](../P03-01/C.pesi) | `7d588cea368c925e809f662477608fb7e14b47f6b29cb202f02c06f2e6959a3e` |

Compilazioni Release isolate [S](build-S.json) e [C](build-C.json). Il [controllo dei processi](../../sel/processi.mjs) confronta file, argomenti effettivi di spawn, PID e percorso dell’immagine riportato da Windows, istante di creazione e saluto UCI. I log conservano nomi relativi e impronte. S si avvia senza argomenti, C con il solo `--weights` seguito dal percorso del file sopra. I sette pesi sono 5, 3, 3, 17, −2, 4 e 200. Nessuna ottimizzazione.

## Sequenza

1. Rigenerare e verificare [calendario, scarti e separazione](APERTURE.md) rispetto alle famiglie, ai prefissi, alle riserve e a tutte le continuazioni del pilota. Le 320 coppie a colori invertiti usano 20 famiglie nuove e 16 giri mescolati con Mulberry32 seme 53102. Ogni ID è fissato prima del via. C ha il Bianco negli ID dispari.
2. Misurare il [costo](COSTO.md) in isolamento su 100 storie. Quattro ricerche di riscaldamento e 400 misurate, una alla volta. Se la somma dei tempi di C supera il 110% della somma di S, esito «costo eccessivo», nessuna partita. Nessuna ripetizione del campione.
3. Solo superato il controllo, avviare 8 flussi, ciascuno con due motori. Almeno 3 GiB liberi di RAM e 1 GiB su disco prima di partire. Ciascun flusso prende la prima coppia libera, gioca entrambi gli ID in sequenza e torna subito alla coda. Nessuna barriera per blocco. Ad ogni turno l’[arbitro del pilota](../../banco/partite.mjs) ricostruisce il comando da startpos con la storia completa. PVS e un thread per motore, TT da 120 MiB. Ponder, profilo, tracce e riuso delle difese spenti. Unico comando di ricerca in ogni fase `go nodes 262144`. Nessun orologio scacchistico o profondità imposta, nessuna aggiudicazione o lunghezza massima.
4. Verificare barriere, comandi effettivi, legalità, livelli, storia, reclami, matti, patte e arresti. Un raggiungimento del massimo interno di 128 livelli prima del budget viene elencato. Un avviso di sicurezza è un incidente tecnico. Registrazione in memoria durante la partita. Salvataggi atomici per ID, con checksum e diario di assegnazioni e arrivi. Al termine ricostruire gli stessi PGN e la stessa decisione da tutte le risposte UCI. Conservare anche le coppie già assegnate oltre il primo attraversamento.

## Decisione e arresto

[SPRT pentanomiale di P04-02](../../selezione/sprt.mjs) con ipotesi logistiche 0 e +30 Elo e rischi nominali del 5% per lato. Punti di C per coppia in cinque celle da 0 a 2 a passi di ½. Ad ogni coppia completata si valuta esclusivamente il prefisso consecutivo a partire dall’ID 1. Se una lacuna si chiude si procede una coppia alla volta, anche quando altre sono già concluse. Prima di ogni arrotondamento, LLR ≥ ln(19) dà selezione positiva, LLR ≤ −ln(19) negativa. La prima soglia blocca immediatamente le nuove assegnazioni. Senza soglia dopo la coppia 320, esito inconcludente. Massimo di 640 partite incluse le ulteriori. Niente secondo test.

Il rapporto separa i due gruppi e riporta per ciascuno bilanci per colore e famiglia. Le percentuali usano un punto per vittoria e mezzo per patta. I percentili P10, P50 e P90 di visite e livelli completati usano il rango superiore, con zero se manca un livello. Si riportano il tempo trascorso fra primo avvio e ultimo esito e gli intervalli effettivi con otto partite in corso dalle marche UTC. Le famiglie condividono caratteristiche e prefissi. I rischi del modello sono nominali e le linee non rappresentano tutte le aperture.

La [coda](../../sel/coda.mjs) riproduce gli eventi di ogni ID prima della ripresa, preservando la decisione e le prenotazioni. Un arresto richiesto conclude le coppie in corso. Se un salvataggio per ID ha preceduto l’aggiornamento dello stato, si controlla e si recupera solo sul flusso prenotato. Un guasto del motore, timeout tecnico di 120 secondi, illegalità, log incoerente o coppia irrecuperabile invalida la prova. Conservare la diagnosi senza esiti d’ufficio né sostituzioni. [Test sintetici](prove.log) e [comandi](comandi.md). Nessuna promozione o stima Elo.
