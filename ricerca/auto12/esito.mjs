import assert from 'node:assert/strict'
import { random } from '../banco/piano.mjs'
import { punteggio } from '../auto04/esito.mjs'
import { minimo, quota } from '../auto03/ricerca.mjs'
import { confrontoAzioni as scarti10 } from '../auto10/esito.mjs'

const seme = 22081, repliche = 10000
const coppie = ['E-A','E-C','E-R','R-A','R-C','E-B1','E-B2']
const controlli = ['E-B1','E-B2']
const colori = ['bianco','nero']
const comuni = 'E-A-comuni'
const singole = ['E-A',comuni,...coppie.slice(1)]
const prove = [...singole,'E-B']
const scarti = ['A','C','media']
const tabella = (chiavi, calcola) => Object.fromEntries(chiavi.map(k => [k, calcola(k)]))
const coppia = g => g.chi + '-' + g.avversario

function verifica(partite, sim, coincidenti) {
  assert.equal(typeof coincidenti,'boolean')
  const confronti = coincidenti ? coppie.filter(k => !k.includes('R')) : coppie
  assert.equal(partite.length, coincidenti ? 864 : 1440)
  assert.equal(sim.partite,partite.length)
  assert(Number.isSafeInteger(sim.anomalie) && sim.anomalie >= 0)
  assert.equal(sim.massimoPartite,12)
  assert.equal(sim.massimoRicerche,12)
  assert(sim.nsDodici > 0)
  const radici = new Map(), id = new Set()
  let turni = 0
  for (const g of partite) {
    assert(Number.isInteger(g.id) && g.id >= 1 && g.id <= partite.length && !id.has(g.id))
    id.add(g.id)
    assert.equal(g.fase,'torneo')
    assert(Number.isInteger(g.apertura) && g.apertura >= 1 && g.apertura <= 144)
    assert.equal(g.comune,g.apertura <= 96)
    assert(g.replies.length && g.replies.length === g.tempi.length)
    turni += g.replies.length
    const k = coppia(g)
    assert(g.comune ? confronti.includes(k) : k === 'E-A')
    assert.deepEqual([g.bianco,g.nero].sort(),[g.chi,g.avversario].sort())
    if (!radici.has(g.apertura)) radici.set(g.apertura,{prima:g,viste:new Set()})
    const {prima,viste} = radici.get(g.apertura)
    assert.equal(prima.famiglia,g.famiglia)
    assert.equal(prima.fen,g.fen)
    assert.deepEqual(prima.mosse,g.mosse)
    const chiave = k + '/' + g.bianco
    assert(!viste.has(chiave),'Confronto duplicato a radice e colore uguali')
    viste.add(chiave)
    for (const q of g.replies) assert(q.engine===g.bianco || q.engine===g.nero)
  }
  assert.equal(sim.turni,turni)
  const prime = [...radici.values()].map(x=>x.prima)
  assert.equal(new Set(prime.map(g=>g.fen)).size,144)
  for (const {prima,viste} of radici.values()) assert.equal(viste.size, prima.comune ? 2*confronti.length : 2)
  const famiglie = Map.groupBy(prime,g=>g.famiglia)
  assert.equal(famiglie.size,24)
  for (const radici of famiglie.values()) {
    assert.equal(radici.length,6)
    assert.equal(radici.filter(g=>g.comune).length,4)
  }
}

// Ogni insieme contiene le righe originali. Se R coincide con E,
// il punteggio secondario usa le stesse righe del sottoinsieme comune.
function insiemi(partite,coincidenti) {
  const righe = Object.fromEntries(Map.groupBy(partite,coppia))
  righe[comuni] = righe['E-A'].filter(g=>g.comune)
  if (coincidenti) {
    righe['R-A'] = righe[comuni]
    righe['R-C'] = righe['E-C']
    righe['E-R'] = null
  }
  return righe
}

function media(x,y) {
  assert.equal(x.n,y.n)
  const somma = tabella(['n','vinte','patte','perse','punti'],k=>x[k]+y[k])
  return {...somma,percentuale:100*somma.punti/somma.n}
}

function punteggi(insieme) {
  const serie = tabella(singole,k=>{
    const gruppo = insieme[k]
    if (!gruppo) return null
    const chi = gruppo[0].chi
    return {...punteggio(gruppo,chi),...tabella(colori,c=>punteggio(gruppo.filter(g=>g[c]===chi),chi))}
  })
  const a = serie['E-B1'], b = serie['E-B2']
  serie['E-B'] = {...media(a,b),...tabella(colori,c=>media(a[c],b[c]))}
  return serie
}

// Le numerosità sono identiche anche entro famiglia e colore.
// Operiamo sui mezzi punti per evitare residui numerici alla parità.
function differenze(serie) {
  const delta = c => {
    const v = k => c ? serie[k][c] : serie[k]
    const n = v(comuni).n
    for (const k of ['R-A','E-C','R-C']) assert.equal(v(k).n,n)
    const a = v(comuni).punti-v('R-A').punti, b = v('E-C').punti-v('R-C').punti
    return {A:{n,pp:100*a/n}, C:{n,pp:100*b/n}, media:{n:2*n,pp:100*(a+b)/(2*n)}}
  }
  const d = delta()
  for (const c of colori) {
    const x = delta(c)
    for (const k of scarti) d[k][c] = x[k]
  }
  return d
}

function intervallo(v,parita) {
  assert.equal(v.length,repliche)
  v.sort((a,b)=>a-b)
  const ic = [v[249],v[9749]]
  const positivo = parita===0 ? 'favorevole a E' : 'favorevole'
  const negativo = parita===0 ? 'favorevole a R' : 'sconfitta'
  const lettura = ic[0]>parita ? positivo : ic[1]<parita ? negativo : 'incerto'
  return {ic,includePareggio:lettura==='incerto',lettura}
}

function risultati(partite,coincidenti) {
  const gruppi = Map.groupBy(partite,g=>g.famiglia)
  const nomi = [...gruppi.keys()].sort()
  const totale = punteggi(insiemi(partite,coincidenti))
  const perFamiglia = tabella(nomi,f=>punteggi(insiemi(gruppi.get(f),coincidenti)))
  const delta = differenze(totale)
  const attive = prove.filter(k=>totale[k]), dirette = attive.filter(k=>k!=='E-B')
  const campioni = tabella([...attive,...scarti],()=>({tutti:[],bianco:[],nero:[]}))
  const estrai = random(seme)
  for (let i=0;i<repliche;i++) {
    // Le stesse 24 famiglie, con reinserimento, per tutti i confronti.
    const punti = tabella(dirette,()=>({bianco:0,nero:0}))
    for (let j=0;j<24;j++) {
      const gruppo = perFamiglia[nomi[Math.floor(24*estrai())]]
      for (const k of dirette) {
        punti[k].bianco += gruppo[k].bianco.punti
        punti[k].nero += gruppo[k].nero.punti
      }
    }
    punti['E-B'] = tabella(colori,c=>punti['E-B1'][c]+punti['E-B2'][c])
    for (const k of attive) {
      punti[k].tutti = punti[k].bianco+punti[k].nero
      campioni[k].tutti.push(100*punti[k].tutti/totale[k].n)
      for (const c of colori) campioni[k][c].push(100*punti[k][c]/totale[k][c].n)
    }
    for (const c of ['tutti',...colori]) {
      const n = c==='tutti' ? totale[comuni].n : totale[comuni][c].n
      const a = punti[comuni][c]-punti['R-A'][c], b = punti['E-C'][c]-punti['R-C'][c]
      campioni.A[c].push(100*a/n)
      campioni.C[c].push(100*b/n)
      campioni.media[c].push(100*(a+b)/(2*n))
    }
  }
  function sintesi(righe,chiavi,parita) {
    return tabella(chiavi,k=>{
      if (!righe[k]) return null
      Object.assign(righe[k],intervallo(campioni[k].tutti,parita))
      for (const c of colori) Object.assign(righe[k][c],intervallo(campioni[k][c],parita))
      const {bianco,nero,...tutti} = righe[k]
      return tutti
    })
  }
  return {prove:sintesi(totale,prove,50), differenze:sintesi(delta,scarti,0),
    famiglie:{totale,perFamiglia,differenze:{totale:delta,perFamiglia:tabella(nomi,f=>differenze(perFamiglia[f]))}}}
}

const azioni = ['arresti','ordinarie','estensioni']
const fasce = ['0','1','2','3+']
const rapporto = (a,b) => b ? a / b : null
const tolleranze = {nodiPercento:5,arrestiPP:5,ordinariePP:5,estensioniPP:5}

function contatore() {
  return {turni:0,utili:0,senzaPunto:0,arresti:0,ordinarie:0,estensioni:0,
    nodi:0,partiteConcluse:0,creditoResiduo:0}
}

function registra(x,q) {
  x.turni++
  x.nodi += q.nodi
  if (q.utile) {
    x.utili++
    x[azioni[q.effettiva]]++
  } else x.senzaPunto++
}

function profilo(giochi,chi) {
  const totale = contatore(), bande = tabella(fasce,contatore)
  for (const g of giochi) {
    let credito=0, ultima
    for (const q of g.replies) {
      if (q.engine!==chi) continue
      assert.equal(q.tipo,chi==='C'?'C':'A')
      assert.equal(q.creditoPrima,credito)
      const a = q.effettiva
      assert([0,1,2].includes(a))
      if (chi==='C') assert.equal(a,1)
      else {
        assert.equal(q.traccia.credito,credito)
        assert.equal(q.traccia.a,a)
        assert.equal(q.traccia.d,q.utile?.d??0)
        assert.equal(q.traccia.n,q.utile?.n??0)
      }
      if (q.utile) {
        const {d,n} = q.utile
        assert(Number.isInteger(d) && d>0 && d<128)
        assert(Number.isInteger(n) && n>=minimo && n<quota && n<=q.nodi)
      } else assert.equal(a,1)
      const f = Math.min(3,Math.floor(credito/quota))
      if (chi==='B1' || chi==='B2') {
        const {richiesta,fascia} = q.estrazione
        assert.equal(fascia,f)
        assert([0,1,2].includes(richiesta) && (richiesta!==2 || credito>=quota))
        if (q.utile) assert.equal(a,richiesta)
      }
      assert(a!==2 || credito>=quota,'Estensione senza credito pregresso')
      assert(Number.isSafeInteger(q.nodi) && q.nodi>0 && (a===0 ? q.nodi===q.utile.n : q.nodi<=a*quota))
      ultima = bande[fasce[f]]
      registra(totale,q)
      registra(ultima,q)
      credito += quota-q.nodi
      assert.equal(q.creditoDopo,credito)
      assert(credito>=0)
    }
    totale.partiteConcluse++
    totale.creditoResiduo += credito
    // Se il giocatore non ha avuto turni propri non esiste una fascia finale.
    if (ultima) {
      ultima.partiteConcluse++
      ultima.creditoResiduo += credito
    }
  }
  assert.equal(totale.creditoResiduo,quota*totale.turni-totale.nodi)
  for (const x of [totale,...Object.values(bande)]) {
    assert.equal(x.turni,x.utili+x.senzaPunto)
    assert.equal(x.utili,x.arresti+x.ordinarie+x.estensioni)
    x.frequenze = tabella(azioni,k=>rapporto(100*x[k],x.utili))
    x.nodiPerTurno = rapporto(x.nodi,x.turni)
    x.senzaPuntoPercento = rapporto(100*x.senzaPunto,x.turni)
    x.creditoMedioResiduo = rapporto(x.creditoResiduo,x.partiteConcluse)
  }
  return {totale,bande}
}

export function confrontoAzioni(E,B) {
  const {scarti,entroTolleranza,altriScarti} = scarti10(E,B)
  return {E,B,scarti,entroTolleranza,altriScarti}
}

function confronti(partite,coincidenti) {
  const righe = insiemi(partite,coincidenti)
  const repliche = {}
  const serie = tabella(singole,k=>{
    const giochi = righe[k]
    if (!giochi) return null
    const [chi,avversario] = k.split('-')
    const x = profilo(giochi,giochi[0].chi)
    const y = profilo(giochi,avversario)
    if (controlli.includes(k)) {
      const totale = confrontoAzioni(x.totale,y.totale)
      const comparabile = Object.values(totale.entroTolleranza).every(v=>v===true)
      repliche[k] = {...totale,comparabile,
        fasce:tabella(fasce,f=>confrontoAzioni(x.bande[f],y.bande[f]))}
    }
    return {[chi]:x.totale,[avversario]:y.totale}
  })
  return {tolleranze,comparabile:controlli.every(k=>repliche[k].comparabile),repliche,serie}
}

function giudizio(p,d,confronto,anomalie,coincidenti) {
  const {comparabile,repliche} = confronto
  const criteri = {
    E:{completa:true,regolare:anomalie===0,controlloB1:repliche['E-B1'].comparabile,
      controlloB2:repliche['E-B2'].comparabile,limiteA:p['E-A'].ic[0]>50,limiteC:p['E-C'].ic[0]>50,
      limiteR:!coincidenti && p['E-R'].ic[0]>50,limiteB:p['E-B'].ic[0]>50,
      puntiB1:p['E-B1'].percentuale>50,puntiB2:p['E-B2'].percentuale>50},
    R:{completa:true,regolare:anomalie===0,limiteA:p['R-A'].ic[0]>50,limiteC:p['R-C'].ic[0]>50}
  }
  const motivi = (k,r) => {
    const motivo = {
      regolare:'Anomalie nel torneo.',
      controlloB1:'B1 fuori tolleranza o senza denominatore valido.',
      controlloB2:'B2 fuori tolleranza o senza denominatore valido.',
      limiteA:'Limite inferiore contro A al 50% o sotto.',
      limiteC:'Limite inferiore contro C al 50% o sotto.',
      limiteR:coincidenti ? 'Gli stessi parametri identificano E e R. Scontro diretto indeterminato.' :
        'Limite inferiore contro R al 50% o sotto.',
      limiteB:'Limite inferiore della media contro B al 50% o sotto.',
      puntiB1:'Punteggio contro B1 al 50% o sotto.',
      puntiB2:'Punteggio contro B2 al 50% o sotto.'
    }
    return Object.keys(r).filter(c=>!r[c]).map(c=>k+' · '+motivo[c])
  }
  const esclusioni = tabella(['E','R'],k=>motivi(k,criteri[k]))
  const candidatoE = esclusioni.E.length===0, segnalaR = esclusioni.R.length===0
  const attribuzioneSospesa = !comparabile || anomalie!==0
  const vantaggioEvolutivo = coincidenti || anomalie ? 'indeterminato' : p['E-R'].lettura
  const verdetto = (candidatoE ? 'E resta candidato.' : 'Si mantengono A e C.') +
    (segnalaR ? ' R è segnalato per una conferma indipendente.' : ' R non supera i criteri di conferma.')
  const note = ['Il confronto primario E–A è classificato come '+p['E-A'].lettura+'.']
  if (coincidenti) note.push('E e R coincidono. Il vantaggio evolutivo è indeterminato.')
  else {
    const ordine = x=>x>0?'E':x<0?'R':'parità'
    const diretto = ordine(p['E-R'].punti-p['E-R'].n/2)
    const controA = ordine(d.A.pp), controC = ordine(d.C.pp)
    note.push('Sulle aperture comuni, il segno delle differenze indica '+controA+' contro A, '+controC+
      ' contro C e '+ordine(d.media.pp)+' nella media. Lo scontro diretto indica '+diretto+'.')
  }
  if (attribuzioneSospesa) note.push('Attribuzione ai segnali di E sospesa.')
  note.push('Un intervallo che include la parità lascia il confronto incerto e non dimostra equivalenza.',
    'Le repliche di controllo riguardano solo E. Una singola genealogia non stabilisce la superiorità generale del metodo.')
  return {criteri,esclusioni,candidatoE,segnalaR,attribuzioneSospesa,vantaggioEvolutivo,verdetto,
    interpretazione:note.join(' ')}
}

export function riepilogo(partite,sim,coincidenti=false) {
  verifica(partite,sim,coincidenti)
  const confronto = confronti(partite,coincidenti)
  const {prove,differenze,famiglie} = risultati(partite,coincidenti)
  const {anomalie} = sim
  const esito = {primaria:'E-A',partite:partite.length,completa:true,seme,repliche,coincidenti,anomalie,
    prove,differenze,comparabile:confronto.comparabile,...giudizio(prove,differenze,confronto,anomalie,coincidenti)}
  return {esito,famiglie,confronto}
}
