// I risultati delle partite finali non entrano in nessuno dei tre campioni.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { root, sha, hash, peso, opzioni, go } from '../auto01/comune.mjs'
import { recupera } from '../pilota/archivio.mjs'
import { Chess } from '../qualita/base.mjs'
import { recordPosition } from '../banco/ripetizioni.mjs'
import { position, legalAnswer } from '../banco/partite.mjs'
import { parse } from '../banco/risposta.mjs'
import { ricostruisci } from '../auto01/scelte.mjs'
import { confronto } from '../auto02/ricerca.mjs'
import { richiesta } from '../auto06/ricerca.mjs'
import { keys } from '../replica/simmetrie.mjs'

const quota=2097152
const manifesti={
  'AUTO-03':'df25bebbbed508decb14c8cb00ed98fe68bad788bd58d6dded8b9a3e5c4d597f',
  'AUTO-05':'6695d404756fff87afd257bc04480ea3bf1282b6aae77b4ed3d2e945edbdcda1',
  'AUTO-06':'9a1cf3639e94cef268d43adf13904f9b322d1b0e58c38cd94200944ab5276bb6'
}
const numero=i=>String(i).padStart(4,'0')
const firma=x=>sha(JSON.stringify(x))
const famiglie=righe=>[...new Set(righe.map(r=>r.famiglia))].sort()

function archivio(nome,impronte) {
  const dir=join(root,'runs',nome), indice=readFileSync(join(dir,'SHA256SUMS'))
  assert.equal(sha(indice),manifesti[nome])
  const attese=new Map(indice.toString().trimEnd().split('\n').map(s=>s.split('  ').reverse()))
  function apri(file) {
    const path=join(dir,file), chiave=nome+'/'+file, impronta=hash(path)
    assert.equal(impronta,attese.get(file),chiave)
    impronte[chiave]=impronta
    return path
  }
  const testo=file=>{
    const b=readFileSync(apri(file))
    return file.endsWith('.gz')?gunzipSync(b).toString():b.toString()
  }
  return {testo,json:file=>JSON.parse(testo(file)),registro:file=>recupera(apri(file))}
}

function muovi(b,m) {
  assert.equal(b.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]}).lan,m)
}

// Una sola riproduzione di ciascuna partita, con i contatori di ripetizione.
// Controlliamo anche le radici su cui tutte le ricerche concordavano.
function rigioca(storie,visita) {
  for(const gruppo of Map.groupBy(storie,r=>r.partita).values()) {
    gruppo.sort((a,b)=>a.ply-b.ply)
    const b=new Chess(), storia=gruppo.at(-1).storia, history=new Map()
    let j=0
    recordPosition(history,b)
    for(const r of gruppo) {
      assert(r.storia.length>=j && r.ply===r.storia.length+1)
      assert.deepEqual(r.storia,storia.slice(0,r.ply-1))
      assert.equal(r.famiglia,gruppo[0].famiglia)
      while(j<r.storia.length) {
        muovi(b,storia[j++])
        recordPosition(history,b)
      }
      assert.equal(b.fen(),r.fen)
      assert.equal(b.turn(),j%2?'b':'w')
      visita(r,b,history)
      assert.equal(b.fen(),r.fen)
    }
  }
}

function radice(q,modo,storia) {
  assert.equal(q.go,'go nodes '+go)
  assert.equal(q.position,position(storia))
  assert.equal(q.timeoutMs,120000)
  const v=parse(q,modo)
  assert.equal(v.ttbytes,120*1024**2)
  assert(v.nodes===go || (v.decisions===128 && v.nodes>0 && v.nodes<go))
  return v.move
}

// Controllo indipendente della convenzione di AUTO-04/06. Il motore al
// figlio è dalla parte opposta alla radice, anche se alla radice tocca al Nero.
export function controllaFiglio(r,m,f,q,b,history) {
  muovi(b,m)
  const fen=b.fen(), mosse=[...r.storia,m]
  assert.equal(fen,f.fen)
  if(q===null) {
    const ref=ricostruisci(mosse), fine=ref.end()
    assert(fine)
    const cp=fine.reason==='matto'?30000:0
    assert.deepEqual(f,{fen,cp,precedente:cp,prova:fine.reason,stabile:true,nodi:0,d:0})
  } else {
    assert.equal(q.position,position(mosse))
    assert.equal(q.go,'go nodes '+quota)
    assert.equal(q.timeoutMs,120000)
    const ripetizioni=new Map(history)
    assert(recordPosition(ripetizioni,b)<3 && !b.isDrawByFiftyMoves())
    const v=legalAnswer(b,q,'PVS',ripetizioni)
    assert(v.nodes===quota || (v.nodes>0 && v.nodes<quota && v.decisions===128))
    assert(v.levels.length && v.levels.every(l=>l.lower===l.upper))
    const last=v.levels.at(-1), pen=v.levels.at(-2)
    muovi(b,v.move)
    const prova=b.isCheckmate()?'matto in una':null
    const cp=prova?-30000:(-last.lower || 0), precedente=pen?(-pen.lower || 0):cp
    const stabile=Boolean(prova || (pen && Math.abs(cp-precedente)<=45))
    assert.deepEqual(f,{fen,cp,precedente,prova,stabile,nodi:v.nodes,d:v.decisions,
      risposta:v.move,seguito:b.fen()})
    b.undo()
  }
  b.undo()
  return {mossa:m,fen,cp:f.cp,precedente:f.precedente,nodi:f.nodi,stabile:f.stabile,prova:f.prova}
}

// Il filtro è sul valore di ciascun figlio. Il divario non ha una soglia.
export function motivi(figli) {
  const scarti=[]
  if(figli.length!==2) scarti.push('numero figli '+figli.length)
  for(const f of figli) {
    if(!f.stabile) scarti.push(f.mossa+' instabile')
    if(f.prova) scarti.push(f.mossa+' prova')
    if(f.nodi!==quota) scarti.push(f.mossa+' nodi '+f.nodi)
    if(!(Math.abs(f.cp)<28001)) scarti.push(f.mossa+' valore '+f.cp)
  }
  return scarti
}

function raccogli(controlli,origine,lista,righe) {
  const gruppo={n:righe.length,ammesse:0,escluse:0}
  controlli.origini[origine]=gruppo
  for(const {id,partita,ply,famiglia,fen,storia,figli} of righe) {
    const cause=motivi(figli)
    if(cause.length) {
      gruppo.escluse++
      controlli.scarti.push({id,motivi:cause})
    } else {
      gruppo.ammesse++
      figli.sort((a,b)=>a.mossa<b.mossa?-1:1)
      assert.notEqual(figli[0].mossa,figli[1].mossa)
      lista.push({id,origine,partita,ply,famiglia,fen,storia,figli})
    }
  }
}

function daCinque(a,impronta,eseguibili,controlli) {
  const elenco=[]
  for(let i=1;i<=5;i++) {
    const dir='ciclo'+i+'/', percorsi=i<3?'DR':'D', base=dir+percorsi+'/'
    const origine='AUTO-05/'+base+'confronti.json.gz'
    const {genitore,pool}=a.json(dir+'D/studio.json.gz')
    assert.equal(genitore,'C')
    const posizioni=new Map(pool.map(p=>[p.partita+'/'+p.ply,p]))
    assert.equal(posizioni.size,pool.length)
    const radici=a.json(base+'radici.json.gz'), risultati=a.json(base+'confronti.json.gz')
    const archivio=a.registro(base+'dialoghi.gz'), chiave=firma([impronta,radici])
    assert.equal(archivio.length,radici.length)
    assert.equal(risultati.length,radici.length)
    const giochi=[1,33].flatMap(k=>a.testo('studio'+i+'/uci/'+numero(k)+'.jsonl.gz')
      .trimEnd().split('\n').map(s=>JSON.parse(s)))
    const righe=risultati.map(({figli,confronto:esito,...r},j)=>{
      assert.deepEqual(r,radici[j])
      assert.equal(archivio[j].chiave,chiave)
      assert.equal(archivio[j].indice,j)
      assert.equal(archivio[j].risposte.length,2)
      const p=posizioni.get(r.id)
      assert(p && posizioni.delete(r.id))
      const {partita,ply,famiglia}=p
      const g=giochi[partita-1], t=ply-1-g.mosse.length
      assert.deepEqual([g.id,g.famiglia,g.bianco,g.nero,g.impronta],[partita,famiglia,'C','C',impronta])
      assert.deepEqual([g.pesi.C,g.eseguibili.C,g.options],[eseguibili.pesi,eseguibili.C,opzioni])
      assert(t>=0)
      assert.deepEqual(r.storia,g.mosse.concat(g.replies.slice(0,t).map(q=>q.move)))
      assert.equal(radice(g.replies[t],'PVS',r.storia),p.giocata)
      assert.equal(r.fen,p.fen)
      assert.equal(r.segno,r.fen.split(' ')[1]==='w'?1:-1)
      assert.deepEqual(r.mosse,[p.giocata,p.rivale])
      assert.equal(new Set(r.mosse).size,2)
      assert.equal(figli.length,2)
      assert.equal(firma(esito),firma(confronto(...figli)))
      const id='A5/'+base+r.id
      assert(r.richieste.length && r.richieste.every(x=>percorsi.includes(x)))
      if(r.richieste.length>1) controlli.riusi.push({id,richieste:r.richieste})
      return {...r,id,partita,ply,famiglia,figli,j}
    })
    for(const k of percorsi) assert.equal(righe.filter(r=>r.richieste.includes(k)).length,128)
    rigioca(righe,(r,b,h)=>{
      r.figli=r.mosse.map((m,k)=>controllaFiglio(r,m,r.figli[k],archivio[r.j].risposte[k],b,h))
    })
    raccogli(controlli,origine,elenco,righe)
  }
  return elenco
}

function daSei(a,impronta,blocco,memoria,controlli) {
  const {nome,storie,variante,genitore}=blocco
  const origine='AUTO-06/'+nome+'/giudizi.json.gz'
  const esiti=a.json(nome+'/giudizi.json.gz'), attesa=firma([impronta,blocco])
  const metodi=genitore?['rete']:['PVS',...(variante?['rete']:[]),'AlphaBeta','SogliaConferma']
  assert.equal(esiti.length,storie.length)
  const righe=[]
  for(let i=0;i<storie.length;i+=128) {
    const lotto=a.registro(nome+'/uci/'+numero(i+1)+'.gz')
    assert.equal(lotto.length,Math.min(128,storie.length-i))
    for(const [j,{id,firma,completo,risposte}] of lotto.entries()) {
      const r=storie[i+j], {mosse,figli,giudizi}=esiti[i+j]
      assert.deepEqual([firma,completo,id],[attesa,true,r.id])
      assert.equal(id,esiti[i+j].id)
      let indice=0
      function cerca(q) {
        const raw=risposte[indice++], {lines,ns,fonte,...parametri}=raw
        assert.deepEqual(parametri,q)
        if(fonte) {
          const originale=memoria.get(q.position)
          assert.deepEqual(originale,{id:fonte,lines,ns})
          controlli.riusi.push({id,fonte,position:q.position})
        } else if(variante && q.go==='go nodes '+quota) {
          assert(!memoria.has(q.position))
          memoria.set(q.position,{id,lines,ns})
        }
        return raw
      }
      if(genitore) {
        assert.equal(r.risposta.engine,genitore)
        assert.equal(radice(r.risposta,'PVS',r.storia),mosse.PVS)
        assert.equal(mosse.PVS,r.giocata)
      }
      for(const k of metodi) {
        const modo=k==='rete'?'PVS':k
        const raw=cerca(richiesta(k==='rete'?variante:'C',modo,r.storia,go))
        assert.equal(radice(raw,modo,r.storia),mosse[k])
      }
      const distinte=[...new Set(Object.values(mosse))]
      assert.deepEqual(Object.keys(figli),distinte.length>1?distinte:[])
      for(const [k,g] of Object.entries(giudizi))
        assert.deepEqual(g,confronto(figli[mosse.PVS],figli[mosse[k]]))
      const controllare=Object.entries(figli).map(([m,f])=>{
        const q=f.nodi?cerca(richiesta('C','PVS',[...r.storia,m],quota)):null
        return {m,f,q}
      })
      assert.equal(indice,risposte.length)
      righe.push({...r,controllare})
    }
  }
  rigioca(righe,(r,b,h)=>{
    r.figli=r.controllare.map(({m,f,q})=>controllaFiglio(r,m,f,q,b,h))
  })
  const lista=[]
  raccogli(controlli,origine,lista,righe)
  return lista
}

// Confronto delle orbite di tutte le radici e dei due figli. Nella verifica
// si protegge ogni possibile mossa legale prima di interpellare P o V.
function posizioni(r) {
  const figli=r.figli??new Chess(r.fen).moves({verbose:true}).map(m=>({mossa:m.lan,fen:m.after}))
  return [{fen:r.fen,mossa:null},...figli].map(({fen,mossa})=>({
    id:r.id,mossa,fen,...keys(fen)
  }))
}

function incrocio(a,b) {
  return {id:a.id,mossa:a.mossa,altro:b.id,altraMossa:b.mossa,
    tipo:a.fen===b.fen?'fen':a.key===b.key?'trasposizione':'simmetria',orbita:a.orbit}
}

export function separa(verifica,studio,diagnosi,controlli) {
  const campioni={}, protette=new Map(), storie=new Map()
  const ids=new Set()
  for(const [nome,lista] of Object.entries({verifica,studio,diagnosi})) {
    const locali=new Map(), ritenute=campioni[nome]=[]
    for(const r of lista) {
      assert(!ids.has(r.id))
      ids.add(r.id)
      const linea=r.storia.join(' '), precedente=storie.get(linea)
      const pos=posizioni(r)
      const conflitti=pos.filter(x=>protette.has(x.orbit)).map(x=>incrocio(x,protette.get(x.orbit)))
      if(precedente || conflitti.length) {
        assert.notEqual(nome,'verifica')
        const motivi=[...new Set(conflitti.map(c=>c.tipo))]
        if(precedente) motivi.unshift('storia ripetuta')
        controlli.scarti.push({id:r.id,motivi,precedente:precedente??null,conflitti})
        continue
      }
      storie.set(linea,r.id)
      ritenute.push(r)
      for(const x of pos) {
        const prima=locali.get(x.orbit)
        if(prima) controlli.collisioniInterne.push({campione:nome,...incrocio(x,prima)})
        else locali.set(x.orbit,x)
      }
    }
    for(const [k,x] of locali) {
      assert(!protette.has(k))
      protette.set(k,x)
    }
    const partite=new Set(ritenute.map(r=>(r.origine??nome)+'/'+r.partita))
    const bianche=ritenute.filter(r=>r.fen.split(' ')[1]==='w').length
    const quasiPari=nome==='verifica'?null:ritenute.filter(r=>Math.abs(r.figli[0].cp-r.figli[1].cp)<40).length
    controlli.ripartizione[nome]={candidate:lista.length,n:ritenute.length,partite:partite.size,
      famiglie:famiglie(ritenute),bianche,nere:ritenute.length-bianche,orbite:locali.size,quasiPari}
  }
  return campioni
}

export function dati() {
  const impronte={}, controlli={manifesti,impronte,origini:{},riusi:[],scarti:[],collisioniInterne:[],ripartizione:{}}
  const a3=archivio('AUTO-03',impronte), a5=archivio('AUTO-05',impronte), a6=archivio('AUTO-06',impronte)
  const p5=a5.json('piano.json'), p6=a6.json('piano.json')
  assert.deepEqual(p6.eseguibili,p5.eseguibili)
  assert.equal(p5.eseguibili.pesi,hash(peso))
  assert.equal(p5.eseguibili.base,'e22deec7f97f349a35d3035d3a855d3a6123278e')
  for(const p of [p5,p6]) assert.deepEqual([p.quota,p.figlio,p.thread,p.ttMiB,p.ponder],[go,quota,1,120,false])
  const {righe,validazione}=a3.json('sviluppo/campione.json.gz')
  assert.equal(righe.length,7680)
  assert.equal(new Set(righe.map(r=>r.orbita)).size,7680)
  const riservate=[], storie=[]
  for(const r of righe) {
    const {id,partita,ply,famiglia,storia,fen}=r
    assert.equal(r.validazione,validazione.includes(famiglia))
    assert.equal(keys(fen).orbit,r.orbita)
    const lista=r.validazione?riservate:storie
    lista.push({id:(r.validazione?'V/':'S/')+id,storia,fen,famiglia,partita,ply})
  }
  const apprendimento=a6.json('studio.json.gz')
  assert.deepEqual(storie,apprendimento)
  assert.deepEqual([riservate.length,storie.length],[1760,5920])
  rigioca(riservate,()=>{})
  assert.equal(Map.groupBy(riservate,r=>r.partita).size,110)
  for(const gruppo of Map.groupBy(riservate,r=>r.partita).values()) assert.equal(gruppo.length,16)
  const cinque=daCinque(a5,impronte['AUTO-05/piano.json'],p5.eseguibili,controlli)
  const sei=daSei(a6,impronte['AUTO-06/piano.json'],{nome:'studio',storie:apprendimento},new Map(),controlli)
  assert.deepEqual([cinque.length,sei.length],[634,224])
  const studio=[...cinque,...sei]
  assert.equal(famiglie(studio).length,8)
  const blocchi=a6.json('controlli.json.gz'), memoria=new Map()
  assert.deepEqual(blocchi.map(x=>x.nome),['D1','D2','D3','D4','D5','D6','R6'])
  const diagnosi=blocchi.flatMap(x=>daSei(a6,impronte['AUTO-06/piano.json'],x,memoria,controlli))
  controlli.primaDelleIntersezioni={auto05:cinque.length,auto06:sei.length,
    studio:studio.length,diagnosi:diagnosi.length,famiglie:famiglie(studio)}
  const risultato=separa(riservate,studio,diagnosi,controlli)
  assert.equal(risultato.verifica.length,1760)
  assert.equal(famiglie(risultato.verifica).length,2)
  const ammesse=risultato.studio.length+risultato.diagnosi.length
  assert.equal(ammesse+controlli.scarti.length,Object.values(controlli.origini).reduce((s,x)=>s+x.n,0))
  return {...risultato,controlli}
}
