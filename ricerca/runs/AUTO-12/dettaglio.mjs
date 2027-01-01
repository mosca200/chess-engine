// Riproduzione con Node 24 dalla cartella del rapporto.
// node dettaglio.mjs > DETTAGLIO.md
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const nomi = {
  'E-A':'E–A', 'E-A-comuni':'E–A comuni', 'E-C':'E–C', 'E-R':'E–R',
  'R-A':'R–A', 'R-C':'R–C', 'E-B1':'E–B1', 'E-B2':'E–B2', 'E-B':'E–B media'
}
const fasce = ['0','1','2','3+']
const azioni = ['arresti','ordinarie','estensioni']
const differenze = ['A','C','media']
const colori = x => [x,x.bianco,x.nero]
const formato = (cifre,segno='auto') => new Intl.NumberFormat('it-IT',{
  minimumFractionDigits:cifre, maximumFractionDigits:cifre, signDisplay:segno, useGrouping:true
}).format
const intero = formato(0), mezzo = formato(1), decimali = formato(2), conSegno = formato(2,'exceptZero')
const numero = (x,formatta=decimali) => {
  if (x===null) return '—'
  assert(Number.isFinite(x))
  return formatta(x)
}
const percento = x => x===null ? '—' : numero(x)+'%'
const scarto = x => numero(x,conSegno)
const intervallo = (x,formatta) => '['+x.ic.map(v=>numero(v,formatta)).join(' … ')+']'
const conteggio = (n,p) => intero(n)+' ('+percento(p)+')'
const sicuro = nome => nome.replace(/\s+/gu,' ').trim()
  .replace(/[&<>|\\`*_~[\]!]/gu,c=>'&#'+c.codePointAt(0)+';')

function tabella(titoli,righe) {
  function riga(celle) {
    assert.equal(celle.length,titoli.length)
    for (const cella of celle) assert(typeof cella==='string' && !/[|\r\n]/.test(cella), 'Cella non valida')
    return '| '+celle.join(' | ')+' |'
  }
  return [titoli,titoli.map((_,i)=>i?'---:':':---'),...righe].map(riga).join('\n')
}

function risultato(x) {
  assert.equal(x.vinte+x.patte+x.perse,x.n)
  assert.equal(x.vinte+x.patte/2,x.punti)
  const punti = numero(x.punti,Number.isInteger(x.punti)?intero:mezzo)
  return [x.vinte,x.patte,x.perse].join('/')+' · '+punti+'/'+x.n+' · '+percento(x.percentuale)
}

function punteggi({totale,perFamiglia},famiglie,serie) {
  const parti = [
    '## Punteggi',
    'I colori e i risultati si riferiscono al primo giocatore della serie. Ogni cella di risultato riporta **vittorie/patte/sconfitte · punti/partite · percentuale**. Una patta vale mezzo punto.',
    'La primaria E–A comprende 144 radici. E–A comuni riprende le 96 radici giocate anche nelle altre serie. La media contro B dà lo stesso peso a B1 e B2. Le due repliche hanno uguale numerosità, quindi i conteggi della media sommano le loro partite.',
    'Gli intervalli descrittivi al 95% derivano da 10.000 ricampionamenti comuni delle 24 famiglie. Le percentuali nelle tabelle sono arrotondate a due decimali.'
  ]
  if (!totale['E-R']) parti.push('E e R coincidono. Le righe R–A e R–C riprendono E–A comuni ed E–C. Il confronto diretto E–R è indeterminato.')
  const stima = x => percento(x.percentuale)+' '+intervallo(x,decimali)
  parti.push(tabella(['Serie','Partite','Punteggio % [IC 95%]','Bianco % [IC 95%]','Nero % [IC 95%]'],
    serie.map(k=>[nomi[k],intero(totale[k].n),...colori(totale[k]).map(stima)])))
  for (const k of serie) {
    const titolo = k==='E-A' ? 'E–A · primaria' : k==='E-R' ? 'E–R · scontro diretto' : nomi[k]
    const righe = famiglie.map(f=>[sicuro(f),...colori(perFamiglia[f][k]).map(risultato)])
    righe.push(['**Totale**',...colori(totale[k]).map(risultato)])
    parti.push('### '+titolo,tabella(['Famiglia','Entrambi i colori','Bianco','Nero'],righe))
  }
  return parti
}

function appaiate({totale,perFamiglia},famiglie) {
  const titoli = ['Contro A','Contro C','Media']
  const stima = x => intero(x.n)+' · '+scarto(x.pp)+' '+intervallo(x,conSegno)
  const righe = differenze.map((k,i)=>[titoli[i],...colori(totale[k]).map(stima)])
  const tripla = (x,formatta) => colori(x).map(formatta).join(' / ')
  const dettagli = famiglie.map(f=>[sicuro(f),...differenze.map(k=>tripla(perFamiglia[f][k],x=>scarto(x.pp)))])
  const n = x => intero(x.n)
  const per = k => tripla(perFamiglia[famiglie[0]][k],n)
  for (const f of famiglie) for (const k of differenze) assert.equal(tripla(perFamiglia[f][k],n),per(k))
  dettagli.unshift(['**Coppie per famiglia**',...differenze.map(per)])
  dettagli.push(['**Totale**',...differenze.map(k=>tripla(totale[k],x=>scarto(x.pp)))])
  return [
    '## Differenze appaiate fra E e R',
    'Su ciascuna delle 96 radici comuni si sottrae il punteggio di R da quello di E contro lo stesso avversario e con lo stesso colore. Si includono tutte le coppie, anche quelle identiche. A e C pesano ciascuno per metà nella media. I valori sono in punti percentuali (pp). Il segno positivo favorisce E, quello negativo R. La parità è zero.',
    'Ogni cella della sintesi riporta **coppie · differenza [IC 95%]**.',
    tabella(['Avversario','Entrambi i colori','Bianco','Nero'],righe),
    'Per famiglia, ogni terna segue l’ordine **entrambi i colori / Bianco / Nero**.',
    tabella(['Famiglia',...titoli],dettagli)
  ]
}

function spesa(profili) {
  const voci = profili.map(([voce,x])=>{
    assert.equal(x.turni,x.utili+x.senzaPunto)
    assert.equal(x.utili,x.arresti+x.ordinarie+x.estensioni)
    return [voce,intero(x.turni),intero(x.nodi),numero(x.nodiPerTurno),conteggio(x.senzaPunto,x.senzaPuntoPercento),
      intero(x.creditoResiduo)+' / '+intero(x.partiteConcluse),numero(x.creditoMedioResiduo)]
  })
  const frequenze = profili.map(([voce,x])=>[voce,intero(x.utili),...azioni.map(k=>conteggio(x[k],x.frequenze[k]))])
  return [
    tabella(['Serie e giocatore','Turni','Nodi','Nodi/turno','Senza punto (%)','Saldo / partite','Saldo medio'],voci),
    tabella(['Serie e giocatore','Punti utili','Arresti (%)','Ordinarie (%)','Estensioni (%)'],frequenze)
  ]
}

function controlli({serie,repliche,tolleranze,comparabile},chiavi) {
  const profili = [], bande = [], delta = [], esiti = []
  for (const k of chiavi) {
    if (k==='E-B') continue
    for (const giocatore of k.split('-').slice(0,2))
      profili.push([nomi[k]+' · '+giocatore,serie[k][giocatore]])
  }
  function scarti(nome,r) {
    const misura = k => {
      const v = scarto(r.scarti[k])
      return r.entroTolleranza[k]===false ? '**'+v+'**' : v
    }
    delta.push([nome,misura('nodiPercento'),...azioni.map(k=>misura(k+'PP')),
      scarto(r.altriScarti.senzaPuntoPP),scarto(r.altriScarti.creditoMedioResiduo)])
  }
  for (const replica of ['B1','B2']) {
    const k = 'E-'+replica, r = repliche[k]
    assert.deepEqual(r.E,serie[k].E)
    assert.deepEqual(r.B,serie[k][replica])
    esiti.push(replica+(r.comparabile?' comparabile':' non comparabile'))
    scarti('**'+replica+' · totale**',r)
    for (const f of fasce) {
      const x = r.fasce[f], voce = nomi[k]+' · fascia '+f+' · '
      bande.push([voce+'E',x.E],[voce+replica,x.B])
      scarti(replica+' · '+f,x)
    }
  }
  const soglia = tolleranze.arrestiPP
  for (const a of azioni) assert.equal(tolleranze[a+'PP'],soglia)
  assert.equal(comparabile,repliche['E-B1'].comparabile && repliche['E-B2'].comparabile)
  return [
    '## Spesa e azioni per serie',
    'Il costo medio e la quota di turni senza punto utile usano tutti i turni propri fuori libro. Le tre frequenze di azione usano solo i punti utili. I conteggi precedono le percentuali fra parentesi. I saldi finali sono in nodi. La colonna «Saldo / partite» indica il saldo cumulato e il denominatore della media. Un trattino indica un denominatore nullo.',
    ...spesa(profili),
    '## Spesa e azioni per fascia di credito',
    'La fascia indica le quote intere di credito disponibili prima del turno. Una quota vale 262.144 nodi. La fascia 3+ comprende tutti i saldi da tre quote in su. Il saldo finale va alla fascia dell’ultimo turno proprio di ciascuna partita.',
    ...spesa(bande),
    '## Scarti dei controlli rispetto a E',
    'Gli scarti sono calcolati come B meno E nelle stesse partite. Per i nodi per turno lo scarto è relativo alla media di E. Per le azioni e per i turni senza punto è in punti percentuali. Per il saldo finale medio è in nodi. Le tabelle precedenti riportano i denominatori per ciascun giocatore e fascia.',
    'Le soglie inclusive sono ±'+tolleranze.nodiPercento+'% sui nodi per turno e ±'+soglia+' pp su ciascuna delle tre azioni. Il **grassetto** evidenzia gli scarti oltre soglia prima dell’arrotondamento. La comparabilità richiede tutti e quattro i controlli validi sui totali di ciascuna replica. Gli scarti per fascia sono descrittivi.',
    tabella(['Replica · fascia','Nodi/turno %','Arresti pp','Ordinarie pp','Estensioni pp','Senza punto pp','Saldo medio'],delta),
    esiti.join('. ')+'.'+(comparabile?'':' L’attribuzione ai segnali di E è sospesa.')
  ]
}

export function dettaglio(famiglie,confronto) {
  const elenco = Object.keys(famiglie.perFamiglia).sort()
  assert.equal(elenco.length,24)
  const serie = Object.keys(nomi).filter(k=>famiglie.totale[k]!==null)
  return [
    '# AUTO-12 · Risultati per famiglia, colore e credito',
    '[Punteggi e differenze](famiglie.json) · [Spesa e controlli](confronto.json) · [Generatore](dettaglio.mjs)',
    ...punteggi(famiglie,elenco,serie),
    ...appaiate(famiglie.differenze,elenco),
    ...controlli(confronto,serie)
  ].join('\n\n')+'\n'
}

if (import.meta.main) {
  const leggi = nome => JSON.parse(readFileSync(new URL(nome,import.meta.url),'utf8'))
  process.stdout.write(dettaglio(leggi('famiglie.json'),leggi('confronto.json')))
}
