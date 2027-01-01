// Solo presentazione dei dati del riepilogo. Nessuna lettura da disco,
// nessun uso del testo arrotondato nelle decisioni.
import assert from 'node:assert/strict'

function fmt(x,d=2) {
  if(x==null) return '—'
  assert(Number.isFinite(x))
  const [a,b]=Math.abs(x).toFixed(d).split('.')
  const s=a.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+(b?','+b:'')
  return x<0 && /[1-9]/.test(s)?'−'+s:s
}
const n=x=>fmt(x,0)
const punti=x=>fmt(x,Number.isInteger(x)?0:1)
const pc=x=>x==null?'—':fmt(x)+'%'
const pp=x=>(x>0?'+':'')+fmt(x)
const scarto=r=>pp(r.pp)+' ['+r.ic.map(pp).join(' … ')+']'
const quota=r=>pc(r.percentuale)+' ['+r.ic.map(x=>fmt(x)).join(' … ')+']'
const nome=k=>k.replace('-','–')
const testo=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/[\r\n]/g,' ').replace(/([\\|*_\[\]`])/g,'\\$1')
const cella=r=>[r.vinte,r.patte,r.perse].join('/')+' · '+punti(r.punti)+'/'+n(r.n)+' · '+pc(r.percentuale)
function tab(titoli,righe) {
  const riga=r=>{
    assert.equal(r.length,titoli.length)
    return '| '+r.join(' | ')+' |'
  }
  return [riga(titoli),riga(titoli.map((_,i)=>i?'---:':':---')),...righe.map(riga)].join('\n')
}

function prestazioni({totale,perFamiglia},famiglie) {
  const serie=Object.keys(totale).filter(k=>totale[k])
  const righe=serie.map(k=>{
    const v=totale[k]
    return [nome(k),n(v.n),quota(v),quota(v.bianco),quota(v.nero),v.lettura]
  })
  const titoli={'N-C':'Primaria','H-C':'Controllo umano','N-H':'Confronto diretto'}
  return [
    '## Punteggi per famiglia e colore',
    'I punteggi e i colori si riferiscono al primo giocatore nella sigla. I limiti tra parentesi quadre sono percentuali. '+
      'Gli intervalli descrittivi al 95% usano 10.000 estrazioni comuni delle 24 famiglie, con reinserimento e seme 23081.',
    tab(['Serie','Partite','Punti % [IC]','Bianco % [IC]','Nero % [IC]','Lettura'],righe),
    'Ogni cella delle tabelle per famiglia riporta **vittorie/patte/sconfitte · punti/partite · percentuale**. '+
      'Una patta vale mezzo punto. Una famiglia comprende sei radici con i colori invertiti.',
    ...serie.flatMap(k=>{
      const riga=(etichetta,r)=>[etichetta,cella(r),cella(r.bianco),cella(r.nero)]
      const righe=famiglie.map(f=>riga(testo(f),perFamiglia[f][k]))
      return ['### '+nome(k)+' · '+titoli[k],
        tab(['Famiglia','Insieme','Bianco','Nero'],[...righe,riga('**Totale**',totale[k])])]
    })
  ]
}

function coppie({differenza,appaiate},famiglie) {
  const d=differenza.totale
  const primo=appaiate.filter(a=>a.prima)
  const turni=appaiate.reduce((s,a)=>s+a.turniComuni,0)
  const confronti=righe=>{
    const migliori=righe.filter(a=>a.puntiN>a.puntiH).length
    const peggiori=righe.filter(a=>a.puntiN<a.puntiH).length
    const diverse=righe.filter(a=>a.prima).length
    const turni=righe.reduce((s,a)=>s+a.turniComuni,0)
    return [righe.length,righe.length-diverse,righe.length-migliori-peggiori,migliori,peggiori,turni,diverse].map(n)
  }
  const sintesi=famiglie.map(f=>{
    const r=differenza.perFamiglia[f]
    return [testo(f),pp(r.pp),pp(r.bianco.pp),pp(r.nero.pp)]
  })
  return [
    '## Differenze appaiate contro C',
    'Ogni riga sottrae il punteggio di H a quello di N a parità di avversario, radice e colore. '+
      'I valori sono in punti percentuali. Il segno positivo favorisce N. La parità è zero.',
    tab(['Colore','Coppie','Scarto [IC 95%]','Lettura'],[['Insieme',d],['Bianco',d.bianco],['Nero',d.nero]]
      .map(([k,r])=>[k,n(r.n),scarto(r),r.lettura])),
    tab(['Famiglia','Insieme','Bianco','Nero'],sintesi),
    '### Prime mosse diverse',
    'Le coppie comprendono anche le sequenze identiche. Le colonne “N meglio” e “N peggio” confrontano i punti ottenuti da N e H. '+
      'Si confrontano le mosse dei due modelli finché la storia è comune, includendo il primo turno di divergenza. '+
      'I turni riportati escludono le risposte di C. Le prime mosse diverse sono **'+n(primo.length)+' su '+n(turni)+
      '** turni appaiati'+(turni?' ('+pc(100*primo.length/turni)+').':'.'),
    tab(['Famiglia','Coppie','Sequenze identiche','Esiti uguali','N meglio','N peggio','Turni','Mosse diverse'],
      [...famiglie.map(f=>[testo(f),...confronti(appaiate.filter(a=>a.famiglia===f))]),
        ['**Totale**',...confronti(appaiate)]])
  ]
}

function costi(spesa) {
  const righe=[]
  for(const [k,s] of Object.entries(spesa.serie))
    for(const id of k.split('-')) righe.push([nome(k)+' · '+id,s.perGiocatore[id]])
  for(const k of ['N','H','C']) if(spesa.perGiocatore[k])
    righe.push(['**Tutte · '+k+'**',spesa.perGiocatore[k]])
  righe.push(['**Complessivo**',spesa.totale])
  return [
    '## Nodi, profondità e cambi di mossa',
    'Il costo logico comprende tutti i turni fuori libro, riusi inclusi. La profondità è quella dell’ultimo livello completato. '+
      'La colonna “ms/turno” assegna ai riusi la durata della ricerca originale. Il trattino indica un denominatore nullo.',
    tab(['Serie · lato','Turni','Nodi','Nodi/turno','Profondità media','Senza livello','ms/turno'],
      righe.map(([k,x])=>[k,n(x.turni),n(x.nodi),fmt(x.nodiPerTurno),fmt(x.profonditaMedia),n(x.senzaLivello),fmt(x.msPerTurno)])),
    'Si conta un cambio quando il motore modifica la prima mossa fra due livelli consecutivi completati nello stesso turno. '+
      'La quota dei turni con almeno un cambio usa tutti i turni. La frequenza dei cambi usa i confronti fra livelli.',
    tab(['Serie · lato','Turni con cambi','% dei turni','Cambi','Confronti fra livelli','% dei confronti'],
      righe.map(([k,x])=>[k,n(x.turniConCambi),pc(x.percentualeConCambi),n(x.cambi),n(x.confrontiFraLivelli),pc(x.percentualeCambiFraLivelli)])),
    '## Spesa fisica e tempo reale',
    'Ogni ricerca è imputata alla serie in cui è stata eseguita. La stessa risposta può servire anche ad altre serie. '+
      'Le durate sommano i tempi reali di risposta dei singoli processi, anche quando si sovrappongono.',
    tab(['Serie · lato','Ricerche','Riusi','Nodi fisici','Secondi','ms/ricerca','Nodi/s'],
      righe.map(([k,x])=>[k,n(x.ricerche),n(x.riusi),n(x.nodiFisici),fmt(x.nsFisici/1e9,3),fmt(x.msPerRicerca),n(x.nodiAlSecondo)])),
    '## Limiti di interpretazione',
    'Questi incontri confrontano i modelli con lo stesso limite di 262.144 nodi a turno. La velocità osservata non permette di '+
      'dedurre un risultato a parità di tempo. Le tabelle per colore e famiglia descrivono il campione e non cambiano la primaria.',
    'C resta il riferimento. A prova completa e regolare occorre il limite inferiore di N–C sopra il 50% per candidare N a conferma. '+
      'Per attribuire un beneficio all’esperienza propria occorrono insieme un limite inferiore di N–H sopra il 50% e uno scarto '+
      'appaiato con limite inferiore sopra zero. I criteri usano i valori non arrotondati. Un confronto incerto non dimostra equivalenza.'
  ]
}

export function dettaglio(famiglie,spesa) {
  const nomi=Object.keys(famiglie.perFamiglia).sort()
  assert.equal(nomi.length,24)
  assert.equal(famiglie.appaiate.length,288)
  const uguali=!famiglie.totale['N-H']
  assert.equal(spesa.partite,uguali?288:864)
  return [
    '# AUTO-13 · Dettaglio della prova di forza',
    'N è il modello aggiornato con partite umane ed esperienza propria. H è il controllo aggiornato sui soli dati umani. '+
      'C è il motore di riferimento. Le '+n(spesa.partite)+' partite di forza escludono le 96 partite autonome di formazione.',
    ...(uguali?['**N e H coincidono.** H–C e i confronti appaiati riutilizzano le stesse partite N–C. '+
      'Lo scarto nullo e le sequenze identiche derivano dalla coincidenza dei modelli. Nessun incontro N–H è stato giocato.']:[]),
    ...prestazioni(famiglie,nomi),...coppie(famiglie,nomi),...costi(spesa)
  ].join('\n\n')+'\n'
}
