import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { hash, root } from '../build-tools/provenienza.mjs'
import { Chess, id as quality } from '../qualita/base.mjs'
import { catalog } from '../conferma/aperture.mjs'

// Riscontro SAN dalla posizione iniziale. Si considerano anche i prefissi
// brevi e quelli con codici diversi da quello dell'ultima voce applicabile.
export function prefixes(index, san) {
  const found = []
  let key = ''
  for (const move of san) {
    key += (key ? ' ' : '') + move
    const row = index.get(key)
    if (row) found.push(row)
  }
  return found
}

// I PGN archiviati sono lineari e senza varianti. Si ignorano tag ECO,
// commenti dell'arbitro e indicatore finale di esito.
function sequences(pgn) {
  return pgn.trim().split(/\n\n(?=\[Event ")/).map(game => {
    const [tags, body] = game.split('\n\n')
    assert(!/^\[(FEN|SetUp) /m.test(tags))
    const moves = body.replace(/\{[^}]*\}/g, ' ').trim().split(/\s+/).slice(0, -1)
    return moves.filter(s => !/^\d+\.$/.test(s))
  })
}

export function exclusions() {
  const index = catalog(), sources = [], first = new Map()
  const records = new Map()
  // I registri di misura rinviano più volte alle stesse storie UCI.
  // Non occorre convertirle più volte né superare la riga più lunga.
  const longest = Math.max(...[...index.values()].map(row => row.san.length))
  function fromUci(moves) {
    const head = moves.slice(0, longest)
    const key = head.join(' ')
    if (!records.has(key)) {
      const board = new Chess()
      records.set(key, head.map(m => board.move(m).san))
    }
    return records.get(key)
  }

  function scan(id, name, count, extract) {
    const folder = join(root, 'runs', id)
    const path = join(folder, name)
    const sha256 = hash(path)
    const sums = readFileSync(join(folder, 'SHA256SUMS'), 'utf8').trimEnd().split('\n')
    assert(sums.includes(sha256 + '  ' + name), name)
    const raw = readFileSync(path)
    const text = (name.endsWith('.gz') ? gunzipSync(raw) : raw).toString().replaceAll('\r\n', '\n')
    const rows = extract(text)
    assert.equal(rows.length, count)
    const codes = new Set(), file = 'ricerca/runs/' + id + '/' + name
    let matches = 0, recognized = 0
    for (const [i, san] of rows.entries()) {
      const found = prefixes(index, san.slice(0, longest))
      if (found.length) recognized++
      for (const row of found) {
        matches++
        codes.add(row.eco)
        if (!first.has(row.eco)) first.set(row.eco, { file, sequence: i + 1,
          catalog: row.file, line: row.line, prefix: row.pgn })
      }
    }
    sources.push({ file, sha256, sequences: rows.length, recognized, matches, codes: [...codes].sort() })
  }

  // Si includono tutte le varianti del piano, anche le riserve inutilizzate.
  scan(quality, 'piano.json', 250, s => JSON.parse(s).book.flatMap(f =>
    f.variants.map(v => (f.base + ' ' + v).split(' '))))

  scan(quality, 'campione.json', 200, s => {
    const sample = JSON.parse(s)
    assert.equal(sample.filter(r => r.start && r.group === 'tattica').length, 200)
    return sample.filter(r => !r.start).map(r => fromUci(r.moves))
  })

  // Storia completa di ogni tentativo di preparazione, scarti inclusi.
  // bestmove è qui la semimossa effettivamente aggiunta dal generatore.
  const start = 'position startpos moves '
  scan(quality, 'preparazione.jsonl.gz', 204, s => {
    const lines = new Map()
    for (const row of s.trimEnd().split('\n')) {
      const { key, req, summary } = JSON.parse(row)
      assert(req.position.startsWith(start))
      const moves = req.position.slice(start.length)
      if (lines.has(key.id)) assert.equal(moves, lines.get(key.id))
      lines.set(key.id, moves + ' ' + summary.bestmove)
    }
    return [...lines.values()].map(line => fromUci(line.split(' ')))
  })

  // Solo le posizioni richieste con sequenza disponibile. Nessun uso di
  // valutazioni, variazioni principali o esiti per stabilire le esclusioni.
  for (const [id, file, count] of [[quality, 'misure', 2000], [quality, 'giudice', 485], ['P02-06', 'misure', 2400]]) {
    scan(id, file + '.jsonl.gz', count, s => s.trimEnd().split('\n')
      .map(row => JSON.parse(row).req.position).filter(p => p.startsWith(start))
      .map(p => fromUci(p.slice(start.length).split(' '))))
  }
  for (const [id, lines, games] of [['P02-06', 64, 128], ['P04-02', 320, 178],
    ['P04-03', 288, 576], ['P04-04', 288, 576]]) {
    scan(id, 'aperture.pgn', lines, sequences)
    scan(id, 'partite.pgn', games, sequences)
  }

  const codes = [...first.keys()].sort()
  return { codes, sources, first: Object.fromEntries(codes.map(code => [code, first.get(code)])),
    catalog: index.size, maxPlies: longest,
    method: 'Ogni prefisso SAN esatto dalla posizione iniziale, anche se seguito da un altro codice. ' +
      'Il primo riscontro indica la sequenza da uno nella fonte filtrata e la riga del TSV inclusa l’intestazione.',
    limits: 'Le 200 tattiche P02-02 partono da FEN, senza la storia di apertura. Nessun ECO dedotto da tag, ' +
      'famiglie o trasposizioni. Le varianti assenti dal catalogo possono restare senza classificazione. ' +
      'La separazione delle radici per posizione e simmetria è verificata a parte.' }
}
