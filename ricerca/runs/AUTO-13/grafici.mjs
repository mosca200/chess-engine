// Figure descrittive per il rapporto, generate soltanto a campagna conclusa.
// Il comando senza opzioni verifica il file già pubblicato.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'

const file=n=>new URL(n,import.meta.url)
const json=n=>JSON.parse(readFileSync(file(n)))
const esito=json('verdetto.json')
assert(esito.completa && esito.totale===960)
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

const f=(n,d=2)=>numero(n.toFixed(d))
const v=json('previsione.json').modelli, spesa=json('spesa.json').perGiocatore
const arancio='#92420b', azzurro='#335e93', tenue='#d0dbe0'
const punto=(x,y,c,r=8)=>'<circle cx="'+fisso(x)+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="2"/>'
const fisso=n=>+n.toFixed(2)
const col={N:petrolio,N0:inchiostro,H:azzurro,C:arancio,L:secondario}
const parti=[
 etichetta(28,78,'N0 impara dai risultati umani. N aggiunge esperienza autonoma. H continua sui soli dati umani.',19,secondario),
 riga(28,102,1052,102,tenue),
 etichetta(28,142,'Previsione degli esiti umani',23,inchiostro,'start',700),
 etichetta(28,172,'Perdita su 49.314 partite di test, in nat. Valori più bassi sono migliori.',17,secondario),
 etichetta(28,207,'Modello',16,secondario),etichetta(905,207,'Perdita',16,secondario,'end'),
 etichetta(1050,207,'ECE',16,secondario,'end')
]
const scala=z=>fisso(230+(z-0.68)/0.035*540)
for(let i=0;i<8;i++){
 const z=0.68+0.005*i,a=scala(z)
 parti.push(riga(a,220,a,415,tenue),etichetta(a,207,f(z,3),15,secondario,'middle'))
}
for(const [i,[k,s]] of [['L','L   lineare'],['N0','N0   iniziale'],['N','N   mista'],['H','H   umana']].entries()) {
 const y=246+i*48
 parti.push(etichetta(28,y+6,s,19,col[k],'start',700),punto(scala(v[k].perdita),y,col[k]),
   etichetta(905,y+6,f(v[k].perdita,6),18,col[k],'end',700),
   etichetta(1050,y+6,f(v[k].ece*100,3)+'%',18,col[k],'end'))
}
parti.push(etichetta(28,447,'Il riferimento a frequenze costanti ha perdita '+f(v.base.perdita,6)+' nat. ECE indica l’errore di calibrazione.',17,secondario),
 riga(28,468,1052,468,tenue),etichetta(28,510,'Forza a parità di nodi',23,inchiostro,'start',700),
 etichetta(28,540,'Punti del primo giocatore su 288 partite per serie. Le barre mostrano gli intervalli descrittivi al 95%.',17,secondario),
 etichetta(28,578,'Serie',16,secondario),etichetta(878,578,'Punti',16,secondario,'end'),
 etichetta(1050,578,'Intervallo in %',16,secondario,'end'))
const x=p=>fisso(216+5.4*p)
for(let z=0;z<=100;z+=10){
 const a=x(z)
 parti.push(riga(a,594,a,748,z===50?inchiostro:tenue,z===50?2:1),etichetta(a,578,z+'%',15,secondario,'middle'))
}
for(const [i,[k,s]] of Object.entries(esito.prove).entries()) {
 const y=620+i*52,[a,b]=s.ic.map(x), c=col[k[0]]
 parti.push(etichetta(28,y+6,k.replace('-','–'),20,c,'start',700),
   riga(a,y,b,y,c,5),riga(a,y-10,a,y+10,c,2),riga(b,y-10,b,y+10,c,2),punto(x(s.percentuale),y,c,7),
   etichetta(878,y+6,f(s.percentuale)+'%',19,c,'end',700),
   etichetta(1050,y+6,s.ic.map(a=>f(a)).join(' … '),18,secondario,'end'))
}
const d=esito.differenza
parti.push(etichetta(28,784,'Contro C, N meno H vale '+f(d.pp)+' punti percentuali con intervallo al 95% da '+f(d.ic[0])+' a '+f(d.ic[1])+'.',17,secondario),
 etichetta(28,818,'Tempo medio per ricerca fisica in finale.   '+['C','H','N'].map(k=>k+'   '+f(spesa[k].msPerRicerca)+' ms').join('      '),17,secondario))
figura('confronto.svg',1080,850,'AUTO-13    /    Previsione e forza di gioco',
 'Modelli a confronto. '+Object.entries(esito.prove).map(([k,s])=>k+' '+f(s.percentuale)+'%').join(', ')+'. '+esito.verdetto,parti)
