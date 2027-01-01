import assert from 'node:assert/strict'
import { isAbsolute, resolve } from 'node:path'
import { root, sha } from '../pilota/archivio.mjs'
import { gruppi, programma } from './selezione.mjs'
import { limiti } from './politiche.mjs'

const intero=x=>Number.isSafeInteger(x) && x>=0 && x<2**32
export function configurazione(c) {
  assert.deepEqual(Object.keys(c).sort(),['iniziale','seme','semeAperture','versione'])
  assert(c.versione===1 && intero(c.seme) && intero(c.semeAperture))
  assert(typeof c.iniziale==='string' && c.iniziale.length && !isAbsolute(c.iniziale))
  assert(!c.iniziale.includes('\\') && !c.iniziale.split('/').some(s=>['','.','..'].includes(s)))
  assert(resolve(root,c.iniziale).startsWith(root))
  const deriva=k=>Number.parseInt(sha(JSON.stringify(['AUTO-11/semi/v1',c.seme,k])).slice(0,8),16)
  const semi={base:c.seme,aperture:c.semeAperture,spareggio:deriva('spareggio'),
    mutazioni:Object.fromEntries(['G1','E2','R2','E3','R3'].map(k=>[k,deriva(k)]))}
  assert.equal(new Set(Object.values(semi.mutazioni)).size,5)
  return {config:c,semi,limiti,secondi:7200,riservaMs:30000,quota:262144,tetto:524288,
    ttMiB:120,thread:1,ponder:false,flussi:12,generazioni:3,proposte:4,radici:16,riserve:16,
    partitePerModello:64,massimoPartite:1536,criterio:'punti contro A e C, poi SHA-256 crescente, poi id crescente'}
}

// Le caselle E1/R1 ed E2/R2 rappresentano i campioni uscenti. Si fissa anche
// il caso con un unico uscente comune nella terza generazione.
export function calendarioBase(aperture) {
  const turni=[]
  for(const {generazione:g,radici} of aperture.generazioni) {
    const elenco=gruppi(g,g===1?null:{E:'E'+(g-1),R:'R'+(g-1)})
    const ids=elenco.flatMap(r=>r.candidati)
    const firme=Object.fromEntries(ids.map(k=>[k,sha(k)]))
    if(g===2) firme.R1=firme.E1
    const partite=programma(g,radici,elenco,firme)
    if(g===3) {
      firme.R2=firme.E2
      turni.push({generazione:g,elenco,partite,uscenteComune:programma(g,radici,elenco,firme)})
    } else turni.push({generazione:g,elenco,partite})
  }
  assert.deepEqual(turni.map(t=>t.generazione),[1,2,3])
  return turni
}

export function confrontaCalendario(base,calendario,precedenti,fonti) {
  // Si sostituiscono le caselle con i vincitori effettivi. Per impronte
  // duplicate resta la prima occorrenza della stessa partita nell'ordine fissato.
  const viste=new Set(), attese=[]
  for(const r of base.partite) {
    const sostituisci=k=>fonti[/^[ER][12]$/.test(k)?precedenti[k[0]]:k]??k
    const chi=sostituisci(r.chi), bianco=sostituisci(r.bianco), nero=sostituisci(r.nero)
    const key=[r.apertura,bianco,nero].join('/')
    if(viste.has(key)) continue
    viste.add(key)
    attese.push({...r,id:attese.length+1,chi,bianco,nero})
  }
  assert.deepEqual(calendario,attese)
}
