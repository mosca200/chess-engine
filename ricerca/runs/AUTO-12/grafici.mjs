// Figure descrittive per il rapporto, generate soltanto a campagna conclusa.
// Il comando senza opzioni verifica il file già pubblicato.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const file=n=>new URL(n,import.meta.url)
const json=n=>JSON.parse(readFileSync(file(n)))
const esito=json('verdetto.json')
assert(esito.completa && esito.partite===1440)
const sfondo='#ffffff', inchiostro='#142f42', secondario='#496070', petrolio='#08685f'
const etichetta=(x,y,s,size=18,color=inchiostro,anchor='start',weight=400)=>
  '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+
  '" font-weight="'+weight+'">'+s+'</text>'
const riga=(x,y,a,b,color,width=1)=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+
  '" stroke="'+color+'" stroke-width="'+width+'"/>'
const rett=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const numero=v=>String(v).replace('.',',')
function figura(n,w,h,titolo,descrizione,elementi) {
  const b=['<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+
    '" role="img" aria-labelledby="titolo desc">',
    '<title id="titolo">'+titolo+'</title>','<desc id="desc">'+descrizione+'</desc>',
    rett(0,0,w,h,sfondo),'<g font-family="Arial, Helvetica, sans-serif">',
    etichetta(28,40,titolo,26,inchiostro,'start',700),...elementi,'</g>','</svg>',''].join('\n')
  if(process.argv[2]==='genera') writeFileSync(file(n),b)
  else assert.equal(readFileSync(file(n),'utf8'),b)
}

function pannello(righe,alto,centro,asse,titolo,nota) {
  const passo=2*Math.ceil(Math.max(4,...righe.flatMap(([,v])=>v.ic.map(z=>Math.abs(z-centro))))/4)
  const x=v=>Number((545+140*(v-centro)/passo).toFixed(3))
  const f=(t,d=2)=>(centro===0 && t>0?'+':'')+numero(t.toFixed(d))
  const fine=alto+112+righe.length*44
  const parti=[etichetta(28,alto+25,titolo,23,inchiostro,'start',700),
    etichetta(28,alto+54,nota,17,secondario),
    rett(18,alto+108,1076,44,'#edf5f4'),
    etichetta(28,alto+92,'Confronto',16,secondario),
    etichetta(902,alto+92,asse,16,secondario,'end'),
    etichetta(1080,alto+92,'Intervallo al 95%',16,secondario,'end')]
  for(const i of [-2,-1,0,1,2]) {
    const a=centro+passo*i
    parti.push(riga(x(a),alto+103,x(a),fine,i? '#d6e0e5':inchiostro,i?1:2),
      etichetta(x(a),alto+92,f(a,0)+(centro===0?'':'%'),16,secondario,'middle',i?400:700))
  }
  for(const [i,[nome,v]] of righe.entries()) {
    const y=alto+130+i*44, p=v.percentuale??v.pp
    const [a,b]=v.ic.map(x), c=nome.startsWith('R')?'#8f431d':i===0?petrolio:inchiostro
    parti.push(etichetta(28,y+6,nome,19,c,'start',i===0?700:500),
      riga(a,y,b,y,c,4),riga(a,y-8,a,y+8,c,2),riga(b,y-8,b,y+8,c,2),
      '<circle cx="'+x(p)+'" cy="'+y+'" r="7" fill="'+c+'" stroke="white" stroke-width="2"/>',
      etichetta(902,y+6,f(p),19,c,'end',700),
      etichetta(1080,y+6,f(v.ic[0])+' … '+f(v.ic[1]),18,secondario,'end'))
  }
  return parti
}

const p=esito.prove, d=esito.differenze
const partite=[['E–A primaria',p['E-A']],['E–A comuni',p['E-A-comuni']],['E–C',p['E-C']],
  ['E–R diretto',p['E-R']],['R–A',p['R-A']],['R–C',p['R-C']],['E–B1',p['E-B1']],
  ['E–B2',p['E-B2']],['E–B media',p['E-B']]]
const coppie=[['Media A e C',d.media],['Contro A',d.A],['Contro C',d.C]]
const desc=[...partite,...coppie].map(([n,v])=>n+' '+numero((v.percentuale??v.pp).toFixed(2))+
  ' ['+v.ic.map(t=>numero(t.toFixed(2))).join(' … ')+']').join(', ')
figura('intervalli.svg',1112,920,'AUTO-12   /   E22 e R32 fuori campione',desc,[
  ...pannello(partite,65,50,'Punti %','Punteggio del primo giocatore',
    'La primaria usa 144 radici. Le altre serie si basano sulle stesse 96 radici comuni. La verticale indica il 50%.'),
  riga(28,600,1080,600,'#cbd7dc'),
  ...pannello(coppie,618,0,'Scarto in pp','Differenze appaiate fra E e R',
    'In punti percentuali, sulle sole radici comuni. A sinistra dello zero è avanti R, a destra E.'),
  etichetta(28,895,'Intervalli descrittivi da 10.000 estrazioni comuni delle 24 famiglie. Ogni estrazione conserva colori e repliche.',17,secondario)
])
