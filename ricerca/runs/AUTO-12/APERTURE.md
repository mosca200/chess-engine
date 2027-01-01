# AUTO-12 · Aperture e riserve

[Generatore](../../auto12/aperture.mjs) · [Test sintetici](../../auto12/aperture.test.mjs) · [Calendario](../../auto12/calendario.mjs) · [Criteri di AUTO-10](../AUTO-10/APERTURE.md)

## Campione comune

Il piano comprende **144 titolari e 144 riserve**, sei di ciascun tipo per ognuna delle 24 famiglie. Prima della prima partita si fissano sei giri di 24 titolari, una per famiglia in ogni giro. I primi quattro giri costituiscono il campione comune di **96 radici**. Le altre 48 completano il confronto E–A. Il calendario assegna a ciascuna radice entrambi i colori per ogni confronto previsto.

| Blocco | Indici comuni | Indici aggiuntivi E–A |
| --- | --- | --- |
| 1 | 1–24 | 97–108 |
| 2 | 25–48 | 109–120 |
| 3 | 49–72 | 121–132 |
| 4 | 73–96 | 133–144 |

Le impronte `controlli.comuni` e `controlli.extra` identificano gli insiemi delle orbite. L'ordine è quello dell'elenco delle titolari. Esiti e tempi di gioco non intervengono nella scelta.

## Esclusioni fino ad AUTO-11

Il generatore verifica il manifesto SHA-256 di ciascun archivio storico e l'impronta di ogni file che legge. Ricostruisce le esclusioni fino ad AUTO-09, comprese le posizioni di studio e rianalisi. Il riepilogo deve coincidere con quello dei [controlli di AUTO-10](../AUTO-10/controlli.json). L'indice cresce in due passaggi.

1. Per [AUTO-10](../AUTO-10/VERIFICHE.md) rigioca le 144 titolari e le 144 riserve, confronta le impronte delle radici e dei prefissi e ricostruisce l'intero calendario. Verifica le 1.440 partite e le 163.714 semimosse fuori libro.
2. Per [AUTO-11](../AUTO-11/VERIFICHE.md) ripercorre le 16 titolari e le 16 riserve di ciascuna delle tre generazioni. Controlla la copertura delle otto famiglie di studio, le impronte di radici e prefissi e gli abbinamenti di ciascun calendario. Rigioca le 1.472 partite con 159.180 semimosse fuori libro. Le posizioni già comprese nello storico contano una volta sola nell'unione.

Per ogni lotto UCI si controllano identificativi, mosse e FEN di apertura, progressione delle semimosse, legalità e FEN finale. Si aggiungono all'indice tutte le posizioni di libro, comprese le riserve, e tutte le continuazioni fino alla posizione finale. Le titolari e le riserve entrano anche nell'insieme delle radici protette.

Con un futuro manifesto dello stesso formato, `genera(cartella)` aggiunge allo storico ufficiale anche le posizioni delle tre generazioni della cartella fornita. Il riepilogo `storico.ulteriore` include l'impronta delle fonti aggiuntive, calcolata sui nomi relativi e sulle impronte dei file.

## Selezione e controlli

Il [selettore di AUTO-10](../../auto10/aperture.mjs) usa il [catalogo locale](../../conferma/aperture.mjs) e l'indice aggiornato. Considera le famiglie delle finali di AUTO-03, AUTO-04 e AUTO-05 in quest'ordine. Per ciascuna fonte sceglie in ordine alfabetico le prime otto famiglie note e distinte con dodici linee ammissibili. Esclude le famiglie di sviluppo e preserva le **nove inedite**, di cui verifica l'elenco. Se manca una quota, restituisce elenchi vuoti e registra la fonte, la richiesta e la disponibilità in `impossibilita`.

Le [chiavi di simmetria](../../replica/simmetrie.mjs) conservano il tratto, i diritti di arrocco e l'en passant legalmente disponibile. Ignorano i contatori. Trasposizioni e simmetrie ammesse formano una sola orbita. Le 288 radici devono essere distinte, esterne allo storico e disgiunte dai prefissi di tutte le linee nuove. I prefissi possono condividere tratti di libro, evitando le radici storiche protette.

Per ogni famiglia le prime sei linee accettate sono titolari e le sei successive sono riserve. Il generatore ripristina l'ordine di accettazione in base alla somma dei due indici di estensione, al primo indice e all'ordine delle fonti per lunghezza decrescente nel catalogo. Con il seme **22061** permuta le sei titolari di ciascuna famiglia in ordine di selezione. Prosegue con lo stesso flusso per permutare l'elenco alfabetico delle famiglie una volta per giro.

Dalla radice del progetto, `node --test ricerca/auto12/aperture.test.mjs` verifica il metodo su dati artificiali. I casi includono una continuazione storica coincidente con una titolare, un prefisso simmetrico a una radice protetta, trasposizioni, una riserva alterata, un gruppo insufficiente e una posizione finale incoerente.
