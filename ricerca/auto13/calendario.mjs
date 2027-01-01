import assert from 'node:assert/strict'
import { gameFromStart } from '../banco/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'

export const serie=[['N','C'],['H','C'],['N','H']]

export function programma({studio,radici},coincidenti=false) {
  assert.equal(studio.length,96)
  assert.equal(radici.length,144)
  const tutte=[...studio,...radici]
  assert.equal(new Set(tutte.map(x=>keys(x.fen).orbit)).size,tutte.length)
  const famiglie=new Set(radici.map(x=>x.famiglia))
  assert.equal(famiglie.size,24)
  const esperienza=[], finale=[]
  function aggiungi(lista,fase,r,apertura,chi,avversario,inverti) {
    const {famiglia,mosse,fen}=r
    lista.push({id:lista.length+1,fase,apertura,famiglia,mosse,fen,chi,avversario,
      bianco:inverti?avversario:chi,nero:inverti?chi:avversario})
  }
  for(const [i,r] of studio.entries()) aggiungi(esperienza,'esperienza',r,i+1,'N0','N0',false)
  for(let giro=0;giro<6;giro++) {
    const gruppo=radici.slice(giro*24,giro*24+24)
    assert.deepEqual(new Set(gruppo.map(r=>r.famiglia)),famiglie)
    for(let lato=0;lato<2;lato++) for(let i=0;i<3;i++) {
      const [a,b]=serie[(giro+i)%3]
      if(coincidenti && [a,b].includes('H')) continue
      for(const [j,r] of gruppo.entries()) aggiungi(finale,'finale',r,giro*24+j+1,a,b,(lato+giro)%2)
    }
  }
  assert.equal(finale.length,coincidenti?288:864)
  return {esperienza,finale}
}

// Nessun giudizio di ricerca, prossima mossa o identificativo dei motori.
// L'esito determina soltanto il bersaglio. I prefissi servono al censimento.
export function* posizioni(partite) {
  for(const [i,g] of partite.entries()) {
    assert.equal(g.id,i+1)
    assert(['1-0','0-1','1/2-1/2'].includes(g.result))
    const riga=(tipo,fen)=>[g.id,g.result,tipo,fen].join('\t')+'\n'
    const ref=gameFromStart([])
    let testo=''
    for (const m of g.mosse) {
      testo+=riga('libro',ref.board.fen())
      ref.play(m)
    }
    assert.equal(ref.board.fen(),g.fen)
    assert.equal(g.replies[0].fen,g.fen)
    for(const t of g.replies) testo+=riga('gioco',t.fen)
    yield testo+riga('fine',g.final)
  }
}

export const lista=radici=>radici.map(r=>r.fen).join('\n')+'\n'
export const sonde=studio=>lista(studio)+[
  'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1',
  '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 18',
  '4k3/8/8/8/3Pp3/8/8/4K3 b - d3 0 18',
  '4k3/P7/8/8/8/8/7p/4K3 w - - 0 1'
].join('\n')+'\n'
