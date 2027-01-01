// Tabelle descrittive a torneo concluso. Il comando senza opzioni verifica il file.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const file=n=>new URL(n,import.meta.url)
const json=n=>JSON.parse(readFileSync(file(n)))
const {totale,perFamiglia}=json('famiglie.json')
const {repliche}=json('confronto.json')
const costi=json('costi.json')
const confronti=['A-B1','A-B2','A-C','B1-C','B2-C']
const serie=['A-B',...confronti,'B-C']
const nome=s=>s.replace('-','–')
const fmt=(x,n=0)=>x==null?'—':x.toLocaleString('it-IT',{useGrouping:"always",minimumFractionDigits:n,maximumFractionDigits:n})
const per=x=>fmt(x,2)+'%'
const scarto=x=>x==null?'—':(x>0?'+':'')+fmt(x,2)
const azioni=['arresti','ordinarie','estensioni']
const righe=[]
const r=(...s)=>righe.push(s.join(''))
function tabella(titoli) {
  r('| ',titoli.join(' | '),' |')
  r('| --- |', ' ---: |'.repeat(titoli.length-1))
}
const valori=(...v)=>r('| ',v.join(' | '),' |')
const risultati=(k,x)=>valori(k,x.vinte,x.patte,x.perse,fmt(x.punti,x.punti%1?1:0)+'/'+x.n,per(x.percentuale),
  x.ic.map(z=>fmt(z,2)).join('–')+'%')

r('# AUTO-10 · Risultati, azioni e credito\n')
r('[Rapporto](RAPPORTO.md) · [Misure](MISURE.md) · [Famiglie](famiglie.json) · [Spesa diretta](confronto.json) · [Costi](costi.json)\n')
r('## Punteggio per colore\n')
r('Il colore è quello del primo giocatore. A–B e B–C riassumono le due repliche. Le righe di sintesi non aggiungono partite. Gli intervalli al 95% sono descrittivi e usano le stesse estrazioni di famiglie in tutte le serie.\n')
for(const c of ['totale','bianco','nero']) {
  r('### ',{totale:'Entrambi i colori',bianco:'Bianco',nero:'Nero'}[c],'\n')
  tabella(['Serie','Vinte','Patte','Perse','Punti','Punteggio','Intervallo'])
  for(const k of serie) risultati(nome(k),c==='totale'?totale[k]:totale[k][c])
  r()
}

const spese=Object.fromEntries(confronti.map(k=>[k,Object.fromEntries(k.split('-').map(chi=>[chi,
  {turni:0,nodi:0,riusi:0,partite:0,residuo:0,utili:0,arresti:0,ordinarie:0,estensioni:0}]))]))
const richieste=Object.fromEntries(['B1','B2'].map(k=>[k,azioni.map(()=>({numero:0,utili:0,effettive:[0,0,0]}))]))
let contatore=0
for(const f of readdirSync(file('uci/')).sort()) {
  const lotto=gunzipSync(readFileSync(file('uci/'+f))).toString().trimEnd().split('\n')
  for(const s of lotto) {
    const g=JSON.parse(s), k=g.chi+'-'+g.avversario
    assert.equal(g.id,++contatore)
    const saldi={[g.chi]:0,[g.avversario]:0}
    for(const [i,q] of g.replies.entries()) {
      const t=spese[k][q.engine]
      t.turni++
      t.nodi+=q.nodi
      if(g.tempi[i][3]) t.riusi++
      if(q.utile) {
        t.utili++
        t[azioni[q.effettiva]]++
      }
      if(q.estrazione) {
        const tipo=richieste[q.engine][q.estrazione.richiesta]
        tipo.numero++
        if(q.utile) tipo.utili++
        tipo.effettive[q.effettiva]++
      }
      saldi[q.engine]+=262144-q.nodi
      assert.equal(saldi[q.engine],q.creditoDopo)
    }
    for(const [chi,saldo] of Object.entries(saldi)) {
      spese[k][chi].partite++
      spese[k][chi].residuo+=saldo
    }
  }
}
assert.equal(contatore,1440)
for(const [chi,v] of Object.entries(costi.perStrategia)) {
  const righe=Object.values(spese).map(x=>x[chi]).filter(Boolean)
  for(const n of ['nodi','turni','riusi','residuo'])
    assert.equal(righe.reduce((s,x)=>s+x[n],0),v[n==='residuo'?'creditoFinale':n])
}

r('## Nodi e saldi per avversario\n')
r('Ogni riga riguarda 288 partite. Nodi addebitati su tutti i turni propri fuori libro, inclusi i riusi. Il saldo medio finale è in nodi per partita.\n')
tabella(['Serie e giocatore','Turni','Riusi','Nodi','Nodi/turno','Senza punto','Saldo finale totale','Saldo medio'])
for(const [k,parti] of Object.entries(spese)) for(const [chi,v] of Object.entries(parti)) {
  assert.equal(v.partite,288)
  valori(nome(k)+' · '+chi,fmt(v.turni),fmt(v.riusi),fmt(v.nodi),fmt(v.nodi/v.turni,2),fmt(v.turni-v.utili),
    fmt(v.residuo),fmt(v.residuo/v.partite,2))
}
r('\n### Azioni sui soli punti utili\n')
r('Tra parentesi la quota dei punti utili. C ha sempre il limite ordinario. La disponibilità del punto utile per C si ricava dai livelli completi.\n')
tabella(['Serie e giocatore','Punti utili','Arresti','Ordinarie','Estensioni'])
for(const [k,parti] of Object.entries(spese)) for(const [chi,v] of Object.entries(parti))
  valori(nome(k)+' · '+chi,fmt(v.utili),...azioni.map(n=>fmt(v[n])+' ('+per(100*v[n]/v.utili)+')'))

r('\n### Dalla richiesta di B all’azione effettiva\n')
r('Per ogni replica sono inclusi i turni contro A e contro C. La richiesta precede la ricerca. In assenza di punto utile si prosegue fino al limite ordinario, salvo completamento della profondità massima.\n')
tabella(['Modello e replica','Richieste','Senza punto','Arresti effettivi','Ordinarie effettive','Estensioni effettive'])
const f=json('flussi.json')
let estrazioni=0,senza=0,sostituzioni=0
for(const [b,v] of Object.entries(richieste)) for(const [a,t] of v.entries()) {
  estrazioni+=t.numero
  senza+=t.numero-t.utili
  sostituzioni+=t.numero-t.effettive[a]
  valori('K'+a+' · '+b,fmt(t.numero),fmt(t.numero-t.utili),...t.effettive.map(n=>fmt(n)))
}
assert.deepEqual([estrazioni,senza,sostituzioni],[f.scelte,f.senzaPunto,f.sostituzioni])
r('\n## Confronti diretti per fascia di credito\n')
r('Il saldo prima del turno determina la fascia, espressa in quote intere da 262.144 nodi. Il residuo di fine partita è assegnato alla fascia che precede l’ultimo turno proprio. La colonna Finali ne riporta il numero. Gli scarti sono B meno A. Le tolleranze si applicano solo al totale di ogni replica.\n')
for(const [k,d] of Object.entries(repliche)) {
  r('### ',nome(k),'\n')
  const gruppi=[['Tutte',d],...Object.entries(d.fasce)]
  tabella(['Fascia e giocatore','Turni','Senza punto','Utili','Arresti','Ordinarie','Estensioni','Nodi/turno','Finali','Saldo medio finale'])
  for(const [fascia,p] of gruppi) for(const [chi,v] of [['A',p.A],[k.slice(2),p.B]]) {
    if(p===d) for(const n of ['turni','nodi','utili',...azioni]) assert.equal(v[n],spese[k][chi][n])
    valori(fascia+' · '+chi,fmt(v.turni),fmt(v.senzaPunto),fmt(v.utili),...azioni.map(n=>per(v.frequenze[n])),
      fmt(v.nodiPerTurno,2),v.partiteConcluse,fmt(v.creditoMedioResiduo,2))
  }
  r()
  tabella(['Fascia','Nodi (%)','Arresti (pp)','Ordinarie (pp)','Estensioni (pp)','Senza punto (pp)','Saldo medio finale (nodi)'])
  for(const [f,v] of gruppi) valori(f,scarto(v.scarti.nodiPercento),...azioni.map(n=>scarto(v.scarti[n+'PP'])),
    scarto(v.altriScarti.senzaPuntoPP),scarto(v.altriScarti.creditoMedioResiduo))
  r()
}

r('## Famiglie e colori\n')
r('![Punti per famiglia, colore e confronto](famiglie.svg)\n')
r('Ogni cella indica **vittorie / patte / sconfitte** e poi i punti. Ogni famiglia ha sei radici e dodici partite per confronto, ventiquattro nelle sintesi A–B e B–C. Le colonne per colore ne comprendono la metà.\n')
const cella=x=>[x.vinte,x.patte,x.perse].join('/')+' · '+fmt(x.punti,x.punti%1?1:0)
for(const k of serie) {
  r('### ',nome(k),' per famiglia\n')
  tabella(['Famiglia','Insieme','Bianco','Nero','Punteggio'])
  for(const [f,s] of Object.entries(perFamiglia)) {
    const v=s[k]
    valori(f,cella(v),cella(v.bianco),cella(v.nero),per(v.percentuale))
  }
  r()
}
const testo=righe.join('\n')
if(process.argv[2]==='genera') writeFileSync(file('DETTAGLIO.md'),testo)
else assert.equal(readFileSync(file('DETTAGLIO.md'),'utf8'),testo)
