import assert from 'node:assert/strict'
import { join } from 'node:path'
import { p, root } from '../auto01/comune.mjs'
import { valuta } from '../auto04/diagnosi.mjs'

const ricerche=['AlphaBeta','SogliaConferma']
const bersagli=['seguito','esito','media']
const somma=(righe,f)=>righe.reduce((s,r)=>s+f(r),0)
const conta=(righe,f)=>righe.filter(f).length
const vicino=(a,b)=>assert(Math.abs(a-b)<1e-12,`Errori non ricostruiti: ${a} e ${b}`)
const dizionario=(nomi,f)=>Object.fromEntries(nomi.map(k=>[k,f(k)]))
const categorie=['migliora','pari','peggiora']
const segno=d=>d>0?'migliora':d<0?'peggiora':'pari'
const previsore=nome=>valuta(nome==='C'?null:join(root,'runs/AUTO-05',nome,'rete.bin'))

function perdite(q,r) {
  const seguito=(q-r.seguito)**2, esito=(q-r.esito)**2
  return {seguito,esito,media:(seguito+esito)/2}
}

// Le partite restano nella famiglia di origine. Si calcola il peso una volta
// sul campione intero, prima della distinzione fra mosse uguali e diverse.
export function prepara(storie,indice,prima,dopo,comune=false,dettaglio) {
  const gruppi=Map.groupBy(storie,r=>r.famiglia)
  const dati=[]
  for(const g of gruppi.values()) {
    const partite=Map.groupBy(g,r=>r.partita)
    for(const giocata of partite.values()) {
      const peso=1/(gruppi.size*partite.size*giocata.length)
      for(const r of giocata) {
        const {id,fen}=r
        const {mosse,giudizi}=indice.get(id)
        if(!comune) assert.equal(mosse.PVS,r.giocata)
        const distinte=new Map()
        for(const k of comune?['rete',...ricerche]:['rete']) {
          const m=mosse[k], {classe,y}=giudizi[k]
          assert(m && [-1,0,1].includes(y))
          assert.equal(m===mosse.PVS,classe==='invariata')
          assert(['invariata','incerta','neutra','stima','dimostrata'].includes(classe))
          if(!['stima','dimostrata'].includes(classe)) assert.equal(y,0)
          if(classe==='stima') assert.notEqual(y,0)
          if(distinte.has(m)) assert.deepEqual(distinte.get(m),[classe,y])
          distinte.set(m,[classe,y])
        }
        const a=prima(fen), b=dopo(fen), q=p(a), v=p(b)
        if(!comune) assert.equal(q,r.previsione)
        const iniziali=perdite(q,r), finali=perdite(v,r)
        const delta=dizionario(bersagli,k=>iniziali[k]-finali[k])
        dettaglio?.({id,peso,cpPrima:a,cpDopo:b,probabilitaPrima:q,probabilitaDopo:v,delta})
        dati.push({id,peso,mosse,giudizi,statiche:a!==b,probabilita:q!==v,
          uguale:mosse.rete===mosse.PVS,iniziali,finali,delta})
      }
    }
  }
  vicino(somma(dati,r=>r.peso),1)
  return dati
}

function bilancio(dati,metodo='rete') {
  const g=dati.map(r=>r.giudizi[metodo])
  const classi=dizionario(['invariata','incerta','neutra','stima','dimostrata'],k=>conta(g,x=>x.classe===k))
  const guadagni=conta(g,x=>x.y===1), regressioni=conta(g,x=>x.y===-1)
  const uguali=classi.invariata, diverse=g.length-uguali
  const neutri=conta(g,x=>!x.y && (x.classe==='neutra'||x.classe==='dimostrata'))
  const incerti=classi.incerta
  assert.equal(guadagni+regressioni+neutri+incerti,diverse)
  return {n:g.length,uguali,diverse,guadagni,regressioni,neutri,incerti,saldo:guadagni-regressioni,classi}
}

export function statistiche(dati) {
  vicino(somma(dati,r=>r.peso),1)
  const mosse=bilancio(dati)
  const errori=dizionario(bersagli,k=>{
    const prima=somma(dati,r=>r.peso*r.iniziali[k]), dopo=somma(dati,r=>r.peso*r.finali[k])
    const riduzione=prima-dopo
    const contributo=a=>somma(a,r=>r.peso*r.delta[k])
    const uguali=contributo(dati.filter(r=>r.uguale))
    const diverse=contributo(dati.filter(r=>!r.uguale))
    vicino(uguali+diverse,riduzione)
    const incrocio=dizionario(categorie,classe=>{
      const a=dati.filter(r=>segno(r.delta[k])===classe)
      return {...bilancio(a),riduzione:contributo(a)}
    })
    for(const campo of ['n','uguali','diverse','guadagni','regressioni','neutri','incerti','saldo'])
      assert.equal(somma(Object.values(incrocio),a=>a[campo]),mosse[campo])
    vicino(somma(Object.values(incrocio),a=>a.riduzione),riduzione)
    return {prima,dopo,riduzione,uguali,diverse,incrocio}
  })
  for(const campo of ['prima','dopo','riduzione','uguali','diverse'])
    vicino(errori.media[campo],(errori.seguito[campo]+errori.esito[campo])/2)
  const statiche=conta(dati,r=>r.statiche), probabilita=conta(dati,r=>r.probabilita)
  const perStatica={variata:bilancio(dati.filter(r=>r.statiche)),invariata:bilancio(dati.filter(r=>!r.statiche))}
  return {n:dati.length,statiche,probabilita,perStatica,mosse,errori}
}

// Unità di conto primaria = storia. Per distinguere l'accordo sulla stessa
// mossa da due opportunità diverse riportiamo anche il numero di figli.
export function sovrapposizioni(dati) {
  function ripartisci(condizione) {
    const esito={nessuna:0,soloAlphaBeta:0,soloSogliaConferma:0,entrambeStessa:0,entrambeDiverse:0}
    for(const r of dati) {
      const [a,b]=ricerche.map(k=>condizione(r,k))
      if(a && b) {
        if(r.mosse.AlphaBeta===r.mosse.SogliaConferma) esito.entrambeStessa++
        else esito.entrambeDiverse++
      } else if(a) esito.soloAlphaBeta++
      else if(b) esito.soloSogliaConferma++
      else esito.nessuna++
    }
    const storie=dati.length-esito.nessuna
    return {...esito,storie,figli:storie+esito.entrambeDiverse}
  }
  const coincide=(r,k)=>!r.uguale && r.mosse.rete===r.mosse[k]
  const migliore=(r,k)=>r.giudizi[k].y>0
  const sfugge=(r,k)=>migliore(r,k) && r.giudizi.rete.y<=0
  return {
    condivise:ripartisci(coincide),
    guadagniCondivisi:ripartisci((r,k)=>coincide(r,k) && r.giudizi.rete.y>0),
    regressioniCondivise:ripartisci((r,k)=>coincide(r,k) && r.giudizi.rete.y<0),
    miglioriRicerche:ripartisci(migliore),
    sfuggite:ripartisci(sfugge),
    sfuggiteConMossaInvariata:ripartisci((r,k)=>sfugge(r,k) && r.uguale),
    sfuggiteConRegressione:ripartisci((r,k)=>sfugge(r,k) && r.giudizi.rete.y<0),
    altreMigliori:ripartisci((r,k)=>migliore(r,k) && r.mosse.rete!==r.mosse[k]),
    guadagniSoloRete:conta(dati,r=>r.giudizi.rete.y>0 && !ricerche.some(k=>migliore(r,k))),
    tutteUguali:conta(dati,r=>new Set(Object.values(r.mosse)).size===1)
  }
}

function convalida(s,scelta,selezione) {
  assert.equal(selezione.scelta,scelta)
  const prima=selezione.riferimento.controllo
  const controllo=selezione.prove.find(r=>r.nome===scelta).controllo
  const dopo=controllo.misure
  assert.equal(s.n,prima.n)
  assert.equal(s.n,dopo.n)
  assert.equal(s.probabilita,dopo.cambi)
  for(const k of bersagli) {
    vicino(s.errori[k].prima,prima[k])
    vicino(s.errori[k].dopo,dopo[k])
  }
  vicino(s.errori.media.riduzione,controllo.delta)
}

export function diagnosi({cicli,comune},righe,dettaglio) {
  const indice=new Map(righe.map(r=>[r.id,r]))
  const ids=[...cicli.flatMap(c=>c.storie),...comune].map(r=>r.id)
  assert.deepEqual([cicli.length,comune.length,ids.length],[6,372,2657])
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(righe.length,ids.length)
  assert.deepEqual(new Set(indice.keys()),new Set(ids))
  const tutte=[]
  const perCiclo=cicli.map(({i,genitore,scelta,storie,selezione,sfida})=>{
    const d=prepara(storie,indice,previsore(genitore),previsore(scelta),false,dettaglio)
    const s=statistiche(d)
    convalida(s,scelta,selezione)
    tutte.push(...d.map(r=>({...r,peso:r.peso/cicli.length})))
    return {i,genitore,scelta,sfida,...s}
  })
  const campione=prepara(comune,indice,previsore('C'),previsore('D51'),true,dettaglio)
  return {cicli:perCiclo,totale:statistiche(tutte),comune:{
    riferimento:'C',variante:'D51',bersagli:'R24',...statistiche(campione),
    ricerche:dizionario(ricerche,k=>bilancio(campione,k)),
    sovrapposizioni:sovrapposizioni(campione)}}
}
