import { codes, protocol } from './piano.mjs'
import { categories, scopes } from './tracce.mjs'

const fmt = [0, 1, 2, 3, 4].map(d => new Intl.NumberFormat('it-IT', {
  useGrouping: 'always', minimumFractionDigits: d, maximumFractionDigits: d
}))
const num = (x, d = 0) => fmt[d].format(x).replace('-', '−')
const signed = (x, d = 0) => (x > 0 ? '+' : '') + num(x, d)
const pct = n => signed(n, 4) + '%'
const range = x => 'da ' + pct(x.ci95[0]) + ' a ' + pct(x.ci95[1])
const points = x => signed(x.estimate, 4) + ' pp (IC 95% da ' +
  signed(x.ci95[0], 4) + ' a ' + signed(x.ci95[1], 4) + ')'
const ms = x => num(x, 3)
const time = t => ms(t.median) + ' / ' + ms(t.p95)
const signs = x => [x.fewer, x.equal, x.more].map(v => num(v)).join(' / ')
const groupName = { breve: 'Brevi', lunga: 'Lunghe' }
const typeName = { quiet: 'Tranquilla', capture: 'Cattura', promotion: 'Promozione' }
const scopeName = { root: 'Radice', internal: 'Interni' }
const code = v => '\u0060' + v + '\u0060'
const pair = c => c.a + ' − ' + c.b
const elapsed = (a, b) => num((Date.parse(b) - Date.parse(a)) / 1000, 3)
function table(header, rows) {
  const format = cells => '| ' + cells.join(' | ') + ' |'
  return [format(header), format(header.map(() => '---')), ...rows.map(format)].join('\n')
}

function decision(result) {
  const { groups, decision: d } = result
  const { comparisons, contrast } = groups.totale
  const [s, p, off, on] = comparisons
  function describe(name, c, verdict) {
    return '**' + name + ' · ' + verdict.visits + '.** Con il riuso, il quarto livello costa ' +
      num(c.d4.left) + ' visite contro ' + num(c.d4.right) + ' a opzione spenta. ' +
      'La differenza è **' + signed(c.d4.total) + ' (' + pct(c.d4.estimate) + ', IC 95% ' + range(c.d4) + ')**. ' +
      'Il tempo esterno totale fino a d4 varia di ' + signed(c.wallMs.total, 3) + ' ms (' +
      pct(c.wallMs.estimate) + ', IC 95% ' + range(c.wallMs) + ').'
  }
  const bothMore = d.SogliaConferma.visits === 'aggravio' && d.PVS.visits === 'aggravio'
  const contrastText = d.greaterForThreshold
    ? bothMore ? 'L’aggravio relativo è minore per SogliaConferma. Il costo cresce in entrambi i metodi.'
      : 'L’effetto relativo è più favorevole per SogliaConferma.'
    : 'Non emerge un vantaggio relativo maggiore per SogliaConferma.'
  const recommend = (name, test) => (test.replicate ? 'Raccomando' : 'Non raccomando') +
    ' una replica per ' + name + '.'
  return [
    '## Esito e decisione', '',
    describe('SogliaConferma', s, d.SogliaConferma), '', describe('PVS, controllo secondario', p, d.PVS), '',
    'La variazione di SogliaConferma meno quella di PVS è **' + points(contrast.d4) + '**. ' +
      contrastText + ' Il divario d4 fra SogliaConferma e PVS passa da ' + signed(off.d4.total) +
      ' visite (' + pct(off.d4.estimate) + ') a ' + signed(on.d4.total) + ' (' + pct(on.d4.estimate) + ').', '',
    '**' + recommend('SogliaConferma', d.SogliaConferma) + '** ' + recommend('PVS', d.PVS) +
      ' La decisione richiede tutte le FEN, controlli superati, IC delle visite interamente sotto zero ' +
      'e tempo totale osservato senza aumento per lo stesso metodo. ' +
      (bothMore ? 'I controlli e la copertura sono completi. Entrambi i costi aumentano. ' : '') +
      'ReuseDefense resta disattivata. AlphaBeta resta la modalità predefinita.'
  ].join('\n')
}

function setup(run, result) {
  const { config, manifest, status } = run
  const { environment: env } = manifest
  const c = result.coverage, audit = result.checks.coverage
  return [
    '## Protocollo e verifiche', '',
    'Tutte le 320 FEN di sviluppo di [T03-02](../' + protocol.previous + '/risultati.md), ' +
      '160 brevi e 160 lunghe, senza esclusioni. Le 960 della replica T03-03 restano fuori. ' +
      'Un solo eseguibile ' + config.build + ', un thread e TT da 120 MiB con una nuova generazione a ogni ' +
      code('go') + '. ' + env.cpu + ', Windows ' + env.version + ' ' + env.arch + ', Node.js ' + env.node + '.', '',
    '[Suite Release](../' + config.suite + '/verifica.json) superata prima delle misure. SHA-256 del resoconto ' +
      code(config.suiteHash) + ', del motore ' + code(config.binary) + '. ' +
      '[Minimax esaustivo](../' + config.suite + '/minimax.log) con e senza TT, ' +
      '[prove dirette e arresti](../' + config.suite + '/controllo.log) e [protocollo UCI](../' +
      config.suite + '/protocollo.log).', '',
    'S indica SogliaConferma, P indica PVS. Il suffisso 0 indica opzione spenta e 1 accesa. ' +
      'Il [calendario](calendario.jsonl.gz) è stato congelato il ' + code(manifest.frozen) +
      ', prima della [raccolta](raccolta.json) iniziata il ' + code(status.start) + '. ' +
      'Mulberry32 con seme ' + code(protocol.seed) + ' permuta le quattro etichette per FEN e le FEN di ciascun giro. ' +
      'Con le sequenze ' + protocol.sequences.join(', ') + ' ogni configurazione occupa tutti i posti ' +
      'una volta. Le ' + num(c.precedences) + ' precedenze interne ai blocchi coprono tutte le 12 coppie ' +
      'ordinate una volta per FEN.', '',
    'Dopo [otto riscaldamenti](riscaldamento.jsonl.gz) su due posizioni esterne, ' +
      num(c.completed) + ' [ricerche cronometrate](misure.jsonl.gz) in quattro giri. Cronometro monotono da ' +
      code('go depth 4') + ' a ' + code('bestmove') + ', inclusi trasporto UCI e gestione dei suggerimenti. ' +
      'Configurazione, caricamento della FEN, verifiche e scritture sono fuori intervallo. La fase delle misure ' +
      'ha richiesto ' + elapsed(status.startTiming, status.endTiming) + ' s comprese le operazioni tra ricerche. ' +
      'Il ciclo completo con tracce è durato ' + elapsed(status.start, status.end) + ' s.', '',
    '- Tutte le ricerche sono complete, con ' + num(c.levels) + ' livelli e conteggi ripetibili. Le configurazioni ' +
      'spente riproducono mossa, valori o limiti e visite dei ' + num(c.historical) + ' livelli storici. ' +
      'Identità acceso/spento fino a d3 in ' + num(c.samePrefix) + ' confronti.',
    '- In ' + num(c.pairedLevels) + ' confronti a quattro per livello la mossa coincide, i due PVS danno lo stesso ' +
      'valore esatto e i due intervalli a soglia lo contengono.',
    '- Le ' + num(c.traces) + ' [tracce](tracce.jsonl.gz) provengono da un processo successivo. Riproducono ' +
      'decisioni e conteggi, con tempi esclusi. La verifica ricostruisce le finestre, le domande e le coppie locali ' +
      'per padre. [Nessuna anomalia](anomalie.json).',
    '- [Controllo indipendente](legali.json) con chess.js ' + result.checks.version + ' sui ' +
      num(audit.children) + ' figli ordinari. Su ' + num(audit.offers) + ' suggerimenti esaminati nella lista legale, ' +
      num(audit.legal) + ' sono legali e ' + num(audit.illegal) + ' illegali. Verificati ' + num(audit.changes) +
      ' cambi di ordine, senza differenze.'
  ].join('\n')
}

function effects(groups) {
  const { methods, comparisons, contrast } = groups.totale
  const visit = x => num(x.median, 1) + ' / ' + num(x.p95)
  const distribution = (field, label) => comparisons.map(c => {
    const x = c[field]
    return [label, pair(c), signed(x.total), pct(x.estimate), range(x), signs(x), visit(x),
      num(x.saved) + ' / ' + num(x.added)]
  })
  return [
    '## Confronti appaiati', '',
    'Le visite a d4 sono la differenza tra i cumulativi d4 e d3. Ogni FEN conta una volta, a prescindere ' +
      'dall’uso della difesa. Per A − B la variazione è ' + code('100 × (Σ A − Σ B) / Σ B') +
      '. Il segno negativo indica un costo minore di A. I tre conteggi indicano meno, uguale o più costo. ' +
      'La mediana usa il punto medio dei due valori centrali e il p95 il rango superiore.', '',
    'Intervalli percentili al 95% da ' + num(protocol.resamples) + ' ricampionamenti con reinserimento, ' +
      'Mulberry32 con seme ' + code(protocol.bootstrapSeed) + ' e FEN ordinate per ID ASCII. ' +
      'Gli stessi indici estraggono insieme metodi, opzioni e quattro tempi della FEN. A ogni estrazione si ' +
      'ricalcolano i rapporti delle somme e poi la loro differenza in punti percentuali (pp). ' +
      'Estremi ai ranghi 250 e 9.750. Solo un intervallo interamente sotto zero indica risparmio, ' +
      'interamente sopra zero indica aggravio. Se contiene zero, l’esito è inconcludente.', '',
    '### Visite', '',
    table(['Config.', 'Fino a d3', 'Solo d4', 'd4 mediana / p95', 'Fino a d4', 'Cumulativo mediana / p95'],
      methods.map(m => [m.code, num(m.d3), num(m.d4.total), visit(m.d4), num(m.nodes.total), visit(m.nodes)])), '',
    table(['Costo', 'Coppia', 'Δ totale', 'Var.', 'IC 95%', 'FEN − / = / +', 'Δ mediana / p95', 'Tolte / aggiunte'],
      [...distribution('d4', 'Solo d4'), ...distribution('cumulative', 'Cumulativo')]), '',
    'Il divario fra le due variazioni sul cumulativo è ' + points(contrast.nodes) +
      '. Il prefisso identico entro metodo lascia invariata la differenza assoluta acceso meno spento.', '',
    '### Tempi esterni fino a d4', '',
    'Tutti i tempi sono in millisecondi. Totali su 1.280 ricerche per configurazione. ' +
      'Le prime distribuzioni usano ogni singola ricerca, le ultime la media dei quattro giri per FEN.', '',
    table(['Config.', 'Totale', 'Media', 'Mediana / p95', 'Mediana / p95 per FEN', 'Totali giri 1 / 2 / 3 / 4'],
      methods.map(m => [m.code, ms(m.wallMs.total), ms(m.wallMs.mean), time(m.wallMs), time(m.perFenMs),
        m.byRepMs.map(x => ms(x.total)).join(' / ')])), '',
    table(['Coppia', 'Δ totale', 'Var.', 'IC 95%', 'Δ mediana / p95', 'Ricerche − / = / +',
      'Δ mediana / p95 per FEN', 'FEN − / = / +'], comparisons.map(c => {
      const t = c.wallMs
      return [pair(c), signed(t.total, 3), pct(t.estimate), range(t), time(t), signs(t), time(t.perFen), signs(t.perFen)]
    })), '',
    'Le differenze confrontano la stessa FEN nello stesso giro. Per il conteggio delle posizioni si confrontano ' +
      'i quattro tempi sommati prima dell’arrotondamento. La differenza fra le variazioni di tempo è ' +
      points(contrast.ns) + '.', '',
    '### Brevi e lunghe', '',
    'Lettura descrittiva dei due gruppi fissati in T03-02. La decisione riguarda l’intero campione.', '',
    table(['Gruppo', 'Coppia', 'Δ d4', 'Var. d4', 'IC 95%', 'FEN − / = / +', 'Δ ms', 'Var. tempo'],
      ['breve', 'lunga'].flatMap(g => groups[g].comparisons.slice(0, 2).map(c => [
        groupName[g] + ' (' + groups[g].n + ')', pair(c), signed(c.d4.total), pct(c.d4.estimate), range(c.d4),
        signs(c.d4), signed(c.wallMs.total, 3), pct(c.wallMs.estimate)
      ])))
  ].join('\n')
}

function diagnosis(data) {
  const active = ['S1', 'P1']
  const values = (obj, ...fields) => fields.map(k => num(obj[k]))
  const rows = active.flatMap(c => scopes.flatMap(s => {
    const g = data[c][s]
    return [['Tutte', g.total], ...categories.map(k => [typeName[k], g.byType[k]])]
      .map(([type, counts]) => [c, scopeName[s], type, counts])
  }))
  const work = d => [...d.byPly, d.quiescence, d.d4]
  const delta = c => {
    const control = work(data[c[0] + '0'])
    return [c + ' − ' + c[0] + '0', ...work(data[c]).map((v, i) => signed(v - control[i]))]
  }
  return [
    '## Cosa succede nelle risposte', '',
    'Un padre conserva solo l’ultima candidata confutata e la risposta che ha causato il taglio beta. ' +
      'Alla domanda successiva sulla stessa candidata non propone quella risposta. Per una sorella la cerca ' +
      'nella lista legale, promozione compresa. La colloca dietro l’eventuale mossa legale della TT o in testa, ' +
      'con ordine residuo stabile. Punteggio e taglio vengono ricalcolati. L’effetto è limitato ai figli ' +
      'ordinari in d4. Alla radice riguarda le risposte alle candidate, senza spostare le candidate stesse.', '',
    table(['Config.', 'Figli', 'Stessa', 'Disponibili', 'TT diretta', 'Terminale', 'Reclamo', 'Lista',
      'FEN con cambio', 'FEN con prova'], active.map(c => [
      c, ...values(data[c].total, 'calls', 'same', 'available', 'direct', 'terminal', 'claim', 'ordered'),
      num(data[c].positionsChanged), num(data[c].positionsTried)
    ])), '',
    'Una coppia è disponibile se proviene da una candidata diversa dello stesso padre. Il conteggio esclude ' +
      'le nuove verifiche della stessa candidata e include le uscite prima della lista. ' +
      'Nella lista le classi si escludono a vicenda. “Già prima” indica il primo posto libero dopo la TT. ' +
      '“Saltate” conta le risposte spostate al secondo posto quando il primo produce già il taglio.', '',
    table(['Config.', 'Disponibili', 'Lista', 'Illegali', 'Uguali TT', 'Già prime', 'Spostate', 'Saltate',
      'Provate', 'Tagli', 'Fallite', 'Visite fallite'], active.map(c => [
      c, ...values(data[c].total, 'available', 'ordered', 'illegal', 'match', 'first', 'changed',
        'skipped', 'tried', 'cuts', 'failed', 'failedVisits')
    ])), '',
    '### Radice, nodi interni e tipo di risposta', '',
    'Il tipo è quello della risposta nella nuova posizione se ne è verificata la legalità, altrimenti quello all’origine. ' +
      'Una promozione con cattura è inclusa nelle catture. Il padre di un figlio a ply 1 è la radice, ' +
      'a ply 2 o 3 è interno. Ogni riga “Tutte” è il subtotale delle tre successive.', '',
    table(['Config.', 'Padre', 'Risposta', 'Disponibili', 'Lista', 'Illegali', 'Uguali TT', 'Già prime',
      'Spostate', 'Saltate'], rows.map(([c, s, type, a]) => [
      c, s, type, ...values(a, 'available', 'ordered', 'illegal', 'match', 'first', 'changed', 'skipped')
    ])), '',
    table(['Config.', 'Padre', 'Risposta', 'Provate', 'Tagli', 'Fallite', 'Visite con taglio', 'Visite fallite'],
      rows.map(([c, s, type, a]) => [
        c, s, type, ...values(a, 'tried', 'cuts', 'failed', 'cutVisits', 'failedVisits')
      ])), '',
    'Ogni prova comprende il suo sottoalbero e l’eventuale seconda ricerca PVS. Un fallimento significa ' +
      'che la risposta spostata non ha tagliato, anche quando una mossa successiva ci riesce. ' +
      'I costi per tentativo possono sovrapporsi. Unendo gli intervalli di visite dei fallimenti per FEN ' +
      'si ottengono ' + num(data.S1.distinctFailedVisits) + ' visite distinte in S1 e ' +
      num(data.P1.distinctFailedVisits) + ' in P1. Queste visite includono lavoro che potrebbe essere ' +
      'necessario anche nell’ordine di controllo.', '',
    '### Dove varia il costo a d4', '',
    'Il conteggio seguente assegna ogni visita una sola volta. Per configurazione si aggiungono 320 visite ' +
      'alla radice alle quattro componenti. La radice si annulla nelle differenze.', '',
    table(['Config.', 'Ply 1', 'Ply 2', 'Ply 3', 'Quiescenza', 'Totale d4'],
      [...codes.map(c => [c, ...work(data[c]).map(v => num(v))]), ...active.map(delta)]), '',
    'In quiescenza SogliaConferma registra ' + signed(data.S1.quiescence - data.S0.quiescence) +
      ' visite e PVS ' + signed(data.P1.quiescence - data.P0.quiescence) + ' rispetto ai rispettivi controlli. ' +
      'Sui tre ply ordinari la differenza è ' + signed(data.S1.total.calls - data.S0.total.calls) +
      ' per SogliaConferma e ' + signed(data.P1.total.calls - data.P0.total.calls) + ' per PVS. ' +
      'La quiescenza usa le stesse regole in tutti i casi.', '',
    'Il solo conteggio dei tagli non misura il risparmio. Anche un taglio riuscito può richiedere più visite ' +
      'della prima risposta nell’ordine precedente. L’ordine può cambiare anche i limiti fail-soft, le domande ' +
      'successive e le linee che entrano in quiescenza. Il saldo appaiato copre l’intera iterazione.'
  ].join('\n')
}

function examples(extremes) {
  function one(label, item) {
    const { id, mode, move, fen, delta, off, on, first, largest: main } = item
    const address = (row, e) => code(row.line + ':' + e.index)
    const cut = m => m === '0000' ? 'nessuno' : code(m)
    const details = []
    if (first) {
      const { source: a, active: b, control: c, path } = first
      details.push(
        '- Prima prova dopo ' + code(path.join(' ')) + '. Nel padre ' + code(b.parent) + ', ' +
          code(a.cut) + ' aveva confutato ' + code(a.move) + ' (' + address(on, a) +
          ', valore ' + a.value + ' con beta ' + a.beta + ').',
        '- Nel figlio ' + code(b.start) + ', finestra ' + code('[' + b.alpha + ', ' + b.beta + ')') +
          ', la risposta ' + code(b.reply) + ' passa dalla posizione ' + b.before + ' alla ' + b.after +
          ' (TT ' + (b.tt === '0000' ? 'assente' : code(b.tt)) + '). Costa ' + num(b.cost) +
          ' visite e restituisce ' + b.score + (b.cut === b.reply ? ' con taglio.' : ' senza taglio.'),
        '- Intero figlio a parità di ingresso, spento ' + address(off, c) + ' con ' + num(c.nodes) +
          ' visite e taglio ' + cut(c.cut) + ', acceso ' + address(on, b) + ' con ' + num(b.nodes) +
          ' e taglio ' + cut(b.cut) + '.'
      )
    }
    return [
      '### ' + mode + ' · ' + label + ' · ' + code(id), '',
      code(fen), '',
      'Decisione comune ' + code(move) + '. Da ' + num(off.d4) + ' a ' + num(on.d4) +
        ' visite a d4 (**' + signed(delta) + '**). Tracce spenta e accesa alle righe ' + off.line +
        ' e ' + on.line + '. Fra le candidate alla radice, il contributo maggiore nella direzione del saldo è ' +
        code(main.move) + ', da ' + num(main.off) + ' a ' + num(main.on) + ' visite (' + signed(main.delta) +
        '), sommando tutte le chiamate.', '',
      ...details,
      '- Nell’intera posizione si contano ' + num(on.counts.tried) + ' prove, ' + num(on.counts.cuts) +
        ' tagli e ' + num(on.counts.failed) + ' fallimenti (' + num(on.counts.failedVisits) + ' visite inclusive).'
    ].join('\n')
  }
  return [
    '## Tracce agli estremi',
    'Estremi delle differenze di visite a d4 per metodo, con precedenza all’ID minore in caso di parità. ' +
      'I riferimenti ' + code('riga:indice') + ' partono da 1 nella sequenza decompressa di [tracce.jsonl.gz](tracce.jsonl.gz) ' +
      'e nel vettore ' + code('lines') + '. [estremi.json](estremi.json) conserva tutti i figli della radice, ' +
      'il taglio di origine e la prima prova dopo un cambio d’ordine. Le due chiamate iniziano con la stessa ' +
      'storia e finestra. Questo esempio locale illustra il meccanismo e da solo non spiega il saldo della FEN.',
    ...Object.values(extremes).flatMap(m => [
      one('maggior risparmio', m.lowest), one('maggior aggravio', m.highest)
    ])
  ].join('\n\n')
}

export function render(run, result, extremes) {
  return [
    '# T03-04 · Provare prima la stessa difesa riduce le visite?',
    decision(result), setup(run, result), effects(result.groups), diagnosis(result.diagnosis), examples(extremes),
    '## Limiti e riproduzione',
    'La prova riguarda 320 posizioni di sviluppo alla sola profondità quattro. Il campionamento per FEN ' +
      'non corregge per eventuali famiglie di aperture comuni. I tempi dipendono da macchina e carico. ' +
      'Il confronto riguarda l’ordinamento condiviso a parità di ricerca e non misura la forza di gioco. ' +
      'Nessuna stima Elo, selezione di posizioni o regolazione dopo la prova.',
    '[Manifesto](manifest.json) (SHA-256 ' + code(result.manifestHash) + '), [hash dei dati](raccolta.json), ' +
      '[configurazioni e tempi per giro](posizioni.csv), [coppie per metodo](coppie.csv), ' +
      '[conteggi per padre e tipo](difese.csv), [risultati completi](risultati.json) e ' +
      '[comandi e formato della traccia](../../README.md#t03-04--riuso-delle-difese). ' +
      'Dalla radice del repository, con Node.js ' + run.manifest.environment.node + ', ' +
      'il comando seguente verifica i sei file derivati byte per byte senza eseguire il motore.',
    code('node ricerca/difese/riepilogo.mjs ' + result.id + ' --verifica')
  ].join('\n\n') + '\n'
}
