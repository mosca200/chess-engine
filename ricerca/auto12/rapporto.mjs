import assert from 'node:assert/strict'

// Tutto il testo deriva dal verdetto già verificato. L'arrotondamento
// riguarda soltanto la presentazione, anche quando si è vicini alla soglia.
const fmt = (x, cifre=2) => {
  if (x==null) return '—'
  assert(Number.isFinite(x))
  const [unita, decimali] = x.toFixed(cifre).split('.')
  return unita.replace(/\B(?=(\d{3})+(?!\d))/g,'.') + (decimali ? ','+decimali : '')
}
const n = x => fmt(x,0)
const punti = x => fmt(x,Number.isInteger(x)?0:1)
const segno = x => (x>0?'+':'')+fmt(x)
const pc = x => fmt(x)+'%'
const ic = ({ic:[a,b]}) => '['+fmt(a)+' … '+fmt(b)+']'
const si = x => x==null?'—':x?'sì':'no'
const tab = (titoli, righe) => {
  const riga = valori => '| '+valori.join(' | ')+' |'
  return [riga(titoli),riga(titoli.map(()=>'---')),...righe.map(riga)].join('\n')
}
const fasce = ['0','1','2','3+']
const controlli = ['E-B1','E-B2']
const titoli = {'E-A':'**E–A primaria**','E-A-comuni':'E–A comuni','E-C':'E–C','E-R':'E–R diretto',
  'R-A':'R–A','R-C':'R–C','E-B1':'E–B1','E-B2':'E–B2','E-B':'E–B media'}

function risultati(v) {
  const {finalisti,prove,coincidenti} = v
  const p = prove['E-A']
  const righe = Object.entries(titoli).filter(([k])=>prove[k]).map(([k,t])=>{
    const r = prove[k]
    return [t,n(r.n),n(r.vinte),n(r.patte),n(r.perse),punti(r.punti),fmt(r.percentuale),ic(r),r.lettura]
  })
  return [
    '# AUTO-12 · Verifica indipendente dei finalisti',
    '**'+v.verdetto+'**',
    'Nella prova primaria '+finalisti.E.id+' ottiene **'+punti(p.punti)+' punti su '+n(p.n)+
      '** contro A ('+pc(p.percentuale)+', intervallo al 95% '+ic(p)+'%). Il confronto è '+p.lettura+'.',
    tab(['Ramo','Finalista','Vincitori G1 → G2 → G3','Discendenza effettiva'],
      ['E','R'].map(k=>{
        const f=finalisti[k]
        return [k,f.id,f.vincitori.join(' → '),f.genealogia.join(' → ')]
      })),
    '## Risultati fuori campione',
    'Le '+n(v.partite)+' partite usano 144 nuove radici di 24 famiglie note estranee allo studio, con i colori invertiti. '+
      'Le nove famiglie inedite restano disponibili. Le 96 radici comuni sono fissate prima del torneo. '+
      'Le altre 48 completano solo la primaria.',
    tab(['Serie','Partite','Vinte','Patte','Perse','Punti','%','Intervallo 95% in %','Lettura'],righe),
    'Il punteggio è del primo giocatore. E–A comuni è un sottoinsieme della primaria. '+
      'E–B somma i conteggi delle due repliche e ne media le percentuali con pesi uguali. '+
      (v.ufficiale?'Il [dettaglio per famiglia e colore](DETTAGLIO.md) conserva i denominatori.':'Le repliche hanno pari numerosità.'),
    ...(coincidenti?['E e R coincidono. Le righe R–A e R–C riprendono E–A comuni ed E–C. '+
      'Lo scontro diretto non è stato giocato e il vantaggio evolutivo è indeterminato.']:[]),
    'Gli intervalli descrittivi al 95% derivano da '+n(v.repliche)+' ricampionamenti delle 24 famiglie '+
      'con reinserimento, seme '+v.seme+'. Ogni estrazione mantiene insieme radici, colori e repliche. '+
      'Medie e differenze sono ricalcolate a ogni estrazione. Un intervallo che include la parità lascia il confronto incerto e non dimostra equivalenza.'
  ]
}

function lettura(v) {
  if (v.coincidenti) return 'Gli scarti appaiati sono nulli per costruzione.'
  const {A,C,media}=v.differenze, diretto=v.prove['E-R']
  const prima=v.collaudoG3.A.pp
  const nome = x => x>0?'E':x<0?'R':null
  const direzione = x => nome(x)?'è avanti '+nome(x):'i punteggi sono pari'
  const esitoA = A.pp===0 ? 'Fuori campione i due finalisti pareggiano contro A.' :
    prima===0 ? 'Fuori campione contro A '+direzione(A.pp)+'.' :
    nome(A.pp)===nome(prima) ? 'Il vantaggio osservato in G3 per '+nome(prima)+' contro A si ripete nel punteggio fuori campione.' :
    'Contro A il vantaggio osservato in G3 per '+nome(prima)+' si inverte a favore di '+nome(A.pp)+'.'
  const scarto = diretto.percentuale-50
  const concordanza = !scarto?'Il pareggio nel diretto impedisce di individuare un favorito.':
    [A.pp,media.pp].map((x,i)=>{
      const campo=i?'La media':'Lo scarto contro A'
      return campo+(!x?' è pari a zero.':nome(x)===nome(scarto)?' concorda con il diretto.':' ha segno opposto al diretto.')
    }).join(' ')
  const avvertenza = A.includePareggio?
    'L’intervallo dello scarto contro A include lo zero. La differenza fra i finalisti contro A resta incerta.':
    'L’intervallo dello scarto contro A esclude lo zero ed è favorevole a '+nome(A.pp)+'.'
  return esitoA+' '+avvertenza+' Contro C '+direzione(C.pp)+' e nella media '+direzione(media.pp)+'. '+
    'Nello scontro diretto '+direzione(scarto)+' ('+pc(diretto.percentuale)+' per E, esito '+diretto.lettura+'). '+
    concordanza+' Il confronto dei segni riguarda i punteggi osservati.'
}

function appaiate(v) {
  const t = v.appaiate.totale, g = v.collaudoG3.totale
  const diff = ['A','C','media'].map(k=>{
    const j = k==='media'?'totale':k
    const a=v.appaiate[j], b=v.collaudoG3[j], d=v.differenze[k]
    const score = x=>punti(x.puntiE)+' / '+punti(x.puntiR)
    return [k==='media'?'Media':k,score(b),segno(b.pp),score(a),segno(d.pp),ic(d),d.lettura]
  })
  const righe = ['A','C','totale'].map(k=>{
    const a=v.appaiate[k]
    return [k,n(a.n),n(a.sequenzeIdentiche),n(a.esitiUguali),n(a.miglioriE),n(a.peggioriE),
      n(a.prime.azione),n(a.prime.saldoPrima),n(a.prime.saldoDopo),n(a.prime.mossa)]
  })
  return [
    '## E e R contro gli stessi avversari',
    lettura(v),
    'Il collaudo sui registri di G3 ha ricostruito '+n(g.n)+' coppie con '+n(g.sequenzeIdentiche)+
      ' sequenze identiche e '+n(g.esitiUguali)+' esiti uguali. E ha fatto meglio in '+n(g.miglioriE)+
      ' casi e peggio in '+n(g.peggioriE)+'. Le partite di selezione restano separate dalla verifica.',
    tab(['Avversario','G3 punti E / R','G3 Δ','Nuovi punti E / R','Nuovo Δ','Intervallo 95% del nuovo Δ','Lettura'],diff),
    'Δ misura E meno R in punti percentuali, con parità a zero. Per avversario i punti sono su '+n(v.collaudoG3.A.n)+
      ' partite in G3 e su '+n(v.appaiate.A.n)+' nella verifica. La riga Media somma i punti e dà pari peso ai due scarti. '+
      'Le '+n(t.n)+' coppie nuove includono tutte le sequenze identiche a parità di radice e colore.',
    '### Quando divergono le due partite',
    tab(['Contro','Coppie','Sequenze identiche','Esiti uguali','E meglio','E peggio','Δ azione','Δ saldo prima','Δ saldo dopo','Δ mossa'],righe),
    'Le ultime quattro colonne contano le coppie con una prima differenza nel campo indicato. '+
      'Si confrontano le decisioni dei finalisti finché la storia è comune, incluso il turno della prima mossa diversa.',
    tab(['Credito prima del turno','Turni confrontati','Azioni diverse','Mosse diverse'],
      [['Uguale',t.creditoUguale],['Diverso',t.creditoDiverso]].map(([k,x])=>[k,n(x.turni),n(x.azioniDiverse),n(x.mosseDiverse)]))
  ]
}

function controlla(v) {
  const misure=[], scarti=[], note=[]
  const {repliche}=v.confronto
  for (const k of controlli) {
    const b=k.slice(2), r=repliche[k]
    for (const [f,x] of [['Tutte',r],...fasce.map(f=>[f,r.fasce[f]])]) {
      const coppia = (campo,stile=n)=>stile(x.E[campo])+' / '+stile(x.B[campo])
      misure.push([b,f,coppia('turni'),coppia('utili'),coppia('senzaPunto'),coppia('nodiPerTurno',fmt),
        coppia('partiteConcluse'),coppia('creditoMedioResiduo',fmt)])
      const s=x.scarti
      scarti.push([b,f,...['arresti','ordinarie','estensioni'].map(a=>fmt(x.E.frequenze[a])+' / '+fmt(x.B.frequenze[a])),
        ...[s.nodiPercento,s.arrestiPP,s.ordinariePP,s.estensioniPP].map(segno)])
    }
    const alto=r.fasce['3+']
    if (alto.scarti.nodiPercento!=null) {
      note.push('Per '+b+' lo scarto di spesa passa da '+segno(r.scarti.nodiPercento)+'% nel totale a '+
        segno(alto.scarti.nodiPercento)+'% con almeno tre quote.')
    }
  }
  return [
    '## I controlli di E',
    'A ogni turno B1 e B2 sorteggiano con reinserimento un ingresso di studio. Il credito reale del controllo '+
      'determina la fascia. Solo la scelta dell’azione ignora i segnali della posizione corrente. '+
      'La ricerca PVS sceglie la mossa sulla scacchiera effettiva.',
    tab(['Quote prima del turno','Ingressi di studio','Arresti','Ordinarie','Estensioni'],
      v.tabella.map((r,i)=>[fasce[i],n(r.reduce((a,b)=>a+b)),...r.map(x=>n(x))])),
    'Ogni turno proprio fuori libro aggiunge una quota di 262.144 nodi e sottrae i nodi spesi. '+
      'Per estendere fino a due quote ne occorre almeno una di credito pregresso. C ha un limite fisso.',
    '### Denominatori, spesa e saldi',
    'Ogni coppia di numeri riporta E a sinistra e la replica indicata a destra. '+
      'La spesa media include i turni senza punto utile. Il saldo medio finale usa il numero di partite concluse, '+
      'ripartite per fascia prima dell’ultimo turno proprio. Tutti i saldi sono in nodi.',
    tab(['Replica','Quote','Turni','Utili','Senza punto','Nodi per turno','Partite','Saldo medio finale'],misure),
    '### Frequenze e scarti',
    'Le frequenze sono percentuali sui soli punti utili. Gli scarti misurano la replica meno E, in percentuale '+
      'rispetto a E per i nodi e in punti percentuali per le frequenze. Il trattino indica un denominatore assente.',
    tab(['Replica','Quote','Arresti %','Ordinarie %','Estensioni %','Δ nodi %','Δ arresti','Δ ordinarie','Δ estensioni'],scarti),
    ...(!note.length?[]:[note.join(' ')]),
    'Per ciascuna replica si controllano gli scarti aggregati in valore assoluto. Il limite è 5% per i nodi '+
      'e 5 punti percentuali per ciascuna azione, estremi inclusi. Le fasce descrivono le differenze interne alla replica.',
    ...(v.attribuzioneSospesa?['**Attribuzione ai segnali di E sospesa.** '+(v.comparabile?
      'Sono presenti anomalie nel torneo.':'Almeno una replica supera una soglia o manca un denominatore aggregato.')]:
      ['Entrambe le repliche rispettano le tolleranze aggregate. Il confronto con i controlli riguarda soltanto E.'])
  ]
}

function decisione(v) {
  const nomi = {
    completa:'Calendario completo',regolare:'Nessuna anomalia',controlloB1:'B1 comparabile',controlloB2:'B2 comparabile',
    limiteA:'Limite inferiore contro A sopra il 50%',limiteC:'Limite inferiore contro C sopra il 50%',
    limiteR:'Limite inferiore contro R sopra il 50%',limiteB:'Limite inferiore della media contro B sopra il 50%',
    puntiB1:'Punteggio contro B1 sopra il 50%',puntiB2:'Punteggio contro B2 sopra il 50%'
  }
  const motivi=[...v.esclusioni.E,...v.esclusioni.R]
  return [
    '## Decisione',
    v.verdetto+' I criteri usano i valori prima dell’arrotondamento. Contro A conta la primaria per E e il campione comune per R. '+
      'Il trattino indica un criterio non previsto.',
    tab(['Requisito','E candidato','R da confermare'],Object.entries(nomi).map(([k,t])=>[t,si(v.criteri.E[k]),si(v.criteri.R[k])])),
    ...(motivi.length?['### Motivi di esclusione',motivi.map(m=>'- '+m).join('\n')]:[]),
    'R resta una verifica secondaria e non subentra a E. Lo scontro diretto riguarda i finalisti di questa prova. '+
      'Una sola genealogia non dimostra la superiorità generale del metodo. Il validatore lascia invariati motore e genitore.'
  ]
}

export function rapporto(v) {
  assert.equal(v.schema,'andrea.auto12.verdetto')
  assert.equal(v.versione,1)
  assert.equal(v.stato,'completo')
  assert(v.completa)
  return [
    ...risultati(v),...appaiate(v),...controlla(v),...decisione(v),
    '## Dati per il ricalcolo',
    '[Verdetto](verdetto.json) · [Piano](piano.json) · [Calendario](calendario.json) · [Partite PGN](partite.pgn.gz) · '+
      '[Registri UCI](uci/) · [Simultaneità](simultaneita.json)',
    ...(v.ufficiale?['[Manifesto](../AUTO-11/finalisti.json) · [Importazione](IMPORTAZIONE.md) · [Protocollo](PIANO.md) · '+
      '[Aperture](APERTURE.md) · [Misure](MISURE.md) · [Verifiche](VERIFICHE.md)']:[]),
    '- SHA-256 del manifesto `'+v.manifesto+'`\n- SHA-256 del piano `'+v.piano+'`'
  ].join('\n\n')+'\n'
}
