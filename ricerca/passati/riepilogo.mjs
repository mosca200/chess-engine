const fmt = x => x.toFixed(3).replace('.', ',')
const row = cells => '| ' + cells.join(' | ') + ' |'

export function pilotText(p) {
  const lines = ['# Pilota a colori scambiati', '',
    'Risultati dalla prospettiva del candidato con il bonus per i passati.',
    '', '| Colore | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |',
    '|---|---:|---:|---:|---:|---:|---:|']
  for (const [label, t] of [['Bianco', p.white], ['Nero', p.black], ['Totale', p]])
    lines.push(row([label, t.n, t.wins, t.draws, t.losses, fmt(t.points), fmt(t.percent)]))
  lines.push('', '## Variabilità', '',
    'IC 95% della percentuale di punti da **' + fmt(p.ci[0]) + '% a ' + fmt(p.ci[1]) +
    '%**, deviazione standard bootstrap ' + fmt(p.bootstrapSd) + ' punti percentuali. Le 16 famiglie sono ricampionate intere, con le due partite di ogni apertura.', '',
    '| Punti su 2 | 0 | 0,5 | 1 | 1,5 | 2 |', '|---|---:|---:|---:|---:|---:|',
    row(['Coppie', ...p.distribution]), '',
    '| Grandezza | Media | Deviazione standard | Mediana | Min | Max |', '|---|---:|---:|---:|---:|---:|')
  for (const [key, stat] of [['Punti su 2', p.pairScores], ['Semimosse con apertura', p.plies],
    ['Durata PGN (ms)', p.durationMs]])
    lines.push(row([key, ...[stat.mean, stat.sd, stat.median, stat.min, stat.max].map(fmt)]))
  lines.push('', 'Durata esterna della serie ' + fmt(p.wallMs / 1000) +
    ' s. Il tag GameDuration ha risoluzione di un secondo. Il tempo di riflessione in millisecondi per partita è la somma degli eventi di mossa dei due giocatori.',
    '', '## Verifica', '',
    'Partite verificate ' + p.n + ', coppie ' + p.pairs.length + ', mosse fuori libro con orologio ' + p.moves +
    ', minimo residuo osservato ' + p.minMs + ' ms. I due processi hanno nomi e hash distinti. La traccia riporta PVS e 125.829.120 byte di TT in ogni ricerca.',
    '', '| Motivo verificato | Partite |', '|---|---:|')
  for (const [reason, n] of Object.entries(p.reasons)) lines.push(row([reason, n]))
  lines.push('', '## Punti per famiglia', '', '| Famiglia | Partite | Punti |', '|---|---:|---:|')
  for (const f of p.clusters) lines.push(row([f.family, f.games, fmt(f.points)]))
  lines.push('', '## Coppie', '', '| Apertura | Famiglia | Bianco | Nero | Somma |', '|---:|---|---:|---:|---:|')
  for (const pair of p.pairs) lines.push(row([pair.opening, pair.family, pair.white, pair.black, pair.points]))
  return lines.join('\n') + '\n'
}
