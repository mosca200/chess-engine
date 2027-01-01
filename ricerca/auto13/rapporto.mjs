import assert from 'node:assert/strict'

function fmt(x,d=0) {
  if(x==null) return '—'
  assert(Number.isFinite(x))
  const [unita,dec]=x.toFixed(d).split('.')
  return unita.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(dec?','+dec:'')
}
const intervallo=x=>'['+fmt(x.ic[0],2)+' … '+fmt(x.ic[1],2)+']'
const segno=(x,d=2)=>(x>0?'+':'')+fmt(x,d)
function tabella(titoli,righe) {
  const riga=a=>'| '+a.join(' | ')+' |'
  return [riga(titoli),riga(titoli.map((_,i)=>i?'---:':'---')),...righe.map(riga)].join('\n')
}

export function rapporto({v,archivio,iniziale,esperienza,aggiorna,previsione,spesa,spesa0,separazione,sim,controlli}) {
  const {origine,lettura,aggregati:a}=archivio
  const p=v.prove['N-C'],d=v.differenza,x=v.appaiate
  const rete=iniziale.piano, ia=iniziale.modelli
  const nomi={base:'Frequenze umane',L:'Lineare',N0:'N0 umana',N:'N mista',H:'H umana'}
  const m=previsione.modelli,riuso=aggiorna.riuso.N.esperienza
  const delta=(i,j)=>segno(m[i].perdita-m[j].perdita,6)
  const r=lettura.risultati
  const etichette={risultato:'Risultato non valido o incoerente',tempo:'Tempo scaduto',
    termineTecnicoOAnomalo:'Altra terminazione o campo assente',posizioneOVariante:'Variante o partenza speciale',
    sintassi:'Sintassi',mossaIllegale:'Mossa illegale',terminaleIncoerente:'Terminale incoerente',
    menoDiOttoSemimosse:'Meno di otto semimosse',lineaDuplicata:'Ripetizione della linea completa',
    solePosizioniProtette:'Solo posizioni protette'}
  let saldo=a.partite
  const bilancio=Object.entries(a.scarti).map(([k,n])=>{
    const entrano=saldo
    saldo-=n
    return [etichette[k]??k,fmt(entrano),fmt(n),fmt(saldo)]
  })
  assert.equal(saldo,a.partiteUsate)
  const incroci=[]
  for(const [fase,r] of [['N0',esperienza],['Finale',separazione]]) {
    for(const [k,t] of Object.entries({libro:'prefissi',radice:'radici',seguito:'seguito',fine:'finali'})) {
      const o=r[k]
      incroci.push([fase+' · '+t,fmt(o.righe),fmt(o.protette),fmt(o.train),fmt(o.val),fmt(o.test),
        fase==='N0'?'—':fmt(o.self)])
    }
  }
  return [
    '# AUTO-13 · Andrea impara dai risultati delle partite',
    '**'+v.verdetto+'**',
    'N ottiene **'+fmt(p.punti,1)+' punti su '+fmt(p.n)+' contro C** ('+fmt(p.percentuale,2)+
      '%, intervallo descrittivo al 95% '+intervallo(p)+'%). Il confronto primario è classificato come '+p.lettura+'.',
    'La rete iniziale N0 impara dai risultati umani. Da N0 partono N, che usa anche esperienza autonoma, e H, che continua sui soli dati umani. '+
      'Tutte e tre stimano vittoria, patta e sconfitta dal punto di vista del giocatore al tratto. La ricerca usa soltanto la rete per il valore statico. '+
      'Nel [motore](../../auto13/wdl.cpp) rimangono le regole, PVS, l’ordinamento e le altre conoscenze di ricerca descritte nella [guida tecnica](../../runs/AUTO-13/MOTORE.md).',
    '## Prova di forza',
    tabella(['Serie','Partite','Vinte','Patte','Perse','Punti','%','Intervallo 95% in %','Lettura'],
      Object.entries(v.prove).filter(([,q])=>q).map(([k,q])=>[k.replace('-','–'),q.n,q.vinte,q.patte,q.perse,
        fmt(q.punti,1),fmt(q.percentuale,2),intervallo(q),q.lettura])),
    'Ogni serie usa le stesse 144 radici in 24 famiglie note esterne allo studio, a colori invertiti. '+
      'I '+fmt(v.repliche)+' ricampionamenti con reinserimento usano le medesime famiglie per colori e confronti, con seme '+v.seme+
      '. Il conteggio è dal punto di vista del primo giocatore. La parità vale il 50% per una serie e zero per la differenza.',
    v.coincidenti?'N e H hanno pesi identici. H–C riusa N–C e manca una misura diretta N–H.':
      'Contro C, N meno H vale **'+segno(d.pp)+' punti percentuali** con intervallo al 95% '+intervallo(d)+
      ' ('+d.lettura+'). Il diretto N–H è '+v.prove['N-H'].lettura+
      '. Per attribuire un beneficio servono entrambi i limiti inferiori sopra la rispettiva parità.',
    'A parità di radice e colore contro C, '+x.sequenzeIdentiche+' sequenze su '+x.n+' sono identiche. '+
      'Gli esiti coincidono in '+x.esitiUguali+' casi. N fa meglio in '+x.miglioriN+' e peggio in '+x.peggioriN+
      '. Si osservano '+x.mosseDiverse+' prime mosse diverse in '+fmt(x.turniComuni)+' turni dei modelli a storia comune. '+
      'Tutte le coppie concorrono allo scarto. [Suddivisione per famiglia, colore e costi](DETTAGLIO.md).',
    '## Cosa cambia nella previsione',
    'Test umano riservato di '+fmt(a.test.partite)+' partite e '+fmt(a.test.righe)+
      ' posizioni. Le medie attribuiscono lo stesso peso a ciascuna partita. Per perdita, Brier ed errore di calibrazione (ECE) valori inferiori sono migliori.',
    tabella(['Modello','Perdita in nat','Brier','Accuratezza %','ECE %','ECE vittoria %','ECE patta %','ECE sconfitta %'],
      Object.entries(nomi).map(([k,n])=>[n,fmt(m[k].perdita,6),fmt(m[k].brier,6),fmt(100*m[k].accuratezza,3),
        fmt(100*m[k].ece,3),...m[k].eceClasse.map(z=>fmt(100*z,3))])),
    'La perdita di N0 rispetto al lineare cambia di '+delta('N0','L')+' nat. Rispetto a N0 la variazione è '+
      delta('N','N0')+' per N e '+delta('H','N0')+' per H. Lo scarto N meno H è '+delta('N','H')+
      ' nat. La previsione degli esiti umani e la forza di gioco misurano fenomeni diversi. [Fasce di calibrazione e valori completi](previsione.json).',
    '### Apprendimento e riuso',
    'La rete 782 → 32 ReLU → 3 e il controllo lineare usano gli stessi ingressi. N0 parte da '+
      (iniziale.origine==='casuale'?'pesi casuali':'un modello indicato nel piano')+
      '. Ognuno dei due modelli iniziali ha completato '+rete.epoche+' passaggi su '+fmt(a.train.righe)+
      ' esempi, per '+fmt(ia.N0.righe)+' presentazioni a N0. La sola validazione ha selezionato l’epoca '+ia.N0.epoca+
      ' per N0 e '+ia.L.epoca+' per L. [Copertura e impronte delle permutazioni](iniziale.json).',
    'Su 96 radici di sviluppo di AUTO-11, N0 ha giocato contro sé stessa senza libro dopo la radice. Il Bianco ha vinto '+
      esperienza.esiti['1-0']+' volte, il Nero '+esperienza.esiti['0-1']+', con '+esperienza.esiti['1/2-1/2']+
      ' patte. Da '+fmt(spesa0.totale.turni)+' stati prima della mossa restano '+fmt(esperienza.self.righe)+
      ' esempi. Le esclusioni riguardano '+fmt(esperienza.esclusiPerProtezione)+' stati protetti, '+
      fmt(esperienza.esclusiPerValidazione)+' di validazione e '+fmt(esperienza.esclusiPerTest)+' del test. Il solo bersaglio è l’esito finale.',
    'N e H ripartono dagli stessi pesi con un nuovo ottimizzatore e ricevono '+rete.passi+' lotti da '+fmt(rete.lotto)+
      '. H riceve '+fmt(aggiorna.riuso.H.umani.estrazioni)+' esempi umani. N condivide '+fmt(aggiorna.riuso.N.umani.estrazioni)+
      ' di questi esempi e riceve '+fmt(riuso.estrazioni)+' presentazioni di '+fmt(riuso.distinte)+
      ' esempi propri distinti. [Conteggi di riuso per singolo esempio](aggiorna.json).',
    tabella(['Usi per singola posizione autonoma','Numero di posizioni'],Object.entries(riuso.usi).map(([k,n])=>[k,fmt(n)])),
    '## Dati umani e separazione',
    'L’intero [mese '+origine.month+']('+origine.url+') di [Lichess]('+origine.origine+') è distribuito con licenza CC0. '+
      'Sono stati verificati '+fmt(lettura.compressi)+' byte compressi, '+fmt(lettura.pgn)+' byte PGN, '+
      fmt(lettura.blocchi)+' frame Zstandard e '+fmt(lettura.skippable)+' intestazioni ignorabili. '+
      'Prima dei filtri si contano '+fmt(a.partite)+' partite, '+fmt(r['1-0'])+' vittorie bianche, '+
      fmt(r['0-1'])+' vittorie nere e '+fmt(r['1/2-1/2'])+' patte. [Provenienza, impronte e bilancio](corpus.json).',
    'Ogni scarto compare una volta secondo la sua causa principale. Il saldo è progressivo per categoria. '+
      'Le terminazioni registrate come normali non permettono di riconoscere ogni possibile disconnessione.',
    tabella(['Motivo','In entrata','Escluse','Rimaste'],bilancio),
    'Prima di eliminare le ripetizioni, '+fmt(a.semimosseLegaliDopoFiltri)+' semimosse legali producono '+
      fmt(a.campioniPrimaDellaDeduplica)+' campioni. Si tolgono '+fmt(a.campioniDuplicati)+' campioni di partite duplicate, '+
      fmt(a.campioniProtetti)+' protetti e '+fmt(a.campioniAltraPartizione)+' assegnati ad altre partizioni. '+
      fmt(a.partiteRiassegnate)+' partite cambiano assegnazione iniziale per conservare almeno un campione ammissibile. '+
      fmt(a.duplicatiConEsitoDiverso)+' ripetizioni hanno un esito diverso dalla prima occorrenza.',
    tabella(['Partizione','Partite','Esempi','Orbite distinte','Vittoria','Patta','Sconfitta'],
      [['train','Addestramento'],['val','Validazione'],['test','Test']].map(([k,n])=>[n,fmt(a[k].partite),
        fmt(a[k].righe),fmt(a[k].orbite),...a[k].WDL.map(x=>fmt(x))])),
    'L’indice delle esclusioni comprende '+fmt(controlli.storico.totale.numero)+' orbite storiche di posizioni. Le 144 radici della finale e 144 riserve restano escluse dall’apprendimento anche per trasposizione o simmetria. Le nove famiglie inedite sono preservate.',
    tabella(['Stati visitati','Visite','Protette','Train','Validazione','Test','Esperienza'],incroci),
    'I conteggi sono visite con molteplicità, inclusa la posizione iniziale fra i prefissi. I prefissi, i seguiti e le posizioni finali possono sovrapporsi a stati già osservati. Le colonne confrontano le visite con le orbite campionate. La colonna esperienza della finale può sovrapporsi al train. '+
      'Le visite autonome in validazione o test sono escluse dagli aggiornamenti. [Controllo N0](esperienza/separazione.json) e [controllo finale](finale/separazione.json).',
    '## Nodi e tempo reale',
    tabella(['Giocatore','Turni','Riusi','Nodi/turno','Profondità media','Cambi fra livelli','ms/ricerca'],
      [['N0',spesa0.perGiocatore.N0],...Object.entries(spesa.perGiocatore)].map(([k,s])=>
        [k,fmt(s.turni),fmt(s.riusi),fmt(s.nodiPerTurno,1),fmt(s.profonditaMedia,2),fmt(s.cambi),fmt(s.msPerRicerca,2)])),
    'La prova fissa 262.144 nodi a turno, un thread, TT da 120 MiB reinizializzata e ponder spento. '+
      'Il tempo medio usa le sole ricerche eseguite fisicamente. I riusi sono addebitati nel confronto a nodi. '+
      'Le differenze di tempo non permettono di inferire il risultato di una partita con orologi uguali. '+
      'La finale ha raggiunto '+sim.massimoPartite+' partite simultanee. In finale si contano '+v.anomalie+' anomalie.',
    '## Materiali',
    '[Piano](piano.json) · [Verdetto](verdetto.json) · [Modelli](modelli/) · [Calendario](calendario.json) · [Tempi](tempi.json)',
    '[PGN autonomi](esperienza/partite.pgn.gz) · [UCI autonomi](esperienza/uci/) · [PGN finali](finale/partite.pgn.gz) · [UCI finali](finale/uci/)',
    ...(v.ufficiale?['[Guida](PIANO.md) · [Dati](DATI.md) · [Rete](RETE.md) · [Criteri](MISURE.md) · [Verifiche](VERIFICHE.md)']:[])
  ].join('\n\n')+'\n'
}
