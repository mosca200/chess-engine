// Resoconto descrittivo. Usa soltanto modelli e misure già registrati.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const file=n=>new URL(n,import.meta.url)
const json=n=>JSON.parse(readFileSync(file(n)))
const verifica=(nome,b)=>{
  if(process.argv[2]==='genera') writeFileSync(file(nome),b)
  else assert.equal(readFileSync(file(nome),'utf8'),b)
}
const doc=json('finalisti.json'), esito=json('esito.json')
assert(esito.completo && doc.stato==='completo' && doc.partite===esito.totali.partite)
const num=(n,d=0)=>n===null?'—':n.toLocaleString('it-IT',{useGrouping:'always',minimumFractionDigits:d,maximumFractionDigits:d})
const punti=p=>num(p,p%1?1:0)
const md=[]
const r=(...s)=>md.push(s.join(''))
const dati=(...s)=>r('| ',s.join(' | '),' |')
function tabella(...titoli) {
  dati(...titoli)
  r('| --- |',' ---: |'.repeat(titoli.length-1))
}
const modello=id=>'['+id+'](modelli/'+id+'.txt)'
const sintesi=[1,2,3].map(g=>json('G'+g+'/selezione.json'))
r('# AUTO-11 · Classifiche e comportamento\n')
r('[Rapporto](RAPPORTO.md) · [Regola di selezione](SELEZIONE.md) · [Finalisti](finalisti.json) · [Ricalcolo](VERIFICHE.md)\n')
r('Ogni candidato riparte da zero punti e disputa 32 partite contro A e 32 contro C. Le righe sono ordinate secondo la regola di selezione congelata. La chiave abbreviata di spareggio mostra le prime otto cifre esadecimali. Le classifiche JSON contengono le chiavi complete.\n')
r('Nei profili, i conteggi delle tre azioni comprendono solo i punti utili. La colonna ≠ A conta le decisioni diverse da quelle che A avrebbe preso sugli stessi segnali e con lo stesso saldo. Il residuo somma i saldi finali. Le medie includono anche i turni senza punto utile e le risposte riusate. A e C sono i riferimenti su tutti gli incontri fisici della generazione.\n')
r('La diversità delle mosse si misura su 64 coppie di partite per ogni coppia di candidati. A parità di radice, colore e avversario si segue la storia comune fino alla prima mossa diversa inclusa. Si contano le azioni diverse su tutti i turni propri appaiati. Le ultime due colonne limitano il confronto ai turni con lo stesso saldo iniziale.\n')
for(const s of sintesi) {
  const g='G'+s.generazione+'/', popolazione=json(g+'popolazione.json')
  const profili=json(g+'profili.json'), movimenti=json(g+'diversita.json')
  r('## Generazione ',s.generazione,'\n')
  r('[Proposte e scarti](',g,'popolazione.json) · [Calendario](',g,'calendario.json) · [Selezione](',g,'selezione.json) · [PGN](',g,'partite.pgn.gz) · [Risposte UCI](',g,'uci)\n')
  for(const [ramo,righe] of Object.entries(s.classifiche)) {
    const gruppo=popolazione.find(x=>x.ramo===ramo)
    r('### ',ramo==='G'?'Classifica comune':'Percorso '+ramo,'\n')
    r('Genitore delle proposte ',modello(gruppo.genitore),'. ',gruppo.uscente?'Uscente '+modello(gruppo.uscente)+'. ':'',
      'Seme ',gruppo.seme,'. Tentativi scartati ',gruppo.scarti.length,'.\n')
    tabella('Politica','Vinte','Patte','Perse','Contro A','Contro C','Punti','Spareggio')
    for(const [i,t] of righe.entries()) dati(modello(t.id),t.vinte,t.patte,t.perse,punti(t.contro.A.punti),
      punti(t.contro.C.punti),i===0?'**'+punti(t.punti)+'**':punti(t.punti),'`'+t.spareggio.slice(0,8)+'`')
    r()
  }
  r('### Distanze sulle 21.320 azioni di studio\n')
  r('Il minimo comprende genitore, A, eventuale uscente e proposte già accettate nello stesso gruppo. La soglia è 214.\n')
  tabella('Figlio','Genitore','Tentativo','Dal genitore','Da A','Minimo','Firma abbreviata')
  for(const x of popolazione) for(const p of x.proposte)
    dati(modello(p.id),p.genitore,p.tentativo,num(p.distanze[p.genitore]),num(p.distanze.A),
      num(Math.min(...Object.values(p.distanze))),'`'+p.firma.slice(0,12)+'`')
  r('\n### Turni, azioni e credito\n')
  tabella('Politica','Turni','Senza punto','Arresti','Ordinarie','Estensioni','≠ A','Nodi/turno','Residuo')
  for(const id of Object.keys(profili).sort()) {
    const v=profili[id]
    dati(id,num(v.turni),num(v.senzaPunto),num(v.arresti),num(v.ordinarie),num(v.estensioni),
      num(v.diversiDaA),num(v.nodiPerTurno,2),num(v.residuo))
  }
  r('\n### Diversità delle mosse\n')
  tabella('Coppia','Sequenze uguali','Sequenze diverse','Turni comuni','Azioni diverse','Saldi uguali','Mosse diverse a saldo uguale')
  for(const [c,x] of Object.entries(movimenti)) {
    assert.equal(x.primaDifferenzaAvversario,0)
    assert.equal(x.sequenzeUguali+x.primaDifferenzaCandidato,64)
    dati(c.replace('-','–'),x.sequenzeUguali,x.primaDifferenzaCandidato,num(x.turniPropriAppaiati),num(x.azioniDiverse),
      num(x.saldiUguali),num(x.mosseDiverseASaldoUguale))
  }
  r()
}
verifica('DETTAGLIO.md',md.join('\n'))

// Percorsi di selezione. Ogni colonna riparte da zero.
const scuro='#153148', verde='#086652', ruggine='#94421f', grigio='#486174'
const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="585" viewBox="0 0 1040 585" role="img" aria-labelledby="tit desc">',
  '<title id="tit">Tre generazioni di selezione</title>',
  '<desc id="desc">Ogni classifica assegna fino a 64 punti per candidato. Dopo la prima generazione E muta il vincitore, R muta sempre A. Finalisti '+
    doc.finalisti.E.id+' e '+doc.finalisti.R.id+'.</desc>',
  '<rect width="1040" height="585" fill="white"/>','<g font-family="Arial, Helvetica, sans-serif">']
function testo(x,y,s,d=17,col=scuro,peso=400,a='start') {
  svg.push('<text x="'+x+'" y="'+y+'" font-size="'+d+'" fill="'+col+'" font-weight="'+peso+'" text-anchor="'+a+'">'+s+'</text>')
}
function rett(x,y,w,h,c) {
  svg.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+c+'"/>')
}
function gruppo(s,k,x,y,c) {
  const v=s.classifiche[k], prop=json('G'+s.generazione+'/popolazione.json').find(p=>p.ramo===k)
  testo(x,y,k==='G'?'Comune · da A':k+' · proposte da '+prop.genitore,19,c,700)
  for(const [i,p] of v.entries()) {
    const a=y+14+i*33
    const primo=i===0
    if(primo) rett(x-8,a-2,298,31,k==='R'?'#f9ede5':'#e7f4f0')
    testo(x,a+20,p.id+(p.id===prop.uscente?' *':''),17,primo?c:scuro,primo?700:400)
    rett(x+65,a+9,155,8,'#e1e9eb')
    rett(x+65,a+9,155*p.punti/64,8,primo?c:'#778d9e')
    rett(x+141.5,a+5,2,16,scuro)
    testo(x+280,a+20,punti(p.punti),18,primo?c:scuro,primo?700:400,'end')
  }
}
testo(32,40,'Tre generazioni di selezione',26,scuro,700)
testo(32,69,'Punti su 64. La tacca indica 32 punti. Il primo classificato è evidenziato in ogni gruppo.',17,grigio)
for(const [i,x] of [38,374,708].entries()) testo(x,110,'GENERAZIONE '+(i+1),15,grigio,700)
gruppo(sintesi[0],'G',38,255,verde)
for(const [i,x] of [374,708].entries()) {
  gruppo(sintesi[i+1],'E',x,148,verde)
  gruppo(sintesi[i+1],'R',x,358,ruggine)
}
testo(32,565,'* Vincitore uscente, rivalutato sulle nuove aperture. A pari punti decide la chiave di spareggio.',16,grigio)
svg.push('</g>','</svg>','')
verifica('selezione.svg',svg.join('\n'))
