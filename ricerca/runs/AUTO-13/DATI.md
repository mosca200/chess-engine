# AUTO-13 · Dati e separazione delle posizioni

[Importatore C++20](../../auto13/dati.cpp) · [Lettore mensile](../../auto13/fonte.mjs) · [Test sintetici](../../auto13/dati.test.mjs) · [Compilazione](../../auto13/dati-build.mjs)

## Regole fissate prima del calcolo

La sorgente è l’[archivio standard Lichess](https://database.lichess.org/#standard) di gennaio 2015, distribuito con [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Il censimento include tutte le partite prima dei filtri. Il file compresso resta sul PC. Il programma legge i byte PGN in flusso. Il primo campo Event all’inizio di una riga identifica una partita nel formato Lichess. Le letture possono terminare anche in mezzo a un campo, una mossa o una partita.

Il conteggio `risultati` precede le esclusioni. La priorità dei filtri stabilisce un unico motivo di scarto per partita.

1. Il risultato deve essere 1-0, 0-1 o 1/2-1/2. Anche la fine della linea deve riportare lo stesso risultato. L’assenza del tag Termination viene conteggiata a parte e comporta esclusione. Sono ammesse solo le terminazioni Normal. Time forfeit e Time out hanno un contatore dedicato. Il PGN non consente di distinguere una resa ordinaria da ogni possibile abbandono tecnico non segnalato.
2. Si parte dalla posizione standard. Sono escluse varianti, impostazioni iniziali speciali e partite con FEN iniziale. Il parser scarta commenti fra graffe o a fine riga, annotazioni numeriche, giudizi e varianti anche annidate. Nomi, orologi, valutazioni e aperture non sono ingressi.
3. Ogni mossa SAN deve identificare una sola mossa legale nella lista del motore. Si verificano anche cattura, promozione, arrocco e indicazioni esplicite di scacco o matto. Sono esclusi errori di sintassi, mosse illegali, continuazioni dopo un terminale automatico ed esiti incompatibili con il terminale raggiunto. Le patte solo reclamabili non chiudono da sole la partita. La soglia di otto semimosse riduce le rese immediate e assicura almeno un punto nella griglia di campionamento.
4. Si raggruppano le linee principali complete identiche, ignorando risultato e metadati. Ogni mossa legale occupa 16 bit con origine, destinazione e promozione. Si confrontano i byte dell’intera sequenza. La prima occorrenza ammissibile è la rappresentante del gruppo e solo questa viene assegnata. Si dichiarano anche i duplicati con risultato diverso.

## Campionamento e partizioni

La chiave di una linea è FNV-1a a 64 bit sui byte little endian delle mosse. Il programma applica la funzione `mix` dell’importatore allo XOR fra la chiave e ciascun seme. Le decisioni dipendono solo dalla linea e dalle esclusioni già registrate, in ordine di archivio, indipendentemente dall’ordine dei lavoratori paralleli.

- **Campionamento** con seme 23014. L’indice iniziale è il resto modulo 8, da zero. Si prende quindi una posizione ogni otto semimosse fino all’ultima mossa effettiva. Si usa sempre lo stato precedente alla mossa. Il terminale finale resta fuori. La scelta delle posizioni non introduce la sequenza futura nel vettore.
- **Partizione iniziale** con seme 23013. Il resto modulo 100 assegna 0–89 a train, 90–94 a val, 95–99 a test. Le quote sono probabilità iniziali. Le numerosità finali derivano dall’intero archivio ammissibile.
- **Protezione** delle radici della prova e delle riserve. Si scarta ogni loro orbita. Una partita con tutti i campioni protetti sarebbe esclusa e conteggiata. Le posizioni degli elenchi di studio sono riservate al train.
- **Separazione** a livello di orbita. La prima partizione che usa un’orbita ne diventa proprietaria. Una partita mantiene solo campioni liberi o della propria partizione. Se tutti i campioni non protetti sono già riservati ad altre partizioni, la partita intera passa alla partizione del primo, conservando solo campioni compatibili. Il contatore `partiteRiassegnate` misura questi trasferimenti. Nessun esempio passa da una partizione all’altra dopo la scrittura.

Il raggruppamento delle posizioni applica le [simmetrie definite dal progetto](../../replica/simmetrie.mjs). L’inversione dei colori insieme alla riflessione delle traverse porta il giocatore al tratto al Bianco. Senza diritti di arrocco si può riflettere anche lungo le colonne. Senza arrocco, pedoni o en passant si considerano tutte le otto isometrie della scacchiera. Il confronto verifica la rappresentazione completa a 33 byte, non soltanto l’hash. I contatori di mossa non intervengono. La rete riceve la posizione orientata al tratto, senza le ulteriori trasformazioni usate per escludere sovrapposizioni.

## Formato locale e ripresa

La cartella di sessione contiene `train.bin`, `val.bin`, `test.bin` e, dopo le partite autonome, `self.bin`. Ogni riga è di 80 byte little endian. Le righe di una partita sono contigue.

| Byte | Contenuto |
| --- | --- |
| 0–75 | 38 indici uint16 in ordine crescente, completati con 782 che indica una voce vuota |
| 76 | Classe uint8, 0 vittoria, 1 patta, 2 sconfitta dal punto di vista del tratto |
| 77 | Zero |
| 78–79 | Numero di esempi conservati della partita, uint16 |

Gli indici 0–767 codificano tipo, colore e casa in ordine PNBRQKpnbrqk con a1 uguale a zero. Il tratto occupa 768 dopo la trasformazione canonica, 769 rimane inattivo. Seguono 770–773 per KQkq e 774–781 per la colonna di un en passant effettivamente legale. Il peso di base di ciascuna riga è l’inverso del numero di righe della partita. L’etichetta e il conteggio sono separati dagli indici di ingresso.

Il programma analizza frammenti di 8.192 partite, con l’ultimo eventualmente più corto. Il registro locale conserva le sequenze legali, gli stati campionati e le motivazioni degli scarti, senza nomi. Ogni frammento concluso viene pubblicato in locale mediante rinomina e `avanzamento.json` registra i totali. Alla ripresa, a parità di fonte già verificata con SHA-256, si ricontrollano versione, numero di partite e impronte FNV-1a dei frammenti e degli ingressi. I frammenti già convalidati evitano di rigiocare le mosse. L’indice di deduplica e i tre flussi si ricostruiscono in ordine dall’inizio, senza accodare righe ai file precedenti. Un registro alterato o una sorgente differente arrestano la ripresa. Il segnale locale `ARRESTA` richiede una pausa ai confini di frammento con codice di uscita 75.

## Esperienza e verifica della prova

Il comando della campagna gestisce le tre modalità dell’importatore. Per il collaudo dalla cartella `ricerca`, con gli strumenti del progetto installati e con `build/wdl.exe` già compilato, usare i seguenti comandi.

```powershell
node auto13/dati-build.mjs
node --test auto13/dati.test.mjs
```

Le prove sintetiche controllano anche la corrispondenza tra indici e probabilità del motore a parità di posizione, cambiando nomi, commenti, continuazioni ed esito. Due compilazioni consecutive devono produrre lo stesso SHA-256.

- `dati.exe umano DIR protette.fen [studio.fen]` riceve su ingresso standard i byte PGN. Ogni elenco di posizioni usa una FEN per riga. L’uscita JSON distingue tag iniziali, cause di esclusione, gruppi, semimosse, campioni scartati e righe effettive per partizione.
- `dati.exe self DIR protette.fen` riceve righe separate da tabulazioni con ID di partita da uno, risultato, tipo e FEN. I tipi sono `libro`, `gioco` e `fine`. Il primo turno fuori libro è la radice. Si conservano tutti i turni propri di entrambi i colori fuori libro, esclusi i terminali e le orbite protette, di validazione o di test. La sola etichetta deriva dall’esito. Una partita senza campioni autonomi ammissibili arresta la fase.
- `dati.exe finale DIR protette.fen` rilegge gli esempi locali e controlla che nessuna orbita protetta sia stata appresa. I conteggi per prefissi, radici, posizioni successive e finali indicano occorrenze per riga, anche quando una stessa orbita ricorre più volte. Un’orbita può appartenere sia al train sia all’esperienza. In tutti i casi si verifica la disgiunzione da validazione e test degli esempi usati per apprendere.

I registri dei PGN umani e gli esempi individuali restano locali. La pubblicazione del corpus si limita a procedura, provenienza, impronte e aggregati.
