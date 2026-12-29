import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { positions } from './piano.mjs'
import { factory } from './confronto.mjs'
import { verifyClocks, verifyMate } from './orologi.mjs'
import { verifyGames } from './partite.mjs'
import { costs } from './statistiche.mjs'
import { apri } from './manifesto.mjs'
import { rileggi } from './grezzi.mjs'

const json = value => JSON.stringify(value, null, 2) + '\n'
// Due versioni del catalogo Ricerca 0.1. Controllare anche le righe comuni
// evita che una stessa alterazione su entrambi i lati passi inosservata.
const base = [
  'id name Ricerca 0.1',
  'id author Progetto Ricerca',
  'option name SearchMode type combo default AlphaBeta var AlphaBeta var PVS var Soglia var SogliaU3 var SogliaConferma',
  'option name TraceQuestions type check default false',
  'option name ReuseDefense type check default false'
]
const profileOption = 'option name ProfileSearch type combo default Off var Off var Summary var Detail'
const legacy = [...base, 'uciok']
const modern = [...base, profileOption, 'uciok']

export function checkGreeting(group, hello, schedule) {
  assert.deepEqual(Object.keys(hello), group === 'profile' ? ['new'] : ['old', 'new'])
  const fromModern = hello.old?.includes(profileOption)
  if (group !== 'profile') assert.deepEqual(hello.old, fromModern ? modern : legacy, 'Annuncio UCI del riferimento')
  const requireProfile = group === 'profile' || schedule.profile || fromModern || hello.new.includes(profileOption)
  assert.deepEqual(hello.new, requireProfile ? modern : legacy, 'Annuncio UCI del candidato')
}

const counters = ['nodes', 'qnodes', 'tthits', 'evaluations', 'probes', 'researches',
  'decisions', 'open', 'questions', 'interrupted']

function accumulate(group, key, result) {
  const count = group[key] ??= { pairs: 0 }
  count.pairs++
  for (const k of counters) count[k] = (count[k] ?? 0) + result[k]
}

// In linea e nella ricostruzione si usano gli stessi controlli. La prima
// risposta semplice resta disponibile per tracce, profilo e tutte le repliche.
export async function examiner({ plan, sample, schedule, manifest, digest }) {
  const pair = factory(plan, positions(plan, sample))
  const profiles = schedule.profile ? (await import('./profilo.mjs')).profile(plan.profile) : undefined
  const times = []
  const result = { version: 1, digest, stage: manifest.stage, rows: {}, differences: 0 }
  const products = {}
  function check(phase, row, raw) {
    result.rows[phase] = (result.rows[phase] ?? 0) + 1
    if (phase === 'mate') {
      assert.equal(raw.request.stopAfterMs, plan.mate.timeoutMs)
      assert.equal(raw.request.go, plan.mate.command)
      // In v1 solo il candidato cambia comportamento tra parita e finale.
      const expected = plan.version === 1
        ? { old: 'timeout', new: plan.mate.expect[manifest.stage] }
        : plan.mate.expect
      const expect = expected[row.engine]
      assert(['refused', 'timeout'].includes(expect))
      const report = result.mate ??= {}
      report[row.engine] = verifyMate(raw, expect === 'refused')
    } else if (phase === 'clocks') {
      result.clocks = verifyClocks(raw, plan.clocks)
    } else if (phase === 'games') {
      const { summary, pgn } = verifyGames(raw, plan.games)
      result.games = summary
      products['partite.pgn'] = pgn
    } else {
      const parsed = pair.verify(phase, row, raw)
      if (phase === 'identity') {
        accumulate(result.identity ??= {}, row.code, parsed)
      } else if (phase === 'edges') {
        const edges = result.edges ??= { commands: {}, consecutive: 0, targeted: [] }
        accumulate(edges.commands, row.go, parsed)
        if (row.repeat) edges.consecutive++
        if (row.expect) edges.targeted.push({ ...row, move: parsed.move, depth: parsed.decisions,
          nodes: parsed.nodes, interrupted: parsed.interrupted })
      } else if (phase === 'trace') {
        const traces = result.traces ??= []
        const count = type => raw.new.lines.filter(l => l.startsWith('info string ' + type + ' ')).length
        traces.push({ ...row, questions: count('question'), candidates: count('candidate'), defenses: count('defense') })
      } else if (phase === 'time') {
        const { nodes, qnodes, peakbytes } = parsed
        times.push({ ...row, ns: raw[row.engine].ns, nodes, qnodes, peakbytes })
      } else if (phase === 'profile') profiles.add(row, raw.new, parsed)
    }
  }

  function finish(index) {
    assert.deepEqual(result.rows, manifest.calendar.counts)
    assert.deepEqual(Object.keys(index.phases), Object.keys(schedule))
    const groups = Object.keys(schedule).filter(p => !['mate', 'warmup'].includes(p))
    assert.deepEqual(Object.keys(index.greetings), groups)
    for (const group of groups) checkGreeting(group, index.greetings[group], schedule)
    for (const phase of Object.keys(schedule)) assert.equal(index.phases[phase].rows, result.rows[phase])
    const parts = ['# ' + plan.title + ' · ' + manifest.stage, '',
      'Manifesto SHA-256 `' + digest + '`. Dati dal ' + index.start + ' al ' + index.end + '.', '',
      '| Fase | Righe verificate |', '|---|---:|',
      ...Object.entries(result.rows).map(([k, v]) => '| ' + k + ' | ' + v + ' |'), '']
    if (result.identity) {
      parts.push('## Equivalenza', '',
        'Nessuna divergenza sui livelli completati, sulla decisione o sui contatori. ' +
          'Il confronto riga per riga esclude solo il tempo e il picco di memoria del processo. ' +
          'Le somme riportano un binario per coppia.', '',
        '| Modalità | Coppie | Livelli | Visite | In quiescenza | Uscite TT | Valutazioni | Domande |',
        '|---|---:|---:|---:|---:|---:|---:|---:|',
        ...Object.entries(result.identity).map(([code, c]) =>
          '| ' + [code, c.pairs, c.decisions, c.nodes, c.qnodes, c.tthits, c.evaluations, c.questions].join(' | ') + ' |'), '')
    }
    if (result.traces) {
      const total = field => result.traces.reduce((s, row) => s + row[field], 0)
      parts.push('Tracce su ' + plan.trace.join(', ') + '. Coincidono ' + total('candidates') +
        ' candidate, ' + total('questions') + ' domande e ' + total('defenses') + ' record di difesa.', '')
    }
    if (result.edges) {
      parts.push('## Limiti e ripartenza', '',
        result.edges.consecutive + ' confronti con il comando precedente senza reinviare la posizione.', '',
        '| Comando | Coppie | Livelli completi | Domande interrotte |',
        '|---|---:|---:|---:|',
        ...Object.entries(result.edges.commands).map(([go, c]) =>
          '| ' + [go, c.pairs, c.decisions, c.interrupted].join(' | ') + ' |'), '')
    }
    if (result.mate) {
      for (const [e, m] of Object.entries(result.mate))
        parts.push('- ' + e + ' · `' + m.go + '` ' + (m.forcedStop ? 'fermato dal controllo esterno' : 'rifiutato') +
          ' dopo ' + m.elapsedMs.toFixed(3) + ' ms. Ripartenza a d2 con ' + m.recoveryMove + '.')
      parts.push('')
    }
    if (result.clocks) {
      parts.push('## Orologi reali', '',
        '| Binario | Ricerche | Oltre il budget / a tempo | Oltre il 10% | Sforamento max ms | Stop max ms | Ready max ms | Ripartenze |',
        '|---|---:|---:|---:|---:|---:|---:|---:|',
        ...Object.entries(result.clocks.byEngine).map(([engine, c]) => '| ' +
          [engine, c.searches, c.overBudget + ' / ' + c.timed, c.over10pct, c.maxOverMs.toFixed(3),
            c.maxStopMs.toFixed(3), c.maxReadyMs.toFixed(3), c.recoveries].join(' | ') + ' |'), '')
    }
    if (result.games) {
      parts.push('## Partite di collaudo', '',
        'Tutti i [PGN](partite.pgn) riletti. Nessun errore o timeout. Le partite verificano il banco.', '',
        '| Turno | Bianco | Nero | Semimosse | Visite | Al limite / ricerche | Esito | Termine |',
        '|---|---|---|---:|---:|---:|---|---|',
        ...result.games.games.map(g => '| ' + [g.round, g.white, g.black, g.plies, g.spent.visits,
          g.spent.atLimit + ' / ' + g.searches, g.result, g.reason].join(' | ') + ' |'), '',
        ...result.games.pairs.map(p => '- ' + p.opening.join(' ') + ' · ' + p.common +
          ' semimosse comuni dopo l’apertura. Linee ' + (p.identical ? 'identiche.' : 'diverse.')), '')
    }
    if (profiles) {
      const { summary, markdown } = profiles.finish()
      products['profilo.json'] = json(summary)
      products['profilo.md'] = markdown.trimEnd() + '\n'
      parts.push('[Profilo della quiescenza](profilo.md) su ' + result.rows.profile + ' ricerche in una sessione dedicata.', '')
    }
    if (times.length) {
      const { summary, csv, markdown } = costs(times, plan.time)
      result.costs = summary
      products['tempi.csv'] = csv
      parts.push(markdown, '')
    }
    products['risultati.json'] = json(result)
    products['risultati.md'] = parts.join('\n').trimEnd() + '\n'
    return { result, products }
  }
  return { pair, check, finish }
}

// Ricalcolo sempre in memoria, anche se i prodotti sono già presenti.
// Né la rilettura né la validazione fuori linea avviano un eseguibile UCI.
export async function render(dir, publish) {
  const trial = apri(dir)
  const verify = await examiner(trial)
  const index = await rileggi(dir, trial.digest, trial.schedule, verify.check)
  const { products, result } = verify.finish(index)
  const target = join(dir, 'derivati')
  const ordered = Object.keys(products).sort()
  products['SHA256SUMS'] = ordered.map(k =>
    createHash('sha256').update(products[k]).digest('hex') + '  ' + k).join('\n') + '\n'
  if (publish && !existsSync(target)) {
    mkdirSync(target)
    for (const [k, text] of Object.entries(products)) writeFileSync(join(target, k), text, { flag: 'wx' })
  }
  assert.deepEqual(readdirSync(target).sort(), Object.keys(products).sort())
  for (const [k, text] of Object.entries(products))
    assert(readFileSync(join(target, k)).equals(Buffer.from(text)), 'File derivato discordante ' + k)
  return result
}
