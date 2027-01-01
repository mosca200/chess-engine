// Figure descrittive per il rapporto, generate soltanto a campagna conclusa.
// Il comando senza opzioni verifica i due file già pubblicati.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const file=n=>new URL(n,import.meta.url)
const json=n=>JSON.parse(readFileSync(file(n)))
const esito=json('esito.json')
assert(esito.completa && esito.partite===1440)
const coppie=['A-B1','A-B2','A-C','B1-C','B2-C']
const sfondo='#ffffff', inchiostro='#142f42', secondario='#496070', petrolio='#08685f'
const etichetta=(x,y,s,size=18,color=inchiostro,anchor='start',weight=400)=>
  '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+
  '" font-weight="'+weight+'">'+s+'</text>'
const riga=(x,y,a,b,color,width=1)=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+
  '" stroke="'+color+'" stroke-width="'+width+'"/>'
const rett=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const nome=k=>k.replace('-','–')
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

function intervalli() {
  const serie=['A-B','A-B1','A-B2','A-C','B-C','B1-C','B2-C']
  const raggio=5*Math.max(2,Math.ceil(Math.max(...serie.flatMap(k=>esito.prove[k].ic).map(v=>Math.abs(v-50)))/5))
  const x=v=>Number((500+300*(v-50)/raggio).toFixed(3))
  const elementi=[etichetta(28,71,'Punteggio del primo giocatore. A–B e B–C riassumono due repliche da 288 partite ciascuna.',17,secondario),
    rett(20,126,962,47,'#ecf6f4'),riga(25,293,980,293,'#cbd7dc'),riga(25,360,980,360,'#cbd7dc')]
  for(let z=50-raggio;z<=50+raggio;z+=5) {
    elementi.push(riga(x(z),120,x(z),526,z===50?inchiostro:'#d6e0e5',z===50?2:1),
      etichetta(x(z),110,z+'%',16,secondario,'middle',z===50?700:400))
  }
  for(const [i,k] of serie.entries()) {
    const v=esito.prove[k], y=150+i*54+(i>=3?14:0)+(i>=4?14:0)
    const [a,b]=v.ic.map(x), c=i<3?petrolio:i===3?inchiostro:'#914815'
    elementi.push(etichetta(32,y+7,nome(k),21,inchiostro,'start',i===0||i===4?700:500),
      riga(a,y,b,y,c,4),riga(a,y-9,a,y+9,c,3),riga(b,y-9,b,y+9,c,3),
      '<circle cx="'+x(v.percentuale)+'" cy="'+y+'" r="8" fill="'+c+'" stroke="white" stroke-width="2"/>',
      etichetta(961,y+7,numero(v.percentuale.toFixed(2))+'%',21,c,'end',700))
  }
  elementi.push(etichetta(28,558,'Ogni barra mostra i percentili 2,5 e 97,5 di 10.000 ricampionamenti comuni per famiglia.',16,secondario))
  figura('intervalli.svg',1000,582,'Punteggi e intervalli descrittivi al 95%',
    serie.map(k=>nome(k)+' '+numero(esito.prove[k].percentuale.toFixed(2))+'%').join(', ')+'. La verticale scura indica la parità.',elementi)
}

function famiglie() {
  const {perFamiglia}=json('famiglie.json')
  const elementi=[etichetta(28,71,'Ogni cella indica i punti su sei partite del primo giocatore, con il Bianco (B) o il Nero (N).',17,secondario)]
  const colori=['#894521','#9d552b','#b86a3f','#dc9466','#f0c4a0','#f8e4d3','#eef1f3',
    '#d5eee9','#aeddd5','#7dc6bb','#39998e','#16766f','#07574f']
  function cella(x,y,v) {
    const i=2*v
    assert(Number.isInteger(i) && i>=0 && i<=12)
    elementi.push(rett(x,y,58,29,colori[i]),etichetta(x+29,y+21,numero(v),17,
      i<3||i>9?sfondo:inchiostro,'middle',600))
  }
  for(let i=0;i<13;i++) cella(268+60*i,94,i/2)
  elementi.push(etichetta(28,116,'Scala  ·  3 = pareggio',17,secondario))
  for(const [i,k] of coppie.entries()) {
    const x=268+158*i
    elementi.push(etichetta(x+59,163,nome(k),19,i<2?petrolio:inchiostro,'middle',700),
      etichetta(x+29,189,'B',15,secondario,'middle'),etichetta(x+89,189,'N',15,secondario,'middle'))
  }
  assert.equal(Object.keys(perFamiglia).length,24)
  for(const [i,[famiglia,r]] of Object.entries(perFamiglia).entries()) {
    const y=202+i*31
    assert(/^[a-z0-9]+$/.test(famiglia))
    elementi.push(etichetta(28,y+21,famiglia,16))
    for(const [j,k] of coppie.entries()) for(const [l,c] of ['bianco','nero'].entries()) {
      assert.equal(r[k][c].n,6)
      cella(268+158*j+60*l,y,r[k][c].punti)
    }
  }
  figura('famiglie.svg',1080,966,'Risultati per famiglia e colore',
    'Ventiquattro famiglie e cinque confronti. Colori caldi sotto tre punti, verdi sopra tre. Valori anche nella tabella.',elementi)
}

intervalli()
famiglie()
