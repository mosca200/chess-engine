import { plan } from './base.mjs'

const budgets = { nodi: '65.536 nodi', t50: '50 ms', t200: '200 ms' }
const groups = { totale: 'Totale', ordinaria: 'Mediogiochi', tattica: 'Tattiche' }
const fmt = v => v.toFixed(3).replace('.', ',')
const range = v => v.map(fmt).join(' … ')
const header = names => ['| ' + names.join(' | ') + ' |', '| ' + names.map(() => '---').join(' | ') + ' |']
const row = cells => '| ' + cells.join(' | ') + ' |'

export function csv(rows) {
  function flatten(p) {
    const { id, group, turn, game, family, budget, rep, ref, solution, sign, common } = p
    const data = { id, group, turn, game, family, budget, rep, ref, solution }
    for (const mode of plan.modes)
      for (const [k, v] of Object.entries(p[mode])) data[mode + '_' + k] = v
    for (const name of ['duel', 'triple']) {
      const t = p[name]
      data[name] = t.status
      data[name + '_depth'] = t.depth
      for (const [i, role] of (name === 'duel' ? plan.modes : [...plan.modes, 'ref']).entries())
        data[name + '_' + role] = t.values[i]
    }
    return { ...data, sign, common }
  }
  const lines = rows.map(flatten)
  const cell = v => {
    const s = String(v ?? '')
    return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s
  }
  return [Object.keys(lines[0]), ...lines.map(p => Object.values(p))]
    .map(line => line.map(cell).join(',')).join('\n') + '\n'
}

export function tables(result) {
  const all = []
  for (const [budget, name] of Object.entries(budgets))
    for (const [key, label] of Object.entries(groups)) {
      const g = result.groups[key]
      all.push({ budget: name, key, label, clusters: g.clusters, ...g[budget] })
    }
  const stats = all.filter(t => t.key === 'totale')
  const j = result.judge
  const lines = ['# Risultati delle coppie', '',
    'Esito del criterio preregistrato **' + result.verdict + '**. Segno positivo per SogliaConferma (S), negativo per PVS (P).',
    '', '## Scelta per coppia', '',
    'N comprende tutte le repliche. F e D indicano divergenze a favore e a danno di S. Nulle indica divergenze giudicabili sotto soglia o con stesso esito di matto. La somma di uguali, F, D, nulle e incerte vale N. Certe e stimate ripartiscono F, D e nulle.',
    '', ...header(['Budget', 'Gruppo', 'N', 'Uguali', 'F', 'D', 'Nulle', 'Incerte', 'Certe', 'Stimate']),
    ...all.map(t => row([t.budget, t.label, t.n, t.same, t.favorable, t.unfavorable, t.neutral,
      t.uncertain, t.certain, t.estimated])), '',
    '## Saldo per 100 coppie', '',
    'Saldo = 100 × (F − D) / N. Gli estremi attribuiscono tutte le divergenze incerte a P o a S. L’intervallo percentile riguarda il saldo con incerte a zero. K indica le unità di ricampionamento.',
    '', ...header(['Budget', 'Gruppo', 'K', 'N', 'F − D', 'Saldo', 'IC 95%', 'Estremi']),
    ...all.map(t => row([t.budget, t.label, t.clusters, t.n, t.net, fmt(t.delta), range(t.ci), range([t.worst, t.best])])), '',
    '## Errori comuni', '',
    'Il riferimento è la mossa libera di AlphaBeta rivalutata sul figlio. I casi contati sono la somma di perdite di almeno 100 cp per entrambi e matti favorevoli mancati da entrambi. Le colonne successive distinguono radici uniche, scelta identica ed esiti certi fra i casi contati.',
    '',
    'Fuori dal totale sono indicati i matti contrari rispetto a un riferimento ordinario con perdita anche per l’altro metodo, le terne incerte e le coincidenze del riferimento con almeno una proposta. In quest’ultimo caso è impossibile che entrambe perdano rispetto al riferimento.',
    '', ...header(['Budget', 'Gruppo', 'N', '≥100 cp', 'Matto mancato', 'Totale', 'Radici', 'Uguali', 'Certi',
      'Matto contrario', 'Terne incerte', 'Coincidenze']),
    ...all.map(({ budget, label, n, common: c }) => row([budget, label, n, c.cp, c.missedMate, c.n,
      c.roots, c.same, c.certain, c.mateAgainst, c.uncertain, c.coincides])), '',
    'Radici con almeno un errore comune tra tutti i budget ' + j.commonRoots + ' su 400. Il giudice ha eseguito ' +
      j.free + ' ricerche libere e ' + j.forced + ' forzate, con un massimo di ' + j.max + ' per radice. Figli terminali ' +
      j.terminal + ', figli con reclamo ' + j.claims + ', radici con reclamo ' + j.rootClaims + '.',
    '', '## Accordo con la prima risposta Lichess', '',
    'Una corrispondenza riguarda una singola mossa. Il riferimento si ripete per ciascuna replica. Nessun accordo entra nel saldo.',
    '', ...header(['Budget', 'N tattiche', 'P', 'S', 'Entrambi', 'Solo P', 'Solo S', 'Nessuno', 'Riferimento']),
    ...stats.map(({ budget, solution: s }) => row([budget, s.n, s.PVS, s.SogliaConferma, s.both,
      s.PVS - s.both, s.SogliaConferma - s.both, s.neither, s.ref])), '',
    '## Diagnostica', '',
    'Medie dell’ultima profondità completa, dei nodi e dei millisecondi esterni. d128 conta le ricerche arrivate al limite di profondità. Mediana e P95 sono quantili empirici al rango superiore. Ogni ricerca con tempo esterno oltre il limite è uno sforamento. Una riserva ha profondità zero. Rif. conta gli accordi di mossa con AlphaBeta.',
    '', ...header(['Budget', 'Metodo', 'N', 'Prof.', 'Mediana prof.', 'd128', 'Nodi', 'ms', 'Mediana', 'P95', 'Max', 'Riserve', 'Oltre', 'Rif.'])]
  for (const t of stats) for (const mode of plan.modes) {
    const m = t[mode]
    lines.push(row([t.budget, mode, t.n, fmt(m.meanDepth), m.p50Depth, m.capped, ...[m.meanNodes, m.meanMs, m.p50Ms, m.p95Ms, m.maxMs].map(fmt),
      m.reserves, m.overruns, m.reference]))
  }
  lines.push('', '### Sole divergenze per profondità completata', '',
    'Strati descrittivi a posteriori. Una differenza di profondità può dipendere dalla posizione e dal metodo.',
    '', ...header(['Budget', 'Profondità', 'Divergenze', 'F', 'D', 'Nulle', 'Incerte']))
  for (const t of stats) for (const [sign, label] of [[-1, 'S < P'], [0, 'S = P'], [1, 'S > P']]) {
    const d = t.depth[sign]
    if (d) lines.push(row([t.budget, label, d.n, d.favorable, d.unfavorable, d.neutral, d.uncertain]))
  }
  return lines.join('\n') + '\n'
}

export function examples(rows, index) {
  const lines = ['# Casi riproducibili', '',
    'Per ciascun tipo si prende il primo caso disponibile per ID e replica, dando precedenza a 50 ms, poi a 200 ms e infine a nodi fissi. Ogni esempio usa una radice diversa. Le categorie assenti non sono illustrate.',
    '',
    'La riga UCI riproduce la storia disponibile. Per la libera usare quella riga, per ciascun figlio aggiungere in fondo la mossa indicata. Ogni volta ripartire con le opzioni del piano, AlphaBeta e `go nodes 1048576`. I grezzi permettono di ritrovare le scelte a tempo anche quando una nuova esecuzione cambierebbe mossa.',
    '',
    'P indica PVS, S indica SogliaConferma, R indica il riferimento libero. Le profondità comuni includono la mossa forzata. Valori in cp per chi muove alla radice, M+ indica matto favorevole e M- matto contrario. I valori incerti sono mostrati solo per diagnosi.']
  const order = ['t50', 't200', 'nodi']
  const sorted = rows.toSorted((a, b) => order.indexOf(a.budget) - order.indexOf(b.budget) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : a.rep - b.rep))
  const used = new Set()
  function describe(name, t) {
    if (!t.values.length) return
    const values = t.values.map((v, i) => ['P', 'S', 'R'][i] + ' ' + (v ?? 'n.d.')).join(', ')
    lines.push('- ' + name + ' (' + t.status + (t.depth === null ? '' : ', profondità ' + t.depth) + ') ' + values + '.')
  }
  function show(title, accept) {
    const r = sorted.find(x => !used.has(x.id) && accept(x))
    if (!r) return
    used.add(r.id)
    const item = index.get(r.id)
    lines.push('', '## ' + title, '', [r.id, r.group, r.turn === 'w' ? 'Bianco' : 'Nero', budgets[r.budget],
      'replica ' + r.rep].join(' · '), '', '~~~text', item.state.position, '~~~', '')
    for (const mode of plan.modes) {
      const m = r[mode]
      lines.push('- ' + mode + ' ' + m.bestmove + ', profondità ' + m.depth + ', ' + m.nodes +
        ' nodi, ' + fmt(m.ns / 1e6) + ' ms.')
    }
    lines.push('- R ' + r.ref + ', profondità ' + item.free.depth + '.')
    if (r.solution) lines.push('- Prima risposta Lichess ' + r.solution + ' alla riga dati ' + item.root.row + '.')
    describe('Duello', r.duel)
    describe('Terna', r.triple)
    lines.push('- Contributo al numeratore ' + r.sign + '. Errore comune ' + r.common + '.')
    for (const move of new Set([r.PVS.bestmove, r.SogliaConferma.bestmove, r.ref])) {
      const c = item.children.get(move)
      const info = c.terminal || (c.claim ? 'reclamo' : 'profondità completa ' + c.depth + ', risposta ' + c.bestmove)
      lines.push('- Dopo ' + move + ' nel figlio si osserva ' + info + '.')
    }
  }
  show('Perdita comune in centipedoni', r => r.common === 'cp' && r.duel.status === 'uguali')
  show('Matto favorevole mancato da entrambi', r => r.common === 'matto')
  show('Errore comune con mosse diverse', r => r.common === 'cp' && r.duel.status !== 'uguali')
  for (const [g, label] of [['ordinaria', 'Mediogioco'], ['tattica', 'Tattica']]) {
    show(label + ' a favore di SogliaConferma', r => r.group === g && r.sign === 1)
    show(label + ' a favore di PVS', r => r.group === g && r.sign === -1)
  }
  show('Profondità insufficiente', r => r.duel.status === 'incerto')
  show('Matto contrario a parte', r => r.common === 'matto-contrario')
  return lines.join('\n') + '\n'
}
