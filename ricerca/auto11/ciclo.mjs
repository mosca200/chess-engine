import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { hash, json, leggi, peso, bytes, root } from '../auto01/comune.mjs'
import { sigilla } from '../auto06/archivio.mjs'
import { iniziale, leggiModello, proponi, parita } from './politiche.mjs'
import { gruppi, programma, fonti, seleziona } from './selezione.mjs'
import { calendarioBase, confrontaCalendario } from './protocollo.mjs'
import { descrivi, fileModello, esporta, verificaExport } from './finalisti.mjs'
import { misura } from './misure.mjs'
import { torneo } from './partite.mjs'

const diz=(lista,fn)=>Object.fromEntries(lista.map(k=>[k,fn(k)]))
const nessuna=()=>{}

// L'unico stato che entra nella proposta successiva sono i nomi dei vincitori
// ricavati dai registri. La funzione rigenera anche i figli già salvati e
// ne richiede l'identità byte per byte, senza avanzare un generatore globale.
export async function ciclo({out,area,piano,aperture,input,offline=false,inverti=false,
  tempo={},congela=nessuna,controlla=nessuna}) {
  const {fase=nessuna,fermo=()=>false,progresso=nessuna}=tempo
  const {eseguibili,semi,collaudo}=piano
  const file=n=>join(out,n)
  const impronta=hash(file('piano.json'))
  const conserva=(nome,dati)=>{
    sigilla(file(nome),Buffer.isBuffer(dati)?dati:json(dati),offline)
    return nome
  }
  assert.deepEqual(leggi(file('piano.json')),piano)
  const calendario=calendarioBase(aperture)
  conserva('calendario.json',calendario)
  conserva('aperture.json',aperture)
  assert.equal(input.length,collaudo?256:5330)
  const a=iniziale(join(root,piano.config.iniziale),input)
  assert.equal(a.sha256,eseguibili.modello)
  const politiche={A:a}, scelte=[], riepiloghi=[]
  const fmod=id=>file(fileModello(id))
  const inizio=[conserva(fileModello('A'),Buffer.from(a.testo)),conserva('C.pesi',readFileSync(peso)),
    conserva('input.json.gz',bytes(input)),conserva('iniziale.json',descrivi(a))]
  inizio.push(conserva('parita.json',parita(fmod('A'),a,input,offline)))
  congela('registra ingressi di studio, modello iniziale e parità C++20',inizio)
  const A=leggiModello(fmod('A'))
  for(const {generazione:g,radici} of aperture.generazioni) {
    if(fermo()) return
    const nome='G'+g, path=n=>nome+'/'+n, dir=file(nome)
    const precedenti=scelte.at(-1)?.vincitori??null
    fase(nome+'/generazione')
    controlla()
    const elenco=gruppi(g,precedenti), preparati=[], popolazione=[], verifiche={}
    for(const gruppo of elenco) {
      const {ramo,genitore,uscente,nuove}=gruppo
      const seme=semi.mutazioni[ramo+g]
      const escludi=uscente?[a,politiche[uscente]]:[a]
      const {proposte,scarti}=proponi({genitore:politiche[genitore],seme,input,ids:nuove,escludi})
      popolazione.push({...gruppo,seme,proposte:proposte.map(descrivi),scarti})
      for(const p of proposte) {
        if(fermo()) return
        assert(!Object.hasOwn(politiche,p.id))
        politiche[p.id]=p
        preparati.push(conserva(fileModello(p.id),Buffer.from(p.testo)))
        verifiche[p.id]=parita(fmod(p.id),p,input,offline)
      }
    }
    const firme=diz(Object.keys(politiche),id=>politiche[id].sha256)
    const partite=programma(g,radici,elenco,firme)
    confrontaCalendario(calendario[g-1],partite,precedenti,fonti(elenco,firme))
    assert(partite.length+scelte.reduce((s,x)=>s+x.partite,0)<=piano.massimoPartite)
    const id=[...new Set(partite.map(r=>r.chi)),'A']
    const strategie={...diz(id,k=>({sha256:firme[k],firma:politiche[k].firma})),C:{sha256:null}}
    const banco={eseguibili,strategie,file:diz(id,fmod),collaudo,inverti}
    preparati.push(conserva(path('popolazione.json'),popolazione),conserva(path('parita.json'),verifiche),
      conserva(path('calendario.json'),partite))
    congela('congela proposte, genealogia e calendario di '+nome,preparati)
    if(fermo()) return
    fase(nome+'/partite')
    controlla()
    const giochi=await torneo({out:dir,area:join(area,nome),offline,fermo,
      progresso:x=>progresso({...x,generazione:g}),calendario:partite,banco,impronta})
    if(!giochi || fermo()) return
    fase(nome+'/selezione')
    const sim=leggi(join(dir,'simultaneita.json'))
    const misure=misura(giochi,sim,A)
    const scelta=seleziona(g,radici,elenco,firme,giochi,semi.spareggio)
    const registri=['simultaneita.json','partite.pgn.gz','eventi.jsonl.gz'].map(path)
    for(const f of readdirSync(join(dir,'uci')).filter(n=>n.endsWith('.jsonl.gz'))) registri.push(path('uci/'+f))
    for(const [k,v] of Object.entries(misure)) registri.push(conserva(path(k+'.json'),v))
    registri.push(conserva(path('selezione.json'),scelta))
    congela('registra partite, misure e scelta di '+nome,registri)
    scelte.push(scelta)
    riepiloghi.push({generazione:g,partite:giochi.length,condivise:scelta.condivise,
      vincitori:scelta.vincitori,...misure.costi.totale,anomalie:sim.anomalie})
    if(fermo()) return
  }
  fase('Esportazione')
  const doc=esporta(piano,impronta,politiche,scelte)
  Object.assign(doc.ingressi,{sha256:hash(file('input.json.gz')),numero:input.length})
  verificaExport(out,doc,input)
  const totali=diz(['partite','condivise','turni','nodi','riusi','ricerche','nodiFisici','anomalie'],
    k=>riepiloghi.reduce((s,r)=>s+r[k],0))
  assert.equal(totali.partite+totali.condivise,28*piano.partitePerModello)
  assert.equal(totali.anomalie,0)
  return {doc,esito:{impronta,completo:true,stato:'ciclo completo',generazioni:riepiloghi,
    totali,vincitori:scelte.at(-1).vincitori,testFinale:false}}
}

// Pubblicazione distinta dal calcolo per non esporre un vincitore parziale.
export function pubblica(out,{doc,esito},offline=false) {
  assert(esito.completo && doc.stato==='completo' && doc.partite===esito.totali.partite)
  sigilla(join(out,'esito.json'),json(esito),offline)
  sigilla(join(out,'finalisti.json'),json(doc),offline)
}
