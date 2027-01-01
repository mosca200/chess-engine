import assert from 'node:assert/strict'
import test from 'node:test'
import { gameFromStart } from '../banco/partite.mjs'
import { keys } from '../replica/simmetrie.mjs'
import { genera, verifica } from './aperture.mjs'

// Il seme del collaudo è separato da quello della campagna.
const studio = ['carokanndefense','dutchdefense','kingsindiandefense','nimzoindiandefense',
  'queensgambit','ruylopez','scotchgame','siciliandefense']
const prova = genera(113)

test('48 titolari e 48 riserve di studio, legali e distinte per orbita anche dai prefissi', () => {
  const {generazioni,controlli} = prova
  assert.deepEqual(controlli.famiglieStudio,studio)
  assert.equal(controlli.validazione.length,2)
  assert.equal(controlli.finali.length,34)
  assert.equal(controlli.inedite.length,9)
  assert.equal(controlli.campione.numero,7680)
  assert.equal(controlli.titolari.numero,48)
  assert.equal(controlli.riserve.numero,48)
  assert.deepEqual(controlli.intersezioni,{titolariRiserve:0,prefissi:0,campione:0,protette:0})
  assert.deepEqual(generazioni.map(g=>g.generazione),[1,2,3])
  const prefissi = new Set(), tutte = new Set()
  for (const g of generazioni) for (const gruppo of [g.radici,g.riserve]) {
    assert.equal(gruppo.length,16)
    for (const i of [0,8]) assert.deepEqual(gruppo.slice(i,i+8).map(r=>r.famiglia).sort(),studio)
    for (const r of gruppo) {
      const ref = gameFromStart(r.mosse)
      assert(!ref.end())
      const passi = ref.board.history({verbose:true})
      for (const p of passi.slice(0,-1)) prefissi.add(keys(p.after).orbit)
      assert.equal(ref.board.fen(),r.fen)
      assert.equal(keys(r.fen).orbit,r.chiave)
      tutte.add(r.chiave)
    }
  }
  assert.equal(tutte.size,96)
  assert(tutte.isDisjointFrom(prefissi))
  assert.equal(prefissi.size,controlli.prefissi.numero)
})

test('ordine riproducibile, nuova permutazione con un seme diverso', () => {
  assert.deepEqual(genera(113),prova)
  const altra = genera(114)
  assert.notDeepEqual(altra.generazioni,prova.generazioni)
  assert.deepEqual(altra.controlli.disponibili,prova.controlli.disponibili)
  for (const s of [-1,0x100000000,0.5,NaN]) assert.throws(()=>genera(s))
})

test('verifica respinge storia illegale, riserva alterata, famiglia di validazione e radice ripetuta', () => {
  const altera = modifica => {
    const g = structuredClone(prova.generazioni)
    modifica(g)
    assert.throws(()=>verifica(g))
  }
  altera(g => { g[0].radici[0].mosse[0] = 'e2e8' })
  altera(g => { g[0].riserve[0].fen += ' ' })
  altera(g => { g[0].radici[0].famiglia = 'englishopening' })
  altera(g => {
    const r = g[0].radici[0]
    const i = g[1].radici.findIndex(x=>x.famiglia===r.famiglia)
    g[1].radici[i] = r
  })
})
