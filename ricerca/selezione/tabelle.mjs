const fmt = (n, decimals = 3) => n.toFixed(decimals).replace('.', ',')
const line = data => '| ' + data.join(' | ') + ' |'

export function overview(r) {
  const { audit, rows } = r
  const lines = ['# Risultati della selezione', '',
    'Selezione **' + r.verdict + '** dopo ' + rows.length + ' coppie. Logaritmo del rapporto di verosimiglianza (LLR) ' +
    fmt(r.llr, 9) + ', soglie ±' + fmt(r.limit, 9) + '. Causa di fine serie registrata da fastchess ' + audit.stop + '.',
    '', '![Traiettoria del LLR dopo ogni coppia](llr.svg)', '',
    'Il segno positivo favorisce l’ipotesi di vantaggio del candidato. La prima soglia viene cercata sui dati non arrotondati. La curva parte da zero e include soltanto coppie complete. [Valori per ogni coppia](andamento.csv).',
    '', '| Candidato | Partite | Vittorie | Patte | Sconfitte | Punti | % punti |',
    '|---|---:|---:|---:|---:|---:|---:|']
  for (const [label, t] of [['Bianco', r.white], ['Nero', r.black], ['Totale', r]])
    lines.push(line([label, t.n, t.wins, t.draws, t.losses, fmt(t.points, 1), fmt(t.percent)]))
  lines.push('', '| Punti per coppia | 0 | 0,5 | 1 | 1,5 | 2 |', '|---|---:|---:|---:|---:|---:|',
    line(['Coppie', ...r.distribution]), '',
    'Minimo osservato dopo una coppia ' + fmt(r.min.llr, 6) + ' al turno ' + r.min.n +
    '. Massimo ' + fmt(r.max.llr, 6) + ' al turno ' + r.max.n + '.',
    '', '## Verifica delle partite', '',
    'Durata esterna ' + fmt(audit.wallMs / 1000) + ' secondi. Media da GameDuration ' + fmt(r.durationMs.mean / 1000) +
    ' secondi con risoluzione di un secondo. Lunghezza media ' + fmt(r.plies.mean, 2) +
    ' semimosse comprese le aperture. Mosse fuori libro verificate ' + audit.moves +
    ', minimo residuo osservato ' + audit.minMs + ' ms. Riepiloghi numerici controllati ' + r.printed.length + '.',
    '', '| Motivo verificato | Partite |', '|---|---:|')
  for (const [reason, n] of Object.entries(r.reasons)) lines.push(line([reason, n]))
  lines.push('', '## Famiglie effettivamente giocate', '',
    '| Famiglia | Coppie | Punti candidato |', '|---|---:|---:|')
  for (const f of r.families) lines.push(line([f.family, f.n, fmt(f.points, 1)]))
  lines.push('', '## Andamento cumulativo', '',
    'Un punto ogni dieci coppie più la prima e l’ultima. I cinque conteggi sono in ordine crescente di punti del candidato.',
    '', '| Coppie | V | P | S | Punti | Pentanomiale | LLR |',
    '|---:|---:|---:|---:|---:|---|---:|')
  for (const p of rows) if (p.n === 1 || p.n % 10 === 0 || p.n === rows.length)
    lines.push(line([p.n, p.wins, p.draws, p.losses, fmt(p.total, 1), p.counts.join(' · '), fmt(p.llr, 6)]))
  return lines.join('\n') + '\n'
}

export function chart(r) {
  const n = r.rows.length
  const range = Math.max(3.5, Math.abs(r.max.llr) + 0.4, Math.abs(r.min.llr) + 0.4)
  const x = t => (90 + t * 850 / n).toFixed(2)
  const y = v => (218 - v * 154 / range).toFixed(2)
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="460" viewBox="0 0 1000 460" role="img">',
    '<title>LLR del candidato dopo ' + n + ' coppie, selezione ' + r.verdict + '</title>',
    '<rect width="1000" height="460" fill="#ffffff"/>',
    '<g font-family="Segoe UI, sans-serif" fill="#18324a" font-size="16">',
    '<text x="40" y="35" font-size="22" font-weight="bold">LLR cumulativo del candidato</text>',
    '<text x="940" y="35" text-anchor="end" font-weight="bold">Finale ' + fmt(r.llr, 4) + '</text>'
  ]
  const ticks = Math.min(8, n)
  for (let i = 0; i <= ticks; i++) {
    const t = Math.round(n * i / ticks)
    svg.push('<path d="M' + x(t) + ' 64v308" stroke="#e0e6eb"/>',
      '<text x="' + x(t) + '" y="398" text-anchor="middle">' + t + '</text>')
  }
  for (const value of [r.limit, 0, -r.limit]) {
    const color = value === 0 ? '#758498' : value > 0 ? '#16735a' : '#aa392d'
    svg.push('<path d="M90 ' + y(value) + 'h850" stroke="' + color + '" stroke-width="1.5"' +
      (value ? ' stroke-dasharray="7 5"' : '') + '/>',
      '<text x="78" y="' + y(value) + '" dy="5" text-anchor="end" fill="' + color + '">' +
      (value > 0 ? '+' : '') + (value ? fmt(value) : '0') + '</text>')
  }
  const points = [x(0) + ',' + y(0), ...r.rows.map(p => x(p.n) + ',' + y(p.llr))]
  svg.push('<polyline points="' + points.join(' ') + '" fill="none" stroke="#165899" stroke-linejoin="round" stroke-width="2.6"/>',
    '<circle cx="940" cy="' + y(r.llr) + '" r="5" fill="#165899"/>',
    '<text x="515" y="436" text-anchor="middle">Coppie complete a colori scambiati</text>', '</g>', '</svg>')
  return svg.join('\n') + '\n'
}
