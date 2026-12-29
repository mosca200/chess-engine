import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

function mismatch(test, step, field, expected, actual) {
  const position = 'position fen ' + test.fen + (test.prefix ? ' moves ' + test.prefix : '')
  throw new Error('Caso ' + test.id + ' | ' + position + ' | ' + step +
    ' | primo scarto ' + field + ' | atteso ' + (expected ?? '<fine>') + ' | osservato ' + (actual ?? '<fine>'))
}

function state(test, step, expected, actual) {
  for (const [k, value] of Object.entries(expected))
    if (actual[k] !== value) mismatch(test, step, k, value, actual[k])
}

const uci = move => move.replace(/\*$/, '')

function snapshot(test, step, expected, actual) {
  state(test, step + ' prima di legal', expected.state, actual.before)
  const a = expected.moves, b = actual.moves
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] === b[i]) continue
    const name = b[i] && uci(b[i])
    let reason = 'ordine'
    if (a[i] && uci(a[i]) === name) reason = 'cattura'
    else if (name && b.filter(m => uci(m) === name).length > 1) reason = 'duplicata'
    else if (!b[i] || (a[i] && !b.some(m => uci(m) === uci(a[i])))) reason = 'omessa'
    else if (!a[i] || !a.some(m => uci(m) === name)) reason = 'inattesa'
    mismatch(test, step, 'mossa ' + (i + 1) + ' (' + reason + ')', a[i], b[i])
  }
  state(test, step + ' dopo legal', expected.state, actual.state)
}

export function compare(test, { parent, children }, actual) {
  snapshot(test, 'prima lista', parent, actual.first)
  snapshot(test, 'lista ripetuta', parent, actual.again)
  if (actual.branches.length !== children.length)
    mismatch(test, 'make/undo', 'rami', children.length, actual.branches.length)
  for (const [i, branch] of actual.branches.entries()) {
    const move = uci(parent.moves[i])
    snapshot(test, 'make ' + move, children[i], branch.made)
    // Confronto diretto con lo stato effettivo prima della mossa, già
    // verificato contro la radice congelata. Include la lista rigenerata.
    snapshot(test, 'undo ' + move, actual.again, branch.undo)
  }
}

// Ogni mutazione deve fallire esattamente sul dato alterato. Un errore
// qualsiasi o il solo cambiamento della lunghezza non bastano.
export function mutations(program, test, expected, actual) {
  function reject(change, diagnostic) {
    const copy = structuredClone(actual)
    change(copy)
    assert.throws(() => compare(test, expected, copy), error => {
      assert(error.message.includes('Caso ' + test.id + ' | position fen ' + test.fen))
      assert(error.message.endsWith(diagnostic), error.message)
      console.log('Respinto | ' + error.message)
      return true
    })
  }
  if (test.id === 'inizio') {
    const swap = ({ first: { moves } }) => { [moves[0], moves[3]] = [moves[3], moves[0]] }
    const swapped = structuredClone(actual)
    swap(swapped)
    const sorted = execFileSync(program, ['--legal'], {
      input: test.fen + '\n', encoding: 'utf8', windowsHide: true, timeout: 5000
    }).trim().split(' ')
    assert.deepEqual(sorted, actual.first.moves.toSorted())
    assert.deepEqual(sorted, swapped.first.moves.toSorted())
    console.log('Insiemi identici dopo lo scambio b1c3/g1f3, --legal accetta entrambe le liste')
    reject(swap, 'mossa 1 (ordine) | atteso b1c3 | osservato g1f3')
    reject(x => x.first.moves.splice(1, 1), 'mossa 2 (omessa) | atteso b1a3 | osservato g1h3')
    reject(x => x.first.moves.splice(1, 0, 'b1c3'), 'mossa 2 (duplicata) | atteso b1a3 | osservato b1c3')
  } else if (test.id === 'ep-legale') {
    reject(x => { x.first.moves[7] = 'e5d6' }, 'mossa 8 (cattura) | atteso e5d6* | osservato e5d6')
  } else if (test.id === 'triplice') {
    reject(x => { x.branches[0].undo.before.history = '0' },
      'undo b1c3 prima di legal | primo scarto history | atteso ' + expected.parent.state.history + ' | osservato 0')
  } else return
  compare(test, expected, actual)
  console.log('Originale integro accettato | ' + test.id)
}
