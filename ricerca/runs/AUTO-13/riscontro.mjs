// Riscontro autonomo della campagna ufficiale. Nessun accesso all'archivio
// umano e nessuna dipendenza dal programma che ha prodotto il verdetto.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const url = name => new URL(name,import.meta.url)
const bytes = name => readFileSync(url(name))
const json = name => JSON.parse(bytes(name))
const text = name => gunzipSync(bytes(name)).toString('utf8')
const lines = name => text(name).trimEnd().split('\n')
const sha = data => createHash('sha256').update(data).digest('hex')
const digest = value => sha(JSON.stringify(value))
const sum = numbers => numbers.reduce((a,b)=>a+b,0)
const table = (keys,fn) => Object.fromEntries(keys.map(k=>[k,fn(k)]))
const hash = h => assert.match(h,/^[0-9a-f]{64}$/)
const positive = x => assert(Number.isSafeInteger(x) && x>0)
const close = (x,y) => assert(Number.isFinite(x) && Number.isFinite(y) && Math.abs(x-y)<1e-8)
const plan = json('piano.json'), verdict = json('verdetto.json')
const id = sha(bytes('piano.json'))
const first = json('iniziale.json'), next = json('aggiorna.json'), test = json('previsione.json')
const calendar = json('calendario.json')
const {origine,lettura,aggregati:a} = json('corpus.json')
const models = ['N0','L','N','H']
const colors = ['bianco','nero']
const trials = ['N-C','H-C','N-H']

assert.deepEqual([plan.schema,plan.versione,plan.revisione,plan.ufficiale,plan.base],
  ['andrea.auto13.piano',1,3,true,null])
assert.deepEqual([plan.esperienza,plan.finale,plan.massimo,plan.limiteMs,plan.semeIntervalli,plan.repliche],
  [96,864,960,7200000,23081,10000])
assert.deepEqual([verdict.schema,verdict.versione,verdict.piano,verdict.primaria,verdict.seme,verdict.repliche],
  ['andrea.auto13.verdetto',1,id,'N-C',23081,10000])
assert.deepEqual([plan.limiti.nodes,plan.limiti.mode,plan.limiti.flussi,plan.limiti.threads,
  plan.limiti.ttMiB,plan.limiti.ponder],[262144,'PVS',12,1,120,false])
assert.deepEqual(origine,plan.origine)
assert.equal(origine.month,'2015-01')
assert.equal(origine.sha256,'9061f9dc0ab0d8710886d1745b5ca83a27b61fe5e504f9dcd549218fa3598f57')
assert.equal(lettura.sha256,origine.sha256)
hash(lettura.sha256PGN)
assert.deepEqual([lettura.blocchi,lettura.compressi,lettura.pgn,lettura.partite,lettura.eventi],
  [45,285559460,1504279575,1497237,1497237])
assert.deepEqual(lettura.risultati,{'1-0':748608,'0-1':693341,'1/2-1/2':55288})
assert.equal(a.partite,lettura.partite)
assert.equal(a.bytePGN,lettura.pgn)
for(const [k,n] of Object.entries(lettura.risultati)) assert.equal(a.risultati[k],n)
assert.equal(sum(Object.values(a.risultati)),a.partite)
assert.equal(a.partiteUsate+sum(Object.values(a.scarti)),a.partite)
assert.equal(a.partiteUniche+a.scarti.lineaDuplicata,a.legaliDopoFiltri)
assert.equal(a.partiteUsate+a.scarti.solePosizioniProtette,a.partiteUniche)
assert.equal(a.righe+a.campioniDuplicati+a.campioniProtetti+a.campioniAltraPartizione,a.campioniPrimaDellaDeduplica)
assert.deepEqual([a.protette,a.studio],[288,96])

function partition(meta,counts) {
  hash(meta.sha256)
  positive(meta.partite)
  positive(meta.righe)
  assert(meta.righe>=meta.partite)
  assert.equal(sum(meta.etichette),meta.righe)
  assert.equal(meta.etichette.length,3)
  if(counts) {
    assert.deepEqual([meta.righe,meta.partite,meta.etichette],[counts.righe,counts.partite,counts.WDL])
    assert(counts.orbite>0 && counts.orbite<=counts.righe)
  }
}

const parts = ['train','val','test']
for(const [k,field] of [['partiteUsate','partite'],['righe','righe'],['orbite','orbite']])
  assert.equal(sum(parts.map(name=>a[name][field])),a[k])
for(const part of parts) {
  const meta = part==='test'?test.test:first[part]
  partition(meta,a[part])
  if(part!=='test') assert.deepEqual(next[part],meta)
}
partition(next.esperienza)
assert.equal(next.esperienza.partite,96)
assert.equal(new Set([first.train.sha256,first.val.sha256,test.test.sha256,next.esperienza.sha256]).size,4)
assert.deepEqual([first.fase,next.fase,first.origine],['iniziale','aggiorna','casuale'])
assert.deepEqual(first.ambiente,next.ambiente)
assert.deepEqual(first.piano,plan.rete)
assert.deepEqual(next.piano,plan.rete)
const conf = plan.rete
assert.deepEqual([conf.dimensioni,conf.classi,conf.epoche,conf.lotto,conf.passi,conf.propri],
  [[782,32,3],['W','D','L'],6,4096,128,512])
assert.deepEqual(conf.semi,{N0:23011,L:23012,ordine:23031,umani:23051,esperienza:23052})
assert.deepEqual([conf.lr,conf.lrAggiornamento,conf.decadimento,conf.ottimizzatore],
  [0.003,0.00035,0.01,'AdamW'])
assert.equal(first.frequenze.length,3)
close(sum(first.frequenze),1)
for(const x of first.frequenze) assert(x>0 && x<1)

// Ricontrollo indipendente della struttura binaria, del contenuto e del
// vincolo fra pesi scelti, cronologia di validazione e file in archivio.
function model(name) {
  const linear = name==='L', hidden = linear?0:32
  const blob = bytes('modelli/'+name+(linear?'.bin':'.wdl'))
  assert.equal(blob.length,28+4*(linear?2349:25155))
  assert.equal(blob.subarray(0,8).toString('ascii'),linear?'ANDLIN01':'ANDWDL01')
  assert.deepEqual([8,12,16].map(i=>blob.readUInt32LE(i)),[782,hidden,3])
  for(let i=20;i<blob.length-8;i+=4) assert(Number.isFinite(blob.readFloatLE(i)))
  let fnv=0xcbf29ce484222325n
  for(const x of blob.subarray(0,-8)) fnv=BigInt.asUintN(64,(fnv^BigInt(x))*0x100000001b3n)
  assert.equal(fnv,blob.readBigUInt64LE(blob.length-8))
  const initial = name==='N0' || linear
  const history = (initial?first:next).modelli[name]
  const fingerprint = sha(blob)
  assert.equal(history.sha256,fingerprint)
  assert.equal(test.modelli[name].sha256,fingerprint)
  hash(history.partenza)
  if(!initial) assert.equal(history.partenza,first.modelli.N0.sha256)
  const epochs = initial?6:1
  const n = initial?first.train.righe:128*4096
  assert.deepEqual([history.cronologia.length,history.righe,history.lotti],
    [epochs,n*epochs,Math.ceil(n/4096)*epochs])
  for(const [j,row] of history.cronologia.entries()) {
    assert.deepEqual([row.epoca,row.righe,row.lotti],[j+1,n,Math.ceil(n/4096)])
    assert(Number.isFinite(row.perditaVal) && row.perditaVal>=0)
    hash(row.sha256)
    if(initial) {
      hash(row.sha256Ordine)
      assert.equal(row.righeDistinte,n)
      assert.equal(row.seme,23032+j)
      assert.equal(row.sha256Ordine,first.modelli.N0.cronologia[j].sha256Ordine)
    }
  }
  const scores = history.cronologia.map(x=>x.perditaVal)
  const j = scores.indexOf(Math.min(...scores))
  assert.deepEqual([history.perditaVal,history.epoca,fingerprint],[scores[j],j+1,history.cronologia[j].sha256])
  return fingerprint
}
const signatures=table(models,model)
assert.equal(new Set(first.modelli.N0.cronologia.map(x=>x.sha256Ordine)).size,6)
const same = signatures.N===signatures.H
assert.equal(verdict.coincidenti,same)

// I flussi completi usano permutazioni successive. La parte condivisa di N
// è un sottoinsieme del flusso di H, con 512 righe sostituite per lotto.
function budget(stats,n,size,full) {
  hash(stats.sha256Ordine)
  assert.equal(stats.righe,n)
  assert.equal(stats.estrazioni,size)
  const hist = Object.entries(stats.usi)
  assert.equal(sum(hist.map(([,cnt])=>cnt)),n)
  assert.equal(sum(hist.map(([x,cnt])=>Number(x)*cnt)),size)
  assert.equal(stats.distinte,n-(stats.usi['0']??0))
  for(const [x,cnt] of hist) {
    positive(cnt)
    assert(Number.isInteger(+x) && +x>=0 && +x<=Math.ceil(size/n))
    if(full) assert(+x>=Math.floor(size/n))
  }
}
const {N,H}=next.riuso
budget(N.umani,first.train.righe,128*3584,false)
budget(N.esperienza,next.esperienza.righe,128*512,true)
budget(H.umani,first.train.righe,128*4096,true)
assert.equal(N.umani.estrazioni+N.esperienza.estrazioni,H.umani.estrazioni)
assert(N.umani.distinte<=H.umani.distinte)
const ownCounts = N.esperienza.usiPerRiga
assert.equal(ownCounts.length,next.esperienza.righe)
const ownHistogram={}
for(const cnt of ownCounts) ownHistogram[cnt]=(ownHistogram[cnt]??0)+1
assert.deepEqual(ownHistogram,N.esperienza.usi)

// I soli semi fissati dal piano sono trasformati in (stato, incremento)
// tramite np.random.PCG64(seme).state['state'] di NumPy 2.2.6. I numeri
// successivi e le permutazioni sono ricostruiti qui senza importare NumPy.
const streams = {
  23032:[163681898735042349721725171145900718391n,134433329673208581171389236245579513767n],
  23033:[126820666602640385973075192585692440099n,117947565856975817699817263335865928105n],
  23034:[20852524673277727882161717719599515424n,93296517439847530173912432825166910505n],
  23035:[8164382106069296514057366933365152112n,184036885413742007495284212195054348581n],
  23036:[93796410673189215260393644785470915303n,111749606309992366999712212913522021929n],
  23037:[6745083007334919806741778578992070916n,182675408079046030724544637667428491201n],
  23051:[226932463335962208880496723535060425083n,248771164526295646917362900348477823709n],
  23052:[189218736973446729937261570264766848384n,93306331305470482098042508588580338343n]
}
function permuter(seed) {
  let [state,inc]=streams[seed],upper
  function uint32() {
    if(upper!==undefined) {
      const out=upper
      upper=undefined
      return out
    }
    state=BigInt.asUintN(128,state*0x2360ed051fc65da44385df649fccf645n+inc)
    const bits=BigInt.asUintN(64,state^(state>>64n)),rot=state>>122n
    const out=BigInt.asUintN(64,(bits>>rot)|(bits<<(64n-rot)))
    upper=Number(out>>32n)
    return Number(out&0xffffffffn)
  }
  return n=>{
    assert(n>0 && n<0x80000000)
    const seq=new Uint32Array(n)
    for(let i=0;i<n;i++) seq[i]=i
    for(let i=n-1;i>0;i--) {
      const mask=0x7fffffff>>>(Math.clz32(i)-1)
      let j=uint32()&mask
      while(j>i) j=uint32()&mask
      const value=seq[j]
      seq[j]=seq[i]
      seq[i]=value
    }
    return seq
  }
}
function little(seq) {
  const b=Buffer.from(seq.buffer,seq.byteOffset,seq.byteLength)
  return new Uint8Array(new Uint16Array([1]).buffer)[0]?b:Buffer.from(b).swap32()
}
// Fisher–Yates visita ciascun indice una volta sola. L'intero ordine,
// incluso l'ultimo lotto parziale, è confrontato con entrambe le tracce.
assert.equal(sha(little(permuter(23032)(98765))),'bf00a978c6f2217172d0cee03e65fd9f15418f076370b4bc8d4b71c922ad1916')
for(const e of first.modelli.N0.cronologia)
  assert.equal(sha(little(permuter(e.seme)(a.train.righe))),e.sha256Ordine)
function replay(seed,n,size) {
  const permute=permuter(seed)
  const indices=new Uint32Array(size)
  for(let i=0;i<size;i+=n) indices.set(permute(n).subarray(0,size-i),i)
  return indices
}
const replayH=replay(conf.semi.umani,a.train.righe,H.umani.estrazioni)
const replayN=replayH.filter((_,i)=>i%4096<3584)
const replayOwn=replay(conf.semi.esperienza,next.esperienza.righe,N.esperienza.estrazioni)
function checkStream(seq,stats) {
  assert.equal(sha(little(seq)),stats.sha256Ordine)
  const counts=new Uint32Array(stats.righe),hist={}
  for(const i of seq) counts[i]++
  for(const cnt of counts) hist[cnt]=(hist[cnt]??0)+1
  assert.deepEqual(hist,stats.usi)
  if(stats.usiPerRiga) assert.deepEqual(Array.from(counts),stats.usiPerRiga)
}
checkStream(replayH,H.umani)
checkStream(replayN,N.umani)
checkStream(replayOwn,N.esperienza)

// Ricavo la calibrazione dalle masse di ciascuna fascia senza accedere
// alle singole posizioni umane. Il ricalcolo PyTorch separato parte dai dati.
function calibration(bins) {
  assert.equal(bins.length,10)
  assert.equal(sum(bins.map(b=>b.righe)),test.test.righe)
  close(sum(bins.map(b=>b.frazione)),1)
  let ece=0,frequency=0
  for(const [j,b] of bins.entries()) {
    assert.equal(b.fascia,j)
    if(!b.righe) {
      assert.deepEqual([b.frazione,b.stimata,b.osservata],[0,null,null])
      continue
    }
    positive(b.righe)
    assert(b.frazione>0 && b.frazione<=1+1e-8)
    assert(b.stimata>=j/10-1e-8 && b.stimata<=(j+1)/10+1e-8)
    assert(b.osservata>=0 && b.osservata<=1+1e-8)
    frequency+=b.frazione*b.osservata
    ece+=b.frazione*Math.abs(b.osservata-b.stimata)
  }
  return {ece,frequency}
}
const prediction={}
for(const name of ['base',...models]) {
  const m=test.modelli[name]
  assert(m.perdita>=0 && Number.isFinite(m.perdita) && m.brier>=0 && m.brier<=2)
  const top=calibration(m.fasce)
  close(top.ece,m.ece)
  close(top.frequency,m.accuratezza)
  const frequencies=conf.classi.map((c,i)=>{
    const x=calibration(m.fasceClasse[c])
    close(x.ece,m.eceClasse[i])
    return x.frequency
  })
  close(sum(frequencies),1)
  if(name==='base') {
    close(-sum(frequencies.map((q,i)=>q*Math.log(first.frequenze[i]))),m.perdita)
    close(1+sum(first.frequenze.map((p,i)=>p*(p-2*frequencies[i]))),m.brier)
  }
  prediction[name]={perdita:m.perdita,brier:m.brier,ece:m.ece}
}

// Nomi, identità, ordine di consegna al primo flusso libero, integrità di
// ogni chiusura e confronto dei registri con i tag dei PGN archiviati.
function queue(phase,n) {
  const events=lines(phase+'/eventi.jsonl.gz').map(x=>JSON.parse(x))
  const active=new Map(),done=new Map()
  let session=0,previous='',assigned=0
  for(const e of events) {
    assert(e.utc>=previous && Number.isFinite(Date.parse(e.utc)))
    previous=e.utc
    if(e.tipo==='avvio') {
      session++
      assert.equal(e.processi.length,12)
      for(let f=1;f<=12 && assigned<n;f++) if(!active.has(f)) active.set(f,++assigned)
    }
    assert.equal(e.sessione,session)
    if(e.tipo==='chiusura') {
      assert(!done.has(e.id))
      assert.equal(active.get(e.flusso),e.id)
      active.delete(e.flusso)
      if(assigned<n) {
        assert.equal(e.nuova,++assigned)
        active.set(e.flusso,assigned)
      } else assert(e.nuova==null)
      done.set(e.id,e)
    } else {
      assert(['avvio','pausa'].includes(e.tipo))
      assert.deepEqual(e.attive,Object.fromEntries(active))
    }
  }
  assert.equal(active.size,0)
  assert.equal(done.size,n)
  return done
}
function tags(pgn,g) {
  const names={}
  for(const [,key,value] of pgn.matchAll(/^\[(\w+) "([^"]*)"\]$/gm)) {
    assert(!Object.hasOwn(names,key))
    names[key]=value
  }
  assert.equal(names.Event,'AUTO-13-'+g.fase+' go nodes 262144')
  assert.deepEqual([names.Round,names.White,names.Black,names.Result,names.Termination],
    [String(g.id),g.bianco,g.nero,g.result,g.reason])
  assert.equal(pgn.trimEnd().split(/\s+/).at(-1),g.result)
  assert(['1-0','0-1','1/2-1/2'].includes(names.Result))
  if(g.result==='1/2-1/2') assert(['stallo','reclamo per triplice ripetizione','reclamo per 50 mosse',
    'materiale insufficiente','materiale insufficiente dopo ogni mossa'].includes(g.reason))
  else assert.equal(g.reason,'matto')
  return g.result==='1/2-1/2'?1:(g.result==='1-0')===(g.chi===g.bianco)?2:0
}

function costs() {
  return {turni:0,nodi:0,ns:0,ricerche:0,riusi:0,nodiFisici:0,nsFisici:0,
          profondita:0,cambi:0,confrontiFraLivelli:0,turniConCambi:0,senzaLivello:0}
}
function record(total,q,used) {
  total.turni++
  for(const field of ['nodi','ns','profondita','cambi']) total[field]+=q[field]
  total.confrontiFraLivelli+=Math.max(0,q.profondita-1)
  if(q.cambi) total.turniConCambi++
  if(!q.profondita) total.senzaLivello++
  if(used) total.riusi++
  else {
    total.ricerche++
    total.nodiFisici+=q.nodi
    total.nsFisici+=q.ns
  }
}
function checkCost(count,saved) {
  for(const [k,v] of Object.entries(count)) assert.equal(saved[k],v,k)
  assert.equal(count.turni,count.ricerche+count.riusi)
  if(count.turni) {
    close(count.nodi/count.turni,saved.nodiPerTurno)
    close(count.profondita/count.turni,saved.profonditaMedia)
    close(count.ns/1e6/count.turni,saved.msPerTurno)
  }
  if(count.ricerche) close(count.nsFisici/1e6/count.ricerche,saved.msPerRicerca)
}

// Interpretiamo di nuovo i totali e i livelli di PVS dalle righe inviate
// dai motori. Gli eventi di riuso possono precedere la fonte in ordine di ID.
function transcript(q) {
  const levels=q.lines.filter(s=>s.startsWith('info depth ')).map((s,i)=>{
    const fields=s.split(' ')
    assert.equal(+fields[2],i+1)
    assert.equal(fields.at(-2),'pv')
    return fields.at(-1)
  })
  const raw=q.lines.at(-2)
  assert(raw.startsWith('info string total nodes '))
  const parts=raw.split(' ').slice(3),fields={}
  for(let i=0;i<parts.length;i+=2) fields[parts[i]]=parts[i+1]
  assert.deepEqual([fields.mode,+fields.ttbytes,+fields.open,+fields.nodes,+fields.decisions],
    ['PVS',125829120,0,q.nodi,levels.length])
  assert.equal(q.profondita,levels.length)
  assert(q.profondita<=128)
  positive(q.nodi)
  assert(q.nodi===262144 || (q.profondita===128 && q.nodi<262144))
  positive(q.ns)
  assert.equal(q.cambi,levels.reduce((n,m,i)=>n+Number(i>0 && m!==levels[i-1]),0))
  assert.equal(q.lines.at(-1),'bestmove '+q.move)
  assert.match(q.move,/^[a-h][1-8][a-h][1-8][qrbn]?$/)
  if(levels.length) assert.equal(q.move,levels.at(-1))
}

function tournament(phase,rows) {
  const base=phase+'/',self=phase==='esperienza'
  const sim=json(base+'simultaneita.json'),ctx=sim.contesto,n=rows.length
  const cost=json(self?base+'spesa.json':'spesa.json')
  assert.deepEqual([sim.partite,sim.anomalie,sim.massimoPartite,sim.massimoRicerche,cost.partite],[n,0,12,12,n])
  positive(sim.nsDodici)
  assert.deepEqual([ctx.impronta,ctx.calendario,ctx.numero,ctx.pesi],[id,digest(rows),n,plan.eseguibili.pesi])
  assert.deepEqual(ctx.limiti,plan.limiti)
  const players=[...new Set(rows.flatMap(r=>[r.bianco,r.nero]))]
  assert.deepEqual(ctx.modello,table(players,k=>k==='C'?plan.eseguibili.pesi:signatures[k]))
  assert.deepEqual(ctx.eseguibili,table(players,k=>k==='C'?plan.eseguibili.C:plan.eseguibili.wdl))
  const closures=queue(phase,n),results=[],pgn=[],physical=new Map(),reuse=[]
  const total=costs(),individual=table(players,costs)
  const esiti={'1-0':0,'1/2-1/2':0,'0-1':0}, targets=[0,0,0]
  const batches=readdirSync(url(base+'uci/')).sort()
  assert.deepEqual(batches,Array.from({length:Math.ceil(n/32)},(_,i)=>String(32*i+1).padStart(4,'0')+'.jsonl.gz'))
  for(const name of batches) {
    const lot=lines(base+'uci/'+name)
    assert.equal(lot.length,Math.min(32,n-results.length))
    for(const line of lot) {
      const row=rows[results.length],g=JSON.parse(line),e=closures.get(g.id)
      assert.equal(g.id,results.length+1)
      assert.equal(g.fase,phase)
      for(const [key,value] of Object.entries(row)) assert.deepEqual(g[key],value)
      assert.deepEqual([e.digest,e.flusso],[sha(line),g.flusso])
      assert.deepEqual([g.impronta,g.calendario,g.contesto,g.pesi,g.go],[id,ctx.calendario,digest(ctx),ctx.pesi,'go nodes 262144'])
      assert.deepEqual(g.modello,ctx.modello)
      assert.deepEqual(g.eseguibili,ctx.eseguibili)
      assert.equal(g.tempi.length,g.replies.length)
      assert.equal(g.replies[0].fen,g.fen)
      const score=tags(g.pgn,g)
      pgn.push(g.pgn)
      esiti[g.result]++
      const moves=[...g.mosse]
      for(const [i,q] of g.replies.entries()) {
        const [session,start,finish,from]=g.tempi[i]
        positive(session)
        const engine=moves.length%2?g.nero:g.bianco
        assert.equal(q.engine,engine)
        assert.equal(q.processo,engine)
        assert.equal(q.tipo,engine==='C'?'C':'WDL')
        assert.equal(q.politica,digest([q.tipo,ctx.modello[engine]]))
        assert.deepEqual(q.options,plan.limiti.options)
        assert.equal(q.go,g.go)
        assert.equal(q.ply,moves.length+1)
        assert.equal(q.position,'position startpos'+(moves.length?' moves '+moves.join(' '):''))
        assert.equal(q.fen.split(' ')[1],moves.length%2?'b':'w')
        transcript(q)
        if(self) targets[g.result==='1/2-1/2'?1:(g.result==='1-0')===(moves.length%2===0)?0:2]++
        const key=digest([q.engine,q.position,q.fen]),response=digest([q.lines,q.ns])
        if(from) {
          assert.equal(start,finish)
          assert.notEqual(from,g.id)
          reuse.push([key,from,response])
        } else {
          assert(start+q.ns<=finish)
          assert(!physical.has(key))
          physical.set(key,[g.id,response])
        }
        record(total,q,from)
        record(individual[engine],q,from)
        moves.push(q.move)
      }
      results.push({...row,score,actions:moves.slice(g.mosse.length),half:score/2})
    }
  }
  assert.equal(text(base+'partite.pgn.gz'),pgn.join('\n\n')+'\n')
  for(const [key,from,response] of reuse) assert.deepEqual(physical.get(key),[from,response])
  checkCost(total,cost.totale)
  for(const k of players) checkCost(individual[k],cost.perGiocatore[k])
  assert.deepEqual([sim.riusi,sim.ricerche,sim.turni],[reuse.length,physical.size,total.turni])
  assert.equal(results.length,n)
  const sep=json(base+'separazione.json')
  assert.deepEqual([sep.partite,sep.orbiteUmane,sep.libro.righe,sep.radice.righe,sep.seguito.righe,sep.fine.righe],
    [n,a.orbite,sum(rows.map(r=>r.mosse.length)),n,total.turni-n,n])
  assert.equal(sep.radice.protette,self?0:n)
  if(self) {
    partition(next.esperienza,sep.self)
    assert.deepEqual(esiti,sep.esiti)
    for(const [i,n] of targets.entries()) assert(n>=sep.self.WDL[i])
    assert.equal(sum(targets),total.turni)
    assert.equal(sep.orbiteAutonome,sep.self.orbite)
    assert.equal(sep.self.righe+sep.esclusiPerProtezione+sep.esclusiPerValidazione+sep.esclusiPerTest,total.turni)
    assert.equal(sep.esclusiPerProtezione,sep.radice.protette+sep.seguito.protette)
    assert.equal(sep.esclusiPerValidazione,sep.radice.val+sep.seguito.val)
    assert.equal(sep.esclusiPerTest,sep.radice.test+sep.seguito.test)
  } else {
    for(const key of [...parts,'self']) assert.equal(sep.radice[key],0)
  }
  return {results,summary:{partite:n,esiti,sha256PGN:sha(bytes(base+'partite.pgn.gz')),sha256Eventi:sha(bytes(base+'eventi.jsonl.gz')),
                          ...total,orbiteAutonome:sep.orbiteAutonome}}
}

assert.deepEqual(verdict.modelli,signatures)
assert.equal(verdict.ufficiale,true)
for(const name of ['corpus','partizioni','spesa','previsione']) assert.equal(verdict[name],sha(bytes(name+'.json')))
const partitions=json('partizioni.json')
for(const part of parts) {
  const sha256=part==='test'?test.test.sha256:first[part].sha256
  assert.deepEqual(partitions[part],{...a[part],sha256})
}
for(const k of ['N0','N','H']) {
  const p=json('parita-'+k+'.json')
  assert.deepEqual([p.sha256,p.motore,p.posizioni,p.n],[signatures[k],plan.eseguibili.wdl,sha(bytes('sonde.fen')),100])
  assert(p.erroreMassimo>=0 && p.erroreMassimo<=1e-5 && [0,1].includes(p.scartoPunteggio))
}
assert.equal(json('esperienza/separazione.json').sha256,next.esperienza.sha256)
const timing=json('tempi.json')
assert.deepEqual([timing.impronta,timing.stato,timing.avvii[0].prima],[id,'conclusa',0])
assert(timing.ms>0 && timing.ms<=timing.limiteMs && timing.limiteMs%7200000===0)
assert.equal(sum(timing.fasi.map(t=>t.ms)),timing.ms)

const roots=bytes('studio.fen').toString('utf8').trimEnd().split('\n')
const protectedRoots=bytes('protette.fen').toString('utf8').trimEnd().split('\n')
assert.deepEqual([roots.length,protectedRoots.length,calendar.esperienza.length,calendar.finale.length],
  [96,288,96,864])
assert.equal(new Set([...roots,...protectedRoots].map(f=>f.split(' ').slice(0,4).join(' '))).size,384)
const index=new Set(),families=new Map()
for(const [i,r] of calendar.esperienza.entries()) {
  assert.deepEqual([r.apertura,r.fen,r.bianco,r.nero],[i+1,roots[i],'N0','N0'])
}
for(const r of calendar.finale) {
  const name=r.chi+'-'+r.avversario
  assert(trials.includes(name))
  assert.deepEqual([r.bianco,r.nero].sort(),[r.chi,r.avversario].sort())
  assert(r.apertura>=1 && r.apertura<=144 && r.fen===protectedRoots[r.apertura-1])
  const key=[name,r.apertura,r.bianco].join('/')
  assert(!index.has(key))
  index.add(key)
  if(families.has(r.apertura)) assert.equal(families.get(r.apertura),r.famiglia)
  else families.set(r.apertura,r.famiglia)
}
const names=[...new Set(families.values())].sort()
assert.equal(names.length,24)
for(const k of names) assert.equal([...families.values()].filter(f=>f===k).length,6)
const self=tournament('esperienza',calendar.esperienza)
const actual=same?calendar.finale.filter(r=>r.chi==='N' && r.avversario==='C').map((r,i)=>({...r,id:i+1})):calendar.finale
if(same) assert.deepEqual(actual,json('coincidenti.json'))
const final=tournament('finale',actual)
assert.equal(self.summary.orbiteAutonome,final.summary.orbiteAutonome)
assert.deepEqual([verdict.partiteAutonome,verdict.partite,verdict.totale],[96,actual.length,actual.length+96])

// Le osservazioni sono mezzi punti interi desunti dai risultati PGN.
const byTrial=table(trials,s=>final.results.filter(g=>g.chi+'-'+g.avversario===s))
const active=trials.slice(0,same?2:3)
if(same) byTrial['H-C']=byTrial['N-C']
const rows=json('famiglie.json')
assert.deepEqual(Object.keys(rows.perFamiglia).sort(),names)
const views=['tutti',...colors]
function scores(data) {
  const n=data.length
  const patte=data.filter(r=>r.score===1).length
  const vinte=data.filter(r=>r.score===2).length
  const punti=sum(data.map(r=>r.score))/2
  return {n,vinte,patte,perse:n-patte-vinte,punti,percentuale:100*punti/n}
}
function grouped(data) {
  return {...scores(data),...table(colors,c=>scores(data.filter(g=>g[c]===g.chi)))}
}
function difference(n,h) {
  const delta=(a,b)=>({n:a.n,pp:100*(a.punti-b.punti)/a.n})
  return {...delta(n,h),...table(colors,c=>delta(n[c],h[c]))}
}
function compute(f) {
  const group=table(trials,key=>active.includes(key)?grouped(byTrial[key].filter(r=>!f || r.famiglia===f)):null)
  for(const key of active) {
    assert.equal(group[key].n,f?12:288)
    for(const c of colors) assert.equal(group[key][c].n,f?6:144)
  }
  group.delta=difference(group['N-C'],group['H-C'])
  return group
}
const all=compute(null)
const perFamily=names.map(f=>{
  const {delta,...group}=compute(f)
  assert.deepEqual(group,rows.perFamiglia[f])
  assert.deepEqual(delta,rows.differenza.perFamiglia[f])
  return group
})

// Mulberry32. Un solo vettore di molteplicità per tutte le serie di
// ciascuna estrazione. Gli istogrammi conservano anche i pareggi esatti.
let rng=23081
function draw() {
  rng=(rng+1831565813)|0
  let v=Math.imul(rng^(rng>>>15),rng|1)
  v^=v+Math.imul(v^(v>>>7),v|61)
  return Math.floor(24*((v^(v>>>14))>>>0)/4294967296)
}
const tests=[...active,'delta']
const hist=table(tests,()=>table(views,()=>new Uint32Array(1153)))
for(let i=0;i<10000;i++) {
  const counts=new Uint8Array(24)
  for(let f=0;f<24;f++) counts[draw()]++
  const half=table(tests,()=>({tutti:0,bianco:0,nero:0}))
  for(let f=0;f<24;f++) if(counts[f]) {
    for(const key of active) for(const c of colors)
      half[key][c]+=counts[f]*2*perFamily[f][key][c].punti
  }
  for(const c of colors) half.delta[c]=half['N-C'][c]-half['H-C'][c]
  for(const key of tests) {
    half[key].tutti=half[key].bianco+half[key].nero
    for(const c of views) hist[key][c][576+half[key][c]]++
  }
}
function quantile(bin,n,rank) {
  let total=0
  for(let i=0;i<bin.length;i++) {
    total+=bin[i]
    if(total>=rank) return 50*(i-576)/n
  }
  assert.fail('Quantile assente')
}
for(const key of tests) for(const c of views) {
  const left=key==='delta'
  const s=c==='tutti'?all[key]:all[key][c]
  const parity=left?0:50
  const ic=[250,9750].map(k=>quantile(hist[key][c],s.n,k))
  const includePareggio=ic[0]<=parity && ic[1]>=parity
  const lettura=includePareggio?'incerto':left?(ic[0]>0?'favorevole a N':'favorevole a H'):
    ic[0]>50?'favorevole':'sconfitta'
  Object.assign(s,{ic,includePareggio,lettura})
}
const {delta,...summary}=all
assert.deepEqual(rows.totale,summary)
assert.deepEqual(rows.differenza.totale,delta)
const plain=source=>source && Object.fromEntries(Object.entries(source).filter(([k])=>!colors.includes(k)))
const series=table(trials,k=>plain(summary[k]))
assert.deepEqual(series,verdict.prove)
assert.deepEqual(plain(delta),verdict.differenza)

// La prima divergenza è misurata soltanto lungo una storia comune.
// Nessuna coppia è rimossa, comprese le sequenze di mosse identiche.
const pairs={n:288,sequenzeIdentiche:0,esitiUguali:0,miglioriN:0,peggioriN:0,
             turniComuni:0,mosseDiverse:0,puntiN:0,puntiH:0}
for(let opening=1;opening<=144;opening++) for(const c of colors) {
  const pick=key=>byTrial[key].find(g=>g.apertura===opening && g[c]===g.chi)
  const n=pick('N-C'),h=pick('H-C')
  const mismatch=n.actions.findIndex((m,i)=>m!==h.actions[i])
  const size=mismatch===-1?n.actions.length:mismatch+1
  const moves=n.actions.slice(0,size).filter((_,i)=>(i+n.mosse.length)%2===colors.indexOf(c)).length
  pairs.turniComuni+=moves
  pairs.puntiN+=n.half
  pairs.puntiH+=h.half
  pairs[n.score===h.score?'esitiUguali':n.score>h.score?'miglioriN':'peggioriN']++
  let firstMove=null
  if(mismatch<0) {
    assert.deepEqual(n.actions,h.actions)
    assert.equal(n.score,h.score)
    pairs.sequenzeIdentiche++
  } else {
    assert.equal((mismatch+n.mosse.length)%2,colors.indexOf(c))
    pairs.mosseDiverse++
    firstMove={ply:n.mosse.length+size,N:n.actions[mismatch],H:h.actions[mismatch]}
  }
  assert.deepEqual(rows.appaiate[2*(opening-1)+colors.indexOf(c)],{
    apertura:opening,famiglia:n.famiglia,colore:c,idN:n.id,idH:h.id,turniComuni:moves,
    prima:firstMove,puntiN:n.half,puntiH:h.half})
}
pairs.pp=100*(pairs.puntiN-pairs.puntiH)/288
pairs.percentualeMosseDiverse=pairs.turniComuni?100*pairs.mosseDiverse/pairs.turniComuni:null
assert.equal(rows.appaiate.length,288)
assert.deepEqual(pairs,verdict.appaiate)
assert.equal(pairs.pp,delta.pp)
const candidate=series['N-C'].ic[0]>50
const direct=same?null:series['N-H'].ic[0]>50
const advantage=same?null:delta.ic[0]>0
const benefit=same?null:direct && advantage
assert.deepEqual(verdict.criteri,{completa:true,regolare:true,limiteC:candidate,limiteH:direct,limiteDifferenza:advantage})
assert.deepEqual([verdict.completa,verdict.regolare,verdict.anomalie,verdict.candidatoN,verdict.beneficio],
  [true,true,0,candidate,benefit])
assert(verdict.verdetto.startsWith('C resta il riferimento. '))
assert(verdict.verdetto.includes(candidate?'N è candidato a conferma indipendente.':'N non supera i criteri di candidatura.'))
assert(verdict.verdetto.includes(same?'resta indeterminato.':benefit?'indicano un beneficio':'non consente di attribuire un beneficio'))

const output={conforme:true,piano:id,sha256Verdetto:sha(bytes('verdetto.json')),partite:verdict.totale,
  ms:timing.ms,archivio:{partite:a.partite,usate:a.partiteUsate,righe:a.righe,orbite:a.orbite},
  modelli:signatures,epoche:first.modelli.N0.cronologia.length,righePerEpoca:a.train.righe,
  esempiPerContinuazione:H.umani.estrazioni,esempiPropri:N.esperienza.estrazioni,
  previsione:prediction,esperienza:self.summary,finale:final.summary,famiglie:names.length,
  repliche:10000,prove:series,differenza:plain(delta),appaiate:pairs,candidatoN:candidate,beneficio:benefit}
process.stdout.write(JSON.stringify(output,null,2)+'\n')
